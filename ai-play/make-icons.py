"""AI·코딩 놀이터 앱 아이콘 만들기 (PIL) — 따뜻한 주황 바탕에 하얀 로봇 얼굴과 반짝 별"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)

BG = (217, 112, 79)        # --primary
BG_DARK = (184, 90, 60)    # --primary-dark
CREAM = (251, 246, 239)
WHITE = (255, 253, 250)
INK = (56, 48, 42)
GOLD = (217, 164, 65)
TEAL = (63, 143, 123)

S = 4  # supersample


def draw_icon(size, maskable=False):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = size * 0.22 if not maskable else size * 0.5
    d.rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=r * S, fill=BG)

    scale = 0.72 if maskable else 0.86
    cx, cy = size * S / 2, size * S / 2

    def pt(x, y):
        return (cx + (x - 0.5) * size * S * scale, cy + (y - 0.5) * size * S * scale)

    def box(x0, y0, x1, y1, radius, fill, outline=None, width=0):
        a = pt(x0, y0)
        b = pt(x1, y1)
        d.rounded_rectangle([a[0], a[1], b[0], b[1]], radius=radius * size * S * scale, fill=fill, outline=outline, width=width)

    def circ(x, y, rad, fill):
        c = pt(x, y)
        rr = rad * size * S * scale
        d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=fill)

    # antenna
    a0 = pt(0.5, 0.31)
    a1 = pt(0.5, 0.21)
    d.line([a0, a1], fill=WHITE, width=max(3, int(size * S * 0.028)))
    circ(0.5, 0.185, 0.055, GOLD)

    # ears
    box(0.145, 0.47, 0.225, 0.63, 0.035, WHITE)
    box(0.775, 0.47, 0.855, 0.63, 0.035, WHITE)

    # head
    box(0.19, 0.34, 0.81, 0.79, 0.11, WHITE)
    # face screen
    box(0.27, 0.43, 0.73, 0.70, 0.075, (251, 240, 230))

    # eyes + smile
    circ(0.385, 0.545, 0.043, INK)
    circ(0.615, 0.545, 0.043, INK)
    smile = [pt(0.40, 0.635), pt(0.5, 0.665), pt(0.60, 0.635)]
    d.line(smile, fill=INK, width=max(2, int(size * S * 0.018)), joint="curve")

    # little star badge bottom-right
    cc = pt(0.775, 0.775)
    rad = size * S * scale * 0.115
    d.ellipse([cc[0] - rad, cc[1] - rad, cc[0] + rad, cc[1] + rad], fill=TEAL)

    def star(cx0, cy0, r1, r2, fill):
        import math
        pts = []
        for i in range(10):
            ang = -math.pi / 2 + i * math.pi / 5
            rr = r1 if i % 2 == 0 else r2
            pts.append((cx0 + math.cos(ang) * rr, cy0 + math.sin(ang) * rr))
        d.polygon(pts, fill=fill)

    star(cc[0], cc[1] + size * S * 0.003, rad * 0.62, rad * 0.27, WHITE)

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
