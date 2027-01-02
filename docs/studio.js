/*
 * Metamorphosis — studio: dwa piano rolle, transport, dźwięk demo i podłączenie
 * do timetable/runnera. Górna rolka jest edytowalna, dolna pokazuje przebieg.
 */
(function (root) {
  'use strict';

  var M = root.MetamorphosisModel;
  var T = root.MetamorphosisTimeline;
  var C = root.MetamorphosisContent;
  var Tooltip = (root.LiveUI && root.LiveUI.Tooltip) || root.MorphTooltip;
  var SNAP = 0.25;
  var ROW_H_MAX = 6.4;
  var KEYS_W = 46;
  var RULER_H = 22;
  var METERS = {
    '4/4': 4, '3/4': 3, '6/8': 3, '5/4': 5, '7/8': 3.5, '5/8': 2.5
  };

  function $(sel, rootEl) { return rootEl.querySelector(sel); }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function shallow(o) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k]; return r; }
  function mod(a, m) { var r = a % m; return r < 0 ? r + m : r; }
  function beatBarText(beat, bpb) {
    beat = Math.max(0, beat);
    var bar = Math.floor(beat / bpb + 1e-7), b = beat - bar * bpb;
    return 'takt ' + (bar + 1) + ' · beat ' + (Math.round(b * 100) / 100 + 1);
  }
  function fmtBeat(v) { var n = Math.round(v * 100) / 100; return String(n); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  // ------------------------------------------------------------------ audio
  function AudioEngine() {
    this.ctx = null; this.master = null; this.enabled = false; this.volume = 0.55; this.voices = [];
  }
  AudioEngine.prototype.ensure = function () {
    if (this.ctx) return true;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.volume;
      if (this.ctx.createDynamicsCompressor) {
        var comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
        this.master.connect(comp); comp.connect(this.ctx.destination);
      } else this.master.connect(this.ctx.destination);
      return true;
    } catch (e) { this.ctx = null; this.master = null; return false; }
  };
  AudioEngine.prototype.setEnabled = function (on) {
    if (on) {
      if (!this.ensure()) { this.enabled = false; return false; }
      this.enabled = true;
      if (this.ctx.state === 'suspended' && this.ctx.resume) { try { this.ctx.resume(); } catch (e) { /* ignore */ } }
      return true;
    }
    this.enabled = false; this.silence(); return false;
  };
  AudioEngine.prototype.setVolume = function (v) {
    this.volume = clamp(Number(v), 0, 1);
    if (this.master && this.ctx) { try { this.master.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02); } catch (e) { this.master.gain.value = this.volume; } }
  };
  AudioEngine.prototype.silence = function () {
    for (var i = 0; i < this.voices.length; i++) {
      var v = this.voices[i];
      try { if (v.gain) { v.gain.gain.cancelScheduledValues(this.ctx.currentTime); v.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.015); } } catch (e) { /* ignore */ }
      try { if (v.osc) v.osc.stop(this.ctx.currentTime + 0.08); } catch (e2) { /* ignore */ }
    }
    this.voices = [];
  };
  AudioEngine.prototype.note = function (ev, msPerBeat) {
    if (!this.enabled || !this.ctx || !this.master) return;
    var ctx = this.ctx, now = ctx.currentTime;
    var dur = Math.max(0.05, (Number(ev.durationBeats) || 0.25) * msPerBeat / 1000);
    var peak = clamp(0.07 + 0.17 * ((Number(ev.velocity) || 90) / 127), 0.04, 0.26);
    if (ev.voice === 'B') peak *= 0.9;
    var osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440 * Math.pow(2, (ev.pitch - 69) / 12), now);
    var harm = ctx.createOscillator();
    harm.type = 'sine'; harm.frequency.setValueAtTime(440 * Math.pow(2, (ev.pitch - 69) / 12) * 2, now);
    var g = ctx.createGain(), g2 = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * 0.55), now + Math.min(0.12, dur * 0.5));
    g.gain.setValueAtTime(Math.max(0.0001, peak * 0.55), now + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.09);
    g2.gain.value = 0.16;
    var tail = g;
    if (ctx.createStereoPanner) {
      var pan = ctx.createStereoPanner(); pan.pan.value = ev.voice === 'A' ? -0.18 : 0.18;
      g.connect(pan); tail = pan;
    }
    tail.connect(this.master);
    harm.connect(g2); g2.connect(g);
    osc.connect(g);
    osc.start(now); harm.start(now);
    var endT = now + dur + 0.12;
    try { osc.stop(endT); harm.stop(endT); } catch (e) { /* ignore */ }
    this.voices.push({ osc: osc, harm: harm, gain: g, end: endT });
    if (this.voices.length > 96) this.voices = this.voices.filter(function (v) { return v.end > now - 0.3; });
  };

  // ------------------------------------------------------------------ Studio
  function Studio(opts) {
    this.opts = opts || {};
    this.inputHost = opts.inputHost;
    this.outputHost = opts.outputHost;
    this.transportHost = opts.transportHost;
    this.readoutHost = opts.readoutHost;
    this.params = shallow(opts.params || M.cloneDefaults());
    this.tooltip = new Tooltip();
    this.audio = new AudioEngine();
    this.audioOn = false;
    this.notes = []; this._seq = 0;
    this.bpm = 120; this.meter = '4/4'; this.bpb = 4; this.loopBars = 4; this.clipBeats = 16;
    this.playing = false; this.runner = null; this.preview = null; this.forecastEvents = [];
    this._forecastKey = ''; this._forecastAt = 0;
    this.currentLoop = 0; this.lastSnap = null; this.lastNow = 0; this.lastSimState = null;
    this.selectedIds = {}; this.primaryId = null;
    this.selectedOutKey = null; this.displayEvents = [];
    this.W = 600; this.rowH = ROW_H_MAX; this.range = null; this.rangeKey = '';
    this.inputDirty = true; this.outputDirty = true;
    this._raf = 0; this._syncingScroll = false;
    this.paramsVersion = 0; this.inputVersion = 0;
    this._buildDom();
    this._bind();
    this.setInputConfig({ notes: opts.notes || [], bpm: 120, meter: '4/4', beatsPerBar: 4, loopBars: 4 }, true);
    if (typeof ResizeObserver !== 'undefined') {
      var self = this;
      this._ro = new ResizeObserver(function () { self.resize(); });
      this._ro.observe(this.inputHost);
    } else {
      var self2 = this; window.addEventListener('resize', function () { self2.resize(); });
    }
  }

  Studio.prototype._buildDom = function () {
    this.inputHost.innerHTML =
      '<div class="roll-head">' +
        '<div class="roll-heading"><span class="roll-kicker">Wejście</span><h3>Akord wejściowy</h3><span class="roll-sub" data-el="inSub"></span></div>' +
        '<div class="roll-tools"><span class="roll-hint">klik = 1 takt · przeciągnij = długość</span>' +
          '<button class="mini-btn" type="button" data-act="add-note" title="Dodaj nutę C4 w pierwszym takcie">+ Nuta</button>' +
          '<button class="mini-btn" type="button" data-act="clear-notes">Wyczyść</button></div>' +
      '</div>' +
      '<div class="roll-ruler"><svg class="roll-ruler-svg" data-el="inRuler" aria-hidden="true"></svg></div>' +
      '<div class="roll-scroll" data-el="inScroll"><svg class="roll-grid-svg roll-input-svg" data-el="inSvg" tabindex="0" role="application" aria-label="Edytowalny piano roll akordu wejściowego. Rysuj nuty, przesuwaj je i zmieniaj długość."></svg></div>' +
      '<div class="note-editor" data-el="noteEditor" hidden></div>';
    this.outputHost.innerHTML =
      '<div class="roll-head">' +
        '<div class="roll-heading"><span class="roll-kicker">Wyjście</span><h3>Przebieg wygenerowany</h3><span class="roll-sub" data-el="outSub"></span></div>' +
        '<div class="roll-tools"><span class="legend-item"><i class="legend-swatch a"></i>Głos A</span><span class="legend-item"><i class="legend-swatch b"></i>Głos B</span><span class="roll-badge" data-el="outBadge">Podgląd</span></div>' +
      '</div>' +
      '<div class="roll-ruler"><svg class="roll-ruler-svg" data-el="outRuler" aria-hidden="true"></svg></div>' +
      '<div class="roll-scroll" data-el="outScroll"><svg class="roll-grid-svg roll-output-svg" data-el="outSvg" role="img" aria-label="Piano roll wygenerowanego przebiegu A i B"></svg></div>';
    this.transportHost.innerHTML =
      '<div class="transport-row">' +
        '<div class="transport-buttons">' +
          '<button class="btn btn-primary btn-play" type="button" data-act="play" aria-pressed="false"><span class="btn-ico" data-el="playIco">▶</span><span data-el="playLabel">Zagraj</span></button>' +
          '<button class="btn" type="button" data-act="reset" title="Zatrzymaj i wróć do pierwszego taktu">Od początku</button>' +
          '<button class="btn btn-danger-ghost" type="button" data-act="panic" title="MIDI CC 123 — All Notes Off">CC123 · Panic</button>' +
          '<span class="transport-status" data-el="status">Podgląd</span>' +
        '</div>' +
        '<div class="transport-settings">' +
          '<label class="tctl"><span>Tempo</span><input type="range" data-ctl="tempo" min="60" max="200" step="1" value="120" aria-label="Tempo"><output data-el="tempoOut">120</output></label>' +
          '<label class="tctl"><span>Metrum</span><select data-ctl="meter" aria-label="Metrum"><option value="4/4">4/4</option><option value="3/4">3/4</option><option value="6/8">6/8</option><option value="5/4">5/4</option><option value="7/8">7/8</option><option value="5/8">5/8</option></select></label>' +
          '<label class="tctl"><span>Pętla</span><select data-ctl="loop" aria-label="Długość pętli"><option value="1">1 takt</option><option value="2">2 takty</option><option value="4">4 takty</option><option value="8">8 taktów</option></select></label>' +
          '<label class="switch t-audio"><input type="checkbox" data-ctl="audio" aria-label="Dźwięk demo"><span class="switch-track"></span><span>Dźwięk demo</span></label>' +
          '<input class="vol-slider" type="range" data-ctl="volume" min="0" max="100" step="1" value="55" aria-label="Głośność dźwięku demo">' +
        '</div>' +
      '</div>';
    this.inSvg = $('[data-el="inSvg"]', this.inputHost);
    this.outSvg = $('[data-el="outSvg"]', this.outputHost);
    this.inRuler = $('[data-el="inRuler"]', this.inputHost);
    this.outRuler = $('[data-el="outRuler"]', this.outputHost);
    this.inScroll = $('[data-el="inScroll"]', this.inputHost);
    this.outScroll = $('[data-el="outScroll"]', this.outputHost);
    this.noteEditor = $('[data-el="noteEditor"]', this.inputHost);
    this.inSub = $('[data-el="inSub"]', this.inputHost);
    this.outSub = $('[data-el="outSub"]', this.outputHost);
    this.outBadge = $('[data-el="outBadge"]', this.outputHost);
    this.playBtn = $('[data-act="play"]', this.transportHost);
    this.playLabel = $('[data-el="playLabel"]', this.transportHost);
    this.playIco = $('[data-el="playIco"]', this.transportHost);
    this.statusEl = $('[data-el="status"]', this.transportHost);
    this.tempoIn = $('[data-ctl="tempo"]', this.transportHost);
    this.tempoOut = $('[data-el="tempoOut"]', this.transportHost);
    this.meterSel = $('[data-ctl="meter"]', this.transportHost);
    this.loopSel = $('[data-ctl="loop"]', this.transportHost);
    this.audioChk = $('[data-ctl="audio"]', this.transportHost);
    this.volIn = $('[data-ctl="volume"]', this.transportHost);
    if (this.readoutHost) this.readoutHost.innerHTML = '<span class="readout-hint">Kliknij nutę w dolnym rollu, aby zobaczyć, skąd pochodzi.</span>';
  };

  Studio.prototype._bind = function () {
    var self = this;
    // przyciski rolla i edytor nuty
    this.inputHost.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.act === 'add-note') { self.addNote(); return; }
      if (b.dataset.act === 'clear-notes') { self.clearNotes(); return; }
      if (b.dataset.edit) { self.editSelected(b.dataset.edit, Number(b.dataset.dir)); return; }
      if (b.dataset.act === 'delete-note') { self.deleteSelected(); return; }
      if (b.dataset.act === 'close-editor') { self.selectNone(); return; }
    });
    // transport
    this.transportHost.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.act === 'play') self.togglePlay();
      else if (b.dataset.act === 'reset') self.restartStop();
      else if (b.dataset.act === 'panic') self.panic();
    });
    this.tempoIn.addEventListener('input', function () {
      var v = clamp(Math.round(Number(self.tempoIn.value)), 60, 200);
      self.setTempo(v);
    });
    this.meterSel.addEventListener('change', function () { self.setMeter(self.meterSel.value); });
    this.loopSel.addEventListener('change', function () { self.setLoopBars(Number(self.loopSel.value)); });
    this.audioChk.addEventListener('change', function () {
      self.audioOn = self.audioChk.checked;
      if (self.audioOn) { var ok = self.audio.setEnabled(true); if (!ok) { self.audioOn = false; self.audioChk.checked = false; } }
      else self.audio.setEnabled(false);
      if (self.opts.onAudioChange) self.opts.onAudioChange(self.audioOn);
    });
    this.volIn.addEventListener('input', function () { self.audio.setVolume(Number(self.volIn.value) / 100); });

    // przewijanie pionowe zsynchronizowane
    this.inScroll.addEventListener('scroll', function () { self._onScroll(self.inScroll, self.outScroll); });
    this.outScroll.addEventListener('scroll', function () { self._onScroll(self.outScroll, self.inScroll); });

    // górna rolka: rysowanie / przesuwanie / zmiana długości
    this.inSvg.addEventListener('pointerdown', function (ev) { self._onInputDown(ev); });
    this.inSvg.addEventListener('contextmenu', function (ev) {
      var g = ev.target.closest('[data-note-id]');
      if (g) { ev.preventDefault(); self.removeNote(g.dataset.noteId); }
    });
    this.inSvg.addEventListener('pointermove', function (ev) { if (!self._drag) self._hoverInput(ev); });
    this.inSvg.addEventListener('pointerleave', function () { self.tooltip.hide(true); });
    this.inSvg.addEventListener('keydown', function (ev) { self._onInputKey(ev); });

    // dolna rolka: wybór nuty i podgląd pochodzenia
    this.outSvg.addEventListener('click', function (ev) {
      var g = ev.target.closest('[data-out-key]');
      if (!g) { self.selectedOutKey = null; self._updateEventReadout(); self._redrawOutput(); return; }
      var idx = Number(g.dataset.evIndex);
      if (!self.displayEvents[idx] || self.displayEvents[idx].ghost) { return; }
      self.tooltip.hide(true);
      self.selectedOutKey = g.dataset.outKey;
      self._updateEventReadout();
      self._redrawOutput();
    });
    this.outSvg.addEventListener('pointermove', function (ev) { self._hoverOutput(ev); });
    this.outSvg.addEventListener('pointerleave', function () { self.tooltip.hide(true); });
    if (this.readoutHost) this.readoutHost.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-act="clear-readout"]')) { self.selectedOutKey = null; self._updateEventReadout(); self.outputDirty = true; self._redrawOutput(); }
    });
  };

  Studio.prototype._onScroll = function (src, dst) {
    if (this._syncingScroll) return;
    this._syncingScroll = true;
    dst.scrollTop = src.scrollTop;
    this._syncingScroll = false;
  };

  Studio.prototype.contains = function (n) { return !!this.selectedIds[n.id]; };
  Studio.prototype.primary = function () {
    if (!this.primaryId) return null;
    for (var i = 0; i < this.notes.length; i++) if (this.notes[i].id === this.primaryId) return this.notes[i];
    return null;
  };

  // ------------------------------------------------------------------ input config
  Studio.prototype._normLoaded = function (raw) {
    var src = T.normalizeNotes(raw || [], this.clipBeats);
    var out = [];
    for (var i = 0; i < src.length; i++) {
      var n = src[i]; n.id = 'n' + (++this._seq); out.push(n);
    }
    return out;
  };
  Studio.prototype.setInputConfig = function (cfg, silent) {
    cfg = cfg || {};
    if (this.playing) this._stopInternal(true);
    if (cfg.bpm !== undefined && isFinite(Number(cfg.bpm))) this.bpm = clamp(Math.round(Number(cfg.bpm)), 60, 200);
    if (cfg.meter && METERS[cfg.meter]) this.meter = cfg.meter;
    if (cfg.beatsPerBar !== undefined && Number(cfg.beatsPerBar) > 0) this.bpb = Number(cfg.beatsPerBar);
    else if (cfg.meter && METERS[cfg.meter]) this.bpb = METERS[cfg.meter];
    if (cfg.loopBars !== undefined && Number(cfg.loopBars) > 0) this.loopBars = Math.round(Number(cfg.loopBars));
    this.clipBeats = this.loopBars * this.bpb;
    if (!this.meterSel.querySelector('option[value="' + this.meter + '"]')) {
      var o = document.createElement('option'); o.value = this.meter; o.textContent = this.meter; this.meterSel.appendChild(o);
    }
    if (!this.loopSel.querySelector('option[value="' + this.loopBars + '"]')) {
      var o2 = document.createElement('option'); o2.value = this.loopBars; o2.textContent = this.loopBars + ' takty'; this.loopSel.appendChild(o2);
    }
    this.tempoIn.value = this.bpm; this.tempoOut.textContent = this.bpm;
    this.meterSel.value = this.meter; this.loopSel.value = String(this.loopBars);
    this.notes = this._normLoaded(cfg.notes || []);
    this.selectedIds = {}; this.primaryId = null; this.selectedOutKey = null;
    this.inputVersion++; this.paramsVersion++;
    this._forecastKey = '';
    this.range = null; this.rangeKey = '';
    this._recomputePreview();
    this.inputDirty = true; this.outputDirty = true;
    this.resize();
    this._centerOn(this._focusPitch(), true);
    this._afterChange(silent);
  };
  Studio.prototype._afterChange = function () {
    this._ensureRange();
    this._redrawAll();
    this._updateTransportUi();
    this._emitLcd();
    if (this.opts.onTransportChange) this.opts.onTransportChange(this.getTransport());
  };
  Studio.prototype.getTransport = function () {
    return { bpm: this.bpm, meter: this.meter, beatsPerBar: this.bpb, loopBars: this.loopBars, clipBeats: this.clipBeats, playing: this.playing };
  };
  Studio.prototype._focusPitch = function () {
    if (!this.notes.length) return 60;
    var sum = 0; for (var i = 0; i < this.notes.length; i++) sum += this.notes[i].pitch;
    return Math.round(sum / this.notes.length);
  };

  // ------------------------------------------------------------------ param sync
  Studio.prototype.setParams = function (params) {
    this.params = shallow(params);
    this.paramsVersion++;
    if (this.playing && this.runner) {
      this.runner.setParams(this.params);
      this._forecastKey = '';
      this.outputDirty = true;
    } else {
      this._recomputePreview();
      this.inputDirty = true; this.outputDirty = true;
      this._afterChange();
    }
  };

  Studio.prototype._recomputePreview = function () {
    this.preview = T.render({
      params: this.params, bpm: this.bpm, beatsPerBar: this.bpb,
      notes: this.notes, clipBeats: this.clipBeats, loops: 1
    });
    this.rangeKey = '';
  };

  // ------------------------------------------------------------------ range + geometry
  Studio.prototype._rangePitches = function () {
    var ps = [];
    for (var i = 0; i < this.notes.length; i++) ps.push(this.notes[i].pitch);
    if (this.preview) for (var j = 0; j < this.preview.events.length; j++) ps.push(this.preview.events[j].pitch);
    if (this.playing && this.runner) for (var k = 0; k < this.runner.events.length; k++) ps.push(this.runner.events[k].pitch);
    var amax = Math.max(Number(this.params.startnotes) || 1, Number(this.params.targetnotes) || 1);
    var seen = {}, chords = [];
    var tr = T.buildTransitions(this.notes, this.clipBeats);
    for (var c = 0; c < tr.changes.length; c++) {
      var chord = tr.chordAt(tr.changes[c].beat), key = chord.join(',');
      if (!chord.length || seen[key]) continue; seen[key] = true; chords.push(chord);
    }
    for (var ci = 0; ci < chords.length; ci++) {
      var lad = M.buildLadder(chords[ci], this.params.octaves);
      var nTake = Math.min(lad.length, amax);
      for (var li = 0; li < nTake; li++) {
        if (this.params.aon) { var pa = lad[li] + 12 * Number(this.params.aoct || 0); if (pa >= 0 && pa <= 127) ps.push(pa); }
        if (this.params.bon) { var pb = lad[li] + 12 * Number(this.params.boct || 0); if (pb >= 0 && pb <= 127) ps.push(pb); }
      }
    }
    return ps;
  };
  Studio.prototype._computeRange = function () {
    var ps = this._rangePitches();
    if (!ps.length) return { lo: 48, hi: 71, count: 24 };
    var lo = Math.min.apply(null, ps) - 1, hi = Math.max.apply(null, ps) + 1;
    lo = clamp(lo, 0, 127); hi = clamp(hi, 0, 127);
    if (hi - lo + 1 < 24) {
      var mid = (lo + hi) / 2; lo = Math.round(mid - 11.5); hi = lo + 23;
      if (lo < 0) { lo = 0; hi = 23; } if (hi > 127) { hi = 127; lo = 104; }
    }
    return { lo: lo, hi: hi, count: hi - lo + 1 };
  };
  Studio.prototype._ensureRange = function () {
    var r = this._computeRange(), key = r.lo + ':' + r.hi;
    if (key !== this.rangeKey) {
      var changed = this.rangeKey !== '';
      this.range = r; this.rangeKey = key;
      // Dopasuj wysoko?? wiersza tak, aby typowy zakres (do ~52 p??ton?w) zmie?ci? si? bez przewijania.
      this.rowH = clamp(172 / r.count, 3.25, ROW_H_MAX);
      if (changed) this.inputDirty = true;
      this.outputDirty = true;
    } else if (!this.range) {
      this.range = r; this.rangeKey = key;
      this.rowH = clamp(172 / r.count, 3.25, ROW_H_MAX);
    }
  };
  Studio.prototype._xBeat = function (b) { return KEYS_W + (b / this.clipBeats) * (this.W - KEYS_W); };
  Studio.prototype._beatAtX = function (x) { return ((x - KEYS_W) / Math.max(1, this.W - KEYS_W)) * this.clipBeats; };
  Studio.prototype._yPitch = function (p) { return (this.range.hi - p) * this.rowH; };
  Studio.prototype._pitchAtY = function (y) { return clamp(this.range.hi - Math.floor(y / this.rowH), 0, 127); };
  Studio.prototype.resize = function () {
    var w = this.inScroll ? this.inScroll.clientWidth : 0;
    if (!w || w < 120) return;
    if (Math.abs(w - this.W) > 0.5) {
      this.W = w;
      this.inputDirty = true; this.outputDirty = true;
      this._redrawAll();
    }
  };
  Studio.prototype._centerOn = function (pitch, force) {
    if (!this.range) return;
    var gridH = this.range.count * this.rowH;
    var clientH = this.inScroll ? this.inScroll.clientHeight : 0;
    if (!clientH || gridH <= clientH) { this.inScroll.scrollTop = 0; this.outScroll.scrollTop = 0; return; }
    var top = (this.range.hi - pitch) * this.rowH - clientH / 2 + this.rowH / 2;
    top = clamp(top, 0, gridH - clientH);
    this.inScroll.scrollTop = top; this.outScroll.scrollTop = top;
  };

  // ------------------------------------------------------------------ ruler + grid drawing
  Studio.prototype._rulerSvg = function () {
    var W = this.W, h = RULER_H, s = '';
    s += '<rect x="0" y="0" width="' + W + '" height="' + h + '" fill="#0d1016"/>';
    s += '<line x1="0" y1="' + (h - 0.5) + '" x2="' + W + '" y2="' + (h - 0.5) + '" stroke="#242a35"/>';
    s += '<line x1="' + (KEYS_W - 0.5) + '" y1="0" x2="' + (KEYS_W - 0.5) + '" y2="' + h + '" stroke="#242a35"/>';
    for (var bar = 0; bar < this.loopBars; bar++) {
      var bx = this._xBeat(bar * this.bpb);
      s += '<line x1="' + bx + '" y1="0" x2="' + bx + '" y2="' + h + '" stroke="#3b465c"/>';
      s += '<text x="' + (bx + 5) + '" y="14" fill="#9aa8c2" font-size="9.5" font-family="Space Mono, Consolas, monospace">takt ' + (bar + 1) + '</text>';
      for (var beat = 1; beat < this.bpb; beat += (this.bpb % 1 === 0 ? 1 : 0.5)) {
        var tx = this._xBeat(bar * this.bpb + beat);
        var isInt = Math.abs(beat - Math.round(beat)) < 1e-6;
        s += '<line x1="' + tx + '" y1="' + (isInt ? 11 : 15) + '" x2="' + tx + '" y2="' + h + '" stroke="' + (isInt ? '#374154' : '#252d3b') + '"/>';
        if (isInt) s += '<text x="' + (tx + 3) + '" y="15" fill="#59657a" font-size="8" font-family="Space Mono, Consolas, monospace">' + (beat + 1) + '</text>';
      }
    }
    var ex = this._xBeat(this.clipBeats);
    s += '<line x1="' + (ex - 0.5) + '" y1="0" x2="' + (ex - 0.5) + '" y2="' + h + '" stroke="#4b5872"/>';
    s += '<g class="ruler-playhead"><line x1="0" y1="0" x2="0" y2="' + h + '" stroke="#e9eef8" stroke-width="1.6"/><polygon points="-4,0 4,0 0,6" fill="#e9eef8"/></g>';
    return s;
  };

  Studio.prototype._gridBaseSvg = function () {
    var W = this.W, r = this.range, rh = this.rowH, gh = r.count * rh, pwid = W - KEYS_W, s = '';
    var blacks = { 1: 1, 3: 1, 6: 1, 8: 1, 10: 1 };
    // tło wierszy + klawisze
    for (var i = 0; i < r.count; i++) {
      var pitch = r.hi - i, y = i * rh, pc = ((pitch % 12) + 12) % 12;
      var isBlack = !!blacks[pc];
      var rowFill = isBlack ? '#10131a' : '#12161e';
      s += '<rect x="' + KEYS_W + '" y="' + y.toFixed(2) + '" width="' + pwid + '" height="' + rh.toFixed(2) + '" fill="' + rowFill + '"/>';
      if (pc === 0) s += '<line x1="' + KEYS_W + '" y1="' + y + '" x2="' + W + '" y2="' + y + '" stroke="#3a465c" stroke-width="1"/>';
      s += '<rect x="0" y="' + y.toFixed(2) + '" width="' + KEYS_W + '" height="' + rh.toFixed(2) + '" fill="' + (isBlack ? '#1f2530' : '#303949') + '"/>';
      if (pc === 0) s += '<text x="' + (KEYS_W - 6) + '" y="' + (y + rh - Math.max(0.8, (rh - 6) / 2 + 1)) + '" text-anchor="end" fill="#c8d4ea" font-size="8.6" font-family="Space Mono, Consolas, monospace">' + M.midiName(pitch) + '</text>';
    }
    s += '<rect x="' + KEYS_W + '" y="0" width="' + pwid + '" height="' + gh + '" fill="none"/>';
    // pionowe linie siatki
    var sub = SNAP;
    for (var b = 0; b <= this.clipBeats + 1e-6; b += sub) {
      var x = this._xBeat(b);
      var isBar = Math.abs(b / this.bpb - Math.round(b / this.bpb)) < 1e-6;
      var isBeat = Math.abs(b - Math.round(b)) < 1e-6;
      if (!isBar && !isBeat && (pwid / this.clipBeats) * sub < 4.5) continue;
      s += '<line x1="' + x.toFixed(2) + '" y1="0" x2="' + x.toFixed(2) + '" y2="' + gh + '" stroke="' + (isBar ? '#3a465c' : (isBeat ? '#242c3a' : '#1a202b')) + '" stroke-width="' + (isBar ? 1.2 : 1) + '"/>';
    }
    s += '<rect x="' + (KEYS_W - 0.5) + '" y="0" width="1" height="' + gh + '" fill="#303a4b"/>';
    // playhead
    s += '<g class="grid-playhead" aria-hidden="true"><line x1="0" y1="0" x2="0" y2="' + gh + '" stroke="#f4f7ff" stroke-width="1.5" opacity="0.9"/></g>';
    return s;
  };

  Studio.prototype._redrawRuler = function (svg) {
    svg.setAttribute('width', this.W); svg.setAttribute('height', RULER_H); svg.setAttribute('viewBox', '0 0 ' + this.W + ' ' + RULER_H);
    svg.innerHTML = this._rulerSvg();
  };

  Studio.prototype._redrawInput = function () {
    if (!this.range) return;
    var W = this.W, gh = this.range.count * this.rowH, s = this._gridBaseSvg();
    // podświetlenie aktywnego akordu pod playheadem
    var activePitch = {};
    if (this.notes.length) {
      var curBeat = 0;
      if (this.playing && this.lastSnap) curBeat = this.lastSnap.clipBeat;
      var chord = T.chordAt(this.notes, this.clipBeats, curBeat);
      chord.forEach(function (p) { activePitch[p] = true; });
    }
    for (var i = 0; i < this.notes.length; i++) {
      var n = this.notes[i];
      if (!(n.start <= this.clipBeats && n.start + n.duration > 0)) continue;
      var x = this._xBeat(n.start), w = Math.max(3, this._xBeat(n.start + n.duration) - x);
      var y = this._yPitch(n.pitch) + 0.7, h = Math.max(2.1, this.rowH - 1.4);
      if (y < -this.rowH || y > gh) continue;
      var sel = this.contains(n), pri = n.id === this.primaryId;
      var cls = 'in-note' + (sel ? ' selected' : '') + (pri ? ' primary' : '') + (activePitch[n.pitch] ? ' sounding' : '');
      s += '<g class="' + cls + '" data-note-id="' + n.id + '">';
      s += '<rect class="in-note-rect" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) + '" rx="2"/>';
      if (w > 25 && this.rowH >= 4.9) s += '<text class="in-note-label" x="' + (x + 5).toFixed(2) + '" y="' + (y + h / 2 + 3.2).toFixed(2) + '">' + M.midiName(n.pitch) + '</text>';
      if (pri) s += '<rect class="note-handle" x="' + (x + w - 3.2).toFixed(2) + '" y="' + y.toFixed(2) + '" width="3.2" height="' + h.toFixed(2) + '" rx="1.2"/>';
      s += '</g>';
    }
    if (!this.notes.length) {
      var narrow = this.W < 560;
      s += '<text x="' + (KEYS_W + (W - KEYS_W) / 2) + '" y="' + Math.max(40, gh / 2) + '" text-anchor="middle" fill="#6d7a90" font-size="12" font-family="Inter, Segoe UI, sans-serif">' +
        (narrow ? 'Kliknij na siatce, aby narysować akord' : 'Kliknij na siatce, aby narysować akord — albo wczytaj przepis z panelu') + '</text>';
    }
    s += '</svg>';
    this.inSvg.setAttribute('width', W); this.inSvg.setAttribute('height', gh); this.inSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + gh);
    this.inSvg.innerHTML = s;
    this._redrawRuler(this.inRuler);
    this.inputDirty = false;
    // aktywna pozycja edytora
    this._updatePlayheadDom();
  };

  Studio.prototype._displayItems = function () {
    var items = [];
    var clipBeats = this.clipBeats;
    if (!this.playing) {
      var evs = (this.preview && this.preview.events) || [];
      for (var i = 0; i < evs.length; i++) items.push({ ev: evs[i], ghost: false, key: 'p' + i + ':' + evs[i].voice + ':' + evs[i].pitch + ':' + evs[i].xBeat.toFixed(3) });
    } else {
      var loop = this.currentLoop;
      var events = this.runner ? this.runner.events : [];
      for (var j = 0; j < events.length; j++) {
        var e = events[j];
        if (Math.floor((e.clipBeat + 1e-6) / clipBeats) !== loop) continue;
        items.push({ ev: e, ghost: false, key: 'a' + j + ':' + e.voice + ':' + e.pitch + ':' + e.xBeat.toFixed(3) });
      }
      var absBeat = this.lastSnap ? this.lastSnap.absBeat : 0;
      var loopEnd = (loop + 1) * clipBeats;
      var fc = this.forecastEvents || [];
      for (var k = 0; k < fc.length; k++) {
        var f = fc[k];
        if (Math.floor((f.clipBeat + 1e-6) / clipBeats) !== loop) continue;
        if (f.clipBeat <= absBeat + 0.02 || f.clipBeat >= loopEnd - 1e-6) continue;
        items.push({ ev: f, ghost: true, key: 'f' + k + ':' + f.voice + ':' + f.pitch + ':' + f.xBeat.toFixed(3) });
      }
    }
    items.sort(function (a, b) { return (a.ev.clipBeat - b.ev.clipBeat) || (a.ev.voice === b.ev.voice ? 0 : (a.ev.voice === 'A' ? -1 : 1)) || (a.ev.pitch - b.ev.pitch); });
    return items;
  };

  Studio.prototype._redrawOutput = function () {
    if (!this.range) return;
    var W = this.W, gh = this.range.count * this.rowH, s = this._gridBaseSvg();
    var items = this._displayItems();
    this.displayEvents = items;
    var foundSelected = false;
    for (var i = 0; i < items.length; i++) {
      var it = items[i], e = it.ev;
      var x = this._xBeat(e.xBeat);
      var maxDur = Math.min(e.durationBeats, this.clipBeats - e.xBeat);
      var w = Math.max(2.2, this._xBeat(e.xBeat + Math.max(0.02, maxDur)) - x);
      var y = this._yPitch(e.pitch) + 0.8, h = Math.max(2.0, this.rowH - 1.6);
      if (y + h < 0 || y > gh) continue;
      var cls = 'out-note voice-' + e.voice + (it.ghost ? ' ghost' : '') + (this.selectedOutKey === it.key ? ' selected' : '');
      if (this.selectedOutKey === it.key) foundSelected = true;
      s += '<g class="' + cls + '" data-out-key="' + esc(it.key) + '" data-ev-index="' + i + '">';
      s += '<rect x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + w.toFixed(2) + '" height="' + h.toFixed(2) + '" rx="1.8"/>';
      if (e.accent && w > 3) s += '<rect class="out-accent" x="' + x.toFixed(2) + '" y="' + y.toFixed(2) + '" width="' + Math.min(2.2, w).toFixed(2) + '" height="' + h.toFixed(2) + '" rx="1"/>';
      if (this.selectedOutKey === it.key) s += '<rect class="out-sel" x="' + (x - 1.3).toFixed(2) + '" y="' + (y - 1.1).toFixed(2) + '" width="' + (w + 2.6).toFixed(2) + '" height="' + (h + 2.2).toFixed(2) + '" rx="2.4"/>';
      s += '</g>';
    }
    if (!foundSelected) this.selectedOutKey = null;
    if (!items.length) {
      var narrowOut = this.W < 560;
      s += '<text x="' + (KEYS_W + (W - KEYS_W) / 2) + '" y="' + Math.max(40, gh / 2) + '" text-anchor="middle" fill="#6d7a90" font-size="12" font-family="Inter, Segoe UI, sans-serif">' +
        (this.notes.length ? (narrowOut ? 'Włącz głos lub zmień ustawienia' : 'Brak nut do wygenerowania — włącz głos lub zmień ustawienia') : (narrowOut ? 'Narysuj akord u góry' : 'Narysuj akord w górnej rolce, aby zobaczyć przebieg')) + '</text>';
    }
    this.outSvg.setAttribute('width', W); this.outSvg.setAttribute('height', gh); this.outSvg.setAttribute('viewBox', '0 0 ' + W + ' ' + gh);
    this.outSvg.innerHTML = s;
    this._redrawRuler(this.outRuler);
    this.outputDirty = false;
    this._updatePlayheadDom();
    this._updateEventReadout();
  };

  Studio.prototype._redrawAll = function () {
    if (!this.range) this._ensureRange();
    if (!this.range) return;
    if (this.inputDirty || this.outputDirty) this._updateHeader();
    if (this.inputDirty) this._redrawInput();
    if (this.outputDirty) this._redrawOutput();
    this._updateNoteEditor();
    this._updatePlayheadDom();
  };

  Studio.prototype._updateHeader = function () {
    if (this.inSub) this.inSub.textContent = this.loopBars + (this.loopBars === 1 ? ' takt' : ' takty') + ' · ' + this.bpm + ' BPM · ' + this.meter + ' · pętla';
    if (this.outSub) this.outSub.textContent = this.playing ? ('obieg ' + (this.currentLoop + 1) + ' · na żywo') : 'podgląd · 1. obieg';
    if (this.outBadge) {
      this.outBadge.textContent = this.playing ? '● Na żywo' : 'Podgląd';
      this.outBadge.classList.toggle('live', this.playing);
    }
    if (this.inSvg) this.inSvg.classList.toggle('is-playing', this.playing);
  };

  Studio.prototype._updatePlayheadDom = function () {
    var beat = 0;
    if (this.playing && this.lastSnap) beat = clamp(this.lastSnap.clipBeat, 0, this.clipBeats);
    var x = this._xBeat(beat);
    [this.inSvg, this.outSvg].forEach(function (svg) {
      if (!svg) return;
      var g = svg.querySelector('.grid-playhead'); if (!g) return;
      var line = g.querySelector('line'); if (line) { line.setAttribute('x1', x.toFixed(2)); line.setAttribute('x2', x.toFixed(2)); }
    });
    [this.inRuler, this.outRuler].forEach(function (svg) {
      if (!svg) return;
      var g = svg.querySelector('.ruler-playhead'); if (!g) return;
      var line = g.querySelector('line'); if (line) { line.setAttribute('x1', x.toFixed(2)); line.setAttribute('x2', x.toFixed(2)); }
      var poly = g.querySelector('polygon'); if (poly) poly.setAttribute('points', (x - 4) + ',0 ' + (x + 4) + ',0 ' + x + ',6');
    });
  };

  // ------------------------------------------------------------------ note editing + inspector
  Studio.prototype._invalidateInput = function (center) {
    this.inputVersion++;
    if (this.playing && this.runner) {
      this.runner.setInput(this.notes, this.nowMs());
      this._forecastKey = '';
      this.outputDirty = true; this.inputDirty = true;
      this._afterLiveEdit();
    } else {
      this._recomputePreview();
      this.inputDirty = true; this.outputDirty = true;
      this.rangeKey = '';
      this._ensureRange();
      this._redrawAll();
      this._emitLcd();
    }
  };
  Studio.prototype._afterLiveEdit = function () {
    this._ensureRange();
    this._updateHeader();
    this.inputDirty = true; this.outputDirty = true;
    this._redrawAll();
    this.lastSnap = null; // wymuś odświeżenie w następnej klatce
  };

  Studio.prototype.addNote = function () {
    var dur = Math.min(this.bpb, this.clipBeats);
    var n = { id: 'n' + (++this._seq), pitch: 60, start: 0, duration: dur, velocity: 100 };
    // Nowa nuta na pierwszym wolnym polu czasowym (jeśli coś już jest na C4, wybierz C5).
    var tries = 0, p = 60;
    while (tries < 24 && this.notes.some(function (x) { return x.pitch === p && x.start === n.start && x.duration === dur; })) { p = p < 72 ? p + 3 : 55 + tries; tries++; }
    n.pitch = clamp(p, 0, 127);
    this.notes.push(n); this.notes.sort(function (a, b) { return a.start - b.start || a.pitch - b.pitch; });
    this.selectedIds = {}; this.selectedIds[n.id] = true; this.primaryId = n.id;
    this._invalidateInput();
    this._centerOn(n.pitch, true);
  };
  Studio.prototype.clearNotes = function () {
    if (!this.notes.length) return;
    this.notes = []; this.selectedIds = {}; this.primaryId = null; this.selectedOutKey = null;
    this._invalidateInput();
    this.rangeKey = '';
    this._ensureRange(); this._redrawAll(); this._emitLcd();
    this._centerOn(60, true);
  };
  Studio.prototype.removeNote = function (id) {
    this.notes = this.notes.filter(function (n) { return n.id !== id; });
    delete this.selectedIds[id]; if (this.primaryId === id) {
      this.primaryId = null;
      for (var k in this.selectedIds) if (this.selectedIds[k]) { this.primaryId = k; break; }
    }
    this._invalidateInput(); this._updateNoteEditor();
  };
  Studio.prototype.deleteSelected = function () {
    var ids = this.selectedIds;
    if (!Object.keys(ids).length) return;
    this.notes = this.notes.filter(function (n) { return !ids[n.id]; });
    this.selectedIds = {}; this.primaryId = null;
    this._invalidateInput(); this._updateNoteEditor();
  };
  Studio.prototype.selectNone = function () {
    this.selectedIds = {}; this.primaryId = null; this.inputDirty = true; this._redrawInput(); this._updateNoteEditor();
  };
  Studio.prototype._selectOnly = function (id) {
    this.selectedIds = {}; this.selectedIds[id] = true; this.primaryId = id;
  };
  Studio.prototype.editSelected = function (field, dir) {
    var n = this.primary();
    if (!n) return;
    var list = this.notes.filter(function (x) { return n.id === x.id || (this.selectedIds && this.selectedIds[x.id]); }, this);
    // edycja dotyczy zaznaczonych nut (gdy wiele: przesuwa je razem)
    var ids = this.selectedIds;
    list = this.notes.filter(function (x) { return ids[x.id]; });
    var self = this;
    if (field === 'pitch') {
      for (var i = 0; i < list.length; i++) list[i].pitch = clamp(list[i].pitch + dir, 0, 127);
    } else if (field === 'start') {
      var minStart = Math.min.apply(null, list.map(function (x) { return x.start; }));
      var maxEnd = Math.max.apply(null, list.map(function (x) { return x.start + x.duration; }));
      if (dir < 0 && minStart <= 1e-6) return;
      if (dir > 0 && maxEnd >= this.clipBeats - 1e-6) return;
      for (var j = 0; j < list.length; j++) list[j].start = Math.round((list[j].start + dir * SNAP) * 1e6) / 1e6;
    } else if (field === 'duration') {
      for (var k = 0; k < list.length; k++) {
        var nd = clamp(list[k].duration + dir * SNAP, SNAP, this.clipBeats - list[k].start);
        list[k].duration = Math.round(nd * 1e6) / 1e6;
      }
    }
    this.notes.sort(function (a, b) { return a.start - b.start || a.pitch - b.pitch; });
    this._invalidateInput();
    this._updateNoteEditor();
  };
  Studio.prototype._updateNoteEditor = function () {
    if (!this.noteEditor) return;
    var n = this.primary();
    if (!n) { this.noteEditor.hidden = true; this.noteEditor.innerHTML = ''; return; }
    var count = 0; for (var k in this.selectedIds) if (this.selectedIds[k]) count++;
    this.noteEditor.hidden = false;
    this.noteEditor.innerHTML =
      '<div class="ne-title">' + (count > 1 ? ('Zaznaczono ' + count + ' nut') : ('Nuta ' + M.midiName(n.pitch))) + '</div>' +
      '<div class="ne-field"><span>Wysokość</span><button type="button" data-edit="pitch" data-dir="-1" aria-label="Niżej o półton">−</button><b>' + M.midiName(n.pitch) + '</b><button type="button" data-edit="pitch" data-dir="1" aria-label="Wyżej o półton">+</button></div>' +
      '<div class="ne-field"><span>Start</span><button type="button" data-edit="start" data-dir="-1" aria-label="Wcześniej">−</button><b>' + fmtBeat(n.start) + ' b</b><button type="button" data-edit="start" data-dir="1" aria-label="Później">+</button></div>' +
      '<div class="ne-field"><span>Długość</span><button type="button" data-edit="duration" data-dir="-1" aria-label="Krócej">−</button><b>' + fmtBeat(n.duration) + ' b</b><button type="button" data-edit="duration" data-dir="1" aria-label="Dłużej">+</button></div>' +
      '<button type="button" class="ne-del" data-act="delete-note">Usuń</button><button type="button" class="ne-close" data-act="close-editor" aria-label="Zamknij edytor nuty">×</button>';
  };

  // ------------------------------------------------------------------ pointer interaction (input)
  Studio.prototype._eventPoint = function (ev) {
    var r = this.inSvg.getBoundingClientRect();
    var sx = this.W / Math.max(1, r.width), sy = (this.range.count * this.rowH) / Math.max(1, r.height);
    return { x: (ev.clientX - r.left) * sx, y: (ev.clientY - r.top) * sy };
  };
  Studio.prototype._hoverInput = function (ev) {
    var g = ev.target.closest('[data-note-id]');
    if (!g) { this.tooltip.hide(true); this.inSvg.style.cursor = 'crosshair'; return; }
    var n = null;
    for (var i = 0; i < this.notes.length; i++) if (this.notes[i].id === g.dataset.noteId) { n = this.notes[i]; break; }
    if (!n) return;
    var pt = this._eventPoint(ev);
    var right = this._xBeat(n.start + n.duration);
    this.inSvg.style.cursor = (right - pt.x) <= 7 ? 'ew-resize' : 'grab';
    if (this.tooltip.anchor === g && this.tooltip.visible) return;
    this.tooltip.show({
      kicker: 'Akord wejściowy', title: M.midiName(n.pitch) + ' · ' + beatBarText(n.start, this.bpb),
      body: 'Czas trwania: ' + fmtBeat(n.duration) + ' beatów (' + fmtBeat(n.duration / this.bpb) + ' taktu). Urządzenie trzyma tę nutę w akordzie przez cały jej czas.',
      hint: 'Przeciągnij, aby przesunąć · prawa krawędź = długość · PPM usuwa'
    }, g);
  };
  Studio.prototype._onInputDown = function (ev) {
    if (ev.button !== 0) return;
    ev.preventDefault();
    this.tooltip.hide(true);
    try { this.inSvg.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    var pt = this._eventPoint(ev);
    if (pt.x < KEYS_W + 1) return;
    var g = ev.target.closest('[data-note-id]');
    var now = this.nowMs();
    if (g) {
      var id = g.dataset.noteId, note = null;
      for (var i = 0; i < this.notes.length; i++) if (this.notes[i].id === id) { note = this.notes[i]; break; }
      if (!note) return;
      var multi = ev.ctrlKey || ev.metaKey || ev.shiftKey;
      if (multi) {
        if (this.selectedIds[id]) { delete this.selectedIds[id]; if (this.primaryId === id) { this.primaryId = null; for (var k in this.selectedIds) if (this.selectedIds[k]) { this.primaryId = k; break; } } }
        else { this.selectedIds[id] = true; this.primaryId = id; }
        this.inputDirty = true; this._redrawInput(); this._updateNoteEditor();
        if (!this.primaryId) return;
      } else if (!this.selectedIds[id]) {
        this._selectOnly(id);
        this.inputDirty = true; this._redrawInput(); this._updateNoteEditor();
      }
      var right = this._xBeat(note.start + note.duration);
      var mode = (right - pt.x) <= 7 ? 'resize' : 'move';
      var selected = this.notes.filter(function (n) { return this.selectedIds[n.id]; }, this);
      this._drag = {
        kind: mode, note: note, startX: pt.x, startY: pt.y, moved: false,
        origStart: note.start, origDur: note.duration, origPitch: note.pitch,
        group: selected.map(function (n) { return { note: n, start: n.start, pitch: n.pitch }; })
      };
      if (mode === 'resize') this._drag.group = [{ note: note, start: note.start, pitch: note.pitch }];
    } else {
      // rysowanie nowej nuty
      var beat = this._beatAtX(pt.x), pitch = this._pitchAtY(pt.y);
      var start = clamp(Math.round(beat / SNAP) * SNAP, 0, this.clipBeats - SNAP);
      var nn = { id: 'n' + (++this._seq), pitch: pitch, start: start, duration: SNAP, velocity: 100 };
      this.notes.push(nn); this._selectOnly(nn.id);
      this._drag = { kind: 'create', note: nn, startX: pt.x, startY: pt.y, moved: false, origStart: start, origDur: SNAP, origPitch: pitch, group: [] };
      this._invalidateInput();
      this._updateNoteEditor();
    }
    var self = this;
    function move(e) {
      if (!self._drag) return;
      self._dragMove(e);
    }
    function up(e) {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!self._drag) return;
      var d = self._drag;
      if (d.kind === 'create' && !d.moved) {
        d.note.duration = Math.min(self.bpb, self.clipBeats - d.note.start);
      }
      self._drag = null;
      self.notes.sort(function (a, b) { return a.start - b.start || a.pitch - b.pitch; });
      self._invalidateInput();
      self._updateNoteEditor();
      if (d.note) self._centerOn(d.note.pitch, true);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    void now;
  };
  Studio.prototype._dragMove = function (ev) {
    var d = this._drag, pt = this._eventPoint(ev);
    var dx = pt.x - d.startX, dy = pt.y - d.startY;
    if (!d.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    d.moved = true;
    if (d.kind === 'create' || d.kind === 'resize') {
      var beat = this._beatAtX(pt.x);
      var end = clamp(Math.round(beat / SNAP) * SNAP, d.origStart + SNAP, this.clipBeats);
      d.note.duration = Math.round((end - d.origStart) * 1e6) / 1e6;
    } else if (d.kind === 'move') {
      var deltaBeats = Math.round((dx / Math.max(1, (this.W - KEYS_W))) * this.clipBeats / SNAP) * SNAP;
      var deltaPitch = -Math.round(dy / this.rowH);
      var minStart = Math.min.apply(null, d.group.map(function (g) { return g.start; }));
      var maxEnd = Math.max.apply(null, d.group.map(function (g) { return g.start + g.note.duration; }));
      if (minStart + deltaBeats < 0) deltaBeats = -minStart;
      if (maxEnd + deltaBeats > this.clipBeats) deltaBeats = this.clipBeats - maxEnd;
      var minPitch = Math.min.apply(null, d.group.map(function (g) { return g.pitch; }));
      var maxPitch = Math.max.apply(null, d.group.map(function (g) { return g.pitch; }));
      if (minPitch + deltaPitch < 0) deltaPitch = -minPitch;
      if (maxPitch + deltaPitch > 127) deltaPitch = 127 - maxPitch;
      for (var i = 0; i < d.group.length; i++) {
        var gr = d.group[i];
        gr.note.start = Math.round((gr.start + deltaBeats) * 1e6) / 1e6;
        gr.note.pitch = gr.pitch + deltaPitch;
      }
    }
    this._invalidateInput();
    this._updateNoteEditor();
  };

  Studio.prototype._onInputKey = function (ev) {
    if (!Object.keys(this.selectedIds).length) {
      if (ev.key === 'Delete' || ev.key === 'Backspace') return;
      return;
    }
    var selectedCount = 0; for (var sk in this.selectedIds) if (this.selectedIds[sk]) selectedCount++;
    if (!selectedCount) return;
    var step = ev.shiftKey ? 12 : 1;
    if (ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); this.editSelected('pitch', step); }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); ev.stopPropagation(); this.editSelected('pitch', -step); }
    else if (ev.key === 'ArrowLeft') {
      ev.preventDefault(); ev.stopPropagation();
      if (ev.altKey) this.editSelected('duration', -1); else this.editSelected('start', -1);
    } else if (ev.key === 'ArrowRight') {
      ev.preventDefault(); ev.stopPropagation();
      if (ev.altKey) this.editSelected('duration', 1); else this.editSelected('start', 1);
    } else if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); ev.stopPropagation(); this.deleteSelected(); }
    else if (ev.key === 'Escape') { ev.stopPropagation(); this.selectNone(); }
  };

  // ------------------------------------------------------------------ output hover + readout
  Studio.prototype._hoverOutput = function (ev) {
    var g = ev.target.closest('[data-out-key]');
    if (!g) { this.tooltip.hide(true); return; }
    var it = null, idx = Number(g.dataset.evIndex);
    if (!isFinite(idx) || !this.displayEvents[idx]) return;
    it = this.displayEvents[idx];
    if (it.ghost) { this.tooltip.hide(true); return; }
    var e = it.ev;
    if (this.tooltip.anchor === g && this.tooltip.visible) return;
    this.tooltip.show({
      kicker: 'Głos ' + e.voice + ' · ' + e.shapeLabel + ' · ' + e.rateLabel,
      title: M.midiName(e.pitch) + ' · ' + beatBarText(e.xBeat, this.bpb),
      body: 'Stopień drabiny ' + e.ladderIndex + ' (indeks ' + e.idx + ') · krok k = ' + e.k + ' · aktywne A = ' + e.A + ' · offset ' + e.offset + ' · Gate ' + Math.round(e.durationBeats * 1000) / 1000 + ' b · velocity ' + e.velocity + '.',
      hint: 'Kliknij, aby przypiąć szczegóły pod rolką.'
    }, g);
  };
  Studio.prototype._selectedOutItem = function () {
    if (!this.selectedOutKey) return null;
    for (var i = 0; i < this.displayEvents.length; i++) if (this.displayEvents[i].key === this.selectedOutKey) return this.displayEvents[i];
    return null;
  };
  Studio.prototype._updateEventReadout = function () {
    if (!this.readoutHost) return;
    var it = this._selectedOutItem();
    if (!it) {
      this.readoutHost.innerHTML = '<span class="readout-hint">Kliknij nutę w dolnym rollu, aby zobaczyć, skąd pochodzi: głos, stopień drabiny, krok, offset i velocity.</span>';
      this.readoutHost.classList.remove('has-note');
      return;
    }
    var e = it.ev;
    this.readoutHost.classList.add('has-note');
    this.readoutHost.innerHTML =
      '<span class="readout-chip voice-' + e.voice + '">' + e.voice + '</span>' +
      '<b>' + M.midiName(e.pitch) + '</b>' +
      '<span>' + beatBarText(e.xBeat, this.bpb) + '</span>' +
      '<span>Shape <b>' + e.shapeLabel + '</b></span>' +
      '<span>Rate <b>' + e.rateLabel + '</b></span>' +
      '<span>stopień <b>' + e.ladderIndex + '</b> z ' + e.ladderLen + ' (aktywne ' + e.A + ')</span>' +
      '<span>k = <b>' + e.k + '</b> · offset <b>' + e.offset + '</b>' + (e.drift ? ' (dryf +' + e.drift + ')' : '') + '</span>' +
      '<span>vel <b>' + e.velocity + '</b>' + (e.accent ? ' (akcent)</span>' : '</span>') +
      '<span>Gate <b>' + fmtBeat(e.durationBeats) + '</b> b</span>' +
      '<button type="button" class="readout-x" data-act="clear-readout" aria-label="Odznacz nutę">×</button>';
  };

  // ------------------------------------------------------------------ transport + engine loop
  Studio.prototype.nowMs = function () {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  };
  Studio.prototype.setTempo = function (v) {
    v = clamp(Math.round(Number(v)), 60, 200);
    if (v === this.bpm) return;
    var was = this.playing; if (was) this._stopInternal(true);
    this.bpm = v; this.tempoIn.value = v; this.tempoOut.textContent = v;
    this._recomputePreview(); this.inputDirty = true; this.outputDirty = true; this.rangeKey = '';
    this._afterChange(); this._centerOn(this._focusPitch(), true);
  };
  Studio.prototype.setMeter = function (m) {
    if (!METERS[m] || m === this.meter) return;
    if (this.playing) this._stopInternal(true);
    this.meter = m; this.bpb = METERS[m]; this.meterSel.value = m;
    this._reshapeForMeterLoop();
  };
  Studio.prototype.setLoopBars = function (n) {
    n = clamp(Math.round(Number(n)), 1, 8);
    if (n === this.loopBars) return;
    if (this.playing) this._stopInternal(true);
    this.loopBars = n; this.loopSel.value = String(n);
    this._reshapeForMeterLoop();
  };
  Studio.prototype._reshapeForMeterLoop = function () {
    this.clipBeats = this.loopBars * this.bpb;
    var out = [];
    for (var i = 0; i < this.notes.length; i++) {
      var n = this.notes[i];
      var start = T.posMod(n.start, this.clipBeats);
      var dur = Math.min(n.duration, this.clipBeats - start);
      if (dur <= 1e-6) { start = 0; dur = Math.min(this.clipBeats, 1); }
      out.push({ id: n.id, pitch: n.pitch, start: Math.round(start * 1e6) / 1e6, duration: Math.round(dur * 1e6) / 1e6, velocity: n.velocity });
    }
    this.notes = out; this.selectedOutKey = null;
    this._recomputePreview(); this.rangeKey = ''; this.inputDirty = true; this.outputDirty = true;
    this._afterChange(); this._centerOn(this._focusPitch(), true);
  };
  Studio.prototype.togglePlay = function () { if (this.playing) this.stop(); else this.play(); };
  Studio.prototype.play = function () {
    if (this.playing) return;
    if (!this.notes.length) {
      this.statusEl.textContent = 'Najpierw narysuj akord w górnej rolce';
      this.statusEl.classList.add('warn');
      return;
    }
    if (this.audioOn) this.audio.setEnabled(true);
    var self = this;
    this.audio.silence();
    this.playing = true; this.currentLoop = 0; this.selectedOutKey = null; this.forecastEvents = []; this._forecastKey = ''; this._activeChordKey = '';
    this.paramsVersion++; this.inputVersion++;
    this.runner = new T.Runner({
      params: this.params, bpm: this.bpm, beatsPerBar: this.bpb, notes: this.notes, clipBeats: this.clipBeats,
      onEvent: function (ev) {
        if (self.audioOn) self.audio.note(ev, 60000 / self.bpm);
        self.outputDirty = true;
      }
    });
    var now = this.nowMs();
    this.runner.start(now);
    this.lastNow = now; this.lastSnap = this.runner.snapshot(now); this.lastSimState = this.runner.sim.state(now);
    this.inputDirty = true; this.outputDirty = true;
    this._updateTransportUi();
    this._ensureRange();
    this._redrawAll();
    this._emitLcd();
    this._raf = 0;
    this._scheduleFrame();
    if (this.opts.onPlayingChange) this.opts.onPlayingChange(true);
  };
  Studio.prototype._stopInternal = function (keepPreview) {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = 0; }
    if (this.runner) {
      try { this.runner.stop(this.nowMs()); } catch (e) { /* ignore */ }
    }
    this.audio.silence();
    this.playing = false; this.runner = null; this.currentLoop = 0; this.lastSnap = null; this.lastSimState = null;
    this.forecastEvents = []; this._forecastKey = ''; this.selectedOutKey = null; this.selectedIds = {}; this.primaryId = null;
    this.currentLoop = 0; this._activeChordKey = '';
    if (!keepPreview) {
      this._recomputePreview();
      this.rangeKey = ''; this.inputDirty = true; this.outputDirty = true;
      this._updateTransportUi();
      if (this.range) { this._ensureRange(); this._redrawAll(); this._emitLcd(); }
    }
    if (this.opts.onPlayingChange) this.opts.onPlayingChange(false);
  };
  Studio.prototype.stop = function () {
    if (!this.playing) return;
    this._stopInternal(false);
    this._updateTransportUi();
    if (this.range) { this._ensureRange(); this._redrawAll(); this._emitLcd(); }
  };
  Studio.prototype.panic = function () {
    if (this.playing) this._stopInternal(false);
    else { this.selectedIds = {}; this.primaryId = null; this.selectedOutKey = null; this.inputDirty = true; this.outputDirty = true; if (this.range) { this._redrawAll(); } }
    this._centerOn(this._focusPitch(), true);
  };
  Studio.prototype.restartStop = function () {
    if (this.playing) this._stopInternal(false);
    this.selectedOutKey = null;
    this._updateTransportUi();
    if (this.range) { this._ensureRange(); this._redrawAll(); this._emitLcd(); }
    this._centerOn(this._focusPitch(), true);
  };
  Studio.prototype._updateTransportUi = function () {
    if (!this.playBtn) return;
    this.playBtn.setAttribute('aria-pressed', this.playing ? 'true' : 'false');
    this.playBtn.classList.toggle('is-playing', this.playing);
    this.playLabel.textContent = this.playing ? 'Stop' : 'Zagraj';
    this.playIco.textContent = this.playing ? '■' : '▶';
    this.statusEl.classList.remove('warn');
    if (this.playing) { this.statusEl.textContent = 'Na żywo · obieg ' + (this.currentLoop + 1) + ' · takt ' + (Math.floor(this.lastSnap ? this.lastSnap.clipBeat / this.bpb + 1e-7 : 0) + 1); this.statusEl.classList.add('live'); }
    else { this.statusEl.textContent = 'Podgląd · gotowe'; this.statusEl.classList.remove('live'); }
  };
  Studio.prototype._scheduleFrame = function () {
    var self = this;
    this._raf = requestAnimationFrame(function (now) { self._frame(now); });
  };
  Studio.prototype._frame = function (now) {
    if (!this.playing || !this.runner) return;
    this.lastNow = now;
    var snap = this.runner.tick(now);
    if (!snap) { this._scheduleFrame(); return; }
    var prevLoop = this.currentLoop;
    this.currentLoop = snap.loop;
    this.lastSnap = snap;
    this.lastSimState = this.runner.sim.state(now);
    var loopChanged = this.currentLoop !== prevLoop;
    if (loopChanged) { this.selectedOutKey = null; this._forecastKey = ''; this.outputDirty = true; this.inputDirty = true; }
    // podświetlenie aktualnie trzymanego akordu w górnej rolce
    var chordKey = this.runner.chordAtBeat(snap.clipBeat).join(',');
    if (chordKey !== this._activeChordKey) { this._activeChordKey = chordKey; this.inputDirty = true; }
    this._ensureForecast(now);
    this._ensureRange();
    if (this.inputDirty || this.outputDirty) this._redrawAll();
    else { this._updatePlayheadDom(); if (!this._lastLcdPaint || now - this._lastLcdPaint > 30) { this._emitLcd(); this._lastLcdPaint = now; } }
    if (this.statusEl) {
      var bar = Math.floor(snap.clipBeat / this.bpb + 1e-7) + 1;
      this.statusEl.textContent = 'Na żywo · obieg ' + (this.currentLoop + 1) + ' · takt ' + bar;
    }
    this._scheduleFrame();
  };

  Studio.prototype._ensureForecast = function (now) {
    if (!this.playing || !this.runner) { this.forecastEvents = []; return; }
    var key = this.currentLoop + ':' + this.paramsVersion + ':' + this.inputVersion;
    if (this._forecastKey === key) return;
    var snap = this.lastSnap;
    if (!snap) return;
    var horizon = Math.max(0.25, (this.currentLoop + 1) * this.clipBeats - snap.absBeat + 0.05);
    try { this.forecastEvents = this.runner.forecast(now, horizon) || []; } catch (e) { this.forecastEvents = []; }
    this._forecastKey = key;
    this.outputDirty = true;
  };

  // ------------------------------------------------------------------ LCD state
  Studio.prototype._emitLcd = function () {
    if (!this.opts.onLcd) return;
    this.opts.onLcd(this.buildLcdState());
  };
  Studio.prototype.buildLcdState = function () {
    var p = this.params, bpb = this.bpb, clipBeats = this.clipBeats;
    var S = {
      running: 0, bar: 0, beat: 0, effA: 1, k: 0, nomA: 1, start: p.startnotes, target: p.targetnotes,
      drift: 0, driftSteps: p.driftsteps, driftBars: p.driftbars, evolveBars: p.evolvebars, octaves: p.octaves,
      agate: p.agate, bgate: p.bgate, aoct: p.aoct, boct: p.boct, velocity: p.velocity, accent: p.accent,
      aOn: p.aon ? 1 : 0, bOn: p.bon ? 1 : 0, hold: p.hold ? 1 : 0,
      aRate: M.rateLabel(p.arate, p.aratemode), bRate: M.rateLabel(p.brate, p.bratemode),
      aRateMode: M.RATE_MODE_LABELS[p.aratemode], bRateMode: M.RATE_MODE_LABELS[p.bratemode],
      aShape: M.SHAPE_LABELS[p.ashape], bShape: M.SHAPE_LABELS[p.bshape],
      aOffset: p.aoffset, bOffset: p.boffset, bOffsetStatic: p.boffset,
      aLast: -1, bLast: -1, aNote: -1, bNote: -1,
      bpm: Math.round(this.bpm * 10) / 10, beatsPerBar: bpb,
      lad: [], cyc: null, tr: { a: [], b: [] }, pv: { a: [], b: [] },
      groove: M.grooveDisplayState(p)
    };
    if (this.playing && this.runner && this.lastSnap) {
      var st = this.lastSimState || this.runner.sim.state(this.lastNow);
      var chord = this.runner.chordAtBeat(this.lastSnap.clipBeat);
      var lad = st.ladder || M.buildLadder(chord, p.octaves);
      S.running = 1; S.bar = st.bar; S.beat = st.beat; S.k = st.k; S.effA = st.effA; S.nomA = st.nomA;
      S.drift = st.drift; S.aLast = st.aLast; S.bLast = st.bLast; S.lad = lad;
      S.bOffset = st.bOffset; S.bOffsetStatic = st.bOffsetStatic;
      S.cyc = M.sequenceCycle(p, st.k, bpb);
      var evs = this.runner.events;
      var winA = [], winB = [];
      for (var i = 0; i < evs.length; i++) {
        var e = evs[i];
        if (e.beats < st.beat - 3 * bpb - 1) continue;
        var arr = [e.k, e.beats, e.pitch, e.durationBeats, e.velocity, e.accent ? 1 : 0, e.A, e.ladderLen];
        if (e.voice === 'A') winA.push(arr); else winB.push(arr);
      }
      S.tr = { a: winA, b: winB };
      var pvA = [], pvB = [];
      var fc = this.forecastEvents || [];
      for (var j = 0; j < fc.length; j++) {
        var f = fc[j];
        if (f.beats < st.beat - 0.25) continue;
        var arr2 = [f.k, f.beats, f.pitch, f.durationBeats, f.velocity, f.accent ? 1 : 0, f.A, f.ladderLen];
        if (f.voice === 'A') pvA.push(arr2); else pvB.push(arr2);
      }
      S.pv = { a: pvA, b: pvB };
    } else {
      var ch = T.chordAt(this.notes, clipBeats, 0);
      var l2 = M.buildLadder(ch, p.octaves);
      S.k = l2.length; S.lad = l2;
      S.nomA = M.activeCountAtBar(p, 0); S.effA = l2.length ? Math.min(l2.length, S.nomA) : S.nomA;
      S.cyc = M.sequenceCycle(p, l2.length, bpb);
      var pv = T.previewHeld(p, ch, this.bpm, bpb, 1);
      S.pv = { a: pv.a, b: pv.b };
    }
    return S;
  };

  // helpers for App
  Studio.prototype.getSnapshotInfo = function () {
    return {
      bpm: this.bpm, meter: this.meter, bpb: this.bpb, loopBars: this.loopBars, clipBeats: this.clipBeats,
      playing: this.playing, notes: this.notes.length
    };
  };

  root.MorphStudio = Studio;
}(typeof globalThis !== 'undefined' ? globalThis : window));
