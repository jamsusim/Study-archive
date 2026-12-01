/**
 * 학습 자료실 — 내 구글 드라이브 연결 (Apps Script 웹 앱)
 *
 * 이 파일은 사용자가 직접 자기 구글 계정에 붙여 넣어 쓰는 예제입니다.
 * 저장소에는 폴더 ID나 개인 자료가 들어 있지 않습니다.
 *
 * ── 무엇을 하나요? ────────────────────────────────────────
 *  · 읽기  : 콘텐츠 폴더에 있는 PDF·이미지 목록을 앱에 돌려줍니다.
 *            구글독스 문서는 본문(제목·문단·목록·표)까지 읽어 함께 보냅니다.
 *  · 저장  : 앱에서 적은 노트·체크리스트·내 소감(사진 포함)·완료/인쇄/즐겨찾기 표시·
 *            최근에 연 시각을 같은 폴더 안의 '_study_archive_state.json' 파일 하나에 담아 둡니다.
 *            (이 파일은 목록에 나오지 않게 걸러 냅니다.)
 *  그래서 폰에서 표시한 완료가 PC에도, PC에서 적은 노트가 폰에도 그대로 보입니다.
 *
 * ── 설치 순서 ──────────────────────────────────────────────
 * 1. https://script.google.com → 새 프로젝트 (자료가 있는 계정으로 로그인)
 * 2. 편집기 내용을 모두 지우고 이 파일을 붙여 넣고 저장
 *    · 아래 ACCESS_WORD 의 '여기에_비밀번호_입력'을 나만 아는 단어로 바꿔 주세요.
 * 3. 배포 → 새 배포 → 유형: 웹 앱
 *      · 실행 계정: 나
 *      · 액세스: 모든 사용자
 *    → 배포 → 권한 승인 → 나오는 웹 앱 주소(…/exec) 복사
 * 4. 학습 자료실 앱 → 설정·백업 → 웹 앱 주소와 콘텐츠 폴더 주소, 비밀 암호를 넣고
 *    “연결 시험 및 불러오기”를 누릅니다.
 *
 * ── 비밀 단어(중요) ────────────────────────────────────────
 * ACCESS_WORD 에 아무 글자나 넣으면, 그 글자를 아는 요청에만 응답합니다.
 * 앱 설정의 “비밀 암호” 칸에 같은 글자를 넣어 두세요.
 *  · 단어를 정하지 않으면(비어 있거나 '여기에_비밀번호_입력' 그대로):
 *      읽기(목록)만 됩니다. 저장(노트·표시)은 거부하니 꼭 단어를 정해 주세요.
 *  · 액세스를 “모든 사용자”로 두면 주소를 아는 사람이 파일 이름 목록만 볼 수 있습니다.
 *    파일 자체는 그 사람의 구글 로그인 권한이 없으면 열리지 않습니다.
 *  · 코드를 안 고치고 단어를 바꾸려면: 프로젝트 설정 → 스크립트 속성에
 *    이름 ACCESS_WORD, 값 (내 단어) 를 넣으면 그 값이 먼저 쓰입니다.
 */

var ACCESS_WORD = '여기에_비밀번호_입력';   // 예: 'mylibrary7'
var STATE_FILE = '_study_archive_state.json';
var APP_NAME = 'study-archive';
var SCHEMA = 1;
var MAX_FILES = 3000;          // 한 번에 돌려줄 파일 수 상한
var MAX_DEPTH = 6;             // 폴더를 파고들 최대 깊이
var MAX_STATE_CHARS = 3000000; // 저장할 수 있는 글자 수 상한(약 3MB — 소감 사진까지 담는다)

/* ── 구글독스 본문 ────────────────────────────────────────
   목록의 문서마다 본문(제목·문단·목록·표)을 읽어 앱에 같이 보낸다.
   앱은 이 본문을 iframe 대신 웹글처럼 화면에 펼쳐 보여 준다. */
var DOC_MIME = 'application/vnd.google-apps.document';
var MAX_DOC_CHARS = 12000;        // 문서 한 개에서 읽는 글자 수 상한
var MAX_DOC_TOTAL_CHARS = 300000; // 한 번에 돌려줄 전체 본문 글자 수 상한
var MAX_DOC_BLOCKS = 600;         // 문서 한 개의 블록(문단) 수 상한
var DOC_CACHE_SEC = 21600;        // 6시간 — 같은 수정본은 다시 읽지 않는다

/* ── 앱이 부르는 곳 (읽기) ─────────────────────────────────
   GET  …/exec?action=pull&folder=폴더주소&pin=암호
   GET  …/exec?action=pull&folder=폴더주소&pin=암호&callback=함수이름   (JSONP)
   GET  …/exec?action=ping&pin=암호                                    (연결 확인)
   action 을 빼고 부르면 예전처럼 목록만 돌려줍니다(pull).            */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = callback_(p.callback);
  var out;
  try {
    var action = String(p.action || 'pull').toLowerCase();
    if (action === 'list') action = 'pull';
    if (action !== 'pull' && action !== 'ping') {
      throw fail_('action', '알 수 없는 요청이에요.');
    }
    if (!wordOk_(pin_(p))) throw fail_('pin', '비밀 단어가 맞지 않습니다.');

    if (action === 'ping') {
      out = { ok: true, app: APP_NAME, version: 3, action: 'ping', time: now_(), folder: null };
      if (p.folder) {
        try {
          var f0 = openFolder_(p.folder);
          out.folder = { id: f0.getId(), name: f0.getName() };
        } catch (e0) { out.folder = null; }
      }
      return respond_(out, cb);
    }

    if (!p.folder) throw fail_('folder', 'folder(콘텐츠 폴더 주소나 ID)를 넣어 주세요.');
    var folder = openFolder_(p.folder);

    // docs=0 으로 부르면 본문 읽기를 건너뛴다(목록이 많을 때 빠르게)
    var wantDocs = String(p.docs == null ? '1' : p.docs) !== '0';

    var files = [];
    var counters = { folders: 0, truncated: false, docs: 0, docsFailed: 0, docsTruncated: false, docChars: { left: MAX_DOC_TOTAL_CHARS } };
    walk_(folder, [folder.getName()], files, 0, counters, wantDocs);

    var saved = readState_(folder);
    out = {
      ok: true,
      app: APP_NAME,
      version: 3,
      action: 'pull',
      folder: { id: folder.getId(), name: folder.getName() },
      files: files,                 // 예전 앱과의 호환을 위해 같은 목록을 한 번 더
      driveItems: files,
      folders: counters.folders,
      truncated: counters.truncated,
      docs: counters.docs,
      docsFailed: counters.docsFailed,
      docsTruncated: counters.docsTruncated,
      hasState: !!saved,
      stateUpdatedAt: saved ? saved.updatedAt : '',
      state: saved ? { items: saved.items, updatedAt: saved.updatedAt } : null,
      generatedAt: now_()
    };
  } catch (err) {
    out = errorOut_(err);
  }
  return respond_(out, cb);
}

/* ── 앱이 보내는 곳 (쓰기) ─────────────────────────────────
   POST …/exec   Content-Type: text/plain;charset=utf-8
   본문: { action:"push", folder:"콘텐츠 폴더 주소", pin:"암호",
           state:{ items:[...], updatedAt:"2026-11-29T13:46:00" } }
   (브라우저의 사전 요청(CORS preflight)을 피하려고 text/plain 으로 받습니다) */

function doPost(e) {
  var out;
  try {
    var body = postBody_(e);
    if (!body) throw fail_('body', '보낸 내용을 읽지 못했어요.');

    var action = String(body.action || (body.state ? 'push' : 'pull')).toLowerCase();
    if (action !== 'push') {
      throw fail_('action', '저장은 action=push 로 보내 주세요.');
    }
    if (!wordSet_()) {
      throw fail_('setup', "스크립트 맨 위 ACCESS_WORD 의 '여기에_비밀번호_입력'을 나만 아는 단어로 바꿔 주세요.");
    }
    if (!wordOk_(pin_(body))) throw fail_('pin', '비밀 단어가 맞지 않습니다.');

    var ref = String(body.folder || '').trim();
    if (!ref) throw fail_('folder', '폴더 주소(folder)를 함께 보내 주세요.');
    var folder = openFolder_(ref);

    var state = body.state;
    if (!state || typeof state !== 'object') throw fail_('body', '저장할 내용(state)이 비어 있어요.');
    var items = isArray_(state.items) ? state.items : [];
    var updatedAt = String(state.updatedAt || now_());
    var text = JSON.stringify({
      app: APP_NAME,
      version: SCHEMA,
      updatedAt: updatedAt,
      items: items
    });
    if (text.length > MAX_STATE_CHARS) {
      throw fail_('size', '저장할 내용이 너무 큽니다(' + text.length + '자). 사진·파일은 드라이브에만 두고, 노트만 동기화해 주세요.');
    }

    var file = writeState_(folder, text);
    out = {
      ok: true,
      app: APP_NAME,
      version: 3,
      action: 'push',
      updatedAt: updatedAt,
      counts: { items: items.length },
      stateFile: { id: file.getId(), name: file.getName(), size: text.length },
      time: now_()
    };
  } catch (err) {
    out = errorOut_(err);
  }
  return respond_(out, '');
}

/* ── 암호 ─────────────────────────────────────────────── */

function fail_(code, message) {
  return { code: code, message: message };
}

function errorOut_(err) {
  return {
    ok: false,
    code: String((err && err.code) || 'error'),
    error: String((err && err.message) || err || '알 수 없는 오류')
  };
}

// 스크립트 속성(ACCESS_WORD)이 있으면 그쪽을 먼저 쓴다 (코드를 안 고치고 바꿀 수 있게)
function word_() {
  var fromProps = '';
  try {
    fromProps = PropertiesService.getScriptProperties().getProperty('ACCESS_WORD') || '';
  } catch (e0) { fromProps = ''; }
  return String(fromProps || ACCESS_WORD || '').trim();
}

function wordSet_() {
  var w = word_();
  return !!w && w.indexOf('여기에') !== 0;
}

function wordOk_(v) {
  if (!wordSet_()) return true;              // 단어를 안 정했으면 읽기는 예전처럼 열어 둔다
  return String(v == null ? '' : v) === word_();
}

function pin_(p) {
  return String((p && (p.pin != null ? p.pin : p.token)) || '');
}

/* ── 응답 ─────────────────────────────────────────────── */

function respond_(obj, callback) {
  var body = JSON.stringify(obj);
  if (callback) {
    return ContentService
      .createTextOutput(String(callback) + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function callback_(v) {
  var s = String(v == null ? '' : v).replace(/[^A-Za-z0-9_$.]/g, '');
  return s || '';
}

function postBody_(e) {
  var raw = (e && e.postData && e.postData.contents) || '';
  if (raw) {
    try { return JSON.parse(raw); } catch (err) { return null; }
  }
  var p = (e && e.parameter) || {};
  if (p.state) {
    try { return { action: p.action || 'push', folder: p.folder, pin: p.pin, state: JSON.parse(p.state) }; }
    catch (err) { return null; }
  }
  return null;
}

/* ── 폴더 열기 ────────────────────────────────────────── */

function folderId_(ref) {
  var s = String(ref || '').trim();
  var m = s.match(/\/folders\/([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  m = s.match(/[?&]id=([A-Za-z0-9_-]{10,})/);
  if (m) return m[1];
  if (/^[A-Za-z0-9_-]{10,}$/.test(s)) return s;
  return '';
}

function openFolder_(ref) {
  var id = folderId_(ref);
  if (!id) throw fail_('folder', '폴더 주소를 알아보지 못했습니다. 드라이브 폴더 주소를 그대로 붙여 주세요.');
  try {
    return DriveApp.getFolderById(id);
  } catch (err) {
    throw fail_('folder', '폴더를 찾을 수 없습니다. 주소를 확인하고, 스크립트를 폴더가 있는 계정으로 만들었는지 봐 주세요.');
  }
}

/* ── 목록 (읽기) ──────────────────────────────────────── */

/** 폴더를 따라 내려가며 파일 목록을 모은다 (첫 칸은 사용자가 고른 폴더 이름이라 뺀다) */
function walk_(folder, path, files, depth, counters, wantDocs) {
  if (files.length >= MAX_FILES) { counters.truncated = true; return; }

  var it = folder.getFiles();
  while (it.hasNext()) {
    if (files.length >= MAX_FILES) { counters.truncated = true; break; }
    var f = it.next();
    var name = String(f.getName() || '');
    if (name === STATE_FILE) continue;   // 앱이 쓰는 상태 파일은 자료로 세지 않는다
    var mime = String(f.getMimeType() || '');
    var entry = {
      id: f.getId(),
      name: name,
      mimeType: mime,
      modifiedTime: timeStr_(f.getLastUpdated()),
      size: safeSize_(f),
      url: safeUrl_(f),
      path: path.slice(1).join('/')
    };
    // 구글독스는 본문을 같이 읽어 보낸다 (읽지 못해도 목록은 그대로 돌려준다)
    if (wantDocs && mime === DOC_MIME) {
      var doc = docMeta_(f, counters);
      entry.docBody = doc.blocks;
      entry.docText = doc.text;
      entry.docAt = doc.at;
      entry.docStatus = doc.status;
      counters.docs++;
      if (doc.status === 'error') counters.docsFailed++;
      if (doc.truncated) counters.docsTruncated = true;
    }
    files.push(entry);
  }

  if (depth >= MAX_DEPTH) return;
  var subs = folder.getFolders();
  while (subs.hasNext()) {
    var sub = subs.next();
    counters.folders++;
    walk_(sub, path.concat([sub.getName()]), files, depth + 1, counters, wantDocs);
  }
}

/* ── 구글독스 본문 읽기 ─────────────────────────────────── */

/** 문서 하나의 본문 블록을 읽는다. 실패해도 목록 전체가 깨지지 않게 감싼다. */
function docMeta_(file, counters) {
  var id = String(file.getId());
  var at = timeStr_(file.getLastUpdated());
  var left = (counters && counters.docChars) ? counters.docChars.left : MAX_DOC_TOTAL_CHARS;
  if (left <= 0) return { blocks: [], text: '', at: at, status: 'skipped', truncated: true };

  var key = 'sa_doc_' + id;
  var cached = cacheGet_(key);
  if (cached && String(cached.at || '') === String(at || '')) {
    counters.docChars.left -= String(cached.text || '').length;
    return { blocks: cached.blocks || [], text: String(cached.text || ''), at: at, status: 'ok', truncated: !!cached.truncated };
  }

  var read;
  try {
    var doc = DocumentApp.openById(id);
    read = readDoc_(doc, Math.min(MAX_DOC_CHARS, left));
  } catch (err) {
    return { blocks: [], text: '', at: at, status: 'error', truncated: false };
  }
  counters.docChars.left -= String(read.text || '').length;
  cachePut_(key, { at: at, blocks: read.blocks, text: read.text, truncated: read.truncated });
  return { blocks: read.blocks, text: read.text, at: at, status: 'ok', truncated: read.truncated };
}

/** 본문을 앱이 그리기 쉬운 블록으로 — {t:'h1'|'p'|'li'|'quote'|'table'|'hr', text, rows} */
function readDoc_(doc, limit) {
  var blocks = [], texts = [], chars = 0, truncated = false;
  var body = doc.getBody();
  var n = 0;
  try { n = body.getNumChildren(); } catch (e0) { n = 0; }

  for (var i = 0; i < n; i++) {
    if (chars >= limit || blocks.length >= MAX_DOC_BLOCKS) { truncated = true; break; }
    var child = body.getChild(i);
    var type = '';
    try { type = child.getType(); } catch (e1) { continue; }

    if (typeIs_(type, 'TABLE')) {
      var table = tableBlocks_(child, limit - chars);
      chars += table.chars;
      if (table.rows.length) { blocks.push({ t: 'table', rows: table.rows }); texts.push(table.text); }
      if (table.truncated) truncated = true;
      continue;
    }
    if (typeIs_(type, 'HORIZONTAL_RULE')) { blocks.push({ t: 'hr' }); continue; }

    var raw = '';
    try { raw = String(child.asText().getText() || ''); } catch (e2) { raw = ''; }
    var piece = oneLine_(raw);
    if (!piece) continue;

    var t = typeIs_(type, 'LIST_ITEM') ? 'li' : headingOf_(child, type);
    var room = limit - chars;
    if (piece.length > room) { piece = piece.slice(0, Math.max(0, room)); truncated = true; }
    if (!piece) { truncated = true; break; }

    var block = { t: t, text: piece };
    if (t === 'li') {
      var lv = 0;
      try { lv = Math.min(3, Math.max(0, Number(child.asListItem().getNestingLevel()) || 0)); } catch (e3) { lv = 0; }
      block.level = lv;
    }
    blocks.push(block);
    texts.push(piece);
    chars += piece.length;
  }

  return { blocks: blocks, text: texts.join('\n'), truncated: truncated };
}

/** 표는 줄·칸 수를 줄여서 블록으로 (큰 표 하나가 응답을 삼키지 않게) */
function tableBlocks_(child, limit) {
  var rows = [], texts = [], chars = 0, truncated = false;
  var table = null;
  try { table = child.asTable(); } catch (e0) { table = null; }
  if (!table) return { rows: rows, text: '', chars: 0, truncated: false };

  var rowCount = 0;
  try { rowCount = table.getNumRows(); } catch (e1) { rowCount = 0; }
  for (var r = 0; r < rowCount && r < 30; r++) {
    var cells = [], row = null;
    try { row = table.getRow(r); } catch (e2) { row = null; }
    if (!row) continue;
    var cellCount = 0;
    try { cellCount = row.getNumCells(); } catch (e3) { cellCount = 0; }
    for (var c = 0; c < cellCount && c < 8; c++) {
      var text = '';
      try { text = oneLine_(row.getCell(c).getText()); } catch (e4) { text = ''; }
      cells.push(text.slice(0, 240));
      chars += cells[cells.length - 1].length;
    }
    if (cells.length) { rows.push(cells); texts.push(cells.join(' ')); }
    if (chars >= limit) { truncated = true; break; }
  }
  return { rows: rows, text: texts.join('\n'), chars: chars, truncated: truncated || rowCount > rows.length };
}

function headingOf_(child, type) {
  var h = '';
  try { h = String(child.asParagraph().getHeading() || '').toUpperCase(); } catch (e0) { h = ''; }
  if (h === 'TITLE') return 'title';
  if (h === 'SUBTITLE') return 'subtitle';
  if (h === 'HEADING1') return 'h1';
  if (h === 'HEADING2') return 'h2';
  if (h === 'HEADING3' || h === 'HEADING4' || h === 'HEADING5' || h === 'HEADING6') return 'h3';
  if (typeIs_(type, 'TITLE')) return 'title';
  if (typeIs_(type, 'SUBTITLE')) return 'subtitle';
  return 'p';
}

/** ElementType 상수와 글자 이름 둘 다 받아 준다 */
function typeIs_(type, name) {
  try {
    var e = DocumentApp.ElementType[name];
    if (e !== undefined && e !== null && type === e) return true;
  } catch (e0) { /* 아래 글자 비교로 */ }
  return String(type) === name;
}

function oneLine_(s) {
  return String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

/* ── 문서 본문 캐시 (같은 수정본은 다시 읽지 않는다) ──── */
function cacheGet_(key) {
  try {
    var raw = CacheService.getScriptCache().get(key);
    if (!raw) return null;
    var v = JSON.parse(raw);
    return (v && typeof v === 'object') ? v : null;
  } catch (e0) { return null; }
}
function cachePut_(key, obj) {
  try {
    var raw = JSON.stringify(obj);
    if (raw.length > 95000) return false;   // 캐시 한 칸(100KB)을 넘으면 넣지 않는다
    CacheService.getScriptCache().put(key, raw, DOC_CACHE_SEC);
    return true;
  } catch (e1) { return false; }
}

function timeStr_(d) {
  try { return d ? d.toISOString() : ''; } catch (e0) { return String(d || ''); }
}

function safeSize_(f) {
  try { return f.getSize(); } catch (e0) { return 0; }
}

function safeUrl_(f) {
  try { return f.getUrl(); } catch (e0) { return ''; }
}

/* ── 상태 파일 (읽기·쓰기) ─────────────────────────────── */

function stateFile_(folder) {
  var it = folder.getFilesByName(STATE_FILE);
  if (it.hasNext()) return it.next();
  return null;
}

function readState_(folder) {
  var file = stateFile_(folder);
  if (!file) return null;
  var text = fileText_(file);
  if (!text) return null;
  try {
    var data = JSON.parse(text);
    if (!data || typeof data !== 'object') return null;
    var items = isArray_(data.items) ? data.items : [];
    return {
      items: items,
      updatedAt: String(data.updatedAt || ''),
      file: file
    };
  } catch (err) {
    return null;   // 망가진 파일은 없는 것으로 보고 앱의 기록으로 다시 채우게 둔다
  }
}

function fileText_(file) {
  try {
    if (file.getBlob) return String(file.getBlob().getDataAsString('UTF-8') || '');
  } catch (e0) { /* 아래 방법으로 한 번 더 */ }
  try {
    return String(file.getAs('text/plain').getDataAsString('UTF-8') || '');
  } catch (e1) {
    return '';
  }
}

function writeState_(folder, text) {
  var lock = LockService.getScriptLock();
  var locked = false;
  try {
    locked = lock.tryLock(10000);
  } catch (e0) { locked = false; }
  if (!locked) {
    throw fail_('busy', '다른 곳에서 동시에 저장하고 있어요. 잠시 뒤 다시 시도해 주세요.');
  }
  try {
    var file = stateFile_(folder);
    if (file) {
      file.setContent(text);
      return file;
    }
    return folder.createFile(STATE_FILE, text, 'application/json');
  } finally {
    if (lock) lock.releaseLock();
  }
}

/* ── 작은 도우미 ──────────────────────────────────────── */

function isArray_(v) {
  return Object.prototype.toString.call(v) === '[object Array]';
}

function now_() {
  return new Date().toISOString();
}

/** 편집기에서 한 번 실행해 보는 확인용 (아무 것도 바뀌지 않음) */
function checkSetup() {
  Logger.log('이 스크립트는 웹 앱으로 배포한 뒤 앱에서 호출합니다.');
  Logger.log('ACCESS_WORD=%s / 저장 파일=%s', wordSet_() ? '(정해짐)' : '(아직 안 정함 — 저장은 거부됩니다)', STATE_FILE);
}

/** 편집기에서 폴더와 상태 파일을 확인해 보고 싶을 때: checkFolder('콘텐츠 폴더 주소') */
function checkFolder(ref) {
  var folder = openFolder_(ref);
  var files = [];
  walk_(folder, [folder.getName()], files, 0, { folders: 0, truncated: false }, false);
  Logger.log('폴더: %s / 파일 %s개', folder.getName(), files.length);
  var saved = readState_(folder);
  Logger.log('상태 파일: %s', saved ? ('있음 · 자료 ' + saved.items.length + '개 · ' + saved.updatedAt) : '아직 없음');
  return folder.getName();
}
