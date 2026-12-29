// node simpler-build/test.js: a creek tile that gets no answer is asked for twice, and an answer on its way is never cut off
const assert = require("assert"), fs = require("fs"), path = require("path");
const src = p => /window\.streamsNet = \(function \(\) \{[\s\S]*?\n\}\)\(\);/.exec(fs.readFileSync(path.join(__dirname, "../docs/lexington_va", p), "utf8"))[0];
assert.equal(src("stream_map.html"), src("stream_map_3d.html"));      // the 2D and 3D pages alike
function net(answers) {      // answers: ms until each request in turn is answered (0: never), and its status
  const asked = [], w = {fetch: (u, o) => { const [ms, status = 206] = answers[asked.length] || [1], a = {t: Date.now(), o, cut: false}; asked.push(a);
    return new Promise((ok, no) => { o.signal.addEventListener("abort", () => { a.cut = true; no(new DOMException("x", "AbortError")); }); if (ms) setTimeout(() => ok(new Response("tile " + asked.indexOf(a), {status})), ms); }); }};
  new Function("window", "document", "navigator", src("stream_map.html"))(w, {dispatchEvent() {}}, {onLine: true});
  return {asked, get: () => w.fetch("map.pmtiles", {headers: {range: "bytes=0-9"}}).then(r => r.text())};
}
(async () => {
  const quick = net([[20]]), stuck = net([[0], [20]]), slow = net([[1700], [3000]]), bad = net([[20, 503], [20]]);
  const t = Date.now(), [a, b, c, d] = await Promise.all([quick, stuck, slow, bad].map(async n => [await n.get(), Date.now() - t]));
  assert.deepEqual([a[0], quick.asked.length], ["tile 0", 1]);
  assert.equal(b[0], "tile 1"); assert(b[1] < 2500 && stuck.asked[0].cut);
  assert.equal(stuck.asked[1].o.cache, "no-store");
  assert.deepEqual([c[0], slow.asked[0].cut, slow.asked[1].cut], ["tile 0", false, true]);      // the first one answered after all
  assert.deepEqual([d[0], bad.asked.length], ["tile 1", 2]);      // a server error is still asked again
  console.log("ok");
})();
// the one state (map_state.js): names go to the filter's own fields, the rest to the page
const {split} = require("../docs/lexington_va/map_state.js");
assert.deepEqual(split({panel: "layers", fish: "brown", drive: "60", access: "public"}), [{panel: "layers"}, {sp: "brown", kd: "", rec: false, dr: 60, pa: 1}]);
assert.deepEqual(split({filters: {cf: "c"}, fish: ""}), [{}, {cf: "c", sp: "", kd: "", rec: false}]);
assert.throws(() => split({fsh: "brown"}));
// the merged list (results.js) on the published data
const zlib = require("zlib"), MAP = path.join(__dirname, "../docs/lexington_va"), R = require(MAP + "/results.js"), FT = require(MAP + "/find_trout.js");
global.window = global;
for (const f of ["find_data", "big_trout_data"]) (0, eval)(zlib.gunzipSync(fs.readFileSync(`${MAP}/${f}.js.gz`)).toString());
const facts = {acc: "", near: {2: 1}}, P = (o, p, f = 0) => String.fromCharCode(48 + o, 48 + p, 48 + f);
facts.acc = P(20, 0) + P(8, 0) + P(0, 5) + P(0, 14) + P(0, 2);
assert.deepEqual([0, 1, 2, 3, 4].map(i => R.access(i, 0, null, null, facts)), ["public", "part", "point", "private", "unknown"]);
// what was checked by hand comes before the land layer; a public stretch that is only partly open says so
assert.deepEqual([R.access(3, 0, null, {acc: "permit"}, facts), R.access(0, 1, null, {acc: "private"}, facts), R.access(1, 1, null, {acc: "public"}, facts), R.access(3, 0, {c: "L"}, null, facts), R.access(3, 0, {c: "A"}, null, facts)], ["permit", "private", "part", "permit", "point"]);
assert(!R.OPEN.has("private") && !R.OPEN.has("unknown"));
const I = {}; let top = 0; [...FIND.rows, ...BIG.rows].forEach(r => { top = Math.max(top, r.id); I[r.id] = {properties: {fs: r.fs || 0, sN: r.bb ? 60 : 20, sB: 0, sR: 0, w3: (r.pv || "").includes("n") ? "ncn" : "npn", wl: r.wl || "p", pa: 1, dm: r.dr || 0, ss: r.ss || 0}}; });
const ks = R.creeks([], I, FIND, BIG, null), S0 = {sp: "brown", kind: "", score: "", fish: 0, wk: 0, co: "", bt: "", bc: ""};
const page = s => ({pass: p => (!s.pa || p.pa === 1) && (!s.dr || p.dm <= s.dr), stock: p => p.ss, hidden: FT.hidden, penalty: FT.penalty});
const list = (c, sort = "best", no = []) => { const s = {...S0, ...c}; return R.rank(ks, s, sort, page(s), no); };
const big = list({}, "big"); assert(big.length > 100);
big.forEach((x, i) => { assert(x.c.b && x.v === x.c.b.s[0] && x.w === "g"); assert(!i || big[i - 1].v >= x.v); });
assert.equal(new Set(big.map(x => x.k)).size, big.length);      // one row a creek
assert(list({pa: 1}, "big").every(x => R.OPEN.has(x.c.a)) && list({pa: 1}, "big").length < big.length);      // Public access never lets private or unknown land in
const h = list({kind: "hidden"}); assert(h.length && h.every((x, i) => x.h >= 60 && !"un".includes(x.c.f.wl) && R.OPEN.has(x.c.a) && x.w === "w" && (!i || h[i - 1].h * h[i - 1].v >= x.h * x.v)));
assert(list({kind: "hidden"}, "big").every(x => x.v >= 70));
assert(list({kind: "proven"}, "big").every(x => x.l === "c"));
const near = list({kind: "hidden", wk: 30, dr: 60}, "close"); assert(near.length && near.every((x, i) => x.walk <= 30 && x.d <= 60 && (!i || near[i - 1].d <= x.d)));
const a = h[0], no = [{id: a.c.id, n: a.c.f.n, u: a.c.f.u, why: "far", t: 999}]; assert(!list({kind: "hidden"}, "best", no).some(x => x.c.id === a.c.id));
assert(list({co: BIG.rows[0].co}, "big").every(x => x.c.b.co === BIG.rows[0].co));
console.log("list ok");
// Directions: never to private or unknown water, or before the land record is in; a walk over private land, or land that is open
// only at an access point, asks first unless the parking there was checked by hand
const clear = {walk: false}, over = {walk: true};
["private", "unknown"].forEach(w => assert.equal(R.way(w, clear, [1]), "no")); assert.equal(R.way("public", null), "no");
assert.deepEqual([R.way("public", clear), R.way("part", clear), R.way("permit", clear), R.way("public", over), R.way("point", clear), R.way("point", clear, [1])], ["go", "go", "go", "ask", "ask", "go"]);
console.log("directions ok");
const C = {acc: "000".repeat(70000), near: {}}, typed = R.creeks([], I, FIND, BIG, {...C, type: "F".repeat(70000)});
assert(typed.length && typed.every(k => k.c.every(c => c.p.ty === "F")));      // the Stream filter never waits for the page to fill the type in
console.log("types ok");
// the stream type's map expression: the letter at a number, the same as reading the string, also at the pieces' edges and past the end
const at = /const letterAt = (s => \{.*\});/.exec(fs.readFileSync(path.join(__dirname, "../docs/lib/streams/creek.js"), "utf8"))[1], letterAt = eval(at);
const run = (x, id) => { if (!Array.isArray(x)) return x; if (x[0] === "literal") return x[1]; const a = x.slice(1).map(y => run(y, id));
  return {id: () => id, "to-number": () => Number(a[0]), "/": () => a[0] / a[1], "%": () => a[0] % a[1], "+": () => a[0] + a[1], floor: () => Math.floor(a[0]), min: () => Math.min(...a), at: () => a[1][a[0]], slice: () => a[0].slice(a[1], a[2])}[x[0]](); };
const str = Array.from({length: 200}, (_, i) => String.fromCharCode(48 + i % 70)).join("");
[0, 1, 63, 64, 127, 128, 199, 200, 5000].forEach(i => assert.equal(run(letterAt(str), i), str[i] || "")); assert.equal(run(letterAt(""), 3), "");
console.log("letters ok");
// Fish and Access & land share the list's filters, each with its own layers (explore.js)
const {share} = require("../docs/lexington_va/explore.js");
assert.equal(share("37,-79,8&on=land&trout=rainbow&act=land", "38,-80,9&on=falls&trout=brown&open=1&sort=big&act=fish"), "37,-79,8&on=land&act=land&trout=brown&open=1&sort=big");
assert.equal(share("37,-79,8&trout=brown", "38,-80,9"), "37,-79,8");
// Hidden, "Best match": hidden score x fish score, so a quiet creek with poor fish never leads (Alexander's okay, 2026-12-28)
{ const c = (id, fs) => ({id, ll: [0, 0], a: "public", f: {wl: "l", w: 9, h: id}, p: {wl: "l", w3: "nnn", fs, dm: 9}}), k = x => ({n: String(x.id), i: 1, c: [x]});
  const t = {pass: () => true, stock: () => 0, hidden: f => f.h, penalty: () => 0};
  assert.deepEqual(R.rank([k(c(100, 20)), k(c(97, 85)), k(c(70, 93))], {sp: "", kind: "hidden"}, "best", t, []).map(x => x.c.id), [97, 70, 100]); }
// one access answer (phase 1 of "big, hidden wild browns"): for every stretch the list can show, no two sentences that contradict each other,
// and a disagreement between the hand-checked and the land record never reads as simply "Public"
{ const load = f => (0, eval)(zlib.gunzipSync(fs.readFileSync(`${MAP}/${f}.js.gz`)).toString()); ["index", "names", "creek_facts"].forEach(load);
  const X = STREAMS_INDEX, IX = X.mi.map((_, i) => ({properties: {pa: X.pa[i]}})), all = R.creeks(STREAMS_NAMES.e, IX, FIND, BIG, CREEK_FACTS, []), seen = {}, bit = (id, k) => CREEK_FACTS.acc.charCodeAt(id * 3 + k) - 48;
  let n = 0, clash = 0, walk = 0;
  all.forEach(k => k.c.forEach(c => { const a = c.say(), o = bit(c.id, 0), closed = !R.OPEN.has(a.a); n++; clash += a.clash; walk += a.walk;
    assert.equal(a.a, c.a); assert.equal(seen[c.id] ??= a.label + a.note, a.label + a.note, "two answers for " + c.id);
    assert(a.warn || a.a === "public" && o >= 20 && !a.walk && !a.clash, "no warning at " + c.id);
    if (a.clash) assert(/[Rr]ecords disagree/.test(a.label) && /^Records disagree\./.test(a.note) && /Land records show/.test(a.note) && /[Aa]sk|Get the permit|Stay at/.test(a.note), a.note);
    if (a.clash && !closed) assert(a.label === "Records disagree, ask first" || a.label === "Permit required, records disagree", a.label);      // the more cautious of the two leads
    if (a.walk) assert(/Permission needed for the way in/.test(a.note) && (a.clash || /check the walk in$/.test(a.label)), a.label); if (a.warn) assert.notEqual(a.label, "Public");
    if (/no open public land is recorded/.test(a.note)) assert(closed && !o && !/Part is|Recorded as open|\d% of the banks/.test(a.note), a.note);
    if (closed) assert(/Permission needed|ask first/.test(a.note), a.note);
    if (c.f && c.f.c === "L" || c.b && c.b.acc === "permit") assert(/permit/.test(a.note));
    assert.equal(c.p.pa, closed ? 0 : 1); }));
  assert(n > 9000 && clash >= 30 && walk > 100);
  const b = all.flatMap(k => k.c).find(c => c.id === 63044).say(); assert.equal(b.note, "Records disagree. Part is recorded as open: Buffalo Creek, with the free state landowner permit. Land records show no public land on this stretch. Ask first.");
  const lab = id => { const c = all.flatMap(k => k.c).find(c => c.id === id); return c.say().label; };
  assert.deepEqual([63044, 48760, 48735, 34854, 63755].map(lab), ["Permit required, records disagree", "Permit required, records disagree", "Records disagree, ask first", "Records disagree, ask first", "Records disagree, ask first"]);      // Buffalo, Mossy, Dry Fork, Rocky Run, the Jackson
  // "Public walk in only": none it lists has a mapped walk over land that isn't public, and nothing else is lost
  { const t = {pass: p => p.pa === 1, stock: () => 0, hidden: () => 0}, S = {sp: "", kind: "", score: "", fish: 0, wk: 0}; let gone = 0;
    all.forEach(k => k.c.forEach(c => { c.p = Object.create(c.p, {fs: {value: 50}, wl: {value: "c"}}); const a = R.fit(c, S, "best", t), b = R.fit(c, {...S, pw: 1}, "best", t); assert.equal(!!b, !!a && !c.say().walk); gone += !!a && !b; })); assert(gone > 100); }
  assert.equal(R.answer(1, 1, null, null, null).warn, true);      // before the land record is in, nothing is called public
  assert.equal(R.way("part", {walk: false, clash: true}), "ask");
  console.log("access ok:", n, "stretches,", clash, "disagree,", walk, "with a private walk in"); }
// a whole creek is its name and its drainage: every listed stretch belongs to one, and two creeks of one name stay apart
{ (0, eval)(zlib.gunzipSync(fs.readFileSync(`${MAP}/creek_reaches.js.gz`)).toString());
  const m = R.reachKeys(CREEK_REACHES), n = CREEK_REACHES.reduce((a, x) => a + x.length - 1, 0), where = {};
  assert.equal(m.size, n, "a stretch in two creeks"); assert.equal(new Set(CREEK_REACHES.map(x => x[0])).size, CREEK_REACHES.length);
  CREEK_REACHES.forEach(x => (where[x[0].split("|")[0]] ??= new Set()).add(x[0]));
  assert(Object.values(where).filter(s => s.size > 1).length > 400);
  const buf = [63044].map(i => m.get(i))[0]; assert.equal(buf.split("|")[0], "Buffalo Creek"); assert(where["Buffalo Creek"].size > 1);
  assert.deepEqual(R.reachKeys([["A|X", 3, 2], ["A|Y", 4, 9]]), new Map([[3, "A|X"], [5, "A|X"], [4, "A|Y"], [13, "A|Y"]]));
  // the three Big Runs on the South Fork Shenandoah lie 20 miles apart, and Rockbridge's South River is not Augusta's
  const twins = n => CREEK_REACHES.filter(x => x[0].startsWith(n)).map(x => x[0]); assert.equal(twins("Big Run|South Fork Shenandoah River|").length, 3); assert.equal(twins("South River|South River|").length, 2);
  CREEK_REACHES.forEach(x => { const [n, d, i] = x[0].split("|"); if (i) assert(where[n].has(n + "|" + d + "|1") && where[n].has(n + "|" + d + "|2") && !where[n].has(n + "|" + d), x[0]); });
  // the far-out lines are the same creeks in the same order, and those of two creeks of one name keep apart
  (0, eval)(zlib.gunzipSync(fs.readFileSync(`${MAP}/creek_lines.js.gz`)).toString()); assert.equal(CREEK_LINES.l.length, CREEK_REACHES.length);
  const mid = k => { const l = CREEK_LINES.l[CREEK_REACHES.findIndex(x => x[0] === k)][0]; return [l[0] / CREEK_LINES.k, l[1] / CREEK_LINES.k]; }, [p, q] = [1, 2].map(i => mid("Big Run|South Fork Shenandoah River|" + i));
  assert(p[0] < -77 && p[0] > -82 && p[1] > 36 && p[1] < 40 && Math.hypot(p[0] - q[0], p[1] - q[1]) > .1);
  console.log("whole creeks ok:", CREEK_REACHES.length, "creeks,", n, "stretches"); }
