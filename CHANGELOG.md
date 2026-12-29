# Changelog

<!-- One entry per change, newest first: - YYYY-MM-DD: what it does, in plain words; files and blocks (e.g. docs/*/stream_map*.html, shell-css #shell-top); phone screenshot if visual -->

Lexington only (docs/lexington_va/stream_map*.html, results.js, good_today.js, find_trout.js, big_trout.js, dwr_streams.js.gz). Asked for by Andrew. Picture: changelog/2026-12-29-dwr-labels.jpg

- 2026-12-29: Virginia DWR's own label stands beside the yellow edge: put and take, delayed harvest, special regulation, youth or fee fishing. The creek's page says it too, with DWR's note for the section and what the label means. Read again from DWR's TroutApp map on 2026-12-29 (114 sections on this map; Potts Creek in Craig County is left out, as DWR's line is too far off ours). The 3D map has the edge and labels now
- 2026-12-29: every section on DWR's list is drawn, also where the filters leave its creek out: there with a gray middle
- 2026-12-29: the green public access edge shows without the Public access filter, and other creeks keep a fainter one while a creek is open. Same data and same meaning: dashed is limited, or check first
- 2026-12-29: "High water" now starts over the 90th percentile of the gauge's whole record for the date, not the 75th. From the 75th to the 90th the flow counts as good for trout, with a wading note of its own ("Careful wading: strong current"). Rising water, warm water, ice, access and nesting warnings are unchanged, and so is Swim & Explore's high water note. This changes a limit Alexander okayed on 2026-12-28
- 2026-12-29: one failed answer from USGS no longer blanks the usual flow of every gauge asked for with it
- Test: node good-today-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, results.js, phone.js). Asked for by Andrew. Picture: changelog/2026-12-29-layers-ramps.jpg

- 2026-12-29: the list's numbers are off the map (2D and 3D). They stay in the side list. Pointing at a row still lights its whole creek
- 2026-12-29: the yellow edge on Virginia DWR's stocked and special regulation water is back, in place of the dashed dark one, at every zoom (2D; the 3D map never had it). It sits inside the green public access edge, so both show. The map's key names it
- 2026-12-29: the Layers button stands on the map on a computer too, top right. A second press closes the panel
- 2026-12-29: Layers, Access, "Boat ramps": 109 boat ramps (B) and 84 hand launches (H), off until switched on, with directions. No new data: they are the access points names.js already has, from Virginia DWR and DCR, WVDNR and the Forest Service. Alexander okayed the layer
- Test: node simpler-build/test.js

Lexington only (docs/lexington_va/results.js, good_today.js, phone.js, stream_map*.html). Five-phase brief, phase 5: the look. Andrew picked mockup B, "Quick answers". Pictures: changelog/2026-12-28-look-1108.jpg, -look-375.jpg

- 2026-12-28: each creek in the list is a white card on a pale sage panel, its score first. The styles are in one block at the end of results.js's CSS ("the look")
- 2026-12-28: who may fish has a mark, a word and a color: a check on green for public, a half circle for partly public, "!" on rust for anything to ask or check first. Gold stays for hidden spots. Dark green is only the main button and what is chosen
- 2026-12-28: a creek's page opens with four questions: Big browns? Can I fish it? OK today? How far? "OK today?" shows the most cautious thing the verdict under it says, and names the others. The verdict and its warnings are unchanged and still open
- 2026-12-28: a tap says what "Hidden 92 of 100" and a resident, seasonal or confluence spot mean
- 2026-12-28: the nesting warning and "Could hold one, not proof" are one note, both lines in sight, full text a tap away. "Clear all" shows from two filters up
- 2026-12-28: on a phone, a creek's page folds to its name, score and access. Its folded and half stops used to be the same height
- 5 full cards fit at 1108x701 and 4 at 375x812, as before. No score, order or data changed
- Test: node simpler-build/test.js, good-today-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, results.js, big_trout.js, find_trout.js, section_names.js, docs/lib/streams/creek.js). Five-phase brief, phase 4: the creek pages. Pictures: changelog/2026-12-28-creek-1108.jpg, -creek-375.jpg

- 2026-12-28: a creek's page reads in one order: name, verdict, score, drive and access, the warnings, the buttons, why it ranks, access and parking, best time, Details. The warnings stay open and above Directions
- 2026-12-28: the long Big trout breakdown (score table, county, dry year, records) is under Details. The reasons for and against stay in sight. No score changed
- 2026-12-28: the drive says where it ends: "1 hr 21 min, Drive to Gathright Dam". Where the map names no parking it says "Drive to the nearest road"
- 2026-12-28: anglers' name first where the map has one: "Lower Jackson", with "Local name for Jackson River Tailwater" under it, on the page, the list, the pins and the map. Search finds either, and saved creeks and old links go by place, not name
- 2026-12-28: a line under the name that repeats it is gone (Buffalo Creek / Buffalo Creek), and the river it runs to says "drainage". An unnamed creek's page is titled as in the list, with the whole of where it is under it
- 2026-12-28: said once instead of twice: the usual water temperature, and the long access note, which stays in the warnings and under Access
- 2026-12-28: the access details say how much of the walk in was checked: only where it leaves trails and roads
- 2026-12-28: fixed: with a creek picked, the other creeks' green outlines stayed on and a white edge hid the picked creek's own. Now only its own outline shows, and it is drawn whole
- 2026-12-28: fixed: in 3D a row could fail to open its creek when a hill hid it or a neighbor lay closer
- Test: node find-trout-build/test.js, simpler-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, results.js). Five-phase brief, phase 3: the results. Pictures: changelog/2026-12-28-list-1108.jpg, -list-375.jpg

- 2026-12-28: a "Big browns" button leads the list, and the map opens on it where nothing was set: brown trout, public access, biggest first. A link with filters but no sort still opens on Best match, and what a visitor had set is kept. The address now always says its sort. No score or order changed
- 2026-12-28: only Big browns, Filters, the trout and the drive stay over the list. Proven, Stocked, Hidden, the stream type, its colors and access are in Filters, each a chip while it is on. Hidden is a switch of its own and works with Big browns, in the order it had
- 2026-12-28: a row is the name and score, then the drive, access and the water now, then a short reason from the data ("60°F in summer, dam-fed, limited by food."). "About" marks an estimate. The water now shows only where a gauge on that very stretch has answered
- 2026-12-28: the bar under a score shows how sure it is: solid, lighter or outlined, with a word under it
- 2026-12-28: a name that is in the list twice says its county or river. An unnamed creek is "Tributary of Bullpasture River"
- 2026-12-28: pointing at a row lights its whole creek and its pin, and pointing at any part of the creek lights the row. "Fit results" shows the whole list on the map, which never moves by itself
- 5 full rows fit at 1108x701 (6 where names are short) and 4 at 375x812, from 5 and 3

Lexington only (docs/lexington_va/stream_map*.html, results.js; creek_reaches.js.gz built again and creek_lines.js.gz new, both by creek-reaches-build/build.js). Five-phase brief, phase 2: the map. Pictures: changelog/2026-12-28-map-far.jpg, -map-near.jpg, -map-explore.jpg, -map-375.jpg

- 2026-12-28: two creeks of one name in one drainage light up apart. 134 names were like that: three Big Runs on the South Fork Shenandoah, 20 miles apart, and Rockbridge's South River with Augusta's. Pieces of a name more than 1.5 miles apart are now two creeks. The list, its counts and its order are the same
- 2026-12-28: far out (below zoom 8) a creek that matches is whole too, a thin gray line under its scored stretches. The tiles there carry no names, so the lines come from creek_lines.js, 95 KB, loaded only when someone zooms that far out with a filter on
- 2026-12-28: ponds wait until closer in: 40 acres and up at zoom 8, 20 at 9, 8 at 10, 3 at 11, all from 12. Lake sizes are read from the lakes' own words
- 2026-12-28: creek names are a little larger, all in one dark blue, with a wider white edge and more room between them. The drainages' colors on them were too pale to read (kept while the creeks are colored by drainage)
- 2026-12-28: private land in Swim & Explore and Access & land has much lighter red stripes and thinner red outlines, so the creeks and falls stand out. It is still striped, and a tap still says who owns it
- 2026-12-28: the outline's key says "Green: public access. Dashed: limited, or check first. None: private or unknown."
- 2026-12-28: "Public walk in only" says what it knows: only the part of the walk off trails and roads was checked, against land recorded as private or closed
- Test: node simpler-build/test.js, node creek-reaches-build/build.js check

Lexington only (docs/lexington_va/stream_map*.html, results.js, explore.js, big_trout.js, docs/lib/streams/labels.js). Five-phase brief, phase 1: access and safety, with the first part of the shorter panel. Pictures: changelog/2026-12-28-walkin-1108.jpg, -walkin-375.jpg, -disagree-375.jpg

- 2026-12-28: where the hand-checked record and the land records disagree, the list, the creek page and the filters say "Records disagree, ask first", or "Permit required, records disagree" on permit water. Both answers stay on the page and neither is picked. results.js answer()
- 2026-12-28: a creek whose mapped walk in crosses land that isn't listed as public says "Public water, check the walk in" (or "Partly public, check the walk in") in the list and on its page. It stays in the results
- 2026-12-28: new filter "Public walk in only" (walkin=public in a link) leaves those creeks out. A creek with no mapped walk stays in, as nothing is known against it
- 2026-12-28: the panel is shorter: Proven, Stocked, Hidden and Public access are in Filters, what is on shows as chips to tap off, and the score note and nesting warning are one line with the full text a tap away. "Show on map" is only in Layers
- 2026-12-28: no results: buttons that take filters off, each with the number of creeks it gives; if no single one helps, the fewest that do together
- 2026-12-28: a creek page puts the long score breakdown under Details, keeps every warning in the open, and names its confidences: "Stream type: high confidence", "Big trout: low confidence". Water on the state trout plan with no stocking record says so
- Test: node simpler-build/test.js (the access words on every listed stretch, and the filter)

Lexington only (docs/lexington_va/stream_map*.html, results.js; creek_reaches.js.gz is new, built by creek-reaches-build/build.js). "Big, hidden wild browns", phase 2 of 4: whole rivers and the Biggest browns map. Pictures: changelog/2026-12-28-rivers-1108.jpg, -rivers-375.jpg

- 2026-12-28: a creek that matches anywhere is drawn whole. A creek is its name and its drainage together, so two of one name don't light up together; an unnamed one shows only where it matches. The list, its count and the filters return the same creeks as before. results.js water(), reachKeys(). Limit: the far-out tiles (below zoom 8) carry no names, so out there a small creek shows only where it matches
- 2026-12-28: in Biggest browns the stretches with no Big Trout score are a solid gray line, thicker than the creeks that don't match, and gray no longer appears in that score's color scale. The rated stretches also show far out
- 2026-12-28: the dashed dark edge (state stocked or special regulation list) shows from zoom 10.5 in, not as specks far out
- 2026-12-28: with Public access on, a green outline: solid where the whole stretch is recorded public; dashed where only part is, a permit is needed, there is only an access point, or the records differ; none where private or unknown. It follows the same one answer as the list. results.js edges()
- 2026-12-28: numbered pins stand beside the creek with a thin line to the exact spot, on the emptier side. A pin keeps its side while the map pans and chooses again after a zoom or a turn. results.js lay()

Lexington only (docs/lexington_va/stream_map*.html, results.js, good_today.js, find_trout.js, big_trout.js, docs/lib/streams/creek.js). "Big, hidden wild browns", phase 1 of 4: access and safety. Pictures: changelog/2026-12-28-access-1108.jpg, -access-375.jpg

- 2026-12-28: one answer to who may fish a stretch, for the list, the filter, the creek page, "Where to start", the Big trout part and Directions. Where the hand-checked record and the land records disagree, both are told and neither is picked ("records differ"). Public banks with a private walk in say so. results.js answer()
- 2026-12-28: two stretches (Buffalo Creek 63044, Mossy Creek 48760) say "Permit required" instead of "Partly public", because one hand-checked record says a permit is needed. The filters list the same creeks as before
- 2026-12-28: Directions wait inside the access part, under its warning, where the records disagree and no parking was checked by hand
- 2026-12-28: the sort "Good today" is "Conditions today" (old sort=today links work): grouped best first, with high water, too warm and near freezing under "Not today", and "Nothing rates good right now" at the top when that is so. Good water where trout may be nesting, or where you must ask first, is under "With care"
- 2026-12-28: new: "Near freezing, ice possible" at 33 °F or colder, or when USGS marks ice. The other limits are unchanged. 33 is this map's own choice, not an agency's
- 2026-12-28: one verdict at the top of a creek page in place of three, the most cautious thing first, then every other caution. An estimate from another creek's gauge can add a warning, never a good word. good_today.js verdict(). Okayed by Alexander, as are the two above (talk topic 15)
- Test: node simpler-build/test.js, node good-today-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, explore.js, results.js, big_trout.js, find_trout.js, phone.js, docs/lib/streams/creek.js). "Where should I go for a big brown?", phase 1 of 5: bugs. Pictures: changelog/2026-12-28-phase1-1108.jpg, -phase1-390.jpg

- 2026-12-28: the filters stay the same through any order of tabs. Access & land kept older filters of its own, and Fish took them over. Both read one set now; each still has its own layers. explore.js share(), the page's stRead and stWrite
- 2026-12-28: with "Biggest browns" on, the map's colors, the key and the creek page go by the Big Trout score too. Creeks it doesn't cover are thin pale lines, "Not rated". results.js bigNow()
- 2026-12-28: Hidden, "Best match" sorts by hidden score x fish score, so a quiet creek with poor fish can't lead. No score changed. Okayed by Alexander (talk topic 14)
- 2026-12-28: the Big trout part of the creek page gives the same water temperature as the top of the page. It always said "unknown". find_trout.js water()
- 2026-12-28: yellow means hidden only. The state's stocked and special regulation water has a dashed dark edge instead of a yellow one (2D). Pins: circle proven, square stocked, teardrop hidden, flat pill for the rest. Each stream type has its own gray icon, in color only while the creeks are colored by type. creek.js icon()
- 2026-12-28: a link followed while the map is open is applied whole: tab, layers, filters, sort and open creek. It only moved the map before. The page's followLink(). The link to the other map also carries the sort from the start
- Test: node simpler-build/test.js

Lexington only (docs/lexington_va/good_today.js, results.js and three lines of stream_map*.html; good-today-build/). "Good today?". Okayed by Alexander, topic 13. Phone: changelog/2026-12-28-good-today.jpg

- 2026-12-28: a creek's card says whether today's flow and water temperature suit trout, from the live gauge on that stretch, with the reading, its time and the reason. It warns when the water is too warm to fish responsibly (above 68°F) and when it is high. It is not a trout score and never calls a creek safe. The limits are linked on the card (Virginia DWR, Maryland DNR, Michigan DNR, USGS)
- 2026-12-28: no gauge on the stretch, a reading older than 3 hours, no water temperature, or no usual flow for the date: "Unknown". A reading is never borrowed from another creek
- 2026-12-28: "Good today" is a choice in Sort (sort=today in a link). It lists only creeks with their own live gauge
- Test: node good-today-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, phone.js, results.js). Smaller numbers on the map. Phone: changelog/2026-12-28-small-numbers-375.jpg

- 2026-12-28: the numbered pins are smaller: 21 px on the map (they were 30), 26 px in the list (they were 32). The tap area on a phone stays 44 px. The open creek's pin is 34 px, so it stands out. The first-visit "Tap any creek" note no longer covers pins in Fish
- Test: node simpler-build/test.js

Lexington only (docs/lexington_va/results.js, explore.js, stream_map*.html, docs/lib/streams/creek.js and labels.js). The Fish filters are buttons in the left panel again. Pictures: changelog/2026-12-28-panel-1108.jpg, -panel-card.jpg, -panel-375.jpg

- 2026-12-28: the Fish filters are on/off buttons above the list, not menus over the map: trout, creeks (All, Proven, Stocked, Hidden), stream type, Public access, the Drive time menu and More filters. One click on, one off; the count, list, pins and lines follow at once. "Clear all" is beside the count. results.js mountBar(), sync(); still one shared state (map_state.js)
- 2026-12-28: "Show on map" (Public land, Parking, Waterfalls) turns the same layers as the Layers panel on and off and never changes the list. Parking says "zoom in" while the map is too far out to draw it
- 2026-12-28: nothing of the list floats over the map: "Search this area" is in the list's head, and the "Filtered creeks" label is gone. In a low window and on a phone the buttons scroll away with the list, and the count, Sort and Clear all stay
- 2026-12-28: a creek row is its number, name, one line of facts and score. A second line shows only when there is something the red pin doesn't say (not confirmed, stocked, too warm and so on). Pointing at a row shows its numbered pin, also one hidden under another
- 2026-12-28: a creek card starts with its number in the list, then score, drive and access side by side. "Back to list" gives back the filters, the place in the list and the map as it was, unless the map was moved by hand. Opening a creek no longer puts its name in the search box
- 2026-12-28: on a phone the folded sheet has one row that swipes (trout, Proven, Stocked, Hidden, Public access); pulled up it has every row, and Results opens it full. The note that some of the map did not load waits until the sheet folds, so it never covers the buttons
- 2026-12-28: faster: a stream type filter kept the map busy for up to 26 seconds, because the map read a 70,000 letter string for every creek. It reads pieces of 64 now, about 2 seconds. A card no longer waits for the whole map to finish loading
- Test: node simpler-build/test.js

Lexington only (map data in docs/lexington_va, the STOCKED_BEST line of stream_map*.html, stocking-build/README.md). No layout change

- 2026-12-28: the wild scores now read the corrected stocking history too. They had been built just before that file was. 234 stretches change score and 54 species labels change, mostly around North River, Beaver Creek and East Hawksbill Creek; the formula is the same
- Test: node data-check/check.js

Lexington only (map data in docs/lexington_va, and the STOCKED_BEST line of stream_map*.html; stocking-build/, wild-score-build/, land-and-type-build/history.mjs). Okayed by Alexander, topic 12. Phone: changelog/2026-12-27-stocking-counts.jpg

- 2026-12-28: stocking counts no longer add up creeks that share a name (there are several South Rivers). Each state record is matched by county and by the state's mapped stocked section. The card names the county, says when the stocking was on another stretch, and says "unknown" where no record fits. 5,017 stretches changed
- 2026-12-28: what was built from those words changed too: 421 stretches lose a stocked score that belonged to another creek, 3,593 get another wild score (most by a point or two; the formula is the same), the stocking history covers 86 waters instead of 72, and the Best creeks list, labels, search and light map tiles are rebuilt
- 2026-12-28: a stocking on another stretch in West Virginia counts against wild trout only within 2 miles, as in Virginia
- Test: node stocking-build/test.js, node data-check/check.js. How to rebuild: stocking-build/README.md

Lexington only (docs/lexington_va/stream_map*.html, phone.js, explore.js, results.js, find_trout.js, docs/lib/streams/creek.js and species.js). Simpler map, step 7 of 7: clean up. After: changelog/2026-12-28-after-1108.jpg, -after-1440-3d.jpg, -after-375.jpg

- 2026-12-28: text is four sizes (13, 15, 17, 22 px) and two weights; corners are 8, 14 or a full pill; panels share one shadow. They are variables on body.shell (--t1 to --t4, --r1 to --r3, --shadow). With reduced motion set, nothing in the panels moves
- 2026-12-28: style rules for things that no longer exist are out (the old filter box, status box, chat and 2D buttons, the Big Trout panel)
- 2026-12-28: "Clear" shows once three filters are on; each filter has its own ×
- 2026-12-28: a link with a stream type could list creeks of other types (114 instead of 65), when the list was ready before the types were. Fixed
- Test: node simpler-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, phone.js, results.js, explore.js, find_trout.js). Simpler map, step 6 of 7: the phone. Picture: changelog/2026-12-28-phone.jpg

- 2026-12-28: the folded sheet shows the filters, how many creeks fit, the first of them and what the colors mean. The three heights and the tabs are as they were
- 2026-12-28: the filters on a phone are the computer's, in the same order: Fish, Stream, Type, Drive, Public, More filters. The separate row of stream types is gone; it and "Color creeks by stream type" are in Stream
- 2026-12-28: a card's lowest height shows the name, the one-sentence answer and Directions, Save and Log. Closing a card gives the list back at the same place
- 2026-12-28: every button in the sheet, the cards, the log and the menu is at least 44 px to tap, links in a card too. The sheets' drag handles are lower to look at. "Directions to parking" is gone from a card's text: its Directions button goes there

Lexington only (docs/lexington_va/stream_map*.html, results.js, phone.js, docs/lib/streams/creek.js, simpler-build/test.js). Simpler map, step 5 of 7: the creek card and Layers. Phone: changelog/2026-12-28-card.jpg

- 2026-12-28: a creek's card reads in this order: name, one sentence (is it proven, who may fish it, the drive), Directions with Save and Log beside it, the water today with the time of the reading, warnings, why it ranks, then everything else folded. Scores of zero, or none, are in the folded Trout part. Route, Share, Profile and Similar are under "Share, profile and more"
- 2026-12-28: Directions go to the parking checked by hand where there is one, else to the mapped trailhead. Private and unknown water gets no Directions, only "Check access first". Where the walk in crosses land not listed as public, or only an access point is open and no parking was checked, Directions wait inside the access, under its warning. The access warning is always in sight
- 2026-12-28: Layers is layers only: the base map as a row of choices, what is on now, then closed groups. "On now" is sorted when the panel opens, so a row never moves under a finger. More filters and Creek colors open alone, from the filter bar and the color key
- 2026-12-28: the land color key is folded to one line, so Access & land shows its list. On a computer, a click on a row in Layers closed the panel (the Back button's touch area covered it). Fixed
- Test: node simpler-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, explore.js, explore-build/test.js). Simpler map, step 4 of 7: what the map draws. Phone: changelog/2026-12-28-modes.jpg

- 2026-12-28: a third mode beside Fish and Swim & Explore: Access & land (act=land). It keeps Fish's list and filters and turns on who owns the land, parking, access points and trailheads. Each mode remembers its own layers, and a layer changed by hand beats the mode
- 2026-12-28: Fish is quiet until you zoom in. No gauges, waterfalls or drops zoomed out; gauges, parking and access points come at zoom 12, or at every zoom if you turn them on by hand. Drainage outlines and the Appalachian Trail start off in Fish and are still in Layers. River names stay, in one color. Roads are fainter zoomed out
- 2026-12-28: creeks that match the filters now show on the opening view too, with a light outline on every one and wider lines for higher scores. Creeks that don't match are thin and pale, and still open when tapped. The map uses the list's rule: where the chosen trout are unlikely, or not known, a creek doesn't match
- 2026-12-28: river section names (Upper Jackson, Jackson River Tailwater) come in at zoom 9, not 11
- 2026-12-28: gauges, parking, access points and trailheads are smaller. A hover label is a name and one fact, with nothing said twice
- Test: node explore-build/test.js

Lexington only (docs/lexington_va/stream_map*.html, find_trout.js, big_trout.js, phone.js, explore.js, one new file results.js). Simpler map, step 3 of 7: the new layout. Phone: changelog/2026-12-28-results.jpg

- 2026-12-28: one Results list takes the place of the ranked list, Find my trout and Big Trout (results.js). One row a creek, at its best stretch that passes the filters: name and score, drive time and access, and one reason. One Sort menu: Best match, Biggest browns, Closest. The scores are never mixed, and the list always says which one it shows. No score changed
- 2026-12-28: one filter bar over the map: Fish, Stream, Type, Drive, Public, More filters. A filter that is on shows its value and an ×. A first visit opens with brown trout and public access on; older links open as before. When nothing fits, a button takes off the filter that gives the most back
- 2026-12-28: "Public access" goes by what was checked by hand where that exists, then the land layer. Buffalo Creek and Mossy Creek are in it now. Private and unknown stay in the list when it is off, marked in red
- 2026-12-28: on a computer everything opens in one 360 px panel at the left, one view at a time, and Back returns to the same place in the list. The map's buttons are together at the bottom right. Layers, Saved, the log, 3D, full screen, chat and measure are in the menu. The satellite and topo button is in Layers under Base map; a phone keeps it on the map
- 2026-12-28: a creek's card carries what Find my trout and Big Trout knew: where to start, parking, rules, warnings, "More like this" and "Not for me"
- 2026-12-28: pointing at a row lights its creek and pin, and pointing at a creek lights its row. The highlight on creek lines had stopped working and is back. After the map moves, "Search this area" narrows the list; it never reshuffles by itself
- Tests: node simpler-build/test.js and node find-trout-build/test.js

Lexington only (new folders data-check, land-and-type-build and dwr-sections-build). No map page or data file changed. Not visual

- 2026-12-27: one check that the add-on files (creek_facts, creek_history, creek_labels, big_trout_data, find_data and the wild trout scores) still point to the right creeks: node data-check/check.js. It fails with a plain message if a file was made for another map build, if creeks are missing or if counts don't match, and it looks up five known creeks by name (test: node data-check/test.js, 22 broken copies)
- 2026-12-27: it also fails if map.pmtiles changed and the zoomed-out map's light tiles (map_lo.pmtiles) were not cut again
- 2026-12-27: the build scripts that were only on Andrew's PC are here now, so the files can be rebuilt. creek_facts, creek_history and creek_labels came out identical to the live ones. No private names are in them
- For the pipeline: run the check after every map build, rebuild the files it names, then run it with --stamp

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus one new file, docs/lexington_va/map_lo.pmtiles (9 MB, in offline.json; read in parts); map.pmtiles is unchanged

- 2026-12-27: the zoomed-out map loads faster: up to zoom 10 its tiles come from map_lo.pmtiles, which leaves out the creeks the map hides there. A phone's first screen needs about 0.3 MB of creek tiles, not 2.3 MB. The creeks drawn are the same, and a filter, search, focus or open card brings the full tiles back (page script fullTiles)
- For the pipeline: rebuild map_lo.pmtiles after every change to map.pmtiles or CREEK_ZOOM, or the zoomed-out map keeps the old scores: low-zoom-build/README.md

Lexington only (docs/lexington_va/stream_map*.html, explore.js, one new file map_state.js). Simpler map, step 2 of 7: no new look

- 2026-12-27: one shared state for what is open, chosen and filtered (map_state.js, mapUI). It sits on the filter that was there (streamFilter), which is still the only thing that turns the choices into a map filter. Older links open as before (test: node simpler-build/test.js)
- 2026-12-27: a filter shows as pressed at once, and the map and list follow in the next frame. A second click drops the first one's work. The click itself held the page for 219 ms and now holds it for 17 ms, on a laptop
- 2026-12-27: the "29,245 of 29,245 mi shown" count is gone. It never changed for brook, brown or rainbow, and it was the slowest part of each click

Lexington (docs/lexington_va/stream_map.html and stream_map_3d.html), plus docs/offline.js, which Central Vermont shares and which looks the same there. Simpler map, step 1 of 7: speed, no new look

- 2026-12-27: a creek tile that gets no answer for 1.5 s is asked for a second time on another connection, and the first answer wins. One already arriving is never cut off, and the old limit on tries stays. With one request stuck, the creeks came in 1.7 s in 2D and 2.5 s in 3D, not 9 s (streamsNet; test: node simpler-build/test.js)
- 2026-12-27: "Loading creeks…" shows while close-up creeks are missing, not only at the start
- 2026-12-27: the map no longer saves itself for offline where saving is off, as in this sandbox. On the real site, if the files and their list don't match, it stops at once and doesn't try again in that visit (offline.js works(), mixed)
- 2026-12-27: the opening view's creeks load first, then the creek list, then the filters' table. Live gauge readings are asked for four at a time. A saved map's gauges are refreshed after the map is drawn, not during it
- For the pipeline: at zooms 5 to 7, please leave stream orders 1 and 2 out of map.pmtiles (about 24,000 of the 44,500 streams-lo pieces in the largest tile), and any field the overview doesn't use. The aim is under 500 KB a tile; one is 1.9 MB now

Lexington only (docs/lexington_va/big_trout.js). Phone: changelog/2026-12-27-big-trout-switch.jpg

- 2026-12-27: "Big Trout: the top 25" is an on/off switch, and it says which. While it's on the same switch heads the list. Turning it off (or the X) clears the list, its pins and lines, and puts the map back where it was

Lexington only (docs/lexington_va/stream_map*.html, two new files explore.js and fall_facts.js.gz (1.5 KB), docs/lib/streams/creek.js, explore-build). Central Vermont was left out: it has no stream types. Alexander okayed the new file, Andrew says. Phone: changelog/2026-12-27-fish-explore.jpg

- 2026-12-27: a Fish / Swim & Explore switch under the search bar. Fish is the map as it was. Swim & Explore hides everything about trout, draws the creeks in one blue, turns on waterfalls, pools, trails, trailheads and public land, and leads with the waterfall and swimming list
- 2026-12-27: each side keeps its own layers and filters. The map's place, base map and open creek stay put. The address says act=fish or act=explore; an older link opens in Fish, and a link beats what the browser remembers
- 2026-12-27: in Swim & Explore a creek's card starts with its falls and pools, access, the way there, the flow at a gauge and a high-water warning. The trout details are one folded row
- 2026-12-27: the waterfall list has two filters, public access and drive time from Lexington. They change the list, not the icons on the map
- 2026-12-27: stream type in sight: a colored badge under the creek's name (a tap shows the evidence), a one-tap row All / Spring creek / Limestone / Freestone / Tailwater, "Color by type" with its key on the map, and a type tag on each creek in the list. No fish score changed
- 2026-12-27: with a type chosen, the list and pins use each creek's best stretch of that type in view, so they match the lines
- 2026-12-27: fixed: "≈34 ft" on the map asked for letters the map's fonts don't have. It now says "about 34 ft"
- For the pipeline: fall_facts.js holds each fall's drive minutes and whether it is on open public land, gathered from detail.pmtiles and land.pmtiles by explore-build/build.js, in fs_list's order. Run it again after a new base build

Lexington only (docs/lexington_va/land.pmtiles). Alexander okayed it, Andrew says. Not visual

- 2026-12-27: private owners' names are out of land.pmtiles (320,454 parcel entries across the tiles, and 47 land labels that named a person, family, business or private group). Names that clearly read as a public body stay. Every shape and every other field is as it was, checked tile by tile. The map never drew these parcel names; a tap still looks up one parcel's owner from the official source. The file goes from 20.7 to 15.4 MB
- For the pipeline: a rebuild of the land tiles puts the names back unless it leaves out "nm" and "n" on private parcels, and their labels. Older versions in this repository's history still hold them

Lexington only (docs/lexington_va/creek_facts.js.gz and docs/lib/streams/creek.js, which only the Lexington maps use). Alexander okayed it, Andrew says. Phone: changelog/2026-12-27-stream-type-evidence.jpg

- 2026-12-27: stream types worked out again, stretch by stretch, from measured water temperature, measured spring flow, dissolved lime, dams, the rock and what the state agencies say. 6,180 of 71,336 stretches change type. Spring creeks go from 49 to 107 stretches, tailwaters from 262 to 75, unclassified from 9,101 to 5,995. The rivers below the Bath County, Claytor, Bluestone, Smith Mountain and Leesville dams are no longer called tailwaters: gauges don't show the dams steadying their temperature
- 2026-12-27: a type can carry a second trait: "Freestone, spring-fed", "Spring creek, limestone-influenced", "below a dam". The card gives the measurements behind the type, with a link to the site they come from
- For the pipeline: creek_facts.js gains "also" (one digit per reach: 1 spring-fed + 2 limestone-influenced + 4 below a dam), "sites" (temperature sites) and, in "ev", t (site), q (spring flow, share of August flow) and a (mg/L of lime); "tag" is empty now. Every threshold is in "rule". No fish score reads any of it

Lexington only (docs/lexington_va/stream_map*.html, find_trout.js, big_trout.js, one new file phone.js, and docs/lib/streams/creek.js and property.js, which only the Lexington maps use). Central Vermont was left out on purpose. Phone: changelog/2026-12-27-phone-layout.jpg

- 2026-12-27: on a phone every card and list is a sheet with three heights, peek, half and full, dragged by its handle only. A phone held sideways gets a column at the left with the map beside it. The rules are in phone.js
- 2026-12-27: Back closes what is open (a card, filters, the menu, a list) before it leaves the page. A card closes once the map has moved well away from its creek
- 2026-12-27: the card's order, desktop too: name, scores, access, Directions or "Check access first", actions, now, stream type, then the rest, folded
- 2026-12-27: Find has its filters in one row that swipes, the creeks first and the color key under them. More filters and Layers take the whole screen, with "Show results" and "Clear all"
- 2026-12-27: a tap that could mean a creek, a pin or the land asks which. Two fingers turn the flat map, and an N button turns it back
- 2026-12-27: the location button says why when location is off, slow or rough, and tracking stops while the page is out of sight
- 2026-12-27: a creek's link opens the same view, layers, filters and card (a new "at=" part in the address; old links still work)
- 2026-12-27: "Loading the map" shows at once, a creek list that fails has a Try again button, and a newer version of the page is offered on return

Lexington only (docs/lexington_va map pages, tiles and data files, wild-score-build), plus one new file, docs/lib/streams/species.js (6 KB). Phone: changelog/2026-12-27-species-scores.jpg

- 2026-12-27: the single wild score is now three: wild brook, wild brown and wild rainbow, each with its own score, label, evidence with source and year, limiting factor and confidence. One species' record never counts for another. Limits and sources are in wild-score-build/config.json
- 2026-12-27: a new label, "Mixed or origin unknown", where the state stocks the same species or nothing proves the fish hatched there. Where a record says only "trout" the card says the species is unknown. Where there is too little to go on it says "Not enough data" with no number
- 2026-12-27: the card has a row for each species, best supported first; tap one for why. Big brown and what is stocked, by species, are listed under them, apart from the wild scores
- 2026-12-27: Brook, Brown and Rainbow switch the colors, pins, list and legend to that species' score. New quick filters: Confirmed only, Likely or better, Public access, drive time. The map opens on the highest wild score; Wild, Stocked and Best are still in the key
- 2026-12-27: fixed the same day: the card's "Drains" line had shown the drive minutes in place of the share of the watershed on limestone
- 2026-12-27: stockings the map had tied to a stretch far from Virginia DWR's own mapped line no longer count as stocked in the wild scores (the Rt. 623 stocking of the Jackson River had landed on its tailwater)

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus one shared file, docs/lib/streams/map_tiles.js; Central Vermont saves what it did. Alexander okayed it, Andrew says

- 2026-12-27: a view saved for offline keeps places_roads.pmtiles too, so towns, streets, road names and route shields show with no signal over satellite pictures saved with the view. Over the saved topo, which the map changes to otherwise, they stay off as they do online: the topo prints its own. About 0.3 MB for 10 by 10 miles (StreamsTiles.archive() takes a file's zooms, files())
- For the pipeline: the whole-area download reads offline.json, which doesn't list places_roads.pmtiles here; the real site's should

Lexington only (docs/lib/streams/owners.js, property.js); no new file

- 2026-12-27: owner lookup in seven more Virginia counties: Accomack, Culpeper, Fluvanna, Madison, Mathews, Rappahannock and Shenandoah, so 95 of 137 counties, cities and towns now have it. Culpeper, Madison, Rappahannock and Shenandoah come from a regional commission's public copy that is one to four years old or gives no date, and the card says so. The other 42 keep the link to the county's own record
- 2026-12-27: property lines in Rappahannock County, which Virginia's statewide layer leaves out, from the same regional copy. Madison County's parcel numbers are shown the way the county writes them

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus two new files, docs/lib/streams/labels.js and docs/lexington_va/creek_labels.js.gz (10 KB, in offline.json); no score changes. Phone: changelog/2026-12-27-score-labels.jpg

- 2026-12-27: every score says what it is for: "Wild brook trout · 87", "Stocked rainbow and tiger trout · 94", "Wild trout, species not confirmed · 62". On the card, hover, search, ranked list, "Why" line and shared link, in 2D and 3D. A wild label names a species only where a survey on that stretch or Virginia DWR's own listing does. A stocking never counts as proof of wild fish, and a side creek's listing no longer counts for the river it runs into
- 2026-12-27: "Which trout, and how we know" on the card gives each species its evidence: confirmed here with the year, designated, nearby only with the distance, likely, or stocking only
- 2026-12-27: filters: "Confirmed only" for a species goes by the label, and "Are wild trout there?" shows only confirmed, or confirmed and likely, creeks

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html, docs/lib/streams/property.js); no new file

- 2026-12-27: public land's card says what you need to fish there, from the agency's own page: national forest, Shenandoah, Blue Ridge Parkway, state wildlife areas, state forests and natural area preserves (property.js rules()). The county's own owner line there is now called "Owner in county record", so it doesn't read as a second owner

Lexington only (docs/lexington_va data files and offline.json; wild-score-build/build.js)

- 2026-12-27: a correction to the new wild trout score. 687 stretches said "Not enough data" because of a wording mistake in the code and now say "Possible"; 615 scores change, by 28 points at most. The cards no longer call a flow a guess where it is not

Lexington only (docs/lib/streams/creek.js), plus one new file, docs/lexington_va/creek_history.js.gz (23 KB, in offline.json). Phone: changelog/2026-12-26-fish-history.jpg

- 2026-12-26: a History section on every creek card: how many years brook trout were surveyed there or within a mile on the same creek, the catch by year, whether young fish turned up, any clear trend, and the very dry and flood years at a nearby river gauge. 425 survey sites, 1982 to 2020, from the USGS brook trout file; 77 have ten years or more. It says "No long-term data" where there is none, and isn't part of any score (creek.js story())
- 2026-12-26: the same section shows how often Virginia DWR stocked the water each year from 2017 to 2026 and in which months, matched by name and county. Off DWR's mapped stocked section, the card says so. West Virginia's past years aren't in it

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus two new files, docs/lexington_va/find_trout.js and find_data.js.gz (390 KB, loaded on the first search); no existing data or tile file changed. Screens: changelog/2026-12-27-find-my-trout.jpg

- 2026-12-27: Find my trout: a button at the top of the Find sheet asks what fish, how far, and proven or hidden, then shows up to three stretches of each, in Virginia, on land recorded as public or open by permit, with a way in that doesn't cross other land. Each has a page: why it ranks, what's unknown, confidence, flow and water temperature with the reading's time, warnings (high or rising water, 68 °F, nesting trout), where to start, parking, and rules with their date. Big browns and rainbows go by the Big Trout score, any trout by the map's own scores. Unlikely water is never shown, and one sighting is not proof
- 2026-12-27: Log, a fourth tab: a private fishing log kept in the browser only, with export and import (find_trout.js)
- 2026-12-27: the page's address isn't rewritten while either is open, so a copied link doesn't hold a private spot (page script saveState); the Big Trout panel is as wide as the side panel on a computer
- For the pipeline: how the data is built is in find-trout-build/README.md, and it goes by this build's stretch ids; the two new files go in the area's offline list

Lexington only (docs/lib/streams/property.js). Phone: changelog/2026-12-26-where-am-i.jpg

- 2026-12-26: the location button now also says which parcel you're on and how far the nearest property line is, or "Too close to tell" when the GPS isn't good enough to say. Your spot stays on the device: the parcel service is asked for the whole square around it, about 1.5 miles wide (whereAmI())
- 2026-12-26: "This view", saved for offline use, keeps the property lines and parcel numbers too, about 50 KB for a country square 1.5 miles wide. Owners' names and addresses are never saved, so looking up an owner still needs a connection (saveLines(), around map_tiles.js saveView)

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html); no data or tile file changed

- 2026-12-27: the small communities' names wait until zoom 12.5 in the address, so the creeks' names have room at 11 again; cities, towns and the places the Census lists still show from 10.7, with Natural Bridge and Raphine (page script: townsAt())
- 2026-12-27: state route shields start at 11.7 in the address, for the same reason; interstates and US routes are as they were (way-shields)

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html, docs/lib/streams/property.js), plus two new files, docs/lib/streams/creek.js and docs/lexington_va/creek_facts.js.gz (89 KB, in offline.json). Phone: changelog/2026-12-26-stream-type.jpg

- 2026-12-26: a stream type on every creek card: spring creek, freestone, tailwater, limestone-influenced or unclassified, with its confidence, the evidence and how that type fishes. Also a "Stream type" color choice in colors that color-blind eyes can tell apart, and a filter. It isn't part of any fish score (creek.js; map_filter's "ty")
- 2026-12-26: how types are set: what Virginia DWR publishes first (Mossy Creek, Jackson, Smith and North River tailwaters, Buffalo Creek), then big dams (National Inventory of Dams), then mapped springs, limestone share and slope. The limits are in creek_facts.js "rule". Federal base flow numbers were tried and left out: they don't separate Mossy Creek from freestone creeks
- 2026-12-26: land access on every creek card: how much of the banks is open public land, "Permission needed" above the directions where none is or the walk in crosses other land, and a list of the parcels on each bank in order with their lengths, the property lines the creek passes marked on the map (creek.js access(); property.js along())

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus two new files, docs/lib/streams/property.js and owners.js; no data or tile file changed. Screen: changelog/2026-12-26-property-lines.jpg

- 2026-12-26: a "Property lines" layer: the states' own parcel lines, unsmoothed, fetched for the area on screen from zoom 13 (VGIN for Virginia, WVDOT for West Virginia). Drawn over the land shading and under creeks and roads (property.js propertyMaplibre(); LAYER_ORDER, GROUPS, NAMES)
- 2026-12-26: a tap on land from zoom 13 outlines the parcel and shows its ID, acres, county and owner, with the source and its date. The owner is looked up for that one spot, by county service (28 places) or the state's copy of the land book (60, mostly 2022); the other 47 places get the county link. No addresses, no search by name (owners.js; property.js slot(); popup(), landRecord())
- 2026-12-26: a permission letter to copy or print, and a permission log kept only in the browser, with export and import (property.js letter(), ask(), merge())
- 2026-12-26: the built-in 2022 parcel outlines and private owners' names are no longer drawn, and the land key no longer promises names. The names are still inside land.pmtiles
- For the pipeline: leaving private owners' names out of land.pmtiles would take them off the site and make the file smaller

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus one new tile file, docs/lexington_va/places_roads.pmtiles (17.6 MB). Alexander okayed the file, Andrew says

- 2026-12-27: the streets and small roads the map lacked, road names from them, interstate, US and Virginia route shields, and more places, sized by their people. From OpenStreetMap (ODbL, credited on the map) through Overture Maps 2026-12-16; a road without a name there has none here (page script: PLACES)

Lexington 2D only (docs/lexington_va/stream_map.html). New data: dwr_streams.js.gz, listed in offline.json. Phone: changelog/2026-12-26-dwr-border.png

- 2026-12-27: a yellow border in place of the white one along the 114 sections of Virginia DWR's stocked / special regulation list on this map, cut where a section starts or ends, with a line in the key; it follows the filters and the fades by zoom (page script: dwr, dwr-part, DWR_W, lakeFilter, restyle, renderKey). Source: DWR TroutApp/MapServer/1, read 2026-12-26. The reach ids are this build's: a new build needs the file made again

Lexington only (docs/lexington_va/). **Data files changed**, at Andrew's request: map.pmtiles, detail.pmtiles, index.js.gz, names.js.gz, export_data.json.gz, profiles_*.js.gz, offline.json, with stream_map.html, stream_map_3d.html and profiles.html. Central Vermont keeps the old score. Screens: changelog/2026-12-27-wild-score-card.jpg, changelog/2026-12-27-wild-score-stocked.jpg

- 2026-12-27: a new wild trout score. Summer water temperature and drought low flow limit the whole score, a connection to wild trout or cold water moves it, and only surveys, state listings and mapped wild brook trout water confirm a creek. Each score has a label (Confirmed wild trout, Likely, Possible, Unlikely, Not enough data), and the card says why, the limiting factor and what the creek connects to (map_score.js table(); shell card(), ranked())
- 2026-12-27: Stocked, a list of its own between Proven and Hidden: creeks with a stocked score of 75 or more, opened at their best stocked stretch. Proven is now wild trout only, and Best trout 75+ goes by the wild score when the map shows the better of the two (shell ranked(); streamFilter fishKey(); names.js e[9])
- 2026-12-27: the page's STOCKED_BEST table gave a stocked score to 13 creeks with none on any stretch (Willis River, Contrary Creek and others); they are off it
- For the pipeline: these files are rewritten from the built ones, so a new build brings the old score back. The settings are in wild-score-build/config.json, and how it works and is rebuilt in wild-score-build/README.md

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus two new files, docs/lexington_va/big_trout.js and big_trout_data.js.gz (135 KB); no existing data or tile file changed. Screens: changelog/2026-12-27-big-trout.png

- 2026-12-27: Big Trout, the top 25: a button over the ranked list opens 25 stretches that could hold a big brown or rainbow, by a score of its own (cold water, connection, holding water, food, steady flow, oxygen, few reports). Each has a confidence label, why, why not, the current flow and the math. A County filter gives the best stretches of each Virginia county that has any scoring 45 or more. Mostly estimates, not proof of fish. Private and unknown land is listed, marked, with no parking or directions; SHOW_PRIVATE at the top of big_trout.js leaves it out. The fish and stocked scores are unchanged
- For the pipeline: how the list is built is in big-trout-build/README.md; the two new files go in the area's offline list

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus one new file, docs/lexington_va/section_names.js; no data or tile file changed. Screens: changelog/2026-12-27-river-sections.png

- 2026-12-27: named river sections, from Virginia DWR's lists and river pages: zoomed in on the map (from zoom 11), in the search under every name they go by, in the ranked list and on the creek's card, with start, end, county, rule, source and date. Names, sources and dates are one file to edit by hand, section_names.js; it is ignored when the build has another count of stretches (page script riverSection, nameCreeks(), section-names; map_search load(), search(); shell card(), ranked())
- For the pipeline: section_names.js goes in the area's offline list

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html); no data or tile file changed. Screen, on the real USGS topo: changelog/2026-12-27-topo-land.jpg

- 2026-12-27: on the topo maps the land ownership shading and outlines are lighter, so the towns, roads and names printed on the topo can be read under them; the other base maps keep theirs (page script: TOPO_LAND, landOver())
- 2026-12-27: a parcel the county lists many times (one record per unit) no longer turns solid red: the tap area over each parcel is now fully clear, and a tap still opens its card (parcels-f)

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html). Phone: changelog/2026-12-27-first-tip.png

- 2026-12-27: the first-visit tip and the short notes are white on green again; the new look had made their text dark on dark (shell css, #shell-hint, #shell-toast)

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html); no data or tile file changed. Phone, on a stand-in satellite picture: changelog/2026-12-27-towns-roads.png

- 2026-12-27: towns are written on the map as text (the search's own Census places, names.js), over the land shading. They were part of Esri's label picture, drawn at 55% as the lowest layer above the base map; that picture is gone, and with it Esri's highway numbers (page script: "towns, roads and their names")
- 2026-12-27: the map's own roads show from the start as thin light lines, dashed for gravel or dirt, with their names and Forest Service numbers; the layers by condition are as they were. Order from the bottom: land, parcel lines, roads, creeks, road names, creek names, towns, pins
- 2026-12-27: the private-land hatching and its outlines are fainter, more so closer in (land-p, land-o)
- 2026-12-27: an open creek card also names the roads that cross the creek and the one its parking is on, where the map has their names (nameCrossings())
- 2026-12-27: two switches at the top of Layers, "Towns" and "Roads & road names", kept in the address and storage; off=labels in an older link turns both off. On the two topo maps, which print their own, both stay off (shell GROUPS, NAMES; buildLayerPanel printed())

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html), plus one new font folder, docs/lib/overpass-19 (39 KB, SIL Open Font License); no data or tile file changed. Screens: changelog/2026-12-26-new-look.png

- 2026-12-26: new look: Overpass, served from the site itself; dark spruce, river blue, trout red and gold on pale land; text 16 px or larger, small notes 14, buttons 44 px. The new styles are one block at the end of the shell's css ("the new look"); the old accent #1864ab is #0b5068 throughout, and pale gray small text is darker
- 2026-12-26: a ranked list of the named creeks in view, by the score the colors show, with numbered pins: All, Proven (red pin: a survey, stocking or sighting names trout there) and Hidden (gold, "not scored yet"). The trout records per creek are a small table in the page, TROUT_RECORD, used only while names.js has the same number of entries, like STOCKED_BEST (shell ranked(); map_search names(), show())
- 2026-12-26: quick filters over the list: Best trout 75+, Brook, Brown, Rainbow, More filters; typing "brook trout" in the search offers that filter (shell filters(); map_search species())
- 2026-12-26: phone: a full-screen map, a sheet that follows the finger, and tabs Map, Find and Saved. Saved creeks stay in the browser's storage (streams.saved.v1); a creek's card has a Save button (shell tabs(), saved(), card())
- 2026-12-26: computer: the panel stays on the left and a creek opens as one card on the map (shell css .sh-pop; popup(); map_search camera())
- 2026-12-26: one Layers button with Fish, Water, Access, Land and Base map; the filters and the creek colors are in it, and each group keeps its seldom used layers under "More". The four shortcuts are gone from the sheet: each is a layer there (shell GROUPS, regroup(), openPanel())
- 2026-12-26: moved: the offline line to the menu, 2D/3D on a phone to the menu, My Waters to the menu and Saved

Lexington 2D only (docs/lexington_va/stream_map.html), as Andrew asked: the 3D map keeps its widths. Phone before and after: changelog/2026-12-26-thinner.png

- 2026-12-26: streams and their white outline 22% thinner at every zoom, all in proportion, so a better score is still wider. A tap or click reaches 3 px further, so nothing got harder to hit (page script: ZW, pick())

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html); no data or tile file changed. Screens: changelog/2026-12-26-creeks-by-zoom.png

- 2026-12-26: creeks fade in by watershed size as you zoom in, and out again: 50+ sq mi under zoom 9, 15+ from 9, 5+ from 10.5, 1+ from 11.5, all from 13. The cutoffs are one list, CREEK_ZOOM. A faded creek can not be tapped. Creeks from a filter, a search, an open card, "Similar streams" or a chosen drainage stay. A small label says Big rivers, Main creeks or Every creek (page script: CREEK_ZOOM to zoomLabel, keepSeen(), restyle(); #zoom-label)
- 2026-12-26: creek names now draw along the creeks from zoom 9; they never appeared before, as each short piece of creek was too short for its name (page script nameCreeks(), creek-names)
- For the pipeline: leaving creeks under 15 sq mi out of the tiles below zoom 9 would make the map load faster; the pages already hide them

Lexington only (docs/lexington_va/stream_map.html and stream_map_3d.html); lib/ is untouched. Screens: changelog/2026-12-26-loading.png

- 2026-12-26: closing a card by its ×, Escape or a drag down also takes away its route, the searched creek, its marker and the fading; the route stays only after the card's own Route button (shell shutCard(); map_search clear(); map_routes closed())
- 2026-12-26: easier taps: a finger reaches 22 px and a mouse 12, the nearest line wins, and a tap on nothing says so (page script pick())
- 2026-12-26: the map recovers when its files don't load: a request with no answer for 8 s, or a server error, is asked again up to 3 times; a failed file is no longer remembered as failed; a line says loading, slow or failed, with "Reload streams"; a creek's details and the map's first data have "Try again" (streamsNet before map_tiles.js; mapBoot; #net-note)

All six below: docs/lexington_va/stream_map.html and stream_map_3d.html only (central_vt is unchanged). Phone before and after: changelog/2026-12-26-phone.png

- 2026-12-26: a Chat button and a menu line that open the Virginia creek chat in a new tab: a plain link to a private test page on claude.ai, for invited people (page script by the map controls, shell menu())
- 2026-12-26: one button for satellite and topo (USGS), by the zoom buttons or with the phone's round ones. It says what the next tap gives; if the new map doesn't load, the old one stays. On satellite the small creeks get the light outline too, from zoom 12 (page script: baseBtn, buildLayerPanel, lakeFilter; shell fabs())
- 2026-12-26: layer names of a few words, their full text behind an info button, and the seldom used under "More layers" with a count of those on. Every layer keeps its id (shell GROUPS, MORE, NAMES, shortName(), regroup(); buildLayerPanel members())
- 2026-12-26: the four shortcuts in a 2 × 2 grid, all in sight on a phone, the sheet no taller: the offline note moved beside "Filter creeks" (shell CHIPS, chips(), homeSheet(), css)
- 2026-12-26: a creek's wild and stocked scores side by side on its card ("Not stocked" or "No data" where there is none), and both in the search results. The search's stocked scores are a small table in the page, STOCKED_BEST, used only while names.js has the same number of entries: a new build should put them in names.js (shell card(); map_search render())
- 2026-12-26: opens colored by fish score, the better of wild and stocked, with its key on the phone's folded sheet. A link's or a visitor's own choice comes first; a drainage choice is now written in the link as mode=drainage (page script: address parse, restoreState(), shown(), renderKey(); shell shortKey())
