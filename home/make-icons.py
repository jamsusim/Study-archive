"""오늘의 학습 홈 앱 아이콘 만들기.

파란 하늘 위로 노란 별을 단 흰 로켓이 떠오르는 그림.
- icons/icon.svg                 : 둥근 모서리 SVG (파비콘·매니페스트 any)
- icons/icon-192.png / icon-512.png : 둥근 모서리 PNG (모서리 투명)
- icons/icon-maskable-512.png    : 꽉 찬 사각 배경 + 안쪽 여백 (안드로이드 마스크용)
- icons/apple-touch-icon.png     : 180×180 꽉 찬 사각 (iOS 홈 화면 아이콘)

SVG 원본을 Chromium(Playwright)으로 그대로 그려 PNG로 저장하므로 SVG와 PNG 모양이 똑같다.

    LD_LIBRARY_PATH=<chromium libs> python3 home/make-icons.py
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "icons")
os.makedirs(OUT, exist_ok=True)

# --- 로켓 그림 (512×512 좌표계, 가운데 정렬) ---
ROCKET = """
  <g transform="translate(256 256) scale({scale}) translate(-256 -262)">
    <path d="M226 382 C226 420 238 448 256 476 C274 448 286 420 286 382 Z" fill="#FF9F1C" stroke="#12304F" stroke-width="9" stroke-linejoin="round"/>
    <path d="M242 392 C242 416 250 438 256 454 C262 438 270 416 270 392 Z" fill="#FFD23F"/>
    <path d="M200 284 C164 298 140 330 132 384 C168 380 192 364 206 340 Z" fill="#E0522F" stroke="#12304F" stroke-width="9" stroke-linejoin="round"/>
    <path d="M312 284 C348 298 372 330 380 384 C344 380 320 364 306 340 Z" fill="#E0522F" stroke="#12304F" stroke-width="9" stroke-linejoin="round"/>
    <path id="rb" d="M256 54 C300 112 318 190 318 280 L318 328 C318 366 300 388 256 388 C212 388 194 366 194 328 L194 280 C194 190 212 112 256 54 Z" fill="#FFFFFF" stroke="#12304F" stroke-width="10" stroke-linejoin="round"/>
    <clipPath id="rclip"><use href="#rb"/></clipPath>
    <g clip-path="url(#rclip)">
      <rect x="190" y="322" width="132" height="30" fill="#E0522F"/>
      <rect x="190" y="352" width="132" height="14" fill="#FFD23F"/>
    </g>
    <circle cx="256" cy="216" r="48" fill="#8FD2FF" stroke="#12304F" stroke-width="10"/>
    <circle cx="242" cy="202" r="12" fill="#FFFFFF" opacity=".85"/>
  </g>
"""

STARS = """
  <g fill="#FFD23F" stroke="#12304F" stroke-width="6" stroke-linejoin="round">
    <path d="M108 96 l13 30 l33 4 l-25 22 l7 32 l-28 -17 l-28 17 l7 -32 l-25 -22 l33 -4 z"/>
  </g>
  <g fill="#FFFFFF">
    <path d="M404 138 l8 18 l20 3 l-15 13 l4 19 l-17 -10 l-17 10 l4 -19 l-15 -13 l20 -3 z"/>
    <path d="M404 372 l6 14 l15 2 l-11 10 l3 15 l-13 -8 l-13 8 l3 -15 l-11 -10 l15 -2 z"/>
    <path d="M96 356 l5 12 l13 1 l-10 9 l3 13 l-11 -7 l-11 7 l3 -13 l-10 -9 l13 -1 z"/>
  </g>
"""

DEFS = """
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#7CC8FF"/>
      <stop offset="1" stop-color="#D9F1FF"/>
    </linearGradient>
  </defs>
"""


def svg_doc(rounded, scale):
    bg = (
        f'<rect width="512" height="512" rx="112" fill="url(#sky)"/>'
        if rounded
        else '<rect width="512" height="512" fill="url(#sky)"/>'
    )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
        + DEFS
        + bg
        + STARS
        + ROCKET.format(scale=scale)
        + "</svg>"
    )


def render_png(svg, size, path, transparent):
    from playwright.sync_api import sync_playwright

    html = (
        "<!doctype html><html><head><style>"
        "html,body{margin:0;padding:0;background:transparent}"
        f"svg{{display:block;width:{size}px;height:{size}px}}"
        "</style></head><body>" + svg + "</body></html>"
    )
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": size, "height": size})
        page.set_content(html)
        page.screenshot(path=path, omit_background=transparent, clip={"x": 0, "y": 0, "width": size, "height": size})
        browser.close()


def main():
    icon_svg = svg_doc(rounded=True, scale=1.0)
    with open(os.path.join(OUT, "icon.svg"), "w", encoding="utf-8") as f:
        f.write(icon_svg + "\n")

    render_png(icon_svg, 192, os.path.join(OUT, "icon-192.png"), transparent=True)
    render_png(icon_svg, 512, os.path.join(OUT, "icon-512.png"), transparent=True)

    maskable = svg_doc(rounded=False, scale=0.74)
    render_png(maskable, 512, os.path.join(OUT, "icon-maskable-512.png"), transparent=False)

    apple = svg_doc(rounded=False, scale=0.84)
    render_png(apple, 180, os.path.join(OUT, "apple-touch-icon.png"), transparent=False)

    for name in ("icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"):
        p = os.path.join(OUT, name)
        print(name, os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
