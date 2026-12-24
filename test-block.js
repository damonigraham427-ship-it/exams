// Test Block sender (home sites). Every expandable test section gets
// ONE "TB" button. Clicking it sends the section to the Test Block
// Environment site: the section is saved in the shared store
// (localStorage "exams-test-block-v1") and removed from this page.
// Sending it back from the Test Block Environment removes the store
// entry, and the section reappears here in its original place.
// The store is shared across the whole github.io origin, so the Test
// Block Environment sees sections sent from every site.
(function () {
  'use strict';
  var STORAGE_KEY = 'exams-test-block-v1';
  var NW_KEY = 'exams-needs-work-v1';
  var NW_OFF = !!document.querySelector('meta[name="needs-work-off"]');

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      var list = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.moved) ? parsed.moved : []);
      return list.filter(function (e) { return e && typeof e.id === 'string'; }).map(normalize);
    } catch (err) { return []; }
  }
  function normalize(entry) {
    var done = !!entry.done;
    var block = parseInt(entry.block, 10);
    if (entry.block === 'done') { block = 1; done = true; }
    if (!(block >= 1)) block = 1;
    var id = String(entry.id);
    // Legacy id rewrites from the main site's older test-block.js.
    id = id.replace('exams-1-5-7-grading-exams', 'exams-1-5-12-grading-exams')
           .replace('exams-1-3-5-grading-exams', 'exams-1-5-12-grading-exams')
           .replace('exams-1-5-9-grading-exams', 'exams-1-5-12-grading-exams');
    return { id: id, title: String(entry.title || ''), html: String(entry.html || ''), page: String(entry.page == null ? '' : entry.page), index: parseInt(entry.index, 10) || 0, block: block, done: done };
  }
  function saveState(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (err) {}
  }
  function loadNW() {
    try {
      var parsed = JSON.parse(localStorage.getItem(NW_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(function (e) { return e && typeof e.id === 'string'; }) : [];
    } catch (err) { return []; }
  }
  function saveNW(list) {
    try { localStorage.setItem(NW_KEY, JSON.stringify(list)); } catch (err) {}
  }
  function slug(text, max) {
    return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max || 80) || 'tab';
  }
  function pageSectionOf(tab) {
    return tab.closest ? tab.closest('.pamphlet-page') : null;
  }
  function isMainMode(tab) {
    var sec = pageSectionOf(tab);
    return !!(sec && sec.getAttribute('data-pamphlet-page') !== null);
  }
  function pageIdOf(tab) {
    var sec = pageSectionOf(tab);
    if (!sec) return '';
    return sec.getAttribute('data-pamphlet-page') || sec.getAttribute('data-page') || '';
  }
  function summaryOf(tab) {
    return tab.querySelector(':scope > summary') || tab.querySelector('summary');
  }
  function cleanTitle(tab) {
    var summary = summaryOf(tab);
    if (!summary) return tab.textContent.trim();
    var clone = summary.cloneNode(true);
    clone.querySelectorAll('.test-block-btn, .test-block-controls, .needs-work-btn').forEach(function (n) { n.remove(); });
    return clone.textContent.replace(/\s+/g, ' ').trim();
  }
  function rawSummaryText(tab) {
    var summary = summaryOf(tab);
    return summary ? summary.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function parentDetails(tab) {
    var p = tab.parentElement;
    return p ? p.closest('details') : null;
  }
  function tabsOnPage(pageId, mainMode) {
    var sec = mainMode
      ? document.querySelector('.pamphlet-page[data-pamphlet-page="' + pageId + '"]')
      : document.querySelector('.pamphlet-page[data-page="' + pageId + '"]');
    if (!sec) return [];
    var all = Array.prototype.slice.call(sec.querySelectorAll('details'));
    return mainMode ? all : all.filter(function (d) { return d.classList.contains('emt-step'); });
  }
  function envId(tab) {
    var page = pageIdOf(tab);
    var siblings = tabsOnPage(page, false);
    return slug(cleanTitle(tab)) + '--' + (page || 'unknown') + '-' + siblings.indexOf(tab);
  }
  function mainId(tab) {
    var page = pageIdOf(tab);
    var chain = [];
    var cur = tab;
    while (cur) { chain.unshift(slug(rawSummaryText(cur), 48)); cur = parentDetails(cur); }
    var parent = parentDetails(tab);
    var same = tabsOnPage(page, true).filter(function (x) {
      return parentDetails(x) === parent && slug(rawSummaryText(x), 48) === slug(rawSummaryText(tab), 48);
    });
    return 'p' + page + '-' + chain.join('--') + '-' + same.indexOf(tab);
  }
  function tabId(tab) {
    if (!tab.dataset.testBlockId) {
      tab.dataset.testBlockId = isMainMode(tab) ? mainId(tab) : envId(tab);
    }
    return tab.dataset.testBlockId;
  }
  function injectStyle() {
    if (document.getElementById('test-block-style')) return;
    var st = document.createElement('style');
    st.id = 'test-block-style';
    st.textContent = '.test-block-btn{margin-left:.5rem;font-size:.78rem;line-height:1.25;padding:.12rem .5rem;border:1px solid #154ca1;background:#fff;color:#154ca1;border-radius:6px;cursor:pointer;vertical-align:middle;white-space:nowrap}.test-block-btn:hover{background:#e9f1ff}'
      + '.needs-work-btn{margin-left:.5rem;font-size:.78rem;line-height:1.25;padding:.12rem .5rem;border:1px solid #a16207;background:#fff;color:#a16207;border-radius:6px;cursor:pointer;vertical-align:middle;white-space:nowrap}.needs-work-btn:hover{background:#fef9c3}.needs-work-btn.on{background:#fef08a}';
    document.head.appendChild(st);
  }
  function ensureButton(tab) {
    var summary = summaryOf(tab);
    if (!summary) return;
    if (summary.querySelector(':scope > .test-block-btn')) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'test-block-btn';
    btn.textContent = 'TB';
    btn.setAttribute('aria-label', 'Send to Test Block Environment: ' + cleanTitle(tab));
    btn.addEventListener('click', function (event) {
      event.preventDefault(); event.stopPropagation();
      sendToTestBlock(tab);
    });
    btn.addEventListener('mousedown', function (event) { event.stopPropagation(); });
    summary.appendChild(btn);
  }
  function ensureNWButton(tab) {
    var summary = summaryOf(tab);
    if (!summary) return;
    var id = tabId(tab);
    var btn = summary.querySelector(':scope > .needs-work-btn');
    var doubled = loadNW().some(function (e) { return e.id === id; });
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'needs-work-btn';
      btn.addEventListener('click', function (event) {
        event.preventDefault(); event.stopPropagation();
        toggleNeedsWork(tab);
      });
      btn.addEventListener('mousedown', function (event) { event.stopPropagation(); });
      summary.appendChild(btn);
    }
    btn.textContent = (doubled ? '\u2611' : '\u2610') + ' Needs work';
    btn.classList.toggle('on', doubled);
    btn.setAttribute('aria-pressed', doubled ? 'true' : 'false');
    btn.setAttribute('aria-label', 'Double into Needs Work: ' + cleanTitle(tab));
  }
  function toggleNeedsWork(tab) {
    var id = tabId(tab);
    if (!id) return;
    var list = loadNW();
    if (list.some(function (e) { return e.id === id; })) {
      saveNW(list.filter(function (e) { return e.id !== id; }));
    } else {
      var siblings = tabsOnPage(pageIdOf(tab), isMainMode(tab));
      list.push({ id: id, title: cleanTitle(tab), html: tab.outerHTML, page: pageIdOf(tab), index: siblings.indexOf(tab) });
      saveNW(list);
    }
    ensureNWButton(tab);
  }
  function sendToTestBlock(tab) {
    var id = tabId(tab);
    if (!id) return;
    var state = loadState().filter(function (e) { return e.id !== id; });
    var siblings = tabsOnPage(pageIdOf(tab), isMainMode(tab));
    state.push({ id: id, title: cleanTitle(tab), html: tab.outerHTML, page: pageIdOf(tab), index: siblings.indexOf(tab), block: 1 });
    saveState(state);
    tab.remove();
  }
  function scan() {
    var state = loadState();
    var byId = {};
    state.forEach(function (e) { byId[e.id] = e; });
    var dirty = false;
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.pamphlet-page details'));
    tabs.forEach(function (tab) {
      if (!isMainMode(tab) && !tab.classList.contains('emt-step')) return;
      var id = tabId(tab);
      if (!id) return;
      var entry = byId[id];
      if (entry) {
        if (!entry.html) {
          // Legacy entry saved before html capture: heal it so the
          // Test Block Environment can render this section.
          entry.html = tab.outerHTML;
          if (!entry.title) entry.title = cleanTitle(tab);
          dirty = true;
        }
        tab.remove();
      } else {
        ensureButton(tab);
        if (!NW_OFF) ensureNWButton(tab);
      }
    });
    if (dirty) saveState(state);
  }
  document.addEventListener('DOMContentLoaded', function () {
    injectStyle();
    scan();
    if (window.MutationObserver) {
      var timer = null;
      var observer = new MutationObserver(function () {
        if (timer) return;
        timer = setTimeout(function () { timer = null; scan(); }, 150);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  });
  window.TestBlockHome = { sendToTestBlock: sendToTestBlock, loadState: loadState, STORAGE_KEY: STORAGE_KEY, NW_KEY: NW_KEY, loadNW: loadNW };
})();
