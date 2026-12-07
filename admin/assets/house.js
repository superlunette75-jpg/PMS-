/* Kasbah La Moun, appli équipe : écran « Ménage ».
   - Femmes de chambre : leurs suites du jour, gros boutons Commencer / Terminé, liste à cocher (français et arabe).
   - Agents polyvalents : problèmes à régler, arrivées du jour, ronde de nuit et passation.
   - Réception et gérants : tableau de toutes les suites, répartition, absences, « client parti », contrôle.
   Toutes les écritures passent par la fonction « house » (droits vérifiés côté serveur). */
(function () {
  "use strict";
  var LM = window.LM; if (!LM) return;
  var esc = LM.esc, app = LM.app;

  var KIND = { depart: ["Départ · ménage complet", "مغادرة · تنظيف كامل"], arrivee: ["Arrivée · préparer la suite", "وصول · تحضير الغرفة"], recouche: ["Recouche", "تنظيف يومي"] };
  var ST = { todo: ["À faire", "للقيام"], doing: ["En cours", "جاري"], done: ["Terminée", "انتهى"], checked: ["Contrôlée", "تم التحقق"] };
  var CHECK = {
    depart: [["linge", "Draps et serviettes changés", "تغيير الشراشف والمناشف"], ["sdb", "Salle de bain nettoyée", "تنظيف الحمام"], ["sol", "Sol aspiré et lavé", "كنس وغسل الأرض"], ["poussiere", "Poussière faite", "إزالة الغبار"], ["poubelles", "Poubelles vidées", "إفراغ القمامة"], ["accueil", "Produits d'accueil remis", "وضع مواد الاستقبال"], ["minibar", "Minibar vérifié", "مراقبة الثلاجة الصغيرة"], ["oublis", "Objets oubliés vérifiés", "التحقق من الأغراض المنسية"]],
    arrivee: [["lit", "Lit fait", "ترتيب السرير"], ["serviettes", "Serviettes posées", "وضع المناشف"], ["sdb", "Salle de bain contrôlée", "مراقبة الحمام"], ["accueil", "Produits d'accueil", "مواد الاستقبال"], ["bienvenue", "Eau et attention de bienvenue", "الماء وهدية الترحيب"], ["clim", "Lumières et clim testées", "تجربة الأضواء والمكيف"]],
    recouche: [["lit", "Lit refait", "ترتيب السرير"], ["serviettes", "Serviettes changées si besoin", "تغيير المناشف عند الحاجة"], ["sdb", "Salle de bain", "الحمام"], ["poubelles", "Poubelles vidées", "إفراغ القمامة"], ["accueil", "Produits complétés", "إكمال المواد"]]
  };
  var ROUNDS = [["porte", "Porte d'entrée fermée", "الباب الرئيسي مغلق"], ["terrasse", "Terrasse et piscine vérifiées", "مراقبة السطح والمسبح"], ["lumieres", "Lumières des espaces communs", "أضواء الأماكن المشتركة"], ["cuisine", "Cuisine et gaz fermés", "المطبخ والغاز مغلقان"], ["arrivees", "Arrivées tardives accueillies", "استقبال الوافدين المتأخرين"]];
  var SUITES = ["Deluxe", "Suite prestige 2", "Suite prestige 3", "Suite prestige 4", "Suite prestige 5", "Suite prestige 6", "Suite Royal 7", "Suite prestige 8"];

  function ar(t) { return '<span class="ar" lang="ar" dir="rtl">' + esc(t) + "</span>"; }
  function bi(fr, a) { return esc(fr) + " " + ar(a); }
  function no(room) { return /deluxe/i.test(room || "") ? "1" : ((/(\d+)\s*$/.exec(room || "") || [])[1] || room || "?"); }
  function suiteLabel(room) { return room ? "Suite " + no(room) + (/deluxe/i.test(room) ? " · Deluxe" : "") : "Parties communes"; }
  function checks(t) { var l = (CHECK[t.kind] || []).slice(); if (t.kind === "recouche" && t.linen) l.unshift(["draps", "Draps changés", "تغيير الشراشف"]); return l; }
  function prio(t) { return (t.status === "checked" ? 40 : t.status === "done" ? 30 : 0) + (t.arrival_same_day ? 0 : 10) + ({ depart: 0, arrivee: 1, recouche: 2 }[t.kind] || 3); }
  function badges(t) {
    var h = "";
    if (t.kind === "recouche" && t.linen) h += '<span class="pill warn">' + bi("Draps", "شراشف") + "</span>";
    if (t.arrival_same_day) h += '<span class="pill due">⚡ ' + bi("Arrivée aujourd'hui", "وصول اليوم") + (t.eta ? " · " + esc(t.eta) : "") + "</span>";
    if (t.kind === "depart") h += t.vacated_at ? '<span class="pill ok">🚪 ' + bi("Client parti", "خرج الزبون") + "</span>" : '<span class="pill">' + bi("Client encore là ?", "الزبون مازال؟") + "</span>";
    return h;
  }
  function stPill(st) { return '<span class="pill st-' + st + '">' + bi(ST[st][0], ST[st][1]) + "</span>"; }

  var state = { day: null, data: null };
  function api(action, body) { return LM.api("/house?action=" + action, body || {}); }

  /* ---------- Carte d'une suite (femme de chambre) ---------- */
  function taskCard(t, mine) {
    var c = t.checklist || {}, list = checks(t), done = list.filter(function (x) { return c[x[0]]; }).length;
    var h = '<div class="card hk-task st-' + t.status + '" data-task="' + t.id + '"><div class="row between"><div class="hk-no">' + esc(suiteLabel(t.room)) + "</div>" + stPill(t.status) + "</div>";
    h += '<div class="hk-kind">' + bi(KIND[t.kind][0], KIND[t.kind][1]) + "</div>";
    h += '<div class="hk-badges">' + badges(t) + "</div>";
    if (t.guest) h += '<div class="small muted">' + esc(t.guest) + (t.pax ? " · " + t.pax + " pers." : "") + "</div>";
    if (mine && t.status !== "checked") {
      h += '<div class="hk-check">' + list.map(function (x) { return '<label><input type="checkbox" data-ck="' + x[0] + '"' + (c[x[0]] ? " checked" : "") + "><span>" + esc(x[1]) + ar(x[2]) + "</span></label>"; }).join("") + "</div>";
      h += '<div class="hk-acts">';
      if (t.status === "todo") h += '<button class="btn solid" data-st="doing">' + bi("Commencer", "ابدأ") + "</button>";
      else if (t.status === "doing") h += '<button class="btn ok" data-st="done">✔ ' + bi("Terminé", "انتهيت") + ' <small>' +(done < list.length ? "(" + done + "/" + list.length + ")" : "") + "</small>" + "</button>";
      else if (t.status === "done") h += '<button class="btn sm" data-st="doing">' + bi("Reprendre", "أعد") + "</button>";
      h += "</div>";
    }
    if (t.note) h += '<div class="small">📝 ' + esc(t.note) + "</div>";
    return h + "</div>";
  }

  /* ---------- Problèmes ---------- */
  function issueRow(i, canFix, team) {
    var who = team[i.reported_by] || "", by = team[i.done_by] || "";
    return '<li class="hk-issue' + (i.status === "done" ? " fixed" : "") + '"><div><b>' + esc(suiteLabel(i.room)) + "</b> · " + esc(i.text) +
      '<div class="small muted">' + LM.fmt(i.created_at) + (who ? " · " + esc(who) : "") + (i.status === "done" ? " · ✔️ réglé" + (by ? " par " + esc(by) : "") : "") + "</div>" +
      (i.photo_url ? '<a href="' + esc(i.photo_url) + '" target="_blank" rel="noreferrer"><img class="hk-photo" src="' + esc(i.photo_url) + '" alt="Photo du problème"></a>' : "") + "</div>" +
      (canFix && i.status === "open" ? '<button class="btn ok sm" data-fix="' + i.id + '">' + bi("Réglé", "تم الإصلاح") + "</button>" : "") + "</li>";
  }
  function issuesCard(d, canFix, team) {
    var open = d.issues.filter(function (i) { return i.status === "open"; }), recent = d.issues.filter(function (i) { return i.status !== "open"; }).slice(0, 5);
    return '<div class="card"><div class="row between"><h2>🔧 ' + bi("Problèmes", "المشاكل") + " <small class='muted'>" + open.length + " ouvert(s)</small></h2>" +
      '<button class="btn" data-report>' + bi("Signaler un problème", "الإبلاغ عن مشكل") + "</button></div>" +
      (open.length ? '<ul class="hk-issues">' + open.map(function (i) { return issueRow(i, canFix, team); }).join("") + "</ul>" : '<p class="muted small">Aucun problème ouvert.</p>') +
      (recent.length ? '<details><summary class="small muted">Réglés récemment</summary><ul class="hk-issues">' + recent.map(function (i) { return issueRow(i, false, team); }).join("") + "</ul></details>" : "") + "</div>";
  }
  function reportPanel(room) {
    var p = LM.openPanel('<h2>' + bi("Signaler un problème", "الإبلاغ عن مشكل") + '</h2><form id="hkReport" class="order">' +
      '<label class="f"><span>' + bi("Où ?", "أين؟") + '</span><select name="room"><option value="">Parties communes · الأماكن المشتركة</option>' + SUITES.map(function (s) { return '<option value="' + esc(s) + '"' + (s === room ? " selected" : "") + ">" + esc(suiteLabel(s)) + "</option>"; }).join("") + "</select></label>" +
      '<label class="f"><span>' + bi("Quel problème ?", "ما المشكل؟") + '</span><textarea name="text" rows="3" required placeholder="Fuite sous le lavabo, ampoule grillée, objet oublié…"></textarea></label>' +
      '<label class="f"><span>' + bi("Photo (facultatif)", "صورة (اختياري)") + '</span><input type="file" name="photo" accept="image/*" capture="environment"></label>' +
      '<button class="btn solid" type="submit">' + bi("Envoyer", "إرسال") + "</button></form>");
    p.querySelector("#hkReport").addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target, btn = f.querySelector("button"); btn.disabled = true;
      var file = f.photo.files && f.photo.files[0];
      (file ? shrink(file) : Promise.resolve(null)).then(function (photo) {
        return api("report", { room: f.room.value, text: f.text.value, photo: photo });
      }).then(function () { LM.closePanel(); LM.toast("Envoyé aux agents · تم الإرسال"); draw(); }).catch(function (err) { btn.disabled = false; LM.fail(err); });
    });
  }
  /* Photo réduite à 1280 px (JPEG) avant l'envoi. */
  function shrink(file) {
    return new Promise(function (ok, ko) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        ok(c.toDataURL("image/jpeg", 0.8));
      };
      img.onerror = function () { ko(new Error("Photo illisible")); };
      img.src = url;
    });
  }

  /* ---------- Passation (agents et réception) ---------- */
  function handoverCard(d, team, canWrite) {
    var last = d.handover[0];
    var h = '<div class="card"><h2>🌙 ' + bi("Ronde et passation", "الجولة والتسليم") + "</h2>";
    if (last) h += '<div class="note small"><b>' + esc(team[last.staff_id] || "") + "</b> · " + LM.fmt(last.created_at) + "<br>" + ROUNDS.filter(function (r) { return (last.rounds || {})[r[0]]; }).map(function (r) { return "✔︎ " + esc(r[1]); }).join(" · ") + (last.text ? "<br>📝 " + esc(last.text) : "") + "</div>";
    if (canWrite) h += '<form id="hkHand" class="order"><div class="hk-check">' + ROUNDS.map(function (r) { return '<label><input type="checkbox" name="' + r[0] + '"><span>' + esc(r[1]) + ar(r[2]) + "</span></label>"; }).join("") + "</div>" +
      '<label class="f"><span>' + bi("Note pour l'équipe du matin", "ملاحظة لفريق الصباح") + '</span><textarea name="text" rows="3" placeholder="Client de la suite 4 arrivé à 1 h, taxi réservé à 7 h pour la suite 2…"></textarea></label>' +
      '<button class="btn solid" type="submit">' + bi("Envoyer la passation", "إرسال التسليم") + "</button></form>";
    return h + "</div>";
  }

  /* ---------- Tableau de la réception ---------- */
  function officeHtml(d, team) {
    var maids = d.team.filter(function (m) { return m.role === "housekeeping"; }), off = d.off;
    var t = d.tasks.slice().sort(function (a, b) { return prio(a) - prio(b) || a.room.localeCompare(b.room); });
    var n = function (st) { return d.tasks.filter(function (x) { return x.status === st; }).length; };
    var h = '<div class="kpis hk-kpis">' + [["À faire", n("todo")], ["En cours", n("doing")], ["Prêtes", n("done")], ["Contrôlées", n("checked")]].map(function (k) { return '<div class="kpi"><div class="l">' + k[0] + '</div><div class="v">' + k[1] + "</div></div>"; }).join("") + "</div>";
    h += '<div class="card"><div class="row between"><h2>' + bi("Femmes de chambre", "عاملات النظافة") + "</h2>" + (state.day >= LM.today() ? '<button class="btn" data-dist>Répartir à nouveau</button>' : "") + "</div>" +
      '<p class="small muted" style="margin-top:0">Touchez un nom pour la marquer absente ce jour-là : ses suites pas commencées passent aux autres.</p><div class="chips">' +
      maids.map(function (m) { var away = off.indexOf(m.id) >= 0, load = d.tasks.filter(function (x) { return x.staff_id === m.id; }).length; return '<button class="chip' + (away ? "" : " on") + '" data-off="' + m.id + '" data-away="' + (away ? 1 : 0) + '">' + esc(m.name) + (away ? " · absente" : " · " + load) + (m.telegram ? "" : " · sans Telegram") + "</button>"; }).join("") + "</div></div>";
    h += '<div class="card"><h2>' + bi("Suites du jour", "غرف اليوم") + "</h2>" + (t.length ? '<table class="stack hk-table"><thead><tr><th>Suite</th><th>Tâche</th><th>Client</th><th>Femme de chambre</th><th>Statut</th><th></th></tr></thead><tbody>' +
      t.map(function (x) {
        var acts = "";
        if (x.kind === "depart" && !x.vacated_at && x.status === "todo") acts += '<button class="btn sm" data-vacate="' + x.id + '">🚪 Client parti</button>';
        if (x.status === "done") acts += '<button class="btn ok sm" data-check="' + x.id + '">Contrôlée</button>';
        if (x.status === "checked" || x.status === "done") acts += '<button class="btn sm" data-reset="' + x.id + '" title="Remettre à faire">↺</button>';
        return '<tr><td data-label="Suite"><b>' + esc(suiteLabel(x.room)) + '</b></td><td data-label="Tâche">' + esc(KIND[x.kind][0]) + '<div class="hk-badges">' + badges(x) + "</div></td>" +
          '<td data-label="Client">' + esc(x.guest || "") + (x.pax ? " · " + x.pax + " pers." : "") + "</td>" +
          '<td data-label="Femme de chambre"><select data-assign="' + x.id + '"><option value="">—</option>' + maids.map(function (m) { return '<option value="' + m.id + '"' + (x.staff_id === m.id ? " selected" : "") + ">" + esc(m.name) + "</option>"; }).join("") + "</select></td>" +
          '<td data-label="Statut">' + stPill(x.status) + (x.done_at ? '<div class="small muted">' + LM.time(x.done_at) + "</div>" : "") + "</td><td>" + acts + "</td></tr>";
      }).join("") + "</tbody></table>" : '<p class="muted">Aucune suite à faire ce jour-là.</p>') + "</div>";
    h += passagesHtml(d, team);
    return h;
  }

  /* Passages : qui est passé dans quelle suite, de quelle heure à quelle heure (boutons Commencer / Terminé). */
  function passagesHtml(d, team) {
    var p = d.tasks.filter(function (x) { return x.started_at || x.done_at; }).sort(function (a, b) { return String(a.started_at || a.done_at).localeCompare(String(b.started_at || b.done_at)); });
    var mins = function (x) { return x.started_at && x.done_at ? Math.max(1, Math.round((new Date(x.done_at) - new Date(x.started_at)) / 60000)) : null; };
    return '<div class="card"><h2>' + bi("Passages", "المرور") + ' <small class="muted">' + p.length + "</small></h2>" + (p.length ? '<table class="stack hk-table"><thead><tr><th>Suite</th><th>Femme de chambre</th><th>Tâche</th><th>Début</th><th>Fin</th><th>Durée</th></tr></thead><tbody>' + p.map(function (x) {
      var m = mins(x);
      return '<tr><td data-label="Suite"><b>' + esc(suiteLabel(x.room)) + '</b></td><td data-label="Femme de chambre">' + esc(team[x.staff_id] || "—") + '</td><td data-label="Tâche">' + esc(KIND[x.kind][0]) + '</td><td data-label="Début">' + (x.started_at ? LM.time(x.started_at) : "—") + '</td><td data-label="Fin">' + (x.done_at ? LM.time(x.done_at) : '<span class="muted">en cours</span>') + '</td><td data-label="Durée">' + (m ? m + " min" : "—") + "</td></tr>";
    }).join("") + "</tbody></table>" : '<p class="muted small">Personne n\'a encore commencé de suite ce jour-là. Les passages s\'enregistrent quand une femme de chambre touche Commencer puis Terminé.</p>') + "</div>";
  }

  /* ---------- Écran ---------- */
  function draw() {
    var day = state.day || LM.today();
    return api("board", { day: day }).then(function (d) {
      state.data = d;
      var team = {}; LM.cache.staff.forEach(function (s) { team[s.id] = s.name; });
      var office = d.me.office, maid = d.me.role === "housekeeping" && !office, agent = d.me.role === "agent" && !office;
      var sub = LM.dayLabel(day) + " · " + d.tasks.length + " suite(s)";
      var right = '<div class="seg"><button data-day="' + LM.today() + '"' + (day === LM.today() ? ' class="on"' : "") + ">Aujourd'hui</button><button data-day=\"" + LM.today(1) + '"' + (day === LM.today(1) ? ' class="on"' : "") + ">Demain</button></div>";
      var h = LM.head("Ménage", esc(sub), right);
      if (LM.pwa && !office) h += LM.pwa.bannerHtml();
      if (maid) {
        var mine = d.tasks.filter(function (t) { return t.staff_id === d.me.id; }).sort(function (a, b) { return prio(a) - prio(b); });
        var free = d.tasks.filter(function (t) { return !t.staff_id && t.status === "todo"; });
        var others = d.tasks.filter(function (t) { return t.staff_id && t.staff_id !== d.me.id; });
        h += '<h2 class="hk-h">' + bi("Mes suites", "غرفي") + " <small class='muted'>" + mine.length + "</small></h2>";
        h += mine.length ? mine.map(function (t) { return taskCard(t, true); }).join("") : '<div class="card empty">' + bi("Aucune suite pour vous ce jour-là.", "لا توجد غرف لك اليوم") + "</div>";
        if (free.length) h += '<h2 class="hk-h">' + bi("Sans personne", "بدون عاملة") + "</h2>" + free.map(function (t) { return taskCard(t, true); }).join("");
        if (others.length) h += '<div class="card"><h3>' + bi("Les autres suites", "الغرف الأخرى") + '</h3><ul class="hk-mini">' + others.map(function (t) { return "<li><b>" + esc(suiteLabel(t.room)) + "</b> · " + esc(KIND[t.kind][0]) + " · " + esc(team[t.staff_id] || "") + " " + stPill(t.status) + "</li>"; }).join("") + "</ul></div>";
        h += issuesCard(d, false, team);
      } else if (agent) {
        h += issuesCard(d, true, team);
        h += '<div class="card" id="hkArr"><h2>🔑 ' + bi("Arrivées du jour", "وصول اليوم") + '</h2><p class="muted small">Chargement…</p></div>';
        h += handoverCard(d, team, true);
        h += '<div class="card"><h3>' + bi("Suites du jour", "غرف اليوم") + '</h3><ul class="hk-mini">' + d.tasks.map(function (t) { return "<li><b>" + esc(suiteLabel(t.room)) + "</b> · " + esc(KIND[t.kind][0]) + (t.staff_id ? " · " + esc(team[t.staff_id] || "") : "") + " " + stPill(t.status) + "</li>"; }).join("") + "</ul></div>";
      } else {
        h += officeHtml(d, team) + issuesCard(d, true, team) + handoverCard(d, team, true);
      }
      app.innerHTML = h;
      if (LM.pwa && !office) LM.pwa.bindBanner(app);
      if (agent) LM.sb.rpc("house_board", { p_date: day }).then(function (r) {
        var el = document.getElementById("hkArr"); if (!el) return;
        var arr = (r.data || []).filter(function (x) { return x.move === "in"; }).sort(function (a, b) { return String(LM.eta(a.eta) || "99").localeCompare(String(LM.eta(b.eta) || "99")); });
        el.innerHTML = '<h2>🔑 ' + bi("Arrivées du jour", "وصول اليوم") + "</h2>" + (arr.length ? '<ul class="hk-mini">' + arr.map(function (x) { return "<li><b>Suite " + esc(LM.suiteNos(x.rooms) || "?") + "</b> · " + esc(x.name) + " · " + x.pax + " pers." + (x.eta ? " · <b>" + esc(LM.eta(x.eta)) + "</b>" : " · heure inconnue") + "</li>"; }).join("") + "</ul>" : '<p class="muted small">Aucune arrivée.</p>');
      });
    }).catch(LM.fail);
  }

  /* ---------- Actions ---------- */
  function act(p) { return p.then(function () { return draw(); }).catch(LM.fail); }
  document.addEventListener("click", function (e) {
    if (LM.current !== "menage") return;
    var b = e.target.closest("button"); if (!b || !app.contains(b)) return;
    var card = b.closest("[data-task]");
    if (b.hasAttribute("data-day")) { state.day = b.getAttribute("data-day"); draw(); }
    else if (b.hasAttribute("data-st") && card) { b.disabled = true; act(api("status", { id: card.getAttribute("data-task"), status: b.getAttribute("data-st") })); }
    else if (b.hasAttribute("data-report")) reportPanel("");
    else if (b.hasAttribute("data-fix")) { b.disabled = true; act(api("fixed", { id: b.getAttribute("data-fix") })); }
    else if (b.hasAttribute("data-vacate")) { b.disabled = true; act(api("vacate", { id: b.getAttribute("data-vacate") })).then(function () { LM.toast("Femme de chambre prévenue"); }); }
    else if (b.hasAttribute("data-check")) { b.disabled = true; act(api("status", { id: b.getAttribute("data-check"), status: "checked" })); }
    else if (b.hasAttribute("data-reset")) { if (confirm("Remettre cette suite « à faire » ?")) act(api("status", { id: b.getAttribute("data-reset"), status: "todo" })); }
    else if (b.hasAttribute("data-dist")) { b.disabled = true; act(api("distribute", { day: state.day || LM.today() })).then(function () { LM.toast("Suites réparties"); }); }
    else if (b.hasAttribute("data-off")) { b.disabled = true; act(api("absent", { day: state.day || LM.today(), staffId: b.getAttribute("data-off"), off: b.getAttribute("data-away") !== "1" })); }
  });
  document.addEventListener("change", function (e) {
    if (LM.current !== "menage") return;
    var el = e.target;
    if (el.hasAttribute && el.hasAttribute("data-assign")) act(api("assign", { id: el.getAttribute("data-assign"), staffId: el.value }));
    else if (el.hasAttribute && el.hasAttribute("data-ck")) {
      var card = el.closest("[data-task]"), c = {};
      var all = card.querySelectorAll("[data-ck]");
      all.forEach(function (x) { if (x.checked) c[x.getAttribute("data-ck")] = true; });
      var n = Object.keys(c).length, small = card.querySelector('[data-st="done"] small');
      if (small) small.textContent = n < all.length ? "(" + n + "/" + all.length + ")" : "";
      api("checklist", { id: card.getAttribute("data-task"), checklist: c }).catch(LM.fail);
    }
  });
  document.addEventListener("submit", function (e) {
    if (LM.current !== "menage" || e.target.id !== "hkHand") return;
    e.preventDefault(); var f = e.target, rounds = {};
    ROUNDS.forEach(function (r) { if (f[r[0]].checked) rounds[r[0]] = true; });
    if (!f.text.value.trim() && !Object.keys(rounds).length) return LM.toast("Cochez la ronde ou écrivez une note");
    f.querySelector("button").disabled = true;
    act(api("handover", { rounds: rounds, text: f.text.value })).then(function () { LM.toast("Passation envoyée · تم الإرسال"); });
  });

  /* Mises à jour en direct (une femme de chambre termine une suite, un problème arrive). */
  var live = false;
  function listen() {
    if (live || !LM.sb) return; live = true;
    try {
      LM.sb.channel("house").on("postgres_changes", { event: "*", schema: "public", table: "hk_tasks" }, bump).on("postgres_changes", { event: "*", schema: "public", table: "hk_issues" }, bump).subscribe();
    } catch (e) { /* actualisation toutes les 60 s */ }
  }
  var t0 = 0;
  function bump() {
    if (LM.current !== "menage" || document.querySelector("#hkHand textarea:focus, #panel:not([hidden])")) return;
    clearTimeout(t0); t0 = setTimeout(draw, 600);
  }

  LM.view("menage", function () {
    if (!state.day || state.day < LM.today()) state.day = LM.today();
    LM.refresh = function () { if (!document.querySelector("#hkHand textarea:focus, #panel:not([hidden])")) draw(); };
    listen(); draw();
  });
})();
