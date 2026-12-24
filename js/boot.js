/* The interface hides what it is about to reveal only while its scripts
   run. An error before the page has started (app.js marks it booted)
   drops the class, so what is written shows instead of a blank screen.
   A file, not inline in index.html, so the page's Content-Security-Policy
   can allow scripts from the page's own files only. */
document.documentElement.classList.add("js");
addEventListener("error", function () {
  if (!document.documentElement.hasAttribute("data-booted")) document.documentElement.classList.remove("js");
});

/* A phone gets ATLAS made for one (phone.html, docs/phone.md), everything else
   this page; each page sends the other's visitors across, before it has loaded
   anything heavy. A phone: touched, not pointed at, and its short side no wider
   than 500 px, however it is held. Without WebGL2 a phone stays on the desktop
   page, whose flat figure needs none; phone.html comes back to index.html?full
   if its drawing fails later, so that never goes round in a circle. */
(function () {
  var here = document.documentElement.getAttribute("data-page") === "phone", ask = location.search;
  var phone = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) <= 500 && typeof WebGL2RenderingContext === "function";
  if (/[?&]full\b/.test(ask)) phone = false;
  if (phone === here) return;
  window.stop();
  location.replace((phone ? "phone.html" : "index.html") + ask);
})();
