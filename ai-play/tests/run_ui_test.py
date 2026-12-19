"""AI·코딩 사고력 놀이터 UI 검사 — 실제 Chromium(태블릿 820×1180, 폰 390×844)에서 주요 기능을 눌러 본다.

    LD_LIBRARY_PATH=... python3 projects/ai-coding-play/tests/run_ui_test.py

스크린샷은 downloads/ai-coding-play/ 에 저장된다.
"""
import json
import os
import shutil
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
WORKSPACE = os.path.abspath(os.path.join(ROOT, "..", ".."))
SHOTS = os.path.join(WORKSPACE, "downloads", "ai-coding-play")
os.makedirs(SHOTS, exist_ok=True)
PORT = 8793
PORTRAIT_URL = "https://jamsusim.github.io/reading-portfolio/?importStudy=1#portfolio"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def make_server(directory, port):
    httpd = ThreadingHTTPServer(("127.0.0.1", port), partial(Quiet, directory=directory))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main():
    httpd = make_server(ROOT, PORT)
    base = f"http://127.0.0.1:{PORT}/"
    checks = []
    errors = []

    def ok(name, cond, extra=""):
        checks.append((name, bool(cond), extra))
        print(("PASS " if cond else "FAIL ") + name + ((" — " + str(extra)) if extra and not cond else ""))

    def watch(page, label):
        page.on("console", lambda m: errors.append(f"[{label}] console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"[{label}] pageerror: {e}"))
        page.on("response", lambda r: errors.append(f"[{label}] HTTP {r.status}: {r.url}") if r.status >= 400 else None)

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ══════════ 1) 태블릿 (820×1180, iPad Air 세로) ══════════
        ctx = browser.new_context(viewport={"width": 820, "height": 1180}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=f"http://127.0.0.1:{PORT}")
        page = ctx.new_page()
        watch(page, "tablet")
        page.goto(base, wait_until="networkidle")
        page.wait_for_selector(".track-card")

        ok("홈 제목", page.title() == "AI·코딩 사고력 놀이터", page.title())
        ok("홈 히어로", "AI 탐험가" in page.inner_text(".hero h1"))
        ok("트랙 카드 4개", page.locator(".track-card").count() == 4, page.locator(".track-card").count())
        ok("데일리 미션 4개", page.locator(".daily-item").count() == 4, page.locator(".daily-item").count())
        ok("상단 타이머 표시", page.locator("#hdrTimer").is_visible() and ":" in page.inner_text("#timerText"))
        t1 = page.inner_text("#timerText")
        page.wait_for_timeout(2300)
        t2 = page.inner_text("#timerText")
        ok("타이머 자동으로 흐름", t1 != t2, f"{t1} -> {t2}")
        # 개인정보(이름·학교·계정)가 화면에 없는지 — 검사 단어는 공개 파일에 남기지 않도록 환경 변수로 받아요
        body = page.inner_text("body")
        banned = [w for w in os.environ.get("AIP_PRIVACY_WORDS", "").split(",") if w]
        ok("화면에 개인정보 없음", all(w not in body for w in banned) and "@" not in body)
        page.screenshot(path=os.path.join(SHOTS, "01_home_tablet.png"), full_page=True)

        # ── 데이터 점검 ──
        data = page.evaluate("""() => {
          const D = window.AIPlayDebug;
          const count = (l) => D.countCards(l);
          const allowed = (lv, prog) => (prog || []).every(n => {
            if (n.t === 'fwd' || n.t === 'right' || n.t === 'left') return lv.allow.includes(n.t);
            if (n.t === 'loop') return lv.allow.includes('loop') && allowed(lv, n.body);
            if (n.t === 'if') return lv.allow.includes('if_' + n.c) && allowed(lv, n.body);
            return false;
          });
          const t1 = D.TRACK1.map(lv => {
            const sim = D.simulate(lv, lv.sol);
            return { id: lv.id, no: lv.no, title: lv.title, hint: lv.hint, par: lv.par, cards: count(lv.sol),
                     done: sim.done, err: sim.err, allowSol: allowed(lv, lv.sol), rowLen: new Set(lv.grid.map(r => r.length)).size,
                     hasS: lv.grid.join('').includes('S'), hasG: lv.grid.join('').includes('G') };
          });
          const t2 = D.TRACK2.map(it => ({
            id: it.id, kind: it.kind, title: it.title, tag: it.tag,
            ansValid: it.choices ? (it.answer >= 0 && it.answer < it.choices.length) : null,
            explain: (it.explain || '').length,
            feat100: it.kind === 'feature' ? it.features.filter(k => D.featureAccuracy(it, k) >= 100).length : null,
            featNotes: it.kind === 'feature' ? it.features.every(k => (it.featureNotes || {})[k]) : null
          }));
          const t3 = D.TRACK3.map(it => ({ id: it.id, tag: it.tag, title: it.title, code: !!it.code, explain: !!it.explain,
                                           ansValid: it.answer >= 0 && it.answer < it.choices.length, lines: it.code.split('\\n').length }));
          const tpl = D.TPL.map(t => ({ id: t.id, title: t.title, ph: ['target','goal','buttons','rules','exception'].every(k => t.ph && t.ph[k]) }));
          return { t1, t2, t3, tpl };
        }""")
        t1d = data["t1"]
        ok("트랙1 레벨 20개(15~20 이상)", len(t1d) == 20 and [x["no"] for x in t1d] == list(range(1, 21)), len(t1d))
        ok("트랙1 id 고유", len({x["id"] for x in t1d}) == len(t1d))
        ok("트랙1 정답 풀이 전부 성공", all(x["done"] and not x["err"] for x in t1d), [x["id"] for x in t1d if not x["done"]])
        ok("트랙1 par = 정답 카드 수", all(x["par"] == x["cards"] for x in t1d), [(x["id"], x["par"], x["cards"]) for x in t1d if x["par"] != x["cards"]])
        ok("트랙1 정답이 허용 카드만 사용", all(x["allowSol"] for x in t1d), [x["id"] for x in t1d if not x["allowSol"]])
        ok("트랙1 모든 레벨 힌트·격자·시작·목표", all(x["hint"] and x["rowLen"] == 1 and x["hasS"] and x["hasG"] for x in t1d))
        concepts = page.evaluate("window.AIPlayDebug.TRACK1.map(l => l.concept)")
        ok("트랙1 개념 단계(순서→반복→조건→종합)", concepts[0] == "순서" and "반복" in concepts and "조건" in concepts and concepts[-1] == "조건+반복", concepts)

        t2d = data["t2"]
        ok("트랙2 활동 12개", len(t2d) == 12, len(t2d))
        ok("트랙2 종류(feature/quiz/predict 포함)", {"feature", "quiz", "predict"} <= {x["kind"] for x in t2d})
        ok("트랙2 선택지·해설 유효", all(x["explain"] > 0 and (x["ansValid"] in (True, None)) for x in t2d))
        ok("트랙2 특징 활동마다 100% 특징 존재", all(x["feat100"] and x["feat100"] >= 1 for x in t2d if x["kind"] == "feature"))
        ok("트랙2 특징 활동마다 특징별 해설", all(x["featNotes"] for x in t2d if x["kind"] == "feature"))
        t3d = data["t3"]
        ok("트랙3 파이썬 문제 17개", len(t3d) == 17 and len({x["id"] for x in t3d}) == 17, len(t3d))
        ok("트랙3 출력·버그 유형 모두 포함", {"출력 결과", "버그 찾기"} <= {x["tag"] for x in t3d})
        ok("트랙3 코드·해설·정답 유효", all(x["code"] and x["explain"] and x["ansValid"] for x in t3d))
        ok("트랙4 템플릿 6개·힌트 완비", len(data["tpl"]) == 6 and all(x["ph"] for x in data["tpl"]))

        # ── 트랙 1: 목록 → 1번 문제 UI로 풀기 ──
        page.click(".track-card.t1")
        page.wait_for_selector(".item-card")
        ok("트랙1 목록 20문제", page.locator(".item-card").count() == 20, page.locator(".item-card").count())
        page.screenshot(path=os.path.join(SHOTS, "02_track1_tablet.png"), full_page=True)
        page.click(".item-card >> nth=0")
        page.wait_for_selector("#mazeGrid")
        ok("미로 1번 격자 칸 4개", page.locator("#mazeGrid .cell").count() == 4, page.locator("#mazeGrid .cell").count())
        ok("1번 문제 팔레트 3종(앞으로·오른쪽·왼쪽)", page.locator(".pal-btn").count() == 3)
        for _ in range(3):
            page.click(".pal-btn[data-add='fwd']")
        ok("카드 3장 놓임", "카드 3장" in page.inner_text("#progCount"), page.inner_text("#progCount"))
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.win", timeout=5000)
        ok("1번 문제 성공 + 별 3개", page.locator(".result-stars .on").inner_text().count("★") == 3)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("진도 저장(t1-1 별 3)", st["progress"].get("t1-1", {}).get("stars") == 3, st["progress"].get("t1-1"))
        ok("데일리 미션 1번 완료 표시", "t1-1" in st["daily"]["done"], st["daily"])
        ok("스트릭 1일 시작", st["streak"]["count"] == 1 and st["streak"]["lastDate"] == st["daily"]["date"], st["streak"])
        page.screenshot(path=os.path.join(SHOTS, "03_maze_win_tablet.png"), full_page=True)

        # ── 완료 카드 → [학습기록하기] 모달 → localStorage 인박스 연동 ──
        page.click("#mazeResult [data-action='open-record']")
        page.wait_for_selector("#recordModal:not([hidden])")
        page.wait_for_timeout(350)
        ok("기록 모달 열림", page.locator("#recordModal").is_visible())
        mins = int(page.input_value("#recMinutes"))
        ok("이용시간(분) 자동 채움(>=1)", mins >= 1, mins)
        modal_txt = page.inner_text("#recordBody")
        ok("오늘 점수 자동 표시(완료 1개·정답률)", "오늘 완료" in modal_txt and "1개" in modal_txt and "정답률" in modal_txt)
        ok("학습 내용 자동 채움", "로봇 미로 1번" in page.input_value("#recTitleInput"), page.input_value("#recTitleInput"))
        ok("별점 버튼 5개", page.locator("#recStars .sp-btn").count() == 5)
        page.screenshot(path=os.path.join(SHOTS, "04_record_modal_tablet.png"), full_page=True)
        page.click("#recStars .sp-btn[data-v='5']")
        page.fill("#recMemo", "반복 카드를 넣으니 로봇이 진짜 움직여서 신나요!")
        page.wait_for_timeout(200)
        page.screenshot(path=os.path.join(SHOTS, "04b_record_modal_filled_tablet.png"), full_page=True)
        page.click("[data-action='rec-save']")
        page.wait_for_selector(".rec-success")
        page.wait_for_timeout(350)
        ok("기록 저장 성공 화면", "학습기록을 저장했어요" in page.inner_text(".rec-success"))
        link = page.locator(".rec-success a.btn-teal")
        ok("포트폴리오 확인 버튼 링크", link.get_attribute("href") == PORTRAIT_URL, link.get_attribute("href"))
        page.screenshot(path=os.path.join(SHOTS, "05_record_saved_tablet.png"), full_page=True)
        inbox = page.evaluate("JSON.parse(localStorage.getItem('readingPortfolio.externalInbox.v1') || '[]')")
        ok("externalInbox.v1에 1건 추가", isinstance(inbox, list) and len(inbox) == 1, inbox)
        it = inbox[0] if inbox else {}
        ok("인박스 필드 형식", all(k in it for k in ["id", "date", "category", "title", "minutes", "score", "memo", "sourceApp", "createdAt"]), it)
        ok("인박스 값(코딩·AI / ai-coding-play / 별5 / 소감)", it.get("category") == "코딩·AI" and it.get("sourceApp") == "ai-coding-play" and it.get("score") == 5 and "신나요" in (it.get("memo") or "") and isinstance(it.get("minutes"), int) and it.get("minutes") >= 1, it)
        recs = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1')).records")
        ok("앱 자체 기록에도 저장", len(recs) == 1 and recs[0]["score"] == 5 and recs[0]["auto"]["completed"] == 1, recs)
        ok("기록 저장 후 미기록 시간 초기화", page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1')).usage.unrecorded") <= 2)
        page.click("[data-action='close-record']")
        page.wait_for_timeout(200)
        ok("모달 닫힘", page.locator("#recordModal").is_hidden())

        # ── 트랙 1: 실패(벽 부딪힘) → 5번(반복) → 11번(조건) UI로 풀기 ──
        page.goto(base + "#/play/t1-2", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        for _ in range(3):
            page.click(".pal-btn[data-add='fwd']")
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.lose", timeout=5000)
        ok("벽 부딪힘 실패 안내", "벽에 부딪혔어요" in page.inner_text("#mazeResult"), page.inner_text("#mazeResult"))

        page.goto(base + "#/play/t1-5", wait_until="networkidle")
        page.wait_for_selector(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='loop']")
        ok("반복 카드 추가 → 안쪽 편집 모드", page.locator(".inside-banner").is_visible() and page.locator(".node-block").count() == 1)
        page.click(".pal-btn[data-add='fwd']")
        ok("반복 안에 앞으로 카드", page.locator(".node-body .node-simple").count() == 1)
        for _ in range(6):
            page.click(".node-block [data-action='loop-inc']")
        ok("반복 횟수 8번", "8번" in page.inner_text(".stepper"))
        page.click("[data-action='maze-out']")
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.win", timeout=8000)
        ok("5번(반복) 성공 + 별 3", page.locator(".result-stars .on").inner_text().count("★") == 3)
        page.screenshot(path=os.path.join(SHOTS, "06_maze_loop_win_tablet.png"), full_page=True)
        page.click("[data-action='maze-reset']")
        ok("다시 하기 → 카드 비움", "카드 0장" in page.inner_text("#progCount"), page.inner_text("#progCount"))

        page.goto(base + "#/play/t1-11", wait_until="networkidle")
        page.wait_for_selector(".pal-btn[data-add='if_blocked']")
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='if_blocked']")
        page.click(".pal-btn[data-add='right']")
        page.click("[data-action='maze-out']")
        page.click(".pal-btn[data-add='fwd']")
        ok("조건 카드 중첩 편집(반복>조건>오른쪽, 반복 안에 앞으로)", page.locator(".node-block .node-block").count() == 1 and page.locator(".node-simple").count() == 2 and page.locator(".prog-list > .node-simple").count() == 0 and page.locator(".prog-list > .node-block").count() == 1)
        for _ in range(18):
            page.click(".node-block [data-action='loop-inc']")
        ok("반복 20번", "20번" in page.locator(".stepper").first.inner_text())
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.win", timeout=12000)
        ok("11번(조건) 성공", page.locator(".result-stars .on").count() == 1)
        page.screenshot(path=os.path.join(SHOTS, "07_maze_if_win_tablet.png"), full_page=True)

        # 남은 레벨도 정답 풀이로 시뮬레이션 성공하는지 앱 안에서 재확인
        all_ok = page.evaluate("window.AIPlayDebug.TRACK1.every(lv => window.AIPlayDebug.simulate(lv, lv.sol).done)")
        ok("트랙1 20개 정답 풀이 모두 성공(앱 시뮬레이터)", all_ok)

        # ── 트랙 2: 특징 고르기 시뮬레이션 + 편향 퀴즈 + 확률 ──
        page.goto(base + "#/play/t2-1", wait_until="networkidle")
        page.wait_for_selector(".feat-btn")
        ok("특징 고르기 데이터 8개·특징 4개", page.locator(".ds-item").count() == 8 and page.locator(".feat-btn").count() == 4)
        page.click(".feat-btn[data-k='색깔']")
        ok("나쁜 특징 → 정확도 표시(100% 미만)", page.locator(".feat-btn[data-k='색깔'] .feat-acc").count() == 1 and "100%" not in page.locator(".feat-btn[data-k='색깔'] .feat-acc").inner_text())
        ok("나쁜 특징 안내 문구", page.locator(".hint-line").count() == 1)
        page.click(".feat-btn[data-k='맛']")
        page.wait_for_selector(".result-panel.win")
        ok("좋은 특징 → 100% 성공", "100%" in page.locator(".feat-btn[data-k='맛'] .feat-acc").inner_text())
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("t2-1 저장(2번 만에 성공 → 별 2)", st["progress"].get("t2-1", {}).get("stars") == 2, st["progress"].get("t2-1"))
        page.screenshot(path=os.path.join(SHOTS, "08_ai_feature_tablet.png"), full_page=True)

        page.goto(base + "#/play/t2-3", wait_until="networkidle")
        page.wait_for_selector(".choice-btn")
        page.click(".choice-btn[data-i='1']")
        ok("오답 → ✕ 표시 + 다시 고르기 안내", page.locator(".choice-btn.is-wrong").count() == 1 and page.locator(".hint-line").count() == 1)
        page.click(".choice-btn[data-i='0']")
        page.wait_for_selector(".result-panel.win")
        ok("편향 퀴즈 정답 해설", "편향" in page.inner_text(".explain-box"))
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("t2-3 저장(한 번 틀림 → 별 2)", st["progress"].get("t2-3", {}).get("stars") == 2, st["progress"].get("t2-3"))
        page.screenshot(path=os.path.join(SHOTS, "09_ai_quiz_tablet.png"), full_page=True)

        page.goto(base + "#/play/t2-5", wait_until="networkidle")
        page.wait_for_selector(".prompt-sentence")
        ok("확률 게임: 답 고르기 전에는 막대 숨김", page.locator(".prob-list").count() == 0)
        page.click(".choice-btn[data-i='1']")
        ok("오답 → 확률 막대 4개 공개", page.locator(".prob-row").count() == 4 and "64%" in page.inner_text(".prob-list"))
        page.click(".choice-btn[data-i='0']")
        page.wait_for_selector(".result-panel.win")
        ok("확률 게임 정답 처리", page.locator(".result-panel.win").count() == 1)

        # ── 트랙 3: 파이썬 코드 읽기 ──
        page.goto(base + "#/play/t3-1", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        ok("코드 블록 줄 번호·문법 강조", page.locator(".code-line .ln").count() == 1 and page.locator(".tok-str").count() == 1 and page.locator(".tok-fn").count() == 1)
        page.click(".choice-btn[data-i='0']")
        page.wait_for_selector(".result-panel.win")
        ok("파이썬 1번 정답 + 해설", "큰따옴표" in page.inner_text(".explain-box"))
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("t3-1 저장(첫 시도 → 별 3)", st["progress"].get("t3-1", {}).get("stars") == 3, st["progress"].get("t3-1"))
        page.screenshot(path=os.path.join(SHOTS, "10_python_tablet.png"), full_page=True)

        page.goto(base + "#/play/t3-14", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        ok("버그 찾기 문제 줄 2개", page.locator(".code-line").count() == 2)
        page.click(".choice-btn[data-i='0']")
        ok("버그 찾기 오답 처리", page.locator(".choice-btn.is-wrong").count() == 1)
        page.click(".choice-btn[data-i='1']")
        page.wait_for_selector(".result-panel.win")
        ok("버그 찾기 정답 + 초등 눈높이 설명", "str(" in page.inner_text(".explain-box"))

        # ── 트랙 4: 바이브코딩 기획서 ──
        page.goto(base + "#/track/4", wait_until="networkidle")
        page.wait_for_selector(".tpl-card")
        ok("기획서 템플릿 6개", page.locator(".tpl-card").count() == 6, page.locator(".tpl-card").count())
        page.screenshot(path=os.path.join(SHOTS, "11_track4_tablet.png"), full_page=True)
        page.click(".tpl-card >> nth=0")
        page.wait_for_selector("#pf-target")
        ok("기획서 빈칸 5개+이름", page.locator("[data-plan-field]").count() == 6, page.locator("[data-plan-field]").count())
        ok("처음엔 프롬프트 비어 있음", page.locator(".prompt-empty").count() == 1)
        fields = {
            "name": "반짝반짝 별 수집 게임",
            "target": "우리 반 친구들과 가족들",
            "goal": "쉬는 시간 5분 동안 재미있게 별을 모으는 게임을 만들고 싶어요",
            "buttons": "시작 버튼, 별 잡기 버튼, 다시 하기 버튼",
            "rules": "시작을 누르면 별이 화면에 나타나고, 별을 누르면 점수가 1점씩 올라가요",
            "exception": "시간이 다 되면 점수를 보여 주고 '다시 해 볼까요?' 버튼을 보여 줘",
        }
        for k, v in fields.items():
            page.fill(f"[data-plan-field='{k}']", v)
        ok("체크리스트 5칸 모두 ✓", page.locator(".check-chip.ok").count() == 5, page.locator(".check-chip.ok").count())
        prompt_txt = page.inner_text(".prompt-pre")
        ok("프롬프트 자동 생성(다섯 칸 모두 포함)", all(v in prompt_txt for k, v in fields.items() if k != "name"), prompt_txt[:200])
        page.click("[data-action='plan-copy']")
        page.wait_for_selector(".toast")
        ok("복사 버튼 → 토스트", "복사" in page.inner_text(".toast"), page.inner_text(".toast"))
        try:
            clip = page.evaluate("navigator.clipboard.readText()")
        except Exception:
            clip = ""
        ok("클립보드에 기획서 복사됨", "반짝반짝 별 수집 게임" in clip and "예외" not in clip and "시간이 다 되면" in clip, clip[:120])
        page.click("[data-action='plan-complete']")
        page.wait_for_selector(".done-banner")
        ok("기획서 완성 배너 + 별 3", page.locator(".done-banner .stars .on").inner_text().count("★") == 3)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        plan_ids = [k for k in st["progress"] if k.startswith("plan-")]
        ok("기획서 진도 저장", len(plan_ids) == 1 and st["progress"][plan_ids[0]]["stars"] == 3, plan_ids)
        ok("데일리 미션 4 완료 표시", "t4-any" in st["daily"]["done"], st["daily"])
        ok("네 미션 모두 완료 → 보너스 별 +3", st["daily"]["bonus"] and st["bonusStars"] == 3, (st["daily"]["bonus"], st["bonusStars"]))
        page.screenshot(path=os.path.join(SHOTS, "12_plan_tablet.png"), full_page=True)
        ok("기획서 목록에 저장", st["plans"] and len(st["plans"]) == 1 and st["plans"][0]["completed"])

        # ── 홈으로: 미션 완료·보너스·기록 요약 ──
        page.goto(base + "#/", wait_until="networkidle")
        page.wait_for_selector(".daily-item")
        home_txt = page.inner_text("body")
        ok("홈 데일리 미션 4/4 완료", "4 / 4 완료" in home_txt, home_txt[:300])
        ok("홈 보너스 안내", "보너스 별 +3" in home_txt)
        ok("홈 오늘 기록 요약", "오늘 완료" in home_txt and "4개" in home_txt)
        stars_sum = sum(v["stars"] for v in page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1')).progress").values())
        ok("총 별 = 진행 별 + 보너스 3", page.inner_text("#starText") == str(stars_sum + 3), (page.inner_text("#starText"), stars_sum))
        ok("헤더 스트릭 1", page.inner_text("#streakText") == "1", page.inner_text("#streakText"))
        page.screenshot(path=os.path.join(SHOTS, "13_home_after_tablet.png"), full_page=True)

        # ── 기록장 ──
        page.goto(base + "#/records", wait_until="networkidle")
        page.wait_for_selector(".record-row")
        ok("기록장에 1건 표시", page.locator(".record-row").count() == 1 and "신나요" in page.inner_text(".record-row"))
        ok("기록장 포트폴리오 링크", page.locator("a.btn-teal").first.get_attribute("href") == PORTRAIT_URL)
        page.screenshot(path=os.path.join(SHOTS, "14_records_tablet.png"), full_page=True)

        # ── 새로고침 후 유지 ──
        page.reload(wait_until="networkidle")
        page.wait_for_selector(".record-row")
        ok("새로고침 후 진도·별·기록 유지", page.inner_text("#starText") == str(stars_sum + 3) and page.locator(".record-row").count() == 1)
        page.goto(base + "#/track/4", wait_until="networkidle")
        ok("새로고침 후 내 기획서 유지", page.locator(".plan-row").count() == 1 and "완성" in page.inner_text(".plan-row"))

        # ── 기록 초기화(확인 대화상자 수락) ──
        page.goto(base + "#/", wait_until="networkidle")
        page.once("dialog", lambda d: d.accept())
        page.click("[data-action='reset-all']")
        page.wait_for_timeout(300)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("초기화 → 진도·기록·기획서 비움", st["progress"] == {} and st["records"] == [] and st["plans"] == [] and st["bonusStars"] == 0, st["progress"])
        ok("초기화 후 별 0 표시", page.inner_text("#starText") == "0")

        ctx.close()

        # ══════════ 2) 폰 (390×844) ══════════
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "phone")
        page.goto(base, wait_until="networkidle")
        page.wait_for_selector(".track-card")
        ok("폰 홈 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "15_home_phone.png"), full_page=True)
        page.goto(base + "#/play/t1-19", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='if_right_open']")
        page.click(".pal-btn[data-add='right']")
        page.click("[data-action='maze-out']")
        ok("폰 미로 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "16_maze_phone.png"), full_page=True)
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.lose", timeout=6000)
        ok("폰에서 실행 결과 표시", page.locator(".result-panel.lose").is_visible())
        page.goto(base + "#/play/t3-8", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        ok("폰 파이썬 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "17_python_phone.png"), full_page=True)
        page.goto(base + "#/track/4", wait_until="networkidle")
        page.wait_for_selector(".tpl-card")
        ok("폰 트랙4 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "18_track4_phone.png"), full_page=True)
        page.goto(base + "#/plan/new/gugudan", wait_until="networkidle")
        page.wait_for_selector("#pf-target")
        page.fill("#pf-target", "구구단을 처음 배우는 동생")
        page.fill("#pf-goal", "재미있게 10문제를 풀며 구구단을 외우기")
        ok("폰 기획서 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "19_plan_phone.png"), full_page=True)
        ctx.close()

        # ══════════ 3) 가로 태블릿 (1180×820) ══════════
        ctx = browser.new_context(viewport={"width": 1180, "height": 820}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "wide")
        page.goto(base, wait_until="networkidle")
        page.wait_for_selector(".track-card")
        ok("가로 태블릿 홈 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "20_home_wide.png"))
        page.goto(base + "#/play/t1-7", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='fwd']")
        page.click("[data-action='maze-out']")
        page.wait_for_timeout(200)
        ok("가로 태블릿 미로 2단 배치", page.evaluate("(() => { const a = document.querySelector('.maze-col').getBoundingClientRect(); const b = document.querySelector('.prog-col').getBoundingClientRect(); return b.left > a.right - 2 && Math.abs(a.top - b.top) < 40; })()"))
        page.screenshot(path=os.path.join(SHOTS, "21_maze_wide.png"))
        ctx.close()

        # ══════════ 4) 하위 경로(/ai-play/) 배포 형태 점검 ══════════
        tmp_root = tempfile.mkdtemp(prefix="aip-subpath-")
        os.symlink(ROOT, os.path.join(tmp_root, "ai-play"))
        sub_port = PORT + 1
        httpd2 = make_server(tmp_root, sub_port)
        ctx = browser.new_context(viewport={"width": 820, "height": 1180}, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "subpath")
        sub_base = f"http://127.0.0.1:{sub_port}/ai-play/"
        page.goto(sub_base, wait_until="networkidle")
        page.wait_for_selector(".track-card")
        ok("하위 경로 배포: 홈 정상 로드(CSS·JS·데이터)", page.locator(".track-card").count() == 4 and page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(251, 246, 239)")
        page.goto(sub_base + "#/play/t1-1", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        ok("하위 경로 배포: 문제 화면 정상", page.locator("#mazeGrid .cell").count() == 4)
        ctx.close()
        httpd2.shutdown()
        shutil.rmtree(tmp_root, ignore_errors=True)

        browser.close()

    httpd.shutdown()

    # ── 결과 ──
    failed = [c for c in checks if not c[1]]
    print("\n=== 결과: %d/%d 통과, 콘솔 오류 %d건 ===" % (len(checks) - len(failed), len(checks), len(errors)))
    for name, _, extra in failed:
        print("FAILED:", name, "—", extra)
    for e in errors:
        print("ERROR:", e)
    if failed or errors:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
