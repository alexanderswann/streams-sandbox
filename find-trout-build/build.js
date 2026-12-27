// Builds docs/lexington_va/find_data.js.gz, what "Find my trout" (find_trout.js) searches. Run: node find-trout-build/build.js
// It reads the published map files (never changes them) and keeps, for each reach in Virginia, one 100-300 yard stretch
// that a stated source says the public may fish. Anything unknown is left out, never guessed.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), assert = require("assert");
const ROOT = path.join(__dirname, ".."), MAP = path.join(ROOT, "docs/lexington_va");
const CHECKED = "2026-12-26";                       // when the DWR pages and layer below were read
const gz = f => zlib.gunzipSync(fs.readFileSync(path.join(MAP, f))).toString();
global.window = global;
for (const f of ["index", "map3d_core", "land_core", "creek_facts"]) (0, eval)(gz(f + ".js.gz"));
for (const f of ["map_score", "map_filter", "map_calendar"]) (0, eval)(fs.readFileSync(path.join(ROOT, ".base-src/scripts", f + ".js"), "utf8"));
const VA = JSON.parse(fs.readFileSync(path.join(__dirname, "va.json"))), DWR = JSON.parse(fs.readFileSync(path.join(__dirname, "dwr_reaches.json")));
const BF = path.join(__dirname, "brown.json"), BROWN = fs.existsSync(BF) ? JSON.parse(fs.readFileSync(BF)) : {b: {}, q: {}, g: {}};      // brown.js

// ---- vector tiles
const pmtiles = new Function(fs.readFileSync(path.join(ROOT, "docs/lib/pmtiles-4.3.0/pmtiles.js"), "utf8") + "\n;return pmtiles")();
const open = f => { const fd = fs.openSync(path.join(MAP, f));
  return new pmtiles.PMTiles({getKey: () => f, getBytes: async (o, l) => { const b = Buffer.alloc(l), n = fs.readSync(fd, b, 0, l, o); return {data: new Uint8Array(b.subarray(0, n)).slice().buffer}; }}); };
function* fields(b) {
  let i = 0; const vint = () => { let v = 0, m = 1, c; do { c = b[i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; };
  while (i < b.length) { const t = vint(), w = t & 7; let v;
    if (w === 0) v = vint(); else if (w === 1) { v = b.readDoubleLE(i); i += 8; } else if (w === 5) { v = b.readFloatLE(i); i += 4; } else { const l = vint(); v = b.subarray(i, i += l); }
    yield [t >> 3, v]; }
}
const packed = b => { const o = []; let v = 0, m = 1; for (const c of b) { v += (c & 127) * m; m *= 128; if (c < 128) { o.push(v); v = 0; m = 1; } } return o; };
const zz = n => n % 2 ? -(n + 1) / 2 : n / 2;
const rings = g => { let x = 0, y = 0, i = 0, out = [], cur; while (i < g.length) { const c = g[i++], id = c & 7, n = c >> 3; if (id === 7) continue;
  for (let k = 0; k < n; k++) { x += zz(g[i++]); y += zz(g[i++]); if (id === 1) out.push(cur = []); cur.push([x, y]); } } return out; };
function* feats(tile, want) {
  for (const [f, layer] of fields(tile)) if (f === 3) {
    const L = [...fields(layer)], name = String(L.find(x => x[0] === 1)[1]); if (!want.includes(name)) continue;
    const ext = (L.find(x => x[0] === 5) || [0, 4096])[1], keys = L.filter(x => x[0] === 3).map(x => String(x[1]));
    const vals = L.filter(x => x[0] === 4).map(x => { const [k, v] = [...fields(x[1])][0]; return k === 1 ? String(v) : k === 6 ? zz(v) : v; });
    for (const [k, F] of L) if (k === 2) { const g = Object.fromEntries(fields(F)), t = packed(g[2] || []), p = {};
      for (let i = 0; i < t.length; i += 2) p[keys[t[i]]] = vals[t[i + 1]]; yield {layer: name, id: g[1] || 0, p, ext, g: rings(packed(g[4]))}; }
  }
}
const N13 = 8192, rad = d => d * Math.PI / 180;
const wx = lon => (lon + 180) / 360 * N13, wy = lat => (1 - Math.log(Math.tan(rad(lat)) + 1 / Math.cos(rad(lat))) / Math.PI) / 2 * N13;
const lonlat = (x, y) => [x / N13 * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N13))) * 180 / Math.PI];
async function* tiles(f, z) { const P = open(f), h = await P.getHeader(), n = 2 ** z, k = n / N13;
  for (let x = Math.floor(wx(h.minLon) * k); x <= wx(h.maxLon) * k; x++) for (let y = Math.floor(wy(h.maxLat) * k); y <= wy(h.minLat) * k; y++) {
    const t = await P.getZxy(z, x, y); if (t) yield {x, y, b: Buffer.from(t.data)}; } }

// ---- places
const dist = (a, b) => Math.hypot((a[0] - b[0]) * 111320 * Math.cos(rad((a[1] + b[1]) / 2)), (a[1] - b[1]) * 111200);
const inside = (rs, x, y) => { let c = false; for (const r of rs) for (let i = 0, j = r.length - 1; i < r.length; j = i++)
  if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const vaPolys = VA.type === "Polygon" ? [VA.coordinates] : VA.coordinates, inVA = q => vaPolys.some(p => inside(p, q[0], q[1]));
// a grid of the DWR lines' points (every 20 m) for "which DWR line is within 40 m"
const cell = q => Math.floor(q[0] * 1000) + "," + Math.floor(q[1] * 1000), grid = new Map();
DWR.forEach((r, i) => r.l.forEach(l => { for (let k = 1; k < l.length; k++) { const n = Math.max(1, Math.ceil(dist(l[k - 1], l[k]) / 20));
  for (let s = 0; s <= n; s++) { const q = [0, 1].map(j => l[k - 1][j] + (l[k][j] - l[k - 1][j]) * s / n), c = cell(q); (grid.get(c) || grid.set(c, []).get(c)).push([q, i]); } } }));
const dwrAt = q => { const s = new Set(), X = Math.floor(q[0] * 1000), Y = Math.floor(q[1] * 1000);
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [p, r] of grid.get((X + i) + "," + (Y + j)) || []) if (dist(p, q) <= 40) s.add(r); return [...s]; };

// ---- what DWR's pages say, read by hand on CHECKED (find-trout-build/README.md has the pages)
const PERMIT = {"Mossy Creek": 1, "South River": 1, "Buffalo Creek": 1};      // free landowner permit; other special water needs public land
const CLOSED = [[-79.0308, 38.3582, 250], [-79.0272, 38.3624, 250], [-79.5577, 37.7501, 300],
  [-78.9424, 38.0461, 250], [-78.9359, 38.0396, 250], [-78.9514, 38.0348, 250]];      // posted parts of the permit water, with room
const POINTS = [["Gathright Dam", -79.952969, 37.94965], ["Johnson Springs", -79.971831, 37.914322], ["Smith Bridge", -79.976547, 37.876536],
  ["Indian Draft", -79.988717, 37.868464], ["Petticoat Junction", -79.989192, 37.841947], ["Water Plant", -79.987631, 37.812981]];
const PARK = {"Mossy Creek": ["DWR parking on Kyles Mill Road, by the church", -79.04873, 38.35193], "Buffalo Creek": ["DWR access parking", -79.55613, 37.75055]};

// ---- land: who may walk here. Only land recorded as open counts; a restriction on any overlapping piece wins
const landAt = new Map(), LP = open("land.pmtiles");
async function land(q) {
  const X = wx(q[0]), Y = wy(q[1]), tx = Math.floor(X), ty = Math.floor(Y), k = tx + "," + ty;
  if (!landAt.has(k)) { const t = await LP.getZxy(13, tx, ty), L = [];
    if (t) for (const e of feats(Buffer.from(t.data), ["land"])) { const g = e.g.map(r => r.map(p => [p[0] / e.ext, p[1] / e.ext])), f = g.flat(), p = e.p;
      const flags = (typeof p.g === "string" ? JSON.parse(p.g) : p.g || []).map(i => LAND.g[i][0]), name = LAND.s[p.n] || "", own = LAND.s[p.o] || "";
      const bad = p.a === "XA" || flags.length > 0 || (p.a === "RA" && p.c !== 0);
      // open land held by a public body, or a conservation unit named as a park, preserve or wildlife area: a tract listed under a person's or company's name is not enough
      const ok = p.a === "OA" && !bad && !/easement/i.test(name) && (p.c === 0 || (p.c === 1 && /State Park|Wildlife Management|Natural Area|Preserve|Gorge/.test(name)));
      const walk = ok || (p.a === "RA" && p.c === 0 && !bad);          // "open on foot, rules on use apply": good for the walk in, not for a pick
      L.push({g, ok, bad, walk, name, x0: Math.min(...f.map(v => v[0])), x1: Math.max(...f.map(v => v[0])), y0: Math.min(...f.map(v => v[1])), y1: Math.max(...f.map(v => v[1]))}); }
    landAt.set(k, L); }
  const x = X - tx, y = Y - ty, hit = landAt.get(k).filter(o => x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && inside(o.g, x, y));
  const bad = hit.some(o => o.bad), u = hit.find(o => o.ok);
  return {bad, unit: !bad && u ? u.name || "Public land" : null, walk: !bad && hit.some(o => o.walk)};
}
// one point's reason to be legal: P public land, L landowner permit, A public access point.
// Stocked water on private land, which DWR lists as open October 1 to June 15 by the owners' agreement, is left out: private land is never a pick
async function legal(q, name) {
  const g = await land(q), d = dwrAt(q);
  if (g.unit) return ["P", g.unit, d];
  const base = (name || "").replace(/ \(side channel\)/, "");
  if (d.some(i => DWR[i].d === "SR" && PERMIT[DWR[i].w] && DWR[i].w === base)) return CLOSED.some(c => dist(c, q) <= c[2]) ? null : ["L", base, d];
  if (base === "Jackson River") { const a = POINTS.find(a => dist([a[1], a[2]], q) <= 150); if (a) return ["A", a[0], d]; }
  return null;
}
const decode = s => { let i = 0, a = 0, b = 0, o = []; const n = () => { let r = 0, k = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << k; k += 5; } while (c > 31); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { a += n(); b += n(); o.push([b / 1e5, a / 1e5]); } return o; };
const every = (l, m) => { const o = []; for (let k = 1; k < l.length; k++) { const n = Math.max(1, Math.round(dist(l[k - 1], l[k]) / m)); for (let s = 0; s < n; s++) o.push([0, 1].map(j => l[k - 1][j] + (l[k][j] - l[k - 1][j]) * s / n)); } if (l.length) o.push(l.at(-1)); return o; };
const mins = (s, re) => [...s.matchAll(re)].reduce((t, m) => t + +m[1], 0);

(async () => {
  const I = STREAMS_INDEX, N = I.mi.length, R = new Array(N), falls = [], parking = [];
  for await (const t of tiles("map.pmtiles", 13)) for (const e of feats(t.b, ["streams", "falls", "unmapped", "drops", "parking"])) {
    const w = p => lonlat(t.x + p[0] / e.ext, t.y + p[1] / e.ext), a = e.g[0][0], own = a[0] >= 0 && a[0] < e.ext && a[1] >= 0 && a[1] < e.ext;
    if (e.layer === "streams") { if (e.id >= N) continue; const r = R[e.id] ??= {n: e.p.n ?? null, k: e.p.k, d: e.p.d, id: e.id, g: []};
      for (const l of e.g) r.g.push(l.map(w)); }
    else if (own) (e.layer === "parking" ? parking : falls).push({l: e.layer, ...e.p, ll: w(a)});
  }
  for await (const t of tiles("detail.pmtiles", 12)) { const s = JSON.parse(t.b).s || {}; for (const id in s) if (R[id]) { const g = R[id].g; Object.assign(R[id], s[id]); R[id].gauge = s[id].g; R[id].g = g; } }
  R.forEach((r, i) => { for (const k in I) r[k] = I[k][i]; });
  // a fall to pick a stretch by: mapped waterfalls, and the map's own likely unmapped ones; never a dam, a steep reach or a data error
  const DROP_OK = /^(matches mapped waterfall|unmapped)/, badDrops = falls.filter(f => f.l === "drops" && !DROP_OK.test(f.s));
  const goodFalls = falls.filter(f => (f.l === "falls" && /waterfall|cascade/.test(f.kind)) || (f.l === "unmapped" && f.ic === "possible"))
    .filter(f => f.ic !== "uncheck" && !badDrops.some(b => dist(b.ll, f.ll) < 100));
  const cells = new Map(); goodFalls.forEach(f => { const c = cell(f.ll); (cells.get(c) || cells.set(c, []).get(c)).push(f); });
  const fallNear = q => { let b = null; const X = Math.floor(q[0] * 1000), Y = Math.floor(q[1] * 1000); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const f of cells.get((X + i) + "," + (Y + j)) || []) if (dist(f.ll, q) < 30 && (!b || dist(f.ll, q) < dist(b.ll, q))) b = f; return b; };

  // dated public records on each creek, by stretch: how well known it is
  const creek = r => r.n ? r.n + "|" + r.k + "|" + r.d : "#" + r.id, reports = {};
  for (const r of R) if (/[A-Z]\d{4}/.test(r.sp || "")) reports[creek(r)] = (reports[creek(r)] || 0) + 1;
  // the trout a state listing, survey or stocking plan names on this very stretch: b, n (brown), r. A sighting is never enough, nor is a stocking told by creek only
  const LETTER = {brook: "b", brown: "n", rainbow: "r", bkt: "b", bnt: "n", rbt: "r"};
  const named = tr => { const o = new Set(); for (const t of String(tr || "").split(" · ")) if (/^Wild trout stream|fish sample|trout stocking plan/.test(t))
    for (const m of t.matchAll(/brook|brown|rainbow|BKT|BNT|RBT/gi)) o.add(LETTER[m[0].toLowerCase()]); return [...o].sort().join(""); };

  const out = [], why = {}, no = k => { why[k] = (why[k] || 0) + 1; }, H = troutCal.now(); let miVA = 0, miLegal = {P: 0, L: 0, A: 0};
  for (const r of R) {
    if (!inVA([r.x, r.y])) continue;
    miVA += r.mi;
    // legal runs along the reach. shortcut: a reach cut by a map tile edge is looked at in two parts, join them if stretches at edges matter
    const runs = [];
    for (const line of r.g) { let cur = null; const pts = every(line, 20);
      for (let i = 0; i < pts.length; i++) { const f = await legal(pts[i], r.n);
        if (f && cur && cur.c === f[0] && cur.u === f[1]) cur.p.push(pts[i]); else { cur = f ? {c: f[0], u: f[1], p: [pts[i]]} : null; if (cur) runs.push(cur); }
        if (f) f[2].forEach(d => (cur.d ??= new Set()).add(d)); } }
    const len = u => { let m = 0; for (let i = 1; i < u.p.length; i++) m += dist(u.p[i - 1], u.p[i]); return m; };
    const good = runs.map(u => ({...u, m: len(u)})).filter(u => u.m >= 90);
    if (!good.length) { no("no legal stretch of 100 yards"); continue; }
    const cl = "PLA".split("").find(c => good.some(u => u.c === c)), legalMi = good.filter(u => u.c === cl).reduce((t, u) => t + u.m, 0) / 1609.34;
    miLegal[cl] += legalMi;
    const row = {id: r.id, n: r.n || r.pu || "Unnamed creek", d: r.d, c: cl, mi: +legalMi.toFixed(2), fs: r.fs, ss: r.ss, sp: r.sp || "", spn: r.spn || "", yr: /year-round/.test(r.fl) ? 1 : 0, route: 0};
    // ---- the way in
    const acc = r.acc || "", bikeMi = mins(((r.rt || {}).text || "").replace(/bike (\d+(?:\.\d+)?) mi/g, (m, v) => `bk ${Math.round(v * 100)}`), /bk (\d+)/g) / 100;
    row.dr = +(/^Drive (\d+) min/.exec(acc) || [])[1] || (/^Drive 0 min/.test(acc) ? 0 : null);
    const legs = ((r.rt || {}).runs || []).map(l => ({k: l.k, l: decode(l.g)})), off = legs.length ? legs[0].l[0] : null, park = legs.length ? legs.at(-1).l.at(-1) : null;
    let priv = 0, side = 0;
    for (const l of legs) for (const q of every(l.l, 20)) { if (l.k < 2 && side > 2000) continue; const f = await land(q);
      if (f.walk || await legal(q, r.n)) continue; if (l.k >= 2) priv += 20; else side += 20; }
    const own = cl === "L" ? PARK[good[0].u] : cl === "A" ? (a => [`${a[0]} public access`, a[1], a[2]])(POINTS.find(a => a[0] === good.find(u => u.c === "A").u)) : null;
    let runs2 = good.filter(u => u.c === cl), start = off || (own && [own[1], own[2]]), walk0 = mins(acc.replace(/\(⚠.*?\)/g, ""), /(?:hike|walk the bike) (\d+) min/g) + bikeMi * 20;
    let stop = null;
    if (own) { start = [own[1], own[2]]; walk0 = 0; }
    else if (row.dr === null) stop = "no drive time";
    else if (/closed or private in OpenStreetMap/.test(acc)) stop = "road may be private";
    else if (/Blue Ridge Parkway, milepost/.test(acc)) stop = "Parkway closed";
    // the creek card's own land check (creek_facts.js: no open bank, or the walk in crosses other land) must agree
    else if (cl === "P" && (CREEK_FACTS.acc.charCodeAt(r.id * 3) === 48 || (CREEK_FACTS.acc.charCodeAt(r.id * 3 + 2) - 48) & 1)) stop = "the creek card says permission is needed";
    else if (cl === "L") stop = "no confirmed parking for the permit water";
    else if (priv > 40) stop = "walk in crosses land not shown as public";
    else if (side > 100) stop = "road or trail in crosses land not shown as public";
    const near = (u, q) => u.p.reduce((b, p, i) => { const d = dist(p, q); return d < b[0] ? [d, i] : b; }, [1e9, 0]);
    if (!stop && !own && off) { runs2 = runs2.filter(u => near(u, off)[0] <= 60); if (!runs2.length) stop = "the way in reaches the creek outside the legal part"; }
    // the way in is only a road beside the creek: a mapped place to park must be by the legal part
    let lot = null;
    const lots = q => parking.filter(p => Math.abs(p.ll[1] - q[1]) < .004 && dist(p.ll, q) <= 150);
    if (!stop && !own && !off) { for (const u of runs2) for (let i = 0; i < u.p.length && !lot; i += 5) { const p = lots(u.p[i])[0]; if (p) { lot = p; runs2 = [u]; start = p.ll; } } if (!lot) stop = "no mapped parking beside the legal part"; }
    if (!stop) {
      if (own) runs2.sort((a, b) => near(a, start)[0] - near(b, start)[0]);
      const u = runs2[0]; let at = near(u, start)[1], fall = null;
      u.p.forEach((q, i) => { const f = fallNear(q); if (f && !fall) { fall = f; fall._i = i; } });
      const step = u.m / (u.p.length - 1), half = Math.round(115 / step), a0 = at;
      let mid = fall ? fall._i : at; mid = Math.max(Math.min(mid, u.p.length - 1 - half), Math.min(half, u.p.length - 1));
      const lo = Math.max(0, mid - half), hi = Math.min(u.p.length - 1, mid + half), seg = u.p.slice(lo, hi + 1);
      const along = Math.max(0, lo - a0, a0 - hi) * step, first = own ? dist(start, u.p[a0]) : 0;
      row.route = 1; row.u = u.u; row.w = Math.round(walk0 + (first * 1.3 + along) / 60);       // 60 m a minute along a creek
      row.l = seg.filter((q, i) => i % 3 === 0 || i === seg.length - 1).map(q => q.map(v => +v.toFixed(5))); row.yd = Math.round((hi - lo) * step * 1.0936);
      row.dw = [...(u.d || [])];
      if (fall) row.f = [fall.name || fall.lb?.split("\n")[0] || "Unmapped drop", fall.l === "falls" ? 1 : 0, Math.round((fall.hm || 0) * 3.28084) || null];
      // directions end only at a mapped lot, trailhead or access point, or where the route starts on open public land
      const end = own ? [own[1], own[2]] : lot ? lot.ll : park, pl = own ? {n: own[0]} : lot || lots(park).sort((a, b) => dist(a.ll, park) - dist(b.ll, park)).find(p => dist(p.ll, park) <= 100);
      const pub = !pl && (await land(end)).unit;
      if (pl || pub) row.pk = [pl ? pl.n || "A mapped parking area" : `Roadside in ${pub}`, +end[1].toFixed(5), +end[0].toFixed(5), pl ? 1 : 0];
      row.side = side;
    } else { no(stop); row.no = stop; }
    if (row.route) {
      const cal = troutCal.calendar({...r, sp: r.sp, x: r.x, y: r.y});
      if (cal) { row.T = cal.map(c => Math.round(c.T * 1.8 + 32)); row.S = cal.map(c => c.score); }
      row.eg = troutCal.spawn({...r}).map(s => [s[0], s[1], s[3]]);
      row.wl = r.wl; row.pv = named(r.tr); row.rp = reports[creek(r)] || 0;
      if (r.ss != null || r.st || /stocking plan|stocked it/.test(r.tr || "")) row.sk = 1;
      if (BROWN.b[r.id]) row.bb = BROWN.b[r.id]; if (BROWN.q[r.id]) row.bq = BROWN.q[r.id];      // big brown, big rainbow: [score, R resident or S seasonal, why it comes, confidence]
      if (r.gauge) row.g = r.gauge; else if (BROWN.g[r.id]) row.pg = BROWN.g[r.id]; if (/ w( |$)/.test(r.fx)) row.tw = 1; row.q = r.q; row.a = r.a; if (r.bd) row.bd = r.bd;
    }
    out.push(row);
  }
  // ---- checks: the build stops if any of these fails
  const ok = out.filter(r => r.route), nearPt = (q, m) => ok.filter(r => r.l.some(p => dist(p, q) < m));
  assert.equal(nearPt([-79.6231, 37.6801], 700).length, 0, "South Buffalo Creek there is not public");
  for (const c of CLOSED) assert(!ok.some(r => r.c === "L" && r.l.some(p => dist(p, c) < c[2] - 1)), "a posted part of the permit water");
  for (const r of ok) { assert(r.yd >= 95 && r.yd <= 300, "length " + r.yd); assert(r.u, "a pick needs its reason"); }
  for (const r of ok) if (r.f) assert(!badDrops.some(b => dist(b.ll, r.l[Math.floor(r.l.length / 2)]) < 40), "artifact or dam " + r.n);
  if (!ok.some(r => r.bb)) console.warn("no big-trout scores: run brown.js, then this again");
  assert(["Mossy Creek", "Buffalo Creek"].every(n => ok.some(r => r.n === n && r.c === "L")), "permit water missing");

  const used = [...new Set(ok.flatMap(r => r.dw))], regs = {}; used.forEach(i => regs[i] = {w: DWR[i].w, d: DWR[i].d, n: DWR[i].n, nf: DWR[i].nf ? 1 : 0});
  const total = I.mi.reduce((a, b) => a + b, 0), data = {checked: CHECKED, built: new Date().toISOString().slice(0, 10), mi: Math.round(total), va: Math.round(miVA), legal: Math.round(out.reduce((t, r) => t + r.mi, 0)), regs, rows: ok};
  const js = "window.FIND=" + JSON.stringify(data) + ";\n";
  fs.writeFileSync(path.join(MAP, "find_data.js.gz"), zlib.gzipSync(js, {level: 9}));
  console.log("map mi", total.toFixed(0), "VA", miVA.toFixed(0), "legal mi", miLegal, "reaches", out.length, "with a legal way in", ok.length, Object.entries(ok.reduce((c, r) => (c[r.c] = (c[r.c] || 0) + 1, c), {})));
  console.log(why, "bytes", js.length, fs.statSync(path.join(MAP, "find_data.js.gz")).size, "falls", ok.filter(r => r.f).length, "no directions", ok.filter(r => !r.pk).length, "no calendar", ok.filter(r => !r.T).length);
})().catch(e => { console.error(e); process.exit(1); });
