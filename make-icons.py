"""학습 자료실 앱 아이콘 만들기 (PIL) — 따뜻한 주황 바탕에 흰 폴더와 초록 체크"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)

BG = (217, 112, 79)        # --primary
BG_DARK = (184, 90, 60)    # --primary-dark
CREAM = (251, 246, 239)
WHITE = (255, 253, 250)
LINE = (240, 220, 206)
GREEN = (94, 140, 116)
GOLD = (217, 164, 65)

S = 4  # supersample


def draw_icon(size, maskable=False):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = size * 0.22 if not maskable else size * 0.5
    d.rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=r * S, fill=BG)

    scale = 0.74 if maskable else 0.86
    cx, cy = size * S / 2, size * S / 2

    def pt(x, y):
        return (cx + (x - 0.5) * size * S * scale, cy + (y - 0.5) * size * S * scale)

    def box(x0, y0, x1, y1, radius, fill):
        a = pt(x0, y0)
        b = pt(x1, y1)
        d.rounded_rectangle([a[0], a[1], b[0], b[1]], radius=radius * size * S * scale, fill=fill)

    # folder tab + body
    box(0.13, 0.24, 0.47, 0.40, 0.045, (243, 231, 220))
    box(0.12, 0.30, 0.88, 0.79, 0.075, WHITE)

    # folder lip (slightly deeper shade) so the tab reads as separate
    d.rectangle([pt(0.12, 0.30)[0], pt(0.12, 0.30)[1], pt(0.88, 0.385)[0], pt(0.88, 0.385)[1]],
                fill=(252, 244, 236))

    # three page lines
    lw = max(2, int(size * S * 0.014))
    for t in (0.46, 0.545, 0.63):
        a = pt(0.24, t)
        b = pt(0.76 if t != 0.63 else 0.60, t)
        d.line([a, b], fill=LINE, width=lw)

    # small green check disc at bottom right
    cc = pt(0.755, 0.705)
    rad = size * S * scale * 0.105
    d.ellipse([cc[0] - rad, cc[1] - rad, cc[0] + rad, cc[1] + rad], fill=GREEN)
    ck = [pt(0.700, 0.706), pt(0.738, 0.745), pt(0.812, 0.663)]
    d.line(ck, fill=WHITE, width=max(3, int(size * S * 0.024)))

    # gold bookmark on the tab
    bm = [pt(0.335, 0.255), pt(0.335, 0.385), pt(0.395, 0.330), pt(0.455, 0.385), pt(0.455, 0.255)]
    d.polygon(bm, fill=GOLD)

    return img.resize((size, size), Image.LANCZOS)


for size, name in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")):
    draw_icon(size).save(os.path.join(OUT, name))

draw_icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))

# apple-touch icon should not be transparent
p = os.path.join(OUT, "apple-touch-icon.png")
im = Image.open(p).convert("RGBA")
bg = Image.new("RGBA", im.size, CREAM)
bg.alpha_composite(im)
bg.convert("RGB").save(p)

print("icons written:", sorted(os.listdir(OUT)))
