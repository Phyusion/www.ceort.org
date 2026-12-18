/* autoRECIST page: interactive figures. Plain ES5, no dependencies.
   Figures 2 to 4 adapt the models in "The Broken Instrument" (seankhozin.com/topology).
   Each block looks for its own markup and does nothing if it is absent. */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(name, attrs, parent) {
    var el = document.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(el);
    return el;
  }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function normCdf(z) {
    // Abramowitz and Stegun 7.1.26
    var t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2);
    return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
  }
  function category(pct) {
    if (pct <= -100) return 'CR';
    if (pct <= -30) return 'PR';
    if (pct >= 20) return 'PD';
    return 'SD';
  }
  var NAMES = { CR: 'Complete response', PR: 'Partial response', SD: 'Stable disease', PD: 'Progressive disease', NE: 'Not evaluable' };

  /* ---------- Figure 1: read a scan ---------- */
  (function () {
    var fig = $('#arRead');
    if (!fig) return;
    var input = $('input', fig), pct = $('.ar-read-pct', fig), cat = $('.ar-read-cat', fig);
    var mark = $('.ar-scale-mark', fig), lesion = $('.ar-read-lesion', fig), cal = $('.ar-read-cal', fig);
    var endR = $('.ar-cal-end-r', fig);
    function update() {
      var v = +input.value;
      var c = category(v);
      var k = Math.max(0, 1 + v / 100);
      pct.textContent = (v > 0 ? '+' : '') + v + '%';
      cat.textContent = NAMES[c];
      cat.setAttribute('data-cat', c);
      fig.setAttribute('data-cat', c);
      mark.style.left = ((v + 100) / 160 * 100) + '%';
      lesion.setAttribute('transform', 'translate(160 118) scale(' + k + ') translate(-160 -118)');
      lesion.style.opacity = k === 0 ? 0 : 1;
      // caliper spans the lesion diameter (baseline 112 px)
      var half = 56 * k;
      var line = $('line', cal);
      line.setAttribute('x1', 160 - half); line.setAttribute('x2', 160 + half);
      cal.querySelector('.ar-cal-end').setAttribute('x1', 160 - half); cal.querySelector('.ar-cal-end').setAttribute('x2', 160 - half);
      endR.setAttribute('x1', 160 + half); endR.setAttribute('x2', 160 + half);
      cal.style.opacity = k === 0 ? 0 : 1;
      input.setAttribute('aria-valuetext', v + '%, ' + NAMES[c]);
    }
    input.addEventListener('input', update);
    update();
  })();

  /* ---------- Reader-agreement matrix ---------- */
  (function () {
    var root = $('#arMatrix');
    if (!root) return;
    var TOTAL = 13677;
    var table = $('.ar-mx', root);
    var cells = $$('td[data-r]', table);
    var nOut = $('#arMxN'), pOut = $('#arMxPct'), tOut = $('#arMxText');
    var max = 0;
    cells.forEach(function (td) {
      var n = +td.textContent.replace(/,/g, '');
      td.setAttribute('data-n', n);
      if (n > max) max = n;
      td.tabIndex = 0;
      td.setAttribute('role', 'button');
      var r = td.getAttribute('data-r'), c = td.getAttribute('data-c');
      td.setAttribute('aria-label', 'Investigator ' + NAMES[r] + ', radiologist ' + NAMES[c] + ': ' + td.textContent + ' patients');
      if (r === c) td.classList.add('is-agree');
      if ((r === 'CR' && c === 'PD') || (r === 'PD' && c === 'CR')) td.classList.add('is-opposite');
    });
    // log-scaled shading carried by a CSS variable
    cells.forEach(function (td) {
      var n = +td.getAttribute('data-n');
      td.style.setProperty('--w', (Math.log(n + 1) / Math.log(max + 1)).toFixed(3));
    });
    var VIEWS = {
      agree: { filter: function (td) { return td.classList.contains('is-agree'); }, text: 'Both readers chose the same response category: the five cells on the diagonal.' },
      disagree: { filter: function (td) { return !td.classList.contains('is-agree'); }, text: 'Every off-diagonal cell: the two readers put the same patient in different categories.' },
      opposite: { filter: function (td) { return td.classList.contains('is-opposite'); }, text: 'One reader saw every target lesion disappear; the other saw the disease progress. Same scans, opposite verdicts.' }
    };
    function showView(v) {
      table.setAttribute('data-view', v);
      var sum = 0;
      cells.forEach(function (td) {
        var on = VIEWS[v].filter(td);
        td.classList.toggle('is-on', on);
        td.classList.remove('is-picked');
        if (on) sum += +td.getAttribute('data-n');
      });
      nOut.textContent = fmt(sum);
      pOut.textContent = (sum / TOTAL * 100).toFixed(1) + '% of all reads';
      tOut.textContent = VIEWS[v].text;
      $$('[data-view]', root).forEach(function (b) { if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === v)); });
    }
    function pick(td) {
      cells.forEach(function (o) { o.classList.toggle('is-picked', o === td); });
      var r = td.getAttribute('data-r'), c = td.getAttribute('data-c'), n = +td.getAttribute('data-n');
      nOut.textContent = fmt(n);
      pOut.textContent = (n / TOTAL * 100).toFixed(1) + '% of all reads';
      var rowTotal = 0;
      cells.forEach(function (o) { if (o.getAttribute('data-r') === r) rowTotal += +o.getAttribute('data-n'); });
      var share = (n / rowTotal * 100).toFixed(1);
      tOut.textContent = r === c
        ? 'Both readers called ' + NAMES[r].toLowerCase() + '. Of all patients the investigator called ' + NAMES[r].toLowerCase() + ', the radiologist agreed for ' + share + '%.'
        : 'Investigator: ' + NAMES[r].toLowerCase() + '. Radiologist: ' + NAMES[c].toLowerCase() + '. That is ' + share + '% of the patients the investigator called ' + NAMES[r].toLowerCase() + '.';
    }
    cells.forEach(function (td) {
      td.addEventListener('click', function () { pick(td); });
      td.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(td); } });
    });
    $$('button[data-view]', root).forEach(function (b) { b.addEventListener('click', function () { showView(b.getAttribute('data-view')); }); });
    showView('agree');
  })();

  /* ---------- Figure 2: attenuation ---------- */
  (function () {
    var fig = $('#arAtt');
    if (!fig) return;
    var mIn = $('[name="m"]', fig), dIn = $('[name="delta"]', fig);
    function out(k) { return $('[data-out="' + k + '"]', fig); }
    function update() {
      var m = +mIn.value / 100, d = +dIn.value;
      var f = 1 - 2 * m, obs = d * f, mult = 1 / (f * f);
      out('m').textContent = Math.round(m * 100) + '%';
      out('delta').textContent = d + ' pts';
      out('obs').textContent = obs.toFixed(1) + ' pts';
      out('lost').textContent = Math.round((1 - f) * 100) + '%';
      out('mult').textContent = mult < 10 ? mult.toFixed(1) + '\u00d7' : Math.round(mult) + '\u00d7';
      out('n').textContent = fmt(200 * mult);
      $('.ar-att-true', fig).style.width = (d / 40 * 100) + '%';
      $('.ar-att-obs', fig).style.width = Math.max(0, obs / 40 * 100) + '%';
      mIn.setAttribute('aria-valuetext', Math.round(m * 100) + '% misclassified');
      dIn.setAttribute('aria-valuetext', d + ' percentage points');
      $$('[data-preset]', fig).forEach(function (b) { b.setAttribute('aria-pressed', String(Math.abs(+b.getAttribute('data-preset') - +mIn.value) < 0.05)); });
    }
    mIn.addEventListener('input', update);
    dIn.addEventListener('input', update);
    $$('[data-preset]', fig).forEach(function (b) {
      b.addEventListener('click', function () { mIn.value = b.getAttribute('data-preset'); update(); });
    });
    update();
  })();

  /* ---------- Figure 3: instability at the cutoff ---------- */
  (function () {
    var fig = $('#arCoin');
    if (!fig) return;
    var tIn = $('[name="true"]', fig), sIn = $('[name="sd"]', fig);
    function update() {
      var t = +tIn.value, sd = +sIn.value;
      var pPR = normCdf((-30 - t) / sd);
      var pPD = 1 - normCdf((20 - t) / sd);
      var pSD = Math.max(0, 1 - pPR - pPD);
      [['PR', pPR], ['SD', pSD], ['PD', pPD]].forEach(function (x) {
        var row = $('[data-cat="' + x[0] + '"]', fig);
        $('b', row).style.width = (x[1] * 100) + '%';
        $('em', row).textContent = Math.round(x[1] * 100) + '%';
      });
      $('[data-out="true"]', fig).textContent = (t > 0 ? '+' : '') + t + '%';
      $('[data-out="sd"]', fig).textContent = '\u00b1' + sd + ' pts';
      $('[data-out="truth"]', fig).textContent = 'truly ' + NAMES[category(t)].toLowerCase();
      tIn.setAttribute('aria-valuetext', 'True change ' + t + '%');
      sIn.setAttribute('aria-valuetext', 'Reader variation ' + sd + ' points');
    }
    tIn.addEventListener('input', update);
    sIn.addEventListener('input', update);
    update();
  })();

  /* ---------- Figure 4: waterfall plots ---------- */
  function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  (function () {
    var fig = $('#arWf');
    if (!fig) return;
    var N = 30;
    var gen = {
      uniform: function (r) { return -21 - r() * 8; },
      deep: function (r, i) { return i < 6 ? -40 - r() * 35 : 4 + r() * 32; },
      none: function (r) { return -8 + r() * 46; }
    };
    var NOTES = {
      uniform: 'Drug A: every patient\u2019s tumors shrink by 21\u201329%. A real, reliable effect, and an objective response rate of zero.',
      deep: 'Drug B: one patient in five responds deeply; in the rest, tumors grow. The response rate looks like a signal, and it is the one the instrument rewards.',
      none: 'Drug C: no consistent effect. Most tumors grow.'
    };
    var data = {};
    Object.keys(gen).forEach(function (k, j) {
      var r = seeded(97 + j * 31), arr = [];
      for (var i = 0; i < N; i++) arr.push(Math.round(gen[k](r, i)));
      data[k] = arr.sort(function (a, b) { return b - a; });
    });
    var W = 600, H = 260, top = 14, bottom = 14;
    function yOf(v) { return top + (45 - v) / 125 * (H - top - bottom); }
    var chart = $('.ar-wf', fig);
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'none', class: 'ar-wf-svg', role: 'img', 'aria-label': 'Waterfall plot of simulated best percent change in tumor size for thirty patients' });
    svgEl('rect', { x: 0, y: yOf(-30), width: W, height: yOf(-80) - yOf(-30), class: 'ar-wf-band' }, svg);
    [[0, '0', 'ar-wf-zero'], [-30, 'PR \u221230%', 'ar-wf-thresh'], [20, 'PD +20%', 'ar-wf-thresh']].forEach(function (t) {
      svgEl('line', { x1: 0, x2: W, y1: yOf(t[0]), y2: yOf(t[0]), class: t[2], 'vector-effect': 'non-scaling-stroke' }, svg);
      var lab = document.createElement('span');
      lab.className = 'ar-wf-label';
      lab.style.top = (yOf(t[0]) / H * 100) + '%';
      lab.textContent = t[1];
      chart.appendChild(lab);
    });
    var bars = [], bw = W / N;
    for (var i = 0; i < N; i++) bars.push(svgEl('rect', { x: i * bw + 2, width: bw - 4, y: yOf(0), height: 1, class: 'ar-wf-bar' }, svg));
    chart.appendChild(svg);
    var btns = $$('[data-drug]', fig);
    function draw(k) {
      var arr = data[k], resp = 0, sum = 0, shrank = 0;
      arr.forEach(function (v, i) {
        var y0 = yOf(0), y1 = yOf(v);
        bars[i].setAttribute('y', Math.min(y0, y1));
        bars[i].setAttribute('height', Math.max(1, Math.abs(y1 - y0)));
        bars[i].setAttribute('class', 'ar-wf-bar' + (v <= -30 ? ' is-resp' : v < 0 ? ' is-shrink' : ' is-grow'));
        if (v <= -30) resp++;
        if (v < 0) shrank++;
        sum += v;
      });
      $('[data-out="orr"]', fig).textContent = Math.round(resp / N * 100) + '%';
      $('[data-out="shrank"]', fig).textContent = Math.round(shrank / N * 100) + '%';
      $('[data-out="mean"]', fig).textContent = (sum / N > 0 ? '+' : '') + Math.round(sum / N) + '%';
      $('.ar-wf-note', fig).textContent = NOTES[k];
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-drug') === k)); });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { draw(b.getAttribute('data-drug')); }); });
    draw('uniform');
  })();

  /* ---------- Figure 5: re-read simulator ---------- */
  (function () {
    var fig = $('#arReread');
    if (!fig) return;
    var TRUE = -28, SD = 10, MIN = -60, MAX = 40;
    var rows = { human: $('[data-row="human"]', fig), algo: $('[data-row="algo"]', fig) };
    var counts = { human: { PR: 0, SD: 0, PD: 0, n: 0 }, algo: { PR: 0, SD: 0, PD: 0, n: 0 } };
    var rand = seeded(20170);
    function gauss() { var u = 0, v = 0; while (u === 0) u = rand(); v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
    function x(v) { return Math.min(100, Math.max(0, (v - MIN) / (MAX - MIN) * 100)); }
    function label(k) {
      var c = counts[k];
      if (!c.n) { $('.ar-rr-count', rows[k]).textContent = ''; return; }
      $('.ar-rr-count', rows[k]).innerHTML = '<b>' + Math.round(c.PR / c.n * 100) + '%</b> called partial response &middot; ' + c.n + ' reads';
    }
    function addDot(k, v, delay) {
      var c = category(v);
      var dot = document.createElement('i');
      dot.className = 'ar-rr-dot ar-cat-' + c.toLowerCase();
      dot.style.left = x(v) + '%';
      dot.style.top = (k === 'algo' ? 50 : 18 + rand() * 64) + '%';
      if (!reduceMotion) dot.style.animationDelay = delay + 'ms';
      $('.ar-rr-strip', rows[k]).appendChild(dot);
      counts[k][c === 'CR' ? 'PR' : c]++;
      counts[k].n++;
    }
    function read() {
      for (var i = 0; i < 25; i++) {
        addDot('human', TRUE + gauss() * SD, i * 40);
        addDot('algo', TRUE, i * 40);
      }
      label('human'); label('algo');
    }
    function reset() {
      ['human', 'algo'].forEach(function (k) {
        $('.ar-rr-strip', rows[k]).innerHTML = '';
        counts[k] = { PR: 0, SD: 0, PD: 0, n: 0 };
        label(k);
      });
      rand = seeded(20170);
    }
    $('#arReadBtn').addEventListener('click', read);
    $('#arResetBtn').addEventListener('click', reset);
    read();
  })();

  /* ---------- Figure 6: ScaleNAS evidence ---------- */
  (function () {
    var fig = $('#arEvid');
    if (!fig) return;
    // Ma et al., Med Phys 2025, doi:10.1002/mp.17504
    var SETS = {
      internal: { label: 'Internal test: CUPA dataset, 525 patients with liver lesions, 3,495 lesions', sens: [71.4, 53.5], dice: [70.2, 73.9] },
      external: { label: 'External test: public colorectal liver metastases (TCIA-CRLM), 197 patients, 638 lesions', sens: [68.2, 84.1], dice: [64.2, 88.4] }
    };
    var btns = $$('[data-set]', fig);
    function show(k) {
      var s = SETS[k];
      $('.ar-ev-set', fig).textContent = s.label;
      ['sens', 'dice'].forEach(function (m) {
        var g = $('[data-metric="' + m + '"]', fig);
        $$('.ar-ev-bar', g).forEach(function (bar, i) {
          $('b', bar).style.width = s[m][i] + '%';
          $('em', bar).textContent = s[m][i].toFixed(1) + '%';
        });
      });
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-set') === k)); });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(b.getAttribute('data-set')); }); });
    show('internal');
  })();
})();
