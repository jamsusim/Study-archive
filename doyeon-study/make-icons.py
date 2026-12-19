"""Study Hub 앱 아이콘 만들기 — 4과목 타일(한·건·안·中) 이미지.

    python3 projects/study-archive/doyeon-study/make-icons.py
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.join(HERE, "icons")
os.makedirs(ICONS, exist_ok=True)

NAVY = (31, 58, 86)
TILES = [
    ("한", (138, 75, 46), (255, 255, 255)),
    ("건", (44, 95, 134), (255, 255, 255)),
    ("안", (185, 100, 10), (255, 255, 255)),
    ("中", (173, 47, 39), (255, 255, 255)),
]
FONT_CANDIDATES = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf",
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/opentype/pickle-hwp/NotoSansCJKkr-Regular.otf",
    "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
    "/System/Library/Fonts/AppleSDGothicNeo.ttc",
]

SVG = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#1f3a56"/>
  <rect x="64" y="64" width="180" height="180" rx="40" fill="#8a4b2e"/>
  <rect x="268" y="64" width="180" height="180" rx="40" fill="#2c5f86"/>
  <rect x="64" y="268" width="180" height="180" rx="40" fill="#b9640a"/>
  <rect x="268" y="268" width="180" height="180" rx="40" fill="#ad2f27"/>
  <g fill="#ffffff" font-family="'Noto Sans CJK KR','Apple SD Gothic Neo',sans-serif" font-size="112" font-weight="800" text-anchor="middle">
    <text x="154" y="196">한</text><text x="358" y="196">건</text>
    <text x="154" y="400">안</text><text x="358" y="400">中</text>
  </g>
</svg>
"""


def find_font(size):
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def render(size):
    scale = 4
    big = size * scale
    img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(big * 0.22) if size in (180, 192) else int(big * 0.20)
    d.rounded_rectangle([0, 0, big - 1, big - 1], radius=r, fill=NAVY + (255,))
    pad = int(big * 0.125)
    gap = int(big * 0.047)
    cell = (big - pad * 2 - gap) // 2
    font = find_font(int(cell * 0.62))
    for i, (ch, color, fg) in enumerate(TILES):
        cx = pad + (cell + gap) * (i % 2)
        cy = pad + (cell + gap) * (i // 2)
        d.rounded_rectangle([cx, cy, cx + cell, cy + cell], radius=int(cell * 0.22), fill=color + (255,))
        box = d.textbbox((0, 0), ch, font=font, stroke_width=2)
        tw, th = box[2] - box[0], box[3] - box[1]
        d.text((cx + (cell - tw) / 2 - box[0], cy + (cell - th) / 2 - box[1]), ch, font=font, fill=fg + (255,), stroke_width=2, stroke_fill=fg + (255,))
    return img.resize((size, size), Image.LANCZOS)


def main():
    with open(os.path.join(ICONS, "icon.svg"), "w", encoding="utf-8") as f:
        f.write(SVG)
    for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)]:
        img = render(size)
        if name == "apple-touch-icon.png":
            bg = Image.new("RGB", (size, size), NAVY)
            bg.paste(img, (0, 0), img)
            bg.save(os.path.join(ICONS, name), optimize=True)
        else:
            img.save(os.path.join(ICONS, name), optimize=True)
    print("icons written to", ICONS)


if __name__ == "__main__":
    main()
