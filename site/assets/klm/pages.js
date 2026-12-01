/* Kasbah La Moun website, inner pages: the "from" price of a suite page, read from the live rates
   (the same as on the home page). currency.js then shows it in the visitor's currency. */
(function () {
  "use strict";
  function start() {
    var K = window.KLM; if (!K) return;
    var els = K.$$("[data-from-suite]"); if (!els.length) return;
    var today = new Date();
    K.fetchPrices({ from: K.iso(today), to: K.iso(K.addDays(today, K.C.fromWindowDays || 60)) }).then(function (p) {
      els.forEach(function (el) {
        var f = K.fromPrice(p, el.getAttribute("data-from-suite"));
        if (f) el.innerHTML = K.t("from_night", { p: K.money(f, p.currency) }) + "<br><small>" + K.esc(K.t("final_rate")) + "</small>";
      });
    }).catch(function () {});
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
