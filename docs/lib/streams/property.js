// Property lines and the land card's owner, permission letter and permission log, on the Lexington map (2D and 3D).
//   propertyMaplibre(map)          the "Property lines" layer: the states' original parcel lines, fetched for the squares on
//                                  screen from zoom PZ and never moved or smoothed; returns {ids, shown} for the layer list
//   property.slot(lat, lon, k)     the owner's part of a land card, filled once the card is in the page (k: the land's class)
//   property.along(id, el, btn)    the parcels on each bank of a creek's stretch, in order, and where it passes a line
//   property.popup(lat, lon)       a card for a spot with no land record under it
// Owners come from owners.js, one tapped spot at a time. The log stays in this browser (localStorage), never sent.
(function () {
  "use strict";
  const PZ = 13, GRID = 14, MAX = 48, LINE = "#b3261e";
  const WV = "https://gis.transportation.wv.gov/arcgis/rest/services/Economic/MapServer/5";
  // west of this the two states' lines both may be on screen: West Virginia is asked only inside its own box
  const inWV = b => b[0] < -77.7 && b[2] > -82.7 && b[3] > 37.2;
  // Rappahannock County isn't in Virginia's layer: its lines come from the regional commission's public copy, in its own box
  const inRP = b => b[0] < -77.9 && b[2] > -78.4 && b[1] < 38.9 && b[3] > 38.5, PF = "FID,NEWPARCELI";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const row = (a, b) => b ? `<tr><td>${a}</td><td>${b}</td></tr>` : "";
  const day = d => /^\d{4}-\d\d-\d\d$/.test(d || "") ? new Date(d + "T12:00:00").toLocaleDateString("en-US", {year: "numeric", month: "short", day: "numeric"})
    : /^\d{4}-\d\d$/.test(d || "") ? new Date(d + "-15T12:00:00").toLocaleDateString("en-US", {year: "numeric", month: "long"}) : d || "";
  const iso = ms => ms ? new Date(ms).toISOString().slice(0, 10) : "";
  const none = () => ({type: "FeatureCollection", features: []});
  const tidy = s => String(s || "").replace(/\s+/g, " ").trim();
  let M = null, on = false;

  // ---- the lines ----
  const VF = "OBJECTID,FIPS,LOCALITY,PARCELID,PTM_ID,LASTUPDATE", WF = "OBJECTID,GISPID,Label,Acres_C";
  const squares = new Map();                       // "x:y" -> Map(id -> feature), or a promise while it loads
  const lon = x => x / 2 ** GRID * 360 - 180, lat = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** GRID))) * 180 / Math.PI;
  const tx = l => Math.floor((l + 180) / 360 * 2 ** GRID), ty = l => Math.floor((1 - Math.asinh(Math.tan(l * Math.PI / 180)) / Math.PI) / 2 * 2 ** GRID);
  async function pages(url, p) {
    const out = [];
    for (let off = 0; off < 20000;) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
      let j;
      try {
        const r = await fetch(url + "/query?" + new URLSearchParams(Object.assign({f: "geojson", outSR: "4326", geometryPrecision: "7", resultOffset: String(off)}, p)), {signal: c.signal});
        j = await r.json();
      } finally { clearTimeout(t); }
      if (j.error || !j.features) throw new Error((j.error || {}).message || "no features");
      out.push(...j.features);
      if (!(j.exceededTransferLimit || (j.properties || {}).exceededTransferLimit) || !j.features.length) break;
      off += j.features.length;
    }
    return out;
  }
  const env = b => ({geometry: b.join(","), geometryType: "esriGeometryEnvelope", inSR: "4326", spatialRel: "esriSpatialRelIntersects"});
  const shape = (f, st) => {
    const a = f.properties;
    // the state writes Madison's numbers with the map and lot run on again at the end ("22  9229" for the county's 22 9)
    if (a.FIPS === "51113" || a.FIPS === 51113) ["PARCELID", "PTM_ID"].forEach(k => { a[k] = String(a[k] || "").replace(/^(\d+)(\S*\s.*?)(\S+)\1\3$/, "$1$2$3"); });
    f.properties = st === "RP" ? {k: "RP" + a.FID, st: "VA", fips: "51157", loc: "Rappahannock County", pid: tidy(a.NEWPARCELI), ptm: "", rp: 1} : st === "VA" ? {k: "VA" + a.OBJECTID, st, fips: a.FIPS, loc: a.LOCALITY, pid: a.PARCELID, ptm: a.PTM_ID, upd: iso(a.LASTUPDATE)}
                               : {k: "WV" + a.OBJECTID, st, loc: "West Virginia", pid: a.GISPID, ptm: a.Label, ac: a.Acres_C};
    return f;
  };
  // (Virginia's layer also holds a few road and river polygons with no parcel number, one of them a county wide: left out)
  const fetchBox = b => Promise.all([pages(owners.LINES, Object.assign({where: "PARCELID IS NOT NULL", outFields: VF}, env(b))).then(l => l.map(f => shape(f, "VA"))),
    inWV(b) ? pages(WV, Object.assign({where: "1=1", outFields: WF}, env(b))).then(l => l.map(f => shape(f, "WV"))) : [],
    inRP(b) ? pages(owners.RAPP, Object.assign({where: "1=1", outFields: PF}, env(b))).then(l => l.map(f => shape(f, "RP"))) : []]).then(l => l.flat());
  // a square kept with a saved view (saveLines): read when the services can't be reached
  const CACHE = "streams-tiles-v1", addr = (x, y) => new URL("prop-lines/" + GRID + "/" + x + "/" + y, location.href).href;
  const kept = async (x, y) => { try { const r = await caches.match(addr(x, y), {cacheName: CACHE, ignoreVary: true}); return r ? await r.json() : null; } catch (e) { return null; } };
  const boxOf = (x, y) => [lon(x), lat(y + 1), lon(x + 1), lat(y)];
  // one square as a Map of its parcels, from memory, the service or a saved view
  function square(x, y) {
    const key = x + ":" + y;
    if (!squares.has(key)) squares.set(key, fetchBox(boxOf(x, y)).catch(async e => { const l = await kept(x, y); if (!l) throw e; return l; })
      .then(l => { const s = new Map(l.map(f => [f.properties.k, f])); squares.set(key, s); return s; }, e => { squares.delete(key); throw e; }));
    return Promise.resolve(squares.get(key));
  }
  const cellsOf = b => { const o = []; for (let x = tx(b[0]); x <= tx(b[2]); x++) for (let y = ty(b[3]); y <= ty(b[1]); y++) o.push([x, y]); return o; };
  // "This view" (offline.js, map_tiles.js saveView) keeps the property lines too: shapes and parcel numbers, no owners
  const MOST = 250, MEAN = 90e3;       // squares a view may bring, and about how big one is, for the size shown before saving
  function saveLines() {
    const T = window.StreamsTiles;
    if (!T || T.lines) return;
    T.lines = 1;
    const {estimate, saveView, templates} = T, sq = b => { const l = cellsOf([b[0][1], b[0][0], b[1][1], b[1][0]]); return l.length > MOST ? [] : l; };
    T.estimate = b => { const e = estimate(b), n = sq(b).length; return {n: e.n + n, bytes: e.bytes + n * MEAN}; };
    T.templates = () => [...templates(), [new URL("prop-lines/", location.href).href + "{z}/{x}/{y}", GRID, GRID]];
    T.saveView = async (b, job) => {
      const o = await saveView(b, job), l = sq(b), cache = await caches.open(CACHE);
      if (!l.length) say("Property lines weren't saved: zoom in to save a smaller view");
      let i = 0, done = 0;
      await Promise.all([1, 2, 3].map(async () => { while (i < l.length) {
        const [x, y] = l[i++];
        job.check();
        try { const t = new Blob([JSON.stringify([...(await square(x, y)).values()])]); await cache.put(addr(x, y), new Response(t)); o.bytes += t.size; }
        catch (e) { if (job.signal.aborted || (e && e.name === "QuotaExceededError")) throw e; o.failed++; }
        job.progress(++done, l.length, "property lines");
      } }));
      o.n += l.length;
      return o;
    };
  }
  let pending = 0, failed = false, soon = 0;
  function draw() {
    if (!on || !M.getSource("prop")) return;
    if (M.getZoom() < PZ) return;
    const b = M.getBounds(), want = [];
    for (let x = tx(b.getWest()); x <= tx(b.getEast()); x++) for (let y = ty(b.getNorth()); y <= ty(b.getSouth()); y++) want.push([x, y]);
    // a tilted 3D view reaches to the horizon: the squares nearest the middle of the screen (MAX of them)
    const c = M.getCenter(), cx = (c.lng + 180) / 360 * 2 ** GRID - .5, cy = ty(c.lat);
    want.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy)).splice(MAX);
    const all = new Map();
    want.forEach(([x, y]) => {
      const key = x + ":" + y, sq = squares.get(key);
      if (sq instanceof Map) { sq.forEach((f, k) => all.set(k, f)); return; }
      if (sq) return;
      pending++;
      square(x, y).then(() => { failed = false; }, () => { failed = true; }).finally(() => { if (!--pending && failed) say(); if (!soon) soon = setTimeout(() => { soon = 0; draw(); }, 400); });
    });
    // shortcut: every square seen stays in memory (about 0.1 MB each), drop the oldest if long sessions get slow
    M.getSource("prop").setData({type: "FeatureCollection", features: [...all.values()]});
  }
  let said = 0;
  function say(t) {
    if (!t && Date.now() - said < 60000) return;
    if (!t) said = Date.now();
    if (window.mapShell && mapShell.on) mapShell.toast(t || (navigator.onLine === false ? "Property lines need a connection" : "Property lines didn't load. Move the map to try again."));
  }
  window.propertyMaplibre = function (map) {
    M = map;
    const vis = {visibility: "none"};
    map.addSource("prop", {type: "geojson", data: none(), tolerance: 0, maxzoom: 18});
    map.addSource("prop-sel", {type: "geojson", data: none(), tolerance: 0, maxzoom: 18});
    map.addLayer({id: "prop-f", type: "fill", source: "prop", minzoom: PZ, layout: vis, paint: {"fill-color": LINE, "fill-opacity": 0.01}});
    map.addLayer({id: "prop-c", type: "line", source: "prop", minzoom: PZ, layout: {...vis, "line-join": "round"},
      paint: {"line-color": "#fff", "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1.4, 17, 3.2], "line-opacity": 0.75}});
    map.addLayer({id: "prop-o", type: "line", source: "prop", minzoom: PZ, layout: {...vis, "line-join": "round"},
      paint: {"line-color": LINE, "line-width": ["interpolate", ["linear"], ["zoom"], 13, 0.6, 17, 1.4]}});
    map.addLayer({id: "prop-sel-f", type: "fill", source: "prop-sel", paint: {"fill-color": "#ffd43b", "fill-opacity": 0.18}});
    map.addLayer({id: "prop-sel", type: "line", source: "prop-sel", layout: {"line-join": "round"}, paint: {"line-color": "#f08c00", "line-width": 3}});
    map.addSource("prop-x", {type: "geojson", data: none()});
    map.addLayer({id: "prop-x", type: "circle", source: "prop-x", paint: {"circle-radius": 5, "circle-color": "#ffd43b", "circle-stroke-color": "#1b2a30", "circle-stroke-width": 1.5}});
    map.on("moveend", draw);
    saveLines();
    whereAmI();
    window.addEventListener("online", draw);
    return {ids: ["prop-f", "prop-c", "prop-o"], shown(v) { on = v; if (v) { draw(); if (M.getZoom() < PZ && window.mapShell && mapShell.on) mapShell.toast("Zoom in to see property lines"); } }};
  };

  // ---- the owner's part of the card ----
  function area(g) {                               // acres on the sphere, holes taken off
    const ring = r => { let s = 0; for (let i = 0; i + 1 < r.length; i++) s += (r[i + 1][0] - r[i][0]) * Math.PI / 180 * (2 + Math.sin(r[i][1] * Math.PI / 180) + Math.sin(r[i + 1][1] * Math.PI / 180)); return Math.abs(s * 6371008.8 ** 2 / 2); };
    return (g.type === "Polygon" ? [g.coordinates] : g.coordinates).reduce((t, p) => t + p.reduce((u, r, i) => u + (i ? -ring(r) : ring(r)), 0), 0) / 4046.856;
  }
  const inside = (g, x, y) => (g.type === "Polygon" ? [g.coordinates] : g.coordinates).some(p => p.reduce((n, r) => {
    for (let i = 0; i + 1 < r.length; i++) { const [a, b] = [r[i], r[i + 1]]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) n = !n; }
    return n;
  }, false));
  async function parcelAt(la, lo) {
    const sq = squares.get(tx(lo) + ":" + ty(la));
    if (sq instanceof Map) { const l = [...sq.values()].filter(f => inside(f.geometry, lo, la)); if (l.length) return l; }
    const p = owners.at(la, lo), ask = (u, w, o, st) => pages(u, Object.assign({where: w, outFields: o}, p)).then(l => l.map(f => shape(f, st)));
    let va;
    try { va = await ask(owners.LINES, "PARCELID IS NOT NULL", VF, "VA"); }
    catch (e) { const l = await kept(tx(lo), ty(la)); if (!l) throw e; return l.filter(f => inside(f.geometry, lo, la)); }
    if (!va.length && inRP([lo, la, lo, la])) va = await ask(owners.RAPP, "1=1", PF, "RP");
    return va.length || !inWV([lo, la, lo, la]) ? va : ask(WV, "1=1", WF, "WV");
  }
  async function wvOwner(la, lo) {
    const l = await owners.ask(WV, Object.assign({outFields: "FullOwnerName,Sensitive"}, owners.at(la, lo)));
    const src = "West Virginia tax parcels (WVDOT)", asof = "tax year 2025", a = (l[0] || {}).attributes || {};
    if (a.Sensitive) return {st: "norecord", why: "The state withholds this owner's name.", src, asof};
    return tidy(a.FullOwnerName) ? {st: "ok", owner: tidy(a.FullOwnerName), src, asof} : {st: "norecord", why: "The record has no owner's name.", src, asof};
  }
  const LAW = `<div class="dm" style="margin-top:6px">Virginia law: fishing on someone's land needs their consent (<a href="https://law.lis.virginia.gov/vacode/title18.2/chapter5/section18.2-132/" target="_blank" rel="noopener">§ 18.2-132</a>). ` +
    `Posted land needs it in writing, or the owner with you (<a href="https://law.lis.virginia.gov/vacode/title18.2/chapter5/section18.2-134/" target="_blank" rel="noopener">§ 18.2-134</a>). ` +
    `DWR has <a href="https://dwr.virginia.gov/fishing/trout/landowner-permits/" target="_blank" rel="noopener">free permits</a> for a few private waters.</div>`;
  const cards = new Map(); let seq = 0;
  // k: 0 public, 1 conservation, 2 tribal, 3 private; e: a private easement
  function slot(la, lo, k, e) {
    const id = "prop" + ++seq;
    cards.set(id, {la, lo, k, e});
    setTimeout(() => fill(id), 0);
    return `<div class="prop" id="${id}"><div class="dm" role="status" style="padding:6px 0">Looking up the parcel…</div></div>`;
  }
  async function fill(id) {
    const c = cards.get(id), el = () => document.getElementById(id);
    if (!el()) { cards.delete(id); return; }
    const again = m => { const n = el(); if (!n) return;
      n.innerHTML = `<div class="warn" role="status" style="padding:6px 0">${m}</div><button type="button" class="prop-b">Try again</button>`;
      n.querySelector("button").onclick = () => { n.innerHTML = `<div class="dm" role="status">Looking up the parcel…</div>`; fill(id); }; };
    let l;
    try { l = await parcelAt(c.la, c.lo); }
    catch (e) { return again(navigator.onLine === false ? "Owner lookup needs a connection." : "The parcel service didn't answer."); }
    if (!el()) return;
    if (!l.length) { el().innerHTML = `<div class="dm" style="padding:6px 0">No tax parcel is recorded at this spot. It may be a road, a river or a county with no published lines.</div>`; return; }
    l.sort((a, b) => area(a.geometry) - area(b.geometry));
    const f = l[0], p = f.properties, va = p.st === "VA", ac = p.ac || area(f.geometry);
    select(f, el());
    const num = v => { const t = tidy(v); return t === "0" ? "" : t; };       // some counties leave it blank or 0
    const alt = num(p.ptm), pid = num(p.pid) || alt, rec = window.landRecord ? landRecord(va ? p.loc : null, c.la, c.lo) : "";
    const lines = p.rp ? "Rappahannock-Rapidan Regional Commission's copy of the county's parcels, date not recorded" : va ? `Virginia parcel map (VGIN)${p.upd ? ", updated " + day(p.upd) : ""}` : "West Virginia tax parcels (WVDOT), tax year 2025";
    c.pid = pid || "no number recorded"; c.key = pid ? (va ? p.fips : "WV") + ":" + pid : null; c.loc = va ? p.loc : "West Virginia";
    el().innerHTML = `<table>${row(c.k === 3 || c.k == null ? "Owner" : "Owner in county record", `<span class="prop-own" role="status"><span class="dm">Looking up…</span></span>`)}` +
      row("Parcel ID", pid ? `${esc(pid)}${alt && alt !== pid ? ` <span class="dm">(map no. ${esc(alt)})</span>` : ""} <button type="button" class="prop-b sm" data-a="copy">Copy</button>` : "Not recorded") +
      row("Size", `${ac < 10 ? ac.toFixed(1) : Math.round(ac).toLocaleString("en-US")} acres${p.ac ? "" : ` <span class="dm">(measured from the map line)</span>`}`) +
      row(va ? "County" : "State", esc(c.loc)) + rec + row("Lines", `<span class="dm">${lines}</span>`) + `</table>` +
      (l.length > 1 ? `<div class="warn">The map shows ${l.length} parcels overlapping here. This is the smallest.</div>` : "") +
      `<div class="dm">Tax-map line, not a legal survey. Follow posted signs, fences and the landowner.</div>` + (c.k === 3 || c.k == null ? ask(c, va) : "");
    wire(el(), c);
    let o;
    try { o = await (va ? owners.owner({FIPS: p.fips, LOCALITY: p.loc, PARCELID: p.pid, PTM_ID: p.ptm}, c.la, c.lo) : wvOwner(c.la, c.lo)); }
    catch (e) { o = {st: "fail"}; }
    const n = el() && el().querySelector(".prop-own");
    if (!n) return;
    const from = o.src ? `<div class="dm">${esc(o.src)}, ${o.asof ? (o.old ? "from " : "as of ") + esc(day(o.asof)) : "it gives no date"}${o.old ? ". It may have changed hands since: check the county record." : ""}</div>` : "";
    n.innerHTML = o.st === "ok" ? esc(o.owner) + (o.lot ? `<div class="warn">${p.fips === "51163" ? `The county appears to tax this lot with parcel ${esc(o.lot)}. The name is from that account.` : `The state also lists this as parcel ${esc(o.lot)}.`} Check the county record.</div>` : "") + from
      : o.st === "fail" ? (navigator.onLine === false ? "Needs a connection" : "The owner service didn't answer") + ` <button type="button" class="prop-b sm" data-a="again">Try again</button>`
      : `Not recorded<div class="dm">${esc(o.why)} Use the county record.</div>` + from;
    const t = n.querySelector("[data-a=again]");
    if (t) t.onclick = () => fill(id);
  }
  function select(f, el) {
    const s = M && M.getSource("prop-sel");
    if (!s) return;
    s.setData(f);
    const pop = el.closest(".maplibregl-popup, .sh-card") || el, gone = new MutationObserver(() => {
      if (document.contains(el)) return;
      gone.disconnect();
      if (!document.querySelector(".prop table")) s.setData(none());
    });
    gone.observe(document.body, {childList: true, subtree: true});
    return pop;
  }

  // ---- the parcels along a creek's stretch, bank by bank (the creek card's button: creek.js) ----
  const MX = 111320, m = (a, b) => Math.hypot((a[0] - b[0]) * MX * Math.cos(a[1] * Math.PI / 180), (a[1] - b[1]) * MX);
  // the stretch's line from the tiles on screen, its pieces joined end to end
  function stretch(id) {
    const out = [], seen = new Set();
    M.querySourceFeatures("vt", {sourceLayer: "streams", filter: ["==", ["id"], id]}).forEach(f =>
      (f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates).forEach(l => { const k = JSON.stringify(l); if (l.length > 1 && !seen.has(k)) { seen.add(k); out.push(l); } }));
    if (!out.length) return [];
    let line = out.sort((a, b) => b.length - a.length).shift().slice();
    while (out.length) {
      let best = null;
      out.forEach((l, i) => [[line.at(-1), l[0], 0], [line.at(-1), l.at(-1), 1], [line[0], l.at(-1), 2], [line[0], l[0], 3]].forEach(([a, b, h]) => { const d = m(a, b); if (!best || d < best[0]) best = [d, i, h]; }));
      const l = out.splice(best[1], 1)[0].slice();
      if (best[0] > 400) continue;                     // a tile repeats the line a little past its edge; a far piece is another channel
      if (best[2] === 1 || best[2] === 3) l.reverse();
      line = best[2] < 2 ? line.concat(l) : l.concat(line);
    }
    return line;
  }
  // both banks walked every 10 m: runs of one parcel each, and where the creek itself passes a property line
  const WET = /^(hydro|water|river|r\/?o\/?w|road|rail|rr|street)\b/i;      // a county's river or road polygon, not somebody's parcel
  function banks(line, feats) {
    const boxes = feats.filter(f => !WET.test(tidy(f.properties.pid) || tidy(f.properties.ptm))).map(f => { const c = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).flat(2);
      return [f, Math.min(...c.map(p => p[0])), Math.min(...c.map(p => p[1])), Math.max(...c.map(p => p[0])), Math.max(...c.map(p => p[1]))]; });
    const find = (x, y) => { const l = boxes.filter(b => x >= b[1] && x <= b[3] && y >= b[2] && y <= b[4] && inside(b[0].geometry, x, y)); return l.length ? l[0][0] : null; };
    const runs = [[], []], cross = []; let far = 0, mid = null;
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i], b = line[i + 1], d = m(a, b); if (!d) continue;
      const n = Math.max(1, Math.round(d / 10)), k = Math.cos(a[1] * Math.PI / 180), ux = (b[0] - a[0]) * MX * k / d, uy = (b[1] - a[1]) * MX / d;
      for (let j = 0; j < n; j++) {
        const t = (j + .5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, w = d / n;
        [-1, 1].forEach((sd, q) => {
          let f = null;
          for (const o of [10, 25, 50, 90]) if ((f = find(x - uy * sd * o / MX / k, y + ux * sd * o / MX))) break;
          const last = runs[q].at(-1), key = f ? f.properties.k : "";
          if (last && last.key === key) { last.len += w; last.to = far + w; } else runs[q].push({key, f, len: w, from: far, to: far + w});
        });
        const c = find(x, y); if (c && mid && c !== mid) cross.push([x, y]); if (c) mid = c;
        far += w;
      }
    }
    // a run under 15 m is the line's wobble, not a bank: given to the one before it
    const tidyRuns = l => l.reduce((o, r) => { const p = o.at(-1); if (p && (r.len < 15 || p.key === r.key)) { p.len += r.len; p.to = r.to; } else o.push(Object.assign({}, r)); return o; }, []);
    return {runs: runs.map(tidyRuns), cross, miles: far / 1609.344};
  }
  // which way each side faces: sampled left (-1 above) and right of the line's overall direction
  const SIDE = ["East", "Northeast", "North", "Northwest", "West", "Southwest", "South", "Southeast"];
  const sides = line => { const a = line[0], b = line.at(-1), dir = Math.atan2(b[1] - a[1], (b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180)), at = q => SIDE[((Math.round((dir + q) / (Math.PI / 4)) % 8) + 8) % 8]; return [at(-Math.PI / 2), at(Math.PI / 2)]; };
  const ftmi = v => v * 3.28084 < 1000 ? Math.max(10, Math.round(v * 3.28084 / 10) * 10) + " ft" : (v / 1609.344).toFixed(2) + " mi";
  async function along(id, el, btn) {
    btn.disabled = true; el.innerHTML = `<div class="dm" role="status">Reading the property lines…</div>`;
    const fail = t => { btn.disabled = false; btn.hidden = false; btn.textContent = "Try again"; el.innerHTML = `<div class="warn" role="status">${t}</div>`; };
    try {
      if (M.getZoom() < PZ) {
        // in on the creek itself: the middle of the map may be under the phone's sheet, or miles off
        const l = stretch(id), mid = l.length && l[l.length >> 1]; M.easeTo({zoom: PZ + .2, duration: 600, ...(mid ? {around: mid} : {})}); await new Promise(ok => { const t = setTimeout(ok, 8000); M.once("idle", () => { clearTimeout(t); ok(); }); }); }
      const line = stretch(id);
      if (!line.length) return fail("This stretch isn't on the screen. Move the map to it and try again.");
      const xs = line.map(p => p[0]), ys = line.map(p => p[1]), pad = .0012;
      const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
      const l = await fetchBox(box).catch(async e => { const a = await Promise.all(cellsOf(box).map(c => kept(...c))); if (a.includes(null)) throw e; return [...new Map(a.flat().map(f => [f.properties.k, f])).values()]; });
      if (!document.contains(el)) return;
      const {runs, cross, miles} = banks(line, l), name = sides(line), all = [];
      const item = r => { if (!r.f) return `<div class="dm" style="padding:8px 0">No parcel recorded · ${ftmi(r.len)}</div>`;
        all.push(r.f); const p = r.f.properties, pid = tidy(p.pid) || tidy(p.ptm) || "no number";
        return `<button type="button" class="cr-p" aria-pressed="false" data-i="${all.length - 1}"><span>${esc(pid)}</span><span>${ftmi(r.len)}</span></button>`; };
      el.innerHTML = `<div class="dm">${miles.toFixed(1)} mi of creek on the screen, in order along the water. The creek passes ${cross.length} property line${cross.length === 1 ? "" : "s"}, marked on the map.</div>` +
        runs.map((q, i) => `<h4>${name[i]} bank</h4>${q.map(item).join("")}`).join("") +
        `<div class="dm">Tap a parcel to outline it, then tap the land for its owner. Bank only: who owns the streambed isn't recorded here. Lines: Virginia parcel map (VGIN)${l.some(f => f.properties.st === "WV") ? " and West Virginia tax parcels (WVDOT)" : ""}, not a survey.</div>`;
      btn.hidden = true;
      dots(cross, el);
      el.onclick = e => { const b = e.target.closest("[data-i]"); if (!b) return;
        el.querySelectorAll("[data-i]").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        M.getSource("prop-sel").setData(all[+b.dataset.i]); };
    } catch (e) { console.error(e); if (document.contains(el)) fail(navigator.onLine === false ? "Property lines need a connection." : "The parcel service didn't answer."); }
  }
  // the crossings as dots, gone with the card that asked for them
  function dots(pts, el) {
    M.getSource("prop-x").setData({type: "FeatureCollection", features: pts.map(c => ({type: "Feature", properties: {}, geometry: {type: "Point", coordinates: c}}))});
    const gone = new MutationObserver(() => { if (document.contains(el)) return; gone.disconnect(); M.getSource("prop-x").setData(none()); if (!document.querySelector(".prop table")) M.getSource("prop-sel").setData(none()); });
    gone.observe(document.body, {childList: true, subtree: true});
  }

  // ---- "Where am I?": the map's location button also says whose parcel this is and how near its line ----
  // The spot stays on the device: the lines asked for are the whole square (about 1.5 miles) around it, never the point.
  const toLine = (g, x, y) => { const k = MX * Math.cos(y * Math.PI / 180); let best = Infinity;       // meters to the nearest edge
    (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flat().forEach(q => { for (let i = 0; i + 1 < q.length; i++) {
      const ax = (q[i][0] - x) * k, ay = (q[i][1] - y) * MX, dx = (q[i + 1][0] - q[i][0]) * k, dy = (q[i + 1][1] - q[i][1]) * MX, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy)); } });
    return best; };
  // l: the parcels near; acc: the GPS's own accuracy in meters
  function standing(l, x, y, acc) {
    const own = l.filter(f => inside(f.geometry, x, y)).sort((a, b) => area(a.geometry) - area(b.geometry))[0];
    const d = Math.min(...(own ? [own] : l).map(f => toLine(f.geometry, x, y))), gps = `GPS is good to about ${ftmi(acc)} right now.`;
    const p = own && own.properties, pid = own && (tidy(p.pid) || tidy(p.ptm) || "with no number");
    if (d <= acc) return {near: true, own, t: "Too close to tell", w: `A property line is about ${ftmi(d)} away. ${gps}${own ? ` The nearest guess is parcel ${pid}.` : ""}`};
    return {near: false, own, t: own ? `You're on parcel ${pid}` : "No tax parcel is recorded here", w: (own ? (p.loc ? p.loc + ". " : "") : "It may be a road or a river. ") + (isFinite(d) ? `The nearest property line is about ${ftmi(d)} away. ` : "") + gps};
  }
  function whereAmI() {
    const ctl = (M._controls || []).find(c => window.maplibregl && c instanceof maplibregl.GeolocateControl);
    if (!ctl) return;
    let el = null, shut = false, seq = 0;
    const show = (t, w) => {
      if (shut) return;
      if (!el) { el = document.createElement("div"); el.className = "prop-me"; el.setAttribute("role", "status");
        el.innerHTML = `<div><b></b><div></div></div><button type="button" aria-label="Close">×</button>`;
        el.querySelector("button").onclick = () => { shut = true; el.remove(); el = null; };
        (document.getElementById("shell-notes") || document.body).appendChild(el); }
      if (el.querySelector("b").textContent !== t) el.querySelector("b").textContent = t;
      el.querySelector("b + div").textContent = w + " Tax-map lines, not a survey.";
    };
    ctl.on("trackuserlocationstart", () => { shut = false; });
    ctl.on("geolocate", async e => {
      const {longitude: x, latitude: y, accuracy} = e.coords, n = ++seq;
      try { const l = [...(await square(tx(x), ty(y))).values()]; if (n === seq) { const o = standing(l, x, y, accuracy || 30); show(o.t, o.w); } }
      catch (err) { if (n === seq) show("Property lines aren't available", navigator.onLine === false ? "You're offline and this spot isn't in a saved view." : "The parcel service didn't answer."); }
    });
  }

  // ---- fishing on public land: what the agency asks for, from its own page (read Dec 26, 2026) ----
  const LIC = "https://dwr.virginia.gov/fishing/regulations/licenses/";
  const RULES = [
    [/George Washington and Jefferson/, "In Virginia you need a fishing license and, on most waters here, a National Forest Permit too.", "Virginia DWR", LIC],
    [/Blue Ridge Parkway/, "A Virginia or North Carolina fishing license covers Parkway waters. Most are single hook, artificial lures only.", "National Park Service", "https://www.nps.gov/blri/planyourvisit/fishing.htm"],
    [/Department of Wildlife Resources/, "You need a fishing license or a DWR access permit to be here, and a license to fish.", "Virginia DWR", LIC],
    [/Department of Forestry/, "Fishing takes a license and, at age 16 or older, a State Forest Use Permit. Rules differ by forest.", "Virginia Department of Forestry", "https://dof.virginia.gov/education-and-recreation/state-forests/"],
    [/Natural Area Preserves/, "Some preserves are open and some aren't. Call before you go.", "Virginia DCR", "https://www.dcr.virginia.gov/natural-heritage/natural-area-preserves/"]];
  const SHEN = ["", "Fishing here follows park rules as well as Virginia's. Park information: <a href=\"tel:+15409993500\">540-999-3500</a>.", "National Park Service", "https://www.nps.gov/shen/planyourvisit/fishing.htm"];
  function rules(agency, place) {
    const r = /^Shenandoah National Park/.test(place || "") ? SHEN : RULES.find(r => r[0].test(agency || ""));
    return r ? `${r[1]} <a href="${r[3]}" target="_blank" rel="noopener">${r[2]} ↗</a>` : "";
  }

  // ---- asking: how, a letter, and a log ----
  const LOG = "permission-log", STAT = ["Not asked", "Asked", "Yes", "No"];
  const read = () => { try { const o = JSON.parse(localStorage.getItem(LOG)); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const write = o => { try { localStorage.setItem(LOG, JSON.stringify(o)); return true; } catch (e) { return false; } };
  function ask(c, va) {
    const r = read()[c.key] || {};
    return `<div class="prop-ask"><b>How to get permission</b><div>${c.e ? "A conservation easement limits building on the land. It doesn't open it to the public. " : ""}` +
      `Ask in person in daylight, or write to the mailing address in the county record. This map doesn't show home addresses or phone numbers.</div>` +
      `<button type="button" class="prop-b" data-a="letter">Write a permission letter</button>` +
      (c.key ? `<details${r.s && r.s !== STAT[0] ? " open" : ""}><summary>My permission log: <span class="prop-st">${esc(r.s || STAT[0])}</span></summary>` +
      `<label>Answer <select data-f="s">${STAT.map(s => `<option${s === (r.s || STAT[0]) ? " selected" : ""}>${s}</option>`).join("")}</select></label>` +
      `<label>Date <input type="date" data-f="d" value="${esc(r.d)}"></label>` +
      `<label>Conditions <input type="text" data-f="c" value="${esc(r.c)}" placeholder="Such as: park by the barn"></label>` +
      `<label>Notes <textarea data-f="n" rows="2">${esc(r.n)}</textarea></label>` +
      `<div class="dm">Kept only in this browser. Never sent.</div>` +
      `<button type="button" class="prop-b sm" data-a="out">Export log</button> <button type="button" class="prop-b sm" data-a="in">Import log</button></details>` : "") + (va ? LAW : "") + `</div>`;
  }
  const toast = t => { if (window.mapShell && mapShell.on) mapShell.toast(t); };
  const copy = (t, ok) => navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(() => toast(ok), () => toast("Couldn't copy")) : toast("Couldn't copy");
  function wire(el, c) {
    el.addEventListener("click", e => {
      const a = (e.target.closest("[data-a]") || {dataset: {}}).dataset.a;
      if (a === "copy") copy(c.pid, "Parcel ID copied");
      if (a === "letter") letter(c);
      if (a === "out") {
        const u = URL.createObjectURL(new Blob([JSON.stringify({type: "permission-log", v: 1, log: read()}, null, 1)], {type: "application/json"}));
        Object.assign(document.createElement("a"), {href: u, download: "permission-log.json"}).click();
        setTimeout(() => URL.revokeObjectURL(u), 5000);
      }
      if (a === "in") {
        const i = Object.assign(document.createElement("input"), {type: "file", accept: "application/json,.json"});
        i.onchange = () => i.files[0] && i.files[0].text().then(t => {
          const n = merge(read(), JSON.parse(t));
          toast(write(n.log) ? `Log imported: ${n.count} parcels` : "This browser couldn't save the log");
          const r = n.log[c.key]; if (r) el.querySelectorAll("[data-f]").forEach(x => { x.value = r[x.dataset.f] || (x.dataset.f === "s" ? STAT[0] : ""); });
          if (r) el.querySelector(".prop-st").textContent = r.s || STAT[0];
        }).catch(() => toast("That file isn't a permission log"));
        i.click();
      }
    });
    el.addEventListener("change", e => {
      if (!e.target.dataset.f) return;
      const o = read(), r = {loc: c.loc, pid: c.pid};
      el.querySelectorAll("[data-f]").forEach(x => { if (x.value) r[x.dataset.f] = x.value; });
      o[c.key] = r;
      el.querySelector(".prop-st").textContent = r.s;
      if (!write(o)) toast("This browser couldn't save the log");
    });
  }
  // an imported file is checked field by field; for a parcel in both, the file's entry wins
  function merge(log, f) {
    if (!f || f.type !== "permission-log" || !f.log || typeof f.log !== "object") throw new Error("not a log");
    let count = 0;
    Object.entries(f.log).forEach(([k, r]) => {
      if (!/^(\d{5,7}|WV):.{1,60}$/.test(k) || !r || typeof r !== "object") return;
      const n = {};
      ["loc", "pid", "d", "c", "n"].forEach(x => { if (typeof r[x] === "string") n[x] = r[x].slice(0, 2000); });
      n.s = STAT.includes(r.s) ? r.s : STAT[0];
      Object.defineProperty(log, k, {value: n, enumerable: true, configurable: true, writable: true});
      count++;
    });
    return {log, count};
  }
  function creekNear(c) {
    if (!M || !M.getLayer("streams")) return "";
    const p = M.project([c.lo, c.la]), r = 120;
    const l = M.queryRenderedFeatures([[p.x - r, p.y - r], [p.x + r, p.y + r]], {layers: ["streams"]}).filter(f => f.properties.n);
    const d = f => Math.min(...(f.geometry.type === "LineString" ? [f.geometry.coordinates] : f.geometry.coordinates).flat().map(q => { const z = M.project(q); return Math.hypot(z.x - p.x, z.y - p.y); }));
    return l.length ? l.map(f => [d(f), f.properties.n]).sort((a, b) => a[0] - b[0])[0][1] : "";
  }
  const letterText = (c, creek, when) => `Dear Landowner,

My name is ____________________ and I live in ____________________. I would like to ask your permission to fish ${creek || "the creek"} on your land in ${c.loc} (parcel ${c.pid})${when ? ` on or about ${when}` : ""}.

I would walk in, fish catch and release, close every gate behind me, and carry out all my trash. I will stay away from your house, animals and crops, and I will follow any rules you set. If the answer is no, I understand and won't come onto your land.

You can reach me at ____________________.

Thank you for your time,

____________________

- - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
Permission to fish, parcel ${c.pid}, ${c.loc}

I give ____________________ permission to fish on my land.
Dates: ____________________
Conditions: ________________________________________
Landowner's signature: ____________________  Date: __________
`;
  function letter(c) {
    const d = document.createElement("dialog"), creek = creekNear(c);
    d.className = "prop-letter";
    d.innerHTML = `<h2>Permission letter</h2><label>Creek <input type="text" data-l="c" value="${esc(creek)}"></label><label>Day you'd like to fish <input type="date" data-l="d"></label>` +
      `<textarea aria-label="Letter" rows="16"></textarea><div class="dm">Fill in your name and phone after you copy or print it, or type them here. Nothing is saved or sent.</div>` +
      `<div class="prop-row"><button type="button" class="prop-b" data-l="copy">Copy</button><button type="button" class="prop-b" data-l="print">Print</button><button type="button" class="prop-b" data-l="x">Close</button></div>`;
    const t = d.querySelector("textarea"), g = k => d.querySelector(`[data-l=${k}]`);
    let made = "";
    const make = () => { if (made && t.value !== made && !confirm("Replace your changes to the letter?")) return; made = t.value = letterText(c, g("c").value.trim(), g("d").value ? day(g("d").value) : ""); };
    make();
    g("c").onchange = g("d").onchange = make;
    g("copy").onclick = () => copy(t.value, "Letter copied");
    g("print").onclick = () => { const f = document.createElement("iframe"); f.style.cssText = "position:fixed;width:0;height:0;border:0"; document.body.appendChild(f);
      f.contentDocument.body.innerHTML = `<pre style="font:12pt/1.5 Georgia,serif;white-space:pre-wrap;margin:.5in"></pre>`; f.contentDocument.querySelector("pre").textContent = t.value;
      f.contentWindow.print(); setTimeout(() => f.remove(), 60000); };
    g("x").onclick = () => d.close();
    d.addEventListener("close", () => d.remove());
    document.body.appendChild(d);
    d.showModal();
  }
  const css = document.createElement("style");
  css.textContent = `.prop-me{display:flex;align-items:flex-start;gap:6px;font-size:14px;line-height:1.35}.prop-me>div{flex:1}.prop-me button{flex:none;width:44px;height:44px;margin:-4px -8px -4px 0;border:0;background:none;font-size:22px;color:#33454c;cursor:pointer}
.prop-b{font:600 15px/1.2 inherit;font-family:inherit;min-height:44px;padding:8px 14px;border:1px solid #0b5068;border-radius:10px;background:#fff;color:#0b5068;cursor:pointer;margin:6px 0}
.prop-b.sm{min-height:32px;padding:4px 10px;font-size:13px;margin:2px 0}.prop-ask{margin-top:10px;border-top:1px solid #dde3e6;padding-top:8px}
.prop-ask summary{cursor:pointer;min-height:32px;padding:6px 0}.prop-ask label,.prop-letter label{display:block;margin:6px 0;font-weight:600}
.prop-ask :is(input,select,textarea),.prop-letter :is(input,textarea){display:block;width:100%;box-sizing:border-box;font:400 16px/1.4 inherit;font-family:inherit;padding:8px;border:1px solid #8a979d;border-radius:8px;background:#fff;color:#1b2a30;margin-top:3px}
.prop-letter{width:min(620px,94vw);max-height:92vh;overflow:auto;border:0;border-radius:14px;padding:16px;box-sizing:border-box;color:#1b2a30}.prop-letter h2{margin:0 0 6px;font-size:20px}.prop-letter::backdrop{background:rgba(0,0,0,.45)}.pp .prop td:first-child{min-width:82px}.prop-row{display:flex;gap:8px;flex-wrap:wrap}`;
  document.head.appendChild(css);
  window.property = {slot, rules, along, banks, standing, merge, area, letterText, PZ, popup: (la, lo) => `<div class="pp lp"><strong>Property</strong><div class="dw">Who may use this land isn't recorded on this map. Ask the owner first.</div>${slot(la, lo, null)}</div>`};
})();
