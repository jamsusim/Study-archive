"""오늘의 학습 홈(home/) UI 검사 — 실제 Chromium(폰 390×844 · PC 1280×720 · 다크 모드)에서 눌러 본다.

    LD_LIBRARY_PATH=<chromium libs> python3 home/tests/run_ui_test.py [--shots <shots dir>]

검사 항목
- 탭 3개 전환(🎒 오늘의 홈 / 👩 엄마용 / 📚 전체 앱), 기본 탭은 오늘의 홈
- 미션 7개 체크 → 용돈 저금통 100원씩·올클리어 보너스 300원 = 1,000원 계산
- 2번 탭 엄마 정산(취소·확인) → 받을 저금통 0원, 누적 정산 저장
- 기분 이모지 · 한 줄 다짐 · 새로고침 뒤에도 유지
- 전체 앱: 아이용 체크(홈 바로가기 7↔6개 반영) · ▲/▼ 순서 변경 저장 · 새로고침 유지
- 링크: 10개 앱 주소가 정해진 주소와 같은지, target=_blank · pickle:// 링크 0개
- 가로 넘침 0, 콘솔·페이지 오류 0, 글자 대비 4.5:1(큰 글씨 3:1) 이상
- manifest.json · sw.js 응답 200, 서비스 워커 등록·제어
"""
import json
import os
import sys
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.abspath(os.path.join(HERE, ".."))
REPO = os.path.abspath(os.path.join(HOME, ".."))
PORT = 8799
BASE = "http://127.0.0.1:%d/home/" % PORT

EXPECTED_APPS = [
    ("reading-portfolio", "https://jamsusim.github.io/reading-portfolio/", True),
    ("english-listen", "https://jamsusim.github.io/Study-archive/english-listen/", True),
    ("math", "https://jamsusim.github.io/math/", True),
    ("textbook", "https://jamsusim.github.io/textbook/", True),
    ("hanja", "https://jamsusim.github.io/Study-archive/hanja/", True),
    ("basic-studio", "https://jamsusim.github.io/Study-archive/basic-studio/", True),
    ("ai-play", "https://jamsusim.github.io/Study-archive/ai-play/", True),
    ("study-archive", "https://jamsusim.github.io/Study-archive/", False),
    ("doyeon-study", "https://jamsusim.github.io/Study-archive/doyeon-study/", False),
    ("drive", "https://drive.google.com/drive/folders/1S9CHtJs3t0IA8ws3t167c6FOuOJYUauF", False),
]
EXPECTED_MOM = [
    ("Study Hub (자격증·중국어)", "https://jamsusim.github.io/Study-archive/doyeon-study/"),
    ("학습 자료실", "https://jamsusim.github.io/Study-archive/"),
    ("잠수네 백업 드라이브", "https://drive.google.com/drive/folders/1S9CHtJs3t0IA8ws3t167c6FOuOJYUauF"),
    ("깃허브 전체 목록", "https://github.com/jamsusim?tab=repositories"),
]

CONTRAST_JS = r"""
() => {
  function parse(c) {
    const m = (c || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(x => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  }
  function lum(c) {
    const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  }
  function ratio(a, b) {
    const la = lum(a), lb = lum(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
  }
  function blend(fg, bg) {
    const a = fg.a;
    return { r: fg.r * a + bg.r * (1 - a), g: fg.g * a + bg.g * (1 - a), b: fg.b * a + bg.b * (1 - a), a: 1 };
  }
  function effectiveBg(el) {
    const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const layers = [];
    let node = el;
    while (node && node.nodeType === 1) {
      const s = getComputedStyle(node);
      const c = parse(s.backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 0.999) break;
      }
      node = node.parentElement;
    }
    // 바닥: 하늘 배경(그라데이션 가운데 값)
    let base = dark ? { r: 21, g: 42, b: 82, a: 1 } : { r: 196, g: 232, b: 255, a: 1 };
    let out = base;
    for (let i = layers.length - 1; i >= 0; i--) out = blend(layers[i], out);
    return out;
  }
  const out = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim();
    if (!t) continue;
    // 이모지·기호만 있는 글자는 뺀다
    const letters = t.replace(/[\s\p{P}\p{S}\uFE0F\u20E3]/gu, '');
    if (!letters) continue;
    const el = n.parentElement;
    if (!el || seen.has(el)) continue;
    seen.add(el);
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (el.closest('[hidden]') || el.closest('noscript')) continue;
    if (el.disabled) continue;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none') continue;
    let op = 1, p = el;
    while (p && p.nodeType === 1) { op *= parseFloat(getComputedStyle(p).opacity); p = p.parentElement; }
    if (op < 0.99) continue; // 흐리게 보이는 비활성 표시는 뺀다
    const col = parse(s.color);
    if (!col) continue;
    const bg = effectiveBg(el);
    const fg = col.a < 1 ? blend(col, bg) : col;
    const cr = ratio(fg, bg);
    const size = parseFloat(s.fontSize);
    const weight = parseInt(s.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const need = large ? 3.0 : 4.5;
    if (cr + 0.005 < need) {
      out.push({ text: t.slice(0, 30), cls: el.className || el.tagName, cr: Math.round(cr * 100) / 100, need, color: s.color, bg });
    }
  }
  // placeholder
  document.querySelectorAll('input[placeholder]').forEach(inp => {
    if (!inp.offsetParent) return;
    const s = getComputedStyle(inp, '::placeholder');
    const col = parse(s.color);
    if (!col) return;
    const bg = effectiveBg(inp);
    const cr = ratio(col.a < 1 ? blend(col, bg) : col, bg);
    if (cr + 0.005 < 4.5) out.push({ text: 'placeholder:' + inp.placeholder, cls: 'placeholder', cr: Math.round(cr * 100) / 100, need: 4.5, color: s.color, bg });
  });
  return out;
}
"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def make_server():
    httpd = ThreadingHTTPServer(("127.0.0.1", PORT), partial(Quiet, directory=REPO))
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


class Checker:
    def __init__(self):
        self.fails = []
        self.passes = 0

    def ok(self, cond, msg):
        if cond:
            self.passes += 1
        else:
            self.fails.append(msg)
            print("  FAIL:", msg)
        return cond

    def eq(self, got, want, msg):
        return self.ok(got == want, "%s (got %r, want %r)" % (msg, got, want))


def overflow(page):
    return page.evaluate("() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: document.body.scrollWidth })")


def check_overflow(c, page, label):
    o = overflow(page)
    c.ok(o["sw"] <= o["iw"] and o["bw"] <= o["iw"], "%s: 가로 넘침 (%s)" % (label, o))


def contrast(c, page, label):
    bad = page.evaluate(CONTRAST_JS)
    c.ok(len(bad) == 0, "%s: 대비 4.5:1 미만 %d건 %s" % (label, len(bad), json.dumps(bad[:6], ensure_ascii=False)))


def attach_errors(page, bag):
    page.on("console", lambda m: bag.append("console.%s: %s" % (m.type, m.text)) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: bag.append("pageerror: %s" % e))


def wait_ready(page):
    page.wait_for_load_state("load")
    page.wait_for_function("() => document.querySelectorAll('#kidGrid .app').length > 0")


def home_state(page):
    return page.evaluate("""() => ({
      done: document.querySelector('#doneCount').textContent,
      count: document.querySelector('#missionCount').textContent,
      today: document.querySelector('#piggyToday').textContent,
      bank: document.querySelector('#piggyBank').textContent,
      settle: document.querySelector('#piggySettleBtn').textContent,
      settleDisabled: document.querySelector('#piggySettleBtn').disabled,
      settleHidden: document.querySelector('#piggySettleBtn').hidden,
      confirmHidden: document.querySelector('#piggyConfirmBtn').hidden,
      confirmText: document.querySelector('#piggyConfirmBtn').textContent,
      cancelHidden: document.querySelector('#piggyCancelBtn').hidden,
      bonusHidden: document.querySelector('#piggyBonus').hidden,
      stampHidden: document.querySelector('#stamp').hidden,
      heroComplete: document.querySelector('#hero').dataset.complete,
      pressed: Array.from(document.querySelectorAll('.mission[aria-checked="true"]')).map(b => b.dataset.id),
      stars: document.querySelectorAll('.star.on').length,
      kidTiles: Array.from(document.querySelectorAll('#kidGrid .app')).map(a => ({ id: a.className.replace('app app-', ''), href: a.getAttribute('href'), target: a.getAttribute('target') })),
      anyBlank: document.querySelectorAll('[target="_blank"]').length,
      pickle: document.querySelectorAll('a[href^="pickle:"]').length,
      activeTab: document.querySelector('.tab[aria-selected="true"]').dataset.tab,
      visiblePanels: Array.from(document.querySelectorAll('.panel')).filter(p => !p.hidden).map(p => p.dataset.panel),
    })""")


def run_mobile(c, browser, shots_dir):
    print("[1] 폰 390×844 · 라이트 — 기능 전체")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="light")
    page = ctx.new_page()
    errs = []
    attach_errors(page, errs)
    page.goto(BASE, wait_until="load")
    wait_ready(page)

    c.eq(page.title(), "오늘의 학습 홈", "제목")
    c.eq(page.locator('meta[name="robots"]').get_attribute("content"), "noindex, nofollow", "robots 메타")
    c.ok(page.locator('link[rel="manifest"]').count() == 1, "manifest 링크")
    c.ok(page.locator('link[rel="apple-touch-icon"]').count() == 1, "apple-touch-icon 링크")
    c.ok(page.locator('meta[name="apple-mobile-web-app-capable"]').count() == 1, "apple-mobile-web-app-capable")

    tabs = page.eval_on_selector_all(".tab", "els => els.map(e => e.textContent.trim())")
    c.eq(len(tabs), 3, "탭 3개")
    c.eq(tabs, ["🎒 오늘의 홈", "👩 엄마용", "📚 전체 앱"], "탭 이름")
    c.eq(page.locator(".tab[aria-selected='true']").get_attribute("data-tab"), "home", "기본 탭")

    st = home_state(page)
    c.eq(st["done"], "0", "처음 완료 수")
    c.eq(st["today"], "0원", "처음 오늘 모은 돈")
    c.eq(st["bank"], "0원", "처음 받을 저금통")
    c.ok(st["settleDisabled"], "처음 정산 버튼 비활성")
    c.eq(st["pickle"], 0, "pickle:// 링크 0개")
    c.eq(st["anyBlank"], 0, "target=_blank 0개")
    c.eq(len(st["kidTiles"]), 7, "홈 바로가기 7개")
    kid_ids = [t["id"] for t in st["kidTiles"]]
    c.eq(kid_ids, ["reading-portfolio", "english-listen", "math", "textbook", "hanja", "basic-studio", "ai-play"], "홈 바로가기 기본 순서")
    href_map = {a[0]: a[1] for a in EXPECTED_APPS}
    c.ok(all(t["href"] == href_map[t["id"]] for t in st["kidTiles"]), "홈 바로가기 href")
    c.ok(all(t["target"] is None for t in st["kidTiles"]), "홈 바로가기 target 없음(같은 창)")
    check_overflow(c, page, "폰 홈 처음")
    contrast(c, page, "폰 홈(라이트)")

    # ---- 미션 7개 체크 → 저금통 계산 ----
    missions = page.locator(".mission")
    c.eq(missions.count(), 7, "미션 7개")
    mtexts = page.eval_on_selector_all(".mission .m-text", "els => els.map(e => e.textContent.replace(/\\s+/g, ' ').trim())")
    c.ok(any("한글책 읽기 1시간" in t for t in mtexts), "한글책 읽기 미션 포함")
    for i in range(1, 8):
        missions.nth(i - 1).click()
        page.wait_for_timeout(60)
        st = home_state(page)
        want_today = "%s원" % format(i * 100 + (300 if i == 7 else 0), ",")
        c.eq(st["done"], str(i), "미션 %d개 완료 수" % i)
        c.eq(st["count"], "%d / 7" % i, "미션 %d개 카운트" % i)
        c.eq(st["today"], want_today, "미션 %d개 오늘 모은 돈" % i)
        c.eq(st["bank"], want_today, "미션 %d개 받을 저금통" % i)
        c.eq(st["stars"], i, "별 %d개" % i)
        if i < 7:
            c.ok(st["bonusHidden"] and st["stampHidden"], "미션 %d개: 보너스·도장 숨김" % i)
        else:
            c.ok(not st["bonusHidden"], "7개: 보너스 보임")
            c.ok(not st["stampHidden"], "7개: 도장 보임")
            c.eq(st["heroComplete"], "true", "7개: hero data-complete")
    c.ok(not st["settleDisabled"], "7개: 정산 버튼 활성")
    c.eq(st["settle"], "엄마 정산 (1,000원)", "7개: 정산 버튼 글자")
    page.wait_for_timeout(450)
    contrast(c, page, "폰 홈(완료 상태)")
    check_overflow(c, page, "폰 홈 완료")

    # ---- 2번 탭 엄마 정산: 취소 → 다시 → 확인 ----
    page.locator("#piggySettleBtn").click()
    st = home_state(page)
    c.ok(st["settleHidden"] and not st["confirmHidden"] and not st["cancelHidden"], "정산 1탭: 확인/취소 보임")
    c.eq(st["confirmText"], "1,000원 줬어요 (확인)", "정산 확인 문구")
    page.locator("#piggyCancelBtn").click()
    st = home_state(page)
    c.ok(not st["settleHidden"] and st["confirmHidden"] and st["cancelHidden"], "정산 취소: 원래대로")
    c.eq(st["bank"], "1,000원", "정산 취소: 받을 저금통 그대로")
    page.locator("#piggySettleBtn").click()
    page.locator("#piggyConfirmBtn").click()
    st = home_state(page)
    c.eq(st["bank"], "0원", "정산 확인: 받을 저금통 0원")
    c.ok(st["settleDisabled"], "정산 확인: 버튼 비활성")
    c.eq(st["today"], "1,000원", "정산 확인: 오늘 모은 돈은 그대로")
    paid = page.evaluate("() => localStorage.getItem('studyHome.v1.paidOut')")
    c.eq(paid, "1000", "paidOut 저장")

    # 미션 하나 해제 → 오늘 600원, 받을 저금통 0원(이미 정산), 다시 체크 → 1,000원
    missions.nth(0).click()
    st = home_state(page)
    c.eq(st["today"], "600원", "미션 해제: 오늘 600원")
    c.eq(st["bank"], "0원", "미션 해제: 받을 저금통 0원 유지")
    c.ok(st["settleDisabled"], "미션 해제: 정산 버튼 비활성")
    missions.nth(0).click()
    st = home_state(page)
    c.eq(st["today"], "1,000원", "미션 다시 체크: 오늘 1,000원")
    c.eq(st["done"], "7", "미션 다시 체크: 7개")

    # ---- 기분 · 한 줄 다짐 ----
    page.locator('.mood-btn[data-mood="good"]').click()
    c.eq(page.locator('.mood-btn[data-mood="good"]').get_attribute("aria-pressed"), "true", "기분 눌림")
    c.eq(page.locator("#moodNow").text_content(), "오늘 기분: 좋아요 😊", "기분 문구")
    page.locator("#motto").fill("수학 2장 꼭 풀기!")
    motto_store = page.evaluate("() => Object.keys(localStorage).filter(k => k.indexOf('studyHome.v1.motto.') === 0).map(k => localStorage.getItem(k))")
    c.eq(motto_store, ["수학 2장 꼭 풀기!"], "다짐 저장")

    # ---- 새로고침: 유지 ----
    page.reload(wait_until="load")
    wait_ready(page)
    st = home_state(page)
    c.eq(st["done"], "7", "새로고침: 완료 수 유지")
    c.eq(st["today"], "1,000원", "새로고침: 오늘 모은 돈 유지")
    c.eq(st["bank"], "0원", "새로고침: 받을 저금통 유지")
    c.eq(page.locator('.mood-btn[data-mood="good"]').get_attribute("aria-pressed"), "true", "새로고침: 기분 유지")
    c.eq(page.locator("#motto").input_value(), "수학 2장 꼭 풀기!", "새로고침: 다짐 유지")

    # ---- 링크 전체 검사(전체 앱 탭) ----
    page.locator('.tab[data-tab="all"]').click()
    page.wait_for_timeout(320)
    st = home_state(page)
    c.eq(st["activeTab"], "all", "전체 앱 탭 선택")
    c.eq(st["visiblePanels"], ["all"], "전체 앱 패널만 보임")
    cards = page.eval_on_selector_all("#appGrid .appcard", """els => els.map(el => ({
      id: el.dataset.appId, kid: el.querySelector('input[type=checkbox]').checked,
      href: el.querySelector('.ac-open').getAttribute('href'), target: el.querySelector('.ac-open').getAttribute('target'),
      defaultKid: el.dataset.defaultKid, emoji: el.dataset.emoji, short: el.dataset.short, tag: el.dataset.tag
    }))""")
    c.eq([x["id"] for x in cards], [a[0] for a in EXPECTED_APPS], "전체 앱 10개 순서")
    c.eq([x["href"] for x in cards], [a[1] for a in EXPECTED_APPS], "전체 앱 href")
    c.eq([x["kid"] for x in cards], [a[2] for a in EXPECTED_APPS], "아이용 기본 체크")
    c.eq([x["defaultKid"] for x in cards], ["1" if a[2] else "0" for a in EXPECTED_APPS], "data-default-kid")
    c.ok(all(x["target"] is None for x in cards), "전체 앱 target 없음")
    c.eq(page.locator('.applist [target="_blank"], #panelAll [target="_blank"]').count(), 0, "전체 앱 target=_blank 0")
    c.ok(all(x["emoji"] and x["short"] and x["tag"] for x in cards), "타일 데이터 속성")
    c.eq(page.locator("#allSummary").text_content(), "아이용 7개 · 전체 10개", "전체 앱 요약")
    c.ok(page.locator('#appGrid .appcard[data-app-id="reading-portfolio"] [data-move="up"]').is_disabled(), "첫 카드 ▲ 비활성")
    c.ok(page.locator('#appGrid .appcard[data-app-id="drive"] [data-move="down"]').is_disabled(), "끝 카드 ▼ 비활성")
    check_overflow(c, page, "폰 전체 앱")
    contrast(c, page, "폰 전체 앱(라이트)")

    # ---- 아이용 체크 해제/재체크 ----
    math_cb = page.locator('#appGrid input[data-check="math"]')
    math_cb.uncheck()
    st = home_state(page)
    c.eq(st["kidTiles"], [t for t in st["kidTiles"] if t["id"] != "math"], "수학 해제: 홈 타일에서 빠짐")
    c.eq(len(st["kidTiles"]), 6, "수학 해제: 홈 타일 6개")
    c.eq(page.locator("#kidCount").text_content(), "6개", "수학 해제: 개수 표시")
    c.eq(page.locator("#allSummary").text_content(), "아이용 6개 · 전체 10개", "수학 해제: 요약")
    page.locator('#appGrid input[data-check="drive"]').check()
    st = home_state(page)
    c.eq([t["id"] for t in st["kidTiles"]], ["reading-portfolio", "english-listen", "textbook", "hanja", "basic-studio", "ai-play", "drive"], "드라이브 체크: 홈 타일에 추가(끝)")
    c.eq(st["kidTiles"][-1]["href"], EXPECTED_APPS[-1][1], "드라이브 타일 href")
    c.eq(page.locator('#appGrid .appcard[data-app-id="drive"] .kid-check').get_attribute("class"), "kid-check on", "드라이브 체크 표시")

    # ---- ▲/▼ 순서 변경 ----
    page.locator('#appGrid .appcard[data-app-id="reading-portfolio"] [data-move="down"]').click()
    order = page.eval_on_selector_all("#appGrid .appcard", "els => els.map(e => e.dataset.appId)")
    c.eq(order[:3], ["english-listen", "reading-portfolio", "math"], "▼: 독서 카드 한 칸 아래로")
    st = home_state(page)
    c.eq([t["id"] for t in st["kidTiles"]][:2], ["english-listen", "reading-portfolio"], "▼: 홈 타일 순서에도 반영")
    page.locator('#appGrid .appcard[data-app-id="drive"] [data-move="up"]').click()
    order = page.eval_on_selector_all("#appGrid .appcard", "els => els.map(e => e.dataset.appId)")
    c.eq(order[-2:], ["drive", "doyeon-study"], "▲: 드라이브 카드 한 칸 위로")
    stored = json.loads(page.evaluate("() => localStorage.getItem('studyHome.v1.order')"))
    c.eq(stored, order, "순서 localStorage 저장")

    # ---- 새로고침: 전체 앱 상태 유지 ----
    page.reload(wait_until="load")
    wait_ready(page)
    order2 = page.eval_on_selector_all("#appGrid .appcard", "els => els.map(e => e.dataset.appId)")
    c.eq(order2, order, "새로고침: 순서 유지")
    c.eq(page.locator('#appGrid input[data-check="math"]').is_checked(), False, "새로고침: 수학 해제 유지")
    c.eq(page.locator('#appGrid input[data-check="drive"]').is_checked(), True, "새로고침: 드라이브 체크 유지")
    st = home_state(page)
    c.eq([t["id"] for t in st["kidTiles"]], ["english-listen", "reading-portfolio", "textbook", "hanja", "basic-studio", "ai-play", "drive"], "새로고침: 홈 타일 7개 유지(순서 포함)")

    # ---- 엄마용 탭 ----
    page.locator('.tab[data-tab="mom"]').click()
    page.wait_for_timeout(320)
    st = home_state(page)
    c.eq(st["activeTab"], "mom", "엄마용 탭 선택")
    c.eq(st["visiblePanels"], ["mom"], "엄마용 패널만 보임")
    mom = page.eval_on_selector_all("#panelMom .momcard", "els => els.map(e => [e.querySelector('strong').textContent, e.getAttribute('href'), e.getAttribute('target')])")
    c.eq([(m[0], m[1]) for m in mom], EXPECTED_MOM, "엄마용 카드 4개 이름·href")
    c.ok(all(m[2] is None for m in mom), "엄마용 카드 target 없음")
    check_overflow(c, page, "폰 엄마용")
    contrast(c, page, "폰 엄마용(라이트)")
    page.locator('.tip-btn[data-goto="all"]').click()
    st = home_state(page)
    c.eq(st["activeTab"], "all", "엄마용 → 전체 앱 버튼")
    c.eq(st["visiblePanels"], ["all"], "엄마용 → 전체 앱 패널")

    # ---- 탭 키보드 이동 ----
    page.locator('.tab[data-tab="all"]').focus()
    page.keyboard.press("ArrowLeft")
    c.eq(page.locator(".tab[aria-selected='true']").get_attribute("data-tab"), "mom", "키보드 ← 탭 이동")
    page.keyboard.press("ArrowRight")
    c.eq(page.locator(".tab[aria-selected='true']").get_attribute("data-tab"), "all", "키보드 → 탭 이동")
    page.locator('.tab[data-tab="home"]').click()

    # ---- 서비스 워커 ----
    page.evaluate("() => navigator.serviceWorker.ready.then(() => true)")
    page.wait_for_function("() => !!navigator.serviceWorker.controller", timeout=8000)
    c.ok(page.evaluate("() => !!navigator.serviceWorker.controller"), "서비스 워커가 페이지를 제어")
    keys = page.evaluate("async () => { const ks = await caches.keys(); return ks; }")
    c.ok(any(k == "study-home-v1" for k in keys), "캐시 study-home-v1 생성: %s" % keys)
    cached = page.evaluate("async () => { const c = await caches.open('study-home-v1'); return (await c.keys()).map(r => new URL(r.url).pathname); }")
    c.ok(any(p.endswith("/home/index.html") for p in cached), "index.html 캐시됨: %s" % cached)

    # ---- 응답 코드 ----
    for path in ("", "index.html", "manifest.json", "sw.js", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"):
        r = page.request.get(BASE + path)
        c.eq(r.status, 200, "HTTP 200 " + (path or "./"))
    mf = page.request.get(BASE + "manifest.json").json()
    c.eq(mf["name"], "오늘의 학습 홈", "manifest name")
    c.eq(mf["short_name"], "학습 홈", "manifest short_name")
    c.eq(mf["start_url"], "./", "manifest start_url")
    c.eq(mf["display"], "standalone", "manifest display")
    sizes = sorted(i["sizes"] for i in mf["icons"] if i["type"] == "image/png")
    c.ok("192x192" in sizes and "512x512" in sizes, "manifest PNG 192·512")
    sw = page.request.get(BASE + "sw.js").text()
    c.ok("study-home-v1" in sw, "sw.js 캐시 이름")

    c.ok(len(errs) == 0, "콘솔/페이지 오류 %d: %s" % (len(errs), errs[:5]))

    ctx.close()


def run_desktop(c, browser, shots_dir):
    print("[2] PC 1280×720 — 라이트 · 다크")
    for scheme in ("light", "dark"):
        ctx = browser.new_context(viewport={"width": 1280, "height": 720}, color_scheme=scheme)
        page = ctx.new_page()
        errs = []
        attach_errors(page, errs)
        page.goto(BASE, wait_until="load")
        wait_ready(page)
        check_overflow(c, page, "PC(%s) 홈" % scheme)
        contrast(c, page, "PC(%s) 홈" % scheme)
        for tab in ("mom", "all"):
            page.locator('.tab[data-tab="%s"]' % tab).click()
            page.wait_for_timeout(320)
            check_overflow(c, page, "PC(%s) %s" % (scheme, tab))
            contrast(c, page, "PC(%s) %s" % (scheme, tab))
        page.locator('.tab[data-tab="home"]').click()
        page.wait_for_timeout(320)
        c.ok(len(errs) == 0, "PC(%s) 오류 %d: %s" % (scheme, len(errs), errs[:5]))
        ctx.close()


def run_mobile_dark(c, browser, shots_dir):
    print("[3] 폰 390×844 · 다크 — 대비·넘침·기능 스팟")
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    page = ctx.new_page()
    errs = []
    attach_errors(page, errs)
    page.goto(BASE, wait_until="load")
    wait_ready(page)
    check_overflow(c, page, "폰 다크 홈")
    contrast(c, page, "폰 다크 홈")
    # 미션 7개 완료 상태 대비(도장·보너스·확인 버튼 포함)
    for i in range(7):
        page.locator(".mission").nth(i).click()
        page.wait_for_timeout(40)
    page.wait_for_timeout(400)
    contrast(c, page, "폰 다크 홈(완료)")
    page.locator("#piggySettleBtn").click()
    contrast(c, page, "폰 다크(정산 확인 상태)")
    check_overflow(c, page, "폰 다크 홈(완료)")
    page.locator('.tab[data-tab="mom"]').click()
    page.wait_for_timeout(320)
    contrast(c, page, "폰 다크 엄마용")
    check_overflow(c, page, "폰 다크 엄마용")
    page.locator('.tab[data-tab="all"]').click()
    page.wait_for_timeout(320)
    contrast(c, page, "폰 다크 전체 앱")
    check_overflow(c, page, "폰 다크 전체 앱")
    c.ok(len(errs) == 0, "폰 다크 오류 %d: %s" % (len(errs), errs[:5]))
    ctx.close()



def take_shots(c, browser, shots_dir):
    """대표 스크린샷 — 저장값이 없는 새 브라우저 창에서 기본 상태 그대로 찍는다."""
    print("[4] 대표 스크린샷")
    os.makedirs(shots_dir, exist_ok=True)

    # 폰 라이트: 미션 3개 완료 + 기분 + 다짐이 들어간 '쓰는 중' 모습
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="light")
    page = ctx.new_page()
    page.goto(BASE, wait_until="load")
    wait_ready(page)
    for i in range(3):
        page.locator(".mission").nth(i).click()
        page.wait_for_timeout(60)
    page.locator('.mood-btn[data-mood="good"]').click()
    page.locator("#motto").fill("수학 2장 꼭 풀기!")
    page.wait_for_timeout(400)
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(shots_dir, "mobile_home.png"), full_page=True)
    page.locator('.tab[data-tab="all"]').click()
    page.wait_for_timeout(320)
    page.screenshot(path=os.path.join(shots_dir, "mobile_all.png"), full_page=True)
    page.locator('.tab[data-tab="mom"]').click()
    page.wait_for_timeout(320)
    page.screenshot(path=os.path.join(shots_dir, "mobile_mom.png"), full_page=True)
    ctx.close()

    # 폰 다크: 미션 7개 완료(도장) 상태
    ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True, color_scheme="dark")
    page = ctx.new_page()
    page.goto(BASE, wait_until="load")
    wait_ready(page)
    for i in range(7):
        page.locator(".mission").nth(i).click()
        page.wait_for_timeout(50)
    page.wait_for_timeout(700)
    page.evaluate("() => window.scrollTo(0, 0)")
    page.wait_for_timeout(150)
    page.screenshot(path=os.path.join(shots_dir, "mobile_home_dark_complete.png"), full_page=True)
    page.locator('.tab[data-tab="all"]').click()
    page.wait_for_timeout(320)
    page.evaluate("() => window.scrollTo(0, 0)")
    page.screenshot(path=os.path.join(shots_dir, "mobile_all_dark.png"), full_page=True)
    ctx.close()

    # PC 라이트·다크
    for scheme in ("light", "dark"):
        ctx = browser.new_context(viewport={"width": 1280, "height": 720}, color_scheme=scheme)
        page = ctx.new_page()
        page.goto(BASE, wait_until="load")
        wait_ready(page)
        page.wait_for_timeout(250)
        page.screenshot(path=os.path.join(shots_dir, "desktop_home_%s.png" % scheme), full_page=True)
        ctx.close()

    for name in sorted(os.listdir(shots_dir)):
        if name.endswith(".png"):
            c.ok(os.path.getsize(os.path.join(shots_dir, name)) > 5000, "스크린샷 " + name)


def main():
    shots_dir = None
    if "--shots" in sys.argv:
        shots_dir = sys.argv[sys.argv.index("--shots") + 1]
    httpd = make_server()
    c = Checker()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            run_mobile(c, browser, shots_dir)
            run_desktop(c, browser, shots_dir)
            run_mobile_dark(c, browser, shots_dir)
            if shots_dir:
                take_shots(c, browser, shots_dir)
            browser.close()
    finally:
        httpd.shutdown()
    print("\nPASS %d · FAIL %d" % (c.passes, len(c.fails)))
    if c.fails:
        for f in c.fails:
            print(" -", f)
        sys.exit(1)


if __name__ == "__main__":
    main()
