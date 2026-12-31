/*
 * Metamorphosis — interaktywna replika urządzenia (761 × 168) + LCD.
 * Wszystkie kontrolki są prawdziwymi elementami DOM, a LCD rysuje Canvas 2D
 * według geometrii z metamorphosis_hero.js.
 */
(function (root) {
  'use strict';

  var M = root.MetamorphosisModel;
  var C = root.MetamorphosisContent;
  var W = 761, H = 168;
  var ACCENT = { A: '#f5ad55', B: '#03c3d5', N: '#9b9b9b' };
  var GROUP_LABEL = { process: 'Process', voiceA: 'Voice A', voiceB: 'Voice B', output: 'Output' };
  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ESC_MAP[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // ------------------------------------------------------------------ tooltip
  function Tooltip() {
    this.el = document.createElement('div');
    this.el.className = 'tooltip';
    this.el.setAttribute('role', 'tooltip');
    document.body.appendChild(this.el);
    this.anchor = null;
    this.visible = false;
  }
  Tooltip.prototype.show = function (info, anchor) {
    if (!info || !anchor) return;
    this.anchor = anchor;
    this.el.innerHTML =
      '<div class="tip-kicker">' + esc(info.kicker || '') + '</div>' +
      '<h3>' + esc(info.title || '') + '</h3>' +
      '<p>' + esc(info.body || '') + '</p>' +
      (info.meta ? '<div class="tip-meta">' + esc(info.meta) + '</div>' : '') +
      (info.hint ? '<div class="tip-hint">' + esc(info.hint) + '</div>' : '');
    this.el.classList.add('on');
    this.visible = true;
    this.place();
  };
  Tooltip.prototype.place = function () {
    if (!this.visible || !this.anchor) return;
    var a = this.anchor.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var tw = this.el.offsetWidth, th = this.el.offsetHeight;
    var gap = 12, x, y, side;
    // Preferowanie: pod elementem, nad nim, z boku.
    if (a.bottom + gap + th <= vh - 8 && a.width > 40) {
      side = 'top'; y = a.bottom + gap; x = a.left + a.width / 2 - tw / 2;
    } else if (a.top - gap - th >= 8) {
      side = 'bottom'; y = a.top - gap - th; x = a.left + a.width / 2 - tw / 2;
    } else if (a.right + gap + tw <= vw - 8) {
      side = 'left'; x = a.right + gap; y = a.top + a.height / 2 - th / 2;
    } else if (a.left - gap - tw >= 8) {
      side = 'right'; x = a.left - gap - tw; y = a.top + a.height / 2 - th / 2;
    } else {
      side = 'top'; x = a.left; y = a.bottom + gap;
    }
    x = clamp(x, 8, Math.max(8, vw - tw - 8));
    y = clamp(y, 8, Math.max(8, vh - th - 8));
    this.el.style.left = Math.round(x) + 'px';
    this.el.style.top = Math.round(y) + 'px';
    this.el.dataset.side = side;
    var caretX = clamp(a.left + a.width / 2 - x, 18, tw - 18);
    var caretY = clamp(a.top + a.height / 2 - y, 18, th - 18);
    if (side === 'top' || side === 'bottom') this.el.style.setProperty('--caret', caretX + 'px');
    else this.el.style.setProperty('--caret', caretY + 'px');
  };
  Tooltip.prototype.hide = function (force) {
    if (!force && this.pinned) return;
    this.visible = false;
    this.anchor = null;
    this.el.classList.remove('on');
  };

  // ------------------------------------------------------------------ LCD Canvas
  var LCD_W = 228, LCD_H = 152, LCD_SCALE = 3;

  function polar(cx, cy, r, deg) {
    var a = deg * Math.PI / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }
  function lcdArc(ctx, cx, cy, r, a0, a1) {
    // Rysuje łuk w kierunku zgodnym z ruchem wskazówek zegara (współrzędne ekranu).
    ctx.beginPath();
    var s = polar(cx, cy, r, a0);
    var e = polar(cx, cy, r, a1);
    var delta = a1 - a0;
    ctx.arc(cx, cy, r, a0 * Math.PI / 180, a1 * Math.PI / 180, delta < 0);
    return { s: s, e: e };
  }
  function drawLCD(canvas, S) {
    if (!canvas) return;
    if (canvas.width !== LCD_W * LCD_SCALE) { canvas.width = LCD_W * LCD_SCALE; canvas.height = LCD_H * LCD_SCALE; }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(LCD_SCALE, 0, 0, LCD_SCALE, 0, 0);
    ctx.clearRect(0, 0, LCD_W, LCD_H);
    var C1 = {
      bg: '#0f0f0f', frame: '#3b3b3b', edge: 'rgba(70,70,70,.95)', fg: '#ffad56', alt: '#03c3d5',
      title: '#cfcfcf', scale: '#888888', grid: 'rgba(255,255,255,.10)', text: '#d6d6d6'
    };
    function rgba(hex, a) {
      var h = hex.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
    }
    function rr(x, y, w, h, r) {
      r = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    }
    function fillR(x, y, w, h, r, col) { rr(x, y, w, h, r); ctx.fillStyle = col; ctx.fill(); }
    function strokeR(x, y, w, h, r, col, lw) { rr(x, y, w, h, r); ctx.strokeStyle = col; ctx.lineWidth = lw || 1; ctx.stroke(); }
    function line(x1, y1, x2, y2, col, lw) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = lw || 1; ctx.stroke(); }
    function dot(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); }
    function txt(s, x, y, col, size, bold, align) {
      ctx.font = (bold ? '600 ' : '400 ') + size + 'px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = col; ctx.fillText(s, x, y);
    }
    function textW(s, size, bold) {
      ctx.font = (bold ? '600 ' : '400 ') + size + 'px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
      return ctx.measureText(s).width;
    }
    // Well
    fillR(0.5, 0.5, LCD_W - 1, LCD_H - 1, 4, '#0f0f0f');
    strokeR(0.5, 0.5, LCD_W - 1, LCD_H - 1, 4, '#2a2a2a', 1);
    // Active tab outline (poza prostokątem przycisku HTML)
    var tab = (S.view === 'pattern') ? { x: 7.5, y: 5.5, w: 57, h: 19 } : { x: 67.5, y: 5.5, w: 57, h: 19 };
    ctx.strokeStyle = '#565656'; ctx.lineWidth = 1; ctx.strokeRect(tab.x, tab.y, tab.w, tab.h);
    line(10, 30.5, LCD_W - 10, 30.5, C1.edge, 1);

    var K = Math.round(Number(S.k) || 0);
    var aOn = !!S.aOn, bOn = !!S.bOn;
    var emptyMsg = null;

    function drawLadderBody() {
      if (!(K > 0)) { emptyMsg = 'Hold a chord'; return; }
      if (!aOn && !bOn) { emptyMsg = 'Voices off'; return; }
      var x0 = 10, x1 = 218, y = 66, bh = 30;
      var slot = (x1 - x0) / K;
      var bw = Math.min(16, Math.max(4, slot - 3));
      var eff = Math.max(0, Math.round(Number(S.effA) || 0));
      for (var i = 0; i < K; i++) {
        var bx = x0 + i * slot + (slot - bw) / 2;
        if (i < eff) {
          fillR(bx, y, bw, bh, 1.5, C1.title);
        } else {
          fillR(bx, y, bw, bh, 1.5, 'rgba(59,59,59,.55)');
          strokeR(bx + 0.5, y + 0.5, bw - 1, bh - 1, 1.5, 'rgba(100,100,100,.9)', 1);
        }
        if (bOn && i === S.bLast) fillR(bx, y - 5, bw, 3, 1.5, C1.alt);
        if (aOn && i === S.aLast) fillR(bx, y + bh + 2, bw, 3, 1.5, C1.fg);
      }
    }

    function collect(list, xs, xe) {
      var out = [];
      if (!list || !list.length) return out;
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (!e || e.length < 8) continue;
        var b = Number(e[1]), d = Number(e[3]);
        if (!isFinite(b) || !isFinite(d)) continue;
        if (b >= xe - 1e-6) continue;
        if (b + d < xs - 1e-6) continue;
        out.push(e);
      }
      out.sort(function (p, q) { return Number(p[1]) - Number(q[1]); });
      return out;
    }
    function drawNotes(evs, col, ghost, xs, xe, xOf, yOf, nh, cx0, cx1) {
      for (var i = 0; i < evs.length; i++) {
        var e = evs[i], b = Number(e[1]), p = Number(e[2]), d = Number(e[3]) || 0;
        var vel = Number(e[4]) || 0, acc = Number(e[5]) ? 1 : 0;
        var xa = Math.max(cx0, xOf(Math.max(b, xs))), xb = Math.min(cx1, xOf(Math.min(b + d, xe)));
        if (xb < xa + 1.4) xb = Math.min(cx1, xa + 1.4);
        var nw = Math.max(1.5, xb - xa);
        var ny = yOf(p) - nh / 2;
        var a = ghost ? (0.20 + 0.22 * (vel / 127)) : (0.55 + 0.42 * (vel / 127)); if (a > 0.97) a = 0.97;
        fillR(xa, ny, nw, nh, Math.min(2, nh / 2), rgba(col, a));
        if (acc) fillR(xa, ny, Math.min(2.4, nw), nh, 1.2, rgba(col, ghost ? 0.62 : 1));
      }
    }
    function drawPatternBody() {
      var x0 = 10, x1 = 218, T = 35, B = 124, pw = x1 - x0, ph = B - T;
      var bpb = Number(S.beatsPerBar) > 0 ? Number(S.beatsPerBar) : 4;
      var running = !!S.running;
      var beatNow = running ? (Number(S.beat) || 0) : 0;
      var half = (2 / 2) * bpb;
      var xs = running ? beatNow - half : 0;
      var xe = running ? beatNow + half : 2 * bpb;
      if (xe - xs < 1e-6) xe = xs + 1;
      function xOf(b) { return x0 + ((b - xs) / (xe - xs)) * pw; }
      var histA = collect(S.tr && S.tr.a, xs, xe), histB = collect(S.tr && S.tr.b, xs, xe);
      var prevA = collect(S.pv && S.pv.a, xs, xe), prevB = collect(S.pv && S.pv.b, xs, xe);
      var all = histA.concat(histB, prevA, prevB);
      if (!all.length) { emptyMsg = K > 0 ? 'Voices off' : 'Hold a chord'; return; }
      var minP = 127, maxP = 0;
      for (var i = 0; i < all.length; i++) {
        var pp = Number(all[i][2]); if (pp < minP) minP = pp; if (pp > maxP) maxP = pp;
      }
      if (minP > maxP) { minP = 60; maxP = 72; }
      if (maxP - minP < 11) { var mid = (minP + maxP) / 2; minP = Math.floor(mid - 6); maxP = Math.ceil(mid + 6); }
      else { minP -= 1; maxP += 1; }
      minP = Math.max(0, minP); maxP = Math.min(127, maxP);
      if (maxP <= minP) { minP = 48; maxP = 84; }
      var range = maxP - minP;
      function yOf(p) { return T + ((maxP - p) / range) * ph; }
      var rowH = ph / (range + 1), nh = Math.max(2, Math.min(7, rowH * 0.84));
      var pc0 = Math.ceil(minP / 12) * 12;
      for (var pc = pc0; pc <= maxP; pc += 12) line(x0, yOf(pc), x1, yOf(pc), rgba(C1.grid, 0.5), 1);
      var fb = Math.max(0, Math.ceil(xs - 1e-9)), lb = Math.floor(xe + 1e-9);
      for (var eb = fb; eb <= lb; eb++) {
        var gx = xOf(eb);
        if (gx < x0 - 0.5 || gx > x1 + 0.5) continue;
        var barF = eb / bpb, isBar = Math.abs(barF - Math.round(barF)) < 1e-6;
        line(gx, T, gx, B, isBar ? rgba(C1.grid, 0.95) : rgba(C1.grid, 0.42), 1);
      }
      drawNotes(prevA, C1.fg, true, xs, xe, xOf, yOf, nh, x0, x1);
      drawNotes(prevB, C1.alt, true, xs, xe, xOf, yOf, nh, x0, x1);
      drawNotes(histA, C1.fg, false, xs, xe, xOf, yOf, nh, x0, x1);
      drawNotes(histB, C1.alt, false, xs, xe, xOf, yOf, nh, x0, x1);
      if (running) {
        var px = xOf(beatNow);
        if (px >= x0 - 0.5 && px <= x1 + 0.5) {
          line(px, T - 1.5, px, B + 1.5, 'rgba(207,207,207,.9)', 1.4);
          ctx.beginPath(); ctx.moveTo(px - 3.4, T - 2.8); ctx.lineTo(px + 3.4, T - 2.8); ctx.lineTo(px, T + 1.4); ctx.closePath();
          ctx.fillStyle = C1.title; ctx.fill();
        }
      }
    }

    if (S.view === 'pattern') drawPatternBody(); else drawLadderBody();
    if (emptyMsg) txt(emptyMsg, LCD_W / 2, 84, 'rgba(136,136,136,.82)', 9.6, false, 'center');

    // Footer
    line(10, 131.5, LCD_W - 10, 131.5, C1.edge, 1);
    if (S.running) {
      dot(13, 140.5, 2.6, C1.title);
      txt('Run', 20, 143.5, C1.text, 9.2, true);
      txt('·  ' + (S.bpm || 120) + ' BPM', 46, 143.5, C1.scale, 9.2, false);
      var lab = cycleBarLabel(S.cyc, S.bar);
      var fs = 9.2; if (textW(lab, fs, true) > 112) fs = 8;
      txt(lab, LCD_W - 10, 143.5, C1.title, fs, true, 'right');
    } else {
      dot(13, 140.5, 2.6, 'rgba(136,136,136,.55)');
      txt('Idle', 20, 143.5, C1.scale, 9.2, true);
    }
  }
  function fmtCycleNum(n) {
    n = Math.max(0, Math.round(Number(n) || 0));
    if (n >= 1000000) return (Math.round(n / 100000) / 10) + 'M';
    if (n >= 10000) return (Math.round(n / 100) / 10) + 'k';
    return String(n);
  }
  function cycleBarLabel(cyc, absBar) {
    var b = Math.round(Number(absBar) || 0);
    if (!cyc || typeof cyc !== 'object') return 'bar ' + b;
    var pre = Math.max(0, Math.round(Number(cyc.pre) || 0));
    var len = Math.round(Number(cyc.len) || 0);
    if (!(len > 0)) return 'bar ' + b;
    if (b < pre) return 'intro ' + fmtCycleNum(b + 1) + '/' + fmtCycleNum(pre);
    var c = (((b - pre) % len) + len) % len + 1;
    return 'bar ' + fmtCycleNum(c) + '/' + fmtCycleNum(len);
  }

  // ------------------------------------------------------------------ Device
  var DIAL_KEYS = ['octaves', 'startnotes', 'targetnotes', 'evolvebars', 'driftbars', 'driftsteps', 'velocity', 'accent',
    'aphase', 'agate', 'aoct', 'bphase', 'bgate', 'boct'];
  var MENU_KEYS = ['arate', 'ashape', 'brate', 'bshape'];
  var TAB_KEYS = ['aratemode', 'bratemode'];
  var TOGGLE_KEYS = ['aon', 'bon'];
  var VISIBLE_LABEL = { startnotes: 'Start', targetnotes: 'Target', evolvebars: 'Evolve', aphase: 'Phase', bphase: 'Phase', agate: 'Gate', bgate: 'Gate', aoct: 'Octave', boct: 'Octave' };

  function Device(opts) {
    this.opts = opts || {};
    this.el = this.opts.el;
    this.viewport = this.opts.viewport;
    this.arena = this.opts.arena;
    this.params = this.opts.params;
    this.lcdView = 'pattern';
    this.focusId = null;
    this.paramByKey = {};
    var self = this;
    M.PARAMS.forEach(function (p) { self.paramByKey[p.key] = p; });
    this.info = C.info;
    this.tooltip = new Tooltip();
    this.popover = null;
    this.dialNodes = {};
    this.menuNodes = {};
    this.tabNodes = {};
    this.toggleNodes = {};
    this.activePopoverKey = null;
    this.build();
    this.bind();
    this.update();
    this.layout();
    if (typeof ResizeObserver !== 'undefined') {
      var self = this;
      this._ro = new ResizeObserver(function () {
        var w = self.arena.clientWidth;
        if (w !== self._lastAvail) self.layout();
      });
      this._ro.observe(this.arena);
    }
  }

  Device.prototype.build = function () {
    var self = this;
    var el = this.el;
    el.innerHTML = '';
    el.className = 'device';
    el.style.width = W + 'px'; el.style.height = H + 'px';

    // 1. Strefy (tło + zoom + tooltip widoku)
    C.views.forEach(function (v) {
      if (!v.region) return;
      var z = document.createElement('div');
      z.className = 'zone zone-' + v.id;
      z.dataset.zone = v.id;
      z.dataset.zoom = v.id;
      z.dataset.viewInfo = v.id;
      z.style.left = v.region[0] + 'px'; z.style.top = v.region[1] + 'px';
      z.style.width = v.region[2] + 'px'; z.style.height = v.region[3] + 'px';
      z.setAttribute('aria-hidden', 'true');
      el.appendChild(z);
    });
    // Akcentowe paski wierszy A/B
    var barA = document.createElement('div'); barA.className = 'row-accent row-accent-a'; el.appendChild(barA);
    var barB = document.createElement('div'); barB.className = 'row-accent row-accent-b'; el.appendChild(barB);
    // Separatory jak w urządzeniu (build_device.py): 3 poziome reguły i pionowy podział Process | Output.
    [
      ['sep-h sep-process-voice-a', 248, 57, 505, 1],
      ['sep-h sep-voice-a-b', 248, 109, 505, 1],
      ['sep-h sep-below-voice-b', 248, 161, 505, 1],
      ['sep-v sep-process-output', 635, 8, 1, 47]
    ].forEach(function (s) {
      var sep = document.createElement('div');
      sep.className = 'dev-sep ' + s[0];
      sep.style.left = s[1] + 'px'; sep.style.top = s[2] + 'px';
      sep.style.width = s[3] + 'px'; sep.style.height = s[4] + 'px';
      sep.setAttribute('aria-hidden', 'true');
      el.appendChild(sep);
    });

    // 2. LCD
    var well = el.querySelector('.zone-lcd');
    var canvas = document.createElement('canvas');
    canvas.className = 'lcd-canvas'; canvas.width = LCD_W * LCD_SCALE; canvas.height = LCD_H * LCD_SCALE;
    canvas.dataset.zoom = 'lcd';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Panel LCD urządzenia: Pattern lub Ladder');
    well.appendChild(canvas);
    this.canvas = canvas;
    [['pattern', 'Pattern', 8], ['ladder', 'Ladder', 68]].forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'lcd-tab' + (t[0] === self.lcdView ? ' active' : '');
      b.textContent = t[1]; b.dataset.lcdView = t[0];
      b.style.left = t[2] + 'px';
      b.setAttribute('aria-pressed', t[0] === self.lcdView ? 'true' : 'false');
      b.setAttribute('aria-label', 'Widok LCD: ' + t[1]);
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        self.setLcdView(t[0]);
        if (self.opts.onLcdView) self.opts.onLcdView(t[0]);
      });
      well.appendChild(b);
    });

    // 3. Podpisy nad kontrolkami (jak natywne live.comment)
    var captions = [
      ['A', 248, 79, 10, 16, 'cap-voice'], ['Rate', 310, 61, 52, 14, null], ['Mode', 377, 61, 108, 14, null], ['Shape', 500, 61, 64, 14, null],
      ['B', 248, 131, 10, 16, 'cap-voice'], ['Rate', 310, 113, 52, 14, null], ['Mode', 377, 113, 108, 14, null], ['Shape', 500, 113, 64, 14, null]
    ];
    captions.forEach(function (c) {
      var s = document.createElement('span');
      s.className = 'dev-caption' + (c[5] ? ' big' : '');
      s.textContent = c[0];
      s.style.left = c[1] + 'px'; s.style.top = c[2] + 'px'; s.style.width = c[3] + 'px'; s.style.height = c[4] + 'px';
      s.dataset.zoom = c[2] < 100 ? 'voiceA' : 'voiceB';
      s.dataset.viewInfo = c[2] < 100 ? 'voiceA' : 'voiceB';
      el.appendChild(s);
    });

    // 4. Pokrętła
    DIAL_KEYS.forEach(function (key) {
      var p = self.paramByKey[key], r = C.device.dials[key];
      var d = document.createElement('div');
      d.className = 'dial ctl accent-' + (p.group === 'voiceA' ? 'A' : (p.group === 'voiceB' ? 'B' : 'N'));
      d.dataset.param = key;
      d.tabIndex = 0;
      d.setAttribute('role', 'slider');
      d.setAttribute('aria-label', (VISIBLE_LABEL[key] || p.label) + ' — ' + self.info[key][0]);
      d.setAttribute('aria-valuemin', p.min); d.setAttribute('aria-valuemax', p.max);
      d.style.left = r[0] + 'px'; d.style.top = r[1] + 'px'; d.style.width = r[2] + 'px'; d.style.height = r[3] + 'px';
      d.innerHTML = '<span class="dial-label">' + esc(VISIBLE_LABEL[key] || p.label) + '</span>' +
        '<svg class="dial-svg" viewBox="0 0 48 26" aria-hidden="true">' +
        '<path class="dial-track" d=""/><path class="dial-fill" d=""/><circle class="dial-cap" cx="24" cy="14" r="7.2"/><line class="dial-needle" x1="24" y1="14" x2="24" y2="7.5"/></svg>' +
        '<span class="dial-value"></span>';
      d.addEventListener('pointerdown', function (ev) { self.startDial(ev, key); });
      d.addEventListener('dblclick', function (ev) { ev.preventDefault(); self.setParam(key, p.def); });
      d.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        var dir = ev.deltaY < 0 ? 1 : -1;
        var step = Math.max(1, Math.round((p.max - p.min) / 48));
        self.nudge(key, dir * step * (ev.shiftKey ? 4 : 1));
      }, { passive: false });
      d.addEventListener('keydown', function (ev) { self.onDialKey(ev, key); });
      el.appendChild(d);
      self.dialNodes[key] = d;
      self.updateDial(key);
    });

    // 5. Menu
    MENU_KEYS.forEach(function (key) {
      var p = self.paramByKey[key], r = C.device.menus[key];
      var wrap = document.createElement('div');
      wrap.className = 'menu-ctl ctl accent-' + (p.group === 'voiceA' ? 'A' : 'B');
      wrap.dataset.param = key;
      wrap.style.left = r[0] + 'px'; wrap.style.top = r[1] + 'px'; wrap.style.width = r[2] + 'px'; wrap.style.height = r[3] + 'px';
      var btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'menu-btn';
      btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', (p.group === 'voiceA' ? 'A ' : 'B ') + p.label + ' — ' + self.info[key][0]);
      btn.innerHTML = '<span class="menu-val"></span><span class="menu-arrow" aria-hidden="true"></span>';
      btn.addEventListener('click', function (ev) { ev.stopPropagation(); self.toggleMenu(key, btn); });
      btn.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); self.openMenu(key, btn, true); }
      });
      wrap.appendChild(btn);
      el.appendChild(wrap);
      self.menuNodes[key] = { wrap: wrap, btn: btn, val: btn.querySelector('.menu-val') };
      self.updateMenu(key);
    });

    // 6. Przełączniki trójstanowe
    TAB_KEYS.forEach(function (key) {
      var p = self.paramByKey[key], r = C.device.tabs[key];
      var wrap = document.createElement('div');
      wrap.className = 'seg-ctl ctl accent-' + (p.group === 'voiceA' ? 'A' : 'B');
      wrap.dataset.param = key;
      wrap.setAttribute('role', 'group');
      wrap.setAttribute('aria-label', (p.group === 'voiceA' ? 'A ' : 'B ') + 'Rate Mode — ' + self.info[key][0]);
      wrap.style.left = r[0] + 'px'; wrap.style.top = r[1] + 'px'; wrap.style.width = r[2] + 'px'; wrap.style.height = r[3] + 'px';
      p.options.forEach(function (opt, idx) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'seg-btn'; b.textContent = opt; b.dataset.idx = idx;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function (ev) { ev.stopPropagation(); self.setParam(key, idx); });
        wrap.appendChild(b);
      });
      el.appendChild(wrap);
      self.tabNodes[key] = wrap;
      self.updateTab(key);
    });

    // 7. Toggle
    TOGGLE_KEYS.forEach(function (key) {
      var p = self.paramByKey[key], r = C.device.toggles[key];
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'toggle-ctl ctl accent-' + (key === 'aon' ? 'A' : 'B');
      b.dataset.param = key;
      b.style.left = r[0] + 'px'; b.style.top = r[1] + 'px'; b.style.width = r[2] + 'px'; b.style.height = r[3] + 'px';
      b.setAttribute('aria-label', (key === 'aon' ? 'A On — ' : 'B On — ') + self.info[key][0]);
      b.addEventListener('click', function (ev) { ev.stopPropagation(); self.setParam(key, self.params[key] ? 0 : 1); });
      el.appendChild(b);
      self.toggleNodes[key] = b;
      self.updateToggle(key);
    });
  };

  Device.prototype.attachTooltipHandlers = function (node, getInfo) {
    var self = this;
    if (node._tipBound) return;
    node._tipBound = true;
    node.addEventListener('pointerenter', function (ev) {
      if (ev.pointerType === 'touch') return;
      var info = getInfo();
      if (info) self.tooltip.show(info, node);
    });
    node.addEventListener('pointerleave', function () { self.tooltip.hide(); });
    node.addEventListener('focus', function () { var info = getInfo(); if (info) self.tooltip.show(info, node); });
    node.addEventListener('blur', function () { self.tooltip.hide(); });
  };

  Device.prototype.paramInfo = function (key) {
    var p = this.paramByKey[key], inf = this.info[key];
    var val = M.formatParam(key, this.params[key]);
    var hint = p.kind === 'select' ? 'Kliknij, aby wybrać wartość z listy.'
      : (p.kind === 'segmented' ? 'Kliknij segment Straight, Triplet lub Dotted.'
        : (p.kind === 'toggle' ? 'Kliknij, aby włączyć lub wyłączyć głos.'
          : 'Przeciągnij w górę/dół, aby zmienić — dwuklik przywraca wartość domyślną.'));
    return {
      kicker: 'Info View · ' + GROUP_LABEL[p.group],
      title: inf[0],
      body: inf[1],
      meta: 'Zakres ' + p.min + '–' + p.max + ' · domyślnie ' + M.formatParam(key, p.def) + ' · teraz ' + val,
      hint: hint
    };
  };
  Device.prototype.viewInfo = function (viewId) {
    var v = C.viewById[viewId];
    if (!v) return null;
    return {
      kicker: 'Widok ' + v.num + ' z 8',
      title: v.title + (v.short ? ' · ' + v.short : ''),
      body: v.info,
      hint: v.zoomable ? 'Kliknij tło tego obszaru, aby powiększyć. Esc wraca do urządzenia.' : ''
    };
  };

  Device.prototype.bind = function () {
    var self = this;
    DIAL_KEYS.forEach(function (k) { self.attachTooltipHandlers(self.dialNodes[k], function () { return self.paramInfo(k); }); });
    MENU_KEYS.forEach(function (k) { self.attachTooltipHandlers(self.menuNodes[k].wrap, function () { return self.paramInfo(k); }); });
    TAB_KEYS.forEach(function (k) { self.attachTooltipHandlers(self.tabNodes[k], function () { return self.paramInfo(k); }); });
    TOGGLE_KEYS.forEach(function (k) { self.attachTooltipHandlers(self.toggleNodes[k], function () { return self.paramInfo(k); }); });

    // Strefy: hover + kliknięcie w tło = zoom.
    Array.prototype.forEach.call(this.el.querySelectorAll('[data-zoom]'), function (node) {
      var zid = node.dataset.zoom;
      if (node.classList.contains('zone')) {
        node.addEventListener('pointerenter', function (ev) {
          if (ev.pointerType === 'touch') return;
          self.setHot(zid, true);
          var vi = self.viewInfo(zid); if (vi) self.tooltip.show(vi, node);
        });
        node.addEventListener('pointerleave', function () { self.setHot(zid, false); self.tooltip.hide(); });
      }
      node.addEventListener('click', function (ev) {
        if (ev.target.closest('.ctl, .lcd-tab')) return;
        if (node.classList.contains('lcd-canvas') || node.classList.contains('zone') || node.classList.contains('dev-caption')) {
          ev.stopPropagation();
          if (self.opts.onZoomRequest) self.opts.onZoomRequest(zid);
        }
      });
    });
    // Podpisy nad kontrolkami: tooltip jak widok + zoom po kliknięciu
    Array.prototype.forEach.call(this.el.querySelectorAll('.dev-caption'), function (node) {
      var zid = node.dataset.zoom;
      node.addEventListener('pointerenter', function (ev) {
        if (ev.pointerType === 'touch') return;
        self.setHot(zid, true);
        var vi = self.viewInfo(zid); if (vi) self.tooltip.show(vi, node);
      });
      node.addEventListener('pointerleave', function () { self.setHot(zid, false); self.tooltip.hide(); });
    });

    // Zamykanie popovera i tooltipa
    document.addEventListener('pointerdown', function (ev) {
      if (self.popover && !self.popover.contains(ev.target)) self.closeMenu();
      if (self.tooltip.visible && ev.target && typeof ev.target.closest === 'function' && !ev.target.closest('.ctl, .dev-caption, .zone, .popover')) self.tooltip.hide(true);
    }, true);
    window.addEventListener('resize', function () { self.layout(); self.tooltip.hide(true); });
    window.addEventListener('scroll', function () { self.tooltip.hide(true); }, true);
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && self.popover) {
        self.closeMenu();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); else ev.stopPropagation();
      }
    });
  };

  Device.prototype.setHot = function (viewId, on) {
    var z = this.el.querySelector('[data-zone="' + viewId + '"]');
    if (z) z.classList.toggle('hot', !!on);
    var caps = this.el.querySelectorAll('.dev-caption[data-zoom="' + viewId + '"]');
    Array.prototype.forEach.call(caps, function (c) { c.classList.toggle('hot', !!on); });
  };

  // ------------------------------------------------------------------ dial logic
  Device.prototype.norm = function (key, val) {
    var p = this.paramByKey[key]; return clamp((Number(val) - p.min) / (p.max - p.min), 0, 1);
  };
  Device.prototype.setParam = function (key, val) {
    var p = this.paramByKey[key];
    val = clamp(Math.round(Number(val)), p.min, p.max);
    if (!isFinite(val)) return;
    if (this.params[key] === val) return;
    this.params[key] = val;
    if (this.opts.onParamChange) this.opts.onParamChange(key, val);
    this.update();
  };
  Device.prototype.nudge = function (key, delta) {
    var p = this.paramByKey[key];
    this.setParam(key, clamp(this.params[key] + delta, p.min, p.max));
  };
  Device.prototype.startDial = function (ev, key) {
    if (ev.button !== undefined && ev.button !== 0) return;
    ev.preventDefault();
    var self = this, node = this.dialNodes[key], p = this.paramByKey[key];
    node.focus({ preventScroll: true });
    this.tooltip.hide(true);
    var startY = ev.clientY, startVal = this.params[key];
    var range = p.max - p.min;
    var rect = this.viewport.getBoundingClientRect();
    var scale = clamp(rect.width / (this.focusId ? C.viewById[this.focusId].region[2] : W), 0.7, 3.3);
    var pxPerRange = Math.max(90 * scale, 100);
    if (node.setPointerCapture) { try { node.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ } }
    function move(e) {
      var dy = startY - e.clientY;
      var fine = e.shiftKey ? 0.25 : 1;
      var raw = startVal + (dy / pxPerRange) * range * fine;
      self.setParam(key, raw);
    }
    function up(e) {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (e && e.pointerType !== 'touch') {
        var info = self.paramInfo(key); if (info) self.tooltip.show(info, node);
      }
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  Device.prototype.onDialKey = function (ev, key) {
    var p = this.paramByKey[key];
    var big = Math.max(1, Math.round((p.max - p.min) / 24));
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') { ev.preventDefault(); this.nudge(key, ev.shiftKey ? big : 1); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') { ev.preventDefault(); this.nudge(key, ev.shiftKey ? -big : -1); }
    else if (ev.key === 'PageUp') { ev.preventDefault(); this.nudge(key, big); }
    else if (ev.key === 'PageDown') { ev.preventDefault(); this.nudge(key, -big); }
    else if (ev.key === 'Home') { ev.preventDefault(); this.setParam(key, p.min); }
    else if (ev.key === 'End') { ev.preventDefault(); this.setParam(key, p.max); }
  };

  Device.prototype.updateDial = function (key) {
    var node = this.dialNodes[key], p = this.paramByKey[key];
    var val = this.params[key], f = this.norm(key, val);
    var svg = node.querySelector('svg');
    var track = node.querySelector('.dial-track'), fill = node.querySelector('.dial-fill');
    var needle = node.querySelector('.dial-needle');
    var cx = 24, cy = 14, r = 10.6;
    var A0 = 135, A1 = 405;
    var s = polar(cx, cy, r, A0), e = polar(cx, cy, r, A1);
    track.setAttribute('d', 'M ' + s[0].toFixed(2) + ' ' + s[1].toFixed(2) + ' A ' + r + ' ' + r + ' 0 1 1 ' + e[0].toFixed(2) + ' ' + e[1].toFixed(2));
    var bipolar = (key === 'aoct' || key === 'boct');
    var fStart = bipolar ? 0.5 : 0;
    var aStart = A0 + (A1 - A0) * fStart, aEnd = A0 + (A1 - A0) * f;
    if (Math.abs(aEnd - aStart) < 0.7) aEnd = aStart + (f >= fStart ? 0.7 : -0.7);
    var fs = polar(cx, cy, r, Math.min(aStart, aEnd)), fe = polar(cx, cy, r, Math.max(aStart, aEnd));
    var largeArc = Math.abs(aEnd - aStart) > 180 ? 1 : 0;
    fill.setAttribute('d', 'M ' + fs[0].toFixed(2) + ' ' + fs[1].toFixed(2) + ' A ' + r + ' ' + r + ' 0 ' + largeArc + ' 1 ' + fe[0].toFixed(2) + ' ' + fe[1].toFixed(2));
    var np = polar(cx, cy, 6.8, aEnd);
    needle.setAttribute('x2', np[0].toFixed(2)); needle.setAttribute('y2', np[1].toFixed(2));
    node.querySelector('.dial-value').textContent = M.formatParam(key, val);
    node.setAttribute('aria-valuenow', val);
    node.setAttribute('aria-valuetext', M.formatParam(key, val));
  };

  // ------------------------------------------------------------------ menu / tabs / toggles
  Device.prototype.updateMenu = function (key) {
    var p = this.paramByKey[key], n = this.menuNodes[key];
    n.val.textContent = M.formatParam(key, this.params[key]);
  };
  Device.prototype.updateTab = function (key) {
    var wrap = this.tabNodes[key], cur = this.params[key];
    Array.prototype.forEach.call(wrap.children, function (b) {
      var on = Number(b.dataset.idx) === Number(cur);
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  };
  Device.prototype.updateToggle = function (key) {
    var b = this.toggleNodes[key], on = !!this.params[key];
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  };
  Device.prototype.toggleMenu = function (key, btn) {
    if (this.activePopoverKey === key) { this.closeMenu(); return; }
    this.openMenu(key, btn, false);
  };
  Device.prototype.openMenu = function (key, btn, viaKeyboard) {
    var self = this, p = this.paramByKey[key];
    this.closeMenu();
    this.activePopoverKey = key;
    var pop = document.createElement('div');
    pop.className = 'popover accent-' + (p.group === 'voiceA' ? 'A' : 'B');
    pop.setAttribute('role', 'listbox'); pop.setAttribute('aria-label', p.label);
    p.options.forEach(function (opt, idx) {
      var o = document.createElement('button');
      o.type = 'button'; o.className = 'popover-opt' + (Number(self.params[key]) === idx ? ' selected' : '');
      o.setAttribute('role', 'option'); o.setAttribute('aria-selected', Number(self.params[key]) === idx ? 'true' : 'false');
      o.dataset.idx = idx; o.textContent = opt;
      o.addEventListener('click', function (ev) { ev.stopPropagation(); self.setParam(key, idx); self.closeMenu(); btn.focus(); });
      pop.appendChild(o);
    });
    document.body.appendChild(pop);
    this.popover = pop;
    btn.setAttribute('aria-expanded', 'true');
    var r = btn.getBoundingClientRect();
    var vw = window.innerWidth, vh = window.innerHeight;
    var ph = pop.offsetHeight, pw = Math.max(r.width, 132);
    pop.style.minWidth = pw + 'px';
    var pw2 = pop.offsetWidth, ph2 = pop.offsetHeight;
    var below = r.bottom + 4 + ph2 <= vh - 8;
    pop.style.left = clamp(r.left, 8, vw - pw2 - 8) + 'px';
    pop.style.top = (below ? r.bottom + 4 : Math.max(8, r.top - ph2 - 4)) + 'px';
    if (viaKeyboard) {
      var sel = pop.querySelector('.selected') || pop.firstChild;
      if (sel) sel.focus();
    }
    pop.addEventListener('keydown', function (ev) {
      var opts = Array.prototype.slice.call(pop.children), idx = opts.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); opts[(idx + 1 + opts.length) % opts.length].focus(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); opts[(idx - 1 + opts.length) % opts.length].focus(); }
      else if (ev.key === 'Home') { ev.preventDefault(); opts[0].focus(); }
      else if (ev.key === 'End') { ev.preventDefault(); opts[opts.length - 1].focus(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); self.closeMenu(); btn.focus(); }
      else if (ev.key === 'Enter' || ev.key === ' ') {
        if (document.activeElement && document.activeElement.classList.contains('popover-opt')) { ev.preventDefault(); document.activeElement.click(); }
      }
    });
  };
  Device.prototype.closeMenu = function () {
    if (this.popover && this.popover.parentNode) this.popover.parentNode.removeChild(this.popover);
    this.popover = null;
    if (this.activePopoverKey && this.menuNodes[this.activePopoverKey]) this.menuNodes[this.activePopoverKey].btn.setAttribute('aria-expanded', 'false');
    this.activePopoverKey = null;
  };

  // ------------------------------------------------------------------ LCD + update
  Device.prototype.setLcdView = function (v) {
    this.lcdView = (v === 'ladder') ? 'ladder' : 'pattern';
    Array.prototype.forEach.call(this.el.querySelectorAll('.lcd-tab'), function (b) {
      var on = b.dataset.lcdView === this.lcdView;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }, this);
    if (this.lcdState) this.paintLCD();
  };
  Device.prototype.drawLcd = function (state) {
    this.lcdState = state || {};
    this.paintLCD();
  };
  Device.prototype.paintLCD = function () {
    var s = {};
    if (this.lcdState) for (var k in this.lcdState) if (Object.prototype.hasOwnProperty.call(this.lcdState, k)) s[k] = this.lcdState[k];
    s.view = this.lcdView;
    drawLCD(this.canvas, s);
  };
  Device.prototype.update = function () {
    var self = this;
    DIAL_KEYS.forEach(function (k) { self.updateDial(k); });
    MENU_KEYS.forEach(function (k) { self.updateMenu(k); });
    TAB_KEYS.forEach(function (k) { self.updateTab(k); });
    TOGGLE_KEYS.forEach(function (k) { self.updateToggle(k); });
    if (this.lcdState) this.paintLCD();
  };

  // ------------------------------------------------------------------ zoom / layout
  Device.prototype.layout = function () {
    if (!this.viewport || !this.arena) return;
    var avail = Math.max(280, this.arena.clientWidth || 800);
    this._lastAvail = avail;
    if (this.focusId && C.viewById[this.focusId] && C.viewById[this.focusId].region) {
      var reg = C.viewById[this.focusId].region;
      var maxW = avail, maxH = 410;
      var s = Math.min(maxW / reg[2], maxH / reg[3], 3.25);
      // Na wąskim ekranie nie kurczymy wiersza Voice A/B poniżej czytelnej skali —
      // zamiast tego arena pozwala przesunąć powiększony fragment w poziomie.
      s = Math.max(0.95, s);
      this.arena.classList.add('has-zoom');
      this.viewport.style.width = Math.ceil(reg[2] * s) + 'px';
      this.viewport.style.height = Math.ceil(reg[3] * s) + 'px';
      this.el.style.transform = 'translate(' + (-reg[0] * s).toFixed(2) + 'px,' + (-reg[1] * s).toFixed(2) + 'px) scale(' + s.toFixed(4) + ')';
      this.viewport.dataset.focus = this.focusId;
      this.viewport.style.setProperty('--zoom-scale', s.toFixed(4));
    } else {
      this.arena.classList.remove('has-zoom');
      this.arena.scrollLeft = 0;
      var sc = avail / W;
      this.viewport.style.width = Math.round(W * sc) + 'px';
      this.viewport.style.height = Math.round(H * sc) + 'px';
      this.el.style.transform = 'scale(' + sc.toFixed(4) + ')';
      delete this.viewport.dataset.focus;
      this.viewport.style.setProperty('--zoom-scale', sc.toFixed(4));
    }
  };
  Device.prototype.setFocus = function (viewId) {
    var ok = viewId && C.viewById[viewId] && C.viewById[viewId].region;
    this.focusId = ok ? viewId : null;
    this.tooltip.hide(true);
    this.closeMenu();
    this.layout();
  };
  Device.prototype.highlightParams = function (keys) {
    Array.prototype.forEach.call(this.el.querySelectorAll('.ctl'), function (n) {
      var on = keys && keys.indexOf(n.dataset.param) >= 0;
      n.classList.toggle('coach', !!on);
    });
  };
  Device.prototype.destroy = function () { if (this.tooltip && this.tooltip.el && this.tooltip.el.parentNode) this.tooltip.el.parentNode.removeChild(this.tooltip.el); };

  root.MorphDevice = Device;
  root.MorphDrawLCD = drawLCD;
  root.MorphTooltip = Tooltip;
}(typeof globalThis !== 'undefined' ? globalThis : window));
