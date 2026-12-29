// "Good today?": do the flow and the water temperature at a creek's own gauge suit trout right now? Shown on the creek card
// and as one sort of the list. It is no trout score and never changes one, and it never says that a creek is safe.
//   goodToday.site(p)      the gauge on this very stretch of this creek (detail.pmtiles "g"), or "". Never another creek's
//   goodToday.box(p)       the one verdict at the card's top (Andrew, 2026-12-28; okayed by Alexander): the most cautious thing that applies,
//                          then the others. box.tell({acc, nest, ft, bt}) adds what the card's other parts know. Another creek's gauge
//                          can add a warning, never a good word
//   goodToday.row(gauge, access warns, nesting)   the answer for a row of the list
//   goodToday.at           [gauge, stretch, lon, lat, creek], for the list (good-today-build/build.js)
//   goodToday.judge(q, w, P, now)   the answer. q, w: [value (cfs, °F), time (ms)]; P: the flows with 10, 25, 50, 75 and 90 % of the
//                          years below them on this date, at this gauge
(function (root) {
  "use strict";
  // the limits, each as published:
  const WARM = 68,      // °F. Virginia DWR: trout do best in water that "doesn't exceed 68 degrees"; Maryland DNR: above 68, fish for something else
        EASY = 65,      // °F. Maryland DNR: from 65 up, fish in the morning and handle trout as little as you can
        BEST = [52, 66],// °F. 11-16 °C (brook) and 12-19 °C (brown): the best range for growth, Michigan DNR Fisheries Report 47
        ICE = 33,       // °F, or USGS marks ice. No agency's limit: picked for this map, okayed by Andrew and Alexander, 2026-12-28
        AGE = 3 * 3600e3;                                   // an older reading says nothing about now
  // flow: USGS' own classes, against every year this gauge has for the date, so a dry last year doesn't make a normal flow look high.
  // Under the 10th percentile "much below normal", over the 75th "above normal", over the 90th "much above". Andrew, 2026-12-29: above
  // normal is usually good for trout, so only much above normal is "High water"; the raised flow keeps a wading note of its own (up)
  const SRC = [["Virginia DWR", "https://dwr.virginia.gov/blog/safe-practices-for-summer-trout-fishing/"], ["Maryland DNR", "https://dnr.maryland.gov/fisheries/Pages/trout/advisory.aspx"],
    ["Michigan DNR", "https://www2.dnr.state.mi.us/Publications/PDFS/DNRFishLibrary/FisheriesReports/FR047.pdf"], ["USGS flow percentiles", "https://waterdata.usgs.gov/statistics-documentation/"]];
  const RANK = {good: 5, cold: 4, easy: 3, unknown: 2, ice: 1.5, high: 1, warm: 0}, GROUP = {good: "Good today", cold: "Cold water", easy: "With care", unknown: "Not enough data", ice: "Not today", high: "Not today", warm: "Not today"}, COL = {ice: "#c92a2a", good: "#2b8a3e", cold: "#1971c2", easy: "#9a5b00", unknown: "#495057", high: "#c92a2a", warm: "#c92a2a"};
  const num = v => v >= 100 ? Math.round(v).toLocaleString("en-US") : String(+v.toFixed(v >= 10 ? 0 : 1)), deg = v => +v.toFixed(1) + " °F";
  const fresh = (x, now) => !!x && x[0] != null && isFinite(x[0]) && now - x[1] <= AGE && x[1] - now < 36e5;
  function judge(q, w, P, now) {
    const Q = fresh(q, now), W = fresh(w, now), N = Q && P && P[2] != null, out = [], ans = (k, t, why) => ({k, t, why, rank: RANK[k], col: COL[k], flow: Q, up: raised ? `The flow is above normal for the date (${num(q[0])} cfs, usually about ${num(P[2])}).` : ""});
    const mark = !!q && now - q[1] <= AGE && (q[2] || []).some(x => /^ice$/i.test(x)), ice = mark || W && w[0] <= ICE;
    const above = i => N && P[i] != null && q[0] > P[i], below = i => N && P[i] != null && q[0] < P[i];
    const warm = W && w[0] > WARM, high = above(4) || P && P[4] == null && above(3), raised = !high && above(3);
    if (warm) out.push(`At ${deg(w[0])} the water is over ${WARM} °F, where a caught trout can die even if you let it go, so please fish somewhere colder`);
    if (high) out.push(`${warm ? "the" : "The"} flow is ${above(4) ? "much " : ""}above normal for the date (${num(q[0])} cfs, usually about ${num(P[2])}), so wading is dangerous`);
    if (out.length && ice) out.push("ice is possible too");
    if (out.length) return ans(warm ? "warm" : "high", warm && high ? "Too warm, and high water" : warm ? "Too warm to fish" : "High water", out.join(", and ") + ".");
    if (ice) return ans("ice", "Near freezing, ice possible", `${W ? `The water is ${deg(w[0])}` : "The water is icy"}${mark ? ", and USGS marks ice at the gauge" : ""}, so banks and rocks can be icy and flow readings can be off.`);
    const miss = !q && !w ? "the gauge sent no reading" : !Q && !W ? "the last reading is too old" : !Q ? "there is no flow reading from the last 3 hours" : !W ? "no water temperature is measured here now" : !N ? "the usual flow for this date isn't known here" : "";
    if (miss) return ans("unknown", "Unknown", `Can't say, because ${miss}.`);
    if (w[0] >= EASY) return ans("easy", "Mornings only", `At ${deg(w[0])} trout are close to too warm, so fish early, land them fast and keep them in the water.`);
    if (below(0)) return ans("easy", "Very low water", `The flow is much below normal for the date (${num(q[0])} cfs, usually about ${num(P[2])}), so trout are crowded into what water is left.`);
    const flow = raised ? `the flow is above normal for the date (${num(q[0])} cfs, usually about ${num(P[2])}), which is usually good for trout unless the water is muddy` : `the flow is ${below(1) ? "a little low" : "normal"} for the date (${num(q[0])} cfs)`;
    if (w[0] < BEST[0]) return ans("cold", "Cold water", `At ${deg(w[0])} the water is colder than the ${BEST[0]} to ${BEST[1]} °F trout grow best in, so they are likely slow, and ${flow}.`);
    return ans("good", "Good today", `At ${deg(w[0])} the water suits trout, and ${flow}.`);
  }
  // a gauge's name as a creek's: "N F Shenandoah River At Mount Jackson, Va" is on the North Fork Shenandoah River
  const same = (g, n) => !!n && (String(g).toLowerCase().replace(/^n f /, "north fork ").replace(/^s f /, "south fork ").replace(" (staunton)", "") + " ").startsWith(n.toLowerCase() + " ") && !/ \(side channel\)$/.test(n);
  const AT = [["01605500",65763,-79.33782,38.63567,"South Branch Potomac River"],["01607500",63280,-79.24365,38.63151,"South Fork South Branch Potomac River"],["01620500",59225,-79.23917,38.335,"North River"],["01621050",52995,-78.96031,38.48679,"Muddy Creek"],["01622000",65191,-78.91364,38.34041,"North River"],["01625000",64253,-78.86197,38.2618,"Middle River"],["01626000",63515,-78.90808,38.05764,"South River"],["01626850",63269,-78.87697,38.08875,"South River"],["01627500",61455,-78.83669,38.21874,"South River"],["01628500",67161,-78.75475,38.32263,"South Fork Shenandoah River"],["01629500",66002,-78.53473,38.64623,"South Fork Shenandoah River"],["01632000",61462,-78.8528,38.63706,"North Fork Shenandoah River"],["01632082",61223,-78.80336,38.60679,"Linville Creek"],["01632900",61345,-78.64279,38.69345,"Smith Creek"],["01633000",65107,-78.6389,38.74567,"North Fork Shenandoah River"],["01662800",61233,-78.07389,38.65568,"Battle Run"],["01663500",64615,-77.965,38.59179,"Hazel River"],["01665500",59857,-78.34001,38.28069,"Rapidan River"],["01666500",59852,-78.09556,38.32513,"Robinson River"],["01667500",64332,-77.975,38.35041,"Rapidan River"],["02011400",61819,-79.88144,38.04235,"Jackson River"],["02011460",56487,-79.76866,38.2454,"Back Creek"],["02011470",57200,-79.81172,38.1904,"Back Creek"],["02011490",51065,-79.83755,38.21457,"Little Back Creek"],["02011500",55439,-79.897,38.06957,"Back Creek"],["02011800",63755,-79.94922,37.94846,"Jackson River"],["02013000",61558,-80.047,37.8029,"Dunlap Creek"],["02013100",65319,-80.00061,37.78874,"Jackson River"],["02014000",63255,-80.04228,37.72901,"Potts Creek"],["02015700",62713,-79.57032,38.1954,"Bullpasture River"],["02016000",64283,-79.75949,37.7918,"Cowpasture River"],["02016500",66746,-79.78449,37.77374,"James River"],["02017500",61513,-80.10672,37.50624,"Johns Creek"],["02018000",65509,-79.91144,37.66596,"Craig Creek"],["02018500",55288,-80.00532,37.46819,"Catawba Creek"],["02019500",66113,-79.67893,37.53069,"James River"],["02020500",59947,-79.49365,37.98791,"Calfpasture River"],["02021500",64418,-79.42198,37.90735,"Maury River"],["02022500",61576,-79.44309,37.82569,"Kerrs Creek"],["02024000",64430,-79.39143,37.76263,"Maury River"],["02024752",65929,-79.36725,37.55542,"James River"],["02024915",57465,-79.27833,37.6975,"Pedlar River"],["02025500",66424,-79.26253,37.50125,"James River"],["02025652",54489,-79.16667,37.48528,"Harris Creek"],["02026000",65958,-78.82946,37.53625,"James River"],["02027000",59968,-78.98169,37.71542,"Tye River"],["02027500",52147,-79.02753,37.70236,"Piney River"],["02028500",60291,-78.82335,37.86958,"Rockfish River"],["02029000",65984,-78.4914,37.79737,"James River"],["02030000",60007,-78.45529,37.81264,"Hardware River"],["02030500",59805,-78.3775,37.70292,"Slate River"],["02031000",60050,-78.59279,38.10264,"Mechums River"],["02032250",60046,-78.55585,38.14069,"Moormans River"],["02032515",64312,-78.46057,38.1018,"South Fork Rivanna River"],["02032640",59822,-78.42473,38.16347,"North Fork Rivanna River"],["02034000",67018,-78.26584,37.85792,"Rivanna River"],["02035000",65891,-78.08583,37.67098,"James River"],["02038850",47932,-78.63584,37.41542,"Holiday Creek"],["02053800",62613,-80.26643,37.14013,"South Fork Roanoke River"],["02054500",65088,-80.20921,37.23652,"Roanoke River"],["02054530",65061,-80.13949,37.26791,"Roanoke River"],["02055000",64225,-79.93865,37.25847,"Roanoke River"],["02055100",53095,-79.93532,37.41763,"Tinker Creek"],["0205551614",61356,-79.90936,37.27789,"Tinker Creek"],["02056000",64276,-79.87143,37.25514,"Roanoke River"],["02056650",52461,-79.86809,37.22764,"Back Creek"],["02056900",62169,-79.8442,37.04514,"Blackwater River"],["02058400",64512,-79.52475,36.94598,"Pigg River"],["02059500",59680,-79.52031,37.1732,"Goose Creek"],["02060500",65900,-79.28564,37.10569,"Roanoke River"],["02061500",64204,-79.30364,37.20848,"Big Otter River"],["02062500",66903,-78.94572,37.03944,"Roanoke River"],["02064000",60589,-78.95974,37.12681,"Falling River"],["02072000",65712,-80.02476,36.78069,"Smith River"],["02072500",65765,-80.00088,36.77014,"Smith River"],["03067510",63790,-79.86978,38.61706,"Shavers Fork"],["03170000",65218,-80.55672,37.03763,"Little River"],["03171000",66294,-80.56922,37.14179,"New River"],["03173000",62145,-80.70951,37.26818,"Walker Creek"],["03175500",65260,-80.8498,37.30568,"Wolf Creek"],["03176500",66091,-80.86063,37.3729,"New River"],["03177120",62822,-80.88608,37.3485,"East River"],["03180500",65743,-79.83311,38.54373,"Greenbrier River"],["03181949",63585,-80.02781,38.19786,"Knapp Creek"],["03182500",65701,-80.13,38.18622,"Greenbrier River"],["03182700",63492,-80.28989,37.90861,"Anthony Creek"],["03183500",66200,-80.64147,37.72429,"Greenbrier River"],["03184000",66651,-80.80508,37.64012,"Greenbrier River"],["03187500",58152,-80.52647,38.29539,"Cranberry River"],["03188900",58875,-80.58806,38.16361,"Laurel Creek"]];
  // the verdict: [[title, words, color], …], the most cautious first. a: the stretch's own gauge's answer, or null without one
  function verdict(a, {acc, nest, ft, bt} = {}) {
    const out = [], red = COL.high, amber = COL.easy, add = (n, t, why, col) => out.push([n, t, why, col]), low = t => t[0].toLowerCase() + t.slice(1), k = a ? a.k : "";
    if (k === "high" || k === "warm") add(0, "Wait: " + low(a.t), a.why, red);
    // another creek's gauge says nothing where this stretch's own has a flow
    const e = [ft, bt].find(x => x && x.high && (x.own || !(a && a.flow)));
    if (e && !/high water/i.test(a && a.t)) add(1, e.own ? "Wait: high water" : "Wait: likely high water", "Don't wade. " + (e.own ? "The flow is much above normal for the date." : `Estimated from ${e.name}, ${e.mi} mi away. Not measured here.`), red);
    if (k !== "warm" && ft && ft.hot) add(1, ft.read ? "Wait: too warm to fish" : "Wait: likely too warm", `${ft.read ? `The water is ${ft.deg}` : `About ${ft.deg}`}°F${ft.read ? "" : " is usual for now, estimated and not measured here"}. Don't fish for trout at 68°F or warmer.`, red);
    else if (k !== "warm" && bt && bt.hot) add(4, "Careful in summer", "This water can pass 68°F. Don't fish for trout at 68 or warmer.", amber);
    if (ft && ft.up && (ft.own || !(a && a.flow))) add(2, ft.own ? "Wait: rising water" : "Wait: likely rising water", `Up about ${ft.up}% in 6 hours${ft.own || e === ft ? "" : `, estimated from ${ft.name}, ${ft.mi} mi away`}. Don't wade, and keep a way out. Fish only from a safe bank, or wait for it to drop.`, red);
    if (k === "ice") add(2, "Wait: near freezing, ice possible", a.why, red);
    if (acc && acc.warn) add(3, "Check access first", acc.note, red);
    if (nest) add(4, `Careful: ${low(nest)} may be nesting`, "Their eggs may be in the gravel too. Don't fish to trout on nests, and don't wade on clean, pale gravel.", amber);
    if (bt && bt.dam) add(4.5, "Careful: a dam sets the flow", "It can rise fast, so check the release first.", amber);
    if (k === "easy") add(5, "Careful: " + low(a.t), a.why, amber);
    if ((!a || k === "unknown") && !(e && !e.own)) add(6, "Not enough data", a ? a.why : "No live gauge measures this stretch. Look before you wade.", COL.unknown);
    if (k === "cold") add(7, "Slow: cold water", a.why, COL.cold);
    if (k === "good" && !out.length) add(8, a.t, a.why, COL.good);
    // a raised flow is no reason to stay home, but the wading note always stands, unless a stronger one does
    const u = !out.some(x => /high water|rising water/i.test(x[1])) && (a && a.up || [ft, bt].find(x => x && x.up75 && (x.own || !(a && a.flow))));
    if (u) add(9, "Careful wading: strong current", (typeof u === "string" ? u : u.own ? "The flow is above normal for the date." : `The flow is probably above normal for the date, estimated from ${u.name}, ${u.mi} mi away.`) + " Stay out where it's fast, deep or cloudy.", amber);
    return out.sort((x, y) => x[0] - y[0]).map(x => x.slice(1));
  }
  // a row of the list: good water where someone must ask first, or where trout may be nesting, is not simply "Good today"
  const row = (a, ask, nest) => { const t = [ask && "check access first", nest && nest.toLowerCase() + " may be nesting", a.up && "strong current, wade with care"].filter(Boolean).join(", "), tag = t && t[0].toUpperCase() + t.slice(1); return a.k === "good" && (ask || nest) ? {...a, k: "easy", rank: RANK.easy, t: "Good water", tag} : {...a, tag}; };
  if (typeof module !== "undefined" && module.exports) { module.exports = {judge, same, verdict, row, WARM, EASY}; return; }

  const name = s => { const l = (((root.LBL || (root.MAP3D || {}).lbl || {}).gauge_list) || []).find(r => String(r[0]) === s); return l ? l[1] : ""; };
  const site = p => { const s = p && p.g != null ? String(p.g) : ""; return s && same(name(s), p.n) ? s : ""; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"})[c]);
  const time = t => new Date(t).toLocaleString("en-US", {weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"});
  // the answer for a gauge, from the reading the page has of it (map_gauges.js)
  function of(s) {
    const c = root.gaugeLive && gaugeLive.cur(s), ph = c && c.src === "phone", now = Date.now();
    const a = judge(c && c.q, ph && c.w, ph && c.P, now), r = [c && c.q && c.q[0] != null && [num(c.q[0]) + " cfs", c.q[1]], ph && c.w && c.w[0] != null && [deg(c.w[0]), c.w[1]]].filter(Boolean);
    // both readings with their time, once if it is the same
    a.read = r.length === 2 && Math.abs(r[0][1] - r[1][1]) < 60e3 ? `${r[0][0]} and ${r[1][0]}, ${time(r[0][1])}` : r.map(x => `${x[0]}, ${time(x[1])}`).join(" · ");
    return a;
  }
  const load = l => root.gaugeLive ? gaugeLive.refresh(l) : Promise.resolve();
  function box(p) {
    const d = document.createElement("div"), s = site(p), told = {}; d.today = []; d.className = "gt-b"; d.setAttribute("aria-live", "polite");
    let wait = !!s;
    const draw = () => {
      const a = s ? of(s) : null, said = verdict(wait && a.k === "unknown" ? {k: "unknown", why: "Asking the gauge…"} : a, told), [top, ...more] = said, html = `<b style="color:${top[2]}">${esc(top[0])}</b><div>${esc(top[1])}</div>` + more.map(m => `<div class="gt-m"><b>${esc(m[0])}.</b> ${esc(m[1])}</div>`).join("") +
        (a && a.read ? `<div class="dm">${esc(a.read)}, at the ${esc(name(s))} gauge</div>` : "") +
        `<div class="dm">Not a trout score, and no promise that the creek is safe.</div><details><summary>Where the limits come from</summary>${SRC.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`).join(", ")}</details>`;
      // the water today without who may fish it: [title, color, the other cautions]
      const day = said.filter(m => m[0] !== "Check access first"); d.today = [day[0][0], day[0][2] === COL.good ? "ok" : day[0][2] === COL.unknown ? "un" : "ask", day.slice(1).map(m => m[0])]; if (d.onday) d.onday();
      if (d._h !== html) { d.innerHTML = d._h = html; document.dispatchEvent(new CustomEvent("popup-grow")); }
    };
    d.tell = o => { Object.assign(told, o); draw(); };
    draw(); if (s) { const done = () => { wait = false; draw(); }; load([s]).then(done, done); }
    return d;
  }
  const css = document.createElement("style");
  css.textContent = `.sh-card .gt-b{border-radius:10px;padding:7px 10px;margin-top:10px;background:#f1f3f5;font-size:14px;line-height:1.4}.gt-b>b{font-size:16px}.gt-b .gt-m{margin-top:4px}.gt-b summary{display:flex;align-items:center;min-height:44px;margin-bottom:-7px;cursor:pointer;color:var(--river)}.gt-b .dm{margin-top:4px}`;
  document.head.appendChild(css);
  root.goodToday = {site, box, row: (g, ask, nest) => row(of(g), ask, nest), GROUP, of, load, judge, at: AT};
})(typeof window === "undefined" ? {} : window);
