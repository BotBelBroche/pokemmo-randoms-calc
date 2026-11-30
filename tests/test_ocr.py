"""OCR regression test with two real Team Preview screenshots (2D row + 3D grid).
Skipped automatically when tesseract / pytesseract / Pillow are not installed.
    python -m unittest discover tests -v
"""
import json
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))

try:
    import pytesseract  # noqa: F401
    from PIL import Image  # noqa: F401
    HAVE_OCR = shutil.which("tesseract") is not None
except ImportError:
    HAVE_OCR = False

EXPECTED = {
    "team_preview_2d_row.jpg": [
        ("sudowoodo", 83, "rock-head", "choice-band", {"sucker-punch", "wood-hammer", "head-smash", "hammer-arm"}),
        ("raichu", 81, "static", "leftovers", {"grass-knot", "volt-switch", "protect", "wish"}),
        ("swalot", 83, "liquid-ooze", "rocky-helmet", {"pain-split", "ice-beam", "toxic", "earthquake"}),
        ("zangoose", 81, "immunity", "choice-scarf", {"close-combat", "final-gambit", "shadow-claw", "double-edge"}),
        ("feraligatr", 79, "torrent", "life-orb", {"aqua-jet", "waterfall", "swords-dance", "superpower"}),
        ("milotic", 75, "marvel-scale", "leftovers", {"recover", "waterfall", "body-slam", "coil"}),
    ],
    "team_preview_3d_grid.png": [
        ("rotom", 70, "levitate", "leftovers", {"substitute", "pain-split", "shadow-ball", "charge-beam"}),
        ("kabutops", 73, "swift-swim", "focus-sash", {"waterfall", "stone-edge", "rain-dance", "swords-dance"}),
        ("walrein", 77, "thick-fat", "leftovers", {"super-fang", "earthquake", "brine", "ice-beam"}),
        ("grumpig", 78, "thick-fat", "leftovers", {"psychic", "shadow-ball", "calm-mind", "focus-blast"}),
        ("shedinja", 87, "wonder-guard", "focus-sash", {"return", "shadow-sneak", "shadow-claw", "x-scissor"}),
        ("tauros", 73, "intimidate", "choice-scarf", {"close-combat", "pursuit", "quick-attack", "return"}),
    ],
}


@unittest.skipUnless(HAVE_OCR, "tesseract/pytesseract/Pillow not installed")
class TeamPreviewOCR(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import ocr_team_preview as ocr
        cls.ocr = ocr
        cls.data = ocr.load_data(ROOT / "frontend" / "data")

    def test_reads_both_layouts(self):
        for name, expected in EXPECTED.items():
            with self.subTest(image=name):
                result = self.ocr.read_team(ROOT / "tests" / "fixtures" / name, self.data)
                got = [(p["pokemon"], p["level"], p["ability"], p["item"], set(p["moves"])) for p in result["pokemon"]]
                self.assertEqual(got, expected)
                for p in result["pokemon"]:
                    self.assertEqual(p["problems"], [], p["pokemon"])

    def test_inbox_processing_and_duplicate_protection(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "inbox").mkdir()
            shutil.copy(ROOT / "tests" / "fixtures" / "team_preview_3d_grid.png", tmp / "inbox" / "aaaa.png")
            published = [{"id": 7, "pokemon": "rotom", "item": "leftovers", "ability": "levitate", "level": 70,
                          "moves": ["charge-beam", "shadow-ball", "pain-split", "substitute"]}]
            (tmp / "sets.json").write_text(json.dumps(published))
            self.ocr.process_inbox(tmp / "inbox", tmp / "pending", ROOT / "frontend" / "data", tmp / "sets.json")
            record = json.loads((tmp / "pending" / "aaaa.json").read_text())
            self.assertEqual(len(record["sets"]), 6)
            rotom = record["sets"][0]
            self.assertIn("already on the calculator", rotom["duplicate_of"])   # same set, move order differs
            self.assertTrue(all(s["duplicate_of"] is None for s in record["sets"][1:]))

    def _picture_with_hidden_power(self, badge_box):
        """The 2D sample with Raichu's last move replaced by 'Hidden Power' drawn next to a real badge."""
        from PIL import Image, ImageDraw, ImageFont
        base = Image.open(ROOT / "tests" / "fixtures" / "team_preview_2d_row.jpg").convert("RGB")
        im, d = base.copy(), ImageDraw.Draw(base.copy())
        d = ImageDraw.Draw(im)
        d.rectangle((262, 566, 405, 589), fill=base.getpixel((330, 596)))
        im.paste(base.crop(badge_box), (267, 570))
        try:
            font = ImageFont.load_default(size=13)
        except TypeError:
            self.skipTest("this Pillow cannot draw sized text")
        d.text((321, 571), "Hidden Power", fill=(255, 255, 255), font=font)
        return im

    def test_hidden_power_type_is_read_from_the_badge(self):
        # (badge taken from a move of a known type in the picture) -> expected typed move
        cases = {"grass": (87, 519, 137, 536), "fighting": (87, 568, 137, 586), "water": (769, 517, 819, 535), "dark": (87, 494, 137, 511)}
        with tempfile.TemporaryDirectory() as tmp:
            for kind, box in cases.items():
                with self.subTest(type=kind):
                    path = Path(tmp) / f"hp_{kind}.png"
                    self._picture_with_hidden_power(box).save(path)
                    raichu = next(p for p in self.ocr.read_team(path, self.data)["pokemon"] if p["pokemon"] == "raichu")
                    self.assertEqual(raichu["moves"][3], f"hidden-power-{kind}")
                    self.assertEqual(raichu["problems"], [])

    def test_hidden_power_with_unknown_badge_is_flagged_not_guessed(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "hp.png"
            self._picture_with_hidden_power((87, 519, 137, 536)).save(path)
            original = self.ocr.load_palette
            self.ocr.load_palette = lambda: {}                 # nothing known yet
            try:
                raichu = next(p for p in self.ocr.read_team(path, self.data)["pokemon"] if p["pokemon"] == "raichu")
            finally:
                self.ocr.load_palette = original
            self.assertEqual(raichu["moves"][3], "hidden-power")
            self.assertTrue(any("Hidden Power" in w for w in raichu["warnings"]))

    def test_non_screenshot_is_reported_not_crashing(self):
        from PIL import Image
        with tempfile.TemporaryDirectory() as tmp:
            blank = Path(tmp) / "blank.png"
            Image.new("RGB", (600, 400), "white").save(blank)
            result = self.ocr.read_team(blank, self.data)
            self.assertEqual(result["pokemon"], [])
            self.assertTrue(result["warnings"])


if __name__ == "__main__":
    unittest.main()
