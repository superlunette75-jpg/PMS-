// Options des agences : la demande faite dans l'espace agences du site devient une lettre d'option.
//   POST /agency { code, suite, checkin, checkout, adults, contact, email, guests }
//        -> { ok, letter, email, emailed, expiresAt } ; 401 code faux ; 409 suite prise ; prix recalculés ici, jamais lus du navigateur
//   GET  /agency?action=outbox   en-tête x-mail-secret (réglage octorate_mail_secret) : lettres à envoyer par le script Gmail
//   POST /agency?action=sent     même en-tête, corps { ids: [...] }
// Déployer sans vérification JWT : FUNCS=agency scripts/deploy.sh functions
import { json, error, preflight, readJson, str, isDate } from "../_shared/http.ts";
import { serviceClient, settingsMap, type Db } from "../_shared/supabase.ts";
import { send, esc, tgEnabled } from "../_shared/telegram.ts";
import { pushTo, officeIds, pushEnabled } from "../_shared/push.ts";
import { fmtDateTime, frDate } from "../_shared/time.ts";
import { SUITES, amounts, expiry, letter, nightsBetween, type Stay } from "./letter.ts";

const PRICES = Deno.env.get("SUPABASE_URL") + "/functions/v1/prices";
const SEEN_MS = 15 * 60 * 1000, SEND_WINDOW_MS = 12 * 36e5, MAX_PER_DAY = 20;

async function sha256(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const short = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
const line = (v: unknown, max: number) => str(v, max).replace(/\s+/g, " ").trim();
const num = (v: string | undefined, def: number) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 ? n : def; };

async function mailAuth(db: Db, req: Request) {
  const s = await settingsMap(db);
  return !!s.octorate_mail_secret && req.headers.get("x-mail-secret") === s.octorate_mail_secret;
}

async function outbox(db: Db) {
  await db.from("settings").upsert({ key: "agency_mail_seen", value: new Date().toISOString() });
  const { data, error: e } = await db.from("agency_options").select("id, contact_email, subject, letter")
    .is("mailed_at", null).eq("status", "held").gt("expires_at", new Date().toISOString())
    .gt("created_at", new Date(Date.now() - SEND_WINDOW_MS).toISOString()).order("created_at").limit(20);
  if (e) throw e;
  return json({ ok: true, mails: (data || []).map((m) => ({ id: m.id, to: m.contact_email, subject: m.subject, text: m.letter })) }, 200, { "Cache-Control": "no-store" });
}

async function option(db: Db, req: Request) {
  const b = await readJson(req);
  const code = str(b.code, 80).toUpperCase();
  const { data: agency } = code
    ? await db.from("agencies").select("id, name").eq("code_hash", await sha256(code)).eq("active", true).maybeSingle()
    : { data: null };
  if (!agency) { await new Promise((r) => setTimeout(r, 600)); return error("bad-code", "Code agence inconnu.", 401); }

  const suite = str(b.suite, 20), checkin = str(b.checkin, 10), checkout = str(b.checkout, 10), adults = Number(b.adults);
  const contact = line(b.contact, 80), email = line(b.email, 160).toLowerCase(), guests = line(b.guests, 200);
  if (!Object.hasOwn(SUITES, suite)) return error("suite", "Suite inconnue.");
  const nights = isDate(checkin) && isDate(checkout) ? nightsBetween(checkin, checkout) : 0;
  if (!(nights >= 1 && nights <= 60)) return error("dates", "Dates invalides.");
  if (![1, 2, 3].includes(adults)) return error("adults", "De 1 à 3 adultes.");
  if (!contact || !guests || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(email)) return error("fields", "Nom, e-mail et voyageurs requis.");

  const now = new Date(), s = await settingsMap(db), tz = s.timezone || "Africa/Casablanca";
  const emailed = !!s.agency_mail_seen && now.getTime() - Date.parse(s.agency_mail_seen) < SEEN_MS;

  /* une autre option encore valable, ou un acompte reçu, sur les mêmes nuits */
  const { data: over, error: oe } = await db.from("agency_options").select("*").eq("suite", suite).neq("status", "released").lt("checkin", checkout).gt("checkout", checkin);
  if (oe) throw oe;
  const live = (over || []).filter((o) => o.status === "confirmed" || Date.parse(o.expires_at) > now.getTime());
  const same = live.find((o) => o.agency_id === agency.id && o.checkin === checkin && o.checkout === checkout && o.contact_email === email && o.guest_names === guests);
  if (same) return json({ ok: true, letter: same.letter, email, emailed, expiresAt: same.expires_at });
  if (live.length) return error("taken", "Suite déjà prise à ces dates.", 409);
  const { count } = await db.from("agency_options").select("id", { count: "exact", head: true }).eq("agency_id", agency.id).gt("created_at", new Date(now.getTime() - 864e5).toISOString());
  if ((count || 0) >= MAX_PER_DAY) return error("limit", "Trop de demandes aujourd'hui.", 429);

  /* prix agence, et disponibilité sur le moteur Octorate */
  const last = new Date(Date.parse(checkout) - 864e5).toISOString().slice(0, 10);
  const [pr, av] = await Promise.all([
    fetch(PRICES, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, from: checkin, to: last }) }).then((r) => r.json()),
    fetch(`${PRICES}?action=avail&checkin=${checkin}&checkout=${checkout}&pax=${adults}`).then((r) => r.json()),
  ]);
  if (!pr?.ok || !av?.ok) return error("prices", "Prix ou disponibilités indisponibles.", 503);
  const days: { date: string; price: number; minStay: number; available: boolean }[] = pr.rooms.find((r: { id: string }) => r.id === suite)?.days || [];
  const stayDays = days.filter((d) => d.date >= checkin && d.date < checkout);
  if (!av.suites?.[suite]?.available || stayDays.some((d) => !d.available)) return error("taken", "Suite déjà prise à ces dates.", 409);
  if (stayDays.length !== nights || stayDays.some((d) => !(d.price > 0))) return error("prices", "Prix indisponibles.", 503);
  if (nights < stayDays[0].minStay) return error("min", "Séjour trop court.", 409, { minStay: stayDays[0].minStay });

  const expires = expiry(now, checkin, num(s.agency_option_hours, 48) || 48);
  if (!expires) return error("late", "Arrivée trop proche pour une option.", 409);
  const stay: Stay = { suite, checkin, checkout, adults, nightly: stayDays.map((d) => d.price), currency: pr.currency || "MAD" };
  const terms = { taxPerPersonNight: num(s.agency_city_tax, 30), depositPct: num(s.agency_deposit_pct, 30) };
  const a = amounts(stay, terms), su = SUITES[suite];
  const text = letter({ contact, agency: agency.name, guests, stay, terms, expires, tz });
  const { error: ie } = await db.from("agency_options").insert({
    agency_id: agency.id, agency_name: agency.name, contact_name: contact, contact_email: email, guest_names: guests, suite, checkin, checkout, adults,
    total: a.total, city_tax: a.tax, deposit: a.deposit, currency: stay.currency, letter: text, expires_at: expires.toISOString(),
    subject: `Kasbah La Moun – Option for Suite ${su.name}, ${short(checkin)} to ${short(checkout)}`,
  });
  if (ie) throw ie;

  /* l'équipe : Octorate est en lecture seule, la suite doit être fermée à la main */
  const until = fmtDateTime(expires, tz), title = `Option agence · Suite ${su.name}`;
  const L = [`${agency.name} (${contact}, ${email})`, `Du ${frDate(checkin)} au ${frDate(checkout)}, ${nights} nuit(s), ${adults} adulte(s)`, `Voyageurs : ${guests}`,
    `Total ${a.total} ${stay.currency}, acompte ${a.deposit} ${stay.currency}`, `Expire : ${until}`,
    "⚠️ Bloquer la suite dans Octorate jusqu'à cette date.", emailed ? "La lettre part par e-mail toute seule." : "⚠️ Lettre à envoyer : appli équipe, Réglages > Agences."];
  if (!agency.name.startsWith("TEST ")) try { /* une agence « TEST … » ne dérange personne */
    if (pushEnabled()) await pushTo(db, await officeIds(db), { title, body: L.slice(0, 2).join(" · "), url: "#reglages", tag: "option-" + suite + checkin });
    if (tgEnabled() && s.telegram_group_id) await send(s.telegram_group_id, `<b>${esc(title)}</b>\n` + L.map(esc).join("\n"));
  } catch (e) { console.error(e); }
  return json({ ok: true, letter: text, email, emailed, expiresAt: expires.toISOString() }, 200, { "Cache-Control": "no-store" });
}

Deno.serve(async (req) => {
  const pre = preflight(req); if (pre) return pre;
  const db = serviceClient(), action = new URL(req.url).searchParams.get("action");
  try {
    if (action === "outbox" || action === "sent") {
      if (!(await mailAuth(db, req))) return error("auth", "Non autorisé", 401);
      if (action === "outbox") return await outbox(db);
      const ids = ((await readJson<{ ids?: unknown[] }>(req)).ids || []).map((x) => str(x, 40)).filter((x) => /^[0-9a-f-]{36}$/.test(x)).slice(0, 50);
      if (ids.length) { const { error: e } = await db.from("agency_options").update({ mailed_at: new Date().toISOString() }).in("id", ids); if (e) throw e; }
      return json({ ok: true });
    }
    if (req.method !== "POST") return error("method", "POST attendu.", 405);
    return await option(db, req);
  } catch (e) { console.error(e); return error("server", "Erreur du serveur.", 500); }
});
