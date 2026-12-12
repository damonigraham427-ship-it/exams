// Two-page portal layout with self-shuffle controls (Damoni, Nov 30,
// 2026, master front page): the portal doors split into Page 1 (priority)
// and Page 2 (extra). An arrow at the bottom of page 1 opens page 2; page
// 2 is labeled "Page 2" and has a back arrow. Every door carries a small
// move button that sends it to the other page instantly, and small
// up/down buttons that reorder it within its own page. His arrangement
// lives in localStorage 'portalPages' = {doorLabel: {p: 1|2, ts, o?}} and
// syncs through the master sync.js EXACT_KEY of the same name, so it
// persists and follows him across devices — rearranging never needs a
// publish. Default for every door is page 1, except the six extra
// portals listed in DEFAULT_P2, which start on page 2 (Damoni's layout
// rule, confirmed Dec 4, 2026: priority portals on page 1, extra
// portals on page 2). A saved entry always wins over the defaults, so
// his saved page choices are never reset. A door with no saved order
// keeps its rendered order.
//
// Called by exams.js at the end of renderCategories() via
// window.portalPagesApply(); idempotent — safe to call again. The split
// is also re-applied whenever the saved state changes under this page —
// a move in another tab, or a sync pull that writes the merged state
// into localStorage — so the buttons always show the true arrangement.
// (Before this, the split was only applied at render time, so after a
// sync pull the page kept showing the pre-sync arrangement and a move
// click on a stale door flipped it the opposite way its button said,
// looking dead.)
(function () {
  var KEY = 'portalPages';

  function loadRaw() {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  }
  function parseState(raw) {
    try {
      var s = JSON.parse(raw || '{}');
      return (s && typeof s === 'object' && !Array.isArray(s)) ? s : {};
    } catch (e) { return {}; }
  }
  function load() { return parseState(loadRaw()); }
  function save(st) {
    try {
      var raw = JSON.stringify(st);
      localStorage.setItem(KEY, raw);
      lastSeen = raw;
    } catch (e) { /* storage unavailable */ }
  }
  // New extra portals start on page 2 by code default (Damoni's
  // layout rule, confirmed Dec 4, 2026: priority portals on page 1,
  // extra portals on page 2). His saved arrangement always wins —
  // the default applies only until he moves the door himself.
  var DEFAULT_P2 = { 'Rates': true, 'Signal': true, 'Verbal Fluency': true, 'Business of Beyoncé': true, 'Pocket Prep': true, 'paper sizes/ white board size': true, 'Baseline': true };
  function pageOf(st, id) {
    var r = st[id];
    if (r && (r.p === 2 || r.p === 1)) return r.p;
    return DEFAULT_P2[id] ? 2 : 1;
  }
  // Saved order within a page (0 = first). A door with no saved order
  // keeps its rendered order.
  function orderOf(st, id) {
    var r = st[id];
    return (r && typeof r.o === 'number') ? r.o : null;
  }

  var cur = 1; // which page is on screen — navigation only, never saved
  var canon = {}; // door label -> first-seen render index (render order)
  var canonN = 0;
  var lastSeen = null; // raw saved JSON this page last applied

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // One-time styles for the small door controls. The move button keeps
  // its .pp-move class (and look); the up/down buttons use it too, and
  // the three sit together at the top-right of the card.
  function ensureStyle() {
    if (document.getElementById('pp-style')) return;
    var s = document.createElement('style');
    s.id = 'pp-style';
    s.textContent =
      '.pp-door{position:relative}' +
      '.pp-controls{position:absolute;top:6px;right:8px;display:flex;gap:4px;z-index:2}' +
      '.pp-controls .pp-move{position:static}' +
      '.pp-move:disabled{opacity:.35;cursor:default}';
    document.head.appendChild(s);
  }

  // Door labels on one page, in display order: render (canon) order,
  // with a saved o taking precedence. A door with no o sits in its
  // render slot; on an exact tie a door with a saved o comes first.
  function orderedPageIds(page, st) {
    var host = document.getElementById('level-categories');
    var list = [];
    if (host) {
      var cards = host.querySelectorAll('.nav-card');
      for (var i = 0; i < cards.length; i++) {
        var id = cards[i].dataset.door || (cards[i].childNodes[0] ? cards[i].childNodes[0].textContent : '');
        if (!id) continue;
        if (!(id in canon)) canon[id] = canonN++;
        if (pageOf(st, id) === page) list.push(id);
      }
    }
    list.sort(function (a, b) { return canon[a] - canon[b]; });
    var pos = {};
    list.forEach(function (id, i) { pos[id] = i; });
    list.sort(function (a, b) {
      var oa = orderOf(st, a), ob = orderOf(st, b);
      var ka = oa === null ? pos[a] : oa;
      var kb = ob === null ? pos[b] : ob;
      if (ka !== kb) return ka - kb;
      if ((oa === null) !== (ob === null)) return oa === null ? 1 : -1;
      return canon[a] - canon[b];
    });
    return list;
  }

  // Swap a door with the previous (dir -1) or next (dir +1) door on the
  // same page, and save that page's new order. Only the doors whose
  // order actually changed get a new ts, so a reorder never overwrites
  // another device's newer page choice for a door on this page.
  function moveDoor(id, dir) {
    var st = load();
    var p = pageOf(st, id);
    var list = orderedPageIds(p, st);
    var i = list.indexOf(id);
    var j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    var tmp = list[i];
    list[i] = list[j];
    list[j] = tmp;
    var now = Date.now();
    list.forEach(function (label, idx) {
      var r = st[label];
      if (!r || typeof r !== 'object') { r = {}; st[label] = r; }
      if (r.o !== idx) { r.o = idx; r.ts = now; }
    });
    save(st);
    apply();
  }

  function apply() {
    ensureStyle();
    var raw = loadRaw();
    var st = parseState(raw);
    lastSeen = raw;
    var host = document.getElementById('level-categories');
    if (!host) return;
    // Build the page furniture once.
    var page1 = document.getElementById('pp-page1');
    if (!page1) {
      page1 = el('div'); page1.id = 'pp-page1';
      var empty1 = el('p', 'pp-empty', 'No portals on page 1 yet.');
      empty1.id = 'pp-empty1';
      page1.appendChild(empty1);
      var nav1 = el('p', 'pp-nav');
      var to2 = el('button', 'pp-arrow', 'Page 2→');
      to2.type = 'button'; to2.id = 'pp-to2';
      to2.addEventListener('click', function () { cur = 2; apply(); });
      nav1.appendChild(to2); nav1.id = 'pp-nav1';
      var head2 = el('div', 'pp-head'); head2.id = 'pp-head2';
      var to1 = el('button', 'pp-arrow', '←Page 1');
      to1.type = 'button'; to1.id = 'pp-to1';
      to1.addEventListener('click', function () { cur = 1; apply(); });
      head2.appendChild(to1);
      head2.appendChild(el('h2', 'pp-title', 'Page 2'));
      var page2 = el('div'); page2.id = 'pp-page2';
      var empty2 = el('p', 'pp-empty', 'No portals on page 2 yet.');
      empty2.id = 'pp-empty2';
      page2.appendChild(empty2);
      host.appendChild(page1); host.appendChild(nav1);
      host.appendChild(head2); host.appendChild(page2);
    }
    var nav1Box = document.getElementById('pp-nav1');
    var head2Box = document.getElementById('pp-head2');
    var page2Box = document.getElementById('pp-page2');
    var empty1Box = document.getElementById('pp-empty1');
    var empty2Box = document.getElementById('pp-empty2');
    // Wrap every door card once and give it its buttons: up/down to
    // reorder inside its page, and the move button to the other page.
    var cards = host.querySelectorAll('.nav-card');
    var byId = {};
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var id = card.dataset.door || (card.childNodes[0] ? card.childNodes[0].textContent : '');
      if (!id) continue;
      if (!(id in canon)) canon[id] = canonN++;
      var wrap = card.parentNode;
      if (!wrap || !wrap.classList || !wrap.classList.contains('pp-door')) {
        wrap = el('div', 'pp-door');
        card.parentNode.insertBefore(wrap, card);
        wrap.appendChild(card);
        var ctrls = el('span', 'pp-controls');
        var up = el('button', 'pp-move pp-up', '↑');
        up.type = 'button'; up.title = 'Move up on this page';
        up.addEventListener('click', function (doorId) {
          return function (ev) { ev.stopPropagation(); ev.preventDefault(); moveDoor(doorId, -1); };
        }(id));
        var down = el('button', 'pp-move pp-down', '↓');
        down.type = 'button'; down.title = 'Move down on this page';
        down.addEventListener('click', function (doorId) {
          return function (ev) { ev.stopPropagation(); ev.preventDefault(); moveDoor(doorId, 1); };
        }(id));
        var mv = el('button', 'pp-move');
        mv.type = 'button';
        mv.addEventListener('click', function (doorId) {
          return function (ev) {
            ev.stopPropagation(); ev.preventDefault();
            var s2 = load();
            var target = pageOf(s2, doorId) === 2 ? 1 : 2;
            var rec = s2[doorId];
            if (!rec || typeof rec !== 'object') rec = {};
            rec.p = target;
            rec.ts = Date.now();
            delete rec.o; // takes its render-order slot on the new page
            s2[doorId] = rec;
            save(s2);
            apply();
          };
        }(id));
        ctrls.appendChild(up);
        ctrls.appendChild(down);
        ctrls.appendChild(mv);
        wrap.appendChild(ctrls);
        wrap._controls = ctrls;
        wrap._moveBtn = mv;
        wrap._upBtn = up;
        wrap._downBtn = down;
      } else if (!wrap._controls) {
        // Wrap from before the order controls existed: keep its move
        // button (and handler) and add the up/down buttons beside it.
        var oldMv = wrap.querySelector('.pp-move');
        var ctrls2 = el('span', 'pp-controls');
        var up2 = el('button', 'pp-move pp-up', '↑');
        up2.type = 'button'; up2.title = 'Move up on this page';
        up2.addEventListener('click', function (doorId) {
          return function (ev) { ev.stopPropagation(); ev.preventDefault(); moveDoor(doorId, -1); };
        }(id));
        var down2 = el('button', 'pp-move pp-down', '↓');
        down2.type = 'button'; down2.title = 'Move down on this page';
        down2.addEventListener('click', function (doorId) {
          return function (ev) { ev.stopPropagation(); ev.preventDefault(); moveDoor(doorId, 1); };
        }(id));
        ctrls2.appendChild(up2);
        ctrls2.appendChild(down2);
        if (oldMv) ctrls2.appendChild(oldMv);
        wrap.appendChild(ctrls2);
        wrap._controls = ctrls2;
        wrap._upBtn = up2;
        wrap._downBtn = down2;
        if (oldMv) wrap._moveBtn = oldMv;
      }
      byId[id] = { id: id, wrap: wrap, btn: wrap._moveBtn, up: wrap._upBtn, down: wrap._downBtn };
    }
    var p1Ids = orderedPageIds(1, st);
    var p2Ids = orderedPageIds(2, st);
    // Place each door on its page, in display order.
    p1Ids.forEach(function (label, idx) {
      var d = byId[label];
      if (!d) return;
      page1.appendChild(d.wrap);
      if (d.btn) {
        d.btn.textContent = '→ 2';
        d.btn.title = 'Move to page 2';
      }
      if (d.up) d.up.disabled = (idx === 0);
      if (d.down) d.down.disabled = (idx === p1Ids.length - 1);
    });
    p2Ids.forEach(function (label, idx) {
      var d = byId[label];
      if (!d) return;
      page2Box.appendChild(d.wrap);
      if (d.btn) {
        d.btn.textContent = '→ 1';
        d.btn.title = 'Move to page 1';
      }
      if (d.up) d.up.disabled = (idx === 0);
      if (d.down) d.down.disabled = (idx === p2Ids.length - 1);
    });
    if (empty1Box) empty1Box.hidden = p1Ids.length > 0;
    if (empty2Box) empty2Box.hidden = p2Ids.length > 0;
    // Show the current page only.
    page1.hidden = cur !== 1;
    nav1Box.hidden = cur !== 1;
    head2Box.hidden = cur !== 2;
    page2Box.hidden = cur !== 2;
  }

  // Re-apply when the saved state changes under this page: another
  // tab's move, or a sync pull. A storage event covers other tabs;
  // same-tab writes (sync.js merges with the original setItem) fire no
  // event, so the saved JSON is also re-read on a short timer and
  // re-applied only when it actually changed.
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) apply();
  });
  setInterval(function () {
    var raw = loadRaw();
    if (raw !== lastSeen) apply();
  }, 1000);

  window.portalPagesApply = apply;
})();
