// POST /checkin : fiche client du guide -> guests + stays, passeports des adultes, copie vers la Google Sheet, alerte réception.
// Corps : { guest: {...champs du formulaire..., adults, children, travellers: [{first, last, passport, photo: "data:image/jpeg;base64,..."}]},
//           sheet: {...clés françaises pour la feuille...}, stayToken?: uuid }
// Les photos de passeport sont facultatives (le guide ne les demande plus depuis le 02/12/2026) ; si elles sont envoyées,
// elles vont dans le stockage privé « passports » (lecture : réception et gérants).
// Réponse : { ok, stayToken }
import { json, error, preflight, readJson, str, int, isDate, isTime, phoneE164 } from "../_shared/http.ts";
import { serviceClient, setting, type Db } from "../_shared/supabase.ts";
import { notifyCheckin } from "../_shared/notify.ts";

type Traveller = { first: string; last: string; passport: string; photo: string };
const MAX_PHOTO = 4 * 1024 * 1024;

function readTravellers(raw: unknown, adults: number, first: string, last: string): Traveller[] | string {
  const list = Array.isArray(raw) ? raw.slice(0, adults) : [];
  if (list.length !== adults) return "Passeport manquant pour un voyageur adulte.";
  const out: Traveller[] = [];
  for (let i = 0; i < list.length; i++) {
    const t = (list[i] || {}) as Record<string, unknown>;
    const row = { first: i === 0 ? first : str(t.first, 80), last: i === 0 ? last : str(t.last, 80), passport: str(t.passport, 30).toUpperCase().replace(/\s+/g, ""), photo: str(t.photo, 7_000_000) };
    if (!row.first || !row.last) return `Nom manquant pour le voyageur ${i + 1}.`;
    if (!/^[A-Z0-9<-]{5,20}$/.test(row.passport)) return `Numéro de passeport invalide pour le voyageur ${i + 1}.`;
    if (row.photo && !/^data:image\/(jpeg|png);base64,/.test(row.photo)) row.photo = "";   // photo facultative
    out.push(row);
  }
  return out;
}

async function storePhotos(db: Db, stayId: string, list: Traveller[]) {
  const saved = [];
  for (let i = 0; i < list.length; i++) {
    const t = list[i], m = t.photo.match(/^data:image\/(jpeg|png);base64,(.+)$/);
    if (!m) { saved.push({ first: t.first, last: t.last, passport: t.passport }); continue; }
    const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    if (bytes.length > MAX_PHOTO) throw new Error("photo trop lourde");
    const path = `${stayId}/${i + 1}-${crypto.randomUUID().slice(0, 8)}.${m[1] === "png" ? "png" : "jpg"}`;
    const { error: ue } = await db.storage.from("passports").upload(path, bytes, { contentType: "image/" + m[1], upsert: true });
    if (ue) throw ue;
    saved.push({ first: t.first, last: t.last, passport: t.passport, photo: path });
  }
  return saved;
}

Deno.serve(async (req) => {
  const pre = preflight(req); if (pre) return pre;
  if (req.method !== "POST") return error("method", "POST attendu", 405);
  const body = await readJson<{ guest?: Record<string, unknown>; sheet?: Record<string, unknown>; stayToken?: string }>(req);
  const g = body.guest || {};
  if (str(g.trap)) return json({ ok: true, stayToken: null }); // robot : on ne garde rien

  const first = str(g.first, 80), last = str(g.last, 80), phone = phoneE164(str(g.mobile, 40));
  const arrival = str(g.arrival, 10), departure = str(g.departure, 10);
  if (!first || !phone) return error("missing", "Prénom et mobile (WhatsApp) sont obligatoires.");
  if (!isDate(arrival) || !isDate(departure) || departure <= arrival) return error("dates", "Dates de séjour invalides.");
  const email = str(g.email, 120).toLowerCase();
  const lang = ["fr", "en", "es", "de", "ar"].includes(str(g.lang)) ? str(g.lang) : "fr";
  const adults = int(g.adults, 1, 1, 20), children = int(g.children, 0, 0, 20);
  const travellers = readTravellers(g.travellers, adults, first, last);
  if (typeof travellers === "string") return error("passport", travellers);

  const db = serviceClient();
  const guestRow = {
    first_name: first, last_name: last, email: email || null, phone_e164: phone,
    nationality: str(g.nationality, 80) || null, country: str(g.country, 80) || null, city: str(g.city, 80) || null,
    lang, offers_optin: !!g.offers,
  };
  const { data: guest, error: ge } = await db.from("guests").upsert(guestRow, { onConflict: "phone_e164" }).select("id").single();
  if (ge || !guest) { console.error(ge); return error("db", "Enregistrement impossible.", 500); }

  const stayRow = {
    guest_id: guest.id, arrival, departure, people: Math.min(40, adults + children), adults, children, suite: str(g.suite, 60) || null,
    purpose: str(g.purpose, 30) || null, purpose_other: str(g.purposeOther, 120) || null,
    source: str(g.source, 30) || null, source_other: str(g.sourceOther, 120) || null,
    checkout_time: isTime(str(g.checkout)) ? str(g.checkout) : null, flight_out: isTime(str(g.flightOut)) ? str(g.flightOut) : null,
    transfer_wish: str(g.transfer, 10) || null, raw: body.sheet || null,
  };
  let stay: { id: string; token: string; travellers?: { photo?: string }[] } | null = null;
  const token = str(body.stayToken, 40);
  if (/^[0-9a-f-]{36}$/.test(token)) {
    const { data } = await db.from("stays").update(stayRow).eq("token", token).eq("guest_id", guest.id).select("id, token, travellers").maybeSingle();
    stay = data;
  }
  if (!stay) {
    const { data, error: se } = await db.from("stays").insert(stayRow).select("id, token, travellers").single();
    if (se || !data) { console.error(se); return error("db", "Enregistrement impossible.", 500); }
    stay = data;
  }

  // Passeports : nouvelles photos enregistrées, anciennes photos de ce séjour supprimées.
  try {
    const saved = await storePhotos(db, stay.id, travellers);
    await db.from("stays").update({ travellers: saved }).eq("id", stay.id);
    const old = (stay.travellers || []).map((t) => t.photo).filter((p): p is string => !!p && !saved.some((s) => s.photo === p));
    if (old.length) await db.storage.from("passports").remove(old);
  } catch (e) { console.error("passports", e); return error("passport_store", "Les photos de passeport n'ont pas pu être enregistrées. Réessayez.", 500); }

  // Copie dans la Google Sheet (Apps Script existant), sans bloquer la réponse si elle échoue.
  const script = Deno.env.get("APPS_SCRIPT_URL") || await setting(db, "apps_script_url");
  const tasks: Promise<unknown>[] = [notifyCheckin(db, stay.id)];
  if (script && body.sheet) {
    tasks.push(fetch(script, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...body.sheet, "Token séjour": stay.token }) })
      .catch((e) => console.error("sheet", e)));
  }
  await Promise.allSettled(tasks);
  return json({ ok: true, stayToken: stay.token });
});
