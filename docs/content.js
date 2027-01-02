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
    driftbars: ['Interwał dryfu fazy', 'Ustawia, co ile taktów głos B przesuwa offset o wartość Drift Steps: od 0 do 16. Wartość 0 wyłącza dryf fazy, a 1 przesuwa głos B co takt.'],
    driftsteps: ['Krok dryfu fazy', 'Określa, o ile kroków wzorca głos B przesuwa się przy każdym dryfie: od 1 do 8. Większa wartość mocniej rozsuwa głosy A i B.'],
    aon: ['Głos A', 'Włącza lub wyłącza głos A. Wyłączenie natychmiast zwalnia jego brzmiące nuty, a ustawienia głosu pozostają zapamiętane.'],
    arate: ['Długość kroku głosu A', 'Wybiera podstawową długość kroku głosu A: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny — prosty, triolowy lub z kropką — ustawia sąsiedni przełącznik A Rate Mode.'],
    aratemode: ['Tryb długości kroku głosu A', 'Wybiera wariant rytmiczny podstawowej długości kroku głosu A: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Na przykład 1/8 z trybem Triplet daje 1/8T.'],
    ashape: ['Kształt konturu głosu A', 'Wybiera kształt konturu głosu A: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Trill, Wave, Rock, Pedal i Fifth skupiają się na wybranych stopniach, a Block gra naprzemiennie dolną parę i górny blok (do 3 nut).'],
    aoffset: ['Przesunięcie wzorca głosu A', 'Przesuwa początek wzorca głosu A o wybraną liczbę kroków: od -8 do +8. Wartość 0 zaczyna kontur od pierwszego kroku, wartości dodatnie przesuwają go w przód, a ujemne w tył.'],
    agate: ['Długość nut głosu A', 'Ustawia długość nut głosu A jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).'],
    aoct: ['Transpozycja oktawowa głosu A', 'Przesuwa głos A w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.'],
    bon: ['Głos B', 'Włącza lub wyłącza głos B, czyli głos fazowy. Wyłączenie natychmiast zwalnia jego nuty, a ustawienia głosu pozostają zapamiętane.'],
    brate: ['Długość kroku głosu B', 'Wybiera podstawową długość kroku głosu B: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny ustawia sąsiedni przełącznik B Rate Mode, niezależnie od głosu A.'],
    bratemode: ['Tryb długości kroku głosu B', 'Wybiera wariant rytmiczny podstawowej długości kroku głosu B: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Różne tryby głosów A i B tworzą polirytmię.'],
    bshape: ['Kształt konturu głosu B', 'Wybiera kształt konturu głosu B: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Kształt działa na tej samej drabinie co głos A, ale z własnym offsetem; Block może grać kilka nut w jednym kroku.'],
    boffset: ['Początkowe przesunięcie głosu B', 'Ustawia początkowe przesunięcie wzorca głosu B w krokach: od -8 do +8. Do tej wartości co Drift Bars taktów dodawany jest dryf fazy.'],
    bgate: ['Długość nut głosu B', 'Ustawia długość nut głosu B jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).'],
    boct: ['Transpozycja oktawowa głosu B', 'Przesuwa głos B w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.'],
    velocity: ['Bazowe velocity nut', 'Ustawia podstawowe velocity generowanych nut: od 1 do 127. Do tej wartości dodawany jest Accent, gdy nuta wypada na pierwszym stopniu drabiny.'],
    accent: ['Akcent pierwszego stopnia', 'Ustawia wartość dodawaną do velocity, gdy grany jest pierwszy stopień drabiny: od 0 do 40. Wartość 0 wyłącza akcentowanie.'],
    hold: ['Podtrzymanie akordu', 'Włącza podtrzymanie: po puszczeniu klawiszy arpeggio gra dalej zapamiętany akord. Kolejny klawisz po puszczeniu wszystkich nut zastępuje akord, a gdy trzymasz jakiś klawisz, nowe nuty dodają się, a powtórzone usuwają.'],
    groove: ['Wybór szablonu groove\'u', 'Wybiera szablon rytmiczny z biblioteki Grooves From Mars albo Off. Szablon przesuwa czasy nut i może modyfikować velocity; działa globalnie na oba głosy.'],
    grooveamount: ['Siła groove\'u', 'Skaluje odchyłki czasowe, random i velocity z szablonu: 0% wyłącza efekt, 100% gra go w pełni, a wartości do 200% mocniej przesuwają nuty.'],
    groovequantize: ['Kwantyzacja przed groove\'em', 'Ściąga nuty do najbliższego slotu siatki Base, zanim zadziała szablon: 0% zostawia oryginalny rytm, a 100% całkowicie kwantyzuje do wybranej siatki.'],
    groovevelocity: ['Wpływ velocity szablonu', 'Określa, jak mocno profil velocity szablonu zmienia głośność nut: wartości dodatnie wzmacniają akcenty, ujemne je odwracają, a 0% wyłącza wpływ.'],
    grooverandom: ['Humanizacja rytmu', 'Dodaje deterministyczne losowe odchylenie czasowe każdemu krokowi, do połowy kroku Base przy 100%. Wartość 0% gra idealnie równo, a podgląd zgadza się z playbackiem.'],
    groovebase: ['Siatka odniesienia groove\'u', 'Wybiera siatkę, względem której liczony jest szablon i kwantyzacja: Auto używa naturalnej siatki szablonu (1/8 lub 1/16), a pozostałe opcje wymuszają 1/4, 1/8, 1/16 lub 1/32.']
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
      octaves: [248, 8, 55, 47], startnotes: [323, 8, 55, 47], targetnotes: [398, 8, 55, 47],
      evolvebars: [473, 8, 55, 47], driftbars: [548, 8, 55, 47], driftsteps: [623, 8, 55, 47],
      velocity: [698, 8, 55, 47],
      aoffset: [579, 60, 48, 47], agate: [642, 60, 48, 47], aoct: [705, 60, 48, 47],
      boffset: [579, 112, 48, 47], bgate: [642, 112, 48, 47], boct: [705, 112, 48, 47],
      accent: [697, 94, 56, 58],
      grooveamount: [248, 94, 56, 58], groovequantize: [360, 94, 56, 58],
      groovevelocity: [472, 94, 56, 58], grooverandom: [584, 94, 56, 58]
    },
    menus: {
      arate: [310, 77, 52, 20], ashape: [500, 77, 64, 20],
      brate: [310, 129, 52, 20], bshape: [500, 129, 64, 20],
      groove: [248, 30, 284, 22]
    },
    tabs: {
      aratemode: [377, 77, 108, 20], bratemode: [377, 129, 108, 20],
      groovebase: [547, 30, 135, 22]
    },
    toggles: {
      aon: [273, 76, 22, 22], bon: [273, 128, 22, 22], hold: [697, 30, 56, 22]
    },
    viewTabs: { pattern: [16, 14, 58, 18], ladder: [80, 14, 54, 18], playstyle: [140, 14, 72, 18] },
    captions: [
      [248, 79, 10, 16], [310, 61, 52, 14], [377, 61, 108, 14], [500, 61, 64, 14],
      [248, 131, 10, 16], [310, 113, 52, 14], [377, 113, 108, 14], [500, 113, 64, 14]
    ],
    playstyleCaptions: [[248, 12, 284, 15], [547, 12, 135, 14]],
    separators: { h: [[248, 58, 505, 2], [248, 110, 505, 2], [248, 162, 505, 2]], playstyle: [248, 70, 505, 1], v: [687, 8, 2, 47] },
    bars: { a: { full: [243, 61, 1, 45], half: [[242, 61, 1, 45], [244, 61, 1, 45]] }, b: { full: [243, 113, 1, 45], half: [[242, 113, 1, 45], [244, 113, 1, 45]] } }
  };

  var VIEWS = [
    {
      id: 'lcd', num: 1, title: 'Well LCD', short: 'Pattern / Ladder / Playstyle',
      region: [8, 8, 228, 152], zoomable: true,
      info: 'Panel urządzenia: przebieg nut w czasie, drabina akordu albo widok Playstyle z wykresem groove\'u.',
      lead: 'Trzy widoki tego samego panelu: Pattern pokazuje historię i podgląd przebiegu, Ladder — stopnie akordu i ostatnio zagrane nuty A/B, a Playstyle — odchyłki czasowe wybranego szablonu. Domyślnie otwarty jest Pattern.',
      body: 'Pattern rysuje okno 1 taktu: w trakcie gry lewa połowa to historia zagranych nut z ostatniego pół taktu, a prawa — podgląd nadchodzącego pół taktu. Po zatrzymaniu widać podgląd pierwszego taktu. Ladder buduje wizualną drabinę z trzymanego akordu (akord × Octaves). Jasne kafle to aktywne stopnie, ciemne — nieaktywne; żółty znacznik pod kaflem należy do głosu A, cyjanowy nad kaflem do B. Playstyle pokazuje neutralny wykres odchyłek czasowych szablonu w jego pętli (w górę — nuta później, w dół — wcześniej) i przełącza prawą stronę panelu na kontrolki Hold, Accent oraz groove\'u. W stopce zobaczysz Idle albo Run · BPM oraz licznik intro k/pre lub bar c/L.',
      tips: [
        'Kliknij zakładkę Pattern, Ladder albo Playstyle również w powiększeniu LCD.',
        'W trybie podglądu (po zatrzymaniu) LCD pokazuje symulowany akord z pozycji playheada; w Live akord jest trzymany tylko wtedy, gdy gra klip.',
        'Block rysuje kilka nut w tej samej kolumnie — to jeden krok, nie kilka kolejnych.',
        'Hold na stronie Playstyle podtrzymuje akord po puszczeniu klawiszy; wyłączenie Hold zatrzymuje zapamiętany przebieg.'
      ],
      controls: []
    },
    {
      id: 'process', num: 2, title: 'Process', short: 'Start → Target',
      region: [248, 8, 280, 47], zoomable: true,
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
      region: [548, 8, 130, 47], zoomable: true,
      info: 'Przesuwanie głosu B względem A co Drift Bars taktów.',
      lead: 'Głos B może powoli odjeżdżać od A: co określoną liczbę taktów jego wzorzec przesuwa się o Drift Steps kroków.',
      body: 'Dryf zmienia tylko offset głosu B. Gdy Drift Bars = 0, dryf jest wyłączony. Przy wartości 1 i Drift Steps 1 głos B przesuwa się o jeden krok po każdym takcie. Efektywny offset głosu B to B Offset + floor(bar / Drift Bars) × Drift Steps.',
      formula: 'offset(B, bar) = B Offset + floor(bar / Drift Bars) × Drift Steps',
      tips: [
        'Dryf nie resetuje się przy pętli klipu — liczy się od startu procesu.',
        'Dla Drift Steps równego wielokrotności okresu konturu B dryf jest niewidoczny.',
        'W dolnym piano rollu cyjanowe nuty B przesuwają się względem żółtych A.'
      ],
      controls: ['driftbars', 'driftsteps']
    },
    {
      id: 'output', num: 4, title: 'Output', short: 'Velocity',
      region: [698, 8, 55, 47], zoomable: true,
      info: 'Głośność nut: bazowe Velocity.',
      lead: 'Velocity ustala bazową siłę nut. Accent na stronie Playstyle dodaje wartość, gdy grany jest stopień 0 drabiny.',
      body: 'Każda nuta dostaje velocity równe Velocity. Akcentowanie pierwszego stopnia drabiny ustawisz kontrolką Accent na stronie Playstyle; w Block akcentowany jest tylko stopień 0, a pozostałe nuty bloku grają z bazowym velocity.',
      tips: [
        'Accent = 0 (strona Playstyle) wyłącza akcentowanie.',
        'W dolnym piano rollu jaśniejszy początek nuty oznacza akcent, a większa jasność — wyższe velocity.'
      ],
      controls: ['velocity']
    },
    {
      id: 'voiceA', num: 5, title: 'Voice A', short: 'głos kotwicy',
      region: [241, 60, 512, 47], zoomable: true,
      info: 'Pierwszy głos: włącznik, Rate, tryb, Shape, Offset, Gate i Octave.',
      lead: 'Głos A to zwykle stabilna warstwa wzorca. Ma własny rytm, kształt konturu, offset, długość nut i transpozycję.',
      body: 'Rate wybiera bazę rytmu, a sąsiedni przełącznik Mode — Straight, Triplet lub Dotted. Shape decyduje, które stopnie drabiny są grane w kolejnych krokach. Offset przesuwa początek wzorca w przód lub w tył (od -8 do +8 kroków), Gate wydłuża lub skraca nuty (procent kroku), a Octave transponuje cały głos.',
      tips: [
        'Trill, Wave, Rock, Pedal i Fifth używają tylko wybranych stopni drabiny.',
        'Block gra wielodźwięki: parę dolną na zmianę z górnym blokiem do 3 nut.',
        'Wyłączenie On natychmiast zwalnia nuty A; ustawienia zostają zapamiętane.'
      ],
      controls: ['aon', 'arate', 'aratemode', 'ashape', 'aoffset', 'agate', 'aoct']
    },
    {
      id: 'voiceB', num: 6, title: 'Voice B', short: 'głos fazowy',
      region: [241, 112, 512, 47], zoomable: true,
      info: 'Drugi głos: niezależny rytm, kształt i offset, z możliwością dryfu.',
      lead: 'Głos B korzysta z tej samej drabiny co A, ale może mieć własny kontur, rytm, Gate i oktawę. Dryf fazy działa właśnie na niego.',
      body: 'Dzięki niezależnym ustawieniom A i B mogą tworzyć kanon (ten sam kontur w innym czasie), polirytmię (różne Rate/Mode) albo warstwę basową (wolny Pedal z Octave −1). B Offset to początkowe przesunięcie wzorca; do niego dochodzi dryf liczony co Drift Bars taktów.',
      tips: [
        'Kanon fazowy: A i B grają ten sam kształt, a dryf B co takt tworzy przesunięcie.',
        'Pedal z Gate 200% i Octave −1 daje długi bas pod trillem lub falą głosu A.',
        'Przy wyłączonym B dolna rolka pokazuje tylko żółte nuty A, a proces nadal liczy takty.'
      ],
      controls: ['bon', 'brate', 'bratemode', 'bshape', 'boffset', 'bgate', 'boct']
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
        'Kliknij nutę w dolnej rolce, aby zobaczyć, z którego kroku, stopnia i offsetu powstała.'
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
    },
    {
      id: 'playstyle', num: 9, title: 'Playstyle', short: 'Hold · Accent · groove', zoomable: true,
      region: [248, 8, 505, 152],
      info: 'Playstyle: Hold, Accent oraz groove — szablon rytmiczny, siła, kwantyzacja, velocity, humanizacja i siatka.',
      lead: 'Strona Playstyle (zakładka Playstyle w LCD) zbiera kontrolki charakteru gry: Hold podtrzymuje akord, Accent podbija pierwszy stopień drabiny, a Groove nakłada na oba głosy rytmiczne czucie z biblioteki Grooves From Mars — 36 szablonów z 11 maszyn.',
      body: 'Hold (Off/On) podtrzymuje zagrany akord po puszczeniu klawiszy. Accent (0–40) dodaje wartość do velocity, gdy grany jest pierwszy stopień drabiny; 0 wyłącza akcentowanie. Groove wybiera szablon (Off wyłącza efekt), Amount skaluje odchyłki czasowe, random i velocity (0–200%), Quantize ściąga nuty do najbliższego slotu siatki Base przed groove\'em, Velocity wzmacnia lub odwraca profil velocity szablonu (−100…+100%), a Random dodaje deterministyczną humanizację do połowy kroku Base. Base = Auto używa naturalnej siatki szablonu; ręcznie można wymusić 1/4, 1/8, 1/16 lub 1/32. Groove działa globalnie na A i B, a pętla szablonu jest wliczana w cykl licznika bar c/L.',
      formula: 'onset = onset + Quantize·(anchor − onset) + Amount·offset(anchor) + Random\nanchor = najbliższy slot siatki Base; offset liczony z pętli szablonu (16 beatów)',
      tips: [
        'Przy Amount 0% szablon nie przesuwa nut; Quantize nadal działa, jeśli jest większy od zera.',
        'Swing 16-stkowy nie zmienia nut na siatce 1/8 — wybierz nuty 1/16 albo ustaw Base na 1/16.',
        'Szablony CR-78 16 Vel mają profil velocity; ustaw Velocity powyżej 0%, aby go usłyszeć.',
        'Accent działa tylko na pierwszym stopniu drabiny; w Block pozostałe nuty bloku grają bez niego.',
        'Random jest deterministyczny: podgląd w Pattern i dźwięk zgadzają się, a każdy cykl ma inne drobne odchylenia.'
      ],
      controls: ['hold', 'accent', 'groove', 'grooveamount', 'groovequantize', 'groovevelocity', 'grooverandom', 'groovebase']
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
        html: '<p>Kliknij <b>Ustaw parametry</b>, aby ustawić wszystkie 23 wartości dla tego przepisu. Następnie obejrzyj podświetlony fragment urządzenia i sprawdź, za co odpowiada każda kontrolka.</p>' +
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

  // Sekcja B: Einstein on the Beach — Knee Play 2.
  // Pięć czteronutowych drabin i "teleskopowe" komórki arpeggio 6→4→3→2→1→2→3→4→6.
  var SHAPE_UP = M.SHAPE_LABELS.indexOf('Up');
  var SHAPE_UPDOWN = M.SHAPE_LABELS.indexOf('UpDown');

  var BEACH_CHORD_DEFS = [
    { label: 'C4–F4–A♭4–C5', pitches: [60, 65, 68, 72] },
    { label: 'C♯4–F4–A♭4–C♯5', pitches: [61, 65, 68, 73] },
    { label: 'C♯4–E4–A4–C♯5', pitches: [61, 64, 69, 73] },
    { label: 'D♯4–F♯4–A4–B4', pitches: [63, 66, 69, 71] },
    { label: 'B3–E4–G♯4–B4', pitches: [59, 64, 68, 71] }
  ];
  var BEACH_CHORD_BEATS = 4;
  var BEACH_CHORDS = concatNotes(BEACH_CHORD_DEFS.map(function (c, i) {
    return chordBlock(i * BEACH_CHORD_BEATS, BEACH_CHORD_BEATS, c.pitches);
  }));
  var BEACH_CHORD_TEXT = BEACH_CHORD_DEFS.map(function (c) { return c.label; }).join(' · ');

  var BEACH_BASE_PARAMS = fullParams({
    octaves: 1, startnotes: 4, targetnotes: 4, evolvebars: 1, driftbars: 0, driftsteps: 1,
    aon: 1, arate: 2, aratemode: 1, ashape: SHAPE_UPDOWN, aoffset: 0, agate: 90, aoct: 0,
    bon: 0, brate: 1, bratemode: 0, bshape: 2, boffset: 0, bgate: 55, boct: 0,
    velocity: 108, accent: 6
  });

  var BEACH_SETUP = {
    params: BEACH_BASE_PARAMS,
    notes: BEACH_CHORDS,
    bpm: 152, meter: '4/4', beatsPerBar: 4, loopBars: 5
  };

  function beachStage(id, label, shape, target, cell) {
    return { id: id, label: label, shape: shape, shapeName: M.SHAPE_LABELS[shape], target: target, cell: cell };
  }

  var TELESCOPING_STAGES = [
    beachStage('six-a', '6 nut', SHAPE_UPDOWN, 4, [0, 1, 2, 3, 2, 1]),
    beachStage('four-a', '4 nuty', SHAPE_UP, 4, [0, 1, 2, 3]),
    beachStage('three-a', '3 nuty', SHAPE_UP, 3, [0, 1, 2]),
    beachStage('two-a', '2 nuty', SHAPE_UP, 2, [0, 1]),
    beachStage('one', '1 nuta', SHAPE_UP, 1, [0]),
    beachStage('two-b', '2 nuty', SHAPE_UP, 2, [0, 1]),
    beachStage('three-b', '3 nuty', SHAPE_UP, 3, [0, 1, 2]),
    beachStage('four-b', '4 nuty', SHAPE_UP, 4, [0, 1, 2, 3]),
    beachStage('six-b', '6 nut', SHAPE_UPDOWN, 4, [0, 1, 2, 3, 2, 1])
  ];

  var TELESCOPING_DEMO = {
    params: BEACH_BASE_PARAMS,
    notes: BEACH_CHORDS,
    bpm: 152, meter: '4/4', beatsPerBar: 4, loopBars: 5,
    stages: TELESCOPING_STAGES
  };

  var TELESCOPING_SEQUENCE_TEXT = TELESCOPING_STAGES.map(function (s) {
    return s.label + ' (' + s.shapeName + ', A = ' + s.target + ')';
  }).join(' → ');

  function onTheBeachSteps() {
    return [
      {
        id: 'source', title: 'Pięć drabin z sekcji B', kicker: 'Źródło',
        lead: 'Sekcja B „Knee Play 2” opiera się na pięciu czteronutowych drabinach arpeggio, powtarzanych w stałym cyklu.',
        body: 'Analiza transkrypcji smyczków pokazała, że w sekcjach B1 i B2 1515 z 1734 nut (87%) należy do prostych, powtarzalnych komórek. Pięć drabin to: ' + BEACH_CHORD_TEXT + '. Każda z nich jest pełnym arpeggio tam i z powrotem w pulsie 1/8T przy 152 BPM.',
        html: '<div class="fact-grid">' +
          '<div><span>Utwór</span><b>Knee Play 2 · sekcja B</b></div>' +
          '<div><span>Materiał</span><b>5 czteronutowych drabin</b></div>' +
          '<div><span>Siatka</span><b>152 BPM · 1/8T</b></div>' +
          '<div><span>Obieg</span><b>5 akordów · 5 taktów 4/4</b></div>' +
          '</div>' +
          '<p class="small-note">To skrót laboratoryjny: w nagraniu każda drabina jest powtarzana dłużej, a tempo delikatnie faluje. Dokumentacja używa jednego taktu na akord, czyli dwóch pełnych komórek UpDown, żeby cykl był czytelny.</p>',
        focus: null, apply: null
      },
      {
        id: 'chords', title: 'Wpisz pięć czteronutowych drabin', kicker: 'Akord wejściowy',
        lead: 'Każdy akord to komplet czterech stopni drabiny: pryma, tercja, kwinta i górna oktawa.',
        body: 'W górnej rolce układamy pięć bloków po cztery nuty. Każdy blok trwa 4 beaty, czyli 12 kroków 1/8T — dwa pełne okresy UpDown dla A = 4 (6 + 6 kroków). Kolejne akordy przechodzą bez resetowania fazy, bo długość bloku jest wielokrotnością okresów wszystkich konturów używanych w „Telescoping”: 6, 4, 3, 2 i 1.',
        html: '<p>Kliknij <b>Wstaw pięć drabin</b>, aby wpisać akordy i ustawić 152 BPM, metrum 4/4 oraz pętlę 5 taktów (20 beatów). Kolejność: ' + BEACH_CHORD_TEXT + '.</p>',
        focus: 'rolls', apply: 'recipe', applyLabel: 'Wstaw pięć drabin', setup: BEACH_SETUP
      },
      {
        id: 'params', title: 'Ustaw pełną komórkę 6 nut', kicker: 'Parametry',
        lead: 'Przy Octaves 1 czteronutowy akord daje drabinę o długości 4, a UpDown dla A = 4 gra pełne wejście i powrót.',
        body: 'Kształt UpDown dla A = 4 odwiedza stopnie 0, 1, 2, 3, 2, 1. Głos B jest wyłączony, bo partia jest monofoniczna. Gate 90% przy kroku 1/8T (131,6 ms przy 152 BPM) daje nuty o długości ok. 118 ms, blisko transkrypcji. Velocity 108 i Accent 6 dają wyrównane, lekko akcentowane arpeggio.',
        html: '<p>Kliknij <b>Ustaw parametry</b>, a potem sprawdź w powiększonym widoku Voice A kształt <b>UpDown</b>, tryb <b>Triplet</b> i <b>Gate 90%</b>. W widoku Process zobaczysz Start = Target = 4, czyli brak procesu addytywnego — zmiany wynikają wyłącznie z klipu akordów.</p>',
        focus: 'voiceA', apply: 'params', applyLabel: 'Ustaw parametry', params: BEACH_BASE_PARAMS
      },
      {
        id: 'play', title: 'Zagraj i porównaj drabiny', kicker: 'Przebieg',
        lead: 'Posłuchaj, jak pięć akordów daje pięć kolejnych komórek 0,1,2,3,2,1.',
        body: 'Na obieg pętli przypada 60 nut: pięć drabin po dwanaście nut, czyli po dwa przebiegi komórki 0,1,2,3,2,1 na każdy akord. Pierwsza komórka to C4–F4–A♭4–C5–A♭4–F4, druga C♯4–F4–A♭4–C♯5–A♭4–F4, trzecia C♯4–E4–A4–C♯5–A4–E4, czwarta D♯4–F♯4–A4–B4–A4–F♯4, piąta B3–E4–G♯4–B4–G♯4–E4.',
        html: '<p>Naciśnij <b>Zagraj i porównaj</b>. W dolnym rollu kliknij dowolną nutę, aby zobaczyć jej stopień drabiny i krok. Pętla powtarza pięć drabin bez zerowania procesu.</p>',
        focus: 'rolls', apply: 'recipe+play', applyLabel: 'Zagraj i porównaj', setup: BEACH_SETUP
      },
      {
        id: 'live', title: 'Ten sam cykl w Live', kicker: 'Praca w Live',
        lead: 'Przenieś pięć drabin do Abletona jako klip akordowy i zostaw urządzeniu resztę.',
        body: 'Dodaj Metamorphosis na ścieżkę MIDI przed instrumentem. Wgraj klip z pięcioma czteronutowymi akordami (każdy po 4 beaty, czyli po jednym takcie 4/4), ustaw 152 BPM i 1/8T. Włącz tylko głos A, wyłącz B, ustaw Octaves 1, Start = Target = 4, Shape UpDown i Gate 90%. W oryginalnej sekcji B każda drabina jest powtarzana kilka razy, zanim pojawi się następna — wydłuż odpowiednio nuty w klipie.',
        html: '<div class="fact-grid">' +
          '<div><span>Tempo</span><b>152 BPM</b></div>' +
          '<div><span>Rytm</span><b>1/8T · Gate 90%</b></div>' +
          '<div><span>Drabiny</span><b>' + BEACH_CHORD_TEXT + '</b></div>' +
          '<div><span>Kształt</span><b>UpDown · A = 4</b></div>' +
          '</div>' +
          '<p>Gdy zmniejszysz Target i zmienisz Shape na Up, ta sama pętla zmieni się w zwijającą i rosnącą komórkę. Zobacz walkthrough <b>Telescoping</b>.</p>',
        focus: null, apply: null
      }
    ];
  }

  function telescopingSteps() {
    return [
      {
        id: 'source', title: 'Komórka, która się zwija i rośnie', kicker: 'Źródło',
        lead: 'Ta sama pięciodrabinowa pętla, ale komórka arpeggio kurczy się z sześciu nut do jednej i z powrotem rośnie.',
        body: 'W sekcji B „Knee Play 2” po sobie następują komórki 6, 4, 3, 2 i 1 nut, a potem 2, 3, 4 i 6. To ten sam materiał harmoniczny co w „On the Beach”, tylko z inną liczbą aktywnych stopni i innym konturem. W nagraniu każdy etap trwa kilka sekund i składa się z całych cykli pięciu drabin.',
        html: '<div class="fact-grid">' +
          '<div><span>Materiał</span><b>te same 5 drabin</b></div>' +
          '<div><span>Zwinięcie</span><b>6 → 4 → 3 → 2 → 1</b></div>' +
          '<div><span>Rozwinięcie</span><b>2 → 3 → 4 → 6</b></div>' +
          '<div><span>Sterowanie</span><b>Shape + Start/Target</b></div>' +
          '</div>' +
          '<p class="small-note">W demonstracji każdy etap trwa jeden obieg pętli (5 taktów 4/4 = 20 beatów, ok. 8 s przy 152 BPM), a cały cykl ok. 71 s. W oryginale etapy są dłuższe, a powtórzeń jest więcej.</p>',
        focus: null, apply: null
      },
      {
        id: 'chords', title: 'Ta sama pętla pięciu drabin', kicker: 'Akord wejściowy',
        lead: 'Materiał harmoniczny się nie zmienia — zmienia się tylko sposób, w jaki urządzenie przechodzi po drabinie.',
        body: 'Klip wejściowy to znowu pięć bloków po cztery nuty, każdy po 4 beaty, w pętli 5 taktów 4/4. Dzięki temu wszystkie etapy ćwiczenia grają te same drabiny: ' + BEACH_CHORD_TEXT + '.',
        html: '<p>Kliknij <b>Wstaw pięć drabin</b>, aby ustawić akordy, 152 BPM, metrum 4/4 i pętlę 5 taktów.</p>',
        focus: 'rolls', apply: 'recipe', applyLabel: 'Wstaw pięć drabin', setup: BEACH_SETUP
      },
      {
        id: 'params', title: 'Start: pełna komórka 6 nut', kicker: 'Parametry',
        lead: 'Zaczynamy od najdłuższej komórki: UpDown dla A = 4 gra 0, 1, 2, 3, 2, 1.',
        body: 'Parametry bazowe są takie same jak w „On the Beach”: tylko głos A, 1/8T, Gate 90%, Octaves 1, Start = Target = 4. W kolejnym kroku Start, Target i Shape będą zmieniać się automatycznie przy granicach obiegu, więc nie musisz ich przestawiać ręcznie.',
        html: '<p>Kliknij <b>Ustaw parametry</b> i sprawdź w widoku Voice A, że wybrany jest UpDown, a w Process — Start = Target = 4.</p>',
        focus: 'voiceA', apply: 'params', applyLabel: 'Ustaw parametry', params: BEACH_BASE_PARAMS
      },
      {
        id: 'telescope', title: 'Zwijanie i rozwijanie komórki', kicker: 'Cykl',
        lead: 'Jeden klik uruchamia dziewięcioobiegowy cykl: 6 → 4 → 3 → 2 → 1 → 2 → 3 → 4 → 6.',
        body: 'Przy każdej granicy obiegu zmieniamy Shape oraz Start i Target (oba na tę samą wartość, żeby zmiana działała od razu, bez czekania na proces addytywny). Gdy Shape to Up, malejąca liczba aktywnych stopni skraca komórkę: 4 nuty to 0,1,2,3, 3 nuty to 0,1,2, 2 nuty to 0,1, a 1 nuta to powtarzane 0. Potem ten sam mechanizm w drugą stronę przywraca pełne arpeggio. To dokładnie zachowanie sekcji B, bez dodawania nowego trybu do urządzenia.',
        html: '<p>Kliknij <b>Zagraj cykl 6→4→3→2→1→2→3→4→6</b>. Odtwarzanie wystartuje od pełnej komórki, a przy granicach obiegów będą zmieniać się Start, Target i Shape. Zatrzymaj przyciskiem Stop lub CC123 · Panic.</p>' +
          '<p class="small-note">Kolejne etapy: ' + TELESCOPING_SEQUENCE_TEXT + '.</p>',
        focus: 'rolls', apply: 'telescope', applyLabel: 'Zagraj cykl 6→4→3→2→1→2→3→4→6', setup: TELESCOPING_DEMO
      },
      {
        id: 'live', title: 'Telescoping w Live', kicker: 'Praca w Live',
        lead: 'W Live ten cykl robi się automatyzacją dwóch parametrów urządzenia.',
        body: 'Ustaw klip z pięcioma drabinami i parametry bazowe (1/8T, Gate 90%, Octaves 1, tylko A). Na ścieżce urządzenia nagraj automatyzację Start i Target (oba parametry na tę samą wartość: 4 → 3 → 2 → 1 → 2 → 3 → 4) oraz A Shape: UpDown na początku i końcu, Up w środku. Przełączaj wartości przy granicach fraz. W oryginalnej sekcji B każdy etap obejmuje wiele powtórzeń pięciu drabin; skróć lub wydłuż automatyzację według potrzeb.',
        html: '<div class="fact-grid">' +
          '<div><span>Cykl</span><b>6 → 4 → 3 → 2 → 1 → 2 → 3 → 4 → 6</b></div>' +
          '<div><span>Start = Target</span><b>4 → 3 → 2 → 1 → 2 → 3 → 4</b></div>' +
          '<div><span>Shape</span><b>UpDown → Up → UpDown</b></div>' +
          '<div><span>Rytm / pętla</span><b>1/8T · Gate 90% · 5 taktów 4/4</b></div>' +
          '</div>' +
          '<p class="small-note">Kolejne etapy: ' + TELESCOPING_SEQUENCE_TEXT + '.</p>',
        focus: null, apply: null
      }
    ];
  }

  var BEACH_INTRO = 'Dwa walkthroughy z sekcji B „Knee Play 2” (Einstein on the Beach): pięć czteronutowych drabin oraz teleskopowe zwijanie i rozwijanie komórki arpeggio.';

  var BEACH_WALKS = [
    {
      id: 'beach-on-the-beach', kind: 'beach', title: 'On the Beach',
      short: 'On the Beach · Knee Play 2', piece: 'Knee Play 2 · sekcja B',
      subtitle: 'pięć czteronutowych drabin w cyklu', tag: '5 drabin',
      bpm: 152, meter: '4/4', stepsCount: 5, views: ['rolls', 'process', 'voiceA'],
      intro: 'Pięć czteronutowych drabin arpeggio powtarzanych w cyklu: C–F–A♭–C, C♯–F–A♭–C♯, C♯–E–A–C♯, D♯–F♯–A–B, B–E–G♯–B.',
      steps: onTheBeachSteps()
    },
    {
      id: 'beach-telescoping', kind: 'beach', title: 'Telescoping',
      short: 'Telescoping · Knee Play 2', piece: 'Knee Play 2 · sekcja B',
      subtitle: 'zwijanie i rozwijanie komórki 6→4→3→2→1→2→3→4→6', tag: 'teleskop',
      bpm: 152, meter: '4/4', stepsCount: 5, views: ['rolls', 'process', 'voiceA'],
      intro: 'Ta sama pięciodrabinowa pętla, na której komórka arpeggio zwija się z 6 nut do 1 i z powrotem rośnie.',
      steps: telescopingSteps()
    }
  ];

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
          body: 'W przykładzie A gra 1/8 Up, a B 1/8 UpDown z innym Gate. Możesz zmienić każdemu Rate, tryb Straight/Triplet/Dotted, kształt Shape, Offset, Gate i oktawę. Wyłączenie On natychmiast zwalnia nuty danego głosu.',
          html: '<p>Spróbuj zmienić Shape głosu B na Trill lub Block i patrz na dolną rolkę. Kształty Trill, Wave, Rock, Pedal i Fifth koncentrują się na wybranych stopniach drabiny, a Block gra kilka nut w jednym kroku.</p>',
          focus: 'voiceA', apply: null
        },
        {
          id: 'lcd', title: 'Odczytaj LCD i dolną rolkę', kicker: 'Krok 4 · Odczyt',
          lead: 'LCD pokazuje przebieg lub drabinę w skali jednego taktu, a rolka — cały klip.',
          body: 'Panel LCD domyślnie otwiera Pattern: po lewej stronie playheada są nuty już zagrane, po prawej podgląd kolejnych kroków. Kliknij Ladder, aby zobaczyć drabinę akordu i znaczniki A/B. Żółty to głos A, cyjanowy B. W dolnym piano rollu najedź na nutę, aby zobaczyć jej pochodzenie: stopień drabiny, krok, offset i velocity.',
          html: '<p>W stopce LCD zobaczysz `Run · BPM` oraz licznik cyklu: `intro k/pre` w czasie dochodzenia do Target, a potem `bar c/L` w powtarzalnym cyklu.</p>',
          focus: 'lcd', apply: null
        },
        {
          id: 'play', title: 'Zagraj i sprawdź, co słyszysz', kicker: 'Krok 5 · Odtwarzanie',
          lead: 'Uruchom klip i porównaj obie rolki w ruchu.',
          body: 'Play uruchamia odtwarzanie. Możesz włączyć dźwięk demo w pasku transportu, zmieniać parametry w trakcie gry i rysować nowe nuty — urządzenie od następnego kroku użyje nowego akordu lub ustawień, nie resetując fazy. Zatrzymanie zwalnia nuty i po 220 ms zeruje proces, jak w Live.',
          html: '<p>Kliknij <b>Zagraj</b>, a potem w dolnym rollu kliknij dowolną cyjanową nutę B w późniejszym takcie. Zobaczysz, jak offset B rośnie wraz z dryfem.</p>',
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

  BEACH_WALKS.forEach(function (w) { WALKTHROUGHS.push(w); });

  var RULES = [
    {
      id: 'start-stop', title: 'Start procesu i zbieranie akordu',
      text: 'Pierwszy Note On startuje proces po 25 ms — tyle czasu urządzenie ma na zebranie wszystkich nut akordu z tego samego ticku. W trybie legacy (nuty z jednego kanału) kanał wyjściowy to kanał pierwszego Note On, który uruchomił proces. Przy nutach z co najmniej dwóch kanałów urządzenie przechodzi w tryb MPE per-note i przydziela każdej generowanej nucie własny kanał member.'
    },
    {
      id: 'mpe', title: 'MPE i ekspresja per nuta',
      text: 'Urządzenie czyta Pitch Bend (14-bit), Channel Pressure, CC 74 (Slide) oraz Poly Aftertouch. Przy nutach z jednego kanału ekspresja trafia kanałowo na kanał wyjściowy i dotyka wszystkich generowanych nut. Przy nutach z co najmniej dwóch kanałów (MPE) każda generowana nuta dostaje własny kanał member, a ekspresja trafia tylko do nut pochodzących z danego klawisza źródłowego. Przy Hold On puszczony klawisz zostawia zapamiętanym nutom snapshot ekspresji: szczyt Pressure i CC 74 z czasu trzymania oraz ostatni Pitch Bend; nowe nuty z tego źródła dostają go po Note On, a brzmiące nuty odzyskują go po zwolnieniu klawisza. Strefa dolna to master 1 i członkowie 2–16; pojawienie się nut na kanale 1 przełącza na strefę górną (master 16, członkowie 1–15). Kanał master i globalna ekspresja strefy nie są używane, a Pitch Bend jest przekazywany surowo — zakres bend ustaw w instrumencie docelowym. W Live włącz MPE Mode dla kontrolera w Link, Tempo & MIDI, a w instrumencie docelowym obsługę MPE.'
    },
    {
      id: 'midi-thru', title: 'MIDI Thru — sterowanie wtyczkami',
      text: 'Komunikaty z wejścia, których urządzenie nie zużywa do budowy akordu ani ekspresji, przechodzą na wyjście bez zmian: pozostałe CC (np. CC 1, bank select, RPN/NRPN), Program Change, SysEx, System Common i Realtime, z zachowaniem oryginalnych kanałów. Dzięki temu sterowanie wtyczkami z kontrolera — np. Osmose → Ctrl-e (przeglądanie i zmiana brzmień) — działa również, gdy Metamorphosis stoi przed nimi na ścieżce.'
    },
    {
      id: 'chord-change', title: 'Zmiana akordu w trakcie',
      text: 'Gdy akord się zmienia, proces nie resetuje się: nowy akord działa od następnego kroku. Offset, licznik taktów i dryf biegną dalej.'
    },
    {
      id: 'release', title: 'Puszczenie nut i tolerancja',
      text: 'Po puszczeniu wszystkich nut urządzenie czeka 220 ms. Jeśli w tym czasie wróci akord, proces trwa dalej. Po dłuższej przerwie wszystkie aktywne nuty są zwalniane, a stan czyszczony.'
    },
    {
      id: 'hold', title: 'Hold — podtrzymanie akordu',
      text: 'Z włączonym Hold akord zostaje zapamiętany po puszczeniu klawiszy i arpeggio gra dalej. Gdy żaden klawisz nie jest trzymany, następny klawisz zastępuje akord nowym. Dopóki jakiś klawisz jest fizycznie trzymany, nowe nuty dodają się do akordu, a powtórzone nuty są z niego usuwane. W MPE zapamiętane nuty dostają zamrożoną ekspresję (szczyt Pressure/CC 74 z czasu trzymania i ostatni Pitch Bend), żeby brzmienia oparte na ciśnieniu nie grały cicho ani krótko. Wyłączenie Hold zwalnia nuty, które nie są trzymane, i zatrzymuje proces, gdy nie ma trzymanych klawiszy.'
    },
    {
      id: 'panic', title: 'Panic — CC 120 / CC 123',
      text: 'CC 120 (All Sound Off) i CC 123 (All Notes Off) natychmiast zwalniają wszystkie nuty, czyszczą akord i zatrzymują proces, nie zmieniając ustawienia Hold. W studiu robi to przycisk CC123 · Panic.'
    },
    {
      id: 'timing', title: 'Czas, tempo i metrum',
      text: 'Scheduler tyka co 4 ms, a tempo i metrum pochodzą z Live. Zmiana parametru działa od następnego kroku. Zmiana Rate lub Mode w trakcie może przeskoczyć fazę, bo siatka jest liczona od startu procesu, ale głos trafia na pierwszy punkt nowej siatki od bieżącego beatu — czeka najwyżej jeden nowy krok i gra dalej.'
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
    walkthroughs: WALKTHROUGHS, glassIntro: GLASS_INTRO, beachWalks: BEACH_WALKS,
    beachIntro: BEACH_INTRO, telescopingStages: TELESCOPING_STAGES, telescopingDemo: TELESCOPING_DEMO,
    rules: RULES, shapeRows: shapeRows(), device: DEVICE, basicsDemo: BASICS_DEMO
  };
  DATA.recipeById = {};
  GLASS_RECIPES.forEach(function (r) { DATA.recipeById[r.id] = r; });
  DATA.viewById = {};
  VIEWS.forEach(function (v) { DATA.viewById[v.id] = v; });
  DATA.walkById = {};
  WALKTHROUGHS.forEach(function (w) { DATA.walkById[w.id] = w; });
  return DATA;
}));
