/* Kasbah La Moun, public page: the suites ticket, the add-ons ticket, public prices and booking links. */
(function () {
  "use strict";
  var K = window.KLM, C = K.C, $ = K.$, $$ = K.$$, esc = K.esc;
  var prices = null; /* the public price payload, once loaded */

  /* links that follow config.js */
  $$("[data-cfg-href]").forEach(function (a) { var v = C[a.getAttribute("data-cfg-href")]; if (v) a.href = v; });
  $$("[data-cfg-wa]").forEach(function (a) { a.href = "https://wa.me/" + C.whatsapp; });

  var stay = K.stayFields($("[data-stay]"));

  function facts(s) { return [s.m2 + " m²", s.floor, s.bath, s.beds].join(" · "); }
  function priceLine(s) {
    var st = stay.get();
    if (prices) {
      var cur = prices.currency;
      if (st.checkin && st.checkout) {
        var p = K.stayPrice(prices, s.id, st.checkin, st.checkout);
        if (p && p.unavailable) return '<p class="ticket__price">Taken on these dates<small>Try other dates or another suite</small></p>';
        if (p && p.tooShort) return '<p class="ticket__price">' + p.minStay + ' nights at least<small>on these dates</small></p>';
        if (p) return '<p class="ticket__price"><b>' + K.money(p.total, cur) + "</b> for " + p.nights + (p.nights > 1 ? " nights" : " night") + "<small>About " + K.money(p.perNight, cur) + " a night; the booking page has the final rate</small></p>";
      }
      var f = K.fromPrice(prices, s.id);
      if (f) return '<p class="ticket__price">From <b>' + K.money(f, cur) + "</b> a night<small>The booking page has the final rate</small></p>";
    }
    return '<p class="ticket__price">Rates on the booking page<small>' + esc(s.cls) + " suite</small></p>";
  }
  function bookBtn(s) {
    var url = K.bookingUrl(s, stay.get());
    return '<a class="btn btn--primary" href="' + esc(url) + '" target="_blank" rel="noopener">Book this suite</a>';
  }

  /* ---- the suites ticket ---- */
  var suites = new K.Ticket($("[data-ticket=suites]"), {
    items: K.SUITES, auto: 3000,
    body: function (s) {
      return '<p class="ticket__name">Suite ' + esc(s.name) + " <small>" + esc(s.cls) + " · " + esc(s.ar) + "</small></p>" +
        '<p class="ticket__facts">' + esc(facts(s)) + ' <button class="link ticket__photos" type="button" data-gallery="' + s.id + '">See the ' + K.galleryCount(s.id) + " photos</button></p>" +
        '<figure class="ticket__media" data-gallery="' + s.id + '"><img src="img/' + K.photo(s, "-m") + '.jpg" srcset="img/' + K.photo(s, "-s") + '.jpg 600w, img/' + K.photo(s, "-m") + '.jpg 900w" sizes="(max-width: 639px) calc(100vw - 48px), 420px" width="900" height="600" loading="lazy" decoding="async" alt="' + esc(K.ALTS[s.id]) + '"></figure>';
    },
    foot: function (s) { return priceLine(s) + bookBtn(s); },
    side: function (s) { return { label: s.name, img: "img/" + K.photo(s, "-s") + ".jpg" }; }
  });
  stay.on(function () { suites.refresh(); });

  /* a suite's gallery: from its tile, the ticket's photograph or its "See the photos" button */
  function gallery(id) {
    var s = K.SUITES.filter(function (x) { return x.id === id; })[0];
    suites.select(id);
    if (K.openGallery) K.openGallery(id, { book: K.bookingUrl(s, stay.get()) });
  }
  $$("[data-pick]").forEach(function (b) { b.addEventListener("click", function () { gallery(b.getAttribute("data-pick")); }); });
  $("[data-ticket=suites]").addEventListener("click", function (e) { var g = e.target.closest("[data-gallery]"); if (g) gallery(g.getAttribute("data-gallery")); });
  $$("a[data-suite]").forEach(function (a) { a.addEventListener("click", function () { suites.select(a.getAttribute("data-suite")); }); });

  /* ---- the riad's spaces: each glass card opens its gallery ---- */
  $$("[data-space]").forEach(function (b) { b.addEventListener("click", function () { if (K.openGallery) K.openGallery(b.getAttribute("data-space"), { book: K.bookingUrl({ name: "", cls: "" }, stay.get()) }); }); });
  $$("[data-count]").forEach(function (el) { var n = K.galleryCount(el.getAttribute("data-count")); if (n) el.textContent = n + " photos"; });

  /* ---- the hero's glass booking bar: opens the booking engine with the dates ---- */
  var hb = $("[data-hero-book]");
  if (hb) {
    var hs = K.stayFields(hb);
    hb.addEventListener("submit", function (e) {
      e.preventDefault();
      var st = hs.get();
      /* the suites section takes the same dates, so its rates follow */
      [["checkin", st.checkin], ["checkout", st.checkout], ["adults", st.adults]].forEach(function (p) { var f = $("[data-stay] [name=" + p[0] + "]"); if (f && p[1]) { f.value = p[1]; f.dispatchEvent(new Event("change")); } });
      if (C.octorateUrl) window.open(K.bookingUrl({ name: "", cls: "" }, st), "_blank", "noopener");
      else $("#suites").scrollIntoView();
    });
  }

  /* ---- liquid glass: the light follows the pointer across each panel ---- */
  if (matchMedia("(hover: hover)").matches && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $$(".glass").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", (e.clientX - r.left) + "px"); el.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---- the add-ons ticket ---- */
  var extrasRoot = $("[data-ticket=extras]");
  var extras = new K.Ticket(extrasRoot, {
    items: K.EXTRAS, auto: 0,
    body: function (x) {
      return '<p class="ticket__name">' + esc(x.name) + "</p>" +
        '<p class="ticket__facts">' + esc(x.text) + " " + esc(x.price) + ".</p>" +
        '<figure class="ticket__media"><img src="img/' + x.img + '-m.jpg" srcset="img/' + x.img + '-s.jpg 600w, img/' + x.img + '-m.jpg 900w" sizes="(max-width: 1023px) calc(100vw - 48px), 540px" width="900" height="600" loading="lazy" decoding="async" alt="' + esc(x.alt) + '" loading="lazy"></figure>';
    },
    foot: function (x) {
      var st = stay.get();
      var lines = ["Hello, I would like to add to my stay: " + x.name + "."];
      if (st.checkin) lines.push("Stay: " + K.longDate(st.checkin) + (st.checkout ? " to " + K.longDate(st.checkout) : "") + ".");
      lines.push((x.unit === "trip" ? "Trips: " : "People: ") + (st.adults || 2) + ".");
      return '<p class="ticket__price">' + esc(x.price) + "<small>Confirmed by the reception on WhatsApp</small></p>" +
        '<a class="btn btn--primary" href="' + esc(K.wa(lines.join("\n"))) + '" target="_blank" rel="noopener">Send my request</a>';
    },
    side: function (x) { return { label: x.name, img: "img/" + x.img + "-s.jpg" }; }
  });
  stay.on(function () { extras.refresh(); });
  $$("[data-extra]").forEach(function (a) { a.addEventListener("click", function () { extras.select(a.getAttribute("data-extra")); }); });

  /* ---- public prices: the "from" on each tile and on the ticket ---- */
  var today = new Date();
  K.fetchPrices({ from: K.iso(today), to: K.iso(K.addDays(today, C.fromWindowDays || 60)) }).then(function (p) {
    prices = p;
    $$("[data-from]").forEach(function (el) {
      var f = K.fromPrice(p, el.getAttribute("data-from"));
      if (f) el.textContent = "from " + K.money(f, p.currency);
    });
    suites.refresh();
    /* dates far ahead: load them when chosen */
    stay.on(function () {
      var st = stay.get(); if (!st.checkout) return;
      var have = p.rooms[0] && p.rooms[0].days.some(function (d) { return d.date === st.checkout; });
      if (have) return;
      K.fetchPrices({ from: st.checkin, to: st.checkout }).then(function (q) { prices = q; suites.refresh(); }).catch(function () {});
    });
  }).catch(function () { /* no prices yet: the ticket says "Rates on the booking page" */ });
})();
