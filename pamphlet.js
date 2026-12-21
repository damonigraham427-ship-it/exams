// Pamphlet for exams.html: eleven pages, one visible at a time.
// Page 1: News feed (EMT - Remaining Steps). Page 2: Date-Specific Tasks.
// Page 3: Workout feed. Page 4: Portal selection (counters, Notepad, portal doors and the
// rest of the portal home view). Pages 5-6: Pocket Prep page portals. Page 7: Vocabulary. Page 8: Skills. Page 9: Discord chapter quizzes. Page 10: empty. The existing sections were moved
// into these pages in exams.html; their ids, links and storage keys
// are unchanged, so the existing scripts keep working as before.
(function () {
  var pages = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var lastPage = pages[pages.length - 1];
  var current = 1;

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
    if (prev) prev.disabled = (n === 1);
    if (next) next.disabled = (n === lastPage);
    window.scrollTo(0, 0);
  }

  document.querySelectorAll('.pamphlet-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      showPage(tab.getAttribute('data-pamphlet-page'));
    });
  });
  var prevBtn = document.getElementById('pamphlet-prev');
  if (prevBtn) prevBtn.addEventListener('click', function () {
    if (current > 1) showPage(current - 1);
  });
  var nextBtn = document.getElementById('pamphlet-next');
  if (nextBtn) nextBtn.addEventListener('click', function () {
    if (current < lastPage) showPage(current + 1);
  });

  // Open on Page 1, except when the page was opened directly into a
  // portal (?cat=...), where Page 4 holds that portal's content.
  var params = new URLSearchParams(window.location.search || '');
  if (params.get('cat')) {
    showPage(4);
  } else {
    showPage(params.get('page') || 1);
  }
})();
