# Wild trout score, Lexington map

**On the sandbox since 2026-12-27.** The real site keeps its own score.

The score asks one question first: can trout live here through late summer? Good shade, size or gradient can't make up for
water that is too warm or too low.

    score = 100 x limit x connection x evidence x (0.35 + 0.65 x habitat) x fire, heat, channel, acid

- **limit**: the weaker of two chances, that summer water stays under the species' limit (with the estimate's error) and
  that drought flow is enough. Warmer water needs more flow. Worked out for brook, brown and rainbow; the best one counts.
- **connection**: a clue, never a veto (0.6 to 1). Along the water to confirmed wild trout, cold water or cold inflow.
  Complete barriers stop trout moving up. A warm mile counts as three.
- **evidence**: a (surveys over years) to e (stocked). Only a and b confirm a creek. One sighting adds nothing.
- **label**: Confirmed, Likely, Possible, Unlikely (held at 25 or less), Not enough data (held at 40 or less).

Every number is in `config.json`, marked published, measured or estimate, with its source.

## Rebuild
Needs Node. The data folder (stretches, readings, surveys, barriers) is too big for the repo; `download/` has the scripts
for the public records. Start from the original `docs/lexington_va` files.

    gunzip <data folder>/R.json.gz   # once
    export WS_DATA=<data folder>
    node --max-old-space-size=6000 wild-score-build/check.js                     # tests
    node --max-old-space-size=6000 wild-score-build/report.js <data> out.json    # comparison tables
    node wild-score-build/page.js docs/lexington_va                              # page edits, once
    node --max-old-space-size=6000 wild-score-build/apply.js <data> <original lexington_va> docs/lexington_va
    node wild-score-build/offline.js docs/lexington_va

`docs/` data files come from the real site's pipeline, so a new build there overwrites this. To keep it, the logic in
`build.js` has to move into that pipeline.

`apply.js` also writes each stocked creek's best stocked stretch into names.js (`e[9]`), for the map's Stocked list.

## Known limits
- Most temperatures are estimates (about 3 F off). 1,620 stretches have measured summer readings.
- No map-wide depth, pool or width data exists, so none is used.
- The flow needs were set from Virginia's listed trout streams, so the listing test is a little easier than a true one.
- Rainbow's 63-day limit is borrowed from brown trout.
- "When" colours are rescaled from rounded values and can be a point or two off.
