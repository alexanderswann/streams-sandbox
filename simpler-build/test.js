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
