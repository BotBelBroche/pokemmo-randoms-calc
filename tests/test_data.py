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


if __name__ == "__main__":
    unittest.main()
