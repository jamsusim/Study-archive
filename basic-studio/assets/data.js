/* 기초 표현 스튜디오 — 연습 자료 모음
   · 그림 가이드(4단계 25개) · 글씨 교재(4단계 46개) · 글쓰기 틀과 글감(40개) · 문해력 지문(20편)
   모든 좌표는 0~1 정규화 좌표이며, 가이드 캔버스 크기에 맞춰 그려집니다. */
(function () {
  'use strict';

  /* ─────────────────────────────────────────────
     그림 가이드 그리기 도우미
  ───────────────────────────────────────────── */
  function makeGuideKit(ctx, w, h) {
    var u = w / 1000;
    function X(v) { return v * w; }
    function Y(v) { return v * h; }
    var LINE = '#B79C82';

    function applyStroke(o) {
      o = o || {};
      ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
      ctx.lineWidth = (o.width == null ? 3.6 : o.width) * u;
      ctx.strokeStyle = o.color || LINE;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (o.solid) ctx.setLineDash([]);
      else if (Array.isArray(o.dash)) ctx.setLineDash(o.dash.map(function (v) { return v * u; }));
      else ctx.setLineDash([15 * u, 11 * u]);
    }
    function trace(pts, closed) {
      ctx.beginPath();
      for (var i = 0; i < pts.length; i++) {
        if (i === 0) ctx.moveTo(X(pts[i][0]), Y(pts[i][1]));
        else ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
      }
      if (closed) ctx.closePath();
    }

    var k = {
      u: u, w: w, h: h, ctx: ctx,
      dot: function (x, y, color, r) {
        ctx.save();
        ctx.globalAlpha = 1; ctx.setLineDash([]);
        ctx.fillStyle = color || LINE;
        ctx.beginPath(); ctx.arc(X(x), Y(y), (r == null ? 8 : r) * u, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      },
      start: function (x, y) { k.dot(x, y, '#3E9A6B', 11); },
      end: function (x, y) { k.dot(x, y, '#DD6749', 11); },
      sun: function (x, y, r) {
        r = r || 0.035;
        ctx.save();
        ctx.globalAlpha = 1; ctx.setLineDash([]);
        ctx.fillStyle = '#E6B04A'; ctx.strokeStyle = '#E6B04A';
        ctx.lineWidth = 2.6 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(X(x), Y(y), r * w, 0, Math.PI * 2); ctx.fill();
        for (var i = 0; i < 8; i++) {
          var a = i * Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(X(x) + Math.cos(a) * r * 1.4 * w, Y(y) + Math.sin(a) * r * 1.4 * h);
          ctx.lineTo(X(x) + Math.cos(a) * r * 1.95 * w, Y(y) + Math.sin(a) * r * 1.95 * h);
          ctx.stroke();
        }
        ctx.restore();
      },
      text: function (text, x, y, size, color, align) {
        ctx.save();
        ctx.globalAlpha = 1; ctx.setLineDash([]);
        ctx.fillStyle = color || '#A98C72';
        ctx.font = '700 ' + ((size || 30) * u) + 'px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
        ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, X(x), Y(y));
        ctx.restore();
      },
      line: function (x1, y1, x2, y2, o) {
        ctx.save(); applyStroke(o);
        ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke();
        ctx.restore();
      },
      poly: function (pts, o) {
        o = o || {};
        ctx.save();
        trace(pts, !o.open);
        if (o.fill) { ctx.globalAlpha = o.fillAlpha == null ? 0.5 : o.fillAlpha; ctx.fillStyle = o.fill; ctx.fill(); }
        applyStroke(o);
        trace(pts, !o.open); ctx.stroke();
        ctx.restore();
      },
      rect: function (x, y, ww, hh, o) {
        k.poly([[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]], o);
      },
      circle: function (cx, cy, r, o) {
        o = o || {};
        ctx.save();
        ctx.beginPath(); ctx.arc(X(cx), Y(cy), r * w, 0, Math.PI * 2);
        if (o.fill) { ctx.globalAlpha = o.fillAlpha == null ? 0.5 : o.fillAlpha; ctx.fillStyle = o.fill; ctx.fill(); }
        applyStroke(o); ctx.beginPath(); ctx.arc(X(cx), Y(cy), r * w, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      },
      ellipse: function (cx, cy, rx, ry, o) {
        o = o || {};
        ctx.save();
        ctx.beginPath(); ctx.ellipse(X(cx), Y(cy), rx * w, ry * h, o.rot || 0, 0, Math.PI * 2);
        if (o.fill) { ctx.globalAlpha = o.fillAlpha == null ? 0.5 : o.fillAlpha; ctx.fillStyle = o.fill; ctx.fill(); }
        applyStroke(o); ctx.beginPath(); ctx.ellipse(X(cx), Y(cy), rx * w, ry * h, o.rot || 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      },
      arc: function (cx, cy, rx, ry, a0, a1, o) {
        ctx.save(); applyStroke(o);
        ctx.beginPath(); ctx.ellipse(X(cx), Y(cy), rx * w, ry * h, 0, a0, a1); ctx.stroke();
        ctx.restore();
      },
      quad: function (x1, y1, cx, cy, x2, y2, o) {
        ctx.save(); applyStroke(o);
        ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.quadraticCurveTo(X(cx), Y(cy), X(x2), Y(y2)); ctx.stroke();
        ctx.restore();
      },
      curve: function (pts, o) {
        o = o || {};
        var n = pts.length;
        var P = function (i) { return pts[((i % n) + n) % n]; };
        ctx.save();
        ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
        var lim = o.closed ? n : n - 1;
        for (var i = 0; i < lim; i++) {
          var p0 = o.closed ? P(i - 1) : pts[Math.max(0, i - 1)];
          var p1 = P(i), p2 = P(i + 1);
          var p3 = o.closed ? P(i + 2) : pts[Math.min(n - 1, i + 2)];
          ctx.bezierCurveTo(
            X(p1[0] + (p2[0] - p0[0]) / 6), Y(p1[1] + (p2[1] - p0[1]) / 6),
            X(p2[0] - (p3[0] - p1[0]) / 6), Y(p2[1] - (p3[1] - p1[1]) / 6),
            X(p2[0]), Y(p2[1])
          );
        }
        if (o.closed) ctx.closePath();
        if (o.fill) { ctx.globalAlpha = o.fillAlpha == null ? 0.5 : o.fillAlpha; ctx.fillStyle = o.fill; ctx.fill(); }
        applyStroke(o);
        ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
        for (var j = 0; j < lim; j++) {
          var q0 = o.closed ? P(j - 1) : pts[Math.max(0, j - 1)];
          var q1 = P(j), q2 = P(j + 1);
          var q3 = o.closed ? P(j + 2) : pts[Math.min(n - 1, j + 2)];
          ctx.bezierCurveTo(
            X(q1[0] + (q2[0] - q0[0]) / 6), Y(q1[1] + (q2[1] - q0[1]) / 6),
            X(q2[0] - (q3[0] - q1[0]) / 6), Y(q2[1] - (q3[1] - q1[1]) / 6),
            X(q2[0]), Y(q2[1])
          );
        }
        if (o.closed) ctx.closePath();
        ctx.stroke();
        ctx.restore();
      },
      hatch: function (pts, o) {
        o = o || {};
        ctx.save();
        ctx.globalAlpha = o.alpha == null ? 0.9 : o.alpha;
        ctx.strokeStyle = o.color || '#D5C0A9';
        ctx.lineWidth = (o.width || 2.2) * u;
        ctx.lineCap = 'round'; ctx.setLineDash([]);
        trace(pts, true); ctx.clip();
        var ang = o.angle == null ? -Math.PI / 4 : o.angle;
        var gap = (o.gap || 18) * u;
        var px = 0, py = 0;
        for (var i = 0; i < pts.length; i++) { px += X(pts[i][0]); py += Y(pts[i][1]); }
        px /= pts.length; py /= pts.length;
        var R = Math.max(w, h) * 1.2;
        var dx = Math.cos(ang), dy = Math.sin(ang);
        var nx = -dy, ny = dx;
        for (var t = -R; t <= R; t += gap) {
          var ox = px + nx * t, oy = py + ny * t;
          ctx.beginPath(); ctx.moveTo(ox - dx * R, oy - dy * R); ctx.lineTo(ox + dx * R, oy + dy * R); ctx.stroke();
        }
        ctx.restore();
      }
    };
    return k;
  }

  /* ─────────────────────────────────────────────
     🎨 그림 그리기 기초 — 4단계
  ───────────────────────────────────────────── */
  var DRAW_STAGES = [
    {
      num: '1단계', title: '선 긋기', sub: '직선 · 곡선 · 평행선',
      items: [
        {
          id: 'line-h', name: '가로 직선',
          tip: '눈으로 끝점을 먼저 보고, 천천히 한 번에 그어요. 초록 점에서 빨간 점까지!',
          guide: function (c, w, h, k) {
            [0.3, 0.5, 0.7].forEach(function (y) {
              k.line(0.12, y, 0.88, y, { width: 4.4 });
              k.start(0.12, y); k.end(0.88, y);
            });
            k.text('왼쪽 → 오른쪽', 0.5, 0.15, 30);
          }
        },
        {
          id: 'line-v', name: '세로 직선',
          tip: '위에서 아래로 곧게! 팔이 아니라 손목을 살짝 움직여요.',
          guide: function (c, w, h, k) {
            [0.3, 0.5, 0.7].forEach(function (x) {
              k.line(x, 0.13, x, 0.87, { width: 4.4 });
              k.start(x, 0.13); k.end(x, 0.87);
            });
            k.text('위 → 아래', 0.5, 0.06, 30);
          }
        },
        {
          id: 'line-diag', name: '비스듬한 직선',
          tip: '기울어진 선도 끝점을 먼저 찾고, 한 번에 쭉 그어요.',
          guide: function (c, w, h, k) {
            [[0.14, 0.24, 0.86, 0.76], [0.86, 0.24, 0.14, 0.76], [0.5, 0.1, 0.5, 0.9]].forEach(function (l) {
              k.line(l[0], l[1], l[2], l[3], { width: 4.4 });
              k.start(l[0], l[1]); k.end(l[2], l[3]);
            });
          }
        },
        {
          id: 'line-zig', name: '지그재그',
          tip: '위아래 선 사이를 같은 간격으로 오가요. 꺾이는 곳에서 멈추지 않아요.',
          guide: function (c, w, h, k) {
            k.line(0.08, 0.3, 0.92, 0.3, { solid: true, width: 1.8, color: '#DAC9B8' });
            k.line(0.08, 0.7, 0.92, 0.7, { solid: true, width: 1.8, color: '#DAC9B8' });
            var pts = [[0.1, 0.3], [0.21, 0.7], [0.32, 0.3], [0.43, 0.7], [0.54, 0.3], [0.65, 0.7], [0.76, 0.3], [0.87, 0.7]];
            k.poly(pts, { open: true, width: 4.4 });
            k.start(pts[0][0], pts[0][1]); k.end(pts[pts.length - 1][0], pts[pts.length - 1][1]);
          }
        },
        {
          id: 'line-wave', name: '물결 곡선',
          tip: '물결처럼 부드럽게 위아래로. 손을 멈추지 않고 이어서 그어요.',
          guide: function (c, w, h, k) {
            [0.28, 0.5, 0.72].forEach(function (y0) {
              var pts = [];
              for (var i = 0; i <= 24; i++) {
                var t = i / 24;
                pts.push([0.1 + 0.8 * t, y0 + Math.sin(t * Math.PI * 4) * 0.055]);
              }
              k.curve(pts, { width: 4.2 });
              k.start(pts[0][0], pts[0][1]); k.end(pts[pts.length - 1][0], pts[pts.length - 1][1]);
            });
          }
        },
        {
          id: 'line-spiral', name: '소용돌이 곡선',
          tip: '가운데 점에서 시작해 손목을 천천히 돌리며 점점 크게 돌아요.',
          guide: function (c, w, h, k) {
            var pts = [];
            for (var i = 0; i <= 90; i++) {
              var t = i / 90;
              var th = t * Math.PI * 2 * 3.1;
              var r = 0.02 + t * 0.31;
              pts.push([0.5 + Math.cos(th) * r, 0.5 + Math.sin(th) * r]);
            }
            k.curve(pts, { width: 4.2 });
            k.start(pts[0][0], pts[0][1]); k.end(pts[pts.length - 1][0], pts[pts.length - 1][1]);
          }
        },
        {
          id: 'line-parallel', name: '평행선 긋기',
          tip: '선과 선 사이의 간격을 똑같이! 세 선을 나란히 그어요.',
          guide: function (c, w, h, k) {
            [0.1, 0.28, 0.46].forEach(function (x0) {
              k.line(x0, 0.84, x0 + 0.5, 0.34, { width: 4.4 });
              k.start(x0, 0.84); k.end(x0 + 0.5, 0.34);
            });
            k.text('간격을 똑같이!', 0.5, 0.93, 30);
          }
        }
      ]
    },
    {
      num: '2단계', title: '도형 그리기', sub: '원 · 삼각형 · 사각형 · 타원 비율',
      items: [
        {
          id: 'shape-circle', name: '동그라미 (원)',
          tip: '한 점을 중심으로 돌려 그려요. 시계 반대 방향으로 한 번에!',
          guide: function (c, w, h, k) {
            k.line(0.14, 0.5, 0.86, 0.5, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.line(0.5, 0.14, 0.5, 0.86, { solid: true, width: 1.6, color: '#DCCBBB' });
            [0.1, 0.18, 0.27].forEach(function (r) { k.circle(0.5, 0.5, r, { width: 4.2 }); });
            k.dot(0.5, 0.5, '#B79C82', 7);
            k.start(0.5, 0.23); k.arrow(0.46, 0.235, Math.PI, '#DD6749', 10);
            k.text('시계 반대 방향으로', 0.5, 0.93, 28);
          }
        },
        {
          id: 'shape-tri', name: '삼각형',
          tip: '꼭짓점 세 곳을 먼저 찾고, 밑변부터 반듯하게 그어요.',
          guide: function (c, w, h, k) {
            k.line(0.08, 0.83, 0.92, 0.83, { solid: true, width: 1.8, color: '#DAC9B8' });
            k.line(0.5, 0.12, 0.5, 0.83, { width: 2.2, color: '#D6C4B2', dash: [8, 8] });
            k.poly([[0.5, 0.13], [0.87, 0.83], [0.13, 0.83]], { closed: true, width: 4.2 });
            k.start(0.5, 0.13);
            k.text('밑변과 높이를 먼저 확인!', 0.5, 0.93, 28);
          }
        },
        {
          id: 'shape-square', name: '정사각형',
          tip: '가로와 세로 길이가 같아야 해요. 네 각을 반듯하게!',
          guide: function (c, w, h, k) {
            k.line(0.1, 0.5, 0.9, 0.5, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.line(0.5, 0.1, 0.5, 0.9, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.rect(0.22, 0.22, 0.56, 0.56, { width: 4.2 });
            k.start(0.22, 0.22);
            k.text('가로 = 세로', 0.5, 0.93, 28);
          }
        },
        {
          id: 'shape-rect', name: '직사각형',
          tip: '가로가 세로보다 길어요. 마주 보는 변의 길이를 같게!',
          guide: function (c, w, h, k) {
            k.line(0.06, 0.5, 0.94, 0.5, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.line(0.5, 0.22, 0.5, 0.78, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.rect(0.14, 0.3, 0.72, 0.4, { width: 4.2 });
            k.start(0.14, 0.3);
            k.text('가로가 세로보다 길어요', 0.5, 0.87, 28);
          }
        },
        {
          id: 'shape-ellipse', name: '타원 (가로·세로)',
          tip: '가로와 세로의 비율을 먼저 생각하고 둥글게 그려요.',
          guide: function (c, w, h, k) {
            k.line(0.17, 0.31, 0.83, 0.31, { solid: true, width: 1.5, color: '#DCCBBB' });
            k.line(0.5, 0.14, 0.5, 0.48, { solid: true, width: 1.5, color: '#DCCBBB' });
            k.ellipse(0.5, 0.31, 0.31, 0.145, { width: 4.2 });
            k.line(0.36, 0.73, 0.64, 0.73, { solid: true, width: 1.5, color: '#DCCBBB' });
            k.line(0.5, 0.54, 0.5, 0.93, { solid: true, width: 1.5, color: '#DCCBBB' });
            k.ellipse(0.5, 0.73, 0.13, 0.185, { width: 4.2 });
            k.start(0.5, 0.165);
          }
        },
        {
          id: 'shape-diamond', name: '마름모',
          tip: '네 꼭짓점이 위·아래·왼쪽·오른쪽에 있어요. 대각선을 먼저 생각해요.',
          guide: function (c, w, h, k) {
            k.line(0.15, 0.5, 0.85, 0.5, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.line(0.5, 0.12, 0.5, 0.88, { solid: true, width: 1.6, color: '#DCCBBB' });
            k.poly([[0.5, 0.12], [0.85, 0.5], [0.5, 0.88], [0.15, 0.5]], { closed: true, width: 4.2 });
            k.start(0.5, 0.12);
          }
        }
      ]
    },
    {
      num: '3단계', title: '입체와 명암', sub: '육면체 · 원기둥 · 구 · 원뿔',
      items: [
        {
          id: 'solid-cube', name: '육면체 상자',
          tip: '보이는 모서리는 실선처럼, 가려진 모서리는 가늘게. 빛이 오는 왼쪽은 밝고 오른쪽 면은 어둡게 칠해요.',
          guide: function (c, w, h, k) {
            var A = [0.2, 0.36], B = [0.58, 0.36], C = [0.58, 0.74], D = [0.2, 0.74];
            var E = [0.38, 0.2], F = [0.76, 0.2], G = [0.76, 0.58], H = [0.38, 0.58];
            k.line(D[0], D[1], H[0], H[1], { dash: [6, 8], width: 2.2, color: '#D5C4B2' });
            k.line(H[0], H[1], E[0], E[1], { dash: [6, 8], width: 2.2, color: '#D5C4B2' });
            k.line(H[0], H[1], G[0], G[1], { dash: [6, 8], width: 2.2, color: '#D5C4B2' });
            k.hatch([B, C, G, F], { gap: 17, angle: -0.72, color: '#D2BCA4', alpha: 0.9 });
            k.poly([A, B, C, D], { closed: true, width: 4.2 });
            k.poly([A, B, F, E], { closed: true, width: 4.2 });
            k.poly([B, C, G, F], { closed: true, width: 4.2 });
            k.start(A[0], A[1]);
            k.sun(0.08, 0.1, 0.035);
            k.text('빛 →', 0.16, 0.1, 26);
            k.text('오른쪽 면은 어둡게 (빗금)', 0.5, 0.93, 28);
          }
        },
        {
          id: 'solid-cylinder', name: '원기둥 (캔)',
          tip: '위는 납작한 타원, 옆면은 곧게, 아래는 둥근 곡선. 오른쪽 옆면을 어둡게 칠해요.',
          guide: function (c, w, h, k) {
            var cx = 0.5, rx = 0.25, ry = 0.085, top = 0.26, bot = 0.74;
            k.arc(cx, bot, rx, ry, Math.PI, Math.PI * 2, { dash: [6, 8], width: 2.2, color: '#D5C4B2' });
            k.line(cx - rx, top, cx - rx, bot, { width: 4.2 });
            k.line(cx + rx, top, cx + rx, bot, { width: 4.2 });
            k.ellipse(cx, top, rx, ry, { width: 4.2 });
            k.arc(cx, bot, rx, ry, 0, Math.PI, { width: 4.2 });
            k.hatch([[0.6, 0.31], [0.74, 0.28], [0.74, 0.72], [0.6, 0.78]], { gap: 16, angle: -1.0, color: '#D2BCA4', alpha: 0.9 });
            k.start(cx, top - ry);
            k.sun(0.08, 0.1, 0.035);
            k.text('위는 타원, 아래는 둥근 곡선', 0.5, 0.93, 28);
          }
        },
        {
          id: 'solid-sphere', name: '구 (공)',
          tip: '동그라미 안에 빛이 닿지 않는 쪽을 빗금으로 칠해요. 왼쪽 위에 밝은 부분을 남겨요.',
          guide: function (c, w, h, k) {
            k.circle(0.5, 0.52, 0.28, { width: 4.2 });
            k.hatch([[0.52, 0.245], [0.68, 0.34], [0.775, 0.5], [0.72, 0.67], [0.53, 0.795], [0.585, 0.64], [0.625, 0.5], [0.58, 0.36]], { gap: 15, angle: -0.8, color: '#D2BCA4', alpha: 0.9 });
            k.curve([[0.52, 0.245], [0.62, 0.36], [0.66, 0.5], [0.62, 0.66], [0.52, 0.795]], { width: 2.6, color: '#C4AB92', dash: [8, 8] });
            k.circle(0.39, 0.38, 0.055, { width: 2.4, color: '#D5C4B2', dash: [5, 6] });
            k.start(0.5, 0.24);
            k.sun(0.08, 0.1, 0.035);
            k.text('빛 반대쪽에 그림자', 0.5, 0.93, 28);
          }
        },
        {
          id: 'solid-cone', name: '원뿔',
          tip: '꼭짓점에서 아래 타원까지 곧게 내려와요. 밑면의 뒤쪽 반은 가는 점선!',
          guide: function (c, w, h, k) {
            var ax = 0.5, ay = 0.13, cx = 0.5, cy = 0.76, rx = 0.25, ry = 0.085;
            k.line(ax, ay, cx - rx + 0.012, cy - 0.01, { width: 4.2 });
            k.line(ax, ay, cx + rx - 0.012, cy - 0.01, { width: 4.2 });
            k.arc(cx, cy, rx, ry, Math.PI, Math.PI * 2, { dash: [6, 8], width: 2.2, color: '#D5C4B2' });
            k.arc(cx, cy, rx, ry, 0, Math.PI, { width: 4.2 });
            k.hatch([[0.5, 0.17], [0.7, 0.73], [0.6, 0.81], [0.5, 0.2]], { gap: 15, angle: -1.1, color: '#D2BCA4', alpha: 0.9 });
            k.start(ax, ay);
            k.sun(0.08, 0.1, 0.035);
          }
        }
      ]
    },
    {
      num: '4단계', title: '사물 단순화', sub: '도형으로 동물 · 건물 · 소품 그리기',
      items: [
        {
          id: 'obj-cat', name: '고양이',
          tip: '동그라미(얼굴)와 타원(몸통)을 먼저 잡고, 귀·꼬리·수염을 더해요.',
          guide: function (c, w, h, k) {
            k.curve([[0.66, 0.7], [0.8, 0.74], [0.86, 0.62], [0.8, 0.52]], { width: 4 });
            k.ellipse(0.5, 0.67, 0.19, 0.16, { width: 4.2 });
            k.circle(0.5, 0.34, 0.16, { width: 4.2 });
            k.poly([[0.37, 0.25], [0.35, 0.08], [0.48, 0.18]], { closed: true, width: 4.2 });
            k.poly([[0.63, 0.25], [0.65, 0.08], [0.52, 0.18]], { closed: true, width: 4.2 });
            k.dot(0.44, 0.33, '#B79C82', 6); k.dot(0.56, 0.33, '#B79C82', 6);
            k.poly([[0.5, 0.37], [0.475, 0.395], [0.525, 0.395]], { closed: true, width: 2.4 });
            k.line(0.42, 0.41, 0.3, 0.39, { width: 2.4 }); k.line(0.42, 0.43, 0.3, 0.45, { width: 2.4 });
            k.line(0.58, 0.41, 0.7, 0.39, { width: 2.4 }); k.line(0.58, 0.43, 0.7, 0.45, { width: 2.4 });
            k.line(0.42, 0.83, 0.42, 0.88, { width: 4 }); k.line(0.58, 0.83, 0.58, 0.88, { width: 4 });
          }
        },
        {
          id: 'obj-fish', name: '물고기',
          tip: '타원 하나에 세모 꼬리! 지느러미와 눈을 더하면 물고기가 돼요.',
          guide: function (c, w, h, k) {
            k.ellipse(0.45, 0.5, 0.27, 0.16, { width: 4.2 });
            k.poly([[0.71, 0.5], [0.9, 0.33], [0.9, 0.67]], { closed: true, width: 4.2 });
            k.poly([[0.4, 0.355], [0.47, 0.25], [0.55, 0.365]], { closed: true, width: 4 });
            k.poly([[0.4, 0.645], [0.47, 0.75], [0.55, 0.635]], { closed: true, width: 4 });
            k.dot(0.31, 0.45, '#B79C82', 7);
            k.line(0.21, 0.53, 0.27, 0.55, { width: 3 });
            k.circle(0.78, 0.18, 0.03, { width: 2.6 }); k.circle(0.87, 0.11, 0.02, { width: 2.6 });
          }
        },
        {
          id: 'obj-house', name: '집',
          tip: '네모(몸체)와 세모(지붕)를 먼저 그려요. 문과 창문은 작은 네모!',
          guide: function (c, w, h, k) {
            k.rect(0.26, 0.42, 0.48, 0.4, { width: 4.2 });
            k.poly([[0.16, 0.42], [0.5, 0.13], [0.84, 0.42]], { closed: true, width: 4.2 });
            k.rect(0.43, 0.62, 0.14, 0.2, { width: 4 });
            k.dot(0.54, 0.72, '#B79C82', 5);
            k.rect(0.3, 0.5, 0.12, 0.12, { width: 3 });
            k.line(0.3, 0.56, 0.42, 0.56, { width: 2.4 }); k.line(0.36, 0.5, 0.36, 0.62, { width: 2.4 });
            k.circle(0.5, 0.31, 0.045, { width: 3 });
            k.line(0.1, 0.82, 0.9, 0.82, { solid: true, width: 2, color: '#DAC9B8' });
          }
        },
        {
          id: 'obj-tree', name: '나무',
          tip: '기둥은 네모, 잎은 구름처럼 둥글게. 잎의 크기를 먼저 잡아요.',
          guide: function (c, w, h, k) {
            k.rect(0.44, 0.56, 0.12, 0.3, { width: 4.2 });
            k.curve([[0.5, 0.08], [0.64, 0.12], [0.77, 0.24], [0.82, 0.38], [0.73, 0.5], [0.58, 0.54], [0.5, 0.54], [0.42, 0.54], [0.27, 0.5], [0.18, 0.38], [0.23, 0.24], [0.36, 0.12]], { closed: true, width: 4.2 });
            k.line(0.5, 0.56, 0.44, 0.72, { width: 2.6 });
            k.line(0.5, 0.62, 0.56, 0.76, { width: 2.6 });
            k.line(0.1, 0.86, 0.9, 0.86, { solid: true, width: 2, color: '#DAC9B8' });
          }
        },
        {
          id: 'obj-mug', name: '컵 (머그컵)',
          tip: '사다리꼴 몸통에 타원 입구, 손잡이는 반원! 김이 모락모락.',
          guide: function (c, w, h, k) {
            k.poly([[0.3, 0.3], [0.7, 0.3], [0.66, 0.8], [0.34, 0.8]], { closed: true, width: 4.2 });
            k.ellipse(0.5, 0.3, 0.2, 0.055, { width: 4.2 });
            k.curve([[0.7, 0.42], [0.82, 0.44], [0.86, 0.55], [0.82, 0.66], [0.7, 0.68]], { width: 4.2 });
            k.curve([[0.7, 0.48], [0.78, 0.5], [0.79, 0.57], [0.75, 0.62], [0.7, 0.63]], { width: 2.6 });
            k.curve([[0.4, 0.22], [0.36, 0.16], [0.42, 0.11], [0.38, 0.06]], { width: 2.4 });
            k.curve([[0.56, 0.22], [0.52, 0.15], [0.58, 0.1], [0.54, 0.05]], { width: 2.4 });
          }
        },
        {
          id: 'obj-car', name: '자동차',
          tip: '긴 네모 몸통 위에 사다리꼴 지붕, 바퀴는 동그라미 두 개!',
          guide: function (c, w, h, k) {
            k.rect(0.14, 0.55, 0.72, 0.19, { width: 4.2 });
            k.poly([[0.3, 0.55], [0.4, 0.35], [0.65, 0.35], [0.76, 0.55]], { closed: true, width: 4.2 });
            k.line(0.53, 0.35, 0.53, 0.55, { width: 2.6 });
            k.circle(0.31, 0.77, 0.075, { width: 4.2 }); k.dot(0.31, 0.77, '#B79C82', 6);
            k.circle(0.69, 0.77, 0.075, { width: 4.2 }); k.dot(0.69, 0.77, '#B79C82', 6);
            k.dot(0.82, 0.6, '#B79C82', 6);
            k.line(0.08, 0.848, 0.92, 0.848, { solid: true, width: 2, color: '#DAC9B8' });
          }
        },
        {
          id: 'obj-flower', name: '꽃',
          tip: '동그라미 꽃술 둘레에 타원 꽃잎을 둘러요. 줄기와 잎을 잊지 마세요.',
          guide: function (c, w, h, k) {
            k.circle(0.5, 0.38, 0.065, { width: 4.2 });
            for (var i = 0; i < 6; i++) {
              var a = i * Math.PI / 3 - Math.PI / 2;
              var px = 0.5 + Math.cos(a) * 0.135, py = 0.38 + Math.sin(a) * 0.135;
              k.ellipse(px, py, 0.05, 0.09, { rot: a + Math.PI / 2, width: 4 });
            }
            k.curve([[0.5, 0.45], [0.5, 0.6], [0.5, 0.74], [0.5, 0.88]], { width: 4.2 });
            k.ellipse(0.42, 0.66, 0.035, 0.075, { rot: -0.6, width: 3.4 });
            k.ellipse(0.58, 0.76, 0.035, 0.075, { rot: 0.5, width: 3.4 });
          }
        },
        {
          id: 'obj-umbrella', name: '우산',
          tip: '반원 돔 아래에 물결 밑단! 살대를 먼저 나누고 손잡이를 그려요.',
          guide: function (c, w, h, k) {
            k.arc(0.5, 0.46, 0.36, 0.32, Math.PI, Math.PI * 2, { width: 4.2 });
            var xs = [0.86, 0.68, 0.5, 0.32, 0.14];
            for (var i = 0; i < 4; i++) k.quad(xs[i], 0.46, (xs[i] + xs[i + 1]) / 2, 0.58, xs[i + 1], 0.46, { width: 4 });
            k.line(0.5, 0.15, 0.68, 0.46, { width: 2.4, color: '#CDB8A2' });
            k.line(0.5, 0.15, 0.5, 0.46, { width: 2.4, color: '#CDB8A2' });
            k.line(0.5, 0.15, 0.32, 0.46, { width: 2.4, color: '#CDB8A2' });
            k.curve([[0.5, 0.46], [0.5, 0.6], [0.5, 0.74], [0.5, 0.84], [0.56, 0.9], [0.62, 0.86], [0.63, 0.79]], { width: 4.2 });
            k.dot(0.5, 0.14, '#B79C82', 8);
          }
        },
        {
          id: 'free', name: '자유 그리기', free: true,
          tip: '가이드 없이 자유롭게! 오늘 배운 선과 도형으로 그리고 싶은 것을 그려 보세요.',
          guide: null
        }
      ]
    }
  ];

  /* ─────────────────────────────────────────────
     ✍️ 글씨 쓰기 기초 — 4단계
  ───────────────────────────────────────────── */
  var HAND_STAGES = [
    {
      num: '1단계', title: '자음·모음 균형', short: '자음·모음', sub: '한 글자의 중심과 기울기',
      lessons: [
        { id: 'h-g', title: 'ㄱ', kind: 'repeat', units: ['ㄱ'], tip: '가로로 갔다가 세로로 내려요. 꺾이는 곳에서 힘을 빼지 않아요.' },
        { id: 'h-n', title: 'ㄴ', kind: 'repeat', units: ['ㄴ'], tip: '세로로 내려간 뒤 가로로 쭉. 모서리를 둥글리지 않아요.' },
        { id: 'h-d', title: 'ㄷ', kind: 'repeat', units: ['ㄷ'], tip: 'ㄴ 모양에 위쪽 가로 획을 하나 더해요. 위아래 크기를 같게.' },
        { id: 'h-r', title: 'ㄹ', kind: 'repeat', units: ['ㄹ'], tip: 'ㄱ과 ㄴ을 이은 모양. 가로 획 세 개의 간격을 같게 해요.' },
        { id: 'h-m', title: 'ㅁ', kind: 'repeat', units: ['ㅁ'], tip: '네모의 가로와 세로 길이를 비슷하게 해요.' },
        { id: 'h-b', title: 'ㅂ', kind: 'repeat', units: ['ㅂ'], tip: 'ㅁ 위에 두 획을 더해요. 위쪽 두 획이 너무 크지 않게.' },
        { id: 'h-s', title: 'ㅅ', kind: 'repeat', units: ['ㅅ'], tip: '위에서 아래로 두 획이 갈라져요. 두 획의 시작점을 한곳에 모아요.' },
        { id: 'h-ng', title: 'ㅇ', kind: 'repeat', units: ['ㅇ'], tip: '위에서 시작해 시계 반대 방향으로 한 번에 돌아요.' },
        { id: 'h-a', title: 'ㅏ', kind: 'repeat', units: ['ㅏ'], tip: '긴 세로 획 오른쪽에 짧은 가로 획. 짧은 획은 가운데 높이에.' },
        { id: 'h-eo', title: 'ㅓ', kind: 'repeat', units: ['ㅓ'], tip: '짧은 획이 왼쪽, 긴 세로 획이 오른쪽. 가운데 높이는 같게.' },
        { id: 'h-o', title: 'ㅗ', kind: 'repeat', units: ['ㅗ'], tip: '짧은 세로 획이 위, 긴 가로 획이 아래. 중심을 맞춰요.' },
        { id: 'h-u', title: 'ㅜ', kind: 'repeat', units: ['ㅜ'], tip: '긴 가로 획 위에 짧은 세로 획. 가로 획은 가운데에.' },
        { id: 'h-eu', title: 'ㅡ', kind: 'repeat', units: ['ㅡ'], tip: '가운데 높이에서 왼쪽에서 오른쪽으로 한 번에 그어요.' },
        { id: 'h-i', title: 'ㅣ', kind: 'repeat', units: ['ㅣ'], tip: '위에서 아래로 곧게. 오른쪽으로 기울지 않게 해요.' }
      ]
    },
    {
      num: '2단계', title: '받침 있는 글자', short: '받침 글자', sub: '윗글자와 받침의 비율',
      lessons: [
        { id: 'h-bag', title: '가방', kind: 'repeat', units: ['가방'], tip: "받침 'ㅇ'은 아래쪽에 작게. 윗글자와 반반 크기로 맞춰요." },
        { id: 'h-apple', title: '사과', kind: 'repeat', units: ['사과'], tip: '받침이 없는 글자는 칸 가운데에 크게. 모음의 크기를 비슷하게.' },
        { id: 'h-school', title: '학교', kind: 'repeat', units: ['학교'], tip: "받침 'ㄱ'은 왼쪽 아래에 작게. 'ㅛ'의 두 획은 나란히." },
        { id: 'h-soup', title: '국물', kind: 'repeat', units: ['국물'], tip: "받침 'ㄱ'과 'ㄹ'을 모두 칸 아래쪽에 작게 써요." },
        { id: 'h-bakery', title: '빵집', kind: 'repeat', units: ['빵집'], tip: "받침 'ㅇ'과 'ㅂ'을 작고 단단하게. 'ㅂ'의 두 획을 또박또박." },
        { id: 'h-petal', title: '꽃잎', kind: 'repeat', units: ['꽃잎'], tip: "받침 'ㅊ'과 'ㅍ'은 윗글자보다 작게. 칸 아래에 바짝." },
        { id: 'h-chicken', title: '닭', kind: 'repeat', units: ['닭'], tip: "겹받침 'ㄺ'은 왼쪽에 'ㄹ', 오른쪽에 'ㄱ'. 나란히 작게." },
        { id: 'h-sit', title: '앉아', kind: 'repeat', units: ['앉아'], tip: "겹받침 'ㄵ'은 아래쪽에 나란히. 'ㅇ' 받침도 작게." },
        { id: 'h-bright', title: '밝다', kind: 'repeat', units: ['밝다'], tip: "겹받침 'ㄺ'을 또박또박. 받침은 칸 맨 아래까지." },
        { id: 'h-eight', title: '여덟', kind: 'repeat', units: ['여덟'], tip: "겹받침 'ㄼ'의 두 받침을 같은 크기로 작게." }
      ]
    },
    {
      num: '3단계', title: '헷갈리는 낱말', short: '헷갈리는 말', sub: '자주 틀리는 맞춤법 바르게 쓰기',
      lessons: [
        { id: 'h-andoe', title: '안 돼요', kind: 'repeat', units: ['안 돼요'], tip: "'되어'가 줄면 '돼'예요. '안 되어요' → '안 돼요'." },
        { id: 'h-dwaet', title: '됐어요', kind: 'repeat', units: ['됐어요'], tip: "'되었어요'가 줄면 '됐어요'. '됬'이 아니라 '됐'이에요." },
        { id: 'h-anha', title: '않아요', kind: 'repeat', units: ['않아요'], tip: "'하지 않다'의 줄임이 '않다'. '안 해요'와 '하지 않아요'를 구별해요." },
        { id: 'h-geumse', title: '금세', kind: 'repeat', units: ['금세'], tip: "'금시에'가 줄어 '금세'. '금새'가 아니에요." },
        { id: 'h-oenman', title: '오랜만', kind: 'repeat', units: ['오랜만'], tip: "'오랜'과 '만'이 만나 '오랜만'. '오랫만'이 아니에요." },
        { id: 'h-myeochil', title: '며칠', kind: 'repeat', units: ['며칠'], tip: "'몇 일'이 아니라 '며칠' 한 낱말이에요." },
        { id: 'h-yeokhal', title: '역할', kind: 'repeat', units: ['역할'], tip: "'역활'이 아니라 '역할'. 맡은 일이라는 뜻이에요." },
        { id: 'h-seolgeoji', title: '설거지', kind: 'repeat', units: ['설거지'], tip: "'설겆이'가 아니라 '설거지'예요." },
        { id: 'h-waenji', title: '왠지', kind: 'repeat', units: ['왠지'], tip: "'왜인지'가 줄어 '왠지'. '웬지'가 아니에요." },
        { id: 'h-wenil', title: '웬일', kind: 'repeat', units: ['웬일'], tip: "'어찌된 일'이라는 뜻은 '웬일'이에요." },
        { id: 'h-eotteon', title: '어떤', kind: 'repeat', units: ['어떤'], tip: "뒤의 명사를 꾸미면 '어떤', 방법을 물으면 '어떻게'." },
        { id: 'h-match', title: '맞히다', kind: 'repeat', units: ['맞히다'], tip: "답을 '맞히다', 약속 시간을 '맞추다'." },
        { id: 'h-barame', title: '바람', kind: 'repeat', units: ['바람'], tip: "'바라다'가 명사가 되면 '바람'. '바램'이 아니에요." },
        { id: 'h-dareuda', title: '다르다', kind: 'repeat', units: ['다르다'], tip: '서로 같지 않으면 다르다, 답이 틀리면 틀리다.' }
      ]
    },
    {
      num: '4단계', title: '문장 줄 맞추기', short: '문장 줄맞춤', sub: '또박또박 · 천천히 · 띄어쓰기',
      lessons: [
        { id: 'h-s1', title: '오늘 날씨가 참 맑아요.', kind: 'sentence', text: '오늘 날씨가 참 맑아요.', tip: '칸을 꽉 채우지 말고 80% 크기로, 줄 끝까지 고르게 써요.' },
        { id: 'h-s2', title: '나는 도서관에서 책을 읽었다.', kind: 'sentence', text: '나는 도서관에서 책을 읽었다.', tip: '띄어쓰기는 한 칸씩 비워요. 마침표는 한 칸에 또박또박.' },
        { id: 'h-s3', title: '강물이 반짝반짝 빛났다.', kind: 'sentence', text: '강물이 반짝반짝 빛났다.', tip: "같은 글자 '반짝반짝'의 크기를 똑같이 써요." },
        { id: 'h-s4', title: '친구와 함께 공원을 걸었다.', kind: 'sentence', text: '친구와 함께 공원을 걸었다.', tip: "받침을 작게, 글자 아랫부분을 줄에 맞춰요." },
        { id: 'h-s5', title: '아침 일찍 일어나 운동을 했다.', kind: 'sentence', text: '아침 일찍 일어나 운동을 했다.', tip: '줄의 기준선을 먼저 보고 첫 글자부터 반듯하게.' },
        { id: 'h-s6', title: '꽃이 활짝 피어서 기분이 좋았다.', kind: 'sentence', text: '꽃이 활짝 피어서 기분이 좋았다.', tip: "겹받침과 'ㅉ'을 또박또박, 글자 중심을 맞춰요." },
        { id: 'h-s7', title: '나는 내일 수영을 배울 것이다.', kind: 'sentence', text: '나는 내일 수영을 배울 것이다.', tip: '긴 문장은 천천히, 한 글자씩 끝까지.' },
        { id: 'h-s8', title: '고마운 마음을 편지에 적었다.', kind: 'sentence', text: '고마운 마음을 편지에 적었다.', tip: '칸을 넘지 않게, 마지막 글자까지 같은 크기로.' }
      ]
    }
  ];

  var HAND_CHECKLIST = [
    '천천히, 서두르지 않고 썼어요',
    '또박또박 바르게 썼어요',
    '띄어쓰기를 잘 지켰어요',
    '칸과 줄에 맞게 고르게 썼어요'
  ];

  var GRID_TYPES = [
    { id: 'grid5', label: '5칸 원고지', cols: 5, rows: 4 },
    { id: 'grid10', label: '10칸 원고지', cols: 10, rows: 7 },
    { id: 'grid16', label: '16칸 원고지', cols: 16, rows: 10 },
    { id: 'cross', label: '십자 격자', cols: 5, rows: 4 }
  ];

  // 글씨 모델 글자를 격자 칸에 맞춰 줄별로 만든다
  function buildHandRows(lesson, cols, rows) {
    var out = [], i, k;
    if (lesson.kind === 'repeat') {
      while (out.length < rows) {
        var line = '';
        var guard = 0;
        while (guard++ < 60) {
          var stop = false;
          for (i = 0; i < lesson.units.length; i++) {
            var cand = line ? line + ' ' + lesson.units[i] : lesson.units[i];
            if (Array.from(cand).length <= cols) line = cand; else { stop = true; break; }
          }
          if (stop) break;
        }
        if (!line) line = Array.from(lesson.units[0]).slice(0, cols).join('');
        out.push(line);
      }
      return out;
    }
    // 문장: 낱말 단위로 줄바꿈
    var words = lesson.text.split(' ');
    var lines = [], cur = '';
    for (i = 0; i < words.length; i++) {
      var w2 = words[i];
      var cand2 = cur ? cur + ' ' + w2 : w2;
      if (Array.from(cand2).length <= cols) cur = cand2;
      else {
        if (cur) lines.push(cur);
        var rest = Array.from(w2);
        while (rest.length > cols) { lines.push(rest.slice(0, cols).join('')); rest = rest.slice(cols); }
        cur = rest.join('');
      }
    }
    if (cur) lines.push(cur);
    k = 0;
    while (out.length < rows) { out.push(lines[k % lines.length]); k++; }
    return out;
  }

  // 글씨 연습판(격자 + 흐린 모델 글자)을 캔버스에 그린다
  function drawHandSheet(ctx, W, H, opts) {
    var cols = opts.cols, rows = opts.rows, cw = W / cols, ch = H / rows;
    var u = Math.min(cw, ch) / 100;
    var cross = opts.gridType === 'cross';
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#FFFEFA'; ctx.fillRect(0, 0, W, H);

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = c * cw, y = r * ch;
        ctx.save();
        ctx.setLineDash([5 * u, 5 * u]);
        ctx.lineWidth = (cross ? 2.6 : 1.7) * u;
        ctx.strokeStyle = cross ? '#CBB39A' : '#E0D2C1';
        ctx.beginPath(); ctx.moveTo(x + cw / 2, y); ctx.lineTo(x + cw / 2, y + ch); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y + ch / 2); ctx.lineTo(x + cw, y + ch / 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = cross ? '#C2A88B' : '#DACAB8';
        ctx.beginPath(); ctx.arc(x + cw / 2, y + ch / 2, (cross ? 3.4 : 2.3) * u, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }
    ctx.save();
    ctx.strokeStyle = '#DBCCB9'; ctx.lineWidth = 1.8 * u; ctx.setLineDash([]);
    for (var i = 1; i < cols; i++) { ctx.beginPath(); ctx.moveTo(i * cw, 0); ctx.lineTo(i * cw, H); ctx.stroke(); }
    for (var j = 1; j < rows; j++) { ctx.beginPath(); ctx.moveTo(0, j * ch); ctx.lineTo(W, j * ch); ctx.stroke(); }
    ctx.strokeStyle = '#CCB49B'; ctx.lineWidth = 4.4 * u;
    ctx.strokeRect(2.2 * u, 2.2 * u, W - 4.4 * u, H - 4.4 * u);
    ctx.restore();

    if (opts.showModel && opts.rowsText) {
      ctx.save();
      ctx.fillStyle = '#C9BAA8';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var fs = Math.min(cw, ch) * (cross ? 0.62 : 0.62);
      ctx.font = '600 ' + fs + 'px -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';
      for (var rr = 0; rr < rows && rr < opts.rowsText.length; rr++) {
        var chars = Array.from(opts.rowsText[rr]);
        for (var cc = 0; cc < cols && cc < chars.length; cc++) {
          var g = chars[cc];
          if (g === ' ') continue;
          ctx.fillText(g, cc * cw + cw / 2, rr * ch + ch / 2 + fs * 0.05);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* ─────────────────────────────────────────────
     📝 글쓰기 기초 — 3단계 틀과 글감
  ───────────────────────────────────────────── */
  var WRITE_STAGES = [
    {
      key: 'six', num: '1단계', title: '육하원칙 한 문장 늘리기', short: '한 문장 늘리기',
      desc: '누가·언제·어디서·무엇을·어떻게·왜를 하나씩 채우면 짧은 문장이 길고 자세한 문장으로 자라요.',
      fields: [
        { id: 'who', label: '누가', ph: '나는', hint: '주어: 나는 / 친구가 / 아빠가' },
        { id: 'when', label: '언제', ph: '오늘 아침에', hint: '때: 어제 저녁에 / 주말에' },
        { id: 'where', label: '어디서', ph: '도서관에서', hint: '장소: 공원에서 / 학교에서' },
        { id: 'what', label: '무엇을', ph: '재미있는 책을 읽었다', hint: '한 일: 축구를 했다 / 그림을 그렸다' },
        { id: 'how', label: '어떻게', ph: '조용히 앉아서', hint: '모습: 친구와 신나게 / 꼼꼼하게' },
        { id: 'why', label: '왜', ph: '궁금한 이야기가 많아서', hint: '이유: 기분이 좋아져서 / 배가 고파서' }
      ]
    },
    {
      key: 'diary', num: '2단계', title: '3문장 일기·관찰 글', short: '3문장 일기',
      desc: '오늘 본 일을 한 문장, 그때 든 생각을 한 문장, 마무리를 한 문장. 세 칸만 채우면 한 편의 글이 돼요.',
      fields: [
        { id: 'event', label: '오늘 있었던 일', ph: '오늘 도서관에서 재미있는 책을 읽었다.', hint: '무슨 일이 있었는지 1~2문장' },
        { id: 'feel', label: '내 생각 / 느낌', ph: '책 속 주인공이 멋져서 나도 용기가 났다.', hint: '그때 든 생각이나 느낌' },
        { id: 'last', label: '한 줄 마무리', ph: '내일도 그 책을 이어서 읽어야겠다.', hint: '마지막 한 줄' }
      ]
    },
    {
      key: 'essay', num: '3단계', title: '독서·생각 한 문단', short: '한 문단 생각',
      desc: '하고 싶은 말을 먼저 정하고, 까닭이나 장면을 대고, 내 생각으로 마무리하면 한 문단이 완성돼요.',
      fields: [
        { id: 'claim', label: '주장 / 인상 깊은 점', ph: '좋은 책은 마음을 넓혀 준다고 생각한다.', hint: '가장 먼저 하고 싶은 말' },
        { id: 'reason', label: '이유 · 장면', ph: '주인공이 어려움을 이겨 내는 장면에서 큰 감동을 받았다.', hint: '왜 그렇게 생각했는지, 기억에 남는 장면' },
        { id: 'mind', label: '내 생각', ph: '나도 힘들 때 그 장면을 떠올려야겠다.', hint: '내 생활과 이어 보기' }
      ]
    }
  ];

  var WRITE_TOPICS = [
    // 1단계 — 육하원칙 (12개)
    { id: 't1-01', stage: 0, text: '학교에서 있었던 신나는 일을 한 문장으로 길게 써 보세요.' },
    { id: 't1-02', stage: 0, text: '주말에 가족과 함께한 일을 육하원칙으로 써 보세요.' },
    { id: 't1-03', stage: 0, text: '오늘 점심에 먹은 음식을 자세히 설명하는 문장을 써 보세요.' },
    { id: 't1-04', stage: 0, text: '친구와 놀았던 순간을 한 문장으로 늘려 보세요.' },
    { id: 't1-05', stage: 0, text: '어제 본 영상이나 TV 프로그램을 한 문장으로 소개해 보세요.' },
    { id: 't1-06', stage: 0, text: '가장 좋아하는 물건을 어떻게 갖게 됐는지 써 보세요.' },
    { id: 't1-07', stage: 0, text: '아침에 일어나서 학교 가기까지 한 일을 한 문장으로 써 보세요.' },
    { id: 't1-08', stage: 0, text: '가장 기억에 남는 생일을 한 문장으로 써 보세요.' },
    { id: 't1-09', stage: 0, text: '오늘 고마웠던 사람과 그 이유를 한 문장으로 써 보세요.' },
    { id: 't1-10', stage: 0, text: '비 오는 날 있었던 일을 한 문장으로 써 보세요.' },
    { id: 't1-11', stage: 0, text: '동물원이나 공원에서 본 동물을 한 문장으로 묘사해 보세요.' },
    { id: 't1-12', stage: 0, text: '나중에 꼭 해 보고 싶은 일을 한 문장으로 계획해 보세요.' },
    // 2단계 — 3문장 일기·관찰 (14개)
    { id: 't2-01', stage: 1, text: '오늘 학교에서 가장 기억에 남는 일' },
    { id: 't2-02', stage: 1, text: '집 앞에서 본 예쁜 풍경' },
    { id: 't2-03', stage: 1, text: '오늘 먹은 맛있는 간식' },
    { id: 't2-04', stage: 1, text: '내 방 창문 밖으로 보이는 풍경' },
    { id: 't2-05', stage: 1, text: '오늘 친구와 나눈 재미있는 대화' },
    { id: 't2-06', stage: 1, text: '가족과 함께 보낸 저녁 시간' },
    { id: 't2-07', stage: 1, text: '오늘 내가 도와줬던 일' },
    { id: 't2-08', stage: 1, text: '비 오는 날의 창가 풍경' },
    { id: 't2-09', stage: 1, text: '가장 좋아하는 계절이 오면 하고 싶은 일' },
    { id: 't2-10', stage: 1, text: '오늘 새로 배운 것' },
    { id: 't2-11', stage: 1, text: '내가 아끼는 물건 하나' },
    { id: 't2-12', stage: 1, text: '오늘 나를 웃게 만든 일' },
    { id: 't2-13', stage: 1, text: '동네에서 본 귀여운 동물' },
    { id: 't2-14', stage: 1, text: '주말에 하고 싶은 일' },
    // 3단계 — 독서·생각 한 문단 (14개)
    { id: 't3-01', stage: 2, text: '최근에 읽은 책에서 가장 인상 깊었던 장면' },
    { id: 't3-02', stage: 2, text: '내가 읽은 책의 주인공에게 하고 싶은 말' },
    { id: 't3-03', stage: 2, text: '책을 읽고 나서 바뀐 생각' },
    { id: 't3-04', stage: 2, text: '내가 가장 좋아하는 책과 그 이유' },
    { id: 't3-05', stage: 2, text: '주인공의 선택이 옳았다고 생각하는가?' },
    { id: 't3-06', stage: 2, text: '책 속에서 만나고 싶은 친구' },
    { id: 't3-07', stage: 2, text: '어떤 책이든 좋은 책이라고 생각하는 이유' },
    { id: 't3-08', stage: 2, text: '내가 만약 작가가 된다면 쓰고 싶은 이야기' },
    { id: 't3-09', stage: 2, text: '스마트폰은 언제부터 가져야 할까?' },
    { id: 't3-10', stage: 2, text: '용서가 필요한 순간에 대한 생각' },
    { id: 't3-11', stage: 2, text: '가장 중요하다고 생각하는 약속' },
    { id: 't3-12', stage: 2, text: '친구 사이에 꼭 필요한 것은 무엇일까?' },
    { id: 't3-13', stage: 2, text: '실패는 나쁜 것일까?' },
    { id: 't3-14', stage: 2, text: '동물원에 대해 어떻게 생각하는가?' }
  ];

  /* ─────────────────────────────────────────────
     📖 문해력 읽기·요약 — 짧은 지문 20편
     (text의 각 문장은 따로 떼어 근거 문장 찾기에서 탭할 수 있습니다)
  ───────────────────────────────────────────── */
  var LIT_PASSAGES = [
    {
      id: 'lit-01', area: '과학', title: '이슬은 왜 생길까?',
      text: [
        '밤이 되면 공기는 낮보다 차가워집니다.',
        '차가워진 공기 속의 수증기는 더 이상 기체로 머물지 못하고 작은 물방울로 변합니다.',
        '이 작은 물방울이 풀잎이나 거미줄에 달라붙은 것이 바로 이슬입니다.',
        '그래서 맑고 바람이 약한 아침에 이슬을 더 쉽게 볼 수 있습니다.',
        '해가 뜨고 기온이 오르면 이슬은 다시 수증기로 변해 사라집니다.'
      ],
      vocab: [
        { word: '수증기', hanja: '水蒸氣', hun: '水 물 수 · 蒸 찔 증 · 氣 기운 기', meaning: '물이 기체로 변한 것. 공기 중에 섞여 있는 물기.' },
        { word: '기온', hanja: '氣溫', hun: '氣 기운 기 · 溫 따뜻할 온', meaning: '공기의 온도.' }
      ],
      question: { prompt: '이슬이 생기는 까닭의 근거가 되는 문장을 지문에서 찾아 탭하세요.', answer: 1, why: '차가워진 공기 속 수증기가 작은 물방울로 변하기 때문에 이슬이 생긴다고 설명하고 있어요.' },
      summarySample: '밤에 차가워진 공기 속 수증기가 작은 물방울로 변해 풀잎에 달라붙은 것이 이슬이다.'
    },
    {
      id: 'lit-02', area: '과학', title: '식물이 양분을 만드는 방법, 광합성',
      text: [
        '식물은 뿌리로 물을 빨아들이고 잎으로 공기를 받아들입니다.',
        '잎에는 초록색을 내는 엽록소가 있어 햇빛을 흡수합니다.',
        '식물은 햇빛, 물, 이산화 탄소를 이용해 스스로 양분을 만듭니다.',
        '이 과정에서 산소가 만들어져 공기로 나옵니다.',
        '이렇게 식물이 양분을 만드는 과정을 광합성이라고 합니다.'
      ],
      vocab: [
        { word: '광합성', hanja: '光合成', hun: '光 빛 광 · 合 합할 합 · 成 이룰 성', meaning: '식물이 햇빛을 이용해 양분을 만드는 과정.' },
        { word: '엽록소', hanja: '葉綠素', hun: '葉 잎 엽 · 綠 푸를 록 · 素 본디 소', meaning: '잎을 초록색으로 만들고 햇빛을 흡수하는 물질.' },
        { word: '양분', hanja: '養分', hun: '養 기를 양 · 分 나눌 분', meaning: '생물이 살아가는 데 필요한 영양이 되는 것.' }
      ],
      question: { prompt: '식물이 양분을 만드는 데 무엇이 필요한지 알려 주는 문장을 찾아 탭하세요.', answer: 2, why: '‘햇빛, 물, 이산화 탄소를 이용해’ 스스로 양분을 만든다고 직접 말하고 있어요.' },
      summarySample: '식물은 햇빛과 물, 이산화 탄소를 이용해 잎에서 양분을 만들고, 이 과정을 광합성이라고 한다.'
    },
    {
      id: 'lit-03', area: '과학', title: '무지개는 어떻게 생길까?',
      text: [
        '비가 그친 뒤 하늘에 해가 비치면 무지개가 나타나기도 합니다.',
        '햇빛은 여러 가지 색이 섞여 있는데, 물방울을 통과할 때 색깔마다 굴절하는 정도가 다릅니다.',
        '그래서 물방울을 통과한 햇빛은 빨강부터 보라까지 여러 색으로 나뉘어 보입니다.',
        '무지개는 해를 등지고 서 있을 때 눈앞 하늘에서 잘 보입니다.',
        '물방울이 아주 많을수록 무지개는 더 또렷해집니다.'
      ],
      vocab: [
        { word: '통과', hanja: '通過', hun: '通 통할 통 · 過 지날 과', meaning: '어떤 곳을 지나감.' },
        { word: '굴절', hanja: '屈折', hun: '屈 굽을 굴 · 折 꺾을 절', meaning: '빛이 물방울 같은 것을 지날 때 꺾이는 것.' }
      ],
      question: { prompt: '무지개가 여러 색으로 보이는 까닭의 근거 문장을 찾아 탭하세요.', answer: 1, why: '햇빛이 물방울을 통과할 때 색깔마다 굴절하는 정도가 다르기 때문이라고 설명해요.' },
      summarySample: '물방울을 통과하는 햇빛은 색깔마다 굴절하는 정도가 달라서 무지개가 여러 색으로 보인다.'
    },
    {
      id: 'lit-04', area: '사회', title: '전기는 어디에서 올까?',
      text: [
        '우리 집 콘센트에 꽂은 플러그를 따라 전선을 거슬러 가면 발전소가 나옵니다.',
        '발전소에서는 물, 바람, 석탄, 햇빛 같은 에너지로 전기를 만듭니다.',
        '이렇게 만든 전기는 송전탑과 전선을 타고 멀리 있는 마을과 도시로 이동합니다.',
        '전기는 저장하기 어렵기 때문에 쓰는 양에 맞춰 바로 만들어 보내야 합니다.',
        '그래서 전기를 아끼는 일은 발전소의 일을 줄여 주는 일이기도 합니다.'
      ],
      vocab: [
        { word: '발전소', hanja: '發電所', hun: '發 필 발 · 電 번개 전 · 所 곳 소', meaning: '전기를 만드는 곳.' },
        { word: '송전탑', hanja: '送電塔', hun: '送 보낼 송 · 電 번개 전 · 塔 탑 탑', meaning: '전기를 멀리 보내려고 높이 세운 철탑.' }
      ],
      question: { prompt: '전기를 아껴야 하는 까닭의 근거 문장을 찾아 탭하세요.', answer: 3, why: '전기는 저장하기 어려워서 쓰는 양에 맞춰 바로 만들어야 한다는 점이 전기를 아껴야 하는 까닭이에요.' },
      summarySample: '전기는 저장하기 어려워 쓰는 만큼 바로 만들어 멀리 보내야 하므로 아껴 써야 한다.'
    },
    {
      id: 'lit-05', area: '사회', title: '옛날 사람들은 어떻게 소식을 전했을까?',
      text: [
        '전화나 인터넷이 없던 옛날에는 봉화와 파발로 소식을 전했습니다.',
        '봉화는 산봉우리에서 불과 연기를 피워 멀리까지 위험을 알리는 방법이었습니다.',
        '파발은 말을 타고 달리며 편지나 긴급한 소식을 직접 나르는 일이었습니다.',
        '사람이 직접 걸어서 전하면 며칠씩 걸리기도 했습니다.',
        '지금은 손 안의 작은 휴대 전화로 몇 초 만에 세계 어디든 소식을 보낼 수 있습니다.'
      ],
      vocab: [
        { word: '봉화', hanja: '烽火', hun: '烽 봉화 봉 · 火 불 화', meaning: '산봉우리에서 불과 연기로 위험을 알리던 신호.' },
        { word: '긴급', hanja: '緊急', hun: '緊 급할 긴 · 急 급할 급', meaning: '아주 다급하고 급함.' },
        { word: '휴대', hanja: '携帶', hun: '携 이끌 휴 · 帶 띠 대', meaning: '손에 들고 다님.' }
      ],
      question: { prompt: '봉화가 어떤 방법이었는지 알려 주는 문장을 찾아 탭하세요.', answer: 1, why: '산봉우리에서 불과 연기를 피워 위험을 알리는 방법이라고 설명한 문장이에요.' },
      summarySample: '옛날에는 산에서 봉화를 피우거나 말을 타고 파발을 달려 소식을 전했고, 지금은 휴대 전화로 순식간에 전한다.'
    },
    {
      id: 'lit-06', area: '사회', title: '법은 왜 필요할까?',
      text: [
        '사람들은 각자 원하는 것이 달라서 서로 의견이 부딪히기 쉽습니다.',
        '만약 모두가 자기 마음대로 행동한다면 다툼이 생기고 생활이 어려워집니다.',
        '그래서 사람들은 지켜야 할 약속을 정해 글로 남기는데, 그것이 바로 법입니다.',
        '법은 국회에서 국민을 대표하는 사람들이 모여 만들어 널리 알립니다.',
        '모두가 같은 규칙을 따를 때 사회는 안전하고 질서 있게 움직입니다.'
      ],
      vocab: [
        { word: '대표', hanja: '代表', hun: '代 대할 대 · 表 겉 표', meaning: '여럿을 대신하여 나서는 사람이나 것.' },
        { word: '질서', hanja: '秩序', hun: '秩 차례 질 · 序 차례 서', meaning: '여럿이 지켜야 할 차례와 규칙.' }
      ],
      question: { prompt: '사람들이 지킬 약속을 글로 남기게 된 까닭의 근거 문장을 찾아 탭하세요.', answer: 1, why: '모두가 제멋대로 행동하면 다툼이 생기고 생활이 어려워진다는 점이 법이 필요해진 까닭이에요.' },
      summarySample: '서로의 생각이 달라 다툼이 생길 수 있으므로 사람들은 함께 지킬 규칙을 글로 정해 법으로 삼는다.'
    },
    {
      id: 'lit-07', area: '사회', title: '시장에서 가격이 정해지는 방법',
      text: [
        '물건을 사고파는 시장에서 가격은 수요와 공급에 따라 달라집니다.',
        '어떤 물건을 사고 싶어 하는 사람이 많으면 수요가 커집니다.',
        '그런데 물건이 적게 나오면 공급이 모자라 가격이 오릅니다.',
        '반대로 물건이 많이 나와 남으면 가격은 내려갑니다.',
        '이처럼 수요와 공급이 균형을 이루는 곳에서 가격이 정해집니다.'
      ],
      vocab: [
        { word: '수요', hanja: '需要', hun: '需 기다릴 수 · 要 요할 요', meaning: '물건을 사고 싶어 하는 사람들의 필요.' },
        { word: '공급', hanja: '供給', hun: '供 이바지할 공 · 給 줄 급', meaning: '물건을 팔려고 내놓는 양.' },
        { word: '균형', hanja: '均衡', hun: '均 고를 균 · 衡 저울대 형', meaning: '어느 한쪽으로 기울지 않고 고르게 맞음.' }
      ],
      question: { prompt: '물건이 적게 나올 때 가격이 오르는 까닭의 근거 문장을 찾아 탭하세요.', answer: 2, why: '공급이 모자라기 때문에 가격이 오른다고 직접 말하고 있어요.' },
      summarySample: '수요와 공급에 따라 가격이 오르내리고, 둘이 균형을 이룰 때 가격이 정해진다.'
    },
    {
      id: 'lit-08', area: '과학', title: '소리는 어떻게 들릴까?',
      text: [
        '종을 치면 종 주변이 빠르게 떨리면서 소리가 납니다.',
        '이렇게 물체가 떨리는 것을 진동이라고 합니다.',
        '진동이 공기를 통해 우리 귀까지 전해지면 우리는 소리를 듣게 됩니다.',
        '진동이 크면 큰 소리가 나고, 진동이 잦으면 높은 소리가 납니다.',
        '소리는 공기뿐 아니라 물이나 쇠처럼 다른 물질을 통해서도 전해집니다.'
      ],
      vocab: [
        { word: '진동', hanja: '振動', hun: '振 떨칠 진 · 動 움직일 동', meaning: '물체가 빠르게 떨리는 움직임.' },
        { word: '공기', hanja: '空氣', hun: '空 빌 공 · 氣 기운 기', meaning: '지구를 둘러싸고 있는 눈에 보이지 않는 기체.' },
        { word: '물질', hanja: '物質', hun: '物 물건 물 · 質 바탕 질', meaning: '물건을 이루는 바탕이 되는 것.' }
      ],
      question: { prompt: '우리가 소리를 듣게 되는 까닭의 근거 문장을 찾아 탭하세요.', answer: 2, why: '진동이 공기를 통해 귀까지 전해지기 때문에 소리를 듣게 된다고 설명해요.' },
      summarySample: '물체가 진동하면 그 떨림이 공기나 다른 물질을 통해 귀에 전해져 소리를 듣는다.'
    },
    {
      id: 'lit-09', area: '과학', title: '달의 모양은 왜 바뀔까?',
      text: [
        '달은 스스로 빛을 내지 못하고 햇빛을 받아 반사해서 빛납니다.',
        '달이 지구 둘레를 돌면서 햇빛을 받는 면과 우리가 보는 면의 각도가 달라집니다.',
        '그래서 지구에서 보이는 달의 밝은 부분의 모양이 매일 조금씩 바뀝니다.',
        '달이 한 바퀴 도는 데는 약 한 달이 걸리므로, 보름달에서 다시 보름달까지도 약 한 달입니다.',
        '초승달, 반달, 보름달, 그믐달은 이렇게 만들어진 서로 다른 모습입니다.'
      ],
      vocab: [
        { word: '반사', hanja: '反射', hun: '反 돌이킬 반 · 射 쏠 사', meaning: '빛이 물체에 부딪혀 다른 방향으로 되돌아가는 것.' },
        { word: '각도', hanja: '角度', hun: '角 뿔 각 · 度 법도 도', meaning: '두 방향이 벌어진 정도.' }
      ],
      question: { prompt: '달의 모양이 바뀌는 까닭의 근거 문장을 찾아 탭하세요.', answer: 1, why: '달이 돌면서 햇빛을 받는 면과 우리가 보는 면의 각도가 달라지기 때문이에요.' },
      summarySample: '달이 지구 주위를 돌면서 햇빛을 받는 면과 우리가 보는 면의 각도가 달라져 모양이 바뀐다.'
    },
    {
      id: 'lit-10', area: '환경', title: '미세 먼지와 우리의 생활',
      text: [
        '미세 먼지는 눈에 보이지 않을 만큼 아주 작은 먼지입니다.',
        '공장과 자동차에서 나오는 연기, 봄철에 부는 바람에 섞인 흙먼지 등이 미세 먼지의 원인이 됩니다.',
        '미세 먼지는 숨을 쉴 때 폐 깊숙이 들어가 기침이나 눈의 따가움을 일으킬 수 있습니다.',
        '그래서 미세 먼지가 심한 날에는 외출을 줄이고, 실내에 들어오면 손과 얼굴을 씻는 것이 좋습니다.',
        '대중교통을 이용하고 나무를 심는 일은 미세 먼지를 줄이는 데 도움이 됩니다.'
      ],
      vocab: [
        { word: '미세 먼지', hanja: '微細 먼지', hun: '微 작을 미 · 細 가늘 세', meaning: '눈에 잘 보이지 않을 만큼 아주 작은 먼지.' },
        { word: '원인', hanja: '原因', hun: '原 근원 원 · 因 인할 인', meaning: '어떤 일이 생기게 한 까닭.' },
        { word: '대중교통', hanja: '大衆交通', hun: '大 클 대 · 衆 무리 중 · 交 사귈 교 · 通 통할 통', meaning: '여러 사람이 함께 타는 버스, 지하철 같은 교통수단.' }
      ],
      question: { prompt: '미세 먼지가 심한 날에 외출을 줄여야 하는 까닭의 근거 문장을 찾아 탭하세요.', answer: 2, why: '미세 먼지가 폐 깊숙이 들어가 기침이나 눈의 따가움을 일으킬 수 있다는 점이 까닭이에요.' },
      summarySample: '아주 작은 미세 먼지는 폐 깊숙이 들어가 아프게 할 수 있으므로 외출을 줄이고 손과 얼굴을 씻어야 한다.'
    },
    {
      id: 'lit-11', area: '과학', title: '물의 세 가지 모습',
      text: [
        '물은 온도에 따라 얼음, 물, 수증기로 모습을 바꿉니다.',
        '물이 얼면 부피가 늘어나 얼음이 물 위에 뜹니다.',
        '물을 가열하면 표면에서 수증기로 변해 공기 중으로 날아갑니다.',
        '이렇게 액체가 기체로 변하는 것을 증발이라고 합니다.',
        '반대로 수증기가 식어 물방울로 변하는 것은 응결이라고 합니다.'
      ],
      vocab: [
        { word: '증발', hanja: '蒸發', hun: '蒸 찔 증 · 發 필 발', meaning: '액체가 기체로 변하는 것.' },
        { word: '응결', hanja: '凝結', hun: '凝 엉길 응 · 結 맺을 결', meaning: '수증기가 식어 물방울로 변하는 것.' },
        { word: '가열', hanja: '加熱', hun: '加 더할 가 · 熱 더울 열', meaning: '뜨겁게 달굼.' }
      ],
      question: { prompt: '액체가 기체로 변하는 것을 무엇이라고 하는지 알려 주는 문장을 찾아 탭하세요.', answer: 3, why: '액체가 기체로 변하는 것을 증발이라고 정의한 문장이에요.' },
      summarySample: '물은 온도에 따라 얼음·물·수증기로 모습을 바꾸며, 수증기로 변하는 것은 증발, 물방울로 변하는 것은 응결이다.'
    },
    {
      id: 'lit-12', area: '사회', title: '도서관의 책은 어떻게 찾을까?',
      text: [
        '도서관에는 수많은 책이 있어서 아무렇게나 꽂아 두면 원하는 책을 찾기 어렵습니다.',
        '그래서 도서관에서는 책을 주제별로 나누고 번호를 붙여 정해진 자리에 꽂습니다.',
        '이 번호를 청구 기호라고 하며, 보통 한국십진분류법에 따라 만들어진 것입니다.',
        '책의 청구 기호는 책등에 붙은 딱지에서 확인할 수 있습니다.',
        '청구 기호를 알면 책장 앞에서 원하는 책을 빠르게 찾을 수 있습니다.'
      ],
      vocab: [
        { word: '청구 기호', hanja: '請求記號', hun: '請 청할 청 · 求 구할 구 · 記 기록할 기 · 號 이름 호', meaning: '도서관에서 책을 찾을 때 쓰는 번호.' },
        { word: '분류', hanja: '分類', hun: '分 나눌 분 · 類 무리 류', meaning: '종류에 따라 나눔.' }
      ],
      question: { prompt: '책에 번호를 붙여 정해진 자리에 꽂는 까닭의 근거 문장을 찾아 탭하세요.', answer: 0, why: '아무렇게나 꽂아 두면 원하는 책을 찾기 어렵기 때문이라고 말하고 있어요.' },
      summarySample: '책을 쉽게 찾을 수 있도록 주제별 번호인 청구 기호를 붙여 정해진 자리에 꽂아 둔다.'
    },
    {
      id: 'lit-13', area: '과학', title: '지구를 감싸는 대기',
      text: [
        '지구는 공기로 된 두꺼운 담요인 대기로 둘러싸여 있습니다.',
        '대기에는 산소와 질소가 많이 들어 있어 생물이 숨을 쉴 수 있습니다.',
        '또한 대기는 해가 뜨거울 때 뜨거운 열이 밤에 한꺼번에 빠져나가지 않도록 막아 줍니다.',
        '그래서 낮과 밤의 온도 차이가 심하지 않고 생물이 살기 좋습니다.',
        '하지만 대기 중에 오염 물질이 너무 많아지면 지구가 너무 뜨거워지는 문제가 생깁니다.'
      ],
      vocab: [
        { word: '대기', hanja: '大氣', hun: '大 클 대 · 氣 기운 기', meaning: '지구를 둘러싸고 있는 공기의 층.' },
        { word: '산소', hanja: '酸素', hun: '酸 실 산 · 素 본디 소', meaning: '생물이 숨을 쉬는 데 꼭 필요한 기체.' },
        { word: '오염', hanja: '汚染', hun: '汚 더러울 오 · 染 물들 염', meaning: '더럽혀짐.' }
      ],
      question: { prompt: '낮과 밤의 온도 차이가 심하지 않은 까닭의 근거 문장을 찾아 탭하세요.', answer: 2, why: '대기가 뜨거운 열이 밤에 한꺼번에 빠져나가지 않도록 막아 주기 때문이에요.' },
      summarySample: '대기는 숨 쉴 공기를 주고 열이 한꺼번에 빠져나가지 않게 막아 낮과 밤의 온도 차이를 줄여 준다.'
    },
    {
      id: 'lit-14', area: '생활', title: '그림자는 어떻게 생길까?',
      text: [
        '빛은 곧게 나아가며 물체를 만나면 그대로 통과하지 못하고 가려집니다.',
        '빛이 가려진 곳에는 빛이 닿지 않기 때문에 어두운 그림자가 생깁니다.',
        '해가 높이 떠 있으면 그림자가 짧고, 해가 낮게 비치면 그림자가 길어집니다.',
        '또 빛이 여러 개이면 그림자도 여러 개 생길 수 있습니다.',
        '손전등으로 손을 비춰 보면 빛의 성질을 쉽게 확인할 수 있습니다.'
      ],
      vocab: [
        { word: '통과', hanja: '通過', hun: '通 통할 통 · 過 지날 과', meaning: '어떤 곳을 지나감.' },
        { word: '성질', hanja: '性質', hun: '性 성품 성 · 質 바탕 질', meaning: '사물이 가진 바탕이 되는 특징.' },
        { word: '확인', hanja: '確認', hun: '確 확실할 확 · 認 알 인', meaning: '틀림없이 맞는지 살펴봄.' }
      ],
      question: { prompt: '그림자가 생기는 까닭의 근거 문장을 찾아 탭하세요.', answer: 1, why: '빛이 가려진 곳에는 빛이 닿지 않기 때문에 어두운 그림자가 생긴다고 했어요.' },
      summarySample: '빛은 곧게 나아가므로 물체에 가려진 곳에는 빛이 닿지 않아 어두운 그림자가 생긴다.'
    },
    {
      id: 'lit-15', area: '사회', title: '돈이 생기기 전에는 어떻게 거래했을까?',
      text: [
        '화폐가 없던 시절에는 쌀이나 소 같은 물건을 서로 바꾸며 거래했습니다.',
        '하지만 내가 가진 물건과 상대가 원하는 물건이 서로 다르면 거래가 어려웠습니다.',
        '그래서 누구나 원하는 물건을 돈으로 정해 두고, 그것으로 물건값을 치르게 되었습니다.',
        '돈은 값의 크기를 비교하기 쉽고 보관하거나 옮기기도 편리합니다.',
        '오늘날에는 종이돈뿐 아니라 카드와 휴대 전화로도 값을 치릅니다.'
      ],
      vocab: [
        { word: '화폐', hanja: '貨幣', hun: '貨 재물 화 · 幣 비단 폐', meaning: '물건의 값으로 쓰는 돈.' },
        { word: '거래', hanja: '去來', hun: '去 갈 거 · 來 올 래', meaning: '물건이나 돈을 서로 주고받음.' },
        { word: '편리', hanja: '便利', hun: '便 편할 편 · 利 이로울 리', meaning: '쓰기 쉽고 좋음.' }
      ],
      question: { prompt: '돈이 생기게 된 까닭의 근거 문장을 찾아 탭하세요.', answer: 1, why: '서로 원하는 물건이 다르면 거래가 어려웠기 때문에 돈이 생겼다고 설명해요.' },
      summarySample: '물건을 서로 바꾸는 거래가 어려워서 누구나 원하는 돈을 정해 값으로 쓰게 되었다.'
    },
    {
      id: 'lit-16', area: '과학', title: '낮과 밤은 왜 생길까?',
      text: [
        '지구는 하루에 한 번 제자리에서 둥글게 돌고 있습니다.',
        '이렇게 스스로 도는 것을 자전이라고 합니다.',
        '지구는 둥글기 때문에 햇빛이 비치는 쪽과 비치지 않는 쪽이 생깁니다.',
        '자전하면서 햇빛을 받는 쪽은 낮이 되고, 반대쪽은 밤이 됩니다.',
        '그래서 낮과 밤이 하루를 주기로 계속 번갈아 나타납니다.'
      ],
      vocab: [
        { word: '자전', hanja: '自轉', hun: '自 스스로 자 · 轉 구를 전', meaning: '지구 따위가 스스로 도는 것.' },
        { word: '반대', hanja: '反對', hun: '反 돌이킬 반 · 對 대할 대', meaning: '서로 맞서 있는 다른 쪽.' },
        { word: '주기', hanja: '週期', hun: '週 돌 주 · 期 기약할 기', meaning: '같은 일이 되풀이되는 일정한 시간.' }
      ],
      question: { prompt: '햇빛을 받는 쪽은 낮이 되고 반대쪽은 밤이 되는 까닭을 직접 말한 문장을 찾아 탭하세요.', answer: 3, why: '지구가 자전하면서 햇빛을 받는 쪽은 낮, 반대쪽은 밤이 된다고 직접 설명해요.' },
      summarySample: '둥근 지구가 자전하기 때문에 햇빛을 받는 쪽은 낮, 받지 않는 쪽은 밤이 되어 낮과 밤이 번갈아 든다.'
    },
    {
      id: 'lit-17', area: '과학', title: '사람과 식물이 숨 쉬는 방법',
      text: [
        '사람과 동물은 숨을 쉴 때 산소를 들이마시고 이산화 탄소를 내보냅니다.',
        '사람과 반대로 식물은 낮에 이산화 탄소를 받아들여 산소를 내놓습니다.',
        '식물이 이렇게 하는 데에는 햇빛이 꼭 필요합니다.',
        '그래서 낮에는 공기 속 산소가 줄어들지 않고 유지됩니다.',
        '숲을 많이 심고 지키는 일은 사람과 동물이 숨 쉴 공기를 지키는 일입니다.'
      ],
      vocab: [
        { word: '이산화 탄소', hanja: '二酸化炭素', hun: '二 두 이 · 酸 실 산 · 化 될 화 · 炭 숯 탄 · 素 본디 소', meaning: '숨을 내쉬거나 불을 태울 때 나오는 기체.' },
        { word: '유지', hanja: '維持', hun: '維 벼리 유 · 持 가질 지', meaning: '그대로 계속 지니고 감.' },
        { word: '산소', hanja: '酸素', hun: '酸 실 산 · 素 본디 소', meaning: '생물이 숨을 쉬는 데 꼭 필요한 기체.' }
      ],
      question: { prompt: '사람과 동물이 숨 쉴 때 하는 일을 말한 문장을 찾아 탭하세요.', answer: 0, why: '산소를 들이마시고 이산화 탄소를 내보낸다고 한 첫 문장이에요.' },
      summarySample: '사람과 동물이 산소를 쓰고 이산화 탄소를 내보내면, 식물은 햇빛을 이용해 산소를 내놓아 공기가 유지된다.'
    },
    {
      id: 'lit-18', area: '지식', title: '한글은 왜 만들어졌을까?',
      text: [
        '옛날에는 한자를 빌려 우리말을 적었는데, 배우기 어려워 글을 아는 사람이 적었습니다.',
        '세종대왕은 백성이 어려운 글자를 배우지 못해 답답해하는 모습을 보고 새 글자를 만들기로 마음먹었습니다.',
        '1443년에 만들어진 훈민정음은 소리의 원리를 바탕으로 누구나 쉽게 배울 수 있도록 만들어졌습니다.',
        '한글은 자음과 모음을 조합해 수많은 소리를 모두 적을 수 있습니다.',
        '그래서 오늘날에도 사람들은 한글로 생각과 감정을 자유롭게 나눕니다.'
      ],
      vocab: [
        { word: '훈민정음', hanja: '訓民正音', hun: '訓 가르칠 훈 · 民 백성 민 · 正 바를 정 · 音 소리 음', meaning: '한글의 본래 이름. 백성을 가르치는 바른 소리라는 뜻.' },
        { word: '원리', hanja: '原理', hun: '原 근원 원 · 理 다스릴 리', meaning: '일이 이루어지는 바탕이 되는 이치.' },
        { word: '조합', hanja: '組合', hun: '組 짤 조 · 合 합할 합', meaning: '여러 부분을 모아 하나로 만듦.' }
      ],
      question: { prompt: '세종대왕이 새 글자를 만들기로 마음먹은 까닭의 근거 문장을 찾아 탭하세요.', answer: 1, why: '백성이 어려운 글자를 배우지 못해 답답해하는 모습을 보았기 때문이라고 말해요.' },
      summarySample: '어려운 한자 대신 누구나 쉽게 배울 수 있도록 소리의 원리를 바탕으로 1443년에 훈민정음, 곧 한글을 만들었다.'
    },
    {
      id: 'lit-19', area: '사회', title: '민주주의와 선거',
      text: [
        '학교에서도 반장을 뽑을 때처럼, 여럿이 함께 결정해야 할 일이 많습니다.',
        '이때 의견이 다른 사람들의 생각을 모두 들어 보는 것이 중요합니다.',
        '그리고 투표로 다수의 의견을 정하되, 적은 수의 의견도 존중해야 합니다.',
        '우리나라는 국민이 직접 대통령이나 국회 의원을 뽑는 민주 국가입니다.',
        '이렇게 국민이 대표를 뽑는 일을 선거라고 합니다.'
      ],
      vocab: [
        { word: '민주', hanja: '民主', hun: '民 백성 민 · 主 주인 주', meaning: '국민이 나라의 주인이 되는 것.' },
        { word: '선거', hanja: '選擧', hun: '選 가릴 선 · 擧 들 거', meaning: '여럿 가운데 대표를 뽑는 일.' },
        { word: '존중', hanja: '尊重', hun: '尊 높을 존 · 重 무거울 중', meaning: '소중하게 여기고 높여 줌.' }
      ],
      question: { prompt: '투표로 의견을 정할 때 꼭 지켜야 할 태도를 말한 문장을 찾아 탭하세요.', answer: 2, why: '다수의 의견으로 정하되 적은 수의 의견도 존중해야 한다고 했어요.' },
      summarySample: '여럿이 함께 결정할 때는 여러 의견을 듣고 투표로 정하되, 적은 의견도 존중하는 것이 민주주의이다.'
    },
    {
      id: 'lit-20', area: '과학', title: '로켓은 어떻게 하늘로 올라갈까?',
      text: [
        '풍선에 바람을 넣었다가 손을 떼면 풍선은 바람이 나가는 반대쪽으로 날아갑니다.',
        '로켓도 이와 같은 원리로 위로 올라갑니다.',
        '로켓은 아래쪽으로 뜨거운 가스를 강하게 뿜어내며 그 반대 방향인 위로 힘을 받습니다.',
        '로켓에는 무거운 연료를 많이 실어야 해서 대부분의 부피가 연료 통으로 되어 있습니다.',
        '그래서 로켓은 우주로 가면서 연료를 조금씩 다 쓰고 가벼워집니다.'
      ],
      vocab: [
        { word: '원리', hanja: '原理', hun: '原 근원 원 · 理 다스릴 리', meaning: '일이 이루어지는 바탕이 되는 이치.' },
        { word: '반대', hanja: '反對', hun: '反 돌이킬 반 · 對 대할 대', meaning: '서로 맞서 있는 다른 쪽.' },
        { word: '연료', hanja: '燃料', hun: '燃 탈 연 · 料 헤아릴 료', meaning: '불을 태워 힘을 얻는 데 쓰는 물질.' }
      ],
      question: { prompt: '로켓이 위로 올라가는 까닭의 근거 문장을 찾아 탭하세요.', answer: 2, why: '아래로 가스를 뿜어내며 그 반대 방향으로 힘을 받는다는 문장이 까닭을 설명해요.' },
      summarySample: '로켓은 아래쪽으로 뜨거운 가스를 뿜으면서 그 반대 방향으로 힘을 받아 위로 올라간다.'
    }
  ];

  /* ─────────────────────────────────────────────
     🕵️ 문장 탐정 — 어색한 문장을 게임처럼 고치며 문장 감각을 익히는 사건 파일
     사건 파일 6개 × 5문제(유형 3가지) = 30문제
       · find : 어색한 조각 찾기 & 고치기 — segments 중 wrong 번째를 터치한 뒤 options에서 자연스러운 말 고르기
       · fill : 조사·단어 짝꿍 맞추기 — text의 {0}, {1} 빈칸에 blanks[i].choices 중 answer 끼워 넣기
       · read : 소리 내어 읽고 다듬어 보기 — before(어색한 글)를 읽고 after(다듬은 글)와 비교하기
  ───────────────────────────────────────────── */
  var DETECTIVE_SETS = [
    {
      id: 'case-1', num: 1, title: '감기 기운', sub: '감기·몸에 관한 문장',
      items: [
        {
          id: 'c1-q1', type: 'find', topic: '감기',
          segments: ['나는 지금', '이 코를 마시고 있다.'], wrong: 1,
          options: [
            { text: '이 코를 마시고 있다.', ok: false },
            { text: '콧물을 훌쩍이고 있다.', ok: true },
            { text: '코를 한 잔 마시고 있다.', ok: false }
          ],
          explain: '마시는 건 물이나 주스예요. 흐르는 콧물은 ‘콧물을 훌쩍이다’나 ‘콧물을 들이마시다’라고 해요!',
          hint: '‘마시다’는 음료에 쓰는 말이에요. 코에서 흐르는 건 뭐라고 할까요?'
        },
        {
          id: 'c1-q2', type: 'fill', topic: '감기',
          text: '나는 감기{0} 걸려서 코{1} 막혔다.',
          blanks: [
            { choices: ['에', '에서', '를'], answer: '에' },
            { choices: ['를', '가', '에'], answer: '가' }
          ],
          natural: '나는 감기에 걸려서 코가 막혔다.',
          explain: '‘감기에 걸리다’, ‘코가 막히다’처럼 늘 붙어 다니는 짝꿍을 기억해요!',
          hint: '‘감기__ 걸리다’, ‘코__ 막히다’ — 소리 내어 말해 보면 자연스러운 쪽이 들려요.'
        },
        {
          id: 'c1-q3', type: 'find', topic: '감기',
          segments: ['감기에 걸리면', '코에 막힌 적도 흔하다.'], wrong: 1,
          options: [
            { text: '코에 막힌 적도 흔하다.', ok: false },
            { text: '코가 막히기도 한다.', ok: true },
            { text: '코에 막힌 적도 있다.', ok: false }
          ],
          explain: '‘코’ 뒤에는 ‘에’보다 ‘가’가 어울려요. ‘~하기도 한다’라고 하면 이야기하듯 부드러워요!',
          hint: '‘코’ 뒤에 어떤 조사가 와야 할까요? ‘흔하다’도 조금 딱딱하게 들려요.'
        },
        {
          id: 'c1-q4', type: 'fill', topic: '감기',
          text: '약을 {0} 따뜻한 물을 한 잔 {1}.',
          blanks: [
            { choices: ['마시고', '먹고', '타고'], answer: '먹고' },
            { choices: ['마셨다', '먹었다', '샀다'], answer: '마셨다' }
          ],
          natural: '약을 먹고 따뜻한 물을 한 잔 마셨다.',
          explain: '약은 ‘먹다’, 물은 ‘마시다’ — 짝꿍을 바꿔 쓰면 어색해져요!',
          hint: '약은 ‘먹고’, 물은 ‘마시고’ — 입으로 하는 건 같아도 쓰는 말이 달라요.'
        },
        {
          id: 'c1-q5', type: 'read', topic: '감기', title: '콧물 나는 날',
          before: [
            '나는 지금 괴로움에 시달리고 이 코를 마시고 있다.',
            '코에 막힌 적도 흔하다.',
            '기침 때문에 숨이 막힐 수도 있다.'
          ],
          after: [
            '나는 지금 콧물이 나서 괴롭다.',
            '코가 막히기도 한다.',
            '기침이 심하면 숨이 막히기도 한다.'
          ],
          points: [
            '‘코를 마시다’가 아니라 ‘콧물이 나다’라고 해요.',
            '‘코에 막힌’이 아니라 ‘코가 막힌’이 맞아요.',
            '‘~할 수도 있다’는 설명서 말투예요. ‘~하기도 한다’가 이야기처럼 자연스러워요.'
          ]
        }
      ]
    },
    {
      id: 'case-2', num: 2, title: '학교 가는 길', sub: '학교·아침에 관한 문장',
      items: [
        {
          id: 'c2-q1', type: 'find', topic: '학교',
          segments: ['나는 숙제를 하기 위해', '책상에 앉아지고 있다.'], wrong: 1,
          options: [
            { text: '책상에 앉아져 있다.', ok: false },
            { text: '책상에 앉았다.', ok: true },
            { text: '책상에 앉아지고 있다.', ok: false }
          ],
          explain: '‘앉다’는 내가 스스로 하는 동작이에요. ‘앉아지다’가 아니라 ‘앉았다’라고 해요!',
          hint: '‘~아지다’는 저절로 그렇게 될 때 쓰는 말이에요. 숙제하려고 앉은 건 내가 한 일이에요.'
        },
        {
          id: 'c2-q2', type: 'fill', topic: '학교',
          text: '학교{0} 도착하니까 친구{1} 나를 반겨 주었다.',
          blanks: [
            { choices: ['에서', '에', '를'], answer: '에' },
            { choices: ['를', '가', '에'], answer: '가' }
          ],
          natural: '학교에 도착하니까 친구가 나를 반겨 주었다.',
          explain: '도착하는 곳은 ‘학교에’, 반겨 주는 사람은 ‘친구가’ — ‘에’와 ‘가’가 알맞아요!',
          hint: '‘도착하다’ 앞에는 ‘에’, ‘반겨 주다’ 앞 사람에게는 ‘가’를 써요.'
        },
        {
          id: 'c2-q3', type: 'find', topic: '비',
          segments: ['아침부터 비가 와서', '우산을 쓰였다.'], wrong: 1,
          options: [
            { text: '우산을 씌웠다.', ok: false },
            { text: '우산을 썼다.', ok: true },
            { text: '우산을 쓰였다.', ok: false }
          ],
          explain: '‘쓰였다’는 다른 사람이 나에게 씌워 준 느낌이에요. 내가 직접 쓸 때는 ‘우산을 썼다’라고 해요!',
          hint: '우산을 쓴 건 나예요. ‘~였다’ 말고 내가 한 일로 말해 볼까요?'
        },
        {
          id: 'c2-q4', type: 'fill', topic: '친구',
          text: '아침에 친구{0} 전화를 걸고, 친구{1} 함께 학교에 갔다.',
          blanks: [
            { choices: ['와', '에게', '를'], answer: '에게' },
            { choices: ['에게', '와', '를'], answer: '와' }
          ],
          natural: '아침에 친구에게 전화를 걸고, 친구와 함께 학교에 갔다.',
          explain: '누구에게 하는 일은 ‘에게’, 같이 하는 일은 ‘와/과’를 써요!',
          hint: '전화는 ‘에게’ 거는 거고, 같이 가는 건 ‘와’ 함께예요.'
        },
        {
          id: 'c2-q5', type: 'read', topic: '학교', title: '늦잠 잔 아침',
          before: [
            '아침에 늦잠을 자는 바람에 학교에 늦어지고 있다.',
            '나는 서둘러 옷을 입고 집에서 뛰어나오게 되었다.',
            '그런데 신발을 신은 적이 없다는 사실을 기억하였다.'
          ],
          after: [
            '아침에 늦잠을 자는 바람에 학교에 지각할 뻔했다.',
            '나는 서둘러 옷을 입고 집에서 뛰어나왔다.',
            '그런데 아직 신발을 신지 않은 것을 깨달았다.'
          ],
          points: [
            '‘늦어지고 있다’보다 ‘지각할 뻔했다’가 일어난 일을 생생하게 말해요.',
            '‘뛰어나오게 되었다’는 설명서 말투예요. ‘뛰어나왔다’라고 해요.',
            '‘신은 적이 없다는 사실을 기억하였다’보다 ‘아직 신지 않은 것을 깨달았다’가 자연스러워요.'
          ]
        }
      ]
    },
    {
      id: 'case-3', num: 3, title: '급식 시간', sub: '급식·음식에 관한 문장',
      items: [
        {
          id: 'c3-q1', type: 'find', topic: '급식',
          segments: ['나는 급식실에서', '국을 마시고 밥을 먹었다.'], wrong: 1,
          options: [
            { text: '국을 마시고 밥을 먹었다.', ok: false },
            { text: '국을 마시고 밥을 마셨다.', ok: false },
            { text: '국과 밥을 먹었다.', ok: true }
          ],
          explain: '국은 ‘마시다’보다 ‘먹다’라고 해요. 숟가락으로 떠먹는 건 ‘먹다’예요!',
          hint: '국물을 한입 떠먹는 거예요. ‘마시다’ 말고 어떤 말이 어울릴까요?'
        },
        {
          id: 'c3-q2', type: 'fill', topic: '급식',
          text: '오늘 급식{0} 맛있는 카레라이스{1} 나왔다.',
          blanks: [
            { choices: ['이', '은', '을'], answer: '은' },
            { choices: ['가', '를', '에'], answer: '가' }
          ],
          natural: '오늘 급식은 맛있는 카레라이스가 나왔다.',
          explain: '‘급식은’은 무엇에 대해 말할 때, ‘카레라이스가’는 나온 것을 말할 때 써요!',
          hint: '‘오늘 급식__’ 하고 주제를 꺼내고, ‘카레라이스__ 나왔다’ 하고 알려 주는 말이에요.'
        },
        {
          id: 'c3-q3', type: 'find', topic: '급식',
          segments: ['나는 오늘 급식으로', '카레라이스를 먹기를 원한다.'], wrong: 1,
          options: [
            { text: '카레라이스를 먹기를 바래고 있다.', ok: false },
            { text: '카레라이스를 먹기를 원한다.', ok: false },
            { text: '카레라이스를 먹고 싶다.', ok: true }
          ],
          explain: '‘~하기를 원한다’는 번역책 말투예요. 내 마음은 ‘먹고 싶다’라고 간단히 말해요!',
          hint: '내가 바라는 마음은 ‘~고 싶다’로 짧게 말할 수 있어요.'
        },
        {
          id: 'c3-q4', type: 'fill', topic: '급식',
          text: '나는 국{0} 숟가락으로 먹고, 반찬{1} 젓가락으로 집는다.',
          blanks: [
            { choices: ['을', '은', '이'], answer: '은' },
            { choices: ['이', '을', '은'], answer: '은' }
          ],
          natural: '나는 국은 숟가락으로 먹고, 반찬은 젓가락으로 집는다.',
          explain: '짝을 지어 비교할 때는 ‘국은 … 반찬은 …’처럼 ‘은/는’을 써요!',
          hint: '‘국’과 ‘반찬’을 나란히 놓고 비교하고 있어요. 비교할 때 쓰는 조사는 뭘까요?'
        },
        {
          id: 'c3-q5', type: 'read', topic: '급식', title: '급식실 풍경',
          before: [
            '점심시간이 되면 학생들이 급식실에 모여지고 있다.',
            '나는 식판을 받아 자리에 앉았는데 국에서 김이 나오는 것이 보였다.',
            '친구와 나는 오늘 메뉴를 먹기로 결정하였다.'
          ],
          after: [
            '점심시간이 되면 학생들이 급식실에 모인다.',
            '나는 식판을 받아 자리에 앉았는데 국에서 김이 모락모락 났다.',
            '친구와 나는 오늘 메뉴를 먹기로 했다.'
          ],
          points: [
            '‘모여지다’가 아니라 ‘모이다’라고 해요. 스스로 모이는 거니까요!',
            '‘김이 나오는 것이 보였다’보다 ‘김이 났다’가 간단하고 자연스러워요.',
            '‘결정하였다’보다 ‘했다’가 일기에는 자연스러워요.'
          ]
        }
      ]
    },
    {
      id: 'case-4', num: 4, title: '운동장에서', sub: '운동·놀이에 관한 문장',
      items: [
        {
          id: 'c4-q1', type: 'find', topic: '운동',
          segments: ['나는 공을 찼더니', '골대에 들어갔다.'], wrong: 1,
          options: [
            { text: '골대가 들어갔다.', ok: false },
            { text: '공이 골대에 들어갔다.', ok: true },
            { text: '골대에 들어갔다.', ok: false }
          ],
          explain: '골대에 들어간 건 ‘나’가 아니라 ‘공’이에요. ‘공이 골대에 들어갔다’라고 해야 해요!',
          hint: '들어간 게 무엇인지 한번 생각해 보세요. 골대가 아니라 공이에요.'
        },
        {
          id: 'c4-q2', type: 'fill', topic: '운동',
          text: '운동장{0} 친구들과 공을 찼다. 공은 우리 편 골대{1} 들어갔다.',
          blanks: [
            { choices: ['에', '에서', '를'], answer: '에서' },
            { choices: ['에서', '에', '으로'], answer: '에' }
          ],
          natural: '운동장에서 친구들과 공을 찼다. 공은 우리 편 골대에 들어갔다.',
          explain: '활동하는 곳은 ‘에서’, 들어간 자리는 ‘에’를 써요!',
          hint: '‘운동장__ 공을 찼다’는 활동한 곳, ‘골대__ 들어갔다’는 들어간 곳이에요.'
        },
        {
          id: 'c4-q3', type: 'find', topic: '운동',
          segments: ['나는', '줄넘기를 잘할 수 있게 되고 싶다.'], wrong: 1,
          options: [
            { text: '줄넘기를 잘하게 되고 싶어지고 있다.', ok: false },
            { text: '줄넘기를 잘할 수 있게 되고 싶다.', ok: false },
            { text: '줄넘기를 잘하고 싶다.', ok: true }
          ],
          explain: '‘~할 수 있게 되고 싶다’는 말이 너무 길어요. ‘잘하고 싶다’라고 하면 딱 자연스러워요!',
          hint: '바라는 마음은 ‘~고 싶다’로 짧게 말해요.'
        },
        {
          id: 'c4-q4', type: 'fill', topic: '운동',
          text: '나는 선생님{0} 칭찬을 듣고, 친구{1} 힘차게 손뼉을 마주쳤다.',
          blanks: [
            { choices: ['에게', '께', '와'], answer: '께' },
            { choices: ['에게', '와', '을'], answer: '와' }
          ],
          natural: '나는 선생님께 칭찬을 듣고, 친구와 힘차게 손뼉을 마주쳤다.',
          explain: '높여야 하는 어른에게는 ‘에게’보다 ‘께’를 써요. 같이 하는 일은 ‘와/과’예요!',
          hint: '선생님은 높여 말해야 해요. 친구와 같이 한 일에는 ‘와’를 써요.'
        },
        {
          id: 'c4-q5', type: 'read', topic: '운동', title: '이어달리기',
          before: [
            '오늘 이어달리기에서 나는 마지막 주자로 뽑히게 되었다.',
            '바통을 받자마자 나는 힘을 내서 달려졌다.',
            '우리 팀은 결국 일등을 먹었다.'
          ],
          after: [
            '오늘 이어달리기에서 나는 마지막 주자가 되었다.',
            '바통을 받자마자 나는 힘껏 달렸다.',
            '우리 팀은 결국 1등을 차지했다.'
          ],
          points: [
            '‘뽑히게 되었다’는 설명서 말투예요. ‘마지막 주자가 되었다’라고 해요.',
            '‘달려졌다’가 아니라 ‘달렸다’라고 해요. 내가 직접 달린 거니까요!',
            '‘1등을 먹다’보다 ‘1등을 차지했다’가 자연스러워요.'
          ]
        }
      ]
    },
    {
      id: 'case-5', num: 5, title: '책 읽는 날', sub: '책·도서관에 관한 문장',
      items: [
        {
          id: 'c5-q1', type: 'find', topic: '책',
          segments: ['주인공은 위험에 빠진 친구를', '구출하였다.'], wrong: 1,
          options: [
            { text: '구출하였다.', ok: false },
            { text: '구출을 하였다.', ok: false },
            { text: '구해 냈다.', ok: true }
          ],
          explain: '‘구출하였다’는 뉴스 말투예요. 이야기에서는 ‘구해 냈다’가 자연스러워요!',
          hint: '어려운 한자어 말고, 이야기할 때 쓰는 쉬운 말로 바꿔 볼까요?'
        },
        {
          id: 'c5-q2', type: 'fill', topic: '책',
          text: '도서관{0} 책을 빌리면 집{1} 가지고 가서 읽어야 한다.',
          blanks: [
            { choices: ['에', '에서', '을'], answer: '에서' },
            { choices: ['에', '으로', '에서'], answer: '으로' }
          ],
          natural: '도서관에서 책을 빌리면 집으로 가지고 가서 읽어야 한다.',
          explain: '책을 빌리는 곳은 ‘에서’, 가져가는 곳은 ‘으로’를 써요!',
          hint: '빌리는 곳은 도서관 ‘에서’, 가져가는 곳은 집 ‘으로’예요.'
        },
        {
          id: 'c5-q3', type: 'find', topic: '책',
          segments: ['나는 이 책이 너무 재미있어서', '단숨에 읽어버리게 되었다.'], wrong: 1,
          options: [
            { text: '단숨에 읽어지게 되었다.', ok: false },
            { text: '단숨에 다 읽어 버렸다.', ok: true },
            { text: '단숨에 읽어버리게 되었다.', ok: false }
          ],
          explain: '‘~게 되었다’는 어쩔 수 없이 그렇게 됐다는 느낌이에요. 내가 읽은 거니까 ‘다 읽어 버렸다’라고 해요!',
          hint: '‘읽어버리게 되었다’는 말이 겹쳐요. ‘다 읽어 버렸다’처럼 짧게 말해요.'
        },
        {
          id: 'c5-q4', type: 'fill', topic: '책',
          text: '도서관에는 재미있는 책{0} 많다. 나{1} 그중에서 동물 책을 골랐다.',
          blanks: [
            { choices: ['이', '을', '은'], answer: '이' },
            { choices: ['가', '는', '를'], answer: '는' }
          ],
          natural: '도서관에는 재미있는 책이 많다. 나는 그중에서 동물 책을 골랐다.',
          explain: '‘책이 많다’처럼 새로운 것을 알려 줄 때는 ‘이/가’, ‘나는’처럼 내 이야기를 할 때는 ‘은/는’을 써요!',
          hint: '‘책__ 많다’는 알려 주는 말, ‘나__ 골랐다’는 내 이야기예요.'
        },
        {
          id: 'c5-q5', type: 'read', topic: '책', title: '도서관에서',
          before: [
            '토요일 아침, 나는 도서관에 가게 되었다.',
            '서가 앞에서 나는 어떤 책을 고를지 고민을 하였다.',
            '그때 표지가 예쁜 동물 백과사전이 나의 눈에 들어오게 되었다.'
          ],
          after: [
            '토요일 아침, 나는 도서관에 갔다.',
            '서가 앞에서 나는 어떤 책을 고를지 한참 고민했다.',
            '그때 표지가 예쁜 동물 백과사전이 눈에 들어왔다.'
          ],
          points: [
            '‘가게 되었다’보다 ‘갔다’가 간단하고 자연스러워요.',
            '‘고민을 하였다’보다 ‘고민했다’라고 해요.',
            '‘나의 눈에 들어오게 되었다’보다 ‘눈에 들어왔다’라고 해요.'
          ]
        }
      ]
    },
    {
      id: 'case-6', num: 6, title: '비 오는 날', sub: '날씨·계절에 관한 문장',
      items: [
        {
          id: 'c6-q1', type: 'find', topic: '날씨',
          segments: ['비가 온다는 이유로', '체육 시간이 취소되었다.'], wrong: 0,
          options: [
            { text: '비가 오기 때문에 이유로', ok: false },
            { text: '비가 와서', ok: true },
            { text: '비가 온다는 이유로', ok: false }
          ],
          explain: '‘~다는 이유로’는 보고서 말투예요. ‘비가 와서’처럼 짧게 말하면 자연스러워요!',
          hint: '‘이유로’를 빼고 ‘비가 와서’처럼 간단히 말할 수 있어요.'
        },
        {
          id: 'c6-q2', type: 'fill', topic: '날씨',
          text: '비가 올 때는 우산{0} 챙기고, 물웅덩이{1} 들어가지 않아요.',
          blanks: [
            { choices: ['을', '이', '에'], answer: '을' },
            { choices: ['에서', '에', '를'], answer: '에' }
          ],
          natural: '비가 올 때는 우산을 챙기고, 물웅덩이에 들어가지 않아요.',
          explain: '챙기는 건 ‘우산을’, 들어가는 곳은 ‘물웅덩이에’ — ‘을’과 ‘에’가 짝꿍이에요!',
          hint: '‘우산__ 챙기고’는 무엇을, ‘물웅덩이__ 들어가지’는 어디에예요.'
        },
        {
          id: 'c6-q3', type: 'find', topic: '날씨',
          segments: ['나는 비를 맞아서', '옷이 흠뻑 젖어버리게 되었다.'], wrong: 1,
          options: [
            { text: '옷이 흠뻑 젖어지게 되었다.', ok: false },
            { text: '옷이 흠뻑 젖고 말았다.', ok: true },
            { text: '옷이 흠뻑 젖어버리게 되었다.', ok: false }
          ],
          explain: '‘젖어버리게 되었다’는 말이 겹쳐요. ‘옷이 흠뻑 젖었다’나 ‘젖고 말았다’라고 해요!',
          hint: '‘버리다’와 ‘게 되었다’가 한꺼번에 쓰여서 길어졌어요. 하나만 남겨 보세요.'
        },
        {
          id: 'c6-q4', type: 'fill', topic: '날씨',
          text: '친구{0} 우산을 같이 쓰고, 비가 그친 뒤{1} 집으로 돌아왔다.',
          blanks: [
            { choices: ['에게', '와', '를'], answer: '와' },
            { choices: ['에서', '에', '으로'], answer: '에' }
          ],
          natural: '친구와 우산을 같이 쓰고, 비가 그친 뒤에 집으로 돌아왔다.',
          explain: '같이 하는 사람은 ‘와/과’, 때를 나타내는 말 뒤에는 ‘에’를 써요!',
          hint: '친구__ 같이, 그친 뒤__ — 함께하는 사람과 때를 나타내는 조사예요.'
        },
        {
          id: 'c6-q5', type: 'read', topic: '날씨', title: '비 오는 날의 소리',
          before: [
            '창밖을 보니 비가 내리고 있는 것이 보였다.',
            '빗방울이 지붕에 부딪치면서 소리를 내게 되었다.',
            '나는 우산을 쓰고 집으로 향하게 되었다.'
          ],
          after: [
            '창밖을 보니 비가 내리고 있었다.',
            '빗방울이 지붕에 부딪치며 또각또각 소리를 냈다.',
            '나는 우산을 쓰고 집으로 걸어갔다.'
          ],
          points: [
            '‘내리고 있는 것이 보였다’보다 ‘내리고 있었다’라고 해요.',
            '‘소리를 내게 되었다’보다 ‘소리를 냈다’가 생생해요.',
            '‘향하게 되었다’보다 ‘걸어갔다’가 자연스러워요.'
          ]
        }
      ]
    }
  ];

  window.STUDIO_DATA = {
    makeGuideKit: makeGuideKit,
    DRAW_STAGES: DRAW_STAGES,
    HAND_STAGES: HAND_STAGES,
    HAND_CHECKLIST: HAND_CHECKLIST,
    GRID_TYPES: GRID_TYPES,
    buildHandRows: buildHandRows,
    drawHandSheet: drawHandSheet,
    WRITE_STAGES: WRITE_STAGES,
    WRITE_TOPICS: WRITE_TOPICS,
    LIT_PASSAGES: LIT_PASSAGES,
    DETECTIVE_SETS: DETECTIVE_SETS
  };
})();
