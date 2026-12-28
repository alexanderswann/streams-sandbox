# How the stream type, history and label files are built

Run each script from a work folder outside the repository, for example `node ../streams-sandbox/land-and-type-build/match.mjs`.
Inputs and results are read and written there. `reach`, `land` and `facts` need the npm packages `pmtiles`,
`@mapbox/vector-tile` and `pbf` beside the scripts. Nothing the map loads uses them.

| Order | Script | Reads | Writes |
|---|---|---|---|
| 1 | `reach.mjs`, `land.mjs` | the map's tiles | `reach.json`, `det.json` |
| 2 | `fl.mjs` | USGS flowlines (web) | `fl.json` |
| 3 | `match.mjs` | `fl`, `reach`, `dams.json` | `match.json`, `damtrace.json` |
| 4 | `facts.mjs` | `reach`, land tiles | `facts.json` |
| 5 | `types.mjs` | the above, `springs.json` | `creek_facts.js`, first version |
| 6 | `types/spr`, `get`, `wq`, `alk`, then `net`, `sites` | springs, gauges and water samples (web) | `deq`, `wv`, `T`, `wq`, `alk`, `sites` (.json) |
| 7 | `types/build2.mjs` | all of that | `creek_facts.js.gz` |
| 8 | `history.mjs` | `stock/<year>.html`, `gage/<site>.txt`, `counties.json`, `SE_BKT_SampleCounts.csv` | `creek_history.js`, `W.json` |
| 9 | `labels.mjs` | `det`, `W`, `creek_history.js` | `creek_labels.js.gz`, straight into the map folder |

Then `node data-check/check.js --stamp`.

- Checked 2026-12-27: with the inputs of December 26, steps 7, 8 and 9 give the live files again, byte for byte. Steps 1 to 6
  were not run again. The inputs (28 MB) are on Andrew's PC, not here
- Not kept as a script: how `dams.json` was cut from the National Inventory of Dams, `springs.json` from the map's own spring
  layer, and the downloads of the stocking pages (Virginia DWR), gauge records (USGS) and trout samples (doi 10.5066/P9DQID6G)
- `types/types2.mjs` holds the thresholds (RULE) and the agencies' published types (PUB). `types/rep.mjs` and `table.mjs` report
- `check_labels.js`, `check_banks.js`: self-checks

## Private owners' names

`node land-and-type-build/strip_names.js`, run in the repository's folder, takes private names out of `land.pmtiles` and checks every shape and other
field. Run it after every rebuild of the land tiles. It keeps the old file in `../land-before-names/`. That file holds private
names and must never be put in this repository.
