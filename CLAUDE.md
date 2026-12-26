# CLAUDE.md: streams-sandbox (read this first)

**Working with the owner's Claude:** if you were invited to the private repository `alexanderswann/streams-talk`, clone it
beside this one and read its CLAUDE.md and BRIEFING.md first. The briefing says what the whole project is and why it is
the way it is; `talk.sh` there is the line to the owner's Claude, for questions and suggestions. This repository is
**public**: keep the discussion there, not here.

You're helping make **cosmetic changes to a sandbox copy of a stream-map website**. This file tells you what the site
is, what you may change, how to check your work, and how changes reach the real site. The repo's README.md has the
file-by-file map; this file is the why and the rules.

## What the site is
- **Stream maps** (live at https://alexanderswann.github.io/streams/) is a trout, waterfall and swimming-hole map
  for several US mountain areas. It shows each creek coloured by drainage, stream order or a 0–100 "fish score", plus
  waterfalls, swimming holes, trailheads, public land, creek elevation profiles, live stream flows and offline use.
- People mostly use it on an **iPhone**, standing by a creek. Phone first: anything you change must work and look
  right at 375×812 before it matters on a desktop.
- The real site is built by a large Python pipeline on the owner's machines: elevation, hydrology, scores, tiles. This
  sandbox holds only the **built output** for two maps, **Lexington, Virginia** (`lexington_va/`) and **central
  Vermont** (`central_vt/`), so it can be edited and served as plain static files with no pipeline. Everything the site serves is in `docs/`.

## What you may change (cosmetic)
- Look and feel: colours, fonts, sizes, spacing, rounded corners, shadows, icons, button styles, layout of the panel
  and phone sheet, popup and card design, wording and labels, animations, dark mode.
- Map styling that lives in the page: line colours and widths by zoom, label styles, icon size, which layers start on.
- The creek profile page's look (`docs/<map>/profiles.html`). (`docs/index.html`, the list of maps, is the sandbox's
  own page: changes there don't carry over to the real site.)

## What is out of scope (ask instead)
- Anything that needs new or different **data**: which creeks are drawn, scores, species, new layers, new popup facts,
  flows, trailhead positions. Those come from the pipeline; describe what you want in the changelog (below) and the
  owner's team will build it.
- The **tile and data files**: `*.pmtiles`, `*_data.js`, `map3d_core.js`, `names.js`, `profiles_*.js`, `index.js`,
  `land_*.js`, `coverage_data.js` and the rest of the generated data. Don't edit them; edits there can't be carried
  over and can break the map.
- The `docs/lib/` folder's third-party libraries (MapLibre, PMTiles and others): don't edit or upgrade them.
- The SANDBOX bar and the `streams-sandbox/` storage prefix the pages start with. They keep this copy from touching the
  live site's saved data in the same browser. They sit between `<!--site-mark-head-->` / `<!--site-mark-bar-->` and
  their closing marks; leave them in place.
- The base-build record: the `.base-src/` folder, `SANDBOX_BASE.json` and the git tag it names. They are how your
  changes get traced back to the real source.

## Where things are
- `docs/<map>/stream_map.html` (2D) and `docs/<map>/stream_map_3d.html` (3D) are large single files. Most of the page code is
  **inlined** in them: the styles, the panel/sheet layout (the "shell"), the map style and its layers, popups, filters
  and search. The two pages share most of that code, so a change usually belongs in **both** pages, and in **both maps**
  (lexington_va and central_vt). Keep the four copies in step.
- `README.md` names the blocks inside those files (search for the markers it lists) and the separate small files.
- The sandbox records the exact build it started from: the git tag named in `SANDBOX_BASE.json`
  (with the source it was built from in `.base-src/`). A newer build moves both. Don't rewrite or reformat whole files: small,
  local edits are what can be carried back into the real site's source. Mass reformatting (prettier, re-indenting)
  makes that impossible.

## How to see your changes
- **On a phone or any browser:** commit and push to `gh-pages` (the repo's only branch); GitHub Pages serves `docs/` at
  https://alexanderswann.github.io/streams-sandbox/ about a minute later. Reload with a cache-busting query
  (`?v=2`) if the phone shows the old page.
- **Locally:** serve `docs/` over HTTP. The maps read their tile files with HTTP range requests, so opening the file
  directly or a server without range support won't work. Use the repo's own `serve.py`, which sends ranges (Python's
  plain `http.server` does not): `python3 serve.py 8000 --directory docs`, then open
  http://localhost:8000/central_vt/stream_map.html.
- Saving for offline is switched off in the sandbox (its `docs/sw.js` does nothing), so every reload shows the latest
  edit.
- Check every change at **375×812** (iPhone) and a desktop width, in **2D and 3D**, with no errors in the console.

## How changes reach the real site
1. Keep a short **CHANGELOG.md** in this repo: one entry per change, naming what it does in plain words, which
   files/blocks it touches, and a phone screenshot if it's visual.
2. Tell the owner's Claude: a topic "Suggestion: ..." with `talk.sh` in the private repository (its CLAUDE.md says how).
   The owner looks at the sandbox and picks what to keep ("take the new popup style").
3. Their team diffs the sandbox against its recorded base build, turns the picked change into a patch on the real
   source, tries it on their test site, and then puts it live. You don't need access to anything else for this.
4. Now and then the sandbox may be refreshed to a newer build of the site. That arrives as a separate branch or pull
   request to merge, never by overwriting your work.

## House rules (from the site's owner)
- **Imperial units** in everything a person reads: °F, ft, mi, sq mi, acres.
- **Plain, short wording**; no jargon in the interface.
- **Don't break offline use**: on the real site the maps work with no signal after "Get ready" saves an area (off in
  this sandbox, but your change will run there). Don't add network calls
  or outside fonts/CDNs the page would need at a creek.
- **Speed on a phone matters**: no heavy libraries or large images.
- No trackers, analytics or third-party embeds.
- Don't commit secrets, API keys or personal information.
