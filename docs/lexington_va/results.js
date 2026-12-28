// The filter bar and the Results list of the Lexington maps (Andrew, 2026-12-28): one list in place of the ranked list,
// "Find my trout" and "Big Trout". One row a creek, at its best stretch that passes the filters. It never mixes scores: the
// sort says which one is shown. The filters are streamFilter's (map_filter.js in the page), the words about a spot
// find_trout.js's and big_trout.js's.
//   fishList.init(o)      o: {M, home, side, narrow, setSheet, ic, toast, col(v), openFilters, openSpot(ll, id), popped()}
//   fishList.verdict(id, p), access(id, p)   the card's sentence, and "public", "part", "permit", "point", "private" or "unknown"
//   fishList.ids()        the creeks in the list now, by number: the map never hides one of them
(function () {
  "use strict";
  const FISH = {brook: 0, brown: 1, rainbow: 2}, MORE = 20, STOCKED = 75, HIDDEN = 60, BIG_HIDDEN = 70;
  const ACC = {public: "Public", part: "Partly public", permit: "Permit required", point: "Access point", private: "Private", unknown: "Access unknown"};
  const OPEN = new Set(["public", "part", "permit", "point"]);

  // ---- the list itself, no page needed (simpler-build/test.js runs it in node)
  // who may fish a stretch: what was checked by hand first (Big Trout, then Find my trout), then the land layer
  // (creek_facts.js: twentieths of the stretch open and private, and whether an access site is near)
  function access(id, pa, f, b, C) {
    if (b && b.acc !== "public") return b.acc;
    if (!b && f && f.c !== "P") return f.c === "L" ? "permit" : "point";
    if (!C) return b || pa === 1 ? "public" : "unknown";
    const at = i => C.acc.charCodeAt(i) - 48, o = at(id * 3);      // (a public stretch says "partly" where its banks are only partly open, as its card does)
    return b ? o && o < 20 ? "part" : "public" : o >= 20 ? "public" : o ? "part" : C.near[id] ? "point" : at(id * 3 + 1) >= 10 ? "private" : "unknown";
  }
  // names.js's creeks, each with the stretches to choose from: its best ones, and those Find my trout and Big Trout checked
  function creeks(E, I, F, B, C) {
    const out = [], by = new Map(), byId = new Map();
    const add = (k, id, ll, f, b) => {
      if (!I[id]) return;
      let c = k.c.find(x => x.id === id && (!b || !x.b));
      if (!c) { c = {id, ll, k}; k.c.push(c); if (!byId.has(id)) byId.set(id, c); }
      if (f) c.f = f; if (b) { c.b = b; if (b.tl) c.ll = b.tl; }
    };
    E.forEach((e, i) => {
      if (e[0] !== "s") return;
      const k = {n: e[1], i, box: e[5], rec: e[8] === "b", c: []};
      out.push(k); by.has(e[1]) ? by.get(e[1]).push(k) : by.set(e[1], [k]);
      [...(e[10] || []).filter(Boolean).map(x => [x[4], x[2], x[3]]), ...(e[9] ? [[e[9][3], e[9][1], e[9][2]]] : []), [e[6], e[3], e[4]]].forEach(([id, x, y]) => add(k, id, [x, y]));
    });
    const size = b => (b[2] - b[0]) * (b[3] - b[1]), inside = (b, [x, y]) => x >= b[0] - .002 && x <= b[2] + .002 && y >= b[1] - .002 && y <= b[3] + .002;
    const put = (r, ll, f, b) => {
      const had = byId.get(r.id);
      if (had) return add(had.k, r.id, ll, f, b);
      let k = (by.get(r.n) || []).filter(q => inside(q.box, ll)).sort((p, q) => size(p.box) - size(q.box))[0];
      if (!k) { k = {n: r.n === "Unnamed creek" && r.u ? `Unnamed creek, ${r.u}` : r.n, i: -1, c: []}; out.push(k); }
      add(k, r.id, ll, f, b);
    };
    (F ? F.rows : []).forEach(r => put(r, r.l[r.l.length >> 1], r));
    (B ? B.rows : []).forEach(r => put(r, r.l[0][r.l[0].length >> 1], null, r));
    out.forEach(k => k.c.forEach(c => {
      const p = I[c.id].properties;
      c.a = access(c.id, p.pa, c.f, c.b, C);
      c.p = Object.create(p, {pa: {value: OPEN.has(c.a) ? 1 : 0}});      // the filter's "Public access" goes by the same answer as the row
    }));
    return out;
  }
  // a stretch against the filters s, or null: {v: the score shown, w: which one, l: its label}
  // t: {pass(p), stock(p), hidden(f)}, the page's filter and stocked score, and Find my trout's Hidden score
  function fit(c, s, sort, t) {
    const p = c.p, j = FISH[s.sp], big = sort === "big", b = c.b;
    let v = 0, w = "w", l = j == null ? p.wl || "n" : (p.w3 || "nnn")[j];
    if (big) { v = !b || s.sp === "brook" ? 0 : s.sp === "brown" ? b.s[0] : s.sp === "rainbow" ? (b.g[1] === "Fail" ? 0 : b.s[1]) : Math.max(...b.s); w = "g"; }
    else {
      const wild = "cmlp".includes(l) ? (j == null ? p.fs : p["s" + "BNR"[j]]) || 0 : 0, st = t.stock(p) || 0, k = s.kind === "stocked" ? "s" : s.kind ? "" : s.score;
      if (k === "s" || k === "b" && st > wild) { v = st; w = "s"; } else v = wild;
      if (s.kind === "stocked" && v < STOCKED) v = 0;
    }
    if (!(v > 0) || v < (s.fish || 0) || !t.pass(p)) return null;
    if (s.kind === "proven" && !(j == null ? c.k.rec || /c/.test(p.w3 || "") : l === "c")) return null;
    const h = c.f ? t.hidden(c.f) : -1;
    if (s.kind === "hidden" && (h < HIDDEN || "un".includes(c.f.wl) || !OPEN.has(c.a) || big && v < BIG_HIDDEN)) return null;
    const walk = c.f ? c.f.w : b && b.hk != null ? b.hk : null;
    if (s.wk && !(walk != null && walk <= s.wk) || (s.co || s.bt || s.bc) && !b || s.co && b.co !== s.co || s.bt && b.t !== s.bt || s.bc && b.c !== s.bc) return null;
    return {c, k: c.k, v, w, l, h, walk, d: p.dm == null ? 999 : p.dm};
  }
  // one row a creek. no: Find my trout's "Not for me" answers: that spot goes, others like it move down; its score stays as it is
  function rank(ks, s, sort, t, no, box) {
    const out = [], close = sort === "close", order = (x, y) => close ? x.d - y.d || y.v - x.v : y.o - x.o || y.v - x.v || x.d - y.d || x.c.id - y.c.id;
    ks.forEach(k => {
      if (k.i < 0 && s.kind !== "hidden" && sort !== "big") return;      // unnamed creeks only in the two lists that always had them
      let top = null;
      k.c.forEach(c => {
        if (box && !box(c.ll) || no.some(n => n.id === c.id || n.why === "access" && c.f && n.n === c.f.n && n.u === c.f.u)) return;
        const x = fit(c, s, sort, t); if (!x) return;
        x.o = (s.kind === "hidden" ? x.h : x.v) - (c.f && no.length ? t.penalty(c.f, no) : 0);
        if (!top || order(x, top) < 0) top = x;
      });
      if (top) out.push(top);
    });
    return out.sort(order);
  }
  // does a card give Directions? "go", "ask" (they wait inside the access, under its warning) or "no": private, unknown, or
  // no land record. a: creek.access's answer; pk: the parking checked by hand
  const way = (who, a, pk) => !a || !OPEN.has(who) ? "no" : pk || who !== "point" && !a.walk ? "go" : "ask";
  if (typeof document === "undefined") { module.exports = {access, creeks, fit, rank, way, OPEN}; return; }

  // ---- words
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const mins = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`, SPOT = {R: "Resident", S: "Seasonal", C: "Confluence"};
  const three = s => s.sp in FISH ? s.sp : "";
  function heading(n, s) {
    const f = three(s), big = sort === "big", c = n === 1 ? "creek" : "creeks";
    const what = s.kind === "hidden" ? `quiet ${n === 1 ? "spot" : "spots"} for ${big ? "a big " + (f || "trout") : `wild ${f ? f + " " : ""}trout`}` : big ? `${c} that could hold a big ${f || "brown or rainbow"}`
      : s.kind === "stocked" || s.score === "s" ? `${c} stocked with ${f ? f + " " : ""}trout` : s.kind === "proven" || s.cf === "c" ? `${c} with confirmed wild ${f ? f + " " : ""}trout`
      : s.score === "b" && !s.kind ? `${c} for ${f ? f + " " : ""}trout, wild or stocked` : `${c} for wild ${f ? f + " " : ""}trout`;
    return `${n.toLocaleString("en-US")} ${what}${s.ty ? `, ${creek.name(s.ty).toLowerCase()}` : ""}${s.dr ? `, within ${mins(s.dr)}` : ""}${s.pa ? ", with public access" : ""}${area ? ", in this area" : ""}`;
  }
  const scoreName = s => { const f = three(s); return sort === "big" ? `the Big Trout score for ${f ? f + "s" : "browns or rainbows"}. It marks water that could hold one, not proof`
    : s.kind === "stocked" || s.score === "s" ? "the stocked trout score. It says nothing about wild trout" : s.score === "b" && !s.kind ? "the higher of wild and stocked, named on each row" : f ? `the wild ${f} score` : "the highest wild score: brook, brown or rainbow"; };
  const warm = c => { const d = new Date(), T = c.f && c.f.T; return !!T && T[d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0)] >= 68; };
  function reason(x, s) {
    const f = three(s) || wildSp.NAME[wildSp.best(x.c.p)] || "", fs = f ? f + "s" : "trout";
    if (warm(x.c)) return "Likely 68°F or warmer now: don't fish it";
    if (s.kind === "hidden") return `Hidden ${x.h} of 100, ${mins(Math.max(1, x.walk))} walk`;
    if (x.w === "g") return `${SPOT[x.c.b.t]} spot, ${x.c.b.c.toLowerCase()} confidence`;
    if (x.w === "s") return x.c.p.dh ? "Stocked, delayed harvest" : "Stocked by the state";
    return {c: `Wild ${fs} confirmed`, m: `Wild ${fs} mixed, origin unknown`, l: `Wild ${fs} likely, not confirmed`, p: `Wild ${fs} possible, not confirmed`}[x.l];
  }

  // ---- the page's side
  let O = null, M = null, box = null, bar = null, E = null, I = null, all = [], full = false, sort = "best", area = null, count = MORE, rows = [], memo = "", pins = [], lit = null, failed = false, moved = null;
  const F = () => window.streamFilter, T = () => window.findTrout, st = () => F().state();
  const tools = () => ({pass: p => F().pass(p, true), stock: F().stock, hidden: T().hidden, penalty: T().penalty});
  // (the Big Trout score has no label of its own: the fish chosen picks the score there, and hides nothing)
  const listed = (s = st()) => { const go = () => rank(all, s, sort, tools(), T().no(), area && (ll => area.contains(ll))); return sort === "big" ? F().trial({sp: "", kd: "", rec: false}, go) : go(); };
  function now() {
    if (!all.length) return rows = [];
    const key = JSON.stringify([st(), sort, area && area.toArray(), T().no().length, full, window.troutLabel && troutLabel.ready()]);
    if (key !== memo) { memo = key; count = MORE; rows = listed(); }
    return rows;
  }
  const shown = () => { const l = now(); return l.slice(0, count); };
  const pinOf = (x, s) => !OPEN.has(x.c.a) ? "rk-any shut" : x.w === "s" ? "rk-blue" : s.kind === "hidden" ? "rk-gold" : x.w === "w" && x.l === "c" ? "rk-red" : "rk-any";
  const name = x => x.k.i < 0 ? x.k.n : riverSection.name(x.c.id, x.k.n);
  // with nothing left, the one filter that gives the most back when it goes
  function loosen() {
    return [...F().active().map(a => ({t: `Take off ${a.t}`, off: a.off})), ...(area ? [{t: "Search the whole map", area: 1}] : [])].map(a => {
      const was = area; if (a.area) area = null;
      try { return {...a, n: F().trial(a.off || {}, () => listed()).length}; } finally { area = was; }
    }).filter(a => a.n).sort((a, b) => b.n - a.n)[0];
  }
  function draw() {
    if (!box) return;
    if (failed) { box.innerHTML = `<div class="rk-none" role="alert">The creek list didn't load. Check your connection.<br><button type="button" class="sh-chip rk-again">Try again</button></div>`; pin([]); return; }
    if (!all.length) { box.innerHTML = `<div class="rk-hd" role="status">Loading the creeks…</div>`; return; }
    if (mapAct.on) { pin([]); return; }
    if (!full && (sort === "big" || F().listed())) { box.innerHTML = `<div class="rk-hd" role="status">Loading the checked spots…</div>`; pin([]); return; }
    const s = st(), xs = shown(), n = rows.length, no = T().no().length, f = three(s), bigs = f === "rainbow" ? "rainbows" : f === "brown" ? "browns" : "trout", w = sort === "big" && window.bigTrout ? bigTrout.warn() : "", l = n ? null : loosen();
    const at = document.activeElement && document.activeElement.id === "rk-sort";
    box.innerHTML = `<div class="rk-hd"><h2 role="status">${esc(n ? heading(n, s) : "No creek fits every filter")}</h2>` +
      `<div class="rk-so"><label for="rk-sort">Sort</label><select id="rk-sort">${[["best", "Best match"], ["big", `Biggest ${bigs}`], ["close", "Closest"]].map(([k, t]) => `<option value="${k}"${k === sort ? " selected" : ""}>${t}</option>`).join("")}</select>` +
      (sort === "big" ? `<button type="button" class="rk-t" data-do="best">Turn off</button>` : "") + (area ? `<button type="button" class="rk-t" data-do="whole">Whole map</button>` : "") + `</div>` +
      (n ? `<p>Score: ${esc(scoreName(s))}. Check access before you go.</p>` : "") + (w ? `<p class="rk-w">${esc(w)}</p>` : "") +
      (no ? `<p>Changed by ${no} “Not for me” ${no === 1 ? "answer" : "answers"}. <button type="button" class="rk-t" data-do="yes">Clear</button></p>` : "") + `</div>` +
      (n ? xs.map((x, i) => row(x, i, s)).join("") : `<div class="rk-none">${l ? `<button type="button" class="sh-chip on" data-do="loosen">${esc(l.t)}: ${l.n.toLocaleString("en-US")} ${l.n === 1 ? "creek" : "creeks"}</button>` : sort === "big" && f === "brook" ? "The Big Trout score covers browns and rainbows only." : "No one filter opens it up. Clear a few."}</div>`) +
      (n > xs.length ? `<button type="button" class="sh-chip rk-more" data-do="more">Show ${Math.min(MORE, n - xs.length)} more</button>` : "");
    box._l = l;
    if (at) document.getElementById("rk-sort").focus({preventScroll: true});
    pin(xs, s); mark();
  }
  const typeTag = id => { const k = creek.ready() ? creek.type(id) : "", t = k && creek.TYPES.find(x => x[0] === k); return t ? ` · <span class="ty-t"><i style="background:${t[2]}"></i>${t[1].replace("-influenced", "")}</span>` : ""; };      // short, as in the filter; the card has the full words
  // the card's sentence: the fish asked for (else its best one), who may fish it, the drive
  const WILD = {c: f => `Proven wild ${f}`, m: f => `Wild ${f}, origin unknown`, l: f => `Wild ${f} likely, not confirmed`, p: f => `Wild ${f} possible, not confirmed`, u: f => `Wild ${f} unlikely`, k: () => "In a lake, so not scored"};
  const WHO = {public: "Public access", part: "Partly public", permit: "Permit required", point: "Public only at the access point", private: "Private", unknown: "Access unknown"};
  const who = (id, p) => { const c = fishList.find(id); return c ? c.a : access(id, p.pa, null, null, window.CREEK_FACTS); };
  function verdict(id, p) {
    const f = three(st()) || wildSp.NAME[wildSp.best(p)], l = three(st()) ? (p.w3 || "nnn")[FISH[f]] : p.wl, d = p.dm ?? (all.length && I[id] ? I[id].properties.dm : null);
    return [!mapAct.on && (WILD[l] || (f => `Not enough data on wild ${f}`))(f ? f + "s" : "trout"), !mapAct.on && p.ss > 0 && "Stocked", WHO[who(id, p)], d == null ? "Drive unknown" : `${mins(d)} drive`].filter(Boolean).join(". ") + ".";
  }
  const row = (x, i, s) => `<button type="button" class="rk-r" data-i="${i}" data-id="${x.c.id}"><span class="rk-pin ${pinOf(x, s)}">${i + 1}</span><span><b>${esc(name(x))}</b>` +
    `<small>${x.d < 999 ? mins(x.d) : "Drive unknown"} · <span class="${OPEN.has(x.c.a) ? "" : "rk-no"}">${ACC[x.c.a]}</span>${typeTag(x.c.id)}</small><small>${esc(reason(x, s))}</small></span>` +
    `<span class="rk-s" style="border-color:${O.col(x.v)}" aria-label="Score ${x.v} of 100">${x.v}</span></button>`;

  // ---- the pins, one a row; where two would overlap the better one shows
  function pin(xs, s) {
    pins.forEach(p => p.m.remove());
    pins = xs.map((x, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "rk-m"; el.tabIndex = -1; el.title = name(x); el.setAttribute("aria-label", `${name(x)}, number ${i + 1}`);      // the list is the keyboard's way in
      el.innerHTML = `<span class="rk-pin ${pinOf(x, s)}">${i + 1}</span>`;
      el.addEventListener("click", e => { e.stopPropagation(); go(x); });
      el.addEventListener("mouseenter", () => light(x.c.id)); el.addEventListener("mouseleave", () => light(null));
      return {el, id: x.c.id, ll: x.c.ll, m: new maplibregl.Marker({element: el}).setLngLat(x.c.ll).addTo(M)};
    });
    apart();
  }
  function apart() {
    const at = [], gap = phoneMap.finger() ? 46 : 30;
    pins.forEach(p => { const q = M.project(p.ll), hit = at.some(o => Math.hypot(o.x - q.x, o.y - q.y) < gap); p.el.hidden = hit; if (!hit) at.push(q); });
  }
  const mark = () => { const id = mapUI.state.selected; box.querySelectorAll(".rk-r").forEach(r => r.classList.toggle("on", +r.dataset.id === id)); pins.forEach(p => p.el.classList.toggle("on", p.id === id)); };
  // a row, its pin and its line light up together
  function light(id, fromMap) {
    if (lit === id) return;
    if (!fromMap) { const on = (i, hover) => i != null && M.setFeatureState({source: "vt", sourceLayer: "streams", id: i}, {hover}); on(lit, false); on(id, true); }
    lit = id;
    box.querySelectorAll(".rk-r").forEach(r => r.classList.toggle("hv", +r.dataset.id === id)); pins.forEach(p => p.el.classList.toggle("hv", p.id === id));
  }
  function go(x, fromRow) {
    mapUI.setState({selected: x.c.id}); mark();
    O.picked(!!fromRow);
    if (x.k.i >= 0) return streamSearch.show(x.k.i, [x.v, ...x.c.ll, x.c.id]);
    M.easeTo({center: x.c.ll, zoom: Math.max(M.getZoom(), 13.5), duration: 700}); O.openSpot(new maplibregl.LngLat(...x.c.ll), x.c.id);
  }

  // ---- the filter bar: over the map's top edge, on a phone in the sheet. An on-filter shows its value and an ×
  const DRIVES = [30, 45, 60, 90, 120], KIND = {proven: "Proven", stocked: "Stocked", hidden: "Hidden"}, INBAR = ["sp", "ty", "kind", "dr", "pa"];
  const colored = () => (document.querySelector("#modes button.on") || {dataset: {}}).dataset.m === "t";
  const sync = () => {
    if (!bar) return;
    document.querySelectorAll(".sh-ty button").forEach(b => b.setAttribute("aria-pressed", b.dataset.ty == null ? colored() : b.dataset.ty === st().ty));
    const s = st(), f = three(s), more = F().active().filter(a => !INBAR.some(k => k in a.off) || "sp" in a.off && !f).length, was = bar.contains(document.activeElement) && document.activeElement.dataset.k;
    const one = (k, label, val, words, list) => `<span class="fb-c${val ? " on" : ""}"><label><span>${val ? words : label}</span><select data-k="${k}" aria-label="${label}">${list.map(([v, t]) => `<option value="${v}"${String(v) === String(val || "") ? " selected" : ""}>${t}</option>`).join("")}</select></label>` +
      (val ? `<button type="button" data-off="${k}" aria-label="Take off ${words}">${O.ic("x")}</button>` : "") + `</span>`;
    bar.innerHTML = one("fish", "Fish", f, f && f[0].toUpperCase() + f.slice(1), [["", "Any trout"], ["brown", "Brown"], ["brook", "Brook"], ["rainbow", "Rainbow"]]) +
      one("stream", "Stream", s.ty, s.ty && creek.name(s.ty), [["", "Any stream"], ["S", "Spring creek"], ["L", "Limestone"], ["F", "Freestone"], ["T", "Tailwater"], ["color", colored() ? "Color creeks by score" : "Color creeks by stream type"]]) +
      one("type", "Type", s.kind, KIND[s.kind], [["", "Any type"], ["proven", "Proven: wild trout confirmed"], ["stocked", "Stocked: well stocked by the state"], ["hidden", "Hidden: a walk in, few reports"]]) +
      one("drive", "Drive", s.dr, s.dr && mins(s.dr), [["", "Any drive from Lexington"], ...DRIVES.map(m => [m, mins(m) + " or less"])]) +
      `<button type="button" class="fb-c${s.pa ? " on" : ""}" data-k="access" aria-pressed="${!!s.pa}">Public${s.pa ? O.ic("x") : ""}</button>` +
      `<button type="button" class="fb-c" data-k="more">More filters${more ? ` (${more})` : ""}</button>` + (F().on() ? `<button type="button" class="fb-clr" data-k="clear">Clear</button>` : "");
    if (was) { const e = bar.querySelector(`[data-k="${was}"]`); if (e) e.focus({preventScroll: true}); }
  };
  // on a phone the stream types are a row of their own, a tap each, with "Color by type" at its end
  function typeRow() {
    const row = document.createElement("div"), key = Object.fromEntries(creek.TYPES.map(t => [t[0], t[2]]));
    row.className = "sh-ty"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Stream type");
    row.innerHTML = [["", "All"], ["S", "Spring creek"], ["L", "Limestone"], ["F", "Freestone"], ["T", "Tailwater"]].map(([k, t]) => `<button type="button" data-ty="${k}">${k ? `<i style="background:${key[k]}"></i>` : ""}${t}</button>`).join("") + `<button type="button" class="ty-c">Color<br>by type</button>`;
    row.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.ty == null) { document.querySelector(`#modes [data-m=${colored() ? "f" : "t"}]`).click(); sync(); } else mapUI.setState({stream: b.dataset.ty}); });
    O.home.querySelector(".sh-frow").after(row);
  }
  function mountBar() {
    typeRow();
    bar = document.createElement("div"); bar.id = "fb"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Filters");
    const put = () => { const to = O.narrow() ? O.home.querySelector(".sh-frow") : document.body; if (bar.parentNode !== to) to.appendChild(bar); };
    bar.addEventListener("change", e => {
      const k = e.target.dataset.k, v = e.target.value;
      if (v === "color") { document.querySelector(`#modes [data-m=${colored() ? "f" : "t"}]`).click(); sync(); } else mapUI.setState({[k]: v});
    });
    bar.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.off) { mapUI.setState({[b.dataset.off]: ""}); bar.querySelector(`[data-k="${b.dataset.off}"]`).focus({preventScroll: true}); }
      else if (b.dataset.k === "access") mapUI.setState({access: st().pa ? "" : "public"});
      else if (b.dataset.k === "clear") F().clear(); else if (b.dataset.k === "more") O.openFilters();
    });
    put(); addEventListener("resize", put); sync();
  }
  // More filters: what only the list knows, at the head of the page's own sliders
  function moreFilters() {
    const sf = document.querySelector("#layers .sf"); if (!sf) return;
    const d = document.createElement("div"); d.className = "fm"; sf.prepend(d);
    const fill = () => {
      const s = st(), co = window.BIG ? [...new Set(BIG.rows.map(o => o.co))].sort() : s.co ? [s.co] : [];
      const one = (k, t, list) => `<label>${t}<select data-k="${k}">${list.map(([v, w]) => `<option value="${esc(v)}"${String(v) === String(s[k]) ? " selected" : ""}>${esc(w)}</option>`).join("")}</select></label>`;
      d.innerHTML = one("wk", "Longest walk", [[0, "Any walk"], ...[10, 20, 30, 45, 60, 90].map(m => [m, mins(m)])]) + `<p>These three cover the ${window.BIG ? BIG.rows.length : ""} stretches checked for big trout:</p>` +
        one("co", "County", [["", "Any county"], ...co.map(c => [c, c.replace(/ County$/, "")])]) + one("bt", "Spot type", [["", "Any spot"], ["R", "Resident: could stay all year"], ["S", "Seasonal: part of the year"], ["C", "Confluence: a cold creek comes in"]]) + one("bc", "Confidence", [["", "Any"], ["High", "High"], ["Medium", "Medium"], ["Low", "Low"]]);
    };
    d.addEventListener("change", e => { const k = e.target.dataset.k, v = e.target.value; F().update({[k]: k === "wk" ? +v : v}); const n = d.querySelector(`[data-k=${k}]`); if (n) n.focus({preventScroll: true}); });
    document.addEventListener("ui-state", fill); document.addEventListener("results-data", fill); fill();
  }

  // ---- the data: the names, the scores and the land first; what was checked by hand once the list stands
  async function load() {
    failed = false; draw();
    const get = f => window.StreamsLoad.script(f);
    try { [E, I] = await Promise.all([streamSearch.names(), streamSearch.names().catch(() => {}).then(() => StreamsTiles.index()), creek.load().catch(e => console.warn("creek facts", e))]); }
    catch (e) { console.error(e); failed = true; return draw(); }
    build();
    const more = await Promise.allSettled([get("find_data.js"), get("big_trout_data.js")]);
    more.forEach(r => r.status === "rejected" && console.warn("results", r.reason));
    full = true; build(); document.dispatchEvent(new Event("results-data"));
  }
  function build() { all = creeks(E, I, window.FIND, window.BIG, window.CREEK_FACTS); memo = ""; draw(); if (O.restyle) O.restyle(); }

  const CSS = `
#fb{display:flex;gap:6px;align-items:center;flex:none}
#fb .fb-c{position:relative;display:inline-flex;align-items:center;flex:none;height:36px;box-sizing:border-box;border:1px solid #9fb0a8;border-radius:18px;background:#fff;color:var(--ink);font:600 13px/1 Overpass,system-ui,sans-serif;white-space:nowrap;cursor:pointer}
#fb button.fb-c{padding:2px 12px 0;gap:4px}#fb .fb-c.on{background:var(--spruce);border-color:var(--spruce);color:#fff}
#fb label{position:relative;display:flex;align-items:center;height:100%;padding:2px 22px 0 12px;cursor:pointer}#fb label::after{content:"";position:absolute;right:10px;top:13px;width:5px;height:5px;border:solid currentColor;border-width:0 1.5px 1.5px 0;transform:rotate(45deg)}
#fb .on label{padding-right:4px}#fb .on label::after{display:none}
.shell #fb select{position:absolute;inset:0;width:100%;height:100%;min-height:0;margin:0;padding:0;opacity:0;cursor:pointer}
#fb .on>button{display:flex;align-items:center;justify-content:center;width:28px;height:100%;padding:0;border:0;border-radius:18px;background:none;color:inherit;cursor:pointer}#fb .shi{width:13px;height:13px;stroke-width:3}
#fb label:has(select:focus-visible){outline:3px solid var(--gold);outline-offset:2px;border-radius:18px}
#fb .fb-clr{flex:none;height:36px;border:0;background:none;padding:2px 6px 0;color:var(--river);font:600 13px/1 Overpass,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
.act-x #fb{display:none}
.rk-hd h2{margin:0;font-size:17px;font-weight:700;line-height:1.25;color:var(--ink)}.rk-hd p{margin:4px 0 0;font-size:13px;line-height:1.35}.rk-so{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:13px}
.shell .rk-so select{height:32px;border:1px solid #9fb0a8;border-radius:8px;background:#fff;color:var(--ink);font:600 13px Overpass,system-ui,sans-serif;padding:0 6px}
.shell .rk-t{border:0;background:none;padding:4px 2px;color:var(--river);font:600 13px Overpass,system-ui,sans-serif;text-decoration:underline;cursor:pointer}.shell .rk-hd .rk-w{padding:6px 10px;border-radius:8px;background:#fff3d6;color:#5c3a00}
.rk-no{color:#a3260f;font-weight:700}.rk-pin.shut{border-style:dashed}.rk-r.hv{background:#f2f5ea}.rk-m.hv .rk-pin{transform:scale(1.2)}.rk-m[hidden]{display:none}.shell .rk-more{margin:10px 0 14px;justify-content:center;width:100%}
.rk .rk-r small{font-size:13px;letter-spacing:-.1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#fb-area{position:fixed;z-index:5;height:36px;padding:2px 16px 0;border:0;border-radius:18px;background:var(--river);color:#fff;font:700 13px/1 Overpass,system-ui,sans-serif;box-shadow:0 2px 10px rgba(16,51,46,.3);cursor:pointer}#fb-area[hidden]{display:none}
.fm{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 14px}.fm label{font-size:13px;color:var(--soft);min-width:0}.fm p{grid-column:1/-1;margin:4px 0 0;font-size:13px;color:var(--soft)}
.shell .fm select{display:block;width:100%;min-height:40px;border:1px solid #9fb0a8;border-radius:8px;background:#fff;color:var(--ink);font:15px Overpass,system-ui,sans-serif;padding:0 8px}
@media (max-width:640px){#fb{gap:8px}#fb .fb-c:has([data-k=stream]){display:none}#fb .fb-c,#fb .fb-clr{height:44px;border-radius:22px;font-size:15px}#fb .fb-c.on>button{width:44px}#fb label::after{top:17px}#fb-area{height:44px;border-radius:22px;font-size:15px;top:calc(var(--top) + 64px + var(--strip,0px));left:50%;transform:translateX(-50%)}.shell .rk-so select,.shell .rk-t{min-height:44px;font-size:16px}.shell .fm select{min-height:44px}}
@media (min-width:641px){.sh-ty{display:none}#fb{position:fixed;z-index:5;top:12px;left:calc(var(--side) + 12px);max-width:calc(100vw - var(--side) - 24px)}#fb .fb-c{box-shadow:0 1px 6px rgba(16,51,46,.25)}#fb .fb-clr{background:#fff;border-radius:18px;padding:2px 12px 0;box-shadow:0 1px 6px rgba(16,51,46,.25)}
#fb-area{top:58px;left:calc(50% + var(--side) / 2);transform:translateX(-50%)}}`;

  window.fishList = {
    ids: () => mapAct.on || !all.length ? [] : (F().listed() ? now() : shown()).map(x => x.c.id),
    verdict, access: who, way, light, redraw: () => { memo = ""; draw(); if (O.restyle) O.restyle(); }, find: id => { for (const k of all) for (const c of k.c) if (c.id === id && (c.f || c.b)) return c; return null; },
    // the stretches closest to this one (find_trout.js like): opened as a list row is
    show: id => { for (const k of all) for (const c of k.c) if (c.id === id) return go({c, k, v: 0}); },
    init(o) {
      O = o; M = o.M; box = o.home.querySelector(".rk");
      const by = /[&#]sort=(big|close)/.exec(o.link || location.hash); if (by) mapUI.setState({sort: sort = by[1]});
      const css = document.createElement("style"); css.textContent = phoneMap.media(CSS); document.head.appendChild(css);
      mountBar(); moreFilters();
      const btn = document.createElement("button"); btn.id = "fb-area"; btn.type = "button"; btn.textContent = "Search this area"; btn.hidden = true; document.body.appendChild(btn);
      btn.addEventListener("click", () => { area = M.getBounds(); btn.hidden = true; box.parentNode.scrollTop = 0; fishList.redraw(); });
      box.addEventListener("click", e => {
        const r = e.target.closest(".rk-r"), b = e.target.closest("[data-do]"); if (r) return go(rows[+r.dataset.i], true);
        if (e.target.closest(".rk-again")) return load(); if (!b) return;
        const l = box._l, act = {best: () => mapUI.setState({sort: "best"}), whole: () => { area = null; fishList.redraw(); }, yes: () => { T().no([]); fishList.redraw(); },
          loosen: () => l.area ? act.whole() : F().update(l.off), more: () => { const i = count; count += MORE; draw(); const n = box.querySelector(`.rk-r[data-i="${i}"]`); if (n) n.focus({preventScroll: true}); if (O.restyle) O.restyle(); }};
        act[b.dataset.do]();
      });
      box.addEventListener("change", e => { if (e.target.id === "rk-sort") mapUI.setState({sort: e.target.value}); });
      box.addEventListener("mouseover", e => { const r = e.target.closest(".rk-r"); light(r ? +r.dataset.id : null); }); box.addEventListener("mouseleave", () => light(null));
      let due = 0; const soon = () => { cancelAnimationFrame(due); due = requestAnimationFrame(draw); };
      document.addEventListener("ui-state", () => { sync(); if (mapUI.state.sort !== sort) { sort = mapUI.state.sort; soon(); if (O.restyle) requestAnimationFrame(O.restyle); } });
      document.addEventListener("streamfilter", soon); document.addEventListener("mapkey", sync);
      document.addEventListener("map-act", () => { btn.hidden = true; if (!mapAct.on && !all.length) load(); soon(); });
      document.addEventListener("card-shut", () => { mapUI.setState({selected: null}); mark(); });
      // the list stays as it is while the map moves; the button asks for this part of it
      M.on("moveend", e => { apart(); if (e.originalEvent && !mapAct.on && all.length && !O.popped()) btn.hidden = false; });
      if (!mapAct.on) load();
    }};
})();
