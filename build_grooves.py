#!/usr/bin/env python3
"""Build embedded Metamorphosis groove data from Grooves From Mars (.agr).

Usage (from the Metamorphosis repo root):
    python build_grooves.py                 # regenerate JS data files
    python build_grooves.py --check         # verify generated files are current
    python build_grooves.py --list          # print the curated template table
    python build_grooves.py --source PATH   # override the pack's Ableton folder

Inputs:
    grooves_manifest.json   curated list (id, label, category, source, base)
    <pack>/Ableton/**/*.agr  gzip-compressed Ableton groove XML (read locally)

Outputs (committed, loaded by the device and by the offline docs):
    metamorphosis_grooves.js   global METAMORPHOSIS_GROOVES for Max js include()
    docs/grooves-data.js       global METAMORPHOSIS_GROOVES for the browser/docs

Only timing offsets and velocity multipliers are extracted. No audio or raw .agr
files are copied. The pack is credited in the generated data and README.
"""
from __future__ import annotations

import argparse
import gzip
import json
import math
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
MANIFEST = HERE / "grooves_manifest.json"
OUT_ENGINE = HERE / "metamorphosis_grooves.js"
OUT_DOCS = HERE / "docs" / "grooves-data.js"
DEFAULT_SOURCE = Path(r"D:\studio\grooves\Grooves From Mars\Ableton")

OFFSET_SCALE = 1000       # offsets stored as integer thousandths of a beat
VELOCITY_SCALE = 1000     # normalized velocity factors stored x1000
EPS = 1e-6
EXPECTED_TEMPLATES = 36


def fail(msg: str) -> "NoReturn":
    print("ERROR: " + msg, file=sys.stderr)
    raise SystemExit(1)


def _float(el, path: str, default=None):
    node = el.find(path)
    if node is None:
        if default is not None:
            return default
        fail("missing XML element " + path)
    return float(node.attrib["Value"])


def parse_agr(path: Path) -> dict:
    """Parse one Ableton .agr groove (gzip XML) into name, loop and note markers."""
    if not path.is_file():
        fail("missing groove file: %s" % path)
    try:
        with gzip.open(path, "rt", encoding="utf-8") as fh:
            xml_text = fh.read()
    except OSError as exc:
        fail("cannot read %s: %s" % (path, exc))
    try:
        root = ET.fromstring(xml_text)
    except ET.ParseError as exc:
        fail("invalid XML in %s: %s" % (path, exc))
    groove = root.find("Groove")
    if groove is None:
        fail("no <Groove> in " + str(path))
    name_el = groove.find("Name")
    name = (name_el.attrib.get("Value") if name_el is not None else path.stem).strip()
    clip = groove.find("Clip/Value/MidiClip")
    if clip is None:
        fail("no MidiClip in " + str(path))
    loop = clip.find("Loop")
    if loop is None:
        fail("no Loop in " + str(path))
    loop_start = _float(loop, "LoopStart")
    loop_end = _float(loop, "LoopEnd")
    loop_beats = loop_end - loop_start
    if not (loop_beats > 0):
        fail("non-positive loop length in %s" % path)
    notes = []
    for ev in clip.findall("Notes/KeyTracks/KeyTrack/Notes/MidiNoteEvent"):
        if ev.attrib.get("IsEnabled", "true").lower() == "false":
            continue
        t = float(ev.attrib["Time"]) - loop_start
        vel = float(ev.attrib.get("Velocity", "127"))
        notes.append((t, max(0.0, min(127.0, vel))))
    if not notes:
        fail("groove has no enabled notes: %s" % path)
    notes.sort(key=lambda n: n[0])
    # Collapse simultaneous markers (keep the loudest one); chords in a groove
    # template describe one timing slot, not several independent offsets.
    dedup = []
    for t, v in notes:
        if dedup and abs(t - dedup[-1][0]) < 1e-5:
            if v > dedup[-1][1]:
                dedup[-1] = (dedup[-1][0], v)
        else:
            dedup.append((t, v))
    return {"name": name, "loopBeats": loop_beats, "notes": dedup}


def wrap_delta(d: float, period: float) -> float:
    """Smallest signed equivalent of d modulo period."""
    return ((d + period * 0.5) % period) - period * 0.5


def extract_template(entry: dict, source_root: Path) -> dict:
    rel = entry["source"].replace("\\", "/")
    base = float(entry["base"])
    if not (base > 0):
        fail("%s: base must be positive" % entry["id"])
    parsed = parse_agr(source_root / rel)
    loop_beats = parsed["loopBeats"]
    slots_f = loop_beats / base
    slots = int(round(slots_f))
    if abs(slots_f - slots) > 1e-6 or slots < 1:
        fail("%s: loop %.4f beats is not a whole number of %.4f-beat slots"
             % (entry["id"], loop_beats, base))
    half = base * 0.5
    offsets = []
    marker_vels = []
    assigned = []
    for j in range(slots):
        slot_t = j * base
        best = None  # (delta, velocity, abs delta)
        for t, vel in parsed["notes"]:
            d = wrap_delta(t - slot_t, loop_beats)
            if abs(d) > half + EPS:
                continue
            ad = abs(d)
            # Nearest marker wins; on an exact tie prefer the later marker
            # (delayed offbeat = musical swing, not an anticipation).
            if (best is None or ad < best[2] - EPS or
                    (abs(ad - best[2]) <= EPS and d > best[0])):
                best = (d, vel, ad)
        if best is None:
            offsets.append(0.0)
            marker_vels.append(127.0)
            assigned.append(False)
        else:
            offsets.append(best[0])
            marker_vels.append(best[1])
            assigned.append(True)
        if abs(offsets[-1]) > half + 1e-4:
            fail("%s: offset %.4f outside +/-base/2" % (entry["id"], offsets[-1]))
    if not any(abs(o) > 5e-4 for o in offsets) and entry["category"] not in ("straight", "velocity"):
        fail("%s: no usable timing offsets extracted" % entry["id"])
    # Velocity profile: normalize assigned marker velocities around their mean
    # so a loud/quiet template shapes accents without globally attenuating notes.
    used = [v for v, ok in zip(marker_vels, assigned) if ok]
    varied = bool(used) and (max(used) - min(used) > 4.0)
    velocities = None
    if varied:
        mean = sum(used) / len(used)
        if mean <= 0:
            mean = 127.0
        velocities = []
        for v, ok in zip(marker_vels, assigned):
            factor = 1.0 if not ok else max(0.25, min(2.0, v / mean))
            velocities.append(int(round(factor * VELOCITY_SCALE)))
    offsets_i = [int(round(o * OFFSET_SCALE)) for o in offsets]
    return {
        "id": entry["id"],
        "label": entry["label"],
        "category": entry["category"],
        "source": rel,
        "name": parsed["name"],
        "loopBeats": int(round(loop_beats)) if abs(loop_beats - round(loop_beats)) < 1e-6 else round(loop_beats, 4),
        "baseBeats": base,
        "offsets": offsets_i,
        "velocities": velocities,
    }


def evaluate_offset(tpl: dict, beat: float) -> float:
    """Reference evaluation (same linear interpolation as the runtime)."""
    offsets = [o / OFFSET_SCALE for o in tpl["offsets"]]
    n = len(offsets)
    loop = float(tpl["loopBeats"])
    x = (beat % loop) / tpl["baseBeats"]
    i = int(math.floor(x)) % n
    f = x - math.floor(x)
    j = (i + 1) % n
    return offsets[i] * (1.0 - f) + offsets[j] * f


def validate_template(tpl: dict) -> None:
    tid = tpl["id"]
    n = len(tpl["offsets"])
    loop = float(tpl["loopBeats"])
    base = tpl["baseBeats"]
    if n != int(round(loop / base)):
        fail("%s: offset count %d does not match loop/base" % (tid, n))
    if tpl["velocities"] is not None and len(tpl["velocities"]) != n:
        fail("%s: velocity count mismatch" % tid)
    half = base * 0.5 * OFFSET_SCALE + 1
    if any(abs(o) > half for o in tpl["offsets"]):
        fail("%s: offset out of range" % tid)
    # On arp grids aligned to the template base (or coarser), 100% timing must
    # stay strictly ordered without relying on the runtime guard.
    for mult in (1, 2, 4, 8):
        step = base * mult
        count = int(round(loop / step))
        prev = -1e9
        for k in range(count):
            b = k * step
            anchor = round(b / base) * base
            x = b + evaluate_offset(tpl, anchor)
            if x <= prev + 1e-6:
                fail("%s: timing collapses on aligned grid step %.4f" % (tid, step))
            prev = x


def build_data(manifest: dict, source_root: Path) -> dict:
    entries = manifest.get("templates", [])
    if len(entries) != EXPECTED_TEMPLATES:
        fail("manifest has %d templates, expected %d" % (len(entries), EXPECTED_TEMPLATES))
    ids = [e["id"] for e in entries]
    labels = [e["label"] for e in entries]
    if len(set(ids)) != len(ids):
        fail("duplicate template ids in manifest")
    if len(set(labels)) != len(labels):
        fail("duplicate template labels in manifest")
    if any(l.lower() == "off" for l in labels):
        fail("template label 'Off' is reserved for the menu's disabled entry")
    templates = []
    for entry in entries:
        for key in ("id", "label", "category", "source", "base"):
            if key not in entry:
                fail("manifest entry missing %s: %r" % (key, entry))
        tpl = extract_template(entry, source_root)
        validate_template(tpl)
        templates.append(tpl)
    return {
        "version": 1,
        "pack": manifest.get("pack", "Grooves From Mars"),
        "attribution": manifest.get("attribution", "Grooves From Mars"),
        "templates": templates,
    }


def _js_payload(data: dict) -> str:
    rows = []
    for t in data["templates"]:
        vel = "null" if t["velocities"] is None else "[" + ",".join(str(v) for v in t["velocities"]) + "]"
        off = "[" + ",".join(str(v) for v in t["offsets"]) + "]"
        rows.append(
            '    {"id":%s,"label":%s,"category":%s,"name":%s,"source":%s,"loopBeats":%s,"baseBeats":%s,"offsets":%s,"velocities":%s}'
            % (json.dumps(t["id"]), json.dumps(t["label"]), json.dumps(t["category"]),
               json.dumps(t["name"]), json.dumps(t["source"]), json.dumps(t["loopBeats"]),
               json.dumps(t["baseBeats"]), off, vel)
        )
    return (
        "{\n"
        '  "version": %s,\n'
        '  "pack": %s,\n'
        '  "attribution": %s,\n'
        '  "offsetScale": %d,\n'
        '  "velocityScale": %d,\n'
        '  "templates": [\n%s\n  ]\n'
        "}" % (json.dumps(data["version"]), json.dumps(data["pack"]), json.dumps(data["attribution"]),
               OFFSET_SCALE, VELOCITY_SCALE, ",\n".join(rows))
    )


def render_engine_js(data: dict) -> str:
    return (
        "// AUTO-GENERATED by build_grooves.py -- do not edit by hand.\n"
        "// Source: grooves_manifest.json + Grooves From Mars (.agr timing/velocity only).\n"
        "// Regenerate with: python build_grooves.py\n"
        "var METAMORPHOSIS_GROOVES = " + _js_payload(data) + ";\n"
    )


def render_docs_js(data: dict) -> str:
    return (
        "// AUTO-GENERATED by build_grooves.py -- do not edit by hand.\n"
        "// Shared groove data for the offline documentation.\n"
        "(function (root) {\n"
        "  root.METAMORPHOSIS_GROOVES = " + _js_payload(data) + ";\n"
        "  if (typeof module !== 'undefined' && module.exports) module.exports = root.METAMORPHOSIS_GROOVES;\n"
        "})(typeof globalThis !== 'undefined' ? globalThis : this);\n"
    )


def write_or_check(path: Path, text: str, check: bool) -> bool:
    current = path.read_text(encoding="utf-8") if path.is_file() else None
    if check:
        if current != text:
            print("STALE: " + str(path))
            return False
        print("OK: " + str(path.relative_to(HERE)))
        return True
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")
    print("wrote " + str(path.relative_to(HERE)))
    return True


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Generate Metamorphosis groove data from Grooves From Mars .agr files")
    ap.add_argument("--source", default=None, help="Ableton folder of the pack (default: manifest source_root)")
    ap.add_argument("--check", action="store_true", help="only verify generated files are up to date")
    ap.add_argument("--list", action="store_true", help="print curated templates and exit")
    args = ap.parse_args(argv)
    if not MANIFEST.is_file():
        fail("missing manifest: " + str(MANIFEST))
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    source_root = Path(args.source) if args.source else Path(manifest.get("source_root") or DEFAULT_SOURCE)
    if args.list:
        data = build_data(manifest, source_root)
        for i, t in enumerate(data["templates"], 1):
            vel = "vel" if t["velocities"] is not None else "---"
            print("%2d  %-24s %-9s base %-4s loop %s  %s" % (
                i, t["label"], t["category"], t["baseBeats"], t["loopBeats"], vel))
        return 0
    data = build_data(manifest, source_root)
    ok = True
    ok = write_or_check(OUT_ENGINE, render_engine_js(data), args.check) and ok
    ok = write_or_check(OUT_DOCS, render_docs_js(data), args.check) and ok
    if args.check and not ok:
        print("Run: python build_grooves.py", file=sys.stderr)
        return 1
    nvel = sum(1 for t in data["templates"] if t["velocities"] is not None)
    print("templates: %d (+ Off), loop bases: %s, velocity profiles: %d" % (
        len(data["templates"]), sorted(set(t["baseBeats"] for t in data["templates"])), nvel))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
