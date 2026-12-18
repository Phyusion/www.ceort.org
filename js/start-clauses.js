/* START Clauses page: hero weave and interactive figures.
   Figure 1 is an illustration of scale. Figures 2 and 3 report published
   values (Dilts et al. 2010; Cheng, Dietrich, and Dilts 2010); approval
   positions in Figure 2 are placed evenly for display. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(el);
    return el;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function num(n) { return Math.round(n).toLocaleString('en-US'); }
  function setOut(root, name, text) { $$('[data-out="' + name + '"]', root).forEach(function (n) { n.textContent = text; }); }
  function press(btns, on) { btns.forEach(function (b) { b.setAttribute('aria-pressed', b === on ? 'true' : 'false'); }); }
  function fitCanvas(cv) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return null;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: h };
  }
  function onVisible(el, cb, once) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        cb(e.isIntersecting);
        if (once && e.isIntersecting) io.disconnect();
      });
    }, { threshold: 0.15 });
    io.observe(el);
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  /* deterministic pseudo-random so the tangle is the same on every load */
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* ---------- Hero: 11 sponsors, 14 centers, one shared text ---------- */
  (function hero() {
    var cv = $('#scWeave'); if (!cv) return;
    var NS = 11, NC = 14, rand = rng(7), links = [];
    for (var i = 0; i < NS; i++) {
      for (var j = 0; j < NC; j++) {
        links.push({ s: i, c: j, jx: rand() * 2 - 1, jy: rand() * 2 - 1, ph: rand() * Math.PI * 2, sp: 0.4 + rand() * 0.8 });
      }
    }
    var pulses = [];
    for (var k = 0; k < 26; k++) pulses.push({ l: Math.floor(rand() * links.length), t: rand(), v: 0.0025 + rand() * 0.004 });
    var t0 = null, running = false, raf = null;
    /* cycle (seconds): tangle 2.6, merge 2.2, hold 3.8, release 1.6 */
    function mix(sec) {
      var c = sec % 10.2;
      if (c < 2.6) return 0;
      if (c < 4.8) return ease((c - 2.6) / 2.2);
      if (c < 8.6) return 1;
      return 1 - ease((c - 8.6) / 1.6);
    }
    function q(a, b, c, t) { var u = 1 - t; return u * u * a + 2 * u * t * b + t * t * c; }
    function frame(ms) {
      var f = fitCanvas(cv); if (!f) return;
      var ctx = f.ctx, W = f.w, H = f.h, sec = (ms || 0) / 1000;
      var m = reduce ? 1 : mix(sec);
      ctx.clearRect(0, 0, W, H);
      var xs = W * 0.12, xc = W * 0.88, hx = W * 0.5, hy = H * 0.5, top = H * 0.14, bot = H * 0.86;
      function sy(i) { return top + (bot - top) * (i + 1.5) / (NS + 2); }
      function cy(j) { return top + (bot - top) * (j + 0.5) / NC; }
      var pts = [];
      ctx.lineWidth = 1;
      for (var n = 0; n < links.length; n++) {
        var L = links[n], ax = xs, ay = sy(L.s), bx = xc, by = cy(L.c);
        var wob = reduce ? 0 : Math.sin(sec * L.sp + L.ph);
        var tx = (ax + bx) / 2 + L.jx * W * 0.2 + wob * W * 0.02, ty = (ay + by) / 2 + L.jy * H * 0.3 + wob * H * 0.03;
        var cx = tx + (hx - tx) * m, cyy = ty + (hy - ty) * m;
        pts.push([ax, ay, cx, cyy, bx, by]);
        var r = Math.round(143 + (206 - 143) * m), g = Math.round(169 + (193 - 169) * m), b = Math.round(208 + (99 - 208) * m);
        ctx.strokeStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + (0.16 + 0.1 * m) + ')';
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(cx, cyy, bx, by); ctx.stroke();
      }
      /* pulses: negotiation traffic, fading as the shared text takes over */
      if (!reduce) {
        for (var p = 0; p < pulses.length; p++) {
          var P = pulses[p], A = pts[P.l];
          P.t += P.v; if (P.t > 1) { P.t = 0; P.l = Math.floor(Math.random() * links.length); }
          var px = q(A[0], A[2], A[4], P.t), py = q(A[1], A[3], A[5], P.t);
          ctx.fillStyle = 'rgba(206,193,99,' + (0.85 - 0.55 * m) + ')';
          ctx.beginPath(); ctx.arc(px, py, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      /* nodes */
      ctx.fillStyle = 'rgba(203,218,236,.9)';
      for (var s2 = 0; s2 < NS; s2++) { ctx.beginPath(); ctx.arc(xs, sy(s2), 3.6, 0, Math.PI * 2); ctx.fill(); }
      for (var c2 = 0; c2 < NC; c2++) { ctx.beginPath(); ctx.rect(xc - 3.2, cy(c2) - 3.2, 6.4, 6.4); ctx.fill(); }
      /* the shared text */
      var R = Math.min(W, H) * 0.075 * (0.55 + 0.45 * m);
      ctx.globalAlpha = 0.25 + 0.75 * m;
      var glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, R * 3);
      glow.addColorStop(0, 'rgba(206,193,99,.35)'); glow.addColorStop(1, 'rgba(206,193,99,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(hx, hy, R * 3, 0, Math.PI * 2); ctx.fill();
      var dw = R * 1.25, dh = R * 1.6;
      ctx.fillStyle = 'rgba(26,26,46,.92)'; ctx.strokeStyle = '#CEC163'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.rect(hx - dw / 2, hy - dh / 2, dw, dh); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(206,193,99,.7)'; ctx.lineWidth = 1;
      for (var ln = 0; ln < 5; ln++) {
        var ly = hy - dh / 2 + dh * (0.22 + ln * 0.14);
        ctx.beginPath(); ctx.moveTo(hx - dw * 0.32, ly); ctx.lineTo(hx + dw * (ln === 4 ? 0.05 : 0.32), ly); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      /* labels */
      ctx.font = '500 ' + Math.max(9, Math.round(W * 0.017)) + 'px Cinzel, serif';
      ctx.fillStyle = 'rgba(185,185,194,.85)'; ctx.textAlign = 'center';
      ctx.fillText('11 SPONSORS', xs, top - 6);
      ctx.fillText('14 CENTERS', xc, top - 6);
    }
    function loop(ms) { if (t0 === null) t0 = ms; frame(ms - t0); if (running) raf = requestAnimationFrame(loop); }
    frame(0);
    window.addEventListener('resize', function () { if (!running) frame(0); });
    if (reduce) return;
    onVisible(cv, function (vis) {
      if (vis && !running) { running = true; raf = requestAnimationFrame(loop); }
      else if (!vis && running) { running = false; cancelAnimationFrame(raf); }
    });
  })();

  /* ---------- Figure 1: the multiplication problem ---------- */
  (function net() {
    var root = $('#scNet'); if (!root) return;
    var svg = $('svg', root), inputs = $$('input', root), segs = $$('[data-mode]', root);
    var mode = 'start';
    var X0 = 64, X1 = 496, HX = 280, HY = 200;
    function val(name) { return +$('input[name="' + name + '"]', root).value; }
    function ys(k, n) { return n === 1 ? HY : 40 + 320 * k / (n - 1); }
    function draw() {
      var n = val('n'), m = val('m'), a = val('a'), pairs = n * m, scratch = 6 * pairs;
      var open = mode === 'start' ? (6 - a) * pairs : scratch;
      clear(svg);
      var gl = svgEl('g', { 'class': 'sc-net-links' + (mode === 'start' ? ' is-start' : '') }, svg);
      for (var i = 0; i < n; i++) {
        for (var j = 0; j < m; j++) {
          var y1 = ys(i, n), y2 = ys(j, m), d;
          if (mode === 'start') d = 'M' + (X0 + 8) + ' ' + y1 + ' Q' + HX + ' ' + HY + ' ' + (X1 - 8) + ' ' + y2;
          else d = 'M' + (X0 + 8) + ' ' + y1 + ' L' + (X1 - 8) + ' ' + y2;
          svgEl('path', { d: d, 'class': 'sc-net-link' }, gl);
          if (mode === 'start' && a < 6 && (i * m + j) % 3 === 0) svgEl('path', { d: d, 'class': 'sc-net-open', style: 'opacity:' + ((6 - a) / 6).toFixed(2) }, gl);
          if (mode === 'scratch' && (i * m + j) % 3 === 0) svgEl('path', { d: d, 'class': 'sc-net-busy' }, gl);
        }
      }
      if (mode === 'start') {
        var hub = svgEl('g', { 'class': 'sc-net-hub', transform: 'translate(' + HX + ' ' + HY + ')' }, svg);
        svgEl('rect', { x: -26, y: -34, width: 52, height: 68, rx: 2 }, hub);
        for (var r = 0; r < 6; r++) {
          var filled = r < a;
          svgEl('line', { x1: -16, x2: r === 5 ? 6 : 16, y1: -20 + r * 8, y2: -20 + r * 8, 'class': filled ? 'is-set' : 'is-open' }, hub);
        }
        var t = svgEl('text', { x: 0, y: 50, 'text-anchor': 'middle', 'class': 'sc-net-hub-label' }, hub);
        t.textContent = 'START';
      }
      for (var s = 0; s < n; s++) svgEl('circle', { cx: X0, cy: ys(s, n), r: 6, 'class': 'sc-net-sponsor' }, svg);
      for (var c = 0; c < m; c++) svgEl('rect', { x: X1 - 5.5, y: ys(c, m) - 5.5, width: 11, height: 11, 'class': 'sc-net-center' }, svg);
      var l1 = svgEl('text', { x: X0, y: 20, 'text-anchor': 'middle', 'class': 'sc-net-label' }, svg); l1.textContent = 'SPONSORS';
      var l2 = svgEl('text', { x: X1, y: 20, 'text-anchor': 'middle', 'class': 'sc-net-label' }, svg); l2.textContent = 'CENTERS';

      setOut(root, 'n', n); setOut(root, 'm', m); setOut(root, 'a', a + ' of 6');
      setOut(root, 'pairs', num(pairs)); setOut(root, 'scratch', num(scratch)); setOut(root, 'open', num(open));
      root.classList.toggle('is-scratch', mode === 'scratch');
      if (mode === 'scratch') {
        setOut(root, 'read', 'Each of the ' + num(pairs) + ' agreements reconciles a sponsor template with a center template, ' + (n + m) + ' different starting documents in all, and every one of the six areas is argued in every agreement.');
      } else {
        setOut(root, 'read', 'Every agreement starts from one shared text. If ' + a + ' of the 6 areas are accepted as written, ' + num(open) + ' clause areas remain open across ' + num(pairs) + ' agreements, instead of ' + num(scratch) + '.');
      }
    }
    inputs.forEach(function (inp) { inp.addEventListener('input', draw); });
    segs.forEach(function (b) { b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); press(segs, b); draw(); }); });
    draw();
  })();

  /* ---------- Figure 2: 769 steps, 36 approvals ---------- */
  (function steps() {
    var root = $('#scSteps'); if (!root) return;
    var host = $('.sc-steps-field', root), btn = $('.sc-steps-play', root);
    var N = 769, NA = 36, approvals = {};
    for (var k = 0; k < NA; k++) approvals[Math.round((k + 0.5) * N / NA)] = true;
    var cv = document.createElement('canvas'); host.appendChild(cv);
    var shown = reduce ? N : 0, raf = null, start = null, DUR = 6500;
    function draw() {
      var W = host.clientWidth; if (!W) return;
      var cols = W < 420 ? 31 : 41, gap = W / cols, rows = Math.ceil(N / cols);
      cv.style.height = Math.round(rows * gap) + 'px';
      var f = fitCanvas(cv); if (!f) return;
      var ctx = f.ctx; ctx.clearRect(0, 0, f.w, f.h);
      var r = Math.max(1.6, gap * 0.24), seen = 0;
      for (var i = 0; i < N; i++) {
        var x = (i % cols + 0.5) * gap, y = (Math.floor(i / cols) + 0.5) * gap, on = i < shown, ap = approvals[i];
        if (ap && on) seen++;
        ctx.beginPath();
        if (ap) {
          ctx.fillStyle = on ? '#CEC163' : 'rgba(206,193,99,.22)';
          ctx.arc(x, y, r * 1.7, 0, Math.PI * 2);
        } else {
          ctx.fillStyle = on ? 'rgba(143,169,208,.9)' : 'rgba(143,169,208,.16)';
          ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
      }
      if (shown > 0 && shown < N) {
        var cx = (shown % cols + 0.5) * gap, cy2 = (Math.floor(shown / cols) + 0.5) * gap;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(cx, cy2, r * 2.4, 0, Math.PI * 2); ctx.stroke();
      }
      setOut(root, 'step', num(shown));
      setOut(root, 'appr', seen);
    }
    function tick(ms) {
      if (start === null) start = ms;
      var p = Math.min(1, (ms - start) / DUR);
      shown = Math.round(N * p);
      draw();
      if (p < 1) raf = requestAnimationFrame(tick); else { raf = null; btn.setAttribute('aria-pressed', 'false'); }
    }
    function play() {
      if (reduce) { shown = N; draw(); return; }
      if (raf) cancelAnimationFrame(raf);
      start = null; shown = 0; btn.setAttribute('aria-pressed', 'true');
      raf = requestAnimationFrame(tick);
    }
    btn.addEventListener('click', play);
    window.addEventListener('resize', draw);
    draw();
    onVisible(root, function (vis) { if (vis) play(); }, true);
  })();

  /* ---------- Figure 3: accrual odds by development time ---------- */
  (function odds() {
    var root = $('#scOdds'); if (!root) return;
    var svg = $('svg', root), segs = $$('[data-odds]', root);
    var D = [
      { k: 'Under 12 months', or: 2.15, read: 'Trials developed in under 12 months had 2.15 times the odds of reaching minimum accrual of trials developed in 12 to 18 months.' },
      { k: '12\u201318 months', or: 1, read: 'The reference group. Across all 419 trials studied, 37.9% failed to reach their minimum accrual.' },
      { k: 'Over 24 months', or: 0.40, read: 'Trials that took more than 24 months to develop had 0.40 times the odds of reaching minimum accrual: less than half.' }
    ];
    var X0 = 150, X1 = 530, LO = Math.log(0.25), HI = Math.log(4), sel = 0, narrow = false;
    function x(v) { return X0 + (Math.log(v) - LO) / (HI - LO) * (X1 - X0); }
    function draw() {
      narrow = svg.getBoundingClientRect().width < 460;
      X0 = narrow ? 24 : 150; X1 = narrow ? 470 : 530;
      svg.classList.toggle('is-narrow', narrow);
      clear(svg);
      [0.25, 0.5, 1, 2, 4].forEach(function (v) {
        svgEl('line', { x1: x(v), x2: x(v), y1: 18, y2: narrow ? 208 : 190, 'class': v === 1 ? 'sc-odds-ref' : 'sc-odds-grid' }, svg);
        var t = svgEl('text', { x: x(v), y: narrow ? 230 : 210, 'text-anchor': 'middle', 'class': 'sc-odds-tick' }, svg); t.textContent = v === 1 ? '1.0' : String(v);
      });
      var lt = svgEl('text', { x: x(1) - 8, y: 12, 'text-anchor': 'end', 'class': 'sc-odds-side' }, svg); lt.textContent = '\u2190 Lower odds';
      var rt = svgEl('text', { x: x(1) + 8, y: 12, 'class': 'sc-odds-side' }, svg); rt.textContent = 'Higher odds \u2192';
      D.forEach(function (d, i) {
        var y = narrow ? 70 + i * 62 : 44 + i * 56, on = i === sel;
        var g = svgEl('g', { 'class': 'sc-odds-row' + (on ? ' is-on' : '') + (d.or >= 1 ? ' is-up' : ' is-down') }, svg);
        var lab = svgEl('text', narrow ? { x: X0, y: y - 18, 'class': 'sc-odds-lab' } : { x: 0, y: y + 5, 'class': 'sc-odds-lab' }, g); lab.textContent = d.k;
        if (d.or === 1) svgEl('circle', { cx: x(1), cy: y, r: 6, 'class': 'sc-odds-dot' }, g);
        else {
          svgEl('rect', { x: Math.min(x(1), x(d.or)), y: y - 11, width: Math.abs(x(d.or) - x(1)), height: 22, rx: 1, 'class': 'sc-odds-bar' }, g);
        }
        var vt = svgEl('text', { x: d.or >= 1 ? x(d.or) + 8 : x(d.or) - 8, y: y + 5, 'text-anchor': d.or >= 1 ? 'start' : 'end', 'class': 'sc-odds-val' }, g);
        vt.textContent = d.or === 1 ? 'reference' : 'OR ' + d.or.toFixed(2);
        g.addEventListener('click', function () { pick(i); });
      });
      setOut(root, 'odds', D[sel].read);
    }
    function pick(i) { sel = i; press(segs, segs[i]); draw(); }
    segs.forEach(function (b, i) { b.addEventListener('click', function () { pick(i); }); });
    window.addEventListener('resize', draw);
    draw();
  })();

  /* ---------- Six areas: hexagon tied to the tabs ---------- */
  (function hex() {
    var svg = $('.sc-hex'); if (!svg) return;
    var tabs = $$('.sc-area-tabs [role="tab"]'), nodes = [];
    var C = 160, R = 112;
    var ring = [];
    for (var i = 0; i < 6; i++) { var a = -Math.PI / 2 + i * Math.PI / 3; ring.push([C + R * Math.cos(a), C + R * Math.sin(a)]); }
    svgEl('polygon', { points: ring.map(function (p) { return p.join(','); }).join(' '), 'class': 'sc-hex-edge' }, svg);
    var spokes = [];
    ring.forEach(function (p) { spokes.push(svgEl('line', { x1: C, y1: C, x2: p[0], y2: p[1], 'class': 'sc-hex-spoke' }, svg)); });
    var hub = svgEl('g', { 'class': 'sc-hex-hub' }, svg);
    svgEl('circle', { cx: C, cy: C, r: 38 }, hub);
    var ht = svgEl('text', { x: C, y: C + 5, 'text-anchor': 'middle' }, hub); ht.textContent = 'START';
    ring.forEach(function (p, k) {
      var g = svgEl('g', { 'class': 'sc-hex-node' }, svg);
      svgEl('circle', { cx: p[0], cy: p[1], r: 24 }, g);
      var t = svgEl('text', { x: p[0], y: p[1] + 5, 'text-anchor': 'middle' }, g); t.textContent = '0' + (k + 1);
      g.addEventListener('click', function () { if (tabs[k]) tabs[k].click(); });
      nodes.push(g);
    });
    function sync() {
      tabs.forEach(function (t, k) {
        var on = t.getAttribute('aria-selected') === 'true';
        nodes[k].classList.toggle('is-on', on);
        spokes[k].classList.toggle('is-on', on);
      });
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { setTimeout(sync, 0); }); t.addEventListener('keydown', function () { setTimeout(sync, 0); }); });
    setTimeout(sync, 0);
  })();

  /* ---------- Figure 4: the analysis pipeline ---------- */
  (function flow() {
    var root = $('#scFlow'); if (!root) return;
    var svg = $('svg', root), btns = $$('[data-stage]', root);
    var READ = [
      'Collect. Redacted final clinical trial agreements in use by 11 Life Sciences Consortium companies and 14 NCI-designated Cancer Centers: 78 in all.',
      'Sort. Third-party legal experts read each agreement and organized its terms into the six clause areas that traditionally caused negotiation delays.',
      'Converge. The analysis identified 45 clause concepts with convergence exceeding 67% similarity: the parties were already signing much the same terms.',
      'Draft. Model clauses built on that common ground were completed in 2008, reviewed by legal and operational teams, and published by NCI in 2009.'
    ];
    var LAB = ['78 agreements', '6 clause areas', '45 converging concepts', 'START Clauses'];
    var COLX = [130, 380, 630, 860];
    var g0 = svgEl('g', { 'class': 'sc-flow-col' }, svg), g1 = svgEl('g', { 'class': 'sc-flow-col' }, svg);
    var g2 = svgEl('g', { 'class': 'sc-flow-col' }, svg), g3 = svgEl('g', { 'class': 'sc-flow-col' }, svg);
    var wires = svgEl('g', { 'class': 'sc-flow-wires' }, svg);
    svg.insertBefore(wires, g0);
    var groups = [g0, g1, g2, g3];
    /* 78 documents: 13 x 6 */
    for (var i = 0; i < 78; i++) {
      var cx = COLX[0] - 96 + (i % 13) * 15, cy = 70 + Math.floor(i / 13) * 24;
      svgEl('rect', { x: cx, y: cy, width: 11, height: 15, rx: 1, 'class': 'sc-flow-doc', style: 'transition-delay:' + (i * 8) + 'ms' }, g0);
    }
    /* 6 areas */
    var AREAS = ['IP', 'Data', 'Indemnity', 'Injury', 'Confidentiality', 'Publication'];
    var areaY = [];
    AREAS.forEach(function (a, k) {
      var y = 52 + k * 38; areaY.push(y);
      svgEl('rect', { x: COLX[1] - 70, y: y - 13, width: 140, height: 26, rx: 2, 'class': 'sc-flow-area', style: 'transition-delay:' + (k * 70) + 'ms' }, g1);
      var t = svgEl('text', { x: COLX[1], y: y + 5, 'text-anchor': 'middle', 'class': 'sc-flow-area-t', style: 'transition-delay:' + (k * 70) + 'ms' }, g1); t.textContent = a;
      svgEl('path', { d: 'M' + (COLX[0] + 98) + ' ' + (82 + 60) + ' C' + (COLX[0] + 160) + ' 142 ' + (COLX[1] - 130) + ' ' + y + ' ' + (COLX[1] - 72) + ' ' + y, 'class': 'sc-flow-wire w1' }, wires);
    });
    /* 45 concepts: 9 x 5 */
    for (var c = 0; c < 45; c++) {
      svgEl('circle', { cx: COLX[2] - 72 + (c % 9) * 18, cy: 80 + Math.floor(c / 9) * 30, r: 6, 'class': 'sc-flow-dot', style: 'transition-delay:' + (c * 18) + 'ms' }, g2);
    }
    areaY.forEach(function (y) {
      svgEl('path', { d: 'M' + (COLX[1] + 72) + ' ' + y + ' C' + (COLX[1] + 130) + ' ' + y + ' ' + (COLX[2] - 140) + ' 140 ' + (COLX[2] - 84) + ' 140', 'class': 'sc-flow-wire w2' }, wires);
    });
    /* one document */
    var doc = svgEl('g', { 'class': 'sc-flow-final', transform: 'translate(' + COLX[3] + ' 140)' }, g3);
    svgEl('rect', { x: -44, y: -62, width: 88, height: 124, rx: 2 }, doc);
    for (var l = 0; l < 8; l++) svgEl('line', { x1: -30, x2: l === 7 ? 4 : 30, y1: -40 + l * 12, y2: -40 + l * 12 }, doc);
    svgEl('path', { d: 'M' + (COLX[2] + 96) + ' 140 L' + (COLX[3] - 50) + ' 140', 'class': 'sc-flow-wire w3' }, wires);
    /* column labels drawn in HTML so they stay legible on small screens */
    var labs = document.createElement('div'); labs.className = 'sc-flow-labels';
    LAB.forEach(function (t) { var s = document.createElement('span'); s.textContent = t; labs.appendChild(s); });
    svg.parentNode.insertBefore(labs, svg.nextSibling);
    var labEls = $$('span', labs);
    var stage = -1;
    function show(n) {
      stage = n;
      groups.forEach(function (g, k) { g.classList.toggle('is-in', k <= n); g.classList.toggle('is-cur', k === n); });
      labEls.forEach(function (s, k) { s.classList.toggle('is-in', k <= n); s.classList.toggle('is-cur', k === n); });
      $$('.w1', wires).forEach(function (w) { w.classList.toggle('is-in', n >= 1); });
      $$('.w2', wires).forEach(function (w) { w.classList.toggle('is-in', n >= 2); });
      $$('.w3', wires).forEach(function (w) { w.classList.toggle('is-in', n >= 3); });
      press(btns, btns[n]);
      setOut(root, 'stage', READ[n]);
    }
    btns.forEach(function (b, k) { b.addEventListener('click', function () { show(k); }); });
    show(reduce ? 3 : 0);
    if (!reduce) {
      onVisible(root, function (vis) {
        if (!vis) return;
        var k = 0;
        var timer = setInterval(function () { k++; if (k > 3) { clearInterval(timer); return; } show(k); }, 1900);
        btns.forEach(function (b) { b.addEventListener('click', function () { clearInterval(timer); }); });
      }, true);
    }
  })();

  /* ---------- START 1.0 and 2.0 ring ---------- */
  (function ring() {
    var root = $('#scRing'); if (!root) return;
    var svg = $('svg', root), vers = $$('[data-ver]', root);
    var CORE = [
      ['Intellectual Property', 'IP', 'Who owns an invention made during the trial, and who may license it?', 'Standardized language for ownership and licensing of inventions arising from clinical trials, with special considerations for investigator-initiated studies.'],
      ['Study Data', 'Study Data', 'Who collects, holds, shares, and analyzes the data the trial generates?', 'Clear terms for data collection, sharing, and analysis responsibilities between sponsors and investigators.'],
      ['Indemnification', 'Indemnity', 'When something goes wrong, which party bears the legal and financial risk?', 'A balanced approach to risk allocation between research institutions and pharmaceutical sponsors.'],
      ['Subject Injury', 'Injury', 'How are injuries to trial participants managed, and who pays for their care?', 'Guidelines for managing and compensating trial-related injuries to ensure participant protection.'],
      ['Confidentiality', 'Confidential', 'What information must stay private, for how long, and what may be shared?', 'Standardized provisions for protecting proprietary information while enabling necessary information exchange.'],
      ['Publication Rights', 'Publication', 'When and how may investigators publish the results?', 'A framework balancing academic freedom to publish with the sponsor\u2019s need to protect proprietary information.']
    ];
    var MODS = [
      ['Biological Sample Management', 'Biospecimens', 'Biospecimens are central to precision oncology and long-term translational research, so managing consent, storage, and future use introduces significant contractual complexity.', 'Standardized contractual clauses for biobanking, genomic data use, specimen tracking, and reconsent procedures.'],
      ['CRO Management', 'CROs', 'Contract research organizations play an integral role in trial execution, yet their involvement often complicates liability and oversight structures.', 'Templates for three-way agreements between sponsors, institutions, and CROs, including responsibilities, indemnification, and data handling.'],
      ['Platform and Basket Trial Governance', 'Platform Trials', 'Adaptive trials with multiple arms and sponsors raise challenges around shared infrastructure, amendment management, and IP ownership.', 'Governance language for platform protocols, joint sponsor agreements, amendment workflows, and shared data and IP use.'],
      ['Digital Health Integration', 'Digital Health', 'Remote monitoring, wearable devices, and eConsent platforms are increasingly integral to trial design, yet existing contracts rarely account for them.', 'Clauses for device performance standards, patient-generated data, cloud-based workflows, and digital privacy compliance.'],
      ['AI and Algorithmic Endpoints', 'AI Endpoints', 'AI-driven endpoints, diagnostics, and decision tools introduce new complexity in validation, explainability, and ownership.', 'Clauses for algorithm validation, retraining protocols, regulatory disclosure, and IP rights over AI-generated insights.'],
      ['Real-World Data and Secondary Use', 'Real-World Data', 'Trials that incorporate real-world data or evidence face uncertainty around ownership, reuse, and integration across sources.', 'Standardized terms for linking external datasets, managing reuse rights, and defining permissible analytics.'],
      ['Data Privacy and Cross-Border Transfer', 'Privacy', 'With more decentralized trials and global patient populations, navigating data localization laws and privacy compliance is increasingly difficult.', 'Data handling terms aligned with HIPAA, GDPR, and other relevant laws, including transfer protocols, encryption standards, and re-identification safeguards.'],
      ['Global Harmonization', 'Global', 'Cross-border trials often face conflicting legal norms on indemnity, insurance, IP, and data protection, stalling contract finalization.', 'Contractual language aligned with major international frameworks, such as GDPR, ICH, and EMA, to support multinational trials.']
    ];
    var items = [], ver = 2, sel = 12;
    function arc(r0, r1, a0, a1) {
      var p = function (r, a) { return (r * Math.cos(a)).toFixed(2) + ' ' + (r * Math.sin(a)).toFixed(2); };
      var big = a1 - a0 > Math.PI ? 1 : 0;
      return 'M' + p(r1, a0) + ' A' + r1 + ' ' + r1 + ' 0 ' + big + ' 1 ' + p(r1, a1) + ' L' + p(r0, a1) + ' A' + r0 + ' ' + r0 + ' 0 ' + big + ' 0 ' + p(r0, a0) + ' Z';
    }
    function build(list, r0, r1, kind, gap) {
      var g = svgEl('g', { 'class': 'sc-ring-' + kind }, svg), n = list.length, step = Math.PI * 2 / n;
      list.forEach(function (d, k) {
        var a0 = -Math.PI / 2 + k * step + gap, a1 = -Math.PI / 2 + (k + 1) * step - gap, am = (a0 + a1) / 2, rm = (r0 + r1) / 2;
        var seg = svgEl('g', { 'class': 'sc-ring-item', tabindex: '0', role: 'button', 'aria-label': (kind === 'core' ? 'Core area: ' : 'Module: ') + d[0] }, g);
        svgEl('path', { d: arc(r0, r1, a0, a1) }, seg);
        var words = d[1].split(' '), lines = words.length > 1 && d[1].length > 9 ? [words[0], words.slice(1).join(' ')] : [d[1]];
        var t = svgEl('text', { x: (rm * Math.cos(am)).toFixed(1), y: (rm * Math.sin(am) + 4 - (lines.length - 1) * 6).toFixed(1), 'text-anchor': 'middle' }, seg);
        lines.forEach(function (w, li) { var ts = svgEl('tspan', { x: (rm * Math.cos(am)).toFixed(1), dy: li ? 12 : 0 }, t); ts.textContent = w; });
        var idx = items.length;
        items.push({ el: seg, kind: kind, d: d });
        seg.addEventListener('click', function () { pick(idx); });
        seg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(idx); } });
      });
      return g;
    }
    build(CORE, 64, 118, 'core', 0.025);
    var outer = build(MODS, 126, 200, 'mod', 0.018);
    var hub = svgEl('g', { 'class': 'sc-ring-hub' }, svg);
    svgEl('circle', { cx: 0, cy: 0, r: 56 }, hub);
    var h1 = svgEl('text', { x: 0, y: -2, 'text-anchor': 'middle', 'class': 'sc-ring-hub-t' }, hub); h1.textContent = 'START';
    var h2 = svgEl('text', { x: 0, y: 18, 'text-anchor': 'middle', 'class': 'sc-ring-hub-v' }, hub);
    function visible() { return items.map(function (_, i) { return i; }).filter(function (i) { return ver === 2 || items[i].kind === 'core'; }); }
    function pick(i) {
      sel = i;
      var it = items[i];
      items.forEach(function (o, k) { o.el.classList.toggle('is-on', k === i); o.el.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      var core = it.kind === 'core';
      setOut(root, 'kind', core ? 'Core Area \u00b7 START 1.0 and 2.0' : 'New Module \u00b7 START 2.0');
      setOut(root, 'title', it.d[0]);
      setOut(root, 'why', it.d[2]);
      setOut(root, 'what', it.d[3]);
      $('.sc-ring-why span', root).textContent = core ? 'The question it settles' : 'Why it matters';
      $('.sc-ring-what span', root).textContent = core ? 'START language' : 'What it covers';
      root.classList.toggle('is-core', core);
    }
    function setVer(v) {
      ver = v;
      press(vers, vers[v - 1]);
      outer.classList.toggle('is-hidden', v === 1);
      $$('.sc-ring-item', outer).forEach(function (s) { s.setAttribute('tabindex', v === 1 ? '-1' : '0'); s.setAttribute('aria-hidden', v === 1 ? 'true' : 'false'); });
      h2.textContent = v === 1 ? '1.0 \u00b7 2009' : '2.0';
      if (v === 1 && items[sel].kind !== 'core') pick(0);
    }
    vers.forEach(function (b, k) { b.addEventListener('click', function () { setVer(k + 1); }); });
    $$('[data-step]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        var vis = visible(), pos = vis.indexOf(sel), d = +b.getAttribute('data-step');
        pick(vis[(pos + d + vis.length) % vis.length]);
      });
    });
    setVer(2);
    pick(10);
  })();
})();
