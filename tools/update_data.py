#!/usr/bin/env python3
"""Refresh the game data used by the calculator from PokéAPI.

    python tools/update_data.py                 # pokemon + moves + items
    python tools/update_data.py moves items     # only some of them
    python tools/update_data.py pokemon --pokemon-total 1100

Needs: pip install requests    (internet connection; takes several minutes)

Writes frontend/data/pokemon.json, moves.json and items.json in the same format the site already uses.
Files are written only after a successful download, so a failure never leaves a broken file behind.

PokéMMO follows the modern mechanics but only adds content slowly, so run this when PokéMMO gets
new moves / abilities / items / Pokémon. IDs that do not exist yet are skipped.
Afterwards run `python -m unittest discover tests -v`: it tells you if a saved set now uses
something that no longer exists in the data.
"""
import argparse
import json
import sys
import time
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parents[1] / "frontend" / "data"
API = "https://pokeapi.co/api/v2"


def fetch(url, attempts=4):
    """GET a PokéAPI url. Returns parsed JSON, or None when the id does not exist (404)."""
    import requests  # imported here so the module can be imported (and tested) without it

    for attempt in range(1, attempts + 1):
        try:
            response = requests.get(url, timeout=30)
        except requests.RequestException as error:
            if attempt == attempts:
                raise
            print(f"  network error ({error}); retrying…")
            time.sleep(2 * attempt)
            continue

        if response.status_code == 404:
            return None

        if response.status_code == 200:
            return response.json()

        if attempt == attempts:
            response.raise_for_status()

        time.sleep(2 * attempt)

    return None


def build_pokemon(data):
    return {
        "id": data["id"],
        "name": data["name"],
        "types": [t["type"]["name"] for t in data["types"]],
        "abilities": [a["ability"]["name"] for a in data["abilities"]],
        "moves": [m["move"]["name"] for m in data["moves"]],
        "stats": {s["stat"]["name"]: s["base_stat"] for s in data["stats"]},
    }


def build_move(data):
    return {
        "id": data["id"],
        "name": data["name"],
        "power": data["power"],
        "accuracy": data["accuracy"],
        "pp": data["pp"],
        "priority": data["priority"],
        "type": data["type"]["name"],
        "damage_class": data["damage_class"]["name"],
        "target": data["target"]["name"],
    }


def build_item(data):
    return {"id": data["id"], "name": data["name"]}


KINDS = {
    "pokemon": ("pokemon", build_pokemon, 1025, "pokemon.json", 600),
    "moves": ("move", build_move, 1000, "moves.json", 400),
    "items": ("item", build_item, 2500, "items.json", 100),
}


def download(kind, total, delay):
    endpoint, builder, _, _, _ = KINDS[kind]
    result = []

    for number in range(1, total + 1):
        print(f"[{kind}] {number}/{total}", end="\r", flush=True)
        data = fetch(f"{API}/{endpoint}/{number}")

        if data is not None:
            result.append(builder(data))

        if delay:
            time.sleep(delay)

    print()
    return result


HIDDEN_POWER_TYPES = ["bug", "dark", "dragon", "electric", "fighting", "fire", "flying", "ghost",
                      "grass", "ground", "ice", "poison", "psychic", "rock", "steel", "water"]


def add_typed_hidden_power(rows):
    """PokéMMO shows Hidden Power with its type ("Hidden Power Grass"). PokéAPI only has the type-less move,
    so the 16 typed versions are added here (power 60, special) and the calculator uses their type for damage."""
    have = {row["name"] for row in rows}
    for index, kind in enumerate(HIDDEN_POWER_TYPES):
        name = f"hidden-power-{kind}"
        if name not in have:
            rows.append({"id": 90000 + index, "name": name, "power": 60, "accuracy": 100, "pp": 15, "priority": 0,
                         "type": kind, "damage_class": "special", "target": "selected-pokemon"})


def apply_extra_moves(rows):
    """PokéMMO has moves the official games do not (e.g. Tyranitar + Pursuit as an egg move).
    They live in pokemmo_extra_moves.json (written by the admin app) and are re-added after every download."""
    extra_file = DATA_DIR / "pokemmo_extra_moves.json"
    if not extra_file.exists():
        return
    extra = json.loads(extra_file.read_text(encoding="utf-8"))
    by_name = {row["name"]: row for row in rows}
    for name, moves in extra.items():
        row = by_name.get(name)
        if not row:
            print(f"[pokemon] pokemmo_extra_moves.json: unknown Pokémon {name}, skipped")
            continue
        for move in moves:
            if move not in row["moves"]:
                row["moves"].append(move)
                print(f"[pokemon] re-added PokéMMO-only move {name}: {move}")


def save(kind, rows):
    filename, minimum = KINDS[kind][3], KINDS[kind][4]

    if len(rows) < minimum:
        raise SystemExit(f"Only {len(rows)} {kind} downloaded (expected at least {minimum}); keeping the old file.")

    if kind == "pokemon":
        apply_extra_moves(rows)
    if kind == "moves":
        add_typed_hidden_power(rows)

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    target = DATA_DIR / filename
    temp = target.with_suffix(".tmp")

    with open(temp, "w", encoding="utf-8") as file:
        json.dump(rows, file, indent=4, ensure_ascii=False)
        file.write("\n")

    temp.replace(target)
    print(f"[{kind}] saved {len(rows)} entries to {target}")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("what", nargs="*", choices=list(KINDS), help="what to refresh (default: all)")
    parser.add_argument("--pokemon-total", type=int, default=KINDS["pokemon"][2], help="highest Pokémon id to try")
    parser.add_argument("--moves-total", type=int, default=KINDS["moves"][2], help="highest move id to try")
    parser.add_argument("--items-total", type=int, default=KINDS["items"][2], help="highest item id to try")
    parser.add_argument("--delay", type=float, default=0.0, help="seconds to wait between requests")
    args = parser.parse_args(argv)

    totals = {"pokemon": args.pokemon_total, "moves": args.moves_total, "items": args.items_total}

    for kind in args.what or list(KINDS):
        save(kind, download(kind, totals[kind], args.delay))

    print("DONE. Now run: python -m unittest discover tests -v")


if __name__ == "__main__":
    sys.exit(main())
