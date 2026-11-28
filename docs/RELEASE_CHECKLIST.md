# Release checklist: beta 0.9.0-beta.5 (static site + private screenshot inbox)

## Before publishing
- [ ] `python -m unittest discover tests -v` passes (sets and data are valid)
- [ ] Serve `frontend/` locally (`python -m http.server 8000`) and run `runDamageTestCases()` in the console: "All tests passed"
- [ ] `window.GITHUB_REPO` (or `FEEDBACK_FALLBACK_URL`) set in `frontend/index.html`
- [ ] Put your Discord/forum link in `docs/BETA_TESTING.md`
- [ ] The `admin/` folder is NOT in the repository (it is in `.gitignore`)

## Publish
- [ ] Push to a public GitHub repository, Settings → Pages → `main` / root
- [ ] Open the Pages URL on desktop and on a phone; pick two Pokémon; damage cards appear; the Pokémon selector shows the saved sets
- [ ] Press **Send feedback** and confirm the pre-filled GitHub issue opens

## Admin app
- [ ] Create the fine-grained token (Contents: Read and write, only this repository)
- [ ] Open `admin/index.html`, connect, add a test set, **Publish**, wait ~2 min, reload the site, confirm it appears
- [ ] Delete the test set, **Publish**, confirm it disappears

## During the beta
- [ ] Read the feedback issues regularly and group them by category
- [ ] Bump `APP_META.version` in `frontend/index.html` on every release
- [ ] Token expires? Create a new one (see the guide)

## Private screenshot inbox (beta.5)
- [ ] Private repo created from `inbox-repo/` (with the `.github/workflows/ocr.yml` file) and the variable `SITE_REPO` set
- [ ] Relay deployed (`relay/`), `GH_TOKEN` secret set, `ALLOWED_ORIGINS` = your Pages URL
- [ ] `window.INBOX_RELAY_URL` set in `frontend/index.html`
- [ ] Admin token also has access to the inbox repository
- [ ] Send a test screenshot: Actions run is green, Admin → Suggestions / Prints → Refresh shows the sets
- [ ] Add one set, Publish, confirm it left the inbox; Delete another; send the same picture again and confirm it is refused as already received
