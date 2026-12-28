// Do the Lexington map's add-on files still fit the map? Run after any rebuild of the map or of an add-on file:
//   node data-check/check.js [map folder]            says OK, or what is wrong in plain words (and exits with 1)
//   node data-check/check.js [map folder] --stamp    after an add-on was rebuilt: notes in stamp.json which map build it was made for
// The add-ons know a stretch only by its number. A new build may number the stretches anew, and then every add-on would describe the wrong creek.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const args = process.argv.slice(2), STAMP = args.includes("--stamp"), MAP = path.resolve(args.find(a => a[0] !== "-") || path.join(__dirname, "../docs/lexington_va"));
const SF = process.env.STAMP_FILE || path.join(__dirname, "stamp.json"), bad = [], fail = (f, t) => bad.push(`${f}: ${t}`), sha = b => crypto.createHash("sha256").update(b).digest("hex").slice(0, 16);
const HOW = {"creek_facts.js.gz": "land-and-type-build/README.md", "creek_history.js.gz": "land-and-type-build/README.md", "creek_labels.js.gz": "land-and-type-build/README.md", "big_trout_data.js.gz": "big-trout-build/README.md", "find_data.js.gz": "find-trout-build/README.md", "wild trout scores": "wild-score-build/README.md"};
// test.js puts its broken copies in OVER, so that the big map files need no copying
const OVER = process.env.CHECK_BROKEN, file = f => OVER && fs.existsSync(path.join(OVER, f)) ? path.join(OVER, f) : path.join(MAP, f), raw = f => zlib.gunzipSync(fs.readFileSync(file(f))), js = (f, k) => { const w = {}; new Function("window", raw(f).toString())(w); if (!w[k]) throw new Error(`it holds no ${k}`); return w[k]; };
// the tile reader of Find my trout, so that there is one
const src = fs.readFileSync(path.join(__dirname, "../find-trout-build/build.js"), "utf8"), i0 = src.indexOf("// ---- vector tiles"), i1 = src.indexOf("// ---- places");
const {tiles, open, feats, wx, wy} = new Function("fs", "path", "ROOT", "MAP", src.slice(i0, i1) + ";return {tiles, open, feats, wx, wy}")(fs, path, path.join(__dirname, ".."), MAP);
const steps = l => { const o = []; l.reduce((v, d) => (o.push(v + d), v + d), 0); return o; }, near = (a, b, t) => a == null || b == null ? a == b : Math.abs(a - b) <= t, list = a => a.slice(0, 5).join(", ") + (a.length > 5 ? ` and ${a.length - 5} more` : "");

(async () => {
  const I = js("index.js.gz", "STREAMS_INDEX"), N = I.mi.length, D = [];
  for await (const t of tiles("detail.pmtiles", 12)) Object.entries(JSON.parse(t.b).s || {}).forEach(([i, r]) => { D[i] = r; });
  const ALL = D.length, build = sha(JSON.stringify([I.mi, I.a, I.gr, I.le, I.o, ALL])), none = [];
  for (let i = 0; i < N; i++) if (!D[i]) none.push(i);
  if (none.length) fail("detail.pmtiles", `${none.length} stretches of the map have no record (${list(none)})`);
  const read = (f, k, fn) => { let o; try { o = js(f, k); } catch (e) { fail(f, `can't be read: ${e.message}`); return null; } try { fn(o); } catch (e) { fail(f, `is not built as expected: ${e.message}`); } return o; };
  const ids = (f, what, l, top) => { const m = l.filter(i => !(i >= 0 && i < top && D[i])); if (m.length) fail(f, `${m.length} ${what} point to stretches the map doesn't have (${list(m)})`); };
  const fits = (f, rows, tests) => { const off = rows.filter(r => D[r.id] && !tests.every(t => t(r))); if (off.length) fail(f, `${off.length} of ${rows.length} rows don't match their stretch on this map, first ${list(off.map(r => `${r.n || "unnamed"} (${r.id})`))}. It was made for another build, or the scores changed after it`); };

  const F = read("creek_facts.js.gz", "CREEK_FACTS", o => {
    for (const [k, n] of [["type", 1], ["conf", 1], ["also", 1], ["lime", 1], ["acc", 3]]) if (o[k].length !== ALL * n) fail("creek_facts.js.gz", `"${k}" covers ${o[k].length / n} stretches, the map has ${ALL}`);
    ids("creek_facts.js.gz", "notes", [...Object.keys(o.ev), ...Object.keys(o.near)].map(Number), ALL);
    const t = Object.values(o.ev).flatMap(e => [e.t, (e.q || [])[1]]).filter(v => v != null && !o.sites[v]); if (t.length) fail("creek_facts.js.gz", `${t.length} readings name a site that is not in its list`);
  });
  const H = read("creek_history.js.gz", "CREEK_HISTORY", o => {
    const st = o.stock.flatMap(x => steps(x[4])), all = [...st, ...o.stock.flatMap(x => steps(x[5]))], sv = Object.keys(o.reach).map(Number);
    ids("creek_history.js.gz", "surveys and stockings", [...sv, ...all], ALL);
    const lost = sv.filter(i => !o.site[o.reach[i][1]]); if (lost.length) fail("creek_history.js.gz", `${lost.length} stretches name a survey site that is not in its list`);
    const no = st.filter(i => D[i] && !/VA DWR stocked it|trout stocking plan/.test(D[i].tr || "")); if (no.length > st.length * .02) fail("creek_history.js.gz", `${no.length} of ${st.length} stretches it calls stocked have no stocking in the map's own record`);
    if (o.stock.some(x => x[2].length !== 11 || x[2].reduce((a, b) => a + b, 0) !== x[3].reduce((a, b) => a + b, 0))) fail("creek_history.js.gz", "the stockings by year and by month don't add up to the same count");
  });
  const L = read("creek_labels.js.gz", "CREEK_LABELS", o => {
    for (const k of ["w", "s"]) { if (o[k].length !== ALL) fail("creek_labels.js.gz", `the ${k === "w" ? "wild" : "stocked"} labels cover ${o[k].length} stretches, the map has ${ALL}`); if ([...o[k]].some(c => !(o.sets[c.charCodeAt(0) - 48] != null))) fail("creek_labels.js.gz", "a label's code is not in its list"); }
    const {find} = require("../docs/lib/streams/labels.js"), w = [], no = [];
    for (let i = 0; i < N; i++) { const s = o.sets[o.w.charCodeAt(i) - 48]; if (!s || !D[i]) continue; w.push(i); const e = find(D[i].tr, "", [], ""); if (![...s].every(k => e.conf[k] || e.des[k] || k === "B" && o.hist[i])) no.push(i); }
    if (no.length) fail("creek_labels.js.gz", `${no.length} of ${w.length} wild labels name a fish the map's own record doesn't (${list(no)}). It was made for another build`);
  });
  const B = read("big_trout_data.js.gz", "BIG", o => {
    if (o.rows.length < 400) fail("big_trout_data.js.gz", `only ${o.rows.length} stretches, it should have at least 400`);
    ids("big_trout_data.js.gz", "rows", o.rows.map(r => r.id), N); fits("big_trout_data.js.gz", o.rows, [r => near(r.a * 2.59, I.a[r.id], .2), r => near(r.gr, I.gr[r.id], .06), r => near(r.el, D[r.id].el, 1)]);
  });
  const Q = read("find_data.js.gz", "FIND", o => {
    const mi = Math.round(I.mi.reduce((a, b) => a + b, 0)); if (o.mi !== mi) fail("find_data.js.gz", `it was made for a map of ${o.mi} creek miles, this one has ${mi}`); if (o.rows.length < 2500) fail("find_data.js.gz", `only ${o.rows.length} stretches, it should have at least 2,500`);
    ids("find_data.js.gz", "rows", o.rows.map(r => r.id), N); fits("find_data.js.gz", o.rows, [r => near(r.dr, I.dm[r.id], 0), r => near(r.fs, I.fs[r.id], 0), r => near(r.ss, I.ss[r.id], 0)]);
  });
  // the wild scores are in the map's own files: the index (lists, colors), the records (cards) and the names (search) must say the same
  const W = "wild trout scores", COL = ["fs", "wl", "w3", "sB", "sN", "sR"], off = [];
  if (COL.some(k => !I[k] || I[k].length !== N)) fail(W, `the index doesn't have a score for each of the ${N} stretches`);
  else {
    for (let i = 0; i < N; i++) if (D[i] && COL.some(k => (D[i][k] ?? null) !== (I[k][i] ?? null))) off.push(i);
    if (off.length) fail(W, `${off.length} stretches have one score in the list and another on the card (${list(off)})`);
    const nm = JSON.parse(/\{[\s\S]*\}/.exec(raw("names.js.gz"))[0]).e.filter(e => e[0] === "s"), wrong = nm.filter(e => (e[10] || []).some((v, k) => v && I[["sB", "sN", "sR"][k]][v[4]] !== v[0]) || e[9] && I.ss[e[9][3]] !== e[9][0]);
    if (!nm.some(e => e[10])) fail(W, "the creek search has no scores"); if (wrong.length) fail(W, `${wrong.length} creeks show another score in the search than on the map (${list(wrong.map(e => e[1]))})`);
  }

  // the zoomed-out map's light tiles note which map.pmtiles they were cut from (low-zoom-build/build.js check compares every tile, in a minute)
  try { const from = (await open("map_lo.pmtiles").getMetadata()).from; if (from !== sha(fs.readFileSync(file("map.pmtiles")))) fail("map_lo.pmtiles", "was cut from another map.pmtiles, so the zoomed-out map shows old scores. Run node low-zoom-build/build.js"); }
  catch (e) { fail("map_lo.pmtiles", `can't be read: ${e.message}`); }

  // ---- creeks we know: found on the map by name and place, then looked up by number in each file
  const P = open("map.pmtiles"), at = async (n, lon, lat) => { const x = wx(lon), y = wy(lat), X = Math.floor(x), Y = Math.floor(y), t = await P.getZxy(13, X, Y); let b = null, m = 1e9;
    if (t) for (const f of feats(Buffer.from(t.data), ["streams"])) if (f.p.n === n) for (const l of f.g) for (const p of l) { const d = Math.hypot(p[0] / f.ext - (x - X), p[1] / f.ext - (y - Y)); if (d < m) { m = d; b = f.id; } }
    return m < .1 ? b : null; };
  const ch = (k, i) => L.sets[L[k].charCodeAt(i) - 48], st = {}; if (H) H.stock.forEach(x => [4, 5].forEach(k => steps(x[k]).forEach(i => { st[i] = x[0]; }))); const pub = i => ((F.ev[i] || {}).p != null ? F.pub[F.ev[i].p][0] : "");
  const KNOWN = [
    ["Mossy Creek", -79.0965, 38.3318, i => [["creek_facts.js.gz", F && F.type[i] === "S" && /limestone spring creek/.test(pub(i)), "a limestone spring creek"], ["big_trout_data.js.gz", B && B.rows.some(r => r.id === i && r.n === "Mossy Creek"), "on the Big Trout list"], ["find_data.js.gz", Q && Q.rows.some(r => r.n === "Mossy Creek" && r.c === "L"), "permit water"]]],
    ["Buffalo Creek", -79.5522, 37.7587, i => [["creek_facts.js.gz", F && F.type[i] !== "T", "not a tailwater"], ["find_data.js.gz", Q && Q.rows.some(r => r.n === "Buffalo Creek" && r.c === "L"), "permit water"], ["creek_labels.js.gz", L && ch("s", i) === "?", "listed under special rules, with no recent stocking"]]],
    ["Saint Marys River", -79.097, 37.931, i => [["creek_labels.js.gz", L && /B/.test(ch("w", i)), "wild brook trout water"], ["creek_history.js.gz", H && !st[i], "not stocked"], [W, /^c/.test(I.w3[i]), "confirmed for brook trout"]]],
    ["Woods Creek", -79.454, 37.781, i => [["creek_facts.js.gz", F && F.type[i] === "L", "limestone influenced"], ["creek_labels.js.gz", L && ch("w", i) === "", "without a wild trout record"], [W, /^[un]/.test(I.w3[i]), "not likely for brook trout"]]],
    ["Jackson River", -79.866, 38.051, i => [["creek_facts.js.gz", F && F.type[i] !== "T" && !/tailwater/.test(pub(i)), "above Gathright Dam, so no tailwater"], ["creek_history.js.gz", H && /^Jackson River/.test(st[i] || ""), "in the stocking history"]], "above Gathright Dam"],
    ["Jackson River", -79.9495, 37.9488, i => [["creek_facts.js.gz", F && F.type[i] === "T" && /Gathright/.test(pub(i)), "the tailwater of Gathright Dam"], ["creek_history.js.gz", H && !st[i], "not on the stocking list"], ["big_trout_data.js.gz", B && B.rows.some(r => r.id === i && r.n === "Jackson River"), "on the Big Trout list"], [W, /^..?c/.test(I.w3[i]), "confirmed for wild brown trout"]], "below Gathright Dam"]];
  for (const [n, lon, lat, tests, where] of KNOWN) { const i = await at(n, lon, lat), t = n + (where ? " " + where : ""); if (i == null) { fail("map.pmtiles", `${t} is not where it should be`); continue; }
    for (const [f, ok, say] of tests(i)) if (!ok && !bad.some(b => b.startsWith(f + ": can't"))) fail(f, `${t} should be ${say}, and isn't`); }

  // ---- which build each file was made for
  const files = Object.keys(HOW), sum = f => f === W ? sha(JSON.stringify(COL.map(k => I[k]))) : (() => { try { return sha(raw(f)); } catch (e) { return "missing"; } })(), old = fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF)) : {files: {}};
  if (STAMP && !bad.length) { for (const f of files) { const h = sum(f); if (!old.files[f] || old.files[f].file !== h) old.files[f] = {file: h, map: build}; } old.map = build; old.stretches = N; old.records = ALL; fs.writeFileSync(SF, JSON.stringify(old, null, 1) + "\n"); }
  for (const f of files) { const s = old.files[f]; if (!s) fail(f, "has never been checked in. Run this again with --stamp"); else if (s.map !== build) fail(f, `was made for another build of the map. Rebuild it (${HOW[f]}), then run this again with --stamp`); else if (s.file !== sum(f)) fail(f, "changed since it was last checked in. If that was meant, run this again with --stamp"); }
  if (bad.length) { console.log(`NOT OK: ${bad.length} ${bad.length === 1 ? "problem" : "problems"}. Don't publish this map yet.\n` + bad.map(b => "- " + b).join("\n")); process.exitCode = 1; }
  else console.log(`OK: ${files.length} add-ons fit this map (build ${build}, ${N} stretches). Known creeks checked: ${KNOWN.map(k => k[0] + (k[4] ? " " + k[4] : "")).join(", ")}.`);
})().catch(e => { console.log(`NOT OK: the check could not finish. ${e.message}`); process.exitCode = 1; });
