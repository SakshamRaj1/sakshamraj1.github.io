(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };

  /* ---------- nav sheet ---------- */
  var btn = $("#menuBtn"), sheet = $("#sheet");
  function setMenu(open) {
    if (!btn || !sheet) return;
    sheet.classList.toggle("open", open);
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "Close" : "Menu";
    doc.body.style.overflow = open ? "hidden" : "";
    if (open) { var f = $("a", sheet); f && f.focus(); } else { btn.focus(); }
  }
  if (btn) {
    btn.addEventListener("click", function () { setMenu(!sheet.classList.contains("open")); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet.classList.contains("open")) setMenu(false); });
  }

  /* ---------- scroll progress ---------- */
  var bar = $(".progress");
  function onScroll() {
    var h = root.scrollHeight - innerHeight;
    if (bar) bar.style.transform = "scaleX(" + (h > 0 ? scrollY / h : 0) + ")";
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- split headings into masked words ---------- */
  $$("[data-split]").forEach(function (el) {
    var i = 0;
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/), frag = doc.createDocumentFragment();
          parts.forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(doc.createTextNode(" ")); return; }
            var o = doc.createElement("span"), inn = doc.createElement("span");
            o.className = "wm"; o.setAttribute("aria-hidden", "true"); inn.style.setProperty("--i", i++); inn.textContent = w;
            o.appendChild(inn); frag.appendChild(o);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    })(el);
  });

  /* ---------- reveal ---------- */
  var targets = $$(".rv, [data-split], .scrawl");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (t) { io.observe(t); });
  } else { targets.forEach(function (t) { t.classList.add("in"); }); }

  /* ---------- count-up ---------- */
  function count(el) {
    var to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), suf = el.dataset.suffix || "", pre = el.dataset.prefix || "";
    if (reduce) { el.textContent = pre + to.toFixed(dec) + suf; return; }
    var t0 = null, d = 1400;
    (function step(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / d, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + (to * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }
  var cs = $$("[data-count]");
  if (!reduce && "IntersectionObserver" in window) cs.forEach(function (el) { el.textContent = (el.dataset.prefix || "") + (0).toFixed(+(el.dataset.dec || 0)) + (el.dataset.suffix || ""); });
  if ("IntersectionObserver" in window) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { count(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    cs.forEach(function (c) { co.observe(c); });
  } else { cs.forEach(count); }

  /* ---------- custom cursor + magnetic ---------- */
  if (fine && !reduce) {
    root.classList.add("has-cursor");
    var dot = doc.createElement("div"), ring = doc.createElement("div"), lab = doc.createElement("span");
    dot.className = "cur-dot"; ring.className = "cur-ring"; ring.appendChild(lab);
    doc.body.appendChild(dot); doc.body.appendChild(ring);
    var mx = -100, my = -100, rx = -100, ry = -100;
    addEventListener("pointermove", function (e) { mx = e.clientX; my = e.clientY; dot.style.transform = "translate(" + mx + "px," + my + "px)"; }, { passive: true });
    (function loop() {
      rx += (mx - rx) * 0.18; ry += (my - ry) * 0.18;
      ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(loop);
    })();
    doc.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest("[data-cursor],a,button,summary,input,textarea") : null;
      ring.classList.remove("hot", "label");
      if (!t) return;
      if (t.dataset && t.dataset.cursor) { lab.textContent = t.dataset.cursor; ring.classList.add("label"); }
      else ring.classList.add("hot");
    });

    $$("[data-magnetic]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * 0.28, y = (e.clientY - (r.top + r.height / 2)) * 0.4;
        el.style.transform = "translate(" + x + "px," + y + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }

  /* ---------- hero: letters thicken near the pointer ---------- */
  var kin = $("h1.kin"), letters = [], measured = false;
  if (kin) {
    $$(".w", kin).forEach(function (w) {
      var txt = w.textContent; w.textContent = "";
      txt.split("").forEach(function (c) {
        var s = doc.createElement("span"); s.className = "ch"; s.setAttribute("aria-hidden", "true"); s.textContent = c; w.appendChild(s); letters.push(s);
      });
    });
    if (reduce) {
      letters.forEach(function (s) { s.style.setProperty("--w", 800); });
    } else {
      var px = null, py = null, t0 = performance.now(), idle = true;
      kin.addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; idle = false; });
      kin.addEventListener("pointerleave", function () { idle = true; px = null; });
      var cache = [];
      function measure() {
        cache = letters.map(function (s) { var r = s.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
        measured = true;
      }
      addEventListener("resize", function () { measured = false; });
      addEventListener("scroll", function () { measured = false; }, { passive: true });
      (function frame(now) {
        if (!measured) measure();
        var t = (now - t0) / 1000;
        for (var i = 0; i < letters.length; i++) {
          var w;
          if (!idle && px !== null) {
            var dx = cache[i][0] - px, dy = (cache[i][1] - py) * 0.6, d = Math.sqrt(dx * dx + dy * dy);
            w = 150 + 750 * Math.max(0, 1 - d / 260);
          } else {
            // slow idle wave so touch screens (and still mice) feel alive
            w = 520 + 330 * Math.sin(t * 1.3 - i * 0.55);
          }
          letters[i].style.setProperty("--w", w.toFixed(0));
        }
        requestAnimationFrame(frame);
      })(performance.now());
    }
  }

  /* ---------- fit oversized type to the viewport (safe even if the webfont fails) ---------- */
  function fitAll() {
    $$(".display, .h2, .plate h2 [data-split]").forEach(function (el) {
      el.style.fontSize = "";
      var avail = el.clientWidth, max = 0;
      $$(".wm", el).forEach(function (w) { max = Math.max(max, w.getBoundingClientRect().width); });
      if (max > avail && avail > 0) el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * avail / max * 0.97).toFixed(1) + "px";
    });
    if (kin) {
      kin.style.fontSize = "";
      var prev = letters.map(function (s) { return s.style.getPropertyValue("--w"); });
      letters.forEach(function (s) { s.style.setProperty("--w", 900); });
      var avail = kin.clientWidth, max = 0;
      $$(".ln", kin).forEach(function (ln) {
        var pl = parseFloat(getComputedStyle(ln).paddingLeft) || 0;
        if (getComputedStyle(ln).whiteSpace === "nowrap") max = Math.max(max, ln.scrollWidth);
        else $$(".w", ln).forEach(function (w) { max = Math.max(max, w.getBoundingClientRect().width + pl); });
      });
      if (max > avail && avail > 0) kin.style.fontSize = (parseFloat(getComputedStyle(kin).fontSize) * avail / max * 0.97).toFixed(1) + "px";
      // Phones: the whole headline must fit in the first screen (intro text may sit below the fold).
      if (innerWidth <= 760) {
        for (var k = 0; k < 4; k++) {
          var top = kin.getBoundingClientRect().top + scrollY, room = innerHeight - top - 14, h = kin.offsetHeight;
          if (room > 80 && h > room) kin.style.fontSize = (parseFloat(getComputedStyle(kin).fontSize) * room / h * 0.98).toFixed(1) + "px"; else break;
        }
      }
      letters.forEach(function (s, i) { s.style.setProperty("--w", prev[i] || 800); });
      measured = false;
    }
  }
  var fitT; function queueFit() { clearTimeout(fitT); fitT = setTimeout(fitAll, 120); }
  addEventListener("resize", queueFit);
  fitAll();
  var revealed = false;
  function reveal() { if (revealed) return; revealed = true; fitAll(); root.classList.add("fitted"); }
  // Fonts are self-hosted and preloaded, so this resolves almost immediately.
  var fontWait = (doc.fonts && doc.fonts.load)
    ? Promise.race([doc.fonts.load('900 1em Archivo').catch(function () {}), new Promise(function (r) { setTimeout(r, 350); })])
    : Promise.resolve();
  fontWait.then(reveal);
  setTimeout(reveal, 600); // safety net
  // If a font arrives later than that, quietly re-fit.
  if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener("loadingdone", queueFit);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(queueFit);

  /* ---------- touch: animate project figures when they scroll into view ---------- */
  if (!fine && "IntersectionObserver" in window) {
    var ao = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("on", e.isIntersecting); }); }, { threshold: 0.55 });
    $$(".plate-art").forEach(function (a) { ao.observe(a); });
  }

  /* ---------- live Delhi clock ---------- */
  var clk = $("#clock");
  if (clk) {
    var fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });
    var tick = function () { clk.textContent = fmt.format(new Date()) + " IST"; };
    tick(); setInterval(tick, 20000);
  }

  /* ---------- page-leave fallback (browsers without View Transitions) ---------- */
  if (!doc.startViewTransition && !reduce) {
    doc.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname || /\.pdf$/i.test(u.pathname)) return;
      e.preventDefault(); doc.body.classList.add("leaving");
      setTimeout(function () { location.href = a.href; }, 240);
    });
    addEventListener("pageshow", function () { doc.body.classList.remove("leaving"); });
  }

  /* ---------- contact form -> Google Sheet via Apps Script ---------- */
  var form = $("#contactForm");
  if (form) {
    var out = $("#formStatus"), submit = $("button[type=submit]", form);
    var say = function (m, c) { out.textContent = m; out.className = "fstatus " + (c || ""); };
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.website.value) return; // honeypot
      if (!form.name.value.trim() || !form.email.value.trim() || !form.message.value.trim()) { say("Name, email and message are required.", "err"); return; }
      if (!/^\S+@\S+\.\S+$/.test(form.email.value.trim())) { say("That email address looks off.", "err"); return; }
      // Endpoint: data-endpoint on the <form> wins, otherwise js/config.js.
      var cfg = window.SITE_CONFIG, url = ((form.getAttribute("data-endpoint") || (cfg && cfg.FORM_ENDPOINT) || "") + "").trim(), why = "";
      if (!url) why = cfg ? "FORM_ENDPOINT is empty" : "js/config.js did not load or has a typo";
      else if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)) why = "endpoint is not a script.google.com URL";
      else if (/\/dev(\?.*)?$/.test(url)) why = "endpoint ends in /dev, use the /exec URL";
      if (why) {
        if (window.console) console.warn("[contact form] not sending:", why, "| SITE_CONFIG =", cfg, "| endpoint =", url);
        say("Form not connected yet (" + why + "). Please email sakshamraj1@gmail.com.", "err"); return;
      }

      // Classic hidden-iframe POST: works with Apps Script web apps (no CORS needed).
      var id = "hf" + Date.now();
      var iframe = doc.createElement("iframe"); iframe.name = id; iframe.hidden = true; iframe.title = "form target";
      var f = doc.createElement("form"); f.method = "POST"; f.action = url; f.target = id; f.hidden = true;
      var fields = { name: form.name.value.trim(), email: form.email.value.trim(), subject: form.subject.value.trim(), message: form.message.value.trim(), page: location.href };
      Object.keys(fields).forEach(function (k) { var i = doc.createElement("input"); i.type = "hidden"; i.name = k; i.value = fields[k]; f.appendChild(i); });
      submit.disabled = true; say("Sending…");
      var done = false, sent = false;
      var finish = function () {
        if (done) return; done = true;
        say("Sent. Thank you — I'll get back to you.", "ok"); form.reset(); submit.disabled = false;
        setTimeout(function () { iframe.remove(); f.remove(); }, 1500);
      };
      var go = function () { if (sent) return; sent = true; f.submit(); };
      // First load = the empty iframe itself (then we submit); the next load = the server's reply.
      iframe.addEventListener("load", function () { if (!sent) go(); else finish(); });
      doc.body.appendChild(f); doc.body.appendChild(iframe);
      setTimeout(go, 400);       // in case no initial load event fires
      setTimeout(finish, 12000); // reply can't be read cross-origin; stop waiting eventually
    });
  }
})();
