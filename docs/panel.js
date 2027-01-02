/*
 * Metamorphosis — specyfika panelu 761 × 168 i LCD 228 × 152 na wspólnym pakiecie Live UI
 * (docs/vendor/live-ui). Tu zostają tylko definicje parametrów, layout, formaty wartości
 * oraz widoki LCD Pattern/Ladder; rysowanie natywnych kontrolek i LCD pochodzi z Live UI.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    var ui = {};
    var mods = [
      require('./vendor/live-ui/live-ui-theme.js'),
      require('./vendor/live-ui/live-ui-draw.js'),
      require('./vendor/live-ui/live-ui-display.js')
    ];
    mods.forEach(function (m) { for (var k in m) if (Object.prototype.hasOwnProperty.call(m, k)) ui[k] = m[k]; });
    module.exports = factory(ui, require('./grooves-data.js'));
  } else {
    root.MetamorphosisPanel = factory(root.LiveUI, root.METAMORPHOSIS_GROOVES);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (UI, GROOVE_DATA) {
  'use strict';

  var W = 761, H = 168;
  var LCD_W = 228, LCD_H = 152;
  var COLORS = UI.COLORS;
  var LCD_COLORS = UI.LCD_COLORS;
  var GROOVE_OPTIONS = ['Off'];
  if (GROOVE_DATA && GROOVE_DATA.templates) GROOVE_DATA.templates.forEach(function (t) { GROOVE_OPTIONS.push(t.label); });
  var GROOVE_BASE_OPTIONS = ['Auto', '1/4', '1/8', '1/16', '1/32'];

  // ------------------------------------------------------------------ etykiety i formatowanie
  var RATE_OPTIONS = ['1/32', '1/16', '1/8', '1/4', '1/2'];
  var RATE_MODE_OPTIONS = ['Straight', 'Triplet', 'Dotted'];
  var SHAPE_OPTIONS = ['Up', 'Down', 'UpDown', 'DownUp', 'OutIn', 'InOut',
    'Trill', 'Wave', 'Rock', 'Pedal', 'Fifth', 'Block'];

  function clampInt(v, lo, hi) {
    v = Math.round(Number(v));
    if (!isFinite(v)) v = lo;
    return v < lo ? lo : (v > hi ? hi : v);
  }

  // Wartości wyświetlane na natywnych kontrolkach Live.
  function formatLiveValue(key, value) {
    switch (key) {
      case 'arate': case 'brate':
        return RATE_OPTIONS[clampInt(value, 0, RATE_OPTIONS.length - 1)];
      case 'aratemode': case 'bratemode':
        return RATE_MODE_OPTIONS[clampInt(value, 0, RATE_MODE_OPTIONS.length - 1)];
      case 'ashape': case 'bshape':
        return SHAPE_OPTIONS[clampInt(value, 0, SHAPE_OPTIONS.length - 1)];
      case 'agate': case 'bgate':
        return UI.formatPercent(clampInt(value, 5, 200));
      case 'aoct': case 'boct':
        return String(clampInt(value, -2, 2));
      case 'octaves':
        return String(clampInt(value, 1, 3));
      case 'hold':
        return value ? 'On' : 'Off';
      case 'groove':
        return GROOVE_OPTIONS[clampInt(value, 0, GROOVE_OPTIONS.length - 1)];
      case 'groovebase':
        return GROOVE_BASE_OPTIONS[clampInt(value, 0, GROOVE_BASE_OPTIONS.length - 1)];
      case 'grooveamount':
        return UI.formatPercent(clampInt(value, 0, 200));
      case 'groovequantize': case 'grooverandom':
        return UI.formatPercent(clampInt(value, 0, 100));
      case 'groovevelocity':
        return UI.formatPercent(clampInt(value, -100, 100));
      default:
        return UI.formatInt(value);
    }
  }

  // ------------------------------------------------------------------ geometria (lustro build_device.py + pomiary)
  var DIAL_DEFS = {
    octaves:     { rect: [248, 8, 50, 47], label: 'Octaves',     accent: 'N', min: 1, max: 3 },
    startnotes:  { rect: [313, 8, 50, 47], label: 'Start',       accent: 'N', min: 1, max: 12 },
    targetnotes: { rect: [378, 8, 50, 47], label: 'Target',      accent: 'N', min: 1, max: 12 },
    evolvebars:  { rect: [443, 8, 50, 47], label: 'Evolve',      accent: 'N', min: 1, max: 16 },
    driftbars:   { rect: [508, 8, 50, 47], label: 'Drift Bars',  accent: 'N', min: 0, max: 16 },
    driftsteps:  { rect: [579, 8, 48, 47], label: 'Drift Steps', accent: 'N', min: 1, max: 8 },
    velocity:    { rect: [642, 8, 48, 47], label: 'Velocity',    accent: 'N', min: 1, max: 127 },
    accent:      { rect: [705, 8, 48, 47], label: 'Accent',      accent: 'N', min: 0, max: 40 },
    aoffset:     { rect: [579, 60, 48, 47], label: 'Offset', accent: 'A', min: -8, max: 8, bipolar: true },
    agate:       { rect: [642, 60, 48, 47], label: 'Gate',   accent: 'A', min: 5, max: 200 },
    aoct:        { rect: [705, 60, 48, 47], label: 'Octave', accent: 'A', min: -2, max: 2, bipolar: true },
    boffset:     { rect: [579, 112, 48, 47], label: 'Offset', accent: 'B', min: -8, max: 8, bipolar: true },
    bgate:       { rect: [642, 112, 48, 47], label: 'Gate',   accent: 'B', min: 5, max: 200 },
    boct:        { rect: [705, 112, 48, 47], label: 'Octave', accent: 'B', min: -2, max: 2, bipolar: true },
    grooveamount:   { rect: [248, 94, 55, 58], label: 'Amount',   accent: 'N', min: 0, max: 200 },
    groovequantize: { rect: [398, 94, 55, 58], label: 'Quantize', accent: 'N', min: 0, max: 100 },
    groovevelocity: { rect: [548, 94, 55, 58], label: 'Velocity', accent: 'N', min: -100, max: 100, bipolar: true },
    grooverandom:   { rect: [698, 94, 55, 58], label: 'Random',   accent: 'N', min: 0, max: 100 }
  };

  var MENU_DEFS = {
    arate:  { rect: [310, 77, 52, 20], accent: 'A', options: RATE_OPTIONS },
    ashape: { rect: [500, 77, 64, 20], accent: 'A', options: SHAPE_OPTIONS },
    brate:  { rect: [310, 129, 52, 20], accent: 'B', options: RATE_OPTIONS },
    bshape: { rect: [500, 129, 64, 20], accent: 'B', options: SHAPE_OPTIONS },
    groove: { rect: [248, 30, 340, 22], accent: 'N', options: GROOVE_OPTIONS }
  };

  var TAB_DEFS = {
    aratemode: { rect: [377, 77, 108, 20], accent: 'A', options: RATE_MODE_OPTIONS },
    bratemode: { rect: [377, 129, 108, 20], accent: 'B', options: RATE_MODE_OPTIONS },
    groovebase: { rect: [603, 30, 150, 22], accent: 'N', options: GROOVE_BASE_OPTIONS }
  };

  var TOGGLE_DEFS = {
    aon: { rect: [273, 76, 22, 22], accent: 'A', label: 'A On' },
    bon: { rect: [273, 128, 22, 22], accent: 'B', label: 'B On' },
    // Hold: display-style text button (not a square toggle), neutral grey states.
    hold: { rect: [180, 14, 48, 18], accent: 'N', label: 'Hold', header: true, button: true }
  };

  // live.comment: tekst z 4 px marginesu, linia bazowa zmierzona.
  var CAPTION_DEFS = [
    { text: 'A', rect: [248, 79, 10, 16], size: 11, weight: 700, pad: 4, baseline: 13 },
    { text: 'Rate', rect: [310, 61, 52, 14], size: 9, weight: 400, pad: 4, baseline: 11 },
    { text: 'Mode', rect: [377, 61, 108, 14], size: 9, weight: 400, pad: 4, baseline: 11 },
    { text: 'Shape', rect: [500, 61, 64, 14], size: 9, weight: 400, pad: 4, baseline: 11 },
    { text: 'B', rect: [248, 131, 10, 16], size: 11, weight: 700, pad: 4, baseline: 13 },
    { text: 'Rate', rect: [310, 113, 52, 14], size: 9, weight: 400, pad: 4, baseline: 11 },
    { text: 'Mode', rect: [377, 113, 108, 14], size: 9, weight: 400, pad: 4, baseline: 11 },
    { text: 'Shape', rect: [500, 113, 64, 14], size: 9, weight: 400, pad: 4, baseline: 11 }
  ];

  var GROOVE_CAPTION_DEFS = [
    { text: 'Groove', rect: [248, 12, 340, 15], size: 9, weight: 400, pad: 4, baseline: 11 },
    { text: 'Base', rect: [603, 12, 150, 14], size: 9, weight: 400, pad: 4, baseline: 11 }
  ];

  var GEOM = {
    width: W, height: H,
    lcd: [8, 8, LCD_W, LCD_H],
    dials: DIAL_DEFS,
    menus: MENU_DEFS,
    tabs: TAB_DEFS,
    toggles: TOGGLE_DEFS,
    captions: CAPTION_DEFS,
    grooveCaptions: GROOVE_CAPTION_DEFS,
    hSeparators: [
      [248, 58, 505, 2],
      [248, 110, 505, 2],
      [248, 162, 505, 2]
    ],
    grooveSeparator: [248, 70, 505, 2],
    vSeparator: [634, 8, 2, 47],
    bars: {
      A: { y: 61, h: 45, full: [243, 61, 1, 45], half: [[242, 61, 1, 45], [244, 61, 1, 45]], color: COLORS.accentA, halfColor: COLORS.barHalfA },
      B: { y: 113, h: 45, full: [243, 113, 1, 45], half: [[242, 113, 1, 45], [244, 113, 1, 45]], color: COLORS.accentB, halfColor: COLORS.barHalfB }
    }
  };

  // ------------------------------------------------------------------ panel
  function drawDialSpec(key, d) {
    return {
      rect: d.rect, label: d.label, accent: d.accent, min: d.min, max: d.max, bipolar: !!d.bipolar,
      format: function (v) { return formatLiveValue(key, v); }
    };
  }

  function drawCaptionDefs(ctx, defs) {
    for (var c = 0; c < defs.length; c++) {
      var cp = defs[c];
      UI.drawComment(ctx, cp.rect, cp.text, {
        size: cp.size === 9 ? 9.5 : cp.size, weight: cp.weight, pad: cp.pad + 0.5, baseline: cp.baseline
      });
    }
  }

  // Rysuje panel w zaleznosci od aktywnego widoku LCD: Pattern/Ladder = strona
  // arpeggio, Groove = strona groove'u (te same 761x168, kontrolki naprzemienne).
  function drawPanel(ctx, params, view) {
    var p = params || {};
    var grooveView = view === 'groove';
    UI.fillRectColor(ctx, 0, 0, W, H, UI.rgb(COLORS.bg));
    if (grooveView) {
      UI.drawSeparator(ctx, GEOM.grooveSeparator);
      drawCaptionDefs(ctx, GROOVE_CAPTION_DEFS);
      for (var mk in MENU_DEFS) if (Object.prototype.hasOwnProperty.call(MENU_DEFS, mk) && mk.indexOf('groove') === 0) {
        var md = MENU_DEFS[mk];
        UI.drawMenu(ctx, md.rect, { text: formatLiveValue(mk, p[mk]), accent: md.accent });
      }
      for (var tk in TAB_DEFS) if (Object.prototype.hasOwnProperty.call(TAB_DEFS, tk) && tk.indexOf('groove') === 0) {
        var td = TAB_DEFS[tk];
        UI.drawTab(ctx, td.rect, { options: td.options, index: p[tk], accent: td.accent });
      }
      for (var dk in DIAL_DEFS) if (Object.prototype.hasOwnProperty.call(DIAL_DEFS, dk) && dk.indexOf('groove') === 0) {
        UI.drawDial(ctx, drawDialSpec(dk, DIAL_DEFS[dk]), p[dk]);
      }
      return;
    }
    for (var i = 0; i < GEOM.hSeparators.length; i++) UI.drawSeparator(ctx, GEOM.hSeparators[i]);
    UI.drawSeparator(ctx, GEOM.vSeparator);
    UI.drawVoiceBar(ctx, GEOM.bars.A);
    UI.drawVoiceBar(ctx, GEOM.bars.B);
    drawCaptionDefs(ctx, CAPTION_DEFS);

    for (var dk2 in DIAL_DEFS) if (Object.prototype.hasOwnProperty.call(DIAL_DEFS, dk2) && dk2.indexOf('groove') !== 0) {
      UI.drawDial(ctx, drawDialSpec(dk2, DIAL_DEFS[dk2]), p[dk2]);
    }
    for (var mk2 in MENU_DEFS) if (Object.prototype.hasOwnProperty.call(MENU_DEFS, mk2) && mk2.indexOf('groove') !== 0) {
      var md2 = MENU_DEFS[mk2];
      UI.drawMenu(ctx, md2.rect, { text: formatLiveValue(mk2, p[mk2]), accent: md2.accent });
    }
    for (var tk2 in TAB_DEFS) if (Object.prototype.hasOwnProperty.call(TAB_DEFS, tk2) && tk2.indexOf('groove') !== 0) {
      var td2 = TAB_DEFS[tk2];
      UI.drawTab(ctx, td2.rect, { options: td2.options, index: p[tk2], accent: td2.accent });
    }
    for (var gk in TOGGLE_DEFS) if (Object.prototype.hasOwnProperty.call(TOGGLE_DEFS, gk)) {
      if (TOGGLE_DEFS[gk].header) continue; // rysowany nad LCD (nagłówek wella)
      UI.drawToggle(ctx, TOGGLE_DEFS[gk].rect, !!p[gk], TOGGLE_DEFS[gk].accent);
    }
  }

  // ------------------------------------------------------------------ LCD (widoki Pattern / Ladder)
  var VIEW_TABS = {
    pattern: { x: 8.0, y: 6.0, w: 52.0, h: 18.0 },
    ladder: { x: 64.0, y: 6.0, w: 50.0, h: 18.0 },
    groove: { x: 118.0, y: 6.0, w: 50.0, h: 18.0 }
  };
  var EMPTY_BASELINE = 84.0;
  var HEADER_RULE_Y = 30.5;
  var LAD = { x0: 10.0, x1: 218.0, blockY: 66.0, blockH: 30.0 };
  var PAT = { x0: 10.0, x1: 218.0, top: 35.0, bottom: 124.0 };
  var GRV = { x0: 12.0, x1: 216.0, top: 40.0, bottom: 122.0 };
  var PATTERN_BARS = 1;
  var RULE_Y = 131.5;
  var FOOT_DOT_Y = 140.5;
  // Roboto ma nieco inne metryki niż Ableton Sans Small — linia bazowa stopki o 1 px wyżej.
  var FOOT_Y = 142.5;

  var lcdLastLadderK = 0;

  var LCD_STATE_DEFAULT = {
    running: 0, bar: 0, beat: 0, effA: 2, k: 0, nomA: 2,
    start: 2, target: 6, drift: 0, driftSteps: 1, driftBars: 4, evolveBars: 2,
    octaves: 2, agate: 70, bgate: 55, aoct: 0, boct: 0, velocity: 96, accent: 12,
    aOn: 1, bOn: 1, hold: 0, aRate: '1/8', bRate: '1/16', aRateMode: 'Straight', bRateMode: 'Straight',
    aShape: 'Up', bShape: 'UpDown', aOffset: 0, bOffset: 0, bOffsetStatic: 0,
    aLast: -1, bLast: -1, aNote: -1, bNote: -1,
    bpm: 120, beatsPerBar: 4,
    view: 'pattern', lad: [], cyc: null, tr: { a: [], b: [] }, pv: { a: [], b: [] },
    groove: null
  };

  function drawLcdEmpty(ctx, msg, C) {
    UI.drawEmptyMessage(ctx, LCD_W, EMPTY_BASELINE, msg, C.muted, 9.2, 400);
  }

  function drawLadderBody(ctx, S, C) {
    var x0 = LAD.x0, x1 = LAD.x1, y = LAD.blockY, bh = LAD.blockH;
    var K = Math.round(Number(S.k)) || 0;
    if (!(K > 0) && S.lad && S.lad.length) K = S.lad.length;
    if (K > 0) lcdLastLadderK = K;
    else if (S.running && lcdLastLadderK > 0) K = lcdLastLadderK;
    if (!(K > 0)) { drawLcdEmpty(ctx, 'Hold a chord', C); return; }
    if (!S.aOn && !S.bOn) { drawLcdEmpty(ctx, 'Voices off', C); return; }
    var slot = (x1 - x0) / K;
    var bw = Math.min(16, Math.max(4, slot - 3));
    var eff = Math.max(0, Math.round(Number(S.effA)) || 0);
    for (var i = 0; i < K; i++) {
      var bx = x0 + i * slot + (slot - bw) / 2;
      if (i < eff) {
        UI.fillRound(ctx, bx, y, bw, bh, 1.5, UI.rgb(C.active));
      } else {
        UI.fillRound(ctx, bx, y, bw, bh, 1.5, C.block);
        UI.strokeRound(ctx, bx + 0.5, y + 0.5, bw - 1, bh - 1, 1.5, C.blockEdge, 1);
      }
      if (S.bOn && i === S.bLast) UI.fillRound(ctx, bx, y - 5.0, bw, 3, 1.5, UI.rgb(C.alt));
      if (S.aOn && i === S.aLast) UI.fillRound(ctx, bx, y + bh + 2.0, bw, 3, 1.5, UI.rgb(C.fg));
    }
  }

  function drawPatternBody(ctx, S, C) {
    var x0 = PAT.x0, x1 = PAT.x1, T = PAT.top, B = PAT.bottom;
    var plotW = x1 - x0, plotH = B - T;
    var bpb = Number(S.beatsPerBar);
    if (!(bpb > 0)) bpb = 4;
    var running = !!S.running;
    var beatNow = running ? (Number(S.beat) || 0) : 0;
    var halfSpan = (PATTERN_BARS / 2) * bpb;
    var xStart = running ? (beatNow - halfSpan) : 0;
    var xEnd = running ? (beatNow + halfSpan) : (PATTERN_BARS * bpb);
    var xOf = function (beat) { return x0 + ((beat - xStart) / (xEnd - xStart)) * plotW; };

    var histA = UI.collectEvents(S.tr && S.tr.a, xStart, xEnd);
    var histB = UI.collectEvents(S.tr && S.tr.b, xStart, xEnd);
    var prevA = UI.collectEvents(S.pv && S.pv.a, xStart, xEnd);
    var prevB = UI.collectEvents(S.pv && S.pv.b, xStart, xEnd);
    var all = histA.concat(histB, prevA, prevB);

    if (!all.length) {
      var kNow = Math.round(Number(S.k)) || (S.lad && S.lad.length ? S.lad.length : 0);
      drawLcdEmpty(ctx, kNow > 0 ? 'Voices off' : 'Hold a chord', C);
      return;
    }

    var minP = 127, maxP = 0;
    for (var i = 0; i < all.length; i++) {
      var pp = Number(all[i][2]);
      if (pp < minP) minP = pp;
      if (pp > maxP) maxP = pp;
    }
    if (minP > maxP) { minP = 60; maxP = 72; }
    if (maxP - minP < 11) {
      var mid = (minP + maxP) / 2.0;
      minP = Math.floor(mid - 6);
      maxP = Math.ceil(mid + 6);
    } else { minP -= 1; maxP += 1; }
    minP = Math.max(0, minP); maxP = Math.min(127, maxP);
    if (maxP <= minP) { minP = 48; maxP = 84; }
    var range = maxP - minP;
    var yOf = function (p) { return T + ((maxP - p) / range) * plotH; };
    var rowH = plotH / (range + 1);
    var nh = Math.max(2.0, Math.min(7.0, rowH * 0.84));

    UI.drawPitchGrid(ctx, x0, x1, yOf, minP, maxP, C.gridBeat, 12);
    UI.drawBeatGrid(ctx, x0, x1, T, B, xOf, xStart, xEnd, bpb, C.gridBar, C.gridBeat);

    UI.drawNoteBlocks(ctx, prevA, C.fg, true, xStart, xEnd, xOf, yOf, nh, x0, x1);
    UI.drawNoteBlocks(ctx, prevB, C.alt, true, xStart, xEnd, xOf, yOf, nh, x0, x1);
    UI.drawNoteBlocks(ctx, histA, C.fg, false, xStart, xEnd, xOf, yOf, nh, x0, x1);
    UI.drawNoteBlocks(ctx, histB, C.alt, false, xStart, xEnd, xOf, yOf, nh, x0, x1);

    if (running) UI.drawPlayhead(ctx, beatNow, xStart, xEnd, xOf, T, B, C.title);
  }

  // Wykres groove'u (lustro hero): neutralne lodygi odchylki czasowej na pętli
  // szablonu, opcjonalny profil velocity (rozmiar kropki) i playhead pętli.
  function drawGrooveBody(ctx, S, C) {
    var g = S.groove;
    if (!g || !g.on || !g.offsets || !g.offsets.length) { drawLcdEmpty(ctx, 'Groove off', C); return; }
    var x0 = GRV.x0, x1 = GRV.x1, T = GRV.top, B = GRV.bottom;
    var plotW = x1 - x0, midY = (T + B) / 2.0, halfH = (B - T) / 2.0 - 5.0;
    var offsets = g.offsets, n = offsets.length;
    var loopBeats = Number(g.loopBeats) || 16;
    var amount = ((Number(g.amount) !== undefined ? Number(g.amount) : 100) / 100.0);
    var scale = 1000.0, maxAbs = 0;
    for (var i = 0; i < n; i++) {
      var d = Math.abs(Number(offsets[i]) / scale * amount);
      if (d > maxAbs) maxAbs = d;
    }
    var norm = Math.max(0.02, maxAbs * 1.12);
    var bpb = Number(S.beatsPerBar); if (!(bpb > 0)) bpb = 4;
    var lastBar = Math.floor(loopBeats / bpb + 1e-6);
    for (var b = 0; b <= lastBar; b++) {
      var gx = x0 + ((b * bpb) / loopBeats) * plotW;
      UI.line(ctx, gx, T, gx, B, UI.rgb(b === 0 ? C.gridBar : C.gridBeat), 1.0);
    }
    UI.line(ctx, x1, T, x1, B, UI.rgb(C.gridBeat), 1.0);
    UI.line(ctx, x0, midY, x1, midY, UI.rgb(C.edge), 1.0);
    var step = plotW / n;
    var vels = g.velocities;
    for (var s = 0; s < n; s++) {
      var offBeat = Number(offsets[s]) / scale * amount;
      var y = midY - (offBeat / norm) * halfH;
      if (y < T + 2) y = T + 2;
      if (y > B - 2) y = B - 2;
      var x = x0 + (s + 0.5) * step;
      var delayed = offBeat >= 0;
      var stemCol = delayed ? C.title : C.scale;
      if (Math.abs(offBeat) > 0.0005) {
        ctx.globalAlpha = 0.72;
        UI.line(ctx, x, midY, x, y, UI.rgb(stemCol), 1.0);
        ctx.globalAlpha = 1.0;
      }
      var r = 1.15;
      if (vels && vels.length === n) {
        var vf = Number(vels[s]) / 1000.0;
        r = Math.max(0.8, Math.min(2.1, 1.15 + (vf - 1.0) * 1.6));
      }
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2.0);
      ctx.fillStyle = UI.rgb(stemCol);
      ctx.fill();
    }
    if (S.running) {
      var beatNow = Number(S.beat) || 0;
      var phase = beatNow % loopBeats;
      if (phase < 0) phase += loopBeats;
      var px = x0 + (phase / loopBeats) * plotW;
      UI.line(ctx, px, T - 1.5, px, B + 1.5, UI.rgb(C.title), 1.4);
    }
  }

  function drawLcdFooter(ctx, S, C) {
    var spec = { width: LCD_W, ruleY: RULE_Y };
    if (S.running) {
      spec.dot = { x: 13.0, y: FOOT_DOT_Y, r: 2.6, color: UI.rgb(C.title) };
      spec.items = [
        { text: 'Run', x: 20.0, y: FOOT_Y, color: UI.rgb(C.title), size: 9.2, weight: 500, align: 'left' },
        { text: '\u00b7  ' + S.bpm + ' BPM', x: 46.0, y: FOOT_Y, color: UI.rgb(C.scale), size: 9.2, weight: 400, align: 'left' }
      ];
      spec.right = {
        text: UI.cycleBarLabel(S.cyc, S.bar), x: LCD_W - 10.0, y: FOOT_Y, color: UI.rgb(C.title),
        size: 9.2, weight: 600, align: 'right', letterSpacing: '0.8px', maxWidth: 118, shrinkSize: 8.4
      };
    } else {
      spec.dot = { x: 13.0, y: FOOT_DOT_Y, r: 2.6, color: C.dim };
      spec.items = [{ text: 'Idle', x: 20.0, y: FOOT_Y, color: UI.rgb(C.scale), size: 9.2, weight: 600, align: 'left' }];
    }
    UI.drawLcdFooter(ctx, spec, C);
  }

  function drawLcdHeader(ctx, S, C) {
    var tab = VIEW_TABS[S.view] || VIEW_TABS.ladder;
    UI.drawTabFrame(ctx, tab, C, 1.5);
    UI.line(ctx, 10.0, HEADER_RULE_Y, LCD_W - 10.0, HEADER_RULE_Y, UI.rgb(C.edge), 1.0);
    var active = S.view === 'pattern' ? 'pattern' : (S.view === 'groove' ? 'groove' : 'ladder');
    UI.text(ctx, 'Pattern', VIEW_TABS.pattern.x + VIEW_TABS.pattern.w / 2, 18.4,
      UI.rgb(active === 'pattern' ? C.title : C.zombie), 9.3, 400, 'center');
    UI.text(ctx, 'Ladder', VIEW_TABS.ladder.x + VIEW_TABS.ladder.w / 2, 18.4,
      UI.rgb(active === 'ladder' ? C.title : C.zombie), 9.3, 400, 'center');
    UI.text(ctx, 'Groove', VIEW_TABS.groove.x + VIEW_TABS.groove.w / 2, 18.4,
      UI.rgb(active === 'groove' ? C.title : C.zombie), 9.3, 400, 'center');
  }

  // Przycisk Hold w stylu displayu stockowego Arpeggiatora: prostokąt, ramka,
  // neutralne szarości (off: ciemny + szara ramka/etykieta; on: szare wypełnienie + ciemna etykieta).
  function drawHoldButton(ctx, rect, on, C) {
    var x = rect[0], y = rect[1], w = rect[2], h = rect[3];
    if (on) {
      UI.fillRound(ctx, x, y, w, h, 2.0, UI.rgb(C.title));
      UI.strokeRound(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 2.0, UI.rgb(C.title), 1.0);
      UI.text(ctx, 'Hold', x + w / 2, y + 12.4, UI.rgb(C.bg), 9.6, 500, 'center');
    } else {
      UI.fillRound(ctx, x, y, w, h, 2.0, UI.rgb(C.bg));
      UI.strokeRound(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 2.0, UI.rgb(C.zombie), 1.0);
      UI.text(ctx, 'Hold', x + w / 2, y + 12.4, UI.rgb(C.title), 9.6, 400, 'center');
    }
  }

  function drawLCD(ctx, state) {
    var S = {};
    var k;
    for (k in LCD_STATE_DEFAULT) if (Object.prototype.hasOwnProperty.call(LCD_STATE_DEFAULT, k)) S[k] = LCD_STATE_DEFAULT[k];
    if (state && typeof state === 'object') {
      for (k in state) if (Object.prototype.hasOwnProperty.call(state, k)) S[k] = state[k];
    }
    if (S.view !== 'pattern' && S.view !== 'ladder' && S.view !== 'groove') S.view = 'pattern';
    var C = UI.lcdPalette(LCD_COLORS);

    UI.drawWell(ctx, LCD_W, LCD_H, C, 4, 1.0);
    drawLcdHeader(ctx, S, C);
    if (S.view === 'pattern') drawPatternBody(ctx, S, C);
    else if (S.view === 'groove') drawGrooveBody(ctx, S, C);
    else drawLadderBody(ctx, S, C);
    drawLcdFooter(ctx, S, C);
    // Hold rysowany nad wella jak natywny przycisk displayu (device [180,14] -> LCD [172,6]).
    var hr = TOGGLE_DEFS.hold.rect;
    drawHoldButton(ctx, [hr[0] - 8, hr[1] - 8, hr[2], hr[3]], !!S.hold, C);
  }

  // Rysuje całe urządzenie (panel + LCD) na jednym kontekście — pomocnicze dla testów.
  function drawAll(ctx, params, lcdState) {
    var p = params || {};
    var view = (lcdState && lcdState.view) || 'pattern';
    drawPanel(ctx, p, view);
    var st = {};
    if (lcdState && typeof lcdState === 'object') {
      for (var k in lcdState) if (Object.prototype.hasOwnProperty.call(lcdState, k)) st[k] = lcdState[k];
    }
    if (p.hold !== undefined) st.hold = p.hold ? 1 : 0;
    ctx.save();
    ctx.translate(8, 8);
    drawLCD(ctx, st);
    ctx.restore();
  }

  return {
    W: W, H: H, LCD_W: LCD_W, LCD_H: LCD_H,
    COLORS: COLORS, LCD_COLORS: LCD_COLORS,
    GEOM: GEOM, DIAL_DEFS: DIAL_DEFS, MENU_DEFS: MENU_DEFS, TAB_DEFS: TAB_DEFS, TOGGLE_DEFS: TOGGLE_DEFS,
    CAPTION_DEFS: CAPTION_DEFS, GROOVE_CAPTION_DEFS: GROOVE_CAPTION_DEFS,
    GROOVE_OPTIONS: GROOVE_OPTIONS, GROOVE_BASE_OPTIONS: GROOVE_BASE_OPTIONS,
    VIEW_TABS: VIEW_TABS,
    PATTERN_BARS: PATTERN_BARS, PAT: PAT, LAD: LAD, GRV: GRV,
    formatLiveValue: formatLiveValue,
    drawPanel: drawPanel, drawLCD: drawLCD, drawAll: drawAll,
    accentColor: function (name) { return UI.accentColor(name); },
    cycleBarLabel: UI.cycleBarLabel
  };
}));
