/* 영어 흘려듣기 TV — 핵심 계산 (시간대·남은 시간·YouTube 주소 해석·포트폴리오 기록 모양)
   화면 그리기와 따로 두어 시험하기 쉽게 만든 순수 함수 모음입니다.
   아이 이름·개인 기록은 들어 있지 않습니다. */
(function (global) {
  'use strict';

  var DEFAULT_PIN = '4788';
  var STORE_KEY = 'englishListen.v1';
  var STATE_VERSION = 2;
  var DEFAULT_GOAL_MORNING = 20;      // 오전 20분 + 오후 40분 = 하루 목표 60분(1시간)
  var DEFAULT_GOAL_AFTERNOON = 40;
  var DEFAULT_MAX_DAILY_MIN = 80;     // 하루 최대 허용 80분(1시간 20분) — 다 들으면 저절로 멈춤
  var PORTFOLIO_BASE = 'https://jamsusim.github.io/reading-portfolio/';
  var RP_INBOX_KEY = 'readingPortfolio.externalInbox.v1';
  var RP_PROFILES_KEY = 'readingPortfolio.profiles.v1';
  var RP_STORE_KEY = 'readingPortfolio.v1';
  var SOURCE_APP = '영어 흘려듣기 TV';
  // reading-portfolio 의 학습 항목 '흘듣'(이름: 흘려듣기)으로 이어지는 과목 이름
  var CATEGORY_LABEL = '흘려듣기';

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function dayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseHM(s) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(s == null ? '' : s).trim());
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = parseInt(m[2], 10);
    if (h > 24 || mi > 59 || (h === 24 && mi > 0)) return null;
    return h * 60 + mi;
  }

  function fmtHM(min) {
    min = ((Math.round(min) % 1440) + 1440) % 1440;
    return pad2(Math.floor(min / 60)) + ':' + pad2(min % 60);
  }

  // 시각 표기 — 00:00~11:59 는 '오전 HH:MM', 12:00~23:59 는 '오후 H:MM'
  // ('11:00' → '오전 11:00', '17:00' → '오후 5:00', '12:30' → '오후 12:30')
  function fmtKoreanTime(hm) {
    var m = parseHM(hm);
    if (m == null) return String(hm == null ? '' : hm);
    var h = Math.floor(m / 60), mi = m % 60;
    if (h < 12) return '오전 ' + pad2(h) + ':' + pad2(mi);
    return '오후 ' + (h === 12 ? 12 : h - 12) + ':' + pad2(mi);
  }

  function fmtKoreanRange(start, end) {
    return fmtKoreanTime(start) + ' ~ ' + fmtKoreanTime(end);
  }

  function secOfDay(d) { return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); }

  // 주소의 ?previewTime=06:30 — 시각 미리보기(초). 없거나 틀리면 null.
  function parsePreviewTime(search) {
    var m = /[?&]previewTime=([^&]+)/.exec(String(search || ''));
    if (!m) return null;
    var v = m[1];
    try { v = decodeURIComponent(v); } catch (e) { /* 그대로 */ }
    var mm = /^(\d{1,2}):(\d{2})$/.exec(v);
    if (!mm) return null;
    var h = parseInt(mm[1], 10), mi = parseInt(mm[2], 10);
    if (h > 23 || mi > 59) return null;
    return h * 3600 + mi * 60;
  }

  function fmtClock(sec) { // '1:02:33' / '2:33' / '0:05'
    if (sec == null || !isFinite(sec)) return '--:--';
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(s);
    return m + ':' + pad2(s);
  }

  function fmtKoreanLeft(sec) { // '3시간 15분' / '15분' / '40초'
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    if (h > 0) return h + '시간 ' + m + '분';
    if (m > 0) return m + '분';
    return sec + '초';
  }

  function fmtDuration(sec) { // 영상 길이 '24:08' / '1:02:33'
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(s);
    return m + ':' + pad2(s);
  }

  function fmtMinutesText(sec) { // '42분 10초' / '30분' / '45초'
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    if (m && s) return m + '분 ' + s + '초';
    if (m) return m + '분';
    return s + '초';
  }

  // 초를 빠짐없이 보여 준다 — '5분 00초' / '12분 34초' / '1시간 05분 12초' (기록·포트폴리오에 쓴다)
  function fmtExact(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + '시간 ' + pad2(m) + '분 ' + pad2(s) + '초';
    return m + '분 ' + pad2(s) + '초';
  }

  // 살아 움직이는 재생 타이머 — '00:00' / '12:34' / '1:02:33'
  function fmtMMSS(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(s);
    return pad2(m) + ':' + pad2(s);
  }

  // 영상 단계 배지 — 'JD3'~'JD6' (목록에 없는 직접 추가 영상은 'ADD' → [추가])
  function levelOf(level) {
    var lv = String(level || '').toUpperCase();
    return /^JD[3-6]$/.test(lv) ? lv : 'ADD';
  }
  function levelTag(level) {
    var lv = levelOf(level);
    return lv === 'ADD' ? '[추가]' : '[' + lv + ']';
  }

  /* ── 시간표(재생 가능 시간대) ───────────────────────────── */

  function defaultWindows() {
    return [
      { id: 'morning', label: '오전', icon: '☀️', start: '06:00', end: '07:30', goalMin: DEFAULT_GOAL_MORNING, enabled: true },
      { id: 'afternoon', label: '오후', icon: '🌤️', start: '11:00', end: '17:00', goalMin: DEFAULT_GOAL_AFTERNOON, enabled: true }
    ];
  }

  function defaultSettings() {
    return { pin: DEFAULT_PIN, autoNext: true, repeat: false, windows: defaultWindows(), unlock: null, maxDailyMin: DEFAULT_MAX_DAILY_MIN, ytHost: 'youtube' };
  }

  function defaultState() {
    return {
      version: STATE_VERSION,
      settings: defaultSettings(),
      days: {},
      watched: {},
      favorites: {},
      customVideos: [],
      hidden: {},
      lastVideoId: null,
      extTimer: null,
      sync: { at: null, date: null, mode: null }
    };
  }

  function clampNum(v, lo, hi, dflt) {
    var n = Number(v);
    if (!isFinite(n)) return dflt;
    n = Math.round(n);
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  }

  function normWindow(w, fallback) {
    w = w && typeof w === 'object' ? w : {};
    var f = fallback || {};
    var start = parseHM(w.start) != null ? fmtHM(parseHM(w.start)) : (f.start || '06:00');
    var end = parseHM(w.end) != null ? fmtHM(parseHM(w.end)) : (f.end || '07:30');
    return {
      id: f.id || w.id || 'win',
      label: f.label || w.label || '시간',
      icon: f.icon || w.icon || '⏰',
      start: start,
      end: end,
      goalMin: clampNum(w.goalMin, 0, 240, f.goalMin != null ? f.goalMin : 20),
      enabled: w.enabled !== false
    };
  }

  function normWindows(list) {
    var defs = defaultWindows();
    list = Array.isArray(list) ? list : [];
    return defs.map(function (d, i) {
      var hit = null;
      for (var j = 0; j < list.length; j++) if (list[j] && list[j].id === d.id) hit = list[j];
      return normWindow(hit || list[i] || d, d);
    });
  }

  function normalizeState(raw) {
    var st = defaultState();
    if (!raw || typeof raw !== 'object') return st;
    var oldVer = Number(raw.version) || 1;
    var s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    var pin = String(s.pin == null ? '' : s.pin);
    st.settings.pin = /^\d{4}$/.test(pin) ? pin : DEFAULT_PIN;
    st.settings.autoNext = s.autoNext !== false;
    st.settings.repeat = s.repeat === true;
    st.settings.windows = normWindows(s.windows);
    st.settings.unlock = normUnlock(s.unlock);
    // v1 → v2: 하루 목표 50분(20+30) → 60분(20+40), 하루 최대 80분 신설.
    // 아직 손대지 않은 예전 기본값(오전 20 · 오후 30)만 새 기본값으로 옮기고, 직접 바꾼 값은 그대로 둔다.
    if (oldVer < 2 && st.settings.windows[0].goalMin === 20 && st.settings.windows[1].goalMin === 30) {
      st.settings.windows[1].goalMin = DEFAULT_GOAL_AFTERNOON;
    }
    st.settings.maxDailyMin = clampNum(s.maxDailyMin == null ? DEFAULT_MAX_DAILY_MIN : s.maxDailyMin, 30, 240, DEFAULT_MAX_DAILY_MIN);
    // 기본은 www.youtube.com (YouTube 프리미엄 로그인 쿠키를 써서 광고가 안 뜨게). 프라이버시 모드는 youtube-nocookie.com
    st.settings.ytHost = s.ytHost === 'nocookie' ? 'nocookie' : 'youtube';
    st.version = STATE_VERSION;
    st.days = raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days) ? raw.days : {};
    Object.keys(st.days).forEach(function (k) {
      var d = st.days[k];
      if (!d || typeof d !== 'object') { delete st.days[k]; return; }
      d.seconds = Math.max(0, Number(d.seconds) || 0);
      d.extraMin = clampNum(d.extraMin == null ? 0 : d.extraMin, 0, 300, 0);
      d.videos = d.videos && typeof d.videos === 'object' ? d.videos : {};
      d.ratings = d.ratings && typeof d.ratings === 'object' ? d.ratings : {};
      Object.keys(d.videos).forEach(function (id) {
        var v = d.videos[id];
        if (!v || typeof v !== 'object') { delete d.videos[id]; return; }
        v.seconds = Math.max(0, Number(v.seconds) || 0);
        v.completed = !!v.completed;
        v.title = String(v.title || '');
        if (v.level) v.level = levelOf(v.level);
      });
      Object.keys(d.ratings).forEach(function (id) {
        var r = d.ratings[id];
        if (!r || typeof r !== 'object') { delete d.ratings[id]; return; }
        r.stars = clampNum(r.stars == null ? 0 : r.stars, 0, 5, 0);
        r.reaction = String(r.reaction || '').slice(0, 20);
        r.note = String(r.note || '').slice(0, 100);
      });
    });
    st.watched = raw.watched && typeof raw.watched === 'object' ? raw.watched : {};
    st.favorites = raw.favorites && typeof raw.favorites === 'object' ? raw.favorites : {};
    st.hidden = raw.hidden && typeof raw.hidden === 'object' ? raw.hidden : {};
    st.customVideos = [];
    if (Array.isArray(raw.customVideos)) {
      raw.customVideos.forEach(function (v) {
        if (!v || typeof v !== 'object') return;
        var id = String(v.id || '').trim();
        var title = String(v.title || '').trim();
        if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !title) return;
        if (st.customVideos.some(function (x) { return x.id === id; })) return;
        st.customVideos.push({
          id: id, cat: String(v.cat || 'fun'), level: 'CUSTOM',
          title: title.slice(0, 120), series: String(v.series || '엄마가 추가함').slice(0, 60),
          channel: String(v.channel || '').slice(0, 60), note: String(v.note || '').slice(0, 120),
          dur: Math.max(0, Math.round(Number(v.dur) || 0)), addedAt: v.addedAt || null
        });
      });
    }
    st.lastVideoId = /^[A-Za-z0-9_-]{11}$/.test(String(raw.lastVideoId || '')) ? raw.lastVideoId : null;
    var et = raw.extTimer;
    st.extTimer = (et && typeof et === 'object' && Number(et.startedAt) > 0 && String(et.videoId || '')) ? { date: /^\d{4}-\d{2}-\d{2}$/.test(String(et.date || '')) ? String(et.date) : dayKey(), videoId: String(et.videoId).slice(0, 11), startedAt: Number(et.startedAt) } : null;
    st.sync = raw.sync && typeof raw.sync === 'object' ? raw.sync : { at: null, date: null, mode: null };
    return st;
  }

  function normUnlock(u) {
    if (!u || typeof u !== 'object') return null;
    if (u.mode === 'always') return { mode: 'always', setAt: Number(u.setAt) || 0 };
    if (u.mode === 'today' && /^\d{4}-\d{2}-\d{2}$/.test(String(u.date || ''))) {
      return { mode: 'today', date: String(u.date), setAt: Number(u.setAt) || 0 };
    }
    if (u.mode === 'until') {
      var until = Number(u.until);
      if (isFinite(until) && until > 0) return { mode: 'until', until: until, setAt: Number(u.setAt) || 0 };
    }
    return null;
  }

  function windowSpan(w) {
    if (!w || w.enabled === false) return null;
    var s = parseHM(w.start), e = parseHM(w.end);
    if (s == null || e == null) return null;
    var startSec = s * 60, endSec = e * 60;
    if (endSec === 86400) endSec = 86400;
    if (startSec === endSec) return null;
    return { startSec: startSec, endSec: endSec, overnight: endSec < startSec };
  }

  // 지금 들어가 있는 시간대 — { win, remainSec } 또는 null
  function findActiveWindow(nowSec, windows) {
    windows = windows || [];
    for (var i = 0; i < windows.length; i++) {
      var w = windows[i], sp = windowSpan(w);
      if (!sp) continue;
      if (!sp.overnight) {
        if (nowSec >= sp.startSec && nowSec < sp.endSec) return { win: w, remainSec: sp.endSec - nowSec };
      } else {
        if (nowSec >= sp.startSec) return { win: w, remainSec: (86400 - nowSec) + sp.endSec };
        if (nowSec < sp.endSec) return { win: w, remainSec: sp.endSec - nowSec };
      }
    }
    return null;
  }

  // 다음에 열리는 시간대 — { win, inSec } 또는 null
  function nextOpenWindow(nowSec, windows) {
    windows = windows || [];
    var best = null;
    for (var i = 0; i < windows.length; i++) {
      var w = windows[i], sp = windowSpan(w);
      if (!sp) continue;
      var inSec;
      if (nowSec < sp.startSec) inSec = sp.startSec - nowSec;
      else inSec = (86400 - nowSec) + sp.startSec;
      if (inSec <= 0) inSec = 86400;
      if (!best || inSec < best.inSec) best = { win: w, inSec: inSec };
    }
    return best;
  }

  function secondsToMidnight(now) {
    var end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, Math.round((end.getTime() - now.getTime()) / 1000));
  }

  function unlockInfo(unlock, now, nowMs) {
    if (!unlock) return { active: false, mode: null, remainSec: 0 };
    if (unlock.mode === 'always') return { active: true, mode: 'always', remainSec: Infinity };
    if (unlock.mode === 'today') {
      if (unlock.date === dayKey(now)) return { active: true, mode: 'today', remainSec: secondsToMidnight(now) };
      return { active: false, mode: 'today', remainSec: 0 };
    }
    if (unlock.mode === 'until') {
      var left = Math.floor((unlock.until - nowMs) / 1000);
      if (left > 0) return { active: true, mode: 'until', remainSec: left };
      return { active: false, mode: 'until', remainSec: 0 };
    }
    return { active: false, mode: null, remainSec: 0 };
  }

  /* 지금 재생해도 되는지 — 화면 표시에 필요한 것을 전부 담아 돌려준다.
     kind: 'window' (시간대 안) | 'unlock' (엄마가 임시로 열어 줌) | 'cap' (오늘 최대 허용을 다 들음) | 'locked' */
  function checkAccess(settings, now, nowMs, day) {
    settings = settings || defaultSettings();
    now = now || new Date();
    if (nowMs == null) nowMs = now.getTime();
    var nowSec = secOfDay(now);
    var act = findActiveWindow(nowSec, settings.windows);
    var nx = nextOpenWindow(nowSec, settings.windows);
    var un = unlockInfo(settings.unlock, now, nowMs);
    var cap = capInfo(day, settings);
    var next = nx ? { id: nx.win.id, label: nx.win.label, icon: nx.win.icon, start: nx.win.start, end: nx.win.end, inSec: nx.inSec } : null;
    var cur = act ? { id: act.win.id, label: act.win.label, icon: act.win.icon, start: act.win.start, end: act.win.end, goalMin: act.win.goalMin, remainSec: act.remainSec } : null;
    if (cap.reached) {
      // 오늘 최대 허용 시간을 다 들었다 — 시간대 안이거나 엄마가 열어 줬어도 멈춘다
      return { allowed: false, kind: 'cap', nowSec: nowSec, window: cur, next: next, unlock: un, remainSec: 0, cap: cap };
    }
    var allowed = !!act || un.active;
    var kind = act ? 'window' : (un.active ? 'unlock' : 'locked');
    var rawRemain = act ? act.remainSec : (un.active ? un.remainSec : 0);
    var remainSec = allowed ? Math.min(rawRemain, cap.remainSec) : 0;   // 시간대가 남아도 하루 한도까지만
    return { allowed: allowed, kind: kind, nowSec: nowSec, window: cur, next: next, unlock: un, remainSec: remainSec, cap: cap };
  }

  /* 하루 한도 — 기본 80분(1시간 20분) + 엄마가 오늘 더 열어 준 시간(extraMin) */
  function capInfo(day, settings) {
    settings = settings || defaultSettings();
    var maxMin = Math.round(Number(settings.maxDailyMin));
    if (!isFinite(maxMin) || maxMin <= 0) maxMin = DEFAULT_MAX_DAILY_MIN;
    maxMin = Math.max(0, Math.min(240, maxMin));
    var extraMin = Math.max(0, Math.round(Number(day && day.extraMin) || 0));
    var capMin = maxMin + extraMin;
    var capSec = capMin * 60;
    var usedSec = Math.max(0, Math.round(Number(day && day.seconds) || 0));
    var remainSec = Math.max(0, capSec - usedSec);
    return { maxMin: maxMin, extraMin: extraMin, capMin: capMin, capSec: capSec, usedSec: usedSec, remainSec: remainSec, reached: capSec > 0 && usedSec >= capSec };
  }

  // 오늘의 목표 — 켜 둔 시간대 목표의 합(오전 20 + 오후 40 = 60분)
  function goalInfo(day, settings) {
    settings = settings || defaultSettings();
    var wins = settings.windows || [];
    var goalMin = 0, parts = [];
    wins.forEach(function (w) {
      if (!w || w.enabled === false) return;
      if (!windowSpan(w)) return;
      var g = Math.max(0, Math.round(Number(w.goalMin) || 0));
      goalMin += g;
      parts.push(w.label + ' ' + g + '분');
    });
    var doneSec = Math.max(0, Math.round(Number(day && day.seconds) || 0));
    var goalSec = goalMin * 60;
    var remainSec = Math.max(0, goalSec - doneSec);
    var pct = goalSec > 0 ? Math.min(100, Math.round(doneSec / goalSec * 100)) : (doneSec > 0 ? 100 : 0);
    return { goalMin: goalMin, goalSec: goalSec, doneSec: doneSec, remainSec: remainSec, pct: pct, parts: parts, done: goalSec > 0 && doneSec >= goalSec };
  }

  /* ── YouTube 재생 호스트 ───────────────────────────── */
  function ytHostUrl(settings) {
    return (settings && settings.ytHost === 'nocookie') ? 'https://www.youtube-nocookie.com' : 'https://www.youtube.com';
  }
  // 유튜브 앱으로 바로 열기 (YouTube Premium 이면 광고 없이 재생)
  function youtubeWatchUrl(id) {
    return 'https://www.youtube.com/watch?v=' + encodeURIComponent(String(id || ''));
  }

  /* ── YouTube 주소·ID 해석 ─────────────────────────────── */

  function parseYouTubeId(input) {
    var s = String(input == null ? '' : input).trim();
    if (!s) return null;
    if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
    var m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/|v\/))([A-Za-z0-9_-]{11})/.exec(s);
    if (m) return m[1];
    try {
      var u = new URL(s);
      if (/(^|\.)youtu\.be$/.test(u.hostname)) {
        var p = u.pathname.replace(/^\//, '').slice(0, 11);
        if (/^[A-Za-z0-9_-]{11}$/.test(p)) return p;
      }
      if (/(^|\.)youtube(?:-nocookie)?\.com$/.test(u.hostname)) {
        var v = u.searchParams.get('v');
        if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
        var pm = /^\/(?:shorts|embed|live|v)\/([A-Za-z0-9_-]{11})/.exec(u.pathname);
        if (pm) return pm[1];
      }
    } catch (e) { /* 주소가 아니어도 위 정규식으로 이미 찾았을 수 있음 */ }
    return null;
  }

  /* ── 포트폴리오(reading-portfolio) 기록 만들기 ─────────── */

  function shortText(s, max) {
    s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    if (!max || s.length <= max) return s;
    return s.slice(0, max - 1).trim() + '…';
  }

  function ratingOf(day, id) {
    var r = day && day.ratings ? day.ratings[id] : null;
    if (!r) return null;
    // 별점이 없어도 한마디·소감만 남겼으면 기록에 담는다
    if (!r.stars && !r.reaction && !r.note) return null;
    return r;
  }

  /* reading-portfolio 외부 기록 모양:
     { id, date, category, title, minutes, score, memo, sourceApp, createdAt, items, totalSeconds }
     - id = 'englisten-YYYY-MM-DD' (하루 한 줄 — 같은 날은 늘 같은 id라 다시 저장하면 그 자리에서 바뀐다)
     - category '흘려듣기' → reading-portfolio 의 '흘듣' 학습 항목
     - minutes = 오늘 본 모든 영상의 '초를 전부 합한' 분 (여러 편이어도 합산, 2초짜리 사고 탭은 0분)
     - score = 오늘 본 영상 별점 평균(없으면 '')
     - items = [{ level:'JD4', title, seconds, stars, reaction, note }] — 포트폴리오가 [JD4] 칩·시간·별점·소감으로 그린다
     - memo = 줄 단위 글 ('[JD4] 제목 — 5분 12초 · ⭐5 · 재밌어! · 소감: …') */
  function buildPortfolioRecord(date, day, titleLookup) {
    if (!day || !day.videos) return null;
    var vids = day.videos;
    var ids = Object.keys(vids).filter(function (id) {
      var v = vids[id];
      return v && (Number(v.seconds) >= 1 || v.completed);
    });
    if (!ids.length) return null;
    ids.sort(function (a, b) { return (Number(vids[a].firstAt) || 0) - (Number(vids[b].firstAt) || 0); });

    var totalSec = 0;
    ids.forEach(function (id) { totalSec += Math.max(0, Number(vids[id].seconds) || 0); });
    totalSec = Math.round(totalSec);
    if (totalSec < 1) totalSec = ids.length; // '시청 완료'만 누른 경우에도 0초로 남기지 않는다

    var starList = [];
    var items = ids.map(function (id) {
      var v = vids[id];
      var r = ratingOf(day, id);
      var sec = Math.max(0, Math.round(Number(v.seconds) || 0));
      if (sec < 1 && v.completed) sec = 1;
      var it = {
        level: levelOf(v.level),
        title: String(v.title || (titleLookup ? titleLookup(id) : '') || id).slice(0, 80),
        seconds: sec,
        stars: r && r.stars ? Number(r.stars) : 0,
        reaction: r && r.reaction ? String(r.reaction).slice(0, 20) : '',
        note: r && r.note ? String(r.note).slice(0, 100) : ''
      };
      if (it.stars) starList.push(it.stars);
      return it;
    });

    var avg = '';
    if (starList.length) {
      var sum = starList.reduce(function (a, b) { return a + b; }, 0);
      avg = Math.round(sum / starList.length * 10) / 10;
    }

    var head = '오늘 본 영상 ' + items.length + '편 · 총 ' + fmtExact(totalSec) + ' 재생' + (avg !== '' ? ' · 평균 ⭐' + avg : '');
    function buildMemo(titleMax, noteMax) {
      var lines = items.map(function (it) {
        var bits = [fmtExact(it.seconds)];
        if (it.stars) bits.push('⭐' + it.stars);
        if (it.reaction) bits.push(shortText(it.reaction, 14));
        if (it.note) bits.push('소감: ' + shortText(it.note, noteMax));
        return levelTag(it.level) + ' ' + shortText(it.title, titleMax) + ' — ' + bits.join(' · ');
      });
      return head + '\n' + lines.join('\n');
    }
    var memo = buildMemo(40, 40);
    if (memo.length > 490) {
      for (var t = 36; t >= 14 && memo.length > 490; t -= 4) memo = buildMemo(t, 40);
      for (var n = 32; n >= 12 && memo.length > 490; n -= 4) memo = buildMemo(14, n);
      if (memo.length > 490) memo = memo.slice(0, 488).trim() + '…';
    }

    var firstTitle = shortText(items[0].title || '영어 흘려듣기', 58);
    var title = firstTitle + (items.length > 1 ? ' 외 ' + (items.length - 1) + '편' : '');

    return {
      id: 'englisten-' + date,
      date: date,
      category: CATEGORY_LABEL,
      title: shortText(title, 80),
      minutes: Math.min(1440, Math.max(0, Math.round(totalSec / 60))),  // 영상 여러 편은 초를 모두 합해 분으로 (합산)
      totalSeconds: totalSec,
      score: avg,
      memo: memo,
      sourceApp: SOURCE_APP,
      createdAt: new Date().toISOString(),
      items: items
    };
  }

  // reading-portfolio 가 외부 기록을 학습노트로 담을 때 만드는 글(importExternalStudy 와 같은 모양)
  function composeEntryMemo(rec) {
    var parts = [];
    if (rec.sourceApp) parts.push('[' + rec.sourceApp + ']');
    if (rec.title) parts.push(rec.title);
    if (rec.score !== '' && rec.score != null) parts.push('점수 ' + rec.score);
    if (rec.memo) parts.push(rec.memo);
    return parts.join(' · ').slice(0, 1000);
  }

  /* 포트폴리오 주소에 오늘 기록을 담아 바로 보내는 링크(?importStudy=<base64url>).
     홈 화면에 따로 추가한 앱·인앱 브라우저처럼 저장소가 분리된 곳에서도 기록이 그대로 들어간다. */
  var B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

  function b64urlEncode(str) {
    var s = String(str == null ? '' : str);
    var bytes = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xC0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        var c2 = s.charCodeAt(i + 1);
        if (c2 >= 0xDC00 && c2 <= 0xDFFF) {
          var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
          bytes.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
          i++;
          continue;
        }
        bytes.push(0xEF, 0xBF, 0xBD);
      } else { bytes.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    var out = '';
    for (var j = 0; j < bytes.length; j += 3) {
      var b0 = bytes[j], b1 = j + 1 < bytes.length ? bytes[j + 1] : -1, b2 = j + 2 < bytes.length ? bytes[j + 2] : -1;
      out += B64URL.charAt(b0 >> 2);
      out += B64URL.charAt(((b0 & 3) << 4) | (b1 >= 0 ? (b1 >> 4) : 0));
      if (b1 >= 0) out += B64URL.charAt(((b1 & 15) << 2) | (b2 >= 0 ? (b2 >> 6) : 0));
      if (b2 >= 0) out += B64URL.charAt(b2 & 63);
    }
    return out;   // 패딩 없는 base64url
  }

  function buildImportUrl(rec, base) {
    var root = String(base || PORTFOLIO_BASE);
    if (root.charAt(root.length - 1) !== '/') root += '/';
    if (!rec) return root + '#study';
    return root + '?importStudy=' + b64urlEncode(JSON.stringify([rec])) + '#study';
  }

  /* ── 포트폴리오 저장소(localStorage)와 이어 주기 ───────── */

  function readJSON(storage, key) {
    try {
      var raw = storage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) { return null; }
  }

  function readInbox(storage) {
    var o = readJSON(storage, RP_INBOX_KEY);
    if (Array.isArray(o)) return o.slice();
    if (o && Array.isArray(o.items)) return o.items.slice();
    if (o && typeof o === 'object' && (o.id || o.title)) return [o];
    return [];
  }

  function writeInbox(storage, list) {
    if (!list.length) { try { storage.removeItem(RP_INBOX_KEY); } catch (e) { /* 무시 */ } return; }
    storage.setItem(RP_INBOX_KEY, JSON.stringify(list));
  }

  function patchStudyEntry(state, rec) {
    if (!state || !Array.isArray(state.study)) return false;
    for (var i = 0; i < state.study.length; i++) {
      var e = state.study[i];
      if (e && e.extId === rec.id) {
        e.date = rec.date;
        e.category = '흘듣';
        e.minutes = rec.minutes;
        e.memo = composeEntryMemo(rec);
        e.html = '';   // 다음에 포트폴리오를 열 때 items 로 [JD] 칩 html 을 다시 그린다
        e.title = rec.title;
        if (rec.score === '' || rec.score == null) { try { delete e.score; } catch (err) { e.score = ''; } }
        else e.score = rec.score;
        e.sourceApp = rec.sourceApp;
        e.extId = rec.id;
        if (rec.items && rec.items.length) e.items = rec.items;
        else { try { delete e.items; } catch (err2) { e.items = null; } }
        return true;
      }
    }
    return false;
  }

  function mirrorLegacy(storage, state, profileId) {
    try {
      var snap = {};
      Object.keys(state).forEach(function (k) { snap[k] = state[k]; });
      snap.profileId = profileId;
      storage.setItem(RP_STORE_KEY, JSON.stringify(snap));
    } catch (e) { /* 미러링 실패해도 본 저장소는 살아 있음 */ }
  }

  // 이미 포트폴리오에 들어간 같은 id(extId) 기록을 그 자리에서 고친다 — 새 줄을 또 만들지 않는다.
  function updateExistingInPortfolio(storage, rec) {
    var nowIso = new Date().toISOString();
    var store = readJSON(storage, RP_PROFILES_KEY);
    if (store && Array.isArray(store.items) && store.items.length) {
      var order = [];
      for (var i = 0; i < store.items.length; i++) if (store.items[i] && store.items[i].id === store.active) order.push(i);
      for (var j = 0; j < store.items.length; j++) if (order.indexOf(j) < 0) order.push(j);
      for (var k = 0; k < order.length; k++) {
        var item = store.items[order[k]];
        var st = item && item.state;
        if (!st || !patchStudyEntry(st, rec)) continue;
        st.updatedAt = nowIso;
        item.updatedAt = nowIso;
        store.updatedAt = nowIso;
        try {
          storage.setItem(RP_PROFILES_KEY, JSON.stringify(store));
          if (item.id === store.active) mirrorLegacy(storage, st, store.active);
        } catch (e) { return { updated: false }; }
        return { updated: true, profile: item.name || '' };
      }
      return { updated: false };
    }
    var legacy = readJSON(storage, RP_STORE_KEY);
    if (legacy && typeof legacy === 'object' && Array.isArray(legacy.study)) {
      if (patchStudyEntry(legacy, rec)) {
        legacy.updatedAt = nowIso;
        try { storage.setItem(RP_STORE_KEY, JSON.stringify(legacy)); return { updated: true, profile: '' }; }
        catch (e) { return { updated: false }; }
      }
    }
    return { updated: false };
  }

  /* 오늘 기록을 포트폴리오로 보낸다. (사용자가 '저장'을 누를 때만 부른다 — 자동 저장 없음)
     1) 공식 인박스(readingPortfolio.externalInbox.v1)에 같은 id 를 넣거나 바꾼다.
        → 포트폴리오를 열면(또는 열려 있으면) 학습노트 '흘듣' 한 줄로 들어간다. 같은 id 는 새 줄이 아니라 그 줄을 고친다.
     2) 같은 저장소에 포트폴리오 기록이 이미 있으면 그 자리에서도 고쳐 둔다. */
  function syncPortfolio(storage, rec) {
    if (!rec) return { ok: false, reason: 'empty' };
    if (!storage) return { ok: false, reason: 'unavailable' };
    var list = readInbox(storage);
    var replaced = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === rec.id) { list[i] = rec; replaced = true; break; }
    }
    if (!replaced) list.push(rec);
    try {
      storage.setItem(RP_INBOX_KEY, JSON.stringify(list));
    } catch (e) { return { ok: false, reason: 'quota' }; }
    var res = updateExistingInPortfolio(storage, rec);
    return { ok: true, mode: res.updated ? 'updated' : 'queued', replaced: replaced, profile: res.profile || '' };
  }

  // 포트폴리오에 오늘 id 줄이 들어 있는지
  function findPortfolioEntry(storage, id) {
    if (!id) return null;
    var store = readJSON(storage, RP_PROFILES_KEY);
    if (store && Array.isArray(store.items)) {
      for (var i = 0; i < store.items.length; i++) {
        var st = store.items[i] && store.items[i].state;
        if (!st || !Array.isArray(st.study)) continue;
        for (var j = 0; j < st.study.length; j++) {
          if (st.study[j] && st.study[j].extId === id) {
            return { scope: 'profile', profile: store.items[i].name || '', entry: st.study[j] };
          }
        }
      }
    }
    var legacy = readJSON(storage, RP_STORE_KEY);
    if (legacy && Array.isArray(legacy.study)) {
      for (var k = 0; k < legacy.study.length; k++) {
        if (legacy.study[k] && legacy.study[k].extId === id) return { scope: 'legacy', profile: '', entry: legacy.study[k] };
      }
    }
    return null;
  }

  function relTime(ms, nowMs) {
    if (!ms) return '';
    var s = Math.max(0, Math.round(((nowMs == null ? Date.now() : nowMs) - ms) / 1000));
    if (s < 10) return '방금 전';
    if (s < 60) return s + '초 전';
    if (s < 3600) return Math.floor(s / 60) + '분 전';
    if (s < 86400) return Math.floor(s / 3600) + '시간 전';
    return Math.floor(s / 86400) + '일 전';
  }

  /* 화면에 띄울 포트폴리오 연동 상태 */
  function portfolioStatus(storage, rec, sync, nowMs) {
    if (!rec) return { code: 'empty', text: '오늘 기록할 흘려듣기가 아직 없어요' };
    var inbox = readInbox(storage);
    var queued = inbox.some(function (x) { return x && x.id === rec.id; });
    var hit = findPortfolioEntry(storage, rec.id);
    if (hit) {
      return {
        code: 'recorded', entry: hit.entry, profile: hit.profile,
        text: '✅ 포트폴리오에 저장됨' + (sync && sync.at ? ' · ' + relTime(sync.at, nowMs) : '')
      };
    }
    if (queued) return { code: 'queued', text: '📨 저장됨 · 포트폴리오를 열면 반영돼요' };
    if (sync && sync.at && sync.date === rec.date) return { code: 'sent', text: '📨 저장됨 · ' + relTime(sync.at, nowMs) };
    return { code: 'none', text: '아직 포트폴리오에 저장 안 함' };
  }

  /* ── 평점 모으기 ─────────────────────────────────────── */

  // 영상별 가장 최근 평점 — { id: {stars, reaction, note, date} }
  function latestRatings(state) {
    var out = {};
    Object.keys(state.days || {}).sort().forEach(function (date) {
      var r = state.days[date] && state.days[date].ratings;
      if (!r) return;
      Object.keys(r).forEach(function (id) {
        var x = r[id];
        if (x && (x.stars || x.reaction || x.note)) out[id] = { stars: x.stars || 0, reaction: x.reaction || '', note: x.note || '', date: date };
      });
    });
    return out;
  }

  var api = {
    DEFAULT_PIN: DEFAULT_PIN,
    STATE_VERSION: STATE_VERSION,
    DEFAULT_GOAL_MORNING: DEFAULT_GOAL_MORNING,
    DEFAULT_GOAL_AFTERNOON: DEFAULT_GOAL_AFTERNOON,
    DEFAULT_MAX_DAILY_MIN: DEFAULT_MAX_DAILY_MIN,
    PORTFOLIO_BASE: PORTFOLIO_BASE,
    STORE_KEY: STORE_KEY,
    RP_INBOX_KEY: RP_INBOX_KEY,
    RP_PROFILES_KEY: RP_PROFILES_KEY,
    RP_STORE_KEY: RP_STORE_KEY,
    SOURCE_APP: SOURCE_APP,
    CATEGORY_LABEL: CATEGORY_LABEL,
    pad2: pad2,
    dayKey: dayKey,
    parseHM: parseHM,
    fmtHM: fmtHM,
    fmtKoreanTime: fmtKoreanTime,
    fmtKoreanRange: fmtKoreanRange,
    secOfDay: secOfDay,
    parsePreviewTime: parsePreviewTime,
    fmtClock: fmtClock,
    fmtKoreanLeft: fmtKoreanLeft,
    fmtDuration: fmtDuration,
    fmtMinutesText: fmtMinutesText,
    fmtExact: fmtExact,
    fmtMMSS: fmtMMSS,
    levelOf: levelOf,
    levelTag: levelTag,
    defaultWindows: defaultWindows,
    defaultSettings: defaultSettings,
    defaultState: defaultState,
    normWindow: normWindow,
    normWindows: normWindows,
    normUnlock: normUnlock,
    normalizeState: normalizeState,
    windowSpan: windowSpan,
    findActiveWindow: findActiveWindow,
    nextOpenWindow: nextOpenWindow,
    unlockInfo: unlockInfo,
    checkAccess: checkAccess,
    capInfo: capInfo,
    goalInfo: goalInfo,
    ytHostUrl: ytHostUrl,
    youtubeWatchUrl: youtubeWatchUrl,
    parseYouTubeId: parseYouTubeId,
    buildPortfolioRecord: buildPortfolioRecord,
    composeEntryMemo: composeEntryMemo,
    b64urlEncode: b64urlEncode,
    buildImportUrl: buildImportUrl,
    syncPortfolio: syncPortfolio,
    findPortfolioEntry: findPortfolioEntry,
    portfolioStatus: portfolioStatus,
    relTime: relTime,
    latestRatings: latestRatings,
    shortText: shortText
  };
  global.ELCore = api;
})(typeof window !== 'undefined' ? window : this);
