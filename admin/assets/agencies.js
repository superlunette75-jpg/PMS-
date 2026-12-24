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

  /* ---------- options : lettres écrites par la fonction « agency » (migration 0013) ---------- */
  var TERMS = [["agency_option_hours", "Durée de l'option (heures)", 1, 720, "48"], ["agency_deposit_pct", "Acompte %", 0, 100, "30"], ["agency_city_tax", "Taxe de séjour (MAD, par personne et par nuit)", 0, 500, "30"]];
  function stamp(t) { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: LM.TZ }).format(new Date(t)); }
  function dayFr(d) { return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")); }
  function mailState() {
    var t = LM.cache.settings.agency_mail_seen;
    if (!t) return "<b>Pas encore installé.</b> En attendant, envoyez chaque lettre avec le bouton « Lettre ».";
    return Date.now() - Date.parse(t) < 9e5 ? "<b>Actif.</b> Les lettres partent toutes seules." : "<b>Arrêté depuis le " + esc(stamp(t)) + ".</b> Relancez la fonction installer dans le script.";
  }
  function mailScript(secret) {
    return [
      "/** Kasbah La Moun : envoie les lettres d'option aux agences depuis cette boîte Gmail.",
      " * Choisir la fonction « installer » en haut, puis Exécuter, et autoriser Gmail. Ensuite tout est automatique (chaque minute). */",
      "var CONFIG = {",
      '  ENDPOINT: "' + LM.FN + '/agency",',
      '  SECRET: "' + secret + '",',
      '  COPIE: "contact@kasbahlamoun.com"   // reçoit une copie de chaque lettre et les réponses des agences',
      "};",
      "function appel(action, body) {",
      '  var r = UrlFetchApp.fetch(CONFIG.ENDPOINT + "?action=" + action, { method: "post", contentType: "application/json", muteHttpExceptions: true, headers: { "x-mail-secret": CONFIG.SECRET }, payload: JSON.stringify(body || {}) });',
      '  if (r.getResponseCode() !== 200) throw new Error("Refusé : " + r.getContentText());',
      "  return JSON.parse(r.getContentText());",
      "}",
      "function envoyer() {",
      "  var lock = LockService.getScriptLock(); if (!lock.tryLock(1000)) return;",
      "  try {",
      '    var props = PropertiesService.getScriptProperties(), done = JSON.parse(props.getProperty("done") || "[]");',
      '    appel("outbox").mails.forEach(function (m) {',
      "      if (done.indexOf(m.id) < 0) {",
      '        GmailApp.sendEmail(m.to, m.subject, m.text, { name: "Kasbah La Moun", replyTo: CONFIG.COPIE, bcc: CONFIG.COPIE });',
      '        done.push(m.id); props.setProperty("done", JSON.stringify(done.slice(-200)));',
      "      }",
      '      appel("sent", { ids: [m.id] });',
      "    });",
      "  } finally { lock.releaseLock(); }",
      "}",
      "function installer() {",
      "  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });",
      '  ScriptApp.newTrigger("envoyer").timeBased().everyMinutes(1).create();',
      "  envoyer();",
      "}"
    ].join("\n");
  }
  function loadOptions() {
    var box = document.getElementById("agOpts"); if (!box) return;
    sb.from("agency_options").select("*").order("created_at", { ascending: false }).limit(30).then(function (r) {
      if (r.error) { box.innerHTML = "<div class='note'>" + esc(r.error.message) + "</div>"; return; }
      var list = r.data || [];
      if (!list.length) { box.innerHTML = "<div class='note'>Aucune option pour l'instant.</div>"; return; }
      box.innerHTML = '<div class="scroll-x"><table class="stack"><thead><tr><th>Agence</th><th>Séjour</th><th>Acompte</th><th>État</th><th></th></tr></thead><tbody>' + list.map(function (o) {
        var on = o.status === "held" && Date.parse(o.expires_at) > Date.now();
        var st = o.status === "confirmed" ? "confirmée" : o.status === "released" ? "libérée" : on ? "jusqu'au " + stamp(o.expires_at) : "expirée";
        return '<tr data-opt="' + o.id + '"><td data-label="Agence">' + esc(o.agency_name) + '<br><span class="small muted">' + esc(o.contact_name) + "</span></td>" +
          '<td data-label="Séjour">Suite ' + esc(o.suite.charAt(0).toUpperCase() + o.suite.slice(1)) + '<br><span class="small muted">' + dayFr(o.checkin) + " au " + dayFr(o.checkout) + " · " + esc(o.guest_names) + "</span></td>" +
          '<td data-label="Acompte" style="white-space:nowrap">' + Number(o.deposit).toLocaleString("fr-FR") + " " + esc(o.currency) + "</td>" +
          '<td data-label="État">' + esc(st) + '<br><span class="small muted">' + (o.mailed_at ? "lettre envoyée" : "lettre non envoyée") + "</span></td>" +
          '<td><div class="row"><button class="btn sm" data-do="letter">Lettre</button>' + (o.status === "held" ? '<button class="btn sm" data-do="confirmed">Acompte reçu</button>' : "") + (on || o.status === "confirmed" ? '<button class="btn sm" data-do="released">Libérer</button>' : "") + "</div></td></tr>";
      }).join("") + "</tbody></table></div>";
      box.querySelectorAll("[data-do]").forEach(function (b) {
        b.addEventListener("click", function () {
          var id = b.closest("tr").getAttribute("data-opt"), o = list.filter(function (x) { return x.id === id; })[0], what = b.getAttribute("data-do");
          if (what === "letter") return showLetter(o);
          if (what === "released" && !confirm("Libérer la suite ? L'agence perd son option. Pensez à la rouvrir dans Octorate.")) return;
          sb.from("agency_options").update({ status: what }).eq("id", id).then(function (x) { if (x.error) return LM.fail(x.error); LM.toast(what === "released" ? "Suite libérée" : "Option confirmée"); loadOptions(); });
        });
      });
    });
  }
  function showLetter(o) {
    LM.openPanel("<h2>Lettre d'option</h2><p class='small muted'>Pour " + esc(o.contact_email) + (o.mailed_at ? ", envoyée le " + esc(stamp(o.mailed_at)) : ", pas encore envoyée") + "</p>" +
      '<div class="row" style="margin-bottom:14px"><button class="btn solid" id="agL1">Copier la lettre</button><a class="btn" href="mailto:' + esc(encodeURIComponent(o.contact_email)) + "?subject=" + esc(encodeURIComponent(o.subject)) + '">Ouvrir un e-mail</a>' + (o.mailed_at ? "" : '<button class="btn" id="agL2">Marquer envoyée</button>') + "</div>" +
      "<pre class='small' style='white-space:pre-wrap;background:#fff;border:1px solid var(--line);padding:10px;border-radius:var(--radius)'>" + esc(o.letter) + "</pre>");
    document.getElementById("agL1").addEventListener("click", function () { (navigator.clipboard ? navigator.clipboard.writeText(o.letter) : Promise.reject()).then(function () { LM.toast("Lettre copiée"); }, function () { LM.toast("Sélectionnez le texte et copiez-le"); }); });
    var m = document.getElementById("agL2"); if (m) m.addEventListener("click", function () { sb.from("agency_options").update({ mailed_at: new Date().toISOString() }).eq("id", o.id).then(function (x) { if (x.error) return LM.fail(x.error); LM.toast("Notée comme envoyée"); loadOptions(); }); });
  }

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
      '<form id="agSite" class="inline" style="margin-top:14px"><label class="f"><span>Adresse du site web (pour le message envoyé aux agences)</span><input name="site_url" value="' + esc(LM.cache.settings.site_url || "") + '" placeholder="https://…netlify.app" inputmode="url"></label><button class="btn" type="submit">Enregistrer</button></form>' +
      "<h3 style='margin-top:22px'>Options des agences</h3><p class='small muted'>Quand une agence demande une suite sur le site, la lettre d'option est écrite toute seule, calculs compris. Fermez la suite dans Octorate : le site ne peut pas le faire.</p>" +
      '<div id="agOpts"><p class="muted small">Chargement…</p></div>' +
      '<form id="agTerms" class="inline" style="margin-top:14px">' + TERMS.map(function (t) { return '<label class="f"><span>' + t[1] + '</span><input name="' + t[0] + '" type="number" min="' + t[2] + '" max="' + t[3] + '" step="1" inputmode="numeric" style="max-width:110px" value="' + esc(LM.cache.settings[t[0]] || t[4]) + '"></label>'; }).join("") + '<button class="btn" type="submit">Enregistrer</button></form>' +
      "<h3 style='margin-top:22px'>Envoi automatique des lettres</h3><p class='small'>" + mailState() + "</p>" +
      "<ol class='imp-steps'><li>Ouvrir la boîte <b>Gmail</b> qui doit envoyer les lettres, puis <a href='https://script.google.com/home/projects/create' target='_blank' rel='noreferrer'>script.google.com</a> (nouveau projet, à part de celui d'Octorate).</li><li>Coller le script à la place du contenu.</li><li>Choisir la fonction <b>installer</b>, puis <b>Exécuter</b>, et autoriser Gmail.</li></ol>" +
      '<div class="row"><button class="btn solid" id="agScript">Copier le script</button></div>';

    document.getElementById("agScript").addEventListener("click", function () {
      var code = mailScript(LM.cache.settings.octorate_mail_secret || "");
      function panel() { LM.openPanel("<h2>Script d'envoi</h2><p class='small muted'>Ne le partagez pas : il contient le code secret de l'appli.</p><textarea class='input' style='min-height:50vh;font-family:ui-monospace,monospace;font-size:12px' readonly>" + esc(code) + "</textarea>"); }
      (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(function () { LM.toast("Script copié : collez-le dans script.google.com"); }, panel);
    });
    document.getElementById("agTerms").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, bad = TERMS.filter(function (t) { var v = f[t[0]].value; return v === "" || !(Number(v) >= t[2] && Number(v) <= t[3]); })[0];
      if (bad) return LM.toast(bad[1] + " : entre " + bad[2] + " et " + bad[3]);
      var rows = TERMS.map(function (t) { return { key: t[0], value: String(Number(f[t[0]].value)) }; });
      sb.from("settings").upsert(rows).then(function (r) { if (r.error) return LM.fail(r.error); rows.forEach(function (x) { LM.cache.settings[x.key] = x.value; }); LM.toast("Conditions enregistrées"); });
    });
    loadOptions();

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
