// Rappels (appelée par pg_cron toutes les 15 min, en-tête x-cron-secret = CRON_SECRET) :
//  - à chaque membre, en privé, N minutes avant chacun de ses créneaux (reminder_before_min) ;
//  - le soir (reminder_eve_hour), à chaque membre son programme de demain, et au groupe le récapitulatif
//    de demain (arrivées, départs, transferts, spa, dîners, guides) ;
//  - le matin (hk_list_hour, 8 h) : tâches de ménage du jour calculées et réparties, puis à chaque femme de chambre sa liste.
import { json, error } from "../_shared/http.ts";
import { serviceClient, settingsMap, Db } from "../_shared/supabase.ts";
import { send, esc } from "../_shared/telegram.ts";
import { KIND_EMOJI, KIND_LABEL } from "../_shared/notify.ts";
import { pushTo } from "../_shared/push.ts";
import { zonedToUtc, addMin, fmtTime, localDate, localHour, localMinute, frDate } from "../_shared/time.ts";
import { generate, morningLists } from "../_shared/house.ts";
import { dayMoves, movesHtml } from "../_shared/daybook.ts";

function line(e: any, tz: string): string {
  const g = e.orders?.guests; const name = g ? [g.first_name, g.last_name].filter(Boolean).join(" ") : "";
  const suite = e.orders?.stays?.suite; const kind = e.orders?.kind;
  return `${kind ? KIND_EMOJI[kind] + " " : "⏹ "}${fmtTime(new Date(e.starts_at), tz)} ${esc(e.title)}${name ? " · " + esc(name) : ""}${suite ? " · Suite " + esc(suite) : ""}${g?.phone_e164 ? " · " + esc(g.phone_e164) : ""}${e.status === "pending" ? " ⏳" : ""}`;
}

async function soon(db: Db, tz: string, beforeMin: number) {
  const now = new Date(), until = addMin(now, beforeMin);
  const { data } = await db.from("events").select("id, title, starts_at, status, staff_id, orders(kind, guests(first_name, last_name, phone_e164), stays(suite))")
    .eq("kind", "order").in("status", ["pending", "confirmed"]).not("staff_id", "is", null).gt("starts_at", now.toISOString()).lte("starts_at", until.toISOString());
  let sent = 0;
  for (const e of data || []) {
    const { data: done } = await db.from("notifications").select("id").eq("event_id", e.id).eq("staff_id", e.staff_id).eq("kind", "reminder_1h").maybeSingle();
    if (done) continue;
    const mins = Math.max(1, Math.round((new Date(e.starts_at).getTime() - now.getTime()) / 60000));
    const g = (e as any).orders?.guests; const who = g ? [g.first_name, g.last_name].filter(Boolean).join(" ") : "";
    const pushed = await pushTo(db, [e.staff_id], { title: `⏰ Dans ${mins} min · ${KIND_LABEL[(e as any).orders?.kind] || e.title}`, body: [e.title, who, (e as any).orders?.stays?.suite ? "Suite " + (e as any).orders.stays.suite : ""].filter(Boolean).join(" · "), url: "#planning", tag: "ev-" + e.id });
    const { data: st } = await db.from("staff").select("telegram_chat_id").eq("id", e.staff_id).maybeSingle();
    if (!st?.telegram_chat_id && !pushed) continue;
    const m = st?.telegram_chat_id ? await send(st.telegram_chat_id, `⏰ <b>Dans ${mins} min</b>\n${line(e, tz)}`) : null;
    await db.from("notifications").insert({ event_id: e.id, staff_id: e.staff_id, chat_id: st?.telegram_chat_id || null, message_id: m?.message_id || null, kind: "reminder_1h" });
    sent++;
  }
  return sent;
}

/* Récapitulatif de demain pour le groupe : arrivées et départs lus dans les réservations du PMS (Octorate),
   avec l'état du check-in en ligne, puis les prestations. */
async function digestText(db: Db, tz: string, s: Record<string, string>, tomorrow: string, events: any[]) {
  const L = [`📋 <b>Demain ${frDate(tomorrow)}</b>\n`, movesHtml(await dayMoves(db, tomorrow), Number(s.rooms_total) || 8)];
  L.push(`\n<b>Programme (${events.length})</b>` + (events.length ? events.map((e) => "\n" + line(e, tz)).join("") : "\n—"));
  // Lingerie et stock : articles sous le seuil, linge chez la blanchisserie, pièces manquantes des 7 derniers jours.
  const { data: lv } = await db.rpc("stock_levels");
  const low = (lv || []).filter((i: any) => i.counted_at && i.min_qty > 0 && i.qty < i.min_qty);
  const out = (lv || []).reduce((n: number, i: any) => n + (i.at_laundry || 0), 0);
  const { data: miss } = await db.from("laundry_batches").select("missing").eq("status", "closed").gt("missing", 0).gte("returned_at", new Date(Date.now() - 7 * 86400e3).toISOString());
  const lost = (miss || []).reduce((n: number, b: any) => n + (b.missing || 0), 0);
  if (low.length || out || lost) {
    L.push("\n<b>📦 Lingerie et stock</b>");
    if (low.length) L.push("À racheter : " + low.map((i: any) => `${esc(i.name)} (${i.qty}/${i.min_qty})`).join(", "));
    if (out) L.push(`🧺 ${out} pièce(s) chez la blanchisserie`);
    if (lost) L.push(`⚠️ ${lost} pièce(s) manquante(s) au retour de la blanchisserie (7 derniers jours)`);
  }
  return L.join("\n");
}

async function evening(db: Db, tz: string, s: Record<string, string>) {
  const now = new Date(); const tomorrow = localDate(addMin(now, 24 * 60), tz);
  const start = zonedToUtc(tomorrow, "00:00", tz), end = addMin(start, 24 * 60);
  const { data: events } = await db.from("events").select("id, title, starts_at, status, staff_id, kind, orders(kind, guests(first_name, last_name, phone_e164), stays(suite))")
    .gte("starts_at", start.toISOString()).lt("starts_at", end.toISOString()).in("status", ["pending", "confirmed"]).order("starts_at");
  let sent = 0;
  // Programme personnel.
  const byStaff: Record<string, any[]> = {};
  for (const e of events || []) if (e.kind === "order" && e.staff_id) (byStaff[e.staff_id] ||= []).push(e);
  for (const staffId of Object.keys(byStaff)) {
    const { data: st } = await db.from("staff").select("telegram_chat_id, name").eq("id", staffId).maybeSingle();
    if (!st?.telegram_chat_id) continue;
    const { data: already } = await db.from("notifications").select("event_id").eq("staff_id", staffId).eq("kind", "reminder_eve").in("event_id", byStaff[staffId].map((e) => e.id));
    const seen = new Set((already || []).map((a: any) => a.event_id));
    const fresh = byStaff[staffId].filter((e) => !seen.has(e.id));
    if (!fresh.length) continue;
    const m = await send(st.telegram_chat_id, `🌙 <b>Demain ${frDate(tomorrow)}</b> — votre programme\n` + byStaff[staffId].map((e) => line(e, tz)).join("\n"));
    await db.from("notifications").insert(fresh.map((e) => ({ event_id: e.id, staff_id: staffId, chat_id: st.telegram_chat_id, message_id: m?.message_id || null, kind: "reminder_eve" })));
    sent++;
  }
  // Récapitulatif du groupe, une fois par jour.
  if (s.telegram_group_id) {
    const key = "digest:" + tomorrow;
    const { data: dup } = await db.from("notifications").select("id").eq("kind", key).maybeSingle();
    if (!dup) {
      const m = await send(s.telegram_group_id, await digestText(db, tz, s, tomorrow, events || []));
      await db.from("notifications").insert({ chat_id: s.telegram_group_id, message_id: m?.message_id || null, kind: key });
      sent++;
    }
  }
  return sent;
}

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET") || "";
  const auth = req.headers.get("authorization") || "";
  const okSecret = (secret && req.headers.get("x-cron-secret") === secret) || (auth === "Bearer " + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
  if (!okSecret) return error("auth", "Non autorisé", 401);
  const db = serviceClient(); const s = await settingsMap(db); const tz = s.timezone || "Africa/Casablanca";
  const force = new URL(req.url).searchParams.get("force"); // force=evening pour tester le récapitulatif ; force=preview : le texte, sans rien envoyer
  if (force === "preview") {
    const now = new Date(), tomorrow = localDate(addMin(now, 24 * 60), tz), start = zonedToUtc(tomorrow, "00:00", tz);
    const { data: events } = await db.from("events").select("id, title, starts_at, status, staff_id, kind, orders(kind, guests(first_name, last_name, phone_e164), stays(suite))")
      .gte("starts_at", start.toISOString()).lt("starts_at", addMin(start, 24 * 60).toISOString()).in("status", ["pending", "confirmed"]).order("starts_at");
    return json({ ok: true, preview: await digestText(db, tz, s, tomorrow, events || []) });
  }
  const out: Record<string, number> = { soon: await soon(db, tz, Number(s.reminder_before_min) || 60) };
  const hour = localHour(new Date(), tz);
  // 4 h : factures et reçus Octorate des 60 derniers jours relus (un appel par page, 0,01 € chacun).
  if (force === "invoices" || (hour === 4 && localMinute(new Date(), tz) < 15)) {
    try {
      const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/octorate?action=invoices", { method: "POST", headers: { "x-cron-secret": secret, "Content-Type": "application/json" }, body: "{}" });
      out.invoices = (await r.json())?.report?.read ?? -1;
    } catch (e) { console.error("invoices", e); out.invoices = -1; }
  }
  if (force === "house" || hour === (Number(s.hk_list_hour) || 8)) {
    const day = localDate(new Date(), tz);
    out.house = (await generate(db, day, s)).total;
    out.houseLists = await morningLists(db, day);
  } else if (hour >= 5 && hour < 22) await generate(db, localDate(new Date(), tz), s);   // réservations du jour : tâches à jour
  if (force === "evening" || localHour(new Date(), tz) === (Number(s.reminder_eve_hour) || 20)) out.evening = await evening(db, tz, s);
  return json({ ok: true, ...out });
});
