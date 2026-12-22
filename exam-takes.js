// exam-takes.js
// "Taken: N" counter for exams.html Pages 8, 10 and 12 (Test Block).
// Storage: localStorage key "exam-takes": an object mapping chapter index -> count.
// Counting: discord-chapter-quiz.html increments the count once per quiz-view
// load (view=quiz only). Review views (Incorrect / Correct / Tier 1) do not count.
// Display: exams.html inserts "Taken: N" after each Start-quiz link on
// Pages 8, 10 and 12 (Test Block), using that link's own chapter index. 0 when never taken.
(function () {
  var KEY = "exam-takes";
  function readTakes() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY) || "{}");
      return data && typeof data === "object" ? data : {};
    } catch (e) {
      return {};
    }
  }
  function countFor(chapter) {
    var n = Number(readTakes()[String(chapter)]);
    return isFinite(n) && n > 0 ? Math.floor(n) : 0;
  }
  // --- Count a take (quiz engine only) ---
  try {
    var params = new URLSearchParams(window.location.search);
    var chapter = params.get("chapter");
    if (chapter !== null && chapter !== "" && params.get("view") === "quiz") {
      var takes = readTakes();
      takes[String(chapter)] = (Number(takes[String(chapter)]) || 0) + 1;
      localStorage.setItem(KEY, JSON.stringify(takes));
    }
  } catch (e) {}
  // --- Show the counters (exams index only) ---
  function renderTaken() {
    var pages = [];
    ["pamphlet-page-8", "pamphlet-page-10", "pamphlet-page-12"].forEach(function (id) {
      var page = document.getElementById(id);
      if (page) pages.push(page);
    });
    if (!pages.length) return;
    pages.forEach(function (page) {
      var links = page.querySelectorAll('a[href*="discord-chapter-quiz.html"]');
      links.forEach(function (link) {
        var href = link.getAttribute("href") || "";
        if (href.indexOf("view=quiz") === -1) return;
        var match = href.match(/chapter=(\d+)/);
        if (!match) return;
        var label = "Taken: " + countFor(match[1]);
        var next = link.nextElementSibling;
        if (next && next.classList && next.classList.contains("exam-taken-count")) {
          if (next.textContent !== label) next.textContent = label;
          return;
        }
        var span = document.createElement("span");
        span.className = "exam-taken-count";
        span.setAttribute("data-chapter", match[1]);
        span.textContent = label;
        span.style.marginLeft = "0.5rem";
        span.style.fontSize = "0.85rem";
        span.style.color = "#465770";
        span.style.whiteSpace = "nowrap";
        link.insertAdjacentElement("afterend", span);
      });
    });
  }
  function scheduleRender() {
    if (scheduleRender.pending) return;
    scheduleRender.pending = true;
    setTimeout(function () {
      scheduleRender.pending = false;
      renderTaken();
    }, 0);
  }
  renderTaken();
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderTaken);
  }
  window.addEventListener("pageshow", renderTaken);
  window.addEventListener("focus", renderTaken);
  if (window.MutationObserver) {
    ["pamphlet-page-8", "pamphlet-page-10", "pamphlet-page-12"].forEach(function (id) {
      var page = document.getElementById(id);
      if (page) new MutationObserver(scheduleRender).observe(page, { childList: true, subtree: true });
    });
  }
})();
