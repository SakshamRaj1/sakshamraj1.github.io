/* Hero figure: the five research interests as a small 3D "molecule" you can spin. Fits itself beside the headline.
   It measures the free space beside the headline and fits itself there, so it never overlaps the text.
   Desktop only (>= 1100px). Every statement shown comes from the CV. */
(function () {
  "use strict";
  var doc = document;
  var hero = doc.querySelector(".hero"), kin = doc.querySelector("h1.kin");
  if (!hero || !kin) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var fig = doc.createElement("figure");
  fig.className = "lab"; fig.hidden = true;
  fig.innerHTML =
    '<figcaption class="lab-cap mono"><span>Fig. 00 · Research interests</span><span>drag to rotate</span></figcaption>' +
    '<canvas role="img" aria-label="Interactive diagram: my five research interests (multi-hop retrieval, language models, NLP, cheminformatics, cybersecurity) drawn as atoms around my initials."></canvas>' +
    '<p class="lab-note">Hover an atom to see where it shows up in my work.</p>';
  hero.appendChild(fig);
  var canvas = fig.querySelector("canvas"), note = fig.querySelector(".lab-note"), ctx = canvas.getContext("2d");

  var nodes = [
    { id: "me", label: "SR", r: 24, p: [0, 0, 0], core: true, info: "<b>Saksham Raj</b> — the five atoms are the research interest areas listed in my CV." },
    { id: "mh", label: "Multi-hop retrieval", short: "Multi-hop", r: 16, p: [-0.9, -0.6, 0.5], info: "<b>Multi-Hop Retrieval</b> — SawLaw enforces multi-hop reasoning over a legal knowledge graph." },
    { id: "llm", label: "LLMs", r: 16, p: [0.9, -0.5, -0.4], info: "<b>Language Models</b> — Medivya (Gemini API, RAG) and SawLaw (LangGraph, LiteLLM)." },
    { id: "nlp", label: "NLP", r: 14, p: [0.95, 0.5, 0.45], info: "<b>NLP</b> — one of my listed research interest areas." },
    { id: "chem", label: "Cheminformatics", r: 16, p: [-0.2, 0.95, -0.7], info: "<b>Cheminformatics</b> — research internship at DES Pune University, where I built ChemSmileAI." },
    { id: "cyber", label: "Cybersecurity", r: 15, p: [-0.95, 0.4, -0.5], info: "<b>Cybersecurity</b> — Coursera course (University of Maryland) and a shortlisting for APCSIP-2026." }
  ];
  var edges = [["me", "mh"], ["me", "llm"], ["me", "nlp"], ["me", "chem"], ["me", "cyber"], ["mh", "llm"], ["llm", "nlp"]];
  var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
  fig.__nodes = nodes;

  var css = getComputedStyle(doc.documentElement);
  var C = {
    ink: css.getPropertyValue("--ink").trim() || "#101010",
    cobalt: css.getPropertyValue("--cobalt").trim() || "#2A2DFF",
    lime: css.getPropertyValue("--lime").trim() || "#CDFF3A",
    card: "#F4F1E4", paper: css.getPropertyValue("--paper").trim() || "#ECE8DB"
  };

  /* ---- real 3D: rotate the atoms in space, perspective-project, depth-sort ---- */
  var W = 0, H = 0, dpr = 1, ready = false, hover = null;
  var yaw = -0.5, pitch = 0.32, vyaw = 0, vpitch = 0, drag = null, F = 4.6;

  function sizeCanvas() {
    var r = canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ready = true; draw(0);
  }

  function project() {
    var S = Math.min(W * 0.3, H * 0.28), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    nodes.forEach(function (n) {
      var x = n.p[0], y = n.p[1], z = n.p[2];
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      var k = F / (F - z2);
      n.z = z2; n.k = k; n.x = W / 2 + x1 * S * k; n.y = H / 2 + y2 * S * k; n.rr = n.r * k * 0.82;
    });
  }

  function step(t) {
    if (drag) return;
    yaw += vyaw; pitch += vpitch; vyaw *= 0.94; vpitch *= 0.94;
    if (!reduce) { yaw += 0.0035; pitch += (0.32 + Math.sin(t / 2400) * 0.12 - pitch) * 0.02; }
    pitch = Math.max(-1.1, Math.min(1.1, pitch));
  }

  function draw(t) {
    if (!ready) return;
    project();
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    // ground ring that turns with the scene, gives the depth cue
    ctx.save(); ctx.translate(W / 2, H / 2 + Math.min(W, H) * 0.2); ctx.scale(1, Math.max(0.12, Math.sin(Math.abs(pitch)) * 0.9 + 0.1));
    ctx.beginPath(); ctx.arc(0, 0, Math.min(W, H) * 0.36, 0, 7); ctx.setLineDash([2, 7]); ctx.lineWidth = 1.4; ctx.strokeStyle = C.ink; ctx.globalAlpha = 0.45; ctx.stroke(); ctx.restore();
    ctx.setLineDash([]);
    var zs = nodes.slice().sort(function (a, b) { return a.z - b.z; });
    edges.forEach(function (e) {
      var a = byId[e[0]], b = byId[e[1]], hot = hover && (hover === a || hover === b);
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 2.4, ny = dx / d * 2.4;
      ctx.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.min(1, ((a.z + b.z) / 2 + 1) / 2));
      ctx.strokeStyle = hot ? C.cobalt : C.ink; ctx.lineWidth = hot ? 2.2 : 1.6;
      var dbl = e[0] !== "me";
      for (var k = dbl ? -1 : 0; k <= (dbl ? 1 : 0); k += 2) {
        ctx.beginPath(); ctx.moveTo(a.x + nx * k, a.y + ny * k); ctx.lineTo(b.x + nx * k, b.y + ny * k); ctx.stroke();
      }
    });
    zs.forEach(function (n) {
      var on = hover === n, depth = Math.max(0, Math.min(1, (n.z + 1) / 2));
      var rad = n.rr + (on ? 3 : 0);
      ctx.globalAlpha = 0.5 + 0.5 * depth;
      ctx.beginPath(); ctx.ellipse(n.x + rad * 0.15, n.y + rad * 1.35, rad * 0.9, rad * 0.22, 0, 0, 7); ctx.fillStyle = "rgba(16,16,16,.18)"; ctx.fill(); // soft shadow
      ctx.beginPath(); ctx.arc(n.x, n.y, rad, 0, 7);
      ctx.fillStyle = n.core ? C.ink : (on ? C.lime : C.card); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = on ? C.cobalt : C.ink; ctx.stroke();
      if (!n.core) { ctx.beginPath(); ctx.arc(n.x - rad * 0.32, n.y - rad * 0.34, rad * 0.22, 0, 7); ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.fill(); } // highlight
      var fs = Math.round(10 + 2 * n.k);
      ctx.font = "500 " + fs + "px 'IBM Plex Mono', monospace"; ctx.textAlign = "center";
      if (n.core) { ctx.textBaseline = "middle"; ctx.fillStyle = C.paper; ctx.fillText(n.label, n.x, n.y + 1); return; }
      var txt = (W < 440 && n.short ? n.short : n.label).toUpperCase(), tw = ctx.measureText(txt).width;
      var x = Math.min(W - tw / 2 - 6, Math.max(tw / 2 + 6, n.x)), ly = n.y < H / 2 ? n.y - rad - 9 : n.y + rad + 17;
      ly = Math.max(14, Math.min(H - 8, ly));
      ctx.textBaseline = "alphabetic"; ctx.fillStyle = on ? C.cobalt : C.ink; ctx.fillText(txt, x, ly);
    });
    ctx.globalAlpha = 1;
  }

  var raf = 0, vis = true;
  function loop(t) { raf = 0; if (!vis || fig.hidden) return; step(t); draw(t); raf = requestAnimationFrame(loop); }
  function start() { if (reduce) { draw(0); return; } if (!raf && vis && !fig.hidden) raf = requestAnimationFrame(loop); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) start(); }).observe(fig);
  }

  /* ---- fit into the free space beside the headline ---- */
  function measure() {
    var probe = kin.cloneNode(true);
    probe.removeAttribute("aria-label"); probe.setAttribute("aria-hidden", "true"); probe.classList.add("kin-probe");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;margin:0;left:" + kin.offsetLeft + "px;top:" + kin.offsetTop +
      "px;width:" + kin.offsetWidth + "px;font-size:" + getComputedStyle(kin).fontSize;
    probe.querySelectorAll(".ch").forEach(function (c) { c.style.translate = ""; c.style.rotate = ""; });
    hero.appendChild(probe);
    var hr = hero.getBoundingClientRect(), lines = probe.querySelectorAll(".ln"), out = null;
    if (lines.length >= 2) {
      var maxR = 0;
      for (var i = 0; i < lines.length - 1; i++) {
        var last = lines[i].lastElementChild; if (!last) continue;
        maxR = Math.max(maxR, last.getBoundingClientRect().right - hr.left);
      }
      out = { maxRight: maxR, top: lines[0].getBoundingClientRect().top - hr.top, bottom: lines[lines.length - 1].getBoundingClientRect().top - hr.top };
    }
    hero.removeChild(probe);
    return out;
  }

  function place() {
    if (innerWidth < 1100) { fig.hidden = true; return; }
    var m = measure();
    if (!m) { fig.hidden = true; return; }
    var hw = hero.clientWidth, padR = parseFloat(getComputedStyle(hero).paddingRight) || 0;
    var right = hw - padR, left = m.maxRight + Math.max(28, hw * 0.02), w = Math.min(right - left, 500);
    left = right - w;
    var top = m.top + 6, h = Math.min(m.bottom - top - 30, w * 1.02);
    if (w < 280 || h < 250) { fig.hidden = true; return; }
    fig.style.cssText = "left:" + left.toFixed(1) + "px;top:" + top.toFixed(1) + "px;width:" + w.toFixed(1) + "px;height:" + h.toFixed(1) + "px";
    fig.hidden = false;
    sizeCanvas();
    requestAnimationFrame(function () { fig.classList.add("on"); });
    start();
  }

  var q = 0;
  function queue() { clearTimeout(q); q = setTimeout(place, 120); }
  addEventListener("resize", queue);
  addEventListener("load", queue);
  if ("ResizeObserver" in window) new ResizeObserver(queue).observe(kin);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(queue);
  queue();

  /* ---- pointer: drag anywhere to rotate, hover an atom for its note ---- */
  function pos(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function pick(p) {
    var best = null;
    nodes.forEach(function (n) { if (Math.hypot(p.x - n.x, p.y - n.y) <= n.rr + 9 && (!best || n.z > best.z)) best = n; });
    return best;
  }
  function show(n) { hover = n; if (n) note.innerHTML = n.info; if (reduce) draw(0); }
  canvas.addEventListener("pointermove", function (ev) {
    var p = pos(ev);
    if (drag) {
      var dx = p.x - drag.x, dy = p.y - drag.y; drag.x = p.x; drag.y = p.y;
      yaw += dx * 0.011; pitch = Math.max(-1.1, Math.min(1.1, pitch + dy * 0.008));
      vyaw = dx * 0.0012; vpitch = dy * 0.0008; if (reduce) draw(0); return;
    }
    var n = pick(p); if (n !== hover) show(n);
  });
  canvas.addEventListener("pointerdown", function (ev) { drag = pos(ev); canvas.setPointerCapture(ev.pointerId); canvas.style.cursor = "grabbing"; });
  function up(ev) { drag = null; canvas.style.cursor = ""; try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {} }
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", function () { if (!drag) { hover = null; if (reduce) draw(0); } });
})();
