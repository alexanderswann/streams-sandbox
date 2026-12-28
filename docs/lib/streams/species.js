// Wild brook, brown and rainbow trout, each with its own score and label (wild-score-build/ makes them).
//   A reach carries sB sN sR (0 to 100, none: not enough data), w3 (their labels, one letter each in that order),
//   fs and wl (the highest of the three and its label), dm (drive, minutes) and pa (1: some public bank or access site).
//   wildSp.pick()        the species chosen in the filter ("B", "N", "R"), "" for none or on the stocked score
//   wildSp.val / lab     a reach's score and label letter, for the chosen species or the highest
//   wildSp.words(p)      "Wild brook · 82 (Confirmed)"
//   wildSp.rows(p)       the creek card's three rows, from the detail record (wild-score-build/words.js)
(function () {
  "use strict";
  const K = [["brook", "B"], ["brown", "N"], ["rainbow", "R"]], AT = {B: 0, N: 1, R: 2}, NAME = {B: "brook", N: "brown", R: "rainbow"}, RANK = "cmlpunk";
  const LAB = {c: "Confirmed", m: "Mixed or origin unknown", l: "Likely", p: "Possible", u: "Unlikely", n: "Not enough data", k: "Lake"};
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const pick = () => { const s = window.streamFilter ? streamFilter.state() : {}; return s.score === "s" ? "" : (K.find(k => k[0] === s.sp) || ["", ""])[1]; };
  // the species with the highest score; a tie goes to the stronger label
  const best = p => K.map(k => k[1]).filter(k => p["s" + k] != null).sort((a, b) => p["s" + b] - p["s" + a] || RANK.indexOf(p.w3[AT[a]]) - RANK.indexOf(p.w3[AT[b]]))[0] || "";
  const val = (p, k = pick()) => k ? (p["s" + k] == null ? null : +p["s" + k]) : p.fs == null ? null : +p.fs;
  const lab = (p, k = pick()) => k ? (p.w3 || "nnn")[AT[k]] : p.wl || "n";
  const words = (p, k = pick()) => { const s = k || best(p); return s ? `Wild ${NAME[s]} · ${val(p, s) == null ? LAB[lab(p, s)] : `${val(p, s)} (${LAB[lab(p, s)]})`}` : "Wild trout · not enough data"; };
  const expr = k => k ? ["to-number", ["get", "s" + k], 0] : ["to-number", ["get", "fs"], 0];
  // is it surely (c) or likely (l) there: the chosen species, or any of the three
  const SURE = {c: "c", l: "cl"};
  const sure = (p, how, k = pick()) => k ? SURE[how].includes(lab(p, k)) : [...SURE[how]].some(c => (p.w3 || "").includes(c));
  const sureExpr = (how, k = pick()) => { const w = ["coalesce", ["get", "w3"], ""], at = k ? ["slice", w, AT[k], AT[k] + 1] : w; return ["any", ...[...SURE[how]].map(c => ["in", c, at])]; };

  function rows(p) {
    const d = document.createElement("div"); d.className = "sw";
    const col = window.shellFsCol || (() => "#33454c"), row = (a, b) => b ? `<div><b>${a}</b> ${esc(b)}</div>` : "";
    if (!p.w) { d.innerHTML = `<p class="sw-0">${p.wl === "k" ? "This stretch lies in a lake, so it has no wild trout score." : "No wild trout score here."}</p>`; return d; }
    const none = p.w.every(r => r[2] === "u"), wf = p.wf || [], chosen = pick();
    d.innerHTML = (none ? `<p class="sw-0">No wild trout expected</p>` : p.wu && p.w.every(r => r[2] !== "c" && r[2] !== "m") ? `<p class="sw-0">Trout on record, species unknown</p>` : "") +
      p.w.map(([k, v, l, say, ev, lim, con, conf, n, ref]) => { const [t, f, a, h] = n.split(" "), pc = x => x === "-" ? "not known" : x + "%";
        return `<details class="sw-r" data-sp="${NAME[k]}"${k === chosen ? " data-on" : ""}><summary><span class="sw-n">Wild ${NAME[k]}<i class="sw-c" aria-hidden="true">›</i></span><b class="sw-s" style="border-color:${v == null ? "#adb5bd" : col(v)}">${v == null ? "<span aria-hidden=\"true\">–</span><span class=\"sw-h\">no score</span>" : v}</b><span class="sw-l">${LAB[l]}${say ? " · " + esc(say) : ""}</span></summary><div class="sw-b">` +
          row("Evidence:", ev) + row("Limiting factor:", lim + ".") + row("Connected to:", con && con + ".") + row("Seasonal use:", ref) + row("Confidence:", conf + ".") +
          `<div><b>Why it scores:</b> cool enough ${pc(t)}, enough water ${pc(f)}${a === "-" ? "" : `, not too acid ${pc(a)}`}, habitat for ${NAME[k]} trout ${h} of 100.${v == null ? " Too little to tell for a score." : l === "u" ? " Unlikely never scores over 25." : ""}</div></div></details>`; }).join("") +
      `<details class="sw-w"><summary>Water here<i class="sw-c" aria-hidden="true">›</i></summary><div class="sw-b">${row("Temperature:", wf[0])}${row("Low flow:", wf[1])}${row("Acidity:", wf[2])}${row("Flows", wf[3])}${row("Barrier:", p.wg)}${row("Species unknown:", p.wu)}</div></details>` +
      `<div class="sw-x"><div><b>Big brown:</b> ${p.bb ? `${p.bb} of 100: how good the water is for growing big browns. It doesn't say they breed here.` : "not on the Big Trout list."}</div>${p.wk ? `<div><b>Stocked:</b> ${esc(p.wk)}</div>` : ""}</div>`;
    return d;
  }
  if (typeof document === "undefined") { module.exports = {best, val, lab, words, sure}; return; }
  const css = document.createElement("style");
  css.textContent = `.sw{margin:8px 0}.sw p.sw-0{margin:0 0 6px;font-weight:600}.sw-r,.sw-w{border-top:1px solid #dde3e6}.sw summary{cursor:pointer;list-style:none;min-height:44px}.sw summary::-webkit-details-marker{display:none}
.sw-r>summary{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;column-gap:10px;padding:5px 0}.sw-n{font-weight:600}.sw-s{grid-row:1/3;grid-column:2;min-width:44px;text-align:center;border:3px solid;border-radius:9px;padding:4px 5px;font-size:17px;line-height:1.2}.sw-l{font-size:13px;color:#47545c;overflow-wrap:anywhere}
.sw-c{display:inline-block;margin-left:7px;font-style:normal;color:#56606b;transform:rotate(90deg)}.sw details[open]>summary .sw-c{transform:rotate(-90deg)}
.sw-r[data-on]>summary .sw-n{text-decoration:underline;text-underline-offset:3px}.sw-w>summary{display:flex;align-items:center;font-size:14px;font-weight:600}.sw-b{padding:0 0 10px;font-size:14px;line-height:1.45}.sw-b>div{margin:4px 0}.sw-x{border-top:1px solid #dde3e6;padding-top:8px;font-size:14px}.sw-x>div{margin:3px 0}
.sw-h{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.sh-quick select.sh-chip{appearance:auto;font:inherit}`;
  document.head.appendChild(css);
  window.wildSp = {K, NAME, LAB, pick, best, val, lab, words, expr, sure, sureExpr, rows};
})();
