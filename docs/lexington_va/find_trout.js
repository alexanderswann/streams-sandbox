// "Find my trout": three questions, then up to three proven and three hidden stretches, on water a stated source says the
// public may fish; and a private fishing log. Its data is find_data.js.gz (find-trout-build/), loaded on the first search.
// The answers, "Not for me" and the log live in this browser only (localStorage): never in the address, a request or a link.
(function () {
  "use strict";
  const KEY = "streams.findtrout.v2", LOG = "streams.log.v1", SVK = "streams.saved.v1";      // SVK: the shell's saved creeks
  const DEF = {fish: "any", drive: 90, walk: 45, kind: "mix"};
  // k: the fish's letter in the data; b: its Big Trout score's field; min: the lowest score offered
  const FISH = {brown: {t: "Big brown", w: "brown trout", k: "n", b: "bb", min: 60}, rainbow: {t: "Big rainbow", w: "rainbow trout", k: "r", b: "bq", min: 60}, any: {t: "Any trout", w: "trout", k: "", min: 75}};
  const BIG_HIDDEN = 70, HIDDEN = 60;            // a hidden big-trout spot's lowest Big Trout score, and any hidden spot's lowest Hidden score
  const WHY = {far: "Too far", crowd: "Too crowded", access: "No access", fish: "No fish"};

  // ---- the search itself, no page needed (find-trout-build/test.js runs it in node)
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
  const miles = a => a.reduce((t, r) => t + r.mi, 0);
  // "Not for me" hides that spot and moves others like it down (20 points at most)
  const penalty = (r, no) => Math.min(20, no.reduce((p, n) => p + (n.why === "far" && r.dr + r.w >= n.t ? 6 : n.why === "crowd" && (r.dw.length || r.w < 10) ? 6 : n.why === "fish" && n.n === r.n ? 12 : 0), 0));
  function pass(F, o, no, date) {
    const h = half(date), steps = [["legal", F.legal]], step = (k, a) => { steps.push([k, miles(a)]); return a; };
    let a = step("reach", F.rows.filter(r => r.dr <= o.drive && r.w <= o.walk));
    // Unlikely water and water with not enough data are never a pick
    a = step("suit", a.filter(r => r.yr && r.T && r.T[h] < 68 && r.wl !== "u" && r.wl !== "n" && fits(r, o.fish) && inSeason(r, o.fish, date.getMonth())));
    a = step("strong", a.filter(r => score(r, o.fish) >= FISH[o.fish].min));
    a = a.filter(r => !no.some(n => n.id === r.id || (n.why === "access" && n.n === r.n && n.u === r.u)));
    return {steps, a: a.map(r => ({r, s: score(r, o.fish), h: hidden(r), pr: proven(r, o.fish), v: score(r, o.fish) - penalty(r, no)}))};
  }
  function search(F, o, no, date) {
    const {steps, a} = pass(F, o, no, date), names = new Set();
    // up to three of each, no creek twice
    const take = (l, by) => { const out = []; for (const x of l.sort(by)) { if (out.length === 3) break; if (!names.has(x.r.n)) { names.add(x.r.n); out.push(x); } } return out; };
    const tie = (x, y) => !!y.r.pk - !!x.r.pk || x.r.w - y.r.w || x.r.id - y.r.id;
    const P = o.kind === "hidden" ? [] : take(a.filter(x => x.pr), (x, y) => y.v - x.v || tie(x, y));
    const H = o.kind === "proven" ? [] : take(a.filter(x => x.h >= HIDDEN && (o.fish === "any" || x.s >= BIG_HIDDEN)), (x, y) => y.h + y.v - x.h - x.v || tie(x, y));
    return {steps, proven: P, hidden: H, n: P.length + H.length, want: o.kind === "mix" ? 6 : 3};
  }
  // the one answer that, loosened, brings the most spots
  function loosen(F, o, no, date) {
    const n = search(F, o, no, date).n;
    return [[{drive: o.drive + 30}, `drive up to ${o.drive + 30} minutes`], [{walk: o.walk + 30}, `walk up to ${o.walk + 30} minutes`],
      [{kind: "mix"}, "look at both proven and hidden spots"], [{fish: "any"}, "look for any trout"]]
      .map(([c, words]) => ({c, words, n: search(F, {...o, ...c}, no, date).n})).filter(x => x.n > n).sort((a, b) => b.n - a.n)[0] || null;
  }
  // the closest in size, score and summer temperature, one per creek
  const like = (F, r, o, no, date) => pass(F, o, no, date).a.filter(x => x.r.n !== r.n && (x.pr || (x.h >= HIDDEN && (o.fish === "any" || x.s >= BIG_HIDDEN))))
    .map(x => ({...x, v: Math.abs(Math.log(x.r.a / r.a)) * 20 + Math.abs(x.s - score(r, o.fish)) + Math.abs(Math.max(...x.r.T) - Math.max(...r.T)) * 2}))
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
  if (typeof document === "undefined") { module.exports = {big, search, loosen, like, proven, hidden, score, inSeason, penalty, trip, merge, DEF, FISH, HIDDEN, BIG_HIDDEN}; return; }

  // ---- this device's own answers and log
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { mapShell.toast("This browser can't keep that"); return false; } };
  const was = read(KEY, {}), S = {o: {...DEF, ...was.o}, no: Array.isArray(was.no) ? was.no : []};
  if (!FISH[S.o.fish]) S.o = {...DEF};
  const keep = () => write(KEY, S);
  const trips = () => { const l = read(LOG, []); return Array.isArray(l) ? l.map(trip).filter(Boolean) : []; };

  // ---- words, each from a value in the data
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const num = v => Math.round(v).toLocaleString("en-US"), mi = v => v > 0 && v < 1 ? "under 1" : num(v), cap = s => s.replace(/^./, c => c.toUpperCase());
  const ext = (u, t) => `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`, and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
  const DWR = "https://dwr.virginia.gov/", REG = DWR + "fishing/trout/special-regulation-trout-waters/", GEN = DWR + "fishing/regulations/", PERMIT = DWR + "fishing/trout/landowner-permits/",
    LIC = DWR + "fishing/regulations/licenses/", JR = DWR + "waterbody/jackson-river/";
  const name = r => window.riverSection ? riverSection.name(r.id, r.n) : r.n, isP = x => !x.hid;
  const day = s => new Date(s + "T12:00").toLocaleDateString("en-US", {month: "short", day: "numeric", year: "numeric"});
  const clock = t => new Date(t).toLocaleString("en-US", {month: "short", day: "numeric", hour: "numeric", minute: "2-digit"});
  const place = r => r.c === "P" ? r.u : r.c === "A" ? `${r.u} public access` : "Landowner permit water";
  const BADGE = {P: ["Likely public", ""], L: ["Permit required", "y"], A: ["Public access point", ""]};
  const access = r => ({
    P: `Likely public, check before you go. The map's land records show ${esc(r.u)} as open. ` + (/National Forest/.test(r.u) ? "You need a fishing license, and usually a National Forest Permit. " : /State Forest/.test(r.u) ? "You need a fishing license and a State Forest Use Permit. " : "Check the site's own rules. ") + ext(LIC, "Licenses"),
    L: `Private land, open only with the free state landowner permit. Get it before you fish. ${ext(PERMIT, "Get the permit")}`,
    A: `Fish only at the public access point and stay off the banks beyond it. ${ext(JR, "Jackson River access")}`})[r.c];
  const kinds = r => and([..."bnr"].filter(k => (r.pv || "").includes(k)).map(k => ({b: "brook", n: "brown", r: "rainbow"}[k])));
  const record = r => r.pv ? `State listings, surveys or stocking plans name ${kinds(r)} trout on this stretch` : r.wl === "c" ? "A state listing or survey confirms wild trout on this stretch" : "No state listing or survey names trout on this stretch";
  const scoreWords = r => S.o.fish !== "any" ? `Big ${S.o.fish} score ${score(r, S.o.fish)} of 100` : `${(r.ss || 0) > (r.fs || 0) ? "Stocked" : "Wild"} trout score ${best(r)} of 100`;
  const pressure = x => x.h >= 80 ? "light" : x.h >= HIDDEN ? "probably light" : x.r.sk || x.r.rp > 4 ? "probably busy" : "unknown";
  const walkW = r => r.w < 1 ? "under a 1 min walk" : `${r.w} min walk`;
  const reports = r => r.rp ? `${r.rp} ${r.rp === 1 ? "stretch" : "stretches"} of this creek with a dated public trout report` : "no dated public trout report on this creek";
  const why = x => x.hid ? `${scoreWords(x.r)}. A ${walkW(x.r).replace("under a 1", "1")} from parking, ${reports(x.r)}${x.r.sk ? ", but it is stocked" : ", and not stocked"}.` : `${scoreWords(x.r)}. ${record(x.r)}.`;
  const conf = x => S.o.fish !== "any" ? big(x.r, S.o.fish)[3] : x.pr ? "High" : x.r.wl === "c" || x.r.wl === "l" ? "Medium" : "Low";
  const unknown = x => [S.o.fish !== "any" && "how big the fish are", !x.pr && `whether ${FISH[S.o.fish].w} are here`, "how deep the pools are", !x.r.g && "today's exact flow and water temperature: no gauge on this creek", "how many people fish it"].filter(Boolean);
  const inRun = (h, a, b) => a <= b ? h >= a && h <= b : h >= a || h <= b;
  function warns(r) {
    const h = half(now), m = now.getMonth(), out = [], sp = (r.eg || []).filter(e => inRun(h, e[1], e[2]) && /brown|brook|rainbow/.test(e[0])).map(e => e[0]);
    if (Math.max(...r.T) >= 68) out.push("Summer water here can pass 68°F. Bring a thermometer and stop at 68.");
    if (sp.length || m === 10 || m === 11) out.push(`${sp.length ? cap(and(sp)) + " trout" : "Trout"} may be nesting, or have eggs in the gravel. Don't fish to trout on nests, and don't wade on clean, pale gravel.`);
    if (r.f) out.push("Rocks by a waterfall are slick. Keep back from the edge.");
    return out;
  }

  // ---- the panel
  let P = null, map = null, opts = null, data = null, marks = [], shown = [], res = null, now = new Date(), opener = null, seq = 0, view = "", lastList = null, at = -1;
  const CSS = `
#ft-open{flex:none;width:100%;min-height:50px;margin:0 0 8px;padding:3px 14px 0;border:0;border-radius:25px;background:var(--spruce);color:#fff;font-weight:700;font-size:17px;cursor:pointer}
#ft{position:fixed;z-index:8;left:0;right:0;bottom:0;height:62vh;display:flex;flex-direction:column;background:#fff;border-radius:18px 18px 0 0;box-shadow:0 -3px 16px rgba(0,0,0,.2);font-size:16px;line-height:1.4;color:var(--ink)}
#ft[hidden],.pop-open #ft,.sh-saved #ft-open,.ft-on #shell-hint{display:none}
#ft.tall{height:min(86vh,calc(100vh - 70px))}
#ft .h{flex:none;display:flex;align-items:center;gap:8px;padding:8px 8px 4px 16px}#ft h2{flex:1;min-width:0;margin:0;font-size:20px;line-height:1.25;outline:0}#ft h3{margin:16px 0 4px;font-size:17px}
#ft .b{overflow-y:auto;min-height:0;flex:1;padding:0 16px calc(16px + env(safe-area-inset-bottom))}
#ft button,#ft .bt{font-size:16px;cursor:pointer}#ft .x{flex:none;min-width:44px;height:44px;border:0;border-radius:22px;background:#eef2e6;color:var(--ink);padding:3px 12px 0;font-weight:600}
#ft fieldset{border:0;margin:0 0 14px;padding:0;min-width:0}#ft legend{font-weight:700;font-size:17px;padding:0 0 6px}
#ft .seg3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
#ft .seg3 label{position:relative;display:flex;align-items:center;justify-content:center;gap:6px;text-align:center;min-height:48px;padding:3px 4px 0;border:1.5px solid var(--spruce);border-radius:12px;cursor:pointer;line-height:1.15;font-weight:600;color:var(--spruce)}
#ft .seg3 input{position:absolute;inset:0;opacity:0;margin:0;cursor:pointer}#ft .seg3 label:has(:checked){background:var(--spruce);color:#fff}
#ft .seg3 label:has(:focus-visible),#ft :is(button,a,select,input,summary):focus-visible,#ft-open:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
#ft .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}#ft .fl{display:block;font-size:14px;color:var(--soft);min-width:0}
#ft :is(select,.in){display:block;box-sizing:border-box;width:100%;min-width:0;min-height:46px;font:inherit;font-size:16px;border:1.5px solid var(--spruce);border-radius:12px;background:#fff;padding:2px 10px 0;color:var(--ink)}
#ft .main{width:100%;min-height:50px;border:0;border-radius:25px;background:var(--red);color:#fff;font-size:17px;font-weight:700;padding:3px 14px 0}
#ft .dm{color:var(--soft);font-size:14px}#ft p{margin:8px 0}#ft a{color:var(--river)}
#ft .t{border:0;background:none;color:var(--river);font-weight:600;min-height:44px;padding:0;text-align:left;text-decoration:underline}
#ft .c{display:flex;gap:12px;align-items:flex-start;width:100%;border:0;border-top:1px solid #d5dcc6;background:none;padding:12px 0;text-align:left;color:inherit;line-height:1.35}#ft .c>span:last-child{flex:1;min-width:0}#ft .c b{font-size:17px;line-height:1.25;display:block}
#ft .bd{display:inline-block;border-radius:7px;padding:3px 8px 1px;font-weight:600;font-size:14px;margin:4px 6px 0 0;background:var(--land);color:var(--spruce)}#ft .bd.y{background:#fff3d6;color:#6b4400}
#ft .sc{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}#ft .sc div{background:var(--land);border-radius:10px;padding:8px 8px 5px;font-size:14px;line-height:1.25;color:var(--spruce)}#ft .sc b{display:block;font-size:19px}
#ft .w{background:#fff3d6;color:#5c3a00;border-radius:10px;padding:9px 12px 7px}#ft .w.r{background:#fbe3dd;color:#7a1a0a}
#ft .ac{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}#ft .ac>*{box-sizing:border-box;min-height:48px;border:1.5px solid var(--spruce);border-radius:24px;background:#fff;color:var(--spruce);font-weight:600;display:flex;align-items:center;justify-content:center;text-align:center;text-decoration:none;padding:3px 8px 0;line-height:1.2}
#ft .ac .go{background:var(--river);border-color:var(--river);color:#fff}#ft .ac .nogo{border:0;background:#eef2e6;font-size:14px}#ft .ac .on{background:var(--land)}
#ft summary{min-height:44px;display:flex;align-items:center;color:var(--river);font-weight:600;cursor:pointer}
#ft .lg{display:flex;gap:8px;border-top:1px solid #d5dcc6;padding:10px 0;align-items:flex-start}#ft .lg>div{flex:1;min-width:0;overflow-wrap:anywhere}
#ft .ck{display:flex;align-items:center;gap:10px;min-height:46px;font-weight:600}#ft .ck input{width:24px;height:24px;margin:0;accent-color:var(--spruce)}
.ft-on .rk-m:not(.ft-p){display:none}
@media (max-width:640px){#shell-home:not(.open) #ft-open{display:none}.ft-on #shell-home{visibility:hidden}.ft-on:not(.ft-log) #shell-tabs{visibility:hidden}.ft-log #ft{bottom:var(--tabs);height:calc(100vh - 80px - var(--tabs))}}
@media (max-width:359px){#ft .seg3{gap:5px}#ft .seg3 label{font-size:15px}}
@media (min-width:641px){#ft,#ft.tall{top:72px;right:auto;width:400px;height:auto;border-radius:0;box-shadow:none;z-index:9}.ft-on #shell-home,.ft-on #shell-tabs{visibility:hidden}}`;
  const $ = s => P.querySelector(s);
  // back: [label, action] of the button beside the close one
  function screen(v, title, html, back) {
    view = v; P.classList.toggle("tall", v === "ask" || v === "log" || (v === "spot" && !phoneMap.is()));     // (a phone shows the spot on the map above its card) document.body.classList.toggle("ft-log", v === "log"); tabSync();
    P.innerHTML = `<div class="h"><h2 tabindex="-1">${title}</h2>${back ? `<button type="button" class="x" data-a="${back[1]}">${back[0]}</button>` : ""}<button type="button" class="x" data-a="close" aria-label="Close">✕</button></div><div class="b">${html}</div>`;
    $("h2").focus({preventScroll: true});
  }
  const radio = (k, list) => `<div class="seg3">${list.map(([v, t, c]) => `<label><input type="radio" name="ft-${k}" value="${v}"${S.o[k] === v ? " checked" : ""}>${c ? `<i class="sh-kp rk-${c}" aria-hidden="true"></i>` : ""}${t}</label>`).join("")}</div>`;
  const mins = v => v < 60 ? `${v} min` : `${Math.floor(v / 60)} h${v % 60 ? ` ${v % 60} min` : ""}`;
  const pick = (k, list, what) => `<label class="fl">${what}<select data-k="${k}">${[...new Set([...list, +S.o[k]])].sort((a, b) => a - b).map(v => `<option value="${v}"${v === +S.o[k] ? " selected" : ""}>${mins(v)}</option>`).join("")}</select></label>`;
  function ask() {
    clear(); seq++;
    screen("ask", "Find my trout", `<fieldset><legend>What fish?</legend>${radio("fish", Object.entries(FISH).map(([k, v]) => [k, v.t]))}</fieldset>
<fieldset><legend>How far?</legend><div class="two">${pick("drive", [30, 45, 60, 90, 120, 150, 180], "Longest drive")}${pick("walk", [10, 20, 30, 45, 60, 90], "Longest walk")}</div></fieldset>
<fieldset><legend>Proven or hidden?</legend>${radio("kind", [["proven", "Proven", "red"], ["hidden", "Hidden", "gold"], ["mix", "Mix", ""]])}</fieldset>
<button type="button" class="main" data-a="find">Find my trout</button>
<p class="dm">Drives are from Lexington. Virginia only, on water that is likely public or open by permit. Your answers stay on this device.</p>
<details><summary>What the words mean</summary><p><b>Proven:</b> a state listing, survey or stocking plan names the fish on that stretch. One angler's sighting isn't enough. It doesn't mean big fish.</p>
<p><b>Hidden:</b> good water that probably sees few people: a walk from parking, few public reports, not stocked. Nobody counts anglers there, so it is an estimate.</p></details>`);
  }
  async function withData(go) {
    const my = ++seq;
    if (!data) {
      screen("load", "Find my trout", `<p role="status">Loading the creek list. The first time takes a few seconds.</p>`);
      try { await Promise.race([window.StreamsLoad.script("find_data.js"), new Promise((ok, no) => setTimeout(() => no(new Error("slow")), 30000))]); if (!window.FIND || !Array.isArray(FIND.rows)) throw new Error("no data"); data = FIND; }
      catch (e) { console.error(e); if (my === seq) screen("load", "Find my trout", `<p class="w" role="alert">The creek list didn't load. Check your connection, then try again.</p><button type="button" class="main" data-a="find">Try again</button>`, ["Change", "ask"]); return; }
    }
    if (my === seq) go();
  }
  const find = () => withData(() => {
    now = new Date(); keep(); res = search(data, S.o, S.no, now);
    const o = S.o, few = res.n < res.want, l = few && loosen(data, o, S.no, now), noH = o.kind !== "proven" && !res.hidden.length;
    const NAMES = {legal: "likely public or by permit", reach: "within your drive and walk", suit: "right for the fish today", strong: "with a strong score"};
    const note = o.fish !== "any" ? `Ranked by the Big Trout list's ${o.fish} score. It says where a big ${o.fish} could live, not that one is there.${o.fish === "rainbow" ? " Its summer temperature limit is borrowed from brown trout studies." : ""}` : "Ranked by the map's current trout scores.";
    list({title: res.n ? "Your spots" : "No good match", head: `<p class="dm">${note}</p>
${few ? `<div class="w">${res.n ? `Only ${res.n} good ${res.n === 1 ? "match" : "matches"} within your limits.` : "Nothing met every limit."}${noH ? ` No hidden spot qualified${o.fish !== "any" ? `: one needs a ${o.fish} score of ${BIG_HIDDEN} or more, a walk in and few reports` : ""}.` : ""} ${l ? `<button type="button" class="t" data-a="loosen" data-c='${JSON.stringify(l.c)}'>${cap(l.words)}: ${l.n} spots</button>` : "Loosening one limit wouldn't add more."}</div>` : ""}
${S.no.length ? `<p class="dm">Changed by ${S.no.length} "Not for me" ${S.no.length === 1 ? "answer" : "answers"}. <button type="button" class="t" data-a="reset">Clear</button></p>` : ""}`,
    foot: `<details><summary>How the choice narrowed</summary><p>${num(data.mi)} miles of creek on the map. ${res.steps.map(([k, m]) => `${cap(mi(m))} ${NAMES[k]}.`).join(" ")}</p><p>Private and unknown land never counts, even where the state stocks trout. Land records can be wrong, so check signs.</p></details>`,
    groups: [["Proven", res.proven], ["Hidden", res.hidden.map(x => ({...x, hid: 1}))]], back: ["Change", "ask"]});
  });
  const pin = (x, i) => `<span class="rk-pin ${isP(x) ? "rk-red" : "rk-gold"}">${i + 1}</span>`;
  function list(L) {
    clear(); lastList = L; at = -1; shown = L.groups.flatMap(g => g[1]); let i = 0;
    const row = x => { const b = BADGE[x.r.c]; return `<button type="button" class="c" data-a="spot" data-i="${i}">${pin(x, i++)}<span><b>${esc(name(x.r))}</b><span class="dm">${esc(place(x.r))} · ${x.r.dr} min drive, ${walkW(x.r)}</span>
<span style="display:block;margin-top:3px">${esc(why(x))}</span><span class="bd ${b[1]}">${b[0]}</span><span class="bd">${conf(x)} confidence</span>${x.r.sk && !x.hid ? `<span class="bd">Stocked creek</span>` : ""}</span></button>`; };
    screen("list", L.title, L.head + L.groups.map(([t, l]) => l.length ? `<h3>${t}</h3>${l.map(row).join("")}` : "").join("") + L.foot, L.back);
    draw();
  }
  function spot(i) {
    const x = shown[i], r = x.r, h = half(now), b = BADGE[r.c], c = r.l[r.l.length >> 1]; at = i; const my = ++seq;
    const regs = r.dw.map(k => data.regs[k]).filter(g => g.d === "SR" || g.d === "DH"), saved = isSaved(r);
    screen("spot", esc(name(r)), `<div><span class="bd">${isP(x) ? "Proven" : "Hidden"}</span><span class="bd ${b[1]}">${b[0]}</span>${r.sk ? `<span class="bd">Stocked creek</span>` : ""}</div>
<div class="sc"><div>${S.o.fish !== "any" ? `Big ${S.o.fish} score` : "Trout score"}<b>${x.s}</b></div><div>Hidden score<b>${x.h}</b></div><div>Confidence<b>${conf(x)}</b></div></div>
<h3>Now</h3><div class="now" aria-live="polite"><p class="dm">${r.g || r.pg ? "Checking the gauge…" : "Flow unknown: no gauge is close enough."}</p></div>${warns(r).map(t => `<p class="w">${esc(t)}</p>`).join("")}
<div class="ac">${r.pk ? `<a class="go sh-go" data-ll="${r.pk[1]},${r.pk[2]}" href="https://www.google.com/maps/dir/?api=1&amp;destination=${r.pk[1]},${r.pk[2]}&amp;travelmode=driving" target="_blank" rel="noopener noreferrer">Directions to parking</a>` : `<span class="nogo">Parking not confirmed</span>`}
<button type="button" data-a="save" class="${saved ? "on" : ""}" aria-pressed="${saved}">${saved ? "Saved" : "Save"}</button><button type="button" data-a="logspot">Log a trip</button><button type="button" data-a="like">More like this</button></div>
<h3>Why it ranks</h3><p>${esc(why(x))}</p>${!isP(x) ? `<p>${esc(record(r))}.</p>` : ""}${S.o.fish !== "any" && big(r, S.o.fish)[1] === "S" ? `<p>A seasonal spot (${esc(big(r, S.o.fish)[2])}): big ${S.o.fish}s from a connected river could use it now.</p>` : ""}
<p><b>Fishing pressure:</b> ${pressure(x)} (estimated).</p>
<h3>What's unknown</h3><p>${cap(unknown(x).join("; "))}.</p>
<h3>Where to start</h3><p>${r.yd ? `The ${num(r.yd)} yards marked on the map` : "The stretch marked on the map"}, centered on ${c[1].toFixed(5)}, ${c[0].toFixed(5)}${r.f ? `, at ${esc(r.f[0])}${r.f[1] ? "" : " (seen in terrain data only, not checked)"}` : ""}. ${cap(walkW(r))} from the parking.</p>
<h3>Access and parking</h3><p>${access(r)}</p><p><b>Parking:</b> ${r.pk ? `${esc(r.pk[0])}${r.pk[3] ? "" : ". Pull off only where it's allowed"}` : "the map has no confirmed legal place to park. Ask the land manager first"}. Obey any sign you see there.</p>
<h3>Rules</h3><p>${regs.length ? regs.map(g => esc((g.d === "DH" ? "Delayed harvest water. " : "") + (g.n || (g.d === "SR" ? "Special regulation water" : ""))).replace(/\.? *$/, ".")).join(" ") + ` ${ext(REG, "Virginia DWR's special rules")}.` : `No special rule is listed for this stretch, so statewide trout rules apply. ${ext(GEN, "Virginia DWR's rules")}. Park or forest rules may add to them.`} <span class="dm">Virginia DWR, checked ${day(data.checked)}. Rules change, so read them before you go.</span></p>
<p><button type="button" class="t" data-a="no" aria-expanded="false">Not for me</button></p><div class="why" hidden><p>What's wrong with it?</p><div class="ac">${Object.entries(WHY).map(([k, t]) => `<button type="button" data-a="why" data-w="${k}">${t}</button>`).join("")}</div></div>`, ["Back", "back"]);
    focus(i); live(my, r, h);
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
  let nowRead = null;      // the open spot's own-gauge reading, for the log
  async function live(my, r, h) {
    nowRead = null; const id = r.g || (r.pg && r.pg[0]), G = window.gaugeLive, own = !!r.g; let c = null, up = null;
    if (id && G) { [, up] = await Promise.all([Promise.race([G.refresh([id]).catch(e => console.warn("gauge", e)), new Promise(ok => setTimeout(ok, 8000))]), /^\d+$/.test(id) ? change(id) : null]); c = G.cur(id); }
    if (my !== seq || !P || P.hidden || view !== "spot") return;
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
    out.push(`<p><b>Water:</b> ${w ? `${Math.round(w[0])}°F. <span class="dm">Read ${clock(w[1])}.</span>` : `about ${r.T[h]}°F is usual for now. <span class="dm">Estimated from the season, not read today.</span>`}</p>`);
    $(".now").innerHTML = out.join("");
  }

  // ---- saved spots go in the map's own Saved list (this device only)
  const mid = r => r.l[r.l.length >> 1], svKey = ll => ll.map(v => v.toFixed(3)).join(), svAll = () => { const l = read(SVK, []); return Array.isArray(l) ? l : []; };
  const isSaved = r => svAll().some(s => svKey(s.ll) === svKey(mid(r)));

  // ---- the map: the spots at full strength, everything else faded
  const fc = f => ({type: "FeatureCollection", features: f});
  function clear() { marks.forEach(m => m.remove()); marks = []; shown = []; if (map && map.getSource("ft")) map.getSource("ft").setData(fc([])); if (opts) opts.isolate(null); }
  const pad = () => phoneMap.is() ? phoneMap.pad(phoneMap.half()) : {top: 70, left: 430, right: 70, bottom: 60};
  function draw() {
    if (!shown.length) return;
    if (!map.getSource("ft")) {
      const W = (a, z) => ["interpolate", ["linear"], ["zoom"], 9, a, 15, z], L = {"line-cap": "round", "line-join": "round"};
      map.addSource("ft", {type: "geojson", data: fc([])});
      map.addLayer({id: "ft-c", type: "line", source: "ft", layout: L, paint: {"line-color": ["case", ["get", "h"], "#10332e", "#fff1dc"], "line-width": W(8, 18)}});
      map.addLayer({id: "ft-l", type: "line", source: "ft", layout: L, paint: {"line-color": ["case", ["get", "h"], "#f2b632", "#c9331a"], "line-width": W(4, 10)}});
    }
    map.getSource("ft").setData(fc(shown.map(x => ({type: "Feature", properties: {h: !!x.hid}, geometry: {type: "LineString", coordinates: x.r.l}}))));
    opts.isolate({m: ["in", ["id"], ["literal", shown.map(x => x.r.id)]]});
    shown.forEach((x, i) => { const e = document.createElement("button"); e.type = "button"; e.className = "rk-m ft-p"; e.innerHTML = pin(x, i); e.setAttribute("aria-label", `${isP(x) ? "Proven" : "Hidden"} spot ${i + 1}, ${name(x.r)}`);
      e.onclick = ev => { ev.stopPropagation(); spot(i); }; marks.push(new maplibregl.Marker({element: e}).setLngLat(mid(x.r)).addTo(map)); });
    fit(shown, 13);
  }
  const quiet = matchMedia("(prefers-reduced-motion:reduce)");
  function fit(l, z) { const b = new maplibregl.LngLatBounds(); l.forEach(x => x.r.l.forEach(q => b.extend(q))); map.fitBounds(b, {padding: pad(), maxZoom: z, duration: quiet.matches ? 0 : 700}); }
  function focus(i) { marks.forEach((m, j) => m.getElement().classList.toggle("on", j === i)); fit([shown[i]], 14); }

  // ---- the log: private, on this device; a file is made only when Export is tapped
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  function log(pre) {
    seq++; const l = trips(), f = pre || {}, fish = l.filter(x => !x.blank);
    const inp = (k, what, a, v) => `<label class="fl">${what}<input class="in" name="${k}" value="${esc(v ?? "")}" ${a}></label>`, n = 'type="number" inputmode="decimal" step="any"';
    clear();
    screen("log", "My log", `<p class="dm">Private. Kept in this browser only and never sent anywhere. Clearing the browser's data erases it, so export a copy now and then.</p>
<details${pre || !l.length ? " open" : ""}><summary>Add a trip</summary><form novalidate>${inp("place", "Stretch", 'required maxlength="120" autocomplete="off"', f.place)}<div class="two" style="margin-top:8px">${inp("date", "Date", `type="date" required max="${today()}"`, f.date || today())}${inp("len", "Longest fish, inches", n + ' min="0" max="60"', "")}</div>
<label class="ck"><input type="checkbox" name="blank">Blank trip, no fish</label><div class="two">${inp("flow", "Flow, cfs", n + ' min="0"', f.flow != null ? +f.flow.toFixed(1) : "")}${inp("temp", "Water, °F", n + ' min="32" max="100"', f.temp != null ? Math.round(f.temp) : "")}</div>
<div style="margin-top:8px">${inp("fly", "Fly", 'maxlength="120" autocomplete="off"', "")}</div><p class="w r err" role="alert" hidden></p><button type="submit" class="main" style="margin-top:12px">Save trip</button></form></details>
${l.length ? `<h3>${l.length} ${l.length === 1 ? "trip" : "trips"}, ${l.length - fish.length} blank</h3>` : "<p>No trips yet. Blank trips count too: they show where the fish weren't.</p>"}
${l.map((x, i) => `<div class="lg"><div><b>${esc(x.place)}</b><br>${day(x.date)} · ${x.blank ? "Blank" : x.len != null ? `${x.len} in` : "Fish, not measured"}<br><span class="dm">${[x.flow != null && `${num(x.flow)} cfs`, x.temp != null && `${x.temp}°F`, x.fly && esc(x.fly)].filter(Boolean).join(" · ") || "Flow, temperature and fly not noted"}</span></div><button type="button" class="x" data-a="del" data-i="${i}" aria-label="Delete ${esc(x.place)}, ${day(x.date)}">✕</button></div>`).join("")}
<div class="ac"><button type="button" data-a="export"${l.length ? "" : " disabled"}>Export</button><button type="button" data-a="import">Import</button></div><input type="file" accept=".json,application/json" hidden>`, lastList && pre ? ["Back", "back"] : null);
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
    close, ask, find, export: exportLog,
    back: () => { const L = lastList; if (!L) return ask(); seq++; list(L); },
    loosen: b => { Object.assign(S.o, JSON.parse(b.dataset.c)); find(); },
    reset: () => { S.no = []; find(); },
    spot: b => spot(+b.dataset.i),
    save: b => { const r = shown[at].r, on = isSaved(r), k = svKey(mid(r)), l = svAll();
      if (!write(SVK, on ? l.filter(s => svKey(s.ll) !== k) : [{n: name(r), d: place(r), ll: mid(r)}, ...l])) return;
      if (mapShell.savedList) mapShell.savedList(); b.textContent = on ? "Save" : "Saved"; b.classList.toggle("on", !on); b.setAttribute("aria-pressed", !on); },
    logspot: () => log({place: name(shown[at].r), ...nowRead}),
    no: b => { const w = $(".why"); w.hidden = !w.hidden; b.setAttribute("aria-expanded", !w.hidden); if (!w.hidden) w.scrollIntoView({block: "nearest"}); },
    why: b => { const r = shown[at].r; S.no.push({id: r.id, n: r.n, u: r.u, why: b.dataset.w, t: r.dr + r.w}); find(); mapShell.toast("Got it. Your spots changed"); },
    like: () => { const r = shown[at].r, l = like(data, r, S.o, S.no, now).map(x => ({...x, hid: x.pr ? 0 : 1}));
      list({title: `Like ${esc(name(r))}`, head: `<p class="dm">Close in size, summer temperature and score, within your limits.</p>${l.length ? "" : "<p>No close match within your limits.</p>"}`, foot: "", groups: [["Proven", l.filter(isP)], ["Hidden", l.filter(x => x.hid)]], back: ["Your spots", "find"]}); },
    del: b => { const l = trips(), x = l[+b.dataset.i]; if (x && confirm(`Delete the ${day(x.date)} trip to ${x.place}? This can't be undone.`) && write(LOG, l.filter(y => y.id !== x.id))) log(); },
    import: () => $("input[type=file]").click(),
  };
  function open(first) {
    if (!P) {
      P = document.createElement("section"); P.id = "ft"; P.setAttribute("aria-label", "Find my trout and log");
      P.addEventListener("click", e => { const b = e.target.closest("[data-a]"); if (b) ACT[b.dataset.a](b); });
      P.addEventListener("submit", e => { e.preventDefault(); addTrip(e.target); });
      P.addEventListener("change", e => { const t = e.target; if (t.type === "file") return importLog(t.files[0]); const k = t.dataset.k || (t.name || "").replace("ft-", ""); if (view === "ask" && k in DEF) { S.o[k] = typeof DEF[k] === "number" ? +t.value : t.value; keep(); } });
      P.addEventListener("keydown", e => { const d = document.getElementById("sh-dir"); if (e.key === "Escape" && !(d && d.getClientRects().length)) close(); });
      (document.getElementById("shell-side") || document.body).appendChild(P);
    }
    P.hidden = false; document.body.classList.add("ft-on"); first();
  }
  function close() { const l = view === "log"; seq++; clear(); view = ""; P.hidden = true; document.body.classList.remove("ft-on", "ft-log"); tabSync(); (l ? tab : opener).focus(); }
  let tab = null;
  // the Log tab stands beside Map, Find and Saved; those three close it
  function tabSync() { if (!tab) return; const on = view === "log"; tab.setAttribute("aria-current", on); if (on) tab.parentNode.querySelectorAll("button").forEach(b => b !== tab && b.setAttribute("aria-current", "false")); else if (mapShell.tabSync) mapShell.tabSync(); }
  window.findTrout = {
    // o: {map, isolate(s)}: the page's map, and what fades all but the reaches given
    init(o) {
      opts = o; map = o.map;
      const seg = document.querySelector("#shell-home .sh-seg"), nav = document.getElementById("shell-tabs"); if (!seg || opener) return;
      const st = document.createElement("style"); st.textContent = phoneMap.media(CSS); document.head.appendChild(st);
      opener = document.createElement("button"); opener.type = "button"; opener.id = "ft-open"; opener.textContent = "Find my trout"; opener.onclick = () => open(ask); seg.before(opener);
      if (!nav) return;
      tab = document.createElement("button"); tab.type = "button"; tab.dataset.t = "log"; tab.innerHTML = `<svg class="ic" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 8h7M8 12h7M8 16h4"/></svg>Log`;
      tab.setAttribute("aria-current", "false"); tab.onclick = e => { e.stopPropagation(); lastList = null; open(() => log()); };
      nav.addEventListener("click", e => { if (e.target.closest("button") !== tab && P && !P.hidden) close(); }, true); nav.appendChild(tab);
    },
    // while it is open the page doesn't write the map's place in its address: a private spot would be in a copied link
    get on() { return !!P && !P.hidden; },
  };
})();
