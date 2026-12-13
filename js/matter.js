/* "The page is matter": a temperature dial. Cold = rigid lattice, warm = liquid wave, hot = a gas of letters.
   Headings are split into letters the first time the dial is touched, so the default page is untouched.
   Uses individual CSS transform properties (translate / rotate), so it never clashes with other effects. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $$ = function (s) { return Array.prototype.slice.call(doc.querySelectorAll(s)); };
  var KEY = "sr-temp";
  function load() { try { var v = parseFloat(sessionStorage.getItem(KEY)); return isFinite(v) ? Math.max(0, Math.min(100, v)) : 0; } catch (e) { return 0; } }
  function save(v) { try { sessionStorage.setItem(KEY, String(v)); } catch (e) {} }

  /* ---------- dial ---------- */
  var box = doc.createElement("div");
  box.className = "temp";
  box.innerHTML = '<div class="temp-row"><span class="temp-state">Solid</span><span class="temp-k">200 K</span></div>' +
    '<input type="range" min="0" max="100" step="1" value="0" aria-label="Temperature: solid, liquid or gas">' +
    '<div class="temp-scale"><span>Solid</span><span>Liquid</span><span>Gas</span></div>';
  doc.body.appendChild(box);
  var range = box.querySelector("input"), stateEl = box.querySelector(".temp-state"), kEl = box.querySelector(".temp-k");

  /* ---------- units that move ---------- */
  var units = [], split = false;
  function rnd(i, k) { var x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }
  function splitLetters() {
    if (split) return; split = true;
    $$(".wm > span").forEach(function (span) {
      if (span.children.length) return;
      var txt = span.textContent; span.textContent = "";
      txt.split("").forEach(function (c) {
        if (c === "­") { span.appendChild(doc.createTextNode(c)); return; }
        var s = doc.createElement("span"); s.className = "pc"; s.textContent = c; span.appendChild(s);
      });
    });
    var els = $$(".pc").concat($$("h1.kin .ch"), $$(".tile .n, .plate .num b, .era .yr"));
    units = els.map(function (el, i) { return { el: el, i: i, ox: 0, oy: 0, or: 0, p: [rnd(i, 1) * 6.28, rnd(i, 2) * 6.28, rnd(i, 3) * 6.28, rnd(i, 4) * 6.28], f: [0.25 + rnd(i, 5) * 0.5, 0.2 + rnd(i, 6) * 0.5, 0.15 + rnd(i, 7) * 0.4] }; });
    dispatchEvent(new Event("resize")); // let the type-fitting and hero figure re-measure
  }

  /* ---------- state ---------- */
  var target = 0, cur = 0, raf = 0, px = -9999, py = -9999;
  function sm(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function label(v) { return v < 33 ? "Solid" : v < 66 ? "Liquid" : "Gas"; }
  function paint(v) {
    stateEl.textContent = label(v); kEl.textContent = Math.round(200 + v * 8) + " K";
    range.style.setProperty("--p", v + "%");
    root.setAttribute("data-phase", label(v).toLowerCase());
  }
  if (fine) addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; }, { passive: true });

  function frame(now) {
    raf = 0;
    cur += (target - cur) * 0.07;
    if (Math.abs(target - cur) < 0.05) cur = target;
    var t = now / 1000, vh = innerHeight;
    var vib = 1.8 * sm(0, 26, cur) * (1 - 0.85 * sm(30, 55, cur));
    var wave = 18 * sm(26, 48, cur) * (1 - 0.5 * sm(64, 88, cur));
    var drift = 130 * sm(62, 100, cur);
    var push = fine ? sm(20, 60, cur) * 80 : 0, R = 170;
    var rects = units.map(function (u) { return u.el.getBoundingClientRect(); });
    for (var k = 0; k < units.length; k++) {
      var u = units[k], r = rects[k];
      if (r.bottom < -400 || r.top > vh + 400) continue;
      var cx = r.left + r.width / 2 - u.ox, cy = r.top + r.height / 2 - u.oy;
      var tx = vib * Math.sin(t * 41 + u.p[0]), ty = vib * Math.sin(t * 37 + u.p[1]), tr = vib * 0.4 * Math.sin(t * 29 + u.p[2]);
      if (wave > 0.2) {
        ty += wave * Math.sin(t * 1.9 + cx * 0.012 + cy * 0.004);
        tx += wave * 0.4 * Math.sin(t * 1.3 + u.p[2] + cy * 0.01);
        tr += wave * 0.16 * Math.sin(t * 1.7 + cx * 0.01);
      }
      if (drift > 0.5) {
        tx += drift * Math.sin(t * u.f[0] + u.p[0]) * Math.cos(t * 0.17 + u.p[3]);
        ty += drift * 0.8 * Math.sin(t * u.f[1] + u.p[1]);
        tr += drift * 0.3 * Math.sin(t * u.f[2] + u.p[2]);
      }
      if (push > 1) {
        var dx = cx - px, dy = cy - py, d = Math.hypot(dx, dy);
        if (d < R && d > 0.1) { var f = Math.pow(1 - d / R, 2) * push; tx += dx / d * f; ty += dy / d * f; }
      }
      u.ox += (tx - u.ox) * 0.16; u.oy += (ty - u.oy) * 0.16; u.or += (tr - u.or) * 0.16;
      u.el.style.translate = u.ox.toFixed(1) + "px " + u.oy.toFixed(1) + "px";
      u.el.style.rotate = u.or.toFixed(1) + "deg";
    }
    if (cur === target && target === 0) { clear(); return; }
    raf = requestAnimationFrame(frame);
  }
  function clear() {
    units.forEach(function (u) { u.ox = u.oy = u.or = 0; u.el.style.translate = ""; u.el.style.rotate = ""; });
    root.classList.remove("heated");
  }
  function set(v, instant) {
    target = v; save(v); paint(v);
    if (v > 0) { splitLetters(); root.classList.add("heated"); if (instant) cur = v; if (!raf) raf = requestAnimationFrame(frame); }
    else if (!raf && cur > 0) raf = requestAnimationFrame(frame);
  }
  range.addEventListener("input", function () { set(+range.value); });
  stateEl.addEventListener("dblclick", function () { range.value = 0; set(0); });
  var v0 = load(); range.value = v0; paint(v0);
  if (v0 > 0) set(v0, true);
})();
