/* 어문회 준5급·6급 한자 마스터 — 화면과 학습 흐름 */
(function () {
  'use strict';

  const APP = window.HANJA_DATA;
  const DG = window.HANJA_DIAGRAMS;
  const QZ = window.HANJA_QUIZ;
  const BATTLE = window.HANJA_BATTLE;
  if (!APP || !DG || !QZ || !BATTLE) {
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
    return { mastered: {}, unknown: {}, daily: {}, records: [], wrongNotes: [], mockAttempts: [], wrongQueue: {} };
  }
  let state = readJSON(STATE_KEY, null);
  if (!state || typeof state !== 'object') state = defaultState();
  ['mastered', 'daily', 'records', 'wrongNotes', 'mockAttempts'].forEach(function (k) {
    if (!state[k] || typeof state[k] !== 'object') state[k] = (k === 'mastered' || k === 'daily') ? {} : [];
  });
  if (!state.unknown || typeof state.unknown !== 'object' || Array.isArray(state.unknown)) state.unknown = {};
  if (!state.wrongQueue || typeof state.wrongQueue !== 'object' || Array.isArray(state.wrongQueue)) state.wrongQueue = {};
  if (!state.writing || typeof state.writing !== 'object' || Array.isArray(state.writing)) state.writing = {};
  if (typeof state.writing.stars3 !== 'number') state.writing.stars3 = 0;
  if (typeof state.writing.total !== 'number') state.writing.total = 0;
  function ensureBattleState() {
    if (!state.battle || typeof state.battle !== 'object' || Array.isArray(state.battle)) state.battle = {};
    const b = state.battle;
    ['stageStars', 'stageBest', 'stamps', 'conquered', 'badgeDates'].forEach(function (k) {
      if (!b[k] || typeof b[k] !== 'object' || Array.isArray(b[k])) b[k] = {};
    });
    if (typeof b.wins !== 'number') b.wins = 0;
    if (typeof b.losses !== 'number') b.losses = 0;
    if (typeof b.maxCombo !== 'number') b.maxCombo = 0;
    if (typeof b.speedBest !== 'number') b.speedBest = 0;
    if (typeof b.speedPlays !== 'number') b.speedPlays = 0;
    if (typeof b.speedBestAt !== 'string') b.speedBestAt = '';
    if (typeof b.grade !== 'string') b.grade = '전체';
    if (typeof b.titleId !== 'string') b.titleId = 'apprentice';
    if (typeof b.titleUpdatedAt !== 'string') b.titleUpdatedAt = '';
    return b;
  }
  ensureBattleState();
  function saveState() { return writeJSON(STATE_KEY, state); }
  function unknownIds() {
    return HANJA.filter(function (h) { return state.unknown[h.id]; }).map(function (h) { return h.id; });
  }

  /* ---------- 오답 복습 큐(Spaced / Mistake Review Queue) ---------- */
  function wrongQueueEntries() {
    const q = state.wrongQueue || {};
    return Object.keys(q).map(function (k) {
      const v = q[k];
      if (!v || typeof v !== 'object') return null;
      if (!v.id) v.id = k;
      return v;
    }).filter(Boolean);
  }
  function wrongQueueStats() {
    const today = todayStr();
    const entries = wrongQueueEntries();
    const quiz = entries.filter(function (e) { return e.type === 'quiz'; });
    const write = entries.filter(function (e) { return e.type === 'write'; });
    const due = entries.filter(function (e) { return e.lastWrongDate && e.lastWrongDate < today; });
    return { total: entries.length, due: due.length, entries: entries, quiz: quiz, write: write, dueEntries: due };
  }
  function wrongQueueBannerHtml(placement) {
    const st = wrongQueueStats();
    if (!st.total) {
      if (placement === 'mock' || placement === 'write') return '<div class="wrong-queue-empty">밀린 오답 없음 🎉</div>';
      return '';
    }
    return `<div class="wrong-queue-banner ${placement === 'write' ? 'compact' : ''}" data-count="${st.total}" data-due="${st.due}">
      <span class="wrong-queue-icon" aria-hidden="true">🔁</span>
      <span class="wrong-queue-copy"><b>복습할 틀린 문제 ${st.total}건</b>${st.due ? `<small>어제 이전 ${st.due}건은 오늘 퀴즈에 자동으로 섞여 나와요</small>` : '<small>맞히면 오답에서 졸업해요</small>'}</span>
      <button type="button" class="btn btn-soft btn-small wrong-queue-btn" data-action="wrong-queue-review">오답 복습 바로 풀기</button>
    </div>`;
  }
  function upsertWrongQueueQuiz(q, date) {
    const meta = QZ.queueMetaForQuestion ? QZ.queueMetaForQuestion(q) : null;
    if (!meta || !meta.key) return null;
    const prev = state.wrongQueue[meta.key];
    const entry = prev && typeof prev === 'object' ? prev : {
      id: meta.id, type: 'quiz', mode: meta.mode, char: meta.char, hunum: meta.hunum,
      wrongCount: 0, lastWrongDate: date, lastTriedDate: date, streak: 0
    };
    entry.id = entry.id || meta.id;
    entry.type = 'quiz';
    entry.mode = meta.mode || entry.mode;
    entry.char = meta.char || entry.char || '';
    entry.hunum = meta.hunum || entry.hunum || '';
    entry.wrongCount = (entry.wrongCount || 0) + 1;
    entry.lastWrongDate = date;
    entry.lastTriedDate = date;
    entry.streak = 0;
    state.wrongQueue[meta.key] = entry;
    return entry;
  }
  function upsertWrongQueueWrite(h, date) {
    const key = 'write:' + h.id;
    const prev = state.wrongQueue[key];
    const entry = prev && typeof prev === 'object' ? prev : {
      id: h.id, type: 'write', char: h.char, hunum: h.hunum,
      wrongCount: 0, lastWrongDate: date, lastTriedDate: date, streak: 0
    };
    entry.id = h.id;
    entry.type = 'write';
    entry.char = h.char;
    entry.hunum = h.hunum;
    entry.wrongCount = (entry.wrongCount || 0) + 1;
    entry.lastWrongDate = date;
    entry.lastTriedDate = date;
    entry.streak = 0;
    state.wrongQueue[key] = entry;
    return entry;
  }
  function graduateWrongQueue(q) {
    const key = QZ.questionQueueKey ? QZ.questionQueueKey(q) : '';
    if (key && state.wrongQueue[key]) {
      delete state.wrongQueue[key];
      return true;
    }
    return false;
  }
  function buildPlanForDate(date) {
    const plan = QZ.buildDailyPlan(date);
    const due = wrongQueueStats().dueEntries.filter(function (e) { return e.type === 'quiz'; });
    if (!due.length) return plan;
    const rng = QZ.mulberry32(QZ.hashStr(date + '|wrong-queue-plan-v1'));
    const dueQs = QZ.makeQuestionsFromQueue(due, { max: 2, rng: rng, includeSubjective: false });
    if (!dueQs.length) return plan;
    const used = {};
    dueQs.forEach(function (q) { const k = QZ.questionQueueKey(q); if (k) used[k] = true; });
    const rest = plan.quiz.filter(function (q) { return !used[QZ.questionQueueKey(q)]; });
    plan.quiz = dueQs.concat(rest).slice(0, plan.quiz.length);
    return plan;
  }

  function ensureDaily(date) {
    if (!state.daily[date]) {
      state.daily[date] = {
        plan: buildPlanForDate(date),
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
    if (!d.plan || !Array.isArray(d.plan.review)) d.plan = buildPlanForDate(date);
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
      const elapsed = (Date.now() - exam.startedAt) / 1000;
      if (exam.limitSec) {
        const remaining = Math.max(0, exam.limitSec - elapsed);
        examClock.textContent = formatTimer(remaining);
        const chip = document.getElementById('examTimerChip');
        if (chip) chip.classList.toggle('urgent', remaining <= 300);
        if (remaining <= 0 && !exam.autoSubmitted) {
          exam.autoSubmitted = true;
          gradeExam({ auto: true });
          return;
        }
      } else {
        examClock.textContent = formatTimer(elapsed);
      }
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
    if (typeof isConquered === 'function' && isConquered(h.id)) tags.push('<span class="badge red">정복</span>');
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
      return `<div class="word-row"><span class="word-hanja">${escapeHtml(w.hanja)}</span><span class="word-reading">${escapeHtml(w.reading)}</span>${w.mean ? `<span class="word-mean">${escapeHtml(w.mean)}</span>` : ''}</div>`;
    }).join('');
    return `<div class="words-box"><span class="comp-label">활용 한자어</span><div class="words-list">${rows}</div></div>`;
  }

  function highlightedSentenceHtml(h) {
    const sent = h.sentence || '';
    const mark = h.sentenceWord || '';
    if (!sent) return '';
    if (!mark || sent.indexOf(mark) === -1) return escapeHtml(sent);
    return sent.split(mark).map(escapeHtml).join(`<mark class="q-mark">${escapeHtml(mark)}</mark>`);
  }

  /* ---------- 플래시카드 (복습·신출·모르는 한자 모음) ---------- */
  let flashOpenFor = null;

  function flashCardFrontHtml(h, opts) {
    const open = flashOpenFor === h.id;
    const inner = `
      <span class="flash-topline"><span class="flash-kind">${escapeHtml(opts.kindLabel || '플래시카드')}</span><span class="flash-count">${opts.idx + 1} / ${opts.total}</span></span>
      <span class="flash-hanja" aria-hidden="true">${escapeHtml(h.char)}</span>
      <span class="flash-sentence">${highlightedSentenceHtml(h)}</span>`;
    if (!open) {
      return `<button type="button" class="flash-card" data-action="flash-flip" data-id="${h.id}" aria-label="${escapeHtml(h.char)} 카드를 눌러 뜻과 소리 보기">
        ${inner}
        <span class="flash-tap">카드를 탭하면 뜻·음·설명이 나타나요</span>
      </button>`;
    }
    return `<div class="flash-card flipped">
      ${inner}
      <span class="flash-tap open">답을 확인했어요. 알고 있었나요?</span>
    </div>`;
  }

  function flashKnownUnknownHtml(opts) {
    const mode = opts.mode || 'mission';
    const kindAttr = opts.kind ? ` data-kind="${escapeHtml(opts.kind)}"` : '';
    return `<div class="flash-actions">
      <button type="button" class="btn btn-jade flash-btn" data-action="flash-known" data-mode="${mode}"${kindAttr} data-id="${opts.id}">○ 안다</button>
      <button type="button" class="btn btn-soft flash-btn unknown" data-action="flash-unknown" data-mode="${mode}"${kindAttr} data-id="${opts.id}">✕ 모른다</button>
    </div>
    <p class="flash-hint">‘모른다’로 고른 한자는 <b>모르는 한자 모음</b>에 담겨 따로 반복할 수 있어요.</p>`;
  }

  function renderFlashCard(h, opts) {
    const open = flashOpenFor === h.id;
    return `<div class="card learn-card flash-learn-card">
      <div class="progress-line">
        <div class="progress-track"><div class="progress-fill" style="width:${Math.round((opts.idx / opts.total) * 100)}%"></div></div>
        <span class="progress-text">${opts.idx + 1} / ${opts.total}자</span>
      </div>
      ${flashCardFrontHtml(h, opts)}
      ${open ? `<div class="flash-answer">${hanjaDetailHtml(h)}</div>
        <div class="learn-actions"><button type="button" class="btn btn-ghost btn-small" data-action="speak" data-id="${h.id}">${ICONS.volume} 소리 듣기</button></div>
        ${flashKnownUnknownHtml({ mode: 'mission', kind: opts.kind, id: h.id })}` : ''}
    </div>`;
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
      { key: 'review', done: done.review, num: done.review ? '✓' : '1', title: '6급 복습', sub: '카드를 탭해 뜻·음을 확인하는 6급 한자 5자', status: done.review ? '완료' : (done.review ? '' : '5자') },
      { key: 'new', done: done.new, num: done.new ? '✓' : '2', title: '준5급 신출', sub: '예문과 함께 새로 배우는 한자 3자', status: done.new ? '완료' : '3자' },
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
          <button type="button" class="hero-battle-btn" data-action="nav" data-view="battle">🔥 한자 마법 배틀</button>
        </div>
        <div class="hero-stats">
          <div class="hero-stat"><b>${masteredCount}<span style="font-size:13px;opacity:.75"> / 400</span></b><span>외운 한자</span></div>
          <div class="hero-stat"><b>${accuracyText(d)}</b><span>오늘 정답률</span></div>
          <div class="hero-stat"><b>${formatTimer(todaySeconds())}</b><span>오늘 학습 시간</span></div>
        </div>
      </div>

      ${wrongQueueBannerHtml('home')}
      ${renderBattleBanner()}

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
              <button type="button" class="quick-card quick-battle" data-action="nav" data-view="battle">
                <span class="quick-icon">🔥</span>
                <span><b>한자 마법 배틀</b><small>몬스터를 물리치고 한자 정복!</small></span>
              </button>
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
              <button type="button" class="quick-card" data-action="nav" data-view="length">
                <span class="quick-icon">${navIcon('<path d="M4 12h3l3-7 4 14 3-7h3"/>')}</span>
                <span><b>장음 익히기</b><small>소리 길게 읽는 한자 · 고르기 퀴즈</small></span>
              </button>
              <button type="button" class="quick-card quick-unknown" data-action="nav" data-view="cards">
                <span class="quick-icon">${navIcon('<rect x="4" y="5" width="13" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v12"/><path d="M8.5 12h4"/><path d="M10.5 10v4"/>')}</span>
                <span><b>모르는 한자 모음 ${unknownIds().length}자</b><small>‘모른다’고 고른 한자만 다시 보기</small></span>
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
        ${missionHeader(0, '6급 복습', '예문과 한자를 보고, 탭해서 답을 확인해요')}
        ${renderFlashCard(h, { kind: 'review', kindLabel: '6급 복습 카드', idx: p.review, total: plan.review.length })}
      </section>`;
    }
    if (!done.new) {
      const h = BY_ID[plan.new[p.new]];
      return `<section class="view">
        ${missionHeader(1, '준5급 신출', '예문과 한자를 보고, 탭해서 답을 확인해요')}
        ${renderFlashCard(h, { kind: 'new', kindLabel: '준5급 신출 카드', idx: p.new, total: plan.new.length })}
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
    const conqueredAll = conqueredCount();
    if (cnt) cnt.textContent = `400자 중 ${list.length}자 · 정복 ${conqueredAll}자`;
    if (!el) return;
    if (!list.length) {
      el.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><b>찾는 한자가 없어요</b>검색어나 급수 필터를 바꿔 보세요.</div>';
      return;
    }
    el.innerHTML = list.map(function (h) {
      const conquered = isConquered(h.id);
      const master = !!state.mastered[h.id];
      return `<button type="button" class="hanja-card ${master ? 'mastered' : ''} ${conquered ? 'conquered' : ''}" data-action="open-detail" data-id="${h.id}" aria-label="${escapeHtml(h.char + ' ' + h.hunum + (conquered ? ' 정복' : '') + ' 상세 보기')}">
        <span class="level-flag">${escapeHtml(h.level)}</span>
        ${h.writing ? '<span class="writing-dot" title="쓰기 대상"></span>' : ''}
        <span class="char">${escapeHtml(h.char)}</span>
        <span class="hun">${escapeHtml(h.hunum)}</span>
        ${conquered ? '<span class="conquer-stamp" aria-hidden="true">정복</span>' : ''}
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
        <p class="lead">객관식(훈·음, 뜻풀이, 반의자·유의자, 부수, 장단음, 동음이의어)에 실제 시험처럼 <b>주관식</b> — 훈·음 쓰기, 한자어 독음 쓰기, 두 글자 손쓰기 — 를 더했어요. 70% 이상 맞히면 합격 기준이에요.</p>
        ${wrongQueueBannerHtml('mock')}
      </div>
      <div class="mock-intro">
        <div class="mock-size-grid">
          <div class="mock-size-card">
            <span class="pill">짧게 10~15분</span>
            <strong>25문항</strong>
            <span>기출 유형을 골고루 맛보는 실전 모의고사<br>18문항 이상 맞히면 합격</span>
            <div class="exam-mode-pick" role="group" aria-label="25문항 출제 방식">
              <button type="button" class="btn btn-soft btn-small" data-action="exam-start" data-size="25" data-mode="objective">객관식만</button>
              <button type="button" class="btn btn-primary btn-small" data-action="exam-start" data-size="25" data-mode="mixed">주관식 포함 실전형</button>
            </div>
          </div>
          <div class="mock-size-card">
            <span class="pill">실전 감각 20~30분</span>
            <strong>50문항</strong>
            <span>준5급 시험의 절반 규모로 집중력 기르기<br>35문항 이상 맞히면 합격</span>
            <div class="exam-mode-pick" role="group" aria-label="50문항 출제 방식">
              <button type="button" class="btn btn-soft btn-small" data-action="exam-start" data-size="50" data-mode="objective">객관식만</button>
              <button type="button" class="btn btn-red btn-small" data-action="exam-start" data-size="50" data-mode="mixed">주관식 포함 실전형</button>
            </div>
          </div>
          <div class="mock-size-card mock-full-card">
            <div class="mock-full-copy">
              <span class="pill">실제 시험과 같은 100문항 · 50분 제한</span>
              <strong>100문항 실전 모의고사</strong>
              <span>객관식 45 + 주관식 55 (훈·음 쓰기 24 · 독음 쓰기 19 · 두 글자 손쓰기 12)<br>70문항 이상 맞히면 합격 · 50분 타이머가 끝나면 자동으로 채점돼요.</span>
            </div>
            <button type="button" class="btn btn-red btn-wide mock-full-btn" data-action="exam-start" data-size="100" data-mode="mixed" data-limit="3000">100문항 실전 시작하기 · 50분 ⏱</button>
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

  function examCounts(questions) {
    let subjective = 0;
    questions.forEach(function (q) { if (q && q.subjective) subjective++; });
    return { subjective: subjective, objective: questions.length - subjective };
  }

  function startExam(size, opts) {
    const options = opts || {};
    const mode = options.mode || (options.questions ? 'mixed' : 'objective');
    let questions = options.questions && options.questions.length
      ? options.questions
      : QZ.makeExamQuestions(size, { mode: mode === 'mixed' ? 'mixed' : 'objective' });
    if (!options.questions || !options.questions.length) {
      const due = wrongQueueStats().dueEntries.filter(function (e) { return e.type === 'quiz'; });
      if (due.length) {
        const dueQs = QZ.makeQuestionsFromQueue(due, {
          max: Math.min(3, size),
          rng: Math.random,
          includeSubjective: mode === 'mixed'
        });
        if (dueQs.length) {
          const used = {};
          dueQs.forEach(function (q) { const k = QZ.questionQueueKey(q); if (k) used[k] = true; });
          const rest = questions.filter(function (q) { return !used[QZ.questionQueueKey(q)]; });
          questions = QZ.shuffle(dueQs.concat(rest), Math.random).slice(0, size);
        }
      }
    }
    const counts = examCounts(questions);
    const hasSubj = counts.subjective > 0;
    const limitSec = options.limitSec != null ? options.limitSec : ((mode === 'mixed' && !options.questions && questions.length >= 100) ? 50 * 60 : null);
    let title = options.title;
    if (!title) {
      if (mode === 'mixed' && questions.length >= 100) title = '실전 100문항 모의고사 · 50분';
      else if (hasSubj) title = `주관식 포함 모의고사 ${questions.length}문항`;
      else title = `기출유형 모의고사 ${questions.length}문항`;
    }
    exam = {
      size: questions.length,
      questions: questions,
      answers: new Array(questions.length).fill(null),
      index: 0,
      startedAt: Date.now(),
      limitSec: limitSec,
      mode: mode,
      hasSubj: hasSubj,
      fromWrong: !!options.fromWrong,
      fromWrongQueue: !!options.fromWrongQueue,
      title: title,
      result: null,
      exitArmed: false,
      autoSubmitted: false,
      wordStrokes: {},
      wordReveal: {}
    };
    view = 'mock';
    render();
    window.scrollTo(0, 0);
  }

  function examClockHtml() {
    const elapsed = (Date.now() - exam.startedAt) / 1000;
    if (exam.limitSec) {
      const remaining = Math.max(0, exam.limitSec - elapsed);
      return `<span class="exam-timer ${remaining <= 300 ? 'urgent' : ''}" id="examTimerChip">${ICONS.clock} <span>남은 시간</span> <span id="examClock">${formatTimer(remaining)}</span></span>`;
    }
    return `<span class="exam-timer" id="examTimerChip">${ICONS.clock} <span id="examClock">${formatTimer(elapsed)}</span></span>`;
  }

  function renderExam() {
    const q = exam.questions[exam.index];
    const idx = exam.index;
    const selected = exam.answers[idx];
    const allAnswered = exam.answers.every(function (a) { return a != null; });
    const counts = examCounts(exam.questions);
    const dots = exam.questions.map(function (qq, i) {
      const done = exam.answers[i] != null;
      return `<button type="button" class="exam-dot ${done ? 'answered' : ''} ${qq && qq.subjective ? 'subj' : ''} ${i === idx ? 'current' : ''}" data-action="exam-goto" data-index="${i}" aria-label="${i + 1}번 문항">${i + 1}</button>`;
    }).join('');
    const currentAnswered = selected != null;
    const modeTag = counts.subjective ? `객관식 ${counts.objective} + 주관식 ${counts.subjective}` : '객관식';
    const bodyHtml = q.subjective ? subjectiveBodyHtml(q, idx, selected) : questionBodyHtml(q, selected, false, 'exam-option');
    return `
    <section class="view exam-shell">
      <div class="exam-head">
        <div class="exam-head-left">
          <button type="button" class="icon-btn" data-action="exam-exit" aria-label="모의고사 나가기">${ICONS.back}</button>
          <div><b>${escapeHtml(exam.title)}</b><div class="exam-progress">문항 ${idx + 1} / ${exam.size} · ${modeTag}${exam.fromWrong ? ' · 오답 다시 풀기' : ''}</div></div>
        </div>
        ${examClockHtml()}
      </div>
      <div class="exam-dots">${dots}</div>
      <div class="card exam-card ${q.subjective ? 'exam-subj-card' : ''}">
        ${bodyHtml}
        <div class="exam-nav">
          <button type="button" class="btn btn-soft" data-action="exam-prev" ${idx === 0 ? 'disabled' : ''}>← 이전</button>
          ${idx === exam.size - 1
            ? `<button type="button" class="btn btn-red" data-action="exam-submit">${allAnswered ? '채점하기' : '채점하기 (남은 문항 확인)'}</button>`
            : `<button type="button" class="btn btn-primary" data-action="exam-next" ${currentAnswered ? '' : 'disabled'}>다음 문항 →</button>`}
        </div>
      </div>
      <p class="canvas-help">객관식은 답을 고르고, 주관식은 직접 쓴 뒤 제출하면 바로 채점돼요. 마지막에 한 번에 결과를 보고 오답 노트에 모아요.</p>
    </section>`;
  }

  /* ---------- 주관식 화면 (훈·음 쓰기 / 독음 쓰기 / 두 글자 손쓰기) ---------- */
  function subjectiveBodyHtml(q, idx, ans) {
    const answered = ans != null;
    let html = `<div class="quiz-top"><span class="q-type">${escapeHtml(q.typeLabel)}</span><span class="q-type subj-tag">주관식</span></div>
      <h2 class="q-prompt">${escapeHtml(q.prompt)}</h2>
      ${q.displayHtml ? `<div class="q-display">${q.displayHtml}</div>` : ''}`;
    if (q.subjective === 'write') return html + wordWriteBodyHtml(q, idx, ans);
    html += `<div class="subj-form">
        <label class="subj-label" for="examSubjInput">${q.inputMode === 'hunum' ? '훈(뜻) + 음(소리)' : '한글 독음'}</label>
        <div class="subj-input-row">
          <input class="subj-input" id="examSubjInput" data-index="${idx}" type="text" lang="ko" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${escapeHtml(q.placeholder || '')}" value="${answered ? escapeHtml(ans.text || '') : ''}" ${answered ? 'disabled' : ''} aria-label="주관식 답 입력">
          ${answered ? '' : `<button type="button" class="btn btn-primary subj-submit" data-action="exam-subj-submit" data-index="${idx}">제출</button>`}
        </div>
        <p class="canvas-help subj-hint">${escapeHtml(q.hint || '')}</p>
      </div>`;
    if (answered) {
      const ok = !!ans.correct;
      html += `<div class="feedback ${ok ? 'correct' : 'wrong'}">
          <div class="feedback-title">${ok ? '정답이에요! ' + ICONS.check : '아쉬워요 — 정답은 ‘' + escapeHtml(q.answerText) + '’이에요.'}</div>
          ${(!ok && ans.hint) ? `<p class="feedback-hint">${escapeHtml(ans.hint)}</p>` : ''}
          <p class="feedback-explain">${escapeHtml(q.explain)}</p>
        </div>`;
    }
    return html;
  }

  function wordStrokeSvg(char) {
    const data = (window.HANJA_STROKES || {})[char];
    if (!data || !data.strokes || !data.strokes.length) return `<span class="ww-ans-bigchar">${escapeHtml(char)}</span>`;
    const paths = data.strokes.map(function (d) { return `<path class="ww-stroke" d="${d}"></path>`; }).join('');
    const nums = (data.medians || []).map(function (m, i) {
      const x = m[0][0];
      const y = 900 - m[0][1];
      return `<g class="ww-num" transform="translate(${x} ${y})"><circle r="60"></circle><text y="27" text-anchor="middle" font-size="80">${i + 1}</text></g>`;
    }).join('');
    return `<svg class="ww-ans-svg" viewBox="0 0 1024 1024" role="img" aria-label="${escapeHtml(char)} 정답과 획순">
        <g class="so-grid" aria-hidden="true"><line x1="512" y1="30" x2="512" y2="994"/><line x1="30" y1="512" x2="994" y2="512"/></g>
        <g transform="scale(1,-1) translate(0,-900)" class="ww-strokes">${paths}</g>
        <g class="ww-nums">${nums}</g>
      </svg>`;
  }

  function wordAnswerCellsHtml(q) {
    return q.chars.map(function (c) {
      const h = BY_CHAR[c];
      return `<div class="ww-ans-cell">
          <div class="ww-ans-stage">${wordStrokeSvg(c)}</div>
          <div class="ww-ans-meta"><b>${escapeHtml(c)}</b><span>${escapeHtml(h ? h.hunum : '')}</span></div>
        </div>`;
    }).join('');
  }

  function wordWriteBodyHtml(q, idx, ans) {
    const revealed = !!exam.wordReveal[idx];
    const graded = !!(ans && ans.self);
    let html = `<div class="wordwrite-card ${graded ? (ans.correct ? 'ok' : 'no') : ''}">
        <div class="ww-canvas-wrap"><canvas id="wordWriteCanvas" width="440" height="220" aria-label="${escapeHtml(q.hanja + ' 두 칸 십자 격자에 손글씨')}"></canvas></div>`;
    if (!graded && !revealed) {
      html += `<div class="canvas-tools ww-tools">
          <button type="button" class="btn btn-soft btn-small" data-action="exam-write-undo" data-index="${idx}">↶ 되돌리기</button>
          <button type="button" class="btn btn-soft btn-small" data-action="exam-write-clear" data-index="${idx}">전체 지우기</button>
          <button type="button" class="btn btn-gold" data-action="exam-write-reveal" data-index="${idx}">정답 확인</button>
        </div>`;
    }
    html += `<p class="canvas-help">${revealed ? '내가 쓴 글자 위에 정답을 붉게 겹쳐 보았어요. 아래 정답 획순과 나란히 비교해 보세요.' : '왼쪽 칸에 첫 글자, 오른쪽 칸에 둘째 글자를 손가락이나 애플펜슬로 써 보세요. 다 쓴 뒤 [정답 확인]을 누르세요.'}</p>`;
    if (revealed) {
      html += `<div class="ww-answer" role="group" aria-label="정답 한자와 획순">${wordAnswerCellsHtml(q)}</div>`;
      if (!graded) {
        html += `<div class="ww-self">
          <p class="ww-self-q">정답과 똑같이 썼나요? 솔직하게 골라 주세요.</p>
          <div class="ww-self-btns">
            <button type="button" class="btn btn-primary ww-self-btn" data-action="exam-write-self" data-index="${idx}" data-ok="1">○ 맞았어요</button>
            <button type="button" class="btn btn-soft ww-self-btn no" data-action="exam-write-self" data-index="${idx}" data-ok="0">× 틀렸어요</button>
          </div>
        </div>`;
      }
    }
    if (graded) {
      const ok = ans.correct;
      html += `<div class="feedback ${ok ? 'correct' : 'wrong'}">
          <div class="feedback-title">${ok ? '스스로 채점: 맞았어요 ○' : '스스로 채점: 틀렸어요 ×'}</div>
          <p class="feedback-explain">${escapeHtml(q.explain)}</p>
        </div>`;
    }
    html += `</div>`;
    return html;
  }

  function submitSubjectiveAnswer(idx, rawText) {
    if (!exam || exam.result) return;
    const q = exam.questions[idx];
    if (!q || !q.subjective || q.subjective === 'write') return;
    if (exam.answers[idx] != null) return;
    const res = QZ.checkSubjective(q, rawText);
    if (res.reason === 'empty') {
      showToast('답을 먼저 입력해 주세요.');
      const inp = document.getElementById('examSubjInput');
      if (inp) inp.focus();
      return;
    }
    exam.answers[idx] = { text: String(rawText == null ? '' : rawText).trim(), correct: !!res.ok, hint: res.hint || '' };
    exam.exitArmed = false;
    render();
    const fb = document.querySelector('.exam-card .feedback');
    if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' });
  }

  function gradeWordWriteSelf(idx, ok) {
    if (!exam || exam.result) return;
    if (!exam.wordReveal[idx]) return;
    const a = exam.answers[idx];
    if (a && a.self) return;
    exam.answers[idx] = { self: true, correct: !!ok, text: ok ? '○ 맞았어요' : '× 틀렸어요' };
    exam.exitArmed = false;
    render();
    const fb = document.querySelector('.exam-card .feedback');
    if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' });
  }

  function answerText(q, i) {
    if (q && q.subjective) {
      if (i == null) return q.subjective === 'write' ? '쓰지 않음' : '적지 않음';
      if (typeof i === 'object') return i.text || (i.correct ? '○ 맞았어요' : '× 틀렸어요');
      return String(i);
    }
    if (i == null) return '고르지 않음';
    return q.options[i] != null ? q.options[i] : String(i + 1) + '번';
  }
  function correctAnswerText(q) {
    return q && q.subjective ? q.answerText : answerText(q, q.answer);
  }
  function isAnswerCorrect(q, a) {
    if (a == null) return false;
    if (q && q.subjective) return !!a.correct;
    return a === q.answer;
  }

  function gradeExam(opts) {
    if (!exam || exam.result) return;
    let correctCount = 0;
    const byType = {};
    exam.questions.forEach(function (q, i) {
      const ok = isAnswerCorrect(q, exam.answers[i]);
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
      if (!isAnswerCorrect(q, exam.answers[i])) {
        wrong.push({ question: q, yourIndex: exam.answers[i], correctIndex: q.subjective ? null : q.answer });
      }
    });
    const now = new Date();
    const date = todayStr(now);
    const d = ensureDaily(date);
    d.quizTotal += exam.size;
    d.quizCorrect += correctCount;
    d.mockAttempts = (d.mockAttempts || 0) + 1;
    d.mockBest = Math.max(d.mockBest || 0, percent);
    let graduatedCount = 0;
    exam.questions.forEach(function (q, i) {
      if (isAnswerCorrect(q, exam.answers[i])) {
        if (graduateWrongQueue(q)) graduatedCount += 1;
      } else if (QZ.questionQueueKey(q)) {
        upsertWrongQueueQuiz(q, date);
      }
    });
    wrong.forEach(function (w) {
      const q = w.question;
      const yourText = answerText(q, w.yourIndex);
      const correctText = correctAnswerText(q);
      const note = {
        id: 'wn-' + now.getTime().toString(36) + '-' + HANJA.indexOf(BY_ID[q.charId] || {}) + '-' + Math.floor(Math.random() * 1e6).toString(36),
        date: date,
        type: q.type,
        typeLabel: q.typeLabel,
        prompt: q.prompt,
        yourAnswer: yourText,
        correctAnswer: correctText,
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
      passed: passed, seconds: timeSec, mode: exam.mode || 'objective',
      hasSubj: !!exam.hasSubj, createdAt: now.toISOString()
    });
    state.mockAttempts = state.mockAttempts.slice(0, 30);
    saveState();
    exam.result = {
      correctCount: correctCount, percent: percent, passed: passed,
      passLine: passLine, timeSec: timeSec, wrong: wrong, byType: byType,
      autoSubmitted: !!(opts && opts.auto), counts: examCounts(exam.questions)
    };
    render();
    window.scrollTo(0, 0);
    if (graduatedCount) showToast(`🎓 오답 졸업! 복습 큐에서 ${graduatedCount}문제를 뺐어요.`);
  }

  function renderExamResult() {
    const r = exam.result;
    const wrongHtml = r.wrong.map(function (w, wi) {
      const q = w.question;
      const diag = (q.charId && BY_ID[q.charId] && BY_ID[q.charId].level === '준5급') ? `<div class="wrong-diagram"><span class="wrong-diagram-label">그림 연상 도해로 다시 보기</span>${DG.svgFor(BY_ID[q.charId])}</div>` : '';
      return `<div class="wrong-item">
        <div class="wrong-q">${escapeHtml(q.typeLabel)} · ${escapeHtml(stripHtml(q.prompt))}</div>
        ${q.subjective === 'write' ? '' : (q.displayHtml ? `<div style="margin-top:7px">${q.displayHtml}</div>` : '')}
        ${q.passageHtml ? `<div class="q-passage" style="margin-top:7px;padding:10px 12px;font-size:15px;line-height:1.75">${q.passageHtml}</div>` : ''}
        <div class="wrong-ans">내 답: ${escapeHtml(answerText(q, w.yourIndex))}</div>
        <div class="wrong-correct">정답: ${escapeHtml(correctAnswerText(q))}</div>
        <p class="wrong-explain">${escapeHtml(q.explain)}</p>
        ${diag}
      </div>`;
    }).join('');
    const typeHtml = Object.keys(r.byType).map(function (k) {
      const s = r.byType[k];
      return `<div class="type-stat"><b>${s.correct} / ${s.total}</b>${escapeHtml(k)}</div>`;
    }).join('');
    const title = r.percent === 100 ? '완벽해요! 100점이에요' : (r.passed ? '합격 기준을 넘었어요!' : '조금만 더 다듬어 봐요');
    const counts = r.counts || examCounts(exam.questions);
    const modeLine = counts.subjective ? `객관식 ${counts.objective} + 주관식 ${counts.subjective} · ` : '';
    return `
    <section class="view">
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="exam-new" aria-label="모의고사 처음으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>${escapeHtml(exam.title)} 결과</b><span>${r.passed ? '70% 합격 기준 통과' : '합격 기준까지 ' + Math.max(0, r.passLine - r.correctCount) + '문항 부족'}</span></div>
      </div>
      ${r.autoSubmitted ? `<div class="card exam-timeup-note">⏱ <b>50분이 다 되어 자동으로 채점했어요.</b> 풀지 못한 문항은 틀린 문항으로 들어 있어요.</div>` : ''}
      <div class="card result-card">
        <div class="result-top">
          <div class="score-ring" style="--score:${r.percent}%"><div class="score-ring-inner"><b>${r.percent}</b><span>점</span></div></div>
          <div>
            <span class="pass-badge ${r.passed ? 'pass' : 'fail'}">${r.passed ? '합격 기준 통과' : '한 번 더 도전'}</span>
            <h1 class="result-title">${title}</h1>
            <p class="result-meta">${modeLine}${r.correctCount} / ${exam.size}문항 정답 · ${formatTimer(r.timeSec)} 걸림 · 합격 기준 ${r.passLine}문항</p>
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

  /* ---------- 🔥 한자 마법 배틀 ---------- */
  const BATTLE_GRADES = [
    { id: '전체', label: '전체', sub: '8급~준5급 400자' },
    { id: '6급', label: '6급', sub: '8급~6급 300자' },
    { id: '준5급', label: '준5급', sub: '준5급 신출 100자' }
  ];
  const BATTLE_CARD_ELEMENTS = ['🔥', '⚡', '💧', '🌪️'];
  let battle = null;
  let battleTimer = null;
  let speedClock = null;
  let battleSeed = 0;

  function comboMultiplier(combo) {
    if (combo >= 5) return 2.5;
    if (combo >= 4) return 2;
    if (combo >= 3) return 1.8;
    if (combo >= 2) return 1.4;
    return 1;
  }
  function comboLabel(combo) {
    if (combo >= 5) return '필살기';
    if (combo >= 4) return '불타오름';
    if (combo >= 3) return '강력';
    if (combo >= 2) return '콤보';
    return '';
  }
  function clearedStageCount() {
    const bs = ensureBattleState();
    return BATTLE.STAGES.filter(function (s) { return (bs.stageStars[s.id] || 0) > 0; }).length;
  }
  function isConquered(id) {
    const bs = ensureBattleState();
    return !!(state.mastered[id] || bs.conquered[id]);
  }
  function conqueredCount() {
    let n = 0;
    HANJA.forEach(function (h) { if (isConquered(h.id)) n += 1; });
    return n;
  }
  function currentTitleIndex() {
    const cleared = clearedStageCount();
    let idx = 0;
    BATTLE.TITLES.forEach(function (t, i) { if (cleared >= t.minStage) idx = i; });
    return idx;
  }
  function currentTitle() {
    return BATTLE.TITLES[currentTitleIndex()];
  }
  function anyMissionDone() {
    return Object.keys(state.daily || {}).some(function (date) {
      return state.daily[date] && state.daily[date].missionDone;
    });
  }
  function badgeContext() {
    const bs = ensureBattleState();
    return {
      conquered: conqueredCount(),
      clearedStages: clearedStageCount(),
      missionDone: anyMissionDone(),
      stars3: state.writing.stars3 || 0,
      maxCombo: bs.maxCombo || 0,
      speedBest: bs.speedBest || 0,
      wins: bs.wins || 0
    };
  }
  function battleBadgeList() {
    const ctx = badgeContext();
    return BATTLE.BADGES.map(function (b) {
      return { id: b.id, name: b.name, icon: b.icon, desc: b.desc, unlocked: !!b.test(ctx) };
    });
  }
  function syncBadgeDates() {
    const bs = ensureBattleState();
    const nowIso = new Date().toISOString();
    const fresh = [];
    battleBadgeList().forEach(function (b) {
      if (b.unlocked && !bs.badgeDates[b.id]) {
        bs.badgeDates[b.id] = nowIso;
        fresh.push(b);
      }
    });
    return fresh;
  }
  function updateTitleState() {
    const bs = ensureBattleState();
    const title = currentTitle();
    if (bs.titleId !== title.id) {
      bs.titleId = title.id;
      bs.titleUpdatedAt = new Date().toISOString();
    }
    return title;
  }
  function gradeLabelOf(grade) {
    const g = BATTLE_GRADES.find(function (x) { return x.id === grade; }) || BATTLE_GRADES[0];
    return `${g.label} (${g.sub})`;
  }

  function makeBattleRng() {
    battleSeed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff) ^ Math.imul(battleSeed + 1, 2654435761)) >>> 0;
    return QZ.mulberry32(battleSeed);
  }
  function battleQuestionKey(q) {
    return q.type + '|' + q.prompt + '|' + (q.displayHtml || q.passageHtml || '') + '|' + q.options.slice().sort().join(',');
  }
  function nextBattleQuestion(prevKey, gradeOverride) {
    const rng = makeBattleRng();
    const grade = gradeOverride || (battle ? battle.grade : '전체');
    let q = null, key = '';
    for (let tries = 0; tries < 14; tries++) {
      q = QZ.makeBattleQuestion(rng, { grade: grade });
      key = battleQuestionKey(q);
      if (key !== prevKey) break;
    }
    return { q: q, key: key };
  }
  function spellFor(q) {
    const h = q && q.charId ? BY_ID[q.charId] : (q && q.char ? BY_CHAR[q.char] : null);
    if (h) {
      let emoji = BATTLE.ELEMENT_BY_RADICAL[h.radical];
      if (!emoji) {
        let sum = 0;
        for (let i = 0; i < h.char.length; i++) sum += h.char.charCodeAt(i);
        emoji = BATTLE.ELEMENT_CYCLE[sum % BATTLE.ELEMENT_CYCLE.length];
      }
      return { emoji: emoji, name: `${h.hunum}(${h.char})` };
    }
    const ans = q ? q.options[q.answer] : '';
    return { emoji: '✨', name: `${ans}` };
  }
  function stopSpeedClock() {
    if (speedClock) { clearInterval(speedClock); speedClock = null; }
  }
  function clearBattleTimers() {
    if (battleTimer) { clearTimeout(battleTimer); battleTimer = null; }
    stopSpeedClock();
  }
  function leaveBattle() {
    clearBattleTimers();
    battle = null;
  }

  function startBattleStage(stageIdx) {
    clearBattleTimers();
    const bs = ensureBattleState();
    const idx = Math.max(0, Math.min(BATTLE.STAGES.length - 1, Number(stageIdx) || 0));
    const stage = BATTLE.STAGES[idx];
    const first = nextBattleQuestion('', bs.grade);
    battle = {
      mode: 'stage', grade: bs.grade, stageIdx: idx,
      maxHp: 100, hp: 100, enemyMaxHp: stage.hp, enemyHp: stage.hp,
      combo: 0, maxCombo: 0, score: 0, correct: 0, wrong: 0, mistakes: 0,
      conquered: {}, question: first.q, lastKey: first.key, turn: 1,
      phase: 'q', resolve: null, exitArmed: false, startedAt: Date.now(), result: null
    };
    view = 'battle';
    render();
    window.scrollTo(0, 0);
  }

  function startBattleSpeed() {
    clearBattleTimers();
    const bs = ensureBattleState();
    const first = nextBattleQuestion('', bs.grade);
    battle = {
      mode: 'speed', grade: bs.grade,
      combo: 0, maxCombo: 0, score: 0, correct: 0, wrong: 0, mistakes: 0,
      conquered: {}, question: first.q, lastKey: first.key, turn: 1,
      phase: 'q', resolve: null, exitArmed: false,
      startedAt: Date.now(), endsAt: Date.now() + 30000, durationMs: 30000, result: null
    };
    view = 'battle';
    render();
    startSpeedClock();
    window.scrollTo(0, 0);
  }

  function startSpeedClock() {
    stopSpeedClock();
    speedClock = setInterval(function () {
      if (!battle || battle.mode !== 'speed' || battle.result) { stopSpeedClock(); return; }
      const remaining = Math.max(0, battle.endsAt - Date.now());
      updateSpeedClockUI(remaining);
      if (remaining <= 0) {
        stopSpeedClock();
        if (battleTimer) { clearTimeout(battleTimer); battleTimer = null; }
        finishSpeedBattle();
      }
    }, 100);
  }
  function updateSpeedClockUI(remainingMs) {
    const sec = Math.max(0, remainingMs / 1000);
    const clock = document.getElementById('speedClock');
    if (clock) clock.textContent = sec.toFixed(1);
    const fill = document.getElementById('speedBarFill');
    if (fill) fill.style.width = ((sec / 30) * 100).toFixed(1) + '%';
    const box = document.getElementById('speedTimerBox');
    if (box) box.classList.toggle('urgent', sec <= 10);
  }

  function answerBattle(index) {
    if (!battle || battle.phase !== 'q') return;
    const q = battle.question;
    if (!q || !q.options[index]) return;
    const ok = index === q.answer;
    let damage = 0, spell = null, finisher = false, mult = 1;
    if (ok) {
      battle.combo += 1;
      battle.maxCombo = Math.max(battle.maxCombo, battle.combo);
      battle.correct += 1;
      mult = comboMultiplier(battle.combo);
      const base = battle.mode === 'speed' ? 15 : 20;
      damage = Math.round(base * mult);
      battle.score += damage;
      if (battle.mode === 'stage') battle.enemyHp = Math.max(0, battle.enemyHp - damage);
      if (q.charId) battle.conquered[q.charId] = true;
      if (q.answerCharId) battle.conquered[q.answerCharId] = true;
      spell = spellFor(q);
      finisher = battle.combo >= 5;
    } else {
      battle.combo = 0;
      battle.wrong += 1;
      battle.mistakes += 1;
      if (battle.mode === 'stage') {
        damage = BATTLE.STAGES[battle.stageIdx].atk;
        battle.hp = Math.max(0, battle.hp - damage);
      }
    }
    const hq = q.charId ? BY_ID[q.charId] : null;
    battle.resolve = {
      ok: ok, index: index, damage: damage, combo: battle.combo, mult: mult,
      spell: spell, finisher: finisher,
      answerText: q.options[q.answer],
      hintChar: hq ? `${hq.char} (${hq.hunum})` : (q.char || ''),
      explain: q.explain
    };
    battle.phase = 'resolve';
    render();
    const delay = battle.mode === 'speed' ? (ok ? 560 : 950) : (ok ? 1250 : 2700);
    scheduleBattleAdvance(delay);
  }

  function scheduleBattleAdvance(delay) {
    if (battleTimer) { clearTimeout(battleTimer); battleTimer = null; }
    const ref = battle;
    battleTimer = setTimeout(function () {
      battleTimer = null;
      if (battle !== ref) return;
      advanceBattle();
    }, delay);
  }

  function advanceBattle() {
    if (!battle) return;
    battle.resolve = null;
    if (battle.mode === 'speed') {
      if (Date.now() >= battle.endsAt) { finishSpeedBattle(); return; }
      const nq = nextBattleQuestion(battle.lastKey);
      battle.question = nq.q; battle.lastKey = nq.key; battle.turn += 1;
      battle.phase = 'q';
      render();
      return;
    }
    if (battle.enemyHp <= 0) { finishStageBattle(true); return; }
    if (battle.hp <= 0) { finishStageBattle(false); return; }
    const nq = nextBattleQuestion(battle.lastKey);
    battle.question = nq.q; battle.lastKey = nq.key; battle.turn += 1;
    battle.phase = 'q';
    render();
    window.scrollTo(0, 0);
  }

  function finishStageBattle(win) {
    clearBattleTimers();
    const stage = BATTLE.STAGES[battle.stageIdx];
    const duration = Date.now() - battle.startedAt;
    const bs = ensureBattleState();
    const prevTitle = currentTitle();
    const stageRecord = bs.stamps[stage.id] || null;
    let newBadges = [];
    let stars = 0;
    let finalScore = battle.score;
    if (win) {
      stars = battle.mistakes === 0 ? 3 : (battle.mistakes <= 2 ? 2 : 1);
      finalScore = battle.score + 20 + stars * 10 + Math.floor(battle.hp / 10);
      battle.score = finalScore;
      bs.stageStars[stage.id] = Math.max(bs.stageStars[stage.id] || 0, stars);
      bs.stageBest[stage.id] = Math.max(bs.stageBest[stage.id] || 0, finalScore);
      bs.stamps[stage.id] = {
        stars: Math.max(stageRecord ? stageRecord.stars : 0, stars),
        bestScore: Math.max(stageRecord ? stageRecord.bestScore : 0, finalScore),
        clearedAt: new Date().toISOString(),
        monster: stage.name
      };
      bs.wins = (bs.wins || 0) + 1;
      bs.maxCombo = Math.max(bs.maxCombo || 0, battle.maxCombo);
      Object.keys(battle.conquered).forEach(function (id) { if (BY_ID[id]) bs.conquered[id] = true; });
      updateTitleState();
      newBadges = syncBadgeDates();
      saveState();
    } else {
      bs.losses = (bs.losses || 0) + 1;
      bs.maxCombo = Math.max(bs.maxCombo || 0, battle.maxCombo);
      Object.keys(battle.conquered).forEach(function (id) { if (BY_ID[id]) bs.conquered[id] = true; });
      saveState();
    }
    const afterTitle = currentTitle();
    battle.result = {
      mode: 'stage', win: win, stars: stars, score: finalScore, maxCombo: battle.maxCombo,
      mistakes: battle.mistakes, hp: battle.hp, maxHp: battle.maxHp, duration: duration,
      prevTitle: prevTitle, newTitle: afterTitle.id !== prevTitle.id ? afterTitle : null,
      currentTitle: afterTitle, newBadges: newBadges, stageName: stage.name, stageIdx: battle.stageIdx,
      saved: false, conqueredCount: conqueredCount()
    };
    battle.phase = 'result';
    render();
    window.scrollTo(0, 0);
  }

  function finishSpeedBattle() {
    if (!battle || battle.mode !== 'speed' || battle.result) return;
    clearBattleTimers();
    const bs = ensureBattleState();
    const prevBest = bs.speedBest || 0;
    const score = battle.score;
    const newRecord = score > prevBest;
    const duration = Math.min(battle.durationMs, Math.max(0, Date.now() - battle.startedAt));
    bs.speedPlays = (bs.speedPlays || 0) + 1;
    if (newRecord) { bs.speedBest = score; bs.speedBestAt = new Date().toISOString(); }
    bs.maxCombo = Math.max(bs.maxCombo || 0, battle.maxCombo);
    Object.keys(battle.conquered).forEach(function (id) { if (BY_ID[id]) bs.conquered[id] = true; });
    updateTitleState();
    const newBadges = syncBadgeDates();
    saveState();
    battle.result = {
      mode: 'speed', win: true, score: score, correct: battle.correct, wrong: battle.wrong,
      maxCombo: battle.maxCombo, duration: duration, prevBest: prevBest, best: bs.speedBest,
      newRecord: newRecord, newBadges: newBadges, currentTitle: currentTitle(),
      saved: false, conqueredCount: conqueredCount()
    };
    battle.phase = 'result';
    render();
    window.scrollTo(0, 0);
  }

  function saveBattleRecord() {
    if (!battle || !battle.result || battle.result.saved) return;
    const r = battle.result;
    const now = new Date();
    const date = todayStr(now);
    const d = ensureDaily(date);
    let title, score, memo;
    if (r.mode === 'speed') {
      title = `한자 마법 배틀 · 30초 스피드 타임어택 (${r.score}점)`;
      score = (r.correct + r.wrong) ? Math.round((r.correct / (r.correct + r.wrong)) * 100) : 0;
      memo = `30초 스피드 타임어택에서 ${r.correct}문제를 맞히고 ${r.score}점을 얻었어요! (최고 ${r.maxCombo}콤보)`;
    } else {
      const starsTxt = r.stars === 3 ? '★★★' : (r.stars === 2 ? '★★☆' : '★☆☆');
      title = `한자 마법 배틀 · ${r.stageName} 격파`;
      score = r.stars === 3 ? 100 : (r.stars === 2 ? 85 : 70);
      memo = `${r.stageName}을(를) 물리쳤어요! ${starsTxt} · ${r.score}점 · 최고 ${r.maxCombo}콤보`;
    }
    const id = 'hanja-battle-' + date + '-' + now.getTime().toString(36) + '-' + Math.random().toString(36).slice(2, 5);
    const minutes = Math.max(1, Math.round((r.duration || 60000) / 60000));
    const record = {
      id: id, date: date, category: '한자', title: title, minutes: minutes, score: score, memo: memo,
      sourceApp: 'hanja-5ii', createdAt: now.toISOString(), autoScore: score,
      learned: d.learned.length, written: d.written.length, quizTotal: d.quizTotal
    };
    state.records = state.records || [];
    state.records.unshift(record);
    d.recordsSaved = (d.recordsSaved || 0) + 1;
    saveState();
    let inbox = readJSON(INBOX_KEY, []);
    if (!Array.isArray(inbox)) inbox = [];
    inbox.push({
      id: id, date: date, category: '한자', title: title, minutes: minutes, score: score, memo: memo,
      sourceApp: 'hanja-5ii', createdAt: now.toISOString()
    });
    writeJSON(INBOX_KEY, inbox);
    r.saved = true;
    render();
    showToast('배틀 결과를 학습 기록과 포트폴리오 전달함에 저장했어요!');
  }

  function victoryStarsHtml(stars) {
    return `<span class="star ${stars >= 1 ? 'on' : ''}">★</span><span class="star ${stars >= 2 ? 'on' : ''}">★</span><span class="star ${stars >= 3 ? 'on' : ''}">★</span>`;
  }

  function badgeCollectionHtml(opts) {
    const compact = opts && opts.compact;
    const list = battleBadgeList();
    const earned = list.filter(function (b) { return b.unlocked; }).length;
    if (compact) {
      return `<div class="badge-strip" aria-label="장원급제 뱃지 ${earned}/${list.length}">${list.map(function (b) {
        return `<span class="badge-pill ${b.unlocked ? 'on' : 'off'}" title="${escapeHtml(b.name + ' — ' + b.desc)}">${b.unlocked ? b.icon : '🔒'} ${escapeHtml(b.name)}</span>`;
      }).join('')}</div>`;
    }
    return `<div class="badge-book">
      <div class="row-between"><h2 class="section-title" style="font-size:22px">🏯 장원급제 뱃지 컬렉션</h2><span class="pill">${earned} / ${list.length} 획득</span></div>
      <p class="small muted" style="margin:4px 0 10px">정복 수·미션·배틀 성과에 따라 뱃지를 모아요.</p>
      <div class="badge-grid">${list.map(function (b) {
        return `<div class="badge-item ${b.unlocked ? 'unlocked' : 'locked'}">
          <span class="badge-icon">${b.unlocked ? b.icon : '🔒'}</span>
          <b>${escapeHtml(b.name)}</b>
          <small>${escapeHtml(b.desc)}</small>
        </div>`;
      }).join('')}</div>
    </div>`;
  }

  function titleLadderHtml() {
    const cleared = clearedStageCount();
    const cur = currentTitle();
    return `<div class="title-ladder" aria-label="마법사 칭호">${BATTLE.TITLES.map(function (t, i) {
      const reached = cleared >= t.minStage;
      const isCur = t.id === cur.id;
      return `${i ? '<span class="title-arrow" aria-hidden="true">→</span>' : ''}<span class="title-step ${reached ? 'reached' : ''} ${isCur ? 'current' : ''}">${t.icon} ${escapeHtml(t.name)}</span>`;
    }).join('')}</div>`;
  }

  function renderBattleBanner() {
    const bs = ensureBattleState();
    const cur = currentTitle();
    const cleared = clearedStageCount();
    const list = battleBadgeList();
    const earned = list.filter(function (b) { return b.unlocked; }).length;
    const starsTotal = BATTLE.STAGES.reduce(function (sum, s) { return sum + (bs.stageStars[s.id] || 0); }, 0);
    return `<div class="battle-banner">
      <div class="battle-banner-copy">
        <span class="battle-banner-eyebrow">🐉 한자 마법 배틀</span>
        <h2>한자 마법으로<br>몬스터를 물리쳐요!</h2>
        <p>정답을 맞히면 <b>🔥 마법 발동</b>! 콤보가 쌓일수록 데미지가 커져요.</p>
        <div class="battle-banner-stats">
          <span class="pill">${cur.icon} ${escapeHtml(cur.name)}</span>
          <span class="pill">🏯 스테이지 ${cleared} / ${BATTLE.STAGES.length}</span>
          <span class="pill">⭐ ${starsTotal} / ${BATTLE.STAGES.length * 3}</span>
          <span class="pill">⚡ 최고 ${bs.speedBest || 0}점</span>
          <span class="pill">🏅 뱃지 ${earned}/${list.length}</span>
        </div>
        <div class="battle-banner-actions">
          <button type="button" class="btn btn-gold" data-action="nav" data-view="battle">🔥 한자 마법 배틀 시작!</button>
          <button type="button" class="btn btn-red" data-action="battle-speed-start">⚡ 30초 스피드</button>
        </div>
      </div>
      <div class="battle-banner-art" aria-hidden="true">
        <div class="battle-banner-wizard">${BATTLE.WIZARD_SVG}</div>
        <div class="battle-banner-monster">${BATTLE.STAGES[1].svg}</div>
      </div>
    </div>`;
  }

  function renderBattleIntro() {
    const bs = ensureBattleState();
    const cur = currentTitle();
    const gradeChips = BATTLE_GRADES.map(function (g) {
      return `<button type="button" class="chip-btn ${bs.grade === g.id ? 'active' : ''}" data-action="battle-grade" data-grade="${escapeHtml(g.id)}">${escapeHtml(g.label)} <small>${escapeHtml(g.sub)}</small></button>`;
    }).join('');
    const stageCards = BATTLE.STAGES.map(function (stage, i) {
      const stars = bs.stageStars[stage.id] || 0;
      const best = bs.stageBest[stage.id] || 0;
      return `<button type="button" class="stage-card ${stars ? 'cleared' : ''}" data-action="battle-stage-start" data-stage="${i}" style="--stage-accent:${stage.accent};--stage-soft:${stage.accentSoft}">
        <div class="stage-art">${stage.svg}${stars ? '<span class="stage-stamp">정복</span>' : ''}</div>
        <div class="stage-copy">
          <span class="stage-no">스테이지 ${i + 1} · ${escapeHtml(stage.sub)}</span>
          <b>${escapeHtml(stage.name)}</b>
          <span class="stage-hp">체력 ${stage.hp} · 공격력 ${stage.atk}</span>
          <span class="stage-stars">${stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) + ` · 최고 ${best}점` : '도전해 보세요!'}</span>
        </div>
        <span class="stage-go">도전 →</span>
      </button>`;
    }).join('');
    const speedBest = bs.speedBest || 0;
    return `
    <section class="view battle-view">
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="nav" data-view="home" aria-label="홈으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>🔥 한자 마법 배틀</b><span>한자 마법 카드로 몬스터를 물리쳐요</span></div>
      </div>

      <div class="card battle-hero">
        <div class="battle-hero-copy">
          <p class="eyebrow">마법 한자 배틀</p>
          <h1 class="display-title">한자 마법을 외치면,<br>몬스터가 쓰러져요!</h1>
          <p class="lead">4개의 한자 마법 카드 중 정답을 고르면 마법이 발동! 연속 콤보가 쌓일수록 데미지가 커지고, 5콤보에서는 <b>⚡ 필살기</b>가 터져요.</p>
          <div class="row" style="margin-top:10px">
            <span class="title-chip">${cur.icon} 현재 칭호 <b>${escapeHtml(cur.name)}</b></span>
            <span class="pill">정복한 한자 ${conqueredCount()} / 400</span>
          </div>
        </div>
        <div class="battle-hero-art" aria-hidden="true">
          <div class="hero-wizard">${BATTLE.WIZARD_SVG}</div>
          <div class="hero-spark">🔥</div>
        </div>
      </div>

      <div class="card battle-grade-card">
        <div class="row-between" style="flex-wrap:wrap">
          <div>
            <h2 class="section-title" style="font-size:21px">급수 선택</h2>
            <p class="small muted" style="margin:3px 0 0">배틀에 나오는 한자 범위를 골라요.</p>
          </div>
          <span class="pill">${escapeHtml(gradeLabelOf(bs.grade))}</span>
        </div>
        <div class="grade-chips" role="group" aria-label="배틀 급수 선택">${gradeChips}</div>
      </div>

      <button type="button" class="speed-card" data-action="battle-speed-start">
        <span class="speed-card-icon">⚡</span>
        <span class="speed-card-copy">
          <b>30초 스피드 타임어택</b>
          <small>30초 동안 정답을 맞히며 콤보 불꽃을 키워요! 최고 점수 <b>${speedBest}점</b></small>
        </span>
        <span class="speed-card-go">시작 →</span>
      </button>

      <div>
        <div class="row-between" style="margin-bottom:10px">
          <h2 class="section-title" style="font-size:22px">🐉 스테이지 몬스터 5</h2>
          <span class="pill">클리어 ${clearedStageCount()} / ${BATTLE.STAGES.length}</span>
        </div>
        <div class="stage-grid">${stageCards}</div>
      </div>

      <div class="card">
        ${titleLadderHtml()}
        ${badgeCollectionHtml()}
      </div>
    </section>`;
  }

  function renderBattleLive() {
    const q = battle.question;
    const res = battle.resolve;
    const isSpeed = battle.mode === 'speed';
    const stage = !isSpeed ? BATTLE.STAGES[battle.stageIdx] : BATTLE.STAGES[1];
    const gradeTxt = escapeHtml(gradeLabelOf(battle.grade));
    const hpPct = Math.max(0, Math.round((battle.hp / battle.maxHp) * 100));
    const enemyPct = isSpeed ? 0 : Math.max(0, Math.round((battle.enemyHp / battle.enemyMaxHp) * 100));
    const topBar = `
      <div class="battle-top">
        <button type="button" class="back-btn" data-action="battle-exit" aria-label="배틀 나가기">${ICONS.back}</button>
        <div class="mission-title-block"><b>${isSpeed ? '⚡ 30초 스피드 타임어택' : `스테이지 ${battle.stageIdx + 1} · ${escapeHtml(stage.name)}`}</b><span>${gradeTxt}${isSpeed ? ' · 연속 콤보로 점수를 쌓아요' : ' · ' + escapeHtml(stage.sub)}</span></div>
        <span class="battle-score-pill">점수 <b>${battle.score}</b></span>
      </div>`;
    const hintBlock = res && !res.ok ? `<div class="battle-hint"><b>💥 몬스터의 반격! 내 체력 -${res.damage}</b><span>정답: <b>${escapeHtml(res.answerText)}</b>${res.hintChar ? ` · ${escapeHtml(res.hintChar)}` : ''}</span><small>${escapeHtml(res.explain)}</small></div>` : '';
    const hitBlock = res && res.ok ? `<div class="spell-banner"><span class="spell-emoji" aria-hidden="true">${res.spell.emoji}</span><span><b>${escapeHtml(res.spell.name)}!</b> 마법 발동!${res.combo >= 2 ? `<span class="combo-inline">${res.combo}콤보 ×${res.mult}</span>` : ''}</span></div>${res.finisher ? '<div class="finisher-banner">⚡ 필살기 발동!</div>' : ''}` : '';
    const arenaStage = `
      <div class="card arena-card ${res ? (res.ok ? 'hit-frame' : 'counter-frame') : ''}" style="--stage-accent:${stage.accent};--stage-soft:${stage.accentSoft}">
        <div class="arena">
          <div class="fighter player ${res && !res.ok ? 'hit' : ''} ${res && res.ok ? 'cast' : ''}">
            <div class="fighter-head"><span class="fighter-name">꼬마 마법사</span><span class="fighter-hp">${battle.hp}/${battle.maxHp}</span></div>
            <div class="hp-bar"><div class="hp-fill player-hp" style="width:${hpPct}%"></div></div>
            <div class="fighter-art">${BATTLE.WIZARD_SVG}${res && !res.ok ? `<span class="dmg-pop player-dmg">-${res.damage}</span>` : ''}</div>
          </div>
          <div class="vs-mark" aria-hidden="true">⚔</div>
          <div class="fighter monster ${res && res.ok ? 'hit' : ''} ${res && !res.ok ? 'attack' : ''}">
            <div class="fighter-head"><span class="fighter-name">${escapeHtml(stage.name)}</span><span class="fighter-hp">${battle.enemyHp}/${battle.enemyMaxHp}</span></div>
            <div class="hp-bar enemy"><div class="hp-fill monster-hp" style="width:${enemyPct}%"></div></div>
            <div class="fighter-art">${stage.svg}${res && res.ok ? `<span class="dmg-pop">-${res.damage}</span>` : ''}</div>
          </div>
        </div>
        ${hitBlock}${hintBlock}
        <div class="arena-foot">
          <span class="combo-chip ${battle.combo >= 5 ? 'finisher' : (battle.combo >= 2 ? 'hot' : '')}">🔥 ${battle.combo}콤보${battle.combo >= 2 ? ' · ' + comboLabel(battle.combo) : ''}</span>
          <span class="combo-mult">${battle.combo >= 2 ? `다음 콤보 데미지 ×${comboMultiplier(battle.combo + 1)}` : '2콤보부터 데미지가 커져요!'}</span>
        </div>
      </div>`;
    const arenaSpeed = `
      <div class="card arena-card speed-arena ${res ? (res.ok ? 'hit-frame' : 'counter-frame') : ''}">
        <div class="speed-clock-box" id="speedTimerBox">
          <div class="row-between"><span class="speed-clock-label">남은 시간</span><b class="speed-clock" id="speedClock">30.0</b></div>
          <div class="speed-bar"><div class="speed-bar-fill" id="speedBarFill" style="width:100%"></div></div>
        </div>
        <div class="speed-arena-row">
          <div class="fighter player ${res && !res.ok ? 'hit' : ''} ${res && res.ok ? 'cast' : ''}">
            <div class="fighter-art">${BATTLE.WIZARD_SVG}</div>
            <span class="fighter-name">꼬마 마법사</span>
          </div>
          <div class="speed-combo ${battle.combo >= 5 ? 'finisher' : (battle.combo >= 2 ? 'hot' : '')}">
            <span class="speed-combo-flame" aria-hidden="true">🔥</span>
            <b>${battle.combo}</b>
            <span>콤보</span>
          </div>
          <div class="fighter monster ${res && res.ok ? 'hit' : ''} ${res && !res.ok ? 'attack' : ''}">
            <div class="fighter-art">${BATTLE.STAGES[1].svg}${res && res.ok ? `<span class="dmg-pop">+${res.damage}</span>` : ''}</div>
            <span class="fighter-name">불꽃 시험관</span>
          </div>
        </div>
        ${hitBlock}${hintBlock}
      </div>`;
    const cards = q.options.map(function (o, i) {
      let cls = '';
      if (battle.phase === 'resolve') {
        if (i === q.answer) cls = 'correct';
        else if (i === res.index) cls = 'wrong';
      }
      const elCls = i === 0 ? 'el-fire' : (i === 1 ? 'el-bolt' : (i === 2 ? 'el-water' : 'el-wind'));
      return `<button type="button" class="magic-card ${elCls} ${cls}" data-action="battle-answer" data-index="${i}" ${battle.phase !== 'q' ? 'disabled' : ''} aria-label="${escapeHtml(o + ' 선택')}">
        <span class="magic-card-key" aria-hidden="true">${BATTLE_CARD_ELEMENTS[i]}</span>
        <span class="magic-card-text ${q.optionClass === 'hanja' ? 'hanja' : ''}">${escapeHtml(o)}</span>
      </button>`;
    }).join('');
    const qCard = `
      <div class="card quiz-card battle-q-card">
        <div class="quiz-top">
          <span class="q-type">${escapeHtml(q.typeLabel)}</span>
          <span class="q-count">${isSpeed ? `정답 ${battle.correct} · 최고 ${battle.maxCombo}콤보` : `${battle.turn}번째 마법 · 최고 ${battle.maxCombo}콤보`}</span>
        </div>
        <h2 class="q-prompt">${q.prompt}</h2>
        ${q.displayHtml ? `<div class="q-display">${q.displayHtml}</div>` : ''}
        ${q.passageHtml ? `<div class="q-passage">${q.passageHtml}</div>` : ''}
        <div class="magic-cards" role="group" aria-label="한자 마법 카드 4장">${cards}</div>
      </div>`;
    return `<section class="view battle-view battle-live ${isSpeed ? 'speed-mode' : ''}">
      ${topBar}
      ${isSpeed ? arenaSpeed : arenaStage}
      ${qCard}
    </section>`;
  }

  function renderBattleResult() {
    const r = battle.result;
    if (r.mode === 'speed') return renderSpeedResult(r);
    const stage = BATTLE.STAGES[r.stageIdx];
    const nextIdx = r.stageIdx + 1;
    const hasNext = nextIdx < BATTLE.STAGES.length;
    if (!r.win) {
      return `<section class="view battle-view">
        <div class="card complete-card battle-result-card">
          <div class="battle-defeat-art">${stage.svg}</div>
          <h1>💥 아쉬워요! ${escapeHtml(stage.name)}에게 졌어요</h1>
          <p>${escapeHtml(stage.name)}에게 ${r.mistakes}번 틀려 체력이 다 떨어졌어요. 정답 힌트를 기억하고 다시 도전해 봐요!</p>
          <div class="complete-stats">
            <div class="complete-stat"><b>${r.score}점</b><span>획득 점수</span></div>
            <div class="complete-stat"><b>${r.maxCombo}콤보</b><span>최고 콤보</span></div>
            <div class="complete-stat"><b>${r.conqueredCount}자</b><span>정복한 한자</span></div>
          </div>
          <div class="complete-actions">
            <button type="button" class="btn btn-red btn-wide" data-action="battle-stage-start" data-stage="${r.stageIdx}">다시 도전하기</button>
            <button type="button" class="btn btn-soft btn-wide" data-action="nav" data-view="home">홈으로</button>
          </div>
        </div>
      </section>`;
    }
    const nextBtn = hasNext ? `<button type="button" class="btn btn-red btn-wide" data-action="battle-stage-start" data-stage="${nextIdx}">다음 스테이지 · ${escapeHtml(BATTLE.STAGES[nextIdx].name)} 도전 →</button>` : '';
    const recordArea = r.saved
      ? `<div class="saved-note">✓ 학습 기록에 저장했어요 · <a href="${PORTFOLIO_URL}" target="_blank" rel="noopener">포트폴리오에서 확인하기 →</a></div>`
      : `<button type="button" class="btn btn-gold btn-wide" data-action="battle-save-record">📒 학습 기록에 저장하기</button>`;
    return `<section class="view battle-view">
      <div class="card complete-card battle-result-card" style="--stage-accent:${stage.accent};--stage-soft:${stage.accentSoft}">
        <div class="result-kicker">스테이지 ${r.stageIdx + 1} 클리어!</div>
        <div class="battle-victory-art">${stage.svg}</div>
        <h1>🏆 ${escapeHtml(stage.name)} 격파!</h1>
        <div class="star-row big" aria-label="별점 ${r.stars}개">${victoryStarsHtml(r.stars)}</div>
        <p>${r.stars === 3 ? '완벽한 마법! 한 번도 틀리지 않았어요!' : r.stars === 2 ? '멋진 마법이었어요! 별 3개에 한 걸음!' : '몬스터를 물리쳤어요! 한 번 더 도전해 볼까요?'}</p>
        <div class="complete-stats">
          <div class="complete-stat"><b>${r.score}점</b><span>획득 점수</span></div>
          <div class="complete-stat"><b>${r.maxCombo}콤보</b><span>최고 콤보</span></div>
          <div class="complete-stat"><b>${r.hp}/${r.maxHp}</b><span>남은 체력</span></div>
        </div>
        <div class="title-box">
          ${r.newTitle
            ? `<span class="title-up">🎉 칭호 승급! <small>${r.prevTitle.icon} ${escapeHtml(r.prevTitle.name)}</small> → <b>${r.newTitle.icon} ${escapeHtml(r.newTitle.name)}</b></span>`
            : `<span class="title-now">현재 칭호 ${r.currentTitle.icon} ${escapeHtml(r.currentTitle.name)}</span>`}
        </div>
        ${r.newBadges.length ? `<div class="new-badge-row">🏅 새 뱃지 획득! ${r.newBadges.map(function (b) { return `<span class="badge gold">${b.icon} ${escapeHtml(b.name)}</span>`; }).join('')}</div>` : ''}
        <div class="result-meta-line">정복 스테이지 도장이 찍혔어요! · 정복한 한자 ${r.conqueredCount}/400</div>
        <div class="complete-actions">
          ${nextBtn}
          <button type="button" class="btn btn-soft btn-wide" data-action="battle-stage-start" data-stage="${r.stageIdx}">다시 도전</button>
          ${recordArea}
          <button type="button" class="btn btn-ghost btn-wide" data-action="nav" data-view="home">홈으로</button>
        </div>
      </div>
    </section>`;
  }

  function renderSpeedResult(r) {
    const recordArea = r.saved
      ? `<div class="saved-note">✓ 학습 기록에 저장했어요 · <a href="${PORTFOLIO_URL}" target="_blank" rel="noopener">포트폴리오에서 확인하기 →</a></div>`
      : `<button type="button" class="btn btn-gold btn-wide" data-action="battle-save-record">📒 학습 기록에 저장하기</button>`;
    return `<section class="view battle-view">
      <div class="card complete-card battle-result-card">
        <div class="result-kicker">⚡ 30초 스피드 타임어택 결과</div>
        <div class="speed-result-score"><b>${r.score}</b><span>점</span></div>
        ${r.newRecord ? '<span class="pass-badge pass">🏆 최고 점수 갱신!</span>' : `<span class="pill">최고 점수 ${r.best}점</span>`}
        <h1>${r.newRecord ? '새 기록을 세웠어요!' : '30초가 끝났어요!'}</h1>
        <p>${escapeHtml(r.currentTitle.icon + ' ' + r.currentTitle.name)} · 정답 ${r.correct}문제 · 최고 ${r.maxCombo}콤보</p>
        <div class="complete-stats">
          <div class="complete-stat"><b>${r.correct}</b><span>맞힌 문제</span></div>
          <div class="complete-stat"><b>${r.maxCombo}</b><span>최고 콤보</span></div>
          <div class="complete-stat"><b>${r.best}</b><span>최고 점수</span></div>
        </div>
        ${r.newBadges.length ? `<div class="new-badge-row">🏅 새 뱃지 획득! ${r.newBadges.map(function (b) { return `<span class="badge gold">${b.icon} ${escapeHtml(b.name)}</span>`; }).join('')}</div>` : ''}
        <div class="result-meta-line">정복한 한자 ${r.conqueredCount}/400</div>
        <div class="complete-actions">
          <button type="button" class="btn btn-red btn-wide" data-action="battle-speed-start">⚡ 다시 도전</button>
          ${recordArea}
          <button type="button" class="btn btn-ghost btn-wide" data-action="nav" data-view="home">홈으로</button>
        </div>
      </div>
    </section>`;
  }

  function renderBattle() {
    if (battle) {
      if (battle.result) return renderBattleResult();
      return renderBattleLive();
    }
    return renderBattleIntro();
  }

  /* ---------- 쓰기 ---------- */
  let writeFilter = { level: '전체', q: '' };
  let writeState = { charId: null, queue: [], strokes: [], drawing: null, guide: true, mode: 'free', strokeStep: 0, strokePlaying: false, strokeSpeed: 1, strokeAnim: null, round: 1, overlayGuide: false, lastRating: null, hintOpen: false, hintUsed: false, testGraded: false };
  let canvasRedrawRequest = null;
  let strokeTimer = null;
  let strokeRaf = null;
  const writeRefMaskCache = {};

  function strokeDataFor(h) {
    const all = window.HANJA_STROKES || {};
    return all[h.char] || null;
  }

  function strokeMedianPoints(m) {
    return (m || []).map(function (p) { return [p[0], 900 - p[1]]; });
  }
  function strokeMedianPath(points) {
    if (!points || !points.length) return '';
    return points.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(' ');
  }
  function strokeMedianPointAt(points, progress) {
    if (!points || !points.length) return null;
    if (points.length === 1) return points[0];
    let total = 0;
    for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (total <= 0) return points[0];
    let target = Math.max(0, Math.min(1, progress)) * total;
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (target <= seg || i === points.length - 1) {
        const t = seg > 0 ? Math.max(0, Math.min(1, target / seg)) : 0;
        return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      }
      target -= seg;
    }
    return points[points.length - 1];
  }
  function strokeAnimOverlayHtml(data) {
    return (data.medians || []).map(function (m, i) {
      const pts = strokeMedianPoints(m);
      if (!pts.length) return '';
      const d = strokeMedianPath(pts);
      return `<g class="so-anim-group" data-anim="${i}" aria-hidden="true">
        <path class="so-anim-line" data-anim="${i}" d="${d}" pathLength="1"></path>
        <circle class="so-anim-start" data-anim="${i}" cx="${pts[0][0]}" cy="${pts[0][1]}" r="30"></circle>
        <circle class="so-anim-tip" data-anim="${i}" cx="${pts[0][0]}" cy="${pts[0][1]}" r="26"></circle>
      </g>`;
    }).join('');
  }
  function strokeSpeedHtml() {
    const sp = writeState.strokeSpeed === 0.5 ? 0.5 : 1;
    return `<div class="stroke-speed-group" role="group" aria-label="획순 재생 속도">
      <button type="button" class="stroke-speed-btn ${sp === 0.5 ? 'active' : ''}" data-action="stroke-speed" data-speed="0.5" aria-pressed="${sp === 0.5 ? 'true' : 'false'}">0.5× 천천히</button>
      <button type="button" class="stroke-speed-btn ${sp === 1 ? 'active' : ''}" data-action="stroke-speed" data-speed="1" aria-pressed="${sp === 1 ? 'true' : 'false'}">1× 보통</button>
    </div>`;
  }

  function strokeOrderPanelHtml(h) {
    const data = strokeDataFor(h);
    if (!data || !data.strokes || !data.strokes.length) {
      return `<div class="stroke-panel"><div class="stroke-head"><b>획순</b></div><p class="stroke-note">이 글자의 획순 자료는 준비 중이에요.</p></div>`;
    }
    const total = data.strokes.length;
    const step = Math.max(0, Math.min(total, writeState.strokeStep || 0));
    const strokesSvg = data.strokes.map(function (d, i) {
      const cls = i < step ? 'done' : (i === step ? 'current' : '');
      return `<path class="so-stroke ${cls}" data-stroke="${i}" d="${d}"></path>`;
    }).join('');
    const numbersSvg = data.medians.map(function (m, i) {
      const x = m[0][0];
      const y = 900 - m[0][1];
      const cls = i === step ? 'current' : (i < step ? 'done' : '');
      return `<g class="so-num ${cls}" data-num="${i}" transform="translate(${x} ${y})"><circle r="54"></circle><text y="20" text-anchor="middle">${i + 1}</text></g>`;
    }).join('');
    return `<div class="stroke-panel" id="strokePanel" data-char="${escapeHtml(h.char)}">
      <div class="stroke-head"><b>획순 자세히 보기</b><span class="stroke-step stroke-step-label">${step === 0 ? '번호 순서대로' : step + ' / ' + total + '획'}</span></div>
      <div class="stroke-stage">
        <svg class="stroke-svg stroke-live" id="strokeSvg" viewBox="0 0 1024 1024" role="img" aria-label="${escapeHtml(h.char)} 획순 그림">
          <g class="so-grid" aria-hidden="true"><line x1="512" y1="30" x2="512" y2="994"/><line x1="30" y1="512" x2="994" y2="512"/></g>
          <g transform="scale(1,-1) translate(0,-900)" class="so-strokes">${strokesSvg}</g>
          <g class="so-anim" aria-hidden="true">${strokeAnimOverlayHtml(data)}</g>
          <g class="so-nums">${numbersSvg}</g>
        </svg>
      </div>
      <div class="stroke-tools">
        <button type="button" class="btn btn-soft btn-small" data-action="stroke-prev" aria-label="이전 획">◀ 이전</button>
        <button type="button" class="btn btn-primary btn-small stroke-play-btn" data-action="stroke-play">${writeState.strokePlaying ? '⏸ 멈춤' : '▶ 재생'}</button>
        <button type="button" class="btn btn-soft btn-small" data-action="stroke-next" aria-label="다음 획">다음 ▶</button>
      </div>
      ${strokeSpeedHtml()}
      <p class="stroke-note">1번 점에서 시작해 화살표 방향으로 따라가요. 천천히 보고 싶으면 0.5×를 눌러 보세요.</p>
    </div>`;
  }

  function strokeMiniHtml(h) {
    const data = strokeDataFor(h);
    if (!data || !data.strokes || !data.strokes.length) return '';
    const total = data.strokes.length;
    const step = Math.max(0, Math.min(total, writeState.strokeStep || 0));
    const strokesSvg = data.strokes.map(function (d, i) {
      const cls = i < step ? 'done' : (i === step ? 'current' : '');
      return `<path class="so-stroke ${cls}" data-stroke="${i}" d="${d}"></path>`;
    }).join('');
    return `<div class="stroke-mini" id="strokeMini" data-char="${escapeHtml(h.char)}">
      <div class="stroke-mini-stage">
        <svg class="stroke-svg-live stroke-mini-svg" viewBox="0 0 1024 1024" role="img" aria-label="${escapeHtml(h.char)} 획순 미니 보기">
          <g class="so-grid" aria-hidden="true"><line x1="512" y1="30" x2="512" y2="994"/><line x1="30" y1="512" x2="994" y2="512"/></g>
          <g transform="scale(1,-1) translate(0,-900)" class="so-strokes">${strokesSvg}</g>
          <g class="so-anim" aria-hidden="true">${strokeAnimOverlayHtml(data)}</g>
        </svg>
      </div>
      <div class="stroke-mini-info">
        <span class="stroke-mini-title">획순 <b class="stroke-mini-label stroke-step-label">${step === 0 ? '번호 순서대로' : step + ' / ' + total + '획'}</b></span>
        <div class="stroke-mini-tools">
          <button type="button" class="btn btn-soft btn-small" data-action="stroke-prev" aria-label="이전 획">◀</button>
          <button type="button" class="btn btn-primary btn-small stroke-play-btn" data-action="stroke-play">${writeState.strokePlaying ? '⏸ 멈춤' : '▶ 재생'}</button>
          <button type="button" class="btn btn-soft btn-small" data-action="stroke-next" aria-label="다음 획">▶</button>
        </div>
        ${strokeSpeedHtml()}
      </div>
    </div>`;
  }

  function writeWordsStripHtml(h) {
    const rows = h.words.map(function (w) {
      return `<span class="write-word-badge"><b class="ww-h">${escapeHtml(w.hanja)}</b><span class="ww-r">${escapeHtml(w.reading)}</span>${w.mean ? `<small class="ww-m">${escapeHtml(w.mean)}</small>` : ''}</span>`;
    }).join('');
    return `<div class="write-words-strip" aria-label="활용 한자어">${rows}</div>`;
  }

  function paintStrokeObjects(completed, activeIndex, progress) {
    const h = BY_ID[writeState.charId];
    const data = h ? strokeDataFor(h) : null;
    if (!data) return;
    const total = data.strokes.length;
    const done = Math.max(0, Math.min(total, completed || 0));
    const active = activeIndex == null ? -1 : activeIndex;
    const p = progress == null ? 0 : Math.max(0, Math.min(1, progress));
    document.querySelectorAll('.stroke-live, .stroke-svg-live').forEach(function (svg) {
      svg.querySelectorAll('.so-stroke').forEach(function (path) {
        const i = Number(path.getAttribute('data-stroke'));
        path.classList.toggle('done', i < done);
        path.classList.toggle('current', i === active);
      });
      svg.querySelectorAll('.so-num').forEach(function (g) {
        const i = Number(g.getAttribute('data-num'));
        g.classList.toggle('done', i < done);
        g.classList.toggle('current', i === active);
      });
      svg.querySelectorAll('.so-anim-group').forEach(function (g) {
        const i = Number(g.getAttribute('data-anim'));
        const on = i === active;
        g.classList.toggle('active', on);
        if (!on) return;
        const line = g.querySelector('.so-anim-line');
        const tip = g.querySelector('.so-anim-tip');
        if (line) line.style.strokeDashoffset = String(1 - p);
        if (tip) {
          const pts = strokeMedianPoints((data.medians || [])[i] || []);
          const pt = strokeMedianPointAt(pts, p);
          if (pt) { tip.setAttribute('cx', pt[0]); tip.setAttribute('cy', pt[1]); }
        }
      });
    });
    const shown = active >= 0 ? active + 1 : done;
    const label = shown <= 0 ? '번호 순서대로' : shown + ' / ' + total + '획';
    document.querySelectorAll('.stroke-step-label').forEach(function (el) { el.textContent = label; });
  }

  function paintStrokeStep() {
    const h = BY_ID[writeState.charId];
    const data = h ? strokeDataFor(h) : null;
    if (!data) return;
    const total = data.strokes.length;
    const step = Math.max(0, Math.min(total, writeState.strokeStep || 0));
    paintStrokeObjects(step, step < total ? step : -1, 0);
  }

  function strokeDurations() {
    const speed = writeState.strokeSpeed === 0.5 ? 0.5 : 1;
    return { stroke: 1100 / speed, gap: 420 / speed };
  }

  function stopStrokePlay() {
    if (strokeTimer) { clearInterval(strokeTimer); strokeTimer = null; }
    if (strokeRaf) { cancelAnimationFrame(strokeRaf); strokeRaf = null; }
    writeState.strokePlaying = false;
    writeState.strokeAnim = null;
    document.querySelectorAll('.stroke-play-btn').forEach(function (b) { b.textContent = '▶ 재생'; });
    document.querySelectorAll('.so-anim-group').forEach(function (g) { g.classList.remove('active'); });
    const h = BY_ID[writeState.charId];
    const data = h ? strokeDataFor(h) : null;
    if (data && document.querySelector('.stroke-live, .stroke-svg-live')) {
      const total = data.strokes.length;
      const step = Math.max(0, Math.min(total, writeState.strokeStep || 0));
      paintStrokeObjects(step, -1, 0);
    }
  }

  function strokeAnimFrame(ts) {
    if (!writeState.strokePlaying || !writeState.strokeAnim) return;
    const anim = writeState.strokeAnim;
    const h = BY_ID[writeState.charId];
    const data = h ? strokeDataFor(h) : null;
    if (!data) { stopStrokePlay(); return; }
    const total = data.strokes.length;
    const dur = strokeDurations();
    if (!anim.lastTs) anim.lastTs = ts;
    const dt = Math.min(90, Math.max(0, ts - anim.lastTs));
    anim.lastTs = ts;
    if (anim.phase === 'stroke') {
      anim.progress += dt / dur.stroke;
      if (anim.progress >= 1) {
        anim.progress = 1;
        paintStrokeObjects(anim.index, anim.index, 1);
        writeState.strokeStep = anim.index + 1;
        anim.phase = 'gap';
        anim.gapUntil = ts + dur.gap;
        paintStrokeObjects(writeState.strokeStep, -1, 0);
      } else {
        paintStrokeObjects(anim.index, anim.index, anim.progress);
      }
    } else if (anim.phase === 'gap') {
      if (ts >= anim.gapUntil) {
        if (writeState.strokeStep >= total) { stopStrokePlay(); return; }
        anim.index = writeState.strokeStep;
        anim.progress = 0;
        anim.phase = 'stroke';
        paintStrokeObjects(anim.index, anim.index, 0);
      }
    }
    if (writeState.strokePlaying) strokeRaf = requestAnimationFrame(strokeAnimFrame);
  }

  function startStrokePlay() {
    const h = BY_ID[writeState.charId];
    const data = h ? strokeDataFor(h) : null;
    if (!data) return;
    if (writeState.strokePlaying) { stopStrokePlay(); return; }
    const total = data.strokes.length;
    let step = Math.max(0, Math.min(total, writeState.strokeStep || 0));
    if (step >= total) { step = 0; writeState.strokeStep = 0; }
    writeState.strokePlaying = true;
    document.querySelectorAll('.stroke-play-btn').forEach(function (b) { b.textContent = '⏸ 멈춤'; });
    writeState.strokeAnim = { index: step, progress: 0, phase: 'stroke', lastTs: 0, gapUntil: 0 };
    paintStrokeObjects(step, step, 0);
    strokeRaf = requestAnimationFrame(strokeAnimFrame);
  }

  function stepStroke(dir) {
    const h = BY_ID[writeState.charId];
    const data = h ? strokeDataFor(h) : null;
    if (!data) return;
    stopStrokePlay();
    writeState.strokeStep = Math.max(0, Math.min(data.strokes.length, (writeState.strokeStep || 0) + dir));
    paintStrokeStep();
  }

  function setStrokeSpeed(speed) {
    writeState.strokeSpeed = Number(speed) === 0.5 ? 0.5 : 1;
    document.querySelectorAll('.stroke-speed-btn').forEach(function (b) {
      const on = Number(b.getAttribute('data-speed')) === writeState.strokeSpeed;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (writeState.strokeAnim) writeState.strokeAnim.lastTs = 0;
  }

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
      const active = writeState.charId === h.id;
      const hidden = active && (writeState.round || 1) >= 3 && !writeState.testGraded;
      return `<button type="button" class="write-chip ${active ? 'active' : ''} ${state.mastered[h.id] ? 'mastered' : ''}" data-action="write-pick" data-id="${h.id}" title="${hidden ? '' : escapeHtml(h.hunum)}">${escapeHtml(hidden ? '?' : h.char)}</button>`;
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
      const active = writeState.charId === h.id;
      const hidden = active && (writeState.round || 1) >= 3 && !writeState.testGraded;
      return `<button type="button" class="write-chip ${active ? 'active' : ''} ${state.mastered[h.id] ? 'mastered' : ''}" data-action="write-pick" data-id="${h.id}" title="${hidden ? '' : escapeHtml(h.hunum)}">${escapeHtml(hidden ? '?' : h.char)}</button>`;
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
        <p class="lead">준6급까지 225자가 쓰기 대상이에요. 연한 가이드 글자를 손가락이나 애플펜슬로 따라 쓰고, 3/3은 정답 없이 기억으로 도전해요.</p>
        ${wrongQueueBannerHtml('write')}
      </div>
      <div class="card write-picker">
        ${writePickerHtml()}
      </div>
      <div class="write-layout">
        ${writingPanelHtml(h, { mission: false })}
      </div>
    </section>`;
  }

  /* ---------- 까칠한 실제 모양 비교 채점 ---------- */
  const WRITE_MASK_SIZE = 160;
  const WRITE_MASK_TOLERANCE = 7;
  const WRITE_STAR3_RECALL = 0.70;
  const WRITE_STAR3_PRECISION = 0.72;
  const WRITE_STAR3_F1 = 0.73;
  const WRITE_STAR2_RECALL = 0.65;
  const WRITE_STAR2_PRECISION = 0.80;
  const WRITE_STAR2_F1 = 0.72;

  function writeReferenceMask(h) {
    const W = WRITE_MASK_SIZE;
    const key = h.char || h.id;
    if (writeRefMaskCache[key]) return writeRefMaskCache[key];
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = W;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.clearRect(0, 0, W, W);
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 ' + Math.round(W * 0.75) + 'px "Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
    ctx.fillText(h.char, W / 2, W / 2 + W * 0.025);
    const data = ctx.getImageData(0, 0, W, W).data;
    const mask = new Uint8Array(W * W);
    let count = 0;
    for (let i = 0; i < mask.length; i++) {
      if (data[i * 4 + 3] > 40) { mask[i] = 1; count++; }
    }
    const out = { mask: mask, count: count };
    writeRefMaskCache[key] = out;
    return out;
  }

  function drawWritingMasks(ctx, strokes, W) {
    ctx.clearRect(0, 0, W, W);
    ctx.strokeStyle = '#000';
    ctx.fillStyle = '#000';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1.8, W * 0.022);
    (strokes || []).forEach(function (st) {
      if (!st || !st.length) return;
      if (st.length === 1) {
        ctx.beginPath();
        ctx.arc(st[0].x * W, st[0].y * W, Math.max(1.5, ctx.lineWidth * 0.45), 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(st[0].x * W, st[0].y * W);
      for (let i = 1; i < st.length - 1; i++) {
        const p = st[i], n = st[i + 1];
        ctx.quadraticCurveTo(p.x * W, p.y * W, ((p.x + n.x) / 2) * W, ((p.y + n.y) / 2) * W);
      }
      const last = st[st.length - 1];
      ctx.lineTo(last.x * W, last.y * W);
      ctx.stroke();
    });
  }

  function buildWriteUserMask(strokes) {
    const W = WRITE_MASK_SIZE;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = W;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    drawWritingMasks(ctx, strokes, W);
    const data = ctx.getImageData(0, 0, W, W).data;
    const mask = new Uint8Array(W * W);
    let count = 0;
    for (let i = 0; i < mask.length; i++) {
      if (data[i * 4 + 3] > 40) { mask[i] = 1; count++; }
    }
    return { mask: mask, count: count };
  }

  function maskPrefix(mask, W) {
    const stride = W + 1;
    const P = new Int32Array(stride * stride);
    for (let y = 0; y < W; y++) {
      let row = 0;
      for (let x = 0; x < W; x++) {
        row += mask[y * W + x] ? 1 : 0;
        P[(y + 1) * stride + (x + 1)] = P[y * stride + (x + 1)] + row;
      }
    }
    return P;
  }

  function boxSum(P, W, x, y, r) {
    const stride = W + 1;
    const x0 = Math.max(0, x - r), x1 = Math.min(W - 1, x + r);
    const y0 = Math.max(0, y - r), y1 = Math.min(W - 1, y + r);
    return P[(y1 + 1) * stride + (x1 + 1)] - P[y0 * stride + (x1 + 1)] - P[(y1 + 1) * stride + x0] + P[y0 * stride + x0];
  }

  function maskCoverage(sourceMask, sourceCount, targetPrefix, W, r) {
    if (!sourceCount) return 0;
    let covered = 0;
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        if (!sourceMask[y * W + x]) continue;
        if (boxSum(targetPrefix, W, x, y, r) > 0) covered++;
      }
    }
    return covered / sourceCount;
  }

  function countWriteStrokes(strokes) {
    let drawn = 0;
    let prevEnd = null;
    (strokes || []).forEach(function (st) {
      if (!st || !st.length) return;
      let len = 0;
      for (let i = 1; i < st.length; i++) len += Math.hypot(st[i].x - st[i - 1].x, st[i].y - st[i - 1].y);
      if (len < 0.008 && st.length < 2) return;
      const start = st[0], end = st[st.length - 1];
      if (len < 0.022 && prevEnd && Math.hypot(start.x - prevEnd.x, start.y - prevEnd.y) < 0.018) return;
      drawn++;
      prevEnd = end;
    });
    return drawn;
  }

  function rateWriting(h) {
    const strokes = writeState.strokes || [];
    let minX = 1, minY = 1, maxX = 0, maxY = 0, any = false;
    strokes.forEach(function (st) {
      if (!st || !st.length) return;
      st.forEach(function (p) {
        any = true;
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.y > maxY) maxY = p.y;
      });
    });
    const drawn = countWriteStrokes(strokes);
    if (!drawn || !any) return null;
    const w = maxX - minX, hgt = maxY - minY;
    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    const offset = Math.hypot(cx - 0.5, cy - 0.5);
    const size = Math.max(w, hgt);
    const expect = Math.max(1, h.strokes || 1);
    const W = WRITE_MASK_SIZE;
    const ref = writeReferenceMask(h);
    const usr = buildWriteUserMask(strokes);
    const refP = maskPrefix(ref.mask, W);
    const usrP = maskPrefix(usr.mask, W);
    const recall = maskCoverage(ref.mask, ref.count, usrP, W, WRITE_MASK_TOLERANCE);
    const precision = maskCoverage(usr.mask, usr.count, refP, W, WRITE_MASK_TOLERANCE);
    const f1 = (recall + precision) > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const match = Math.round(f1 * 100);
    const tolerance3 = expect >= 6 ? 1 : 0;
    const tolerance2 = expect >= 6 ? 2 : 1;
    const strokeOk = Math.abs(drawn - expect) <= tolerance3;
    const strokeNear = Math.abs(drawn - expect) <= tolerance2;
    const centerOk = offset <= 0.10;
    const sizeOk = size >= 0.48 && size <= 0.88;
    const shapeStrong = recall >= WRITE_STAR3_RECALL && precision >= WRITE_STAR3_PRECISION && f1 >= WRITE_STAR3_F1;
    const shapeDecent = recall >= WRITE_STAR2_RECALL && precision >= WRITE_STAR2_PRECISION && f1 >= WRITE_STAR2_F1;
    let stars = 1;
    if (shapeStrong && strokeOk && centerOk && sizeOk) stars = 3;
    else if (shapeDecent && strokeNear && (centerOk || sizeOk || shapeStrong)) stars = 2;
    const tips = [];
    if (recall < WRITE_STAR3_RECALL) tips.push('모양이 원본 한자와 많이 달라요');
    if (precision < WRITE_STAR3_PRECISION) tips.push('글자 밖으로 삐져나온 획이 많아요');
    if (drawn < expect - tolerance3) tips.push(`빠진 획이 있어요 (${drawn}획/${expect}획)`);
    else if (drawn > expect + tolerance3) tips.push(`획이 너무 많아요 (${drawn}획/${expect}획)`);
    else if (!strokeOk) tips.push(`획 수를 확인해요 (${drawn}획/${expect}획)`);
    if (!centerOk) tips.push('가운데로');
    if (size < 0.48) tips.push('조금 더 크게');
    else if (size > 0.88) tips.push('격자 안에 맞게');
    if (!tips.length && stars < 3) tips.push('모양을 조금 더 또박또박');
    const isMemorizeTest = (writeState.round || 1) >= 3;
    let msg;
    if (stars === 3) {
      msg = '균형 완벽! 한자 명필이야!';
      if (isMemorizeTest && !writeState.hintUsed) msg += ' · 노힌트 통과!';
    } else if (stars === 2) {
      msg = '아주 잘 썼어! ' + (tips.length ? tips.join(', ') + ' 하면 3별!' : '한 번 더 다듬어 보자!');
    } else {
      msg = '쓰느라 수고했어! ' + (tips.length ? tips.slice(0, 2).join(', ') + ' 해 보자!' : '한 번 더 써 보자!');
    }
    return {
      stars: stars, starsText: '★'.repeat(stars) + '☆'.repeat(3 - stars), msg: msg,
      drawn: drawn, expect: expect, offset: offset, size: size,
      recall: recall, precision: precision, f1: f1, match: match,
      strokeOk: strokeOk, strokeNear: strokeNear, centerOk: centerOk, sizeOk: sizeOk,
      shapeStrong: shapeStrong, shapeDecent: shapeDecent, tips: tips
    };
  }

  function writeRatingHtml() {
    const r = writeState.lastRating;
    if (!r) return '';
    return `<div class="write-rating-banner stars-${r.stars}" data-stars="${r.stars}" data-match="${r.match}" data-recall="${Math.round(r.recall * 100)}" data-precision="${Math.round(r.precision * 100)}" data-f1="${Math.round(r.f1 * 100)}" data-drawn="${r.drawn}" data-expect="${r.expect}" data-offset="${r.offset.toFixed(3)}" data-size="${r.size.toFixed(3)}" role="status">
      <span class="rating-stars" aria-hidden="true">${r.starsText}</span>
      <span class="rating-msg">${escapeHtml(r.msg)}</span>
      <span class="rating-score">일치율 ${r.match}% · ${r.drawn}/${r.expect}획</span>
    </div>`;
  }

  function writeHintBoxHtml(h) {
    return `<div class="write-hint-box" role="note">
      <b>💡 힌트</b>
      <span>한자 <strong class="write-hint-hanja">${escapeHtml(h.char)}</strong></span>
      <span>부수 ${escapeHtml(h.radical)}(${escapeHtml(h.radicalKr)}) · ${escapeHtml(h.compRaw)}</span>
      <p>${escapeHtml(h.story)}</p>
    </div>`;
  }

  function writingPanelHtml(h, opts) {
    const d = ensureDaily(todayStr());
    const writtenToday = d.written.indexOf(h.id) !== -1;
    const mastered = !!state.mastered[h.id];
    const round = Math.max(1, Math.min(3, writeState.round || 1));
    const isFinalRound = round >= 3;
    const testHidden = isFinalRound && !writeState.testGraded;
    const showAnswer = !testHidden;
    const guideOn = isFinalRound ? !!writeState.overlayGuide : !!writeState.guide;
    const pips = [1, 2, 3].map(function (n) {
      return `<i class="round-pip ${n < round ? 'done' : (n === round ? 'on' : '')}"></i>`;
    }).join('');
    const roundBadge = isFinalRound
      ? (testHidden
        ? '<span class="round-badge final">3/3 · 암기 테스트 (가이드·정답 가림)</span>'
        : '<span class="round-badge final">3/3 · 암기 테스트 결과</span>')
      : `<span class="round-badge">${round}/3 · 따라쓰기</span>`;
    const doneLabel = round === 1 ? '다음 (2/3) →' : (round === 2 ? '다음 (3/3 실전) →' : '채점하기');
    const miniChar = showAnswer ? h.char : '?';
    const headingSub = testHidden
      ? `${escapeHtml(h.level)} · ${h.strokes}획 · 정답 가림`
      : `${escapeHtml(h.level)} · ${escapeHtml(h.radical)}(${escapeHtml(h.radicalKr)}) · ${h.strokes}획${mastered ? ' · ✓ 외운 한자' : ''}`;
    const infoBoxes = showAnswer
      ? `${compBoxHtml(h)}${storyBoxHtml(h)}${wordsBoxHtml(h)}`
      : `<div class="write-secret-box">🔒 정답은 채점 후에 공개돼요. 훈음과 획 수를 떠올리며 직접 써 보세요.</div>`;
    const wordsStrip = showAnswer ? writeWordsStripHtml(h) : '';
    const strokeMini = showAnswer ? strokeMiniHtml(h) : '';
    const strokePanel = showAnswer ? strokeOrderPanelHtml(h) : '';
    const hintButton = testHidden
      ? `<button type="button" class="btn btn-soft btn-small write-hint-btn" data-action="write-hint" aria-pressed="${writeState.hintOpen ? 'true' : 'false'}">${writeState.hintOpen ? '💡 힌트 숨기기' : '💡 힌트 보기'}</button>`
      : '';
    const overlayButton = isFinalRound && writeState.testGraded
      ? `<button type="button" class="btn btn-soft btn-small overlay-btn ${writeState.overlayGuide ? 'active' : ''}" data-action="write-overlay-guide" aria-pressed="${writeState.overlayGuide ? 'true' : 'false'}">${writeState.overlayGuide ? '✓ ' : ''}정답 겹쳐보기</button>`
      : '';
    const canvasHelp = testHidden
      ? '3/3 암기 테스트! 가이드와 정답 없이 기억으로 써 보고, 다 쓴 뒤 [채점하기]를 눌러 보세요.'
      : (isFinalRound
        ? '정답과 겹쳐 보며 내 글씨와 비교해 보세요. 잘 외웠으면 [외운 한자로 표시], 다시 연습하려면 [다시 써 보기]를 누르세요.'
        : '십자(+) 격자 안의 연한 글자를 따라 써 보세요. 손가락과 애플펜슬 모두 좋아요.');
    const actionHtml = isFinalRound && writeState.testGraded
      ? `<div class="canvas-tools write-result-actions">
          <button type="button" class="btn btn-gold" data-action="write-mastered">✓ 외운 한자로 표시</button>
          <button type="button" class="btn btn-soft" data-action="write-retry">↻ 다시 써 보기</button>
        </div>`
      : `<div class="canvas-tools">
          <button type="button" class="btn ${isFinalRound ? 'btn-gold' : 'btn-primary'} ${opts.mission ? 'btn-wide' : ''}" data-action="write-done">${doneLabel}</button>
        </div>`;
    return `
      <div class="canvas-card" data-round="${round}" data-guide="${guideOn ? 'on' : 'off'}" data-test-hidden="${testHidden ? 'true' : 'false'}" data-test-graded="${isFinalRound && writeState.testGraded ? 'true' : 'false'}">
        ${wordsStrip}
        <div class="write-round-bar">
          <span class="round-pips" aria-hidden="true">${pips}</span>
          ${roundBadge}
          ${overlayButton}
        </div>
        ${strokeMini}
        ${testHidden && writeState.hintOpen ? writeHintBoxHtml(h) : ''}
        <div class="canvas-wrap" data-guide="${guideOn ? 'on' : 'off'}"><canvas id="writeCanvas" width="440" height="440" aria-label="${testHidden ? '암기 테스트 쓰기 십자 격자' : escapeHtml(h.char + ' 쓰기 연습 십자 격자')}"></canvas></div>
        ${writeRatingHtml()}
        <p class="canvas-help">${canvasHelp}</p>
        ${isFinalRound && writeState.testGraded ? '' : `<div class="canvas-tools">
          <button type="button" class="btn btn-soft btn-small" data-action="write-undo">↶ 되돌리기</button>
          <button type="button" class="btn btn-soft btn-small" data-action="write-clear">전체 지우기</button>
          ${isFinalRound ? hintButton : `<label class="toggle-label"><input type="checkbox" id="writeGuideToggle" ${writeState.guide ? 'checked' : ''}> 따라쓰기 가이드</label>`}
        </div>`}
        ${actionHtml}
        ${opts.mission ? '' : `<div class="canvas-tools"><button type="button" class="btn btn-soft btn-small" data-action="write-prev">← 이전 글자</button><button type="button" class="btn btn-soft btn-small" data-action="write-next">다음 글자 →</button></div>`}
      </div>
      ${strokePanel}
      <div class="write-info">
        <div class="write-char-heading">
          <div class="char-cross small mini-cross" aria-hidden="true"><span class="char-xl">${escapeHtml(miniChar)}</span></div>
          <div>
            <h2>${escapeHtml(h.hunum)}</h2>
            <p>${headingSub}</p>
          </div>
        </div>
        <div class="progress-line">
          <div class="progress-track"><div class="progress-fill" style="width:${Math.round((d.written.length / 3) * 100)}%"></div></div>
          <span class="progress-text">오늘 쓴 글자 ${d.written.length}자${writtenToday ? ' · 이 글자 완료' : ''}</span>
        </div>
        ${infoBoxes}
      </div>`;
  }

  function setWriteChar(id, opts) {
    if (!BY_ID[id]) return;
    const changed = writeState.charId !== id;
    if (changed || (opts && opts.reset)) {
      stopStrokePlay();
      writeState.charId = id;
      writeState.strokes = [];
      writeState.drawing = null;
      writeState.strokeStep = 0;
      writeState.strokeAnim = null;
      writeState.round = 1;
      writeState.overlayGuide = false;
      writeState.lastRating = null;
      writeState.hintOpen = false;
      writeState.hintUsed = false;
      writeState.testGraded = false;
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
    // 따라쓰기 가이드 (1/3·2/3회차) — 3/3회차는 가이드 없이 십자 격자만!
    const roundNow = writeState.round || 1;
    const guideFont = '700 ' + Math.round(size * 0.75) + 'px "Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
    if (roundNow < 3 && writeState.guide && h) {
      ctx.fillStyle = 'rgba(55,48,42,.17)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = guideFont;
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
    // 3/3회차 ‘정답 겹쳐보기’ — 쓴 획 위에 정답 한자를 붉은 반투명으로 겹쳐 보여 줍니다.
    if (roundNow >= 3 && writeState.overlayGuide && h) {
      ctx.fillStyle = 'rgba(197,72,50,.34)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = guideFont;
      ctx.fillText(h.char, size / 2, size / 2 + size * 0.025);
    }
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

  /* ---------- 두 글자 한자어 손쓰기 캔버스 (모의고사 주관식) ---------- */
  function drawWordCanvas(canvas) {
    if (!canvas || !canvas._ctx) return;
    const ctx = canvas._ctx;
    const w = canvas._w, cell = canvas._cell, gap = canvas._gap, dpr = canvas._dpr;
    const idx = canvas._idx;
    const q = exam && exam.questions[idx];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, cell);
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(0, 0, w, cell);
    for (let k = 0; k < 2; k++) {
      const x0 = k === 0 ? 0 : cell + gap;
      ctx.fillStyle = '#FFFDF6';
      ctx.fillRect(x0, 0, cell, cell);
      ctx.strokeStyle = '#CDB58F';
      ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 1, 1, cell - 2, cell - 2);
      ctx.strokeStyle = 'rgba(205,189,159,.55)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 + cell * 0.075, cell * 0.075, cell * 0.85, cell * 0.85);
      ctx.strokeStyle = 'rgba(197,72,50,.30)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(x0 + cell / 2, 6); ctx.lineTo(x0 + cell / 2, cell - 6);
      ctx.moveTo(x0 + 6, cell / 2); ctx.lineTo(x0 + cell - 6, cell / 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(139,128,114,.14)';
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(x0 + 8, 8); ctx.lineTo(x0 + cell - 8, cell - 8);
      ctx.moveTo(x0 + cell - 8, 8); ctx.lineTo(x0 + 8, cell - 8);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const strokes = (exam && exam.wordStrokes[idx]) || [];
    ctx.strokeStyle = '#2B2724';
    ctx.fillStyle = '#2B2724';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3.2, w * 0.02);
    strokes.forEach(function (st) {
      if (!st || !st.length) return;
      if (st.length === 1) {
        ctx.beginPath();
        ctx.arc(st[0].x * w, st[0].y * w, Math.max(2, ctx.lineWidth * 0.45), 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.beginPath();
      ctx.moveTo(st[0].x * w, st[0].y * w);
      for (let i = 1; i < st.length - 1; i++) {
        const p = st[i], n = st[i + 1];
        ctx.quadraticCurveTo(p.x * w, p.y * w, ((p.x + n.x) / 2) * w, ((p.y + n.y) / 2) * w);
      }
      const last = st[st.length - 1];
      ctx.lineTo(last.x * w, last.y * w);
      ctx.stroke();
    });
    // 정답 확인 → 내가 쓴 글자 위에 실제 한자를 붉게 겹쳐 보여 줍니다.
    if (exam && exam.wordReveal[idx] && q && q.chars) {
      const font = '700 ' + Math.round(cell * 0.78) + 'px "Noto Serif CJK KR","Nanum Myeongjo","AppleMyungjo","Batang",serif';
      ctx.font = font;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(197,72,50,.40)';
      ctx.fillText(q.chars[0], cell / 2, cell / 2 + cell * 0.03);
      ctx.fillText(q.chars[1], cell + gap + cell / 2, cell / 2 + cell * 0.03);
    }
  }

  function initWordWriteCanvas() {
    const canvas = document.getElementById('wordWriteCanvas');
    if (!canvas || !exam || exam.result) return;
    const idx = exam.index;
    const q = exam.questions[idx];
    if (!q || q.subjective !== 'write') return;
    const ctx = canvas.getContext('2d');
    const parent = canvas.parentElement;
    const cssW = Math.max(240, Math.min(parent.clientWidth || 340, 440));
    const gap = Math.round(cssW * 0.022) + 2;
    const cell = (cssW - gap) / 2;
    const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));
    canvas.style.width = cssW + 'px';
    canvas.style.height = cell + 'px';
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cell * dpr);
    canvas._ctx = ctx;
    canvas._w = cssW;
    canvas._cell = cell;
    canvas._gap = gap;
    canvas._dpr = dpr;
    canvas._idx = idx;
    if (!exam.wordStrokes[idx]) exam.wordStrokes[idx] = [];
    drawWordCanvas(canvas);

    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    let activePointerId = null;
    function getPos(e) {
      const r = canvas.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(1, (e.clientX - r.left) / Math.max(1, r.width))),
        y: Math.max(0, Math.min(0.6, (e.clientY - r.top) / Math.max(1, r.width))),
        p: e.pressure > 0 ? e.pressure : 0.5,
        t: Date.now()
      };
    }
    function scheduleDraw() {
      if (canvasRedrawRequest) return;
      canvasRedrawRequest = requestAnimationFrame(function () {
        canvasRedrawRequest = null;
        drawWordCanvas(canvas);
      });
    }
    function locked() {
      const a = exam && exam.answers[idx];
      return !!(exam && (exam.wordReveal[idx] || (a && a.self)));
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (locked()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (activePointerId !== null) return;
      if (e.cancelable) e.preventDefault();
      activePointerId = e.pointerId;
      try { canvas.setPointerCapture(activePointerId); } catch (err) {}
      if (!exam.wordStrokes[idx]) exam.wordStrokes[idx] = [];
      exam.wordStrokes[idx].push([getPos(e)]);
      scheduleDraw();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (activePointerId === null || e.pointerId !== activePointerId) return;
      if (locked()) return;
      if (e.cancelable) e.preventDefault();
      const st = exam.wordStrokes[idx][exam.wordStrokes[idx].length - 1];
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
      activePointerId = null;
      drawWordCanvas(canvas);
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
      if (document.getElementById('wordWriteCanvas')) initWordWriteCanvas();
    }, 180);
  });

  /* ---------- 모르는 한자 모음 플래시카드 ---------- */
  let cardFilter = { level: '전체', idx: 0 };
  let cardShuffleKey = {};
  let cardShuffleSeq = 0;

  function unknownList() {
    const list = HANJA.filter(function (h) {
      if (!state.unknown[h.id]) return false;
      if (cardFilter.level !== '전체' && h.level !== cardFilter.level) return false;
      return true;
    });
    if (cardShuffleSeq) {
      list.sort(function (a, b) {
        return (cardShuffleKey[a.id] || 0) - (cardShuffleKey[b.id] || 0);
      });
    }
    return list;
  }

  function renderCards() {
    const all = unknownIds();
    const list = unknownList();
    const chips = ['전체'].concat(LEVEL_ORDER).map(function (lv) {
      const cnt = lv === '전체' ? all.length : all.filter(function (id) { return BY_ID[id].level === lv; }).length;
      return `<button type="button" class="chip-btn ${cardFilter.level === lv ? 'active' : ''}" data-action="card-level" data-level="${escapeHtml(lv)}">${escapeHtml(lv)}${cnt ? ` ${cnt}` : ''}</button>`;
    }).join('');
    let body = '';
    if (!all.length) {
      body = `<div class="card"><div class="empty-state"><b>모르는 한자가 아직 없어요</b>복습·신출 카드에서 ‘모른다’를 누르면 여기에 모여요. 미션을 시작해 볼까요?</div>
        <div class="row" style="justify-content:center;margin-top:10px"><button type="button" class="btn btn-primary" data-action="mission-start">오늘의 10분 미션 시작하기</button></div></div>`;
    } else if (!list.length) {
      body = `<div class="card"><div class="empty-state"><b>${escapeHtml(cardFilter.level)} 모르는 한자가 없어요</b>다른 급수를 골라 보세요.</div></div>`;
    } else {
      if (cardFilter.idx >= list.length) cardFilter.idx = 0;
      if (cardFilter.idx < 0) cardFilter.idx = list.length - 1;
      const h = list[cardFilter.idx];
      const open = flashOpenFor === h.id;
      body = `<div class="card learn-card flash-learn-card">
          ${flashCardFrontHtml(h, { kindLabel: '모르는 한자 모음', idx: cardFilter.idx, total: list.length })}
          ${open ? `<div class="flash-answer">${hanjaDetailHtml(h)}</div>
            <div class="learn-actions"><button type="button" class="btn btn-ghost btn-small" data-action="speak" data-id="${h.id}">${ICONS.volume} 소리 듣기</button></div>
            <div class="flash-actions">
              <button type="button" class="btn btn-jade flash-btn" data-action="flash-known" data-mode="cards" data-id="${h.id}">○ 안다 · 모음에서 빼기</button>
              <button type="button" class="btn btn-soft flash-btn unknown" data-action="flash-unknown" data-mode="cards" data-id="${h.id}">✕ 모른다 · 계속 모으기</button>
            </div>
            <p class="flash-hint">알면 ‘안다’를 눌러 모음에서 빼고, 모르면 ‘모른다’를 눌러 다음 카드로 넘어가요.</p>` : ''}
        </div>
        <div class="row" style="justify-content:center;gap:8px">
          <button type="button" class="btn btn-soft btn-small" data-action="card-prev">← 이전 카드</button>
          <button type="button" class="btn btn-soft btn-small" data-action="card-next">다음 카드 →</button>
        </div>`;
    }
    return `<section class="view cards-view">
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="nav" data-view="home" aria-label="홈으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>모르는 한자 모음</b><span>‘모른다’로 고른 한자만 다시 보는 플래시카드</span></div>
      </div>
      <div class="card dex-toolbar">
        <div class="level-chips" role="group" aria-label="급수 선택">${chips}</div>
        <div class="filter-row">
          <span class="dex-count">모르는 한자 ${all.length}자${all.length ? ` · 지금 ${list.length ? (cardFilter.idx + 1) + ' / ' + list.length + '자' : '0자'}` : ''}</span>
          <button type="button" class="btn btn-soft btn-small" data-action="card-shuffle">섞어 보기</button>
        </div>
      </div>
      ${body}
    </section>`;
  }

  /* ---------- 장음(장단음) 익히기 ---------- */
  let lengthQuiz = null;

  function pronText(w) {
    return w && w.p ? `[${w.p}]` : '';
  }

  function lengthWordChipHtml(w, isLong) {
    const cls = isLong ? 'ls-long' : 'ls-short';
    const badge = isLong ? '<span class="ls-badge long">길게</span>' : '<span class="ls-badge short">짧게</span>';
    return `<span class="ls-item ${cls}"><b>${escapeHtml(w.w)}</b>${w.h ? `<span class="ls-hanja">${escapeHtml(w.h)}</span>` : ''}<span class="ls-pron">${escapeHtml(pronText(w))}</span>${badge}</span>`;
  }

  function lengthRuleHtml(rule) {
    let inner = '';
    if (rule.pairs && rule.pairs.length) {
      inner = `<div class="ls-pairs">${rule.pairs.map(function (p) {
        if (p.long && p.short) {
          const note = p.note ? `<span class="ls-note">${escapeHtml(p.note)}</span>` : '';
          const hj = p.hanja ? `<span class="ls-hanja-tag">${escapeHtml(p.hanja)}</span>` : '';
          const posNote = p.long.note ? `<span class="ls-posnote">${escapeHtml(p.long.note)} · ${escapeHtml(p.short.note || '')}</span>` : '';
          return `<div class="ls-pair">${hj}<div class="ls-pair-row">${lengthWordChipHtml(p.long, true)}<span class="ls-vs">↔</span>${lengthWordChipHtml(p.short, false)}</div>${note || posNote}</div>`;
        }
        return '';
      }).join('')}</div>`;
    } else if (rule.examples && rule.examples.length) {
      inner = `<div class="ls-examples">${rule.examples.map(function (e) {
        return `<span class="ls-example"><b>${escapeHtml(e.w)}</b>${e.h ? `(${escapeHtml(e.h)})` : ''} <span class="ls-pron">[${escapeHtml(e.p)}]</span></span>`;
      }).join('')}</div>`;
    }
    return `<div class="card length-rule"><h2 class="section-title" style="font-size:21px">${escapeHtml(rule.title)}</h2><p class="length-rule-text">${escapeHtml(rule.text)}</p>${inner}</div>`;
  }

  function lengthHanjaListHtml() {
    const rows = LEVEL_ORDER.map(function (lv) {
      const hs = (BY_LEVEL[lv] || []).filter(function (h) { return h.longSound || h.optionalLong; });
      if (!hs.length) return '';
      const chips = hs.map(function (h) {
        const mark = h.optionalLong ? 'ː·–' : 'ː';
        return `<button type="button" class="len-chip ${h.optionalLong ? 'opt' : ''}" data-action="open-detail" data-id="${h.id}" title="${escapeHtml(h.hunum)}"><b>${escapeHtml(h.char)}</b><span>${escapeHtml(h.sound)}${mark}</span></button>`;
      }).join('');
      return `<div class="len-level-row"><span class="badge ink">${escapeHtml(lv)}</span><div class="len-chips">${chips}</div></div>`;
    }).join('');
    return `<div class="card hanja-length-card">
      <h2 class="section-title" style="font-size:21px">배정한자표 속 장음 한자</h2>
      <p class="small muted" style="margin:4px 0 10px">한자 뒤 <b>ː</b>는 항상 길게, <b>ː·–</b>는 낱말에 따라 길게 읽는 한자예요. 한자를 누르면 자세히 볼 수 있어요.</p>
      ${rows}
    </div>`;
  }

  function renderLength() {
    if (lengthQuiz) return renderLengthQuiz();
    const L = window.HANJA_LENGTH || { rules: [], meta: {} };
    return `<section class="view length-view">
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="nav" data-view="home" aria-label="홈으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>장음 익히기</b><span>소리 길게 늘여 읽는 한자 · 장단음</span></div>
      </div>
      <div class="card length-hero">
        <p class="eyebrow">장음(長短音) 맛보기</p>
        <h1 class="display-title">소리를 길게 늘여 읽는 한자,<br>이렇게 익혀요</h1>
        <p class="lead">${escapeHtml((L.meta && L.meta.note) || '')}</p>
        <div class="row"><button type="button" class="btn btn-primary" data-action="length-start">장음 고르기 퀴즈 10문제</button></div>
        <p class="small muted" style="margin:8px 0 0">${escapeHtml((L.meta && L.meta.source) || '')}</p>
      </div>
      ${(L.rules || []).map(lengthRuleHtml).join('')}
      ${lengthHanjaListHtml()}
    </section>`;
  }

  function renderLengthQuiz() {
    const qz = lengthQuiz;
    const total = qz.questions.length;
    if (qz.done) {
      const pct = Math.round((qz.correct / total) * 100);
      return `<section class="view length-view">
        <div class="mission-top">
          <button type="button" class="back-btn" data-action="length-exit" aria-label="장음 학습으로">${ICONS.back}</button>
          <div class="mission-title-block"><b>장음 고르기 퀴즈 결과</b><span>${total}문제 중 ${qz.correct}문제 정답</span></div>
        </div>
        <div class="card complete-card">
          <div class="complete-seal">音</div>
          <h1>${qz.correct === total ? '완벽해요! 모두 맞혔어요' : (pct >= 70 ? '잘했어요! 장단음 감각이 좋아요' : '한 번 더 보면 훨씬 쉬워져요')}</h1>
          <p>${total}문제 중 ${qz.correct}문제를 맞혔어요. (${pct}점)</p>
          <div class="complete-actions">
            <button type="button" class="btn btn-primary btn-wide" data-action="length-restart">다시 10문제 풀기</button>
            <button type="button" class="btn btn-soft btn-wide" data-action="length-exit">장음 학습으로 돌아가기</button>
          </div>
        </div>
      </section>`;
    }
    const q = qz.questions[qz.idx];
    const answered = qz.answered;
    return `<section class="view length-view">
      <div class="mission-top">
        <button type="button" class="back-btn" data-action="length-exit" aria-label="장음 학습으로">${ICONS.back}</button>
        <div class="mission-title-block"><b>장음 고르기 퀴즈</b><span>${qz.idx + 1} / ${total}문제 · 첫소리가 긴 낱말을 골라요</span></div>
      </div>
      <div class="card quiz-card">
        <div class="progress-line">
          <div class="progress-track"><div class="progress-fill" style="width:${Math.round((qz.idx / total) * 100)}%"></div></div>
          <span class="progress-text">${qz.idx + 1} / ${total}문항</span>
        </div>
        ${questionBodyHtml(q, qz.selected, answered, 'length-option')}
        ${answered ? `<div class="quiz-nav"><button type="button" class="btn btn-primary" data-action="length-next">${qz.idx + 1 === total ? '결과 보기' : '다음 문제'} →</button></div>` : ''}
      </div>
    </section>`;
  }

  function startLengthQuiz() {
    const qs = QZ.buildLengthQuestions(10);
    lengthQuiz = { questions: qs, idx: 0, selected: null, answered: false, correct: 0, done: false };
    view = 'length';
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- 기록 ---------- */
  function renderRecords() {
    const d = ensureDaily(todayStr());
    const records = state.records || [];
    const totalMinutes = records.reduce(function (sum, r) { return sum + (Number(r.minutes) || 0); }, 0);
    const masteredCount = Object.keys(state.mastered).filter(function (k) { return state.mastered[k] && BY_ID[k]; }).length;
    const bestMock = (state.mockAttempts || []).length ? Math.max.apply(null, state.mockAttempts.map(function (a) { return a.percent; })) : null;
    const bs = ensureBattleState();
    const curTitle = currentTitle();
    const clearedStages = clearedStageCount();
    const stampChips = BATTLE.STAGES.map(function (s) {
      const st = bs.stageStars[s.id] || 0;
      return `<span class="stage-stamp-chip ${st ? 'on' : ''}">${st ? '🏯 ' + escapeHtml(s.name) + ' ' + '★'.repeat(st) : '· ' + escapeHtml(s.name)}</span>`;
    }).join('');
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

      <div class="card battle-record-card">
        <div class="row-between" style="flex-wrap:wrap">
          <h2 class="section-title" style="font-size:22px">🔥 한자 마법 배틀</h2>
          <button type="button" class="btn btn-red btn-small" data-action="nav" data-view="battle">배틀 열기 →</button>
        </div>
        <div class="records-summary" style="margin-top:12px">
          <div class="rstat"><b>${curTitle.icon} ${escapeHtml(curTitle.name)}</b><span>현재 칭호</span></div>
          <div class="rstat"><b>${clearedStages} / ${BATTLE.STAGES.length}</b><span>클리어 스테이지</span></div>
          <div class="rstat"><b>${conqueredCount()} / 400</b><span>정복한 한자</span></div>
          <div class="rstat"><b>${bs.speedBest || 0}점</b><span>스피드 최고 점수</span></div>
        </div>
        <div class="stage-stamp-row">${stampChips}</div>
        ${badgeCollectionHtml({ compact: true })}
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
    if (nextView !== 'battle') leaveBattle();
    else if (view !== 'battle') leaveBattle();
    view = nextView;
    flashOpenFor = null;
    lengthQuiz = null;
    closeSheetSilent();
    if (view !== 'mock') {
      exam = null; // 다른 화면으로 가면 진행 중이거나 끝난 모의고사 화면은 닫아요.
    }
    if (view === 'cards') cardFilter.idx = 0;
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
    if (!document.getElementById('strokePanel')) stopStrokePlay();
    if (view === 'dex') refreshDexList();
    if (document.getElementById('writeCanvas')) initWriteCanvas();
    if (document.getElementById('wordWriteCanvas')) initWordWriteCanvas();
    if (view === 'battle' && battle && battle.mode === 'speed' && !battle.result) {
      updateSpeedClockUI(Math.max(0, battle.endsAt - Date.now()));
    }
    updateTimerUI();
    updateNav();
  }

  function updateNav() {
    let navView = view;
    if (view === 'mission' || view === 'cards' || view === 'length' || view === 'battle') navView = 'home';
    document.querySelectorAll('.tab-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-view') === navView);
      if (b.getAttribute('data-view') === navView) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
  }

  function render() {
    const main = document.getElementById('main');
    const focusMode = view === 'mission' || (view === 'mock' && exam && !exam.result) || (view === 'length' && lengthQuiz && !lengthQuiz.done) || (view === 'battle' && !!battle);
    document.body.classList.toggle('in-focus', focusMode);
    if (view === 'home') main.innerHTML = renderHome();
    else if (view === 'mission') main.innerHTML = renderMission();
    else if (view === 'dex') main.innerHTML = renderDex();
    else if (view === 'mock') main.innerHTML = renderMock();
    else if (view === 'write') main.innerHTML = renderWrite();
    else if (view === 'records') main.innerHTML = renderRecords();
    else if (view === 'cards') main.innerHTML = renderCards();
    else if (view === 'length') main.innerHTML = renderLength();
    else if (view === 'battle') main.innerHTML = renderBattle();
    else main.innerHTML = renderHome();
    afterRender();
  }

  /* ---------- 미션 동작 ---------- */
  function missionLearnDone(kind, id, known) {
    const isKnown = known !== false;
    const d = ensureDaily(todayStr());
    if (d.learned.indexOf(id) === -1) d.learned.push(id);
    if (isKnown) {
      state.mastered[id] = true;
      delete state.unknown[id];
    } else {
      state.unknown[id] = true;
    }
    if (kind === 'review') d.missionProgress.review = Math.min(d.plan.review.length, d.missionProgress.review + 1);
    if (kind === 'new') d.missionProgress.new = Math.min(d.plan.new.length, d.missionProgress.new + 1);
    saveState();
    const freshBadges = syncBadgeDates();
    if (freshBadges.length) { updateTitleState(); saveState(); }
    flashOpenFor = null;
    render();
    window.scrollTo(0, 0);
    if (!isKnown) showToast('모른다고 골라 ‘모르는 한자 모음’에 담았어요.');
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
    let toastMsg = '';
    if (q) {
      if (correct) {
        if (graduateWrongQueue(q)) toastMsg = '🎓 오답 졸업! 맞혀서 복습 큐에서 뺐어요.';
      } else {
        upsertWrongQueueQuiz(q, todayStr());
        toastMsg = '오답을 복습 큐에 담아 뒀어요. 내일 다시 나와요.';
      }
    }
    saveState();
    render();
    if (toastMsg) showToast(toastMsg);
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

  function resetWriteAfterFinish() {
    writeState.round = 1;
    writeState.overlayGuide = false;
    writeState.lastRating = null;
    writeState.strokes = [];
    writeState.hintOpen = false;
    writeState.hintUsed = false;
    writeState.testGraded = false;
    writeState.strokeStep = 0;
    writeState.strokeAnim = null;
    stopStrokePlay();
  }

  function writingDoneAction() {
    const h = BY_ID[writeState.charId];
    if (!h) return;
    if (!writeState.strokes.length) {
      showToast('먼저 격자 안에 한자를 써 보세요.');
      return;
    }
    const round = Math.max(1, Math.min(3, writeState.round || 1));
    if (round >= 3 && writeState.testGraded) return;
    const rating = rateWriting(h);
    if (!rating) {
      showToast('먼저 격자 안에 한자를 써 보세요.');
      return;
    }
    writeState.lastRating = rating;
    state.writing.total = (state.writing.total || 0) + 1;
    if (rating.stars === 3) state.writing.stars3 = (state.writing.stars3 || 0) + 1;
    let extraMsg = '';
    if (round < 3) {
      writeState.round = round + 1;
      writeState.strokes = [];
      writeState.overlayGuide = false;
      writeState.strokeStep = 0;
      writeState.strokeAnim = null;
      writeState.lastRating = null;
      writeState.hintOpen = false;
      writeState.hintUsed = false;
      writeState.testGraded = false;
      if (round + 1 >= 3) writeState.lastRating = null;
      stopStrokePlay();
    } else {
      // 3/3 암기 테스트: 까칠한 모양 비교 결과를 먼저 보여 주고, 외운 한자 표시/다시 쓰기는 버튼으로 선택합니다.
      const today = todayStr();
      const key = 'write:' + h.id;
      if (rating.stars === 1) {
        upsertWrongQueueWrite(h, today);
        extraMsg = ' · 다시 쓸 문제로 담아 뒀어요.';
      } else if (state.wrongQueue[key]) {
        delete state.wrongQueue[key];
        extraMsg = ' · 🎓 오답 졸업!';
      }
      writeState.testGraded = true;
      writeState.overlayGuide = true;
    }
    saveState();
    const newBadges = syncBadgeDates();
    if (newBadges.length) { updateTitleState(); saveState(); }
    showToast(`${rating.starsText} ${rating.msg}${extraMsg}${newBadges.length ? ' · 🏅 새 뱃지: ' + newBadges.map(function (b) { return b.name; }).join(', ') : ''}`);
    if (round < 3) { render(); window.scrollTo(0, 0); return; }
    render();
    const banner = document.querySelector('.write-rating-banner');
    if (banner && banner.scrollIntoView) banner.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  function markWriteMastered() {
    const h = BY_ID[writeState.charId];
    if (!h) return;
    if (!writeState.testGraded) return;
    const rating = writeState.lastRating || rateWriting(h);
    if (!rating) { showToast('먼저 채점하기를 눌러 보세요.'); return; }
    const d = ensureDaily(todayStr());
    const already = d.written.indexOf(h.id) !== -1;
    state.mastered[h.id] = true;
    if (!already) d.written.push(h.id);
    if (view === 'mission' && writeState.mode === 'mission') {
      d.missionProgress.write = Math.min(d.plan.writing.length, d.missionProgress.write + 1);
      if (d.missionProgress.write >= d.plan.writing.length) d.missionDone = true;
      resetWriteAfterFinish();
      saveState();
      const mb = syncBadgeDates();
      if (mb.length) { updateTitleState(); saveState(); }
      render();
      window.scrollTo(0, 0);
      if (d.missionProgress.write >= d.plan.writing.length) showToast(`${rating.starsText} ${rating.msg} · 쓰기 3자까지 모두 완료했어요!`);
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
    const mode = writeState.mode;
    resetWriteAfterFinish();
    setWriteChar(nextId, { queue: pool, mode: mode });
    render();
    window.scrollTo(0, 0);
    showToast(`${rating.starsText} ${rating.msg}${already ? ' · 한 번 더 완성했어요!' : ' · 다음 글자로 넘어가요!'}`);
  }

  function retryWriteTest() {
    if (!writeState.testGraded) return;
    writeState.testGraded = false;
    writeState.lastRating = null;
    writeState.strokes = [];
    writeState.overlayGuide = false;
    writeState.hintOpen = false;
    writeState.hintUsed = false;
    writeState.round = 3;
    writeState.strokeStep = 0;
    writeState.strokeAnim = null;
    stopStrokePlay();
    render();
    const cv = document.getElementById('writeCanvas');
    if (cv && cv.scrollIntoView) cv.scrollIntoView({ block: 'center', behavior: 'smooth' });
    showToast('3/3 암기 테스트를 다시 시작해요.');
  }

  function stepWriting(dir) {
    let pool = (writeState.queue && writeState.queue.length) ? writeState.queue.slice() : writePool().map(function (x) { return x.id; });
    if (!pool.length) pool = WRITING.map(function (x) { return x.id; });
    let pos = pool.indexOf(writeState.charId);
    if (pos === -1) pos = 0;
    const nextId = pool[(pos + dir + pool.length) % pool.length];
    setWriteChar(nextId, { queue: pool, mode: writeState.mode, reset: true });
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

  function startWrongQueueReview() {
    const entries = wrongQueueEntries().slice().sort(function (a, b) {
      return String(a.lastWrongDate || '').localeCompare(String(b.lastWrongDate || ''));
    });
    if (!entries.length) { showToast('복습할 틀린 문제가 없어요. 🎉'); return; }
    const quizEntries = entries.filter(function (e) { return e.type === 'quiz'; });
    const qs = QZ.makeQuestionsFromQueue(quizEntries, { max: 25, rng: Math.random, includeSubjective: true });
    if (qs.length) {
      startExam(qs.length, {
        questions: qs, mode: 'mixed', fromWrong: true, fromWrongQueue: true,
        title: '오답 복습 바로 풀기'
      });
      return;
    }
    const we = entries.filter(function (e) { return e.type === 'write'; })[0];
    if (we) {
      const h = BY_ID[we.id] || BY_CHAR[we.char] || null;
      if (!h) { showToast('복습할 글자를 찾지 못했어요.'); return; }
      const pool = writePool().map(function (x) { return x.id; });
      setWriteChar(h.id, { queue: pool.length ? pool : WRITING.map(function (x) { return x.id; }), mode: 'free', reset: true });
      writeState.round = 3;
      writeState.testGraded = false;
      writeState.overlayGuide = false;
      writeState.hintOpen = false;
      writeState.hintUsed = false;
      writeState.strokes = [];
      writeState.lastRating = null;
      stopStrokePlay();
      view = 'write';
      render();
      window.scrollTo(0, 0);
      showToast(`🔁 ${h.char} 쓰기 3/3 암기 테스트로 복습해요.`);
      return;
    }
    showToast('복습할 틀린 문제가 없어요. 🎉');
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
      case 'battle-grade': {
        const bs = ensureBattleState();
        bs.grade = btn.getAttribute('data-grade') || '전체';
        saveState();
        render();
        break;
      }
      case 'battle-stage-start': {
        startBattleStage(Number(btn.getAttribute('data-stage')));
        break;
      }
      case 'battle-speed-start': {
        startBattleSpeed();
        break;
      }
      case 'battle-answer': {
        answerBattle(Number(btn.getAttribute('data-index')));
        break;
      }
      case 'battle-exit': {
        if (!battle) break;
        if (!battle.exitArmed) {
          battle.exitArmed = true;
          showToast('한 번 더 누르면 배틀을 나갑니다.');
          break;
        }
        leaveBattle();
        view = 'battle';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'battle-save-record': {
        saveBattleRecord();
        break;
      }
      case 'mission-start': {
        closeSheetSilent();
        flashOpenFor = null;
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
        const fb = syncBadgeDates();
        if (fb.length) saveState();
        if (detailId) renderDetailSheet();
        showToast(state.mastered[id] ? '외운 한자로 표시했어요.' : '다시 복습할 한자로 바꿨어요.');
        break;
      }
      case 'to-writing': {
        closeSheetSilent();
        const pool = writePool().map(function (h) { return h.id; });
        setWriteChar(id, { queue: pool.length ? pool : WRITING.map(function (h) { return h.id; }), mode: 'free', reset: true });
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
        const mode = btn.getAttribute('data-mode') || 'objective';
        const limitAttr = btn.getAttribute('data-limit');
        startExam(size, { mode: mode, limitSec: limitAttr ? Number(limitAttr) : null });
        break;
      }
      case 'exam-subj-submit': {
        if (!exam || exam.result) break;
        const i = Number(btn.getAttribute('data-index'));
        const inp = document.getElementById('examSubjInput');
        submitSubjectiveAnswer(i, inp ? inp.value : '');
        break;
      }
      case 'exam-write-reveal': {
        if (!exam || exam.result) break;
        const i = Number(btn.getAttribute('data-index'));
        if (exam.answers[i] && exam.answers[i].self) break;
        exam.wordReveal[i] = true;
        exam.exitArmed = false;
        render();
        break;
      }
      case 'exam-write-self': {
        if (!exam || exam.result) break;
        gradeWordWriteSelf(Number(btn.getAttribute('data-index')), btn.getAttribute('data-ok') === '1');
        break;
      }
      case 'exam-write-undo': {
        if (!exam || exam.result) break;
        const i = Number(btn.getAttribute('data-index'));
        const st = exam.wordStrokes[i] || (exam.wordStrokes[i] = []);
        if (!st.length) { showToast('되돌릴 획이 없어요.'); break; }
        st.pop();
        drawWordCanvas(document.getElementById('wordWriteCanvas'));
        break;
      }
      case 'exam-write-clear': {
        if (!exam || exam.result) break;
        const i = Number(btn.getAttribute('data-index'));
        const st = exam.wordStrokes[i] || (exam.wordStrokes[i] = []);
        if (!st.length) break;
        exam.wordStrokes[i] = [];
        drawWordCanvas(document.getElementById('wordWriteCanvas'));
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
          showToast(`${firstMissing + 1}번 문항에 아직 답이 없어요.`);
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
      case 'write-mastered': {
        markWriteMastered();
        break;
      }
      case 'write-retry': {
        retryWriteTest();
        break;
      }
      case 'write-hint': {
        const rnd = writeState.round || 1;
        if (rnd < 3 || writeState.testGraded) break;
        writeState.hintOpen = !writeState.hintOpen;
        if (writeState.hintOpen) writeState.hintUsed = true;
        render();
        break;
      }
      case 'write-overlay-guide': {
        writeState.overlayGuide = !writeState.overlayGuide;
        render();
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
        setWriteChar(d.plan.writing[0], { queue: d.plan.writing.slice(), mode: 'daily', reset: true });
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
        setWriteChar(id, { queue: pool.length ? pool : WRITING.map(function (h) { return h.id; }), mode: 'free', reset: true });
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'flash-flip': {
        if (!id || !BY_ID[id]) break;
        flashOpenFor = id;
        render();
        const ans = document.querySelector('.flash-answer');
        if (ans && ans.scrollIntoView) ans.scrollIntoView({ block: 'nearest' });
        break;
      }
      case 'flash-known':
      case 'flash-unknown': {
        const known = action === 'flash-known';
        const mode = btn.getAttribute('data-mode') || 'mission';
        const kind = btn.getAttribute('data-kind') || '';
        if (!id || !BY_ID[id]) break;
        if (mode === 'cards') {
          if (known) {
            delete state.unknown[id];
            state.mastered[id] = true;
            saveState();
            const fb2 = syncBadgeDates();
            if (fb2.length) saveState();
            flashOpenFor = null;
            render();
            window.scrollTo(0, 0);
            showToast('안다고 표시해서 모르는 한자 모음에서 뺐어요.');
          } else {
            flashOpenFor = null;
            cardFilter.idx += 1;
            render();
            window.scrollTo(0, 0);
            showToast('모르는 한자로 남겨 두었어요.');
          }
        } else {
          missionLearnDone(kind, id, known);
        }
        break;
      }
      case 'card-prev': {
        flashOpenFor = null;
        cardFilter.idx -= 1;
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'card-next': {
        flashOpenFor = null;
        cardFilter.idx += 1;
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'card-shuffle': {
        const list = unknownList();
        cardShuffleSeq += 1;
        cardShuffleKey = {};
        list.forEach(function (h) { cardShuffleKey[h.id] = Math.random(); });
        cardFilter.idx = 0;
        flashOpenFor = null;
        render();
        window.scrollTo(0, 0);
        showToast('모르는 한자 카드를 섞었어요.');
        break;
      }
      case 'card-level': {
        cardFilter.level = btn.getAttribute('data-level') || '전체';
        cardFilter.idx = 0;
        flashOpenFor = null;
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'length-start': {
        startLengthQuiz();
        break;
      }
      case 'length-option': {
        if (!lengthQuiz || lengthQuiz.done || lengthQuiz.answered) break;
        const pick = Number(btn.getAttribute('data-index'));
        const q = lengthQuiz.questions[lengthQuiz.idx];
        lengthQuiz.selected = pick;
        lengthQuiz.answered = true;
        if (pick === q.answer) lengthQuiz.correct += 1;
        render();
        break;
      }
      case 'length-next': {
        if (!lengthQuiz || !lengthQuiz.answered) break;
        lengthQuiz.idx += 1;
        lengthQuiz.selected = null;
        lengthQuiz.answered = false;
        if (lengthQuiz.idx >= lengthQuiz.questions.length) lengthQuiz.done = true;
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'length-restart': {
        startLengthQuiz();
        break;
      }
      case 'length-exit': {
        lengthQuiz = null;
        view = 'length';
        render();
        window.scrollTo(0, 0);
        break;
      }
      case 'stroke-prev': {
        stepStroke(-1);
        break;
      }
      case 'stroke-next': {
        stepStroke(1);
        break;
      }
      case 'stroke-play': {
        startStrokePlay();
        break;
      }
      case 'stroke-speed': {
        setStrokeSpeed(Number(btn.getAttribute('data-speed')));
        break;
      }
      case 'wrong-queue-review': {
        startWrongQueueReview();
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
    if (e.key === 'Enter' && e.target && e.target.id === 'examSubjInput' && !e.isComposing) {
      e.preventDefault();
      const idx = Number(e.target.getAttribute('data-index'));
      submitSubjectiveAnswer(idx, e.target.value);
      return;
    }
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
