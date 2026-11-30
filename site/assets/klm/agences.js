/* Kasbah La Moun, agency area. The code is sent to the server (prices function), which answers 401 for a wrong code
   and the agency rates for a right one. Nothing secret is in this file: without a valid code it shows no rate.
   The code is kept for the browser tab only (sessionStorage), so closing the tab signs the agency out. */
(function () {
  "use strict";
  var K = window.KLM, C = K.C, $ = K.$, $$ = K.$$, esc = K.esc;
  var IMG = "../img/";
  var KEY = "klm-agency-code";
  var state = { code: null, data: null, agency: "", start: new Date(), ticket: null, stay: null };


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
    if (!code) { err.textContent = "Write the code from the riad's email."; err.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
    status.textContent = "Checking the code";
    signIn(code).catch(function (e2) {
      status.textContent = "";
      err.textContent = e2.status === 401 ? "This code does not open the agency rates. Check it, or ask the riad for a new one." : "The rates could not be loaded just now. Try again in a minute, or WhatsApp the reception.";
      err.hidden = false; input.setAttribute("aria-invalid", "true"); input.focus();
    });
  });

  function range() { var a = state.start, b = K.addDays(a, 13); return { from: K.iso(a), to: K.iso(b) }; }
  function load(code, from, to) { return K.fetchPrices({ code: code, from: from, to: to }); }

  function signIn(code) {
    var r = range(), st = state.stay ? state.stay.get() : {};
    var to = st.checkout && st.checkout > r.to ? st.checkout : r.to;
    return load(code, r.from, to).then(function (data) {
      state.code = code; state.data = data; state.agency = data.agency || "your agency";
      try { sessionStorage.setItem(KEY, code); } catch (e) {}
      status.textContent = "";
      show(true);
      paintAll();
      window.scrollTo(0, 0);
    });
  }
  $("[data-signout]").addEventListener("click", function () {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
    state.code = null; state.data = null; input.value = "";
    show(false); input.focus();
  });

  /* ---------- the ticket: agency rate and request ---------- */
  function facts(s) { return [s.m2 + " m²", s.floor, s.bath, s.beds].join(" · "); }
  function request(s) {
    var st = state.stay.get(), p = st.checkin && st.checkout ? K.stayPrice(state.data, s.id, st.checkin, st.checkout) : null;
    var lines = ["Agency booking request from " + state.agency + ".", "Suite " + s.name + " (" + s.cls + ")."];
    if (st.checkin && st.checkout) lines.push("Arrival " + K.longDate(st.checkin) + ", departure " + K.longDate(st.checkout) + ".");
    lines.push("Guests: " + st.adults + ".");
    if (p && p.total) lines.push("Agency rate shown: " + K.money(p.total, state.data.currency) + " for " + p.nights + " nights.");
    lines.push("Client name: ");
    return lines.join("\n");
  }
  function foot(s) {
    var st = state.stay.get(), cur = state.data.currency, html;
    var p = st.checkin && st.checkout ? K.stayPrice(state.data, s.id, st.checkin, st.checkout) : null;
    if (p && p.unavailable) html = '<p class="ticket__price">Taken on these dates<small>Try other dates or another suite</small></p>';
    else if (p && p.tooShort) html = '<p class="ticket__price">' + p.minStay + " nights at least<small>on these dates</small></p>";
    else if (p) html = '<p class="ticket__price">Agency rate <b>' + K.money(p.total, cur) + "</b> for " + p.nights + (p.nights > 1 ? " nights" : " night") + "<small>About " + K.money(p.perNight, cur) + " a night</small></p>";
    else {
      var f = K.fromPrice(state.data, s.id);
      html = '<p class="ticket__price">' + (f ? "From <b>" + K.money(f, cur) + "</b> a night" : "Choose the dates") + "<small>Agency rate, next 14 nights</small></p>";
    }
    var mail = "mailto:" + C.email + "?subject=" + encodeURIComponent("Agency booking request: suite " + s.name) + "&body=" + encodeURIComponent(request(s));
    var btn = '<a class="btn btn--primary" href="' + esc(mail) + '">Request this suite</a>';
    if (state.data.bookingCode && C.octorateUrl) {
      btn += '<a class="btn btn--secondary" href="' + esc(K.bookingUrl(s, st)) + '" target="_blank" rel="noopener">Book with code ' + esc(state.data.bookingCode) + "</a>";
    }
    return html + btn;
  }

  function paintAll() {
    $("[data-agency]").textContent = state.agency;
    var d = state.data.discount;
    $("[data-rule]").textContent = d ? "Public rate less " + Math.round(d * 100) + "%, from the day's PriceLabs rate." : "Your agreed rate, from the day's PriceLabs rate.";
    $("[data-cur]").textContent = state.data.currency;
    if (!state.ticket) {
      state.stay = K.stayFields($("[data-stay]"));
      state.ticket = new K.Ticket($("[data-ticket=suites]"), {
        items: K.SUITES, auto: 0,
        body: function (s) {
          return '<p class="ticket__name">Suite ' + esc(s.name) + " <small>" + esc(s.cls) + " · " + esc(s.ar) + "</small></p>" +
            '<p class="ticket__facts">' + esc(facts(s)) + ' <button class="link ticket__photos" type="button" data-gallery="' + s.id + '">See the ' + K.galleryCount(s.id) + " photos</button></p>" +
            '<figure class="ticket__media"><img src="' + IMG + K.photo(s, "-m") + '.jpg" srcset="' + IMG + K.photo(s, "-s") + '.jpg 600w, ' + IMG + K.photo(s, "-m") + '.jpg 900w" sizes="(max-width: 639px) calc(100vw - 48px), 420px" width="900" height="600" loading="lazy" decoding="async" alt="' + esc(K.ALTS[s.id]) + '"></figure>';
        },
        foot: foot,
        side: function (s) { return { label: s.name, img: IMG + K.photo(s, "-s") + ".jpg" }; }
      });
      $("[data-ticket=suites]").addEventListener("click", function (e) { var g = e.target.closest("[data-gallery]"); if (g && K.openGallery) K.openGallery(g.getAttribute("data-gallery")); });
      state.stay.on(function () {
        var st = state.stay.get();
        if (st.checkin && st.checkout && !K.stayPrice(state.data, "paix", st.checkin, st.checkout)) {
          load(state.code, st.checkin < range().from ? st.checkin : range().from, st.checkout > range().to ? st.checkout : range().to)
            .then(function (dd) { state.data = dd; state.ticket.refresh(); grid(); }).catch(function () {});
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
    $("[data-range]").textContent = K.longDate(r.from).replace(/^\w+ /, "") + " to " + K.longDate(r.to).replace(/^\w+ /, "");
    var cur = state.data.currency;
    var head = "<thead><tr><th scope=\"col\">Suite</th>" + dates.map(function (d) {
      var x = K.parseIso(d), we = x.getDay() === 5 || x.getDay() === 6;
      return '<th scope="col"' + (we ? ' class="we"' : "") + "><span>" + x.toLocaleDateString("en-GB", { weekday: "short" }) + "</span>" + x.getDate() + "</th>";
    }).join("") + "</tr></thead>";
    var body = "<tbody>" + K.SUITES.map(function (s) {
      var room = (state.data.rooms || []).filter(function (x) { return x.id === s.id; })[0], by = {};
      if (room) room.days.forEach(function (d) { by[d.date] = d; });
      return '<tr><th scope="row"><button type="button" data-pick="' + s.id + '">' + esc(s.name) + "</button></th>" + dates.map(function (d) {
        var day = by[d];
        if (!day || !(day.price > 0)) return '<td class="na">·</td>';
        if (day.available === false) return '<td class="taken" aria-label="Taken">–</td>';
        return "<td>" + Math.round(day.price) + (day.minStay > 1 ? "<small>" + day.minStay + "n</small>" : "") + "</td>";
      }).join("") + "</tr>";
    }).join("") + "</tbody>";
    var t = $("[data-grid]"); t.innerHTML = '<caption class="sr-only">Agency rate per night and suite, in ' + esc(cur) + "</caption>" + head + body;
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
      return "<tr><th scope=\"row\">" + s.n + ". " + esc(s.name) + " <span class=\"muted\">(" + esc(s.ar) + ")</span></th><td>" + esc(s.cls) + "</td><td>" + esc(s.floor) + "</td><td>" + esc(s.view) + "</td><td>" + esc(s.bath) + "</td><td>" + esc(s.beds) + "</td><td>" + (s.twin ? "Yes" : "No") + "</td><td>" + s.m2 + "</td><td>" + (s.terrace ? "Yes" : "No") + "</td></tr>";
    }).join("");
  }

  /* ---------- start ---------- */
  state.start.setHours(0, 0, 0, 0);
  var saved = null; try { saved = sessionStorage.getItem(KEY); } catch (e) {}
  show(false);
  if (saved) signIn(saved).catch(function () { try { sessionStorage.removeItem(KEY); } catch (e) {} });
})();
