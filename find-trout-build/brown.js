// The Big Trout list's brown and rainbow scores and the nearest like gauge for each stretch, for build.js. Run: node --max-old-space-size=8000
// find-trout-build/brown.js <big-trout-build folder with its data (README there)>. Writes brown.json beside this file.
const fs = require("fs"), path = require("path"), dir = path.resolve(process.argv[2]);
const {R, C} = require(path.join(dir, "score.js")), FL = JSON.parse(fs.readFileSync(path.join(dir, "flow.json")));
const km = (a, b) => Math.hypot((a.x - b.x) * 88, (a.y - b.y) * 111.2), b = {}, q = {}, g = {};
for (const x of C) {
  if (x.type === "CONFLUENCE") continue;
  const r = R[x.i], uns = [r.gt === "Unsure", r.gw === "Unsure"], meas = r.T.err <= 1;        // confidence as big-trout-build/export.js has it
  const put = (o, s) => { if (s >= 50) o[x.i] = [Math.round(s), x.type[0], x.X.why || "", meas && r.wildBR && !uns[1] ? "High" : !uns[0] && !uns[1] && (meas || r.wildBR) ? "Medium" : "Low"]; };
  put(b, x.b.score); if (r.gtr !== "Fail") put(q, x.q.score);
}
// the gauge most like it in size, place and rock, on another creek: an estimate, and called one
const ga = {};
for (const r of R) if (r.gauge && !/side channel/.test(r.n || "") && FL[r.gauge] && FL[r.gauge].runs && FL[r.gauge].to > "2026-12-15") (ga[r.gauge] ??= []).push(r);
const gs = Object.entries(ga).map(([id, a]) => ({id, r: a.sort((x, y) => x.a - y.a)[a.length >> 1]})).filter(o => !o.r.dam);
for (const r of R) {
  if (r.dam || r.lake || r.gauge) continue;
  let best = null, s = 1e9;
  for (const o of gs) { const v = Math.abs(Math.log(o.r.a / r.a)) * .5 + km(o.r, r) / 40 + Math.abs(o.r.lime - r.lime) / 60; if (v < s) { s = v; best = o; } }
  if (best) g[r.id] = [best.id, best.r.n, Math.round(km(best.r, r) * .621)];
}
// only the finder's own stretches, from its last build: run build.js, this, then build.js again
global.window = global;
(0, eval)(require("zlib").gunzipSync(fs.readFileSync(path.join(__dirname, "../docs/lexington_va/find_data.js.gz"))).toString());
const keep = new Set(FIND.rows.map(r => r.id));
const cut = o => Object.fromEntries(Object.entries(o).filter(([k]) => keep.has(+k)));
fs.writeFileSync(path.join(__dirname, "brown.json"), JSON.stringify({b: cut(b), q: cut(q), g: cut(g)}));
console.log("brown", Object.keys(cut(b)).length, "rainbow", Object.keys(cut(q)).length, "gauges", gs.length);
