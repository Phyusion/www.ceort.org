/* Program pages (e.g. iraes.html): reusable interactive components.
   Every component looks for its own markup and does nothing if it is absent,
   so new program pages can use any subset. Plain ES5, no dependencies.
   Content is written in the HTML, so the page reads fully without script. */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Sticky sub-navigation: scroll spy ---------- */
  (function () {
    var nav = $('#dsSubnav');
    if (!nav || !('IntersectionObserver' in window)) return;
    var links = $$('a', nav);
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.classList.remove('is-active'); a.removeAttribute('aria-current'); });
        var a = map[e.target.id];
        if (!a) return;
        a.classList.add('is-active');
        a.setAttribute('aria-current', 'true');
        var list = a.closest('ul');
        if (list && list.scrollWidth > list.clientWidth) {
          list.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) obs.observe(el);
    });
  })();

  /* ---------- Generic tab set (ARIA tabs pattern) ----------
     tablist: [role=tablist] holding [role=tab] buttons with aria-controls.
     opts.orientation 'vertical' uses Up/Down as well as Left/Right. */
  function tabs(tablist, opts) {
    opts = opts || {};
    var list = $$('[role="tab"]', tablist);
    var panels = list.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var current = 0;
    function show(i, focus) {
      current = (i + list.length) % list.length;
      list.forEach(function (t, j) {
        var on = j === current;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle('is-past', j < current);
        if (panels[j]) panels[j].hidden = !on;
      });
      if (focus) list[current].focus();
      if (opts.onChange) opts.onChange(current, list.length);
    }
    list.forEach(function (t, i) {
      t.addEventListener('click', function () { show(i); });
      t.addEventListener('keydown', function (e) {
        var k = e.key;
        if (k === 'ArrowRight' || k === 'ArrowDown') { e.preventDefault(); show(current + 1, true); }
        else if (k === 'ArrowLeft' || k === 'ArrowUp') { e.preventDefault(); show(current - 1, true); }
        else if (k === 'Home') { e.preventDefault(); show(0, true); }
        else if (k === 'End') { e.preventDefault(); show(list.length - 1, true); }
      });
    });
    var start = 0;
    list.forEach(function (t, i) { if (t.getAttribute('aria-selected') === 'true') start = i; });
    show(start);
    return { show: show, get: function () { return current; }, count: list.length };
  }

  /* ---------- Journey: chapter tabs with earlier / later ---------- */
  (function () {
    var tl = $('.pg-phase-tabs');
    if (!tl) return;
    var prev = $('#phPrev'), next = $('#phNext'), bar = $('#phProgress');
    var t = tabs(tl, {
      onChange: function (i, n) {
        if (prev) prev.disabled = i === 0;
        if (next) next.disabled = i === n - 1;
        if (bar) bar.style.width = ((i + 1) / n * 100) + '%';
        var active = tl.querySelector('[aria-selected="true"]');
        if (active && tl.scrollWidth > tl.clientWidth) {
          tl.scrollTo({ left: active.offsetLeft - 24, behavior: 'smooth' });
        }
      }
    });
    if (prev) prev.addEventListener('click', function () { if (t.get() > 0) t.show(t.get() - 1); });
    if (next) next.addEventListener('click', function () { if (t.get() < t.count - 1) t.show(t.get() + 1); });
  })();

  /* ---------- Organ-system explorer (bar chart as tabs) and code anatomy ---------- */
  $$('.pg-organ-list, .pg-bars, .pg-code-parts, [data-tabs]').forEach(function (tl) { tabs(tl); });

  /* ---------- Milestone filter ---------- */
  (function () {
    var group = $('#msFilters');
    var items = $$('#msList > li');
    var count = $('#msCount');
    if (!group || !items.length) return;
    var chips = $$('.ds-chip', group);
    function apply(f) {
      var n = 0;
      items.forEach(function (li) {
        var on = f === 'all' || (' ' + li.getAttribute('data-cat') + ' ').indexOf(' ' + f + ' ') > -1;
        li.hidden = !on;
        if (on) n++;
      });
      chips.forEach(function (c) {
        var on = c.getAttribute('data-filter') === f;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (count) count.textContent = n + (n === 1 ? ' milestone' : ' milestones');
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () { apply(c.getAttribute('data-filter')); });
    });
    apply('all');
  })();

  /* ---------- Detection dot grid ---------- */
  (function () {
    var grid = $('#pgDots');
    if (!grid) return;
    var methods = {
      icd: { found: 69, label: 'ICD codes', cap: 'Confirmed severe irAEs found by ICD codes. About 31 go unrecorded.' },
      llm: { found: 95, label: 'the language model', cap: 'Confirmed severe irAEs found by the language model. About 5 are missed.' }
    };
    var dots = [];
    for (var i = 0; i < 100; i++) {
      var d = document.createElement('span');
      d.className = 'pg-dot';
      grid.appendChild(d);
      dots.push(d);
    }
    var found = $('#pgFound'), cap = $('#pgCaption');
    var btns = $$('[data-method]');
    function show(m) {
      var cfg = methods[m];
      dots.forEach(function (d, j) { d.classList.toggle('is-found', j < cfg.found); });
      if (found) found.textContent = cfg.found;
      if (cap) cap.textContent = cfg.cap;
      grid.setAttribute('aria-label', 'Of 100 confirmed severe irAEs, ' + cfg.label + ' find about ' + cfg.found + '.');
      btns.forEach(function (b) {
        var on = b.getAttribute('data-method') === m;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
        b.tabIndex = on ? 0 : -1;
      });
    }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { show(b.getAttribute('data-method')); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = btns[(i + 1) % btns.length];
          n.focus(); show(n.getAttribute('data-method'));
        }
      });
    });
    show('icd');
  })();
})();
