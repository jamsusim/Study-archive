/* app.js — 학습 자료실 화면과 조작 */
(function () {
  'use strict';

  var R = window.SA;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = R.load();
  var guide = R.loadGuide();
  var ui = { q: '', sort: 'recent', editing: null, sheetItem: null, busy: false, pending: [], talkEdit: null };
  var gui = { pending: [], edit: null };

  /* ── 소감 사진 줄이기 설정 ────────────────
     가로 1000px·JPEG 0.78 을 시작으로, 결과가 너무 크면 한 단계씩 더 줄여
     localStorage 와 _study_archive_state.json 에 무리가 가지 않게 한다. */
  var TALK_IMG = { cap: 220000, tries: [[1000, 0.78], [820, 0.7], [680, 0.6]] };

  var CROSS_LINK = 'https://jamsusim.github.io/reading-portfolio/';

  /* ── 동기화 상태 (화면 표시용) ──────────── */
  var syncState = { busy: false, applying: false, status: 'off', lastError: '', lastSyncAt: '', timer: 0 };
  var SYNC_DEBOUNCE = 800;
  var hasTimer = (typeof setTimeout === 'function');

  /* ── 도우미 ───────────────────────────── */
  function toast(msg) {
    var wrap = $('#toastWrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.transition = 'opacity .25s ease';
      el.style.opacity = '0';
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 260);
    }, 2200);
  }

  // 화면에서 무언가 바뀌면 이 기기에 저장하고, 드라이브가 연결돼 있으면 잠깐 모았다가 한 번 올린다
  function saveOrWarn() {
    if (!syncState.applying) state.updatedAt = R.nowStamp();
    if (!R.save(state)) {
      toast('저장 공간이 부족해 저장하지 못했어요. 사진 몇 장을 지우거나 사파리 일반 모드에서 다시 열어 주세요.');
      return false;
    }
    schedulePush();
    return true;
  }

  // 드라이브에서 받은 내용을 그대로 저장만 한다 (시각을 새로 찍거나 되돌려 올리지 않음)
  function persist() {
    return R.save(state);
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 1500);
  }

  function stamp() { return R.todayStr().replace(/-/g, ''); }

  function navigate(hash) {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  /* ── 주소 읽기 ────────────────────────── */
  function route() {
    var h = String(location.hash || '').replace(/^#/, '');
    var qi = h.indexOf('?');
    var path = qi >= 0 ? h.slice(0, qi) : h;
    var parts = path.split('/').filter(function (x) { return x !== ''; });
    if (!parts.length) return { view: 'home' };
    if (parts[0] === 'c') {
      var cat = R.catById(parts[1]);
      if (!cat) return { view: 'home' };
      var sub = parts[2] && R.subOf(cat.id, parts[2]) ? parts[2] : '';
      return { view: 'cat', cat: cat.id, sub: sub };
    }
    if (parts[0] === 'search') {
      var m = h.match(/[?&]q=([^&]*)/);
      if (m) ui.q = decodeURIComponent(m[1].replace(/\+/g, ' '));
      return { view: 'search' };
    }
    if (parts[0] === 'fav') return { view: 'fav' };
    if (parts[0] === 'guide') {
      var aid = parts[1] ? decodeURIComponent(parts[1]) : '';
      if (aid && R.guideArticle(guide, aid)) return { view: 'guide-article', aid: aid };
      return { view: 'guide' };
    }
    if (parts[0] === 'settings') return { view: 'settings' };
    return { view: 'home' };
  }

  /* ── 공통 조각 ────────────────────────── */
  function itemIco(it) {
    if (it.kind === 'pdf') return 'PDF';
    return R.KIND_ICO[it.kind] || '자료';
  }

  function itemRow(it, showCat, q) {
    var parts = [];
    if (showCat !== false) parts.push(R.catName(it.cat));
    parts.push(R.subName(it.cat, it.sub));
    if (it.folder) parts.push(it.folder);
    parts.push(R.shortDate(it.updated));
    var meta = parts.filter(Boolean).join(' · ');
    var extra = '';
    if (it.kind === 'checklist') {
      var cs = R.checkStats(it);
      if (cs.total) extra = '<span class="tag">체크 ' + cs.done + '/' + cs.total + '</span>';
    }
    var cm = R.commentCount(it);
    if (cm) extra += '<span class="tag cm">💬 ' + cm + '</span>';
    var tags = (it.tags || []).slice(0, 3).map(function (t) {
      return '<span class="tag">#' + R.esc(t) + '</span>';
    }).join('');
    var hit = '';
    if (q) {
      var note = R.matchNote(it, q);
      if (note && note.where !== 'title' && (note.label || note.snippet)) {
        hit = '<span class="item-hit"><b>' + R.esc(note.label) + '</b>' +
          (note.snippet ? '<span class="snip">' + R.esc(note.snippet) + '</span>' : '') + '</span>';
      }
    }
    return '' +
      '<article class="item' + (it.done ? ' done' : '') + '" data-id="' + R.esc(it.id) + '">' +
        '<button type="button" class="item-main" data-act="open" data-id="' + R.esc(it.id) + '">' +
          '<span class="item-ico ' + it.kind + '">' + itemIco(it) + '</span>' +
          '<span class="item-body">' +
            '<span class="item-title">' + R.esc(it.title) + '</span>' +
            '<span class="item-meta">' + R.esc(meta) + '</span>' +
            '<span class="item-tags">' + extra + tags + '</span>' +
            hit +
          '</span>' +
        '</button>' +
        '<span class="item-flags">' +
          '<button type="button" class="flag done' + (it.done ? ' on' : '') + '" data-act="flag" data-flag="done" data-id="' + R.esc(it.id) + '" aria-pressed="' + (it.done ? 'true' : 'false') + '" title="완료·풀었음">✓</button>' +
          '<button type="button" class="flag print' + (it.printed ? ' on' : '') + '" data-act="flag" data-flag="printed" data-id="' + R.esc(it.id) + '" aria-pressed="' + (it.printed ? 'true' : 'false') + '" title="인쇄함">🖨</button>' +
          '<button type="button" class="flag fav' + (it.fav ? ' on' : '') + '" data-act="flag" data-flag="fav" data-id="' + R.esc(it.id) + '" aria-pressed="' + (it.fav ? 'true' : 'false') + '" title="즐겨찾기">' + (it.fav ? '★' : '☆') + '</button>' +
        '</span>' +
      '</article>';
  }

  function itemList(items, showCat, q) {
    if (!items.length) return '';
    var out = [];
    for (var i = 0; i < items.length; i++) out.push(itemRow(items[i], showCat, q));
    return '<div class="item-list">' + out.join('') + '</div>';
  }

  function emptyBox(emoji, text, btns) {
    return '<div class="empty"><span class="emoji">' + emoji + '</span><p>' + text + '</p>' + (btns || '') + '</div>';
  }

  function catStrip(cur) {
    var cats = R.visibleCats(state.items);
    var out = ['<a class="cat-pill' + (!cur ? ' on' : '') + '" href="#/home">전체 <span class="cnt">' + state.items.length + '</span></a>'];
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      var n = R.countBy(state.items, c.id).total;
      out.push('<a class="cat-pill' + (cur === c.id ? ' on' : '') + '" href="#/c/' + c.id + '">' +
        '<span class="dot" style="background:' + c.color + '"></span>' + R.esc(c.name) +
        ' <span class="cnt">' + n + '</span></a>');
    }
    return '<nav class="cat-strip" aria-label="대분류">' + out.join('') + '</nav>';
  }

  function subStrip(cat, cur) {
    var out = ['<a class="sub-pill' + (!cur ? ' on' : '') + '" href="#/c/' + cat.id + '">전체 <span class="cnt">' + R.countBy(state.items, cat.id).total + '</span></a>'];
    for (var i = 0; i < cat.subs.length; i++) {
      var s = cat.subs[i];
      out.push('<a class="sub-pill' + (cur === s.id ? ' on' : '') + '" href="#/c/' + cat.id + '/' + s.id + '">' +
        R.esc(s.name) + ' <span class="cnt">' + R.countBy(state.items, cat.id, s.id).total + '</span></a>');
    }
    return '<nav class="sub-strip" aria-label="소분류">' + out.join('') + '</nav>';
  }

  function sortSelect() {
    var keys = Object.keys(R.SORTS);
    var out = [];
    for (var i = 0; i < keys.length; i++) {
      out.push('<option value="' + keys[i] + '"' + (ui.sort === keys[i] ? ' selected' : '') + '>' + R.SORTS[keys[i]] + '</option>');
    }
    return '<select id="sortSel" aria-label="정렬" style="width:auto;min-height:36px;padding:5px 32px 5px 10px;font-size:13px;font-weight:600">' + out.join('') + '</select>';
  }

  /* ── 화면: 첫 화면 ─────────────────────── */
  function viewHome() {
    var st = R.stats(state.items);
    var cats = R.visibleCats(state.items);
    var recent = R.recentItems(state.items, 4);
    var html = '';

    html += '<section class="hero">' +
      '<h2>오늘 꺼낼 자료, 여기 모았어요</h2>' +
      '<p>과목별 PDF·노트·체크리스트를 한곳에서 열고, 했는지·인쇄했는지 표시해 두세요.</p>' +
      '<div class="hero-stats">' +
        '<div class="hero-stat"><div class="k">전체 자료</div><div class="v">' + st.total + '<span>개</span></div></div>' +
        '<div class="hero-stat"><div class="k">완료·풀었음</div><div class="v">' + st.done + '<span>개</span></div></div>' +
        '<div class="hero-stat"><div class="k">즐겨찾기</div><div class="v">' + st.fav + '<span>개</span></div></div>' +
        '<div class="hero-stat"><div class="k">드라이브에서</div><div class="v">' + st.drive + '<span>개</span></div></div>' +
      '</div>' +
    '</section>';

    html += '<div class="search-wrap" style="margin-bottom:14px">' +
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>' +
      '<input type="search" id="homeSearch" placeholder="자료 이름·본문·소감에서 찾기 (예: 실천편, 연산)" value="' + R.esc(ui.q) + '" aria-label="자료 찾기">' +
    '</div>';

    if (recent.length) {
      html += '<div class="list-head"><span class="count">최근에 연 자료</span></div>' + itemList(recent, true);
    }
    html += '<div class="list-head" style="margin-top:16px"><span class="count">과목별 자료실</span>' +
      '<button type="button" class="link-btn" data-act="add" data-cat="' + (cats[0] ? cats[0].id : 'en') + '">＋ 자료 추가</button></div>';

    html += '<div class="cat-grid">';
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      var n = R.countBy(state.items, c.id);
      var chips = [];
      for (var j = 0; j < c.subs.length; j++) {
        var s = c.subs[j];
        var sn = R.countBy(state.items, c.id, s.id).total;
        chips.push('<span class="chip">' + R.esc(s.name) + (sn ? '<b>' + sn + '</b>' : '') + '</span>');
      }
      var pct = n.total ? Math.round(n.done / n.total * 100) : 0;
      html += '<a class="cat-card" href="#/c/' + c.id + '">' +
        '<span class="top">' +
          '<span class="cat-mark" style="background:' + c.soft + '">' + c.emoji + '</span>' +
          '<h3>' + R.esc(c.name) + '</h3>' +
          '<span class="cnt">' + n.done + ' / ' + n.total + '<span> 완료</span></span>' +
        '</span>' +
        '<span class="cat-subs">' + chips.join('') + '</span>' +
        '<span class="progress"><i style="width:' + pct + '%;background:' + c.color + '"></i></span>' +
      '</a>';
    }
    html += '</div>';

    if (!state.items.length) {
      html += '<div style="margin-top:14px">' + emptyBox('📚', '아직 자료가 없어요. 드라이브 PDF 링크를 붙여넣거나 노트를 하나 만들어 보세요.',
        '<button type="button" class="btn primary" data-act="add" data-cat="en">＋ 첫 자료 넣기</button>') + '</div>';
    }

    return html;
  }

  /* ── 화면: 분류 ───────────────────────── */
  function viewCat(rt) {
    var cat = R.catById(rt.cat);
    var items = R.filterItems(state.items, { cat: cat.id, sub: rt.sub, sort: ui.sort });
    var html = catStrip(cat.id);

    html += '<div class="page-head">' +
      '<div><h2>' + cat.emoji + ' ' + R.esc(cat.name) + '</h2>' +
      '<p>' + R.esc(cat.desc) + '</p></div>' +
      '<button type="button" class="btn primary small" data-act="add" data-cat="' + cat.id + '" data-sub="' + (rt.sub || '') + '">＋ 자료 추가</button>' +
    '</div>';

    html += subStrip(cat, rt.sub);

    html += '<div class="list-head"><span class="count">' + items.length + '개' +
      (rt.sub ? ' · ' + R.esc(R.subName(cat.id, rt.sub)) : '') + '</span>' + sortSelect() + '</div>';

    if (!items.length) {
      html += emptyBox('🗂️', rt.sub ? '이 소분류에는 아직 자료가 없어요.' : '이 과목에는 아직 자료가 없어요.',
        '<button type="button" class="btn primary" data-act="add" data-cat="' + cat.id + '" data-sub="' + (rt.sub || '') + '">＋ 자료 넣기</button>');
      html += '<div class="card" style="margin-top:14px"><div class="card-title"><h3>드라이브 폴더에서 한 번에 가져오기</h3></div>' +
        '<p class="small muted">설정·백업에서 내 구글 드라이브 폴더를 연결하면, 이 폴더 구조 그대로 자료가 자동으로 채워집니다.</p>' +
        '<div class="row" style="margin-top:10px"><button type="button" class="btn small" data-act="go" data-href="#/settings">설정 열기</button></div></div>';
    } else {
      html += itemList(items, false);
    }
    return html;
  }

  /* ── 화면: 검색 ───────────────────────── */
  function searchResultsHtml() {
    var items = R.filterItems(state.items, { q: ui.q, sort: ui.sort });
    var html = '<div class="list-head"><span class="count">' + items.length + '개 찾음</span>' + sortSelect() + '</div>';
    if (!ui.q) {
      html += emptyBox('🔍', '자료 이름뿐 아니라 구글독스 본문·소감 글자로도 찾습니다. 예: 실천편, 사고력, 인쇄');
    } else if (!items.length) {
      html += emptyBox('🤔', '“' + R.esc(ui.q) + '”에 맞는 자료가 없어요. 짧게 다시 쳐 보세요.');
    } else {
      html += itemList(items, true, ui.q);
    }
    return html;
  }

  function viewSearch() {
    return '<div class="page-head"><div><h2>자료 찾기</h2><p>제목·분류·내용은 물론 구글독스 본문과 소감까지 한 번에 찾습니다.</p></div></div>' +
      '<div class="search-wrap" style="margin-bottom:12px">' +
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>' +
        '<input type="search" id="searchInput" placeholder="자료 이름·본문·소감에서 찾기" value="' + R.esc(ui.q) + '" aria-label="자료 찾기">' +
      '</div>' +
      '<div id="searchResults">' + searchResultsHtml() + '</div>';
  }

  /* ── 화면: 즐겨찾기 ───────────────────── */
  function viewFav() {
    var items = R.filterItems(state.items, { fav: true, sort: ui.sort });
    var html = '<div class="page-head"><div><h2>★ 즐겨찾기</h2><p>자주 꺼내는 자료를 모아 둡니다.</p></div></div>';
    html += '<div class="list-head"><span class="count">' + items.length + '개</span>' + sortSelect() + '</div>';
    html += items.length ? itemList(items, true) : emptyBox('☆', '자료 목록에서 ☆를 눌러 두면 여기에 모입니다.');
    return html;
  }

  /* ── 화면: 📖 영어 가이드 (잠수네 영어 입문 아카이브) ───────
     본문은 이 앱 코드에 없다. 도연 님이 드라이브에서 내려받은 .json 을
     '아카이브 불러오기'로 한 번 열면 이 기기 브라우저(localStorage)에만 담긴다. */

  var GUIDE_SCALES = [1, 1.08, 1.18, 1.3, 1.42];

  function guideReady() {
    return !!(guide.archive && guide.archive.categories && guide.archive.categories.length);
  }

  // 읽을 수 있는 글만 목차 순서대로 — 앞뒤 글 이동에 쓴다
  function guideFlat() {
    var out = [];
    var cats = (guide.archive && guide.archive.categories) || [];
    for (var i = 0; i < cats.length; i++) {
      for (var j = 0; j < cats[i].articles.length; j++) {
        if (cats[i].articles[j].status === 'ready') out.push({ cat: cats[i], art: cats[i].articles[j] });
      }
    }
    return out;
  }

  function viewGuide() {
    var a = guide.archive;
    var html = '<div class="page-head"><div><h2>📖 잠수네 영어 가이드</h2>' +
      '<p>목차를 눌러 글을 읽고, 읽으며 든 생각을 소감과 사진으로 남겨 두세요.</p></div>' +
      '<div class="row">' +
        '<button type="button" class="btn small primary" data-act="guide-import">📥 아카이브 불러오기</button>' +
        (guideReady() ? '<button type="button" class="btn small" data-act="guide-export">💾 전체 백업</button>' : '') +
      '</div></div>' +
      '<input type="file" id="guideFile" accept="application/json,.json" hidden>';

    if (!guideReady()) {
      html += emptyBox('📚', '아직 가이드 파일을 불러오지 않았어요.<br>드라이브에 올려 둔 <b>잠수네_영어_입문_아카이브.json</b>을 내려받아 한 번만 열어 주세요.',
        '<button type="button" class="btn primary" data-act="guide-import">📥 파일 고르기</button>');
      html += '<section class="card" style="margin-top:12px">' +
        '<div class="card-title"><h3>이 화면은 이렇게 씁니다</h3></div>' +
        '<ol class="install-steps">' +
          '<li>드라이브의 <b>잠수네_영어_입문_아카이브.json</b>을 휴대폰에 내려받습니다.</li>' +
          '<li><b>아카이브 불러오기</b>로 그 파일을 한 번 엽니다. 본문은 이 기기 브라우저에만 담깁니다.</li>' +
          '<li>목차에서 글을 눌러 읽고, 글 아래에 소감과 사진을 남깁니다.</li>' +
          '<li>드라이브에 글이 늘면 새 아카이브를 다시 불러오세요. 소감은 그대로 남습니다.</li>' +
        '</ol>' +
        '<p class="tiny muted" style="margin-top:10px">이 페이지에는 어떤 원문도 들어 있지 않습니다. 공개된 페이지라 본문과 아이 이름은 파일로만 다룹니다.</p>' +
      '</section>';
      return html;
    }

    var st = R.guideStats(guide);
    var when = guide.importedAt ? fmtSyncTime(guide.importedAt) : '';
    var made = a.generatedAt ? String(a.generatedAt).slice(0, 10) : '';
    html += '<section class="card guide-status">' +
      '<div class="gs-top"><span class="gs-file">📄 ' + R.esc(guide.fileName || '가이드 파일') + '</span>' +
        '<span class="gs-badge">글 ' + st.ready + ' / ' + st.articles + '</span></div>' +
      '<p class="tiny muted">' + (when ? when + '에 불러옴 · ' : '') +
        '소감 ' + (st.comments ? st.comments + '개' : '아직 없음') +
        (made ? ' · 원문 ' + R.esc(made) + ' 정리' : '') + '</p>' +
      '<p class="tiny muted" style="margin-top:4px">본문과 소감은 이 기기 브라우저에만 저장됩니다. 새 아카이브를 불러와도 소감은 그대로 남습니다.</p>' +
    '</section>';

    for (var i = 0; i < a.categories.length; i++) {
      var c = a.categories[i];
      var done = 0;
      for (var j = 0; j < c.articles.length; j++) if (c.articles[j].status === 'ready') done++;
      html += '<section class="guide-cat">' +
        '<div class="guide-cat-head"><h3>' + R.esc(c.title) + '</h3>' +
          '<span class="g-cnt">' + done + ' / ' + c.articles.length + '</span></div>' +
        '<div class="guide-rows">';
      for (var k = 0; k < c.articles.length; k++) {
        var art = c.articles[k];
        var cc = R.guideCommentCount(guide, art.id);
        if (art.status === 'ready') {
          html += '<a class="guide-row" href="#/guide/' + R.esc(art.id) + '">' +
            '<span class="g-idx">' + (k + 1) + '</span>' +
            '<span class="g-title">' + R.esc(art.title) + '</span>' +
            '<span class="g-tail">' + (cc ? '<span class="tag cm">💬 ' + cc + '</span>' : '') +
              '<span class="g-go">읽기 ›</span></span>' +
          '</a>';
        } else {
          html += '<span class="guide-row pending" aria-disabled="true">' +
            '<span class="g-idx">' + (k + 1) + '</span>' +
            '<span class="g-title">' + R.esc(art.title) + '</span>' +
            '<span class="g-tail"><span class="g-badge">준비중</span></span>' +
          '</span>';
        }
      }
      html += '</div></section>';
    }

    html += '<p class="tiny muted" style="text-align:center;margin:14px 0 4px">본문 미등록 글은 드라이브 <b>입문</b> 폴더에 글을 더한 뒤 아카이브를 새로 만들어 불러오면 열립니다.</p>';
    return html;
  }

  /* ── 화면: 가이드 글 읽기 ──────────────── */
  function viewGuideArticle(rt) {
    var hit = R.guideArticle(guide, rt.aid);
    if (!hit) return viewGuide();
    var art = hit.art, cat = hit.cat;
    var flat = guideFlat();
    var idx = -1;
    for (var i = 0; i < flat.length; i++) if (flat[i].art.id === art.id) idx = i;
    var prev = idx > 0 ? flat[idx - 1] : null;
    var next = idx >= 0 && idx < flat.length - 1 ? flat[idx + 1] : null;
    var f = Math.max(0, Math.min(GUIDE_SCALES.length - 1, Number(guide.font) || 0));
    var scale = GUIDE_SCALES[f];

    var html = '<div class="reader-top">' +
      '<a class="back-link" href="#/guide">← 목차</a>' +
      '<span class="reader-cat">' + R.esc(cat.title) + '</span>' +
    '</div>';

    html += '<div class="reader-head">' +
      '<h2>' + R.esc(art.title) + '</h2>' +
      '<div class="reader-tools">' +
        '<div class="font-ctl" role="group" aria-label="글자 크기">' +
          '<button type="button" class="font-btn" data-act="g-font" data-delta="-1" aria-label="글자 작게"' + (f <= 0 ? ' disabled' : '') + '>A－</button>' +
          '<button type="button" class="font-btn" data-act="g-font" data-delta="1" aria-label="글자 크게"' + (f >= GUIDE_SCALES.length - 1 ? ' disabled' : '') + '>A＋</button>' +
        '</div>' +
        (art.url ? '<a class="btn small" href="' + R.esc(art.url) + '" target="_blank" rel="noopener">원문 ↗</a>' : '') +
      '</div>' +
    '</div>';

    html += '<article class="doc-article guide-body" style="font-size:' + (15 * scale).toFixed(1) + 'px">' +
      docArticleHtml(art.blocks) + '</article>';

    if (art.sourceDoc) {
      html += '<p class="tiny muted guide-src">드라이브 <b>' + R.esc(art.sourceDoc) + '</b> 문서에서 옮긴 본문' +
        (art.url ? ' · <a href="' + R.esc(art.url) + '" target="_blank" rel="noopener">원문 보기</a>' : '') + '</p>';
    }

    html += gTalkHtml(art.id);

    html += '<nav class="reader-nav" aria-label="앞뒤 글">' +
      (prev ? '<a class="btn small" href="#/guide/' + R.esc(prev.art.id) + '">← ' + R.esc(prev.art.title) + '</a>' : '<span></span>') +
      (next ? '<a class="btn small" href="#/guide/' + R.esc(next.art.id) + '">' + R.esc(next.art.title) + ' →</a>' : '') +
    '</nav>';
    return html;
  }

  /* ── 가이드 소감(댓글) ─────────────────── */
  function gTalkItemHtml(aid, c) {
    var imgs = c.images || [];
    var h = '<article class="talk-item" data-cid="' + R.esc(c.id) + '">' +
      '<div class="talk-meta"><span class="when">' + R.esc(talkWhen(c.at)) + (c.editedAt ? ' · 고침' : '') + '</span>' +
        '<span class="talk-tools">' +
          '<button type="button" class="link-btn" data-act="g-talk-edit" data-aid="' + R.esc(aid) + '" data-cid="' + R.esc(c.id) + '">수정</button>' +
          '<button type="button" class="link-btn danger" data-act="g-talk-del" data-aid="' + R.esc(aid) + '" data-cid="' + R.esc(c.id) + '">삭제</button>' +
        '</span></div>';
    if (c.text) h += '<p class="talk-text">' + linkify(c.text) + '</p>';
    if (imgs.length) {
      h += '<div class="talk-imgs">';
      for (var i = 0; i < imgs.length; i++) {
        h += '<button type="button" class="talk-img" data-act="g-zoom" data-aid="' + R.esc(aid) + '" data-cid="' + R.esc(c.id) + '" data-idx="' + i + '" aria-label="사진 크게 보기">' +
          '<img src="' + R.esc(imgs[i]) + '" alt="소감 사진 ' + (i + 1) + '" loading="lazy"></button>';
      }
      h += '</div>';
    }
    return h + '</article>';
  }

  function gPendingThumbsHtml() {
    var h = '';
    for (var i = 0; i < gui.pending.length; i++) {
      h += '<span class="thumb"><img src="' + R.esc(gui.pending[i]) + '" alt="붙일 사진 ' + (i + 1) + '">' +
        '<button type="button" data-act="g-talk-img-del" data-idx="' + i + '" aria-label="사진 빼기">✕</button></span>';
    }
    return h;
  }

  function gTalkFormHtml(aid) {
    var val = '';
    if (gui.edit) {
      var c = R.guideFindComment(guide, aid, gui.edit);
      if (c) val = c.text || '';
    }
    var h = '<div class="talk-form">';
    if (gui.edit) {
      h += '<div class="talk-editing">소감을 고치는 중이에요. <button type="button" class="link-btn" data-act="g-talk-cancel">그만 고치기</button></div>';
    }
    h += '<textarea id="gTalkText" rows="3" placeholder="이 글을 읽고 든 생각을 남겨 보세요. 사진도 함께 붙일 수 있어요.">' + R.esc(val) + '</textarea>' +
      '<div class="talk-thumbs" id="gTalkThumbs">' + gPendingThumbsHtml() + '</div>' +
      '<div class="talk-actions">' +
        '<input type="file" id="gTalkFile" accept="image/*" multiple hidden>' +
        (gui.edit ? '' : '<button type="button" class="btn small" data-act="g-talk-pick">📷 사진 추가</button>') +
        '<button type="button" class="btn small primary" data-act="g-talk-add" data-aid="' + R.esc(aid) + '">' + (gui.edit ? '고쳐서 저장' : '소감 남기기') + '</button>' +
      '</div>' +
      '<p class="tiny muted">사진은 이 기기에서 줄여 담고, 소감은 이 기기 브라우저에만 저장됩니다.</p>' +
    '</div>';
    return h;
  }

  function gTalkHtml(aid) {
    var list = R.guideComments(guide, aid);
    var h = '<section class="talk" id="gTalk">' +
      '<div class="talk-head"><h3>내 소감</h3><span class="talk-cnt">' + (list.length ? list.length + '개' : '아직 없음') + '</span></div>';
    if (list.length) {
      h += '<div class="talk-list">';
      for (var i = 0; i < list.length; i++) h += gTalkItemHtml(aid, list[i]);
      h += '</div>';
    } else {
      h += '<p class="talk-empty">이 글을 읽으며 든 생각을 첫 소감으로 남겨 보세요.</p>';
    }
    return h + gTalkFormHtml(aid) + '</section>';
  }

  function refreshGPending() {
    var box = $('#gTalkThumbs');
    if (box) box.innerHTML = gPendingThumbsHtml();
  }

  function addGuidePhotos(files) {
    if (!files.length) return;
    var left = files.length, ok = 0;
    toast('사진을 줄이는 중…');
    for (var i = 0; i < files.length; i++) {
      (function (file) {
        shrinkImage(file, function (url) {
          if (url && gui.pending.length < R.LIMITS.MAX_IMAGES_PER_COMMENT) { gui.pending.push(url); ok++; }
          left--;
          if (left > 0) return;
          refreshGPending();
          toast(ok ? '사진 ' + ok + '장을 넣었어요' : '사진을 넣지 못했어요');
        });
      })(files[i]);
    }
  }

  function gAddTalk(aid) {
    if (!aid) return;
    var ta = $('#gTalkText');
    var text = ta ? ta.value : '';
    if (gui.edit) {
      var c = R.guideFindComment(guide, aid, gui.edit);
      if (!c) { gui.edit = null; render(true); return; }
      if (!text.trim() && !(c.images || []).length) { toast('소감을 한 줄 적어 주세요.'); return; }
      R.guideUpdateComment(guide, aid, gui.edit, text);
      gui.edit = null;
      if (!R.saveGuide(guide)) { toast('저장 공간이 부족해 저장하지 못했어요.'); return; }
      render(true);
      toast('고쳐서 저장했어요');
      return;
    }
    if (!text.trim() && !gui.pending.length) { toast('소감이나 사진을 넣어 주세요.'); return; }
    if (!R.guideAddComment(guide, aid, text, gui.pending)) { toast('소감을 저장하지 못했어요. 사진 수를 줄여 보세요.'); return; }
    gui.pending = [];
    if (!R.saveGuide(guide)) { toast('저장 공간이 부족해 저장하지 못했어요.'); return; }
    render(true);
    toast('소감을 남겼어요');
  }

  function openGuideLightbox(aid, cid, idx) {
    var c = R.guideFindComment(guide, aid, cid);
    var src = c ? (c.images || [])[Number(idx)] : '';
    var box = $('#lightbox');
    if (!src || !box) return;
    var img = $('#lightboxImg');
    if (img) { img.src = src; img.alt = '소감 사진'; }
    box.hidden = false;
  }

  function guideFontStep(delta) {
    var f = Math.max(0, Math.min(GUIDE_SCALES.length - 1, (Number(guide.font) || 0) + delta));
    guide.font = f;
    R.saveGuide(guide);
    render(true);
  }

  /* ── 가이드 파일 불러오기 · 내보내기 ─────── */
  function importGuideFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(String(reader.result)); } catch (e) { toast('파일을 읽지 못했어요 (JSON 형식이 아니에요)'); return; }
      var arc = R.normGuideArchive(data);
      if (!arc) { toast('이 앱의 가이드 아카이브 파일이 아니에요'); return; }
      // 본문이 하나도 없는 파일로 잘못 바꾸지 않도록 한 번 더 확인한다
      if (!arc.counts.ready && R.guideStats(guide).ready) {
        if (!window.confirm('이 파일에는 본문이 있는 글이 없어요. 지금 읽던 가이드를 이 파일로 바꿀까요?')) return;
      }
      var ids = {};
      for (var i = 0; i < arc.categories.length; i++) {
        for (var j = 0; j < arc.categories[i].articles.length; j++) ids[arc.categories[i].articles[j].id] = 1;
      }
      // 새 원문을 쓰되 소감은 그대로 — 백업 파일에 담긴 소감도 함께 살린다
      var merged = R.guideMergeComments(guide.comments, (data && data.comments) || null, ids);
      guide.archive = arc;
      guide.comments = merged.comments;
      guide.fileName = file.name || '';
      guide.importedAt = R.nowStamp();
      if (!R.saveGuide(guide)) {
        toast('저장 공간이 부족해 불러오지 못했어요. 사진 몇 장을 지우고 다시 해 주세요.');
        return;
      }
      gui.pending = [];
      gui.edit = null;
      render();
      var st = R.guideStats(guide);
      toast('가이드 ' + st.ready + '편을 불러왔어요' + (merged.dropped ? ' · 사라진 글의 소감 ' + merged.dropped + '건은 정리했어요' : ''));
    };
    reader.onerror = function () { toast('파일을 읽지 못했어요'); };
    reader.readAsText(file);
  }

  function exportGuide() {
    if (!guideReady()) { toast('먼저 아카이브 파일을 불러와 주세요'); return; }
    var data = {
      app: 'study-archive', kind: 'guide-backup', v: 1,
      exportedAt: R.nowIso(),
      archive: guide.archive,
      comments: guide.comments
    };
    download('잠수네_영어_가이드_백업_' + stamp() + '.json', JSON.stringify(data, null, 1), 'application/json');
    toast('소감·사진까지 파일로 내려받았어요');
  }

  /* ── 화면: 설정·백업 ───────────────────── */
  function viewSettings() {
    var st = R.stats(state.items);
    var s = state.sync;
    var statusText = s.lastSync ? '마지막 동기화 ' + fmtSyncTime(s.lastSync) : '아직 드라이브와 맞춘 적 없음';
    var html = '<div class="page-head"><div><h2>설정·백업</h2><p>드라이브 연결과 자료 백업을 관리합니다.</p></div></div>';

    /* 1. 드라이브 양방향 동기화 */
    html += '<section class="card">' +
      '<div class="card-title"><h3>구글 드라이브 양방향 동기화</h3>' +
        '<span class="sync-status' + (syncReady() ? ' on' : '') + '" id="syncStatus">' + R.esc(syncStatusText()) + '</span></div>' +
      '<p class="small muted">콘텐츠 폴더의 PDF·구글독스 목록을 받아 오고, 여기서 적은 <b>노트·체크리스트·내 소감(사진 포함)·완료/인쇄/즐겨찾기 표시·최근에 연 시각</b>을 같은 폴더의 <code>_study_archive_state.json</code> 파일에 담아 둡니다. 폰에서 표시한 것이 PC에도 그대로 보입니다. PDF 원본은 드라이브에만 있습니다.</p>' +

      '<p class="small muted" style="margin-top:8px">구글독스 문서는 목록에만 올리지 않고, 스크립트가 <b>본문(제목·문단·목록·표)을 읽어</b> 앱 화면에 바로 펼쳐 보여 줍니다. 본문을 보려면 스크립트를 새 버전으로 다시 배포해 주세요.</p>' +

      '<div class="form-grid" style="margin-top:12px">' +
        '<div class="field"><label for="sUrl">웹 앱 주소 (…/exec)</label>' +
          '<input type="text" id="sUrl" placeholder="https://script.google.com/macros/s/…/exec" value="' + R.esc(s.url) + '">' +
          '<span class="help">아래 순서로 한 번만 만들어 두면 됩니다.</span></div>' +
        '<div class="field"><label for="sFolder">콘텐츠 폴더 주소</label>' +
          '<input type="text" id="sFolder" placeholder="https://drive.google.com/drive/folders/…" value="' + R.esc(s.folder) + '">' +
          '<span class="help">드라이브에서 콘텐츠 폴더를 열고 주소창의 주소를 그대로 붙여넣으세요.</span></div>' +
        '<div class="field"><label for="sToken">비밀 암호</label>' +
          '<input type="text" id="sToken" placeholder="스크립트의 ACCESS_WORD 와 같게" value="' + R.esc(s.token) + '">' +
          '<span class="help">스크립트의 ACCESS_WORD 에 적은 단어를 그대로. 노트·표시를 저장하려면 이 단어가 맞아야 합니다.</span></div>' +
        '<label class="switch-row"><input type="checkbox" id="sAuto"' + (s.auto ? ' checked' : '') + '> 자동 동기화 — 앱을 열 때 불러오고, 바뀌면 바로 저장</label>' +
      '</div>' +

      '<div class="row" style="margin-top:12px">' +
        '<button type="button" class="btn small primary" data-act="sync-connect">연결 시험 및 불러오기</button>' +
        '<button type="button" class="btn small" data-act="sync-push">지금 드라이브에 저장</button>' +
        '<button type="button" class="btn small danger" data-act="sync-off">연결 해제</button>' +
      '</div>' +
      '<p class="tiny muted" style="margin-top:8px">' + R.esc(statusText) + '</p>' +
      '<div id="syncOut" style="margin-top:10px"></div>' +

      '<details class="howto"><summary>웹 앱 만드는 순서 (5분, 한 번만)</summary><ol>' +
        '<li>브라우저에서 <code>script.google.com</code>을 열고 <b>새 프로젝트</b>를 만듭니다. (자료가 있는 구글 계정으로 로그인)</li>' +
        '<li>편집기의 내용을 모두 지우고 <a href="https://github.com/jamsusim/Study-archive/blob/main/apps-script/drive-index.gs" target="_blank" rel="noopener">apps-script/drive-index.gs</a> 내용을 붙여넣습니다. ' +
          '<button type="button" class="link-btn" data-act="copy-script" data-copy="https://raw.githubusercontent.com/jamsusim/Study-archive/main/apps-script/drive-index.gs">주소 복사</button></li>' +
        '<li>맨 위 <code>ACCESS_WORD</code> 의 <code>&#39;여기에_비밀번호_입력&#39;</code>을 나만 아는 단어로 바꾸고 저장합니다.</li>' +
        '<li>오른쪽 위 <b>배포 → 새 배포</b>, 유형은 <b>웹 앱</b>. 실행 계정은 <b>나</b>, 액세스는 <b>모든 사용자</b>로 두고 배포한 뒤 나오는 <b>웹 앱 주소(…/exec)</b>를 위 칸에 붙여넣습니다.</li>' +
        '<li>콘텐츠 폴더 주소와 같은 비밀 암호를 넣고 <b>연결 시험 및 불러오기</b>를 누릅니다. 처음 한 번은 이 기기 기록이 드라이브에 올라갑니다.</li>' +
        '<li>스크립트 코드를 고쳤을 때는 <b>배포 → 배포 관리 → 연필 → 버전: 새 버전</b>으로 다시 배포해야 반영됩니다.</li>' +
      '</ol></details>' +
    '</section>';

    /* 2. 백업 */
    html += '<section class="card">' +
      '<div class="card-title"><h3>내보내기 · 가져오기</h3></div>' +
      '<div class="data-counts">' +
        '<div class="dc"><div class="k">자료</div><div class="v">' + st.total + '</div></div>' +
        '<div class="dc"><div class="k">완료</div><div class="v">' + st.done + '</div></div>' +
        '<div class="dc"><div class="k">인쇄함</div><div class="v">' + st.printed + '</div></div>' +
      '</div>' +
      '<p class="small muted">노트·체크리스트·완료 표시는 이 기기 브라우저에 저장되고, 드라이브를 연결하면 내 드라이브의 <code>_study_archive_state.json</code> 에도 함께 보관됩니다. 가끔 파일로도 내려받아 두세요.</p>' +
      '<div class="row" style="margin-top:10px">' +
        '<button type="button" class="btn small" data-act="export">파일로 내려받기</button>' +
        '<button type="button" class="btn small" data-act="import-pick">파일에서 가져오기</button>' +
      '</div>' +
      '<div class="field" style="margin-top:10px"><label for="importMode">가져올 때</label>' +
        '<select id="importMode"><option value="merge">지금 자료에 더하기 (같은 자료는 건너뜀)</option><option value="replace">지금 자료를 모두 바꾸기</option></select></div>' +
      '<input type="file" id="importFile" accept="application/json,.json" hidden>' +
    '</section>';

    /* 3. 앱처럼 쓰기 */
    html += '<section class="card">' +
      '<div class="card-title"><h3>휴대폰에 앱처럼 두기</h3></div>' +
      '<ol class="install-steps">' +
        '<li>아이폰 <b>사파리</b>로 이 페이지를 엽니다.</li>' +
        '<li>아래 <b>공유</b> 버튼을 누릅니다.</li>' +
        '<li><b>홈 화면에 추가</b>를 고르고 <b>추가</b>를 누릅니다.</li>' +
      '</ol>' +
      '<p class="small muted" style="margin-top:8px">한 번 열어 두면 인터넷이 느릴 때도 화면이 바로 뜹니다.</p>' +
    '</section>';

    /* 4. 예시·초기화 */
    html += '<section class="card">' +
      '<div class="card-title"><h3>예시 자료 · 초기화</h3></div>' +
      '<p class="small muted">화면이 어떻게 보이는지 먼저 보고 싶으면 예시 자료를 넣어 보세요. 언제든 지울 수 있습니다.</p>' +
      '<div class="row" style="margin-top:10px">' +
        '<button type="button" class="btn small" data-act="demo">예시 자료 넣기</button>' +
        '<button type="button" class="btn small danger" data-act="reset">모두 지우기</button>' +
      '</div>' +
    '</section>';

    /* 5. 안내 */
    html += '<section class="card">' +
      '<div class="card-title"><h3>이 앱에 대하여</h3></div>' +
      '<div class="notice soft">이 페이지에는 어떤 자료도 들어 있지 않습니다. <b>PDF 원본은 내 구글 드라이브에만</b> 있고, 페이지는 그 목록과 화면만 보여 줍니다. 드라이브에 로그인한 사람만 파일을 열 수 있어요.</div>' +
      '<p class="small muted" style="margin-top:10px">노트·체크리스트·소감(사진)·완료 표시는 이 기기 브라우저(localStorage)에 저장됩니다. 드라이브를 연결한 경우에는 내 드라이브의 <code>_study_archive_state.json</code> 에도 같은 내용이 보관되고, 그 밖으로는 보내지 않습니다. 드라이브 연동 주소와 비밀 암호도 이 기기에만 남습니다.</p>' +
      '<p class="small muted" style="margin-top:8px"><b>📖 영어 가이드</b>에 불러오는 아카이브 파일의 본문과 거기 남긴 소감·사진도 이 기기 브라우저에만 담깁니다(공개 페이지에는 원문이 없습니다). 기기를 바꾸면 가이드는 <b>전체 백업</b> 파일로 옮기고, 아카이브를 다시 불러와 주세요.</p>' +
      '<div class="row" style="margin-top:12px"><a class="btn small" href="' + CROSS_LINK + '">← 독서·학습 포트폴리오로</a></div>' +
      '<p class="tiny muted" style="margin-top:10px">학습 자료실 · 4단계</p>' +
    '</section>';

    return html;
  }

  /* ── 상세 시트 ────────────────────────── */
  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  function detailHtml(it) {
    var open = R.openFor(it);
    var hasBody = (it.docBody && it.docBody.length) || !!it.docText;
    var html = '<div class="detail-head-tags">' +
      '<span class="tag cat">' + R.esc(R.catName(it.cat)) + '</span>' +
      '<span class="tag">' + R.esc(R.subName(it.cat, it.sub)) + '</span>' +
      '<span class="tag">' + R.esc(R.KIND_LABEL[it.kind] || '자료') + '</span>' +
      (it.done ? '<span class="tag done">완료</span>' : '') +
      (it.printed ? '<span class="tag print">인쇄함</span>' : '') +
    '</div>';

    if (hasBody) {
      html += docViewHtml(it, open);
    } else {
      var embed = R.embedFor(it);
      if (embed) {
        html += '<div class="pdf-frame' + (it.kind === 'pdf' ? '' : ' folder') + '">' +
          '<iframe src="' + R.esc(embed) + '" title="' + R.esc(it.title) + ' 미리보기" loading="lazy" referrerpolicy="no-referrer"></iframe>' +
        '</div>' +
        '<div class="frame-note"><p>화면이 안 보이면 새 창에서 열어 주세요.</p>' +
          (open ? '<a class="btn small" href="' + R.esc(open) + '" target="_blank" rel="noopener">새 창에서 열기</a>' : '') +
        '</div>';
      } else if (it.kind === 'gdoc') {
        html += '<div class="notice soft">' + (it.docStatus === 'error'
          ? '이 문서의 본문을 읽지 못했어요. 원본에서 직접 열어 주세요.'
          : '드라이브 연결 스크립트를 새 버전으로 배포하면 이 문서의 본문이 여기에 바로 펼쳐집니다. 그 전에는 원본에서 볼 수 있어요.') + '</div>';
      }
    }

    if (it.kind === 'checklist') {
      var lines = R.checkLines(it.text);
      var checks = R.ensureChecks(it);
      var cs = R.checkStats(it);
      if (lines.length) {
        html += '<p class="check-progress">' + cs.done + ' / ' + cs.total + ' 했어요</p><div class="check-list">';
        for (var i = 0; i < lines.length; i++) {
          html += '<button type="button" class="check-row' + (checks[i] ? ' on' : '') + '" data-act="check" data-id="' + R.esc(it.id) + '" data-idx="' + i + '" aria-pressed="' + (checks[i] ? 'true' : 'false') + '">' +
            '<span class="box">' + (checks[i] ? '✓' : '') + '</span><span class="txt">' + R.esc(lines[i]) + '</span></button>';
        }
        html += '</div>';
      }
    } else if (it.text) {
      html += '<div class="note-body">' + linkify(it.text) + '</div>';
    }

    if (it.memo) html += '<div class="note-body" style="margin-top:10px;font-size:13.5px">' + linkify(it.memo) + '</div>';

    if (it.kind === 'link' && open) {
      html += '<div class="notice soft" style="margin-top:12px;word-break:break-all">' + R.esc(open) + '</div>';
    }

    // 본문 아래 소감·사진 타임라인
    html += talkHtml(it);

    html += '<div class="detail-meta">' +
      '<span>넣은 날 ' + R.esc(R.shortDate(it.created)) + '</span>' +
      '<span>고친 날 ' + R.esc(R.shortDate(it.updated)) + '</span>' +
      (it.folder ? '<span>드라이브 폴더 ' + R.esc(it.folder) + '</span>' : '') +
      (it.source === 'drive' ? '<span>드라이브에서 불러옴</span>' : '') +
    '</div>';

    if ((it.tags || []).length) {
      html += '<div class="item-tags" style="margin-bottom:10px">' + it.tags.map(function (t) {
        return '<span class="tag">#' + R.esc(t) + '</span>';
      }).join('') + '</div>';
    }

    html += '<div class="detail-actions">' +
      '<button type="button" class="btn small' + (it.done ? ' primary' : '') + '" data-act="flag" data-flag="done" data-id="' + R.esc(it.id) + '">' + (it.done ? '✓ 완료했어요' : '✓ 완료로 표시') + '</button>' +
      '<button type="button" class="btn small' + (it.printed ? ' primary' : '') + '" data-act="flag" data-flag="printed" data-id="' + R.esc(it.id) + '">🖨 ' + (it.printed ? '인쇄했어요' : '인쇄함') + '</button>' +
      '<button type="button" class="btn small' + (it.fav ? ' primary' : '') + '" data-act="flag" data-flag="fav" data-id="' + R.esc(it.id) + '">' + (it.fav ? '★ 즐겨찾기' : '☆ 즐겨찾기') + '</button>' +
      '<button type="button" class="btn small" data-act="edit" data-id="' + R.esc(it.id) + '">수정</button>' +
      '<button type="button" class="btn small danger" data-act="del" data-id="' + R.esc(it.id) + '">삭제</button>' +
    '</div>';
    return html;
  }

  /* ── 구글독스 본문을 웹글처럼 ──────────────── */
  function docViewHtml(it, open) {
    var blocks = it.docBody || [];
    var when = it.docAt ? fmtSyncTime(it.docAt) : '';
    var html = '<div class="doc-toolbar">' +
      '<span class="doc-src">📄 ' + (blocks.length ? '본문' : '구글독스') +
        (when ? ' <span class="tiny muted">· ' + R.esc(when) + ' 불러옴</span>' : '') + '</span>' +
      (open ? '<a class="btn small" href="' + R.esc(open) + '" target="_blank" rel="noopener">원본 열기 ↗</a>' : '') +
    '</div>';
    if (blocks.length) return html + '<article class="doc-article">' + docArticleHtml(blocks) + '</article>';
    return html + '<div class="notice soft">' +
      (it.docStatus === 'error'
        ? '이 문서의 본문을 읽지 못했어요. 원본에서 직접 열어 주세요.'
        : '드라이브 연결 스크립트를 새 버전으로 배포하면 이 문서의 본문이 여기에 바로 펼쳐집니다. 그 전에는 원본에서 볼 수 있어요.') +
      '</div>';
  }

  function docArticleHtml(blocks) {
    var out = [], inList = false;
    function closeList() { if (inList) { out.push('</ul>'); inList = false; } }
    for (var i = 0; i < blocks.length; i++) {
      var b = blocks[i] || {};
      var txt = linkify(b.text || '');
      if (b.t === 'li') {
        if (!inList) { out.push('<ul class="doc-list">'); inList = true; }
        out.push('<li' + (b.level ? ' style="margin-left:' + (b.level * 14) + 'px"' : '') + '>' + txt + '</li>');
        continue;
      }
      closeList();
      if (b.t === 'title') out.push('<h3 class="doc-title">' + txt + '</h3>');
      else if (b.t === 'subtitle') out.push('<p class="doc-sub">' + txt + '</p>');
      else if (b.t === 'h1') out.push('<h3 class="doc-h1">' + txt + '</h3>');
      else if (b.t === 'h2') out.push('<h4 class="doc-h2">' + txt + '</h4>');
      else if (b.t === 'h3' || b.t === 'h4') out.push('<h5 class="doc-h3">' + txt + '</h5>');
      else if (b.t === 'quote') out.push('<blockquote class="doc-quote">' + txt + '</blockquote>');
      else if (b.t === 'hr') out.push('<hr class="doc-hr">');
      else if (b.t === 'table') out.push(docTableHtml(b));
      else out.push('<p>' + txt + '</p>');
    }
    closeList();
    return out.join('');
  }

  function docTableHtml(b) {
    var rows = b.rows || [];
    if (!rows.length) return '';
    var h = '<div class="doc-table-wrap"><table class="doc-table">';
    var start = 0;
    if (rows.length > 1) {
      h += '<thead><tr>';
      for (var c = 0; c < rows[0].length; c++) h += '<th>' + R.esc(rows[0][c]) + '</th>';
      h += '</tr></thead>';
      start = 1;
    }
    h += '<tbody>';
    for (var r = start; r < rows.length; r++) {
      h += '<tr>';
      var row = rows[r] || [];
      for (var k = 0; k < row.length; k++) h += '<td>' + R.esc(row[k]) + '</td>';
      h += '</tr>';
    }
    return h + '</tbody></table></div>';
  }

  /* ── 소감(댓글) 타임라인 ───────────────────── */
  function findComment(it, cid) {
    var list = (it && it.comments) || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === cid) return list[i];
    return null;
  }

  function talkWhen(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return '';
    if (R.todayStr() === m[1] + '-' + m[2] + '-' + m[3]) return '오늘 ' + m[4] + ':' + m[5];
    return Number(m[2]) + '/' + Number(m[3]) + ' ' + m[4] + ':' + m[5];
  }

  function talkItemHtml(it, c) {
    var imgs = c.images || [];
    var h = '<article class="talk-item" data-cid="' + R.esc(c.id) + '">' +
      '<div class="talk-meta"><span class="when">' + R.esc(talkWhen(c.at)) + (c.editedAt ? ' · 고침' : '') + '</span>' +
        '<span class="talk-tools">' +
          '<button type="button" class="link-btn" data-act="talk-edit" data-id="' + R.esc(it.id) + '" data-cid="' + R.esc(c.id) + '">수정</button>' +
          '<button type="button" class="link-btn danger" data-act="talk-del" data-id="' + R.esc(it.id) + '" data-cid="' + R.esc(c.id) + '">삭제</button>' +
        '</span></div>';
    if (c.text) h += '<p class="talk-text">' + linkify(c.text) + '</p>';
    if (imgs.length) {
      h += '<div class="talk-imgs">';
      for (var i = 0; i < imgs.length; i++) {
        h += '<button type="button" class="talk-img" data-act="zoom" data-id="' + R.esc(it.id) + '" data-cid="' + R.esc(c.id) + '" data-idx="' + i + '" aria-label="사진 크게 보기">' +
          '<img src="' + R.esc(imgs[i]) + '" alt="소감 사진 ' + (i + 1) + '" loading="lazy"></button>';
      }
      h += '</div>';
    }
    return h + '</article>';
  }

  function pendingThumbsHtml() {
    var h = '';
    for (var i = 0; i < ui.pending.length; i++) {
      h += '<span class="thumb"><img src="' + R.esc(ui.pending[i]) + '" alt="붙일 사진 ' + (i + 1) + '">' +
        '<button type="button" data-act="talk-img-del" data-idx="' + i + '" aria-label="사진 빼기">✕</button></span>';
    }
    return h;
  }

  function talkFormHtml(it) {
    var editing = ui.talkEdit;
    var val = '';
    if (editing) {
      var c = findComment(it, editing);
      if (c) val = c.text || '';
    }
    var h = '<div class="talk-form">';
    if (editing) {
      h += '<div class="talk-editing">소감을 고치는 중이에요. <button type="button" class="link-btn" data-act="talk-cancel">그만 고치기</button></div>';
    }
    h += '<textarea id="talkText" rows="3" placeholder="이 자료를 보며 든 생각을 남겨 보세요. 사진도 함께 붙일 수 있어요.">' + R.esc(val) + '</textarea>' +
      '<div class="talk-thumbs" id="talkThumbs">' + pendingThumbsHtml() + '</div>' +
      '<div class="talk-actions">' +
        '<input type="file" id="talkFile" accept="image/*" multiple hidden>' +
        (editing ? '' : '<button type="button" class="btn small" data-act="talk-pick">📷 사진 추가</button>') +
        '<button type="button" class="btn small primary" data-act="talk-add" data-id="' + R.esc(it.id) + '">' + (editing ? '고쳐서 저장' : '소감 남기기') + '</button>' +
      '</div>' +
      '<p class="tiny muted">사진은 이 기기에서 줄여 담고, 드라이브를 연결하면 소감과 함께 <code>_study_archive_state.json</code> 에 보관됩니다.</p>' +
    '</div>';
    return h;
  }

  function talkHtml(it) {
    var list = it.comments || [];
    var h = '<section class="talk" id="talk">' +
      '<div class="talk-head"><h3>내 소감</h3><span class="talk-cnt">' + (list.length ? list.length + '개' : '아직 없음') + '</span></div>';
    if (list.length) {
      h += '<div class="talk-list">';
      for (var i = 0; i < list.length; i++) h += talkItemHtml(it, list[i]);
      h += '</div>';
    } else {
      h += '<p class="talk-empty">이 자료를 보며 든 생각을 첫 소감으로 남겨 보세요.</p>';
    }
    return h + talkFormHtml(it) + '</section>';
  }

  function linkify(text) {
    var safe = R.esc(text);
    return safe.replace(/(https?:\/\/[^\s<]+)/g, function (m) {
      return '<a href="' + m + '" target="_blank" rel="noopener">' + m + '</a>';
    });
  }

  function openSheet(title, bodyHtml, keepScroll) {
    var sheet = $('#sheet');
    var body = $('#sheetBody');
    if (!sheet || !body) return;
    var top = keepScroll ? body.scrollTop : 0;
    $('#sheetTitle').textContent = title;
    body.innerHTML = bodyHtml;
    body.scrollTop = top;
    $('#sheetBackdrop').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  function closeSheet() {
    $('#sheetBackdrop').hidden = true;
    document.body.style.overflow = '';
    ui.sheetItem = null;
    ui.editing = null;
    ui.talkEdit = null;
    ui.pending = [];
    closeLightbox();
  }

  function openDetail(id) {
    var it = findItem(id);
    if (!it) return;
    it.openedAt = R.nowIso();
    saveOrWarn();
    ui.sheetItem = id;
    ui.talkEdit = null;
    ui.pending = [];
    openSheet(it.title, detailHtml(it));
  }

  /* ── 소감 다루기 ──────────────────────── */
  function refreshTalkThumbs() {
    var box = $('#talkThumbs');
    if (box) box.innerHTML = pendingThumbsHtml();
  }

  // 사진을 이 기기에서 줄여 data URL 로 — 가로 1000px·JPEG 0.78 부터 시작, 너무 크면 더 줄인다
  function shrinkImage(file, done) {
    if (typeof FileReader !== 'function' || !file) { done(''); return; }
    var reader = new FileReader();
    reader.onerror = function () { done(''); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { done(''); };
      img.onload = function () {
        var url = '';
        for (var i = 0; i < TALK_IMG.tries.length; i++) {
          var t = R.imageTarget(img.width, img.height, TALK_IMG.tries[i][0]);
          var cv = document.createElement('canvas');
          cv.width = t.w; cv.height = t.h;
          var ctx = cv.getContext ? cv.getContext('2d') : null;
          if (!ctx) { done(''); return; }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, t.w, t.h);
          ctx.drawImage(img, 0, 0, t.w, t.h);
          var made = '';
          try { made = cv.toDataURL('image/jpeg', TALK_IMG.tries[i][1]); } catch (e) { made = ''; }
          if (!made) { done(''); return; }
          url = made;
          if (url.length <= TALK_IMG.cap) break;
        }
        done(url);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  }

  function addTalk(id) {
    var it = findItem(id);
    if (!it) return;
    var ta = $('#talkText');
    var text = ta ? ta.value : '';
    if (ui.talkEdit) {
      var c = findComment(it, ui.talkEdit);
      if (!c) { ui.talkEdit = null; return; }
      if (!text.trim() && !(c.images || []).length) { toast('소감을 한 줄 적어 주세요.'); return; }
      R.updateComment(it, ui.talkEdit, text, null);
      ui.talkEdit = null;
      saveOrWarn();
      openSheet(it.title, detailHtml(it), true);
      toast('고쳐서 저장했어요');
      return;
    }
    if (!text.trim() && !ui.pending.length) { toast('소감이나 사진을 넣어 주세요.'); return; }
    if (!R.addComment(it, text, ui.pending)) { toast('소감을 저장하지 못했어요. 사진 수를 줄여 보세요.'); return; }
    ui.pending = [];
    saveOrWarn();
    openSheet(it.title, detailHtml(it), true);
    render(true);
    toast('소감을 남겼어요');
  }

  function openLightbox(id, cid, idx) {
    var it = findItem(id);
    var c = findComment(it, cid);
    var src = c ? (c.images || [])[Number(idx)] : '';
    var box = $('#lightbox');
    if (!src || !box) return;
    var img = $('#lightboxImg');
    if (img) { img.src = src; img.alt = '소감 사진'; }
    box.hidden = false;
  }

  function closeLightbox() {
    var box = $('#lightbox');
    if (!box || box.hidden) return;
    box.hidden = true;
    var img = $('#lightboxImg');
    if (img) img.removeAttribute('src');
  }

  /* ── 입력 시트 ────────────────────────── */
  function catOptions(sel) {
    var out = [];
    for (var i = 0; i < R.CATS.length; i++) {
      var c = R.CATS[i];
      if (c.hidden && R.countBy(state.items, c.id).total === 0) continue;
      out.push('<option value="' + c.id + '"' + (sel === c.id ? ' selected' : '') + '>' + R.esc(c.name) + '</option>');
    }
    return out.join('');
  }
  function subOptions(catId, sel) {
    var c = R.catById(catId) || R.CATS[0];
    var out = [];
    for (var i = 0; i < c.subs.length; i++) {
      out.push('<option value="' + c.subs[i].id + '"' + (sel === c.subs[i].id ? ' selected' : '') + '>' + R.esc(c.subs[i].name) + '</option>');
    }
    return out.join('');
  }

  function kindSeg(kind, allowBulk) {
    var defs = [['pdf', 'PDF·드라이브'], ['note', '노트'], ['link', '링크'], ['checklist', '체크리스트']];
    if (allowBulk) defs.push(['bulk', '여러 개 한 번에']);
    var out = [];
    for (var i = 0; i < defs.length; i++) {
      out.push('<label><input type="radio" name="fKind" value="' + defs[i][0] + '"' + (kind === defs[i][0] ? ' checked' : '') + '><span>' + defs[i][1] + '</span></label>');
    }
    return '<div class="seg" role="radiogroup" aria-label="자료 종류">' + out.join('') + '</div>';
  }

  function openForm(opts) {
    opts = opts || {};
    var mode = opts.mode === 'edit' ? 'edit' : 'add';
    var it = mode === 'edit' ? findItem(opts.id) : null;
    if (mode === 'edit' && !it) return;
    var cat = it ? it.cat : (opts.cat || 'en');
    var sub = it ? it.sub : (opts.sub || '');
    if (!sub) sub = (R.catById(cat) || R.CATS[0]).subs[0].id;
    var kind = it ? it.kind : 'pdf';
    ui.editing = mode === 'edit' ? { id: it.id } : null;

    var html = '<div class="form-grid" data-mode="' + mode + '">';
    if (mode === 'add') {
      html += '<div class="field"><label>구분</label>' + kindSeg(kind, true) + '</div>';
    }
    html += '<div class="field"><label for="fTitle">제목</label>' +
      '<input type="text" id="fTitle" placeholder="예: 실천편 1-1 읽기" value="' + R.esc(it ? it.title : '') + '"></div>';
    html += '<div class="field"><label>분류</label><div class="two">' +
      '<select id="fCat" aria-label="대분류">' + catOptions(cat) + '</select>' +
      '<select id="fSub" aria-label="소분류">' + subOptions(cat, sub) + '</select>' +
    '</div></div>';
    html += '<div class="field" id="urlField"' + (kind === 'pdf' || kind === 'link' ? '' : ' hidden') + '><label for="fUrl">주소</label>' +
      '<input type="text" id="fUrl" inputmode="url" placeholder="구글 드라이브 공유 주소나 PDF 주소를 붙여넣으세요" value="' + R.esc(it ? it.url : '') + '">' +
      '<span class="help">드라이브의 /view 주소는 화면 안에서 바로 볼 수 있게 /preview로 바꿔 둡니다.</span></div>';
    html += '<div class="field" id="textField"' + (kind === 'note' || kind === 'checklist' ? '' : ' hidden') + '><label for="fText">내용</label>' +
      '<textarea id="fText" placeholder="' + (kind === 'checklist' ? '한 줄에 하나씩 적으면 체크박스가 됩니다.' : '노트·학습 가이드를 자유롭게 적으세요.') + '">' + R.esc(it ? it.text : '') + '</textarea></div>';
    html += '<div class="field" id="bulkField"' + (kind === 'bulk' ? '' : ' hidden') + '><label for="fBulk">여러 개 한 번에</label>' +
      '<textarea id="fBulk" class="mono" placeholder="한 줄에 하나씩&#10;제목 | 링크&#10;또는 링크만"></textarea>' +
      '<span class="help">제목을 비우면 드라이브 자료·PDF처럼 자동으로 이름을 붙입니다.</span></div>';
    html += '<div class="field"><label for="fTags">태그 (선택)</label>' +
      '<input type="text" id="fTags" placeholder="쉼표로 구분, 예: 1단원, 복습" value="' + R.esc(it ? (it.tags || []).join(', ') : '') + '"></div>';
    html += '<div class="sheet-actions">' +
      '<button type="button" class="btn" data-act="close-sheet">취소</button>' +
      '<button type="button" class="btn primary" data-act="save-form">' + (mode === 'edit' ? '저장' : '넣기') + '</button>' +
    '</div></div>';

    openSheet(mode === 'edit' ? '자료 수정' : '자료 넣기', html);
  }

  function currentKind() {
    var el = $('input[name="fKind"]:checked');
    if (el) return el.value;
    if (ui.editing) {
      var it = findItem(ui.editing.id);
      if (it) return it.kind;
    }
    return 'pdf';
  }

  function saveForm() {
    var mode = ui.editing ? 'edit' : 'add';
    var kind = currentKind();
    var title = ($('#fTitle') ? $('#fTitle').value : '').trim();
    var cat = $('#fCat').value;
    var sub = $('#fSub').value;
    var tags = $('#fTags') ? $('#fTags').value : '';
    var url = $('#fUrl') ? $('#fUrl').value.trim() : '';
    var text = $('#fText') ? $('#fText').value : '';

    if (kind === 'bulk') {
      var lines = ($('#fBulk') ? $('#fBulk').value : '').split(/\r?\n/);
      var n = 0;
      for (var i = 0; i < lines.length; i++) {
        var line = lines[i].trim();
        if (!line) continue;
        var t = '', u = line;
        var bar = line.indexOf('|');
        if (bar > 0) { t = line.slice(0, bar).trim(); u = line.slice(bar + 1).trim(); }
        var d = R.parseDrive(u);
        var auto = d && d.kind === 'folder' ? '드라이브 폴더' : d && d.kind === 'webpdf' ? 'PDF' : '자료';
        state.items.push(R.normItem({
          cat: cat, sub: sub, kind: (d && (d.kind === 'file' || d.kind === 'webpdf')) ? 'pdf' : 'link',
          title: t || (auto + ' ' + (n + 1)), url: u, tags: tags
        }));
        n++;
      }
      if (!n) { toast('링크를 한 줄에 하나씩 넣어 주세요.'); return; }
      if (!saveOrWarn()) return;
      closeSheet();
      toast(n + '개를 넣었어요');
      render();
      return;
    }

    if (!title) {
      if (kind === 'pdf' && !url) { toast('제목이나 드라이브 주소를 넣어 주세요.'); return; }
      if (kind === 'link' && !url) { toast('주소를 넣어 주세요.'); return; }
      if (kind !== 'pdf' && kind !== 'link') { toast('제목을 넣어 주세요.'); return; }
    }
    if ((kind === 'pdf' || kind === 'link') && !url) { toast('주소를 넣어 주세요.'); return; }
    if (kind === 'note' && !text.trim() && !title) { toast('제목이나 내용을 넣어 주세요.'); return; }

    if (mode === 'edit') {
      var it = findItem(ui.editing.id);
      if (!it) return;
      var d = url ? R.parseDrive(url) : null;
      it.kind = kind;
      it.title = title || it.title;
      it.cat = cat;
      it.sub = sub;
      it.url = url;
      it.driveId = d && d.provider === 'drive' ? d.id : '';
      it.text = text;
      it.tags = R.normTags(tags);
      it.updated = R.nowStamp();
      R.ensureChecks(it);
      if (!saveOrWarn()) return;
      closeSheet();
      toast('수정했어요');
      render();
      openDetail(it.id);
      return;
    }

    var item = R.normItem({
      cat: cat, sub: sub, kind: kind, title: title || (kind === 'pdf' ? '드라이브 자료' : '새 노트'),
      url: url, text: text, tags: tags
    });
    state.items.push(item);
    if (!saveOrWarn()) return;
    closeSheet();
    toast('넣었어요');
    render();
  }

  /* ── 구글 드라이브 양방향 동기화 ─────────
     콘텐츠 폴더의 PDF 목록은 받아 오고, 노트·체크리스트·완료·인쇄·즐겨찾기 표시·최근에 연 시각은
     같은 폴더에 저장되는 _study_archive_state.json 과 주고받는다.
     주소와 비밀 암호는 이 기기 브라우저에만 있고, 드라이브에는 기록만 간다. */

  function readSyncInputs() {
    var s = state.sync;
    if ($('#sFolder')) s.folder = $('#sFolder').value.trim();
    if ($('#sUrl')) s.url = $('#sUrl').value.trim();
    if ($('#sToken')) s.token = $('#sToken').value.trim();
    if ($('#sAuto')) s.auto = $('#sAuto').checked;
    return s;
  }

  function syncReady() {
    var s = state.sync;
    return !!(s.url && s.folder);
  }

  function fmtSyncTime(iso) {
    var m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return '';
    if (R.todayStr() === m[1] + '-' + m[2] + '-' + m[3]) return '오늘 ' + m[4] + ':' + m[5];
    return Number(m[2]) + '/' + Number(m[3]) + ' ' + m[4] + ':' + m[5];
  }

  function syncStatusText() {
    var s = state.sync;
    if (!syncReady()) return '연결 안 됨';
    if (syncState.busy) return '동기화 중…';
    if (syncState.status === 'error') return '오프라인/오류';
    if (!s.token) return '연결됨 · 비밀 암호 필요';
    var t = syncState.lastSyncAt || s.lastSync;
    return '연결됨' + (t ? ' · 마지막 저장 ' + fmtSyncTime(t) : '');
  }

  function updateSyncBadge() {
    var el = $('#syncBadge');
    if (!el) return;
    if (!syncReady()) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.className = 'sync-badge ' + (syncState.busy ? 'busy' : (syncState.status === 'error' ? 'error' : 'on'));
    el.textContent = '☁️ ' + (syncState.busy ? '동기화 중' : (syncState.status === 'error' ? '드라이브 오류' : '드라이브 저장'));
    el.title = syncStatusText();
  }

  function refreshSyncPanel() {
    var pill = $('#syncStatus');
    if (pill) {
      pill.className = 'sync-status ' + (!syncReady() ? '' : syncState.busy ? 'busy' : syncState.status === 'error' ? 'error' : 'on');
      pill.textContent = syncStatusText();
    }
    updateSyncBadge();
  }

  function syncStart() { syncState.busy = true; refreshSyncPanel(); }
  function syncEnd() { syncState.busy = false; refreshSyncPanel(); }

  function syncMarkOk() {
    syncState.status = 'ok';
    syncState.lastError = '';
    syncState.lastSyncAt = R.nowStamp();
    state.sync.lastSync = syncState.lastSyncAt;
    refreshSyncPanel();
  }

  function failText(code, message) {
    if (code === 'pin') return '비밀 암호가 맞지 않아요. 스크립트의 ACCESS_WORD 와 똑같이 적어 주세요.';
    if (code === 'setup') return "스크립트 맨 위 ACCESS_WORD 의 '여기에_비밀번호_입력'을 나만 아는 단어로 바꾸고, 같은 단어를 비밀 암호에 넣어 주세요.";
    if (code === 'folder') return message || '콘텐츠 폴더 주소를 확인해 주세요.';
    if (code === 'busy') return message || '잠시 뒤 다시 저장해 주세요.';
    if (code === 'size') return '소감 사진이 많아 저장할 내용이 커요. 사진 몇 장을 지우고 다시 저장해 주세요.';
    return message || '드라이브와 연결하지 못했어요.';
  }

  function syncFail(code, message, silent) {
    syncState.status = 'error';
    syncState.lastError = message || '';
    refreshSyncPanel();
    if (!silent) {
      syncOut('⚠️ ' + R.esc(failText(code, message)), 'warn');
      toast(code === 'pin' ? '비밀 암호가 맞지 않아요' : '동기화하지 못했어요');
    }
  }

  function jsonp(url) {
    return new Promise(function (resolve, reject) {
      var name = 'sa_cb_' + Math.random().toString(36).slice(2);
      var script = document.createElement('script');
      var timer = hasTimer ? setTimeout(function () { done(); reject(new Error('시간이 너무 오래 걸려요')); }, 25000) : 0;
      function done() {
        if (timer) clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[name] = function (data) { done(); resolve(data); };
      script.onerror = function () { done(); reject(new Error('주소를 열 수 없어요')); };
      script.src = url + (url.indexOf('?') < 0 ? '?' : '&') + 'callback=' + name;
      document.body.appendChild(script);
    });
  }

  function fetchIndex(url, useJsonp) {
    if (useJsonp || typeof fetch !== 'function') return jsonp(url);
    return fetch(url, { cache: 'no-store', redirect: 'follow' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }

  // text/plain 으로 보내면 사전 요청(preflight)이 없어 앱스 스크립트로 바로 간다
  function postJson(url, body) {
    if (typeof fetch !== 'function') return Promise.reject(new Error('보낼 수 없어요'));
    var opts = { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body };
    return fetch(url, opts).then(function (res) {
      return res.text();
    }).then(function (text) {
      try { return JSON.parse(String(text || '')); }
      catch (e) { return { ok: true, unreadable: true }; }
    }).catch(function (err) {
      // 답을 읽지 못하는 경우(no-cors)라도 드라이브에는 저장됐을 수 있다.
      // 같은 내용을 통째로 덮어쓰는 방식이라 두 번 저장돼도 결과는 같다.
      return fetch(url, {
        method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body
      }).then(function () {
        return { ok: true, unreadable: true };
      }).catch(function () { throw err; });
    });
  }

  function syncOut(html, cls) {
    var el = $('#syncOut');
    if (el) el.innerHTML = '<div class="notice ' + (cls || 'soft') + '">' + html + '</div>';
  }

  // 드라이브에서 파일 목록과 저장된 상태를 한 번에 받아 이 기기 기록과 맞춘다
  function syncPull(silent) {
    if (!syncReady()) {
      if (!silent) syncOut('웹 앱 주소와 콘텐츠 폴더 주소를 먼저 넣어 주세요.', 'warn');
      return Promise.resolve(false);
    }
    if (syncState.busy) return Promise.resolve(false);
    var s = state.sync;
    var url = R.syncPullUrl(s, Date.now());
    var before = { localUpdatedAt: String(state.updatedAt || ''), localCount: state.items.length };
    syncStart();
    if (!silent) toast('드라이브와 맞추는 중…');

    return fetchIndex(url, false).catch(function () {
      // 브라우저가 막으면(cors) 스크립트 방식으로 한 번 더
      return fetchIndex(url, true);
    }).then(function (raw) {
      syncEnd();
      var res = R.parseSyncResponse(raw);
      if (!res.ok) { syncFail(res.code, res.message, silent); return false; }

      var merged = R.mergeSync(state.items, res.items, res.driveItems, {
        localUpdatedAt: before.localUpdatedAt,
        remoteUpdatedAt: res.updatedAt,
        rootName: res.folder ? res.folder.name : ''
      });
      syncState.applying = true;
      state.items = merged.items;
      if (merged.remoteNewer && res.updatedAt) state.updatedAt = res.updatedAt;
      persist();
      syncState.applying = false;
      syncMarkOk();
      persist();
      render(true);

      var bits = [];
      if (merged.added) bits.push('새 자료 ' + merged.added);
      if (merged.kept) bits.push('그대로 ' + merged.kept);
      if (merged.removed) bits.push('정리 ' + merged.removed);
      if (merged.unmapped) bits.push('기타로 둔 자료 ' + merged.unmapped);
      var name = res.folder ? res.folder.name : '콘텐츠';
      if (!silent) {
        syncOut('<b>' + R.esc(name) + '</b> 폴더에서 파일 ' + res.driveItems.length + '개를 맞췄어요' +
          (bits.length ? '<br>' + R.esc(bits.join(' · ')) : '') +
          (res.hasState ? '' : '<br>드라이브에 저장된 노트가 아직 없어요. 이 기기 기록을 올려 둘게요.'), 'ok');
        toast(res.hasState ? '드라이브와 맞췄어요' : '연결됐어요. 이 기기 기록을 드라이브에 올려 둘게요');
      }

      var remoteEmpty = !res.hasState;
      var localNewer = !!before.localUpdatedAt && String(before.localUpdatedAt) > String(res.updatedAt || '');
      var needPush = remoteEmpty ? state.items.length > 0 : (localNewer || merged.changed > 0);
      if (needPush && state.sync.auto && state.sync.token) {
        syncPush(true);
      } else {
        refreshSyncPanel();
        if (!silent && !state.sync.token) syncOut('읽기는 됐어요. 노트·표시를 저장하려면 <b>비밀 암호</b>를 넣어 주세요.', 'warn');
      }
      return true;
    }).catch(function (err) {
      syncEnd();
      var msg = err && err.message ? err.message : '';
      syncFail('', msg === '시간이 너무 오래 걸려요' ? '응답이 너무 늦어요. 잠시 뒤 다시 시도해 주세요.'
        : '드라이브에 연결하지 못했어요. 웹 앱 주소와 배포 설정(액세스: 모든 사용자)을 확인해 주세요.', silent);
      return false;
    });
  }

  // 이 기기의 기록을 드라이브의 _study_archive_state.json 에 저장한다
  function syncPush(silent) {
    if (!syncReady()) {
      if (!silent) syncOut('웹 앱 주소와 콘텐츠 폴더 주소를 먼저 넣어 주세요.', 'warn');
      return Promise.resolve(false);
    }
    if (!state.sync.token) {
      syncFail('setup', '', silent);
      return Promise.resolve(false);
    }
    if (syncState.busy) {
      // 방금 저장이 끝나기 전에 또 바뀌었으면 조금 뒤 다시 보낸다
      if (silent && hasTimer) {
        if (syncState.timer) clearTimeout(syncState.timer);
        syncState.timer = setTimeout(function () { syncState.timer = 0; syncPush(true); }, SYNC_DEBOUNCE);
      }
      return Promise.resolve(false);
    }
    var body = R.syncPushBody(state.sync, R.buildSyncState(state));
    if (body.length > R.LIMITS.MAX_SYNC_CHARS) {
      syncFail('size', '', silent);
      if (!silent) toast('사진이 많아 저장할 내용이 너무 커요');
      return Promise.resolve(false);
    }
    syncStart();
    return postJson(state.sync.url, body).then(function (raw) {
      syncEnd();
      var res = R.parseSyncResponse(raw);
      if (!res.ok) { syncFail(res.code, res.message, silent); return false; }
      syncMarkOk();
      persist();
      if (!silent) {
        var unreadable = !!(raw && raw.unreadable);
        syncOut('✅ 드라이브에 저장했어요 · 자료 ' + state.items.length + '개' +
          (unreadable ? '<br><span class="tiny">답은 읽지 못했지만 저장됐을 거예요. 잠시 뒤 다시 열어 확인해 주세요.</span>' : ''), 'ok');
        toast('드라이브에 저장했어요');
      }
      return true;
    }).catch(function () {
      syncEnd();
      syncFail('', '드라이브에 저장하지 못했어요. 인터넷 연결을 확인해 주세요.', silent);
      return false;
    });
  }

  // 기록이 바뀌면 잠깐(0.8초) 모았다가 한 번만 보낸다
  function schedulePush() {
    if (syncState.applying) return;
    var s = state.sync;
    if (!s.auto || !syncReady() || !s.token) return;
    if (!hasTimer) return;
    if (syncState.timer) clearTimeout(syncState.timer);
    syncState.timer = setTimeout(function () {
      syncState.timer = 0;
      syncPush(true);
    }, SYNC_DEBOUNCE);
  }

  function syncConnect() {
    readSyncInputs();
    if (!state.sync.url) {
      syncOut('웹 앱 주소를 먼저 넣어 주세요. 아래 순서를 펼쳐 보시면 5분이면 만들 수 있어요.', 'warn');
      return;
    }
    if (!state.sync.folder) { syncOut('콘텐츠 폴더 주소를 넣어 주세요.', 'warn'); return; }
    if (!state.sync.token) {
      syncOut('스크립트의 ACCESS_WORD 와 같은 <b>비밀 암호</b>를 넣어야 노트·표시를 저장할 수 있어요.', 'warn');
      return;
    }
    persist();
    syncOut('연결을 확인하는 중…', 'soft');
    syncPull(false);
  }

  function syncDisconnect() {
    if (!window.confirm('이 기기에서 드라이브 연결을 끊을까요? 드라이브에 저장된 노트는 그대로 남아 있어요.')) return;
    var s = state.sync;
    s.url = ''; s.folder = ''; s.token = ''; s.auto = false; s.lastSync = ''; s.status = '';
    syncState.status = 'off';
    syncState.lastSyncAt = '';
    persist();
    render();
    toast('연결을 해제했어요');
  }

  /* ── 화면 그리기 ───────────────────────── */
  function render(keepScroll) {
    var top = window.pageYOffset || 0;
    var rt = route();
    var view = $('#view');
    if (!view) return;
    var html = '';
    if (rt.view === 'home') html = viewHome();
    else if (rt.view === 'cat') html = viewCat(rt);
    else if (rt.view === 'search') html = viewSearch();
    else if (rt.view === 'fav') html = viewFav();
    else if (rt.view === 'guide') html = viewGuide();
    else if (rt.view === 'guide-article') html = viewGuideArticle(rt);
    else if (rt.view === 'settings') html = viewSettings();
    view.innerHTML = html;

    $$('.top-nav a, .bottom-nav a').forEach(function (a) {
      var tab = a.getAttribute('data-tab');
      var on = (tab === 'home' && rt.view === 'home') ||
        (tab === 'home' && rt.view === 'cat') ||
        (tab === 'search' && rt.view === 'search') ||
        (tab === 'fav' && rt.view === 'fav') ||
        (tab === 'guide' && (rt.view === 'guide' || rt.view === 'guide-article')) ||
        (tab === 'settings' && rt.view === 'settings');
      if (on) a.classList.add('active'); else a.classList.remove('active');
    });

    if (rt.view === 'search') {
      var si = $('#searchInput');
      if (si && document.activeElement !== si) si.value = ui.q;
    }
    if (keepScroll) window.scrollTo(0, top); else window.scrollTo(0, 0);
    refreshSyncPanel();
  }

  /* ── 사건 처리 ────────────────────────── */
  function onFlag(id, flag) {
    var it = findItem(id);
    if (!it) return;
    it[flag] = !it[flag];
    it.updated = R.nowStamp();
    saveOrWarn();
    if (ui.sheetItem === id && !$('#sheetBackdrop').hidden) {
      openSheet(it.title, detailHtml(it));
    }
    render(true);
  }

  function onClick(e) {
    var t = e.target;
    var btn = t && t.closest ? t.closest('[data-act]') : null;
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    var id = btn.getAttribute('data-id');

    if (act === 'open') { e.preventDefault(); openDetail(id); return; }
    if (act === 'flag') { e.preventDefault(); onFlag(id, btn.getAttribute('data-flag')); return; }
    if (act === 'add') {
      e.preventDefault();
      openForm({ mode: 'add', cat: btn.getAttribute('data-cat'), sub: btn.getAttribute('data-sub') || '' });
      return;
    }
    if (act === 'edit') { e.preventDefault(); closeSheet(); openForm({ mode: 'edit', id: id }); return; }
    if (act === 'del') {
      e.preventDefault();
      var it = findItem(id);
      if (!it) return;
      if (!window.confirm('“' + it.title + '”을(를) 지울까요? 드라이브의 원본 파일은 지워지지 않습니다.')) return;
      state.items = state.items.filter(function (x) { return x.id !== id; });
      saveOrWarn();
      closeSheet();
      toast('지웠어요');
      render();
      return;
    }
    if (act === 'check') {
      e.preventDefault();
      var item = findItem(id);
      if (!item) return;
      R.toggleCheck(item, Number(btn.getAttribute('data-idx')));
      saveOrWarn();
      openSheet(item.title, detailHtml(item), true);
      render(true);
      return;
    }
    if (act === 'close-sheet') { e.preventDefault(); closeSheet(); return; }
    if (act === 'talk-add') { e.preventDefault(); addTalk(id); return; }
    if (act === 'talk-pick') {
      e.preventDefault();
      var fi = $('#talkFile');
      if (fi) fi.click();
      return;
    }
    if (act === 'talk-img-del') {
      e.preventDefault();
      ui.pending.splice(Number(btn.getAttribute('data-idx')), 1);
      refreshTalkThumbs();
      return;
    }
    if (act === 'talk-edit') {
      e.preventDefault();
      ui.talkEdit = btn.getAttribute('data-cid');
      ui.pending = [];
      var cur = findItem(id);
      if (cur) openSheet(cur.title, detailHtml(cur), true);
      var ta = $('#talkText');
      if (ta) ta.focus();
      return;
    }
    if (act === 'talk-cancel') {
      e.preventDefault();
      ui.talkEdit = null;
      var cur2 = findItem(id || ui.sheetItem);
      if (cur2) openSheet(cur2.title, detailHtml(cur2), true);
      return;
    }
    if (act === 'talk-del') {
      e.preventDefault();
      var item3 = findItem(id);
      var cid = btn.getAttribute('data-cid');
      if (!item3) return;
      if (!window.confirm('이 소감을 지울까요? 붙인 사진도 함께 사라집니다.')) return;
      R.delComment(item3, cid);
      if (ui.talkEdit === cid) ui.talkEdit = null;
      saveOrWarn();
      openSheet(item3.title, detailHtml(item3), true);
      render(true);
      toast('지웠어요');
      return;
    }
    if (act === 'zoom') {
      e.preventDefault();
      openLightbox(id, btn.getAttribute('data-cid'), btn.getAttribute('data-idx'));
      return;
    }
    if (act === 'lightbox-close') { e.preventDefault(); closeLightbox(); return; }

    /* 📖 영어 가이드 */
    if (act === 'guide-import') {
      e.preventDefault();
      var gf = $('#guideFile');
      if (gf) gf.click();
      return;
    }
    if (act === 'guide-export') { e.preventDefault(); exportGuide(); return; }
    if (act === 'g-font') { e.preventDefault(); guideFontStep(Number(btn.getAttribute('data-delta')) || 0); return; }
    if (act === 'g-talk-add') { e.preventDefault(); gAddTalk(btn.getAttribute('data-aid')); return; }
    if (act === 'g-talk-pick') {
      e.preventDefault();
      var gfi = $('#gTalkFile');
      if (gfi) gfi.click();
      return;
    }
    if (act === 'g-talk-img-del') {
      e.preventDefault();
      gui.pending.splice(Number(btn.getAttribute('data-idx')), 1);
      refreshGPending();
      return;
    }
    if (act === 'g-talk-edit') {
      e.preventDefault();
      gui.edit = btn.getAttribute('data-cid');
      gui.pending = [];
      render(true);
      var gta = $('#gTalkText');
      if (gta) { gta.focus(); gta.scrollIntoView({ block: 'center' }); }
      return;
    }
    if (act === 'g-talk-cancel') {
      e.preventDefault();
      gui.edit = null;
      render(true);
      return;
    }
    if (act === 'g-talk-del') {
      e.preventDefault();
      var gaid = btn.getAttribute('data-aid');
      var gcid = btn.getAttribute('data-cid');
      if (!window.confirm('이 소감을 지울까요? 붙인 사진도 함께 사라집니다.')) return;
      R.guideDelComment(guide, gaid, gcid);
      if (gui.edit === gcid) gui.edit = null;
      R.saveGuide(guide);
      render(true);
      toast('지웠어요');
      return;
    }
    if (act === 'g-zoom') {
      e.preventDefault();
      openGuideLightbox(btn.getAttribute('data-aid'), btn.getAttribute('data-cid'), btn.getAttribute('data-idx'));
      return;
    }

    if (act === 'save-form') { e.preventDefault(); saveForm(); return; }
    if (act === 'go') { e.preventDefault(); closeSheet(); navigate(btn.getAttribute('data-href')); return; }
    if (act === 'sync-connect') { e.preventDefault(); syncConnect(); return; }
    if (act === 'sync-push') { e.preventDefault(); readSyncInputs(); persist(); syncPush(false); return; }
    if (act === 'sync-off') { e.preventDefault(); syncDisconnect(); return; }
    if (act === 'copy-script') {
      e.preventDefault();
      var link = btn.getAttribute('data-copy') || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () { toast('주소를 복사했어요'); }, function () { toast(link); });
      } else {
        toast(link);
      }
      return;
    }
    if (act === 'export') {
      e.preventDefault();
      var data = R.exportObject(state);
      download('study-archive-' + stamp() + '.json', JSON.stringify(data, null, 2), 'application/json');
      toast('파일로 내려받았어요');
      return;
    }
    if (act === 'import-pick') {
      e.preventDefault();
      var f = $('#importFile');
      if (f) f.click();
      return;
    }
    if (act === 'demo') {
      e.preventDefault();
      var have = {};
      state.items.forEach(function (x) { have[x.id] = true; });
      var added = 0;
      R.demoItems().forEach(function (x) { if (!have[x.id]) { state.items.push(x); added++; } });
      saveOrWarn();
      toast(added ? '예시 자료 ' + added + '개를 넣었어요' : '이미 예시 자료가 있어요');
      render();
      return;
    }
    if (act === 'reset') {
      e.preventDefault();
      if (!window.confirm('이 기기에 저장된 자료·노트·완료 표시를 모두 지웁니다. 계속할까요?')) return;
      if (!window.confirm('정말 모두 지울까요? 되돌릴 수 없어요. (드라이브 원본은 그대로입니다)')) return;
      state = R.emptyState();
      saveOrWarn();
      toast('모두 지웠어요');
      render();
      return;
    }
  }

  function onChange(e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'talkFile') {
      var files = t.files ? Array.prototype.slice.call(t.files) : [];
      if (!files.length) return;
      var left = files.length, ok = 0, room = R.LIMITS.MAX_IMAGES_PER_COMMENT - ui.pending.length;
      toast('사진을 줄이는 중…');
      for (var fi = 0; fi < files.length; fi++) {
        (function (file) {
          shrinkImage(file, function (url) {
            if (url && ui.pending.length < R.LIMITS.MAX_IMAGES_PER_COMMENT) { ui.pending.push(url); ok++; }
            left--;
            if (left > 0) return;
            refreshTalkThumbs();
            toast(ok ? '사진 ' + ok + '장을 넣었어요' : (room <= 0 ? '사진은 소감 하나에 ' + R.LIMITS.MAX_IMAGES_PER_COMMENT + '장까지 넣을 수 있어요' : '사진을 넣지 못했어요'));
          });
        })(files[fi]);
      }
      return;
    }
    if (t.id === 'guideFile') {
      var gfile = t.files && t.files[0];
      if (gfile) importGuideFile(gfile);
      t.value = '';
      return;
    }
    if (t.id === 'gTalkFile') {
      var gfiles = t.files ? Array.prototype.slice.call(t.files) : [];
      if (gfiles.length) addGuidePhotos(gfiles);
      t.value = '';
      return;
    }
    if (t.id === 'sortSel') {
      ui.sort = t.value;
      var rt = route();
      if (rt.view === 'search') {
        var box = $('#searchResults');
        if (box) box.innerHTML = searchResultsHtml();
      } else {
        render();
      }
      return;
    }
    if (t.id === 'fCat') {
      var sub = $('#fSub');
      if (sub) sub.innerHTML = subOptions(t.value, '');
      return;
    }
    if (t.name === 'fKind') {
      var kind = t.value;
      var uf = $('#urlField'), tf = $('#textField'), bf = $('#bulkField');
      if (uf) uf.hidden = !(kind === 'pdf' || kind === 'link');
      if (tf) tf.hidden = !(kind === 'note' || kind === 'checklist');
      if (bf) bf.hidden = kind !== 'bulk';
      return;
    }
    if (t.id === 'importFile') {
      var file = t.files && t.files[0];
      if (!file) return;
      var mode = $('#importMode') ? $('#importMode').value : 'merge';
      var reader = new FileReader();
      reader.onload = function () {
        var data;
        try { data = JSON.parse(String(reader.result)); } catch (err) { toast('파일을 읽지 못했어요'); return; }
        var res = R.importObject(state.items, data, mode);
        if (!res) { toast('이 앱의 백업 파일이 아니에요'); return; }
        state.items = res.items;
        saveOrWarn();
        toast(mode === 'replace' ? '가져왔어요 (' + res.added + '개)' : '더했어요 (' + res.added + '개, 건너뜀 ' + res.skipped + ')');
        render();
      };
      reader.readAsText(file);
      return;
    }
    if (t.id === 'sAuto') {
      readSyncInputs();
      saveOrWarn();
      return;
    }
  }

  function onInput(e) {
    var t = e.target;
    if (!t) return;
    if (t.id === 'searchInput') {
      ui.q = t.value;
      var box = $('#searchResults');
      if (box) box.innerHTML = searchResultsHtml();
      return;
    }
    if (t.id === 'homeSearch') {
      ui.q = t.value;
      return;
    }
  }

  // 첫 화면 검색창을 누르면 바로 찾기 화면으로 넘어가 글자를 이어 칠 수 있게 한다
  function onFocusIn(e) {
    var t = e.target;
    if (t && t.id === 'homeSearch') {
      ui.q = t.value || '';
      navigate('#/search' + (ui.q ? '?q=' + encodeURIComponent(ui.q) : ''));
      setTimeout(function () { var si = $('#searchInput'); if (si) si.focus(); }, 40);
    }
  }

  function onKey(e) {
    var t = e.target;
    if (!t) return;
    if (e.key === 'Enter' && t.id === 'homeSearch') {
      ui.q = t.value;
      if (ui.q.trim()) navigate('#/search?q=' + encodeURIComponent(ui.q));
      return;
    }
    if (e.key === 'Escape') {
      var lb = $('#lightbox');
      if (lb && !lb.hidden) { closeLightbox(); return; }
      if (!$('#sheetBackdrop').hidden) closeSheet();
    }
  }

  function boot() {
    document.addEventListener('click', onClick);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('keydown', onKey);
    document.addEventListener('focusin', onFocusIn);
    var close = $('#sheetClose');
    if (close) close.addEventListener('click', closeSheet);
    var backdrop = $('#sheetBackdrop');
    if (backdrop) backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeSheet(); });
    var lb = $('#lightbox');
    if (lb) lb.addEventListener('click', function () { closeLightbox(); });

    window.addEventListener('hashchange', function () {
      var h = String(location.hash || '');
      if (h.indexOf('#/search') === 0 && h.indexOf('q=') < 0) ui.q = '';
      closeSheet();
      render();
    });

    render();

    if (state.sync.auto && syncReady() && hasTimer) {
      // 앱을 열면 조용히 드라이브와 맞춘다 (알림 없이)
      setTimeout(function () { syncPull(true); }, 800);
    } else {
      refreshSyncPanel();
    }
    window.addEventListener('online', function () {
      if (state.sync.auto && state.sync.token && syncReady()) syncPull(true);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
