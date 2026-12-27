"""영어 흘려듣기 TV 앱 아이콘 만들기 (PIL) — 차분한 초록 바탕에 크림색 TV와 재생 버튼, 작은 해"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)

BG = (47, 106, 82)
BG_DARK = (34, 83, 63)
CREAM = (251, 246, 239)
SCREEN = (255, 240, 207)
GOLD = (242, 180, 92)
INK = (34, 83, 63)
WHITE = (255, 253, 250)

S = 4  # supersample


def draw_icon(size, maskable=False):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = size * (0.5 if maskable else 0.22)
    d.rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=r * S, fill=BG)
    # 위쪽 밝은 띠 (아침 햇살 느낌)
    d.ellipse([size * S * 0.62, -size * S * 0.22, size * S * 1.24, size * S * 0.40], fill=BG_DARK)

    scale = 0.72 if maskable else 0.84
    cx = cy = size * S / 2

    def pt(x, y):
        return (cx + (x - 0.5) * size * S * scale, cy + (y - 0.5) * size * S * scale)

    def rbox(x0, y0, x1, y1, radius, fill, outline=None, width=0):
        a, b = pt(x0, y0), pt(x1, y1)
        d.rounded_rectangle([a[0], a[1], b[0], b[1]], radius=radius * size * S * scale, fill=fill, outline=outline, width=width)

    def poly(points, fill):
        d.polygon([pt(x, y) for x, y in points], fill=fill)

    def circ(x, y, rad, fill):
        c = pt(x, y)
        rr = rad * size * S * scale
        d.ellipse([c[0] - rr, c[1] - rr, c[0] + rr, c[1] + rr], fill=fill)

    # TV 몸통 + 화면
    rbox(0.13, 0.24, 0.87, 0.80, 0.10, CREAM)
    rbox(0.20, 0.31, 0.80, 0.70, 0.06, SCREEN)
    # 안테나
    d.line([pt(0.50, 0.24), pt(0.36, 0.10)], fill=CREAM, width=int(size * S * 0.045 * scale))
    d.line([pt(0.50, 0.24), pt(0.64, 0.10)], fill=CREAM, width=int(size * S * 0.045 * scale))
    circ(0.36, 0.10, 0.045, GOLD)
    circ(0.64, 0.10, 0.045, GOLD)
    # 재생 버튼
    poly([(0.43, 0.41), (0.43, 0.61), (0.63, 0.51)], INK)
    # 받침
    rbox(0.38, 0.82, 0.62, 0.88, 0.03, CREAM)
    return img.resize((size, size), Image.LANCZOS)


def main():
    for name, size, maskable in [
        ("icon-192.png", 192, False),
        ("icon-512.png", 512, False),
        ("icon-maskable-512.png", 512, True),
        ("apple-touch-icon.png", 180, False),
    ]:
        draw_icon(size, maskable).save(os.path.join(OUT, name))
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        '<rect width="64" height="64" rx="14" fill="#2F6A52"/>'
        '<ellipse cx="50" cy="4" rx="20" ry="15" fill="#22533F"/>'
        '<path d="M32 15 22 7M32 15 42 7" stroke="#FBF6EF" stroke-width="3" stroke-linecap="round"/>'
        '<circle cx="22" cy="7" r="2.6" fill="#F2B45C"/><circle cx="42" cy="7" r="2.6" fill="#F2B45C"/>'
        '<rect x="9" y="15" width="46" height="36" rx="7" fill="#FBF6EF"/>'
        '<rect x="14" y="20" width="36" height="25" rx="4" fill="#FFF0CF"/>'
        '<path d="M28 26v14l12-7z" fill="#22533F"/>'
        '<rect x="25" y="53" width="14" height="4" rx="2" fill="#FBF6EF"/>'
        '</svg>'
    )
    open(os.path.join(OUT, "favicon.svg"), "w", encoding="utf-8").write(svg)
    print("icons done:", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
