/* app.js — 학습 자료실 화면과 조작 */
(function () {
  'use strict';

  var R = window.SA;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = R.load();
  var ui = { q: '', sort: 'recent', editing: null, sheetItem: null, busy: false };

  var CROSS_LINK = 'https://jamsusim.github.io/reading-portfolio/';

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

  function saveOrWarn() {
    if (!R.save(state)) {
      toast('저장 공간이 부족해 저장하지 못했어요. 사파리 일반 모드에서 다시 열어 주세요.');
      return false;
    }
    return true;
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
    if (parts[0] === 'settings') return { view: 'settings' };
    return { view: 'home' };
  }

  /* ── 공통 조각 ────────────────────────── */
  function itemIco(it) {
    if (it.kind === 'pdf') return 'PDF';
    return R.KIND_ICO[it.kind] || '자료';
  }

  function itemRow(it, showCat) {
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
    var tags = (it.tags || []).slice(0, 3).map(function (t) {
      return '<span class="tag">#' + R.esc(t) + '</span>';
    }).join('');
    return '' +
      '<article class="item' + (it.done ? ' done' : '') + '" data-id="' + R.esc(it.id) + '">' +
        '<button type="button" class="item-main" data-act="open" data-id="' + R.esc(it.id) + '">' +
          '<span class="item-ico ' + it.kind + '">' + itemIco(it) + '</span>' +
          '<span class="item-body">' +
            '<span class="item-title">' + R.esc(it.title) + '</span>' +
            '<span class="item-meta">' + R.esc(meta) + '</span>' +
            '<span class="item-tags">' + extra + tags + '</span>' +
          '</span>' +
        '</button>' +
        '<span class="item-flags">' +
          '<button type="button" class="flag done' + (it.done ? ' on' : '') + '" data-act="flag" data-flag="done" data-id="' + R.esc(it.id) + '" aria-pressed="' + (it.done ? 'true' : 'false') + '" title="완료·풀었음">✓</button>' +
          '<button type="button" class="flag print' + (it.printed ? ' on' : '') + '" data-act="flag" data-flag="printed" data-id="' + R.esc(it.id) + '" aria-pressed="' + (it.printed ? 'true' : 'false') + '" title="인쇄함">🖨</button>' +
          '<button type="button" class="flag fav' + (it.fav ? ' on' : '') + '" data-act="flag" data-flag="fav" data-id="' + R.esc(it.id) + '" aria-pressed="' + (it.fav ? 'true' : 'false') + '" title="즐겨찾기">' + (it.fav ? '★' : '☆') + '</button>' +
        '</span>' +
      '</article>';
  }

  function itemList(items, showCat) {
    if (!items.length) return '';
    var out = [];
    for (var i = 0; i < items.length; i++) out.push(itemRow(items[i], showCat));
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
      '<input type="search" id="homeSearch" placeholder="자료 이름·태그로 찾기 (예: 실천편, 연산)" value="' + R.esc(ui.q) + '" aria-label="자료 찾기">' +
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
      html += emptyBox('🔍', '자료 이름이나 태그를 쳐 보세요. 예: 실천편, 사고력, 인쇄');
    } else if (!items.length) {
      html += emptyBox('🤔', '“' + R.esc(ui.q) + '”에 맞는 자료가 없어요. 짧게 다시 쳐 보세요.');
    } else {
      html += itemList(items, true);
    }
    return html;
  }

  function viewSearch() {
    return '<div class="page-head"><div><h2>자료 찾기</h2><p>모든 과목의 자료를 한 번에 찾습니다.</p></div></div>' +
      '<div class="search-wrap" style="margin-bottom:12px">' +
        '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>' +
        '<input type="search" id="searchInput" placeholder="자료 이름·태그로 찾기" value="' + R.esc(ui.q) + '" aria-label="자료 찾기">' +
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

  /* ── 화면: 설정·백업 ───────────────────── */
  function viewSettings() {
    var st = R.stats(state.items);
    var s = state.sync;
    var statusText = s.lastSync ? '마지막 불러오기 ' + R.shortDate(s.lastSync) + ' ' + String(s.lastSync).slice(11, 16) : '아직 불러온 적 없음';
    var html = '<div class="page-head"><div><h2>설정·백업</h2><p>드라이브 연결과 자료 백업을 관리합니다.</p></div></div>';

    /* 1. 드라이브 자동 불러오기 */
    html += '<section class="card">' +
      '<div class="card-title"><h3>구글 드라이브에서 자동으로 불러오기</h3>' +
        '<span class="sync-status' + (s.url ? ' on' : '') + '">' + (s.url ? '연결됨' : '연결 안 함') + '</span></div>' +
      '<p class="small muted">내 드라이브의 자료실 폴더를 읽어서, 폴더 이름에 맞는 과목·소분류에 자동으로 넣어 줍니다. 파일은 드라이브에 그대로 있고, 앱은 목록만 받아 옵니다.</p>' +

      '<div class="form-grid" style="margin-top:12px">' +
        '<div class="field"><label for="sFolder">자료실 폴더 주소</label>' +
          '<input type="text" id="sFolder" placeholder="https://drive.google.com/drive/folders/…" value="' + R.esc(s.folder) + '">' +
          '<span class="help">드라이브에서 폴더를 열고 주소창의 주소를 그대로 붙여넣으세요.</span></div>' +
        '<div class="field"><label for="sUrl">웹 앱 주소 (아래 순서로 한 번만 만들어 두면 됩니다)</label>' +
          '<input type="text" id="sUrl" placeholder="https://script.google.com/macros/s/…/exec" value="' + R.esc(s.url) + '"></div>' +
        '<div class="field"><label for="sToken">비밀 단어 (선택)</label>' +
          '<input type="text" id="sToken" placeholder="스크립트에 넣은 단어와 같게" value="' + R.esc(s.token) + '">' +
          '<span class="help">스크립트의 ACCESS_WORD에 적은 글자를 여기에도 넣으면, 그 글자를 아는 요청만 응답합니다.</span></div>' +
        '<label class="switch-row"><input type="checkbox" id="sAuto"' + (s.auto ? ' checked' : '') + '> 앱을 열 때 자동으로 새로 불러오기</label>' +
      '</div>' +

      '<div class="row" style="margin-top:12px">' +
        '<button type="button" class="btn small primary" data-act="sync-save">설정 저장</button>' +
        '<button type="button" class="btn small" data-act="sync-test">연결 확인</button>' +
        '<button type="button" class="btn small" data-act="sync-now"' + (ui.busy ? ' disabled' : '') + '>지금 불러오기</button>' +
      '</div>' +
      '<p class="tiny muted" style="margin-top:8px">' + R.esc(statusText) + '</p>' +
      '<div id="syncOut" style="margin-top:10px"></div>' +

      '<details class="howto"><summary>웹 앱 만드는 순서 (5분, 한 번만)</summary><ol>' +
        '<li>브라우저에서 <code>script.google.com</code>을 열고 <b>새 프로젝트</b>를 만듭니다. (자료가 있는 구글 계정으로 로그인)</li>' +
        '<li>편집기의 내용을 모두 지우고, <a href="https://github.com/jamsusim/Study-archive/blob/main/apps-script/drive-index.gs" target="_blank" rel="noopener">apps-script/drive-index.gs</a> 내용을 붙여넣고 저장합니다.</li>' +
        '<li>오른쪽 위 <b>배포 → 새 배포</b>, 유형은 <b>웹 앱</b>. 실행 계정은 <b>나</b>, 액세스는 <b>모든 사용자</b>로 두고 배포합니다.</li>' +
        '<li>나오는 <b>웹 앱 주소(…/exec)</b>를 위 칸에 붙여넣고, 폴더 주소도 함께 넣은 뒤 <b>지금 불러오기</b>를 누릅니다.</li>' +
        '<li>파일을 새로 올렸을 때는 다시 <b>지금 불러오기</b>만 누르면 됩니다.</li>' +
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
      '<p class="small muted">노트·체크리스트·완료 표시는 이 기기 브라우저에만 저장됩니다. 가끔 파일로 내려받아 두세요.</p>' +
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
      '<p class="small muted" style="margin-top:10px">노트·체크리스트·완료 표시는 이 기기 브라우저(localStorage)에만 저장되며 바깥으로 보내지 않습니다. 드라이브 연동 주소와 비밀 단어도 이 기기에만 남습니다.</p>' +
      '<div class="row" style="margin-top:12px"><a class="btn small" href="' + CROSS_LINK + '">← 독서·학습 포트폴리오로</a></div>' +
      '<p class="tiny muted" style="margin-top:10px">학습 자료실 · 1단계</p>' +
    '</section>';

    return html;
  }

  /* ── 상세 시트 ────────────────────────── */
  function findItem(id) {
    for (var i = 0; i < state.items.length; i++) if (state.items[i].id === id) return state.items[i];
    return null;
  }

  function detailHtml(it) {
    var embed = R.embedFor(it);
    var open = R.openFor(it);
    var html = '<div class="detail-head-tags">' +
      '<span class="tag cat">' + R.esc(R.catName(it.cat)) + '</span>' +
      '<span class="tag">' + R.esc(R.subName(it.cat, it.sub)) + '</span>' +
      '<span class="tag">' + R.esc(R.KIND_LABEL[it.kind] || '자료') + '</span>' +
      (it.done ? '<span class="tag done">완료</span>' : '') +
      (it.printed ? '<span class="tag print">인쇄함</span>' : '') +
    '</div>';

    if (embed) {
      html += '<div class="pdf-frame' + (it.kind === 'pdf' ? '' : ' folder') + '">' +
        '<iframe src="' + R.esc(embed) + '" title="' + R.esc(it.title) + ' 미리보기" loading="lazy" referrerpolicy="no-referrer"></iframe>' +
      '</div>' +
      '<div class="frame-note"><p>화면이 안 보이면 새 창에서 열어 주세요.</p>' +
        (open ? '<a class="btn small" href="' + R.esc(open) + '" target="_blank" rel="noopener">새 창에서 열기</a>' : '') +
      '</div>';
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
  }

  function openDetail(id) {
    var it = findItem(id);
    if (!it) return;
    it.openedAt = R.nowIso();
    saveOrWarn();
    ui.sheetItem = id;
    openSheet(it.title, detailHtml(it));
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
      it.updated = R.nowIso();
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

  /* ── 드라이브 불러오기 ─────────────────── */
  function readSyncInputs() {
    var s = state.sync;
    if ($('#sFolder')) s.folder = $('#sFolder').value.trim();
    if ($('#sUrl')) s.url = $('#sUrl').value.trim();
    if ($('#sToken')) s.token = $('#sToken').value.trim();
    if ($('#sAuto')) s.auto = $('#sAuto').checked;
    return s;
  }

  // 웹 앱 주소 만들기 (callback 이름은 JSONP 쪽에서 붙인다)
  function syncEndpoint() {
    var s = state.sync;
    var base = s.url;
    if (!base) return '';
    var ps = [];
    if (s.folder) ps.push('folder=' + encodeURIComponent(s.folder));
    if (s.token) ps.push('token=' + encodeURIComponent(s.token));
    ps.push('_=' + Date.now());
    return base + (base.indexOf('?') < 0 ? '?' : '&') + ps.join('&');
  }

  function jsonp(url) {
    return new Promise(function (resolve, reject) {
      var name = 'sa_cb_' + Math.random().toString(36).slice(2);
      var script = document.createElement('script');
      var timer = setTimeout(function () { done(); reject(new Error('시간이 너무 오래 걸려요')); }, 25000);
      function done() {
        clearTimeout(timer);
        try { delete window[name]; } catch (e) { window[name] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[name] = function (data) { done(); resolve(data); };
      script.onerror = function () { done(); reject(new Error('주소를 열 수 없어요')); };
      script.src = url + '&callback=' + name;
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

  function syncOut(html, cls) {
    var el = $('#syncOut');
    if (el) el.innerHTML = '<div class="notice ' + (cls || 'soft') + '">' + html + '</div>';
  }

  function runSync(opts) {
    opts = opts || {};
    readSyncInputs();
    if (!state.sync.url) {
      if (opts.silent) return;
      syncOut('웹 앱 주소를 먼저 넣어 주세요. 아래 순서를 펼쳐 보시면 5분이면 만들 수 있어요.', 'warn');
      return;
    }
    if (!state.sync.folder) {
      if (opts.silent) return;
      syncOut('자료실 폴더 주소를 넣어 주세요.', 'warn');
      return;
    }
    saveOrWarn();
    if (opts.silent !== true) toast('드라이브에서 목록을 불러오는 중…');
    ui.busy = true;

    var url = syncEndpoint();
    fetchIndex(url, false).catch(function () {
      // 브라우저가 막으면(cors) 스크립트 방식으로 한 번 더
      return fetchIndex(syncEndpoint(), true);
    }).then(function (data) {
      ui.busy = false;
      if (!data || data.ok === false) {
        throw new Error((data && data.error) || '응답을 이해하지 못했어요');
      }
      var files = data.files || [];
      if (!files.length) {
        syncOut('연결은 됐지만 폴더에 파일이 아직 없어요. PDF를 올린 뒤 다시 불러와 주세요.', 'soft');
        toast('연결됐어요. 폴더가 비어 있어요');
        return;
      }
      var res = R.mergeDrive(state.items, files);
      state.items = res.items;
      state.sync.lastSync = R.nowIso();
      saveOrWarn();
      var msg = files.length + '개를 불러왔어요 (새로 ' + res.added + ', 그대로 ' + res.kept + ')';
      if (res.removed) msg += ' · 사라진 자료 ' + res.removed + '개 정리';
      syncOut('<b>' + R.esc(data.folder ? data.folder.name : '자료실') + '</b>에서 ' + R.esc(msg) +
        (res.unmapped ? '<br>폴더 이름을 몰라 <b>기타</b>로 둔 자료 ' + res.unmapped + '개' : ''), 'ok');
      toast(msg);
      render();
    }).catch(function (err) {
      ui.busy = false;
      var msg = err && err.message ? err.message : '알 수 없는 오류';
      syncOut('불러오지 못했어요: ' + R.esc(msg) +
        '<br><span class="tiny">웹 앱을 <b>새 배포</b>로 만들었는지, 액세스가 <b>모든 사용자</b>인지 확인해 주세요.</span>', 'warn');
      toast('불러오지 못했어요');
    });
  }

  function testSync() {
    readSyncInputs();
    if (!state.sync.url) { syncOut('웹 앱 주소를 먼저 넣어 주세요.', 'warn'); return; }
    saveOrWarn();
    syncOut('연결을 확인하는 중…', 'soft');
    var url = syncEndpoint();
    fetchIndex(url, false).catch(function () {
      return fetchIndex(syncEndpoint(), true);
    }).then(function (data) {
      if (!data || data.ok === false) throw new Error((data && data.error) || '응답을 이해하지 못했어요');
      var files = data.files || [];
      syncOut('연결됐어요! ' + (data.folder ? '<b>' + R.esc(data.folder.name) + '</b> ' : '') + '파일 ' + files.length + '개를 찾았어요. “지금 불러오기”를 누르면 목록에 넣습니다.', 'ok');
    }).catch(function (err) {
      syncOut('연결하지 못했어요: ' + R.esc(err && err.message ? err.message : '오류'), 'warn');
    });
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
    else if (rt.view === 'settings') html = viewSettings();
    view.innerHTML = html;

    $$('.top-nav a, .bottom-nav a').forEach(function (a) {
      var tab = a.getAttribute('data-tab');
      var on = (tab === 'home' && rt.view === 'home') ||
        (tab === 'home' && rt.view === 'cat') ||
        (tab === 'search' && rt.view === 'search') ||
        (tab === 'fav' && rt.view === 'fav') ||
        (tab === 'settings' && rt.view === 'settings');
      if (on) a.classList.add('active'); else a.classList.remove('active');
    });

    if (rt.view === 'search') {
      var si = $('#searchInput');
      if (si && document.activeElement !== si) si.value = ui.q;
    }
    if (keepScroll) window.scrollTo(0, top); else window.scrollTo(0, 0);
  }

  /* ── 사건 처리 ────────────────────────── */
  function onFlag(id, flag) {
    var it = findItem(id);
    if (!it) return;
    it[flag] = !it[flag];
    it.updated = R.nowIso();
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
    if (act === 'save-form') { e.preventDefault(); saveForm(); return; }
    if (act === 'go') { e.preventDefault(); closeSheet(); navigate(btn.getAttribute('data-href')); return; }
    if (act === 'sync-save') {
      e.preventDefault();
      readSyncInputs();
      if (saveOrWarn()) { toast('설정을 저장했어요'); render(); }
      return;
    }
    if (act === 'sync-test') { e.preventDefault(); testSync(); return; }
    if (act === 'sync-now') { e.preventDefault(); runSync({}); return; }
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
    if (e.key === 'Escape' && !$('#sheetBackdrop').hidden) closeSheet();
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

    window.addEventListener('hashchange', function () {
      var h = String(location.hash || '');
      if (h.indexOf('#/search') === 0 && h.indexOf('q=') < 0) ui.q = '';
      closeSheet();
      render();
    });

    render();

    if (state.sync.auto && state.sync.url && state.sync.folder) {
      setTimeout(function () { runSync({ silent: true }); }, 800);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
