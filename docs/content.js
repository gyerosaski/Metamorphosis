/*
 * Metamorphosis ? tre?? interaktywnej dokumentacji.
 * Widoki, opisy Info View, walkthrough i przepisy Philip Glass.
 * Dokumentacja jest niezale?na od plik?w na dysku.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root, require('./model.js'));
  } else {
    root.MetamorphosisContent = factory(root, root.MetamorphosisModel);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (root, M) {
  'use strict';


  // Polskie tytuły i opisy 1:1 z Info View urządzenia (build_device.py).
  var INFO = {
    octaves: ['Liczba oktaw drabiny', 'Ustawia liczbę oktaw akordu wchodzących do drabiny: od 1 do 3. Większa wartość rozszerza zakres dostępnych nut i pozwala uzyskać szersze arpeggio.'],
    startnotes: ['Początkowa liczba nut', 'Ustawia liczbę aktywnych stopni drabiny na początku procesu: od 1 do 12. Jeśli wartość jest mniejsza od Target, nuty są stopniowo dodawane, a jeśli większa — odejmowane.'],
    targetnotes: ['Docelowa liczba nut', 'Ustawia końcową liczbę aktywnych stopni drabiny: od 1 do 12. Proces zmierza do niej o jeden stopień co Evolve Bars taktów; wartość mniejsza od Start oznacza odejmowanie nut.'],
    evolvebars: ['Tempo zmian drabiny', 'Określa, co ile taktów zmienia się liczba aktywnych nut: od 1 do 16. Wartość 1 oznacza zmianę co takt, a 2 — co dwa takty.'],
    driftbars: ['Interwał dryfu fazy', 'Ustawia, co ile taktów głos B przesuwa fazę o wartość Drift Steps: od 0 do 16. Wartość 0 wyłącza dryf fazy, a 1 przesuwa głos B co takt.'],
    driftsteps: ['Krok dryfu fazy', 'Określa, o ile kroków wzorca głos B przesuwa się przy każdym dryfie: od 1 do 8. Większa wartość mocniej rozsuwa głosy A i B.'],
    aon: ['Głos A', 'Włącza lub wyłącza głos A. Wyłączenie natychmiast zwalnia jego brzmiące nuty, a ustawienia głosu pozostają zapamiętane.'],
    arate: ['Długość kroku głosu A', 'Wybiera podstawową długość kroku głosu A: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny — prosty, triolowy lub z kropką — ustawia sąsiedni przełącznik A Rate Mode.'],
    aratemode: ['Tryb długości kroku głosu A', 'Wybiera wariant rytmiczny podstawowej długości kroku głosu A: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Na przykład 1/8 z trybem Triplet daje 1/8T.'],
    ashape: ['Kształt konturu głosu A', 'Wybiera kształt konturu głosu A: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Trill, Wave, Rock, Pedal i Fifth skupiają się na wybranych stopniach, a Block gra naprzemiennie dolną parę i górny blok (do 3 nut).'],
    aphase: ['Przesunięcie fazy głosu A', 'Ustawia stałe przesunięcie głosu A w krokach wzorca: od 0 do 15. Wartość 0 zaczyna kontur od pierwszego kroku, a większe wartości przesuwają go w przód.'],
    agate: ['Długość nut głosu A', 'Ustawia długość nut głosu A jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).'],
    aoct: ['Transpozycja oktawowa głosu A', 'Przesuwa głos A w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.'],
    bon: ['Głos B', 'Włącza lub wyłącza głos B, czyli głos fazowy. Wyłączenie natychmiast zwalnia jego nuty, a ustawienia głosu pozostają zapamiętane.'],
    brate: ['Długość kroku głosu B', 'Wybiera podstawową długość kroku głosu B: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny ustawia sąsiedni przełącznik B Rate Mode, niezależnie od głosu A.'],
    bratemode: ['Tryb długości kroku głosu B', 'Wybiera wariant rytmiczny podstawowej długości kroku głosu B: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Różne tryby głosów A i B tworzą polirytmię.'],
    bshape: ['Kształt konturu głosu B', 'Wybiera kształt konturu głosu B: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Kształt działa na tej samej drabinie co głos A, ale z własną fazą; Block może grać kilka nut w jednym kroku.'],
    bphase: ['Początkowa faza głosu B', 'Ustawia początkową fazę głosu B w krokach wzorca: od 0 do 15. Do tej wartości co Drift Bars taktów dodawany jest dryf fazy.'],
    bgate: ['Długość nut głosu B', 'Ustawia długość nut głosu B jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).'],
    boct: ['Transpozycja oktawowa głosu B', 'Przesuwa głos B w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.'],
    velocity: ['Bazowe velocity nut', 'Ustawia podstawowe velocity generowanych nut: od 1 do 127. Do tej wartości dodawany jest Accent, gdy nuta wypada na pierwszym stopniu drabiny.'],
    accent: ['Akcent pierwszego stopnia', 'Ustawia wartość dodawaną do velocity, gdy grany jest pierwszy stopień drabiny: od 0 do 40. Wartość 0 wyłącza akcentowanie.']
  };

  M.PARAMS.forEach(function (p) {
    if (INFO[p.key]) {
      p.annotationTitle = INFO[p.key][0];
      p.annotation = INFO[p.key][1];
    } else {
      p.annotationTitle = p.title;
    }
  });

  // Geometria w układzie urządzenia 761 × 168 (lustro build_device.py).
  var DEVICE = {
    width: 761, height: 168,
    lcd: [8, 8, 228, 152],
    dials: {
      octaves: [248, 8, 50, 47], startnotes: [313, 8, 50, 47], targetnotes: [378, 8, 50, 47],
      evolvebars: [443, 8, 50, 47], driftbars: [508, 8, 50, 47], driftsteps: [579, 8, 48, 47],
      velocity: [642, 8, 48, 47], accent: [705, 8, 48, 47],
      aphase: [579, 60, 48, 47], agate: [642, 60, 48, 47], aoct: [705, 60, 48, 47],
      bphase: [579, 112, 48, 47], bgate: [642, 112, 48, 47], boct: [705, 112, 48, 47]
    },
    menus: {
      arate: [310, 77, 52, 20], ashape: [500, 77, 64, 20],
      brate: [310, 129, 52, 20], bshape: [500, 129, 64, 20]
    },
    tabs: {
      aratemode: [377, 77, 108, 20], bratemode: [377, 129, 108, 20]
    },
    toggles: {
      aon: [273, 76, 22, 22], bon: [273, 128, 22, 22]
    }
  };

  var VIEWS = [
    {
      id: 'lcd', num: 1, title: 'Well LCD', short: 'Pattern / Ladder',
      region: [8, 8, 228, 152], zoomable: true,
      info: 'Panel urządzenia: przebieg nut w czasie albo drabina akordu.',
      lead: 'Dwa widoki tego samego panelu: Pattern pokazuje historię i podgląd przebiegu, Ladder — stopnie akordu i ostatnio zagrane nuty A/B. Domyślnie otwarty jest Pattern.',
      body: 'Pattern rysuje okno 2 taktów: lewa część to zagrane nuty, prawa to podgląd kolejnych kroków. Ladder buduje wizualną drabinę z trzymanego akordu (akord × Octaves). Jasne kafle to aktywne stopnie, ciemne — nieaktywne; żółty znacznik pod kaflem należy do głosu A, cyjanowy nad kaflem do B. W stopce zobaczysz Idle albo Run · BPM oraz licznik intro k/pre lub bar c/L.',
      tips: [
        'Kliknij zakładkę Pattern albo Ladder również w powiększeniu LCD.',
        'W trybie podglądu (po zatrzymaniu) LCD pokazuje symulowany akord z pozycji playheada; w Live akord jest trzymany tylko wtedy, gdy gra klip.',
        'Block rysuje kilka nut w tej samej kolumnie — to jeden krok, nie kilka kolejnych.'
      ],
      controls: []
    },
    {
      id: 'process', num: 2, title: 'Process', short: 'Start → Target',
      region: [248, 8, 245, 47], zoomable: true,
      info: 'Proces addytywny: liczba aktywnych stopni zmienia się od Start do Target.',
      lead: 'Sterowanie tym, ile stopni drabiny jest aktywnych i jak szybko zmienia się ich liczba.',
      body: 'Octaves decyduje, ile oktaw akordu wchodzi do drabiny. Start i Target wyznaczają początek i koniec procesu, a Evolve mówi, co ile taktów liczba aktywnych stopni zmienia się o jeden. Gdy Start < Target, nuty są dodawane; gdy Start > Target — odejmowane. Aktywna jest zawsze pierwsza A stopni drabiny.',
      formula: 'A(bar) = Start + floor(bar / Evolve)  →  ograniczone do Target (dodawanie)\nA(bar) = Start − floor(bar / Evolve)  →  ograniczone do Target (odejmowanie)',
      tips: [
        'Start = Target wyłącza proces addytywny — zostaje czysty arpeggiator lub kanon.',
        'Jeśli akord ma mniej stopni niż Target, proces zatrzymuje się na długości drabiny.',
        'Zmiana liczby aktywnych nut nie resetuje konturu — wpada w nowy cykl.'
      ],
      controls: ['octaves', 'startnotes', 'targetnotes', 'evolvebars']
    },
    {
      id: 'drift', num: 3, title: 'Dryf fazy', short: 'Drift Bars / Steps',
      region: [508, 8, 119, 47], zoomable: true,
      info: 'Przesuwanie głosu B względem A co Drift Bars taktów.',
      lead: 'Głos B może powoli odjeżdżać od A: co określoną liczbę taktów jego wzorzec przesuwa się o Drift Steps kroków.',
      body: 'Dryf zmienia tylko fazę głosu B. Gdy Drift Bars = 0, dryf jest wyłączony. Przy wartości 1 i Drift Steps 1 głos B przesuwa się o jeden krok po każdym takcie. Faza B to B Phase + floor(bar / Drift Bars) × Drift Steps.',
      formula: 'faza(B, bar) = B Phase + floor(bar / Drift Bars) × Drift Steps',
      tips: [
        'Dryf nie resetuje się przy pętli klipu — liczy się od startu procesu.',
        'Dla Drift Steps równego wielokrotności okresu konturu B dryf jest niewidoczny.',
        'W dolnym piano rollu cyjanowe nuty B przesuwają się względem żółtych A.'
      ],
      controls: ['driftbars', 'driftsteps']
    },
    {
      id: 'output', num: 4, title: 'Output', short: 'Velocity / Accent',
      region: [642, 8, 111, 47], zoomable: true,
      info: 'Głośność nut: bazowe Velocity i Accent na pierwszym stopniu drabiny.',
      lead: 'Velocity ustala bazową siłę nut, a Accent dodaje wartość, gdy grany jest stopień 0 drabiny.',
      body: 'Każda nuta dostaje velocity równe Velocity, a jeśli jej indeks w drabinie wynosi 0, dochodzi do tego Accent (maksymalnie 127). W Block akcentowany jest tylko stopień 0; pozostałe nuty bloku grają z bazowym velocity.',
      tips: [
        'Accent = 0 wyłącza akcentowanie.',
        'W dolnym piano rollu jaśniejszy początek nuty oznacza akcent, a większa jasność — wyższe velocity.'
      ],
      controls: ['velocity', 'accent']
    },
    {
      id: 'voiceA', num: 5, title: 'Voice A', short: 'głos kotwicy',
      region: [241, 60, 512, 47], zoomable: true,
      info: 'Pierwszy głos: włącznik, Rate, tryb, Shape, Phase, Gate i Octave.',
      lead: 'Głos A to zwykle stabilna warstwa wzorca. Ma własny rytm, kształt konturu, fazę, długość nut i transpozycję.',
      body: 'Rate wybiera bazę rytmu, a sąsiedni przełącznik Mode — Straight, Triplet lub Dotted. Shape decyduje, które stopnie drabiny są grane w kolejnych krokach. Phase przesuwa wzorzec, Gate wydłuża lub skraca nuty (procent kroku), a Octave transponuje cały głos.',
      tips: [
        'Trill, Wave, Rock, Pedal i Fifth używają tylko wybranych stopni drabiny.',
        'Block gra wielodźwięki: parę dolną na zmianę z górnym blokiem do 3 nut.',
        'Wyłączenie On natychmiast zwalnia nuty A; ustawienia zostają zapamiętane.'
      ],
      controls: ['aon', 'arate', 'aratemode', 'ashape', 'aphase', 'agate', 'aoct']
    },
    {
      id: 'voiceB', num: 6, title: 'Voice B', short: 'głos fazowy',
      region: [241, 112, 512, 47], zoomable: true,
      info: 'Drugi głos: niezależny rytm, kształt i faza, z możliwością dryfu.',
      lead: 'Głos B korzysta z tej samej drabiny co A, ale może mieć własny kontur, rytm, Gate i oktawę. Dryf fazy działa właśnie na niego.',
      body: 'Dzięki niezależnym ustawieniom A i B mogą tworzyć kanon (ten sam kontur w innym czasie), polirytmię (różne Rate/Mode) albo warstwę basową (wolny Pedal z Octave −1). B Phase to faza początkowa; do niej dochodzi dryf liczony co Drift Bars taktów.',
      tips: [
        'Kanon fazowy: A i B grają ten sam kształt, a dryf B co takt tworzy przesunięcie.',
        'Pedal z Gate 200% i Octave −1 daje długi bas pod trillem lub falą głosu A.',
        'Przy wyłączonym B dolna rolka pokazuje tylko żółte nuty A, a proces nadal liczy takty.'
      ],
      controls: ['bon', 'brate', 'bratemode', 'bshape', 'bphase', 'bgate', 'boct']
    },
    {
      id: 'rolls', num: 7, title: 'Dwa piano rolle', short: 'akord → przebieg', zoomable: false,
      region: null,
      info: 'Górna rolka to edytowalny akord wejściowy, dolna to wygenerowany przebieg.',
      lead: 'Górna rolka jest klawiaturą wejściową: rysujesz w niej nuty i akordy w czasie. Dolna rolka pokazuje, co urządzenie wygeneruje z tych akordów i ustawień.',
      body: 'Obie rolki mają wspólną oś czasu i wspólną oś wysokości. Nuty, które trzymają się w tym samym czasie, tworzą akord. Gdy akord się zmienia, urządzenie od następnego kroku korzysta z nowej drabiny, ale nie resetuje fazy ani licznika taktów. Pętla klipu powtarza akordy, a proces w urządzeniu biegnie dalej.',
      tips: [
        'Kliknij i przeciągnij na pustym polu górnej rolki, aby narysować nutę.',
        'Przeciągnij nutę, aby zmienić wysokość lub czas; chwyć prawą krawędź, aby zmienić długość.',
        'Kliknij nutę w dolnej rolce, aby zobaczyć, z którego kroku, stopnia i fazy powstała.'
      ],
      controls: []
    },
    {
      id: 'transport', num: 8, title: 'Odtwarzanie', short: 'Play · tempo · pętla', zoomable: false,
      region: null,
      info: 'Transport studia: odtwarzanie, tempo, metrum, długość pętli i dźwięk demo.',
      lead: 'Sterujesz tu odtwarzaniem klipu wejściowego. Urządzenie czyta tempo i metrum tak jak z Live.',
      body: 'Play uruchamia klip i proces. Zatrzymanie zwalnia nuty; po 220 ms bez trzymanego akordu proces się zeruje, tak jak w urządzeniu. Od początku i CC123 · Panic czyszczą stan od razu. Zmiana tempa lub metrum w trakcie zatrzymuje odtwarzanie i przelicza podgląd.',
      tips: [
        'Dźwięk demo jest wyłączony domyślnie — w Live urządzenie wysyła wyłącznie MIDI.',
        'Pętla nie zatrzymuje procesu: Start→Target i dryf liczą się dalej w kolejnych obrotach.',
        'Po zatrzymaniu dolna rolka pokazuje podgląd od początku klipu.'
      ],
      controls: []
    }
  ];

  function chordBlock(startBeat, durBeats, pitches) {
    return pitches.map(function (p) { return { pitch: p, start: startBeat, duration: durBeats, velocity: 100 }; });
  }
  function concatNotes(parts) { var out = []; parts.forEach(function (p) { out = out.concat(p); }); return out; }
  function flat(list) { var out = []; list.forEach(function (a) { out = out.concat(a); }); return out; }
  function fullParams(over) {
    var p = M.cloneDefaults();
    if (over) for (var k in over) if (Object.prototype.hasOwnProperty.call(over, k)) p[k] = over[k];
    return p;
  }

  // Materiał harmoniczny przepisów (nut start/duration w beatach).
  var GLASS_CHORDS_ONE_FIVE = [
    chordBlock(0, 4, [52, 55, 59, 64, 67, 71]),   // Em
    chordBlock(4, 4, [50, 55, 59, 62, 67, 71]),   // G
    chordBlock(8, 4, [48, 55, 59, 60, 67, 71]),   // Cmaj7
    chordBlock(12, 4, [48, 52, 58, 60, 64, 70])   // C7
  ];
  var GLASS_CHORDS_FOUR = [
    chordBlock(0, 8, [48, 51, 55, 60, 63, 67]),   // Cm (2 takty)
    chordBlock(8, 4, [41, 48, 56, 60, 65, 68]),   // Fm
    chordBlock(12, 4, [49, 53, 56, 61, 65, 68])   // Db
  ];

  var GLASS_RECIPES = [
    {
      id: 'one', title: 'Pulse Trill', piece: 'Metamorphosis One',
      subtitle: 'środkowy trill nad wędrującym basem',
      bpm: 117, meter: '4/4', beatsPerBar: 4, loopBars: 4,
      material: 'Otwarcie utworu: cztery akordy, po jednym na takt.',
      materialShort: 'cztery akordy, po jednym na takt',
      harmonyNote: 'Em, G, Cmaj7, C7',
      chordsText: 'Em · G · Cmaj7 · C7 (po jednym takcie)',
      notes: concatNotes(GLASS_CHORDS_ONE_FIVE),
      focus: 'voiceA',
      params: fullParams({
        octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 0,
        ashape: 6, agate: 70, brate: 4, bshape: 9, bgate: 200, boct: -1, accent: 14
      }),
      lead: 'Cztery akordy z otwarcia One, a na nich głos A gra trill G–B, podczas gdy B trzyma najniższy dźwięk oktawę niżej.',
      watch: 'W górnej rolce akord zmienia się co takt. Dolna rolka pokazuje żółty trill na dwóch środkowych stopniach i długi cyjanowy bas Pedal. W Em, G i Cmaj7 trill wypada na G–B; w C7 para przesuwa się na E–B♭, a bas zostaje na C.',
      why: 'W nagraniu w każdym takcie brzmi sześć dźwięków. Z Octaves 1 i Start = Target = 4 aktywne są pierwsze cztery stopnie drabiny, a Trill wybiera z nich środkową parę (indeksy 1 i 2).',
      variation: 'Ten sam pomysł działa na materiale Metamorphosis Five (120 BPM) — to pokrewny materiał harmoniczny.'
    },
    {
      id: 'two', title: 'Wave Pedal', piece: 'Metamorphosis Two',
      subtitle: 'trójstopniowa fala nad długim pedałem',
      bpm: 104, meter: '4/4', beatsPerBar: 4, loopBars: 2,
      material: 'Późniejsze ogniwo utworu: dwa akordy w dwa takty.',
      materialShort: 'dwa akordy, po jednym na takt',
      harmonyNote: 'G, Am',
      chordsText: 'G · Am (po jednym takcie)',
      notes: concatNotes([
        chordBlock(0, 4, [43, 50, 55, 59, 62, 67]),   // G
        chordBlock(4, 4, [45, 52, 57, 60, 64, 69])    // Am
      ]),
      focus: 'voiceA',
      params: fullParams({
        octaves: 1, startnotes: 5, targetnotes: 5, evolvebars: 1, driftbars: 0,
        ashape: 7, agate: 70, brate: 4, bshape: 9, bgate: 200, boct: -1, accent: 14
      }),
      lead: 'Dwa akordy z późniejszego ogniwa Two. Głos A rysuje falę po sąsiednich stopniach, a B przytrzymuje najniższy dźwięk oktawę niżej.',
      watch: 'Wave używa czterech kroków: c−1, c, c+1, c. W G jest to D–G–B–G, w Am — E–A–C–A. Pod spodem Pedal gra długie G, potem A. Po dwóch taktach akord wraca, a proces płynnie zaczyna kolejny obieg.',
      why: 'W akordzie jest sześć dźwięków. Start = Target = 5 przy Octaves 1 zostawia pierwsze pięć stopni, a Wave wybiera z nich środek i sąsiadów.',
      variation: 'Ustaw Gate głosu A na 45%, aby odsłonić przestrzeń między nutami fali, albo spróbuj tych ustawień z akordami z Metamorphosis Five.'
    },
    {
      id: 'three', title: 'Block Etude', piece: 'Metamorphosis Three',
      subtitle: 'dosłowne otwarcie [D+F] ↔ A',
      bpm: 145, meter: '6/8', beatsPerBar: 3, loopBars: 2,
      material: 'Otwarcie utworu: trójdźwięk d-moll i naprzemienność bloków.',
      materialShort: 'trójdźwięk d-moll, 6/8',
      harmonyNote: 'd-moll: D, F, A',
      chordsText: 'D3–F3–A3 (trzymane 2 takty 6/8)',
      notes: chordBlock(0, 6, [50, 53, 57]),
      focus: 'voiceA',
      params: fullParams({
        octaves: 1, startnotes: 3, targetnotes: 3, evolvebars: 1, driftbars: 0,
        ashape: 11, agate: 55, brate: 4, bshape: 9, bgate: 200, bon: 0, boct: -1, accent: 12
      }),
      lead: 'Otwarcie Three to naprzemienność dwudźwięku [D+F] i pojedynczego A. Głos B jest tu wyłączony — całą fakturę niesie Block w głosie A.',
      watch: 'W 6/8 dolna rolka pokazuje na przemian parę [D3+F3] i pojedyncze A3, w ósemkach z Gate 55%. To dokładnie kształt [0+1] ↔ [2] dla trzech aktywnych stopni.',
      why: 'Otwarcie w nagraniu sięga niskiego D2. Urządzenie zawsze gra pierwsze A stopni drabiny, więc dla dosłownego [D+F] ↔ A wpisz triadę D3–F3–A3 (MIDI 50, 53, 57). Dla wariantu D-dur użyj [50, 54, 57] — wtedy para to [D+F♯].',
      variation: 'Włącz B z `1/2 Pedal`, Gate 100%, Octave −1, aby dodać bas D pod blokami. Dla D-dur użyj [50, 54, 57].'
    },
    {
      id: 'four', title: 'Block Chorus', piece: 'Metamorphosis Four',
      subtitle: 'dolna para ↔ górne trio, bas root–kwinta',
      bpm: 142, meter: '4/4', beatsPerBar: 4, loopBars: 4,
      material: 'Środkowa część utworu: trzy akordy w cztery takty.',
      materialShort: 'Cm przez dwa takty, potem Fm i Db',
      harmonyNote: 'Cm, Fm, Db',
      chordsText: 'Cm (2 takty) · Fm · Db',
      notes: concatNotes(GLASS_CHORDS_FOUR),
      focus: 'voiceA',
      params: fullParams({
        octaves: 2, startnotes: 6, targetnotes: 6, evolvebars: 1, driftbars: 0,
        ashape: 11, agate: 50, brate: 4, bshape: 10, bgate: 100, boct: -1, velocity: 92, accent: 14
      }),
      lead: 'Większa skala Blocka: przy Octaves 2 i A = 6 głos A naprzemiennie gra dolną parę i górne trio, a B dokłada bas root–kwinta oktawę niżej.',
      watch: 'W Cm dolny blok to [C+E♭], górny [C+E♭+G] w wyższej oktawie, a Fifth w B gra C–G oktawę niżej. Gdy w trzecim takcie pojawia się Fm, drabina zmienia wysokości, ale fazy i licznik taktów biegną dalej.',
      why: 'Te trzy akordy mają po sześć nut. Octaves 2 buduje z nich pełniejszą drabinę, a Start = Target = 6 nie uruchamia procesu addytywnego — zmiany akordu wynikają wyłącznie z klipu.',
      variation: 'Wyłącz B, aby usłyszeć sam Block, albo zwiększ Gate A do 80%, by bloki zachodziły na siebie.'
    },
    {
      id: 'five', title: 'Glass Finale', piece: 'Metamorphosis Five',
      subtitle: 'trzy oktawy, gęsty blok i triolowa kwinta',
      bpm: 120, meter: '4/4', beatsPerBar: 4, loopBars: 4,
      material: 'Cztery akordy z utworu Five, w gęstszej fakturze finałowej.',
      materialShort: 'cztery akordy, po jednym na takt',
      harmonyNote: 'Em, G, Cmaj7, C7',
      chordsText: 'Em · G · Cmaj7 · C7 (po jednym takcie)',
      notes: concatNotes(GLASS_CHORDS_ONE_FIVE),
      focus: 'output',
      params: fullParams({
        octaves: 3, startnotes: 8, targetnotes: 8, evolvebars: 1, driftbars: 4, driftsteps: 1,
        aratemode: 2, ashape: 11, agate: 60, brate: 3, bratemode: 1, bshape: 10, bgate: 80, boct: -1, velocity: 92, accent: 14
      }),
      lead: 'Finałowy przepis: trzy oktawy drabiny, osiem aktywnych stopni, Block z kropką i triolowa kwinta w głosie B.',
      watch: 'A gra `1/8. Block` z Gate 60% — dolna para kontra górne trio. B prowadzi `1/4T Fifth` oktawę niżej i co 4 takty dryfuje o jeden krok. To najgęstszy z pięciu przebiegów; zwróć uwagę na różne siatki A i B.',
      why: 'Przepis jest zbudowany pod większą drabinę (A = 8). Cztery zmieniające się akordy i Octaves 3 dają długą drabinę od niskich do wysokich rejestrów.',
      variation: 'Zwiększ Gate A do 75%, aby usłyszeć nakładanie się bloków, albo ustaw Drift Bars = 2, by przyspieszyć przesuwanie B.'
    }
  ];

  GLASS_RECIPES.forEach(function (r) {
    var uniq = Array.from(new Set(r.notes.map(function (n) { return n.pitch; }))).sort(function (a, b) { return a - b; });
    r.ladderLen = M.buildLadder(uniq, r.params.octaves).length;
  });

  function recipeSetup(r) {
    return { params: r.params, notes: r.notes, bpm: r.bpm, meter: r.meter, beatsPerBar: r.beatsPerBar, loopBars: r.loopBars };
  }

  function glassSteps(r) {
    return [
      {
        id: 'source', title: 'Skąd bierze się ten przebieg', kicker: 'Źródło',
        lead: 'Zaczynamy od utworu, z którego pochodzi materiał harmoniczny.',
        body: 'Ten przepis odnosi się do „' + r.piece + '” z albumu Philip Glass Solo Piano (1989). ' + r.material + ' Materiał harmoniczny: ' + r.harmonyNote + '.',
        html: '<div class="fact-grid">' +
          '<div><span>Utwór</span><b>' + r.piece + '</b></div>' +
          '<div><span>Tempo / metrum</span><b>' + r.bpm + ' BPM · ' + r.meter + '</b></div>' +
          '<div><span>Materiał</span><b>' + r.materialShort + '</b></div>' +
          '<div><span>Akordy</span><b>' + r.chordsText + '</b></div>' +
          '</div>' +
          '<p class="small-note">Dokumentacja działa w przeglądarce na zapisanych nutach i ustawieniach — nie odczytuje dysku ani nagrań.</p>',
        focus: null, apply: null
      },
      {
        id: 'chord', title: 'Wpisz akord do górnej rolki', kicker: 'Akord wejściowy',
        lead: 'Górna rolka to Twój klip wejściowy. Wstawiamy do niej ' + r.chordsText + '.',
        body: r.why,
        html: '<p>Kliknij <b>Wstaw akord</b>, aby wypełnić górną rolkę nutami i ustawić tempo ' + r.bpm + ' BPM oraz metrum ' + r.meter + '. Możesz potem dowolnie przesuwać, dodawać i usuwać nuty — dolna rolka przeliczy się od razu.</p>',
        focus: 'rolls', apply: 'recipe', applyLabel: 'Wstaw akord i metrum', setup: recipeSetup(r)
      },
      {
        id: 'params', title: 'Ustaw urządzenie', kicker: 'Parametry',
        lead: 'Ustaw parametry urządzenia dla tego przebiegu.',
        body: r.watch,
        html: '<p>Kliknij <b>Ustaw parametry</b>, aby ustawić wszystkie 22 wartości dla tego przepisu. Następnie obejrzyj podświetlony fragment urządzenia i sprawdź, za co odpowiada każda kontrolka.</p>' +
          '<p class="small-note">Możesz też ustawiać wartości ręcznie — po zmianie dowolnego parametru dolna rolka natychmiast pokaże nowy przebieg.</p>',
        focus: r.focus || 'voiceA', apply: 'params', applyLabel: 'Ustaw parametry', params: r.params
      },
      {
        id: 'play', title: 'Zagraj i porównaj rolki', kicker: 'Przebieg',
        lead: 'Posłuchaj, jak z akordu w górnej rolce powstaje ' + r.title.toLowerCase() + '.',
        body: r.watch,
        html: '<p>Naciśnij <b>Zagraj i porównaj</b>. Górna rolka pokaże trzymane akordy, a dolna wygenerowane nuty: żółte A i cyjanowe B. Podczas gry kliknij dowolną nutę w dolnej rolce, aby zobaczyć, z którego stopnia drabiny i kroku powstała.</p>' +
          '<p class="small-note">Pętla nie zeruje procesu. Po zatrzymaniu dolna rolka wraca do podglądu od pierwszego taktu.</p>',
        focus: 'rolls', apply: 'recipe+play', applyLabel: 'Zagraj i porównaj', setup: recipeSetup(r)
      },
      {
        id: 'live', title: 'Ten sam przebieg w Live', kicker: 'Praca w Live',
        lead: 'Przenieś przepis do Abletona i zapisz albo nagraj wynik.',
        body: 'Dodaj do ścieżki MIDI urządzenie `Metamorphosis`, a za nim instrument. Wgraj lub zagraj klip z akordem z kroku 2, ustaw parametry z kroku 3 i odtwórz klip. Chcesz zachować wygenerowany przebieg? Skieruj MIDI z urządzenia na drugą ścieżkę z instrumentem albo użyj Capture MIDI.',
        html: '<div class="fact-grid">' +
          '<div><span>Tempo</span><b>' + r.bpm + ' BPM</b></div>' +
          '<div><span>Metrum</span><b>' + r.meter + '</b></div>' +
          '<div><span>Akord</span><b>' + r.chordsText + '</b></div>' +
          '<div><span>Kształt</span><b>' + M.SHAPE_LABELS[r.params.ashape] + (r.params.bon ? ' + ' + M.SHAPE_LABELS[r.params.bshape] : '') + '</b></div>' +
          '</div>' +
          '<p>' + r.variation + '</p>' +
          '<p class="small-note">Wszystkie potrzebne nuty i ustawienia znajdziesz w krokach 2 i 3.</p>',
        focus: null, apply: null
      }
    ];
  }

  var GLASS_INTRO =
    '<p>Pięć przebiegów z albumu <i>Philip Glass Solo Piano</i> (1989): każdy bierze materiał harmoniczny z nagrania, ustawia urządzenie i pokazuje wynik w dwóch rolkach.</p>' +
    '<p>Wspólny mianownik: akord w górnej rolce, urządzenie `Metamorphosis` przed instrumentem i parametry dobrane do utworu. Tutaj ten sam proces dzieje się w przeglądarce.</p>';

  // Podstawy — krótki walkthrough po interfejsie.
  var BASICS_DEMO = {
    params: fullParams({ octaves: 2, startnotes: 2, targetnotes: 6, evolvebars: 2, driftbars: 2, driftsteps: 1, arate: 2, aratemode: 0, ashape: 0, agate: 75, brate: 2, bratemode: 0, bshape: 2, bgate: 70 }),
    notes: concatNotes(GLASS_CHORDS_ONE_FIVE),
    bpm: 120, meter: '4/4', beatsPerBar: 4, loopBars: 4
  };

  var WALKTHROUGHS = [
    {
      id: 'basics', kind: 'basics', title: 'Od akordu do przebiegu', short: 'Podstawy interfejsu', stepsCount: 5,
      intro: 'Poznaj urządzenie w pięciu krokach: akord, proces, głosy, odczyt rolli i odsłuch.',
      steps: [
        {
          id: 'chord', title: 'Narysuj albo wstaw akord', kicker: 'Krok 1 · Wejście',
          lead: 'Wszystko zaczyna się od nut trzymanych w górnej rolce.',
          body: 'Górna rolka to klip wejściowy. Kliknij i przeciągnij na pustym polu, aby narysować nutę, albo kliknij poniżej, aby wstawić cztery akordy użyte w demonstracjach. Dłuższe nuty trzymają się przez kilka taktów; zmiana akordu następuje, gdy jedne nuty się kończą, a inne zaczynają.',
          html: '<p>W urządzeniu akord jest budowany z wszystkich aktualnie trzymanych nut, a drabina powstaje z posortowanych wysokości akordu powtórzonych w kolejnych oktawach (Octaves).</p>',
          focus: 'rolls', apply: 'demo', applyLabel: 'Wstaw przykładowy akord', setup: BASICS_DEMO
        },
        {
          id: 'process', title: 'Ustaw proces: Start, Target, Evolve', kicker: 'Krok 2 · Proces',
          lead: 'Process decyduje, ile stopni drabiny jest aktywnych w danym takcie.',
          body: 'W przykładzie Start = 2, Target = 6 i Evolve = 2. Przez pierwsze dwa takty grają 2 stopnie, przez kolejne dwa 3, potem 4, 5 i wreszcie 6. Aktywne są zawsze pierwsze A stopni drabiny — dlatego dolna rolka z każdym taktem się zagęszcza.',
          html: '<p>W powiększonym widoku Process przeciągnij pokrętła w górę lub w dół. Dwuklik przywraca wartość domyślną, a strzałki na klawiaturze zmieniają ją o jeden.</p>',
          focus: 'process', apply: null
        },
        {
          id: 'voices', title: 'Poznaj głosy A i B', kicker: 'Krok 3 · Głosy',
          lead: 'A i B to dwa niezależne strumienie nut na tej samej drabinie.',
          body: 'W przykładzie A gra 1/8 Up, a B 1/8 UpDown z innym Gate. Możesz zmienić każdemu Rate, tryb Straight/Triplet/Dotted, kształt Shape, fazę, Gate i oktawę. Wyłączenie On natychmiast zwalnia nuty danego głosu.',
          html: '<p>Spróbuj zmienić Shape głosu B na Trill lub Block i patrz na dolną rolkę. Kształty Trill, Wave, Rock, Pedal i Fifth koncentrują się na wybranych stopniach drabiny, a Block gra kilka nut w jednym kroku.</p>',
          focus: 'voiceA', apply: null
        },
        {
          id: 'lcd', title: 'Odczytaj LCD i dolną rolkę', kicker: 'Krok 4 · Odczyt',
          lead: 'LCD pokazuje przebieg lub drabinę w skali dwóch taktów, a rolka — cały klip.',
          body: 'Panel LCD domyślnie otwiera Pattern: po lewej stronie playheada są nuty już zagrane, po prawej podgląd kolejnych kroków. Kliknij Ladder, aby zobaczyć drabinę akordu i znaczniki A/B. Żółty to głos A, cyjanowy B. W dolnym piano rollu najedź na nutę, aby zobaczyć jej pochodzenie: stopień drabiny, krok, fazę i velocity.',
          html: '<p>W stopce LCD zobaczysz `Run · BPM` oraz licznik cyklu: `intro k/pre` w czasie dochodzenia do Target, a potem `bar c/L` w powtarzalnym cyklu.</p>',
          focus: 'lcd', apply: null
        },
        {
          id: 'play', title: 'Zagraj i sprawdź, co słyszysz', kicker: 'Krok 5 · Odtwarzanie',
          lead: 'Uruchom klip i porównaj obie rolki w ruchu.',
          body: 'Play uruchamia odtwarzanie. Możesz włączyć dźwięk demo w pasku transportu, zmieniać parametry w trakcie gry i rysować nowe nuty — urządzenie od następnego kroku użyje nowego akordu lub ustawień, nie resetując fazy. Zatrzymanie zwalnia nuty i po 220 ms zeruje proces, jak w Live.',
          html: '<p>Kliknij <b>Zagraj</b>, a potem w dolnym rollu kliknij dowolną cyjanową nutę B w późniejszym takcie. Zobaczysz, jak faza B rośnie wraz z dryfem.</p>',
          focus: 'rolls', apply: 'demo+play', applyLabel: 'Wczytaj przykład i zagraj', setup: BASICS_DEMO
        }
      ]
    }
  ];

  GLASS_RECIPES.forEach(function (r) {
    WALKTHROUGHS.push({
      id: 'glass-' + r.id, kind: 'glass', recipeId: r.id, title: r.title + ' — ' + r.piece,
      short: r.title + ' · ' + r.piece, stepsCount: 5,
      intro: r.lead, recipe: r, steps: glassSteps(r)
    });
  });

  var RULES = [
    {
      id: 'start-stop', title: 'Start procesu i zbieranie akordu',
      text: 'Pierwszy Note On startuje proces po 25 ms — tyle czasu urządzenie ma na zebranie wszystkich nut akordu z tego samego ticku. Kanał wyjściowy to kanał pierwszego Note On, który uruchomił proces.'
    },
    {
      id: 'chord-change', title: 'Zmiana akordu w trakcie',
      text: 'Gdy akord się zmienia, proces nie resetuje się: nowy akord działa od następnego kroku. Faza, licznik taktów i dryf biegną dalej.'
    },
    {
      id: 'release', title: 'Puszczenie nut i tolerancja',
      text: 'Po puszczeniu wszystkich nut urządzenie czeka 220 ms. Jeśli w tym czasie wróci akord, proces trwa dalej. Po dłuższej przerwie wszystkie aktywne nuty są zwalniane, a stan czyszczony.'
    },
    {
      id: 'panic', title: 'Panic — CC 120 / CC 123',
      text: 'CC 120 (All Sound Off) i CC 123 (All Notes Off) natychmiast zwalniają wszystkie nuty, czyszczą akord i zatrzymują proces. W studiu robi to przycisk CC123 · Panic.'
    },
    {
      id: 'timing', title: 'Czas, tempo i metrum',
      text: 'Scheduler tyka co 4 ms, a tempo i metrum pochodzą z Live. Zmiana parametru działa od następnego kroku. Zmiana Rate lub Mode w trakcie może przeskoczyć krok, bo siatka jest liczona od startu procesu.'
    },
    {
      id: 'voice-off', title: 'Wyłączanie głosu',
      text: 'Wyłączenie On natychmiast zwalnia nuty tego głosu. Ustawienia głosu zostają zapamiętane. Gdy oba głosy są wyłączone, LCD pokazuje Voices off.'
    },
    {
      id: 'midi-range', title: 'Zakres MIDI i Block',
      text: 'Nuta po transpozycji poza zakres 0–127 jest pomijana pojedynczo. W Block wszystkie nuty kroku dostają Note On w tym samym ticku i mają wspólną długość z Gate; akcent trafia tylko do indeksu 0.'
    },
    {
      id: 'block-edges', title: 'Kształty — przypadki brzegowe',
      text: 'Dla A = 1 każdy kształt zwraca [0]. Dla A = 2 Trill, Wave, Rock i Fifth redukują się do 0, 1, a Block gra naprzemiennie [0] i [1]. Trill, Wave, Rock, Pedal i Fifth celowo pomijają część aktywnych stopni.'
    },
    {
      id: 'cycle', title: 'Cykl sekwencji',
      text: 'Po dojściu do Target przebieg powtarza się co L taktów. Pierwsze `pre` taktów to dojście Start→Target (LCD: intro k/pre), potem licznik pokazuje bar c/L. Długość cyklu wynika z okresów konturów, długości kroków, metrum i dryfu.'
    },
    {
      id: 'audio', title: 'Dźwięk w dokumentacji',
      text: 'Dźwięk demo jest syntezowany w przeglądarce (Web Audio) i domyślnie wyłączony. Urządzenie w Live wysyła wyłącznie MIDI; brzmienie zależy od instrumentu i łańcucha efektów na ścieżce.'
    },
    {
      id: 'sources', title: 'Źródła i ograniczenia analizy',
      text: 'Kształty 7–12 powstały z analizy pięciu transkrypcji z albumu Philip Glass Solo Piano. Transkrypcje mają rubato i pojedyncze ślady, więc statystyki są wskazaniem wzorca, a nie zapisem nutowym. Drabina pochodzi z akordu użytkownika, nie z nagrania.'
    }
  ];

  function shapeRows() {
    return M.SHAPE_LABELS.map(function (name, i) {
      var a4 = flat([0, 1, 2, 3].map(function (k) { return M.contourIndices(i, k, 4).map(function (n) { return String(n); }); })).join(' ');
      var a6 = flat([0, 1, 2, 3, 4, 5].map(function (k) { return M.contourIndices(i, k, 6).map(function (n) { return String(n); }); })).join(' ');
      return { id: i, name: name, a4: a4, a6: a6, desc: M.contourDescription(i), period: M.contourPeriod(i, 6) };
    });
  }

  var DATA = {
    info: INFO, views: VIEWS, recipes: GLASS_RECIPES,
    walkthroughs: WALKTHROUGHS, glassIntro: GLASS_INTRO, rules: RULES, shapeRows: shapeRows(),
    device: DEVICE, basicsDemo: BASICS_DEMO
  };
  DATA.recipeById = {};
  GLASS_RECIPES.forEach(function (r) { DATA.recipeById[r.id] = r; });
  DATA.viewById = {};
  VIEWS.forEach(function (v) { DATA.viewById[v.id] = v; });
  DATA.walkById = {};
  WALKTHROUGHS.forEach(function (w) { DATA.walkById[w.id] = w; });
  return DATA;
}));
