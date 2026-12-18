/* Project Data Sphere page: DREAM Challenge and hybrid control figures.
   Figures 1 and 2 report published values (Guinney et al., Lancet Oncol
   2017). Figure 3 is an illustration of the hybrid design idea (Ventz et al.,
   Nat Commun 2022), not a sample-size calculation. */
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
  function num(n) { return Math.round(n).toLocaleString('en-US'); }
  function onVisible(el, cb, once) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { cb(e.isIntersecting); if (once && e.isIntersecting) io.disconnect(); });
    }, { threshold: 0.3 });
    io.observe(el);
  }

  /* ---------- Figure 1: the challenge, trial by trial ---------- */
  (function dream() {
    var svg = $('#pxDreamSvg'), root = $('#pxDream'); if (!svg || !root) return;
    var TRIALS = [
      { name: 'ASCENT2', n: 476, x: 20, role: 0 },
      { name: 'MAINSAIL', n: 526, x: 135, role: 0 },
      { name: 'VENICE', n: 598, x: 250, role: 0 },
      { name: 'ENTHUSE 33', n: 470, x: 580, role: 1 },
      { name: 'ENTHUSE M1', n: 266, x: 820, role: 2 }
    ];
    var COLS = 11, GAP = 9, TOP = 64, groups = [];
    TRIALS.forEach(function (t) {
      var g = svgEl('g', { 'class': 'px-trial px-role-' + t.role }, svg);
      svgText(t.name, { x: t.x, y: 22, 'class': 'px-t-name' }, g);
      svgText(num(t.n) + ' patients', { x: t.x, y: 40, 'class': 'px-t-n' }, g);
      var dots = Math.round(t.n / 4);
      for (var i = 0; i < dots; i++) {
        var c = i % COLS, r = Math.floor(i / COLS);
        svgEl('circle', { cx: t.x + 4 + c * GAP, cy: TOP + r * GAP, r: 3.3, 'class': 'px-dot', style: 'transition-delay:' + (reduce ? 0 : Math.round(i * 4)) + 'ms' }, g);
      }
      groups.push(g);
    });
    /* role brackets */
    function bracket(x1, x2, label, cls) {
      var y = 222;
      svgEl('path', { d: 'M' + x1 + ',' + (y - 6) + ' V' + y + ' H' + x2 + ' V' + (y - 6), 'class': 'px-br ' + cls }, svg);
      svgText(label, { x: (x1 + x2) / 2, y: y + 20, 'text-anchor': 'middle', 'class': 'px-br-l ' + cls }, svg);
    }
    bracket(20, 350, 'Training: outcomes released', 'px-b0');
    bracket(580, 680, 'Validation: outcomes hidden', 'px-b1');
    bracket(820, 920, 'Further validation', 'px-b2');
    /* model node */
    var mg = svgEl('g', { 'class': 'px-model' }, svg);
    svgEl('path', { d: 'M360,130 H430', 'class': 'px-arrow', 'marker-end': 'url(#pxArr)' }, mg);
    svgEl('path', { d: 'M514,130 H568', 'class': 'px-arrow', 'marker-end': 'url(#pxArr)' }, mg);
    svgEl('path', { d: 'M690,130 H808', 'class': 'px-arrow px-arrow-2', 'marker-end': 'url(#pxArr)' }, mg);
    var defs = svgEl('defs', {}, svg);
    var mk = svgEl('marker', { id: 'pxArr', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
    svgEl('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#8A8A99' }, mk);
    svgEl('rect', { x: 436, y: 100, width: 72, height: 60, rx: 3, 'class': 'px-model-box' }, mg);
    svgText('50', { x: 472, y: 130, 'text-anchor': 'middle', 'class': 'px-model-n' }, mg);
    svgText('models', { x: 472, y: 148, 'text-anchor': 'middle', 'class': 'px-model-l' }, mg);
    var score = svgText('', { x: 472, y: 186, 'text-anchor': 'middle', 'class': 'px-model-s' }, mg);

    var READ = [
      '1,600 comparator-arm patients from three trials, each with more than 150 curated clinical variables and their survival outcomes, were released for teams to train models.',
      'Teams predicted survival for 470 ENTHUSE 33 patients whose outcomes they never saw. The winning model reached an iAUC of 0.791, against 0.743 for the reference model.',
      'On 266 placebo-treated patients from a fifth trial, ENTHUSE M1, the winning model held its performance, with an iAUC of 0.768.'
    ];
    var SCORE = ['Training', 'iAUC 0.791', 'iAUC 0.768'];
    var btns = $$('.px-stage button', root), cur = -1, timer = null;
    function set(s) {
      cur = s; press(btns, btns[s]);
      svg.setAttribute('data-stage', s);
      $('#pxStageRead').textContent = READ[s];
      score.textContent = SCORE[s];
    }
    var touched = false;
    btns.forEach(function (b) { b.addEventListener('click', function () { touched = true; stop(); set(+b.getAttribute('data-s')); }); });
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    set(0);
    if (!reduce) {
      svg.setAttribute('data-stage', 'pre');
      onVisible(svg, function (v) {
        if (!v) return;
        if (touched) { svg.setAttribute('data-stage', cur); return; }
        set(0);
        timer = setInterval(function () { if (touched || cur >= 2) { stop(); return; } set(cur + 1); }, 4200);
      }, true);
    }
  })();

  /* ---------- Figure 2: discrimination and risk separation ---------- */
  (function scoreFig() {
    var svg = $('#pxScoreSvg'), root = $('#pxScore'); if (!svg || !root) return;
    var btns = $$('[data-m]', root);
    var X0 = 200, X1 = 530;
    function narrow() { return window.innerWidth <= 768; }
    function axis(ticks, fx, fmt) {
      ticks.forEach(function (t) {
        var x = fx(t);
        svgEl('line', { x1: x, y1: 30, x2: x, y2: 200, 'class': 'px-grid' }, svg);
        svgText(fmt(t), { x: x, y: 222, 'text-anchor': 'middle', 'class': 'px-tick' }, svg);
      });
    }
    function drawAuc() {
      clear(svg);
      var fx = function (v) { return X0 + (v - 0.5) / 0.5 * (X1 - X0); };
      axis([0.5, 0.6, 0.7, 0.8, 0.9, 1.0], fx, function (t) { return t.toFixed(1); });
      svgText('chance', { x: X0, y: 240, 'text-anchor': 'middle', 'class': 'px-tick px-tick-em' }, svg);
      var rows = [
        { l1: 'Reference model', l2: 'ENTHUSE 33', v: 0.743, c: 'px-bar-ref' },
        { l1: 'Winning model', l2: 'ENTHUSE 33', v: 0.791, c: 'px-bar-win' },
        { l1: 'Winning model', l2: 'ENTHUSE M1', v: 0.768, c: 'px-bar-win2' }
      ];
      rows.forEach(function (r, i) {
        var y = 44 + i * 54;
        svgText(r.l1, { x: 0, y: y + 12, 'class': 'px-row-l' }, svg);
        svgText(r.l2, { x: 0, y: y + (narrow() ? 36 : 29), 'class': 'px-row-s' }, svg);
        var bar = svgEl('rect', { x: X0, y: y, width: 0, height: 26, rx: 2, 'class': 'px-bar ' + r.c }, svg);
        var lab = svgText(r.v.toFixed(3), { x: fx(r.v) + 8, y: y + 18, 'class': 'px-val', opacity: 0 }, svg);
        setTimeout(function () { bar.setAttribute('width', fx(r.v) - X0); lab.setAttribute('opacity', 1); }, reduce ? 0 : 60 + i * 160);
      });
      $('#pxScoreRead').innerHTML = 'On the blinded trial, the winning model&rsquo;s iAUC was <b>0.791</b> against <b>0.743</b> for the reference model, a gain the study judged decisive (Bayes factor above 20).';
    }
    function drawHr() {
      clear(svg);
      var lg = function (v) { return Math.log(v); };
      var fx = function (v) { return X0 + (lg(v) - lg(1)) / (lg(6) - lg(1)) * (X1 - X0); };
      axis([1, 2, 3, 4, 5, 6], fx, function (t) { return String(t); });
      svgText('no separation', { x: X0, y: 240, 'text-anchor': 'middle', 'class': 'px-tick px-tick-em' }, svg);
      var rows = [
        { l1: 'Reference model', v: 2.56, lo: 1.85, hi: 3.53, c: 'px-ci-ref' },
        { l1: 'Winning model', v: 3.32, lo: 2.39, hi: 4.62, c: 'px-ci-win' }
      ];
      rows.forEach(function (r, i) {
        var y = 70 + i * 74;
        svgText(r.l1, { x: 0, y: y + 5, 'class': 'px-row-l' }, svg);
        svgText('ENTHUSE 33', { x: 0, y: y + (narrow() ? 30 : 22), 'class': 'px-row-s' }, svg);
        var g = svgEl('g', { 'class': 'px-ci ' + r.c, opacity: 0 }, svg);
        svgEl('line', { x1: fx(r.lo), y1: y, x2: fx(r.hi), y2: y, 'class': 'px-ci-line' }, g);
        svgEl('line', { x1: fx(r.lo), y1: y - 7, x2: fx(r.lo), y2: y + 7, 'class': 'px-ci-line' }, g);
        svgEl('line', { x1: fx(r.hi), y1: y - 7, x2: fx(r.hi), y2: y + 7, 'class': 'px-ci-line' }, g);
        svgEl('circle', { cx: fx(r.v), cy: y, r: 7, 'class': 'px-ci-pt' }, g);
        svgText(r.v.toFixed(2) + ' (' + r.lo.toFixed(2) + '\u2013' + r.hi.toFixed(2) + ')', { x: fx(r.v), y: y - 16, 'text-anchor': 'middle', 'class': 'px-val' }, g);
        setTimeout(function () { g.setAttribute('opacity', 1); }, reduce ? 0 : 60 + i * 200);
      });
      $('#pxScoreRead').innerHTML = 'Patients the winning model called high risk had a <b>3.32</b>-fold higher hazard of death than those it called low risk, against <b>2.56</b> for the reference model. Both separations were significant (p &lt; 0.0001).';
    }
    function set(m) { press(btns, $('[data-m="' + m + '"]', root)); if (m === 'hr') drawHr(); else drawAuc(); }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.getAttribute('data-m')); }); });
    set('auc');
    onVisible(svg, function (v) { if (v) set($('[data-m][aria-pressed="true"]', root).getAttribute('data-m')); }, true);
  })();

  /* ---------- Figure 3: hybrid control design ---------- */
  (function hybrid() {
    var svg = $('#pxHybSvg'), root = $('#pxHyb'); if (!svg || !root) return;
    var nIn = $('#pxN'), eIn = $('#pxE'), btns = $$('[data-d]', root), design = 'hyb';
    var COLS = 15, SP = 26, R = 8.5, X = 28, PER = 4;
    function gcd(a, b) { return b ? gcd(b, a % b) : a; }
    function ratio(a, b) {
      if (!b) return 'All';
      var r = a / b;
      if (Math.abs(r - Math.round(r)) < 0.05) return Math.round(r) + ':1';
      return r.toFixed(1) + ':1';
    }
    function draw() {
      var N = +nIn.value, half = N / 2;
      eIn.max = half;
      if (design === 'rct') eIn.value = 0;
      if (design === 'eca') eIn.value = half;
      eIn.disabled = design !== 'hyb';
      var E = Math.min(+eIn.value, half);
      var exp = half + E, ctl = half - E;
      $('#pxNOut').textContent = num(N);
      $('#pxEOut').textContent = num(E);
      $('#pxEHint').textContent = 'of ' + num(half) + ' control patients';
      $('#pxExp').textContent = num(exp);
      $('#pxCtl').textContent = num(ctl);
      $('#pxRatio').textContent = ratio(exp, ctl);
      var read;
      if (design === 'rct') read = 'All ' + num(N) + ' patients are enrolled and randomized evenly: ' + num(ctl) + ' receive standard therapy so the new treatment can be compared fairly.';
      else if (design === 'eca') read = 'All ' + num(N) + ' enrolled patients receive the experimental therapy. The comparison rests entirely on ' + num(E) + ' patients from prior trials, with no randomized check that they are comparable.';
      else read = 'Borrowing ' + num(E) + ' patients from prior trials lets ' + num(exp) + ' of ' + num(N) + ' enrolled patients receive the experimental therapy. The ' + num(ctl) + ' randomized controls remain, to test whether the external patients behave like them.';
      $('#pxHybRead').textContent = read;

      clear(svg);
      var nd = Math.round(N / PER), ed = Math.round(E / PER), cd = Math.round(ctl / PER);
      var rows = Math.ceil(nd / COLS);
      svgText('ENROLLED IN THIS TRIAL', { x: X - 10, y: 18, 'class': 'px-h-cap' }, svg);
      svgEl('rect', { x: X - 16, y: 28, width: COLS * SP + 6, height: rows * SP + 14, rx: 3, 'class': 'px-h-box' }, svg);
      /* controls placed last so they read as a block */
      for (var i = 0; i < nd; i++) {
        var c = i % COLS, r = Math.floor(i / COLS);
        var isCtl = i >= nd - cd;
        svgEl('circle', { cx: X + c * SP, cy: 46 + r * SP, r: R, 'class': isCtl ? 'px-h-ctl' : 'px-h-exp' }, svg);
      }
      var y0 = 46 + rows * SP + 34;
      svgText('FROM PRIOR TRIALS IN PROJECT DATA SPHERE', { x: X - 10, y: y0, 'class': 'px-h-cap' }, svg);
      var erows = Math.max(1, Math.ceil(ed / COLS));
      svgEl('rect', { x: X - 16, y: y0 + 10, width: COLS * SP + 6, height: erows * SP + 14, rx: 3, 'class': 'px-h-box px-h-box-ext' }, svg);
      for (var k = 0; k < ed; k++) {
        svgEl('circle', { cx: X + (k % COLS) * SP, cy: y0 + 28 + Math.floor(k / COLS) * SP, r: R, 'class': 'px-h-ext' }, svg);
      }
      if (!ed) svgText('None borrowed', { x: X - 4, y: y0 + 33, 'class': 'px-h-none' }, svg);
      svg.setAttribute('viewBox', '0 0 410 ' + Math.max(260, y0 + erows * SP + 34));
    }
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        design = b.getAttribute('data-d'); press(btns, b);
        if (design === 'hyb' && (+eIn.value === 0 || +eIn.value >= +nIn.value / 2)) eIn.value = Math.round(+nIn.value / 4 / 5) * 5;
        draw();
      });
    });
    nIn.addEventListener('input', function () { if (design === 'hyb') eIn.value = Math.min(+eIn.value, +nIn.value / 2); draw(); });
    eIn.addEventListener('input', draw);
    draw();
  })();
})();
