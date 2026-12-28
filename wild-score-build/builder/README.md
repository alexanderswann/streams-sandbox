# Wild brook, brown and rainbow scores, for the map builder

`species-score.patch` adds the three scores to `alexanderswann/streams`, made on main at 26c4c0b. It takes the place of the
earlier single-score patch (branch `wild-score-builder`); don't use both. It is an offer: nothing in that repo was changed.

    git switch -c species-score 26c4c0b
    git am species-score.patch
    python tests/test_wildscore.py

- `scripts/wildscore.py` and `wildscore.json` hold the logic and every setting. `06_map.py` calls it just before the stocked score.
- It runs only on a map with `data/wildscore/<area>.json.gz`. Only Lexington has one; other maps keep the fish score.
- `../pack.js` makes that records file from the public downloads (`../download/`).
- The field names are the ones the sandbox pages read (`sB` `sN` `sR` `w3` `fs` `wl` `dm` `w`, `e[10]` in names.js).

**Tested:** on all 67,353 Lexington stretches, every score, label and card sentence is the same as the sandbox's. The new part
of `06_map.py`, the search, the export and a profile entry ran on 1,012 stretches around Lexington.

**Updated 2026-12-28** for the corrected stocking counts (`stocking-build/`, topic 12): `wildscore.py` reads the new words, which name
the county and say how far "another stretch" is, and past 2 miles such a stocking no longer counts, in either state. The records file
has the corrected stocking history. **The words themselves come from `_dated()` in `scripts/troutdata.py`**, which this patch doesn't
change. Until it tells counties apart, a build shows some creeks as "Mixed" because of another creek's stocking.

**Not tested:** a full build, since the raw data isn't here. `06_map.py`, `12_profiles.py` and `tiles.py` as a whole were only
checked for syntax. A build uses finer creek lines, so some stretches may differ.

**Not included**, because they are sandbox pages or data the builder doesn't have:
- the colors, list, pins and filters by species (`docs/lib/streams/species.js` and `../species_page.js`). The builder's own
  page shows the highest score on the map and all three on the card
- `pa` (public access) and `bb` (Big brown), which come from the sandbox's land and Big Trout files
- past stockings and DWR's stocked-water lines are a snapshot from 2026-12-27, so they need a refresh now and then
