// What kind of stream a creek is and who owns its banks, on the Lexington map's creek card (2D and 3D).
//   creek.load()          creek_facts.js beside the page: one letter per reach for its type, its confidence, its access
//   creek.box(p, id, go)  the card's part: the type with its evidence, the access with the parcels, and a note by "go"
//   creek.color / expr    the "Stream type" colors and filter as MapLibre expressions, on the reach's number (its id)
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
  // the letter of a reach, in the style itself: its place in the string is the reach's number
  const letter = () => ["slice", F ? F.type : "", ["to-number", ["id"], 0], ["+", ["to-number", ["id"], 0], 1]];
  const color = () => F ? ["match", letter(), ...TYPES.slice(0, 4).flatMap(t => [t[0], t[2]]), TYPES[4][2]] : TYPES[4][2];
  const expr = k => F ? ["==", letter(), k] : ["all"];

  function evidence(id, p) {
    const e = F.ev[id] || {}, lime = at(F.lime, id) * 2, t = type(id), out = [];
    if (e.p != null) out.push(`${esc(F.pub[e.p][0])} (<a href="${esc(F.pub[e.p][1])}" target="_blank" rel="noopener">source</a>).`);
    if (e.d) out.push(`${esc(e.d[0])} dam, ${e.d[1]} ft high, is ${e.d[2] < 0.3 ? "just" : `about ${Math.round(e.d[2])} mi`} upstream (National Inventory of Dams, Dec 2026). How deep it releases from isn't recorded, so the water may not be cold.`);
    if (e.g != null) out.push(esc(F.tag[e.g]) + ".");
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
    if ((F.ev[id] || {}).p === F.jackson) say.push(`Virginia DWR advises asking riverfront owners first on parts of this river, because of court rulings (<a href="https://dwr.virginia.gov/waterbody/jackson-river/" target="_blank" rel="noopener">DWR</a>).`);
    return {head, say, need: o < 20 || !!(f & 1), warn: o === 0 ? (near ? `Permission needed away from ${near.map(esc).join(" and ")}` : "Permission needed: no open public land is recorded along this stretch") + ". These directions only get you to the road."
      : f & 1 ? "Permission needed: the mapped walk in crosses land that isn't listed as public." : o < 20 ? "Part of this stretch is private. Ask before you leave the public land." : ""};
  }
  function box(p, id, go) {
    const d = document.createElement("div");
    d.className = "cr"; d.innerHTML = `<div class="dm" role="status">Loading the stream type…</div>`;
    const fill = () => {
      const k = type(id), t = T[k], c = CONF[F.conf[id]], a = access(id, p);
      d.innerHTML = `<details class="cr-d"><summary><i style="background:${t[2]}"></i><span>${t[1]}${c ? " · " + c : ""}</span></summary><ul>${evidence(id, p).map(x => `<li>${x}</li>`).join("")}</ul>` +
        (t[3] ? `<p><b>How this type fishes:</b> ${t[3]} <span class="dm">A general guide. It doesn't mean big browns are recorded here.</span></p>` : "") + `</details>` +
        `<details class="cr-d"><summary><i class="cr-${a.need ? "ask" : "ok"}"></i><span>${a.head}</span></summary><ul>${a.say.map(x => `<li>${x}</li>`).join("")}</ul>` +
        `<button type="button" class="prop-b" data-c="list">List the parcels along this stretch</button><div class="cr-l"></div></details>`;
      if (a.warn && go) setTimeout(() => { const w = document.createElement("div"); w.className = "sh-warn cr-w"; w.innerHTML = `<div>${a.warn}</div>`; go.before(w); });     // (the button is in the card by then)
      const b = d.querySelector("[data-c=list]");
      if (window.property && property.along) b.onclick = () => property.along(id, d.querySelector(".cr-l"), b); else b.remove();
    };
    if (F) fill(); else load().then(fill, () => { d.innerHTML = `<div class="dm">The stream type didn't load.</div>`; });
    return d;
  }
  const key = () => `<div class="cr-k">${TYPES.map(t => `<div><i style="background:${t[2]}"></i>${t[1]}</div>`).join("")}</div><div class="dm">Tap a creek for its evidence and confidence. Most creeks are sorted by rock, springs, slope and dams, not by a field visit.</div>`;
  const css = document.createElement("style");
  css.textContent = `.cr{margin:8px 0}.cr-d{border-top:1px solid #dde3e6}.cr-d:last-child{border-bottom:1px solid #dde3e6}.cr-d>summary{display:flex;align-items:center;gap:8px;min-height:44px;cursor:pointer;font-weight:600;list-style:none}
.cr-d>summary::-webkit-details-marker{display:none}.cr-d>summary::after{content:"›";margin-left:auto;transform:rotate(90deg);color:#56606b}.cr-d[open]>summary::after{transform:rotate(-90deg)}
.cr i{flex:none;width:14px;height:14px;border-radius:50%}.cr-ask{background:#c92a2a}.cr-ok{background:#2f9e44}.cr ul{margin:0 0 6px;padding-left:20px}.cr p{margin:0 0 8px}.cr-w{margin-bottom:0}
.cr-l h4{margin:8px 0 2px;font-size:14px}.cr-l button.cr-p{display:flex;width:100%;min-height:44px;gap:8px;align-items:center;justify-content:space-between;text-align:left;border:0;border-top:1px solid #eef1f3;background:none;font:inherit;color:inherit;cursor:pointer;padding:4px 0}
.cr-l button.cr-p[aria-pressed=true]{background:#fff3bf}.cr-k{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px;margin:4px 0}.cr-k div{display:flex;gap:6px;align-items:center}.cr-k i{flex:none;width:22px;height:6px;border-radius:3px}`;
  document.head.appendChild(css);
  window.creek = {load, box, type, color, expr, key, TYPES, ready: () => !!F, name: k => (T[k] || T.U)[1]};
})();
