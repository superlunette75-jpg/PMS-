/* Réglages > Agences (gérants) : codes de l'espace agences du site web (kasbah-la-moun/site/agences).
   Le serveur fabrique chaque code, n'en garde que l'empreinte et le montre une seule fois ici : le gérant le copie
   et l'envoie à l'agence. Un code perdu se remplace par « Nouveau code » (l'ancien cesse aussitôt de marcher).
   Fonctions : agency_create, agency_new_code, agency_update (migration 0006). */
(function () {
  "use strict";
  var LM = window.LM; if (!LM || !LM.sb) return;
  var sb = LM.sb, esc = LM.esc;

  function siteUrl() { return (LM.cache.settings.site_url || "").replace(/\/+$/, ""); }
  function agencyLink() { var u = siteUrl(); return u ? u + "/agences/" : ""; }
  function pct(d) { return Math.round(Number(d) * 100); }
  function when(t) { return t ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: LM.TZ }).format(new Date(t)) : "jamais"; }

  /* the code, shown once, with a ready-to-send message */
  function showCode(name, code, discount) {
    var link = agencyLink();
    var msg = [
      "Hello,", "",
      "Here is your access to the Kasbah La Moun agency rates" + (discount != null ? " (public rate less " + pct(discount) + "%)" : "") + ".",
      link ? "Page: " + link : "Page: the « Travel agencies » link at the bottom of our website.",
      "Agency code: " + code, "",
      "You will see the rate of each suite night by night and can send us a booking request from there.",
      "Please keep this code within your team.", "", "Kasbah La Moun"
    ].join("\n");
    LM.openPanel("<h2>Code de " + esc(name) + "</h2>" +
      "<p class='small muted'>Ce code ne s'affichera plus : copiez-le maintenant. S'il se perd, faites « Nouveau code ».</p>" +
      "<p style='font:500 26px/1.2 ui-monospace,Menlo,monospace;letter-spacing:.06em;margin:14px 0'>" + esc(code) + "</p>" +
      '<div class="row" style="margin-bottom:14px"><button class="btn solid" id="agCopyCode">Copier le code</button><button class="btn" id="agCopyMsg">Copier le message pour l\'agence</button></div>' +
      "<pre class='small' style='white-space:pre-wrap;background:#fff;border:1px solid var(--line);padding:10px;border-radius:var(--radius)'>" + esc(msg) + "</pre>");
    function copy(text, ok) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { LM.toast(ok); }, function () { LM.toast("Sélectionnez le texte et copiez-le"); }); }
    document.getElementById("agCopyCode").addEventListener("click", function () { copy(code, "Code copié"); });
    document.getElementById("agCopyMsg").addEventListener("click", function () { copy(msg, "Message copié"); });
  }

  LM.agenciesCard = function (el) {
    if (!el) return;
    el.innerHTML = "<h2>Agences · codes d'accès</h2>" +
      "<p class='small muted'>Chaque agence a son propre code pour voir ses prix sur le site (prix PriceLabs moins sa remise). Désactiver une agence coupe son accès sans toucher aux autres.</p>" +
      '<form id="agNew" class="inline" style="margin:12px 0"><label class="f"><span>Nom de l\'agence</span><input name="name" required placeholder="Ex. Atlas Voyages"></label>' +
      '<label class="f"><span>Remise %</span><input name="pct" type="number" min="0" max="80" step="1" value="20" inputmode="numeric" style="max-width:90px"></label>' +
      '<button class="btn solid" type="submit">Créer le code</button></form>' +
      '<div id="agList"><p class="muted small">Chargement…</p></div>' +
      '<form id="agSite" class="inline" style="margin-top:14px"><label class="f"><span>Adresse du site web (pour le message envoyé aux agences)</span><input name="site_url" value="' + esc(LM.cache.settings.site_url || "") + '" placeholder="https://…netlify.app" inputmode="url"></label><button class="btn" type="submit">Enregistrer</button></form>';

    document.getElementById("agNew").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, name = f.name.value.trim(), p = Number(f.pct.value);
      if (!name) return LM.toast("Écrivez le nom de l'agence");
      if (!(p >= 0 && p <= 80)) return LM.toast("Remise entre 0 et 80 %");
      f.querySelector("button").disabled = true;
      sb.rpc("agency_create", { p_name: name, p_discount: p / 100 }).then(function (r) {
        f.querySelector("button").disabled = false;
        if (r.error) return LM.fail(r.error);
        var row = (r.data || [])[0]; if (!row) return LM.toast("Code non créé");
        f.reset(); f.pct.value = 20; load(); showCode(name, row.code, p / 100);
      });
    });
    document.getElementById("agSite").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = e.target.site_url.value.trim();
      sb.from("settings").upsert({ key: "site_url", value: v }).then(function (r) { if (r.error) return LM.fail(r.error); LM.cache.settings.site_url = v; LM.toast("Adresse enregistrée"); });
    });
    load();
  };

  function load() {
    var box = document.getElementById("agList"); if (!box) return;
    sb.from("agencies").select("id, name, discount, active, created_at, last_used_at").order("name").then(function (r) {
      if (r.error) { box.innerHTML = "<div class='note'>" + esc(r.error.message) + "</div>"; return; }
      var list = r.data || [];
      if (!list.length) { box.innerHTML = "<div class='note'>Aucune agence pour l'instant. Créez la première ci-dessus : le code s'affiche une fois, à copier et envoyer à l'agence.</div>"; return; }
      box.innerHTML = '<div class="scroll-x"><table class="stack"><thead><tr><th>Agence</th><th>Remise</th><th>Accès</th><th>Dernière visite</th><th></th></tr></thead><tbody>' +
        list.map(function (a) {
          return '<tr data-ag="' + a.id + '"><td data-label="Agence"><input name="name" value="' + esc(a.name) + '"></td>' +
            '<td data-label="Remise" style="white-space:nowrap"><input name="pct" type="number" min="0" max="80" step="1" value="' + pct(a.discount) + '" inputmode="numeric" style="max-width:70px;display:inline-block"> %</td>' +
            '<td data-label="Accès"><label class="small"><input type="checkbox" name="active"' + (a.active ? " checked" : "") + "> " + (a.active ? "actif" : "coupé") + "</label></td>" +
            '<td data-label="Dernière visite" class="small muted">' + when(a.last_used_at) + "</td>" +
            '<td><div class="row"><button class="btn sm" data-ag-save>Enregistrer</button><button class="btn sm" data-ag-code>Nouveau code</button></div></td></tr>';
        }).join("") + "</tbody></table></div>";
      box.querySelectorAll("[data-ag-save]").forEach(function (b) {
        b.addEventListener("click", function () {
          var tr = b.closest("tr"), p = Number(tr.querySelector("[name=pct]").value);
          if (!(p >= 0 && p <= 80)) return LM.toast("Remise entre 0 et 80 %");
          sb.rpc("agency_update", { p_id: tr.getAttribute("data-ag"), p_name: tr.querySelector("[name=name]").value, p_discount: p / 100, p_active: tr.querySelector("[name=active]").checked })
            .then(function (x) { if (x.error) return LM.fail(x.error); LM.toast("Agence enregistrée"); load(); });
        });
      });
      box.querySelectorAll("[data-ag-code]").forEach(function (b) {
        b.addEventListener("click", function () {
          var tr = b.closest("tr"), name = tr.querySelector("[name=name]").value;
          if (!confirm("Remplacer le code de " + name + " ? L'ancien code ne marchera plus.")) return;
          sb.rpc("agency_new_code", { p_id: tr.getAttribute("data-ag") }).then(function (x) {
            if (x.error) return LM.fail(x.error);
            load(); showCode(name, x.data, Number(tr.querySelector("[name=pct]").value) / 100);
          });
        });
      });
    });
  }
})();
