/* AI·코딩 사고력 놀이터 — 앱 로직
   - localStorage('aiCodingPlay.v1')에 진도·별·스트릭·기획서·학습기록 저장
   - 학습기록 저장 시 같은 도메인의 'readingPortfolio.externalInbox.v1' 배열에도 추가 */
(function () {
  'use strict';

  var DATA = window.AI_PLAY_DATA;
  var TRACK1 = DATA.track1, TRACK2 = DATA.track2, TRACK3 = DATA.track3;
  var TPL = DATA.planTemplates, PLAN_FIELDS = DATA.planFields;

  var STORE_KEY = 'aiCodingPlay.v1';
  var INBOX_KEY = 'readingPortfolio.externalInbox.v1';
  var PORTFOLIO_URL = 'https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio';
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  var TRACK_META = {
    1: { no: '트랙 1', emoji: '🤖', title: '문제 쪼개기 & 알고리즘', short: '로봇 미로', desc: '로봇 미로를 순서·반복·조건 카드로 조립해 탈출해요!', estMin: 4, color: 't1' },
    2: { no: '트랙 2', emoji: '🧠', title: 'AI 원리 & 데이터 감각', short: '데이터 감각', desc: '데이터 표·편향·확률·프롬프트를 단계별로 추론해요.', estMin: 4, color: 't2' },
    3: { no: '트랙 3', emoji: '🐍', title: '파이썬 코드 읽기', short: '파이썬 읽기', desc: '중첩 반복·슬라이스·함수·버그 찾기 — 코드를 따라 읽어요.', estMin: 4, color: 't3' },
    4: { no: '트랙 4', emoji: '🛠️', title: '바이브코딩 기획 연습', short: '기획서 쓰기', desc: '하루 1편! 다섯 칸을 채워 AI에게 시킬 기획서를 완성해요.', estMin: 3, color: 't4' }
  };
  var RANKS = [
    { min: 0, name: '새싹 탐험가', emoji: '🌱' },
    { min: 12, name: '코드 탐정', emoji: '🔍' },
    { min: 30, name: '알고리즘 탐험대장', emoji: '🤖' },
    { min: 55, name: 'AI 마스터', emoji: '🏆' }
  ];

  function estMinOfTrack(n) { return (TRACK_META[n] && TRACK_META[n].estMin) || 4; }
  function dailyTotalMin() { return estMinOfTrack(1) + estMinOfTrack(2) + estMinOfTrack(3) + estMinOfTrack(4); }
  function todayT4Done() { return !!(state.daily && state.daily.done && state.daily.done.indexOf('t4-any') >= 0); }
  function planDoneToday() {
    var t = todayStr();
    for (var i = 0; i < state.plans.length; i++) {
      var p = state.plans[i];
      if (p && p.completed && p.completedAt) {
        try { if (dateStr(new Date(p.completedAt)) === t) return true; } catch (e) {}
      }
    }
    return false;
  }

  /* ── 유틸 ─────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function dateStr(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { return dateStr(new Date()); }
  function shiftDateStr(s, days) {
    var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + days); return dateStr(d);
  }
  function uid(prefix) { return (prefix || 'n') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7); }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m >= 60) { var h = Math.floor(m / 60); return h + ':' + pad2(m % 60) + ':' + pad2(s); }
    return pad2(m) + ':' + pad2(s);
  }
  function fmtDateKo(s) {
    var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEKDAYS[d.getDay()] + ')';
  }
  function fmtDateTime(iso) {
    var d = new Date(iso);
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function starsHtml(n, big) {
    n = clamp(n || 0, 0, 3);
    return '<span class="stars' + (big ? ' big' : '') + '" aria-label="별 ' + n + '개">' +
      (n > 0 ? '<span class="on">' + new Array(n + 1).join('★') + '</span>' : '') +
      (n < 3 ? '<span class="off">' + new Array(3 - n + 1).join('☆') + '</span>' : '') + '</span>';
  }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }
  function listOfTrack(n) { return n === 1 ? TRACK1 : n === 2 ? TRACK2 : n === 3 ? TRACK3 : []; }
  function nextInList(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i + 1] || null;
    return null;
  }
  function tplById(id) { return byId(TPL, id) || TPL[0]; }

  /* ── 상태 저장 ─────────────────────────── */
  function defaultState() {
    return {
      v: 1, progress: {}, streak: { count: 0, best: 0, lastDate: null }, bonusStars: 0,
      daily: { date: null, m1: null, m2: null, m3: null, done: [], bonus: false },
      plans: [], records: [],
      usage: { date: null, seconds: 0, unrecorded: 0 },
      today: { date: null, completed: 0, first: 0, items: [] },
      lastCompletion: null
    };
  }
  function loadState() {
    var d = defaultState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return d;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return d;
      var st = Object.assign(d, s);
      st.progress = (s.progress && typeof s.progress === 'object') ? s.progress : {};
      st.streak = Object.assign({ count: 0, best: 0, lastDate: null }, s.streak || {});
      st.daily = Object.assign({ date: null, m1: null, m2: null, m3: null, done: [], bonus: false }, s.daily || {});
      if (!Array.isArray(st.daily.done)) st.daily.done = [];
      st.plans = Array.isArray(s.plans) ? s.plans : [];
      st.records = Array.isArray(s.records) ? s.records : [];
      st.usage = Object.assign({ date: null, seconds: 0, unrecorded: 0 }, s.usage || {});
      st.today = Object.assign({ date: null, completed: 0, first: 0, items: [] }, s.today || {});
      if (!Array.isArray(st.today.items)) st.today.items = [];
      st.bonusStars = Number(s.bonusStars) || 0;
      return st;
    } catch (e) { return d; }
  }
  var state = loadState();
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간이 꽉 찼을 때 조용히 넘어감 */ } }

  /* ── 오늘·데일리 미션·스트릭 ───────────────── */
  function pickNextMission(track) {
    var list = listOfTrack(track);
    for (var i = 0; i < list.length; i++) if (!state.progress[list[i].id]) return list[i].id;
    var seed = parseInt(todayStr().replace(/-/g, ''), 10) || 1;
    return list[seed % list.length].id;
  }
  function ensureToday() {
    var t = todayStr();
    if (!state.usage || state.usage.date !== t) state.usage = { date: t, seconds: 0, unrecorded: 0 };
    if (!state.today || state.today.date !== t) state.today = { date: t, completed: 0, first: 0, items: [] };
    if (!state.daily || state.daily.date !== t) {
      state.daily = { date: t, m1: pickNextMission(1), m2: pickNextMission(2), m3: pickNextMission(3), done: [], bonus: false };
      saveState();
    } else {
      // 예전 버전에서 저장된 오늘의 미션이 지금 문제 목록에 없으면 새로 골라요 (구 기록과도 안전하게 호환)
      var fixed = false;
      if (!byId(TRACK1, state.daily.m1)) { state.daily.m1 = pickNextMission(1); fixed = true; }
      if (!byId(TRACK2, state.daily.m2)) { state.daily.m2 = pickNextMission(2); fixed = true; }
      if (!byId(TRACK3, state.daily.m3)) { state.daily.m3 = pickNextMission(3); fixed = true; }
      if (!Array.isArray(state.daily.done)) state.daily.done = [];
      if (fixed) saveState();
    }
    // 오늘 완성한 기획서가 있으면 기획서 미션(하루 1편)을 자동으로 달성 처리
    if (state.daily.done.indexOf('t4-any') < 0 && planDoneToday()) {
      state.daily.done.push('t4-any');
      saveState();
      checkDailyBonus();
    }
  }
  function totalStars() {
    var n = state.bonusStars || 0;
    Object.keys(state.progress).forEach(function (k) {
      n += (state.progress[k] && state.progress[k].stars) || 0;
    });
    return n;
  }
  function effectiveStreak() {
    if (!state.streak || !state.streak.lastDate) return 0;
    var t = todayStr();
    if (state.streak.lastDate === t || state.streak.lastDate === shiftDateStr(t, -1)) return state.streak.count || 0;
    return 0;
  }
  function trackStats(n) {
    if (n >= 1 && n <= 3) {
      var list = listOfTrack(n), done = 0, stars = 0;
      list.forEach(function (it) {
        var p = state.progress[it.id];
        if (p) { done++; stars += p.stars || 0; }
      });
      return { done: done, total: list.length, stars: stars, label: done + '/' + list.length, pct: Math.round(done / list.length * 100) };
    }
    var takenToday = todayT4Done();
    var donePlans = state.plans.filter(function (p) { return p.completed; }).length;
    var stars4 = 0;
    Object.keys(state.progress).forEach(function (k) { if (k.indexOf('plan-') === 0) stars4 += state.progress[k].stars || 0; });
    return { done: takenToday ? 1 : 0, total: 1, stars: stars4, label: takenToday ? '오늘 1편 달성' : '오늘 1편 남음', pct: takenToday ? 100 : 0, plans: donePlans };
  }
  function touchStreak() {
    var t = todayStr(), st = state.streak;
    if (st.lastDate === t) return;
    if (st.lastDate === shiftDateStr(t, -1)) st.count = (st.count || 0) + 1; else st.count = 1;
    if (st.count > (st.best || 0)) st.best = st.count;
    st.lastDate = t;
  }
  function checkDailyBonus() {
    var d = state.daily;
    if (!d || d.bonus) return false;
    var ok = d.done.indexOf(d.m1) >= 0 && d.done.indexOf(d.m2) >= 0 && d.done.indexOf(d.m3) >= 0 && d.done.indexOf('t4-any') >= 0;
    if (ok) {
      d.bonus = true; state.bonusStars = (state.bonusStars || 0) + 3;
      saveState(); updateHeaderStats();
      showToast('🎉 오늘의 미션 완료! 보너스 별 +3개!');
      return true;
    }
    return false;
  }
  function markDaily(id, kind) {
    var d = state.daily; if (!d) return;
    function add(k) { if (k && d.done.indexOf(k) < 0) d.done.push(k); }
    if (d.m1 === id) add(d.m1);
    if (d.m2 === id) add(d.m2);
    if (d.m3 === id) add(d.m3);
    if (kind === 't4') add('t4-any');
    checkDailyBonus();
  }
  function recordCompletion(id, stars, info) {
    info = info || {};
    ensureToday();
    var prev = state.progress[id];
    var best = Math.max((prev && prev.stars) || 0, stars);
    state.progress[id] = { stars: best, lastStars: stars, doneAt: new Date().toISOString() };
    state.today.completed = (state.today.completed || 0) + 1;
    if (info.first) state.today.first = (state.today.first || 0) + 1;
    state.today.items.push({ id: id, title: info.title || id, stars: stars, first: !!info.first, at: Date.now() });
    if (state.today.items.length > 60) state.today.items = state.today.items.slice(-60);
    state.lastCompletion = { id: id, title: info.title || id, stars: stars, at: Date.now() };
    touchStreak();
    markDaily(id, info.kind);
    saveState();
    updateHeaderStats();
    return best;
  }
  function todaySummary() {
    ensureToday();
    var c = state.today.completed || 0, f = state.today.first || 0;
    return {
      completed: c, first: f, acc: c > 0 ? Math.round(f / c * 100) : null,
      totalMin: (state.usage.seconds || 0) > 0 ? Math.max(1, Math.round((state.usage.seconds || 0) / 60)) : 0
    };
  }

  /* ── 타이머 ───────────────────────────── */
  var sessionSec = 0, lastTick = Date.now(), tickCount = 0, renderedDate = todayStr();
  function minutesForRecord() {
    ensureToday();
    return clamp(Math.ceil((state.usage.unrecorded || 0) / 60), 1, 600);
  }
  function updateTimerUI() {
    var el = $('#timerText');
    if (el) el.textContent = fmtClock(sessionSec);
    $$('[data-live-min]').forEach(function (n) { n.textContent = minutesForRecord(); });
  }
  function updateHeaderStats() {
    var st = $('#starText'), sk = $('#streakText');
    if (st) st.textContent = totalStars();
    if (sk) sk.textContent = effectiveStreak();
    updateTimerUI();
  }
  function tick() {
    var now = Date.now();
    var dt = now - lastTick; lastTick = now;
    if (document.visibilityState !== 'visible') return;
    var add = (dt > 4000 || dt < 0) ? 1 : Math.max(1, Math.round(dt / 1000));
    sessionSec += add;
    ensureToday();
    state.usage.seconds = (state.usage.seconds || 0) + add;
    state.usage.unrecorded = (state.usage.unrecorded || 0) + add;
    tickCount++;
    if (tickCount % 5 === 0) saveState();
    if (todayStr() !== renderedDate) { renderedDate = todayStr(); render(); }
    updateTimerUI();
  }
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { lastTick = Date.now(); saveState(); }
    else { lastTick = Date.now(); }
  });
  window.addEventListener('pagehide', saveState);
  window.addEventListener('beforeunload', saveState);

  /* ── 토스트 ───────────────────────────── */
  function showToast(msg) {
    var w = $('#toastWrap'); if (!w) return;
    var el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
    w.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2800);
  }

  /* ── 로봇 미로 시뮬레이터 ───────────────── */
  var DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // 0:오른쪽 1:아래 2:왼쪽 3:위
  function isOpenCell(level, r, c) {
    var R = level.grid.length, C = level.grid[0].length;
    return r >= 0 && r < R && c >= 0 && c < C && level.grid[r][c] !== '#';
  }
  function findStart(level) {
    for (var r = 0; r < level.grid.length; r++) {
      var k = level.grid[r].indexOf('S');
      if (k >= 0) return { r: r, c: k };
    }
    return { r: 0, c: 0 };
  }
  function countCards(list) {
    var n = 0;
    (list || []).forEach(function (node) { n += 1; if (node.body) n += countCards(node.body); });
    return n;
  }
  function simulate(level, program) {
    var st = findStart(level), r = st.r, c = st.c, d = level.dir || 0;
    var done = false, err = null, trace = [], guard = 0;
    function step() { guard++; if (guard > 4000) { err = 'too_long'; return false; } return true; }
    function run(list) {
      for (var i = 0; i < list.length; i++) {
        if (done || err) return;
        var node = list[i];
        if (!step()) return;
        var nr, nc, ok;
        if (node.t === 'fwd') {
          nr = r + DIRS[d][0]; nc = c + DIRS[d][1];
          if (!isOpenCell(level, nr, nc)) { trace.push({ type: 'bump', r: r, c: c, d: d }); err = 'bump'; return; }
          r = nr; c = nc; trace.push({ type: 'move', r: r, c: c, d: d });
          if (level.grid[r][c] === 'G') { done = true; return; }
        } else if (node.t === 'right') {
          d = (d + 1) % 4; trace.push({ type: 'turn', r: r, c: c, d: d });
        } else if (node.t === 'left') {
          d = (d + 3) % 4; trace.push({ type: 'turn', r: r, c: c, d: d });
        } else if (node.t === 'loop') {
          for (var k = 0; k < node.n; k++) {
            run(node.body || []);
            if (done || err) return;
            if (!step()) return;
          }
        } else if (node.t === 'if') {
          ok = false;
          if (node.c === 'blocked') { nr = r + DIRS[d][0]; nc = c + DIRS[d][1]; ok = !isOpenCell(level, nr, nc); }
          else if (node.c === 'open') { nr = r + DIRS[d][0]; nc = c + DIRS[d][1]; ok = isOpenCell(level, nr, nc); }
          else if (node.c === 'right_open') { nr = r + DIRS[(d + 1) % 4][0]; nc = c + DIRS[(d + 1) % 4][1]; ok = isOpenCell(level, nr, nc); }
          else if (node.c === 'left_open') { nr = r + DIRS[(d + 3) % 4][0]; nc = c + DIRS[(d + 3) % 4][1]; ok = isOpenCell(level, nr, nc); }
          if (ok) run(node.body || []);
        }
      }
    }
    run(program || []);
    return { done: done, err: err, trace: trace, start: { r: st.r, c: st.c, d: level.dir || 0 } };
  }
  function distanceToGoal(level, r, c) {
    var R = level.grid.length, C = level.grid[0].length;
    var seen = {}, q = [[r, c, 0]]; seen[r + ',' + c] = 1;
    while (q.length) {
      var cur = q.shift(), rr = cur[0], cc = cur[1], dd = cur[2];
      if (level.grid[rr][cc] === 'G') return dd;
      for (var k = 0; k < 4; k++) {
        var nr = rr + DIRS[k][0], nc = cc + DIRS[k][1], key = nr + ',' + nc;
        if (isOpenCell(level, nr, nc) && !seen[key]) { seen[key] = 1; q.push([nr, nc, dd + 1]); }
      }
    }
    return null;
  }

  /* ── 로봇 미로 플레이 상태 ───────────────── */
  /* 방향 상수 d: 0=오른쪽(동) 1=아래(남) 2=왼쪽(서) 3=위(북) — DIRS 순서와 같다.
     로봇 그림은 "위(북)"를 보고 있는 모습이 기본(0deg)이다.
     → 화면 회전각 = [90, 180, 270, 0][d]  (동=90°, 남=180°, 서=270°, 북=0°)
     회전은 누적 각도(robotAngle)에 ±90/180만 더한다.
     그래서 270° → 0°처럼 보이는 경우에도 실제로는 270° → 360°로 +90°(시계)만 돈다. */
  var DIR_BASE_DEG = [90, 180, 270, 0];
  function dirBaseDeg(d) { return DIR_BASE_DEG[(((d || 0) % 4) + 4) % 4]; }
  function turnDeltaDeg(fromD, toD) {
    var step = (((toD - fromD) % 4) + 4) % 4;
    if (step === 1) return 90;   // 오른쪽 돌기 = 시계방향 +90°
    if (step === 2) return 180;
    if (step === 3) return -90;  // 왼쪽 돌기 = 반시계방향 -90°
    return 0;
  }
  function turnIcoSvg(dir) {
    // dir === 'right' → 시계방향(오른쪽 돌기), 'left' → 반시계방향(왼쪽 돌기)
    // 글꼴마다 ↻/↺ 모양이 뒤집혀 보이는 문제를 없애려고 직접 그린다.
    return '<svg class="ico-turn' + (dir === 'left' ? ' is-left' : '') + '" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
      '<path d="M12 19.5a7.5 7.5 0 1 1 7.5-7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M19.5 16.2l-3.6-5.4h7.2z" fill="currentColor"/></svg>';
  }
  var ICO_FWD = '<svg class="ico-fwd" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' +
    '<path d="M4 12h12" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/>' +
    '<path d="M12.5 5.4L20 12l-7.5 6.6z" fill="currentColor"/></svg>';
  var ICO_LOOP = '<span class="ico-loop" aria-hidden="true">🔁</span>';

  var maze = null, mazeTimer = null;
  function startMazeState(levelId) {
    var level = byId(TRACK1, levelId); if (!level) return null;
    stopMazeTimer();
    var d0 = level.dir || 0, st = findStart(level);
    maze = { level: level, program: [], openId: null, running: false, fails: 0, solutionUsed: false, hintShown: false,
      finished: null, resultMsg: null, resultType: 'info', nodeSeq: 0,
      robotDir: d0, robotAngle: dirBaseDeg(d0), robotPos: { r: st.r, c: st.c } };
    return maze;
  }
  function stopMazeTimer() { if (mazeTimer) { clearInterval(mazeTimer); mazeTimer = null; } }
  function parsePath(s) { return (!s) ? [] : String(s).split('.').map(Number); }
  function objAtPath(fullPath) {
    if (!maze || !fullPath || !fullPath.length) return null;
    var list = maze.program, node = null;
    for (var i = 0; i < fullPath.length; i++) {
      if (!list || !list[fullPath[i]]) return null;
      node = list[fullPath[i]];
      if (i < fullPath.length - 1) list = node.body;
    }
    return node;
  }
  function isBlock(node) { return !!node && (node.t === 'loop' || node.t === 'if'); }
  /* 카드는 인덱스 경로 대신 __id로 "지금 넣을 곳(openId)"을 기억한다.
     카드를 지우거나 옮겨도 인덱스가 밀려 엉뚱한 블록이 선택되거나 잠기지 않는다. */
  function findPathById(id, list, prefix) {
    list = list || (maze ? maze.program : []);
    prefix = prefix || [];
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.__id === id) return prefix.concat(i);
      if (n.body && n.body.length) {
        var p = findPathById(id, n.body, prefix.concat(i));
        if (p) return p;
      }
    }
    return null;
  }
  function openPath() {
    if (!maze || maze.openId == null) return [];
    var p = findPathById(maze.openId);
    if (!p) { maze.openId = null; return []; }
    return p;
  }
  function listAtPath(fullPath) {
    if (!maze) return null;
    var list = maze.program;
    for (var i = 0; i < (fullPath || []).length; i++) {
      var n = list[fullPath[i]];
      if (!n || !n.body) return null;
      list = n.body;
    }
    return list;
  }
  function contextList() { return listAtPath(openPath()) || maze.program; }
  function ensureOpenValid() {
    if (!maze || maze.openId == null) return;
    var p = findPathById(maze.openId);
    var node = p ? objAtPath(p) : null;
    if (!node || !isBlock(node) || p.length > 2) maze.openId = null;
  }
  /* 블록 겹 수 제한: 맨 바깥(목록 깊이 0)에 놓인 블록이 1겹, 그 안이 2겹 — 두 겹까지. */
  function blockDepth(node) {
    if (!isBlock(node)) return 0;
    var m = 0;
    (node.body || []).forEach(function (ch) { m = Math.max(m, blockDepth(ch)); });
    return 1 + m;
  }
  function canPlaceBlockAt(listDepth) { return listDepth + 1 <= 2; }
  function canMoveNodeTo(node, destListDepth) {
    if (!isBlock(node)) return true;
    return destListDepth + blockDepth(node) <= 2;
  }
  function newNode(kind) {
    maze.nodeSeq++;
    var id = maze.nodeSeq;
    if (kind === 'fwd') return { __id: id, t: 'fwd' };
    if (kind === 'right') return { __id: id, t: 'right' };
    if (kind === 'left') return { __id: id, t: 'left' };
    if (kind === 'loop') return { __id: id, t: 'loop', n: 2, body: [] };
    if (kind === 'if_blocked') return { __id: id, t: 'if', c: 'blocked', body: [] };
    if (kind === 'if_open') return { __id: id, t: 'if', c: 'open', body: [] };
    if (kind === 'if_right_open') return { __id: id, t: 'if', c: 'right_open', body: [] };
    if (kind === 'if_left_open') return { __id: id, t: 'if', c: 'left_open', body: [] };
    return null;
  }
  function addNodeKind(kind) {
    if (!maze || maze.running || maze.finished) return;
    if (countCards(maze.program) >= 40) { showToast('카드가 너무 많아요! (40장까지)'); return; }
    var op = openPath();
    var wantBlock = (kind === 'loop' || kind === 'if_blocked' || kind === 'if_open' || kind === 'if_right_open' || kind === 'if_left_open');
    if (wantBlock && !canPlaceBlockAt(op.length)) { showToast('반복·조건 카드는 두 겹까지 넣을 수 있어요!'); return; }
    var node = newNode(kind); if (!node) return;
    var list = contextList();
    list.push(node);
    if (isBlock(node)) maze.openId = node.__id; // 새 블록을 바로 열어 다음 카드를 그 안에 넣게 한다
    ensureOpenValid();
    maze.resultMsg = null;
    updateMazeEditor(true);
  }
  function selectBlock(pathStr) {
    if (!maze || maze.running || maze.finished) return;
    var p = parsePath(pathStr);
    if (!p.length) { maze.openId = null; updateMazeEditor(); return; }
    var nd = objAtPath(p);
    if (!isBlock(nd) || p.length > 2) return;
    maze.openId = (maze.openId === nd.__id) ? null : nd.__id; // 다시 누르면 밖으로 나온다
    updateMazeEditor();
  }
  function exitBlock() { // ✔ 다 넣었어요 — 한 단계 바깥으로
    if (!maze || maze.running || maze.finished) return;
    var p = openPath();
    if (!p.length) return;
    if (p.length === 1) maze.openId = null;
    else { var parent = objAtPath(p.slice(0, -1)); maze.openId = parent ? parent.__id : null; }
    updateMazeEditor();
  }
  function removeNode(pathStr) {
    if (!maze || maze.running || maze.finished) return;
    var fp = parsePath(pathStr); if (!fp.length) return;
    var parent = listAtPath(fp.slice(0, -1)); if (!parent) return;
    var idx = fp[fp.length - 1]; if (idx < 0 || idx >= parent.length) return;
    var node = parent[idx];
    var lifted = (node.body && node.body.length) ? node.body.slice() : [];
    // 반복·조건을 지우면 안에 있던 카드는 사라지지 않고 그 자리에 밖으로 꺼내진다
    Array.prototype.splice.apply(parent, [idx, 1].concat(lifted));
    if (maze.openId === node.__id) maze.openId = null;
    ensureOpenValid();
    if (lifted.length) showToast((node.t === 'loop' ? '반복' : '조건') + '을 지우고 안에 있던 카드 ' + lifted.length + '장을 밖으로 꺼냈어요.');
    maze.resultMsg = null;
    updateMazeEditor();
  }
  /* 순서 바꾸기(▲/▼): 같은 목록 안에서 이웃과 자리만 맞바꾼다 */
  function moveNodeStep(pathStr, dir) {
    if (!maze || maze.running || maze.finished) return;
    var fp = parsePath(pathStr); if (!fp.length) return;
    var parent = listAtPath(fp.slice(0, -1)); if (!parent) return;
    var idx = fp[fp.length - 1], j = idx + dir;
    if (j < 0 || j >= parent.length) return;
    var tmp = parent[idx]; parent[idx] = parent[j]; parent[j] = tmp;
    ensureOpenValid();
    maze.resultMsg = null;
    updateMazeEditor();
  }
  /* ⬆ 밖으로: 블록 안 카드를 블록 바로 뒤(바깥)로 꺼낸다 */
  function moveNodeOut(pathStr) {
    if (!maze || maze.running || maze.finished) return;
    var fp = parsePath(pathStr); if (fp.length < 2) return;
    var blockParent = listAtPath(fp.slice(0, -2)); if (!blockParent) return;
    var blockIdx = fp[fp.length - 2], innerIdx = fp[fp.length - 1];
    var block = blockParent[blockIdx];
    if (!block || !block.body || innerIdx < 0 || innerIdx >= block.body.length) return;
    var node = block.body.splice(innerIdx, 1)[0];
    blockParent.splice(blockIdx + 1, 0, node);
    ensureOpenValid();
    maze.resultMsg = null;
    updateMazeEditor();
    showToast('카드를 밖으로 꺼냈어요.');
  }
  /* 바로 앞/뒤에 있는 반복·조건 블록 → 어느 쪽이든 받을 수 있는지 */
  function siblingBlockTarget(list, idx) {
    var prev = idx > 0 ? list[idx - 1] : null;
    if (isBlock(prev)) return { block: prev, where: 'end' };
    var next = idx + 1 < list.length ? list[idx + 1] : null;
    if (isBlock(next)) return { block: next, where: 'start' };
    return null;
  }
  /* ⬇ 반복 안으로: 바깥 카드를 바로 앞/뒤 블록 안으로 옮긴다 */
  function moveNodeInto(pathStr) {
    if (!maze || maze.running || maze.finished) return;
    var fp = parsePath(pathStr); if (!fp.length) return;
    var parent = listAtPath(fp.slice(0, -1)); if (!parent) return;
    var idx = fp[fp.length - 1];
    var node = parent[idx]; if (!node) return;
    var tgt = siblingBlockTarget(parent, idx);
    if (!tgt) { showToast('바로 옆에 반복·조건 카드가 있어야 안으로 넣을 수 있어요.'); return; }
    if (!canMoveNodeTo(node, fp.length)) { showToast('반복·조건 카드는 두 겹까지 넣을 수 있어요!'); return; }
    parent.splice(idx, 1);
    if (tgt.where === 'end') tgt.block.body.push(node);
    else tgt.block.body.unshift(node);
    ensureOpenValid();
    maze.resultMsg = null;
    updateMazeEditor();
    showToast((tgt.block.t === 'loop' ? '반복' : '조건') + ' 안으로 넣었어요.');
  }
  function cloneSol(list) {
    return list.map(function (n) {
      maze.nodeSeq++;
      var o = { __id: maze.nodeSeq, t: n.t };
      if (n.t === 'loop') { o.n = n.n; o.body = cloneSol(n.body); }
      else if (n.t === 'if') { o.c = n.c; o.body = cloneSol(n.body); }
      return o;
    });
  }
  var NODE_LABELS = {
    fwd: { ico: ICO_FWD, text: '앞으로' }, right: { ico: turnIcoSvg('right'), text: '오른쪽 돌기' }, left: { ico: turnIcoSvg('left'), text: '왼쪽 돌기' }
  };
  var COND_LABELS = {
    blocked: { ico: '🚧', text: '만약 앞이 막혔으면', short: '앞이 막히면' },
    open: { ico: '🛣️', text: '만약 앞이 열렸으면', short: '앞이 열리면' },
    right_open: { ico: '➡️', text: '만약 오른쪽이 열렸으면', short: '오른쪽이 열리면' },
    left_open: { ico: '⬅️', text: '만약 왼쪽이 열렸으면', short: '왼쪽이 열리면' }
  };
  function pathEq(a, b) { return a.length === b.length && a.every(function (v, i) { return b[i] === v; }); }
  function pathPrefix(prefix, full) {
    if (prefix.length > full.length) return false;
    for (var i = 0; i < prefix.length; i++) if (prefix[i] !== full[i]) return false;
    return true;
  }
  function opBtn(action, pathStr, label, cls, aria, disabled) {
    return '<button type="button" class="n-btn ' + cls + '" data-action="' + action + '" data-path="' + pathStr + '"' +
      (disabled ? ' disabled' : '') + ' aria-label="' + esc(aria || label) + '" title="' + esc(aria || label) + '">' + label + '</button>';
  }
  function nodeOpsHtml(node, fullPath, siblings) {
    var idx = fullPath[fullPath.length - 1];
    var fpStr = fullPath.join('.');
    var inside = fullPath.length >= 2;
    var html = '';
    if (inside) {
      html += opBtn('maze-lift', fpStr, '↑ 밖으로', 'n-out', '밖으로 꺼내기');
    } else {
      var tgt = siblingBlockTarget(siblings, idx);
      if (tgt && canMoveNodeTo(node, fullPath.length)) {
        var isLoop = tgt.block.t === 'loop';
        html += opBtn('maze-into', fpStr, isLoop ? '↓ 반복 안으로' : '↓ 조건 안으로', 'n-into', isLoop ? '반복 안으로 넣기' : '조건 안으로 넣기');
      }
    }
    html += opBtn('maze-up', fpStr, '▲', 'n-move', '위로 옮기기', idx === 0);
    html += opBtn('maze-down', fpStr, '▼', 'n-move', '아래로 옮기기', idx === siblings.length - 1);
    html += '<button type="button" class="n-btn n-del" data-action="maze-del" data-path="' + fpStr + '" aria-label="카드 지우기" title="카드 지우기">✕</button>';
    return '<span class="n-ops">' + html + '</span>';
  }
  function nodeHtml(node, fullPath, activePath, siblings) {
    var fpStr = fullPath.join('.');
    if (node.t === 'fwd' || node.t === 'right' || node.t === 'left') {
      var lb = NODE_LABELS[node.t];
      return '<div class="node-simple node-' + node.t + '"><span class="n-ico">' + lb.ico + '</span><span class="n-name">' + lb.text + '</span>' +
        nodeOpsHtml(node, fullPath, siblings) + '</div>';
    }
    var isSelected = pathEq(activePath, fullPath) || (pathPrefix(fullPath, activePath) && activePath.length > fullPath.length);
    var bodyActive = pathPrefix(fullPath, activePath) && activePath.length > fullPath.length;
    var head, bodyCls = 'node-body' + (bodyActive ? ' is-active' : '');
    if (node.t === 'loop') {
      head = '<button type="button" class="node-tap" data-action="maze-select" data-path="' + fpStr + '" aria-label="반복 카드 안에 카드 넣기"><span>' + ICO_LOOP + '</span><span class="node-title">반복</span></button>' +
        '<span class="stepper"><button type="button" class="step-btn" data-action="loop-dec" data-path="' + fpStr + '" aria-label="반복 횟수 줄이기">−</button>' +
        '<span class="step-num">' + node.n + '번</span>' +
        '<button type="button" class="step-btn" data-action="loop-inc" data-path="' + fpStr + '" aria-label="반복 횟수 늘리기">+</button></span>';
    } else {
      var cl = COND_LABELS[node.c] || COND_LABELS.blocked;
      head = '<button type="button" class="node-tap" data-action="maze-select" data-path="' + fpStr + '" aria-label="조건 카드 안에 카드 넣기"><span>' + cl.ico + '</span><span class="node-title">' + cl.text + '</span></button>';
    }
    var body = (node.body || []).map(function (child, i) { return nodeHtml(child, fullPath.concat(i), activePath, node.body); }).join('');
    if (!body) body = '<div class="node-body-empty">' + (bodyActive ? '👇 아래 카드 버튼을 눌러 이 안에 넣어요' : '비어 있어요 — 반복 제목을 눌러 안에 카드를 넣어 보세요') + '</div>';
    return '<div class="node-block' + (node.t === 'if' ? ' if-block' : '') + (isSelected ? ' is-selected' : '') + '">' +
      '<div class="node-head">' + head + nodeOpsHtml(node, fullPath, siblings) + '</div>' +
      '<div class="' + bodyCls + '">' + body + '</div></div>';
  }
  function renderProgramHtml() {
    if (!maze) return '';
    var op = openPath();
    var inside = op.length > 0;
    var bar = '<div class="ins-bar' + (inside ? ' is-inside' : '') + '"><span class="ins-where">' +
      '<button type="button" class="crumb' + (!inside ? ' is-on' : '') + '" data-action="maze-select" data-path="">바깥</button>';
    for (var i = 0; i < op.length; i++) {
      var nd = objAtPath(op.slice(0, i + 1));
      if (!nd) break;
      var name = nd.t === 'loop' ? ('반복 ' + nd.n + '번') : (COND_LABELS[nd.c] || COND_LABELS.blocked).short;
      bar += '<span class="crumb-sep">›</span><button type="button" class="crumb' + (i === op.length - 1 ? ' is-on' : '') + '" data-action="maze-select" data-path="' + op.slice(0, i + 1).join('.') + '">' + esc(name) + '</button>';
    }
    bar += '</span>';
    if (inside) bar += '<button type="button" class="btn btn-primary btn-xs ins-done" data-action="maze-out">✔ 다 넣었어요</button>';
    else bar += '<span class="ins-hint">새 카드는 바깥 맨 아래에 들어가요</span>';
    bar += '</div>';
    var nodes = maze.program.map(function (n, i) { return nodeHtml(n, [i], op, maze.program); }).join('');
    if (!nodes) nodes = '<div class="prog-empty">👇 아래 카드 버튼을 눌러 로봇에게 시킬 일을 만들어 보세요.</div>';
    return bar + '<div class="prog-list' + (inside ? ' is-active' : '') + '" id="progList">' + nodes + '</div>';
  }
  function curBlockLabel() {
    var op = openPath();
    if (!op.length) return '';
    var nd = objAtPath(op);
    if (!nd) return '';
    return nd.t === 'loop' ? ('🔁 반복 ' + nd.n + '번') : (COND_LABELS[nd.c] || COND_LABELS.blocked).text;
  }
  function paletteButtonHtml(kind, dis) {
    var map = {
      fwd: ['act-fwd', ICO_FWD, '앞으로'], right: ['act-right', turnIcoSvg('right'), '오른쪽 돌기'], left: ['act-left', turnIcoSvg('left'), '왼쪽 돌기'],
      loop: ['act-loop', ICO_LOOP, '반복'],
      if_blocked: ['act-if', '🚧', '만약 앞이 막혔으면'], if_open: ['act-if', '🛣️', '만약 앞이 열렸으면'],
      if_right_open: ['act-if', '➡️', '만약 오른쪽이 열렸으면'], if_left_open: ['act-if', '⬅️', '만약 왼쪽이 열렸으면']
    };
    var m = map[kind]; if (!m) return '';
    return '<button type="button" class="pal-btn ' + m[0] + '" data-add="' + kind + '"' + (dis ? ' disabled' : '') + '>' +
      '<span class="p-ico">' + m[1] + '</span><span>' + m[2] + '</span></button>';
  }
  function renderPaletteHtml() {
    if (!maze) return '';
    if (maze.finished) return '';
    var allow = maze.level.allow || [];
    return '<div class="palette">' + allow.map(function (k) { return paletteButtonHtml(k, maze.running); }).join('') + '</div>';
  }
  function renderMazeHintHtml() {
    if (!maze || !maze.hintShown) return '';
    return '<div class="hint-box"><b>💡 힌트</b> ' + esc(maze.level.hint) + '</div>';
  }
  function renderMazeMsgHtml() {
    if (!maze) return '';
    if (maze.running) return '<div class="maze-msg">🤖 로봇이 카드를 따라 움직이는 중…</div>';
    if (maze.finished) return '<div class="maze-msg ok">🎉 목표에 도착했어요!</div>';
    if (maze.resultMsg) {
      var showSol = maze.fails >= 2 && !maze.solutionUsed;
      return '<div class="maze-msg ' + (maze.resultType === 'err' ? 'err' : '') + '">' +
        '<span class="mm-text">' + esc(maze.resultMsg) + '</span>' +
        '<span class="mm-acts">' +
        (showSol ? '<button type="button" class="btn btn-xs btn-ghost" data-action="maze-solution">💡 예시 카드</button>' : '') +
        '<button type="button" class="btn btn-xs btn-soft" data-action="maze-again">↺ 다시 놓기</button></span></div>';
    }
    return '<div class="maze-msg">카드를 조립하고 <b>▶ 실행!</b>을 눌러 봐요.</div>';
  }
  function mazeNextLevel() { return nextInList(TRACK1, maze.level.id); }
  function renderMazeResultHtml() {
    if (!maze) return '';
    if (maze.finished) {
      var f = maze.finished, nx = mazeNextLevel();
      var parNote = f.cards <= f.par ? '목표 카드 수 이하로 해결했어요!' : ('목표 ' + f.par + '장인데 ' + f.cards + '장이에요. 카드를 더 줄이면 별이 늘어나요!');
      if (maze.solutionUsed) parNote += ' (예시 카드를 사용해서 별은 최대 2개예요)';
      return '<div class="result-panel win">' +
        '<span class="result-stars">' + starsHtml(f.stars, true) + '</span>' +
        '<h3>🎉 미로 탈출 성공!</h3>' +
        '<p>' + esc(parNote) + '</p>' +
        '<div class="result-meta"><span class="meta-pill">⏱ 이번 학습 <b data-live-min>' + minutesForRecord() + '</b>분</span><span class="meta-pill">⭐ 최고 ' + f.best + '별</span><span class="meta-pill">🧩 카드 ' + f.cards + '장</span></div>' +
        '<div class="result-actions">' +
        (nx ? '<a class="btn btn-primary" href="#/play/' + nx.id + '">다음 문제 →</a>' : '<a class="btn btn-primary" href="#/track/1">트랙 1 목록</a>') +
        '<button type="button" class="btn btn-ghost" data-action="maze-reset">↺ 다시 하기</button>' +
        '<button type="button" class="btn btn-teal" data-action="open-record">📝 학습기록하기</button>' +
        '</div></div>';
    }
    return '';
  }
  function renderMazeGridHtml() {
    var level = maze.level, R = level.grid.length, C = level.grid[0].length;
    var cells = '';
    for (var r = 0; r < R; r++) {
      for (var c = 0; c < C; c++) {
        var ch = level.grid[r][c];
        var cls = ch === '#' ? 'wall' : (ch === 'G' ? 'goal floor' : (ch === 'S' ? 'start floor' : 'floor'));
        // 칸마다 정확한 행·열을 지정한다 — 로봇도 같은 격자 칸을 차지하므로 자동 배치로 두면 한 칸씩 밀린다
        cells += '<div class="cell ' + cls + '" data-r="' + r + '" data-c="' + c + '" style="grid-row:' + (r + 1) + ';grid-column:' + (c + 1) + '">' + (ch === 'G' ? '🏁' : '') + '</div>';
      }
    }
    var st = findStart(level), d = level.dir || 0, deg = dirBaseDeg(d);
    maze.robotDir = d; maze.robotAngle = deg; maze.robotPos = { r: st.r, c: st.c };
    return '<div class="maze-grid" id="mazeGrid" style="--cols:' + C + ';--rows:' + R + '" role="img" aria-label="로봇 미로 ' + level.no + '번 (' + R + '행 ' + C + '열)">' + cells +
      '<div class="robot d' + d + '" id="robotEl" data-dir="' + d + '" data-angle="' + deg + '" style="grid-row:' + (st.r + 1) + ';grid-column:' + (st.c + 1) + '">' +
      '<div class="bot-body" style="transform:rotate(' + deg + 'deg)">' +
      '<span class="bot-arrow" aria-hidden="true"></span>' +
      '<span class="bot-eye e1" aria-hidden="true"></span><span class="bot-eye e2" aria-hidden="true"></span>' +
      '<span class="bot-mouth" aria-hidden="true"></span>' +
      '</div></div></div>';
  }
  function updateMazeEditor(scrollEnd) {
    if (!maze) return;
    ensureOpenValid();
    var pw = $('#progWrap');
    var pl0 = $('#progList'), st0 = pl0 ? pl0.scrollTop : 0;
    if (pw) pw.innerHTML = renderProgramHtml();
    var pl1 = $('#progList');
    if (pl1) pl1.scrollTop = scrollEnd ? pl1.scrollHeight : st0;
    var pc = $('#progCount'); if (pc) pc.textContent = '카드 ' + countCards(maze.program) + '장 · 목표 ' + maze.level.par + '장';
    var pal = $('#paletteWrap'); if (pal) pal.innerHTML = renderPaletteHtml();
    var mw = $('#mazeMsgWrap'); if (mw) mw.innerHTML = renderMazeMsgHtml();
    var hw = $('#mazeHintWrap'); if (hw) hw.innerHTML = renderMazeHintHtml();
    var res = $('#mazeResult'); if (res) res.innerHTML = renderMazeResultHtml();
    var rb = $('#runBtn'); if (rb) rb.disabled = maze.running || !!maze.finished;
    var shell = $('.play-shell');
    if (shell) shell.classList.toggle('has-result', !!(maze.finished || maze.resultMsg));
  }
  /* 로봇을 (r,c) 칸으로, d 방향으로 옮긴다.
     회전은 누적 각도에 최단 회전(±90·180)만 더하므로 반대 방향으로 270° 도는 일이 없다. */
  function updateRobotPosition(r, c, d) {
    if (!maze) return;
    var robot = $('#robotEl'); if (!robot) return;
    d = (((d || 0) % 4) + 4) % 4;
    robot.style.gridRow = String(r + 1); robot.style.gridColumn = String(c + 1);
    robot.className = 'robot d' + d;
    robot.setAttribute('data-dir', String(d));
    maze.robotAngle += turnDeltaDeg(maze.robotDir, d);
    maze.robotDir = d;
    maze.robotPos = { r: r, c: c };
    robot.setAttribute('data-angle', String(maze.robotAngle));
    var body = robot.querySelector('.bot-body');
    if (body) body.style.transform = 'rotate(' + maze.robotAngle + 'deg)';
  }
  function robotHome() {
    if (!maze) return;
    var st = findStart(maze.level);
    updateRobotPosition(st.r, st.c, maze.level.dir || 0);
    var grid = $('#mazeGrid'); if (grid) $$('.cell.trail', grid).forEach(function (c) { c.classList.remove('trail'); });
  }
  function runMaze() {
    if (!maze || maze.running || maze.finished) return;
    if (countCards(maze.program) === 0) { showToast('카드를 먼저 넣어 주세요!'); return; }
    var sim = simulate(maze.level, maze.program);
    maze.running = true; maze.resultMsg = null;
    // 이전 실행이 멈춘 자리에서 시작하지 않도록, 실행 전에 로봇을 시작 칸·처음 방향으로 되돌린다
    robotHome();
    updateMazeEditor();
    var grid = $('#mazeGrid');
    if (grid) $$('.cell.trail', grid).forEach(function (c) { c.classList.remove('trail'); });
    var trace = sim.trace, idx = 0;
    if (!trace.length) { finishMazeRun(sim); return; }
    stopMazeTimer();
    mazeTimer = setInterval(function () {
      if (idx >= trace.length) { stopMazeTimer(); finishMazeRun(sim); return; }
      var t = trace[idx]; idx++;
      updateRobotPosition(t.r, t.c, t.d);
      if (t.type === 'move') {
        var cell = grid ? grid.querySelector('.cell[data-r="' + t.r + '"][data-c="' + t.c + '"]') : null;
        if (cell) cell.classList.add('trail');
      } else if (t.type === 'bump') {
        var rb = $('#robotEl'); if (rb) rb.classList.add('shake');
      }
      if (t.type === 'bump') { stopMazeTimer(); finishMazeRun(sim); }
    }, 240);
  }
  function finishMazeRun(sim) {
    maze.running = false;
    if (sim.done) {
      var cards = countCards(maze.program), par = maze.level.par;
      var stars = cards <= par ? 3 : (cards <= par + 2 ? 2 : 1);
      if (maze.solutionUsed) stars = Math.min(stars, 2);
      var first = maze.fails === 0 && !maze.solutionUsed;
      var best = recordCompletion(maze.level.id, stars, { first: first, title: '로봇 미로 ' + maze.level.no + '번 · ' + maze.level.title, kind: 't1' });
      maze.finished = { stars: stars, cards: cards, par: par, best: best };
      maze.resultMsg = null; maze.resultType = 'ok';
      var last = sim.trace.length ? sim.trace[sim.trace.length - 1] : null;
      if (last) updateRobotPosition(last.r, last.c, last.d);
      updateMazeEditor();
    } else {
      maze.fails++;
      var msg;
      if (sim.err === 'bump') {
        msg = '💥 벽에 부딪혔어요! ' + sim.trace.length + '번째 동작에서 멈췄어요.';
        maze.resultType = 'err';
      } else if (sim.err === 'too_long') {
        msg = '🌀 동작이 너무 많아요! 반복 횟수나 카드 수를 줄여 봐요.';
        maze.resultType = 'err';
      } else {
        var lastT = sim.trace.length ? sim.trace[sim.trace.length - 1] : null;
        var dist = lastT ? distanceToGoal(maze.level, lastT.r, lastT.c) : null;
        msg = '🤔 아직 목표에 도착하지 못했어요.' + (dist != null ? ' 목표까지 최소 ' + dist + '칸 남았어요.' : '');
        maze.resultType = 'info';
      }
      maze.resultMsg = msg;
      updateMazeEditor();
      if (maze.fails >= 2 && !maze.solutionUsed) showToast('💡 막혔다면 [예시 카드]를 눌러도 돼요!');
    }
  }
  /* ↺ 다시 놓기 / ↺ 처음부터 — 카드는 그대로 두고 로봇만 시작 자리·처음 방향으로 되돌린다 */
  function mazeAgain() {
    if (!maze || maze.running) return;
    stopMazeTimer();
    maze.resultMsg = null; maze.finished = null; maze.running = false;
    robotHome();
    updateMazeEditor();
  }
  /* ↺ 다시 하기(성공 화면) — 로봇도 되돌리고 카드도 비운다 */
  function resetMazeBoard() {
    if (!maze) return;
    stopMazeTimer();
    maze.program = []; maze.openId = null; maze.finished = null; maze.resultMsg = null; maze.running = false;
    robotHome();
    updateMazeEditor();
  }
  /* 🗑 비우기 — 확인 한 번 뒤 카드만 전부 비운다 */
  function clearMazeProgram() {
    if (!maze || maze.running) return;
    if (countCards(maze.program) === 0) { showToast('이미 카드가 비어 있어요.'); return; }
    if (!window.confirm('카드를 모두 비울까요?')) return;
    resetMazeBoard();
    showToast('카드를 모두 비웠어요.');
  }
  function renderMazeView() {
    var lv = maze.level;
    return '<div class="play-shell' + ((maze.finished || maze.resultMsg) ? ' has-result' : '') + '">' +
      '<div class="play-top">' +
      '<a class="back-link" href="#/track/1">← 트랙 1</a>' +
      '<span class="play-title">' + lv.no + '번 · ' + esc(lv.title) + '</span>' +
      '<span class="chip t1">' + esc(lv.concept) + '</span>' +
      '<span class="play-sub">🤖 로봇을 목표 🏁까지! 카드 ' + lv.par + '장 이하면 별 3개</span>' +
      '</div>' +
      '<div class="play-grid">' +
      '<div class="maze-col"><div class="card maze-card">' +
      '<div class="maze-wrap">' + renderMazeGridHtml() + '</div>' +
      '<div class="maze-legend"><span>🤖 로봇</span><span>주황 삼각 코 = 보는 방향</span><span>🏁 목표</span><span>🟫 벽</span></div>' +
      '<div id="mazeMsgWrap">' + renderMazeMsgHtml() + '</div>' +
      '</div></div>' +
      '<div class="prog-col"><div class="card prog-card">' +
      '<div class="prog-head"><h2>🧩 내 카드</h2><span class="prog-count" id="progCount">카드 ' + countCards(maze.program) + '장 · 목표 ' + lv.par + '장</span>' +
      '<button type="button" class="btn btn-ghost btn-xs clear-btn" data-action="maze-clear" aria-label="카드 전체 비우기">🗑 비우기</button></div>' +
      '<div id="progWrap">' + renderProgramHtml() + '</div>' +
      '<div class="run-row">' +
      '<button type="button" class="btn btn-ghost" data-action="maze-hint">💡 힌트</button>' +
      '<button type="button" class="btn btn-primary btn-run" id="runBtn" data-action="maze-run">▶ 실행!</button>' +
      '<button type="button" class="btn btn-soft" data-action="maze-again" title="로봇을 시작 자리·처음 방향으로">↺ 처음부터</button>' +
      '</div>' +
      '<div id="mazeHintWrap">' + renderMazeHintHtml() + '</div>' +
      '<div id="mazeResult">' + renderMazeResultHtml() + '</div>' +
      '</div>' +
      '<div class="palette-wrap" id="paletteWrap">' + renderPaletteHtml() + '</div>' +
      '</div>' +
      '</div></div>';
  }

  /* ── 퀴즈 (트랙 2·3) ──────────────────── */
  var quiz = null;
  function startQuizState(item, track) {
    quiz = { item: item, track: track, attempts: 0, wrong: [], solved: false, picked: -1, featureRes: {}, featurePicked: null, stars: 0, best: 0,
      casePart: 0, caseDone: [], caseWrong: [], thRes: {}, thPicked: null };
    return quiz;
  }
  function featureAccuracy(item, key) {
    var groups = {}, total = item.items.length, correct = 0;
    item.items.forEach(function (it) {
      var v = it.f[key];
      if (!groups[v]) groups[v] = {};
      groups[v][it.cls] = (groups[v][it.cls] || 0) + 1;
    });
    Object.keys(groups).forEach(function (v) {
      var m = 0;
      Object.keys(groups[v]).forEach(function (k) { if (groups[v][k] > m) m = groups[v][k]; });
      correct += m;
    });
    return Math.round(correct / total * 100);
  }
  function quizStarsFromAttempts() {
    return quiz.attempts === 0 ? 3 : (quiz.attempts === 1 ? 2 : 1);
  }
  function quizNextItem() { return nextInList(listOfTrack(quiz.track), quiz.item.id); }
  function successPanelHtml(heading) {
    var nx = quizNextItem();
    return '<div class="result-panel win">' +
      '<span class="result-stars">' + starsHtml(quiz.stars, true) + '</span>' +
      '<h3>' + esc(heading || '🎉 잘했어요!') + '</h3>' +
      '<div class="result-meta"><span class="meta-pill">⏱ 이번 학습 <b data-live-min>' + minutesForRecord() + '</b>분</span><span class="meta-pill">⭐ 최고 ' + quiz.best + '별</span></div>' +
      '<div class="result-actions">' +
      (nx ? '<a class="btn btn-primary" href="#/play/' + nx.id + '">다음 문제 →</a>' : '<a class="btn btn-primary" href="#/track/' + quiz.track + '">트랙 ' + quiz.track + ' 목록</a>') +
      '<button type="button" class="btn btn-teal" data-action="open-record">📝 학습기록하기</button>' +
      '</div></div>';
  }
  function quizHeaderHtml() {
    var meta = TRACK_META[quiz.track], list = listOfTrack(quiz.track), idx = 0;
    list.forEach(function (it, i) { if (it.id === quiz.item.id) idx = i; });
    return '<div class="play-top">' +
      '<a class="back-link" href="#/track/' + quiz.track + '">← 트랙 ' + quiz.track + '</a>' +
      '<span class="chip t' + quiz.track + '">' + esc(quiz.item.tag) + '</span>' +
      '<span class="play-sub" style="text-align:right">' + meta.title + ' · ' + (idx + 1) + ' / ' + list.length + '번째</span>' +
      '</div>';
  }
  function renderFeatureQuizHtml() {
    var it = quiz.item, solved = quiz.solved;
    var itemsHtml = it.items.map(function (x) {
      var vals = it.features.map(function (k) { return x.f[k]; }).join(' · ');
      return '<div class="ds-item"><span class="ds-e">' + x.e + '</span><b>' + esc(x.name) + '</b><small>' + esc(vals) + '</small></div>';
    }).join('');
    var featsHtml = it.features.map(function (k) {
      var res = quiz.featureRes[k];
      var label = it.featureLabels[k] || k;
      var cls = res == null ? '' : (res >= 100 ? ' is-good' : ' is-bad');
      return '<button type="button" class="feat-btn' + cls + '" data-action="quiz-feature" data-k="' + esc(k) + '"' + (solved ? ' disabled' : '') + '>' +
        '<span class="feat-top"><span>' + esc(label) + '</span>' + (res == null ? '' : '<span class="feat-acc">' + res + '%</span>') + '</span>' +
        '<span class="feat-bar"><i style="width:' + (res == null ? 0 : res) + '%"></i></span>' +
        '<span class="feat-note">' + (res == null ? '눌러서 정확도를 확인해 보세요' : esc(it.featureNotes[k] || '')) + '</span>' +
        '</button>';
    }).join('');
    var pickedNote = '';
    if (quiz.featurePicked && !solved) {
      var pk = quiz.featurePicked, pr = quiz.featureRes[pk];
      pickedNote = '<div class="hint-line">🤔 ' + esc(pk) + '의 정확도는 ' + pr + '%예요. ' + esc(it.featureNotes[pk] || '') + ' 다른 특징도 눌러 보세요!</div>';
    }
    var solvedHtml = solved
      ? '<div class="explain-box"><b>정답이에요!</b> ' + esc(it.explain) + '</div>' + successPanelHtml('🎉 정확도 100%! 좋은 특징을 찾았어요!')
      : (quiz.attempts > 0 ? pickedNote : '');
    return '<div class="quiz-shell">' + quizHeaderHtml() +
      '<div class="card quiz-card">' +
      '<div class="quiz-tagline"><span class="chip t2">' + esc(it.tag) + '</span></div>' +
      '<span class="quiz-emoji">' + it.emoji + '</span>' +
      '<h1 class="play-title" style="font-size:20px;margin-top:4px">' + esc(it.title) + '</h1>' +
      '<p class="scenario">' + esc(it.intro) + '</p>' +
      '<div class="ds-note">' + esc(it.itemNote || '') + ' — 정확도 100%인 특징을 찾아보세요!</div>' +
      '<div class="ds-list">' + itemsHtml + '</div>' +
      '<div class="question">어떤 특징으로 나눠 볼까요?</div>' +
      '<div class="feature-grid">' + featsHtml + '</div>' +
      solvedHtml +
      '</div></div>';
  }
  function renderChoiceQuizHtml() {
    var it = quiz.item, solved = quiz.solved;
    var isPredict = it.kind === 'predict';
    var revealed = isPredict && (quiz.picked >= 0 || solved);
    var top = 0;
    if (isPredict) it.choices.forEach(function (c, i) { if (c.p > it.choices[top].p) top = i; });
    var choicesHtml = it.choices.map(function (c, i) {
      var text = isPredict ? c.t : c;
      var isWrong = quiz.wrong.indexOf(i) >= 0;
      var isRight = solved && i === it.answer;
      var cls = 'choice-btn' + (isWrong ? ' is-wrong' : '') + (isRight ? ' is-right' : '');
      return '<button type="button" class="' + cls + '" data-action="quiz-choice" data-i="' + i + '"' + ((isWrong || solved) ? ' disabled' : '') + '>' +
        '<span class="choice-mark">' + (isRight ? '✓' : (isWrong ? '✕' : String.fromCharCode(65 + i))) + '</span>' +
        '<span class="choice-text">' + esc(text) + '</span></button>';
    }).join('');
    var probHtml = '';
    if (revealed) {
      probHtml = '<div class="prob-list">' + it.choices.map(function (c, i) {
        return '<div class="prob-row' + (i === top ? ' top' : '') + '"><span class="pr-t">' + esc(c.t) + '</span>' +
          '<span class="prob-bar"><i style="width:' + c.p + '%"></i></span><span class="pr-p">' + c.p + '%</span></div>';
      }).join('') + '</div>';
    }
    var body;
    if (isPredict) {
      body = '<p class="scenario">' + esc(it.sentence.replace('___', '＿＿')) + '</p>' +
        '<div class="prompt-sentence">' + esc(it.sentence.split('___')[0]) + '<span class="blank">＿＿＿</span>' + esc(it.sentence.split('___')[1] || '') + '</div>' +
        '<div class="question">' + esc(it.question) + '</div>' + probHtml + '<div class="choices">' + choicesHtml + '</div>';
    } else {
      body = '<span class="quiz-emoji">' + (it.emoji || '💡') + '</span>' +
        '<h1 class="play-title" style="font-size:20px;margin-top:4px">' + esc(it.title) + '</h1>' +
        '<p class="scenario">' + esc(it.scenario || '') + '</p>' +
        '<div class="question">' + esc(it.question || '') + '</div>' +
        '<div class="choices">' + choicesHtml + '</div>';
    }
    var after;
    if (solved) {
      after = '<div class="explain-box"><b>' + (isPredict ? '맞아요!' : '정답이에요!') + '</b> ' + esc(it.explain) + '</div>' + successPanelHtml(isPredict ? '🔮 AI의 선택을 맞혔어요!' : '🎉 정답이에요!');
    } else if (quiz.attempts > 0) {
      after = '<div class="hint-line">' + (isPredict
        ? '🔮 AI는 확률이 가장 높은 <b>' + esc(it.choices[top].t) + '</b>(' + it.choices[top].p + '%)를 골라요. 다시 골라 볼까요?'
        : '아직이에요! 문제를 다시 읽고 골라 보세요. 틀린 답은 ✕로 표시했어요.') + '</div>';
    } else after = '';
    return '<div class="quiz-shell">' + quizHeaderHtml() +
      '<div class="card quiz-card">' + body + after + '</div></div>';
  }
  /* ── 트랙 2: 사고력 챌린지(case) · 기준값 찾기(threshold) ── */
  function tableHtml(tb) {
    if (!tb) return '';
    var head = '<tr>' + tb.head.map(function (h) { return '<th scope="col">' + esc(h) + '</th>'; }).join('') + '</tr>';
    var rows = tb.rows.map(function (row) {
      return '<tr>' + row.map(function (cell, ci) {
        return ci === 0 ? '<th scope="row">' + esc(cell) + '</th>' : '<td>' + esc(cell) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<div class="data-table-wrap"><table class="data-table">' +
      (tb.caption ? '<caption>' + esc(tb.caption) + '</caption>' : '') +
      '<thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div>';
  }
  function renderCaseQuizHtml() {
    var it = quiz.item, parts = it.parts || [], idx = quiz.casePart || 0;
    var part = parts[idx] || parts[0];
    if (!part) return '';
    var answered = quiz.caseDone.indexOf(idx) >= 0;
    var wrongList = quiz.caseWrong || [];
    var choicesHtml = part.choices.map(function (c, i) {
      var isWrong = wrongList.indexOf(i) >= 0;
      var isRight = answered && i === part.answer;
      var cls = 'choice-btn' + (isWrong ? ' is-wrong' : '') + (isRight ? ' is-right' : '');
      return '<button type="button" class="' + cls + '" data-action="quiz-case-choice" data-i="' + i + '"' + ((isWrong || answered) ? ' disabled' : '') + '>' +
        '<span class="choice-mark">' + (isRight ? '✓' : (isWrong ? '✕' : String.fromCharCode(65 + i))) + '</span>' +
        '<span class="choice-text">' + esc(c) + '</span></button>';
    }).join('');
    var barsHtml = '';
    if (answered && part.bars && part.bars.length) {
      var maxP = 0;
      part.bars.forEach(function (b) { if (b.p > maxP) maxP = b.p; });
      barsHtml = '<div class="prob-list">' + part.bars.map(function (b) {
        return '<div class="prob-row' + (b.p === maxP ? ' top' : '') + '"><span class="pr-t">' + esc(b.t) + '</span>' +
          '<span class="prob-bar"><i style="width:' + b.p + '%"></i></span><span class="pr-p">' + b.p + '%</span></div>';
      }).join('') + '</div>';
    }
    var after = '';
    if (answered) {
      var last = idx >= parts.length - 1;
      after = '<div class="explain-box"><b>맞아요!</b> ' + esc(part.explain) + '</div>' + barsHtml +
        (last
          ? successPanelHtml('🎉 모든 단계를 통과했어요!')
          : '<div class="case-next"><button type="button" class="btn btn-primary" data-action="quiz-case-next">다음 단계 →</button></div>');
    } else if (wrongList.length > 0) {
      after = '<div class="hint-line">아직이에요! ' + (it.table ? '표' : '앞의 설명') + '를 다시 천천히 읽어 보고 골라 보세요. 틀린 답은 ✕로 표시했어요.</div>';
    }
    var dots = parts.map(function (p, i) {
      var done = quiz.caseDone.indexOf(i) >= 0;
      var cls = done ? 'done' : (i === idx ? 'now' : '');
      return '<span class="case-dot ' + cls + '">' + (done ? '✓' : (i + 1)) + '</span>';
    }).join('<span class="case-dot-sep" aria-hidden="true">·</span>');
    return '<div class="quiz-shell">' + quizHeaderHtml() +
      '<div class="card quiz-card">' +
      '<div class="quiz-tagline"><span class="chip t2">' + esc(it.tag) + '</span><span class="chip">사고력 챌린지 · ' + parts.length + '단계</span></div>' +
      '<span class="quiz-emoji">' + it.emoji + '</span>' +
      '<h1 class="play-title" style="font-size:20px;margin-top:4px">' + esc(it.title) + '</h1>' +
      '<p class="scenario">' + esc(it.intro) + '</p>' +
      tableHtml(it.table) +
      '<div class="case-steps"><span class="case-step-label">STEP ' + (idx + 1) + ' / ' + parts.length + '</span><span class="case-dots">' + dots + '</span></div>' +
      '<div class="question">' + esc(part.q) + '</div>' +
      '<div class="choices">' + choicesHtml + '</div>' + after +
      '</div></div>';
  }
  function pickCaseChoice(i) {
    if (!quiz || quiz.solved || quiz.item.kind !== 'case') return;
    var it = quiz.item, parts = it.parts || [], idx = quiz.casePart || 0, part = parts[idx];
    if (!part || quiz.caseDone.indexOf(idx) >= 0) return;
    if ((quiz.caseWrong || []).indexOf(i) >= 0) return;
    if (i === part.answer) {
      quiz.caseDone.push(idx);
      if (idx >= parts.length - 1) {
        quiz.solved = true;
        quiz.stars = quiz.attempts === 0 ? 3 : (quiz.attempts === 1 ? 2 : 1);
        quiz.best = recordCompletion(it.id, quiz.stars, { first: quiz.attempts === 0, title: 'AI 원리 · ' + it.title, kind: 't2' });
      }
    } else {
      quiz.caseWrong.push(i);
      quiz.attempts++;
    }
    $('#view').innerHTML = renderQuizView();
    updateHeaderStats();
    if (quiz.solved) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function thresholdEval(item, T) {
    var wrong = [], correct = 0;
    item.items.forEach(function (x, i) {
      var pred = x.v >= T ? item.trueCls : item.falseCls;
      if (pred === x.cls) correct++; else wrong.push(i);
    });
    return { acc: Math.round(correct / item.items.length * 100), wrong: wrong };
  }
  function renderThresholdQuizHtml() {
    var it = quiz.item, solved = quiz.solved;
    var picked = quiz.thPicked;
    var res = picked == null ? null : quiz.thRes[picked];
    var itemsHtml = it.items.map(function (x, i) {
      var bad = res && res.wrong.indexOf(i) >= 0;
      var mark = res ? (bad ? '<span class="th-mark bad">✕</span>' : '<span class="th-mark ok">✓</span>') : '';
      return '<div class="ds-item th-item' + (bad ? ' is-bad' : '') + '"><span class="ds-e">' + (x.e || '🍎') + '</span><b>' + x.v + esc(it.unit || '') + '</b><small>' + esc(x.cls) + '</small>' + mark + '</div>';
    }).join('');
    var btns = it.thresholds.map(function (T) {
      var r = quiz.thRes[T];
      var cls = r == null ? '' : (r.acc >= 100 ? ' is-good' : ' is-bad');
      return '<button type="button" class="feat-btn' + cls + '" data-action="quiz-threshold" data-t="' + T + '"' + (solved ? ' disabled' : '') + '>' +
        '<span class="feat-top"><span>' + T + esc(it.unit || 'g') + ' 이상이면 <b>' + esc(it.trueCls) + '</b></span>' + (r == null ? '' : '<span class="feat-acc">' + r.acc + '%</span>') + '</span>' +
        '<span class="feat-bar"><i style="width:' + (r == null ? 0 : r.acc) + '%"></i></span></button>';
    }).join('');
    var after = '';
    if (solved) after = '<div class="explain-box"><b>정답이에요!</b> ' + esc(it.explain) + '</div>' + successPanelHtml('🎉 정확도 100%! 기준값을 찾았어요!');
    else if (res) after = '<div class="hint-line">🤔 ' + picked + esc(it.unit || 'g') + ' 기준의 정확도는 ' + res.acc + '%예요. ✕ 표시된 사과를 보며 기준값을 조금 올리거나 내려 보세요!</div>';
    return '<div class="quiz-shell">' + quizHeaderHtml() +
      '<div class="card quiz-card">' +
      '<div class="quiz-tagline"><span class="chip t2">' + esc(it.tag) + '</span><span class="chip">기준값 찾기</span></div>' +
      '<span class="quiz-emoji">' + it.emoji + '</span>' +
      '<h1 class="play-title" style="font-size:20px;margin-top:4px">' + esc(it.title) + '</h1>' +
      '<p class="scenario">' + esc(it.intro) + '</p>' +
      '<div class="ds-note">' + (it.emoji || '🍎') + ' 사과 ' + it.items.length + '개의 ' + esc(it.featureLabel || '무게') + '과 진짜 맛 — 기준값을 골라 정확도를 100%로 만들어 보세요!</div>' +
      '<div class="ds-list th-list">' + itemsHtml + '</div>' +
      '<div class="question">“' + esc(it.featureLabel || '무게') + '가 몇 ' + esc(it.unit || 'g') + ' 이상이면 ' + esc(it.trueCls) + '”라고 정할까요?</div>' +
      '<div class="feature-grid th-grid">' + btns + '</div>' + after +
      '</div></div>';
  }
  function pickQuizThreshold(T) {
    if (!quiz || quiz.solved || quiz.item.kind !== 'threshold') return;
    var it = quiz.item;
    if (quiz.thRes[T] != null) return;
    var r = thresholdEval(it, T);
    quiz.attempts++;
    quiz.thRes[T] = r;
    quiz.thPicked = T;
    if (r.acc >= 100) {
      quiz.solved = true;
      quiz.stars = quiz.attempts === 1 ? 3 : (quiz.attempts === 2 ? 2 : 1);
      quiz.best = recordCompletion(it.id, quiz.stars, { first: quiz.attempts === 1, title: 'AI 원리 · ' + it.title, kind: 't2' });
    }
    $('#view').innerHTML = renderQuizView();
    updateHeaderStats();
    if (quiz.solved) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderPythonQuizHtml() {
    var it = quiz.item, solved = quiz.solved;
    var choicesHtml = it.choices.map(function (c, i) {
      var isWrong = quiz.wrong.indexOf(i) >= 0;
      var isRight = solved && i === it.answer;
      var cls = 'choice-btn' + (isWrong ? ' is-wrong' : '') + (isRight ? ' is-right' : '');
      return '<button type="button" class="' + cls + '" data-action="quiz-choice" data-i="' + i + '"' + ((isWrong || solved) ? ' disabled' : '') + '>' +
        '<span class="choice-mark">' + (isRight ? '✓' : (isWrong ? '✕' : String.fromCharCode(65 + i))) + '</span>' +
        '<span class="choice-text">' + esc(c) + '</span></button>';
    }).join('');
    var after;
    if (solved) after = '<div class="explain-box"><b>정답이에요!</b> ' + esc(it.explain) + '</div>' + successPanelHtml('🐍 코드가 술술 읽혀요!');
    else if (quiz.attempts > 0) after = '<div class="hint-line">아직이에요! 코드를 한 줄씩 천천히 따라가 보세요. 틀린 답은 ✕로 표시했어요.</div>';
    else after = '';
    return '<div class="quiz-shell">' + quizHeaderHtml() +
      '<div class="card quiz-card">' +
      '<div class="quiz-tagline"><span class="chip t3">' + esc(it.tag) + '</span></div>' +
      '<h1 class="play-title" style="font-size:20px">' + esc(it.title) + '</h1>' +
      codeHtml(it.code) +
      '<div class="question">' + esc(it.question) + '</div>' +
      '<div class="choices">' + choicesHtml + '</div>' + after +
      '</div></div>';
  }
  function renderQuizView() {
    if (!quiz) return '';
    if (quiz.item.kind === 'feature') return renderFeatureQuizHtml();
    if (quiz.item.kind === 'threshold') return renderThresholdQuizHtml();
    if (quiz.item.kind === 'case') return renderCaseQuizHtml();
    if (quiz.item.kind === 'predict' || quiz.item.kind === 'quiz') return renderChoiceQuizHtml();
    return renderPythonQuizHtml();
  }
  function pickQuizFeature(key) {
    if (!quiz || quiz.solved) return;
    var it = quiz.item;
    if (quiz.featureRes[key] != null) return; // 이미 확인한 특징은 다시 세지 않아요
    var acc = featureAccuracy(it, key);
    quiz.attempts++;
    quiz.featureRes[key] = acc;
    quiz.featurePicked = key;
    if (acc >= 100) {
      quiz.solved = true;
      quiz.stars = quiz.attempts === 1 ? 3 : (quiz.attempts === 2 ? 2 : 1);
      quiz.best = recordCompletion(it.id, quiz.stars, { first: quiz.attempts === 1, title: 'AI 원리 · ' + it.title, kind: 't2' });
    }
    $('#view').innerHTML = renderQuizView();
    updateHeaderStats();
    if (quiz.solved) window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function pickQuizChoice(i) {
    if (!quiz || quiz.solved) return;
    var it = quiz.item;
    if (quiz.wrong.indexOf(i) >= 0) return;
    quiz.picked = i;
    if (i === it.answer) {
      quiz.solved = true;
      quiz.stars = quizStarsFromAttempts();
      quiz.best = recordCompletion(it.id, quiz.stars, {
        first: quiz.attempts === 0,
        title: (quiz.track === 2 ? 'AI 원리 · ' : '파이썬 · ') + it.title, kind: 't' + quiz.track
      });
    } else {
      quiz.wrong.push(i);
      quiz.attempts++;
    }
    $('#view').innerHTML = renderQuizView();
    updateHeaderStats();
    if (quiz.solved) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ── 파이썬 문법 강조 ─────────────────── */
  var PY_KW = { for: 1, in: 1, if: 1, else: 1, elif: 1, while: 1, def: 1, return: 1, True: 1, False: 1, None: 1, and: 1, or: 1, not: 1, import: 1, from: 1, pass: 1, break: 1, continue: 1 };
  var PY_FN = { print: 1, range: 1, len: 1, str: 1, int: 1 };
  function highlightLine(line) {
    var out = '', i = 0, n = line.length;
    while (i < n) {
      var ch = line[i];
      if (ch === '#') { out += '<span class="tok-com">' + esc(line.slice(i)) + '</span>'; break; }
      if (ch === '"' || ch === "'") {
        var q = ch, j = i + 1;
        while (j < n) { if (line[j] === '\\') { j += 2; continue; } if (line[j] === q) { j++; break; } j++; }
        out += '<span class="tok-str">' + esc(line.slice(i, j)) + '</span>'; i = j; continue;
      }
      if (ch >= '0' && ch <= '9') {
        var j2 = i; while (j2 < n && ((line[j2] >= '0' && line[j2] <= '9') || line[j2] === '.')) j2++;
        out += '<span class="tok-num">' + esc(line.slice(i, j2)) + '</span>'; i = j2; continue;
      }
      if (/[A-Za-z_\u00C0-\uFFFF]/.test(ch)) {
        var j3 = i; while (j3 < n && /[A-Za-z0-9_\u00C0-\uFFFF]/.test(line[j3])) j3++;
        var word = line.slice(i, j3);
        var cls = PY_KW[word] ? 'tok-kw' : (PY_FN[word] ? 'tok-fn' : '');
        out += cls ? '<span class="' + cls + '">' + esc(word) + '</span>' : esc(word);
        i = j3; continue;
      }
      if (/\s/.test(ch)) { out += esc(ch); i++; continue; }
      out += '<span class="tok-pn">' + esc(ch) + '</span>'; i++; continue;
    }
    return out;
  }
  function codeHtml(code) {
    var lines = String(code).split('\n');
    return '<div class="code-block" role="region" aria-label="파이썬 코드">' + lines.map(function (line, idx) {
      return '<div class="code-line"><span class="ln">' + (idx + 1) + '</span><span class="ct">' + highlightLine(line || ' ') + '</span></div>';
    }).join('') + '</div>';
  }

  /* ── 트랙 4: 기획서 연습장 ─────────────── */
  var planEdit = null;
  function startPlanState(tplId, planId) {
    planEdit = null;
    if (planId) {
      var ex = null;
      for (var i = 0; i < state.plans.length; i++) if (state.plans[i].id === planId) ex = state.plans[i];
      if (ex) { planEdit = { plan: JSON.parse(JSON.stringify(ex)), isNew: false }; return planEdit; }
      return null;
    }
    var tpl = tplById(tplId);
    planEdit = {
      isNew: true,
      plan: { id: uid('plan'), tplId: tpl.id, name: '', target: '', goal: '', buttons: '', rules: '', exception: '', completed: false, stars: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    };
    return planEdit;
  }
  function persistPlan(plan) {
    var found = false;
    for (var i = 0; i < state.plans.length; i++) {
      if (state.plans[i].id === plan.id) { state.plans[i] = JSON.parse(JSON.stringify(plan)); found = true; break; }
    }
    if (!found) state.plans.push(JSON.parse(JSON.stringify(plan)));
    if (planEdit) planEdit.isNew = false;
    saveState();
  }
  function planFilledCount(plan) {
    var n = 0;
    PLAN_FIELDS.forEach(function (f) { if ((plan[f.key] || '').trim().length > 0) n++; });
    return n;
  }
  function planAllFilled(plan) { return planFilledCount(plan) === PLAN_FIELDS.length; }
  function planStarLevel(plan) {
    var allDetailed = PLAN_FIELDS.every(function (f) { return (plan[f.key] || '').trim().length >= 8; });
    return allDetailed ? 3 : 2;
  }
  function buildPrompt(plan) {
    var tpl = tplById(plan.tplId);
    var name = (plan.name || '').trim() || tpl.title;
    var L = [];
    L.push('AI에게 부탁하는 기획서예요. 아래 내용대로 앱을 만들어 줘.');
    L.push('');
    L.push('앱 이름: ' + name);
    L.push('1. 누구에게 보여줄까요: ' + (plan.target || '').trim());
    L.push('2. 무엇을 이루고 싶나요: ' + (plan.goal || '').trim());
    L.push('3. 화면에 어떤 버튼이 있을까요: ' + (plan.buttons || '').trim());
    L.push('4. 버튼을 누르면 어떻게 움직일까요: ' + (plan.rules || '').trim());
    L.push('5. 이상한 일이 생기면 어떻게 할까요: ' + (plan.exception || '').trim());
    L.push('');
    L.push('초등학생도 쉽게 쓸 수 있게 화면에 나오는 말은 쉬운 말로 쓰고, 버튼은 크고 누르기 쉽게 만들어 줘.');
    return L.join('\n');
  }
  function planChecksHtml(plan) {
    return PLAN_FIELDS.map(function (f) {
      var ok = (plan[f.key] || '').trim().length > 0;
      return '<span class="check-chip' + (ok ? ' ok' : '') + '">' + (ok ? '✓' : f.no) + ' ' + esc(f.sub) + '</span>';
    }).join('');
  }
  function planPromptHtml(plan) {
    if (planFilledCount(plan) === 0) return '<div class="prompt-empty">빈칸을 채우면 AI에게 보낼 기획서(프롬프트)가 여기에 자동으로 만들어져요.</div>';
    return '<pre class="prompt-pre">' + esc(buildPrompt(plan)) + '</pre>';
  }
  function updatePlanDynamic() {
    if (!planEdit) return;
    var plan = planEdit.plan;
    var p = $('#planPrompt'); if (p) p.innerHTML = planPromptHtml(plan);
    var c = $('#planChecks'); if (c) c.innerHTML = planChecksHtml(plan);
    var n = $('#planCount'); if (n) n.textContent = planFilledCount(plan) + '/' + PLAN_FIELDS.length + '칸 채움';
  }
  function renderPlanView() {
    var plan = planEdit.plan, tpl = tplById(plan.tplId);
    var fieldsHtml = PLAN_FIELDS.map(function (f) {
      var val = plan[f.key] || '';
      var ph = (tpl.ph && tpl.ph[f.key]) || '';
      return '<div class="field-block">' +
        '<label class="field-label" for="pf-' + f.key + '"><span class="field-no">' + f.no + '</span><span>' + f.icon + ' ' + esc(f.label) + '</span><span class="field-sub">' + esc(f.sub) + '</span></label>' +
        '<textarea class="plan-textarea" id="pf-' + f.key + '" data-plan-field="' + f.key + '" rows="2" maxlength="200" placeholder="' + esc(ph) + '">' + esc(val) + '</textarea>' +
        '</div>';
    }).join('');
    var doneToday = todayT4Done();
    var doneHtml = plan.completed
      ? '<div class="done-banner"><h3>🎉 기획서 완성!</h3>' +
        '<div class="achieved-row">' + (doneToday ? '<span class="achieved-badge">✅ 오늘의 기획서 미션 달성!</span>' : '<span class="chip">지난번에 완성한 기획서</span>') + '</div>' +
        '<div class="result-stars">' + starsHtml(plan.stars || 2, true) + '</div>' +
        '<p>AI에게 붙여넣을 기획서가 완성됐어요. [📋 복사]를 눌러 AI 대화창에 붙여넣어 보세요!</p>' +
        '<div class="result-meta"><span class="meta-pill">⏱ 이번 학습 <b data-live-min>' + minutesForRecord() + '</b>분</span></div>' +
        '<div class="result-actions">' +
        '<button type="button" class="btn btn-teal" data-action="open-record">📝 학습기록하기</button>' +
        '<a class="btn btn-ghost" href="#/track/4">트랙 4로</a>' +
        '</div></div>'
      : '';
    return '<div class="plan-shell">' +
      '<div class="play-top"><a class="back-link" href="#/track/4">← 트랙 4</a><span class="chip t4">바이브코딩 기획서</span></div>' +
      '<div class="card plan-card">' +
      '<div class="quiz-tagline"><span class="chip t4">' + tpl.emoji + ' ' + esc(tpl.title) + '</span></div>' +
      '<h1 class="play-title" style="font-size:21px">오늘의 기획서 한 편</h1>' +
      '<p class="plan-intro">AI에게 "이런 앱을 만들어 줘!"라고 부탁할 기획서를 만들어요. 다섯 칸을 채우고 [기획서 완성]을 누르면 오늘의 기획서 미션이 바로 달성돼요. (약 ' + estMinOfTrack(4) + '분 · 하루 1편이면 끝!)</p>' +
      '<div class="field-block">' +
      '<label class="field-label" for="pf-name"><span class="field-no">✏️</span><span>앱 이름 (선택)</span></label>' +
      '<input class="plan-input" id="pf-name" data-plan-field="name" maxlength="40" placeholder="' + esc((tpl.ph && tpl.ph.name) || '예: 내가 만든 앱 이름') + '" value="' + esc(plan.name || '') + '">' +
      '</div>' +
      fieldsHtml +
      '<div class="checks" id="planChecks">' + planChecksHtml(plan) + '</div>' +
      '<div class="prompt-box">' +
      '<h3>📜 AI에게 보낼 기획서 <span style="margin-left:auto;color:var(--muted);font-weight:700" id="planCount">' + planFilledCount(plan) + '/' + PLAN_FIELDS.length + '칸 채움</span></h3>' +
      '<div id="planPrompt">' + planPromptHtml(plan) + '</div>' +
      '<div class="plan-actions" style="margin-top:10px"><button type="button" class="btn btn-soft btn-sm" data-action="plan-copy" style="flex:0 1 auto">📋 복사</button></div>' +
      '</div>' +
      '<div class="plan-actions">' +
      '<button type="button" class="btn btn-purple" data-action="plan-complete">✅ 기획서 완성! ' + (doneToday ? '(오늘 달성 ✓)' : '(오늘의 미션 달성)') + '</button>' +
      '</div>' +
      doneHtml +
      '</div>' +
      '<div class="tip-box">💡 <b>AI에게 잘 시키는 비결</b> — ① 누가 쓰는지 ② 무엇을 이루고 싶은지 ③ 어떤 버튼이 있는지 ④ 버튼을 누르면 무슨 일이 일어나는지 ⑤ 실수하거나 빈칸이면 어떻게 할지까지 적으면 좋아요.</div>' +
      '</div>';
  }
  function completePlan() {
    if (!planEdit) return;
    var plan = planEdit.plan;
    if (!planAllFilled(plan)) {
      showToast('아직 비어 있는 칸이 있어요! 다섯 칸을 모두 채워 주세요.');
      for (var i = 0; i < PLAN_FIELDS.length; i++) {
        var f = PLAN_FIELDS[i];
        if (!(plan[f.key] || '').trim()) {
          var el = $('#pf-' + f.key);
          if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); setTimeout(function () { try { el.focus(); } catch (e) {} }, 350); }
          break;
        }
      }
      return;
    }
    var nowIso = new Date().toISOString();
    var bonusBefore = !!(state.daily && state.daily.bonus);
    var wasCompleted = !!plan.completed;
    var stars = planStarLevel(plan);
    plan.completed = true;
    plan.stars = Math.max(plan.stars || 0, stars);
    plan.completedAt = nowIso;
    plan.updatedAt = nowIso;
    persistPlan(plan);
    var title = '바이브코딩 기획서 · ' + ((plan.name || '').trim() || tplById(plan.tplId).title);
    if (!wasCompleted) {
      recordCompletion('plan-' + plan.id, stars, { first: true, title: title, kind: 't4' });
      if (!bonusBefore && !state.daily.bonus) showToast('✅ 오늘의 기획서 미션 달성! 하루 1편 완료!');
    } else {
      var pid = 'plan-' + plan.id, prev = state.progress[pid];
      var best = Math.max((prev && prev.stars) || 0, stars);
      state.progress[pid] = { stars: best, lastStars: stars, doneAt: (prev && prev.doneAt) || nowIso };
      state.lastCompletion = { id: pid, title: title, stars: stars, at: Date.now() };
      touchStreak();
      markDaily('t4-any', 't4');
      saveState(); updateHeaderStats();
      if (!bonusBefore && !state.daily.bonus) showToast('✅ 오늘의 기획서 미션 달성! 하루 1편 완료!');
    }
    $('#view').innerHTML = renderPlanView();
    updateHeaderStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function doCopyPrompt(plan) {
    if (!plan) return;
    if (planFilledCount(plan) === 0) { showToast('빈칸을 먼저 채워 주세요!'); return; }
    var text = buildPrompt(plan);
    copyText(text, function (ok) {
      showToast(ok ? '📋 복사했어요! AI 대화창에 붙여넣어 보세요.' : '복사가 막혔어요. 기획서를 길게 눌러 직접 복사해 주세요.');
    });
  }
  function deletePlan(id) {
    if (!id) return;
    var p = null; for (var i = 0; i < state.plans.length; i++) if (state.plans[i].id === id) p = state.plans[i];
    if (!p) return;
    if (!window.confirm('이 기획서를 지울까요? 되돌릴 수 없어요.')) return;
    state.plans = state.plans.filter(function (x) { return x.id !== id; });
    delete state.progress['plan-' + id];
    saveState(); updateHeaderStats();
    showToast('기획서를 지웠어요.');
    if (location.hash.indexOf('#/plan/') === 0) location.hash = '#/track/4'; else render();
  }
  function copyText(text, cb) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { cb(true); }).catch(function () { cb(fallbackCopy(text)); });
    } else cb(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy'); document.body.removeChild(ta); return ok;
    } catch (e) { return false; }
  }

  /* ── 학습기록하기 모달 + 포트폴리오 연동 ─── */
  var recDraft = { stars: 0 };
  var STAR_LABELS = { 1: '다시 도전!', 2: '조금 아쉬워', 3: '보통이에요', 4: '잘했어요!', 5: '최고예요! 🌟' };
  function openRecord() {
    ensureToday();
    recDraft = { stars: 0 };
    var auto = todaySummary();
    var title = (state.lastCompletion && new Date(state.lastCompletion.at).toDateString() === new Date().toDateString())
      ? state.lastCompletion.title : 'AI·코딩 놀이터 오늘의 학습';
    var body = $('#recordBody');
    body.innerHTML =
      '<div class="rec-auto">' +
      '<div class="rec-auto-row"><span class="grow">⏱ 이용시간</span><input type="number" class="rec-min" id="recMinutes" min="1" max="600" value="' + minutesForRecord() + '" inputmode="numeric" aria-label="이용시간(분)"><span>분</span></div>' +
      '<div class="rec-auto-row"><span class="grow">📊 오늘 완료</span><b>' + auto.completed + '개</b></div>' +
      '<div class="rec-auto-row"><span class="grow">🎯 오늘 정답률 (한 번에 맞힌 비율)</span><b>' + (auto.acc == null ? '-' : auto.acc + '%') + '</b></div>' +
      '<div class="rec-auto-row"><span class="grow">📚 오늘 총 학습 시간</span><b>' + auto.totalMin + '분</b></div>' +
      '</div>' +
      '<div class="rec-label">✏️ 학습 내용</div>' +
      '<input class="rec-input" id="recTitleInput" maxlength="60" value="' + esc(title) + '" aria-label="학습 내용">' +
      '<div class="rec-label">⭐ 내 점수 (별점으로 자가평가)</div>' +
      '<div class="star-picker" id="recStars">' +
      [1, 2, 3, 4, 5].map(function (v) { return '<button type="button" class="sp-btn" data-action="rec-star" data-v="' + v + '" aria-label="별 ' + v + '개">★</button>'; }).join('') +
      '<span class="sp-label" id="recStarLabel"></span></div>' +
      '<div class="rec-label">💬 한 줄 소감</div>' +
      '<input class="rec-input" id="recMemo" maxlength="100" placeholder="오늘 배운 점이나 느낀 점 한 줄! (예: 반복 카드를 넣으니 로봇이 진짜 움직여서 신나요)" aria-label="한 줄 소감">' +
      '<div class="rec-actions">' +
      '<button type="button" class="btn btn-ghost" data-action="close-record">닫기</button>' +
      '<button type="button" class="btn btn-primary" data-action="rec-save">💾 저장하기</button>' +
      '</div>' +
      '<p class="rec-note">저장하면 이 앱 기록장과 <b>독서·학습 포트폴리오</b> 선물함으로 함께 보내요.</p>';
    $('#recordModal').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeRecord() {
    var m = $('#recordModal'); if (m) m.hidden = true;
    document.body.style.overflow = '';
  }
  function setRecStar(v) {
    recDraft.stars = clamp(v, 1, 5);
    $$('#recStars .sp-btn').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-v') <= recDraft.stars); });
    var l = $('#recStarLabel'); if (l) l.textContent = STAR_LABELS[recDraft.stars] || '';
  }
  function pushInbox(rec) {
    try {
      var arr = [];
      var raw = localStorage.getItem(INBOX_KEY);
      if (raw) {
        try { var p = JSON.parse(raw); if (Array.isArray(p)) arr = p; } catch (e) { arr = []; }
      }
      var item = { id: rec.id, date: rec.date, category: '코딩·AI', title: rec.title, minutes: rec.minutes, score: rec.score, memo: rec.memo, sourceApp: 'ai-coding-play', createdAt: rec.createdAt };
      var exists = false;
      for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].id === rec.id) exists = true;
      if (!exists) arr.push(item);
      localStorage.setItem(INBOX_KEY, JSON.stringify(arr));
      return true;
    } catch (e) { return false; }
  }
  function saveRecord() {
    ensureToday();
    var minutes = parseInt(($('#recMinutes') || {}).value, 10);
    var title = (($('#recTitleInput') || {}).value || '').trim();
    var memo = (($('#recMemo') || {}).value || '').trim();
    if (!recDraft.stars) { showToast('⭐ 내 점수 별점을 먼저 눌러 주세요!'); return; }
    if (!memo) { showToast('💬 한 줄 소감을 적어 주세요!'); var mm = $('#recMemo'); if (mm) mm.focus(); return; }
    if (!(minutes >= 1 && minutes <= 600)) { showToast('⏱ 이용시간을 1~600분 사이로 적어 주세요!'); return; }
    if (!title) title = 'AI·코딩 놀이터 오늘의 학습';
    var auto = todaySummary();
    var rec = { id: uid('aip'), date: todayStr(), createdAt: new Date().toISOString(), title: title, minutes: minutes, score: recDraft.stars, memo: memo, auto: auto };
    state.records.unshift(rec);
    if (state.records.length > 200) state.records.length = 200;
    state.usage.unrecorded = 0;
    saveState();
    var inboxOk = pushInbox(rec);
    renderRecordSuccess(rec, inboxOk);
    updateHeaderStats();
    var route = currentRoute().name;
    if (route === 'home' || route === 'records') render();
  }
  function renderRecordSuccess(rec, inboxOk) {
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += i <= rec.score ? '★' : '☆';
    var body = $('#recordBody');
    body.innerHTML =
      '<div class="rec-success">' +
      '<span class="big-emoji">🎉</span>' +
      '<h3>학습기록을 저장했어요!</h3>' +
      '<div class="saved-box">' +
      '<div>📚 <b>' + esc(rec.title) + '</b></div>' +
      '<div>⏱ ' + rec.minutes + '분 · ⭐ 내 점수 ' + stars + '</div>' +
      '<div>💬 ' + esc(rec.memo) + '</div>' +
      '<div>📅 ' + esc(rec.date) + ' · 카테고리 <b>코딩·AI</b></div>' +
      '</div>' +
      '<div class="rec-note">' + (inboxOk
        ? '독서·학습 포트폴리오 선물함으로도 보냈어요. 아래 버튼으로 확인해 보세요!'
        : '이 앱 기록장에는 저장됐어요. 다만 이 브라우저에서는 포트폴리오로 보내지 못했어요.') + '</div>' +
      '<a class="btn btn-teal" href="' + PORTFOLIO_URL + '" target="_blank" rel="noopener">📂 포트폴리오에서 확인하기</a>' +
      '<button type="button" class="btn btn-ghost" data-action="close-record">닫기</button>' +
      '</div>';
  }

  /* ── 홈·트랙·기록장 뷰 ─────────────────── */
  function rankInfo(total) {
    var idx = 0;
    for (var i = 0; i < RANKS.length; i++) if (total >= RANKS[i].min) idx = i;
    var cur = RANKS[idx], next = RANKS[idx + 1] || null;
    var pct = next ? clamp(Math.round((total - cur.min) / (next.min - cur.min) * 100), 0, 100) : 100;
    return { cur: cur, next: next, pct: pct };
  }
  function renderHome() {
    ensureToday();
    var total = totalStars(), rk = rankInfo(total), sum = todaySummary(), d = state.daily;
    var l1 = byId(TRACK1, d.m1), l2 = byId(TRACK2, d.m2), l3 = byId(TRACK3, d.m3);
    var t4done = todayT4Done();
    var missions = [
      { key: 't1', track: 1, ico: '🤖', title: l1 ? ('로봇 미로 ' + l1.no + '번 · ' + l1.title) : '로봇 미로', sub: '문제 쪼개기 & 알고리즘', min: estMinOfTrack(1), href: '#/play/' + d.m1, done: d.done.indexOf(d.m1) >= 0 },
      { key: 't2', track: 2, ico: '🧠', title: l2 ? l2.title : 'AI 원리 챌린지', sub: l2 ? l2.tag : 'AI 원리 & 데이터 감각', min: estMinOfTrack(2), href: '#/play/' + d.m2, done: d.done.indexOf(d.m2) >= 0 },
      { key: 't3', track: 3, ico: '🐍', title: l3 ? ('파이썬 · ' + l3.title) : '파이썬 문제', sub: l3 ? l3.tag : '파이썬 코드 읽기', min: estMinOfTrack(3), href: '#/play/' + d.m3, done: d.done.indexOf(d.m3) >= 0 },
      { key: 't4', track: 4, ico: '🛠️', title: t4done ? '오늘의 기획서 완성!' : '오늘의 기획서 1편 쓰기', sub: t4done ? '오늘 기획서 미션 달성!' : '하루 1편이면 달성!', min: estMinOfTrack(4), href: '#/track/4', done: t4done }
    ];
    var doneCount = missions.filter(function (m) { return m.done; }).length;
    var dailyHtml = missions.map(function (m) {
      return '<a class="daily-item' + (m.done ? ' is-done' : '') + '" data-track="' + m.track + '" href="' + m.href + '">' +
        '<span class="daily-ico">' + (m.done ? '✅' : m.ico) + '</span>' +
        '<span class="daily-txt"><b>' + esc(m.title) + '</b><small>' + esc(m.sub) + ' · ⏱ 약 ' + m.min + '분</small></span>' +
        '<span class="daily-go">' + (m.done ? (m.track === 4 ? '달성!' : '완료!') : '풀러 가기 →') + '</span></a>';
    }).join('');
    var trackCards = [1, 2, 3, 4].map(function (n) {
      var meta = TRACK_META[n], st = trackStats(n);
      return '<a class="track-card t' + n + '" href="#/track/' + n + '">' +
        '<span class="track-ico">' + meta.emoji + '</span>' +
        '<span class="track-num">' + meta.no + '</span>' +
        '<span class="track-title">' + meta.title + '</span>' +
        '<span class="track-desc">' + meta.desc + '</span>' +
        '<span class="bar"><i style="width:' + st.pct + '%"></i></span>' +
        '<span class="track-foot"><span>' + st.label + '</span><span class="go">⭐ ' + st.stars + ' · 열기 →</span></span>' +
        '</a>';
    }).join('');
    var recCard = '<div class="card rec-card">' +
      '<div class="daily-top"><h2>📝 오늘의 학습 기록</h2><span class="daily-count">기록 ' + state.records.length + '개</span></div>' +
      '<div class="rec-summary">' +
      '<span class="rec-pill">✅ 오늘 완료 <b>' + sum.completed + '개</b></span>' +
      '<span class="rec-pill">🎯 정답률 <b>' + (sum.acc == null ? '-' : sum.acc + '%') + '</b></span>' +
      '<span class="rec-pill">⏱ 오늘 학습 <b>' + sum.totalMin + '분</b></span>' +
      '</div>' +
      '<div class="rec-actions">' +
      '<button type="button" class="btn btn-primary" data-action="open-record">📝 학습기록하기</button>' +
      '<a class="btn btn-ghost" href="#/records">📚 내 기록장</a>' +
      '</div></div>';
    return '<section class="card hero">' +
      '<div class="hero-main">' +
      '<div class="hero-greet">' + fmtDateKo(todayStr()) + ' · 매일 15분 코스!</div>' +
      '<h1>안녕, AI 탐험가! 👋</h1>' +
      '<p class="hero-sub">오늘의 15분 — 문제를 쪼개고, 데이터를 읽고, 코드를 따라가고, 기획서 한 편!</p>' +
      '</div>' +
      '<div class="hero-rank">' +
      '<div class="rank-line"><span class="rank-emoji">' + rk.cur.emoji + '</span><div><div class="rank-name">' + rk.cur.name + '</div>' +
      '<div class="rank-next">' + (rk.next ? ('다음 단계: ' + rk.next.name + ' (별 ' + rk.next.min + '개)') : '최고 단계 달성! 🎉') + '</div></div></div>' +
      '<div class="bar"><i style="width:' + rk.pct + '%"></i></div>' +
      '<div class="rank-caption">⭐ 모은 별 ' + total + '개' + (rk.next ? ' · 다음까지 ' + (rk.next.min - total) + '개' : '') + '</div>' +
      '</div></section>' +
      '<section class="card daily-card">' +
      '<div class="daily-top"><h2>📅 오늘의 미션</h2><span class="daily-date">' + fmtDateKo(d.date) + '</span><span class="daily-time">⏱ 약 ' + dailyTotalMin() + '분</span><span class="daily-count">' + doneCount + ' / 4 완료</span></div>' +
      '<div class="daily-list">' + dailyHtml + '</div>' +
      '<div class="daily-pace">🤖 로봇 미로 ' + estMinOfTrack(1) + '분 · 🧠 데이터 감각 ' + estMinOfTrack(2) + '분 · 🐍 파이썬 ' + estMinOfTrack(3) + '분 · 🛠️ 기획서 ' + estMinOfTrack(4) + '분 = 약 ' + dailyTotalMin() + '분</div>' +
      (d.bonus ? '<div class="bonus-note">🎉 오늘의 미션 완료! 보너스 별 +3개를 받았어요.</div>' : '<div class="bonus-hint">4개를 모두 끝내면 보너스 별 +3개! · 기획서는 1편만 써도 오늘 몫이에요.</div>') +
      '</section>' +
      '<h2 class="section-title">🗺️ 4개 트랙 <small>기초부터 단계별로</small></h2>' +
      '<div class="track-grid">' + trackCards + '</div>' +
      recCard +
      '<p style="margin-top:16px;text-align:center"><button type="button" class="btn btn-ghost btn-sm" data-action="reset-all">🧹 기록 초기화</button></p>';
  }
  function renderTrack(n) {
    var meta = TRACK_META[n], st = trackStats(n);
    var hero = '<div class="track-hero t' + n + '">' +
      '<span class="track-hero-ico">' + meta.emoji + '</span>' +
      '<div class="track-hero-info"><div class="track-num" style="color:var(--tc)">' + meta.no + ' · 약 ' + meta.estMin + '분</div><h1>' + meta.title + '</h1><p>' + meta.desc + '</p>' +
      '<span class="bar" style="display:block"><i style="width:' + st.pct + '%"></i></span></div>' +
      '<div class="track-hero-stat"><b>' + st.done + (st.total ? '/' + st.total : '') + '</b>' + (n === 4 ? '달성' : '완료') + '<br>⭐ ' + st.stars + '</div>' +
      '</div>';
    var body = '';
    if (n === 1) {
      body = '<div class="item-list two-col">' + TRACK1.map(function (lv) {
        var p = state.progress[lv.id];
        return '<a class="item-card t1' + (p ? ' is-done' : '') + '" href="#/play/' + lv.id + '" style="--tc:var(--t1);--tcs:var(--t1-soft)">' +
          '<span class="item-no">' + lv.no + '</span>' +
          '<span class="item-main"><span class="item-title">' + esc(lv.title) + '</span>' +
          '<span class="item-tags"><span class="chip t1">' + esc(lv.concept) + '</span><span class="chip">목표 카드 ' + lv.par + '장</span><span class="chip">약 ' + (lv.estMin || 4) + '분</span></span></span>' +
          '<span class="item-side">' + (p ? starsHtml(p.stars) + '<small>최고 ' + p.stars + '별</small>' : '<small>도전해 보세요!</small>') + '</span>' +
          '<span class="item-arrow">›</span></a>';
      }).join('') + '</div>';
    } else if (n === 2) {
      body = '<div class="item-list two-col">' + TRACK2.map(function (it, i) {
        var p = state.progress[it.id];
        var kindChip = it.kind === 'threshold' ? '<span class="chip">기준값 시뮬레이션</span>' : ('<span class="chip">' + (it.parts ? it.parts.length : 3) + '단계 사고력</span>');
        return '<a class="item-card t2' + (p ? ' is-done' : '') + '" href="#/play/' + it.id + '" style="--tc:var(--t2);--tcs:var(--t2-soft)">' +
          '<span class="item-no" style="font-size:21px">' + it.emoji + '</span>' +
          '<span class="item-main"><span class="item-title">' + (i + 1) + '. ' + esc(it.title) + '</span>' +
          '<span class="item-tags"><span class="chip t2">' + esc(it.tag) + '</span>' + kindChip + '<span class="chip">약 ' + (it.estMin || 4) + '분</span></span></span>' +
          '<span class="item-side">' + (p ? starsHtml(p.stars) + '<small>최고 ' + p.stars + '별</small>' : '<small>도전해 보세요!</small>') + '</span>' +
          '<span class="item-arrow">›</span></a>';
      }).join('') + '</div>';
    } else if (n === 3) {
      body = '<div class="item-list two-col">' + TRACK3.map(function (it, i) {
        var p = state.progress[it.id];
        return '<a class="item-card t3' + (p ? ' is-done' : '') + '" href="#/play/' + it.id + '" style="--tc:var(--t3);--tcs:var(--t3-soft)">' +
          '<span class="item-no">' + (i + 1) + '</span>' +
          '<span class="item-main"><span class="item-title">' + esc(it.title) + '</span>' +
          '<span class="item-tags"><span class="chip t3">' + esc(it.tag) + '</span><span class="chip">약 ' + (it.estMin || 4) + '분</span></span></span>' +
          '<span class="item-side">' + (p ? starsHtml(p.stars) + '<small>최고 ' + p.stars + '별</small>' : '<small>도전해 보세요!</small>') + '</span>' +
          '<span class="item-arrow">›</span></a>';
      }).join('') + '</div>';
    } else {
      var t4done = todayT4Done();
      var seed = parseInt(todayStr().replace(/-/g, ''), 10) || 1;
      var todayTpl = TPL[seed % TPL.length];
      var todayPlans = state.plans.filter(function (p) { return p.completed && p.completedAt && dateStr(new Date(p.completedAt)) === todayStr(); });
      var todayCard = '<section class="card today-plan' + (t4done ? ' is-done' : '') + '">' +
        '<div class="today-plan-top"><span class="today-chip">' + (t4done ? '✅ 오늘의 기획서 달성!' : '📅 오늘의 기획서 · 약 ' + estMinOfTrack(4) + '분') + '</span>' +
        '<span class="today-count">' + (t4done ? '1 / 1편 완성' : '0 / 1편') + '</span></div>' +
        '<h2>' + (t4done ? '오늘의 기획서, 1편 완성했어요! 🎉' : '오늘은 기획서 1편이면 충분해요') + '</h2>' +
        '<p>' + (t4done
          ? '기획서는 하루 1편만 완성하면 오늘의 미션이 달성돼요. 오늘 몫은 끝났으니 내일 또 새로운 기획서로 만나요!'
          : '“오늘의 추천” 템플릿으로 다섯 칸을 채우고 [기획서 완성]을 누르면 오늘의 기획서 미션이 바로 달성돼요. 1편이면 끝!') + '</p>' +
        (t4done && todayPlans.length ? '<div class="today-plan-done">' + todayPlans.map(function (p) {
          return '<a class="chip ok" href="#/plan/' + p.id + '">✓ ' + esc((p.name || '').trim() || tplById(p.tplId).title) + '</a>';
        }).join(' ') + '</div>' : '') +
        '<div class="today-plan-actions">' +
        (t4done
          ? '<button type="button" class="btn btn-teal" data-action="open-record">📝 학습기록하기</button>'
          : '<a class="btn btn-purple" href="#/plan/new/' + todayTpl.id + '">✏️ 오늘의 추천으로 쓰기 — ' + todayTpl.emoji + ' ' + esc(todayTpl.title) + '</a>') +
        '</div></section>';
      var tplHtml = '<div class="tpl-grid">' + TPL.map(function (t) {
        return '<a class="tpl-card" href="#/plan/new/' + t.id + '" style="text-decoration:none;color:inherit">' +
          '<span class="tpl-emoji">' + t.emoji + '</span><span class="tpl-title">' + esc(t.title) + '</span><span class="tpl-desc">' + esc(t.desc) + '</span></a>';
      }).join('') + '</div>';
      var plans = state.plans.slice().sort(function (a, b) { return (b.updatedAt || '').localeCompare(a.updatedAt || ''); });
      var myHtml = plans.length ? '<div class="item-list">' + plans.map(function (p) {
        var tpl = tplById(p.tplId);
        return '<div class="item-card plan-row">' +
          '<span class="item-no" style="--tc:var(--t4);--tcs:var(--t4-soft);font-size:21px">' + tpl.emoji + '</span>' +
          '<a class="item-main" href="#/plan/' + p.id + '" style="text-decoration:none;color:inherit">' +
          '<span class="item-title">' + esc((p.name || '').trim() || tpl.title) + '</span>' +
          '<span class="item-tags">' + (p.completed ? '<span class="chip ok">✓ 완성</span>' + starsHtml(p.stars || 0) : '<span class="chip">작성 중 · ' + planFilledCount(p) + '/5칸</span>') +
          '<span class="chip">' + esc(fmtDateTime(p.updatedAt || p.createdAt)) + '</span></span></a>' +
          '<button type="button" class="icon-btn" data-action="plan-del" data-id="' + p.id + '" aria-label="기획서 지우기">🗑</button>' +
          '<a class="item-arrow" href="#/plan/' + p.id + '" aria-label="기획서 열기">›</a></div>';
      }).join('') + '</div>' : '<div class="card empty-box"><span class="big">🛠️</span>아직 만든 기획서가 없어요.<br>위에서 “오늘의 추천” 템플릿으로 시작해 보세요!</div>';
      body = todayCard +
        '<h2 class="section-title">🧩 ' + (t4done ? '다른 템플릿 <small>더 쓰고 싶다면 골라요</small>' : '템플릿 고르기 <small>다른 주제를 골라도 돼요</small>') + '</h2>' + tplHtml +
        '<h2 class="section-title">📂 내 기획서 <small>' + plans.length + '개</small></h2>' + myHtml +
        '<div class="tip-box">💡 <b>기획서 다섯 칸</b> — ① 누구에게(대상) ② 무엇을(목표) ③ 버튼 ④ 버튼을 누르면 하는 일(규칙) ⑤ 예외. 다 채우면 [📋 복사]로 AI에게 그대로 부탁할 수 있어요!</div>';
    }
    return '<a class="back-link" href="#/">← 홈</a>' + hero + body;
  }
  function renderRecordsView() {
    ensureToday();
    var sum = todaySummary();
    var rows = state.records.map(function (r) {
      var stars = ''; for (var i = 1; i <= 5; i++) stars += i <= r.score ? '★' : '☆';
      return '<div class="card record-row">' +
        '<div class="record-top"><span class="record-title">' + esc(r.title) + '</span><span class="record-date">' + esc(fmtDateTime(r.createdAt)) + '</span></div>' +
        '<div class="record-meta"><span class="meta-pill">⏱ ' + r.minutes + '분</span><span class="meta-pill" style="color:var(--gold)">' + stars + '</span><span class="meta-pill">📂 코딩·AI</span>' +
        (r.auto ? '<span class="meta-pill">✅ 오늘 ' + r.auto.completed + '개 · 🎯 ' + (r.auto.acc == null ? '-' : r.auto.acc + '%') + '</span>' : '') + '</div>' +
        '<div class="record-memo">💬 ' + esc(r.memo) + '</div>' +
        '</div>';
    }).join('');
    return '<div class="records-shell">' +
      '<a class="back-link" href="#/">← 홈</a>' +
      '<div class="card track-hero t4"><span class="track-hero-ico">📚</span><div class="track-hero-info"><h1>내 학습 기록장</h1><p>완료한 학습을 이용시간·별점·한 줄 소감으로 남겨요. 저장한 기록은 포트폴리오로도 보낼 수 있어요.</p></div>' +
      '<div class="track-hero-stat"><b>' + state.records.length + '</b>기록</div></div>' +
      '<div class="card rec-card">' +
      '<div class="rec-summary" style="margin-top:0"><span class="rec-pill">✅ 오늘 완료 <b>' + sum.completed + '개</b></span><span class="rec-pill">🎯 정답률 <b>' + (sum.acc == null ? '-' : sum.acc + '%') + '</b></span><span class="rec-pill">⏱ 오늘 학습 <b>' + sum.totalMin + '분</b></span></div>' +
      '<div class="rec-actions"><button type="button" class="btn btn-primary" data-action="open-record">📝 학습기록하기</button>' +
      '<a class="btn btn-teal" href="' + PORTFOLIO_URL + '" target="_blank" rel="noopener">📂 포트폴리오에서 확인하기</a></div></div>' +
      (rows || '<div class="card empty-box"><span class="big">📝</span>아직 저장한 기록이 없어요.<br>문제를 하나 풀고 [학습기록하기]를 눌러 보세요!</div>') +
      '</div>';
  }

  /* ── 라우터 ───────────────────────────── */
  function currentRoute() {
    var h = location.hash || '#/';
    var m;
    if (h === '#/' || h === '#' || h === '') return { name: 'home' };
    if ((m = h.match(/^#\/track\/([1-4])$/))) return { name: 'track', track: +m[1] };
    if ((m = h.match(/^#\/play\/(t[1-3]-\d+)$/))) return { name: 'play', id: m[1] };
    if ((m = h.match(/^#\/plan\/new\/([\w-]+)$/))) return { name: 'plan-new', tplId: m[1] };
    if ((m = h.match(/^#\/plan\/([\w-]+)$/))) return { name: 'plan', id: m[1] };
    if (h === '#/records') return { name: 'records' };
    return { name: 'home' };
  }
  function findPlayItem(id) { return byId(TRACK1, id) || byId(TRACK2, id) || byId(TRACK3, id); }
  /* 폰에서 미로 화면이 한 화면에 딱 들어오도록 헤더 실제 높이를 CSS 변수(--hdr-h)에 넣는다 */
  function syncPlayLayout() {
    var h = document.querySelector('.app-header');
    if (h) document.documentElement.style.setProperty('--hdr-h', h.offsetHeight + 'px');
  }
  function render() {
    ensureToday();
    stopMazeTimer();
    var r = currentRoute(), view = $('#view');
    var mazePlay = (r.name === 'play' && r.id.indexOf('t1-') === 0);
    document.body.classList.toggle('play-mode', mazePlay);
    if (r.name === 'home') {
      maze = null; quiz = null; planEdit = null;
      view.innerHTML = renderHome();
    } else if (r.name === 'track') {
      maze = null; quiz = null; planEdit = null;
      view.innerHTML = renderTrack(r.track);
    } else if (r.name === 'play') {
      planEdit = null;
      var item = findPlayItem(r.id);
      if (!item) { location.hash = '#/'; return; }
      if (r.id.indexOf('t1-') === 0) {
        if (!maze || maze.level.id !== r.id) startMazeState(r.id);
        else { maze.running = false; maze.openId = null; } // 화면을 다시 그리면 로봇은 renderMazeGridHtml에서 시작 칸·처음 방향으로 맞춰진다
        view.innerHTML = renderMazeView();
      } else {
        startQuizState(item, r.id.indexOf('t2-') === 0 ? 2 : 3);
        view.innerHTML = renderQuizView();
      }
    } else if (r.name === 'plan-new') {
      maze = null; quiz = null;
      startPlanState(r.tplId, null);
      view.innerHTML = renderPlanView();
    } else if (r.name === 'plan') {
      maze = null; quiz = null;
      if (!startPlanState(null, r.id)) { location.hash = '#/track/4'; return; }
      view.innerHTML = renderPlanView();
    } else if (r.name === 'records') {
      maze = null; quiz = null; planEdit = null;
      view.innerHTML = renderRecordsView();
    }
    updateHeaderStats();
    window.scrollTo(0, 0);
    syncPlayLayout();
    if (window.requestAnimationFrame) window.requestAnimationFrame(syncPlayLayout);
  }

  /* ── 이벤트 ───────────────────────────── */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var addBtn = t.closest('[data-add]');
    if (addBtn) { addNodeKind(addBtn.getAttribute('data-add')); return; }
    var el = t.closest('[data-action]');
    if (!el) {
      if (t.id === 'recordModal') closeRecord();
      return;
    }
    var act = el.getAttribute('data-action');
    switch (act) {
      case 'close-record': closeRecord(); break;
      case 'open-record': openRecord(); break;
      case 'rec-star': setRecStar(+el.getAttribute('data-v')); break;
      case 'rec-save': saveRecord(); break;
      case 'maze-out': exitBlock(); break;
      case 'maze-select': selectBlock(el.getAttribute('data-path') || ''); break;
      case 'maze-del': removeNode(el.getAttribute('data-path') || ''); break;
      case 'maze-lift': moveNodeOut(el.getAttribute('data-path') || ''); break;
      case 'maze-into': moveNodeInto(el.getAttribute('data-path') || ''); break;
      case 'maze-up': moveNodeStep(el.getAttribute('data-path') || '', -1); break;
      case 'maze-down': moveNodeStep(el.getAttribute('data-path') || '', 1); break;
      case 'maze-again': mazeAgain(); break;
      case 'maze-clear': clearMazeProgram(); break;
      case 'loop-inc': case 'loop-dec':
        if (maze && !maze.running && !maze.finished) {
          var lp = parsePath(el.getAttribute('data-path') || '');
          var ln = objAtPath(lp);
          if (ln && ln.t === 'loop') { ln.n = clamp(ln.n + (act === 'loop-inc' ? 1 : -1), 2, 20); updateMazeEditor(); }
        }
        break;
      case 'maze-run': runMaze(); break;
      case 'maze-hint':
        if (maze) {
          maze.hintShown = !maze.hintShown;
          var hw = $('#mazeHintWrap'); if (hw) hw.innerHTML = renderMazeHintHtml();
        }
        break;
      case 'maze-reset':
        resetMazeBoard();
        if (maze && maze.fails >= 2 && !maze.solutionUsed) showToast('힌트가 필요하면 [💡 힌트]나 [예시 카드 보기]를 눌러 봐요!');
        break;
      case 'maze-solution':
        if (maze && !maze.running && !maze.finished && maze.fails >= 2) {
          maze.program = cloneSol(maze.level.sol); maze.openId = null; maze.solutionUsed = true; maze.finished = null; maze.resultMsg = null;
          robotHome();
          updateMazeEditor();
          showToast('💡 예시 카드를 넣었어요. ▶ 실행을 눌러 보세요!');
        }
        break;
      case 'quiz-choice': pickQuizChoice(+el.getAttribute('data-i')); break;
      case 'quiz-case-choice': pickCaseChoice(+el.getAttribute('data-i')); break;
      case 'quiz-case-next':
        if (quiz && quiz.item && quiz.item.kind === 'case') {
          quiz.casePart = (quiz.casePart || 0) + 1;
          quiz.caseWrong = [];
          $('#view').innerHTML = renderQuizView();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      case 'quiz-threshold': pickQuizThreshold(Number(el.getAttribute('data-t'))); break;
      case 'quiz-feature': pickQuizFeature(el.getAttribute('data-k')); break;
      case 'plan-copy': if (planEdit) doCopyPrompt(planEdit.plan); break;
      case 'plan-complete': completePlan(); break;
      case 'plan-del': deletePlan(el.getAttribute('data-id')); break;
      case 'reset-all':
        if (window.confirm('모든 학습 기록·별·기획서를 지울까요? 되돌릴 수 없어요.')) {
          state = defaultState(); saveState(); ensureToday(); render(); updateHeaderStats(); showToast('기록을 모두 지웠어요.');
        }
        break;
    }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t && t.matches && t.matches('[data-plan-field]') && planEdit) {
      var field = t.getAttribute('data-plan-field');
      planEdit.plan[field] = t.value;
      planEdit.plan.updatedAt = new Date().toISOString();
      persistPlan(planEdit.plan);
      updatePlanDynamic();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { var m = $('#recordModal'); if (m && !m.hidden) closeRecord(); }
  });
  window.addEventListener('hashchange', render);
  window.addEventListener('resize', syncPlayLayout);

  /* 테스트·검증용 (화면에는 영향 없음) */
  window.AIPlayDebug = {
    getState: function () { return state; },
    getMaze: function () { return maze; },
    simulate: simulate, countCards: countCards, featureAccuracy: featureAccuracy, thresholdEval: thresholdEval,
    buildPrompt: buildPrompt, minutesForRecord: minutesForRecord, dailyTotalMin: dailyTotalMin,
    TRACK1: TRACK1, TRACK2: TRACK2, TRACK3: TRACK3, TPL: TPL,
    DIRS: DIRS, dirBaseDeg: dirBaseDeg, turnDeltaDeg: turnDeltaDeg,
    addNodeKind: addNodeKind, selectBlock: selectBlock, exitBlock: exitBlock, removeNode: removeNode,
    moveNodeStep: moveNodeStep, moveNodeOut: moveNodeOut, moveNodeInto: moveNodeInto,
    mazeAgain: mazeAgain, resetMazeBoard: resetMazeBoard, clearMazeProgram: clearMazeProgram
  };

  ensureToday();
  updateHeaderStats();
  render();
})();
