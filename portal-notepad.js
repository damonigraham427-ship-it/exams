// Portal Notepad (Damoni, Dec 4, 2026): a bulleted notepad under the
// counters on the master portal. He controls every entry himself:
// add at the end, insert above/below any entry, edit and delete in
// place. Entries live in localStorage 'portalNotepad' and ride the
// portal sync (union merge + tombstones in sync.js). Starts empty.
(function () {
  var KEY = 'portalNotepad';
  var OPEN_KEY = 'portalNotepadOpen';
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && Array.isArray(d.entries)) return { entries: d.entries, removed: d.removed || {} };
    } catch (e) { /* fall through */ }
    return { entries: [], removed: {} };
  }
  function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* storage full/blocked */ } }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var box = document.getElementById('portal-notepad-box');
  if (!box) return;
  var counter = 0;
  function newId() { return 'np' + Date.now().toString(36) + (counter++).toString(36); }

  function render(editId) {
    var d = load();
    var open = localStorage.getItem(OPEN_KEY) === '1';
    var html = '<h2 class="check-cat" style="display:inline-block;margin-right:10px;">Notepad</h2>' +
      '<button type="button" id="np-toggle">' + (open ? 'Collapse' : 'Expand') + '</button>';
    if (open) {
      html += '<ul id="np-list" style="margin:8px 0;">';
      d.entries.forEach(function (e, i) {
        html += '<li style="margin:5px 0;">';
        if (e.id === editId) {
          html += '<input id="np-edit" type="text" size="42" value="' + esc(e.text) + '"> <button type="button" data-act="save" data-i="' + i + '">Save</button> <button type="button" data-act="cancel">Cancel</button>';
        } else {
          html += '<span>' + esc(e.text) + '</span> ' +
            '<button type="button" data-act="above" data-i="' + i + '" title="Insert a bullet above">+ above</button> ' +
            '<button type="button" data-act="below" data-i="' + i + '" title="Insert a bullet below">+ below</button> ' +
            '<button type="button" data-act="edit" data-i="' + i + '">Edit</button> ' +
            '<button type="button" data-act="del" data-i="' + i + '">Delete</button>';
        }
        html += '</li>';
      });
      html += '</ul><p><button type="button" id="np-add">+ Add entry</button></p>';
    }
    box.innerHTML = html;
    var t = document.getElementById('np-toggle');
    if (t) t.addEventListener('click', function () {
      localStorage.setItem(OPEN_KEY, open ? '0' : '1');
      render(null);
    });
    var add = document.getElementById('np-add');
    if (add) add.addEventListener('click', function () {
      var dd = load();
      var e = { id: newId(), text: '', ts: Date.now() };
      dd.entries.push(e);
      save(dd);
      render(e.id);
      focusEdit();
    });
    box.querySelectorAll('button[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var act = b.getAttribute('data-act');
        var i = parseInt(b.getAttribute('data-i'), 10);
        var dd = load();
        if (act === 'del') {
          var gone = dd.entries.splice(i, 1)[0];
          if (gone) dd.removed[gone.id] = Date.now();
          save(dd); render(null);
        } else if (act === 'edit') {
          render(dd.entries[i].id); focusEdit();
        } else if (act === 'cancel') {
          // a brand-new entry that was never filled in is dropped
          if (dd.entries[i] && dd.entries[i].text === '') { dd.entries.splice(i, 1); save(dd); }
          render(null);
        } else if (act === 'save') {
          var inp = document.getElementById('np-edit');
          var v = inp ? inp.value.trim() : '';
          if (!v) { var g2 = dd.entries.splice(i, 1)[0]; if (g2 && g2.text) dd.removed[g2.id] = Date.now(); }
          else { dd.entries[i].text = v; dd.entries[i].ts = Date.now(); }
          save(dd); render(null);
        } else if (act === 'above' || act === 'below') {
          var e2 = { id: newId(), text: '', ts: Date.now() };
          dd.entries.splice(act === 'above' ? i : i + 1, 0, e2);
          save(dd);
          render(e2.id);
          focusEdit();
        }
      });
    });
    function focusEdit() {
      var inp = document.getElementById('np-edit');
      if (inp) { inp.focus(); inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { var sv = box.querySelector('button[data-act="save"]'); if (sv) sv.click(); } }); }
    }
  }
  render(null);
})();
