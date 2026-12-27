# Find my trout: how its data is built

`node --max-old-space-size=8000 find-trout-build/build.js` (about a minute) reads the published Lexington map files, never changing them, and writes `docs/lexington_va/find_data.js.gz`. `node find-trout-build/test.js` checks the search and the log. Run both after a new base build: the data goes by its stretch ids.

- `brown.json`: the Big Trout list's brown and rainbow scores and the most similar gauge for each stretch. `brown.js <big-trout-build folder with its data>` writes it, for the stretches in the last build, so the order is build.js, brown.js, build.js.
- Proven, the Hidden score and the lowest scores offered are at the top of `docs/lexington_va/find_trout.js`. The Hidden weights are a judgment: nobody counts anglers there.
- A state listing, a fish survey or the stocking plan is what names a fish on a stretch. Sightings never do.
- Public land: the map's own land tiles. Only land recorded as open counts. Any overlapping closed or restricted record wins, and "unknown" never counts.
- `dwr_reaches.json`: Virginia DWR's trout reaches layer (https://services.dwr.virginia.gov/arcgis/rest/services/HUB_Layers/DWR_Stocked_Trout_Reaches/FeatureServer/0), read 2026-12-26. A guide, not official boundaries.
- Permit water, its closed parts and parking, read by hand 2026-12-26: https://dwr.virginia.gov/fishing/trout/landowner-permits/ and the maps it links to. The closed parts are approximate, so each is left out with 250 to 300 m to spare.
- Jackson River access points: https://dwr.virginia.gov/waterbody/jackson-river/
- `va.json`: Virginia's outline (US Census).

Left out on purpose: stocked water on private land (open October 1 to June 15 by the owners' agreement), West Virginia, and any spot whose way in crosses land not shown as public.
