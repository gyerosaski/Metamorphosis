# Metamorphosis — Max for Live device

> Repozytorium device'a: [`gyerosaski/Metamorphosis`](https://github.com/gyerosaski/Metamorphosis). W hubie [`m4l-devices`](https://github.com/gyerosaski/m4l-devices) ten folder jest submodułem `devices/Metamorphosis`; wspólne konwencje (nowe device'y, build/testy): [README huba](https://github.com/gyerosaski/m4l-devices#readme).

**Metamorphosis** to arpeggiator MIDI (Max for Live MIDI Effect) inspirowany procesami addytywnymi i fazowymi Philipa Glassa. Z trzymanego akordu buduje drabinę wysokości, stopniowo dodaje lub odejmuje aktywne nuty i prowadzi dwa niezależne głosy A/B, z których głos B może dryfować fazowo względem A. Każdy głos ma 12 kształtów konturu (`Shape`): sześć klasycznych oraz sześć dodanych na podstawie analizy nagrań *Metamorphosis* — w tym wielodźwiękowy `Block`. Na oba głosy można nałożyć **groove** z 36 wyselekcjonowanych szablonów z paczki *Grooves From Mars* (swing 16-stkowy i ósemkowy, triole, nieregularne pattern feels oraz profile velocity CR-78): `Groove`, `Amount`, `Quantize`, `Velocity`, `Random` i `Base`. Strona **Playstyle** zbiera kontrolki charakteru gry: `Hold`, `Accent` oraz cały zestaw parametrów groove'u.

**Interaktywna dokumentacja:** [online — GitHub Pages](https://gyerosaski.github.io/Metamorphosis/) · [offline — docs/index.html](docs/index.html) — tutorial w stylu Omnitonality: pikselowa replika panelu urządzenia 761 × 168 logicznych px na wspólnym pakiecie `shared/js/live-ui` z huba (vendored w `docs/vendor/live-ui`), skalowana do szerokości piano rolli i rasteryzowana wektorowo na canvasie w tej skali — domyślny ciemny motyw Live 12, wszystkie 29 parametrów, separatory głosów i sekcji Process/Output, LCD `Pattern`/`Ladder`/`Playstyle` (domyślnie `Pattern`), strona Playstyle z wykresem odchyłek i kontrolkami Hold, Accent i groove'u, tooltipy Info View, powiększanie widoków; otwarty font Roboto osadzony w `docs/vendor/live-ui/fonts.css`, pod nią dwa zestawione piano rolle (górny — edytowalny akord wejściowy; dolny — generowany przebieg A/B z podglądem, playhead i pochodzeniem nuty), transport z opcjonalnym dźwiękiem demo Web Audio, arkusz referencji (29 parametrów, zasady i 12 kształtów) oraz sekcja walkthrough „Philip Glass: 5 przebiegów” (One–Five, materiał harmoniczny, ustawienia urządzenia i wersja „zrób to w Live”) plus „Einstein on the Beach: 2 walkthroughy” z sekcji B *Knee Play 2* (`On the Beach` — pięć czteronutowych drabin arpeggio w cyklu; `Telescoping` — zwijanie i rozwijanie komórki 6→4→3→2→1→2→3→4→6 z automatycznym pokazem parametrów). Dokumentacja jest niezależna od plików na dysku i nie opisuje presetów. Otwórz `docs/index.html` w przeglądarce — nie wymaga serwera, sieci ani budowania.

**Analiza źródeł kształtów:** [docs/analiza_midi_glass.md](docs/analiza_midi_glass.md) — metodyka, statystyki pięciu transkrypcji i mapowanie obserwacji na nowe opcje `Shape`.

**Presety `.adv`:** 12 natywnych presetów Ableton Live 12.4.17 (`01 Pulse Trill` … `12 Glass Finale`) w `presets/`, generowanych z `presets.json` przez `build_presets.py` — szczegóły i tabela w sekcji „Presety `.adv` (12)”.

**Panel Pattern / Playstyle (w samym urządzeniu):** lewy well LCD ma trzy płaskie zakładki widoków — `Pattern` (domyślny; przebieg generowanych nut w czasie: historia + podgląd, dryf fazy, playhead), `Ladder` (drabina i znaczniki ostatnio zagranych nut A/B) oraz `Playstyle` (wykres odchyłek czasowych szablonu i prawa strona z kontrolkami Hold, Accent i groove'u). Szczegóły w sekcjach „Groove (Grooves From Mars)” i „Panel Pattern”.

**Grooves From Mars:** 36 szablonów z paczki *Grooves From Mars* (Samples From Mars) jest wbudowanych w repo jako wygenerowane dane `metamorphosis_grooves.js` (tylko odstępy czasowe i profil velocity, bez audio i surowych `.agr`). Pełna lista i źródła: `grooves_manifest.json`; generator: `python build_grooves.py --check`.

## Pliki

```
Metamorphosis.amxd        # device Max for Live (MIDI Effect, typ mmmm), produkt buildu
Metamorphosis.maxpat      # ten sam patcher do otwarcia w Max (debug), produkt buildu
build_device.py           # generator .amxd/.maxpat z kodu + walidacja patchera (Python 3)
build_presets.py          # generator natywnych presetow .adv z presets.json + --check/--install (Python 3)
build_grooves.py          # generator danych groove'ow z paczki Grooves From Mars (.agr) + --check/--list/--source
grooves_manifest.json     # kuratorowane 36 szablonow (id, etykieta, kategoria, plik zrodlowy, base)
metamorphosis_grooves.js  # WYGENEROWANE dane groove'ow dla silnika (global METAMORPHOSIS_GROOVES; obok .amxd)
presets.json              # definicje 12 presetow (nazwa, opis, 29 parametrow)
presets/                  # _template.adv.tmpl (szablon Live 12.4.17) + 12 gotowych plikow .adv
metamorphosis.js          # silnik Max js (ES5): parser MIDI, scheduler z kolejka, proces addytywny/fazowy, groove, stepInfo, historia/podglad Pattern, widocznosc stron UI
metamorphosis_hero.js     # hero v8ui/mgraphics: tylko well LCD (Pattern/Ladder/Playstyle, domyslnie Pattern), kolory z tokenow motywu Live w paint()
test_metamorphosis.js     # testy headless silnika (Node, bez zaleznosci): logika + scheduler + groove + panic + stepInfo/trace/preview
test_metamorphosis_docs.js # test zgodnosci modelu dokumentacji z prawdziwym silnikiem (w tym state Pattern i groove)
test_metamorphosis_presets.js # test natywnych presetow .adv: XML, 29 parametrow, wartosci, referencje, Block/akcent
test_metamorphosis_web.js # testy czesci webowej: timeline/runner, 29 kontrolek, Playstyle, geometria, 5 przepisow Glass, 2 walkthroughy Knee Play 2
docs/
  index.html              # interaktywna dokumentacja (offline, bez zależności): pasek, scena, panel, modale
  styles.css              # ciemny tutorial: układ, replika urządzenia (skalowana do szerokości piano rolli), rolle, panel, responsywność
  vendor/live-ui/         # VENDORED kopia shared/js/live-ui z huba m4l-devices (nie edytować ręcznie; sync_live_ui.py)
    live-ui-theme.js, live-ui-draw.js, live-ui-display.js, live-ui-device.js  # wspólny UI kit Canvas/DOM
    live-ui.css, fonts.css, fonts/                                            # style repliki + Roboto (Apache 2.0, offline data URI)
    README.md, VENDORED.md                                                    # API pakietu + manifest skrótów
  grooves-data.js         # WYGENEROWANE dane groove'ow dla dokumentacji (z build_grooves.py)
  model.js                # czysty model: reguły + deterministyczny symulator (UMD), w tym groove
  content.js              # opisy Info View, widoki (w tym Playstyle), walkthrough, przepisy Philip Glass, walkthroughy Knee Play 2, zasady, kształty
  timeline.js             # czysty moduł czasu: render klipu, zmiany akordu, pętle, Runner i prognoza (z groove'em)
  panel.js                # specyfika Metamorphosis: 29 parametrów, layout, formaty wartości, widoki LCD Pattern/Ladder/Playstyle i strona Playstyle (na Live UI)
  device.js               # konfiguracja LiveUI.Device dla Metamorphosis (kontrolki, widoki, przełączanie stron Arp/Playstyle, Info View, zoom)
  studio.js               # dwa piano rolle (edycja akordu, przebieg), transport, dźwięk Web Audio
  app.js                  # powłoka: panel, walkthrough, arkusz referencji, klawiatura, hash
  analiza_midi_glass.md   # analiza MIDI będąca podstawą nowych kształtów Shape
screenshots/              # dowód wizualny z Live (stan sprzed zmiany koloru głosu A, ramki aktywnej zakładki i separatora Process/Output — do odświeżenia): dark.png, infoview.png
README.md                 # ten plik
```

`Metamorphosis.amxd`, `metamorphosis.js`, `metamorphosis_hero.js` i `metamorphosis_grooves.js` **muszą leżeć w tym samym folderze** — Live ładuje pliki JS obok urządzenia. Brak pliku danych groove'ów nie wysypuje silnika: menu pokazuje tylko `Off` (dane są jednak wbudowane w repo).

Katalog `docs/vendor/live-ui/` to vendored kopia wspólnego pakietu z huba (`shared/js/live-ui/`). Nie edytuj jej ręcznie — zmiany rób w `shared/js/live-ui/`, a potem w hubie uruchom `python tools/sync_live_ui.py Metamorphosis` (`python tools/sync_live_ui.py --check` wykrywa rozjazd; sprawdza to też `tools/test_all.py`).

Wymagania: Ableton Live 12 Suite (Max for Live). Do builda: Python 3; do testów: Node.js.

## Instalacja i użycie

1. W Live: **Places → Add Folder** i wskaż folder repo `Metamorphosis` (w hubie: `D:\repozytoria\m4l-devices\devices\Metamorphosis`; albo skopiuj `.amxd` + `metamorphosis.js`, `metamorphosis_hero.js` i `metamorphosis_grooves.js` do własnego folderu w `User Library`).
2. Przeciągnij **`Metamorphosis.amxd`** na ścieżkę **MIDI** (to MIDI Effect — musi stać **przed** instrumentem, np. Drift).
3. Wgraj akord lub pad MIDI do slotu i odpal klip. Trzymany akord uruchamia proces; zmiana akordu nie resetuje fazy ani licznika taktów.
4. Ustaw parametry w urządzeniu (albo automatyzuj je w Live). Wartości zapisują się w Secie i presetach.
5. Presety `.adv`: w Live rozwiń `User Library → Presets → MIDI Effects → Max MIDI Effect → Metamorphosis` i wybierz jeden z 12 plików `01 …`–`12 …` (albo przeciągnij `.adv` na ścieżkę MIDI). Presety leżą w folderze urządzenia obok `Metamorphosis.amxd`; instaluje się je komendą `python build_presets.py --install`.

### Szybki start

- **Additive + phase:** `Octaves 2`, `Start 2 → Target 6`, `Evolve 2`, `Drift Bars 2`, `Drift Steps 1`; głos A `1/8 Up`, głos B `1/8 UpDown` — drabina rośnie 2→6 co 2 takty, a B przesuwa się co 2 takty.
- **Kanon fazowy:** `Octaves 1`, `Start 4 = Target 4`, `Evolve 1`, `Drift Bars 1`, `Drift Steps 1`; A i B `1/16 Up` — co takt B przesuwa się o 1 krok (cykl 4 taktów).
- **Subtrakcja:** `Start 6 → Target 2`, `Evolve 1`; A `1/8 Down`, B `1/16 OutIn` — 6→5→4→3→2 nut co takt.
- **Puls Glassa (One/Five):** `Octaves 1`, `Start 4 = Target 4`, `Drift Bars 0`; A `1/8 Straight Trill`, `Gate 70%`; B `1/2 Straight Pedal`, `Gate 200%`, `Octave −1` — górny trill i trzymany bas. Dla akordu Em `[52,55,59,64,…]` para środkowa to G–B, a B gra E oktawę niżej.
- **Fala (Two):** `Octaves 1`, `Start 5 = Target 5`, `Drift Bars 0`; A `1/8 Straight Wave`, `Gate 70%`; B `1/2 Straight Pedal`, `Gate 200%`, `Octave −1` — trójstopniowa fala sąsiedztwa nad pedałem.
- **Blok (Three/Four):** `Octaves 1`, `Start 3 = Target 3`, `Drift Bars 0`; A `1/8 Straight Block`, `Gate 55%`; B wyłączony lub `1/2 Straight Pedal`, `Gate 200%`, `Octave −1` — dla trójdźwięku Dm–F–A (lub C–E♭–G) A gra naprzemiennie `[D+F]` i `A` (`[0+1]` i `[2]`), dokładnie jak w otwarciach Three/Four.

## Presety `.adv` (12)

W `presets/` leży 12 natywnych presetów Ableton Live 12.4.17 (`MxDeviceMidiEffect`, gzip + XML) oraz szablon `presets/_template.adv.tmpl` (preset zapisany przez Live dla tego urządzenia). Pliki `.adv` są generowane z tego szablonu i definicji w `presets.json`. Generator `build_presets.py` podmienia wartości wszystkich 29 parametrów (`Timeable/Manual`, w tym `Hold` i sześć parametrów groove'u), wpisy `PatchSlot`/`LastPresetRef` i `UserName`; zmienia też rozmiar/`LastModDate` referencji `.amxd`. Wszystkie presety mają `Hold = Off` (0) oraz neutralne ustawienia groove'u (`Groove = Off`, `Amount = 100`, `Quantize = 0`, `Velocity = 0`, `Random = 0`, `Base = Auto`), żeby po wczytaniu zachowywały dotychczasowy przebieg; podtrzymanie i groove włącza się ręcznie lub automatyzacją. Pliki `.adv` są instalowane w `User Library/Presets/MIDI Effects/Max MIDI Effect/Metamorphosis/` obok `Metamorphosis.amxd` (tak jak fabryczne presety M4L); istniejący `Metamorphosis.adv` w katalogu nadrzędnym nie jest ruszany.

Legenda: `T` = Triplet, `.` = Dotted, `G` = Gate w %, `Oct` = Octaves, `E` = Evolve Bars, `D` = Drift Bars/Steps, `V/A` = Velocity/Accent. O ile nie podano inaczej: tryb Straight, Offset 0, Octave 0 dla obu głosów, `Start=Target` jako `N=N`.

| # | Nazwa | Głos A | Głos B | Proces / globalne | Charakter |
|---:|---|---|---|---|---|
| 01 | `Pulse Trill` | `1/8 Trill`, G70 | `1/2 Pedal`, G200, Oct −1 | Oct 1; `4=4`; E1; D0/1; V96/A14 | One/Five: środkowy trill nad trzymanym basem |
| 02 | `Wave Pedal` | `1/8 Wave`, G70 | `1/2 Pedal`, G200, Oct −1 | Oct 1; `5=5`; E1; D0/1; V96/A14 | Two: trójstopniowa fala sąsiedztwa nad pedałem |
| 03 | `Block Etude` | `1/8 Block`, G55 | Off | Oct 1; `3=3`; E1; D0/1; V96/A12 | Three/Four: dosłowny `[0+1] ↔ [2]` (`[D+F] ↔ A`) |
| 04 | `Block Chorus` | `1/8 Block`, G50 | `1/2 Fifth`, G100, Oct −1 | Oct 2; `6=6`; E1; D0/1; V92/A14 | Większy Block: dolna para ↔ górne trio + bas root↔kwinta |
| 05 | `Rock Toccata` | `1/16 Rock`, G50 | `1/2 Pedal`, G200, Oct −1 | Oct 2; `5=5`; E1; D0/1; V92/A14 | Szybki ostinatowy Rock z basem pedałowym |
| 06 | `Triplet Wave` | `1/8T Wave`, G70 | `1/2 Pedal`, G200, Oct −1 | Oct 2; `5=5`; E1; D0/1; V92/A14 | Triolowa fala nad spokojnym pedałem |
| 07 | `Dotted Steps` | `1/8. Up`, G70 | `1/8. DownUp`, G70, Offset 2 | Oct 2; `4=4`; E1; D2/1; V94/A12 | Dotted 1/8. z Offset B 2 i dryfem co 2 takty |
| 08 | `Phase Canon` | `1/16 Up`, G60 | `1/16 Up`, G60 | Oct 1; `4=4`; E1; D1/1; V96/A12 | Klasyczny kanon fazowy: B dryfuje o krok co takt |
| 09 | `Additive Bloom` | `1/8 Up`, G75 | `1/8 UpDown`, G70 | Oct 2; `2→6`; E2; D2/1; V96/A12 | Proces addytywny 2→6 co 2 takty + dryf B |
| 10 | `Subtractive Tide` | `1/8 Down`, G80 | `1/16 OutIn`, G55 | Oct 2; `6→2`; E1; D4/1; V96/A14 | Proces subtrakcyjny 6→2 co takt |
| 11 | `Inner Mirror` | `1/8 InOut`, G70 | `1/4T OutIn`, G120 | Oct 2; `6=6`; E1; D0/1; V94/A14 | Hemiola 4:3 wokół środka drabiny (InOut vs OutIn) |
| 12 | `Glass Finale` | `1/8. Block`, G60 | `1/4T Fifth`, G80, Oct −1 | Oct 3; `8=8`; E1; D4/1; V92/A14 | Trzy oktawy, `A=8`: Block dolna para ↔ górne trio + triolowy Fifth |

Uwagi:

- Presety działają z dowolnym trzymanym akordem; `Start`/`Target` określają liczbę aktywnych stopni drabiny (np. `4=4` przy 4-dźwiękowym akordzie i `Octaves 1`; przy krótszym akordzie liczba aktywnych stopni ogranicza się do długości drabiny). `03 Block Etude` najlepiej sprawdza się na trójdźwięku (np. D–F–A), a `04 Block Chorus` i `12 Glass Finale` potrzebują większej drabiny (`A=6` / `A=8`), żeby `Block` pokazał górny blok trójbrzmieniowy.
- Bank pokrywa wszystkie 12 kształtów `Shape`, wszystkie 3 tryby `Rate Mode` (Straight/Triplet/Dotted), dryf fazy, proces addytywny/subtrakcyjny, `Block` oraz akcent tylko na indeksie 0 (`Accent` nie trafia do pozostałych nut bloku).

```powershell
# z katalogu repo Metamorphosis
python build_presets.py                 # generuje presets/*.adv z presets.json
python build_presets.py --check         # sprawdza, czy pliki .adv są aktualne (bajt w bajt)
python build_presets.py --install       # generuje i kopiuje 12 .adv do User Library obok .amxd
python build_presets.py --user-library "D:/Ableton/User Library" --install
```

`presets/_template.adv.tmpl` to szablon Live 12.4.17; po zmianie schematu parametrów w `build_device.py` odśwież go z Live i uruchom `build_presets.py --install`. `Metamorphosis.amxd`, `metamorphosis.js`, `metamorphosis_hero.js` i `metamorphosis_grooves.js` nadal muszą leżeć razem w folderze urządzenia; pliki `.adv` mogą leżeć w tym samym folderze (`Presets/.../Metamorphosis/`).

## Jak działa urządzenie

### Wejście i wyjście MIDI
- `midiin → js metamorphosis.js → midiout`.
- Obsługiwane: Note On/Off (z running status), Pitch Bend (`0xE0`, 14-bit LSB/MSB), Channel Pressure (`0xD0`), Poly Aftertouch (`0xA0`), CC 74 (Slide/Timbre), CC 120 (All Sound Off) i CC 123 (All Notes Off) = natychmiastowy reset/panic.
- Pierwszy Note On startuje proces po **25 ms** — tyle czasu jest na zebranie wszystkich nut akordu z tego samego ticku.
- Zmiana akordu (note-off + nowe note-on): proces **nie resetuje się**, nowy akord działa od następnego kroku. Po **220 ms** bez trzymanych nut wszystkie aktywne nuty są zwalniane, a stan czyszczony. Nuty wejściowe są konsumowane (urządzenie generuje własne).
- **MIDI Thru:** komunikaty, których urządzenie nie konsumuje, przechodzą bez zmian na `midiout`: pozostałe CC (np. CC 1 mod wheel, CC 0/32 bank select, RPN/NRPN), Program Change, SysEx, System Common (`0xF1–0xF3`, `0xF6`) i Realtime (`0xF8–0xFF`), z zachowaniem oryginalnych kanałów — również w trybie MPE. Konsumowane są wyłącznie Note On/Off, Poly Aftertouch, Channel Pressure, Pitch Bend, CC 74 oraz CC 120/123. Dzięki temu sterowanie wtyczkami z kontrolera (np. Osmose → Ctrl-e: przeglądanie i zmiana presetów) działa także wtedy, gdy Metamorphosis stoi przed nimi na ścieżce.
- **Tryb legacy (nuty z jednego kanału):** wszystkie generowane nuty idą na kanał pierwszego Note On, który uruchomił proces (`outCh`; kolejne nuty i późniejsze zmiany akordu go nie zmieniają). Ekspresja z tego kanału (bend, pressure, CC 74) jest przekazywana kanałowo na `outCh` — reagują wszystkie generowane nuty razem. Działa to również dla pojedynczego palca na kontrolerze MPE (kanał member).
- **MPE per-note (nuty z co najmniej dwóch kanałów):** każda generowana nuta dostaje własny kanał member, a ekspresja (bend, pressure, CC 74) trafia tylko do nut pochodzących z danego klawisza źródłowego. Stopień drabiny dziedziczy klawisz, z którego powstał; przy duplikacie wysokości po rozszerzeniu oktawami wygrywa najmniejszy offset oktawy, potem najniższy pitch, potem najniższy kanał (np. przy klawiszach 60 i 72 z `Octaves 2` stopień 72 pochodzi z klawisza 72, nie z 60+12).
- **Strefy MPE:** domyślnie dolna (master 1, członkowie 2–16); jeśli wśród kanałów nut pojawi się kanał 1, urządzenie przechodzi na górną (master 16, członkowie 1–15). Kanały member są przydzielane rotacyjnie z puli 15 kanałów; po wyczerpaniu puli najstarsza nuta z puli jest przejmowana (Note Off + reset jej kanału).
- Patch ma włączoną flagę **`is_mpe: 1`** (Inspector Max for Live: „Patch supports MPE”), dzięki której Live przekazuje do `midiin` per-nutowe komunikaty MPE (Pitch Bend, Channel Pressure, CC 74). Po stronie Live kontroler MPE musi mieć włączony **MPE Mode** w `Link, Tempo & MIDI` (Input), a ścieżka musi mieć routing wejściowy z tego kontrolera.
- Nowa nuta dostaje bieżącą ekspresję źródła po Note On; po Note Off kanał wraca do wartości neutralnych (bend 8192, pressure 0, CC 74 0). W czystym trybie legacy bez ekspresji strumień wyjściowy to wyłącznie Note On/Off, jak wcześniej.
- **Hold i ekspresja MPE:** przy puszczaniu klawisza pod `Hold = On` urządzenie zapisuje snapshot ekspresji źródła — szczytowe Channel Pressure i CC 74 z czasu trzymania klawisza (nie schodzący do zera ogon zwolnienia) oraz ostatni Pitch Bend — i przywraca go brzmiącym nutom. Nowe nuty generowane z zapamiętanego źródła dostają ten snapshot po Note On, więc presety MPE/Ctrl-E oparte na Pressure/Timbre grają dalej z normalną głośnością i długością. Snapshot jest czyszczony przy zastąpieniu akordu, wyłączeniu Hold, ponownym naciśnięciu źródła i `panic()`.
- Kanał master strefy MPE (globalna ekspresja) nie jest używany. Pitch Bend jest przekazywany surowo (14-bit), więc zakres bend ustaw w instrumencie docelowym (w Live: `NotePB`/MPE range); RPN i SysEx z wejścia przechodzą przez MIDI Thru bez zmian — Metamorphosis sam ich nie generuje ani nie negocjuje.

### Drabina akordu
Z trzymanych nut budowana jest posortowana, unikalna drabina: dźwięki akordu × `Octaves` (1–3). Przykład: akord `[53, 57, 60, 65, 69, 72]` z `Octaves 2` daje 9 stopni `[53, 57, 60, 65, 69, 72, 77, 81, 84]`. Aktywna część drabiny to zawsze **pierwsze A stopni**.

### Hold (podtrzymanie akordu, jak w stockowym Arpeggiatorze)
`Hold` (domyślnie `Off`) rozdziela **akord używany przez arpeggio** od **fizycznie trzymanych klawiszy**:

- Po włączeniu `Hold` akord zostaje zapamiętany po puszczeniu klawiszy, a proces gra dalej bez 220 ms stopu. Zapamiętane nuty nie zależą już od fizycznie trzymanych klawiszy.
- Gdy **żaden klawisz nie jest fizycznie trzymany**, następny klawisz (lub akord zagrany jednocześnie) **zastępuje** zapamiętany akord nowym; faza i licznik taktów biegną dalej.
- Dopóki **jakiś klawisz bieżącego akordu jest fizycznie trzymany**, nowe nuty są **dodawane**, a ponowne zagranie nuty obecnej już w akordzie **usuwa ją**. Po puszczeniu wszystkich klawiszy edycja się zamyka i kolejny klawisz znowu zastępuje akord.
- Wyłączenie `Hold` zostawia w akordzie tylko fizycznie trzymane klawisze. Jeśli nie ma żadnych, proces zatrzymuje się od razu (aktywne nuty dostają Note Off); jeśli klawisze są trzymane, proces gra dalej na nich.
- `Panic` / CC 120/123 czyści klawisze i zapamiętany akord, ale nie zmienia ustawienia `Hold`. W MPE puszczony klawisz nie steruje już na żywo zapamiętanymi nutami; zamiast tego ich źródła dostają zamrożony snapshot ekspresji (szczyt Pressure/CC 74 z czasu trzymania + ostatni Bend), używany przez nowe nuty i przywracany brzmiącym nutom po Note Off. Dzięki temu presety Ctrl-E zależne od Pressure/Timbre nie grają po puszczeniu klawiszy cicho ani krótko.
- W symulatorze dokumentacji (`docs/model.js` i `docs/timeline.js`) zmiana akordu klipu przy `Hold = On` wysyła pełny zestaw Note Off/On, więc nowy akord zastępuje zapamiętany także wtedy, gdy dzieli z nim wspólne wysokości.

### Proces addytywny / subtrakcyjny
`A(bar)` zależy tylko od numeru taktu (liczonego od startu procesu; `beatsPerBar` z metrum Live, dla 4/4 = 4 beaty):

- `Start < Target`: `A = min(Target, Start + floor(bar / Evolve Bars))` → dodawanie po 1 nucie,
- `Start > Target`: `A = max(Target, Start - floor(bar / Evolve Bars))` → odejmowanie po 1 nucie,
- `Start = Target`: brak procesu addytywnego (czysty arpeggiator / kanon).

Przykład (`Start 2 → Target 6`, `Evolve 2`): takty 0–1: 2 nuty, 2–3: 3, 4–5: 4, 6–7: 5, 8+: 6. `Accent` trafia w krok, gdy wybrany indeks drabiny = 0 (najniższy aktywny dźwięk).

### Rate i tryb rytmiczny (`Rate` + `Mode`)

Każdy głos ma niezależny dropdown `Rate` z pięcioma wartościami bazowymi (`1/32`, `1/16`, `1/8`, `1/4`, `1/2`) oraz 3-stanowy przełącznik `Mode` obok niego:

| Tryb (`Mode`) | Mnożnik | Przyrostek etykiety | Przykład dla bazy `1/8` | Długość w beatach |
|---|---:|---|---|---:|
| `Straight` | 1 | — | `1/8` | 0,5 |
| `Triplet` | 2/3 | `T` | `1/8T` | 1/3 |
| `Dotted` | 3/2 | `.` | `1/8.` | 3/4 |

Efektywna długość kroku: `stepBeats = wartość bazowa × mnożnik`. Wszystkie 15 kombinacji: `1/32`, `1/32T`, `1/32.`, `1/16`, `1/16T`, `1/16.`, `1/8`, `1/8T`, `1/8.`, `1/4`, `1/4T`, `1/4.`, `1/2`, `1/2T`, `1/2.`. Przy 120 BPM `1/8` trwa 250 ms, `1/8T` — 166,67 ms, a `1/8.` — 375 ms. `Gate` liczy się jako procent efektywnego kroku, więc dotyczy również triol i wartości z kropką; ta sama długość kroku wyznacza numer taktu i dryf fazy.

### Dryf fazy
Dla głosu B: `offset(B) = B Offset + floor(bar / Drift Bars) * Drift Steps` (dla `Drift Bars = 0` dryf wyłączony). Głos B używa tej samej drabiny co A, ale może mieć własny kontur, `Rate`, `Mode`, `Gate` i transpozycję oktawową.

Przykład (4 aktywne nuty, A i B: `1/8 Up`, `Drift Bars 1`, `Drift Steps 1`): bar 0 unison, bar 1 B przesunięte o 1 (`57,60,65,53`), bar 2 o 2, bar 3 o 3, bar 4 znów unison (cykl 4 taktów).

### Kontury (`Shape`)
Dla `A` aktywnych stopni i kroku `k` (0-based, plus Offset):

| Shape | Kolejność indeksów | A=4 | A=5 |
|---|---|---|---|
| `Up` | `0,1,…,A-1` | 0,1,2,3 | 0,1,2,3,4 |
| `Down` | `A-1,…,0` | 3,2,1,0 | 4,3,2,1,0 |
| `UpDown` | 0→A-1→1 (okres 2A-2) | 0,1,2,3,2,1 | 0,1,2,3,4,3,2,1 |
| `DownUp` | A-1→0→A-2 | 3,2,1,0,1,2 | 4,3,2,1,0,1,2,3 |
| `OutIn` | niski, wysoki, niski+1, wysoki−1… | 0,3,1,2 | 0,4,1,3,2 |
| `InOut` | od środka w górę/dół | 1,2,0,3 | 2,3,1,4,0 |

Indeks konturu liczy się od globalnego kroku `k`, więc po zmianie liczby aktywnych nut kontur płynnie wpada w nowy cykl (nie resetuje się).

### Nowe kształty z analizy nagrań (7–12)

Analiza pięciu transkrypcji `Metamorphosis` (szczegóły i tabela statystyk: [docs/analiza_midi_glass.md](docs/analiza_midi_glass.md)) pokazała dwie dominujące cechy: pulsowanie na sąsiednich stopniach (44–76% ataków w czystych trillach; 48–82% zmian górnej linii o ±3/4/5 półtonu) oraz w Three/Four naprzemienność pary basowej i górnego pojedynczego dźwięku lub akordu (57–65% ataków wielonutowych). Stąd sześć nowych kształtów dostępnych dla obu głosów A i B:

| ID | Shape | Reguła dla `A` aktywnych stopni | `A=4` | `A=6` | Okres |
|---:|---|---|---|---|---:|
| 6 | `Trill` | `c = floor((A−1)/2)`; naprzemiennie `c, c+1` | 1,2,1,2 | 2,3,2,3 | 2 |
| 7 | `Wave` | `c = clamp(floor(A/2), 1, A−2)`; `c−1, c, c+1, c` | 1,2,3,2 | 2,3,4,3 | 4 |
| 8 | `Rock` | `c = floor((A−1)/2)`; kotwica `0` + trill: `0, c, c+1, c` | 0,1,2,1 | 0,2,3,2 | 4 |
| 9 | `Pedal` | zawsze najniższy aktywny stopień `0` | 0,0,0,0 | 0,0,0,0 | 1 |
| 10 | `Fifth` | naprzemiennie `0, min(2, A−1)` (root ↔ kwinta w układzie trójdźwięku) | 0,2,0,2 | 0,2,0,2 | 2 |
| 11 | `Block` | wielodźwięki: parzyste kroki `[0,1]`, nieparzyste górny blok `[u…A−1]`, `u = max(2, A−3)` | `[0+1]`, `[2+3]` | `[0+1]`, `[3+4+5]` | 2 |

Przypadki brzegowe i zasady:

- `A=1`: każdy kształt zwraca `[0]`.
- `A=2`: `Trill`, `Wave`, `Rock` i `Fifth` redukują się do naprzemiennego `0, 1`; `Block` emituje pojedynczo `[0]`, `[1]`.
- `Block` dla `A=3` daje `[0+1] ↔ [2]` — dosłownie `[D+F] ↔ A` w Three i `[C+E♭] ↔ G` w Four. Dla `A=4` to `[0+1] ↔ [2+3]`, dla `A=5` `[0+1] ↔ [2+3+4]`, dla `A=6` `[0+1] ↔ [3+4+5]`, a dla `A=12` `[0+1] ↔ [9+10+11]` (górny blok ma zawsze od 1 do 3 nut).
- Nowe kształty 7–12 dopisane są na końcu menu, więc indeksy `0–5` i zapisane Sety są w pełni zgodne wstecznie. `A Shape` i `B Shape` mają tę samą listę 12 opcji i niezależne ustawienia.
- `Trill`, `Wave`, `Rock`, `Pedal` i `Fifth` celowo koncentrują się na wybranych stopniach drabiny (np. `Trill` używa tylko pary środkowej, `Pedal` tylko stopnia 0); pozostałe aktywne stopnie pozostają widoczne w drabinie, ale nie są wtedy grane. `Block` przy `A>5` celowo przeskakuje ze stopni `0,1` do górnego bloku (pomija stopnie pośrednie).
- **Wielodźwięki `Block`:** wszystkie nuty kroku dostają Note On w tym samym ticku i mają tę samą długość z `Gate`; każda nuta dostaje własny Note Off. Akcent (`Velocity + Accent`) trafia tylko do nut o indeksie `0` — w dolnym bloku akcentowany jest stopień 0, a stopień 1 i cały górny blok grają z bazowym `Velocity`. Nuta po transpozycji `Octave` poza MIDI 0–127 jest pomijana pojedynczo; jeśli żadna nuta kroku nie mieści się w zakresie, krok nie wysyła nic.
- `contourIndices(shape, k, A)` zwraca pełną listę indeksów kroku (dla kształtów 0–10 zawsze jednoelementową); `contourIndex(...)` pozostaje zgodnym wrapperem zwracającym pierwszy indeks.

### Groove (Grooves From Mars)
Zakładka **Playstyle** w nagłówku LCD (obok `Pattern` i `Ladder`) przełącza prawą stronę urządzenia na kontrolki charakteru gry — `Hold`, `Accent` oraz groove — a hero na wykres odchyłek. Device pozostaje 761×168; kontrolki arpeggio i strony Playstyle są naprzemienne (parametry obu stron pozostają prawdziwymi parametrami Live, automatyzowalnymi także wtedy, gdy ich strona jest ukryta). `Hold` i `Accent` są widoczne wyłącznie na stronie Playstyle.

- **Hold** (`Off`/`On`, domyślnie `Off`) — przycisk displayowy w prawym górnym rogu strony; podtrzymuje akord po puszczeniu klawiszy (szczegóły w sekcji „Hold”).
- **Accent** (0–40, domyślnie 12) — dial w prawej kolumnie pod `Hold`; dodaje wartość do velocity, gdy grany jest pierwszy stopień drabiny.

- **Groove** — menu `Off` + 36 szablonów z paczki: 2 straight/human, 12 swingów 16-stkowych, 4 swingi ósemkowe, 5 triolowych, 7 pattern feels (R-8, LinnDrum) i 6 profili velocity (CR-78). Pełna lista z plikami źródłowymi: `grooves_manifest.json`.
- **Amount** (0–200%, domyślnie 100%) — skaluje odchyłki czasowe szablonu, random i velocity z szablonu.
- **Quantize** (0–100%, domyślnie 0%) — ściąga nuty do najbliższego slotu siatki `Base` przed groove'em.
- **Velocity** (−100…+100%, domyślnie 0%) — wzmacnia (dodatnie) lub odwraca (ujemne) profil velocity szablonu; działa dla szablonów z danymi velocity (CR-78 16 Vel 01/03/06/09/12/14).
- **Random** (0–100%, domyślnie 0%) — deterministyczna humanizacja per głos i krok: przy 100% do ±½ kroku `Base`, skalowana przez `Amount`; podgląd Pattern zgadza się z playbackiem, a `Block` dostaje jedno odchylenie na cały stos.
- **Base** — `Auto` (naturalna siatka szablonu: 1/8 lub 1/16), `1/4`, `1/8`, `1/16`, `1/32`.

Dla nuty o nominalnym czasie `b` scheduler wyznacza `anchor` = najbliższy slot `Base`, przesuwa nutę przez `Quantize`, dodaje `Amount × offset(anchor)` (profil szablonu jest cykliczny, `loopBeats` = 16 beatów, interpolowany liniowo między slotami) oraz jitter `Random`. Guard monotoniczności pilnuje, by groove/random nie przestawiły kolejności ani nie nałożyły na siebie kolejnych kroków danego głosu; `Quantize` może świadomie łączyć nuty na siatce. Groove działa globalnie na A i B od startu procesu (faza 0); wysokości, kontur, MPE i `Hold` pozostają bez zmian.

Scheduler używa kolejki z wyprzedzeniem (do ~2 beatów), więc nuty przyspieszone przez groove odpalają się przed swoim nominalnym czasem, a opóźnione nie blokują kolejki. Note Off liczy się od faktycznego onsetu (`Gate% × długość kroku`). Zmiana `Rate`/`Mode` lub parametru groove'u w trakcie gry czyści niewysłane kroki głosu i wyznacza pierwszy krok z efektywnym onsetem od bieżącego beatu. Długość pętli szablonu wchodzi do `sequenceCycle()` (np. pętla 16 beatów w 4/4 daje cykl będący wielokrotnością 4 taktów; w 3/4 — 16 taktów), więc licznik `bar c/L` obejmuje pełny okres groove'u.

Dane są generowane z lokalnej paczki przez `python build_grooves.py` (opcje `--source`, `--check`, `--list`). Generator czyta `.agr` (gzip XML), zapisuje dla każdego szablonu naturalne `baseBeats`, `loopBeats`, `offsets[]` (tysięczne części beatu) i opcjonalne znormalizowane `velocities[]`. Do repo trafiają wyłącznie wygenerowane `metamorphosis_grooves.js` i `docs/grooves-data.js`; atrybucja paczki: *Grooves From Mars* — Samples From Mars. Weryfikacja: `python build_grooves.py --check`, a spójność z silnikiem i modelem dokumentacji sprawdzają testy.

### Panel Pattern (przebieg w czasie, wewnątrz urządzenia)
Lewy well LCD (228×152) ma trzy płaskie widoki: `Pattern` (domyślny, przebieg generowanych nut), `Ladder` (drabina i znaczniki A/B) oraz `Playstyle` (wykres odchyłek czasowych szablonu). Widoki przełącza trójka płaskich zakładek `live.text` (`rounded: 0`: `Pattern` `[16, 14, 58, 18]`, `Ladder` `[80, 14, 54, 18]`, `Playstyle` `[140, 14, 72, 18]`) wtopionych w nagłówek wella przez dynamiczne kolory LCD; aktywna zakładka ma jasnoszarą etykietę (`live_lcd_title`) oraz stałą 1 px ramkę w kolorze `live_lcd_frame` rysowaną w hero wokół prostokąta przycisku (widoczna od pierwszego `paint()`, niezależna od fokusa), a nieaktywna jest przygaszona (`live_lcd_control_fg_zombie`) bez ramki — żółty `live_lcd_control_fg` należy do głosu A, więc chroma zakładek go nie używa. Mają polskie Info View i wysyłają `viewladder` / `viewpattern` / `viewplaystyle` do hero `v8ui` oraz silnika. Widoczność kontrolek przełącza sam patcher: `prep_view_*` wyzwala jeden z dwóch message boxów `msg_vis_show_arp` / `msg_vis_show_playstyle` (rozdzielone przecinkami komunikaty `script show/hide <varname>`) podłączonych do `thispatcher`; silnik dodatkowo wysyła te same komendy przez `this.patcher.message` / outlet 2 jako fallback. Pokazuje to kontrolki arpeggio (`Pattern`/`Ladder`) albo strony Playstyle (`Hold`, `Accent` i groove) — zakładki nie dotykają MIDI, fazy ani wartości 29 parametrów. Nagłówek nie zawiera przycisku `Hold` ani statusu — status jest tylko w stopce wella (`Idle` albo `Run · BPM` + licznik taktów `intro k/pre` / `bar c/L` w miejscu dawnego `beat`). Placeholdery `Hold a chord` / `Voices off` w widokach Pattern/Ladder są rysowane z tej samej linii bazowej (`84.0`), więc nie skaczą przy przełączaniu zakładek.

`Ladder` pokazuje kafle drabiny dopiero, gdy do urządzenia dociera MIDI (akord); bez akordu wyświetla ten sam placeholder `Hold a chord` co `Pattern`, a przy obu głosach wyłączonych `Voices off`.

`Playstyle` bez wybranego szablonu pokazuje placeholder `Groove off`. Z szablonem rysuje neutralny wykres (bez żółtego/cyjanu, bo groove jest globalny): pionowe linie taktów pętli, oś zera, lodygi odchyłek (w górę = nuta później, w dół = wcześniej; skala automatyczna do największej odchyłki przy bieżącym `Amount`), kropki na końcach lodyg (rozmiar modulowany profilem velocity, jeśli szablon go ma) oraz playhead pętli w trakcie gry. Prawa strona panelu pokazuje wtedy menu `Groove` `[248, 30, 284, 22]`, tab `Base` `[547, 30, 135, 22]`, przycisk `Hold` `[697, 30, 56, 22]` w stylu displayu stockowego Arpeggiatora (neutralne szarości: **Off** = ciemne tło LCD `live_lcd_bg`, przygaszona ramka `live_lcd_control_fg_zombie` i jasna etykieta `live_lcd_title`; **On** = jasne wypełnienie `live_lcd_title` i ciemna etykieta `live_lcd_bg`; etykieta `Hold` w samym przycisku, bez podpisu), separator `sep_playstyle_mid` `[248, 70, 505, 1]` oraz pięć diali 56×58 na `y=94`: `Amount` `x=248`, `Quantize` `x=360`, `Velocity` `x=472`, `Random` `x=584` i `Accent` `x=697` (prawa kolumna pod `Hold`). Hero rysuje wykres w tym samym języku co replika w dokumentacji.

`Pattern` pokazuje okno **1 taktu** wg `beatsPerBar` z Live:
- **idle:** deterministyczny podgląd od taktu 0 na 1 takt z bieżących parametrów i trzymanego akordu (bez akordu — `Hold a chord`, oba głosy wyłączone — `Voices off`);
- **running:** okno `[beat − 0.5·beatsPerBar, beat + 0.5·beatsPerBar]` — lewa połowa to historia faktycznie wysłanych nut z ostatniego pół taktu, prawa to podgląd nadchodzącego pół taktu jako półprzezroczysty ghost; playhead w środku.

Warstwy: bloki nut na osi MIDI pitch (auto-zakres z minimum 12 półtonów jak w docs), szerokość = Gate (`durationBeats`, min. 2 px), żółty A / cyjan B, alpha od velocity, akcent (`idx = 0`) jako jaśniejszy początek; kolejność nut (kontur) wynika z położenia bloków (bez łączenia ich liniami); dryf B widoczny na wspólnej osi. Tło wykresu jest jednolicie czarne (`live_lcd_bg`) na całej wysokości — bez pasma aktywnych stopni i bez etykiet taktów nad nutami; numer taktu jest tylko w stopce. W `Pattern` nie ma wiersza legendy — wykres zajmuje całą przestrzeń między nagłówkiem a stopką. W `Block` wszystkie nuty kroku (dolna para lub górny blok) są osobnymi zdarzeniami o tym samym `k` i `beat`, więc panel rysuje je jako stos bloków w tej samej kolumnie; znacznik Ladder podąża za pierwszą grywalną nutą kroku.

Dane w `state <json>` (dotychczasowe pola bez zmian):
- `lad` — aktualne wysokości drabiny (dane dla widoku Ladder; Pattern pozostawia jednolite tło),
- `cyc` — `{ pre, len }`: liczba taktów dojścia do `Target` i długość cyklu w taktach (`null` gdy brak akordu lub oba głosy wyłączone); liczone wzorem O(1), bez symulowania taktów,
- `tr` — historia `{a, b}`: tylko faktycznie wysłane nuty z okna ostatniego pół taktu (maks. 384 pojedyncze nuty), przycinana w `sendDisplay`, czyszczona przy starcie/stopie/panic,
- `pv` — podgląd `{a, b}`: w running od `nextA`/`nextB` (pierwszy niewysłany krok w kolejce) przez nadchodzące pół taktu, w idle od `k = 0` na 1 takt; liczony tym samym `computeEffectiveStep` z kursorem kolejki, więc podgląd = playback (także z groove'em, randomem i guardem),
- `groove` — stan wykresu strony Playstyle dla hero: `on`, `id`, `label`, `category`, `amount`, `quantize`, `velocity`, `random`, `base`, `baseLabel`, `baseBeats`, `loopBeats`, `nativeBase`, `offsets[]` (tysięczne części beatu), `velocities[]` lub `null`.

Format zdarzenia: `[k, beat, pitch, durBeats, velocity, accentFlag, effA, ladderLen]` — po jednym zdarzeniu na każdą faktycznie wyemitowaną nutę (`Block` daje kilka zdarzeń z tym samym `k`/`beat`); `beat` i `velocity` są **efektywne** (po groove, quantize, random i profilu velocity), a `durBeats` to nadal `Gate% × długość kroku`. Ewaluacja pojedynczego kroku siedzi w czystej funkcji `stepInfo(voice, k)` (nominalnej; te same pola co `docs/model.js: evaluateStep`), a `computeEffectiveStep(voice, k, cursor)` nakłada groove i pilnuje kolejności. Z `stepInfo` korzysta zarówno scheduler, jak i podgląd. W running `state` jest wysyłany w stałym rytmie co **40 ms** (niezależnie od zdarzeń kroków i tempa), poza grą co 120 ms. `beat` w `state` ma 3 miejsca po przecinku i jest monotoniczny w ramach sesji (nigdy się nie cofa), więc Pattern przewija się płynnie tylko w lewo. Kolejka `pending` (do ~2 beatów wyprzedzenia) trzyma kroki czekające na efektywny onset; `scanA/B` to następny krok do wyliczenia, a `nextA/B` — najstarszy niewysłany.

### Cykl sekwencji (okres powtarzania)

W widoku `Pattern` licznik taktów nie rośnie w nieskończoność: w fazie dojścia pokazuje `intro k/pre`, a od taktu `pre` pozycję w cyklu `bar c/L` (reset co `L` taktów). Wartości `pre` i `L` wyznacza `sequenceCycle()` w silniku (i `docs/model.js: sequenceCycle`):

- `K` — długość drabiny, `A* = min(K, Target)` — docelowa efektywna liczba aktywnych stopni;
- `pre` — pierwszy takt, w którym `min(K, activeCountAtBar(bar)) = A*` (0, gdy już na starcie);
- `pA`, `pB` — okresy konturów: `p = A*` dla Up/Down/OutIn/InOut, `p = 2·A* − 2` dla UpDown/DownUp, `p = 2` dla Trill/Fifth/Block, `p = 4` dla Wave/Rock przy `A* > 2` (`p = 2` dla `A* = 2`), `p = 1` dla Pedal (`p = 1` dla `A* = 1`, a okresy wielodźwiękowego Block liczone są po liście indeksów);
- `D = bpb`, `rA`, `rB` — efektywne długości kroków w beatach (baza × mnożnik trybu; w obliczeniach całkowitych: `× 48 · 1024 = 49152`, dzięki czemu także triole `2/3` i wartości z kropką `3/2` są dokładne):
  - głos A: `LA = (rA·pA) / gcd(rA·pA, D)`,
  - głos B bez efektywnego dryfu (`Drift Bars = 0` lub `Drift Steps % pB = 0`): `LB = (rB·pB) / gcd(rB·pB, D)`,
  - głos B z dryfem: `LB = DriftBars · lcm(rB / gcd(rB, DriftBars·D), pB·rB / gcd(pB·rB, DriftBars·D + DriftSteps·rB))` — dryf kompensuje przesunięcie kroku (`nB + Δ ≡ 0 mod pB`);
  - `L = lcm(LA, LB)` dla włączonych głosów,
  - groove z `Amount > 0`: `L = lcm(L, G / gcd(G, bpb))` w jednostkach `SCALE` (dla pętli `G = 16` beatów w 4/4 daje wielokrotność 4 taktów, w 3/4 — 16 taktów; `Amount = 0` nie wydłuża cyklu).

| Konfiguracja (4/4) | `pre` | `L` |
|---|---:|---:|
| Start 2→6, Evolve 2, Drift Bars 2 / Steps 1, A 1/8 Up, B 1/8 UpDown, K = 9 | 8 | 60 |
| Start 4 = Target 4, Drift Bars 1 / Steps 1, 1/16 Up, K = 4 | 0 | 4 |
| Start 6→2, Evolve 1, Drift Bars 4 / Steps 1, K = 9 | 4 | 8 |
| Start 5 = Target 5, A `1/8T` Up, K = 5 | 0 | 5 |
| Start 5 = Target 5, A `1/8.` Up, K = 5 | 0 | 15 |

Pierwsze `pre` taktów to dojście Start→Target (nie należy do cyklu); od taktu `pre` pełny strumień A/B (wysokości, akcenty, gate'y, dryf, a przy włączonym groove — także odchyłki czasowe i velocity z jego pętli) powtarza się co `L` taktów. Gdy efektywne `A*` jest ograniczone długością drabiny (`K < Target`), `pre` liczy się do momentu osiągnięcia `A*`, nie nominalnego `Target`. Etykiety są kompaktowane dla dużych wartości (`12.3k`, `1.2M`).

### Czas
- Scheduler to `Task` w Max js tykający co **4 ms**. Tempo jest śledzone na żywo przez obserwator `LiveAPI` właściwości `tempo` obiektu `live_set` (rejestrowany w `bang()` z `live.thisdevice`). Zegar muzyczny to para punktów zaczepienia `(clockMs, clockBeat)` z `beatAt(now)`/`beatZeroMs()`; zmiana tempa przesuwa zaczepienie tak, aby bieżący beat się nie zmienił (kroki nie są pomijane ani powtarzane), a w oknie startowym (przed `clockMs`) zmienia tylko `bpm`, zostawiając stałe 25 ms startu. Pozostały czas wybrzmienia aktywnych nut skaluje się z nową długością kroku, więc Gate nadal jest procentem kroku. Callback tempa nie wysyła `state` w trakcie gry (brak zalewania UI i resetowania rytmu Pattern); `readSong()` w trakcie gry kieruje tempo przez tę samą ścieżkę re-anchoringu. Metrum (`signature_numerator`/`signature_denominator`) oraz zapasowy odczyt tempa są pobierane przez `LiveAPI("live_set")` w `loadbang()`/`bang()` i przy starcie procesu.
- Jitter Note On w teście 1/16: około **±6 ms** (prototyp, nie sample-accurate).
- Zmiana parametrów w trakcie gry działa od następnego kroku; zmiana `Rate` lub `Mode` w trakcie może przeskoczyć fazę (siatka liczona od startu procesu), ale głos jest re-anchorowany na pierwszy punkt nowej siatki od bieżącego beatu — czeka najwyżej jeden nowy krok, gra dalej i od razu wraca w podglądzie `Pattern`. Zmiana dowolnego parametru groove'u czyści niewysłane kroki obu głosów i re-anchoruje kolejkę od bieżącego beatu; brzmiące nuty zachowują swój Note Off.
- Kolejka z wyprzedzeniem (`pending`) może zawierać kroki do ~2 beatów naprzód (wyliczane z `grooveLookaheadBeats()`); gwarantuje, że nuty przyspieszone przez ujemne odchyłki (np. `909 16T`, krok 1 o 0.082 beatu wcześniej) odpalają się o właściwym czasie, a nie dopiero po nominalnym ticku. Tolerancja spóźnienia nadal wynosi 20 ms (`LATE_SKIP_MS`).

## Parametry (29 + Device On)

| Grupa | Parametr Live (`parameter_shortname`) | `parameter_longname` (automatyzacja) | Zakres | Domyślnie |
|---|---|---|---|---:|
| Process | `Octaves` | `Octaves` | 1–3 | 2 |
| | `Start` | `Start Notes` | 1–12 | 2 |
| | `Target` | `Target Notes` | 1–12 | 6 |
| | `Evolve` | `Evolve Bars` | 1–16 | 2 |
| | `Drift Bars` | `Drift Bars` | 0–16 | 4 |
| | `Drift Steps` | `Drift Steps` | 1–8 | 1 |
| Voice A | `A On` | `A On` | Off/On | On |
| | `A Rate` | `A Rate` | 1/32, 1/16, 1/8, 1/4, 1/2 | 1/8 |
| | `A Rate Mode` | `A Rate Mode` | Straight, Triplet, Dotted | Straight |
| | `A Shape` | `A Shape` | Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth, Block | Up |
| | `Offset` | `A Offset` | −8…+8 | 0 |
| | `Gate` | `A Gate` | 5–200% | 70 |
| | `Octave` | `A Octave` | −2…+2 | 0 |
| Voice B | `B On` | `B On` | Off/On | On |
| | `B Rate` | `B Rate` | 1/32, 1/16, 1/8, 1/4, 1/2 | 1/16 |
| | `B Rate Mode` | `B Rate Mode` | Straight, Triplet, Dotted | Straight |
| | `B Shape` | `B Shape` | jak A | UpDown |
| | `Offset` | `B Offset` | −8…+8 | 0 |
| | `Gate` | `B Gate` | 5–200% | 55 |
| | `Octave` | `B Octave` | −2…+2 | 0 |
| Output | `Velocity` | `Velocity` | 1–127 | 96 |
| Playstyle | `Accent` | `Accent` | 0–40 | 12 |
| | `Hold` | `Hold` | Off/On | Off |
| | `Groove` | `Groove` | Off + 36 szablonów | Off |
| | `Amount` | `Groove Amount` | 0–200% | 100 |
| | `Quantize` | `Groove Quantize` | 0–100% | 0 |
| | `Velocity` | `Groove Velocity` | −100…+100% | 0 |
| | `Random` | `Groove Random` | 0–100% | 0 |
| | `Base` | `Groove Base` | Auto, 1/4, 1/8, 1/16, 1/32 | Auto |

`Accent` jest 22. parametrem Live, `Hold` — 23. (dodany na końcu listy, żeby nie przesunąć indeksów automatyzacji/LOM istniejących 22 parametrów), a sześć parametrów groove'u dopisano po nim (ordery 23–28, 24.–29. parametr Live), więc indeksy 0–22 pozostają zgodne wstecznie. Przeniesienie `Accent` i `Hold` na stronę Playstyle zmieniło tylko ich położenie wizualne. Wszystkie są prawdziwymi kontrolkami `live.*` (18 diali, 5 menu, 3 taby, 2 toggles, Hold jako `live.text`; ukryte zakładki widoków `Pattern`/`Ladder`/`Playstyle` mają `parameter_invisible: 1` i nie liczą się do 29).

`parameter_longname` to krótka, unikalna nazwa automatyzacji (maks. 12 znaków), a nie opis. Widoczne `parameter_shortname` diali w wierszach głosów to `Offset`, `Gate`, `Octave` — kontekst A/B wynika z pojedynczej litery przy toggle; `parameter_longname` zachowuje prefiks A/B i pozostaje unikalny dla automatyzacji/LOM.

`Offset` to odpowiednik `Offset` z natywnego Arpeggiatora: obraca wzorzec o wybraną liczbę kroków (zakres −8…+8, domyślnie 0; dodatnie przesuwa w przód — `+1` zaczyna od drugiej nuty wzorca, ujemne w tył — `−1` zaczyna od ostatniej). Dla głosu B do `B Offset` dodawany jest dryf fazy. Dial ma wskazówkę bipolar (`needlemode: 2`, środek = 0). W starych Setach wartości 0–8 zachowują znaczenie; 9–15 wykraczają poza nowy zakres, a nazwy automatyzacji zmieniły się z `A Phase`/`B Phase` na `A Offset`/`B Offset` (kolejność parametrów bez zmian).

### Info View po polsku (`annotation_name` + `annotation`)

Każda kontrolka ma polski tytuł (`annotation_name`, pogrubiona pierwsza linia) i polski opis (`annotation`, 1–3 zdania, maks. 300 znaków), ustawione jako atrybuty najwyższego poziomu boxa. Live 12 pokazuje je w lewym dolnym panelu **Info View** po najechaniu — bez popupów Maxa (`hint` nie jest używany).

| Kontrolka | `annotation_name` | `annotation` |
|---|---|---|
| `Octaves` | Liczba oktaw drabiny | Ustawia liczbę oktaw akordu wchodzących do drabiny: od 1 do 3. Większa wartość rozszerza zakres dostępnych nut i pozwala uzyskać szersze arpeggio. |
| `Start` | Początkowa liczba nut | Ustawia liczbę aktywnych stopni drabiny na początku procesu: od 1 do 12. Jeśli wartość jest mniejsza od Target, nuty są stopniowo dodawane, a jeśli większa — odejmowane. |
| `Target` | Docelowa liczba nut | Ustawia końcową liczbę aktywnych stopni drabiny: od 1 do 12. Proces zmierza do niej o jeden stopień co Evolve Bars taktów; wartość mniejsza od Start oznacza odejmowanie nut. |
| `Evolve` | Tempo zmian drabiny | Określa, co ile taktów zmienia się liczba aktywnych nut: od 1 do 16. Wartość 1 oznacza zmianę co takt, a 2 — co dwa takty. |
| `Drift Bars` | Interwał dryfu fazy | Ustawia, co ile taktów głos B przesuwa offset o wartość Drift Steps: od 0 do 16. Wartość 0 wyłącza dryf fazy, a 1 przesuwa głos B co takt. |
| `Drift Steps` | Krok dryfu fazy | Określa, o ile kroków wzorca głos B przesuwa się przy każdym dryfie: od 1 do 8. Większa wartość mocniej rozsuwa głosy A i B. |
| `A On` | Głos A | Włącza lub wyłącza głos A. Wyłączenie natychmiast zwalnia jego brzmiące nuty, a ustawienia głosu pozostają zapamiętane. |
| `A Rate` | Długość kroku głosu A | Wybiera podstawową długość kroku głosu A: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny — prosty, triolowy lub z kropką — ustawia sąsiedni przełącznik A Rate Mode. |
| `A Rate Mode` | Tryb długości kroku głosu A | Wybiera wariant rytmiczny podstawowej długości kroku głosu A: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Na przykład 1/8 z trybem Triplet daje 1/8T. |
| `A Shape` | Kształt konturu głosu A | Wybiera kształt konturu głosu A: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Trill, Wave, Rock, Pedal i Fifth skupiają się na wybranych stopniach, a Block gra naprzemiennie dolną parę i górny blok (do 3 nut). |
| `A Offset` | Przesunięcie wzorca głosu A | Przesuwa początek wzorca głosu A o wybraną liczbę kroków: od -8 do +8. Wartość 0 zaczyna kontur od pierwszego kroku, wartości dodatnie przesuwają go w przód, a ujemne w tył. |
| `A Gate` | Długość nut głosu A | Ustawia długość nut głosu A jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato). |
| `A Octave` | Transpozycja oktawowa głosu A | Przesuwa głos A w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości. |
| `B On` | Głos B | Włącza lub wyłącza głos B, czyli głos fazowy. Wyłączenie natychmiast zwalnia jego nuty, a ustawienia głosu pozostają zapamiętane. |
| `B Rate` | Długość kroku głosu B | Wybiera podstawową długość kroku głosu B: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny ustawia sąsiedni przełącznik B Rate Mode, niezależnie od głosu A. |
| `B Rate Mode` | Tryb długości kroku głosu B | Wybiera wariant rytmiczny podstawowej długości kroku głosu B: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Różne tryby głosów A i B tworzą polirytmię. |
| `B Shape` | Kształt konturu głosu B | Wybiera kształt konturu głosu B: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Kształt działa na tej samej drabinie co głos A, ale z własnym offsetem; Block może grać kilka nut w jednym kroku. |
| `B Offset` | Początkowe przesunięcie głosu B | Ustawia początkowe przesunięcie wzorca głosu B w krokach: od -8 do +8. Do tej wartości co Drift Bars taktów dodawany jest dryf fazy. |
| `B Gate` | Długość nut głosu B | Ustawia długość nut głosu B jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato). |
| `B Octave` | Transpozycja oktawowa głosu B | Przesuwa głos B w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości. |
| `Velocity` | Bazowe velocity nut | Ustawia podstawowe velocity generowanych nut: od 1 do 127. Do tej wartości dodawany jest Accent, gdy nuta wypada na pierwszym stopniu drabiny. |
| `Accent` | Akcent pierwszego stopnia | Ustawia wartość dodawaną do velocity, gdy grany jest pierwszy stopień drabiny: od 0 do 40. Wartość 0 wyłącza akcentowanie. |
| `Hold` | Podtrzymanie akordu | Włącza podtrzymanie: po puszczeniu klawiszy arpeggio gra dalej zapamiętany akord. Kolejny klawisz po puszczeniu wszystkich nut zastępuje akord, a gdy trzymasz jakiś klawisz, nowe nuty dodają się, a powtórzone usuwają. |
| `Groove` | Wybór szablonu groove'u | Wybiera szablon rytmiczny z biblioteki Grooves From Mars albo Off. Szablon przesuwa czasy nut i może modyfikować velocity; działa globalnie na oba głosy. |
| `Amount` | Siła groove'u | Skaluje odchyłki czasowe, random i velocity z szablonu: 0% wyłącza efekt, 100% gra go w pełni, a wartości do 200% mocniej przesuwają nuty. |
| `Quantize` | Kwantyzacja przed groove'em | Ściąga nuty do najbliższego slotu siatki Base, zanim zadziała szablon: 0% zostawia oryginalny rytm, a 100% całkowicie kwantyzuje do wybranej siatki. |
| `Velocity` (strona Playstyle) | Wpływ velocity szablonu | Określa, jak mocno profil velocity szablonu zmienia głośność nut: wartości dodatnie wzmacniają akcenty, ujemne je odwracają, a 0% wyłącza wpływ. |
| `Random` | Humanizacja rytmu | Dodaje deterministyczne losowe odchylenie czasowe każdemu krokowi, do połowy kroku Base przy 100%. Wartość 0% gra idealnie równo, a podgląd zgadza się z playbackiem. |
| `Base` | Siatka odniesienia groove'u | Wybiera siatkę, względem której liczony jest szablon i kwantyzacja: Auto używa naturalnej siatki szablonu (1/8 lub 1/16), a pozostałe opcje wymuszają 1/4, 1/8, 1/16 lub 1/32. |

## Wygląd i routing (Live 12, native-first)

- **Układ 761×168:** po lewej hero LCD `v8ui` 228×152 (`x=8..236`); po prawej trzy pasma po 47 px (`x=248..753`). W widokach `Pattern`/`Ladder` górny rząd to siedem neutralnych diali 55×47 (`Octaves`, `Start`, `Target`, `Evolve`, `Drift Bars`, `Drift Steps`, `Velocity`) na `x=248, 323, 398, 473, 548, 623, 698`, z jednakowymi odstępami **20 px** i bez nagłówków `Process`/`Output`; `Accent` opuścił ten rząd. Wiersz A (`y=60..107`) i wiersz B (`y=112..159`) mają wspólne krawędzie `x=248..753` i jednakowe **15 px odstępy** między sąsiednimi elementami; w wierszu głosu kolejno: litera `A`/`B` (pierwszy element), toggle, menu `Rate`, tab `Mode`, menu `Shape` i trzy diale 48×47. Parametry są podzielone na dwie strony tej samej powierzchni: `Pattern`/`Ladder` pokazują 21 kontrolek arpeggio, a `Playstyle` — 8 kontrolek: w górnym rzędzie `y=30..52` menu `Groove` `[248, 30, 284, 22]`, tab `Base` `[547, 30, 135, 22]` i przycisk `Hold` `[697, 30, 56, 22]` (odstępy 15 px), separator `sep_playstyle_mid` `[248, 70, 505, 1]` oraz pięć diali 56×58 na `y=94`: `Amount` `x=248`, `Quantize` `x=360`, `Velocity` `x=472`, `Random` `x=584` i `Accent` `x=697` (szósty dial w prawej kolumnie pod `Hold`; odstępy 56, 56, 56 i 57 px). Widoczność przełącza `thispatcher` (`ui_visibility`) bezpośrednio z patchera: message boxy `msg_vis_show_arp` / `msg_vis_show_playstyle` wysyłają `script show/hide` dla wszystkich boxów obu stron (wyzwalane przez `prep_view_*`, a startowo przez `delay 30`); silnik wysyła te same komendy przez `this.patcher.message` / outlet 2 jako fallback. `Hold`, `Accent` i kontrolki groove'u startują z `hidden: 1`, a wszystkie pozostają w LOM/automatyzacji. Bez kafelka `Flow`.
- **Color code głosów i separatory:** górny rząd jest neutralny (szare łuki diali przez dynamiczny token `live_control_fg_off_zombie`); `Voice A` używa dynamicznego akcentu `live_lcd_control_fg` (żółty: `#ffad56` w motywach ciemnych, `#ffb901` w jasnych), `Voice B` — `live_lcd_control_fg_alt` (cyjan) (łuki diali, aktywne menu/taby, toggle, pasek głosu, znaczniki/nuty w hero). Tam, gdzie żółty kolidowałby z chromą/statusem, używane są neutralne szarości LCD: aktywna etykieta zakładki widoku `live_lcd_title`, nieaktywna `live_lcd_control_fg_zombie`, a w stopce kropka `Run` i licznik `bar c/L` — `live_lcd_title`. Również cały przycisk `Hold` używa wyłącznie tych szarości (`live_lcd_title` / `live_lcd_control_fg_zombie` / `live_lcd_bg`) — nigdy `live_lcd_control_fg` ani `_alt` — więc nie konkuruje z kolorami głosów A/B. Cienkie neutralne linie `live.line` (`live_surface_frame`) leżą między górnym rzędem a `Voice A`, między `Voice A` a `Voice B` oraz 2 px pod `Voice B` (3 poziome separatory, wyśrodkowane w odstępach), a przy każdym głosie stoi pionowy pasek w kolorze akcentu (`live.line` 2×45 px, po 3 px prześwitu od linii). W górnym rzędzie między `Drift Steps` (koniec 678) a `Velocity` (start 698) stoi pionowy separator `sep_process_output` (`live.line` `[678, 8, 20, 47]`, `orientation: 0`, `justification: 1`, neutralny `live_surface_frame`, `border: 1.0`, `ignoreclick: 1`), dzielący Process od Output w środku 20 px luki.
- **Kontrolki:** 18 `live.dial` z natywnymi etykietami i wartościami (`showname`/`shownumber` domyślne, jawne `needlemode`, `Gate`/`Amount`/`Quantize`/`Velocity`/`Random` w `%`), 5 `live.menu` (m.in. oba `Shape` z 12 opcjami i `Groove` z `Off` + 36 szablonami), 2 `live.toggle` 22×22 (A On / B On), 3 `live.tab` (`Straight | Triplet | Dotted` 108×20 w kolorach głosów oraz neutralny `Base` 135×22 `Auto | 1/4 | 1/8 | 1/16 | 1/32`) oraz 4 `live.text` (3 ukryte jako parametry widoku `Pattern` / `Ladder` / `Playstyle` oraz przycisk parametru `Hold` `[697, 30, 56, 22]` na stronie Playstyle). Diale głosów pokazują krótkie etykiety `Offset`, `Gate`, `Octave`; pierwszym elementem wiersza jest pogrubiona litera `A` / `B` (11 px) przed togglem (bez nagłówków `Voice A` / `Voice B` i bez `On/Off`), a `Rate`, `Mode`, `Shape` to pojedyncze captions `live.comment` umieszczone **nad** swoimi kontrolkami, z dynamicznym `textcolor = themecolor.live_control_fg`; górny rząd nie ma nagłówków.
- **Hero `v8ui` (`metamorphosis_hero.js`):** rysuje wyłącznie well LCD (bez tła całego urządzenia). Kolory czytane są w `paint()` przez `max.getcolor("live_…")`: `lcd_bg`, `lcd_frame`, `lcd_control_fg` (A), `lcd_control_fg_alt` (B), `lcd_title` (neutralny status: stopka `Run` + licznik oraz wykres Playstyle), `display_scale_text`, `spectrum_grid_lines`; `live.colors` (prawy outlet) odświeża rysunek po zmianie motywu. Hero rysuje też 1 px ramkę aktywnej zakładki widoku (na podstawie `S.view`) wokół przycisku `live.text` oraz widok `Playstyle` (placeholder `Groove off` lub neutralny wykres odchyłek z pętlą, opcjonalnym profilem velocity i playheadem).
- **Drabina:** jasne bloki = aktywne stopnie, ciemne = nieaktywne; żółty pasek (`live_lcd_control_fg`) **pod** blokiem = ostatnio zagrany indeks A, cyjanowy **nad** blokiem = ostatnio zagrany indeks B. W widoku `Ladder` pod kaflami nie ma żadnych tekstów podsumowania (`Notes`, `A`, `B`, `Drift` — te wartości są na kontrolkach); bez akordu (brak MIDI) zamiast kafli jest placeholder `Hold a chord`, a przy obu głosach wyłączonych `Voices off`. Status (`Idle` albo `Run · BPM` + licznik taktów `intro k/pre` / `bar c/L`) jest tylko w stopce; w idle stopka nie powtarza `hold a chord to start`.
- **Widoki `Pattern` / `Ladder` / `Playstyle`:** trzy płaskie zakładki `live.text` (`mode: 1`, `rounded: 0`) w nagłówku hero — `Pattern` `[16, 14, 58, 18]`, `Ladder` `[80, 14, 54, 18]`, `Playstyle` `[140, 14, 72, 18]` (odstępy 6 px, marginesy 16 px); wszystkie kolory powierzchni/obramowania (w tym `focusbordercolor`) są związane z `live_lcd_bg`, więc przyciski wtopione są w well i wyglądają jak płaskie napisy (bez zaokrąglonych pigułek), a fokus nie dorysowuje własnej ramki. Aktywna zakładka ma jasnoszarą etykietę `live_lcd_title` (stan „on” `live.text`) oraz 1 px ramkę `live_lcd_frame` rysowaną przez hero tuż na zewnątrz prostokąta przycisku; nieaktywna używa przygaszonej szarości `live_lcd_control_fg_zombie` (token LCD „disabled”) i nie ma ramki (żółty `live_lcd_control_fg` należy do głosu A, więc chroma zakładek go nie używa). Aby stan „on” aktualizował się z komunikatów, obiekty mają `parameter_enable: 1` z `parameter_invisible: 1` w `valueof` (Parameter Visibility Hidden) — nie są widoczne jako parametry Live (lista ma 29 parametrów + Device On). Radio-logika 3-stanowa (`select 0 1` + `set 0/1`) pilnuje, żeby zawsze aktywna była dokładnie jedna zakładka; stan startowy (`Pattern` on, `Ladder`/`Playstyle` off) ustawia `live.thisdevice → delay 30 → set 1/0/0`, a ramka hero domyślnie otacza `Pattern`. Mają polskie Info View; routing: `prepend viewladder` / `prepend viewpattern` / `prepend viewplaystyle` → hero + silnik (widoczność grup przez `thispatcher`).
- **Routing zdarzeń:** hero `v8ui` jest **pierwszym boxem** patchera z `background: 1`, przezroczystym `bgcolor`, `border: 0` i `ignoreclick: 1`; kontrolki nad nim odbierają kliknięcia i pokazują Info View. Silnik wysyła `state <json>` z outletu 1 do hero, a `thispatcher` (`ui_visibility`) dostaje `script hide/show` bezpośrednio z message boxów `msg_vis_show_arp` / `msg_vis_show_playstyle` (oraz zapasowo z outletu 2 silnika); grupy `ARP_UI_NAMES` / `PLAYSTYLE_UI_NAMES` są zgodne między patcherem i silnikiem; `live.colors` i przyciski widoku wchodzą do tego samego inletu hero.

## Build, testy i audyt

```powershell
# w katalogu repo Metamorphosis
python build_grooves.py --check
python build_device.py
python build_presets.py --check
node test_metamorphosis.js
node test_metamorphosis_docs.js
node test_metamorphosis_presets.js
node test_metamorphosis_web.js

# w hubie m4l-devices (zainicjowane submoduły):
python tools/build_all.py Metamorphosis    # przebudowuje Metamorphosis.amxd/.maxpat + walidacja
python tools/test_all.py Metamorphosis     # testy headless: pliki Node (silnik, model docs, presety .adv, web)
```

`build_device.py` działa z dowolnego katalogu, pisze wyłącznie obok siebie (`Path(__file__).resolve().parent`) i przed zapisem waliduje: unikalne id, poprawność patchline'ów (istnienie boxów i indeksów inlet/outlet), hero `v8ui` jako pierwszy box z `background 1`/`ignoreclick 1`, brak `jsui`, 29 parametrów w stałej kolejności (Accent 22., Hold 23. z `[697, 30, 56, 22]`, groove 24–29; ukryte parametry zakładek widoku z `parameter_invisible: 1` nie są liczone), 4 przyciski `live.text` (3 ukryte zakładki widoku `Pattern`/`Ladder`/`Playstyle` + jawny Hold na stronie Playstyle) z polskim Info View, radio-logiką i routingiem do hero, polskie `annotation_name` + `annotation` na każdej kontrolce, brak `hint`, brak stałych kolorów (wszystkie atrybuty kolorów mają dynamiczne wyrażenia `themecolor.live_*`), neutralne łuki górnego rzędu (Process/Output połączone, bez nagłówków), układ górnego rzędu (7 diali 55 px z odstępami 20 px, oba Offset z zakresem -8..8 i needlemode 2) i szerokość 761 px, akcenty A/B (`live_lcd_control_fg` / `live_lcd_control_fg_alt`; chroma/status na neutralnych szarościach `live_lcd_title`/`live_lcd_control_fg_zombie`), 7 separatorów `live.line` z dynamicznymi kolorami (3 poziome + 2 pionowe paski głosów + neutralny `sep_process_output` `[678, 8, 20, 47]` między `Drift Steps` a `Velocity` + ukryty `sep_playstyle_mid`, z tym samym `border`, `justification` i antyaliasowanym renderem co reguły poziome), ukryte zakładki widoku bez własnej ramki fokusa (`focusbordercolor` = `live_lcd_bg`), zgodność obu `Rate` (5 wartości bazowych), `Rate Mode` (3 stany, domyślnie Straight) oraz oba menu `Shape` (12 opcji `SHAPE_OPTIONS`, domyślnie A=Up, B=UpDown). Chunk `.amxd` to `mmmm` (MIDI Effect); `aaaa` spowodowałoby załadowanie jako Audio Effect za instrumentem. Builder wymusza też `is_mpe: 1` (Inspector: „Patch supports MPE”) — bez tej flagi Live nie przekazuje do `midiin` per-nutowego pitch bendu, pressure ani CC 74 z kontrolera MPE. **Aktualny stan (Playstyle):** walidacja obejmuje 29 parametrów (18 diali, 5 menu, 3 taby, 2 toggles, `Accent` na pozycji 22 z `[697, 94, 56, 58]`, `Hold` na pozycji 23 z `[697, 30, 56, 22]`, groove w kolejności 24–29 z domyślnymi `Off/100/0/0/0/Auto`), 3 ukryte zakładki widoku (`Pattern`/`Ladder`/`Playstyle` z geometrią `VIEW_RECTS`, radio 3-stanowe, routing do hero i silnika), 4 widoczne `live.text` (3 zakładki + Hold), 7 separatorów `live.line` (6 arpeggio + ukryty `sep_playstyle_mid` `[248, 70, 505, 1]`), grupy widoczności `ARP_UI_NAMES`/`PLAYSTYLE_UI_NAMES` zgodne z `metamorphosis.js`, `thispatcher` `ui_visibility` podłączony do message boxów `msg_vis_show_arp` / `msg_vis_show_playstyle` (bezpośrednie `script show/hide` z patchera, start z `delay 30`, fallback z outletu 2 silnika), strona Playstyle (menu `Groove` `[248, 30, 284, 22]`, tab `Base` `[547, 30, 135, 22]`, Hold `[697, 30, 56, 22]`, diale 56×58 na `y=94`: `Amount` `x=248`, `Quantize` `x=360`, `Velocity` `x=472`, `Random` `x=584`, `Accent` `x=697`; podpisy `Groove`/`Base`; Hold, Accent i kontrolki groove'u ukryte startowo), polskie Info View na wszystkich 29 kontrolkach i 3 zakładkach oraz obecność `metamorphosis_grooves.js` i `docs/grooves-data.js`.

Testy `test_metamorphosis.js` uruchamiają prawdziwy `metamorphosis.js` w `vm` Node z podstawionymi `Task`/`LiveAPI`/`outlet`: sprawdzają `activeCountAtBar` (2→6, 6→2, static), `driftAtBar`, wszystkie 12 konturów (sekwencje, przypadki brzegowe `A=1,2`, listy `contourIndices`, minimalne okresy), `buildLadder`, pełną tabelę 15 kombinacji `Rate` × `Mode` (etykiety, długości, clamping), scheduler 6 taktów głosu A (48 nut, 2→3→4 nuty, akcent), niezależny scheduler `1/16T` + `1/8.` z Gate, `panic()`, a także `stepInfo` z listą `notes`, `Block` (dyady/górne tria, akcent tylko na indeksie 0, równoczesne Note On/Off, pomijanie nut spoza zakresu), historię `tr`, podgląd `pv` (running/idle, triplet/dotted, voice off, zmiana parametrów, panic, wielonutowe zdarzenia), `sequenceCycle` z dokładnymi triolami/kropkami i kształtami do `Block` włącznie, a także śledzenie tempa na żywo: rejestrację pojedynczego obserwatora `live_set tempo` w `bang()`, aktualizację BPM w idle, ignorowanie `["id", …]` i wartości spoza zakresu, stałe 25 ms startu (przed `clockMs`), zachowanie fazy przy zwolnieniu (120→60) i przyspieszeniu (120→240) w połowie kroku bez pomijania kroków, ciągłość `beat`/`bar`, przeskalowanie `offAt` brzmiących nut, stały rytm ramek `state` co 40 ms (bez burstów 0/4 ms wywołanych krokami lub callbackiem tempa), monotoniczność `beat` przy chaotycznych skokach tempa 20–400 BPM, spójność `pv` z `nextA`/`nextB`, re-anchoring przy `bang()`/`readSong()` w trakcie gry oraz 3-decymalną precyzję `beat`. Sekcja Hold sprawdza zapamiętanie akordu po puszczeniu klawiszy i dalszą grę po 220 ms, zastępowanie akordu nowym klawiszem przy braku trzymanych klawiszy, dodawanie nut i usuwanie przez powtórzone zagranie przy trzymanym klawiszu, wyłączanie Hold (natychmiastowy stop lub pozostawienie trzymanych klawiszy), zachowanie ustawienia Hold przy `panic()` oraz MPE/Ctrl-E (zamrożony szczyt Pressure/CC 74 i ostatni Bend dla zapamiętanych nut, przywracanie snapshotu brzmiącym nutom, identyczne velocity i czasy Note Off po puszczeniu klawiszy, także w trybie single-channel). Osobna sekcja MPE sprawdza parser ekspresji per kanał (Pitch Bend 14-bit, Channel Pressure, CC 74, Poly Aftertouch, running status, reset przy Note On), przekazywanie ekspresji kanałowo w trybie legacy i reset po Note Off, MPE per-note w strefie dolnej (alokacja kanałów member, routing ekspresji tylko z klawisza źródłowego, inicjalna ekspresja źródła, zapamiętane wartości, deduplikacja), pochodzenie stopni drabiny przy duplikatach oktaw, `Block` i dwa głosy na jednym źródle, strefę górną (master 16 pominięty), przejmowanie najstarszej nuty przy wyczerpaniu puli z resetem kanału, `panic()` w MPE (Note Off + resety + czysty stan, zachowana detekcja strefy) oraz niezależność tej samej wysokości na dwóch kanałach. Sekcja MIDI Thru weryfikuje przepuszczanie niekonsumowanych komunikatów (pozostałe CC z running status, Program Change, SysEx z realtime w środku, System Common, Realtime, zachowanie kanałów w MPE, brak przecieku CC 74/120/123/ekspresji/nut oraz miks thru z generowanymi nutami i mapowaną ekspresją).

`test_metamorphosis_docs.js` (uruchamiany również przez `python tools/test_all.py Metamorphosis`) ładuje `docs/model.js` i porównuje go z prawdziwym silnikiem: wszystkie kombinacje Start/Target/Evolve, Drift Bars/Steps, 12 konturów (w tym listy `contourIndices` i okresy), drabinę, tabelę etykiet i `stepMs` dla 15 kombinacji `Rate` × `Mode`, strumienie zdarzeń MIDI symulatora (zmiany akordu, 220 ms tolerancji, wyłączanie głosów, zmiana `Rate` i `Rate Mode`, Hold — latch/zastępowanie/dodawanie/usuwanie/wyłączanie, panic, różne tempa i metrum), `stepInfo` z `evaluateStep` (również lista `notes`), stan Pattern (`lad`, `tr`, `pv`), `cyc` i `sequenceCycle` (w tym dokładny okres dla triol i wartości z kropką) oraz zgodność modelu i silnika dla wielodźwiękowego `Block` (strumień Note On, historia i podgląd). Obejmuje też pełny parytet groove'u: 36 szablonów, `effectiveStep` (timing, quantize, velocity, random, guard) na 60 losowych konfiguracjach oraz `sequenceCycle` z pętlą groove'u w różnych metrum; losowe scenariusze symulatora uwzględniają wszystkie 6 parametrów groove'u. Model dokumentacji nie zależy od DOM, więc działa też w Node. Strona w `docs/` nie zmienia urządzenia — jej dźwięk jest wyłącznie ilustracją Web Audio (domyślnie wyłączony); arkusz zasad pokazuje wszystkie 12 kształtów i reguły `Block`, a pochodzenie każdej nuty widać po kliknięciu w dolnym rollu.

`test_metamorphosis_presets.js` (również przez `python tools/test_all.py Metamorphosis`) sprawdza `presets.json`, 12 plików `.adv` (gzip + XML `MxDeviceMidiEffect`, 29 parametrów w kolejności, zgodność `Name`/`ShortName`/zakresów/enumów z `docs/model.js`, `Hold = Off` i neutralny groove we wszystkich presetach, wartości `Manual`, `PatchSlot`, `LastPresetRef`, `UserName`, rozmiar `.amxd`) oraz pokrycie wszystkich 12 kształtów i 3 trybów rytmu. Testuje też zachowanie muzyczne przez `docs/model.js`: grywalność nut, akcent tylko na indeksie 0, `Block Etude` (`A=3`: `[0+1] ↔ [2]`), `Block Chorus` (`A=6`: `[0+1] ↔ [3+4+5]`), procesy `Additive Bloom` (2→6) i `Subtractive Tide` (6→2) oraz dryf `Phase Canon`. `python build_presets.py --check` dodatkowo porównuje wygenerowane bajty `.adv` z definicjami.

`test_metamorphosis_web.js` sprawdza warstwę webową bez DOM: `docs/timeline.js` (render pojedynczego akordu vs `previewHeld`, zmiany akordu i wspólne nuty przy zawinięciu pętli, addytywny proces i dryf w drugim obiegu, `Block` A=3 w 6/8 z Gate, zgodność `Runner` na żywo z renderem offline dla One i Four, prognozę bez skutków ubocznych, edycję klipu bez resetu procesu) oraz `docs/content.js` (29 parametrów z Info View i geometrią w 761×168, w tym `Hold` i `Accent` na stronie Playstyle oraz strona Playstyle, Hold w symulacji timeline/Runner, groove w `render`/`previewHeld`/`Runner` oraz wykres LCD `Playstyle`, 8 walkthrough × 5 kroków, pięć przepisów Glass: niepuste, różne przebiegi i zadane parametry, a także `On the Beach` i `Telescoping` z sekcji B *Knee Play 2*: pięć czteronutowych drabin, pełna komórka `UpDown`, dziewięć etapów `6→4→3→2→1→2→3→4→6` i zgodność wygenerowanych nut z modelem; brak wzmianek o presetach i plikach na dysku w treści dokumentacji) oraz `docs/panel.js` (paleta i geometria natywnych kontrolek zgodna z `content.js`, formaty wartości jak w Live: `0`, `90 %`, `0` dla Octave, 1-taktowe okno Pattern i komunikaty Ladder). Strona w `docs/` nie zmienia urządzenia — jej dźwięk jest wyłącznie ilustracją Web Audio (domyślnie wyłączony); pełna replika urządzenia i oba piano rolle działają na tym samym modelu reguł co silnik.

Audyt stylu (opcjonalnie, jeśli skill jest zainstalowany):

```powershell
python "$env:USERPROFILE\.config\opencode\skills\max-for-live-design-principles\scripts\audit_amxd.py" Metamorphosis.amxd --native-first
```

## Ograniczenia

- Siatka liczona od startu procesu i tempa odczytywanego przy starcie; zmiana tempa w trakcie utworu nie jest płynnie śledzona.
- Jitter ±6 ms (Task 4 ms) — prototyp, nie sample-accurate; przy szybkich triolach (np. `1/32T`) 4 ms tick jest proporcjonalnie większym krokiem względem długości nuty.
- `Evolve` i `Drift Bars` liczą takty wg metrum Live (dla 6/8 `beatsPerBar = 3`).
- Kształty `Trill`, `Wave`, `Rock`, `Pedal` i `Fifth` używają tylko wybranych stopni aktywnej drabiny (świadome skupienie na fakturze Glassa), a `Block` przy `A>5` pomija stopnie między dolną parą a górnym blokiem; nie należy tego traktować jako błędu procesu addytywnego.
- `Block` zwiększa gęstość nut (2–3 nuty na krok) i zdarzeń w panelu Pattern (limit historii 384 zdarzenia dotyczy pojedynczych nut, nie kroków).
- Presety `.adv` odwołują się ścieżką względną do `Presets/MIDI Effects/Max MIDI Effect/Metamorphosis/Metamorphosis.amxd` w User Library; po zmianie położenia/nazwy folderu urządzenia uruchom ponownie `python build_presets.py --install` (albo popraw `--user-library`). Zmiana schematu parametrów w `build_device.py` wymaga odświeżenia `presets/_template.adv.tmpl` z Live; test presetów wykryje rozjazd nazw, zakresów lub enumów.
- Format `.amxd`: legacy `ampf/ptch` (Max 7+), sprawdzony w Live 12.4.17 Suite.
