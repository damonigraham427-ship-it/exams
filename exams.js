  const PALETTE = ['#2563eb', '#b91c1c', '#047857', '#b45309', '#6d28d9', '#0e7490'];
let allExams = [];
let cards = [];
let view = 'categories';
let selCategory = null;
let selChapter = null;

function chapterLabel(ch) {
  return /^\d+$/.test(ch) ? 'Chapter ' + ch : ch;
}

function setView() {
  const clBox = document.getElementById('checklist-box');
  if (clBox) clBox.hidden = view !== 'categories';
  const pdBox = document.getElementById('pending-box');
  if (pdBox) pdBox.hidden = view !== 'categories';
  const wbBox = document.getElementById('workout-book-box');
  if (wbBox) wbBox.hidden = view !== 'categories';
  const ptBox = document.getElementById('portal-box');
  if (ptBox) ptBox.hidden = view !== 'categories';
  const invBox = document.getElementById('inventory-box');
  if (invBox) invBox.hidden = view !== 'categories';
  document.getElementById('level-categories').hidden = view !== 'categories';
  document.getElementById('level-chapters').hidden = view !== 'chapters';
  document.getElementById('level-exams').hidden = view !== 'exams';
  const back = document.getElementById('back-btn');
  const crumb = document.getElementById('crumb');
  if (view === 'categories') {
    back.hidden = true;
    crumb.textContent = 'Exams';
  } else if (view === 'chapters') {
    back.hidden = false;
    back.textContent = '\u2190 Exams';
    crumb.textContent = 'Exams / ' + selCategory;
  } else if (selChapter === 'Other') {
    back.hidden = false;
    back.textContent = '\u2190 Exams';
    crumb.textContent = 'Exams / ' + selCategory;
  } else {
    back.hidden = false;
    back.textContent = '\u2190 ' + selCategory;
    crumb.textContent = 'Exams / ' + selCategory + ' / ' + chapterLabel(selChapter);
  }
  renderCatLinks();
}

function renderCatLinks() {
  const el = document.getElementById('cat-links');
  if (!el) return;
  if (view === 'categories' || !selCategory) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = '';
  const mk = (href, text) => { const a = document.createElement('a'); a.href = href; a.textContent = text; return a; };
  el.appendChild(mk('notepad.html?category=' + encodeURIComponent(selCategory), selCategory + ' Notepad'));
  el.appendChild(document.createTextNode(' \u00B7 '));
  el.appendChild(mk('quality.html?category=' + encodeURIComponent(selCategory), selCategory + ' Quality review'));
}

function navCard(label, sub, color, onclick) {
  const b = document.createElement('button');
  b.className = 'nav-card';
  b.dataset.door = label;
  b.style.borderTopColor = color;
  b.textContent = label;
  const s = document.createElement('small');
  s.textContent = sub;
  b.appendChild(s);
  b.addEventListener('click', onclick);
  return b;
}

function renderCategories() {
  const wrap = document.getElementById('level-categories');
  wrap.innerHTML = '';
  const cats = [];
  allExams.forEach(e => {
    const c = e.category || 'General';
    if (!cats.includes(c)) cats.push(c);
  });
  // Front-page order is fixed by Damoni (Nov 22, 2026): NREMT, Vocabulary.
  // Unknown subjects follow in list order.
  // 60 Minutes and Fraction Bases moved under the Math portal
  // (Damoni, Nov 26, 2026) — no top-level doors for them anymore.
  const ORDER = ['NREMT', 'Vocabulary', 'Signal'];
  cats.sort((x, y) => {
    const ix = ORDER.indexOf(x), iy = ORDER.indexOf(y);
    return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy);
  });
  cats.forEach((c, i) => {
    if (c === '60 Minutes' || c === 'Fraction Bases') {
      // Under the Math portal now (Damoni, Nov 26, 2026): no top-level
      // door here. Their entries stay in this index so the portals
      // keep counting them here; the way in is the Math door.
      return;
    }
    if (c === 'Signal') {
      // Signal spawned to its own site (Damoni's order, Nov 24, 2026),
      // same pattern as the 60 Minutes card: this card is the way into it.
      // One exam per Signal Networking Theory study tab lives there.
      wrap.appendChild(navCard(c, 'its own site \u00B7 the document list \u00B7 16 documents', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/signal/';
      }));
      return;
    }
    if (c === 'Workout Elements') {
      // Workout portal DELETED (Damoni, Nov 30, 2026): no door here. Its
      // entries stay in this index because the front page's Workout Progress
      // section reads them (with the synced ladder/notes
      // records) — the portal is gone, his workout data is not.
      return;
    }
  if (c === 'NREMT') { return; } // NREMT portal merged into Pocket Prep Page 2 (Dec 7, 2026): no door here. if (c === '') { return; } //  portal
    if (c === 'Anatomy') {
      // Anatomy spawned to its own site (Damoni, Nov 30, 2026): topic
      // pies by body system plus a basics pie. Its entries stay in this
      // index so the portals keep counting them here. He places this
      // door on page 1 or page 2 himself with the shuffle controls.
      wrap.appendChild(navCard(c, 'its own site \u00B7 28 chapter pies', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/anatomy/';
      }));
      return;
    }
    if (c === 'Rates') {
      // Rates portal (Damoni, Dec 3, 2026): rate = count / time —
      // words per minute/second, instance rates in video, the rate
      // triangle, timed recall trials, applied rates. Its own site.
      wrap.appendChild(navCard(c, 'its own site \u00B7 rates + timed trials', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/rates/';
      }));
      return;
    }
    if (c === 'Verbal Fluency') {
      // Verbal Fluency portal (Damoni, Dec 3, 2026): timed word
      // production trials (COWAT letter fluency + category fluency),
      // recreated from the Wikipedia article. Its own site; the entry
      // stays in this index so the portals keep counting it here.
      wrap.appendChild(navCard(c, 'its own site \u00B7 timed trials', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/verbal-fluency/';
      }));
      return;
    }
    if (c === 'fire exam #2') {
      // fire exam #2 portal (Damoni, Dec 4, 2026): separate from
      // Firefighter and from the Pocket Prep "NREMT #2" portal.
      // Empty scroll book — content comes later.
      wrap.appendChild(navCard(c, 'its own site \u00B7 empty \u00B7 content coming', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/fire-exam-2/';
      }));
      return;
    }
    if (c === 'Soldier of the month board') {
      // Soldier of the month board portal (Damoni, Dec 4, 2026):
      // empty scroll book — content comes later.
      wrap.appendChild(navCard(c, 'its own site \u00B7 empty \u00B7 content coming', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/soldier-of-the-month-board/';
      }));
      return;
    }
    if (c === 'Fire Department Regulation') {
      // Fire Department Regulation portal (Damoni, Dec 4, 2026):
      // empty scroll book — content comes later.
      wrap.appendChild(navCard(c, 'its own site \u00B7 empty \u00B7 content coming', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/fire-department-regulation/';
      }));
      return;
    }
    if (c === 'Fire Department History') {
      // Fire Department History portal (Damoni, Dec 4, 2026):
      // empty scroll book — content comes later.
      wrap.appendChild(navCard(c, 'its own site \u00B7 empty \u00B7 content coming', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/fire-department-history/';
      }));
      return;
    }
    if (c === 'NREMT #2') { wrap.appendChild(navCard('Pocket Prep', 'its own site \u00B7 six subject portals', PALETTE[i % PALETTE.length], () => { location.href = 'https://damonigraham427-ship-it.github.io/nremt2/'; })); return; } 
    if (c === 'Business of Beyonc\u00E9') {
      // Business of Beyoncé portal (Damoni, Dec 4, 2026): USC
      // Marshall's MBA course — research portal page, page 2 by
      // default.
      wrap.appendChild(navCard(c, 'USC Marshall MBA course \u00B7 research portal', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/business-of-beyonce/';
      }));
      return;
    }
    if (c === 'paper sizes/ white board size') {
      // paper sizes/ white board size portal (Dec 5, 2026): US + ISO
      // paper sizes and common whiteboard sizes - reference portal
      // page, page 2 by default.
      wrap.appendChild(navCard(c, 'its own site - US + ISO paper sizes - whiteboard sizes', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/paper-sizes/';
      }));
      return;
    }
    if (c === 'Language Arts') {
      // Language Arts portal (Damoni, Nov 24, 2026 structure; built
      // Dec 1, 2026): the Vocabulary sets meshed with the GRE exams
      // (GRE Power Vocab + GRE Vocab Capacity) in one vocabulary space.
      // The Vocabulary door leaves the top level; this is the way in.
      wrap.appendChild(navCard(c, 'its own site \u00B7 vocabulary + GRE', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/language-arts/';
      }));
      return;
    }
    if (c === 'AP Chemistry') {
      // AP Chemistry spawned to its own site (Nov 25, 2026); this card is
      // the way into it. Its entries stay in this index so the portals
      // keep counting them here.
      wrap.appendChild(navCard(c, 'its own site \u00B7 17 exams', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/ap-chemistry/';
      }));
      return;
    }
    if (c === 'AP Government') {
      // AP Government spawned to its own site (Nov 25, 2026); same pattern.
      wrap.appendChild(navCard(c, 'its own site \u00B7 16 exams', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/ap-government/';
      }));
      return;
    }
    if (c === 'AP U.S. History') {
      // AP U.S. History spawned to its own site (Nov 25, 2026); same pattern.
      wrap.appendChild(navCard(c, 'its own site \u00B7 13 exams', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/ap-us-history/';
      }));
      return;
    }
    if (c === 'Pharmacology') {
      // Pharmacology spawned to its own site (Nov 25, 2026); this card is
      // the way into it. Its entries stay in this index so the portals
      // keep counting them here.
      wrap.appendChild(navCard(c, 'its own site \u00B7 51 exams', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/pharmacology/';
      }));
      return;
    }
    if (c === 'Firefighter') {
      // Firefighter spawned to its own site (Nov 27, 2026); this card is
      // the way into it. Its entries stay in this index so the portals
      // keep counting them here.
      wrap.appendChild(navCard(c, 'its own site \u00B7 exam pies', PALETTE[i % PALETTE.length], () => {
        location.href = 'https://damonigraham427-ship-it.github.io/firefighter/';
      }));
      return;
    }
    const inCat = allExams.filter(e => (e.category || 'General') === c);
    const chs = new Set(inCat.map(e => e.chapter === undefined ? 'Other' : String(e.chapter)));
    const n = chs.size;
    if (n === 1 && chs.has('Other')) {
      wrap.appendChild(navCard(c, inCat.length + (inCat.length === 1 ? ' exam' : ' exams'), PALETTE[i % PALETTE.length], () => {
        selCategory = c;
        selChapter = 'Other';
        cards.forEach(card => {
          card.style.display = (card.dataset.category === selCategory && card.dataset.chapter === selChapter) ? '' : 'none';
        });
        view = 'exams';
        setView();
      }));
    } else {
      wrap.appendChild(navCard(c, n + (n === 1 ? ' chapter' : ' chapters'), PALETTE[i % PALETTE.length], () => {
        selCategory = c;
        renderChapters();
        view = 'chapters';
        setView();
      }));
    }
  });
  // Cooking portal door (Damoni, Nov 24, 2026): a video portal on its own
  // site — not an exam category, so it is appended here
  // rather than driven by the index.
  wrap.appendChild(navCard('Cooking', 'its own site \u00B7 video portal \u00B7 cooking + vegetarian', '#ea580c', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/cooking/';
  }));
  // Houses portal door (Damoni, Nov 24, 2026): house sheets + 3D models on
  // their own site \u2014 appended beside Cooking, not an exam category.
  wrap.appendChild(navCard('Houses', 'its own site \u00B7 house sheets + 3D models \u00B7 sq ft verified', '#0f766e', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/houses/';
  }));
  // Computer Science portal door (Damoni, Nov 24, 2026): a parent portal —
  // CCNA Routing and Switching nests under it, so there is no flat CCNA
  // door here; the CCNA exams live on the CCNA sub-portal's own site.
  wrap.appendChild(navCard('Computer Science', 'its own site \u00B7 sub-portals \u00B7 CCNA Routing and Switching', '#2563eb', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/computer-science/';
  }));
  wrap.appendChild(navCard('Physics', '', '#0f766e', () => {
    location.href = 'physics.html';
  }));
  wrap.appendChild(navCard('English Literature', '2 practice tests · strategy drills · essay chapters', '#6d28d9', () => {
    location.href = 'english-literature.html';
  }));
  // PhD portal door (Damoni, Nov 24, 2026): the BBA to TSU PhD pathway
  // brief on its own site — appended beside Computer Science, not an
  // exam category.
  wrap.appendChild(navCard('PhD', 'its own site \u00B7 pathway \u00B7 BBA \u2192 master\u2019s \u2192 TSU PhD', '#7c3aed', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/phd/';
  }));
  // Texas Real Estate portal door (Damoni, Nov 24, 2026): the Today to
  // Sponsor step plan on its own site — appended beside PhD, not an
  // exam category.
  wrap.appendChild(navCard('Texas Real Estate', 'its own site \u00B7 step plan \u00B7 license \u2192 sponsor', '#b45309', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/realestate/';
  }));
  // ASU Film portal door (Damoni, Nov 24, 2026): ASU's film-development
  // majors and their curriculums on their own site — appended beside
  // Texas Real Estate, not an exam category.
  wrap.appendChild(navCard('ASU Film', 'its own site \u00B7 ASU majors \u00B7 curriculums', '#8c1d40', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/asu-film/';
  }));
  // Stern portal door (Damoni, Nov 24, 2026): NYU Stern B.S. in Business
  // curriculum portal + exam hub on its own site — appended beside
  // ASU Film, not an exam category.
  wrap.appendChild(navCard('Stern — B.S. in Business', 'its own site \u00B7 NYU Stern \u00B7 curriculum + exams', '#57068c', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/stern/';
  }));
  // Sports portal door (Damoni, Nov 25, 2026): a parent portal — the
  // sports (Basketball, Football, Tennis) nest under it as sub-portals,
  // the Computer Science pattern. No standalone Basketball door.
  wrap.appendChild(navCard('Sports', 'its own site \u00B7 basketball \u00B7 football \u00B7 tennis', '#15803d', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/sports/';
  }));
  // Automobile portal door (Damoni, Nov 25, 2026): shell only for now —
  // content sections land once Damoni names them.
  wrap.appendChild(navCard('Automobile', 'its own site \u00B7 new portal', '#475569', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/automobile/';
  }));
  // Fashion portal door (Damoni, Nov 26, 2026): shell only for now —
  // content sections land once Damoni names them.
  wrap.appendChild(navCard('Fashion', 'its own site \u00B7 new portal', '#be185d', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/fashion/';
  }));
  // Math portal door (Damoni, Nov 26, 2026): a parent portal — 60 Minutes
  // and Fraction Bases nest under it, so their top-level doors are gone;
  // their exams live on their own sites, reached through Math.
  wrap.appendChild(navCard('Math', 'its own site \u00B7 sub-portals \u00B7 60 Minutes + Fraction Bases', '#b91c1c', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/math/';
  }));
  // Interview portal door (Damoni, Nov 26, 2026): its own site — the
  // Drive "16. Interview" folder documents are its starting content.
  wrap.appendChild(navCard('Interview', 'its own site \u00B7 documents + prep', '#1e3a8a', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/interview/';
  }));
  // OpenTubeX portal door (Damoni, Nov 27, 2026): hub page for the
  // OpenTubeX YouTube client — what it is, platforms, install, status.
  wrap.appendChild(navCard('OpenTubeX', 'its own site \u00B7 private YouTube client', '#dc2626', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/opentubex/';
  }));
  // Baseline portal door (Damoni, Dec 12, 2026): historical case-study
  // baselines on its own site — appended beside OpenTubeX, not an exam
  // category. Starts on page 2; he moves it himself.
  wrap.appendChild(navCard('Baseline', 'its own site \u00B7 2008 Financial Crisis \u00B7 2 timelines \u00B7 55 entries', '#173a5e', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/baseline/';
  }));
  wrap.appendChild(navCard('Nicotine', 'its own site \u00B7 8 units \u00B7 nicotine science & quitting', '#047857', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/nicotine/';
  }));
  wrap.appendChild(navCard('Programming / CS', 'its own site \u00B7 9 units \u00B7 programming & computer science', '#6d28d9', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/programming-cs/';
  }));
    wrap.appendChild(navCard('Animal Anatomy', 'its own site \u00B7 empty \u00B7 ready for content', '#386641', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/animal-anatomy/';
  }));
  wrap.appendChild(navCard('FISDAP Workout', 'its own site \u00B7 workout shifts + exercises', '#174a6b', () => {
    location.href = 'https://damonigraham427-ship-it.github.io/fisdap-workout/';
  }));
  // Two-page portal layout (Damoni, Nov 30, 2026): portal-pages.js sorts
  // the doors into page 1 / page 2 per his saved arrangement.
  if (window.portalPagesApply) window.portalPagesApply();
  // Deep link (Nov 23, 2026): exams.html?cat=<category>&ch=<chapter> opens
  // that subject's exam list directly — the exam runner's back button
  // points here for subjects without their own page.
  const q = new URLSearchParams(location.search);
  const qCat = q.get('cat'), qCh = q.get('ch');
  if (qCat && allExams.some(e => (e.category || 'General') === qCat)) {
    selCategory = qCat;
    const chs = new Set(allExams.filter(e => (e.category || 'General') === qCat)
      .map(e => e.chapter === undefined ? 'Other' : String(e.chapter)));
    if (qCh !== null && chs.has(qCh)) {
      selChapter = qCh;
      cards.forEach(card => {
        card.style.display = (card.dataset.category === selCategory && card.dataset.chapter === selChapter) ? '' : 'none';
      });
      view = 'exams';
    } else {
      renderChapters();
      view = 'chapters';
    }
    setView();
  }
}

function renderChapters() {
  const wrap = document.getElementById('level-chapters');
  wrap.innerHTML = '';
  const inCat = allExams.filter(e => (e.category || 'General') === selCategory);
  const chs = [];
  inCat.forEach(e => {
    const ch = e.chapter === undefined ? 'Other' : String(e.chapter);
    if (!chs.includes(ch)) chs.push(ch);
  });
  chs.forEach((ch, i) => {
    const n = inCat.filter(e => (e.chapter === undefined ? 'Other' : String(e.chapter)) === ch).length;
    const label = chapterLabel(ch);
    if (selCategory === 'NREMT' && ch !== 'Other') {
      wrap.appendChild(navCard(label, 'topic circle \u00B7 practice by topic', PALETTE[i % PALETTE.length], () => {
        location.href = 'topics.html?ch=' + encodeURIComponent(ch);
      }));
      return;
    }
    wrap.appendChild(navCard(label, n + (n === 1 ? ' exam' : ' exams'), PALETTE[i % PALETTE.length], () => {
      selChapter = ch;
      cards.forEach(card => {
        card.style.display = (card.dataset.category === selCategory && card.dataset.chapter === selChapter) ? '' : 'none';
      });
      view = 'exams';
      setView();
    }));
  });
}

function buildCards() {
  const wrap = document.getElementById('exam-cards');
  allExams.forEach((e, i) => {
    const n = i + 1;
    const color = PALETTE[(n - 1) % PALETTE.length];
    const parts = e.title.split('—');
    const cat = parts.length > 1 ? parts[0].trim() : 'Exam';
    const name = parts.length > 1 ? parts.slice(1).join('—').trim() : e.title;

    const card = document.createElement('section');
    card.className = 'exam-card' + (e.placeholder ? ' placeholder' : '');
    card.style.borderTopColor = color;
    card.id = 'exam-' + n;
    card.dataset.category = e.category || 'General';
    card.dataset.chapter = e.chapter === undefined ? 'Other' : String(e.chapter);

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.style.background = color;
    badge.textContent = 'EXAM ' + n;
    card.appendChild(badge);

    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = cat;
    card.appendChild(chip);

    const h = document.createElement('h2');
    h.textContent = name;
    card.appendChild(h);

    if (e.note) {
      const p = document.createElement('p');
      p.textContent = e.note;
      card.appendChild(p);
    }

    if (e.ladder) {
      const la = document.createElement('a');
      la.className = 'start-btn';
      la.href = 'ladder.html?ladder=' + encodeURIComponent(e.file);
      la.textContent = 'Open list';
      card.appendChild(la);
    } else if (e.notes) {
      const na = document.createElement('a');
      na.className = 'start-btn';
      na.href = 'notes.html?notes=' + encodeURIComponent(e.file);
      na.textContent = 'Open list';
      card.appendChild(na);
    } else if (e.placeholder) {
      const s = document.createElement('span');
      s.className = 'not-built';
      s.textContent = 'Not built yet';
      card.appendChild(s);
    } else {
if (e.draw) {
        const m10 = document.createElement('a');
        m10.className = 'start-btn alt';
        m10.href = 'exam.html?exam=' + encodeURIComponent(e.file) + '&mode=meta10';
        m10.textContent = 'Meta 10% exam';
        card.appendChild(m10);
        try {
          const prog5 = JSON.parse(localStorage.getItem('examProgress') || '{}');
          const mp10 = prog5[e.file + '#meta10'];
          if (mp10 && mp10.idx !== undefined && mp10.total) {
            const mpp10 = document.createElement('p');
            mpp10.className = 'history';
            mpp10.textContent = 'Meta 10 in progress \u2014 question ' + (mp10.idx + 1) + ' of ' + mp10.total;
            card.appendChild(mpp10);
          }
        } catch (err) { /* no saved meta10 progress */ }
      }

      if (e.draw) {
        const mt = document.createElement('a');
        mt.className = 'start-btn alt';
        mt.href = 'exam.html?exam=' + encodeURIComponent(e.file) + '&mode=meta';
        mt.textContent = 'Meta exam';
        card.appendChild(mt);
        try {
          const prog4 = JSON.parse(localStorage.getItem('examProgress') || '{}');
          const mp = prog4[e.file + '#meta'];
          if (mp && mp.idx !== undefined && mp.total) {
            const mpp = document.createElement('p');
            mpp.className = 'history';
            mpp.textContent = 'Meta in progress \u2014 question ' + (mp.idx + 1) + ' of ' + mp.total;
            card.appendChild(mpp);
          }
        } catch (err) { /* no saved meta progress */ }
      }

      if (e.redundancy) {
        const r = document.createElement('a');
        r.className = 'start-btn alt';
        r.href = 'exam.html?exam=' + encodeURIComponent(e.file) + '&mode=redundancy';
        r.textContent = 'Redundancy exam';
        card.appendChild(r);
        try {
          const prog2 = JSON.parse(localStorage.getItem('examProgress') || '{}');
          const rp = prog2[e.file + '#redundancy'];
          if (rp && rp.idx !== undefined && rp.total) {
            const rpp = document.createElement('p');
            rpp.className = 'history';
            rpp.textContent = 'Redundancy in progress \u2014 question ' + (rp.idx + 1) + ' of ' + rp.total;
            card.appendChild(rpp);
          }
        } catch (err) { /* no saved redundancy progress */ }
      }

if (e.draw) {
        const cv = document.createElement('a');
        cv.className = 'start-btn alt';
        cv.href = 'exam.html?exam=' + encodeURIComponent(e.file) + '&mode=coverage';
        cv.textContent = 'Coverage exam';
        card.appendChild(cv);
        try {
          const prog3 = JSON.parse(localStorage.getItem('examProgress') || '{}');
          const cp = prog3[e.file + '#coverage'];
          if (cp && cp.idx !== undefined && cp.total) {
            const cpp = document.createElement('p');
            cpp.className = 'history';
            cpp.textContent = 'Coverage in progress \u2014 question ' + (cp.idx + 1) + ' of ' + cp.total;
            card.appendChild(cpp);
          }
        } catch (err) { /* no saved coverage progress */ }
      }

            const a = document.createElement('a');
      a.className = 'start-btn';
      a.href = 'exam.html?exam=' + encodeURIComponent(e.file);
      a.textContent = 'Start exam';
      card.appendChild(a);

            try {
        const prog = JSON.parse(localStorage.getItem('examProgress') || '{}');
        const p = prog[e.file];
        if (p && p.idx !== undefined && p.total) {
          const pp = document.createElement('p');
          pp.className = 'history';
          pp.textContent = 'In progress — question ' + (p.idx + 1) + ' of ' + p.total;
          card.appendChild(pp);
        }
      } catch (err) { /* no saved progress */ }

      try {
        const hist = JSON.parse(localStorage.getItem('examHistory') || '{}');
        const attempts = hist[e.file];
        if (Array.isArray(attempts) && attempts.length) {
          const last = attempts[0];
          const d = new Date(last.ts);
          const hp = document.createElement('p');
          hp.className = 'history';
          hp.textContent = 'Last attempt: ' + last.score + '/' + last.total + ' · ' + last.missed.length + ' missed' +
            (last.flagged && last.flagged.length ? ' · ' + last.flagged.length + ' flagged' : '') + ' · ' +
            d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
          card.appendChild(hp);
        }
      } catch (err) { /* no saved history */ }
    }

    wrap.appendChild(card);
    cards.push(card);
  });
}

fetch('index.json?v=4', { cache: 'no-store' })
  .then(r => r.json())
  .then(data => {
    allExams = data.exams || [];
    if (!allExams.length) {
      document.getElementById('empty').hidden = false;
      document.getElementById('level-exams').hidden = false;
      return;
    }
    buildCards();
    renderCategories();
    // If the ?cat= deep link applied, renderCategories already set the
    // view — don't reset it to the top-level list (fix, Nov 23, 2026).
    if (!new URLSearchParams(location.search).get('cat')) view = 'categories';
    setView();
  });

document.getElementById('back-btn').addEventListener('click', () => {
  if (view === 'exams') { view = selChapter === 'Other' ? 'categories' : 'chapters'; }
  else if (view === 'chapters') { view = 'categories'; }
  setView();
  window.scrollTo({ top: 0 });
});

// ---- Front-page checklist notepad (Damoni, Nov 22, 2026) ----
// Notes he puts down underneath the subject list; each note is checkable.
// Stored in localStorage 'frontChecklist' as [{text, done}]; syncs through
// sync.js (EXACT_KEYS). Additive only — no existing key is touched.
const clKey = 'frontChecklist';
let clItems = [];
try { clItems = JSON.parse(localStorage.getItem(clKey) || '[]') || []; } catch (e) { clItems = []; }
if (!Array.isArray(clItems)) clItems = [];
function clSave() { try { localStorage.setItem(clKey, JSON.stringify(clItems)); } catch (e) { /* storage unavailable */ } }
function clRender() {
  const list = document.getElementById('cl-list');
  if (!list) return;
  list.innerHTML = '';
  clItems.forEach((it, i) => {
    const li = document.createElement('li');
    li.className = 'cl-row';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = !!it.done;
    cb.addEventListener('change', () => { it.done = cb.checked; clSave(); clRender(); });
    li.appendChild(cb);
    const sp = document.createElement('span');
    sp.className = 'cl-text' + (it.done ? ' cl-done' : '');
    sp.textContent = it.text;
    li.appendChild(sp);
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'note-del';
    del.textContent = '\u2715';
    del.addEventListener('click', () => { clItems.splice(i, 1); clSave(); clRender(); });
    li.appendChild(del);
    list.appendChild(li);
  });
  document.getElementById('cl-empty').hidden = clItems.length > 0;
}
function clAdd() {
  const input = document.getElementById('cl-input');
  const text = input.value.trim();
  if (!text) return;
  clItems.push({ text: text, done: false });
  input.value = '';
  clSave();
  clRender();
  input.focus();
}
const clBtn = document.getElementById('cl-add-btn');
if (clBtn) clBtn.addEventListener('click', clAdd);
const clInput = document.getElementById('cl-input');
if (clInput) clInput.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') clAdd(); });
clRender();
