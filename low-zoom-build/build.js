// Builds docs/lexington_va/map_lo.pmtiles: map.pmtiles' zoomed-out tiles (z5-10) without the creeks the page hides there
// (stream_map.html CREEK_ZOOM). map.pmtiles is only read. Run after every change to map.pmtiles, and commit both:
//   node low-zoom-build/build.js          builds the file, then checks it
//   node low-zoom-build/build.js check    only checks it: it fails when map.pmtiles has changed since
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto"), assert = require("assert");
const ROOT = path.join(__dirname, ".."), MAP = path.join(ROOT, "docs/lexington_va"), OUT = path.join(MAP, "map_lo.pmtiles");
const pmtiles = new Function(fs.readFileSync(path.join(ROOT, "docs/lib/pmtiles-4.3.0/pmtiles.js"), "utf8") + "\n;return pmtiles")();
const KM2 = 2.58999, Z1 = 10;
// The smallest watershed (sq mi) the page draws just before the next zoom's tiles take over, from the page itself
const page = fs.readFileSync(path.join(MAP, "stream_map.html"), "utf8");
const CREEK_ZOOM = JSON.parse(/const CREEK_ZOOM = (.*);/.exec(page)[1]);
const least = z => Math.min(...CREEK_ZOOM.filter(([from]) => from < z + 1).map(c => c[1]));
const keep = (layer, z, p) => layer === "streams" ? p.a / 100 >= least(z) * KM2 - 0.02 : layer === "streams-lo" ? p.o >= 5 : true;

const open = f => { const fd = fs.openSync(f);
  return new pmtiles.PMTiles({getKey: () => f, getBytes: async (o, l) => { const b = Buffer.alloc(l), n = fs.readSync(fd, b, 0, l, o); return {data: new Uint8Array(b.subarray(0, n)).slice().buffer}; }}); };
// ---- protobuf: the few parts a vector tile needs
const vint = v => { const o = []; do { const c = v % 128; v = Math.floor(v / 128); o.push(v ? c + 128 : c); } while (v); return Buffer.from(o); };
const bytes = (f, b) => Buffer.concat([vint(f * 8 + 2), vint(b.length), b]);
function* fields(b) {                                           // [field, value, the field as it was]
  let i = 0; const rd = () => { let v = 0, m = 1, c; do { c = b[i++]; v += (c & 127) * m; m *= 128; } while (c > 127); return v; };
  while (i < b.length) { const at = i, t = rd(), w = t & 7; let v;
    if (w === 0) v = rd(); else if (w === 1) { v = b.subarray(i, i += 8); } else if (w === 5) { v = b.subarray(i, i += 4); } else { const l = rd(); v = b.subarray(i, i += l); }
    yield [t >> 3, v, b.subarray(at, i), w]; }
}
const packed = b => { const o = []; let v = 0, m = 1; for (const c of b) { v += (c & 127) * m; m *= 128; if (c < 128) { o.push(v); v = 0; m = 1; } } return o; };
const number = raw => { const [f, v] = [...fields(raw)][0]; assert(f > 1, "a number was expected"); return f === 2 ? v.readFloatLE(0) : f === 3 ? v.readDoubleLE(0) : f === 6 ? (v % 2 ? -(v + 1) / 2 : v / 2) : v; };

// one layer with only the features that pass, and only the keys and values they use
function thin(layer, z, count) {
  const F = [...fields(layer)], name = String(F.find(f => f[0] === 1)[1]);
  if (name !== "streams" && name !== "streams-lo") return layer;
  const keys = F.filter(f => f[0] === 3).map(f => String(f[1])), vals = F.filter(f => f[0] === 4).map(f => f[1]);
  const K = new Map(), V = new Map(), at = (m, i) => { if (!m.has(i)) m.set(i, m.size); return m.get(i); }, out = [];
  for (const [f, feat] of F) if (f === 2) {
    const parts = [...fields(feat)], tags = packed((parts.find(q => q[0] === 2) || [0, []])[1]), p = {};
    for (let i = 0; i < tags.length; i += 2) if (keys[tags[i]] === "a" || keys[tags[i]] === "o") p[keys[tags[i]]] = number(vals[tags[i + 1]]);
    count.all++;
    if (!keep(name, z, p)) continue;
    count.kept++;
    const t = Buffer.concat(tags.map((v, i) => vint(at(i % 2 ? V : K, v))));
    out.push(bytes(2, Buffer.concat(parts.map(q => q[0] === 2 ? bytes(2, t) : q[2]))));
  }
  if (!out.length) return null;
  return Buffer.concat([...F.filter(f => ![2, 3, 4].includes(f[0])).map(f => f[2]), ...out,
    ...[...K.keys()].map(i => bytes(3, Buffer.from(keys[i]))), ...[...V.keys()].map(i => bytes(4, vals[i]))]);
}

const sha = f => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex").slice(0, 16);
const cells = function* (h) { for (let z = h.minZoom; z <= Z1; z++) for (let x = 0; x < 2 ** z; x++) for (let y = 0; y < 2 ** z; y++) yield [z, x, y]; };
async function build() {
  const P = open(path.join(MAP, "map.pmtiles")), h = await P.getHeader(), tiles = [];
  assert(h.tileCompression === 2 && h.minZoom === 5, "map.pmtiles isn't as this script knows it");
  for (const [z, x, y] of cells(h)) {
    const t = await P.getZxy(z, x, y); if (!t) continue;
    const c = {all: 0, kept: 0}, b = Buffer.concat([...fields(Buffer.from(t.data))].map(([f, l]) => { assert(f === 3); return thin(l, z, c); }).filter(Boolean).map(l => bytes(3, l)));
    tiles.push({id: pmtiles.zxyToTileId(z, x, y), b: zlib.gzipSync(b, {level: 9})});
  }
  tiles.sort((a, b) => a.id - b.id);
  // a PMTiles v3 file: header, one directory (few tiles), metadata, no leaves, the tiles in order
  let last = 0; const n = tiles.length;
  const dir = zlib.gzipSync(Buffer.concat([vint(n), ...tiles.map(t => { const d = t.id - last; last = t.id; return vint(d); }), ...tiles.map(() => vint(1)),
    ...tiles.map(t => vint(t.b.length)), ...tiles.map((t, i) => vint(i ? 0 : 1))]));
  assert(dir.length < 16384 - 127, "too many tiles for one directory");
  const meta = zlib.gzipSync(JSON.stringify({name: "map_lo", from: sha(path.join(MAP, "map.pmtiles")), creeks: CREEK_ZOOM}));
  const H = Buffer.alloc(127), size = tiles.reduce((s, t) => s + t.b.length, 0), u64 = (v, at) => H.writeBigUInt64LE(BigInt(v), at), dm = 127 + dir.length + meta.length;
  H.write("PMTiles", 0); H[7] = 3;
  [127, dir.length, 127 + dir.length, meta.length, dm, 0, dm, size, n, n, n].forEach((v, i) => u64(v, 8 + i * 8));
  H[96] = 1; H[97] = 2; H[98] = 2; H[99] = 1; H[100] = h.minZoom; H[101] = Z1;
  [h.minLon, h.minLat, h.maxLon, h.maxLat].forEach((v, i) => H.writeInt32LE(Math.round(v * 1e7), 102 + i * 4));
  H[118] = Math.min(h.centerZoom, Z1); H.writeInt32LE(Math.round(h.centerLon * 1e7), 119); H.writeInt32LE(Math.round(h.centerLat * 1e7), 123);
  fs.writeFileSync(OUT, Buffer.concat([H, dir, meta, ...tiles.map(t => t.b)]));
}

// every tile there, every creek that should show there with the same properties and shape, no creek that shouldn't
async function check() {
  const A = open(path.join(MAP, "map.pmtiles")), B = open(OUT), h = await A.getHeader(), m = await B.getMetadata();
  assert.strictEqual(m.from, sha(path.join(MAP, "map.pmtiles")), "map.pmtiles has changed: run node low-zoom-build/build.js");
  assert.deepStrictEqual(m.creeks, CREEK_ZOOM, "the page's CREEK_ZOOM has changed: run node low-zoom-build/build.js");
  const read = (data, z, all) => { const o = {};
    for (const [, l] of fields(Buffer.from(data))) { const F = [...fields(l)], nm = String(F.find(f => f[0] === 1)[1]), ks = F.filter(f => f[0] === 3).map(f => String(f[1])), vs = F.filter(f => f[0] === 4).map(f => f[1]);
      const list = F.filter(f => f[0] === 2).map(([, b]) => { const q = [...fields(b)], t = packed((q.find(e => e[0] === 2) || [0, []])[1]), p = {}, id = {};
        for (let i = 0; i < t.length; i += 2) { p[ks[t[i]]] = vs[t[i + 1]].toString("hex"); if (/^[ao]$/.test(ks[t[i]])) id[ks[t[i]]] = number(vs[t[i + 1]]); }
        return !all || keep(nm, z, id) ? JSON.stringify([p, q.filter(e => e[0] !== 2).map(e => e[2].toString("hex"))]) : null; }).filter(Boolean);
      if (list.length) o[nm] = list; }
    return o; };
  let n = 0; const zb = {};
  for (const [z, x, y] of cells(h)) { const a = await A.getZxy(z, x, y), b = await B.getZxy(z, x, y); assert.strictEqual(!!a, !!b, `${z}/${x}/${y}`); if (!a) continue;
    assert.deepStrictEqual(read(b.data, z, false), read(a.data, z, true), `${z}/${x}/${y}`); n++;
    const q = zb[z] = zb[z] || [0, 0]; q[0] += zlib.gzipSync(Buffer.from(a.data)).length; q[1] += zlib.gzipSync(Buffer.from(b.data)).length; }
  console.log("ok,", n, "tiles,", fs.statSync(OUT).size, "bytes; KB by zoom, before and after:", Object.entries(zb).map(([z, q]) => `z${z} ${q.map(v => Math.round(v / 1024)).join(" > ")}`).join(", "));
}
(async () => { if (process.argv[2] !== "check") await build(); await check(); })().catch(e => { console.error(String(e.message).slice(0, 600)); process.exit(1); });
