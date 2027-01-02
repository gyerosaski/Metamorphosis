/*
 * Testy części webowej dokumentacji (bez DOM):
 *  - timeline.js: render klipu, pętle, zmiany akordu, Block, Runner vs render,
 *  - content.js: 23 kontrolki, geometria urządzenia, 5 przepisów Glass,
 *  - przebiegi Glass: niepuste, różne, o zadanych parametrach,
 *  - sekcja B Knee Play 2: On the Beach (5 czteronutowych drabin) i Telescoping (9 etapów),
 *  - treść niezależna od plików na dysku i wolna od presetów.
 * Uruchomienie: node test_metamorphosis_web.js
 */
'use strict';
const assert = require('assert');
const M = require('./docs/model.js');
const T = require('./docs/timeline.js');
const C = require('./docs/content.js');
const P = require('./docs/panel.js');

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { failures.push({ name, error: e }); console.log('FAIL  ' + name + '\n      ' + (e && e.message)); }
}
function renderRecipe(id, loops) {
  const r = C.recipeById[id];
  return T.render({ params: r.params, bpm: r.bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBars: r.loopBars, loops: loops || 1 });
}
function sig(events, n) {
  return events.slice(0, n || 14).map(e => [e.voice, e.pitch, +e.xBeat.toFixed(4), +e.durationBeats.toFixed(4)].join(':')).join('|');
}
function approx(a, b, eps) { return Math.abs(a - b) <= (eps || 1e-4); }
function countAt(events, beat, voice) {
  return events.filter(e => Math.abs(e.xBeat - beat) < 1e-6 && (!voice || e.voice === voice)).map(e => e.pitch).sort((a, b) => a - b);
}
function atClip(events, clipBeat, voice) {
  return events.filter(e => Math.abs(e.clipBeat - clipBeat) < 1e-6 && (!voice || e.voice === voice)).map(e => e.pitch).sort((a, b) => a - b);
}

console.log('\nTimeline — render i pętle');
test('render pojedynczego akordu zgadza się z previewHeld (2 takty)', () => {
  const P = Object.assign(M.cloneDefaults(), { octaves: 1, startnotes: 4, targetnotes: 4, driftbars: 0, arate: 2, ashape: 6, brate: 4, bshape: 9, bgate: 200, boct: -1 });
  const chord = [52, 55, 59, 64];
  const notes = chord.map(p => ({ pitch: p, start: 0, duration: 8 }));
  const r = T.render({ params: P, bpm: 120, beatsPerBar: 4, notes, clipBeats: 8, loops: 1 });
  const pv = T.previewHeld(P, chord, 120, 4, 2);
  const a = r.events.map(e => [e.voice, e.pitch, +e.beat.toFixed(4), +e.durationBeats.toFixed(4), e.velocity, e.k].join(':'));
  const b = pv.events.filter(e => e.beat < 8 - 1e-9).map(e => [e.voice, e.pitch, +e.beat.toFixed(4), +e.durationBeats.toFixed(4), e.velocity, e.k].join(':'));
  assert.deepStrictEqual(a, b);
});

test('buildTransitions: pełny akord na starcie, wspólne nuty trzymane przy zawinięciu', () => {
  // C-dur -> F-dur, pętla 2 takty; wspólne C pozostaje trzymane przy powrocie do C.
  const notes = [
    { pitch: 60, start: 0, duration: 4 }, { pitch: 64, start: 0, duration: 4 }, { pitch: 67, start: 0, duration: 4 },
    { pitch: 65, start: 4, duration: 4 }, { pitch: 69, start: 4, duration: 4 }, { pitch: 60, start: 4, duration: 4 }
  ];
  const tr = T.buildTransitions(notes, 8);
  assert.strictEqual(tr.changes.length, 2);
  assert.deepStrictEqual(tr.changes[0].onPitches, [60, 64, 67]);
  assert.deepStrictEqual(tr.changes[0].offPitches, []);
  // zawinięcie: z F-dur [60,65,69] do C-dur [60,64,67] — C zostaje, E/G wchodzą, F/A schodzą
  assert.deepStrictEqual(tr.changes[0].loopOffPitches, [65, 69]);
  assert.deepStrictEqual(tr.changes[0].loopOnPitches, [64, 67]);
  assert.deepStrictEqual(T.chordAt(notes, 8, 8), [60, 64, 67]);
  assert.deepStrictEqual(T.chordAt(notes, 8, 8.5), [60, 64, 67]);
  assert.deepStrictEqual(T.chordAt(notes, 8, 4.5), [60, 65, 69]);
});

test('Metamorphosis One: zmiany akordów w taktach i poprawny trill/bas w każdym takcie', () => {
  const r = C.recipeById.one, res = renderRecipe('one', 1);
  assert.strictEqual(res.events.length, 40);
  // Em: trill G3-B3 (naprzemiennie co 0,5 beatu), bas E2
  assert.deepStrictEqual(countAt(res.events, 0, 'A'), [55]);
  assert.deepStrictEqual(countAt(res.events, 0.5, 'A'), [59]);
  assert.deepStrictEqual(countAt(res.events, 0, 'B'), [40]);
  // G: trill nadal G-B, bas D2
  assert.deepStrictEqual(countAt(res.events, 4, 'A'), [55]);
  assert.deepStrictEqual(countAt(res.events, 4.5, 'A'), [59]);
  assert.deepStrictEqual(countAt(res.events, 4, 'B'), [38]);
  // Cmaj7: bas C2
  assert.deepStrictEqual(countAt(res.events, 8, 'B'), [36]);
  // C7: para E-Bb, bas C2
  assert.deepStrictEqual(countAt(res.events, 12, 'A'), [52]);
  assert.deepStrictEqual(countAt(res.events, 12.5, 'A'), [58]);
  assert.deepStrictEqual(countAt(res.events, 12, 'B'), [36]);
  assert.strictEqual(r.params.ashape, 6); assert.strictEqual(r.params.bshape, 9);
});

test('pętla: proces addytywny i dryf biegną dalej w drugim obiegu', () => {
  const P = Object.assign(M.cloneDefaults(), {
    octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 2, driftsteps: 1,
    arate: 2, ashape: 0, brate: 1, bshape: 2
  });
  const notes = C.recipeById.one.notes;
  const r1 = T.render({ params: P, bpm: 120, beatsPerBar: 4, notes, clipBars: 4, loops: 1 });
  const r2 = T.render({ params: P, bpm: 120, beatsPerBar: 4, notes, clipBars: 4, loops: 2 });
  assert.strictEqual(r1.events.length, 96);
  assert.strictEqual(r2.events.length, 192);
  const loop1 = r2.events.filter(e => e.loop === 0), loop2 = r2.events.filter(e => e.loop === 1);
  assert.strictEqual(loop1.length, loop2.length, 'liczba kroków na obieg jest stała; zmieniają się wysokości i aktywne A');
  // aktywne stopnie w drugim obiegu (takty 4–7) są większe niż w pierwszym (2–3)
  const maxA1 = Math.max(...loop1.map(e => e.A));
  const maxA2 = Math.max(...loop2.map(e => e.A));
  assert.strictEqual(maxA1, 3);
  assert.strictEqual(maxA2, 5);
  assert(maxA2 > maxA1, 'A powinno wzrosnąć w kolejnym obiegu');
  // na zawinięciu (clipBeat 16, bar 4) wraca akord Em, a aktywne A = 4: Up → krok 32 mod 4 = 0 → 52 (E3)
  assert.deepStrictEqual(atClip(r2.events, 16, 'A'), [52]);
  assert(r2.events.some(e => e.clipBeat >= 16 && e.loop === 1));
});

test('Block A=3: [D+F] ↔ A w 6/8, 18 nut, długość z Gate 55%', () => {
  const res = renderRecipe('three', 1), r = C.recipeById.three;
  assert.strictEqual(res.events.length, 18);
  assert.deepStrictEqual(countAt(res.events, 0, 'A'), [50, 53]);
  assert.deepStrictEqual(countAt(res.events, 0.5, 'A'), [57]);
  assert.deepStrictEqual(countAt(res.events, 1, 'A'), [50, 53]);
  const stepBeats = M.rateBeats(r.params.arate, r.params.aratemode);
  const expected = stepBeats * r.params.agate / 100;
  assert(approx(res.events[0].durationBeats, expected, 1e-5));
  assert(approx(expected, 0.275, 1e-9));
  assert.strictEqual(res.events.every(e => e.voice === 'A'), true);
  // po zawinięciu (6 beatów = 2 takty 6/8) akord D-F-A nadal trzymany
  const res2 = T.render({ params: r.params, bpm: r.bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBars: 2, loops: 2 });
  assert.strictEqual(res2.events.length, 36);
  assert.deepStrictEqual(atClip(res2.events, 6, 'A'), [50, 53]);
});

test('Hold w timeline: zmiana akordu klipu zastępuje zapamiętany akord także przy wspólnej nucie', () => {
  const params = Object.assign(M.cloneDefaults(), {
    octaves: 1, startnotes: 3, targetnotes: 3, driftbars: 0, arate: 2,
    ashape: 0, agate: 60, bon: 0, velocity: 96, accent: 0, hold: 1
  });
  const notes = [
    { pitch: 60, start: 0, duration: 4 }, { pitch: 64, start: 0, duration: 4 }, { pitch: 67, start: 0, duration: 4 },
    { pitch: 60, start: 4, duration: 4 }, { pitch: 65, start: 4, duration: 4 }, { pitch: 69, start: 4, duration: 4 }
  ];
  const res = T.render({ params, bpm: 120, beatsPerBar: 4, notes, clipBeats: 8, loops: 1 });
  const inFirst = res.events.filter(e => e.xBeat < 4 - 1e-9).map(e => e.pitch);
  const inSecond = res.events.filter(e => e.xBeat >= 4 - 1e-9).map(e => e.pitch);
  assert(inFirst.includes(64) && inFirst.includes(67), 'pierwszy akord gra pełne C-dur');
  assert.deepStrictEqual(Array.from(new Set(inSecond)).sort((a, b) => a - b), [60, 65, 69],
    'drugi akord nie accumuluje nut 64/67 mimo wspólnego C i Hold On');
  // Runner na żywo z Hold On daje ten sam przebieg przy zmianie akordu.
  const clipBeats = 8, bpm = 120, msPerBeat = 60000 / bpm;
  const runner = new T.Runner({ params, bpm, beatsPerBar: 4, notes, clipBeats });
  runner.start(0);
  for (let t = M.TICK_MS; t <= clipBeats * msPerBeat; t += M.TICK_MS) runner.tick(t);
  const fmt = e => [e.voice, e.pitch, +e.xBeat.toFixed(4), +e.durationBeats.toFixed(4)].join(':');
  assert.deepStrictEqual(runner.events.map(fmt), res.events.map(fmt));
});

test('Runner na żywo daje tę samą sekwencję co render offline (One, 1 obieg)', () => {
  const r = C.recipeById.one, clipBeats = r.loopBars * r.beatsPerBar, bpm = r.bpm, msPerBeat = 60000 / bpm;
  const offline = T.render({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats, loops: 1 });
  const runner = new T.Runner({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats });
  runner.start(0);
  const totalMs = clipBeats * msPerBeat + 10;
  for (let t = M.TICK_MS; t <= totalMs; t += M.TICK_MS) runner.tick(t);
  const live = runner.events.map(e => [e.voice, e.pitch, +e.xBeat.toFixed(4), +e.durationBeats.toFixed(4)].join(':'));
  const off = offline.events.map(e => [e.voice, e.pitch, +e.xBeat.toFixed(4), +e.durationBeats.toFixed(4)].join(':'));
  assert.deepStrictEqual(live, off);
});

test('Runner na żywo — dwa obiegi z pętlą (Four: Block + Fifth, zmiany akordu)', () => {
  const r = C.recipeById.four, clipBeats = r.loopBars * r.beatsPerBar, bpm = r.bpm, msPerBeat = 60000 / bpm;
  const offline = T.render({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats, loops: 2 });
  const runner = new T.Runner({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats });
  runner.start(0);
  const totalMs = 2 * clipBeats * msPerBeat + 10;
  for (let t = M.TICK_MS; t <= totalMs; t += M.TICK_MS) runner.tick(t);
  const fmt = (e) => [e.voice, e.pitch, +e.xBeat.toFixed(4), +e.durationBeats.toFixed(4), +e.clipBeat.toFixed(2)].join(':');
  assert.deepStrictEqual(runner.events.slice(0, offline.events.length).map(fmt), offline.events.map(fmt));
});

test('Runner: forecast zwraca przyszłe zdarzenia bez zmiany stanu', () => {
  const r = C.recipeById.one, clipBeats = r.loopBars * r.beatsPerBar, bpm = r.bpm;
  const runner = new T.Runner({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats });
  runner.start(0); runner.tick(1000); // ~1.95 bitu przy 117 BPM
  const snapBefore = runner.snapshot(1000);
  const nextA = runner.sim.nextA, nextB = runner.sim.nextB, evCount = runner.events.length;
  const fc = runner.forecast(1000, 4);
  assert(fc.length > 0);
  assert.strictEqual(runner.sim.nextA, nextA);
  assert.strictEqual(runner.sim.nextB, nextB);
  assert.strictEqual(runner.events.length, evCount);
  assert(fc.every(e => e.clipBeat >= snapBefore.absBeat - 1e-6));
  const full = T.render({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats, loops: 1 });
  // pierwsze prognozowane zdarzenie istnieje w pełnym renderze (ta sama wysokość i głos)
  assert(full.events.some(e => e.voice === fc[0].voice && e.pitch === fc[0].pitch));
});

test('Runner: edycja klipu w trakcie gry nie resetuje procesu ani fazy', () => {
  const r = C.recipeById.one, clipBeats = r.loopBars * r.beatsPerBar, bpm = r.bpm, msPerBeat = 60000 / bpm;
  const runner = new T.Runner({ params: r.params, bpm, beatsPerBar: r.beatsPerBar, notes: r.notes, clipBeats });
  runner.start(0);
  for (let t = 0; t <= 500; t += 4) runner.tick(t);
  const origin = runner.originBeat, startMs = runner.sim.startMs, nextA = runner.sim.nextA;
  runner.setInput([{ pitch: 60, start: 0, duration: 8 }, { pitch: 64, start: 0, duration: 8 }, { pitch: 67, start: 0, duration: 8 }], 500);
  assert.strictEqual(runner.sim.startMs, startMs);
  assert.strictEqual(runner.originBeat, origin);
  assert(runner.sim.nextA >= nextA);
  runner.setInput([], 504);
  assert.strictEqual(Object.keys(runner.sim.held).length, 0, 'pusty klip zwalnia trzymane nuty');
});

console.log('\nTimeline — przepisy Glass');
test('pięć przepisów: niepuste, różne przebiegi, poprawne głosy i parametry', () => {
  const ids = ['one', 'two', 'three', 'four', 'five'];
  const expected = {
    one: { bpm: 117, meter: '4/4', loopBars: 4, octaves: 1, startnotes: 4, targetnotes: 4, ashape: 6, bshape: 9, bon: 1 },
    two: { bpm: 104, meter: '4/4', loopBars: 2, octaves: 1, startnotes: 5, targetnotes: 5, ashape: 7, bshape: 9, bon: 1 },
    three: { bpm: 145, meter: '6/8', loopBars: 2, octaves: 1, startnotes: 3, targetnotes: 3, ashape: 11, bon: 0 },
    four: { bpm: 142, meter: '4/4', loopBars: 4, octaves: 2, startnotes: 6, targetnotes: 6, ashape: 11, bshape: 10, bon: 1 },
    five: { bpm: 120, meter: '4/4', loopBars: 4, octaves: 3, startnotes: 8, targetnotes: 8, aratemode: 2, brate: 3, bratemode: 1, ashape: 11, bshape: 10, driftbars: 4 }
  };
  const sigs = {};
  const summary = {};
  ids.forEach(id => {
    const r = C.recipeById[id], res = renderRecipe(id, 1);
    Object.keys(expected[id]).forEach(k => {
      const actual = (k === 'bpm' || k === 'meter' || k === 'loopBars') ? r[k] : r.params[k];
      assert.strictEqual(actual, expected[id][k], id + ': niezgodne ' + k);
    });
    M.PARAMS.forEach(def => {
      const v = r.params[def.key];
      assert(v !== undefined, id + ': brak parametru ' + def.key);
      assert(v >= def.min && v <= def.max, id + ': poza zakresem ' + def.key + '=' + v);
    });
    assert(res.events.length > 10, id + ': zbyt mało nut');
    assert(res.events.every(e => e.pitch >= 0 && e.pitch <= 127));
    assert(res.events.every(e => e.xBeat >= -1e-9 && e.xBeat < r.loopBars * r.beatsPerBar + 1e-9));
    sigs[id] = sig(res.events, 20);
    summary[id] = {
      n: res.events.length,
      A: res.events.filter(e => e.voice === 'A').length,
      B: res.events.filter(e => e.voice === 'B').length,
      pitchSet: new Set(res.events.map(e => e.pitch)).size
    };
  });
  const unique = new Set(Object.values(sigs));
  assert.strictEqual(unique.size, 5, 'każdy przepis powinien dawać inny przebieg');
  // One: 32 A + 8 B
  assert.deepStrictEqual([summary.one.A, summary.one.B], [32, 8]);
  // Two: fala G (D-G-B-G = 50,55,59,55) na starcie
  const two = renderRecipe('two', 1);
  assert.deepStrictEqual(two.events.filter(e => e.voice === 'A').slice(0, 4).map(e => e.pitch), [50, 55, 59, 55]);
  assert(two.events.some(e => e.voice === 'B' && e.pitch === 31), 'pedał G1 w głosie B');
  // Three: tylko A, para i pojedyncza nuta
  assert.deepStrictEqual([summary.three.A, summary.three.B], [18, 0]);
  // Four: Block + Fifth, wiele nut w tym samym kroku
  const four = renderRecipe('four', 1);
  assert.deepStrictEqual(countAt(four.events, 0, 'A'), [48, 51]);
  assert.deepStrictEqual(countAt(four.events, 0, 'B'), [36]);
  assert(four.events.some(e => e.voice === 'A' && e.shape === 11 && e.k % 2 === 1));
  // Five: 3 oktawy (parametr), dryf co 4 takty, B w 1/4T
  const fiveR = C.recipeById.five, five = renderRecipe('five', 1);
  assert.strictEqual(fiveR.params.octaves, 3);
  assert.strictEqual(fiveR.params.brate, 3); assert.strictEqual(fiveR.params.bratemode, 1);
  assert(five.events.some(e => e.voice === 'A' && e.shape === 11));
  assert(five.events.some(e => e.voice === 'B' && e.shape === 10));
  assert(five.events.some(e => e.A >= 8), 'aktywne A powinno osiągnąć 8');
  // każdy przepis ma 5 kroków walkthrough
  ids.forEach(id => {
    const w = C.walkById['glass-' + id];
    assert(w && w.steps.length === 5, 'walkthrough glass-' + id);
    assert.deepStrictEqual(w.steps.map(s => s.id), ['source', 'chord', 'params', 'play', 'live']);
  });
});

console.log('\nTimeline — sekcja B: Einstein on the Beach (Knee Play 2)');
test('On the Beach: pięć czteronutowych drabin i pełna komórka UpDown', () => {
  const w = C.walkById['beach-on-the-beach'];
  assert(w && w.kind === 'beach' && w.steps.length === 5, 'walkthrough On the Beach');
  assert.deepStrictEqual(w.steps.map(s => s.id), ['source', 'chords', 'params', 'play', 'live']);
  const setup = w.steps[1].setup;
  assert.strictEqual(setup.bpm, 152);
  assert.strictEqual(setup.meter, '4/4');
  assert.strictEqual(setup.beatsPerBar, 4);
  assert.strictEqual(setup.loopBars, 5);
  assert.strictEqual(setup.notes.length, 20);
  const ladder = [[60, 65, 68, 72], [61, 65, 68, 73], [61, 64, 69, 73], [63, 66, 69, 71], [59, 64, 68, 71]];
  ladder.forEach((pitches, i) => {
    const block = setup.notes.filter(n => Math.abs(n.start - i * 4) < 1e-9);
    assert.deepStrictEqual(block.map(n => n.pitch), pitches, 'drabina ' + i);
    assert(block.every(n => n.duration === 4), 'każda drabina trwa 4 beaty');
  });
  const p = w.steps[2].params;
  assert.strictEqual(p.bon, 0);
  assert.strictEqual(p.octaves, 1);
  assert.strictEqual(p.startnotes, 4);
  assert.strictEqual(p.targetnotes, 4);
  assert.strictEqual(p.arate, 2);
  assert.strictEqual(p.aratemode, 1);
  assert.strictEqual(p.ashape, 2);
  assert.strictEqual(p.agate, 90);
  const res = T.render({ params: p, bpm: setup.bpm, beatsPerBar: setup.beatsPerBar, notes: setup.notes, clipBars: setup.loopBars, loops: 1 });
  assert.strictEqual(res.events.length, 60, '5 drabin × 12 nut = 60 zdarzeń na obieg');
  assert(res.events.every(e => e.voice === 'A'), 'tylko głos A');
  ladder.forEach((pitches, c) => {
    const cell = [pitches[0], pitches[1], pitches[2], pitches[3], pitches[2], pitches[1]];
    const expected = cell.concat(cell);
    assert.deepStrictEqual(res.events.slice(c * 12, c * 12 + 12).map(e => e.pitch), expected, 'dwie komórki akordu ' + c);
  });
  assert.strictEqual(w.steps[3].apply, 'recipe+play');
  assert.strictEqual(w.steps[3].setup.params.targetnotes, 4);
});

test('Telescoping: dziewięć etapów 6→4→3→2→1→2→3→4→6', () => {
  const w = C.walkById['beach-telescoping'];
  assert(w && w.kind === 'beach' && w.steps.length === 5, 'walkthrough Telescoping');
  assert.deepStrictEqual(w.steps.map(s => s.id), ['source', 'chords', 'params', 'telescope', 'live']);
  assert.strictEqual(w.steps[3].apply, 'telescope');
  const stages = C.telescopingStages;
  assert.strictEqual(stages.length, 9);
  assert.deepStrictEqual(stages.map(s => s.target), [4, 4, 3, 2, 1, 2, 3, 4, 4]);
  assert.deepStrictEqual(stages.map(s => s.shape), [2, 0, 0, 0, 0, 0, 0, 0, 2]);
  assert.deepStrictEqual(stages.map(s => s.label), ['6 nut', '4 nuty', '3 nuty', '2 nuty', '1 nuta', '2 nuty', '3 nuty', '4 nuty', '6 nut']);
  assert.strictEqual(C.telescopingDemo.stages, stages);
  const setup = w.steps[3].setup;
  assert.strictEqual(setup.bpm, 152);
  assert.strictEqual(setup.meter, '4/4');
  assert.strictEqual(setup.loopBars, 5);
  assert.strictEqual(setup.notes.length, 20);
  const ladder = [[60, 65, 68, 72], [61, 65, 68, 73], [61, 64, 69, 73], [63, 66, 69, 71], [59, 64, 68, 71]];
  const base = w.steps[2].params;
  stages.forEach((st, si) => {
    const p = Object.assign({}, base, { startnotes: st.target, targetnotes: st.target, ashape: st.shape });
    const res = T.render({ params: p, bpm: setup.bpm, beatsPerBar: setup.beatsPerBar, notes: setup.notes, clipBars: setup.loopBars, loops: 1 });
    assert.strictEqual(res.events.length, 60, 'etap ' + si + ': 60 zdarzeń');
    assert(res.events.every(e => e.voice === 'A'), 'etap ' + si + ': tylko A');
    ladder.forEach((pitches, c) => {
      const expected = Array.from({ length: 12 }, (_, k) => pitches[st.cell[k % st.cell.length]]);
      assert.deepStrictEqual(res.events.slice(c * 12, c * 12 + 12).map(e => e.pitch), expected, 'etap ' + si + ', akord ' + c);
    });
  });
});

console.log('\nTreść i geometria');
test('29 parametr?w: Info View, widok i geometria wewnątrz 761×168', () => {
  assert.strictEqual(M.PARAMS.length, 29);
  const geo = C.device, seen = {};
  const all = Object.assign({}, geo.dials, geo.menus, geo.tabs, geo.toggles);
  assert.strictEqual(Object.keys(all).length, 29);
  M.PARAMS.forEach(p => {
    assert(C.info[p.key] && C.info[p.key][0] && C.info[p.key][1], 'brak Info View: ' + p.key);
    assert(C.device.dials[p.key] || C.device.menus[p.key] || C.device.tabs[p.key] || C.device.toggles[p.key], 'brak geometrii: ' + p.key);
    const r = all[p.key];
    assert(r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= geo.width && r[1] + r[3] <= geo.height, 'poza urządzeniem: ' + p.key);
    seen[p.key] = true;
    const owner = C.views.find(v => (v.controls || []).includes(p.key));
    assert(owner, 'parametr bez widoku: ' + p.key);
    assert(owner.zoomable && owner.region, 'widok parametru musi być zoomowalny: ' + p.key);
  });
  assert.strictEqual(Object.keys(seen).length, 29);
  C.views.forEach(v => {
    if (!v.region) return;
    assert(v.region[0] >= 0 && v.region[1] >= 0 && v.region[0] + v.region[2] <= geo.width && v.region[1] + v.region[3] <= geo.height, 'region poza urządzeniem: ' + v.id);
  });
  // strefy widoków nie nachodzą na siebie w obrębie wiersza (poza Voice A/B i LCD)
  const a = C.viewById.voiceA.region, b = C.viewById.voiceB.region;
  assert(a[0] === b[0] && a[2] === b[2] && a[1] + a[3] <= b[1], 'wiersze A/B powinny być rozłączne');
});

test('walkthrough: unikalne identyfikatory, poprawne cele, 8 przewodników', () => {
  assert.strictEqual(C.walkthroughs.length, 8);
  const ids = new Set();
  C.walkthroughs.forEach(w => {
    assert(!ids.has(w.id), 'duplikat walkthrough: ' + w.id); ids.add(w.id);
    assert(w.steps.length === w.stepsCount && w.steps.length >= 5);
    w.steps.forEach(s => {
      assert(s.id && s.title && s.lead && s.body, 'niepełny krok w ' + w.id);
      if (s.focus) {
        const v = C.viewById[s.focus];
        assert(v, 'nieznany widok w fokusie: ' + s.focus);
      }
      if (s.params) M.PARAMS.forEach(p => assert(Object.prototype.hasOwnProperty.call(s.params, p.key), 'brak parametru ' + p.key + ' w kroku ' + s.id));
      if (s.setup) {
        const st = s.setup; assert(st.bpm >= 60 && st.bpm <= 200); assert(st.meter && st.beatsPerBar > 0);
        assert(Array.isArray(st.notes) && st.notes.length > 0);
        st.notes.forEach(n => assert(n.pitch >= 0 && n.pitch <= 127 && n.start >= 0 && n.duration > 0));
      }
    });
  });
});

test('treść jest agnostyczna: bez presetów i odniesień do plików na dysku', () => {
  const text = JSON.stringify(C);
  [
    [/preset/i, 'wzmianka o presetach'],
    [/PAD[-_ ]?\d/i, 'identyfikator padu'],
    [/MOT[-_ ]?\d/i, 'identyfikator motywu'],
    [/MIDI_ARP/i, 'ścieżka MIDI_ARP'],
    [/chord_pads/i, 'folder chord_pads'],
    [/\.adv\b/i, 'plik .adv'],
    [/\.mid\b/i, 'plik .mid'],
    [/[A-Za-z]:\\\\Users\\\\/i, 'ścieżka dyskowa']
  ].forEach(([re, label]) => assert(!re.test(text), label + ' w treści dokumentacji'));
  assert.strictEqual(C.glassRoot, undefined);
  assert.strictEqual(C.padRoot, undefined);
  assert.strictEqual(C.presets, undefined);
  assert.strictEqual(C.basicsDemo.notes.length, 24);
});

test('analiza źródłowa i materiał Glass są opisane', () => {
  assert(C.recipes.every(r => r.notes.every(n => Number.isFinite(n.start) && n.duration > 0)));
  assert(C.recipes.every(r => r.clipBeats === undefined)); // długość wynika z loopBars × beatsPerBar
  const fs = require('fs'), path = require('path');
  const md = fs.readFileSync(path.join(__dirname, 'docs', 'analiza_midi_glass.md'), 'utf8');
  assert(md.indexOf('Metamorphosis Three') >= 0 && md.indexOf('Block') >= 0);
});

test('panel.js: pikselowa geometria, paleta i formaty wartości jak w Live', () => {
  // Paleta natywnych kontrolek (zmierzona w Live 12.4.17, domyślny ciemny motyw).
  assert.deepStrictEqual(P.COLORS.bg, [52, 52, 52]);
  assert.deepStrictEqual(P.COLORS.accentA, [255, 173, 86]);
  assert.deepStrictEqual(P.COLORS.accentB, [3, 195, 213]);
  assert.deepStrictEqual(P.COLORS.accentN, [131, 131, 131]);
  assert.deepStrictEqual(P.COLORS.sep, [40, 40, 40]);
  assert.deepStrictEqual(P.COLORS.menuBg, [29, 29, 29]);
  assert.deepStrictEqual(P.COLORS.ctrlBorder, [9, 9, 9]);
  assert.deepStrictEqual(P.LCD_COLORS.bg, [15, 15, 15]);
  assert.deepStrictEqual(P.LCD_COLORS.frame, [64, 64, 64]);
  assert.deepStrictEqual(P.LCD_COLORS.title, [216, 216, 216]);
  // 29 parametrów: każdy ma geometrię w panelu i w content.js, w tym samym miejscu.
  const allPanel = Object.assign({}, P.DIAL_DEFS, P.MENU_DEFS, P.TAB_DEFS, P.TOGGLE_DEFS);
  const allContent = Object.assign({}, C.device.dials, C.device.menus, C.device.tabs, C.device.toggles);
  assert.strictEqual(Object.keys(allPanel).length, 29);
  M.PARAMS.forEach(p => {
    assert(allPanel[p.key], 'brak kontrolki w panelu: ' + p.key);
    assert.deepStrictEqual(allPanel[p.key].rect, allContent[p.key], 'rect różni się od content.js: ' + p.key);
  });
  // Separatory, paski i zakładki widoku: dokładne współrzędne renderu Live.
  assert.deepStrictEqual(P.GEOM.hSeparators, [[248, 58, 505, 2], [248, 110, 505, 2], [248, 162, 505, 2]]);
  assert.deepStrictEqual(P.GEOM.vSeparator, [687, 8, 2, 47]);
  assert.deepStrictEqual(P.GEOM.playstyleSeparator, [248, 70, 505, 2]);
  assert.deepStrictEqual(C.device.separators.playstyle, [248, 70, 505, 1]);
  assert.deepStrictEqual(P.GEOM.hSeparators, C.device.separators.h);
  assert.deepStrictEqual(P.GEOM.vSeparator, C.device.separators.v);
  assert.deepStrictEqual(P.GEOM.bars.A.full, [243, 61, 1, 45]);
  assert.deepStrictEqual(P.GEOM.bars.B.full, [243, 113, 1, 45]);
  assert.deepStrictEqual(C.device.viewTabs, { pattern: [16, 14, 58, 18], ladder: [80, 14, 54, 18], playstyle: [140, 14, 72, 18] });
  assert.deepStrictEqual(Object.keys(P.VIEW_TABS), ['pattern', 'ladder', 'playstyle']);
  assert.deepStrictEqual(P.VIEW_TABS.pattern, { x: 8, y: 6, w: 58, h: 18 });
  assert.deepStrictEqual(P.VIEW_TABS.playstyle, { x: 132, y: 6, w: 72, h: 18 });
  // Hold: 23. parametr, przycisk displayowy na stronie Playstyle (bez podpisu).
  assert.deepStrictEqual(P.TOGGLE_DEFS.hold.rect, [697, 30, 56, 22]);
  assert.deepStrictEqual(C.device.toggles.hold, [697, 30, 56, 22]);
  assert.strictEqual(P.TOGGLE_DEFS.hold.header, undefined);
  assert.strictEqual(P.TOGGLE_DEFS.hold.page, 'playstyle');
  assert.strictEqual(P.TOGGLE_DEFS.hold.button, true);
  assert.strictEqual(P.TOGGLE_DEFS.hold.label, 'Hold');
  assert(!C.viewById.lcd.controls.includes('hold'), 'Hold nie należy już do widoku LCD');
  assert(C.viewById.playstyle.controls.includes('hold'), 'Hold należy do widoku Playstyle');
  assert(C.viewById.playstyle.controls.includes('accent'), 'Accent należy do widoku Playstyle');
  assert(!C.viewById.output.controls.includes('accent'), 'Accent nie należy już do Output');
  assert.strictEqual(P.formatLiveValue('hold', 0), 'Off');
  assert.strictEqual(P.formatLiveValue('hold', 1), 'On');
  assert.strictEqual(P.CAPTION_DEFS.length, 8);
  assert(C.device.captions.length === 8);
  assert.strictEqual(P.PLAYSTYLE_CAPTION_DEFS.length, 2);
  assert(C.device.playstyleCaptions.length === 2);
  assert(P.PLAYSTYLE_CAPTION_DEFS.every(c => c.text !== 'Hold'), 'Hold ma etykietę w przycisku, nie w podpisie');
  assert(P.CAPTION_DEFS.every(c => c.text !== 'Accent'), 'Accent ma natywną etykietę dialu');
  // Formaty wartości na natywnych kontrolkach (bez "Off", "+0 st", "90%").
  assert.strictEqual(P.formatLiveValue('driftbars', 0), '0');
  assert.strictEqual(P.formatLiveValue('driftbars', 4), '4');
  assert.strictEqual(P.formatLiveValue('agate', 90), '90 %');
  assert.strictEqual(P.formatLiveValue('bgate', 55), '55 %');
  assert.strictEqual(P.formatLiveValue('aoct', 0), '0');
  assert.strictEqual(P.formatLiveValue('aoct', -2), '-2');
  assert.strictEqual(P.formatLiveValue('boct', 2), '2');
  assert.strictEqual(P.formatLiveValue('arate', 2), '1/8');
  assert.strictEqual(P.formatLiveValue('aratemode', 1), 'Triplet');
  assert.strictEqual(P.formatLiveValue('ashape', 2), 'UpDown');
  assert.strictEqual(P.formatLiveValue('bshape', 11), 'Block');
  assert.strictEqual(P.formatLiveValue('velocity', 96), '96');
  assert.strictEqual(P.formatLiveValue('octaves', 2), '2');
  // Offset (dawniej Phase): etykieta Offset, zakres -8..8, wskazówka bipolar (jak w Live).
  for (const key of ['aoffset', 'boffset']) {
    assert.strictEqual(P.DIAL_DEFS[key].label, 'Offset');
    assert.strictEqual(P.DIAL_DEFS[key].min, -8);
    assert.strictEqual(P.DIAL_DEFS[key].max, 8);
    assert.strictEqual(P.DIAL_DEFS[key].bipolar, true);
  }
  assert.strictEqual(P.formatLiveValue('aoffset', -8), '-8');
  assert.strictEqual(P.formatLiveValue('aoffset', 0), '0');
  assert.strictEqual(P.formatLiveValue('boffset', 8), '8');
  // Playstyle page formats and geometry (29 params).
  assert(P.isPlaystyleKey('hold') && P.isPlaystyleKey('accent') && P.isPlaystyleKey('grooveamount'));
  assert(!P.isPlaystyleKey('velocity') && !P.isPlaystyleKey('aon'));
  assert.strictEqual(P.formatLiveValue('groove', 0), 'Off');
  assert.strictEqual(P.formatLiveValue('groove', 36), M.GROOVE_OPTIONS[36]);
  assert.strictEqual(P.formatLiveValue('groovebase', 0), 'Auto');
  assert.strictEqual(P.formatLiveValue('groovebase', 3), '1/16');
  assert.strictEqual(P.formatLiveValue('grooveamount', 100), '100 %');
  assert.strictEqual(P.formatLiveValue('groovevelocity', -50), '-50 %');
  assert(P.DIAL_DEFS.groovevelocity.bipolar === true);
  // Pattern/Ladder top row: 7 equal dials, Accent moved out.
  assert.deepStrictEqual(P.DIAL_DEFS.octaves.rect, [248, 8, 55, 47]);
  assert.deepStrictEqual(P.DIAL_DEFS.driftsteps.rect, [623, 8, 55, 47]);
  assert.deepStrictEqual(P.DIAL_DEFS.velocity.rect, [698, 8, 55, 47]);
  assert.deepStrictEqual(P.DIAL_DEFS.accent.rect, [697, 94, 56, 58]);
  assert.deepStrictEqual(P.DIAL_DEFS.grooveamount.rect, [248, 94, 56, 58]);
  assert.deepStrictEqual(P.DIAL_DEFS.grooverandom.rect, [584, 94, 56, 58]);
  assert.deepStrictEqual(P.MENU_DEFS.groove.rect, [248, 30, 284, 22]);
  assert.deepStrictEqual(P.TAB_DEFS.groovebase.rect, [547, 30, 135, 22]);
  assert.deepStrictEqual(P.TOGGLE_DEFS.hold.rect, P.DIAL_DEFS.accent.rect.slice(0, 1).concat([30, 56, 22]));
});

test('panel.js: LCD Pattern rysuje okno 1 taktu, Ladder puste komunikaty', () => {
  assert.strictEqual(P.PATTERN_BARS, 1);
  assert.deepStrictEqual(P.PAT, { x0: 10, x1: 218, top: 35, bottom: 124 });
  // Minimalny kontekst 2D nagrywający wywołania (bez DOM).
  function recCtx() {
    const lines = [], texts = [];
    let cur = null;
    const state = { font: '', fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', textAlign: 'left', textBaseline: 'alphabetic', letterSpacing: '0px' };
    const ctx = new Proxy(state, {
      get(t, prop) {
        if (prop in t) return t[prop];
        if (prop === 'measureText') return s => ({ width: String(s).length * 4 });
        if (prop === 'moveTo') return (x, y) => { cur = [x, y]; };
        if (prop === 'lineTo') return (x, y) => { if (cur) lines.push([cur[0], cur[1], x, y]); cur = [x, y]; };
        if (prop === 'fillText') return (s, x, y) => { texts.push({ s: String(s), x, y }); };
        return () => {};
      },
      set(t, prop, val) { t[prop] = val; return true; }
    });
    return { ctx, lines, texts };
  }
  const r = recCtx();
  P.drawLCD(r.ctx, {
    view: 'pattern', running: 0, k: 4, beatsPerBar: 4, aOn: 1, bOn: 1, effA: 4,
    pv: { a: [[0, 0, 60, 0.5, 96, 0, 4, 4]], b: [] }, tr: { a: [], b: [] }, cyc: null, bar: 0
  });
  // Pionowe linie siatki: 1 takt 4/4 → 5 linii co 52 px (10, 62, 114, 166, 218).
  const verticals = r.lines.filter(l => l[1] === P.PAT.top && l[3] === P.PAT.bottom).map(l => l[0]);
  assert.deepStrictEqual(verticals, [10, 62, 114, 166, 218]);
  // Ladder: brak akordu → Hold a chord; oba głosy off → Voices off.
  const a = recCtx();
  P.drawLCD(a.ctx, { view: 'ladder', k: 0, lad: [], aOn: 1, bOn: 1 });
  assert(a.texts.some(t => t.s === 'Hold a chord'), 'brak komunikatu Hold a chord');
  const b = recCtx();
  P.drawLCD(b.ctx, { view: 'ladder', k: 4, lad: [60, 62, 64, 65], aOn: 0, bOn: 0 });
  assert(b.texts.some(t => t.s === 'Voices off'), 'brak komunikatu Voices off');
  // Stale 1-taktowe okno opisane też w content.js.
  assert(!/okno 2 taktów/i.test(C.viewById.lcd.body), 'opis LCD nadal mówi o 2 taktach');
  assert(/1 takt/i.test(C.viewById.lcd.body) || /1 taktu/i.test(C.viewById.lcd.body), 'opis LCD bez 1 taktu');
});

test('groove w timeline: render, previewHeld i Runner dają te same przesunięte nuty', () => {
  const P = Object.assign(M.cloneDefaults(), {
    octaves: 1, startnotes: 4, targetnotes: 4, driftbars: 0, arate: 1, aratemode: 0,
    ashape: 0, agate: 50, bon: 0, velocity: 96, accent: 0,
    groove: M.GROOVE_OPTIONS.indexOf('MPC3000 16 Swing 60'), grooveamount: 100
  });
  const chord = [60, 64, 67, 72];
  const notes = chord.map(p => ({ pitch: p, start: 0, duration: 4 }));
  const res = T.render({ params: P, bpm: 120, beatsPerBar: 4, notes, clipBeats: 4, loops: 1 });
  const beats = res.events.map(e => +e.beat.toFixed(3));
  assert.deepStrictEqual(beats.slice(0, 8), [0, 0.302, 0.5, 0.802, 1, 1.292, 1.5, 1.802]);
  const pv = T.previewHeld(P, chord, 120, 4, 1);
  const fmt = e => [e.voice, e.pitch, +e.beat.toFixed(4), e.velocity, e.k].join(':');
  assert.deepStrictEqual(res.events.map(fmt), pv.events.map(fmt));
  const runner = new T.Runner({ params: P, bpm: 120, beatsPerBar: 4, notes, clipBeats: 4 });
  runner.start(0);
  for (let t = M.TICK_MS; t <= 4 * (60000 / 120); t += M.TICK_MS) runner.tick(t);
  const rfmt = e => [e.voice, e.pitch, +e.xBeat.toFixed(4), e.velocity, e.k].join(':');
  assert.deepStrictEqual(runner.events.map(rfmt), res.events.map(fmt));
  // velocity groove: CR-78 profil zmienia velocity przy dodatnim Velocity, odwraca przy ujemnym
  const V = Object.assign({}, P, { groove: M.GROOVE_OPTIONS.indexOf('CR-78 16 Vel 01'), groovevelocity: 100, velocity: 90 });
  const r1 = T.render({ params: V, bpm: 120, beatsPerBar: 4, notes, clipBeats: 1, loops: 1 });
  assert.notStrictEqual(r1.events[0].velocity, 90, 'velocity profile applied');
  const Vneg = Object.assign({}, V, { groovevelocity: -100 });
  const r2 = T.render({ params: Vneg, bpm: 120, beatsPerBar: 4, notes, clipBeats: 1, loops: 1 });
  assert.notStrictEqual(r1.events[0].velocity, r2.events[0].velocity, 'negative Velocity reverses imprint');
});

test('panel.js: LCD Playstyle rysuje placeholder albo wykres, trzy zakładki i stronę Playstyle', () => {
  function recCtx() {
    const lines = [], texts = [], arcs = [];
    let cur = null;
    const state = { globalAlpha: 1 };
    const ctx = new Proxy(state, {
      get(t, prop) {
        if (prop in t) return t[prop];
        if (prop === 'measureText') return s => ({ width: String(s).length * 4 });
        if (prop === 'moveTo') return (x, y) => { cur = [x, y]; };
        if (prop === 'lineTo') return (x, y) => { if (cur) lines.push([cur[0], cur[1], x, y]); cur = [x, y]; };
        if (prop === 'fillText') return (s) => { texts.push({ s: String(s) }); };
        if (prop === 'arc') return (x, y, r) => { arcs.push([x, y, r]); };
        return () => {};
      },
      set(t, prop, val) { t[prop] = val; return true; }
    });
    return { ctx, lines, texts, arcs };
  }
  const welcome = recCtx();
  P.drawLCD(welcome.ctx, { view: 'playstyle', groove: null });
  assert(welcome.texts.some(t => t.s === 'Pattern') && welcome.texts.some(t => t.s === 'Ladder') && welcome.texts.some(t => t.s === 'Playstyle'));
  assert(!welcome.texts.some(t => t.s === 'Hold'), 'Hold nie jest już rysowany w nagłówku LCD');
  assert(welcome.texts.some(t => t.s === 'Groove off'), 'empty groove placeholder');
  const params = Object.assign(M.cloneDefaults(), { groove: 6, grooveamount: 100, hold: 1, accent: 12 });
  const g = M.grooveDisplayState(params);
  const plot = recCtx();
  P.drawLCD(plot.ctx, { view: 'playstyle', groove: g, running: 0 });
  assert(!plot.texts.some(t => t.s === 'Groove off'), 'graph instead of placeholder');
  assert(plot.arcs.length >= g.offsets.length, 'at least one dot per groove slot');
  assert(plot.lines.length > 10, 'stems/grid drawn');
  // panel.js: strona Playstyle rysuje Hold, Accent i groove; Pattern ich nie pokazuje.
  const pan = recCtx();
  P.drawPanel(pan.ctx, params, 'playstyle');
  for (const label of ['Groove', 'Base', 'Hold', 'Amount', 'Quantize', 'Velocity', 'Random', 'Accent']) {
    assert(pan.texts.some(t => t.s === label), 'Playstyle panel missing ' + label);
  }
  assert(!pan.texts.some(t => t.s === 'Rate' || t.s === 'Shape'), 'Playstyle panel must not draw arp controls');
  const arp = recCtx();
  P.drawPanel(arp.ctx, params, 'pattern');
  assert(arp.texts.some(t => t.s === 'Rate') && arp.texts.some(t => t.s === 'Shape'));
  assert(!arp.texts.some(t => t.s === 'Hold' || t.s === 'Accent'), 'Pattern panel must not draw Hold/Accent');
  const all = recCtx();
  P.drawAll(all.ctx, params, { view: 'playstyle', groove: g, hold: 1 });
  assert(all.texts.some(t => t.s === 'Groove') && all.texts.some(t => t.s === 'Base'));
  assert(all.texts.some(t => t.s === 'Hold') && all.texts.some(t => t.s === 'Accent'));
  assert(all.texts.some(t => t.s === 'Amount') && all.texts.some(t => t.s === 'Random'));
});

console.log('\n' + passed + ' passed, ' + failures.length + ' failed');
if (failures.length) {
  failures.forEach(f => console.error('\n' + f.name + '\n' + (f.error && f.error.stack || f.error)));
  process.exit(1);
}
