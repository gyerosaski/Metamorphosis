/*
 * Metamorphosis — oś czasu dla dokumentacji.
 *
 * Czysty moduł (UMD): zamienia klip nut (akordy w czasie) + parametry urządzenia
 * na przebieg A/B. Offline korzysta z dokładnie tych samych reguł co model
 * (MetamorphosisModel.Sim), a Runner prowadzi ten sam proces na żywo.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.MetamorphosisTimeline = factory(root.MetamorphosisModel);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (M) {
  'use strict';

  var EPS = 1e-7;

  function mod(a, m) {
    a = Number(a) || 0; m = Number(m) || 0;
    if (!(m > 0)) return 0;
    var r = a % m;
    return r < 0 ? r + m : r;
  }
  function posMod(a, m) {
    var r = mod(a, m);
    return (r < EPS) ? 0 : r;
  }
  function round6(v) { return Math.round((Number(v) || 0) * 1e6) / 1e6; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

  // Normalizuje nuty klipu do postaci {pitch,start,duration,velocity}, przyciętej do pętli.
  function normalizeNotes(notes, clipBeats) {
    var out = [];
    if (!notes || !notes.length) return out;
    clipBeats = Math.max(0.25, Number(clipBeats) || 4);
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i] || {};
      var pitch = clamp(Math.round(Number(n.pitch)), 0, 127);
      if (!isFinite(pitch)) continue;
      var start = posMod(Number(n.start), clipBeats);
      var dur = Number(n.duration);
      if (!isFinite(dur) || dur <= 0) dur = clipBeats;
      dur = Math.min(dur, clipBeats - start);
      if (dur <= EPS) continue;
      out.push({
        id: n.id || ('n' + i), pitch: pitch, start: round6(start),
        duration: round6(Math.max(0.0625, dur)), velocity: clamp(Math.round(Number(n.velocity) || 100), 1, 127)
      });
    }
    out.sort(function (a, b) { return a.start - b.start || a.pitch - b.pitch; });
    return out;
  }

  // Zbiór wysokości trzymanych w danym punkcie pętli (beat modulo clipBeats).
  function chordAt(notes, clipBeats, beat) {
    var b = posMod(beat, clipBeats);
    var set = {};
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var end = n.start + n.duration;
      if ((b >= n.start - EPS && b < end - EPS) || (end > clipBeats + EPS && b < end - clipBeats - EPS)) {
        set[n.pitch] = true;
      }
    }
    return Object.keys(set).map(Number).sort(function (a, b2) { return a - b2; });
  }

  // Punkty zmiany akordu w jednym obiegu pętli, z listami on/off.
  function buildTransitions(notes, clipBeats) {
    notes = normalizeNotes(notes, clipBeats);
    clipBeats = Math.max(0.25, Number(clipBeats) || 4);
    var mark = { 0: true };
    for (var i = 0; i < notes.length; i++) {
      var s = posMod(notes[i].start, clipBeats);
      var e = posMod(notes[i].start + notes[i].duration, clipBeats);
      mark[round6(s)] = true;
      if (Math.abs(e) > EPS) mark[round6(e)] = true; // koniec na granicy pętli = zmiana przy beat 0
    }
    var beats = Object.keys(mark).map(Number).filter(function (b) { return b >= 0 && b < clipBeats - EPS; });
    beats.sort(function (a, b) { return a - b; });
    var out = [];
    if (!notes.length) return { notes: notes, changes: out, chordAt: function (b) { return chordAt(notes, clipBeats, b); } };
    // Stan przed beat 0 to akord z końca poprzedniego obiegu — dzięki temu
    // przy zawinięciu pętli Note Off ostatniego akordu trafia przed Note On pierwszego.
    var prev = chordAt(notes, clipBeats, clipBeats - 1e-4);
    var prevKey = '';
    for (var j = 0; j < beats.length; j++) {
      var cur = chordAt(notes, clipBeats, beats[j]);
      var curSet = {}; cur.forEach(function (p) { curSet[p] = true; });
      var prevSet = {}; prev.forEach(function (p) { prevSet[p] = true; });
      var wrap = (j === 0);
      // Dla pierwszego obiegu beat 0 startuje z pustym stanem (wszystkie nuty akordu
      // dostają Note On). Przy kolejnych zawinięciach pętli nuty wspólne zostają
      // trzymane, a różnica jest przełączana (loopOn/loopOff).
      var on = wrap ? cur.slice() : cur.filter(function (p) { return !prevSet[p]; });
      var off = wrap ? [] : prev.filter(function (p) { return !curSet[p]; });
      var loopOn = wrap ? cur.filter(function (p) { return !prevSet[p]; }) : on;
      var loopOff = prev.filter(function (p) { return !curSet[p]; });
      out.push({
        beat: beats[j], onPitches: on, offPitches: off,
        loopOnPitches: loopOn, loopOffPitches: loopOff, allPitches: cur.slice()
      });
      prev = cur;
    }
    return { notes: notes, changes: out, chordAt: function (b) { return chordAt(notes, clipBeats, b); } };
  }

  function pitchesOfHeld(held) {
    var out = [];
    for (var k in held) if (Object.prototype.hasOwnProperty.call(held, k)) out.push(Number(k));
    out.sort(function (a, b) { return a - b; });
    return out;
  }

  // Zmiana akordu klipu. Z włączonym Hold klip wysyła pełny zestaw Note Off/On,
  // więc nowy akord zastępuje zapamiętany zamiast tylko różnicy wysokości.
  function applyCurrentChord(sim, cur, atMs) {
    var wasRunning = sim.running;
    var curSet = {};
    for (var c = 0; c < cur.length; c++) curSet[cur[c]] = true;
    if (sim.P.hold) {
      // Note Off tylko dla fizycznie trzymanych nut (czyszczą down; held zostaje),
      // potem pełny nowy akord: pierwszy Note On zastępuje zapamiętany akord.
      var physical = pitchesOfHeld(sim.down);
      for (var oi = 0; oi < physical.length; oi++) sim.noteOff(physical[oi], atMs);
      for (var ni = 0; ni < cur.length; ni++) sim.noteOn(cur[ni], 100, 0, atMs);
      return !wasRunning && cur.length > 0;
    }
    var old = pitchesOfHeld(sim.held);
    for (var i = 0; i < old.length; i++) if (!curSet[old[i]]) sim.noteOff(old[i], atMs);
    var toOn = cur.filter(function (p) { return !sim.held[p]; });
    for (var j = 0; j < toOn.length; j++) sim.noteOn(toOn[j], 100, 0, atMs);
    return !wasRunning && toOn.length > 0;
  }

  function enrichOn(meta, originBeat, clipBeats) {
    var clipBeat = originBeat + Number(meta.beats || 0);
    var x = mod(clipBeat, clipBeats);
    if (Math.abs(x - clipBeats) < 1e-6 || Math.abs(x) < 1e-9) x = 0;
    return {
      kind: 'on', voice: meta.voice, isA: meta.voice === 'A', pitch: meta.pitch,
      velocity: meta.velocity, time: meta.time,
      beats: meta.beats, clipBeat: clipBeat, beat: x, xBeat: x,
      durationBeats: meta.durationBeats, stepBeats: meta.stepBeats,
      bar: meta.bar, k: meta.k, idx: meta.idx, ladderIndex: meta.ladderIndex,
      basePitch: meta.basePitch, accentApplied: meta.accentApplied, accent: meta.accentApplied > 0,
      A: meta.A, ladderLen: meta.ladderLen, shape: meta.shape, shapeLabel: meta.shapeLabel,
      offset: meta.offset, staticOffset: meta.staticOffset, drift: meta.drift,
      gate: meta.gate, octave: meta.octave, rateLabel: meta.rateLabel,
      rateModeLabel: meta.rateModeLabel, patternStep: meta.patternStep,
      loop: Math.floor((clipBeat + 1e-6) / clipBeats),
      loopBeat: mod(clipBeat, clipBeats), originBeat: originBeat
    };
  }

  /*
   * Deterministyczny render klipu: loops pełnych obiegów pętli.
   * Zwraca zdarzenia Note On z pozycją w czasie pętli (xBeat) i czasu procesu (beats).
   */
  function render(options) {
    options = options || {};
    var bpm = Number(options.bpm) > 0 ? Number(options.bpm) : 120;
    var bpb = Number(options.beatsPerBar) > 0 ? Number(options.beatsPerBar) : 4;
    var clipBeats = Math.max(0.25, Number(options.clipBeats) || ((Number(options.clipBars) || 4) * bpb));
    var loops = Math.max(1, Math.round(Number(options.loops) || 1));
    var params = M.cloneDefaults();
    if (options.params) for (var k in options.params) if (Object.prototype.hasOwnProperty.call(options.params, k)) params[k] = options.params[k];
    var transInfo = buildTransitions(options.notes || [], clipBeats);
    var notes = transInfo.notes;
    var changes = transInfo.changes;
    var msPerBeat = 60000.0 / bpm;
    var totalBeats = clipBeats * loops;
    var totalMs = totalBeats * msPerBeat;

    // Rozwinięcie zmian akordu na kolejne obiegi.
    var schedule = [];
    for (var l = 0; l < loops; l++) {
      for (var c = 0; c < changes.length; c++) {
        schedule.push({
          absBeat: l * clipBeats + changes[c].beat,
          onPitches: l === 0 ? changes[c].onPitches : changes[c].loopOnPitches,
          offPitches: l === 0 ? (changes[c].beat > EPS ? changes[c].offPitches : []) : changes[c].loopOffPitches,
          allPitches: changes[c].allPitches
        });
      }
    }
    schedule.sort(function (a, b) { return a.absBeat - b.absBeat; });

    var events = [];
    var originBeat = 0;
    var sim = new M.Sim({ params: params, bpm: bpm, beatsPerBar: bpb });
    sim.onMidi = function (bytes, meta) {
      if (meta && meta.kind === 'on') events.push(enrichOn(meta, originBeat, clipBeats));
    };

    var si = 0;
    function applyUntil(absBeat) {
      while (si < schedule.length && schedule[si].absBeat <= absBeat + 1e-7) {
        var ch = schedule[si++];
        var atMs = ch.absBeat * msPerBeat;
        var started = applyCurrentChord(sim, ch.allPitches, atMs);
        if (started) originBeat = ch.absBeat;
      }
    }

    // Krok 4 ms, zgodnie z TICK_MS silnika. Ostatni tick obejmuje jeszcze wybrzmienie bramki.
    var stepMs = M.TICK_MS;
    var limit = Math.ceil(totalMs / stepMs) * stepMs;
    for (var t = 0; t <= limit + EPS; t += stepMs) {
      applyUntil(t / msPerBeat);
      sim.tick(t);
    }
    // Domykamy ewentualne nuty uruchomione w ostatnim ticku przez dodatkowy tick.
    applyUntil(totalBeats);
    sim.tick(limit + stepMs);

    events.sort(function (a, b) { return a.clipBeat - b.clipBeat || (a.voice === b.voice ? 0 : (a.voice === 'A' ? -1 : 1)) || a.pitch - b.pitch; });
    return {
      events: events, clipBeats: clipBeats, loops: loops, totalBeats: totalBeats,
      bpm: bpm, beatsPerBar: bpb, msPerBeat: msPerBeat, changes: changes, notes: notes
    };
  }

  // Podgląd "trzymanego akordu" (bez zmian w czasie) na potrzeby LCD w spoczynku.
  function previewHeld(params, pitches, bpm, bpb, bars) {
    var outA = [], outB = [], events = [];
    var b = Number(bpb) > 0 ? Number(bpb) : 4;
    var horizon = (Number(bars) || 2) * b;
    if (!pitches || !pitches.length) return { events: events, a: outA, b: outB };
    for (var vi = 0; vi < 2; vi++) {
      var voice = vi === 0 ? 'A' : 'B';
      var rate = voice === 'A' ? params.arate : params.brate;
      var mode = voice === 'A' ? params.aratemode : params.bratemode;
      var onFlag = voice === 'A' ? params.aon : params.bon;
      if (!onFlag) continue;
      var stepB = M.rateBeats(rate, mode);
      var k = 0;
      var cur = M.emptyCursor();
      while (k < 512) {
        var item = M.effectiveStep(params, pitches, voice, k, bpm || 120, b, cur);
        if (!item) break;
        if (item.effBeat >= horizon - EPS) break;
        var info = item.info;
        for (var i = 0; i < info.notes.length; i++) {
          var n = info.notes[i];
          if (!n.playable) continue;
          var vel = item.velocities[i];
          var ev = {
            kind: 'on', voice: voice, isA: voice === 'A', pitch: n.pitch, velocity: vel,
            beat: item.effBeat, clipBeat: item.effBeat, xBeat: item.effBeat, beats: item.effBeat,
            nominalBeats: info.beats, grooveShift: item.effBeat - info.beats,
            durationBeats: info.durationBeats, stepBeats: info.stepBeats,
            bar: info.bar, k: k, idx: n.idx, ladderIndex: n.ladderIndex, basePitch: n.basePitch,
            accentApplied: n.accentApplied, accent: n.accentApplied > 0, A: info.A,
            ladderLen: info.ladderLen, shape: info.shape, shapeLabel: info.shapeLabel,
            offset: info.offset, staticOffset: info.staticOffset, drift: info.drift, gate: info.gate,
            octave: info.octave, rateLabel: info.rateLabel, rateModeLabel: info.rateModeLabel,
            patternStep: info.patternStep
          };
          events.push(ev);
          var arr = [k, item.effBeat, n.pitch, info.durationBeats, vel, n.accentApplied > 0 ? 1 : 0, info.A, info.ladderLen];
          if (voice === 'A') outA.push(arr); else outB.push(arr);
        }
        k++;
      }
    }
    events.sort(function (p, q) { return p.beat - q.beat || (p.voice === q.voice ? 0 : (p.voice === 'A' ? -1 : 1)) || p.pitch - q.pitch; });
    return { events: events, a: outA, b: outB };
  }

  // Kopia stanu Sym do prognozy (bez bieżących aktywnych nut — zbieramy tylko przyszłe Note On).
  function forkSim(sim) {
    var f = new M.Sim({ params: sim.P, bpm: sim.bpm, beatsPerBar: sim.beatsPerBar });
    for (var k in sim.P) if (Object.prototype.hasOwnProperty.call(sim.P, k)) f.P[k] = sim.P[k];
    f.running = sim.running; f.startMs = sim.startMs; f.nextA = sim.nextA; f.nextB = sim.nextB;
    f.scanA = sim.scanA; f.scanB = sim.scanB;
    f.pending = sim.pending ? sim.pending.slice() : [];
    f.cursorA = sim.cursorA ? { prev: sim.cursorA.prev, prevQB: sim.cursorA.prevQB } : M.emptyCursor();
    f.cursorB = sim.cursorB ? { prev: sim.cursorB.prev, prevQB: sim.cursorB.prevQB } : M.emptyCursor();
    f.held = {}; for (var h in sim.held) if (Object.prototype.hasOwnProperty.call(sim.held, h)) f.held[h] = true;
    f.down = {}; for (var d in sim.down) if (Object.prototype.hasOwnProperty.call(sim.down, d)) f.down[d] = true;
    f.emptySince = sim.emptySince; f.outCh = sim.outCh;
    f.lastIdxA = sim.lastIdxA; f.lastIdxB = sim.lastIdxB;
    f.lastNoteA = sim.lastNoteA; f.lastNoteB = sim.lastNoteB;
    f.active = [];
    return f;
  }

  /*
   * Runner — proces na żywo. Klip jest pętlony w czasie rzeczywistym; zmiany
   * akordu trafiają do Sym w chwili granicy, a proces nie resetuje się przy pętli.
   */
  function Runner(options) {
    options = options || {};
    this.params = options.params ? options.params : M.cloneDefaults();
    this.bpm = Number(options.bpm) > 0 ? Number(options.bpm) : 120;
    this.beatsPerBar = Number(options.beatsPerBar) > 0 ? Number(options.beatsPerBar) : 4;
    this.clipBeats = Math.max(0.25, Number(options.clipBeats) || ((Number(options.clipBars) || 4) * this.beatsPerBar));
    this.notes = [];
    this.onEvent = options.onEvent || function () {};
    this.onReset = options.onReset || function () {};
    this.sim = null;
    this.t0 = 0;
    this.running = false;
    this.changeIdx = 0;
    this.originBeat = 0;
    this.events = [];
    this.setInput(options.notes || []);
  }

  Runner.prototype.msPerBeat = function () { return 60000.0 / this.bpm; };

  Runner.prototype.setInput = function (notes, now) {
    var tr = buildTransitions(notes || [], this.clipBeats);
    this.notes = tr.notes;
    this.changes = tr.changes;
    if (!this.running || !this.sim) return;
    if (now === undefined) now = this.nowMs();
    if (!this.changes.length) {
      var held = pitchesOfHeld(this.sim.held);
      for (var i = 0; i < held.length; i++) this.sim.noteOff(held[i], now);
      this.changeIdx = 0;
      return;
    }
    // Po edycji klipu w trakcie gry przestawiamy wskaźnik na najbliższą przyszłą zmianę.
    var absBeat = Math.max(0, (now - this.t0) / this.msPerBeat());
    var count = this.changes.length;
    var loop = Math.floor((absBeat + EPS) / this.clipBeats);
    var local = absBeat - loop * this.clipBeats;
    var idx = 0;
    while (idx < count && this.changes[idx].beat <= local + EPS) idx++;
    if (idx >= count) { idx = 0; loop++; }
    this.changeIdx = loop * count + idx;
  };

  Runner.prototype.setParams = function (params) {
    if (!this.sim) { this.params = params; return; }
    for (var k in params) {
      if (!Object.prototype.hasOwnProperty.call(params, k)) continue;
      if (this.sim.P[k] !== params[k]) this.sim.setParam(k, params[k], this.nowMs());
    }
    // P jest współdzielone przez referencję: aktualizujemy też własną kopię.
    for (var k2 in this.sim.P) if (Object.prototype.hasOwnProperty.call(this.sim.P, k2)) this.params[k2] = this.sim.P[k2];
  };

  Runner.prototype.nowMs = function () {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
  };

  Runner.prototype.start = function (now) {
    if (now === undefined) now = this.nowMs();
    this.t0 = now;
    this.running = true;
    this.changeIdx = 0;
    this.originBeat = 0;
    this.events = [];
    var self = this;
    var sim = new M.Sim({ params: this.params, bpm: this.bpm, beatsPerBar: this.beatsPerBar });
    sim.onMidi = function (bytes, meta) {
      if (meta && meta.kind === 'on') {
        var ev = enrichOn(meta, self.originBeat, self.clipBeats);
        self.events.push(ev);
        if (self.events.length > 1200) self.events.splice(0, self.events.length - 800);
        self.onEvent(ev);
      }
    };
    this.sim = sim;
    this._syncInput(0, now);
    sim.tick(now);
    return this;
  };

  Runner.prototype._applyChange = function (absBeat, atMs) {
    var sim = this.sim;
    var cur = chordAt(this.notes, this.clipBeats, absBeat);
    var started = applyCurrentChord(sim, cur, atMs);
    if (started) this.originBeat = absBeat;
  };

  Runner.prototype._syncInput = function (absBeat, now) {
    if (!this.sim || !this.changes.length) return;
    var count = this.changes.length;
    var guard = 0;
    while (guard++ < 512) {
      var loop = Math.floor(this.changeIdx / count);
      var ch = this.changes[this.changeIdx % count];
      var changeBeat = loop * this.clipBeats + ch.beat;
      if (changeBeat > absBeat + 1e-7) break;
      var atMs = this.t0 + changeBeat * this.msPerBeat();
      this._applyChange(changeBeat, atMs);
      this.changeIdx++;
      // Na starcie zmiana 0 jest zawsze pierwszą; kolejna w tej samej chwili nie występuje.
    }
  };

  Runner.prototype.tick = function (now) {
    if (!this.running || !this.sim) return null;
    if (now === undefined) now = this.nowMs();
    var absBeat = Math.max(0, (now - this.t0) / this.msPerBeat());
    this._syncInput(absBeat, now);
    this.sim.tick(now);
    return this.snapshot(now);
  };

  Runner.prototype.snapshot = function (now) {
    if (now === undefined) now = this.nowMs();
    if (!this.sim) return null;
    var absBeat = this.running ? Math.max(0, (now - this.t0) / this.msPerBeat()) : 0;
    var st = this.sim.state(now);
    st.absBeat = absBeat;
    st.clipBeat = mod(absBeat, this.clipBeats);
    st.loop = Math.floor((absBeat + 1e-9) / this.clipBeats);
    st.loopBeat = st.clipBeat;
    st.originBeat = this.originBeat;
    return st;
  };

  Runner.prototype.stop = function (now) {
    if (!this.sim) { this.running = false; return; }
    if (now === undefined) now = this.nowMs();
    this.sim.held = {};
    this.sim.down = {};
    this.sim.stopFromIdle(now);
    this.running = false;
    this.onReset('stop');
  };

  Runner.prototype.panic = function (now) {
    if (!this.sim) { this.running = false; return; }
    if (now === undefined) now = this.nowMs();
    this.sim.panic(now);
    this.running = false;
    this.events = [];
    this.onReset('panic');
  };

  Runner.prototype.chordAtBeat = function (beat) { return chordAt(this.notes, this.clipBeats, beat); };

  /*
   * Prognoza przyszłych zdarzeń od chwili `now` na `horizonBeats` do przodu.
   * Klonuje bieżący stan procesu i prowadzi go bez efektów ubocznych.
   */
  Runner.prototype.forecast = function (now, horizonBeats) {
    if (!this.running || !this.sim) return [];
    now = (now === undefined) ? this.nowMs() : now;
    var f = forkSim(this.sim);
    this.sim.tick(now);
    // Kopia po ticku, żeby nextA/nextB i aktywne nuty były aktualne.
    f = forkSim(this.sim);
    var out = [];
    var origin = { beat: this.originBeat };
    f.onMidi = function (bytes, meta) {
      if (meta && meta.kind === 'on') out.push(enrichOn(meta, origin.beat, this.clipBeats));
    }.bind(this);
    var msPerBeat = this.msPerBeat();
    var absBeat = Math.max(0, (now - this.t0) / msPerBeat);
    var absEnd = absBeat + Math.max(0, Number(horizonBeats) || 0);
    var clipBeats = this.clipBeats;
    var changes = this.changes;
    var count = changes.length;
    // Zaplanuj zmiany akordu po bieżącej chwili.
    var sched = [];
    if (count) {
      var firstOrd = Math.floor(this.changeIdx / count) * count + (this.changeIdx % count);
      // Zmiany o indeksie < changeIdx zostały już zastosowane; zaczynamy od changeIdx.
      for (var ord = this.changeIdx; ord < this.changeIdx + 200; ord++) {
        var loop = Math.floor(ord / count);
        var cb = loop * clipBeats + changes[ord % count].beat;
        if (cb > absEnd + EPS) break;
        if (cb > absBeat + 1e-7) sched.push({ absBeat: cb });
      }
    }
    var si = 0;
    function applyUntil(b) {
      while (si < sched.length && sched[si].absBeat <= b + 1e-7) {
        var cb = sched[si++].absBeat;
        var atMs = this.t0 + cb * msPerBeat;
        var cur = chordAt(this.notes, clipBeats, cb);
        var started = applyCurrentChord(f, cur, atMs);
        if (started) origin.beat = cb;
      }
    }
    applyUntil.call(this, absBeat);
    var horizonMs = (absEnd - absBeat) * msPerBeat;
    var stepMs = M.TICK_MS;
    for (var el = stepMs; el <= horizonMs + EPS; el += stepMs) {
      var t = now + el;
      applyUntil.call(this, absBeat + el / msPerBeat);
      f.tick(t);
    }
    out.sort(function (a, b) { return a.clipBeat - b.clipBeat || a.pitch - b.pitch; });
    return out;
  };

  return {
    normalizeNotes: normalizeNotes, chordAt: chordAt, buildTransitions: buildTransitions,
    render: render, previewHeld: previewHeld, Runner: Runner, forkSim: forkSim,
    mod: mod, posMod: posMod
  };
}));
