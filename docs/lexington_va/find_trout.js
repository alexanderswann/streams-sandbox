// What was checked by hand about a stretch: where to start, parking, access and rules (two parts of the creek card),
// the "Not for me" answers and the private fishing log. Its data is find_data.js.gz (find-trout-build/); the list it once
// had is part of Results (results.js). The answers and the log live in this browser only (localStorage): never in the
// address, a request or a link.
(function () {
  "use strict";
  const KEY = "streams.findtrout.v2", LOG = "streams.log.v1";
  // k: the fish's letter in the data; b: its Big Trout score's field; min: the lowest score "More like this" offers
  const FISH = {brown: {w: "brown trout", k: "n", b: "bb", min: 60}, rainbow: {w: "rainbow trout", k: "r", b: "bq", min: 60}, any: {w: "trout", k: "", min: 75}};
  const HIDDEN = 60, BIG_HIDDEN = 70;            // any hidden spot's lowest Hidden score, and a hidden big-trout spot's lowest Big Trout score
  const WHY = {far: "Too far", crowd: "Too crowded", access: "No access", fish: "No fish"};

  // ---- the sums, no page needed (find-trout-build/test.js runs it in node)
  const half = d => d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0);
  const best = r => Math.max(r.fs || 0, r.ss || 0), big = (r, fish) => r[FISH[fish].b], score = (r, fish) => fish === "any" ? best(r) : big(r, fish) ? big(r, fish)[0] : 0;
  // Proven: a state listing, survey or stocking plan names the fish on this stretch. One angler's sighting is never enough
  const proven = (r, fish) => fish === "any" ? r.wl === "c" || !!r.pv : (r.pv || "").includes(FISH[fish].k);
  // could it hold the fish at all: a big trout by its own score, and rainbows only where listed, seen or reported close by
  const fits = (r, fish) => fish === "any" || !!big(r, fish) && (fish === "brown" || proven(r, fish) || /r/i.test(r.sp) || /(^|,)R:/.test(r.spn));
  // a seasonal stretch counts only in its season, and a spawning creek never does: fish on nests are left alone
  const inSeason = (r, fish, m) => { const b = big(r, fish); return !b || b[1] !== "S" || (b[2] === "cold-water refuge" ? m >= 5 && m <= 8 : b[2] === "high-water feeding" && (m >= 10 || m <= 4)); };
  // Hidden, 0 to 100, apart from the fish score: the walk from parking (50), few public reports (30), not stocked or on
  // DWR's lists (20). Stocked water loses 20. shortcut: my weights, a stand-in for angler counts; change them if any appear
  const hidden = r => Math.max(0, Math.round(50 * Math.min(r.w, 60) / 60 + (r.rp === 0 ? 30 : r.rp === 1 ? 15 : 0) + (r.sk ? -20 : r.dw.length ? 0 : 20)));
  // "Not for me" hides that spot and moves others like it down (20 points at most)
  const penalty = (r, no) => Math.min(20, no.reduce((p, n) => p + (n.why === "far" && r.dr + r.w >= n.t ? 6 : n.why === "crowd" && (r.dw.length || r.w < 10) ? 6 : n.why === "fish" && n.n === r.n ? 12 : 0), 0));
  // the closest in size, score and summer temperature, one per creek. Unlikely water, water with not enough data and water
  // over 68°F now are never offered
  const like = (F, r, fish, no, date) => F.rows.filter(q => q.n !== r.n && q.yr && q.T && q.T[half(date)] < 68 && q.wl !== "u" && q.wl !== "n" && fits(q, fish) && inSeason(q, fish, date.getMonth()) && score(q, fish) >= FISH[fish].min && !no.some(n => n.id === q.id))
    .map(q => ({r: q, s: score(q, fish), h: hidden(q), pr: proven(q, fish)})).filter(x => x.pr || (x.h >= HIDDEN && (fish === "any" || x.s >= BIG_HIDDEN)))
    .map(x => ({...x, v: Math.abs(Math.log(x.r.a / r.a)) * 20 + Math.abs(x.s - score(r, fish)) + Math.abs(Math.max(...x.r.T) - Math.max(...r.T)) * 2}))
    .sort((x, y) => x.v - y.v).filter((x, i, a) => a.findIndex(y => y.r.n === x.r.n) === i).slice(0, 3);
  // ---- the log: one trip as kept, or null for what isn't one (an imported file is checked line by line)
  const numIn = (v, lo, hi) => { if (v === "" || v == null) return null; const n = +v; return isFinite(n) && n >= lo && n <= hi ? n : null; };
  function trip(x) {
    if (!x || typeof x !== "object" || !/^\d{4}-\d\d-\d\d$/.test(x.date) || isNaN(Date.parse(x.date)) || typeof x.place !== "string" || !x.place.trim()) return null;
    const blank = x.blank === true;
    return {id: String(x.id || "").slice(0, 40) || `${x.date}-${Math.random().toString(36).slice(2, 10)}`, date: x.date, place: x.place.trim().slice(0, 120), blank,
      len: blank ? null : numIn(x.len, 0, 60), flow: numIn(x.flow, 0, 1e6), temp: numIn(x.temp, 32, 100), fly: String(x.fly || "").trim().slice(0, 120)};
  }
  const merge = (a, b) => { const m = new Map(a.map(x => [x.id, x])); b.forEach(x => m.has(x.id) || m.set(x.id, x)); return [...m.values()].sort((x, y) => x.date < y.date ? 1 : x.date > y.date ? -1 : 0); };
  if (typeof document === "undefined") { module.exports = {like, proven, hidden, score, inSeason, penalty, trip, merge, FISH, HIDDEN, BIG_HIDDEN}; return; }

  // ---- this device's own answers and log
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { mapShell.toast("This browser can't keep that"); return false; } };
  const noes = () => { const l = read(KEY, {}).no; return Array.isArray(l) ? l : []; };
  const fishNow = () => FISH[mapUI.state.fish] ? mapUI.state.fish : "any";
  const trips = () => { const l = read(LOG, []); return Array.isArray(l) ? l.map(trip).filter(Boolean) : []; };

  // ---- words, each from a value in the data
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const num = v => Math.round(v).toLocaleString("en-US"), cap = s => s.replace(/^./, c => c.toUpperCase());
  const ext = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`, and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
  const DWR = "https://dwr.virginia.gov/", REG = DWR + "fishing/trout/special-regulation-trout-waters/", GEN = DWR + "fishing/regulations/", PERMIT = DWR + "fishing/trout/landowner-permits/",
    LIC = DWR + "fishing/regulations/licenses/", JR = DWR + "waterbody/jackson-river/";
  const name = r => window.riverSection ? riverSection.name(r.id, r.n) : r.n;
  const day = s => new Date(s + "T12:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
  const clock = t => new Date(t).toLocaleString("en-US", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"});
  const access = r => ({
    P: `Likely public, check before you go. The map's land records show ${esc(r.u)} as open. ` + (/National Forest/.test(r.u) ? "You need a fishing license, and usually a National Forest Permit. " : /State Forest/.test(r.u) ? "You need a fishing license and a State Forest Use Permit. " : "Check the site's own rules. ") + ext(LIC, "Licenses"),
    L: `Private land, open only with the free state landowner permit. Get it before you fish. ${ext(PERMIT, "Get the permit")}`,
    A: `Fish only at the public access point and stay off the banks beyond it. ${ext(JR, "Jackson River access")}`})[r.c];
  const kinds = r => and([..."bnr"].filter(k => (r.pv || "").includes(k)).map(k => ({b: "brook", n: "brown", r: "rainbow"}[k])));
  const record = r => r.pv ? `State listings, surveys or stocking plans name ${kinds(r)} trout on this stretch` : r.wl === "c" ? "A state listing or survey confirms wild trout on this stretch" : "No state listing or survey names trout on this stretch";
  const pressure = x => x.h >= 80 ? "light" : x.h >= HIDDEN ? "probably light" : x.r.sk || x.r.rp > 4 ? "probably busy" : "unknown";
  const walkW = r => r.w < 1 ? "under a 1 min walk" : `${r.w} min walk`;
  const reports = r => r.rp ? `${r.rp} ${r.rp === 1 ? "stretch" : "stretches"} of this creek with a dated public trout report` : "no dated public trout report on this creek";
  const unknown = x => [fishNow() !== "any" && "how big the fish are", !x.pr && `whether ${FISH[fishNow()].w} are here`, "how deep the pools are", !x.r.g && "today's exact flow and water temperature: no gauge on this creek", "how many people fish it"].filter(Boolean);
  const inRun = (h, a, b) => a <= b ? h >= a && h <= b : h >= a || h <= b;
  function warns(r) {
    const now = new Date(), h = half(now), m = now.getMonth(), out = [], sp = (r.eg || []).filter(e => inRun(h, e[1], e[2]) && /brown|brook|rainbow/.test(e[0])).map(e => e[0]);
    if (Math.max(...r.T) >= 68) out.push("Summer water here can pass 68°F. Bring a thermometer and stop at 68.");
    if (sp.length || m === 10 || m === 11) out.push(`${sp.length ? cap(and(sp)) + " trout" : "Trout"} may be nesting, or have eggs in the gravel. Don't fish to trout on nests, and don't wade on clean, pale gravel.`);
    if (r.f) out.push("Rocks by a waterfall are slick. Keep back from the edge.");
    return out;
  }

  // ---- the panel
  let P = null, seq = 0;
  const CSS = `
#ft{position:fixed;z-index:8;left:0;right:0;bottom:0;height:62vh;display:flex;flex-direction:column;background:#fff;border-radius:18px 18px 0 0;box-shadow:0 -3px 16px rgba(0,0,0,.2);font-size:var(--t2);line-height:1.4;color:var(--ink)}
#ft[hidden],.ft-on #shell-hint{display:none}
#ft .h{flex:none;display:flex;align-items:center;gap:8px;padding:8px 8px 4px 16px}#ft h2{flex:1;min-width:0;margin:0;font-size:var(--t4);line-height:1.25;outline:0}#ft h3{margin:16px 0 4px;font-size:var(--t3)}
#ft .b{overflow-y:auto;min-height:0;flex:1;padding:0 16px calc(16px + env(safe-area-inset-bottom))}
#ft button,#ft .bt{font-size:var(--t2);cursor:pointer}#ft .x{flex:none;min-width:44px;height:44px;border:0;border-radius:var(--r3);background:#eef2e6;color:var(--ink);padding:3px 12px 0;font-weight:600}
#ft .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#ft .fl{display:block;font-size:var(--t1);color:var(--soft);min-width:0}
#ft :is(select,.in){display:block;box-sizing:border-box;width:100%;min-width:0;min-height:46px;font:inherit;font-size:var(--t2);border:1.5px solid var(--spruce);border-radius:var(--r1);background:#fff;padding:2px 10px 0;color:var(--ink)}
#ft .main{width:100%;min-height:50px;border:0;border-radius:var(--r3);background:var(--red);color:#fff;font-size:var(--t3);font-weight:600;padding:3px 14px 0}
#ft .dm{color:var(--soft);font-size:var(--t1)}#ft p{margin:8px 0}#ft a{color:var(--river)}
#ft .w{background:#fff3d6;color:#5c3a00;border-radius:var(--r1);padding:9px 12px 7px}#ft .w.r{background:#fbe3dd;color:#7a1a0a}
#ft .ac{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}#ft .ac>*{box-sizing:border-box;min-height:48px;border:1.5px solid var(--spruce);border-radius:var(--r3);background:#fff;color:var(--spruce);font-weight:600;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;padding:3px 8px 0;line-height:1.2}
#ft .ac .go{background:var(--river);border-color:var(--river);color:#fff}#ft .ac .nogo{border:0;background:#eef2e6;font-size:var(--t1)}#ft .ac .on{background:var(--land)}
#ft summary{min-height:44px;display:flex;align-items:center;color:var(--river);font-weight:600;cursor:pointer}
#ft .lg{display:flex;gap:8px;border-top:1px solid #d5dcc6;padding:10px 0;align-items:flex-start}#ft .lg>div{flex:1;min-width:0;overflow-wrap:anywhere}
#ft .ck{display:flex;align-items:center;gap:10px;min-height:46px;font-weight:600}#ft .ck input{width:24px;height:24px;margin:0;accent-color:var(--spruce)}
@media (max-width:640px){.ft-on #shell-home{visibility:hidden}#ft{bottom:var(--tabs);height:calc(100vh - 80px - var(--tabs))}}
@media (min-width:641px){#ft{top:var(--bar);right:auto;width:var(--side);height:auto;box-sizing:border-box;border-radius:0;box-shadow:none}#ft .h{padding:0 14px}}
/* the card's part */
.shell .ft-c p{margin:8px 0}.shell .ft-c h4{margin:14px 0 2px;font-size:var(--t2)}.ft-c a{color:var(--river)}.ft-c .w{background:#fff3d6;color:#5c3a00;border-radius:var(--r1);padding:8px 12px 6px}.ft-c .w.r{background:#fbe3dd;color:#7a1a0a}
.shell .ft-c .t{display:block;width:100%;min-height:40px;border:0;background:none;padding:0;color:var(--river);font-weight:600;text-align:left;text-decoration:underline;cursor:pointer}.ft-c .why{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ft-c .why[hidden]{display:none}
.shell .ft-c .why button{min-height:44px;border:1px solid var(--spruce);border-radius:var(--r1);background:#fff;color:var(--spruce);font-weight:600;cursor:pointer}`;
  const $ = s => P.querySelector(s);
  // ---- the creek card's parts: [the water now with its warnings, where to start with parking, access and rules]
  function spot(r, more) {
    const c = r.l[r.l.length >> 1], fish = fishNow(), pr = proven(r, fish), x = {r, pr, h: hidden(r)}, my = ++seq, d = document.createElement("details"), w = document.createElement("div");
    const regs = r.dw.map(k => FIND.regs[k]).filter(g => g.d === "SR" || g.d === "DH"), b = big(r, fish);
    w.className = "ft-c ft-now"; w.innerHTML = `<div class="now" aria-live="polite"><p class="dm">${r.g || r.pg ? "Checking the gauge…" : "Flow unknown: no gauge is close enough."}</p></div>${warns(r).map(t => `<p class="w">${esc(t)}</p>`).join("")}`;
    d.className = "sh-sec ft-c"; d.innerHTML = `<summary>Where to start, parking and rules</summary><div>
<h4>Where to start</h4><p>${r.yd ? `The best ${num(r.yd)} yards are` : "The best stretch is"} centered on ${c[1].toFixed(5)}, ${c[0].toFixed(5)}${r.f ? `, at ${esc(r.f[0])}${r.f[1] ? "" : " (seen in terrain data only, not checked)"}` : ""}. ${cap(walkW(r))} from the parking.</p>
<h4>Access and parking</h4><p>${access(r)}</p><p><b>Parking:</b> ${r.pk ? `${esc(r.pk[0])}${r.pk[3] ? "" : ". Pull off only where it's allowed"}.` : "the map has no confirmed legal place to park. Ask the land manager first."} Obey any sign you see there.</p>
<h4>Rules</h4><p>${regs.length ? regs.map(g => esc((g.d === "DH" ? "Delayed harvest water. " : "") + (g.n || (g.d === "SR" ? "Special regulation water" : ""))).replace(/\.? *$/, ".")).join(" ") + ` ${ext(REG, "Virginia DWR's special rules")}.` : `No special rule is listed for this stretch, so statewide trout rules apply. ${ext(GEN, "Virginia DWR's rules")}. Park or forest rules may add to them.`} <span class="dm">Virginia DWR, checked ${day(FIND.checked)}. Rules change, so read them before you go.</span></p>
<h4>How sure is it?</h4><p>${esc(record(r))}. ${cap(reports(r))}.${b && b[1] === "S" ? ` A seasonal spot (${esc(b[2])}): big ${fish}s from a connected river could use it part of the year.` : ""}</p>
<p><b>Fishing pressure:</b> ${pressure(x)} (estimated). Hidden score ${x.h} of 100: how far the walk is, how few public reports there are, and whether it is stocked.</p><p><b>Unknown:</b> ${unknown(x).join("; ")}.</p>
<div class="like"></div><button type="button" class="t" data-a="no" aria-expanded="false">Not for me</button><div class="why" hidden>${Object.entries(WHY).map(([k, t]) => `<button type="button" data-a="why" data-w="${k}">${t}</button>`).join("")}</div></div>`;
    d.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) return;
      if (a.dataset.a === "no") { const y = d.querySelector(".why"); y.hidden = !y.hidden; a.setAttribute("aria-expanded", !y.hidden); if (!y.hidden) y.scrollIntoView({block: "nearest"}); }
      else if (a.dataset.a === "like") fishList.show(+a.dataset.id);
      else { findTrout.no([...noes(), {id: r.id, n: r.n, u: r.u, why: a.dataset.w, t: r.dr + r.w}]); more.shut(); fishList.redraw(); mapShell.toast("Got it. That spot is off your list"); }
    });
    const near = like(FIND, r, fish, noes(), new Date());
    if (near.length) d.querySelector(".like").innerHTML = `<h4>More like this</h4>` + near.map(q => `<button type="button" class="t" data-a="like" data-id="${q.r.id}">${esc(name(q.r))}, ${q.r.dr} min drive</button>`).join("");
    live(my, r, half(new Date()), w);
    return [w, d];
  }

  // ---- now: the creek's own gauge, or the most similar one near by, called an estimate; with the reading's time
  const API = "https://api.waterdata.usgs.gov/ogcapi/v0/collections/continuous/items?", FRESH = 6 * 3600e3;
  // the flow's change over about 6 hours, or null. shortcut: +20% counts as rising, a guess that ignores a creek's own swings
  async function change(id) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 8000);
    try {
      const q = await fetch(API + new URLSearchParams({f: "json", monitoring_location_id: "USGS-" + id, parameter_code: "00060", time: "PT8H", limit: "500", skipGeometry: "true", properties: "time,value"}), {signal: c.signal});
      if (!q.ok) return null;
      const v = ((await q.json()).features || []).map(f => [Date.parse(f.properties.time), +f.properties.value]).filter(p => p[0] && p[1] > 0).sort((a, b) => a[0] - b[0]);
      if (v.length < 4 || v.at(-1)[0] - v[0][0] < 3 * 3600e3) return null;
      const old = v.find(p => v.at(-1)[0] - p[0] <= 6 * 3600e3);
      return v.at(-1)[1] / old[1] - 1;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  // the water temperature in words, the same wherever the card says it. w: the gauge's [°F, time], T: the usual by half-month
  const water = (w, T) => w ? `${Math.round(w[0])}°F. <span class="dm">Read ${clock(w[1])}.</span>` : T ? `about ${T[half(new Date())]}°F is usual for now. <span class="dm">Estimated from the season, not read today.</span>` : "unknown.";
  let nowRead = null;      // the open spot's own-gauge reading, for the log
  async function live(my, r, h, d) {
    nowRead = null; const id = r.g || (r.pg && r.pg[0]), G = window.gaugeLive, own = !!r.g; let c = null, up = null;
    if (id && G) { [, up] = await Promise.all([Promise.race([G.refresh([id]).catch(e => console.warn("gauge", e)), new Promise(ok => setTimeout(ok, 8000))]), /^\d+$/.test(id) ? change(id) : null]); c = G.cur(id); }
    if (my !== seq) return;
    const ok = q => q && q[0] != null && Date.now() - q[1] < FRESH, q = c && ok(c.q) ? c.q : null, w = own && c && ok(c.w) ? c.w : null;
    const st = !q ? null : c.src === "map" ? c.st : c.P ? G._rel(q[0], c.P) : null, high = /above normal/.test(st || ""), out = [], hot = w ? w[0] >= 68 : r.T[h] >= 68;
    if (own) nowRead = {flow: q && q[0], temp: w && w[0]};
    const from = own ? "the gauge on this creek" : `the ${esc(r.pg ? r.pg[1] : "")} gauge ${r.pg ? r.pg[2] : ""} mi away, a different creek of a similar kind (estimated)`;
    // safety comes first, whatever the fishing might be like
    if (hot) out.push(`<p class="w r"><b>Too warm.</b> The water is ${w ? "" : "estimated at "}${Math.round(w ? w[0] : r.T[h])}°F. Don't fish for trout at 68°F or warmer.</p>`);
    if (high) out.push(`<p class="w r"><b>High water.</b> Don't wade. The flow is ${esc(st)}, by ${from}.</p>`);
    if (up != null && up >= .2) out.push(`<p class="w${high ? "" : " r"}"><b>Rising.</b> Up about ${Math.round(up * 100)}% in 6 hours, by ${from}. ${high ? "" : "Don't wade, and keep a way out. "}Rising water is often stained, which can get big trout feeding. Nobody measures the stain here. Fish only from a safe bank, or wait for it to drop.</p>`);
    out.push(q ? `<p><b>Flow:</b> ${own ? `${q[0] < 10 ? +q[0].toFixed(1) : num(q[0])} cfs, ` : ""}${esc(st || "no history to compare with")}${/normal/.test(st || "") ? " for the date" : ""}${up == null ? "" : up >= .2 ? ", rising" : up <= -.15 ? ", dropping" : ", steady"}. <span class="dm">By ${from}, read ${clock(q[1])}.</span></p>`
      : `<p><b>Flow:</b> unknown.${id ? " No fresh gauge reading." : ""} Look before you wade.</p>`);
    out.push(`<p><b>Water:</b> ${water(w, r.T)}</p>`);
    d.querySelector(".now").innerHTML = out.join("");
  }

  // ---- the log: private, on this device; a file is made only when Export is tapped
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  function log(pre) {
    const l = trips(), f = pre || {}, fish = l.filter(x => !x.blank);
    const inp = (k, what, a, v) => `<label class="fl">${what}<input class="in" name="${k}" value="${esc(v ?? "")}" ${a}></label>`, n = 'type="number" inputmode="decimal" step="any"';
    P.innerHTML = `<div class="h"><h2 tabindex="-1">My log</h2><button type="button" class="x" data-a="close" aria-label="Close">✕</button></div><div class="b"><p class="dm">Private. Kept in this browser only and never sent anywhere. Clearing the browser's data erases it, so export a copy now and then.</p>
<details${pre || !l.length ? " open" : ""}><summary>Add a trip</summary><form novalidate>${inp("place", "Stretch", 'required maxlength="120" autocomplete="off"', f.place)}<div class="two" style="margin-top:8px">${inp("date", "Date", `type="date" required max="${today()}"`, f.date || today())}${inp("len", "Longest fish, inches", n + ' min="0" max="60"', "")}</div>
<label class="ck"><input type="checkbox" name="blank">Blank trip, no fish</label><div class="two">${inp("flow", "Flow, cfs", n + ' min="0"', f.flow != null ? +f.flow.toFixed(1) : "")}${inp("temp", "Water, °F", n + ' min="32" max="100"', f.temp != null ? Math.round(f.temp) : "")}</div>
<div style="margin-top:8px">${inp("fly", "Fly", 'maxlength="120" autocomplete="off"', "")}</div><p class="w r err" role="alert" hidden></p><button type="submit" class="main" style="margin-top:12px">Save trip</button></form></details>
${l.length ? `<h3>${l.length} ${l.length === 1 ? "trip" : "trips"}, ${l.length - fish.length} blank</h3>` : "<p>No trips yet. Blank trips count too: they show where the fish weren't.</p>"}
${l.map((x, i) => `<div class="lg"><div><b>${esc(x.place)}</b><br>${day(x.date)} · ${x.blank ? "Blank" : x.len != null ? `${x.len} in` : "Fish, not measured"}<br><span class="dm">${[x.flow != null && `${num(x.flow)} cfs`, x.temp != null && `${x.temp}°F`, x.fly && esc(x.fly)].filter(Boolean).join(" · ") || "Flow, temperature and fly not noted"}</span></div><button type="button" class="x" data-a="del" data-i="${i}" aria-label="Delete ${esc(x.place)}, ${day(x.date)}">✕</button></div>`).join("")}
<div class="ac"><button type="button" data-a="export"${l.length ? "" : " disabled"}>Export</button><button type="button" data-a="import">Import</button></div><input type="file" accept=".json,application/json" hidden></div>`;
    $("h2").focus({preventScroll: true});
  }
  function addTrip(form) {
    const v = Object.fromEntries(new FormData(form)), bad = m => { const e = $(".err"); e.textContent = m; e.hidden = false; };
    if (!v.place.trim()) return bad("Name the stretch.");
    if (!v.date || v.date > today()) return bad("Pick a date, today or earlier.");
    for (const [k, w, lo, hi] of [["len", "Fish length", 0, 60], ["flow", "Flow", 0, 1e6], ["temp", "Water temperature", 32, 100]]) if (form.elements[k].validity.badInput || (v[k] !== "" && numIn(v[k], lo, hi) === null)) return bad(`${w} should be ${hi === 1e6 ? "a number, 0 or more" : `from ${lo} to ${hi}`}.`);
    if (v.blank && v.len) return bad("A blank trip has no fish length. Clear one of them.");
    if (write(LOG, merge(trips(), [trip({...v, blank: !!v.blank})]))) { log(); mapShell.toast("Trip saved on this device"); }
  }
  function exportLog() {
    const a = document.createElement("a"), u = URL.createObjectURL(new Blob([JSON.stringify({kind: "streams-log", version: 1, trips: trips()}, null, 1)], {type: "application/json"}));
    a.href = u; a.download = `fishing-log-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10000);
  }
  async function importLog(file) {
    if (!file) return;
    try {
      if (file.size > 5e6) throw new Error("too big");
      const j = JSON.parse(await file.text()), l = j && j.kind === "streams-log" && Array.isArray(j.trips) ? j.trips : null; if (!l) throw new Error("not a log");
      const good = l.map(trip).filter(Boolean), was = trips(), all = merge(was, good); if (!write(LOG, all)) return;
      log(); mapShell.toast(`Added ${all.length - was.length} of ${l.length} trips`);
    } catch (e) { console.warn("log import", e); mapShell.toast("That file isn't a fishing log from this map"); }
  }

  const ACT = {
    close, export: exportLog,
    del: b => { const l = trips(), x = l[+b.dataset.i]; if (x && confirm(`Delete the ${day(x.date)} trip to ${x.place}? This can't be undone.`) && write(LOG, l.filter(y => y.id !== x.id))) log(); },
    import: () => $("input[type=file]").click(),
  };
  function open(pre) {
    if (!P) {
      P = document.createElement("section"); P.id = "ft"; P.setAttribute("aria-label", "My log");
      P.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) ACT[b.dataset.a](b); });
      P.addEventListener("submit", e => { e.preventDefault(); addTrip(e.target); });
      P.addEventListener("change", e => { if (e.target.type === "file") importLog(e.target.files[0]); });
      P.addEventListener("keydown", e => { const d = document.getElementById("sh-dir"); if (e.key === "Escape" && !(d && d.getClientRects().length)) close(); });
      (document.getElementById("shell-side") || document.body).appendChild(P);
    }
    P.hidden = false; document.body.classList.add("ft-on"); log(pre); tabSync(); mapShell.only("log");
  }
  function close() { P.hidden = true; document.body.classList.remove("ft-on"); tabSync(); mapShell.panelSync(); }
  let tab = null;
  // the Log tab stands beside Map, Find and Saved; those three close it
  function tabSync() { if (!tab) return; const on = !!P && !P.hidden; tab.setAttribute("aria-current", on); if (on) tab.parentNode.querySelectorAll("button").forEach(b => b !== tab && b.setAttribute("aria-current", "false")); else if (mapShell.tabSync) mapShell.tabSync(); }
  window.findTrout = {water,
    init() {
      const nav = document.getElementById("shell-tabs"), st = document.createElement("style"); st.textContent = phoneMap.media(CSS); document.head.appendChild(st);
      if (!nav) return;
      tab = document.createElement("button"); tab.type = "button"; tab.dataset.t = "log"; tab.innerHTML = `<svg class="ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 8h7M8 12h7M8 16h4"/></svg>Log`;
      tab.setAttribute("aria-current", "false"); tab.onclick = e => { e.stopPropagation(); open(); };
      nav.addEventListener("click", e => { if (e.target.closest("button") !== tab && P && !P.hidden) close(); }, true); nav.appendChild(tab);
    },
    hidden, penalty, spot, close: () => { if (P && !P.hidden) close(); },
    // the log, with a trip's place filled in, and this creek's own gauge where its card read one
    log: place => open(place && {place, ...nowRead}), forget: () => { nowRead = null; },
    // the "Not for me" answers: read, or set
    no: l => l ? write(KEY, {...read(KEY, {}), no: l}) : noes(),
    // while it is open the page doesn't write the map's place in its address: a private spot would be in a copied link
    get on() { return !!P && !P.hidden; },
  };
})();
