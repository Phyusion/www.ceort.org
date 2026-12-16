/* News & Press page: press-release topic filter and media coverage list.
   Plain ES5-compatible script, no dependencies. */
(function () {
  'use strict';

  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function chips(groupSel, attr, onPick) {
    $$(groupSel + ' .ds-chip').forEach(function (chip, _, all) {
      chip.addEventListener('click', function () {
        all.forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('is-active', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        onPick(chip.getAttribute(attr));
      });
    });
  }

  /* ---------- Press releases: filter by organization ---------- */
  chips('#newsFilters', 'data-topic', function (topic) {
    $$('#newsGrid .news-card').forEach(function (card) {
      card.hidden = !(topic === 'all' || card.getAttribute('data-topic') === topic);
    });
  });

  /* ---------- Media coverage ---------- */
  (function () {
    var list = document.getElementById('coverageList');
    if (!list) return;
    var items = [
      ['Dec 2012', 2012, 'Nature Biotechnology', 'FDA to oversee reporting of clinical trials', 'https://www.nature.com/articles/nbt1212-1163'],
      ['Apr 2014', 2014, 'Forbes', 'Big Pharma Opens New Chapter on Big Data Collaboration', 'https://www.forbes.com/sites/danmunro/2014/04/08/big-pharma-opens-new-chapter-on-big-data-collaboration/'],
      ['Apr 2014', 2014, 'The BMJ', 'US website is launched to share cancer trial data', 'https://www.bmj.com/content/348/bmj.g2742.short'],
      ['Apr 2014', 2014, 'Healio HemOnc Today', 'Project Data Sphere launch coverage', 'https://cm.healio.com/news/hematology-oncology/20140408/hot0414datasphere_10_3928_1081_597x_20140401_07_1340099'],
      ['Apr 2014', 2014, 'PharmaTimes', 'Project Data Sphere data-sharing platform launched', 'https://pharmatimes.com/news/project_data_sphere_data-sharing_platform_launched_1001803/'],
      ['Apr 2014', 2014, 'Outsourcing-Pharma', 'SAS platform used to share big pharma cancer trial data', 'https://www.outsourcing-pharma.com/Article/2014/04/24/SAS-platform-used-to-share-big-pharma-cancer-trial-data'],
      ['Apr 2014', 2014, 'Applied Clinical Trials', 'CEO Roundtable on Cancer launches Project Data Sphere initiative', 'https://appliedclinicaltrialsonline.com/view/ceo-roundtable-cancer-launches-project-data-sphere-initiative-new-data-sharing-and-analytic-platform'],
      ['Apr 2014', 2014, 'News-Medical', 'New data sharing platform to advance cancer research: interview with Dr. Charles Hugh-Jones, Sanofi US', 'https://www.news-medical.net/news/20140408/New-data-sharing-platform-to-advance-cancer-research-an-interview-with-Dr-Charles-Hugh-Jones-Chief-Medical-Officer-Sanofi-US.aspx'],
      ['2014', 2014, 'BioCentury', 'Not-for-profit launches data sharing platform', 'https://biocentury.com/article/269995/not-for-profit-launches-data-sharing-platform'],
      ['2014', 2014, 'Pharmaceutical Executive', 'From Locked Box to Data Sphere', 'https://pharmexec.com/view/locked-box-data-sphere'],
      ['Jun 2016', 2016, 'Health Data Management (via SAS)', 'Project Data Sphere enables wide use of clinical trial data', 'https://www.sas.com/pl_pl/news/media-coverage/2016/june/health-data-mgmt-psd.html'],
      ['Sep 2017', 2017, 'PMLiVE', 'Merck to co-lead new oncology big data alliance', 'http://www.pmlive.com/blogs/digital_intelligence/archive/2017/september/merck_to_co-lead_new_oncology_big_data_alliance_1205640'],
      ['Sep 2017', 2017, 'PharmaTimes', 'Merck to co-lead Big Data alliance', 'http://www.pharmatimes.com/news/merck_to_co-lead_big_data_alliance_1204960'],
      ['Dec 2017', 2017, 'Applied Clinical Trials', 'Project Data Sphere achieves key milestones: data from more than 100,000 patients', 'https://www.appliedclinicaltrialsonline.com/view/project-data-sphere-cancer-research-platform-achieves-key-milestones-data-more-100000-patients-and-o'],
      ['Apr 2018', 2018, 'Outsourcing-Pharma', 'Ex-GSK VP heading non-profit dedicated to accelerating research through data sharing', 'https://www.outsourcing-pharma.com/Article/2018/04/04/Ex-GSK-VP-heading-non-profit-dedicated-to-accelerating-research-through-data-sharing'],
      ['Apr 2018', 2018, 'CNBC', 'FDA moves to encourage A.I. in medicine, drug development', 'https://www.cnbc.com/2018/04/26/fda-moves-to-encourage-a-i-in-medicine-drug-development.html'],
      ['2018', 2018, 'PR Newswire UK', 'Elsevier launches \u201cAI and Big Data in Cancer\u201d conference', 'https://www.prnewswire.co.uk/news-releases/elsevier-launches-ai-and-big-data-in-cancer-a-new-conference-on-the-translation-of-technology-data-and-analytic-innovations-into-clinical-practices-and-patient-benefits-849231439.html'],
      ['2019', 2019, 'AP News', 'Project Data Sphere builds on five years of success by expanding open-access data', 'https://apnews.com/c7bb08ef53d642fdb0c2e499d02a6c7f'],
      ['Nov 2019', 2019, 'STAT', 'Sharing clinical trial data: lessons from the YODA Project', 'https://www.statnews.com/2019/11/18/data-sharing-clinical-trials-lessons-yoda-project/'],
      ['Feb 2020', 2020, 'Technology Networks', 'Data Integration: Changing the Pharma and Healthcare Landscape', 'https://www.technologynetworks.com/biopharma/articles/data-integration-changing-the-pharma-and-healthcare-landscape-331373'],
      ['Mar 2020', 2020, 'PMLiVE', 'Staying ahead in the era of precision medicine', 'http://www.pmlive.com/pharma_intelligence/Staying_ahead_in_the_era_of_precision_medicine_1328653'],
      ['Mar 2020', 2020, 'Revista Yume', 'La anal\u00edtica ayuda a curar el c\u00e1ncer', 'https://revistayume.com/la-analitica-ayuda-a-curar-el-cancer/'],
      ['Sep 2020', 2020, 'ITIF', 'Written submission regarding UK-US digital trade', 'http://www2.itif.org/2020-cory-uk-digital-trade-policy.pdf'],
      ['Nov 2020', 2020, 'PR Newswire', 'Merck KGaA, Darmstadt, Germany, recognized for collaborative cancer research by CEO Roundtable on Cancer', 'https://www.prnewswire.com/news-releases/merck-kgaa-darmstadt-germany-recognized-for-collaborative-cancer-research-by-ceo-roundtable-on-cancer-301169149.html'],
      ['Apr 2022', 2022, 'Applied Clinical Trials', 'Sharing Anonymized and Functionally Effective (SAFE) Data Standard', 'https://www.appliedclinicaltrialsonline.com/view/sharing-anonymized-and-functionally-effective-safe-data-standard-for-safely-sharing-rich-clinical-trial-data'],
      ['May 2024', 2024, 'The ASCO Post', 'A new international initiative for faculty collaboration and patient advocacy in immune-related adverse events', 'https://ascopost.com/issues/june-10-2024/a-new-international-initiative-for-faculty-collaboration-and-patient-advocacy-in-immune-related-adverse-events'],
      ['2024', 2024, 'Press release (via Kalkine Media)', 'CEO Roundtable on Cancer and Project Data Sphere announce new ICD-10-CM codes for immune-related adverse events', 'https://kalkinemedia.com/ca/tech-corner/technology/ceo-roundtable-on-cancer-and-project-data-sphere-announce-new-icd-10-cm-codes-for-immune-related-adverse-events']
    ];

    function render(period) {
      var lo = 0, hi = 9999;
      if (period !== 'all') { var p = period.split('-'); lo = +p[0]; hi = +p[1]; }
      list.innerHTML = items.filter(function (m) { return m[1] >= lo && m[1] <= hi; }).reverse().map(function (m) {
        return '<li><a href="' + esc(m[4]) + '" target="_blank" rel="noopener"><span class="ds-media-date">' + esc(m[0]) +
          '</span><span class="ds-media-outlet">' + esc(m[2]) + '</span><span class="ds-media-title">' + esc(m[3]) +
          ' <span class="arrow">&rarr;</span></span></a></li>';
      }).join('');
    }
    chips('#coverageFilters', 'data-period', render);
    render('all');
  })();
})();
