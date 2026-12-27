# Big Trout: how the list is built

The scripts run in this order. shortcut: they read and write their working files beside themselves, and the state's section files (`va.json`, `ext/dwr`) are not in this folder; bring those in before the next base build.

1. `read_map.js` reads the published map tiles into one file. `net.js` finds the reach downstream of each reach.
2. `get.js`, `get2.js`: Virginia DEQ impaired waters and springs, National Aquatic Barrier Inventory, USGS water temperatures (May 15 to September 30, 2021 to 2026). `flow.js`: the full daily flow record of each undammed gauge. All read 2026-12-27.
3. `gauge.js`: each gauge's warmest 7 and 63 days, against the map's estimate. `cal.js`: whether spring cooling helps the estimate.
4. `score.js`: limits, points, types. The weights are the one short list at the top.
5. `test.js`: the score against state fish samples and named good and poor rivers.
6. `export.js`, `verify.js`: the list with land access, county (`counties.json`, US Census) and place names: the best 400, then up to 8 for each Virginia county. Then a check of each drainage size against USGS NHDPlus HR. `pack.js` writes `docs/lexington_va/big_trout_data.js.gz`.

`SHOW_PRIVATE` at the top of `docs/lexington_va/big_trout.js` leaves private and unknown land out of the view.
