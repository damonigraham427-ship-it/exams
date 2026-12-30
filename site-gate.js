// Site gate for exams.html: the page opens showing only the two
// site portal buttons — "Portfolio Site — Pages 1, 2, 3" (the
// exams-2 site) and "Exam Site — Pages 4 and on" (the exams site).
// The other site's button is a link to that site; this site's own
// button (marked with id "site-gate-self") reveals this site's
// content in place, and the gate then hides completely — the two
// buttons do not stay at the top of the page. The reveal is
// remembered only for this tab session (sessionStorage), so a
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
  var remembered = false;
  try {
    remembered = sessionStorage.getItem(KEY) === self;
  } catch (e) {}
  if (remembered) {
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
