// POST /house?action=… : ménage, problèmes signalés et passation de nuit (appli équipe, membre connecté).
//  board      { day }                       tâches du jour (calculées au besoin), équipe, absences, problèmes, dernière passation
//  status     { id, status, checklist?, note? }  femme de chambre (ses tâches) : todo | doing | done ; réception : + checked
//  assign     { id, staffId }               réception : attribuer une suite
//  distribute { day }                       réception : répartir à nouveau les tâches pas commencées
//  absent     { day, staffId, off }         réception : absente ce jour-là (ou présente)
//  vacate     { id }                        réception : « client parti » -> la femme de chambre est prévenue
//  report     { room?, text, photo? }       tout le monde : problème -> agents polyvalents prévenus
//  fixed      { id }                        agent ou réception : problème réglé
//  handover   { rounds, text }              agent ou réception : ronde de nuit et note pour le matin
// Rôles : réception et gérants (bureau), femmes de chambre (housekeeping), agents polyvalents (agent).
import { json, error, preflight, readJson, str, isDate } from "../_shared/http.ts";
import { serviceClient, settingsMap, staffFromAuth, Db } from "../_shared/supabase.ts";
import { send, esc } from "../_shared/telegram.ts";
import { pushTo, officeIds } from "../_shared/push.ts";
import { generate, distribute, suiteNo, KIND_FR, ADMIN_URL } from "../_shared/house.ts";

const TZ = "Africa/Casablanca";
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const MAX_PHOTO = 4 * 1024 * 1024;

async function staffIds(db: Db, role: string): Promise<{ id: string; telegram_chat_id: number | null; name: string }[]> {
  const { data } = await db.from("staff").select("id, telegram_chat_id, name").eq("role", role).eq("active", true);
  return data || [];
}

Deno.serve(async (req) => {
  const pre = preflight(req); if (pre) return pre;
  if (req.method !== "POST") return error("method", "POST attendu", 405);
  const db = serviceClient();
  const me = await staffFromAuth(db, req);
  if (!me) return error("auth", "Non autorisé", 401);
  const office = me.access === "manager" || me.access === "reception";
  const maid = me.role === "housekeeping", agent = me.role === "agent";
  if (!office && !maid && !agent) return error("auth", "Réservé au ménage, aux agents et à la réception.", 403);
  const action = new URL(req.url).searchParams.get("action") || "";
  const b = await readJson<Record<string, unknown>>(req);
  const s = await settingsMap(db);

  if (action === "board") {
    const day = isDate(str(b.day, 10)) ? str(b.day, 10) : today();
    if (day >= today()) await generate(db, day, s);   // le passé reste tel qu'il a été fait
    const [tasks, team, off, issues, hand] = await Promise.all([
      db.from("hk_tasks").select("*").eq("day", day).order("room"),
      db.from("staff").select("id, name, role, telegram_chat_id").in("role", ["housekeeping", "agent"]).eq("active", true).order("name"),
      db.from("hk_off").select("staff_id").eq("day", day),
      db.from("hk_issues").select("*").or(`status.eq.open,created_at.gte.${new Date(Date.now() - 2 * 86400e3).toISOString()}`).order("created_at", { ascending: false }).limit(40),
      db.from("hk_handover").select("*").order("created_at", { ascending: false }).limit(3),
    ]);
    const list = issues.data || [];
    for (const i of list) if (i.photo) { const { data } = await db.storage.from("issues").createSignedUrl(i.photo, 3600); i.photo_url = data?.signedUrl || null; }
    return json({ ok: true, day, me: { id: me.id, role: me.role, office }, tasks: tasks.data || [], team: (team.data || []).map((t) => ({ id: t.id, name: t.name, role: t.role, telegram: !!t.telegram_chat_id })),
      off: (off.data || []).map((o) => o.staff_id), issues: list, handover: hand.data || [] });
  }

  if (action === "status") {
    const { data: t } = await db.from("hk_tasks").select("*").eq("id", str(b.id, 40)).maybeSingle();
    if (!t) return error("notfound", "Tâche introuvable.", 404);
    const st = str(b.status, 10);
    if (!["todo", "doing", "done", "checked"].includes(st)) return error("input", "Statut inconnu.");
    if (!office && !(maid && (t.staff_id === me.id || !t.staff_id))) return error("auth", "Cette suite est attribuée à une autre personne.", 403);
    if (st === "checked" && !office) return error("auth", "Le contrôle est fait par la réception.", 403);
    const now = new Date().toISOString();
    const patch: Record<string, unknown> = { status: st };
    if (st === "doing") { patch.started_at = t.started_at || now; if (!t.staff_id) patch.staff_id = me.id; }
    if (st === "done") { patch.done_at = now; patch.started_at = t.started_at || now; if (!t.staff_id) patch.staff_id = me.id; }
    if (st === "checked") { patch.checked_at = now; patch.checked_by = me.id; }
    if (st === "todo") { patch.done_at = null; patch.checked_at = null; }
    if (b.checklist && typeof b.checklist === "object") patch.checklist = b.checklist;
    if (b.note !== undefined) patch.note = str(b.note, 500) || null;
    await db.from("hk_tasks").update(patch).eq("id", t.id);
    // Suite prête pour une arrivée du jour : la réception le sait tout de suite.
    if (st === "done" && t.arrival_same_day) {
      await pushTo(db, await officeIds(db), { title: `✅ Suite ${suiteNo(t.room)} prête`, body: `${KIND_FR[t.kind]} · ${me.name}${t.eta ? " · arrivée " + t.eta : ""}`, url: "#menage", tag: "hk-done-" + t.id });
    }
    return json({ ok: true });
  }

  if (action === "checklist") {   // cocher une case sans changer le statut
    const { data: t } = await db.from("hk_tasks").select("id, staff_id").eq("id", str(b.id, 40)).maybeSingle();
    if (!t) return error("notfound", "Tâche introuvable.", 404);
    if (!office && !(maid && (t.staff_id === me.id || !t.staff_id))) return error("auth", "Cette suite est attribuée à une autre personne.", 403);
    await db.from("hk_tasks").update({ checklist: b.checklist && typeof b.checklist === "object" ? b.checklist : {} }).eq("id", t.id);
    return json({ ok: true });
  }

  if (action === "report") {
    const text = str(b.text, 1000);
    if (!text) return error("input", "Décrivez le problème.");
    const room = str(b.room, 60) || null;
    let photo: string | null = null;
    const m = typeof b.photo === "string" ? /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(b.photo) : null;
    if (m) {
      const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
      if (bytes.length > MAX_PHOTO) return error("photo", "Photo trop lourde.");
      photo = `${today()}/${crypto.randomUUID().slice(0, 12)}.${m[1] === "jpeg" ? "jpg" : m[1]}`;
      const { error: ue } = await db.storage.from("issues").upload(photo, bytes, { contentType: "image/" + m[1] });
      if (ue) { console.error(ue); photo = null; }
    }
    const { data: issue } = await db.from("hk_issues").insert({ room, text, photo, reported_by: me.id }).select("id").single();
    const where = room ? `Suite ${suiteNo(room)}` : "Parties communes";
    const msg = `🔧 <b>Problème · ${esc(where)}</b>\n${esc(text)}\n— ${esc(me.name)}${photo ? " · 📷 photo dans l'appli" : ""}\n<a href="${ADMIN_URL}/#menage">Ouvrir l'appli</a>`;
    const agents = await staffIds(db, "agent");
    for (const a of agents) if (a.telegram_chat_id && a.id !== me.id) await send(a.telegram_chat_id, msg);
    await pushTo(db, [...agents.map((a) => a.id), ...(await officeIds(db))].filter((id) => id !== me.id), { title: `🔧 Problème · ${where}`, body: text.slice(0, 140), url: "#menage", tag: "issue-" + issue?.id });
    return json({ ok: true, id: issue?.id });
  }

  if (action === "fixed") {
    if (!office && !agent) return error("auth", "Réservé aux agents et à la réception.", 403);
    const { data: i } = await db.from("hk_issues").select("id, room, text, reported_by").eq("id", str(b.id, 40)).maybeSingle();
    if (!i) return error("notfound", "Problème introuvable.", 404);
    await db.from("hk_issues").update({ status: "done", done_at: new Date().toISOString(), done_by: me.id }).eq("id", i.id);
    if (i.reported_by && i.reported_by !== me.id) await pushTo(db, [i.reported_by], { title: "✔️ Problème réglé", body: `${i.room ? "Suite " + suiteNo(i.room) + " · " : ""}${i.text.slice(0, 100)} · ${me.name}`, url: "#menage", tag: "issue-" + i.id });
    return json({ ok: true });
  }

  if (action === "handover") {
    if (!office && !agent) return error("auth", "Réservé aux agents et à la réception.", 403);
    const text = str(b.text, 2000), rounds = b.rounds && typeof b.rounds === "object" ? b.rounds : {};
    await db.from("hk_handover").insert({ staff_id: me.id, text: text || null, rounds });
    const done = Object.values(rounds as Record<string, unknown>).filter(Boolean).length;
    await pushTo(db, (await officeIds(db)).filter((id) => id !== me.id), { title: `📝 Passation · ${me.name}`, body: (text || "Ronde faite").slice(0, 140) + ` (${done} point(s) vérifié(s))`, url: "#menage", tag: "handover" });
    if (s.telegram_group_id && text) await send(s.telegram_group_id, `📝 <b>Passation · ${esc(me.name)}</b>\n${esc(text)}`, { threadId: s.topic_checkin || undefined });
    return json({ ok: true });
  }

  // ---------- Réception et gérants seulement ----------
  if (!office) return error("auth", "Réservé à la réception.", 403);

  if (action === "assign") {
    const staffId = str(b.staffId, 40) || null;
    const { data: t } = await db.from("hk_tasks").select("id, room, kind, day, staff_id").eq("id", str(b.id, 40)).maybeSingle();
    if (!t) return error("notfound", "Tâche introuvable.", 404);
    await db.from("hk_tasks").update({ staff_id: staffId }).eq("id", t.id);
    if (staffId && staffId !== t.staff_id && t.day === today()) {
      const { data: st } = await db.from("staff").select("telegram_chat_id").eq("id", staffId).maybeSingle();
      const txt = `🧹 Suite ${suiteNo(t.room)} · ${KIND_FR[t.kind]}`;
      if (st?.telegram_chat_id) await send(st.telegram_chat_id, `➕ <b>Nouvelle suite pour vous</b>\n${esc(txt)}`);
      await pushTo(db, [staffId], { title: "➕ Nouvelle suite pour vous", body: txt, url: "#menage", tag: "hk-" + t.id });
    }
    return json({ ok: true });
  }

  if (action === "distribute") {
    const day = isDate(str(b.day, 10)) ? str(b.day, 10) : today();
    return json({ ok: true, ...(await distribute(db, day, false)) });
  }

  if (action === "absent") {
    const day = isDate(str(b.day, 10)) ? str(b.day, 10) : today(), staffId = str(b.staffId, 40);
    if (b.off) await db.from("hk_off").upsert({ day, staff_id: staffId });
    else await db.from("hk_off").delete().eq("day", day).eq("staff_id", staffId);
    // Ses suites pas commencées passent aux autres.
    if (b.off) { await db.from("hk_tasks").update({ staff_id: null }).eq("day", day).eq("staff_id", staffId).eq("status", "todo"); await distribute(db, day, true); }
    return json({ ok: true });
  }

  if (action === "vacate") {
    const { data: t } = await db.from("hk_tasks").select("*").eq("id", str(b.id, 40)).maybeSingle();
    if (!t) return error("notfound", "Tâche introuvable.", 404);
    const undo = b.undo === true;
    await db.from("hk_tasks").update({ vacated_at: undo ? null : new Date().toISOString() }).eq("id", t.id);
    if (!undo && t.staff_id) {
      const { data: st } = await db.from("staff").select("telegram_chat_id").eq("id", t.staff_id).maybeSingle();
      const txt = `Suite ${suiteNo(t.room)} libérée, à refaire${t.arrival_same_day ? " · ⚡ arrivée aujourd'hui" + (t.eta ? " " + t.eta : "") : ""}`;
      if (st?.telegram_chat_id) await send(st.telegram_chat_id, `🚪 <b>${esc(txt)}</b>\nخرج الزبون، الغرفة جاهزة للتنظيف`);
      await pushTo(db, [t.staff_id], { title: "🚪 Client parti", body: txt, url: "#menage", tag: "hk-" + t.id });
    }
    return json({ ok: true });
  }

  return error("input", "Action inconnue.");
});
