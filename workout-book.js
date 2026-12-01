// Workout Log Book (Damoni, Nov 30, 2026): the new workout logging
// format on the master front page, underneath Pending workouts
// (which stays exactly as it is). A book-style slideshow: one page
// per entry, back/forward arrows like the supporting-info pamphlet
// pager. Each page has three sections, all his to fill and edit in
// place:
//   1. a main title + bullet points,
//   2. workout progress notes (free-form, no imposed structure),
//   3. personal comments.
// Categories (Damoni, Nov 30, 2026, same build): he creates and
// names categories, renames or deletes them; each page belongs to a
// category he assigns; the category selector chooses which
// category's pages the arrows page through ("All pages" and
// "No category" are always there). Deleting a category does NOT
// delete its pages — they fall back to No category.
// State: localStorage 'workoutBook' = {pages: [{id, title, bullets,
// notes, comments, cat, scroll, ts}], cats: [{id, name, ts}], removed:
// {pageId: ts}, removedCats: {catId: ts}} — synced by the master
// sync.js ('workoutBook' EXACT_KEY, mergeWorkoutBook: union by id,
// newest ts wins, tombstones win over older versions). Starts
// empty; Edison enters none of his data.
// Scrolls (Damoni, Nov 30, 2026, after the book was live): the book
// is organized into three scrolls — "Upper body" (the original
// scroll; every page from before scrolls existed belongs to it),
// "Lower body" and "Running" (both start empty). A page's scroll is
// fixed at creation by which scroll is open; the pager and the
// category bar work inside the open scroll. Pages with no scroll
// field read as Upper body, so nothing he already wrote moves.
// Categories are per-scroll (Damoni, Dec 1, 2026): each scroll shows
// ONLY its own categories in the selector and on its pages. His
// existing categories belong to Upper body (a category with no
// scroll field reads as Upper body); Lower body and Running start
// with none, and a category created while a scroll is open belongs
// to that scroll.
(function () {
  var box = document.getElementById('workout-book-box');
  if (!box) return;
  var KEY = 'workoutBook';
  var VIEW_KEY = 'workoutBookView';

  var st = document.createElement('style');
  st.textContent =
    '.wb-catbar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;margin:8px 0 2px}' +
    '.wb-catbar select{font-size:15px;padding:4px 6px}' +
    '.wb-catbar button{cursor:pointer}' +
    '.wb-pager{display:flex;align-items:center;gap:10px;justify-content:center;margin:10px 0}' +
    '.wb-pager button{font-size:15px;padding:4px 14px;cursor:pointer}' +
    '.wb-pager button:disabled{opacity:.4;cursor:default}' +
    '.wb-readout{font-size:14px;color:#475569;min-width:110px;text-align:center}' +
    '.wb-page{border:1px solid #cbd5e1;border-radius:10px;padding:14px 16px;margin:8px auto;max-width:640px;text-align:left;background:var(--card,#fff)}' +
    '.wb-sec{margin:0 0 14px}' +
    '.wb-sec h4{margin:0 0 6px;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:#64748b}' +
    '.wb-title{font-size:19px;font-weight:700;margin:0}' +
    '.wb-muted{color:#94a3b8}' +
    '.wb-text{white-space:pre-wrap;margin:0;font-size:15px}' +
    '.wb-bullets{margin:0 0 8px;padding-left:20px}' +
    '.wb-bullets li{margin:2px 0;font-size:15px}' +
    '.wb-x{margin-left:8px;font-size:12px;cursor:pointer}' +
    '.wb-row{display:flex;gap:6px;margin-top:6px}' +
    '.wb-row input[type=text]{flex:1;font-size:15px;padding:5px 8px}' +
    '.wb-row textarea{flex:1;font-size:15px;padding:6px 8px;min-height:64px}' +
    '.wb-row button{cursor:pointer}' +
    '.wb-edit{font-size:13px;cursor:pointer;margin-top:6px}' +
    '.wb-controls{display:flex;gap:8px;justify-content:center;margin:10px 0 2px}' +
    '.wb-del.armed{background:#dc2626;color:#fff;border-color:#dc2626}' +
    '.wb-catline{font-size:14px;color:#475569;margin:0 0 10px}' +
    '.wb-catline select{font-size:14px;padding:3px 5px;margin-left:6px}' +
    '.wb-scrolls{display:flex;gap:6px;justify-content:center;margin:10px 0 2px}' +
    '.wb-scrolls button{font-size:15px;padding:5px 14px;cursor:pointer}' +
    '.wb-scrolls button.on{background:#0f766e;color:#fff;border-color:#0f766e}';
  document.head.appendChild(st);

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || !Array.isArray(s.pages)) s = { pages: [] };
    if (!Array.isArray(s.cats)) s.cats = [];
    if (!s.removed) s.removed = {};
    if (!s.removedCats) s.removedCats = {};
    return s;
  }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }

  var state = load();
  var SCROLLS = [['upper', 'Upper body'], ['lower', 'Lower body'], ['running', 'Running']];
  function pageScroll(p) {
    for (var i = 0; i < SCROLLS.length; i++) if (p.scroll === SCROLLS[i][0]) return p.scroll;
    return 'upper';
  }
  var view = { cat: 'all', pageId: null, scroll: 'upper' };
  try {
    var v = JSON.parse(localStorage.getItem(VIEW_KEY) || 'null');
    if (v && typeof v === 'object') view = { cat: v.cat || 'all', pageId: v.pageId || null, scroll: pageScroll({ scroll: v.scroll }) };
  } catch (e) {}
  var editing = null; // 'title' | 'notes' | 'comments' | 'cat-new' | 'cat-rename'
  var delArmed = false;
  var catDelArmed = false;

  function saveView() { try { localStorage.setItem(VIEW_KEY, JSON.stringify(view)); } catch (e) {} }
  function catScroll(c) {
    for (var i = 0; i < SCROLLS.length; i++) if (c.scroll === SCROLLS[i][0]) return c.scroll;
    return 'upper';
  }
  function liveCats() {
    return state.cats.filter(function (c) {
      var rt = state.removedCats[c.id];
      return !(typeof rt === 'number' && rt >= (c.ts || 0)) && catScroll(c) === view.scroll;
    });
  }
  function catName(id) {
    var cs = liveCats();
    for (var i = 0; i < cs.length; i++) if (cs[i].id === id) return cs[i].name;
    return null;
  }
  function pageCat(p) { return (p.cat && catName(p.cat)) ? p.cat : null; }
  function scrollPages() {
    return state.pages.filter(function (p) { return pageScroll(p) === view.scroll; });
  }
  function viewPages() {
    var sp = scrollPages();
    if (view.cat === 'all') return sp;
    if (view.cat === 'none') return sp.filter(function (p) { return !pageCat(p); });
    return sp.filter(function (p) { return pageCat(p) === view.cat; });
  }
  function touch(page) { page.ts = Date.now(); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function btn(label, fn, cls) {
    var b = el('button', cls || null, label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  function render() {
    state = load();
    // the chosen category may have been deleted elsewhere
    if (view.cat !== 'all' && view.cat !== 'none' && !catName(view.cat)) { view.cat = 'all'; saveView(); }
    var pages = viewPages();
    var pos = -1;
    for (var i = 0; i < pages.length; i++) if (pages[i].id === view.pageId) { pos = i; break; }
    if (pos < 0) pos = pages.length ? 0 : -1;
    var p = pos >= 0 ? pages[pos] : null;

    box.innerHTML = '';
    box.appendChild(el('h2', 'cl-title', 'Workout Log Book'));

    var controls = el('div', 'wb-controls');
    controls.appendChild(btn('+ Add a page', function () {
      var np = { id: 'wb' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), title: '', bullets: [], notes: '', comments: '', cat: (view.cat !== 'all' && view.cat !== 'none') ? view.cat : null, scroll: view.scroll, ts: Date.now() };
      state.pages.push(np);
      save(state);
      view.pageId = np.id;
      saveView();
      editing = 'title';
      render();
    }));
    box.appendChild(controls);

    // Scroll bar: the three scrolls, in his order
    var sbar = el('div', 'wb-scrolls');
    SCROLLS.forEach(function (sc) {
      var b = btn(sc[1], function () {
        if (view.scroll === sc[0]) return;
        view.scroll = sc[0];
        view.cat = 'all';
        view.pageId = null;
        editing = null; delArmed = false; catDelArmed = false;
        saveView();
        render();
      });
      if (view.scroll === sc[0]) b.className = 'on';
      sbar.appendChild(b);
    });
    box.appendChild(sbar);

    // Category bar: selector + his category controls
    var bar = el('div', 'wb-catbar');
    bar.appendChild(el('span', null, 'Category:'));
    var sel = document.createElement('select');
    var opts = [['all', 'All pages'], ['none', 'No category']];
    liveCats().forEach(function (c) { opts.push([c.id, c.name]); });
    opts.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1];
      if (view.cat === o[0]) op.selected = true;
      sel.appendChild(op);
    });
    sel.addEventListener('change', function () {
      view.cat = sel.value;
      view.pageId = null;
      editing = null; catDelArmed = false;
      saveView();
      render();
    });
    bar.appendChild(sel);
    var isRealCat = view.cat !== 'all' && view.cat !== 'none';
    if (editing === 'cat-new') {
      var nrow = el('span', 'wb-row');
      var ninp = document.createElement('input');
      ninp.type = 'text'; ninp.placeholder = 'Category name';
      nrow.appendChild(ninp);
      nrow.appendChild(btn('Add', function () {
        var name = ninp.value.trim();
        if (!name) { editing = null; render(); return; }
        var c = { id: 'wc' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: name, scroll: view.scroll, ts: Date.now() };
        state.cats.push(c);
        save(state);
        view.cat = c.id; view.pageId = null;
        saveView();
        editing = null;
        render();
      }));
      nrow.appendChild(btn('Cancel', function () { editing = null; render(); }));
      bar.appendChild(nrow);
    } else if (editing === 'cat-rename' && isRealCat) {
      var rrow = el('span', 'wb-row');
      var rinp = document.createElement('input');
      rinp.type = 'text'; rinp.value = catName(view.cat) || '';
      rrow.appendChild(rinp);
      rrow.appendChild(btn('Save', function () {
        var name = rinp.value.trim();
        if (name) {
          state.cats.forEach(function (c) { if (c.id === view.cat) { c.name = name; c.ts = Date.now(); } });
          save(state);
        }
        editing = null;
        render();
      }));
      rrow.appendChild(btn('Cancel', function () { editing = null; render(); }));
      bar.appendChild(rrow);
    } else {
      bar.appendChild(btn('+ Category', function () { editing = 'cat-new'; render(); }));
      if (isRealCat) {
        bar.appendChild(btn('Rename', function () { editing = 'cat-rename'; render(); }));
        bar.appendChild(btn(catDelArmed ? 'Tap again to delete category' : 'Delete category', function () {
          if (!catDelArmed) { catDelArmed = true; render(); return; }
          state.removedCats[view.cat] = Date.now();
          state.cats = state.cats.filter(function (c) { return c.id !== view.cat; });
          save(state);
          catDelArmed = false;
          view.cat = 'all'; view.pageId = null;
          saveView();
          render();
        }, 'wb-del' + (catDelArmed ? ' armed' : '')));
      }
    }
    box.appendChild(bar);

    var pager = el('div', 'wb-pager');
    var back = btn('\u25C0', function () { if (pos > 0) { editing = null; delArmed = false; view.pageId = pages[pos - 1].id; saveView(); render(); } });
    var fwd = btn('\u25B6', function () { if (pos < pages.length - 1) { editing = null; delArmed = false; view.pageId = pages[pos + 1].id; saveView(); render(); } });
    back.disabled = !(pos > 0);
    fwd.disabled = !(pos < pages.length - 1);
    pager.appendChild(back);
    pager.appendChild(el('span', 'wb-readout', pages.length ? ('Page ' + (pos + 1) + ' of ' + pages.length) : 'No pages here'));
    pager.appendChild(fwd);
    box.appendChild(pager);

    if (!p) {
      box.appendChild(el('p', 'wb-muted', scrollPages().length ? 'No pages in this category yet. Add a page to put one here.' : 'No pages in this scroll yet. Add a page to put one here.'));
      return;
    }

    var page = el('div', 'wb-page');

    // This page's category assignment
    var cl = el('p', 'wb-catline', 'Category:');
    var csel = document.createElement('select');
    var copts = [[ '', 'No category' ]];
    liveCats().forEach(function (c) { copts.push([c.id, c.name]); });
    copts.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1];
      if ((pageCat(p) || '') === o[0]) op.selected = true;
      csel.appendChild(op);
    });
    csel.addEventListener('change', function () {
      p.cat = csel.value || null;
      touch(p);
      save(state);
      render();
    });
    cl.appendChild(csel);
    page.appendChild(cl);

    // Section 1: title + bullets
    var s1 = el('div', 'wb-sec');
    s1.appendChild(el('h4', null, 'Title and bullets'));
    if (editing === 'title') {
      var row = el('div', 'wb-row');
      var inp = document.createElement('input');
      inp.type = 'text'; inp.value = p.title || ''; inp.placeholder = 'Main title';
      row.appendChild(inp);
      row.appendChild(btn('Save', function () {
        p.title = inp.value.trim(); touch(p); save(state); editing = null; render();
      }));
      row.appendChild(btn('Cancel', function () { editing = null; render(); }));
      s1.appendChild(row);
    } else {
      var t = el('p', 'wb-title', p.title || '');
      if (!p.title) { t.textContent = 'No title yet'; t.className = 'wb-muted'; }
      s1.appendChild(t);
      s1.appendChild(btn('Edit title', function () { editing = 'title'; render(); }, 'wb-edit'));
    }
    var ul = el('ul', 'wb-bullets');
    (p.bullets || []).forEach(function (b, bi) {
      var li = el('li', null, b);
      li.appendChild(btn('\u2715', function () {
        p.bullets.splice(bi, 1); touch(p); save(state); render();
      }, 'wb-x'));
      ul.appendChild(li);
    });
    s1.appendChild(ul);
    var brow = el('div', 'wb-row');
    var binp = document.createElement('input');
    binp.type = 'text'; binp.placeholder = 'Add a bullet\u2026';
    brow.appendChild(binp);
    var addBullet = function () {
      var v = binp.value.trim();
      if (!v) return;
      p.bullets = p.bullets || [];
      p.bullets.push(v); touch(p); save(state); render();
    };
    brow.appendChild(btn('Add bullet', addBullet));
    binp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') addBullet(); });
    s1.appendChild(brow);
    page.appendChild(s1);

    // Sections 2 + 3: free-form text blocks
    [['notes', 'Workout progress notes'], ['comments', 'Personal comments']].forEach(function (pair) {
      var field = pair[0];
      var sec = el('div', 'wb-sec');
      sec.appendChild(el('h4', null, pair[1]));
      if (editing === field) {
        var r = el('div', 'wb-row');
        var ta = document.createElement('textarea');
        ta.value = p[field] || '';
        r.appendChild(ta);
        r.appendChild(btn('Save', function () {
          p[field] = ta.value; touch(p); save(state); editing = null; render();
        }));
        r.appendChild(btn('Cancel', function () { editing = null; render(); }));
        sec.appendChild(r);
      } else {
        if (p[field]) sec.appendChild(el('p', 'wb-text', p[field]));
        else sec.appendChild(el('p', 'wb-muted', 'Nothing written yet.'));
        sec.appendChild(btn('Edit', function () { editing = field; render(); }, 'wb-edit'));
      }
      page.appendChild(sec);
    });

    // Delete this page (two-tap, like the front page's other removals)
    var del = btn(delArmed ? 'Tap again to delete this page' : 'Delete this page', function () {
      if (!delArmed) { delArmed = true; render(); return; }
      state.removed[p.id] = Date.now();
      state.pages = state.pages.filter(function (x) { return x.id !== p.id; });
      save(state);
      delArmed = false; editing = null;
      view.pageId = null;
      saveView();
      render();
    }, 'wb-del' + (delArmed ? ' armed' : ''));
    var dc = el('div', 'wb-controls');
    dc.appendChild(del);
    page.appendChild(dc);

    box.appendChild(page);
  }

  render();
})();
