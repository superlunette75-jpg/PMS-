/* Kasbah La Moun, agency area. The code is sent to the server (prices function), which answers 401 for a wrong code
   and the agency rates for a right one. Nothing secret is in this file: without a valid code it shows no rate.
   The code is kept for the browser tab only (sessionStorage), so closing the tab signs the agency out. */
(function () {
  "use strict";
  var K = window.KLM, C = K.C, $ = K.$, $$ = K.$$, esc = K.esc, T = K.t;
  var IMG = K.root + "img/";
  var nw = function (n) { return n > 1 ? T("nights") : T("night"); };
  var KEY = "klm-agency-code";
  var state = { code: null, data: null, stayData: null, agency: "", start: new Date(), ticket: null, stay: null };


  function show(signedIn) {
    $$("[data-when]").forEach(function (el) {
      var want = el.getAttribute("data-when") === "in";
      el.hidden = want !== signedIn;
    });
  }

  /* ---------- sign in ---------- */
  var form = $("[data-login]"), input = $("#ag-code"), err = $("#ag-code-err"), status = $("[data-form-status]", form);
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var code = input.value.trim();
    err.hidden = true; input.removeAttribute("aria-invalid");
    if (!code) { err.textContent = T("ag_code_empty"); err.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
    status.textContent = T("ag_checking");
    signIn(code).catch(function (e2) {
      status.textContent = "";
      err.textContent = e2.status === 401 ? T("ag_bad") : T("ag_load");
      err.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus();
    });
  });

  function range() { var a = state.start, b = K.addDays(a, 13); return { from: K.iso(a), to: K.iso(b) }; }
  function load(code, from, to) { return K.fetchPrices({ code: code, from: from, to: to }); }

  function signIn(code) {
    var r = range(), st = state.stay ? state.stay.get() : {};
    var to = st.checkout && st.checkout > r.to ? st.checkout : r.to;
    return load(code, r.from, to).then(function (data) {
      state.code = code; state.data = data; state.agency = data.agency || T("ag_your");
      try { sessionStorage.setItem(KEY, code); } catch (e) {}
      status.textContent = "";
      show(true);
      paintAll();
      window.scrollTo(0, 0);
    });
  }
  $("[data-signout]").addEventListener("click", function () {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    state.code = null; state.data = null; state.stayData = null; input.value = "";
    show(false); input.focus();
  });

  /* ---------- the ticket: agency rate and request ---------- */
  function facts(s) { return [s.m2 + " m²", s.floor, s.bath, s.beds].join(" · "); }
  /* the stay's rates: from the 14-night grid, else loaded for the stay itself (any date of the year) */
  function price(s) {
    var st = state.stay.get(); if (!st.checkin || !st.checkout) return null;
    return K.stayPrice(state.data, s.id, st.checkin, st.checkout) || K.stayPrice(state.stayData, s.id, st.checkin, st.checkout);
  }

  /* ---------- the option letter: the server checks the suite, works out the figures and writes the letter ---------- */
  var dlg = null, me = { contact: "", email: "" };
  function option(s) {
    var st = state.stay.get(), p = price(s);
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "ag-option"; dlg.setAttribute("aria-labelledby", "opt-h");
      dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest("[data-opt-close]")) dlg.close(); });
      document.body.appendChild(dlg);
    }
    var close = '<button class="btn btn--secondary" type="button" data-opt-close>' + T("opt_close") + "</button>";
    dlg.innerHTML = '<form class="ag-option__in" novalidate><h2 id="opt-h">' + esc(T("suite_name", { name: s.name })) + "</h2>" +
      "<p>" + esc(T("wa_dates", { a: K.longDate(st.checkin), b: K.longDate(st.checkout) })) + "<br>" + T("ag_rate_total", { p: K.money(p.total, state.data.currency), n: p.nights, nights: nw(p.nights) }) + "</p>" +
      '<p class="muted">' + esc(T("opt_intro")) + "</p>" +
      '<div class="field"><label for="opt-c">' + T("opt_contact") + '</label><input id="opt-c" name="contact" autocomplete="name" maxlength="80" required></div>' +
      '<div class="field"><label for="opt-e">' + T("opt_email") + '</label><input id="opt-e" name="email" type="email" autocomplete="email" maxlength="160" required></div>' +
      '<div class="field"><label for="opt-g">' + T("opt_guests") + '</label><input id="opt-g" name="guests" autocomplete="off" maxlength="200" required></div>' +
      '<p class="form__status" role="status"></p><div class="btn-row"><button class="btn btn--primary" type="submit">' + T("opt_send") + "</button>" + close + "</div></form>";
    var f = $("form", dlg), say = $("[role=status]", dlg), go = $("[type=submit]", dlg);
    f.contact.value = me.contact; f.email.value = me.email;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      me = { contact: f.contact.value.trim(), email: f.email.value.trim() };
      var guests = f.guests.value.trim();
      if (!me.contact || !guests || !me.email || !f.email.checkValidity()) { say.textContent = T("opt_fields"); (!me.contact ? f.contact : !me.email || !f.email.checkValidity() ? f.email : f.guests).focus(); return; }
      go.disabled = true; say.textContent = T("opt_sending");
      fetch(C.agencyApi, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: state.code, suite: s.id, checkin: st.checkin, checkout: st.checkout, adults: st.adults, contact: me.contact, email: me.email, guests: guests }) })
        .then(function (r) { return r.json(); }).then(function (j) {
          if (j.ok) return letter(j, close);
          go.disabled = false;
          say.textContent = { taken: T("opt_taken"), min: T("opt_min", { n: j.minStay }), late: T("opt_late", { e: C.email }), fields: T("opt_fields"), "bad-code": T("ag_bad") }[j.code] || T("opt_err", { e: C.email });
        }).catch(function () { go.disabled = false; say.textContent = T("opt_err", { e: C.email }); });
    });
    dlg.showModal();
  }
  function letter(j, close) {
    dlg.innerHTML = '<div class="ag-option__in"><h2 id="opt-h" tabindex="-1">' + T("opt_done") + "</h2><p>" + esc(T(j.emailed ? "opt_mailed" : "opt_wait", { e: j.email })) + "</p>" +
      '<div class="ag-letter" lang="en" tabindex="0">' + esc(j.letter) + '</div><p class="form__status" role="status"></p>' +
      '<div class="btn-row"><button class="btn btn--primary" type="button" data-opt-copy>' + T("opt_copy") + "</button>" + close + "</div></div>";
    dlg.scrollTop = 0; $("#opt-h").focus();
    $("[data-opt-copy]", dlg).addEventListener("click", function () {
      if (navigator.clipboard) navigator.clipboard.writeText(j.letter).then(function () { $("[role=status]", dlg).textContent = T("opt_copied"); }, function () {});
    });
  }
  function foot(s) {
    var st = state.stay.get(), cur = state.data.currency, html;
    var p = price(s), ready = p && !p.unavailable && !p.tooShort;
    if (p && p.unavailable) html = '<p class="ticket__price">' + T("taken") + "<small>" + T("taken_hint") + "</small></p>";
    else if (p && p.tooShort) html = '<p class="ticket__price">' + T("min_nights", { n: p.minStay }) + "<small>" + T("on_dates") + "</small></p>";
    else if (p) html = '<p class="ticket__price">' + T("ag_rate_total", { p: K.money(p.total, cur), n: p.nights, nights: nw(p.nights) }) + "<small>" + T("ag_about", { p: K.money(p.perNight, cur) }) + "</small></p>";
    else {
      var f = K.fromPrice(state.data, s.id);
      html = '<p class="ticket__price">' + (f ? T("from_night", { p: K.money(f, cur) }) : T("ag_choose")) + "<small>" + T("ag_next14") + "</small></p>";
    }
    /* without dates the button leads to the date fields; on taken or too short stays there is no letter */
    var btn = p && !ready ? "" : '<button class="btn btn--primary" type="button" data-option="' + (ready ? s.id : "") + '">' + T(ready ? "opt_get" : "ag_choose") + "</button>";
    if (state.data.bookingCode && C.octorateUrl) {
      btn += '<a class="btn btn--secondary" href="' + esc(K.bookingUrl(s, st)) + '" target="_blank" rel="noopener">' + esc(T("ag_book_code", { c: state.data.bookingCode })) + "</a>";
    }
    return html + btn;
  }

  function paintAll() {
    $("[data-agency]").textContent = state.agency;
    var d = state.data.discount;
    $("[data-rule]").textContent = d ? T("ag_rule", { d: Math.round(d * 100) }) : T("ag_rule2");
    $("[data-cur]").textContent = state.data.currency;
    if (!state.ticket) {
      state.stay = K.stayFields($("[data-stay]"));
      state.ticket = new K.Ticket($("[data-ticket=suites]"), {
        items: K.SUITES, auto: 0,
        body: function (s) {
          return '<p class="ticket__name">' + esc(T("suite_name", { name: s.name })) + " <small>" + esc(s.cls) + " · " + esc(s.ar) + "</small></p>" +
            '<p class="ticket__facts">' + esc(facts(s)) + ' <button class="link ticket__photos" type="button" data-gallery="' + s.id + '">' + T("see_photos", { n: K.galleryCount(s.id) }) + "</button></p>" +
            '<figure class="ticket__media"><img src="' + IMG + K.photo(s, "-m") + '.webp" srcset="' + IMG + K.photo(s, "-s") + '.webp 800w, ' + IMG + K.photo(s, "-m") + '.webp 1200w" sizes="(max-width: 639px) calc(100vw - 48px), 420px" width="900" height="600" loading="lazy" decoding="async" alt="' + esc(K.ALTS[s.id]) + '"></figure>';
        },
        foot: foot,
        side: function (s) { return { label: s.name, img: IMG + K.photo(s, "-s") + ".webp" }; }
      });
      $("[data-ticket=suites]").addEventListener("click", function (e) { var g = e.target.closest("[data-gallery]"); if (g && K.openGallery) K.openGallery(g.getAttribute("data-gallery"));
        var o = e.target.closest("[data-option]"); if (!o) return;
        var id = o.getAttribute("data-option"), su = K.SUITES.filter(function (x) { return x.id === id; })[0];
        if (su) option(su); else $("#st-in").focus();
      });
      state.stay.on(function () {
        var st = state.stay.get();
        if (st.checkin && st.checkout > st.checkin && !price(K.SUITES[0])) {
          var last = K.iso(K.addDays(K.parseIso(st.checkout), -1));
          load(state.code, st.checkin, last).then(function (dd) { state.stayData = dd; state.ticket.refresh(); }).catch(function () {});
        }
        state.ticket.refresh();
      });
    } else state.ticket.refresh();
    grid();
    specs();
  }

  /* ---------- the 14-night grid ---------- */
  function grid() {
    var r = range(), dates = [];
    for (var i = 0; i < 14; i++) dates.push(K.iso(K.addDays(state.start, i)));
    $("[data-range]").textContent = T("ag_to", { a: K.shortDate(r.from), b: K.shortDate(r.to) });
    var cur = state.data.currency;
    var head = "<thead><tr><th scope=\"col\">Suite</th>" + dates.map(function (d) {
      var x = K.parseIso(d), we = x.getDay() === 5 || x.getDay() === 6;
      return '<th scope="col"' + (we ? ' class="we"' : "") + "><span>" + x.toLocaleDateString({ en: "en-GB", fr: "fr-FR", es: "es-ES", pt: "pt-PT" }[K.lang] || "en-GB", { weekday: "short" }) + "</span>" + x.getDate() + "</th>";
    }).join("") + "</tr></thead>";
    var body = "<tbody>" + K.SUITES.map(function (s) {
      var room = (state.data.rooms || []).filter(function (x) { return x.id === s.id; })[0], by = {};
      if (room) room.days.forEach(function (d) { by[d.date] = d; });
      return '<tr><th scope="row"><button type="button" data-pick="' + s.id + '">' + esc(s.name) + "</button></th>" + dates.map(function (d) {
        var day = by[d];
        if (!day || !(day.price > 0)) return '<td class="na">·</td>';
        if (day.available === false) return '<td class="taken" aria-label="' + esc(T("ag_taken")) + '">–</td>';
        return "<td>" + Math.round(day.price) + (day.minStay > 1 ? "<small>" + day.minStay + T("ag_n") + "</small>" : "") + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody>";
    var t = $("[data-grid]"); t.innerHTML = '<caption class="sr-only">' + esc(T("ag_cap", { c: cur })) + "</caption>" + head + body;
    $$("[data-pick]", t).forEach(function (b) { b.addEventListener("click", function () { state.ticket.select(b.getAttribute("data-pick")); if (K.openGallery) K.openGallery(b.getAttribute("data-pick")); }); });
  }
  $$("[data-week]").forEach(function (b) {
    b.addEventListener("click", function () {
      var next = K.addDays(state.start, 7 * Number(b.getAttribute("data-week")));
      var today = new Date(); today.setHours(0, 0, 0, 0);
      state.start = next < today ? today : next;
      var r = range();
      load(state.code, r.from, r.to).then(function (dd) { state.data = dd; grid(); state.ticket.refresh(); }).catch(function () {});
    });
  });

  /* ---------- the suites table (from "Suites Description") ---------- */
  function specs() {
    var tb = $("[data-specs]"); if (tb.children.length) return;
    tb.innerHTML = K.SUITES.map(function (s) {
      return "<tr><th scope=\"row\">" + s.n + ". " + esc(s.name) + " <span class=\"muted\">(" + esc(s.ar) + ")</span></th><td>" + esc(s.cls) + "</td><td>" + esc(s.floor) + "</td><td>" + esc(s.view) + "</td><td>" + esc(s.bath) + "</td><td>" + esc(s.beds) + "</td><td>" + (s.twin ? T("yes") : T("no")) + "</td><td>" + s.m2 + "</td><td>" + (s.terrace ? T("yes") : T("no")) + "</td></tr>";
    }).join("");
  }

  /* ---------- start ---------- */
  state.start.setHours(0, 0, 0, 0);
  var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) {}
  show(false);
  if (saved) signIn(saved).catch(function () { try { sessionStorage.removeItem(KEY); } catch (e) {} });
})();
