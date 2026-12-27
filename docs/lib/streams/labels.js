// What each fish score is for: "Wild brook trout", "Stocked rainbow and brown trout", "Wild trout, species not confirmed".
//   troutLabel.wild(id) / .stocked(id)   the words for a reach, from creek_labels.js beside the page
//   troutLabel.best(p, id)               "Best: Wild brook trout", the score that wins, for "Best"
//   troutLabel.box(p, id)                the creek card's part: every species with its evidence level
//   troutLabel.find(tr, spn, rec, name)  the evidence in the map's own record text (the build uses it too)
// Only a survey on the reach or Virginia DWR's own listing names a species in a wild label. A stocking never does.
(function () {
  "use strict";
  const N = {B: "brook", R: "rainbow", N: "brown", T: "tiger"}, K = {brook: "B", rainbow: "R", brown: "N", tiger: "T"};
  const ks = t => [...String(t).toLowerCase().matchAll(/brook|rainbow|brown|tiger/g)].map(m => K[m[0]]).filter((k, i, a) => a.indexOf(k) === i);
  // A listing for another creek (its mouth touches this one) is only "nearby": the names must share a word
  const own = t => String(t).toLowerCase().split(",")[0].replace(/\(.*?\)/g, "").replace(/[^a-z ]/g, "").split(" ").map(x => x.slice(0, 4))
    .filter(x => x.length > 2 && !/^(cree|rive|run|bran|draf|fork|holl|pron|nort|sout|east|west|left|righ|midd|litt|big|uppe|lowe|sain|the)$/.test(x));
  const same = (a, b) => { const x = own(a), y = own(b); return !x.length || !y.length || x.some(w => y.includes(w)); };
  const PLAN = {BKT: "B", RBT: "R", BNT: "N"};
  // tr: "record · record · ..."; spn: "B:27:d2" = brook, record 27 of rec, 2 miles downstream. -> {conf, des, near, patch, st}
  function find(tr, spn, rec, name) {
    const o = {conf: {}, des: {}, near: {}, patch: {}, st: {}, none: 0, wild: false, plan: "", special: false};
    String(tr || "").split(" · ").forEach(s => {
      let m;
      if ((m = /^(.*?) fish sample (\d{4}): (.*)$/.exec(s))) {
        if (/^no trout/.test(m[3])) o.none = Math.max(o.none, +m[2]);
        else ks(m[3].replace(/\(.*?\)/g, "")).forEach(k => { if (!o.conf[k] || o.conf[k].y < +m[2]) o.conf[k] = {y: +m[2], by: m[1].replace(/ \(copy by.*?\)/, "")}; });
      } else if (/\(VA DWR\)/.test(s) && /^Wild trout/.test(s)) {
        const at = (/\(VA DWR\): (.*)$/.exec(s) || [])[1] || "", here = !name || !at || same(name, at), l = ks((/\(([^)]*trout)\)/.exec(s) || [])[1] || "");
        if (here) { o.wild = true; l.forEach(k => { o.des[k] = "Virginia DWR lists it as wild trout water"; }); }
        else l.forEach(k => { o.near[k] = "Virginia DWR lists it in " + at.split(",")[0] + ", which this map ties to this stretch"; });
      }
      else if (/^Wild .* patch/.test(s)) ks(s.replace(/^.*?\):/, "")).forEach(k => { o.patch[k] = "mapped by the Eastern Brook Trout Joint Venture"; });
      else if (/^Wild trout water/.test(s)) o.wild = true;
      else if ((m = /VA DWR stocked it .*? in (\d{4}).*?\(([^)]*Trout)\)/.exec(s))) ks(m[2]).forEach(k => { o.st[k] = +m[1]; });
      else if ((m = /trout stocking plan \((.*)\)/.exec(s))) { if (/^special/.test(m[1])) o.special = true; else o.plan += m[1].split(", ").map(k => PLAN[k] || "").join(""); }
    });
    String(spn || "").split(",").filter(Boolean).forEach(t => { const [k, i, w] = t.split(":"), m = /^([ud])(\d+)$/.exec(w || "");
      if (N[k] && !o.near[k]) o.near[k] = ((rec || [])[+i] || "a record") + (m ? `, ${m[2]} mi ${m[1] === "u" ? "upstream" : "downstream"}` : ""); });
    return o;
  }
  const names = s => { const l = [...s].map(k => N[k]); return l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0] || ""; };
  const words = (kind, s) => s === "?" ? "Stocked trout, no recent stocking found" : s ? `${kind} ${names(s)} trout` : kind === "Wild" ? "Wild trout, species not confirmed" : "Stocked trout, species not listed";
  if (typeof document === "undefined") { module.exports = {find, words, N}; return; }

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  let L = null, wait = null;
  const load = () => wait || (wait = StreamsLoad.script("creek_labels.js").then(() => { L = window.CREEK_LABELS; if (!L) throw new Error("no creek_labels"); document.dispatchEvent(new Event("trout-labels")); return L; })
    .catch(e => { wait = null; throw e; }));
  const of = (k, id) => L && id != null ? L.sets[L[k].charCodeAt(id) - 48] || "" : "";
  const wild = id => words("Wild", of("w", id)), stocked = id => words("Stocked", of("s", id));
  const best = (p, id) => p.ss != null && +p.ss > (+p.fs || 0) ? "Best: " + stocked(id) : "Best: " + wild(id);
  function box(p, id) {
    const o = find(p.tr, p.spn, ((window.LBL || (window.MAP3D || {}).lbl || {}).sprec), p.n), w = of("w", id), s = of("s", id), h = (L && L.hist[id]) || 0;
    const li = (k, lv, t) => `<li><b>${N[k][0].toUpperCase() + N[k].slice(1)} trout: ${lv}.</b> ${esc(t)}</li>`, main = [], maybe = [];
    ["B", "R", "N", "T"].forEach(k => {
      const c = o.conf[k] || (k === "B" && h ? {y: h, by: "USGS brook trout survey file"} : null), stk = s.includes(k) || o.st[k];
      if (w.includes(k)) main.push(c ? li(k, "Confirmed here", `Found in a survey, ${c.y} (${c.by}).${o.des[k] ? " " + o.des[k] + " too." : ""}`) : li(k, "Designated", o.des[k] + "."));
      else if (c) maybe.push(li(k, "Found here, may be stocked", `In a survey, ${c.y} (${c.by}), but the state stocks this species here.`));
      else if (o.near[k]) maybe.push(li(k, "Nearby only", o.near[k] + "."));
      else if (o.patch[k]) maybe.push(li(k, "Likely", `Wild ${N[k]} trout water, ${o.patch[k]}, but no survey on this stretch is on this map.`));
      else if (stk && !s.includes(k)) maybe.push(li(k, "Stocking only", "Named in stocking records. That's no proof of wild fish."));
    });
    const d = document.createElement("details");
    d.className = "cr-d tl"; d.innerHTML = `<summary><span>Which trout, and how we know</span></summary>` +
      `<p><b>${wild(id)}</b></p>${main.length ? `<ul>${main.join("")}</ul>` : `<p>${o.wild ? "The state lists it as wild trout water without naming the species." : "No survey here or state listing names a wild species."}</p>`}` +
      (o.none && !Object.keys(o.conf).length ? `<p>A ${o.none} survey here found no trout.</p>` : "") +
      (maybe.length ? `<p><b>Possible species</b></p><ul>${maybe.join("")}</ul>` : "") +
      (p.ss != null || s && s !== "?" ? `<p><b>${stocked(id)}</b></p><p>${s === "?" ? "The state's trout plan lists this water under special rules, but its stocking schedule for 2025 and 2026 doesn't name it." : s ? "From the state's stocking schedule for 2025 and 2026, most often stocked first, or its stocking plan." : "The stocking records here don't list the species."}</p>` : "");
    return d;
  }
  const css = document.createElement("style");
  css.textContent = ".tl p{margin:4px 0}.tl ul{margin:0 0 6px;padding-left:20px}.shell .sh-scs .sh-sc{height:auto;min-height:60px;padding:7px 12px}.sh-sc>span{white-space:normal;overflow-wrap:anywhere}";
  document.head.appendChild(css);
  window.troutLabel = {load, wild, stocked, best, box, find, has: (k, id, c) => of(k, id).includes(c), // the same test on the map's own reaches: the reach's letter, by its number, is one of the sets with that species
    expr: (k, c) => ["in", ["slice", L[k], ["to-number", ["id"], 0], ["+", ["to-number", ["id"], 0], 1]], ["literal", L.sets.map((t, i) => t.includes(c) ? String.fromCharCode(48 + i) : "").filter(Boolean)]], ready: () => !!L};
  load().catch(() => {});
})();
