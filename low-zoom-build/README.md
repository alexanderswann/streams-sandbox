# The zoomed-out map's light tiles

`docs/lexington_va/map_lo.pmtiles` holds `map.pmtiles`' own tiles for zooms 5 to 10, without the creeks the page hides at
those zooms (`CREEK_ZOOM` in `stream_map.html` and `stream_map_3d.html`). Nothing else is changed or added, and
`map.pmtiles` is only read. A phone's first screen needs about 0.3 MB of it, instead of 2.3 MB.

- **Rebuild it after every change to `map.pmtiles` or `CREEK_ZOOM`:** `node low-zoom-build/build.js` (a few seconds), and
  commit both files. Otherwise the zoomed-out map keeps the old scores and colors.
- `node low-zoom-build/build.js check` compares every tile with `map.pmtiles`, and fails if it has changed since.
- The page uses it only while the small creeks are hidden. A filter, a search, a drainage in focus, an open card, similar
  streams or the best remote water, or a failed download, brings back `map.pmtiles` until the page is reloaded.
- The two pages' part is the block after `loX` (`setTransformRequest`, `fullTiles`). Removing it and the file undoes it all.
- In the tilted 3D map, creeks near the horizon can appear a little later than before while zooming in.
