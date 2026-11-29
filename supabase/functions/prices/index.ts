// Prix du site web, contrat : docs/CONTEXTE-SITE-WEB.md section 5.
//   GET  /prices?from=2026-12-01&to=2026-12-31            -> prix publics (PriceLabs)
//   POST /prices { code, from, to }                        -> prix agences = prix public × (1 − remise de l'agence), 401 si code faux
// Secrets : PRICELABS_API_KEY ; PRICELABS_LISTINGS = JSON {"paix":{"id":"<listing>","pms":"<pms>"}, ...} (une entrée par suite,
// clés = identifiants du site : paix harmonie gratitude lumiere abondance clemence amour joie).
// Les réponses PriceLabs sont gardées 3 h dans site_price_cache (PriceLabs : 60 requêtes/min, 1000/h, facturé par annonce).
// Déployer sans vérification JWT (appelé par le site public) : supabase functions deploy prices --no-verify-jwt
import { json, error, preflight, readJson, str, isDate } from "../_shared/http.ts";
import { serviceClient, type Db } from "../_shared/supabase.ts";

const NAMES: Record<string, string> = { paix: "Paix", harmonie: "Harmonie", gratitude: "Gratitude", lumiere: "Lumière", abondance: "Abondance", clemence: "Clémence", amour: "Amour", joie: "Joie" };
const TTL_MS = 3 * 3600 * 1000;
const MAX_SPAN_DAYS = 120;

type Day = { date: string; price: number; minStay: number; available: boolean };
type Room = { id: string; name: string; days: Day[] };
type Payload = { ok: true; currency: string; audience: "public" | "agency"; agency?: string; discount?: number; bookingCode?: string; rooms: Room[]; updatedAt: string };

function spanDays(a: string, b: string) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
async function sha256(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* Un jour PriceLabs -> un jour du contrat. Les noms de champs suivent la doc de /v1/listing_prices ;
   à vérifier sur la première vraie réponse (le prix « user_price » remplace « price » quand un prix manuel est posé). */
function mapDay(d: Record<string, unknown>): Day | null {
  const date = str(d.date, 10); if (!isDate(date)) return null;
  const user = Number(d.user_price), base = Number(d.price);
  const price = user > 0 ? user : base > 0 ? base : 0;
  const minStay = Math.max(1, Number(d.min_stay ?? d.minStay ?? 1) || 1);
  const status = str(d.booking_status ?? d.bookingStatus ?? "", 40).toLowerCase();
  const available = !(status.includes("booked") || status.includes("blocked") || status === "unavailable");
  return { date, price: Math.round(price), minStay, available };
}

async function fromPriceLabs(from: string, to: string): Promise<Payload> {
  const key = Deno.env.get("PRICELABS_API_KEY"); const raw = Deno.env.get("PRICELABS_LISTINGS");
  if (!key || !raw) throw new Error("not-configured");
  const listings = JSON.parse(raw) as Record<string, { id: string; pms: string }>;
  const ids = Object.keys(listings);
  const res = await fetch("https://api.pricelabs.co/v1/listing_prices", {
    method: "POST",
    headers: { "X-API-Key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ listings: ids.map((k) => ({ id: listings[k].id, pms: listings[k].pms, dateFrom: from, dateTo: to })) }),
  });
  if (!res.ok) throw new Error("pricelabs-" + res.status);
  const body = await res.json();
  const arr: Record<string, unknown>[] = Array.isArray(body) ? body : (body?.listings ?? body?.data ?? []);
  let currency = "EUR";
  const rooms: Room[] = ids.map((k) => {
    const hit = arr.find((x) => String(x.id) === String(listings[k].id)) as Record<string, unknown> | undefined;
    if (hit?.currency) currency = String(hit.currency);
    const days = ((hit?.data as Record<string, unknown>[]) || []).map(mapDay).filter(Boolean) as Day[];
    return { id: k, name: NAMES[k] || k, days };
  });
  return { ok: true, currency, audience: "public", rooms, updatedAt: new Date().toISOString() };
}

async function publicPrices(db: Db, from: string, to: string): Promise<Payload> {
  const key = from + ":" + to;
  const { data: hit } = await db.from("site_price_cache").select("payload, fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < TTL_MS) return hit.payload as Payload;
  try {
    const fresh = await fromPriceLabs(from, to);
    await db.from("site_price_cache").upsert({ key, payload: fresh, fetched_at: new Date().toISOString() });
    return fresh;
  } catch (e) {
    if (hit) return hit.payload as Payload; // PriceLabs en panne : l'ancien prix plutôt que rien
    throw e;
  }
}

Deno.serve(async (req) => {
  const pre = preflight(req); if (pre) return pre;
  const u = new URL(req.url);
  const body = req.method === "POST" ? await readJson<{ code?: string; from?: string; to?: string }>(req) : {};
  const from = str(body.from ?? u.searchParams.get("from"), 10), to = str(body.to ?? u.searchParams.get("to"), 10);
  if (!isDate(from) || !isDate(to) || spanDays(from, to) < 0) return error("dates", "Dates invalides.");
  if (spanDays(from, to) > MAX_SPAN_DAYS) return error("span", "Au plus " + MAX_SPAN_DAYS + " jours par demande.");
  const db = serviceClient();

  let agency: { id: string; name: string; discount: number; booking_code: string | null } | null = null;
  if (req.method === "POST") {
    const code = str(body.code, 80).toUpperCase();
    if (code) {
      const { data } = await db.from("agencies").select("id, name, discount, booking_code").eq("code_hash", await sha256(code)).eq("active", true).maybeSingle();
      agency = data;
    }
    if (!agency) { await new Promise((r) => setTimeout(r, 600)); return error("bad-code", "Code agence inconnu.", 401); }
    db.from("agencies").update({ last_used_at: new Date().toISOString() }).eq("id", agency.id).then(() => {});
  }

  let pub: Payload;
  try { pub = await publicPrices(db, from, to); }
  catch (e) { console.error(e); return error("prices", "Prix indisponibles pour le moment.", 503); }

  if (!agency) return json(pub, 200, { "Cache-Control": "public, max-age=900" });
  const k = 1 - Number(agency.discount);
  const out: Payload = {
    ...pub, audience: "agency", agency: agency.name, discount: Number(agency.discount), bookingCode: agency.booking_code || undefined,
    rooms: pub.rooms.map((r) => ({ ...r, days: r.days.map((d) => ({ ...d, price: Math.round(d.price * k) })) })),
  };
  return json(out, 200, { "Cache-Control": "no-store" });
});
