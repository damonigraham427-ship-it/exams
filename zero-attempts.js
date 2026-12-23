// 0 Attempts (main exams site, Page 13): every exam in the quiz bank
// that has never been attempted (no entry in the shared "exam-takes"
// localStorage counters). Titles are read from this site's own quiz
// bank. Each exam name links to its quiz; Back returns to Page 13.
(function () {
  'use strict';
  var TAKES_KEY = 'exam-takes';
  var titleCache = null;
  var titlePromise = null;

  function readTakes() {
    try { return JSON.parse(localStorage.getItem(TAKES_KEY) || '{}') || {}; }
    catch (err) { return {}; }
  }

  function fetchTitles() {
    if (titleCache) return Promise.resolve(titleCache);
    if (titlePromise) return titlePromise;
    titlePromise = fetch('discord-chapter-quiz.html', { credentials: 'same-origin' })
      .then(function (res) { if (!res.ok) throw new Error('Quiz bank fetch failed: ' + res.status); return res.text(); })
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var bank = doc.getElementById('question-bank');
        if (!bank) throw new Error('Quiz bank script not found');
        var data = JSON.parse(bank.textContent);
        var titles = {};
        (Array.isArray(data) ? data : []).forEach(function (entry, i) {
          if (entry && entry.title) titles[String(i)] = entry.title;
        });
        titleCache = titles;
        return titles;
      })
      .catch(function (err) { titleCache = {}; return titleCache; });
    return titlePromise;
  }

  function renderZeroAttempts() {
    var list = document.getElementById('zero-attempts-list');
    var status = document.getElementById('zero-attempts-status');
    if (!list) return;
    var takes = readTakes();
    fetchTitles().then(function (titles) {
      var rows = Object.keys(titles).filter(function (chapter) {
        return !(parseInt(takes[chapter], 10) > 0);
      }).map(function (chapter) {
        return { chapter: chapter, title: titles[chapter] };
      });
      rows.sort(function (a, b) { return a.title.localeCompare(b.title); });
      list.innerHTML = '';
      if (!rows.length) {
        if (status) status.textContent = 'Every exam has been attempted.';
        return;
      }
      rows.forEach(function (row) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = 'discord-chapter-quiz.html?chapter=' + row.chapter + '&view=quiz&v=tier-notes&back=13';
        a.textContent = row.title;
        li.appendChild(a);
        list.appendChild(li);
      });
      if (status) status.textContent = rows.length + ' exam' + (rows.length === 1 ? '' : 's') + ' never attempted.';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderZeroAttempts();
    window.addEventListener('pageshow', renderZeroAttempts);
    document.addEventListener('click', function (event) {
      var tab = event.target && event.target.closest ? event.target.closest('[data-pamphlet-page="13"]') : null;
      if (tab) renderZeroAttempts();
    });
  });

  window.ZeroAttempts = { renderZeroAttempts: renderZeroAttempts };
})();
