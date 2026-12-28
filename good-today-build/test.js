// node good-today-build/test.js: the answers of "Good today?" at and around each limit
const A = require("assert"), {judge, same} = require("../docs/lexington_va/good_today.js"), now = 1e12, P = [20, 40, 60, 100, 200];
const k = (q, w, p = P, age = 0) => judge(q == null ? null : [q, now - age], w == null ? null : [w, now - age], p, now);
A.equal(k(60, 58).k, "good"); A.equal(k(60, 64.9).k, "good"); A.equal(k(60, 65).k, "easy"); A.equal(k(60, 68).k, "easy"); A.equal(k(60, 68.1).k, "warm"); A.equal(k(60, 45).k, "cold");
A.equal(k(100, 58).k, "good"); A.equal(k(101, 58).k, "high"); A.match(k(201, 58).why, /much above/); A.equal(k(19, 58).k, "easy"); A.match(k(30, 58).why, /a little low/);
A.equal(k(201, 75).t, "Too warm, and high water");
// a warning stands on one reading alone; a good word needs both, fresh, and the usual flow
A.equal(k(null, 75).k, "warm"); A.equal(k(201, null).k, "high"); for (const a of [k(60, null), k(null, 58), k(null, null), k(60, 58, null), k(60, 58, P, 3 * 3600e3 + 1), k(201, 75, P, 864e5)]) A.equal(a.k, "unknown");
A.equal(judge([null, now], [58, now], P, now).k, "unknown");
for (const q of [null, 5, 60, 150, 500]) for (const w of [null, 33, 58, 66, 72]) { const a = k(q, w); A(!/\bsafe\b/.test(a.t + a.why)); A(a.why.endsWith(".") && !a.why.slice(0, -1).includes(". "), a.why); }      // one sentence, never "safe"
A(same("N F Shenandoah River At Mount Jackson, Va", "North Fork Shenandoah River")); A(same("Roanoke (Staunton) River At Brookneal, Va", "Roanoke River")); A(!same("Bullpasture River At Williamsville, Va", "Cowpasture River")); A(!same("Johns Creek At New Castle, Va", "Craig Creek")); A(!same("Back Creek At Sunrise, Va", null));
// the list's order: good water first, too warm last, unknown never above an answer that suits trout
const rk = [k(60, 58), k(60, 45), k(60, 66), judge(null, null, P, now), k(101, 58), k(60, 70)].map(a => a.rank); A.deepEqual(rk, [...rk].sort((a, b) => b - a));
console.log("good today ok");
// the list: with this sort only stretches with a gauge, the best answer first; the other sorts never see the stretches added for it
{ const {creeks, rank} = require("../docs/lexington_va/results.js"), P = {fs: 80, wl: "c", w3: "ccc", sB: 80, sN: 80, sR: 80, dm: 9, pa: 1}, I = [0, 1, 2, 3].map(() => ({properties: P}));
  const E = [["s", "A", "", 0, 0, [0, 0, 1, 1], 0], ["s", "B", "", 0, 0, [2, 2, 3, 3], 1]], t = {pass: () => true, stock: () => 0, hidden: () => 0, penalty: () => 0, today: g => ({rank: g === "high" ? 1 : 5})};
  const ks = creeks(E, I, null, null, null, [["high", 0, .5, .5, "A"], ["good", 1, 2.5, 2.5, "B"], ["good", 2, .6, .6, "A"]]), s = {sp: "", kind: "", score: "w"}, ids = o => rank(ks, s, o, t, [], null).map(x => x.c.id);
  A.deepEqual(ids("today"), [1, 2]); A.deepEqual(ids("best"), [0, 1]); console.log("list ok"); }
