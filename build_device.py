"""Build Metamorphosis.amxd (Max for Live MIDI Effect, legacy ampf/ptch container).

Native-first UI for Live 12:
- 29 native live.* parameters (18 dials, 5 menus, 3 tabs, 2 toggles, 1 display
  button) with native labels, values and units,
- no fixed colors on native controls; Process/Output use Live's neutral default theme,
  Voice A / Voice B use dynamic theme accents (live_lcd_control_fg / _alt),
- LCD chrome/status that would collide with Voice A yellow (active view tab
  label, Run status, bar counter) uses neutral LCD greys instead
  (live_lcd_title / live_lcd_control_fg_zombie),
- one read-only v8ui hero (metamorphosis_hero.js) drawing only the Pattern/Ladder/Playstyle
  LCD well with max.getcolor() live theme tokens,
- flat, non-parameter Pattern/Ladder/Playstyle view buttons with Pattern active by default
  (the active tab gets a persistent frame drawn by the hero; Live's focus border
  is disabled),
- English UI text and Polish Info View annotations on every control.

Layout: hero on the left (228x152, with Pattern/Ladder/Playstyle tabs); on the right
Pattern/Ladder show the seven-dial top row plus Voice A/B, while Playstyle shows Hold,
Accent and the six groove controls (29 Live parameters in stable order across two pages).

Uruchomienie (z dowolnego katalogu):
    python build_device.py
Wynik (obok skryptu, w katalogu repo Metamorphosis):
    Metamorphosis.amxd  oraz  Metamorphosis.maxpat
"""
import json
import struct
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT_AMXD = HERE / "Metamorphosis.amxd"
OUT_MAXPAT = HERE / "Metamorphosis.maxpat"
HERO_JS = "metamorphosis_hero.js"

WIDTH = 761
HEIGHT = 168
HERO_RECT = [8.0, 8.0, 228.0, 152.0]

BASE_RATE_OPTIONS = ["1/32", "1/16", "1/8", "1/4", "1/2"]
RATE_MODE_OPTIONS = ["Straight", "Triplet", "Dotted"]
SHAPE_OPTIONS = ["Up", "Down", "UpDown", "DownUp", "OutIn", "InOut",
                 "Trill", "Wave", "Rock", "Pedal", "Fifth", "Block"]
GROOVE_BASE_OPTIONS = ["Auto", "1/4", "1/8", "1/16", "1/32"]
# Groove menu labels come from the curated manifest; generated data must match.
_GROOVE_MANIFEST = json.loads((HERE / "grooves_manifest.json").read_text(encoding="utf-8"))
GROOVE_OPTIONS = ["Off"] + [t["label"] for t in _GROOVE_MANIFEST["templates"]]
assert len(GROOVE_OPTIONS) == 37, "expected Off + 36 curated Grooves From Mars templates"

# Dynamic Live theme accents (fallbacks match the Default theme LCD colours).
# Voice A is Live's yellow/orange LCD accent (live_lcd_control_fg); Voice B is
# cyan (live_lcd_control_fg_alt). Where that yellow would collide with chrome or
# status, neutral LCD greys are used instead: live_lcd_title (bright) and
# live_lcd_control_fg_zombie (dim) for the view tab; live_lcd_title for footer
# status in the hero.
ACCENTS = {
    "A": ("live_lcd_control_fg", [1.0, 0.678431, 0.337255, 1.0]),
    "B": ("live_lcd_control_fg_alt", [0.011765, 0.764706, 0.835294, 1.0]),
    # Process/Output stay neutral grey in every theme (not Live's cyan default arc).
    "N": ("live_control_fg_off_zombie", [0.42, 0.42, 0.42, 1.0]),
}
LCD_BG_TOKEN = "live_lcd_bg"
LCD_BG_FALLBACK = [0.059, 0.059, 0.059, 1.0]
CAPTION_FALLBACK = [0.71, 0.71, 0.71, 1.0]
MONO_FONT = "Ableton Sans Small"
BOLD_FONT = "Ableton Sans Small Bold"

# Info View: annotation_name (polski tytul, <=48 znakow, bez dwukropka) + annotation
# (polski opis 1-3 zdania, konczy sie kropka, <=300 znakow). To NIE parameter_longname.
ANNOTATIONS = {
    "octaves": (
        "Liczba oktaw drabiny",
        "Ustawia liczbę oktaw akordu wchodzących do drabiny: od 1 do 3. Większa wartość rozszerza zakres dostępnych nut i pozwala uzyskać szersze arpeggio.",
    ),
    "startnotes": (
        "Początkowa liczba nut",
        "Ustawia liczbę aktywnych stopni drabiny na początku procesu: od 1 do 12. Jeśli wartość jest mniejsza od Target, nuty są stopniowo dodawane, a jeśli większa — odejmowane.",
    ),
    "targetnotes": (
        "Docelowa liczba nut",
        "Ustawia końcową liczbę aktywnych stopni drabiny: od 1 do 12. Proces zmierza do niej o jeden stopień co Evolve Bars taktów; wartość mniejsza od Start oznacza odejmowanie nut.",
    ),
    "evolvebars": (
        "Tempo zmian drabiny",
        "Określa, co ile taktów zmienia się liczba aktywnych nut: od 1 do 16. Wartość 1 oznacza zmianę co takt, a 2 — co dwa takty.",
    ),
    "driftbars": (
        "Interwał dryfu fazy",
        "Ustawia, co ile taktów głos B przesuwa offset o wartość Drift Steps: od 0 do 16. Wartość 0 wyłącza dryf fazy, a 1 przesuwa głos B co takt.",
    ),
    "driftsteps": (
        "Krok dryfu fazy",
        "Określa, o ile kroków wzorca głos B przesuwa się przy każdym dryfie: od 1 do 8. Większa wartość mocniej rozsuwa głosy A i B.",
    ),
    "aon": (
        "Głos A",
        "Włącza lub wyłącza głos A. Wyłączenie natychmiast zwalnia jego brzmiące nuty, a ustawienia głosu pozostają zapamiętane.",
    ),
    "arate": (
        "Długość kroku głosu A",
        "Wybiera podstawową długość kroku głosu A: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny — prosty, triolowy lub z kropką — ustawia sąsiedni przełącznik A Rate Mode.",
    ),
    "aratemode": (
        "Tryb długości kroku głosu A",
        "Wybiera wariant rytmiczny podstawowej długości kroku głosu A: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Na przykład 1/8 z trybem Triplet daje 1/8T.",
    ),
    "ashape": (
        "Kształt konturu głosu A",
        "Wybiera kształt konturu głosu A: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Trill, Wave, Rock, Pedal i Fifth skupiają się na wybranych stopniach, a Block gra naprzemiennie dolną parę i górny blok (do 3 nut).",
    ),
    "aoffset": (
        "Przesunięcie wzorca głosu A",
        "Przesuwa początek wzorca głosu A o wybraną liczbę kroków: od -8 do +8. Wartość 0 zaczyna kontur od pierwszego kroku, wartości dodatnie przesuwają go w przód, a ujemne w tył.",
    ),
    "agate": (
        "Długość nut głosu A",
        "Ustawia długość nut głosu A jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).",
    ),
    "aoct": (
        "Transpozycja oktawowa głosu A",
        "Przesuwa głos A w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.",
    ),
    "bon": (
        "Głos B",
        "Włącza lub wyłącza głos B, czyli głos fazowy. Wyłączenie natychmiast zwalnia jego nuty, a ustawienia głosu pozostają zapamiętane.",
    ),
    "brate": (
        "Długość kroku głosu B",
        "Wybiera podstawową długość kroku głosu B: 1/32, 1/16, 1/8, 1/4 lub 1/2. Wariant rytmiczny ustawia sąsiedni przełącznik B Rate Mode, niezależnie od głosu A.",
    ),
    "bratemode": (
        "Tryb długości kroku głosu B",
        "Wybiera wariant rytmiczny podstawowej długości kroku głosu B: Straight (prosty), Triplet (triola, 2/3 wartości) lub Dotted (z kropką, 1,5× wartości). Różne tryby głosów A i B tworzą polirytmię.",
    ),
    "bshape": (
        "Kształt konturu głosu B",
        "Wybiera kształt konturu głosu B: Up, Down, UpDown, DownUp, OutIn, InOut, Trill, Wave, Rock, Pedal, Fifth lub Block. Kształt działa na tej samej drabinie co głos A, ale z własnym offsetem; Block może grać kilka nut w jednym kroku.",
    ),
    "boffset": (
        "Początkowe przesunięcie głosu B",
        "Ustawia początkowe przesunięcie wzorca głosu B w krokach: od -8 do +8. Do tej wartości co Drift Bars taktów dodawany jest dryf fazy.",
    ),
    "bgate": (
        "Długość nut głosu B",
        "Ustawia długość nut głosu B jako procent kroku: od 5 do 200%. Wartości powyżej 100% powodują nakładanie się kolejnych nut (legato).",
    ),
    "boct": (
        "Transpozycja oktawowa głosu B",
        "Przesuwa głos B w górę lub w dół o wybraną liczbę oktaw: od -2 do +2. Wartość 0 pozostawia nuty na pierwotnej wysokości.",
    ),
    "velocity": (
        "Bazowe velocity nut",
        "Ustawia podstawowe velocity generowanych nut: od 1 do 127. Do tej wartości dodawany jest Accent, gdy nuta wypada na pierwszym stopniu drabiny.",
    ),
    "accent": (
        "Akcent pierwszego stopnia",
        "Ustawia wartość dodawaną do velocity, gdy grany jest pierwszy stopień drabiny: od 0 do 40. Wartość 0 wyłącza akcentowanie.",
    ),
    "hold": (
        "Podtrzymanie akordu",
        "Włącza podtrzymanie: po puszczeniu klawiszy arpeggio gra dalej zapamiętany akord. Kolejny klawisz po puszczeniu wszystkich nut zastępuje akord, a gdy trzymasz jakiś klawisz, nowe nuty dodają się, a powtórzone usuwają.",
    ),
    "groove": (
        "Wybór szablonu groove'u",
        "Wybiera szablon rytmiczny z biblioteki Grooves From Mars albo Off. Szablon przesuwa czasy nut i może modyfikować velocity; działa globalnie na oba głosy.",
    ),
    "grooveamount": (
        "Siła groove'u",
        "Skaluje odchyłki czasowe, random i velocity z szablonu: 0% wyłącza efekt, 100% gra go w pełni, a wartości do 200% mocniej przesuwają nuty.",
    ),
    "groovequantize": (
        "Kwantyzacja przed groove'em",
        "Ściąga nuty do najbliższego slotu siatki Base, zanim zadziała szablon: 0% zostawia oryginalny rytm, a 100% całkowicie kwantyzuje do wybranej siatki.",
    ),
    "groovevelocity": (
        "Wpływ velocity szablonu",
        "Określa, jak mocno profil velocity szablonu zmienia głośność nut: wartości dodatnie wzmacniają akcenty, ujemne je odwracają, a 0% wyłącza wpływ.",
    ),
    "grooverandom": (
        "Humanizacja rytmu",
        "Dodaje deterministyczne losowe odchylenie czasowe każdemu krokowi, do połowy kroku Base przy 100%. Wartość 0% gra idealnie równo, a podgląd zgadza się z playbackiem.",
    ),
    "groovebase": (
        "Siatka odniesienia groove'u",
        "Wybiera siatkę, względem której liczony jest szablon i kwantyzacja: Auto używa naturalnej siatki szablonu (1/8 lub 1/16), a pozostałe opcje wymuszają 1/4, 1/8, 1/16 lub 1/32.",
    ),
}

# Info View dla płaskich, nieparametrycznych przycisków widoku hero (live.text).
VIEW_ANNOTATIONS = {
    "viewladder": (
        "Widok drabiny",
        "Przełącza panel na drabinę akordu z aktywnymi stopniami i znacznikami ostatnio zagranych nut głosów A i B.",
    ),
    "viewpattern": (
        "Widok przebiegu",
        "Przełącza panel na przebieg generowanych nut w czasie: historię i podgląd kroków głosów A i B, wysokości i długości nut, aktywne stopnie procesu oraz offset głosu B wraz z dryfem.",
    ),
    "viewplaystyle": (
        "Widok Playstyle",
        "Przełącza panel na kontrolki stylu gry: Hold, Accent oraz groove z wykresem odchyłek czasowych szablonu, podglądem pętli i playheadem.",
    ),
}

# --------------------------------------------------------------------------- layout
# Right surface: x 248..753 (505 px). Three 47 px bands: merged neutral top row,
# Voice A row, Voice B row. Every row uses the same 15 px gap between adjacent
# items and the same left/right edges; all rows total 505 px exactly.
ROW_Y = [8.0, 60.0, 112.0]
DIAL_W = 48.0
DIAL_H = 47.0
MENU_H = 20.0
TAB_H = 20.0
TOGGLE = 22.0
GAP = 15.0
RIGHT_X0 = 248.0
RIGHT_X1 = 753.0


def dial_rect(x, y, w=48.0):
    return [float(x), float(y), float(w), DIAL_H]


# Control definitions in Live parameter order (29 parameters).
DIAL_SPECS = [
    # key, jsname, longname, shortname, min, max, init, rect, accent, unitstyle
    # Top row: seven top-row dials 55 px with 20 px gaps across the full
    # 505 px surface (248..753); Velocity is the Output dial. Accent lives on Playstyle.
    ("octaves", "octaves", "Octaves", "Octaves", 1, 3, 2, dial_rect(248, ROW_Y[0], 55), "N", 0),
    ("startnotes", "startnotes", "Start Notes", "Start", 1, 12, 2, dial_rect(323, ROW_Y[0], 55), "N", 0),
    ("targetnotes", "targetnotes", "Target Notes", "Target", 1, 12, 6, dial_rect(398, ROW_Y[0], 55), "N", 0),
    ("evolvebars", "evolvebars", "Evolve Bars", "Evolve", 1, 16, 2, dial_rect(473, ROW_Y[0], 55), "N", 0),
    ("driftbars", "driftbars", "Drift Bars", "Drift Bars", 0, 16, 4, dial_rect(548, ROW_Y[0], 55), "N", 0),
    ("driftsteps", "driftsteps", "Drift Steps", "Drift Steps", 1, 8, 1, dial_rect(623, ROW_Y[0], 55), "N", 0),
    # Visible short names omit the voice prefix: the A/B toggle label already
    # provides the row context. Long names keep A/B for unique automation/LOM identity.
    # Voice row dials: 579, 642, 705 (48 px wide, 15 px gaps).
    ("aoffset", "aoffset", "A Offset", "Offset", -8, 8, 0, dial_rect(579, ROW_Y[1]), "A", 0),
    ("agate", "agate", "A Gate", "Gate", 5, 200, 70, dial_rect(642, ROW_Y[1]), "A", 5),
    ("aoct", "aoct", "A Octave", "Octave", -2, 2, 0, dial_rect(705, ROW_Y[1]), "A", 0),
    ("boffset", "boffset", "B Offset", "Offset", -8, 8, 0, dial_rect(579, ROW_Y[2]), "B", 0),
    ("bgate", "bgate", "B Gate", "Gate", 5, 200, 55, dial_rect(642, ROW_Y[2]), "B", 5),
    ("boct", "boct", "B Octave", "Octave", -2, 2, 0, dial_rect(705, ROW_Y[2]), "B", 0),
    ("velocity", "velocity", "Velocity", "Velocity", 1, 127, 96, dial_rect(698, ROW_Y[0], 55), "N", 0),
    ("accent", "accent", "Accent", "Accent", 0, 40, 12, [697.0, 94.0, 56.0, 58.0], "N", 0),
]

MENU_SPECS = [
    ("arate", "arate", "A Rate", "A Rate", BASE_RATE_OPTIONS, 2,
     [310.0, ROW_Y[1] + 17.0, 52.0, MENU_H], "A"),
    ("ashape", "ashape", "A Shape", "A Shape", SHAPE_OPTIONS, 0,
     [500.0, ROW_Y[1] + 17.0, 64.0, MENU_H], "A"),
    ("brate", "brate", "B Rate", "B Rate", BASE_RATE_OPTIONS, 1,
     [310.0, ROW_Y[2] + 17.0, 52.0, MENU_H], "B"),
    ("bshape", "bshape", "B Shape", "B Shape", SHAPE_OPTIONS, 2,
     [500.0, ROW_Y[2] + 17.0, 64.0, MENU_H], "B"),
]

TAB_SPECS = [
    ("aratemode", "aratemode", "A Rate Mode", "A Rate Mode", RATE_MODE_OPTIONS, 0,
     [377.0, ROW_Y[1] + 17.0, 108.0, TAB_H], "A"),
    ("bratemode", "bratemode", "B Rate Mode", "B Rate Mode", RATE_MODE_OPTIONS, 0,
     [377.0, ROW_Y[2] + 17.0, 108.0, TAB_H], "B"),
]

TOGGLE_SPECS = [
    ("aon", "aon", "A On", "A On", 1, [273.0, ROW_Y[1] + 16.0, TOGGLE, TOGGLE], "A"),
    ("bon", "bon", "B On", "B On", 1, [273.0, ROW_Y[2] + 16.0, TOGGLE, TOGGLE], "B"),
]

# Playstyle page (shown when the Playstyle LCD tab is active). Groove parameters
# are appended after Hold (orders 23..28) so the original 23 indices stay stable.
# Top band: Groove menu, Base tab and Hold button. Bottom: five 56x58 dials;
# the four groove dials sit left, Accent occupies the right column under Hold.
PLAYSTYLE_DIAL_SPECS = [
    ("grooveamount", "grooveamount", "Groove Amount", "Amount", 0, 200, 100,
     [248.0, 94.0, 56.0, 58.0], "N", 5),
    ("groovequantize", "groovequantize", "Groove Quantize", "Quantize", 0, 100, 0,
     [360.0, 94.0, 56.0, 58.0], "N", 5),
    ("groovevelocity", "groovevelocity", "Groove Velocity", "Velocity", -100, 100, 0,
     [472.0, 94.0, 56.0, 58.0], "N", 5),
    ("grooverandom", "grooverandom", "Groove Random", "Random", 0, 100, 0,
     [584.0, 94.0, 56.0, 58.0], "N", 5),
]
GROOVE_MENU_SPECS = [
    ("groove", "groove", "Groove", "Groove", GROOVE_OPTIONS, 0,
     [248.0, 30.0, 284.0, 22.0], "N"),
]
GROOVE_TAB_SPECS = [
    ("groovebase", "groovebase", "Groove Base", "Base", GROOVE_BASE_OPTIONS, 0,
     [547.0, 30.0, 135.0, 22.0], "N"),
]
PLAYSTYLE_CAPTIONS = [
    ("cap_groove", "Groove", [248.0, 12.0, 284.0, 15.0], 9.0, MONO_FONT),
    ("cap_groove_base", "Base", [547.0, 12.0, 135.0, 14.0], 9.0, MONO_FONT),
]
PLAYSTYLE_SEPARATOR = ("sep_playstyle_mid", [248.0, 70.0, 505.0, 1.0])

# Performance latch (stock Arpeggiator presentation): neutral display button on
# the Playstyle page, right column above Accent. It is the 23rd Live parameter.
HOLD_RECT = [697.0, 30.0, 56.0, 22.0]
VIEW_RECTS = {
    "view_pattern": [16.0, 14.0, 58.0, 18.0],
    "view_ladder": [80.0, 14.0, 54.0, 18.0],
    "view_playstyle": [140.0, 14.0, 72.0, 18.0],
}

# One caption per control/group (English, native live.comment, theme text color).
# Top row has no captions. Voice rows: A/B is the first item in the row (10 px),
# then toggle, Rate/Mode/Shape captions directly above their controls.
CAPTIONS = [
    # A/B are the first item in each row and deliberately larger + bold.
    ("cap_a_on", "A", [248.0, ROW_Y[1] + 19.0, 10.0, 16.0], 11.0, BOLD_FONT),
    ("cap_a_rate", "Rate", [310.0, ROW_Y[1] + 1.0, 52.0, 14.0], 9.0, MONO_FONT),
    ("cap_a_mode", "Mode", [377.0, ROW_Y[1] + 1.0, 108.0, 14.0], 9.0, MONO_FONT),
    ("cap_a_shape", "Shape", [500.0, ROW_Y[1] + 1.0, 64.0, 14.0], 9.0, MONO_FONT),
    ("cap_b_on", "B", [248.0, ROW_Y[2] + 19.0, 10.0, 16.0], 11.0, BOLD_FONT),
    ("cap_b_rate", "Rate", [310.0, ROW_Y[2] + 1.0, 52.0, 14.0], 9.0, MONO_FONT),
    ("cap_b_mode", "Mode", [377.0, ROW_Y[2] + 1.0, 108.0, 14.0], 9.0, MONO_FONT),
    ("cap_b_shape", "Shape", [500.0, ROW_Y[2] + 1.0, 64.0, 14.0], 9.0, MONO_FONT),
]


class Patcher:
    def __init__(self):
        self.boxes = []
        self.lines = []
        self.n = 0

    def _id(self, prefix="obj"):
        self.n += 1
        return f"{prefix}-{self.n}"

    def add_box(self, box):
        self.boxes.append({"box": box})
        return box["id"]

    def connect(self, src, outlet, dst, inlet):
        self.lines.append({"patchline": {"destination": [dst, inlet], "source": [src, outlet]}})

    def newobj(self, text, rect, numinlets=1, numoutlets=1, outlettype=None, fid=None):
        oid = fid or self._id()
        self.add_box({
            "id": oid,
            "maxclass": "newobj",
            "numinlets": numinlets,
            "numoutlets": numoutlets,
            "outlettype": outlettype if outlettype is not None else [""] * numoutlets,
            "patching_rect": [float(v) for v in rect],
            "text": text,
        })
        return oid

    def message(self, text, fid=None, rect=None):
        mid = fid or self._id("msg")
        if rect is None:
            rect = [640.0 + (self.n % 5) * 90.0, 600.0 + (self.n % 12) * 24.0, 80.0, 20.0]
        self.add_box({
            "id": mid,
            "maxclass": "message",
            "numinlets": 1,
            "numoutlets": 1,
            "outlettype": [""],
            "patching_rect": [float(v) for v in rect],
            "text": text,
        })
        return mid

    def prepend(self, name, y=None):
        y = y if y is not None else 430.0 + (self.n % 20) * 24.0
        return self.newobj("prepend " + name, [20.0 + (self.n % 8) * 140.0, y, 110.0, 20.0])

    def _valueof(self, longname, shortname, mn, mx, init, ptype, order, enum=None, unitstyle=0.0):
        v = {
            "parameter_initial": [init],
            "parameter_initial_enable": 1,
            "parameter_longname": longname,
            "parameter_modmode": 0,
            "parameter_mmin": float(mn),
            "parameter_mmax": float(mx),
            "parameter_order": order,
            "parameter_shortname": shortname,
            "parameter_type": ptype,
            "parameter_unitstyle": float(unitstyle),
        }
        if enum is not None:
            v["parameter_enum"] = list(enum)
        return v

    def _accent(self, box, accent):
        """Bind accent colour attributes to a dynamic Live theme token."""
        if not accent:
            return
        token, fallback = ACCENTS[accent]
        sa = box.setdefault("saved_attribute_attributes", {})
        if box["maxclass"] == "live.dial":
            attrs = ("dialcolor", "activedialcolor")
        elif box["maxclass"] == "live.menu":
            attrs = ("tricolor", "focusbordercolor")
        elif box["maxclass"] == "live.tab":
            attrs = ("bgoncolor", "activebgoncolor", "focusbordercolor")
        elif box["maxclass"] == "live.toggle":
            attrs = ("bgoncolor", "activebgoncolor")
        else:
            attrs = ()
        for key in attrs:
            box[key] = list(fallback)
            sa[key] = {"expression": "themecolor." + token}
        if box["maxclass"] == "live.tab":
            box["textoncolor"] = list(LCD_BG_FALLBACK)
            sa["textoncolor"] = {"expression": "themecolor." + LCD_BG_TOKEN}

    def live_dial(self, spec, order, hidden=False):
        key, jsname, longname, shortname, mn, mx, init, rect, accent, unitstyle = spec
        title, body = ANNOTATIONS[jsname]
        did = self._id("dial")
        b = {
            "annotation": body,
            "annotation_name": title,
            "appearance": 0,
            "id": did,
            "maxclass": "live.dial",
            "needlemode": 2 if mn < 0 < mx else 1,
            "numinlets": 1,
            "numoutlets": 2,
            "outlettype": ["", "float"],
            "parameter_enable": 1,
            "patching_rect": [30.0 + (order % 10) * 76.0, 360.0 + (order // 10) * 64.0, DIAL_W, DIAL_H],
            "presentation": 1,
            "presentation_rect": list(rect),
            "saved_attribute_attributes": {
                "valueof": self._valueof(longname, shortname, mn, mx, init, 1, order, None, unitstyle),
            },
            "varname": "param_" + key,
        }
        if hidden:
            b["hidden"] = 1
        self._accent(b, accent)
        self.add_box(b)
        pre = self.prepend(jsname)
        self.connect(did, 0, pre, 0)
        self.connect(pre, 0, "engine_js", 0)
        return did

    def live_menu(self, spec, order, hidden=False):
        key, jsname, longname, shortname, enum, init, rect, accent = spec
        title, body = ANNOTATIONS[jsname]
        mid = self._id("menu")
        b = {
            "annotation": body,
            "annotation_name": title,
            "appearance": 0,
            "fontname": MONO_FONT,
            "fontsize": 10.0,
            "id": mid,
            "maxclass": "live.menu",
            "numinlets": 1,
            "numoutlets": 3,
            "outlettype": ["", "", "float"],
            "parameter_enable": 1,
            "patching_rect": [30.0 + (order % 10) * 76.0, 360.0 + (order // 10) * 64.0, rect[2], rect[3]],
            "presentation": 1,
            "presentation_rect": list(rect),
            "saved_attribute_attributes": {
                "valueof": self._valueof(longname, shortname, 0, len(enum) - 1, init, 2, order, enum),
            },
            "varname": "param_" + key,
        }
        if hidden:
            b["hidden"] = 1
        self._accent(b, accent)
        self.add_box(b)
        pre = self.prepend(jsname)
        self.connect(mid, 0, pre, 0)
        self.connect(pre, 0, "engine_js", 0)
        return mid

    def live_tab(self, spec, order, hidden=False):
        key, jsname, longname, shortname, enum, init, rect, accent = spec
        title, body = ANNOTATIONS[jsname]
        tid = self._id("tab")
        b = {
            "annotation": body,
            "annotation_name": title,
            "appearance": 0,
            "fontname": MONO_FONT,
            "fontsize": 8.0,
            "id": tid,
            "maxclass": "live.tab",
            "mode": 0,
            "multiline": 0,
            "num_lines_patching": 1,
            "num_lines_presentation": 1,
            "numinlets": 1,
            "numoutlets": 3,
            "outlettype": ["", "", "float"],
            "parameter_enable": 1,
            "patching_rect": [30.0 + (order % 7) * 130.0, 360.0 + (order // 7) * 64.0, rect[2], rect[3]],
            "presentation": 1,
            "presentation_rect": list(rect),
            "rounded": 2.0,
            "saved_attribute_attributes": {
                "valueof": self._valueof(longname, shortname, 0, len(enum) - 1, init, 2, order, enum),
            },
            "spacing_x": 0.0,
            "spacing_y": 0.0,
            "varname": "param_" + key,
        }
        if hidden:
            b["hidden"] = 1
        self._accent(b, accent)
        self.add_box(b)
        pre = self.prepend(jsname)
        self.connect(tid, 0, pre, 0)
        self.connect(pre, 0, "engine_js", 0)
        return tid

    def live_toggle(self, spec, order, hidden=False):
        key, jsname, longname, shortname, init, rect, accent = spec
        title, body = ANNOTATIONS[jsname]
        tid = self._id("toggle")
        b = {
            "annotation": body,
            "annotation_name": title,
            "appearance": 0,
            "id": tid,
            "maxclass": "live.toggle",
            "numinlets": 1,
            "numoutlets": 1,
            "outlettype": [""],
            "parameter_enable": 1,
            "patching_rect": [30.0 + (order % 10) * 76.0, 360.0 + (order // 10) * 64.0, rect[2], rect[3]],
            "presentation": 1,
            "presentation_rect": list(rect),
            "saved_attribute_attributes": {
                "valueof": self._valueof(longname, shortname, 0, 1, init, 2, order, ["Off", "On"]),
            },
            "varname": "param_" + key,
        }
        if hidden:
            b["hidden"] = 1
        self._accent(b, accent)
        self.add_box(b)
        pre = self.prepend(jsname)
        self.connect(tid, 0, pre, 0)
        self.connect(pre, 0, "engine_js", 0)
        return tid

    def live_hold_button(self, order, hidden=False):
        """Stock-Arpeggiator-style Hold display button (real 23rd Live parameter).

        Lives on the Playstyle page. Neutral grey only: off = dark LCD fill, dim
        grey border, bright grey label; on = bright grey fill + dark label. Never
        uses Voice A/B accent tokens.
        """
        title, body = ANNOTATIONS["hold"]
        hid = "param_hold"
        colors = {
            "bgcolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "activebgcolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "bgoncolor": ("live_lcd_title", CAPTION_FALLBACK),
            "activebgoncolor": ("live_lcd_title", CAPTION_FALLBACK),
            "bordercolor": ("live_lcd_control_fg_zombie", [0.549, 0.549, 0.549, 1.0]),
            "focusbordercolor": ("live_lcd_title", CAPTION_FALLBACK),
            "textcolor": ("live_lcd_title", CAPTION_FALLBACK),
            "activetextcolor": ("live_lcd_title", CAPTION_FALLBACK),
            "textoffcolor": ("live_lcd_title", CAPTION_FALLBACK),
            "activetextoncolor": ("live_lcd_bg", LCD_BG_FALLBACK),
        }
        b = {
            "annotation": body,
            "annotation_name": title,
            "appearance": 0,
            "fontname": MONO_FONT,
            "fontsize": 9.0,
            "id": hid,
            "maxclass": "live.text",
            "mode": 1,
            "numinlets": 1,
            "numoutlets": 2,
            "outlettype": ["", ""],
            "parameter_enable": 1,
            "patching_rect": [30.0 + (order % 10) * 76.0, 360.0 + (order // 10) * 64.0, HOLD_RECT[2], HOLD_RECT[3]],
            "presentation": 1,
            "presentation_rect": list(HOLD_RECT),
            "rounded": 2.0,
            "saved_attribute_attributes": {
                "valueof": self._valueof("Hold", "Hold", 0, 1, 0, 2, order, ["Off", "On"]),
            },
            "text": "Hold",
            "texton": "Hold",
            "varname": "param_hold",
        }
        if hidden:
            b["hidden"] = 1
        for key, (token, fallback) in colors.items():
            b[key] = list(fallback)
            b["saved_attribute_attributes"][key] = {"expression": "themecolor." + token}
        self.add_box(b)
        pre = self.prepend("hold")
        self.connect(hid, 0, pre, 0)
        self.connect(pre, 0, "engine_js", 0)
        return hid

    def live_comment(self, cid, text, rect, fontsize, fontname, hidden=False):
        b = {
            "fontname": fontname,
            "fontsize": float(fontsize),
            "id": cid,
            "maxclass": "live.comment",
            "numinlets": 0,
            "numoutlets": 0,
            "patching_rect": [float(rect[0]), 480.0 + (len(self.boxes) % 12) * 20.0, float(rect[2]), float(rect[3])],
            "presentation": 1,
            "presentation_rect": [float(v) for v in rect],
            "saved_attribute_attributes": {
                "textcolor": {"expression": "themecolor.live_control_fg"},
            },
            "suppressinlet": 1,
            "text": text,
            "textcolor": list(CAPTION_FALLBACK),
            "textjustification": 0,
            "varname": cid,
        }
        if hidden:
            b["hidden"] = 1
        self.add_box(b)
        return cid

    def view_button(self, bid, text, rect, annotation_key):
        """Flat text-style view switch: native live.text blended into the LCD well.

        Live draws default live.text buttons as rounded pills regardless of `rounded`;
        binding every surface/border colour to the LCD tokens makes the button chrome
        disappear into the hero well, leaving flat clickable text with Info View.
        """
        title, body = VIEW_ANNOTATIONS[annotation_key]
        # UI-only radio tab: live.text needs parameter_enable=1 for its on-state to
        # update from messages (verified in Live 12.4.17), but Parameter Visibility
        # Hidden (parameter_invisible inside valueof) keeps it out of Live's 29 params.
        is_pattern = (bid == "view_pattern")
        view_order = {"view_pattern": 29, "view_ladder": 30, "view_playstyle": 31}[bid]
        sa = {
            "valueof": {
                "parameter_longname": "View " + text,
                "parameter_shortname": text,
                "parameter_type": 2,
                "parameter_mmin": 0.0,
                "parameter_mmax": 1.0,
                "parameter_initial_enable": 1,
                "parameter_initial": [1 if is_pattern else 0],
                "parameter_order": view_order,
                "parameter_modmode": 0,
                "parameter_unitstyle": 0.0,
                "parameter_enum": ["Off", "On"],
                "parameter_invisible": 1,
            },
        }
        colors = {
            "bgcolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "activebgcolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "bgoncolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "activebgoncolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "bordercolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            "focusbordercolor": ("live_lcd_bg", LCD_BG_FALLBACK),
            # Neutral greys instead of yellow (which belongs to Voice A):
            # dim LCD zombie grey when off, bright LCD title when on + hero frame.
            "textcolor": ("live_lcd_control_fg_zombie", [0.549, 0.549, 0.549, 1.0]),
            "activetextcolor": ("live_lcd_control_fg_zombie", [0.549, 0.549, 0.549, 1.0]),
            "textoffcolor": ("live_lcd_control_fg_zombie", [0.549, 0.549, 0.549, 1.0]),
            "activetextoncolor": ("live_lcd_title", [0.71, 0.71, 0.71, 1.0]),
        }
        b = {
            "annotation": body,
            "annotation_name": title,
            "appearance": 0,
            "fontname": MONO_FONT,
            "fontsize": 9.0,
            "id": bid,
            "maxclass": "live.text",
            "mode": 1,
            "numinlets": 1,
            "numoutlets": 2,
            "outlettype": ["", ""],
            "parameter_enable": 1,
            "patching_rect": [300.0 + (self.n % 6) * 70.0, 500.0, 56.0, 18.0],
            "presentation": 1,
            "presentation_rect": [float(v) for v in rect],
            "rounded": 0.0,
            "saved_attribute_attributes": sa,
            "text": text,
            "texton": text,
            "varname": bid,
        }
        for key, (token, fallback) in colors.items():
            b[key] = list(fallback)
            sa[key] = {"expression": "themecolor." + token}
        self.add_box(b)
        return bid

    def live_line(self, lid, rect, orientation, token, fallback, border=1.0, hidden=False):
        """Native theme-aware visual separator (live.line with dynamic linecolor)."""
        b = {
            "border": float(border),
            "id": lid,
            "ignoreclick": 1,
            "justification": 1,
            "linecolor": list(fallback),
            "maxclass": "live.line",
            "numinlets": 1,
            "numoutlets": 0,
            "orientation": orientation,
            "patching_rect": [float(rect[0]), 560.0 + (self.n % 8) * 12.0, float(rect[2]), float(rect[3])],
            "presentation": 1,
            "presentation_rect": [float(v) for v in rect],
            "saved_attribute_attributes": {
                "linecolor": {"expression": "themecolor." + token},
            },
            "varname": lid,
        }
        if hidden:
            b["hidden"] = 1
        self.add_box(b)
        return lid

    def hero(self):
        hid = "hero_ui"
        b = {
            "background": 1,
            "bgcolor": [0.0, 0.0, 0.0, 0.0],
            "border": 0,
            "filename": HERO_JS,
            "id": hid,
            "ignoreclick": 1,
            "maxclass": "v8ui",
            "numinlets": 1,
            "numoutlets": 1,
            "outlettype": [""],
            "parameter_enable": 0,
            "patching_rect": [40.0, 160.0, HERO_RECT[2], HERO_RECT[3]],
            "presentation": 1,
            "presentation_rect": list(HERO_RECT),
        }
        self.add_box(b)
        return hid


def build() -> dict:
    p = Patcher()

    # 1) Hero first (background layer, ignores clicks so native controls above keep hit-testing).
    hero = p.hero()

    # 2) Hidden helpers.
    midiin = p.newobj("midiin", [20.0, 220.0, 70.0, 20.0], 0, 1, [""], "midiin_obj")
    engine = p.newobj("js metamorphosis.js", [120.0, 220.0, 200.0, 20.0], 1, 3, ["", "", ""], "engine_js")
    midiout = p.newobj("midiout", [360.0, 220.0, 70.0, 20.0], 1, 0, [], "midiout_obj")
    ui_vis = p.newobj("thispatcher", [120.0, 300.0, 90.0, 20.0], 1, 1, [""], "ui_visibility")
    thisdev = p.newobj("live.thisdevice", [20.0, 260.0, 110.0, 20.0], 0, 3, ["bang", "int", "int"], "thisdev_obj")
    livecolors = p.newobj("live.colors", [150.0, 260.0, 90.0, 20.0], 1, 2, ["", "bang"], "livecolors_obj")
    p.connect(midiin, 0, engine, 0)
    p.connect(thisdev, 0, engine, 0)
    p.connect(engine, 0, midiout, 0)
    p.connect(engine, 1, hero, 0)
    # Engine outlet 2 drives script hide/show on thispatcher: Pattern/Ladder show
    # the arpeggio controls, Playstyle shows Hold, Accent and the groove controls.
    p.connect(engine, 2, ui_vis, 0)
    p.connect(livecolors, 1, hero, 0)

    # 3) Controls in Live parameter order (29 parameters; Accent stays 22nd, Hold
    # 23rd and the six groove parameters are appended 24th-29th so existing
    # automation/LOM indices stay stable). Playstyle-only boxes start hidden
    # (Pattern view is the default): Hold, Accent and the groove controls.
    ordered_controls = [
        ("dial", DIAL_SPECS[0]), ("dial", DIAL_SPECS[1]), ("dial", DIAL_SPECS[2]),
        ("dial", DIAL_SPECS[3]), ("dial", DIAL_SPECS[4]), ("dial", DIAL_SPECS[5]),
        ("toggle", TOGGLE_SPECS[0]), ("menu", MENU_SPECS[0]), ("tab", TAB_SPECS[0]),
        ("menu", MENU_SPECS[1]), ("dial", DIAL_SPECS[6]), ("dial", DIAL_SPECS[7]),
        ("dial", DIAL_SPECS[8]), ("toggle", TOGGLE_SPECS[1]), ("menu", MENU_SPECS[2]),
        ("tab", TAB_SPECS[1]), ("menu", MENU_SPECS[3]), ("dial", DIAL_SPECS[9]),
        ("dial", DIAL_SPECS[10]), ("dial", DIAL_SPECS[11]), ("dial", DIAL_SPECS[12]),
        ("pdial", DIAL_SPECS[13]), ("hold", None),
        ("gmenu", GROOVE_MENU_SPECS[0]),
        ("gdial", PLAYSTYLE_DIAL_SPECS[0]), ("gdial", PLAYSTYLE_DIAL_SPECS[1]),
        ("gdial", PLAYSTYLE_DIAL_SPECS[2]), ("gdial", PLAYSTYLE_DIAL_SPECS[3]),
        ("gtab", GROOVE_TAB_SPECS[0]),
    ]
    for order, (kind, spec) in enumerate(ordered_controls):
        if kind == "dial":
            p.live_dial(spec, order)
        elif kind == "menu":
            p.live_menu(spec, order)
        elif kind == "tab":
            p.live_tab(spec, order)
        elif kind == "toggle":
            p.live_toggle(spec, order)
        elif kind == "hold":
            p.live_hold_button(order, hidden=True)
        elif kind == "gdial":
            p.live_dial(spec, order, hidden=True)
        elif kind == "pdial":
            p.live_dial(spec, order, hidden=True)
        elif kind == "gmenu":
            p.live_menu(spec, order, hidden=True)
        elif kind == "gtab":
            p.live_tab(spec, order, hidden=True)
        else:
            raise AssertionError("unknown control kind: %r" % (kind,))

    # 4) Captions (single label per control/group, horizontal next to menus/tabs/toggles).
    for cid, text, rect, fontsize, fontname in CAPTIONS:
        p.live_comment(cid, text, rect, fontsize, fontname)
    for cid, text, rect, fontsize, fontname in PLAYSTYLE_CAPTIONS:
        p.live_comment(cid, text, rect, fontsize, fontname, hidden=True)

    # 4b) Visual separators for the two voice sections:
    #     - neutral horizontal rules are centred in each 5 px row gap
    #       (y=57 between main row and Voice A, y=109 between Voice A/B) and sit
    #       2 px below Voice B (y=161, 6 px bottom margin);
    #     - colour-coded vertical bars are centred between their two rules:
    #       y=61..106 (Voice A), y=113..158 (Voice B) — 3 px clear above and below;
    #     - a neutral vertical divider splits Process from Output in the
    #       top row. Its line box starts at the gap's left edge and is 1 px wider
    #       than the 15 px gap, so the centered 1 px stroke rasterizes as a
    #       half-covered 2 px rule exactly like the horizontal separators.
    p.live_line("sep_process_voice_a", [248.0, 57.0, 505.0, 1.0], 1,
                "live_surface_frame", [0.30, 0.30, 0.30, 1.0], 1.0)
    p.live_line("sep_voice_a_b", [248.0, 109.0, 505.0, 1.0], 1,
                "live_surface_frame", [0.30, 0.30, 0.30, 1.0], 1.0)
    p.live_line("sep_below_voice_b", [248.0, 161.0, 505.0, 1.0], 1,
                "live_surface_frame", [0.30, 0.30, 0.30, 1.0], 1.0)
    # Neutral 1 px Process/Output divider centred in the 20 px gap between
    # Drift Steps (623..678) and Velocity (698..753). The 20 px line box keeps
    # the same half-pixel anti-aliasing convention as the horizontal rules.
    p.live_line("sep_process_output", [678.0, 8.0, 20.0, 47.0], 0,
                "live_surface_frame", [0.30, 0.30, 0.30, 1.0], 1.0)
    p.live_line("bar_voice_a", [241.0, 61.0, 2.0, 45.0], 0,
                ACCENTS["A"][0], ACCENTS["A"][1], 2.0)
    p.live_line("bar_voice_b", [241.0, 113.0, 2.0, 45.0], 0,
                "live_lcd_control_fg_alt", ACCENTS["B"][1], 2.0)
    # Playstyle page separator (playstyle-only, hidden in Pattern/Ladder views).
    p.live_line(PLAYSTYLE_SEPARATOR[0], PLAYSTYLE_SEPARATOR[1], 1,
                "live_surface_frame", [0.30, 0.30, 0.30, 1.0], 1.0, hidden=True)

    # 5) Flat, non-parameter Pattern / Ladder / Playstyle radio tabs in the hero header.
    #    They are live.text toggles (mode 1): the active one turns its label to
    #    the neutral bright LCD title and gets a hero-drawn frame; the inactive
    #    one stays dim neutral. Clicking the active tab again restores its
    #    on-state instead of leaving both tabs off. Pattern is left and default.
    view_defs = [
        ("pattern", "view_pattern", "Pattern", "viewpattern", VIEW_RECTS["view_pattern"], 1),
        ("ladder", "view_ladder", "Ladder", "viewladder", VIEW_RECTS["view_ladder"], 0),
        ("playstyle", "view_playstyle", "Playstyle", "viewplaystyle", VIEW_RECTS["view_playstyle"], 0),
    ]
    for short, bid, text, cmd, rect, _init in view_defs:
        p.view_button(bid, text, rect, cmd)
    # 3-way radio logic: clicking an inactive tab turns the other two off and sends
    # view<name> to hero + engine; clicking the active tab restores its on-state.
    init_msgs = {}
    for short, bid, text, cmd, rect, init_val in view_defs:
        prep_id = "prep_view_" + short
        prep = p.newobj("prepend " + cmd, [20.0 + len(short) * 160.0, 700.0, 120.0, 20.0], 1, 1, [""], prep_id)
        sel = p.newobj("select 0 1", [640.0, 640.0 + len(short) * 26.0, 90.0, 20.0], 1, 2, ["", ""],
                       "sel_view_" + short)
        restore = p.message("set 1", fid="msg_view_" + short + "_restore")
        p.connect(bid, 0, sel, 0)
        p.connect(sel, 0, restore, 0)
        p.connect(restore, 0, bid, 0)
        p.connect(sel, 1, prep, 0)
        p.connect(prep, 0, hero, 0)
        p.connect(prep, 0, "engine_js", 0)
        for o_short, o_bid, _ot, _oc, _or, _oi in view_defs:
            if o_short == short:
                continue
            off_msg = p.message("set 0", fid="msg_view_" + o_short + "_off_by_" + short)
            p.connect(sel, 1, off_msg, 0)
            p.connect(off_msg, 0, o_bid, 0)
        init_msgs[short] = p.message("set %d" % init_val, fid="msg_init_view_" + short)
    # Initial radio state on device load: Pattern on (bright label + frame), Ladder
    # and Playstyle off. live.thisdevice bang -> delay 30 waits until the live.text
    # boxes/colours exist (loadbang does not fire in a M4L device; verified in Live 12.4.17).
    init_delay = p.newobj("delay 30", [1180.0, 630.0, 70.0, 20.0], 1, 1, [""], "view_init_delay")
    p.connect(thisdev, 0, init_delay, 0)
    for short, bid, _text, _cmd, _rect, _init in view_defs:
        p.connect(init_delay, 0, init_msgs[short], 0)
        p.connect(init_msgs[short], 0, bid, 0)

    # 5b) Direct patcher-side visibility (independent of engine JS):
    # one comma-separated message box per page sends script show/hide for every
    # box varname to thispatcher. prep_view_* drives both hero/engine and this.
    arp_names = ARP_CONTROL_VARS + ARP_CAPTION_IDS + ARP_LINE_IDS
    playstyle_names = PLAYSTYLE_CONTROL_VARS + PLAYSTYLE_CAPTION_IDS + PLAYSTYLE_LINE_IDS
    msg_vis_arp = p.message(
        ", ".join(["script show " + n for n in arp_names] + ["script hide " + n for n in playstyle_names]),
        fid="msg_vis_show_arp")
    msg_vis_playstyle = p.message(
        ", ".join(["script show " + n for n in playstyle_names] + ["script hide " + n for n in arp_names]),
        fid="msg_vis_show_playstyle")
    for short in ("pattern", "ladder"):
        p.connect("prep_view_" + short, 0, msg_vis_arp, 0)
    p.connect("prep_view_playstyle", 0, msg_vis_playstyle, 0)
    p.connect(msg_vis_arp, 0, ui_vis, 0)
    p.connect(msg_vis_playstyle, 0, ui_vis, 0)
    # initial page = Pattern/Ladder: show arp, hide playstyle (after radio init)
    p.connect(init_delay, 0, msg_vis_arp, 0)

    patcher = {
        "fileversion": 1,
        "appversion": {"major": 7, "minor": 3, "revision": 4, "architecture": "x64", "modernui": 1},
        "rect": [40.0, 60.0, 1120.0, 720.0],
        "openrect": [0.0, 0.0, 0.0, float(HEIGHT)],
        "bglocked": 0,
        "openinpresentation": 1,
        "default_fontsize": 10.0,
        "default_fontface": 0,
        "default_fontname": "Arial",
        "gridonopen": 1,
        "gridsize": [8.0, 8.0],
        "gridsnaponopen": 1,
        "objectsnaponopen": 1,
        "statusbarvisible": 2,
        "toolbarvisible": 1,
        "lefttoolbarpinned": 0,
        "toptoolbarpinned": 0,
        "righttoolbarpinned": 0,
        "bottomtoolbarpinned": 0,
        "toolbars_unpinned_last_save": 0,
        "tallnewobj": 0,
        "boxanimatetime": 500,
        "enablehscroll": 1,
        "enablevscroll": 1,
        "devicewidth": float(WIDTH),
        "description": "Metamorphosis — additive and phase-shifting arpeggiator (Philip Glass-inspired)",
        "digest": "",
        "tags": "",
        "style": "",
        "subpatcher_template": "",
        "title": "Metamorphosis",
        # "Patch supports MPE" w Inspectorze Max for Live: bez tego Live nie
        # przekazuje do midiin/MPE per-nutowego pitch bendu, pressure ani CC74.
        "is_mpe": 1,
        "boxes": p.boxes,
        "lines": p.lines,
        "dependency_cache": [],
        "latency": 0,
        "autosave": 0,
    }
    return patcher


def pack_amxd(patcher: dict) -> bytes:
    doc = {"patcher": patcher}
    js = json.dumps(doc, ensure_ascii=False, indent="\t").encode("utf-8")
    payload = js + b"\x00"
    # "mmmm" = Max MIDI Effect (Live recognises the device type from the chunk type).
    header = b"ampf" + b"\x04\x00\x00\x00" + b"mmmm" + b"meta" + b"\x04\x00\x00\x00" + b"\x00\x00\x00\x00" + b"ptch"
    return header + struct.pack("<I", len(payload)) + payload


CONTROL_CLASSES = ("live.dial", "live.menu", "live.toggle", "live.tab", "live.text")
EXPECTED_SHORTNAMES = [
    "Octaves", "Start", "Target", "Evolve", "Drift Bars", "Drift Steps",
    "A On", "A Rate", "A Rate Mode", "A Shape", "Offset", "Gate", "Octave",
    "B On", "B Rate", "B Rate Mode", "B Shape", "Offset", "Gate", "Octave",
    "Velocity", "Accent", "Hold",
    "Groove", "Amount", "Quantize", "Velocity", "Random", "Base",
]
EXPECTED_PARAM_COUNT = len(EXPECTED_SHORTNAMES)  # 29
ARP_CONTROL_VARS = [
    "param_octaves", "param_startnotes", "param_targetnotes", "param_evolvebars",
    "param_driftbars", "param_driftsteps",
    "param_aon", "param_arate", "param_aratemode", "param_ashape", "param_aoffset", "param_agate", "param_aoct",
    "param_bon", "param_brate", "param_bratemode", "param_bshape", "param_boffset", "param_bgate", "param_boct",
    "param_velocity",
]
ARP_CAPTION_IDS = ["cap_a_on", "cap_a_rate", "cap_a_mode", "cap_a_shape",
                   "cap_b_on", "cap_b_rate", "cap_b_mode", "cap_b_shape"]
ARP_LINE_IDS = ["sep_process_voice_a", "sep_voice_a_b", "sep_below_voice_b",
                "sep_process_output", "bar_voice_a", "bar_voice_b"]
PLAYSTYLE_CONTROL_VARS = ["param_hold", "param_accent", "param_groove", "param_grooveamount",
                          "param_groovequantize", "param_groovevelocity", "param_grooverandom",
                          "param_groovebase"]
PLAYSTYLE_CAPTION_IDS = ["cap_groove", "cap_groove_base"]
PLAYSTYLE_LINE_IDS = ["sep_playstyle_mid"]
PL_CHARS = set("ąćęłńóśźżĄĆĘŁŃÓŚŹŻ")
COLOR_KEYS = (
    "bgcolor", "activebgcolor", "bgoncolor", "activebgoncolor",
    "textcolor", "textoncolor", "textoffcolor", "activetextcolor", "activetextoncolor",
    "bordercolor", "focusbordercolor", "tricolor", "hltcolor", "hlttextcolor",
    "dialcolor", "activedialcolor", "fgdialcolor", "activefgdialcolor",
    "needlecolor", "activeneedlecolor", "linecolor",
)


def _theme_expr(box, key):
    return box.get("saved_attribute_attributes", {}).get(key, {}).get("expression", "")


def validate(patcher: dict) -> None:
    """Sanity checks before writing Metamorphosis.amxd (repo convention)."""
    boxes = [bx["box"] for bx in patcher["boxes"]]
    ids = [b.get("id") for b in boxes]
    assert len(ids) == len(set(ids)), "duplicate box ids"
    by_id = {b["id"]: b for b in boxes}

    for line in patcher["lines"]:
        pl = line["patchline"]
        src_id, src_out = pl["source"]
        dst_id, dst_in = pl["destination"]
        assert src_id in by_id and dst_id in by_id, f"patchline to missing box: {pl}"
        src, dst = by_id[src_id], by_id[dst_id]
        assert 0 <= int(src_out) < int(src.get("numoutlets", 0)), f"bad outlet: {pl}"
        assert 0 <= int(dst_in) < int(dst.get("numinlets", 0)), f"bad inlet: {pl}"

    visible = [b for b in boxes if b.get("presentation") == 1]
    assert visible, "no visible presentation objects"
    first = visible[0]
    assert first.get("maxclass") == "v8ui", "first visible box must be the v8ui hero"
    assert first.get("filename") == HERO_JS, "hero must use " + HERO_JS
    assert first.get("background") == 1 and first.get("ignoreclick") == 1, "hero must be transparent background layer"
    assert first.get("bgcolor") == [0.0, 0.0, 0.0, 0.0] and first.get("border") == 0, "hero must not paint device chrome"
    assert first.get("presentation_rect") == HERO_RECT, "hero rect changed"
    assert not any(b.get("maxclass") == "jsui" for b in boxes), "legacy jsui must not be present"
    assert len([b for b in boxes if b.get("maxclass") == "v8ui"]) == 1, "exactly one v8ui hero"

    max_bottom = 0.0
    for b in visible:
        r = b.get("presentation_rect", [0, 0, 0, 0])
        assert all(float(v).is_integer() for v in r), f"fractional presentation rect: {b.get('id')} {r}"
        assert r[0] >= 0 and r[1] >= 0 and r[0] + r[2] <= WIDTH + 0.001 and r[1] + r[3] <= HEIGHT + 0.001, \
            f"visible box outside {WIDTH}x{HEIGHT}: {b.get('id')} {r}"
        max_bottom = max(max_bottom, r[1] + r[3])
    assert max_bottom <= HEIGHT - 6 + 0.001, f"content bottom too low: {max_bottom}"
    assert WIDTH < 1000 and HEIGHT <= 169

    # Engine + display + theme-refresh connections.
    engine = by_id.get("engine_js")
    assert engine and engine.get("text") == "js metamorphosis.js", "missing js metamorphosis.js object"
    hero_id = first["id"]
    assert any(pl["patchline"]["source"] == ["engine_js", 1] and pl["patchline"]["destination"] == [hero_id, 0]
               for pl in patcher["lines"]), "engine outlet 1 must feed hero inlet 0"
    assert any(b.get("maxclass") == "newobj" and b.get("text") == "midiin" for b in boxes)
    assert any(b.get("maxclass") == "newobj" and b.get("text") == "midiout" for b in boxes)
    assert patcher.get("is_mpe") == 1, \
        "is_mpe=1 is required so Live forwards MPE per-note data (bend/pressure/CC74) to midiin"
    assert any(b.get("maxclass") == "newobj" and b.get("text") == "live.thisdevice" for b in boxes)
    lc_ids = [b["id"] for b in boxes if b.get("maxclass") == "newobj" and b.get("text") == "live.colors"]
    assert len(lc_ids) == 1, "missing live.colors theme refresh object"
    assert any(pl["patchline"]["source"] == [lc_ids[0], 1] and pl["patchline"]["destination"] == [hero_id, 0]
               for pl in patcher["lines"]), "live.colors right outlet must bang hero"

    # 23 Live parameters in stable order + Polish Info View + native-first styling.
    def hidden_param(b):
        return bool(b.get("saved_attribute_attributes", {}).get("valueof", {}).get("parameter_invisible"))

    param_controls = [b for b in boxes if b.get("parameter_enable") == 1 and not hidden_param(b)]
    controls = [b for b in boxes if b.get("maxclass") in CONTROL_CLASSES and not hidden_param(b)]
    assert len(param_controls) == EXPECTED_PARAM_COUNT, f"expected 29 parameters, got {len(param_controls)}"
    assert len(controls) == EXPECTED_PARAM_COUNT, f"expected 29 parameter controls, got {len(controls)}"
    shortnames, longnames = [], []
    controls_by_short = {}
    for b in controls:
        label = b.get("varname") or b.get("id")
        assert b.get("hint") is None, f"popup hint not allowed on {label}"
        title = b.get("annotation_name") or ""
        body = b.get("annotation") or ""
        assert 2 <= len(title) <= 48 and not title.rstrip().endswith((":", ".")), f"bad annotation_name on {label}: {title!r}"
        assert 40 <= len(body) <= 300 and body.rstrip().endswith(".") and "\n" not in body, f"bad annotation on {label}"
        assert any(ch in body for ch in PL_CHARS), f"annotation on {label} must be Polish"
        vo = b["saved_attribute_attributes"]["valueof"]
        shortnames.append(vo["parameter_shortname"])
        longnames.append(vo["parameter_longname"])
        # Long names stay unique (A/B prefixes) while visible short names may repeat
        # across rows (Offset/Gate/Octave in Voice A and Voice B).
        controls_by_short[vo["parameter_longname"]] = b
        assert 0 < len(vo["parameter_longname"]) <= 64 and ": " not in vo["parameter_longname"], f"longname on {label}"
        assert vo["parameter_longname"] != body, f"longname duplicates Info View body on {label}"
        if b["maxclass"] == "live.dial":
            assert b.get("appearance") == 0, f"dial appearance: {label}"
            assert b.get("showname") != 0 and b.get("shownumber") != 0, f"dial must keep native labels/values: {label}"
            want_mode = 2 if vo["parameter_mmin"] < 0 < vo["parameter_mmax"] else 1
            assert b.get("needlemode") == want_mode, f"dial {label} must set needlemode={want_mode}"
        elif b["maxclass"] == "live.menu":
            assert b.get("fontname") == MONO_FONT, f"menu font: {label}"
        elif b["maxclass"] == "live.tab":
            assert b.get("appearance") == 0 and b.get("rounded") == 2.0, f"tab style: {label}"
            assert b.get("multiline") == 0 and b.get("num_lines_presentation") == 1
            assert b.get("spacing_x") == 0.0 and b.get("spacing_y") == 0.0
            assert b.get("fontname") == MONO_FONT, f"tab font: {label}"
        elif b["maxclass"] == "live.toggle":
            assert b.get("appearance") == 0, f"toggle appearance: {label}"
        elif b["maxclass"] == "live.text":
            assert b.get("appearance") == 0 and b.get("mode") == 1, f"Hold display button style: {label}"
            assert b.get("fontname") == MONO_FONT, f"Hold button font: {label}"
        for key in COLOR_KEYS:
            if key in b:
                assert _theme_expr(b, key).startswith("themecolor."), \
                    f"fixed color {key} on {label} (must bind themecolor.*)"
    assert shortnames == EXPECTED_SHORTNAMES, f"parameter order changed: {shortnames}"
    assert len(set(longnames)) == EXPECTED_PARAM_COUNT, "parameter_longname values must be unique"
    assert [b["maxclass"] for b in controls].count("live.dial") == 18
    assert [b["maxclass"] for b in controls].count("live.menu") == 5
    assert [b["maxclass"] for b in controls].count("live.toggle") == 2
    assert [b["maxclass"] for b in controls].count("live.tab") == 3
    assert [b["maxclass"] for b in controls].count("live.text") == 1

    # Hold: 23rd parameter, stock-Arpeggiator-style display button on Playstyle.
    # Off = LCD bg + neutral grey border/label; On = neutral grey fill + dark label.
    hold_box = controls_by_short["Hold"]
    hold_vo = hold_box["saved_attribute_attributes"]["valueof"]
    assert hold_box["maxclass"] == "live.text", "Hold must be a display-style live.text button"
    assert hold_box["id"] == "param_hold" and hold_box["varname"] == "param_hold"
    assert hold_box.get("text") == "Hold" and hold_box.get("texton") == "Hold"
    assert hold_vo["parameter_enum"] == ["Off", "On"] and hold_vo["parameter_initial"] == [0], \
        "Hold enum/default must be Off/On with Off default"
    assert hold_vo["parameter_order"] == 22, "Hold must remain the 23rd parameter"
    # Groove parameters are appended after Hold (orders 23..28).
    groove_orders = {
        "Groove": 23, "Groove Amount": 24, "Groove Quantize": 25,
        "Groove Velocity": 26, "Groove Random": 27, "Groove Base": 28,
    }
    for lname, order in groove_orders.items():
        assert controls_by_short[lname]["saved_attribute_attributes"]["valueof"]["parameter_order"] == order, \
            f"{lname} order must be {order}"
    # Defaults/ranges: all six params are neutral so existing presets keep their sound.
    gv = lambda name: controls_by_short[name]["saved_attribute_attributes"]["valueof"]
    assert gv("Groove")["parameter_enum"] == GROOVE_OPTIONS and gv("Groove")["parameter_initial"] == [0]
    assert gv("Groove Base")["parameter_enum"] == GROOVE_BASE_OPTIONS and gv("Groove Base")["parameter_initial"] == [0]
    assert (gv("Groove Amount")["parameter_mmin"], gv("Groove Amount")["parameter_mmax"], gv("Groove Amount")["parameter_initial"]) == (0.0, 200.0, [100])
    assert (gv("Groove Quantize")["parameter_mmin"], gv("Groove Quantize")["parameter_mmax"], gv("Groove Quantize")["parameter_initial"]) == (0.0, 100.0, [0])
    assert (gv("Groove Velocity")["parameter_mmin"], gv("Groove Velocity")["parameter_mmax"], gv("Groove Velocity")["parameter_initial"]) == (-100.0, 100.0, [0])
    assert (gv("Groove Random")["parameter_mmin"], gv("Groove Random")["parameter_mmax"], gv("Groove Random")["parameter_initial"]) == (0.0, 100.0, [0])
    assert controls_by_short["Groove"]["maxclass"] == "live.menu"
    assert controls_by_short["Groove Base"]["maxclass"] == "live.tab"
    assert controls_by_short["Groove Velocity"].get("needlemode") == 2, "Groove Velocity must be bipolar"
    for name in ("Groove Amount", "Groove Quantize", "Groove Velocity", "Groove Random"):
        assert gv(name)["parameter_unitstyle"] == 5.0, f"{name} must use % unitstyle"
        b = controls_by_short[name]
        assert b["maxclass"] == "live.dial"
        for key in ("dialcolor", "activedialcolor"):
            assert _theme_expr(b, key) == "themecolor.live_control_fg_off_zombie", f"{name} must be neutral"
    for name in ("Groove", "Groove Base"):
        b = controls_by_short[name]
        for key in ("bgoncolor", "activebgoncolor", "tricolor"):
            if key in b:
                assert _theme_expr(b, key) == "themecolor.live_control_fg_off_zombie", f"{name} must be neutral ({key})"
    assert hold_box["presentation_rect"] == HOLD_RECT, "Hold button rect changed"
    for key, token in (
        ("bgcolor", "live_lcd_bg"), ("activebgcolor", "live_lcd_bg"),
        ("bgoncolor", "live_lcd_title"), ("activebgoncolor", "live_lcd_title"),
        ("bordercolor", "live_lcd_control_fg_zombie"), ("focusbordercolor", "live_lcd_title"),
        ("textcolor", "live_lcd_title"), ("activetextcolor", "live_lcd_title"),
        ("textoffcolor", "live_lcd_title"), ("activetextoncolor", "live_lcd_bg"),
    ):
        assert _theme_expr(hold_box, key) == "themecolor." + token, \
            f"Hold {key} must use neutral LCD token {token}"
    assert not any(k in hold_box for k in COLOR_KEYS if not _theme_expr(hold_box, k).startswith("themecolor.")), \
        "Hold button has fixed colors"
    for forbidden in ("live_lcd_control_fg", "live_lcd_control_fg_alt", "live_control_fg"):
        assert not any(_theme_expr(hold_box, k) == "themecolor." + forbidden for k in COLOR_KEYS), \
            f"Hold must not use voice/global accent token {forbidden}"

    # Units: Gate in %, everything else native.
    for prefix in ("A", "B"):
        gate = controls_by_short[prefix + " Gate"]
        assert gate["saved_attribute_attributes"]["valueof"]["parameter_unitstyle"] == 5.0, \
            f"{prefix} Gate must use % unitstyle"
    for name in ("A Offset", "B Offset", "A Octave", "B Octave", "Velocity", "Accent",
                 "Octaves", "Start Notes", "Target Notes", "Evolve Bars", "Drift Bars", "Drift Steps"):
        assert controls_by_short[name]["saved_attribute_attributes"]["valueof"]["parameter_unitstyle"] == 0.0

    # Offset: native-Arpeggiator-style pattern rotation, bipolar -8..8, default 0.
    for prefix in ("A", "B"):
        off_box = controls_by_short[prefix + " Offset"]
        off_vo = off_box["saved_attribute_attributes"]["valueof"]
        assert off_box["maxclass"] == "live.dial", f"{prefix} Offset must be a live.dial"
        assert off_vo["parameter_mmin"] == -8.0 and off_vo["parameter_mmax"] == 8.0, \
            f"{prefix} Offset range must be -8..8"
        assert off_vo["parameter_initial"] == [0], f"{prefix} Offset default must be 0"
        assert off_box.get("needlemode") == 2, f"{prefix} Offset must use bipolar needle"

    # Color code: Process/Output neutral grey; voices A/B dynamic theme accents.
    neutral_keys = {"Octaves", "Start Notes", "Target Notes", "Evolve Bars", "Drift Bars", "Drift Steps",
                    "Velocity", "Accent"}
    for name in neutral_keys:
        b = controls_by_short[name]
        for key in ("dialcolor", "activedialcolor"):
            assert _theme_expr(b, key) == "themecolor.live_control_fg_off_zombie", \
                f"neutral control {name} must use the neutral grey dynamic arc ({key})"
        bad = [k for k in COLOR_KEYS if k in b and k not in ("dialcolor", "activedialcolor")]
        assert not bad, f"neutral control {name} has unexpected color overrides: {bad}"
    for prefix, token in (("A", "live_lcd_control_fg"), ("B", "live_lcd_control_fg_alt")):
        for short, key in ((prefix + " On", "bgoncolor"), (prefix + " Rate", "tricolor"),
                           (prefix + " Shape", "tricolor"), (prefix + " Offset", "dialcolor"),
                           (prefix + " Gate", "dialcolor"), (prefix + " Octave", "dialcolor")):
            assert _theme_expr(controls_by_short[short], key) == "themecolor." + token, short
    for short, token in (("A Rate Mode", "live_lcd_control_fg"), ("B Rate Mode", "live_lcd_control_fg_alt")):
        b = controls_by_short[short]
        assert b["maxclass"] == "live.tab" and b["saved_attribute_attributes"]["valueof"]["parameter_enum"] == RATE_MODE_OPTIONS
        assert _theme_expr(b, "bgoncolor") == "themecolor." + token, short
        assert _theme_expr(b, "textoncolor") == "themecolor.live_lcd_bg"

    # Rate / Shape enums + defaults preserved.
    for prefix, rate_init, shape_init in (("A", [2], 0), ("B", [1], 2)):
        rate_box = controls_by_short[prefix + " Rate"]
        rate_vo = rate_box["saved_attribute_attributes"]["valueof"]
        assert rate_box["maxclass"] == "live.menu" and rate_vo["parameter_enum"] == BASE_RATE_OPTIONS
        assert rate_vo["parameter_initial"] == rate_init
        shape_box = controls_by_short[prefix + " Shape"]
        shape_vo = shape_box["saved_attribute_attributes"]["valueof"]
        assert shape_box["maxclass"] == "live.menu", f"{prefix} Shape must be live.menu"
        assert shape_vo["parameter_enum"] == SHAPE_OPTIONS, f"{prefix} Shape enum mismatch"
        assert shape_vo["parameter_initial"] == [shape_init], f"{prefix} Shape default changed"
        assert shape_vo["parameter_mmin"] == 0 and shape_vo["parameter_mmax"] == len(SHAPE_OPTIONS) - 1
    assert len(SHAPE_OPTIONS) == 12

    # Captions: English, single label per control/group, dynamic theme text color, no Flow.
    captions = [b for b in visible if b.get("maxclass") == "live.comment"]
    assert len(captions) == len(CAPTIONS) + len(PLAYSTYLE_CAPTIONS), \
        f"expected {len(CAPTIONS) + len(PLAYSTYLE_CAPTIONS)} captions, got {len(captions)}"
    cap_by_id = {b.get("id"): b for b in captions}
    assert cap_by_id["cap_groove"]["text"] == "Groove" and cap_by_id["cap_groove_base"]["text"] == "Base"
    for cid in PLAYSTYLE_CAPTION_IDS:
        assert cap_by_id[cid].get("hidden") == 1, f"playstyle caption {cid} must start hidden"
    for cid in ARP_CAPTION_IDS:
        assert cap_by_id[cid].get("hidden") is None, f"arp caption {cid} must start visible"
    cap_texts = [b.get("text") for b in captions]
    assert "Flow" not in cap_texts, "Flow tile must be removed"
    assert "Process" not in cap_texts and "Output" not in cap_texts, \
        "Process/Output captions removed: top row is one merged neutral section"
    assert "Voice A" not in cap_texts and "Voice B" not in cap_texts, "voice section captions removed"
    assert "On" not in cap_texts, "toggle captions are A/B, not On"
    assert "Hold" not in cap_texts, "Hold label is part of the display button, not a caption"
    assert cap_texts.count("A") == 1 and cap_texts.count("B") == 1, "expected one A and one B toggle label"
    for prefix, row in (("A", ROW_Y[1]), ("B", ROW_Y[2])):
        menus = [controls_by_short[prefix + " Rate"], controls_by_short[prefix + " Shape"]]
        for b in menus:
            assert b["presentation_rect"][1] == row + 17.0
        tab = controls_by_short[prefix + " Rate Mode"]
        assert tab["presentation_rect"][1] == row + 17.0

    # Top row + shared grid: seven 55 px dials with equal 20 px gaps across the
    # full 505 px surface (248..753). Accent has moved to the Playstyle page.
    by_var = {b.get("varname"): b for b in boxes if b.get("varname")}
    top_vars = ["param_octaves", "param_startnotes", "param_targetnotes", "param_evolvebars",
                "param_driftbars", "param_driftsteps", "param_velocity"]
    top_rects = [by_var[v]["presentation_rect"] for v in top_vars]
    assert top_rects[0][0] == 248.0 and top_rects[-1][0] + top_rects[-1][2] == 753.0, \
        "top row must span the full right surface"
    for i, r in enumerate(top_rects):
        assert r[2:] == [55.0, 47.0], f"top dial rect: {top_vars[i]} {r}"
        if i:
            prev = top_rects[i - 1]
            assert r[0] - (prev[0] + prev[2]) == 20.0, f"top gap != 20 px before {top_vars[i]}"
    for prefix, tag, row in (("A", "a", ROW_Y[1]), ("B", "b", ROW_Y[2])):
        order = [
            ("cap_%s_on" % tag, "label"),
            ("param_%son" % tag, "control"),
            ("param_%srate" % tag, "control"),
            ("param_%sratemode" % tag, "control"),
            ("param_%sshape" % tag, "control"),
            ("param_%soffset" % tag, "control"),
            ("param_%sgate" % tag, "control"),
            ("param_%soct" % tag, "control"),
        ]
        rects = [by_var[v]["presentation_rect"] for v, _ in order]
        # A/B is the first item in the row (x=248), 15 px before the toggle, bold + large.
        assert rects[0][0] == 248.0 and rects[0][2] == 10.0, f"voice {prefix} label must start the row"
        letter = by_var["cap_%s_on" % tag]
        assert letter["fontname"] == BOLD_FONT and letter["fontsize"] == 11.0, \
            f"voice {prefix} letter must be bold 11 px"
        assert rects[1][0] == 273.0, f"voice {prefix} toggle must follow its letter after 15 px"
        for i in range(1, len(rects)):
            prev, cur = rects[i - 1], rects[i]
            assert cur[0] - (prev[0] + prev[2]) == 15.0, \
                f"voice {prefix} gap != 15 px before {order[i][0]}"
        assert rects[-1][0] + rects[-1][2] == 753.0, f"voice {prefix} row must end at 753"
    for b in captions:
        assert len(str(b.get("text", ""))) <= 40, f"caption too long: {b.get('text')}"
        assert _theme_expr(b, "textcolor") == "themecolor.live_control_fg", \
            f"caption must bind dynamic text color: {b.get('id')}"
        for key in COLOR_KEYS:
            if key in b and key != "textcolor":
                assert _theme_expr(b, key).startswith("themecolor."), f"caption fixed color {key}: {b.get('id')}"

    # Visual separators: neutral horizontal rules, colour-coded voice bars and
    # the neutral Process/Output divider.
    lines = {b.get("varname"): b for b in visible if b.get("maxclass") == "live.line"}
    horizontal = {"sep_process_voice_a", "sep_voice_a_b", "sep_below_voice_b"}
    assert set(lines) == horizontal | {"bar_voice_a", "bar_voice_b", "sep_process_output", "sep_playstyle_mid"}, \
        f"expected 7 separators, got {sorted(lines)}"
    psep = lines["sep_playstyle_mid"]
    assert psep["orientation"] == 1 and psep["presentation_rect"] == PLAYSTYLE_SEPARATOR[1] and psep.get("hidden") == 1
    assert _theme_expr(psep, "linecolor") == "themecolor.live_surface_frame"
    for key in horizontal:
        b = lines[key]
        assert b["orientation"] == 1 and b["presentation_rect"][2] == 505.0, f"bad horizontal separator: {key}"
        assert _theme_expr(b, "linecolor") == "themecolor.live_surface_frame", f"{key} must use neutral theme line"
        assert b["border"] == 1.0 and b["justification"] == 1 and b["ignoreclick"] == 1, \
            f"horizontal separator style: {key}"
    assert [lines[k]["presentation_rect"][1] for k in ("sep_process_voice_a", "sep_voice_a_b", "sep_below_voice_b")] \
        == [57.0, 109.0, 161.0], "voice rules must be centred in the row gaps / 2 px below Voice B"
    sep = lines["sep_process_output"]
    assert sep["orientation"] == 0 and sep["presentation_rect"] == [678.0, 8.0, 20.0, 47.0], \
        "process/output separator must sit centred in the 20 px gap between Drift Steps and Velocity"
    assert _theme_expr(sep, "linecolor") == _theme_expr(lines["sep_voice_a_b"], "linecolor") \
        and sep["border"] == lines["sep_voice_a_b"]["border"] == 1.0 \
        and sep["justification"] == lines["sep_voice_a_b"]["justification"] \
        and sep["ignoreclick"] == 1, \
        "process/output separator must match the horizontal voice rules (neutral, 1 px, centred, click-through)"
    for key, y, token in (("bar_voice_a", 61.0, "live_lcd_control_fg"),
                          ("bar_voice_b", 113.0, "live_lcd_control_fg_alt")):
        b = lines[key]
        assert b["orientation"] == 0 and b["presentation_rect"][1:] == [y, 2.0, 45.0], f"bad voice bar: {key}"
        assert _theme_expr(b, "linecolor") == "themecolor." + token, f"{key} must use its voice accent"
        assert b["border"] == 2.0 and b["ignoreclick"] == 1, f"voice bar style: {key}"
    for b in lines.values():
        assert _theme_expr(b, "linecolor").startswith("themecolor."), f"separator fixed color: {b.get('varname')}"

    # Flat, non-parameter Pattern/Ladder/Playstyle radio tabs: active label colour
    # in the native control + persistent hero-drawn frame; native focus border is off.
    # Hold is a separate live.text parameter button on the Playstyle page.
    view_buttons = [b for b in boxes if b.get("maxclass") == "live.text" and hidden_param(b)]
    assert len(view_buttons) == 3, f"expected 3 hidden view buttons, got {len(view_buttons)}"
    assert len([b for b in visible if b.get("maxclass") == "live.text"]) == 4, \
        "expected 4 live.text buttons (Pattern, Ladder, Playstyle, Hold)"

    def linked(src, out, dst, inn):
        return any(pl["patchline"]["source"] == [src, out] and pl["patchline"]["destination"] == [dst, inn]
                   for pl in patcher["lines"])

    thisdev_id = by_id["thisdev_obj"]["id"]
    init_delay_id = by_id["view_init_delay"]["id"]
    assert linked(thisdev_id, 0, init_delay_id, 0), "view init delay not driven by live.thisdevice"

    # Visibility: the patcher itself sends script show/hide messages directly to
    # thispatcher (msg_vis_show_arp / msg_vis_show_playstyle, one comma-separated
    # message box per page, triggered by prep_view_* and initialized after delay 30).
    # This works in Live presentation regardless of JS load/caching. Engine outlet 2
    # remains as a redundant JS fallback -> same thispatcher.
    vis_id = by_id["ui_visibility"]["id"]
    assert by_id["ui_visibility"]["text"] == "thispatcher"
    assert linked("engine_js", 2, vis_id, 0), "engine outlet 2 must drive thispatcher visibility"
    assert by_id["engine_js"].get("numoutlets") == 3, "engine must expose 3 outlets"
    vis_arp = by_id["msg_vis_show_arp"]
    vis_playstyle = by_id["msg_vis_show_playstyle"]
    assert vis_arp["maxclass"] == "message" and vis_playstyle["maxclass"] == "message"
    arp_names_all = ARP_CONTROL_VARS + ARP_CAPTION_IDS + ARP_LINE_IDS
    playstyle_names_all = PLAYSTYLE_CONTROL_VARS + PLAYSTYLE_CAPTION_IDS + PLAYSTYLE_LINE_IDS
    for name in arp_names_all:
        assert ("script show " + name) in vis_arp["text"], f"show arp missing {name}"
        assert ("script hide " + name) in vis_playstyle["text"], f"hide arp missing {name}"
    for name in playstyle_names_all:
        assert ("script hide " + name) in vis_arp["text"], f"hide playstyle missing {name}"
        assert ("script show " + name) in vis_playstyle["text"], f"show playstyle missing {name}"
    assert linked("msg_vis_show_arp", 0, vis_id, 0) and linked("msg_vis_show_playstyle", 0, vis_id, 0)
    assert linked("prep_view_pattern", 0, "msg_vis_show_arp", 0)
    assert linked("prep_view_ladder", 0, "msg_vis_show_arp", 0)
    assert linked("prep_view_playstyle", 0, "msg_vis_show_playstyle", 0)
    assert linked(init_delay_id, 0, "msg_vis_show_arp", 0), "initial visibility must show arp page"
    # Groups must exactly match the names used by the engine and the patcher boxes.
    engine_src = (HERE / "metamorphosis.js").read_text(encoding="utf-8")
    for group_name, names in (("ARP_UI_NAMES", arp_names_all),
                              ("PLAYSTYLE_UI_NAMES", playstyle_names_all)):
        assert group_name in engine_src
        for varname in names:
            assert varname in engine_src, f"{varname} missing from engine {group_name}"
            assert varname in by_id or any(b.get("varname") == varname for b in boxes), \
                f"visibility group references missing box {varname}"
    for varname in playstyle_names_all:
        box = by_id.get(varname) or next(b for b in boxes if b.get("varname") == varname)
        assert box.get("hidden") == 1, f"playstyle-only box {varname} must start hidden (Pattern view)"
    for varname in arp_names_all:
        box = by_id.get(varname) or next(b for b in boxes if b.get("varname") == varname)
        assert box.get("hidden") is None, f"arp box {varname} must start visible"
    # The three view tabs and hero stay visible in every view; Hold is Playstyle-only.
    assert hold_box.get("hidden") == 1, "Hold must start hidden on Pattern view"
    assert all(b.get("hidden") is None for b in view_buttons)

    view_specs = {
        "view_pattern": dict(text="Pattern", cmd="prepend viewpattern", short="pattern",
                             rect=VIEW_RECTS["view_pattern"], initial=1, order=29),
        "view_ladder": dict(text="Ladder", cmd="prepend viewladder", short="ladder",
                            rect=VIEW_RECTS["view_ladder"], initial=0, order=30),
        "view_playstyle": dict(text="Playstyle", cmd="prepend viewplaystyle", short="playstyle",
                               rect=VIEW_RECTS["view_playstyle"], initial=0, order=31),
    }
    assert [b["id"] for b in view_buttons] == ["view_pattern", "view_ladder", "view_playstyle"], \
        "header tabs must be ordered Pattern, Ladder, Playstyle"
    # Header buttons fit inside the 228 px hero well with 16 px side margins and no overlap.
    header_rects = [by_id[bid]["presentation_rect"]
                    for bid in ("view_pattern", "view_ladder", "view_playstyle")]
    assert header_rects[0][0] == 16.0 and header_rects[-1][0] + header_rects[-1][2] == 212.0, \
        "header buttons must span 16..212 inside the hero (symmetric 16 px margins)"
    for prev, cur in zip(header_rects, header_rects[1:]):
        assert cur[0] - (prev[0] + prev[2]) == 6.0, f"header tabs must have equal 6 px gaps: {prev} {cur}"
    for b in view_buttons:
        bid = b["id"]
        spec = view_specs[bid]
        vo = b.get("saved_attribute_attributes", {}).get("valueof", {})
        assert b.get("parameter_enable") == 1 and vo.get("parameter_invisible") == 1, \
            f"view button must be a Hidden parameter-mode live.text: {bid}"
        assert vo.get("parameter_type") == 2 and vo.get("parameter_enum") == ["Off", "On"], \
            f"view button hidden enum must be Off/On: {bid}"
        assert vo.get("parameter_initial") == [spec["initial"]], f"view button initial radio state: {bid}"
        assert vo.get("parameter_order") == spec["order"], f"view button order: {bid}"
        assert b.get("presentation_rect") == spec["rect"], f"view button position: {bid}"
        assert b not in param_controls, f"hidden view button must not count as a Live parameter: {bid}"
        assert b.get("mode") == 1, f"view button must be a radio-style toggle (mode 1): {bid}"
        assert b.get("text") == spec["text"] and b.get("texton") == spec["text"], f"view button text: {bid}"
        assert b.get("rounded") == 0.0, "view buttons must be flat (rounded: 0), not rounded"
        for key in ("bgcolor", "activebgcolor", "bgoncolor", "activebgoncolor", "bordercolor", "focusbordercolor"):
            assert _theme_expr(b, key) == "themecolor.live_lcd_bg", \
                f"view button must blend into the hero well ({key}): {bid}"
        for key in ("textcolor", "activetextcolor", "textoffcolor"):
            assert _theme_expr(b, key) == "themecolor.live_lcd_control_fg_zombie", \
                f"inactive view label must use the dim neutral LCD grey ({key}): {bid}"
        assert _theme_expr(b, "activetextoncolor") == "themecolor.live_lcd_title", \
            f"active view label must use the bright neutral LCD title, not Voice A yellow: {bid}"
        assert not any(k in b for k in COLOR_KEYS if not _theme_expr(b, k).startswith("themecolor.")), \
            f"view button has fixed colors: {bid}"
        title = b.get("annotation_name") or ""
        body = b.get("annotation") or ""
        assert 2 <= len(title) <= 48 and not title.rstrip().endswith((":", ".")), f"bad annotation_name on {bid}"
        assert 40 <= len(body) <= 300 and body.rstrip().endswith(".") and "\n" not in body, \
            f"bad annotation on {bid}"
        assert any(ch in body for ch in PL_CHARS), f"annotation on {bid} must be Polish"
        # 3-way radio wiring: off restores on; on turns the two other tabs off and
        # sends view<name> to hero + engine (engine also toggles control visibility).
        short = spec["short"]
        sel, restore = "sel_view_" + short, "msg_view_" + short + "_restore"
        init = "msg_init_view_" + short
        assert by_id[sel]["text"] == "select 0 1"
        assert by_id[restore]["text"] == "set 1"
        assert by_id[init]["text"] == ("set 1" if spec["initial"] else "set 0")
        assert linked(bid, 0, sel, 0), f"{bid} not wired to {sel}"
        assert linked(sel, 0, restore, 0) and linked(restore, 0, bid, 0), f"{bid} off-state restore missing"
        others = [o for o in view_specs if o != bid]
        for o_bid in others:
            o_short = view_specs[o_bid]["short"]
            off_msg = "msg_view_" + o_short + "_off_by_" + short
            assert by_id[off_msg]["text"] == "set 0"
            assert linked(sel, 1, off_msg, 0) and linked(off_msg, 0, o_bid, 0), \
                f"{bid} must switch {o_bid} off"
        prep_ids = [x["id"] for x in boxes if x.get("maxclass") == "newobj" and x.get("text") == spec["cmd"]]
        assert len(prep_ids) == 1, f"missing helper {spec['cmd']}"
        assert linked(sel, 1, prep_ids[0], 0), f"{bid} not wired to {spec['cmd']}"
        assert linked(prep_ids[0], 0, hero_id, 0), f"{spec['cmd']} not wired to hero"
        assert linked(prep_ids[0], 0, "engine_js", 0), f"{spec['cmd']} not wired to engine visibility"
        assert linked(init_delay_id, 0, init, 0) and linked(init, 0, bid, 0), f"{bid} initial state missing"

    # Playstyle page grid: Groove menu + Base + Hold across the top; five 56x58
    # dials below (four groove dials, Accent in the right column under Hold).
    gmenu = controls_by_short["Groove"]
    gbase = controls_by_short["Groove Base"]
    assert gmenu["presentation_rect"] == GROOVE_MENU_SPECS[0][6]
    assert gbase["presentation_rect"] == GROOVE_TAB_SPECS[0][6]
    assert hold_box["presentation_rect"] == HOLD_RECT
    playstyle_top = [gmenu, gbase, hold_box]
    assert playstyle_top[0]["presentation_rect"][0] == 248.0 \
        and playstyle_top[-1]["presentation_rect"][0] + playstyle_top[-1]["presentation_rect"][2] == 753.0
    assert all(b["presentation_rect"][1] == 30.0 and b["presentation_rect"][3] == 22.0 for b in playstyle_top)
    for i in range(1, len(playstyle_top)):
        prev = playstyle_top[i - 1]["presentation_rect"]
        cur = playstyle_top[i]["presentation_rect"]
        assert cur[0] - (prev[0] + prev[2]) == 15.0, f"playstyle top gap != 15 before index {i}"
    gdial_names = ("Groove Amount", "Groove Quantize", "Groove Velocity", "Groove Random", "Accent")
    gdial_rects = [controls_by_short[name]["presentation_rect"] for name in gdial_names]
    assert gdial_rects[0][0] == 248.0 and gdial_rects[-1][0] + gdial_rects[-1][2] == 753.0
    for i, r in enumerate(gdial_rects):
        assert r[2:] == [56.0, 58.0] and r[1] == 94.0, f"playstyle dial rect {gdial_names[i]}: {r}"
        if i:
            prev = gdial_rects[i - 1]
            want_gap = 57.0 if i == len(gdial_rects) - 1 else 56.0
            assert r[0] - (prev[0] + prev[2]) == want_gap, \
                f"playstyle dial gap != {want_gap} before {gdial_names[i]}"
    accent_rect, hold_rect = gdial_rects[-1], hold_box["presentation_rect"]
    assert accent_rect[0] == hold_rect[0] and accent_rect[2] == hold_rect[2], \
        "Accent must align in the right column under Hold"
    assert psep["presentation_rect"][1] == 70.0 and gdial_rects[0][1] == 94.0
    for cid, expected_x, expected_w in (("cap_groove", 248.0, 284.0), ("cap_groove_base", 547.0, 135.0)):
        assert cap_by_id[cid]["presentation_rect"][0] == expected_x
        assert cap_by_id[cid]["presentation_rect"][2] == expected_w
        assert cap_by_id[cid]["presentation_rect"][1] + cap_by_id[cid]["presentation_rect"][3] <= gmenu["presentation_rect"][1]

    # Hero JS and generated groove data exist next to the device.
    assert (HERE / HERO_JS).is_file(), f"missing hero script {HERO_JS}"
    assert (HERE / "metamorphosis_grooves.js").is_file(), "missing generated groove data JS"
    assert (HERE / "docs" / "grooves-data.js").is_file(), "missing generated docs groove data"
    print("sanity: v8ui hero + theme colors + 29 native controls + color-coded voices + "
          "7 separators + 3 flat view tabs + Playstyle page + Polish Info View + 3-band layout")


if __name__ == "__main__":
    patcher = build()
    validate(patcher)
    blob = pack_amxd(patcher)
    assert blob[:4] == b"ampf" and blob[8:12] == b"mmmm" and blob[24:28] == b"ptch"
    OUT_AMXD.write_bytes(blob)
    OUT_MAXPAT.write_text(json.dumps({"patcher": patcher}, ensure_ascii=False, indent="\t"), encoding="utf-8")
    print("wrote", OUT_AMXD.name, len(blob), "bytes;", len(patcher["boxes"]), "boxes;", len(patcher["lines"]), "lines")
    print("wrote", OUT_MAXPAT.name)
