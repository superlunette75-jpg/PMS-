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

/* ---------- live availability from the Octorate booking engine ----------
   GET /prices?action=avail&checkin=2026-12-20&checkout=2026-12-22&pax=2
   -> { ok, source: "octorate", currency, suites: { paix: { available, total, flexible, roomId } } }
   Read from the engine's public result page (its schema.org offers), the same page a guest sees, kept 10 minutes. */
const ROOM_IDS: Record<string, number> = { paix: 953721, harmonie: 953717, gratitude: 953718, lumiere: 953706, abondance: 953719, clemence: 953720, amour: 953722, joie: 953708 };
const NAME_KEYS: [string, RegExp][] = [["paix", /paix/i], ["harmonie", /harmonie/i], ["gratitude", /gratitude/i], ["lumiere", /lumi[eè]re/i], ["abondance", /abondance/i], ["clemence", /cl[eé]mence/i], ["amour", /amour/i], ["joie", /joie/i]];
const AVAIL_TTL_MS = 10 * 60 * 1000;

async function octorateAvailability(db: Db, checkin: string, checkout: string, pax: number) {
  const key = "avail:" + checkin + ":" + checkout + ":" + pax;
  const { data: hit } = await db.from("site_price_cache").select("payload, fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < AVAIL_TTL_MS) return hit.payload;
  const site = Deno.env.get("OCTORATE_SITEKEY") || "octosite696960";
  const url = "https://book.octorate.com/octobook/site/reservation/result.xhtml?siteKey=" + site + "&lang=en&checkin=" + checkin + "&checkout=" + checkout + "&pax=" + pax;
  const res = await fetch(url, { headers: { "Accept-Language": "en" } });
  if (!res.ok) throw new Error("octorate-" + res.status);
  const html = await res.text();
  const m = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const suites: Record<string, { available: boolean; total: number | null; flexible: number | null; roomId: number }> = {};
  for (const [id] of NAME_KEYS) suites[id] = { available: false, total: null, flexible: null, roomId: ROOM_IDS[id] };
  let currency = "MAD";
  if (m) {
    const ld = JSON.parse(m[1]);
    for (const o of (ld.makesOffer || []) as Record<string, any>[]) {
      const hitKey = NAME_KEYS.find(([, re]) => re.test(String(o.name || "")));
      if (!hitKey || !String(o.availability || "").endsWith("InStock")) continue;
      const props: Record<string, string> = {};
      for (const p of o.additionalProperty || []) props[p.name] = String(p.value);
      if (props.rate_plan_name && /paquet|package/i.test(props.rate_plan_name)) continue; /* packages are sold apart */
      const price = Number(o.priceSpecification?.price) || null;
      if (o.priceSpecification?.priceCurrency) currency = o.priceSpecification.priceCurrency;
      const s = suites[hitKey[0]];
      s.available = true;
      if (price && (s.total == null || price < s.total)) s.total = price;
      if (price && props.free_cancellation !== "false" && (s.flexible == null || price < s.flexible)) s.flexible = price;
    }
  }
  const payload = { ok: true, source: "octorate", checkin, checkout, pax, currency, suites, updatedAt: new Date().toISOString() };
  await db.from("site_price_cache").upsert({ key, payload, fetched_at: new Date().toISOString() });
  return payload;
}

/* ---------- public "from" prices, read from the Octorate engine ----------
   GET /prices?action=from -> same shape as the PriceLabs payload (rooms[].days[] with a nightly price), so the site
   shows the lowest nightly rate a guest really pays on the engine (breakfast included, any rate plan) over the next
   ~60 days. PriceLabs is only the price suggestion pushed to Octorate: the engine adds its rate plans on top, so
   PriceLabs figures must not be shown to the public. Sampled on 2-night stays every 5 days, kept 6 hours. */
const FROM_TTL_MS = 6 * 3600 * 1000;
function isoDay(d: Date) { return d.toISOString().slice(0, 10); }
async function octorateFrom(db: Db) {
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const key = "from:" + isoDay(today);
  const { data: hit } = await db.from("site_price_cache").select("payload, fetched_at").eq("key", key).maybeSingle();
  if (hit && Date.now() - Date.parse(hit.fetched_at) < FROM_TTL_MS) return hit.payload;
  const stays: [string, string][] = [];
  for (let off = 2; off <= 60; off += 5) {
    const a = new Date(today.getTime() + off * 864e5), b = new Date(a.getTime() + 2 * 864e5);
    stays.push([isoDay(a), isoDay(b)]);
  }
  const results = await Promise.allSettled(stays.map(([ci, co]) => octorateAvailability(db, ci, co, 2)));
  let currency = "MAD";
  const rooms = NAME_KEYS.map(([id]) => ({ id, name: NAMES[id] || id, days: [] as Day[] }));
  results.forEach((r, i) => {
    if (r.status !== "fulfilled") return;
    const p = r.value as { currency: string; suites: Record<string, { available: boolean; total: number | null }> };
    currency = p.currency || currency;
    for (const room of rooms) {
      const s = p.suites[room.id];
      if (s?.available && s.total) room.days.push({ date: stays[i][0], price: Math.round(s.total / 2), minStay: 1, available: true });
    }
  });
  if (!results.some((r) => r.status === "fulfilled")) throw new Error("octorate-from");
  const payload = { ok: true, source: "octorate", currency, audience: "public", rooms, updatedAt: new Date().toISOString() };
  await db.from("site_price_cache").upsert({ key, payload, fetched_at: new Date().toISOString() });
  return payload;
}

Deno.serve(async (req) => {
  const pre = preflight(req); if (pre) return pre;
  const u = new URL(req.url);
  if (u.searchParams.get("action") === "from") {
    try { return json(await octorateFrom(serviceClient()), 200, { "Cache-Control": "public, max-age=1800" }); }
    catch (e) { console.error(e); return error("from", "Prix indisponibles pour le moment.", 503); }
  }
  if (u.searchParams.get("action") === "avail") {
    const ci = str(u.searchParams.get("checkin"), 10), co = str(u.searchParams.get("checkout"), 10);
    const pax = Math.max(1, Math.min(6, Number(u.searchParams.get("pax")) || 2));
    if (!isDate(ci) || !isDate(co) || spanDays(ci, co) < 1 || spanDays(ci, co) > 60) return error("dates", "Dates invalides.");
    try { return json(await octorateAvailability(serviceClient(), ci, co, pax), 200, { "Cache-Control": "public, max-age=300" }); }
    catch (e) { console.error(e); return error("avail", "Disponibilités indisponibles pour le moment.", 503); }
  }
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
