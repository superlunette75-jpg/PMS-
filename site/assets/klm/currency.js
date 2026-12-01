/* Kasbah La Moun website: prices shown in the visitor's currency.
   The riad's prices are in Moroccan dirhams (MAD). This script converts every "N MAD" written on a public page
   into euros, pounds or dollars at the day's rate, and lets the visitor choose. The riad still charges in MAD:
   the note under the suites says so, and the WhatsApp messages and the booking engine keep the dirhams.
   Rates: open.er-api.com (free, no key, updated once a day), kept 12 hours in the browser.
   Default: EUR on /fr/, /es/, /pt/; on the English page USD for US browsers, GBP for UK ones, else EUR.
   Not used on the agency area (agencies are quoted in MAD). */
(function () {
  "use strict";
  if (/\/agences\//.test(location.pathname)) return;
  var T = window.KLM_T || function (k) { return k; };
  var LANG = window.KLM_LANG || "en";
  var LOCALE = { en: "en-GB", fr: "fr-FR", es: "es-ES", pt: "pt-PT" }[LANG] || "en-GB";
  var CURS = ["EUR", "GBP", "USD", "MAD"];
  var KEY_CUR = "klm_cur", KEY_RATES = "klm_rates", TTL = 12 * 3600 * 1000;
  var AMOUNT = /(\d{1,3}(?:[   .,]\d{3})+|\d+)[   ]?MAD\b/g;
  var rates = null;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function defaultCur() {
    if (LANG !== "en") return "EUR";
    var nl = (navigator.language || "").toLowerCase();
    if (nl === "en-us") return "USD";
    if (nl === "en-gb") return "GBP";
    return "EUR";
  }
  var cur = store(KEY_CUR);
  if (CURS.indexOf(cur) < 0) cur = defaultCur();

  function fmt(mad) {
    if (cur === "MAD" || !rates || !rates[cur]) return null;
    var v = mad * rates[cur];
    try { return "≈ " + new Intl.NumberFormat(LOCALE, { style: "currency", currency: cur, maximumFractionDigits: 0 }).format(v); }
    catch (e) { return "≈ " + Math.round(v) + " " + cur; }
  }
  function madText(mad) { return Math.round(mad).toLocaleString(LOCALE).replace(/ | /g, " ") + " MAD"; }

  /* turn the "N MAD" inside one text node into <span class="cur" data-mad="N"> */
  function wrap(node) {
    var s = node.nodeValue; AMOUNT.lastIndex = 0;
    if (!AMOUNT.test(s)) return;
    AMOUNT.lastIndex = 0;
    var frag = document.createDocumentFragment(), last = 0, m;
    while ((m = AMOUNT.exec(s))) {
      if (m.index > last) frag.appendChild(document.createTextNode(s.slice(last, m.index)));
      var mad = Number(m[1].replace(/[^\d]/g, ""));
      var sp = document.createElement("span");
      sp.className = "cur"; sp.setAttribute("data-mad", mad); sp.setAttribute("data-orig", m[0]);
      paint(sp);
      frag.appendChild(sp); last = m.index + m[0].length;
    }
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  function paint(sp) {
    var mad = Number(sp.getAttribute("data-mad")), f = fmt(mad);
    sp.textContent = f || sp.getAttribute("data-orig");
    if (f) sp.title = madText(mad); else sp.removeAttribute("title");
  }
  function scan(root) {
    if (!root || root.nodeType === 3) { if (root && ok(root)) wrap(root); return; }
    if (root.nodeType !== 1 || skip(root)) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) if (ok(n)) list.push(n);
    list.forEach(wrap);
  }
  function skip(el) { return el.closest && el.closest("script,style,textarea,option,select,.cur,[data-noconv],head"); }
  function ok(t) { return t.nodeValue.indexOf("MAD") >= 0 && t.parentNode && !skip(t.parentNode); }
  function repaint() { Array.prototype.forEach.call(document.querySelectorAll(".cur"), paint); syncSelects(); }

  /* the chooser: under the suites heading and in the footer */
  function select() {
    var sel = document.createElement("select");
    sel.className = "cur-select"; sel.setAttribute("aria-label", T("cur_label"));
    CURS.forEach(function (c) { var o = document.createElement("option"); o.value = c; o.textContent = { EUR: "€ EUR", GBP: "£ GBP", USD: "$ USD", MAD: "MAD" }[c]; sel.appendChild(o); });
    sel.value = cur;
    sel.addEventListener("change", function () { cur = sel.value; store(KEY_CUR, cur); repaint(); });
    return sel;
  }
  function syncSelects() { Array.prototype.forEach.call(document.querySelectorAll(".cur-select"), function (s) { s.value = cur; }); }
  function mountChoosers() {
    var at = document.querySelector("[data-cur-line]") || document.querySelector(".suites-head");
    if (at && !at.querySelector(".cur-line")) {
      var p = document.createElement("p"); p.className = "cur-line";
      var l = document.createElement("span"); l.textContent = T("cur_label") + " ";
      var note = document.createElement("small"); note.className = "cur-note"; note.setAttribute("data-noconv", "");
      note.innerHTML = T("cur_note") + ' <a href="https://www.exchangerate-api.com" target="_blank" rel="noopener">' + T("cur_source") + "</a>";
      p.appendChild(l); p.appendChild(select()); p.appendChild(note); at.appendChild(p);
    }
    var legal = document.querySelector(".footer__legal");
    if (legal && !legal.querySelector(".cur-select")) legal.appendChild(select());
    var acts = document.querySelector(".nav__actions");
    if (acts && !acts.querySelector(".cur-select")) acts.appendChild(select());
  }

  function loadRates() {
    try { var c = JSON.parse(store(KEY_RATES) || "null"); if (c && Date.now() - c.t < TTL && c.r && c.r.EUR) { rates = c.r; return Promise.resolve(); } } catch (e) {}
    return fetch("https://open.er-api.com/v6/latest/MAD").then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.result === "success" && d.rates) { rates = { EUR: d.rates.EUR, GBP: d.rates.GBP, USD: d.rates.USD }; store(KEY_RATES, JSON.stringify({ t: Date.now(), r: rates })); }
    }).catch(function () {});
  }

  function start() {
    mountChoosers();
    scan(document.body);
    new MutationObserver(function (muts) {
      muts.forEach(function (m) {
        if (m.type === "characterData") { if (ok(m.target)) wrap(m.target); return; }
        Array.prototype.forEach.call(m.addedNodes, function (n) { scan(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    loadRates().then(repaint);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
