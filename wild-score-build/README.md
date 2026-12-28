# Wild brook, brown and rainbow scores, Lexington map

**On the sandbox since 2026-12-27.** The real site keeps its own score. Each species has its own score, label, evidence,
limiting factor and confidence on every stretch. Nothing is copied from one species to another.

    score = 100 x limit x connection x evidence x (0.35 + 0.65 x habitat) x fire, heat, channel, competition

- **limit**: the weakest of three chances, each with the species' own limits: summer water stays cool enough (with the
  estimate's error), drought flow is enough, and the water is not too acid.
- **connection**: a clue, never a veto. The distance by water to confirmed wild trout of the same species. Complete
  barriers stop trout moving up. A warm mile counts as three.
- **evidence**: a (surveys over years, or young fish) to d (one sighting). Only a and b confirm. A stocking is never proof.
  Browns with no young fish need three survey years over eight; rainbows need a DWR listing or young fish.
- **label**: Confirmed, Mixed or origin unknown (stocked there too, or nothing proves the fish hatched there), Likely,
  Possible, Unlikely (25 or less), Not enough data (no number).
- Records that say only "trout" are shown as species unknown and count for none.

Every number is in `config.json`, marked published, measured or estimate, with its source.

## Rebuild
Needs Node. The data folder (stretches, readings, surveys, barriers) is too big for the repo; `download/` has the scripts
for the public records. `apply.js` works on the original `docs/lexington_va` files or on the live ones.

    gunzip <data folder>/R.json.gz   # once
    export WS_DATA=<data folder>
    node --max-old-space-size=7000 wild-score-build/check.js                     # tests, and the DWR listing comparison
    node wild-score-build/species_page.js docs/lexington_va                      # page edits, once (done)
    node --max-old-space-size=7000 wild-score-build/apply.js <data> <original lexington_va> <out>   # copy its files into docs
    node --max-old-space-size=8000 find-trout-build/build.js                     # Find my trout reads the scores
    node wild-score-build/offline.js docs/lexington_va

`docs/` data files come from the real site's pipeline, so a new build there overwrites this.

What the page reads: `sB` `sN` `sR` (scores), `w3` (labels, brook brown rainbow), `fs` `wl` (the highest), `dm` (drive,
minutes), `pa` (some public access) on each stretch; `e[10]` in names.js (each creek's best stretch per species); the
card's words from the detail tiles. The page code is `docs/lib/streams/species.js`.

## Known limits
- Most temperatures are estimates (about 3 F off). 1,620 stretches have measured summer readings.
- No map-wide depth, pool, cover or food data exists, so none is used. Browns want all of those.
- With its own records hidden, a listed brown or rainbow creek comes out Unlikely about a third of the time: the land and
  water alone don't tell where people once put browns and rainbows.
- The flow needs were set from Virginia's listed trout streams, so the listing test is a little easier than a true one.
- "When" colors for one species are its share of the highest species' half-month value.
- The list tries a filter on each creek's best stretch only.
