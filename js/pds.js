/* Project Data Sphere page: interactive components.
   Plain ES5-compatible script, no dependencies. */
(function () {
  'use strict';

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- In-page navigation: scroll spy ---------- */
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
        if (a) {
          a.classList.add('is-active');
          a.setAttribute('aria-current', 'true');
          var list = a.closest('ul');
          if (list && list.scrollWidth > list.clientWidth) {
            list.scrollTo({ left: a.offsetLeft - 24, behavior: 'smooth' });
          }
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) obs.observe(el);
    });
  })();

  /* ---------- Open-access comparison toggle ---------- */
  (function () {
    var tabs = $$('.ds-toggle [role="tab"]');
    var vals = $$('.ds-compare-val');
    if (!tabs.length) return;
    function show(model) {
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-model') === model;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      vals.forEach(function (v) { v.textContent = v.getAttribute('data-' + model); });
      $('#ds-compare-body').setAttribute('data-model', model);
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { show(t.getAttribute('data-model')); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          var n = tabs[(i + 1) % tabs.length];
          n.focus(); show(n.getAttribute('data-model'));
        }
      });
    });
    show('open');
  })();

  /* ---------- Tumor-type donut ---------- */
  (function () {
    var svg = $('#dsDonut');
    if (!svg) return;
    // Catalog tumor-type assignments (approved datasets). Shown as percentages only.
    var raw = [
      ['Breast', 44], ['Prostate', 38], ['Lung', 32], ['Leukemia/Lymphoma', 29], ['Colorectal', 25], ['CNS', 11],
      ['Head and Neck', 9], ['Sarcoma', 8], ['Esophageal', 8], ['Pancreas', 7], ['Neuroblastoma', 6],
      ['Multiple Myeloma', 6], ['Kidney', 6], ['Unspecified Adult Solid Tumor', 5], ['Liver', 4], ['Eye', 3]
    ];
    var colors = ['#2F64B0', '#C29A1E', '#2E9466', '#7A6FB8', '#C0703F', '#2AA0B8'];
    var otherColor = '#B9B9C2';
    var total = raw.reduce(function (s, r) { return s + r[1]; }, 0);
    function pct(n) { return (n / total * 100); }
    function fmt(p) { return p.toFixed(1) + '%'; }
    var top = raw.slice(0, 6);
    var rest = raw.slice(6);
    var restSum = rest.reduce(function (s, r) { return s + r[1]; }, 0);
    var slices = top.map(function (r, i) { return { name: r[0], p: pct(r[1]), color: colors[i] }; });
    slices.push({ name: 'Other', p: pct(restSum), color: otherColor, other: true });

    var NS = 'http://www.w3.org/2000/svg';
    var cx = 160, cy = 160, R = 140, r = 92, gap = 0.012; // gap in radians on each side
    function pt(rad, a) { return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; }
    function arc(a0, a1) {
      var large = (a1 - a0) > Math.PI ? 1 : 0;
      var p0 = pt(R, a0), p1 = pt(R, a1), p2 = pt(r, a1), p3 = pt(r, a0);
      return 'M' + p0 + 'A' + R + ',' + R + ' 0 ' + large + ' 1 ' + p1 +
        'L' + p2 + 'A' + r + ',' + r + ' 0 ' + large + ' 0 ' + p3 + 'Z';
    }

    var legend = $('#dsLegend');
    var tip = $('#dsTooltip');
    var cPct = $('#dsDonutPct'), cName = $('#dsDonutName');
    var otherBox = $('#dsOther');
    var paths = [];
    var a = 0;
    slices.forEach(function (s, i) {
      var a1 = a + s.p / 100 * Math.PI * 2;
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', arc(a + gap, a1 - gap));
      path.setAttribute('fill', s.color);
      path.setAttribute('class', 'ds-slice');
      path.setAttribute('tabindex', '0');
      path.setAttribute('role', 'button');
      path.setAttribute('aria-label', s.name + ', ' + fmt(s.p));
      s.mid = (a + a1) / 2;
      svg.appendChild(path);
      paths.push(path);
      a = a1;

      var li = document.createElement('li');
      li.innerHTML = '<button type="button" data-i="' + i + '"><span class="ds-swatch" style="background:' + s.color +
        '"></span><span class="ds-leg-name">' + esc(s.name) + '</span><span class="ds-leg-pct">' + fmt(s.p) + '</span></button>';
      legend.appendChild(li);
    });

    var otherList = $('#dsOtherList');
    rest.forEach(function (r) {
      var li = document.createElement('li');
      li.innerHTML = '<span>' + esc(r[0]) + '</span><span class="ds-leg-pct">' + fmt(pct(r[1])) + '</span>';
      otherList.appendChild(li);
    });

    var locked = -1;
    function focusSlice(i, showTip) {
      paths.forEach(function (p, j) { p.classList.toggle('is-dim', i >= 0 && j !== i); });
      $$('button', legend).forEach(function (b, j) { b.classList.toggle('is-active', j === i); });
      if (i < 0) {
        cPct.textContent = '20+'; cName.textContent = 'Tumor Types';
        tip.hidden = true; otherBox.hidden = true; return;
      }
      var s = slices[i];
      cPct.textContent = fmt(s.p); cName.textContent = s.name;
      otherBox.hidden = !s.other;
      if (showTip) {
        var p = pt((R + r) / 2, s.mid);
        var box = svg.getBoundingClientRect();
        var scale = box.width / 320;
        tip.style.left = (p[0] * scale) + 'px';
        tip.style.top = (p[1] * scale) + 'px';
        tip.innerHTML = '<strong>' + esc(s.name) + '</strong><span>' + fmt(s.p) + ' of catalog</span>';
        tip.hidden = false;
      } else {
        tip.hidden = true;
      }
    }
    paths.forEach(function (p, i) {
      p.addEventListener('mouseenter', function () { if (locked < 0) focusSlice(i, true); });
      p.addEventListener('mouseleave', function () { if (locked < 0) focusSlice(-1); });
      p.addEventListener('focus', function () { focusSlice(i, true); });
      p.addEventListener('blur', function () { if (locked < 0) focusSlice(-1); });
      p.addEventListener('click', function () { locked = locked === i ? -1 : i; focusSlice(locked, locked >= 0); });
      p.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); locked = locked === i ? -1 : i; focusSlice(locked, true); }
      });
    });
    $$('button', legend).forEach(function (b) {
      var i = +b.getAttribute('data-i');
      b.addEventListener('mouseenter', function () { if (locked < 0) focusSlice(i, false); });
      b.addEventListener('mouseleave', function () { if (locked < 0) focusSlice(-1); });
      b.addEventListener('click', function () { locked = locked === i ? -1 : i; focusSlice(locked, false); });
    });

    // Table view
    var tbody = $('#dsTumorTable tbody');
    raw.forEach(function (r) {
      var tr = document.createElement('tr');
      tr.innerHTML = '<td>' + esc(r[0]) + '</td><td class="num">' + fmt(pct(r[1])) + '</td>';
      tbody.appendChild(tr);
    });
    $$('.ds-seg button').forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.getAttribute('data-view');
        $$('.ds-seg button').forEach(function (x) {
          var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        $$('.ds-chart-body').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== v; });
      });
    });
  })();

  /* ---------- Milestone timeline ---------- */
  (function () {
    var wrap = $('#dsYears');
    if (!wrap) return;
    var items = [
      ['2001', 'The CEO Roundtable on Cancer is founded at the request of President George H. W. Bush.', 'PDS Briefing'],
      ['2012', 'Project Data Sphere is founded as an initiative of the CEORT Life Sciences Consortium. Cancer Discovery reports \u201cData Sphere Shares Clinical Trial Information.\u201d', 'PMID 23230173'],
      ['2013', 'JNCI reports PDS plans to make cancer clinical trial data publicly available.', 'PMID 23904505'],
      ['2014', 'In April the platform launches publicly, hosted by SAS Institute, with founding contributors including AstraZeneca, Bayer, Celgene, Janssen, Pfizer, and Sanofi.', 'Forbes, BMJ, PharmaTimes, Healio'],
      ['2015', 'The Prostate Cancer DREAM Challenge launches with Sage Bionetworks, Sanofi, AstraZeneca, and the Prostate Cancer Foundation. The Oncologist publishes the PDS initiative overview.', 'PMIDs 25876994, 25777346'],
      ['2017', 'DREAM Challenge results are published in Lancet Oncology. Experimental arms are added, NCTN and NCORP archive data are integrated, and the NEJM Sounding Board describes the open-access model. In September the Global Oncology Big Data Alliance is formed with Merck KGaA, Darmstadt, Germany. By December the platform surpasses 100,000 patient lives.', 'PMIDs 27864015, 28328337; PR Newswire; Applied Clinical Trials'],
      ['2018', 'A health disparities linkage with the Medical Expenditure Panel Survey begins in collaboration with RTI International.', 'PDS Briefing'],
      ['2019', 'The irAE program launches at the 7th FDA-PDS Symposium. The Images and Algorithms (autoRECIST) program begins, and small cell lung cancer external control arm work is presented at the FDA.', 'irAE Program Overview; PDS Portfolio'],
      ['2021', 'Consensus definitions for neurologic irAEs and a call to action on irAEs are published in JITC. A Lancet Oncology review addresses external data in trial design.', 'PMIDs 34281989, 34215691, 34592195'],
      ['2022', 'irAE work informs FDA guidance. The Merkel Cell Carcinoma Patient Registry enrolls its first patient. A hybrid controlled trial design is published in Nature Communications.', 'PDS Briefing; PMID 36184621'],
      ['2023', 'Standardised MedDRA Query terms are approved and irAE ICD-10 code proposals are submitted to the CDC. A Research Salon is held at the Burroughs Wellcome Fund.', 'irAE Program Overview'],
      ['2024', 'The ASPIRE patient advocacy initiative launches. Dermatologic irAE definitions are published. Four irAE ICD-10-CM codes take effect on October 1, and STORIES becomes an ASCO Community of Practice.', 'ASCO Post; PMID 38599660; PDS Briefing'],
      ['2025', 'Endocrine and ophthalmic irAE definitions are published. A digital histopathology symposium is held with the FDA, and the Total Tumor Burden Initiative is presented at the CEORT Annual Meeting.', 'PMIDs 41093625, 40199607'],
      ['2026', 'The platform reaches 252+ datasets, 250,000+ patient lives, 3,000+ researchers, 26,000+ downloads, and 11 FDA-PDS symposia.', 'PDS Briefing']
    ];
    var big = $('#dsYearBig'), txt = $('#dsYearText'), src = $('#dsYearSrc');
    var btns = items.map(function (it, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.textContent = it[0];
      b.addEventListener('click', function () { show(i); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') { e.preventDefault(); show(Math.min(cur + 1, items.length - 1), true); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); show(Math.max(cur - 1, 0), true); }
      });
      wrap.appendChild(b);
      return b;
    });
    var cur = 0;
    function show(i, focus) {
      cur = i;
      btns.forEach(function (b, j) {
        b.setAttribute('aria-selected', j === i ? 'true' : 'false');
        b.tabIndex = j === i ? 0 : -1;
        b.classList.toggle('is-past', j < i);
      });
      big.textContent = items[i][0];
      txt.textContent = items[i][1];
      src.textContent = 'Source: ' + items[i][2];
      if (focus) btns[i].focus();
      var b = btns[i];
      if (wrap.scrollWidth > wrap.clientWidth) wrap.scrollTo({ left: b.offsetLeft - wrap.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' });
      $('#dsPrev').disabled = i === 0;
      $('#dsNext').disabled = i === items.length - 1;
    }
    $('#dsPrev').addEventListener('click', function () { show(Math.max(cur - 1, 0)); });
    $('#dsNext').addEventListener('click', function () { show(Math.min(cur + 1, items.length - 1)); });
    show(3);
  })();

  /* ---------- Program filters and expanders ---------- */
  (function () {
    var grid = $('#dsPrograms');
    if (!grid) return;
    var cards = $$('.ds-program', grid);
    $$('#programs .ds-chip').forEach(function (chip, _, all) {
      chip.addEventListener('click', function () {
        var f = chip.getAttribute('data-filter');
        all.forEach(function (c) { var on = c === chip; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        cards.forEach(function (c) {
          c.hidden = !(f === 'all' || (' ' + c.getAttribute('data-cat') + ' ').indexOf(' ' + f + ' ') > -1);
        });
      });
    });
    cards.forEach(function (c) {
      var btn = $('.ds-program-toggle', c), body = $('.ds-program-body', c);
      if (!btn || !body) return;
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        btn.querySelector('span').textContent = open ? '+' : '\u2212';
        body.hidden = open;
        c.classList.toggle('is-open', !open);
      });
    });
  })();

  /* ---------- Key-message accordion ---------- */
  (function () {
    var heads = $$('#dsAccordion .ds-acc-head');
    heads.forEach(function (h) {
      h.addEventListener('click', function () {
        var open = h.getAttribute('aria-expanded') === 'true';
        heads.forEach(function (x) { x.setAttribute('aria-expanded', 'false'); x.nextElementSibling.hidden = true; });
        if (!open) { h.setAttribute('aria-expanded', 'true'); h.nextElementSibling.hidden = false; }
      });
    });
  })();

  /* ---------- Publications explorer ---------- */
  (function () {
    var list = $('#dsPubList');
    var data = window.PDS_PUBS;
    if (!list || !data) return;
    var search = $('#dsPubSearch'), cat = $('#dsPubCat'), sort = $('#dsPubSort');
    var count = $('#dsPubCount'), more = $('#dsPubMore');
    var PAGE = 12, shown = PAGE;
    var cats = [];
    data.forEach(function (d) { if (cats.indexOf(d.c) < 0) cats.push(d.c); });
    cats.forEach(function (c) {
      var o = document.createElement('option'); o.value = c; o.textContent = c; cat.appendChild(o);
    });
    function yr(d) { var n = parseInt(d.y, 10); return isNaN(n) ? 0 : n; }
    function render() {
      var q = search.value.trim().toLowerCase();
      var c = cat.value;
      var rows = data.filter(function (d) {
        if (c && d.c !== c) return false;
        if (!q) return true;
        return (d.t + ' ' + d.id + ' ' + d.y).toLowerCase().indexOf(q) > -1;
      });
      rows.sort(function (a, b) { return sort.value === 'old' ? (yr(a) || 9999) - (yr(b) || 9999) : yr(b) - yr(a); });
      count.textContent = rows.length === data.length ? 'Showing all ' + rows.length + ' entries' :
        rows.length + ' of ' + data.length + ' entries match';
      var html = rows.slice(0, shown).map(function (d) {
        var text = esc(d.t);
        if (d.j && d.t.slice(-d.j.length) === d.j) {
          text = esc(d.t.slice(0, -d.j.length)) + '<em>' + esc(d.j) + '</em>';
        }
        var idLabel = d.id || 'Publisher';
        var link = d.u ? '<a href="' + esc(d.u) + '" target="_blank" rel="noopener">' + esc(idLabel) + ' <span class="arrow">&rarr;</span></a>' : esc(idLabel);
        return '<li class="ds-pub"><span class="ds-pub-year">' + esc(d.y) + '</span><div><p>' + text +
          '</p><div class="ds-pub-meta"><span class="ds-pub-cat">' + esc(d.c) + '</span>' + link + '</div></div></li>';
      }).join('');
      list.innerHTML = html || '<li class="ds-pub-empty">No publications match your search.</li>';
      more.hidden = rows.length <= shown;
    }
    var t;
    search.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { shown = PAGE; render(); }, 150); });
    cat.addEventListener('change', function () { shown = PAGE; render(); });
    sort.addEventListener('change', render);
    more.addEventListener('click', function () { shown += PAGE * 2; render(); });
    render();
  })();

})();
