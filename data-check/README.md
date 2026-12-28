# Do the add-on files still fit the map?

The add-on files know a stretch of creek only by its number. When the map is rebuilt the numbers can move, and then every
add-on would describe the wrong creek without a warning. Run this after a rebuild, and before you publish:

    node data-check/check.js             says OK, or lists what is wrong in plain words
    node data-check/check.js --stamp     after you rebuilt an add-on: notes which map build it was made for (stamp.json)
    node data-check/test.js              breaks a copy of each file, 22 ways, and shows that the check catches each one

It covers `creek_facts`, `creek_history`, `creek_labels`, `big_trout_data`, `find_data` and the wild trout scores (in
`index.js.gz`, `detail.pmtiles` and `names.js.gz`): made for this build, no stretch missing, counts that agree. It also checks that
`map_lo.pmtiles`, the light tiles of the zoomed-out map, was cut from this `map.pmtiles`, and looks up Mossy Creek, Buffalo Creek, Saint Marys River, Woods Creek, and the Jackson River above and below Gathright Dam by name and
place, and compares what the files say about them. `--stamp` writes nothing while anything is wrong.

A new map build always fails first, for all six: rebuild each file (the message names its folder), then stamp.
The check can't tell whether a fact is true, only whether it sits on the right creek. It reads nothing from the web.
