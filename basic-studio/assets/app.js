/* 기초 표현 스튜디오 — 화면·상태·저장·학습기록 연동 */
(function () {
  'use strict';

  var DATA = window.STUDIO_DATA;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var PORTFOLIO_URL = 'https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio';
  var INBOX_KEY = 'readingPortfolio.externalInbox.v1';

  var K = {
    days: 'bs.v1.days',
    archive: 'bs.v1.archive',
    lit: 'bs.v1.litLogs',
    records: 'bs.v1.records',
    drafts: 'bs.v1.drafts',
    time: 'bs.v1.time',
    prefs: 'bs.v1.prefs',
    detective: 'bs.v1.detective'
  };

  var STEP_ORDER = ['lit', 'draw', 'hand', 'write'];
  var STEP_META = {
    lit: { key: 'lit', icon: '📖', title: '문해력', color: 'gold', sub: '읽기·요약 5분' },
    draw: { key: 'draw', icon: '🎨', title: '그림', color: 'coral', sub: '기초 그리기 5분' },
    hand: { key: 'hand', icon: '✍️', title: '글씨', color: 'teal', sub: '글씨 연습 5분' },
    write: { key: 'write', icon: '📝', title: '글쓰기', color: 'violet', sub: '글쓰기 5분' },
    detective: { key: 'detective', icon: '🕵️', title: '문장 탐정', color: 'blue', sub: '문장 다듬기 5분' }
  };
  // 4단계 오늘 루틴(STEP_ORDER)과 별개로, 이용시간·학습기록에는 문장 탐정도 함께 담는다
  var ALL_AREAS = STEP_ORDER.concat(['detective']);
  var AREA_LABEL = { lit: '문해력', draw: '그림', hand: '글씨', write: '글쓰기', detective: '문장 탐정' };
  var AREA_ICON = { lit: '📖', draw: '🎨', hand: '✍️', write: '📝', detective: '🕵️' };
  var DRAW_COLORS = ['#2C2C2F', '#D9704F', '#E0A33B', '#4C8A62', '#3F7391', '#7A5CA8', '#D65A7A', '#8B5E3C'];
  var DRAW_SIZES = [{ v: 5, label: '얇게' }, { v: 10, label: '보통' }, { v: 18, label: '굵게' }];
  var HAND_COLORS = ['#33363A', '#2F5D9E', '#B8503F'];
  var HAND_SIZES = [{ v: 6, label: '얇게' }, { v: 11, label: '보통' }, { v: 17, label: '굵게' }];
  var WP = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  var WD_SHORT = ['일', '월', '화', '수', '목', '금', '토'];
  var SCORE_WORD = ['', '아쉬웠어요', '조금 아쉬워요', '괜찮아요', '잘했어요', '아주 잘했어요!'];

  /* ───────────── 기본 도우미 ───────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseKey(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { var r = new Date(d.getFullYear(), d.getMonth(), d.getDate()); r.setDate(r.getDate() + n); return r; }
  function dse(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
  var WEEK_ZERO = dse(new Date(2026, 11, 20));
  function weekNo(d) { return Math.floor((dse(d) - WEEK_ZERO) / 7); }
  function weekStage(d) { return ((weekNo(d) % 4) + 4) % 4; }
  function writeWeekStage(d) { return ((weekNo(d) % 3) + 3) % 3; }
  function fmtKoDate(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + WP[d.getDay()]; }
  function fmtKoDateShort(d) { return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD_SHORT[d.getDay()] + ')'; }
  function fmtTime(ts) {
    var d = new Date(ts);
    var h = d.getHours(); var ampm = h < 12 ? '오전' : '오후'; var hh = h % 12; if (hh === 0) hh = 12;
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ampm + ' ' + hh + ':' + pad2(d.getMinutes());
  }
  function fmtClock(sec) { sec = Math.max(0, Math.floor(sec)); return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }
  function fmtMinutesKo(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m > 0 ? (m + '분 ' + s + '초') : (s + '초');
  }
  function mod(n, m) { return ((n % m) + m) % m; }

  function load(key, fallback) {
    try { var raw = localStorage.getItem(key); if (!raw) return fallback; var v = JSON.parse(raw); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }

  /* ───────────── 저장 상태 ───────────── */
  // 좁은 화면(휴대폰)에서는 손가락으로 쓰기 좋은 큰 칸(5칸 원고지)을 쓴다
  function isNarrowScreen() { return (window.innerWidth || 390) <= 600; }
  var HAND_GRID_PREF_V = 2; // 2026-12: 모바일 기본 칸을 10칸 → 5칸 큰 칸으로 바꾼 버전
  var store = {
    days: load(K.days, {}),
    archive: load(K.archive, []),
    litLogs: load(K.lit, []),
    records: load(K.records, []),
    drafts: load(K.drafts, {}),
    time: load(K.time, {}),
    prefs: load(K.prefs, {}),
    detective: load(K.detective, { sets: {} })
  };
  (function normalizeDetective() {
    if (!store.detective || typeof store.detective !== 'object' || Array.isArray(store.detective)) store.detective = { sets: {} };
    if (!store.detective.sets || typeof store.detective.sets !== 'object') store.detective.sets = {};
  })();
  (function normalizePrefs() {
    var p = store.prefs || {};
    p.draw = p.draw || {};
    if (p.draw.color == null) p.draw.color = DRAW_COLORS[0];
    if (p.draw.size == null) p.draw.size = 10;
    if (p.draw.opacity == null) p.draw.opacity = 60;
    if (p.draw.guideOn == null) p.draw.guideOn = true;
    p.hand = p.hand || {};
    if (p.hand.color == null) p.hand.color = HAND_COLORS[0];
    if (p.hand.size == null) p.hand.size = 11;
    if (p.hand.faint == null) p.hand.faint = true;
    if (p.hand.guideOn == null) p.hand.guideOn = true;
    if (p.hand.gridType == null) p.hand.gridType = isNarrowScreen() ? 'grid5' : 'grid10';
    if (p.hand.gridV !== HAND_GRID_PREF_V) {
      // 예전 버전에서 모바일 기본값(10칸)으로 저장돼 있던 것은 큰 칸(5칸)으로 한 번 옮겨 준다. 이후 직접 고르면 그대로 유지.
      if (isNarrowScreen() && p.hand.gridType === 'grid10') p.hand.gridType = 'grid5';
      p.hand.gridV = HAND_GRID_PREF_V;
    }
    store.prefs = p;
    savePrefs();
  })();
  function savePrefs() { save(K.prefs, store.prefs); }

  var ui = { draw: null, hand: null, write: null, lit: null, archiveTab: 'writing' };
  var boardCache = {};
  var activeBoard = null, activeBoardKey = null;
  var handChecks = {};
  var sheetMode = null; // 'record' | 'writing' 등

  /* ───────────── 날짜별 기록·연속 출석 ───────────── */
  function getDay(dk) {
    var d = store.days[dk] || {};
    return { lit: !!d.lit, draw: !!d.draw, hand: !!d.hand, write: !!d.write };
  }
  function isComplete(dk) {
    var d = getDay(dk);
    return !!(d.lit && d.draw && d.hand && d.write);
  }
  function doneCount(dk) {
    var d = getDay(dk);
    return (d.lit ? 1 : 0) + (d.draw ? 1 : 0) + (d.hand ? 1 : 0) + (d.write ? 1 : 0);
  }
  function setDayStep(step, on, dk) {
    dk = dk || dateKey();
    var d = store.days[dk] || {};
    if (on) d[step] = true; else delete d[step];
    if (Object.keys(d).length === 0) delete store.days[dk]; else store.days[dk] = d;
    save(K.days, store.days);
    updateHeader();
    updateStudyChips();
  }
  function streakInfo() {
    var cur = new Date();
    var todayDone = isComplete(dateKey(cur));
    if (!todayDone) cur = addDays(cur, -1);
    var n = 0;
    while (isComplete(dateKey(cur))) { n++; cur = addDays(cur, -1); }
    var total = Object.keys(store.days).filter(function (k) { return isComplete(k); }).length;
    return { streak: n, todayDone: todayDone, total: total };
  }

  /* ───────────── 오늘의 미션 (날짜로 정해짐) ───────────── */
  function missionFor(date) {
    date = date || new Date();
    var d = dse(date), st = weekStage(date);
    var drawStage = DATA.DRAW_STAGES[st];
    var drawItems = drawStage.items.filter(function (it) { return !it.free; });
    var drawItem = drawItems[mod(d, drawItems.length)];
    var handStage = DATA.HAND_STAGES[st];
    var handLesson = handStage.lessons[mod(d + 1, handStage.lessons.length)];
    var wsi = writeWeekStage(date);
    var wTopics = DATA.WRITE_TOPICS.filter(function (t) { return t.stage === wsi; });
    var topic = wTopics[mod(d, wTopics.length)];
    var lit = DATA.LIT_PASSAGES[mod(d, DATA.LIT_PASSAGES.length)];
    return {
      stageIdx: st,
      draw: { stageIdx: st, stage: drawStage, item: drawItem, index: drawItems.indexOf(drawItem), count: drawItems.length },
      hand: { stageIdx: st, stage: handStage, lesson: handLesson, index: handStage.lessons.indexOf(handLesson) },
      write: { stageIdx: wsi, stage: DATA.WRITE_STAGES[wsi], topic: topic },
      lit: { passage: lit, index: DATA.LIT_PASSAGES.indexOf(lit), count: DATA.LIT_PASSAGES.length }
    };
  }
  function missionHash(step, date) {
    var m = missionFor(date || new Date());
    if (step === 'draw') return '#/draw?stage=' + m.draw.stageIdx + '&ex=' + encodeURIComponent(m.draw.item.id);
    if (step === 'hand') return '#/hand?stage=' + m.hand.stageIdx + '&ls=' + encodeURIComponent(m.hand.lesson.id);
    if (step === 'write') return '#/write?stage=' + m.write.stageIdx + '&topic=' + encodeURIComponent(m.write.topic.id);
    if (step === 'lit') return '#/lit?p=' + encodeURIComponent(m.lit.passage.id);
    return '#/today';
  }

  /* ───────────── 토스트·시트 ───────────── */
  var toastTimer = null;
  function toast(msg) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    wrap.innerHTML = '<div class="toast">' + msg + '</div>';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { wrap.innerHTML = ''; }, 2800);
  }
  function openSheet(title, html, mode) {
    $('#sheetTitle').textContent = title;
    $('#sheetBody').innerHTML = html;
    $('#sheetBackdrop').hidden = false;
    sheetMode = mode || 'general';
    document.body.classList.add('sheet-open');
    var sheet = $('#sheet');
    if (sheet) sheet.scrollTop = 0;
  }
  function closeSheet() {
    $('#sheetBackdrop').hidden = true;
    sheetMode = null;
    document.body.classList.remove('sheet-open');
  }

  /* ───────────── 복사·내려받기 ───────────── */
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function copyText(text) {
    if (!text) { toast('복사할 내용이 없어요.'); return; }
    var done = function () { toast('복사했어요! 붙여넣기 해 보세요.'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () {
        if (fallbackCopy(text)) done(); else toast('복사가 안 돼요. 길게 눌러 직접 복사해 주세요.');
      });
    } else if (fallbackCopy(text)) done();
    else toast('복사가 안 돼요. 길게 눌러 직접 복사해 주세요.');
  }
  function downloadBlob(blob, filename) {
    var a = document.createElement('a');
    var url = URL.createObjectURL(blob);
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { try { a.remove(); } catch (e) {} URL.revokeObjectURL(url); }, 4000);
  }
  function downloadText(filename, text) {
    downloadBlob(new Blob(['\ufeff' + text], { type: 'text/plain;charset=utf-8' }), filename);
  }

  /* ───────────── 자동 이용시간 측정 ───────────── */
  var timeState = { area: null, lastTs: 0, tickId: null, saveTimer: null };
  function todayTime() { return store.time[dateKey()] || {}; }
  function totalTodaySec() {
    var t = todayTime();
    return (t.lit || 0) + (t.draw || 0) + (t.hand || 0) + (t.write || 0) + (t.detective || 0);
  }
  function scheduleTimeSave() {
    if (timeState.saveTimer) return;
    timeState.saveTimer = setTimeout(function () {
      timeState.saveTimer = null;
      save(K.time, store.time);
    }, 2500);
  }
  function saveTimeNow() {
    if (timeState.saveTimer) { clearTimeout(timeState.saveTimer); timeState.saveTimer = null; }
    save(K.time, store.time);
  }
  function flushStudyTime() {
    if (!timeState.area) return;
    var now = Date.now();
    var delta = (now - timeState.lastTs) / 1000;
    timeState.lastTs = now;
    if (delta <= 0) return;
    if (document.visibilityState === 'hidden') return;
    if (delta > 5) delta = 5;
    var dk = dateKey();
    var day = store.time[dk] || (store.time[dk] = { lit: 0, draw: 0, hand: 0, write: 0, detective: 0 });
    day[timeState.area] = (day[timeState.area] || 0) + delta;
    scheduleTimeSave();
  }
  function updateStudyChips() {
    var t = todayTime();
    var total = totalTodaySec();
    var hs = $('#headStudy');
    if (hs) {
      if (timeState.area) { hs.hidden = false; hs.textContent = '⏱ ' + fmtClock(total); }
      else hs.hidden = true;
    }
    var se = $('#studyElapsed');
    if (se) se.textContent = fmtClock(timeState.area ? (t[timeState.area] || 0) : 0);
    var st = $('#studyTotal');
    if (st) st.textContent = fmtClock(total);
    var tt = $('#todayTimeTxt');
    if (tt) tt.textContent = fmtMinutesKo(total);
  }
  function startTimeTicker() {
    if (timeState.tickId) return;
    timeState.tickId = setInterval(function () {
      if (!timeState.area) return;
      if (document.visibilityState === 'hidden') { timeState.lastTs = Date.now(); return; }
      flushStudyTime();
      updateStudyChips();
    }, 1000);
  }
  function enterStudio(area) {
    flushStudyTime();
    timeState.area = area;
    timeState.lastTs = Date.now();
    startTimeTicker();
    updateStudyChips();
  }
  function leaveStudio() {
    if (!timeState.area) { updateStudyChips(); return; }
    flushStudyTime();
    saveTimeNow();
    timeState.area = null;
    if (timeState.tickId) { clearInterval(timeState.tickId); timeState.tickId = null; }
    updateStudyChips();
  }
  function measuredMinutes() { return Math.max(1, Math.ceil(totalTodaySec() / 60)); }
  function todayLitScore() {
    var dk = dateKey();
    var logs = store.litLogs.filter(function (l) { return l.dateKey === dk; });
    if (!logs.length) return null;
    return logs[logs.length - 1].score;
  }

  /* ───────────── 상단 헤더 ───────────── */
  function updateHeader() {
    var s = streakInfo();
    var el = $('#headStreak');
    if (el) {
      if (s.streak > 0) { el.hidden = false; el.innerHTML = '<span aria-hidden="true">🔥</span> 연속 ' + s.streak + '일'; }
      else el.hidden = true;
    }
    updateStudyChips();
  }

  /* ───────────── 5분 루틴 타이머 ───────────── */
  var rt = { step: null, remaining: 300, running: false, endsAt: 0, id: null, expired: false };
  function stopRtId() { if (rt.id) { clearInterval(rt.id); rt.id = null; } }
  function renderTimerBar() {
    var bar = $('#timerBar');
    if (!bar) return;
    if (!rt.step) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    var meta = STEP_META[rt.step];
    if (rt.expired) {
      bar.innerHTML = '<div class="tb-inner is-expired"><span class="tb-label">⏰ ' + meta.icon + ' ' + meta.title + ' 5분 끝! 잘했어요</span>' +
        '<span class="tb-actions"><button type="button" class="tb-btn primary" data-rt="done">다 했어요 ✓</button><button type="button" class="tb-btn" data-rt="close">닫기</button></span></div>';
    } else {
      bar.innerHTML = '<div class="tb-inner"><span class="tb-ico" aria-hidden="true">' + meta.icon + '</span>' +
        '<span class="tb-label">' + meta.title + ' 5분</span><span class="tb-time" id="rtTime">' + fmtClock(rt.remaining) + '</span>' +
        '<span class="tb-actions"><button type="button" class="tb-btn" data-rt="toggle" aria-label="' + (rt.running ? '일시정지' : '계속') + '">' + (rt.running ? '⏸' : '▶') + '</button>' +
        '<button type="button" class="tb-btn" data-rt="close" aria-label="그만하기">✕</button></span></div>';
    }
  }
  function rtTick() {
    if (!rt.step || !rt.running) return;
    var left = Math.max(0, Math.ceil((rt.endsAt - Date.now()) / 1000));
    rt.remaining = left;
    var el = $('#rtTime');
    if (el) el.textContent = fmtClock(left);
    if (left <= 0) {
      rt.running = false; rt.expired = true; stopRtId();
      renderTimerBar();
      if (navigator.vibrate) { try { navigator.vibrate(120); } catch (e) {} }
    }
  }
  function startRoutineTimer(step, go) {
    stopRtId();
    rt.step = step; rt.remaining = 300; rt.running = true; rt.expired = false;
    rt.endsAt = Date.now() + 300000;
    rt.id = setInterval(rtTick, 250);
    renderTimerBar();
    if (go) navigate(missionHash(step));
  }
  function bindTimerBar() {
    var bar = $('#timerBar');
    if (!bar) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-rt]');
      if (!btn) return;
      var act = btn.getAttribute('data-rt');
      if (act === 'toggle') {
        if (rt.running) {
          rt.remaining = Math.max(0, Math.ceil((rt.endsAt - Date.now()) / 1000));
          rt.running = false; stopRtId();
        } else {
          rt.endsAt = Date.now() + rt.remaining * 1000;
          rt.running = true; rt.id = setInterval(rtTick, 250);
        }
        renderTimerBar();
      } else if (act === 'close') {
        stopRtId(); rt.step = null; rt.running = false; rt.expired = false; renderTimerBar();
      } else if (act === 'done') {
        var step = rt.step;
        setDayStep(step, true);
        stopRtId(); rt.step = null; rt.running = false; rt.expired = false; renderTimerBar();
        toast(STEP_META[step].icon + ' ' + STEP_META[step].title + ' 완료! 오늘 기록에 체크했어요.');
        if (parseHash().path === 'today') render();
      }
    });
  }

  /* ───────────── 라우팅 ───────────── */
  function parseHash() {
    var raw = (location.hash || '').replace(/^#\/?/, '');
    if (!raw) return { path: 'today', params: {} };
    var qi = raw.indexOf('?');
    var path = qi >= 0 ? raw.slice(0, qi) : raw;
    var params = {};
    if (qi >= 0) {
      var sp = new URLSearchParams(raw.slice(qi + 1));
      sp.forEach(function (v, k) { params[k] = v; });
    }
    return { path: path || 'today', params: params };
  }
  function navigate(hash) {
    if (location.hash === hash) render();
    else location.hash = hash;
  }
  function setActiveNav(path) {
    var key = path === 'today' ? 'today' : path;
    $$('#bottomNav a').forEach(function (a) {
      var on = a.getAttribute('data-tab') === key;
      a.classList.toggle('is-on', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ───────────── 공통 조각 ───────────── */
  function studyBarHtml(area) {
    return '<div class="study-bar" id="studyBar">' +
      '<div class="study-clock" aria-live="off"><span class="live-dot" aria-hidden="true"></span>' +
      '<span>이 화면 <b id="studyElapsed">00:00</b></span><span class="sep">·</span>' +
      '<span>오늘 총 <b id="studyTotal">00:00</b></span></div>' +
      '<button type="button" class="btn primary small" data-open-record="' + area + '">📝 학습기록하기</button></div>';
  }
  function prevNextHtml(prevAttrs, nextAttrs, label) {
    return '<div class="board-nav"><button type="button" class="btn soft" ' + prevAttrs + '>← 이전</button>' +
      '<span class="board-nav-label">' + label + '</span>' +
      '<button type="button" class="btn soft" ' + nextAttrs + '>다음 →</button></div>';
  }
  function twoStepClear(btn, onConfirm, normalLabel) {
    var armed = false, timer = null;
    btn.addEventListener('click', function () {
      if (!armed) {
        armed = true;
        btn.classList.add('is-armed');
        btn.textContent = '정말 비울까요?';
        timer = setTimeout(function () { armed = false; btn.classList.remove('is-armed'); btn.textContent = normalLabel; }, 3000);
      } else {
        clearTimeout(timer); armed = false; btn.classList.remove('is-armed'); btn.textContent = normalLabel;
        onConfirm();
      }
    });
  }

  /* ═════════════════════════════════════════
     오늘 (15분 기초 루틴 + 문해력)
  ═════════════════════════════════════════ */
  function renderToday() {
    var now = new Date();
    var dk = dateKey(now);
    var mission = missionFor(now);
    var day = getDay(dk);
    var done = doneCount(dk);
    var info = streakInfo();
    var st = mission.stageIdx;
    var missionTitles = {
      lit: mission.lit.passage.area + ' · ' + mission.lit.passage.title,
      draw: mission.draw.stage.num + ' · ' + mission.draw.item.name,
      hand: mission.hand.stage.num + ' · ' + mission.hand.lesson.title,
      write: mission.write.stage.num + ' · ' + mission.write.topic.text
    };

    // 최근 7일 점
    var dots = '';
    for (var i = 6; i >= 0; i--) {
      var d = addDays(now, -i);
      var k = dateKey(d);
      var c = isComplete(k), dc = doneCount(k), today = i === 0;
      var cls = 'wd' + (c ? ' is-complete' : (dc > 0 ? ' is-partial' : '')) + (today ? ' is-today' : '');
      dots += '<div class="' + cls + '"><span class="wd-day">' + WD_SHORT[d.getDay()] + '</span>' +
        '<span class="wd-dot" aria-label="' + esc(fmtKoDate(d)) + (c ? ' 완료' : (dc > 0 ? ' ' + dc + '개 완료' : ' 기록 없음')) + '">' +
        (c ? '✓' : (dc > 0 ? dc + '' : '')) + '</span></div>';
    }

    var cards = '';
    STEP_ORDER.forEach(function (key) {
      var meta = STEP_META[key];
      var isDone = day[key];
      cards += '<article class="step-card tone-' + meta.color + (isDone ? ' is-done' : '') + '" data-step-card="' + key + '">' +
        '<div class="step-main">' +
        '<span class="step-ico" aria-hidden="true">' + meta.icon + '</span>' +
        '<div class="step-text"><h3>' + meta.title + ' <small>' + meta.sub + '</small></h3>' +
        '<p class="step-mission">' + esc(missionTitles[key]) + '</p></div>' +
        '<button type="button" class="step-check" data-step-check="' + key + '" aria-pressed="' + (isDone ? 'true' : 'false') + '" aria-label="' + meta.title + ' 완료 표시">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg></button>' +
        '</div>' +
        '<div class="step-foot"><button type="button" class="btn soft step-start" data-step-start="' + key + '">▶ 5분 시작하기</button>' +
        '<span class="step-state">' + (isDone ? '오늘 완료 ✓' : '아직이에요') + '</span></div>' +
        '</article>';
    });

    var completedBanner = (done === 4)
      ? '<div class="complete-banner" id="completeBanner"><span class="stamp" aria-hidden="true">완료</span><div><strong>오늘의 기초 루틴 완성!</strong><p>문해력·그림·글씨·글쓰기를 모두 해냈어요. 기특해요!</p></div></div>'
      : '';

    var completedAreas = STEP_ORDER.filter(function (k) { return day[k]; });
    var areasTxt = completedAreas.length ? completedAreas.map(function (k) { return AREA_ICON[k] + ' ' + AREA_LABEL[k]; }).join(' · ') : '아직 없어요';

    var html = '<section class="page page-today">' +
      '<div class="today-hero">' +
      '<div class="hero-top"><span class="hero-date">' + fmtKoDate(now) + '</span>' +
      '<span class="hero-week">이번 주 목표 · ' + DATA.DRAW_STAGES[st].num + '부터 차근차근</span></div>' +
      '<h1>오늘의 기초 루틴</h1>' +
      '<p class="hero-sub">그림 5분 · 글씨 5분 · 글쓰기 5분 <span class="plus-lit">+ 문해력 5분</span></p>' +
      '<div class="hero-row">' +
      '<div class="streak-box"><span class="flame" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24"><path d="M12 2.5c.8 3.3-2.3 4.8-2.3 8 0 1.5 1.1 2.6 2.3 2.6 1.5 0 2.4-1.2 2.4-2.7 0-1-.4-1.9-.9-2.7 2.6 1.2 4.7 3.8 4.7 7.1 0 3.7-2.8 6.2-6.2 6.2s-6.2-2.5-6.2-6.2c0-4.2 3-6.6 6.2-12.3z"/></svg></span>' +
      '<div class="streak-num"><strong id="streakNum">' + info.streak + '</strong><span>일 연속</span></div>' +
      '<small>' + (info.todayDone ? '오늘도 해냈어요!' : (info.streak > 0 ? '오늘까지 하면 ' + (info.streak + 1) + '일!' : '오늘 첫 도장을 찍어 보세요')) + '</small></div>' +
      '<div class="week-dots" aria-label="최근 7일 출석">' + dots + '</div>' +
      '</div></div>' +

      completedBanner +

      '<div class="routine-head"><h2>오늘의 5분 × 4</h2><span class="routine-count' + (done === 4 ? ' is-full' : '') + '" id="routineCount">' + done + ' / 4 완료</span></div>' +
      '<div class="step-grid">' + cards + '</div>' +

      detectiveTeaserHtml(now) +

      '<div class="card finish-card">' +
      '<div class="finish-text"><strong>오늘 학습 마무리</strong>' +
      '<p>오늘 이용 시간 <b id="todayTimeTxt">' + fmtMinutesKo(totalTodaySec()) + '</b></p>' +
      '<p class="finish-areas">완료한 영역: ' + areasTxt + '</p></div>' +
      '<button type="button" class="btn primary" data-open-record="today">📝 학습기록하기</button>' +
      '</div>' +

      '<div class="card how-card"><h3>이렇게 이어가요</h3><ul>' +
      '<li><b>5분만!</b> 타이머가 울리면 멈춰도 괜찮아요. 조금씩 매일이 제일 좋아요.</li>' +
      '<li><b>그림</b>은 가이드를 따라 그린 뒤 <b>가이드를 끄고</b> 한 번 더 그려요.</li>' +
      '<li><b>글씨</b>는 흐린 글자를 따라 쓴 뒤 <b>흐린 글자를 끄고</b> 써 봐요.</li>' +
      '<li>오늘 쓴 글과 요약은 <b>보관함</b>에 차곡차곡 쌓여요.</li>' +
      '<li><b>문장 탐정</b>은 어색한 문장을 찾아 고치는 게임이에요. 사건 파일 하나(5문제)면 충분해요.</li>' +
      '</ul></div>' +
      '</section>';

    $('#view').innerHTML = html;
    $$('#view [data-step-check]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var step = btn.getAttribute('data-step-check');
        var on = !getDay(dateKey())[step];
        setDayStep(step, on);
        if (on && isComplete(dateKey())) {
          var si = streakInfo();
          toast('🎉 오늘의 기초 루틴 완성! ' + si.streak + '일 연속이에요!');
        }
        render();
      });
    });
    $$('#view [data-step-start]').forEach(function (btn) {
      btn.addEventListener('click', function () { startRoutineTimer(btn.getAttribute('data-step-start'), true); });
    });
    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal(''); }); });
    $$('#view [data-det-go]').forEach(function (b) {
      b.addEventListener('click', function () { navigate('#/detective?set=' + encodeURIComponent(b.getAttribute('data-det-go'))); });
    });
    if (done === 4) {
      var banner = $('#completeBanner');
      if (banner && !banner.dataset.seen) banner.dataset.seen = '1';
    }
  }

  /* ═════════════════════════════════════════
     🎨 그림 그리기 기초
  ═════════════════════════════════════════ */
  function defaultDrawForStage(stageIdx) {
    var stage = DATA.DRAW_STAGES[stageIdx];
    var items = stage.items.filter(function (it) { return !it.free; });
    return items[mod(dse(new Date()), items.length)].id;
  }
  function renderDraw(params) {
    var stages = DATA.DRAW_STAGES;
    if (!ui.draw) {
      var m = missionFor(new Date());
      ui.draw = { stage: m.draw.stageIdx, exId: m.draw.item.id };
    }
    if (params.stage != null && stages[+params.stage]) {
      ui.draw.stage = +params.stage;
      if (!params.ex) ui.draw.exId = defaultDrawForStage(ui.draw.stage);
    }
    if (params.ex) ui.draw.exId = params.ex;
    var si = ui.draw.stage = Math.min(stages.length - 1, Math.max(0, ui.draw.stage));
    var stage = stages[si];
    var items = stage.items;
    var item = items.filter(function (it) { return it.id === ui.draw.exId; })[0] || items[0];
    ui.draw.exId = item.id;
    var idx = items.indexOf(item);
    var prefs = store.prefs.draw;

    var html = '<section class="page page-draw tone-coral">' +
      '<div class="page-head"><div><span class="eyebrow">🎨 그림 그리기 기초</span>' +
      '<h1>' + stage.num + ' · ' + stage.title + '</h1>' +
      '<p>' + stage.sub + ' — 가이드를 따라 그린 뒤, 가이드를 끄고 한 번 더 그려 보세요.</p></div></div>' +
      studyBarHtml('draw') +
      '<div class="seg stage-tabs" role="tablist" aria-label="그림 단계">' +
      stages.map(function (s, i) {
        return '<button type="button" role="tab" class="seg-btn' + (i === si ? ' is-on' : '') + '" data-draw-stage="' + i + '" aria-selected="' + (i === si) + '">' +
          '<b>' + s.num + '</b><span>' + s.title + '</span></button>';
      }).join('') + '</div>' +
      '<div class="chip-row" id="drawExChips" role="tablist" aria-label="연습 문제">' +
      items.map(function (it, i) {
        return '<button type="button" class="chip' + (it.id === item.id ? ' is-on' : '') + '" data-draw-ex="' + it.id + '">' + esc(it.name) + '</button>';
      }).join('') + '</div>' +

      '<div class="card mission-card">' +
      '<div class="mc-top"><span class="mc-badge">' + (idx + 1) + ' / ' + items.length + '</span>' +
      '<h2>' + esc(item.name) + '</h2></div>' +
      '<p class="mc-tip">' + esc(item.tip) + '</p></div>' +

      '<div class="card tool-card">' +
      '<div class="tool-row">' +
      '<div class="seg size-seg" role="group" aria-label="붓 굵기">' +
      DRAW_SIZES.map(function (s) {
        return '<button type="button" class="size-btn' + (prefs.size === s.v ? ' is-on' : '') + '" data-size="' + s.v + '" aria-label="' + s.label + ' 굵기">' +
          '<span class="size-dot" style="width:' + (4 + s.v * 0.62) + 'px;height:' + (4 + s.v * 0.62) + 'px"></span></button>';
      }).join('') + '</div>' +
      '<div class="swatches" role="group" aria-label="색깔">' +
      DRAW_COLORS.map(function (c) {
        return '<button type="button" class="swatch' + (prefs.color === c ? ' is-on' : '') + '" data-color="' + c + '" style="--sw:' + c + '" aria-label="색 ' + c + '"></button>';
      }).join('') + '</div>' +
      '<button type="button" class="tool-btn eraser-btn" id="drawEraser" aria-pressed="false">🧽 지우개</button>' +
      '</div>' +
      '<div class="tool-row">' +
      '<button type="button" class="tool-btn" id="drawUndo" disabled>↶ 되돌리기</button>' +
      '<button type="button" class="tool-btn" id="drawClear">🗑 전체 지우기</button>' +
      (item.guide ? '<button type="button" class="tool-btn guide-toggle' + (prefs.guideOn ? ' is-on' : '') + '" id="drawGuideToggle" aria-pressed="' + prefs.guideOn + '">' + (prefs.guideOn ? '🙈 가이드 끄고 그려보기' : '👁 가이드 다시 보기') + '</button>' : '<span class="tool-note">자유롭게 그려 보세요</span>') +
      '<button type="button" class="tool-btn save-btn" id="drawSave">💾 PNG로 저장</button>' +
      '</div>' +
      (item.guide ? '<div class="tool-row guide-row">' +
        '<label class="opacity-label" for="drawOpacity">가이드 진하기</label>' +
        '<input type="range" id="drawOpacity" class="range" min="15" max="100" step="5" value="' + prefs.opacity + '" aria-label="가이드 투명도">' +
        '<output id="drawOpacityOut" class="opacity-out">' + prefs.opacity + '%</output></div>' : '') +
      '</div>' +

      '<div class="board-wrap board-square" id="drawWrap">' +
      '<canvas id="drawGuide" class="board-canvas guide-canvas" aria-hidden="true"></canvas>' +
      '<canvas id="drawCanvas" class="board-canvas sketch-canvas" aria-label="그림 그리는 곳"></canvas>' +
      '<div class="board-hint" id="drawHint">' + (item.guide ? '손가락이나 애플펜슬로 가이드를 따라 그려 보세요' : '손가락이나 애플펜슬로 자유롭게 그려 보세요') + '</div>' +
      '</div>' +
      prevNextHtml('data-draw-prev="1"', 'data-draw-next="1"', stage.num + ' · ' + (idx + 1) + ' / ' + items.length) +
      '</section>';

    $('#view').innerHTML = html;

    // 보드 만들기
    var wrap = $('#drawWrap');
    var guideCanvas = $('#drawGuide');
    var drawCanvas = $('#drawCanvas');
    var boardGuideFn = null;
    if (item.guide) {
      boardGuideFn = function (g, w, h) { item.guide(g, w, h, DATA.makeGuideKit(g, w, h)); };
    }
    var boardKey = 'draw:' + item.id;
    activeBoardKey = boardKey;
    var board = new SketchBoard({
      wrap: wrap, guideCanvas: guideCanvas, drawCanvas: drawCanvas,
      emptyHint: $('#drawHint'),
      onUndoAvailability: function (n) { var u = $('#drawUndo'); if (u) u.disabled = n === 0; }
    });
    activeBoard = board;
    board.tool = 'pen'; board.color = prefs.color; board.size = prefs.size;
    board.guideAlpha = prefs.opacity / 100;
    board.setGuide(boardGuideFn, prefs.opacity / 100, prefs.guideOn);
    guideCanvas.style.opacity = (prefs.opacity / 100);
    board.setGuideOn(prefs.guideOn);
    if (boardCache[boardKey]) board.setStrokes(boardCache[boardKey]);

    // 단계·문제 이동
    $$('#view [data-draw-stage]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-draw-stage');
        navigate('#/draw?stage=' + i + '&ex=' + encodeURIComponent(defaultDrawForStage(i)));
      });
    });
    $$('#view [data-draw-ex]').forEach(function (b) {
      b.addEventListener('click', function () {
        navigate('#/draw?stage=' + si + '&ex=' + encodeURIComponent(b.getAttribute('data-draw-ex')));
      });
    });
    function goOffset(delta) {
      var i = idx + delta;
      if (i < 0) {
        if (si === 0) { navigate('#/draw?stage=0&ex=' + encodeURIComponent(items[items.length - 1].id)); }
        else { var ps = stages[si - 1]; var pit = ps.items[ps.items.length - 1]; navigate('#/draw?stage=' + (si - 1) + '&ex=' + encodeURIComponent(pit.id)); }
      } else if (i >= items.length) {
        if (si < stages.length - 1) { navigate('#/draw?stage=' + (si + 1) + '&ex=' + encodeURIComponent(stages[si + 1].items[0].id)); }
        else navigate('#/draw?stage=0&ex=' + encodeURIComponent(items[0].id));
      } else navigate('#/draw?stage=' + si + '&ex=' + encodeURIComponent(items[i].id));
    }
    var prevBtn = $('#view [data-draw-prev]'); if (prevBtn) prevBtn.addEventListener('click', function () { goOffset(-1); });
    var nextBtn = $('#view [data-draw-next]'); if (nextBtn) nextBtn.addEventListener('click', function () { goOffset(1); });

    // 도구
    $$('#view [data-size]').forEach(function (b) {
      b.addEventListener('click', function () {
        prefs.size = +b.getAttribute('data-size'); board.size = prefs.size; savePrefs();
        $$('#view [data-size]').forEach(function (x) { x.classList.toggle('is-on', +x.getAttribute('data-size') === prefs.size); });
      });
    });
    $$('#view [data-color]').forEach(function (b) {
      b.addEventListener('click', function () {
        prefs.color = b.getAttribute('data-color'); board.color = prefs.color; board.tool = 'pen';
        var er = $('#drawEraser'); if (er) { er.classList.remove('is-on'); er.setAttribute('aria-pressed', 'false'); }
        savePrefs();
        $$('#view [data-color]').forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-color') === prefs.color); });
      });
    });
    var eraserBtn = $('#drawEraser');
    if (eraserBtn) eraserBtn.addEventListener('click', function () {
      board.tool = board.tool === 'eraser' ? 'pen' : 'eraser';
      var on = board.tool === 'eraser';
      eraserBtn.classList.toggle('is-on', on);
      eraserBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      eraserBtn.textContent = on ? '🧽 지우개 (켜짐)' : '🧽 지우개';
    });
    var undoBtn = $('#drawUndo');
    if (undoBtn) undoBtn.addEventListener('click', function () { board.undo(); });
    var clearBtn = $('#drawClear');
    if (clearBtn) twoStepClear(clearBtn, function () { board.clear(); toast('그림을 다 지웠어요.'); }, '🗑 전체 지우기');
    var gt = $('#drawGuideToggle');
    if (gt) gt.addEventListener('click', function () {
      prefs.guideOn = !prefs.guideOn; savePrefs();
      board.setGuideOn(prefs.guideOn);
      gt.classList.toggle('is-on', prefs.guideOn);
      gt.setAttribute('aria-pressed', prefs.guideOn ? 'true' : 'false');
      gt.textContent = prefs.guideOn ? '🙈 가이드 끄고 그려보기' : '👁 가이드 다시 보기';
      toast(prefs.guideOn ? '가이드를 켰어요.' : '가이드를 껐어요. 기억하며 그려 보세요!');
    });
    var op = $('#drawOpacity');
    if (op) op.addEventListener('input', function () {
      prefs.opacity = +op.value;
      guideCanvas.style.opacity = (prefs.opacity / 100);
      board.guideAlpha = prefs.opacity / 100;
      var out = $('#drawOpacityOut'); if (out) out.textContent = prefs.opacity + '%';
      savePrefs();
    });
    var saveBtn = $('#drawSave');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      if (board.isEmpty()) { toast('먼저 그림을 그려 보세요!'); return; }
      var fname = '그림연습_' + stage.num + '_' + item.name.replace(/\s+/g, '_') + '_' + dateKey() + '.png';
      board.exportPNG(fname);
      var wasDone = getDay(dateKey()).draw;
      setDayStep('draw', true);
      toast('💾 PNG로 저장했어요!' + (wasDone ? '' : ' 오늘 그림 5분 도장도 찍었어요.'));
    });
    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal('draw'); }); });
  }

  /* ═════════════════════════════════════════
     ✍️ 글씨 쓰기 기초
  ═════════════════════════════════════════ */
  function gridById(id) { return DATA.GRID_TYPES.filter(function (g) { return g.id === id; })[0] || DATA.GRID_TYPES[0]; }
  function renderHand(params) {
    var stages = DATA.HAND_STAGES;
    if (!ui.hand) {
      var m = missionFor(new Date());
      ui.hand = { stage: m.hand.stageIdx, lessonId: m.hand.lesson.id, grid: store.prefs.hand.gridType };
    }
    if (params.stage != null && stages[+params.stage]) {
      ui.hand.stage = +params.stage;
      if (!params.ls) ui.hand.lessonId = stages[ui.hand.stage].lessons[0].id;
    }
    if (params.ls) ui.hand.lessonId = params.ls;
    if (params.grid && DATA.GRID_TYPES.some(function (g) { return g.id === params.grid; })) {
      ui.hand.grid = params.grid; store.prefs.hand.gridType = params.grid; savePrefs();
    }
    var si = ui.hand.stage = Math.min(stages.length - 1, Math.max(0, ui.hand.stage));
    var stage = stages[si];
    var lessons = stage.lessons;
    var lesson = lessons.filter(function (l) { return l.id === ui.hand.lessonId; })[0] || lessons[0];
    ui.hand.lessonId = lesson.id;
    var idx = lessons.indexOf(lesson);
    var grid = gridById(store.prefs.hand.gridType || (isNarrowScreen() ? 'grid5' : 'grid10'));
    var prefs = store.prefs.hand;
    var rowsText = DATA.buildHandRows(lesson, grid.cols, grid.rows);
    var checks = handChecks[lesson.id] || [false, false, false, false];

    var html = '<section class="page page-hand tone-teal">' +
      '<div class="page-head"><div><span class="eyebrow">✍️ 글씨 쓰기 기초</span>' +
      '<h1>' + stage.num + ' · ' + stage.title + '</h1>' +
      '<p>' + stage.sub + ' — 흐린 글자를 따라 쓴 뒤, 흐린 글자를 끄고 한 번 더 써 보세요.</p></div></div>' +
      studyBarHtml('hand') +
      '<div class="seg stage-tabs" role="tablist" aria-label="글씨 단계">' +
      stages.map(function (s, i) {
        return '<button type="button" role="tab" class="seg-btn' + (i === si ? ' is-on' : '') + '" data-hand-stage="' + i + '" aria-selected="' + (i === si) + '">' +
          '<b>' + s.num + '</b><span>' + (s.short || s.title) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="chip-row" id="handLessonChips" role="tablist" aria-label="글씨 연습">' +
      lessons.map(function (l) {
        return '<button type="button" class="chip' + (l.id === lesson.id ? ' is-on' : '') + '" data-hand-lesson="' + l.id + '">' + esc(l.title) + '</button>';
      }).join('') + '</div>' +

      '<div class="card mission-card">' +
      '<div class="mc-top"><span class="mc-badge">' + (idx + 1) + ' / ' + lessons.length + '</span>' +
      '<h2>' + esc(lesson.title) + '</h2></div>' +
      '<p class="mc-tip">' + esc(lesson.tip) + '</p></div>' +

      '<div class="card tool-card hand-tools">' +
      '<div class="tool-row">' +
      '<div class="seg grid-seg" role="group" aria-label="연습판 종류">' +
      DATA.GRID_TYPES.map(function (g) {
        return '<button type="button" class="grid-btn' + (g.id === grid.id ? ' is-on' : '') + '" data-grid="' + g.id + '">' + g.label + '</button>';
      }).join('') + '</div>' +
      '</div>' +
      (isNarrowScreen() && grid.id !== 'grid5' ? '<p class="grid-tip">손가락으로 쓰기 편한 <b>5칸 원고지</b>가 큰 칸이에요.</p>' : '') +
      '<div class="tool-row">' +
      '<div class="seg size-seg" role="group" aria-label="펜 굵기">' +
      HAND_SIZES.map(function (s) {
        return '<button type="button" class="size-btn' + (prefs.size === s.v ? ' is-on' : '') + '" data-size="' + s.v + '" aria-label="' + s.label + ' 굵기">' +
          '<span class="size-dot" style="width:' + (4 + s.v * 0.62) + 'px;height:' + (4 + s.v * 0.62) + 'px"></span></button>';
      }).join('') + '</div>' +
      '<div class="swatches swatches-hand" role="group" aria-label="펜 색">' +
      HAND_COLORS.map(function (c) {
        return '<button type="button" class="swatch' + (prefs.color === c ? ' is-on' : '') + '" data-color="' + c + '" style="--sw:' + c + '" aria-label="색 ' + c + '"></button>';
      }).join('') + '</div>' +
      '<button type="button" class="tool-btn eraser-btn" id="handEraser" aria-pressed="false">🧽 지우개</button>' +
      '</div>' +
      '<div class="tool-row">' +
      '<button type="button" class="tool-btn" id="handUndo" disabled>↶ 되돌리기</button>' +
      '<button type="button" class="tool-btn" id="handClear">🗑 전체 지우기</button>' +
      '<button type="button" class="tool-btn guide-toggle' + (prefs.faint ? ' is-on' : '') + '" id="handFaint" aria-pressed="' + prefs.faint + '">' + (prefs.faint ? '🙈 흐린 글자 끄기' : '👁 흐린 글자 보기') + '</button>' +
      '<button type="button" class="tool-btn guide-toggle' + (prefs.guideOn ? ' is-on' : '') + '" id="handGuideToggle" aria-pressed="' + prefs.guideOn + '">' + (prefs.guideOn ? '🙈 격자 가이드 끄기' : '👁 격자 가이드 보기') + '</button>' +
      '<button type="button" class="tool-btn save-btn" id="handSave">💾 PNG로 저장</button>' +
      '</div></div>' +

      '<div class="board-wrap board-hand" id="handWrap" style="aspect-ratio:' + (grid.cols / grid.rows) + '">' +
      '<canvas id="handGuide" class="board-canvas guide-canvas" aria-hidden="true"></canvas>' +
      '<canvas id="handDraw" class="board-canvas sketch-canvas" aria-label="글씨 쓰는 곳"></canvas>' +
      '<div class="board-hint" id="handHint">손가락이나 애플펜슬로 흐린 글자를 따라 써 보세요</div>' +
      '</div>' +
      prevNextHtml('data-hand-prev="1"', 'data-hand-next="1"', stage.num + ' · ' + (idx + 1) + ' / ' + lessons.length) +

      '<div class="card check-card"><h3>또박또박 체크리스트</h3>' +
      '<div class="check-list">' +
      DATA.HAND_CHECKLIST.map(function (txt, i) {
        return '<label class="check-item"><input type="checkbox" data-hand-check="' + i + '"' + (checks[i] ? ' checked' : '') + '><span class="check-box" aria-hidden="true"></span><span>' + esc(txt) + '</span></label>';
      }).join('') + '</div>' +
      '<p class="check-msg" id="handCheckMsg" hidden>또박또박 완성! 스스로 칭찬해 주세요.</p></div>' +
      '</section>';

    $('#view').innerHTML = html;

    var wrap = $('#handWrap'), guideCanvas = $('#handGuide'), drawCanvas = $('#handDraw');
    var boardGuideFn = function (g, w, h) {
      DATA.drawHandSheet(g, w, h, { cols: grid.cols, rows: grid.rows, gridType: grid.id, rowsText: rowsText, showModel: prefs.faint });
    };
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    if (typeof window.devicePixelRatio !== 'number') dpr = 1;
    var boardKey = 'hand:' + lesson.id + ':' + grid.id;
    activeBoardKey = boardKey;
    var board = new SketchBoard({
      wrap: wrap, guideCanvas: guideCanvas, drawCanvas: drawCanvas,
      emptyHint: $('#handHint'),
      onUndoAvailability: function (n) { var u = $('#handUndo'); if (u) u.disabled = n === 0; }
    });
    activeBoard = board;
    board.tool = 'pen'; board.color = prefs.color; board.size = prefs.size; board.eraserMult = 2.6;
    board.guideAlpha = 1;
    board.setGuide(boardGuideFn, 1, prefs.guideOn);
    board.setGuideOn(prefs.guideOn);
    if (boardCache[boardKey]) board.setStrokes(boardCache[boardKey]);

    $$('#view [data-hand-stage]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-hand-stage');
        navigate('#/hand?stage=' + i + '&ls=' + encodeURIComponent(stages[i].lessons[0].id) + '&grid=' + grid.id);
      });
    });
    $$('#view [data-hand-lesson]').forEach(function (b) {
      b.addEventListener('click', function () {
        navigate('#/hand?stage=' + si + '&ls=' + encodeURIComponent(b.getAttribute('data-hand-lesson')) + '&grid=' + grid.id);
      });
    });
    $$('#view [data-grid]').forEach(function (b) {
      b.addEventListener('click', function () {
        navigate('#/hand?stage=' + si + '&ls=' + encodeURIComponent(lesson.id) + '&grid=' + b.getAttribute('data-grid'));
      });
    });
    function goOffset(delta) {
      var i = idx + delta;
      var gq = '&grid=' + grid.id;
      if (i < 0) {
        if (si === 0) navigate('#/hand?stage=0&ls=' + encodeURIComponent(lessons[lessons.length - 1].id) + gq);
        else { var pl = stages[si - 1]; navigate('#/hand?stage=' + (si - 1) + '&ls=' + encodeURIComponent(pl.lessons[pl.lessons.length - 1].id) + gq); }
      } else if (i >= lessons.length) {
        if (si < stages.length - 1) navigate('#/hand?stage=' + (si + 1) + '&ls=' + encodeURIComponent(stages[si + 1].lessons[0].id) + gq);
        else navigate('#/hand?stage=0&ls=' + encodeURIComponent(lessons[0].id) + gq);
      } else navigate('#/hand?stage=' + si + '&ls=' + encodeURIComponent(lessons[i].id) + gq);
    }
    var pv = $('#view [data-hand-prev]'); if (pv) pv.addEventListener('click', function () { goOffset(-1); });
    var nx = $('#view [data-hand-next]'); if (nx) nx.addEventListener('click', function () { goOffset(1); });

    $$('#view [data-size]').forEach(function (b) {
      b.addEventListener('click', function () {
        prefs.size = +b.getAttribute('data-size'); board.size = prefs.size; savePrefs();
        $$('#view [data-size]').forEach(function (x) { x.classList.toggle('is-on', +x.getAttribute('data-size') === prefs.size); });
      });
    });
    $$('#view [data-color]').forEach(function (b) {
      b.addEventListener('click', function () {
        prefs.color = b.getAttribute('data-color'); board.color = prefs.color; board.tool = 'pen';
        var er = $('#handEraser'); if (er) { er.classList.remove('is-on'); er.setAttribute('aria-pressed', 'false'); er.textContent = '🧽 지우개'; }
        savePrefs();
        $$('#view [data-color]').forEach(function (x) { x.classList.toggle('is-on', x.getAttribute('data-color') === prefs.color); });
      });
    });
    var eraserBtn = $('#handEraser');
    if (eraserBtn) eraserBtn.addEventListener('click', function () {
      board.tool = board.tool === 'eraser' ? 'pen' : 'eraser';
      var on = board.tool === 'eraser';
      eraserBtn.classList.toggle('is-on', on);
      eraserBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      eraserBtn.textContent = on ? '🧽 지우개 (켜짐)' : '🧽 지우개';
    });
    var undoBtn = $('#handUndo');
    if (undoBtn) undoBtn.addEventListener('click', function () { board.undo(); });
    var clearBtn = $('#handClear');
    if (clearBtn) twoStepClear(clearBtn, function () { board.clear(); toast('글씨를 다 지웠어요.'); }, '🗑 전체 지우기');
    var faintBtn = $('#handFaint');
    if (faintBtn) faintBtn.addEventListener('click', function () {
      prefs.faint = !prefs.faint; savePrefs();
      board.drawGuideNow();
      faintBtn.classList.toggle('is-on', prefs.faint);
      faintBtn.setAttribute('aria-pressed', prefs.faint ? 'true' : 'false');
      faintBtn.textContent = prefs.faint ? '🙈 흐린 글자 끄기' : '👁 흐린 글자 보기';
      toast(prefs.faint ? '흐린 글자를 다시 보여 줘요.' : '흐린 글자를 껐어요. 기억하며 써 보세요!');
    });
    var gt = $('#handGuideToggle');
    if (gt) gt.addEventListener('click', function () {
      prefs.guideOn = !prefs.guideOn; savePrefs();
      board.setGuideOn(prefs.guideOn);
      gt.classList.toggle('is-on', prefs.guideOn);
      gt.setAttribute('aria-pressed', prefs.guideOn ? 'true' : 'false');
      gt.textContent = prefs.guideOn ? '🙈 격자 가이드 끄기' : '👁 격자 가이드 보기';
    });
    var saveBtn = $('#handSave');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      if (board.isEmpty()) { toast('먼저 글씨를 써 보세요!'); return; }
      var fname = '글씨연습_' + lesson.title.replace(/[^0-9A-Za-z가-힣]+/g, '_').replace(/^_+|_+$/g, '') + '_' + grid.id + '_' + dateKey() + '.png';
      board.exportPNG(fname);
      var wasDone = getDay(dateKey()).hand;
      setDayStep('hand', true);
      toast('💾 PNG로 저장했어요!' + (wasDone ? '' : ' 오늘 글씨 5분 도장도 찍었어요.'));
    });
    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal('hand'); }); });
    $$('#view [data-hand-check]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var i = +cb.getAttribute('data-hand-check');
        if (!handChecks[lesson.id]) handChecks[lesson.id] = [false, false, false, false];
        handChecks[lesson.id][i] = cb.checked;
        var all = handChecks[lesson.id].every(Boolean);
        var msg = $('#handCheckMsg'); if (msg) msg.hidden = !all;
      });
    });
  }

  /* ═════════════════════════════════════════
     📝 글쓰기 기초
  ═════════════════════════════════════════ */
  function topicById(id) { return DATA.WRITE_TOPICS.filter(function (t) { return t.id === id; })[0] || null; }
  function defaultTopicForStage(stageIdx) {
    var ts = DATA.WRITE_TOPICS.filter(function (t) { return t.stage === stageIdx; });
    return ts[mod(dse(new Date()), ts.length)];
  }
  function composeSix(v) {
    var labels = { when: '언제', where: '어디서', who: '누가', how: '어떻게', what: '무엇을' };
    var keys = ['when', 'where', 'who', 'how', 'what'];
    var parts = keys.map(function (k) {
      var val = (v[k] || '').trim();
      return val ? val : '[' + labels[k] + ']';
    });
    var head = parts.join(' ').replace(/[\s.。!?]+$/, '');
    var why = (v.why || '').trim();
    return head + '. 왜냐하면 ' + (why ? why.replace(/[.。]+$/, '') : '[왜]') + '.';
  }
  function composeWriting(stageIdx, v) {
    if (stageIdx === 0) return composeSix(v);
    var fields = DATA.WRITE_STAGES[stageIdx].fields;
    return fields.map(function (f) { return (v[f.id] || '').trim(); }).filter(Boolean).join('\n');
  }
  function plainWriting(stageIdx, v) {
    var fields = DATA.WRITE_STAGES[stageIdx].fields;
    return fields.map(function (f) { return (v[f.id] || '').trim(); }).filter(Boolean).join(' ');
  }
  function countChars(text) {
    var nonSpace = String(text || '').replace(/\s/g, '').length;
    var withSpace = String(text || '').trim().length;
    return { nonSpace: nonSpace, withSpace: withSpace };
  }
  function renderWrite(params) {
    var stages = DATA.WRITE_STAGES;
    if (!ui.write) {
      var m = missionFor(new Date());
      ui.write = { stage: m.write.stageIdx, topicId: m.write.topic.id };
    }
    if (params.stage != null && stages[+params.stage]) {
      ui.write.stage = +params.stage;
      if (!params.topic) {
        var dft = defaultTopicForStage(ui.write.stage);
        ui.write.topicId = dft.id;
      }
    }
    if (params.topic) {
      var t0 = topicById(params.topic);
      if (t0) { ui.write.stage = t0.stage; ui.write.topicId = t0.id; }
    }
    var si = ui.write.stage = Math.min(stages.length - 1, Math.max(0, ui.write.stage));
    var stage = stages[si];
    var draft = store.drafts[si] || null;
    if (!params.topic && draft && draft.topicId && topicById(draft.topicId) && topicById(draft.topicId).stage === si) {
      ui.write.topicId = draft.topicId;
    }
    var topic = topicById(ui.write.topicId) || defaultTopicForStage(si);
    if (topic.stage !== si) topic = defaultTopicForStage(si);
    var values = {};
    stage.fields.forEach(function (f) { values[f.id] = (draft && draft.values && draft.values[f.id]) || ''; });
    var titleVal = (draft && draft.title) || '';

    var totalTopics = DATA.WRITE_TOPICS.length;
    var html = '<section class="page page-write tone-violet">' +
      '<div class="page-head"><div><span class="eyebrow">📝 글쓰기 기초</span>' +
      '<h1>' + stage.num + ' · ' + stage.title + '</h1><p>' + stage.desc + '</p></div></div>' +
      studyBarHtml('write') +
      '<div class="seg stage-tabs seg-3" role="tablist" aria-label="글쓰기 단계">' +
      stages.map(function (s, i) {
        return '<button type="button" role="tab" class="seg-btn' + (i === si ? ' is-on' : '') + '" data-write-stage="' + i + '" aria-selected="' + (i === si) + '"><b>' + s.num + '</b><span>' + s.short + '</span></button>';
      }).join('') + '</div>' +

      '<div class="card topic-card" id="topicCard">' +
      '<div class="tc-top"><span class="tc-label">오늘의 글감</span>' +
      '<span class="tc-count">' + (si + 1) + '단계 글감 ' + DATA.WRITE_TOPICS.filter(function (t) { return t.stage === si; }).length + '개 · 전체 ' + totalTopics + '개</span></div>' +
      '<p class="tc-text" id="topicText">' + esc(topic.text) + '</p>' +
      '<div class="tc-actions"><button type="button" class="btn soft" id="topicShuffle">🎲 다른 글감 뽑기</button>' +
      '<button type="button" class="btn ghost" id="topicListBtn" aria-expanded="false">📚 전체 글감 보기</button></div>' +
      '<div class="topic-list" id="topicList" hidden></div>' +
      '</div>' +

      '<div class="card write-card">' +
      '<label class="wf wf-title"><span class="wf-label">제목 <small>(비워 두면 글감이 제목이 돼요)</small></span>' +
      '<input type="text" class="wf-input" id="writeTitle" maxlength="40" placeholder="제목을 붙여 보세요" value="' + esc(titleVal) + '"></label>' +
      '<div class="wf-grid wf-grid-' + stage.fields.length + '">' +
      stage.fields.map(function (f) {
        return '<label class="wf"><span class="wf-label">' + esc(f.label) + '</span>' +
          '<textarea class="wf-input" data-field="' + f.id + '" rows="2" placeholder="' + esc(f.ph) + '">' + esc(values[f.id]) + '</textarea>' +
          '<span class="wf-hint">' + esc(f.hint) + '</span></label>';
      }).join('') + '</div>' +
      '</div>' +

      '<div class="card preview-card">' +
      '<div class="pv-top"><strong>이렇게 써져요</strong><span class="draft-note" id="draftNote"' + (draft ? '' : ' hidden') + '>임시 저장됨</span></div>' +
      '<p class="pv-text" id="writePreview"></p>' +
      '<div class="pv-foot"><span id="writeCount">0자 (공백 제외 0자)</span><span id="sixProgress"></span></div>' +
      '</div>' +

      '<div class="write-actions">' +
      '<button type="button" class="btn primary big" id="writeSave">💾 보관함에 저장</button>' +
      '<button type="button" class="btn soft" id="writeCopy">📋 복사</button>' +
      '<button type="button" class="btn soft" id="writeTxt">⬇️ TXT 내보내기</button>' +
      '<button type="button" class="btn ghost" id="writeClear">🧹 비우기</button>' +
      '</div>' +
      '</section>';

    $('#view').innerHTML = html;

    var draftTimer = null;
    function readValues() {
      var v = {};
      $$('#view [data-field]').forEach(function (el) { v[el.getAttribute('data-field')] = el.value; });
      return v;
    }
    function updatePreview() {
      var v = readValues();
      var filled = stage.fields.filter(function (f) { return (v[f.id] || '').trim().length > 0; }).length;
      var preview = $('#writePreview');
      var plain = plainWriting(si, v);
      if (!plain) {
        preview.textContent = si === 0
          ? '여섯 칸을 하나씩 채우면 문장이 점점 길어져요. [언제] [어디서] [누가] [어떻게] [무엇을]. 왜냐하면 [왜].'
          : '위 칸을 채우면 여기에 완성된 글이 보여요.';
        preview.classList.add('is-empty');
      } else {
        preview.textContent = composeWriting(si, v);
        preview.classList.remove('is-empty');
      }
      var c = countChars(plain);
      $('#writeCount').textContent = c.withSpace + '자 (공백 제외 ' + c.nonSpace + '자)';
      var sp = $('#sixProgress');
      if (sp) sp.textContent = si === 0 ? filled + ' / 6칸 채움' : filled + ' / ' + stage.fields.length + '칸 채움';
    }
    function queueDraft() {
      clearTimeout(draftTimer);
      draftTimer = setTimeout(function () {
        var v = readValues();
        var any = Object.keys(v).some(function (k) { return (v[k] || '').trim(); }) || ($('#writeTitle').value || '').trim();
        if (any) {
          store.drafts[si] = { values: v, title: $('#writeTitle').value, topicId: topic.id };
          var note = $('#draftNote'); if (note) note.hidden = false;
        } else if (store.drafts[si]) {
          delete store.drafts[si];
        }
        save(K.drafts, store.drafts);
      }, 350);
    }
    $$('#view [data-field]').forEach(function (el) { el.addEventListener('input', function () { updatePreview(); queueDraft(); }); });
    var titleInput = $('#writeTitle');
    if (titleInput) titleInput.addEventListener('input', queueDraft);
    updatePreview();

    // 단계 탭
    $$('#view [data-write-stage]').forEach(function (b) {
      b.addEventListener('click', function () { navigate('#/write?stage=' + b.getAttribute('data-write-stage')); });
    });

    // 글감 뽑기
    var pool = DATA.WRITE_TOPICS.filter(function (t) { return t.stage === si; });
    var shuffleBtn = $('#topicShuffle');
    if (shuffleBtn) shuffleBtn.addEventListener('click', function () {
      var others = pool.filter(function (t) { return t.id !== topic.id; });
      var pick = others[Math.floor(Math.random() * others.length)] || pool[0];
      topic = pick; ui.write.topicId = pick.id;
      $('#topicText').textContent = pick.text;
      $('#topicCard').classList.remove('is-picked');
      void $('#topicCard').offsetWidth;
      $('#topicCard').classList.add('is-picked');
      if (store.drafts[si]) { store.drafts[si].topicId = pick.id; save(K.drafts, store.drafts); }
      toast('🎲 새 글감을 뽑았어요!');
    });
    var listBtn = $('#topicListBtn');
    var topicListEl = $('#topicList');
    function buildTopicList() {
      var out = '';
      DATA.WRITE_STAGES.forEach(function (s, sidx) {
        out += '<div class="tl-group"><h4>' + s.num + ' · ' + s.short + '</h4><div class="tl-chips">' +
          DATA.WRITE_TOPICS.filter(function (t) { return t.stage === sidx; }).map(function (t) {
            return '<button type="button" class="chip tl-chip' + (t.id === topic.id ? ' is-on' : '') + '" data-topic-pick="' + t.id + '">' + esc(t.text) + '</button>';
          }).join('') + '</div></div>';
      });
      topicListEl.innerHTML = out;
      $$('#topicList [data-topic-pick]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = topicById(b.getAttribute('data-topic-pick'));
          if (t) navigate('#/write?stage=' + t.stage + '&topic=' + encodeURIComponent(t.id));
        });
      });
    }
    if (listBtn) listBtn.addEventListener('click', function () {
      var open = topicListEl.hidden;
      if (open && !topicListEl.innerHTML) buildTopicList();
      topicListEl.hidden = !open;
      listBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      listBtn.textContent = open ? '📚 전체 글감 접기' : '📚 전체 글감 보기';
    });

    // 저장
    var saveBtn = $('#writeSave');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var v = readValues();
      var empty = stage.fields.filter(function (f) { return !(v[f.id] || '').trim(); });
      if (empty.length) {
        if (si === 0) toast('빈칸을 모두 채우면 문장이 완성돼요! (남은 칸 ' + empty.length + '개)');
        else toast('세 칸을 모두 채워 주세요. (' + empty.map(function (f) { return f.label; }).join(', ') + ')');
        var firstEl = $('#view [data-field="' + empty[0].id + '"]');
        if (firstEl) firstEl.focus();
        return;
      }
      var text = composeWriting(si, v);
      var title = (titleInput.value || '').trim() || topic.text;
      var c = countChars(text);
      var entry = {
        id: 'w-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
        createdAt: Date.now(), dateKey: dateKey(), stage: si, stageNum: stage.num,
        topic: topic.text, title: title, values: v, text: text, chars: c.nonSpace
      };
      store.archive.push(entry);
      save(K.archive, store.archive);
      delete store.drafts[si];
      save(K.drafts, store.drafts);
      var wasDone = getDay(dateKey()).write;
      setDayStep('write', true);
      toast('💾 보관함에 저장했어요!' + (wasDone ? '' : ' 오늘 글쓰기 5분 도장도 찍었어요.'));
      render();
    });

    var copyBtn = $('#writeCopy');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var plain = plainWriting(si, readValues());
      if (!plain) { toast('먼저 글을 써 보세요.'); return; }
      copyText(composeWriting(si, readValues()));
    });
    var txtBtn = $('#writeTxt');
    if (txtBtn) txtBtn.addEventListener('click', function () {
      var plain = plainWriting(si, readValues());
      if (!plain) { toast('먼저 글을 써 보세요.'); return; }
      downloadText('기초표현_글쓰기_' + dateKey() + '.txt', composeWriting(si, readValues()));
      toast('TXT 파일로 내려받았어요.');
    });
    var clearBtn = $('#writeClear');
    if (clearBtn) twoStepClear(clearBtn, function () {
      $$('#view [data-field]').forEach(function (el) { el.value = ''; });
      if (titleInput) titleInput.value = '';
      delete store.drafts[si]; save(K.drafts, store.drafts);
      var note = $('#draftNote'); if (note) note.hidden = true;
      updatePreview();
      toast('쓰던 글을 비웠어요.');
    }, '🧹 비우기');

    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal('write'); }); });
  }

  /* ═════════════════════════════════════════
     📖 문해력 읽기·요약
  ═════════════════════════════════════════ */
  var litState = {}; // passageId -> { read, selected, solved, attempts, summary, revealed, done, score }

  function getLitLogToday(passageId) {
    var dk = dateKey();
    var logs = store.litLogs.filter(function (l) { return l.dateKey === dk && l.passageId === passageId; });
    return logs.length ? logs[logs.length - 1] : null;
  }
  function litStateFor(p) {
    if (litState[p.id]) return litState[p.id];
    var log = getLitLogToday(p.id);
    if (log) {
      litState[p.id] = { read: true, selected: p.question.answer, solved: true, attempts: log.attempts || 1, summary: log.summary || '', revealed: true, done: true, score: log.score };
    } else {
      litState[p.id] = { read: false, selected: null, solved: false, attempts: 0, summary: '', revealed: false, done: false, score: null };
    }
    return litState[p.id];
  }
  function renderPassageText(p) {
    var vocab = p.vocab || [];
    var words = vocab.map(function (v) { return v.word; }).sort(function (a, b) { return b.length - a.length; });
    function highlight(sent) {
      var out = '', i = 0;
      while (i < sent.length) {
        var hitWord = null;
        for (var k = 0; k < words.length; k++) {
          if (sent.substr(i, words[k].length) === words[k]) { hitWord = words[k]; break; }
        }
        if (hitWord) {
          var vi = -1;
          for (var j = 0; j < vocab.length; j++) if (vocab[j].word === hitWord) { vi = j; break; }
          out += '<button type="button" class="lit-word" data-vocab="' + vi + '">' + esc(hitWord) + '</button>';
          i += hitWord.length;
        } else { out += esc(sent[i]); i++; }
      }
      return out;
    }
    return p.text.map(function (sent, i) {
      return '<span class="lit-sentence" data-sent="' + i + '">' + highlight(sent) + '</span>';
    }).join(' ');
  }
  function renderLit(params) {
    var list = DATA.LIT_PASSAGES;
    if (!ui.lit) {
      var m = missionFor(new Date());
      ui.lit = { passageId: m.lit.passage.id };
    }
    if (params.p && list.some(function (p) { return p.id === params.p; })) ui.lit.passageId = params.p;
    var p = list.filter(function (x) { return x.id === ui.lit.passageId; })[0] || list[0];
    ui.lit.passageId = p.id;
    var idx = list.indexOf(p);
    var st = litStateFor(p);
    var score = st.done ? st.score : null;

    var html = '<section class="page page-lit tone-gold">' +
      '<div class="page-head"><div><span class="eyebrow">📖 문해력 읽기·요약</span>' +
      '<h1>' + esc(p.title) + '</h1>' +
      '<p>① 소리 내어 읽기 → ② 낱말 뜻 → ③ 근거 문장 찾기 → ④ 한 줄 요약 순서로 읽어요.</p></div></div>' +
      studyBarHtml('lit') +

      '<div class="lit-steps" id="litSteps">' +
      '<span class="lit-step" data-lit-step="1"><b>①</b> 읽기</span>' +
      '<span class="lit-step" data-lit-step="2"><b>②</b> 낱말</span>' +
      '<span class="lit-step" data-lit-step="3"><b>③</b> 근거 찾기</span>' +
      '<span class="lit-step" data-lit-step="4"><b>④</b> 한 줄 요약</span>' +
      '</div>' +

      '<div class="card lit-card">' +
      '<div class="lit-meta"><span class="lit-area">' + esc(p.area) + '</span><span class="lit-index">' + (idx + 1) + ' / ' + list.length + '편</span></div>' +
      '<div class="read-check-row">' +
      '<label class="check-item read-check"><input type="checkbox" id="litReadCheck"' + (st.read ? ' checked' : '') + (st.done ? ' disabled' : '') + '><span class="check-box" aria-hidden="true"></span>' +
      '<span><b>입으로 또박또박 읽었어요</b><small>소리 내어 읽으면 눈으로 읽는 것보다 오래 기억에 남아요.</small></span></label>' +
      '</div>' +
      '<div class="lit-text" id="litText" aria-label="지문">' + renderPassageText(p) + '</div>' +
      '<p class="lit-tip" id="litTapHint">낱말(파란 글자)을 눌러 뜻을 보고, 근거로 생각하는 <b>문장을 탭</b>해 골라 보세요.</p>' +
      '</div>' +

      '<div class="card lit-vocab-card" id="litVocabCard" hidden></div>' +

      '<div class="card lit-quiz-card" id="litQuizCard">' +
      '<span class="lc-label">③ 근거 문장 찾기</span>' +
      '<p class="lc-question">' + esc(p.question.prompt) + '</p>' +
      '<p class="lc-selected" id="litSelected"></p>' +
      '<div class="lc-actions"><button type="button" class="btn primary" id="litCheckBtn"' + (st.selected == null || st.solved ? ' disabled' : '') + '>' + (st.solved ? '정답 확인 완료 ✓' : '정답 확인') + '</button></div>' +
      '<p class="lc-result" id="litQuizResult" hidden></p>' +
      '</div>' +

      '<div class="card lit-summary-card" id="litSummaryCard">' +
      '<span class="lc-label">④ 한 줄 요약 쓰기</span>' +
      '<p class="lc-question">이 글의 핵심을 내 말로 한 문장으로 요약해 보세요.</p>' +
      '<textarea id="litSummary" class="wf-input lit-summary-input" rows="2" maxlength="200" placeholder="예: 밤에 차가워진 공기 속 수증기가 물방울로 변한 것이 이슬이다."' + (st.done ? ' disabled' : '') + '>' + esc(st.summary) + '</textarea>' +
      '<div class="pv-foot"><span id="litSummaryCount">0자</span><button type="button" class="btn soft small" id="litCompareBtn"' + (st.revealed ? ' hidden' : '') + '>예시 답안과 비교하기</button></div>' +
      '<div class="lit-sample" id="litSample"' + (st.revealed ? '' : ' hidden') + '><span>예시 답안</span><p>' + esc(p.summarySample) + '</p></div>' +
      '<div class="lc-actions">' +
      '<button type="button" class="btn primary big" id="litCompleteBtn"' + (st.done ? ' disabled' : '') + '>' + (st.done ? '오늘 문해력 완료 ✓' : '문해력 완료 저장') + '</button>' +
      '</div>' +
      '<div class="lit-done" id="litDoneBox"' + (st.done ? '' : ' hidden') + '>' +
      '<strong>🎉 오늘의 문해력 완료!</strong>' +
      '<p>문해력 점수 <b id="litScoreNum">' + (score == null ? 0 : score) + '점</b> — ' +
      (st.attempts <= 1 ? '근거 찾기 첫 번째 성공 (+50)' : '근거 찾기 다시 성공 (+30)') + ' · 한 줄 요약 (+50)</p>' +
      '<p class="lit-done-note">보관함의 ‘문해력 요약’에 저장했어요.</p>' +
      '</div>' +
      '</div>' +

      prevNextHtml('data-lit-prev="1"', 'data-lit-next="1"', (idx + 1) + ' / ' + list.length + '편') +
      '</section>';

    $('#view').innerHTML = html;

    var textEl = $('#litText');
    function paintSelection() {
      $$('#litText .lit-sentence').forEach(function (sp) {
        var i = +sp.getAttribute('data-sent');
        sp.classList.toggle('is-selected', i === st.selected && !st.solved);
        sp.classList.toggle('is-correct', st.solved && i === p.question.answer);
        sp.classList.remove('is-wrong');
      });
    }
    function showVocab(vi) {
      var v = p.vocab[vi];
      if (!v) return;
      var card = $('#litVocabCard');
      card.hidden = false;
      card.innerHTML = '<span class="lc-label">② 핵심 낱말 뜻</span><div class="lv-head"><strong>' + esc(v.word) + '</strong><span class="lv-hanja">' + esc(v.hanja) + '</span></div>' +
        '<p class="lv-hun">' + esc(v.hun) + '</p><p class="lv-mean">' + esc(v.meaning) + '</p>';
      $$('#litText .lit-word').forEach(function (b) { b.classList.toggle('is-on', +b.getAttribute('data-vocab') === vi); });
    }
    function updateSelectedLine() {
      var el = $('#litSelected');
      if (st.selected == null) { el.textContent = '아직 고른 문장이 없어요. 지문에서 근거가 되는 문장을 탭하세요.'; el.classList.add('is-empty'); }
      else { el.textContent = '고른 문장: “' + p.text[st.selected] + '”'; el.classList.remove('is-empty'); }
      var cb = $('#litCheckBtn'); if (cb) cb.disabled = (st.selected == null || st.solved);
    }
    function paintResult() {
      var res = $('#litQuizResult');
      if (st.solved) {
        res.hidden = false;
        res.className = 'lc-result is-correct';
        res.innerHTML = '<b>정답이에요! ✓</b> ' + esc(p.question.why);
      } else { res.hidden = true; res.textContent = ''; }
    }
    function updateSteps() {
      var s1 = $('#litSteps [data-lit-step="1"]');
      var s2 = $('#litSteps [data-lit-step="2"]');
      var s3 = $('#litSteps [data-lit-step="3"]');
      var s4 = $('#litSteps [data-lit-step="4"]');
      if (s1) s1.classList.toggle('is-done', !!st.read);
      if (s2) s2.classList.toggle('is-done', st.vocabSeen || st.done);
      if (s3) s3.classList.toggle('is-done', !!st.solved);
      if (s4) s4.classList.toggle('is-done', !!st.done);
    }
    function updateSummaryCount() {
      var ta = $('#litSummary');
      var c = countChars(ta.value);
      $('#litSummaryCount').textContent = c.nonSpace + '자';
    }

    textEl.addEventListener('click', function (e) {
      var wb = e.target.closest('.lit-word');
      if (wb) { e.stopPropagation(); st.vocabSeen = true; showVocab(+wb.getAttribute('data-vocab')); updateSteps(); return; }
      var sp = e.target.closest('.lit-sentence');
      if (!sp) return;
      if (st.solved) return;
      st.selected = +sp.getAttribute('data-sent');
      paintSelection(); updateSelectedLine();
    });

    var readCb = $('#litReadCheck');
    if (readCb) readCb.addEventListener('change', function () { st.read = readCb.checked; updateSteps(); });

    var checkBtn = $('#litCheckBtn');
    if (checkBtn) checkBtn.addEventListener('click', function () {
      if (st.selected == null) return;
      st.attempts++;
      if (st.selected === p.question.answer) {
        st.solved = true;
        paintSelection(); paintResult();
        checkBtn.disabled = true; checkBtn.textContent = '정답 확인 완료 ✓';
        updateSelectedLine(); updateSteps();
        toast('정답! 근거 문장을 잘 찾았어요.');
      } else {
        var sp = $('#litText .lit-sentence[data-sent="' + st.selected + '"]');
        if (sp) { sp.classList.add('is-wrong'); setTimeout(function () { sp.classList.remove('is-wrong'); }, 1200); }
        var res = $('#litQuizResult');
        res.hidden = false; res.className = 'lc-result is-wrong';
        res.innerHTML = st.attempts >= 2
          ? '다시 한 번! 힌트: <b>' + (p.question.answer + 1) + '번째 문장</b>을 천천히 다시 읽어 보세요.'
          : '아직이에요. 질문의 낱말과 비슷한 부분을 지문에서 다시 찾아보세요.';
        st.attempts = st.attempts;
      }
    });

    var summaryEl = $('#litSummary');
    if (summaryEl) {
      summaryEl.addEventListener('input', function () { st.summary = summaryEl.value; updateSummaryCount(); });
      updateSummaryCount();
    }
    var cmpBtn = $('#litCompareBtn');
    if (cmpBtn) cmpBtn.addEventListener('click', function () {
      st.revealed = true;
      $('#litSample').hidden = false;
      cmpBtn.hidden = true;
      if (!st.summary.trim()) { st.summary = summaryEl.value; }
    });
    var completeBtn = $('#litCompleteBtn');
    if (completeBtn) completeBtn.addEventListener('click', function () {
      st.summary = summaryEl.value;
      if (!st.read) { toast('① 먼저 “입으로 또박또박 읽었어요”를 체크해 주세요.'); return; }
      if (!st.solved) { toast('③ 근거 문장을 찾아 정답을 확인해 주세요.'); return; }
      if (countChars(st.summary).nonSpace < 8) { toast('④ 한 줄 요약을 조금 더 길게 써 보세요. (8자 이상)'); summaryEl.focus(); return; }
      if (st.done) return;
      var sc = (st.attempts <= 1 ? 50 : 30) + 50;
      st.done = true; st.score = sc;
      var log = {
        id: 'l-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5),
        createdAt: Date.now(), dateKey: dateKey(), passageId: p.id, title: p.title, area: p.area,
        summary: st.summary.trim(), attempts: st.attempts, score: sc
      };
      store.litLogs.push(log);
      save(K.lit, store.litLogs);
      var wasDone = getDay(dateKey()).lit;
      setDayStep('lit', true);
      toast('📖 문해력 완료! ' + sc + '점' + (wasDone ? '' : ' · 오늘 문해력 5분 도장도 찍었어요.'));
      render();
    });

    // 이전/다음 지문
    function goLit(delta) {
      var ni = mod(idx + delta, list.length);
      navigate('#/lit?p=' + encodeURIComponent(list[ni].id));
    }
    var pvb = $('#view [data-lit-prev]'); if (pvb) pvb.addEventListener('click', function () { goLit(-1); });
    var nxb = $('#view [data-lit-next]'); if (nxb) nxb.addEventListener('click', function () { goLit(1); });

    // 초기 상태 그리기
    paintSelection(); updateSelectedLine(); paintResult(); updateSteps();
    if (st.solved) { var cb = $('#litCheckBtn'); if (cb) { cb.disabled = true; cb.textContent = '정답 확인 완료 ✓'; } }
    if (st.revealed) { var sm = $('#litSample'); if (sm) sm.hidden = false; var c2 = $('#litCompareBtn'); if (c2) c2.hidden = true; }
    if (st.vocabSeen === undefined && st.done) { /* 이미 완료한 지문 */ }
    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal('lit'); }); });
  }

  /* ═════════════════════════════════════════
     🕵️ 문장 탐정 — 어색한 문장을 찾아 고치기
     사건 파일 6개 × 5문제 · 유형 1 find / 2 fill / 3 read
  ═════════════════════════════════════════ */
  var det = null;              // 현재 풀고 있는 사건 세션(메모리에만 둠)
  var detSpeaks = [];          // 읽어주기 버튼이 가리킬 문장 목록
  var detFillTimer = null;

  function detSpeechOk() {
    return !!(window.speechSynthesis && typeof window.SpeechSynthesisUtterance === 'function');
  }
  function stopSpeak() {
    try { if (window.speechSynthesis && window.speechSynthesis.cancel) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function speakKo(text) {
    text = String(text || '').trim();
    if (!text) return;
    if (!detSpeechOk()) { toast('이 기기에서는 읽어주기를 쓸 수 없어요. 직접 소리 내어 읽어 보세요!'); return; }
    try {
      window.speechSynthesis.cancel();
      var u = new window.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR'; u.rate = 0.92; u.pitch = 1.02;
      try {
        var voices = window.speechSynthesis.getVoices() || [];
        for (var i = 0; i < voices.length; i++) {
          if (/^ko([-_]|$)/i.test(voices[i].lang || '')) { u.voice = voices[i]; break; }
        }
      } catch (e2) {}
      u.onerror = function () {};
      window.speechSynthesis.speak(u);
    } catch (e3) {
      toast('읽어주는 중에 문제가 생겼어요. 직접 소리 내어 읽어 보세요!');
    }
  }
  function detSpeakBtn(text, label, cls) {
    var i = detSpeaks.length;
    detSpeaks.push(text);
    return '<button type="button" class="det-speak' + (cls ? ' ' + cls : '') + '" data-det-speak="' + i + '">🔊 ' + esc(label || '읽어주기') + '</button>';
  }

  function detBadge(score) {
    if (score >= 100) return { icon: '🏅', name: '완벽 명탐정', note: '한 번에 척척! 문장 감각이 최고예요!' };
    if (score >= 85) return { icon: '🎖️', name: '명탐정', note: '어색한 곳을 척척 찾아냈어요!' };
    if (score >= 70) return { icon: '🔎', name: '탐정 요원', note: '실마리를 잘 잡았어요! 한 번 더 도전해 봐요.' };
    return { icon: '🔍', name: '견습 탐정', note: '걸리는 곳을 하나씩 찾아가는 중이에요!' };
  }
  function detSetIndexById(id) {
    var sets = DATA.DETECTIVE_SETS || [];
    for (var i = 0; i < sets.length; i++) if (sets[i].id === id) return i;
    return -1;
  }
  function detTypeIcon(t) { return t === 'find' ? '🔍' : (t === 'fill' ? '🧩' : '📖'); }
  function detTypeName(t) { return t === 'find' ? '조각 찾기' : (t === 'fill' ? '짝꿍 맞추기' : '소리 내어 읽기'); }
  function detTypeLabel(t) { return t === 'find' ? '어색한 조각 찾기' : (t === 'fill' ? '조사·짝꿍 맞추기' : '소리 내어 읽고 다듬기'); }
  function detSetTypeSummary(set) {
    var c = { find: 0, fill: 0, read: 0 };
    set.items.forEach(function (it) { c[it.type] = (c[it.type] || 0) + 1; });
    return ['find', 'fill', 'read'].filter(function (t) { return c[t]; }).map(function (t) {
      return detTypeIcon(t) + ' ' + detTypeName(t) + ' ' + c[t] + '문제';
    }).join(' · ');
  }
  function detStats() {
    var sets = DATA.DETECTIVE_SETS || [];
    var totalQ = 0, solvedQ = 0, doneSets = 0;
    sets.forEach(function (s) {
      totalQ += s.items.length;
      var r = store.detective.sets[s.id];
      if (r && r.done) { doneSets++; solvedQ += s.items.length; }
    });
    return { totalQ: totalQ, solvedQ: solvedQ, doneSets: doneSets, totalSets: sets.length };
  }
  function detectiveTeaserHtml(d) {
    var sets = DATA.DETECTIVE_SETS || [];
    if (!sets.length) return '';
    var set = sets[mod(dse(d || new Date()), sets.length)];
    var rec = store.detective.sets[set.id];
    var st = detStats();
    var status = (rec && rec.done) ? '해결 완료! 최고 ' + rec.best + '점' : '아직 안 풀었어요 · ' + set.items.length + '문제';
    return '<div class="card det-teaser tone-blue">' +
      '<div class="dt-ico" aria-hidden="true">🕵️</div>' +
      '<div class="dt-text"><strong>오늘의 문장 탐정</strong>' +
      '<p>사건 파일 ' + set.num + ' · ' + esc(set.title) + ' — ' + status + '</p>' +
      '<p class="dt-prog">지금까지 ' + st.solvedQ + ' / ' + st.totalQ + '문제 해결</p></div>' +
      '<button type="button" class="btn soft" data-det-go="' + set.id + '">수사하러 가기 →</button></div>';
  }

  function detStartSet(si) {
    det = { setIdx: si, qIdx: 0, earned: 0, results: [], done: false };
    detInitQ();
  }
  function detInitQ() {
    var set = DATA.DETECTIVE_SETS[det.setIdx];
    var item = set.items[det.qIdx];
    det.phase = item.type === 'find' ? 'select' : (item.type === 'fill' ? 'fill' : 'read');
    det.pickedSeg = null;
    det.chosenOpt = null;
    det.wrongOpts = [];
    det.solved = false;
    det.wrong = 0;        // 이 문제에서 헛짚은 횟수 (점수 계산에 쓰임)
    det.solvedPts = 0;
    det.shake = null;
    det.fills = item.type === 'fill' ? item.blanks.map(function () { return null; }) : [];
    det.activeBlank = 0;
    det.wrongBlanks = [];
    det.flagged = {};
    det.showAfter = false;
    det.feedback = '';
    det.hintOn = false;
  }
  function detQPoints() { return Math.max(5, 20 - 5 * Math.min(3, det.wrong)); }
  function detNextLabel() {
    var set = DATA.DETECTIVE_SETS[det.setIdx];
    return det.qIdx >= set.items.length - 1 ? '사건 해결 보기 🏁' : '다음 문제 →';
  }
  function detSolve(item, pts) {
    det.solved = true;
    det.solvedPts = pts;
    det.earned += pts;
    det.results.push({ id: item.id, type: item.type, pts: pts });
  }
  function detAdvance() {
    var set = DATA.DETECTIVE_SETS[det.setIdx];
    if (det.qIdx >= set.items.length - 1) {
      det.done = true;
      detSaveResult();
      paintDetPlay();
      scrollTopView();
      return;
    }
    det.qIdx++;
    detInitQ();
    paintDetPlay();
    scrollTopView();
  }
  function detSaveResult() {
    var set = DATA.DETECTIVE_SETS[det.setIdx];
    var prev = store.detective.sets[set.id] || { best: 0, plays: 0 };
    var best = Math.max(prev.best || 0, det.earned);
    store.detective.sets[set.id] = {
      done: true, best: best, last: det.earned, badge: detBadge(best).name,
      plays: (prev.plays || 0) + 1, updatedAt: Date.now()
    };
    save(K.detective, store.detective);
  }
  function scrollTopView() { if (window.scrollTo) window.scrollTo(0, 0); }

  function detFillParse(text) {
    var out = [], buf = '', i = 0;
    while (i < text.length) {
      var ch = text.charAt(i);
      if (ch === '{' && /[0-9]/.test(text.charAt(i + 1))) {
        var j = i + 1, num = '';
        while (j < text.length && /[0-9]/.test(text.charAt(j))) { num += text.charAt(j); j++; }
        if (text.charAt(j) === '}') {
          if (buf) { out.push({ t: buf }); buf = ''; }
          out.push({ b: parseInt(num, 10) });
          i = j + 1;
          continue;
        }
      }
      buf += ch; i++;
    }
    if (buf) out.push({ t: buf });
    return out;
  }
  function detFillSpoken(item, useFills) {
    var parts = detFillParse(item.text);
    return parts.map(function (p) {
      if (p.t != null) return p.t;
      return (useFills && det.fills[p.b]) ? det.fills[p.b] : '빈칸';
    }).join('');
  }

  /* ── 사건 파일 목록(허브) ── */
  function renderDetHub() {
    stopSpeak();
    clearTimeout(detFillTimer);
    detSpeaks = [];
    var sets = DATA.DETECTIVE_SETS || [];
    var st = detStats();
    var html = '<section class="page page-detective tone-blue">' +
      '<div class="page-head"><div><span class="eyebrow">🕵️ 문장 탐정</span>' +
      '<h1>어색한 문장을 잡아라!</h1>' +
      '<p>이상한 곳을 톡 눌러 찾고, 자연스러운 말로 바꿔 보세요. 사건 파일 하나는 5문제예요.</p></div></div>' +
      studyBarHtml('detective') +
      '<div class="card det-stats">' +
      '<div class="ds-box"><span>해결한 문제</span><b>' + st.solvedQ + '<small> / ' + st.totalQ + '</small></b></div>' +
      '<div class="ds-box"><span>해결한 사건</span><b>' + st.doneSets + '<small> / ' + st.totalSets + '</small></b></div>' +
      '<div class="ds-box"><span>모은 탐정 배지</span><b>' + st.doneSets + '<small> 개</small></b></div>' +
      '</div>' +
      '<div class="card det-guide"><h3>이렇게 수사해요</h3>' +
      '<div class="dg-row"><span class="dg-ico" aria-hidden="true">🔍</span><div><b>1. 어색한 조각 찾기</b><small>수상한 부분을 톡 누르고, 자연스러운 말을 골라요.</small></div></div>' +
      '<div class="dg-row"><span class="dg-ico" aria-hidden="true">🧩</span><div><b>2. 조사·짝꿍 맞추기</b><small>빈칸에 알맞은 조사나 낱말을 끼워 넣어요.</small></div></div>' +
      '<div class="dg-row"><span class="dg-ico" aria-hidden="true">📖</span><div><b>3. 소리 내어 읽고 다듬기</b><small>어색한 짧은 글을 읽고, 다듬은 글과 비교해요. 🔊 버튼으로 들어도 돼요!</small></div></div>' +
      '</div>' +
      '<div class="routine-head"><h2>사건 파일</h2><span class="routine-count' + (st.doneSets === st.totalSets ? ' is-full' : '') + '">' + st.doneSets + ' / ' + st.totalSets + ' 해결</span></div>' +
      '<div class="det-set-list">' +
      sets.map(function (s) {
        var r = store.detective.sets[s.id];
        var done = !!(r && r.done);
        var b = done ? detBadge(r.best) : null;
        return '<article class="card det-set-card' + (done ? ' is-done' : '') + '">' +
          '<div class="dsc-top"><span class="dsc-num">사건 파일 ' + s.num + '</span>' +
          (done ? '<span class="dsc-badge">' + b.icon + ' ' + b.name + ' · ' + r.best + '점</span>' : '<span class="dsc-new">아직 안 풀었어요</span>') + '</div>' +
          '<h3>' + esc(s.title) + '</h3>' +
          '<p class="dsc-sub">' + esc(s.sub) + '</p>' +
          '<p class="dsc-types">' + detSetTypeSummary(s) + '</p>' +
          '<div class="dsc-foot"><span class="dsc-count">' + s.items.length + '문제' + (done && r.plays > 1 ? ' · ' + r.plays + '번 도전' : '') + '</span>' +
          '<button type="button" class="btn primary small" data-det-set="' + s.id + '">' + (done ? '한 번 더 풀기 →' : '수사 시작 →') + '</button></div>' +
          '</article>';
      }).join('') +
      '</div></section>';
    $('#view').innerHTML = html;
    $$('#view [data-det-set]').forEach(function (b) {
      b.addEventListener('click', function () {
        navigate('#/detective?set=' + encodeURIComponent(b.getAttribute('data-det-set')));
      });
    });
    $$('#view [data-det-speak]').forEach(function (b) {
      b.addEventListener('click', function () { speakKo(detSpeaks[+b.getAttribute('data-det-speak')]); });
    });
    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal('detective'); }); });
    updateStudyChips();
  }

  function renderDetective(params) {
    var sets = DATA.DETECTIVE_SETS || [];
    if (!params || !params.set) { det = null; renderDetHub(); return; }
    var si = detSetIndexById(params.set);
    if (si < 0) { location.replace('#/detective'); return; }
    detStartSet(si);
    paintDetPlay();
  }

  function detProgressDotsHtml(set) {
    var out = '';
    for (var i = 0; i < set.items.length; i++) {
      var done = det.done || i < det.qIdx;
      var cls = 'det-pdot' + (done ? ' is-done' : (i === det.qIdx && !det.done ? ' is-now' : ''));
      var res = det.results[i];
      var label = (i + 1) + '번 문제' + (done ? ' 해결' + (res ? ' ' + res.pts + '점' : '') : (i === det.qIdx && !det.done ? ' 하는 중' : ''));
      out += '<span class="' + cls + '" aria-label="' + label + '">' + (done ? (res && res.pts >= 20 ? '★' : '✓') : (i + 1)) + '</span>';
    }
    return out;
  }

  function paintDetPlay() {
    stopSpeak();
    clearTimeout(detFillTimer);
    detSpeaks = [];
    var set = DATA.DETECTIVE_SETS[det.setIdx];
    if (det.done) { paintDetComplete(set); return; }
    var item = set.items[det.qIdx];
    var qHtml = item.type === 'find' ? detFindHtml(item) : (item.type === 'fill' ? detFillHtml(item) : detReadHtml(item));
    var html = '<section class="page page-detective tone-blue">' +
      '<div class="det-top">' +
      '<button type="button" class="btn ghost small det-back" id="detBack">← 사건 목록</button>' +
      '<div class="det-progress" aria-label="사건 진행">' + detProgressDotsHtml(set) + '</div>' +
      '<span class="det-score">점수 ' + det.earned + '</span>' +
      '</div>' +
      '<div class="det-title-row"><span class="eyebrow">🕵️ 사건 파일 ' + set.num + ' · ' + esc(set.title) + '</span>' +
      '<span class="det-qnum">' + (det.qIdx + 1) + ' / ' + set.items.length + ' 문제</span></div>' +
      studyBarHtml('detective') +
      qHtml +
      '</section>';
    $('#view').innerHTML = html;

    var backBtn = $('#detBack');
    if (backBtn) backBtn.addEventListener('click', function () { navigate('#/detective'); });
    $$('#view [data-det-speak]').forEach(function (b) {
      b.addEventListener('click', function () { speakKo(detSpeaks[+b.getAttribute('data-det-speak')]); });
    });
    $$('#view [data-open-record]').forEach(function (b) { b.addEventListener('click', function () { openRecordModal('detective'); }); });
    var nextBtn = $('#detNext');
    if (nextBtn) nextBtn.addEventListener('click', detAdvance);

    if (item.type === 'find') bindDetFind(item);
    else if (item.type === 'fill') bindDetFill(item);
    else bindDetRead(item);

    det.shake = null;
    updateStudyChips();
  }

  function detFixedSentence(item) {
    return item.segments.map(function (s, i) {
      return i === item.wrong ? item.options[det.chosenOpt].text : s;
    }).join(' ');
  }

  /* ── 유형 1: 어색한 조각 찾기 & 고치기 ── */
  function detFindHtml(item) {
    var solved = det.solved;
    var segs = '';
    for (var i = 0; i < item.segments.length; i++) {
      var shakeCls = (det.shake === 'seg:' + i) ? ' is-wrong' : '';
      if (solved && i === item.wrong) {
        segs += '<span class="det-seg is-fixed">' + esc(item.options[det.chosenOpt].text) + '</span>';
      } else if (solved) {
        segs += '<span class="det-seg is-plain">' + esc(item.segments[i]) + '</span>';
      } else if (det.phase === 'choose' && i === det.pickedSeg) {
        segs += '<span class="det-seg is-picked">' + esc(item.segments[i]) + '</span>';
      } else if (det.phase === 'choose') {
        segs += '<span class="det-seg is-plain">' + esc(item.segments[i]) + '</span>';
      } else {
        segs += '<button type="button" class="det-seg' + shakeCls + '" data-seg="' + i + '">' + esc(item.segments[i]) + '</button>';
      }
    }
    var spoken = solved ? detFixedSentence(item) : item.segments.join(' ');
    var instr = solved ? '자연스러운 문장이 완성됐어요! 소리 내어 한 번 더 읽어 보세요.'
      : (det.phase === 'choose' ? '이 부분이 수상해요! 어떻게 고치면 자연스러울까요?' : '어색하게 들리는 부분을 톡 눌러 보세요.');
    var html = '<div class="card det-card">' +
      '<div class="dc-head"><span class="dc-type">🔍 ' + detTypeLabel('find') + '</span>' + detSpeakBtn(spoken, solved ? '완성한 문장 읽기' : '문장 읽어주기') + '</div>' +
      '<p class="dc-instr">' + esc(instr) + '</p>' +
      '<div class="det-sentence' + (det.phase === 'choose' && !solved ? ' is-choosing' : '') + '" id="detSentence">' + segs + '</div>';
    if (!solved && det.phase === 'choose') {
      html += '<div class="det-options" id="detOptions">' +
        item.options.map(function (o, oi) {
          var isWrongPick = det.wrongOpts.indexOf(oi) >= 0;
          return '<button type="button" class="det-opt' + (isWrongPick ? ' is-wrong' : '') + (det.shake === 'opt:' + oi ? ' is-shake' : '') + '" data-opt="' + oi + '"' + (isWrongPick ? ' disabled' : '') + '>' +
            '<span class="det-opt-mark" aria-hidden="true">' + ['가', '나', '다'][oi] + '</span><span class="det-opt-text">' + esc(o.text) + '</span></button>';
        }).join('') + '</div>';
    }
    if (!solved) {
      if (det.feedback) html += '<p class="det-msg" id="detMsg" role="status">' + esc(det.feedback) + '</p>';
      if (det.hintOn) html += '<div class="det-hint"><b>🔎 탐정의 힌트</b><p>' + esc(item.hint) + '</p></div>';
    } else {
      html += '<div class="det-explain"><b>💡 정답! 탐정의 한마디</b><p>' + esc(item.explain) + '</p></div>' +
        '<div class="det-solved-row"><span class="det-pts">+' + det.solvedPts + '점</span>' +
        '<button type="button" class="btn primary" id="detNext">' + detNextLabel() + '</button></div>';
    }
    html += '</div>';
    return html;
  }
  function bindDetFind(item) {
    $$('#view [data-seg]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (det.solved || det.phase === 'choose') return;
        var i = +b.getAttribute('data-seg');
        if (i === item.wrong) {
          det.pickedSeg = i; det.phase = 'choose'; det.feedback = ''; det.shake = null;
          paintDetPlay();
        } else {
          det.wrong++;
          det.shake = 'seg:' + i;
          det.feedback = '흠, 그 부분은 괜찮아 보여요. 다른 곳을 살펴볼까요?';
          if (det.wrong >= 2) det.hintOn = true;
          paintDetPlay();
        }
      });
    });
    $$('#view [data-opt]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (det.solved) return;
        var oi = +b.getAttribute('data-opt');
        if (item.options[oi].ok) {
          det.chosenOpt = oi;
          det.feedback = ''; det.hintOn = false; det.shake = null;
          detSolve(item, detQPoints());
          paintDetPlay();
        } else {
          if (det.wrongOpts.indexOf(oi) < 0) det.wrongOpts.push(oi);
          det.wrong++;
          det.shake = 'opt:' + oi;
          det.feedback = '아직 어색해요. 소리 내어 읽어 보고 다른 말을 골라 보세요.';
          if (det.wrong >= 2) det.hintOn = true;
          paintDetPlay();
        }
      });
    });
  }

  /* ── 유형 2: 조사·단어 짝꿍 맞추기 ── */
  function detFillHtml(item) {
    var solved = det.solved;
    var parts = detFillParse(item.text);
    var sent = '';
    parts.forEach(function (p) {
      if (p.t != null) { sent += '<span class="det-ftext">' + esc(p.t) + '</span>'; return; }
      var bi = p.b;
      var val = det.fills[bi];
      var cls = 'det-blank';
      if (solved) cls += ' is-fixed';
      else if (det.wrongBlanks.indexOf(bi) >= 0) cls += ' is-wrong';
      else if (det.activeBlank === bi) cls += ' is-active';
      if (val) cls += ' is-filled';
      sent += '<button type="button" class="' + cls + '" data-blank="' + bi + '"' + (solved ? ' disabled' : '') + ' aria-label="' + (bi + 1) + '번 빈칸' + (val ? ' ' + esc(val) : '') + '">' + (val ? esc(val) : '□') + '</button>';
    });
    var spoken = solved ? item.natural : detFillSpoken(item, true);
    var html = '<div class="card det-card">' +
      '<div class="dc-head"><span class="dc-type">🧩 ' + detTypeLabel('fill') + '</span>' + detSpeakBtn(spoken, solved ? '완성한 문장 읽기' : '문장 읽어주기') + '</div>' +
      '<p class="dc-instr">' + (solved ? '짝꿍을 딱 맞췄어요! 완성한 문장을 소리 내어 읽어 보세요.' : '빈칸을 누르고, 아래에서 알맞은 말을 골라 넣어 보세요.') + '</p>' +
      '<div class="det-sentence det-fill-sent" id="detSentence">' + sent + '</div>';
    if (solved) {
      html += '<div class="det-natural">' + esc(item.natural) + '</div>' +
        '<div class="det-explain"><b>💡 정답! 탐정의 한마디</b><p>' + esc(item.explain) + '</p></div>' +
        '<div class="det-solved-row"><span class="det-pts">+' + det.solvedPts + '점</span>' +
        '<button type="button" class="btn primary" id="detNext">' + detNextLabel() + '</button></div>';
    } else {
      var blank = item.blanks[det.activeBlank] || item.blanks[0];
      html += '<div class="det-choices-box">' +
        '<p class="dc-choice-label"><b>' + (det.activeBlank + 1) + '번 빈칸</b>에 넣을 말을 골라요</p>' +
        '<div class="det-choices" id="detChoices">' +
        blank.choices.map(function (c) {
          return '<button type="button" class="det-choice' + (det.fills[det.activeBlank] === c ? ' is-on' : '') + '" data-choice="' + esc(c) + '">' + esc(c) + '</button>';
        }).join('') + '</div></div>' +
        (det.feedback ? '<p class="det-msg" id="detMsg" role="status">' + esc(det.feedback) + '</p>' : '') +
        (det.hintOn ? '<div class="det-hint"><b>🔎 탐정의 힌트</b><p>' + esc(item.hint) + '</p></div>' : '') +
        '<div class="det-undo-row"><button type="button" class="btn ghost small" id="detFillClear">빈칸 다시 채우기</button></div>';
    }
    html += '</div>';
    return html;
  }
  function bindDetFill(item) {
    $$('#view [data-blank]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (det.solved) return;
        det.activeBlank = +b.getAttribute('data-blank');
        det.wrongBlanks = [];
        det.feedback = '';
        paintDetPlay();
      });
    });
    $$('#view [data-choice]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (det.solved) return;
        var c = b.getAttribute('data-choice');
        det.fills[det.activeBlank] = c;
        det.wrongBlanks = [];
        det.feedback = '';
        var nextEmpty = -1;
        for (var i = 0; i < det.fills.length; i++) { if (!det.fills[i]) { nextEmpty = i; break; } }
        if (nextEmpty >= 0) det.activeBlank = nextEmpty;
        paintDetPlay();
        var allFilled = det.fills.every(function (v) { return !!v; });
        if (allFilled) detFillTimer = setTimeout(detCheckFill, 320);
      });
    });
    var clr = $('#detFillClear');
    if (clr) clr.addEventListener('click', function () {
      det.fills = item.blanks.map(function () { return null; });
      det.activeBlank = 0; det.wrongBlanks = []; det.feedback = ''; det.hintOn = false;
      paintDetPlay();
    });
  }
  function detCheckFill() {
    if (!det || det.done || det.solved) return;
    var item = DATA.DETECTIVE_SETS[det.setIdx].items[det.qIdx];
    if (!item || item.type !== 'fill') return;
    var wrongIdx = [];
    item.blanks.forEach(function (b, i) { if (det.fills[i] !== b.answer) wrongIdx.push(i); });
    if (!wrongIdx.length) {
      det.wrongBlanks = [];
      det.feedback = '';
      detSolve(item, detQPoints());
      paintDetPlay();
    } else {
      det.wrong++;
      det.wrongBlanks = wrongIdx;
      wrongIdx.forEach(function (i) { det.fills[i] = null; });
      det.activeBlank = wrongIdx[0];
      det.feedback = '앗, 아직 어색한 빈칸이 있어요. ' + (det.wrong >= 2 ? '힌트를 보고 다시 골라 보세요.' : '소리 내어 읽어 보며 다시 골라 보세요.');
      if (det.wrong >= 2) det.hintOn = true;
      paintDetPlay();
    }
  }

  /* ── 유형 3: 소리 내어 읽고 다듬어 보기 ── */
  function detReadHtml(item) {
    var solved = det.solved;
    var show = det.showAfter || solved;
    var rows = item.before.map(function (s, i) {
      if (show) {
        return '<div class="det-pair">' +
          '<div class="det-pair-before"><span>걸리던 문장</span><p>' + esc(s) + '</p></div>' +
          '<div class="det-pair-arrow" aria-hidden="true">↓</div>' +
          '<div class="det-pair-after"><span>다듬은 문장</span><p>' + esc(item.after[i]) + '</p></div></div>';
      }
      var on = !!det.flagged[i];
      return '<button type="button" class="det-read-sent' + (on ? ' is-flagged' : '') + '" data-flag="' + i + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="drs-no">' + (i + 1) + '</span><span class="drs-text">' + esc(s) + '</span>' + (on ? '<span class="drs-flag" aria-hidden="true">🚩</span>' : '') + '</button>';
    }).join('');
    var spokenBefore = item.before.join(' ');
    var spokenAfter = item.after.join(' ');
    var html = '<div class="card det-card">' +
      '<div class="dc-head"><span class="dc-type">📖 ' + detTypeLabel('read') + '</span></div>' +
      '<h2 class="det-read-title">' + esc(item.title) + '</h2>';
    if (!show) {
      var nFlag = Object.keys(det.flagged).length;
      html += '<p class="dc-instr">소리 내어 읽어 보면 어디가 걸리나요? 걸리는 문장을 톡 눌러 표시해 보세요. (정답은 없어요!)</p>' +
        '<div class="det-read-list" id="detReadList">' + rows + '</div>' +
        (nFlag ? '<p class="det-msg is-ok" role="status">🚩 ' + nFlag + '곳을 표시했어요. 이제 다듬은 글과 비교해 볼까요?</p>' : '') +
        '<div class="det-read-actions">' + detSpeakBtn(spokenBefore, '어색한 글 읽어보기') +
        '<button type="button" class="btn primary" id="detCompare">✨ 다듬은 글과 비교하기</button></div>';
    } else {
      html += '<div class="det-read-list is-after" id="detReadList">' + rows + '</div>' +
        '<div class="det-speaking"><span>잘 듣고 비교해 보세요</span>' + detSpeakBtn(spokenBefore, '걸리던 글 듣기') + detSpeakBtn(spokenAfter, '다듬은 글 듣기') + '</div>' +
        '<div class="det-explain"><b>💡 탐정의 수첩</b><ul>' + item.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul></div>';
      if (solved) {
        html += '<div class="det-solved-row"><span class="det-pts">✓ 읽고 확인했어요 · +' + det.solvedPts + '점</span>' +
          '<button type="button" class="btn primary" id="detNext">' + detNextLabel() + '</button></div>';
      } else {
        html += '<button type="button" class="btn primary big" id="detReadDone">✓ 다 읽었어요. 다음 문제로 →</button>';
      }
    }
    html += '</div>';
    return html;
  }
  function bindDetRead(item) {
    $$('#view [data-flag]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = +b.getAttribute('data-flag');
        if (det.flagged[i]) delete det.flagged[i]; else det.flagged[i] = true;
        paintDetPlay();
      });
    });
    var cmp = $('#detCompare');
    if (cmp) cmp.addEventListener('click', function () { det.showAfter = true; paintDetPlay(); });
    var done = $('#detReadDone');
    if (done) done.addEventListener('click', function () { detSolve(item, 20); paintDetPlay(); });
  }

  /* ── 사건 해결 화면 ── */
  function paintDetComplete(set) {
    detSpeaks = [];
    var score = det.earned;
    var b = detBadge(score);
    var starN = Math.max(1, Math.round(score / 20));
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += i <= starN ? '★' : '☆';
    var nextIdx = det.setIdx + 1;
    var hasNext = nextIdx < DATA.DETECTIVE_SETS.length;
    var html = '<section class="page page-detective tone-blue">' +
      '<div class="det-top">' +
      '<button type="button" class="btn ghost small det-back" id="detBack">← 사건 목록</button>' +
      '<span class="det-score">사건 파일 ' + set.num + '</span>' +
      '</div>' +
      '<div class="card det-complete">' +
      '<div class="dcomp-badge" aria-hidden="true">' + b.icon + '</div>' +
      '<span class="dcomp-eyebrow">사건 파일 ' + set.num + ' 해결 완료!</span>' +
      '<h1>' + b.name + '</h1>' +
      '<p class="dcomp-note">' + b.note + '</p>' +
      '<div class="dcomp-score"><b>' + score + '</b><span>/ 100점</span></div>' +
      '<div class="dcomp-stars" aria-label="별 ' + starN + '개">' + stars + '</div>' +
      '<div class="dcomp-results">' + det.results.map(function (r, i) {
        return '<div class="dcomp-res"><span>' + (i + 1) + '번 ' + detTypeIcon(r.type) + '</span><b>' + r.pts + '점</b></div>';
      }).join('') + '</div>' +
      '<div class="dcomp-actions">' +
      (hasNext ? '<button type="button" class="btn primary big" id="detNextSet">다음 사건 파일 ' + DATA.DETECTIVE_SETS[nextIdx].num + ' →</button>' : '') +
      '<button type="button" class="btn soft" id="detRetry">🔁 이 사건 한 번 더 풀기</button>' +
      '<button type="button" class="btn ghost" id="detHome">🏠 사건 파일 목록으로</button>' +
      '</div></div></section>';
    $('#view').innerHTML = html;
    var back = $('#detBack'); if (back) back.addEventListener('click', function () { navigate('#/detective'); });
    var ns = $('#detNextSet'); if (ns) ns.addEventListener('click', function () { navigate('#/detective?set=' + encodeURIComponent(DATA.DETECTIVE_SETS[nextIdx].id)); });
    var rt = $('#detRetry'); if (rt) rt.addEventListener('click', function () { detStartSet(det.setIdx); paintDetPlay(); scrollTopView(); });
    var hm = $('#detHome'); if (hm) hm.addEventListener('click', function () { navigate('#/detective'); });
    updateStudyChips();
  }

  /* ═════════════════════════════════════════
     📝 학습기록하기 모달 + reading-portfolio 연동
  ═════════════════════════════════════════ */
  function openRecordModal(defaultArea) {
    var now = new Date();
    var day = getDay(dateKey(now));
    var areas = ALL_AREAS.filter(function (k) { return day[k] || k === defaultArea; });
    var mins = measuredMinutes();
    var litScore = todayLitScore();
    var html = '<div class="lr-modal">' +
      '<div class="lr-hero"><span class="lr-date">' + fmtKoDate(now) + '</span>' +
      '<p class="lr-lead">오늘의 기초 표현 연습을 기록해요. 이용 시간과 완료한 영역은 자동으로 채워졌어요.</p></div>' +
      '<div class="lr-field">' +
      '<label class="lr-label" for="lrMinutes">이용 시간</label>' +
      '<div class="lr-min-row">' +
      '<button type="button" class="lr-stepbtn" data-lr-step="-1" aria-label="1분 줄이기">−</button>' +
      '<input id="lrMinutes" class="lr-min-input" type="number" inputmode="numeric" min="1" max="300" value="' + mins + '" aria-label="이용 시간(분)">' +
      '<span class="lr-unit">분</span>' +
      '<button type="button" class="lr-stepbtn" data-lr-step="1" aria-label="1분 늘리기">+</button>' +
      '<span class="lr-auto">자동 측정 ' + fmtClock(totalTodaySec()) + '</span>' +
      '</div>' +
      '<p class="lr-hint">앱에서 잰 오늘 이용 시간이 들어갔어요. 필요하면 고쳐도 돼요.</p>' +
      '</div>' +
      '<div class="lr-field">' +
      '<span class="lr-label">오늘 완료한 영역 <small>(눌러서 켜고 끌 수 있어요)</small></span>' +
      '<div class="lr-areas" id="lrAreas">' +
      ALL_AREAS.map(function (k) {
        var on = areas.indexOf(k) >= 0;
        return '<button type="button" class="lr-area tone-' + STEP_META[k].color + (on ? ' is-on' : '') + '" data-lr-area="' + k + '" aria-pressed="' + on + '"><span aria-hidden="true">' + AREA_ICON[k] + '</span>' + AREA_LABEL[k] + '</button>';
      }).join('') + '</div>' +
      (litScore != null ? '<p class="lr-lit-note">오늘 문해력 점수 <b>' + litScore + '점</b>도 함께 저장돼요.</p>' : '') +
      '</div>' +
      '<div class="lr-field">' +
      '<span class="lr-label">내 점수 (자가평가)</span>' +
      '<div class="lr-stars" id="lrStars" role="radiogroup" aria-label="내 점수">' +
      [1, 2, 3, 4, 5].map(function (n) {
        return '<button type="button" class="lr-star" data-star="' + n + '" role="radio" aria-checked="false" aria-label="' + n + '점">★</button>';
      }).join('') + '</div>' +
      '<p class="lr-score-txt" id="lrScoreTxt">별을 눌러 오늘의 점수를 정해요.</p>' +
      '</div>' +
      '<div class="lr-field">' +
      '<label class="lr-label" for="lrMemo">한 줄 소감</label>' +
      '<input id="lrMemo" class="lr-memo" type="text" maxlength="80" placeholder="오늘 어떤 점이 좋았나요? 한 줄로 적어 보세요.">' +
      '</div>' +
      '<div class="lr-actions">' +
      '<button type="button" class="btn ghost" data-lr="cancel">취소</button>' +
      '<button type="button" class="btn primary" data-lr="save">저장하기</button>' +
      '</div></div>';
    openSheet('📝 오늘의 학습기록', html, 'record');
    var sel = { areas: areas.slice(), score: 0 };

    $$('#sheetBody [data-lr-area]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-lr-area');
        var i = sel.areas.indexOf(k);
        if (i >= 0) sel.areas.splice(i, 1); else sel.areas.push(k);
        b.classList.toggle('is-on', i < 0);
        b.setAttribute('aria-pressed', i < 0 ? 'true' : 'false');
      });
    });
    $$('#sheetBody [data-lr-step]').forEach(function (b) {
      b.addEventListener('click', function () {
        var inp = $('#lrMinutes');
        var v = parseInt(inp.value, 10) || 1;
        v = Math.min(300, Math.max(1, v + (+b.getAttribute('data-lr-step'))));
        inp.value = v;
      });
    });
    $$('#sheetBody [data-star]').forEach(function (b) {
      b.addEventListener('click', function () {
        sel.score = +b.getAttribute('data-star');
        $$('#sheetBody [data-star]').forEach(function (x) {
          var on = +x.getAttribute('data-star') <= sel.score;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-checked', +x.getAttribute('data-star') === sel.score ? 'true' : 'false');
        });
        $('#lrScoreTxt').textContent = sel.score + '점 · ' + SCORE_WORD[sel.score];
      });
    });
    var cancelBtn = $('#sheetBody [data-lr="cancel"]');
    if (cancelBtn) cancelBtn.addEventListener('click', closeSheet);
    var saveBtn = $('#sheetBody [data-lr="save"]');
    if (saveBtn) saveBtn.addEventListener('click', function () {
      var mins = parseInt($('#lrMinutes').value, 10);
      if (!mins || mins < 1 || mins > 300) { toast('이용 시간을 1~300분 사이로 넣어 주세요.'); $('#lrMinutes').focus(); return; }
      if (!sel.areas.length) { toast('오늘 완료한 영역을 하나 이상 골라 주세요.'); return; }
      if (!sel.score) { toast('별을 눌러 오늘의 점수를 정해 주세요.'); return; }
      var memo = ($('#lrMemo').value || '').trim();
      if (!memo) { toast('한 줄 소감을 적어 주세요.'); $('#lrMemo').focus(); return; }
      saveLearningRecord({ minutes: mins, areas: sel.areas.slice(), score: sel.score, memo: memo });
    });
  }

  function saveLearningRecord(data) {
    var dk = dateKey();
    var areas = ALL_AREAS.filter(function (k) { return data.areas.indexOf(k) >= 0; });
    var areaNames = areas.map(function (k) { return AREA_LABEL[k]; });
    var rec = {
      id: 'bs-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      date: dk,
      category: '국어·글쓰기',
      title: '기초 표현 스튜디오 · ' + (areaNames.length ? areaNames.join('·') : '기초 연습'),
      minutes: data.minutes,
      score: data.score,
      memo: data.memo,
      sourceApp: 'basic-studio',
      createdAt: new Date().toISOString()
    };
    // (a) 이 앱 자체 기록
    var own = Object.assign({}, rec, { areas: areas, litScore: todayLitScore(), studySec: Math.round(totalTodaySec()) });
    store.records.push(own);
    save(K.records, store.records);
    // (b) reading-portfolio 공통 인박스
    var inboxOk = false;
    try {
      var inbox = [];
      var raw = localStorage.getItem(INBOX_KEY);
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) inbox = parsed;
          else if (parsed && Array.isArray(parsed.items)) inbox = parsed.items;
          else if (parsed && typeof parsed === 'object' && (parsed.id || parsed.title)) inbox = [parsed];
        } catch (e2) { inbox = []; }
      }
      inbox.push(rec);
      localStorage.setItem(INBOX_KEY, JSON.stringify(inbox));
      inboxOk = true;
    } catch (e) { inboxOk = false; }
    openRecordSuccess(own, inboxOk);
  }

  function openRecordSuccess(own, inboxOk) {
    var stars = '';
    for (var i = 1; i <= 5; i++) stars += i <= own.score ? '★' : '☆';
    var html = '<div class="lr-done-modal">' +
      '<div class="lr-done-badge" aria-hidden="true">✓</div>' +
      '<h3>학습기록을 저장했어요!</h3>' +
      '<p class="lr-done-sub">이 앱 보관함에 남기고, 독서·학습 포트폴리오의 학습노트로 보낼 준비도 마쳤어요.</p>' +
      '<div class="lr-summary">' +
      '<div><span>날짜</span><b>' + fmtKoDateShort(parseKey(own.date)) + '</b></div>' +
      '<div><span>이용 시간</span><b>' + own.minutes + '분</b></div>' +
      '<div><span>완료 영역</span><b>' + own.areas.map(function (k) { return AREA_ICON[k] + ' ' + AREA_LABEL[k]; }).join(' · ') + '</b></div>' +
      '<div><span>내 점수</span><b class="lr-stars-txt">' + stars + ' ' + own.score + '점</b></div>' +
      '<div class="wide"><span>한 줄 소감</span><b>' + esc(own.memo) + '</b></div>' +
      '</div>' +
      (inboxOk ? '<p class="lr-inbox-note">포트폴리오로 보낼 기록을 준비했어요. 아래 버튼을 누르면 학습노트에 바로 합쳐져요.</p>'
        : '<p class="lr-inbox-note warn">포트폴리오 전달용 저장소에 쓰지 못했어요. 이 기기 저장 공간이 가득 찼는지 확인해 주세요.</p>') +
      '<a class="btn primary big lr-portfolio-btn" id="goPortfolio" href="' + PORTFOLIO_URL + '" target="_blank" rel="noopener">📊 포트폴리오에서 확인하기</a>' +
      '<button type="button" class="btn ghost" data-lr="close">닫기</button>' +
      '</div>';
    openSheet('학습기록 저장 완료', html, 'record-done');
    var closeBtn = $('#sheetBody [data-lr="close"]');
    if (closeBtn) closeBtn.addEventListener('click', closeSheet);
    updateHeader();
  }

  /* ═════════════════════════════════════════
     보관함 (쓴 글 · 문해력 요약 · 학습기록)
  ═════════════════════════════════════════ */
  function renderArchive(params) {
    if (params.tab && ['writing', 'lit', 'records'].indexOf(params.tab) >= 0) ui.archiveTab = params.tab;
    var tab = ui.archiveTab;
    var nW = store.archive.length, nL = store.litLogs.length, nR = store.records.length;
    var html = '<section class="page page-archive">' +
      '<div class="page-head"><div><span class="eyebrow">🗂️ 보관함</span><h1>모은 기록</h1><p>쓴 글, 문해력 요약, 학습기록이 이 기기에 차곡차곡 쌓여요.</p></div></div>' +
      '<div class="seg archive-tabs seg-3" role="tablist" aria-label="보관함 종류">' +
      '<button type="button" role="tab" class="seg-btn' + (tab === 'writing' ? ' is-on' : '') + '" data-arc-tab="writing" aria-selected="' + (tab === 'writing') + '"><b>📝 쓴 글</b><span>' + nW + '편</span></button>' +
      '<button type="button" role="tab" class="seg-btn' + (tab === 'lit' ? ' is-on' : '') + '" data-arc-tab="lit" aria-selected="' + (tab === 'lit') + '"><b>📖 문해력 요약</b><span>' + nL + '편</span></button>' +
      '<button type="button" role="tab" class="seg-btn' + (tab === 'records' ? ' is-on' : '') + '" data-arc-tab="records" aria-selected="' + (tab === 'records') + '"><b>📊 학습기록</b><span>' + nR + '건</span></button>' +
      '</div><div id="archiveBody"></div></section>';
    $('#view').innerHTML = html;
    $$('#view [data-arc-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        ui.archiveTab = b.getAttribute('data-arc-tab');
        renderArchive({});
      });
    });

    var body = $('#archiveBody');
    if (tab === 'writing') {
      if (!store.archive.length) {
        body.innerHTML = '<div class="card empty-card"><span class="empty-ico" aria-hidden="true">📝</span><strong>아직 모은 글이 없어요</strong>' +
          '<p>글쓰기에서 첫 글을 쓰면 여기에 쌓여요.</p><button type="button" class="btn primary" data-empty-go="write">글쓰러 가기 →</button></div>';
      } else {
        var list = store.archive.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
        body.innerHTML = '<div class="arc-tools"><span class="arc-count">' + list.length + '편</span>' +
          '<button type="button" class="btn soft small" id="arcExportAll">⬇️ 전체 TXT 내보내기</button></div>' +
          '<div class="arc-list">' + list.map(function (e) {
            return '<article class="card arc-card" data-arc-id="' + e.id + '">' +
              '<div class="arc-top"><span class="arc-badge tone-' + ['coral', 'teal', 'violet'][e.stage] + '">' + esc(e.stageNum) + '</span>' +
              '<span class="arc-date">' + fmtTime(e.createdAt) + '</span></div>' +
              '<h3 class="arc-title">' + esc(e.title) + '</h3>' +
              '<p class="arc-snippet">' + esc(e.text.replace(/\n/g, ' ').slice(0, 110)) + (e.text.length > 110 ? '…' : '') + '</p>' +
              '<div class="arc-foot"><span class="arc-chars">' + e.chars + '자</span>' +
              '<span class="arc-actions"><button type="button" class="btn soft small" data-arc-open="' + e.id + '">펼쳐 보기</button>' +
              '<button type="button" class="btn soft small" data-arc-copy="' + e.id + '">📋 복사</button>' +
              '<button type="button" class="btn soft small" data-arc-txt="' + e.id + '">⬇️ TXT</button></span></div>' +
              '</article>';
          }).join('') + '</div>';
        var ex = $('#arcExportAll');
        if (ex) ex.addEventListener('click', function () {
          var txt = list.map(function (e) {
            return '[' + fmtTime(e.createdAt) + ' · ' + e.stageNum + '] ' + e.title + '\n' + e.text;
          }).join('\n\n──────────\n\n');
          downloadText('기초표현_쓴글_모음_' + dateKey() + '.txt', txt);
          toast('전체 글을 TXT로 내려받았어요.');
        });
        body.addEventListener('click', function (e) {
          var o = e.target.closest('[data-arc-open]');
          if (o) { openWritingDetail(o.getAttribute('data-arc-open')); return; }
          var c = e.target.closest('[data-arc-copy]');
          if (c) { var en = store.archive.filter(function (x) { return x.id === c.getAttribute('data-arc-copy'); })[0]; if (en) copyText(en.title + '\n\n' + en.text); return; }
          var t = e.target.closest('[data-arc-txt]');
          if (t) { var en2 = store.archive.filter(function (x) { return x.id === t.getAttribute('data-arc-txt'); })[0]; if (en2) { downloadText('기초표현_' + en2.title.replace(/[^\w가-힣]+/g, '_').slice(0, 24) + '_' + en2.dateKey + '.txt', en2.title + '\n\n' + en2.text); toast('TXT 파일로 내려받았어요.'); } }
        });
      }
    } else if (tab === 'lit') {
      if (!store.litLogs.length) {
        body.innerHTML = '<div class="card empty-card"><span class="empty-ico" aria-hidden="true">📖</span><strong>아직 문해력 요약이 없어요</strong>' +
          '<p>문해력에서 지문을 읽고 한 줄 요약을 남겨 보세요.</p><button type="button" class="btn primary" data-empty-go="lit">문해력 하러 가기 →</button></div>';
      } else {
        var llist = store.litLogs.slice().sort(function (a, b) { return b.createdAt - a.createdAt; });
        body.innerHTML = '<div class="arc-tools"><span class="arc-count">' + llist.length + '편</span>' +
          '<button type="button" class="btn soft small" id="arcExportLit">⬇️ 전체 TXT 내보내기</button></div>' +
          '<div class="arc-list">' + llist.map(function (l) {
            return '<article class="card arc-card">' +
              '<div class="arc-top"><span class="arc-badge tone-gold">' + esc(l.area) + '</span><span class="arc-date">' + fmtTime(l.createdAt) + '</span>' +
              '<span class="arc-score">' + l.score + '점</span></div>' +
              '<h3 class="arc-title">' + esc(l.title) + '</h3>' +
              '<p class="arc-snippet"><b>내 한 줄 요약:</b> ' + esc(l.summary) + '</p>' +
              '<div class="arc-foot"><span class="arc-chars">근거 찾기 ' + (l.attempts <= 1 ? '첫 번째 성공' : l.attempts + '번 만에 성공') + '</span>' +
              '<span class="arc-actions"><button type="button" class="btn soft small" data-arc-litcopy="' + l.id + '">📋 복사</button>' +
              '<button type="button" class="btn soft small" data-arc-litdel="' + l.id + '">삭제</button></span></div>' +
              '</article>';
          }).join('') + '</div>';
        var exl = $('#arcExportLit');
        if (exl) exl.addEventListener('click', function () {
          var txt = llist.map(function (l) { return '[' + fmtTime(l.createdAt) + ' · ' + l.area + '] ' + l.title + ' (' + l.score + '점)\n' + l.summary; }).join('\n\n──────────\n\n');
          downloadText('기초표현_문해력요약_모음_' + dateKey() + '.txt', txt); toast('전체 요약을 TXT로 내려받았어요.');
        });
        body.addEventListener('click', function (e) {
          var c = e.target.closest('[data-arc-litcopy]');
          if (c) { var l = store.litLogs.filter(function (x) { return x.id === c.getAttribute('data-arc-litcopy'); })[0]; if (l) copyText(l.title + '\n' + l.summary); return; }
          var d = e.target.closest('[data-arc-litdel]');
          if (d) {
            if (d.dataset.armed === '1') {
              var id = d.getAttribute('data-arc-litdel');
              store.litLogs = store.litLogs.filter(function (x) { return x.id !== id; });
              save(K.lit, store.litLogs); toast('요약을 삭제했어요.'); renderArchive({});
            } else {
              d.dataset.armed = '1'; d.classList.add('is-armed'); d.textContent = '정말 삭제?';
              setTimeout(function () { d.dataset.armed = ''; d.classList.remove('is-armed'); d.textContent = '삭제'; }, 3000);
            }
          }
        });
      }
    } else {
      var rlist = store.records.slice().sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
      var recHtml = '<div class="card portfolio-card"><div><strong>📊 독서·학습 포트폴리오와 이어져 있어요</strong>' +
        '<p>학습기록을 저장하면 포트폴리오 학습노트로 보낼 기록이 준비돼요. 버튼을 누르면 포트폴리오에서 바로 확인할 수 있어요.</p></div>' +
        '<a class="btn primary small" href="' + PORTFOLIO_URL + '" target="_blank" rel="noopener">포트폴리오에서 확인하기 →</a></div>';
      if (!rlist.length) {
        body.innerHTML = recHtml + '<div class="card empty-card"><span class="empty-ico" aria-hidden="true">📊</span><strong>아직 학습기록이 없어요</strong>' +
          '<p>오늘 연습을 마치고 <b>📝 학습기록하기</b>로 점수와 한 줄 소감을 남겨 보세요.</p><button type="button" class="btn primary" data-empty-go="today">오늘 루틴으로 가기 →</button></div>';
      } else {
        body.innerHTML = recHtml + '<div class="arc-tools"><span class="arc-count">' + rlist.length + '건</span>' +
          '<button type="button" class="btn soft small" id="arcExportRec">⬇️ 전체 TXT 내보내기</button></div>' +
          '<div class="arc-list">' + rlist.map(function (r) {
            var stars = ''; for (var i = 1; i <= 5; i++) stars += i <= r.score ? '★' : '☆';
            var areas = (r.areas || []).map(function (k) { return AREA_ICON[k] + ' ' + AREA_LABEL[k]; }).join(' · ');
            return '<article class="card record-card">' +
              '<div class="arc-top"><span class="arc-date">' + fmtTime(new Date(r.createdAt).getTime()) + '</span>' +
              '<span class="arc-score lr-stars-txt">' + stars + '</span></div>' +
              '<div class="rec-grid"><div><span>이용 시간</span><b>' + r.minutes + '분</b></div>' +
              '<div><span>완료 영역</span><b>' + (areas || '—') + '</b></div>' +
              (r.litScore != null ? '<div><span>문해력 점수</span><b>' + r.litScore + '점</b></div>' : '<div><span>자가평가</span><b>' + r.score + '점</b></div>') + '</div>' +
              '<p class="rec-memo">“' + esc(r.memo) + '”</p>' +
              '<div class="arc-foot"><span class="arc-chars">' + esc(r.category) + '</span>' +
              '<span class="arc-actions"><a class="btn soft small" href="' + PORTFOLIO_URL + '" target="_blank" rel="noopener">포트폴리오에서 보기</a>' +
              '<button type="button" class="btn soft small" data-rec-del="' + r.id + '">삭제</button></span></div>' +
              '</article>';
          }).join('') + '</div>';
        var exr = $('#arcExportRec');
        if (exr) exr.addEventListener('click', function () {
          var txt = rlist.map(function (r) {
            return '[' + fmtTime(new Date(r.createdAt).getTime()) + '] ' + r.title + '\n이용 시간: ' + r.minutes + '분 · 내 점수: ' + r.score + '점' +
              (r.litScore != null ? ' · 문해력 점수: ' + r.litScore + '점' : '') + '\n한 줄 소감: ' + r.memo;
          }).join('\n\n──────────\n\n');
          downloadText('기초표현_학습기록_모음_' + dateKey() + '.txt', txt); toast('학습기록을 TXT로 내려받았어요.');
        });
        body.addEventListener('click', function (e) {
          var d = e.target.closest('[data-rec-del]');
          if (!d) return;
          if (d.dataset.armed === '1') {
            var id = d.getAttribute('data-rec-del');
            store.records = store.records.filter(function (x) { return x.id !== id; });
            save(K.records, store.records); toast('학습기록을 삭제했어요.'); renderArchive({});
          } else {
            d.dataset.armed = '1'; d.classList.add('is-armed'); d.textContent = '정말 삭제?';
            setTimeout(function () { d.dataset.armed = ''; d.classList.remove('is-armed'); d.textContent = '삭제'; }, 3000);
          }
        });
      }
    }
    $$('#archiveBody [data-empty-go]').forEach(function (b) {
      b.addEventListener('click', function () { navigate('#/' + b.getAttribute('data-empty-go')); });
    });
  }

  function openWritingDetail(id) {
    var e = store.archive.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    var html = '<div class="detail-modal">' +
      '<div class="detail-meta"><span class="arc-badge tone-' + ['coral', 'teal', 'violet'][e.stage] + '">' + esc(e.stageNum) + '</span>' +
      '<span class="arc-date">' + fmtTime(e.createdAt) + '</span></div>' +
      '<h3 class="detail-title">' + esc(e.title) + '</h3>' +
      '<p class="detail-topic">글감: ' + esc(e.topic) + '</p>' +
      '<div class="detail-text">' + esc(e.text) + '</div>' +
      '<p class="detail-chars">' + e.chars + '자 (공백 제외)</p>' +
      '<div class="detail-actions">' +
      '<button type="button" class="btn primary" data-detail-copy="1">📋 복사</button>' +
      '<button type="button" class="btn soft" data-detail-txt="1">⬇️ TXT</button>' +
      '<button type="button" class="btn ghost" data-detail-del="1">삭제</button>' +
      '</div></div>';
    openSheet('쓴 글 펼쳐 보기', html, 'detail');
    $$('#sheetBody [data-detail-copy]').forEach(function (b) { b.addEventListener('click', function () { copyText(e.title + '\n\n' + e.text); }); });
    $$('#sheetBody [data-detail-txt]').forEach(function (b) { b.addEventListener('click', function () {
      downloadText('기초표현_' + e.title.replace(/[^\w가-힣]+/g, '_').slice(0, 24) + '_' + e.dateKey + '.txt', e.title + '\n\n' + e.text);
      toast('TXT 파일로 내려받았어요.');
    }); });
    var del = $('#sheetBody [data-detail-del]');
    if (del) del.addEventListener('click', function () {
      if (del.dataset.armed === '1') {
        store.archive = store.archive.filter(function (x) { return x.id !== e.id; });
        save(K.archive, store.archive);
        closeSheet(); toast('글을 삭제했어요.'); renderArchive({});
      } else {
        del.dataset.armed = '1'; del.classList.add('is-armed'); del.textContent = '정말 삭제할까요?';
        setTimeout(function () { del.dataset.armed = ''; del.classList.remove('is-armed'); del.textContent = '삭제'; }, 3000);
      }
    });
  }

  /* ═════════════════════════════════════════
     render & 라우팅
  ═════════════════════════════════════════ */
  function saveActiveBoard() {
    if (!activeBoard || !activeBoardKey) return;
    if (activeBoard.strokes.length) boardCache[activeBoardKey] = activeBoard.getStrokes();
    else delete boardCache[activeBoardKey];
    activeBoard = null; activeBoardKey = null;
  }

  function render() {
    var route = parseHash();
    var path = route.path;
    if (['today', 'draw', 'hand', 'write', 'lit', 'archive', 'detective'].indexOf(path) < 0) {
      location.replace('#/today'); return;
    }
    stopSpeak();
    clearTimeout(detFillTimer);
    saveActiveBoard();
    leaveStudio();
    setActiveNav(path);
    var view = $('#view');
    if (path === 'today') renderToday();
    else if (path === 'draw') renderDraw(route.params);
    else if (path === 'hand') renderHand(route.params);
    else if (path === 'write') renderWrite(route.params);
    else if (path === 'lit') renderLit(route.params);
    else if (path === 'detective') renderDetective(route.params);
    else if (path === 'archive') renderArchive(route.params);
    // 스튜디오 화면이면 자동 이용시간 측정 시작
    if (path === 'draw' || path === 'hand' || path === 'write' || path === 'lit' || path === 'detective') enterStudio(path);
    updateHeader();
    if (window.scrollTo) window.scrollTo(0, 0);
  }

  /* ═════════════════════════════════════════
     시작
  ═════════════════════════════════════════ */
  function bindGlobal() {
    window.addEventListener('hashchange', function () {
      if (sheetMode) closeSheet();
      render();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { flushStudyTime(); saveTimeNow(); }
      else timeState.lastTs = Date.now();
    });
    window.addEventListener('pagehide', function () { flushStudyTime(); saveTimeNow(); });
    $('#sheetClose').addEventListener('click', closeSheet);
    $('#sheetBackdrop').addEventListener('click', function (e) { if (e.target === $('#sheetBackdrop')) closeSheet(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#sheetBackdrop').hidden) closeSheet(); });
  }

  function boot() {
    bindGlobal();
    bindTimerBar();
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
