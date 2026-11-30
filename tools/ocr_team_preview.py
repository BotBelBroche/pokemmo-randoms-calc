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
    for p in pokemon:                      # a Hidden Power learner can use any of the typed versions (in memory)
        if "hidden-power" in p["moves"]:
            p["moves"] = p["moves"] + [f"hidden-power-{t}" for t in HIDDEN_POWER_TYPES if f"hidden-power-{t}" not in p["moves"]]
    all_abilities = sorted({a for p in pokemon for a in p.get("abilities", [])})
    return {
        "mons": mons,
        "pokemon_pool": Pool(list(mons)),
        "ability_pool": Pool(all_abilities),
        "move_pool": Pool([m["name"] for m in moves]),
        "item_pool": Pool([i for i in item_names if i]),
        "moves_raw": moves,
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


def _crop_big(img, box, text_h):
    """Column crop magnified in proportion to its text height (RGB)."""
    _, Image, _ = _ocr_modules()
    k = min(6.0, max(1.5, 38.0 / max(text_h, 4)))
    crop = img.crop(box)
    return crop.resize((max(1, int(crop.width * k)), max(1, int(crop.height * k))), Image.LANCZOS)


def _for_ocr(big, invert=True):
    _, _, ImageOps = _ocr_modules()
    gray = ImageOps.autocontrast(big.convert("L"))
    return ImageOps.invert(gray) if invert else gray


def _crop_text(img, box, text_h, pytesseract, Image, ImageOps, invert=True):
    return pytesseract.image_to_string(_for_ocr(_crop_big(img, box, text_h), invert), config="--psm 6")


# --------------------------------------------------------------------------- move type badges
# Next to every move the game draws a coloured badge with the move's type. For almost every move the
# type is known from the data, but Hidden Power has a different type for each Pokémon ("Hidden Power
# Grass"), and the type is ONLY visible in that badge. The badge colour identifies it reliably.
BADGE_TYPES = ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying",
               "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel"]
HIDDEN_POWER_TYPES = [t for t in BADGE_TYPES if t not in ("normal",)]
PALETTE_FILE = Path(__file__).with_name("badge_palette.json")


def load_palette():
    try:
        return json.loads(PALETTE_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}


def badge_color(rgb_image):
    """Dominant badge colour: ignore the dark panel and the dark outline, take the most common colour bin."""
    raw = rgb_image.convert("RGB").tobytes()
    counts, sums = {}, {}
    for r, g, b in zip(raw[0::3], raw[1::3], raw[2::3]):
        if max(r, g, b) < 95:
            continue
        key = (r // 24, g // 24, b // 24)
        counts[key] = counts.get(key, 0) + 1
        a = sums.setdefault(key, [0, 0, 0, 0])
        a[0] += r; a[1] += g; a[2] += b; a[3] += 1
    if not counts:
        return None
    top = max(counts, key=counts.get)
    tot = [0, 0, 0, 0]
    for key, a in sums.items():
        if all(abs(key[i] - top[i]) <= 1 for i in range(3)):
            for i in range(4):
                tot[i] += a[i]
    return (tot[0] / tot[3], tot[1] / tot[3], tot[2] / tot[3])


def classify_badge_color(color, palette):
    """-> (type, confident) from the nearest known badge colour; (None, False) when nothing is close."""
    if not color or not palette:
        return None, False
    from math import dist
    per_type = sorted((min(dist(color, c) for c in samples), t) for t, samples in palette.items() if samples)
    if not per_type or per_type[0][0] > 45:
        return None, False
    d1, best = per_type[0]
    d2 = per_type[1][0] if len(per_type) > 1 else 999
    return best, (d1 <= 30 and d1 < 0.75 * d2)


def classify_badge_text(badge, pytesseract):
    """Fallback for types that are not in the palette yet: read the small word written in the badge."""
    _, Image, ImageOps = _ocr_modules()
    big = badge.convert("L").resize((badge.width * 2, badge.height * 2), Image.LANCZOS)
    best = (0.0, None)
    for invert in (False, True):
        g = ImageOps.autocontrast(big)
        g = ImageOps.expand(ImageOps.invert(g) if invert else g, border=12, fill=0 if invert else 255)
        txt = pytesseract.image_to_string(g, config="--psm 7 -c tessedit_char_whitelist=abcdefghijklmnopqrstuvwxyz")
        t = "".join(c for c in txt.lower() if c.isalpha())
        if t:
            score, kind = max((SequenceMatcher(None, t, x).ratio(), x) for x in BADGE_TYPES)
            best = max(best, (score, kind))
    return (best[1], best[0]) if best[0] >= 0.8 else (None, best[0])


def _text_lines(big, pytesseract):
    """OCR lines of a column WITH positions: [{text, l, t, r, b, words:[(text, l, t, w, h)]}]."""
    d = pytesseract.image_to_data(_for_ocr(big), config="--psm 6", output_type=pytesseract.Output.DICT)
    groups = {}
    for i, t in enumerate(d["text"]):
        if t.strip():
            groups.setdefault((d["block_num"][i], d["par_num"][i], d["line_num"][i]), []).append(i)
    lines = []
    for idx in groups.values():
        lines.append({"text": " ".join(d["text"][i] for i in idx),
                      "l": min(d["left"][i] for i in idx), "t": min(d["top"][i] for i in idx),
                      "r": max(d["left"][i] + d["width"][i] for i in idx), "b": max(d["top"][i] + d["height"][i] for i in idx),
                      "words": [(d["text"][i], d["left"][i], d["top"][i], d["width"][i], d["height"][i]) for i in idx]})
    return sorted(lines, key=lambda l: l["t"])


def find_badge(big, lines, move_name):
    """Badge image (RGB) drawn to the left of the line that holds `move_name`, or None."""
    first = move_name.split("-")[0]
    for line in lines:
        if SequenceMatcher(None, norm_name(line["text"]).replace(" ", ""), norm_name(move_name).replace(" ", "")).ratio() < 0.6 \
                and not any(SequenceMatcher(None, first, re.split(r"[^a-z]", w[0].lower())[0] or "").ratio() >= 0.8 for w in line["words"]):
            continue
        anchor = next((w for w in line["words"] if SequenceMatcher(None, first, (re.split(r"[^a-z]", w[0].lower())[0] or "")).ratio() >= 0.8), None)
        if not anchor:
            continue
        lh = line["b"] - line["t"]
        x1 = anchor[1] - int(0.2 * lh)
        x0 = x1 - int(4.8 * lh)
        if x1 - x0 < 10:
            continue
        return big.crop((max(0, x0), max(0, line["t"] - int(0.1 * lh)), x1, line["b"] + int(0.1 * lh)))
    return None


def resolve_hidden_power(parsed, big, data, palette, pytesseract):
    """Turns the type-less 'hidden-power' read from the text into 'hidden-power-<type>' using its badge."""
    if "hidden-power" not in parsed["moves"]:
        return
    slot = parsed["moves"].index("hidden-power")
    badge = find_badge(big, _text_lines(big, pytesseract), "hidden-power")
    kind, confident, how = None, False, ""
    if badge is not None:
        kind, confident = classify_badge_color(badge_color(badge), palette)
        how = "colour"
        if kind is None:
            kind, score = classify_badge_text(badge, pytesseract)
            confident, how = False, "text"
    if kind in HIDDEN_POWER_TYPES and f"hidden-power-{kind}" in data["move_set"]:
        parsed["moves"][slot] = f"hidden-power-{kind}"
        if not confident:
            parsed["warnings"].append(f"Hidden Power type read as {kind} from the badge {how}; please check it against the picture.")
            parsed["confidence"] = min(parsed["confidence"], 0.7)
    else:
        parsed["warnings"].append("Hidden Power was found but its type could not be read from the badge: choose the type by hand "
                                  "(e.g. “Hidden Power Grass”).")
        parsed["confidence"] = min(parsed["confidence"], 0.5)


def _columns(image_path, data):
    """Shared by reading and learning: yields (column box info, parsed Pokémon, magnified RGB column)."""
    pytesseract, Image, ImageOps = _ocr_modules()
    img = ImageOps.exif_transpose(Image.open(image_path)).convert("RGB")
    anchors = find_anchors(img, pytesseract, Image, ImageOps)
    info = {"image_size": [img.width, img.height], "headers_found": len(anchors), "rows": [], "warnings": [], "items": []}
    if not anchors:
        info["warnings"].append("No 'Lv.' headers were found: this does not look like a Team Preview screenshot.")
        return info
    if len(anchors) < 6:
        info["warnings"].append(f"Only {len(anchors)} of 6 Pokémon headers were detected; the picture may be too small or blurry.")
    boxes, rows = column_boxes(anchors, img.width, img.height)
    info["rows"] = rows
    for b in boxes:
        big = _crop_big(img, b["box"], b["anchor"]["h"])
        header, lines, _ = read_crop(pytesseract.image_to_string(_for_ocr(big), config="--psm 6"), data)
        parsed = interpret(header, lines, data, b["anchor"]["level"]) if header else None
        if not parsed:   # second chance with normal (not inverted) contrast
            header, lines, _ = read_crop(pytesseract.image_to_string(_for_ocr(big, invert=False), config="--psm 6"), data)
            parsed = interpret(header, lines, data, b["anchor"]["level"]) if header else None
        if parsed:
            parsed["_pos"] = (b["row"], b["box"][0])
        else:
            info["warnings"].append("A column was found but its Pokémon could not be identified.")
        info["items"].append((b, parsed, big))
    return info


def read_team(image_path, data):
    pytesseract, _, _ = _ocr_modules()
    info = _columns(image_path, data)
    out = {"format": None, "pokemon": [], "warnings": info["warnings"], "image_size": info["image_size"], "headers_found": info["headers_found"]}
    palette = load_palette()
    for b, parsed, big in info["items"]:
        if parsed:
            resolve_hidden_power(parsed, big, data, palette, pytesseract)
            out["pokemon"].append(parsed)
    out["pokemon"].sort(key=lambda p: p.pop("_pos"))
    labelled = sum(1 for p in out["pokemon"] if any(re.match(r"(?i)\s*abil", l) for l in p["raw"]["lines"][:2]))
    out["format"] = "2d-row-with-ability-label" if labelled >= max(1, len(out["pokemon"]) // 2) else "3d-grid-no-label"
    out["layout"] = f"{len(info['rows'])} row(s): " + " + ".join(str(len(r)) for r in info["rows"])
    for p in out["pokemon"]:
        p["problems"], p["notes"] = problems_for(p, data)
    return out


def learn_palette(image_path, data, palette_path=PALETTE_FILE):
    """Teach the colour palette from a real screenshot: every move whose type is known gives one badge sample.
    Run it with pictures that show types the palette lacks (fire, flying, bug, dragon, steel...)."""
    pytesseract, _, _ = _ocr_modules()
    move_type = {m["name"]: m["type"] for m in data["moves_raw"]}
    palette = load_palette()
    added = {}
    info = _columns(image_path, data)
    for b, parsed, big in info["items"]:
        if not parsed:
            continue
        lines = _text_lines(big, pytesseract)
        for name in parsed["moves"]:
            kind = move_type.get(name)
            if not kind or name.startswith("hidden-power") or name in ("return", "frustration"):
                continue
            badge = find_badge(big, lines, name)
            color = badge_color(badge) if badge is not None else None
            if not color or max(color) - min(color) < 20:      # grey/white = the crop missed the badge
                continue
            from math import dist
            samples = palette.setdefault(kind, [])
            if all(dist(color, c) > 6 for c in samples) and len(samples) < 12:
                samples.append([round(x) for x in color]); added[kind] = added.get(kind, 0) + 1
    Path(palette_path).write_text(json.dumps(dict(sorted(palette.items())), indent=1) + "\n", encoding="utf-8")
    return added, sorted(set(BADGE_TYPES) - {t for t, v in palette.items() if v})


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
    l = sub.add_parser("learn", help="learn move-type badge colours from a real screenshot")
    l.add_argument("image"); l.add_argument("--data", default=str(Path(__file__).resolve().parents[1] / "frontend" / "data"))
    p = sub.add_parser("process")
    p.add_argument("--inbox", default="inbox"); p.add_argument("--pending", default="pending")
    p.add_argument("--data", required=True); p.add_argument("--sets", required=True)
    a = ap.parse_args(argv)
    if a.cmd == "read":
        res = read_team(a.image, load_data(a.data))
        for pk in res["pokemon"]:
            pk.pop("raw", None)
        print(json.dumps(res, indent=2, ensure_ascii=False))
    elif a.cmd == "learn":
        added, missing = learn_palette(a.image, load_data(a.data))
        print("samples added:", added or "none (all already known)")
        print("types still without a colour:", ", ".join(missing) or "none")
    else:
        process_inbox(a.inbox, a.pending, a.data, a.sets)


if __name__ == "__main__":
    main()
