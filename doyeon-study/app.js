/* Study Hub — 자격증·어학 스튜디오
   외부 라이브러리 없이 동작하는 단일 페이지 앱. 모든 기록은 localStorage(studyHub.v1)에 저장된다. */
(function () {
  'use strict';

  var D = window.STUDY_DATA;
  var STORE = 'studyHub.v1';
  var TABS = ['home', 'history', 'arch', 'safety', 'zh', 'review'];
  var DAY_MS = 86400000;

  /* ───────────────────────── 공통 유틸 ───────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  /* KST(UTC+9) 기준 날짜 — 기기 시간대와 무관하게 같은 날짜를 쓴다 */
  function kstDate(offsetDays) {
    var ms = Date.now() + 9 * 3600000 - (offsetDays || 0) * DAY_MS;
    return new Date(ms).toISOString().slice(0, 10);
  }
  function dayNum(iso) {
    var p = iso.split('-');
    return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function todayNum() { return dayNum(kstDate()); }
  function prettyDate(iso) {
    var d = new Date(iso + 'T00:00:00Z');
    var w = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
    return d.getUTCFullYear() + '년 ' + (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일 ' + w + '요일';
  }
  function ddayInfo(exam) {
    if (!exam) return null;
    var today = todayNum();
    if (exam.date) {
      var diff = Math.round((dayNum(exam.date) - today) / DAY_MS);
      if (diff > 0) return { num: 'D-' + diff, state: 'upcoming' };
      if (diff === 0) return { num: 'D-DAY', state: 'today' };
      return { num: '완료', state: 'done' };
    }
    var s = Math.round((dayNum(exam.start) - today) / DAY_MS);
    var e = Math.round((dayNum(exam.end) - today) / DAY_MS);
    if (s > 0) return { num: 'D-' + s, state: 'upcoming' };
    if (e >= 0) return { num: '시험 기간', state: 'ongoing' };
    return { num: '완료', state: 'done' };
  }

  /* ───────────────────────── 상태 ───────────────────────── */
  function blankState() {
    return {
      v: 1,
      quiz: { history: {}, arch: {} },
      wrong: { history: {}, arch: {} },
      safety: {},
      zh: {},
      daily: {},
      streak: { count: 0, last: '' },
      ui: { zhDay: 1, lastTab: 'home' }
    };
  }
  function loadState() {
    var base = blankState();
    try {
      var raw = localStorage.getItem(STORE);
      if (!raw) return base;
      var obj = JSON.parse(raw);
      if (!obj || typeof obj !== 'object') return base;
      ['quiz', 'wrong', 'safety', 'zh', 'daily', 'streak', 'ui'].forEach(function (k) {
        if (obj[k] && typeof obj[k] === 'object') base[k] = Object.assign(base[k], obj[k]);
      });
      if (!base.quiz.history) base.quiz.history = {};
      if (!base.quiz.arch) base.quiz.arch = {};
      if (!base.wrong.history) base.wrong.history = {};
      if (!base.wrong.arch) base.wrong.arch = {};
      return base;
    } catch (e) { return base; }
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* 저장 공간이 막혀도 앱은 계속 동작 */ }
  }
  var state = loadState();

  /* 화면 조작 상태(저장하지 않음) */
  var S = {
    tab: 'home',
    history: { seg: 'eras', session: null },
    arch: { seg: 'cards', cardSubject: 'all', session: null },
    safety: { seg: 'cards', cat: 'all', idx: 0, open: {}, revealAll: false, selfChecked: false, selfText: '', selfHits: null },
    zh: { seg: 'today', day: 1 },
    review: { filter: 'all', session: null }
  };

  /* ───────────────────────── 데이터 조회 ───────────────────────── */
  var quizMaps = {};
  ['history', 'arch'].forEach(function (sub) {
    quizMaps[sub] = {};
    D[sub].quiz.forEach(function (q) { quizMaps[sub][q.id] = q; });
  });
  var safetyMap = {};
  D.safety.items.forEach(function (it) { safetyMap[it.id] = it; });
  var safetyCatName = {};
  D.safety.categories.forEach(function (c) { safetyCatName[c.id] = c.name; });
  var zhMap = {}, zhDayOf = {};
  D.zh.days.forEach(function (d) {
    d.items.forEach(function (it) { zhMap[it.id] = it; zhDayOf[it.id] = d.id; });
  });
  var zhTotal = D.zh.days.reduce(function (n, d) { return n + d.items.length; }, 0);
  function getQ(sub, id) { return quizMaps[sub][id]; }
  function eraName(id) {
    for (var i = 0; i < D.history.eras.length; i++) if (D.history.eras[i].id === id) return D.history.eras[i].name;
    return '';
  }
  function archSubjectName(id) {
    for (var i = 0; i < D.arch.subjects.length; i++) if (D.arch.subjects[i].id === id) return D.arch.subjects[i].name;
    return '';
  }
  function qScope(sub, q) { return sub === 'history' ? eraName(q.era) : archSubjectName(q.subject); }

  /* 항목별 기록 접근 */
  function qEntry(sub, id) {
    var m = state.quiz[sub];
    if (!m[id]) m[id] = { tries: 0, ok: 0, lastOk: null, fav: false, last: '' };
    return m[id];
  }
  function safeEntry(id) {
    if (!state.safety[id]) state.safety[id] = { status: '', fav: false, last: '', tries: 0 };
    return state.safety[id];
  }
  function zhEntry(id) {
    if (!state.zh[id]) state.zh[id] = { known: false, fav: false, last: '' };
    return state.zh[id];
  }

  /* ───────────────────────── 학습 기록 ───────────────────────── */
  function touch(kind) {
    var today = kstDate();
    var d = state.daily[today] || (state.daily[today] = { q: 0, cards: 0, zh: 0 });
    if (kind === 'q') d.q = (d.q || 0) + 1;
    else if (kind === 'cards') d.cards = (d.cards || 0) + 1;
    else if (kind === 'zh') d.zh = (d.zh || 0) + 1;
    var st = state.streak;
    if (st.last !== today) {
      st.count = (st.last === kstDate(1)) ? (st.count || 0) + 1 : 1;
      st.last = today;
    }
    save();
  }
  function quizProgress(sub) {
    var qs = D[sub].quiz, map = state.quiz[sub], done = 0;
    qs.forEach(function (q) { var e = map[q.id]; if (e && e.ok > 0) done++; });
    return { done: done, total: qs.length, pct: qs.length ? Math.round(done * 100 / qs.length) : 0 };
  }
  function safetyProgress() {
    var done = 0;
    D.safety.items.forEach(function (it) { var s = state.safety[it.id]; if (s && s.status === 'known') done++; });
    return { done: done, total: D.safety.items.length, pct: D.safety.items.length ? Math.round(done * 100 / D.safety.items.length) : 0 };
  }
  function zhProgress() {
    var done = 0;
    D.zh.days.forEach(function (d) { d.items.forEach(function (it) { var e = state.zh[it.id]; if (e && e.known) done++; }); });
    return { done: done, total: zhTotal, pct: zhTotal ? Math.round(done * 100 / zhTotal) : 0 };
  }
  function wrongIds(sub) { return Object.keys(state.wrong[sub] || {}); }
  function wrongCount(sub) { return wrongIds(sub).length; }
  function wrongTotal() { return wrongCount('history') + wrongCount('arch'); }
  function reviewCardList() {
    return D.safety.items.filter(function (it) { var s = state.safety[it.id]; return s && s.status === 'review'; });
  }
  function favCollections() {
    var qs = [], cards = [], sens = [];
    ['history', 'arch'].forEach(function (sub) {
      D[sub].quiz.forEach(function (q) {
        var e = state.quiz[sub][q.id];
        if (e && e.fav) qs.push({ subject: sub, q: q });
      });
    });
    D.safety.items.forEach(function (it) { var s = state.safety[it.id]; if (s && s.fav) cards.push(it); });
    D.zh.days.forEach(function (d) { d.items.forEach(function (it) { var e = state.zh[it.id]; if (e && e.fav) sens.push(it); }); });
    return { qs: qs, cards: cards, sens: sens };
  }
  function favTotal() { var f = favCollections(); return f.qs.length + f.cards.length + f.sens.length; }
  function wrongQuestionList() {
    var out = [];
    ['history', 'arch'].forEach(function (sub) {
      D[sub].quiz.forEach(function (q) {
        var w = state.wrong[sub][q.id];
        if (w) out.push({ subject: sub, q: q, count: w.count || 1, last: w.last || '' });
      });
    });
    return out;
  }

  /* ───────────────────────── 토스트 ───────────────────────── */
  var toastTimer = null;
  function toast(msg) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    wrap.innerHTML = '<div class="toast">' + esc(msg) + '</div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { wrap.innerHTML = ''; }, 1900);
  }

  /* ───────────────────────── 음성(TTS) ───────────────────────── */
  function speakZh(text, btn) {
    if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance !== 'function') {
      toast('이 브라우저는 음성 듣기를 지원하지 않아요');
      return;
    }
    try {
      var synth = window.speechSynthesis;
      if (typeof synth.cancel === 'function') synth.cancel();
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'zh-CN';
      u.rate = 0.82;
      u.pitch = 1;
      var voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
      if (voices && voices.length) {
        var zh = voices.filter(function (v) { return /^zh/i.test(v.lang || ''); });
        var pick = zh.filter(function (v) { return /zh[-_]CN/i.test(v.lang); })[0]
          || zh.filter(function (v) { return /zh[-_](SG|TW|HK)/i.test(v.lang); })[0]
          || zh[0];
        if (pick) u.voice = pick;
      }
      synth.speak(u);
      if (btn) {
        btn.classList.add('speaking');
        setTimeout(function () { btn.classList.remove('speaking'); }, 1200);
      }
    } catch (e) {
      toast('음성 듣기를 실행하지 못했어요');
    }
  }

  /* ───────────────────────── 공통 조각 ───────────────────────── */
  function progressBar(pct, accent) {
    return '<div class="progress" style="--accent:' + accent + '"><i style="width:' + clamp(pct, 0, 100) + '%"></i></div>';
  }
  function subjectCard(subId) {
    var cfg = {
      history: { accent: 'var(--c-history)', soft: 'var(--c-history-soft)', go: 'history' },
      arch: { accent: 'var(--c-arch)', soft: 'var(--c-arch-soft)', go: 'arch' },
      safety: { accent: 'var(--c-safety)', soft: 'var(--c-safety-soft)', go: 'safety' },
      zh: { accent: 'var(--c-zh)', soft: 'var(--c-zh-soft)', go: 'zh' }
    };
    var data = D[subId];
    var p;
    if (subId === 'history' || subId === 'arch') p = quizProgress(subId);
    else if (subId === 'safety') p = safetyProgress();
    else p = zhProgress();
    var subLine;
    if (subId === 'history') subLine = D.history.quiz.length + '문항 · ' + D.history.eras.length + '개 시대 요약';
    else if (subId === 'arch') subLine = D.arch.quiz.length + '문항 · 5과목 핵심 카드';
    else if (subId === 'safety') subLine = D.safety.items.length + '세트 빈칸 암기 · 셀프 채점';
    else subLine = zhTotal + '문장 · 하루 5문장';
    return '<button type="button" class="subject-card" data-nav="' + cfg.go + '" style="--accent:' + cfg.accent + ';--accent-soft:' + cfg.soft + '">' +
      '<span class="subject-icon" aria-hidden="true">' + data.icon + '</span>' +
      '<span class="subject-body">' +
        '<span class="name-line"><strong>' + esc(data.name) + '</strong>' + (subId === 'safety' ? '<em>빈칸 암기</em>' : '') + '</span>' +
        '<span class="sub">' + esc(subLine) + '</span>' +
        progressBar(p.pct, cfg.accent) +
      '</span>' +
      '<span class="subject-meta"><b>' + p.pct + '%</b><span>' + p.done + '/' + p.total + '</span></span>' +
    '</button>';
  }

  /* ───────────────────────── 홈 ───────────────────────── */
  function viewHome() {
    var today = kstDate();
    var d = state.daily[today] || { q: 0, cards: 0, zh: 0 };
    var cardsToday = (d.cards || 0) + (d.zh || 0);
    var hD = ddayInfo(D.history.exam);
    var aD = ddayInfo(D.arch.exam);
    var wrong = wrongTotal();
    var nextZhDay = Math.min(D.zh.days.length, Math.max(1, state.ui.zhDay || 1));
    var zhDayTitle = D.zh.days[nextZhDay - 1].title;

    var html = '<section class="hero">' +
      '<p class="eyebrow">' + esc(prettyDate(today)) + '</p>' +
      '<h1 class="h1">오늘의 공부</h1>' +
    '</section>';

    html += '<section class="dday-grid" aria-label="시험 디데이">' +
      '<div class="dday" style="--accent:var(--c-history)">' +
        '<span class="d-label">🏛️ 한국사 1급</span>' +
        '<span class="d-num">' + esc(hD.num) + '</span>' +
        '<span class="d-date">2027.2.13 (토) · 한능검 심화</span>' +
      '</div>' +
      '<div class="dday" style="--accent:var(--c-arch)">' +
        '<span class="d-label">🏗️ 건축기사 필기 CBT</span>' +
        '<span class="d-num">' + esc(aD.num) + '</span>' +
        '<span class="d-date">2027.2.12 ~ 3.2 · 큐넷</span>' +
      '</div>' +
    '</section>';

    html += '<section class="stats-row" aria-label="오늘 기록">' +
      '<div class="stat"><b>' + (d.q || 0) + '</b><span>오늘 푼 문제</span></div>' +
      '<div class="stat"><b>' + cardsToday + '</b><span>오늘 외운 카드</span></div>' +
      '<div class="stat streak"><b>' + (state.streak.count || 0) + '</b><span>연속 학습일</span></div>' +
    '</section>';

    html += '<section class="section">' +
      '<div class="section-head"><h2>4과목 진행률</h2><span class="small muted">총 ' + (D.history.quiz.length + D.arch.quiz.length + D.safety.items.length + zhTotal) + '개 항목</span></div>' +
      '<div class="subject-grid">' +
        subjectCard('history') + subjectCard('arch') + subjectCard('safety') + subjectCard('zh') +
      '</div>' +
    '</section>';

    html += '<section class="section">' +
      '<div class="section-head"><h2>바로 이어하기</h2></div>' +
      '<div class="quick-actions">' +
        '<button type="button" class="quick-btn" data-action="home-wrong"><span class="qi" aria-hidden="true">🩹</span><span><b>오답 다시 풀기</b><span>' + (wrong ? wrong + '문항 대기 중' : '아직 오답이 없어요') + '</span></span></button>' +
        '<button type="button" class="quick-btn" data-action="home-review"><span class="qi" aria-hidden="true">⏱️</span><span><b>5분 복습</b><span>오답·다시 볼 카드·즐겨찾기</span></span></button>' +
        '<button type="button" class="quick-btn" data-nav="zh"><span class="qi" aria-hidden="true">🀄</span><span><b>오늘의 중국어 5문장</b><span>Day ' + nextZhDay + ' · ' + esc(zhDayTitle) + '</span></span></button>' +
      '</div>' +
    '</section>';

    if (!state.streak.last) {
      html += '<div class="card-soft section small muted" style="margin-top:16px">첫 학습을 시작하면 연속 학습일이 1일부터 쌓여요. 문제 1개, 카드 1장이면 충분해요.</div>';
    }
    return html;
  }

  /* ───────────────────────── 퀴즈(한국사·건축) ───────────────────────── */
  function segHtml(items, activeId, accent) {
    return '<div class="seg" role="tablist" style="--accent:' + accent + '">' + items.map(function (it) {
      return '<button type="button" role="tab" aria-selected="' + (it.id === activeId) + '" class="' + (it.id === activeId ? 'active' : '') + '" data-action="seg" data-seg="' + it.id + '">' +
        esc(it.label) + (it.n ? '<span class="seg-n">' + it.n + '</span>' : '') + '</button>';
    }).join('') + '</div>';
  }

  function viewQuizSubject(sub) {
    var data = D[sub];
    var ui = S[sub];
    var isHist = sub === 'history';
    var accent = isHist ? 'var(--c-history)' : 'var(--c-arch)';
    var soft = isHist ? 'var(--c-history-soft)' : 'var(--c-arch-soft)';
    var segs = isHist
      ? [{ id: 'eras', label: '핵심 요약' }, { id: 'quiz', label: '문제 풀기' }, { id: 'wrong', label: '오답노트', n: wrongCount(sub) }]
      : [{ id: 'cards', label: '핵심 카드' }, { id: 'quiz', label: '문제 풀기' }, { id: 'wrong', label: '오답노트', n: wrongCount(sub) }];
    var firstSeg = isHist ? 'eras' : 'cards';

    var html = '<div class="subject-head" style="--accent:' + accent + ';--accent-soft:' + soft + '">' +
      '<span class="subject-icon" aria-hidden="true">' + data.icon + '</span>' +
      '<div><h1>' + esc(data.name) + '</h1><p>' + esc(data.sub) + '</p></div>' +
    '</div>';
    html += segHtml(segs, ui.seg, accent);

    if (ui.seg === firstSeg) {
      html += isHist ? historyEraList() : archCardList(accent);
    } else if (ui.seg === 'quiz') {
      if (ui.session) html += renderSession(ui.session, { subject: sub, accent: accent });
      else html += quizLanding(sub, accent);
    } else if (ui.seg === 'wrong') {
      html += wrongNote(sub, accent);
    }
    return html;
  }

  function historyEraList() {
    var html = '<div class="card-soft small muted section" style="margin-top:12px">시대별 핵심 키워드를 펼쳐서 보고, 문제 풀기에서 실전 감각을 확인해요.</div>' +
      '<div class="section" style="display:grid;gap:10px;--accent:var(--c-history)">';
    D.history.eras.forEach(function (era, i) {
      html += '<details class="card era-card"' + (i === 0 ? ' open' : '') + '>' +
        '<summary>' +
          '<span class="era-num">' + (i + 1) + '</span>' +
          '<span class="era-title"><strong>' + esc(era.name) + '</strong><span>' + esc(era.span) + '</span></span>' +
          '<span class="era-chev" aria-hidden="true">▾</span>' +
        '</summary>' +
        '<div class="era-body">' +
          '<p class="era-intro">' + esc(era.intro) + '</p>' +
          '<div class="kw-list">' + era.keywords.map(function (k) {
            return '<div class="kw"><b>' + esc(k.t) + '</b><span>' + esc(k.d) + '</span></div>';
          }).join('') + '</div>' +
          '<ul class="point-list">' + era.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>' +
        '</div>' +
      '</details>';
    });
    html += '</div>';
    return html;
  }

  function archCardList(accent) {
    var chips = '<div class="chips" style="--accent:' + accent + '">' +
      '<button type="button" class="chip' + (S.arch.cardSubject === 'all' ? ' active' : '') + '" data-action="arch-card-subject" data-subject="all">전체</button>' +
      D.arch.subjects.map(function (s) {
        var n = D.arch.cards.filter(function (c) { return c.subject === s.id; }).length;
        return '<button type="button" class="chip' + (S.arch.cardSubject === s.id ? ' active' : '') + '" data-action="arch-card-subject" data-subject="' + s.id + '">' + esc(s.name) + '<span class="chip-n">' + n + '</span></button>';
      }).join('') + '</div>';
    var cards = D.arch.cards.filter(function (c) { return S.arch.cardSubject === 'all' || c.subject === S.arch.cardSubject; });
    var html = '<div class="section">' + chips + '</div>' +
      '<div class="section" style="display:grid;gap:10px;--accent:' + accent + '">';
    cards.forEach(function (c) {
      html += '<article class="card summary-card">' +
        '<h3><span class="s-badge">' + esc(archSubjectName(c.subject)) + '</span>' + esc(c.title) + '</h3>' +
        '<ul>' + c.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
      '</article>';
    });
    html += '</div>';
    return html;
  }

  function quizLanding(sub, accent) {
    var data = D[sub];
    var isHist = sub === 'history';
    var p = quizProgress(sub);
    var wrong = wrongCount(sub);
    var oxN = data.quiz.filter(function (q) { return q.type === 'ox'; }).length;
    var mcN = data.quiz.length - oxN;
    var html = '<section class="card section" style="--accent:' + accent + '">' +
      '<div class="quiz-meta"><span class="tag">문제 풀기</span><span class="small muted">' + p.done + '/' + p.total + ' 정복 · ' + p.pct + '%</span></div>' +
      progressBar(p.pct, accent) +
      '<p class="small" style="margin:10px 0 12px;color:var(--ink-2)">O/X ' + oxN + '문항 · 4지선다 ' + mcN + '문항. 답을 고르면 바로 해설이 열리고, 틀린 문제는 오답노트에 자동으로 쌓여요.</p>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn accent" data-action="start-quiz" data-filter="all">전체 ' + data.quiz.length + '문항 풀기</button>' +
        (wrong ? '<button type="button" class="btn secondary" data-action="start-wrong-all">오답 ' + wrong + '문항 다시 풀기</button>' : '') +
      '</div>' +
    '</section>';

    html += '<div class="section-head" style="margin-top:16px"><h2>' + (isHist ? '시대별로 바로 풀기' : '과목별로 바로 풀기') + '</h2></div>' +
      '<div class="chips" style="--accent:' + accent + '">';
    if (isHist) {
      D.history.eras.forEach(function (era) {
        var n = data.quiz.filter(function (q) { return q.era === era.id; }).length;
        html += '<button type="button" class="chip" data-action="start-quiz" data-filter="' + era.id + '">' + esc(era.name) + '<span class="chip-n">' + n + '</span></button>';
      });
    } else {
      D.arch.subjects.forEach(function (s) {
        var n = data.quiz.filter(function (q) { return q.subject === s.id; }).length;
        html += '<button type="button" class="chip" data-action="start-quiz" data-filter="' + s.id + '">' + esc(s.name) + '<span class="chip-n">' + n + '</span></button>';
      });
    }
    html += '</div>';
    return html;
  }

  function wrongNote(sub, accent) {
    var ids = wrongIds(sub);
    var html = '<section class="card section" style="--accent:' + accent + '">' +
      '<div class="quiz-meta"><span class="tag" style="--accent:var(--bad);--accent-soft:var(--bad-soft)">오답노트</span><span class="small muted">' + ids.length + '문항</span></div>' +
      '<p class="small" style="margin:8px 0 12px;color:var(--ink-2)">틀린 문제만 모았어요. 다시 풀어서 맞히면 오답노트에서 졸업해요.</p>' +
      (ids.length ? '<button type="button" class="btn accent block" data-action="start-wrong-all">오답 ' + ids.length + '문항 전체 다시 풀기</button>' : '') +
    '</section>';
    if (!ids.length) {
      html += '<div class="empty"><span class="e-icon" aria-hidden="true">🎉</span>아직 오답이 없어요.<br>문제를 풀다 틀리면 여기에 자동으로 모여요.</div>';
      return html;
    }
    html += '<div class="section" style="display:grid;gap:10px">';
    D[sub].quiz.forEach(function (q) {
      var w = state.wrong[sub][q.id];
      if (!w) return;
      html += '<article class="card">' +
        '<div class="wrong-item">' +
          '<div class="wi-body">' +
            '<span class="tag">' + esc(qScope(sub, q)) + '</span>' +
            '<span class="tag ox" style="margin-left:4px">' + (q.type === 'ox' ? 'O/X' : '4지선다') + '</span>' +
            '<p class="wi-q">' + esc(q.q) + '</p>' +
            '<p class="small muted" style="margin:4px 0 0">' + (w.count || 1) + '번 틀림</p>' +
            '<div class="wi-actions">' +
              '<button type="button" class="btn secondary small" data-action="start-quiz-one" data-id="' + q.id + '">이 문제 다시 풀기</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    });
    html += '</div>';
    return html;
  }

  /* ───────────── 세션(퀴즈·복습 공용) ───────────── */
  function newSession(items, opts) {
    return {
      kind: opts.kind || 'quiz',
      subject: opts.subject || null,
      source: opts.source || 'all',
      title: opts.title || '',
      items: items,
      idx: 0,
      picked: undefined,
      scored: 0,
      missed: [],
      graduated: 0,
      done: false,
      open: {},
      revealAll: false,
      selfChecked: false,
      selfText: '',
      selfHits: null
    };
  }
  function startQuizSession(sub, filter, mode) {
    var data = D[sub];
    var list = data.quiz.filter(function (q) {
      if (mode === 'wrong') return !!state.wrong[sub][q.id];
      if (mode === 'one') return q.id === filter;
      if (filter && filter !== 'all') return sub === 'history' ? q.era === filter : q.subject === filter;
      return true;
    });
    if (!list.length) { toast('풀 문항이 없어요'); return; }
    var title = mode === 'wrong' ? '오답 다시 풀기'
      : mode === 'one' ? '한 문제 다시 풀기'
      : (filter && filter !== 'all') ? (sub === 'history' ? eraName(filter) : archSubjectName(filter))
      : '전체 문제';
    S[sub].session = newSession(list.map(function (q) { return { type: 'q', subject: sub, id: q.id }; }), {
      kind: 'quiz', subject: sub, source: mode === 'wrong' ? 'wrong' : (filter || 'all'), title: title
    });
    S[sub].seg = 'quiz';
    paint('top');
  }
  function currentSession() {
    if (S.tab === 'history') return S.history.session;
    if (S.tab === 'arch') return S.arch.session;
    if (S.tab === 'review') return S.review.session;
    return null;
  }

  function renderSession(sess, cfg) {
    if (sess.done) return renderSessionResult(sess, cfg);
    var item = sess.items[sess.idx];
    if (!item) return '';
    var total = sess.items.length;
    var top = '<div class="quiz-top">' +
      '<button type="button" class="btn ghost small" data-action="exit-session">✕ 그만</button>' +
      progressBar(Math.round(sess.idx * 100 / total), cfg.accent) +
      '<span class="quiz-count">' + (sess.idx + 1) + ' / ' + total + '</span>' +
    '</div>';
    var body = '';
    if (item.type === 'q') body = questionCard(sess, item, cfg.accent);
    else if (item.type === 'safe') body = sessSafetyCard(sess, item, cfg.accent);
    else if (item.type === 'zh') body = sessZhCard(sess, item, cfg.accent);
    return top + body;
  }

  function questionCard(sess, item, accent) {
    var q = getQ(item.subject, item.id);
    var e = qEntry(item.subject, item.id);
    var answered = sess.picked !== undefined;
    var ok = answered && sess.picked === q.answer;
    var subTag = qScope(item.subject, q);
    var typeTag = q.type === 'ox' ? 'O/X' : '4지선다';
    var html = '<article class="card quiz-card" style="--accent:' + accent + '">' +
      '<div class="quiz-meta">' +
        '<div><span class="tag">' + esc(subTag) + '</span><span class="tag ox" style="margin-left:5px">' + typeTag + '</span></div>' +
        '<button type="button" class="icon-star' + (e.fav ? ' on' : '') + '" data-action="fav-item" aria-label="즐겨찾기" aria-pressed="' + (!!e.fav) + '">' + (e.fav ? '★' : '☆') + '</button>' +
      '</div>';
    if (q.source) html += '<blockquote class="source-quote">' + esc(q.source) + '</blockquote>';
    html += '<p class="q-text">' + esc(q.q) + '</p>';

    if (q.type === 'ox') {
      html += '<div class="ox-row">' + [true, false].map(function (v) {
        var cls = 'ox-btn';
        if (answered) {
          if (v === q.answer) cls += ' correct';
          else if (v === sess.picked) cls += ' wrong';
          else cls += ' dim';
        }
        return '<button type="button" class="' + cls + '" data-action="answer" data-val="' + (v ? 1 : 0) + '"' + (answered ? ' disabled' : '') + '>' + (v ? 'O' : 'X') + '<span>' + (v ? '맞다' : '틀리다') + '</span></button>';
      }).join('') + '</div>';
    } else {
      html += '<div class="options">' + q.options.map(function (o, i) {
        var cls = 'opt';
        if (answered) {
          if (i === q.answer) cls += ' correct';
          else if (i === sess.picked) cls += ' wrong';
          else cls += ' dim';
        }
        return '<button type="button" class="' + cls + '" data-action="answer" data-val="' + i + '"' + (answered ? ' disabled' : '') + '>' +
          '<span class="num">' + (i + 1) + '</span><span>' + esc(o) + '</span></button>';
      }).join('') + '</div>';
    }

    if (answered) {
      html += '<div class="explain ' + (ok ? 'is-ok' : 'is-bad') + '"><strong>' + (ok ? '정답' : '오답') + '</strong>' + esc(q.explain) + '</div>';
      var last = sess.idx >= sess.items.length - 1;
      html += '<div class="quiz-actions"><button type="button" class="btn accent" data-action="session-next">' + (last ? '결과 보기 →' : '다음 문제 →') + '</button></div>';
    }
    html += '</article>';
    return html;
  }

  function renderSessionResult(sess, cfg) {
    var total = sess.items.length;
    var qItems = sess.items.filter(function (i) { return i.type === 'q'; }).length;
    var missed = sess.missed.length;
    var correct = qItems - missed;
    var pct = qItems ? Math.round(correct * 100 / qItems) : 100;
    var isQuiz = sess.kind === 'quiz';
    var html = '<article class="card result-card" style="--accent:' + cfg.accent + '">' +
      '<div class="result-score">' + pct + '%</div>' +
      '<div class="result-sub">' + (isQuiz ? total + '문항 중 ' + correct + '문항 정답' : '복습 ' + total + '개 중 문제 ' + qItems + '개 · ' + correct + '개 정답') + (missed ? ' · 틀린 ' + missed + '문항' : '') + '</div>';
    if (sess.graduated) html += '<div class="explain is-ok" style="text-align:left"><strong>졸업</strong>오답노트에서 ' + sess.graduated + '문항을 지웠어요.</div>';
    if (missed) {
      html += '<ul class="result-list">' + sess.missed.map(function (mi) {
        var q = getQ(mi.subject, mi.id);
        return '<li>' + esc(q.q) + '</li>';
      }).join('') + '</ul>';
    }
    html += '<div class="btn-row" style="margin-top:14px">';
    if (missed) html += '<button type="button" class="btn accent" data-action="retry-missed">틀린 ' + missed + '문항 다시 풀기</button>';
    html += '<button type="button" class="btn secondary" data-action="restart-session">' + (isQuiz ? '같은 범위 다시 풀기' : '다시 복습') + '</button>';
    html += '</div>';
    if (isQuiz) {
      html += '<div class="btn-row" style="margin-top:8px">' +
        '<button type="button" class="btn secondary" data-action="goto-wrong">오답노트 보기</button>' +
        '<button type="button" class="btn secondary" data-nav="home">홈으로</button>' +
      '</div>';
    } else {
      html += '<div class="btn-row" style="margin-top:8px"><button type="button" class="btn secondary" data-action="exit-session">보관함으로</button></div>';
    }
    html += '</article>';
    return html;
  }

  /* ───────────────────────── 산업안전(빈칸 암기) ───────────────────────── */
  function safetyFiltered() {
    var cat = S.safety.cat;
    return D.safety.items.filter(function (it) { return cat === 'all' || it.cat === cat; });
  }
  function renderPrompt(prompt, open, revealAll, maskOnly) {
    var parts = prompt.split(/\[\[(.+?)\]\]/g);
    var bi = 0, out = '';
    parts.forEach(function (part, i) {
      if (i % 2 === 0) { out += esc(part); return; }
      if (maskOnly) { out += '<span class="blank" style="border-style:dotted;pointer-events:none">＿＿＿</span>'; return; }
      var isOpen = revealAll || !!open[bi];
      out += '<button type="button" class="blank' + (isOpen ? ' open' : '') + '" data-action="blank" data-bi="' + bi + '" aria-label="' + (isOpen ? '정답 가리기' : '가리개 열어 정답 보기') + '">' + (isOpen ? esc(part) : '••••') + '</button>';
      bi++;
    });
    return out;
  }
  function keywordChips(keywords, hits) {
    return '<div class="kw-chips">' + keywords.map(function (k, i) {
      var cls = hits ? (hits[i] ? ' hit' : '') : '';
      return '<span class="kw-chip' + cls + '">' + (hits && hits[i] ? '✓ ' : '') + esc(k) + '</span>';
    }).join('') + '</div>';
  }
  function normalizeText(s) {
    return String(s || '').toLowerCase().replace(/[\s,.;:!?~·'"“”‘’()\[\]{}\-—_/\\]/g, '');
  }
  function keywordHits(text, keywords) {
    var n = normalizeText(text);
    return keywords.map(function (k) { return n.indexOf(normalizeText(k)) >= 0; });
  }

  function viewSafety() {
    var ui = S.safety;
    var accent = 'var(--c-safety)', soft = 'var(--c-safety-soft)';
    var list = safetyFiltered();
    var revN = reviewCardList().length;
    var segs = [
      { id: 'cards', label: '빈칸 암기' },
      { id: 'self', label: '셀프 채점' },
      { id: 'review', label: '다시 보기', n: revN }
    ];
    var html = '<div class="subject-head" style="--accent:' + accent + ';--accent-soft:' + soft + '">' +
      '<span class="subject-icon" aria-hidden="true">' + D.safety.icon + '</span>' +
      '<div><h1>' + esc(D.safety.name) + '</h1><p>' + esc(D.safety.sub) + '</p></div>' +
    '</div>' + segHtml(segs, ui.seg, accent);

    if (ui.seg === 'review') return html + safetyReviewList(accent);

    /* 분류 칩 */
    html += '<div class="chips" style="--accent:' + accent + '">' +
      '<button type="button" class="chip' + (ui.cat === 'all' ? ' active' : '') + '" data-action="safety-cat" data-cat="all">전체<span class="chip-n">' + D.safety.items.length + '</span></button>' +
      D.safety.categories.map(function (c) {
        var n = D.safety.items.filter(function (it) { return it.cat === c.id; }).length;
        return '<button type="button" class="chip' + (ui.cat === c.id ? ' active' : '') + '" data-action="safety-cat" data-cat="' + c.id + '">' + esc(c.name) + '<span class="chip-n">' + n + '</span></button>';
      }).join('') + '</div>';

    if (!list.length) return html + '<div class="empty">이 분류에는 카드가 없어요.</div>';
    ui.idx = clamp(ui.idx, 0, list.length - 1);
    var item = list[ui.idx];
    var e = safeEntry(item.id);
    var p = safetyProgress();
    var statusHtml = e.status === 'known' ? '<span class="status-dot known">✓ 외웠음</span>'
      : e.status === 'review' ? '<span class="status-dot review">↻ 다시 보기</span>' : '';

    html += '<div class="section"><div class="quiz-meta">' +
      '<span class="small muted">' + (ui.idx + 1) + ' / ' + list.length + ' · 전체 ' + p.done + '/' + p.total + ' 외웠음</span>' +
      '<div style="display:flex;align-items:center;gap:4px">' + statusHtml +
        '<button type="button" class="icon-star' + (e.fav ? ' on' : '') + '" data-action="safe-fav" data-id="' + item.id + '" aria-label="즐겨찾기" aria-pressed="' + (!!e.fav) + '">' + (e.fav ? '★' : '☆') + '</button>' +
      '</div>' +
    '</div>' + progressBar(Math.round(ui.idx * 100 / list.length), accent) + '</div>';

    if (ui.seg === 'cards') {
      var showAns = ui.revealAll;
      html += '<article class="card safety-card section" style="--accent:' + accent + '">' +
        '<div class="quiz-meta"><span class="tag">' + esc(safetyCatName[item.cat]) + '</span></div>' +
        '<h2 class="s-title">' + esc(item.title) + '</h2>' +
        '<div class="blank-prompt">' + renderPrompt(item.prompt, ui.open, ui.revealAll, false) + '</div>' +
        '<div class="answer-box"' + (showAns ? '' : ' hidden') + '><b>모범 답안</b>' + esc(item.model) + keywordChips(item.keywords) +
          (item.tip ? '<div class="tip-line">💡 ' + esc(item.tip) + '</div>' : '') +
        '</div>' +
        '<div class="card-foot">' +
          '<button type="button" class="btn secondary small" data-action="reveal-all">' + (ui.revealAll ? '정답 가리기' : '정답 전체 보기') + '</button>' +
        '</div>' +
        '<div class="card-foot">' +
          '<button type="button" class="btn warn" data-action="mark-review">↻ 다시 보기</button>' +
          '<button type="button" class="btn ok" data-action="mark-known">✓ 외웠음</button>' +
        '</div>' +
        '<div class="pager-row">' +
          '<button type="button" class="pager-btn" data-action="safety-prev">← 이전</button>' +
          '<span class="small muted">가리개를 누르면 그 빈칸만 열려요</span>' +
          '<button type="button" class="pager-btn" data-action="safety-next">다음 →</button>' +
        '</div>' +
      '</article>';
    } else {
      /* 셀프 채점 */
      var hits = ui.selfHits;
      var hitCount = hits ? hits.filter(Boolean).length : 0;
      html += '<article class="card safety-card section" style="--accent:' + accent + '">' +
        '<div class="quiz-meta"><span class="tag">' + esc(safetyCatName[item.cat]) + ' · 필답형</span><span class="small muted">' + item.keywords.length + '개 키워드</span></div>' +
        '<h2 class="s-title">' + esc(item.title) + '</h2>' +
        '<div class="blank-prompt" style="line-height:1.9;font-size:15.5px">' + renderPrompt(item.prompt, {}, false, true) + '</div>' +
        '<div class="self-area">' +
          '<textarea id="selfText" rows="3" placeholder="머릿속 답안을 키워드 위주로 적어 보세요. (비워도 정답 비교는 돼요)" aria-label="내 답안">' + esc(ui.selfText) + '</textarea>' +
          '<p class="self-guide">키워드가 얼마나 기억났는지 채점해요. 맞았으면 O, 아니면 X를 눌러 다음 카드로 넘어가요.</p>' +
        '</div>';
      if (!ui.selfChecked) {
        html += '<div class="quiz-actions"><button type="button" class="btn accent" data-action="self-check">정답과 비교 →</button></div>';
      } else {
        html += '<div class="answer-box"><b>모범 답안 · 키워드 ' + hitCount + '/' + item.keywords.length + ' 일치</b>' + esc(item.model) + keywordChips(item.keywords, hits) +
          (item.tip ? '<div class="tip-line">💡 ' + esc(item.tip) + '</div>' : '') + '</div>' +
          '<div class="card-foot">' +
            '<button type="button" class="btn secondary" data-action="self-reset">다시 쓰기</button>' +
          '</div>' +
          '<div class="card-foot">' +
            '<button type="button" class="btn warn" data-action="self-bad">✗ 틀렸어요</button>' +
            '<button type="button" class="btn ok" data-action="self-ok">✓ 맞았어요</button>' +
          '</div>';
      }
      html += '<div class="pager-row">' +
          '<button type="button" class="pager-btn" data-action="safety-prev">← 이전</button>' +
          '<span class="small muted">' + (ui.idx + 1) + ' / ' + list.length + '</span>' +
          '<button type="button" class="pager-btn" data-action="safety-next">다음 →</button>' +
        '</div>' +
      '</article>';
    }
    return html;
  }

  function safetyReviewList(accent) {
    var items = reviewCardList();
    if (!items.length) {
      return '<div class="empty"><span class="e-icon" aria-hidden="true">✨</span>다시 볼 카드가 없어요.<br>암기 카드에서 ‘다시 보기’를 누른 카드가 여기에 모여요.</div>';
    }
    var html = '<div class="card-soft small muted section" style="margin-top:12px">‘다시 보기’로 표시한 카드 ' + items.length + '세트예요. 외우면 <b>외웠음</b>을 눌러 정리해요.</div>' +
      '<div class="section" style="display:grid;gap:10px;--accent:' + accent + '">';
    items.forEach(function (it) {
      html += '<article class="card">' +
        '<div class="review-item">' +
          '<div class="ri-body">' +
            '<span class="tag">' + esc(safetyCatName[it.cat]) + '</span>' +
            '<p class="ri-text">' + esc(it.title) + '</p>' +
            '<p class="ri-sub">' + esc(it.model) + '</p>' +
            '<div class="wi-actions">' +
              '<button type="button" class="btn secondary small" data-action="review-one-safe" data-id="' + it.id + '">카드로 복습</button>' +
              '<button type="button" class="btn ok small" data-action="review-safe-known" data-id="' + it.id + '">외웠음</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    });
    html += '</div>';
    return html;
  }

  /* 세션 안의 안전 카드(복습 세션용) */
  function sessSafetyCard(sess, item, accent) {
    var it = safetyMap[item.id];
    if (!it) return '';
    var e = safeEntry(it.id);
    var showAns = sess.revealAll;
    return '<article class="card safety-card" style="--accent:' + accent + '">' +
      '<div class="quiz-meta"><span class="tag">' + esc(safetyCatName[it.cat]) + '</span>' +
        '<button type="button" class="icon-star' + (e.fav ? ' on' : '') + '" data-action="safe-fav" data-id="' + it.id + '" aria-label="즐겨찾기">' + (e.fav ? '★' : '☆') + '</button>' +
      '</div>' +
      '<h2 class="s-title">' + esc(it.title) + '</h2>' +
      '<div class="blank-prompt">' + renderPrompt(it.prompt, sess.open, sess.revealAll, false) + '</div>' +
      '<div class="answer-box"' + (showAns ? '' : ' hidden') + '><b>모범 답안</b>' + esc(it.model) + keywordChips(it.keywords) + '</div>' +
      '<div class="card-foot"><button type="button" class="btn secondary small" data-action="reveal-all">' + (sess.revealAll ? '정답 가리기' : '정답 전체 보기') + '</button></div>' +
      '<div class="card-foot">' +
        '<button type="button" class="btn warn" data-action="sess-safe-mark" data-status="review">↻ 다시 보기</button>' +
        '<button type="button" class="btn ok" data-action="sess-safe-mark" data-status="known">✓ 외웠음</button>' +
      '</div>' +
      '<div class="quiz-actions"><button type="button" class="btn secondary" data-action="session-next">다음 →</button></div>' +
    '</article>';
  }

  /* ───────────────────────── 중국어 ───────────────────────── */
  function viewZh() {
    var ui = S.zh;
    var accent = 'var(--c-zh)', soft = 'var(--c-zh-soft)';
    var segs = [
      { id: 'today', label: '오늘의 5문장' },
      { id: 'guide', label: '성조·발음 가이드' },
      { id: 'all', label: '전체 ' + zhTotal + '문장' }
    ];
    var html = '<div class="subject-head" style="--accent:' + accent + ';--accent-soft:' + soft + '">' +
      '<span class="subject-icon" aria-hidden="true">' + D.zh.icon + '</span>' +
      '<div><h1>' + esc(D.zh.name) + '</h1><p>' + esc(D.zh.sub) + '</p></div>' +
    '</div>' + segHtml(segs, ui.seg, accent);

    if (ui.seg === 'guide') return html + zhGuide();
    if (ui.seg === 'all') return html + zhAll();
    return html + zhToday();
  }

  function zhDayDone(day) {
    var done = 0;
    day.items.forEach(function (it) { var e = state.zh[it.id]; if (e && e.known) done++; });
    return done;
  }
  function zhDayTabs(active) {
    return '<div class="day-tabs" style="margin-top:12px">' + D.zh.days.map(function (d, i) {
      var n = zhDayDone(d);
      var cls = 'day-tab' + (i + 1 === active ? ' active' : '') + (n === d.items.length ? ' done' : '');
      return '<button type="button" class="' + cls + '" data-action="zh-day" data-day="' + (i + 1) + '"><b>Day ' + (i + 1) + '</b><span>' + n + '/' + d.items.length + '</span></button>';
    }).join('') + '</div>';
  }

  function sentenceCard(it) {
    var e = zhEntry(it.id);
    return '<article class="card sentence-card" data-sid="' + it.id + '">' +
      '<div class="sentence-top">' +
        '<div>' +
          '<div class="s-zh" lang="zh-CN">' + esc(it.zh) + '</div>' +
          '<div class="s-pinyin">' + esc(it.pinyin) + '</div>' +
          '<div class="s-ko">한글 발음 힌트 · [' + esc(it.ko) + ']</div>' +
          '<div class="s-mean">' + esc(it.meaning) + '</div>' +
        '</div>' +
        '<button type="button" class="icon-star' + (e.fav ? ' on' : '') + '" data-action="zh-fav" data-id="' + it.id + '" aria-label="즐겨찾기" aria-pressed="' + (!!e.fav) + '">' + (e.fav ? '★' : '☆') + '</button>' +
      '</div>' +
      (it.tip ? '<div class="s-tip">💡 ' + esc(it.tip) + '</div>' : '') +
      '<div class="s-foot">' +
        '<button type="button" class="speak-btn" data-action="speak" data-text="' + esc(it.zh) + '" aria-label="중국어 듣기">🔊 듣기</button>' +
        '<button type="button" class="known-btn' + (e.known ? ' on' : '') + '" data-action="zh-known" data-id="' + it.id + '">' + (e.known ? '✓ 외웠음' : '외웠음으로 표시') + '</button>' +
      '</div>' +
    '</article>';
  }

  function zhToday() {
    var dayIdx = clamp((S.zh.day || 1) - 1, 0, D.zh.days.length - 1);
    var day = D.zh.days[dayIdx];
    var done = zhDayDone(day);
    var p = zhProgress();
    var html = zhDayTabs(dayIdx + 1);
    html += '<div class="day-head"><div><strong>Day ' + (dayIdx + 1) + ' · ' + esc(day.title) + '</strong><div class="small muted">' + done + '/' + day.items.length + ' 외웠음 · 전체 ' + p.done + '/' + p.total + '</div></div>' +
      '<span class="tag" style="--accent:var(--c-zh);--accent-soft:var(--c-zh-soft)">하루 5문장</span></div>';
    html += '<div style="display:grid;gap:10px">' + day.items.map(sentenceCard).join('') + '</div>';
    html += '<div class="btn-row section">' +
      '<button type="button" class="btn secondary" data-action="zh-prev-day">← 이전 날</button>' +
      '<button type="button" class="btn accent" data-action="zh-next-day">' + (dayIdx >= D.zh.days.length - 1 ? 'Day 1로 →' : '다음 날 5문장 →') + '</button>' +
    '</div>';
    return html;
  }

  function zhGuide() {
    var html = '<section class="section"><div class="section-head"><h2>성조 한눈에 보기</h2><span class="small muted">탭해서 들어 보세요</span></div><div class="tone-grid">';
    D.zh.tones.forEach(function (t) {
      html += '<article class="tone-card">' +
        '<div class="tone-mark">' + t.mark + '<small>' + esc(t.n) + '</small></div>' +
        '<div class="tone-body">' +
          '<strong>' + esc(t.name) + '</strong>' +
          '<p class="tone-ex"><span lang="zh-CN">' + esc(t.zh) + '</span> <em>' + esc(t.pinyin) + '</em> · ' + esc(t.ko) + ' · ' + esc(t.meaning) + '</p>' +
          '<p class="tone-tip">' + esc(t.tip) + '</p>' +
        '</div>' +
        '<button type="button" class="speak-btn" data-action="speak" data-text="' + esc(t.zh) + '" aria-label="듣기">🔊</button>' +
      '</article>';
    });
    html += '</div></section>';

    D.zh.guide.forEach(function (g) {
      html += '<section class="card section">' +
        '<h3 class="h2" style="margin-bottom:10px">' + esc(g.title) + '</h3>';
      g.items.forEach(function (it) {
        html += '<div class="guide-item">' +
          '<div class="gi-body">' +
            '<span class="gi-zh" lang="zh-CN">' + esc(it.zh) + '</span><span class="gi-py">' + esc(it.pinyin) + '</span>' +
            '<span class="gi-ko">[' + esc(it.ko) + '] ' + esc(it.meaning) + '</span>' +
            '<span class="gi-note">' + esc(it.note) + '</span>' +
          '</div>' +
          '<button type="button" class="speak-btn" data-action="speak" data-text="' + esc(it.zh) + '" aria-label="듣기">🔊</button>' +
        '</div>';
      });
      html += '</section>';
    });
    return html;
  }

  function zhAll() {
    var html = '<div class="section" style="display:grid;gap:10px">';
    D.zh.days.forEach(function (d, i) {
      var n = zhDayDone(d);
      html += '<details class="card day-block"' + (i === 0 ? ' open' : '') + '>' +
        '<summary><div><strong>Day ' + (i + 1) + ' · ' + esc(d.title) + '</strong></div><span>' + n + '/' + d.items.length + ' 외웠음</span></summary>' +
        '<div class="day-items">' + d.items.map(sentenceCard).join('') + '</div>' +
      '</details>';
    });
    html += '</div>';
    return html;
  }

  /* 보관함(복습 세션) 안의 중국어 카드 */
  function sessZhCard(sess, item, accent) {
    var it = zhMap[item.id];
    if (!it) return '';
    var e = zhEntry(it.id);
    return '<article class="card sentence-card">' +
      '<div class="sentence-top">' +
        '<div>' +
          '<div class="s-zh" lang="zh-CN">' + esc(it.zh) + '</div>' +
          '<div class="s-pinyin">' + esc(it.pinyin) + '</div>' +
          '<div class="s-ko">한글 발음 힌트 · [' + esc(it.ko) + ']</div>' +
          '<div class="s-mean">' + esc(it.meaning) + '</div>' +
        '</div>' +
        '<button type="button" class="icon-star' + (e.fav ? ' on' : '') + '" data-action="zh-fav" data-id="' + it.id + '" aria-label="즐겨찾기">' + (e.fav ? '★' : '☆') + '</button>' +
      '</div>' +
      (it.tip ? '<div class="s-tip">💡 ' + esc(it.tip) + '</div>' : '') +
      '<div class="s-foot">' +
        '<button type="button" class="speak-btn" data-action="speak" data-text="' + esc(it.zh) + '" aria-label="중국어 듣기">🔊 듣기</button>' +
        '<button type="button" class="known-btn' + (e.known ? ' on' : '') + '" data-action="zh-known" data-id="' + it.id + '">' + (e.known ? '✓ 외웠음' : '외웠음으로 표시') + '</button>' +
      '</div>' +
      '<div class="quiz-actions"><button type="button" class="btn secondary" data-action="session-next">다음 →</button></div>' +
    '</article>';
  }

  /* ───────────────────────── 보관함(오답·즐겨찾기) ───────────────────────── */
  function viewReview() {
    if (S.review.session) {
      var cfg = { accent: 'var(--brand)', subject: null };
      var top = '<div class="subject-head"><span class="subject-icon" style="background:var(--brand-soft)" aria-hidden="true">⏱️</span><div><h1>' + esc(S.review.session.title || '5분 복습') + '</h1><p>틀린 문제·다시 볼 카드·즐겨찾기를 모아서 봐요</p></div></div>';
      return top + renderSession(S.review.session, cfg);
    }
    var wrongs = wrongQuestionList();
    var cards = reviewCardList();
    var favs = favCollections();
    var favN = favs.qs.length + favs.cards.length + favs.sens.length;
    var html = '<div class="subject-head"><span class="subject-icon" style="background:var(--brand-soft)" aria-hidden="true">🗂️</span><div><h1>보관함</h1><p>오답노트 & 즐겨찾기 모아보기</p></div></div>';

    html += '<section class="card review-hero">' +
      '<h2>⏱️ 5분 복습</h2>' +
      '<p>오답 문제·다시 볼 카드·즐겨찾기를 최대 10개 골라 한 번에 복습해요.</p>' +
      '<div class="review-nums">' +
        '<div><b>' + wrongs.length + '</b><span>오답 문제</span></div>' +
        '<div><b>' + cards.length + '</b><span>다시 볼 카드</span></div>' +
        '<div><b>' + favN + '</b><span>즐겨찾기</span></div>' +
      '</div>' +
      '<button type="button" class="btn block" data-action="start-review">5분 복습 시작</button>' +
    '</section>';

    html += '<div class="chips section" style="--accent:var(--brand)">' +
      reviewFilterChip('all', '전체', wrongs.length + cards.length + favN) +
      reviewFilterChip('wrong', '오답 문제', wrongs.length) +
      reviewFilterChip('cards', '다시 볼 카드', cards.length) +
      reviewFilterChip('fav', '즐겨찾기', favN) +
    '</div>';

    var f = S.review.filter;
    var body = '';
    if (f === 'all' || f === 'wrong') {
      if (wrongs.length) {
        body += '<div class="section-head" style="margin-top:16px"><h2>오답 문제</h2><span class="small muted">' + wrongs.length + '문항</span></div><div style="display:grid;gap:10px">';
        wrongs.forEach(function (w) { body += wrongRow(w); });
        body += '</div>';
      } else if (f === 'wrong') {
        body += '<div class="empty"><span class="e-icon" aria-hidden="true">🎉</span>오답 문제가 없어요.</div>';
      }
    }
    if (f === 'all' || f === 'cards') {
      if (cards.length) {
        body += '<div class="section-head" style="margin-top:16px"><h2>다시 볼 카드</h2><span class="small muted">' + cards.length + '세트</span></div><div style="display:grid;gap:10px">';
        cards.forEach(function (it) { body += reviewCardRow(it); });
        body += '</div>';
      } else if (f === 'cards') {
        body += '<div class="empty"><span class="e-icon" aria-hidden="true">✨</span>다시 볼 카드가 없어요.</div>';
      }
    }
    if (f === 'all' || f === 'fav') {
      if (favN) {
        body += '<div class="section-head" style="margin-top:16px"><h2>즐겨찾기</h2><span class="small muted">' + favN + '개</span></div><div style="display:grid;gap:10px">';
        favs.qs.forEach(function (fq) { body += favQRow(fq); });
        favs.cards.forEach(function (it) { body += favSafeRow(it); });
        favs.sens.forEach(function (it) { body += favZhRow(it); });
        body += '</div>';
      } else if (f === 'fav') {
        body += '<div class="empty"><span class="e-icon" aria-hidden="true">☆</span>즐겨찾기한 항목이 없어요.<br>문제·카드·문장의 ☆를 누르면 여기에 모여요.</div>';
      }
    }
    if (f === 'all' && !wrongs.length && !cards.length && !favN) {
      body += '<div class="empty"><span class="e-icon" aria-hidden="true">📝</span>아직 모아 둔 항목이 없어요.<br>문제를 풀거나 카드를 ‘외웠음/다시 보기’로 표시해 보세요.</div>';
    }
    return html + body;
  }
  function reviewFilterChip(id, label, n) {
    return '<button type="button" class="chip' + (S.review.filter === id ? ' active' : '') + '" data-action="review-filter" data-filter="' + id + '">' + label + '<span class="chip-n">' + n + '</span></button>';
  }
  function wrongRow(w) {
    return '<article class="card"><div class="review-item"><div class="ri-body">' +
      '<span class="tag" style="--accent:' + (w.subject === 'history' ? 'var(--c-history)' : 'var(--c-arch)') + ';--accent-soft:' + (w.subject === 'history' ? 'var(--c-history-soft)' : 'var(--c-arch-soft)') + '">' + (w.subject === 'history' ? '🏛️ 한국사' : '🏗️ 건축') + ' · ' + esc(qScope(w.subject, w.q)) + '</span>' +
      '<p class="ri-text">' + esc(w.q.q) + '</p>' +
      '<p class="ri-sub">' + w.count + '번 틀림</p>' +
      '<div class="wi-actions"><button type="button" class="btn secondary small" data-action="review-one-q" data-subject="' + w.subject + '" data-id="' + w.q.id + '">다시 풀기</button></div>' +
    '</div></div></article>';
  }
  function reviewCardRow(it) {
    return '<article class="card"><div class="review-item"><div class="ri-body">' +
      '<span class="tag" style="--accent:var(--c-safety);--accent-soft:var(--c-safety-soft)">🦺 ' + esc(safetyCatName[it.cat]) + '</span>' +
      '<p class="ri-text">' + esc(it.title) + '</p>' +
      '<div class="wi-actions">' +
        '<button type="button" class="btn secondary small" data-action="review-one-safe" data-id="' + it.id + '">카드로 복습</button>' +
        '<button type="button" class="btn ok small" data-action="review-safe-known" data-id="' + it.id + '">외웠음</button>' +
      '</div>' +
    '</div></div></article>';
  }
  function favQRow(fq) {
    return '<article class="card"><div class="review-item"><div class="ri-body">' +
      '<span class="tag" style="--accent:' + (fq.subject === 'history' ? 'var(--c-history)' : 'var(--c-arch)') + ';--accent-soft:' + (fq.subject === 'history' ? 'var(--c-history-soft)' : 'var(--c-arch-soft)') + '">' + (fq.subject === 'history' ? '🏛️ 한국사' : '🏗️ 건축') + ' · ' + esc(qScope(fq.subject, fq.q)) + '</span>' +
      '<p class="ri-text">' + esc(fq.q.q) + '</p>' +
      '<div class="wi-actions"><button type="button" class="btn secondary small" data-action="review-one-q" data-subject="' + fq.subject + '" data-id="' + fq.q.id + '">풀어 보기</button></div>' +
    '</div></div></article>';
  }
  function favSafeRow(it) {
    return '<article class="card"><div class="review-item"><div class="ri-body">' +
      '<span class="tag" style="--accent:var(--c-safety);--accent-soft:var(--c-safety-soft)">🦺 ' + esc(safetyCatName[it.cat]) + ' · 즐겨찾기</span>' +
      '<p class="ri-text">' + esc(it.title) + '</p>' +
      '<div class="wi-actions"><button type="button" class="btn secondary small" data-action="review-one-safe" data-id="' + it.id + '">카드로 복습</button></div>' +
    '</div></div></article>';
  }
  function favZhRow(it) {
    return '<article class="card"><div class="review-item"><div class="ri-body">' +
      '<span class="tag" style="--accent:var(--c-zh);--accent-soft:var(--c-zh-soft)">🀄 중국어 · 즐겨찾기</span>' +
      '<p class="ri-text"><span lang="zh-CN" style="font-family:var(--font-zh);font-size:16px">' + esc(it.zh) + '</span> <span class="small muted">' + esc(it.pinyin) + '</span></p>' +
      '<p class="ri-sub">' + esc(it.meaning) + '</p>' +
      '<div class="wi-actions">' +
        '<button type="button" class="speak-btn" style="min-height:38px;padding:6px 12px" data-action="speak" data-text="' + esc(it.zh) + '">🔊 듣기</button>' +
        '<button type="button" class="btn secondary small" data-action="review-one-zh" data-id="' + it.id + '">카드로 보기</button>' +
      '</div>' +
    '</div></div></article>';
  }

  function startReviewSession(items, title) {
    if (!items.length) { toast('복습할 항목이 없어요. 먼저 문제를 풀거나 카드를 표시해 보세요.'); return; }
    S.review.session = newSession(items.slice(0, 10), { kind: 'review', title: title || '5분 복습' });
    if (S.tab !== 'review') { S.tab = 'review'; location.hash = '#/review'; }
    paint('top');
  }
  function buildReviewMix() {
    var items = [];
    var seen = {};
    function add(it, key) { if (seen[key] || items.length >= 10) return; seen[key] = true; items.push(it); }
    wrongQuestionList().forEach(function (w) { add({ type: 'q', subject: w.subject, id: w.q.id }, 'q:' + w.subject + ':' + w.q.id); });
    var wrongCap = Math.min(4, items.length);
    items = items.slice(0, wrongCap); seen = {}; items.forEach(function (i) { seen[i.type + ':' + (i.subject || '') + ':' + i.id] = true; });
    reviewCardList().slice(0, 3).forEach(function (it) { add({ type: 'safe', id: it.id }, 'safe:' + it.id); });
    var favs = favCollections();
    favs.sens.slice(0, 2).forEach(function (it) { add({ type: 'zh', id: it.id }, 'zh:' + it.id); });
    favs.cards.forEach(function (it) { add({ type: 'safe', id: it.id }, 'safe:' + it.id); });
    favs.qs.forEach(function (f) { add({ type: 'q', subject: f.subject, id: f.q.id }, 'q:' + f.subject + ':' + f.q.id); });
    return items;
  }

  /* ───────────────────────── 라우팅·그리기 ───────────────────────── */
  function currentTab() {
    var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return TABS.indexOf(h) >= 0 ? h : 'home';
  }
  function render() {
    var tab = S.tab;
    $$('#tabbar .tab-btn').forEach(function (a) { a.classList.toggle('active', a.dataset.tab === tab); });
    var sn = $('#streakNum'); if (sn) sn.textContent = state.streak.count || 0;
    var view = $('#view');
    var html = '';
    if (tab === 'home') html = viewHome();
    else if (tab === 'history') html = viewQuizSubject('history');
    else if (tab === 'arch') html = viewQuizSubject('arch');
    else if (tab === 'safety') html = viewSafety();
    else if (tab === 'zh') html = viewZh();
    else if (tab === 'review') html = viewReview();
    view.innerHTML = html;
  }
  function paint(mode) {
    var y = window.scrollY;
    render();
    if (mode === 'top') window.scrollTo(0, 0);
    else if (mode === 'keep') window.scrollTo(0, y);
  }
  function onRoute() {
    S.tab = currentTab();
    state.ui.lastTab = S.tab;
    render();
    window.scrollTo(0, 0);
  }

  /* ───────────────────────── 동작 처리 ───────────────────────── */
  function handleAnswer(val) {
    var sess = currentSession();
    if (!sess || sess.done) return;
    var item = sess.items[sess.idx];
    if (!item || item.type !== 'q' || sess.picked !== undefined) return;
    var q = getQ(item.subject, item.id);
    if (!q) return;
    var picked = q.type === 'ox' ? (val === true || val === 1 || val === '1') : Number(val);
    sess.picked = picked;
    var correct = picked === q.answer;
    if (correct) sess.scored++;
    else sess.missed.push({ type: 'q', subject: item.subject, id: item.id });

    var e = qEntry(item.subject, item.id);
    e.tries = (e.tries || 0) + 1;
    e.last = kstDate();
    e.lastOk = correct;
    var graduated = false;
    if (correct) {
      e.ok = (e.ok || 0) + 1;
      if (state.wrong[item.subject][item.id]) {
        delete state.wrong[item.subject][item.id];
        sess.graduated = (sess.graduated || 0) + 1;
        graduated = true;
      }
    } else {
      var w = state.wrong[item.subject][item.id] || { count: 0, first: kstDate() };
      w.count = (w.count || 0) + 1;
      w.last = kstDate();
      state.wrong[item.subject][item.id] = w;
    }
    touch('q');
    paint('keep');
    if (graduated) toast('오답노트에서 졸업! 🎉');
  }

  function sessionNext() {
    var sess = currentSession();
    if (!sess) return;
    if (sess.idx >= sess.items.length - 1) {
      sess.done = true;
      sess.picked = undefined;
    } else {
      sess.idx++;
      sess.picked = undefined;
      sess.open = {};
      sess.revealAll = false;
      sess.selfChecked = false;
      sess.selfText = '';
      sess.selfHits = null;
    }
    paint('top');
  }

  function restartWith(items, source, kind, subject, title) {
    var ns = newSession(items, { kind: kind || 'quiz', subject: subject || null, source: source || 'all', title: title || '' });
    if (kind === 'review') S.review.session = ns;
    else if (subject === 'history') S.history.session = ns;
    else if (subject === 'arch') S.arch.session = ns;
    paint('top');
  }

  function markSafety(id, status) {
    var s = safeEntry(id);
    var was = s.status;
    s.status = status;
    s.last = kstDate();
    s.tries = (s.tries || 0) + 1;
    if (status === 'known' && was !== 'known') touch('cards'); else touch(null);
    save();
  }

  function safetyAdvance(dir) {
    var list = safetyFiltered();
    if (!list.length) return;
    S.safety.idx = (S.safety.idx + dir + list.length) % list.length;
    S.safety.open = {};
    S.safety.revealAll = false;
    S.safety.selfChecked = false;
    S.safety.selfText = '';
    S.safety.selfHits = null;
    paint('top');
  }

  function onClick(ev) {
    var el = ev.target.closest ? ev.target.closest('[data-action],[data-nav]') : null;
    if (!el) return;
    if (el.dataset.nav) {
      ev.preventDefault();
      var target = el.dataset.nav;
      if (location.hash === '#/' + target) onRoute(); else location.hash = '#/' + target;
      return;
    }
    var action = el.dataset.action;
    if (!action) return;

    switch (action) {
      case 'seg': {
        var t = S.tab;
        if (t === 'history' || t === 'arch') {
          S[t].seg = el.dataset.seg;
          if (el.dataset.seg !== 'quiz') S[t].session = null;
        } else if (t === 'safety') {
          S.safety.seg = el.dataset.seg;
          S.safety.open = {};
          S.safety.revealAll = false;
          S.safety.selfChecked = false;
          S.safety.selfText = '';
          S.safety.selfHits = null;
        } else if (t === 'zh') {
          S.zh.seg = el.dataset.seg;
        }
        paint('top');
        break;
      }
      case 'arch-card-subject': {
        S.arch.cardSubject = el.dataset.subject;
        paint('keep');
        break;
      }
      case 'start-quiz': {
        startQuizSession(S.tab === 'arch' ? 'arch' : 'history', el.dataset.filter || 'all', 'filter');
        break;
      }
      case 'start-wrong-all': {
        startQuizSession(S.tab === 'arch' ? 'arch' : 'history', null, 'wrong');
        break;
      }
      case 'start-quiz-one': {
        startQuizSession(S.tab === 'arch' ? 'arch' : 'history', el.dataset.id, 'one');
        break;
      }
      case 'exit-session': {
        if (S.tab === 'review') S.review.session = null;
        else if (S.tab === 'history') S.history.session = null;
        else if (S.tab === 'arch') S.arch.session = null;
        paint('top');
        break;
      }
      case 'answer': {
        handleAnswer(el.dataset.val);
        break;
      }
      case 'session-next': {
        sessionNext();
        break;
      }
      case 'retry-missed': {
        var sess = currentSession();
        if (!sess) return;
        var items = sess.missed.slice();
        if (!items.length) return;
        restartWith(items, sess.source, sess.kind, sess.subject, sess.kind === 'review' ? '틀린 문제 다시 보기' : '틀린 문제 다시 풀기');
        break;
      }
      case 'restart-session': {
        var s2 = currentSession();
        if (!s2) return;
        restartWith(s2.items.slice(), s2.source, s2.kind, s2.subject, s2.title);
        break;
      }
      case 'goto-wrong': {
        var sub0 = S.tab === 'arch' ? 'arch' : S.tab === 'history' ? 'history' : null;
        if (sub0) { S[sub0].seg = 'wrong'; S[sub0].session = null; paint('top'); }
        else { S.review.filter = 'wrong'; paint('top'); }
        break;
      }
      case 'fav-item': {
        var s3 = currentSession();
        if (!s3 || s3.done) return;
        var it = s3.items[s3.idx];
        if (!it) return;
        if (it.type === 'q') {
          var qe = qEntry(it.subject, it.id);
          qe.fav = !qe.fav;
          save(); paint('keep'); toast(qe.fav ? '즐겨찾기에 담았어요 ★' : '즐겨찾기에서 뺐어요');
        } else if (it.type === 'safe') {
          var se = safeEntry(it.id); se.fav = !se.fav; save(); paint('keep'); toast(se.fav ? '즐겨찾기에 담았어요 ★' : '즐겨찾기에서 뺐어요');
        } else if (it.type === 'zh') {
          var ze = zhEntry(it.id); ze.fav = !ze.fav; save(); paint('keep'); toast(ze.fav ? '즐겨찾기에 담았어요 ★' : '즐겨찾기에서 뺐어요');
        }
        break;
      }
      case 'blank': {
        var bi = Number(el.dataset.bi);
        if (S.tab === 'review' && S.review.session) {
          var rs = S.review.session;
          rs.open = rs.open || {};
          rs.open[bi] = !rs.open[bi];
        } else {
          S.safety.open[bi] = !S.safety.open[bi];
        }
        paint('keep');
        break;
      }
      case 'reveal-all': {
        if (S.tab === 'review' && S.review.session) {
          var rs2 = S.review.session;
          rs2.revealAll = !rs2.revealAll;
        } else {
          S.safety.revealAll = !S.safety.revealAll;
        }
        paint('keep');
        break;
      }
      case 'safety-cat': {
        S.safety.cat = el.dataset.cat;
        S.safety.idx = 0;
        S.safety.open = {};
        S.safety.revealAll = false;
        S.safety.selfChecked = false;
        S.safety.selfText = '';
        S.safety.selfHits = null;
        paint('top');
        break;
      }
      case 'safety-prev': safetyAdvance(-1); break;
      case 'safety-next': safetyAdvance(1); break;
      case 'mark-known': {
        var list = safetyFiltered();
        var item = list[clamp(S.safety.idx, 0, list.length - 1)];
        if (!item) return;
        markSafety(item.id, 'known');
        toast('외웠어요 ✓ 다음 카드로');
        safetyAdvance(1);
        break;
      }
      case 'mark-review': {
        var list2 = safetyFiltered();
        var item2 = list2[clamp(S.safety.idx, 0, list2.length - 1)];
        if (!item2) return;
        markSafety(item2.id, 'review');
        toast('다시 볼 카드에 담았어요');
        safetyAdvance(1);
        break;
      }
      case 'safe-fav': {
        var s = safeEntry(el.dataset.id);
        s.fav = !s.fav;
        save(); paint('keep');
        toast(s.fav ? '즐겨찾기에 담았어요 ★' : '즐겨찾기에서 뺐어요');
        break;
      }
      case 'self-check': {
        var ta = $('#selfText');
        var text = ta ? ta.value : '';
        var list3 = safetyFiltered();
        var item3 = list3[clamp(S.safety.idx, 0, list3.length - 1)];
        if (!item3) return;
        S.safety.selfText = text;
        S.safety.selfHits = keywordHits(text, item3.keywords);
        S.safety.selfChecked = true;
        paint('keep');
        break;
      }
      case 'self-reset': {
        S.safety.selfChecked = false;
        S.safety.selfHits = null;
        paint('keep');
        break;
      }
      case 'self-ok':
      case 'self-bad': {
        var list4 = safetyFiltered();
        var item4 = list4[clamp(S.safety.idx, 0, list4.length - 1)];
        if (!item4) return;
        var st = action === 'self-ok' ? 'known' : 'review';
        markSafety(item4.id, st);
        toast(st === 'known' ? '맞았어요 ✓ 다음 카드로' : '다시 볼 카드에 담았어요');
        safetyAdvance(1);
        break;
      }
      case 'sess-safe-mark': {
        var rs3 = S.review.session;
        if (!rs3 || rs3.done) return;
        var sit = rs3.items[rs3.idx];
        if (!sit || sit.type !== 'safe') return;
        var status = el.dataset.status;
        markSafety(sit.id, status);
        toast(status === 'known' ? '외웠어요 ✓' : '다시 볼 카드에 담았어요');
        sessionNext();
        break;
      }
      case 'zh-day': {
        var day = clamp(Number(el.dataset.day) || 1, 1, D.zh.days.length);
        S.zh.day = day;
        state.ui.zhDay = day;
        save();
        paint('top');
        break;
      }
      case 'zh-prev-day':
      case 'zh-next-day': {
        var n = D.zh.days.length;
        var cur = clamp(S.zh.day || 1, 1, n) - 1;
        var next = action === 'zh-next-day' ? (cur + 1) % n : (cur - 1 + n) % n;
        S.zh.day = next + 1;
        state.ui.zhDay = next + 1;
        save();
        paint('top');
        break;
      }
      case 'zh-known': {
        var e = zhEntry(el.dataset.id);
        var wasKnown = e.known;
        e.known = !e.known;
        e.last = kstDate();
        if (e.known && !wasKnown) touch('zh'); else { touch(null); }
        save();
        paint('keep');
        toast(e.known ? '외웠어요 ✓' : '외웠음 표시를 풀었어요');
        break;
      }
      case 'zh-fav': {
        var e2 = zhEntry(el.dataset.id);
        e2.fav = !e2.fav;
        save(); paint('keep');
        toast(e2.fav ? '즐겨찾기에 담았어요 ★' : '즐겨찾기에서 뺐어요');
        break;
      }
      case 'speak': {
        speakZh(el.dataset.text || '', el);
        break;
      }
      case 'review-filter': {
        S.review.filter = el.dataset.filter || 'all';
        paint('keep');
        break;
      }
      case 'start-review': {
        startReviewSession(buildReviewMix(), '5분 복습');
        break;
      }
      case 'review-one-q': {
        startReviewSession([{ type: 'q', subject: el.dataset.subject, id: el.dataset.id }], '문제 다시 보기');
        break;
      }
      case 'review-one-safe': {
        startReviewSession([{ type: 'safe', id: el.dataset.id }], '카드 복습');
        break;
      }
      case 'review-one-zh': {
        startReviewSession([{ type: 'zh', id: el.dataset.id }], '중국어 문장 복습');
        break;
      }
      case 'review-safe-known': {
        markSafety(el.dataset.id, 'known');
        toast('외웠어요 ✓ 다시 볼 카드에서 정리했어요');
        paint('keep');
        break;
      }
      case 'home-wrong': {
        var items = wrongQuestionList().map(function (w) { return { type: 'q', subject: w.subject, id: w.q.id }; });
        if (!items.length) { toast('오답이 없어요. 먼저 문제를 풀어 보세요.'); return; }
        startReviewSession(items, '오답 다시 풀기');
        break;
      }
      case 'home-review': {
        var mix = buildReviewMix();
        if (!mix.length) { toast('복습할 항목이 없어요. 먼저 문제를 풀거나 카드를 표시해 보세요.'); return; }
        if (S.tab !== 'review') { S.tab = 'review'; location.hash = '#/review'; }
        startReviewSession(mix, '5분 복습');
        break;
      }
      default:
        break;
    }
  }

  /* ───────────────────────── 시작 ───────────────────────── */
  function init() {
    S.zh.day = clamp(Number(state.ui.zhDay) || 1, 1, D.zh.days.length);
    if (!location.hash) {
      try { history.replaceState(null, '', '#/home'); } catch (e) { location.hash = '#/home'; }
    }
    S.tab = currentTab();
    render();
    window.addEventListener('hashchange', onRoute);
    document.addEventListener('click', onClick);
    try { if ('speechSynthesis' in window && window.speechSynthesis.getVoices) window.speechSynthesis.getVoices(); } catch (e) { /* 미리 음성 목록 요청 */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트·디버그용(읽기 전용) */
  window.StudyHub = {
    get state() { return state; },
    get view() { return S; },
    storageKey: STORE
  };
})();
