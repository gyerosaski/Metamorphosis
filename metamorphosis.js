// Metamorphosis — silnik M4L (Max js, ES5)
// Wejscie: surowe bajty MIDI z [midiin] + komunikaty parametrow z [prepend ...].
// Wyjscie: outlet 0 = surowe bajty MIDI do [midiout]; outlet 1 = komunikat "state <json>" do jsui.
// MIDI Thru: komunikaty niekonsumowane przez urzadzenie (pozostale CC, Program Change,
// SysEx, System Common/Realtime) przechodza na [midiout] bez zmian - m.in. dla Ctrl-e.
autowatch = 1;
inlets = 1;
outlets = 2;

var BASE_RATES = [0.125, 0.25, 0.5, 1.0, 2.0];     // 1/32, 1/16, 1/8, 1/4, 1/2 (w beatach)
var BASE_RATE_LABELS = ["1/32", "1/16", "1/8", "1/4", "1/2"];
var RATE_MULTIPLIERS = [1.0, 2.0 / 3.0, 1.5];       // Straight, Triplet, Dotted
var RATE_MODE_LABELS = ["Straight", "Triplet", "Dotted"];
var RATE_SUFFIXES = ["", "T", "."];
var BASE_RATE_MAX = BASE_RATES.length - 1;
var RATE_MODE_MAX = RATE_MODE_LABELS.length - 1;
var SHAPE_LABELS = ["Up", "Down", "UpDown", "DownUp", "OutIn", "InOut", "Trill", "Wave", "Rock", "Pedal", "Fifth", "Block"];
var SHAPE_MAX = SHAPE_LABELS.length - 1;

var P = {
  octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2,
  driftbars: 4, driftsteps: 1,
  aon: 1, arate: 2, aratemode: 0, ashape: 0, aoffset: 0, agate: 70, aoct: 0,
  bon: 1, brate: 1, bratemode: 0, bshape: 2, boffset: 0, bgate: 55, boct: 0,
  velocity: 96, accent: 12, hold: 0
};

var TICK_MS = 4;
var DISPLAY_MS = 40;       // stalowy rytm odswiezania Pattern (niezalezny od krokow/tempa)
var START_DELAY_MS = 25;   // czas na zlozenie akordu (wszystkie note-on z jednego ticku)
var GRACE_MS = 220;        // tolerancja na krotka przerwe miedzy akordami
var LATE_SKIP_MS = 20;     // pomijanie zaleglych krokow (bez bursts)

// held = aktywny akord wejściowy arpeggio (przy Hold On może być zapamiętany po puszczeniu klawiszy).
// down = fizycznie wciśnięte klawisze (Hold: zastępowanie / dodawanie / usuwanie nut; MPE: źródło ekspresji).
// latchExpr = ekspresja zamrożona przy puszczeniu klawisza pod Hold On (szczyt Pressure/CC74, ostatni Bend).
var held = {};
var down = {};
var latchExpr = {};
var running = false;
// Zegar muzyczny: beat(now) = clockBeat + (now - clockMs) * bpm / 60000.
// Zmiana tempa tylko przesuwa punkty zaczepienia (clockMs, clockBeat), wiec beat jest ciagly.
var clockMs = 0, clockBeat = 0;
var lastBeatSent = 0;
var nextA = 0, nextB = 0;
var active = [];
var emptySince = -1;
var tickTask = null;
var tempoApi = null;
var bpm = 120, beatsPerBar = 4;
var outCh = 0;
var lastIdxA = -1, lastIdxB = -1;
var lastNoteA = -1, lastNoteB = -1;
var lastDisplayMs = 0;
var lastDisplayKey = "";

// Panel Pattern: historia faktycznie zagranych krokow + deterministyczny podglad.
// Format zdarzenia: [k, beat, pitch, durBeats, velocity, accentFlag, effA, ladderLen]
var PATTERN_BARS = 1;
var PATTERN_HALF_BARS = PATTERN_BARS / 2;
var TRACE_EVENT_LIMIT = 384;
var traceA = [], traceB = [];
var previewA = [], previewB = [];
var previewDirty = true, previewRunning = -1, previewBar = -1;

var midiStatus = 0;
var midiData = [];
var sysexActive = false;
var sysexBuf = [];

// MPE / ekspresja per nuta.
// inExpr[ch]  = biezaca ekspresja z kanalu wejsciowego (bend 14-bit, pressure, slide CC74).
// outExpr[ch] = ostatnio wyslane wartosci na kanale wyjsciowym (do diffowania i resetow).
// seenNoteCh  = kanaly, na ktorych kiedykolwiek przyszedl Note On (zycie instancji JS).
//               >= 2 kanaly wlaczaja tryb MPE; obecnosc kanalu 0 (MIDI 1) wybiera strefe gorna.
var NEUTRAL_BEND = 8192, NEUTRAL_PRESSURE = 0, NEUTRAL_SLIDE = 0;
var inExpr = {};
var outExpr = {};
var seenNoteCh = {};
var seenNoteChCount = 0;
var mpeNext = 0;

function neutralExpr() { return { bend: NEUTRAL_BEND, pressure: NEUTRAL_PRESSURE, slide: NEUTRAL_SLIDE }; }

function nowMs() { return (new Date()).getTime(); }
function beatAt(now) {
  return clockBeat + (now - clockMs) * bpm / 60000.0;
}
// Czas, w ktorym beat = 0 przy biezacym tempie.
function beatZeroMs() {
  return clockMs - clockBeat * 60000.0 / bpm;
}
function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
function clampInt(v, lo, hi) { v = Math.round(Number(v)); if (isNaN(v)) v = lo; return clamp(v, lo, hi); }
function num1(v) {
  if (typeof v === "string") return Number(v);
  if (v && v.length !== undefined) return Number(v[0]);
  return Number(v);
}

// ------------------------------------------------------------------ Live state
function readSong() {
  try {
    var api = new LiveAPI("live_set");
    var t = num1(api.get("tempo"));
    if (t >= 20 && t <= 999) {
      if (running) applyTempo(t, nowMs());
      else bpm = t;
    }
    var num = num1(api.get("signature_numerator"));
    var den = num1(api.get("signature_denominator"));
    if (num > 0 && den > 0) beatsPerBar = num * 4.0 / den;
  } catch (e) { /* fallback 120 / 4 */ }
}

// Tempo na zywo: obserwator wlasciwosci "tempo" obiektu live_set.
// Callback dostaje [nazwa_wlasciwosci, wartosc]; przy podlaczeniu przychodzi tez ["id", N].
function initTempoObserver() {
  if (tempoApi) return;
  try {
    tempoApi = new LiveAPI(onTempoProp, "live_set");
    tempoApi.property = "tempo";
  } catch (e) { tempoApi = null; }
}

function onTempoProp(args) {
  if (!args) return;
  var raw;
  if (args.length >= 2) {
    if (String(args[0]) !== "tempo") return;
    raw = args[1];
  } else {
    raw = args[0];
  }
  applyTempo(num1(raw), nowMs());
}

// Zmiana tempa: zachowaj ciaglosc fazy (beat w chwili zmiany pozostaje ten sam).
// W oknie startowym (przed clockMs) zmieniamy tylko bpm, zeby stale 25 ms startu zostalo.
// Callback nie wysyla stanu w trakcie gry: Pattern odswieza sie w stalym rytmie z tick().
function applyTempo(t, now) {
  if (!(t >= 20 && t <= 999)) return;
  if (Math.abs(t - bpm) < 1e-6) return;
  var oldBpm = bpm;
  if (running && now >= clockMs) {
    var beat = beatAt(now);
    clockMs = now;
    clockBeat = beat;
    // Pozostaly czas brzmienia nut skaluje sie z dlugoscia kroku (Gate %).
    var ratio = oldBpm / t;
    for (var i = 0; i < active.length; i++) {
      var a = active[i];
      if (a.offAt > now) a.offAt = now + (a.offAt - now) * ratio;
    }
  }
  bpm = t;
  if (!running) sendDisplay(true);
}

// ------------------------------------------------------------------ param setters
function octaves(v) { P.octaves = clampInt(v, 1, 3); changed(); }
function startnotes(v) { P.startnotes = clampInt(v, 1, 12); changed(); }
function targetnotes(v) { P.targetnotes = clampInt(v, 1, 12); changed(); }
function evolvebars(v) { P.evolvebars = clampInt(v, 1, 16); changed(); }
function driftbars(v) { P.driftbars = clampInt(v, 0, 16); changed(); }
function driftsteps(v) { P.driftsteps = clampInt(v, 1, 8); changed(); }
function aon(v) { var n = v ? 1 : 0; if (!n && P.aon) releaseVoice("A"); P.aon = n; changed(); }
function arate(v) {
  var n = clampInt(v, 0, BASE_RATE_MAX);
  if (n !== P.arate) { P.arate = n; resyncVoice("A"); }
  changed();
}
function aratemode(v) {
  var n = clampInt(v, 0, RATE_MODE_MAX);
  if (n !== P.aratemode) { P.aratemode = n; resyncVoice("A"); }
  changed();
}
function ashape(v) { P.ashape = clampInt(v, 0, SHAPE_MAX); changed(); }
function aoffset(v) { P.aoffset = clampInt(v, -8, 8); changed(); }
function agate(v) { P.agate = clamp(Number(v), 5, 200); changed(); }
function aoct(v) { P.aoct = clampInt(v, -2, 2); changed(); }
function bon(v) { var n = v ? 1 : 0; if (!n && P.bon) releaseVoice("B"); P.bon = n; changed(); }
function brate(v) {
  var n = clampInt(v, 0, BASE_RATE_MAX);
  if (n !== P.brate) { P.brate = n; resyncVoice("B"); }
  changed();
}
function bratemode(v) {
  var n = clampInt(v, 0, RATE_MODE_MAX);
  if (n !== P.bratemode) { P.bratemode = n; resyncVoice("B"); }
  changed();
}
function bshape(v) { P.bshape = clampInt(v, 0, SHAPE_MAX); changed(); }
function boffset(v) { P.boffset = clampInt(v, -8, 8); changed(); }
function bgate(v) { P.bgate = clamp(Number(v), 5, 200); changed(); }
function boct(v) { P.boct = clampInt(v, -2, 2); changed(); }
function velocity(v) { P.velocity = clampInt(v, 1, 127); changed(); }
function accent(v) { P.accent = clampInt(v, 0, 40); changed(); }
function hold(v) {
  var n = v ? 1 : 0;
  if (n === P.hold) return;
  P.hold = n;
  if (!n) {
    // Hold Off: akord = tylko fizycznie trzymane klawisze.
    var next = {};
    var entries = downEntries();
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.ch >= 0) next[e.key] = { pitch: e.pitch, ch: e.ch };
    }
    held = next;
    latchExpr = {};
    if (heldCount() === 0) {
      if (running) { stopFromIdle(); return; }
      emptySince = -1;
    } else if (!running) {
      startProcess(nowMs());
      return;
    } else {
      emptySince = -1;
    }
  } else if (heldCount() > 0) {
    emptySince = -1;
  }
  changed();
}

function changed() {
  previewDirty = true;
  sendDisplay(true);
}

// Po zmianie Rate/Mode przelicza najblizszy krok glosu na nowej siatce
// (liczonej od startu procesu), tak aby nie zostal on odlozony o stary_k * nowy_krok.
function resyncVoice(voice) {
  if (!running) return;
  var isA = (voice === "A");
  var stepBeats = rateBeats(isA ? P.arate : P.brate,
                            isA ? P.aratemode : P.bratemode);
  if (!(stepBeats > 0)) return;
  var beat = beatAt(nowMs());
  var k = beat > 0 ? Math.ceil(beat / stepBeats - 1e-9) : 0;
  if (k < 0) k = 0;
  if (isA) nextA = k; else nextB = k;
  previewDirty = true;
}

// ------------------------------------------------------------------ MIDI input parsing
function msg_int(v) { processByte(v); }
function list() {
  var a = arrayfromargs(arguments);
  for (var i = 0; i < a.length; i++) processByte(a[i]);
}

function processByte(v) {
  v = v & 0xFF;

  // Realtime (0xF8-0xFF): pojedynczy bajt, moze przychodzic miedzy dowolnymi
  // komunikatami (takze w srodku SysEx) - przekazujemy bez zmian.
  if (v >= 0xF8) { sendThru([v]); return; }

  // SysEx (0xF0...0xF7): surowe bajty przekazywane bez zmian; realtime powyzej
  // nie przerywa ramki.
  if (sysexActive) {
    if (v === 0xF7) {
      sysexBuf.push(v);
      sysexActive = false;
      var sx = sysexBuf;
      sysexBuf = [];
      sendThru(sx);
      return;
    }
    if (v & 0x80) {
      // Uszkodzona ramka: nowy status przerywa SysEx (porzucamy niepelne dane).
      sysexActive = false;
      sysexBuf = [];
    } else {
      sysexBuf.push(v);
      return;
    }
  }

  if (v & 0x80) {
    if (v === 0xF0) {                           // SysEx start
      sysexActive = true;
      sysexBuf = [v];
      midiStatus = 0; midiData = [];
      return;
    }
    if (v >= 0xF1 && v <= 0xF7) {               // System Common / samotne EOX
      midiStatus = 0; midiData = [];
      if (v === 0xF6) { sendThru([v]); return; } // Tune Request: bez danych
      if (v === 0xF1 || v === 0xF2 || v === 0xF3) { midiStatus = v; return; }
      return;                                    // 0xF4, 0xF5, samotne 0xF7: ignoruj
    }
    midiStatus = v; midiData = [];
    return;
  }
  if (!midiStatus) return;
  var type = midiStatus & 0xF0;
  if (type === 0xF0) {
    // System Common: F1 (1 bajt), F2 (2 bajty), F3 (1 bajt) -> thru bez zmian.
    var needSys = (midiStatus === 0xF2) ? 2 : 1;
    midiData.push(v & 0x7F);
    if (midiData.length < needSys) return;
    var sysMsg = [midiStatus];
    for (var s = 0; s < midiData.length; s++) sysMsg.push(midiData[s]);
    midiStatus = 0; midiData = [];               // System Common kasuje running status
    sendThru(sysMsg);
    return;
  }
  var need = (type === 0xC0 || type === 0xD0) ? 1 : 2;
  midiData.push(v & 0x7F);
  if (midiData.length < need) return;
  var d0 = midiData[0], d1 = midiData[1];
  midiData = [];
  var ch = midiStatus & 0x0F;
  if (type === 0x90) {
    if (d1 > 0) { resetInputExpr(ch); noteOn(d0, d1, ch); }
    else noteOff(d0, ch);
  } else if (type === 0x80) {
    noteOff(d0, ch);
  } else if (type === 0xA0) {                    // Poly Aftertouch -> pressure klawisza
    if (down[makeHeldKey(d0, ch)] !== undefined) setChannelExpr(ch, "pressure", d1);
  } else if (type === 0xB0) {
    if (d0 === 120 || d0 === 123) panic();      // All Sound Off / All Notes Off
    else if (d0 === 74) setChannelExpr(ch, "slide", d1); // MPE Slide / Timbre
    else sendThru([midiStatus, d0, d1]);        // pozostale CC: MIDI Thru
  } else if (type === 0xC0) {                   // Program Change: MIDI Thru
    sendThru([midiStatus, d0]);
  } else if (type === 0xD0) {                    // Channel Pressure
    setChannelExpr(ch, "pressure", d0);
  } else if (type === 0xE0) {                    // Pitch Bend (LSB, MSB)
    setChannelExpr(ch, "bend", d0 | (d1 << 7));
  }
  // running status remains for subsequent data bytes (channel messages)
}

function resetInputExpr(ch) {
  inExpr[ch & 0x0F] = neutralExpr();
}

function setChannelExpr(ch, kind, val) {
  ch = ch & 0x0F;
  val = Math.round(Number(val));
  if (isNaN(val)) return;
  var e = inExpr[ch];
  if (!e) { e = neutralExpr(); inExpr[ch] = e; }
  val = kind === "bend" ? clamp(val, 0, 16383) : clamp(val, 0, 127);
  if (e[kind] === val) return;
  e[kind] = val;
  trackDownExpr(ch, kind, val);
  forwardChannelExpr(ch, kind);
}

// Śledź ekspresję per fizycznie trzymany klawisz. Dla Hold zapamiętujemy
// szczyt Pressure/CC74 (odporność na schodzący do zera ogon zwolnienia klawisza)
// oraz ostatni Pitch Bend.
function trackDownExpr(ch, kind, val) {
  for (var k in down) {
    if (!down.hasOwnProperty(k)) continue;
    var d = down[k];
    if (!d || typeof d !== "object" || d.ch !== ch) continue;
    if (kind === "bend") {
      d.bend = val;
    } else if (kind === "pressure") {
      d.pressure = val;
      if (val > d.peakPressure) d.peakPressure = val;
    } else if (kind === "slide") {
      d.slide = val;
      if (val > d.peakSlide) d.peakSlide = val;
    }
  }
}

// ------------------------------------------------------------------ held keys / MPE state
function makeHeldKey(pitch, ch) {
  ch = (ch === undefined || ch === null) ? 0 : (ch & 0x0F);
  return pitch + ":" + ch;
}

function recordNoteChannel(ch) {
  ch = ch & 0x0F;
  if (seenNoteCh[ch]) return;
  seenNoteCh[ch] = true;
  seenNoteChCount++;
}

function mpeActive() { return seenNoteChCount >= 2; }

function heldCount() {
  var n = 0;
  for (var k in held) { if (held.hasOwnProperty(k)) n++; }
  return n;
}

function entriesOf(map) {
  var out = [];
  for (var k in map) {
    if (!map.hasOwnProperty(k)) continue;
    var v = map[k];
    var p = parseInt(k, 10);
    if (isNaN(p)) continue;
    if (v && typeof v === "object") {
      out.push({
        key: k,
        pitch: (v.pitch !== undefined && !isNaN(Number(v.pitch))) ? Number(v.pitch) : p,
        ch: (v.ch !== undefined && v.ch !== null) ? (v.ch & 0x0F) : -1
      });
    } else {
      // wpisy legacy: held[pitch] = true (podglad, testy)
      out.push({ key: k, pitch: p, ch: -1 });
    }
  }
  out.sort(function (a, b) {
    if (a.pitch !== b.pitch) return a.pitch - b.pitch;
    if (a.ch !== b.ch) return a.ch - b.ch;
    return a.key < b.key ? -1 : (a.key > b.key ? 1 : 0);
  });
  return out;
}

function heldEntries() { return entriesOf(held); }
function downEntries() { return entriesOf(down); }

function downCount() {
  var n = 0;
  for (var k in down) { if (down.hasOwnProperty(k)) n++; }
  return n;
}

function heldHasPitch(pitch) {
  for (var k in held) {
    if (held.hasOwnProperty(k) && parseInt(k, 10) === pitch) return true;
  }
  return false;
}

function removeHeldPitch(pitch) {
  var removed = false;
  for (var k in held) {
    if (held.hasOwnProperty(k) && parseInt(k, 10) === pitch) { delete held[k]; removed = true; }
  }
  return removed;
}

function chordPitches() {
  var entries = heldEntries();
  var a = [];
  for (var i = 0; i < entries.length; i++) {
    if (i === 0 || entries[i].pitch !== entries[i - 1].pitch) a.push(entries[i].pitch);
  }
  return a;
}

function noteOn(pitch, vel, ch) {
  ch = ch & 0x0F;
  recordNoteChannel(ch);
  var key = makeHeldKey(pitch, ch);
  var hadDown = downCount() > 0;
  var now = nowMs();
  var curExpr = inExpr[ch] || neutralExpr();
  down[key] = {
    pitch: pitch, ch: ch,
    bend: curExpr.bend, pressure: curExpr.pressure, slide: curExpr.slide,
    peakPressure: curExpr.pressure, peakSlide: curExpr.slide
  };
  if (latchExpr[key] !== undefined) delete latchExpr[key];
  if (P.hold) {
    // Stock Arpeggiator Hold:
    // - brak fizycznie trzymanych klawiszy -> nowy klawisz zastępuje zapamiętany akord,
    // - jakiś klawisz jest trzymany -> nowa nuta dodaje się, a powtórzona usuwa.
    if (!hadDown) {
      held = {};
      latchExpr = {};
      held[key] = { pitch: pitch, ch: ch };
    } else if (heldHasPitch(pitch)) {
      removeHeldPitch(pitch);
    } else {
      held[key] = { pitch: pitch, ch: ch };
    }
  } else {
    held[key] = { pitch: pitch, ch: ch };
  }
  if (!running) {
    if (heldCount() === 0) return;
    outCh = ch;
    startProcess(now);
    sendDisplay(true);
    return;
  }
  if (heldCount() > 0) emptySince = -1;
  else if (emptySince < 0) emptySince = now;
  previewDirty = true;
  sendDisplay(true);
}

function noteOff(pitch, ch) {
  ch = ch & 0x0F;
  var key = makeHeldKey(pitch, ch);
  var dx = down[key];
  if (dx !== undefined) delete down[key];
  if (P.hold) {
    // Zapamiętany akord zostaje po puszczeniu klawiszy. Jeśli źródło nadal jest
    // w akordzie, zamroź ekspresję (szczyt Pressure/CC74 + ostatni Bend) i przywróć
    // ją brzmiącym nutom, żeby ogon zwolnienia (Pressure 0) ich nie wyciszył.
    if (dx && typeof dx === "object" && held[key] !== undefined) {
      var snap = {
        bend: dx.bend,
        pressure: dx.peakPressure,
        slide: dx.peakSlide
      };
      latchExpr[key] = snap;
      applySnapshotToActive(key, snap);
    } else if (latchExpr[key] !== undefined) {
      delete latchExpr[key];
    }
    return;
  }
  if (latchExpr[key] !== undefined) delete latchExpr[key];
  var removed = false;
  if (held[key] !== undefined) { delete held[key]; removed = true; }
  // wpisy legacy bez kanalu (held[pitch] = true)
  if (held[pitch] !== undefined) { delete held[pitch]; removed = true; }
  if (removed) {
    if (heldCount() === 0) { emptySince = nowMs(); }
    previewDirty = true;
    sendDisplay(true);
  }
}

// ------------------------------------------------------------------ process control
function startProcess(now) {
  readSong();
  running = true;
  clockMs = now + START_DELAY_MS;
  clockBeat = 0;
  lastBeatSent = 0;
  nextA = 0;
  nextB = 0;
  emptySince = -1;
  lastIdxA = -1; lastIdxB = -1; lastNoteA = -1; lastNoteB = -1;
  lastDisplayKey = "";
  resetTrace();
  ensureTask();
  sendDisplay(true);
}

function stopFromIdle() {
  releaseAll();
  running = false;
  lastBeatSent = 0;
  emptySince = -1;
  lastIdxA = -1; lastIdxB = -1; lastNoteA = -1; lastNoteB = -1;
  resetTrace();
  sendDisplay(true);
}

function panic() {
  releaseAll();
  running = false;
  lastBeatSent = 0;
  held = {};
  down = {};
  latchExpr = {};
  inExpr = {};
  outExpr = {};
  emptySince = -1;
  nextA = 0; nextB = 0;
  clockMs = 0; clockBeat = 0;
  lastIdxA = -1; lastIdxB = -1; lastNoteA = -1; lastNoteB = -1;
  midiStatus = 0; midiData = [];
  resetTrace();
  sendDisplay(true);
}
function reset() { panic(); }

// ------------------------------------------------------------------ helpers
// Efektywna dlugosc kroku = wartosc bazowa * mnoznik trybu (prosty / triola / kropka).
function rateBeats(rateIdx, modeIdx) {
  return BASE_RATES[clampInt(rateIdx, 0, BASE_RATE_MAX)] *
    RATE_MULTIPLIERS[clampInt(modeIdx, 0, RATE_MODE_MAX)];
}

function rateLabel(rateIdx, modeIdx) {
  var r = clampInt(rateIdx, 0, BASE_RATE_MAX);
  var m = clampInt(modeIdx, 0, RATE_MODE_MAX);
  return BASE_RATE_LABELS[r] + RATE_SUFFIXES[m];
}

function stepMs(rateIdx, modeIdx) {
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

// Drabina z pochodzeniem: kazdy stopien pamieta klawisz zrodlowy (MPE per-note).
// Wejscie: wpisy z heldEntries() ({ key, pitch, ch }). Przy duplikacie wysokosci
// (ten sam stopien z kilku klawiszy/oktaw) wygrywa: najmniejszy offset oktawy,
// potem najnizszy pitch zrodlowy, potem najnizszy kanal.
function buildLadderEntries(entries, octaves) {
  var out = [];
  if (!entries || !entries.length) return out;
  octaves = clampInt(octaves, 1, 3);
  var cand = [];
  for (var i = 0; i < entries.length; i++) {
    var e = entries[i];
    var sp = Number(e.pitch);
    if (isNaN(sp)) continue;
    var sc = (e.ch === undefined || e.ch === null) ? -1 : (e.ch & 0x0F);
    for (var o = 0; o < octaves; o++) {
      var p = sp + 12 * o;
      if (p >= 0 && p <= 127) {
        cand.push({ pitch: p, oct: o, srcPitch: sp, srcCh: sc, srcKey: e.key });
      }
    }
  }
  cand.sort(function (a, b) {
    if (a.pitch !== b.pitch) return a.pitch - b.pitch;
    if (a.oct !== b.oct) return a.oct - b.oct;
    if (a.srcPitch !== b.srcPitch) return a.srcPitch - b.srcPitch;
    if (a.srcCh !== b.srcCh) return a.srcCh - b.srcCh;
    return 0;
  });
  for (var j = 0; j < cand.length; j++) {
    if (j === 0 || cand[j].pitch !== cand[j - 1].pitch) {
      out.push({
        pitch: cand[j].pitch,
        srcKey: cand[j].srcKey,
        srcCh: cand[j].srcCh,
        srcPitch: cand[j].srcPitch,
        oct: cand[j].oct
      });
    }
  }
  return out;
}

// Stopnie drabiny z biezacego akordu (zrodlo dla stepInfo i MPE).
function currentLadderEntries() {
  return buildLadderEntries(heldEntries(), P.octaves);
}

// Liczba aktywnych stopni drabiny w takcie `bar` (proces addytywny/subtrakcyjny).
function activeCountAtBar(bar) {
  var s = clampInt(P.startnotes, 1, 12);
  var t = clampInt(P.targetnotes, 1, 12);
  var e = Math.max(1, clampInt(P.evolvebars, 1, 16));
  if (s === t) return s;
  var b = Math.max(0, bar);
  if (s < t) return Math.min(t, s + Math.floor(b / e));
  return Math.max(t, s - Math.floor(b / e));
}

// Dryf fazy (w krokach patternu) narastajacy co `driftbars` taktow.
function driftAtBar(bar) {
  var db = clampInt(P.driftbars, 0, 16);
  if (db <= 0) return 0;
  return Math.floor(Math.max(0, bar) / db) * clampInt(P.driftsteps, 1, 8);
}

function modInt(v, m) {
  v = Math.round(Number(v) || 0);
  return ((v % m) + m) % m;
}

// Wielodzwiekowy Block: dolna para 0+1 ↔ gorny blok (do 3 nut).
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

// Indeks w aktywnej czesci drabiny (0..A-1) dla kroku `stepIndex` i konturu `shape`.
// Dla Block zwraca pierwszy indeks; pelna liste stopni zwraca contourIndices().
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
    case 4:                                                       // OutIn (low, high, ...)
      if (r % 2 === 0) return Math.floor(r / 2);
      return A - 1 - Math.floor(r / 2);
    case 5: {                                                     // InOut (center out)
      var c = Math.floor((A - 1) / 2);
      if (r === 0) return c;
      if (r % 2 === 1) return c + Math.ceil(r / 2);
      return c - r / 2;
    }
    case 6:                                                       // Trill (srodek)
      return Math.floor((A - 1) / 2) + modInt(stepIndex, 2);
    case 7: {                                                     // Wave (c-1, c, c+1, c)
      if (A <= 2) return modInt(stepIndex, 2);
      var cw = Math.max(1, Math.min(A - 2, Math.floor(A / 2)));
      var qw = modInt(stepIndex, 4);
      if (qw === 0) return cw - 1;
      if (qw === 1) return cw;
      if (qw === 2) return cw + 1;
      return cw;
    }
    case 8: {                                                     // Rock (0, c, c+1, c)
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

// Pelna lista indeksow konturu na krok (1 nuta dla wiekszosci kształtow, 1–3 dla Block).
function contourIndices(shape, stepIndex, A) {
  A = Math.max(1, Math.round(Number(A) || 1));
  shape = clampInt(shape, 0, SHAPE_MAX);
  if (shape === 11) return blockIndices(stepIndex, A);
  return [contourIndex(shape, stepIndex, A)];
}

// Okres sekwencji indeksow konturu (dlugosc cyklu w krokach) — zgodny z docs/model.js.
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

// Okres powtarzania calej sekwencji po dojsciu do Target (bez symulowania taktow).
// Zwraca { pre, len } (takt dojscia + dlugosc cyklu w taktach) lub null.
function sequenceCycle() {
  var K = buildLadder(chordPitches(), P.octaves).length;
  var aOn = !!P.aon, bOn = !!P.bon;
  if (!K || (!aOn && !bOn)) return null;

  var s = clampInt(P.startnotes, 1, 12);
  var t = clampInt(P.targetnotes, 1, 12);
  var e = Math.max(1, clampInt(P.evolvebars, 1, 16));
  var targetEff = Math.min(K, t);
  var pre = 0;
  if (Math.min(K, s) !== targetEff) {
    pre = (s < t) ? Math.max(0, (targetEff - s) * e) : Math.max(0, (s - targetEff) * e);
  }

  // SCALE = 48 * 1024: dokladne calkowite jednostki dla wszystkich baz, trybow
  // (triola = 2/3, kropka = 3/2) i typowych metrum w krokach 1/1024 beatu.
  var SCALE = 49152;
  var D = Math.round((beatsPerBar > 0 ? beatsPerBar : 4) * SCALE);
  var L = 1;

  if (aOn) {
    var rA = Math.round(rateBeats(P.arate, P.aratemode) * SCALE);
    var pA = contourPeriod(clampInt(P.ashape, 0, SHAPE_MAX), targetEff);
    L = lcmInt(L, (rA * pA) / gcdInt(rA * pA, D));
  }
  if (bOn) {
    var rB = Math.round(rateBeats(P.brate, P.bratemode) * SCALE);
    var pB = contourPeriod(clampInt(P.bshape, 0, SHAPE_MAX), targetEff);
    var db = clampInt(P.driftbars, 0, 16);
    var ds = clampInt(P.driftsteps, 1, 8);
    var LB;
    if (db === 0 || (ds % pB) === 0) {
      LB = (rB * pB) / gcdInt(rB * pB, D);
    } else {
      // Dryf kompensuje przesuniecie kroku: nB + (L/db)*ds = 0 (mod pB)
      var a1 = rB / gcdInt(rB, db * D);
      var c = db * D + ds * rB;
      var a2 = (pB * rB) / gcdInt(pB * rB, c);
      LB = db * lcmInt(a1, a2);
    }
    L = lcmInt(L, LB);
  }
  return { pre: pre, len: L };
}

// ------------------------------------------------------------------ ewaluacja kroku (wspolna dla schedulera i podgladu)
// Zwraca te same pola co docs/model.js evaluateStep; null gdy drabina jest pusta.
function stepInfo(voice, k) {
  var isA = (voice === "A");
  var rate = isA ? P.arate : P.brate;
  var mode = isA ? P.aratemode : P.bratemode;
  var shape = isA ? P.ashape : P.bshape;
  var gate = isA ? P.agate : P.bgate;
  var oct = isA ? P.aoct : P.boct;

  var stepBeats = rateBeats(rate, mode);
  var beats = k * stepBeats;
  var bar = Math.floor(beats / beatsPerBar + 1e-9);

  var ladder = currentLadderEntries();
  if (!ladder.length) return null;
  var ladderLen = ladder.length;
  var nominalA = activeCountAtBar(bar);
  var A = Math.min(ladderLen, nominalA);
  if (A < 1) A = 1;

  var staticOffset = isA ? P.aoffset : P.boffset;
  var offset = isA ? staticOffset : (staticOffset + driftAtBar(bar));
  var idxs = contourIndices(shape, k + offset, A);
  var accentMax = clampInt(P.accent, 0, 40);
  var notes = [];
  var anyPlayable = false;
  for (var ni = 0; ni < idxs.length; ni++) {
    var idx = idxs[ni];
    var entry = ladder[idx];
    var pitch = entry.pitch + 12 * oct;
    var accentApplied = idx === 0 ? accentMax : 0;
    var vel = clampInt(P.velocity + accentApplied, 1, 127);
    var notePlayable = pitch >= 0 && pitch <= 127;
    if (notePlayable) anyPlayable = true;
    notes.push({
      idx: idx, pitch: pitch, playable: notePlayable,
      velocity: vel, accentApplied: accentApplied,
      srcKey: entry.srcKey, srcCh: entry.srcCh, srcPitch: entry.srcPitch
    });
  }
  var primary = notes[0];
  var dur = stepMs(rate, mode) * clamp(Number(gate), 5, 200) / 100.0;
  if (dur < 8) dur = 8;
  var msPerBeat = 60000.0 / bpm;

  return {
    voice: voice, isA: isA, k: k, rateIdx: clampInt(rate, 0, BASE_RATE_MAX),
    rateMode: clampInt(mode, 0, RATE_MODE_MAX), rateModeLabel: RATE_MODE_LABELS[clampInt(mode, 0, RATE_MODE_MAX)],
    rateLabel: rateLabel(rate, mode),
    stepBeats: stepBeats, beats: beats, bar: bar,
    ladderLen: ladderLen, nominalA: nominalA, A: A,
    staticOffset: staticOffset, offset: offset, idx: primary.idx, pitch: primary.pitch, playable: anyPlayable,
    velocity: primary.velocity, accentApplied: primary.accentApplied,
    notes: notes,
    durationMs: dur, durationBeats: dur / msPerBeat
  };
}

function round4(v) { return Math.round(v * 10000) / 10000; }

function compactEvent(info, note) {
  note = note || info.notes[0];
  return [
    info.k, round4(info.beats), note.pitch, round4(info.durationBeats),
    note.velocity, note.idx === 0 ? 1 : 0, info.A, info.ladderLen
  ];
}

function compactEvents(info) {
  var out = [];
  for (var i = 0; i < info.notes.length; i++) {
    if (info.notes[i].playable) out.push(compactEvent(info, info.notes[i]));
  }
  return out;
}

function resetTrace() {
  traceA = [];
  traceB = [];
  previewA = [];
  previewB = [];
  previewDirty = true;
  previewRunning = -1;
  previewBar = -1;
}

function trimTrace(list, windowStartBeat) {
  var i = 0;
  while (i < list.length && (list[i][1] + list[i][3]) < windowStartBeat - 0.001) i++;
  if (i > 0) list.splice(0, i);
  while (list.length > TRACE_EVENT_LIMIT) list.shift();
}

function buildPreviewVoice(voice, k0, horizon, out) {
  var isA = (voice === "A");
  if (isA ? !P.aon : !P.bon) return;
  var rate = isA ? P.arate : P.brate;
  var mode = isA ? P.aratemode : P.bratemode;
  var stepBeats = rateBeats(rate, mode);
  if (!(stepBeats > 0)) return;
  var k = Math.max(0, Math.round(Number(k0) || 0));
  var guard = 0;
  while (k * stepBeats < horizon - 1e-9 && guard++ < 1024) {
    var info = stepInfo(voice, k);
    if (info && info.playable) {
      var evs = compactEvents(info);
      for (var e = 0; e < evs.length; e++) out.push(evs[e]);
    }
    k++;
  }
}

function rebuildPreview(barNow) {
  previewA = [];
  previewB = [];
  var horizon = running
    ? (barNow + PATTERN_HALF_BARS + 1) * beatsPerBar
    : (PATTERN_BARS * beatsPerBar);
  buildPreviewVoice("A", running ? nextA : 0, horizon, previewA);
  buildPreviewVoice("B", running ? nextB : 0, horizon, previewB);
  previewDirty = false;
  previewRunning = running ? 1 : 0;
  previewBar = barNow;
}

// ------------------------------------------------------------------ scheduler
function ensureTask() {
  if (tickTask) return;
  tickTask = new Task(tick, this);
  tickTask.interval = TICK_MS;
  tickTask.repeat();
}

function tick() {
  var now = nowMs();
  if (running) {
    if (heldCount() > 0) emptySince = -1;
    else if (emptySince >= 0 && (now - emptySince) > GRACE_MS) { stopFromIdle(); return; }

    if (now >= clockMs) {
      var zero = beatZeroMs();
      var sA = stepMs(P.arate, P.aratemode);
      var sB = stepMs(P.brate, P.bratemode);
      // pomin zalegle kroki (np. po zmianie rate lub wlaczeniu glosu w trakcie)
      if (P.aon) { while (zero + nextA * sA < now - LATE_SKIP_MS) { nextA++; previewDirty = true; } }
      if (P.bon) { while (zero + nextB * sB < now - LATE_SKIP_MS) { nextB++; previewDirty = true; } }

      var guard = 0;
      while (running && guard++ < 64) {
        var dueA = P.aon ? zero + nextA * sA : Infinity;
        var dueB = P.bon ? zero + nextB * sB : Infinity;
        var due = Math.min(dueA, dueB);
        if (due > now + 0.5) break;
        if (dueA <= dueB) {
          nextA++;
          previewDirty = true;
          fireStep("A", nextA - 1, now);
        } else {
          nextB++;
          previewDirty = true;
          fireStep("B", nextB - 1, now);
        }
      }
    }
  }
  // note-off dla wybrzmialych nut (po zwolnieniu ostatniej nuty na kanale: reset ekspresji)
  if (active.length) {
    var keep = [];
    var endedCh = [];
    for (var i = 0; i < active.length; i++) {
      var a = active[i];
      if (a.offAt <= now) {
        sendRaw([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0]);
        endedCh.push(a.ch);
      } else keep.push(a);
    }
    active = keep;
    resetExprChannels(endedCh);
  }
  // odswiezanie displayu w stalym rytmie (bar / aktywna liczba nut / playhead)
  var dispEvery = running ? DISPLAY_MS : 120;
  if (now - lastDisplayMs >= dispEvery) sendDisplay(false);
}

function fireStep(voice, k, now) {
  var info = stepInfo(voice, k);
  if (!info || !info.playable) return;
  var evs = compactEvents(info);
  if (!evs.length) return;
  var primary = null;
  for (var i = 0; i < info.notes.length; i++) {
    if (info.notes[i].playable) { primary = info.notes[i]; break; }
  }
  if (info.isA) { lastIdxA = primary.idx; lastNoteA = primary.pitch; }
  else { lastIdxB = primary.idx; lastNoteB = primary.pitch; }
  var trace = info.isA ? traceA : traceB;
  for (var t = 0; t < evs.length; t++) trace.push(evs[t]);
  previewDirty = true;
  for (var n = 0; n < info.notes.length; n++) {
    var note = info.notes[n];
    if (note.playable) hammer(voice, note, now, now + info.durationMs);
  }
}

// ------------------------------------------------------------------ MPE: kanaly i ekspresja
function channelBusy(ch) {
  for (var i = 0; i < active.length; i++) if (active[i].ch === ch) return true;
  return false;
}

// Pula kanalow member wg wykrytej strefy.
// Lower zone: master 1 (indeks 0), czlonkowie 2-16 (indeksy 1-15).
// Upper zone: master 16 (indeks 15), czlonkowie 1-15 (indeksy 0-14).
function memberPool() {
  var pool = [];
  if (seenNoteCh[0]) { for (var u = 0; u <= 14; u++) pool.push(u); }
  else { for (var l = 1; l <= 15; l++) pool.push(l); }
  return pool;
}

function stealOldest() {
  if (!active.length) return -1;
  // Najstarsza nuta, ale tylko z puli member (po zmianie strefy w trakcie nuta
  // z kanalu poza pula nie moze zostac oddana jako kanal wyjsciowy).
  var pick = 0;
  var pool = memberPool();
  for (var i = 0; i < active.length; i++) {
    for (var j = 0; j < pool.length; j++) {
      if (pool[j] === active[i].ch) { pick = i; i = active.length; break; }
    }
  }
  var a = active.splice(pick, 1)[0];
  sendRaw([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0]);
  releaseExprIfIdle(a.ch);
  return a.ch;
}

function allocateChannel() {
  if (!mpeActive()) return outCh;
  var pool = memberPool();
  var n = pool.length;
  for (var i = 0; i < n; i++) {
    var idx = (mpeNext + i) % n;
    if (!channelBusy(pool[idx])) { mpeNext = (idx + 1) % n; return pool[idx]; }
  }
  var stolen = stealOldest();
  if (stolen >= 0) {
    for (var j = 0; j < n; j++) {
      if (pool[j] === stolen) { mpeNext = (j + 1) % n; break; }
    }
    return stolen;
  }
  return pool[0];
}

// Ekspresja na wyjsciu: outExpr[ch] pamieta ostatnio wyslane wartosci.
function exprOf(ch) {
  var e = outExpr[ch];
  if (!e) { e = neutralExpr(); outExpr[ch] = e; }
  return e;
}

function sendExprValue(ch, kind, val) {
  ch = ch & 0x0F;
  val = Math.round(Number(val));
  if (isNaN(val)) return;
  val = kind === "bend" ? clamp(val, 0, 16383) : clamp(val, 0, 127);
  var cur = exprOf(ch);
  if (cur[kind] === val) return;
  cur[kind] = val;
  if (kind === "bend") sendRaw([0xE0 | ch, val & 0x7F, (val >> 7) & 0x7F]);
  else if (kind === "pressure") sendRaw([0xD0 | ch, val & 0x7F]);
  else if (kind === "slide") sendRaw([0xB0 | ch, 74, val & 0x7F]);
}

function resetChannelExpr(ch) {
  ch = ch & 0x0F;
  var cur = outExpr[ch];
  if (!cur) return;
  if (cur.bend !== NEUTRAL_BEND) sendExprValue(ch, "bend", NEUTRAL_BEND);
  if (cur.pressure !== NEUTRAL_PRESSURE) sendExprValue(ch, "pressure", NEUTRAL_PRESSURE);
  if (cur.slide !== NEUTRAL_SLIDE) sendExprValue(ch, "slide", NEUTRAL_SLIDE);
  delete outExpr[ch];
}

function releaseExprIfIdle(ch) {
  for (var i = 0; i < active.length; i++) if (active[i].ch === ch) return;
  resetChannelExpr(ch);
}

function resetExprChannels(list) {
  var seen = {};
  for (var i = 0; i < list.length; i++) {
    var ch = list[i] & 0x0F;
    if (seen[ch]) continue;
    seen[ch] = true;
    releaseExprIfIdle(ch);
  }
}

// Zmiana ekspresji na kanale wejsciowym `ch`: tylko aktywne nuty, ktorych klawisz
// zrodlowy jest nadal trzymany na tym kanale (MPE), albo wszystkie nuty na wspolnym
// kanale wyjsciowym (tryb legacy / pojedynczy kanal).
function forwardChannelExpr(ch, kind) {
  if (!active.length) return;
  var e = inExpr[ch];
  if (!e) return;
  var val = e[kind];
  for (var i = 0; i < active.length; i++) {
    var a = active[i];
    if (a.srcCh !== ch) continue;
    var h = down[a.srcKey];
    if (h === undefined || h === null) continue;
    if (h !== true && typeof h === "object" && h.ch !== undefined && h.ch !== ch) continue;
    sendExprValue(a.ch, kind, val);
  }
}

// Biezaca ekspresja klawisza zrodlowego. Gdy klawisz jest fizycznie trzymany,
// uzywamy zywego inExpr; gdy zostal puszczony pod Hold On, ale jego zrodlo nadal
// jest w zapamietanym akordzie, uzywamy zamrozonego snapshotu latchExpr.
function sourceExpr(srcKey, srcCh) {
  if (srcCh === undefined || srcCh === null || srcCh < 0) return null;
  var h = down[srcKey];
  if (h !== undefined && h !== null) {
    if (h !== true && typeof h === "object" && h.ch !== undefined && h.ch !== srcCh) return null;
    return inExpr[srcCh] || null;
  }
  if (P.hold && held.hasOwnProperty(srcKey) && latchExpr[srcKey] !== undefined) {
    return latchExpr[srcKey];
  }
  return null;
}

// Przywroc zamrozona ekspresje wszystkim aktualnie brzmiacym nutom danego zrodla.
function applySnapshotToActive(srcKey, snap) {
  if (!active.length) return;
  for (var i = 0; i < active.length; i++) {
    var a = active[i];
    if (a.srcKey !== srcKey) continue;
    sendExprValue(a.ch, "bend", snap.bend);
    sendExprValue(a.ch, "pressure", snap.pressure);
    sendExprValue(a.ch, "slide", snap.slide);
  }
}

function sendInitialExpr(ch, srcKey, srcCh) {
  var e = sourceExpr(srcKey, srcCh);
  if (!e) return;
  sendExprValue(ch, "bend", e.bend);
  sendExprValue(ch, "pressure", e.pressure);
  sendExprValue(ch, "slide", e.slide);
}

// Przed ponownym uzyciem wolnego kanalu: wyzeruj pozostawiona ekspresje.
function prepareChannel(ch) {
  if (channelBusy(ch)) return;
  resetChannelExpr(ch);
}

function hammer(voice, note, now, offMs) {
  var pitch = note.pitch, vel = note.velocity;
  var ch = allocateChannel();
  if (!mpeActive()) {
    // legacy: jesli ta sama wysokosc juz brzmi na kanale wyjsciowym, najpierw note-off
    for (var i = active.length - 1; i >= 0; i--) {
      if (active[i].pitch === pitch && active[i].ch === ch) {
        sendRaw([0x80 | (active[i].ch & 0x0F), pitch & 0x7F, 0]);
        active.splice(i, 1);
        releaseExprIfIdle(ch);
      }
    }
  }
  prepareChannel(ch);
  sendRaw([0x90 | (ch & 0x0F), pitch & 0x7F, vel & 0x7F]);
  sendInitialExpr(ch, note.srcKey, note.srcCh);
  active.push({
    voice: voice, pitch: pitch, ch: ch, offAt: offMs,
    srcKey: note.srcKey, srcCh: note.srcCh
  });
}

function releaseVoice(voice) {
  var keep = [];
  var ended = [];
  for (var i = 0; i < active.length; i++) {
    var a = active[i];
    if (a.voice === voice) {
      sendRaw([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0]);
      ended.push(a.ch);
    } else keep.push(a);
  }
  active = keep;
  resetExprChannels(ended);
}

function releaseAll() {
  var ended = [];
  for (var i = 0; i < active.length; i++) {
    var a = active[i];
    sendRaw([0x80 | (a.ch & 0x0F), a.pitch & 0x7F, 0]);
    ended.push(a.ch);
  }
  active = [];
  resetExprChannels(ended);
}

function sendRaw(bytes) {
  if (!bytes || bytes.length < 2) return;
  if (bytes.length === 3) outlet(0, bytes[0], bytes[1], bytes[2]);
  else outlet(0, bytes[0], bytes[1]);
}

// MIDI Thru: komunikaty z wejscia, ktorych Metamorphosis nie konsumuje, ida na
// [midiout] bez zmian (1-3 bajty jako argumenty, dluzsze - np. SysEx - jako lista).
function sendThru(bytes) {
  if (!bytes || !bytes.length) return;
  if (bytes.length === 1) outlet(0, bytes[0]);
  else if (bytes.length === 2) outlet(0, bytes[0], bytes[1]);
  else if (bytes.length === 3) outlet(0, bytes[0], bytes[1], bytes[2]);
  else outlet(0, bytes);
}

// ------------------------------------------------------------------ display state
function sendDisplay(force) {
  var now = nowMs();
  var beat = running ? Math.max(0, beatAt(now)) : 0;
  if (running) {
    // Pattern przewija sie tylko w lewo: wyswietlany beat nigdy nie cofa sie.
    if (beat < lastBeatSent) beat = lastBeatSent;
    lastBeatSent = beat;
  }
  var bar = running ? Math.floor(beat / beatsPerBar + 1e-9) : 0;
  var ladder = buildLadder(chordPitches(), P.octaves);
  var k = ladder.length;
  var nomA = activeCountAtBar(bar);
  var effA = k ? Math.min(k, nomA) : nomA;
  var drift = driftAtBar(bar);

  // historia: tylko zdarzenia, ktorych koniec wpada w okno [beat - 0.5 taktu, ...]
  if (running) {
    var winStart = beat - PATTERN_HALF_BARS * beatsPerBar;
    trimTrace(traceA, winStart);
    trimTrace(traceB, winStart);
  }
  if (previewDirty || previewRunning !== (running ? 1 : 0) || previewBar !== bar) {
    rebuildPreview(bar);
  }

  var state = {
    running: running ? 1 : 0,
    bar: bar,
    beat: Math.round(beat * 1000) / 1000,
    effA: effA, k: k, nomA: nomA,
    start: P.startnotes, target: P.targetnotes,
    drift: drift, driftSteps: P.driftsteps, driftBars: P.driftbars,
    evolveBars: P.evolvebars,
    octaves: P.octaves, agate: P.agate, bgate: P.bgate,
    aoct: P.aoct, boct: P.boct, velocity: P.velocity, accent: P.accent,
    aOn: P.aon, bOn: P.bon,
    aRate: rateLabel(P.arate, P.aratemode), bRate: rateLabel(P.brate, P.bratemode),
    aRateMode: RATE_MODE_LABELS[clampInt(P.aratemode, 0, RATE_MODE_MAX)],
    bRateMode: RATE_MODE_LABELS[clampInt(P.bratemode, 0, RATE_MODE_MAX)],
    aShape: SHAPE_LABELS[clampInt(P.ashape, 0, SHAPE_MAX)], bShape: SHAPE_LABELS[clampInt(P.bshape, 0, SHAPE_MAX)],
    aOffset: P.aoffset, bOffset: P.boffset + drift, bOffsetStatic: P.boffset,
    aLast: lastIdxA, bLast: lastIdxB,
    aNote: lastNoteA, bNote: lastNoteB,
    bpm: Math.round(bpm * 10) / 10,
    beatsPerBar: beatsPerBar,
    lad: ladder,
    cyc: sequenceCycle(),
    tr: { a: traceA, b: traceB },
    pv: { a: previewA, b: previewB }
  };
  var key = JSON.stringify(state);
  if (!force && key === lastDisplayKey && (now - lastDisplayMs) < 250) return;
  lastDisplayKey = key;
  lastDisplayMs = now;
  outlet(1, "state", key);
}

// ------------------------------------------------------------------ lifecycle
function loadbang() {
  ensureTask();
  readSong();
  sendDisplay(true);
}

// live.thisdevice → bang
function bang() {
  readSong();
  initTempoObserver();
  previewDirty = true;
  sendDisplay(true);
}
