# PokéMMO Randoms Damage Calculator

Static damage calculator for PokéMMO Randoms (Gen 5). **Current build: `0.9.0-beta.5` (public test).**
Hosted for free on GitHub Pages. No server, no database, no accounts.

## How it works

- `frontend/`: the whole site (HTML/CSS/JS). Open it through any static web server.
- `frontend/data/`: game data used by the calculator (`pokemon.json`, `moves.json`, `items.json`) and **`sets.json`**, the randoms sets shown in the Pokémon selector.
- `admin/`: your **private** set manager (one HTML file, not published: it is in `.gitignore`). It edits `frontend/data/sets.json` directly in your GitHub repository using a personal token. Players cannot add or vote on sets, so there are no fake sets.
- `tests/`: checks that every set in `sets.json` is valid and that the OCR reads the two sample screenshots in `tests/fixtures/`. `python -m unittest discover tests -v` (the OCR tests need `tesseract-ocr`, `pip install pytesseract pillow`; they are skipped without it).
- `relay/`: the Cloudflare Worker that receives screenshots privately. `inbox-repo/`: the template of the private repository (workflow that runs the OCR). Neither contains secrets.
- `legacy_server/`, `calculator/`, `modules/`: old code, not used. Safe to delete.

**Step by step (Portuguese): [`docs/PUBLICAR_E_ADMIN.md`](docs/PUBLICAR_E_ADMIN.md)**: publish on GitHub Pages, create your token, use the admin app.

## Run locally

```bash
cd frontend
python -m http.server 8000     # then open http://localhost:8000
```

In the browser console (F12): `runDamageTestCases()`; see `docs/dev-console-commands.md`.

## Feedback from players

The **💬 Send feedback** button (header and footer) collects category, text, optional real screenshots selected by the player; the first image is copied to the clipboard for pasting into the opened GitHub issue, the current calculation, app version and recent JavaScript errors. The **📷 Send Team Preview** button lets a player select a real screenshot captured in-game and submit it with feedback. Since there is no server it opens a pre-filled **GitHub issue** (`window.GITHUB_REPO` in `frontend/index.html`) or your Discord / form (`window.FEEDBACK_FALLBACK_URL`). Guide for testers: `docs/BETA_TESTING.md`.

## Player screenshots (beta.5)

Players send a real in-game Team Preview screenshot with **📷 Send Team Preview**. It goes **privately** (Cloudflare Worker in `relay/` → private repo made from `inbox-repo/`), a GitHub Action reads it with OCR (`tools/ocr_team_preview.py`, both the 2D row and the 3D grid layouts) and the sets wait in **Admin → Suggestions / Prints** for you to **Add**, edit or **Delete**. Everything runs on GitHub / Cloudflare, so it works with your computer off. Setup: `docs/PUBLICAR_E_ADMIN.md`, Part D.

## Managing sets (owner only)

1. Open `admin/index.html` from your computer, connect with repository + token.
2. Add / edit / delete sets (everything is validated against the game data), press **Publish**.
3. The site updates in ~1–2 minutes. Full history is in the GitHub commits.

## Data notes

`frontend/data/pokemon.json`, `moves.json` and `items.json` come from PokéAPI and cover all generations on purpose: PokéMMO follows the modern mechanics, and keeping the full data makes it trivial to support new PokéMMO content later. Content that PokéMMO does not have simply never appears in your sets.

When PokéMMO adds new moves / abilities / items / Pokémon, refresh the data (internet needed, takes some minutes):

```bash
pip install requests
python tools/update_data.py            # or: python tools/update_data.py moves items
python -m unittest discover tests -v   # checks that every saved set is still valid
```

