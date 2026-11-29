// Pending workouts (Damoni, Nov 24, 2026): a section on the main portal
// page listing the workout ladder steps not yet completed — for each
// ladder group, its current next step (the first step with no date in
// ladderDates:<file>, using ladder.js's exact merge: seeded steps then
// his added steps from ladderAdded:<file>). A step completes only at
// 5x5, which is what records its date, so "no date" = still pending.
// It reads the same localStorage keys the Workout site writes (shared
// origin + sync), so a step finished in the Workout site drops off this
// list on the next load/sync. Named categories with no logged data at
// all also count as pending (Damoni, Nov 24, 2026): a ladder group with
// no steps yet, or a notes list he has never added to (no
// workoutNotes:<file> stored), shows as "Nothing logged yet" and never
// ages out. Reference Weight is excluded from this list entirely
// (Damoni, Nov 25, 2026): it stays in the Workout portal as-is, it just
// does not appear here. Renders into <section id="pending-box">; needs
// index.json like the other pages.
//
// Editable front page (Damoni, Nov 28, 2026): the list itself is now
// editable in place — add an exercise, remove one, rename one, and add
// bullet-point notes per entry. Edits live in ONE front-page layer,
// localStorage key 'pendingEdits' (synced by the master copy of
// sync.js), shaped {renames, removed, added, bullets} keyed by row id.
// This layer NEVER writes the workout keys (ladderDates:, ladderAdded:,
// workoutNotes:, noteProgress:, ladderSets:) and never changes how the
// rows below are pulled — it only renames, hides, appends, annotates,
// and reorders rows at render time. The Workout portal keeps its own
// names and data.
// Drag to reorder (Damoni, Nov 28, 2026): each row carries a drag
// handle; dragging works with touch or mouse (Pointer Events) and is
// confined to the row's own body section — the 4 sections (Upper Body,
// Abdominal, Lower Body, Running, plus the General catch-all) stay
// separate exactly as grouped now. The order saves into the same
// 'pendingEdits' layer ('order': row ids in his sequence) and syncs.
// Old progress notes (Damoni, Nov 28, 2026, follow-up): the dated
// progress-note text shown on progress rows is editable and erasable
// from this page. This is the ONE write-through exception to the layer
// rule above: saving/erasing rewrites the note ITSELF in
// noteProgress:<file> — the exact {d, t} entry that is displayed (the
// item's latest), in the same shape the Workout list pages write — so
// the Workout portal sees the same updated/erased note. No other
// workout key is ever written here, and no entry's date or item key
// changes; only the displayed entry's text, or its removal.
// Every detail editable (Damoni, Nov 28, 2026, widening): the editor
// now writes through to wherever each detail lives, always in the
// exact shape the Workout pages themselves write, so no key or flow
// changes form: progress-note date (with its text, noteProgress:),
// the sets value on a ladder step (ladderSets:), the name of a step
// HE added (ladderAdded:, with any sets/dates recorded under the old
// step text migrated to the new one), and a progress item's name
// (workoutNotes: + the noteProgress: key migration — the same rename
// the Workout list page performs, including materializing the stored
// list from the data file when he has none yet). Two details stay
// front-page-only, because where they live cannot be rewritten by any
// page: seeded step texts and ladder group / list names live in the
// published workout data files, and every logged date/set key embeds
// them — renaming those here would orphan his logged data, so the
// name field covers them with the front-page rename instead.
(function () {
  var box = document.getElementById('pending-box');
  if (!box) return;

  var CHECKLIST_URL = 'https://damonigraham427-ship-it.github.io/workout/checklist.html';
  var EDITS_KEY = 'pendingEdits';

  function parse(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || 'null');
      return (v && typeof v === 'object') ? v : fallback;
    } catch (e) { return fallback; }
  }

  function parseRaw(key) {
    try {
      var raw = localStorage.getItem(key);
      if (raw === null) return null;
      var v = JSON.parse(raw);
      return (v && typeof v === 'object') ? v : null;
    } catch (e) { return null; }
  }

  // Display groups (Damoni, Nov 25, 2026): the pending list is separated
  // into Upper Body / Abdominal / Lower Body / Running, by entry region.
  // Weight Vest Run and Incline Treadmill count as Running; anything else
  // (Static List, Pump Circumference) falls under General, listed last.
  var GROUPS = ['Upper Body', 'Abdominal', 'Lower Body', 'Running', 'General'];
  function groupOf(e) {
    var r = e.region || '';
    if (r === 'upper') return 'Upper Body';
    if (r === 'abdomen') return 'Abdominal';
    if (r === 'lower') return 'Lower Body';
    if (r === 'running' || r === 'vest' || r === 'incline') return 'Running';
    return 'General';
  }

  // One ladder entry can span body areas (Reference Weight holds a group
  // per body part): a group whose name is itself a body area files under
  // that area; any other group files under its entry's area.
  var GROUP_AREA = {
    'Lower back': 'Lower Body', 'Hamstrings': 'Lower Body', 'Hip Muscles': 'Lower Body',
    'Abdominals': 'Abdominal', 'Obliques': 'Abdominal',
    'Chest': 'Upper Body', 'Shoulders': 'Upper Body', 'Upper back': 'Upper Body',
    'Rotator cuffs': 'Upper Body', 'Lats': 'Upper Body', 'Biceps': 'Upper Body',
    'Triceps': 'Upper Body', 'Forearms': 'Upper Body'
  };
  function groupFor(e, groupName) {
    return GROUP_AREA[groupName] || groupOf(e);
  }

  function shortTitle(e) {
    var t = e.title || e.file || '';
    var pre = (e.category || '') + ' \u2014 ';
    if (e.category && t.indexOf(pre) === 0) return t.slice(pre.length);
    var i = t.indexOf('\u2014');
    return i >= 0 ? t.slice(i + 1).trim() : t;
  }

  // The next undated step of one ladder group (checklist.js ckNextStep).
  function nextStep(entry, group) {
    var dates = parse('ladderDates:' + entry.file, {});
    var added = parse('ladderAdded:' + entry.file, {});
    var steps = (group.steps || []).concat(added[group.name] || []);
    for (var i = 0; i < steps.length; i++) {
      if (!dates[group.name + '|' + steps[i]]) return steps[i];
    }
    return null;
  }

  function fmtDate(iso) {
    var p = String(iso || '').split('-');
    if (p.length !== 3) return iso || '';
    return Number(p[1]) + '/' + Number(p[2]) + '/' + p[0];
  }

  // Latest dated progress entry per note item (Damoni, Nov 26, 2026):
  // noteProgress:<file> holds { "<item text>": [{d, t}, ...] } written on
  // the Workout list pages. Display only — editing stays there.
  function latestProgress(file) {
    var all = parse('noteProgress:' + file, {});
    var out = [];
    Object.keys(all).forEach(function (text) {
      var arr = Array.isArray(all[text]) ? all[text].slice() : [];
      if (!arr.length) return;
      arr.sort(function (a, b) { return (a.d < b.d ? -1 : a.d > b.d ? 1 : 0); });
      var last = arr[arr.length - 1];
      if (last && last.t) out.push({ text: text, d: last.d, t: last.t });
    });
    return out;
  }

  // Sets progress logged against a step, if any: ladderSets:<file> holds
  // "group|step" -> {v, d} (v = sets value, d = date logged); a legacy
  // plain number is still readable.
  function setsNote(entry, group, step) {
    var all = parse('ladderSets:' + entry.file, {});
    var rec = all[group.name + '|' + step];
    if (rec === undefined || rec === null) return '';
    var v = (typeof rec === 'object') ? rec.v : rec;
    if (v === undefined || v === null || v === '') return '';
    return 'Sets logged: ' + v;
  }

  // ---------- front-page edit layer ('pendingEdits') ----------
  function loadEdits() {
    var e = parse(EDITS_KEY, {});
    return {
      renames: (e.renames && typeof e.renames === 'object') ? e.renames : {},
      removed: (e.removed && typeof e.removed === 'object') ? e.removed : {},
      added: Array.isArray(e.added) ? e.added : [],
      bullets: (e.bullets && typeof e.bullets === 'object') ? e.bullets : {},
      cleared: (e.cleared && typeof e.cleared === 'object') ? e.cleared : {},
      order: Array.isArray(e.order) ? e.order : []
    };
  }
  function saveEdits(edits) {
    try { localStorage.setItem(EDITS_KEY, JSON.stringify(edits)); } catch (err) {}
  }

  // ---------- progress-note write-through (noteProgress:<file>) ----------
  // Targets the exact displayed entry: the LAST stored entry for the
  // item whose date and text both match what the row shows.
  function findNoteEntry(all, ref) {
    var arr = (all && Array.isArray(all[ref.item])) ? all[ref.item] : null;
    if (!arr) return -1;
    for (var i = arr.length - 1; i >= 0; i--) {
      if (arr[i] && arr[i].d === ref.d && arr[i].t === ref.t) return i;
    }
    return -1;
  }
  function rewriteNote(ref, newText, newDate) {
    var key = 'noteProgress:' + ref.file;
    var all = parse(key, {});
    var idx = findNoteEntry(all, ref);
    if (idx < 0) return false;
    all[ref.item][idx] = { d: newDate || ref.d, t: newText };
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { return false; }
    return true;
  }
  function eraseNoteEntry(ref) {
    var key = 'noteProgress:' + ref.file;
    var all = parse(key, {});
    var idx = findNoteEntry(all, ref);
    if (idx < 0) return false;
    all[ref.item].splice(idx, 1);
    if (!all[ref.item].length) delete all[ref.item];
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { return false; }
    return true;
  }

  // ---------- more write-throughs: sets, added steps, item names ----------
  function todayStr() {
    function p(x) { return (x < 10 ? '0' : '') + x; }
    var n = new Date();
    return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate());
  }
  // Sets value for one ladder step (ladderSets:<file>, key "group|step",
  // value {v, d} — the shape the Workout pages write; a legacy plain
  // value is read as {v}). Saving an empty value deletes the record.
  function setsRecord(entry, group, step) {
    var all = parse('ladderSets:' + entry.file, {});
    var rec = all[group.name + '|' + step];
    if (rec === undefined || rec === null) return null;
    if (typeof rec === 'object') return { v: rec.v, d: rec.d || null };
    return { v: rec, d: null };
  }
  function saveSets(ref, v) {
    var key = 'ladderSets:' + ref.file;
    var all = parse(key, {});
    var k = ref.group + '|' + ref.step;
    if (v === '' || v === null || v === undefined) {
      delete all[k];
    } else {
      var prev = all[k];
      var d = (prev && typeof prev === 'object' && prev.d) ? prev.d : todayStr();
      all[k] = { v: v, d: d };
    }
    try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) { return false; }
    return true;
  }
  // Old-format weight text (Damoni, Nov 28, 2026): a number stuck
  // straight onto "lb" — "25lb", "45lb 2x2", "10lb 3x3", "45lb 5x5" —
  // left over from the old format. The current format spaces it
  // ("25 lb · 5x5"), which never matches. His hands only: the strip
  // controls below remove just the fragment from whichever field
  // holds it; nothing here touches his data on its own.
  var OLD_FMT = /\d+(?:\.\d+)?lb(?:\s+\d+x\d+)?/;
  function oldFragment(text) {
    var m = String(text || '').match(OLD_FMT);
    return m ? m[0] : null;
  }
  function stripFragment(text) {
    return String(text || '').replace(OLD_FMT, ' ')
      .replace(/\s{2,}/g, ' ')
      .replace(/^[\s\u00B7\u2014-]+|[\s\u00B7\u2014-]+$/g, '');
  }

  // Rename one of HIS added steps (ladderAdded:<file>); any sets/dates
  // recorded under the old step text move to the new text.
  function renameAddedStep(ref, newStep) {
    var aKey = 'ladderAdded:' + ref.file;
    var added = parse(aKey, {});
    var arr = Array.isArray(added[ref.group]) ? added[ref.group] : [];
    var i = arr.indexOf(ref.step);
    if (i < 0) return false;
    arr[i] = newStep;
    added[ref.group] = arr;
    try { localStorage.setItem(aKey, JSON.stringify(added)); } catch (e) { return false; }
    ['ladderSets:', 'ladderDates:'].forEach(function (pre) {
      var key = pre + ref.file;
      var all = parse(key, {});
      var oldK = ref.group + '|' + ref.step, newK = ref.group + '|' + newStep;
      if (all[oldK] !== undefined) {
        if (all[newK] === undefined) all[newK] = all[oldK];
        delete all[oldK];
        try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) {}
      }
    });
    return true;
  }
  // Move front-page layer entries (bullets etc.) when a row id changes.
  function remapEditKeys(oldId, newId) {
    if (oldId === newId) return;
    var edits = loadEdits();
    ['renames', 'removed', 'bullets'].forEach(function (part) {
      if (edits[part] && edits[part][oldId] !== undefined) {
        if (edits[part][newId] === undefined) edits[part][newId] = edits[part][oldId];
        delete edits[part][oldId];
      }
    });
    if (Array.isArray(edits.order)) {
      edits.order = edits.order.map(function (x) { return x === oldId ? newId : x; });
    }
    saveEdits(edits);
  }
  // Rename a progress item where it lives: the notes list
  // (workoutNotes:<file>) plus the progress entries' key
  // (noteProgress:<file>) — the same rename the Workout list page
  // performs. With no stored list yet, the stored list is materialized
  // from the list's data file with the rename applied (stored-wins).
  function renameProgressItem(ref, newItem, done) {
    var file = ref.file, oldItem = ref.item;
    function migrateProgress() {
      var key = 'noteProgress:' + file;
      var all = parse(key, {});
      if (all[oldItem]) {
        var entries = all[oldItem];
        if (Array.isArray(all[newItem])) {
          all[newItem] = all[newItem].concat(entries);
          all[newItem].sort(function (a, b) { return (a.d < b.d ? -1 : a.d > b.d ? 1 : 0); });
        } else {
          all[newItem] = entries;
        }
        delete all[oldItem];
        try { localStorage.setItem(key, JSON.stringify(all)); } catch (e) {}
      }
      remapEditKeys('P|' + file + '|' + oldItem, 'P|' + file + '|' + newItem);
      done(true);
    }
    var stored = parseRaw('workoutNotes:' + file);
    if (Array.isArray(stored)) {
      var i = stored.indexOf(oldItem);
      if (i >= 0) {
        stored[i] = newItem;
        try { localStorage.setItem('workoutNotes:' + file, JSON.stringify(stored)); } catch (e) {}
      }
      migrateProgress();
      return;
    }
    if (stored && Array.isArray(stored.notes)) {
      var j = stored.notes.indexOf(oldItem);
      if (j >= 0) {
        stored.notes[j] = newItem;
        try { localStorage.setItem('workoutNotes:' + file, JSON.stringify(stored)); } catch (e) {}
      }
      migrateProgress();
      return;
    }
    fetch(file, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var seed = Array.isArray(data) ? data : (data && Array.isArray(data.notes) ? data.notes : []);
        var list = seed.slice();
        var k = list.indexOf(oldItem);
        if (k >= 0) {
          list[k] = newItem;
          try { localStorage.setItem('workoutNotes:' + file, JSON.stringify(list)); } catch (e) {}
        }
        migrateProgress();
      })
      .catch(function () { migrateProgress(); });
  }
  function rebuildRows() {
    if (!loadedData) return;
    baseRows = buildRows(loadedData);
    refresh();
  }

  var baseRows = null;   // rows as pulled, before the edit layer
  var loadedData = null; // the fetched index data, kept so rows can rebuild after a note write-through
  var editingId = null;  // row id currently in edit mode, if any
  var armedRemoveId = null; // row id whose Remove button is armed (two-tap remove)
  var armedEraseId = null;  // row id whose Erase note button is armed (two-tap erase)
  var armedSetsId = null;   // row id whose Erase sets button is armed (two-tap erase)
  var armedClearId = null;  // row id whose Clear line button is armed (two-tap clear)
  var armedStripId = null;  // key whose Remove-old-format-text button is armed (two-tap strip)

  function applyEdits(rows) {
    var edits = loadEdits();
    var out = [];
    rows.forEach(function (r) {
      if (!r.id || edits.removed[r.id]) return;
      var copy = {};
      Object.keys(r).forEach(function (k) { copy[k] = r[k]; });
      var ren = edits.renames[r.id];
      if (ren) {
        copy.label = ren;
        if (copy.single) copy.single = ren + (copy.restPart || '');
      }
      copy.bullets = (edits.bullets[r.id] || []).slice();
      if (r.step && edits.cleared[r.id + '||' + r.step]) copy.lineCleared = true;
      out.push(copy);
    });
    edits.added.forEach(function (a) {
      if (!a || !a.id) return;
      var id = 'C|' + a.id;
      if (edits.removed[id]) return;
      out.push({
        id: id, custom: true,
        label: edits.renames[id] || a.label || '',
        step: '', sets: '', group: a.group || 'General',
        bullets: (edits.bullets[id] || []).slice()
      });
    });
    // His drag order: rows named in 'order' sort by it (inside their own
    // section at render); rows not named yet keep their pulled order,
    // after the named ones.
    var orderIdx = {};
    (edits.order || []).forEach(function (id, i) { if (orderIdx[id] === undefined) orderIdx[id] = i; });
    var decorated = out.map(function (r, i) { return { r: r, i: i }; });
    decorated.sort(function (a, b) {
      var ai = orderIdx[a.r.id] !== undefined ? orderIdx[a.r.id] : Infinity;
      var bi = orderIdx[b.r.id] !== undefined ? orderIdx[b.r.id] : Infinity;
      if (ai !== bi) return ai - bi;
      return a.i - b.i;
    });
    return decorated.map(function (d) { return d.r; });
  }

  function refresh() {
    if (baseRows) render(applyEdits(baseRows));
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  // ---------- drag to reorder (inside one section only) ----------
  var dragState = null;
  function clearDropMarks() {
    box.querySelectorAll('.pending-drop-before,.pending-drop-after').forEach(function (n) {
      n.classList.remove('pending-drop-before');
      n.classList.remove('pending-drop-after');
    });
  }
  function dragStart(ev) {
    if (editingId) return;
    var handle = ev.currentTarget;
    var tr = handle.parentNode;
    if (!tr || !tr.getAttribute('data-row-id')) return;
    dragState = { id: tr.getAttribute('data-row-id'), tbody: tr.parentNode, overId: null, after: false };
    tr.classList.add('pending-dragging');
    try { handle.setPointerCapture(ev.pointerId); } catch (e) {}
    ev.preventDefault();
  }
  function dragMove(ev) {
    if (!dragState) return;
    clearDropMarks();
    dragState.overId = null;
    var rows = dragState.tbody.querySelectorAll('tr[data-row-id]');
    rows.forEach(function (row) {
      if (row.getAttribute('data-row-id') === dragState.id) return;
      var rect = row.getBoundingClientRect();
      if (ev.clientY >= rect.top && ev.clientY <= rect.bottom) {
        var after = ev.clientY > rect.top + rect.height / 2;
        dragState.overId = row.getAttribute('data-row-id');
        dragState.after = after;
        row.classList.add(after ? 'pending-drop-after' : 'pending-drop-before');
      }
    });
  }
  function dragEnd() {
    if (!dragState) return;
    var ds = dragState;
    dragState = null;
    clearDropMarks();
    box.querySelectorAll('.pending-dragging').forEach(function (n) { n.classList.remove('pending-dragging'); });
    if (!ds.overId || ds.overId === ds.id) return;
    // The section's new sequence, from its own table's row order.
    var ids = [];
    ds.tbody.querySelectorAll('tr[data-row-id]').forEach(function (row) { ids.push(row.getAttribute('data-row-id')); });
    ids = ids.filter(function (x) { return x !== ds.id; });
    var idx = ids.indexOf(ds.overId);
    if (idx < 0) return;
    ids.splice(ds.after ? idx + 1 : idx, 0, ds.id);
    // Splice the section's new sequence into the saved global order at
    // the position of the section's first row; other sections keep
    // their rendered order untouched.
    var inSection = {};
    ids.forEach(function (x) { inSection[x] = 1; });
    var merged = [], inserted = false;
    box.querySelectorAll('tr[data-row-id]').forEach(function (row) {
      var rid = row.getAttribute('data-row-id');
      if (inSection[rid]) {
        if (!inserted) { merged = merged.concat(ids); inserted = true; }
      } else {
        merged.push(rid);
      }
    });
    if (!inserted) merged = merged.concat(ids);
    var edits = loadEdits();
    edits.order = merged;
    saveEdits(edits);
    refresh();
  }

  function bulletRow(r, colspan) {
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = colspan;
    td.className = 'pending-bullets';
    var ul = el('ul', 'pending-bullet-list');
    r.bullets.forEach(function (b) {
      ul.appendChild(el('li', null, b));
    });
    td.appendChild(ul);
    tr.appendChild(td);
    return tr;
  }

  function editRow(r, colspan) {
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = colspan;
    td.className = 'pending-edit';

    var nameIn = document.createElement('input');
    nameIn.type = 'text';
    nameIn.className = 'pending-name-input';
    nameIn.value = r.label || '';
    td.appendChild(nameIn);

    var saveBtn = el('button', null, 'Save name');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', function () {
      var v = nameIn.value.trim();
      if (r.noteRef) {
        // Progress row: the name IS the item — rename it where it
        // lives (workoutNotes: + noteProgress: key migration).
        var oldItem = r.baseLabel || '';
        if (!v || v === oldItem) { editingId = null; refresh(); return; }
        renameProgressItem({ file: r.noteRef.file, item: oldItem }, v, function () {
          editingId = null;
          rebuildRows();
        });
        return;
      }
      if (r.custom) {
        // His own front-page entry: the name lives in the layer's
        // added list — update it there.
        var editsC = loadEdits();
        var cid = r.id.slice(2);
        if (v) editsC.added.forEach(function (a) { if (a.id === cid) a.label = v; });
        delete editsC.renames[r.id];
        saveEdits(editsC);
        editingId = null;
        refresh();
        return;
      }
      var edits = loadEdits();
      if (v && v !== (r.baseLabel || '')) edits.renames[r.id] = v;
      else delete edits.renames[r.id];
      saveEdits(edits);
      editingId = null;
      refresh();
    });
    td.appendChild(saveBtn);

    var cancelBtn = el('button', null, 'Cancel');
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', function () { editingId = null; refresh(); });
    td.appendChild(cancelBtn);

    // Two-tap remove (no native confirm dialog — those are unreliable in
    // embedded/automated browsers): first tap arms the button, second
    // tap within a few seconds removes.
    var rmBtn = el('button', null, armedRemoveId === r.id ? 'Tap again to remove' : 'Remove entry');
    rmBtn.type = 'button';
    rmBtn.addEventListener('click', function () {
      if (armedRemoveId !== r.id) {
        armedRemoveId = r.id;
        rmBtn.textContent = 'Tap again to remove';
        setTimeout(function () {
          if (armedRemoveId === r.id) { armedRemoveId = null; rmBtn.textContent = 'Remove entry'; }
        }, 4000);
        return;
      }
      armedRemoveId = null;
      var edits = loadEdits();
      if (r.custom) {
        var cid = r.id.slice(2);
        edits.added = edits.added.filter(function (a) { return a.id !== cid; });
        delete edits.renames[r.id];
        delete edits.bullets[r.id];
      } else {
        edits.removed[r.id] = true;
      }
      saveEdits(edits);
      editingId = null;
      refresh();
    });
    td.appendChild(rmBtn);

    // Custom rows: move between sections (the group lives in the layer).
    if (r.custom) {
      var mv = el('div', 'pending-bullet-line');
      mv.appendChild(el('span', null, 'Section: '));
      var gSel = document.createElement('select');
      GROUPS.forEach(function (g) {
        var o = document.createElement('option');
        o.value = g; o.textContent = g;
        if (g === r.group) o.selected = true;
        gSel.appendChild(o);
      });
      gSel.addEventListener('change', function () {
        var edits = loadEdits();
        var cid = r.id.slice(2);
        edits.added.forEach(function (a) { if (a.id === cid) a.group = gSel.value; });
        saveEdits(edits);
        editingId = null;
        refresh();
      });
      mv.appendChild(gSel);
      td.appendChild(mv);
    }

    // Bullet editor: current bullets with a delete each, plus an add row.
    var bl = el('div', 'pending-bullet-edit');
    (r.bullets || []).forEach(function (b) {
      var line = el('div', 'pending-bullet-line');
      line.appendChild(el('span', null, '\u2022 ' + b));
      var del = el('button', null, 'Delete bullet');
      del.type = 'button';
      del.addEventListener('click', function () {
        var edits = loadEdits();
        var arr = (edits.bullets[r.id] || []).filter(function (x) { return x !== b; });
        if (arr.length) edits.bullets[r.id] = arr; else delete edits.bullets[r.id];
        saveEdits(edits);
        refresh();
      });
      line.appendChild(del);
      var bFrag = oldFragment(b);
      if (bFrag) {
        var bStrip = el('button', null, armedStripId === r.id + '|b|' + b ? 'Tap again to remove' : 'Remove \u2018' + bFrag + '\u2019');
        bStrip.type = 'button';
        bStrip.addEventListener('click', function () {
          var key = r.id + '|b|' + b;
          if (armedStripId !== key) {
            armedStripId = key;
            bStrip.textContent = 'Tap again to remove';
            setTimeout(function () {
              if (armedStripId === key) { armedStripId = null; bStrip.textContent = 'Remove \u2018' + bFrag + '\u2019'; }
            }, 4000);
            return;
          }
          armedStripId = null;
          var edits = loadEdits();
          var arr = (edits.bullets[r.id] || []).map(function (x) {
            return x === b ? stripFragment(x) : x;
          }).filter(function (x) { return x; });
          if (arr.length) edits.bullets[r.id] = arr; else delete edits.bullets[r.id];
          saveEdits(edits);
          refresh();
        });
        line.appendChild(bStrip);
      }
      bl.appendChild(line);
    });
    var addLine = el('div', 'pending-bullet-line');
    var bIn = document.createElement('input');
    bIn.type = 'text';
    bIn.className = 'pending-bullet-input';
    bIn.placeholder = 'New bullet note\u2026';
    addLine.appendChild(bIn);
    var bAdd = el('button', null, 'Add bullet');
    bAdd.type = 'button';
    function addBullet() {
      var v = bIn.value.trim();
      if (!v) return;
      var edits = loadEdits();
      if (!Array.isArray(edits.bullets[r.id])) edits.bullets[r.id] = [];
      edits.bullets[r.id].push(v);
      saveEdits(edits);
      refresh();
    }
    bAdd.addEventListener('click', addBullet);
    bIn.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') addBullet(); });
    addLine.appendChild(bAdd);
    bl.appendChild(addLine);
    td.appendChild(bl);

    // Progress-note editor (progress rows only): edits or erases the
    // note itself in noteProgress:<file> — same style as the layer.
    if (r.noteRef) {
      var nb = el('div', 'pending-note-edit');
      nb.appendChild(el('div', 'pending-note-label', 'Progress note + date on this entry (saving updates the note itself):'));
      var nText = document.createElement('textarea');
      nText.className = 'pending-note-input';
      nText.rows = 3;
      nText.value = r.noteRef.t;
      nb.appendChild(nText);
      var nDate = document.createElement('input');
      nDate.type = 'date';
      nDate.className = 'pending-date-input';
      nDate.value = r.noteRef.d || '';
      nb.appendChild(nDate);
      var nSave = el('button', null, 'Save note');
      nSave.type = 'button';
      nSave.addEventListener('click', function () {
        var v = nText.value.trim();
        if (!v) return;
        if (rewriteNote(r.noteRef, v, nDate.value || r.noteRef.d)) { editingId = null; rebuildRows(); }
      });
      nb.appendChild(nSave);
      var nErase = el('button', null, armedEraseId === r.id ? 'Tap again to erase note' : 'Erase note');
      nErase.type = 'button';
      nErase.addEventListener('click', function () {
        if (armedEraseId !== r.id) {
          armedEraseId = r.id;
          nErase.textContent = 'Tap again to erase note';
          setTimeout(function () {
            if (armedEraseId === r.id) { armedEraseId = null; nErase.textContent = 'Erase note'; }
          }, 4000);
          return;
        }
        armedEraseId = null;
        if (eraseNoteEntry(r.noteRef)) { editingId = null; rebuildRows(); }
      });
      nb.appendChild(nErase);
      td.appendChild(nb);
    }

    // Old-format strips (progress rows): remove just the fragment
    // from the item's name (a real rename — progress migrates with
    // it) or from the shown note's text (the note itself is
    // rewritten, date kept). His logged history stays intact.
    if (r.noteRef) {
      var nameFrag = oldFragment(r.noteRef.item);
      if (nameFrag) {
        var nf = el('div', 'pending-note-edit');
        nf.appendChild(el('div', 'pending-note-label', 'Old-format text in this entry\u2019s name: \u2018' + nameFrag + '\u2019'));
        var nfBtn = el('button', null, armedStripId === r.id + '|name' ? 'Tap again to remove it' : 'Remove that text from the name');
        nfBtn.type = 'button';
        nfBtn.addEventListener('click', function () {
          if (armedStripId !== r.id + '|name') {
            armedStripId = r.id + '|name';
            nfBtn.textContent = 'Tap again to remove it';
            setTimeout(function () {
              if (armedStripId === r.id + '|name') { armedStripId = null; nfBtn.textContent = 'Remove that text from the name'; }
            }, 4000);
            return;
          }
          armedStripId = null;
          var newName = stripFragment(r.noteRef.item);
          if (!newName || newName === r.noteRef.item) return;
          renameProgressItem(r.noteRef, newName, function (ok) {
            if (ok) { editingId = null; rebuildRows(); }
          });
        });
        nf.appendChild(nfBtn);
        td.appendChild(nf);
      }
      var noteFrag = oldFragment(r.noteRef.t);
      if (noteFrag) {
        var tf = el('div', 'pending-note-edit');
        tf.appendChild(el('div', 'pending-note-label', 'Old-format text in this note: \u2018' + noteFrag + '\u2019'));
        var tfBtn = el('button', null, armedStripId === r.id + '|note' ? 'Tap again to remove it' : 'Remove that text from the note');
        tfBtn.type = 'button';
        tfBtn.addEventListener('click', function () {
          if (armedStripId !== r.id + '|note') {
            armedStripId = r.id + '|note';
            tfBtn.textContent = 'Tap again to remove it';
            setTimeout(function () {
              if (armedStripId === r.id + '|note') { armedStripId = null; tfBtn.textContent = 'Remove that text from the note'; }
            }, 4000);
            return;
          }
          armedStripId = null;
          var newText = stripFragment(r.noteRef.t);
          if (!newText || newText === r.noteRef.t) return;
          if (rewriteNote(r.noteRef, newText, r.noteRef.d)) { editingId = null; rebuildRows(); }
        });
        tf.appendChild(tfBtn);
        td.appendChild(tf);
      }
    }

    // Clear the weight · sets line (ladder rows with a current step;
    // Damoni, Nov 28, 2026): a front-page layer mark only —
    // pendingEdits.cleared, keyed row id + step text. His ladderSets
    // record, his dates, and his notes are NOT touched; the Workout
    // pages still show everything. Union-merged in sync like entry
    // removals, so the clear sticks and syncs; like a removal it is
    // one-way on this page. Keyed by step text, so when the step is
    // completed in the Workout portal and the row advances, the next
    // step's line shows normally.
    if (r.setsRef) {
      var cb = el('div', 'pending-note-edit');
      if (r.lineCleared) {
        cb.appendChild(el('div', 'pending-note-label', 'Weight \u00B7 sets line cleared on this page. Your logged sets, dates, and notes are unchanged.'));
      } else {
        cb.appendChild(el('div', 'pending-note-label', 'Weight \u00B7 sets line shown on this page:'));
        var cBtn = el('button', null, armedClearId === r.id ? 'Tap again to clear the line' : 'Clear weight \u00B7 sets line');
        cBtn.type = 'button';
        cBtn.addEventListener('click', function () {
          if (armedClearId !== r.id) {
            armedClearId = r.id;
            cBtn.textContent = 'Tap again to clear the line';
            setTimeout(function () {
              if (armedClearId === r.id) { armedClearId = null; cBtn.textContent = 'Clear weight \u00B7 sets line'; }
            }, 4000);
            return;
          }
          armedClearId = null;
          var ed = loadEdits();
          ed.cleared[r.id + '||' + r.step] = true;
          saveEdits(ed);
          editingId = null;
          refresh();
        });
        cb.appendChild(cBtn);
      }
      td.appendChild(cb);
    }

    // Sets editor (ladder rows with a current step): the value lives
    // in ladderSets:<file> — saving updates the record itself.
    if (r.setsRef) {
      var sb = el('div', 'pending-note-edit');
      sb.appendChild(el('div', 'pending-note-label', 'Sets logged for this step (saving updates the record itself):'));
      var sIn = document.createElement('input');
      sIn.type = 'text';
      sIn.className = 'pending-name-input';
      sIn.placeholder = 'Sets, e.g. 2.5';
      sIn.value = (r.setsRef.v === null || r.setsRef.v === undefined) ? '' : String(r.setsRef.v);
      sb.appendChild(sIn);
      var sSave = el('button', null, 'Save sets');
      sSave.type = 'button';
      sSave.addEventListener('click', function () {
        if (saveSets(r.setsRef, sIn.value.trim())) { editingId = null; rebuildRows(); }
      });
      sb.appendChild(sSave);
      var setsFrag = (r.setsRef.v === null || r.setsRef.v === undefined) ? null : oldFragment(r.setsRef.v);
      if (setsFrag) {
        var sfBtn = el('button', null, armedStripId === r.id + '|sets' ? 'Tap again to remove it' : 'Remove \u2018' + setsFrag + '\u2019 from the sets value');
        sfBtn.type = 'button';
        sfBtn.addEventListener('click', function () {
          if (armedStripId !== r.id + '|sets') {
            armedStripId = r.id + '|sets';
            sfBtn.textContent = 'Tap again to remove it';
            setTimeout(function () {
              if (armedStripId === r.id + '|sets') { armedStripId = null; sfBtn.textContent = 'Remove \u2018' + setsFrag + '\u2019 from the sets value'; }
            }, 4000);
            return;
          }
          armedStripId = null;
          if (saveSets(r.setsRef, stripFragment(r.setsRef.v))) { editingId = null; rebuildRows(); }
        });
        sb.appendChild(sfBtn);
      }
      if (r.setsRef.v !== null && r.setsRef.v !== undefined) {
        var sErase = el('button', null, armedSetsId === r.id ? 'Tap again to erase sets' : 'Erase sets');
        sErase.type = 'button';
        sErase.addEventListener('click', function () {
          if (armedSetsId !== r.id) {
            armedSetsId = r.id;
            sErase.textContent = 'Tap again to erase sets';
            setTimeout(function () {
              if (armedSetsId === r.id) { armedSetsId = null; sErase.textContent = 'Erase sets'; }
            }, 4000);
            return;
          }
          armedSetsId = null;
          if (saveSets(r.setsRef, '')) { editingId = null; rebuildRows(); }
        });
        sb.appendChild(sErase);
      }
      td.appendChild(sb);

      if (r.stepAdded) {
        // A step HE added: its name lives in ladderAdded:<file>.
        var tb = el('div', 'pending-note-edit');
        tb.appendChild(el('div', 'pending-note-label', 'Step name — your added step (saving renames it in the workout data):'));
        var tIn = document.createElement('input');
        tIn.type = 'text';
        tIn.className = 'pending-name-input';
        tIn.value = r.setsRef.step;
        tb.appendChild(tIn);
        var tSave = el('button', null, 'Save step name');
        tSave.type = 'button';
        tSave.addEventListener('click', function () {
          var nv = tIn.value.trim();
          if (!nv || nv === r.setsRef.step) return;
          if (renameAddedStep(r.setsRef, nv)) { editingId = null; rebuildRows(); }
        });
        tb.appendChild(tSave);
        td.appendChild(tb);
      } else {
        td.appendChild(el('p', 'pending-note-label', 'The step text comes from the workout list file and is not renamed here.'));
      }
    }

    tr.appendChild(td);
    return tr;
  }

  function render(rows) {
    box.textContent = '';
    if (!document.getElementById('pending-edit-style')) {
      var st = document.createElement('style');
      st.id = 'pending-edit-style';
      st.textContent =
        '.pending-bullets{text-align:left}' +
        '.pending-bullet-list{margin:2px 0 2px 18px;padding:0}' +
        '.pending-edit{text-align:left}' +
        '.pending-name-input{width:55%;padding:4px 6px;margin-right:6px}' +
        '.pending-bullet-input{width:55%;padding:4px 6px;margin-right:6px}' +
        '.pending-bullet-line{margin:4px 0}' +
        '.pending-edit button{margin-right:6px}' +
        '.pending-add{margin-top:10px}' +
        '.pending-add input{padding:4px 6px;margin-right:6px}' +
        '.pending-add select{padding:4px 6px;margin-right:6px}' +
        '.pending-drag{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;color:#64748b;width:1.4rem}' +
        '.pending-note-edit{margin-top:10px;border-top:1px solid #e2e8f0;padding-top:8px}' +
        '.pending-note-label{font-size:.9rem;color:#475569;margin-bottom:4px}' +
        '.pending-note-input{width:90%;padding:4px 6px;display:block;margin-bottom:6px}' +
        '.pending-date-input{padding:4px 6px;display:block;margin-bottom:6px}' +
        '.pending-note-edit button{margin-right:6px}' +
        '.pending-dragging{opacity:.4}' +
        '.pending-drop-before{box-shadow:inset 0 3px 0 #2563eb}' +
        '.pending-drop-after{box-shadow:inset 0 -3px 0 #2563eb}';
      document.head.appendChild(st);
    }
    var h = document.createElement('h2');
    h.className = 'check-cat';
    h.textContent = 'Pending workouts';
    box.appendChild(h);
    var note = document.createElement('p');
    note.className = 'check-note';
    note.textContent = rows.length
      ? 'The next step waiting on each exercise, plus any category with nothing logged yet. Finish a step at 5x5 in the Workout portal and it drops off here. Tap Edit on any entry to change its details \u2014 edits save here and in the workout data they come from. Drag the handle to reorder inside a section.'
      : 'Nothing pending \u2014 every ladder step is dated.';
    box.appendChild(note);
    GROUPS.forEach(function (gname) {
      var grows = rows.filter(function (r) { return r.group === gname; });
      if (!grows.length) return;
      var gh = document.createElement('h3');
      gh.className = 'pending-group';
      gh.textContent = gname;
      box.appendChild(gh);
      var table = document.createElement('table');
      table.className = 'check-table';
      var tbody = document.createElement('tbody');
      grows.forEach(function (r) {
        var tr = document.createElement('tr');
        tr.setAttribute('data-row-id', r.id);
        var handle = el('td', 'pending-drag', '\u2261');
        handle.title = 'Drag to reorder';
        handle.addEventListener('pointerdown', dragStart);
        handle.addEventListener('pointermove', dragMove);
        handle.addEventListener('pointerup', dragEnd);
        handle.addEventListener('pointercancel', dragEnd);
        tr.appendChild(handle);
        if (r.single) {
          var std = document.createElement('td');
          std.colSpan = 3;
          std.textContent = r.single;
          tr.appendChild(std);
        } else {
          var td = document.createElement('td');
          td.className = 'tname';
          td.textContent = r.label;
          tr.appendChild(td);
          var td2 = document.createElement('td');
          td2.textContent = r.lineCleared ? '\u2014' : r.step;
          tr.appendChild(td2);
          var td3 = document.createElement('td');
          td3.className = 'check-sub';
          td3.textContent = r.lineCleared ? '\u2014' : (r.sets || '\u2014');
          tr.appendChild(td3);
        }
        var ctl = document.createElement('td');
        var editBtn = el('button', null, 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', function () {
          editingId = (editingId === r.id) ? null : r.id;
          refresh();
        });
        ctl.appendChild(editBtn);
        tr.appendChild(ctl);
        tbody.appendChild(tr);
        if (r.bullets && r.bullets.length && editingId !== r.id) {
          tbody.appendChild(bulletRow(r, 5));
        }
        if (editingId === r.id) {
          tbody.appendChild(editRow(r, 5));
        }
      });
      table.appendChild(tbody);
      box.appendChild(table);
    });

    // Add an exercise to the list (front-page layer only).
    var addBox = el('div', 'pending-add');
    var aIn = document.createElement('input');
    aIn.type = 'text';
    aIn.placeholder = 'New exercise name\u2026';
    addBox.appendChild(aIn);
    var aSel = document.createElement('select');
    GROUPS.forEach(function (g) {
      var o = document.createElement('option');
      o.value = g;
      o.textContent = g;
      aSel.appendChild(o);
    });
    addBox.appendChild(aSel);
    var aBtn = el('button', null, 'Add exercise');
    aBtn.type = 'button';
    aBtn.addEventListener('click', function () {
      var v = aIn.value.trim();
      if (!v) return;
      var edits = loadEdits();
      edits.added.push({ id: 'c' + Date.now(), label: v, group: aSel.value });
      saveEdits(edits);
      refresh();
    });
    addBox.appendChild(aBtn);
    box.appendChild(addBox);

    var p = document.createElement('p');
    var a = document.createElement('a');
    a.href = CHECKLIST_URL;
    a.textContent = 'Open the Workout checklist \u2192';
    p.appendChild(a);
    box.appendChild(p);
  }

  window.addEventListener('storage', function (e) {
    if (e.key === EDITS_KEY) refresh();
  });

  function buildRows(loaded) {
    var rows = [];
    (loaded || []).forEach(function (item) {
      if (!item) return;
      var e = item.entry;
      if (item.notesEntry) {
        // A named list he has never added to is pending by definition.
        var stored = parseRaw('workoutNotes:' + e.file);
        if (!stored || !stored.length) {
          rows.push({ id: 'N|' + e.file, label: shortTitle(e), baseLabel: shortTitle(e), step: 'Nothing logged yet', sets: '', group: groupOf(e) });
        }
        // Items with progress entries show their latest one here, in
        // the note page's own format (Damoni, Nov 26, 2026): the item
        // name, then " · date — text", one line, latest entry only.
        // noteRef points at the exact stored entry shown, so the row's
        // editor can update or erase the note itself.
        latestProgress(e.file).forEach(function (lp) {
          rows.push({
            id: 'P|' + e.file + '|' + lp.text,
            label: lp.text, baseLabel: lp.text,
            step: lp.text, sets: fmtDate(lp.d) + ' \u2014 ' + lp.t, group: groupOf(e),
            single: lp.text + ' \u00B7 ' + fmtDate(lp.d) + ' \u2014 ' + lp.t,
            restPart: ' \u00B7 ' + fmtDate(lp.d) + ' \u2014 ' + lp.t,
            noteRef: { file: e.file, item: lp.text, d: lp.d, t: lp.t }
          });
        });
        return;
      }
      if (!item.data || !Array.isArray(item.data.groups)) return;
      item.data.groups.forEach(function (g) {
        var label = g.name || shortTitle(e);
        var st = shortTitle(e);
        if (st && label.indexOf(st) < 0 && g.name) label = st + ' \u2014 ' + g.name;
        var added = parse('ladderAdded:' + e.file, {});
        var total = (g.steps || []).length + (added[g.name] || []).length;
        if (!total) {
          // Named group with no steps at all: pending, never ages out.
          rows.push({ id: 'L|' + e.file + '|' + g.name, label: label, baseLabel: label, step: 'Nothing logged yet', sets: '', group: groupFor(e, g.name) });
          return;
        }
        var step = nextStep(e, g);
        if (!step) return;
        var sRec = setsRecord(e, g, step);
        var addedList = (parse('ladderAdded:' + e.file, {})[g.name]) || [];
        rows.push({
          id: 'L|' + e.file + '|' + g.name, label: label, baseLabel: label, step: step,
          sets: setsNote(e, g, step), group: groupFor(e, g.name),
          setsRef: { file: e.file, group: g.name, step: step, v: sRec ? sRec.v : null, d: sRec ? sRec.d : null },
          stepAdded: addedList.indexOf(step) >= 0
        });
      });
    });
    return rows;
  }

  fetch('index.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (idx) {
      var entries = (idx.exams || idx || []).filter(function (e) { return e && (e.ladder || e.notes) && !/reference-weight\.json$/.test(e.file || ''); });
      var jobs = entries.map(function (e) {
        if (!e.ladder) return Promise.resolve({ entry: e, data: null, notesEntry: true });
        return fetch(e.file, { cache: 'no-store' })
          .then(function (r) { return r.json(); })
          .then(function (data) { return { entry: e, data: data }; })
          .catch(function () { return null; });
      });
      return Promise.all(jobs);
    })
    .then(function (loaded) {
      loadedData = loaded || [];
      baseRows = buildRows(loadedData);
      refresh();
    })
    .catch(function () { baseRows = []; render(applyEdits([])); });
})();
