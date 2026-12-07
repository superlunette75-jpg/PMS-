/* Kasbah La Moun, appli équipe : « Lingerie et stock ».
   Linge propre, envois et retours de la blanchisserie (pièces manquantes), produits d'accueil et d'entretien.
   Niveau = dernier inventaire + mouvements saisis depuis (voir stock_levels en base). Français et arabe pour l'équipe. */
(function () {
  "use strict";
  var LM = window.LM; if (!LM || !LM.sb) return;
  var sb = LM.sb, esc = LM.esc, app = LM.app;

  var CAT = { linge: ["Linge propre (lingerie)", "البياضات النظيفة"], accueil: ["Produits d'accueil", "مواد الاستقبال"], entretien: ["Produits d'entretien", "مواد التنظيف"] };
  var MOVE = { count: ["Inventaire", "جرد"], in: ["Entrée (livraison, achat)", "دخول"], out: ["Sortie", "خروج"], damaged: ["Abîmé ou perdu", "تالف أو ضائع"], laundry_out: ["Envoi blanchisserie", "إرسال للمصبنة"], laundry_in: ["Retour blanchisserie", "رجوع من المصبنة"] };
  var state = { items: [], batches: [], moves: [] };

  function ar(t) { return '<span class="ar" lang="ar" dir="rtl">' + esc(t) + "</span>"; }
  function bi(fr, a) { return esc(fr) + " " + ar(a); }
  function office() { return LM.isOffice(); }
  function staffName(id) { var s = LM.cache.staff.find(function (x) { return x.id === id; }); return s ? s.name : ""; }
  function item(id) { return state.items.find(function (x) { return x.id === id; }); }
  function pieces(map) { return Object.keys(map || {}).reduce(function (n, k) { return n + (Number(map[k]) || 0); }, 0); }
  function low(i) { return !!i.counted_at && i.min_qty > 0 && i.qty < i.min_qty; }   // seulement après un premier inventaire

  function load() {
    return Promise.all([
      sb.rpc("stock_levels"),
      sb.from("laundry_batches").select("*").order("sent_at", { ascending: false }).limit(30),
      sb.from("stock_moves").select("id, item_id, at, kind, qty, note, staff_id").order("at", { ascending: false }).limit(40)
    ]).then(function (r) {
      r.forEach(function (x) { if (x.error) throw x.error; });
      state.items = r[0].data || []; state.batches = r[1].data || []; state.moves = r[2].data || [];
    });
  }

  /* ---------- Écran ---------- */
  function draw() {
    return load().then(function () {
      var open = state.batches.filter(function (b) { return b.status === "open"; }), closed = state.batches.filter(function (b) { return b.status === "closed"; });
      var toBuy = state.items.filter(low), missing = closed.filter(function (b) { return b.missing > 0 && Date.now() - new Date(b.returned_at).getTime() < 30 * 86400e3; });
      var h = LM.head("Lingerie et stock", "Linge, blanchisserie, produits d'accueil et d'entretien");
      if (toBuy.length || missing.length) {
        h += '<div class="card st-alert"><h2>⚠️ ' + bi("À surveiller", "للانتباه") + "</h2>";
        if (toBuy.length) h += "<p><b>" + bi("À racheter", "يجب شراؤه") + "</b></p><ul class='hk-mini'>" + toBuy.map(function (i) { return "<li><b>" + esc(i.name) + "</b> · " + i.qty + " " + esc(i.unit) + " (seuil " + i.min_qty + ")</li>"; }).join("") + "</ul>";
        if (missing.length) h += "<p><b>" + bi("Pièces manquantes au retour de la blanchisserie", "قطع ناقصة من المصبنة") + "</b></p><ul class='hk-mini'>" + missing.map(function (b) { return "<li>Envoi du " + LM.fmtDay(b.sent_at.slice(0, 10)) + " · <b>" + b.missing + " pièce(s)</b> manquante(s) · " + esc(missingText(b)) + "</li>"; }).join("") + "</ul>";
        h += "</div>";
      }
      // Blanchisserie
      h += '<div class="card"><div class="row between"><h2>🧺 ' + bi("Blanchisserie", "المصبنة") + '</h2><button class="btn solid" data-send>' + bi("Nouvel envoi", "إرسال جديد") + "</button></div>";
      h += open.length ? '<ul class="hk-issues">' + open.map(function (b) {
        return "<li><div><b>" + bi("Envoyé le", "أرسل في") + " " + LM.fmt(b.sent_at) + "</b> · " + pieces(b.sent) + " pièce(s)" + (b.provider ? " · " + esc(b.provider) : "") + '<div class="small muted">' + esc(sentText(b.sent)) + (b.sent_by ? " · " + esc(staffName(b.sent_by)) : "") + "</div></div>" +
          '<button class="btn ok sm" data-return="' + b.id + '">' + bi("Réceptionner", "استلام") + "</button></li>";
      }).join("") + "</ul>" : '<p class="muted small">Rien chez la blanchisserie en ce moment.</p>';
      if (closed.length) h += '<details><summary class="small">Derniers retours</summary><ul class="hk-mini">' + closed.slice(0, 8).map(function (b) {
        return "<li>" + LM.fmtDay(b.sent_at.slice(0, 10)) + " → " + LM.fmtDay((b.returned_at || "").slice(0, 10)) + " · " + pieces(b.sent) + " envoyée(s), " + pieces(b.returned) + " revenue(s)" + (b.missing ? ' <span class="pill due">' + b.missing + " manquante(s)</span>" : ' <span class="pill ok">complet</span>') + "</li>";
      }).join("") + "</ul></details>";
      h += "</div>";
      // Stock par catégorie
      ["linge", "accueil", "entretien"].forEach(function (c) {
        var list = state.items.filter(function (i) { return i.category === c; });
        h += '<div class="card"><div class="row between"><h2>' + bi(CAT[c][0], CAT[c][1]) + '</h2><div class="row"><button class="btn" data-move="count" data-cat="' + c + '">' + bi("Inventaire", "جرد") + '</button><button class="btn" data-move="in" data-cat="' + c + '">' + bi("Entrée", "دخول") + '</button><button class="btn" data-move="' + (c === "linge" ? "damaged" : "out") + '" data-cat="' + c + '">' + (c === "linge" ? bi("Abîmé / perdu", "تالف / ضائع") : bi("Sortie", "خروج")) + "</button></div></div>";
        h += '<ul class="st-list">' + list.map(function (i) {
          var meta = ["seuil " + i.min_qty, c === "linge" && i.at_laundry ? i.at_laundry + " à la blanchisserie" : "", i.counted_at ? "inventaire du " + LM.fmtDay(i.counted_at.slice(0, 10)) : "jamais compté"].filter(Boolean).join(" · ");
          return "<li" + (low(i) ? ' class="st-low"' : "") + '><div><b>' + esc(i.name) + "</b>" + (i.name_ar ? " " + ar(i.name_ar) : "") + '<div class="small muted">' + esc(meta) + "</div></div>" +
            '<div class="st-n"><b>' + i.qty + "</b><small>" + esc(i.unit) + "</small>" + (low(i) ? '<span class="pill due">à racheter</span>' : "") + "</div></li>";
        }).join("") + "</ul></div>";
      });
      // Historique
      h += '<div class="card"><h3>' + bi("Derniers mouvements", "آخر الحركات") + '</h3>' + (state.moves.length ? '<ul class="hk-mini">' + state.moves.slice(0, 15).map(function (m) {
        var i = item(m.item_id) || {}; return "<li>" + LM.fmt(m.at) + " · " + esc(MOVE[m.kind][0]) + " · <b>" + esc(i.name || "?") + "</b> " + (m.kind === "count" ? "= " : "") + m.qty + (m.staff_id ? " · " + esc(staffName(m.staff_id)) : "") + (m.note ? " · " + esc(m.note) : "") + (office() ? ' <button class="btn sm" data-undo="' + m.id + '" title="Annuler cette saisie">✕</button>' : "") + "</li>";
      }).join("") + "</ul>" : '<p class="muted small">Aucun mouvement pour l\'instant. Commencez par un inventaire.</p>') + "</div>";
      if (office()) h += '<div class="card"><button class="btn" data-items>Gérer les articles et les seuils</button></div>';
      app.innerHTML = h;
    }).catch(LM.fail);
  }
  function sentText(map) { return Object.keys(map || {}).filter(function (k) { return Number(map[k]) > 0; }).map(function (k) { var i = item(k); return (map[k]) + " " + (i ? i.name.toLowerCase() : "?"); }).join(", "); }
  function missingText(b) { return Object.keys(b.sent || {}).map(function (k) { var d = (Number(b.sent[k]) || 0) - (Number((b.returned || {})[k]) || 0); var i = item(k); return d > 0 ? d + " " + (i ? i.name.toLowerCase() : "?") : ""; }).filter(Boolean).join(", "); }

  /* ---------- Formulaires ---------- */
  function qtyForm(title, list, values, extra, submitLabel, onSave) {
    var p = LM.openPanel("<h2>" + title + '</h2><form id="stForm" class="order"><div class="st-qty">' + list.map(function (i) {
      return '<label><span><b>' + esc(i.name) + "</b>" + (i.name_ar ? ar(i.name_ar) : "") + '<small class="muted">' + esc(i.unit) + '</small></span><input type="number" min="0" step="1" inputmode="numeric" name="q_' + i.id + '" value="' + (values[i.id] == null ? "" : values[i.id]) + '" placeholder="0"></label>';
    }).join("") + "</div>" + (extra || "") + '<label class="f"><span>' + bi("Note (facultatif)", "ملاحظة") + '</span><input name="note"></label><button class="btn solid" type="submit">' + submitLabel + "</button></form>");
    var f = p.querySelector("#stForm");
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var q = {};
      list.forEach(function (i) { var v = f["q_" + i.id].value; if (v !== "") q[i.id] = Math.max(0, Math.round(Number(v) || 0)); });
      var b = f.querySelector("[type=submit]"); b.disabled = true;
      Promise.resolve(onSave(q, f)).then(function (msg) { LM.closePanel(); LM.toast(msg || "Enregistré · تم الحفظ"); draw(); }, function (err) { b.disabled = false; LM.fail(err); });
    });
  }
  function moves(kind, q, note, batchId) {
    var rows = Object.keys(q).filter(function (k) { return kind === "count" || q[k] > 0; }).map(function (k) { return { item_id: k, kind: kind, qty: q[k], note: note || null, batch_id: batchId || null, staff_id: LM.me.id }; });
    if (!rows.length) return Promise.reject(new Error("Aucune quantité saisie"));
    return sb.from("stock_moves").insert(rows).then(function (r) { if (r.error) throw r.error; return rows.length; });
  }
  function moveForm(kind, cat) {
    var list = state.items.filter(function (i) { return i.category === cat; }), values = {};
    if (kind === "count") list.forEach(function (i) { values[i.id] = i.qty; });
    var help = { count: "Comptez ce qu'il y a réellement en réserve et corrigez les chiffres. Les cases laissées vides ne changent pas.", in: "Ce qui vient d'arriver : livraison, achat.", out: "Ce qui sort de la réserve pour les suites ou le ménage.", damaged: "Linge taché, déchiré ou perdu : il sort du stock." }[kind];
    qtyForm(bi(MOVE[kind][0], MOVE[kind][1]) + ' <small class="muted">· ' + esc(CAT[cat][0]) + "</small>", list, values, '<p class="small muted">' + esc(help) + "</p>", bi("Enregistrer", "حفظ"), function (q, f) {
      if (kind === "count") list.forEach(function (i) { if (q[i.id] === i.qty && i.counted_at) delete q[i.id]; });   // inventaire : seulement ce qui a été compté ou changé
      return moves(kind, q, f.note.value.trim()).then(function (n) { return n + " article(s) enregistré(s)"; });
    });
  }
  function sendForm() {
    var list = state.items.filter(function (i) { return i.category === "linge"; }), prov = LM.cache.settings.laundry_provider || "";
    qtyForm(bi("Envoi à la blanchisserie", "إرسال للمصبنة"), list, {}, '<label class="f"><span>' + bi("Blanchisserie", "المصبنة") + '</span><input name="provider" value="' + esc(prov) + '" placeholder="Nom de la blanchisserie"></label><p class="small muted">Comptez le linge sale qui part. Au retour, on recompte : la différence apparaît en pièces manquantes.</p>', bi("Enregistrer l'envoi", "حفظ الإرسال"), function (q, f) {
      if (!pieces(q)) return Promise.reject(new Error("Aucune pièce saisie"));
      return sb.from("laundry_batches").insert({ sent: q, provider: f.provider.value.trim() || null, sent_by: LM.me.id, note: f.note.value.trim() || null }).select("id").single().then(function (r) {
        if (r.error) throw r.error;
        return moves("laundry_out", q, f.note.value.trim(), r.data.id).then(function () { return pieces(q) + " pièce(s) envoyée(s)"; });
      });
    });
  }
  function returnForm(id) {
    var b = state.batches.find(function (x) { return x.id === id; }); if (!b) return;
    var list = state.items.filter(function (i) { return b.sent[i.id] > 0; });
    qtyForm(bi("Retour de la blanchisserie", "رجوع من المصبنة") + ' <small class="muted">· envoi du ' + LM.fmtDay(b.sent_at.slice(0, 10)) + "</small>", list, b.sent, '<p class="small muted">Les quantités envoyées sont préremplies : corrigez ce qui revient réellement.</p>', bi("Réceptionner", "استلام"), function (q, f) {
      list.forEach(function (i) { if (q[i.id] == null) q[i.id] = 0; });
      var miss = list.reduce(function (n, i) { return n + Math.max(0, (Number(b.sent[i.id]) || 0) - q[i.id]); }, 0);
      return sb.from("laundry_batches").update({ returned: q, returned_at: new Date().toISOString(), returned_by: LM.me.id, missing: miss, status: "closed", note: [b.note, f.note.value.trim()].filter(Boolean).join(" · ") || null }).eq("id", id).then(function (r) {
        if (r.error) throw r.error;
        var got = {}; Object.keys(q).forEach(function (k) { if (q[k] > 0) got[k] = q[k]; });
        return (pieces(got) ? moves("laundry_in", got, f.note.value.trim(), id) : Promise.resolve()).then(function () { return miss ? "⚠️ " + miss + " pièce(s) manquante(s)" : "Retour complet ✔"; });
      });
    });
  }
  function itemsPanel() {
    var p = LM.openPanel("<h2>Articles et seuils</h2><p class='small muted'>Le seuil d'alerte : en dessous, l'article passe « à racheter » (dans l'appli et dans le récapitulatif Telegram du soir).</p>" +
      '<table class="ct stack"><thead><tr><th>Article</th><th>Arabe</th><th>Unité</th><th class="num">Seuil</th><th>Actif</th><th></th></tr></thead><tbody>' + state.items.concat([]).map(function (i) {
        return '<tr data-it="' + i.id + '"><td data-label="Article"><input name="name" value="' + esc(i.name) + '"></td><td data-label="Arabe"><input name="name_ar" dir="rtl" value="' + esc(i.name_ar || "") + '"></td><td data-label="Unité"><input name="unit" value="' + esc(i.unit) + '"></td><td data-label="Seuil"><input type="number" min="0" name="min_qty" value="' + i.min_qty + '"></td><td data-label="Actif"><input type="checkbox" name="active" checked></td><td><button class="btn sm" data-save-it>Enregistrer</button></td></tr>';
      }).join("") + "</tbody></table>" +
      '<h3>Ajouter un article</h3><form id="stNew" class="inline"><label class="f"><span>Catégorie</span><select name="category"><option value="linge">Linge</option><option value="accueil">Produits d\'accueil</option><option value="entretien">Produits d\'entretien</option></select></label><label class="f"><span>Nom</span><input name="name" required></label><label class="f"><span>Unité</span><input name="unit" value="pièce"></label><label class="f"><span>Seuil</span><input type="number" name="min_qty" min="0" value="0"></label><button class="btn solid" type="submit">Ajouter</button></form>' +
      '<p class="small muted">Blanchisserie habituelle : <input id="stProv" value="' + esc(LM.cache.settings.laundry_provider || "") + '" placeholder="Nom"> <button class="btn sm" data-save-prov>Enregistrer</button></p>');
    p.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-save-it")) {
        var tr = b.closest("tr"), row = { name: tr.querySelector("[name=name]").value.trim(), name_ar: tr.querySelector("[name=name_ar]").value.trim() || null, unit: tr.querySelector("[name=unit]").value.trim() || "pièce", min_qty: Number(tr.querySelector("[name=min_qty]").value) || 0, active: tr.querySelector("[name=active]").checked };
        sb.from("stock_items").update(row).eq("id", tr.getAttribute("data-it")).then(function (r) { if (r.error) return LM.fail(r.error); LM.toast("Article enregistré"); });
      } else if (b.hasAttribute("data-save-prov")) {
        var v = p.querySelector("#stProv").value.trim();
        sb.from("settings").upsert({ key: "laundry_provider", value: v }).then(function (r) { if (r.error) return LM.fail(r.error); LM.cache.settings.laundry_provider = v; LM.toast("Enregistré"); });
      }
    });
    p.querySelector("#stNew").addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target;
      sb.from("stock_items").insert({ category: f.category.value, name: f.name.value.trim(), unit: f.unit.value.trim() || "pièce", min_qty: Number(f.min_qty.value) || 0, sort: 500 }).then(function (r) { if (r.error) return LM.fail(r.error); LM.closePanel(); LM.toast("Article ajouté"); draw(); });
    });
  }

  /* ---------- Actions ---------- */
  document.addEventListener("click", function (e) {
    if (LM.current !== "stock") return;
    var b = e.target.closest("button"); if (!b || !app.contains(b)) return;
    if (b.hasAttribute("data-send")) sendForm();
    else if (b.hasAttribute("data-return")) returnForm(b.getAttribute("data-return"));
    else if (b.hasAttribute("data-move")) moveForm(b.getAttribute("data-move"), b.getAttribute("data-cat"));
    else if (b.hasAttribute("data-items")) itemsPanel();
    else if (b.hasAttribute("data-undo")) { if (confirm("Annuler cette saisie ? Le niveau sera recalculé.")) sb.from("stock_moves").delete().eq("id", b.getAttribute("data-undo")).then(function (r) { if (r.error) return LM.fail(r.error); LM.toast("Saisie annulée"); draw(); }); }
  });

  LM.view("stock", function () { LM.refresh = null; draw(); });
})();
