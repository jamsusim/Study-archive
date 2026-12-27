/* 영어 흘려듣기 TV — 핵심 계산 (시간대·남은 시간·YouTube 주소 해석·포트폴리오 기록 모양)
   화면 그리기와 따로 두어 시험하기 쉽게 만든 순수 함수 모음입니다.
   아이 이름·개인 기록은 들어 있지 않습니다. */
(function (global) {
  'use strict';

  var DEFAULT_PIN = '4788';
  var STORE_KEY = 'englishListen.v1';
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

  /* ── 시간표(재생 가능 시간대) ───────────────────────────── */

  function defaultWindows() {
    return [
      { id: 'morning', label: '오전', icon: '☀️', start: '06:00', end: '07:30', goalMin: 20, enabled: true },
      { id: 'afternoon', label: '오후', icon: '🌤️', start: '11:00', end: '17:00', goalMin: 30, enabled: true }
    ];
  }

  function defaultSettings() {
    return { pin: DEFAULT_PIN, autoNext: true, repeat: false, windows: defaultWindows(), unlock: null };
  }

  function defaultState() {
    return {
      version: 1,
      settings: defaultSettings(),
      days: {},
      watched: {},
      favorites: {},
      customVideos: [],
      hidden: {},
      lastVideoId: null,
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
    var s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    var pin = String(s.pin == null ? '' : s.pin);
    st.settings.pin = /^\d{4}$/.test(pin) ? pin : DEFAULT_PIN;
    st.settings.autoNext = s.autoNext !== false;
    st.settings.repeat = s.repeat === true;
    st.settings.windows = normWindows(s.windows);
    st.settings.unlock = normUnlock(s.unlock);
    st.days = raw.days && typeof raw.days === 'object' && !Array.isArray(raw.days) ? raw.days : {};
    Object.keys(st.days).forEach(function (k) {
      var d = st.days[k];
      if (!d || typeof d !== 'object') { delete st.days[k]; return; }
      d.seconds = Math.max(0, Number(d.seconds) || 0);
      d.videos = d.videos && typeof d.videos === 'object' ? d.videos : {};
      d.ratings = d.ratings && typeof d.ratings === 'object' ? d.ratings : {};
      Object.keys(d.videos).forEach(function (id) {
        var v = d.videos[id];
        if (!v || typeof v !== 'object') { delete d.videos[id]; return; }
        v.seconds = Math.max(0, Number(v.seconds) || 0);
        v.completed = !!v.completed;
        v.title = String(v.title || '');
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
     kind: 'window' (시간대 안) | 'unlock' (엄마가 임시로 열어 줌) | 'locked' */
  function checkAccess(settings, now, nowMs) {
    settings = settings || defaultSettings();
    now = now || new Date();
    if (nowMs == null) nowMs = now.getTime();
    var nowSec = secOfDay(now);
    var act = findActiveWindow(nowSec, settings.windows);
    var nx = nextOpenWindow(nowSec, settings.windows);
    var un = unlockInfo(settings.unlock, now, nowMs);
    var allowed = !!act || un.active;
    var kind = act ? 'window' : (un.active ? 'unlock' : 'locked');
    var remainSec = act ? act.remainSec : (un.active ? un.remainSec : 0);
    var next = nx ? { id: nx.win.id, label: nx.win.label, icon: nx.win.icon, start: nx.win.start, end: nx.win.end, inSec: nx.inSec } : null;
    var cur = act ? { id: act.win.id, label: act.win.label, icon: act.win.icon, start: act.win.start, end: act.win.end, goalMin: act.win.goalMin, remainSec: act.remainSec } : null;
    return { allowed: allowed, kind: kind, nowSec: nowSec, window: cur, next: next, unlock: un, remainSec: remainSec };
  }

  // 오늘의 목표 — 켜 둔 시간대 목표의 합(오전 20 + 오후 30 = 50분)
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
    if (!r || !r.stars) return null;
    return r;
  }

  /* reading-portfolio 외부 기록 모양:
     { id, date, category, title, minutes, score, memo, sourceApp, createdAt }
     - id = 'englisten-YYYY-MM-DD' (하루 한 줄 — 같은 날은 늘 같은 id라 고치면 그 자리에서 바뀐다)
     - category '흘려듣기' → reading-portfolio 의 '흘듣' 학습 항목
     - score = 오늘 본 영상 별점 평균(없으면 '')
     - memo = 영상별 한 줄 (제목 · ⭐별점 · 반응/메모 · 시간) */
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
    var lines = ids.map(function (id) {
      var v = vids[id];
      var r = ratingOf(day, id);
      var nm = shortText(v.title || (titleLookup ? titleLookup(id) : '') || id, 44);
      var bits = [];
      if (r) {
        bits.push('⭐' + r.stars);
        if (r.reaction) bits.push(shortText(r.reaction, 14));
        if (r.note) bits.push(shortText(r.note, 18));
        starList.push(Number(r.stars));
      }
      var mins = Math.max(1, Math.round((Number(v.seconds) || 0) / 60));
      return '• ' + nm + (bits.length ? ' (' + bits.join(' · ') + ')' : '') + ' — ' + mins + '분';
    });
    var head = '오늘 본 영상 ' + ids.length + '편 · 총 ' + fmtMinutesText(totalSec) + ' 재생';
    var memo = head + '\n' + lines.join('\n');
    if (memo.length > 490) memo = memo.slice(0, 488).trim() + '…';

    var avg = '';
    if (starList.length) {
      var sum = starList.reduce(function (a, b) { return a + b; }, 0);
      avg = Math.round(sum / starList.length * 10) / 10;
    }
    var firstTitle = shortText(vids[ids[0]].title || (titleLookup ? titleLookup(ids[0]) : '') || '영어 흘려듣기', 58);
    var title = firstTitle + (ids.length > 1 ? ' 외 ' + (ids.length - 1) + '편' : '');

    return {
      id: 'englisten-' + date,
      date: date,
      category: CATEGORY_LABEL,
      title: shortText(title, 80),
      minutes: Math.min(1440, Math.max(0, Math.round(totalSec / 60))),
      score: avg,
      memo: memo,
      sourceApp: SOURCE_APP,
      createdAt: new Date().toISOString()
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
        e.title = rec.title;
        if (rec.score === '' || rec.score == null) { try { delete e.score; } catch (err) { e.score = ''; } }
        else e.score = rec.score;
        e.sourceApp = rec.sourceApp;
        e.extId = rec.id;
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

  /* 오늘 기록을 포트폴리오로 보낸다.
     - 이미 같은 id 줄이 있으면 그 줄을 고친다(중복 없음) → mode 'updated'
     - 없으면 공식 인박스(readingPortfolio.externalInbox.v1)에 넣는다 → mode 'queued'
       (포트폴리오를 열면(또는 열려 있으면 바로) 학습노트 '흘듣' 줄로 들어간다) */
  function syncPortfolio(storage, rec) {
    if (!rec) return { ok: false, reason: 'empty' };
    if (!storage) return { ok: false, reason: 'unavailable' };
    var res = updateExistingInPortfolio(storage, rec);
    if (res.updated) {
      var inbox = readInbox(storage).filter(function (x) { return !(x && x.id === rec.id); });
      try { writeInbox(storage, inbox); } catch (e) { /* 무시 */ }
      return { ok: true, mode: 'updated', profile: res.profile || '' };
    }
    var list = readInbox(storage);
    var replaced = false;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === rec.id) { list[i] = rec; replaced = true; break; }
    }
    if (!replaced) list.push(rec);
    try {
      storage.setItem(RP_INBOX_KEY, JSON.stringify(list));
      return { ok: true, mode: 'queued', replaced: replaced };
    } catch (e) { return { ok: false, reason: 'quota' }; }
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
        text: '✅ 포트폴리오에 자동 기록됨' + (sync && sync.at ? ' · ' + relTime(sync.at, nowMs) : '')
      };
    }
    if (queued) return { code: 'queued', text: '📨 포트폴리오로 보냄 · 포트폴리오를 열면 반영돼요' };
    if (sync && sync.at && sync.date === rec.date) return { code: 'sent', text: '📨 포트폴리오로 보냄 · ' + relTime(sync.at, nowMs) };
    return { code: 'none', text: '아직 포트폴리오로 보내지 않았어요' };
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
        if (x && x.stars) out[id] = { stars: x.stars, reaction: x.reaction || '', note: x.note || '', date: date };
      });
    });
    return out;
  }

  var api = {
    DEFAULT_PIN: DEFAULT_PIN,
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
    goalInfo: goalInfo,
    parseYouTubeId: parseYouTubeId,
    buildPortfolioRecord: buildPortfolioRecord,
    composeEntryMemo: composeEntryMemo,
    syncPortfolio: syncPortfolio,
    findPortfolioEntry: findPortfolioEntry,
    portfolioStatus: portfolioStatus,
    relTime: relTime,
    latestRatings: latestRatings,
    shortText: shortText
  };
  global.ELCore = api;
})(typeof window !== 'undefined' ? window : this);
