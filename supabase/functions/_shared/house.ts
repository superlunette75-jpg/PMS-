// Ménage : tâches du jour calculées depuis les réservations, répartition équilibrée, liste Telegram du matin.
// Utilisé par la fonction « house » (appli équipe) et par « remind » (cron : liste de 8 h).
import type { Db } from "./supabase.ts";
import { send, esc } from "./telegram.ts";
import { pushTo } from "./push.ts";
import { frDate } from "./time.ts";

export const CANCELLED = "Paiement annulé";
export const ADMIN_URL = (Deno.env.get("ADMIN_URL") || "https://lamoun-equip.netlify.app").replace(/\/$/, "");
const WEIGHT: Record<string, number> = { depart: 3, recouche: 2, arrivee: 1 };
export const KIND_FR: Record<string, string> = { depart: "Départ · ménage complet", arrivee: "Arrivée · préparer la suite", recouche: "Recouche" };
export const KIND_AR: Record<string, string> = { depart: "مغادرة · تنظيف كامل", arrivee: "وصول · تحضير الغرفة", recouche: "تنظيف يومي" };
const KIND_ICON: Record<string, string> = { depart: "🚪", arrivee: "🔑", recouche: "🛏" };

/* « Suite prestige 5 » -> « 5 », « Deluxe » -> « 1 (Deluxe) ». */
export function suiteNo(room: string): string {
  if (/deluxe/i.test(room)) return "1 (Deluxe)";
  return /(\d+)\s*$/.exec(room)?.[1] || room;
}
const rooms = (x: unknown) => String(x || "").split(",").map((t) => t.trim()).filter(Boolean);
const days = (a: string, b: string) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400e3);
/* Heure d'arrivée « 03:00 PM » -> « 15:00 ». */
function eta(v: unknown): string | null {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(String(v || "").trim());
  if (!m) return v ? String(v).slice(0, 20) : null;
  const h = m[3] ? Number(m[1]) % 12 + (/pm/i.test(m[3]) ? 12 : 0) : Number(m[1]);
  return String(h).padStart(2, "0") + ":" + m[2];
}

type Want = { room: string; kind: string; linen: boolean; arrival_same_day: boolean; guest: string | null; pax: number | null; eta: string | null; res_ref: string };

/* Tâches que les réservations demandent pour ce jour. */
async function wanted(db: Db, day: string, linenEvery: number): Promise<Want[]> {
  const { data } = await db.from("lh_reservations").select("ref, rooms, arrival, departure, last_name, first_name, adults, children, eta, status")
    .neq("status", CANCELLED).lte("arrival", day).gte("departure", day);
  const out = new Map<string, Want>();
  const name = (r: Record<string, unknown>) => [r.last_name, r.first_name ? String(r.first_name).charAt(0) + "." : ""].filter(Boolean).join(" ").trim() || null;
  const pax = (r: Record<string, unknown>) => (Number(r.adults) || 0) + (Number(r.children) || 0) || null;
  // Départs d'abord (une arrivée le même jour dans la suite devient une priorité du départ).
  for (const r of data || []) if (r.departure === day && r.arrival !== day)
    for (const room of rooms(r.rooms)) out.set(room + "|depart", { room, kind: "depart", linen: true, arrival_same_day: false, guest: name(r), pax: pax(r), eta: null, res_ref: r.ref });
  for (const r of data || []) if (r.arrival === day && r.departure !== day)
    for (const room of rooms(r.rooms)) {
      const dep = out.get(room + "|depart");
      if (dep) { dep.arrival_same_day = true; dep.eta = eta(r.eta); continue; }
      out.set(room + "|arrivee", { room, kind: "arrivee", linen: false, arrival_same_day: true, guest: name(r), pax: pax(r), eta: eta(r.eta), res_ref: r.ref });
    }
  for (const r of data || []) if (r.arrival < day && r.departure > day)
    for (const room of rooms(r.rooms)) {
      if (out.has(room + "|depart")) continue;   // deux réservations qui se chevauchent : le départ prime
      out.set(room + "|recouche", { room, kind: "recouche", linen: days(r.arrival, day) % linenEvery === 0, arrival_same_day: false, guest: name(r), pax: pax(r), eta: null, res_ref: r.ref });
    }
  return [...out.values()];
}

/* Crée ou met à jour les tâches du jour (idempotent). Les tâches devenues inutiles (annulation) et pas commencées disparaissent. */
export async function generate(db: Db, day: string, s: Record<string, string>) {
  const want = await wanted(db, day, Math.max(1, Number(s.hk_linen_every) || 3));
  const { data: have } = await db.from("hk_tasks").select("id, room, kind, status, staff_id").eq("day", day);
  const key = (x: { room: string; kind: string }) => x.room + "|" + x.kind;
  const haveMap = new Map((have || []).map((t) => [key(t), t]));
  const wantKeys = new Set(want.map(key));
  const fresh = want.filter((w) => !haveMap.has(key(w)));
  if (fresh.length) await db.from("hk_tasks").insert(fresh.map((w) => ({ ...w, day })));
  for (const w of want) { const t = haveMap.get(key(w)); if (t) await db.from("hk_tasks").update({ linen: w.linen, arrival_same_day: w.arrival_same_day, guest: w.guest, pax: w.pax, eta: w.eta, res_ref: w.res_ref }).eq("id", t.id); }
  const gone = (have || []).filter((t) => !wantKeys.has(key(t)) && t.status === "todo");
  if (gone.length) await db.from("hk_tasks").delete().in("id", gone.map((t) => t.id));
  if (fresh.length) await distribute(db, day, true);
  return { created: fresh.length, removed: gone.length, total: want.length };
}

/* Répartit les tâches « à faire » entre les femmes de chambre présentes, à charge égale.
   onlyNew : ne touche qu'aux tâches sans personne. Sinon, redistribue toutes les tâches pas commencées. */
export async function distribute(db: Db, day: string, onlyNew = false) {
  const { data: maids } = await db.from("staff").select("id, name").eq("role", "housekeeping").eq("active", true).order("name");
  const { data: off } = await db.from("hk_off").select("staff_id").eq("day", day);
  const away = new Set((off || []).map((o) => o.staff_id));
  const team = (maids || []).filter((m) => !away.has(m.id));
  if (!team.length) return { assigned: 0, team: 0 };
  const { data: tasks } = await db.from("hk_tasks").select("id, room, kind, linen, status, staff_id").eq("day", day);
  const load: Record<string, number> = Object.fromEntries(team.map((m) => [m.id, 0]));
  const w = (t: { kind: string; linen: boolean }) => (WEIGHT[t.kind] || 1) + (t.linen && t.kind === "recouche" ? 1 : 0);
  const movable = (tasks || []).filter((t) => t.status === "todo" && (!onlyNew || !t.staff_id || !(t.staff_id in load)));
  for (const t of tasks || []) if (!movable.includes(t) && t.staff_id && t.staff_id in load) load[t.staff_id] += w(t);
  // Même femme de chambre que la veille pour une suite occupée, si possible (le client la connaît).
  const { data: prev } = await db.from("hk_tasks").select("room, staff_id").eq("day", new Date(Date.parse(day + "T12:00:00Z") - 86400e3).toISOString().slice(0, 10));
  const before = new Map((prev || []).map((p) => [p.room, p.staff_id]));
  let assigned = 0;
  for (const t of movable.sort((a, b) => w(b) - w(a) || a.room.localeCompare(b.room))) {
    const min = Math.min(...Object.values(load));
    const same = before.get(t.room);
    const pick = same && same in load && load[same] <= min + 2 ? same : Object.keys(load).find((id) => load[id] === min)!;
    load[pick] += w(t);
    if (t.staff_id !== pick) { await db.from("hk_tasks").update({ staff_id: pick }).eq("id", t.id); assigned++; }
  }
  return { assigned, team: team.length };
}

/* Ligne d'une tâche dans un message Telegram. */
export function taskLine(t: Record<string, any>): string {
  return `${KIND_ICON[t.kind] || "•"} <b>Suite ${esc(suiteNo(t.room))}</b> · ${esc(KIND_FR[t.kind] || t.kind)}${t.linen && t.kind === "recouche" ? " + draps" : ""}` +
    `${t.arrival_same_day && t.kind === "depart" ? " · ⚡ arrivée aujourd'hui" + (t.eta ? " " + esc(t.eta) : "") : t.kind === "arrivee" && t.eta ? " · arrivée " + esc(t.eta) : ""}`;
}

/* Liste du matin : à chaque femme de chambre ses suites du jour (une fois par jour). */
export async function morningLists(db: Db, day: string) {
  const { data: tasks } = await db.from("hk_tasks").select("*").eq("day", day).not("staff_id", "is", null).order("room");
  const by: Record<string, any[]> = {};
  for (const t of tasks || []) (by[t.staff_id] ||= []).push(t);
  let sent = 0;
  for (const [staffId, list] of Object.entries(by)) {
    const kind = "hk_list:" + day;
    const { data: done } = await db.from("notifications").select("id").eq("staff_id", staffId).eq("kind", kind).limit(1).maybeSingle();
    if (done) continue;
    const order = (t: any) => (t.arrival_same_day ? 0 : 1) * 10 + ({ depart: 0, arrivee: 1, recouche: 2 } as Record<string, number>)[t.kind];
    list.sort((a, b) => order(a) - order(b));
    const { data: st } = await db.from("staff").select("name, telegram_chat_id").eq("id", staffId).maybeSingle();
    const body = `🧹 <b>Ménage · ${frDate(day)}</b> — تنظيف اليوم\n` + list.map(taskLine).join("\n") + `\n\n${list.length} suite(s) · <a href="${ADMIN_URL}/#menage">Ouvrir l'appli</a>`;
    const m = st?.telegram_chat_id ? await send(st.telegram_chat_id, body) : null;
    const pushed = await pushTo(db, [staffId], { title: `🧹 ${list.length} suite(s) aujourd'hui`, body: list.map((t) => "Suite " + suiteNo(t.room)).join(" · "), url: "#menage", tag: "hk-" + day });
    if (m || pushed) { await db.from("notifications").insert({ staff_id: staffId, chat_id: st?.telegram_chat_id || null, message_id: m?.message_id || null, kind }); sent++; }
  }
  return sent;
}
