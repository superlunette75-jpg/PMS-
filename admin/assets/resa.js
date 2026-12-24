/* Kasbah La Moun, appli équipe : fiche d'une réservation (réception et gérants).
   Séjour, extras (ceux d'Octorate et ceux ajoutés dans le PMS), factures et reçus Octorate avec leur PDF.
   LM.openRes(ref) ouvre la fiche ; LM.extraForm(ref, done) ajoute un extra qu'Octorate n'a pas. */
(function () {
  "use strict";
  var LM = window.LM; if (!LM || !LM.sb) return;
  var sb = LM.sb, esc = LM.esc;
  var CATS = ["Restauration", "Boissons", "Transferts", "Spa et hammam", "Excursions", "Autres"];
  var FMT = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function mad(n) { return FMT.format(Number(n) || 0) + " MAD"; }
  var norm = function (s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); };
  var TYPE = { INVOICE: "Facture", GENERICRECEIPT: "Reçu", RECEIPT: "Reçu", CREDITNOTE: "Avoir" };

  function load(ref) {
    return sb.from("lh_reservations").select("*").eq("ref", ref).maybeSingle().then(function (r) {
      if (r.error) throw r.error; if (!r.data) throw new Error("Réservation introuvable");
      var res = r.data, ids = Object.keys(res.oct_rooms || {}).map(Number).filter(function (x) { return x > 0; });
      return Promise.all([
        sb.from("manual_extras").select("*").eq("res_ref", ref).order("day"),
        ids.length ? sb.from("oct_invoices").select("id, type, number, day, total, total_net, items, refers").overlaps("oct_res_ids", ids).order("day") : Promise.resolve({ data: [] })
      ]).then(function (x) { return { res: res, manual: x[0].data || [], invoices: x[1].data || [] }; });
    });
  }
  function name(r) { return [r.first_name, r.last_name].filter(Boolean).join(" ") || "Client"; }

  LM.openRes = function (ref) {
    LM.openPanel('<p class="muted">Chargement…</p>');
    load(ref).then(function (d) { draw(d); }).catch(function (e) { LM.closePanel(); LM.fail(e); });
  };
  function draw(d) {
    var r = d.res, ox = r.oct_extras || [], mx = d.manual;
    var oxTotal = ox.reduce(function (a, x) { return a + (Number(x.price) || 0); }, 0), mxTotal = mx.reduce(function (a, x) { return a + x.qty * x.unit_price; }, 0);
    var h = "<h2>" + esc(name(r)) + '</h2><p class="small muted">' + LM.fmtDay(r.arrival) + " → " + LM.fmtDay(r.departure) + " · Suite " + esc(LM.suiteNos(r.rooms) || "?") + " · " + ((r.adults || 0) + (r.children || 0)) + " pers. · " + esc(r.channel || "") + " · réf. " + esc(r.oct_ref || r.ref) + "</p>";
    h += '<div class="kv"><span>Hébergement</span><b>' + (r.total != null ? mad(r.total) : "—") + "</b></div>";
    h += '<div class="kv"><span>Extras</span><b>' + mad(oxTotal + mxTotal) + "</b></div>";
    if (r.oct_city_tax) h += '<div class="kv"><span>Taxe de séjour</span><b>' + mad(r.oct_city_tax) + "</b></div>";
    if (r.oct_paid != null) h += '<div class="kv"><span>Déjà payé (Octorate)</span><b>' + mad(r.oct_paid) + "</b></div>";
    if (r.oct_commission && LM.isManager()) h += '<div class="kv"><span>Commission ' + esc(r.channel || "plateforme") + "</span><b>" + mad(r.oct_commission) + "</b></div>";
    // Extras
    h += '<h3 style="margin-top:16px">Extras</h3>';
    if (!ox.length && !mx.length) h += '<p class="small muted">Aucun extra pour l\'instant.</p>';
    else h += '<table class="ct"><thead><tr><th>Extra</th><th class="num">Qté</th><th class="num">Montant</th><th>Source</th><th></th></tr></thead><tbody>' +
      ox.map(function (x) { return "<tr><td>" + esc(x.name) + (x.day ? '<div class="small muted">' + LM.fmtDay(x.day) + "</div>" : "") + '</td><td class="num">' + esc(x.qty) + '</td><td class="num">' + mad(x.price) + '</td><td><span class="pill">Octorate</span></td><td></td></tr>'; }).join("") +
      mx.map(function (x) { return "<tr><td>" + esc(x.label) + '<div class="small muted">' + LM.fmtDay(x.day) + " · " + esc(x.category) + (x.note ? " · " + esc(x.note) : "") + '</div></td><td class="num">' + esc(x.qty) + '</td><td class="num">' + mad(x.qty * x.unit_price) + '</td><td><span class="pill ok">Ajouté au PMS</span></td><td>' +
        (LM.isManager() || x.created_by === LM.me.id ? '<button class="btn sm" data-del-extra="' + x.id + '" title="Supprimer">✕</button>' : "") + "</td></tr>"; }).join("") + "</tbody></table>";
    h += '<button class="btn" data-add-extra>+ Ajouter un extra absent d\'Octorate</button>';
    // Factures et reçus
    h += '<h3 style="margin-top:18px">Factures et reçus Octorate</h3>';
    if (!d.invoices.length) h += '<p class="small muted">' + (Object.keys(r.oct_rooms || {}).length ? "Aucun document émis dans Octorate pour cette réservation (ou pas encore lu : les factures sont relues chaque nuit)." : "Réservation hors Octorate : pas de facture Octorate.") + "</p>";
    d.invoices.forEach(function (inv) {
      var items = inv.items || [];
      h += '<div class="card rs-inv"><div class="row between"><b>' + esc(TYPE[inv.type] || inv.type) + (inv.number ? " n° " + esc(inv.number) : "") + " · " + LM.fmtDay(inv.day) + "</b>" +
        '<button class="btn sm" data-pdf="' + inv.id + '">PDF</button></div>' +
        (items.length ? '<table class="ct"><tbody>' + items.map(function (it) {
          var tag = it.isExtra ? ' <span class="pill">extra</span>' : it.isCityTax ? ' <span class="pill">taxe de séjour</span>' : it.isPortalCommission ? ' <span class="pill">commission</span>' : "";
          return "<tr" + (it.isExtra ? ' class="rs-extra"' : "") + "><td>" + esc(it.description || "") + tag + '</td><td class="num">' + (it.quantity > 1 ? esc(it.quantity) + " × " : "") + mad(it.grossPrice) + "</td></tr>";
        }).join("") + "</tbody></table>" : "") +
        '<div class="kv"><span>Total HT</span><b>' + (inv.total_net != null ? mad(inv.total_net) : "—") + '</b></div><div class="kv"><span>Total TTC</span><b>' + mad(inv.total) + "</b></div></div>";
    });
    var p = LM.openPanel(h);
    p.querySelector("[data-add-extra]").addEventListener("click", function () { LM.extraForm(r.ref, function () { LM.openRes(r.ref); }); });
    p.querySelectorAll("[data-del-extra]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("Supprimer cet extra ajouté au PMS ?")) return;
        sb.from("manual_extras").delete().eq("id", b.getAttribute("data-del-extra")).then(function (x) { if (x.error) return LM.fail(x.error); LM.toast("Extra supprimé"); LM.openRes(r.ref); if (LM.reloadCompta) LM.reloadCompta(); });
      });
    });
    p.querySelectorAll("[data-pdf]").forEach(function (b) { b.addEventListener("click", function () { LM.invoicePdf(Number(b.getAttribute("data-pdf")), b); }); });
  }

  /* PDF d'une facture ou d'un reçu, téléchargé d'Octorate par le serveur. */
  LM.invoicePdf = function (id, btn) {
    var w = window.open("", "_blank"); if (btn) { btn.disabled = true; btn.textContent = "…"; }
    sb.auth.getSession().then(function (s) {
      return fetch(LM.FN + "/octorate?action=invoicepdf", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + (s.data.session && s.data.session.access_token), apikey: (window.CONFIG || {}).SUPABASE_ANON_KEY }, body: JSON.stringify({ id: id }) });
    }).then(function (r) {
      if (!r.ok) return r.json().then(function (j) { throw new Error(j.message || "PDF indisponible"); });
      return r.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(blob); if (w) w.location = url; else location.href = url;
    }).catch(function (e) { if (w) w.close(); LM.fail(e); }).then(function () { if (btn) { btn.disabled = false; btn.textContent = "PDF"; } });
  };

  /* Ajouter un extra qu'Octorate n'a pas. Refusé s'il y est déjà (même nom), pour ne jamais le compter deux fois. */
  LM.extraForm = function (ref, done) {
    load(ref).then(function (d) {
      var r = d.res, ox = r.oct_extras || [];
      var day0 = LM.today() >= r.arrival && LM.today() < r.departure ? LM.today() : LM.addDays(r.departure, -1);
      var p = LM.openPanel("<h2>Ajouter un extra</h2><p class='small muted'>" + esc(name(r)) + " · " + LM.fmtDay(r.arrival) + " → " + LM.fmtDay(r.departure) + "</p>" +
        (ox.length ? "<div class='note small'>Déjà dans Octorate : " + ox.map(function (x) { return esc(x.name) + " (" + mad(x.price) + ")"; }).join(", ") + ". Inutile de les ajouter ici.</div>" : "<p class='small muted'>Octorate n'a aucun extra sur cette réservation.</p>") +
        '<form id="exF" class="order"><label class="f"><span>Extra</span><input name="label" required placeholder="Dîner, hammam, transfert, eau…" list="exList"></label><datalist id="exList"><option>Repas complet</option><option>Hammam</option><option>Massage</option><option>Transfert aéroport</option><option>Eau plate</option><option>Thé</option><option>Excursion</option></datalist>' +
        '<label class="f"><span>Catégorie</span><select name="category">' + CATS.map(function (c) { return "<option>" + c + "</option>"; }).join("") + "</select></label>" +
        '<div class="row"><label class="f"><span>Quantité</span><input type="number" name="qty" min="1" step="1" value="1" inputmode="numeric"></label><label class="f"><span>Prix unitaire (MAD TTC)</span><input type="number" name="price" min="0" step="0.01" required inputmode="decimal"></label></div>' +
        '<label class="f"><span>Date du service</span><input type="date" name="day" required value="' + esc(day0) + '" min="' + esc(r.arrival) + '" max="' + esc(r.departure) + '"></label>' +
        '<label class="f"><span>Note</span><input name="note" placeholder="Facultatif"></label><p class="small" id="exWarn" style="color:var(--no)"></p><button class="btn solid" type="submit">Ajouter</button></form>');
      var f = p.querySelector("#exF"), warn = p.querySelector("#exWarn");
      f.label.addEventListener("input", function () {
        var v = norm(f.label.value);
        f.category.value = /repas|diner|dejeuner|petit dej|menu|plat|tajine|couscous|brunch/.test(v) ? "Restauration" : /\b(eau|the|cafe|jus|soda|vin|biere|boisson|cocktail)\b/.test(v) ? "Boissons" : /transfert|taxi|navette|aeroport|chauffeur/.test(v) ? "Transferts" : /hammam|massage|spa|soin|gommage|rituel/.test(v) ? "Spa et hammam" : /excursion|guide|visite|tour|desert|agafay|ourika|essaouira|quad/.test(v) ? "Excursions" : f.category.value;
        warn.textContent = "";
      });
      f.addEventListener("submit", function (e) {
        e.preventDefault(); var v = norm(f.label.value);
        var dupO = ox.find(function (x) { var n = norm(x.name); return n && (n === v || n.indexOf(v) >= 0 || v.indexOf(n) >= 0); });
        if (dupO) { warn.textContent = "Déjà dans Octorate : « " + dupO.name + " » (" + mad(dupO.price) + "). Il est déjà compté, ne l'ajoutez pas ici."; return; }
        var dupM = d.manual.find(function (x) { return norm(x.label) === v && x.day === f.day.value; });
        if (dupM) { warn.textContent = "Cet extra a déjà été ajouté pour ce jour. Supprimez-le d'abord pour changer la quantité."; return; }
        var b = f.querySelector("[type=submit]"); b.disabled = true;
        sb.from("manual_extras").insert({ res_ref: r.ref, day: f.day.value, label: f.label.value.trim(), category: f.category.value, qty: Number(f.qty.value) || 1, unit_price: Number(f.price.value) || 0, note: f.note.value.trim() || null, created_by: LM.me.id })
          .then(function (x) { if (x.error) { b.disabled = false; return LM.fail(x.error); } LM.toast("Extra ajouté"); if (LM.reloadCompta) LM.reloadCompta(); if (done) done(); else LM.closePanel(); });
      });
    }).catch(LM.fail);
  };

  /* Un clic sur une réservation (élément portant data-res) ouvre sa fiche, partout dans l'appli. */
  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("[data-res]");
    if (!el || e.target.closest("button, a, input, select") || !LM.isOffice()) return;
    LM.openRes(el.getAttribute("data-res"));
  });
})();
