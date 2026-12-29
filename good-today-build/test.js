// node good-today-build/test.js: the answers of "Good today?" at and around each limit
const A = require("assert"), {judge, same, verdict, row} = require("../docs/lexington_va/good_today.js"), now = 1e12, P = [20, 40, 60, 100, 200];
const k = (q, w, p = P, age = 0) => judge(q == null ? null : [q, now - age], w == null ? null : [w, now - age], p, now);
A.equal(k(60, 58).k, "good"); A.equal(k(60, 64.9).k, "good"); A.equal(k(60, 65).k, "easy"); A.equal(k(60, 68).k, "easy"); A.equal(k(60, 68.1).k, "warm"); A.equal(k(60, 45).k, "cold");
A.equal(k(100, 58).k, "good"); A.equal(k(101, 58).k, "good"); A.equal(k(200, 58).k, "good"); A.equal(k(201, 58).k, "high"); A.match(k(201, 58).why, /much above/);
A.equal(k(101, 58, [20, 40, 60, 100, null]).k, "high");      // no 90 % mark: it can't be told from much above, so it warns A.equal(k(19, 58).k, "easy"); A.match(k(30, 58).why, /a little low/);
A.equal(k(201, 75).t, "Too warm, and high water");
// a warning stands on one reading alone; a good word needs both, fresh, and the usual flow
A.equal(k(null, 75).k, "warm"); A.equal(k(201, null).k, "high"); for (const a of [k(60, null), k(null, 58), k(null, null), k(60, 58, null), k(60, 58, P, 3 * 3600e3 + 1), k(201, 75, P, 864e5)]) A.equal(a.k, "unknown");
A.equal(judge([null, now], [58, now], P, now).k, "unknown");
for (const q of [null, 5, 60, 150, 500]) for (const w of [null, 32, 33, 58, 66, 72]) { const a = k(q, w); A(!/\bsafe\b/.test(a.t + a.why)); A(a.why.endsWith(".") && !a.why.slice(0, -1).includes(". "), a.why); }      // one sentence, never "safe"
A(same("N F Shenandoah River At Mount Jackson, Va", "North Fork Shenandoah River")); A(same("Roanoke (Staunton) River At Brookneal, Va", "Roanoke River")); A(!same("Bullpasture River At Williamsville, Va", "Cowpasture River")); A(!same("Johns Creek At New Castle, Va", "Craig Creek")); A(!same("Back Creek At Sunrise, Va", null));
// the list's order: good water first, too warm last, unknown never above an answer that suits trout
const rk = [k(60, 58), k(60, 45), k(60, 66), judge(null, null, P, now), k(201, 58), k(60, 70)].map(a => a.rank); A.deepEqual(rk, [...rk].sort((a, b) => b - a));
console.log("good today ok");
// the list: with this sort only stretches with a gauge, the best answer first; the other sorts never see the stretches added for it
{ const {creeks, rank} = require("../docs/lexington_va/results.js"), P = {fs: 80, wl: "c", w3: "ccc", sB: 80, sN: 80, sR: 80, dm: 9, pa: 1}, I = [0, 1, 2, 3].map(() => ({properties: P}));
  const E = [["s", "A", "", 0, 0, [0, 0, 1, 1], 0], ["s", "B", "", 0, 0, [2, 2, 3, 3], 1]], t = {pass: () => true, stock: () => 0, hidden: () => 0, penalty: () => 0, today: g => ({rank: g === "high" ? 1 : 5})};
  const ks = creeks(E, I, null, null, null, [["high", 0, .5, .5, "A"], ["good", 1, 2.5, 2.5, "B"], ["good", 2, .6, .6, "A"]]), s = {sp: "", kind: "", score: "w"}, ids = o => rank(ks, s, o, t, [], null).map(x => x.c.id);
  A.deepEqual(ids("today"), [1, 2]); A.deepEqual(ids("best"), [0, 1]); console.log("list ok"); }
// near freezing: at 33 °F, or when USGS marks ice, on one reading alone; below cold water, above high water
A.equal(k(60, 33).k, "ice"); A.equal(k(60, 33.1).k, "cold"); A.equal(judge([null, now, ["ICE"]], null, P, now).k, "ice"); A.equal(judge([60, now, ["ICE"]], [45, now], P, now).k, "ice"); A.match(k(201, 32).why, /ice is possible too/); A.equal(k(201, 32).k, "high");
A(k(60, 45).rank > k(60, 32).rank && k(null, null).rank > k(60, 32).rank && k(60, 32).rank > k(201, 58).rank);
// one verdict, the most cautious first; another creek's gauge can only add a warning
{ const top = (...x) => verdict(...x)[0][0], good = k(60, 58), ok = {warn: false}, ask = {warn: true, label: "Private", note: "Ask first."}, far = {ft: {high: true, own: false, name: "Kerrs Creek", mi: 9}};
  A.equal(top(good, {acc: ok}), "Good today"); A.equal(verdict(good, {acc: ok}).length, 1);
  A.deepEqual(verdict(null, {acc: ask, ...far}).map(x => x[0]), ["Wait: likely high water", "Check access first"]); A.match(verdict(null, far)[0][1], /Estimated from Kerrs Creek, 9 mi away. Not measured here/);
  A.equal(top(null, {ft: {high: false, own: false}, bt: {high: false}}), "Not enough data");      // a calm gauge elsewhere proves nothing here
  A.equal(top(good, {acc: ok, ...far}), "Good today");      // this stretch's own flow counts more than an estimate
  A.equal(top(k(null, 58), far), "Wait: likely high water"); A.equal(top(k(201, 58), {acc: ask}), "Wait: high water"); A.equal(top(good, {acc: ask}), "Check access first"); A.equal(top(good, {nest: "Brown trout"}), "Careful: brown trout may be nesting");
  A.equal(top(k(60, 45), {}), "Slow: cold water"); A.equal(top(k(60, 32), {acc: ask}), "Wait: near freezing, ice possible"); A.equal(top(good, {ft: {hot: true, deg: 70}}), "Wait: likely too warm"); A.equal(top(good, {ft: {up: 30, own: true}}), "Wait: rising water");
  A.equal(row(good, false, "").k, "good"); A.equal(row(good, true, "").k, "easy"); A.equal(row(good, false, "Brown trout").tag, "Brown trout may be nesting"); A.equal(row(k(60, 45), false, "").t, "Cold water");
  for (const x of verdict(k(201, 32), {acc: ask, nest: "Trout", ...far, bt: {dam: true, hot: true}})) A(!/\bsafe\b/.test(x[0] + x[1].replace("from a safe bank", ""))); 
  // a raised flow is good for trout, but the wading note always comes with it, once, and never softens a stronger warning
  const t = (...x) => verdict(...x).map(v => v[0]), W = "Careful wading: strong current", near = {ft: {high: false, up75: true, own: false, name: "Kerrs Creek", mi: 9}};
  A.deepEqual(t(k(150, 58), {acc: ok}), ["Good today", W]); A.deepEqual(t(k(150, 45), {}), ["Slow: cold water", W]); A.deepEqual(t(k(150, null), {}), ["Not enough data", W]); A.deepEqual(t(null, near), ["Not enough data", W]);
  A.match(verdict(null, near)[1][1], /probably above normal.*estimated from Kerrs Creek, 9 mi away/); A.deepEqual(t(k(60, 58), near), ["Good today"]); A.deepEqual(t(k(201, 58), near), ["Wait: high water"]); A.deepEqual(t(k(150, 58), {ft: {up: 30, own: true}}), ["Wait: rising water"]);
  A.equal(t(k(150, 70), {})[0], "Wait: too warm to fish"); A(t(k(150, 70), {}).includes(W)); A.equal(row(k(150, 58), false, "").k, "good"); A.match(row(k(150, 58), false, "").tag, /^Strong current/); A.equal(row(k(150, 58), true, "").k, "easy");
  console.log("verdict ok"); }
