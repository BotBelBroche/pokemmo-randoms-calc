# Beta test guide (for players)

Thanks for helping! This is an early public test of the PokéMMO Randoms damage calculator. **Numbers can be wrong. Finding that out is the point.**

## What to try

1. Pick two Pokémon, fill item / ability / moves and compare the damage % with what you see in real PokéMMO battles.
2. Try boosts, weather, screens, status, hazards, Trick Room, critical hits.
3. Pick a Pokémon with a saved set from the selector and check the set matches what you meet in game. If a set is wrong or missing, tell us with the feedback button.
4. Use it on your phone and on a small window.

## How to report

Press **💬 Send feedback** (top bar or footer). Please include:

- The Pokémon, levels, items, abilities, moves and field conditions.
- **What the calculator said** and **what happened in the game** (exact HP lost if you can).
- Leave "Attach my current calculation" ticked: it lets us reproduce it in seconds.
- Optional: your Discord/e-mail if you want a reply.

## Known limitations of this build

- The calculator follows the modern mechanics (critical hits ×1.5, Fairy type, newer abilities and items) because that is what PokéMMO uses. The game data also contains Pokémon and moves from newer games that PokéMMO does not have yet; they are kept on purpose so new content is easy to add. Just ignore them.
- Multi-hit moves are calculated as a single hit.
- Variable-power moves not yet supported show "Var" / are listed by `runModifierCoverageReport()`.
- Saved sets are chosen by the owner only. If one is wrong or missing, use the feedback button.
- Your calculation is saved only in your own browser.

## Privacy

Feedback is sent as a GitHub issue or to the owner's Discord/form, with the text you write, the app version, browser info and (if you leave the box ticked) your current calculation. No ads, no trackers, no third-party scripts.
