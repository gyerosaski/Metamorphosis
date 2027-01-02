/*
 * Metamorphosis — model dla interaktywnej dokumentacji.
 *
 * Niezależny od DOM moduł UMD. Odtwarza reguły silnika `metamorphosis.js`
 * (drabina, proces addytywny/subtrakcyjny, kontury, dryf fazy, scheduler,
 * Note On/Off, panic) i jest porównywany z prawdziwym silnikiem w teście
 * `test_metamorphosis_docs.js`.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(root);
  else root.MetamorphosisModel = factory(root);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (root) {
  'use strict';

  // Dane groove'ow (generowane przez build_grooves.py): w przegladarce global
  // METAMORPHOSIS_GROOVES z docs/grooves-data.js, w Node require('./grooves-data.js').
  var GROOVE_DATA = (root && root.METAMORPHOSIS_GROOVES) || null;
  if (!GROOVE_DATA && typeof require === 'function') {
    try { GROOVE_DATA = require('./grooves-data.js'); } catch (e) { GROOVE_DATA = null; }
  }
  var GROOVE_TEMPLATES = (GROOVE_DATA && GROOVE_DATA.templates) ? GROOVE_DATA.templates : [];
  var GROOVE_OPTIONS = ['Off'];
  for (var gti = 0; gti < GROOVE_TEMPLATES.length; gti++) GROOVE_OPTIONS.push(GROOVE_TEMPLATES[gti].label);
  var GROOVE_OFFSET_SCALE = (GROOVE_DATA && GROOVE_DATA.offsetScale) ? GROOVE_DATA.offsetScale : 1000;
  var GROOVE_VELOCITY_SCALE = (GROOVE_DATA && GROOVE_DATA.velocityScale) ? GROOVE_DATA.velocityScale : 1000;
  var GROOVE_BASE_OPTIONS = ['Auto', '1/4', '1/8', '1/16', '1/32'];
  var GROOVE_BASE_BEATS = [0, 1.0, 0.5, 0.25, 0.125];
  var GROOVE_BASE_MAX = GROOVE_BASE_OPTIONS.length - 1;
  var MIN_ONSET_GAP = 0.0005;

  var BASE_RATES = [0.125, 0.25, 0.5, 1.0, 2.0]; // 1/32, 1/16, 1/8, 1/4, 1/2 (w beatach)
  var BASE_RATE_LABELS = ['1/32', '1/16', '1/8', '1/4', '1/2'];
  var RATE_MULTIPLIERS = [1.0, 2.0 / 3.0, 1.5]; // Straight, Triplet, Dotted
  var RATE_MODE_LABELS = ['Straight', 'Triplet', 'Dotted'];
  var RATE_SUFFIXES = ['', 'T', '.'];
  var BASE_RATE_MAX = BASE_RATES.length - 1;
  var RATE_MODE_MAX = RATE_MODE_LABELS.length - 1;
  var SHAPE_LABELS = ['Up', 'Down', 'UpDown', 'DownUp', 'OutIn', 'InOut', 'Trill', 'Wave', 'Rock', 'Pedal', 'Fifth', 'Block'];
  var SHAPE_MAX = SHAPE_LABELS.length - 1;
  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  var TICK_MS = 4;
  var START_DELAY_MS = 25;
  var GRACE_MS = 220;
  var LATE_SKIP_MS = 20;

  var DEFAULTS = {
    octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2,
    driftbars: 4, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 70, aoct: 0,
    bon: 1, brate: 1, bratemode: 0, bshape: 2, boffset: 0, bgate: 55, boct: 0,
    velocity: 96, accent: 12, hold: 0,
    groove: 0, grooveamount: 100, groovequantize: 0, groovevelocity: 0, grooverandom: 0, groovebase: 0
  };

  // Kolejność = kolejność parametrów Live w build_device.py.
  var PARAMS = [
    {
      key: 'octaves', label: 'Octaves', title: 'Liczba oktaw drabiny', group: 'process',
      shortname: 'Octaves', longname: 'Octaves', kind: 'range', min: 1, max: 3, def: 2,
      annotation: 'Ustawia liczbę oktaw akordu wchodzących do drabiny: od 1 do 3. Większa wartość rozszerza zakres dostępnych nut i pozwala uzyskać szersze arpeggio.'
    },
    {
      key: 'startnotes', label: 'Start', title: 'Początkowa liczba nut', group: 'process',
      shortname: 'Start', longname: 'Start Notes', kind: 'range', min: 1, max: 12, def: 2,
      annotation: 'Ustawia liczbę aktywnych stopni drabiny na początku procesu: od 1 do 12. Jeśli wartość jest mniejsza od Target, nuty są stopniowo dodawane, a jeśli większa — odejmowane.'
    },
    {
      key: 'targetnotes', label: 'Target', title: 'Docelowa liczba nut', group: 'process',
      shortname: 'Target', longname: 'Target Notes', kind: 'range', min: 1, max: 12, def: 6,
      annotation: 'Ustawia końcową liczbę aktywnych stopni drabiny: od 1 do 12. Proces zmierza do niej o jeden stopień co Evolve Bars taktów; wartość mniejsza od Start oznacza odejmowanie nut.'
    },
    {
      key: 'evolvebars', label: 'Evolve', title: 'Tempo zmian drabiny', group: 'process',
      shortname: 'Evolve', longname: 'Evolve Bars', kind: 'range', min: 1, max: 16, def: 2,
      annotation: 'Określa, co ile taktów zmienia się liczba aktywnych nut: od 1 do 16. Wartość 1 oznacza zmianę co takt, a 2 — co dwa takty.'
    },
    {
      key: 'driftbars', label: 'Drift Bars', title: 'Interwał dryfu fazy', group: 'process',
      shortname: 'Drift Bars', longname: 'Drift Bars', kind: 'range', min: 0, max: 16, def: 4,
      annotation: 'Ustawia, co ile taktów głos B przesuwa offset o wartość Drift Steps: od 0 do 16. Wartość 0 wyłącza dryf fazy, a 1 przesuwa głos B co takt.'
    },
    {
      key: 'driftsteps', label: 'Drift Steps', title: 'Krok dryfu fazy', group: 'process',
      shortname: 'Drift Steps', longname: 'Drift Steps', kind: 'range', min: 1, max: 8, def: 1,
      annotation: 'Określa, o ile kroków wzorca głos B przesuwa się przy każdym dryfie: od 1 do 8. Większa wartość mocniej rozsuwa głosy A i B.'
    },
    {
      key: 'aon', label: 'On', title: 'Głos A', group: 'voiceA',
      shortname: 'A On', longname: 'A On', kind: 'toggle', min: 0, max: 1, def: 1,
      annotation: 'Włącza lub wyłącza głos A. Wyłączenie natychmiast zwalnia jego brzmiące nuty, a ustawienia głosu pozostają zapamiętane.'
    },
    {
      key: 'arate', label: 'Rate', title: 'Długość kroku głosu A', group: 'voiceA',
      shortname: 'A Rate', longname: 'A Rate', kind: 'select', min: 0, max: 4, def: 2,
      options: BASE_RATE_LABELS,
      annotation: 'Wybiera podstawową długość kroku głosu A: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny — prosty, triolowy lub z kropką — ustawia sąsiedni przełącznik A Rate Mode.'
    },
    {
      key: 'aratemode', label: 'Mode', title: 'Tryb długości kroku głosu A', group: 'voiceA',
      shortname: 'A Rate Mode', longname: 'A Rate Mode', kind: 'segmented', min: 0, max: 2, def: 0,
      options: RATE_MODE_LABELS,
      annotation: 'Wybiera wariant rytmiczny podstawowej długości kroku głosu A: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Na przykład 1/8 z trybem Triplet daje 1/8T.'
    },
    {
      key: 'ashape', label: 'Shape', title: 'Kształt konturu głosu A', group: 'voiceA',
      shortname: 'A Shape', longname: 'A Shape', kind: 'select', min: 0, max: SHAPE_MAX, def: 0,
      options: SHAPE_LABELS,
      annotation: 'Wybiera kształt konturu głosu A: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Trill, Wave, Rock, Pedal i Fifth skupiają się na wybranych stopniach, a Block gra naprzemiennie dolną parę i górny blok (do 3 nut).'
    },
    {
      key: 'aoffset', label: 'Offset', title: 'Przesunięcie wzorca głosu A', group: 'voiceA',
      shortname: 'A Offset', longname: 'A Offset', kind: 'range', min: -8, max: 8, def: 0,
      annotation: 'Przesuwa początek wzorca głosu A o wybraną liczbę kroków: od -8 do +8. Wartość 0 zaczyna kontur od pierwszego kroku, wartości dodatnie przesuwają go w przód, a ujemne w tył.'
    },
    {
      key: 'agate', label: 'Gate', title: 'Długość nut głosu A', group: 'voiceA',
      shortname: 'A Gate', longname: 'A Gate', kind: 'range', min: 5, max: 200, def: 70, unit: '%',
      annotation: 'Ustawia długość nut głosu A jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).'
    },
    {
      key: 'aoct', label: 'Octave', title: 'Transpozycja oktawowa głosu A', group: 'voiceA',
      shortname: 'A Octave', longname: 'A Octave', kind: 'range', min: -2, max: 2, def: 0, unit: 'st',
      annotation: 'Przesuwa głos A w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.'
    },
    {
      key: 'bon', label: 'On', title: 'Głos B', group: 'voiceB',
      shortname: 'B On', longname: 'B On', kind: 'toggle', min: 0, max: 1, def: 1,
      annotation: 'Włącza lub wyłącza głos B, czyli głos fazowy. Wyłączenie natychmiast zwalnia jego nuty, a ustawienia głosu pozostają zapamiętane.'
    },
    {
      key: 'brate', label: 'Rate', title: 'Długość kroku głosu B', group: 'voiceB',
      shortname: 'B Rate', longname: 'B Rate', kind: 'select', min: 0, max: 4, def: 1,
      options: BASE_RATE_LABELS,
      annotation: 'Wybiera podstawową długość kroku głosu B: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny ustawia sąsiedni przełącznik B Rate Mode, niezależnie od głosu A.'
    },
    {
      key: 'bratemode', label: 'Mode', title: 'Tryb długości kroku głosu B', group: 'voiceB',
      shortname: 'B Rate Mode', longname: 'B Rate Mode', kind: 'segmented', min: 0, max: 2, def: 0,
      options: RATE_MODE_LABELS,
      annotation: 'Wybiera wariant rytmiczny podstawowej długości kroku głosu B: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Różne tryby głosów A i B tworzą polirytmię.'
    },
    {
      key: 'bshape', label: 'Shape', title: 'Kształt konturu głosu B', group: 'voiceB',
      shortname: 'B Shape', longname: 'B Shape', kind: 'select', min: 0, max: SHAPE_MAX, def: 2,
      options: SHAPE_LABELS,
      annotation: 'Wybiera kształt konturu głosu B: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Kształt działa na tej samej drabinie co głos A, ale z własnym offsetem; Block może grać kilka nut w jednym kroku.'
    },
    {
      key: 'boffset', label: 'Offset', title: 'Początkowe przesunięcie głosu B', group: 'voiceB',
      shortname: 'B Offset', longname: 'B Offset', kind: 'range', min: -8, max: 8, def: 0,
      annotation: 'Ustawia początkowe przesunięcie wzorca głosu B w krokach: od -8 do +8. Do tej wartości co Drift Bars taktów dodawany jest dryf fazy.'
    },
    {
      key: 'bgate', label: 'Gate', title: 'Długość nut głosu B', group: 'voiceB',
      shortname: 'B Gate', longname: 'B Gate', kind: 'range', min: 5, max: 200, def: 55, unit: '%',
      annotation: 'Ustawia długość nut głosu B jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).'
    },
    {
      key: 'boct', label: 'Octave', title: 'Transpozycja oktawowa głosu B', group: 'voiceB',
      shortname: 'B Octave', longname: 'B Octave', kind: 'range', min: -2, max: 2, def: 0, unit: 'st',
      annotation: 'Przesuwa głos B w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.'
    },
    {
      key: 'velocity', label: 'Velocity', title: 'Bazowe velocity nut', group: 'output',
      shortname: 'Velocity', longname: 'Velocity', kind: 'range', min: 1, max: 127, def: 96,
      annotation: 'Ustawia podstawowe velocity generowanych nut: od 1 do 127. Do tej wartości dodawany jest Accent, gdy nuta wypada na pierwszym stopniu drabiny.'
    },
    {
      key: 'accent', label: 'Accent', title: 'Akcent pierwszego stopnia', group: 'output',
      shortname: 'Accent', longname: 'Accent', kind: 'range', min: 0, max: 40, def: 12,
      annotation: 'Ustawia wartość dodawaną do velocity, gdy grany jest pierwszy stopień drabiny: od 0 do 40. Wartość 0 wyłącza akcentowanie.'
    },
    {
      key: 'hold', label: 'Hold', title: 'Podtrzymanie akordu', group: 'performance',
      shortname: 'Hold', longname: 'Hold', kind: 'toggle', min: 0, max: 1, def: 0,
      annotation: 'Włącza podtrzymanie: po puszczeniu klawiszy arpeggio gra dalej zapamiętany akord. Kolejny klawisz po puszczeniu wszystkich zastępuje akord, a gdy trzymasz jakiś klawisz, nowe nuty dodają się, a powtórzone usuwają.'
    },
    {
      key: 'groove', label: 'Groove', title: 'Wybór szablonu groove\'u', group: 'groove',
      shortname: 'Groove', longname: 'Groove', kind: 'select', min: 0, max: GROOVE_OPTIONS.length - 1, def: 0,
      options: GROOVE_OPTIONS,
      annotation: 'Wybiera szablon rytmiczny z biblioteki Grooves From Mars albo Off. Szablon przesuwa czasy nut i może modyfikować velocity; działa globalnie na oba głosy.'
    },
    {
      key: 'grooveamount', label: 'Amount', title: 'Siła groove\'u', group: 'groove',
      shortname: 'Amount', longname: 'Groove Amount', kind: 'range', min: 0, max: 200, def: 100, unit: '%',
      annotation: 'Skaluje odchyłki czasowe, random i velocity z szablonu: 0% wyłącza efekt, 100% gra go w pełni, a wartości do 200% mocniej przesuwają nuty.'
    },
    {
      key: 'groovequantize', label: 'Quantize', title: 'Kwantyzacja przed groove\'em', group: 'groove',
      shortname: 'Quantize', longname: 'Groove Quantize', kind: 'range', min: 0, max: 100, def: 0, unit: '%',
      annotation: 'Ściąga nuty do najbliższego slotu siatki Base, zanim zadziała szablon: 0% zostawia oryginalny rytm, a 100% całkowicie kwantyzuje do wybranej siatki.'
    },
    {
      key: 'groovevelocity', label: 'Velocity', title: 'Wpływ velocity szablonu', group: 'groove',
      shortname: 'Velocity', longname: 'Groove Velocity', kind: 'range', min: -100, max: 100, def: 0, unit: '%',
      annotation: 'Określa, jak mocno profil velocity szablonu zmienia głośność nut: wartości dodatnie wzmacniają akcenty, ujemne je odwracają, a 0% wyłącza wpływ.'
    },
    {
      key: 'grooverandom', label: 'Random', title: 'Humanizacja rytmu', group: 'groove',
      shortname: 'Random', longname: 'Groove Random', kind: 'range', min: 0, max: 100, def: 0, unit: '%',
      annotation: 'Dodaje deterministyczne losowe odchylenie czasowe każdemu krokowi, do połowy kroku Base przy 100%. Wartość 0% gra idealnie równo, a podgląd zgadza się z playbackiem.'
    },
    {
      key: 'groovebase', label: 'Base', title: 'Siatka odniesienia groove\'u', group: 'groove',
      shortname: 'Base', longname: 'Groove Base', kind: 'select', min: 0, max: GROOVE_BASE_MAX, def: 0,
      options: GROOVE_BASE_OPTIONS,
      annotation: 'Wybiera siatkę, względem której liczony jest szablon i kwantyzacja: Auto używa naturalnej siatki szablonu (1/8 lub 1/16), a pozostałe opcje wymuszają 1/4, 1/8, 1/16 lub 1/32.'
    }
  ];

  var GROUP_LABELS = { process: 'Process', voiceA: 'Voice A', voiceB: 'Voice B', output: 'Output', performance: 'Performance', groove: 'Groove' };

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function clampInt(v, lo, hi) {
    v = Math.round(Number(v));
    if (isNaN(v)) v = lo;
    return clamp(v, lo, hi);
  }
  function cloneDefaults() {
    var o = {};
    for (var k in DEFAULTS) if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) o[k] = DEFAULTS[k];
    return o;
  }
  function midiName(p) {
    p = Math.round(Number(p));
    if (isNaN(p)) return '—';
    var pc = ((p % 12) + 12) % 12;
    return NOTE_NAMES[pc] + (Math.floor(p / 12) - 1);
  }
  function signed(v) {
    v = Math.round(Number(v));
    if (isNaN(v)) v = 0;
    return (v > 0 ? '+' : '') + v;
  }
  function formatParam(key, value) {
    if (key === 'aon' || key === 'bon' || key === 'hold') return value ? 'On' : 'Off';
    if (key === 'driftbars') return Number(value) > 0 ? String(value) : 'Off';
    if (key === 'arate' || key === 'brate') return BASE_RATE_LABELS[clampInt(value, 0, BASE_RATE_MAX)];
    if (key === 'aratemode' || key === 'bratemode') return RATE_MODE_LABELS[clampInt(value, 0, RATE_MODE_MAX)];
    if (key === 'ashape' || key === 'bshape') return SHAPE_LABELS[clampInt(value, 0, SHAPE_MAX)];
    if (key === 'groove') return GROOVE_OPTIONS[clampInt(value, 0, GROOVE_OPTIONS.length - 1)];
    if (key === 'groovebase') return GROOVE_BASE_OPTIONS[clampInt(value, 0, GROOVE_BASE_MAX)];
    if (key === 'grooveamount' || key === 'groovequantize' || key === 'grooverandom') return String(value) + '%';
    if (key === 'groovevelocity') return signed(value) + '%';
    if (key === 'agate' || key === 'bgate') return String(value) + '%';
    if (key === 'aoct' || key === 'boct') return signed(value) + ' st';
    return String(value);
  }

  // ---------------------------------------------------------------- groove rules
  function activeGrooveTemplate(params) {
    var idx = clampInt(params.groove, 0, GROOVE_OPTIONS.length - 1);
    if (idx <= 0 || idx > GROOVE_TEMPLATES.length) return null;
    return GROOVE_TEMPLATES[idx - 1] || null;
  }
  function grooveBaseBeats(params) {
    var tpl = activeGrooveTemplate(params);
    if (!tpl) return 0.25;
    var idx = clampInt(params.groovebase, 0, GROOVE_BASE_MAX);
    return idx === 0 ? (Number(tpl.baseBeats) || 0.25) : GROOVE_BASE_BEATS[idx];
  }
  function grooveOffsetAt(tpl, beat) {
    if (!tpl || !tpl.offsets || !tpl.offsets.length) return 0;
    var n = tpl.offsets.length;
    var loop = Number(tpl.loopBeats) || 16;
    var base = Number(tpl.baseBeats) || 0.25;
    var phase = beat % loop;
    if (phase < 0) phase += loop;
    var x = phase / base;
    var i = Math.floor(x) % n;
    var f = x - Math.floor(x);
    var j = (i + 1) % n;
    return (tpl.offsets[i] * (1 - f) + tpl.offsets[j] * f) / GROOVE_OFFSET_SCALE;
  }
  function grooveVelocityFactorAt(tpl, beat) {
    if (!tpl || !tpl.velocities || !tpl.velocities.length) return 1;
    var n = tpl.velocities.length;
    var loop = Number(tpl.loopBeats) || 16;
    var base = Number(tpl.baseBeats) || 0.25;
    var phase = beat % loop;
    if (phase < 0) phase += loop;
    var slot = Math.round(phase / base) % n;
    if (slot < 0) slot += n;
    return tpl.velocities[slot] / GROOVE_VELOCITY_SCALE;
  }
  function hash01(seed, k) {
    var x = Math.sin((k + 1) * 127.1 + seed * 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }
  function grooveLookaheadBeats(params) {
    var tpl = activeGrooveTemplate(params);
    if (!tpl) return 0;
    var amount = clampInt(params.grooveamount, 0, 200) / 100;
    var quant = clampInt(params.groovequantize, 0, 100) / 100;
    if (amount === 0 && quant === 0) return 0;
    var base = grooveBaseBeats(params);
    var maxNative = Math.max(base, Number(tpl.baseBeats) || base);
    var adv = 0.5 * base * quant + 0.5 * maxNative * amount +
      0.5 * base * (clampInt(params.grooverandom, 0, 100) / 100) * amount + 0.02;
    if (adv < 0) adv = 0;
    return Math.min(2.0, adv);
  }
  function emptyCursor() { return { prev: -Infinity, prevQB: -Infinity }; }
  function copyCursor(c) { return { prev: c.prev, prevQB: c.prevQB }; }

  // Efektywny krok: nominalny evaluateStep + groove/quantize/random/velocity.
  function effectiveStep(params, pitches, voice, k, bpm, beatsPerBar, cursor) {
    if (!cursor) cursor = emptyCursor();
    var info = evaluateStep(params, pitches, voice, k, bpm, beatsPerBar);
    if (!info) return null;
    var before = copyCursor(cursor);
    var tpl = activeGrooveTemplate(params);
    var amount = clampInt(params.grooveamount, 0, 200) / 100;
    var nominal = info.beats;
    var eff = nominal, qb = nominal, anchor = nominal;
    if (tpl) {
      var base = grooveBaseBeats(params);
      anchor = Math.round(nominal / base) * base;
      qb = nominal + (anchor - nominal) * (clampInt(params.groovequantize, 0, 100) / 100);
      var delta = grooveOffsetAt(tpl, anchor) * amount;
      var rnd = (hash01(info.isA ? 1 : 2, k) * 2 - 1) *
        0.5 * base * (clampInt(params.grooverandom, 0, 100) / 100) * amount;
      var raw = qb + delta + rnd;
      var merged = isFinite(cursor.prevQB) && Math.abs(qb - cursor.prevQB) < 1e-7;
      var lower = 0;
      if (isFinite(cursor.prev)) {
        var need = merged ? cursor.prev : cursor.prev + MIN_ONSET_GAP;
        if (need > lower) lower = need;
      }
      eff = Math.max(raw, lower);
    }
    cursor.prev = eff;
    cursor.prevQB = qb;
    var velDepth = (tpl && tpl.velocities) ? (clampInt(params.groovevelocity, -100, 100) / 100) * amount : 0;
    var vf = velDepth !== 0 ? grooveVelocityFactorAt(tpl, anchor) : 1;
    var vels = [];
    var anyPlayable = false;
    for (var i = 0; i < info.notes.length; i++) {
      var n = info.notes[i];
      var v = n.velocity;
      if (n.playable) {
        if (velDepth !== 0) v = clampInt(v * (1 + (vf - 1) * velDepth), 1, 127);
        anyPlayable = true;
      }
      vels.push(v);
    }
    return {
      voice: voice, isA: info.isA, k: k, info: info,
      effBeat: eff, nominalBeat: nominal, qBeat: qb, anchorBeat: anchor,
      velocities: vels, playable: anyPlayable,
      cursorBefore: before, cursorAfter: copyCursor(cursor)
    };
  }
  function grooveDisplayState(params) {
    var tpl = activeGrooveTemplate(params);
    var baseBeats = grooveBaseBeats(params);
    var baseIdx = clampInt(params.groovebase, 0, GROOVE_BASE_MAX);
    if (!tpl) {
      return {
        on: 0, id: '', label: 'Off', category: '',
        amount: clampInt(params.grooveamount, 0, 200), quantize: clampInt(params.groovequantize, 0, 100),
        velocity: clampInt(params.groovevelocity, -100, 100), random: clampInt(params.grooverandom, 0, 100),
        base: baseIdx, baseLabel: GROOVE_BASE_OPTIONS[baseIdx], baseBeats: baseBeats,
        loopBeats: 0, nativeBase: 0, offsets: [], velocities: null
      };
    }
    return {
      on: 1, id: tpl.id, label: tpl.label, category: tpl.category,
      amount: clampInt(params.grooveamount, 0, 200), quantize: clampInt(params.groovequantize, 0, 100),
      velocity: clampInt(params.groovevelocity, -100, 100), random: clampInt(params.grooverandom, 0, 100),
      base: baseIdx, baseLabel: GROOVE_BASE_OPTIONS[baseIdx], baseBeats: baseBeats,
      loopBeats: tpl.loopBeats, nativeBase: tpl.baseBeats,
      offsets: tpl.offsets, velocities: tpl.velocities
    };
  }

  // ---------------------------------------------------------------- pure rules
  function rateBeats(rateIdx, modeIdx) {
    return BASE_RATES[clampInt(rateIdx, 0, BASE_RATE_MAX)] *
      RATE_MULTIPLIERS[clampInt(modeIdx, 0, RATE_MODE_MAX)];
  }
  function rateLabel(rateIdx, modeIdx) {
    var r = clampInt(rateIdx, 0, BASE_RATE_MAX);
    var m = clampInt(modeIdx, 0, RATE_MODE_MAX);
    return BASE_RATE_LABELS[r] + RATE_SUFFIXES[m];
  }
  function stepMs(rateIdx, modeIdx, bpm) {
    return rateBeats(rateIdx, modeIdx) * 60000.0 / bpm;
  }

  function buildLadder(pitches, octaves) {
    var out = [];
    if (!pitches || !pitches.length) return out;
    octaves = clampInt(octaves, 1, 3);
    for (var o = 0; o < octaves; o++) {
      for (var i = 0; i < pitches.length; i++) {
        var p = pitches[i] + 12 * o;
        if (p >= 0 && p <= 127) out.push(p);
      }
    }
    out.sort(function (a, b) { return a - b; });
    var dedup = [];
    for (var j = 0; j < out.length; j++) {
      if (j === 0 || out[j] !== out[j - 1]) dedup.push(out[j]);
    }
    return dedup;
  }

  function activeCountAtBar(params, bar) {
    var s = clampInt(params.startnotes, 1, 12);
    var t = clampInt(params.targetnotes, 1, 12);
    var e = Math.max(1, clampInt(params.evolvebars, 1, 16));
    if (s === t) return s;
    var b = Math.max(0, bar);
    if (s < t) return Math.min(t, s + Math.floor(b / e));
    return Math.max(t, s - Math.floor(b / e));
  }

  function driftAtBar(params, bar) {
    var db = clampInt(params.driftbars, 0, 16);
    if (db <= 0) return 0;
    return Math.floor(Math.max(0, bar) / db) * clampInt(params.driftsteps, 1, 8);
  }

  function modInt(v, m) {
    v = Math.round(Number(v) || 0);
    return ((v % m) + m) % m;
  }

  // Wielodźwiękowy Block: dolna para 0+1 ↔ górny blok (do 3 nut).
  function blockIndices(stepIndex, A) {
    A = Math.max(1, Math.round(Number(A) || 1));
    if (A <= 1) return [0];
    if (A === 2) return [modInt(stepIndex, 2)];
    if (modInt(stepIndex, 2) === 0) return [0, 1];
    var u = Math.max(2, A - 3);
    var out = [];
    for (var j = u; j < A; j++) out.push(j);
    return out;
  }

  function contourIndex(shape, stepIndex, A) {
    A = Math.max(1, Math.round(Number(A) || 1));
    shape = clampInt(shape, 0, SHAPE_MAX);
    if (shape === 11) return blockIndices(stepIndex, A)[0];
    if (A <= 1) return 0;
    var r = modInt(stepIndex, A);
    switch (shape) {
      case 0: return r;                                             // Up
      case 1: return A - 1 - r;                                     // Down
      case 2: {                                                     // UpDown
        var p = 2 * A - 2; var q = modInt(stepIndex, p);
        return q < A ? q : p - q;
      }
      case 3: {                                                     // DownUp
        var p2 = 2 * A - 2; var q2 = modInt(stepIndex, p2);
        return q2 < A ? (A - 1 - q2) : (q2 - A + 1);
      }
      case 4:                                                       // OutIn
        if (r % 2 === 0) return Math.floor(r / 2);
        return A - 1 - Math.floor(r / 2);
      case 5: {                                                     // InOut
        var c = Math.floor((A - 1) / 2);
        if (r === 0) return c;
        if (r % 2 === 1) return c + Math.ceil(r / 2);
        return c - r / 2;
      }
      case 6:                                                       // Trill
        return Math.floor((A - 1) / 2) + modInt(stepIndex, 2);
      case 7: {                                                     // Wave
        if (A <= 2) return modInt(stepIndex, 2);
        var cw = Math.max(1, Math.min(A - 2, Math.floor(A / 2)));
        var qw = modInt(stepIndex, 4);
        if (qw === 0) return cw - 1;
        if (qw === 1) return cw;
        if (qw === 2) return cw + 1;
        return cw;
      }
      case 8: {                                                     // Rock
        if (A <= 2) return modInt(stepIndex, 2);
        var cr = Math.floor((A - 1) / 2);
        var qr = modInt(stepIndex, 4);
        if (qr === 0) return 0;
        if (qr === 1) return cr;
        if (qr === 2) return cr + 1;
        return cr;
      }
      case 9: return 0;                                             // Pedal
      case 10: return modInt(stepIndex, 2) === 0 ? 0 : Math.min(2, A - 1); // Fifth
    }
    return r;
  }

  // Pełna lista indeksów konturu na krok (1 nuta dla większości kształtów, 1–3 dla Block).
  function contourIndices(shape, stepIndex, A) {
    A = Math.max(1, Math.round(Number(A) || 1));
    shape = clampInt(shape, 0, SHAPE_MAX);
    if (shape === 11) return blockIndices(stepIndex, A);
    return [contourIndex(shape, stepIndex, A)];
  }

  // Okres sekwencji indeksów konturu (długość cyklu w krokach).
  function contourPeriod(shape, A) {
    A = Math.max(1, Math.round(Number(A) || 1));
    shape = clampInt(shape, 0, SHAPE_MAX);
    if (A <= 1) return 1;
    if (shape === 2 || shape === 3) return 2 * A - 2;
    if (shape === 6 || shape === 10 || shape === 11) return 2;
    if (shape === 7 || shape === 8) return A <= 2 ? 2 : 4;
    if (shape === 9) return 1;
    return A;
  }

  function gcdInt(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b) { var t = b; b = a % b; a = t; }
    return a || 1;
  }
  function lcmInt(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    if (!a || !b) return 0;
    return (a / gcdInt(a, b)) * b;
  }

  // Okres powtarzania calej sekwencji po dojsciu do Target: { pre, len } lub null.
  function sequenceCycle(params, ladderLen, bpb) {
    var K = Math.max(0, Math.round(Number(ladderLen) || 0));
    var aOn = !!params.aon, bOn = !!params.bon;
    if (!K || (!aOn && !bOn)) return null;
    bpb = Number(bpb);
    if (!(bpb > 0)) bpb = 4;
    var s = clampInt(params.startnotes, 1, 12);
    var t = clampInt(params.targetnotes, 1, 12);
    var e = Math.max(1, clampInt(params.evolvebars, 1, 16));
    var targetEff = Math.min(K, t);
    var pre = 0;
    if (Math.min(K, s) !== targetEff) {
      pre = (s < t) ? Math.max(0, (targetEff - s) * e) : Math.max(0, (s - targetEff) * e);
    }
    // 48 * 1024: dokładne jednostki całkowite dla baz, trybów (2/3, 3/2) i metrum.
    var SCALE = 49152;
    var D = Math.round(bpb * SCALE);
    var L = 1;
    if (aOn) {
      var rA = Math.round(rateBeats(params.arate, params.aratemode) * SCALE);
      var pA = contourPeriod(clampInt(params.ashape, 0, SHAPE_MAX), targetEff);
      L = lcmInt(L, (rA * pA) / gcdInt(rA * pA, D));
    }
    if (bOn) {
      var rB = Math.round(rateBeats(params.brate, params.bratemode) * SCALE);
      var pB = contourPeriod(clampInt(params.bshape, 0, SHAPE_MAX), targetEff);
      var db = clampInt(params.driftbars, 0, 16);
      var ds = clampInt(params.driftsteps, 1, 8);
      var LB;
      if (db === 0 || (ds % pB) === 0) {
        LB = (rB * pB) / gcdInt(rB * pB, D);
      } else {
        var a1 = rB / gcdInt(rB, db * D);
        var c = db * D + ds * rB;
        var a2 = (pB * rB) / gcdInt(pB * rB, c);
        LB = db * lcmInt(a1, a2);
      }
      L = lcmInt(L, LB);
    }
    var gtpl = activeGrooveTemplate(params);
    if (gtpl && clampInt(params.grooveamount, 0, 200) > 0) {
      var grooveUnits = Math.round((Number(gtpl.loopBeats) || 16) * SCALE);
      var barsNeeded = grooveUnits / gcdInt(grooveUnits, D);
      L = lcmInt(L, barsNeeded);
    }
    return { pre: pre, len: L };
  }

  function contourDescription(shape) {
    switch (shape) {
      case 0: return '0 → A−1 (rosnąco)';
      case 1: return 'A−1 → 0 (malejąco)';
      case 2: return '0 → A−1 → 1';
      case 3: return 'A−1 → 0 → A−2';
      case 4: return '0, A−1, 1, A−2…';
      case 5: return 'od środka w górę i w dół';
      case 6: return 'trill: sąsiednia para stopni w środku zakresu';
      case 7: return 'fala: c−1, c, c+1, c wokół środka';
      case 8: return 'rock: kotwica 0 + środkowy trill c, c+1, c';
      case 9: return 'pedał: stale najniższy stopień 0';
      case 10: return 'kwinta: 0 ↔ min(2, A−1)';
      case 11: return 'blok: dolna para 0+1 ↔ górny blok (do 3 nut)';
    }
    return '';
  }

  /*
   * Wynik pojedynczego kroku głosu (to, co robi fireStep w silniku).
   * Zwraca null tylko wtedy, gdy drabina jest pusta. `playable=false`
   * oznacza, że nuta po transpozycji wypada poza MIDI 0–127 i nie zostanie wysłana.
   */
  function evaluateStep(params, pitches, voice, k, bpm, beatsPerBar) {
    var isA = (voice === 'A');
    var rateIdx = clampInt(isA ? params.arate : params.brate, 0, BASE_RATE_MAX);
    var modeIdx = clampInt(isA ? params.aratemode : params.bratemode, 0, RATE_MODE_MAX);
    var shape = clampInt(isA ? params.ashape : params.bshape, 0, SHAPE_MAX);
    var gate = clamp(Number(isA ? params.agate : params.bgate), 5, 200);
    var oct = clampInt(isA ? params.aoct : params.boct, -2, 2);

    var stepBeats = rateBeats(rateIdx, modeIdx);
    var beats = k * stepBeats;
    var bar = Math.floor(beats / beatsPerBar + 1e-9);
    var ladder = buildLadder(pitches, params.octaves);
    if (!ladder.length) return null;

    var nominalA = activeCountAtBar(params, bar);
    var A = Math.min(ladder.length, nominalA);
    if (A < 1) A = 1;

    var staticOffset = isA ? clampInt(params.aoffset, -8, 8) : clampInt(params.boffset, -8, 8);
    var drift = driftAtBar(params, bar);
    var offset = isA ? staticOffset : (staticOffset + drift);
    var patternStep = k + offset;
    var idxs = contourIndices(shape, patternStep, A);
    var baseVelocity = clampInt(params.velocity, 1, 127);
    var accentMax = clampInt(params.accent, 0, 40);
    var notes = [];
    var anyPlayable = false;
    for (var ni = 0; ni < idxs.length; ni++) {
      var idx = idxs[ni];
      var ladderIndex = idx;
      var basePitch = ladder[idx];
      var pitch = basePitch + 12 * oct;
      var playable = pitch >= 0 && pitch <= 127;
      if (playable) anyPlayable = true;
      var accentApplied = idx === 0 ? accentMax : 0;
      var velocity = clampInt(baseVelocity + accentApplied, 1, 127);
      notes.push({
        idx: idx, ladderIndex: ladderIndex, basePitch: basePitch, pitch: pitch,
        playable: playable, pitchName: midiName(pitch),
        accentApplied: accentApplied, velocity: velocity
      });
    }
    var primary = notes[0];

    var stepDurationMs = stepMs(rateIdx, modeIdx, bpm);
    var rawDurationMs = stepDurationMs * gate / 100.0;
    var durationMs = Math.max(8, rawDurationMs);
    var msPerBeat = 60000.0 / bpm;
    var durationBeats = durationMs / msPerBeat;

    return {
      voice: voice, isA: isA, k: k,
      rateIdx: rateIdx, rateMode: modeIdx, rateModeLabel: RATE_MODE_LABELS[modeIdx],
      rateLabel: rateLabel(rateIdx, modeIdx), shape: shape, shapeLabel: SHAPE_LABELS[shape],
      gate: gate, octave: oct, stepBeats: stepBeats, beats: beats, bar: bar,
      bpm: bpm, beatsPerBar: beatsPerBar,
      ladder: ladder.slice(), ladderLen: ladder.length,
      nominalA: nominalA, A: A,
      staticOffset: staticOffset, drift: drift, offset: offset, patternStep: patternStep,
      idx: primary.idx, ladderIndex: primary.ladderIndex, basePitch: primary.basePitch,
      pitch: primary.pitch, playable: anyPlayable, pitchName: primary.pitchName,
      baseVelocity: baseVelocity, accentApplied: primary.accentApplied, velocity: primary.velocity,
      notes: notes,
      stepDurationMs: stepDurationMs, rawDurationMs: rawDurationMs,
      durationMs: durationMs, durationBeats: durationBeats,
      stepOffsetMs: beats * msPerBeat
    };
  }

  // ---------------------------------------------------------------- symulator
  /*
   * Deterministyczny odpowiednik silnika. Czas jest przekazywany jawnie
   * (w milisekundach) do tick / noteOn / noteOff / setParam / panic.
   */
  function Sim(options) {
    options = options || {};
    this.P = cloneDefaults();
    var init = options.params || {};
    for (var i = 0; i < PARAMS.length; i++) {
      var key = PARAMS[i].key;
      if (Object.prototype.hasOwnProperty.call(init, key)) this.P[key] = init[key];
    }
    this.TICK_MS = TICK_MS;
    this.START_DELAY_MS = START_DELAY_MS;
    this.GRACE_MS = GRACE_MS;
    this.LATE_SKIP_MS = LATE_SKIP_MS;
    this.onMidi = options.onMidi || function () {};

    this.held = {};   // aktywny akord arpeggio (przy Hold On może być zapamiętany)
    this.down = {};   // fizycznie wciśnięte klawisze
    this.running = false;
    this.startMs = 0;
    this.nextA = 0;
    this.nextB = 0;
    this.scanA = 0;
    this.scanB = 0;
    this.pending = [];
    this.cursorA = emptyCursor();
    this.cursorB = emptyCursor();
    this.active = [];
    this.emptySince = -1;
    this.bpm = 120;
    this.beatsPerBar = 4;
    this.outCh = 0;
    this.lastIdxA = -1;
    this.lastIdxB = -1;
    this.lastNoteA = -1;
    this.lastNoteB = -1;

    if (options.bpm) this.setSong(options.bpm, options.beatsPerBar || 4);
  }

  Sim.prototype.setSong = function (bpm, beatsPerBar) {
    var t = Number(bpm);
    if (t >= 20 && t <= 999) this.bpm = t;
    var b = Number(beatsPerBar);
    if (b > 0) this.beatsPerBar = b;
  };

  Sim.prototype.heldCount = function () {
    var n = 0;
    for (var k in this.held) if (Object.prototype.hasOwnProperty.call(this.held, k)) n++;
    return n;
  };

  Sim.prototype.downCount = function () {
    var n = 0;
    for (var k in this.down) if (Object.prototype.hasOwnProperty.call(this.down, k)) n++;
    return n;
  };

  Sim.prototype.chordPitches = function () {
    var a = [];
    var seen = {};
    for (var k in this.held) {
      if (!Object.prototype.hasOwnProperty.call(this.held, k)) continue;
      var p = parseInt(k, 10);
      if (!seen[p]) { seen[p] = true; a.push(p); }
    }
    a.sort(function (x, y) { return x - y; });
    return a;
  };

  Sim.prototype.setParam = function (key, v, now) {
    now = (now === undefined) ? 0 : now;
    var P = this.P;
    var n;
    switch (key) {
      case 'octaves': P.octaves = clampInt(v, 1, 3); break;
      case 'startnotes': P.startnotes = clampInt(v, 1, 12); break;
      case 'targetnotes': P.targetnotes = clampInt(v, 1, 12); break;
      case 'evolvebars': P.evolvebars = clampInt(v, 1, 16); break;
      case 'driftbars': P.driftbars = clampInt(v, 0, 16); break;
      case 'driftsteps': P.driftsteps = clampInt(v, 1, 8); break;
      case 'aon':
        n = v ? 1 : 0;
        if (!n && P.aon) { this.releaseVoice('A', now, 'voice-off'); this.clearVoicePending('A'); }
        P.aon = n;
        if (n && this.running) this.resyncVoice('A', now);
        break;
      case 'arate':
        n = clampInt(v, 0, BASE_RATE_MAX);
        if (n !== P.arate) { P.arate = n; this.resyncVoice('A', now); }
        break;
      case 'aratemode':
        n = clampInt(v, 0, RATE_MODE_MAX);
        if (n !== P.aratemode) { P.aratemode = n; this.resyncVoice('A', now); }
        break;
      case 'ashape': P.ashape = clampInt(v, 0, SHAPE_MAX); break;
      case 'aoffset': P.aoffset = clampInt(v, -8, 8); break;
      case 'agate': P.agate = clamp(Number(v), 5, 200); break;
      case 'aoct': P.aoct = clampInt(v, -2, 2); break;
      case 'bon':
        n = v ? 1 : 0;
        if (!n && P.bon) { this.releaseVoice('B', now, 'voice-off'); this.clearVoicePending('B'); }
        P.bon = n;
        if (n && this.running) this.resyncVoice('B', now);
        break;
      case 'brate':
        n = clampInt(v, 0, BASE_RATE_MAX);
        if (n !== P.brate) { P.brate = n; this.resyncVoice('B', now); }
        break;
      case 'bratemode':
        n = clampInt(v, 0, RATE_MODE_MAX);
        if (n !== P.bratemode) { P.bratemode = n; this.resyncVoice('B', now); }
        break;
      case 'bshape': P.bshape = clampInt(v, 0, SHAPE_MAX); break;
      case 'boffset': P.boffset = clampInt(v, -8, 8); break;
      case 'bgate': P.bgate = clamp(Number(v), 5, 200); break;
      case 'boct': P.boct = clampInt(v, -2, 2); break;
      case 'velocity': P.velocity = clampInt(v, 1, 127); break;
      case 'accent': P.accent = clampInt(v, 0, 40); break;
      case 'groove': P.groove = clampInt(v, 0, GROOVE_OPTIONS.length - 1); this._grooveChanged(now); break;
      case 'grooveamount': P.grooveamount = clampInt(v, 0, 200); this._grooveChanged(now); break;
      case 'groovequantize': P.groovequantize = clampInt(v, 0, 100); this._grooveChanged(now); break;
      case 'groovevelocity': P.groovevelocity = clampInt(v, -100, 100); this._grooveChanged(now); break;
      case 'grooverandom': P.grooverandom = clampInt(v, 0, 100); this._grooveChanged(now); break;
      case 'groovebase': P.groovebase = clampInt(v, 0, GROOVE_BASE_MAX); this._grooveChanged(now); break;
      case 'hold':
        n = v ? 1 : 0;
        if (n !== P.hold) {
          P.hold = n;
          if (!n) {
            var next = {};
            for (var dk in this.down) if (Object.prototype.hasOwnProperty.call(this.down, dk)) next[dk] = true;
            this.held = next;
            if (this.heldCount() === 0) {
              if (this.running) { this.stopFromIdle(now); break; }
              this.emptySince = -1;
            } else if (!this.running) {
              this.startProcess(now);
            } else {
              this.emptySince = -1;
            }
          } else if (this.heldCount() > 0) {
            this.emptySince = -1;
          }
        }
        break;
      default: break;
    }
  };

  Sim.prototype._emit = function (bytes, meta, time) {
    meta.bytes = bytes.slice();
    meta.time = time;
    this.onMidi(bytes, meta, time);
  };

  Sim.prototype.noteOn = function (pitch, vel, ch, now) {
    now = (now === undefined) ? 0 : now;
    var hadDown = this.downCount() > 0;
    this.down[pitch] = true;
    if (this.P.hold) {
      if (!hadDown) {
        this.held = {};
        this.held[pitch] = true;
      } else if (this.held[pitch]) {
        delete this.held[pitch];
      } else {
        this.held[pitch] = true;
      }
    } else {
      this.held[pitch] = true;
    }
    if (!this.running) {
      if (this.heldCount() === 0) return;
      this.outCh = ch & 0x0F;
      this.startProcess(now);
      return;
    }
    if (this.heldCount() > 0) this.emptySince = -1;
    else if (this.emptySince < 0) this.emptySince = now;
  };

  Sim.prototype.noteOff = function (pitch, now) {
    now = (now === undefined) ? 0 : now;
    if (this.down[pitch]) delete this.down[pitch];
    if (this.P.hold) return;
    if (this.held[pitch]) {
      delete this.held[pitch];
      if (this.heldCount() === 0) this.emptySince = now;
    }
  };

  Sim.prototype.startProcess = function (now) {
    this.running = true;
    this.startMs = now + START_DELAY_MS;
    this.nextA = 0;
    this.nextB = 0;
    this.scanA = 0;
    this.scanB = 0;
    this.pending = [];
    this.cursorA = emptyCursor();
    this.cursorB = emptyCursor();
    this.emptySince = -1;
    this.lastIdxA = -1;
    this.lastIdxB = -1;
    this.lastNoteA = -1;
    this.lastNoteB = -1;
  };

  Sim.prototype.stopFromIdle = function (now) {
    this.releaseAll(now, 'idle');
    this.running = false;
    this.emptySince = -1;
    this.scanA = 0;
    this.scanB = 0;
    this.pending = [];
    this.cursorA = emptyCursor();
    this.cursorB = emptyCursor();
    this.lastIdxA = -1;
    this.lastIdxB = -1;
    this.lastNoteA = -1;
    this.lastNoteB = -1;
  };

  Sim.prototype._grooveChanged = function (now) {
    if (this.running) {
      this.resyncVoice('A', now);
      this.resyncVoice('B', now);
    }
  };

  Sim.prototype.clearVoicePending = function (voice) {
    if (!this.pending.length) return;
    var keep = [];
    for (var i = 0; i < this.pending.length; i++) {
      if (this.pending[i].voice !== voice) keep.push(this.pending[i]);
    }
    this.pending = keep;
  };

  Sim.prototype._refreshNext = function (voice) {
    var isA = (voice === 'A');
    for (var i = 0; i < this.pending.length; i++) {
      if (this.pending[i].voice === voice) {
        if (isA) this.nextA = this.pending[i].k; else this.nextB = this.pending[i].k;
        return;
      }
    }
    if (isA) this.nextA = this.scanA; else this.nextB = this.scanB;
  };

  // Pierwszy krok, ktorego efektywny onset wypada na/biezacym beacie lub po nim.
  Sim.prototype.resyncVoice = function (voice, now) {
    var isA = (voice === 'A');
    this.clearVoicePending(voice);
    var P = this.P;
    var stepBeats = rateBeats(isA ? P.arate : P.brate, isA ? P.aratemode : P.bratemode);
    if (!this.running || !(stepBeats > 0)) {
      if (isA) { this.scanA = 0; this.nextA = 0; this.cursorA = emptyCursor(); }
      else { this.scanB = 0; this.nextB = 0; this.cursorB = emptyCursor(); }
      return;
    }
    var beat = (now - this.startMs) * this.bpm / 60000.0;
    var k = beat > 0 ? Math.max(0, Math.floor((beat - 2.0) / stepBeats)) : 0;
    var cur = emptyCursor();
    var chord = this.chordPitches();
    var guard = 0;
    while (guard++ < 16384) {
      var probeCur = copyCursor(cur);
      var item = effectiveStep(P, chord, voice, k, this.bpm, this.beatsPerBar, probeCur);
      if (!item) {
        k = beat > 0 ? Math.ceil(beat / stepBeats - 1e-9) : 0;
        cur = emptyCursor();
        break;
      }
      if (item.effBeat >= beat - 1e-7) break;
      cur = item.cursorAfter;
      k++;
    }
    if (isA) { this.scanA = k; this.nextA = k; this.cursorA = cur; }
    else { this.scanB = k; this.nextB = k; this.cursorB = cur; }
  };

  Sim.prototype.panic = function (now) {
    now = (now === undefined) ? 0 : now;
    this.releaseAll(now, 'panic');
    this.running = false;
    this.held = {};
    this.down = {};
    this.emptySince = -1;
    this.nextA = 0;
    this.nextB = 0;
    this.scanA = 0;
    this.scanB = 0;
    this.pending = [];
    this.cursorA = emptyCursor();
    this.cursorB = emptyCursor();
    this.lastIdxA = -1;
    this.lastIdxB = -1;
    this.lastNoteA = -1;
    this.lastNoteB = -1;
  };

  Sim.prototype.tick = function (now) {
    if (this.running) {
      if (this.heldCount() > 0) this.emptySince = -1;
      else if (this.emptySince >= 0 && (now - this.emptySince) > GRACE_MS) {
        this.stopFromIdle(now);
        return;
      }

      if (now >= this.startMs) {
        var P = this.P;
        var beatA = rateBeats(P.arate, P.aratemode);
        var beatB = rateBeats(P.brate, P.bratemode);
        var beatNow = (now - this.startMs) * this.bpm / 60000.0;
        var look = grooveLookaheadBeats(P);
        var lateTolBeat = LATE_SKIP_MS * this.bpm / 60000.0;
        var tolBeat = 0.5 * this.bpm / 60000.0 + 1e-9;
        var guard = 0;
        while (this.running && guard++ < 512) {
          var nomA = P.aon ? this.scanA * beatA : Infinity;
          var nomB = P.bon ? this.scanB * beatB : Infinity;
          if (Math.min(nomA, nomB) > beatNow + look + tolBeat + 1e-9) break;
          if (nomA <= nomB) this._queueStep('A', beatNow, lateTolBeat);
          else this._queueStep('B', beatNow, lateTolBeat);
        }
        this._refreshNext('A');
        this._refreshNext('B');
        var fireGuard = 0;
        while (this.running && this.pending.length && fireGuard++ < 512) {
          var pick = -1, best = Infinity;
          for (var pi = 0; pi < this.pending.length; pi++) {
            if (this.pending[pi].effBeat < best - 1e-12) { best = this.pending[pi].effBeat; pick = pi; }
          }
          if (pick < 0 || best > beatNow + tolBeat) break;
          var item = this.pending.splice(pick, 1)[0];
          this._fireEffectiveItem(item, now);
          this._refreshNext(item.voice);
        }
      }
    }

    if (this.active.length) {
      var keep = [];
      for (var i = 0; i < this.active.length; i++) {
        var a = this.active[i];
        if (a.offAt <= now) {
          this._emit([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0], {
            kind: 'off', reason: 'gate', voice: a.voice, pitch: a.pitch, channel: a.ch,
            k: a.k, bar: a.bar, beat: a.beat, ladderIndex: a.ladderIndex,
            scheduledOffAt: a.offAt, durationMs: a.durationMs
          }, now);
        } else {
          keep.push(a);
        }
      }
      this.active = keep;
    }
  };

  Sim.prototype._queueStep = function (voice, beatNow, lateTolBeat) {
    var P = this.P;
    var isA = (voice === 'A');
    var k = isA ? this.scanA : this.scanB;
    var cur = isA ? this.cursorA : this.cursorB;
    var item = effectiveStep(P, this.chordPitches(), voice, k, this.bpm, this.beatsPerBar, cur);
    if (isA) this.scanA++; else this.scanB++;
    if (!item) return;
    if (item.effBeat < beatNow - lateTolBeat) return; // zalegly krok pominiety
    if (item.playable) this.pending.push(item);
  };

  Sim.prototype._fireEffectiveItem = function (item, now) {
    var info = item.info;
    if (!info || !item.playable) return;
    var primary = null;
    for (var i = 0; i < info.notes.length; i++) {
      if (info.notes[i].playable) { primary = info.notes[i]; break; }
    }
    if (!primary) return;
    if (info.isA) { this.lastIdxA = primary.idx; this.lastNoteA = primary.pitch; }
    else { this.lastIdxB = primary.idx; this.lastNoteB = primary.pitch; }
    var durMs = info.durationBeats * 60000.0 / this.bpm;
    if (durMs < 8) durMs = 8;
    for (var ni = 0; ni < info.notes.length; ni++) {
      var note = info.notes[ni];
      if (!note.playable) continue;
      var vel = item.velocities[ni];
      var meta = {};
      for (var key in info) if (Object.prototype.hasOwnProperty.call(info, key)) meta[key] = info[key];
      meta.idx = note.idx;
      meta.ladderIndex = note.ladderIndex;
      meta.basePitch = note.basePitch;
      meta.pitch = note.pitch;
      meta.pitchName = note.pitchName;
      meta.playable = note.playable;
      meta.accentApplied = note.accentApplied;
      meta.velocity = vel;
      meta.notes = info.notes;
      meta.kind = 'on';
      meta.beats = item.effBeat;
      meta.nominalBeats = item.nominalBeat;
      meta.grooveShift = item.effBeat - item.nominalBeat;
      meta.scheduledAt = now;
      this.hammer(item.voice, note.pitch, vel, now, now + durMs, meta);
    }
  };

  // Zgodnosciowy wrapper: nominalny krok bez kolejki.
  Sim.prototype.fireStep = function (voice, k, now) {
    var item = effectiveStep(this.P, this.chordPitches(), voice, k, this.bpm, this.beatsPerBar, emptyCursor());
    if (item && item.playable) this._fireEffectiveItem(item, now);
  };

  Sim.prototype.hammer = function (voice, pitch, vel, onMs, offMs, meta) {
    var ch = this.outCh & 0x0F;
    for (var i = this.active.length - 1; i >= 0; i--) {
      var a = this.active[i];
      if (a.pitch === pitch && a.ch === this.outCh) {
        this._emit([0x80 | (a.ch & 0x0F), pitch & 0x7F, 0], {
          kind: 'off', reason: 'retrigger', voice: a.voice, pitch: a.pitch, channel: a.ch,
          k: a.k, bar: a.bar, beat: a.beat, ladderIndex: a.ladderIndex,
          scheduledOffAt: a.offAt, durationMs: a.durationMs, cause: voice
        }, onMs);
        this.active.splice(i, 1);
      }
    }
    this._emit([0x90 | ch, pitch & 0x7F, vel & 0x7F], meta, onMs);
    this.active.push({
      voice: voice, pitch: pitch, ch: this.outCh, offAt: offMs,
      k: meta.k, bar: meta.bar, beat: meta.beats, ladderIndex: meta.ladderIndex,
      durationMs: meta.durationMs
    });
  };

  Sim.prototype.releaseVoice = function (voice, now, reason) {
    var keep = [];
    for (var i = 0; i < this.active.length; i++) {
      var a = this.active[i];
      if (a.voice === voice) {
        this._emit([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0], {
          kind: 'off', reason: reason || 'voice-off', voice: a.voice, pitch: a.pitch, channel: a.ch,
          k: a.k, bar: a.bar, beat: a.beat, ladderIndex: a.ladderIndex,
          scheduledOffAt: a.offAt, durationMs: a.durationMs
        }, now);
      } else {
        keep.push(a);
      }
    }
    this.active = keep;
  };

  Sim.prototype.releaseAll = function (now, reason) {
    for (var i = 0; i < this.active.length; i++) {
      var a = this.active[i];
      this._emit([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0], {
        kind: 'off', reason: reason || 'release', voice: a.voice, pitch: a.pitch, channel: a.ch,
        k: a.k, bar: a.bar, beat: a.beat, ladderIndex: a.ladderIndex,
        scheduledOffAt: a.offAt, durationMs: a.durationMs
      }, now);
    }
    this.active = [];
  };

  // Odpowiednik sendDisplay() — stan do wizualizacji (bez piezo/poleceń UI).
  Sim.prototype.state = function (now) {
    var P = this.P;
    var beat = this.running ? Math.max(0, (now - this.startMs) * this.bpm / 60000.0) : 0;
    var bar = this.running ? Math.floor(beat / this.beatsPerBar + 1e-9) : 0;
    var ladder = buildLadder(this.chordPitches(), P.octaves);
    var k = ladder.length;
    var nomA = activeCountAtBar(P, bar);
    var effA = k ? Math.min(k, nomA) : nomA;
    var drift = driftAtBar(P, bar);
    return {
      running: this.running ? 1 : 0, bar: bar, beat: beat,
      effA: effA, k: k, nomA: nomA,
      start: P.startnotes, target: P.targetnotes,
      drift: drift, driftSteps: P.driftsteps, driftBars: P.driftbars,
      evolveBars: P.evolvebars, octaves: P.octaves,
      agate: P.agate, bgate: P.bgate, aoct: P.aoct, boct: P.boct,
      velocity: P.velocity, accent: P.accent,
      aOn: P.aon, bOn: P.bon,
      aRate: rateLabel(P.arate, P.aratemode), bRate: rateLabel(P.brate, P.bratemode),
      aRateMode: RATE_MODE_LABELS[clampInt(P.aratemode, 0, RATE_MODE_MAX)],
      bRateMode: RATE_MODE_LABELS[clampInt(P.bratemode, 0, RATE_MODE_MAX)],
      aShape: SHAPE_LABELS[clampInt(P.ashape, 0, SHAPE_MAX)], bShape: SHAPE_LABELS[clampInt(P.bshape, 0, SHAPE_MAX)],
      aOffset: P.aoffset, bOffset: P.boffset + drift, bOffsetStatic: P.boffset,
      aLast: this.lastIdxA, bLast: this.lastIdxB,
      aNote: this.lastNoteA, bNote: this.lastNoteB,
      bpm: Math.round(this.bpm * 10) / 10,
      beatsPerBar: this.beatsPerBar,
      ladder: ladder,
      groove: grooveDisplayState(P)
    };
  };

  return {
    BASE_RATES: BASE_RATES, BASE_RATE_LABELS: BASE_RATE_LABELS,
    RATE_MULTIPLIERS: RATE_MULTIPLIERS, RATE_MODE_LABELS: RATE_MODE_LABELS,
    RATE_SUFFIXES: RATE_SUFFIXES, SHAPE_LABELS: SHAPE_LABELS, SHAPE_MAX: SHAPE_MAX,
    GROOVE_DATA: GROOVE_DATA, GROOVE_TEMPLATES: GROOVE_TEMPLATES, GROOVE_OPTIONS: GROOVE_OPTIONS,
    GROOVE_BASE_OPTIONS: GROOVE_BASE_OPTIONS, GROOVE_BASE_BEATS: GROOVE_BASE_BEATS,
    TICK_MS: TICK_MS, START_DELAY_MS: START_DELAY_MS, GRACE_MS: GRACE_MS, LATE_SKIP_MS: LATE_SKIP_MS,
    DEFAULTS: DEFAULTS, PARAMS: PARAMS, GROUP_LABELS: GROUP_LABELS,
    clamp: clamp, clampInt: clampInt, cloneDefaults: cloneDefaults,
    midiName: midiName, signed: signed, formatParam: formatParam,
    rateBeats: rateBeats, rateLabel: rateLabel, stepMs: stepMs, buildLadder: buildLadder,
    activeCountAtBar: activeCountAtBar, driftAtBar: driftAtBar,
    contourIndex: contourIndex, contourIndices: contourIndices, contourPeriod: contourPeriod, contourDescription: contourDescription,
    sequenceCycle: sequenceCycle,
    evaluateStep: evaluateStep,
    activeGrooveTemplate: activeGrooveTemplate, grooveBaseBeats: grooveBaseBeats,
    grooveOffsetAt: grooveOffsetAt, grooveVelocityFactorAt: grooveVelocityFactorAt,
    hash01: hash01, grooveLookaheadBeats: grooveLookaheadBeats,
    emptyCursor: emptyCursor, effectiveStep: effectiveStep, grooveDisplayState: grooveDisplayState,
    Sim: Sim
  };
}));
