# Which stocking belongs to which creek

The map used to add up the stockings of every creek with the same name (five South Rivers). Here each state record is tied to
the state's own mapped section by county, water and the words in brackets, never by the name alone. A record that can't be tied
to one creek gets no count: the card says "how often in 2026 is unknown".

| File | What it is |
|---|---|
| `get.js` | reads the lists and sections of Virginia DWR and West Virginia DNR (web) into `lists.json` and `sections.json` |
| `match.js` | which record belongs to which section, and which stretches lie on it |
| `text.js` | the words for each stretch |
| `words.js` | the stretches whose words change, into `words.json.gz` |
| `test.js` | one count for each water and county |

## Rebuild
`<data>` is the folder with `R.json.gz` that the wild scores use (too big for the repo).

    node stocking-build/get.js                                               # new stockings, when wanted
    node --max-old-space-size=7000 stocking-build/words.js <data>
    node stocking-build/test.js
    node land-and-type-build/history.mjs, then labels.mjs                    # stocking history and labels, from a det.json with the new words. Before the scores, which read the history
    export WS_DATA=<data>                                                    # needs R.json, unzipped
    node --max-old-space-size=7000 wild-score-build/apply.js <data> docs/lexington_va <out>      # words, wild and stocked scores; copy <out> into docs
    node --max-old-space-size=8000 find-trout-build/build.js && node find-trout-build/test.js
    node low-zoom-build/build.js
    node wild-score-build/offline.js docs/lexington_va
    node data-check/check.js --stamp && node simpler-build/test.js

The real site's `_dated()` in `scripts/troutdata.py` still adds up creeks that share a name. Until it learns the county and the
section, its next build brings the old counts back.
