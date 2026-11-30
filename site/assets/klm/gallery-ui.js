/* Kasbah La Moun: a suite's gallery. A full-screen dialog with what the suite has (from "Suites Description") and
   every photograph of it, wide shots first; a tap opens a photograph large, with swipe, arrows and Escape.
   KLM.openGallery(suiteId, { book: url }) — data: window.KLM_GALLERY (gallery.js), photo paths relative to the site root. */
(function () {
  "use strict";
  var K = window.KLM, esc = K.esc, T = K.t;
  var root = (document.querySelector('meta[name="klm-root"]') || {}).content || "";
  var dlg, state = { id: null, list: [], i: 0 };

  function facts(s) {
    return [
      [T("f_size"), s.m2 + " m²"], [T("f_class"), T("cls_suite", { cls: s.cls })], [T("f_floor"), s.floor], [T("f_view"), s.view], [T("f_bath"), s.bath],
      [T("f_beds"), s.beds + (s.twin ? T("twins") : "")], [T("f_terrace"), s.terrace ? (s.id === "amour" ? T("jacuzzi") : T("yes")) : T("no")],
      [T("f_touch"), s.note]
    ];
  }

  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "gal";
    dlg.setAttribute("aria-labelledby", "gal-h");
    dlg.innerHTML =
      '<div class="gal__bar"><div><p class="gal__eyebrow" data-g-sub></p><h2 id="gal-h" data-g-title></h2></div>' +
      '<div class="gal__actions"><a class="btn btn--primary" data-g-book target="_blank" rel="noopener">' + T("book_suite") + '</a>' +
      '<button class="gal__x" type="button" data-g-close aria-label="' + T("g_close") + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg></button></div></div>' +
      '<div class="gal__body"><dl class="gal__facts" data-g-facts></dl><ul class="gal__grid" data-g-grid></ul></div>' +
      '<div class="gal__view" data-g-view hidden>' +
      '<button class="gal__nav gal__nav--prev" type="button" data-g-step="-1" aria-label="' + T("g_prev") + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg></button>' +
      '<figure class="gal__stage" data-g-stage><img alt="" data-g-img></figure>' +
      '<button class="gal__nav gal__nav--next" type="button" data-g-step="1" aria-label="' + T("g_next") + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5"/></svg></button>' +
      '<div class="gal__count"><span data-g-count></span><button class="gal__back" type="button" data-g-back>' + T("g_all") + '</button></div></div>';
    document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      if (e.target.closest("[data-g-close]")) return close();
      if (e.target.closest("[data-g-back]")) return grid();
      var st = e.target.closest("[data-g-step]"); if (st) return show(state.i + Number(st.getAttribute("data-g-step")));
      var th = e.target.closest("[data-g-i]"); if (th) return view(Number(th.getAttribute("data-g-i")));
    });
    dlg.addEventListener("keydown", function (e) {
      var viewing = !dlg.querySelector("[data-g-view]").hidden;
      if (e.key === "Escape" && viewing) { e.preventDefault(); grid(); }
      if (viewing && e.key === "ArrowRight") show(state.i + 1);
      if (viewing && e.key === "ArrowLeft") show(state.i - 1);
    });
    dlg.addEventListener("close", function () { document.documentElement.classList.remove("gal-open"); });
    /* swipe in the large view */
    var x0 = null, stage = dlg.querySelector("[data-g-stage]");
    stage.addEventListener("pointerdown", function (e) { x0 = e.clientX; });
    stage.addEventListener("pointerup", function (e) { if (x0 == null) return; var dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(state.i + (dx < 0 ? 1 : -1)); });
  }

  /* the riad's shared spaces (facts from kasbahlamoun.com and the guest guide) */
  var SPACES = {
    patio: { title: "The patios", sub: "Three patios", facts: [["Palm patio", "A date palm in a round green-tiled fountain"], ["Glass-roof patio", "Armchairs around a tiled fireplace"], ["Garden", "Bamboo, banana trees and lanterns"]] },
    pool: { title: "Pool and terrace", sub: "Heated pool", facts: [["Pool", "Heated, between pink arcades"], ["Terrace", "Loungers, a dining room under arches"], ["Breakfast", "Included, served until noon"]] },
    spa: { title: "Hammam and spa", sub: "Private for two", facts: [["Hammam", "Traditional, 45 minutes, 400 MAD"], ["Massages", "From 500 MAD"], ["Signature ritual", "2 hours, 1,000 MAD"]] },
    salon: { title: "The salon", sub: "Library and fireplace", facts: [["Salon", "Leather armchairs by the fireplace"], ["Welcome", "Mint tea and pastries on arrival"], ["Wi-Fi", "In the whole riad"]] },
    night: { title: "The riad at night", sub: "Lanterns and the lit pool", facts: [["Dinner", "495 MAD a person, on reservation"], ["The patio", "Lit palm and fountain"], ["The pool", "Lit after sunset"]] }
  };
  var TD = window.KLM_DATA_I18N; if (TD && TD.spaces) Object.keys(TD.spaces).forEach(function (k) { SPACES[k] = TD.spaces[k]; });
  var label = function (id) { var s = K.SUITES.filter(function (x) { return x.id === id; })[0]; return s ? T("suite_name", { name: s.name }) : (SPACES[id] || {}).title || ""; };
  function open(id, opts) {
    var s = K.SUITES.filter(function (x) { return x.id === id; })[0], sp = SPACES[id];
    var list = (window.KLM_GALLERY || {})[id] || [];
    if ((!s && !sp) || !list.length) return;
    if (!dlg) build();
    state.id = id; state.list = list;
    dlg.querySelector("[data-g-title]").textContent = label(id);
    dlg.querySelector("[data-g-sub]").textContent = (s ? s.cls + " · " + s.ar : sp.sub) + " · " + T("g_photos", { n: list.length });
    dlg.querySelector("[data-g-facts]").innerHTML = (s ? facts(s) : sp.facts).map(function (f) { return "<div><dt>" + esc(f[0]) + "</dt><dd>" + esc(f[1]) + "</dd></div>"; }).join("");
    dlg.querySelector("[data-g-grid]").innerHTML = list.map(function (p, i) {
      return '<li' + (i === 0 ? ' class="is-lead"' : "") + '><button type="button" data-g-i="' + i + '" aria-label="' + T("g_open", { i: i + 1, n: list.length }) + '">' +
        '<img src="' + root + p.t + '" width="' + p.w + '" height="' + p.h + '" alt="' + esc(label(id)) + ", " + T("g_photo", { i: i + 1 }) + '" loading="' + (i < 6 ? "eager" : "lazy") + '" decoding="async"></button></li>';
    }).join("");
    var book = dlg.querySelector("[data-g-book]");
    if (opts && opts.book) { book.href = opts.book; book.hidden = false; } else book.hidden = true;
    grid();
    document.documentElement.classList.add("gal-open");
    if (!dlg.open) dlg.showModal();
    dlg.querySelector(".gal__body").scrollTop = 0;
  }
  function close() { if (dlg && dlg.open) dlg.close(); }
  function grid() {
    dlg.querySelector("[data-g-view]").hidden = true;
    dlg.querySelector(".gal__body").hidden = false;
    var b = dlg.querySelector('[data-g-i="' + state.i + '"]'); if (b) b.focus({ preventScroll: false });
  }
  function view(i) {
    dlg.querySelector(".gal__body").hidden = true;
    dlg.querySelector("[data-g-view]").hidden = false;
    show(i, true);
    dlg.querySelector("[data-g-step='1']").focus();
  }
  function show(i, first) {
    var n = state.list.length; i = ((i % n) + n) % n; state.i = i;
    var p = state.list[i], img = dlg.querySelector("[data-g-img]");
    img.src = root + p.l; img.alt = label(state.id) + ", " + T("g_photo_of", { i: i + 1, n: n });
    dlg.querySelector("[data-g-count]").textContent = (i + 1) + " / " + n;
    if (!first && img.animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) img.animate([{ opacity: .4, transform: "scale(.985)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "ease-out" });
    [i + 1, i - 1].forEach(function (k) { var q = state.list[((k % n) + n) % n]; var pre = new Image(); pre.src = root + q.l; }); /* the neighbours load ahead */
  }

  K.openGallery = open;
  K.galleryCount = function (id) { return ((window.KLM_GALLERY || {})[id] || []).length; };
})();
