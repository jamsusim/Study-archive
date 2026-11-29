/* lib.js — 자료실 데이터·검색·드라이브 링크 처리 (외부 라이브러리 없음)
   이 파일에는 개인 자료나 드라이브 주소가 들어 있지 않습니다.
   모든 목록은 사용자가 앱에서 넣거나, 사용자가 연결한 자기 드라이브에서 받아 옵니다. */
(function (global) {
  'use strict';

  var STORE_KEY = 'studyArchive.v1';
  var SCHEMA = 1;
  var APP_ID = 'study-archive';

  /* ── 대분류 · 소분류 ─────────────────── */
  var CATS = [
    {
      id: 'en', name: '영어', emoji: '🗣️', color: '#5E8C74', soft: '#E8F1EB',
      desc: '입문부터 중고급까지 영어 자료',
      subs: [
        { id: 'intro', name: '입문편', alias: ['입문'] },
        { id: 'prac', name: '실천편', alias: ['실천'] },
        { id: 'preschool', name: '프리스쿨영어', alias: ['프리스쿨'] },
        { id: 'gbasic', name: '왕초보 꼼꼼가이드', alias: ['왕초보꼼꼼가이드', '왕초보'] },
        { id: 'gadv', name: '중고급 꼼꼼가이드', alias: ['중고급꼼꼼가이드', '중고급'] }
      ]
    },
    {
      id: 'math', name: '수학', emoji: '🧮', color: '#5A7FA8', soft: '#E7EEF7',
      desc: '수학 입문·실천·사고력·교육과정',
      subs: [
        { id: 'mintro', name: '수학 입문편', alias: ['수학입문'] },
        { id: 'mprac', name: '수학 실천편', alias: ['수학실천'] },
        { id: 'calcgeo', name: '연산·도형', alias: ['연산도형'] },
        { id: 'think', name: '사고력', alias: [] },
        { id: 'mcurri', name: '수학 교육과정', alias: ['수학교육과정', '교육과정'] }
      ]
    },
    {
      id: 'kss', name: '국사과', emoji: '📖', color: '#B9863F', soft: '#FBF0D6',
      desc: '국어·교과서 수록도서·사회·과학',
      subs: [
        { id: 'kguide', name: '국어 꼼꼼가이드', alias: ['국어꼼꼼가이드', '국어'] },
        { id: 'textbook', name: '교과서 수록도서', alias: ['교과서수록도서', '수록도서'] },
        { id: 'social', name: '사회', alias: [] },
        { id: 'science', name: '과학', alias: [] }
      ]
    },
    {
      id: 'calc', name: '연산', emoji: '✏️', color: '#8E6FA8', soft: '#F1EBF7',
      desc: '진단테스트부터 학년별·영역별 연산',
      subs: [
        { id: 'diag', name: '진단테스트', alias: ['진단'] },
        { id: 'grade', name: '학년별연산', alias: ['학년별'] },
        { id: 'area', name: '영역별연산', alias: ['영역별'] },
        { id: 'geo', name: '초등도형', alias: ['초등수학', '도형'] },
        { id: 'answer', name: '정답', alias: ['답지', '정답지'] }
      ]
    },
    {
      id: 'print', name: '프린트센터', emoji: '🖨️', color: '#6E9AA8', soft: '#E8F2F4',
      desc: '계획표·양식과 과목별 출력 자료',
      subs: [
        { id: 'plan', name: '계획표·양식', alias: ['계획표양식', '계획표', '양식'] },
        { id: 'kor', name: '국어', alias: [] },
        { id: 'eng', name: '영어', alias: [] },
        { id: 'math', name: '수학', alias: [] },
        { id: 'hanja', name: '한자', alias: [] },
        { id: 'ssm', name: '사회·과학·음악', alias: ['사회과학음악'] }
      ]
    },
    {
      // 드라이브에서 분류를 못 찾은 자료가 있을 때만 화면에 나타난다
      id: 'etc', name: '기타', emoji: '🗂️', color: '#A79B8F', soft: '#F2EDE7',
      desc: '분류를 정하지 않은 자료', hidden: true,
      subs: [{ id: 'uncat', name: '미분류', alias: [] }]
    }
  ];

  var KIND_LABEL = { pdf: 'PDF·드라이브', note: '노트', link: '링크', checklist: '체크리스트' };
  var KIND_ICO = { pdf: 'PDF', note: '노트', link: '링크', checklist: '체크' };

  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function catById(id) { return byId(CATS, id); }
  function subOf(catId, subId) {
    var c = catById(catId);
    return c ? byId(c.subs, subId) : null;
  }
  function subName(catId, subId) {
    var s = subOf(catId, subId);
    return s ? s.name : '';
  }
  function catName(catId) {
    var c = catById(catId);
    return c ? c.name : '';
  }

  /* ── 기본 유틸 ───────────────────────── */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function nowIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' +
      pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  // 폰과 PC의 기록을 견줄 때는 분 단위로는 모자라 초까지 붙인다
  function nowStamp() {
    var d = new Date();
    return nowIso() + ':' + pad(d.getSeconds());
  }
  function isArr(v) { return Object.prototype.toString.call(v) === '[object Array]'; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function shortDate(s) {
    var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? Number(m[2]) + '/' + Number(m[3]) : '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function normKey(s) {
    return String(s == null ? '' : s).toLowerCase().replace(/[\s_·・.\-–—()[\]{}'"“”‘’/\\]+/g, '');
  }
  function cleanText(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /* ── 드라이브 링크 알아보기 ───────────────
     drive.google.com/file/d/<ID>/view  → /preview 로 바꿔 화면 안에서 바로 띄운다. */
  var ID_RE = '[A-Za-z0-9_-]{10,}';

  function folderIdFrom(u) {
    var s = String(u || '');
    var m = s.match(new RegExp('/folders/(' + ID_RE + ')'));
    if (m) return m[1];
    m = s.match(new RegExp('[?&]folderId=(' + ID_RE + ')'));
    return m ? m[1] : '';
  }
  function fileIdFrom(u) {
    var s = String(u || '');
    var m = s.match(new RegExp('/file/(?:u/\\d+/)?d/(' + ID_RE + ')'));
    if (m) return m[1];
    m = s.match(new RegExp('/(?:document|spreadsheets|presentation|forms)/d/(' + ID_RE + ')'));
    if (m) return m[1];
    m = s.match(new RegExp('[?&]id=(' + ID_RE + ')'));
    if (m) return m[1];
    return '';
  }

  function parseDrive(u) {
    var s = cleanText(u);
    if (!s) return null;
    var isDrive = /(^|\.)google\.com\//i.test(s);
    var isDocs = /(^|\.)docs\.google\.com\//i.test(s);

    if (isDrive || isDocs) {
      var fid = fileIdFrom(s);
      if (fid) {
        var kind = 'file';
        if (/\/document\/d\//.test(s)) kind = 'doc';
        else if (/\/spreadsheets\/d\//.test(s)) kind = 'sheet';
        else if (/\/presentation\/d\//.test(s)) kind = 'slides';
        else if (/\/forms\/d\//.test(s)) kind = 'form';
        return {
          kind: kind, id: fid, provider: 'drive',
          open: 'https://drive.google.com/file/d/' + fid + '/view',
          embed: kind === 'file'
            ? 'https://drive.google.com/file/d/' + fid + '/preview'
            : 'https://docs.google.com/' + (kind === 'doc' ? 'document' : kind === 'sheet' ? 'spreadsheets'
              : kind === 'slides' ? 'presentation' : 'forms') + '/d/' + fid + '/preview'
        };
      }
      var fold = folderIdFrom(s);
      if (fold) {
        return {
          kind: 'folder', id: fold, provider: 'drive',
          open: 'https://drive.google.com/drive/folders/' + fold,
          embed: 'https://drive.google.com/embeddedfolderview?id=' + fold + '#list'
        };
      }
    }

    // 주소 대신 파일 ID만 붙여넣은 경우
    if (new RegExp('^' + ID_RE + '$').test(s)) {
      return {
        kind: 'file', id: s, provider: 'drive',
        open: 'https://drive.google.com/file/d/' + s + '/view',
        embed: 'https://drive.google.com/file/d/' + s + '/preview'
      };
    }

    if (/^https?:\/\//i.test(s)) {
      var isPdf = /\.pdf(\?|#|$)/i.test(s);
      return { kind: isPdf ? 'webpdf' : 'web', id: '', provider: '', open: s, embed: isPdf ? s : '' };
    }

    // www. 없이 적은 주소도 링크로 살려 준다
    if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(s)) {
      var url = 'https://' + s.replace(/^\/+/, '');
      return { kind: /\.pdf(\?|#|$)/i.test(url) ? 'webpdf' : 'web', id: '', provider: '', open: url, embed: /\.pdf(\?|#|$)/i.test(url) ? url : '' };
    }
    return null;
  }

  function embedFor(item) {
    if (!item) return '';
    if (item.driveId) {
      var d = parseDrive(item.url || item.driveId);
      if (d && d.embed) return d.embed;
    }
    var p = parseDrive(item.url);
    return p && p.embed ? p.embed : '';
  }

  function openFor(item) {
    if (!item) return '';
    if (item.driveId) return 'https://drive.google.com/file/d/' + item.driveId + '/view';
    var p = parseDrive(item.url);
    return p ? p.open : (item.url || '');
  }

  function driveKindOf(mime, name) {
    var m = String(mime || '');
    var n = String(name || '');
    if (/google-apps\.folder/.test(m)) return 'folder';
    if (/\.pdf$/i.test(n) || /pdf/i.test(m)) return 'pdf';
    if (/^image\//.test(m) || /\.(png|jpe?g|gif|webp|heic)$/i.test(n)) return 'pdf';
    if (/^video\//.test(m) || /\.(mp4|mov|m4v)$/i.test(n)) return 'link';
    return 'link';
  }
  function fileBadge(mime, name) {
    var n = String(name || '');
    if (/\.pdf$/i.test(n) || /pdf/i.test(String(mime || ''))) return 'PDF';
    if (/^image\//.test(String(mime || ''))) return 'IMG';
    if (/^video\//.test(String(mime || ''))) return 'MOV';
    if (/spreadsheet/.test(String(mime || ''))) return 'XLS';
    if (/document/.test(String(mime || ''))) return 'DOC';
    if (/presentation/.test(String(mime || ''))) return 'PPT';
    return '링크';
  }

  /* ── 폴더 경로 → 분류 ────────────────────
     예) '콘텐츠/영어/실천편/1학기' → {cat:'en', sub:'prac', label:'1학기'} */
  function catByKey(key) {
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      if (c.hidden) continue;
      if (normKey(c.name) === key) return c;
      if (c.id === 'kss' && (key === '국어사회과학' || key === '국사과' || key === '국어사회')) return c;
      if (c.id === 'print' && (key === '프린트' || key === '프린트센터')) return c;
      if (c.id === 'calc' && (key === '연산이력' || key === '책나무qr')) return c;
    }
    return null;
  }
  function findSubByKey(cat, key) {
    if (!cat || !key) return null;
    for (var i = 0; i < cat.subs.length; i++) {
      var s = cat.subs[i];
      if (normKey(s.name) === key) return s;
      for (var j = 0; j < (s.alias || []).length; j++) {
        if (normKey(s.alias[j]) === key) return s;
      }
    }
    return null;
  }

  function normFolderPath(path) {
    var parts = [];
    if (Object.prototype.toString.call(path) === '[object Array]') {
      for (var i = 0; i < path.length; i++) if (cleanText(path[i])) parts.push(cleanText(path[i]));
    } else {
      var raw = String(path || '').split('/');
      for (var k = 0; k < raw.length; k++) if (cleanText(raw[k])) parts.push(cleanText(raw[k]));
    }

    var cat = null, catIdx = -1;
    for (var a = 0; a < parts.length; a++) {
      var c = catByKey(normKey(parts[a]));
      if (c) { cat = c; catIdx = a; break; }
    }
    if (!cat) return { cat: 'etc', sub: 'uncat', label: parts.join(' / '), matched: false };

    var sub = null, subIdx = -1;
    for (var b = catIdx + 1; b < parts.length; b++) {
      var s = findSubByKey(cat, normKey(parts[b]));
      if (s) { sub = s; subIdx = b; break; }
    }
    if (!sub) sub = cat.subs[0];

    var rest = [];
    for (var r = catIdx + 1; r < parts.length; r++) {
      if (r === subIdx) continue;
      rest.push(parts[r]);
    }
    return { cat: cat.id, sub: sub.id, label: rest.join(' / '), matched: !!subIdx };
  }

  /* ── 자료 하나 정리 ───────────────────── */
  function normTags(t) {
    var arr = [];
    if (Object.prototype.toString.call(t) === '[object Array]') arr = t;
    else arr = String(t || '').split(/[,\n]/);
    var out = [];
    for (var i = 0; i < arr.length; i++) {
      var v = cleanText(arr[i]).replace(/^#/, '');
      if (v && out.indexOf(v) < 0) out.push(v.slice(0, 24));
    }
    return out.slice(0, 8);
  }

  function normItem(o) {
    o = o || {};
    var cat = catById(o.cat) && !catById(o.cat).hidden ? o.cat : (catById(o.cat) ? o.cat : 'en');
    var sub = subOf(cat, o.sub) ? o.sub : catById(cat).subs[0].id;
    var kind = KIND_LABEL[o.kind] ? o.kind : 'note';
    var url = String(o.url || '').trim();
    var d = url ? parseDrive(url) : null;
    var driveId = String(o.driveId || (d && d.provider === 'drive' ? d.id : '') || '');
    if (driveId && !url) url = 'https://drive.google.com/file/d/' + driveId + '/view';
    return {
      id: String(o.id || uid('it')),
      cat: cat,
      sub: sub,
      kind: kind,
      title: cleanText(o.title).slice(0, 160) || '제목 없음',
      url: url,
      driveId: driveId,
      text: String(o.text == null ? '' : o.text),
      memo: String(o.memo == null ? '' : o.memo),
      tags: normTags(o.tags),
      done: !!o.done,
      printed: !!o.printed,
      fav: !!o.fav,
      source: o.source === 'drive' ? 'drive' : 'manual',
      folder: String(o.folder == null ? '' : o.folder),
      mime: String(o.mime == null ? '' : o.mime),
      checks: Object.prototype.toString.call(o.checks) === '[object Array]' ? o.checks.map(Boolean) : [],
      created: o.created || nowStamp(),
      updated: o.updated || nowStamp(),
      openedAt: String(o.openedAt || '')
    };
  }

  /* ── 체크리스트 ───────────────────────── */
  function checkLines(text) {
    var lines = String(text == null ? '' : text).split(/\r?\n/);
    var out = [];
    for (var i = 0; i < lines.length; i++) {
      var v = lines[i].replace(/^\s*[-*+]\s*\[[ xX]\]\s*/, '').replace(/^\s*[-*+]\s*/, '').trim();
      if (v) out.push(v);
    }
    return out;
  }
  function ensureChecks(item) {
    var n = checkLines(item.text).length;
    var arr = (item.source === 'drive') ? [] : (item.checks || []).slice(0, n);
    while (arr.length < n) arr.push(false);
    item.checks = arr;
    return arr;
  }
  function toggleCheck(item, idx) {
    ensureChecks(item);
    if (idx < 0 || idx >= item.checks.length) return item;
    item.checks[idx] = !item.checks[idx];
    item.updated = nowStamp();
    return item;
  }
  function checkStats(item) {
    var arr = ensureChecks(item);
    var on = 0;
    for (var i = 0; i < arr.length; i++) if (arr[i]) on++;
    return { done: on, total: arr.length };
  }

  /* ── 저장 ─────────────────────────────── */
  function emptyState() {
    return {
      v: SCHEMA,
      updatedAt: '',
      items: [],
      sync: { url: '', folder: '', token: '', auto: true, lastSync: '', status: '' }
    };
  }

  function migrate(s) {
    var st = emptyState();
    if (!s || typeof s !== 'object') return st;
    var items = isArr(s.items) ? s.items : [];
    for (var i = 0; i < items.length; i++) st.items.push(normItem(items[i]));
    st.updatedAt = String(s.updatedAt || '');
    if (s.sync && typeof s.sync === 'object') {
      st.sync.url = String(s.sync.url || '');
      st.sync.folder = String(s.sync.folder || '');
      st.sync.token = String(s.sync.token || '');
      // 예전 저장값에 auto 가 없으면 켜 둔 것으로 본다(연결했을 때 바로 맞춰지게)
      st.sync.auto = s.sync.auto === false ? false : true;
      st.sync.lastSync = String(s.sync.lastSync || '');
      st.sync.status = String(s.sync.status || '');
    }
    return st;
  }

  function load() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(STORE_KEY) : null;
      if (!raw) return emptyState();
      return migrate(JSON.parse(raw));
    } catch (e) {
      return emptyState();
    }
  }

  function saveState(state) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(STORE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ── 드라이브 목록 합치기 ────────────────
     · 내가 적은 노트는 그대로 두고, 드라이브에서 온 자료만 새 목록으로 바꾼다
     · 같은 파일은 '완료·인쇄함·즐겨찾기' 표시를 이어받는다 */
  function mergeDrive(items, files, opts) {
    opts = opts || {};
    var keep = [], prevById = {};
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.source === 'drive') {
        if (it.driveId) prevById[it.driveId] = it;
      } else {
        keep.push(it);
      }
    }

    var out = [], seen = {}, added = 0, kept = 0, unmapped = 0;
    var list = Object.prototype.toString.call(files) === '[object Array]' ? files : [];
    for (var j = 0; j < list.length; j++) {
      var f = list[j] || {};
      if (!f.id || seen[f.id]) continue;
      seen[f.id] = true;
      var loc = normFolderPath(f.path || f.folder || '');
      if (loc.cat === 'etc') unmapped++;
      var prev = prevById[f.id];
      if (prev) kept++; else added++;
      var name = cleanText(f.name) || '자료';
      out.push(normItem({
        id: prev ? prev.id : 'drv_' + f.id,
        cat: loc.cat, sub: loc.sub,
        kind: driveKindOf(f.mimeType || f.mime, name),
        title: name.replace(/\.(pdf|png|jpe?g|gif|webp|mp4|mov|m4v|hwp|hwpx|docx?|xlsx?|pptx?)$/i, ''),
        url: f.url || ('https://drive.google.com/file/d/' + f.id + '/view'),
        driveId: f.id,
        mime: f.mimeType || f.mime || '',
        folder: loc.label,
        source: 'drive',
        done: prev ? prev.done : false,
        printed: prev ? prev.printed : false,
        fav: prev ? prev.fav : false,
        created: prev ? prev.created : (f.modifiedTime || nowIso()),
        updated: f.modifiedTime || (prev ? prev.updated : nowIso())
      }));
    }

    var removed = 0;
    for (var id in prevById) {
      if (Object.prototype.hasOwnProperty.call(prevById, id) && !seen[id]) removed++;
    }

    return {
      items: keep.concat(out),
      added: added, kept: kept, removed: removed, unmapped: unmapped,
      total: out.length, rootName: opts.rootName || ''
    };
  }

  /* ── 드라이브 양방향 동기화 ────────────────
     이 기기의 기록, 드라이브에 저장된 상태 파일(_study_archive_state.json),
     그리고 콘텐츠 폴더의 파일 목록을 한 번에 맞춘다.
     · 노트·체크·완료·인쇄·즐겨찾기·최근에 연 시각은 더 최근에 고친 쪽을 쓴다
     · 드라이브 파일은 폴더 목록을 따르고, 사용자가 남긴 표시는 그대로 이어받는다 */

  // 드라이브에 저장할 모양 — 주소·비밀 암호 같은 이 기기 설정은 넣지 않는다
  function buildSyncState(st) {
    st = st || {};
    var list = isArr(st.items) ? st.items : [];
    var items = [];
    for (var i = 0; i < list.length; i++) items.push(normItem(list[i]));
    return {
      app: APP_ID,
      version: SCHEMA,
      updatedAt: String(st.updatedAt || nowStamp()),
      items: items
    };
  }

  function syncPullUrl(cfg, stamp) {
    var base = String((cfg && cfg.url) || '').trim();
    if (!base) return '';
    var ps = ['action=pull'];
    if (cfg.folder) ps.push('folder=' + encodeURIComponent(cfg.folder));
    if (cfg.token) ps.push('pin=' + encodeURIComponent(cfg.token));
    if (stamp) ps.push('_=' + encodeURIComponent(String(stamp)));
    return base + (base.indexOf('?') < 0 ? '?' : '&') + ps.join('&');
  }

  // 앱스 스크립트는 Content-Type: text/plain 으로 받는다 (브라우저의 사전 요청을 피하려고)
  function syncPushBody(cfg, syncStateObj) {
    cfg = cfg || {};
    return JSON.stringify({
      action: 'push',
      folder: String(cfg.folder || ''),
      pin: String(cfg.token || ''),
      state: syncStateObj || buildSyncState(null)
    });
  }

  // 웹 앱 응답 풀기 — { ok, files/driveItems, state:{items, updatedAt} } 또는 { ok:false, code, error }
  function parseSyncResponse(raw) {
    if (!raw || typeof raw !== 'object') {
      return { ok: false, code: 'shape', message: '드라이브에서 답을 읽지 못했어요.' };
    }
    if (raw.ok === false) {
      return {
        ok: false,
        code: String(raw.code || 'error'),
        message: String(raw.error || raw.message || '드라이브와 연결하지 못했어요.').slice(0, 220)
      };
    }
    var st = raw.state && typeof raw.state === 'object' ? raw.state : null;
    var remoteItems = st && isArr(st.items) ? st.items : [];
    var driveItems = isArr(raw.driveItems) ? raw.driveItems : (isArr(raw.files) ? raw.files : []);
    var updatedAt = String((st && st.updatedAt) || raw.stateUpdatedAt || '');
    return {
      ok: true,
      state: st,
      items: remoteItems,
      updatedAt: updatedAt,
      hasState: !!st,
      driveItems: driveItems,
      folder: raw.folder || null,
      truncated: !!raw.truncated
    };
  }

  function mergeSync(items, remoteItems, files, opts) {
    opts = opts || {};
    var local = isArr(items) ? items : [];
    var remote = isArr(remoteItems) ? remoteItems : [];
    var remoteNewer = !!opts.remoteUpdatedAt && String(opts.remoteUpdatedAt) > String(opts.localUpdatedAt || '');

    // 1) 같은 id 는 더 최근에 고친 쪽을 쓴다 (같은 시각이면 드라이브가 더 새로울 때만 드라이브 것)
    var order = [], map = {}, changed = 0;
    function put(list) {
      for (var i = 0; i < list.length; i++) {
        var src = list[i];
        if (!src || !src.id) continue;
        var it = normItem(src);
        var prev = map[it.id];
        if (!prev) { map[it.id] = it; order.push(it.id); continue; }
        if (String(it.updated || '') > String(prev.updated || '')) { map[it.id] = it; changed++; }
      }
    }
    put(remoteNewer ? remote : local);
    put(remoteNewer ? local : remote);

    // 2) 드라이브에서 온 자료는 파일 ID 로 묶고, 손으로 넣은 자료는 그대로 둔다
    var driveByFile = {}, manual = [];
    for (var o = 0; o < order.length; o++) {
      var item = map[order[o]];
      if (!item) continue;
      if (item.source !== 'drive') { manual.push(item); continue; }
      if (!item.driveId) { manual.push(item); continue; }
      if (driveByFile[item.driveId]) { changed++; continue; }
      driveByFile[item.driveId] = item;
    }

    var out = [], seen = {}, added = 0, kept = 0, unmapped = 0;
    var list = isArr(files) ? files : [];
    for (var j = 0; j < list.length; j++) {
      var f = list[j] || {};
      if (!f.id || seen[f.id]) continue;
      seen[f.id] = true;
      var loc = normFolderPath(f.path || f.folder || '');
      if (loc.cat === 'etc') unmapped++;
      var prev = driveByFile[f.id];
      var name = cleanText(f.name) || '자료';
      var base = {
        id: prev ? prev.id : 'drv_' + f.id,
        cat: loc.cat, sub: loc.sub,
        kind: driveKindOf(f.mimeType || f.mime, name),
        title: name.replace(/\.(pdf|png|jpe?g|gif|webp|mp4|mov|m4v|hwp|hwpx|docx?|xlsx?|pptx?)$/i, ''),
        url: f.url || ('https://drive.google.com/file/d/' + f.id + '/view'),
        driveId: f.id,
        mime: f.mimeType || f.mime || '',
        folder: loc.label,
        source: 'drive'
      };
      if (prev) {
        kept++;
        // 사용자가 남긴 표시·메모·체크·연 시각은 그대로 이어받는다
        base.done = prev.done; base.printed = prev.printed; base.fav = prev.fav;
        base.memo = prev.memo; base.text = prev.text; base.tags = prev.tags;
        base.checks = prev.checks; base.openedAt = prev.openedAt;
        base.created = prev.created; base.updated = prev.updated;
        if (prev.title && prev.title !== base.title) changed++;
      } else {
        added++;
        base.created = f.modifiedTime || nowStamp();
        base.updated = f.modifiedTime || nowStamp();
      }
      out.push(normItem(base));
    }

    var removed = 0;
    for (var d in driveByFile) {
      if (Object.prototype.hasOwnProperty.call(driveByFile, d) && !seen[d]) removed++;
    }

    return {
      items: manual.concat(out),
      added: added, kept: kept, removed: removed, unmapped: unmapped,
      changed: changed + added + removed,
      total: out.length,
      remoteNewer: remoteNewer,
      rootName: opts.rootName || ''
    };
  }

  /* ── 검색·정렬 ────────────────────────── */
  var SORTS = {
    recent: '최근에 넣은 순',
    old: '오래된 순',
    title: '이름 순',
    todo: '안 한 것 먼저'
  };

  function haystack(it) {
    return normKey([it.title, it.text, it.memo, (it.tags || []).join(' '),
      catName(it.cat), subName(it.cat, it.sub), it.folder].join(' '));
  }
  function matches(it, q) {
    var keys = String(q || '').split(/\s+/);
    var hay = haystack(it);
    for (var i = 0; i < keys.length; i++) {
      var k = normKey(keys[i]);
      if (k && hay.indexOf(k) < 0) return false;
    }
    return true;
  }

  function filterItems(items, o) {
    o = o || {};
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (o.cat && it.cat !== o.cat) continue;
      if (o.sub && it.sub !== o.sub) continue;
      if (o.fav && !it.fav) continue;
      if (o.toggle === 'done' && !it.done) continue;
      if (o.toggle === 'printed' && !it.printed) continue;
      if (o.source && it.source !== o.source) continue;
      if (o.q && !matches(it, o.q)) continue;
      out.push(it);
    }
    return sortItems(out, o.sort);
  }

  function sortItems(items, sort) {
    var out = items.slice();
    out.sort(function (a, b) {
      if (sort === 'title') return a.title.localeCompare(b.title, 'ko');
      if (sort === 'old') return String(a.updated).localeCompare(String(b.updated));
      if (sort === 'todo') {
        var ad = (a.done ? 1 : 0), bd = (b.done ? 1 : 0);
        if (ad !== bd) return ad - bd;
        return String(b.updated).localeCompare(String(a.updated));
      }
      return String(b.updated).localeCompare(String(a.updated));
    });
    return out;
  }

  function countBy(items, catId, subId) {
    var n = 0, done = 0;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (catId && it.cat !== catId) continue;
      if (subId && it.sub !== subId) continue;
      n++;
      if (it.done) done++;
    }
    return { total: n, done: done };
  }

  function stats(items) {
    var s = { total: items.length, done: 0, printed: 0, fav: 0, byCat: {}, drive: 0 };
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.done) s.done++;
      if (it.printed) s.printed++;
      if (it.fav) s.fav++;
      if (it.source === 'drive') s.drive++;
      if (!s.byCat[it.cat]) s.byCat[it.cat] = { total: 0, done: 0 };
      s.byCat[it.cat].total++;
      if (it.done) s.byCat[it.cat].done++;
    }
    return s;
  }

  function visibleCats(items) {
    var out = [];
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      if (c.hidden && countBy(items, c.id).total === 0) continue;
      out.push(c);
    }
    return out;
  }

  function recentItems(items, n) {
    var out = [];
    for (var i = 0; i < items.length; i++) if (items[i].openedAt) out.push(items[i]);
    out.sort(function (a, b) { return String(b.openedAt).localeCompare(String(a.openedAt)); });
    return out.slice(0, n || 4);
  }

  /* ── 내보내기 · 가져오기 ───────────────── */
  function exportObject(state) {
    return {
      app: APP_ID, v: SCHEMA, exportedAt: nowIso(),
      items: state.items.map(function (it) { return normItem(it); })
    };
  }

  function importObject(cur, data, mode) {
    var list = Object.prototype.toString.call(data) === '[object Array]' ? data
      : (data && Object.prototype.toString.call(data.items) === '[object Array]' ? data.items : null);
    if (!list) return null;
    var incoming = [];
    for (var i = 0; i < list.length; i++) incoming.push(normItem(list[i]));
    if (mode === 'replace') {
      return { items: incoming, added: incoming.length, skipped: 0 };
    }
    var byId = {}, out = [];
    for (var a = 0; a < cur.length; a++) { byId[cur[a].id] = cur[a]; out.push(cur[a]); }
    var added = 0, skipped = 0;
    for (var b = 0; b < incoming.length; b++) {
      var it = incoming[b];
      if (byId[it.id]) { skipped++; continue; }
      byId[it.id] = it;
      out.push(it);
      added++;
    }
    return { items: out, added: added, skipped: skipped };
  }

  /* ── 예시 자료 (이름·실제 자료 없음) ─────── */
  function demoItems() {
    var stamp = nowIso();
    return [
      normItem({
        id: 'demo_plan', cat: 'print', sub: 'plan', kind: 'checklist',
        title: '예시 · 이번 주 학습 계획',
        text: '월요일 · 영어 실천편 1장\n화요일 · 연산 진단테스트\n수요일 · 수학 사고력 2문제\n목요일 · 국어 꼼꼼가이드 읽기\n금요일 · 한자 5자 쓰기',
        tags: ['예시'], done: false, created: stamp, updated: stamp
      }),
      normItem({
        id: 'demo_note', cat: 'en', sub: 'prac', kind: 'note',
        title: '예시 · 영어 실천편 진도 메모',
        text: '1-1부터 1-4까지 받아 두었어요.\n한 장씩 소리 내어 읽고, 모르는 단어는 공책에 옮겨 적기.\n다음에 볼 자료는 검색창에 "실천편"이라고 치면 바로 나옵니다.',
        tags: ['예시', '진도'], created: stamp, updated: stamp
      }),
      normItem({
        id: 'demo_pdf', cat: 'calc', sub: 'diag', kind: 'note',
        title: '예시 · 드라이브 PDF 붙이는 방법',
        text: '자료 추가에서 구분을 PDF·드라이브로 고르고,\n구글 드라이브에서 PDF를 열어 주소를 복사해 붙여넣으면\n앱 화면 안에서 바로 펼쳐 볼 수 있어요.',
        tags: ['예시', '사용법'], created: stamp, updated: stamp
      }),
      normItem({
        id: 'demo_link', cat: 'kss', sub: 'textbook', kind: 'link',
        title: '예시 · 교과서 수록도서 목록 링크',
        url: 'https://example.com', tags: ['예시'], created: stamp, updated: stamp
      })
    ];
  }

  /* ── 내보내기 ─────────────────────────── */
  global.SA = {
    STORE_KEY: STORE_KEY,
    APP_ID: APP_ID,
    CATS: CATS,
    KIND_LABEL: KIND_LABEL,
    KIND_ICO: KIND_ICO,
    SORTS: SORTS,
    catById: catById,
    subOf: subOf,
    subName: subName,
    catName: catName,
    visibleCats: visibleCats,
    uid: uid,
    nowIso: nowIso,
    nowStamp: nowStamp,
    todayStr: todayStr,
    shortDate: shortDate,
    esc: esc,
    normKey: normKey,
    cleanText: cleanText,
    parseDrive: parseDrive,
    embedFor: embedFor,
    openFor: openFor,
    folderIdFrom: folderIdFrom,
    fileIdFrom: fileIdFrom,
    fileBadge: fileBadge,
    driveKindOf: driveKindOf,
    normFolderPath: normFolderPath,
    normTags: normTags,
    normItem: normItem,
    checkLines: checkLines,
    ensureChecks: ensureChecks,
    toggleCheck: toggleCheck,
    checkStats: checkStats,
    emptyState: emptyState,
    migrate: migrate,
    load: load,
    save: function (state) { return saveState(state); },
    mergeDrive: mergeDrive,
    buildSyncState: buildSyncState,
    syncPullUrl: syncPullUrl,
    syncPushBody: syncPushBody,
    parseSyncResponse: parseSyncResponse,
    mergeSync: mergeSync,
    matches: matches,
    filterItems: filterItems,
    sortItems: sortItems,
    countBy: countBy,
    stats: stats,
    recentItems: recentItems,
    exportObject: exportObject,
    importObject: importObject,
    demoItems: demoItems
  };
})(typeof window !== 'undefined' ? window : this);
