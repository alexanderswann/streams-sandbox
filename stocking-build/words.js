// The words that change -> words.json.gz, {i: [tr, st, off]}. wild-score-build/build.js and apply.js read it.
// Usage: node --max-old-space-size=7000 stocking-build/words.js <data folder>    (R.json.gz, as for the wild scores)
const fs = require("fs"), z = require("zlib"), path = require("path"), assert = require("assert");
const MAP = path.join(__dirname, "../docs/lexington_va/detail.pmtiles"), b = fs.readFileSync(MAP), u = n => Number(b.readBigUInt64LE(n));
assert(u(48) === 0, "leaf directories");
// the words the map has now, from the detail tiles: every gzip member after the directory is one tile
const root = z.gunzipSync(b.subarray(u(8), u(8) + u(16))), p = {i: 0}, rv = () => { let r = 0, m = 1; for (;;) { const c = root[p.i++]; r += (c & 127) * m; if (c < 128) return r; m *= 128; } };
const n = rv(), rd = () => Array.from({length: n}, rv); rd(); rd(); const ln = rd(), of = rd(), TR = [], ST = []; let o = 0;
for (let i = 0; i < n; i++) { const s = of[i] === 0 ? o : of[i] - 1; o = s + ln[i]; const j = JSON.parse(z.gunzipSync(b.subarray(u(56) + s, u(56) + o))); for (const k in j.s) { TR[k] = j.s[k].tr; ST[k] = j.s[k].st; } }
const m = require("./match.js"), {out} = require("./text.js")(m, m.R.map((_, i) => TR[i]), m.R.map((_, i) => ST[i]));
const f = path.join(__dirname, "words.json.gz"), had = fs.existsSync(f) ? JSON.parse(z.gunzipSync(fs.readFileSync(f))) : {};
for (const x of out) had[x.i] = [x.tr, x.st, x.off || (had[x.i] || [])[2] ? 1 : 0];
fs.writeFileSync(f, z.gzipSync(JSON.stringify(had), {level: 9})); console.log("stretches whose words change:", out.length, "in the file:", Object.keys(had).length, "no longer stocked:", Object.values(had).filter(x => x[2]).length);
