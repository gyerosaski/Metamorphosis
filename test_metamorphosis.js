#!/usr/bin/env node
/*
 * Headless tests for Metamorphosis (Max js engine in metamorphosis.js).
 * Runs the real Max JS source in a Node vm with tiny Task/LiveAPI/outlet stubs.
 * Usage: node test_metamorphosis.js   (from the Metamorphosis repo root)
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failures.push(name + ': ' + e.message); console.log('FAIL ' + name + ' — ' + e.message); }
}
function eq(actual, expected, msg) {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(actual)), expected, msg || 'value mismatch');
}

function loadEngine() {
  const midi = [];
  const display = [];
  const observers = [];
  const song = { tempo: 120, num: 4, den: 4 };
  const sandbox = {
    outlet: function () {
      const a = Array.prototype.slice.call(arguments);
      if (a[0] === 0) midi.push(a.slice(1));
      if (a[0] === 1) display.push(a.slice(1));
    },
    post: function () {},
    include: function (filename) {
      const file = path.join(__dirname, filename);
      if (!fs.existsSync(file)) throw new Error('include not found: ' + filename);
      const code = fs.readFileSync(file, 'utf8');
      new vm.Script(code, { filename: filename }).runInContext(ctx);
    },
    Task: function (fn, ctx) { this.interval = 0; this.repeat = function () {}; },
    LiveAPI: function (cb, path) {
      const self = this;
      self.path = path;
      self.callback = cb || null;
      self.observed = null;
      Object.defineProperty(self, 'property', {
        get: function () { return self.observed; },
        set: function (p) {
          self.observed = p;
          observers.push({ path: path, property: p, cb: cb });
        }
      });
      this.get = function (prop) {
        if (prop === 'tempo') return [String(song.tempo)];
        if (prop === 'signature_numerator') return [String(song.num)];
        if (prop === 'signature_denominator') return [String(song.den)];
        return ['0'];
      };
    },
  };
  const ctx = vm.createContext(sandbox);
  const code = fs.readFileSync(path.join(__dirname, 'metamorphosis.js'), 'utf8');
  new vm.Script(code, { filename: 'metamorphosis.js' }).runInContext(ctx);
  return {
    sb: sandbox, midi, display, song, observers,
    emitTempo: function (value, propName) {
      song.tempo = Number(value);
      const prop = propName || 'tempo';
      for (const o of observers) {
        if (o.property === 'tempo' && typeof o.cb === 'function') o.cb([prop, String(value)]);
      }
    }
  };
}

function setParams(sb, obj) {
  for (const k of Object.keys(obj)) {
    assert.strictEqual(typeof sb[k], 'function', 'missing setter ' + k);
    sb[k](obj[k]);
  }
}

// --- 1. pure logic: active count, drift, contours, ladder
test('active count: additive 2->6 every 2 bars', () => {
  const { sb } = loadEngine();
  setParams(sb, { startnotes: 2, targetnotes: 6, evolvebars: 2 });
  const got = []; for (let b = 0; b < 10; b++) got.push(sb.activeCountAtBar(b));
  eq(got, [2, 2, 3, 3, 4, 4, 5, 5, 6, 6]);
});
test('active count: subtractive 6->2 every 1 bar, then plateau', () => {
  const { sb } = loadEngine();
  setParams(sb, { startnotes: 6, targetnotes: 2, evolvebars: 1 });
  const got = []; for (let b = 0; b < 7; b++) got.push(sb.activeCountAtBar(b));
  eq(got, [6, 5, 4, 3, 2, 2, 2]);
});
test('active count: static start=target', () => {
  const { sb } = loadEngine();
  setParams(sb, { startnotes: 4, targetnotes: 4, evolvebars: 1 });
  eq([0, 1, 2, 3].map(b => sb.activeCountAtBar(b)), [4, 4, 4, 4]);
});
test('drift: +1 step every 2 bars, off at 0, +2 every bar', () => {
  const { sb } = loadEngine();
  setParams(sb, { driftbars: 2, driftsteps: 1 });
  eq([0, 1, 2, 3, 4, 5, 6, 7].map(b => sb.driftAtBar(b)), [0, 0, 1, 1, 2, 2, 3, 3]);
  setParams(sb, { driftbars: 0, driftsteps: 2 });
  eq([0, 1, 2, 3].map(b => sb.driftAtBar(b)), [0, 0, 0, 0]);
  setParams(sb, { driftbars: 1, driftsteps: 2 });
  eq([0, 1, 2, 3].map(b => sb.driftAtBar(b)), [0, 2, 4, 6]);
});
test('contours: Up, Down, UpDown, DownUp, OutIn, InOut', () => {
  const { sb } = loadEngine();
  const C = (shape, A, n) => { const out = []; for (let k = 0; k < n; k++) out.push(sb.contourIndex(shape, k, A)); return out; };
  eq(C(0, 4, 6), [0, 1, 2, 3, 0, 1]);
  eq(C(1, 4, 6), [3, 2, 1, 0, 3, 2]);
  eq(C(2, 4, 8), [0, 1, 2, 3, 2, 1, 0, 1]);
  eq(C(3, 4, 8), [3, 2, 1, 0, 1, 2, 3, 2]);
  eq(C(4, 5, 6), [0, 4, 1, 3, 2, 0]);
  eq(C(5, 5, 6), [2, 3, 1, 4, 0, 2]);
  for (let s = 0; s < 12; s++) eq(C(s, 1, 3), [0, 0, 0]);
});
test('contours: Trill, Wave, Rock, Pedal, Fifth + Block edge cases', () => {
  const { sb } = loadEngine();
  const C = (shape, A, n) => { const out = []; for (let k = 0; k < n; k++) out.push(sb.contourIndex(shape, k, A)); return out; };
  eq(C(6, 4, 6), [1, 2, 1, 2, 1, 2]); // Trill: middle pair
  eq(C(6, 6, 4), [2, 3, 2, 3]);
  eq(C(6, 2, 4), [0, 1, 0, 1]);
  eq(C(7, 4, 8), [1, 2, 3, 2, 1, 2, 3, 2]); // Wave: c=2
  eq(C(7, 6, 8), [2, 3, 4, 3, 2, 3, 4, 3]); // Wave: c=3
  eq(C(7, 2, 4), [0, 1, 0, 1]);
  eq(C(8, 4, 8), [0, 1, 2, 1, 0, 1, 2, 1]); // Rock: anchor 0 + trill (c=1)
  eq(C(8, 6, 8), [0, 2, 3, 2, 0, 2, 3, 2]); // Rock: anchor 0 + trill (c=2)
  eq(C(8, 2, 4), [0, 1, 0, 1]);
  eq(C(9, 6, 5), [0, 0, 0, 0, 0]); // Pedal
  eq(C(10, 6, 6), [0, 2, 0, 2, 0, 2]); // Fifth
  eq(C(10, 2, 4), [0, 1, 0, 1]);
  eq(C(10, 1, 3), [0, 0, 0]);
  // Block: period 2, multi-note lists
  eq(sb.contourIndices(11, 0, 1), [0]);
  eq(sb.contourIndices(11, 0, 2), [0]);
  eq(sb.contourIndices(11, 1, 2), [1]);
  eq(sb.contourIndices(11, 0, 3), [0, 1]);
  eq(sb.contourIndices(11, 1, 3), [2]);
  eq(sb.contourIndices(11, 0, 4), [0, 1]);
  eq(sb.contourIndices(11, 1, 4), [2, 3]);
  eq(sb.contourIndices(11, 0, 5), [0, 1]);
  eq(sb.contourIndices(11, 1, 5), [2, 3, 4]);
  eq(sb.contourIndices(11, 0, 6), [0, 1]);
  eq(sb.contourIndices(11, 1, 6), [3, 4, 5]);
  eq(sb.contourIndices(11, 1, 12), [9, 10, 11]);
  eq(sb.contourIndices(11, 7, 6), [3, 4, 5], 'odd step repeats upper block');
  eq(sb.contourIndices(11, -1, 6), [3, 4, 5], 'negative odd step');
  eq(sb.contourIndices(0, 3, 4), [3], 'single-note shapes wrap in a list');
  sb.ashape(99); eq(sb.P.ashape, 11, 'shape setter clamps to last option');
  sb.bshape(-3); eq(sb.P.bshape, 0, 'shape setter clamps low');
});
test('pitch ladder: octaves + sorted dedup', () => {
  const { sb } = loadEngine();
  eq(sb.buildLadder([53, 57, 60, 65, 69, 72], 2), [53, 57, 60, 65, 69, 72, 77, 81, 84]);
  eq(sb.buildLadder([60, 64, 60], 1), [60, 64]);
  eq(sb.buildLadder([60, 64], 2), [60, 64, 72, 76]);
});
test('rate modes: 5 base values x Straight/Triplet/Dotted (labels, beats, clamping)', () => {
  const { sb } = loadEngine();
  const labels = [];
  for (let base = 0; base <= 4; base++) {
    for (let mode = 0; mode <= 2; mode++) {
      const mult = [1, 2 / 3, 3 / 2][mode];
      eq(sb.rateBeats(base, mode), [0.125, 0.25, 0.5, 1, 2][base] * mult);
      assert(Math.abs(sb.stepMs(base, mode) - [0.125, 0.25, 0.5, 1, 2][base] * mult * 500) < 1e-9);
      labels.push(sb.rateLabel(base, mode));
    }
  }
  eq(labels, [
    '1/32', '1/32T', '1/32.', '1/16', '1/16T', '1/16.', '1/8', '1/8T', '1/8.',
    '1/4', '1/4T', '1/4.', '1/2', '1/2T', '1/2.'
  ]);
  sb.arate(99); sb.aratemode(99); sb.brate(-5); sb.bratemode(-1);
  eq([sb.P.arate, sb.P.aratemode, sb.P.brate, sb.P.bratemode], [4, 2, 0, 0], 'setters clamp indices');
  sb.aratemode('1'); eq(sb.P.aratemode, 1);
});

// --- 2. scheduler: real tick() over 6 bars, voice A only, 1/8 Up, 2->4 every 2 bars
test('scheduler: voice A grows 2 -> 3 -> 4 notes and accents root', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, {
    octaves: 2, startnotes: 2, targetnotes: 4, evolvebars: 2, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
    bon: 0, brate: 1, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12,
  });
  let fakeNow = 0;
  sb.nowMs = function () { return fakeNow; };
  sb.noteOn(60, 100, 0);
  sb.noteOn(64, 100, 0);
  const STEP_MS = 250; // 1/8 note at 120 BPM
  const START_MS = 25;
  const totalSteps = 48; // 6 bars * 8 steps
  const endMs = START_MS + totalSteps * STEP_MS + 1;
  for (fakeNow = 0; fakeNow <= endMs; fakeNow += 4) sb.tick();
  fakeNow = endMs + 200; sb.tick(); // flush note-offs

  const ons = midi.filter(m => m.length === 3 && (m[0] & 0xF0) === 0x90 && m[2] > 0)
    .map(m => ({ pitch: m[1], vel: m[2] }));
  eq(ons.length, totalSteps, 'one voice A note per 1/8 step');
  const pitches = ons.map(n => n.pitch);
  // Note: contour index continues with global step k, so at bar 2 (k=16) a 3-note Up ladder starts at index 1.
  eq(pitches.slice(16, 19), [64, 72, 60]);
  eq(pitches.slice(0, 16), [60, 64, 60, 64, 60, 64, 60, 64, 60, 64, 60, 64, 60, 64, 60, 64]);
  eq(Array.from(new Set(pitches.slice(16, 32))).sort((a, b) => a - b), [60, 64, 72]);
  eq(Array.from(new Set(pitches.slice(32, 48))).sort((a, b) => a - b), [60, 64, 72, 76]);
  eq(pitches.slice(32, 36), [60, 64, 72, 76]);
  // accent (+12) only on ladder index 0 (pitch 60); other pitches get base velocity
  eq(ons.filter(n => n.pitch === 60).every(n => n.vel === 108), true, 'root velocity 96+12');
  eq(ons.filter(n => n.pitch !== 60).every(n => n.vel === 96), true, 'other velocity 96');
  // state sent to jsui carries live values for all dials
  const last = JSON.parse(display[display.length - 1][1]);
  eq([last.start, last.target, last.octaves, last.velocity, last.accent, last.agate, last.bOn, last.running],
     [2, 4, 2, 96, 12, 50, 0, 1]);
  eq(last.k, 4, 'held chord [60,64] x 2 octaves -> ladder 4');
  eq(last.effA, 4, 'bar 5 -> all 4 active');
});
test('panic releases notes and clears state', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 2, targetnotes: 2, evolvebars: 1, aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 50, bon: 0 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  sb.noteOn(60, 100, 0); sb.noteOn(67, 100, 0);
  for (fakeNow = 0; fakeNow < 400; fakeNow += 4) sb.tick();
  assert(midi.some(m => (m[0] & 0xF0) === 0x90), 'expected note on before panic');
  midi.length = 0;
  sb.panic();
  assert(midi.length >= 1 && midi.every(m => (m[0] & 0xF0) === 0x80), 'panic sends note offs');
  const last = JSON.parse(display[display.length - 1][1]);
  eq([last.running, last.k], [0, 0]);
});

// --- 2b. Hold: stock Arpeggiator latch (zapamiętanie, zastępowanie, dodawanie/usuwanie)
const HOLD_PARAMS = {
  octaves: 1, startnotes: 2, targetnotes: 2, evolvebars: 1, driftbars: 0, driftsteps: 1,
  aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
  bon: 0, brate: 1, bratemode: 0, bshape: 0, boffset: 0, bgate: 50, boct: 0,
  velocity: 96, accent: 0, hold: 0
};
function midiOnPitches(midi) {
  return midi.filter(m => m.length === 3 && (m[0] & 0xF0) === 0x90 && m[2] > 0).map(m => m[1]);
}
test('Hold: latched chord keeps playing after release; new key replaces it when no key is held', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, HOLD_PARAMS);
  let now = 0; sb.nowMs = () => now;
  sb.hold(1);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (now = 0; now <= 300; now += 4) sb.tick(); // k0 25 ms -> 60, k1 275 ms -> 64
  eq(midiOnPitches(midi), [60, 64]);
  eq([sb.heldCount(), sb.downCount()], [2, 2], 'dwa klawisze fizycznie w dół i w akordzie');

  sb.noteOff(60, 0); sb.noteOff(64, 0);
  eq([sb.downCount(), sb.chordPitches(), sb.running], [0, [60, 64], true]);
  midi.length = 0;
  for (now = 304; now <= 1000; now += 4) sb.tick(); // po >220 ms proces nadal gra
  eq(midiOnPitches(midi), [60, 64], 'k2 525 ms -> 60, k3 775 ms -> 64');
  eq(sb.running, true, 'Hold On nie kończy procesu po puszczeniu klawiszy');

  // Brak fizycznie trzymanych klawiszy: pierwszy nowy klawisz zastępuje akord...
  sb.noteOn(67, 100, 0);
  eq([sb.downCount(), sb.chordPitches()], [1, [67]], 'nowy klawisz zastępuje zapamiętany akord');
  // ...a kolejny klawisz trzymany równocześnie dodaje nutę.
  sb.noteOn(72, 100, 0);
  eq([sb.downCount(), sb.chordPitches()], [2, [67, 72]]);
  sb.noteOff(67, 0); sb.noteOff(72, 0);
  eq([sb.downCount(), sb.chordPitches(), sb.running], [0, [67, 72], true]);
  midi.length = 0;
  for (now = 1004; now <= 1800; now += 4) sb.tick(); // k4 1025 -> 67, k5 1275 -> 72, k6 1525 -> 67, k7 1775 -> 72
  eq(midiOnPitches(midi), [67, 72, 67, 72]);

  // Znowu sam zapamiętany akord: pojedynczy klawisz zaczyna nowy, czysty akord.
  sb.noteOn(69, 100, 0); sb.noteOff(69, 0);
  eq(sb.chordPitches(), [69]);
  midi.length = 0;
  for (now = 1804; now <= 2400; now += 4) sb.tick(); // k8 2025, k9 2275 -> 69
  eq(midiOnPitches(midi), [69, 69]);
  eq(lastState(display).running, 1);
});
test('Hold: while a key stays down, new notes add and a repeated note removes it from the chord', () => {
  const { sb } = loadEngine();
  setParams(sb, HOLD_PARAMS);
  let now = 0; sb.nowMs = () => now;
  sb.hold(1);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (now = 0; now <= 100; now += 4) sb.tick();
  sb.noteOff(64, 0); // klawisz 60 nadal fizycznie trzymany; 64 zostaje w akordzie
  eq([sb.downCount(), sb.chordPitches()], [1, [60, 64]]);
  sb.noteOn(67, 100, 0); sb.noteOff(67, 0); // 67 dodane i zapamiętane
  eq([sb.downCount(), sb.chordPitches()], [1, [60, 64, 67]]);

  sb.noteOn(64, 100, 0); // powtórzenie nuty obecnej w akordzie -> usunięcie
  eq([sb.downCount(), sb.chordPitches()], [2, [60, 67]], '64 usunięte z akordu');
  sb.noteOff(64, 0);
  eq([sb.downCount(), sb.chordPitches()], [1, [60, 67]]);

  sb.noteOn(64, 100, 0); // ponowne zagranie przy trzymanym 60 -> dodanie z powrotem
  sb.noteOn(72, 100, 0);
  eq([sb.downCount(), sb.chordPitches()], [3, [60, 64, 67, 72]]);
  sb.noteOff(72, 0); sb.noteOff(64, 0); sb.noteOff(60, 0);
  eq([sb.downCount(), sb.chordPitches()], [0, [60, 64, 67, 72]], 'po puszczeniu wszystkich akord zostaje');

  sb.noteOn(50, 100, 0); // po puszczeniu wszystkich nowy klawisz zastępuje cały akord
  eq([sb.downCount(), sb.chordPitches()], [1, [50]]);
});
test('Hold Off: drops latched notes, keeps physically held keys, and stops when none remain', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, HOLD_PARAMS);
  let now = 0; sb.nowMs = () => now;
  sb.hold(1);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (now = 0; now <= 300; now += 4) sb.tick();
  sb.noteOff(60, 0); sb.noteOff(64, 0);
  eq([sb.heldCount(), sb.downCount(), sb.running], [2, 0, true]);
  sb.hold(0);
  eq([sb.heldCount(), sb.downCount(), sb.running, sb.active.length], [0, 0, false, 0]);
  assert(midi.slice(-1)[0][0] >= 0x80 && (midi.slice(-1)[0][0] & 0xF0) === 0x80,
    'wyłączenie Hold zwalnia brzmiące nuty');

  // Klawisz nadal fizycznie trzymany: Hold Off zostawia tylko jego.
  now = 400; sb.hold(1);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (now = 400; now <= 700; now += 4) sb.tick();
  sb.noteOff(64, 0);
  sb.hold(0);
  eq([sb.downCount(), sb.chordPitches(), sb.running], [1, [60], true]);
  sb.noteOn(72, 100, 0);
  eq(sb.chordPitches(), [60, 72], 'Hold Off: normalne dodawanie do trzymanego akordu');
  sb.noteOff(60, 0); sb.noteOff(72, 0);
  eq(sb.chordPitches(), []);
  for (now = 704; now <= 950; now += 4) sb.tick();
  eq(sb.running, false, 'Hold Off: po 220 ms bez nut proces się kończy');
});
test('Hold: panic clears keys and latch but preserves the Hold setting', () => {
  const { sb } = loadEngine();
  setParams(sb, HOLD_PARAMS);
  let now = 0; sb.nowMs = () => now;
  sb.hold(1);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (now = 0; now <= 300; now += 4) sb.tick();
  sb.noteOff(60, 0); sb.noteOff(64, 0);
  sb.panic();
  eq([sb.P.hold, sb.heldCount(), sb.downCount(), sb.running], [1, 0, 0, false]);
  sb.noteOn(70, 100, 0); sb.noteOff(70, 0);
  eq([sb.chordPitches(), sb.downCount(), sb.running], [[70], 0, true]);
  for (now = 304; now <= 900; now += 4) sb.tick();
  eq(sb.running, true, 'po Panic i nowym akordzie Hold nadal podtrzymuje proces');
});
test('Hold + MPE: latched notes stop receiving expression from released keys; new chord gets its own source', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, HOLD_PARAMS, { startnotes: 1, targetnotes: 1, agate: 200, hold: 0 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.hold(1);
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]);
  fakeNow = 25; sb.tick(); // k0: 60 z ch1, gate 200% -> offAt 525
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0x81, 60, 0]); // puszczony klawisz źródłowy 60@ch1; akord nadal [60,64]
  sendBytes(sb, [0xD1, 77]);    // ekspresja nie może trafić do zapamiętanej nuty
  eq(midi, []);
  sendBytes(sb, [0x82, 64, 0]); // teraz brak fizycznie trzymanych klawiszy
  eq([sb.downCount(), sb.chordPitches()], [0, [60, 64]]);
  sendBytes(sb, [0x91, 67, 100]); // nowy klawisz -> zastępuje akord, źródło 67@ch1
  eq(sb.chordPitches(), [67]);
  midi.length = 0;
  fakeNow = 275; sb.tick(); // k1: 67 (nowe źródło ch1) na kanale member idx2
  eq(midi, [[0x92, 67, 96]]);
  midi.length = 0; fakeNow = 280;
  sendBytes(sb, [0xD1, 80]); // ekspresja nowego, fizycznie trzymanego źródła 67@ch1
  eq(midi, [[0xD2, 80]], 'ekspresja trafia tylko do nuty pochodzącej z aktywnego klawisza');
});

test('Hold + MPE: latched notes keep frozen peak Pressure/CC74 and last Bend after release-to-zero', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, HOLD_PARAMS, { startnotes: 2, targetnotes: 2, agate: 100, accent: 12, hold: 0 }));
  let now = 0; sb.nowMs = () => now;
  sb.hold(1);
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]);
  // Ekspresja podczas trzymania: ch1 bend=0x6010, pressure=90, slide=70; ch2 pressure=60, slide=50.
  sendBytes(sb, [0xD1, 90, 0xB1, 74, 70, 0xE1, 0x10, 0x60]);
  sendBytes(sb, [0xD2, 60, 0xB2, 74, 50, 0xE2, 0x00, 0x50]);
  now = 25; sb.tick(); // k0: 60 z ch1 na member idx1
  eq(midi, [[0x91, 60, 108], [0xE1, 0x10, 0x60], [0xD1, 90], [0xB1, 74, 70]]);
  midi.length = 0;

  // Realistyczne zwolnienie Osmose: najpierw Pressure/CC74 spadają do 0, potem Note Off.
  sendBytes(sb, [0xD1, 0, 0xB1, 74, 0, 0xD2, 0, 0xB2, 74, 0]);
  eq(midi, [[0xD1, 0], [0xB1, 74, 0]], 'żywa ekspresja dociera tylko do brzmiącej nuty (przed Note Off)');
  midi.length = 0;
  // ch2 wraca do center przed Note Off — snapshot Bend ma być ostatnim Bendem (center),
  // a Pressure/CC74 mają pochodzić ze szczytu z czasu trzymania klawisza.
  sendBytes(sb, [0xE2, 0x00, 0x40, 0x81, 60, 0, 0x82, 64, 0]);
  eq(midi, [[0xD1, 90], [0xB1, 74, 70]], 'brzmiąca nuta odzyskuje zamrożoną ekspresję po Note Off');
  midi.length = 0;

  now = 275; sb.tick(); // k1: 64 z zapamiętanego ch2 (Bend center, Pressure 60, CC74 50)
  const on64 = midi.find(m => (m[0] & 0xF0) === 0x90 && m[1] === 64);
  assert(on64 && on64[2] === 96, 'velocity pozostaje 96 (indeks 1, bez akcentu)');
  assert(midi.some(m => m[0] === 0xD2 && m[1] === 60), 'nowa nuta dostaje Pressure 60');
  assert(midi.some(m => m[0] === 0xB2 && m[1] === 74 && m[2] === 50), 'nowa nuta dostaje CC74 50');
  assert(!midi.some(m => (m[0] & 0xF0) === 0xE0 && (m[0] & 0x0F) === 2), 'Bend center nie wymaga wysyłki');
  midi.length = 0;

  now = 525; sb.tick(); // k2: 60 z zapamiętanego ch1 (Bend 0x6010, Pressure 90, CC74 70)
  const on60 = midi.find(m => (m[0] & 0xF0) === 0x90 && m[1] === 60);
  assert(on60 && on60[2] === 108, 'nowa nuta 60 nadal ma velocity 108');
  const ch60 = on60[0] & 0x0F;
  assert(midi.some(m => m[0] === (0xE0 | ch60) && m[1] === 0x10 && m[2] === 0x60), 'nowa nuta dostaje zapamiętany Bend');
  assert(midi.some(m => m[0] === (0xD0 | ch60) && m[1] === 90), 'nowa nuta dostaje szczyt Pressure 90');
  assert(midi.some(m => m[0] === (0xB0 | ch60) && m[1] === 74 && m[2] === 70), 'nowa nuta dostaje szczyt CC74 70');
  // Czasy Note On/Off nie zależą od Hold: k0 offAt=275, k1 offAt=525, k2 offAt=775.
  for (now = 529; now <= 800; now += 4) sb.tick();
  assert(midi.some(m => (m[0] & 0xF0) === 0x80 && m[1] === 60), 'Note Off 60 następuje w normalnym rytmie Gate');
});

test('Hold + single-channel MPE fallback: latched notes also get frozen expression', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, HOLD_PARAMS, { startnotes: 1, targetnotes: 1, agate: 100, arate: 2, accent: 12, hold: 0 }));
  let now = 0; sb.nowMs = () => now;
  sb.hold(1);
  // Jeden kanał (legacy/fallback): ekspresja kanałowa.
  sendBytes(sb, [0x90, 60, 100]);
  sendBytes(sb, [0xD0, 80, 0xB0, 74, 45, 0xE0, 0x10, 0x60]);
  now = 25; sb.tick();
  eq(midi, [[0x90, 60, 108], [0xE0, 0x10, 0x60], [0xD0, 80], [0xB0, 74, 45]]);
  midi.length = 0;
  sendBytes(sb, [0xD0, 0, 0xB0, 74, 0, 0x80, 60, 0]);
  midi.length = 0;
  now = 275; sb.tick(); // kolejna nuta 60 z zamrożonego snapshotu, ten sam kanał
  eq(midi, [
    [0x80, 60, 0], [0xE0, 0x00, 0x40], [0xD0, 0], [0xB0, 74, 0], // retrigger legacy + reset
    [0x90, 60, 108], [0xE0, 0x10, 0x60], [0xD0, 80], [0xB0, 74, 45]
  ]);
});

// --- 3. Pattern: stepInfo, trace (historia), preview (podglad)
function round4(v) { return Math.round(v * 10000) / 10000; }
function lastState(display) { return JSON.parse(display[display.length - 1][1]); }
function compactOf(info) {
  return [info.k, round4(info.beats), info.pitch, round4(info.durationBeats),
    info.velocity, info.idx === 0 ? 1 : 0, info.A, info.ladderLen];
}
function runTicks(sb, from, to) {
  let t = from;
  sb.nowMs = function () { return t; };
  for (t = from; t <= to; t += 4) sb.tick();
}
test('stepInfo: pure step evaluation (A/B, contour, process, gate, accent, drift)', () => {
  const { sb } = loadEngine();
  setParams(sb, { octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 4, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 70, aoct: 0,
    bon: 1, brate: 1, bshape: 2, boffset: 0, bgate: 55, boct: 0, velocity: 96, accent: 12 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  eq(sb.stepInfo('A', 0), null, 'no chord -> null');
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0); // ladder [60,64,72,76], Start 2 -> Target 6
  const a0 = sb.stepInfo('A', 0);
  eq([a0.idx, a0.pitch, a0.velocity, a0.accentApplied, a0.A, a0.ladderLen, a0.bar, a0.beats],
    [0, 60, 108, 12, 2, 4, 0, 0]);
  eq([a0.durationMs, Math.round(a0.durationBeats * 1000) / 1000], [175, 0.35]);
  const a1 = sb.stepInfo('A', 1);
  eq([a1.idx, a1.pitch, a1.velocity, a1.accentApplied], [1, 64, 96, 0]);
  // global k continues contour; bar 2 -> A grows to 3, idx = 16 mod 3 = 1 -> 64
  const a16 = sb.stepInfo('A', 16);
  eq([a16.bar, a16.A, a16.idx, a16.pitch], [2, 3, 1, 64]);
  // voice B: 1/16 UpDown, drift +1 after 4 bars (offset 1 -> step 65, A=4 -> UpDown idx 1)
  const b0 = sb.stepInfo('B', 0);
  eq([b0.stepBeats, b0.idx, b0.pitch, b0.A], [0.25, 0, 60, 2]);
  eq([sb.stepInfo('B', 1).idx, sb.stepInfo('B', 2).idx, sb.stepInfo('B', 3).idx], [1, 0, 1]);
  const b64 = sb.stepInfo('B', 64); // beat 16 -> bar 4
  eq([b64.bar, b64.A, b64.offset, b64.idx], [4, 4, 1, sb.contourIndex(2, 65, 4)]);
});
test('offset: range -8..8, negative wrap and native rotation direction', () => {
  const { sb } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
    bon: 1, brate: 1, bshape: 2, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0)); // ladder [60,64,67,72]
  // setters clamp to -8..8
  sb.aoffset(99); eq(sb.P.aoffset, 8);
  sb.aoffset(-99); eq(sb.P.aoffset, -8);
  sb.boffset(99); eq(sb.P.boffset, 8);
  sb.boffset(-99); eq(sb.P.boffset, -8);
  // 0 = contour starts from the first step
  sb.aoffset(0);
  eq(sb.stepInfo('A', 0).notes.map(n => n.idx), [0]);
  eq(sb.stepInfo('A', 0).offset, 0);
  // +1 starts from the second contour step (like native Offset 1)
  sb.aoffset(1);
  eq(sb.stepInfo('A', 0).notes.map(n => n.idx), [1]);
  eq(sb.stepInfo('A', 0).notes.map(n => n.pitch), [64]);
  // -1 starts from the last contour step (like native Offset -1)
  sb.aoffset(-1);
  eq(sb.stepInfo('A', 0).notes.map(n => n.idx), [3]);
  eq(sb.stepInfo('A', 0).notes.map(n => n.pitch), [72]);
  eq(sb.stepInfo('A', 0).staticOffset, -1);
  // UpDown A=4 period 6: -1 == +5, wraps cyclically
  sb.ashape(2); sb.aoffset(-1);
  eq([0, 1, 2, 3, 4, 5].map(k => sb.stepInfo('A', k).idx), [1, 0, 1, 2, 3, 2]);
  sb.aoffset(5);
  eq([0, 1, 2, 3, 4, 5].map(k => sb.stepInfo('A', k).idx), [1, 0, 1, 2, 3, 2]);
  // Block A=4 period 2: -1 == +1 -> upper block first
  sb.ashape(11); sb.aoffset(-1);
  eq(sb.stepInfo('A', 0).notes.map(n => n.idx), [2, 3]);
  // B: effective offset = B Offset + drift; negative base works with drift
  sb.bshape(0); sb.boffset(-2); sb.driftbars(1); sb.driftsteps(1);
  const b0 = sb.stepInfo('B', 0); // bar 0 drift 0 -> offset -2 -> idx 2
  eq([b0.staticOffset, b0.offset, b0.idx], [-2, -2, 2]);
  const b32 = sb.stepInfo('B', 32); // 1/16 steps, step 32 = bar 2, drift 2 -> offset 0
  eq([b32.bar, b32.offset, b32.idx], [2, 0, 0]);
});
test('Block: stepInfo notes, accents, Pattern trace and preview carry every pitch', () => {
  const { sb, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 6, targetnotes: 6, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 11, aoffset: 0, agate: 50, aoct: 0,
    bon: 0, brate: 1, bratemode: 0, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  [60, 64, 67, 72, 76, 79].forEach(p => sb.noteOn(p, 100, 0));
  const k0 = sb.stepInfo('A', 0);
  eq(k0.notes.map(n => [n.idx, n.pitch, n.velocity, n.accentApplied, n.playable]),
    [[0, 60, 108, 12, true], [1, 64, 96, 0, true]]);
  eq([k0.idx, k0.pitch, k0.velocity, k0.accentApplied, k0.playable], [0, 60, 108, 12, true], 'primary note fields');
  const k1 = sb.stepInfo('A', 1);
  eq(k1.notes.map(n => [n.idx, n.pitch, n.velocity, n.accentApplied]),
    [[3, 72, 96, 0], [4, 76, 96, 0], [5, 79, 96, 0]]);
  eq(k1.notes.length, 3, 'A=6 upper block is a triad');

  runTicks(sb, 0, 300); // k=0 at 25 ms, k=1 at 275 ms
  let st = lastState(display);
  eq(st.tr.a, [
    [0, 0, 60, 0.25, 108, 1, 6, 6],
    [0, 0, 64, 0.25, 96, 0, 6, 6],
    [1, 0.5, 72, 0.25, 96, 0, 6, 6],
    [1, 0.5, 76, 0.25, 96, 0, 6, 6],
    [1, 0.5, 79, 0.25, 96, 0, 6, 6]
  ]);
  eq([st.aLast, st.aNote], [3, 72], 'ladder marker follows the first playable note of the step');
  eq(st.pv.a.slice(0, 5).map(e => [e[0], e[2]]),
    [[2, 60], [2, 64], [3, 72], [3, 76], [3, 79]], 'preview starts with the next full Block cycle');
  // A=4: low dyad ↔ upper dyad; odd steps/offset hit the upper block
  sb.ashape(11); sb.targetnotes(4); sb.startnotes(4); sb.aoffset(1);
  const k4 = sb.stepInfo('A', 0); // k+offset = 1 -> odd -> upper [2,3]
  eq(k4.notes.map(n => n.idx), [2, 3]);
  eq(k4.notes.map(n => n.pitch), [67, 72]);
  sb.aoffset(0);
  eq(sb.stepInfo('A', 0).notes.map(n => n.idx), [0, 1]);
  // Block A=3 is the literal opening of Metamorphosis Three / Four: [0,1] ↔ [2]
  sb.ashape(11); sb.startnotes(3); sb.targetnotes(3);
  eq([0, 1, 2, 3].map(k => sb.stepInfo('A', k).notes.map(n => n.idx)), [[0, 1], [2], [0, 1], [2]]);
});
test('scheduler: Block emits simultaneous dyads/singles and skips only unplayable notes', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 3, targetnotes: 3, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 11, aoffset: 0, agate: 50, aoct: 0,
    bon: 0, brate: 1, bratemode: 0, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  [60, 64, 67].forEach(p => sb.noteOn(p, 100, 0));
  runTicks(sb, 0, 1950); // 8 steps k=0..7 (1/8 at 120 BPM = 250 ms); k=8 starts at 2025 ms
  const ons = midi.filter(m => (m[0] & 0xF0) === 0x90 && m[2] > 0).map(m => [m[1], m[2]]);
  const offs = midi.filter(m => (m[0] & 0xF0) === 0x80).map(m => m[1]);
  eq(ons, [[60, 108], [64, 96], [67, 96], [60, 108], [64, 96], [67, 96],
    [60, 108], [64, 96], [67, 96], [60, 108], [64, 96], [67, 96]], '4 dyads + 4 singles in one bar');
  eq(offs.length, 12, 'every Block note gets a Note Off, including both dyad notes');
  const st = lastState(display);
  eq(st.tr.a.length > 0, true);
  eq([st.running, st.k], [1, 3]);

  // out-of-range notes are skipped individually; an all-unplayable step emits nothing
  const e2 = loadEngine();
  setParams(e2.sb, { octaves: 1, startnotes: 3, targetnotes: 3, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 11, aoffset: 0, agate: 50, aoct: 1,
    bon: 0, brate: 1, bratemode: 0, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  let now2 = 0; e2.sb.nowMs = function () { return now2; };
  [110, 115, 118].forEach(p => e2.sb.noteOn(p, 100, 0));
  const s0 = e2.sb.stepInfo('A', 0);
  const s1 = e2.sb.stepInfo('A', 1);
  eq(s0.notes.map(n => [n.pitch, n.playable]), [[122, true], [127, true]]);
  eq([s0.playable, s0.pitch], [true, 122]);
  eq(s1.notes.map(n => [n.pitch, n.playable]), [[130, false]]);
  eq([s1.playable, s1.pitch], [false, 130], 'step playable is false when no note is in MIDI range');
  for (now2 = 0; now2 <= 1050; now2 += 4) e2.sb.tick(); // k=0,1,2,3,4
  eq(e2.midi.filter(m => (m[0] & 0xF0) === 0x90 && m[2] > 0).map(m => m[1]),
    [122, 127, 122, 127, 122, 127], 'unplayable odd steps are skipped, even steps still fire');
});

test('Pattern state: trace = actually fired steps, trimmed to the window; preview = upcoming steps', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, { octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 2, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 70, aoct: 0,
    bon: 1, brate: 2, bshape: 2, boffset: 0, bgate: 55, boct: 0, velocity: 96, accent: 12 });
  sb.nowMs = function () { return 0; };
  [53, 57, 60, 65, 69, 72].forEach(p => sb.noteOn(p, 100, 0));
  runTicks(sb, 0, 20000); // 10 bars at 120 BPM (4/4)
  const st = lastState(display);
  eq([st.running, st.bar, st.beatsPerBar, st.k], [1, 9, 4, 9]);
  eq(st.lad, [53, 57, 60, 65, 69, 72, 77, 81, 84]);
  eq([sb.nextA, sb.nextB], [80, 80]);
  // total notes fired = nextA + nextB (all playable)
  const ons = midi.filter(m => m.length === 3 && (m[0] & 0xF0) === 0x90 && m[2] > 0).length;
  eq(ons, sb.nextA + sb.nextB);
  // trace: exactly events inside the 1-bar window [beat - half bar, ...], same fields as stepInfo
  const winStart = st.beat - st.beatsPerBar / 2;
  function expectedTrace(voice, nextK) {
    const out = [];
    for (let k = 0; k < nextK; k++) {
      const info = sb.stepInfo(voice, k);
      if (info && info.playable && info.beats + info.durationBeats >= winStart - 0.001) out.push(compactOf(info));
    }
    return out;
  }
  const exA = expectedTrace('A', sb.nextA), exB = expectedTrace('B', sb.nextB);
  assert(exA.length >= 2 && exA.length < 12, 'A trace is trimmed history, got ' + exA.length);
  eq(st.tr.a, exA, 'A trace mismatch');
  eq(st.tr.b, exB, 'B trace mismatch');
  // preview: starts at the next scheduler step and covers the half-bar future half
  function expectedPreview(voice, nextK) {
    const out = [];
    const first = sb.stepInfo(voice, nextK);
    if (!first) return out;
    const horizon = (st.bar + 1.5) * st.beatsPerBar;
    for (let k = nextK; k * first.stepBeats < horizon - 1e-9; k++) {
      const info = sb.stepInfo(voice, k);
      if (info && info.playable) out.push(compactOf(info));
    }
    return out;
  }
  eq(st.pv.a, expectedPreview('A', sb.nextA), 'A preview mismatch');
  eq(st.pv.b, expectedPreview('B', sb.nextB), 'B preview mismatch');
  eq([st.pv.a[0][0], st.pv.b[0][0]], [sb.nextA, sb.nextB], 'preview starts at next k (no duplicate ghost)');
  assert(st.pv.a.length > 0 && st.pv.b.length > 0);
});
test('rate change mid-run to slower realigns voice B: keeps playing and Pattern trace/preview stay visible', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
    bon: 1, brate: 1, bratemode: 0, bshape: 2, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  runTicks(sb, 0, 3000);
  fakeNow = 3000; sb.nowMs = function () { return fakeNow; };
  const nextA0 = sb.nextA;
  eq(sb.nextB, 24, 'B step counter accumulated on fast 1/16 grid');
  sb.brate(4); // 1/16 -> 1/2 (2 beats per step) at beat 5.95
  eq(sb.nextB, 3, 'B re-anchored to first point on new 1/2 grid at/after current beat');
  const onsBefore = midi.filter(m => (m[0] & 0xF0) === 0x90).length;
  runTicks(sb, 3004, 3100);
  const onsAfter = midi.filter(m => (m[0] & 0xF0) === 0x90).length;
  assert(onsAfter > onsBefore, 'B fires on the next 1/2-grid boundary (beat 6)');
  assert(sb.nextA >= nextA0 + 1, 'A keeps its cadence');
  const st = lastState(display);
  assert(st.tr.b.length > 0, 'B history visible in Pattern right after change');
  assert(st.pv.b.length > 0, 'B preview visible in Pattern right after change');
  assert(st.pv.b[0][0] === sb.nextB, 'B preview starts at re-anchored nextB');
});
test('rate/mode changes re-anchor only the changed voice; same-value and faster changes are safe', () => {
  const { sb, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
    bon: 1, brate: 1, bratemode: 0, bshape: 2, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  runTicks(sb, 0, 3000);
  fakeNow = 3000; sb.nowMs = function () { return fakeNow; };
  const nextB0 = sb.nextB;
  sb.brate(1); // same value 1/16: must not move the pending step
  eq(sb.nextB, nextB0, 'same-value setter does not move pending step');
  sb.arate(4); // A 1/8 -> 1/2 (2 beats)
  eq(sb.nextA, 3, 'A slowed re-anchors to new grid');
  sb.aratemode(2); // A 1/2 -> 1/2. (3 beats)
  eq(sb.nextA, 2, 'A slower mode change re-anchors to new grid');
  sb.brate(0); // B 1/16 -> 1/32 (0.125 beat)
  eq(sb.nextB, 48, 'B faster re-anchors to new grid');
  runTicks(sb, 3004, 3100);
  assert(sb.nextA >= 3, 'A fires on next beat-6 boundary after mode change');
  const st = lastState(display);
  assert(st.tr.a.length > 0 && st.tr.b.length > 0, 'both voices keep Pattern history');
  assert(st.pv.a.length > 0 && st.pv.b.length > 0, 'both voices keep Pattern preview');
});
test('Pattern state: panic clears trace/preview; voice off hides its steps; param change refreshes preview', () => {
  const { sb, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 2, targetnotes: 2, evolvebars: 1,
    aon: 0, arate: 2, ashape: 0, agate: 70,
    bon: 1, brate: 1, bshape: 2, boffset: 0, bgate: 55, velocity: 96, accent: 12 });
  sb.nowMs = function () { return 0; };
  sb.noteOn(60, 100, 0); sb.noteOn(67, 100, 0); // ladder [60,67]
  runTicks(sb, 0, 800);
  let st = lastState(display);
  eq([st.running, st.tr.a.length, st.pv.a.length], [1, 0, 0], 'voice A off -> no A history/preview');
  assert(st.pv.b.length > 0 && st.tr.b.length > 0, 'voice B active');
  const before = st.pv.b[0][2];
  sb.bshape(1); // Down: at k=7, A=2 -> idx 0 (60); UpDown before was idx 1 (67)
  st = lastState(display);
  eq([before, st.pv.b.length > 0 ? st.pv.b[0][2] : -1], [67, 60], 'param change rebuilds preview immediately');
  sb.aon(1);
  st = lastState(display);
  assert(st.pv.a.length > 0, 'enabling voice A restores its preview');
  sb.panic();
  st = lastState(display);
  eq([st.running, st.tr.a.length, st.tr.b.length, st.pv.a.length, st.pv.b.length, st.k],
     [0, 0, 0, 0, 0, 0]);
});
test('Pattern idle preview: deterministic 1 bar from held chord when not running', () => {
  const { sb, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 2, targetnotes: 2, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 70, aoct: 0,
    bon: 1, brate: 1, bshape: 2, boffset: 0, bgate: 55, boct: 0, velocity: 96, accent: 12 });
  sb.held[60] = true; sb.held[64] = true;
  sb.ashape(0); // setter marks preview dirty and forces state while still not running
  const st = lastState(display);
  eq([st.running, st.k, st.bar], [0, 2, 0]);
  eq(st.tr.a.length + st.tr.b.length, 0, 'idle has no history');
  eq(st.pv.a.length, 8, 'A 1/8 over 1 bar -> 8 steps');
  eq(st.pv.a.slice(0, 4).map(e => e[2]), [60, 64, 60, 64]);
  eq([st.pv.b.length, st.pv.b[0][2], st.pv.b[1][2], st.pv.b[0][0], st.pv.b[st.pv.b.length - 1][0]],
     [16, 60, 64, 0, 15], 'B 1/16 over 1 bar -> 16 steps, horizon excludes beat 4');
});
test('Pattern idle preview: Triplet and Dotted rates shorten/extend steps and Gate', () => {
  const { sb, display } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 1, targetnotes: 1, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 1, ashape: 0, aoffset: 0, agate: 100, aoct: 0,
    bon: 1, brate: 2, bratemode: 2, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12 });
  sb.held[60] = true; sb.held[64] = true;
  sb.ashape(0);
  const st = lastState(display);
  eq([st.aRate, st.bRate, st.aRateMode, st.bRateMode], ['1/8T', '1/8.', 'Triplet', 'Dotted']);
  eq(st.pv.a.length, 12, 'A 1/8T (1/3 beat) over 4 beats -> 12 steps');
  eq(st.pv.b.length, 6, 'B 1/8. (3/4 beat) over 4 beats -> 6 steps');
  eq([st.pv.a[0][1], round4(st.pv.a[0][3]), st.pv.b[0][1], round4(st.pv.b[0][3])],
     [0, 0.3333, 0, 0.375], 'beats/durations follow effective rate; Gate 50% on dotted B');
  eq([st.pv.a[st.pv.a.length - 1][0], round4(st.pv.a[st.pv.a.length - 1][1])], [11, 3.6667]);
  eq([st.pv.b[st.pv.b.length - 1][0], round4(st.pv.b[st.pv.b.length - 1][1])], [5, 3.75]);
});
test('scheduler: Triplet A + Dotted B run independently with exact effective step lengths', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, { octaves: 1, startnotes: 1, targetnotes: 1, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 1, aratemode: 1, ashape: 0, aoffset: 0, agate: 100, aoct: 0,   // 1/16T = 1/6 beat = 83.33 ms
    bon: 1, brate: 2, bratemode: 2, bshape: 0, boffset: 0, bgate: 100, boct: 1,   // 1/8.  = 3/4 beat = 375 ms
    velocity: 96, accent: 0 });
  let fakeNow = 0; sb.nowMs = function () { return fakeNow; };
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  const START_MS = 25, END = START_MS + 8 * 500 - 1;
  for (fakeNow = 0; fakeNow <= END; fakeNow += 4) sb.tick();
  const ons = midi.filter(m => m.length === 3 && (m[0] & 0xF0) === 0x90 && m[2] > 0);
  const a = ons.filter(m => m[1] === 60), b = ons.filter(m => m[1] === 72);
  eq(a.length, 48, 'A 1/16T over 8 beats -> 48 steps');
  eq(b.length, 11, 'B 1/8. over 8 beats -> 11 steps');
  // Bar boundary: 24 steps of 1/16T (4 beats) -> step 24 starts bar 1, not bar 0.
  eq([sb.stepInfo('A', 23).bar, sb.stepInfo('A', 24).bar], [0, 1]);
  eq([round4(sb.stepInfo('A', 0).durationBeats), round4(sb.stepInfo('B', 0).durationBeats)], [0.1667, 0.75]);
});

// --- 4. cykl powtarzania calej sekwencji
function cycleOf(params, chord, bpb) {
  const { sb } = loadEngine();
  setParams(sb, params);
  sb.nowMs = function () { return 0; };
  chord.forEach(p => sb.noteOn(p, 100, 0));
  if (bpb != null) sb.beatsPerBar = bpb;
  return sb.sequenceCycle();
}
test('sequenceCycle: curated scenarios (prelude + cycle bars)', () => {
  // Additive + phase: K=9, A*=6, pA=6, pB=10, drift 2/1, 4/4 -> 8 intro + 60 bars
  eq(cycleOf({ octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 2, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, bon: 1, brate: 2, bshape: 2 },
    [53, 57, 60, 65, 69, 72]), { pre: 8, len: 60 });
  // Canon: K=4, A*=4, 1/16 Up, drift 1/1 -> cycle 4 bars from bar 0
  eq(cycleOf({ octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 1, driftsteps: 1,
    aon: 1, arate: 1, ashape: 0, bon: 1, brate: 1, bshape: 0 },
    [53, 57, 60, 65]), { pre: 0, len: 4 });
  // Subtractive: K=9, A*=2, 6->2 every bar, drift 4/1 -> 4 intro + 8 bars
  eq(cycleOf({ octaves: 2, startnotes: 6, targetnotes: 2, evolvebars: 1, driftbars: 4, driftsteps: 1,
    aon: 1, arate: 2, ashape: 1, bon: 1, brate: 1, bshape: 4 },
    [53, 57, 60, 65, 69, 72]), { pre: 4, len: 8 });
  // K < Target: effective A reaches 4 at bar 4 (not 8); A only, Up4, 1/8 -> 1 bar cycle
  eq(cycleOf({ octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, bon: 0, brate: 1, bshape: 0 },
    [60, 64]), { pre: 4, len: 1 });
  // A only: drift params must not affect the period
  eq(cycleOf({ octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 1, driftsteps: 3,
    aon: 1, arate: 2, ashape: 0, bon: 0, brate: 1, bshape: 2 },
    [53, 57, 60, 65, 69, 72]), { pre: 8, len: 3 });
  // B only: UpDown2, 1/16, drift off -> 1 bar cycle
  eq(cycleOf({ octaves: 1, startnotes: 2, targetnotes: 2, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 0, arate: 2, ashape: 0, bon: 1, brate: 1, bshape: 2 },
    [60, 64]), { pre: 0, len: 1 });
  // DriftSteps divisible by pB: drift has no effect mod pB -> canon cycle 1 bar
  eq(cycleOf({ octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 1, driftsteps: 4,
    aon: 1, arate: 1, ashape: 0, bon: 1, brate: 1, bshape: 0 },
    [53, 57, 60, 65]), { pre: 0, len: 1 });
  // Both voices off / no chord -> null
  eq(cycleOf({ aon: 0, bon: 0 }, [60, 64]), null);
  const { sb } = loadEngine();
  eq(sb.sequenceCycle(), null, 'no chord -> null');
  // Meter changes the bar grid: 6/8 (bpb=3) for A only Up6, 1/8: 3L/0.5 divisible by 6 -> L=1
  eq(cycleOf({ octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2,
    aon: 1, arate: 2, ashape: 0, bon: 0 }, [53, 57, 60, 65, 69, 72], 3), { pre: 8, len: 1 });
  // 7/8 (bpb=3.5): w jednostkach SCALE=49152 D=172032, rA*pA=24576*6=147456, gcd=24576 -> L=6
  eq(cycleOf({ octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2,
    aon: 1, arate: 2, ashape: 0, bon: 0 }, [53, 57, 60, 65, 69, 72], 3.5), { pre: 8, len: 6 });
  // Exact triplet/dotted grid: Up5, 1/8T (1/3 beat) -> 12 steps/bar aligned with period 5 -> 5 bars.
  eq(cycleOf({ octaves: 1, startnotes: 5, targetnotes: 5, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 1, ashape: 0, bon: 0 }, [60, 62, 64, 65, 67]), { pre: 0, len: 5 });
  // Up5, 1/8. (3/4 beat): L*16/3 steps must be divisible by 5 -> first L = 15 bars.
  eq(cycleOf({ octaves: 1, startnotes: 5, targetnotes: 5, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 2, ashape: 0, bon: 0 }, [60, 62, 64, 65, 67]), { pre: 0, len: 15 });
  // A only 1/16T (1/6 beat) Up4 -> 24 steps/bar aligned with period 4 -> 1 bar.
  eq(cycleOf({ octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1,
    aon: 1, arate: 1, aratemode: 1, ashape: 0, bon: 0 }, [60, 62, 64, 65]), { pre: 0, len: 1 });
  // Mode change changes the cycle: the same Up5 with Straight 1/8 (8 steps/bar) -> 5 bars, not 15.
  eq(cycleOf({ octaves: 1, startnotes: 5, targetnotes: 5, evolvebars: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 0, bon: 0 }, [60, 62, 64, 65, 67]), { pre: 0, len: 5 });
});
test('contourPeriod: matches contourIndices periodicity for all shapes and A', () => {
  const { sb } = loadEngine();
  for (let shape = 0; shape < 12; shape++) {
    for (let A = 1; A <= 12; A++) {
      const period = sb.contourPeriod(shape, A);
      for (let k = 0; k < 40; k++) {
        eq(sb.contourIndices(shape, k + period, A),
          JSON.parse(JSON.stringify(sb.contourIndices(shape, k, A))),
          `shape ${shape} A ${A} k ${k}`);
      }
      for (let d = 1; d < period; d++) {
        let same = true;
        for (let k = 0; k < period * 2; k++) {
          if (JSON.stringify(sb.contourIndices(shape, k + d, A)) !== JSON.stringify(sb.contourIndices(shape, k, A))) { same = false; break; }
        }
        assert(!same, `period ${period} not minimal for shape ${shape} A ${A} (d=${d})`);
      }
    }
  }
});
test('state carries cyc and recalculates on param/voice/chord changes', () => {
  const { sb, display } = loadEngine();
  setParams(sb, { octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 2, driftsteps: 1,
    aon: 1, arate: 2, ashape: 0, aoffset: 0, agate: 70, aoct: 0,
    bon: 1, brate: 2, bshape: 2, boffset: 0, bgate: 55, boct: 0, velocity: 96, accent: 12 });
  sb.nowMs = function () { return 0; };
  [53, 57, 60, 65, 69, 72].forEach(p => sb.noteOn(p, 100, 0));
  let st = lastState(display);
  eq(st.cyc, { pre: 8, len: 60 });
  sb.evolvebars(1);
  st = lastState(display);
  eq(st.cyc, { pre: 4, len: 60 }, 'prelude shortens, cycle keeps lcm(3, 20)');
  sb.aon(0);
  st = lastState(display);
  eq(st.cyc, { pre: 4, len: 20 }, 'B only');
  sb.bon(0);
  st = lastState(display);
  eq(st.cyc, null, 'both voices off -> no cycle');
  sb.bon(1); sb.aon(1);
  sb.panic();
  st = lastState(display);
  eq(st.cyc, null, 'panic clears chord -> no cycle');
});
test('sequenceCycle: random configs match brute-force minimality', () => {
  const { sb } = loadEngine();
  sb.nowMs = function () { return 0; };
  let seed = 424242;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
  const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
  const meters = [2.5, 3, 3.5, 4];
  let checked = 0;
  for (let i = 0; i < 80; i++) {
    const P = {
      octaves: int(1, 3), startnotes: int(1, 8), targetnotes: int(1, 8), evolvebars: int(1, 3),
      driftbars: int(0, 3), driftsteps: int(1, 4),
      aon: rnd() < 0.8 ? 1 : 0, arate: int(0, 2), aratemode: int(0, 2), ashape: int(0, 11), aoffset: int(-8, 8),
      bon: rnd() < 0.8 ? 1 : 0, brate: int(0, 2), bratemode: int(0, 2), bshape: int(0, 11), boffset: int(-8, 8)
    };
    if (!P.aon && !P.bon) continue;
    const chord = [int(55, 60), int(62, 67), int(68, 72)];
    const bpb = meters[int(0, meters.length - 1)];
    const chordK = sb.buildLadder(chord, P.octaves).length;
    // Set params; chord via held mutation (no need to start process) -> read sequenceCycle directly.
    setParams(sb, P);
    sb.held = {};
    chord.forEach(p => { sb.held[p] = true; });
    sb.beatsPerBar = bpb;
    const cyc = sb.sequenceCycle();
    assert(cyc, 'expected cycle');
    const A = Math.min(chordK, P.targetnotes);
    // Verify formula at L: compare contour indices at k and k+n for every active voice over >= 4 cycles.
    for (const voice of ['A', 'B']) {
      if (voice === 'A' && !P.aon) continue;
      if (voice === 'B' && !P.bon) continue;
      const rateIdx = voice === 'A' ? P.arate : P.brate;
      const modeIdx = voice === 'A' ? P.aratemode : P.bratemode;
      const shape = voice === 'A' ? P.ashape : P.bshape;
      const r = sb.rateBeats(rateIdx, modeIdx);
      const T = cyc.len * bpb;
      const n = Math.round(T / r);
      assert(Math.abs(T / r - n) < 1e-7, 'period must align with step grid');
      const k0 = Math.ceil((cyc.pre * bpb) / r - 1e-9);
      const span = 4 * n + 4 * sb.contourPeriod(shape, A) + 8;
      for (let k = k0; k < k0 + span; k++) {
        const b1 = Math.floor((k * r) / bpb + 1e-9);
        const b2 = Math.floor(((k + n) * r) / bpb + 1e-9);
        assert.strictEqual(Math.min(chordK, sb.activeCountAtBar(b1)), Math.min(chordK, sb.activeCountAtBar(b2)),
          'effective active count must repeat');
        const ph1 = voice === 'A' ? P.aoffset : P.boffset + sb.driftAtBar(b1);
        const ph2 = voice === 'A' ? P.aoffset : P.boffset + sb.driftAtBar(b2);
        assert.deepStrictEqual(sb.contourIndices(shape, k + ph1, A), sb.contourIndices(shape, k + n + ph2, A),
          `contour not periodic at k=${k}, voice ${voice}`);
      }
    }
    checked++;
  }
  assert(checked >= 60, 'enough random configs, got ' + checked);
  sb.panic();
});

// --- 4. live tempo tracking (LiveAPI observer + phase-preserving reschedule)
const TEMPO_PARAMS = {
  octaves: 1, startnotes: 2, targetnotes: 2, evolvebars: 1, driftbars: 0, driftsteps: 1,
  aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
  bon: 0, brate: 1, bratemode: 0, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 12
};
function hookNoteOnTimes(sb, getNow) {
  const times = [];
  const orig = sb.outlet;
  sb.outlet = function () {
    const a = Array.prototype.slice.call(arguments);
    if (a[0] === 0 && (a[1] & 0xF0) === 0x90 && a[3] > 0) times.push(getNow());
    return orig.apply(null, arguments);
  };
  return times;
}
test('live tempo: observer registered once on bang and updates BPM while idle', () => {
  const h = loadEngine();
  const { sb, display, observers } = h;
  sb.bang();
  sb.bang();
  eq(observers.length, 1, 'single tempo observer');
  eq([observers[0].path, observers[0].property], ['live_set', 'tempo']);
  h.emitTempo(90);
  eq(lastState(display).bpm, 90);
  h.emitTempo(137.5);
  eq(lastState(display).bpm, 137.5);
  // ["id", N], other properties and out-of-range values are ignored
  observers[0].cb(['id', '42']);
  observers[0].cb(['mute', '1']);
  observers[0].cb(['tempo', '5']);
  observers[0].cb(['tempo', '2000']);
  observers[0].cb(['tempo', 'abc']);
  eq(lastState(display).bpm, 137.5);
  // numeric value and single-value callback form
  observers[0].cb(['tempo', 100]);
  eq(lastState(display).bpm, 100);
  sb.onTempoProp([110]);
  eq(lastState(display).bpm, 110);
});
test('live tempo: change during start delay keeps fixed 25 ms start', () => {
  const h = loadEngine();
  const { sb, midi } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  sb.noteOn(60, 100, 0);
  fakeNow = 10;
  h.emitTempo(60);
  eq([sb.clockMs, sb.clockBeat], [25, 0], '25 ms chord-collection delay is not scaled');
  for (fakeNow = 0; fakeNow <= 530; fakeNow += 4) sb.tick();
  const ons = midi.filter(m => (m[0] & 0xF0) === 0x90 && m[2] > 0).length;
  eq(ons, 2, 'k=0 at 25 ms and k=1 at 525 ms at 60 BPM');
});
test('live tempo: mid-step slowdown preserves phase and beat continuity', () => {
  const h = loadEngine();
  const { sb, midi, display } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  const times = hookNoteOnTimes(sb, () => fakeNow);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (fakeNow = 0; fakeNow <= 148; fakeNow += 4) sb.tick(); // k=0 fired at t=28
  fakeNow = 150;
  h.emitTempo(60);
  eq([sb.bpm, Math.round(sb.beatAt(150) * 1000) / 1000, sb.clockMs, sb.clockBeat], [60, 0.25, 150, 0.25], 'beat continuous at change');
  fakeNow = 150; sb.sendDisplay(true);
  let st = lastState(display);
  eq([st.bpm, st.beat, st.bar], [60, 0.25, 0], 'state beat continuous at change');
  fakeNow = 250; sb.sendDisplay(true);
  st = lastState(display);
  eq([st.bpm, st.beat, st.bar], [60, 0.35, 0], 'beat advances at new tempo');
  for (fakeNow = 254; fakeNow <= 1410; fakeNow += 4) sb.tick();
  // clock re-anchored to (-100, 0.25): k=1..3 due at 400/900/1400 -> ticks 402/902/1402
  eq(times, [28, 402, 902, 1402]);
  eq(midi.filter(m => (m[0] & 0xF0) === 0x90 && m[2] > 0).map(m => m[1]).slice(0, 4), [60, 64, 60, 64]);
  eq([...new Set(lastState(display).tr.a.map(e => e[0]))], [0, 1, 2, 3], 'no skipped steps');
});
test('live tempo: mid-step speedup preserves phase without skipping steps', () => {
  const h = loadEngine();
  const { sb, display } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  const times = hookNoteOnTimes(sb, () => fakeNow);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (fakeNow = 0; fakeNow <= 148; fakeNow += 4) sb.tick(); // k=0 at t=28
  fakeNow = 150;
  h.emitTempo(240);
  // clock re-anchored to (87.5, 0.25): k=1 due 212.5 (tick 214), k=2 at 337.5 (338), k=3 at 462.5 (tick 462)
  for (fakeNow = 150; fakeNow <= 490; fakeNow += 4) sb.tick();
  eq(times, [28, 214, 338, 462], 'k=1 must not be skipped');
  eq([...new Set(lastState(display).tr.a.map(e => e[0]))], [0, 1, 2, 3]);
  eq(lastState(display).bpm, 240);
});
test('live tempo: sounding note-offs scale with tempo (Gate stays % of step)', () => {
  const h = loadEngine();
  const { sb, midi } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  sb.noteOn(60, 100, 0);
  for (fakeNow = 0; fakeNow <= 28; fakeNow += 4) sb.tick(); // k=0 at t=28
  eq(sb.active.length, 1);
  eq(sb.active[0].offAt, 153, '50% of 250 ms step after t=28');
  fakeNow = 78;
  h.emitTempo(60); // remaining 75 ms stretches x2 -> off at 78 + 150 = 228
  eq(sb.active[0].offAt, 228);
  for (fakeNow = 80; fakeNow <= 232; fakeNow += 4) sb.tick();
  eq(sb.active.length, 0, 'note released at rescaled off time');
  eq(midi.filter(m => (m[0] & 0xF0) === 0x80).length, 1);
});

test('live tempo: display cadence stays fixed 40 ms across steps and tempo changes', () => {
  const h = loadEngine();
  const { sb } = h;
  const P = Object.assign({}, TEMPO_PARAMS, { bon: 1, brate: 1, bshape: 2, bgate: 55 });
  setParams(sb, P);
  const times = [];
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  const orig = sb.outlet;
  sb.outlet = function () {
    const a = Array.prototype.slice.call(arguments);
    if (a[0] === 1 && JSON.parse(a[2]).running) times.push(fakeNow);
    return orig.apply(null, arguments);
  };
  sb.bang();
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (fakeNow = 0; fakeNow <= 3000; fakeNow += 4) {
    if (fakeNow === 1000) h.emitTempo(90);
    if (fakeNow === 1500) h.emitTempo(150);
    if (fakeNow === 2000) h.emitTempo(120);
    sb.tick();
  }
  // pomin ramke startu procesu i drugi noteOn tego samego akordu (oba w t = 0)
  const runTimes = times.slice(times.lastIndexOf(0));
  const intervals = [];
  for (let i = 1; i < runTimes.length; i++) intervals.push(runTimes[i] - runTimes[i - 1]);
  eq([...new Set(intervals)], [40], 'exactly 40 ms between every state frame (no 0/4 ms bursts)');
});
test('live tempo: chaotic tempo automation never moves displayed beat backwards', () => {
  const h = loadEngine();
  const { sb, display } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  let seed = 12345;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  let nextCb = 0;
  for (fakeNow = 0; fakeNow <= 4000; fakeNow += 1) {
    if (fakeNow <= 2000 && fakeNow >= nextCb) {
      h.emitTempo(20 + rnd() * 380);
      nextCb = fakeNow + 1 + rnd() * 30;
    }
    if (fakeNow === 2050) h.emitTempo(137);
    if (fakeNow % 4 === 0) sb.tick();
  }
  const states = display.filter(d => d[0] === 'state').map(d => JSON.parse(d[1]));
  const run = states.filter(s => s.running);
  assert(run.length > 40, 'enough running frames');
  for (let i = 1; i < run.length; i++) {
    assert(run[i].beat >= run[i - 1].beat, 'beat went backwards at frame ' + i + ': ' + run[i - 1].beat + ' -> ' + run[i].beat);
  }
  for (const s of run) {
    if (!s.pv.a.length) continue;
    assert.strictEqual(s.pv.a[0][0] * 0.5, s.pv.a[0][1], 'preview starts exactly at next step beat');
    if (s.tr.a.length) assert.strictEqual(s.pv.a[0][0], s.tr.a[s.tr.a.length - 1][0] + 1, 'preview adjacent to trace');
  }
  const last = run[run.length - 1];
  eq(last.bpm, 137);
});
test('live tempo: bang()/readSong() during playback re-anchors phase like a tempo change', () => {
  const h = loadEngine();
  const { sb } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  const times = hookNoteOnTimes(sb, () => fakeNow);
  sb.noteOn(60, 100, 0); sb.noteOn(64, 100, 0);
  for (fakeNow = 0; fakeNow <= 148; fakeNow += 4) sb.tick(); // k=0 at t=28
  fakeNow = 150;
  h.song.tempo = 60;
  sb.bang(); // readSong() sees new tempo while running -> applyTempo, not raw bpm assignment
  eq([sb.bpm, Math.round(sb.beatAt(150) * 1000) / 1000, sb.clockMs, sb.clockBeat], [60, 0.25, 150, 0.25]);
  for (fakeNow = 154; fakeNow <= 1000; fakeNow += 4) sb.tick();
  eq(times.slice(0, 3), [28, 402, 902], 'phase preserved through a mid-run bang');
});
test('live tempo: beat state has 3-decimal precision (no 0.01-beat freezes)', () => {
  const h = loadEngine();
  const { sb, display } = h;
  setParams(sb, TEMPO_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sb.bang();
  sb.noteOn(60, 100, 0);
  h.emitTempo(137); // during start delay: keeps 25 ms start, changes bpm
  fakeNow = 112;
  sb.sendDisplay(true);
  // (112 - 25) * 137 / 60000 = 0.19865 -> 0.199
  eq(lastState(display).beat, 0.199);
});

// --- 8. MPE: parser ekspresji, mapowanie zrodel, alokacja kanalow, routing per klawisz
function sendBytes(sb, bytes) { for (const b of bytes) sb.processByte(b); }
const MPE_PARAMS = {
  octaves: 1, startnotes: 1, targetnotes: 1, evolvebars: 1, driftbars: 0, driftsteps: 1,
  aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
  bon: 0, brate: 1, bratemode: 0, bshape: 0, boffset: 0, bgate: 50, boct: 0, velocity: 96, accent: 0,
};

test('MPE parser: per-channel pressure, 14-bit bend, CC74 slide, poly AT and running status', () => {
  const { sb } = loadEngine();
  setParams(sb, MPE_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  // Note On na kanale 2 (idx 1) + running status dla kolejnej nuty na kanale 3 (idx 2)
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]);
  eq(sb.heldCount(), 2);
  eq(sb.chordPitches(), [60, 64]);
  eq(sb.mpeActive(), true);
  // Channel Pressure z running status
  sendBytes(sb, [0xD1, 77, 55]);
  eq(sb.inExpr[1].pressure, 55);
  // Pitch Bend 14-bit (LSB, MSB) + running status
  sendBytes(sb, [0xE2, 0x00, 0x50, 0x00, 0x40]); // 0x2800 = 10240, potem 8192 (center)
  eq(sb.inExpr[2].bend, 8192);
  sendBytes(sb, [0xE2, 0x7F, 0x7F]);            // maksimum 16383
  eq(sb.inExpr[2].bend, 16383);
  // CC 74 slide
  sendBytes(sb, [0xB1, 74, 33]);
  eq(sb.inExpr[1].slide, 33);
  // Poly Aftertouch: tylko dla trzymanego klawisza o danym pitchu na tym kanale
  sendBytes(sb, [0xA2, 64, 45]);
  eq(sb.inExpr[2].pressure, 45);
  sendBytes(sb, [0xA2, 60, 99]);                // pitch 60 nie jest trzymany na kanale 2
  eq(sb.inExpr[2].pressure, 45);
  // Note On resetuje ekspresje kanalu
  sendBytes(sb, [0xD1, 100, 0x81, 60, 0, 0x91, 60, 100]);
  eq([sb.inExpr[1].pressure, sb.inExpr[1].bend, sb.inExpr[1].slide], [0, 8192, 0]);
  // Note Off zamyka tylko klawisz swojego kanalu
  sendBytes(sb, [0x81, 60, 0]);
  eq(sb.heldCount(), 1);
  eq(sb.chordPitches(), [64]);
});

test('legacy single channel: expression forwarded channel-wide on outCh and reset on note-off', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, MPE_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x90, 60, 100]);             // jeden kanal (idx 0) -> legacy
  eq(sb.mpeActive(), false);
  fakeNow = 25; sb.tick();                    // k=0: Note On na outCh = 0
  eq(midi.pop(), [0x90, 60, 96]);
  fakeNow = 30;
  sendBytes(sb, [0xD0, 90]);                  // channel pressure
  sendBytes(sb, [0xB0, 74, 64]);              // slide CC74
  sendBytes(sb, [0xE0, 0x00, 0x60]);          // bend = 0x60 << 7 = 12288
  eq(midi, [[0xD0, 90], [0xB0, 74, 64], [0xE0, 0x00, 0x60]]);
  midi.length = 0;
  for (fakeNow = 34; fakeNow <= 150; fakeNow += 4) sb.tick(); // offAt = 25 + 125 = 150
  eq(midi, [[0x80, 60, 0], [0xE0, 0x00, 0x40], [0xD0, 0], [0xB0, 74, 0]],
     'note-off then neutral resets (bend center, pressure 0, CC74 0)');
  // nowa nuta startuje z czysta ekspresja (Note On resetuje inExpr)
  sendBytes(sb, [0x80, 60, 0]);
  eq(sb.running, true, 'proces trwa w oknie GRACE_MS');
  midi.length = 0;
  sendBytes(sb, [0x90, 67, 100]);
  for (fakeNow = 154; fakeNow <= 300; fakeNow += 4) sb.tick(); // k=1 o 275 ms
  eq(midi, [[0x90, 67, 96]], 'brak zaleglych komunikatow ekspresji na nowej nucie');
});

test('MPE lower zone: per-note member channels and per-key expression routing', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, { startnotes: 2, targetnotes: 2 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]); // klawisze na dwoch kanalach -> MPE lower
  eq(sb.memberPool(), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
  fakeNow = 25; sb.tick();                     // k=0: pitch 60 (zrodlo 60@ch1)
  eq(midi, [[0x91, 60, 96]]);
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0xD1, 77, 0xB1, 74, 90, 0xE1, 0x00, 0x60]);
  eq(midi, [[0xD1, 77], [0xB1, 74, 90], [0xE1, 0x00, 0x60]]);
  midi.length = 0;
  sendBytes(sb, [0xD1, 77]);                   // ta sama wartosc -> bez duplikatu
  eq(midi, []);
  sendBytes(sb, [0xD2, 55]);                   // ch2 (klawisz 64) nie jest zrodlem aktywnej nuty; wartosc zapamietana
  eq(midi, []);
  // puszczenie klawisza 60 w trakcie brzmienia nuty: dalsza ekspresja z ch1 nie jest forwardowana
  sendBytes(sb, [0x81, 60, 0]);
  sendBytes(sb, [0xD1, 88]);
  eq(midi, []);
  for (fakeNow = 34; fakeNow <= 300; fakeNow += 4) sb.tick();
  eq(midi, [[0x81, 60, 0], [0xE1, 0x00, 0x40], [0xD1, 0], [0xB1, 74, 0], [0x92, 64, 96], [0xD2, 55]],
     'note-off + resety na kanale 1, potem Note On na kanale 2 z poczatkowa ekspresja zrodla');
  // ekspresja ch2 dociera do aktywnej nuty (kanal wyjsciowy idx 2); ch1 nie ma aktywnej nuty
  midi.length = 0; fakeNow = 305;
  sendBytes(sb, [0xB2, 74, 20, 0xD1, 120]);
  eq(midi, [[0xB2, 74, 20]]);
});

test('MPE ladder provenance: octave duplicate degree follows the nearest source key', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, { octaves: 2, startnotes: 3, targetnotes: 3 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 72, 100]); // 60@ch1, 72@ch2; octaves 2 -> [60, 72, 84]
  const entries = sb.buildLadderEntries(sb.heldEntries(), 2);
  eq(entries.map(e => [e.pitch, e.srcPitch, e.srcCh]), [[60, 60, 1], [72, 72, 2], [84, 72, 2]],
     '72 pochodzi z klawisza 72 (offset 0), nie z 60+12; 84 z 72+12');
  eq(sb.stepInfo('A', 0).notes[0].srcCh, 1);
  eq(sb.stepInfo('A', 1).notes[0].srcCh, 2);
  eq(sb.stepInfo('A', 2).notes[0].srcCh, 2);
  for (fakeNow = 0; fakeNow <= 300; fakeNow += 4) sb.tick(); // k=0 (25 ms), k=1 (275 ms)
  midi.length = 0; fakeNow = 280;
  sendBytes(sb, [0xD2, 88]);                   // aktywna nuta k=1 (72) na kanale idx2 ma zrodlo ch2
  eq(midi, [[0xD2, 88]]);
  midi.length = 0;
  sendBytes(sb, [0xD1, 44]);                   // ch1 jest zrodlem tylko dla stopnia 60 (nieaktywny)
  eq(midi, []);
});

test('MPE Block: simultaneous degree notes get distinct member channels routed to their own source keys', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, { startnotes: 3, targetnotes: 3, ashape: 11 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100, 0x93, 67, 100]);
  fakeNow = 25; sb.tick();                     // k=0 Block(A=3): [0, 1] -> 60 (src ch1) i 64 (src ch2)
  eq(midi, [[0x91, 60, 96], [0x92, 64, 96]]);
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0xD2, 44]);                   // ch2 -> tylko nuta 64
  eq(midi, [[0xD2, 44]]);
  midi.length = 0;
  sendBytes(sb, [0xD1, 55]);                   // ch1 -> tylko nuta 60
  eq(midi, [[0xD1, 55]]);
  midi.length = 0;
  sendBytes(sb, [0xD3, 66]);                   // ch3 (klawisz 67) nie jest zrodlem aktywnej nuty
  eq(midi, []);
});

test('MPE expression replication: two voices on one step get separate channels, same source drives both', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, {
    aon: 1, bon: 1, brate: 2,
  }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]);
  fakeNow = 25; sb.tick();                     // A i B graja stopien 60 (A=1) z klawisza 60@ch1
  eq(midi, [[0x91, 60, 96], [0x92, 60, 96]], 'dwie nuty na osobnych kanalach member');
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0xD1, 64]);
  eq(midi, [[0xD1, 64], [0xD2, 64]], 'ekspresja zrodla trafia na oba kanaly wyjsciowe');
});

test('MPE upper zone: notes on ch1 and ch2 allocate members 1..15, never master 16', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, { startnotes: 2, targetnotes: 2, arate: 1 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x90, 60, 100, 0x91, 64, 100]); // nuty na ch1 (idx 0) i ch2 (idx 1) -> upper
  eq(sb.memberPool(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
  for (fakeNow = 0; fakeNow <= 2500; fakeNow += 4) sb.tick();
  const ons = midi.filter(m => (m[0] & 0xF0) === 0x90);
  assert(ons.length >= 8, 'expected several generated notes');
  assert(ons.every(m => (m[0] & 0x0F) !== 15), 'master channel 16 (idx 15) is never used for notes');
  eq(ons.slice(0, 4).map(m => [(m[0] & 0x0F), m[1]]), [[0, 60], [1, 64], [2, 60], [3, 64]],
     'pierwsze cztery nuty rotuja po kanalach member idx 0,1,2,3');
});

test('MPE detection upgrades single-channel run: first key stays channel-wide, new notes use member pool', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, { startnotes: 2, targetnotes: 2 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100]);              // jeden palec na ch idx1 -> legacy (outCh = idx1)
  eq(sb.mpeActive(), false);
  fakeNow = 25; sb.tick();                     // k=0: pitch 60 na outCh idx1
  eq(midi, [[0x91, 60, 96]]);
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0xD1, 70]);                   // ekspresja kanalowa na wspolnym kanale
  eq(midi, [[0xD1, 70]]);
  midi.length = 0;
  sendBytes(sb, [0x92, 64, 100]);              // drugi palec na ch idx2 -> MPE lower
  eq(sb.mpeActive(), true);
  eq(sb.memberPool()[0], 1);
  for (fakeNow = 34; fakeNow <= 300; fakeNow += 4) sb.tick(); // k=1 o 275 ms: pitch 64 z ch2
  eq(midi, [[0x81, 60, 0], [0xD1, 0], [0x91, 64, 96]],
     'note-off k=0 + reset dawnego kanalu, potem Note On 64 na kanale member idx1');
  midi.length = 0; fakeNow = 305;
  sendBytes(sb, [0xD2, 77]);                   // zrodlo nowej nuty to ch2 -> kanal wyjsciowy idx1
  eq(midi, [[0xD1, 77]]);
  midi.length = 0;
  sendBytes(sb, [0xD1, 99]);                   // ch1 nie jest juz zrodlem aktywnej nuty
  eq(midi, []);
});

test('MPE stress: Block + Gate 200% + both voices stays within member channels and pairs all notes', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, {
    startnotes: 6, targetnotes: 6, ashape: 11, agate: 200,
    bon: 1, brate: 2, bshape: 11, bgate: 200,
  }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100, 0x93, 67, 100, 0x94, 72, 100, 0x95, 76, 100, 0x96, 79, 100]);
  for (fakeNow = 0; fakeNow <= 3000; fakeNow += 4) sb.tick();
  fakeNow = 4000; sb.tick();                   // dogaszenie ostatnich nut (zalegle kroki pomijane, bez nowych nut)
  const ons = midi.filter(m => (m[0] & 0xF0) === 0x90);
  const offs = midi.filter(m => (m[0] & 0xF0) === 0x80);
  assert(ons.length >= 60, 'expected a dense Block stream, got ' + ons.length);
  eq(ons.length, offs.length, 'kazdy Note On ma Note Off');
  assert(ons.every(m => { const c = m[0] & 0x0F; return c >= 1 && c <= 15; }), 'tylko kanaly member 1..15 (lower zone)');
  eq(sb.active.length, 0);
});

test('MPE allocator: pool exhaustion steals oldest note and resets its channel expression', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, MPE_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]); // MPE lower
  sb.active = [];
  for (let i = 0; i < 15; i++) {
    sb.active.push({ voice: 'A', pitch: 40 + i, ch: i + 1, offAt: 100000, srcKey: 'x', srcCh: 1 });
  }
  sb.outExpr = { 1: { bend: 12288, pressure: 50, slide: 70 }, 2: { bend: 8192, pressure: 10, slide: 0 } };
  sb.mpeNext = 0;
  midi.length = 0;
  const ch = sb.allocateChannel();
  eq(ch, 1, 'najstarsza nuta (kanal idx 1) zostaje przejeta');
  eq(midi, [[0x81, 40, 0], [0xE1, 0x00, 0x40], [0xD1, 0], [0xB1, 74, 0]],
     'Note Off przejetej nuty + reset ekspresji tylko na jej kanale');
  eq(sb.active.length, 14);
  eq(midi.some(m => (m[0] & 0x0F) === 2), false, 'ekspresja innego kanalu nietknieta');
});

test('MPE panic: releases notes, resets expression, clears state and keeps zone detection', () => {
  const { sb, midi, display } = loadEngine();
  setParams(sb, Object.assign({}, MPE_PARAMS, { agate: 100 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]);
  fakeNow = 25; sb.tick();                     // Note On 60 na kanale idx1, gate 100% -> offAt 275
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0xD1, 80, 0xB1, 74, 60]);
  eq(midi, [[0xD1, 80], [0xB1, 74, 60]]);
  midi.length = 0;
  sb.panic();
  eq(midi, [[0x81, 60, 0], [0xD1, 0], [0xB1, 74, 0]], 'Note Off + resety ekspresji');
  eq(sb.active.length, 0);
  eq(sb.held, {});
  eq(sb.inExpr, {});
  eq(sb.outExpr, {});
  eq(sb.mpeActive(), true, 'detekcja kanalow przezywa panic');
  eq(lastState(display).running, 0);
});

test('MPE held keys: same pitch on two channels are independent; chord pitches stay unique', () => {
  const { sb } = loadEngine();
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 60, 100]);
  eq(sb.heldCount(), 2);
  eq(sb.chordPitches(), [60]);
  eq(sb.buildLadderEntries(sb.heldEntries(), 2).map(e => [e.pitch, e.srcCh]), [[60, 1], [72, 1]],
     'tie-break: nizszy kanal wygrywa');
  sendBytes(sb, [0x81, 60, 0]);
  eq(sb.heldCount(), 1);
  eq(sb.buildLadderEntries(sb.heldEntries(), 2).map(e => [e.pitch, e.srcCh]), [[60, 2], [72, 2]]);
  sendBytes(sb, [0x82, 60, 0]);
  eq(sb.heldCount(), 0);
});

// --- 9. MIDI Thru: komunikaty niekonsumowane przechodza bez zmian
test('MIDI Thru: unused CCs, Program Change, SysEx and system messages pass unchanged', () => {
  const { sb, midi } = loadEngine();
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0xB0, 1, 64]);                // CC1 mod wheel
  eq(midi.pop(), [0xB0, 1, 64]);
  sendBytes(sb, [0xB2, 20, 5, 21, 6]);         // running status: dwa CC na kanale idx2
  eq(midi.splice(0), [[0xB2, 20, 5], [0xB2, 21, 6]]);
  sendBytes(sb, [0xC5, 42]);                   // Program Change
  eq(midi.pop(), [0xC5, 42]);
  sendBytes(sb, [0xC5, 43, 44]);               // running status PC
  eq(midi.splice(0), [[0xC5, 43], [0xC5, 44]]);
  sendBytes(sb, [0xF0, 0x7D, 1, 2, 3, 0xF7]);  // SysEx (jedno wyjscie: lista bajtow do midiout)
  eq(midi.pop(), [[0xF0, 0x7D, 1, 2, 3, 0xF7]]);
  // Realtime przerwany w srodku SysEx: realtime idzie od razu, ramka konczy sie po F7
  sendBytes(sb, [0xF0, 0x7D, 0xF8, 1, 0xFE, 2, 0xF7]);
  eq(midi.splice(0), [[0xF8], [0xFE], [[0xF0, 0x7D, 1, 2, 0xF7]]]);
  // System Common + Tune Request + realtime
  sendBytes(sb, [0xF2, 0x10, 0x20, 0xF1, 0x05, 0xF3, 0x07, 0xF6, 0xFA]);
  eq(midi.splice(0), [[0xF2, 0x10, 0x20], [0xF1, 0x05], [0xF3, 0x07], [0xF6], [0xFA]]);
  eq(sb.heldCount(), 0, 'thru nie dotyka stanu akordu');
});

test('MIDI Thru: consumed messages never leak to output', () => {
  const { sb, midi } = loadEngine();
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0xB3, 74, 50]);               // CC74 -> ekspresja (bez aktywnej nuty: cicho)
  sendBytes(sb, [0xD3, 40]);                   // Channel Pressure
  sendBytes(sb, [0xE3, 0x00, 0x50]);           // Pitch Bend
  sendBytes(sb, [0xA3, 60, 30]);               // Poly Aftertouch bez trzymanego klawisza
  sendBytes(sb, [0x93, 60, 100]);              // Note On -> akord (start procesu)
  sendBytes(sb, [0x83, 60, 0]);                // Note Off
  eq(midi, [], 'konsumowane komunikaty nie trafiaja na wyjscie');
  midi.length = 0;
  sendBytes(sb, [0xB3, 120, 0]);               // CC120 -> panic (konsumowane)
  eq(midi, []);
  sendBytes(sb, [0xB3, 123, 0]);
  eq(midi, []);
});

test('MIDI Thru: merged with generated notes and mapped expression (legacy)', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, MPE_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x90, 60, 100, 0xB0, 1, 100]); // Note On (konsumowane) + CC1 (thru)
  eq(midi.splice(0), [[0xB0, 1, 100]]);
  fakeNow = 25; sb.tick();                      // k=0: generowana nuta 60 na outCh 0
  eq(midi.splice(0), [[0x90, 60, 96]]);
  fakeNow = 30;
  sendBytes(sb, [0xE0, 0x00, 0x60, 0xB0, 1, 80]); // bend -> mapowana ekspresja; CC1 -> thru
  eq(midi.splice(0), [[0xE0, 0x00, 0x60], [0xB0, 1, 80]]);
  fakeNow = 40;
  sendBytes(sb, [0xB0, 64, 127]);               // CC64 sustain -> thru
  eq(midi.splice(0), [[0xB0, 64, 127]]);
});

test('MIDI Thru: MPE mode keeps original channels for control messages', () => {
  const { sb, midi } = loadEngine();
  setParams(sb, MPE_PARAMS);
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  sendBytes(sb, [0x91, 60, 100, 0x92, 64, 100]);
  fakeNow = 25; sb.tick();
  midi.length = 0; fakeNow = 30;
  sendBytes(sb, [0xB2, 1, 77, 0xC7, 9, 0xF0, 0x7D, 0x08, 0xF7]);
  eq(midi.splice(0), [[0xB2, 1, 77], [0xC7, 9], [[0xF0, 0x7D, 0x08, 0xF7]]],
     'CC/PC/SysEx zachowuja oryginalne kanaly (thru nie jest przemapowywane na kanaly member)');
  midi.length = 0;
  sendBytes(sb, [0xB1, 74, 64]);                // CC74 na kanale zrodla -> tylko mapowana ekspresja
  eq(midi.splice(0), [[0xB1, 74, 64]], 'CC74 bez duplikatu thru');
  sendBytes(sb, [0xB3, 74, 10]);                // CC74 z kanalu bez zrodla
  eq(midi.splice(0), [], 'CC74 nie wycieka jako thru');
});

// --- Groove: dane, matematyka, scheduler, velocity, random, cykl, widoki ---
const GROOVE_BASE = {
  octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 0, driftsteps: 1,
  aon: 1, arate: 1, aratemode: 0, ashape: 0, aoffset: 0, agate: 50, aoct: 0,
  bon: 0, brate: 1, bratemode: 0, bshape: 2, boffset: 0, bgate: 50, boct: 0,
  velocity: 96, accent: 0,
  groove: 0, grooveamount: 100, groovequantize: 0, groovevelocity: 0, grooverandom: 0, groovebase: 0
};
function grooveIndex(sb, label) {
  const i = Array.from(sb.GROOVE_OPTIONS).indexOf(label);
  assert(i > 0, 'missing groove label ' + label);
  return i;
}
function grooveStep(sb, voice, k, cursor) {
  return sb.computeEffectiveStep(voice, k, cursor || sb.emptyCursor());
}
function settle(sb) {
  runTicks(sb, 0, 24);
}

test('groove data: 36 curated templates + Off, valid profiles and velocity data', () => {
  const { sb } = loadEngine();
  eq(sb.GROOVE_TEMPLATES.length, 36);
  eq(sb.GROOVE_OPTIONS.length, 37);
  eq([sb.GROOVE_OPTIONS[0], sb.GROOVE_OPTIONS[1], sb.GROOVE_OPTIONS[36]],
     ['Off', 'MPC-1 16 Human', 'CR-78 16 Vel 14']);
  eq(Array.from(sb.GROOVE_BASE_OPTIONS), ['Auto', '1/4', '1/8', '1/16', '1/32']);
  const velTemplates = sb.GROOVE_TEMPLATES.filter(t => t.velocities);
  eq(velTemplates.map(t => t.label), ['CR-78 16 Vel 01', 'CR-78 16 Vel 03', 'CR-78 16 Vel 06',
    'CR-78 16 Vel 09', 'CR-78 16 Vel 12', 'CR-78 16 Vel 14']);
  for (const t of sb.GROOVE_TEMPLATES) {
    assert(t.offsets.length === Math.round(t.loopBeats / t.baseBeats), t.label + ' slot count');
    assert(t.loopBeats === 16 && (t.baseBeats === 0.25 || t.baseBeats === 0.5), t.label + ' loop/base');
    assert(t.offsets.every(o => Number.isInteger(o) && Math.abs(o) <= t.baseBeats * 500 + 1), t.label + ' offsets');
    if (t.velocities) assert(t.velocities.length === t.offsets.length && new Set(t.velocities).size > 4, t.label + ' velocity');
  }
});

test('groove Off and Amount 0: nominal timing unchanged (regression guard)', () => {
  const { sb } = loadEngine();
  setParams(sb, GROOVE_BASE);
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  let cur = sb.emptyCursor();
  for (let k = 0; k < 8; k++) {
    const item = grooveStep(sb, 'A', k, cur);
    eq([item.effBeat, item.velocities[0]], [item.info.beats, item.info.velocity]);
  }
  sb.groove(grooveIndex(sb, 'MPC3000 16 Swing 60'));
  sb.grooveamount(0);
  cur = sb.emptyCursor();
  for (let k = 0; k < 8; k++) {
    const item = grooveStep(sb, 'A', k, cur);
    eq([round4(item.effBeat), item.velocities[0]], [round4(item.info.beats), item.info.velocity]);
  }
});

test('groove timing: MPC3000 16 Swing 60 offsets, Amount scaling, Base override, Quantize', () => {
  const { sb } = loadEngine();
  setParams(sb, Object.assign({}, GROOVE_BASE, { groove: grooveIndex(sb, 'MPC3000 16 Swing 60') }));
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  let cur = sb.emptyCursor();
  const got = [];
  for (let k = 0; k < 8; k++) got.push(round4(grooveStep(sb, 'A', k, cur).effBeat));
  eq(got, [0, 0.302, 0.5, 0.802, 1, 1.292, 1.5, 1.802]);
  sb.grooveamount(50); cur = sb.emptyCursor();
  eq(round4(grooveStep(sb, 'A', 1, cur).effBeat), 0.276);
  sb.grooveamount(200); cur = sb.emptyCursor();
  eq(round4(grooveStep(sb, 'A', 1, cur).effBeat), 0.354);
  // Base 1/8: swing 16-stkowy nie rusza nut na slotach 1/8 (offsety parzyste = 0).
  sb.grooveamount(100); sb.groovebase(2); cur = sb.emptyCursor();
  const base8 = [];
  for (let k = 0; k < 4; k++) base8.push(round4(grooveStep(sb, 'A', k, cur).effBeat));
  eq(base8, [0, 0.25, 0.5, 0.75]);
  // Base Auto + Quantize 100 na triolach 1/8T: nuta 1/6 trafia do slotu 1/4 i dostaje +0.052.
  sb.groovebase(0); sb.arate(2); sb.aratemode(1); sb.grooveamount(100); sb.groovequantize(100);
  cur = sb.emptyCursor();
  eq(round4(grooveStep(sb, 'A', 0, cur).effBeat), 0);
  eq(round4(grooveStep(sb, 'A', 1, cur).effBeat), 0.302);
  sb.groovequantize(0); cur = sb.emptyCursor();
  eq(round4(grooveStep(sb, 'A', 1, cur).effBeat), round4(1 / 3 + 0.052));
});

test('groove 8-swung base: 16-stkowe nuty dostaja swing 8my, 8my coarser zostaja na miejscu', () => {
  const { sb } = loadEngine();
  setParams(sb, Object.assign({}, GROOVE_BASE, { groove: grooveIndex(sb, 'LinnDrum 8 Swing F'), arate: 1 }));
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  let cur = sb.emptyCursor();
  // offsets co 0.5 beatu: +0.208 (po 208/1000), interpolacja do 0 na kolejnym slocie.
  const a = grooveStep(sb, 'A', 0, cur);
  const b = grooveStep(sb, 'A', 1, cur);
  const c = grooveStep(sb, 'A', 2, cur);
  const d = grooveStep(sb, 'A', 3, cur);
  // Base Auto = 1/8: nuty 1/16 w oknie slotu 1/8 dostaja offset tego slotu (+0.208).
  eq([round4(a.effBeat), round4(b.effBeat), round4(c.effBeat), round4(d.effBeat)], [0, 0.458, 0.708, 0.75]);
  sb.arate(2); cur = sb.emptyCursor();
  eq([round4(grooveStep(sb, 'A', 0, cur).effBeat), round4(grooveStep(sb, 'A', 1, cur).effBeat)], [0, 0.708]);
  // Base 1/16: ten sam szablon daje interpolowany swing na 16-stkach (+0.104 na .25/.75).
  sb.arate(1); sb.groovebase(3); cur = sb.emptyCursor();
  const ov = [];
  for (let k = 0; k < 4; k++) ov.push(round4(grooveStep(sb, 'A', k, cur).effBeat));
  eq(ov, [0, 0.354, 0.708, 0.854]);
});

test('groove velocity: CR-78 profile positive/negative/zero depth, clamps and Block shares beat', () => {
  const { sb } = loadEngine();
  const vi = grooveIndex(sb, 'CR-78 16 Vel 01');
  setParams(sb, Object.assign({}, GROOVE_BASE, { groove: vi, velocity: 90, accent: 10 }));
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  const tpl = sb.activeGrooveTemplate();
  const factor = tpl.velocities[0] / 1000;
  let cur = sb.emptyCursor();
  let item = grooveStep(sb, 'A', 0, cur);
  const nominal = item.info.notes[0].velocity;
  eq(item.velocities[0], nominal, 'Velocity amount 0 = no imprint');
  sb.groovevelocity(100); cur = sb.emptyCursor();
  item = grooveStep(sb, 'A', 0, cur);
  eq(item.velocities[0], Math.round(nominal * factor));
  sb.groovevelocity(-100); cur = sb.emptyCursor();
  item = grooveStep(sb, 'A', 0, cur);
  eq(item.velocities[0], Math.round(nominal * (1 - (factor - 1))));
  sb.groovevelocity(100); sb.velocity(127); sb.accent(40); cur = sb.emptyCursor();
  item = grooveStep(sb, 'A', 0, cur);
  assert(item.velocities[0] >= 1 && item.velocities[0] <= 127);
  // Block: wszystkie nuty kroku maja ten sam efektywny beat i wspolny profil velocity.
  setParams(sb, Object.assign({}, GROOVE_BASE, { startnotes: 4, targetnotes: 4, ashape: 11,
    groove: grooveIndex(sb, 'MPC3000 16 Swing 60'), velocity: 80, accent: 0, groovevelocity: 100 }));
  cur = sb.emptyCursor();
  item = grooveStep(sb, 'A', 0, cur);
  eq(item.info.notes.length, 2);
  eq(round4(item.effBeat), 0);
  eq(item.velocities.length, 2);
  const item2 = grooveStep(sb, 'A', 1, cur);
  const i2 = grooveStep(sb, 'A', 1, sb.emptyCursor());
  eq(round4(item2.effBeat), round4(i2.effBeat));
});

test('groove random: deterministic per voice/step, bounded, scaled by Amount, order guarded', () => {
  const { sb } = loadEngine();
  setParams(sb, Object.assign({}, GROOVE_BASE, { groove: grooveIndex(sb, 'R8 16 Swing 02'), grooverandom: 100 }));
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  const run = () => {
    const cur = sb.emptyCursor();
    const out = [];
    for (let k = 0; k < 16; k++) out.push(round4(grooveStep(sb, 'A', k, cur).effBeat));
    return out;
  };
  const r1 = run(), r2 = run();
  eq(r1, r2, 'same input -> same jitter (preview == playback)');
  const nom = [];
  const cur = sb.emptyCursor();
  for (let k = 0; k < 16; k++) nom.push(grooveStep(sb, 'A', k, cur).nominalBeat);
  let changed = 0, prev = -Infinity;
  for (let k = 0; k < 16; k++) {
    if (Math.abs(r1[k] - nom[k]) > 0.001) changed++;
    assert(r1[k] > prev, 'step ' + k + ' keeps strict order');
    prev = r1[k];
  }
  assert(changed >= 8, 'random visibly humanizes the 16th grid');
  sb.grooverandom(0);
  const clean = [];
  const c2 = sb.emptyCursor();
  for (let k = 0; k < 16; k++) clean.push(round4(grooveStep(sb, 'A', k, c2).effBeat));
  eq(clean.slice(0, 4), [0, 0.374, 0.499, 0.875]);
  // Amount skaluje random: 0% = brak jittera takze przy Random 100.
  sb.grooverandom(100); sb.grooveamount(0);
  const c3 = sb.emptyCursor();
  const zero = [];
  for (let k = 0; k < 8; k++) zero.push(round4(grooveStep(sb, 'A', k, c3).effBeat));
  eq(zero, [0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75]);
});

test('groove scheduler: shifted notes fire on time, advance is caught by lookahead, trace/preview carry groove', () => {
  const h = loadEngine();
  const { sb, display } = h;
  setParams(sb, Object.assign({}, GROOVE_BASE, { aon: 1, bon: 0, arate: 1,
    groove: grooveIndex(sb, 'MPC3000 16 Swing 60'), agate: 50 }));
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  const times = hookNoteOnTimes(sb, () => fakeNow);
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  for (fakeNow = 0; fakeNow <= 700; fakeNow += 4) sb.tick();
  // k0@25ms, k1@0.302 beat (176ms), k2@0.5 (275ms), k3@0.802 (426ms), k4@528, k5@1.292 (672)
  eq(times, [28, 176, 276, 428, 528, 672]);
  const st = lastState(display);
  eq([st.tr.a[1][0], st.tr.a[1][1], st.tr.a[3][0], st.tr.a[3][1]], [1, 0.302, 3, 0.802]);
  // po 6 zagranych krokach podglad startuje od k6 (1.5) i pokazuje k7 = 1.802
  eq([st.pv.a[0][0], st.pv.a[0][1]], [6, 1.5]);
  assert(st.pv.a.some(e => e[0] === 7 && e[1] === 1.802), 'preview carries swung k7');
  eq(st.groove.on, 1);
  eq([st.groove.label, st.groove.baseLabel, st.groove.amount], ['MPC3000 16 Swing 60', 'Auto', 100]);

  // 16T: k1 efekt .1667 (przyspieszony wzgledem nominalnego .25) odpala sie przed nominalnym czasem.
  const h2 = loadEngine();
  const sb2 = h2.sb;
  setParams(sb2, Object.assign({}, GROOVE_BASE, { aon: 1, bon: 0, arate: 1,
    groove: grooveIndex(sb2, '909 16T') }));
  let t2 = 0; sb2.nowMs = () => t2;
  const times2 = hookNoteOnTimes(sb2, () => t2);
  [60, 64, 67, 72].forEach(p => sb2.noteOn(p, 100, 0));
  for (t2 = 0; t2 <= 330; t2 += 4) sb2.tick();
  // k0@28, k1: beat 0.25-0.082=0.168 -> 25+84=109ms -> tick 112 (nominalnie dopiero 150ms)
  // k2: beat 0.5+0.004=0.504 -> 277ms -> tick 280.
  eq(times2.slice(0, 3), [28, 112, 280]);
});

test('groove mid-run params reset queue; preview matches playback; panic/stop clear pending', () => {
  const { sb, display } = loadEngine();
  setParams(sb, GROOVE_BASE);
  let now = 0; sb.nowMs = () => now;
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  runTicks(sb, 0, 260); // k0@28, k1@153 (bez groove)
  let st = lastState(display);
  eq(st.tr.a.map(e => e[1]).slice(0, 2), [0, 0.25]);
  now = 260; sb.nowMs = () => now;
  sb.groove(grooveIndex(sb, 'MPC3000 16 Swing 60'));
  // po zmianie kolejka jest pusta do nastepnego ticka, ktory wypelnia ja z wyprzedzeniem
  eq([sb.pending.length, sb.scanA, sb.nextA], [0, 2, 2]);
  runTicks(sb, 264, 264);
  assert(sb.scanA > sb.nextA, 'lookahead queue runs ahead of nextA');
  st = lastState(display);
  assert(st.pv.a.some(e => e[0] === 3 && e[1] === 0.802), 'preview already shows swung k3 before it fires');
  runTicks(sb, 268, 720);
  st = lastState(display);
  const ks = st.tr.a.map(e => [e[0], round4(e[1])]);
  assert(ks.some(e => e[0] === 2 && e[1] === 0.5), 'k2 at 0.5 after change');
  assert(ks.some(e => e[0] === 3 && e[1] === 0.802), 'k3 swung after change');
  const firedK = ks.map(e => e[0]);
  eq(firedK, Array.from(new Set(firedK)), 'no step fired twice after queue reset');
  assert(st.pv.a.some(e => e[0] === 7 && e[1] === 1.802), 'later preview keeps swung offsets');
  sb.panic();
  eq([sb.pending.length, sb.active.length, sb.traceA.length], [0, 0, 0]);
  assert(JSON.stringify(lastState(display).pv.a).indexOf('"groove"') < 0 || lastState(display).groove.on === 1);
});

test('groove tempo change keeps beat phase; active note-off still scales; cycle includes groove loop', () => {
  const h = loadEngine();
  const { sb } = h;
  setParams(sb, Object.assign({}, GROOVE_BASE, { aon: 1, bon: 0, arate: 1, agate: 100,
    groove: grooveIndex(sb, 'MPC3000 16 Swing 60') }));
  sb.bang(); // rejestracja obserwatora tempa LiveAPI (emitTempo)
  let fakeNow = 0; sb.nowMs = () => fakeNow;
  [60, 64, 67, 72].forEach(p => sb.noteOn(p, 100, 0));
  const times = hookNoteOnTimes(sb, () => fakeNow);
  for (fakeNow = 0; fakeNow <= 172; fakeNow += 4) sb.tick(); // k0@28; k1 (0.302 beat = 176ms) jeszcze nie
  eq(times, [28]);
  fakeNow = 180;
  // Tempo 240 od 180: kotwica (180, beat 0.310). k1 (0.302) jest juz minimalnie zalegly,
  // ale w granicy LATE_SKIP, wiec odpala sie od razu; k2 eff .5 -> 180 + (0.5-0.31)*250 = 227.5 -> tick 228.
  h.emitTempo(240);
  for (fakeNow = 180; fakeNow <= 240; fakeNow += 4) sb.tick();
  eq(times.slice(0, 3), [28, 180, 228], 'tempo re-anchors grooved grid by beat');

  // Cykl: A 1/8 Up, A=K=4, 4/4 -> bazowo 1 takt; groove 16 beatow => 4 takty.
  const sb2 = loadEngine().sb;
  setParams(sb2, Object.assign({}, GROOVE_BASE, { aon: 1, bon: 0, arate: 2, startnotes: 4, targetnotes: 4 }));
  [60, 64, 67, 72].forEach(p => sb2.noteOn(p, 100, 0));
  eq(sb2.sequenceCycle(), { pre: 0, len: 1 });
  sb2.groove(grooveIndex(sb2, 'MPC3000 16 Swing 60'));
  eq(sb2.sequenceCycle(), { pre: 0, len: 4 });
  sb2.grooveamount(0);
  eq(sb2.sequenceCycle(), { pre: 0, len: 1 });
  sb2.grooveamount(100); sb2.beatsPerBar = 3;
  eq(sb2.sequenceCycle(), { pre: 0, len: 16 }, '3/4: 16-beat loop -> 16 bars (LCM by beats)');
});

test('playstyle view: engine sends hide/show to thispatcher outlet 2; Hold, Accent and groove move together', () => {
  const { sb } = loadEngine();
  const sent = [];
  sb.outlet = function () { sent.push(Array.prototype.slice.call(arguments)); };
  sb.loadbang();
  const hiddenAtLoad = ['param_hold', 'param_accent', 'param_groove'];
  for (const name of hiddenAtLoad) {
    assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'hide' && m[3] === name),
      'Pattern view hides ' + name + ' at load');
  }
  assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'show' && m[3] === 'param_velocity'),
    'Pattern view keeps velocity visible');
  sent.length = 0;
  sb.viewplaystyle();
  eq(sb.currentView, 'playstyle');
  assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'hide' && m[3] === 'param_octaves'));
  assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'hide' && m[3] === 'param_velocity'));
  for (const name of ['param_hold', 'param_accent', 'param_groove', 'cap_groove', 'sep_playstyle_mid']) {
    assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'show' && m[3] === name),
      'Playstyle view shows ' + name);
  }
  sent.length = 0;
  sb.viewladder();
  eq(sb.currentView, 'ladder');
  assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'show' && m[3] === 'param_octaves'));
  assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'show' && m[3] === 'param_velocity'));
  for (const name of ['param_hold', 'param_accent', 'param_groovebase']) {
    assert(sent.some(m => m[0] === 2 && m[1] === 'script' && m[2] === 'hide' && m[3] === name),
      'Ladder view hides ' + name);
  }
});

test('groove param setters clamp ranges and are automatable independently of Groove Off', () => {
  const { sb } = loadEngine();
  sb.groove(999); eq(sb.P.groove, 36);
  sb.groove(-5); eq(sb.P.groove, 0);
  sb.grooveamount(999); eq(sb.P.grooveamount, 200);
  sb.grooveamount(-1); eq(sb.P.grooveamount, 0);
  sb.groovequantize(101); eq(sb.P.groovequantize, 100);
  sb.groovevelocity(-999); eq(sb.P.groovevelocity, -100);
  sb.groovevelocity(101); eq(sb.P.groovevelocity, 100);
  sb.grooverandom(200); eq(sb.P.grooverandom, 100);
  sb.grooverandom(-2); eq(sb.P.grooverandom, 0);
  sb.groovebase(99); eq(sb.P.groovebase, 4);
  sb.groovebase(-1); eq(sb.P.groovebase, 0);
});

console.log('\n' + passed + ' passed, ' + failures.length + ' failed');
if (failures.length) { failures.forEach(f => console.log(' - ' + f)); process.exit(1); }
