// Pamphlet for exams.html: one page visible at a time.
// Pages 1-3 (News feed, Date-Specific Tasks, Workout feed) moved to the
// exams-2 site. Page 4: Portal selection (counters, Notepad, portal doors and the
// rest of the portal home view). Pages 4-6 moved to the Holding
// Site. Page 9: RC Health Environment (the hub page linking to all
// six environments). Pages 10-15: one page per RC Health environment (Vocabulary,
// In Person Skills, Drag and Drop, Practice Exams,
// Patient Assessment – Medical Environment,
// Match the Number Environment). The existing sections were moved
// into these pages in exams.html; their ids, links and storage keys
// are unchanged, so the existing scripts keep working as before.
// Page tabs sit in a fixed order; there are no reorder controls.
// An order saved earlier in localStorage (key: pamphlet-page-order)
// is still honored for display and for Previous/Next flipping.
// Reordering only changes the display/flipping order; no page's
// content, title or number is changed.
(function () {
  var pages = [10, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45];
  var lastPage = pages[pages.length - 1];
  var current = 10;
  var ORDER_KEY = 'pamphlet-page-order';

  function defaultOrder() { return pages.slice(); }

  function loadOrder() {
    try {
      var saved = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
      if (Array.isArray(saved) && saved.length === pages.length &&
          pages.every(function (p) { return saved.indexOf(p) !== -1; })) {
        return saved.map(function (p) { return Number(p); });
      }
    } catch (e) {}
    return defaultOrder();
  }

  var order = loadOrder();

  function saveOrder() {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) {}
  }

  // The page before/after the current one in the saved order.
  function neighbour(delta) {
    var i = order.indexOf(current);
    var j = i + delta;
    if (i === -1 || j < 0 || j >= order.length) return null;
    return order[j];
  }

  function pageEl(n) {
    return document.getElementById('pamphlet-page-' + n);
  }

  // Return the portal itself to its home (categories) view, so the
  // workout sections on Page 3 are shown instead of a portal's
  // chapter or exam list. Only used when leaving Page 4.
  function backToCategories() {
    var chapters = document.getElementById('level-chapters');
    var exams = document.getElementById('level-exams');
    var back = document.getElementById('back-btn');
    var guard = 0;
    while (back && guard < 4 &&
        ((chapters && !chapters.hidden) || (exams && !exams.hidden))) {
      back.click();
      guard++;
    }
  }

  function showPage(n) {
    n = Number(n);
    if (pages.indexOf(n) === -1) n = 10;
    if (n !== 10) backToCategories();
    current = n;
    pages.forEach(function (p) {
      var el = pageEl(p);
      if (!el) return;
      if (p === n) {
        el.hidden = false;
        el.style.display = '';
      } else {
        el.hidden = true;
        el.style.display = 'none';
      }
    });
    var tabs = document.querySelectorAll('.pamphlet-tab');
    tabs.forEach(function (tab) {
      if (Number(tab.getAttribute('data-pamphlet-page')) === n) {
        tab.setAttribute('aria-current', 'page');
      } else {
        tab.removeAttribute('aria-current');
      }
    });
    var prev = document.getElementById('pamphlet-prev');
    var next = document.getElementById('pamphlet-next');
    if (prev) prev.disabled = (order.indexOf(n) === 0);
    if (next) next.disabled = (order.indexOf(n) === order.length - 1);
    window.scrollTo(0, 0);
  }

  // Move a page one position earlier (-1) or later (+1) in the order.
  function movePage(n, dir) {
    var i = order.indexOf(n);
    var j = i + dir;
    if (i < 0 || j < 0 || j >= order.length) return;
    var tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
    saveOrder();
    applyOrder();
  }

  // Put the navigation tabs in the saved order and update which
  // prev/next buttons are disabled.
  function applyOrder() {
    var nav = document.querySelector('.pamphlet-nav');
    var nextBtn = document.getElementById('pamphlet-next');
    if (nav) {
      order.forEach(function (n) {
        var group = nav.querySelector('.pamphlet-tab-group[data-pamphlet-page="' + n + '"]');
        if (group) nav.insertBefore(group, nextBtn);
      });
    }
    document.querySelectorAll('.pamphlet-move').forEach(function (btn) {
      var n = Number(btn.getAttribute('data-pamphlet-page'));
      var dir = Number(btn.getAttribute('data-move'));
      var i = order.indexOf(n);
      btn.disabled = (dir < 0 && i <= 0) || (dir > 0 && i >= order.length - 1);
    });
    var reset = document.getElementById('pamphlet-reset-order');
    if (reset) reset.disabled = (order.join(',') === defaultOrder().join(','));
    var prev = document.getElementById('pamphlet-prev');
    var next = document.getElementById('pamphlet-next');
    if (prev) prev.disabled = (order.indexOf(current) === 0);
    if (next) next.disabled = (order.indexOf(current) === order.length - 1);
  }

  // Wrap each page tab in a .pamphlet-tab-group span (the tab
  // grouping in tab-installments.js works on these groups). There
  // are no reorder controls and no "Reset order" button: tab order
  // can no longer be changed.
  function buildOrderControls() {
    var nav = document.querySelector('.pamphlet-nav');
    if (!nav) return;
    var style = document.createElement('style');
    style.textContent = '.pamphlet-tab-group{display:inline-flex;align-items:center;gap:.25rem}';
    document.head.appendChild(style);
    document.querySelectorAll('.pamphlet-tab').forEach(function (tab) {
      if (tab.parentNode && tab.parentNode.classList.contains('pamphlet-tab-group')) return;
      var n = Number(tab.getAttribute('data-pamphlet-page'));
      var group = document.createElement('span');
      group.className = 'pamphlet-tab-group';
      group.setAttribute('data-pamphlet-page', String(n));
      nav.insertBefore(group, tab);
      group.appendChild(tab);
    });
  }

  buildOrderControls();
  applyOrder();

  document.querySelectorAll('.pamphlet-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      showPage(tab.getAttribute('data-pamphlet-page'));
    });
  });
  var prevBtn = document.getElementById('pamphlet-prev');
  var nextBtn = document.getElementById('pamphlet-next');
  if (prevBtn) prevBtn.addEventListener('click', function () {
    var p = neighbour(-1);
    if (p !== null) showPage(p);
  });
  if (nextBtn) nextBtn.addEventListener('click', function () {
    var p = neighbour(1);
    if (p !== null) showPage(p);
  });

  // Open on Page 4 by default. If a ?cat= param is passed, jump to
  // Page 4 (portal selection), which renders the chosen category.
  var params = new URLSearchParams(location.search);
  if (params.get('cat')) {
    showPage(10);
  } else {
    showPage(params.get('page') || 10);
  }
})();
