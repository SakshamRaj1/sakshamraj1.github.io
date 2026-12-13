/* Depth effects: mouse-driven 3D tilt on cards, with their contents lifted off the surface.
   Mouse/pen only, skipped for reduced-motion. Purely visual, so nothing depends on it. */
(function () {
  "use strict";
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var MAX = 7; // degrees
  document.querySelectorAll(".tile, .plate-art").forEach(function (el) {
    var raf = 0, rx = 0, ry = 0;
    el.classList.add("tilt");
    function apply() { raf = 0; el.style.transform = "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateZ(0)"; }
    el.addEventListener("pointerenter", function () { el.style.transition = "transform .12s ease-out, opacity .8s"; el.classList.add("tilt-on"); });
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      ry = px * MAX * 2; rx = -py * MAX * 2;
      el.style.setProperty("--mx", (px + 0.5) * 100 + "%"); el.style.setProperty("--my", (py + 0.5) * 100 + "%");
      if (!raf) raf = requestAnimationFrame(apply);
    });
    el.addEventListener("pointerleave", function () {
      el.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1), opacity .8s";
      el.classList.remove("tilt-on"); rx = ry = 0; apply();
      setTimeout(function () { if (!el.classList.contains("tilt-on")) { el.style.transform = ""; el.style.transition = ""; } }, 650);
    });
  });
})();
