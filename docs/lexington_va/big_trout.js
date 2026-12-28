// "Big Trout": the creek card's words about a stretch that could hold a big brown or rainbow, by the score built in
// big-trout-build/ (README there). The list is part of Results, sorted by "Biggest browns" (results.js). What a stretch
// could hold is fixed; "Now" is read from a gauge when the card opens. A guess is always called one.
(function () {
  "use strict";
  const TYPE = {R: "Resident: could support a big trout all year", S: "Seasonal: a big trout from a connected river could use it part of the year", C: "Confluence: the spot in a river where a cold creek comes in"};
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  // ---- words, each from a value in the data
  const NAME = {cold: "Cold water", conn: "Link to a trout river", hold: "Room for a big fish", food: "Food", steady: "Steady flow", oxygen: "Riffles and drops", overlooked: "Overlooked"};
  const LIM = {temp: "summer temperature isn't proven", water: "it may shrink too much in a dry summer", "cold inflow": "nobody has measured the cold creek", cold: "cold water", conn: "the link to a trout river", hold: "room for a big fish", food: "food", steady: "summer flow is low next to the yearly average", oxygen: "few riffles or drops"};
  const deg = v => Math.round(v) + "°F", temp = o => o.T[1] === 0 ? `${deg(o.T[0])}, measured` : o.T[1] <= 1.5 ? `about ${deg(o.T[0])}, from ${o.T[2] === "between two gauges" ? "gauges up and downstream" : "a gauge close by"}` : `about ${deg(o.T[0])}, estimated, give or take ${o.T[1]}`;
  const months = o => o.t === "C" ? "June to September" : o.t === "R" ? "October to June. In summer only while the water is under 68°F" :
    o.w === "cold-water refuge" ? "June to September, when the river is warm" : o.w === "spawning" ? "October to December for browns, February to April for rainbows. Those are nesting months, so look and don't fish to trout on nests" : "after high water, November to May";
  const why = o => o.t === "C" ? `${o.trib} should come in about ${Math.round(o.rt[0] - o.T[0])}° colder than the river in summer, and trout gather where cold water enters. ${o.pr ? "" : "Both temperatures are estimates, so this is possible, not proven."}` :
    o.t === "S" ? `It joins ${o.rm} mi up from trout water on ${o.rv}. A big fish from there could use it for ${o.w === "spawning" ? "spawning" : o.w === "cold-water refuge" ? "cold water in summer" : "feeding when the water is up"}.` :
    `Summer water is ${temp(o)}, and the low flow in a dry year is about ${o.dry} cfs${o.dam ? ", fed by a dam" : ""}. ${o.rm ? `It is ${o.rm} mi from trout water on ${o.rv}.` : "It is trout water itself."}`;
  const whyNot = o => {
    const a = [];
    if (o.t === "C" && !o.pr) a.push("Nobody has measured the cold creek.");
    if (o.t !== "C" && o.g[0] === "Unsure") a.push(`Summer water is too close to the limit to call (${temp(o)}).`);
    if (o.g[2] === "Unsure") a.push(`Low flow in a dry year is only about ${o.dry} cfs, so it may shrink to pools.`);
    if (o.bar && o.bar.length) a.push(`In the way: ${o.bar.map(b => esc(b[0].toLowerCase())).join(", ")}.`);
    if (o.wq.length) a.push(`The state lists it for ${o.wq.join(" and ")}.`);
    if (!o.rec) a.push("No wild brown or rainbow record on this stretch.");
    if (!a.length) a.push(`Weakest part: ${LIM[o.lim]}.`);
    return a.slice(0, 2).join(" ");
  };
  const check = o => [o.T[1] > 0 && "water temperature on an August afternoon", "how deep the pools are", o.t !== "C" && ((o.bar && o.bar.length) || o.un2) && "whether fish can pass the culverts or drops on the way in", o.g[2] === "Unsure" && "whether it still runs in late September"].filter(Boolean).join(", ");
  const day = s => new Date(s + "T12:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
  const seasonWarn = () => { const m = new Date().getMonth(); return m >= 9 || m <= 1 ? "Brown trout nest from about October to December, and eggs stay in the gravel into spring. Stay off clean, pale gravel and leave fish on nests alone." : m <= 3 ? "Rainbow trout nest from about February to April. Stay off clean, pale gravel and leave fish on nests alone." : m >= 5 && m <= 8 ? "Carry a thermometer. At 68°F or warmer, don't fish for trout." : ""; };
  const math = o => { const i = mapUI.state.fish === "rainbow" || (mapUI.state.fish !== "brown" && o.s[1] > o.s[0]) ? 1 : 0;
    return `<table class="bt-m"><caption>${i ? "Rainbow" : "Brown"} trout score</caption>${Object.keys(NAME).map(k => `<tr><td>${NAME[k]}</td><td>${o.p[k][i] == null ? "not counted" : `${o.p[k][i].toFixed(1)} of ${BIG.W[k]}`}</td></tr>`).join("")}${o.pen ? `<tr><td>Water quality or ice</td><td>−${o.pen}</td></tr>` : ""}<tr><th>${o.av < 100 ? `Scaled up from the ${o.av} points that count here` : "Total"}</th><th>${o.s[i]}</th></tr></table>`; };

  // the card's part. shown: the list is by this score, so its reasons stand open
  // f: Find my trout's record of the stretch, g: its own gauge, if any: the water temperature is the one at the card's top
  function about(o, shown, f, g) {
    const open = o.acc === "public" || o.acc === "permit", d = document.createElement("details");
    d.className = "sh-sec ft-c"; d.open = shown; d.innerHTML = `<summary>Big trout<span class="v">${o.s[0]} brown, ${o.g[1] === "Fail" ? 0 : o.s[1]} rainbow of 100</span></summary><div>
<p>It could hold a big trout. That is no proof one is there, and most of it is estimated.</p><p>${esc(why(o))}</p><p><b>Why it might not:</b> ${whyNot(o)}</p><div class="now" aria-live="polite"></div>
<p><b>${o.c} confidence.</b> ${TYPE[o.t]}${o.w ? ", for " + esc(o.w) : ""}${o.trib ? `, at ${esc(o.trib.replace(/^U/, "u"))}` : ""}. ${esc(o.co)}.</p>
<p><b>Holding it back:</b> ${LIM[o.lim]}.</p><p><b>Best months:</b> ${months(o)}.</p>
<p><b>Summer water:</b> ${esc(temp(o))}. ${o.T[3] ? `Warmest week ${deg(o.T[3])} on average${o.T[4] ? `, ${deg(o.T[4])} at the daily high` : ""}. ` : ""}Browns: ${o.g[0].toLowerCase()}. Rainbows: ${o.g[1].toLowerCase()}, using the brown limit.</p>
<p><b>Dry year:</b> ${o.dry == null ? "low flow unknown" : `about ${o.dry} cfs, estimated`}. ${o.lime == null ? "" : `${o.lime}% of its basin is limestone.`}${o.sq >= .1 ? ` State-measured springs add about ${o.sq} cfs upstream.` : ""}</p>
<p><b>Way in:</b> ${o.t === "C" || !o.rm ? "It is on the trout river itself." : o.rm == null ? "No quality trout river found within 15 miles downstream." : `${o.rm} mi to ${esc(o.rv)}. ${o.bar.length ? "Barriers: " + o.bar.map(b => `${esc(b[0])}, ${b[1]} mi down`).join("; ") : "No barrier on record"}${o.un2 ? `, ${o.un2} crossing${o.un2 > 1 ? "s" : ""} not surveyed` : ""}. Dry spots are only known where mapped.`}</p>
${o.hw ? `<p><b>High water:</b> estimated from the ${esc(o.hw.gn)} gauge ${o.hw.km} mi away (${o.hw.ga} sq mi, records from ${o.hw.from}). ${o.hw.last ? `Last window: ${day(o.hw.last[0])}${o.hw.last[1] !== o.hw.last[0] ? " to " + day(o.hw.last[1]) : ""}. ` : ""}About ${Math.round(o.hw.per)} a year, each a run of days in the top 10% for the date. Whether it is deep enough to swim: unknown.</p>` : `<p><b>High water:</b> set by the dam, so no natural window.</p>`}
<p><b>Records:</b> ${o.rec ? "The state or a fish survey names wild brown or rainbow trout here. That doesn't prove big ones." : "No wild brown or rainbow record here."}${o.st ? " It is also stocked." : ""} Fish size: unknown.</p>
<p><b>Access:</b> ${o.acc === "public" ? `The map's land records show ${esc(o.u)} as open. Check before you go.${o.hk != null ? ` About a ${Math.max(1, o.hk)} min walk.` : ""}` : o.acc === "permit" ? "Private land, open only with the free state landowner permit." : o.acc === "part" ? `Only part of this stretch is recorded as open${o.u ? ` (${esc(o.u)})` : ""}. The rest is private or unknown: ask the owner first.` : o.acc === "private" ? "Recorded as private or closed. Don't enter without the owner's permission." : "The map doesn't know who owns the banks. Treat it as private and ask first."}</p>
<p><b>Check in person${open ? "" : ", with permission"}:</b> ${check(o)}.</p>${math(o)}</div>`;
    live(o, d, f, g);
    return d;
  }
  // "Now": the paired gauge's flow against the same days in its whole record (BIG.q: its 10, 25, 50, 75, 90% marks every 5 days)
  function flow(id, G) {
    const c = G.cur(id), q = c && c.q; if (!q || q[0] == null || Date.now() - q[1] > 6 * 3600e3 || !BIG.q[id]) return null;
    const d = new Date(), day = Math.floor((Date.UTC(2001, d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / 864e5), m = BIG.q[id][Math.min(72, Math.floor(day / 5))];
    return {k: m.filter(v => q[0] >= v).length, at: q[1]};
  }
  async function live(o, d, r, g) {
    const G = window.gaugeLive, ask = [o.hw && o.hw.g, g].filter(Boolean);
    if (G && ask.length) try { await Promise.race([G.refresh(ask), new Promise(ok => setTimeout(ok, 8000))]); } catch (e) { console.warn("gauge", e); }
    const c = G && g && G.cur(g), w = c && c.w && c.w[0] != null && Date.now() - c.w[1] < 6 * 3600e3 ? c.w : null, temp = `<p><b>Water temperature now:</b> ${findTrout.water(w, r && r.T)}</p>`;
    const f = G && o.hw && flow(o.hw.g, G), m = new Date().getMonth(), hot = m >= 5 && m <= 8 && o.t !== "C" && o.T[0] + o.T[1] >= 68;
    d.querySelector(".now").innerHTML = (f && f.k >= 5 ? `<p class="w"><b>Now:</b> high water for the date, by the ${esc(o.hw.gn)} gauge (estimated). Stay out of the current.${o.t === "S" ? " A fish could be moving in, if it is deep enough: unknown." : ""}</p>` :
      `<p><b>Now:</b> ${!o.hw ? "a dam sets the flow. It can rise fast, so check the release first" : !f ? "flow unknown, no fresh gauge reading" : ["very low", "low", "a bit below normal", "normal to a bit high", "higher than normal"][f.k] + ` for the date, by the ${esc(o.hw.gn)} gauge (estimated)`}.</p>`) + temp +
      (hot ? `<p class="w">This water can pass 68°F in summer. Don't fish for trout at 68 or warmer.</p>` : "");
  }
  window.bigTrout = {about, warn: seasonWarn};
})();
