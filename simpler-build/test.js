// node simpler-build/test.js: a creek tile that gets no answer is asked for twice, and an answer on its way is never cut off
const assert = require("assert"), fs = require("fs"), path = require("path");
const src = p => /window\.streamsNet = \(function \(\) \{[\s\S]*?\n\}\)\(\);/.exec(fs.readFileSync(path.join(__dirname, "../docs/lexington_va", p), "utf8"))[0];
assert.equal(src("stream_map.html"), src("stream_map_3d.html"));      // the 2D and 3D pages alike
function net(answers) {      // answers: ms until each request in turn is answered (0: never), and its status
  const asked = [], w = {fetch: (u, o) => { const [ms, status = 206] = answers[asked.length] || [1], a = {t: Date.now(), o, cut: false}; asked.push(a);
    return new Promise((ok, no) => { o.signal.addEventListener("abort", () => { a.cut = true; no(new DOMException("x", "AbortError")); }); if (ms) setTimeout(() => ok(new Response("tile " + asked.indexOf(a), {status})), ms); }); }};
  new Function("window", "document", "navigator", src("stream_map.html"))(w, {dispatchEvent() {}}, {onLine: true});
  return {asked, get: () => w.fetch("map.pmtiles", {headers: {range: "bytes=0-9"}}).then(r => r.text())};
}
(async () => {
  const quick = net([[20]]), stuck = net([[0], [20]]), slow = net([[1700], [3000]]), bad = net([[20, 503], [20]]);
  const t = Date.now(), [a, b, c, d] = await Promise.all([quick, stuck, slow, bad].map(async n => [await n.get(), Date.now() - t]));
  assert.deepEqual([a[0], quick.asked.length], ["tile 0", 1]);
  assert.equal(b[0], "tile 1"); assert(b[1] < 2500 && stuck.asked[0].cut);
  assert.equal(stuck.asked[1].o.cache, "no-store");
  assert.deepEqual([c[0], slow.asked[0].cut, slow.asked[1].cut], ["tile 0", false, true]);      // the first one answered after all
  assert.deepEqual([d[0], bad.asked.length], ["tile 1", 2]);      // a server error is still asked again
  console.log("ok");
})();
// the one state (map_state.js): names go to the filter's own fields, the rest to the page
const {split} = require("../docs/lexington_va/map_state.js");
assert.deepEqual(split({panel: "layers", fish: "brown", drive: "60", access: "public"}), [{panel: "layers"}, {sp: "brown", kd: "", rec: false, dr: 60, pa: 1}]);
assert.deepEqual(split({filters: {cf: "c"}, fish: ""}), [{}, {cf: "c", sp: "", kd: "", rec: false}]);
assert.throws(() => split({fsh: "brown"}));
