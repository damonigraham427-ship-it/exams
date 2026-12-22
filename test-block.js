/* Test Block — move any expandable tab (<details>) from Pages 1-11 onto
   the Test Block page (pamphlet page 12), and send it back to its exact
   original spot. The tab element itself is moved in the DOM, so its
   contents, links, quizzes, Taken counters and nested tabs travel with it.

   Identity / persistence
   - Every tab gets a stable, deterministic id derived from its original
     page, its chain of ancestor tab titles, its own summary title, and its
     index among same-titled siblings under the same parent tab. The id is
     recomputed the same way on every load, from the unchanged HTML, so a
     reload re-identifies the same tab.
   - Original location is recorded both in localStorage (page, parent tab
     id, position among its siblings) and, for the current load, as the
     tab's original parent node and next sibling element, which is what
     Send back uses to insert it back in exactly the same place.
   - State lives in localStorage under 'exams-test-block-v1' as an ordered
     list of moved tabs: { id, page, parentId, index, title, at }. The
     order is the order tabs were moved, which is the order they appear
     on the Test Block page after a reload.

   Nested tabs
   - Moving a parent carries its children with it: only the parent is
     recorded as moved, and its descendants travel inside it. A child
     inside a moved parent still shows 'Send to Test Block'; clicking it
     lifts that child out of its parent and makes it a separate Test Block
     item (recorded on its own), so it can then be sent back on its own.
   - A child that was moved on its own stays a separate Test Block item
     when its parent is moved or returned. Sending such a child back
     inserts it into its parent tab wherever that parent currently is
     (on its original page, or on Test Block if the parent is there);
     when the parent later returns home, the child travels home with it.

   Quiz 'Back to Page': not rewritten here. Quiz links in exams.html
   carry ?back=<original page>, so a quiz opened from a moved tab still
   returns to the tab's original page. */
(function () {
  'use strict';
  var STORAGE_KEY = 'exams-test-block-v1';
  var TEST_PAGE = 12;
  var origById = new Map(); // id -> {id, page, parentId, parentNode, nextNode, siblingIndex, title}
  var moved = []; // ordered [{id, page, parentId, index, title, at}]
  var movedIds = new Set();
  var seq = 0; var settled = false;

  function $(s, r) { return (r || document).querySelector(s); }
  function pageOf(el) {
    var sec = el.closest ? el.closest('.pamphlet-page') : null;
    if (!sec) return null;
    var n = sec.getAttribute('data-pamphlet-page') || (sec.id || '').replace('pamphlet-page-', '');
    n = parseInt(n, 10);
    return isNaN(n) ? null : n;
  }
  function slug(text) {
    return (text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'tab';
  }
  function summaryText(d) {
    var s = d.querySelector(':scope > summary') || d.querySelector('summary');
    return s ? s.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function parentDetails(d) {
    var p = d.parentElement;
    return p ? p.closest('details') : null;
  }
  function detailsInPage(page) {
    var sec = $('#pamphlet-page-' + page);
    return sec ? Array.prototype.slice.call(sec.querySelectorAll('details')) : [];
  }
  function computeId(d) {
    var page = pageOf(d);
    if (page === null) return null;
    var chain = [];
    var cur = d;
    while (cur) { chain.unshift(slug(summaryText(cur))); cur = parentDetails(cur); }
    var parent = parentDetails(d);
    var same = detailsInPage(page).filter(function (x) {
      return parentDetails(x) === parent && slug(summaryText(x)) === slug(summaryText(d));
    });
    return 'p' + page + '-' + chain.join('--') + '-' + same.indexOf(d);
  }
  function register(d, currentIsOriginal) {
    if (!d || d.tagName !== 'DETAILS') return null;
    var id = d.getAttribute('data-test-block-id');
    if (!id) { id = computeId(d); if (!id) return null; d.setAttribute('data-test-block-id', id); }
    if (!origById.has(id)) {
      var page = pageOf(d);
      var parent = parentDetails(d);
      var siblings = detailsInPage(page).filter(function (x) { return parentDetails(x) === parent; });
      origById.set(id, {
        id: id, page: page, parentId: parent ? parent.getAttribute('data-test-block-id') : null,
        parentNode: d.parentNode, nextNode: d.nextElementSibling,
        siblingIndex: siblings.indexOf(d), siblingIds: siblings.map(function (x) { return computeId(x); }), title: summaryText(d)
      });
    } else {
      var o = origById.get(id); if (o && !movedIds.has(id) && pageOf(d) !== TEST_PAGE) { var pp = parentDetails(d); var ss = detailsInPage(pageOf(d)).filter(function (x) { return parentDetails(x) === pp; }); o.parentNode = d.parentNode; o.nextNode = d.nextElementSibling; o.siblingIndex = ss.indexOf(d); o.siblingIds = ss.map(function (x) { return computeId(x); }); o.parentId = pp ? pp.getAttribute('data-test-block-id') : null; }
    }
    ensureButton(d);
    return id;
  }
  function loadState() {
    moved = []; movedIds = new Set();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      var list = Array.isArray(parsed) ? parsed : parsed.moved;
      if (!Array.isArray(list)) return;
      list.forEach(function (e) {
        if (e && typeof e.id === 'string') { /* Dec 22, 2026: Exams portal subtitle changed 7 to 9 grading exams (Exam 3 split into 3 parts), then 9 to 12 (Exam 2 split into 4 parts); tab ids include the portal summary text, so rewrite saved ids to the new subtitle or tabs already on a Test Block would lose their place. */ if (e.id.indexOf('exams-1-5-7-grading-exams') !== -1) { e.id = e.id.replace('exams-1-5-7-grading-exams', 'exams-1-5-12-grading-exams'); } if (e.id.indexOf('exams-1-3-5-grading-exams') !== -1) { e.id = e.id.replace('exams-1-3-5-grading-exams', 'exams-1-5-12-grading-exams'); } if (e.id.indexOf('exams-1-5-9-grading-exams') !== -1) { e.id = e.id.replace('exams-1-5-9-grading-exams', 'exams-1-5-12-grading-exams'); } moved.push(e); movedIds.add(e.id); seq = Math.max(seq, e.at || 0); }
      });
    } catch (e) { moved = []; movedIds = new Set(); }
  }
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, moved: moved })); } catch (e) {}
  }
  function testBlockList() { return $('#test-block-list'); }
  function injectStyle() {
    if ($('#test-block-style')) return;
    var st = document.createElement('style');
    st.id = 'test-block-style';
    st.textContent = '.test-block-btn{margin-left:.5rem;font-size:.78rem;line-height:1.25;padding:.12rem .5rem;border:1px solid #154ca1;background:#fff;color:#154ca1;border-radius:6px;cursor:pointer;vertical-align:middle;white-space:nowrap}' +
      '.test-block-btn:hover{background:#e9f1ff}' +
      '.test-block-btn[data-action="return"]{border-color:#0b6e2f;color:#0b6e2f}' +
      '.test-block-btn[data-action="return"]:hover{background:#e6f4ea}' +
      '#test-block-empty{color:#465770}';
    document.head.appendChild(st);
  }
  function ensureButton(d) {
    var summary = d.querySelector(':scope > summary') || d.querySelector('summary');
    if (!summary) return;
    var btn = summary.querySelector(':scope > .test-block-btn');
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'test-block-btn';
      summary.appendChild(btn);
      btn.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var id = d.getAttribute('data-test-block-id');
        if (!id) return;
        if (movedIds.has(id)) sendBack(d); else sendToTestBlock(d);
      });
      // A button inside <summary> must not toggle the tab when clicked.
      btn.addEventListener('mousedown', function (ev) { ev.stopPropagation(); });
    }
    refreshButton(d, btn);
  }
  function refreshButton(d, btn) {
    btn = btn || (d.querySelector('summary .test-block-btn'));
    if (!btn) return;
    var id = d.getAttribute('data-test-block-id');
    var isMoved = id && movedIds.has(id);
    btn.textContent = isMoved ? 'Send back' : 'Send to Test Block';
    btn.setAttribute('data-action', isMoved ? 'return' : 'send');
    btn.setAttribute('aria-label', (isMoved ? 'Send back: ' : 'Send to Test Block: ') + summaryText(d));
  }
  function refreshAllButtons() {
    document.querySelectorAll('.pamphlet-page details').forEach(function (d) {
      if (!d.getAttribute('data-test-block-id')) register(d);
      else ensureButton(d);
    });
    updateEmpty();
  }
  function updateEmpty() {
    var empty = $('#test-block-empty');
    var list = testBlockList();
    if (!empty || !list) return;
    empty.hidden = list.children.length > 0;
  }
  function sendToTestBlock(d) {
    var id = d.getAttribute('data-test-block-id') || register(d);
    if (!id || movedIds.has(id)) return;
    var orig = origById.get(id);
    if (!orig) { register(d, true); orig = origById.get(id); }
    var list = testBlockList();
    if (!list) return;
    seq += 1;
    moved.push({ id: id, page: orig ? orig.page : pageOf(d), parentId: orig ? orig.parentId : null, index: orig ? orig.siblingIndex : 0, title: summaryText(d), at: seq });
    movedIds.add(id);
    saveState();
    list.appendChild(d);
    refreshAllButtons();
  }
  function sendBack(d) {
    var id = d.getAttribute('data-test-block-id');
    if (!id || !movedIds.has(id)) return;
    moved = moved.filter(function (e) { return e.id !== id; });
    movedIds.delete(id);
    saveState();
    var orig = origById.get(id);
    if (orig && orig.siblingIds) { for (var k = (orig.siblingIndex || 0) + 1; k < orig.siblingIds.length; k++) { var cand = document.querySelector('[data-test-block-id="' + orig.siblingIds[k] + '"]'); if (cand && orig.parentNode && orig.parentNode.contains(cand) && cand.parentNode === orig.parentNode) { orig.nextNode = cand; break; } } } var placed = false;
    if (orig && orig.parentNode && document.contains(orig.parentNode)) {
      if (orig.nextNode && orig.nextNode.parentNode === orig.parentNode) orig.parentNode.insertBefore(d, orig.nextNode);
      else orig.parentNode.appendChild(d);
      placed = true;
    }
    if (!placed) {
      var parentEl = orig && orig.parentId ? document.querySelector('[data-test-block-id="' + orig.parentId + '"]') : null;
      var sec = orig && orig.page ? $('#pamphlet-page-' + orig.page) : null;
      (parentEl || sec || testBlockList()).appendChild(d);
    }
    refreshAllButtons();
  }
  function applySavedMoves() { if (!settled) return;
    var list = testBlockList();
    if (!list) return;
    moved.slice().forEach(function (entry) {
      var d = document.querySelector('[data-test-block-id="' + entry.id + '"]');
      if (d) list.appendChild(d);
    });
    refreshAllButtons();
  }
  function scanOriginals() {
    for (var p = 1; p <= 11; p++) {
      detailsInPage(p).forEach(function (d) {
        // Register parents before children so parentId is set.
        register(d);
      });
    }
    // A second pass fixes parentId for children registered before their parent.
    origById.forEach(function (orig, id) {
      var d = document.querySelector('[data-test-block-id="' + id + '"]');
      var parent = d ? parentDetails(d) : null;
      if (parent) orig.parentId = parent.getAttribute('data-test-block-id');
    });
  }
  function init() {
    injectStyle();
    loadState();
    scanOriginals();
    applySavedMoves();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { settled = true; scanOriginals(); applySavedMoves(); });
    } else {
      setTimeout(function () { settled = true; scanOriginals(); applySavedMoves(); }, 0);
    }
    if (document.body && window.MutationObserver) {
      new MutationObserver(function (mutations) {
        var changed = false;
        mutations.forEach(function (m) {
          m.addedNodes.forEach(function (node) {
            if (node.nodeType !== 1) return;
            var ds = node.tagName === 'DETAILS' ? [node] : Array.prototype.slice.call(node.querySelectorAll ? node.querySelectorAll('details') : []);
            ds.forEach(function (d) {
              if (d.closest && d.closest('.pamphlet-page')) { register(d); changed = true; }
            });
          });
        });
        if (changed) refreshAllButtons();
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  init();
})();
