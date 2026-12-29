# How dwr_streams.js.gz is built (Virginia's mapped stocked sections)

In a work folder with a `dwr/` folder in it: save layer 1 of Virginia DWR's TroutApp map service as `dwr/raw.geojson`, then run
`look2.js` (our stretches), `m2.js` (matches them), `pack.js` (writes the file into the map folder), then `ver.js` and `ver2.js` (check
it against the state's own lines). `mvt.js` reads the tiles. Run again on 2026-12-29, when `pack.js` began to carry DWR's own label, stocking category and note for each section (`kinds`, `sec`, `of`) and where the labels stand (`labs`).
