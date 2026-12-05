// Two-page portal layout with self-shuffle controls (Damoni, Nov 30,
// 2026, master front page): the portal doors split into Page 1 (priority)
// and Page 2 (extra). An arrow at the bottom of page 1 opens page 2; page
// 2 is labeled "Page 2" and has a back arrow. Every door carries a small
// move button that sends it to the other page instantly. His arrangement
// lives in localStorage 'portalPages' = {doorLabel: {p: 1|2, ts}} and
// syncs through the master sync.js EXACT_KEY of the same name, so it
// persists and follows him across devices — rearranging never needs a
// publish. Default for every door is page 1: at first build every door
// sits on page 1 exactly where it was, and page 2 starts empty. He moves
// doors himself; nothing here pre-assigns any door to page 2.
// Called by exams.js at the end of renderCategories() via
// window.portalPagesApply(); idempotent — safe to call again.
(function () {
  var KEY = 'portalPages';

  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || '{}');
      return (s && typeof s === 'object' && !Array.isArray(s)) ? s : {};
    } catch (e) { return {}; }
  }
  function save(st) {
    try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* storage unavailable */ }
  }
  // New extra portals start on page 2 by code default (Damoni's
  // layout rule, confirmed Dec 4, 2026: priority portals on page 1,
  // extra portals on page 2). His saved arrangement always wins —
  // the default applies only until he moves the door himself.
  var DEFAULT_P2 = { 'Rates': true, 'Signal': true, 'Verbal Fluency': true, 'Business of Beyoncé': true, 'NREMT #2 — Scene Size-up and Safety': true, 'NREMT #2 — Airway, Respiration & Ventilation': true, 'NREMT #2 — Secondary Assessment': true, 'NREMT #2 — Cardiology & Resuscitation': true, 'NREMT #2 — Primary Assessment': true, 'NREMT #2': true };
  function pageOf(st, id) {
    var r = st[id];
    if (r && (r.p === 2 || r.p === 1)) return r.p;
    return DEFAULT_P2[id] ? 2 : 1;
  }

  var cur = 1; // which page is on screen — navigation only, never saved
  var canon = {}; // door id -> first-seen (render) order, so a door moved
  var canonN = 0; // back returns to its own slot, not the end of the page

  var style = document.createElement('style');
  style.textContent =
    '.pp-door{position:relative}' +
    '.pp-move{position:absolute;top:.55rem;right:.55rem;z-index:2;padding:.15rem .55rem;border-radius:999px;border:1.5px solid #111827;background:#fff;color:#0f172a;font-size:.8rem;font-weight:700;cursor:pointer}' +
    '.pp-move:hover{background:#f1f5f9}' +
    '.pp-nav{text-align:right;margin:.25rem 0 0}' +
    '.pp-arrow{padding:.45rem .9rem;border-radius:8px;border:2px solid #111827;background:#fff;color:#0f172a;font-weight:700;font-size:1rem;cursor:pointer}' +
    '.pp-arrow:hover{background:#f8fafc}' +
    '.pp-head{display:flex;align-items:center;gap:1rem;margin:.25rem 0}' +
    '.pp-title{font-size:1.3rem;margin:0}' +
    '.pp-empty{color:#475569;margin:.5rem 0}';
  document.head.appendChild(style);

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function apply() {
    var host = document.getElementById('level-categories');
    if (!host) return;
    var st = load();

    // Build the page furniture once.
    var page1 = document.getElementById('pp-page1');
    if (!page1) {
      page1 = el('div'); page1.id = 'pp-page1';
      var nav1 = el('p', 'pp-nav');
      var to2 = el('button', 'pp-arrow', 'Page 2 \u2192');
      to2.type = 'button'; to2.id = 'pp-to2';
      to2.addEventListener('click', function () { cur = 2; apply(); });
      nav1.appendChild(to2); nav1.id = 'pp-nav1';
      var head2 = el('div', 'pp-head'); head2.id = 'pp-head2';
      var to1 = el('button', 'pp-arrow', '\u2190 Page 1');
      to1.type = 'button'; to1.id = 'pp-to1';
      to1.addEventListener('click', function () { cur = 1; apply(); });
      head2.appendChild(to1);
      head2.appendChild(el('h2', 'pp-title', 'Page 2'));
      var page2 = el('div'); page2.id = 'pp-page2';
      var empty2 = el('p', 'pp-empty', 'No portals on page 2 yet.'); empty2.id = 'pp-empty2';
      page2.appendChild(empty2);
      host.appendChild(page1); host.appendChild(nav1);
      host.appendChild(head2); host.appendChild(page2);
    }
    var nav1Box = document.getElementById('pp-nav1');
    var head2Box = document.getElementById('pp-head2');
    var page2Box = document.getElementById('pp-page2');
    var empty2Box = document.getElementById('pp-empty2');

    // Wrap every door card once and give it its move button.
    var cards = host.querySelectorAll('.nav-card');
    var doors = [];
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var id = card.dataset.door || (card.childNodes[0] ? card.childNodes[0].textContent : '');
      if (!id) continue;
      var wrap = card.parentNode;
      if (!wrap || !wrap.classList || !wrap.classList.contains('pp-door')) {
        wrap = el('div', 'pp-door');
        card.parentNode.insertBefore(wrap, card);
        wrap.appendChild(card);
        var mv = el('button', 'pp-move');
        mv.type = 'button';
        mv.addEventListener('click', function (doorId) {
          return function (ev) {
            ev.stopPropagation(); ev.preventDefault();
            var s2 = load();
            var target = pageOf(s2, doorId) === 2 ? 1 : 2;
            s2[doorId] = { p: target, ts: Date.now() };
            save(s2);
            apply();
          };
        }(id));
        wrap.appendChild(mv);
        wrap._moveBtn = mv;
      }
      doors.push({ id: id, wrap: wrap, btn: wrap._moveBtn });
    }
    doors.forEach(function (d) { if (!(d.id in canon)) canon[d.id] = canonN++; });
    doors.sort(function (a, b) { return canon[a.id] - canon[b.id]; });

    // Place each door on its page, keeping the rendered order per page.
    var n2 = 0;
    doors.forEach(function (d) {
      var p = pageOf(st, d.id);
      if (p === 2) { page2Box.appendChild(d.wrap); n2++; }
      else page1.appendChild(d.wrap);
      if (d.btn) {
        d.btn.textContent = p === 2 ? '\u2192 1' : '\u2192 2';
        d.btn.title = p === 2 ? 'Move to page 1' : 'Move to page 2';
      }
    });
    if (empty2Box) empty2Box.hidden = n2 > 0;

    // Show the current page only.
    page1.hidden = cur !== 1;
    nav1Box.hidden = cur !== 1;
    head2Box.hidden = cur !== 2;
    page2Box.hidden = cur !== 2;
  }

  window.portalPagesApply = apply;
})();
