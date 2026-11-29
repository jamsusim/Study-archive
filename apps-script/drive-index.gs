/**
 * 학습 자료실 — 내 구글 드라이브 폴더 목록 내보내기 (Apps Script 웹 앱)
 *
 * 이 파일은 사용자가 직접 자기 구글 계정에 붙여 넣어 쓰는 예제입니다.
 * 저장소에는 폴더 ID나 개인 자료가 들어 있지 않습니다.
 *
 * ── 설치 순서 ──────────────────────────────────────────────
 * 1. https://script.google.com → 새 프로젝트 (자료가 있는 계정으로 로그인)
 * 2. 편집기 내용을 모두 지우고 이 파일을 붙여 넣고 저장
 * 3. 배포 → 새 배포 → 유형: 웹 앱
 *      · 실행 계정: 나
 *      · 액세스: 모든 사용자
 *    → 배포 → 권한 승인 → 나오는 웹 앱 주소(…/exec) 복사
 * 4. 학습 자료실 앱 → 설정·백업 → 웹 앱 주소에 붙여넣기
 *    폴더 주소에는 자료실 폴더(예: 콘텐츠)의 주소를 넣고 “지금 불러오기”
 *
 * ── 비밀 단어(선택) ────────────────────────────────────────
 * ACCESS_WORD 에 아무 글자나 넣으면, 그 글자를 아는 요청에만 응답합니다.
 * 앱 설정의 “비밀 단어” 칸에 같은 글자를 넣어 두세요.
 * (액세스를 “모든 사용자”로 두면 주소를 아는 사람이 파일 이름 목록만 볼 수 있습니다.
 *  파일 자체는 그 사람의 구글 로그인 권한이 없으면 열리지 않습니다.)
 */

var ACCESS_WORD = '';     // 예: 'mylibrary7'  (비워 두면 누구나 목록을 읽을 수 있음)
var MAX_FILES = 3000;     // 한 번에 돌려줄 파일 수 상한
var MAX_DEPTH = 6;        // 폴더를 파고들 최대 깊이

function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try {
    if (ACCESS_WORD && String(p.token || '') !== ACCESS_WORD) {
      throw new Error('비밀 단어가 맞지 않습니다.');
    }
    if (!p.folder) throw new Error('folder(자료실 폴더 주소나 ID)를 넣어 주세요.');

    var folder = openFolder_(p.folder);
    var files = [];
    var counters = { folders: 0, truncated: false };
    walk_(folder, [folder.getName()], files, 0, counters);

    out = {
      ok: true,
      folder: { id: folder.getId(), name: folder.getName() },
      files: files,
      folders: counters.folders,
      truncated: counters.truncated,
      generatedAt: new Date().toISOString()
    };
  } catch (err) {
    out = { ok: false, error: String((err && err.message) || err) };
  }
  return respond_(out, p.callback);
}

/** JSONP(스크립트 방식) 요청도 받아 준다 */
function respond_(obj, callback) {
  var body = JSON.stringify(obj);
  if (callback) {
    return ContentService
      .createTextOutput(String(callback) + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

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
  if (!id) throw new Error('폴더 주소를 알아보지 못했습니다. 드라이브 폴더 주소를 그대로 붙여 주세요.');
  return DriveApp.getFolderById(id);
}

/** 폴더를 따라 내려가며 파일 목록을 모은다 (첫 칸은 사용자가 고른 폴더 이름이라 뺀다) */
function walk_(folder, path, files, depth, counters) {
  if (files.length >= MAX_FILES) { counters.truncated = true; return; }

  var it = folder.getFiles();
  while (it.hasNext()) {
    if (files.length >= MAX_FILES) { counters.truncated = true; break; }
    var f = it.next();
    files.push({
      id: f.getId(),
      name: f.getName(),
      mimeType: f.getMimeType(),
      modifiedTime: timeStr_(f.getLastUpdated()),
      size: safeSize_(f),
      url: safeUrl_(f),
      path: path.slice(1).join('/')
    });
  }

  if (depth >= MAX_DEPTH) return;
  var subs = folder.getFolders();
  while (subs.hasNext()) {
    var sub = subs.next();
    counters.folders++;
    walk_(sub, path.concat([sub.getName()]), files, depth + 1, counters);
  }
}

function timeStr_(d) {
  try { return d ? d.toISOString() : ''; } catch (e) { return String(d || ''); }
}

function safeSize_(f) {
  try { return f.getSize(); } catch (e) { return 0; }
}

function safeUrl_(f) {
  try { return f.getUrl(); } catch (e) { return ''; }
}

/** 편집기에서 한 번 실행해 보는 확인용 (아무 것도 바뀌지 않음) */
function checkSetup() {
  Logger.log('이 스크립트는 웹 앱으로 배포한 뒤 앱에서 호출합니다. ACCESS_WORD=%s', ACCESS_WORD || '(없음)');
}
