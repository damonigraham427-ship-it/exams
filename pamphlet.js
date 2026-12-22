// Pamphlet for exams.html: twelve pages, one visible at a time.
// Page 1: News feed (EMT - Remaining Steps). Page 2: Date-Specific Tasks.
// Page 3: Workout feed. Page 4: Portal selection (counters, Notepad, portal doors and the
// rest of the portal home view). Pages 5-6: Pocket Prep page portals. Page 7: Vocabulary. Page 8: Skills. Page 9: Discord chapter quizzes. Page 10: empty. Page 11: empty. The existing sections were moved
// into these pages in exams.html; their ids, links and storage keys
// are unchanged, so the existing scripts keep working as before.
// Page order can be changed with the ◀ ▶ controls on each page tab
// in the navigation bar. The order is saved in localStorage
// (key: pamphlet-page-order) and "Reset order" restores 1-12.
// Reordering only changes the display/flipping order; no page's
// content, title or number is changed.
(function () {
  var pages = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  var lastPage = pages[pages.length - 1];
  var current = 1;
  var ORDER_KEY = 'pamphlet-page-order';

  function defaultOrder() { return pages.slice(); }

  function loadOrder() {
    try {
      var saved = JSON.parse(localStorage.getItem(ORDER_KEY) || 'null');
            if (Array.isArray(saved) && saved.length === 11 && saved.indexOf(12) === -1) { return saved.map(function (p) { return Number(p); }).concat([12]); }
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
    if (pages.indexOf(n) === -1) n = 1;
    if (n !== 4) backToCategories();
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
  // move buttons and prev/next buttons are disabled.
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

  // Wrap each page tab with ◀ ▶ move controls and add a
  // "Reset order" button to the navigation bar.
  function buildOrderControls() {
    var nav = document.querySelector('.pamphlet-nav');
    if (!nav) return;
    var style = document.createElement('style');
    style.textContent = '.pamphlet-tab-group{display:inline-flex;align-items:center;gap:.25rem}' +
      '.pamphlet-move{padding:.35rem .45rem;font-size:.85rem;line-height:1;background:#fff;border:2px solid #cbd5e1;border-radius:8px;color:#1e3a8a;cursor:pointer}' +
      '.pamphlet-move:hover:not(:disabled){border-color:#1e3a8a}' +
      '.pamphlet-move:disabled{opacity:.35;cursor:default}' +
      '.pamphlet-reset{padding:.55rem .9rem;font-size:1rem;background:#fff;border:2px solid #cbd5e1;border-radius:8px;color:#1e3a8a;cursor:pointer}' +
      '.pamphlet-reset:hover:not(:disabled){border-color:#1e3a8a}' +
      '.pamphlet-reset:disabled{opacity:.45;cursor:default}';
    document.head.appendChild(style);
    document.querySelectorAll('.pamphlet-tab').forEach(function (tab) {
      if (tab.parentNode && tab.parentNode.classList.contains('pamphlet-tab-group')) return;
      var n = Number(tab.getAttribute('data-pamphlet-page'));
      var group = document.createElement('span');
      group.className = 'pamphlet-tab-group';
      group.setAttribute('data-pamphlet-page', String(n));
      nav.insertBefore(group, tab);
      group.appendChild(tab);
      [-1, 1].forEach(function (dir) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pamphlet-move';
        btn.textContent = dir < 0 ? '◀' : '▶';
        btn.setAttribute('data-pamphlet-page', String(n));
        btn.setAttribute('data-move', String(dir));
        btn.setAttribute('aria-label', 'Move Page ' + n + (dir < 0 ? ' earlier' : ' later'));
        btn.title = 'Move Page ' + n + (dir < 0 ? ' earlier' : ' later');
        btn.addEventListener('click', function (e) {
          e.stopPropagation();
          movePage(n, dir);
        });
        group.appendChild(btn);
      });
    });
    if (!document.getElementById('pamphlet-reset-order')) {
      var reset = document.createElement('button');
      reset.type = 'button';
      reset.id = 'pamphlet-reset-order';
      reset.className = 'pamphlet-reset';
      reset.textContent = 'Reset order';
      reset.addEventListener('click', function () {
        order = defaultOrder();
        saveOrder();
        applyOrder();
      });
      nav.appendChild(reset);
    }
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

  // Open on Page 1 by default. If a ?cat= param is passed, jump to
  // Page 4 (portal selection), which renders the chosen category.
  var params = new URLSearchParams(location.search);
  if (params.get('cat')) {
    showPage(4);
  } else {
    showPage(params.get('page') || 1);
  }
})();
