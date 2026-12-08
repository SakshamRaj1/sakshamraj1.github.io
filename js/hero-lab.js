/* Hero figure: the five research interests as a small draggable "molecule".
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
    '<figcaption class="lab-cap mono"><span>Fig. 00 · Research interests</span><span>drag the atoms</span></figcaption>' +
    '<canvas role="img" aria-label="Interactive diagram: my five research interests (multi-hop retrieval, language models, NLP, cheminformatics, cybersecurity) drawn as atoms around my initials."></canvas>' +
    '<p class="lab-note">Hover an atom to see where it shows up in my work.</p>';
  hero.appendChild(fig);
  var canvas = fig.querySelector("canvas"), note = fig.querySelector(".lab-note"), ctx = canvas.getContext("2d");

  var nodes = [
    { id: "me", label: "SR", r: 24, core: true, info: "<b>Saksham Raj</b>  -> the five atoms are my research interest area." },
    { id: "mh", label: "Multi-hop retrieval", short: "Multi-hop", r: 16, info: "<b>Multi-Hop Retrieval</b>: SawLaw enforces multi-hop reasoning over a legal knowledge graph." },
    { id: "llm", label: "LLMs", r: 16, info: "<b>Language Models</b>: Medivya (Gemini API, RAG) and SawLaw (LangGraph, LiteLLM)." },
    { id: "nlp", label: "NLP", r: 14, info: "<b>NLP</b>: one of my research interest areas." },
    { id: "chem", label: "Cheminformatics", r: 16, info: "<b>Cheminformatics</b>: research internship at DES Pune University, where I built ChemSmileAI." },
    { id: "cyber", label: "Cybersecurity", r: 15, info: "<b>Cybersecurity</b>: Coursera course (University of Maryland) and a shortlisting for APCSIP-2026." }
  ];
  var edges = [["me", "mh"], ["me", "llm"], ["me", "nlp"], ["me", "chem"], ["me", "cyber"], ["mh", "llm"], ["llm", "nlp"]];
  var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
  fig.__nodes = nodes; // handy for debugging

  var css = getComputedStyle(doc.documentElement);
  var C = {
    ink: css.getPropertyValue("--ink").trim() || "#101010",
    cobalt: css.getPropertyValue("--cobalt").trim() || "#2A2DFF",
    lime: css.getPropertyValue("--lime").trim() || "#CDFF3A",
    card: "#F4F1E4", paper: css.getPropertyValue("--paper").trim() || "#ECE8DB"
  };

  var W = 0, H = 0, dpr = 1, ready = false, hover = null, drag = null;

  function sizeCanvas() {
    var r = canvas.getBoundingClientRect();
    if (r.width < 10 || r.height < 10) return;
    var nw = r.width, nh = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(nw * dpr); canvas.height = Math.round(nh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!ready) {
      W = nw; H = nh;
      nodes.forEach(function (n, i) {
        var a = ((i - 1) / (nodes.length - 1)) * Math.PI * 2 - Math.PI / 2;
        n.x = n.core ? W / 2 : W / 2 + Math.cos(a) * W * 0.3;
        n.y = n.core ? H / 2 : H / 2 + Math.sin(a) * H * 0.28;
        n.vx = n.vy = 0;
      });
      ready = true;
      if (reduce) settle();
    } else {
      var sx = nw / W, sy = nh / H;
      nodes.forEach(function (n) { n.x *= sx; n.y *= sy; });
      W = nw; H = nh;
      if (reduce) draw(0);
    }
  }

  function physics(t) {
    var L = Math.min(W, H) * 0.3, i, j, a, b, dx, dy, d, f;
    edges.forEach(function (e) {
      a = byId[e[0]]; b = byId[e[1]];
      dx = b.x - a.x; dy = b.y - a.y; d = Math.hypot(dx, dy) || 1;
      f = (d - L) * 0.012;
      a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f;
    });
    for (i = 0; i < nodes.length; i++) for (j = i + 1; j < nodes.length; j++) {
      a = nodes[i]; b = nodes[j];
      dx = b.x - a.x; dy = b.y - a.y; var d2 = dx * dx + dy * dy + 1; d = Math.sqrt(d2);
      f = 2200 / d2;
      a.vx -= dx / d * f; a.vy -= dy / d * f; b.vx += dx / d * f; b.vy += dy / d * f;
    }
    nodes.forEach(function (n, k) {
      if (n === drag) { n.vx = n.vy = 0; return; }
      n.vx += (W / 2 - n.x) * 0.0016; n.vy += (H / 2 - n.y) * 0.0016;
      if (!reduce && t) { n.vx += Math.sin(t / 1300 + k * 1.9) * 0.018; n.vy += Math.cos(t / 1700 + k * 2.3) * 0.018; }
      n.vx *= 0.9; n.vy *= 0.9; n.x += n.vx; n.y += n.vy;
      var m = n.r + 8;
      n.x = Math.max(m, Math.min(W - m, n.x));
      n.y = Math.max(n.r + 24, Math.min(H - n.r - 26, n.y));
    });
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = "round";
    edges.forEach(function (e) {
      var a = byId[e[0]], b = byId[e[1]], hot = hover && (hover === a || hover === b);
      var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, nx = -dy / d * 2.4, ny = dx / d * 2.4;
      ctx.strokeStyle = hot ? C.cobalt : C.ink; ctx.lineWidth = hot ? 2.2 : 1.6;
      var dbl = e[0] !== "me";
      for (var k = dbl ? -1 : 0; k <= (dbl ? 1 : 0); k += 2) {
        ctx.beginPath(); ctx.moveTo(a.x + nx * k, a.y + ny * k); ctx.lineTo(b.x + nx * k, b.y + ny * k); ctx.stroke();
      }
    });
    nodes.forEach(function (n, i) {
      var on = hover === n, pulse = reduce ? 0 : Math.sin(t / 700 + i) * 1;
      ctx.beginPath(); ctx.arc(n.x, n.y, n.r + pulse + (on ? 3 : 0), 0, 7);
      ctx.fillStyle = n.core ? C.ink : (on ? C.lime : C.card); ctx.fill();
      ctx.lineWidth = 2; ctx.strokeStyle = on ? C.cobalt : C.ink; ctx.stroke();
      ctx.font = "500 11px 'IBM Plex Mono', monospace"; ctx.textAlign = "center";
      if (n.core) { ctx.textBaseline = "middle"; ctx.fillStyle = C.paper; ctx.fillText(n.label, n.x, n.y + 1); return; }
      var txt = (W < 440 && n.short ? n.short : n.label).toUpperCase(), tw = ctx.measureText(txt).width;
      var x = Math.min(W - tw / 2 - 6, Math.max(tw / 2 + 6, n.x));
      ctx.textBaseline = "alphabetic"; ctx.fillStyle = on ? C.cobalt : C.ink;
      ctx.fillText(txt, x, n.y < H / 2 ? n.y - n.r - 9 : n.y + n.r + 17);
    });
  }

  function settle() { for (var k = 0; k < 260; k++) physics(0); draw(0); }

  var raf = 0, vis = true;
  function loop(t) { raf = 0; if (!vis || fig.hidden) return; physics(t); draw(t); raf = requestAnimationFrame(loop); }
  function start() { if (reduce) { if (ready) draw(0); return; } if (!raf && vis && !fig.hidden) raf = requestAnimationFrame(loop); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) start(); }).observe(fig);
  }

  /* ---- fit into the free space beside the headline ---- */
  function measure() {
    var probe = kin.cloneNode(true);
    probe.removeAttribute("aria-label"); probe.setAttribute("aria-hidden", "true"); probe.classList.add("kin-probe");
    probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;margin:0;left:" + kin.offsetLeft + "px;top:" + kin.offsetTop +
      "px;width:" + kin.offsetWidth + "px;font-size:" + getComputedStyle(kin).fontSize;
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

  /* ---- pointer ---- */
  function pos(ev) { var r = canvas.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
  function pick(p) {
    for (var i = nodes.length - 1; i >= 0; i--) if (Math.hypot(p.x - nodes[i].x, p.y - nodes[i].y) <= nodes[i].r + 9) return nodes[i];
    return null;
  }
  function show(n) { hover = n; if (n) note.innerHTML = n.info; if (reduce) draw(0); }
  canvas.addEventListener("pointermove", function (ev) {
    var p = pos(ev);
    if (drag) { drag.x = p.x; drag.y = p.y; if (reduce) draw(0); return; }
    var n = pick(p); if (n !== hover) show(n);
  });
  canvas.addEventListener("pointerdown", function (ev) {
    var n = pick(pos(ev)); if (n) { drag = n; show(n); canvas.setPointerCapture(ev.pointerId); }
  });
  function up(ev) { drag = null; try { canvas.releasePointerCapture(ev.pointerId); } catch (e) {} }
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointerleave", function () { if (!drag) { hover = null; if (reduce) draw(0); } });
})();
