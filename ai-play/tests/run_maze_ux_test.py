"""AI·코딩 놀이터 — 로봇 미로 4대 버그·모바일 한 화면 검사 (아이폰 390×844 기준)

    LD_LIBRARY_PATH=<chromium libs> python3 projects/study-archive/ai-play/tests/run_maze_ux_test.py

검사 내용
  1) 방향 회전 전수 검사: 4방향 × (앞으로 / 오른쪽 돌기 / 왼쪽 돌기 / 시뮬레이션) + CSS 누적 회전(270°→360°가 반대로 안 도는지)
  2) 반복 블록: 안으로 넣기(↓ 반복 안으로) · 밖으로 빼기(↑ 밖으로) · 순서 바꾸기(▲/▼) · 삭제(반복 삭제 시 안 카드 밖으로) · 빈 반복/삭제 후 상태 잠김 없음
  3) 실패 후 ↺ 처음부터/↺ 다시 놓기로 시작 위치·방향 복구, 🗑 비우기(확인 1회) 동작
  4) 390×844 한 화면: 보드 + 내 카드 + 실행/초기화 + 명령 팔레트가 스크롤 없이 보이는지(긴 카드 목록은 내부 스크롤)
  5) 스크린샷: ../../shots/ai_play_mobile_home.png · ai_play_mobile_loop.png · ai_play_mobile_fail_reset.png
  6) 콘솔·페이지 오류 0건, 가로 넘침 0건
"""
import math
import os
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
SHOTS = os.path.join(WORKSPACE, "shots")
FALLBACK_SHOTS = os.path.join(WORKSPACE, "downloads", "ai-coding-play")
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(FALLBACK_SHOTS, exist_ok=True)
PORT = 8794

DIRS = [(0, 1), (1, 0), (0, -1), (-1, 0)]  # 0:오른쪽(동) 1:아래(남) 2:왼쪽(서) 3:위(북)
BASE_DEG = [90, 180, 270, 0]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def make_server(directory, port):
    httpd = ThreadingHTTPServer(("127.0.0.1", port), partial(Quiet, directory=directory))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


ROBOT_JS = """() => {
  const r = document.querySelector('#robotEl'); if (!r) return null;
  const body = r.querySelector('.bot-body');
  const m = getComputedStyle(body).transform;
  let ang = 0;
  if (m && m !== 'none') { const p = m.slice(m.indexOf('(')+1, -1).split(',').map(Number); ang = Math.atan2(p[1], p[0]) * 180/Math.PI; if (ang < 0) ang += 360; }
  const c = el => { const b = el.getBoundingClientRect(); return { x: b.left + b.width/2, y: b.top + b.height/2, w: b.width, h: b.height }; };
  const bc = c(body), ac = c(r.querySelector('.bot-arrow'));
  const e1 = c(r.querySelector('.bot-eye.e1')), e2 = c(r.querySelector('.bot-eye.e2'));
  const ec = { x: (e1.x + e2.x) / 2, y: (e1.y + e2.y) / 2 };
  return { cls: r.className, dir: +r.dataset.dir, angle: +r.dataset.angle, matrixAngle: ang,
    row: +r.style.gridRow, col: +r.style.gridColumn,
    nose: { dx: ac.x - bc.x, dy: ac.y - bc.y }, eyes: { dx: ec.x - bc.x, dy: ec.y - bc.y },
    bodySize: bc.w };
}"""

METRICS_JS = """() => {
  const vh = window.innerHeight, vw = window.innerWidth;
  const q = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right), h: Math.round(b.height), w: Math.round(b.width) }; };
  const inView = r => !!r && r.top >= 0 && r.left >= -1 && r.bottom <= vh + 1 && r.right <= vw + 1;
  const list = document.querySelector('#progList');
  const parts = { grid: q('#mazeGrid'), progCard: q('.prog-card'), list: q('#progList'), run: q('.run-row'), runBtn: q('#runBtn'), hintBtn: q('[data-action=maze-hint]'), againBtn: q('[data-action=maze-again]'), clearBtn: q('[data-action=maze-clear]'), palette: q('.palette-wrap') };
  const pals = [...document.querySelectorAll('.pal-btn')].map(e => Math.round(e.getBoundingClientRect().height));
  const out = { vh, vw, scrollH: document.documentElement.scrollHeight, scrollW: document.documentElement.scrollWidth, scrollY: window.scrollY,
    parts, palHeights: pals, listScroll: list ? { sh: list.scrollHeight, ch: list.clientHeight, oy: getComputedStyle(list).overflowY } : null,
    allInView: Object.values(parts).every(inView) };
  return out;
}"""

ANGLE_SAMPLER_JS = """(ms) => {
  window.__angSamples = [];
  const el = document.querySelector('.bot-body');
  const t0 = performance.now();
  function tick() {
    const m = getComputedStyle(el).transform;
    let a = 0;
    if (m && m !== 'none') { const p = m.slice(m.indexOf('(')+1, -1).split(',').map(Number); a = Math.atan2(p[1], p[0]) * 180/Math.PI; if (a < 0) a += 360; }
    window.__angSamples.push([Math.round(performance.now() - t0), Math.round(a * 10) / 10]);
    if (performance.now() - t0 < ms) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}"""


def unwrap(samples):
    out = []
    prev = None
    for t, a in samples:
        v = a
        if prev is not None:
            while v - prev > 180:
                v -= 360
            while v - prev < -180:
                v += 360
        out.append((t, v))
        prev = v
    return out


def main():
    httpd = make_server(ROOT, PORT)
    base = f"http://127.0.0.1:{PORT}/"
    checks = []
    errors = []
    shot_paths = {}

    def ok(name, cond, extra=""):
        checks.append((name, bool(cond), extra))
        print(("PASS " if cond else "FAIL ") + name + ((" — " + str(extra)) if extra and not cond else ""))

    def watch(page, label):
        page.on("console", lambda m: errors.append(f"[{label}] console.{m.type}: {m.text}") if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(f"[{label}] pageerror: {e}"))
        page.on("response", lambda r: errors.append(f"[{label}] HTTP {r.status}: {r.url}") if r.status >= 400 else None)

    def open_level(page, lid):
        page.evaluate("location.hash = '#/'")
        page.wait_for_timeout(40)
        page.evaluate(f"location.hash = '#/play/{lid}'")
        page.wait_for_selector("#mazeGrid")
        page.wait_for_timeout(60)

    def add(page, kinds):
        for k in kinds:
            page.click(f".pal-btn[data-add='{k}']")
            page.wait_for_timeout(20)

    def prog(page):
        return page.evaluate("() => JSON.parse(JSON.stringify(window.AIPlayDebug.getMaze().program))")

    def wait_run_done(page, timeout=20000):
        page.wait_for_function(
            "() => { const m = window.AIPlayDebug.getMaze(); return m && !m.running && (m.finished || m.resultMsg); }",
            timeout=timeout)
        page.wait_for_timeout(260)  # 마지막 회전 트랜지션(.2s)이 끝난 뒤 상태를 읽는다

    def flat(nodes):
        out = []
        for n in nodes:
            out.append(n["t"] + (("(" + str(n.get("n")) + ")") if n["t"] == "loop" else ("(" + str(n.get("c")) + ")" if n["t"] == "if" else "")))
            for ch in n.get("body") or []:
                out.append("  " + ch["t"])
        return out

    def dir_err(vec, d):
        dr, dc = DIRS[d]
        dx, dy = dc, dr  # 화면 좌표: dx=열(오른쪽 +), dy=행(아래 +)
        a = math.degrees(math.atan2(vec["dy"], vec["dx"]))
        b = math.degrees(math.atan2(dy, dx))
        return abs((a - b + 180) % 360 - 180)

    with sync_playwright() as p:
        browser = p.chromium.launch()

        # ══════════ A) 아이폰 390×844 미로 화면 ══════════
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "phone")
        page.goto(base + "#/play/t1-101", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")

        # ── 1. 4방향 × (앞으로 / 오른쪽 / 왼쪽) 단위 검사 ──
        sim_js = """() => {
          const D = window.AIPlayDebug, out = [];
          for (let d = 0; d < 4; d++) {
            const lv = { grid: ['#####', '#...#', '#.S.#', '#...#', '#####'], dir: d };
            const f = D.simulate(lv, [{ t: 'fwd' }]);
            const r = D.simulate(lv, [{ t: 'right' }, { t: 'fwd' }]);
            const l = D.simulate(lv, [{ t: 'left' }, { t: 'fwd' }]);
            out.push({ d, f: f.trace[0], rTurn: r.trace[0].d, rPos: [r.trace[1].r, r.trace[1].c], lTurn: l.trace[0].d, lPos: [l.trace[1].r, l.trace[1].c],
              dR: D.turnDeltaDeg(d, (d + 1) % 4), dL: D.turnDeltaDeg(d, (d + 3) % 4), base: D.dirBaseDeg(d) });
          }
          return out;
        }"""
        sim = page.evaluate(sim_js)
        ok("시뮬레이터: 4방향 모두 앞으로 = 그 방향 칸으로 이동",
           all(row["f"]["type"] == "move" and (row["f"]["r"], row["f"]["c"]) == (2 + DIRS[row["d"]][0], 2 + DIRS[row["d"]][1]) for row in sim), sim)
        ok("시뮬레이터: 오른쪽 돌기 = (d+1)방향·시계 +90°, 왼쪽 돌기 = (d+3)방향·반시계 -90°",
           all(row["rTurn"] == (row["d"] + 1) % 4 and row["lTurn"] == (row["d"] + 3) % 4 and row["dR"] == 90 and row["dL"] == -90 for row in sim), sim)
        ok("방향 기준각: 동90·남180·서270·북0", [row["base"] for row in sim] == [90, 180, 270, 0], [row["base"] for row in sim])
        ok("누적 회전 델타: 270°→360°(d2→d3) = +90(시계), d0→d3 = -90(반시계), d0→d2 = 180",
           page.evaluate("() => [AIPlayDebug.turnDeltaDeg(2,3), AIPlayDebug.turnDeltaDeg(0,3), AIPlayDebug.turnDeltaDeg(0,2), AIPlayDebug.turnDeltaDeg(3,0)]") == [90, -90, 180, 90])

        progs = {
            0: ["fwd"],
            1: ["fwd", "fwd", "right", "fwd"],
            2: ["fwd", "fwd", "right", "fwd", "fwd", "right", "fwd"],
            3: ["fwd", "fwd", "right", "fwd", "fwd", "right", "right", "fwd"],
        }
        exp_cell = {0: (0, 1), 1: (1, 2), 2: (2, 1), 3: (1, 2)}
        for d in [0, 1, 2, 3]:
            open_level(page, "t1-101")
            add(page, progs[d])
            page.click("#runBtn")
            wait_run_done(page)
            st = page.evaluate(ROBOT_JS)
            er, ec = exp_cell[d]
            ok(f"d{d} 화면: 로봇 좌표=실제 이동 도착 칸({er},{ec})·방향 d{d}",
               st["row"] == er + 1 and st["col"] == ec + 1 and st["dir"] == d and f" d{d}" in (" " + st["cls"]),
               st)
            ok(f"d{d} 화면: 회전각 mod360={BASE_DEG[d]}° · CSS matrix 일치",
               st["angle"] % 360 == BASE_DEG[d] and abs(((st["matrixAngle"] - BASE_DEG[d]) + 180) % 360 - 180) < 1.5, st)
            ok(f"d{d} 화면: 주황 삼각 코·눈이 {['오른쪽', '아래', '왼쪽', '위'][d]}을 가리킴(앞으로 가는 칸과 같은 쪽)",
               dir_err(st["nose"], d) < 12 and dir_err(st["eyes"], d) < 12, st)

        # 4방향 × 오른쪽 돌기 / 왼쪽 돌기: UI에서 회전 카드를 실행해 dir·누적각·CSS matrix 확인
        setup_turns = {0: [], 1: ["right"], 2: ["right", "right"], 3: ["left"]}
        rot_ok = True
        rot_rows = []
        for d in [0, 1, 2, 3]:
            open_level(page, "t1-101")
            add(page, setup_turns[d])
            base_angle = 90 + 90 * setup_turns[d].count("right") - 90 * setup_turns[d].count("left")
            if setup_turns[d]:
                page.click("#runBtn")
                wait_run_done(page)
            st = page.evaluate(ROBOT_JS)
            ok(f"d{d} 준비: 회전 카드 {setup_turns[d]} 뒤 방향 d{d}·각도 mod360={BASE_DEG[d]}°",
               st["dir"] == d and st["angle"] % 360 == BASE_DEG[d] and abs(((st["matrixAngle"] - BASE_DEG[d]) + 180) % 360 - 180) < 1.5, st)
            add(page, ["right"])
            page.click("#runBtn")
            wait_run_done(page)
            st_r = page.evaluate(ROBOT_JS)
            good_r = (st_r["dir"] == (d + 1) % 4 and (st_r["angle"] - st["angle"]) % 360 == 90
                      and st_r["angle"] % 360 == BASE_DEG[(d + 1) % 4]
                      and abs(((st_r["matrixAngle"] - BASE_DEG[(d + 1) % 4]) + 180) % 360 - 180) < 1.5)
            add(page, ["left"])
            page.click("#runBtn")
            wait_run_done(page)
            st_l = page.evaluate(ROBOT_JS)
            good_l = (st_l["dir"] == d and (st_l["angle"] - st_r["angle"]) % 360 == 270
                      and st_l["angle"] % 360 == BASE_DEG[d]
                      and abs(((st_l["matrixAngle"] - BASE_DEG[d]) + 180) % 360 - 180) < 1.5)
            rot_rows.append((f"d{d}", "right→", st_r["dir"], st_r["angle"] % 360, "left→", st_l["dir"], st_l["angle"] % 360, good_r, good_l))
            rot_ok = rot_ok and good_r and good_l
        ok("4방향 모두: 오른쪽 돌기 = 시계 +90°→(d+1), 왼쪽 돌기 = 반시계 -90°→(d+3) (방향·누적각 mod360·matrix 일치)",
           rot_ok, rot_rows)

        # ── 1b. CSS 트랜지션 방향: 270°→360°가 반대로 270° 돌지 않는지 실시간 샘플링 ──
        open_level(page, "t1-101")
        add(page, ["fwd", "fwd", "right", "fwd", "fwd", "right"])  # (2,2) 서쪽 = 270°
        page.click("#runBtn")
        wait_run_done(page)
        st0 = page.evaluate(ROBOT_JS)
        page.click("[data-action='maze-again']")  # 시작 자리·동쪽으로
        page.wait_for_timeout(320)
        st_home = page.evaluate(ROBOT_JS)
        base_a = st_home["angle"]
        page.click(".pal-btn[data-add='right']")  # 같은 프로그램을 다시 실행하면 오른쪽 돌기 3번 = +270°
        page.evaluate(ANGLE_SAMPLER_JS, 2700)
        page.click("#runBtn")
        page.wait_for_timeout(2800)
        wait_run_done(page)
        s1 = unwrap(page.evaluate("window.__angSamples"))
        vals1 = [v for _, v in s1]
        # 동쪽(90° mod 360)에서 오른쪽 돌기 3번 = +270(시계)만. 270°→360° 구간도 +방향으로만 지나간다.
        ok("누적 회전(동 90°→오른쪽×3→360°): 샘플이 +270°만큼 시계방향으로만 증가(270°→0°에서 반대로 270° 안 돎)",
           vals1 and min(vals1) >= base_a % 360 - 1 and max(vals1) <= base_a % 360 + 271
           and all(-0.8 <= vals1[i + 1] - vals1[i] <= 40 for i in range(len(vals1) - 1))
           and abs(vals1[-1] - (base_a % 360 + 270)) < 1.5 and any(base_a % 360 + 255 < v < base_a % 360 + 285 for v in vals1),
           (st0["angle"], base_a, vals1[::max(1, len(vals1) // 14)], vals1[-1] if vals1 else None))

        open_level(page, "t1-101")
        page.click(".pal-btn[data-add='left']")  # 90° → 0° (북)
        page.evaluate(ANGLE_SAMPLER_JS, 900)
        page.click("#runBtn")
        page.wait_for_timeout(1000)
        wait_run_done(page)
        s2 = unwrap(page.evaluate("window.__angSamples"))
        vals2 = [v for _, v in s2]
        ok("누적 회전(동 90°→왼쪽 돌기→북 0°): 샘플이 90→0으로 반시계방향으로만 감소(시계로 270° 안 돎)",
           vals2 and max(vals2) <= 91 and min(vals2) >= -1 and all(-40 <= vals2[i + 1] - vals2[i] <= 0.8 for i in range(len(vals2) - 1)) and abs(vals2[-1] - 0) < 1.5,
           (vals2[::max(1, len(vals2) // 12)], vals2[-1] if vals2 else None))

        # ── 2. 반복 블록 넣기/빼기/순서/삭제 ──
        open_level(page, "t1-102")
        add(page, ["fwd"])
        add(page, ["loop"])
        p = prog(page)
        ok("반복 카드를 놓으면 바로 '반복 2번 안'이 넣을 곳으로 열림(다 넣었어요 표시)",
           len(p) == 2 and p[1]["t"] == "loop" and "반복 2번" in page.inner_text(".ins-bar") and page.locator("[data-action='maze-out']").is_visible(), p)
        add(page, ["fwd", "right"])
        p = prog(page)
        ok("반복 안에 앞으로·오른쪽 들어감", len(p) == 2 and len(p[1]["body"]) == 2, p)
        page.click("[data-action='maze-out']")
        page.wait_for_timeout(60)
        ok("다 넣었어요 → 바깥으로 나옴(바깥 칩 활성, 다 넣었어요 사라짐)",
           page.locator(".ins-bar .crumb.is-on").inner_text() == "바깥" and page.locator("[data-action='maze-out']").count() == 0 and page.locator("[data-action='maze-out']").count() == 0)
        into_btn = page.locator(".prog-list > .node-simple [data-action='maze-into']")
        ok("바깥 카드에 '↓ 반복 안으로' 버튼 표시(바로 뒤 반복으로 들어감)", into_btn.count() == 1 and "반복 안으로" in into_btn.inner_text(), into_btn.count())
        into_btn.click()
        page.wait_for_timeout(80)
        p = prog(page)
        ok("↓ 반복 안으로 → 바로 뒤 반복의 맨 앞으로 들어감(바깥 0장·안 3장)",
           len(p) == 1 and p[0]["t"] == "loop" and [c["t"] for c in p[0]["body"]] == ["fwd", "fwd", "right"], flat(p))

        # 반복 안에 카드 더 넣고, ↑ 밖으로 빼기
        page.click(".node-tap[data-path='0']")
        page.wait_for_timeout(50)
        add(page, ["left"])
        page.click("[data-action='maze-out']")
        page.wait_for_timeout(50)
        p = prog(page)
        ok("반복 제목을 눌러 반복 안으로 다시 들어가 카드 추가(안 4장)",
           [c["t"] for c in p[0]["body"]] == ["fwd", "fwd", "right", "left"], flat(p))
        lift_btn = page.locator("[data-action='maze-lift'][data-path='0.0']")
        ok("반복 안 카드마다 '↑ 밖으로' 버튼 표시", lift_btn.count() == 1 and "밖으로" in lift_btn.inner_text())
        lift_btn.click()
        page.wait_for_timeout(80)
        p = prog(page)
        ok("↑ 밖으로 → 반복 바로 뒤(바깥)로 카드가 나옴(반복 안 3장 + 바깥 1장)",
           len(p) == 2 and p[0]["t"] == "loop" and [c["t"] for c in p[0]["body"]] == ["fwd", "right", "left"] and p[1]["t"] == "fwd", flat(p))

        # 순서 바꾸기: 바깥 반복 ▼ → [fwd, loop], 반복 ▲ → [loop, fwd]
        page.click(".prog-list > .node-block [data-action='maze-down'][data-path='0']")
        page.wait_for_timeout(60)
        p = prog(page)
        ok("▼ 순서 바꾸기(바깥): 반복이 아래 카드와 자리 바뀜",
           [n["t"] for n in p] == ["fwd", "loop"], flat(p))
        first_cls = page.evaluate("document.querySelector('.prog-list > *').className")
        ok("DOM 순서도 함께 바뀜(첫 카드가 앞으로)", "node-simple" in first_cls, first_cls)
        page.click(".prog-list > .node-block [data-action='maze-up'][data-path='1']")
        page.wait_for_timeout(60)
        p = prog(page)
        ok("▲ 순서 바꾸기: 다시 [반복, 앞으로]", [n["t"] for n in p] == ["loop", "fwd"], flat(p))

        # 반복 안 순서 바꾸기: [fwd, right, left] → right를 ▲ → [right, fwd, left]
        page.click("[data-action='maze-up'][data-path='0.1']")
        page.wait_for_timeout(60)
        p = prog(page)
        ok("▲ 순서 바꾸기(반복 안): 오른쪽 돌기가 한 칸 위로",
           [c["t"] for c in p[0]["body"]] == ["right", "fwd", "left"], flat(p))

        # 바깥 카드를 다시 반복 안으로 → 반복 하나만 남음 (바로 앞 반복의 맨 끝으로)
        page.click(".prog-list > .node-simple [data-action='maze-into']")
        page.wait_for_timeout(60)
        p = prog(page)
        ok("↓ 반복 안으로(두 번째) → 바깥 카드까지 반복 안 맨 끝으로(안 4장)",
           len(p) == 1 and [c["t"] for c in p[0]["body"]] == ["right", "fwd", "left", "fwd"], flat(p))

        # 카드 삭제(반복 안) + 삭제 후에도 넣을 곳이 풀리지 않음
        page.click(".node-tap[data-path='0']")
        page.wait_for_timeout(40)
        page.click("[data-action='maze-del'][data-path='0.0']")
        page.wait_for_timeout(60)
        p = prog(page)
        ok("✕ 삭제(반복 안 카드) 즉시 반영",
           [c["t"] for c in p[0]["body"]] == ["fwd", "left", "fwd"], flat(p))
        ok("삭제 뒤에도 '반복 2번 안' 상태 유지(잠김 없음)", "반복 2번" in page.inner_text(".ins-bar") and page.locator("[data-action='maze-out']").is_visible(), page.inner_text(".ins-bar"))
        add(page, ["fwd"])
        p = prog(page)
        ok("삭제 뒤 추가한 카드도 반복 안으로 들어감",
           [c["t"] for c in p[0]["body"]] == ["fwd", "left", "fwd", "fwd"], flat(p))

        # 반복 자체 삭제 → 안 카드는 밖으로 꺼내짐
        page.click("[data-action='maze-del'][data-path='0']")
        page.wait_for_timeout(80)
        p = prog(page)
        ok("반복 ✕ 삭제 → 안에 있던 카드 4장이 사라지지 않고 바깥으로 꺼내짐",
           len(p) == 4 and [n["t"] for n in p] == ["fwd", "left", "fwd", "fwd"], flat(p))
        ok("반복 삭제 안내 토스트('밖으로 꺼냈어요')", "밖으로 꺼냈어요" in page.inner_text("#toastWrap"), page.inner_text("#toastWrap"))
        ok("반복 삭제 후 바깥 칩 활성·다 넣었어요 없음",
           page.locator(".ins-bar .crumb.is-on").inner_text() == "바깥" and page.locator("[data-action='maze-out']").count() == 0)

        # 빈 반복 + 카드 넣기 → 안 카드 삭제 → 다시 넣기 (상태 잠김 없음)
        page.once("dialog", lambda d: d.accept())
        page.click("[data-action='maze-clear']")
        page.wait_for_timeout(80)
        add(page, ["loop"])
        page.click("[data-action='maze-out']")
        add(page, ["fwd"])
        into2 = page.locator(".prog-list > .node-simple [data-action='maze-into']")
        ok("빈 반복 옆 바깥 카드에 '↓ 반복 안으로' 표시", into2.count() == 1)
        into2.click()
        page.wait_for_timeout(60)
        p = prog(page)
        ok("빈 반복 안으로 카드가 들어감", len(p) == 1 and [c["t"] for c in p[0]["body"]] == ["fwd"], flat(p))
        page.click(".node-tap[data-path='0']")
        page.wait_for_timeout(40)
        page.click("[data-action='maze-del'][data-path='0.0']")
        page.wait_for_timeout(60)
        p = prog(page)
        ok("반복 안 마지막 카드를 지워 빈 반복이 돼도 상태가 잠기지 않음",
           len(p) == 1 and p[0]["t"] == "loop" and p[0]["body"] == [] and "반복 2번" in page.inner_text(".ins-bar"), flat(p))
        add(page, ["fwd"])
        p = prog(page)
        ok("빈 반복 안에 다시 카드를 넣을 수 있음", len(p[0]["body"]) == 1, flat(p))
        page.click("[data-action='maze-out']")
        page.wait_for_timeout(40)
        # 앞 카드 삭제해도 열어 둔 반복(__id)이 다른 카드로 옮겨가지 않음
        add(page, ["fwd"])
        page.click(".node-tap[data-path='0']")  # 반복을 넣을 곳으로 열어 둠
        page.wait_for_timeout(40)
        page.click("[data-action='maze-del'][data-path='1']")  # 뒤의 바깥 카드 삭제
        page.wait_for_timeout(60)
        p = prog(page)
        ok("열어 둔 반복 앞/뒤에서 다른 카드를 지워도 넣을 곳이 그대로 반복(__id 유지)",
           len(p) == 1 and "반복 2번" in page.inner_text(".ins-bar"), (flat(p), page.inner_text(".ins-bar")))
        add(page, ["right"])
        p = prog(page)
        ok("그 상태에서 넣은 카드가 정확히 그 반복 안으로 들어감",
           len(p) == 1 and [c["t"] for c in p[0]["body"]] == ["fwd", "right"], flat(p))

        # UI 클릭만으로 2번 문제 정답 만들기 → 성공(별 3)
        page.once("dialog", lambda d: d.accept())
        page.click("[data-action='maze-clear']")
        page.wait_for_timeout(80)
        add(page, ["loop"])
        add(page, ["fwd"])
        page.click("[data-action='loop-inc'][data-path='0']")
        page.click("[data-action='loop-inc'][data-path='0']")
        page.click("[data-action='maze-out']")
        add(page, ["right"])
        add(page, ["loop"])
        add(page, ["fwd"])
        page.click("[data-action='loop-inc'][data-path='2']")
        page.click("[data-action='maze-out']")
        add(page, ["right"])
        add(page, ["loop"])
        add(page, ["fwd"])
        page.click("[data-action='loop-inc'][data-path='4']")
        page.click("[data-action='maze-out']")
        page.click("#runBtn")
        page.wait_for_selector(".result-panel.win", timeout=25000)
        page.wait_for_timeout(200)
        ok("UI로 만든 반복 카드 정답 [반복4>앞으로, 오른쪽, 반복3>앞으로, 오른쪽, 반복3>앞으로] → 2번 문제 탈출 성공 별 3",
           page.locator(".result-stars .on").inner_text().count("★") == 3 and "카드 8장" in page.inner_text("#progCount"), page.inner_text("#progCount"))

        # ── 3. 실패 후 ↺ 다시 놓기 / ↺ 처음부터 / 🗑 비우기 ──
        open_level(page, "t1-101")
        ok("실행 줄에 ▶ 실행! · ↺ 처음부터 · 💡 힌트가 모두 보임",
           "실행" in page.inner_text("#runBtn") and "처음부터" in page.inner_text("[data-action='maze-again']")
           and "힌트" in page.inner_text("[data-action='maze-hint']") and page.locator("[data-action='maze-clear']").is_visible())
        add(page, ["fwd", "fwd", "fwd"])
        page.click("#runBtn")
        wait_run_done(page)
        st_fail = page.evaluate(ROBOT_JS)
        fail_txt = page.inner_text("#mazeMsgWrap")
        ok("벽 충돌 실패: 로봇이 부딪힌 자리(0,2)서 멈추고 실패 메시지 표시",
           st_fail["row"] == 1 and st_fail["col"] == 3 and "벽에 부딪혔" in fail_txt, (st_fail, fail_txt))
        ok("실패 메시지 안에 '↺ 다시 놓기' 버튼이 바로 보임", page.locator("#mazeMsgWrap [data-action='maze-again']").is_visible() and "다시 놓기" in page.inner_text("#mazeMsgWrap [data-action='maze-again']"))
        page.click("#mazeMsgWrap [data-action='maze-again']")
        page.wait_for_timeout(320)
        st_back = page.evaluate(ROBOT_JS)
        ok("↺ 다시 놓기 → 로봇이 시작 칸·처음 방향(d0)으로 돌아가고 카드 3장은 그대로",
           st_back["row"] == 1 and st_back["col"] == 1 and st_back["dir"] == 0 and st_back["angle"] % 360 == 90
           and len(prog(page)) == 3 and page.locator(".cell.trail").count() == 0 and "벽에 부딪혔" not in page.inner_text("#mazeMsgWrap"), st_back)

        # 방향까지 되돌리기: 회전 카드 실행 뒤 ↺ 처음부터
        open_level(page, "t1-101")
        add(page, ["right"])
        page.click("#runBtn")
        wait_run_done(page)
        st_turn = page.evaluate(ROBOT_JS)
        page.click(".run-row [data-action='maze-again']")
        page.wait_for_timeout(320)
        st_home = page.evaluate(ROBOT_JS)
        ok("오른쪽 돌기 실행 뒤 실행 줄 '↺ 처음부터' → 시작 자리·처음 방향(동쪽 90°)·카드 유지",
           st_turn["dir"] == 1 and st_home["row"] == 1 and st_home["col"] == 1 and st_home["dir"] == 0 and st_home["angle"] % 360 == 90 and len(prog(page)) == 1,
           (st_turn, st_home))

        # 비우기(확인 1회): 취소하면 유지, 확인하면 비움
        add(page, ["fwd"])
        page.once("dialog", lambda d: d.dismiss())
        page.click("[data-action='maze-clear']")
        page.wait_for_timeout(100)
        ok("🗑 비우기 → 확인 대화상자에서 취소하면 카드 유지", len(prog(page)) == 2, flat(prog(page)))
        page.once("dialog", lambda d: d.accept())
        page.click("[data-action='maze-clear']")
        page.wait_for_timeout(150)
        ok("🗑 비우기 확인 → 카드 0장·로봇 시작 자리·바깥 상태",
           len(prog(page)) == 0 and "카드 0장" in page.inner_text("#progCount") and page.locator(".ins-bar .crumb.is-on").inner_text() == "바깥"
           and page.evaluate(ROBOT_JS)["col"] == 1)

        ctx.close()

        # ══════════ B) 390×844 한 화면 압축 레이아웃 ══════════
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "mobile-layout")
        page.goto(base + "#/play/t1-101", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        m = page.evaluate(METRICS_JS)
        ok("390×844 첫 화면(1번 문제): 스크롤 0 — 보드·내 카드·실행/처음부터/힌트·팔레트 모두 한 화면 안",
           m["scrollH"] <= m["vh"] + 1 and m["allInView"] and m["scrollY"] == 0, m)
        ok("390×844 가로 넘침 없음", m["scrollW"] <= m["vw"] + 1, (m["scrollW"], m["vw"]))
        shot_paths["home"] = os.path.join(SHOTS, "ai_play_mobile_home.png")
        page.screenshot(path=shot_paths["home"])

        # 반복 카드 + 바깥 카드가 함께 보이는 상태
        page.evaluate("location.hash = '#/'")
        page.wait_for_timeout(40)
        page.evaluate("location.hash = '#/play/t1-102'")
        page.wait_for_selector("#mazeGrid")
        page.wait_for_timeout(60)
        add(page, ["loop"])
        add(page, ["fwd", "right"])
        page.click("[data-action='maze-out']")
        add(page, ["fwd"])
        page.wait_for_timeout(80)
        m = page.evaluate(METRICS_JS)
        ok("390×844 반복 카드·'↓ 반복 안으로' 상태: 스크롤 0 · 모두 한 화면 안",
           m["scrollH"] <= m["vh"] + 1 and m["allInView"] and m["scrollW"] <= m["vw"] + 1, m)
        into_c = page.locator("[data-action='maze-into']")
        ok("바깥 카드에 '↓ 반복 안으로' 버튼이 한 화면 안에 보임", into_c.count() == 1 and into_c.is_visible())
        shot_paths["loop"] = os.path.join(SHOTS, "ai_play_mobile_loop.png")
        page.screenshot(path=shot_paths["loop"])

        # 긴 카드 목록(8장) → 카드 영역만 내부 스크롤, 보드·실행·팔레트는 그대로 보임
        for _ in range(7):
            page.click(".pal-btn[data-add='fwd']")
            page.wait_for_timeout(15)
        page.wait_for_timeout(80)
        m2 = page.evaluate(METRICS_JS)
        ok("카드 8장: 페이지는 스크롤 0, 카드 목록(#progList)만 내부 스크롤",
           m2["scrollH"] <= m2["vh"] + 1 and m2["listScroll"]["sh"] > m2["listScroll"]["ch"] and m2["listScroll"]["oy"] == "auto"
           and m2["allInView"], m2)
        ok("카드 8장에서도 보드·실행 줄·팔레트가 화면 안에 그대로 보임(보드 안 가려짐)",
           m2["parts"]["grid"]["bottom"] < m2["parts"]["progCard"]["top"] and m2["parts"]["run"]["bottom"] <= m2["parts"]["palette"]["top"] + 1 and m2["parts"]["palette"]["bottom"] <= 844)
        page.screenshot(path=os.path.join(SHOTS, "ai_play_mobile_long_cards.png"))

        # 실행 중에도 보드와 카드가 동시에 보이는지
        page.click("#runBtn")
        page.wait_for_timeout(400)
        m3 = page.evaluate(METRICS_JS)
        ok("실행 중에도 보드·카드 목록·실행 줄이 같은 화면에 보임",
           m3["allInView"] and page.evaluate("AIPlayDebug.getMaze().running") in (True, False), m3)
        wait_run_done(page)
        page.wait_for_timeout(100)

        # 7×7 최종 미로(9번) 첫 화면
        page.evaluate("location.hash = '#/'")
        page.wait_for_timeout(40)
        page.evaluate("location.hash = '#/play/t1-109'")
        page.wait_for_selector("#mazeGrid")
        page.wait_for_timeout(80)
        m7 = page.evaluate(METRICS_JS)
        ok("390×844 7×7(9번) 첫 화면: 스크롤 0 · 보드·실행 줄·팔레트 한 화면 안 · 가로 넘침 0",
           m7["scrollH"] <= m7["vh"] + 1 and m7["allInView"] and m7["scrollW"] <= m7["vw"] + 1, m7)
        page.screenshot(path=os.path.join(SHOTS, "ai_play_mobile_level9.png"))

        # 실패 화면 (1번 문제로)
        page.evaluate("location.hash = '#/'")
        page.wait_for_timeout(40)
        page.evaluate("location.hash = '#/play/t1-101'")
        page.wait_for_selector("#mazeGrid")
        page.wait_for_timeout(60)
        add(page, ["fwd", "fwd", "fwd"])
        page.click("#runBtn")
        wait_run_done(page)
        page.wait_for_timeout(120)
        mf = page.evaluate(METRICS_JS)
        ok("실패 화면(벽 충돌): 스크롤 0 · 보드·실패 메시지+'↺ 다시 놓기'·실행 줄·팔레트 모두 한 화면 안",
           mf["scrollH"] <= mf["vh"] + 1 and mf["allInView"] and page.locator("#mazeMsgWrap [data-action='maze-again']").is_visible(), mf)
        shot_paths["fail"] = os.path.join(SHOTS, "ai_play_mobile_fail_reset.png")
        page.screenshot(path=shot_paths["fail"])

        # 터치 영역 크기
        touch = page.evaluate("""() => {
          const h = s => [...document.querySelectorAll(s)].map(e => Math.round(e.getBoundingClientRect().height));
          return { run: h('.run-row .btn'), pal: h('.pal-btn'), node: h('.n-btn'), crumb: h('.crumb'), clear: h('.clear-btn') };
        }""")
        ok("주요 버튼 터치 영역: 실행 줄 44px↑ · 팔레트 44px↑ (작은 카드 조작 버튼 32px↑)",
           min(touch["run"]) >= 44 and min(touch["pal"]) >= 44 and min(touch["node"]) >= 32, touch)

        ctx.close()

        # ══════════ C) 태블릿 768×1024 · 가로 1180×820 회귀 확인 ══════════
        ctx = browser.new_context(viewport={"width": 768, "height": 1024}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "tablet")
        page.goto(base + "#/play/t1-102", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        add(page, ["loop"])
        add(page, ["fwd"])
        page.click("[data-action='maze-out']")
        add(page, ["right"])
        page.wait_for_timeout(80)
        tg = page.evaluate("""() => { const a = document.querySelector('.maze-col').getBoundingClientRect(); const b = document.querySelector('.prog-col').getBoundingClientRect(); return { twoCol: b.left > a.right - 2, overflow: document.documentElement.scrollWidth <= window.innerWidth + 1 }; }""")
        ok("태블릿 768×1024: 미로 2단 배치 유지 · 가로 넘침 없음", tg["twoCol"] and tg["overflow"], tg)
        st = page.evaluate(ROBOT_JS)
        ok("태블릿 로봇 방향 표시 정상(d0 동쪽 90°, 코·눈 오른쪽)", st["dir"] == 0 and abs(st["matrixAngle"] - 90) < 1.5 and dir_err(st["nose"], 0) < 12, st)
        ok("태블릿: 반복 안 카드 '↑ 밖으로'·각 카드 순서 버튼(▲/▼) 보임",
           page.locator("[data-action='maze-lift']").count() == 1 and page.locator("[data-action='maze-up']").count() == 3 and page.locator("[data-action='maze-down']").count() == 3)
        ctx.close()

        ctx = browser.new_context(viewport={"width": 1180, "height": 820}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR")
        page = ctx.new_page()
        watch(page, "wide")
        page.goto(base + "#/play/t1-103", wait_until="networkidle")
        page.wait_for_selector("#mazeGrid")
        add(page, ["loop"])
        add(page, ["fwd"])
        page.click("[data-action='maze-out']")
        page.wait_for_timeout(80)
        wg = page.evaluate("""() => ({ twoCol: (() => { const a = document.querySelector('.maze-col').getBoundingClientRect(); const b = document.querySelector('.prog-col').getBoundingClientRect(); return b.left > a.right - 2; })(), overflow: document.documentElement.scrollWidth <= window.innerWidth + 1, scrollH: document.documentElement.scrollHeight, vh: window.innerHeight })""")
        ok("가로 태블릿 1180×820: 2단 배치·가로 넘침 없음", wg["twoCol"] and wg["overflow"], wg)
        ctx.close()

        browser.close()

    httpd.shutdown()

    # 스크린샷을 downloads/ai-coding-play 에도 복사
    import shutil
    for k, sp in shot_paths.items():
        if os.path.exists(sp):
            shutil.copyfile(sp, os.path.join(FALLBACK_SHOTS, os.path.basename(sp)))

    failed = [c for c in checks if not c[1]]
    print("\n=== 결과: %d/%d 통과, 콘솔 오류 %d건 ===" % (len(checks) - len(failed), len(checks), len(errors)))
    for name, _, extra in failed:
        print("FAILED:", name, "—", extra)
    for e in errors:
        print("ERROR:", e)
    print("스크린샷:", json_shot_list(shot_paths))
    if failed or errors:
        raise SystemExit(1)


def json_shot_list(shot_paths):
    return " · ".join(f"{k}={v}" for k, v in shot_paths.items())


if __name__ == "__main__":
    main()
