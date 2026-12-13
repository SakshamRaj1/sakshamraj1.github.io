/* Depth: 3D headline that follows the mouse, project plates that swing in space as you scroll,
   card tilt on hover. Mouse/pen only, skipped for reduced-motion. Purely visual. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var MAX = 7;
  var raf = 0;

  /* ---- hero: the headline lines sit at different depths and swing with the pointer ---- */
  var hero = doc.querySelector(".hero"), kin = doc.querySelector("h1.kin");
  var hx = 0, hy = 0, hTx = 0, hTy = 0;
  if (hero && kin) {
    root.classList.add("has3d");
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      hTx = ((e.clientX - r.left) / r.width - 0.5) * 2; hTy = ((e.clientY - r.top) / r.height - 0.5) * 2; kick();
    });
    hero.addEventListener("pointerleave", function () { hTx = hTy = 0; kick(); });
  }

  /* ---- projects: each plate swings as it crosses the screen ---- */
  var arts = Array.prototype.slice.call(doc.querySelectorAll(".plate-art")).map(function (el) {
    var o = { el: el, px: 0, py: 0, hov: false, flip: !!el.closest(".plate.flip"), num: el.closest(".plate-grid").querySelector(".num b") };
    el.classList.add("tilt3");
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(); o.px = (e.clientX - r.left) / r.width - 0.5; o.py = (e.clientY - r.top) / r.height - 0.5; o.hov = true; kick();
    });
    el.addEventListener("pointerleave", function () { o.hov = false; o.px = o.py = 0; kick(); });
    o.hx = 0; o.hy = 0; o.c = 0;
    return o;
  });
  addEventListener("scroll", kick, { passive: true });
  addEventListener("resize", kick);

  function frame() {
    raf = 0; var busy = false, vh = innerHeight;
    if (kin) {
      hx += (hTx - hx) * 0.1; hy += (hTy - hy) * 0.1;
      kin.style.transform = "rotateY(" + (hx * 8).toFixed(2) + "deg) rotateX(" + (-hy * 4).toFixed(2) + "deg)";
      if (Math.abs(hTx - hx) > 0.002 || Math.abs(hTy - hy) > 0.002) busy = true;
    }
    arts.forEach(function (o) {
      var r = o.el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) return;
      var c = Math.max(-1.3, Math.min(1.3, (r.top + r.height / 2 - vh / 2) / (vh / 2)));
      o.hx += ((o.hov ? o.px : 0) - o.hx) * 0.14; o.hy += ((o.hov ? o.py : 0) - o.hy) * 0.14;
      var ry = (o.flip ? 1 : -1) * c * 16 + o.hx * 14, rx = c * 9 - o.hy * 14, z = -Math.abs(c) * 90;
      o.el.style.transform = "perspective(1100px) translateZ(" + z.toFixed(1) + "px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg)";
      if (o.num) o.num.style.transform = "translateY(" + (c * -46).toFixed(1) + "px)";
      if (o.hov || Math.abs(o.hx) > 0.002 || Math.abs(o.hy) > 0.002) busy = true;
    });
    if (busy) raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  kick();

  /* ---- home tiles: tilt, with the number lifted off the surface ---- */
  doc.querySelectorAll(".tile").forEach(function (el) {
    var f = 0, rx = 0, ry = 0;
    el.classList.add("tilt");
    function apply() { f = 0; el.style.transform = "perspective(900px) rotateX(" + rx.toFixed(2) + "deg) rotateY(" + ry.toFixed(2) + "deg) translateZ(0)"; }
    el.addEventListener("pointerenter", function () { el.style.transition = "transform .12s ease-out, opacity .8s"; el.classList.add("tilt-on"); });
    el.addEventListener("pointermove", function (e) {
      var r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
      ry = px * MAX * 2; rx = -py * MAX * 2;
      el.style.setProperty("--mx", (px + 0.5) * 100 + "%"); el.style.setProperty("--my", (py + 0.5) * 100 + "%");
      if (!f) f = requestAnimationFrame(apply);
    });
    el.addEventListener("pointerleave", function () {
      el.style.transition = "transform .6s cubic-bezier(.2,.8,.2,1), opacity .8s";
      el.classList.remove("tilt-on"); rx = ry = 0; apply();
      setTimeout(function () { if (!el.classList.contains("tilt-on")) { el.style.transform = ""; el.style.transition = ""; } }, 650);
    });
  });
})();
