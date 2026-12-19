"""기초 표현 스튜디오 앱 아이콘 생성 — python3 make-icons.py"""
import math
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ICONS = os.path.join(HERE, "icons")
os.makedirs(ICONS, exist_ok=True)

S = 2048  # 작업용 큰 캔버스


def lerp(a, b, t):
    return int(round(a + (b - a) * t))


def draw_icon(maskable=False):
    img = Image.new("RGB", (S, S), "#D9704F")
    d = ImageDraw.Draw(img)
    # 배경 부드러운 세로 그라데이션
    for y in range(S):
        t = y / S
        c = (lerp(224, 190, t), lerp(118, 82, t), lerp(82, 58, t))
        d.line([(0, y), (S, y)], fill=c)

    # 장식 동그라미
    d.ellipse([-S * 0.18, -S * 0.22, S * 0.42, S * 0.38], fill=(255, 214, 186))
    d.ellipse([S * 0.72, S * 0.72, S * 1.2, S * 1.2], fill=(194, 92, 60))

    # 종이 시트
    pad = S * (0.24 if maskable else 0.17)
    sheet = [pad, pad * 1.08, S - pad, S - pad * 0.94]
    shadow = [sheet[0] + S * 0.022, sheet[1] + S * 0.03, sheet[2] + S * 0.022, sheet[3] + S * 0.03]
    d.rounded_rectangle(shadow, radius=S * 0.085, fill=(150, 70, 42))
    d.rounded_rectangle(sheet, radius=S * 0.085, fill="#FFF9EF")
    # 종이 안쪽 점선 격자 느낌
    inner = [sheet[0] + S * 0.045, sheet[1] + S * 0.045, sheet[2] - S * 0.045, sheet[3] - S * 0.045]
    d.rounded_rectangle(inner, radius=S * 0.05, outline="#F0E0CC", width=int(S * 0.012))

    w0, w1 = inner[0], inner[2]
    h0, h1 = inner[1], inner[3]
    W = w1 - w0
    H = h1 - h0
    lw = int(S * 0.036)

    def dot(x, y, r, col):
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)

    # ① 주황 물결 선 (그림)
    pts = []
    cx0, cx1 = w0 + W * 0.13, w1 - W * 0.16
    cy = h0 + H * 0.26
    for i in range(61):
        t = i / 60
        x = cx0 + (cx1 - cx0) * t
        y = cy + math.sin(t * math.pi * 3.2) * H * 0.085
        pts.append((x, y))
    d.line(pts, fill="#D9704F", width=lw, joint="curve")
    dot(cx0, cy, lw * 0.62, "#3E9A6B")
    dot(cx1, cy + math.sin(math.pi * 3.2) * H * 0.085, lw * 0.62, "#DD6749")

    # ② 청록 십자 격자 (글씨)
    cy2 = h0 + H * 0.55
    gx0, gx1 = w0 + W * 0.14, w1 - W * 0.14
    d.line([(gx0, cy2), (gx1, cy2)], fill="#2F8F7B", width=lw)
    for fx in (0.14, 0.38, 0.62, 0.86):
        x = w0 + W * fx
        d.line([(x, cy2 - H * 0.095), (x, cy2 + H * 0.095)], fill="#2F8F7B", width=int(lw * 0.85))

    # ③ 보라 글줄 (글쓰기)
    ys = [h0 + H * 0.76, h0 + H * 0.84, h0 + H * 0.92 - H * 0.005]
    xs = [(w0 + W * 0.14, w1 - W * 0.42), (w0 + W * 0.14, w1 - W * 0.2), (w0 + W * 0.14, w1 - W * 0.62)]
    for (a, b), y in zip(xs, ys):
        d.line([(a, y), (b, y)], fill="#6B5CA8", width=int(lw * 0.82))
        dot(a, y, lw * 0.41, "#6B5CA8")
        dot(b, y, lw * 0.41, "#6B5CA8")

    # ④ 노란 연필 (대각선)
    px0, py0 = w1 - W * 0.2, h0 + H * 0.02
    px1, py1 = w0 + W * 0.52, h0 + H * 0.46
    ang = math.atan2(py1 - py0, px1 - px0)
    nx, ny = -math.sin(ang) * S * 0.036, math.cos(ang) * S * 0.036
    body = [(px0 + nx, py0 + ny), (px0 - nx, py0 - ny), (px1 - nx * 0.6, py1 - ny * 0.6), (px1 + nx * 0.6, py1 + ny * 0.6)]
    d.polygon(body, fill="#F2B23E", outline="#B57A1C")
    tip = [(px1 + nx * 0.6, py1 + ny * 0.6), (px1 - nx * 0.6, py1 - ny * 0.6),
           (px1 + math.cos(ang) * S * 0.075, py1 + math.sin(ang) * S * 0.075)]
    d.polygon(tip, fill="#F7D3A0", outline="#B57A1C")
    d.line([(px0 - nx * 0.99, py0 - ny * 0.99 - S * 0.006), (px0 + nx * 0.99, py0 + ny * 0.99 + S * 0.006)], fill="#D95F8B", width=int(S * 0.032))
    return img


def save_all():
    base = draw_icon(False)
    mask = draw_icon(True)
    for name, size in (("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)):
        base.resize((size, size), Image.LANCZOS).save(os.path.join(ICONS, name), "PNG")
    mask.resize((512, 512), Image.LANCZOS).save(os.path.join(ICONS, "icon-maskable-512.png"), "PNG")
    print("icons saved →", ICONS)


if __name__ == "__main__":
    save_all()
