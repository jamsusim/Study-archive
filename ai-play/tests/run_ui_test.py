"""AI·코딩 사고력 놀이터 UI·데이터 검사 — 실제 Chromium(태블릿 768×1024, 폰 390×844, 가로 1180×820)에서 눌러 본다.

    LD_LIBRARY_PATH=<chromium libs> python3 projects/study-archive/ai-play/tests/run_ui_test.py

- 트랙 1: 9개 미로 전부 정답 풀이가 par 이내 카드로 목표에 도달하는지 + 화면 칸이 한 칸도 밀리지 않는지 검사
- 트랙 3: 파이썬 코드를 실제 python3로 실행해 정답 선택지·해설과 맞는지 검사
- 트랙 4: 기획서 1편만 완성해도 오늘 미션이 달성되는지 검사
스크린샷은 downloads/ai-coding-play/ 에 저장된다.
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))


def _find_workspace(start):
    d = start
    for _ in range(8):
        d = os.path.dirname(d)
        if os.path.isdir(os.path.join(d, "downloads")):
            return d
    return os.path.dirname(os.path.dirname(ROOT))


WORKSPACE = _find_workspace(ROOT)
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


def py_display(stdout):
    out = stdout.rstrip("\n")
    return " / ".join(out.split("\n")) if out else ""


def run_py(code):
    p = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr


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

    def maze_geometry(page):
        """화면의 미로 칸이 격자 좌표(data-r, data-c)와 정확히 맞는지, 로봇이 시작 칸에 놓였는지 잰다.
        (예전 버그: 로봇이 격자 칸을 차지해 자동 배치되는 칸들이 한 칸씩 밀리고 맨 아래에 고아 칸이 생겼다)"""
        return page.evaluate("""() => {
          const g = document.querySelector('#mazeGrid');
          const cs = getComputedStyle(g);
          const gapX = parseFloat(cs.columnGap) || 0, gapY = parseFloat(cs.rowGap) || 0;
          const cells = [...g.querySelectorAll('.cell')];
          const R = Math.max(...cells.map(c => +c.dataset.r)) + 1;
          const C = Math.max(...cells.map(c => +c.dataset.c)) + 1;
          const map = {};
          cells.forEach(c => { const b = c.getBoundingClientRect(); map[c.dataset.r + ',' + c.dataset.c] = b; });
          const base = map['0,0'];
          let maxDx = 0, maxDy = 0, maxSquare = 0;
          for (const k of Object.keys(map)) {
            const [r, c] = k.split(',').map(Number); const b = map[k];
            maxDx = Math.max(maxDx, Math.abs(b.x - (base.x + c * (base.width + gapX))));
            maxDy = Math.max(maxDy, Math.abs(b.y - (base.y + r * (base.height + gapY))));
            maxSquare = Math.max(maxSquare, Math.abs(b.width - b.height));
          }
          const rb = document.querySelector('#robotEl').getBoundingClientRect();
          const stc = document.querySelector('#mazeGrid .cell.start').getBoundingClientRect();
          return { count: cells.length, expect: R * C, R, C, maxDx, maxDy, maxSquare,
                   robotAtStart: Math.abs(rb.x - stc.x) < 1.5 && Math.abs(rb.y - stc.y) < 1.5 &&
                                 Math.abs(rb.width - stc.width) < 1.5 && Math.abs(rb.height - stc.height) < 1.5 };
        }""")

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ══════════ 1) 태블릿 세로 (768×1024, iPad 세로) ══════════
        ctx = browser.new_context(viewport={"width": 768, "height": 1024}, device_scale_factor=2,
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

        home_txt = page.inner_text(".daily-card")
        ok("데일리 헤더에 약 15분 코스 표시", "약 15분" in home_txt, home_txt[:80])
        ok("데일리 아이템마다 예상 시간 표시(4분·4분·4분·3분)",
           home_txt.count("약 4분") == 3 and "약 3분" in home_txt, home_txt)
        ok("데일리 페이스 안내(로봇 미로 4분…= 약 15분)", "로봇 미로 4분" in home_txt and "기획서 3분" in home_txt and "= 약 15분" in home_txt, home_txt)
        ok("기획서 미션은 하루 1편 안내", "하루 1편이면 달성" in home_txt, home_txt)
        ok("트랙 카드 진행 수(0/9, 0/8, 0/10, 오늘 1편 남음)",
           "0/9" in page.inner_text(".track-card.t1") and "0/8" in page.inner_text(".track-card.t2")
           and "0/10" in page.inner_text(".track-card.t3") and "오늘 1편 남음" in page.inner_text(".track-card.t4"))
        body = page.inner_text("body")
        banned = [w for w in os.environ.get("AIP_PRIVACY_WORDS", "").split(",") if w]
        ok("화면에 개인정보 없음", all(w not in body for w in banned) and "@" not in body)
        page.screenshot(path=os.path.join(SHOTS, "01_home_tablet.png"), full_page=True)

        # ── 데이터 점검 (트랙 1~4) ──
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
            return { id: lv.id, no: lv.no, title: lv.title, hint: lv.hint, concept: lv.concept, par: lv.par,
                     cards: count(lv.sol), done: sim.done, err: sim.err, allowSol: allowed(lv, lv.sol),
                     rowLens: [...new Set(lv.grid.map(r => r.length))], rows: lv.grid.length, cols: lv.grid[0].length,
                     hasS: lv.grid.join('').includes('S'), hasG: lv.grid.join('').includes('G'), estMin: lv.estMin,
                     hasBlock: lv.sol.some(n => n.t === 'loop' || (n.body || []).some(x => x.t === 'loop')) };
          });
          const t2 = D.TRACK2.map(it => ({
            id: it.id, kind: it.kind, title: it.title, tag: it.tag, estMin: it.estMin, emoji: it.emoji,
            parts: it.parts ? it.parts.map(pt => ({ q: pt.q, nChoices: pt.choices.length, uniq: new Set(pt.choices).size, answer: pt.answer, explain: (pt.explain || '').length })) : null,
            introLen: (it.intro || '').length, table: it.table ? { head: it.table.head.length, rows: it.table.rows.map(r => r.length) } : null,
            hasBars: it.parts ? it.parts.some(pt => pt.bars && pt.bars.length) : false,
            thresholds: it.thresholds || null,
            answerAcc: it.kind === 'threshold' ? D.thresholdEval(it, it.answer).acc : null,
            otherAcc: it.kind === 'threshold' ? it.thresholds.filter(t => t !== it.answer).map(t => D.thresholdEval(it, t).acc) : null
          }));
          const t3 = D.TRACK3.map(it => ({ id: it.id, tag: it.tag, title: it.title, code: it.code, question: it.question, choices: it.choices, answer: it.answer,
                                           explain: (it.explain || '').length, expected: it.expected || null, bugType: it.bugType || null,
                                           actualOutput: it.actualOutput || null, fixedCode: it.fixedCode || null, fixedOutput: it.fixedOutput || null }));
          const tpl = D.TPL.map(t => ({ id: t.id, title: t.title, ph: ['target','goal','buttons','rules','exception'].every(k => t.ph && t.ph[k]) }));
          return { t1, t2, t3, tpl, totalMin: D.dailyTotalMin() };
        }""")

        t1d, t2d, t3d = data["t1"], data["t2"], data["t3"]
        ok("트랙1 레벨 9개(101~109, no 1~9)", len(t1d) == 9 and [x["id"] for x in t1d] == ["t1-%d" % (101 + i) for i in range(9)]
           and [x["no"] for x in t1d] == list(range(1, 10)), [x["id"] for x in t1d])
        ok("트랙1 id 고유", len({x["id"] for x in t1d}) == len(t1d))
        ok("트랙1 모든 레벨 정답 풀이 성공", all(x["done"] and not x["err"] for x in t1d), [x["id"] for x in t1d if not x["done"]])
        ok("트랙1 par = 정답 카드 수(par 이내 3별)", all(x["par"] == x["cards"] for x in t1d), [(x["id"], x["par"], x["cards"]) for x in t1d if x["par"] != x["cards"]])
        ok("트랙1 정답이 허용 카드만 사용", all(x["allowSol"] for x in t1d), [x["id"] for x in t1d if not x["allowSol"]])
        ok("트랙1 모든 레벨 힌트·격자·시작·목표·시간", all(x["hint"] and len(x["rowLens"]) == 1 and x["hasS"] and x["hasG"] and x["estMin"] == 4 for x in t1d))
        ok("트랙1 개념 단계(순서→반복→조건→종합)", t1d[0]["concept"] == "순서" and sum(1 for x in t1d if x["concept"] == "반복") >= 2
           and sum(1 for x in t1d if x["concept"] == "조건") >= 2 and t1d[-1]["concept"] == "조건+반복", [x["concept"] for x in t1d])
        ok("트랙1 중첩 반복 레벨 존재", any(x["hasBlock"] for x in t1d))
        ok("트랙1 레벨마다 조건식(if) 레벨 4개 이상", sum(1 for x in t1d if x["concept"].startswith("조건")) >= 4)

        ok("트랙2 챌린지 8개", len(t2d) == 8 and len({x["id"] for x in t2d}) == 8, len(t2d))
        ok("트랙2 종류(case·threshold 포함)", {x["kind"] for x in t2d} == {"case", "threshold"})
        ok("트랙2 case는 모두 3단계 이상·정답 유효·해설 있음", all(
            p["nChoices"] >= 2 and p["uniq"] == p["nChoices"] and 0 <= p["answer"] < p["nChoices"] and p["explain"] > 10
            for x in t2d if x["kind"] == "case" for p in x["parts"]))
        ok("트랙2 case는 모두 다단계(평균 3단계 이상)·예상 4분", all(len(x["parts"]) >= 3 and x["estMin"] == 4 for x in t2d if x["kind"] == "case")
           and all(x["estMin"] == 4 for x in t2d))
        ok("트랙2 표가 있는 챌린지 3개 이상", sum(1 for x in t2d if x["table"]) >= 3)
        ok("트랙2 확률 막대(bars) 있는 챌린지 존재", any(x["hasBars"] for x in t2d))
        th = [x for x in t2d if x["kind"] == "threshold"]
        ok("트랙2 기준값 시뮬레이션: 정답 기준만 100%, 나머지는 100% 미만",
           len(th) == 1 and th[0]["answerAcc"] == 100 and all(a < 100 for a in th[0]["otherAcc"]), th)
        ok("트랙2 모든 챌린지 소개·태그·이모지", all(x["introLen"] > 15 and x["tag"] and x["emoji"] for x in t2d))

        ok("트랙3 파이썬 문제 10개(101~110)", len(t3d) == 10 and [x["id"] for x in t3d] == ["t3-%d" % (101 + i) for i in range(10)], len(t3d))
        ok("트랙3 출력·버그 유형 모두 포함", {"출력 결과", "버그 찾기"} <= {x["tag"] for x in t3d})
        ok("트랙3 코드·해설·정답 유효", all(x["code"] and x["explain"] > 10 and 0 <= x["answer"] < len(x["choices"]) and len(set(x["choices"])) == len(x["choices"]) for x in t3d))

        # ★ 트랙 3: 실제로 python3에서 실행해 검증
        py_fail = []
        for it in t3d:
            rc, out, err = run_py(it["code"])
            if it["tag"] == "출력 결과":
                disp = py_display(out)
                if rc != 0 or disp != it["expected"] or it["choices"][it["answer"]] != it["expected"]:
                    py_fail.append((it["id"], rc, disp, it["expected"]))
            else:
                if it["bugType"] == "error":
                    if rc == 0:
                        py_fail.append((it["id"], "expected error but rc=0"))
                elif it["bugType"] == "wrong-output":
                    if rc != 0 or py_display(out) != it["actualOutput"]:
                        py_fail.append((it["id"], "broken output mismatch", py_display(out), it["actualOutput"]))
                else:
                    py_fail.append((it["id"], "unknown bugType"))
                if not it["fixedCode"]:
                    py_fail.append((it["id"], "no fixedCode"))
                else:
                    rc2, out2, err2 = run_py(it["fixedCode"])
                    if rc2 != 0 or py_display(out2) != it["fixedOutput"]:
                        py_fail.append((it["id"], "fixed code mismatch", rc2, py_display(out2), it["fixedOutput"]))
        ok("트랙3 모든 파이썬 코드를 실제 실행해 정답·버그 검증", not py_fail, py_fail)
        ok("트랙3 버그 찾기 2문제(off-by-one·IndexError)", sum(1 for x in t3d if x["tag"] == "버그 찾기") >= 2 and any(x["bugType"] == "error" for x in t3d))
        ok("트랙4 템플릿 6개·힌트 완비", len(data["tpl"]) == 6 and all(x["ph"] for x in data["tpl"]))
        ok("하루 15분 합계(4+4+4+3)", data["totalMin"] == 15, data["totalMin"])

        # ── 트랙 1: 목록 → 1번 문제 UI로 풀기 + 칸 정렬 검사 ──
        page.click(".track-card.t1")
        page.wait_for_selector(".item-card")
        ok("트랙1 목록 9문제", page.locator(".item-card").count() == 9, page.locator(".item-card").count())
        page.screenshot(path=os.path.join(SHOTS, "02_track1_tablet.png"), full_page=True)
        page.click(".item-card >> nth=0")
        page.wait_for_selector("#mazeGrid")
        g = maze_geometry(page)
        ok("미로 1번(4×4) 칸 16개, 고아 칸 없음", g["count"] == 16 and g["expect"] == 16, g)
        ok("미로 칸이 격자 좌표대로 정렬(한 칸도 밀리지 않음)", g["maxDx"] < 1.5 and g["maxDy"] < 1.5 and g["maxSquare"] < 1.5, g)
        ok("로봇이 시작 칸(data-r·data-c의 S) 위에 정확히 놓임", g["robotAtStart"], g)
        ok("방향 화살표 배지 표시", page.locator(".robot .bot-arrow").is_visible())
        ok("1번 문제 팔레트 3종(앞으로·오른쪽·왼쪽)", page.locator(".pal-btn").count() == 3)
        page.screenshot(path=os.path.join(SHOTS, "03_maze_101_tablet.png"))
        for k in ["fwd", "fwd", "right", "fwd", "fwd", "right", "fwd", "left", "fwd"]:
            page.click(f".pal-btn[data-add='{k}']")
        ok("카드 9장 놓임", "카드 9장" in page.inner_text("#progCount"), page.inner_text("#progCount"))
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.win", timeout=8000)
        ok("1번 문제 성공 + 별 3개", page.locator(".result-stars .on").inner_text().count("★") == 3)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("진도 저장(t1-101 별 3)", st["progress"].get("t1-101", {}).get("stars") == 3, st["progress"].get("t1-101"))
        ok("데일리 미션 1번 완료 표시", "t1-101" in st["daily"]["done"], st["daily"])
        ok("스트릭 1일 시작", st["streak"]["count"] == 1 and st["streak"]["lastDate"] == st["daily"]["date"], st["streak"])
        page.screenshot(path=os.path.join(SHOTS, "04_maze_win_tablet.png"), full_page=True)

        # ── 트랙 1: 중첩 반복 편집(반복 속 반복) + 방향 표시(왼쪽 출발) ──
        page.goto(base + "#/play/t1-104", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        g = maze_geometry(page)
        ok("미로 4번(5×5) 칸 25개·정렬", g["count"] == 25 and g["maxDx"] < 1.5 and g["maxDy"] < 1.5 and g["robotAtStart"], g)
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='fwd']")
        page.click("[data-action='loop-inc'][data-path='0.0']")
        page.click("[data-action='loop-inc'][data-path='0.0']")
        page.click("[data-action='maze-out']")
        page.click(".pal-btn[data-add='right']")
        page.click("[data-action='maze-out']")
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='fwd']")
        page.click("[data-action='loop-inc'][data-path='1']")
        page.click("[data-action='loop-inc'][data-path='1']")
        page.click("[data-action='maze-out']")
        ok("중첩 반복 카드 구성(반복 2번 안에 반복 4번>앞으로, 오른쪽 / 반복 4번>앞으로)",
           page.locator(".prog-list > .node-block").count() == 2 and page.locator(".node-block .node-block").count() == 1
           and "카드 6장" in page.inner_text("#progCount"), page.inner_text("#progCount"))
        page.screenshot(path=os.path.join(SHOTS, "05_maze_nested_tablet.png"), full_page=True)
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.win", timeout=12000)
        ok("4번(중첩 반복) 성공 + 별 3", page.locator(".result-stars .on").inner_text().count("★") == 3)

        page.goto(base + "#/play/t1-108", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        ok("8번(왼쪽 출발) 로봇 방향 d2 + 화살표 회전", "d2" in page.get_attribute("#robotEl", "class")
           and page.evaluate("getComputedStyle(document.querySelector('.robot .bot-arrow')).transform") != "none")

        # ── 트랙 2: 표를 읽는 사고력 챌린지(case) 4단계 풀기 ──
        page.goto(base + "#/play/t2-101", wait_until="networkidle")
        page.wait_for_selector(".data-table")
        ok("트랙2 데이터 표 렌더링(헤더 6칸·행 2개)", page.locator(".data-table thead th").count() == 6 and page.locator(".data-table tbody tr").count() == 2)
        ok("사고력 챌린지 STEP 1 / 4 표시", "STEP 1 / 4" in page.inner_text(".case-steps"), page.inner_text(".case-steps"))
        page.click(".choice-btn[data-i='1']")
        page.wait_for_selector(".explain-box")
        ok("1단계 정답 → 해설 + 다음 단계 버튼", "맞아요" in page.inner_text(".explain-box") and page.locator("[data-action='quiz-case-next']").count() == 1)
        page.screenshot(path=os.path.join(SHOTS, "06_t2_case_tablet.png"), full_page=True)
        page.click("[data-action='quiz-case-next']")
        page.wait_for_timeout(150)
        ok("2단계로 이동(STEP 2 / 4)", "STEP 2 / 4" in page.inner_text(".case-steps"))
        page.click(".choice-btn[data-i='0']")
        ok("틀린 답 → ✕ 표시 + 힌트(아직 단계 안 넘어감)", page.locator(".choice-btn.is-wrong").count() == 1 and "STEP 2 / 4" in page.inner_text(".case-steps"))
        for ans in [1, 0, 0]:
            page.click(f".choice-btn[data-i='{ans}']")
            if ans != 0 or page.locator("[data-action='quiz-case-next']").count() > 0:
                page.click("[data-action='quiz-case-next']")
                page.wait_for_timeout(120)
        page.wait_for_selector(".result-panel.win", timeout=5000)
        ok("챌린지 4단계 모두 통과 → 성공(한 번 틀려 별 2)", page.locator(".result-stars .on").inner_text().count("★") == 2)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("t2-101 저장(별 2) + 데일리 2번 완료", st["progress"].get("t2-101", {}).get("stars") == 2 and "t2-101" in st["daily"]["done"], st["progress"].get("t2-101"))
        page.screenshot(path=os.path.join(SHOTS, "07_t2_case_win_tablet.png"), full_page=True)

        # ── 트랙 2: 기준값(threshold) 시뮬레이션 ──
        page.goto(base + "#/play/t2-104", wait_until="networkidle")
        page.wait_for_selector(".feat-btn")
        ok("기준값 시뮬레이션: 사과 10개·기준값 5개", page.locator(".th-item").count() == 10 and page.locator(".feat-btn").count() == 5)
        page.click(".feat-btn[data-t='120']")
        page.wait_for_timeout(150)
        ok("틀린 기준(120g) → 70%·✕ 3개·힌트", "70%" in page.inner_text(".feat-btn[data-t='120']")
           and page.locator(".th-item.is-bad").count() == 3 and page.locator(".hint-line").count() == 1)
        page.click(".feat-btn[data-t='175']")
        page.wait_for_selector(".result-panel.win", timeout=5000)
        ok("정답 기준(175g) → 100% 성공(별 2)", "100%" in page.inner_text(".feat-btn[data-t='175']")
           and page.locator(".result-stars .on").inner_text().count("★") == 2)
        page.screenshot(path=os.path.join(SHOTS, "08_t2_threshold_tablet.png"), full_page=True)

        # ── 트랙 2: 확률 막대(bars) 확인 (t2-105 1단계) ──
        page.goto(base + "#/play/t2-105", wait_until="networkidle")
        page.wait_for_selector(".choice-btn")
        ok("확률 게임: 답 전에는 막대 숨김", page.locator(".prob-list").count() == 0)
        page.click(".choice-btn[data-i='0']")
        page.wait_for_selector(".prob-list")
        ok("정답 후 확률 막대 4개·55% 표시", page.locator(".prob-row").count() == 4 and "55%" in page.inner_text(".prob-list"))

        # ── 트랙 3: 파이썬 코드 읽기 ──
        page.goto(base + "#/play/t3-101", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        ok("파이썬 1번: 줄 번호 2·문자열 강조", page.locator(".code-line .ln").count() == 2 and page.locator(".tok-str").count() >= 4)
        page.screenshot(path=os.path.join(SHOTS, "09_python_tablet.png"), full_page=True)
        page.click(".choice-btn[data-i='1']")
        page.wait_for_selector(".result-panel.win")
        ok("파이썬 1번 정답 + 해설", "인덱스" in page.inner_text(".explain-box") or "0번" in page.inner_text(".explain-box"))
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("t3-101 저장(첫 시도 → 별 3) + 데일리 3번 완료", st["progress"].get("t3-101", {}).get("stars") == 3 and "t3-101" in st["daily"]["done"])

        page.goto(base + "#/play/t3-109", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        page.click(".choice-btn[data-i='0']")
        ok("버그 찾기(off-by-one) 오답 처리", page.locator(".choice-btn.is-wrong").count() == 1)
        page.click(".choice-btn[data-i='1']")
        page.wait_for_selector(".result-panel.win")
        ok("버그 찾기 정답 + 초등 눈높이 설명", "range" in page.inner_text(".explain-box") and "off-by-one" in page.inner_text(".explain-box"))

        page.goto(base + "#/play/t3-104", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        ok("파이썬 4번(중첩 반복): 코드 4줄·for 강조 2개", page.locator(".code-line").count() == 4 and page.locator(".tok-kw").count() >= 2)

        # ── 트랙 4: 오늘의 기획서 1편 → 하루 1편 달성 ──
        page.goto(base + "#/track/4", wait_until="networkidle")
        page.wait_for_selector(".today-plan")
        today_txt = page.inner_text(".today-plan")
        ok("트랙4: 오늘의 기획서 카드(0 / 1편, 1편이면 충분)", "오늘은 기획서 1편이면 충분해요" in today_txt and "0 / 1편" in today_txt and "1편이면 끝" in today_txt, today_txt)
        ok("트랙4 템플릿 6개", page.locator(".tpl-card").count() == 6)
        page.click(".today-plan-actions a.btn-purple")
        page.wait_for_selector("#pf-target")
        ok("기획서 편집기: 빈칸 5개+이름", page.locator("[data-plan-field]").count() == 6)
        ok("편집기 안내에 오늘의 미션 달성 문구", "오늘의 기획서 미션" in page.inner_text(".plan-intro"))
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
        ok("체크리스트 5칸 모두 ✓", page.locator(".check-chip.ok").count() == 5)
        page.click("[data-action='plan-complete']")
        page.wait_for_selector(".done-banner")
        ok("기획서 완성 → 오늘의 기획서 미션 달성 배지", "오늘의 기획서 미션 달성" in page.inner_text(".done-banner")
           and page.locator(".done-banner .achieved-badge").count() == 1, page.inner_text(".done-banner")[:120])
        ok("완성 배너에 별 3(자세히 씀)", page.locator(".done-banner .stars .on").inner_text().count("★") == 3)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("기획서 진도 저장 + 데일리 t4-any 완료", any(k.startswith("plan-") for k in st["progress"]) and "t4-any" in st["daily"]["done"], st["daily"])
        page.screenshot(path=os.path.join(SHOTS, "10_plan_done_tablet.png"), full_page=True)

        page.goto(base + "#/track/4", wait_until="networkidle")
        page.wait_for_selector(".today-plan")
        done_txt = page.inner_text(".today-plan")
        ok("트랙4 달성 상태: 1 / 1편 완성 + 달성 배지", "✅ 오늘의 기획서 달성!" in done_txt and "1 / 1편 완성" in done_txt
           and "1편 완성했어요" in done_txt, done_txt)
        page.screenshot(path=os.path.join(SHOTS, "11_track4_done_tablet.png"), full_page=True)

        # ── 홈: 4개 미션 완료 → 보너스 별 +3 ──
        page.goto(base + "#/", wait_until="networkidle")
        page.wait_for_selector(".daily-item")
        home_txt = page.inner_text("body")
        ok("홈 데일리 미션 4 / 4 완료", "4 / 4 완료" in home_txt, home_txt[:200])
        ok("홈 데일리 4번 기획서 미션 '달성!' 표시", "오늘의 기획서 완성!" in page.inner_text(".daily-list") and page.locator(".daily-item.is-done").count() == 4)
        ok("홈 보너스 안내", "보너스 별 +3" in home_txt)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        stars_sum = sum(v["stars"] for v in st["progress"].values())
        ok("네 미션 모두 완료 → 보너스 별 +3", st["daily"]["bonus"] and st["bonusStars"] == 3, (st["daily"]["bonus"], st["bonusStars"]))
        ok("총 별 = 진행 별 + 보너스 3", page.inner_text("#starText") == str(stars_sum + 3), (page.inner_text("#starText"), stars_sum))
        ok("헤더 스트릭 1", page.inner_text("#streakText") == "1", page.inner_text("#streakText"))
        page.screenshot(path=os.path.join(SHOTS, "12_home_done_tablet.png"), full_page=True)

        # ── 완료 카드 → [학습기록하기] 모달 → localStorage 인박스 연동 ──
        page.click("[data-action='open-record']")
        page.wait_for_selector("#recordModal:not([hidden])")
        page.wait_for_timeout(300)
        modal_txt = page.inner_text("#recordBody")
        ok("기록 모달: 이용시간 자동 채움(>=1) + 오늘 점수 표시", int(page.input_value("#recMinutes")) >= 1 and "오늘 완료" in modal_txt and "정답률" in modal_txt)
        page.click("#recStars .sp-btn[data-v='5']")
        page.fill("#recMemo", "반복 카드를 넣으니 로봇이 진짜 움직여서 신나요!")
        page.click("[data-action='rec-save']")
        page.wait_for_selector(".rec-success")
        page.wait_for_timeout(200)
        ok("기록 저장 성공 화면 + 포트폴리오 링크", "학습기록을 저장했어요" in page.inner_text(".rec-success")
           and page.locator(".rec-success a.btn-teal").get_attribute("href") == PORTRAIT_URL)
        inbox = page.evaluate("JSON.parse(localStorage.getItem('readingPortfolio.externalInbox.v1') || '[]')")
        it = inbox[0] if inbox else {}
        ok("externalInbox.v1에 1건 추가(코딩·AI / ai-coding-play / 별5)",
           isinstance(inbox, list) and len(inbox) == 1 and it.get("category") == "코딩·AI" and it.get("sourceApp") == "ai-coding-play"
           and it.get("score") == 5 and "신나요" in (it.get("memo") or ""), inbox)
        page.click("[data-action='close-record']")
        page.wait_for_timeout(150)
        ok("모달 닫힘", page.locator("#recordModal").is_hidden())
        page.screenshot(path=os.path.join(SHOTS, "13_home_after_tablet.png"), full_page=True)

        # ── 기록 초기화(확인 대화상자 수락) ──
        page.once("dialog", lambda d: d.accept())
        page.click("[data-action='reset-all']")
        page.wait_for_timeout(300)
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ok("초기화 → 진도·기록·기획서 비움", st["progress"] == {} and st["records"] == [] and st["plans"] == [] and st["bonusStars"] == 0, st["progress"])
        ok("초기화 후 별 0 표시", page.inner_text("#starText") == "0")
        ctx.close()

        # ══════════ 1b) 예전 버전 저장 기록과의 호환(구 ID 진도·오늘 미션) ══════════
        import time as _time
        today = _time.strftime("%Y-%m-%d")
        old_state = {
            "v": 1,
            "progress": {"t1-1": {"stars": 3}, "t1-20": {"stars": 2}, "t2-5": {"stars": 3}, "t3-17": {"stars": 1}},
            "streak": {"count": 4, "best": 4, "lastDate": today}, "bonusStars": 2,
            "daily": {"date": today, "m1": "t1-15", "m2": "t2-9", "m3": "t3-14", "done": ["t1-15"], "bonus": False},
            "plans": [{"id": "oldplan1", "tplId": "pet", "name": "옛날 기획서", "target": "a", "goal": "b", "buttons": "c", "rules": "d", "exception": "e",
                       "completed": True, "stars": 2, "createdAt": "2026-12-01T00:00:00.000Z", "updatedAt": "2026-12-01T00:00:00.000Z", "completedAt": "2026-12-01T00:00:00.000Z"}],
            "records": [{"id": "aip-old", "date": today, "createdAt": "2026-12-01T00:00:00.000Z", "title": "옛 기록", "minutes": 5, "score": 4, "memo": "옛 소감"}],
            "usage": {"date": today, "seconds": 30, "unrecorded": 30}, "today": {"date": today, "completed": 1, "first": 1, "items": []},
        }
        ctx = browser.new_context(viewport={"width": 768, "height": 1024}, locale="ko-KR")
        ctx.add_init_script("try { if (!localStorage.getItem('__aip_legacy_seed')) { localStorage.setItem('aiCodingPlay.v1', " + json.dumps(json.dumps(old_state)) + "); localStorage.setItem('__aip_legacy_seed', '1'); } } catch (e) {}")
        page = ctx.new_page()
        watch(page, "legacy")
        page.goto(base + "#/", wait_until="networkidle")
        page.wait_for_selector(".daily-item")
        st = page.evaluate("JSON.parse(localStorage.getItem('aiCodingPlay.v1'))")
        ids = {x["id"] for x in t1d} | {x["id"] for x in t2d} | {x["id"] for x in t3d}
        ok("옛 저장 상태 로드 오류 없음(데일리 4개)", page.evaluate("document.querySelectorAll('.daily-item').length") == 4)
        ok("옛 오늘 미션 ID가 새 목록 ID로 자동 교체", st["daily"]["m1"] in ids and st["daily"]["m2"] in ids and st["daily"]["m3"] in ids
           and st["daily"]["m1"] != "t1-15" and st["daily"]["m1"] == "t1-101", (st["daily"]["m1"], st["daily"]["m2"], st["daily"]["m3"]))
        ok("옛 별·기획서·기록 보존(별 11 = 3+2+3+1+보너스2)", page.inner_text("#starText") == "11" and len(st["plans"]) == 1 and len(st["records"]) == 1,
           (page.inner_text("#starText"), len(st["plans"]), len(st["records"])))
        ok("옛 기획서는 오늘 미션 달성으로 오인하지 않음", "t4-any" not in st["daily"]["done"])
        page.goto(base + "#/track/4", wait_until="networkidle")
        page.wait_for_selector(".plan-row")
        ok("옛 기획서 목록 표시", page.locator(".plan-row").count() == 1 and "옛날 기획서" in page.inner_text(".plan-row"))
        page.goto(base + "#/records", wait_until="networkidle")
        page.wait_for_selector(".record-row")
        ok("옛 학습기록장 표시", page.locator(".record-row").count() == 1 and "옛 소감" in page.inner_text(".record-row"))
        ctx.close()

        # ══════════ 2) 폰 (390×844) ══════════
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "phone")
        page.goto(base, wait_until="networkidle")
        page.wait_for_selector(".track-card")
        ok("폰 홈 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "14_home_phone.png"), full_page=True)

        page.goto(base + "#/play/t1-109", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        g = maze_geometry(page)
        ok("폰 미로 9번(7×7) 칸 49개·정렬·로봇 위치", g["count"] == 49 and g["maxDx"] < 1.5 and g["maxDy"] < 1.5 and g["robotAtStart"], g)
        ok("폰 미로 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "15_maze_phone.png"))

        page.goto(base + "#/play/t2-101", wait_until="networkidle")
        page.wait_for_selector(".data-table")
        ok("폰 사고력 챌린지 화면 가로 넘침 없음(표 스크롤 가능)", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "16_t2_case_phone.png"), full_page=True)

        page.goto(base + "#/play/t2-104", wait_until="networkidle")
        page.wait_for_selector(".feat-btn")
        ok("폰 기준값 시뮬레이션 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "17_t2_threshold_phone.png"), full_page=True)

        page.goto(base + "#/play/t3-104", wait_until="networkidle")
        page.wait_for_selector(".code-block")
        ok("폰 파이썬 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "18_python_phone.png"), full_page=True)

        page.goto(base + "#/track/4", wait_until="networkidle")
        page.wait_for_selector(".today-plan")
        ok("폰 트랙4 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "19_track4_phone.png"), full_page=True)
        page.click(".today-plan-actions a.btn-purple")
        page.wait_for_selector("#pf-target")
        page.fill("#pf-target", "구구단을 처음 배우는 동생")
        ok("폰 기획서 화면 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "20_plan_phone.png"), full_page=True)
        ctx.close()

        # ══════════ 3) 가로 태블릿 (1180×820) ══════════
        ctx = browser.new_context(viewport={"width": 1180, "height": 820}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "wide")
        page.goto(base, wait_until="networkidle")
        page.wait_for_selector(".track-card")
        ok("가로 태블릿 홈 가로 넘침 없음", page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"))
        page.screenshot(path=os.path.join(SHOTS, "21_home_wide.png"))
        page.goto(base + "#/play/t1-103", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        page.click(".pal-btn[data-add='loop']")
        page.click(".pal-btn[data-add='fwd']")
        page.click("[data-action='maze-out']")
        page.wait_for_timeout(150)
        ok("가로 태블릿 미로 2단 배치", page.evaluate("(() => { const a = document.querySelector('.maze-col').getBoundingClientRect(); const b = document.querySelector('.prog-col').getBoundingClientRect(); return b.left > a.right - 2 && Math.abs(a.top - b.top) < 40; })()"))
        page.screenshot(path=os.path.join(SHOTS, "22_maze_wide.png"))
        ctx.close()

        # ══════════ 4) 하위 경로(/ai-play/) 배포 형태 점검 ══════════
        tmp_root = tempfile.mkdtemp(prefix="aip-subpath-")
        os.symlink(ROOT, os.path.join(tmp_root, "ai-play"))
        sub_port = PORT + 1
        httpd2 = make_server(tmp_root, sub_port)
        ctx = browser.new_context(viewport={"width": 768, "height": 1024}, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "subpath")
        sub_base = f"http://127.0.0.1:{sub_port}/ai-play/"
        page.goto(sub_base, wait_until="networkidle")
        page.wait_for_selector(".track-card")
        ok("하위 경로 배포: 홈 정상 로드(CSS·JS·데이터·v=2 쿼리)",
           page.locator(".track-card").count() == 4 and page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(251, 246, 239)"
           and page.evaluate("document.querySelector('script[src*=app]').getAttribute('src')") == "assets/app.js?v=2")
        page.goto(sub_base + "#/play/t1-109", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        g = maze_geometry(page)
        ok("하위 경로 배포: 미로 화면 정상(49칸·정렬)", g["count"] == 49 and g["maxDx"] < 1.5 and g["robotAtStart"], g)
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
