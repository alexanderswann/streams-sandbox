// Checks the finder's search and log on the built data. Run: node find-trout-build/test.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), assert = require("assert");
const MAP = path.join(__dirname, "../docs/lexington_va"); global.window = global;
(0, eval)(zlib.gunzipSync(fs.readFileSync(path.join(MAP, "find_data.js.gz"))).toString());
const T = require(path.join(MAP, "find_trout.js")), F = window.FIND, win = new Date(2026, 11, 26), summer = new Date(2026, 6, 20);
let all = 0;
for (const fish of ["any", "brown", "rainbow"]) for (const kind of ["mix", "proven", "hidden"]) for (const drive of [30, 90, 180]) for (const walk of [10, 45, 90]) for (const date of [win, summer]) {
  const o = {fish, kind, drive, walk}, t0 = Date.now(), r = T.search(F, o, [], date), picks = [...r.proven, ...r.hidden];
  assert(Date.now() - t0 < 500); all += picks.length;
  for (let i = 1; i < r.steps.length; i++) assert(r.steps[i][1] <= r.steps[i - 1][1] + 1, "a step grew");
  assert(r.proven.length <= 3 && r.hidden.length <= 3); assert.equal(new Set(picks.map(x => x.r.n)).size, picks.length, "a creek twice");
  for (const {r: p} of picks) {
    assert("PLA".includes(p.c) && p.u && p.dr <= drive && p.w <= walk && T.score(p, fish) >= T.FISH[fish].min);
    assert(!"un".includes(p.wl), "unlikely or unknown water");
    assert(p.T[date === summer ? 13 : 23] < 68, "too warm");
    const b = T.big(p, fish); if (b && b[1] === "S") assert(b[2] !== "spawning" && T.inSeason(p, fish, date.getMonth()));
  }
  for (const x of r.proven) assert(fish === "any" ? x.r.wl === "c" || x.r.pv : x.r.pv.includes(T.FISH[fish].k), "proven needs a state source");
  for (const x of r.hidden) assert(x.h >= T.HIDDEN && (fish === "any" || x.s >= T.BIG_HIDDEN));
}
// Hidden: farther and quieter is higher, stocked is lower
const q = {w: 30, rp: 0, dw: []};
assert(T.hidden({...q, w: 60}) > T.hidden(q) && T.hidden({...q, rp: 3}) < T.hidden(q) && T.hidden({...q, sk: 1}) < T.hidden(q));
// one dated sighting with no state source is not proof
assert(!T.proven({sp: "N2025", pv: "", wl: "l"}, "brown") && !T.proven({sp: "N2025", pv: "b", wl: "c"}, "brown"));
const o = T.DEF, a = T.search(F, o, [], win).proven[0].r, no = (why, x = a) => [{id: x.id, n: x.n, u: x.u, why, t: x.dr + x.w}];
for (const w of ["far", "crowd", "access", "fish"]) assert(!T.search(F, o, no(w), win).proven.some(x => x.r.id === a.id), w);
assert.equal(T.penalty(a, Array(9).fill(no("fish")[0])), 20);
const tight = {fish: "brown", kind: "mix", drive: 60, walk: 10}, l = T.loosen(F, tight, [], win);
assert(l && l.n > T.search(F, tight, [], win).n);
assert(T.like(F, a, o, [], win).every(x => x.r.n !== a.n));
// the log: a bad line is dropped, a blank trip has no length, the same file twice adds nothing
const t = T.trip({id: "x", date: "2026-12-01", place: " Mossy Creek ", len: "18.5", flow: "", temp: 900, fly: "<b>"});
assert.deepEqual(t, {id: "x", date: "2026-12-01", place: "Mossy Creek", blank: false, len: 18.5, flow: null, temp: null, fly: "<b>"});
assert(T.trip({date: "yesterday", place: "x"}) === null && T.trip(null) === null && T.trip({date: "2026-12-01", place: "x", blank: true, len: 9}).len === null);
assert.equal(T.merge([t], [t, {...t, id: "y", date: "2026-12-09"}]).map(x => x.id).join(), "y,x");
console.log("ok,", all, "picks checked;", tight, "->", l.words, l.n);
for (const [w, d] of [["Dec", win], ["Jul", summer]]) for (const fish of ["any", "brown", "rainbow"]) { const r = T.search(F, {...o, fish, drive: 180}, [], d), s = x => `${x.r.n} ${x.s}/h${x.h} ${x.r.pv} ${x.r.sk ? "stk " : ""}${x.r.c} ${x.r.dr}/${x.r.w}`; console.log(w, fish, r.steps.map(s => Math.round(s[1])).join(" "), "| P:", r.proven.map(s).join("; "), "| H:", r.hidden.map(s).join("; ")); }
