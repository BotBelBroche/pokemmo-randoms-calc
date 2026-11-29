#!/usr/bin/env python3
"""
OCR for PokéMMO Randoms "Team Preview" screenshots.

Reads, for each of the (up to) 6 Pokémon in the picture, five kinds of information:
    1. Pokémon   2. Level   3. Ability   4. Item   5. Four moves

Works with both layouts the game/clients produce:
    * 2D row     : 6 columns in one row, the ability line starts with "Ability:".
    * 3D grid    : 3 x 2 tiles, the ability is a plain line without a label.
The layout is not hard-coded: every "Lv. NN" header found in the picture becomes an anchor,
the picture is split into one column per anchor and each column is read on its own.
Names, abilities, items and moves are then matched against the calculator data, so small
OCR errors are corrected ("Paneews" -> Zangoose is rescued by its ability and moves).

Usage
    python tools/ocr_team_preview.py read  picture.png             # prints JSON
    python tools/ocr_team_preview.py process --inbox inbox --pending pending \
           --data site/frontend/data --sets site/frontend/data/sets.json

Needs: tesseract-ocr (system package), `pip install pytesseract pillow`.
"""
import argparse
import hashlib
import json
import re
import sys
import time
from difflib import SequenceMatcher
from pathlib import Path

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}
# "Lv." is often read as "Lv," / "Lw." / "Ly." / "Lu." by the OCR
LV_RE = re.compile(r"(?i)l[vwyu][.,:;]?\s*(\d{1,3})")
ANCHOR_RE = re.compile(r"(?i)(?:l[vw][.,:;]?|^l[yu]\.)(\d{0,3})$")


# --------------------------------------------------------------------------- text matching
def norm_name(text):
    """'Double-Edge' / 'double edge' / 'DOUBLE EDGE.' -> 'double edge'."""
    text = text.lower().replace("-", " ").replace("_", " ")
    text = re.sub(r"[^a-z0-9 ]+", "", text)
    return re.sub(r"\s+", " ", text).strip()


def slug(text):
    return norm_name(text).replace(" ", "-")


class Pool:
    """A list of known names with fuzzy lookup that tolerates garbage before the real text
    (the game draws a coloured type badge to the left of each move; OCR reads it as noise)."""

    def __init__(self, names):
        self.items = [(n, norm_name(n)) for n in names]

    @staticmethod
    def candidates(text):
        words = norm_name(text).split()
        out = []
        for i in range(max(0, len(words) - 4), len(words)):
            out.append(" ".join(words[i:]))
        return out or [""]

    def best(self, text, k=3, subset=None):
        """Top-k [(score, name)] for the OCR text. `subset` restricts the search to some names."""
        cands = self.candidates(text)
        allowed = None if subset is None else set(subset)
        found = {}
        for cand in cands:
            if not cand:
                continue
            sm = SequenceMatcher(None, autojunk=False)
            sm.set_seq2(cand)
            for name, n in self.items:
                if allowed is not None and name not in allowed:
                    continue
                sm.set_seq1(n)
                if sm.real_quick_ratio() < 0.5 or sm.quick_ratio() < 0.5:
                    continue
                score = sm.ratio()
                # prefer matching the whole text over a lucky short suffix
                score -= 0.0005 * (len(cands[0].split()) - len(cand.split()))
                if score > found.get(name, 0):
                    found[name] = score
        ranked = sorted(((s, n) for n, s in found.items()), reverse=True)
        return ranked[:k]


# --------------------------------------------------------------------------- game data
def load_data(data_dir):
    data_dir = Path(data_dir)
    pokemon = json.loads((data_dir / "pokemon.json").read_text(encoding="utf-8"))
    moves = json.loads((data_dir / "moves.json").read_text(encoding="utf-8"))
    items = json.loads((data_dir / "items.json").read_text(encoding="utf-8"))
    item_names = [i if isinstance(i, str) else i.get("name") for i in items]
    mons = {p["name"]: p for p in pokemon}
    all_abilities = sorted({a for p in pokemon for a in p.get("abilities", [])})
    return {
        "mons": mons,
        "pokemon_pool": Pool(list(mons)),
        "ability_pool": Pool(all_abilities),
        "move_pool": Pool([m["name"] for m in moves]),
        "item_pool": Pool([i for i in item_names if i]),
        "move_set": {m["name"] for m in moves},
        "item_set": {i for i in item_names if i},
    }


def identity(s):
    """Same rule as the admin app: Pokémon, item, ability, level and the 4 moves (any order)."""
    return "|".join([slug(s["pokemon"]), slug(s["item"]), slug(s["ability"]), str(int(s["level"] or 0)),
                     ",".join(sorted(slug(m) for m in s["moves"]))])


def problems_for(s, data):
    """(problems, notes). Problems block the set (same checks as the admin app); notes are only
    warnings: the game shows moves that the PokéAPI learnsets do not list, so a screenshot wins."""
    out, notes = [], []
    mon = data["mons"].get(s["pokemon"])
    if not mon:
        return ["Pokémon not in the calculator data."], notes
    if s["item"] not in data["item_set"]:
        out.append("Item not in the calculator data.")
    if s["ability"] not in mon["abilities"]:
        out.append(f"{s['ability'] or 'No ability'} is not an ability of {s['pokemon']}.")
    if not (isinstance(s["level"], int) and 1 <= s["level"] <= 100):
        out.append("Level must be between 1 and 100.")
    mv = s["moves"]
    if any(not m for m in mv):
        out.append("Fewer than 4 moves were read.")
    elif len(set(mv)) != 4:
        out.append("The 4 moves must be different.")
    learn = set(mon["moves"])
    for m in mv:
        if m and m not in data["move_set"]:
            out.append(f"{m} is not a move in the calculator data.")
        elif m and m not in learn:
            notes.append(f"{m} is not in the learnset data for {s['pokemon']} (the screenshot shows it, so it is allowed).")
    return out, notes


# --------------------------------------------------------------------------- image reading
def _ocr_modules():
    try:
        import pytesseract
        from PIL import Image, ImageOps
    except ImportError:
        sys.exit("Install the OCR requirements first: pip install pytesseract pillow  (and tesseract-ocr)")
    Image.MAX_IMAGE_PIXELS = 40_000_000   # refuse decompression bombs sent by strangers
    return pytesseract, Image, ImageOps


def _prepare(img, factor, invert, ImageOps, Image):
    big = img.resize((max(1, int(img.width * factor)), max(1, int(img.height * factor))), Image.LANCZOS).convert("L")
    big = ImageOps.autocontrast(big)
    return ImageOps.invert(big) if invert else big


def _anchors_in(gray, factor, pytesseract):
    """Every 'Lv. NN' header in one prepared image -> list of {cx, top, h, level} in ORIGINAL pixels."""
    d = pytesseract.image_to_data(gray, config="--psm 11", output_type=pytesseract.Output.DICT)
    words = []
    for i, text in enumerate(d["text"]):
        text = text.strip()
        if text and float(d["conf"][i]) > -1:
            words.append({"t": text, "l": d["left"][i], "tp": d["top"][i], "w": d["width"][i], "h": d["height"][i]})
    anchors = []
    for w in words:
        m = ANCHOR_RE.search(w["t"])
        if not m or len(w["t"]) < 2 or w["h"] < 6:
            continue
        cy = w["tp"] + w["h"] / 2
        same = [o for o in words if o is not w and abs((o["tp"] + o["h"] / 2) - cy) < w["h"] * 0.7]
        right_edge = w["l"] + w["w"]
        level = int(m.group(1)) if m.group(1) else None
        if level is None:                      # "Lv." and the number are separate words
            nums = sorted((o for o in same if o["l"] >= w["l"] and re.fullmatch(r"\d{1,3}", o["t"])), key=lambda o: o["l"])
            if nums:
                level = int(nums[0]["t"])
                right_edge = nums[0]["l"] + nums[0]["w"]
        left_edge = w["l"]
        for o in sorted((o for o in same if o["l"] < w["l"]), key=lambda o: -o["l"]):
            if left_edge - (o["l"] + o["w"]) < 3.5 * w["h"]:
                left_edge = o["l"]
            else:
                break
        anchors.append({"cx": (left_edge + right_edge) / 2 / factor, "top": w["tp"] / factor,
                        "h": w["h"] / factor, "level": level})
    return anchors


def find_anchors(img, pytesseract, Image, ImageOps):
    """Several OCR attempts (different magnification / contrast); the union is de-duplicated and
    stops as soon as 6 Pokémon headers are found. Small or heavily compressed pictures need it."""
    found = []
    base = 3300 / img.width
    attempts = [(base, False), (base, True), (base * 1.5, False), (base * 0.7, True), (base * 1.5, True)]
    for factor, invert in attempts:
        factor = min(6.0, max(1.0, factor))
        gray = _prepare(img, factor, invert, ImageOps, Image)
        for a in _anchors_in(gray, factor, pytesseract):
            dup = next((u for u in found if abs(a["cx"] - u["cx"]) < 4 * max(a["h"], u["h"]) and abs(a["top"] - u["top"]) < 2 * max(a["h"], u["h"])), None)
            if dup is None:
                found.append(a)
            elif a["level"] and not dup["level"]:
                dup["level"] = a["level"]
        if len(found) >= 6:
            break
    return sorted(found, key=lambda a: (a["top"], a["cx"]))[:6]


def column_boxes(anchors, width, height):
    """One crop box per anchor, whatever the layout (single row, 3x2 grid, ...)."""
    h0 = sorted(a["h"] for a in anchors)[len(anchors) // 2]
    rows = []
    for a in sorted(anchors, key=lambda a: a["top"]):
        if rows and abs(a["top"] - rows[-1][0]["top"]) < 4 * h0:
            rows[-1].append(a)
        else:
            rows.append([a])
    line_h = 2.15 * h0
    boxes = []
    for ri, row in enumerate(rows):
        row.sort(key=lambda a: a["cx"])
        next_top = min(a["top"] for a in rows[ri + 1]) if ri + 1 < len(rows) else None
        for ci, a in enumerate(row):
            gaps = [abs(a["cx"] - n["cx"]) for n in row if n is not a]
            half = (min(gaps) / 2) if gaps else width / 8
            x0 = a["cx"] - half if ci == 0 else (row[ci - 1]["cx"] + a["cx"]) / 2
            x1 = a["cx"] + half if ci == len(row) - 1 else (a["cx"] + row[ci + 1]["cx"]) / 2
            y0 = max(0, a["top"] - 0.5 * h0)
            y1 = (next_top - 0.5 * h0) if next_top else a["top"] + 8.6 * line_h
            boxes.append({"row": ri, "anchor": a, "box": (int(max(0, x0)), int(y0), int(min(width, x1)), int(min(height, y1)))})
    return boxes, rows


def _slot_dp(lines, slot_kinds, score_fn, skip_slot_penalty=0.35, min_score=0.5):
    """Order-preserving assignment of OCR lines to slots (ability, item, move x4); noise lines and
    missing slots are both tolerated."""
    n, m = len(lines), len(slot_kinds)
    NEG = -1e9
    dp = [[NEG] * (m + 1) for _ in range(n + 1)]
    back = [[None] * (m + 1) for _ in range(n + 1)]
    dp[0][0] = 0.0
    for i in range(n + 1):
        for j in range(m + 1):
            if dp[i][j] == NEG:
                continue
            if i < n and dp[i][j] > dp[i + 1][j]:
                dp[i + 1][j] = dp[i][j]; back[i + 1][j] = (i, j, None)           # line is noise
            if j < m and dp[i][j] - skip_slot_penalty > dp[i][j + 1]:
                dp[i][j + 1] = dp[i][j] - skip_slot_penalty; back[i][j + 1] = (i, j, None)   # slot not read
            if i < n and j < m:
                sc = score_fn(i, j)
                if sc >= min_score and dp[i][j] + sc > dp[i + 1][j + 1]:
                    dp[i + 1][j + 1] = dp[i][j] + sc; back[i + 1][j + 1] = (i, j, (i, j))
    assign, i, j = {}, n, m
    while (i, j) != (0, 0):
        pi, pj, pair = back[i][j]
        if pair:
            assign[pair[1]] = pair[0]
        i, j = pi, pj
    return assign


def read_crop(crop_text, data):
    """Lines of one column -> header text + lines after it."""
    lines = [re.sub(r"\s+", " ", l).strip() for l in crop_text.splitlines()]
    lines = [l for l in lines if len(re.sub(r"[^A-Za-z0-9]", "", l)) >= 2]
    head = next((i for i, l in enumerate(lines) if LV_RE.search(l) or re.search(r"(?i)\bl[vwyu][.,]", l)), None)
    if head is None:
        return None, [], lines
    return lines[head], lines[head + 1:head + 11], lines


def interpret(header, lines, data, anchor_level=None):
    m = LV_RE.search(header or "")
    level = int(m.group(1)) if m else anchor_level
    name_text = header[:m.start()] if m else (header or "")
    warnings = []

    # ---- evidence from the lines: which Pokémon can know these moves / have this ability?
    line_moves = [data["move_pool"].best(l, k=3) for l in lines]
    line_abils = [data["ability_pool"].best(l, k=3) for l in lines[:3]]

    def evidence(mon):
        learn, abil, total = set(mon["moves"]), set(mon["abilities"]), 0.0
        for cands in line_moves:
            total += max([s for s, n in cands if n in learn and s >= 0.7] or [0])
        for cands in line_abils:
            total += max([s for s, n in cands if n in abil and s >= 0.7] or [0])
        return total

    name_scores = {n: s for s, n in data["pokemon_pool"].best(name_text, k=40)}
    best_name, best_total = None, -1
    for pname, mon in data["mons"].items():
        ns = name_scores.get(pname, 0.0)
        ev = evidence(mon) / 6.0
        if ns < 0.35 and ev < 0.6:
            continue
        total = 0.55 * ns + 0.45 * min(ev, 1.2)
        if total > best_total:
            best_name, best_total = pname, total
    if not best_name:
        return None
    mon = data["mons"][best_name]
    if name_scores.get(best_name, 0) < 0.75:
        warnings.append(f"Name read as “{name_text.strip()}”; guessed {best_name} from its ability and moves.")

    # ---- order-preserving assignment: ability, item, move x4
    kinds = ["ability", "item", "move", "move", "move", "move"]
    cache = {}

    def scored(i, kind):
        key = (i, kind)
        if key not in cache:
            if kind == "ability":
                local = data["ability_pool"].best(lines[i], k=1, subset=mon["abilities"])
                glob = line_abils[i] if i < len(line_abils) else data["ability_pool"].best(lines[i], k=1)
            elif kind == "item":
                local, glob = [], data["item_pool"].best(lines[i], k=1)
            else:
                local = data["move_pool"].best(lines[i], k=1, subset=mon["moves"])
                glob = line_moves[i]
            lo, gl = (local[0] if local else (0, None)), (glob[0] if glob else (0, None))
            cache[key] = (lo, gl)
        return cache[key]

    def score_fn(i, j):
        kind = kinds[j]
        (ls, _), (gs, _) = scored(i, kind)
        sc = max(ls, gs - 0.12 if kind != "item" else gs)
        if kind == "item" and i == 0 and "ability" in lines[0].lower():
            return 0
        return sc

    assign = _slot_dp(lines, kinds, score_fn)
    result = {"ability": "", "item": "", "moves": []}
    confidences = {"name": round(name_scores.get(best_name, 0.0), 2)}
    for j, kind in enumerate(kinds):
        if j not in assign:
            if kind == "move":
                warnings.append("A move line could not be read.")
            else:
                warnings.append(f"The {kind} line could not be read.")
            continue
        i = assign[j]
        (ls, lname), (gs, gname) = scored(i, kind)
        if lname and ls >= gs - 0.12:
            pick, sc = lname, ls
        else:
            pick, sc = gname, gs
            if kind == "ability":
                warnings.append(f"“{lines[i]}” looks like {pick}, which {best_name} cannot have in the data.")
        if sc < 0.8:
            warnings.append(f"Low confidence reading “{lines[i]}” as {pick} ({sc:.0%}).")
        if kind == "move":
            result["moves"].append(pick)
            confidences.setdefault("moves", []).append(round(sc, 2))
        else:
            result[kind] = pick
            confidences[kind] = round(sc, 2)
    if level is None:
        warnings.append("Level could not be read.")
    result.update({"pokemon": best_name, "level": level})
    result["moves"] = (result["moves"] + [""] * 4)[:4]
    flat = [confidences["name"]] + [confidences.get(k, 0) for k in ("ability", "item")] + confidences.get("moves", [0])
    result["confidence"] = round(min(flat), 2)
    result["warnings"] = warnings
    result["raw"] = {"header": header, "lines": lines}
    return result


def _crop_text(img, box, text_h, pytesseract, Image, ImageOps, invert=True):
    k = min(6.0, max(1.5, 38.0 / max(text_h, 4)))
    crop = img.crop(box)
    crop = crop.resize((max(1, int(crop.width * k)), max(1, int(crop.height * k))), Image.LANCZOS).convert("L")
    crop = ImageOps.autocontrast(crop)
    if invert:
        crop = ImageOps.invert(crop)
    return pytesseract.image_to_string(crop, config="--psm 6")


def read_team(image_path, data):
    pytesseract, Image, ImageOps = _ocr_modules()
    img = Image.open(image_path)
    img = ImageOps.exif_transpose(img).convert("RGB")
    anchors = find_anchors(img, pytesseract, Image, ImageOps)
    out = {"format": None, "pokemon": [], "warnings": [], "image_size": [img.width, img.height], "headers_found": len(anchors)}
    if not anchors:
        out["warnings"].append("No 'Lv.' headers were found: this does not look like a Team Preview screenshot.")
        return out
    if len(anchors) < 6:
        out["warnings"].append(f"Only {len(anchors)} of 6 Pokémon headers were detected; the picture may be too small or blurry.")
    boxes, rows = column_boxes(anchors, img.width, img.height)
    for b in boxes:
        header, lines, _ = read_crop(_crop_text(img, b["box"], b["anchor"]["h"], pytesseract, Image, ImageOps), data)
        parsed = interpret(header, lines, data, b["anchor"]["level"]) if header else None
        if not parsed:   # second chance with normal (not inverted) contrast
            header, lines, _ = read_crop(_crop_text(img, b["box"], b["anchor"]["h"], pytesseract, Image, ImageOps, invert=False), data)
            parsed = interpret(header, lines, data, b["anchor"]["level"]) if header else None
        if parsed:
            parsed["_pos"] = (b["row"], b["box"][0])
            out["pokemon"].append(parsed)
        else:
            out["warnings"].append("A column was found but its Pokémon could not be identified.")
    out["pokemon"].sort(key=lambda p: p.pop("_pos"))
    labelled = sum(1 for p in out["pokemon"] if any(re.match(r"(?i)\s*abil", l) for l in p["raw"]["lines"][:2]))
    out["format"] = "2d-row-with-ability-label" if labelled >= max(1, len(out["pokemon"]) // 2) else "3d-grid-no-label"
    out["layout"] = f"{len(rows)} row(s): " + " + ".join(str(len(r)) for r in rows)
    for p in out["pokemon"]:
        p["problems"], p["notes"] = problems_for(p, data)
    return out


# --------------------------------------------------------------------------- inbox processing (GitHub Actions)
def load_published(sets_path):
    try:
        return json.loads(Path(sets_path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []


def process_inbox(inbox, pending, data_dir, sets_path):
    data = load_data(data_dir)
    inbox, pending = Path(inbox), Path(pending)
    pending.mkdir(parents=True, exist_ok=True)
    published = {identity(s): s for s in load_published(sets_path)}
    done = []
    pictures = sorted(p for p in inbox.iterdir() if p.suffix.lower() in IMAGE_EXT)
    print(f"{len(pictures)} picture(s) in {inbox.name}/, {sum(1 for p in pictures if (pending / (p.stem + '.json')).exists())} already read.")
    for img in pictures:
        target = pending / f"{img.stem}.json"
        if target.exists():
            continue
        record = {"id": img.stem, "image": f"{inbox.name}/{img.name}", "received": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                  "sha256": hashlib.sha256(img.read_bytes()).hexdigest(), "status": "ocr_done", "sets": []}
        try:
            result = read_team(img, data)
            record.update({"format": result["format"], "layout": result.get("layout"), "warnings": result["warnings"],
                           "image_size": result.get("image_size"), "headers_found": result.get("headers_found")})
            seen = {}
            others = {}
            for other in pending.glob("*.json"):
                try:
                    for s in json.loads(other.read_text(encoding="utf-8")).get("sets", []):
                        others.setdefault(identity(s), f"{other.stem}")
                except ValueError:
                    pass
            for idx, p in enumerate(result["pokemon"]):
                s = {k: p[k] for k in ("pokemon", "level", "ability", "item", "moves", "confidence", "warnings", "problems", "notes")}
                s.update({"idx": idx, "state": "pending", "duplicate_of": None})
                key = identity(s)
                if key in published:
                    s["duplicate_of"] = f"set #{published[key].get('id')} (already on the calculator)"
                elif key in seen:
                    s["duplicate_of"] = f"slot {seen[key] + 1} of this same picture"
                elif key in others:
                    s["duplicate_of"] = f"another pending picture ({others[key]})"
                seen.setdefault(key, idx)
                record["sets"].append(s)
            if not record["sets"]:
                record["status"] = "no_sets"
        except Exception as err:  # noqa: BLE001 - one bad picture must never block the others
            record.update({"status": "failed", "error": f"{type(err).__name__}: {err}"})
        target.write_text(json.dumps(record, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        done.append(target.name)
        extra = f" ({record.get('headers_found')} of 6 headers, image {record.get('image_size')})" if record["status"] != "failed" else f" ({record.get('error')})"
        print(f"processed {img.name}: {record['status']}, {len(record['sets'])} set(s){extra}")
    if not done:
        print("Nothing new to read.")
    return done


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("read"); r.add_argument("image"); r.add_argument("--data", default=str(Path(__file__).resolve().parents[1] / "frontend" / "data"))
    p = sub.add_parser("process")
    p.add_argument("--inbox", default="inbox"); p.add_argument("--pending", default="pending")
    p.add_argument("--data", required=True); p.add_argument("--sets", required=True)
    a = ap.parse_args(argv)
    if a.cmd == "read":
        res = read_team(a.image, load_data(a.data))
        for pk in res["pokemon"]:
            pk.pop("raw", None)
        print(json.dumps(res, indent=2, ensure_ascii=False))
    else:
        process_inbox(a.inbox, a.pending, a.data, a.sets)


if __name__ == "__main__":
    main()
