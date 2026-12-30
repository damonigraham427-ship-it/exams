// Tab installments for exams.html: the page tabs in the pamphlet
// navigation bar are shown in groups ("installments") of 5 pages.
// "‹ More pages" / "More pages ›" buttons move to the previous /
// next installment. A "Show 10" / "Show 5" button switches the
// installment size between 5 and 10; the choice is saved in
// localStorage (key: pamphlet-installment-size). Only the tabs are
// grouped: every page, section and feature works exactly as before,
// and the installment follows the open page, so the current page's
// tab is always visible. Each tab also carries a very small number
// in its upper left corner: that page's position (1st, 2nd, 3rd...)
// among all the page tabs on this site, in display order.
(function () {
  var SIZE_KEY = 'pamphlet-installment-size';
  var size = 5;
  try {
    var saved = Number(localStorage.getItem(SIZE_KEY));
    if (saved === 10) size = 10;
  } catch (e) {}
  var start = 0; // index of the first tab in the visible installment

  var style = document.createElement('style');
  style.textContent =
    '.pamphlet-tab{position:relative}' +
    '.pamphlet-tab-pos{position:absolute;top:2px;left:5px;font-size:.58rem;font-weight:700;line-height:1;opacity:.65;pointer-events:none}' +
    '.pamphlet-installments{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:center;margin:0 0 1rem}' +
    '.pamphlet-inst-btn{padding:.55rem .9rem;font-size:1rem;background:#fff;border:2px solid #cbd5e1;border-radius:8px;color:#1e3a8a;cursor:pointer}' +
    '.pamphlet-inst-btn:hover:not(:disabled){border-color:#1e3a8a}' +
    '.pamphlet-inst-btn:disabled{opacity:.45;cursor:default}' +
    '.pamphlet-inst-label{font-size:.95rem;font-weight:700;color:#1e3a8a}';
  document.head.appendChild(style);

  var nav = document.querySelector('.pamphlet-nav');
  if (!nav) return;

  var bar = document.createElement('div');
  bar.className = 'pamphlet-installments';
  bar.setAttribute('aria-label', 'Page tab installments');
  var backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'pamphlet-inst-btn';
  backBtn.id = 'pamphlet-inst-back';
  backBtn.textContent = '‹ More pages';
  var label = document.createElement('span');
  label.className = 'pamphlet-inst-label';
  label.id = 'pamphlet-inst-label';
  label.setAttribute('aria-live', 'polite');
  var nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'pamphlet-inst-btn';
  nextBtn.id = 'pamphlet-inst-next';
  nextBtn.textContent = 'More pages ›';
  var sizeBtn = document.createElement('button');
  sizeBtn.type = 'button';
  sizeBtn.className = 'pamphlet-inst-btn';
  sizeBtn.id = 'pamphlet-inst-size';
  bar.appendChild(backBtn);
  bar.appendChild(label);
  bar.appendChild(nextBtn);
  bar.appendChild(sizeBtn);
  nav.parentNode.insertBefore(bar, nav.nextSibling);

  // The tab wrappers in their current display order (pamphlet.js
  // wraps each tab in a .pamphlet-tab-group span).
  function groups() {
    return Array.prototype.slice.call(
      nav.querySelectorAll('.pamphlet-tab-group'));
  }
  function activeIndex(list) {
    for (var i = 0; i < list.length; i++) {
      var tab = list[i].querySelector('.pamphlet-tab');
      if (tab && tab.getAttribute('aria-current') === 'page') return i;
    }
    return -1;
  }

  function render(followActive) {
    var list = groups();
    // Tiny position number in each tab's upper left corner.
    list.forEach(function (g, i) {
      var tab = g.querySelector('.pamphlet-tab');
      if (!tab) return;
      var badge = tab.querySelector('.pamphlet-tab-pos');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'pamphlet-tab-pos';
        tab.insertBefore(badge, tab.firstChild);
      }
      if (badge.textContent !== String(i + 1)) {
        badge.textContent = String(i + 1);
      }
    });
    if (!list.length) { label.textContent = ''; return; }
    if (followActive) {
      var ai = activeIndex(list);
      if (ai >= 0) start = Math.floor(ai / size) * size;
    }
    if (start >= list.length) start = Math.floor((list.length - 1) / size) * size;
    if (start < 0) start = 0;
    start = Math.floor(start / size) * size;
    list.forEach(function (g, i) {
      g.style.display = (i >= start && i < start + size) ? '' : 'none';
    });
    var count = Math.ceil(list.length / size);
    var num = Math.floor(start / size) + 1;
    label.textContent = count > 1
      ? 'Pages ' + (start + 1) + '–' + Math.min(start + size, list.length) +
        ' of ' + list.length + ' (group ' + num + ' of ' + count + ')'
      : '';
    backBtn.disabled = start <= 0;
    nextBtn.disabled = start + size >= list.length;
    sizeBtn.textContent = size === 5 ? 'Show 10' : 'Show 5';
  }

  backBtn.addEventListener('click', function () {
    start -= size;
    render(false);
  });
  nextBtn.addEventListener('click', function () {
    start += size;
    render(false);
  });
  sizeBtn.addEventListener('click', function () {
    size = size === 5 ? 10 : 5;
    try { localStorage.setItem(SIZE_KEY, String(size)); } catch (e) {}
    render(true);
  });

  // Follow the open page: a tab click or Previous/Next flip changes
  // aria-current (handled by pamphlet.js); re-render after any nav
  // click and whenever aria-current changes.
  nav.addEventListener('click', function () {
    setTimeout(function () { render(true); }, 0);
  });
  var prev = document.getElementById('pamphlet-prev');
  var next = document.getElementById('pamphlet-next');
  [prev, next].forEach(function (b) {
    if (b) b.addEventListener('click', function () {
      setTimeout(function () { render(true); }, 0);
    });
  });
  if (window.MutationObserver) {
    var mo = new MutationObserver(function () { render(true); });
    mo.observe(nav, { childList: true, subtree: true, attributes: true,
                      attributeFilter: ['aria-current'] });
  }

  render(true);
})();
