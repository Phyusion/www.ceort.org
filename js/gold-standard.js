/* CEO Cancer Gold Standard page: hero field and interactive figures.
   Pillars follow Towne et al., BMC Public Health 2015. Figure 2 is an
   illustrative self-check; Figure 3 bar positions are schematic; Figure 4
   pace is arithmetic on the stated Going for Gold goal. */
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
  function svgText(str, attrs, parent) { var t = svgEl('text', attrs, parent); t.textContent = str; return t; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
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
    }, { threshold: 0.2 });
    io.observe(el);
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  /* vertices of a five-pointed star, point up, radius 1 (outer) */
  function starPts(inner) {
    var p = [];
    for (var i = 0; i < 10; i++) {
      var r = i % 2 ? inner : 1, a = -Math.PI / 2 + i * Math.PI / 5;
      p.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return p;
  }

  var PILLARS = [
    { name: 'Tobacco', lead: 'Tobacco use remains the leading preventable cause of cancer. An employer controls two of the strongest levers against it: the air at work and the cost of quitting.',
      items: ['A tobacco-free workplace and campus', 'Cessation counseling and medication covered without cost barriers', 'Quit support extended to family members on the plan'],
      ev: 'In the 2015 study, support for tobacco cessation was already high at baseline and stayed high at follow-up.' },
    { name: 'Physical Activity', lead: 'Regular physical activity lowers the risk of several common cancers. Workplaces decide how much of the day people spend sitting.',
      items: ['Time, space, and encouragement to move during the workday', 'Fitness programs or facility access for employees', 'Leaders who take part and recognize participation'],
      ev: 'Physical activity was one of the five areas measured in the 2015 study of a pillar-based campaign.' },
    { name: 'Nutrition', lead: 'What is served and sold at work shapes what people eat every working day, for years.',
      items: ['Healthy choices in cafeterias, vending, and meetings', 'Nutrition education and counseling', 'Food policies that make the healthy option the easy one'],
      ev: 'Nutrition was one of the five areas measured in the 2015 study of a pillar-based campaign.' },
    { name: 'Early Detection', lead: 'For many cancers, finding disease early widens the options for treatment. Coverage, time off, and reminders decide whether people get screened.',
      items: ['Recommended screenings covered without cost sharing', 'Paid time to be screened', 'Education and reminders about when to screen'],
      ev: 'Perceived organizational values for prevention, screening, and early detection improved significantly within six months (p < .05).' },
    { name: 'Quality Care and Clinical Trials', lead: 'After a diagnosis, the quality of care and the chance to join a clinical trial depend heavily on what a health plan allows.',
      items: ['Access to high-quality cancer centers and second opinions', 'Coverage of, and information about, cancer clinical trials', 'Navigation and return-to-work support'],
      ev: 'Perceived support for accessing cancer treatment and clinical trials improved significantly within six months (p < .05).' }
  ];
  var SHORT = ['Tobacco', 'Activity', 'Nutrition', 'Detection', 'Care'];

  /* ---------- Hero: 500 points gather into the star ---------- */
  (function hero() {
    var cv = $('#gsField'); if (!cv) return;
    var N = 500, rand = rng(11), pts = [], star = starPts(0.42);
    /* target positions: spread along and inside the star */
    function inStar(x, y) {
      var c = false;
      for (var i = 0, j = 9; i < 10; j = i++) {
        var a = star[i], b = star[j];
        if (((a[1] > y) !== (b[1] > y)) && (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0])) c = !c;
      }
      return c;
    }
    for (var n = 0; n < N; n++) {
      var tx, ty;
      if (n < 190) {
        var e = n % 10, f = rand(), A = star[e], B = star[(e + 1) % 10];
        tx = A[0] + (B[0] - A[0]) * f; ty = A[1] + (B[1] - A[1]) * f;
      } else {
        do { tx = rand() * 2 - 1; ty = rand() * 2 - 1; } while (!inStar(tx, ty));
      }
      pts.push({ fx: rand(), fy: rand(), tx: tx, ty: ty, ph: rand() * 6.283, sp: 0.3 + rand() * 0.7, r: 0.8 + rand() * 1.3, edge: n < 190 });
    }
    function mix(sec) {
      var c = sec % 11;
      if (c < 2.4) return 0;
      if (c < 5) return ease((c - 2.4) / 2.6);
      if (c < 9.2) return 1;
      return 1 - ease((c - 9.2) / 1.8);
    }
    var running = false, raf = null;
    function frame(ms) {
      var f = fitCanvas(cv); if (!f) return;
      var ctx = f.ctx, W = f.w, H = f.h, sec = (ms || 0) / 1000;
      var m = reduce ? 1 : mix(sec);
      ctx.clearRect(0, 0, W, H);
      var cx = W * 0.5, cy = H * 0.53, R = Math.min(W, H) * 0.44;
      /* faint star outline */
      ctx.globalAlpha = 0.18 * m;
      ctx.strokeStyle = '#CEC163'; ctx.lineWidth = 1;
      ctx.beginPath();
      star.forEach(function (p, i) { var x = cx + p[0] * R, y = cy + p[1] * R; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
      ctx.globalAlpha = 1;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var wob = reduce ? 0 : Math.sin(sec * p.sp + p.ph) * 6;
        var fx = p.fx * W + wob, fy = p.fy * H + Math.cos(sec * p.sp * 0.8 + p.ph) * (reduce ? 0 : 6);
        var sx = cx + p.tx * R + wob * 0.15, sy = cy + p.ty * R;
        var x = fx + (sx - fx) * m, y = fy + (sy - fy) * m;
        ctx.fillStyle = p.edge ? 'rgba(217, 204, 133,' + (0.45 + 0.5 * m) + ')' : 'rgba(168, 192, 223,' + (0.35 + 0.3 * m) + ')';
        ctx.beginPath(); ctx.arc(x, y, p.r, 0, 6.283); ctx.fill();
      }
      if (running && !reduce) raf = requestAnimationFrame(frame);
    }
    onVisible(cv, function (vis) {
      if (vis && !running) { running = true; raf = requestAnimationFrame(frame); }
      else if (!vis) { running = false; if (raf) cancelAnimationFrame(raf); }
    });
    window.addEventListener('resize', function () { if (!running || reduce) frame(0); });
    frame(0);
  })();

  /* ---------- Figure 1: star of pillars ---------- */
  (function pillars() {
    var svg = $('#gsStar'), root = $('#gsPillars'); if (!svg || !root) return;
    var btns = $$('.gs-pillar-tabs button', root), nodes = [], cur = 0;
    var C = 200, R = 140, star = starPts(0.4);
    var poly = star.map(function (p) { return (C + p[0] * R).toFixed(1) + ',' + (C + p[1] * R).toFixed(1); }).join(' ');
    svgEl('circle', { cx: C, cy: C, r: 178, fill: 'none', stroke: '#D9D9DF', 'stroke-dasharray': '2 5' }, svg);
    svgEl('polygon', { points: poly, fill: 'rgba(206,193,99,.10)', stroke: '#A6922F', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, svg);
    var arm = svgEl('polygon', { 'class': 'gs-star-arm', points: '', fill: 'rgba(192,176,64,.38)', stroke: 'none' }, svg);
    svgText('GOLD', { x: C, y: C - 4, 'text-anchor': 'middle', 'class': 'gs-star-c1' }, svg);
    svgText('STANDARD', { x: C, y: C + 14, 'text-anchor': 'middle', 'class': 'gs-star-c2' }, svg);
    for (var i = 0; i < 5; i++) {
      var p = star[i * 2], x = C + p[0] * R, y = C + p[1] * R;
      var g = svgEl('g', { 'class': 'gs-star-node', tabindex: 0, role: 'button', 'aria-label': PILLARS[i].name, 'data-p': i }, svg);
      svgEl('circle', { cx: x, cy: y, r: 22, 'class': 'gs-star-dot' }, g);
      svgText('0' + (i + 1), { x: x, y: y + 4.5, 'text-anchor': 'middle', 'class': 'gs-star-n' }, g);
      var lx = C + p[0] * (R + 44), ly = C + p[1] * (R + 44) + 4;
      svgText(SHORT[i], { x: lx, y: Math.min(392, Math.max(14, ly)), 'text-anchor': p[0] > 0.3 ? 'start' : p[0] < -0.3 ? 'end' : 'middle', 'class': 'gs-star-l' }, g);
      nodes.push(g);
    }
    function set(k) {
      cur = k;
      press(btns, btns[k]);
      nodes.forEach(function (n, j) { n.classList.toggle('is-on', j === k); });
      var a = star[(k * 2 + 9) % 10], b = star[k * 2], c = star[k * 2 + 1];
      arm.setAttribute('points', [[0, 0], a, b, c].map(function (q) { return (C + q[0] * R).toFixed(1) + ',' + (C + q[1] * R).toFixed(1); }).join(' '));
      var P = PILLARS[k];
      $('#gsPNum').textContent = '0' + (k + 1);
      $('#gsPTitle').textContent = P.name;
      $('#gsPLead').textContent = P.lead;
      var ul = $('#gsPList'); clear(ul);
      P.items.forEach(function (t) { var li = document.createElement('li'); li.textContent = t; ul.appendChild(li); });
      $('#gsPEv').textContent = P.ev;
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(+b.getAttribute('data-p')); }); });
    nodes.forEach(function (n) {
      n.addEventListener('click', function () { set(+n.getAttribute('data-p')); });
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(+n.getAttribute('data-p')); } });
    });
    set(0);
  })();

  /* ---------- Figure 2: journey self-check ---------- */
  (function journey() {
    var box = $('#gsChecks'), svg = $('#gsRadar'); if (!box || !svg) return;
    var state = [], inputs = [];
    PILLARS.forEach(function (P, i) {
      state.push([0, 0, 0]);
      var fs = document.createElement('fieldset'); fs.className = 'gs-check-group';
      var lg = document.createElement('legend'); lg.innerHTML = '<span>0' + (i + 1) + '</span>' + P.name; fs.appendChild(lg);
      P.items.forEach(function (t, j) {
        var lab = document.createElement('label'); lab.className = 'gs-check';
        var inp = document.createElement('input'); inp.type = 'checkbox'; inp.setAttribute('data-i', i); inp.setAttribute('data-j', j);
        var s = document.createElement('span'); s.textContent = t;
        lab.appendChild(inp); lab.appendChild(s); fs.appendChild(lab);
        inp.addEventListener('change', function () { state[i][j] = inp.checked ? 1 : 0; draw(); });
        inputs.push(inp);
      });
      box.appendChild(fs);
    });
    var C = [210, 200], R = 135;
    function ang(i) { return -Math.PI / 2 + i * 2 * Math.PI / 5; }
    function pt(i, f) { return [C[0] + Math.cos(ang(i)) * R * f, C[1] + Math.sin(ang(i)) * R * f]; }
    function pstr(a) { return a.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' '); }
    [1 / 3, 2 / 3, 1].forEach(function (f) {
      svgEl('polygon', { points: pstr([0, 1, 2, 3, 4].map(function (i) { return pt(i, f); })), fill: f === 1 ? '#F6F6F8' : 'none', stroke: '#D9D9DF' }, svg);
    });
    for (var i = 0; i < 5; i++) {
      var e = pt(i, 1);
      svgEl('line', { x1: C[0], y1: C[1], x2: e[0], y2: e[1], stroke: '#D9D9DF' }, svg);
      var l = pt(i, 1.2);
      svgText(SHORT[i], { x: l[0], y: l[1] + 4, 'text-anchor': Math.abs(l[0] - C[0]) < 10 ? 'middle' : l[0] > C[0] ? 'start' : 'end', 'class': 'gs-radar-l' }, svg);
    }
    var shape = svgEl('polygon', { 'class': 'gs-radar-shape', points: pstr([0, 1, 2, 3, 4].map(function () { return C; })) }, svg);
    var dots = [0, 1, 2, 3, 4].map(function () { return svgEl('circle', { r: 4, cx: C[0], cy: C[1], 'class': 'gs-radar-dot' }, svg); });
    var STAGES = [[0, 'Starting'], [4, 'Building'], [9, 'Advancing'], [15, 'Sustaining']];
    function draw() {
      var fr = state.map(function (s) { return (s[0] + s[1] + s[2]) / 3; });
      var tot = state.reduce(function (a, s) { return a + s[0] + s[1] + s[2]; }, 0);
      var P = fr.map(function (f, i) { return pt(i, Math.max(f, 0.04)); });
      shape.setAttribute('points', pstr(P));
      dots.forEach(function (d, i) { d.setAttribute('cx', P[i][0]); d.setAttribute('cy', P[i][1]); });
      var st = 'Starting'; STAGES.forEach(function (s) { if (tot >= s[0]) st = s[1]; });
      $('#gsCount').textContent = tot;
      $('#gsStage').textContent = st;
      var lo = 0; fr.forEach(function (f, i) { if (f < fr[lo]) lo = i; });
      $('#gsNext').textContent = tot === 15
        ? 'Every example measure is in place. On a journey model, the work continues: sustain, measure, and extend to families and communities.'
        : tot === 0 ? 'Check the measures your organization already offers.'
        : 'Most room to grow: ' + PILLARS[lo].name.toLowerCase() + '.';
    }
    function setAll(v) {
      inputs.forEach(function (inp) { inp.checked = v; state[+inp.getAttribute('data-i')][+inp.getAttribute('data-j')] = v ? 1 : 0; });
      draw();
    }
    $('#gsAll').addEventListener('click', function () { setAll(true); });
    $('#gsNone').addEventListener('click', function () { setAll(false); });
    /* start with a plausible partial profile so the chart is not empty */
    [[0, 0], [0, 1], [3, 0], [3, 1], [1, 0], [4, 0]].forEach(function (q) {
      var inp = inputs[q[0] * 3 + q[1]]; inp.checked = true; state[q[0]][q[1]] = 1;
    });
    draw();
  })();

  /* ---------- Figure 3: evidence bars (schematic) ---------- */
  (function evidence() {
    var root = $('#gsEvRows'); if (!root) return;
    var W = { high: [84, 86], nr: [52, 52], up: [44, 72] };
    var rows = $$('.gs-ev-row', root);
    function reset() { rows.forEach(function (r) { $$('i', r).forEach(function (b) { b.style.width = '0%'; }); r.classList.remove('is-done'); }); }
    function play() {
      reset();
      rows.forEach(function (r, k) {
        var w = W[r.getAttribute('data-kind')], a = $('.gs-ev-a', r), b = $('.gs-ev-b', r);
        setTimeout(function () { a.style.width = w[0] + '%'; }, reduce ? 0 : 80 + k * 140);
        setTimeout(function () { b.style.width = w[1] + '%'; r.classList.add('is-done'); }, reduce ? 0 : 900 + k * 180);
      });
    }
    reset();
    onVisible(root, function (v) { if (v) play(); }, true);
    var btn = $('#gsEvPlay'); if (btn) btn.addEventListener('click', play);
  })();

  /* ---------- Reach: concentric circles ---------- */
  (function reach() {
    var svg = $('#gsRings'), root = $('#gsReach'); if (!svg || !root) return;
    var C = 260, RAD = [92, 168, 246], rand = rng(23), rings = [];
    var COPY = [
      { k: 'Circle 1', t: 'Employees', p: 'Benefits, policies, and workplace culture reach every person on the payroll directly: what is covered, what is easy to do, and what leaders expect.' },
      { k: 'Circle 2', t: 'Families', p: 'Coverage and education extend to spouses, partners, and dependents enrolled in the same plans, and habits formed at work travel home.' },
      { k: 'Circle 3', t: 'Communities', p: 'Accredited organizations carry the pillars into the places they operate. Going for Gold makes that outward reach deliberate, through HBCUs and minority-serving institutions.' }
    ];
    for (var i = 2; i >= 0; i--) {
      var g = svgEl('g', { 'class': 'gs-ring', 'data-r': i, tabindex: 0, role: 'button', 'aria-label': COPY[i].t }, svg);
      svgEl('circle', { cx: C, cy: C, r: RAD[i], 'class': 'gs-ring-c' }, g);
      var inner = i ? RAD[i - 1] + 10 : 18, n = [26, 60, 110][i];
      for (var d = 0; d < n; d++) {
        var a = rand() * 6.283, rr = inner + rand() * (RAD[i] - inner - 10);
        if (Math.abs(a - 4.712) < 0.42 && rr > RAD[i] - 34) continue;
        svgEl('circle', { cx: (C + Math.cos(a) * rr).toFixed(1), cy: (C + Math.sin(a) * rr).toFixed(1), r: i ? 2.2 : 3, 'class': 'gs-ring-d' }, g);
      }
      svgText(COPY[i].t.toUpperCase(), { x: C, y: C - RAD[i] + 22, 'text-anchor': 'middle', 'class': 'gs-ring-l' }, g);
      rings[i] = g;
    }
    svgEl('circle', { cx: C, cy: C, r: 10, fill: '#C0B040' }, svg);
    var btns = $$('.gs-reach-btns button', root);
    function set(k) {
      rings.forEach(function (g, j) { g.classList.toggle('is-on', j === k); g.classList.toggle('is-in', j < k); });
      press(btns, btns[k]);
      $('#gsRK').textContent = COPY[k].k; $('#gsRT').textContent = COPY[k].t; $('#gsRP').textContent = COPY[k].p;
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(+b.getAttribute('data-r')); }); });
    rings.forEach(function (g) {
      g.addEventListener('click', function () { set(+g.getAttribute('data-r')); });
      g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(+g.getAttribute('data-r')); } });
    });
    set(0);
  })();

  /* ---------- Figure 4: Going for Gold flow and pace ---------- */
  (function flow() {
    var svg = $('#gsFlowSvg'); if (!svg) return;
    var cols = [
      { x: 120, label: 'Gold Standard', sub: 'companies', n: 5, cls: 'gs-f-co' },
      { x: 420, label: 'HBCUs and', sub: 'minority-serving institutions', n: 4, cls: 'gs-f-in' },
      { x: 720, label: 'Students, faculty,', sub: 'and staff', n: 6, cls: 'gs-f-st' },
      { x: 880, label: 'Communities', sub: '20M+ lives', n: 1, cls: 'gs-f-cm' }
    ];
    var paths = [], top = 70, bot = 250;
    function ys(n) { var a = []; for (var i = 0; i < n; i++) a.push(n === 1 ? (top + bot) / 2 : top + (bot - top) * i / (n - 1)); return a; }
    var Y = cols.map(function (c) { return ys(c.n); });
    var gL = svgEl('g', {}, svg);
    function link(x1, y1, x2, y2) {
      var mx = (x1 + x2) / 2, d = 'M' + x1 + ',' + y1 + ' C' + mx + ',' + y1 + ' ' + mx + ',' + y2 + ' ' + x2 + ',' + y2;
      var p = svgEl('path', { d: d, 'class': 'gs-f-link' }, gL); paths.push(p);
    }
    Y[0].forEach(function (a, i) { Y[1].forEach(function (b, j) { if ((i + j) % 2 === 0 || i === j) link(cols[0].x + 12, a, cols[1].x - 12, b); }); });
    Y[1].forEach(function (a, i) { Y[2].forEach(function (b, j) { if (Math.abs(i * 1.6 - j) < 2.2) link(cols[1].x + 12, a, cols[2].x - 10, b); }); });
    Y[2].forEach(function (a) { link(cols[2].x + 10, a, cols[3].x - 34, Y[3][0]); });
    cols.forEach(function (c, k) {
      Y[k].forEach(function (y) {
        if (c.n === 1) svgEl('circle', { cx: c.x, cy: y, r: 32, 'class': 'gs-f-node ' + c.cls }, svg);
        else svgEl('circle', { cx: c.x, cy: y, r: k === 0 ? 11 : k === 1 ? 12 : 8, 'class': 'gs-f-node ' + c.cls }, svg);
      });
      svgText(c.label, { x: c.x, y: 26, 'text-anchor': 'middle', 'class': 'gs-f-h' }, svg);
      svgText(c.sub, { x: c.x, y: 44, 'text-anchor': 'middle', 'class': 'gs-f-s' }, svg);
    });
    var gP = svgEl('g', {}, svg), parts = [];
    for (var q = 0; q < 26; q++) parts.push({ p: paths[q % paths.length], t: q / 26, el: svgEl('circle', { r: 2.6, 'class': 'gs-f-pulse' }, gP) });
    var running = false, last = 0;
    function tick(ms) {
      var dt = last ? Math.min(50, ms - last) : 16; last = ms;
      parts.forEach(function (o) {
        o.t += dt / 3200;
        if (o.t > 1) { o.t -= 1; o.p = paths[Math.floor(Math.random() * paths.length)]; }
        var L = o.p.getTotalLength(), P = o.p.getPointAtLength(o.t * L);
        o.el.setAttribute('cx', P.x); o.el.setAttribute('cy', P.y);
      });
      if (running) requestAnimationFrame(tick);
    }
    if (!reduce) onVisible(svg, function (v) { if (v && !running) { running = true; last = 0; requestAnimationFrame(tick); } else if (!v) running = false; });
    else gP.style.display = 'none';

    var yr = $('#gsYears');
    function pace() {
      var n = +yr.value, per = 20 / n;
      $('#gsYearsOut').textContent = n + ' years';
      $('#gsPaceRead').innerHTML = 'Reaching 20 million lives in <b>' + n + ' years</b> means about <b>' + per.toFixed(1) + ' million</b> a year, or roughly <b>' + Math.round(per * 1e6 / 365).toLocaleString('en-US') + '</b> a day.';
    }
    if (yr) { yr.addEventListener('input', pace); pace(); }
  })();
})();
