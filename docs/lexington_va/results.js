// The filter bar and the Results list of the Lexington maps (Andrew, 2026-12-28): one list in place of the ranked list,
// "Find my trout" and "Big Trout". One row a creek, at its best stretch that passes the filters. It never mixes scores: the
// sort says which one is shown. The filters are streamFilter's (map_filter.js in the page), the words about a spot
// find_trout.js's and big_trout.js's.
//   fishList.init(o)      o: {M, home, side, narrow, setSheet, ic, toast, col(v), openFilters, openSpot(ll, id), popped()}
//   fishList.verdict(id, p)   the card's sentence
//   fishList.access(id, p)    who may fish a stretch, the one answer every part of the page uses: see answer() below
//   fishList.water()      which creeks the map draws whole, because one of their stretches matches; edges(k) their public access, for the outline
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
    if (f && f.c === "L" && !(b && !OPEN.has(b.acc))) return "permit";
    if (b && b.acc !== "public") return b.acc;
    if (!b && f && f.c !== "P") return "point";
    if (!C) return b || pa === 1 ? "public" : "unknown";
    const at = i => C.acc.charCodeAt(i) - 48, o = at(id * 3);      // (a public stretch says "partly" where its banks are only partly open, as its card does)
    return o >= 20 ? "public" : b || o ? "part" : C.near[id] ? "point" : at(id * 3 + 1) >= 10 ? "private" : "unknown";
  }
  // the same with its words. a: as above; clash: the hand-checked record and the land record disagree, so both are told and
  // neither is picked; walk: the mapped walk in crosses land that isn't public; warn: true unless it is all plainly public
  function answer(id, pa, f, b, C) {
    const a = access(id, pa, f, b, C), open = OPEN.has(a), list = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1);
    if (!C) return {a, short: "Loading", more: "", label: "Access still loading", clash: false, walk: false, warn: true, note: "The land record isn't in yet. Treat this water as private until it is."};
    const at = i => C.acc.charCodeAt(id * 3 + i) - 48, o = at(0), near = C.near[id], walk = open && !!(at(2) & 1), land = o >= 20 ? "public" : o ? "part" : near ? "point" : "none";
    const H = b && b.acc !== "public" ? b.acc : f && f.c !== "P" ? (f.c === "L" ? "permit" : "point") : b || f ? "public" : "", u = (b && b.u) || (f && f.u) || "", at_ = u ? ": " + u : "", permit = !!f && f.c === "L" || H === "permit";
    const clash = H === "public" ? !o : H === "part" ? land !== "part" : H === "permit" || (H === "point" ? land !== "point" : !!H && land !== "none"), pub = near && list(near);
    const says = {public: "Land records show public land on both banks.", part: `Land records show about ${o * 5}% of the banks as public.`, point: `Land records show no public land on the banks, only the access point ${pub}.`, none: `Land records show no public land on ${H === "part" && !permit ? "the rest" : "this stretch"}.`}[land];
    const note = clash ? "Records disagree. " + {public: `Recorded as open${at_}. ${says} Ask first.`, part: `Part is recorded as open${at_}${permit ? ", with the free state landowner permit" : ""}. ${says} Ask first.`, permit: `Private land, open only with the free state landowner permit${at_}. ${says} Get the permit first.`,
        point: `Recorded as open only at the public access point${at_}. ${says} Stay at the access point unless an owner says yes.`, private: `Recorded as private or closed. ${says} Treat it as private and ask first.`, unknown: `One check couldn't tell who owns the banks. ${says} Treat it as private and ask first.`}[H]
      : a === "public" ? `Land records show public land on both banks${at_}. Check before you go.` : a === "part" ? `About ${o * 5}% of the banks are recorded as public${at_}. The rest is private or unknown. Ask before you leave the public land.`
      : a === "point" ? `Public only at ${pub || u || "the access point"}. Permission needed away from it.` : (a === "unknown" ? "Nobody has confirmed who may fish here. " : "") + "Permission needed: no open public land is recorded along this stretch.";
    return {a, clash, walk, warn: a !== "public" || clash || walk, short: clash && open && !permit ? "Ask first" : walk && a === "public" ? "Public water" : ACC[a], more: clash ? "records disagree" : walk ? "check the walk in" : "",
      get label() { return this.short === "Ask first" ? "Records disagree, ask first" : this.short + (this.more ? ", " + this.more : ""); }, note: note + (walk ? " Permission needed for the way in: the mapped walk crosses land that isn't listed as public." : "")};
  }
  // names.js's creeks, each with the stretches to choose from: its best ones, and those Find my trout and Big Trout checked
  function creeks(E, I, F, B, C, G) {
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
    (G || []).forEach(([g, id, x, y, n]) => { if (!I[id]) return; const had = byId.has(id); put({id, n}, [x, y]); const c = byId.get(id); c.g = g; if (!had) c.only = true; });
    out.forEach(k => k.c.forEach(c => {
      const p = I[c.id].properties;
      c.a = access(c.id, p.pa, c.f, c.b, C); c.say = () => answer(c.id, p.pa, c.f, c.b, C);
      // the filter's "Public access" goes by the same answer as the row; the type is set here, or a list made before the page fills it in would let every type through
      c.p = Object.create(p, {pa: {value: OPEN.has(c.a) ? 1 : 0}, ...(C ? {ty: {value: C.type[c.id] || "U"}} : {})});
    }));
    return out;
  }
  // a checked stretch's Big Trout score for the trout chosen, or null: that score covers browns and rainbows only
  const bigVal = (b, sp) => sp === "brook" ? null : sp === "brown" ? b.s[0] : sp === "rainbow" ? (b.g[1] === "Fail" ? 0 : b.s[1]) : Math.max(...b.s);
  // a stretch against the filters s, or null: {v: the score shown, w: which one, l: its label}
  // t: {pass(p), stock(p), hidden(f)}, the page's filter and stocked score, and Find my trout's Hidden score
  function fit(c, s, sort, t) {
    const p = c.p, j = FISH[s.sp], big = sort === "big", b = c.b;
    let v = 0, w = "w", l = j == null ? p.wl || "n" : (p.w3 || "nnn")[j];
    if (big) { v = b && bigVal(b, s.sp) || 0; w = "g"; }
    else {
      const wild = "cmlp".includes(l) ? (j == null ? p.fs : p["s" + "BNR"[j]]) || 0 : 0, st = t.stock(p) || 0, k = s.kind === "stocked" ? "s" : s.kind ? "" : s.score;
      if (k === "s" || k === "b" && st > wild) { v = st; w = "s"; } else v = wild;
      if (s.kind === "stocked" && v < STOCKED) v = 0;
    }
    if (!(v > 0) || v < (s.fish || 0) || !t.pass(p)) return null;
    if (s.kind === "proven" && !(j == null ? c.k.rec || /c/.test(p.w3 || "") : l === "c")) return null;
    if (s.pw && (!OPEN.has(c.a) || c.say().walk)) return null;
    const h = c.f ? t.hidden(c.f) : -1;
    if (s.kind === "hidden" && (h < HIDDEN || "un".includes(c.f.wl) || !OPEN.has(c.a) || big && v < BIG_HIDDEN)) return null;
    const walk = c.f ? c.f.w : b && b.hk != null ? b.hk : null;
    if (s.wk && !(walk != null && walk <= s.wk) || (s.co || s.bt || s.bc) && !b || s.co && b.co !== s.co || s.bt && b.t !== s.bt || s.bc && b.c !== s.bc) return null;
    return {c, k: c.k, v, w, l, h, walk, d: p.dm == null ? 999 : p.dm};
  }
  // one row a creek. no: Find my trout's "Not for me" answers: that spot goes, others like it move down; its score stays as it is
  function rank(ks, s, sort, t, no, box) {
    const out = [], close = sort === "close", today = sort === "today", order = (x, y) => today && y.a.rank - x.a.rank || (close ? x.d - y.d || y.v - x.v : y.o - x.o || y.v - x.v || x.d - y.d || x.c.id - y.c.id);
    ks.forEach(k => {
      if (k.i < 0 && s.kind !== "hidden" && sort !== "big" && !today) return;      // unnamed creeks only in the two lists that always had them
      let top = null;
      k.c.forEach(c => {
        if (box && !box(c.ll) || no.some(n => n.id === c.id || n.why === "access" && c.f && n.n === c.f.n && n.u === c.f.u)) return;
        if (today ? !c.g : c.only) return;
        const x = fit(c, s, sort, t); if (!x) return;
        if (today) x.a = t.today(c.g, c);
        x.o = (s.kind === "hidden" ? x.h * x.v / 100 : x.v) - (c.f && no.length ? t.penalty(c.f, no) : 0);
        if (!top || order(x, top) < 0) top = x;
      });
      if (top) out.push(top);
    });
    return out.sort(order);
  }
  // does a card give Directions? "go", "ask" (they wait inside the access, under its warning) or "no": private, unknown, or
  // no land record. a: its answer(); pk: the parking checked by hand
  const way = (who, a, pk) => !a || !OPEN.has(who) ? "no" : pk || who !== "point" && !a.walk && !a.clash ? "go" : "ask";
  // creek_reaches.js as stretch number -> "name|drainage"; a creek is the two together, since 427 names occur in more than one drainage
  // (two creeks of one name in one drainage that don't touch end in "|1", "|2")
  const reachKeys = l => { const m = new Map(); l.forEach(([k, ...s]) => s.reduce((v, d) => (m.set(v + d, k), v + d), 0)); return m; };
  if (typeof document === "undefined") { module.exports = {access, answer, creeks, fit, rank, way, OPEN, reachKeys}; return; }

  // ---- words
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const mins = m => m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ""}`;
  const three = s => s.sp in FISH ? s.sp : "";
  function heading(n, s) {
    const f = three(s), big = sort === "big", c = n === 1 ? "creek" : "creeks";
    if (sort === "today") return [`${rows.some(x => x.a.k === "good") ? "Water now at" : "Nothing rates good right now:"} ${n} ${f ? f + " trout " : ""}${c} with a live gauge`, `${s.dr ? `, within ${mins(s.dr)}` : ""}${s.pa ? ", with public access" : ""}${area ? ", in this area" : ""}`];      // never "creeks for wild trout": some are not for today
    const what = s.kind === "hidden" ? `quiet ${n === 1 ? "spot" : "spots"} for ${big ? "a big " + (f || "trout") : `wild ${f ? f + " " : ""}trout`}` : big ? `${c} that could hold a big ${f || "brown or rainbow"}`
      : s.kind === "stocked" || s.score === "s" ? `${c} stocked with ${f ? f + " " : ""}trout` : s.kind === "proven" || s.cf === "c" ? `${c} with confirmed wild ${f ? f + " " : ""}trout`
      : s.score === "b" && !s.kind ? `${c} for ${f ? f + " " : ""}trout, wild or stocked` : `${c} for wild ${f ? f + " " : ""}trout`;
    return [`${n.toLocaleString("en-US")} ${what}`, `${s.ty ? `, ${creek.name(s.ty).toLowerCase()}` : ""}${s.dr ? `, within ${mins(s.dr)}` : ""}${s.pa ? ", with public access" : ""}${area ? ", in this area" : ""}`];      // the second half is said by the filters and chips too
  }
  const scoreShort = s => sort === "today" ? "By the water now, not by score. Check access first." : sort === "big" ? "Could hold one, not proof. Check access first." : `Score: ${s.kind === "stocked" || s.score === "s" ? "stocked trout" : s.score === "b" && !s.kind ? "best of wild and stocked" : `wild ${three(s) || "trout"}`}. Check access first.`;
  const scoreName = s => { const f = three(s); return sort === "big" ? `the Big Trout score for ${f ? f + "s" : "browns or rainbows"}. It marks water that could hold one, not proof`
    : s.kind === "stocked" || s.score === "s" ? "the stocked trout score. It says nothing about wild trout" : s.score === "b" && !s.kind ? "the higher of wild and stocked, named on each row" : f ? `the wild ${f} score` : "the highest wild score: brook, brown or rainbow"; };
  const warm = c => { const d = new Date(), T = c.f && c.f.T; return !!T && T[d.getMonth() * 2 + (d.getDate() > 15 ? 1 : 0)] >= 68; };
  const fishy = () => document.body.dataset.act === "fish";      // Access & land keeps its own look
  const unstocked = id => !!window.troutLabel && troutLabel.ready() && troutLabel.past(id);      // on the state's plan, but in no stocking record here
  const HOLDS = {temp: "may get too warm", water: "may run low", cold: "limited by warmth", conn: "weak river link", hold: "little room", food: "limited by food", steady: "low summer flow", oxygen: "few riffles"};
  const cap = t => t && t[0].toUpperCase() + t.slice(1), typeOf = id => { const k = creek.ready() ? creek.type(id) : ""; return k && k !== "U" ? creek.name(k).toLowerCase() : ""; };
  // line 3: what is on record about the water, never a promise. "About" where the temperature is an estimate
  function reason(x, s) {
    const {b, f, p, id} = x.c;
    if (sort === "today") return `${x.a.t}${x.a.tag ? ". " + x.a.tag : ""}: ${x.a.read || "no reading"}`;
    if (warm(x.c)) return "Likely 68°F or warmer now: don't fish it";
    if (s.kind === "hidden") return `Hidden ${x.h} of 100, ${mins(Math.max(1, x.walk))} walk`;
    if (x.w === "g") return cap([b.t === "C" ? `a cold creek comes in${b.pr ? "" : ", not measured"}` : `${b.T[1] ? "about " : ""}${Math.round(b.T[0])}°F in summer`, b.dam && "dam-fed", HOLDS[b.lim]].filter(Boolean).join(", ")) + ".";
    if (x.w === "s") return unstocked(id) ? troutLabel.stocked(id) : p.dh ? "Stocked, delayed harvest" : "Stocked by the state";
    const T = b ? [Math.round(b.T[0]), b.T[1]] : f && f.T ? [Math.max(...f.T), 1] : null;
    return cap([T && `${T[1] ? "about " : ""}${T[0]}°F in summer`, typeOf(id)].filter(Boolean).join(", ") || `wild ${three(s) || "trout"} score only, nothing measured`) + ".";
  }
  // how sure the score is, under it: [the bar, the word on the row, in full]. A stocked score has none
  const SURE = {High: ["hi", "high conf.", "high confidence"], Medium: ["md", "med. conf.", "medium confidence"], Low: ["lo", "low conf.", "low confidence"], c: ["hi", "confirmed", "wild trout confirmed"], m: ["md", "mixed", "wild trout mixed, origin unknown"], l: ["md", "likely", "wild trout likely, not confirmed"], p: ["lo", "possible", "wild trout possible, not confirmed"]};
  const sure = x => x.w === "g" ? SURE[x.c.b.c] : x.w === "w" && SURE[x.l] || ["hi", x.w === "s" ? "stocked" : "", x.w === "s" ? "stocked" : ""];

  // ---- the page's side
  let O = null, M = null, box = null, bar = null, less = null, E = null, I = null, all = [], full = false, sort = "best", area = null, count = MORE, rows = [], memo = "", pins = [], lit = null, failed = false, moved = false;
  const F = () => window.streamFilter, T = () => window.findTrout, st = () => F().state();
  const tools = () => ({pass: p => F().pass(p, true), stock: F().stock, hidden: T().hidden, penalty: T().penalty, today: (g, c) => goodToday.row(g, c.say().warn, T().nest(c.f, c.p))});
  // (the Big Trout score has no label of its own: the fish chosen picks the score there, and hides nothing)
  const listed = (s = st()) => { const go = () => rank(all, s, sort, tools(), T().no(), area && (ll => area.contains(ll))); return sort === "big" ? F().trial({sp: "", kd: "", rec: false}, go) : go(); };
  function now() {
    if (!all.length) return rows = [];
    const key = JSON.stringify([st(), sort, area && area.toArray(), T().no().length, full, window.troutLabel && troutLabel.ready()]);
    if (key !== memo) { memo = key; count = MORE; rows = tell(listed()); }
    return rows;
  }
  const shown = () => { const l = now(); return l.slice(0, count); };
  // while the list goes by the Big Trout score: {m: stretch -> score, x: the same for the map's lines, -1 not rated}; else null
  // the creeks to draw whole: {keys: "name|drainage" of each with a stretch that matches (creek_reaches.js: names repeat), ids: the list's own
  // stretches, more: the stretches of the creeks whose name and drainage aren't theirs alone, only: true when the list alone decides (Biggest browns, Hidden and the like)}. null: no filter, or not loaded yet.
  // From the whole index, never from the tiles on screen, so a creek is the same at every zoom and place
  let keyOf = null, wet = {}, rowOfKey = null;
  const keys_ = () => { if (!keyOf && window.CREEK_REACHES) { keyOf = reachKeys(CREEK_REACHES); rowOfKey = new Map(CREEK_REACHES.map((r, i) => [r[0], i])); } return keyOf; };
  const matching = () => !mapAct.on && (sort === "big" || F().on()) && all.length > 0;
  function water() {
    if (!matching() || !window.CREEK_REACHES || !full) return null;
    keys_();
    const only = sort === "big" || F().listed(), ids = now().map(x => x.c.id), s = st(), memo_ = memo + only; if (wet.memo === memo_) return wet;
    const keys = new Set(ids.map(i => keyOf.get(i)).filter(Boolean));
    if (!only) {
      const j = FISH[s.sp], any = s.score || s.kind === "stocked" || s.sp && j == null, ed = edges_(), ty = window.CREEK_FACTS && CREEK_FACTS.type;
      F().trial({pa: 0, ty: ""}, () => keyOf.forEach((k, id) => {
        if (keys.has(k) || !I[id]) return; const p = I[id].properties;
        if (F().pass(p) && (any || "cmlp".includes((j == null ? p.wl : (p.w3 || "nnn")[j]) || "n")) && (!s.pa || (ed[id] || "-") !== "-") && (!s.ty || (ty && ty[id]) === s.ty) && (s.kind !== "proven" || wildSp.sure(p, "c")) && (s.kind !== "stocked" || F().stock(p) >= STOCKED)) keys.add(k);
      }));
    }
    // a name that two creeks share there says nothing in the tiles: those are drawn by their stretches' numbers. rows: each creek's place in creek_lines.js
    const twin = k => /\|\d+$/.test(k), split = new Set([...keys].filter(twin)), more = []; if (split.size) keyOf.forEach((k, id) => { if (split.has(k)) more.push(id); });
    return wet = {memo: memo_, only, keys: [...keys].filter(k => !twin(k)), more, ids, rows: [...keys].map(k => rowOfKey.get(k))};
  }
  // each stretch's outline, a letter at its number: f all public, p partly, by permit, at an access point, or the records disagree, - private or unknown
  let edge = null;
  function edges_() {
    const C = window.CREEK_FACTS; if (!C) return "";
    if (!edge || edge.full !== full) {
      const at = i => C.acc.charCodeAt(i) - 48, l = Array.from({length: C.acc.length / 3 | 0}, (_, i) => { const o = at(i * 3); return o >= 20 && !(at(i * 3 + 2) & 1) ? "f" : o || C.near[i] ? "p" : "-"; });
      all.forEach(k => k.c.forEach(c => { if (c.f || c.b) { const a = c.say(); l[c.id] = !OPEN.has(a.a) ? "-" : a.warn ? "p" : "f"; } }));
      edge = {full, s: l.join("")}; edge.x = creek.letterAt(edge.s);
    }
    return edge.s;
  }
  const edges = k => edges_() ? ["==", edge.x, k] : ["boolean", false];
  let bigs = null;
  function bigNow() {
    if (sort !== "big" || !window.BIG) return null;
    const sp = three(st());
    if (!bigs || bigs.sp !== sp) {
      const m = new Map(); BIG.rows.forEach(b => { const v = bigVal(b, sp); if (v != null) m.set(b.id, Math.max(v, m.get(b.id) || 0)); });
      bigs = {sp, m, x: m.size ? ["match", ["to-number", ["id"], -1], ...[...m].flat(), -1] : ["to-number", -1]};
    }
    return bigs;
  }
  const pinOf = (x, s) => !OPEN.has(x.c.a) ? "rk-any shut" : x.w === "s" ? "rk-blue" : s.kind === "hidden" ? "rk-gold" : x.w === "w" && x.l === "c" ? "rk-red" : "rk-any";
  const plainName = x => x.k.i < 0 ? x.k.n.replace(/^Unnamed creek, enters (.+?) (?:[\d.]+ mi above|beside) .*/, "Tributary of $1").replace(/^Unnamed trib/, "Trib") : riverSection.name(x.c.id, x.k.n), name = x => x.nm || plainName(x);
  // a name that is in the list twice says which: by county, else by the river it runs to, where that tells them apart
  function tell(l) {
    const by = new Map(); l.forEach(x => { x.nm = plainName(x); by.has(x.nm) ? by.get(x.nm).push(x) : by.set(x.nm, [x]); });
    const spot = x => (/ ((?:[\d.]+ mi above|beside) .+)$/.exec(x.k.i < 0 ? x.k.n : "") || [])[1], co = x => x.c.b && x.c.b.co, river = x => { const d = x.k.i >= 0 && keys_() && keyOf.get(x.c.id), r = d && d.split("|")[1] || x.c.f && x.c.f.d; return r && r !== x.k.n ? r : ""; };
    by.forEach(g => { if (g.length < 2) return; const n = f => new Set(g.map(f)).size, f = [spot, co, river].find((f, i, l) => n(f) === Math.max(...l.map(n))); if (n(f) > 1) g.forEach(x => { x.which = f(x) || co(x) || river(x) || ""; if (x.which) x.nm += ` (${x.which})`; }); });
    return l;
  }
  // with nothing left: each filter that alone gives creeks back when it goes, most first; if none does, the fewest that do together
  const taken = (l, f) => { const a0 = area, s0 = sort; if (l.some(x => x.area)) area = null; if (l.some(x => x.sort)) sort = "best"; try { return F().trial(Object.assign({}, ...l.map(x => x.off)), f); } finally { area = a0; sort = s0; } };
  function loosen() {
    const all = [...F().active().map(a => "sp" in a.off && three(st()) ? {t: `the ${three(st())} trout choice`, off: a.off, fish: 1} : {t: a.t, off: a.off}), ...(area ? [{t: "this area", area: 1}] : []), ...(sort === "big" || sort === "today" ? [{t: `the ${sort === "big" ? "Biggest" : "Conditions today"} sort`, sort: 1}] : [])];
    const sets = (k, from = 0) => k ? all.slice(from).flatMap((x, i) => sets(k - 1, from + i + 1).map(l => [x, ...l])) : [[]];
    for (let k = 1; k <= all.length; k++) { const l = sets(k).map(l => ({l, n: taken(l, () => listed()).length})).filter(a => a.n).sort((a, b) => a.l.some(x => x.fish) - b.l.some(x => x.fish) || b.n - a.n); if (l.length) return l.slice(0, k > 1 ? 2 : 5); }
    return [];
  }
  const SPOTS = {R: ["resident", "Water that could support a big trout all year. It is an estimate from summer temperature, flow and size, not a record of one."], S: ["seasonal", "A big trout from a connected river could use it part of the year, not all of it."], C: ["confluence", "The spot in a river where a cold creek comes in. Trout can gather there when the river is warm. Don't fish for them then."]};
  const andWords = l => l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0];
  const chips = () => F().active().filter(a => !("sp" in a.off && three(st())));
  const group = x => goodToday.GROUP[x.a.k];
  function draw() {
    if (!box) return;
    if (failed) { box.innerHTML = `<div class="rk-none" role="alert">The creek list didn't load. Check your connection.<br><button type="button" class="sh-chip rk-again">Try again</button></div>`; pin([]); return; }
    if (!all.length) { box.innerHTML = `<div class="rk-hd" role="status">Loading the creeks…</div>`; return; }
    if (mapAct.on) { pin([]); return; }
    if (!full && (sort === "big" || F().listed())) { box.innerHTML = `<div class="rk-hd" role="status">Loading the checked spots…</div>`; pin([]); return; }
    const s = st(), xs = shown(), n = rows.length, no = T().no().length, f = three(s), bigs = f === "rainbow" ? "rainbows" : f === "brown" ? "browns" : "trout", w = sort === "big" && window.bigTrout ? bigTrout.warn() : "", l = n ? null : loosen(), cs = chips(), W1 = /^(Brown|Rainbow) trout nest/.exec(w);
    const at = document.activeElement && document.activeElement.id === "rk-sort";
    box.innerHTML = `<div class="rk-hd"><div class="rk-h"><h2 role="status">${n ? heading(n, s).map(esc).join(`<span class="rk-x">`) + "</span>" : "No creek fits every filter"}</h2></div>` +
      (cs.length ? `<div class="rk-cs" role="group" aria-label="Filters that are on">${cs.map((a, i) => `<button type="button" data-do="off" data-i="${i}" aria-label="Remove ${esc(a.t)}">${esc(a.t)} <span aria-hidden="true">×</span></button>`).join("")}${cs.length > 1 ? `<button type="button" class="rk-t" data-do="clear">Clear all</button>` : ""}</div>` : "") +
      `<div class="rk-so"><label for="rk-sort">Sort</label><select id="rk-sort">${[["best", "Best match"], ["big", `Biggest ${bigs}`], ["close", "Closest"], ["today", "Conditions today"]].map(([k, t]) => `<option value="${k}"${k === sort ? " selected" : ""}>${t}</option>`).join("")}</select>` +
      (n ? `<button type="button" class="rk-t" data-do="fit">Fit results</button>` : "") + (area ? `<button type="button" class="rk-t" data-do="whole">Whole map</button>` : "") + `<button type="button" class="rk-t" data-do="here"${moved ? "" : " hidden"}>Search this area</button></div>` +
      (n ? `<details class="rk-p${W1 ? " rk-w" : ""}"><summary>${W1 ? `<b>${W1[1]}s may be nesting. Stay off pale gravel.</b>` : ""}<span>${esc(scoreShort(s))}</span></summary>${W1 ? `<p>${esc(w)}</p>` : ""}<p>${xs.some(x => x.w === "w" && x.l === "c") ? `Red pin: wild ${f ? f + "s" : "trout"} confirmed. ` : ""}Score: ${esc(scoreName(s))}. ${s.kind === "hidden" && sort !== "close" && sort !== "today" ? "Order: hidden score × this score. " : ""}The bar under a score shows how sure it is: solid for ${sort === "big" ? "high confidence, lighter for medium, outlined for low" : "confirmed, lighter for likely or mixed, outlined for possible"}. Check access before you go.</p>${sort === "today" ? `<p>By the flow and water temperature now, not by score. Only creeks with their own live gauge are listed. For every other creek, today is unknown.</p>` : ""}</details>` : "") +
      (n && s.kind === "hidden" ? `<details class="rk-p rk-q"><summary>What does “Hidden ${xs[0].h} of 100” mean?</summary><p>How likely you are to have it to yourself, estimated: up to 50 for the walk in (an hour or more), 30 if we found no public report, 20 if it is on no state trout list, and 20 off if it is stocked. It says nothing about how many fish are there.</p></details>` : "") +
      (n && SPOTS[s.bt] ? `<details class="rk-p rk-q"><summary>What is a ${SPOTS[s.bt][0]} spot?</summary><p>${SPOTS[s.bt][1]}</p></details>` : "") +
      (W1 && n ? "" : w ? `<p class="rk-w">${esc(w)}</p>` : "") +
      (no ? `<p>Changed by ${no} “Not for me” ${no === 1 ? "answer" : "answers"}. <button type="button" class="rk-t" data-do="yes">Clear</button></p>` : "") + `</div>` +
      (n ? xs.map((x, i) => (sort === "today" && (!i || group(x) !== group(xs[i - 1])) ? `<h3 class="rk-g">${group(x)}</h3>` : "") + row(x, i, s)).join("") : `<div class="rk-none">${l.length ? `<p>${l[0].l.length > 1 ? "No single filter opens it up. Remove these together:" : "Remove one to see creeks:"}</p>${l.map((a, i) => `<button type="button" class="sh-chip on" data-do="loosen" data-i="${i}">Remove ${esc(andWords(a.l.map(x => x.t)))}: ${a.n.toLocaleString("en-US")} ${a.n === 1 ? "creek" : "creeks"}</button>`).join("")}` : "Nothing to show here."}</div>`) +
      (n > xs.length ? `<button type="button" class="sh-chip rk-more" data-do="more">Show ${Math.min(MORE, n - xs.length)} more</button>` : "");
    box._l = l;
    if (at) document.getElementById("rk-sort").focus({preventScroll: true});
    pin(xs, s); mark(); ask(xs);
  }
  // the card's sentence: the fish asked for (else its best one), who may fish it, the drive
  const WILD = {c: f => `Proven wild ${f}`, m: f => `Wild ${f}, origin unknown`, l: f => `Wild ${f} likely, not confirmed`, p: f => `Wild ${f} possible, not confirmed`, u: f => `Wild ${f} unlikely`, k: () => "In a lake, so not scored"};
  const who = (id, p) => { const c = fishList.find(id); return c ? c.say() : answer(id, p.pa, null, null, window.CREEK_FACTS); };
  const fishWords = (id, p, f, l) => [(WILD[l] || (f => `Not enough data on wild ${f}`))(f ? f + "s" : "trout"), p.ss > 0 && (unstocked(id) ? "No recent stocking found" : "Stocked")].filter(Boolean);
  function verdict(id, p) {
    const f = three(st()) || wildSp.NAME[wildSp.best(p)], l = three(st()) ? (p.w3 || "nnn")[FISH[f]] : p.wl, d = p.dm ?? (all.length && I[id] ? I[id].properties.dm : null);
    const a = who(id, p), fish = fishWords(id, p, f, l);
    if (fishy()) return [...fish, a.warn && a.label].filter(Boolean).join(". ") + ".";      // (the score, the drive and the access stand under it: facts)
    return [...(mapAct.on ? [] : fish), a.a === "public" && !a.warn ? "Public access" : a.label, d == null ? "Drive unknown" : `${mins(d)} drive`].filter(Boolean).join(". ") + ".";
  }
  // under it, the questions a person comes with, each [question, answer, more, mark]: the score the list shows, who may fish, the drive
  // (whether today is any good is good_today.js's). n: its number in the list
  function facts(id, p) {
    const s = st(), i = now().findIndex(x => x.c.id === id), x = rows[i], f = three(s), l = f ? (p.w3 || "nnn")[FISH[f]] : p.wl || "n", d = p.dm ?? (all.length && I[id] ? I[id].properties.dm : null);
    const B = bigNow(), v = B ? B.m.get(id) ?? "Not rated" : x ? x.v : "cmlp".includes(l) ? Math.round((f ? p["s" + "BNR"[FISH[f]]] : p.fs) || 0) : 0, w = B ? "g" : x ? x.w : "w", a = who(id, p);
    return {n: i >= 0 && i < count ? i + 1 : 0, pin: x ? pinOf(x, s) : "", list: [
      [w === "g" ? `Big ${f ? f + "s" : "trout"}?` : w === "s" ? "Stocked trout?" : `Wild ${f || "trout"}?`, typeof v === "number" && v > 0 ? `${v} of 100` : v || "None",
        fishWords(id, p, f || wildSp.NAME[wildSp.best(p)], l).join(". ") + ". " + (w === "g" ? "Big trout score" : w === "s" ? "Stocked score" : `Wild ${f || "trout"} score`) + (w === "g" && x ? ", " + sure(x)[2] : "") + ".", ""],
      ["Can I fish it?", a.a === "unknown" ? "Unknown" : a.short, a.more ? cap(a.more) + "." : "", kOf(a)],
      ["How far?", d == null ? "Unknown" : mins(d), "", ""]]};
  }
  // the water now, only from a gauge on this very stretch, and only once it has answered
  const water_ = x => { const a = sort !== "today" && x.c.g && asked.has(x.c.g) && goodToday.row(x.c.g, x.c.say().warn, T().nest(x.c.f, x.c.p)); return a && a.k !== "unknown" ? ` · <span class="rk-now" style="color:${a.col}">Now: ${esc(a.t[0].toLowerCase() + a.t.slice(1))}</span>` : ""; };
  // public, partly, or ask first: a mark and a word with the color (CSS .k-ok, .k-pt, .k-ask)
  const kOf = a => a.label === "Public" ? "ok" : a.label === "Partly public" ? "pt" : "ask";
  const row = (x, i, s) => { const c = sure(x), w = water_(x); return `<button type="button" class="rk-r" data-i="${i}" data-id="${x.c.id}"><span class="rk-pin ${pinOf(x, s)}">${i + 1}</span><span><b>${esc(x.which ? plainName(x) : name(x))}${x.which ? ` <i>(${esc(x.which)})</i>` : ""}</b>` +
    `<small class="wr">${x.d < 999 ? mins(x.d) : "Drive unknown"} <span class="k-${kOf(x.c.say())}">${esc(x.c.say().label)}</span>${w}</small><small${sort === "today" ? ' class="wr"' : ""}>${esc(reason(x, s))}</small></span>` +
    `<span class="rk-s" aria-label="Score ${x.v} of 100${c[2] ? ", " + c[2] : ""}">${x.v}<i class="${c[0]}" style="--c:${O.col(x.v)}"></i><small>${c[1]}</small></span></button>`; };
  // asks the gauges of the rows on show, once each: no more than the list needs
  const asked = new Set(), asking = new Set();
  function ask(xs) {
    const l = fishy() && sort !== "today" ? xs.map(x => x.c.g).filter(g => g && !asking.has(g)) : []; if (!l.length) return;
    l.forEach(g => asking.add(g)); goodToday.load(l).catch(() => {}).then(() => { l.forEach(g => asked.add(g)); draw(); });
  }

  // ---- the pins, one a row; where two would overlap the better one shows
  function pin(xs, s) {
    pins.forEach(p => p.m.remove());
    pins = xs.map((x, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "rk-m"; el.tabIndex = -1; el.title = name(x); el.setAttribute("aria-label", `${name(x)}, number ${i + 1}`);      // the list is the keyboard's way in
      el.innerHTML = `<i class="rk-l"></i><span class="rk-pin ${pinOf(x, s)}">${i + 1}</span>`;
      el.addEventListener("click", e => { e.stopPropagation(); go(x); });
      el.addEventListener("mouseenter", () => light(x.c.id)); el.addEventListener("mouseleave", () => light(null));
      return {el, id: x.c.id, ll: x.c.ll, wide: /rk-any/.test(pinOf(x, s)), m: new maplibregl.Marker({element: el}).setLngLat(x.c.ll).addTo(M)};
    });
    lay();
  }
  // a pin stands 8 to 10 px clear of its creek, on the emptier side, with a thin line to the exact spot. Only where it is drawn
  // moves, never its place. A side is kept while the map pans; it is chosen again once a zoom or a turn has ended
  const beside = new Map(); let turned = false;
  const half = p => { const k = p.el.classList.contains("on") ? 1.6 : 1; return p.wide ? [13.5 * k, 9 * k] : [10.5 * k, 10.5 * k]; };
  const reach_ = (p, n) => { const [w, h] = half(p); return p.wide ? Math.abs(n[0]) * w + Math.abs(n[1]) * h : w; };
  function stand(p) {
    const b = beside.get(p.id) || {n: [0, -1], more: 0}, d = reach_(p, b.n) + 11 + b.more, l = p.el.firstChild; p.off = [b.n[0] * d, b.n[1] * d];
    p.m.setOffset(p.off); l.style.width = d + "px"; l.style.transform = `rotate(${Math.atan2(-b.n[1], -b.n[0])}rad)`;
  }
  function lay() {
    const c = M.getContainer(), W = c.clientWidth, H = c.clientHeight, todo = pins.filter(p => { const q = p.q = M.project(p.ll); return !beside.has(p.id) && q.x > -40 && q.y > -40 && q.x < W + 40 && q.y < H + 40; }), lines = new Map(), done = [];
    if (todo.length && M.getSource("vt")) M.querySourceFeatures("vt", {sourceLayer: "streams", filter: ["in", ["id"], ["literal", todo.map(p => p.id)]]}).forEach(f => {
      const g = f.geometry; (g.type === "LineString" ? [g.coordinates] : g.coordinates).forEach(l => { if (!lines.has(f.id)) lines.set(f.id, []); lines.get(f.id).push(l.map(x => M.project(x))); }); });
    pins.forEach(p => {
      const ls = lines.get(p.id), q = p.q;
      if (ls && !beside.has(p.id)) {
        let best = null; ls.forEach(l => l.forEach((a, i) => { const d = Math.hypot(a.x - q.x, a.y - q.y); if (!best || d < best.d) best = {d, l, i}; }));
        // the creek's direction over about 14 px each way, so one small bend doesn't decide it
        const go = s => { let i = best.i; while (best.l[i + s] && Math.hypot(best.l[i].x - q.x, best.l[i].y - q.y) < 14) i += s; return best.l[i]; }, a = go(-1), b = go(1), t = Math.hypot(b.x - a.x, b.y - a.y) || 1, n = b === a ? [0, -1] : [(a.y - b.y) / t, (b.x - a.x) / t];
        const clear = (x, y) => { let m = 1e9; ls.forEach(l => l.forEach((e, i) => { if (i) { const o = l[i - 1], dx = e.x - o.x, dy = e.y - o.y, k = Math.max(0, Math.min(1, ((x - o.x) * dx + (y - o.y) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(o.x + k * dx - x, o.y + k * dy - y)); } })); return m; };
        const was = p.was || (p.was = last.get(p.id)); let top = null;
        [1, -1].forEach(s => [0, 10, 20].forEach(more => {
          const m = [n[0] * s, n[1] * s], r = reach_(p, m), d = r + 11 + more, x = q.x + m[0] * d, y = q.y + m[1] * d, box = [[x - 16, y - 12], [x + 16, y + 12]];
          const cost = (clear(x, y) < r + 7 ? 6 : 0) + done.filter(o => Math.hypot(o[0] - x, o[1] - y) < 32).length * 4 + Math.min(3, new Set(M.queryRenderedFeatures(box, {layers: ["streams"]}).map(f => f.id)).size) + more / 12 - (was && was[0] * m[0] + was[1] * m[1] > 0 ? .6 : 0) + (m[1] > 0 ? .2 : 0);
          if (!top || cost < top.cost) top = {cost, n: m, more};
        }));
        beside.set(p.id, {n: top.n, more: top.more}); last.set(p.id, top.n);
      }
      stand(p); done.push([q.x + p.off[0], q.y + p.off[1]]);
    });
    apart();
  }
  const last = new Map();
  function apart() {
    const at = [], gap = phoneMap.finger() ? 46 : 30;
    pins.forEach(p => { const c = M.project(p.ll), x = c.x + p.off[0], y = c.y + p.off[1], on = p.el.classList.contains("on") ? 8 : 0, hit = at.some(o => Math.hypot(o.x - x, o.y - y) < gap + on + o.on); p.el.hidden = hit; if (!hit) at.push({x, y, on}); });
  }
  const mark = () => { const id = mapUI.state.selected; box.querySelectorAll(".rk-r").forEach(r => r.classList.toggle("on", +r.dataset.id === id)); pins.forEach(p => { p.el.classList.toggle("on", p.id === id); stand(p); }); };
  // a row, its pin and its whole creek light up together, whichever of them is pointed at. fromMap: the page lights that one stretch itself
  let hot = [], mates = null;
  function light(id, fromMap) {
    const k = id != null && keys_() && keyOf.get(id), x = id == null ? null : pins.find(p => p.id === id) || k && pins.find(p => keyOf.get(p.id) === k) || null, to = x ? x.id : null;
    if (k && !mates) { mates = new Map(); keyOf.forEach((q, i) => mates.has(q) ? mates.get(q).push(i) : mates.set(q, [i])); }
    const on = (i, hover) => M.setFeatureState({source: "vt", sourceLayer: "streams", id: i}, {hover}), all = x ? k ? mates.get(k) : [id] : fromMap || id == null ? [] : [id];
    hot.forEach(i => { if (i !== id && !all.includes(i)) on(i, false); }); all.forEach(i => on(i, true)); hot = all;
    if (lit === to) return; lit = to;
    box.querySelectorAll(".rk-r").forEach(r => r.classList.toggle("hv", +r.dataset.id === to)); pins.forEach(p => p.el.classList.toggle("hv", p.id === to));
  }
  function go(x, fromRow) {
    mapUI.setState({selected: x.c.id}); mark();
    O.picked(!!fromRow);
    if (x.k.i >= 0) return streamSearch.show(x.k.i, [x.v, ...x.c.ll, x.c.id]).then(() => { mapUI.setState({selected: x.c.id}); mark(); });      // (the card before it, closing, cleared it)
    M.easeTo({center: x.c.ll, zoom: Math.max(M.getZoom(), 13.5), duration: 700}); O.openSpot(new maplibregl.LngLat(...x.c.ll), x.c.id);
  }

  // the map goes to the whole list, when asked: it never does so by itself
  function fitAll() {
    const b = new maplibregl.LngLatBounds(); now().forEach(x => b.extend(x.c.ll));
    if (O.narrow()) document.querySelector("#shell-tabs [data-t=map]").click();
    M.fitBounds(b, {padding: O.narrow() ? {top: 130, bottom: 330, left: 40, right: 70} : 60, maxZoom: 13, duration: matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 700});
  }

  // ---- the filter buttons, over the list: one press on, one more off. A row that is joined allows one choice, "All" is none.
  // On a phone's folded sheet they are one row that swipes (the page's setSheet moves them, the styles below do the rest)
  const DRIVES = [30, 45, 60, 90, 120];
  const ROWS = {fish: [["brown", "Brown"], ["brook", "Brook"], ["rainbow", "Rainbow"]], type: [["", "All"], ["proven", "Proven", "rk-red"], ["stocked", "Stocked", "rk-blue"]],
    stream: [["", "All"], ["S", "Spring", "", "Spring creek"], ["L", "Limestone"], ["F", "Freestone"], ["T", "Tailwater"]]}, LABEL = {fish: "Trout", type: "Creeks", stream: "Stream type"};
  const KEY = {fish: "sp", type: "kind", stream: "ty"};
  const colored = () => (document.querySelector("#modes button.on") || {dataset: {}}).dataset.m === "t";
  const press = (b, on) => { if (b.getAttribute("aria-pressed") !== String(on)) b.setAttribute("aria-pressed", on); };
  const sync = () => {
    if (!bar) return;
    const s = st(), more = F().active().filter(a => !("dr" in a.off) && !("sp" in a.off && three(s))).length, dr = bar.querySelector("select"), m = bar.querySelector("[data-do=more]");
    const each = (q, f) => [bar, less].forEach(e => e && e.querySelectorAll(q).forEach(f));
    each("[data-k]", b => press(b, (s[KEY[b.dataset.k]] || "") === b.dataset.v)); each("[data-do=access]", b => press(b, !!s.pa)); each("[data-do=walkin]", b => press(b, !!s.pw)); each("[data-do=hidden]", b => press(b, s.kind === "hidden")); each("[data-do=color]", b => press(b, colored())); press(bar.querySelector("[data-do=big]"), sort === "big" && s.sp === "brown");
    dr.value = s.dr || 0; dr.classList.toggle("on", !!s.dr);
    m.textContent = "Filters" + (more ? ` (${more})` : ""); m.classList.toggle("on", !!more);
  };
  const rowOf = k => `<div class="fb-r${k === "fish" ? "" : " fb-j"} fb-${k}" role="group" aria-label="${LABEL[k]}">${ROWS[k].map(([v, t, dot, say]) => `<button type="button" data-k="${k}" data-v="${v}"${say ? ` aria-label="${say}" title="${say}"` : ""}>` +
    (dot ? `<i class="${dot}"></i>` : k === "stream" && v ? creek.icon(v) : "") + `${t}</button>`).join("")}</div>`;
  function tap(e) {
    const b = e.target.closest("button"); if (!b) return;
    const {k, v} = b.dataset, act = b.dataset.do;
    if (act === "big") mapUI.setState(b.getAttribute("aria-pressed") === "true" ? {sort: "best"} : {fish: "brown", sort: "big"});
    else if (act === "hidden") mapUI.setState({type: st().kind === "hidden" ? "" : "hidden"});
    else if (k === "fish" && v === "brook" && sort === "big") mapUI.setState({fish: v, sort: "best"});      // no big trout score covers brook trout
    else if (k) mapUI.setState({[k]: b.getAttribute("aria-pressed") === "true" ? "" : v});
    else if (act === "access") mapUI.setState({access: st().pa ? "" : "public"});
    else if (act === "walkin") F().update({pw: st().pw ? 0 : 1});
    else if (act === "color") { document.querySelector(`#modes [data-m=${colored() ? "f" : "t"}]`).click(); sync(); }
    else if (act === "more") O.openFilters();
  }
  function mountBar() {
    bar = document.createElement("div"); bar.id = "fb"; bar.setAttribute("role", "group"); bar.setAttribute("aria-label", "Filters");
    bar.innerHTML = `<div class="fb-r fb-a"><button type="button" class="fb-big" data-do="big">Big browns</button><button type="button" data-do="more">Filters</button></div>` +
      `<div class="fb-s">${rowOf("fish")}<select aria-label="Longest drive from Lexington"><option value="0">Any drive</option>${DRIVES.map(m => `<option value="${m}">${mins(m)} or less</option>`).join("")}</select></div>`;
    bar.addEventListener("change", e => { if (e.target.matches("select")) mapUI.setState({drive: e.target.value}); });
    bar.addEventListener("click", tap);
    O.home.querySelector(".sh-frow").appendChild(bar);
    sync();
  }
  // Filters: Proven, Stocked, Hidden and Public access, then what only the list knows, at the head of the page's own sliders
  function moreFilters() {
    const sf = document.querySelector("#layers .sf"); if (!sf) return;
    const d = document.createElement("div"); d.className = "fm"; sf.prepend(d);
    less = document.createElement("div"); less.className = "fmk"; less.innerHTML = "<b>Trout on record</b>" + rowOf("type") + `<button type="button" data-do="hidden"><i class="rk-gold"></i>Hidden spots</button><b>Stream type</b>` + rowOf("stream") + `<button type="button" data-do="color">Color creeks by stream type</button><b>Access</b><button type="button" data-do="access" title="Lists only creeks with some public access">Public access</button><button type="button" data-do="walkin">Public walk in only</button><p>Leaves out creeks whose mapped walk crosses land recorded as private or closed. Only the part off trails and roads was checked, so read the signs on the way.</p>`; less.addEventListener("click", tap); sf.prepend(less); sync();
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
    const more = await Promise.allSettled([get("find_data.js"), get("big_trout_data.js"), get("creek_reaches.js")]);
    more.forEach(r => r.status === "rejected" && console.warn("results", r.reason));
    full = true; build(); document.dispatchEvent(new Event("results-data"));
  }
  const gauges = () => { if (sort === "today") goodToday.load(goodToday.at.map(a => a[0])).then(fishList.redraw, fishList.redraw); };
  function build() { all = creeks(E, I, window.FIND, window.BIG, window.CREEK_FACTS, goodToday.at); memo = ""; draw(); if (O.restyle) O.restyle(); }

  const CSS = `
#fb{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;flex:none}.fb-r,.fb-s{display:flex;gap:6px}.fb-s>.fb-r{flex:1;min-width:0}
:is(#fb,.fmk) :is(button,select){box-sizing:border-box;height:32px;min-width:0;margin:0;border:1px solid #7f948b;border-radius:var(--r1);background:#fff;color:var(--ink);font:600 var(--t1)/1 Overpass,system-ui,sans-serif;padding:2px 6px 0;white-space:nowrap;cursor:pointer;flex:auto}
:is(#fb,.fmk) button{display:inline-flex;align-items:center;justify-content:center;gap:5px}#fb button[hidden]{display:none}
:is(#fb,.fmk) :is([aria-pressed=true],.on){background:var(--spruce);border-color:var(--spruce);color:#fff}
#fb [data-do=more].on{background:#e8efe0;border-color:var(--spruce);color:var(--spruce)}:is(#fb,.fmk) .fb-j{gap:0}:is(#fb,.fmk) .fb-j button{border-radius:0;margin-left:-1px}:is(#fb,.fmk) .fb-j button:first-child{border-radius:var(--r1) 0 0 var(--r1);margin-left:0}:is(#fb,.fmk) .fb-j button:last-child{border-radius:0 var(--r1) var(--r1) 0}#fb button:focus-visible{position:relative;z-index:1}
:is(#fb,.fmk) i{flex:none;box-sizing:border-box;width:9px;height:9px;margin-top:-2px;border-radius:50%;box-shadow:0 0 0 1px #fff}:is(#fb,.fmk) .fb-type i{width:14px;height:14px;border-width:2px}:is(#fb,.fmk) i.rk-blue{border-radius:2px}:is(#fb,.fmk) i.rk-gold{border-radius:50% 50% 50% 1px}.fmk .fb-stream button{padding:2px 2px 0;gap:3px;font-size:var(--t1)!important}.fmk b{font-size:var(--t2);margin:6px 0 -4px}.fmk .fb-stream i{box-shadow:none}.fmk [aria-pressed=true] .ty-i{background:#fff}.fmk p{margin:0;font-size:var(--t1);line-height:1.35;color:var(--soft)}#fb .fb-big{flex:2}#fb .fb-fish{flex:1}#fb .fb-s select{flex:none;width:112px}
.fmk{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin:4px 0 14px}.fmk button{height:40px!important;font-size:var(--t2)!important}
.rk-cs{display:flex;align-items:center;gap:6px;overflow-x:auto;scrollbar-width:none;margin:4px 0 0}.shell .rk-cs button:not(.rk-t){flex:none;height:28px;border:1px solid var(--spruce);border-radius:var(--r3);background:#e8efe0;color:var(--ink);font:600 var(--t1)/1 Overpass,system-ui,sans-serif;padding:2px 10px 0;cursor:pointer}.rk-cs .rk-t{flex:none}
.rk-p{margin:3px 0 0;font-size:var(--t1);line-height:1.35}.rk-p summary{cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--soft)}.rk-p.rk-w{padding:3px 10px!important}.rk-p.rk-w summary{color:inherit;font-weight:600}.rk-none p{margin:0 0 8px}.rk-none .sh-chip{margin:0 0 8px;white-space:normal;text-align:left}.sh-past{margin:4px 0 0}
.shell.act-x #shell-home #fb{display:none}.rk-x{display:none}@media (min-width:641px){.shell .rk .rk-r{padding-top:3px;padding-bottom:3px;min-height:0}#fb{gap:5px}.rk-h h2{padding-top:1px}.shell .rk-so{margin-top:3px}.shell .rk-so select{height:28px!important}.rk-p.rk-w{padding:1px 10px!important}.sh-frow>#fb{margin-top:-6px}.rk-cs{margin-top:2px}.shell .rk-cs button:not(.rk-t){height:26px}}
.rk-hd{position:sticky;top:0;z-index:1;margin:4px -6px 0;padding:0 6px;background:#fff;box-shadow:0 -14px 0 #fff}.sh-body>#fb{margin-bottom:14px}.rk-h{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}.rk-h .rk-t{flex:none}.shell .rk-t[hidden]{display:none}
.rk-hd h2{margin:0;font-size:var(--t3);font-weight:600;line-height:1.25;color:var(--ink)}.rk-hd p{margin:4px 0 0;font-size:var(--t1);line-height:1.35}.rk-so{display:flex;align-items:center;gap:8px;margin-top:4px;font-size:var(--t1)}
.shell .rk-so select{height:32px;border:1px solid #9fb0a8;border-radius:var(--r1);background:#fff;color:var(--ink);font:600 var(--t1) Overpass,system-ui,sans-serif;padding:0 6px}
.shell .rk-t{border:0;background:none;padding:4px 2px;color:var(--river);font:600 var(--t1) Overpass,system-ui,sans-serif;text-decoration:underline;cursor:pointer}.shell .rk-hd .rk-w{padding:6px 10px;border-radius:var(--r1);background:#fff3d6;color:#5c3a00}
.shell .rk-g{margin:12px 0 2px;font-size:var(--t2);font-weight:600;color:var(--ink)}.rk-no{color:#a3260f;font-weight:600}.rk-pin.shut{border-style:dashed}.rk-r.hv{background:#f2f5ea}.rk-m.hv .rk-pin{transform:scale(1.4)}.rk-m[hidden]:not(.hv){display:none}.rk-l{position:absolute;left:50%;top:50%;height:1.5px;margin-top:-.75px;background:#10231f;box-shadow:0 0 0 1px #fff;transform-origin:0 50%;pointer-events:none}.rk-l::after{content:"";position:absolute;right:-2.5px;top:-1.75px;width:5px;height:5px;border-radius:50%;background:#10231f;box-shadow:0 0 0 1px #fff}.rk-m .rk-pin{position:relative}.rk-m.hv{z-index:3}.shell .rk-more{margin:10px 0 14px;justify-content:center;width:100%}
.rk .rk-r small{font-size:var(--t1);letter-spacing:-.1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rk .rk-r small.wr{white-space:normal}.rk-now{font-weight:600}.rk .rk-r b i{font:400 var(--t1) Overpass,system-ui,sans-serif;color:var(--soft)}
.shell .rk .rk-r{gap:8px}.shell .rk .rk-s{width:56px;border:0;padding-top:2px}.rk-s i{display:block;box-sizing:border-box;height:6px;margin:0 5px;background:var(--c);border:1.5px solid var(--c)}.rk-s i.md{background:color-mix(in srgb,var(--c) 40%,#fff);border-color:transparent}.rk-s i.lo{background:#fff}.rk .rk-r .rk-s small{font-weight:400;overflow:visible;line-height:1.2;margin-top:1px}
.fm{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 14px}.fm label{font-size:var(--t1);color:var(--soft);min-width:0}.fm p{grid-column:1/-1;margin:4px 0 0;font-size:var(--t1);color:var(--soft)}
.shell .fm select{display:block;width:100%;min-height:40px;border:1px solid #9fb0a8;border-radius:var(--r1);background:#fff;color:var(--ink);font:var(--t2) Overpass,system-ui,sans-serif;padding:0 8px}
@media (max-width:640px){#fb{gap:8px}#fb :is(button,select){height:44px;font-size:var(--t2)}
.fmk button{height:44px!important}.shell .rk-cs button:not(.rk-t){height:44px}.shell #shell-home:not(.open) .rk-x{display:inline}.shell #shell-home:not(.open) :is(.rk-cs,.rk-p){display:none}.rk-p{margin:0}.rk-p summary{min-height:44px;line-height:44px}.rk-p.rk-w{padding:0 10px!important}
.sh-body>#fb{padding-top:2px}
/* the folded sheet: Big browns, Filters, the trout and the drive, in one row */
.sh-frow>#fb{display:flex}.sh-frow>#fb :is(.fb-fish,.fb-s,.fb-a){display:contents}.sh-frow>#fb select{flex:none;width:auto}.sh-frow>#fb button{flex:none;border-radius:var(--r3)!important;margin:0!important;padding:2px 14px 0}
.shell .rk-so select,.shell .rk-t{min-height:44px;font-size:var(--t2)}.shell .fm select{min-height:44px}}

/* the look (Andrew's pick, 2026-12-28): white cards on sage, the score first. Dark green is the main button and what is chosen; green is
   access, rust a warning, gold a hidden spot, each with a mark or a shape as well. One lift for every card */
body.shell{--sage:#e9eedf;--ok:#0f6b34;--ask:#a8280f;--lift:0 1px 4px rgba(16,51,46,.16)}
.shell #shell-act{background:#fff;box-shadow:var(--lift)}.shell #shell-side,.shell #shell-home,.shell .sh-pop .maplibregl-popup-content,.shell .sh-pop .sh-grab,.shell #shell-home .sh-grab,.shell .rk-hd{background:var(--sage)}.shell .rk-hd{box-shadow:0 -14px 0 var(--sage)}
.shell :is(#fb,.fmk) :is(button,select):not([aria-pressed=true]),.shell .rk-so select,.shell .rk-cs button:not(.rk-t),.shell .fm select{background:#fff;border-color:transparent;color:var(--ink);box-shadow:var(--lift)}
.shell #fb .fb-fish [aria-pressed=true]{background:#fff;color:var(--ink);border-color:transparent;box-shadow:inset 0 0 0 2.5px var(--spruce)}
.shell .rk .rk-r{gap:10px;min-height:0;margin:0 0 6px;padding:6px;border:0;border-radius:var(--r2);background:#fff;box-shadow:var(--lift);position:relative;align-items:stretch}
.shell #shell-home .sh-more{padding-top:6px}.shell #layers.only-f,.shell #layers.only-f :is(.ph,.pb,.sh-ffoot){background:var(--sage)}.shell .sh-ffoot .sh-chip.on{background:var(--spruce);border-color:var(--spruce)}.shell .sh-ffoot .sh-chip:not(.on){background:#fff}.shell .rk .rk-r.hv{background:#f7f9f1}.shell .rk .rk-r.on{box-shadow:inset 0 0 0 2.5px var(--spruce)}
.shell .rk .rk-r>span:nth-child(2){align-self:center}.shell .rk .rk-r b{font-weight:700}.shell .rk .rk-r b::before{content:"";float:right;width:28px;height:20px}.shell .rk .rk-r small{color:#2b3d37;line-height:1.35;letter-spacing:-.2px}
.shell .rk .rk-s{order:-1;box-sizing:border-box;width:60px;display:flex;flex-direction:column;justify-content:center;padding:4px 0 3px;border-radius:var(--r1);background:#f1eff7;font-size:26px;font-weight:700;line-height:1}
.shell .rk .rk-r .rk-s small{letter-spacing:-.4px;white-space:nowrap}
.shell .rk .rk-r .rk-pin{position:absolute;right:7px;top:6px;width:22px;height:22px}.shell .rk .rk-r .rk-pin.rk-any:not(.shut){border-color:transparent;background:none;box-shadow:none;color:var(--soft)}
.k-ok,.k-pt,.k-ask{font-weight:700}.k-ok,.k-pt{color:var(--ok)}.k-ask{color:var(--ask)}.k-ok::before{content:"✓ "}.k-pt::before{content:"◐ "}.k-ask::before{content:"! "}
.rk-r :is(.k-ok,.k-pt,.k-ask){display:inline-block;padding:0 5px;border-radius:6px;background:#dcf0e1}.rk-r .k-ask{background:#fbe5dc}
.shell .rk-hd{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px;padding-bottom:6px}.shell .rk-hd>:not(.rk-cs,.rk-so){flex:1 0 100%;box-sizing:border-box}.shell .rk-hd :is(.rk-cs,.rk-so){margin:4px 0;min-width:0;max-width:100%}.shell .rk-cs{padding:2px;overflow-y:hidden}.shell .rk-so label{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.shell .rk-hd .rk-p summary{position:relative;list-style:none;padding-right:18px}.shell .rk-hd .rk-p summary::-webkit-details-marker{display:none}.shell .rk-hd .rk-p summary::after{content:"›";position:absolute;right:2px;top:50%;transform:translateY(-50%);font-size:var(--t3);line-height:1}.shell .rk-hd .rk-p[open] summary::after{transform:translateY(-50%) rotate(90deg)}.shell .rk-p summary>*{display:block;overflow:hidden;text-overflow:ellipsis}.shell .rk-p summary>span{font-weight:400}.shell .rk-hd .rk-w{padding:4px 10px!important}.shell .rk-q summary{color:var(--river);text-decoration:underline}
.shell .sh-card .sh-facts{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:10px 0 0;padding:0;border:0}
.shell .sh-card .sh-facts>div{display:grid;grid-template-columns:92px minmax(0,1fr);gap:10px;align-items:center;padding:7px 12px;border-radius:var(--r2);background:#fff;box-shadow:var(--lift)}
.shell .sh-facts dt{font-size:var(--t1);line-height:1.3}.shell .sh-facts dd{font-size:18px;font-weight:700;line-height:1.25}.sh-facts small{display:block;font-size:var(--t1);font-weight:400;line-height:1.35;color:#2b3d37}
.shell .sh-card :is(.gt-b,.sh-why){margin-top:10px;padding:10px 12px;border:0;border-radius:var(--r2);background:#fff;box-shadow:var(--lift)}.shell .sh-why h3{margin-top:0}
.shell .sh-way>button:not(.sh-chk):not(.on){border-color:transparent;box-shadow:var(--lift)}
@media (min-width:641px){.shell .rk .rk-r{padding:4px 6px;margin-bottom:5px}}
@media (max-width:640px){.shell .rk-hd{column-gap:4px}.shell .rk-so{gap:6px}.shell .rk-so :is(select,.rk-t){font-size:var(--t1);padding:0 2px}.shell .rk-so select{padding-left:6px}.shell .rk-cs button:not(.rk-t){padding:2px 9px 0;font-size:var(--t1)}.rk-hd .rk-p summary{line-height:1.35;min-height:44px;display:flex;flex-direction:column;justify-content:center}}
`;

  window.fishList = {
    ids: () => mapAct.on || !all.length ? [] : (F().listed() || sort === "big" ? now() : shown()).map(x => x.c.id),
    water, edges, verdict, facts, big: bigNow, access: who, way, light, named: id => { for (const k of all) if (k.i < 0 && k.c.some(c => c.id === id)) return {n: plainName({k}), where: k.n}; return null; }, redraw: () => { memo = ""; draw(); if (O.restyle) O.restyle(); }, find: id => { for (const k of all) for (const c of k.c) if (c.id === id && (c.f || c.b)) return c; return null; },
    // the stretches closest to this one (find_trout.js like): opened as a list row is
    show: id => { for (const k of all) for (const c of k.c) if (c.id === id) return go({c, k, v: 0}); },
    init(o) {
      O = o; M = o.M; box = o.home.querySelector(".rk");
      const by = /[&#]sort=(big|close|today)/.exec(o.link || location.hash); if (by) { mapUI.setState({sort: sort = by[1]}); gauges(); }
      const css = document.createElement("style"); css.textContent = phoneMap.media(CSS); document.head.appendChild(css);
      mountBar(); moreFilters();
      const here = on => { moved = on; const b = box.querySelector("[data-do=here]"); if (b) b.hidden = !on; };
      box.addEventListener("click", e => {
        const r = e.target.closest(".rk-r"), b = e.target.closest("[data-do]"); if (r) return go(rows[+r.dataset.i], true);
        if (e.target.closest(".rk-again")) return load(); if (!b) return;
        const l = box._l, act = {clear: () => F().clear(), here: () => { area = M.getBounds(); moved = false; box.parentNode.scrollTop = 0; fishList.redraw(); }, fit: fitAll, whole: () => { area = null; fishList.redraw(); }, yes: () => { T().no([]); fishList.redraw(); },
          off: () => F().update(chips()[+b.dataset.i].off),
          loosen: () => { const s = l[+b.dataset.i].l; if (s.some(x => x.area)) area = null; if (s.some(x => x.sort)) mapUI.setState({sort: "best"}); F().update(Object.assign({}, ...s.map(x => x.off))); fishList.redraw(); }, more: () => { const i = count; count += MORE; draw(); const n = box.querySelector(`.rk-r[data-i="${i}"]`); if (n) n.focus({preventScroll: true}); if (O.restyle) O.restyle(); }};
        act[b.dataset.do]();
      });
      box.addEventListener("change", e => { if (e.target.id === "rk-sort") mapUI.setState({sort: e.target.value}); });
      box.addEventListener("mouseover", e => { const r = e.target.closest(".rk-r"); light(r ? +r.dataset.id : null); }); box.addEventListener("mouseleave", () => light(null));
      box.addEventListener("focusin", e => { const r = e.target.closest(".rk-r"); light(r && r.matches(":focus-visible") ? +r.dataset.id : null); }); box.addEventListener("focusout", () => light(null));
      let due = 0; const soon = () => { cancelAnimationFrame(due); due = requestAnimationFrame(draw); };
      document.addEventListener("ui-state", () => { sync(); if (mapUI.state.sort !== sort) { sort = mapUI.state.sort; soon(); gauges(); if (O.restyle) requestAnimationFrame(O.restyle); } });
      document.addEventListener("streamfilter", soon); document.addEventListener("mapkey", sync);
      document.addEventListener("map-act", () => { here(false); if (!mapAct.on && !all.length) load(); soon(); });
      document.addEventListener("card-shut", () => { mapUI.setState({selected: null}); mark(); });
      // the list stays as it is while the map moves; the button asks for this part of it
      ["zoomend", "rotateend", "pitchend"].forEach(k => M.on(k, () => { turned = true; }));
      M.on("idle", () => { if (turned) { turned = false; beside.clear(); } if (pins.some(p => !beside.has(p.id))) lay(); });
      M.on("moveend", e => { apart(); if (e.originalEvent && !mapAct.on && all.length && !O.popped()) here(true); });
      if (!mapAct.on) load();
    }};
})();
