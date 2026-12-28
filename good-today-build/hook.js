// Puts "Good today?" on the creek card of both pages and in the list's Sort. Run once: node good-today-build/hook.js <map folder>
// It stops without writing anything where the pages or results.js have changed around the places it edits.
const fs = require("fs"), path = require("path"), dir = process.argv[2];
const PAGE = [
  ['<script src="explore.js"></script>', '<script src="explore.js"></script>\n<script src="good_today.js"></script>'],
  // on the card, under the gauge's own numbers; with no gauge it says so in place of the card's line
  ['<p><b>Flow and water today:</b> unknown. No gauge reading here. Look before you wade.</p>', ""],
  ["} else pp.prepend(hd, say, facts, way, now0, law,", "} else pp.prepend(hd, say, facts, way, now0, goodToday.box(p), law,"],
], LIST = [
  // the stretches with a gauge, in this one sort only
  ["function creeks(E, I, F, B, C) {", "function creeks(E, I, F, B, C, G) {"],
  ["    out.forEach(k => k.c.forEach(c => {\n      const p = I[c.id]", "    (G || []).forEach(([g, id, x, y, n]) => { if (!I[id]) return; const had = byId.has(id); put({id, n}, [x, y]); const c = byId.get(id); c.g = g; if (!had) c.only = true; });\n    out.forEach(k => k.c.forEach(c => {\n      const p = I[c.id]"],
  ['close = sort === "close", order = (x, y) => close ?', 'close = sort === "close", today = sort === "today", order = (x, y) => today && y.a.rank - x.a.rank || (close ?'],
  ["y.o - x.o || y.v - x.v || x.d - y.d || x.c.id - y.c.id;", "y.o - x.o || y.v - x.v || x.d - y.d || x.c.id - y.c.id);"],
  ['s.kind !== "hidden" && sort !== "big") return;', 's.kind !== "hidden" && sort !== "big" && !today) return;'],
  ["        const x = fit(c, s, sort, t); if (!x) return;", "        if (today ? !c.g : c.only) return;\n        const x = fit(c, s, sort, t); if (!x) return;\n        if (today) x.a = t.today(c.g);"],
  ["penalty: T().penalty});", "penalty: T().penalty, today: goodToday.of});"],
  ['["close", "Closest"]]', '["close", "Closest"], ["today", "Good today"]]'],
  ['<small>${esc(reason(x, s))}</small>', '<small${sort === "today" ? ` style="white-space:normal"` : ""}>${esc(reason(x, s))}</small>'],      // the reading's time is never cut off
  ["    if (warm(x.c)) return", '    if (sort === "today") return `${x.a.t}: ${x.a.read || "no reading"}`;\n    if (warm(x.c)) return'],
  ['${esc(scoreName(s))}. Check access before you go.</p>` : "")', '${esc(scoreName(s))}. Check access before you go.</p>` : "") + (sort === "today" ? `<p>By the flow and water temperature now, not by score. Only creeks with their own live gauge are listed. For every other creek, today is unknown.</p>` : "")'],
  ["window.BIG, window.CREEK_FACTS); memo", "window.BIG, window.CREEK_FACTS, goodToday.at); memo"],
  ["const plain = (x, s) => fishy() && ", "const plain = (x, s) => fishy() && sort !== \"today\" && "],      // its reading is always shown
  ["sort=(big|close)/", "sort=(big|close|today)/"],
  ["  function build() {", '  const gauges = () => { if (sort === "today") goodToday.load(goodToday.at.map(a => a[0])).then(fishList.redraw, fishList.redraw); };\n  function build() {'],
  ["{ sort = mapUI.state.sort; soon();", "{ sort = mapUI.state.sort; soon(); gauges();"],
  ["mapUI.setState({sort: sort = by[1]});", "{ mapUI.setState({sort: sort = by[1]}); gauges(); }"],
];
const files = [["stream_map.html", PAGE], ["stream_map_3d.html", PAGE], ["results.js", LIST]].map(([f, edits]) => {
  const at = path.join(dir, f); let s = fs.readFileSync(at, "utf8");
  if (/good_today\.js|goodToday/.test(s)) throw new Error(f + " has it already");
  const eol = t => s.includes("\r\n") ? t.replace(/\n/g, "\r\n") : t;
  for (const [a, b] of edits.map(e => e.map(eol))) { if (s.split(a).length !== 2) throw new Error(f + ": expected once: " + a); s = s.replace(a, () => b); }
  return [at, s];
});
files.forEach(([at, s]) => fs.writeFileSync(at, s)); console.log("ok");
