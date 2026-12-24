// Réservations Octorate.
//  POST /octorate?action=mail    en-tête x-mail-secret (réglage octorate_mail_secret) : un e-mail transmis par le script Gmail
//      corps { messageId, from, subject, date, body }  -> gardé, analysé, réservation créée / mise à jour / annulée, équipe prévenue
//  POST /octorate?action=ical    x-cron-secret (cron horaire) ou gérant connecté : synchronise les liens iCal des suites
//  POST /octorate?action=reparse gérant connecté, corps { id } : réanalyse un e-mail gardé
// API Octorate (lecture seule, voir _shared/octorate_api.ts) :
//  POST /octorate?action=connect   gérant : lien d'autorisation Octorate (OAuth) à ouvrir
//  GET  /octorate/oauth            page de retour d'Octorate (?code&state) : jetons gardés, webhooks abonnés, première lecture
//  POST /octorate/hook             webhooks Octorate (signés HMAC-SHA1 avec la clé webhook)
//  POST /octorate?action=apistatus gérant : état de la connexion ; action=apisync : relit les réservations à venir
//  Mode (réglage octorate_api_mode) : « test » = rien n'est écrit dans les réservations ; « live » = réservations + équipe prévenue.
import { json, error, preflight, readJson, str, CORS } from "../_shared/http.ts";
import { OCT_AUTHORIZE, OCT_EVENTS, octEnabled, redirectUri, hookUrl, exchangeCode, accessFor, apiLogin, get, post, list, signatureOk, fromApi, ApiRes, OctExtra, OCT_API } from "../_shared/octorate_api.ts";
import { serviceClient, settingsMap, staffFromAuth, Db } from "../_shared/supabase.ts";
import { send, esc, tgEnabled } from "../_shared/telegram.ts";
import { pushTo, officeIds } from "../_shared/push.ts";
import { frDate } from "../_shared/time.ts";
import { parseMail, canonicalRef, parseIcal, isBlock, suiteFromNumber, nightsBetween, ParsedMail } from "../_shared/octorate.ts";

const CANCELLED = "Paiement annulé", CONFIRMED = "Réservation confirmée";

async function announce(db: Db, s: Record<string, string>, title: string, lines: string[]) {
  if (s.__quiet) return;
  await pushTo(db, await officeIds(db), { title, body: lines.join(" · "), url: "#jour", tag: "booking-" + title });
  if (tgEnabled() && s.telegram_group_id) await send(s.telegram_group_id, `<b>${esc(title)}</b>\n` + lines.map(esc).join("\n"), { threadId: s.topic_checkin || undefined });
}

/* Applique un e-mail analysé à la table des réservations. Renvoie le statut de l'e-mail. */
async function applyMail(db: Db, p: ParsedMail, s: Record<string, string>, mailId: string): Promise<{ status: string; ref?: string; error?: string }> {
  const ref = canonicalRef(p);
  if (!ref && !p.arrival) return { status: "ignored", error: "Pas une réservation (ni référence ni dates)" };
  if (!ref) return { status: "needs_review", error: "Référence introuvable" };
  const { data: existing } = await db.from("lh_reservations").select("ref, status, arrival, departure, rooms, first_name, last_name, source").eq("ref", ref).maybeSingle();
  const name = [p.firstName, p.lastName].filter(Boolean).join(" ") || (existing ? [existing.first_name, existing.last_name].filter(Boolean).join(" ") : "Client");
  // Déjà reçue par l'API Octorate (plus fiable que l'e-mail) : l'e-mail ne change rien et ne prévient personne.
  if (existing?.source === "octorate-api") return { status: "parsed", ref, error: "Déjà reçue par l'API Octorate" };
  if (!existing) {
    const { data: linked } = await db.from("lh_reservations").select("ref").eq("oct_ref", ref).limit(1).maybeSingle();
    if (linked) return { status: "parsed", ref: linked.ref, error: "Déjà reçue par l'API Octorate" };
  }

  if (p.kind === "cancelled") {
    if (existing) await db.from("lh_reservations").update({ status: CANCELLED, cancelled_on: new Date().toISOString().slice(0, 10), updated_at: new Date().toISOString() }).eq("ref", ref);
    else if (p.arrival && p.departure) await db.from("lh_reservations").insert(row(p, ref, mailId, CANCELLED));
    else return { status: "needs_review", ref, error: "Annulation d'une réservation inconnue, sans dates" };
    const a = p.arrival || existing?.arrival, d = p.departure || existing?.departure;
    await announce(db, s, "❌ Annulation · " + name, [p.channel || "Octorate", a && d ? frDate(a) + " → " + frDate(d) : "", existing?.rooms ? "Suite " + existing.rooms : ""].filter(Boolean));
    return { status: "cancelled", ref };
  }
  if (!p.arrival || !p.departure) return { status: "needs_review", ref, error: "Dates introuvables" };
  const r = row(p, ref, mailId, CONFIRMED);
  if (existing) {
    // Mise à jour : ne pas effacer ce que l'e-mail ne précise pas (suite remplie par l'iCal, par exemple).
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(r)) if (v != null && v !== "" && k !== "ref") patch[k] = v;
    if (existing.status === CANCELLED && p.kind !== "modified") delete patch.status;
    await db.from("lh_reservations").update(patch).eq("ref", ref);
  } else {
    await db.from("lh_reservations").insert(r);
    // Une ligne iCal pour la même suite et les mêmes dates fait doublon : on la retire, en gardant sa suite.
    const { data: dup } = await db.from("lh_reservations").select("ref, rooms").eq("source", "ical").eq("arrival", p.arrival).eq("departure", p.departure);
    for (const x of dup || []) {
      if (!r.rooms || x.rooms === r.rooms) {
        if (!r.rooms && x.rooms) await db.from("lh_reservations").update({ rooms: x.rooms }).eq("ref", ref);
        await db.from("lh_reservations").delete().eq("ref", x.ref);
        if (!r.rooms) break;
      }
    }
  }
  const pax = (p.adults || 0) + (p.children || 0);
  await announce(db, s, (existing ? "✏️ Réservation modifiée · " : "🛎 Nouvelle réservation · ") + name, [
    p.channel || "Octorate", frDate(p.arrival) + " → " + frDate(p.departure) + " (" + nightsBetween(p.arrival, p.departure) + " nuits)",
    r.rooms ? "Suite " + r.rooms : p.roomType || "", pax ? pax + " pers." : "", p.total != null ? p.total + " " + (p.currency || "") : "",
  ].filter(Boolean));
  return { status: "parsed", ref };
}

function row(p: ParsedMail, ref: string, mailId: string, status: string) {
  const nights = p.arrival && p.departure ? nightsBetween(p.arrival, p.departure) : null;
  return {
    ref, source: "octorate-mail", source_ref: mailId, channel: p.channel || "Octorate", first_name: p.firstName || null, last_name: p.lastName || null,
    email: p.email || null, phone: p.phone || null, arrival: p.arrival || null, departure: p.departure || null, nights, eta: p.eta || null,
    notes: p.notes || null, status, room_types: p.roomType || null, rooms: p.rooms || null, rooms_count: 1,
    adults: p.adults ?? null, children: p.children ?? 0, total: p.currency === "MAD" ? p.total ?? null : null, currency: p.currency || null,
    comments: p.currency && p.currency !== "MAD" && p.total != null ? `Montant : ${p.total} ${p.currency}` : null,
    booked_on: new Date().toISOString().slice(0, 10), updated_at: new Date().toISOString(),
  };
}

async function handleMail(db: Db, req: Request) {
  const s = await settingsMap(db);
  if (!s.octorate_mail_secret || req.headers.get("x-mail-secret") !== s.octorate_mail_secret) return error("auth", "Non autorisé", 401);
  const b = await readJson<Record<string, unknown>>(req);
  const messageId = str(b.messageId, 300), subject = str(b.subject, 500), body = str(b.html, 300000) || str(b.text, 200000) || str(b.body, 200000);
  if (!body) return error("input", "E-mail vide.");
  if (b.dry === true) { const p = parseMail(subject, body); return json({ ok: true, dry: true, ref: canonicalRef(p), parsed: p }); }   // test : lecture seule
  if (b.notify === false) s.__quiet = "1";                                                                                         // test : sans prévenir l'équipe
  if (messageId) {
    const { data: seen } = await db.from("inbound_emails").select("id, status").eq("message_id", messageId).maybeSingle();
    if (seen) return json({ ok: true, duplicate: true, status: seen.status });
  }
  const { data: mail, error: e } = await db.from("inbound_emails").insert({ message_id: messageId || null, from_addr: str(b.from, 300), subject, sent_at: b.date ? new Date(String(b.date)).toISOString() : null, body }).select("id").single();
  if (e || !mail) return error("db", "Enregistrement impossible : " + (e?.message || ""), 500);
  return json({ ok: true, ...(await analyse(db, s, mail.id, subject, body)) });
}

async function analyse(db: Db, s: Record<string, string>, id: string, subject: string, body: string) {
  let parsed: ParsedMail | null = null, res: { status: string; ref?: string; error?: string };
  try { parsed = parseMail(subject, body); res = await applyMail(db, parsed, s, id); }
  catch (err) { console.error(err); res = { status: "error", error: String(err) }; }
  await db.from("inbound_emails").update({ status: res.status, ref: res.ref || null, parsed, error: res.error || (parsed?.missing.length ? "Manque : " + parsed.missing.join(", ") : null) }).eq("id", id);
  return res;
}

async function syncIcal(db: Db) {
  const s = await settingsMap(db);
  let feeds: Record<string, string> = {};
  try { feeds = JSON.parse(s.ical_feeds || "{}"); } catch { /* vide */ }
  const today = new Date().toISOString().slice(0, 10);
  const report = { at: new Date().toISOString(), feeds: 0, events: 0, created: 0, filled: 0, removed: 0, errors: [] as string[] };
  for (const [no, url] of Object.entries(feeds)) {
    const suite = suiteFromNumber(Number(no)); if (!suite || !/^https?:\/\//.test(url || "")) continue;
    report.feeds++;
    let events;
    try {
      const r = await fetch(url, { headers: { "User-Agent": "LaMoun-PMS/1.0 (ical sync)" } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      events = parseIcal(await r.text()).filter((e) => !isBlock(e) && e.end >= today);
    } catch (err) { report.errors.push(`Suite ${no} : ${err instanceof Error ? err.message : err}`); continue; }
    report.events += events.length;
    const seen = new Set<string>();
    for (const e of events) {
      const ref = `ICAL-${no}-${await shortHash(e.uid)}`; seen.add(ref);
      // Réservation déjà connue (e-mail Octorate ou Little Hotel) aux mêmes dates : on complète la suite, pas de doublon.
      const { data: same } = await db.from("lh_reservations").select("ref, rooms").neq("source", "ical").neq("status", CANCELLED).eq("arrival", e.start).eq("departure", e.end);
      const match = (same || []).find((x) => x.rooms === suite) || (same || []).find((x) => !x.rooms);
      if (match) {
        if (!match.rooms) { await db.from("lh_reservations").update({ rooms: suite }).eq("ref", match.ref); report.filled++; }
        await db.from("lh_reservations").delete().eq("ref", ref);
        continue;
      }
      const name = e.summary && !/^(reserved|booked|réservé|prenotato|reservation|booking)\b/i.test(e.summary) ? e.summary.slice(0, 80) : "Réservé (iCal)";
      const { data: had } = await db.from("lh_reservations").select("ref").eq("ref", ref).maybeSingle();
      await db.from("lh_reservations").upsert({ ref, source: "ical", source_ref: e.uid, channel: "iCal", last_name: name, arrival: e.start, departure: e.end, nights: nightsBetween(e.start, e.end), rooms: suite, rooms_count: 1, status: CONFIRMED, notes: e.description ? e.description.slice(0, 300) : null, updated_at: new Date().toISOString() }, { onConflict: "ref" });
      if (!had) report.created++;
    }
    // Disparu du calendrier (et pas encore commencé) : annulé.
    const { data: old } = await db.from("lh_reservations").select("ref").eq("source", "ical").eq("rooms", suite).gte("arrival", today).neq("status", CANCELLED);
    for (const o of old || []) if (!seen.has(o.ref)) { await db.from("lh_reservations").update({ status: CANCELLED, cancelled_on: today }).eq("ref", o.ref); report.removed++; }
  }
  await db.from("settings").upsert({ key: "ical_last_sync", value: JSON.stringify(report) });
  return report;
}
async function shortHash(s: string) {
  const b = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(s)));
  return Array.from(b.slice(0, 6)).map((x) => x.toString(16).padStart(2, "0")).join("");
}

/* ---------- API Octorate ---------- */
const ADMIN_URL = (Deno.env.get("ADMIN_URL") || "https://lamoun-equip.netlify.app").replace(/\/$/, "");
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (d: string, n: number) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 86400e3).toISOString().slice(0, 10);

/* Réservation lue par l'API ou un webhook -> table des réservations (mode « live » seulement).
   Octorate envoie une ligne par chambre (même référence) : elles sont regroupées dans une seule réservation, avec le détail
   par chambre dans oct_rooms. Une réservation importée de Little Hotel (ou reçue par e-mail) aux mêmes dates et dans la même
   suite est reprise telle quelle (sa référence et ses paiements restent), au lieu de créer un doublon. */
type OctRoom = { room: string | null; cancelled: boolean; arrival: string; departure: string; total: number | null; currency: string | null; adults: number | null; children: number | null;
  extras?: OctExtra[]; commission?: number; city_tax?: number; paid?: number; gross?: number };
const splitRooms = (x: unknown) => String(x || "").split(",").map((t) => t.trim()).filter(Boolean);
const RES_COLS = "ref, status, arrival, departure, rooms, source, oct_rooms";

async function findApiRow(db: Db, ref: string, p: ApiRes) {
  const { data: same } = await db.from("lh_reservations").select(RES_COLS).eq("ref", ref).maybeSingle();
  if (same) return { ex: same, adopt: false };
  const { data: linked } = await db.from("lh_reservations").select(RES_COLS).eq("oct_ref", ref).limit(1).maybeSingle();
  if (linked) return { ex: linked, adopt: false };
  if (p.kind === "cancelled" || !p.rooms) return { ex: null, adopt: false };
  const { data: cand } = await db.from("lh_reservations").select(RES_COLS).in("source", ["littlehotel", "octorate-mail", "ical"]).is("oct_ref", null)
    .eq("arrival", p.arrival!).eq("departure", p.departure!).neq("status", CANCELLED);
  const hit = (cand || []).find((x) => splitRooms(x.rooms).includes(p.rooms!));
  return { ex: hit || null, adopt: !!hit };
}

async function applyApi(db: Db, p: ApiRes, s: Record<string, string>, quiet = false): Promise<{ status: string; ref?: string; error?: string }> {
  const ref = canonicalRef(p);
  if (!ref) return { status: "error", error: "Référence introuvable" };
  if (!p.arrival || !p.departure) return { status: "error", ref, error: "Dates introuvables" };
  const { ex, adopt } = await findApiRow(db, ref, p);

  // Détail par chambre, puis la réservation entière (chambres actives ; toutes annulées = réservation annulée).
  const map: Record<string, OctRoom> = { ...((ex?.oct_rooms as Record<string, OctRoom> | null) || {}) };
  // Le détail (extras, commission, taxe, payé) n'est pas dans la liste des réservations : on garde celui du dernier webhook.
  const key = p.id || p.ref || ref, prev = map[key] || ({} as OctRoom);
  map[key] = { room: p.rooms || p.roomType || null, cancelled: p.kind === "cancelled", arrival: p.arrival, departure: p.departure,
    total: p.total ?? null, currency: p.currency || null, adults: p.adults ?? null, children: p.children ?? null,
    extras: p.extras ?? prev.extras, commission: p.commission ?? prev.commission, city_tax: p.cityTax ?? prev.city_tax, paid: p.paid ?? prev.paid, gross: p.gross ?? prev.gross };
  const all = Object.values(map), act = all.filter((x) => !x.cancelled), use = act.length ? act : all;
  const cancelled = !act.length;
  const sum = (k: "total" | "adults" | "children") => use.every((x) => x[k] != null) ? use.reduce((a, x) => a + (x[k] as number), 0) : undefined;
  const cur = [...new Set(use.map((x) => x.currency).filter(Boolean))];
  const q: ApiRes = { ...p, kind: cancelled ? "cancelled" : "new",
    arrival: use.map((x) => x.arrival).sort()[0], departure: use.map((x) => x.departure).sort().slice(-1)[0],
    rooms: [...new Set(use.map((x) => x.room).filter(Boolean) as string[])].sort().join(", ") || undefined,
    total: cur.length <= 1 ? sum("total") : undefined, currency: cur.length === 1 ? cur[0]! : undefined, adults: sum("adults"), children: sum("children") ?? 0 };
  const r = { ...row(q, ref, p.id || "", cancelled ? CANCELLED : CONFIRMED), source: "octorate-api", oct_ref: ref, oct_rooms: map, rooms_count: use.length } as Record<string, unknown>;
  // Extras, commission, taxe de séjour et payé de toutes les chambres actives.
  const known = (k: keyof OctRoom) => use.some((x) => x[k] != null);
  if (known("extras")) r.oct_extras = use.flatMap((x) => (x.extras || []).map((e) => ({ ...e, room: x.room })));
  if (known("commission")) r.oct_commission = use.reduce((a, x) => a + (Number(x.commission) || 0), 0);
  if (known("city_tax")) r.oct_city_tax = use.reduce((a, x) => a + (Number(x.city_tax) || 0), 0);
  if (known("paid")) r.oct_paid = use.reduce((a, x) => a + (Number(x.paid) || 0), 0);
  if (known("gross")) r.oct_gross = use.reduce((a, x) => a + (Number(x.gross) || 0), 0);
  if (cancelled) r.cancelled_on = today();
  const name = [p.firstName, p.lastName].filter(Boolean).join(" ") || "Client";

  if (ex) {
    // Ligne Little Hotel / e-mail reprise (elle garde son ancienne référence) : seuls les faits de la réservation changent,
    // à la reprise comme ensuite ; le client, les montants et les paiements de Little Hotel restent.
    const keep = adopt || ex.ref !== ref ? ["source", "source_ref", "oct_ref", "oct_rooms", "arrival", "departure", "nights", "rooms", "rooms_count", "status", "cancelled_on", "updated_at",
      "oct_extras", "oct_commission", "oct_city_tax", "oct_paid", "oct_gross"] : null;
    const patch: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(r)) if (v != null && v !== "" && k !== "ref" && k !== "booked_on" && (!keep || keep.includes(k))) patch[k] = v;
    if (patch.channel === "Octorate") delete patch.channel;   // canal inconnu : on garde celui qu'on avait
    await db.from("lh_reservations").update(patch).eq("ref", ex.ref);
  } else {
    await db.from("lh_reservations").insert(r);
  }
  const at = ex ? ex.ref : ref;
  if (quiet) return { status: "applied", ref: at };
  const changed = !ex || ex.arrival !== q.arrival || ex.departure !== q.departure || (q.rooms && ex.rooms !== q.rooms) || (ex.status === CANCELLED) !== cancelled;
  if (!changed) return { status: "applied", ref: at };
  const pax = (q.adults || 0) + (q.children || 0);
  const title = cancelled ? "❌ Annulation · " : ex ? "✏️ Réservation modifiée · " : "🛎 Nouvelle réservation · ";
  await announce(db, s, title + name, [p.channel || "Octorate", frDate(q.arrival!) + " → " + frDate(q.departure!) + " (" + nightsBetween(q.arrival!, q.departure!) + " nuits)",
    q.rooms ? "Suite " + q.rooms : p.roomType || "", pax && !cancelled ? pax + " pers." : "", q.total != null && !cancelled ? q.total + " " + (q.currency || "") : ""].filter(Boolean) as string[]);
  return { status: "applied", ref: at };
}

async function handleHook(db: Db, req: Request) {
  const raw = await req.text();
  let b: Record<string, unknown> = {};
  try { b = JSON.parse(raw); } catch { return error("input", "JSON attendu", 406); }
  // Octorate vérifie l'adresse avant d'abonner un webhook ({ "ping": "…" }, sans signature) : répondre 200.
  if (b.ping != null && b.content == null) return json({ ok: true, pong: true });
  const content = typeof b.content === "string" ? b.content : JSON.stringify(b.content || {});
  const ok = await signatureOk(content, str(b.hmac, 200));
  let res: Record<string, unknown> = {};
  try { res = JSON.parse(content); } catch { /* contenu illisible */ }
  const ev = { type: str(b.type || (b.subscription as Record<string, unknown> | undefined)?.type, 60), reference: str(b.reference, 80), signature_ok: ok, payload: b,
    accommodation_id: str((res.accommodation as Record<string, unknown> | undefined)?.id, 40) || null };
  if (!ok) { await db.from("octorate_events").insert({ ...ev, status: "bad_signature", error: "Signature invalide" }); return error("auth", "Signature invalide", 401); }
  if (!/^RESERVATION_/.test(ev.type)) { await db.from("octorate_events").insert({ ...ev, status: "ignored" }); return json({ ok: true }); }
  const s = await settingsMap(db);
  const p = fromApi(res);
  if (ev.type === "RESERVATION_CANCELLED") p.kind = "cancelled";
  let out: { status: string; ref?: string; error?: string };
  if (s.octorate_api_mode !== "live") out = { status: "test", ref: canonicalRef(p) };
  else { try { out = await applyApi(db, p, s); } catch (err) { console.error(err); out = { status: "error", error: String(err) }; } }
  await db.from("octorate_events").insert({ ...ev, status: out.status, ref: out.ref || null, error: out.error || (p.missing.length ? "Manque : " + p.missing.join(", ") : null), parsed: p });
  return json({ ok: true });   // 200 : Octorate ne renvoie pas ; l'évènement est gardé pour le relire au besoin
}

async function handleOauth(db: Db, url: URL) {
  const back = (state: string, msg = "") => new Response(null, { status: 302, headers: { Location: `${ADMIN_URL}/?octorate=${state}${msg ? "&msg=" + encodeURIComponent(msg.slice(0, 200)) : ""}#reglages` } });
  const code = url.searchParams.get("code") || "", state = url.searchParams.get("state") || "";
  const s = await settingsMap(db);
  const [want, at] = (s.octorate_oauth_state_secret || "").split("|");
  if (!code) return back("err", url.searchParams.get("error_description") || url.searchParams.get("error") || "Autorisation refusée");
  if (!want || state !== want || Date.now() - Number(at || 0) > 30 * 60e3) return back("err", "Lien expiré : relancez « Connecter Octorate » depuis l'appli");
  await db.from("settings").upsert({ key: "octorate_oauth_state_secret", value: "" });
  try {
    const t = await exchangeCode(code);   // le code ne vaut que quelques secondes : échange immédiat
    if (!t.refresh_token) throw new Error("Octorate n'a pas renvoyé de jeton de renouvellement");
    const accs = list(await get(t.access_token, "/accommodation"));
    const sandbox = s.octorate_api_mode !== "live";
    const rows = (accs.length ? accs : [{ id: "inconnu", name: "Établissement Octorate" }]).map((a) => ({
      accommodation_id: String(a.id), name: str(a.name || a.title, 200) || null, refresh_token: t.refresh_token!, access_token: t.access_token, expires_at: t.expires_at,
      sandbox, connected_at: new Date().toISOString(), last_error: null }));
    await db.from("octorate_links").upsert(rows, { onConflict: "accommodation_id" });
    const report = await subscribe(db, t.access_token);
    const sync = await apiSync(db);
    return back("ok", `${rows.length} établissement(s) relié(s) · webhooks : ${report} · ${sync.read} réservation(s) lue(s)`);
  } catch (err) {
    console.error(err);
    return back("err", err instanceof Error ? err.message : String(err));
  }
}

/* Abonne nos webhooks aux évènements de réservation (une seule fois). */
async function subscribe(db: Db, propertyToken: string): Promise<string> {
  const errors: string[] = []; let made = 0, had = 0;
  for (const token of [propertyToken, ""]) {
    try {
      const tk = token || await apiLogin();
      const current = list(await get(tk, "/subscription"));
      const have = new Set(current.filter((x) => String(x.endpoint || x.url || "").includes("/octorate/hook")).map((x) => String(x.type)));
      for (const ev of OCT_EVENTS) {
        if (have.has(ev)) { had++; continue; }
        await post(tk, "/subscription/" + ev, { url: hookUrl() }); made++;
      }
      await db.from("settings").upsert({ key: "octorate_webhooks", value: JSON.stringify({ at: new Date().toISOString(), made, had, url: hookUrl() }) });
      return `${made} créé(s), ${had} déjà là`;
    } catch (err) { errors.push(err instanceof Error ? err.message : String(err)); }
  }
  await db.from("settings").upsert({ key: "octorate_webhooks", value: JSON.stringify({ at: new Date().toISOString(), error: errors.join(" | ") }) });
  return "échec (" + errors[errors.length - 1].slice(0, 120) + ")";
}

/* Relit les réservations à venir de chaque établissement relié (sur demande : chaque appel coûte). */
async function apiSync(db: Db) {
  const s = await settingsMap(db); s.__quiet = "1";
  const live = s.octorate_api_mode === "live";
  const { data: links } = await db.from("octorate_links").select("*");
  const report = { at: new Date().toISOString(), links: 0, read: 0, applied: 0, errors: [] as string[], sample: [] as unknown[] };
  for (const l of links || []) {
    report.links++;
    try {
      const tk = await accessFor(db, l);
      for (let page = 0; page < 5; page++) {   // pages numérotées à partir de 0 chez Octorate
        const q = new URLSearchParams({ type: "STAY", startDate: addDays(today(), -1), endDate: addDays(today(), 400), size: "200", page: String(page) });
        const items = list(await get(tk, `/reservation/${encodeURIComponent(l.accommodation_id)}?${q}`));
        for (const it of items) {
          report.read++;
          const p = fromApi(it);
          if (live) { const r = await applyApi(db, p, s, true); if (r.status === "applied") report.applied++; else report.errors.push(`${r.ref || "?"} : ${r.error}`); }
          else if (report.sample.length < 500) report.sample.push({ id: p.id, ref: canonicalRef(p), kind: p.kind, adults: p.adults, total: p.total, currency: p.currency, arrival: p.arrival, departure: p.departure, rooms: p.rooms || p.roomType, status: p.status, channel: p.channel, missing: p.missing });
        }
        if (items.length < 200) break;
      }
      await db.from("octorate_links").update({ last_sync: new Date().toISOString(), last_error: null }).eq("accommodation_id", l.accommodation_id);
    } catch (err) {
      const m = err instanceof Error ? err.message : String(err);
      report.errors.push(`${l.name || l.accommodation_id} : ${m}`);
      await db.from("octorate_links").update({ last_error: m.slice(0, 500) }).eq("accommodation_id", l.accommodation_id);
    }
  }
  await db.from("octorate_events").insert({ type: "SYNC", status: live ? "applied" : "test", signature_ok: true, error: report.errors.join(" | ").slice(0, 1000) || null, parsed: report });
  return report;
}

/* ---------- Factures et reçus Octorate (lecture seule) ---------- */
const OCT_V2 = OCT_API.replace(/\/v1$/, "/v2");
async function syncInvoices(db: Db, dateType = "LAST_SIXTY_DAYS") {
  const { data: links } = await db.from("octorate_links").select("*");
  const report = { at: new Date().toISOString(), read: 0, errors: [] as string[] };
  for (const l of links || []) {
    try {
      const tk = await accessFor(db, l);
      for (let page = 0; page < 10; page++) {
        const q = new URLSearchParams({ dateType, size: "200", page: String(page), fields: "id,type,date,total,totalNet,description,reservationRefers,reservations,encryptedId,items" });
        const items = list(await getV2(tk, l.accommodation_id, q));
        const rows = items.map((x) => ({
          id: Number(x.id), accommodation_id: l.accommodation_id, type: str(x.type, 40) || null, day: str(x.date, 10) || null,
          number: /\bon\s+([0-9A-Za-z-]+)\s*\//.exec(String(x.description || ""))?.[1] || null,
          total: Number(x.total) || 0, total_net: x.totalNet != null ? Math.round(Number(x.totalNet) * 100) / 100 : null,
          refers: Array.isArray(x.reservationRefers) ? x.reservationRefers.map(String) : [], oct_res_ids: Array.isArray(x.reservations) ? x.reservations.map(Number) : [],
          encrypted_id: str(x.encryptedId, 200) || null, items: Array.isArray(x.items) ? x.items : [], description: str(x.description, 300) || null, synced_at: new Date().toISOString() }));
        if (rows.length) await db.from("oct_invoices").upsert(rows, { onConflict: "id" });
        report.read += rows.length;
        if (items.length < 200) break;
      }
    } catch (err) { report.errors.push(`${l.name || l.accommodation_id} : ${err instanceof Error ? err.message : err}`); }
  }
  await db.from("settings").upsert({ key: "octorate_invoices_sync", value: JSON.stringify(report) });
  return report;
}
async function getV2(token: string, acc: string, q: URLSearchParams) {
  const r = await fetch(`${OCT_V2}/invoice/${encodeURIComponent(acc)}?${q}`, { headers: { Authorization: "Bearer " + token, Accept: "application/json" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`Octorate factures : HTTP ${r.status} ${t.slice(0, 200)}`);
  return JSON.parse(t);
}
async function invoicePdf(db: Db, id: number) {
  const { data: inv } = await db.from("oct_invoices").select("accommodation_id, encrypted_id, type, number").eq("id", id).maybeSingle();
  if (!inv?.encrypted_id) return error("notfound", "Document introuvable : actualisez les factures.", 404);
  const { data: link } = await db.from("octorate_links").select("*").eq("accommodation_id", inv.accommodation_id).maybeSingle();
  if (!link) return error("config", "Établissement non relié à Octorate.", 500);
  const tk = await accessFor(db, link);
  const r = await fetch(`${OCT_V2}/invoice/pdf/${encodeURIComponent(inv.accommodation_id)}/summary/${encodeURIComponent(inv.encrypted_id)}?language=FR`, { headers: { Authorization: "Bearer " + tk, Accept: "application/pdf" } });
  if (!r.ok) return error("octorate", `Octorate n'a pas rendu le PDF (HTTP ${r.status}).`, 502);
  const name = `${inv.type === "INVOICE" ? "Facture" : "Recu"}-${inv.number || id}.pdf`;
  return new Response(r.body, { status: 200, headers: { ...CORS, "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${name}"`, "Cache-Control": "private, no-store" } });
}
/* Ré-applique le dernier webhook gardé de chaque réservation Octorate (sans prévenir l'équipe) : remplit extras,
   commission, taxe de séjour et payé des réservations déjà connues. */
async function replayHooks(db: Db) {
  const s = await settingsMap(db); s.__quiet = "1";
  if (s.octorate_api_mode !== "live") return { skipped: "mode test" };
  const { data } = await db.from("octorate_events").select("reference, received_at, payload").like("type", "RESERVATION_%").eq("signature_ok", true).order("received_at", { ascending: false }).limit(3000);
  const seen = new Set<string>(); const report = { applied: 0, errors: [] as string[] };
  for (const e of data || []) {
    if (!e.reference || seen.has(e.reference)) continue; seen.add(e.reference);
    try {
      const b = e.payload as Record<string, unknown>;
      const res = JSON.parse(typeof b.content === "string" ? b.content : JSON.stringify(b.content || {}));
      const p = fromApi(res); if (String(b.type) === "RESERVATION_CANCELLED") p.kind = "cancelled";
      const r = await applyApi(db, p, s, true);
      if (r.status === "applied") report.applied++; else report.errors.push(`${r.ref || e.reference} : ${r.error}`);
    } catch (err) { report.errors.push(`${e.reference} : ${err instanceof Error ? err.message : err}`); }
  }
  return report;
}

Deno.serve(async (req) => {
  const pre = preflight(req); if (pre) return pre;
  const db = serviceClient();
  const url = new URL(req.url);
  if (/\/oauth\/?$/.test(url.pathname) && req.method === "GET") return handleOauth(db, url);
  if (/\/hook\/?$/.test(url.pathname)) return req.method === "POST" ? handleHook(db, req) : json({ ok: true });
  if (req.method !== "POST") return error("method", "POST attendu", 405);
  const action = url.searchParams.get("action") || "";
  if (action === "mail") return handleMail(db, req);

  const cron = Deno.env.get("CRON_SECRET") && req.headers.get("x-cron-secret") === Deno.env.get("CRON_SECRET");
  const me = cron ? null : await staffFromAuth(db, req);
  // PDF d'une facture ou d'un reçu Octorate : réception et gérants.
  if (action === "invoicepdf") {
    if (!me || !["manager", "reception"].includes(me.access)) return error("auth", "Réservé à la réception.", 403);
    return invoicePdf(db, Number((await readJson<{ id?: number }>(req)).id) || 0);
  }
  if (!cron && me?.access !== "manager") return error("auth", "Réservé aux gérants.", 403);
  if (action === "invoices") return json({ ok: true, report: await syncInvoices(db) });
  if (action === "replay") return json({ ok: true, report: await replayHooks(db) });
  if (action === "ical") return json({ ok: true, report: await syncIcal(db) });
  if (action === "reparse" && me) {
    const b = await readJson<{ id?: string }>(req);
    const { data: m } = await db.from("inbound_emails").select("id, subject, body").eq("id", str(b.id, 40)).maybeSingle();
    if (!m) return error("notfound", "E-mail introuvable.", 404);
    return json({ ok: true, ...(await analyse(db, await settingsMap(db), m.id, m.subject || "", m.body || "")) });
  }
  if (action === "connect" && me) {
    if (!octEnabled()) return error("config", "Codes de l'API Octorate absents (secrets OCTORATE_CLIENT_ID / OCTORATE_CLIENT_SECRET).", 500);
    const state = crypto.randomUUID().replace(/-/g, "");
    await db.from("settings").upsert({ key: "octorate_oauth_state_secret", value: state + "|" + Date.now() });
    const q = new URLSearchParams({ client_id: Deno.env.get("OCTORATE_CLIENT_ID")!, redirect_uri: redirectUri(), state });
    return json({ ok: true, url: OCT_AUTHORIZE + "?" + q });
  }
  if (action === "apistatus" && me) {
    const s = await settingsMap(db);
    const { data: links } = await db.from("octorate_links").select("accommodation_id, name, sandbox, connected_at, last_sync, last_error, expires_at");
    let hooks = null; try { hooks = s.octorate_webhooks ? JSON.parse(s.octorate_webhooks) : null; } catch { /* rien */ }
    return json({ ok: true, enabled: octEnabled(), mode: s.octorate_api_mode || "test", links: links || [], webhooks: hooks, redirectUri: redirectUri(), hookUrl: hookUrl() });
  }
  if (action === "apisync" && (me || cron)) return json({ ok: true, report: await apiSync(db) });
  return error("input", "Action inconnue.");
});
