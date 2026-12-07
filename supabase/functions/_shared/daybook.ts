// Arrivées, départs et suites occupées d'un jour, lus dans les réservations du PMS (Octorate, e-mails, Little Hotel),
// complétés par le check-in en ligne quand le client l'a fait (heure du vol, transfert souhaité).
// Utilisé par le récapitulatif Telegram du soir (remind) et par /agenda (telegram) pour la réception et les gérants.
import type { Db } from "./supabase.ts";
import { esc } from "./telegram.ts";

const CANCELLED = "Paiement annulé";

/* « Deluxe, Suite prestige 4 » -> « 1 · 4 ». */
export function suiteNos(rooms: unknown): string {
  return String(rooms || "").split(",").map((r) => r.trim()).filter(Boolean)
    .map((r) => /deluxe/i.test(r) ? "1" : (/(\d+)\s*$/.exec(r)?.[1] || r)).join(" · ");
}
/* « 03:00 PM » -> « 15:00 ». */
function eta(v: unknown): string {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(v || "").trim());
  if (!m) return v ? String(v).slice(0, 12) : "";
  const h = m[3] ? Number(m[1]) % 12 + (/pm/i.test(m[3]) ? 12 : 0) : Number(m[1]);
  return String(h).padStart(2, "0") + ":" + m[2];
}
const norm = (s: unknown) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const words = (s: unknown) => norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 1);

type Res = Record<string, any>;
type Stay = Record<string, any>;

/* Le check-in en ligne qui correspond à une réservation : même date et un nom en commun. */
function matchStay(r: Res, stays: Stay[], key: "arrival" | "departure"): Stay | undefined {
  const names = new Set([...words(r.first_name), ...words(r.last_name)]);
  return stays.find((s) => s[key] === r[key] && [...words(s.guests?.first_name), ...words(s.guests?.last_name)].some((w) => names.has(w)));
}

export async function dayMoves(db: Db, day: string) {
  const [{ data: res }, { data: stays }] = await Promise.all([
    db.from("lh_reservations").select("ref, first_name, last_name, rooms, rooms_count, adults, children, eta, channel, arrival, departure, status")
      .neq("status", CANCELLED).lte("arrival", day).gte("departure", day),
    db.from("stays").select("arrival, departure, people, transfer_wish, flight_out, checkout_time, checkin_at, guests(first_name, last_name)")
      .or(`arrival.eq.${day},departure.eq.${day}`),
  ]);
  const list = res || [], st = (stays || []) as Stay[];
  const arrivals = list.filter((r) => r.arrival === day && r.departure !== day).map((r) => ({ r, s: matchStay(r, st, "arrival") }));
  const departures = list.filter((r) => r.departure === day && r.arrival !== day).map((r) => ({ r, s: matchStay(r, st, "departure") }));
  const staying = list.filter((r) => r.arrival < day && r.departure > day);
  const rooms = (xs: Res[]) => xs.reduce((n, r) => n + (Number(r.rooms_count) || String(r.rooms || "").split(",").filter((x) => x.trim()).length || 1), 0);
  // Suites occupées la nuit de ce jour : arrivées + séjours en cours.
  const night = rooms([...arrivals.map((x) => x.r), ...staying]);
  return { arrivals, departures, staying, night };
}

const name = (r: Res) => [r.first_name, r.last_name].filter(Boolean).join(" ").trim() || "Client";
const pax = (r: Res) => (Number(r.adults) || 0) + (Number(r.children) || 0);

/* Bloc Telegram (HTML) : arrivées, départs, suites occupées. */
export function movesHtml(m: Awaited<ReturnType<typeof dayMoves>>, roomsTotal = 8): string {
  const L: string[] = [];
  L.push(`<b>🔑 Arrivées (${m.arrivals.length})</b>` + (m.arrivals.length ? "" : "\n—"));
  for (const { r, s } of m.arrivals.sort((a, b) => (eta(a.r.eta) || "99").localeCompare(eta(b.r.eta) || "99"))) {
    const bits = [`Suite ${suiteNos(r.rooms) || "?"}`, pax(r) ? pax(r) + " pers." : "", r.channel || "", eta(r.eta) ? "arrivée " + eta(r.eta) : "",
      s ? "✅ check-in fait" : "⏳ check-in à faire", s?.transfer_wish === "yes" ? "🚗 transfert souhaité" : ""].filter(Boolean);
    L.push(`• ${esc(name(r))} · ${esc(bits.join(" · "))}`);
  }
  L.push(`\n<b>🚪 Départs (${m.departures.length})</b>` + (m.departures.length ? "" : "\n—"));
  for (const { r, s } of m.departures) {
    const bits = [`Suite ${suiteNos(r.rooms) || "?"}`, s?.flight_out ? "vol " + String(s.flight_out).slice(0, 5) : ""].filter(Boolean);
    L.push(`• ${esc(name(r))} · ${esc(bits.join(" · "))}`);
  }
  L.push(`\n🛏 <b>${m.night}/${roomsTotal}</b> suites occupées la nuit · ${m.staying.length} séjour(s) en cours`);
  return L.join("\n");
}
