// "Big Trout": the 25 best stretches for a big brown or rainbow, by the score built in big-trout-build/ (README there).
// What a stretch could hold is fixed; "Now" is read from a gauge when the list opens. A guess is always called one.
(function () {
  "use strict";
  const SHOW_PRIVATE = true;      // the one switch: false leaves private and unknown land out of the whole view
  const TOP = 25, TYPE = {R: "Resident", S: "Seasonal", C: "Confluence"};
  const ACC = {public: ["Likely public", "g"], permit: ["Permit required", "y"], part: ["Partly public", "y"], private: ["Private or closed", "r"], unknown: ["Access unknown", "r"]};
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const F = {sp: "any", t: "", c: "", acc: "", dr: "", co: ""};
  const shut = o => o.acc === "private" || o.acc === "unknown";
  const isOpen = o => o.acc === "public" || o.acc === "permit";
  const val = o => F.sp === "brown" ? o.s[0] : F.sp === "rainbow" ? (o.g[1] === "Fail" ? 0 : o.s[1]) : Math.max(...o.s);
  const pass = (rows, f, show) => rows.filter(o => (show || !shut(o)) && (!f.t || o.t === f.t) && (!f.c || o.c === f.c) && (!f.co || o.co === f.co) && (!f.dr || (o.dr != null && o.dr <= +f.dr)) &&
    (!f.acc || (f.acc === "ok" ? o.acc === "public" || o.acc === "permit" : f.acc === "shut" ? shut(o) : o.acc === f.acc)));
  if (typeof document === "undefined") { module.exports = {pass}; return; }
  const pick = () => pass(BIG.rows, F, SHOW_PRIVATE).filter(o => val(o) > 0).sort((a, b) => val(b) - val(a) || a.id - b.id).slice(0, TOP);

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
  const math = o => { const i = F.sp === "rainbow" || (F.sp === "any" && o.s[1] > o.s[0]) ? 1 : 0;
    return `<table class="bt-m"><caption>${i ? "Rainbow" : "Brown"} trout score</caption>${Object.keys(NAME).map(k => `<tr><td>${NAME[k]}</td><td>${o.p[k][i] == null ? "not counted" : `${o.p[k][i].toFixed(1)} of ${BIG.W[k]}`}</td></tr>`).join("")}${o.pen ? `<tr><td>Water quality or ice</td><td>−${o.pen}</td></tr>` : ""}<tr><th>${o.av < 100 ? `Scaled up from the ${o.av} points that count here` : "Total"}</th><th>${o.s[i]}</th></tr></table>`; };

  // ---- the panel
  let P = null, map = null, opts = null, marks = [], shown = [], opener = null, seq = 0, was = null;   // was: the map's view when the list was turned on
  const CSS = `
:is(#bt-open,#bt-off){flex:none;width:100%;min-height:44px;margin:8px 0 0;padding:0 14px;border:2px solid var(--river);border-radius:22px;background:var(--river);color:#fff;font-weight:700;font-size:16px;white-space:nowrap;cursor:pointer}
#bt #bt-off{width:auto;margin:0 16px 6px;background:#fff;color:var(--river)}
:is(#bt-open,#bt-off) i{display:inline-block;vertical-align:-5px;margin:0 8px;width:40px;height:22px;border-radius:11px;border:2px solid currentColor;padding:2px;box-sizing:border-box}:is(#bt-open,#bt-off) i::before{content:"";display:block;width:14px;height:14px;border-radius:7px;background:currentColor}
#bt-off i{background:var(--river);border-color:var(--river)}#bt-off i::before{background:#fff;margin-left:auto}
@media (max-width:640px){#shell-home:not(.open) #bt-open{display:none}.bt-on #shell-home,.bt-on #shell-tabs{visibility:hidden}}
#bt{position:fixed;z-index:8;left:0;right:0;bottom:0;height:60vh;display:flex;flex-direction:column;background:#fff;border-radius:18px 18px 0 0;box-shadow:0 -3px 16px rgba(0,0,0,.2);font-size:16px;line-height:1.4;color:var(--ink)}
#bt[hidden],.pop-open #bt,.sh-saved #bt-open{display:none}
#bt .h{flex:none;display:flex;align-items:center;gap:8px;padding:8px 8px 4px 16px}#bt h2{flex:1;margin:0;font-size:20px;outline:0}
#bt button{font-size:16px;cursor:pointer}#bt .x{width:44px;height:44px;border:0;border-radius:22px;background:#eef2e6;color:var(--ink)}
#bt .b{overflow-y:auto;min-height:0;padding:0 16px calc(16px + env(safe-area-inset-bottom))}
#bt .f{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 8px}#bt label{font-size:14px;color:var(--soft)}#bt select{display:block;width:100%;min-height:44px;border:1.5px solid var(--spruce);border-radius:12px;background:#fff;font-size:16px;padding:0 8px;color:var(--ink)}
#bt p{margin:6px 0}#bt .dm{font-size:14px;color:var(--soft)}#bt .w{background:#fff3d6;color:#5c3a00;border-radius:10px;padding:8px 10px}
#bt .c{border-top:1px solid #d5dcc6;padding:10px 0}#bt .c.on{background:var(--land);box-shadow:-16px 0 var(--land),16px 0 var(--land)}
#bt .nm{display:flex;gap:12px;align-items:center;width:100%;min-height:44px;border:0;background:none;padding:0;text-align:left;color:inherit}#bt .nm>span:nth-child(2){flex:1;min-width:0}#bt .nm b{font-size:17px;line-height:1.25;display:block}
#bt .bd{display:inline-block;border-radius:7px;padding:3px 8px 1px;font-weight:600;font-size:14px;margin:4px 4px 0 0;background:var(--land);color:var(--spruce)}#bt .bd.y{background:#fff3d6;color:#6b4400}#bt .bd.r{background:#fbe3dd;color:#8c1f0c}
#bt summary{min-height:44px;display:flex;align-items:center;color:var(--river);font-weight:600;cursor:pointer}#bt .bt-m{width:100%;border-collapse:collapse}#bt .bt-m :is(td,th){padding:3px 0;text-align:left;border-top:1px solid #e3e8d8}#bt .bt-m :is(td,th):last-child{text-align:right;white-space:nowrap}#bt caption{text-align:left;font-weight:700}
#bt .go{min-height:44px;border:1.5px solid var(--spruce);border-radius:22px;background:#fff;color:var(--spruce);font-weight:600;padding:3px 14px 0}
.rk-pin.shut{border-style:dashed}.bt-on .rk-m:not(.bt-p){display:none}
@media (min-width:641px){#bt{top:72px;right:auto;width:400px;height:auto;border-radius:0;box-shadow:none;z-index:6}.bt-on #shell-home,.bt-on #shell-tabs{visibility:hidden}}`;
  const $ = s => P.querySelector(s), SWITCH = on => `<span>Big Trout: the top ${TOP}</span><i aria-hidden="true"></i><span>${on ? "On" : "Off"}</span>`;
  const pin = (o, i) => `<span class="rk-pin ${isOpen(o) ? "rk-any" : "rk-gold shut"}">${i + 1}</span>`;
  const sel = (k, what, list) => `<label>${what}<select data-k="${k}">${list.map(([v, t]) => `<option value="${v}"${F[k] === v ? " selected" : ""}>${t}</option>`).join("")}</select></label>`;
  function card(o, i) {
    const a = ACC[o.acc], open = isOpen(o);
    return `<article class="c" data-i="${i}"><button type="button" class="nm" data-a="map">${pin(o, i)}<span><b>${esc(o.n)}</b><span class="dm">${esc(o.co)} · ${TYPE[o.t]}${o.w ? ", " + esc(o.w) : ""}${o.trib ? ` at ${esc(o.trib.replace(/^U/, "u"))}` : ""}</span></span><span class="rk-s">${val(o)}</span></button>
<span class="bd">${o.c} confidence</span><span class="bd ${a[1]}">${a[0]}</span>${o.dr != null ? `<span class="dm">${o.dr} min drive</span>` : ""}
<p>${esc(why(o))}</p><p><b>Why it might not:</b> ${whyNot(o)}</p><div class="now" aria-live="polite"></div>
<details><summary>Details and the math</summary>
<p><b>Holding it back:</b> ${LIM[o.lim]}.</p><p><b>Best months:</b> ${months(o)}.</p>
<p><b>Summer water:</b> ${esc(temp(o))}. ${o.T[3] ? `Warmest week ${deg(o.T[3])} on average${o.T[4] ? `, ${deg(o.T[4])} at the daily high` : ""}. ` : ""}Browns: ${o.g[0].toLowerCase()}. Rainbows: ${o.g[1].toLowerCase()}, using the brown limit.</p>
<p><b>Dry year:</b> ${o.dry == null ? "low flow unknown" : `about ${o.dry} cfs, estimated`}. ${o.lime == null ? "" : `${o.lime}% of its basin is limestone.`}${o.sq >= .1 ? ` State-measured springs add about ${o.sq} cfs upstream.` : ""}</p>
<p><b>Way in:</b> ${o.t === "C" || !o.rm ? "It is on the trout river itself." : o.rm == null ? "No quality trout river found within 15 miles downstream." : `${o.rm} mi to ${esc(o.rv)}. ${o.bar.length ? "Barriers: " + o.bar.map(b => `${esc(b[0])}, ${b[1]} mi down`).join("; ") : "No barrier on record"}${o.un2 ? `, ${o.un2} crossing${o.un2 > 1 ? "s" : ""} not surveyed` : ""}. Dry spots are only known where mapped.`}</p>
${o.hw ? `<p><b>High water:</b> estimated from the ${esc(o.hw.gn)} gauge ${o.hw.km} mi away (${o.hw.ga} sq mi, records from ${o.hw.from}). ${o.hw.last ? `Last window: ${day(o.hw.last[0])}${o.hw.last[1] !== o.hw.last[0] ? " to " + day(o.hw.last[1]) : ""}. ` : ""}About ${Math.round(o.hw.per)} a year, each a run of days in the top 10% for the date. Whether it is deep enough to swim: unknown.</p>` : `<p><b>High water:</b> set by the dam, so no natural window.</p>`}
<p><b>Records:</b> ${o.rec ? "The state or a fish survey names wild brown or rainbow trout here. That doesn't prove big ones." : "No wild brown or rainbow record here."}${o.st ? " It is also stocked." : ""} Fish size: unknown.</p>
<p><b>Access:</b> ${o.acc === "public" ? `The map's land records show ${esc(o.u)} as open. Check before you go.${o.hk != null ? ` About a ${Math.max(1, o.hk)} min walk.` : ""}` : o.acc === "permit" ? "Private land, open only with the free state landowner permit." : o.acc === "part" ? `Only part of this stretch is recorded as open${o.u ? ` (${esc(o.u)})` : ""}. The rest is private or unknown: ask the owner first.` : o.acc === "private" ? "Recorded as private or closed. Don't enter without the owner's permission." : "The map doesn't know who owns the banks. Treat it as private and ask first."}</p>
<p><b>Check in person${open ? "" : ", with permission"}:</b> ${check(o)}.</p>${math(o)}</details></article>`;
  }
  function draw() {
    clear(); shown = pick(); const my = ++seq, n = shown.filter(o => !isOpen(o)).length;
    $(".list").innerHTML = `<p class="dm">${shown.length ? `${shown.length} stretches${n ? `, ${n} on land that is partly or all private, or unknown (gold, dashed pins)` : ""}` : "Nothing fits those filters."}</p>${shown.map(card).join("")}`;
    if (!shown.length) return;
    const b = new maplibregl.LngLatBounds(), fc = {type: "FeatureCollection", features: shown.map(o => ({type: "Feature", properties: {s: !isOpen(o)}, geometry: {type: "MultiLineString", coordinates: o.l}}))};
    if (!map.getSource("bt")) {
      map.addSource("bt", {type: "geojson", data: fc});
      const W = (a, z) => ["interpolate", ["linear"], ["zoom"], 9, a, 15, z], L = {"line-cap": "round", "line-join": "round"};
      map.addLayer({id: "bt-c", type: "line", source: "bt", layout: L, paint: {"line-color": "#10332e", "line-width": W(7, 16)}});
      map.addLayer({id: "bt-l", type: "line", source: "bt", layout: L, paint: {"line-color": ["case", ["get", "s"], "#f2b632", "#fff"], "line-width": W(3, 8)}});
    } else map.getSource("bt").setData(fc);
    opts.isolate({m: ["in", ["id"], ["literal", shown.map(o => o.id)]]});
    shown.forEach((o, i) => { const e = document.createElement("button"); e.type = "button"; e.className = "rk-m bt-p"; e.innerHTML = pin(o, i); e.setAttribute("aria-label", `${i + 1}, ${o.n}, ${ACC[o.acc][0]}`);
      e.onclick = ev => { ev.stopPropagation(); focus(i, true); }; const at = o.tl || o.l[0][o.l[0].length >> 1];
      marks.push(new maplibregl.Marker({element: e}).setLngLat(at).addTo(map)); b.extend(at); });
    map.fitBounds(b, {padding: pad(), maxZoom: 13, duration: 700}); live(my);
  }
  const pad = () => phoneMap.is() ? phoneMap.pad(phoneMap.half()) : {top: 70, left: 420, right: 70, bottom: 60};
  function focus(i, scroll) {
    P.querySelectorAll(".c").forEach(c => c.classList.toggle("on", +c.dataset.i === i)); marks.forEach((m, j) => m.getElement().classList.toggle("on", j === i));
    if (scroll) $(`.c[data-i="${i}"]`).scrollIntoView({block: "start"});
    const b = new maplibregl.LngLatBounds(); shown[i].l.flat().forEach(q => b.extend(q)); map.fitBounds(b, {padding: pad(), maxZoom: 14.5, duration: 700});
  }
  function clear() { marks.forEach(m => m.remove()); marks = []; shown = []; if (map.getSource("bt")) map.getSource("bt").setData({type: "FeatureCollection", features: []}); opts.isolate(null); }
  // "Now": the paired gauge's flow against the same days in its whole record (BIG.q: its 10, 25, 50, 75, 90% marks every 5 days)
  function flow(id, G) {
    const c = G.cur(id), q = c && c.q; if (!q || q[0] == null || Date.now() - q[1] > 6 * 3600e3 || !BIG.q[id]) return null;
    const d = new Date(), day = Math.floor((Date.UTC(2001, d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / 864e5), m = BIG.q[id][Math.min(72, Math.floor(day / 5))];
    return {k: m.filter(v => q[0] >= v).length, at: q[1]};
  }
  async function live(my) {
    const G = window.gaugeLive, ids = [...new Set(shown.map(o => o.hw && o.hw.g).filter(Boolean))];
    if (G && ids.length) try { await Promise.race([G.refresh(ids), new Promise(ok => setTimeout(ok, 8000))]); } catch (e) { console.warn("gauge", e); }
    if (my !== seq) return;
    P.querySelectorAll(".c").forEach(c => { const o = shown[+c.dataset.i], f = G && o.hw && flow(o.hw.g, G), m = new Date().getMonth(), hot = m >= 5 && m <= 8 && o.t !== "C" && o.T[0] + o.T[1] >= 68;
      c.querySelector(".now").innerHTML = (f && f.k >= 5 ? `<p class="w"><b>Now:</b> high water for the date, by the ${esc(o.hw.gn)} gauge (estimated). Stay out of the current.${o.t === "S" ? " A fish could be moving in, if it is deep enough: unknown." : ""}</p>` :
        `<p class="dm"><b>Now:</b> ${!o.hw ? "a dam sets the flow. It can rise fast, so check the release first" : !f ? "flow unknown, no fresh gauge reading" : ["very low", "low", "a bit below normal", "normal to a bit high", "higher than normal"][f.k] + ` for the date, by the ${esc(o.hw.gn)} gauge (estimated)`}. Water temperature now: unknown.</p>`) +
        (hot ? `<p class="w">This water can pass 68°F in summer. Don't fish for trout at 68 or warmer.</p>` : ""); });
  }
  async function open() {
    if (!P) {
      P = document.createElement("section"); P.id = "bt"; P.setAttribute("aria-label", "Big Trout");
      P.innerHTML = `<div class="h"><h2 tabindex="-1">Big Trout, top ${TOP}</h2><button type="button" class="x" data-a="close" aria-label="Close Big Trout">✕</button></div><button type="button" id="bt-off" data-a="close" role="switch" aria-checked="true" aria-label="Big Trout, the top ${TOP}">${SWITCH(true)}</button><div class="b"><div class="top"><p role="status">Loading the list.</p></div><div class="list"></div></div>`;
      P.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (!b) return; b.dataset.a === "close" ? close() : b.dataset.a === "again" ? fill() : focus(+b.closest(".c").dataset.i); });
      P.addEventListener("change", e => { F[e.target.dataset.k] = e.target.value; draw(); });
      P.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
      document.getElementById("shell-side").appendChild(P);
    }
    was = {center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), padding: map.getPadding()};
    P.hidden = false; document.body.classList.add("bt-on"); $("h2").focus({preventScroll: true}); fill();
  }
  async function fill() {
    try { if (!window.BIG) await window.StreamsLoad.script("big_trout_data.js"); } catch (e) { console.error(e); }
    if (P.hidden) return;
    if (!window.BIG) { $(".top").innerHTML = `<p class="w" role="alert">The list didn't load. Check your connection.</p><button type="button" class="go" data-a="again">Try again</button>`; return; }
    const s = seasonWarn();
    $(".top").innerHTML = `<p>Places that could hold a big trout, not proof that one is there. Most of it is estimated.</p>${s ? `<p class="w">${s}</p>` : ""}<div class="f">
${sel("sp", "Fish", [["any", "Brown or rainbow"], ["brown", "Brown"], ["rainbow", "Rainbow"]])}${sel("t", "Type", [["", "All types"], ["R", "Resident"], ["S", "Seasonal"], ["C", "Confluence"]])}
${sel("acc", "Access", [["", SHOW_PRIVATE ? "All, marked" : "Public or partly"], ["ok", "Public or permit"], ["part", "Partly public"], ...(SHOW_PRIVATE ? [["shut", "Private or unknown"]] : [])])}${sel("dr", "Drive", [["", "Any drive"], ["30", "Up to 30 min"], ["60", "Up to 1 hour"], ["90", "Up to 1½ hours"], ["120", "Up to 2 hours"]])}
${sel("c", "Confidence", [["", "Any"], ["High", "High"], ["Medium", "Medium"], ["Low", "Low"]])}${sel("co", "County", [["", "All of the map"], ...[...new Set(BIG.rows.map(o => o.co))].sort((a, b) => (a === "West Virginia") - (b === "West Virginia") || a.localeCompare(b)).map(c => [c, c.replace(/ County$/, "")])])}</div>
<details><summary>What the words mean</summary><p><b>Resident:</b> could support a big trout all year. <b>Seasonal:</b> a big trout from a connected river could use it part of the year. <b>Confluence:</b> the spot in a river where a cold creek comes in.</p><p>The rainbow summer limit is borrowed from brown trout studies in Michigan and Wisconsin.</p></details>`;
    draw();
  }
  function close() { seq++; clear(); P.hidden = true; document.body.classList.remove("bt-on"); map.easeTo({...was, duration: 700}); opener.focus(); }
  window.bigTrout = {
    // o: {map, isolate(s)}: the page's map, and what fades all but the reaches given
    init(o) {
      opts = o; map = o.map; const seg = document.querySelector("#shell-home .sh-seg"); if (!seg || opener) return;
      const st = document.createElement("style"); st.textContent = phoneMap.media(CSS); document.head.appendChild(st);
      opener = document.createElement("button"); opener.type = "button"; opener.id = "bt-open"; opener.setAttribute("role", "switch"); opener.setAttribute("aria-checked", "false"); opener.setAttribute("aria-label", `Big Trout, the top ${TOP}`); opener.innerHTML = SWITCH(false); opener.onclick = open; seg.after(opener);
    },
  };
})();
