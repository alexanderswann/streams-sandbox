# How dwr_streams.js.gz is built (Virginia's mapped stocked sections)

In a work folder with a `dwr/` folder in it: save layer 1 of Virginia DWR's TroutApp map service as `dwr/raw.geojson`, then run
`look2.js` (our stretches), `m2.js` (matches them), `pack.js` (writes the file into the map folder), then `ver.js` and `ver2.js` (check
it against the state's own lines). `mvt.js` reads the tiles. These were not run again when they were put here on 2026-12-27.
