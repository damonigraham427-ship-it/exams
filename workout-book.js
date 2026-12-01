// Workout Log Book (Damoni, Nov 30, 2026): the new workout logging
// format on the master front page, underneath Pending workouts
// (which stays exactly as it is). A book-style slideshow: one page
// per entry, back/forward arrows like the supporting-info pamphlet
// pager. Each page has three sections, all his to fill and edit in
// place:
//   1. a main title + bullet points,
//   2. workout progress notes (free-form, no imposed structure),
//   3. personal comments.
// State: localStorage 'workoutBook' = {pages: [{id, title, bullets,
// notes, comments, ts}], removed: {id: ts}} — synced by the master
// sync.js ('workoutBook' EXACT_KEY, mergeWorkoutBook: pages union by
// id, newest page ts wins, deletion tombstones win over older page
// versions). Starts empty; Edison enters none of his data.
(function () {
  var box = document.getElementById('workout-book-box');
  if (!box) return;
  var KEY = 'workoutBook';
  var PAGE_KEY = 'workoutBookPage';

  var st = document.createElement('style');
  st.textContent =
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
    '.wb-del.armed{background:#dc2626;color:#fff;border-color:#dc2626}';
  document.head.appendChild(st);

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || !Array.isArray(s.pages)) s = { pages: [], removed: {} };
    if (!s.removed) s.removed = {};
    return s;
  }
  function save(s) { localStorage.setItem(KEY, JSON.stringify(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  var state = load();
  var idx = 0;
  try { idx = parseInt(localStorage.getItem(PAGE_KEY) || '0', 10) || 0; } catch (e) { idx = 0; }
  if (idx < 0 || idx >= state.pages.length) idx = 0;
  var editing = null; // 'title' | 'notes' | 'comments'
  var delArmed = false;

  function setIdx(n) {
    idx = n;
    try { localStorage.setItem(PAGE_KEY, String(n)); } catch (e) {}
  }
  function touch(page) { page.ts = Date.now(); }
  function cur() { return state.pages[idx] || null; }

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
    if (idx >= state.pages.length) idx = Math.max(0, state.pages.length - 1);
    box.innerHTML = '';
    box.appendChild(el('h2', 'cl-title', 'Workout Log Book'));
    var pages = state.pages;
    var controls = el('div', 'wb-controls');
    controls.appendChild(btn('+ Add a page', function () {
      var p = { id: 'wb' + Date.now(), title: '', bullets: [], notes: '', comments: '', ts: Date.now() };
      state.pages.push(p);
      save(state);
      editing = 'title';
      setIdx(state.pages.length - 1);
      render();
    }));
    box.appendChild(controls);

    var pager = el('div', 'wb-pager');
    var back = btn('\u25C0', function () { if (idx > 0) { editing = null; delArmed = false; setIdx(idx - 1); render(); } });
    var fwd = btn('\u25B6', function () { if (idx < pages.length - 1) { editing = null; delArmed = false; setIdx(idx + 1); render(); } });
    back.disabled = !(idx > 0);
    fwd.disabled = !(idx < pages.length - 1);
    pager.appendChild(back);
    pager.appendChild(el('span', 'wb-readout', pages.length ? ('Page ' + (idx + 1) + ' of ' + pages.length) : 'No pages yet'));
    pager.appendChild(fwd);
    box.appendChild(pager);

    var p = cur();
    if (!p) {
      box.appendChild(el('p', 'wb-muted', 'No pages yet. Add a page to start the book.'));
      return;
    }

    var page = el('div', 'wb-page');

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
      if (idx >= state.pages.length) setIdx(Math.max(0, state.pages.length - 1));
      render();
    }, 'wb-del' + (delArmed ? ' armed' : ''));
    var dc = el('div', 'wb-controls');
    dc.appendChild(del);
    page.appendChild(dc);

    box.appendChild(page);
  }

  render();
})();
