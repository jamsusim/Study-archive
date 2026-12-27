"""영어 흘려듣기 TV UI·연동 검사 — 실제 Chromium(폰 390×844, 데스크톱 1280×800)에서 눌러 본다.

    LD_LIBRARY_PATH=<chromium libs> python3 projects/study-archive/english-listen/tests/run_ui_test.py
    ... run_ui_test.py --live https://jamsusim.github.io/Study-archive/english-listen/

- 기본(로컬): english-listen/ 과 reading-portfolio/ 를 같은 출처(localhost)로 열어
  시간대(안/밖), 남은 시간, 필터·검색, 시청 표시, 평점, 엄마 관리(PIN 4788), 추가 영상,
  백업, 그리고 reading-portfolio 인박스 → 학습노트 '흘듣' 자동 기록·평점 수정 시 같은 줄 고치기까지 확인한다.
- --live: 배포된 주소에서 구조·시간대·플레이어 준비·스크린샷만 가볍게 확인한다.
스크린샷은 handoffs/🎧-영어-흘려듣기-tv-웹앱-수정/shots/ 에 저장된다.
"""
import base64
import json
import os
import shutil
import sys
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))          # .../english-listen
STUDY_ROOT = os.path.abspath(os.path.join(ROOT, ".."))    # .../Study-archive
WORKSPACE = os.path.abspath(os.path.join(STUDY_ROOT, "..", ".."))
RP_DIR = os.path.join(WORKSPACE, "projects", "reading-portfolio")
HANDOFF = os.path.join(WORKSPACE, "handoffs", "🔧-영어-흘려듣기-tv-수정-포트폴리오-연동-60분-목표-재생시간")
SHOTS = os.path.join(HANDOFF, "shots")
os.makedirs(SHOTS, exist_ok=True)


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve(directory, port):
    httpd = ThreadingHTTPServer(("127.0.0.1", port), partial(Quiet, directory=directory))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


# 로컬 검사에서는 실제 YouTube IFrame 대신 같은 규격의 가짜 플레이어를 쓴다.
# (헤드리스 크롬은 유튜브가 버퍼링에서 멈춰 재생 상태가 마음대로 바뀌므로, 상태를 정확히 통제하기 위해서다.
#  실제 임베드가 만들어지는지는 --live 검사에서 확인한다.)
YT_STUB = """
(function () {
  window.__ytState = -1;
  window.__ytPlayers = [];
  window.__ytEmit = function (s) {
    window.__ytState = s;
    window.__ytPlayers.forEach(function (p) { if (p._onState) p._onState({ data: s, target: p }); });
  };
  function FakePlayer(elOrId, opts) {
    var self = this;
    opts = opts || {};
    var el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    var host = opts.host || 'https://www.youtube.com';
    var vid = opts.videoId || '';
    var ifr = document.createElement('iframe');
    ifr.id = (el && el.id) ? el.id : 'playerMount';
    ifr.setAttribute('allow', 'autoplay');
    ifr.setAttribute('allowfullscreen', '');
    ifr.src = host + '/embed/' + vid + '?enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    if (el && el.parentNode) el.parentNode.replaceChild(ifr, el);
    this._ifr = ifr; this._host = host; this._vid = vid; this._opts = opts;
    this._onState = opts.events && opts.events.onStateChange;
    window.__ytPlayers.push(this);
    window.__ytState = -1;
    if (opts.events && opts.events.onReady) setTimeout(function () { opts.events.onReady({ target: self }); }, 10);
  }
  FakePlayer.prototype.loadVideoById = function (id) {
    this._vid = id;
    this._ifr.src = this._host + '/embed/' + id + '?enablejsapi=1&origin=' + encodeURIComponent(location.origin);
    window.__ytState = -1;
  };
  FakePlayer.prototype.cueVideoById = FakePlayer.prototype.loadVideoById;
  FakePlayer.prototype.getPlayerState = function () { return window.__ytState; };
  FakePlayer.prototype.getCurrentTime = function () { return 0; };
  FakePlayer.prototype.playVideo = function () { window.__ytEmit(1); };
  FakePlayer.prototype.pauseVideo = function () { window.__ytEmit(2); };
  FakePlayer.prototype.seekTo = function () {};
  FakePlayer.prototype.destroy = function () { if (this._ifr && this._ifr.parentNode) this._ifr.parentNode.removeChild(this._ifr); };
  window.YT = { Player: FakePlayer, PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 } };
})();
"""


def local_ctx(browser, **kw):
    ctx = browser.new_context(**kw)
    ctx.add_init_script(YT_STUB)
    return ctx


def watch(page, label, errors, ignore_substrings=("youtube", "googlevideo")):
    """앱 자체의 콘솔 오류·페이지 오류·4xx/5xx 응답을 모은다.
    YouTube IFrame 내부 요청(재생 권한 확인 등)은 YouTube 쪽에서 나오는 것이라 따로 본다."""
    def push(kind, text, url=""):
        hay = (text + " " + url).lower()
        for s in ignore_substrings:
            if s in hay:
                return
        errors.append("[%s] %s: %s" % (label, kind, (text + (" @ " + url if url else ""))[:300]))
    page.on("console", lambda m: push("console." + m.type, m.text, (m.location or {}).get("url", "")) if m.type == "error" else None)
    page.on("pageerror", lambda e: push("pageerror", str(e)))
    page.on("response", lambda r: push("http", str(r.status), r.url) if r.status >= 400 else None)
    page.on("dialog", lambda d: d.accept())


def overflow(page):
    return page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth")


def main():
    live = None
    if "--live" in sys.argv:
        live = sys.argv[sys.argv.index("--live") + 1]

    checks = []
    errors = []

    def ok(name, cond, extra=""):
        checks.append((name, bool(cond), extra))
        print(("PASS " if cond else "FAIL ") + name + ((" — " + str(extra)) if extra and not cond else ""))

    # ── 자료 검사 (파이썬 쪽) ─────────────────────────────
    data_js = open(os.path.join(ROOT, "assets", "data.js"), encoding="utf-8").read()
    data = json.loads(data_js[data_js.index("{"):data_js.rindex("}") + 1])
    vids = data["videos"]
    cat_count = {}
    lvl_count = {}
    for v in vids:
        cat_count[v["cat"]] = cat_count.get(v["cat"], 0) + 1
        lvl_count[v["level"]] = lvl_count.get(v["level"], 0) + 1
    ok("내장 영상 50편", len(vids) == 50, len(vids))
    ok("분류별 편수 (JD3 12·과학 12·스토리 8·재미 8·도전 10)", cat_count == {"jd3": 12, "science": 12, "story": 8, "fun": 8, "challenge": 10}, cat_count)
    ok("단계 배지 (JD3 12 · JD4 29 · JD5 8 · JD6 1)", lvl_count == {"JD3": 12, "JD4": 29, "JD5": 8, "JD6": 1}, lvl_count)
    ok("도전용 분류 칩 있음", any(c["id"] == "challenge" and "JD4~JD6" in c["label"] and "도전" in c["label"] for c in data["categories"]), [c["label"] for c in data["categories"]])
    ok("영상 ID 중복 없음", len({v["id"] for v in vids}) == len(vids))
    ok("모든 영상 ID 11자리", all(len(v["id"]) == 11 for v in vids))
    ok("모든 영상 길이 있음", all(v["dur"] > 0 for v in vids))

    forbidden = ["시온", "김시온", "잠수네", "jamsune"]
    hits = []
    for base, _dirs, files in os.walk(ROOT):
        if "tests" in base.split(os.sep):
            continue
        for f in files:
            if f.endswith((".html", ".js", ".css", ".md", ".json", ".webmanifest", ".svg")) or f == "sw.js":
                txt = open(os.path.join(base, f), encoding="utf-8", errors="ignore").read()
                for w in forbidden:
                    if w in txt.lower() if w == "jamsune" else w in txt:
                        hits.append((f, w))
    ok("공개 파일에 아이 이름·잠수네 표기 없음", not hits, hits)

    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])

        # ── 라이브 모드 ───────────────────────────────────
        if live:
            base = live.rstrip("/") + "/"
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            page = ctx.new_page()
            watch(page, "live-mobile", errors)
            resp = page.goto(base + "?previewTime=06:30", wait_until="domcontentloaded")
            page.wait_for_selector(".vcard", timeout=30000)
            ok("라이브 페이지 HTTP 200 + 자료 로드", bool(resp) and resp.status == 200 and page.evaluate("window.EL_DATA && window.EL_DATA.videos.length") == 50, resp.status if resp else "no-resp")

            ok("라이브: 내장 영상 50편 표시", page.locator(".vcard").count() == 50, page.locator(".vcard").count())
            ok("라이브: noindex 메타", page.locator('meta[name="robots"]').get_attribute("content") == "noindex, nofollow")
            ok("라이브: 홈 화면 추가 메타", page.locator('meta[name="apple-mobile-web-app-title"]').get_attribute("content") == "영어 흘려듣기 TV")
            ok("라이브: 오전 창 표시", page.locator("#hbLabel").inner_text() == "오전 시간" and page.locator("#hbRange").inner_text() == "오전 06:00 ~ 오전 07:30 · 오전 07:30 마감" and page.locator("#hbRemainK").inner_text() == "시간대 마감까지", page.locator("#hbRange").inner_text())
            ok("라이브: 가로 넘침 없음(폰)", overflow(page) <= 1, overflow(page))
            page.locator(".vcard-main").first.click()
            page.wait_for_selector("#playerWrap iframe", timeout=20000)
            ok("라이브: 플레이어 iframe 준비", page.locator("#playerWrap iframe").count() == 1)
            page.wait_for_timeout(2500)
            page.screenshot(path=os.path.join(SHOTS, "mobile_live_home.png"))
            ctx.close()

            ctx = browser.new_context(viewport={"width": 1280, "height": 800})
            page = ctx.new_page()
            watch(page, "live-desktop", errors)
            page.goto(base + "?previewTime=12:00", wait_until="domcontentloaded")
            page.wait_for_selector(".vcard")
            ok("라이브: 오후 창 표시", page.locator("#hbLabel").inner_text() == "오후 시간" and page.locator("#hbRange").inner_text() == "오전 11:00 ~ 오후 5:00 · 오후 5:00 마감", page.locator("#hbRange").inner_text())
            ok("라이브: 가로 넘침 없음(데스크톱)", overflow(page) <= 1, overflow(page))
            page.screenshot(path=os.path.join(SHOTS, "desktop_live_home.png"))
            ctx.close()

            # 잠금 안내 시각 표기 (09:00 → 다음 열림 오전 11:00, '오후 11:00' 아님)
            ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
            page = ctx.new_page()
            watch(page, "live-locked", errors)
            page.goto(base + "?previewTime=09:00", wait_until="domcontentloaded")
            page.wait_for_selector(".vcard")
            ln = page.locator("#lockNext").inner_text()
            ok("라이브: 잠금 안내 '오전 11:00' (오후 11:00 아님)", "오전 11:00" in ln and "오후 11:00" not in ln, ln)
            page.screenshot(path=os.path.join(SHOTS, "mobile_locked_0900_live.png"))
            ctx.close()
            browser.close()
            return report(checks, errors)

        # ── 로컬 통합 검사 ────────────────────────────────
        tmp_root = tempfile.mkdtemp(prefix="el_test_")
        os.symlink(ROOT, os.path.join(tmp_root, "english-listen"))
        os.symlink(RP_DIR, os.path.join(tmp_root, "reading-portfolio"))
        port = 8795
        serve(tmp_root, port)
        base = "http://127.0.0.1:%d/" % port
        app_url = base + "english-listen/"

        ctx = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page = ctx.new_page()
        watch(page, "mobile", errors)
        img_bad = []
        page.on("response", lambda r: img_bad.append((r.status, r.url)) if ("i.ytimg.com" in r.url and r.status >= 400) else None)

        # 1) 오전 시간대 안 (06:30)
        page.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        ok("폰: 영상 카드 50", page.locator(".vcard").count() == 50, page.locator(".vcard").count())
        ok("폰: 오전 배너(오전 시각 표기·마감 시각)", page.locator("#hbLabel").inner_text() == "오전 시간" and page.locator("#hbRange").inner_text() == "오전 06:00 ~ 오전 07:30 · 오전 07:30 마감", page.locator("#hbRange").inner_text())
        ok("폰: 시계 라벨은 '시간대 마감까지' (벽시계)", page.locator("#hbRemainK").inner_text() == "시간대 마감까지", page.locator("#hbRemainK").inner_text())
        kt = page.evaluate("() => ['00:00','06:00','11:00','12:00','12:30','17:00','23:59'].map(window.ELCore.fmtKoreanTime)")
        ok("시각 표기 helper (00~11시 오전 · 12~23시 오후)", kt == ["오전 00:00", "오전 06:00", "오전 11:00", "오후 12:00", "오후 12:30", "오후 5:00", "오후 11:59"], kt)
        ok("미리보기 안내도 오전 시각", "오전 06:30" in page.locator("#previewTimeText").inner_text(), page.locator("#previewTimeText").inner_text())
        remain = page.locator("#hbRemain").inner_text()
        ok("폰: 시간대 마감까지 남은 시간", remain in ("1시간 0분", "59분", "1시간 0분 남음"), remain)
        ok("폰: 오늘 목표 60분 표시", page.locator("#goalRemain").inner_text() == "오늘 목표 60분 중 60분 남음", page.locator("#goalRemain").inner_text())
        ok("폰: 오늘 실제 재생 타이머 00:00 · 대기 중", page.locator("#ltClock").inner_text() == "00:00" and "대기 중" in page.locator("#ltStatus").inner_text() and page.locator("#liveTimer").get_attribute("data-state") == "idle", page.locator("#ltStatus").inner_text())
        ok("폰: 잠금 안내 숨김(시간대 안)", page.locator("#lockOverlay").is_hidden())
        ok("폰: 미리보기 안내 보임", page.locator("#previewChip").is_visible())
        ok("폰: 가로 넘침 없음", overflow(page) <= 1, overflow(page))

        # 2) 분류 필터
        def pill(n): return page.locator('.pill[data-pill="%s"]' % n)
        for pid, exp in [("jd3", 12), ("science", 12), ("story", 8), ("fun", 8), ("challenge", 10), ("custom", 0), ("unwatched", 50), ("all", 50)]:
            pill(pid).click()
            got = page.locator(".vcard").count()
            ok("필터 %s → %d편" % (pid, exp), got == exp, got)
        pill("challenge").click()
        bgs = page.locator(".vcard .badge").all_inner_texts()
        ok("도전용 배지 (JD4 추천 1 · JD5 도전 8 · JD6 도전 1)", bgs.count("JD4 추천") == 1 and bgs.count("JD5 도전") == 8 and bgs.count("JD6 도전") == 1, bgs)
        pill("custom").click()
        ok("내 추가 영상 없음 안내", page.locator("#emptyMsg").is_visible())
        pill("all").click()

        # 3) 검색
        page.fill("#searchInput", "shark")
        page.wait_for_timeout(150)
        n = page.locator(".vcard").count()
        titles = page.locator(".vcard .vtitle").all_inner_texts()
        ok("검색 shark", n == 1 and "Sharks" in titles[0], (n, titles[:3]))
        page.fill("#searchInput", "peppa")
        page.wait_for_timeout(150)
        ok("검색 결과 없음", page.locator(".vcard").count() == 0 and page.locator("#emptyMsg").is_visible())
        page.fill("#searchInput", "smurfs")
        page.wait_for_timeout(150)
        ok("검색 smurfs → 2편 (도전용)", page.locator(".vcard").count() == 2, page.locator(".vcard").count())
        page.fill("#searchInput", "")
        page.wait_for_timeout(150)
        ok("검색 지우면 50편", page.locator(".vcard").count() == 50)

        # 4) 봤어요·찜 토글
        first = page.locator(".vcard").first
        first_id = first.get_attribute("data-id")
        first.locator(".v-watch").click()
        ok("봤어요 켜짐", page.locator('.vcard[data-id="%s"] .v-watch' % first_id).get_attribute("aria-pressed") == "true")
        ok("봤어요 저장", page.evaluate("Object.keys(window.__el.state().watched)") == [first_id])
        ok("안 본 영상 49", page.locator('.pill[data-pill="unwatched"] small').inner_text() == "49")
        page.locator('.vcard[data-id="%s"] .v-watch' % first_id).click()
        ok("봤어요 꺼짐", page.locator('.vcard[data-id="%s"] .v-watch' % first_id).get_attribute("aria-pressed") == "false")
        page.locator('.vcard[data-id="%s"] .v-fav' % first_id).click()
        ok("찜 켜짐", page.evaluate("(id) => !!window.__el.state().favorites[id]", first_id) and page.locator('.vcard[data-id="%s"] .v-fav' % first_id).get_attribute("aria-pressed") == "true")
        page.locator('.vcard[data-id="%s"] .v-fav' % first_id).click()
        ok("찜 꺼짐", page.evaluate("(id) => !window.__el.state().favorites[id]", first_id))

        # 5) 카드 클릭 → 플레이어 준비 + 재생 시간 세기
        page.locator('.vcard[data-id="%s"] .vcard-main' % first_id).click()
        page.wait_for_selector("#playerWrap iframe", timeout=20000)
        ok("플레이어 iframe 하나", page.locator("#playerWrap iframe").count() == 1)
        ok("지금 재생 영상 표시", page.locator("#nowTitle").inner_text().startswith("Curious George"))
        ok("현재 카드 표시", page.locator(".vcard.is-current").count() == 1)
        ok("플레이어 자리표시 숨김", page.locator("#playerPlaceholder").is_hidden())
        page.wait_for_timeout(2500)
        # 실제 재생(PLAYING)과 같은 계산 통로로 5분을 쌓는다 (헤드리스는 YouTube가 재생을 막으므로)
        page.evaluate("window.__el.addPlaySeconds(300)")
        page.wait_for_timeout(1200)
        remain200 = page.locator("#goalRemain").inner_text()
        ok("목표 남은 시간이 줄어듦 (60분 중 55분 남음)", "오늘 목표 60분 중 55분 남음" in remain200, remain200)
        ok("실제 재생 타이머 5:00 표시", page.locator("#ltClock").inner_text() == "05:00" and "5분 00초" in page.locator("#ltNote").inner_text(), page.locator("#ltClock").inner_text() + " / " + page.locator("#ltNote").inner_text())
        page.locator("#doneBtn").click()
        ok("시청 완료 → 평점 안내 펼침", page.locator("#ratePanel").is_visible() and page.locator("#rateTitle").inner_text().startswith("Curious George"))
        ok("오늘 본 영상 1편", "오늘 본 영상 1편" in page.locator("#todaySummary").inner_text(), page.locator("#todaySummary").inner_text())

        # 6) 평점 (별 5 + 한마디 + 소감 메모)
        ok("소감 입력칸 안내 문구", page.locator("#rateNote").get_attribute("placeholder") == "이 영상 어땠어? 한 줄 소감...", page.locator("#rateNote").get_attribute("placeholder"))
        page.locator('.rate-star[data-star="5"]').click()
        page.locator('.chip[data-chip="재밌어!"]').click()
        page.fill("#rateNote", "이를 꼭 닦아야겠어")
        page.locator("#rateSave").click()
        ok("평점 패널 닫힘", page.locator("#ratePanel").is_hidden())
        r = page.evaluate("(() => { const d = window.__el.state().days[Object.keys(window.__el.state().days)[0]]; return d.ratings[Object.keys(d.ratings)[0]]; })()")
        ok("평점 저장(5 · 재밌어! · 소감)", r and r["stars"] == 5 and r["reaction"] == "재밌어!" and r["note"] == "이를 꼭 닦아야겠어", r)
        ok("오늘 목록 별점·한마디·소감 표시", "⭐" in page.locator("#todayList").inner_text() and "재밌어!" in page.locator("#todayList").inner_text() and "이를 꼭 닦아야겠어" in page.locator("#todayList").inner_text(), page.locator("#todayList").inner_text()[:120])
        ok("카드에 평점 표시", "⭐" in page.locator('.vcard[data-id="%s"] .vrating' % first_id).inner_text())

        # 7) 자동으로는 포트폴리오에 보내지 않는다 — '저장'을 누르면 합산 미리보기 → 확인 → 인박스
        rec = page.evaluate("window.__el.currentRecord()")
        ok("오늘 기록 모양([JD3]·초·별점·합산)", rec and rec["id"].startswith("englisten-") and rec["category"] == "흘려듣기" and rec["minutes"] == 5 and rec["totalSeconds"] == 300 and rec["score"] == 5 and "Curious George" in rec["title"], rec and (rec["minutes"], rec["totalSeconds"], rec["score"]))
        ok("기록 항목: [JD3] 단계·초·별점·한마디·소감", rec["items"][0]["level"] == "JD3" and rec["items"][0]["seconds"] == 300 and rec["items"][0]["stars"] == 5 and rec["items"][0]["reaction"] == "재밌어!" and rec["items"][0]["note"] == "이를 꼭 닦아야겠어", rec["items"][0])
        ok("메모에 [JD3]·시간·별점·한마디·소감", "[JD3] Curious George" in rec["memo"] and "5분 00초" in rec["memo"] and "⭐5" in rec["memo"] and "재밌어!" in rec["memo"] and "소감: 이를 꼭 닦아야겠어" in rec["memo"] and "총 5분 00초 재생" in rec["memo"] and "평균 ⭐5" in rec["memo"], rec["memo"])
        ok("평점·재생만으로는 인박스에 안 씀(자동 저장 없음)", page.evaluate("localStorage.getItem('readingPortfolio.externalInbox.v1')") is None)
        ok("저장 버튼에 합산 요약", "영상 1편" in page.locator("#syncNowBtn").inner_text() and "5분 00초" in page.locator("#syncNowBtn").inner_text(), page.locator("#syncNowBtn").inner_text())
        page.locator("#syncNowBtn").click()
        ok("저장 확인 판(합산 미리보기)", page.locator("#savePanel").is_visible() and "영상 1편" in page.locator("#saveSummary").inner_text() and "5분 00초" in page.locator("#saveSummary").inner_text() and page.locator("#saveWarn").is_hidden(), page.locator("#saveSummary").inner_text())
        ok("확인 판에 [JD3]·별점·한마디·소감", "[JD3]" in page.locator("#saveList").inner_text() and "⭐5" in page.locator("#saveList").inner_text() and "재밌어!" in page.locator("#saveList").inner_text(), page.locator("#saveList").inner_text()[:120])
        page.locator("#saveConfirm").click()
        page.wait_for_timeout(300)
        inbox = page.evaluate("JSON.parse(localStorage.getItem('readingPortfolio.externalInbox.v1') || '[]')")
        ok("확인 누르면 인박스에 1건", len(inbox) == 1 and inbox[0]["id"] == rec["id"] and inbox[0]["minutes"] == 5, len(inbox))
        ok("연동 배지: 보냄 표시", page.locator("#syncStatus").get_attribute("data-code") in ("queued", "sent"), page.locator("#syncStatus").inner_text())
        ok("폰: 가로 넘침 없음(재생 후)", overflow(page) <= 1, overflow(page))
        ok("썸네일 모두 정상 로드", not img_bad, img_bad[:5])
        page.wait_for_timeout(3400)   # 토스트가 사라진 뒤
        page.evaluate("window.scrollTo(0, 0)")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(SHOTS, "mobile_home.png"))
        page.locator("#playlist").scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(SHOTS, "mobile_list.png"))

        # 8) 시간대 밖 (09:00) — 잠금
        page.goto(app_url + "?previewTime=09:00", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        ok("밖: 쉬는 시간 배너", page.locator("#hbLabel").inner_text() == "쉬는 시간", page.locator("#hbLabel").inner_text())
        ok("밖: 다음 열림 안내(오전 11:00 · 2시간)", "오전 11:00" in page.locator("#lockNext").inner_text() and "오후 11:00" not in page.locator("#lockNext").inner_text() and "2시간" in page.locator("#lockCountdown").inner_text(), page.locator("#lockNext").inner_text() + " / " + page.locator("#lockCountdown").inner_text())
        ok("밖: 배너 한 줄도 오전 11:00", "오전 11:00" in page.locator("#hbRange").inner_text() and "오후 11:00" not in page.locator("#hbRange").inner_text(), page.locator("#hbRange").inner_text())
        ok("밖: 잠금 안내 보임", page.locator("#lockOverlay").is_visible())
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(SHOTS, "mobile_locked_0900.png"))
        page.locator(".vcard-main").first.click()
        page.wait_for_timeout(600)
        ok("밖: 카드 눌러도 플레이어 안 생김", page.locator("#playerWrap iframe").count() == 0)
        ok("밖: 안내 토스트", page.locator("#toast").is_visible() and "쉬는 시간" in page.locator("#toast").inner_text() and "오전 11:00" in page.locator("#toast").inner_text(), page.locator("#toast").inner_text())
        ok("새로 열어도 오늘 기록 유지", "오늘 본 영상 1편" in page.locator("#todaySummary").inner_text(), page.locator("#todaySummary").inner_text())

        # 9) 시간대 밖 (20:00) — 다음 열림은 내일 오전
        page.goto(app_url + "?previewTime=20:00", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        ok("밖(저녁): 다음 열림 오전 06:00", "오전 06:00" in page.locator("#lockNext").inner_text(), page.locator("#lockNext").inner_text())

        # 10) 엄마 관리 — PIN
        page.goto(app_url + "?previewTime=09:00", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        page.locator("#momBtn").click()
        ok("PIN 창 열림", page.locator("#pinModal").is_visible())
        for d in "1111":
            page.locator('.num[data-digit="%s"]' % d).click()
        ok("틀린 PIN 거절", page.locator("#pinMsg").inner_text() != "" and page.locator("#pinModal").is_visible(), page.locator("#pinMsg").inner_text())
        for d in "4788":
            page.locator('.num[data-digit="%s"]' % d).click()
        ok("PIN 4788 → 엄마 관리 열림", page.locator("#momModal").is_visible() and page.locator("#pinModal").is_hidden())
        ok("기본 시간표 06:00~07:30 · 11:00~17:00",
           page.input_value("#mwMorningStart") == "06:00" and page.input_value("#mwMorningEnd") == "07:30" and page.input_value("#mwAfternoonStart") == "11:00" and page.input_value("#mwAfternoonEnd") == "17:00")
        ok("기본 목표 20분 · 40분 = 60분(1시간)", page.input_value("#mgMorning") == "20" and page.input_value("#mgAfternoon") == "40" and page.locator("#mgTotal").inner_text() == "오늘 합계: 60분 (오전 20분 + 오후 40분)", page.locator("#mgTotal").inner_text())
        ok("기본 하루 최대 80분(1시간 20분)", page.input_value("#mxDaily") == "80" and "80분 (1시간 20분)" in page.locator("#mxStatus").inner_text(), page.locator("#mxStatus").inner_text())
        ok("기본 YouTube 호스트 youtube.com(프리미엄 호환 모드 ON)", page.locator("#mwYtHostYoutube").is_checked() and page.evaluate("window.__el.state().settings.ytHost") == "youtube")
        ok("폰: 엄마 관리 넘침 없음", overflow(page) <= 1, overflow(page))
        ok("엄마 관리: 잠금 상태 문구 오전 11:00", "오전 11:00" in page.locator("#unlockStatus").inner_text() and "오후 11:00" not in page.locator("#unlockStatus").inner_text(), page.locator("#unlockStatus").inner_text())
        ok("엄마 관리: 시간표 미리보기 오전·오후 표기", page.locator("#mwWindowPreview").inner_text() == "지금 시간표: ☀️ 오전 06:00 ~ 오전 07:30 · 🌤️ 오전 11:00 ~ 오후 5:00", page.locator("#mwWindowPreview").inner_text())
        page.evaluate("(() => { const b = document.querySelector('#momModal .mom-body'); if (b) b.scrollTop = Math.round(b.scrollHeight * 0.30); })()")
        page.wait_for_timeout(300)
        page.screenshot(path=os.path.join(SHOTS, "mobile_mom.png"))

        # 10-1) 임시 열기 30분
        page.locator("#unlock30").click()
        u = page.evaluate("window.__el.state().settings.unlock")
        ok("30분 열기 상태 저장", u and u["mode"] == "until" and u["until"] > 0, u)
        ok("열림 상태 문구", "엄마가 열어 줬어요" in page.locator("#unlockStatus").inner_text(), page.locator("#unlockStatus").inner_text())
        page.locator('#momModal .modal-head [data-act="modal-close"]').click()
        ok("닫은 뒤: 열어 준 시간 배너", page.locator("#hbLabel").inner_text() == "엄마가 열어 준 시간" and page.locator("#lockOverlay").is_hidden(), page.locator("#hbLabel").inner_text())
        remain = page.locator("#hbRemain").inner_text()
        ok("임시 열기 남은 시간 표시", remain in ("30분", "29분"), remain)
        # 다시 잠그기
        page.locator("#momBtn").click()
        for d in "4788":
            page.locator('.num[data-digit="%s"]' % d).click()
        page.locator("#relockBtn").click()
        ok("다시 잠그기", page.evaluate("window.__el.state().settings.unlock") is None)
        page.locator('#momModal .modal-head [data-act="modal-close"]').click()
        ok("잠근 뒤: 쉬는 시간", page.locator("#hbLabel").inner_text() == "쉬는 시간" and page.locator("#lockOverlay").is_visible())

        # 10-2) 시간표·목표 바꾸기
        page.locator("#momBtn").click()
        for d in "4788":
            page.locator('.num[data-digit="%s"]' % d).click()
        page.fill("#mwMorningEnd", "08:00")
        ok("시간표 입력 미리보기 갱신", "오전 06:00 ~ 오전 08:00" in page.locator("#mwWindowPreview").inner_text(), page.locator("#mwWindowPreview").inner_text())
        page.locator("#mwSaveWindows").click()
        ok("오전 종료 08:00 저장", page.evaluate("window.__el.state().settings.windows[0].end") == "08:00", page.locator("#mwWindowMsg").inner_text())
        ok("저장 메시지 시각 표기", "오전 06:00 ~ 오전 08:00" in page.locator("#mwWindowMsg").inner_text(), page.locator("#mwWindowMsg").inner_text())
        page.fill("#mwMorningEnd", "07:30")
        page.locator("#mwSaveWindows").click()
        ok("오전 종료 07:30 되돌림", page.evaluate("window.__el.state().settings.windows[0].end") == "07:30")
        page.locator('.ge-presets[data-goal="afternoon"] button[data-min="45"]').click()
        ok("오후 목표 프리셋 45 → 누르는 즉시 저장·홈 반영(65분)", page.input_value("#mgAfternoon") == "45" and page.evaluate("window.__el.state().settings.windows[1].goalMin") == 45 and "오늘 목표 65분 중" in page.locator("#goalRemain").inner_text(), page.locator("#goalRemain").inner_text())
        # ★ 목표 수정(45분) → 저장 → 닫기 → 홈 배너 45분 → 새로고침 후에도 45분 유지
        page.fill("#mgMorning", "15")
        page.fill("#mgAfternoon", "30")
        page.locator("#mgSave").click()
        ok("목표 45분 저장(모달 안에서 바로 홈 화면 반영)", "오늘 목표 45분 중 40분 남음" in page.locator("#goalRemain").inner_text() and page.evaluate("window.__el.state().settings.windows.map(w => w.goalMin).join('+')") == "15+30", page.locator("#goalRemain").inner_text())
        ok("목표 저장 후 저장소에도 바로 반영", '"goalMin":15' in (page.evaluate("localStorage.getItem('englishListen.v1')") or "") and '"goalMin":30' in (page.evaluate("localStorage.getItem('englishListen.v1')") or ""))
        page.locator('#momModal .modal-head [data-act="modal-close"]').click()
        ok("모달 닫은 뒤 홈 배너 45분", "오늘 목표 45분 중 40분 남음" in page.locator("#goalRemain").inner_text() and "(오전 15분 + 오후 30분)" in page.locator("#goalDetail").inner_text(), page.locator("#goalRemain").inner_text() + " / " + page.locator("#goalDetail").inner_text())
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        ok("새로고침해도 목표 45분 유지(기본값 마이그레이션이 덮어쓰지 않음)", "오늘 목표 45분 중 40분 남음" in page.locator("#goalRemain").inner_text() and page.evaluate("window.__el.state().settings.windows.map(w => w.goalMin).join('+')") == "15+30", page.locator("#goalRemain").inner_text())
        page.locator("#momBtn").click()
        for d in "4788":
            page.locator('.num[data-digit="%s"]' % d).click()
        page.locator('.ge-presets[data-goal="morning"] button[data-min="20"]').click()
        page.locator('.ge-presets[data-goal="afternoon"] button[data-min="40"]').click()
        ok("목표 60분(20+40) 되돌림", page.evaluate("window.__el.state().settings.windows.map(w => w.goalMin).join('+')") == "20+40" and "오늘 목표 60분 중" in page.locator("#goalRemain").inner_text(), page.locator("#goalRemain").inner_text())

        # 10-3) 영상 추가 (제목 자동 불러오기)
        page.fill("#addUrl", "https://youtu.be/M7lc1UVf-VE")
        page.locator("#addFetch").click()
        page.wait_for_function("document.getElementById('addTitle').value.length > 0", timeout=20000)
        ttl = page.input_value("#addTitle")
        ok("제목 자동 불러오기", "YouTube Developers" in ttl, ttl)
        page.fill("#addNote", "테스트로 추가")
        page.locator("#addSubmit").click()
        ok("추가 메시지", "목록에 추가" in page.locator("#addMsg").inner_text(), page.locator("#addMsg").inner_text())
        ok("추가 영상 저장", page.evaluate("window.__el.state().customVideos.length") == 1)
        page.locator('#momModal .modal-head [data-act="modal-close"]').click()
        ok("내 추가 영상 1편", page.locator('.pill[data-pill="custom"] small').inner_text() == "1")
        page.locator('.pill[data-pill="custom"]').click()
        ok("추가 카드 배지 '엄마 추가'", page.locator(".vcard .badge").first.inner_text() == "엄마 추가", page.locator(".vcard .badge").first.inner_text())
        page.locator('.pill[data-pill="all"]').click()
        ok("전체 51편", page.locator(".vcard").count() == 51)

        # 10-4) 숨기기 → 되살리기 → 삭제
        page.locator("#momBtn").click()
        for d in "4788":
            page.locator('.num[data-digit="%s"]' % d).click()
        page.locator('[data-mwl="M7lc1UVf-VE"] [data-hide]').click()
        ok("숨기면 내 추가 0편", page.locator('.pill[data-pill="custom"] small').inner_text() == "0")
        page.locator('[data-mwl="M7lc1UVf-VE"] [data-hide]').click()
        ok("되살리면 내 추가 1편", page.locator('.pill[data-pill="custom"] small').inner_text() == "1")
        page.locator('[data-mwl="M7lc1UVf-VE"] [data-delcustom]').click()
        ok("엄마 추가 영상 삭제", page.evaluate("window.__el.state().customVideos.length") == 0)
        ok("삭제 뒤 전체 50편", page.locator(".vcard").count() == 50)

        # 10-5) PIN 바꾸기 → 새 PIN으로 열림 → 4788로 되돌리기
        page.fill("#newPin", "1234")
        page.locator("#newPinSave").click()
        ok("PIN 1234로 변경", page.evaluate("window.__el.state().settings.pin") == "1234")
        page.locator('#momModal .modal-head [data-act="modal-close"]').click()
        page.locator("#momBtn").click()
        for d in "1234":
            page.locator('.num[data-digit="%s"]' % d).click()
        ok("새 PIN 1234로 열림", page.locator("#momModal").is_visible())
        page.fill("#newPin", "4788")
        page.locator("#newPinSave").click()
        ok("PIN 4788 되돌림", page.evaluate("window.__el.state().settings.pin") == "4788")

        # 10-6) 백업 내보내기 · 가져오기
        page.locator("#momModal").evaluate("el => el.scrollTop = el.scrollHeight")
        with page.expect_download(timeout=15000) as dl:
            page.locator("#exportBtn").click()
        d = dl.value
        ok("JSON 내보내기 파일 이름", d.suggested_filename.startswith("english-listen-backup-"), d.suggested_filename)
        backup_path = os.path.join(tmp_root, "backup_import_test.json")
        d.save_as(backup_path)
        bj = json.load(open(backup_path, encoding="utf-8"))
        ok("백업에 오늘 기록·평점 들어 있음", any((v or {}).get("seconds", 0) >= 300 for day in bj["days"].values() for v in day["videos"].values()))

        import_data = {
            "version": 1,
            "days": {"2026-12-01": {"seconds": 600, "videos": {"tSAKzVP2IGk": {"seconds": 600, "completed": True, "title": "Wild Kratts — Stuck on Sharks", "firstAt": 1}}, "ratings": {}}},
            "watched": {}, "favorites": {}, "hidden": {},
            "customVideos": [{"id": "tSAKzVP2IGk", "cat": "science", "level": "CUSTOM", "title": "가져온 영상", "series": "엄마가 추가함", "channel": "", "note": "", "dur": 0}]
        }
        imp_path = os.path.join(tmp_root, "import_test.json")
        json.dump(import_data, open(imp_path, "w", encoding="utf-8"), ensure_ascii=False)
        page.set_input_files("#importFile", imp_path)
        page.wait_for_function("document.getElementById('backupMsg').textContent.indexOf('불러왔어요') >= 0", timeout=10000)
        ok("JSON 가져오기: 지난 기록 합쳐짐", page.evaluate("!!window.__el.state().days['2026-12-01']"))
        ok("JSON 가져오기: 추가 영상 들어옴", page.evaluate("window.__el.state().customVideos.length") == 1)
        page.locator('[data-mwl="tSAKzVP2IGk"] [data-delcustom]').click()
        ok("가져온 영상 정리", page.evaluate("window.__el.state().customVideos.length") == 0)

        # 10-7) 오늘 타이머 초기화 (평점은 남음)
        page.locator("#resetToday").click()
        ok("오늘 타이머 초기화", page.evaluate("window.__el.state().days[Object.keys(window.__el.state().days).sort().pop()].seconds") == 0)
        ok("초기화해도 평점은 남음", page.evaluate("(() => { const s = window.__el.state(); return Object.keys(s.days).some(k => Object.keys(s.days[k].ratings).length === 1); })()"))
        page.locator('#momModal .modal-head [data-act="modal-close"]').click()

        # 11) 오늘 기록을 '저장' 버튼으로 한 번에 합산해 포트폴리오로 (같은 출처)
        page.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        # 앞 시험에서 남은 인박스·평점을 비우고 새로 시작
        page.evaluate("localStorage.removeItem('readingPortfolio.externalInbox.v1')")
        page.evaluate("(() => { const st = window.__el.state(); st.days[Object.keys(st.days)[0]].ratings = {}; localStorage.setItem('englishListen.v1', JSON.stringify(st)); })()")
        ok("📚 포트폴리오 열기 버튼(저장 버튼 옆)·헤더 링크 → 학습노트 #study", page.locator("#openPortfolioBtn").get_attribute("href") == "https://jamsusim.github.io/reading-portfolio/#study" and page.locator("#openPortfolioBtn").get_attribute("target") == "_blank" and page.locator("#openPortfolioBtn").is_visible() and page.locator("#hdrPortfolioLink").get_attribute("href") == "https://jamsusim.github.io/reading-portfolio/#study" and page.locator("#openPortfolioBtn").inner_text().strip().endswith("포트폴리오 열기"), page.locator("#openPortfolioBtn").inner_text())
        page.locator(".vcard-main").nth(0).click()          # Curious George (JD3)
        page.wait_for_selector("#playerWrap iframe", timeout=20000)
        page.evaluate("window.__el.addPlaySeconds(500)")     # 8분 20초
        page.locator("#doneBtn").click()
        page.locator('.rate-star[data-star="5"]').click()
        page.locator('.chip[data-chip="재밌어!"]').click()
        page.fill("#rateNote", "상어 이름을 외웠어")
        page.locator("#rateSave").click()
        page.locator(".vcard-main").nth(1).click()          # Ben and Holly (JD3)
        page.wait_for_timeout(400)
        page.evaluate("window.__el.addPlaySeconds(745)")     # 12분 25초
        page.locator("#doneBtn").click()
        page.locator('.rate-star[data-star="4"]').click()
        page.locator('.chip[data-chip="또 보고 싶어"]').click()
        page.fill("#rateNote", "조금 길었어")
        page.locator("#rateSave").click()
        rec = page.evaluate("window.__el.currentRecord()")
        ok("합산: 영상 2편 20분 45초 → 21분", rec and rec["minutes"] == 21 and rec["totalSeconds"] == 1245 and rec["score"] == 4.5 and len(rec["items"]) == 2, rec and (rec["minutes"], rec["totalSeconds"], rec["score"]))
        ok("합산: 영상별 초·[JD3]·별점·한마디·소감", rec["items"][0]["seconds"] == 500 and rec["items"][1]["seconds"] == 745 and rec["items"][0]["level"] == "JD3" and rec["items"][1]["level"] == "JD3" and rec["items"][0]["stars"] == 5 and rec["items"][1]["reaction"] == "또 보고 싶어", rec["items"])
        ok("여러 편 합산 메모", "총 20분 45초 재생" in rec["memo"] and "8분 20초" in rec["memo"] and "12분 25초" in rec["memo"] and "평균 ⭐4.5" in rec["memo"], rec["memo"])
        ok("저장 전에는 인박스 비어 있음(자동 저장 없음)", page.evaluate("JSON.parse(localStorage.getItem('readingPortfolio.externalInbox.v1') || 'null')") is None)
        page.locator("#syncNowBtn").click()
        ok("저장 확인 판: 합산 미리보기", page.locator("#savePanel").is_visible() and "영상 2편" in page.locator("#saveSummary").inner_text() and "20분 45초" in page.locator("#saveSummary").inner_text() and "21분" in page.locator("#saveSummary").inner_text() and page.locator("#saveWarn").is_hidden(), page.locator("#saveSummary").inner_text())
        sp_text = page.locator("#saveList").inner_text()
        ok("저장 확인 판: [JD3] 항목·별점·한마디·소감", "[JD3]" in sp_text and "Curious George" in sp_text and "⭐5" in sp_text and "재밌어!" in sp_text and "상어 이름을 외웠어" in sp_text, sp_text[:120])
        page.locator("#saveConfirm").click()
        page.wait_for_timeout(300)
        inbox = page.evaluate("JSON.parse(localStorage.getItem('readingPortfolio.externalInbox.v1') || '[]')")
        ok("확인 누르면 인박스에 1건(합산)", len(inbox) == 1 and inbox[0]["id"] == rec["id"] and inbox[0]["minutes"] == 21 and len(inbox[0]["items"]) == 2, len(inbox))
        ok("연동 배지: 저장됨", page.locator("#syncStatus").get_attribute("data-code") in ("queued", "sent"), page.locator("#syncStatus").inner_text())

        # 포트폴리오 열기 → 학습노트 '흘듣' 카드에 합산 시간(h/m)·[JD3] 칩·별점·한마디·소감
        page.goto(base + "reading-portfolio/#study", wait_until="domcontentloaded")
        page.wait_for_timeout(3200)
        rp = page.evaluate("""(() => {
            const s = JSON.parse(localStorage.getItem('readingPortfolio.profiles.v1') || 'null');
            if (!s) return null;
            const hit = [];
            s.items.forEach(p => (p.state.study || []).forEach(x => { if (x.extId && x.extId.indexOf('englisten-') === 0) hit.push(x); }));
            return { n: hit.length, ent: hit[0] || null, inbox: localStorage.getItem('readingPortfolio.externalInbox.v1') };
        })()""")
        ent = rp and rp["ent"]
        ok("포트폴리오: 같은 날 한 줄 흘듣", rp and rp["n"] == 1 and ent and ent["category"] == "흘듣" and ent["minutes"] == 21, ent and (ent["category"], ent["minutes"], rp["n"]))
        ok("포트폴리오: 점수·시간(분) 칸", ent and ent["score"] == 4.5 and ent["minutes"] == 21, ent and (ent["score"], ent["minutes"]))
        ok("포트폴리오: 메모에 [JD3]·시간·별점·한마디·소감", ent and "[JD3]" in ent["memo"] and "8분 20초" in ent["memo"] and "12분 25초" in ent["memo"] and "⭐5" in ent["memo"] and "재밌어!" in ent["memo"] and "소감: 상어 이름을 외웠어" in ent["memo"] and "또 보고 싶어" in ent["memo"] and "평균 ⭐4.5" in ent["memo"], ent and ent["memo"][:200])
        ok("포트폴리오: [JD3] 칩 html + 별점·한마디·소감 칸", ent and ent.get("html") and 'class="ntag">[JD3]<' in ent["html"] and 'class="nstar">⭐5<' in ent["html"] and 'class="nchip">재밌어!<' in ent["html"] and 'class="nmemo">소감: 상어 이름을 외웠어<' in ent["html"], ent and (ent.get("html") or "")[:160])
        ok("포트폴리오: 인박스 비워짐", rp["inbox"] in (None, "[]"), rp["inbox"])
        card = page.locator('.note-card[data-cat="흘듣"]')
        ok("학습노트 흘려듣기 카드: h/m 입력칸에 합산 시간(0h 21m)", card.count() == 1 and card.locator(".nh").input_value() == "" and card.locator(".nm").input_value() == "21" and card.locator(".note-time").get_attribute("data-saved-min") == "21", (card.locator(".nh").input_value(), card.locator(".nm").input_value()))
        ok("학습노트 카드에 [JD3] 칩 두 개", card.locator(".note-editor .ntag").all_inner_texts() == ["[JD3]", "[JD3]"], card.locator(".note-editor .ntag").all_inner_texts())
        ok("학습노트 카드에 ⭐·한마디·소감", card.locator(".note-editor .nstar").all_inner_texts() == ["⭐5", "⭐4"] and card.locator(".note-editor .nchip").all_inner_texts() == ["재밌어!", "또 보고 싶어"] and "소감: 상어 이름을 외웠어" in card.locator(".note-editor").inner_text(), card.locator(".note-editor .nchip").all_inner_texts())
        ok("폰: 포트폴리오 가로 넘침 없음", overflow(page) <= 1, overflow(page))
        card.scroll_into_view_if_needed()
        page.wait_for_timeout(400)
        page.screenshot(path=os.path.join(SHOTS, "mobile_portfolio_sync.png"))

        # 더 보고 다시 저장 → 같은 줄이 새 합계로 바뀜 (중복 없음)
        page.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        page.evaluate("window.__el.addPlaySeconds(300)")     # Ben and Holly 에 5분 더 → 총 25분 45초(26분)
        page.locator("#syncNowBtn").click()
        page.locator("#saveConfirm").click()
        page.wait_for_timeout(300)
        rec2 = page.evaluate("window.__el.currentRecord()")
        ok("다시 저장: 합산 26분(25분 45초)", rec2["minutes"] == 26 and rec2["totalSeconds"] == 1545, (rec2["minutes"], rec2["totalSeconds"]))
        page.goto(base + "reading-portfolio/#study", wait_until="domcontentloaded")
        page.wait_for_timeout(3200)
        rp2 = page.evaluate("""(() => {
            const s = JSON.parse(localStorage.getItem('readingPortfolio.profiles.v1') || 'null');
            const hit = [];
            s.items.forEach(p => (p.state.study || []).forEach(x => { if (x.extId && x.extId.indexOf('englisten-') === 0) hit.push(x); }));
            return { n: hit.length, ent: hit[0] || null };
        })()""")
        ok("다시 저장해도 줄은 1개 (중복 없음)", rp2["n"] == 1 and rp2["ent"]["minutes"] == 26, (rp2["n"], rp2["ent"] and rp2["ent"]["minutes"]))
        ok("새 합계가 같은 줄에 반영", "총 25분 45초 재생" in rp2["ent"]["memo"] and "17분 25초" in rp2["ent"]["memo"], rp2["ent"]["memo"][:160])
        card2 = page.locator('.note-card[data-cat="흘듣"]')
        ok("학습노트 카드 h/m도 새 합계(0h 26m)", card2.locator(".nm").input_value() == "26", card2.locator(".nm").input_value())

        # 12) 미리보기 없이 실제 시각으로 열기
        page.goto(app_url, wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        ok("미리보기 없으면 실제 시계 사용", page.locator("#previewChip").is_hidden() and page.locator("#hbLabel").inner_text() in ("오전 시간", "오후 시간", "쉬는 시간"), page.locator("#hbLabel").inner_text())
        ctx.close()

        # 13) 데스크톱 1280×800
        ctx = local_ctx(browser, viewport={"width": 1280, "height": 800})
        page = ctx.new_page()
        watch(page, "desktop", errors)
        page.goto(app_url + "?previewTime=12:00", wait_until="domcontentloaded")
        page.wait_for_selector(".vcard")
        ok("데스크톱: 오후 배너(오전 11:00 ~ 오후 5:00 마감)", page.locator("#hbLabel").inner_text() == "오후 시간" and page.locator("#hbRange").inner_text() == "오전 11:00 ~ 오후 5:00 · 오후 5:00 마감", page.locator("#hbRange").inner_text())
        ok("데스크톱: 가로 넘침 없음", overflow(page) <= 1, overflow(page))
        cols = page.evaluate("getComputedStyle(document.getElementById('videoList')).gridTemplateColumns.split(' ').length")
        ok("데스크톱: 영상 목록 3열", cols == 3, cols)
        page.screenshot(path=os.path.join(SHOTS, "desktop_home.png"))
        page.locator("#momBtn").click()
        for d in "4788":
            page.locator('.num[data-digit="%s"]' % d).click()
        ok("데스크톱: 엄마 관리 열림", page.locator("#momModal").is_visible())
        ok("데스크톱: 엄마 관리 넘침 없음", overflow(page) <= 1, overflow(page))
        page.screenshot(path=os.path.join(SHOTS, "desktop_mom.png"))
        ctx.close()

        # 14) 재생하지 않으면 시간이 가지 않는다 — PLAYING(1) 일 때만 초가 오른다
        ctx2 = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        p2 = ctx2.new_page()
        watch(p2, "no-play", errors)
        p2.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        p2.wait_for_selector(".vcard")
        p2.locator(".vcard-main").first.click()
        p2.wait_for_selector("#playerWrap iframe", timeout=20000)
        p2.wait_for_timeout(3600)
        d2 = p2.evaluate("window.__el.state().days[Object.keys(window.__el.state().days)[0]] || null")
        ok("카드 누르고 3.6초(재생 안 함) → 오늘 시간 0초", (d2 or {}).get("seconds", 0) == 0, (d2 or {}).get("seconds", 0))
        ok("재생 안 함 → 오늘 목표 그대로 60분 중 60분 남음", "오늘 목표 60분 중 60분 남음" in p2.locator("#goalRemain").inner_text(), p2.locator("#goalRemain").inner_text())
        ok("재생 안 함 → 오늘 실제 재생 00:00 · ⏸ 대기 중", p2.locator("#ltClock").inner_text() == "00:00" and "대기 중" in p2.locator("#ltStatus").inner_text() and p2.locator("#liveTimer").get_attribute("data-state") == "idle", p2.locator("#ltStatus").inner_text())
        ok("카드만 누른 직후엔 🟢(재생 기록 중)가 아니다", "재생 기록 중" not in p2.locator("#ltStatus").inner_text(), p2.locator("#ltStatus").inner_text())
        # PLAYING(1) 상태를 흉내 내면 그때만 센다
        p2.evaluate("window.__ytEmit(1)")
        p2.wait_for_timeout(2600)
        sec_play = p2.evaluate("(window.__el.state().days[Object.keys(window.__el.state().days)[0]] || {}).seconds || 0")
        ok("PLAYING(1)일 때만 초가 오른다 (2초 이상)", sec_play >= 2, sec_play)
        ok("PLAYING → 🟢 재생 기록 중 · 타이머 증가", "재생 기록 중" in p2.locator("#ltStatus").inner_text() and p2.locator("#liveTimer").get_attribute("data-state") == "playing" and p2.locator("#ltClock").inner_text() != "00:00", p2.locator("#ltStatus").inner_text() + " / " + p2.locator("#ltClock").inner_text())
        # 일시정지(2)로 바뀌면 더 오르지 않는다
        p2.evaluate("window.__ytEmit(2)")
        p2.wait_for_timeout(1200)
        sec_pause1 = p2.evaluate("(window.__el.state().days[Object.keys(window.__el.state().days)[0]] || {}).seconds || 0")
        p2.wait_for_timeout(1600)
        sec_pause2 = p2.evaluate("(window.__el.state().days[Object.keys(window.__el.state().days)[0]] || {}).seconds || 0")
        ok("PAUSED(2) → 시간 멈춤 · ⏸ 일시정지", sec_pause1 == sec_pause2 and "일시정지" in p2.locator("#ltStatus").inner_text(), (sec_pause1, sec_pause2, p2.locator("#ltStatus").inner_text()))
        # 버퍼링(3)도 세지 않는다
        p2.evaluate("window.__ytEmit(3)")
        p2.wait_for_timeout(2200)
        sec_buf = p2.evaluate("(window.__el.state().days[Object.keys(window.__el.state().days)[0]] || {}).seconds || 0")
        ok("BUFFERING(3) → 시간 안 오름", sec_buf == sec_pause2, (sec_pause2, sec_buf))
        ctx2.close()

        # 15) 하루 최대 80분(1시간 20분) → 다 들으면 멈춤 + 엄마 30분 더 열기 + 하루 최대 바꾸기
        ctx3 = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        p3 = ctx3.new_page()
        watch(p3, "cap", errors)
        p3.goto(app_url + "?previewTime=12:00", wait_until="domcontentloaded")
        p3.wait_for_selector(".vcard")
        p3.locator(".vcard-main").first.click()
        p3.wait_for_selector("#playerWrap iframe", timeout=20000)
        p3.evaluate("window.__el.addPlaySeconds(4799)")
        p3.wait_for_timeout(1300)
        ok("79분 59초까지는 열림", p3.locator("#lockOverlay").is_hidden() and "1초" in p3.locator("#ltNote").inner_text(), p3.locator("#ltNote").inner_text())
        p3.evaluate("window.__el.addPlaySeconds(1)")
        p3.wait_for_timeout(1600)
        ok("80분 도달 → 잠금 · kind=cap", p3.locator("#lockOverlay").is_visible() and p3.evaluate("window.__el.access().kind") == "cap", p3.evaluate("window.__el.access().kind"))
        ok("80분 완료 문구", "오늘 1시간 20분 다 들었어요! 🎉" in p3.locator("#lockTitle").inner_text() and "내일 또 만나요" in p3.locator("#lockNext").inner_text(), p3.locator("#lockTitle").inner_text() + " / " + p3.locator("#lockNext").inner_text())
        ok("80분 → 오늘 목표 60분 달성 표시", "오늘 목표 60분 달성" in p3.locator("#goalRemain").inner_text(), p3.locator("#goalRemain").inner_text())
        ok("80분 넘게는 안 쌓임", p3.evaluate("window.__el.state().days[Object.keys(window.__el.state().days)[0]].seconds") == 4800, p3.evaluate("window.__el.state().days[Object.keys(window.__el.state().days)[0]].seconds"))
        p3.evaluate("window.scrollTo(0, 0)")
        p3.wait_for_timeout(300)
        p3.screenshot(path=os.path.join(SHOTS, "mobile_80min_cap.png"))
        p3.locator(".vcard-main").nth(1).click()
        p3.wait_for_timeout(400)
        ok("한도 초과 → 카드 눌러도 안 열리고 안내", "다 들었어요" in p3.locator("#toast").inner_text(), p3.locator("#toast").inner_text())
        p3.locator("#momBtn").click()
        for d in "4788":
            p3.locator('.num[data-digit="%s"]' % d).click()
        ok("엄마 관리: 한도 상태 문구", "1시간 20분" in p3.locator("#capStatus").inner_text() and "다 들었어요" in p3.locator("#capStatus").inner_text(), p3.locator("#capStatus").inner_text())
        p3.locator("#capAdd30").click()
        ok("+30분 더 열기 → 오늘 한도 1시간 50분 · 풀림", p3.evaluate("window.__el.state().days[Object.keys(window.__el.state().days)[0]].extraMin") == 30 and p3.evaluate("window.__el.access().cap.capMin") == 110 and p3.evaluate("window.__el.access().allowed"), p3.evaluate("window.__el.access().cap"))
        p3.locator('#momModal .modal-head [data-act="modal-close"]').click()
        ok("30분 더 연 뒤 잠금 화면 사라짐", p3.locator("#lockOverlay").is_hidden() and p3.evaluate("window.__el.access().allowed"), p3.evaluate("window.__el.access().kind"))
        p3.locator("#momBtn").click()
        for d in "4788":
            p3.locator('.num[data-digit="%s"]' % d).click()
        p3.fill("#mxDaily", "100")
        p3.locator("#mxSave").click()
        ok("하루 최대 100분 저장", p3.evaluate("window.__el.state().settings.maxDailyMin") == 100 and "100분" in p3.locator("#mxStatus").inner_text(), p3.locator("#mxStatus").inner_text())
        p3.locator('#momModal .modal-head [data-act="modal-close"]').click()
        p3.reload(wait_until="domcontentloaded")
        p3.wait_for_selector(".vcard")
        ok("새로고침해도 하루 최대 100분 유지", p3.evaluate("window.__el.state().settings.maxDailyMin") == 100, p3.evaluate("window.__el.state().settings.maxDailyMin"))
        ctx3.close()

        # 16) 2초만 누른 '사고 탭' — 가짜 1분 없음 · 1분 미만 경고 · 취소하면 아무것도 안 보냄
        ctx4 = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        p4 = ctx4.new_page()
        watch(p4, "short-tap", errors)
        p4.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        p4.wait_for_selector(".vcard")
        p4.locator(".vcard-main").first.click()
        p4.wait_for_selector("#playerWrap iframe", timeout=20000)
        p4.evaluate("window.__el.addPlaySeconds(2)")
        p4.wait_for_timeout(1200)
        r4 = p4.evaluate("window.__el.currentRecord()")
        ok("2초 기록: 0분(가짜 1분 아님) · 2초로 표시", r4 and r4["minutes"] == 0 and r4["totalSeconds"] == 2 and "2초" in r4["memo"] and "1분" not in r4["memo"], r4 and (r4["minutes"], r4["memo"]))
        ok("저장 버튼 요약도 0분 02초", "0분 02초" in p4.locator("#syncNowBtn").inner_text(), p4.locator("#syncNowBtn").inner_text())
        p4.locator("#syncNowBtn").click()
        ok("1분 미만 경고 표시", p4.locator("#saveWarn").is_visible() and "2초" in p4.locator("#saveWarn").inner_text() and "0분" in p4.locator("#saveWarn").inner_text(), p4.locator("#saveWarn").inner_text())
        p4.locator("#saveCancel").click()
        ok("취소하면 아무것도 안 보냄", p4.evaluate("localStorage.getItem('readingPortfolio.externalInbox.v1')") is None and p4.locator("#savePanel").is_hidden())
        ctx4.close()

        # 17) 저장소가 분리된 곳(홈 화면 앱·인앱 브라우저)에서도 '🔗 포트폴리오 열며 동기화' URL 로 전달
        ctx5 = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        p5 = ctx5.new_page()
        watch(p5, "bridge", errors)
        p5.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        p5.wait_for_selector(".vcard")
        p5.locator(".vcard-main").nth(0).click()      # Curious George (JD3)
        p5.wait_for_selector("#playerWrap iframe", timeout=20000)
        p5.evaluate("window.__el.addPlaySeconds(125)")  # 2분 5초
        p5.locator("#doneBtn").click()
        p5.locator('.rate-star[data-star="4"]').click()
        p5.locator('.chip[data-chip="조금 어려워"]').click()
        p5.fill("#rateNote", "단어가 조금 어려웠대")
        p5.locator("#rateSave").click()
        p5.locator("#syncNowBtn").click()
        p5.locator("#saveConfirm").click()
        p5.wait_for_timeout(200)
        bridge = p5.locator("#openSyncBtn").get_attribute("href") or ""
        ok("브리지 링크: reading-portfolio/?importStudy=… #study", "reading-portfolio/?importStudy=" in bridge and bridge.endswith("#study"), bridge[:120])
        payload = []
        try:
            raw_b = bridge.split("importStudy=")[1].split("#")[0]
            payload = json.loads(base64.urlsafe_b64decode(raw_b + "=" * (-len(raw_b) % 4)).decode("utf-8"))
        except Exception:
            payload = []
        ok("브리지 링크 안에 오늘 기록(합산·[JD3]·별점·소감)", len(payload) == 1 and payload[0]["minutes"] == 2 and payload[0]["items"][0]["level"] == "JD3" and payload[0]["items"][0]["stars"] == 4 and payload[0]["items"][0]["note"] == "단어가 조금 어려웠대", payload and payload[0].get("minutes"))
        bridge_local = bridge.replace("https://jamsusim.github.io/reading-portfolio/", base + "reading-portfolio/")
        ctx6 = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        p6 = ctx6.new_page()
        watch(p6, "bridge-target", errors)
        p6.goto(bridge_local, wait_until="domcontentloaded")
        p6.wait_for_timeout(3200)
        r6 = p6.evaluate("""(() => {
            const s = JSON.parse(localStorage.getItem('readingPortfolio.profiles.v1') || 'null');
            if (!s) return null;
            const hit = []; s.items.forEach(p => (p.state.study || []).forEach(x => { if (x.extId && x.extId.indexOf('englisten-') === 0) hit.push(x); }));
            const card = document.querySelector('.note-card[data-cat="흘듣"]');
            return { n: hit.length, minutes: hit[0] && hit[0].minutes, nm: card ? card.querySelector('.nm').value : null, ntag: Array.from(document.querySelectorAll('.note-card[data-cat="흘듣"] .note-editor .ntag')).map(x => x.textContent), url: location.href };
        })()""")
        ok("분리된 저장소(새 컨텍스트)에서도 링크로 기록이 들어감", r6 and r6["n"] == 1 and r6["minutes"] == 2 and r6["nm"] == "2" and r6["ntag"] == ["[JD3]"], r6 and (r6["n"], r6["minutes"], r6["nm"], r6["ntag"]))
        ok("브리지 후 주소창 importStudy 정리", r6 and "importStudy=" not in r6["url"], r6 and r6["url"][:120])
        ctx6.close()
        ctx5.close()

        # 18) YouTube 프리미엄: 기본 youtube.com 호스트 · 유튜브 앱으로 열기 · 외부 시청 시간 기록
        ctx7 = local_ctx(browser, viewport={"width": 390, "height": 844}, device_scale_factor=2)
        p7 = ctx7.new_page()
        watch(p7, "yt-host", errors)
        p7.goto(app_url + "?previewTime=06:30", wait_until="domcontentloaded")
        p7.wait_for_selector(".vcard")
        ok("기본 재생 호스트 youtube.com (프리미엄 호환)", p7.evaluate("window.__el.state().settings.ytHost") == "youtube")
        p7.locator(".vcard-main").first.click()
        p7.wait_for_selector("#playerWrap iframe", timeout=20000)
        src = p7.locator("#playerWrap iframe").get_attribute("src") or ""
        ok("임베드 iframe 이 www.youtube.com/embed", "www.youtube.com/embed/" in src and "youtube-nocookie" not in src, src[:140])
        yt_href = p7.locator("#openYtAppBtn").get_attribute("href")
        ok("'유튜브 앱으로 열기' 링크 = watch?v=영상ID (새 창)", yt_href == "https://www.youtube.com/watch?v=Y9VZ7ASHcMs" and p7.locator("#openYtAppBtn").get_attribute("target") == "_blank", yt_href)
        p7.locator("#extTimerBtn").click()
        ok("외부 시청 타이머 시작", p7.evaluate("!!window.__el.state().extTimer") and "is-on" in (p7.locator("#extTimerBtn").get_attribute("class") or ""))
        p7.wait_for_timeout(2300)
        ok("외부 타이머 진행 표시", "끝내고 기록 (" in p7.locator("#extTimerBtn").inner_text() and p7.locator("#extTimerNote").is_visible(), p7.locator("#extTimerBtn").inner_text())
        p7.locator("#extTimerBtn").click()
        p7.wait_for_timeout(500)
        ext_sec = p7.evaluate("window.__el.state().days[Object.keys(window.__el.state().days)[0]].seconds")
        ext_dv = p7.evaluate("(() => { const d = window.__el.state().days[Object.keys(window.__el.state().days)[0]]; const k = Object.keys(d.videos)[0]; return d.videos[k].external === true; })()")
        ok("끝내고 기록 → 오늘 시간에 더해짐(2초↑ · external)", ext_sec >= 2 and ext_dv and p7.evaluate("window.__el.state().extTimer") is None, (ext_sec, ext_dv))
        p7.locator("#momBtn").click()
        for d in "4788":
            p7.locator('.num[data-digit="%s"]' % d).click()
        p7.locator("#mwYtHostNocookie").check()
        p7.wait_for_timeout(1400)
        ok("프라이버시 모드 → youtube-nocookie.com", p7.evaluate("window.__el.state().settings.ytHost") == "nocookie")
        p7.locator('#momModal .modal-head [data-act="modal-close"]').click()
        p7.wait_for_selector("#playerWrap iframe", timeout=15000)
        src2 = p7.locator("#playerWrap iframe").get_attribute("src") or ""
        ok("nocookie 모드 iframe = youtube-nocookie.com/embed", "youtube-nocookie.com/embed/" in src2, src2[:140])
        p7.locator("#momBtn").click()
        for d in "4788":
            p7.locator('.num[data-digit="%s"]' % d).click()
        p7.locator("#mwYtHostYoutube").check()
        p7.wait_for_timeout(1400)
        ok("다시 프리미엄 호환 모드(youtube.com)", p7.evaluate("window.__el.state().settings.ytHost") == "youtube")
        p7.locator('#momModal .modal-head [data-act="modal-close"]').click()
        p7.wait_for_selector("#playerWrap iframe", timeout=15000)
        src3 = p7.locator("#playerWrap iframe").get_attribute("src") or ""
        ok("youtube.com iframe 으로 복귀", "www.youtube.com/embed/" in src3, src3[:140])
        ctx7.close()

        browser.close()
        shutil.rmtree(tmp_root, ignore_errors=True)

    report(checks, errors)


def report(checks, errors):
    fails = [c for c in checks if not c[1]]
    print("\n=== 결과: %d/%d 통과 · 콘솔/페이지 오류 %d ===" % (len(checks) - len(fails), len(checks), len(errors)))
    for e in errors[:30]:
        print("  ERROR", e)
    for n, _c, extra in fails:
        print("  FAILED:", n, "—", extra)
    print("shots:", SHOTS)
    sys.exit(0 if not fails and not errors else 1)


if __name__ == "__main__":
    main()
