/* Total Tumor Burden Index page: hero lesion and interactive figures.
   Figures 1, 2, 3 and 5 are models or illustrations; Figure 4 and the
   ARTIMES chart report published values (see References on the page). */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var SVGNS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var C = {
    blue: '#5B82BC', blueL: '#8FA9D0', blueD: '#3E6394', gold: '#C0B040', goldL: '#CEC163',
    lime: '#C0C040', ink: '#1A1A2E', ink5: '#5C5C70', ink2: '#D9D9DF', ink1: '#ECECF0', red: '#A33A32'
  };

  function svgEl(tag, attrs, parent) {
    var el = document.createElementNS(SVGNS, tag);
    for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(el);
    return el;
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function sgn(v, dp) {
    var r = Math.abs(v) < Math.pow(10, -(dp || 0)) / 2 ? 0 : v;
    var s = Math.abs(r).toFixed(dp || 0);
    return (r > 0 ? '+' : r < 0 ? '\u2212' : '') + s + '%';
  }
  function num(n) { return Math.round(n).toLocaleString('en-US'); }
  function normCdf(x) {
    var t = 1 / (1 + 0.2316419 * Math.abs(x));
    var d = 0.3989423 * Math.exp(-x * x / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return x > 0 ? 1 - p : p;
  }
  function recistCat(pct) {
    if (pct <= -30) return ['Partial response', 'pr'];
    if (pct >= 20) return ['Progressive disease', 'pd'];
    return ['Stable disease', 'sd'];
  }
  function volCat(pct) {
    if (pct <= -65.7) return ['Partial response range', 'pr'];
    if (pct >= 72.8) return ['Progression range', 'pd'];
    return ['Stable range', 'sd'];
  }
  function setOut(root, name, text) { $$('[data-out="' + name + '"]', root).forEach(function (n) { n.textContent = text; }); }
  function setCat(root, name, cat) {
    $$('[data-out="' + name + '"]', root).forEach(function (n) {
      n.textContent = cat[0];
      n.className = 'tb-cat tb-cat-' + cat[1];
    });
  }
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

  /* ---------- Hero: a lesion as a point cloud ---------- */
  (function hero() {
    var cv = $('#tbOrb'); if (!cv) return;
    var pts = [];
    function lump(x, y, z, seed) {
      return 1 + 0.15 * Math.sin(3 * x + seed) * Math.sin(2 * y + 1.3) + 0.09 * Math.cos(4 * z + 2 * x + seed) + 0.05 * Math.sin(6 * y + z);
    }
    function cloud(n, scale, ox, oy, oz, kind, seed) {
      var g = Math.PI * (3 - Math.sqrt(5));
      for (var i = 0; i < n; i++) {
        var y = 1 - (i / (n - 1)) * 2, rr = Math.sqrt(1 - y * y), th = g * i;
        var x = Math.cos(th) * rr, z = Math.sin(th) * rr;
        var r = lump(x, y, z, seed) * scale;
        pts.push({ x: x * r + ox, y: y * r * 1.12 + oy, z: z * r + oz, k: kind, band: kind === 0 && Math.abs(y * r * 1.12) < 0.05 });
      }
    }
    cloud(1700, 1, 0, 0, 0, 0, 0.4);
    cloud(260, 0.26, 1.45, 0.75, -0.35, 1, 1.9);
    cloud(200, 0.2, -1.3, -0.95, 0.5, 1, 3.1);
    cloud(150, 0.15, 0.9, -1.25, 0.9, 1, 4.4);

    var ang = 0.6, tilt = 0.38, running = false, raf = null;
    function frame() {
      var f = fitCanvas(cv); if (!f) return;
      var ctx = f.ctx, W = f.w, H = f.h, R = Math.min(W, H) * 0.27, cx = W * 0.5, cy = H * 0.5;
      ctx.clearRect(0, 0, W, H);
      var ca = Math.cos(ang), sa = Math.sin(ang), ct = Math.cos(tilt), st = Math.sin(tilt);
      function proj(p) {
        var x1 = p.x * ca + p.z * sa, z1 = -p.x * sa + p.z * ca;
        var y2 = p.y * ct - z1 * st, z2 = p.y * st + z1 * ct;
        var persp = 1 / (1 - z2 * 0.12);
        return [cx + x1 * R * persp, cy - y2 * R * persp, z2];
      }
      /* axial plane ring */
      ctx.save();
      ctx.setLineDash([3, 6]); ctx.strokeStyle = 'rgba(206,193,99,.45)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = 0; i <= 72; i++) {
        var phi = i / 72 * Math.PI * 2, q = proj({ x: Math.cos(phi) * 1.55, y: 0, z: Math.sin(phi) * 1.55 });
        if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
      }
      ctx.stroke(); ctx.restore();

      var band = [];
      for (var j = 0; j < pts.length; j++) {
        var p = pts[j], q2 = proj(p), a = 0.18 + 0.62 * Math.max(0, Math.min(1, (q2[2] + 1.4) / 2.8));
        if (p.band) { band.push(q2); ctx.fillStyle = 'rgba(206,193,99,' + Math.min(1, a + 0.25) + ')'; ctx.fillRect(q2[0] - 1.2, q2[1] - 1.2, 2.4, 2.4); continue; }
        ctx.fillStyle = p.k ? 'rgba(192,192,64,' + a + ')' : 'rgba(143,169,208,' + a + ')';
        var s = p.k ? 1.6 : 1.5;
        ctx.fillRect(q2[0] - s / 2, q2[1] - s / 2, s, s);
      }
      /* the one line RECIST keeps */
      var best = 0, A = null, B = null;
      for (var m = 0; m < band.length; m += 2) {
        for (var n = m + 2; n < band.length; n += 2) {
          var dx = band[m][0] - band[n][0], dy = band[m][1] - band[n][1], d = dx * dx + dy * dy;
          if (d > best) { best = d; A = band[m]; B = band[n]; }
        }
      }
      if (A && B) {
        ctx.strokeStyle = C.goldL; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
        ctx.fillStyle = C.goldL;
        [A, B].forEach(function (P) { ctx.beginPath(); ctx.arc(P[0], P[1], 3.5, 0, Math.PI * 2); ctx.fill(); });
      }
    }
    function loop() { ang += 0.0032; frame(); if (running) raf = requestAnimationFrame(loop); }
    frame();
    window.addEventListener('resize', frame);
    if (reduce) return;
    onVisible(cv, function (vis) {
      if (vis && !running) { running = true; raf = requestAnimationFrame(loop); }
      else if (!vis && running) { running = false; if (raf) cancelAnimationFrame(raf); }
    });
  })();

  /* ---------- Figure 1: reshape a lesion ---------- */
  (function shape() {
    var root = $('#tbShape'); if (!root) return;
    var cv = $('canvas', root), inputs = {};
    ['x', 'y', 'z'].forEach(function (k) { inputs[k] = $('input[name="' + k + '"]', root); });
    var chips = $$('[data-shape]', root);
    var BASE = 15; /* semi-axis, mm */

    function draw(ax, ay, az) {
      var f = fitCanvas(cv); if (!f) return;
      var ctx = f.ctx, W = f.w, H = f.h, cx = W / 2, cy = H / 2;
      var px = Math.min(W, H) / (2 * 31.5);
      var ya = 0.62, tl = 0.32, c1 = Math.cos(ya), s1 = Math.sin(ya), c2 = Math.cos(tl), s2 = Math.sin(tl);
      ctx.clearRect(0, 0, W, H);
      /* model: X side, Y front-back, Z head-foot (vertical) */
      function P(x, y, z) {
        var x1 = x * c1 + y * s1, y1 = -x * s1 + y * c1;
        var v = z * c2 - y1 * s2, dep = z * s2 + y1 * c2;
        return [cx + x1 * px, cy - v * px, dep];
      }
      /* baseline sphere */
      ctx.setLineDash([4, 5]); ctx.strokeStyle = 'rgba(92,92,112,.55)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, BASE * px, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      /* axial plane */
      var L = Math.max(ax, ay) * 1.35;
      ctx.beginPath();
      [[-L, -L], [L, -L], [L, L], [-L, L]].forEach(function (c, i) { var q = P(c[0], c[1], 0); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.closePath(); ctx.fillStyle = 'rgba(192,176,64,.07)'; ctx.fill();
      ctx.strokeStyle = 'rgba(192,176,64,.35)'; ctx.stroke();
      /* silhouette fill */
      var hull = [];
      for (var i = 0; i < 26; i++) for (var j = 0; j < 26; j++) {
        var u = i / 25 * Math.PI, w = j / 25 * Math.PI * 2;
        hull.push(P(ax * Math.sin(u) * Math.cos(w), ay * Math.sin(u) * Math.sin(w), az * Math.cos(u)));
      }
      hull = convexHull(hull);
      ctx.beginPath(); hull.forEach(function (q, k) { if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.closePath(); ctx.fillStyle = 'rgba(91,130,188,.12)'; ctx.fill();
      ctx.strokeStyle = 'rgba(62,99,148,.75)'; ctx.lineWidth = 1.25; ctx.stroke();
      /* wireframe */
      ctx.lineWidth = 0.8;
      function poly(fn, n) {
        var prev = null;
        for (var t = 0; t <= n; t++) {
          var q = fn(t / n);
          if (prev) {
            ctx.strokeStyle = q[2] < 0 ? 'rgba(91,130,188,.55)' : 'rgba(91,130,188,.16)';
            ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
          }
          prev = q;
        }
      }
      [-0.8, -0.55, -0.28, 0.28, 0.55, 0.8].forEach(function (v) {
        var r = Math.sqrt(1 - v * v);
        poly(function (t) { var w = t * Math.PI * 2; return P(ax * r * Math.cos(w), ay * r * Math.sin(w), az * v); }, 60);
      });
      for (var g = 0; g < 10; g++) {
        var w0 = g / 10 * Math.PI * 2;
        poly(function (t) { var u = t * Math.PI; return P(ax * Math.sin(u) * Math.cos(w0), ay * Math.sin(u) * Math.sin(w0), az * Math.cos(u)); }, 40);
      }
      /* axial cross-section */
      ctx.strokeStyle = C.gold; ctx.lineWidth = 1.6; ctx.beginPath();
      for (var e = 0; e <= 64; e++) { var w2 = e / 64 * Math.PI * 2, q3 = P(ax * Math.cos(w2), ay * Math.sin(w2), 0); if (e) ctx.lineTo(q3[0], q3[1]); else ctx.moveTo(q3[0], q3[1]); }
      ctx.stroke();
      /* RECIST diameter */
      var a1 = ax >= ay ? P(-ax, 0, 0) : P(0, -ay, 0), a2 = ax >= ay ? P(ax, 0, 0) : P(0, ay, 0);
      ctx.strokeStyle = '#8A7A28'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.stroke();
      ctx.fillStyle = '#8A7A28'; [a1, a2].forEach(function (q) { ctx.beginPath(); ctx.arc(q[0], q[1], 3.2, 0, Math.PI * 2); ctx.fill(); });
      /* head-foot arrow */
      ctx.strokeStyle = 'rgba(92,92,112,.6)'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(92,92,112,.85)';
      var top = P(0, 0, 27.5), bot = P(0, 0, -27.5);
      ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(bot[0], bot[1]); ctx.setLineDash([2, 4]); ctx.stroke(); ctx.setLineDash([]);
      ctx.font = '10px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText('HEAD', top[0], top[1] - 6); ctx.fillText('FOOT', bot[0], bot[1] + 14);
    }

    function update(fromChip) {
      var x = +inputs.x.value, y = +inputs.y.value, z = +inputs.z.value;
      var ax = BASE * (1 + x / 100), ay = BASE * (1 + y / 100), az = BASE * (1 + z / 100);
      setOut(root, 'x', sgn(x)); setOut(root, 'y', sgn(y)); setOut(root, 'z', sgn(z));
      var dia = (Math.max(ax, ay) / BASE - 1) * 100;
      var vol = ((1 + x / 100) * (1 + y / 100) * (1 + z / 100) - 1) * 100;
      setOut(root, 'dia', sgn(dia)); setCat(root, 'diaCat', recistCat(dia));
      setOut(root, 'vol', sgn(vol)); setCat(root, 'volCat', volCat(vol));
      setOut(root, 'cc', (4 / 3 * Math.PI * ax * ay * az / 1000).toFixed(1) + ' cm\u00b3');
      if (!fromChip) chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-shape') === [x, y, z].join(',') ? 'true' : 'false'); });
      draw(ax, ay, az);
    }
    ['x', 'y', 'z'].forEach(function (k) { inputs[k].addEventListener('input', function () { update(false); }); });
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        var v = c.getAttribute('data-shape').split(',');
        inputs.x.value = v[0]; inputs.y.value = v[1]; inputs.z.value = v[2];
        chips.forEach(function (o) { o.setAttribute('aria-pressed', o === c ? 'true' : 'false'); });
        update(true);
      });
    });
    window.addEventListener('resize', function () { update(true); });
    update(false);
  })();

  function convexHull(p) {
    p = p.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < p.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop(); lo.push(p[i]); }
    for (i = p.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop(); up.push(p[i]); }
    up.pop(); lo.pop();
    return lo.concat(up);
  }

  /* ---------- The cube law ---------- */
  (function cube() {
    var root = $('#tbCube'); if (!root) return;
    var svg = $('svg', root), inp = $('input', root);
    var X0 = 52, X1 = 344, Y0 = 18, Y1 = 214, DX = [-60, 40], DY = [-100, 180];
    function sx(d) { return X0 + (d - DX[0]) / (DX[1] - DX[0]) * (X1 - X0); }
    function sy(v) { return Y1 - (v - DY[0]) / (DY[1] - DY[0]) * (Y1 - Y0); }
    function v3(d) { return (Math.pow(1 + d / 100, 3) - 1) * 100; }
    var g = svgEl('g', {}, svg);
    [-100, -50, 0, 50, 100, 150].forEach(function (v) {
      svgEl('line', { x1: X0, x2: X1, y1: sy(v), y2: sy(v), 'class': v === 0 ? 'tb-ax0' : 'tb-grid' }, g);
      var t = svgEl('text', { x: X0 - 8, y: sy(v) + 3, 'class': 'tb-tick', 'text-anchor': 'end' }, g); t.textContent = (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v) + '%';
    });
    [-60, -30, 0, 20, 40].forEach(function (d) {
      svgEl('line', { x1: sx(d), x2: sx(d), y1: Y0, y2: Y1, 'class': d === 0 ? 'tb-ax0' : 'tb-grid' }, g);
      var t = svgEl('text', { x: sx(d), y: Y1 + 14, 'class': 'tb-tick', 'text-anchor': 'middle' }, g); t.textContent = (d > 0 ? '+' : d < 0 ? '\u2212' : '') + Math.abs(d) + '%';
    });
    var dpath = '';
    for (var d = DX[0]; d <= DX[1]; d += 1) dpath += (d === DX[0] ? 'M' : 'L') + sx(d).toFixed(1) + ' ' + sy(v3(d)).toFixed(1);
    svgEl('path', { d: dpath, 'class': 'tb-curve' }, g);
    [[-30, 'PR'], [20, 'PD']].forEach(function (m) {
      var v = v3(m[0]);
      svgEl('circle', { cx: sx(m[0]), cy: sy(v), r: 3.5, 'class': 'tb-thr tb-thr-' + m[1].toLowerCase() }, g);
      var t = svgEl('text', { x: sx(m[0]) + (m[0] < 0 ? 8 : -8), y: sy(v) + (m[0] < 0 ? 14 : -8), 'class': 'tb-thr-label', 'text-anchor': m[0] < 0 ? 'start' : 'end' }, g);
      t.textContent = m[1] + ' ' + (m[0] < 0 ? '\u2212' : '+') + Math.abs(m[0]) + '% \u2192 ' + (v < 0 ? '\u2212' : '+') + Math.abs(v).toFixed(0) + '%';
    });
    var hx = svgEl('line', { 'class': 'tb-cross' }, g), hy = svgEl('line', { 'class': 'tb-cross' }, g), dot = svgEl('circle', { r: 5, 'class': 'tb-dot' }, g);
    var lx = svgEl('text', { x: X1, y: Y1 + 30, 'class': 'tb-axlabel', 'text-anchor': 'end' }, svg); lx.textContent = 'Diameter change';
    var ly = svgEl('text', { x: 6, y: Y0 - 6, 'class': 'tb-axlabel' }, svg); ly.textContent = 'Volume change';
    svg.setAttribute('viewBox', '0 0 360 252');
    function up() {
      var d = +inp.value, v = v3(d);
      hx.setAttribute('x1', X0); hx.setAttribute('x2', sx(d)); hx.setAttribute('y1', sy(v)); hx.setAttribute('y2', sy(v));
      hy.setAttribute('x1', sx(d)); hy.setAttribute('x2', sx(d)); hy.setAttribute('y1', sy(v)); hy.setAttribute('y2', Y1);
      dot.setAttribute('cx', sx(d)); dot.setAttribute('cy', sy(v));
      setOut(root, 'd', sgn(d)); setOut(root, 'v', sgn(v));
    }
    inp.addEventListener('input', up); up();
  })();

  /* ---------- Figure 2: the whole body ---------- */
  (function body() {
    var root = $('#tbBody'); if (!root) return;
    var layer = $('.tb-lesions', root), tIn = $('input[name="t"]', root);
    var view = 'all', scen = 'mixed', K = 0.56;
    var L = [
      { id: 'T1', d: 42, x: 160, y: 318, t: 1 }, { id: 'T2', d: 31, x: 212, y: 320, t: 1 },
      { id: 'T3', d: 24, x: 148, y: 214, t: 1 }, { id: 'T4', d: 18, x: 256, y: 200, t: 1 },
      { id: 'T5', d: 22, x: 200, y: 172, t: 1 },
      { d: 14, x: 134, y: 346 }, { d: 12, x: 190, y: 296 }, { d: 16, x: 252, y: 404 },
      { d: 20, x: 200, y: 438 }, { d: 15, x: 252, y: 356 }, { d: 12, x: 212, y: 388 },
      { d: 8, x: 140, y: 166 }, { d: 7, x: 268, y: 252 }, { d: 9, x: 158, y: 410 }
    ];
    var S = { mixed: [0.62, 1.55], uniform: [0.65, 0.65], creep: [1.15, 1.15] };
    L.forEach(function (l) {
      l.g = svgEl('g', { 'class': 'tb-les' + (l.t ? ' is-target' : '') }, layer);
      l.c = svgEl('circle', { cx: l.x, cy: l.y, r: l.d * K }, l.g);
      if (l.t) {
        l.line = svgEl('line', { 'class': 'tb-les-dia' }, l.g);
        l.lab = svgEl('text', { 'class': 'tb-les-lab', x: l.x, y: l.y }, l.g); l.lab.textContent = l.id;
      }
    });
    var base = { sum: 0, tv: 0, nv: 0 };
    L.forEach(function (l) { if (l.t) { base.sum += l.d; base.tv += Math.pow(l.d, 3); } else base.nv += Math.pow(l.d, 3); });

    function update() {
      var wk = +tIn.value, f = wk / 24, m = S[scen];
      var sum = 0, tv = 0, nv = 0;
      L.forEach(function (l) {
        var k = 1 + ((l.t ? m[0] : m[1]) - 1) * f, d = l.d * k, r = d * K;
        l.c.setAttribute('r', r.toFixed(2));
        if (l.t) {
          sum += d; tv += Math.pow(d, 3);
          l.line.setAttribute('x1', l.x - r); l.line.setAttribute('x2', l.x + r); l.line.setAttribute('y1', l.y); l.line.setAttribute('y2', l.y);
          l.lab.setAttribute('x', l.x + r + 4); l.lab.setAttribute('y', l.y - r + 2);
        } else nv += Math.pow(d, 3);
      });
      root.setAttribute('data-view', view);
      var sumCh = (sum / base.sum - 1) * 100, totCh = ((tv + nv) / (base.tv + base.nv) - 1) * 100, nonCh = (nv / base.nv - 1) * 100;
      setOut(root, 'week', String(wk));
      setOut(root, 'sum', sgn(sumCh)); setCat(root, 'sumCat', recistCat(sumCh));
      setOut(root, 'tot', sgn(totCh)); setOut(root, 'totNote', 'all 14 lesions, as volume');
      setOut(root, 'non', sgn(nonCh)); setOut(root, 'nonNote', 'nine lesions RECIST does not measure');
      var share = tv / (tv + nv) * 100;
      setOut(root, 'share', Math.round(share) + '%');
      var bar = $('[data-bar="share"]', root); if (bar) bar.style.width = share.toFixed(1) + '%';
    }
    $$('[data-view]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        view = b.getAttribute('data-view');
        $$('[data-view]', root).forEach(function (o) { if (o.tagName === 'BUTTON') o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        update();
      });
    });
    $$('[data-scen]', root).forEach(function (b) {
      b.addEventListener('click', function () {
        scen = b.getAttribute('data-scen');
        $$('[data-scen]', root).forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        update();
      });
    });
    tIn.addEventListener('input', update);
    update();
    /* play the 24 weeks once when the figure first appears */
    if (!reduce) {
      onVisible(root, function (vis) {
        if (!vis) return;
        var w = 0; tIn.value = 0; update();
        var iv = setInterval(function () { w += 1; tIn.value = w; update(); if (w >= 24) clearInterval(iv); }, 70);
      }, true);
    }
  })();

  /* ---------- Figure 3: patients per arm ---------- */
  (function power() {
    var root = $('#tbPower'); if (!root) return;
    var eIn = $('input[name="eff"]', root), sIn = $('input[name="sd"]', root), svg = $('.tb-dist svg', root);
    var ZA = 1.959964, ZB = 0.841621, X0 = 20, X1 = 540, R = [-100, 80], BASEY = 122;
    function sx(v) { return X0 + (v - R[0]) / (R[1] - R[0]) * (X1 - X0); }
    function pdf(x, mu, sd) { return Math.exp(-0.5 * Math.pow((x - mu) / sd, 2)) / (sd * Math.sqrt(2 * Math.PI)); }
    function draw(eff, sd) {
      clear(svg);
      var peak = pdf(0, 0, sd), H = 96, k = H / peak;
      [-90, -60, -30, 0, 30, 60].forEach(function (v) {
        var t = svgEl('text', { x: sx(v), y: BASEY + 18, 'class': 'tb-tick', 'text-anchor': 'middle' }, svg); t.textContent = (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v) + '%';
      });
      svgEl('line', { x1: X0, x2: X1, y1: BASEY, y2: BASEY, 'class': 'tb-ax0' }, svg);
      [[0, 'ctl'], [-eff, 'trt']].forEach(function (arm) {
        var mu = arm[0], d = '', fill = 'M' + sx(R[0]) + ' ' + BASEY;
        for (var x = R[0]; x <= R[1]; x += 1) {
          var y = BASEY - pdf(x, mu, sd) * k;
          d += (x === R[0] ? 'M' : 'L') + sx(x).toFixed(1) + ' ' + y.toFixed(1);
          if (x <= -30) fill += 'L' + sx(x).toFixed(1) + ' ' + y.toFixed(1);
        }
        fill += 'L' + sx(-30) + ' ' + BASEY + 'Z';
        svgEl('path', { d: fill, 'class': 'tb-dist-fill tb-' + arm[1] }, svg);
        svgEl('path', { d: d, 'class': 'tb-dist-line tb-' + arm[1] }, svg);
      });
      svgEl('line', { x1: sx(-30), x2: sx(-30), y1: 8, y2: BASEY, 'class': 'tb-thr-line' }, svg);
      var t1 = svgEl('text', { x: sx(-30) - 6, y: 16, 'class': 'tb-tick', 'text-anchor': 'end' }, svg); t1.textContent = 'Response: \u221230% or more';
      var t2 = svgEl('text', { x: sx(sd * 0.9), y: BASEY - pdf(sd * 0.9, 0, sd) * k - 8, 'class': 'tb-arm tb-ctl' }, svg); t2.textContent = 'Control';
      var t3 = svgEl('text', { x: sx(-eff - sd * 0.9), y: BASEY - pdf(-eff - sd * 0.9, -eff, sd) * k - 8, 'class': 'tb-arm tb-trt', 'text-anchor': 'end' }, svg); t3.textContent = 'Drug';
    }
    function update() {
      var eff = +eIn.value, sd = +sIn.value;
      setOut(root, 'eff', eff + ' points'); setOut(root, 'sd', sd + ' points');
      var p1 = normCdf(-30 / sd), p2 = normCdf((-30 + eff) / sd), pb = (p1 + p2) / 2;
      var nBin = Math.pow(ZA * Math.sqrt(2 * pb * (1 - pb)) + ZB * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2) / Math.pow(p2 - p1, 2);
      var nCont = 2 * Math.pow(ZA + ZB, 2) * sd * sd / (eff * eff);
      nBin = Math.ceil(nBin); nCont = Math.ceil(nCont);
      var mx = Math.max(nBin, nCont);
      $('[data-bar="bin"]', root).style.width = (nBin / mx * 100).toFixed(1) + '%';
      $('[data-bar="cont"]', root).style.width = (nCont / mx * 100).toFixed(1) + '%';
      setOut(root, 'nBin', num(nBin)); setOut(root, 'nCont', num(nCont));
      setOut(root, 'orr', 'response ' + Math.round(p1 * 100) + '% vs ' + Math.round(p2 * 100) + '%');
      setOut(root, 'ratio', (nBin / nCont).toFixed(1) + '\u00d7');
      setOut(root, 'ratioText', 'as many patients per arm when the endpoint is response rate instead of continuous change.');
      draw(eff, sd);
    }
    eIn.addEventListener('input', update); sIn.addEventListener('input', update); update();
  })();

  /* ---------- Figure 4: repeat-scan noise against thresholds ---------- */
  (function precision() {
    var root = $('#tbPrec'); if (!root) return;
    var svg = $('.tb-prec svg', root);
    var M = {
      uni: { lo: -7.3, hi: 6.2, pr: -30, pd: 20, name: 'One diameter (RECIST)' },
      bi: { lo: -17.6, hi: 19.8, pr: -50, pd: 25, name: 'Two diameters (WHO)' },
      vol: { lo: -12.1, hi: 13.4, pr: -65.7, pd: 72.8, name: 'Volume (sphere-equivalent)' }
    };
    var X0 = 40, X1 = 520, R = [-100, 100], Y = 64;
    function sx(v) { return X0 + (v - R[0]) / (R[1] - R[0]) * (X1 - X0); }
    function draw(m) {
      clear(svg);
      svgEl('rect', { x: X0, y: Y - 24, width: sx(m.pr) - X0, height: 48, 'class': 'tb-z-pr' }, svg);
      svgEl('rect', { x: sx(m.pd), y: Y - 24, width: X1 - sx(m.pd), height: 48, 'class': 'tb-z-pd' }, svg);
      svgEl('line', { x1: X0, x2: X1, y1: Y, y2: Y, 'class': 'tb-ax0' }, svg);
      svgEl('rect', { x: sx(m.lo), y: Y - 14, width: sx(m.hi) - sx(m.lo), height: 28, 'class': 'tb-noise' }, svg);
      svgEl('line', { x1: sx(0), x2: sx(0), y1: Y - 18, y2: Y + 18, 'class': 'tb-truth' }, svg);
      [[m.pr, 'Response ' + '\u2212' + Math.abs(m.pr) + '%', 'end'], [m.pd, 'Progression +' + m.pd + '%', 'start']].forEach(function (a) {
        svgEl('line', { x1: sx(a[0]), x2: sx(a[0]), y1: Y - 30, y2: Y + 30, 'class': 'tb-thr-line' }, svg);
        var t = svgEl('text', { x: sx(a[0]) + (a[2] === 'end' ? -6 : 6), y: Y - 32, 'class': 'tb-tick', 'text-anchor': a[2] }, svg); t.textContent = a[1];
      });
      var n = svgEl('text', { x: sx(0), y: Y + 34, 'class': 'tb-tick tb-noise-label', 'text-anchor': 'middle' }, svg); n.textContent = 'No true change: repeat-scan noise';
      [-100, -50, 0, 50, 100].forEach(function (v) {
        var t = svgEl('text', { x: sx(v), y: 144, 'class': 'tb-tick', 'text-anchor': 'middle' }, svg); t.textContent = (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v) + '%';
      });
      svg.setAttribute('aria-label', m.name + ': limits ' + m.lo + '% to +' + m.hi + '%, thresholds ' + m.pr + '% and +' + m.pd + '%');
    }
    function set(key) {
      var m = M[key];
      $$('[data-m]', root).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === key ? 'true' : 'false'); });
      setOut(root, 'loa', '\u2212' + Math.abs(m.lo) + ' to +' + m.hi + '%');
      setOut(root, 'toPr', Math.round(Math.abs(m.lo) / Math.abs(m.pr) * 100) + '%');
      setOut(root, 'toPd', Math.round(m.hi / m.pd * 100) + '%');
      draw(m);
    }
    $$('[data-m]', root).forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-m')); }); });
    set('vol');
  })();

  /* ---------- Figure 5: a volume is a sum of slices ---------- */
  (function slices() {
    var root = $('#tbSlices'); if (!root) return;
    var cv = $('canvas', root), svg = $('svg', root), inp = $('input', root), btn = $('[data-act="play"]', root);
    var N = 24, TH = 2.5, R = 26, S = [];
    for (var i = 0; i < N; i++) {
      var z = -1 + (i + 0.5) * 2 / N, rho = Math.sqrt(Math.max(0, 1 - z * z)) * (1 + 0.12 * z), pts = [], area = 0;
      for (var k = 0; k < 120; k++) {
        var th = k / 120 * Math.PI * 2;
        var r = R * rho * (1 + 0.14 * Math.sin(3 * th + 1.7 * z) + 0.07 * Math.cos(5 * th - 2.3 * z) + 0.05 * Math.sin(2 * th + 0.5));
        pts.push([r * Math.cos(th) * 1.08, r * Math.sin(th) * 0.9]);
      }
      for (k = 0; k < 120; k++) { var a = pts[k], b = pts[(k + 1) % 120]; area += a[0] * b[1] - b[0] * a[1]; }
      var dmax = 0, pa = null, pb = null;
      for (var m = 0; m < 120; m += 2) for (var n2 = m + 2; n2 < 120; n2 += 2) {
        var dx = pts[m][0] - pts[n2][0], dy = pts[m][1] - pts[n2][1], dd = Math.sqrt(dx * dx + dy * dy);
        if (dd > dmax) { dmax = dd; pa = pts[m]; pb = pts[n2]; }
      }
      S.push({ pts: pts, area: Math.abs(area) / 2, dia: dmax, a: pa, b: pb });
    }
    var maxA = 0, widest = 0;
    S.forEach(function (s, j) { if (s.area > maxA) { maxA = s.area; } if (s.dia > S[widest].dia) widest = j; });

    var X0 = 30, X1 = 410, Y0 = 30, Y1 = 186, bw = (X1 - X0) / N;
    var bars = [];
    svgEl('line', { x1: X0, x2: X1, y1: Y1, y2: Y1, 'class': 'tb-ax0' }, svg);
    S.forEach(function (s, j) {
      var h = s.area / maxA * (Y1 - Y0);
      bars.push(svgEl('rect', { x: X0 + j * bw + 1.5, y: Y1 - h, width: bw - 3, height: h, 'class': 'tb-slice-bar' }, svg));
    });
    var wx = X0 + widest * bw + bw / 2;
    svgEl('line', { x1: wx, x2: wx, y1: 18, y2: Y1, 'class': 'tb-widest' }, svg);
    var wt = svgEl('text', { x: wx + 4, y: 14, 'class': 'tb-tick', 'text-anchor': 'end' }, svg); wt.textContent = 'Widest slice: the diameter stops here';
    var l1 = svgEl('text', { x: X0, y: Y1 + 16, 'class': 'tb-tick' }, svg); l1.textContent = 'Slice 1';
    var l2 = svgEl('text', { x: X1, y: Y1 + 16, 'class': 'tb-tick', 'text-anchor': 'end' }, svg); l2.textContent = 'Slice ' + N;
    var l3 = svgEl('text', { x: X0 + (X1 - X0) / 2, y: Y1 + 30, 'class': 'tb-axlabel', 'text-anchor': 'middle' }, svg); l3.textContent = 'Cross-sectional area on each 2.5 mm slice';
    svg.setAttribute('viewBox', '0 0 420 222');

    function drawSlice(j) {
      var f = fitCanvas(cv); if (!f) return;
      var ctx = f.ctx, W = f.w, H = f.h, cx = W / 2, cy = H / 2, px = Math.min(W, H) / 74;
      ctx.clearRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
      for (var g = 0; g < W; g += 16) { ctx.beginPath(); ctx.moveTo(g + 0.5, 0); ctx.lineTo(g + 0.5, H); ctx.stroke(); }
      for (g = 0; g < H; g += 16) { ctx.beginPath(); ctx.moveTo(0, g + 0.5); ctx.lineTo(W, g + 0.5); ctx.stroke(); }
      function path(s) { ctx.beginPath(); s.pts.forEach(function (p, k) { var X = cx + p[0] * px, Y = cy + p[1] * px; if (k) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); }); ctx.closePath(); }
      if (j > 0) { path(S[j - 1]); ctx.setLineDash([3, 4]); ctx.strokeStyle = 'rgba(143,169,208,.45)'; ctx.stroke(); ctx.setLineDash([]); }
      var s = S[j];
      path(s); ctx.fillStyle = 'rgba(143,169,208,.28)'; ctx.fill();
      ctx.strokeStyle = C.lime; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = C.goldL; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx + s.a[0] * px, cy + s.a[1] * px); ctx.lineTo(cx + s.b[0] * px, cy + s.b[1] * px); ctx.stroke();
    }
    function update() {
      var j = +inp.value - 1, cum = 0, dmax = 0;
      for (var k = 0; k <= j; k++) { cum += S[k].area * TH; dmax = Math.max(dmax, S[k].dia); }
      bars.forEach(function (b, k) { b.setAttribute('class', 'tb-slice-bar' + (k < j ? ' is-done' : k === j ? ' is-now' : '')); });
      setOut(root, 'area', (S[j].area / 100).toFixed(1) + ' cm\u00b2');
      setOut(root, 'cum', (cum / 1000).toFixed(1) + ' cm\u00b3');
      setOut(root, 'dia2', dmax.toFixed(0) + ' mm');
      setOut(root, 'sliceLabel', 'Slice ' + (j + 1) + ' of ' + N + ' \u00b7 ' + ((j + 1) * TH).toFixed(1) + ' mm');
      drawSlice(j);
    }
    var timer = null;
    function play() {
      if (timer) clearInterval(timer);
      var v = 1; inp.value = 1; update();
      timer = setInterval(function () { v += 1; inp.value = v; update(); if (v >= N) { clearInterval(timer); timer = null; } }, reduce ? 40 : 140);
    }
    inp.addEventListener('input', function () { if (timer) { clearInterval(timer); timer = null; } update(); });
    btn.addEventListener('click', play);
    window.addEventListener('resize', update);
    update();
    if (!reduce) onVisible(root, function (vis) { if (vis) play(); }, true);
  })();
})();
