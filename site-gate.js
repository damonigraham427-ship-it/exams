// Site gate for exams.html: the page opens showing only the four
// site portal buttons — "Portfolio Site" (the exams-2 site),
// "Exam Site" (the exams site), "Holding Site" (the holding-site
// site) and "Workout Environment" (the workout-environment site).
// The other sites' buttons are links to those sites; this site's own
// button (marked with id "site-gate-self") reveals this site's
// content in place, and the gate then hides completely — the two
// buttons do not stay at the top of the page. The reveal is
// The Main portal link points here with ?choose=1, which clears
// the remembered entry and shows the gate again. Otherwise the
// reveal is remembered only for this tab session (sessionStorage), so a
// fresh visit shows the gate first, while a page load in a session
// that already entered this site shows the content directly with
// no gate at all. Which site is "this site" comes from the
// data-self attribute on this script's tag ("portfolio" or "exam").
(function () {
  var gate = document.getElementById('site-gate');
  var content = document.getElementById('site-content');
  if (!gate || !content) return;
  var script = document.currentScript;
  var self = script ? script.getAttribute('data-self') : null;
  var KEY = 'site-gate-open';
  function open() {
    content.hidden = false;
    gate.hidden = true;
  }
  // Arriving with ?choose=1 (the Main portal link) always lands on
  // the choice screen: forget any remembered entry for this session
  // and show the gate like a fresh visit.
  var choose = false;
  try {
    choose = new URLSearchParams(location.search).get('choose') === '1';
  } catch (e) {}
  if (choose) {
    try { sessionStorage.removeItem(KEY); } catch (e) {}
  }
  // Arriving with ?enter=1 (a gate button on another site's choice
  // screen) means the choice was already made there: reveal this
  // site's content at once and remember the entry for the session,
  // exactly as if this site's own gate button had been clicked.
  // ?choose=1 still wins and shows the gate.
  var enter = false;
  try {
    enter = new URLSearchParams(location.search).get('enter') === '1';
  } catch (e) {}
  var remembered = false;
  if (!choose) {
    try {
      remembered = sessionStorage.getItem(KEY) === self;
    } catch (e) {}
  }
  if (!choose && enter) {
    open();
    try { sessionStorage.setItem(KEY, self || ''); } catch (e) {}
  } else if (remembered) {
    open();
  } else {
    gate.hidden = false;
  }
  var btn = document.getElementById('site-gate-self');
  if (btn) {
    btn.addEventListener('click', function () {
      open();
      try { sessionStorage.setItem(KEY, self || ''); } catch (e) {}
    });
  }
})();
