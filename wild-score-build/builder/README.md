# The wild trout score, for the map builder

`wild-score.patch` adds the score to `alexanderswann/streams`, made on main at 26c4c0b. It is an offer: nothing in that
repo has been changed.

    git switch -c wild-score 26c4c0b
    git am wild-score.patch
    python tests/test_wildscore.py

- `scripts/wildscore.py` and `wildscore.json` hold the logic and every setting. `06_map.py` calls it just before the stocked score.
- It runs only on a map with `data/wildscore/<area>.json.gz`. Only Lexington has one, so other maps keep the fish score.
- `../pack.js` makes that records file from the public downloads (`../download/`).

Tested: on all 67,353 Lexington stretches it gives the same score and label as `../build.js`. The new part of
`06_map.py`, the search, the export and a profile entry ran on 1,012 stretches around Lexington.

Not tested: a full build, since the raw data isn't here. 12_profiles.py, 06_map.py and tiles.py as a whole were only
checked for syntax. A build uses finer creek lines, so a few stretches may differ from the sandbox.

Not included: the sandbox page's own Proven, Stocked and Hidden lists, which aren't in the builder. They are in `../page.js`.

`../build.js` on this branch has a correction the live sandbox does not have yet: 687 stretches go from "Not enough data"
to "Possible".
