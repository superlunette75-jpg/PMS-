/* Kasbah La Moun, appli équipe : « Comptabilité » (gérants).
   Revenus du mois (Little Hotel avant la bascule, Octorate ensuite, voir compta_month en base), prestations,
   dépenses avec justificatifs, et la fiche mensuelle en PDF à envoyer au comptable. */
(function () {
  "use strict";
  var LM = window.LM; if (!LM || !LM.sb) return;
  var sb = LM.sb, esc = LM.esc, app = LM.app;

  var CATS = ["Salaires et charges sociales", "Courses et alimentation", "Linge, entretien et produits", "Eau, électricité, gaz", "Internet et téléphone", "Réparations et maintenance",
    "Commissions plateformes (Booking, Expedia…)", "Logiciels et abonnements", "Taxes et impôts", "Loyer et assurances", "Transport et carburant", "Marketing et publicité", "Fournitures et petit matériel", "Frais bancaires", "Autres"];
  var PAY = ["Espèces", "Carte", "Virement", "Chèque", "Prélèvement"];
  var DOC = { INVOICE: "Facture", GENERICRECEIPT: "Reçu", RECEIPT: "Reçu", CREDITNOTE: "Avoir" };
  var state = { month: null, data: null };

  var FMT = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function mad(n) { return FMT.format(Number(n) || 0) + " MAD"; }
  function monthLabel(m) { var s = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(m + "-15T12:00:00Z")); return s.charAt(0).toUpperCase() + s.slice(1); }
  function shiftMonth(m, k) { var d = new Date(m + "-15T12:00:00Z"); d.setUTCMonth(d.getUTCMonth() + k); return d.toISOString().slice(0, 7); }
  function sum(list, k) { return list.reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); }
  function totals(d) {
    // Extras : Octorate (seule source) + ceux ajoutés au PMS. Dépenses : saisies + commissions des plateformes (Octorate).
    var extras = sum(d.extras || [], "amount"), other = sum(d.expenses, "amount"), comm = Number(d.commissions) || 0, rev = Number(d.revenue) || 0;
    return { rooms: rev, extras: extras, revenue: rev + extras, other: other, commissions: comm, expenses: other + comm, result: rev + extras - other - comm, cityTax: Number(d.city_tax) || 0,
      occ: d.days ? d.nights / (d.rooms_total * d.days) : 0, adr: d.nights ? rev / d.nights : 0 };
  }
  function byCat(exp) { var m = {}; exp.forEach(function (e) { m[e.category] = (m[e.category] || 0) + Number(e.amount); }); return Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).map(function (k) { return { k: k, amount: m[k] }; }); }
  function table(head, rows, foot) {
    return '<table class="ct"><thead><tr>' + head.map(function (h, i) { return "<th" + (i && /^(Nuits|Montant|Nb|Part|HT|TTC)$|^(Nuits|Montant)/.test(h) ? ' class="num"' : "") + ">" + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr" + (r._res ? ' data-res="' + esc(r._res) + '" class="ct-link"' : "") + ">" + r.map(function (c, i) { return "<td" + (i && typeof c === "object" && c && c.num ? ' class="num"' : "") + ">" + (c && typeof c === "object" ? c.h : esc(c)) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody>" +
      (foot ? "<tfoot><tr>" + foot.map(function (c, i) { return "<td" + (i && c && c.num ? ' class="num"' : "") + ">" + (c && typeof c === "object" ? c.h : esc(c || "")) + "</td>"; }).join("") + "</tr></tfoot>" : "") + "</table>";
  }
  function N(v) { return { h: esc(v), num: true }; }
  function M(v) { return { h: esc(mad(v)), num: true }; }
  function share(part, all) { return { h: all ? Math.round(part / all * 100) + " %" : "—", num: true }; }

  /* ---------- Écran ---------- */
  function draw() {
    var m = state.month;
    return sb.rpc("compta_month", { p_month: m + "-01" }).then(function (r) {
      if (r.error) throw r.error;
      var d = state.data = r.data, t = totals(d), s = LM.cache.settings;
      var right = '<div class="row"><button class="btn sm" data-mo="-1" aria-label="Mois précédent">‹</button><input type="month" id="ctMonth" value="' + m + '"><button class="btn sm" data-mo="1" aria-label="Mois suivant">›</button></div>';
      var h = LM.head("Comptabilité", esc(monthLabel(m)) + " · revenus, dépenses et fiche pour le comptable", right);
      h += '<div class="kpis ct-kpis">' + [["Revenus", t.revenue, "hébergement " + mad(t.rooms) + (t.extras ? " · extras " + mad(t.extras) : "")], ["Dépenses", t.expenses, (t.commissions ? "commissions " + mad(t.commissions) + " · " : "") + d.expenses.length + " saisie(s)"], ["Résultat", t.result, t.revenue ? Math.round(t.result / t.revenue * 100) + " % des revenus" : ""]].map(function (k, i) {
        return '<div class="kpi' + (i === 2 ? " hero" : "") + '"><div class="l">' + k[0] + '</div><div class="v">' + esc(mad(k[1])) + '</div><div class="s">' + esc(k[2]) + "</div></div>";
      }).join("") + "</div>";
      h += '<div class="card ct-send"><div><h2>Fiche du mois pour le comptable</h2><p class="small muted" style="margin:0">PDF avec le résumé, les revenus, les dépenses et le détail des réservations' + (s.accountant_email ? " · comptable : " + esc(s.accountant_email) : "") + ".</p></div>" +
        '<div class="row"><button class="btn solid" data-pdf>Télécharger le PDF</button><button class="btn" data-send>Envoyer au comptable</button><button class="btn" data-csv>Dépenses (Excel)</button></div></div>';

      // Revenus
      h += '<div class="card"><h2>Revenus de l\'hébergement</h2><p class="small muted">' + d.nights + " nuit(s) vendue(s) · occupation " + Math.round(t.occ * 100) + " % (" + d.rooms_total + " suites × " + d.days + " jours) · prix moyen " + esc(mad(t.adr)) + " la nuit</p>" +
        '<div class="ct-grid"><div><h3>Par source</h3>' + table(["Source", "Nuits", "Montant", "Part"], d.by_source.map(function (x) { return [x.k, N(x.nights), M(x.amount), share(x.amount, t.rooms)]; }), ["Total", N(d.nights), M(t.rooms), ""]) +
        "<h3>Par canal</h3>" + table(["Canal", "Nuits", "Montant", "Part"], d.by_channel.map(function (x) { return [x.k, N(x.nights), M(x.amount), share(x.amount, t.rooms)]; })) + "</div>" +
        "<div><h3>Par suite</h3>" + table(["Suite", "Nuits", "Montant"], d.by_room.map(function (x) { return [x.k, N(x.nights), M(x.amount)]; })) + "</div></div>" +
        '<details><summary class="small">Voir les ' + d.by_ref.length + " réservation(s) du mois · touchez-en une pour ses extras et factures</summary>" + refsTable(d) + "</details>" +
        (t.cityTax ? '<p class="small">Taxe de séjour collectée : <b>' + esc(mad(t.cityTax)) + "</b> (reversée, hors revenus).</p>" : "") +
        '<p class="tiny muted">Montants bruts en MAD, avant commissions des plateformes. Nuits avant le ' + LM.fmtDay(d.cutover) + " : Little Hotel ; à partir de cette date : Octorate. Une réservation à cheval sur deux mois est répartie nuit par nuit.</p></div>";
      h += extrasCard(d, t) + invoicesCard(d);

      // Dépenses
      h += '<div class="card"><div class="row between"><h2>Dépenses</h2><div class="row"><button class="btn solid" data-add>+ Ajouter une dépense</button><button class="btn" data-recur>Reprendre les dépenses fixes</button></div></div>';
      if (t.commissions) h += "<h3>Commissions des plateformes <span class='pill'>automatique · Octorate</span></h3>" + table(["Plateforme", "Montant"], (d.commissions_by_channel || []).map(function (x) { return [x.k, M(x.amount)]; }), ["Total", M(t.commissions)]) +
        "<p class='tiny muted'>Lues sur chaque réservation Octorate, réparties sur les nuits du mois. Ne saisissez plus la facture de commission de Booking ou d'Expedia en dépense : elle serait comptée deux fois.</p><h3>Dépenses saisies</h3>";
      if (d.expenses.length) {
        h += '<div class="ct-grid"><div>' + table(["Catégorie", "Montant", "Part"], byCat(d.expenses).map(function (x) { return [x.k, M(x.amount), share(x.amount, t.expenses)]; }), ["Total", M(t.expenses), ""]) + "</div><div></div></div>";
        h += '<table class="ct stack ct-exp"><thead><tr><th>Date</th><th>Libellé</th><th>Catégorie</th><th>Paiement</th><th class="num">Montant</th><th></th></tr></thead><tbody>' + d.expenses.map(function (e) {
          return '<tr data-exp="' + e.id + '"><td data-label="Date">' + LM.dm(e.day) + '</td><td data-label="Libellé"><b>' + esc(e.label) + "</b>" + (e.supplier ? '<div class="small muted">' + esc(e.supplier) + "</div>" : "") + (e.recurring ? ' <span class="pill">fixe</span>' : "") + '</td><td data-label="Catégorie">' + esc(e.category) + '</td><td data-label="Paiement">' + esc(e.payment || "") + '</td><td data-label="Montant" class="num">' + esc(mad(e.amount)) + "</td><td>" + (e.receipt ? '<button class="btn sm" data-receipt="' + esc(e.receipt) + '">📎 Justificatif</button>' : '<span class="small muted">sans justificatif</span>') + "</td></tr>";
        }).join("") + "</tbody></table><p class='tiny muted'>Touchez une dépense pour la modifier ou la supprimer.</p>";
      } else h += '<p class="muted">Aucune dépense saisie pour ' + esc(monthLabel(m).toLowerCase()) + ".</p>";
      h += "</div>";

      // Réglages
      h += '<div class="card"><h2>Comptable et imports</h2><form id="ctSet" class="inline"><label class="f"><span>Nom du comptable</span><input name="accountant_name" value="' + esc(s.accountant_name || "") + '"></label><label class="f"><span>E-mail du comptable</span><input type="email" name="accountant_email" value="' + esc(s.accountant_email || "") + '"></label><button class="btn" type="submit">Enregistrer</button></form>' +
        '<p class="small muted">Revenus de Little Hotel : importez l\'export <b>Revenus</b> détaillé par nuit (fichier « revenue_breakdown »). <button class="btn sm" data-imp>Importer un fichier Little Hotel</button></p></div>';
      app.innerHTML = h;
    }).catch(LM.fail);
  }
  function refsTable(d) {
    return table(["Réservation", "Client", "Canal", "Source", "Nuits", "Montant"], d.by_ref.map(function (x) { var row = [x.ref, x.guest || "", x.channel || "", x.src, N(x.nights + " (" + LM.dm(x.first) + "→" + LM.dm(LM.addDays(x.last, 1)) + ")"), M(x.amount)]; row._res = x.ref; return row; }), ["Total", "", "", "", N(d.nights), M(d.revenue)]);
  }
  /* Extras du mois : Octorate (seule source) et ceux ajoutés au PMS. */
  function extrasRows(d) { return (d.extras || []).map(function (x) { var row = [LM.fmtDay(x.day), x.guest || x.ref, x.label + (Number(x.qty) > 1 ? " × " + x.qty : ""), x.category, { h: x.src === "PMS" ? '<span class="pill ok">PMS</span>' : '<span class="pill">Octorate</span>' }, M(x.amount)]; row._res = x.ref; return row; }); }
  function extrasCard(d, t) {
    var h = '<div class="card"><div class="row between"><h2>Extras</h2><button class="btn" data-add-extra>+ Ajouter un extra absent d\'Octorate</button></div>' +
      "<p class='small muted'>Les extras viennent d'Octorate (repas, transferts, boissons, hammam… ajoutés sur la réservation). Les demandes du guide ne comptent plus ici. Un extra oublié dans Octorate s'ajoute sur sa réservation.</p>";
    if (!(d.extras || []).length) return h + "<p class='muted'>Aucun extra ce mois-ci.</p></div>";
    return h + '<div class="ct-grid"><div>' + table(["Catégorie", "Nb", "Montant"], (d.extras_by_cat || []).map(function (x) { return [x.k, N(x.n), M(x.amount)]; }), ["Total", "", M(t.extras)]) + "</div><div></div></div>" +
      "<details><summary class='small'>Voir les " + d.extras.length + " extra(s)</summary>" + table(["Date", "Client", "Extra", "Catégorie", "Source", "Montant"], extrasRows(d), ["Total", "", "", "", "", M(t.extras)]) + "</details></div>";
  }
  function invoicesCard(d) {
    var list = d.invoices || [], tot = sum(list, "total"), net = list.reduce(function (a, x) { return a + (Number(x.total_net) || 0); }, 0);
    var h = '<div class="card"><div class="row between"><h2>Factures et reçus Octorate</h2><button class="btn" data-sync-inv>Relire les factures</button></div>' +
      "<p class='small muted'>Documents émis dans Octorate ce mois-ci, relus chaque nuit" + (d.invoices_synced ? " (dernière lecture : " + LM.fmt(d.invoices_synced) + ")" : "") + ".</p>";
    if (!list.length) return h + "<p class='muted'>Aucun document ce mois-ci.</p></div>";
    return h + table(["Document", "Date", "Réservation", "HT", "TTC", ""], list.map(function (x) { return [(DOC[x.type] || x.type) + (x.number ? " n° " + x.number : ""), LM.fmtDay(x.day), (x.refers || []).join(", "), x.total_net != null ? M(x.total_net) : "", M(x.total), { h: '<button class="btn sm" data-inv-pdf="' + x.id + '">PDF</button>' }]; }), ["Total", "", "", M(net), M(tot), ""]) + "</div>";
  }
  function addExtraPick() {
    var list = (state.data.by_ref || []);
    if (!list.length) return LM.toast("Aucune réservation ce mois-ci");
    var p = LM.openPanel("<h2>Ajouter un extra</h2><p class='small muted'>Choisissez la réservation : l'extra y sera rattaché, et refusé s'il est déjà dans Octorate.</p><div class='menu'>" +
      list.map(function (x) { return '<button type="button" data-pick="' + esc(x.ref) + '"><span><b>' + esc(x.guest || x.ref) + "</b><span class='sub'>" + LM.dm(x.first) + " → " + LM.dm(LM.addDays(x.last, 1)) + " · " + esc(x.channel || "") + "</span></span></button>"; }).join("") + "</div>");
    p.querySelectorAll("[data-pick]").forEach(function (b) { b.addEventListener("click", function () { LM.extraForm(b.getAttribute("data-pick"), function () { LM.closePanel(); draw(); }); }); });
  }

  /* ---------- Dépense : formulaire ---------- */
  function expenseForm(e) {
    e = e || { day: state.month === LM.today().slice(0, 7) ? LM.today() : state.month + "-01", payment: "Espèces" };
    var p = LM.openPanel("<h2>" + (e.id ? "Modifier la dépense" : "Nouvelle dépense") + '</h2><form id="ctExp" class="order">' +
      '<div class="row"><label class="f"><span>Date</span><input type="date" name="day" required value="' + esc(e.day) + '"></label><label class="f"><span>Montant (MAD, TTC)</span><input type="number" name="amount" required min="0" step="0.01" inputmode="decimal" value="' + esc(e.amount == null ? "" : e.amount) + '"></label></div>' +
      '<label class="f"><span>Libellé</span><input name="label" required placeholder="Courses du marché, facture Maroc Telecom…" value="' + esc(e.label || "") + '"></label>' +
      '<label class="f"><span>Catégorie</span><select name="category" required>' + CATS.map(function (c) { return "<option" + (c === e.category ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select></label>" +
      '<p class="small" data-comm-warn hidden style="color:var(--warn)">Les commissions Booking, Expedia… sont déjà comptées automatiquement depuis Octorate. N\'ajoutez ici qu\'une commission qui n\'y figure pas.</p>' +
      '<div class="row"><label class="f"><span>Fournisseur</span><input name="supplier" value="' + esc(e.supplier || "") + '"></label><label class="f"><span>Paiement</span><select name="payment">' + PAY.map(function (c) { return "<option" + (c === e.payment ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select></label></div>" +
      '<label class="f"><span>Justificatif (photo ou PDF)' + (e.receipt ? " · déjà joint, en choisir un autre pour le remplacer" : "") + '</span><input type="file" name="file" accept="image/*,application/pdf"></label>' +
      '<label class="f"><span>Note</span><input name="note" value="' + esc(e.note || "") + '"></label>' +
      '<label class="ct-check"><input type="checkbox" name="recurring"' + (e.recurring ? " checked" : "") + "> Dépense fixe, à reprendre chaque mois (salaire, loyer, abonnement…)</label>" +
      '<button class="btn solid" type="submit">Enregistrer</button>' + (e.id ? '<button class="btn no" type="button" data-del>Supprimer</button>' : "") + "</form>");
    var f = p.querySelector("#ctExp"), cw = p.querySelector("[data-comm-warn]");
    function commWarn() { cw.hidden = !/^Commissions/.test(f.category.value); } f.category.addEventListener("change", commWarn); commWarn();
    f.addEventListener("submit", function (ev) {
      ev.preventDefault(); var b = f.querySelector("[type=submit]"); b.disabled = true; b.textContent = "Enregistrement…";
      var row = { day: f.day.value, amount: Number(f.amount.value), label: f.label.value.trim(), category: f.category.value, supplier: f.supplier.value.trim() || null, payment: f.payment.value, note: f.note.value.trim() || null, recurring: f.recurring.checked };
      var file = f.file.files && f.file.files[0];
      (file ? upload(file, row.day) : Promise.resolve(null)).then(function (path) {
        if (path) row.receipt = path;
        if (!e.id) row.created_by = LM.me.id;
        return e.id ? sb.from("expenses").update(row).eq("id", e.id) : sb.from("expenses").insert(row);
      }).then(function (r) { if (r.error) throw r.error; LM.closePanel(); LM.toast("Dépense enregistrée"); draw(); })
        .catch(function (err) { b.disabled = false; b.textContent = "Enregistrer"; LM.fail(err); });
    });
    var del = f.querySelector("[data-del]");
    if (del) del.addEventListener("click", function () {
      if (!confirm("Supprimer définitivement « " + e.label + " » (" + mad(e.amount) + ") ?")) return;
      sb.from("expenses").delete().eq("id", e.id).then(function (r) {
        if (r.error) return LM.fail(r.error);
        if (e.receipt) sb.storage.from("receipts").remove([e.receipt]);
        LM.closePanel(); LM.toast("Dépense supprimée"); draw();
      });
    });
  }
  /* Justificatif : photo réduite (1600 px), PDF tel quel. */
  function upload(file, day) {
    var isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
    return (isPdf ? Promise.resolve(file) : shrink(file)).then(function (blob) {
      var path = day.slice(0, 7) + "/" + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())) + (isPdf ? ".pdf" : ".jpg");
      return sb.storage.from("receipts").upload(path, blob, { contentType: isPdf ? "application/pdf" : "image/jpeg" }).then(function (r) { if (r.error) throw r.error; return path; });
    });
  }
  function shrink(file) {
    return new Promise(function (ok) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { ok(b || file); }, "image/jpeg", 0.85);
      };
      img.onerror = function () { ok(file); };   // format que le navigateur ne lit pas (HEIC…) : envoyé tel quel
      img.src = url;
    });
  }
  /* Dépenses fixes du mois précédent recopiées dans ce mois (sans doublon). */
  function recurring() {
    var prev = shiftMonth(state.month, -1);
    return sb.from("expenses").select("*").eq("recurring", true).gte("day", prev + "-01").lt("day", state.month + "-01").then(function (r) {
      if (r.error) throw r.error;
      var have = state.data.expenses.map(function (e) { return e.label + "|" + e.category; });
      var add = (r.data || []).filter(function (e) { return have.indexOf(e.label + "|" + e.category) < 0; }).map(function (e) {
        var day = state.month + e.day.slice(7); var last = new Date(Date.UTC(+state.month.slice(0, 4), +state.month.slice(5, 7), 0)).toISOString().slice(0, 10);
        return { day: day > last ? last : day, category: e.category, label: e.label, supplier: e.supplier, amount: e.amount, payment: e.payment, recurring: true, note: e.note, created_by: LM.me.id };
      });
      if (!add.length) { LM.toast(r.data && r.data.length ? "Déjà reprises ce mois-ci" : "Aucune dépense fixe en " + monthLabel(prev).toLowerCase()); return; }
      return sb.from("expenses").insert(add).then(function (x) { if (x.error) throw x.error; LM.toast(add.length + " dépense(s) fixe(s) ajoutée(s)"); return draw(); });
    }).catch(LM.fail);
  }

  /* ---------- Fiche PDF ---------- */
  function sheetHtml(d) {
    var t = totals(d), s = LM.cache.settings, now = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: LM.TZ }).format(new Date());
    var h = '<div class="sheet"><header><img src="logo-mark.png" alt=""><div><h1>Riad Kasbah La Moun</h1><p>Fiche mensuelle · <b>' + esc(monthLabel(state.month)) + "</b></p><p class='muted'>Préparée par " + esc(LM.me.name) + " le " + esc(now) + (s.accountant_name ? " · pour " + esc(s.accountant_name) : "") + "</p></div></header>";
    h += "<h2>Résumé</h2>" + table(["", "Montant"], [["Revenus de l'hébergement (" + d.nights + " nuits)", M(t.rooms)], ["Extras (repas, transferts, boissons, spa…)", M(t.extras)], [{ h: "<b>Total des revenus</b>" }, { h: "<b>" + esc(mad(t.revenue)) + "</b>", num: true }],
      ["Commissions des plateformes", M(t.commissions)], ["Autres dépenses (" + d.expenses.length + " lignes)", M(t.other)], [{ h: "<b>Total des dépenses</b>" }, { h: "<b>" + esc(mad(t.expenses)) + "</b>", num: true }]], [{ h: "<b>Résultat du mois</b>" }, { h: "<b>" + esc(mad(t.result)) + "</b>", num: true }]);
    if (t.cityTax) h += '<p class="muted">Taxe de séjour collectée pour le compte de la commune : ' + esc(mad(t.cityTax)) + " (hors revenus).</p>";
    h += '<p class="muted">Occupation ' + Math.round(t.occ * 100) + " % · prix moyen " + esc(mad(t.adr)) + " la nuit · " + d.rooms_total + " suites.</p>";
    h += "<h2>Revenus de l'hébergement</h2><h3>Par source</h3>" + table(["Source", "Nuits", "Montant"], d.by_source.map(function (x) { return [x.k, N(x.nights), M(x.amount)]; }), ["Total", N(d.nights), M(t.rooms)]);
    h += "<h3>Par canal de vente</h3>" + table(["Canal", "Nuits", "Montant"], d.by_channel.map(function (x) { return [x.k, N(x.nights), M(x.amount)]; }));
    h += "<h3>Par suite</h3>" + table(["Suite", "Nuits", "Montant"], d.by_room.map(function (x) { return [x.k, N(x.nights), M(x.amount)]; }));
    if ((d.extras || []).length) h += "<h2>Extras</h2><h3>Par catégorie</h3>" + table(["Catégorie", "Nb", "Montant"], (d.extras_by_cat || []).map(function (x) { return [x.k, N(x.n), M(x.amount)]; }), ["Total", "", M(t.extras)]) +
      "<h3>Détail</h3>" + table(["Date", "Client", "Extra", "Catégorie", "Source", "Montant"], extrasRows(d).map(function (r) { r[4] = r[4].h.indexOf("PMS") >= 0 ? "PMS" : "Octorate"; return r; }), ["Total", "", "", "", "", M(t.extras)]);
    h += "<h2>Dépenses</h2>" + (t.commissions ? "<h3>Commissions des plateformes (Octorate)</h3>" + table(["Plateforme", "Montant"], (d.commissions_by_channel || []).map(function (x) { return [x.k, M(x.amount)]; }), ["Total", M(t.commissions)]) : "") + (d.expenses.length ? "<h3>Par catégorie</h3>" + table(["Catégorie", "Montant"], byCat(d.expenses).map(function (x) { return [x.k, M(x.amount)]; }), ["Total", M(t.other)]) +
      "<h3>Détail</h3>" + table(["Date", "Libellé", "Fournisseur", "Catégorie", "Paiement", "Justif.", "Montant"], d.expenses.map(function (e) { return [LM.fmtDay(e.day), e.label + (e.note ? " (" + e.note + ")" : ""), e.supplier || "", e.category, e.payment || "", e.receipt ? "oui" : "non", M(e.amount)]; }), ["Total", "", "", "", "", "", M(t.other)]) : "<p class='muted'>Aucune autre dépense saisie.</p>");
    h += '<h2 class="pb">Annexe · réservations du mois</h2>' + refsTable(d);
    if ((d.invoices || []).length) h += "<h2>Annexe · factures et reçus émis (Octorate)</h2>" + table(["Document", "Date", "Réservation", "HT", "TTC"], d.invoices.map(function (x) { return [(DOC[x.type] || x.type) + (x.number ? " n° " + x.number : ""), LM.fmtDay(x.day), (x.refers || []).join(", "), x.total_net != null ? M(x.total_net) : "", M(x.total)]; }), ["Total", "", "", M(d.invoices.reduce(function (a, x) { return a + (Number(x.total_net) || 0); }, 0)), M(sum(d.invoices, "total"))]);
    h += "<p class='muted small'>Montants en MAD, toutes taxes comprises. Revenus bruts : les commissions des plateformes, lues sur chaque réservation Octorate, figurent dans les dépenses. Les extras viennent d'Octorate, plus ceux ajoutés dans le PMS. Les nuits d'une réservation à cheval sur deux mois sont comptées dans le mois où elles ont lieu. Source : Little Hotel pour les nuits avant le " + esc(LM.fmtDay(d.cutover)) + ", Octorate ensuite.</p></div>";
    return h;
  }
  function lib() {
    if (window.html2pdf) return Promise.resolve(window.html2pdf);
    return new Promise(function (ok, ko) {
      var sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js";
      sc.onload = function () { ok(window.html2pdf); }; sc.onerror = function () { ko(new Error("Le générateur de PDF n'a pas pu se charger. Vérifiez la connexion.")); };
      document.head.appendChild(sc);
    });
  }
  function fileName() { return "Kasbah-La-Moun-compta-" + state.month + ".pdf"; }
  function makePdf() {
    var holder = document.createElement("div"); holder.className = "sheet-holder"; holder.innerHTML = sheetHtml(state.data); document.body.appendChild(holder);
    return lib().then(function (h2p) {
      return h2p().set({ margin: [10, 10, 12, 10], filename: fileName(), image: { type: "jpeg", quality: 0.95 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: "mm", format: "a4", orientation: "portrait" }, pagebreak: { mode: ["css", "legacy"], before: ".pb", avoid: ["tr", "h3"] } })
        .from(holder.firstChild).outputPdf("blob");
    }).then(function (blob) { holder.remove(); return blob; }, function (e) { holder.remove(); throw e; });
  }
  function download(blob) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = fileName(); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  function busy(btn, on, txt) { btn.disabled = on; if (on) { btn.dataset.t = btn.textContent; btn.textContent = txt; } else btn.textContent = btn.dataset.t || btn.textContent; }

  function sendToAccountant(btn) {
    var s = LM.cache.settings, subject = "Kasbah La Moun · fiche comptable " + monthLabel(state.month).toLowerCase();
    busy(btn, true, "Préparation…");
    makePdf().then(function (blob) {
      var file = new File([blob], fileName(), { type: "application/pdf" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: subject, text: "Bonjour" + (s.accountant_name ? " " + s.accountant_name : "") + ", voici la fiche comptable de " + monthLabel(state.month).toLowerCase() + ". Nicolas" }).catch(function () { /* partage annulé */ });
      }
      download(blob);
      var body = "Bonjour" + (s.accountant_name ? " " + s.accountant_name : "") + ",\n\nVous trouverez ci-joint la fiche comptable de " + monthLabel(state.month).toLowerCase() + " du Riad Kasbah La Moun (" + fileName() + ").\n\nBien cordialement,\n" + LM.me.name;
      location.href = "mailto:" + encodeURIComponent(s.accountant_email || "") + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      LM.toast("PDF téléchargé : joignez-le à l'e-mail");
    }).catch(LM.fail).then(function () { busy(btn, false); });
  }
  function csv() {
    var rows = [["Date", "Libellé", "Fournisseur", "Catégorie", "Paiement", "Montant MAD", "Justificatif", "Fixe", "Note"]].concat(state.data.expenses.map(function (e) { return [e.day, e.label, e.supplier || "", e.category, e.payment || "", String(e.amount).replace(".", ","), e.receipt ? "oui" : "non", e.recurring ? "oui" : "non", e.note || ""]; }));
    var text = "﻿" + rows.map(function (r) { return r.map(function (c) { c = String(c); return /[";\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(";"); }).join("\r\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" })); a.download = "Kasbah-La-Moun-depenses-" + state.month + ".csv"; document.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); }, 2000);
  }

  /* ---------- Actions ---------- */
  document.addEventListener("click", function (e) {
    if (LM.current !== "compta") return;
    var b = e.target.closest("button"), tr = e.target.closest("tr[data-exp]");
    if (b && b.hasAttribute("data-mo")) { state.month = shiftMonth(state.month, Number(b.getAttribute("data-mo"))); draw(); }
    else if (b && b.hasAttribute("data-add")) expenseForm();
    else if (b && b.hasAttribute("data-add-extra")) addExtraPick();
    else if (b && b.hasAttribute("data-inv-pdf")) LM.invoicePdf(Number(b.getAttribute("data-inv-pdf")), b);
    else if (b && b.hasAttribute("data-sync-inv")) { busy(b, true, "Lecture…"); LM.api("/octorate?action=invoices", {}).then(function (r) { LM.toast((r.report && r.report.read) + " document(s) lu(s)"); return draw(); }).catch(LM.fail).then(function () { busy(b, false); }); }
    else if (b && b.hasAttribute("data-recur")) recurring();
    else if (b && b.hasAttribute("data-imp")) { if (LM.lhImport) LM.lhImport(); }
    else if (b && b.hasAttribute("data-csv")) csv();
    else if (b && b.hasAttribute("data-receipt")) { var w = window.open("", "_blank"); sb.storage.from("receipts").createSignedUrl(b.getAttribute("data-receipt"), 600).then(function (r) { if (r.error) { if (w) w.close(); return LM.fail(r.error); } if (w) w.location = r.data.signedUrl; else location.href = r.data.signedUrl; }); }
    else if (b && b.hasAttribute("data-pdf")) { busy(b, true, "Préparation du PDF…"); makePdf().then(download).catch(LM.fail).then(function () { busy(b, false); }); }
    else if (b && b.hasAttribute("data-send")) sendToAccountant(b);
    else if (tr && !b && app.contains(tr)) { var x = state.data.expenses.find(function (y) { return y.id === tr.getAttribute("data-exp"); }); if (x) expenseForm(x); }
  });
  document.addEventListener("change", function (e) { if (LM.current === "compta" && e.target.id === "ctMonth" && e.target.value) { state.month = e.target.value; draw(); } });
  document.addEventListener("submit", function (e) {
    if (LM.current !== "compta" || e.target.id !== "ctSet") return;
    e.preventDefault(); var f = e.target;
    var rows = ["accountant_name", "accountant_email"].map(function (k) { return { key: k, value: f[k].value.trim() }; });
    sb.from("settings").upsert(rows).then(function (r) { if (r.error) return LM.fail(r.error); rows.forEach(function (x) { LM.cache.settings[x.key] = x.value; }); LM.toast("Comptable enregistré"); draw(); });
  });

  LM.view("compta", function () {
    // Début de mois : on prépare en général la fiche du mois qui vient de finir.
    if (!state.month) state.month = Number(LM.today().slice(8, 10)) <= 15 ? shiftMonth(LM.today().slice(0, 7), -1) : LM.today().slice(0, 7);
    LM.refresh = null; draw();
  });
  LM.reloadCompta = function () { if (LM.current === "compta") draw(); };
})();
