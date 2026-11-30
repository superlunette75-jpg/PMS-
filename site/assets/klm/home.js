/* Kasbah La Moun, public page: the suites reel, the add-ons reel, prices, live availability from Octorate,
   booking links and the galleries. Words: i18n.js (KLM_T). Paths start at the site root (meta klm-root). */
(function () {
  "use strict";
  var K = window.KLM, C = K.C, $ = K.$, $$ = K.$$, esc = K.esc, T = K.t, R = K.root;
  var prices = null; /* PriceLabs: the "from" rates */
  var avail = null;  /* Octorate: which suites are free on the chosen dates, and their totals */

  /* links that follow config.js */
  $$("[data-cfg-href]").forEach(function (a) { var v = C[a.getAttribute("data-cfg-href")]; if (v) a.href = v; });
  $$("[data-cfg-wa]").forEach(function (a) { a.href = "https://wa.me/" + C.whatsapp; });

  var stay = K.stayFields($("[data-stay]"));
  var nightsWord = function (n) { return n > 1 ? T("nights") : T("night"); };

  function facts(s) { return [s.m2 + " m²", s.floor, s.bath, s.beds].join(" · "); }
  function priceLine(s) {
    var st = stay.get();
    /* the chosen dates: Octorate's own answer first */
    if (avail && avail.checkin === st.checkin && avail.checkout === st.checkout && avail.suites[s.id]) {
      var a = avail.suites[s.id], n = K.nights(st.checkin, st.checkout);
      if (!a.available) return '<p class="ticket__price">' + T("taken") + "<small>" + T("taken_hint") + "</small></p>";
      var small = a.flexible && a.flexible !== a.total ? T("oct_flex", { p: K.money(a.flexible, avail.currency) }) : T("final_rate");
      return '<p class="ticket__price">' + T("oct_total", { p: K.money(a.total, avail.currency), n: n, nights: nightsWord(n) }) + "<small>" + small + "</small></p>";
    }
    if (prices) {
      var cur = prices.currency;
      if (st.checkin && st.checkout) {
        var p = K.stayPrice(prices, s.id, st.checkin, st.checkout);
        if (p && p.unavailable) return '<p class="ticket__price">' + T("taken") + "<small>" + T("taken_hint") + "</small></p>";
        if (p && p.tooShort) return '<p class="ticket__price">' + T("min_nights", { n: p.minStay }) + "<small>" + T("on_dates") + "</small></p>";
        if (p) return '<p class="ticket__price">' + T("stay_total", { p: K.money(p.total, cur), n: p.nights, nights: nightsWord(p.nights) }) + "<small>" + T("about_night", { p: K.money(p.perNight, cur) }) + "</small></p>";
      }
      var f = K.fromPrice(prices, s.id);
      if (f) return '<p class="ticket__price">' + T("from_night", { p: K.money(f, cur) }) + "<small>" + T("final_rate") + "</small></p>";
    }
    return '<p class="ticket__price">' + T("on_booking") + "<small>" + esc(T("cls_suite", { cls: s.cls })) + "</small></p>";
  }
  function bookBtn(s) {
    return '<a class="btn btn--primary" href="' + esc(K.bookingUrl(s, stay.get())) + '" target="_blank" rel="noopener">' + T("book_suite") + "</a>";
  }

  /* ---- the suites reel ---- */
  var suites = new K.Ticket($("[data-ticket=suites]"), {
    items: K.SUITES, auto: 3000,
    body: function (s) {
      var m = R + "img/" + K.photo(s, "-m") + ".webp", sm = R + "img/" + K.photo(s, "-s") + ".webp";
      return '<p class="ticket__name">' + esc(T("suite_name", { name: s.name })) + " <small>" + esc(s.cls) + " · " + esc(s.ar) + "</small></p>" +
        '<p class="ticket__facts">' + esc(facts(s)) + ' <button class="link ticket__photos" type="button" data-gallery="' + s.id + '">' + T("see_photos", { n: K.galleryCount(s.id) }) + "</button></p>" +
        '<figure class="ticket__media" data-gallery="' + s.id + '"><img src="' + m + '" srcset="' + sm + " 800w, " + m + ' 1200w" sizes="(max-width: 639px) calc(100vw - 48px), 420px" width="900" height="600" loading="lazy" decoding="async" alt="' + esc(K.ALTS[s.id]) + '"></figure>';
    },
    foot: function (s) { return priceLine(s) + bookBtn(s); },
    side: function (s) { return { label: s.name, img: R + "img/" + K.photo(s, "-s") + ".webp" }; }
  });

  /* ---- live availability: only the suites free on the chosen dates ---- */
  var note = $("[data-avail]"), tiles = $$("[data-suite-grid] > .tile");
  function showAll() {
    avail = null;
    tiles.forEach(function (t) { t.hidden = false; });
    if (suites.n !== K.SUITES.length) suites.fill(K.SUITES, (suites.current() || {}).id);
    else suites.refresh();
    if (note) note.innerHTML = "";
  }
  function applyAvailability() {
    var st = stay.get();
    if (!st.checkin || !st.checkout || st.checkout <= st.checkin) { showAll(); return; }
    if (note) note.textContent = T("checking");
    K.fetchAvailability(st).then(function (a) {
      var now = stay.get(); if (now.checkin !== a.checkin || now.checkout !== a.checkout) return; /* the dates changed meanwhile */
      avail = a;
      var free = K.SUITES.filter(function (s) { return a.suites[s.id] && a.suites[s.id].available; });
      var dates = { a: K.shortDate(a.checkin), b: K.shortDate(a.checkout), n: free.length };
      tiles.forEach(function (t) { var id = t.querySelector("[data-pick]").getAttribute("data-pick"); t.hidden = free.length > 0 && !a.suites[id].available; });
      if (!free.length) { if (suites.n !== K.SUITES.length) suites.fill(K.SUITES); else suites.refresh(); }
      else {
        var cur = (suites.current() || {}).id;
        suites.fill(free, free.some(function (s) { return s.id === cur; }) ? cur : free[0].id);
      }
      if (note) note.innerHTML = esc(free.length === 8 ? T("free_all", dates) : free.length ? T("free_some", dates) : T("free_none", dates)) +
        (free.length && free.length < 8 ? ' <button type="button" class="link" data-show-all>' + T("show_all") + "</button>" : "");
    }).catch(function () {
      avail = null; suites.refresh();
      if (note) note.textContent = T("avail_error");
    });
  }
  if (note) note.addEventListener("click", function (e) {
    if (!e.target.closest("[data-show-all]")) return;
    var keep = avail; showAll(); avail = keep; suites.refresh(); /* every suite again; the taken ones say so */
    note.innerHTML = "";
  });
  stay.on(applyAvailability);

  /* a suite's gallery: from its tile, the reel's photograph or its "See the photos" link */
  function gallery(id) {
    var s = K.SUITES.filter(function (x) { return x.id === id; })[0];
    if (suites.o.items.some(function (x) { return x.id === id; })) suites.select(id);
    if (K.openGallery) K.openGallery(id, { book: K.bookingUrl(s, stay.get()) });
  }
  $$("[data-pick]").forEach(function (b) { b.addEventListener("click", function () { gallery(b.getAttribute("data-pick")); }); });
  $("[data-ticket=suites]").addEventListener("click", function (e) { var g = e.target.closest("[data-gallery]"); if (g) gallery(g.getAttribute("data-gallery")); });
  $$("a[data-suite]").forEach(function (a) { a.addEventListener("click", function () { suites.select(a.getAttribute("data-suite")); }); });

  /* ---- the riad's spaces: each glass card opens its gallery ---- */
  $$("[data-space]").forEach(function (b) { b.addEventListener("click", function () { if (K.openGallery) K.openGallery(b.getAttribute("data-space")); }); });
  $$("[data-count]").forEach(function (el) { var n = K.galleryCount(el.getAttribute("data-count")); if (n) el.textContent = T("n_photos", { n: n }); });

  /* ---- the hero's glass booking bar: the suites section takes the dates and shows the free suites ---- */
  var hb = $("[data-hero-book]");
  if (hb) {
    K.stayFields(hb);
    hb.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = function (n) { return hb.querySelector("[name=" + n + "]").value; };
      var set = function (n, v) { var el = $("[data-stay] [name=" + n + "]"); if (el && v) el.value = v; };
      set("checkin", f("checkin")); set("checkout", f("checkout")); set("adults", f("adults"));
      applyAvailability(); suites.refresh();
      $("#suites").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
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

  /* ---- the add-ons reel ---- */
  var extras = new K.Ticket($("[data-ticket=extras]"), {
    items: K.EXTRAS, auto: 0,
    body: function (x) {
      var m = R + "img/" + x.img + "-m.webp", sm = R + "img/" + x.img + "-s.webp";
      return '<p class="ticket__name">' + esc(x.name) + "</p>" +
        '<p class="ticket__facts">' + esc(x.text) + " " + esc(x.price) + ".</p>" +
        '<figure class="ticket__media"><img src="' + m + '" srcset="' + sm + " 800w, " + m + ' 1200w" sizes="(max-width: 1023px) calc(100vw - 48px), 540px" width="900" height="600" loading="lazy" decoding="async" alt="' + esc(x.alt) + '"></figure>';
    },
    foot: function (x) {
      var st = stay.get();
      var lines = [T("wa_extra", { name: x.name })];
      if (st.checkin) lines.push(T("wa_stay", { a: K.longDate(st.checkin), b: st.checkout ? T("wa_to", { b: K.longDate(st.checkout) }) : "" }));
      lines.push(T(x.unit === "trip" ? "wa_trips" : "wa_people", { n: st.adults || 2 }));
      return '<p class="ticket__price">' + esc(x.price) + "<small>" + T("confirm_wa") + "</small></p>" +
        '<a class="btn btn--primary" href="' + esc(K.wa(lines.join("\n"))) + '" target="_blank" rel="noopener">' + T("send_request") + "</a>";
    },
    side: function (x) { return { label: x.name, img: R + "img/" + x.img + "-s.webp" }; }
  });
  stay.on(function () { extras.refresh(); });
  $$("[data-extra]").forEach(function (a) { a.addEventListener("click", function () { extras.select(a.getAttribute("data-extra")); }); });

  /* ---- PriceLabs: the "from" on each tile and on the reel ---- */
  var today = new Date();
  K.fetchPrices({ from: K.iso(today), to: K.iso(K.addDays(today, C.fromWindowDays || 60)) }).then(function (p) {
    prices = p;
    $$("[data-from]").forEach(function (el) {
      var f = K.fromPrice(p, el.getAttribute("data-from"));
      if (f) el.textContent = T("from_tile", { p: K.money(f, p.currency) });
    });
    suites.refresh();
  }).catch(function () { /* no prices: the reel says "Rates on the booking page" */ });
})();
