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
  /* the main photograph of a suite: its wide-angle shot where one exists (all but Paix), else its best room photo.
     size: "" (1600), "-m" (900), "-s" (600) */
  function photo(s, size) { return (s.id === "paix" ? s.img + "-a" : s.img + "-w") + (size || ""); }
  var ALTS = {
    paix: "Suite Paix: a 180 cm bed under a gold headboard, damask walls and tall curtained windows",
    harmonie: "Suite Harmonie from the door: the bed, a glass table and the grey damask wall",
    gratitude: "Suite Gratitude seen whole: a floral daybed, a carved table and the bed",
    lumiere: "Suite Lumière seen whole: the bed and, beside it, the freestanding bath",
    abondance: "Suite Abondance seen whole: a green headboard, a sofa and the alcove",
    clemence: "Suite Clémence seen whole: a violet sofa, the bed and a pink cabinet",
    amour: "Suite Amour seen whole: the lounge, a coffee table and the bed under a rose headboard",
    joie: "Suite Joie seen whole: a navy bed, an armchair and arched windows"
  };

  /* What a guest can add to a stay. Prices in MAD, as in the guest guide (guide/assets). */
  var EXTRAS = [
    { id: "dinner", name: "Dinner at the riad", img: "dinner", alt: "A table laid for dinner on the pool terrace, under a woven straw mirror", text: "A Moroccan dinner served on the terrace or in the patio, on reservation.", price: "495 MAD per person", unit: "person" },
    { id: "hammam", name: "Traditional hammam", img: "spa-hammam", alt: "The hammam's warm stone room lit by small candles", text: "Steam, black soap and a kessa glove scrub in the riad's private spa, 45 minutes.", price: "400 MAD per person", unit: "person" },
    { id: "ritual", name: "La Moun signature ritual", img: "spa-room", alt: "The spa's treatment room with a massage table, warm light and candles", text: "Hammam, ghassoul, body massage and a facial with a mineral mask, 2 hours.", price: "1,000 MAD per person", unit: "person" },
    { id: "transfer", name: "Airport transfer", img: "entrance", alt: "A curtained arch opening onto the riad's palm patio", text: "A private driver meets you at Marrakech Menara airport and drives you to the door.", price: "200 MAD a trip by day, 300 MAD from 8 pm", unit: "trip" }
  ];

  /* ---------- language: the suites' details, the add-ons and the descriptions in the page's language ---------- */
  var T = window.KLM_T || function (k) { return k; }, LANG = window.KLM_LANG || "en", TD = window.KLM_DATA_I18N;
  var LOCALE = { en: "en-GB", fr: "fr-FR", es: "es-ES", pt: "pt-PT" }[LANG] || "en-GB";
  var ROOT = (document.querySelector('meta[name="klm-root"]') || {}).content || "";
  if (TD) {
    SUITES.forEach(function (s) {
      s.floor = TD.floor[s.floor] || s.floor; s.bath = TD.bath[s.bath] || s.bath; s.beds = TD.beds[s.beds] || s.beds;
      s.view = TD.view[s.view] || s.view; s.note = TD.note[s.id] || s.note; if (TD.alt[s.id]) ALTS[s.id] = TD.alt[s.id];
    });
    EXTRAS.forEach(function (x) { var t = TD.extras[x.id]; if (t) { x.name = t.name; x.text = t.text; x.price = t.price; x.alt = t.alt; } });
  }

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
    var v = Math.round(n).toLocaleString(LOCALE).replace(/\u202f|\u00a0/g, "\u00a0");
    return sym === "MAD" ? v + " MAD" : (sym === "€" ? v + " €" : sym + v);
  }
  function longDate(s) { var d = parseIso(s); return d ? d.toLocaleDateString(LOCALE, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : s; }
  function shortDate(s) { var d = parseIso(s); return d ? d.toLocaleDateString(LOCALE, { day: "numeric", month: "long" }) : s; }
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
  /* The public "from" prices: the lowest nightly rate on the Octorate engine (prices?action=from), same shape as fetchPrices. */
  var fromCache = null;
  function fetchFrom() {
    if (!C.pricesApi) return Promise.reject(new Error("no-api"));
    if (fromCache) return fromCache;
    fromCache = fetch(C.pricesApi + "?action=from").then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error("from"); return j; }); });
    fromCache.catch(function () { fromCache = null; });
    return fromCache;
  }
  /* The lowest "from" price of all the suites. */
  function lowestFrom(payload) {
    var all = ((payload && payload.rooms) || []).map(function (r) { return fromPrice(payload, r.id); }).filter(function (v) { return v > 0; });
    return all.length ? Math.min.apply(null, all) : null;
  }
  /* Which suites are free for a stay, and their total, read live from the Octorate booking engine (prices?action=avail). */
  var availCache = {};
  function fetchAvailability(stay) {
    if (!C.pricesApi || !stay.checkin || !stay.checkout || stay.checkout <= stay.checkin) return Promise.reject(new Error("no-dates"));
    var key = stay.checkin + ":" + stay.checkout + ":" + (stay.adults || 2);
    if (availCache[key]) return availCache[key];
    var p = fetch(C.pricesApi + "?action=avail&checkin=" + stay.checkin + "&checkout=" + stay.checkout + "&pax=" + (stay.adults || 2))
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error("avail"); return j; }); });
    availCache[key] = p; p.catch(function () { delete availCache[key]; });
    return p;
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
      var lang = (document.documentElement.lang || "en").slice(0, 2);
      var u = C.octorateUrl.replace("{checkin}", stay.checkin || "").replace("{checkout}", stay.checkout || "")
        .replace("{adults}", stay.adults || 2).replace("{children}", stay.children || 0).replace("{lang}", lang);
      var room = suite && C.octorateRooms ? C.octorateRooms[suite.id] : null;
      if (room) u += "&room=" + room; /* the engine opens on this suite alone */
      return u.replace(/[?&][a-z]+=(?=&|$)/gi, "").replace(/\.xhtml&/, ".xhtml?"); /* no empty checkin=&checkout= */
    }
    var lines = [T("wa_book", { name: suite.name, cls: suite.cls })];
    if (stay.checkin && stay.checkout) lines.push(T("wa_dates", { a: longDate(stay.checkin), b: longDate(stay.checkout) }));
    if (stay.adults) lines.push(T("wa_guests", { n: stay.adults }));
    return wa(lines.join("\n"));
  }

  /* ---------- the reel (after trawelt.com's card reel) ----------
     Two tracks move as one: behind, a dimmed strip of every card running across the screen; in front, the ticket,
     whose window holds a second track of the same cards. One move slides both by one card (0.6 s, ease), so each card
     brightens as it crosses the ticket. The list repeats three times and jumps back silently, so the reel never ends.
     root: [data-ticket]. Inside: [data-t-strip] (optional), [data-t-window], [data-t-foot], [data-t-step="-1|1"],
     [data-t-pause], [data-t-count]. opts.items, opts.body(item) -> html, opts.foot(item, i) -> html,
     opts.side(item) -> {label, img}, opts.auto: ms between moves until the visitor touches the reel (0: never). */
  var MOVE_MS = 600, EASE = "cubic-bezier(.25,.1,.25,1)";
  function Ticket(root, opts) {
    var self = this;
    this.root = root; this.o = opts; this.n = opts.items.length;
    this.win = $("[data-t-window]", root); this.foot = $("[data-t-foot]", root);
    this.strip = $("[data-t-strip]", root); this.count = $("[data-t-count]", root); this.pauseBtn = $("[data-t-pause]", root);
    this.wtrack = document.createElement("div"); this.wtrack.className = "reel__wtrack";
    this.clip = document.createElement("div"); this.clip.className = "reel__clip"; this.clip.appendChild(this.wtrack);
    this.win.innerHTML = ""; this.win.appendChild(this.clip); /* the track slides inside the window's padding, never under it */
    /* the dimmed strip only exists where it shows (640 px and up): a phone never downloads its photographs */
    var wide = window.matchMedia ? matchMedia("(min-width: 640px)") : { matches: true };
    if (this.strip && !wide.matches) {
      var strip = this.strip; this.strip = null;
      if (wide.addEventListener) wide.addEventListener("change", function once() { if (!wide.matches || self.track) return; wide.removeEventListener("change", once); self.strip = strip; self.buildStrip(self.all); self.layout(); });
    }
    this.fill(opts.items);
    $$("[data-t-step]", root).forEach(function (b) { b.addEventListener("click", function () { self.stop(); self.to(self.pos + Number(b.getAttribute("data-t-step"))); }); });
    root.addEventListener("keydown", function (e) {
      if (e.target.closest("input, select, textarea")) return;
      if (e.key === "ArrowRight") { self.stop(); self.to(self.pos + 1); }
      if (e.key === "ArrowLeft") { self.stop(); self.to(self.pos - 1); }
    });
    /* drag: the cards follow the finger (or the mouse) and snap to the nearest card on release */
    var drag = null;
    this.win.addEventListener("pointerdown", function (e) {
      if (e.button > 0) return;
      clearTimeout(self.settleT); self.settle(); self.stop();
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, on: false, id: e.pointerId };
    });
    this.win.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; } /* a vertical scroll: let the page scroll */
        if (Math.abs(dx) < 8) return;
        drag.on = true; try { self.win.setPointerCapture(e.pointerId); } catch (err) {} self.root.classList.add("is-dragging");
      }
      drag.dx = dx; self.place(false, dx);
    });
    var release = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = drag; drag = null; self.root.classList.remove("is-dragging");
      if (!d.on) return;
      var v = d.dx / Math.max(1, performance.now() - d.t); /* px per ms */
      var step = Math.abs(d.dx) > self.ww * 0.22 || Math.abs(v) > 0.35 ? (d.dx < 0 ? 1 : -1) : 0;
      self.to(self.pos + step);
    };
    this.win.addEventListener("pointerup", release);
    this.win.addEventListener("pointercancel", release);
    this.win.addEventListener("click", function (e) { if (self.root.classList.contains("is-dragging")) e.preventDefault(); }, true);
    root.addEventListener("pointerenter", function () { self.hover = true; });
    root.addEventListener("pointerleave", function () { self.hover = false; });
    root.addEventListener("focusin", function (e) { if (!e.target.closest("[data-t-pause]")) self.stop(); });
    if (this.pauseBtn) this.pauseBtn.addEventListener("click", function () { self.timer ? self.stop() : self.start(true); });
    if (window.ResizeObserver) new ResizeObserver(function () { self.layout(); }).observe(root);
    this.layout(); this.settle();
    if (opts.auto && !reduced()) this.start();
    else if (this.pauseBtn) this.pauseBtn.hidden = true;
  }
  /* (re)fill the reel with a list of items (all the suites, or only those free on the chosen dates) */
  Ticket.prototype.fill = function (items, keepId) {
    var o = this.o, all = [], k, idx = 0;
    o.items = items; this.n = items.length;
    for (k = 0; k < 3 * this.n; k++) all.push(items[k % this.n]);
    this.all = all;
    this.wtrack.innerHTML = all.map(function (it) { return '<div class="reel__wcard">' + o.body(it) + "</div>"; }).join("");
    this.wcards = $$(".reel__wcard", this.wtrack);
    if (this.strip) this.buildStrip(all);
    items.forEach(function (it, j) { if (keepId && it.id === keepId) idx = j; });
    this.pos = this.n + idx; this.cur = -1;
    if (this.ww != null) { this.layout(); this.info(); }
  };
  Ticket.prototype.current = function () { return this.o.items[((this.pos % this.n) + this.n) % this.n]; };
  Ticket.prototype.buildStrip = function (all) {
    var self = this, opts = this.o;
    this.track = document.createElement("div"); this.track.className = "reel__track";
      this.track.innerHTML = all.map(function (it, j) {
        var s = opts.side(it);
        return '<button type="button" class="reel__card" tabindex="-1" data-at="' + j + '"><span class="reel__label">' + esc(s.label) + '</span><span class="reel__media"><img src="' + s.img + '" alt="" width="600" height="400" loading="lazy"></span></button>';
      }).join("");
      this.strip.innerHTML = ""; this.strip.appendChild(this.track);
      this.track.addEventListener("click", function (e) { var b = e.target.closest("[data-at]"); if (b) { self.stop(); self.to(Number(b.getAttribute("data-at"))); } });
  };
  Ticket.prototype.layout = function () {
    var w = this.clip.clientWidth;
    this.ww = w; this.wgap = 48;
    this.wtrack.style.gap = this.wgap + "px";
    this.wcards.forEach(function (c) { c.style.width = w + "px"; });
    if (this.track) {
      var ticket = $(".ticket", this.root);
      this.root.style.setProperty("--strip-top", (ticket.offsetTop + this.win.offsetTop + 2) + "px");
    }
    this.place(false);
  };
  Ticket.prototype.place = function (animate, drag) {
    var t = animate && !reduced() ? "transform " + MOVE_MS + "ms " + EASE : "none";
    drag = drag || 0;
    this.wtrack.style.transition = t;
    this.wtrack.style.transform = "translate3d(" + (-this.pos * (this.ww + this.wgap) + drag) + "px,0,0)";
    if (this.track) {
      var cs = getComputedStyle(this.track), card = parseFloat(cs.getPropertyValue("--card")) || 282, gap = parseFloat(cs.columnGap) || 56;
      var mid = this.strip.clientWidth / 2;
      this.track.style.transition = t;
      this.track.style.transform = "translate3d(" + (mid - this.pos * (card + gap) - card / 2 + drag * (card + gap) / (this.ww + this.wgap)) + "px,0,0)";
    }
    var self = this;
    this.wcards.forEach(function (c, j) {
      var on = j === self.pos; c.setAttribute("aria-hidden", on ? "false" : "true"); c.classList.toggle("is-on", on);
      if (self.moved && Math.abs(j - self.pos) <= 1) { var im = c.querySelector("img[loading=lazy]"); if (im) im.loading = "eager"; }
    });
  };
  /* back into the middle copy of the list, without a visible jump */
  Ticket.prototype.settle = function () {
    var p = this.pos;
    if (p < this.n) p += this.n; else if (p >= 2 * this.n) p -= this.n;
    if (p !== this.pos) { this.pos = p; this.place(false); void this.wtrack.offsetWidth; }
    this.info();
  };
  Ticket.prototype.info = function () {
    var i = ((this.pos % this.n) + this.n) % this.n;
    if (i === this.cur) return;
    this.cur = i;
    var it = this.o.items[i];
    if (this.count) this.count.textContent = (i + 1) + " / " + this.n;
    this.foot.innerHTML = this.o.foot(it, i);
    if (this.foot.animate && !reduced()) this.foot.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 360, easing: "ease-out" });
    if (this.o.onPaint) this.o.onPaint(it, this);
  };
  Ticket.prototype.to = function (p) {
    var self = this, d = p - this.pos;
    this.moved = true; /* from the first move on, the next photographs load ahead of the reel */
    clearTimeout(this.settleT);
    this.settle(); /* a move made mid-way starts from the middle copy */
    this.pos = Math.max(0, Math.min(3 * this.n - 1, this.pos + d));
    this.place(true);
    this.info();
    this.settleT = setTimeout(function () { self.settle(); }, reduced() ? 0 : MOVE_MS + 30);
  };
  Ticket.prototype.select = function (id) {
    var k; for (k = 0; k < this.n; k++) if (this.o.items[k].id === id) break;
    if (k === this.n) return;
    this.stop(); this.settle();
    var best = k + this.n, self = this;
    [k, k + this.n, k + 2 * this.n].forEach(function (c) { if (Math.abs(c - self.pos) < Math.abs(best - self.pos)) best = c; });
    this.to(best);
  };
  Ticket.prototype.refresh = function () { this.cur = -1; this.info(); };
  Ticket.prototype.start = function () {
    var self = this; this.halt();
    this.timer = setInterval(function () {
      /* only while the reel is on screen, the tab in front and the pointer elsewhere */
      var r = self.root.getBoundingClientRect();
      if (document.hidden || self.hover || r.bottom < 0 || r.top > innerHeight) return;
      self.to(self.pos + 1);
    }, this.o.auto);
    this.setPause(true);
  };
  Ticket.prototype.halt = function () { clearInterval(this.timer); this.timer = null; this.setPause(false); };
  Ticket.prototype.stop = function () { this.halt(); };
  Ticket.prototype.setPause = function (running) {
    if (!this.pauseBtn) return;
    this.pauseBtn.setAttribute("aria-pressed", running ? "false" : "true");
    this.pauseBtn.setAttribute("aria-label", running ? T("pause") : T("play"));
    this.pauseBtn.innerHTML = running
      ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9M11 3.5v9"/></svg>'
      : '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.2v9.6L12.5 8z"/></svg>';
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
    money: money, longDate: longDate, shortDate: shortDate, photo: photo, t: T, lang: LANG, root: ROOT, wa: wa, fetchPrices: fetchPrices, fetchFrom: fetchFrom, lowestFrom: lowestFrom, fetchAvailability: fetchAvailability, fromPrice: fromPrice, stayPrice: stayPrice, bookingUrl: bookingUrl, Ticket: Ticket, stayFields: stayFields };
})();
