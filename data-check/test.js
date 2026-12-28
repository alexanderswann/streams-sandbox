// Proves the check: breaks a copy of each file, one way at a time, and expects check.js to stop with a message that names the file.
// Run: node data-check/test.js   (about a minute; the real files are only read)
const fs = require("fs"), os = require("os"), path = require("path"), zlib = require("zlib"), cp = require("child_process");
const MAP = path.join(__dirname, "../docs/lexington_va"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "map-check-")), gz = t => zlib.gzipSync(t, {level: 1}), txt = f => zlib.gunzipSync(fs.readFileSync(path.join(MAP, f))).toString();
const run = d => new Promise(ok => cp.execFile(process.execPath, [path.join(__dirname, "check.js")], {env: {...process.env, CHECK_BROKEN: d}}, (e, out) => ok([e ? e.code : 0, out])));
// a data file "window.X = {...};" with fn done to its object
const edit = (f, fn) => () => { const t = txt(f), i = t.indexOf("{"), j = t.lastIndexOf("}") + 1, o = JSON.parse(t.slice(i, j)); return [f, gz(t.slice(0, i) + JSON.stringify(fn(o) || o) + t.slice(j))]; };
const shift = s => s.slice(1) + s[0], up = l => { l[0] = (l[0] || 0) + 1; };
const F = "creek_facts.js.gz", H = "creek_history.js.gz", L = "creek_labels.js.gz", B = "big_trout_data.js.gz", Q = "find_data.js.gz", X = "index.js.gz", N = "names.js.gz", W = "wild trout scores";
const CASES = [
  // made for another build: every number is one off
  ["another build", F, edit(F, o => { for (const k of ["type", "conf", "also", "lime"]) o[k] = shift(o[k]); })], ["another build", H, edit(H, o => { o.stock.forEach(x => { up(x[4]); up(x[5]); }); })],
  ["another build", L, edit(L, o => { o.w = shift(o.w); o.s = shift(o.s); })], ["another build", B, edit(B, o => { o.rows.forEach(r => { r.id++; }); })], ["another build", Q, edit(Q, o => { o.rows.forEach(r => { r.id++; }); })],
  ["another build", W, edit(X, o => { for (const k of ["fs", "wl", "w3", "sB", "sN", "sR"]) o[k].push(o[k].shift()); })],
  // stretches missing, or numbers the map doesn't have
  ["missing creeks", F, edit(F, o => { o.type = o.type.slice(0, -500); })], ["missing creeks", H, edit(H, o => { o.reach[99999999] = [0, 0]; })], ["missing creeks", L, edit(L, o => { o.w = o.w.slice(0, -500); })],
  ["missing creeks", B, edit(B, o => { o.rows[0].id = 99999999; })], ["missing creeks", Q, edit(Q, o => { o.rows[0].id = 99999999; })], ["missing creeks", W, edit(X, o => { o.sN.length -= 500; })],
  // counts that don't add up
  ["wrong count", F, edit(F, o => { o.acc += "0"; })], ["wrong count", H, edit(H, o => { o.stock[0][2][9]++; })], ["wrong count", L, edit(L, o => { o.s += "0"; })], ["wrong count", B, edit(B, o => { o.rows.length = 40; })],
  ["wrong count", Q, edit(Q, o => { o.mi += 100; })], ["wrong count", W, edit(N, o => { o.e.find(e => e[10] && e[10][0])[10][0][0]++; })],
  // one fact changed by hand, and a file that came through empty
  ["quiet change", F, edit(F, o => { o.built = "2020-01-01"; })], ["empty file", L, () => [L, Buffer.alloc(0)]],
  // map.pmtiles changed and the light tiles forgotten
  ["light tiles forgotten", "map_lo.pmtiles", () => ["map.pmtiles", Buffer.concat([fs.readFileSync(path.join(MAP, "map.pmtiles")), Buffer.from("x")])]],
  // the map itself rebuilt with other stretches: every add-on must say so
  ["map rebuilt", null, edit(X, o => { o.mi[5] += 1; })]];
const only = process.argv[2];      // node data-check/test.js map_lo   runs the cases of one file
(async () => {
  let no = 0; if (only) CASES.splice(0, CASES.length, ...CASES.filter(c => String(c[1]).includes(only))); const [c0, o0] = await run(""); console.log(c0 ? "FAIL the real files don't pass:\n" + o0 : "ok   the real files pass"); no += !!c0;
  const one = async ([what, f, make], n) => { const d = path.join(tmp, String(n)); fs.mkdirSync(d); const [g, b] = make();
    fs.writeFileSync(path.join(d, g), b);
    const [code, out] = await run(d), l = out.split("\n").filter(x => x.startsWith("- ") && (!f || x.startsWith("- " + f))), good = code === 1 && (f ? l.length : [F, H, L, B, Q, W].every(k => out.includes(`- ${k}: was made for another build`)));
    if (!good) no++; console.log(`${good ? "ok  " : "FAIL"} ${what}, ${f || "the map"}: ${(l[0] || out.split("\n")[1] || out).slice(2, 230)}`); };
  for (let i = 0; i < CASES.length; i += 4) await Promise.all(CASES.slice(i, i + 4).map((c, k) => one(c, i + k)));
  fs.rmSync(tmp, {recursive: true}); console.log(no ? no + " FAILED" : `all ${CASES.length} broken copies were caught`); process.exitCode = no ? 1 : 0;
})();
