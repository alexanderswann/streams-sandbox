// Checks the card's checked spots and the log on the built data. Run: node find-trout-build/test.js
const fs = require("fs"), path = require("path"), zlib = require("zlib"), assert = require("assert");
const MAP = path.join(__dirname, "../docs/lexington_va"); global.window = global;
(0, eval)(zlib.gunzipSync(fs.readFileSync(path.join(MAP, "find_data.js.gz"))).toString());
const T = require(path.join(MAP, "find_trout.js")), F = window.FIND, win = new Date(2026, 11, 26), summer = new Date(2026, 6, 20);
// Hidden: farther and quieter is higher, stocked is lower
const q = {w: 30, rp: 0, dw: []};
assert(T.hidden({...q, w: 60}) > T.hidden(q) && T.hidden({...q, rp: 3}) < T.hidden(q) && T.hidden({...q, sk: 1}) < T.hidden(q));
// one dated sighting with no state source is not proof
assert(!T.proven({sp: "N2025", pv: "", wl: "l"}, "brown") && !T.proven({sp: "N2025", pv: "b", wl: "c"}, "brown"));
const a = F.rows.find(r => r.pv === "n" || (r.pv || "").includes("n") && r.bb && r.T), no = (why, x = a) => [{id: x.id, n: x.n, u: x.u, why, t: x.dr + x.w}];
assert.equal(T.penalty(a, Array(9).fill(no("fish")[0])), 20);
// "More like this": other creeks, never unlikely, unknown or too-warm water, nor a spot marked "Not for me"
for (const fish of ["any", "brown", "rainbow"]) for (const d of [win, summer]) { const l = T.like(F, a, fish, [], d);
  assert(l.length && l.every(x => x.r.n !== a.n && !"un".includes(x.r.wl) && x.r.T[d === summer ? 13 : 23] < 68 && T.inSeason(x.r, fish, d.getMonth()) && T.score(x.r, fish) >= T.FISH[fish].min));
  assert(!T.like(F, a, fish, no("far", l[0].r), d).some(x => x.r.id === l[0].r.id)); }
// the log: a bad line is dropped, a blank trip has no length, the same file twice adds nothing
const t = T.trip({id: "x", date: "2026-12-01", place: " Mossy Creek ", len: "18.5", flow: "", temp: 900, fly: "<b>"});
assert.deepEqual(t, {id: "x", date: "2026-12-01", place: "Mossy Creek", blank: false, len: 18.5, flow: null, temp: null, fly: "<b>"});
assert(T.trip({date: "yesterday", place: "x"}) === null && T.trip(null) === null && T.trip({date: "2026-12-01", place: "x", blank: true, len: 9}).len === null);
assert.equal(T.merge([t], [t, {...t, id: "y", date: "2026-12-09"}]).map(x => x.id).join(), "y,x");
console.log("ok");
