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

  var KIND_LABEL = { pdf: 'PDF·드라이브', gdoc: '구글독스', note: '노트', link: '링크', checklist: '체크리스트' };
  var KIND_ICO = { pdf: 'PDF', gdoc: 'DOC', note: '노트', link: '링크', checklist: '체크' };

  /* ── 소감(댓글) · 사진 · 문서 본문 크기 한도 ── */
  var MAX_COMMENTS = 200;            // 자료 하나에 남길 수 있는 소감 수
  var MAX_COMMENT_CHARS = 2000;      // 소감 한 개의 글자 수
  var MAX_IMAGES_PER_COMMENT = 6;    // 소감 한 개에 붙이는 사진 수
  var MAX_IMAGE_CHARS = 420000;      // 사진 한 장(data URL) 길이 상한 — 넘으면 넣지 않는다
  var MAX_BLOCKS = 400;              // 구글독스 본문 블록 수
  var MAX_DOC_TEXT = 24000;          // 본문 검색용 글자 수
  var MAX_TABLE_ROWS = 30;
  var MAX_TABLE_COLS = 8;
  var MAX_SYNC_CHARS = 2600000;      // 드라이브로 올릴 상태(state) 길이 상한 안내용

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
    if (/google-apps\.document/.test(m)) return 'gdoc';   // 구글독스는 본문을 읽어 웹글처럼 보여 준다
    if (/\.pdf$/i.test(n) || /pdf/i.test(m)) return 'pdf';
    if (/^image\//.test(m) || /\.(png|jpe?g|gif|webp|heic)$/i.test(n)) return 'pdf';
    if (/^video\//.test(m) || /\.(mp4|mov|m4v)$/i.test(n)) return 'link';
    return 'link';
  }
  function fileBadge(mime, name) {
    var n = String(name || '');
    if (/google-apps\.document/.test(String(mime || ''))) return 'DOC';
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

  /* ── 구글독스 본문 블록 ────────────────────
     드라이브 연결 스크립트가 읽어 보내는 본문은 [{t:'h1'|'p'|'li'|'quote'|'table'|'hr', text, rows}] 같은
     작은 블록 목록이다. 여기서 모양을 검사하며 까뒀다 다시 그린다. */
  var BLOCK_TYPES = { title: 1, subtitle: 1, h1: 1, h2: 1, h3: 1, h4: 1, p: 1, li: 1, quote: 1, table: 1, hr: 1 };

  function normBlocks(list) {
    var out = [];
    if (!isArr(list)) return out;
    for (var i = 0; i < list.length && out.length < MAX_BLOCKS; i++) {
      var b = list[i] || {};
      var t = String(b.t || 'p');
      if (!BLOCK_TYPES[t]) continue;
      if (t === 'hr') { out.push({ t: 'hr' }); continue; }
      if (t === 'table') {
        var rows = [], src = isArr(b.rows) ? b.rows : [];
        for (var r = 0; r < src.length && r < MAX_TABLE_ROWS; r++) {
          var cells = [], row = isArr(src[r]) ? src[r] : [];
          for (var c = 0; c < row.length && c < MAX_TABLE_COLS; c++) cells.push(cleanText(row[c]).slice(0, 240));
          if (cells.length) rows.push(cells);
        }
        if (rows.length) out.push({ t: 'table', rows: rows });
        continue;
      }
      var text = String(b.text == null ? '' : b.text).replace(/\s+/g, ' ').trim().slice(0, 3000);
      if (t === 'li') out.push({ t: 'li', text: text, level: Math.max(0, Math.min(3, Number(b.level) || 0)) });
      else if (text) out.push({ t: t, text: text });
    }
    return out;
  }

  // 블록을 한 덩어리 글로 — 옛 앱이 본문 글자만 보냈을 때도 찾을 수 있게
  function blocksText(blocks) {
    var parts = [];
    var list = isArr(blocks) ? blocks : [];
    for (var i = 0; i < list.length; i++) {
      var b = list[i] || {};
      if (b.t === 'table') {
        var rows = isArr(b.rows) ? b.rows : [];
        for (var r = 0; r < rows.length; r++) parts.push((rows[r] || []).join(' '));
      } else if (b.text) parts.push(b.text);
    }
    return parts.join('\n');
  }

  /* ── 소감(댓글)과 사진 ──────────────────── */
  function isImageData(s) {
    return /^data:image\/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$/i.test(String(s || ''));
  }
  function normImages(list) {
    var out = [];
    if (!isArr(list)) return out;
    for (var i = 0; i < list.length && out.length < MAX_IMAGES_PER_COMMENT; i++) {
      var s = String(list[i] == null ? '' : list[i]);
      if (s.length > MAX_IMAGE_CHARS || !isImageData(s)) continue;
      out.push(s);
    }
    return out;
  }
  function byAt(a, b) { return String(a.at || '').localeCompare(String(b.at || '')); }

  function normComments(list) {
    var out = [];
    if (!isArr(list)) return out;
    for (var i = 0; i < list.length && out.length < MAX_COMMENTS; i++) {
      var c = list[i] || {};
      var text = String(c.text == null ? '' : c.text).replace(/\r\n?/g, '\n').trim().slice(0, MAX_COMMENT_CHARS);
      var imgs = normImages(c.images);
      if (!text && !imgs.length) continue;
      out.push({
        id: String(c.id || uid('cm')),
        at: String(c.at || nowStamp()),
        text: text,
        images: imgs,
        editedAt: String(c.editedAt || '')
      });
    }
    out.sort(byAt);
    return out;
  }

  function commentCount(it) {
    return isArr(it && it.comments) ? it.comments.length : 0;
  }
  function commentImageCount(it) {
    var n = 0, list = isArr(it && it.comments) ? it.comments : [];
    for (var i = 0; i < list.length; i++) n += (list[i].images || []).length;
    return n;
  }

  // 두 기기의 소감을 id 로 맞춰 합친다 (전화에서 쓴 것도, PC에서 쓴 것도 살린다)
  function mergeComments(a, b) {
    var out = [], seen = {};
    var lists = [a, b];
    for (var i = 0; i < lists.length; i++) {
      var list = isArr(lists[i]) ? lists[i] : [];
      for (var j = 0; j < list.length; j++) {
        var c = list[j];
        if (!c || !c.id || seen[c.id]) continue;
        seen[c.id] = true;
        out.push(c);
      }
    }
    out.sort(byAt);
    return normComments(out);
  }

  function addComment(it, text, images) {
    if (!it) return null;
    var txt = String(text == null ? '' : text).replace(/\r\n?/g, '\n').trim().slice(0, MAX_COMMENT_CHARS);
    var imgs = normImages(images);
    if (!txt && !imgs.length) return null;
    if (commentCount(it) >= MAX_COMMENTS) return null;
    var c = { id: uid('cm'), at: nowStamp(), text: txt, images: imgs, editedAt: '' };
    it.comments = (isArr(it.comments) ? it.comments.slice() : []).concat([c]);
    it.updated = nowStamp();
    return c;
  }

  function updateComment(it, cid, text, images) {
    if (!it || !isArr(it.comments)) return null;
    for (var i = 0; i < it.comments.length; i++) {
      var c = it.comments[i];
      if (c.id !== cid) continue;
      var txt = String(text == null ? '' : text).replace(/\r\n?/g, '\n').trim().slice(0, MAX_COMMENT_CHARS);
      var imgs = isArr(images) ? normImages(images) : (c.images || []);
      if (!txt && !imgs.length) { delComment(it, cid); return null; }
      c.text = txt;
      c.images = imgs;
      c.editedAt = nowStamp();
      it.updated = nowStamp();
      return c;
    }
    return null;
  }

  function delComment(it, cid) {
    if (!it || !isArr(it.comments)) return false;
    var before = it.comments.length;
    it.comments = it.comments.filter(function (c) { return c.id !== cid; });
    if (it.comments.length === before) return false;
    it.updated = nowStamp();
    return true;
  }

  // 사진 줄이기 목표 크기 — 가로를 maxW 안으로 줄인다 (늘리지는 않는다)
  function imageTarget(w, h, maxW) {
    var sw = Math.max(1, Math.round(Number(w) || 0));
    var sh = Math.max(1, Math.round(Number(h) || 0));
    var limit = Number(maxW) > 0 ? Number(maxW) : 1000;
    if (sw <= limit) return { w: sw, h: sh, scaled: false };
    var ratio = limit / sw;
    return { w: limit, h: Math.max(1, Math.round(sh * ratio)), scaled: true };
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
    var blocks = normBlocks(o.docBody);
    var docText = String(o.docText == null ? '' : o.docText).slice(0, MAX_DOC_TEXT);
    // 본문 블록이 있으면 그 글자를 그대로 검색 대상으로 삼는다 (표 안 글자까지 걷기게)
    if (blocks.length) {
      var fromBlocks = blocksText(blocks).slice(0, MAX_DOC_TEXT);
      if (fromBlocks.length > docText.length) docText = fromBlocks;
    }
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
      comments: normComments(o.comments),
      docBody: blocks,
      docText: docText,
      docAt: String(o.docAt || ''),
      docStatus: String(o.docStatus || ''),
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

  /* ── 📖 영어 가이드 아카이브 ─────────────
     잠수네 영어 가이드 본문은 이 앱 코드에 들어 있지 않다. 사용자가 내려받은
     .json 파일을 한 번 불러오면 이 기기 브라우저(localStorage)에만 담기고,
     소감·사진도 같은 자리에 글(article) id 별로 모인다. */
  var GUIDE_KEY = 'studyArchive.guide.v1';
  var GUIDE_MAX_ARTICLES = 600;

  function normGuideArticle(a, i) {
    a = a || {};
    var blocks = normBlocks(a.blocks);
    return {
      id: String(a.id || ('ga_' + i)),
      title: cleanText(a.title).slice(0, 160) || '제목 없음',
      url: String(a.url || ''),
      status: blocks.length ? 'ready' : 'empty',
      sourceDoc: cleanText(a.sourceDoc).slice(0, 60),
      blocks: blocks
    };
  }

  // 아카이브 파일(.json)과 전체 백업(.json) 둘 다 받아들인다
  function normGuideArchive(d) {
    if (!d || typeof d !== 'object') return null;
    var src = isArr(d.categories) ? d : (d.archive && isArr(d.archive.categories) ? d.archive : null);
    if (!src) return null;
    var cats = [], total = 0, ready = 0;
    for (var i = 0; i < src.categories.length && cats.length < 30; i++) {
      var c = src.categories[i];
      // 웹앱 매니페스트처럼 'categories: ["education"]' 만 있는 파일을 가이드로 착각하지 않는다
      if (!c || typeof c !== 'object' || !isArr(c.articles)) continue;
      var arts = c.articles;
      var list = [];
      for (var j = 0; j < arts.length && total < GUIDE_MAX_ARTICLES; j++) {
        var art = normGuideArticle(arts[j], j);
        total++;
        if (art.status === 'ready') ready++;
        list.push(art);
      }
      cats.push({
        id: String(c.id || ('gc_' + i)),
        title: cleanText(c.title).slice(0, 80) || '가이드',
        articles: list
      });
    }
    if (!cats.length || !total) return null;
    return {
      title: cleanText(src.title).slice(0, 80) || '영어 가이드',
      subject: cleanText(src.subject).slice(0, 20),
      stage: cleanText(src.stage).slice(0, 20),
      generatedAt: String(src.generatedAt || ''),
      tocUrl: String(src.tocUrl || ''),
      note: String(src.note || '').slice(0, 300),
      categories: cats,
      counts: { categories: cats.length, articles: total, ready: ready }
    };
  }

  function emptyGuide() {
    return { v: 1, fileName: '', importedAt: '', archive: null, comments: {}, font: 0 };
  }

  function loadGuide() {
    try {
      var raw = global.localStorage ? global.localStorage.getItem(GUIDE_KEY) : null;
      if (!raw) return emptyGuide();
      var g = JSON.parse(raw) || {};
      var out = emptyGuide();
      out.fileName = String(g.fileName || '');
      out.importedAt = String(g.importedAt || '');
      out.font = Math.max(0, Math.min(4, Number(g.font) || 0));
      out.archive = normGuideArchive(g.archive);
      var src = (g.comments && typeof g.comments === 'object') ? g.comments : {};
      for (var k in src) {
        if (!Object.prototype.hasOwnProperty.call(src, k)) continue;
        var list = normComments(src[k]);
        if (list.length) out.comments[k] = list;
      }
      return out;
    } catch (e) {
      return emptyGuide();
    }
  }

  function saveGuide(g) {
    try {
      if (!global.localStorage) return false;
      global.localStorage.setItem(GUIDE_KEY, JSON.stringify(g));
      return true;
    } catch (e) {
      return false;
    }
  }

  function guideArticle(g, id) {
    var cats = (g && g.archive && g.archive.categories) || [];
    for (var i = 0; i < cats.length; i++) {
      for (var j = 0; j < cats[i].articles.length; j++) {
        if (cats[i].articles[j].id === id) return { cat: cats[i], art: cats[i].articles[j] };
      }
    }
    return null;
  }

  function guideStats(g) {
    var arts = 0, ready = 0, cms = 0;
    var cats = (g && g.archive && g.archive.categories) || [];
    for (var i = 0; i < cats.length; i++) {
      for (var j = 0; j < cats[i].articles.length; j++) {
        arts++;
        if (cats[i].articles[j].status === 'ready') ready++;
      }
    }
    var cm = (g && g.comments) || {};
    for (var k in cm) {
      if (Object.prototype.hasOwnProperty.call(cm, k) && isArr(cm[k])) cms += cm[k].length;
    }
    return { articles: arts, ready: ready, comments: cms, categories: cats.length };
  }

  function guideComments(g, aid) {
    return isArr(g && g.comments && g.comments[aid]) ? g.comments[aid] : [];
  }

  function guideCommentCount(g, aid) {
    return guideComments(g, aid).length;
  }

  function guideFindComment(g, aid, cid) {
    var list = guideComments(g, aid);
    for (var i = 0; i < list.length; i++) if (list[i].id === cid) return list[i];
    return null;
  }

  function guideAddComment(g, aid, text, images) {
    if (!g || !aid) return null;
    var txt = String(text == null ? '' : text).replace(/\r\n?/g, '\n').trim().slice(0, MAX_COMMENT_CHARS);
    var imgs = normImages(images);
    if (!txt && !imgs.length) return null;
    var list = guideComments(g, aid).slice();
    if (list.length >= MAX_COMMENTS) return null;
    var c = { id: uid('gcm'), at: nowStamp(), text: txt, images: imgs, editedAt: '' };
    list.push(c);
    g.comments[aid] = normComments(list);
    return c;
  }

  function guideUpdateComment(g, aid, cid, text) {
    var list = guideComments(g, aid).slice();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id !== cid) continue;
      var txt = String(text == null ? '' : text).replace(/\r\n?/g, '\n').trim().slice(0, MAX_COMMENT_CHARS);
      if (!txt && !(list[i].images || []).length) {
        return guideDelComment(g, aid, cid) ? null : null;
      }
      list[i] = { id: list[i].id, at: list[i].at, text: txt, images: list[i].images || [], editedAt: nowStamp() };
      g.comments[aid] = normComments(list);
      return list[i];
    }
    return null;
  }

  function guideDelComment(g, aid, cid) {
    var list = guideComments(g, aid);
    var next = list.filter(function (c) { return c.id !== cid; });
    if (next.length === list.length) return false;
    if (next.length) g.comments[aid] = next;
    else delete g.comments[aid];
    return true;
  }

  // 새 아카이브를 불러올 때 — 지금 있는 글의 소감만 남기고, 백업 파일의 소감은 id 로 합친다
  function guideMergeComments(prev, incoming, ids) {
    var out = {}, kept = 0, dropped = 0;
    var p = prev || {}, q = incoming || {};
    for (var k in p) {
      if (!Object.prototype.hasOwnProperty.call(p, k)) continue;
      if (!ids[k]) { if (isArr(p[k]) && p[k].length) dropped += 1; continue; }
      var merged = mergeComments(p[k], isArr(q[k]) ? q[k] : []);
      if (merged.length) { out[k] = merged; kept += merged.length; }
    }
    for (var j in q) {
      if (!Object.prototype.hasOwnProperty.call(q, j) || out[j] || !ids[j]) continue;
      var only = normComments(q[j]);
      if (only.length) { out[j] = only; kept += only.length; }
    }
    return { comments: out, kept: kept, dropped: dropped };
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
        text: prev ? prev.text : '',
        memo: prev ? prev.memo : '',
        tags: prev ? prev.tags : [],
        checks: prev ? prev.checks : [],
        openedAt: prev ? prev.openedAt : '',
        // 사용자가 남긴 소감(댓글)은 드라이브 목록이 바뀌어도 그대로 이어진다
        comments: prev ? prev.comments : [],
        // 구글독스 본문 — 스크립트가 보내 주면 쓰고, 안 보내면 전에 받아 둔 것을 둔다
        docBody: f.docBody || (prev ? prev.docBody : []),
        docText: f.docText || (prev ? prev.docText : ''),
        docAt: f.docAt || (prev ? prev.docAt : ''),
        docStatus: f.docStatus || (f.docBody ? 'ok' : (prev ? prev.docStatus : '')),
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
  // 구글독스 본문은 드라이브에서 매번 다시 받아 오므로 상태 파일에는 넣지 않는다(용량 관리)
  function buildSyncState(st) {
    st = st || {};
    var list = isArr(st.items) ? st.items : [];
    var items = [];
    for (var i = 0; i < list.length; i++) {
      var it = normItem(list[i]);
      it.docBody = [];
      it.docText = '';
      it.docAt = '';
      it.docStatus = '';
      items.push(it);
    }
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
        if (String(it.updated || '') > String(prev.updated || '')) {
          // 더 최근에 고친 쪽을 쓰되, 소감(댓글)은 양쪽을 다 살린다
          it.comments = mergeComments(prev.comments, it.comments);
          map[it.id] = it; changed++;
        } else {
          prev.comments = mergeComments(prev.comments, it.comments);
        }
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
        // 사용자가 남긴 표시·메모·체크·연 시각·소감은 그대로 이어받는다
        base.done = prev.done; base.printed = prev.printed; base.fav = prev.fav;
        base.memo = prev.memo; base.text = prev.text; base.tags = prev.tags;
        base.checks = prev.checks; base.openedAt = prev.openedAt;
        base.comments = prev.comments;
        base.created = prev.created; base.updated = prev.updated;
        if (prev.title && prev.title !== base.title) changed++;
      } else {
        added++;
        base.created = f.modifiedTime || nowStamp();
        base.updated = f.modifiedTime || nowStamp();
      }
      // 구글독스 본문 — 새로 읽어 온 본문이 있으면 그것을, 아니면 이 기기에 있던 것을 둔다
      base.docBody = f.docBody || base.docBody || (prev ? prev.docBody : []);
      base.docText = f.docText || base.docText || (prev ? prev.docText : '');
      base.docAt = f.docAt || base.docAt || (prev ? prev.docAt : '');
      base.docStatus = f.docStatus || base.docStatus || (prev ? prev.docStatus : '');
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

  /* ── 검색 ────────────────────────────────
     제목·분류·태그·내용뿐 아니라 구글독스 본문과 소감(댓글) 글자까지 찾는다. */

  var SORTS = {
    recent: '최근에 넣은 순',
    old: '오래된 순',
    title: '이름 순',
    todo: '안 한 것 먼저'
  };

  function textParts(it) {
    var comments = isArr(it && it.comments) ? it.comments : [];
    var ct = [];
    for (var i = 0; i < comments.length; i++) if (comments[i].text) ct.push(comments[i].text);
    var docText = String((it && it.docText) || '');
    if (!docText && it && isArr(it.docBody) && it.docBody.length) docText = blocksText(it.docBody);
    return {
      title: String((it && it.title) || ''),
      meta: [catName(it && it.cat), subName(it && it.cat, it && it.sub), (it && it.folder) || ''].join(' '),
      tag: isArr(it && it.tags) ? it.tags.join(' ') : '',
      note: [String((it && it.text) || ''), String((it && it.memo) || '')].join('\n'),
      doc: docText,
      comment: ct.join('\n')
    };
  }

  function haystack(it) {
    var p = textParts(it);
    return normKey([p.title, p.meta, p.tag, p.note, p.doc, p.comment].join(' '));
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

  // 왜 찾았는지 한 줄로 — “본문 일치 · …그 문장…” 처럼
  var WHERE_LABEL = {
    title: '제목 일치', meta: '분류 일치', tag: '태그 일치',
    note: '내용 일치', doc: '본문 일치', comment: '댓글 일치'
  };
  function snippetFrom(text, token) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    var tok = String(token || '').trim();
    var at = tok ? s.toLowerCase().indexOf(tok.toLowerCase()) : -1;
    if (at < 0) return s.slice(0, 44) + (s.length > 44 ? '…' : '');
    var start = Math.max(0, at - 14);
    var end = Math.min(s.length, at + tok.length + 30);
    return (start > 0 ? '…' : '') + s.slice(start, end) + (end < s.length ? '…' : '');
  }
  function matchNote(it, q) {
    var keys = String(q || '').split(/\s+/);
    var got = [];
    for (var i = 0; i < keys.length; i++) { if (normKey(keys[i])) got.push(keys[i]); }
    if (!got.length) return null;
    var p = textParts(it);
    var fields = [
      { key: 'title', text: p.title },
      { key: 'comment', text: p.comment },
      { key: 'doc', text: p.doc },
      { key: 'note', text: p.note },
      { key: 'meta', text: p.meta },
      { key: 'tag', text: p.tag }
    ];
    var where = '', token = '';
    for (var f = 0; f < fields.length && !where; f++) {
      var hay = normKey(fields[f].text);
      if (!hay) continue;
      for (var k = 0; k < got.length; k++) {
        if (hay.indexOf(normKey(got[k])) >= 0) { where = fields[f].key; token = got[k]; break; }
      }
    }
    if (!where) return null;
    var src = '';
    for (var g = 0; g < fields.length; g++) if (fields[g].key === where) src = fields[g].text;
    return {
      where: where,
      label: WHERE_LABEL[where] || '',
      snippet: where === 'title' ? '' : snippetFrom(src, token)
    };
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
      }),
      normItem({
        id: 'demo_gdoc', cat: 'kss', sub: 'science', kind: 'gdoc',
        title: '예시 · 구글독스 본문 바로 보기',
        mime: 'application/vnd.google-apps.document',
        docBody: [
          { t: 'title', text: '구글독스 자료, 이렇게 보여요' },
          { t: 'p', text: '드라이브 연결을 해 두면 구글독스 문서의 본문을 그대로 읽어 와서 화면 안에 웹글처럼 펼쳐 보여 줍니다. 아래로 내리면 내 소감도 댓글처럼 남길 수 있어요.' },
          { t: 'h1', text: '1. 본문' },
          { t: 'p', text: '제목·문단·목록·표를 그대로 살려서 보여 줍니다. 원본이 필요하면 위의 “원본 열기”를 누릅니다.' },
          { t: 'li', text: 'PDF는 지금처럼 화면 안 미리보기로' },
          { t: 'li', text: '구글독스는 본문이 바로 풀려서' },
          { t: 'quote', text: '소감은 댓글처럼 쌓이고, 사진도 붙일 수 있어요.' },
          { t: 'table', rows: [['자료', '보이는 모습'], ['PDF', '미리보기 창'], ['구글독스', '본문 글']] }
        ],
        comments: [{ id: 'demo_cm1', at: stamp, text: '본문이 바로 보이니까 찾기가 훨씬 편해요.', images: [] }],
        tags: ['예시', '사용법'], created: stamp, updated: stamp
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
    LIMITS: {
      MAX_COMMENTS: MAX_COMMENTS,
      MAX_COMMENT_CHARS: MAX_COMMENT_CHARS,
      MAX_IMAGES_PER_COMMENT: MAX_IMAGES_PER_COMMENT,
      MAX_IMAGE_CHARS: MAX_IMAGE_CHARS,
      MAX_DOC_TEXT: MAX_DOC_TEXT,
      MAX_SYNC_CHARS: MAX_SYNC_CHARS
    },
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
    normBlocks: normBlocks,
    blocksText: blocksText,
    normImages: normImages,
    normComments: normComments,
    commentCount: commentCount,
    commentImageCount: commentImageCount,
    mergeComments: mergeComments,
    addComment: addComment,
    updateComment: updateComment,
    delComment: delComment,
    imageTarget: imageTarget,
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
    matchNote: matchNote,
    textParts: textParts,
    snippetFrom: snippetFrom,
    WHERE_LABEL: WHERE_LABEL,
    filterItems: filterItems,
    sortItems: sortItems,
    countBy: countBy,
    stats: stats,
    recentItems: recentItems,
    exportObject: exportObject,
    importObject: importObject,
    demoItems: demoItems,
    GUIDE_KEY: GUIDE_KEY,
    normGuideArchive: normGuideArchive,
    loadGuide: loadGuide,
    saveGuide: saveGuide,
    guideArticle: guideArticle,
    guideStats: guideStats,
    guideComments: guideComments,
    guideCommentCount: guideCommentCount,
    guideFindComment: guideFindComment,
    guideAddComment: guideAddComment,
    guideUpdateComment: guideUpdateComment,
    guideDelComment: guideDelComment,
    guideMergeComments: guideMergeComments
  };
})(typeof window !== 'undefined' ? window : this);
