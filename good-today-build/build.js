// node good-today-build/build.js   writes the list's table into docs/lexington_va/good_today.js (AT): for each live gauge the
// stretch it stands on, [gauge, stretch, lon, lat, creek]. Only where the gauge's name and the creek's agree.
// Run it after a new map build: it goes by stretch numbers. data-check/check.js says so if they no longer fit
const fs = require("fs"), path = require("path"), zlib = require("zlib"), ROOT = path.join(__dirname, ".."), MAP = path.join(ROOT, "docs/lexington_va"), OUT = path.join(MAP, "good_today.js");
const {same} = require(OUT), src = fs.readFileSync(path.join(ROOT, "find-trout-build/build.js"), "utf8");
const {tiles, open, feats, wx, wy} = new Function("fs", "path", "ROOT", "MAP", src.slice(src.indexOf("// ---- vector tiles"), src.indexOf("// ---- places")) + ";return {tiles, open, feats, wx, wy}")(fs, path, ROOT, MAP);
(async () => {
  const w = {}; new Function("window", zlib.gunzipSync(fs.readFileSync(path.join(MAP, "map3d_core.js.gz"))).toString())(w);
  const G = w.MAP3D.lbl.gauge_list, has = new Map(), P = open("map.pmtiles"), out = [];
  for await (const t of tiles("detail.pmtiles", 12)) Object.entries(JSON.parse(t.b).s || {}).forEach(([i, r]) => { if (r.g) has.set(+i, String(r.g)); });
  for (const [s, name, lat, lon] of G) { const x = wx(lon), y = wy(lat), X = Math.floor(x), Y = Math.floor(y), t = await P.getZxy(13, X, Y); let b = null, m = .1;
    if (t) for (const f of feats(Buffer.from(t.data), ["streams"])) if (has.get(f.id) === String(s) && same(name, f.p.n)) for (const l of f.g) for (const p of l) { const d = Math.hypot(p[0] / f.ext - (x - X), p[1] / f.ext - (y - Y)); if (d < m) { m = d; b = [String(s), f.id, +lon.toFixed(5), +lat.toFixed(5), f.p.n]; } }
    if (b) out.push(b); }
  const o = fs.readFileSync(OUT, "utf8"), n = o.replace(/const AT = \[.*\];/, () => `const AT = ${JSON.stringify(out)};`); if (!/const AT = \[/.test(o)) throw new Error("no table in good_today.js");
  fs.writeFileSync(OUT, n); console.log(out.length, "of", new Set(has.values()).size, "gauges with a stretch");
})();
