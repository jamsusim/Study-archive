/* 기초 표현 스튜디오 — 손가락·애플펜슬 드로잉 보드
   가이드 캔버스(아래) + 그리기 캔버스(위) 두 겹으로 동작합니다.
   선은 정규화 좌표(0~1)로 저장해 화면 크기가 바뀌어도 그대로 다시 그려집니다. */
(function () {
  'use strict';

  function SketchBoard(opts) {
    this.wrap = opts.wrap;
    this.guide = opts.guideCanvas;
    this.canvas = opts.drawCanvas;
    this.gctx = this.guide.getContext('2d');
    this.ctx = this.canvas.getContext('2d');
    this.strokes = [];
    this.current = null;
    this.activeId = null;
    this.penId = null;
    this.tool = 'pen';
    this.color = '#2B2B2E';
    this.size = 10;
    this.eraserMult = 3;
    this.guideFn = null;
    this.guideOn = true;
    this.guideAlpha = 1;
    this.emptyHint = opts.emptyHint || null;
    this.onChange = opts.onChange || function () {};
    this.onStrokeEnd = opts.onStrokeEnd || function () {};
    this.onUndoAvailability = opts.onUndoAvailability || function () {};
    this.W = 0; this.H = 0; this.cssW = 0; this.cssH = 0;
    this._bind();
    var self = this;
    this._ro = (typeof ResizeObserver !== 'undefined') ? new ResizeObserver(function () { self.resize(); }) : null;
    if (this._ro) this._ro.observe(this.wrap);
    window.addEventListener('resize', function () { self.resize(); });
    this.resize();
  }

  SketchBoard.prototype._bind = function () {
    var self = this;
    var c = this.canvas;
    c.style.touchAction = 'none';
    c.addEventListener('pointerdown', function (e) { self._down(e); });
    c.addEventListener('pointermove', function (e) { self._move(e); });
    c.addEventListener('pointerup', function (e) { self._up(e); });
    c.addEventListener('pointercancel', function (e) { self._up(e); });
    c.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (t) {
      c.addEventListener(t, function (e) { e.preventDefault(); }, { passive: false });
    });
  };

  SketchBoard.prototype.resize = function () {
    var r = this.wrap.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var W = Math.max(2, Math.round(r.width * dpr));
    var H = Math.max(2, Math.round(r.height * dpr));
    if (W === this.W && H === this.H) return;
    this.W = W; this.H = H; this.cssW = r.width; this.cssH = r.height;
    this.canvas.width = W; this.canvas.height = H;
    this.guide.width = W; this.guide.height = H;
    this.redrawAll();
    this.drawGuideNow();
  };

  SketchBoard.prototype.setGuide = function (fn, alpha, on) {
    this.guideFn = fn || null;
    if (alpha != null) this.guideAlpha = alpha;
    if (on != null) this.guideOn = on;
    this.drawGuideNow();
  };

  SketchBoard.prototype.setGuideOn = function (on) {
    this.guideOn = !!on;
    if (this.guide) this.guide.style.visibility = this.guideOn ? 'visible' : 'hidden';
  };

  SketchBoard.prototype.drawGuideNow = function () {
    var g = this.gctx;
    if (!this.W) return;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    if (this.guideFn) {
      try { this.guideFn(g, this.W, this.H); } catch (err) { /* 가이드 오류가 그림을 막지 않게 */ }
    }
    g.restore();
  };

  SketchBoard.prototype._pt = function (e) {
    var r = this.canvas.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
    };
  };

  SketchBoard.prototype._down = function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.activeId !== null) return;
    if (e.pointerType === 'touch' && this.penId !== null) return; // 애플펜슬 사용 중 손바닥 무시
    if (e.pointerType === 'pen') this.penId = e.pointerId;
    e.preventDefault();
    this.activeId = e.pointerId;
    try { this.canvas.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    var pt = this._pt(e);
    this.current = { tool: this.tool, color: this.color, size: this.size, points: [pt] };
    this._drawDot(this.current);
    if (this.emptyHint) this.emptyHint.classList.add('is-hidden');
    this.onChange();
  };

  SketchBoard.prototype._move = function (e) {
    if (e.pointerId !== this.activeId || !this.current) return;
    e.preventDefault();
    var list = null;
    try { if (typeof e.getCoalescedEvents === 'function') list = e.getCoalescedEvents(); } catch (err) { list = null; }
    if (!list || !list.length) list = [e];
    var changed = false;
    for (var i = 0; i < list.length; i++) {
      var ev = list[i];
      var pt = this._pt(ev.clientX != null ? ev : e);
      var pts = this.current.points;
      var last = pts[pts.length - 1];
      var dx = (pt.x - last.x) * this.W, dy = (pt.y - last.y) * this.H;
      if (dx * dx + dy * dy < 1.4) continue;
      pts.push(pt);
      this._drawLiveSegment(this.current, last, pt);
      changed = true;
    }
    if (changed) this.onChange();
  };

  SketchBoard.prototype._up = function (e) {
    if (e.pointerId !== this.activeId) return;
    if (e.pointerType === 'pen') this.penId = null;
    this.activeId = null;
    if (this.current) {
      this.strokes.push(this.current);
      this.current = null;
      this.redrawAll();
      this.onStrokeEnd(this.strokes.length);
      this.onUndoAvailability(this.strokes.length);
    }
    this.onChange();
  };

  SketchBoard.prototype._styles = function (st, lw) {
    var c = this.ctx;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = lw;
    if (st.tool === 'eraser') {
      c.globalCompositeOperation = 'destination-out';
      c.strokeStyle = 'rgba(0,0,0,1)'; c.fillStyle = 'rgba(0,0,0,1)';
    } else {
      c.globalCompositeOperation = 'source-over';
      c.strokeStyle = st.color; c.fillStyle = st.color;
    }
  };

  SketchBoard.prototype._lw = function (st) {
    var m = st.tool === 'eraser' ? this.eraserMult : 1;
    return Math.max(0.6, st.size * m / 1000 * this.W);
  };

  SketchBoard.prototype._drawDot = function (st) {
    var c = this.ctx, W = this.W, H = this.H;
    var p = st.points[0];
    c.save();
    this._styles(st, this._lw(st));
    c.beginPath();
    c.arc(p.x * W, p.y * H, this._lw(st) / 2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  };

  SketchBoard.prototype._drawLiveSegment = function (st, a, b) {
    var c = this.ctx, W = this.W, H = this.H;
    c.save();
    this._styles(st, this._lw(st));
    c.beginPath();
    c.moveTo(a.x * W, a.y * H);
    c.lineTo(b.x * W, b.y * H);
    c.stroke();
    c.restore();
  };

  SketchBoard.prototype._drawStroke = function (st) {
    var c = this.ctx, W = this.W, H = this.H;
    var pts = st.points;
    if (!pts.length) return;
    var lw = this._lw(st);
    c.save();
    this._styles(st, lw);
    if (pts.length === 1) {
      c.beginPath(); c.arc(pts[0].x * W, pts[0].y * H, lw / 2, 0, Math.PI * 2); c.fill();
    } else {
      c.beginPath();
      c.moveTo(pts[0].x * W, pts[0].y * H);
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = (pts[i].x + pts[i + 1].x) / 2 * W;
        var my = (pts[i].y + pts[i + 1].y) / 2 * H;
        c.quadraticCurveTo(pts[i].x * W, pts[i].y * H, mx, my);
      }
      var last = pts[pts.length - 1];
      c.lineTo(last.x * W, last.y * H);
      c.stroke();
    }
    c.restore();
  };

  SketchBoard.prototype.redrawAll = function () {
    if (!this.W) return;
    var c = this.ctx;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.W, this.H);
    c.restore();
    for (var i = 0; i < this.strokes.length; i++) this._drawStroke(this.strokes[i]);
  };

  SketchBoard.prototype.undo = function () {
    if (!this.strokes.length) return false;
    this.strokes.pop();
    this.redrawAll();
    this.onChange();
    this.onUndoAvailability(this.strokes.length);
    return true;
  };

  SketchBoard.prototype.clear = function () {
    this.strokes = [];
    this.current = null;
    this.redrawAll();
    if (this.emptyHint) this.emptyHint.classList.remove('is-hidden');
    this.onChange();
    this.onUndoAvailability(0);
  };

  SketchBoard.prototype.getStrokes = function () {
    return this.strokes.map(function (s) {
      return { tool: s.tool, color: s.color, size: s.size, points: s.points.map(function (p) { return { x: p.x, y: p.y }; }) };
    });
  };

  SketchBoard.prototype.setStrokes = function (list) {
    this.strokes = (list || []).map(function (s) {
      return { tool: s.tool, color: s.color, size: s.size, points: s.points.map(function (p) { return { x: p.x, y: p.y }; }) };
    });
    if (this.strokes.length && this.emptyHint) this.emptyHint.classList.add('is-hidden');
    this.redrawAll();
    this.onUndoAvailability(this.strokes.length);
  };

  SketchBoard.prototype.isEmpty = function () { return !this.strokes.length && !this.current; };

  // 가이드 + 내가 그린 선을 합쳐 PNG 파일로 저장
  SketchBoard.prototype.exportPNG = function (filename) {
    var W = this.W, H = this.H;
    var out = document.createElement('canvas');
    out.width = W; out.height = H;
    var c = out.getContext('2d');
    c.fillStyle = '#FFFEFA'; c.fillRect(0, 0, W, H);
    if (this.guideOn && this.guideFn) {
      c.save(); c.globalAlpha = this.guideAlpha;
      try { this.guideFn(c, W, H); } catch (err) { /* 무시 */ }
      c.restore();
    }
    c.drawImage(this.canvas, 0, 0);
    var a = document.createElement('a');
    var done = false;
    var trigger = function (href, revoke) {
      if (done) return; done = true;
      a.href = href; a.download = filename || 'practice.png';
      a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); } catch (e) { /* 무시 */ } if (revoke) URL.revokeObjectURL(href); }, 5000);
    };
    if (out.toBlob) {
      out.toBlob(function (blob) {
        if (blob) trigger(URL.createObjectURL(blob), true);
        else trigger(out.toDataURL('image/png'), false);
      }, 'image/png');
    } else {
      trigger(out.toDataURL('image/png'), false);
    }
  };

  window.SketchBoard = SketchBoard;
})();
