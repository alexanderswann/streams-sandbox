// What kind of stream a creek is and who owns its banks, on the Lexington map's creek card (2D and 3D).
//   creek.load()          creek_facts.js beside the page: one letter per reach for its type, its confidence, its access
//   creek.box(p, id)      the card's three parts, each a .cr: .cr-a the access with the parcels, .cr-t the type with its
//                         evidence, .cr-h the fish history (creek_history.js: surveys, stocking, dry and flood years).
//   creek.access(id, p)   {head, say, need, walk, warn}: who may fish the stretch, in words; the card shows warn in the open
//   creek.color / expr    the "Stream type" colors and filter as MapLibre expressions, on the reach's number (its id)
//   creek.title(id)       the type with its second traits: "Freestone, spring-fed" (creek_facts.js "also": one digit per reach,
//                         1 spring-fed + 2 limestone-influenced + 4 below a dam)
// The rules that set each type are in creek_facts.js itself (rule). The type is never part of a fish score.
(function () {
  "use strict";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  // letters, colors that stay apart for color-blind eyes (Okabe and Ito), and how each one fishes
  const TYPES = [
    ["S", "Spring creek", "#009e73", "Clear, steady and cool all year. Big browns sit under banks and weed beds and see you coming. Stay low, use long leaders, small nymphs and beetles, and a streamer at first or last light."],
    ["F", "Freestone", "#0072b2", "Rain and season set the flow and temperature. Look for big browns in the deepest pools and under cut banks. Fish streamers as high water drops and clears."],
    ["T", "Tailwater", "#d55e00", "The dam sets the flow. Check the release before you wade. Big browns move to streamers when the flow rises or the water has color."],
    ["L", "Limestone-influenced", "#cc79a7", "Limestone usually means more insects and a steadier flow than a freestone creek. Try sow bugs and scuds, and streamers along undercut banks."],
    ["U", "Unclassified", "#8a979d", ""]];
  const T = Object.fromEntries(TYPES.map(t => [t[0], t])), CONF = {h: "high confidence", m: "medium confidence", l: "low confidence"};
  let F = null, wait = null;
  const load = () => wait || (wait = StreamsLoad.script("creek_facts.js").then(() => { F = window.CREEK_FACTS; if (!F) throw new Error("no creek_facts"); return F; })
    .catch(e => { wait = null; throw e; }));
  const at = (s, id) => s.charCodeAt(id) - 48;
  const type = id => F ? F.type[id] || "U" : "";
  const title = id => { const a = F && F.also ? +F.also[id] : 0; return [T[type(id) || "U"][1], a & 1 && "spring-fed", a & 2 && "limestone-influenced", a & 4 && "below a dam"].filter(Boolean).join(", "); };
  // the letter of a reach, in the style itself: its place in the string is the reach's number
  // the letter at a reach's number in a long string, as a map expression. In pieces of 64: "slice" walks the whole string it is given,
  // and at 70,000 letters for each reach one filter change kept the map busy for half a minute. The last piece is empty: a number past the end has no letter
  const letterAt = s => { const id = ["to-number", ["id"], 0], at = ["%", id, 64], cut = [...(s.match(/.{1,64}/gs) || []), ""]; return ["slice", ["at", ["min", ["floor", ["/", id, 64]], cut.length - 1], ["literal", cut]], at, ["+", at, 1]]; };
  const letter = () => letterAt(F ? F.type : "");
  const color = () => F ? ["match", letter(), ...TYPES.slice(0, 4).flatMap(t => [t[0], t[2]]), TYPES[4][2]] : TYPES[4][2];
  // a type's icon: a shape of its own, gray, and in the type's color only while the creeks are (the page's "ty-on")
  const icon = k => `<i class="ty-i ty-${k}" style="--c:${T[k][2]}"></i>`;
  const expr = k => F ? ["==", letter(), k] : ["all"];

  function evidence(id, p) {
    const e = F.ev[id] || {}, lime = at(F.lime, id) * 2, t = type(id), out = [];
    if (e.p != null) out.push(`${esc(F.pub[e.p][0])} (<a href="${esc(F.pub[e.p][1])}" target="_blank" rel="noopener">source</a>).`);
    if (e.d) out.push(`${esc(e.d[0])} dam, ${e.d[1]} ft high, is ${e.d[2] < 0.3 ? "just" : `about ${Math.round(e.d[2])} mi`} upstream (National Inventory of Dams, Dec 2026).${e.t == null ? " How deep it releases from isn't recorded, so the water may not be cold." : ""}`);
    if (e.t != null) { const [, u, w, s] = F.sites[e.t]; out.push(`Water measured nearby averages ${w}°F in winter and ${s}°F in summer (<a href="${esc(u)}" target="_blank" rel="noopener">source</a>).${s - w <= 23 ? " That's steady: creeks fed by runoff here usually swing about 30°F." : ""}`); }
    if (e.q) out.push(`Measured springs upstream add about ${e.q[0]} cubic feet a second, ${e.q[1] > 100 ? "more than" : `about ${e.q[1]}% of`} its estimated August flow (state spring records).`);
    if (e.a != null) out.push(`Lime dissolved in the water: ${e.a} mg/L, ${e.a >= 80 ? "high, as in limestone country" : e.a < 40 ? "low, so limestone has little effect here" : "in between"} (Water Quality Portal).`);
    if (e.s != null) out.push(`A mapped spring is within ${e.s < 100 ? "100" : e.s.toLocaleString("en-US")} ft (USGS).`);
    if (lime) out.push(`About ${lime}% of its watershed is limestone or dolomite (USGS)${t === "L" && e.s == null ? ". That alone doesn't make it a spring creek" : ""}.`);
    else if (t === "F" || t === "U") out.push("Little or no limestone is mapped in its watershed (USGS).");
    if (t === "F" && e.p == null && p.gr != null) out.push(`It drops ${(+p.gr).toFixed(1)}% here${+p.gr < 1 ? ", gentle for a freestone creek" : ", like a freestone creek"}.`);
    if (t === "U") out.push("Nothing here clearly points to one type.");
    return out;
  }
  function access(id, p) {
    const o = at(F.acc, id * 3), pr = at(F.acc, id * 3 + 1), f = at(F.acc, id * 3 + 2), near = F.near[id], pct = o * 5, no = Math.max(0, 100 - pct - pr * 5);
    const head = o >= 20 ? "Public land on both banks" : o ? `Part public, about ${pct}% of the banks` : near ? "Permission needed away from the access point" : "Permission needed";
    const say = [];
    if (o < 20) say.push((pct ? `About ${pct}% of the banks along this stretch are open public land. About ${pr * 5}% are private or closed.` : "No open public land is recorded on either bank of this stretch.") + (no >= 5 ? ` For ${no}%, nothing is recorded.` : ""));
    if (near) say.push(`Public access: ${near.map(esc).join(", ")}. Stay on that site unless an owner says yes.`);
    if (f & 2) say.push("Some of the public land here is closed or restricted.");
    if (f & 1) say.push("The mapped walk in crosses land that isn't listed as public.");
    else if (/hike [1-9]/.test(p.acc || "")) say.push("The walk in was checked only where it leaves trails and roads. That part crosses no land recorded as private or closed. The trail and road parts weren't checked.");
    if ((F.ev[id] || {}).p === F.jackson) say.push(`Virginia DWR advises asking riverfront owners first on parts of this river, because of court rulings (<a href="https://dwr.virginia.gov/waterbody/jackson-river/" target="_blank" rel="noopener">DWR</a>).`);
    return {head, say, need: o < 20 || !!(f & 1), walk: !!(f & 1), warn: o === 0 ? (near ? `Permission needed away from ${near.map(esc).join(" and ")}` : "Permission needed: no open public land is recorded along this stretch") + "."
      : f & 1 ? "Permission needed: the mapped walk in crosses land that isn't listed as public." : o < 20 ? "Part of this stretch is private. Ask before you leave the public land." : ""};
  }
  // ---- fish history: brook trout surveys by year, Virginia's stocking by year, dry and flood years (creek_history.js) ----
  let H = null, hw = null;
  const past = () => hw || (hw = StreamsLoad.script("creek_history.js").then(() => { H = window.CREEK_HISTORY; if (!H) throw new Error("no creek_history");
    H.st = {}; H.off = {}; H.stock.forEach((w, i) => [[4, H.st], [5, H.off]].forEach(([k, o]) => w[k].reduce((v, d) => (o[v + d] = i, v + d), 0))); }).catch(e => { hw = null; throw e; }));
  const years = l => { const o = []; l.forEach(y => { const e = o[o.length - 1]; if (e && e[1] === y - 1) e[1] = y; else o.push([y, y]); }); return o.map(e => e[0] === e[1] ? e[0] : e[0] + " to " + e[1]).join(", "); };
  const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // bars by year; v: [year, height or -1 (found, not counted), text]; dry and wet: years marked under the bars
  function bars(v, a, b, dry, wet, label) {
    const n = b - a + 1, w = 300 / n, top = Math.max(1, ...v.map(e => e[1]));
    return `<svg viewBox="0 0 300 74" role="img" aria-label="${esc(label)}">` + v.map(e => { const x = (e[0] - a) * w, h = e[1] < 0 ? 3 : Math.max(2, 50 * e[1] / top);
      return `<rect x="${(x + w * 0.12).toFixed(1)}" y="${(52 - h).toFixed(1)}" width="${(w * 0.76).toFixed(1)}" height="${h.toFixed(1)}" fill="${e[1] < 0 ? "#8a979d" : "#0b4f6c"}"><title>${e[0]}: ${esc(e[2])}</title></rect>`; }).join("") +
      `<path d="M0 52.5H300" stroke="#8a979d"/>` + [[dry, "#d55e00"], [wet, "#0072b2"]].map(([l, c], i) => l.filter(y => y >= a && y <= b).map(y => `<circle cx="${((y - a + (i ? 0.62 : 0.38)) * w).toFixed(1)}" cy="57" r="2.6" fill="${c}"/>`).join("")).join("") +
      `<text x="0" y="72">${a}</text><text x="300" y="72" text-anchor="end">${b}</text></svg>`;
  }
  function story(id) {
    const at = H.reach[id], s = at && H.site[at[1]], w = H.stock[H.st[id]], off = H.stock[H.off[id]];
    let head = "No long-term data", out = "";
    if (s) {
      const y = s[4], a = y[0][0], b = y[y.length - 1][0], g = H.gage[s[2]], seen = y.filter(e => e[2] >= 0), yo = seen.filter(e => e[2] === 1).length, in_ = l => l.filter(v => v >= a && v <= b);
      const n = y.length, per = v => Math.round(v * 0.9144), src = H.src[s[1]].replace("Nat'l", "National").replace("VA Dept. Wildlife", "Virginia Department of Wildlife").replace("Dept.", "Department of").replace("Univ.", "University");
      head = n === 1 ? `Surveyed once, ${a}` : `Surveyed in ${n} years, ${a} to ${b}`;
      out += `<p><b>Brook trout surveys.</b> ${esc(src)} counted brook trout ${at[0] < 0.1 ? "on this stretch" : `on this creek, about ${at[0]} mi away`}.</p>`;
      if (n > 2) out += bars(y.map(e => [e[0], e[1], e[1] < 0 ? "surveyed, no rate recorded" : per(e[1]) + " grown brook trout per 100 yards"]), a, b, g[1], g[2], `Grown brook trout caught per 100 yards by survey year, ${a} to ${b}`) +
        `<div class="dm">Bars: grown brook trout caught per 100 yards on the first pass, up to ${per(Math.max(0, ...y.map(e => e[1])))}. Gaps are years with no survey.${in_(g[1]).length || in_(g[2]).length ? ` <span class="cr-dot" style="background:#d55e00"></span> very dry year <span class="cr-dot" style="background:#0072b2"></span> flood year.` : ""}</div>`;
      const say = [];
      if (seen.length) say.push(yo ? (seen.length === 1 ? "Young fish were found too, a sign they spawn here." : `Young fish turned up in ${yo} of ${seen.length} years, a sign they spawn here.`) : "No young fish were recorded.");
      say.push(s[3] == null ? "Too few surveys to show a trend." : s[3] ? `The catch went ${s[3] > 0 ? "up" : "down"} over these years.` : "The catch rose and fell with no clear trend.");
      if (in_(g[1]).length) say.push(`Very dry years nearby: ${years(in_(g[1]))}.`);
      if (in_(g[2]).length) say.push(`Flood years nearby: ${years(in_(g[2]))}.`);
      if (b < 2017) say.push(`The last survey here was in ${b}, so check newer reports.`);
      out += `<ul>${say.map(x => `<li>${x}</li>`).join("")}</ul>`;
    }
    if (w) {
      const f = w[2].slice(1), k = f.filter(Boolean), lo = Math.min(...k), hi = Math.max(...k), mo = w[3].map((n, i) => n ? i : -1).filter(i => i >= 0), order = [8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7].filter(i => mo.includes(i));
      const since = 2017 + f.findIndex(Boolean);
      if (!s) head = f.every(Boolean) ? "Stocked every year since 2017" : `Stocked in ${k.length} of the last 10 years`;
      out += `<p><b>Stocking.</b> Virginia DWR stocked ${esc(w[0].replace(/\s*\[.*/, ""))} (${esc(w[1])}) ${f.every(Boolean) ? "every year from 2017 to 2026" : `in ${k.length} of the 10 years from 2017 to 2026, first in ${since}`}, ${lo === hi ? `${lo} ${lo === 1 ? "time" : "times"}` : `${lo} to ${hi} times`} a year.</p>` +
        bars(f.map((n, i) => [2017 + i, n, n + (n === 1 ? " stocking" : " stockings")]).filter(e => e[1]), 2017, 2026, [], [], "Stockings a year, 2017 to 2026") + `<ul><li>Months stocked: ${order.map(i => MO[i]).join(", ")}.</li></ul>`;
    }
    if (off) { const k = off[2].slice(1).filter(Boolean), lo = Math.min(...k), hi = Math.max(...k); out += `<p><b>Stocking.</b> Virginia DWR stocked water it lists as ${esc(off[0].replace(/\s*\[.*/, ""))} (${esc(off[1])}), ${lo === hi ? lo : `${lo} to ${hi}`} ${hi === 1 ? "time" : "times"} a year${k.length < 10 ? ` in ${k.length} of the 10 years` : ""} from 2017 to 2026. Its map doesn't put this stretch in the stocked section, but stocked fish can move.</p>`; }
    if (!s) out += `<p>No long-term data on wild trout here. No survey in the public brook trout file could be matched to this creek within a mile.</p>`;
    out += `<div class="dm">Sources: ${s ? `<a href="https://doi.org/10.5066/P9DQID6G" target="_blank" rel="noopener">USGS brook trout survey file</a>, which counts brook trout only and stops in 2020. Nearly every survey in it found some, so it can't show where they're missing. ${s[4].length > 2 ? `Dry and flood years: USGS gauge, ${esc(H.gage[s[2]][0].toLowerCase().replace(/(^|\s)([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/, (..)$/, m => m.toUpperCase()).replace(/ (Near|At) /, m => m.toLowerCase()))}.` : ""} ` : ""}${w || off ? `<a href="https://dwr.virginia.gov/fishing/trout-stocking-schedule/" target="_blank" rel="noopener">Virginia DWR stocking schedule</a>, read Dec 26, 2026. ` : ""}${s || w || off ? "" : `<a href="https://doi.org/10.5066/P9DQID6G" target="_blank" rel="noopener">USGS brook trout survey file</a>, 1982 to 2020 here. `}Not part of any score.</div>`;
    return {head, out};
  }
  function box(p, id) {
    const d = document.createDocumentFragment(), [A, Y, H_] = ["cr-a", "cr-t", "cr-h"].map(k => { const e = document.createElement("div"); e.className = "cr " + k; d.appendChild(e); return e; });
    A.innerHTML = `<div class="dm" role="status">Checking access…</div>`; Y.innerHTML = `<div class="dm">Loading the stream type…</div>`;
    const fill = () => {
      const k = type(id), t = T[k], c = CONF[F.conf[id]], a = access(id, p);
      Y.innerHTML = `<details class="cr-d"><summary><i style="background:${t[2]}"></i><span>${title(id)}${c ? " · " + c : ""}</span></summary><ul>${evidence(id, p).map(x => `<li>${x}</li>`).join("")}</ul>` +
        (t[3] ? `<p><b>How this type fishes:</b> ${t[3]} <span class="dm">A general guide. It doesn't mean big browns are recorded here.</span></p>` : "") + `</details>`;
      A.innerHTML = `<details class="cr-d"><summary><i class="cr-${a.need ? "ask" : "ok"}"></i><span>${a.head}</span></summary><p class="cr-n"></p><b>The land records in detail</b><ul>${a.say.map(x => `<li>${x}</li>`).join("")}</ul>` +
        `<button type="button" class="prop-b" data-c="list">List the parcels along this stretch</button><div class="cr-l"></div></details>`;
      past().then(() => { const o = story(id); H_.innerHTML = `<details class="cr-d"><summary><i class="cr-hi"></i><span>History: ${o.head}</span></summary>${o.out}</details>`; },
        () => { H_.innerHTML = `<div class="dm">The fish history didn't load.</div>`; });
      const b = A.querySelector("[data-c=list]");
      if (window.property && property.along) b.onclick = () => property.along(id, A.querySelector(".cr-l"), b); else b.remove();
    };
    if (F) fill(); else load().then(fill, () => { A.innerHTML = `<div class="dm">Access: the land record didn't load. Treat it as private until you can check.</div>`; Y.innerHTML = `<div class="dm">The stream type didn't load.</div>`; });
    return d;
  }
  const key = () => `<div class="cr-k">${TYPES.map(t => `<div>${icon(t[0])}${t[1]}</div>`).join("")}</div><div class="dm">Tap a creek for its evidence and confidence. Most creeks are sorted by rock, springs, slope and dams, not by a field visit.</div>`;
  const css = document.createElement("style");
  css.textContent = `.cr{margin:8px 0}.cr-d{border-top:1px solid #dde3e6}.cr-h .cr-d{border-bottom:1px solid #dde3e6}.cr-d>summary{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;font-weight:600;list-style:none}
.cr-d>summary::-webkit-details-marker{display:none}.cr-d>summary::after{content:"›";margin-left:auto;font-size:var(--t3);line-height:1;color:#40524d}.cr-d[open]>summary::after{transform:rotate(90deg)}
.cr i{flex:none;width:14px;height:14px;border-radius:50%}.cr-ask{background:#c92a2a}.cr-ok{background:#2f9e44}.cr-hi{background:#0b4f6c}.cr svg{display:block;width:100%;height:auto;margin:2px 0}.cr svg text{font-size:var(--t1);fill:#33454c}.cr-dot{display:inline-block;width:8px;height:8px;border-radius:50%}.cr ul{margin:0 0 6px;padding-left:20px}.cr p{margin:0 0 8px}
.cr-l h4{margin:8px 0 2px;font-size:var(--t1)}.cr-l button.cr-p{display:flex;width:100%;min-height:44px;gap:8px;align-items:center;justify-content:space-between;text-align:left;border:0;border-top:1px solid #eef1f3;background:none;font:inherit;color:inherit;cursor:pointer;padding:4px 0}
.cr-l button.cr-p[aria-pressed=true]{background:#fff3bf}.cr-k{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin:4px 0}.cr-k div{display:flex;gap:6px;align-items:center}`;
  document.head.appendChild(css);
  // the card's badge: the type in color and words, and how sure ("low": a dashed border)
  const badge = id => { const k = type(id) || "U", c = F ? F.conf[id] : ""; return {name: title(id), k, color: T[k][2], conf: k === "U" ? "the evidence is mixed or thin" : CONF[c] || "", low: k === "U" || c === "l"}; };
  window.creek = {letterAt, icon, load, box, access, badge, title, type, color, expr, key, TYPES, ready: () => !!F, name: k => (T[k] || T.U)[1]};
})();
