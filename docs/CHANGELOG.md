## 0.9.0-beta.5

- **Admin → new tab "Suggestions / Prints".** Player screenshots arrive here already read: every Pokémon of the picture is a set waiting for review, shown next to the screenshot, with **Add**, **Delete** and inline editing for anything the OCR got wrong.
- **Private upload.** "📷 Send Team Preview" now sends the image straight to a private GitHub repository through a small Cloudflare Worker (`relay/`). No public GitHub issue and no GitHub account needed. If the relay is not configured or is down, the old GitHub-issue flow is used.
- **Automatic OCR, always on.** A GitHub Action in the private repository (`inbox-repo/`) reads each new screenshot on GitHub's servers: it works with your computer off.
- **OCR for both screenshot layouts** (`tools/ocr_team_preview.py`): the 2D row with "Ability:" labels and the 3D 3×2 grid. Five kinds of data per Pokémon: Pokémon, level, ability, item and 4 moves. Names are matched against the game data, so small OCR mistakes are corrected (e.g. a badly read name is recovered from its ability and moves).
- **Duplicate protection at four levels:** (1) the relay never stores the same picture twice, not even after it was reviewed (`.done` marker); (2) the OCR flags sets already on the calculator, repeated in the same picture or waiting in another picture; (3) Add is blocked in the Admin when the set already exists (also while editing); (4) the existing check on the Sets tab.
- **Rule change:** a move that exists in the data but is not in the Pokémon's learnset data is now a *note*, not an error (the in-game screenshot shows e.g. Raichu with Wish and Tauros with Quick Attack). Unknown moves are still rejected. `tests/test_data.py` follows the same rule and now includes the level in the duplicate check.
- New tests: `tests/test_ocr.py` (the two real screenshots in `tests/fixtures/`).

## 0.9.0-beta.4

- Replaced generated set-card submissions with player-selected screenshots captured from the in-game Team Preview.
- The feedback flow prepares the first selected screenshot for clipboard paste into the GitHub issue; remaining screenshots are downloaded for attachment when needed.
- Reworked the admin set list into collapsible Pokémon folders.
- Duplicate detection now compares Pokémon, item, ability, level and the four moves (move order does not matter), and blocks equivalent sets before saving.

# Changelog

## 0.9.0-beta.2 (2026-11-28): first public test build

### Direction
- The site is now **100% static** (GitHub Pages). Players can no longer add sets or vote on them (button, modal and voting UI removed), so fake sets are impossible.
- Sets live in `frontend/data/sets.json` and are managed **only by the owner** with the new private **admin app** (`admin/index.html`): add, edit, delete, validate, publish in one commit, backup. It writes straight to the GitHub repository with the owner's fine-grained token and can only contact `api.github.com`.
- The old Flask/database server moved to `legacy_server/` (unused).

### Fixed
- Damage is now floored step by step like the games (crit → roll → STAB → type → modifiers), removing ±1 differences; minimum 1 damage when not immune. Percentages keep 1 decimal.
- **Sniper** only showed a note; it now really multiplies critical hit damage.
- Resist berries: a 16-block `if` chain became one table; added Chilan Berry (Normal).
- "Select both Pokémon" hint was always visible (missing `d-none` after Bootstrap changes).
- The local test database with fake sets ("teste", "bulbateste"...) is no longer shipped.

### Added
- Feedback button: category, text, optional calculation and recent JS errors; opens a pre-filled GitHub issue or your Discord/form.
- `tests/test_data.py`: validates every set against the game data.
- Data moved to `frontend/data/` so the site is self-contained.
- `tools/update_data.py`: refreshes pokemon/moves/items from PokéAPI when PokéMMO adds content (writes only after a complete download).

### Improved visuals
- No Bootstrap CDN (faster, works offline, no third-party request).
- Type chips for both Pokémon, colored base-stat bars, bigger damage cards with colored KO labels and a min–max damage bar.
- Responsive layout (tablet and phone) instead of a fixed 1100 px minimum.
- Beta badge, version in footer, favicon, empty-state hint, better focus outlines.
