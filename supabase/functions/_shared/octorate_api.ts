// API Octorate (lecture seule) : OAuth, jetons, réservations, webhooks signés.
// Secrets (Supabase > Edge Functions > Secrets) : OCTORATE_CLIENT_ID, OCTORATE_CLIENT_SECRET, OCTORATE_WEBHOOK_KEY.
// Doc : https://api.octorate.com/connect (spécification : /connect/rest/v1/integration/openapi.yaml).
import type { Db } from "./supabase.ts";
import { ParsedMail, suiteName } from "./octorate.ts";

export const OCT_API = "https://api.octorate.com/connect/rest/v1";
export const OCT_AUTHORIZE = "https://admin.octorate.com/octobook/identity/oauth.xhtml";
export const OCT_EVENTS = ["RESERVATION_CREATED", "RESERVATION_CHANGE", "RESERVATION_CANCELLED", "RESERVATION_CONFIRMED"];

export function octEnabled(): boolean {
  return !!(Deno.env.get("OCTORATE_CLIENT_ID") && Deno.env.get("OCTORATE_CLIENT_SECRET"));
}
const cid = () => Deno.env.get("OCTORATE_CLIENT_ID") || "";
const csecret = () => Deno.env.get("OCTORATE_CLIENT_SECRET") || "";

/* Adresses publiques de nos points d'entrée (page de retour OAuth et webhooks). */
export function redirectUri(): string { return Deno.env.get("SUPABASE_URL") + "/functions/v1/octorate/oauth"; }
export function hookUrl(): string { return Deno.env.get("SUPABASE_URL") + "/functions/v1/octorate/hook"; }

async function form(path: string, fields: Record<string, string>) {
  const r = await fetch(OCT_API + path, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(fields) });
  const t = await r.text(); let j: Record<string, unknown> = {};
  try { j = JSON.parse(t); } catch { /* texte */ }
  if (!r.ok) throw new Error(`Octorate ${path} : HTTP ${r.status} ${t.slice(0, 300)}`);
  return j;
}

/* Jeton « administrateur » (configuration de l'application, abonnements). */
export async function apiLogin(): Promise<string> {
  const j = await form("/identity/apilogin", { client_id: cid(), client_secret: csecret() });
  return String(j.access_token || j.accessToken || "");
}

export type Tokens = { access_token: string; refresh_token?: string; expires_at: string };
function tokens(j: Record<string, unknown>): Tokens {
  const secs = Number(j.expires_in) || 0;
  const exp = secs ? new Date(Date.now() + secs * 1000) : j.expireDate ? new Date(String(j.expireDate).replace(/\[.*\]$/, "")) : new Date(Date.now() + 3600e3);
  return { access_token: String(j.access_token || j.accessToken || ""), refresh_token: j.refresh_token ? String(j.refresh_token) : undefined, expires_at: exp.toISOString() };
}
export async function exchangeCode(code: string): Promise<Tokens> {
  return tokens(await form("/identity/token", { client_id: cid(), client_secret: csecret(), code, redirect_uri: redirectUri(), grant_type: "code" }));
}
export async function refresh(refreshToken: string): Promise<Tokens> {
  return tokens(await form("/identity/refresh", { client_id: cid(), client_secret: csecret(), refresh_token: refreshToken }));
}

export async function get(token: string, path: string): Promise<unknown> {
  const r = await fetch(OCT_API + path, { headers: { Authorization: "Bearer " + token, Accept: "application/json" } });
  const t = await r.text();
  if (!r.ok) throw new Error(`Octorate GET ${path.split("?")[0]} : HTTP ${r.status} ${t.slice(0, 300)}`);
  try { return JSON.parse(t); } catch { return t; }
}
export async function post(token: string, path: string, fields: Record<string, string> = {}): Promise<unknown> {
  const r = await fetch(OCT_API + path, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body: new URLSearchParams(fields) });
  const t = await r.text();
  if (!r.ok) throw new Error(`Octorate POST ${path} : HTTP ${r.status} ${t.slice(0, 300)}`);
  try { return JSON.parse(t); } catch { return t; }
}

/* Jeton valide pour un établissement relié (renouvelé si besoin, gardé en base). */
export async function accessFor(db: Db, link: { accommodation_id: string; refresh_token: string; access_token?: string | null; expires_at?: string | null }): Promise<string> {
  if (link.access_token && link.expires_at && new Date(link.expires_at).getTime() > Date.now() + 5 * 60e3) return link.access_token;
  const t = await refresh(link.refresh_token);
  const patch: Record<string, unknown> = { access_token: t.access_token, expires_at: t.expires_at };
  if (t.refresh_token) patch.refresh_token = t.refresh_token;
  // Le même jeton sert à tous les établissements de ce compte : on les met tous à jour.
  await db.from("octorate_links").update(patch).eq("refresh_token", link.refresh_token);
  return t.access_token;
}

/* Liste (tableau, ou { data: [...] }, ou page) -> tableau. */
export function list(x: unknown): Record<string, unknown>[] {
  if (Array.isArray(x)) return x as Record<string, unknown>[];
  const o = (x || {}) as Record<string, unknown>;
  for (const k of ["data", "content", "items", "results", "accommodations", "reservations"]) if (Array.isArray(o[k])) return o[k] as Record<string, unknown>[];
  return [];
}

/* Signature d'un webhook : HMAC-SHA1 (hex minuscule) du champ content, tel que reçu, avec la clé webhook. */
export async function signatureOk(content: string, hmac: string): Promise<boolean> {
  const key = Deno.env.get("OCTORATE_WEBHOOK_KEY") || "";
  if (!key || !content || !hmac) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(content)));
  const hex = Array.from(sig).map((b) => b.toString(16).padStart(2, "0")).join("");
  const a = hex, b = hmac.trim().toLowerCase();
  if (a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/* ---------- Réservation Octorate (API ou webhook) -> forme commune aux e-mails ---------- */
const CH: [RegExp, string][] = [[/booking/i, "Booking.com"], [/expedia|hotels\.com/i, "Expedia"], [/airbnb/i, "Airbnb"], [/agoda/i, "Agoda"], [/hotelbeds/i, "Hotelbeds"], [/trip\.?com|ctrip/i, "Trip.com"], [/google/i, "Google"], [/octorate|direct|booking ?engine|website/i, "Direct Booking"], [/octoevo/i, "Octorate"]];   // octoevo = saisie ou import dans Octorate
function channel(name: unknown): string | undefined {
  const s = typeof name === "string" ? name : ""; if (!s) return undefined;
  for (const [re, v] of CH) if (re.test(s)) return v;
  return s.charAt(0) + s.slice(1).toLowerCase();
}
/* "2020-03-19T23:00:00Z[UTC]" -> date locale du séjour. Minuit à Rome ou Marrakech tombe la veille en UTC : +12 h. */
function day(v: unknown): string | undefined {
  if (typeof v !== "string" || !v) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
  const d = new Date(v.replace(/\[.*\]$/, ""));
  if (isNaN(d.getTime())) return undefined;
  return new Date(d.getTime() + 12 * 3600e3).toISOString().slice(0, 10);
}
function num(v: unknown): number | undefined { const n = Number(v); return v == null || v === "" || !Number.isFinite(n) ? undefined : n; }

export type OctExtra = { ref: string | null; name: string; qty: number; price: number; product: string | null; day: string | null };
/* Détail lu dans priceBreakdown (webhooks et réservation complète ; absent de la liste des réservations : undefined = inconnu). */
export type ApiRes = ParsedMail & { id?: string; accommodationId?: string; status: string;
  extras?: OctExtra[]; commission?: number; cityTax?: number; paid?: number; gross?: number };

export function fromApi(r: Record<string, unknown>): ApiRes {
  const guests = (Array.isArray(r.guests) ? r.guests : []) as Record<string, unknown>[];
  const booker = guests.find((g) => g.type === "BOOKER") || guests[0] || (r.guest as Record<string, unknown>) || {};
  const status = String(r.status || "CONFIRMED").toUpperCase();
  const acc = r.accommodation as Record<string, unknown> | undefined;
  // Devise : sur la réservation (webhooks), sinon sur l'établissement (liste des réservations).
  const cur = (typeof r.currency === "string" ? r.currency : (r.currency as Record<string, unknown> | undefined)?.currencyCode) || acc?.currency;
  const p: ApiRes = {
    kind: status === "CANCELLED" ? "cancelled" : "new",
    status,
    id: r.id != null ? String(r.id) : undefined,
    accommodationId: acc?.id != null ? String(acc.id) : undefined,
    ref: r.refer ? String(r.refer) : r.id != null ? String(r.id) : undefined,
    otaRef: r.channelRefer && r.channelRefer !== r.refer ? String(r.channelRefer) : undefined,
    channel: channel(r.channelName),
    // Le nom est en haut de la réservation (firstName / lastName), sinon chez le client (givenName / familyName, ou customerName entier).
    firstName: (r.firstName || booker.givenName || booker.firstName || booker.firstname || (typeof booker.customerName === "string" ? booker.customerName.split(" ")[0] : undefined)) as string | undefined || undefined,
    lastName: (r.lastName || booker.familyName || booker.lastName || booker.lastname || (typeof booker.customerName === "string" ? booker.customerName.split(" ").slice(1).join(" ") : undefined)) as string | undefined || undefined,
    email: (booker.email || r.guestMailAddress) as string | undefined,
    phone: (booker.phone || booker.mobile) as string | undefined || undefined,
    arrival: (guests[0]?.checkin && day(guests[0].checkin)) || day(r.checkin),
    departure: (guests[0]?.checkout && day(guests[0].checkout)) || day(r.checkout),
    eta: (r.arrivalTime as string) || undefined,
    roomType: (r.roomName as string) || undefined,
    rooms: suiteName(r.roomName as string | undefined),
    adults: num(r.totalGuest) != null ? Math.max(0, (num(r.totalGuest) || 0) - (num(r.totalChildren) || 0) - (num(r.totalInfants) || 0)) : undefined,
    children: (num(r.totalChildren) || 0) + (num(r.totalInfants) || 0),
    // Hébergement seul : totalGross comprend aussi les extras, comptés à part.
    total: num(r.roomGross) ?? num(r.totalGross),
    gross: num(r.totalGross),
    currency: cur ? String(cur).toUpperCase() : undefined,
    notes: (r.channelNotes as string) || undefined,
    missing: [],
  };
  const pb = Array.isArray(r.priceBreakdown) ? r.priceBreakdown as Record<string, unknown>[] : null;
  if (pb) {
    const sum = (t: string) => pb.filter((x) => x.type === t).reduce((a, x) => a + (num(x.price) || 0), 0);
    p.extras = pb.filter((x) => x.type === "EXTRA").map((x) => ({ ref: x.reference != null ? String(x.reference) : null, name: String(x.name || "Extra"),
      qty: num(x.quantity) ?? 1, price: num(x.price) ?? 0, product: x.product != null ? String(x.product) : null, day: day(x.productionDate) || day(x.day) || null }));
    p.commission = sum("COMMISSION");
    p.cityTax = sum("TOURIST_TAX") || num(r.touristTax) || 0;
  } else if (num(r.touristTax) != null) p.cityTax = num(r.touristTax);
  if (num(r.totalPaid) != null) p.paid = num(r.totalPaid);
  if (!p.email) delete p.email;
  if (!p.phone) delete p.phone;
  for (const [k, label] of [["ref", "référence"], ["arrival", "arrivée"], ["departure", "départ"], ["rooms", "suite"]] as const) if (!p[k]) p.missing.push(label);
  return p;
}
