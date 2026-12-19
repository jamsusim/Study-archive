/* 어문회 준5급·6급 한자 마스터 — 화면과 학습 흐름 */
(function () {
  'use strict';

  const APP = window.HANJA_DATA;
  const DG = window.HANJA_DIAGRAMS;
  const QZ = window.HANJA_QUIZ;
  if (!APP || !DG || !QZ) {
    document.getElementById('main').innerHTML = '<div class="card">학습 데이터를 불러오지 못했어요. 새로고침해 주세요.</div>';
    return;
  }

  const HANJA = APP.hanja;
  const META = APP.meta;
  const LEVEL_ORDER = APP.levels.map(function (l) { return l.label; });
  const LEVEL_INFO = {};
  APP.levels.forEach(function (l) { LEVEL_INFO[l.label] = l; });
  const BY_ID = {};
  const BY_CHAR = {};
  const BY_LEVEL = {};
  HANJA.forEach(function (h) {
    BY_ID[h.id] = h;
    BY_CHAR[h.char] = h;
    (BY_LEVEL[h.level] = BY_LEVEL[h.level] || []).push(h);
  });
  const WRITING = HANJA.filter(function (h) { return h.writing; });
  const PORTFOLIO_URL = 'https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio';
  const STATE_KEY = 'hanja5ii.v1.state';
  const TIMER_KEY = 'hanja5ii.v1.timer';
  const INBOX_KEY = 'readingPortfolio.externalInbox.v1';

  /* ---------- 작은 도구 ---------- */
  function pad2(n) { return String(n).padStart(2, '0'); }
  function todayStr(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate());
  }
  function parseDate(s) {
    const p = s.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function koreanDate(s) {
    const d = parseDate(s);
    const days = ['일', '월', '화', '수', '목', '금', '토'];
    return `${d.getMonth() + 1}월 ${d.getDate()}일 (${days[d.getDay()]})`;
  }
  function koreanDateTime(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return `${d.getMonth() + 1}월 ${d.getDate()}일 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  function formatTimer(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}:${pad2(m)}:${pad2(s)}`;
    return `${pad2(m)}:${pad2(s)}`;
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function stripHtml(s) {
    return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }
  function getDday() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const examStart = new Date(2027, 1, 27);
    return Math.round((examStart - start) / 86400000);
  }
  function ddayLabel() {
    const n = getDday();
    if (n > 0) return 'D-' + n;
    if (n === 0) return 'D-DAY';
    return 'D+' + Math.abs(n);
  }
  function currentExamLabel() {
    const n = getDday();
    if (n > 0) return `시험까지 ${n}일`;
    if (n === 0) return '오늘이 시험날이에요';
    return '시험일이 지났어요';
  }

  /* ---------- 저장 상태 ---------- */
  function defaultState() {
    return { mastered: {}, daily: {}, records: [], wrongNotes: [], mockAttempts: [] };
  }
  let state = readJSON(STATE_KEY, null);
  if (!state || typeof state !== 'object') state = defaultState();
  ['mastered', 'daily', 'records', 'wrongNotes', 'mockAttempts'].forEach(function (k) {
    if (!state[k] || typeof state[k] !== 'object') state[k] = (k === 'mastered' || k === 'daily') ? {} : [];
  });
  function saveState() { return writeJSON(STATE_KEY, state); }

  function ensureDaily(date) {
    if (!state.daily[date]) {
      state.daily[date] = {
        plan: QZ.buildDailyPlan(date),
        learned: [],
        written: [],
        quizTotal: 0,
        quizCorrect: 0,
        missionProgress: { review: 0, new: 0, quiz: 0, write: 0 },
        missionAnswers: [],
        missionDone: false,
        recordsSaved: 0,
        mockAttempts: 0,
        mockBest: 0
      };
      saveState();
    }
    const d = state.daily[date];
    if (!d.plan || !Array.isArray(d.plan.review)) d.plan = QZ.buildDailyPlan(date);
    if (!Array.isArray(d.learned)) d.learned = [];
    if (!Array.isArray(d.written)) d.written = [];
    if (!d.missionProgress) d.missionProgress = { review: 0, new: 0, quiz: 0, write: 0 };
    ['review', 'new', 'quiz', 'write'].forEach(function (k) { if (typeof d.missionProgress[k] !== 'number') d.missionProgress[k] = 0; });
    if (!Array.isArray(d.missionAnswers)) d.missionAnswers = [];
    if (typeof d.quizTotal !== 'number') d.quizTotal = 0;
    if (typeof d.quizCorrect !== 'number') d.quizCorrect = 0;
    if (typeof d.recordsSaved !== 'number') d.recordsSaved = 0;
    if (typeof d.mockBest !== 'number') d.mockBest = 0;
    return d;
  }

  /* ---------- 학습 타이머 ---------- */
  let timer = readJSON(TIMER_KEY, null);
  if (!timer || timer.date !== todayStr()) {
    timer = { date: todayStr(), seconds: 0, lastTick: Date.now(), manualPause: false };
  } else {
    timer.lastTick = Date.now();
    timer.manualPause = !!timer.manualPause;
  }
  function saveTimer() { writeJSON(TIMER_KEY, timer); }
  function tickTimer() {
    const now = Date.now();
    if (timer.date !== todayStr()) {
      timer = { date: todayStr(), seconds: 0, lastTick: now, manualPause: false };
    }
    const counting = document.visibilityState === 'visible' && !timer.manualPause;
    if (counting) {
      const dt = Math.max(0, (now - timer.lastTick) / 1000);
      timer.seconds += Math.min(dt, 15);
    }
    timer.lastTick = now;
    saveTimer();
    updateTimerUI();
  }
  function todaySeconds() {
    if (timer.date !== todayStr()) return 0;
    return Math.max(0, timer.seconds);
  }
  function updateTimerUI() {
    const text = document.getElementById('timerText');
    const btn = document.getElementById('timerBtn');
    if (text) text.textContent = formatTimer(todaySeconds());
    if (btn) {
      const paused = timer.manualPause || document.visibilityState !== 'visible';
      btn.classList.toggle('paused', paused);
      btn.setAttribute('aria-label', timer.manualPause ? '학습 타이머 다시 시작' : '학습 타이머 일시정지');
    }
    const examClock = document.getElementById('examClock');
    if (examClock && exam && !exam.result) {
      examClock.textContent = formatTimer((Date.now() - exam.startedAt) / 1000);
    }
  }
  document.addEventListener('visibilitychange', function () {
    timer.lastTick = Date.now();
    saveTimer();
    updateTimerUI();
  });
  window.addEventListener('pagehide', function () { timer.lastTick = Date.now(); saveTimer(); });

  /* ---------- 공통 조각 ---------- */
  const ICONS = {
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    search: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    volume: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10h4l5-4v12l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    clock: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 1.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>'
  };

  function navIcon(paths) {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  }

  function tagsHtml(h, withMaster) {
    const tags = [`<span class="badge ink">${escapeHtml(h.level)}</span>`];
    if (h.writing) tags.push('<span class="badge jade">쓰기 대상</span>');
    if (h.longSound) tags.push('<span class="badge gold">장음</span>');
    else if (h.optionalLong) tags.push('<span class="badge gold">낱말에 따라 장음</span>');
    if (withMaster !== false && state.mastered[h.id]) tags.push('<span class="badge red">외운 한자</span>');
    return `<div class="tags-row">${tags.join('')}</div>`;
  }

  function charCrossHtml(h, extraClass) {
    return `<div class="char-cross ${extraClass || ''}" aria-hidden="true"><span class="char-xl">${escapeHtml(h.char)}</span></div>`;
  }

  function compBoxHtml(h) {
    const parts = h.components.map(function (c) {
      const m = c.match(/^(.+?)\((.*)\)$/);
      const glyph = m ? m[1] : c;
      const gloss = m ? m[2] : '';
      return `<span class="comp-chip">${escapeHtml(glyph)}${gloss ? `<small>${escapeHtml(gloss)}</small>` : ''}</span>`;
    });
    const eqParts = [];
    parts.forEach(function (p, i) {
      if (i > 0) eqParts.push('<span class="comp-eq">+</span>');
      eqParts.push(p);
    });
    return `<div class="comp-box"><span class="comp-label">부수 분해</span><div class="comp-line"><span class="comp-eq total">${escapeHtml(h.char)}</span><span class="comp-eq">=</span>${eqParts.join('')}</div></div>`;
  }

  function storyBoxHtml(h) {
    return `<div class="story-box"><p>${escapeHtml(h.story)}</p></div>`;
  }

  function wordsBoxHtml(h) {
    const rows = h.words.map(function (w) {
      return `<div class="word-row"><span class="word-hanja">${escapeHtml(w.hanja)}</span><span class="word-reading">${escapeHtml(w.reading)}</span></div>`;
    }).join('');
    return `<div class="words-box"><span class="comp-label">활용 한자어</span><div class="words-list">${rows}</div></div>`;
  }

  function hanjaDetailHtml(h) {
    const also = h.also && h.also.length ? `<p class="also-line">다른 훈음: ${escapeHtml(h.also.join(' · '))}</p>` : '';
    return `
      <div class="learn-top">${tagsHtml(h)}</div>
      <div class="learn-char-row">
        ${charCrossHtml(h)}
        <div class="char-info">
          <p class="hunum-line">${escapeHtml(h.hunum)}</p>
          ${also}
          <div class="stats-detail">
            <span>부수 <b>${escapeHtml(h.radical)}(${escapeHtml(h.radicalKr)})</b></span>
            <span>총획 <b>${h.strokes}획</b></span>
            <span>급수 <b>${escapeHtml(h.level)}</b></span>
          </div>
        </div>
      </div>
      ${compBoxHtml(h)}
      <div class="diagram-wrap">${DG.svgFor(h)}</div>
      ${storyBoxHtml(h)}
      ${wordsBoxHtml(h)}
    `;
  }

  function achievementStats(d) {
    const p = d.missionProgress;
    const done = {
      review: p.review >= d.plan.review.length,
      new: p.new >= d.plan.new.length,
      quiz: p.quiz >= d.plan.quiz.length,
      write: p.write >= d.plan.writing.length
    };
    done.count = (done.review ? 1 : 0) + (done.new ? 1 : 0) + (done.quiz ? 1 : 0) + (done.write ? 1 : 0);
    return done;
  }
  function accuracyText(d) {
    if (!d.quizTotal) return '—';
    return Math.round((d.quizCorrect / d.quizTotal) * 100) + '%';
  }

  /* ---------- 홈 ---------- */
  function renderHome() {
    const date = todayStr();
    const d = ensureDaily(date);
    const plan = d.plan;
    const done = achievementStats(d);
    const allDone = done.count === 4;
    const learnedSet = {};
    d.learned.forEach(function (id) { learnedSet[id] = true; });
    const masteredCount = Object.keys(state.mastered).filter(function (k) { return state.mastered[k] && BY_ID[k]; }).length;
    const writingMastered = WRITING.filter(function (h) { return state.mastered[h.id]; }).length;
    const review = plan.review.map(function (id) { return BY_ID[id]; });
    const fresh = plan.new.map(function (id) { return BY_ID[id]; });
    const now = new Date();
    const t = date;
    const regActive = t >= META.registrationStart && t <= META.registrationEnd;
    const examOver = t > '2027-02-27';
    const prepActive = !regActive && !examOver && t < META.registrationStart;

    const steps = [
      { key: 'review', done: done.review, num: done.review ? '✓' : '1', title: '6급 복습', sub: '기출에 자주 나오는 6급 한자 5자', status: done.review ? '완료' : (done.review ? '' : '5자') },
      { key: 'new', done: done.new, num: done.new ? '✓' : '2', title: '준5급 신출', sub: '새로 배우는 한자 3자', status: done.new ? '완료' : '3자' },
      { key: 'quiz', done: done.quiz, num: done.quiz ? '✓' : '3', title: '기출 퀴즈 10문항', sub: '훈음·독음·뜻·반의어·부수 골고루', status: done.quiz ? '완료' : '10문항' },
      { key: 'write', done: done.write, num: done.write ? '✓' : '4', title: '십자 격자 쓰기 3자', sub: '준6급까지 225자 중 오늘의 3자', status: done.write ? '완료' : '3자' }
    ];
    const currentKey = !done.review ? 'review' : !done.new ? 'new' : !done.quiz ? 'quiz' : !done.write ? 'write' : '';
    const stepHtml = steps.map(function (s) {
      const current = s.key === currentKey;
      return `<button type="button" class="m-step ${s.done ? 'done' : ''} ${current ? 'current' : ''}" data-action="mission-start">
        <span class="step-dot">${s.num}</span>
        <span class="m-step-copy"><b>${s.title}</b><small>${s.sub}</small></span>
        <span class="m-step-state">${current ? '지금 여기' : s.status}</span>
      </button>`;
    }).join('');

    const miniHtml = review.concat(fresh).map(function (h, i) {
      const kind = i < review.length ? 'review' : 'new';
      return `<button type="button" class="mini-hanja ${kind} ${learnedSet[h.id] ? 'done' : ''}" data-action="open-detail" data-id="${h.id}" title="${escapeHtml(h.hunum)}">
        <span class="mini-char">${escapeHtml(h.char)}</span>
        <span class="mini-hun">${escapeHtml(h.hunum)}</span>
      </button>`;
    }).join('');

    return `
    <section class="view home-view">
      <div class="hero-card">
        <div class="hero-top">
          <span class="dday-badge"><strong>${ddayLabel()}</strong><span>${currentExamLabel()}</span></span>
          <span class="pill">한국어문회 제116회 · 준5급</span>
        </div>
        <h1 class="hero-title">그림처럼 쪼개면,<br>한자가 저절로 외워져요.</h1>
        <p class="hero-sub">6급까지 300자 복습 + 준5급 신출 100자, 모두 400자를 매일 10분씩 그림 연상과 기출 유형으로 익혀요.</p>
        <div class="hero-meta">
          <span class="pill">${META.examDate.slice(0, 10).replace(/-/g, '.')} (토) 10:30</span>
          <span class="pill">접수 ${META.registrationStart.slice(5).replace('-', '/')} ~ ${META.registrationEnd.slice(5).replace('-', '/')}</span>
          <span class="pill">쓰기 대상 225자</span>
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><b>${masteredCount}<span style="font-size:13px;opacity:.75"> / 400</span></b><span>외운 한자</span></div>
          <div class="hero-stat"><b>${accuracyText(d)}</b><span>오늘 정답률</span></div>
          <div class="hero-stat"><b>${formatTimer(todaySeconds())}</b><span>오늘 학습 시간</span></div>
        </div>
      </div>

      <div class="home-grid">
        <div class="mission-card">
          <div class="mission-head">
            <div>
              <h2>오늘의 10분 미션</h2>
              <p>${koreanDate(date)} · 복습 5 + 신출 3 + 퀴즈 10 + 쓰기 3</p>
            </div>
            <div class="mission-progress-ring" style="--p:${done.count * 25}%"><span>${done.count}/4</span></div>
          </div>
          <div class="mission-steps">${stepHtml}</div>
          <div class="mission-cta">
            ${allDone
              ? `<button type="button" class="btn btn-gold btn-wide" data-action="open-record" data-title="오늘의 10분 한자 미션">오늘 미션 완료 · 학습기록하기</button>`
              : `<button type="button" class="btn btn-primary btn-wide" data-action="mission-start">${done.count ? '오늘의 10분 미션 이어서 하기' : '오늘의 10분 미션 시작하기'}</button>`}
          </div>
          <p class="mission-note">학습한 시간은 위쪽 타이머에 자동으로 쌓여요.</p>
        </div>

        <div class="side-stack">
          <div class="card today-card">
            <div class="section-mini-head">
              <h2>오늘의 한자 8자</h2>
              <span><i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--gold);margin-right:4px"></i>복습 5 · <i style="display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--red);margin-right:4px"></i>신출 3</span>
            </div>
            <div class="today-strip">${miniHtml}</div>
          </div>

          <div class="card">
            <div class="section-mini-head"><h2 style="font-family:var(--title-font);font-weight:400;font-size:21px;margin:0">빠른 메뉴</h2></div>
            <div class="quick-grid">
              <button type="button" class="quick-card" data-action="nav" data-view="dex">
                <span class="quick-icon">${navIcon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><path d="M8 7h7M8 11h5"/>')}</span>
                <span><b>한자 도감 400자</b><small>그림 도해와 이야기로 훑어보기</small></span>
              </button>
              <button type="button" class="quick-card" data-action="nav" data-view="mock">
                <span class="quick-icon">${navIcon('<path d="M7 3h10a2 2 0 0 1 2 2v16l-7-3.5L5 21V5a2 2 0 0 1 2-2z"/><path d="m9 9 2 2 4-4"/>')}</span>
                <span><b>실전 모의고사</b><small>25문항 · 50문항 자동 채점</small></span>
              </button>
              <button type="button" class="quick-card" data-action="nav" data-view="write">
                <span class="quick-icon">${navIcon('<path d="M4 20 16.5 7.5l-3-3L1 17v3z"/><path d="m13.5 4.5 6 6"/><path d="M13 20h8"/>')}</span>
                <span><b>한자 쓰기 연습</b><small>십자 격자 · 애플펜슬 따라쓰기</small></span>
              </button>
              <button type="button" class="quick-card" data-action="nav" data-view="mock">
                <span class="quick-icon">${navIcon('<path d="M12 3 3 8l9 5 9-5z"/><path d="m3 13 9 5 9-5"/><path d="M7 17.5V21l5 2 5-2v-3.5"/>')}</span>
                <span><b>오답 노트 ${state.wrongNotes.length}개</b><small>틀린 문제 다시 보고 지우기</small></span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="card timeline-card">
        <h2>시험까지 이렇게 준비해요</h2>
        <div class="timeline">
          <div class="timeline-item ${prepActive ? 'active' : ''}">
            <div class="timeline-date">오늘<br>~1/24</div>
            <div class="timeline-copy"><b>매일 10분 미션으로 400자 익히기</b><small>오늘의 한자 8자 + 기출 퀴즈 10문항 + 쓰기 3자</small></div>
          </div>
          <div class="timeline-item ${regActive ? 'active' : ''}">
            <div class="timeline-date">1/25<br>~1/29</div>
            <div class="timeline-copy"><b>제116회 원서접수</b><small>${META.registrationStart} ~ ${META.registrationEnd} · 접수처는 한국어문회 공지 확인</small></div>
          </div>
          <div class="timeline-item ${(!prepActive && !regActive && !examOver) ? 'active' : ''}">
            <div class="timeline-date">2/27<br>10:30</div>
            <div class="timeline-copy"><b>제116회 한자능력검정시험 (준5급)</b><small>토요일 10:30~12:30 · 수험표와 한국어문회 공지 확인</small></div>
          </div>
        </div>
      </div>
    </section>`;
  }

  /* ---------- 미션 ---------- */
  function missionHeader(stepIndex, title, sub) {
    const labels = ['복습 5', '신출 3', '퀴즈 10', '쓰기 3'];
    const pills = labels.map(function (l, i) {
      const cls = i < stepIndex ? 'done' : (i === stepIndex ? 'current' : '');
      return `<div class="step-pill ${cls}">${l}</div>`;
    }).join('');
    return `
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="nav" data-view="home" aria-label="홈으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>${title}</b><span>${sub}</span></div>
      </div>
      <div class="step-pills">${pills}</div>`;
  }

  function renderLearnCard(h, ctx) {
    const progressPct = Math.round(((ctx.idx) / ctx.total) * 100);
    return `
      <div class="card learn-card">
        <div class="progress-line">
          <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
          <span class="progress-text">${ctx.idx + 1} / ${ctx.total}자</span>
        </div>
        ${hanjaDetailHtml(h)}
        <div class="learn-actions">
          <button type="button" class="btn btn-primary" data-action="mission-learn" data-kind="${ctx.kind}" data-id="${h.id}">${ctx.idx + 1 === ctx.total ? '다음 단계로' : '외웠어요, 다음으로'} →</button>
          <button type="button" class="btn btn-ghost btn-small" data-action="speak" data-id="${h.id}">${ICONS.volume} 소리 듣기</button>
        </div>
        ${ctx.kind === 'new' ? `<p class="canvas-help">준5급 신출 100자는 읽기 대상이에요. 쓰기 대상은 준6급까지 225자예요.</p>` : ''}
      </div>`;
  }

  function questionBodyHtml(q, selected, answered, optionAction) {
    const optionHtml = q.options.map(function (o, i) {
      let cls = '';
      if (answered) {
        if (i === q.answer) cls = 'correct';
        else if (i === selected) cls = 'wrong';
      } else if (selected === i) cls = 'selected';
      const isHanja = q.optionClass === 'hanja';
      return `<button type="button" class="option-btn ${cls}" data-action="${optionAction}" data-index="${i}" ${answered ? 'disabled' : ''}>
        <span class="option-key">${i + 1}</span>
        <span class="option-main ${isHanja ? 'hanja' : ''}">${escapeHtml(o)}</span>
      </button>`;
    }).join('');
    const display = q.displayHtml ? `<div class="q-display">${q.displayHtml}</div>` : '';
    const passage = q.passageHtml ? `<div class="q-passage">${q.passageHtml}</div>` : '';
    let feedback = '';
    if (answered) {
      const ok = selected === q.answer;
      feedback = `<div class="feedback ${ok ? 'correct' : 'wrong'}">
        <div class="feedback-title">${ok ? '정답이에요! ' + ICONS.check : '아쉬워요 — 정답은 ' + (q.answer + 1) + '번이에요.'}</div>
        <p class="feedback-explain">${escapeHtml(q.explain)}</p>
      </div>`;
    }
    return `
      <div class="quiz-top"><span class="q-type">${escapeHtml(q.typeLabel)}</span><span class="q-count">${q.typeLabel ? '' : ''}</span></div>
      <h2 class="q-prompt">${q.prompt}</h2>
      ${display}${passage}
      <div class="options">${optionHtml}</div>
      ${feedback}`;
  }

  function renderMission() {
    const date = todayStr();
    const d = ensureDaily(date);
    const plan = d.plan;
    const p = d.missionProgress;
    const done = achievementStats(d);
    if (done.review && done.new && done.quiz && done.write) {
      if (!d.missionDone) { d.missionDone = true; saveState(); }
      return renderMissionComplete(d);
    }
    if (!done.review) {
      const h = BY_ID[plan.review[p.review]];
      return `<section class="view">
        ${missionHeader(0, '6급 복습', '기출에 자주 나오는 6급 한자 5자')}
        ${renderLearnCard(h, { kind: 'review', idx: p.review, total: plan.review.length })}
      </section>`;
    }
    if (!done.new) {
      const h = BY_ID[plan.new[p.new]];
      return `<section class="view">
        ${missionHeader(1, '준5급 신출', '새로 배우는 한자 3자')}
        ${renderLearnCard(h, { kind: 'new', idx: p.new, total: plan.new.length })}
      </section>`;
    }
    if (!done.quiz) {
      const q = plan.quiz[p.quiz];
      const answer = d.missionAnswers[p.quiz];
      const selected = answer ? answer.chosen : null;
      const answered = !!answer;
      return `<section class="view">
        ${missionHeader(2, '기출 퀴즈 10문항', '한 문제씩 풀고 바로 확인해요')}
        <div class="card quiz-card">
          <div class="progress-line">
            <div class="progress-track"><div class="progress-fill" style="width:${Math.round((p.quiz / plan.quiz.length) * 100)}%"></div></div>
            <span class="progress-text">${p.quiz + 1} / ${plan.quiz.length}문항</span>
          </div>
          ${questionBodyHtml(q, selected, answered, 'mission-option')}
          ${answered ? `<div class="quiz-nav"><button type="button" class="btn btn-primary" data-action="mission-next-quiz">${p.quiz + 1 === plan.quiz.length ? '쓰기 단계로' : '다음 문제'} →</button></div>` : ''}
        </div>
      </section>`;
    }
    // writing step
    const h = BY_ID[plan.writing[p.write]];
    setWriteChar(h.id, { queue: plan.writing.slice(), mode: 'mission' });
    return `<section class="view">
      ${missionHeader(3, '십자 격자 쓰기', '준6급까지 225자 중 오늘의 3자')}
      <div class="card write-card">
        <div class="progress-line">
          <div class="progress-track"><div class="progress-fill" style="width:${Math.round((p.write / plan.writing.length) * 100)}%"></div></div>
          <span class="progress-text">${p.write + 1} / ${plan.writing.length}자</span>
        </div>
        <div class="write-layout">
          ${writingPanelHtml(h, { mission: true })}
        </div>
      </div>
    </section>`;
  }

  function renderMissionComplete(d) {
    const answers = d.missionAnswers || [];
    const missionCorrect = answers.filter(function (a) { return a.correct; }).length;
    const p = d.plan;
    return `<section class="view">
      ${missionHeader(4, '오늘의 미션 완료', koreanDate(todayStr()))}
      <div class="card complete-card">
        <div class="complete-seal">完</div>
        <h1>오늘의 미션 완료!</h1>
        <p>6급 복습 5자, 준5급 신출 3자, 기출 퀴즈 10문항, 쓰기 3자까지 모두 해냈어요.</p>
        <div class="complete-stats">
          <div class="complete-stat"><b>${formatTimer(todaySeconds())}</b><span>오늘 학습 시간</span></div>
          <div class="complete-stat"><b>${missionCorrect} / ${p.quiz.length}</b><span>기출 퀴즈 정답</span></div>
          <div class="complete-stat"><b>${d.learned.length}자</b><span>오늘 익힌 한자</span></div>
        </div>
        <div class="complete-actions">
          <button type="button" class="btn btn-red btn-wide" data-action="open-record" data-title="오늘의 10분 한자 미션">학습기록하기</button>
          <button type="button" class="btn btn-soft btn-wide" data-action="nav" data-view="home">홈으로 돌아가기</button>
        </div>
      </div>
    </section>`;
  }

  /* ---------- 한자 도감 ---------- */
  let dexFilter = { level: '전체', q: '', writingOnly: false, masteredOnly: false };

  function renderDex() {
    const chips = ['전체'].concat(LEVEL_ORDER).map(function (label) {
      return `<button type="button" class="chip-btn ${dexFilter.level === label ? 'active' : ''}" data-action="dex-level" data-level="${escapeHtml(label)}">${escapeHtml(label)}</button>`;
    }).join('');
    return `
    <section class="view">
      <div>
        <p class="eyebrow">한자 도감</p>
        <h1 class="display-title">400자를 그림처럼 펼쳐 봐요</h1>
        <p class="lead">한자를 누르면 부수 분해, 이야기, SVG 그림 도해, 활용 한자어를 한눈에 볼 수 있어요.</p>
      </div>
      <div class="card dex-toolbar">
        <div class="search-box">
          <span aria-hidden="true">${ICONS.search}</span>
          <input class="search-input" id="dexSearch" type="search" inputmode="search" placeholder="한자·훈음·뜻·한자어로 찾기 (예: 休, 나무, 학교)" value="${escapeHtml(dexFilter.q)}" autocomplete="off" aria-label="한자 검색">
        </div>
        <div class="level-chips" role="group" aria-label="급수 선택">${chips}</div>
        <div class="filter-row">
          <div class="row" style="gap:14px">
            <label class="check-label"><input type="checkbox" id="dexWritingOnly" ${dexFilter.writingOnly ? 'checked' : ''}> 쓰기 대상만 (225자)</label>
            <label class="check-label"><input type="checkbox" id="dexMasteredOnly" ${dexFilter.masteredOnly ? 'checked' : ''}> 외운 한자만</label>
          </div>
          <span class="dex-count" id="dexCount"></span>
        </div>
      </div>
      <div class="dex-grid" id="dexList"></div>
    </section>`;
  }

  function filteredHanja() {
    const q = dexFilter.q.trim().toLowerCase();
    return HANJA.filter(function (h) {
      if (dexFilter.level !== '전체' && h.level !== dexFilter.level) return false;
      if (dexFilter.writingOnly && !h.writing) return false;
      if (dexFilter.masteredOnly && !state.mastered[h.id]) return false;
      if (q) {
        const hay = [h.char, h.hunum, h.meaning, h.sound, h.radical, h.radicalKr, h.story]
          .concat(h.words.map(function (w) { return w.hanja + ' ' + w.reading; }))
          .join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      return LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level) || Number(a.id.slice(1)) - Number(b.id.slice(1));
    });
  }

  function refreshDexList() {
    const list = filteredHanja();
    const el = document.getElementById('dexList');
    const cnt = document.getElementById('dexCount');
    if (cnt) cnt.textContent = `400자 중 ${list.length}자`;
    if (!el) return;
    if (!list.length) {
      el.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><b>찾는 한자가 없어요</b>검색어나 급수 필터를 바꿔 보세요.</div>';
      return;
    }
    el.innerHTML = list.map(function (h) {
      return `<button type="button" class="hanja-card ${state.mastered[h.id] ? 'mastered' : ''}" data-action="open-detail" data-id="${h.id}" aria-label="${escapeHtml(h.char + ' ' + h.hunum + ' 상세 보기')}">
        <span class="level-flag">${escapeHtml(h.level)}</span>
        ${h.writing ? '<span class="writing-dot" title="쓰기 대상"></span>' : ''}
        <span class="char">${escapeHtml(h.char)}</span>
        <span class="hun">${escapeHtml(h.hunum)}</span>
        ${state.mastered[h.id] ? '<span class="master-tick">✓</span>' : ''}
      </button>`;
    }).join('');
  }

  /* ---------- 상세 시트 ---------- */
  function openDetail(id) {
    if (!BY_ID[id]) return;
    detailId = id;
    document.body.classList.add('sheet-open');
    renderDetailSheet();
  }
  function closeDetail() {
    detailId = null;
    document.getElementById('sheetRoot').innerHTML = '';
    document.body.classList.remove('sheet-open');
    render();
  }
  function renderDetailSheet() {
    const h = BY_ID[detailId];
    if (!h) return;
    const idx = HANJA.indexOf(h);
    const prev = HANJA[(idx - 1 + HANJA.length) % HANJA.length];
    const next = HANJA[(idx + 1) % HANJA.length];
    const root = document.getElementById('sheetRoot');
    root.innerHTML = `
      <div class="sheet-overlay">
        <div class="sheet-panel" role="dialog" aria-modal="true" aria-label="${escapeHtml(h.char + ' 상세')}">
          <div class="sheet-head">
            <b>한자 자세히 보기</b>
            <button type="button" class="sheet-close" data-action="close-sheet" aria-label="닫기">${ICONS.close}</button>
          </div>
          <div class="sheet-body">
            <div class="sheet-content">
              ${hanjaDetailHtml(h)}
              <div class="learn-actions">
                <button type="button" class="btn ${state.mastered[h.id] ? 'btn-soft' : 'btn-primary'}" data-action="master-toggle" data-id="${h.id}">${state.mastered[h.id] ? '✓ 외운 한자 · 다시 복습하기' : '외웠어요'}</button>
                ${h.writing ? `<button type="button" class="btn btn-gold" data-action="to-writing" data-id="${h.id}">따라쓰기</button>` : ''}
                <button type="button" class="btn btn-ghost btn-small" data-action="speak" data-id="${h.id}">${ICONS.volume} 소리 듣기</button>
              </div>
              <div class="sheet-nav">
                <button type="button" class="btn btn-soft btn-small" data-action="detail-prev" data-id="${prev.id}">← ${escapeHtml(prev.char)}</button>
                <button type="button" class="btn btn-soft btn-small" data-action="detail-next" data-id="${next.id}">${escapeHtml(next.char)} →</button>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ---------- 모의고사 ---------- */
  let exam = null;

  function renderMock() {
    if (exam && exam.result) return renderExamResult();
    if (exam) return renderExam();
    return renderMockIntro();
  }

  function renderMockIntro() {
    const attempts = state.mockAttempts || [];
    const best = attempts.length ? Math.max.apply(null, attempts.map(function (a) { return a.percent; })) : null;
    const notes = (state.wrongNotes || []).slice(0, 12);
    const noteHtml = notes.map(function (n) {
      const q = n.question || {};
      return `<div class="wnote-item">
        <div class="wnote-copy">
          <b>${escapeHtml(n.typeLabel || '')} · ${escapeHtml(q.prompt || '')}${q.char ? ` <span style="font-family:var(--hanja-font);font-size:18px">${escapeHtml(q.char)}</span>` : ''}</b>
          <small>내 답: ${escapeHtml(n.yourAnswer)} · 정답: ${escapeHtml(n.correctAnswer)}</small>
        </div>
        <button type="button" class="wnote-del" data-action="delete-wrong" data-id="${escapeHtml(n.id)}" aria-label="이 오답 지우기">${ICONS.close}</button>
      </div>`;
    }).join('');
    return `
    <section class="view">
      <div>
        <p class="eyebrow">기출유형 실전 모의고사</p>
        <h1 class="display-title">실제 시험처럼 풀고,<br>틀린 곳만 다시 붙잡아요</h1>
        <p class="lead">훈·음, 한자어 독음, 뜻풀이, 반의자·유의자, 부수, 장단음, 동음이의어를 모두 담았어요. 70% 이상 맞히면 합격 기준이에요.</p>
      </div>
      <div class="mock-intro">
        <div class="mock-size-grid">
          <div class="mock-size-card">
            <span class="pill">짧게 10~15분</span>
            <strong>25문항</strong>
            <span>기출 유형을 골고루 맛보는 실전 모의고사<br>18문항 이상 맞히면 합격</span>
            <button type="button" class="btn btn-primary" data-action="exam-start" data-size="25">25문항 시작하기</button>
          </div>
          <div class="mock-size-card">
            <span class="pill">실전 감각 20~30분</span>
            <strong>50문항</strong>
            <span>준5급 시험의 절반 규모로 집중력 기르기<br>35문항 이상 맞히면 합격</span>
            <button type="button" class="btn btn-red" data-action="exam-start" data-size="50">50문항 시작하기</button>
          </div>
        </div>
        <div class="card">
          <div class="row-between">
            <div>
              <h2 class="section-title" style="font-size:21px">오답 노트</h2>
              <p class="small muted" style="margin:3px 0 0">틀린 문제는 자동으로 모이고, 여기서 다시 풀 수 있어요.</p>
            </div>
            ${notes.length ? `<button type="button" class="btn btn-soft btn-small" data-action="exam-retry-wrong">오답만 다시 풀기 (${Math.min(notes.length, 25)}문항)</button>` : ''}
          </div>
          <div style="margin-top:12px">
            ${noteHtml ? `<div class="wrong-list">${noteHtml}</div>` : '<div class="empty-state"><b>아직 오답이 없어요</b>모의고사를 풀면 틀린 문제가 여기에 차곡차곡 쌓여요.</div>'}
          </div>
        </div>
        <div class="card">
          <div class="row-between">
            <h2 class="section-title" style="font-size:21px">최근 모의고사</h2>
            <span class="pill">${best == null ? '기록 없음' : '최고 ' + best + '점'}</span>
          </div>
          ${attempts.length ? `<div class="record-list" style="margin-top:12px">${attempts.slice(0, 5).map(function (a) {
            return `<div class="record-item"><div class="record-top"><b>${a.size}문항 모의고사 · ${a.correct}/${a.size}</b><time>${koreanDateTime(a.createdAt)}</time></div><div class="record-meta"><span class="badge ${a.passed ? 'jade' : 'red'}">${a.passed ? '합격 기준 통과' : '조금 더 연습'}</span><span class="badge ink">${a.percent}점</span><span class="badge ink">${formatTimer(a.seconds)}</span></div></div>`;
          }).join('')}</div>` : '<div class="empty-state" style="margin-top:12px"><b>첫 모의고사를 시작해 볼까요?</b>25문항부터 가볍게 풀어 보세요.</div>'}
        </div>
      </div>
    </section>`;
  }

  function startExam(size, opts) {
    const options = opts || {};
    const questions = options.questions && options.questions.length ? options.questions : QZ.makeExamQuestions(size);
    exam = {
      size: questions.length,
      questions: questions,
      answers: new Array(questions.length).fill(null),
      index: 0,
      startedAt: Date.now(),
      fromWrong: !!options.fromWrong,
      title: options.title || `기출유형 모의고사 ${questions.length}문항`,
      result: null,
      exitArmed: false
    };
    view = 'mock';
    render();
    window.scrollTo(0, 0);
  }

  function renderExam() {
    const q = exam.questions[exam.index];
    const idx = exam.index;
    const selected = exam.answers[idx];
    const allAnswered = exam.answers.every(function (a) { return a != null; });
    const dots = exam.questions.map(function (_, i) {
      return `<button type="button" class="exam-dot ${exam.answers[i] != null ? 'answered' : ''} ${i === idx ? 'current' : ''}" data-action="exam-goto" data-index="${i}">${i + 1}</button>`;
    }).join('');
    const currentAnswered = selected != null;
    return `
    <section class="view exam-shell">
      <div class="exam-head">
        <div class="exam-head-left">
          <button type="button" class="icon-btn" data-action="exam-exit" aria-label="모의고사 나가기">${ICONS.back}</button>
          <div><b>${escapeHtml(exam.title)}</b><div class="exam-progress">문항 ${idx + 1} / ${exam.size}${exam.fromWrong ? ' · 오답 다시 풀기' : ''}</div></div>
        </div>
        <span class="exam-timer">${ICONS.clock} <span id="examClock">${formatTimer((Date.now() - exam.startedAt) / 1000)}</span></span>
      </div>
      <div class="exam-dots">${dots}</div>
      <div class="card exam-card">
        ${questionBodyHtml(q, selected, false, 'exam-option')}
        <div class="exam-nav">
          <button type="button" class="btn btn-soft" data-action="exam-prev" ${idx === 0 ? 'disabled' : ''}>← 이전</button>
          ${idx === exam.size - 1
            ? `<button type="button" class="btn btn-red" data-action="exam-submit">${allAnswered ? '채점하기' : '채점하기 (남은 문항 확인)'}</button>`
            : `<button type="button" class="btn btn-primary" data-action="exam-next" ${currentAnswered ? '' : 'disabled'}>다음 문항 →</button>`}
        </div>
      </div>
      <p class="canvas-help">답을 고르면 바로 다음 문항으로 넘어갈 수 있어요. 마지막에 한 번에 채점하고 오답 노트에 모아요.</p>
    </section>`;
  }

  function answerText(q, i) {
    if (i == null) return '고르지 않음';
    return q.options[i] != null ? q.options[i] : String(i + 1) + '번';
  }

  function gradeExam() {
    let correctCount = 0;
    const byType = {};
    exam.questions.forEach(function (q, i) {
      const ok = exam.answers[i] === q.answer;
      if (ok) correctCount++;
      const key = q.typeLabel;
      if (!byType[key]) byType[key] = { total: 0, correct: 0 };
      byType[key].total++;
      if (ok) byType[key].correct++;
    });
    const percent = Math.round((correctCount / exam.size) * 100);
    const passLine = Math.ceil(exam.size * 0.7);
    const passed = correctCount >= passLine;
    const timeSec = Math.round((Date.now() - exam.startedAt) / 1000);
    const wrong = [];
    exam.questions.forEach(function (q, i) {
      if (exam.answers[i] !== q.answer) {
        wrong.push({ question: q, yourIndex: exam.answers[i], correctIndex: q.answer });
      }
    });
    const now = new Date();
    const date = todayStr(now);
    const d = ensureDaily(date);
    d.quizTotal += exam.size;
    d.quizCorrect += correctCount;
    d.mockAttempts = (d.mockAttempts || 0) + 1;
    d.mockBest = Math.max(d.mockBest || 0, percent);
    wrong.forEach(function (w) {
      const q = w.question;
      const note = {
        id: 'wn-' + now.getTime().toString(36) + '-' + HANJA.indexOf(BY_ID[q.charId] || {}) + '-' + Math.floor(Math.random() * 1e6).toString(36),
        date: date,
        type: q.type,
        typeLabel: q.typeLabel,
        prompt: q.prompt,
        yourAnswer: answerText(q, w.yourIndex),
        correctAnswer: answerText(q, q.answer),
        explain: q.explain,
        question: q,
        createdAt: now.toISOString()
      };
      state.wrongNotes = (state.wrongNotes || []).filter(function (n) {
        return !(n.prompt === note.prompt && n.yourAnswer === note.yourAnswer && n.correctAnswer === note.correctAnswer);
      });
      state.wrongNotes.unshift(note);
    });
    state.wrongNotes = state.wrongNotes.slice(0, 120);
    state.mockAttempts.unshift({
      date: date, size: exam.size, correct: correctCount, percent: percent,
      passed: passed, seconds: timeSec, createdAt: now.toISOString()
    });
    state.mockAttempts = state.mockAttempts.slice(0, 30);
    saveState();
    exam.result = {
      correctCount: correctCount, percent: percent, passed: passed,
      passLine: passLine, timeSec: timeSec, wrong: wrong, byType: byType
    };
    render();
    window.scrollTo(0, 0);
  }

  function renderExamResult() {
    const r = exam.result;
    const wrongHtml = r.wrong.map(function (w, wi) {
      const q = w.question;
      return `<div class="wrong-item">
        <div class="wrong-q">${escapeHtml(q.typeLabel)} · ${escapeHtml(stripHtml(q.prompt))}</div>
        ${q.displayHtml ? `<div style="margin-top:7px">${q.displayHtml}</div>` : ''}
        ${q.passageHtml ? `<div class="q-passage" style="margin-top:7px;padding:10px 12px;font-size:15px;line-height:1.75">${q.passageHtml}</div>` : ''}
        <div class="wrong-ans">내 답: ${escapeHtml(answerText(q, w.yourIndex))}</div>
        <div class="wrong-correct">정답: ${escapeHtml(answerText(q, q.answer))}</div>
        <p class="wrong-explain">${escapeHtml(q.explain)}</p>
      </div>`;
    }).join('');
    const typeHtml = Object.keys(r.byType).map(function (k) {
      const s = r.byType[k];
      return `<div class="type-stat"><b>${s.correct} / ${s.total}</b>${escapeHtml(k)}</div>`;
    }).join('');
    const title = r.percent === 100 ? '완벽해요! 100점이에요' : (r.passed ? '합격 기준을 넘었어요!' : '조금만 더 다듬어 봐요');
    return `
    <section class="view">
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="exam-new" aria-label="모의고사 처음으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>${escapeHtml(exam.title)} 결과</b><span>${r.passed ? '70% 합격 기준 통과' : '합격 기준까지 ' + Math.max(0, r.passLine - r.correctCount) + '문항 부족'}</span></div>
      </div>
      <div class="card result-card">
        <div class="result-top">
          <div class="score-ring" style="--score:${r.percent}%"><div class="score-ring-inner"><b>${r.percent}</b><span>점</span></div></div>
          <div>
            <span class="pass-badge ${r.passed ? 'pass' : 'fail'}">${r.passed ? '합격 기준 통과' : '한 번 더 도전'}</span>
            <h1 class="result-title">${title}</h1>
            <p class="result-meta">${r.correctCount} / ${exam.size}문항 정답 · ${formatTimer(r.timeSec)} 걸림 · 합격 기준 ${r.passLine}문항</p>
          </div>
        </div>
        <div class="result-stats">${typeHtml}</div>
        <div class="row">
          ${r.wrong.length ? `<button type="button" class="btn btn-primary" data-action="exam-retry-wrong">틀린 ${r.wrong.length}문항 다시 풀기</button>` : ''}
          <button type="button" class="btn btn-soft" data-action="exam-new">새 모의고사</button>
          <button type="button" class="btn btn-red" data-action="open-record" data-title="${escapeHtml(exam.title)}">학습기록하기</button>
          <button type="button" class="btn btn-ghost" data-action="nav" data-view="home">홈으로</button>
        </div>
      </div>
      <div class="card wrong-section">
        <div class="row-between">
          <h2 class="section-title" style="font-size:22px">틀린 문제 ${r.wrong.length}개</h2>
          ${r.wrong.length ? '<span class="pill">오답 노트에 자동 저장됨</span>' : '<span class="pill">틀린 문제 없음</span>'}
        </div>
        ${r.wrong.length ? `<div class="wrong-list">${wrongHtml}</div>` : '<div class="empty-state"><b>모든 문제를 맞혔어요!</b>정말 멋져요. 50문항에도 도전해 볼까요?</div>'}
      </div>
    </section>`;
  }

  /* ---------- 쓰기 ---------- */
  let writeFilter = { level: '전체', q: '' };
  let writeState = { charId: null, queue: [], strokes: [], drawing: null, guide: true, mode: 'free' };
  let canvasRedrawRequest = null;

  function writePool() {
    const q = writeFilter.q.trim().toLowerCase();
    return WRITING.filter(function (h) {
      if (writeFilter.level !== '전체' && h.level !== writeFilter.level) return false;
      if (q) {
        const hay = [h.char, h.hunum, h.meaning, h.sound].join(' ').toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function writePickerHtml() {
    const pool = writePool();
    const levelOptions = ['전체'].concat(['8급', '준7급', '7급', '준6급']).map(function (lv) {
      const count = lv === '전체' ? WRITING.length : (BY_LEVEL[lv] || []).length;
      return `<option value="${lv}" ${writeFilter.level === lv ? 'selected' : ''}>${lv} (${count}자)</option>`;
    }).join('');
    const chips = pool.map(function (h) {
      return `<button type="button" class="write-chip ${writeState.charId === h.id ? 'active' : ''} ${state.mastered[h.id] ? 'mastered' : ''}" data-action="write-pick" data-id="${h.id}" title="${escapeHtml(h.hunum)}">${escapeHtml(h.char)}</button>`;
    }).join('');
    return `
      <div class="write-filters">
        <select class="select" id="writeLevel" aria-label="쓰기 급수 선택">${levelOptions}</select>
        <div class="search-box" style="flex:1;min-width:150px;min-height:44px;padding:0 10px">
          <span aria-hidden="true">${ICONS.search}</span>
          <input class="search-input" id="writeSearch" type="search" placeholder="한자·훈음 찾기" value="${escapeHtml(writeFilter.q)}" autocomplete="off" aria-label="쓰기 글자 검색">
        </div>
      </div>
      <div class="write-strip" id="writePicker" aria-label="쓰기 대상 글자 고르기">${chips || '<span class="canvas-help">찾는 글자가 없어요.</span>'}</div>
      <div class="row-between">
        <span class="write-progress-note">쓰기 대상 ${WRITING.length}자 중 ${pool.length}자 · 오늘 쓴 글자 ${ensureDaily(todayStr()).written.length}자</span>
        <div class="row" style="gap:6px">
          <button type="button" class="btn btn-soft btn-small" data-action="write-daily">오늘의 3자</button>
          <button type="button" class="btn btn-soft btn-small" data-action="write-random">랜덤</button>
        </div>
      </div>`;
  }

  function refreshWritePicker() {
    const el = document.getElementById('writePicker');
    if (!el) return;
    const pool = writePool();
    el.innerHTML = pool.map(function (h) {
      return `<button type="button" class="write-chip ${writeState.charId === h.id ? 'active' : ''} ${state.mastered[h.id] ? 'mastered' : ''}" data-action="write-pick" data-id="${h.id}" title="${escapeHtml(h.hunum)}">${escapeHtml(h.char)}</button>`;
    }).join('') || '<span class="canvas-help">찾는 글자가 없어요.</span>';
    if (writeState.mode === 'free') writeState.queue = pool.map(function (h) { return h.id; });
    const note = document.querySelector('.write-progress-note');
    if (note) note.textContent = `쓰기 대상 ${WRITING.length}자 중 ${pool.length}자 · 오늘 쓴 글자 ${ensureDaily(todayStr()).written.length}자`;
  }

  function renderWrite() {
    const d = ensureDaily(todayStr());
    if (!writeState.charId || !BY_ID[writeState.charId]) {
      writeState.charId = d.plan.writing[0] || WRITING[0].id;
      writeState.mode = 'free';
      writeState.queue = writePool().map(function (h) { return h.id; });
    }
    if (writeState.mode === 'mission') {
      writeState.mode = 'free';
      writeState.queue = writePool().map(function (h) { return h.id; });
      writeState.strokes = [];
    }
    const h = BY_ID[writeState.charId];
    return `
    <section class="view write-view">
      <div>
        <p class="eyebrow">한자 쓰기 연습</p>
        <h1 class="display-title">십자 격자 위에 직접 써 봐요</h1>
        <p class="lead">준6급까지 225자가 쓰기 대상이에요. 연한 가이드 글자를 손가락이나 애플펜슬로 따라 써 보세요.</p>
      </div>
      <div class="card write-picker">
        ${writePickerHtml()}
      </div>
      <div class="write-layout">
        ${writingPanelHtml(h, { mission: false })}
      </div>
    </section>`;
  }

  function writingPanelHtml(h, opts) {
    const d = ensureDaily(todayStr());
    const writtenToday = d.written.indexOf(h.id) !== -1;
    const mastered = !!state.mastered[h.id];
    const info = `
      <div class="write-char-heading">
        <div class="char-cross small mini-cross" aria-hidden="true"><span class="char-xl">${escapeHtml(h.char)}</span></div>
        <div>
          <h2>${escapeHtml(h.hunum)}</h2>
          <p>${escapeHtml(h.level)} · ${escapeHtml(h.radical)}(${escapeHtml(h.radicalKr)}) · ${h.strokes}획${mastered ? ' · ✓ 외운 한자' : ''}</p>
        </div>
      </div>
      <div class="progress-line">
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round((d.written.length / 3) * 100)}%"></div></div>
        <span class="progress-text">오늘 쓴 글자 ${d.written.length}자${writtenToday ? ' · 이 글자 완료' : ''}</span>
      </div>
      ${compBoxHtml(h)}
      ${storyBoxHtml(h)}
      ${opts.mission ? '' : wordsBoxHtml(h)}`;
    return `
      <div class="canvas-card">
        <div class="canvas-wrap"><canvas id="writeCanvas" width="440" height="440" aria-label="${escapeHtml(h.char + ' 쓰기 연습 십자 격자')}"></canvas></div>
        <p class="canvas-help">십자(+) 격자 안의 연한 글자를 따라 써 보세요. 손가락과 애플펜슬 모두 좋아요.</p>
        <div class="canvas-tools">
          <button type="button" class="btn btn-soft btn-small" data-action="write-undo">↶ 되돌리기</button>
          <button type="button" class="btn btn-soft btn-small" data-action="write-clear">전체 지우기</button>
          <label class="toggle-label"><input type="checkbox" id="writeGuideToggle" ${writeState.guide ? 'checked' : ''}> 따라쓰기 가이드</label>
        </div>
        <div class="canvas-tools">
          <button type="button" class="btn btn-primary ${opts.mission ? 'btn-wide' : ''}" data-action="write-done">${opts.mission ? '다 썼어요 →' : '다 썼어요 ✓'}</button>
        </div>
        ${opts.mission ? '' : `<div class="canvas-tools"><button type="button" class="btn btn-soft btn-small" data-action="write-prev">← 이전 글자</button><button type="button" class="btn btn-soft btn-small" data-action="write-next">다음 글자 →</button></div>`}
      </div>
      <div class="write-info">${info}</div>`;
  }

  function setWriteChar(id, opts) {
    if (!BY_ID[id]) return;
    if (writeState.charId !== id) {
      writeState.charId = id;
      writeState.strokes = [];
      writeState.drawing = null;
    }
    if (opts && Array.isArray(opts.queue)) writeState.queue = opts.queue.slice();
    if (opts && opts.mode) writeState.mode = opts.mode;
  }

  function drawCanvas(canvas) {
    if (!canvas || !canvas._ctx) return;
    const ctx = canvas._ctx;
    const size = canvas._size;
    const dpr = canvas._dpr;
    const h = BY_ID[writeState.charId];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(0, 0, size, size);
    // 바깥 테두리
    ctx.strokeStyle = '#D8C3A3';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    // 안쪽 여백선
    ctx.strokeStyle = 'rgba(205,189,159,.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(size * 0.075, size * 0.075, size * 0.85, size * 0.85);
    // 십자(+) 중심선
    ctx.strokeStyle = 'rgba(197,72,50,.30)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(size / 2, 8); ctx.lineTo(size / 2, size - 8);
    ctx.moveTo(8, size / 2); ctx.lineTo(size - 8, size / 2);
    ctx.stroke();
    // 아주 연한 대각선 보조선
    ctx.strokeStyle = 'rgba(139,128,114,.14)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.moveTo(10, 10); ctx.lineTo(size - 10, size - 10);
    ctx.moveTo(size - 10, 10); ctx.lineTo(10, size - 10);
    ctx.stroke();
    ctx.setLineDash([]);
    // 따라쓰기 가이드
    if (writeState.guide && h) {
      ctx.fillStyle = 'rgba(55,48,42,.17)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 ' + Math.round(size * 0.75) + 'px "Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
      ctx.fillText(h.char, size / 2, size / 2 + size * 0.025);
    }
    // 쓴 획
    ctx.strokeStyle = '#2B2724';
    ctx.fillStyle = '#2B2724';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3.5, size * 0.022);
    writeState.strokes.forEach(function (st) {
      if (!st || !st.length) return;
      if (st.length === 1) {
        ctx.beginPath();
        ctx.arc(st[0].x * size, st[0].y * size, Math.max(2, ctx.lineWidth * 0.45), 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(st[0].x * size, st[0].y * size);
      for (let i = 1; i < st.length - 1; i++) {
        const p = st[i], n = st[i + 1];
        ctx.quadraticCurveTo(p.x * size, p.y * size, ((p.x + n.x) / 2) * size, ((p.y + n.y) / 2) * size);
      }
      const last = st[st.length - 1];
      ctx.lineTo(last.x * size, last.y * size);
      ctx.stroke();
    });
  }

  function initWriteCanvas() {
    const canvas = document.getElementById('writeCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;
    const cssSize = Math.max(200, Math.min(parent.clientWidth || 320, 440));
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    canvas._ctx = ctx;
    canvas._size = cssSize;
    canvas._dpr = dpr;
    drawCanvas(canvas);

    // iOS Safari·인앱 브라우저에서도 화면이 흔들리지 않게 터치 스크롤/확대를 막습니다.
    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    // 한 번에 하나의 손가락/펜만 추적해 두 손가락이 섞여도 획이 튀지 않게 합니다.
    let activePointerId = null;
    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
        y: Math.max(0, Math.min(1, (e.clientY - r.top) / Math.max(1, r.height))),
        p: e.pressure > 0 ? e.pressure : 0.5,
        t: Date.now()
      };
    }
    function scheduleDraw() {
      if (canvasRedrawRequest) return;
      canvasRedrawRequest = requestAnimationFrame(function () {
        canvasRedrawRequest = null;
        drawCanvas(canvas);
      });
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointerId !== null) return; // 이미 쓰고 있는 포인터가 있으면 두 번째 손가락은 무시
      if (e.cancelable) e.preventDefault();
      activePointerId = e.pointerId;
      try { canvas.setPointerCapture(activePointerId); } catch (err) {}
      writeState.strokes.push([getPos(e)]);
      scheduleDraw();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      if (e.cancelable) e.preventDefault();
      const st = writeState.strokes[writeState.strokes.length - 1];
      if (!st) return;
      const pt = getPos(e);
      const last = st[st.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.0022) {
        st.push(pt);
        scheduleDraw();
      }
    });
    function endStroke(e) {
      if (activePointerId === null) return;
      if (e && e.pointerId !== activePointerId) return;
      activePointerId = null; // pointercancel·lostpointercapture에서도 즉시 종료
      drawCanvas(canvas);
    }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
    canvas.addEventListener('lostpointercapture', endStroke);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }

  let resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (document.getElementById('writeCanvas')) initWriteCanvas();
    }, 180);
  });

  /* ---------- 기록 ---------- */
  function renderRecords() {
    const d = ensureDaily(todayStr());
    const records = state.records || [];
    const totalMinutes = records.reduce(function (sum, r) { return sum + (Number(r.minutes) || 0); }, 0);
    const masteredCount = Object.keys(state.mastered).filter(function (k) { return state.mastered[k] && BY_ID[k]; }).length;
    const bestMock = (state.mockAttempts || []).length ? Math.max.apply(null, state.mockAttempts.map(function (a) { return a.percent; })) : null;
    const recordHtml = records.length ? records.map(function (r) {
      return `<div class="record-item">
        <div class="record-top"><b>${escapeHtml(r.title || '한자 학습')}</b><time>${koreanDateTime(r.createdAt)}</time></div>
        <div class="record-meta"><span class="badge jade">${escapeHtml(r.category || '한자')}</span><span class="badge ink">${Number(r.minutes) || 0}분</span><span class="badge gold">내 점수 ${Number(r.score) || 0}점</span>${r.autoScore != null ? `<span class="badge ink">정답률 ${r.autoScore}%</span>` : ''}</div>
        ${r.memo ? `<p class="record-memo">“${escapeHtml(r.memo)}”</p>` : ''}
      </div>`;
    }).join('') : '<div class="empty-state"><b>아직 저장한 학습 기록이 없어요</b>미션을 마치고 [학습기록하기]를 누르면 여기에 쌓여요.</div>';
    const mockHtml = (state.mockAttempts || []).length ? state.mockAttempts.slice(0, 5).map(function (a) {
      return `<div class="record-item">
        <div class="record-top"><b>${a.size}문항 모의고사 · ${a.correct}/${a.size}</b><time>${koreanDateTime(a.createdAt)}</time></div>
        <div class="record-meta"><span class="badge ${a.passed ? 'jade' : 'red'}">${a.passed ? '합격 기준 통과' : '한 번 더'}</span><span class="badge ink">${a.percent}점</span><span class="badge ink">${formatTimer(a.seconds)}</span></div>
      </div>`;
    }).join('') : '<div class="empty-state"><b>모의고사 기록이 없어요</b>25문항부터 도전해 보세요.</div>';
    return `
    <section class="view">
      <div>
        <p class="eyebrow">학습 기록</p>
        <h1 class="display-title">오늘의 노력이 차곡차곡</h1>
        <p class="lead">학습 시간과 점수를 기록하고, 독서·학습 포트폴리오에서도 한눈에 모아 볼 수 있어요.</p>
      </div>
      <div class="card">
        <div class="records-summary">
          <div class="rstat"><b>${formatTimer(todaySeconds())}</b><span>오늘 학습 시간</span></div>
          <div class="rstat"><b>${masteredCount} / 400</b><span>외운 한자</span></div>
          <div class="rstat"><b>${records.length}개</b><span>저장한 기록</span></div>
          <div class="rstat"><b>${bestMock == null ? '—' : bestMock + '점'}</b><span>최고 모의고사 점수</span></div>
        </div>
        <div class="row" style="margin-top:14px">
          <button type="button" class="btn btn-red" data-action="open-record" data-title="오늘의 한자 학습">학습기록하기</button>
          <button type="button" class="btn btn-soft" data-action="nav" data-view="write">쓰기 연습 이어가기</button>
        </div>
        <p class="canvas-help" style="text-align:left;margin-top:10px">오늘 푼 퀴즈 ${d.quizTotal}개 · 정답 ${d.quizCorrect}개 · 익힌 한자 ${d.learned.length}자 · 쓴 글자 ${d.written.length}자</p>
      </div>

      <div class="portfolio-box">
        <div>
          <b>독서·학습 포트폴리오와 이어져 있어요</b>
          <span>[학습기록하기]로 저장하면 같은 도메인의 포트폴리오 전달함에 자동으로 들어가요. 포트폴리오에서 [외부 학습기록 확인]을 누르면 학습노트에 합쳐져요.</span>
        </div>
        <a class="btn btn-primary" href="${PORTFOLIO_URL}" target="_blank" rel="noopener">포트폴리오에서 확인하기 →</a>
      </div>

      <div class="card">
        <div class="row-between"><h2 class="section-title" style="font-size:22px">저장한 학습 기록</h2><span class="pill">총 ${totalMinutes}분</span></div>
        <div class="record-list" style="margin-top:12px">${recordHtml}</div>
      </div>

      <div class="card">
        <h2 class="section-title" style="font-size:22px">모의고사 기록</h2>
        <div class="record-list" style="margin-top:12px">${mockHtml}</div>
      </div>
    </section>`;
  }

  /* ---------- 학습기록 모달 ---------- */
  let recordCtx = null;

  function openRecordModal(title) {
    const d = ensureDaily(todayStr());
    const sec = todaySeconds();
    const autoMinutes = Math.max(1, Math.round(sec / 60));
    const autoScore = d.quizTotal ? Math.round((d.quizCorrect / d.quizTotal) * 100) : (d.missionDone ? 100 : 80);
    const defaultSelf = autoScore;
    recordCtx = { title: title || (d.missionDone ? '오늘의 10분 한자 미션' : '한자 학습 기록'), autoMinutes: autoMinutes, autoScore: autoScore };
    const summary = d.quizTotal ? `오늘 퀴즈 ${d.quizCorrect}/${d.quizTotal} 정답 · 익힌 한자 ${d.learned.length}자` : `익힌 한자 ${d.learned.length}자 · 쓴 글자 ${d.written.length}자`;
    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-overlay">
        <div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="recordModalTitle">
          <div class="modal-head">
            <h2 class="modal-title" id="recordModalTitle">학습기록하기</h2>
            <button type="button" class="sheet-close" data-action="close-record" aria-label="닫기">${ICONS.close}</button>
          </div>
          <div class="modal-body" id="recordModalBody">
            <div class="auto-grid">
              <div class="auto-box"><span>이용시간 (자동 측정)</span><b>${autoMinutes}분</b><small>오늘 누적 ${formatTimer(sec)}</small></div>
              <div class="auto-box"><span>오늘 점수 (자동)</span><b>${autoScore}점</b><small>${escapeHtml(summary)}</small></div>
            </div>
            <div class="form-row">
              <label class="form-label" for="selfScoreRange">내 점수 (자가평가)</label>
              <div class="score-row">
                <input class="range" id="selfScoreRange" type="range" min="0" max="100" step="5" value="${defaultSelf}" aria-label="내 점수 자가평가">
                <div class="score-value" id="selfScoreValue">${defaultSelf}</div>
              </div>
              <div class="form-hint">0점부터 100점까지, 오늘 스스로에게 주고 싶은 점수를 골라요.</div>
            </div>
            <div class="form-row">
              <label class="form-label" for="recordMemo">한 줄 소감</label>
              <textarea class="textarea" id="recordMemo" maxlength="80" placeholder="오늘 가장 기억에 남는 한자나 느낌을 한 줄로 적어 보세요."></textarea>
              <div class="form-hint">최대 80자 · 오늘 푼 문제 ${d.quizTotal}개 · 익힌 한자 ${d.learned.length}자 · 쓴 글자 ${d.written.length}자</div>
              <div class="form-error hidden" id="recordError"></div>
            </div>
            <div class="form-row">
              <span class="form-label">저장될 제목</span>
              <div class="input" style="display:flex;align-items:center;background:#f8f1e3">${escapeHtml(recordCtx.title)}</div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-soft" data-action="close-record">취소</button>
              <button type="button" class="btn btn-red" data-action="save-record">저장하기</button>
            </div>
          </div>
        </div>
      </div>`;
    document.body.classList.add('modal-open');
  }

  function closeRecordModal() {
    document.getElementById('modalRoot').innerHTML = '';
    document.body.classList.remove('modal-open');
    recordCtx = null;
    render();
  }

  function saveRecord() {
    if (!recordCtx) return;
    const memoEl = document.getElementById('recordMemo');
    const scoreEl = document.getElementById('selfScoreRange');
    const errEl = document.getElementById('recordError');
    const memo = memoEl ? memoEl.value.trim() : '';
    if (!memo) {
      if (errEl) { errEl.textContent = '한 줄 소감을 적어 주세요.'; errEl.classList.remove('hidden'); }
      if (memoEl) memoEl.focus();
      return;
    }
    const selfScore = Math.max(0, Math.min(100, Number(scoreEl ? scoreEl.value : recordCtx.autoScore) || 0));
    const now = new Date();
    const date = todayStr(now);
    const d = ensureDaily(date);
    const id = 'hanja-' + date + '-' + now.getTime().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    const record = {
      id: id, date: date, category: '한자', title: recordCtx.title,
      minutes: recordCtx.autoMinutes, score: selfScore, memo: memo,
      sourceApp: 'hanja-5ii', createdAt: now.toISOString(),
      autoScore: recordCtx.autoScore, learned: d.learned.length, written: d.written.length, quizTotal: d.quizTotal
    };
    state.records = state.records || [];
    state.records.unshift(record);
    d.recordsSaved = (d.recordsSaved || 0) + 1;
    saveState();
    // reading-portfolio v60 수신 브릿지: 같은 도메인의 localStorage 인박스에 추가
    let inbox = readJSON(INBOX_KEY, []);
    if (!Array.isArray(inbox)) inbox = [];
    inbox.push({
      id: id, date: date, category: '한자', title: recordCtx.title,
      minutes: recordCtx.autoMinutes, score: selfScore, memo: memo,
      sourceApp: 'hanja-5ii', createdAt: now.toISOString()
    });
    const inboxOk = writeJSON(INBOX_KEY, inbox);
    const body = document.getElementById('recordModalBody');
    const heading = document.getElementById('recordModalTitle');
    if (heading) heading.textContent = '저장 완료';
    if (body) {
      body.innerHTML = `
        <div class="success-wrap">
          <div class="success-seal">記</div>
          <h3>학습 기록을 저장했어요!</h3>
          <p>${inboxOk ? '포트폴리오 전달함에도 넣어 두었어요. 아래 버튼으로 바로 확인할 수 있어요.' : '앱 기록은 저장됐지만 포트폴리오 전달함에 넣지 못했어요. 브라우저 저장 공간을 확인해 주세요.'}</p>
          <div class="saved-summary">
            <b>${escapeHtml(recordCtx.title)}</b><br>
            ${recordCtx.autoMinutes}분 · 내 점수 ${selfScore}점 · 자동 정답률 ${recordCtx.autoScore}%<br>
            소감: “${escapeHtml(memo)}”
          </div>
          <a class="btn btn-primary btn-wide portfolio-link" href="${PORTFOLIO_URL}" target="_blank" rel="noopener">
            포트폴리오에서 확인하기 →
            <small>?importStudy=1 로 전달함을 비우고 학습노트에 합쳐요</small>
          </a>
          <button type="button" class="btn btn-soft btn-wide" data-action="close-record">계속 학습하기</button>
        </div>`;
    }
  }

  /* ---------- 소리 듣기 ---------- */
  function speakHanja(id) {
    const h = BY_ID[id];
    if (!h) return;
    if (!('speechSynthesis' in window)) {
      showToast('이 브라우저에서는 소리 듣기를 쓸 수 없어요.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(h.hunum);
      u.lang = 'ko-KR';
      u.rate = 0.88;
      window.speechSynthesis.speak(u);
      showToast(`${h.char} — ${h.hunum}`);
    } catch (e) {
      showToast('소리 듣기를 시작하지 못했어요.');
    }
  }

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  /* ---------- 화면 전환 ---------- */
  let view = 'home';
  let detailId = null;
  let lastScroll = 0;

  function setView(nextView) {
    view = nextView;
    closeSheetSilent();
    if (view !== 'mock') {
      exam = null; // 다른 화면으로 가면 진행 중이거나 끝난 모의고사 화면은 닫아요.
    }
    if (view === 'write') {
      if (writeState.mode === 'mission') {
        writeState.mode = 'free';
        writeState.queue = writePool().map(function (h) { return h.id; });
        writeState.strokes = [];
      }
    }
    render();
    window.scrollTo(0, 0);
  }

  function closeSheetSilent() {
    const sr = document.getElementById('sheetRoot');
    if (sr && sr.innerHTML.trim()) sr.innerHTML = '';
    document.body.classList.remove('sheet-open');
    detailId = null;
  }

  function afterRender() {
    if (view === 'dex') refreshDexList();
    if (document.getElementById('writeCanvas')) initWriteCanvas();
    updateTimerUI();
    updateNav();
  }

  function updateNav() {
    let navView = view;
    if (view === 'mission') navView = 'home';
    document.querySelectorAll('.tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === navView);
      if (b.getAttribute('data-view') === navView) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }

  function render() {
    const main = document.getElementById('main');
    const focusMode = view === 'mission' || (view === 'mock' && exam && !exam.result);
    document.body.classList.toggle('in-focus', focusMode);
    if (view === 'home') main.innerHTML = renderHome();
    else if (view === 'mission') main.innerHTML = renderMission();
    else if (view === 'dex') main.innerHTML = renderDex();
    else if (view === 'mock') main.innerHTML = renderMock();
    else if (view === 'write') main.innerHTML = renderWrite();
    else if (view === 'records') main.innerHTML = renderRecords();
    else main.innerHTML = renderHome();
    afterRender();
  }

  /* ---------- 미션 동작 ---------- */
  function missionLearnDone(kind, id) {
    const d = ensureDaily(todayStr());
    if (d.learned.indexOf(id) === -1) d.learned.push(id);
    state.mastered[id] = true;
    if (kind === 'review') d.missionProgress.review = Math.min(d.plan.review.length, d.missionProgress.review + 1);
    if (kind === 'new') d.missionProgress.new = Math.min(d.plan.new.length, d.missionProgress.new + 1);
    saveState();
    render();
    window.scrollTo(0, 0);
  }

  function answerMissionQuiz(index) {
    const d = ensureDaily(todayStr());
    const qi = d.missionProgress.quiz;
    const q = d.plan.quiz[qi];
    if (!q || d.missionAnswers[qi]) return;
    const correct = index === q.answer;
    d.missionAnswers[qi] = { chosen: index, correct: correct };
    d.quizTotal += 1;
    if (correct) d.quizCorrect += 1;
    saveState();
    render();
  }

  function nextMissionQuiz() {
    const d = ensureDaily(todayStr());
    const qi = d.missionProgress.quiz;
    if (!d.missionAnswers[qi]) return;
    d.missionProgress.quiz = Math.min(d.plan.quiz.length, d.missionProgress.quiz + 1);
    if (d.missionProgress.quiz >= d.plan.quiz.length) d.missionDone = false;
    saveState();
    render();
    window.scrollTo(0, 0);
  }

  function writingDoneAction() {
    const h = BY_ID[writeState.charId];
    if (!h) return;
    if (!writeState.strokes.length) {
      showToast('먼저 격자 안에 한자를 써 보세요.');
      return;
    }
    const d = ensureDaily(todayStr());
    const already = d.written.indexOf(h.id) !== -1;
    state.mastered[h.id] = true;
    if (!already) d.written.push(h.id);
    if (view === 'mission' && writeState.mode === 'mission') {
      d.missionProgress.write = Math.min(d.plan.writing.length, d.missionProgress.write + 1);
      if (d.missionProgress.write >= d.plan.writing.length) d.missionDone = true;
      saveState();
      render();
      window.scrollTo(0, 0);
      if (d.missionProgress.write >= d.plan.writing.length) showToast('쓰기 3자까지 모두 완료했어요!');
      return;
    }
    // 자유 쓰기: 다음 글자로 넘기기
    let pool = (writeState.queue && writeState.queue.length) ? writeState.queue.slice() : writePool().map(function (x) { return x.id; });
    if (writeState.mode === 'daily') pool = d.plan.writing.slice();
    if (!pool.length) pool = WRITING.map(function (x) { return x.id; });
    let pos = pool.indexOf(h.id);
    if (pos === -1) pos = 0;
    const nextId = pool[(pos + 1) % pool.length];
    saveState();
    setWriteChar(nextId, { queue: pool, mode: writeState.mode });
    render();
    window.scrollTo(0, 0);
    showToast(already ? '한 번 더 썼어요! 다음 글자로 넘어가요.' : '잘 썼어요! 다음 글자로 넘어가요.');
  }

  function stepWriting(dir) {
    let pool = (writeState.queue && writeState.queue.length) ? writeState.queue.slice() : writePool().map(function (x) { return x.id; });
    if (!pool.length) pool = WRITING.map(function (x) { return x.id; });
    let pos = pool.indexOf(writeState.charId);
    if (pos === -1) pos = 0;
    const nextId = pool[(pos + dir + pool.length) % pool.length];
    setWriteChar(nextId, { queue: pool, mode: writeState.mode });
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- 이벤트 ---------- */
  function openWrongPractice() {
    const notes = (state.wrongNotes || []).slice(0, 30);
    const qs = QZ.makePracticeFromWrong(notes);
    if (!qs.length) { showToast('다시 풀 오답 문제가 없어요.'); return; }
    startExam(qs.length, { questions: qs, fromWrong: true, title: '오답 다시 풀기' });
  }

  document.addEventListener('click', function (e) {
    // 시트 바깥을 누르면 닫기
    if (e.target && e.target.classList && e.target.classList.contains('sheet-overlay')) {
      closeDetail();
      return;
    }
    if (e.target && e.target.classList && e.target.classList.contains('modal-overlay')) {
      // 학습기록 입력 중 실수로 바깥을 눌러 닫히지 않게 그대로 둡니다.
      return;
    }
    const btn = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');

    switch (action) {
      case 'nav': {
        const next = btn.getAttribute('data-view');
        if (next) setView(next);
        break;
      }
      case 'timer-toggle': {
        timer.manualPause = !timer.manualPause;
        timer.lastTick = Date.now();
        saveTimer();
        updateTimerUI();
        showToast(timer.manualPause ? '타이머를 잠시 멈췄어요.' : '타이머를 다시 시작했어요.');
        break;
      }
      case 'mission-start': {
        closeSheetSilent();
        view = 'mission';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'mission-learn': {
        missionLearnDone(btn.getAttribute('data-kind'), id);
        break;
      }
      case 'mission-option': {
        answerMissionQuiz(Number(btn.getAttribute('data-index')));
        break;
      }
      case 'mission-next-quiz': {
        nextMissionQuiz();
        break;
      }
      case 'open-detail': {
        openDetail(id);
        break;
      }
      case 'close-sheet': {
        closeDetail();
        break;
      }
      case 'detail-prev':
      case 'detail-next': {
        openDetail(id);
        const panel = document.querySelector('.sheet-body');
        if (panel) panel.scrollTop = 0;
        break;
      }
      case 'master-toggle': {
        if (state.mastered[id]) delete state.mastered[id];
        else state.mastered[id] = true;
        saveState();
        if (detailId) renderDetailSheet();
        showToast(state.mastered[id] ? '외운 한자로 표시했어요.' : '다시 복습할 한자로 바꿨어요.');
        break;
      }
      case 'to-writing': {
        closeSheetSilent();
        const pool = writePool().map(function (h) { return h.id; });
        setWriteChar(id, { queue: pool.length ? pool : WRITING.map(function (h) { return h.id; }), mode: 'free' });
        view = 'write';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'speak': {
        speakHanja(id);
        break;
      }
      case 'dex-level': {
        dexFilter.level = btn.getAttribute('data-level') || '전체';
        document.querySelectorAll('.chip-btn[data-action="dex-level"]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-level') === dexFilter.level);
        });
        refreshDexList();
        break;
      }
      case 'exam-start': {
        const size = Number(btn.getAttribute('data-size')) || 25;
        startExam(size);
        break;
      }
      case 'exam-option': {
        if (!exam || exam.result) break;
        exam.answers[exam.index] = Number(btn.getAttribute('data-index'));
        exam.exitArmed = false;
        render();
        break;
      }
      case 'exam-goto': {
        if (!exam || exam.result) break;
        exam.index = Math.max(0, Math.min(exam.size - 1, Number(btn.getAttribute('data-index')) || 0));
        exam.exitArmed = false;
        render();
        break;
      }
      case 'exam-prev': {
        if (!exam || exam.result) break;
        exam.index = Math.max(0, exam.index - 1);
        exam.exitArmed = false;
        render();
        break;
      }
      case 'exam-next': {
        if (!exam || exam.result) break;
        if (exam.answers[exam.index] == null) { showToast('먼저 답을 골라 주세요.'); break; }
        if (exam.index < exam.size - 1) { exam.index += 1; render(); window.scrollTo(0, 0); }
        break;
      }
      case 'exam-submit': {
        if (!exam || exam.result) break;
        const firstMissing = exam.answers.findIndex(function (a) { return a == null; });
        if (firstMissing !== -1) {
          exam.index = firstMissing;
          render();
          showToast(`${firstMissing + 1}번 문항에 아직 고르지 않은 답이 있어요.`);
          break;
        }
        gradeExam();
        break;
      }
      case 'exam-exit': {
        if (!exam) break;
        if (!exam.exitArmed) {
          exam.exitArmed = true;
          showToast('한 번 더 누르면 모의고사를 나갑니다. (지금까지 답은 저장되지 않아요)');
          break;
        }
        exam = null;
        view = 'mock';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'exam-new': {
        exam = null;
        view = 'mock';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'exam-retry-wrong': {
        openWrongPractice();
        break;
      }
      case 'delete-wrong': {
        state.wrongNotes = (state.wrongNotes || []).filter(function (n) { return n.id !== id; });
        saveState();
        render();
        showToast('오답 한 문제를 지웠어요.');
        break;
      }
      case 'open-record': {
        openRecordModal(btn.getAttribute('data-title') || null);
        break;
      }
      case 'close-record': {
        closeRecordModal();
        break;
      }
      case 'save-record': {
        saveRecord();
        break;
      }
      case 'write-undo': {
        if (!writeState.strokes.length) { showToast('되돌릴 획이 없어요.'); break; }
        writeState.strokes.pop();
        drawCanvas(document.getElementById('writeCanvas'));
        break;
      }
      case 'write-clear': {
        if (!writeState.strokes.length) break;
        writeState.strokes = [];
        drawCanvas(document.getElementById('writeCanvas'));
        break;
      }
      case 'write-done': {
        writingDoneAction();
        break;
      }
      case 'write-prev': {
        stepWriting(-1);
        break;
      }
      case 'write-next': {
        stepWriting(1);
        break;
      }
      case 'write-daily': {
        const d = ensureDaily(todayStr());
        setWriteChar(d.plan.writing[0], { queue: d.plan.writing.slice(), mode: 'daily' });
        render();
        window.scrollTo(0, 0);
        showToast('오늘의 쓰기 3자를 불러왔어요.');
        break;
      }
      case 'write-random': {
        let pool = WRITING.filter(function (h) { return h.id !== writeState.charId; });
        const h = pool[Math.floor(Math.random() * pool.length)] || WRITING[0];
        setWriteChar(h.id, { queue: pool.map(function (x) { return x.id; }), mode: 'free' });
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'write-pick': {
        const pool = writePool().map(function (h) { return h.id; });
        setWriteChar(id, { queue: pool.length ? pool : WRITING.map(function (h) { return h.id; }), mode: 'free' });
        render();
        window.scrollTo(0, 0);
        break;
      }
      default:
        break;
    }
  });

  document.addEventListener('input', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'dexSearch') {
      dexFilter.q = t.value;
      refreshDexList();
    } else if (t.id === 'writeSearch') {
      writeFilter.q = t.value;
      refreshWritePicker();
    } else if (t.id === 'selfScoreRange') {
      const v = document.getElementById('selfScoreValue');
      if (v) v.textContent = t.value;
    } else if (t.id === 'recordMemo') {
      const err = document.getElementById('recordError');
      if (err) err.classList.add('hidden');
    }
  });

  document.addEventListener('change', function (e) {
    const t = e.target;
    if (!t) return;
    if (t.id === 'dexWritingOnly') {
      dexFilter.writingOnly = t.checked;
      refreshDexList();
    } else if (t.id === 'dexMasteredOnly') {
      dexFilter.masteredOnly = t.checked;
      refreshDexList();
    } else if (t.id === 'writeLevel') {
      writeFilter.level = t.value;
      refreshWritePicker();
    } else if (t.id === 'writeGuideToggle') {
      writeState.guide = t.checked;
      drawCanvas(document.getElementById('writeCanvas'));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (document.getElementById('modalRoot').innerHTML.trim()) {
        closeRecordModal();
      } else if (sheetOpen()) {
        closeDetail();
      }
    }
  });
  function sheetOpen() {
    const sr = document.getElementById('sheetRoot');
    return !!(sr && sr.innerHTML.trim());
  }

  /* ---------- 시작 ---------- */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }
  setInterval(tickTimer, 1000);
  updateTimerUI();
  render();
})();
