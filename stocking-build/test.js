// node stocking-build/test.js: the stocking words name the county, and no stretch gets the count of another creek with the same name
const A = require("assert"), z = require("zlib"), fs = require("fs"), W = Object.values(JSON.parse(z.gunzipSync(fs.readFileSync(__dirname + "/words.json.gz")))).map(w => w[0] || "");
const LIST = require("./lists.json"), all = W.flatMap(t => t.split(" · ")).filter(t => /^VA DWR stocked it/.test(t)), n = {};
for (const t of all) { const m = /(\d+)x in 2026.*?: (.*?, (?:City of )?[^,·(]*?(?:County|City of \w+|))(?: \(|$)/.exec(t); A(m, "no county: " + t); (n[m[2]] ??= new Set()).add(m[1]); }
// one water may have two sections, each with its own category (Back Creek, Bath): then each has its own count
const cats = Object.fromEntries(LIST.va.map(r => [`${r[2]}, ${r[1]}`, new Set()])); for (const r of LIST.va) cats[`${r[2]}, ${r[1]}`].add(r[3]);
for (const k in n) if (n[k].size > 1) A(cats[k] && cats[k].size >= n[k].size, "two counts for " + k);
const times = (county, water) => LIST.va.filter(r => r[0] > 2026e4 && r[1] === county && r[2] === water).length;
for (const c of ["Rockbridge", "Greene"]) A.deepEqual([...n[`South River, ${c} County`]], [String(times(c + " County", "South River"))]);      // two of the South Rivers
A(W.some(t => /maps this as stocked water; how often in 2026 is unknown/.test(t)));
console.log("ok,", Object.keys(n).length, "Virginia waters, one count for each section");
