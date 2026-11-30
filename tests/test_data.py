"""Checks the data the site publishes (frontend/data). Standard library only:
    python -m unittest discover tests -v
Run it before every push, especially after editing sets.json by hand.
"""
import json
import unittest
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "frontend" / "data"


def load(name):
    return json.loads((DATA / name).read_text(encoding="utf-8"))


def norm(text):
    return str(text or "").strip().lower().replace(" ", "-")


class SetsFile(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.sets = load("sets.json")
        cls.pokemon = {norm(p["name"]): p for p in load("pokemon.json")}
        cls.items = {norm(i if isinstance(i, str) else i.get("name", "")) for i in load("items.json")}
        cls.moves = {norm(m["name"]) for m in load("moves.json")}

    def test_is_a_list_with_unique_ids(self):
        self.assertIsInstance(self.sets, list)
        ids = [s["id"] for s in self.sets]
        self.assertEqual(len(ids), len(set(ids)), "duplicated set ids")

    def test_every_set_is_valid(self):
        for s in self.sets:
            label = f"set #{s.get('id')} {s.get('pokemon')}"
            mon = self.pokemon.get(norm(s.get("pokemon")))
            self.assertIsNotNone(mon, f"{label}: unknown Pokémon")
            self.assertIn(norm(s.get("item")), self.items, f"{label}: unknown item")
            self.assertIn(norm(s.get("ability")), [norm(a) for a in mon["abilities"]], f"{label}: ability")
            moves = [norm(m) for m in s.get("moves", [])]
            self.assertEqual(len(moves), 4, f"{label}: needs 4 moves")
            self.assertEqual(len(set(moves)), 4, f"{label}: repeated move")
            # A move only has to exist in the data. Learnsets (PokéAPI) are not reliable for PokéMMO and
            # in-game screenshots are the source of truth, so "not learnable" is not an error.
            for move in moves:
                self.assertIn(move, self.moves, f"{label}: unknown move {move}")
            self.assertTrue(1 <= int(s.get("level", 100)) <= 100, f"{label}: level")

    def test_no_duplicate_sets(self):
        seen = set()
        for s in self.sets:
            key = (norm(s["pokemon"]), norm(s["item"]), norm(s["ability"]), int(s.get("level", 100)), tuple(sorted(norm(m) for m in s["moves"])))
            self.assertNotIn(key, seen, f"duplicate set #{s['id']}")
            seen.add(key)


class GameData(unittest.TestCase):
    def test_files_load(self):
        self.assertGreater(len(load("pokemon.json")), 600)
        self.assertGreater(len(load("moves.json")), 400)
        self.assertGreater(len(load("items.json")), 100)


class TestPokemmoExtraMoves(unittest.TestCase):
    """PokéMMO-only moves (not in the official games) live in pokemmo_extra_moves.json and must be in pokemon.json."""

    def test_extra_moves_are_consistent(self):
        path = DATA / "pokemmo_extra_moves.json"
        if not path.exists():
            self.skipTest("no extra moves file")
        extra = json.loads(path.read_text(encoding="utf-8"))
        mons = {p["name"]: p for p in load("pokemon.json")}
        moves = {m["name"] for m in load("moves.json")}
        for name, listed in extra.items():
            self.assertIn(name, mons, f"{name}: unknown Pokémon")
            for move in listed:
                self.assertIn(move, moves, f"{name}: unknown move {move}")
                self.assertIn(move, mons[name]["moves"], f"{name}: {move} is recorded as PokéMMO-only but missing from pokemon.json")


class TestTypedHiddenPower(unittest.TestCase):
    """PokéMMO shows Hidden Power with its type, so the 16 typed versions must exist with the right type."""

    def test_all_sixteen_types_exist(self):
        moves = {m["name"]: m for m in load("moves.json")}
        types = ["bug", "dark", "dragon", "electric", "fighting", "fire", "flying", "ghost",
                 "grass", "ground", "ice", "poison", "psychic", "rock", "steel", "water"]
        for kind in types:
            move = moves.get(f"hidden-power-{kind}")
            self.assertIsNotNone(move, f"hidden-power-{kind} is missing from moves.json")
            self.assertEqual(move["type"], kind)
            self.assertEqual(move["power"], 60)
            self.assertEqual(move["damage_class"], "special")


if __name__ == "__main__":
    unittest.main()
