/* Kasbah La Moun website: suites, add-ons, prices, booking links and the ticket selector.
   Plain script (no build). Settings: config.js. Used by index.html and agences/index.html. */
(function () {
  "use strict";
  var C = window.KLM_CONFIG || {};

  /* The eight suites, from "Suites Description" (riad document). id = the key the prices API returns. */
  var SUITES = [
    { id: "paix", n: 1, name: "Paix", ar: "Salam", cls: "Deluxe", m2: 30, floor: "Ground floor", view: "Glass-roof patio and central patio", bath: "Shower", beds: "180 cm bed", twin: false, terrace: false, note: "Dual-aspect and very bright", img: "s1" },
    { id: "harmonie", n: 2, name: "Harmonie", ar: "Insijam", cls: "Prestige", m2: 38, floor: "Ground floor", view: "Glass-roof patio", bath: "Shower and bathtub", beds: "180 cm and 120 cm beds", twin: true, terrace: false, note: "Cool in summer, cosy in winter", img: "s2" },
    { id: "gratitude", n: 3, name: "Gratitude", ar: "Shoukr", cls: "Prestige", m2: 36, floor: "Ground floor", view: "Glass-roof patio", bath: "Shower", beds: "180 cm and 120 cm beds", twin: true, terrace: false, note: "Step-free bathroom", img: "s3" },
    { id: "lumiere", n: 4, name: "Lumière", ar: "Noor", cls: "Prestige", m2: 37, floor: "First floor", view: "Glass-roof patio and central patio", bath: "Shower and bathtub", beds: "180 cm bed", twin: false, terrace: false, note: "Open-plan bathroom", img: "s4" },
    { id: "abondance", n: 5, name: "Abondance", ar: "Imtilaa", cls: "Prestige", m2: 38, floor: "First floor", view: "Glass-roof patio", bath: "Shower and bathtub", beds: "180 cm and 90 cm beds", twin: true, terrace: false, note: "A sleeping alcove up three steps", img: "s5" },
    { id: "clemence", n: 6, name: "Clémence", ar: "Rahma", cls: "Prestige", m2: 35, floor: "First floor", view: "Glass-roof patio", bath: "Shower", beds: "180 cm and 120 cm beds", twin: true, terrace: false, note: "Rose and violet fabrics, very bright", img: "s6" },
    { id: "amour", n: 7, name: "Amour", ar: "Houb", cls: "Royale", m2: 75, floor: "First floor", view: "Central patio and Majorelle terrace", bath: "Shower", beds: "200 cm bed", twin: false, terrace: true, note: "Private terrace with jacuzzi", img: "s7" },
    { id: "joie", n: 8, name: "Joie", ar: "Farah", cls: "Prestige", m2: 38, floor: "First floor", view: "The pool", bath: "Shower", beds: "180 cm bed", twin: false, terrace: true, note: "Private terrace, sunset over the pool", img: "s8" }
  ];
  var ALTS = {
    paix: "Suite Paix: a 180 cm bed under a gold headboard, damask walls and tall curtained windows",
    harmonie: "Suite Harmonie: a 180 cm bed with two velvet chairs at its foot and grey damask walls",
    gratitude: "Suite Gratitude: a floral daybed, a carved table and a Moroccan rug by the window",
    lumiere: "Suite Lumière: a mustard headboard and, behind it, the open bathroom with a freestanding bath",
    abondance: "Suite Abondance: a green velvet headboard, a mosaic marble floor and the alcove stairs",
    clemence: "Suite Clémence: a violet sofa and armchairs, a rose headboard and a white bedroom",
    amour: "Suite Amour: a long lounge, a coffee table and the bed under a rose headboard",
    joie: "Suite Joie: a bed in navy and white beside carved cedar doors and an arched window"
  };

  /* What a guest can add to a stay. Prices in MAD, as in the guest guide (guide/assets). */
  var EXTRAS = [
    { id: "dinner", name: "Dinner at the riad", img: "dinner", alt: "A table laid for dinner on the pool terrace, under a woven straw mirror", text: "A Moroccan dinner served on the terrace or in the patio, on reservation.", price: "495 MAD per person", unit: "person" },
    { id: "hammam", name: "Traditional hammam", img: "spa-hammam", alt: "The hammam's warm stone room lit by small candles", text: "Steam, black soap and a kessa glove scrub in the riad's private spa, 45 minutes.", price: "400 MAD per person", unit: "person" },
    { id: "ritual", name: "La Moun signature ritual", img: "spa-room", alt: "The spa's treatment room with a massage table, warm light and candles", text: "Hammam, ghassoul, body massage and a facial with a mineral mask, 2 hours.", price: "1,000 MAD per person", unit: "person" },
    { id: "transfer", name: "Airport transfer", img: "door", alt: "The carved wooden front door of the riad in a terracotta wall", text: "A private driver meets you at Marrakech Menara airport and drives you to the door.", price: "200 MAD a trip by day, 300 MAD from 8 pm", unit: "trip" }
  ];

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function parseIso(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function nights(a, b) { var x = parseIso(a), y = parseIso(b); return x && y ? Math.round((y - x) / 864e5) : 0; }
  function money(n, cur) {
    if (n == null || isNaN(n)) return "";
    var sym = { EUR: "€", USD: "$", GBP: "£", MAD: "MAD" }[cur || "EUR"] || cur;
    var v = Math.round(n).toLocaleString("en-GB");
    return sym === "MAD" ? v + " MAD" : (sym === "€" ? v + " €" : sym + v);
  }
  function longDate(s) { var d = parseIso(s); return d ? d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : s; }
  function wa(text) { return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(text); }
  function reduced() { return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* ---------- prices (contract in docs/CONTEXTE-SITE-WEB.md, section 5) ---------- */
  function fetchPrices(opts) {
    opts = opts || {};
    if (!C.pricesApi) return Promise.reject(new Error("no-api"));
    var from = opts.from, to = opts.to;
    var req = opts.code
      ? fetch(C.pricesApi, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: opts.code, from: from, to: to }) })
      : fetch(C.pricesApi + "?from=" + from + "&to=" + to);
    return req.then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) { var e = new Error("bad-code"); e.status = 401; throw e; }
        if (!r.ok || !j || !j.ok) throw new Error((j && j.error) || "http-" + r.status);
        return j;
      });
    });
  }
  /* The lowest nightly price of a suite in a price payload, and the total for a stay. */
  function roomOf(payload, id) { return payload && payload.rooms ? payload.rooms.filter(function (r) { return r.id === id; })[0] : null; }
  function fromPrice(payload, id) {
    var r = roomOf(payload, id); if (!r) return null;
    var p = r.days.filter(function (d) { return d.available !== false && d.price > 0; }).map(function (d) { return d.price; });
    return p.length ? Math.min.apply(null, p) : null;
  }
  function stayPrice(payload, id, checkin, checkout) {
    var r = roomOf(payload, id); if (!r) return null;
    var n = nights(checkin, checkout); if (n <= 0) return null;
    var byDate = {}; r.days.forEach(function (d) { byDate[d.date] = d; });
    var total = 0, minStay = 1;
    for (var i = 0; i < n; i++) {
      var day = byDate[iso(addDays(parseIso(checkin), i))];
      if (!day || !(day.price > 0)) return null;
      if (day.available === false) return { unavailable: true };
      if (i === 0 && day.minStay) minStay = day.minStay;
      total += day.price;
    }
    return { total: total, nights: n, perNight: total / n, minStay: minStay, tooShort: n < minStay };
  }

  /* ---------- booking ---------- */
  function bookingUrl(suite, stay) {
    stay = stay || {};
    if (C.octorateUrl) {
      return C.octorateUrl.replace("{checkin}", stay.checkin || "").replace("{checkout}", stay.checkout || "")
        .replace("{adults}", stay.adults || 2).replace("{children}", stay.children || 0).replace("{lang}", "EN");
    }
    var lines = ["Hello, I would like to book suite " + suite.name + " (" + suite.cls + ")."];
    if (stay.checkin && stay.checkout) lines.push("Arrival " + longDate(stay.checkin) + ", departure " + longDate(stay.checkout) + ".");
    if (stay.adults) lines.push("Guests: " + stay.adults + ".");
    return wa(lines.join("\n"));
  }

  /* ---------- the ticket selector (after trawelt.com's card reel: the middle card swaps, its neighbours slide) ----------
     root: [data-ticket]. Inside: [data-t-prev] [data-t-next] side buttons, [data-t-body] the card's middle,
     [data-t-foot] its foot, [data-t-step="-1|1"] arrows, [data-t-pause] the pause button, [data-t-count].
     opts.items, opts.body(item) -> html, opts.foot(item, i) -> html, opts.side(item) -> {label, img, alt},
     opts.auto: ms between swaps until the visitor touches the ticket (0: never). */
  function Ticket(root, opts) {
    this.root = root; this.o = opts; this.i = 0; this.n = opts.items.length;
    this.body = $("[data-t-body]", root); this.foot = $("[data-t-foot]", root);
    this.prev = $("[data-t-prev]", root); this.next = $("[data-t-next]", root);
    this.count = $("[data-t-count]", root); this.pauseBtn = $("[data-t-pause]", root);
    var self = this;
    $$("[data-t-step]", root).forEach(function (b) { b.addEventListener("click", function () { self.stop(); self.go(self.i + Number(b.getAttribute("data-t-step"))); }); });
    if (this.prev) this.prev.addEventListener("click", function () { self.stop(); self.go(self.i - 1); });
    if (this.next) this.next.addEventListener("click", function () { self.stop(); self.go(self.i + 1); });
    root.addEventListener("keydown", function (e) {
      if (e.target.closest("input, select, textarea")) return;
      if (e.key === "ArrowRight") { self.stop(); self.go(self.i + 1); }
      if (e.key === "ArrowLeft") { self.stop(); self.go(self.i - 1); }
    });
    root.addEventListener("focusin", function () { self.stop(); });
    root.addEventListener("pointerdown", function () { self.stop(); });
    if (this.pauseBtn) this.pauseBtn.addEventListener("click", function () { self.timer ? self.stop() : self.start(true); });
    this.paint(0, false);
    if (opts.auto && !reduced()) this.start(); /* the reel turns from load, as on trawelt.com, until the visitor touches it */
    else if (this.pauseBtn) this.pauseBtn.hidden = true;
  }
  Ticket.prototype.start = function (byHand) {
    var self = this; this.halt(); if (byHand) this.touched = false;
    this.timer = setInterval(function () {
      /* turn only while the ticket is on screen and the tab is in front, so nobody arrives mid-swap */
      var r = self.root.getBoundingClientRect();
      if (document.hidden || r.bottom < 0 || r.top > innerHeight) return;
      self.go(self.i + 1, true);
    }, this.o.auto);
    this.setPause(true);
  };
  Ticket.prototype.halt = function () { clearInterval(this.timer); this.timer = null; this.setPause(false); };
  Ticket.prototype.stop = function () { this.touched = true; this.halt(); };
  Ticket.prototype.setPause = function (running) {
    if (!this.pauseBtn) return;
    this.pauseBtn.setAttribute("aria-pressed", running ? "false" : "true");
    this.pauseBtn.setAttribute("aria-label", running ? "Pause the suites reel" : "Play the suites reel");
    this.pauseBtn.innerHTML = running
      ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9"/></svg>'
      : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.5 8z"/></svg>';
  };
  Ticket.prototype.go = function (i, auto) { this.paint(((i % this.n) + this.n) % this.n, true, i < this.i && !auto ? -1 : 1); };
  Ticket.prototype.select = function (id) { for (var k = 0; k < this.n; k++) if (this.o.items[k].id === id) { this.stop(); this.paint(k, true, k < this.i ? -1 : 1); return; } };
  Ticket.prototype.refresh = function () { this.foot.innerHTML = this.o.foot(this.o.items[this.i], this.i); if (this.o.onPaint) this.o.onPaint(this.o.items[this.i], this); };
  Ticket.prototype.paint = function (i, animate, dir) {
    var self = this, it = this.o.items[i];
    var swap = function () {
      self.i = i;
      self.body.innerHTML = self.o.body(it);
      self.foot.innerHTML = self.o.foot(it, i);
      [[self.prev, i - 1], [self.next, i + 1]].forEach(function (p) {
        if (!p[0]) return;
        var s = self.o.side(self.o.items[((p[1] % self.n) + self.n) % self.n]);
        p[0].innerHTML = '<span class="ticket-side__label">' + esc(s.label) + '</span><span class="ticket-side__media"><img src="' + s.img + '" alt="" width="600" height="400" loading="lazy"></span>';
        p[0].setAttribute("aria-label", (p[1] < i ? "Previous: " : "Next: ") + s.label);
      });
      if (self.count) self.count.textContent = (i + 1) + " / " + self.n;
      if (self.o.onPaint) self.o.onPaint(it, self);
    };
    if (!animate || reduced() || !this.body.animate) { this.tok = (this.tok || 0) + 1; swap(); return; }
    dir = dir || 1;
    var out = { transform: "translateX(" + (-28 * dir) + "px)", opacity: 0 }, inn = { transform: "translateX(" + (28 * dir) + "px)", opacity: 0 };
    /* the card's middle slides; the neighbours only fade, so they never leave their columns */
    var moving = [this.body, this.prev, this.next].filter(Boolean);
    var fadeOut = { opacity: 0 }, fadeIn = { opacity: 0 };
    var anims = moving.map(function (el, k) { return el.animate([{ transform: "none", opacity: 1 }, k ? fadeOut : out], { duration: 220, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" }); });
    /* the latest choice wins: a swap still on its way is dropped */
    var tok = this.tok = (this.tok || 0) + 1;
    setTimeout(function () {
      if (tok !== self.tok) return;
      swap();
      moving.forEach(function (el, k) {
        anims[k].cancel();
        el.animate([k ? fadeIn : inn, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)", delay: k * 40, fill: "backwards" });
      });
      var img = $("img", self.body);
      if (img) img.animate([{ transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" });
    }, 220);
  };

  /* ---------- the stay fields (arrival, departure, guests) ---------- */
  function stayFields(root) {
    var a = $("[name=checkin]", root), b = $("[name=checkout]", root), g = $("[name=adults]", root);
    var today = iso(new Date());
    a.min = today; b.min = iso(addDays(new Date(), 1));
    a.addEventListener("change", function () {
      if (!a.value) return;
      var next = iso(addDays(parseIso(a.value), 1));
      b.min = next;
      if (!b.value || b.value <= a.value) b.value = iso(addDays(parseIso(a.value), 2));
    });
    return {
      get: function () { return { checkin: a.value, checkout: b.value, adults: Number(g.value) || 2 }; },
      on: function (fn) { [a, b, g].forEach(function (el) { el.addEventListener("change", fn); }); }
    };
  }

  window.KLM = { C: C, SUITES: SUITES, ALTS: ALTS, EXTRAS: EXTRAS, $: $, $$: $$, esc: esc, iso: iso, addDays: addDays, parseIso: parseIso, nights: nights,
    money: money, longDate: longDate, wa: wa, fetchPrices: fetchPrices, fromPrice: fromPrice, stayPrice: stayPrice, bookingUrl: bookingUrl, Ticket: Ticket, stayFields: stayFields };
})();
