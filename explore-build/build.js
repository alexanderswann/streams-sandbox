// Writes docs/lexington_va/fall_facts.js.gz for the Swim & Explore list's filters (explore.js). Run: node explore-build/build.js
// It only gathers what the map's published files already hold, and changes none of them:
//   d: each spot's drive in minutes from Lexington, as its card shows it (detail.pmtiles)
//   a: "o" open public land at the spot, by the map's own land layer (land.pmtiles); "x" closed or limited there; "-" not recorded as open
// f: the listed falls and swimming holes, u: the unmapped finds, both in fs_list's order (map3d_core.js). Run it again after a new base build.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), assert = require("assert");
const MAP = path.join(__dirname, "../docs/lexington_va"), src = fs.readFileSync(path.join(__dirname, "../find-trout-build/build.js"), "utf8");
global.window = global;
for (const f of ["map3d_core", "land_core"]) (0, eval)(zlib.gunzipSync(fs.readFileSync(path.join(MAP, f + ".js.gz"))).toString());
// the tile reader and the land rule of Find my trout, taken from its own script so that there is one of each
const part = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert(i > 0 && j > i, a); return src.slice(i, j); };
const {tiles, feats, land} = new Function("fs", "path", "ROOT", "MAP", "LAND",
  part("// ---- vector tiles", "// ---- places") + part("const inside =", "const vaPolys") + part("// ---- land: who may walk", "// one point's reason") + "return {tiles, feats, land};")(fs, path, path.join(__dirname, ".."), MAP, LAND);

(async () => {
  const L = MAP3D.fs_list, out = {f: {d: L.f.map(() => null), a: ""}, u: {d: L.u.map(() => null), a: ""}};
  let seen = 0;
  for await (const t of tiles("detail.pmtiles", 12)) { const c = JSON.parse(t.b);
    for (const [k, l] of [["f", "falls"], ["u", "unmapped"]]) for (const id in c[l] || {}) { assert(+id < L[k].length); seen++; if (c[l][id].dr != null) out[k].d[id] = c[l][id].dr; } }
  assert.equal(seen, L.f.length + L.u.length, "every spot has its detail record");
  for (const k of ["f", "u"]) for (const r of L[k]) { const g = await land([r[0], r[1]]); out[k].a += g.unit ? "o" : g.bad ? "x" : "-"; }
  fs.writeFileSync(path.join(MAP, "fall_facts.js.gz"), zlib.gzipSync("window.FALL_FACTS=" + JSON.stringify(out) + ";", {level: 9}));
  for (const k of ["f", "u"]) console.log(k, L[k].length, "drive known", out[k].d.filter(v => v != null).length, "open", out[k].a.split("o").length - 1, "limited", out[k].a.split("x").length - 1);
})();
