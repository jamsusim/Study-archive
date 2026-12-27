/* 영어 흘려듣기 TV — 화면과 조작
   - 한 개의 YouTube 플레이어(iframe)로만 재생: 홈 피드·추천·댓글 없음
   - 시간대(오전 06:00~07:30 · 오전 11:00~오후 5:00)에만 재생, 남은 시간·목표 표시
   - 본 영상·시간·평점을 독서·학습 포트폴리오(reading-portfolio)로 자동 기록 */
(function () {
  'use strict';

  var C = window.ELCore;
  var DATA = window.EL_DATA || { categories: [], videos: [] };
  var YT_HOST = 'https://www.youtube-nocookie.com';
  var PORTFOLIO_URL = 'https://jamsusim.github.io/reading-portfolio/#study';
  var SESSION_NAMES = { morning: '오전', afternoon: '오후' };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }

  /* ── 상태 ─────────────────────────────────────────────── */

  var state = loadState();
  var ui = {
    pill: 'all', q: '', currentId: null, ratingTarget: null, ratingStars: 0, ratingChip: '',
    previewSec: C.parsePreviewTime(location.search), ytLoading: false, unlockedMom: false,
    pinBuf: '', momRendered: false, everPlayed: false
  };
  var player = null, playerState = -1, access = null, lastAutoSync = 0, lastPersist = 0;
  var bootReal = Date.now();
  var bootNow = (function () {
    var d = new Date();
    if (ui.previewSec != null) {
      d.setHours(Math.floor(ui.previewSec / 3600), Math.floor((ui.previewSec % 3600) / 60), 0, 0);
    }
    return d.getTime();
  })();

  function nowDate() { return new Date(bootNow + (Date.now() - bootReal)); }

  function loadState() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(C.STORE_KEY) || 'null'); } catch (e) { raw = null; }
    return C.normalizeState(raw);
  }
  function flushSave() {
    try { localStorage.setItem(C.STORE_KEY, JSON.stringify(state)); lastPersist = Date.now(); } catch (e) { /* 저장 공간이 없으면 조용히 넘어감 */ }
  }

  function todayKey() { return C.dayKey(nowDate()); }
  function today() { return state.days[todayKey()] || null; }
  function ensureToday() {
    var k = todayKey();
    if (!state.days[k]) state.days[k] = { seconds: 0, videos: {}, ratings: {} };
    var d = state.days[k];
    if (!d.videos) d.videos = {};
    if (!d.ratings) d.ratings = {};
    return d;
  }

  /* ── 영상 목록 합치기 ─────────────────────────────────── */

  function builtinVideos() {
    return (DATA.videos || []).filter(function (v) { return !state.hidden[v.id]; });
  }
  function customVideos() {
    return (state.customVideos || []).filter(function (v) { return !state.hidden[v.id]; }).map(function (v) {
      return {
        id: v.id, cat: v.cat, level: 'CUSTOM', title: v.title, series: v.series || '엄마가 추가함',
        channel: v.channel || '', note: v.note || '', dur: v.dur || 0, custom: true
      };
    });
  }
  function allVideos() { return builtinVideos().concat(customVideos()); }
  function videoById(id) {
    var l = allVideos();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  }
  function titleOf(id) {
    var v = videoById(id);
    if (v) return v.title;
    var ks = Object.keys(state.days || {});
    for (var i = ks.length - 1; i >= 0; i--) {
      var dv = state.days[ks[i]].videos && state.days[ks[i]].videos[id];
      if (dv && dv.title) return dv.title;
    }
    return '';
  }
  function badgeOf(v) {
    if (v.custom || v.level === 'CUSTOM') return { text: '엄마 추가', cls: 'b-mom' };
    if (v.level === 'JD3') return { text: 'JD3 · 아침용', cls: 'b-jd3' };
    if (v.level === 'JD5') return { text: 'JD5 도전', cls: 'b-jd5' };
    if (v.level === 'JD6') return { text: 'JD6 도전', cls: 'b-jd6' };
    return { text: 'JD4 추천', cls: 'b-jd4' };
  }
  function subChannel(v) {
    var a = String(v.series || '').toLowerCase().replace(/\s+/g, '');
    var b = String(v.channel || '').toLowerCase().replace(/\s+/g, '');
    if (!v.channel || a === b) return '';
    return ' · ' + esc(v.channel);
  }
  function catLabel(id) {
    if (id === 'custom') return '내 추가 영상';
    if (id === 'unwatched') return '안 본 영상';
    if (id === 'all') return '전체';
    for (var i = 0; i < DATA.categories.length; i++) if (DATA.categories[i].id === id) return DATA.categories[i].label;
    return id;
  }

  function inPill(v, pill) {
    if (pill === 'all') return true;
    if (pill === 'custom') return !!v.custom;
    if (pill === 'unwatched') return !state.watched[v.id];
    return v.cat === pill;
  }
  function filteredVideos() {
    var q = ui.q.trim().toLowerCase();
    return allVideos().filter(function (v) {
      if (!inPill(v, ui.pill)) return false;
      if (!q) return true;
      var hay = [v.title, v.series, v.channel, v.note, catLabel(v.cat)].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function neighbor(dir) {
    var list = filteredVideos();
    if (!list.length) return null;
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === ui.currentId) { idx = i; break; }
    if (idx < 0) return list[0];
    var n = idx + dir;
    if (n >= list.length) n = 0;
    if (n < 0) n = list.length - 1;
    return list[n];
  }

  /* ── 토스트 ──────────────────────────────────────────── */

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.hidden = false;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); setTimeout(function () { el.hidden = true; }, 250); }, 3200);
  }

  /* ── 시간대·남은 시간 표시 ───────────────────────────── */

  function renderHeroLive() {
    var now = nowDate(), nowMs = Date.now();
    var prevAllowed = access ? access.allowed : null;
    access = C.checkAccess(state.settings, now, nowMs);
    var a = access;

    var banner = $('heroBanner');
    if (a.kind === 'window') {
      banner.className = 'hero-banner ok';
      $('hbIcon').textContent = a.window.icon;
      $('hbLabel').textContent = a.window.label + ' 시간';
      $('hbRange').textContent = C.fmtKoreanRange(a.window.start, a.window.end);
      $('hbRemainK').textContent = '남은 가능 시간';
      $('hbRemain').textContent = C.fmtClock(a.window.remainSec);
    } else if (a.kind === 'unlock') {
      banner.className = 'hero-banner unlock';
      $('hbIcon').textContent = '🔓';
      $('hbLabel').textContent = '엄마가 열어 준 시간';
      $('hbRange').textContent = a.unlock.mode === 'always' ? '항상 열기' : (a.unlock.mode === 'today' ? '오늘 하루 열기' : '지금 잠깐 열기');
      $('hbRemainK').textContent = '남은 시간';
      $('hbRemain').textContent = a.unlock.mode === 'always' ? '∞' : C.fmtClock(a.unlock.remainSec);
    } else {
      banner.className = 'hero-banner locked';
      $('hbIcon').textContent = '💤';
      $('hbLabel').textContent = '쉬는 시간';
      $('hbRange').textContent = a.next
        ? '다음 열림 ' + a.next.icon + ' ' + C.fmtKoreanTime(a.next.start) + ' · ' + C.fmtKoreanLeft(a.next.inSec) + ' 남음'
        : '켜 둔 시간대가 없어요';
      $('hbRemainK').textContent = '남은 가능 시간';
      $('hbRemain').textContent = '⏸';
    }

    var g = C.goalInfo(today(), state.settings);
    if (g.goalSec <= 0) {
      $('goalRemain').textContent = '오늘 목표가 아직 없어요';
      $('goalDetail').textContent = '';
      $('goalBar').style.width = '0%';
    } else if (g.done) {
      $('goalRemain').textContent = g.goalMin + '분 달성! 🎉';
      $('goalDetail').textContent = '지금까지 ' + C.fmtMinutesText(g.doneSec) + ' · 100%';
      $('goalBar').style.width = '100%';
    } else {
      $('goalRemain').textContent = g.goalMin + '분 중 ' + Math.max(1, Math.ceil(g.remainSec / 60)) + '분 남음';
      $('goalDetail').textContent = '지금까지 ' + C.fmtMinutesText(g.doneSec) + ' · ' + g.pct + '%' + (g.parts.length ? ' (' + g.parts.join(' + ') + ')' : '');
      $('goalBar').style.width = g.pct + '%';
    }
    $('goalBarWrap').setAttribute('aria-valuenow', String(g.pct));

    // 잠금 안내 (플레이어 위)
    var locked = !a.allowed;
    var lock = $('lockOverlay');
    lock.hidden = !locked;
    if (locked) {
      if (a.next) {
        $('lockNext').textContent = '다음 열림: ' + a.next.icon + ' ' + C.fmtKoreanTime(a.next.start);
        $('lockCountdown').textContent = C.fmtKoreanLeft(a.next.inSec) + ' 남았어요';
      } else {
        $('lockNext').textContent = '엄마가 시간대를 켜면 열려요';
        $('lockCountdown').textContent = '';
      }
    }

    // 재생 버튼 힌트
    updateResumeBtn(locked);

    if (prevAllowed !== null && prevAllowed !== a.allowed) onAccessChange(prevAllowed, a.allowed);
  }

  function onAccessChange(prev, nowAllowed) {
    if (!nowAllowed) {
      if (player && playerState === 1) { try { player.pauseVideo(); } catch (e) { /* 무시 */ } }
      flushSave(); syncPortfolio(false, 'locked');
      toast('⏰ 재생 가능 시간이 끝났어요. 이제 쉬는 시간이에요 💤');
    } else {
      toast('🔓 이제 볼 수 있어요!');
      if (ui.currentId && !player) cueCurrent();
    }
    renderVideoList();
  }

  /* ── YouTube 플레이어 ─────────────────────────────────── */

  function loadYT(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    window.__elYtCbs = window.__elYtCbs || [];
    window.__elYtCbs.push(cb);
    if (ui.ytLoading) return;
    ui.ytLoading = true;
    window.onYouTubeIframeAPIReady = function () {
      ui.ytLoading = false;
      var list = window.__elYtCbs || [];
      window.__elYtCbs = [];
      list.forEach(function (fn) { try { fn(); } catch (e) { /* 하나가 실패해도 나머지 */ } });
    };
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = function () { ui.ytLoading = false; toast('YouTube를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'); };
    document.head.appendChild(tag);
  }

  function ensurePlayer(videoId, autoplay) {
    if (!videoId) return;
    loadYT(function () {
      if (player) {
        try {
          if (autoplay) player.loadVideoById(videoId); else player.cueVideoById(videoId);
        } catch (e) { /* 플레이어가 아직 준비 안 됨 */ }
        setTimeout(updateResumeBtn, 300);
        return;
      }
      var mount = $('playerMount');
      mount.innerHTML = '';
      player = new YT.Player('playerMount', {
        width: '100%', height: '100%', videoId: videoId, host: YT_HOST,
        playerVars: {
          rel: 0, modestbranding: 1, playsinline: 1, iv_load_policy: 3,
          autoplay: autoplay ? 1 : 0, controls: 1, fs: 1, origin: location.origin
        },
        events: {
          onReady: function () {
            $('playerPlaceholder').hidden = true;
            $('playerWrap').classList.add('has-player');
            setTimeout(updateResumeBtn, 400);
          },
          onStateChange: onPlayerState,
          onError: onPlayerError
        }
      });
    });
  }

  function cueCurrent() {
    if (!ui.currentId) return;
    ui.everPlayed = false;
    ensurePlayer(ui.currentId, false);
  }

  function onPlayerState(ev) {
    var s = ev.data;
    var prev = playerState;
    playerState = s;
    if (s === 1) ui.everPlayed = true;
    if ((s === 2 || s === 0) && prev === 1) {
      flushSave();
      syncPortfolio(false, 'pause');
    }
    if (s === 0) onEnded();
    updateResumeBtn();
  }

  function onPlayerError(ev) {
    var code = ev.data;
    var v = videoById(ui.currentId);
    toast('이 영상은 지금 재생할 수 없어요 😢 (' + code + ') 다음 영상으로 넘어갈게요');
    var n = neighbor(1);
    if (n && n.id !== ui.currentId) playVideo(n.id);
  }

  function updateResumeBtn(locked) {
    var btn = $('resumeBtn');
    if (!btn) return;
    // 처음 재생이 아직 시작되지 않았을 때만 '▶ 재생'를 띄운다 (아이폰 사파리 첫 탭·자동 재생 차단 대비)
    var show = !!(player && ui.currentId && !locked && !ui.everPlayed && playerState !== 1 && playerState !== 3);
    btn.hidden = !show;
  }

  function playVideo(id, opts) {
    opts = opts || {};
    var v = videoById(id);
    if (!v) return;
    var now = nowDate();
    access = C.checkAccess(state.settings, now, Date.now());
    if (!access.allowed && !opts.force) {
      var nx = access.next;
      toast('지금은 쉬는 시간이에요 💤' + (nx ? ' ' + nx.icon + ' ' + C.fmtKoreanTime(nx.start) + '에 다시 만나요!' : ''));
      return;
    }
    ui.currentId = id;
    ui.everPlayed = false;
    state.lastVideoId = id;
    flushSave();
    ensureToday();
    renderNowPlaying();
    renderVideoList();
    ensurePlayer(id, true);
    // 플레이어가 화면 밖이면 부드럽게 올려 준다
    var wrap = $('heroCard');
    var r = wrap.getBoundingClientRect();
    if (r.top < -4 || r.top > window.innerHeight * 0.5) {
      try { wrap.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { wrap.scrollIntoView(); }
    }
    $('playerPlaceholder').hidden = true;
  }

  function onEnded() {
    var id = ui.currentId;
    if (!id) return;
    var v = videoById(id);
    var day = ensureToday();
    var dv = day.videos[id] || (day.videos[id] = { seconds: 0, title: v ? v.title : id, firstAt: Date.now() });
    dv.completed = true;
    dv.lastAt = Date.now();
    dv.title = v ? v.title : (dv.title || id);
    state.watched[id] = { date: todayKey(), at: Date.now() };
    flushSave();
    syncPortfolio(false, 'ended');
    openRatePanel(id);
    renderToday();
    renderVideoList();
    if (state.settings.repeat) {
      try { player.seekTo(0); player.playVideo(); } catch (e) { /* 무시 */ }
      return;
    }
    if (state.settings.autoNext) {
      var n = neighbor(1);
      if (n) playVideo(n.id);
    }
  }

  /* ── 지금 재생 중 표시 ────────────────────────────────── */

  function renderNowPlaying() {
    var v = ui.currentId ? videoById(ui.currentId) : null;
    $('nowTitle').textContent = v ? v.title : (ui.currentId ? titleOf(ui.currentId) : '아직 고른 영상이 없어요');
    $('nowDot').classList.toggle('is-live', playerState === 1);
    $('repeatBtn').setAttribute('aria-pressed', state.settings.repeat ? 'true' : 'false');
    $('repeatBtn').classList.toggle('is-on', state.settings.repeat);
    $('autoNextChk').checked = state.settings.autoNext;
  }

  /* ── 평점 ─────────────────────────────────────────────── */

  function openRatePanel(id) {
    var v = videoById(id);
    var day = today();
    var r = day && day.ratings ? day.ratings[id] : null;
    ui.ratingTarget = id;
    $('rateTitle').textContent = v ? v.title : (titleOf(id) || '이 영상');
    ui.ratingStars = r && r.stars ? r.stars : 0;
    ui.ratingChip = r && r.reaction ? r.reaction : '';
    $('rateNote').value = r && r.note ? r.note : '';
    paintRateStars();
    paintRateChips();
    $('ratePanel').hidden = false;
  }
  function paintRateStars() {
    var btns = $('rateStars').querySelectorAll('.rate-star');
    for (var i = 0; i < btns.length; i++) {
      var n = Number(btns[i].getAttribute('data-star'));
      btns[i].classList.toggle('is-on', n <= ui.ratingStars);
      btns[i].setAttribute('aria-checked', n === ui.ratingStars ? 'true' : 'false');
    }
  }
  function paintRateChips() {
    var btns = $('rateChips').querySelectorAll('.chip');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('is-on', btns[i].getAttribute('data-chip') === ui.ratingChip);
      btns[i].setAttribute('aria-pressed', btns[i].getAttribute('data-chip') === ui.ratingChip ? 'true' : 'false');
    }
  }
  function saveRating() {
    var id = ui.ratingTarget;
    if (!id) return;
    if (!ui.ratingStars) { toast('별점을 먼저 눌러 주세요 ⭐'); return; }
    var day = ensureToday();
    day.ratings[id] = {
      stars: ui.ratingStars, reaction: ui.ratingChip || '',
      note: String($('rateNote').value || '').trim().slice(0, 80), updatedAt: new Date().toISOString()
    };
    flushSave();
    $('ratePanel').hidden = true;
    toast('⭐ ' + ui.ratingStars + '점 저장! 오늘 기록에 담았어요');
    renderToday();
    renderVideoList();
    if (ui.unlockedMom) renderMomScores();
    syncPortfolio(false, 'rating');
  }

  /* ── 오늘 본 영상 · 차트 ──────────────────────────────── */

  function todayIds() {
    var day = today();
    if (!day || !day.videos) return [];
    var ids = Object.keys(day.videos).filter(function (id) {
      var v = day.videos[id];
      return v && ((Number(v.seconds) || 0) >= 1 || v.completed);
    });
    ids.sort(function (a, b) { return (Number(day.videos[a].firstAt) || 0) - (Number(day.videos[b].firstAt) || 0); });
    return ids;
  }

  function renderToday() {
    var day = today();
    var ids = todayIds();
    if (!ids.length) {
      $('todaySummary').textContent = '아직 오늘 본 영상이 없어요. 위에서 영상을 골라 시작해 보세요!';
      $('todayList').innerHTML = '';
      renderSyncStatus();
      return;
    }
    var total = 0, starSum = 0, starN = 0;
    ids.forEach(function (id) {
      total += Number(day.videos[id].seconds) || 0;
      var r = day.ratings[id];
      if (r && r.stars) { starSum += r.stars; starN++; }
    });
    var avg = starN ? (starSum / starN).toFixed(1) : '';
    $('todaySummary').textContent = '오늘 본 영상 ' + ids.length + '편 · 총 ' + C.fmtMinutesText(total) +
      (avg ? ' · 평균 ⭐' + avg : ' · 아직 평점 없음');
    $('todayList').innerHTML = ids.map(function (id) {
      var dv = day.videos[id];
      var r = day.ratings[id];
      var title = dv.title || titleOf(id) || id;
      var stars = r && r.stars ? new Array(r.stars + 1).join('⭐') + ' ' + r.stars : '';
      var extra = [];
      if (r && r.reaction) extra.push(r.reaction);
      if (r && r.note) extra.push(r.note);
      return '<li class="today-item" data-tid="' + id + '">' +
        '<div class="ti-main"><strong>' + esc(title) + '</strong>' +
        '<span class="ti-meta">' + C.fmtMinutesText(dv.seconds) + (dv.completed ? ' · 끝까지 봄' : '') + (extra.length ? ' · ' + esc(extra.join(' · ')) : '') + '</span></div>' +
        '<div class="ti-right">' + (stars ? '<span class="ti-stars" aria-label="별점 ' + r.stars + '점">' + stars + '</span>' : '') +
        '<button type="button" class="btn tiny" data-rate="' + id + '">' + (r && r.stars ? '⭐ 바꾸기' : '⭐ 평점 남기기') + '</button></div></li>';
    }).join('');
    renderSyncStatus();
  }

  function renderChart() {
    var now = nowDate();
    var cells = [];
    var maxSec = 30 * 60;
    for (var i = 6; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      var k = C.dayKey(d);
      var sec = (state.days[k] && state.days[k].seconds) || 0;
      cells.push({ k: k, d: d, sec: sec });
      if (sec > maxSec) maxSec = sec;
    }
    var goalSec = C.goalInfo(null, state.settings).goalSec;
    if (goalSec > maxSec) maxSec = goalSec;
    var week = 0;
    $('chart').innerHTML = cells.map(function (c, idx) {
      week += c.sec;
      var h = c.sec > 0 ? Math.max(8, Math.round(c.sec / maxSec * 100)) : 0;
      var wd = '일월화수목금토'.charAt(c.d.getDay());
      var val = c.sec >= 60 ? Math.round(c.sec / 60) + '분' : (c.sec > 0 ? Math.round(c.sec) + '초' : '');
      return '<div class="ch-col' + (idx === 6 ? ' is-today' : '') + '" title="' + c.k + ' · ' + C.fmtMinutesText(c.sec) + '">' +
        '<span class="ch-val">' + val + '</span>' +
        '<div class="ch-barwrap"><i class="ch-bar" style="height:' + h + '%"></i></div>' +
        '<span class="ch-day">' + wd + '</span></div>';
    }).join('');
    $('chartTotal').textContent = '7일 합계 ' + C.fmtMinutesText(week);
  }

  /* ── 포트폴리오 연동 상태 ─────────────────────────────── */

  function currentRecord() {
    var date = todayKey();
    return C.buildPortfolioRecord(date, state.days[date], titleOf);
  }

  function syncPortfolio(manual, reason) {
    var date = todayKey();
    var rec = C.buildPortfolioRecord(date, state.days[date], titleOf);
    if (!rec) {
      if (manual) toast('오늘 기록할 흘려듣기가 아직 없어요');
      renderSyncStatus();
      return null;
    }
    var res;
    try { res = C.syncPortfolio(localStorage, rec); } catch (e) { res = { ok: false, reason: 'error' }; }
    if (res && res.ok) {
      state.sync = { at: Date.now(), date: date, mode: res.mode };
      lastAutoSync = Date.now();
      flushSave();
    }
    renderSyncStatus();
    if (manual) {
      if (res && res.ok) toast(res.mode === 'updated' ? '✅ 포트폴리오 기록을 새로 고쳤어요' : '📨 포트폴리오로 보냈어요 · 포트폴리오를 열면 반영돼요');
      else toast('포트폴리오에 보내지 못했어요');
    }
    return res;
  }

  function renderSyncStatus() {
    var rec = currentRecord();
    var st = C.portfolioStatus(localStorage, rec, state.sync, Date.now());
    var el = $('syncStatus');
    if (el) { el.textContent = st.text; el.className = 'sync-badge is-' + st.code; el.setAttribute('data-code', st.code); }
    var mel = $('mwSyncStatus');
    if (mel) mel.textContent = st.text;
  }

  /* ── 목록 그리기 ──────────────────────────────────────── */

  function renderPills() {
    var pills = [{ id: 'all', label: '전체' }].concat(
      (DATA.categories || []).map(function (c) { return { id: c.id, label: c.label }; }),
      [{ id: 'custom', label: '내 추가 영상' }, { id: 'unwatched', label: '안 본 영상' }]
    );
    var all = allVideos();
    $('pills').innerHTML = pills.map(function (p) {
      var cnt = all.filter(function (v) { return inPill(v, p.id); }).length;
      var on = ui.pill === p.id;
      return '<button type="button" role="tab" class="pill' + (on ? ' is-on' : '') + '" data-pill="' + p.id + '" aria-selected="' + (on ? 'true' : 'false') + '">' +
        esc(p.label) + ' <small>' + cnt + '</small></button>';
    }).join('');
  }

  function renderVideoList() {
    var list = filteredVideos();
    var latest = C.latestRatings(state);
    $('countText').textContent = list.length + '편';
    $('emptyMsg').hidden = list.length > 0;
    $('videoList').innerHTML = list.map(function (v) {
      var b = badgeOf(v);
      var watched = !!state.watched[v.id];
      var fav = !!state.favorites[v.id];
      var r = latest[v.id];
      var isCur = v.id === ui.currentId;
      var stars = r ? new Array(r.stars + 1).join('⭐') : '';
      return '<article class="vcard' + (isCur ? ' is-current' : '') + (watched ? ' is-watched' : '') + '" data-id="' + v.id + '">' +
        '<button type="button" class="vcard-main" data-play="' + v.id + '" aria-label="' + esc(v.title) + ' 재생">' +
          '<span class="thumb"><img loading="lazy" src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg" alt="" width="320" height="180">' +
            (v.dur ? '<span class="dur">' + C.fmtDuration(v.dur) + '</span>' : '') +
            (isCur ? '<span class="play-tag">▶ 재생 중</span>' : '') + '</span>' +
          '<span class="vmeta">' +
            '<span class="vtop"><span class="badge ' + b.cls + '">' + b.text + '</span>' +
            (stars ? '<span class="vrating" aria-label="별점 ' + r.stars + '점">' + stars + '</span>' : '') + '</span>' +
            '<strong class="vtitle">' + esc(v.title) + '</strong>' +
            '<span class="vsub">' + esc(v.series || '') + subChannel(v) + '</span>' +
            (v.note ? '<span class="vnote">' + esc(v.note) + '</span>' : '') +
          '</span>' +
        '</button>' +
        '<div class="vacts">' +
          '<button type="button" class="vact v-watch" data-watch="' + v.id + '" aria-pressed="' + (watched ? 'true' : 'false') + '">' + (watched ? '✅ 봤어요' : '☐ 안 봄') + '</button>' +
          '<button type="button" class="vact v-fav" data-fav="' + v.id + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '★ 찜함' : '☆ 찜') + '</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function toggleWatched(id) {
    if (state.watched[id]) {
      delete state.watched[id];
    } else {
      state.watched[id] = { date: todayKey(), at: Date.now() };
      var v = videoById(id);
      var day = ensureToday();
      var dv = day.videos[id] || (day.videos[id] = { seconds: 0, title: v ? v.title : id, firstAt: Date.now() });
      dv.completed = true;
      dv.lastAt = Date.now();
      dv.title = v ? v.title : (dv.title || id);
    }
    flushSave();
    renderVideoList();
    renderPills();
    renderToday();
    syncPortfolio(false, 'watched');
  }

  function toggleFav(id) {
    if (state.favorites[id]) delete state.favorites[id]; else state.favorites[id] = true;
    flushSave();
    renderVideoList();
  }

  /* ── 엄마 관리 (PIN · 설정) ───────────────────────────── */

  function openModal(which) {
    $('modalBackdrop').hidden = false;
    $('pinModal').hidden = which !== 'pin';
    $('momModal').hidden = which !== 'mom';
    document.body.classList.add('modal-open');
  }
  function closeModal() {
    $('modalBackdrop').hidden = true;
    $('pinModal').hidden = true;
    $('momModal').hidden = true;
    document.body.classList.remove('modal-open');
    ui.unlockedMom = false;
  }

  function openPin() {
    ui.pinBuf = '';
    paintPinDots();
    $('pinMsg').textContent = '';
    openModal('pin');
  }
  function paintPinDots() {
    var dots = $('pinDots').querySelectorAll('i');
    for (var i = 0; i < dots.length; i++) dots[i].classList.toggle('is-on', i < ui.pinBuf.length);
  }
  function pinKey(digit) {
    if (ui.pinBuf.length >= 4) return;
    ui.pinBuf += digit;
    paintPinDots();
    $('pinMsg').textContent = '';
    if (ui.pinBuf.length === 4) {
      if (ui.pinBuf === state.settings.pin) {
        ui.pinBuf = '';
        ui.unlockedMom = true;
        openMom();
      } else {
        $('pinMsg').textContent = '비밀번호가 맞지 않아요. 다시 눌러 주세요.';
        $('pinDots').classList.remove('shake');
        void $('pinDots').offsetWidth;
        $('pinDots').classList.add('shake');
        ui.pinBuf = '';
        paintPinDots();
      }
    }
  }
  function pinDel() { ui.pinBuf = ui.pinBuf.slice(0, -1); paintPinDots(); }
  function pinClear() { ui.pinBuf = ''; paintPinDots(); $('pinMsg').textContent = ''; }

  function openMom() {
    openModal('mom');
    renderMom();
  }

  function renderMom() {
    var s = state.settings;
    var wm = s.windows[0], wa = s.windows[1];
    $('mwMorningOn').checked = wm.enabled !== false;
    $('mwMorningStart').value = wm.start; $('mwMorningEnd').value = wm.end;
    $('mwAfternoonOn').checked = wa.enabled !== false;
    $('mwAfternoonStart').value = wa.start; $('mwAfternoonEnd').value = wa.end;
    $('mgMorning').value = wm.goalMin; $('mgAfternoon').value = wa.goalMin;
    paintGoalTotal();
    paintWindowPreview();
    renderUnlockStatus();
    renderMomList();
    renderMomScores();
    renderSyncStatus();
    renderPills();
  }

  function paintGoalTotal() {
    var a = Math.max(0, Math.round(Number($('mgMorning').value) || 0));
    var b = Math.max(0, Math.round(Number($('mgAfternoon').value) || 0));
    $('mgTotal').textContent = '오늘 합계: ' + (a + b) + '분 (오전 ' + a + '분 + 오후 ' + b + '분)';
  }

  // 시간표가 실제로 몇 시에 열고 닫는지 — '오전 11:00 ~ 오후 5:00' 처럼 오전·오후를 바르게 붙여 보여 준다.
  function paintWindowPreview() {
    var el = $('mwWindowPreview');
    if (!el) return;
    var s = state.settings.windows;
    var parts = [s[0], s[1]].map(function (w) {
      return (w.enabled === false ? '⏸ ' : w.icon + ' ') + C.fmtKoreanRange(w.start, w.end) + (w.enabled === false ? ' (꺼짐)' : '');
    });
    el.textContent = '지금 시간표: ' + parts.join(' · ');
  }

  function renderUnlockStatus() {
    var a = C.checkAccess(state.settings, nowDate(), Date.now());
    var txt;
    if (a.kind === 'window') txt = '지금은 ' + a.window.label + ' 시간(' + C.fmtKoreanRange(a.window.start, a.window.end) + ')이라 그대로 볼 수 있어요 · 남은 시간 ' + C.fmtClock(a.window.remainSec);
    else if (a.kind === 'unlock') txt = '🔓 엄마가 열어 줬어요 · ' + (a.unlock.mode === 'always' ? '항상 열기' : '남은 시간 ' + C.fmtClock(a.unlock.remainSec));
    else txt = '💤 지금은 쉬는 시간이에요' + (a.next ? ' · 다음 열림 ' + a.next.icon + ' ' + C.fmtKoreanTime(a.next.start) + ' (' + C.fmtKoreanLeft(a.next.inSec) + ' 뒤)' : '');
    $('unlockStatus').textContent = txt;
    $('unlockAlways').textContent = (state.settings.unlock && state.settings.unlock.mode === 'always') ? '항상 열기 끄기' : '항상 열기';
  }

  function setUnlock(u) {
    state.settings.unlock = u;
    flushSave();
    renderUnlockStatus();
    renderHeroLive();
    renderVideoList();
  }

  function renderMomList() {
    var items = (DATA.videos || []).map(function (v) { return { v: v, custom: false }; })
      .concat((state.customVideos || []).map(function (v) { return { v: { id: v.id, title: v.title, level: 'CUSTOM', custom: true }, custom: true }; }));
    $('mwList').innerHTML = items.map(function (it) {
      var v = it.v;
      var hidden = !!state.hidden[v.id];
      var b = badgeOf(v);
      return '<div class="mwl-row' + (hidden ? ' is-hidden' : '') + '" data-mwl="' + v.id + '">' +
        (hidden ? '<span class="mwl-hide-tag">숨김</span>' : '') +
        '<span class="mwl-title">' + esc(v.title) + '</span>' +
        '<span class="badge ' + b.cls + '">' + b.text + '</span>' +
        '<button type="button" class="btn tiny" data-hide="' + v.id + '">' + (hidden ? '되살리기' : '숨기기') + '</button>' +
        (it.custom ? '<button type="button" class="btn tiny danger" data-delcustom="' + v.id + '">삭제</button>' : '') +
        '</div>';
    }).join('');
  }

  function renderMomScores() {
    var latest = C.latestRatings(state);
    var ids = Object.keys(latest);
    if (!ids.length) { $('mwScores').innerHTML = '<p class="mom-hint">아직 평점을 남긴 영상이 없어요.</p>'; return; }
    var sum = 0;
    ids.forEach(function (id) { sum += latest[id].stars; });
    var avg = (sum / ids.length).toFixed(1);
    ids.sort(function (a, b) { return latest[b].stars - latest[a].stars || String(latest[b].date).localeCompare(String(latest[a].date)); });
    $('mwScores').innerHTML = '<p class="mom-status">평점 남긴 영상 ' + ids.length + '편 · 평균 ⭐' + avg + '</p>' +
      ids.map(function (id) {
        var r = latest[id];
        return '<div class="mws-row"><span class="mws-stars">' + new Array(r.stars + 1).join('⭐') + '</span>' +
          '<span class="mws-title">' + esc(titleOf(id) || id) + '</span>' +
          '<span class="mws-meta">' + esc(r.date) + (r.reaction ? ' · ' + esc(r.reaction) : '') + (r.note ? ' · ' + esc(r.note) : '') + '</span></div>';
      }).join('');
  }

  /* 제목 불러오기 — noembed → YouTube oEmbed 순서, 둘 다 안 되면 직접 적기 */
  function fetchJson(url) {
    return fetch(url, { mode: 'cors' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); });
  }
  function fetchTitle(id) {
    return fetchJson('https://noembed.com/embed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
      .then(function (j) { return j && j.title && !j.error ? { title: j.title, author: j.author_name || '' } : null; })
      .catch(function () { return null; })
      .then(function (r) {
        if (r) return r;
        return fetchJson('https://www.youtube.com/oembed?url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id) + '&format=json')
          .then(function (j) { return j && j.title ? { title: j.title, author: j.author_name || '' } : null; })
          .catch(function () { return null; });
      });
  }

  function addCustomVideo() {
    var id = C.parseYouTubeId($('addUrl').value);
    if (!id) { $('addMsg').textContent = 'YouTube 주소나 11자리 영상 ID를 넣어 주세요.'; return; }
    var title = $('addTitle').value.trim();
    if (!title) { $('addMsg').textContent = '제목을 넣어 주세요 (또는 "제목 불러오기").'; return; }
    if (videoById(id)) { $('addMsg').textContent = '이미 목록에 있는 영상이에요.'; return; }
    if ((state.customVideos || []).some(function (v) { return v.id === id; })) { $('addMsg').textContent = '이미 추가한 영상이에요.'; return; }
    state.customVideos.push({
      id: id, cat: $('addCat').value, level: 'CUSTOM', title: title.slice(0, 120), series: '엄마가 추가함',
      channel: '', note: $('addNote').value.trim().slice(0, 120), dur: 0, addedAt: new Date().toISOString()
    });
    if (state.hidden[id]) delete state.hidden[id];
    flushSave();
    $('addMsg').textContent = '✅ 목록에 추가했어요!';
    $('addUrl').value = ''; $('addTitle').value = ''; $('addNote').value = ''; $('addFetchMsg').textContent = '';
    renderMomList(); renderPills(); renderVideoList();
  }

  function exportBackup() {
    try {
      var blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'english-listen-backup-' + C.dayKey(new Date()) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 3000);
      $('backupMsg').textContent = '백업 파일을 내려받았어요. 다른 기기에서 "JSON 가져오기"로 불러오세요.';
    } catch (e) { $('backupMsg').textContent = '백업 파일을 만들지 못했어요.'; }
  }

  function mergeStates(cur, inc) {
    var out = cur; // 이 기기 설정(PIN·시간표)은 그대로 둔다
    Object.keys(inc.days || {}).forEach(function (k) {
      if (!out.days[k]) { out.days[k] = inc.days[k]; return; }
      var a = out.days[k], b = inc.days[k];
      a.seconds = Math.max(Number(a.seconds) || 0, Number(b.seconds) || 0);
      Object.keys(b.videos || {}).forEach(function (id) {
        var x = a.videos[id], y = b.videos[id];
        if (!x) { a.videos[id] = y; return; }
        x.seconds = Math.max(Number(x.seconds) || 0, Number(y.seconds) || 0);
        x.completed = !!(x.completed || y.completed);
        x.title = x.title || y.title;
      });
      Object.keys(b.ratings || {}).forEach(function (id) {
        var x = a.ratings[id], y = b.ratings[id];
        if (!x || String(y.updatedAt || '') > String(x.updatedAt || '')) a.ratings[id] = y;
      });
    });
    ['watched', 'favorites', 'hidden'].forEach(function (k) {
      Object.keys(inc[k] || {}).forEach(function (id) { if (!out[k][id]) out[k][id] = inc[k][id]; });
    });
    (inc.customVideos || []).forEach(function (v) {
      if (!out.customVideos.some(function (x) { return x.id === v.id; })) out.customVideos.push(v);
    });
    if (!out.lastVideoId && inc.lastVideoId) out.lastVideoId = inc.lastVideoId;
    return out;
  }

  function importBackup(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var raw = JSON.parse(String(reader.result));
        var inc = C.normalizeState(raw);
        state = mergeStates(state, inc);
        flushSave();
        renderMom(); renderPills(); renderVideoList(); renderToday(); renderChart(); renderHeroLive(); renderNowPlaying();
        $('backupMsg').textContent = '✅ 불러왔어요 — 기록 ' + Object.keys(inc.days).length + '일 · 추가 영상 ' + inc.customVideos.length + '개';
      } catch (e) { $('backupMsg').textContent = '백업 파일을 읽지 못했어요. 이 앱에서 내보낸 JSON인지 확인해 주세요.'; }
    };
    reader.readAsText(file);
  }

  /* ── 이벤트 연결 ──────────────────────────────────────── */

  function bind() {
    $('momBtn').addEventListener('click', function () { openPin(); });
    $('modalBackdrop').addEventListener('click', function (e) { if (e.target === $('modalBackdrop')) closeModal(); });
    document.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[data-act="modal-close"]') : null;
      if (t) closeModal();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

    // PIN 넘패드
    $('numpad').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.digit) pinKey(b.dataset.digit);
      else if (b.dataset.act === 'pin-del') pinDel();
      else if (b.dataset.act === 'pin-clear') pinClear();
    });

    // 히어로 조작
    $('prevBtn').addEventListener('click', function () { var n = neighbor(-1); if (n) playVideo(n.id); });
    $('nextBtn').addEventListener('click', function () { var n = neighbor(1); if (n) playVideo(n.id); });
    $('repeatBtn').addEventListener('click', function () {
      state.settings.repeat = !state.settings.repeat; flushSave(); renderNowPlaying();
      toast(state.settings.repeat ? '🔁 이 영상을 반복 재생해요' : '🔁 반복 재생을 껐어요');
    });
    $('doneBtn').addEventListener('click', function () {
      if (!ui.currentId) { toast('먼저 볼 영상을 골라 주세요'); return; }
      var id = ui.currentId, v = videoById(id);
      var day = ensureToday();
      var dv = day.videos[id] || (day.videos[id] = { seconds: 0, title: v ? v.title : id, firstAt: Date.now() });
      dv.completed = true; dv.lastAt = Date.now(); dv.title = v ? v.title : dv.title;
      state.watched[id] = { date: todayKey(), at: Date.now() };
      flushSave();
      openRatePanel(id);
      renderToday(); renderVideoList(); renderPills();
      syncPortfolio(false, 'done');
      toast('✅ 오늘 본 영상으로 적었어요. 어땠는지 별점도 남겨요!');
    });
    $('autoNextChk').addEventListener('change', function () {
      state.settings.autoNext = !!$('autoNextChk').checked;
      flushSave();
    });
    $('syncNowBtn').addEventListener('click', function () { syncPortfolio(true, 'manual'); });
    $('resumeBtn').addEventListener('click', function () { try { player.playVideo(); } catch (e) { /* 무시 */ } });
    $('rateClose').addEventListener('click', function () { $('ratePanel').hidden = true; });
    $('rateStars').addEventListener('click', function (e) {
      var b = e.target.closest('.rate-star'); if (!b) return;
      ui.ratingStars = Number(b.getAttribute('data-star')); paintRateStars();
    });
    $('rateChips').addEventListener('click', function (e) {
      var b = e.target.closest('.chip'); if (!b) return;
      var c = b.getAttribute('data-chip');
      ui.ratingChip = ui.ratingChip === c ? '' : c; paintRateChips();
    });
    $('rateSave').addEventListener('click', function () { saveRating(); });

    // 오늘 목록의 평점 버튼
    $('todayList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-rate]'); if (!b) return;
      openRatePanel(b.getAttribute('data-rate'));
      $('ratePanel').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // 목록
    $('pills').addEventListener('click', function (e) {
      var b = e.target.closest('[data-pill]'); if (!b) return;
      ui.pill = b.getAttribute('data-pill');
      renderPills(); renderVideoList();
    });
    $('searchInput').addEventListener('input', function () { ui.q = $('searchInput').value; renderVideoList(); });
    $('videoList').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.play) { playVideo(b.dataset.play); return; }
      if (b.dataset.watch) { toggleWatched(b.dataset.watch); return; }
      if (b.dataset.fav) { toggleFav(b.dataset.fav); return; }
    });

    // 엄마 관리 — 임시 열기
    $('unlock30').addEventListener('click', function () { setUnlock({ mode: 'until', until: Date.now() + 30 * 60000, setAt: Date.now() }); });
    $('unlock60').addEventListener('click', function () { setUnlock({ mode: 'until', until: Date.now() + 60 * 60000, setAt: Date.now() }); });
    $('unlockToday').addEventListener('click', function () { setUnlock({ mode: 'today', date: todayKey(), setAt: Date.now() }); });
    $('unlockAlways').addEventListener('click', function () {
      var on = state.settings.unlock && state.settings.unlock.mode === 'always';
      setUnlock(on ? null : { mode: 'always', setAt: Date.now() });
    });
    $('relockBtn').addEventListener('click', function () { setUnlock(null); });

    // 시간표 저장
    $('mwSaveWindows').addEventListener('click', function () {
      var v1 = C.parseHM($('mwMorningStart').value), v2 = C.parseHM($('mwMorningEnd').value);
      var v3 = C.parseHM($('mwAfternoonStart').value), v4 = C.parseHM($('mwAfternoonEnd').value);
      if (v1 == null || v2 == null || v3 == null || v4 == null) { $('mwWindowMsg').textContent = '시각은 06:00 처럼 적어 주세요.'; return; }
      if (v1 === v2 || v3 === v4) { $('mwWindowMsg').textContent = '시작과 끝 시각이 같으면 시간대가 꺼져요. 다르게 적어 주세요.'; return; }
      var s = state.settings;
      s.windows[0].start = C.fmtHM(v1); s.windows[0].end = C.fmtHM(v2); s.windows[0].enabled = !!$('mwMorningOn').checked;
      s.windows[1].start = C.fmtHM(v3); s.windows[1].end = C.fmtHM(v4); s.windows[1].enabled = !!$('mwAfternoonOn').checked;
      flushSave();
      paintWindowPreview();
      $('mwWindowMsg').textContent = '✅ 시간표를 저장했어요 (' +
        C.fmtKoreanRange(s.windows[0].start, s.windows[0].end) + (s.windows[0].enabled ? '' : ' 꺼짐') + ' · ' +
        C.fmtKoreanRange(s.windows[1].start, s.windows[1].end) + (s.windows[1].enabled ? '' : ' 꺼짐') + ')';
      renderUnlockStatus(); renderHeroLive(); renderChart();
    });
    ['mwMorningStart', 'mwMorningEnd', 'mwAfternoonStart', 'mwAfternoonEnd'].forEach(function (id) {
      $(id).addEventListener('input', function () {
        var a1 = C.parseHM($('mwMorningStart').value), a2 = C.parseHM($('mwMorningEnd').value);
        var b1 = C.parseHM($('mwAfternoonStart').value), b2 = C.parseHM($('mwAfternoonEnd').value);
        var el = $('mwWindowPreview');
        if (!el) return;
        var bits = [];
        if (a1 != null && a2 != null) bits.push('☀️ ' + C.fmtKoreanRange(C.fmtHM(a1), C.fmtHM(a2)));
        if (b1 != null && b2 != null) bits.push('🌤️ ' + C.fmtKoreanRange(C.fmtHM(b1), C.fmtHM(b2)));
        el.textContent = bits.length ? '적은 시간표: ' + bits.join(' · ') + ' (저장을 눌러야 반영돼요)' : '지금 시간표: ' + C.fmtKoreanRange(state.settings.windows[0].start, state.settings.windows[0].end) + ' · ' + C.fmtKoreanRange(state.settings.windows[1].start, state.settings.windows[1].end);
      });
    });

    // 목표 저장
    $('mgMorning').addEventListener('input', paintGoalTotal);
    $('mgAfternoon').addEventListener('input', paintGoalTotal);
    $('momModal').addEventListener('click', function (e) {
      var b = e.target.closest('.ge-presets button'); if (!b) return;
      var box = b.closest('.ge-presets');
      var target = box.getAttribute('data-goal') === 'morning' ? $('mgMorning') : $('mgAfternoon');
      target.value = b.getAttribute('data-min');
      paintGoalTotal();
    });
    $('mgSave').addEventListener('click', function () {
      var a = Math.min(240, Math.max(0, Math.round(Number($('mgMorning').value) || 0)));
      var b = Math.min(240, Math.max(0, Math.round(Number($('mgAfternoon').value) || 0)));
      state.settings.windows[0].goalMin = a;
      state.settings.windows[1].goalMin = b;
      flushSave();
      paintGoalTotal();
      toast('🎯 목표를 저장했어요 (오전 ' + a + '분 · 오후 ' + b + '분)');
      renderHeroLive(); renderChart();
    });

    // 영상 추가
    $('addFetch').addEventListener('click', function () {
      var id = C.parseYouTubeId($('addUrl').value);
      if (!id) { $('addFetchMsg').textContent = '주소에서 영상 ID를 찾지 못했어요.'; return; }
      $('addFetchMsg').textContent = '제목을 불러오는 중…';
      fetchTitle(id).then(function (info) {
        if (info && info.title) {
          $('addTitle').value = info.title;
          $('addFetchMsg').textContent = '제목 불러옴' + (info.author ? ' · ' + info.author : '');
        } else {
          $('addFetchMsg').textContent = '제목을 못 불러왔어요. 아래에 직접 적어 주세요.';
        }
      });
    });
    $('addSubmit').addEventListener('click', addCustomVideo);

    // 숨기기·되살리기·삭제
    $('mwList').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.hide) {
        var id = b.dataset.hide;
        if (state.hidden[id]) delete state.hidden[id]; else state.hidden[id] = true;
        flushSave(); renderMomList(); renderPills(); renderVideoList();
        return;
      }
      if (b.dataset.delcustom) {
        var cid = b.dataset.delcustom;
        if (!window.confirm('이 영상을 목록에서 지울까요?')) return;
        state.customVideos = state.customVideos.filter(function (v) { return v.id !== cid; });
        delete state.hidden[cid];
        flushSave(); renderMomList(); renderPills(); renderVideoList();
      }
    });

    // 백업
    $('exportBtn').addEventListener('click', exportBackup);
    $('importFile').addEventListener('change', function () { importBackup($('importFile').files && $('importFile').files[0]); $('importFile').value = ''; });

    // PIN 변경
    $('newPinSave').addEventListener('click', function () {
      var v = String($('newPin').value || '').trim();
      if (!/^\d{4}$/.test(v)) { $('pinChangeMsg').textContent = '숫자 4자리로 정해 주세요.'; return; }
      state.settings.pin = v; flushSave();
      $('newPin').value = '';
      $('pinChangeMsg').textContent = '✅ 비밀번호를 바꿨어요.';
    });

    // 오늘 초기화
    $('resetToday').addEventListener('click', function () {
      if (!window.confirm('오늘 들은 시간과 시청 완료를 지울까요? 평점은 남아요.')) return;
      var k = todayKey();
      if (state.days[k]) { state.days[k].seconds = 0; state.days[k].videos = {}; }
      flushSave();
      renderToday(); renderHeroLive(); renderChart(); renderVideoList(); renderPills();
      toast('오늘 타이머를 초기화했어요');
    });

    // 포트폴리오 지금 보내기
    $('mwSyncNow').addEventListener('click', function () { syncPortfolio(true, 'manual'); });

    // 미리보기 시각 끄기
    $('previewClear').addEventListener('click', function () {
      try {
        var u = new URL(location.href);
        u.searchParams.delete('previewTime');
        location.href = u.toString();
      } catch (e) { location.href = location.pathname; }
    });

    // 탭 닫기·숨기기 전에 저장 + 포트폴리오로 보내기
    window.addEventListener('pagehide', function () { flushSave(); syncPortfolio(false, 'pagehide'); });
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') { flushSave(); syncPortfolio(false, 'hidden'); }
    });
    window.addEventListener('beforeunload', function () { flushSave(); });
  }

  /* ── 1초마다: 남은 시간·목표·재생 시간 세기 ───────────── */

  function tick() {
    var now = nowDate();
    renderHeroLive();
    if (playerState === 1 && ui.currentId && access && access.allowed) {
      addPlaySeconds(1);
      $('nowDot').classList.toggle('is-live', true);
      if (Date.now() - lastAutoSync > 90000) syncPortfolio(false, 'auto');
    }
    if (Date.now() - lastPersist > 8000) flushSave();
    if (ui.unlockedMom) { renderUnlockStatus(); }
  }

  // 실제 재생(PLAYING) 중에만 불린다 — 오늘·영상별 재생 시간을 1초씩 늘린다
  function addPlaySeconds(n) {
    if (!ui.currentId) return;
    n = Math.max(0, Math.round(Number(n) || 0));
    if (!n) return;
    var day = ensureToday();
    var v = videoById(ui.currentId);
    var dv = day.videos[ui.currentId];
    if (!dv) dv = day.videos[ui.currentId] = { seconds: 0, title: v ? v.title : ui.currentId, firstAt: Date.now() };
    day.seconds = (Number(day.seconds) || 0) + n;
    dv.seconds = (Number(dv.seconds) || 0) + n;
    dv.lastAt = Date.now();
    dv.title = v ? v.title : (dv.title || ui.currentId);
  }

  /* ── 시작 ─────────────────────────────────────────────── */

  function init() {
    if (ui.previewSec != null) {
      $('previewChip').hidden = false;
      $('previewTimeText').textContent = C.fmtKoreanTime(C.fmtHM(Math.floor(ui.previewSec / 60)));
    }
    bind();
    // 이어 보기: 마지막 영상이 있으면 플레이어에 올려 둔다(자동 재생은 하지 않음)
    if (state.lastVideoId && videoById(state.lastVideoId)) ui.currentId = state.lastVideoId;
    renderPills();
    renderVideoList();
    renderToday();
    renderChart();
    renderNowPlaying();
    renderHeroLive();
    if (ui.currentId && access && access.allowed) cueCurrent();
    setInterval(tick, 1000);

    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 시험에서 쓰는 작은 문 (화면 조작은 그대로 버튼으로 한다) */
  window.__el = {
    state: function () { return state; },
    ui: ui,
    access: function () { return access; },
    nowDate: nowDate,
    todayIds: todayIds,
    filteredVideos: filteredVideos,
    syncPortfolio: syncPortfolio,
    currentRecord: currentRecord,
    openRatePanel: openRatePanel,
    addPlaySeconds: addPlaySeconds
  };
})();
