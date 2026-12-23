// Leaderboard (main exams site, Page 14): EVERY test taken across all
// categories, no top-50 cut, sorted by times taken. Titles are read
// from this site's own quiz bank. Each exam name is a retake link;
// Back returns to Page 14.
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

  function renderLeaderboard() {
    var list = document.getElementById('leaderboard-list');
    var status = document.getElementById('leaderboard-status');
    if (!list) return;
    var takes = readTakes();
    fetchTitles().then(function (titles) {
      var rows = Object.keys(takes).filter(function (chapter) {
        return parseInt(takes[chapter], 10) > 0 && titles[chapter];
      }).map(function (chapter) {
        return { chapter: chapter, title: titles[chapter], count: parseInt(takes[chapter], 10) };
      });
      rows.sort(function (a, b) {
        if (b.count !== a.count) return b.count - a.count;
        return a.title.localeCompare(b.title);
      });
      list.innerHTML = '';
      if (!rows.length) {
        if (status) status.textContent = 'No tests taken yet.';
        return;
      }
      rows.forEach(function (row) {
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = 'discord-chapter-quiz.html?chapter=' + row.chapter + '&view=quiz&v=tier-notes&back=14';
        a.textContent = row.title;
        var count = document.createElement('span');
        count.textContent = ' \u2014 Taken ' + row.count + (row.count === 1 ? ' time' : ' times');
        li.appendChild(a);
        li.appendChild(count);
        list.appendChild(li);
      });
      if (status) status.textContent = rows.length + ' test' + (rows.length === 1 ? '' : 's') + ' taken.';
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    renderLeaderboard();
    window.addEventListener('pageshow', renderLeaderboard);
    document.addEventListener('click', function (event) {
      var tab = event.target && event.target.closest ? event.target.closest('[data-pamphlet-page="14"]') : null;
      if (tab) renderLeaderboard();
    });
  });

  window.MainLeaderboard = { renderLeaderboard: renderLeaderboard };
})();
