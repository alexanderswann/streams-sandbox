// Fish, Swim & Explore or Access & land: the switch under the search bar (Andrew, 2026-12-27), on the Lexington 2D and 3D maps. Loaded
// before the shell script, which asks it what to show:
//   mapAct.on               true in Swim & Explore
//   mapAct.key(k)           where this browser keeps the current mode's layers and filters (k: Fish's own place)
//   mapAct.part()           "&act=fish", "explore" or "land" for the address ("mode" there is the line coloring)
//   mapAct.layer(id, was)   is a layer on when nothing says otherwise; mapAct.hides(id): never on in this mode
//   mapAct.late(id)         a layer the mode itself turns on waits for this zoom; one turned on by hand does not
//   mapAct.mount(after)     puts the switch on the page; mapAct.page = {leave(), enter()}: the page keeps one mode's
//                           state and takes the other's. "map-act" on document: the mode changed
(function () {
  "use strict";
  const KEY = "streams.act.v1", MODES = ["fish", "explore", "land"];
  const ON = {fish: ["gauges", "poi-pk", "poi-ac"], explore: ["falls", "trails", "poi-th", "land"], land: ["land", "poi-pk", "poi-ac", "poi-th"]};
  const OFF = {fish: ["basins", "pct"], explore: [], land: ["basins", "pct"]}, LATE = {gauges: 12, "poi-pk": 12, "poi-ac": 12};
  const FISH = ["best", "wild_trout_waters", "trout", "barriers", "critical_habitat"];
  // what a link can carry that only Fish has a control for: left out of Swim & Explore, where nothing could take it off
  const FISHY = /^(fish|sqmi|cfs|trout|type|sure|open|drive|kind|walk|county|spot|conf|sort|score|like|mode|when|focus|fork)=/;
  // a link always wins, and one with no "act" is an older link: Fish. With no link, the mode last chosen here
  function first(hash, kept) {
    const h = String(hash || "").replace(/^#/, ""), said = /(?:^|&)act=(\w+)/.exec(h);
    const known = m => MODES.includes(m) ? m : "fish";
    return said ? known(said[1]) : h ? "fish" : known(kept);
  }
  const clean = hash => { const h = String(hash || ""); return h && "#" + h.replace(/^#/, "").split("&").filter(p => !FISHY.test(p)).join("&"); };
  if (typeof document === "undefined") { module.exports = {first, clean, ON, OFF}; return; }

  let kept = "", box = null;
  try { kept = localStorage.getItem(KEY) || ""; } catch (e) { /* private browsing */ }
  let act = first(location.hash, kept);
  if (act === "explore" && clean(location.hash) !== location.hash) try { history.replaceState(history.state, "", location.pathname + location.search + clean(location.hash)); } catch (e) { /* it stays */ }
  const mark = () => { document.body.classList.toggle("act-x", act === "explore"); if (box) box.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.act === act)); };
  function set(to) {
    if (to === act || !api.page) return;
    api.page.leave();
    const was = act;
    act = to;
    try { localStorage.setItem(KEY, act); } catch (e) { /* private browsing */ }
    mark();
    api.page.enter(was !== "explore" && act !== "explore");      // (Fish and Access & land share the list and its filters)
    document.dispatchEvent(new Event("map-act"));
  }
  const api = window.mapAct = {
    get on() { return act === "explore"; }, get mode() { return act; }, set,
    key: k => k + (act === "fish" ? "" : "." + act), part: () => "&act=" + act,
    layer: (id, was) => ON[act].includes(id) || was && !OFF[act].includes(id), late: id => act === "fish" && LATE[id] || 0, hides: id => act === "explore" && FISH.includes(id),
    forget() { try { localStorage.removeItem(KEY); } catch (e) { /* none kept */ } },
    mount(after) {
      const s = document.createElement("style"); s.textContent = window.phoneMap ? phoneMap.media(CSS) : CSS; document.head.appendChild(s);
      box = document.createElement("div"); box.id = "shell-act"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "What the map is for");
      box.innerHTML = `<button type="button" data-act="fish">Fish</button><button type="button" data-act="explore">Swim &amp; Explore</button><button type="button" data-act="land">Access &amp; land</button>`;
      box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) { set(b.dataset.act); b.focus({preventScroll: true}); } });
      after.after(box); mark();
    },
    page: null};

  const CSS = `
#shell-act{display:flex;gap:2px;padding:3px;border-radius:26px;background:var(--land);box-sizing:border-box;flex:none}
#shell-act button{flex:auto;white-space:nowrap;min-height:44px;border:0;border-radius:22px;background:none;color:var(--spruce);font:700 15px/1.1 Overpass,system-ui,sans-serif;padding:3px 8px 0;cursor:pointer}
#shell-act button[aria-pressed=true]{background:var(--spruce);color:#fff}
#shell-act button:focus-visible,.shell :is(.sh-ty button,.ty-b,.fl-tabs button,.fl-r,.fl-top):focus-visible{outline:3px solid var(--gold);outline-offset:2px}
/* stream type: the row on a phone, the key while the creeks are in its colors, the badge and the list's tag */
.sh-ty{display:flex;flex:none;align-items:stretch;margin:8px 0}
.shell .sh-ty button{flex:auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:48px;min-width:min-content;box-sizing:border-box;margin-left:-1.5px;padding:4px 2px;border:1.5px solid #6f8279;background:#fff;color:var(--ink);font:600 13px/1.1 Overpass,system-ui,sans-serif;letter-spacing:-.3px;cursor:pointer}
.shell .sh-ty button[aria-pressed=true]{background:var(--spruce);border-color:var(--spruce);color:#fff}.shell .sh-ty button:first-child{min-width:44px;margin:0;border-radius:12px 0 0 12px}.shell .sh-ty .ty-c{margin-left:6px;white-space:nowrap;border-radius:12px;border-color:var(--river);color:var(--river)}.shell .sh-ty .ty-c[aria-pressed=true]{background:var(--river);color:#fff}
.sh-ty i,.ty-b i,.ty-t i,#ty-key i{flex:none;width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 1.5px #fff}
#shell-notes>#ty-key{display:flex;flex-wrap:wrap;gap:2px 10px;padding:6px 10px;border-radius:10px;background:#fff;box-shadow:0 1px 5px rgba(0,0,0,.25);font-size:13px;font-weight:600;line-height:1.35}#shell-notes>#ty-key[hidden]{display:none}#ty-key span{display:flex;align-items:center;gap:5px}
.shell .ty-b{display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:5px 0 2px;padding:5px 14px 3px;border:2px solid;border-radius:22px;background:#fff;color:var(--ink);font:700 15px/1.2 Overpass,system-ui,sans-serif;text-align:left;cursor:pointer}.shell .ty-b.low{border-style:dashed}.ty-b i{width:14px;height:14px}
.shell .rk .rk-r b{display:inline;margin-right:9px}.rk-r .ty-t{font-weight:600}.rk-r .ty-t i{display:inline-block;width:9px;height:9px;margin-right:4px}
/* Swim & Explore: no trout controls, the falls and pools fill the panel */
.fl-flt{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}
.act-x :is(.sh-frow,.sh-more,.rk,#ty-key,.sh-a-like,#shell-tabs [data-t=log],#layers [data-g=fish]){display:none!important}
.fl-top{display:block;width:100%;min-height:44px;padding:10px 0 2px;border:0;background:none;color:var(--ink);font:700 17px/1.25 Overpass,system-ui,sans-serif;text-align:left;cursor:pointer}.fl-top .fl-n{display:block;color:var(--soft);font-size:14px;font-weight:400;white-space:nowrap}
.shell .fl-tabs button{flex:1;min-height:44px;border:0;border-radius:7px;background:none;color:var(--ink);font:15px system-ui,sans-serif;padding:0;cursor:pointer}.shell .fl-tabs button[aria-pressed=true]{background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);font-weight:700}
.shell .fl-rows .fl-r{width:100%;border:0;border-top:1px solid #d5dcc6;background:none;color:var(--ink);font:inherit;text-align:left}.fl-r span small{display:block}
.fl-say{margin:4px 0 8px;font-size:14px;line-height:1.35;color:var(--ink)}.shell.sh-saved .fl-rows{display:none}
.ex-b{margin:10px 0 0}.ex-b h3{margin:0;font-size:16px}.shell .ex-b .fl-r{width:100%;border:0;border-top:1px solid #d5dcc6;background:none;color:var(--ink);font:inherit;text-align:left}
.ex-w{margin-top:6px;padding:8px 10px;border-radius:10px;background:#fff1e0;color:var(--ink)}.ex-w.up{background:#a61e4d;color:#fff;font-weight:700}
@media (max-width:640px){
  body.shell{--strip:54px}
  #shell-act{position:fixed;z-index:7;top:calc(var(--top) + 56px);left:calc(10px + env(safe-area-inset-left));right:calc(10px + env(safe-area-inset-right));box-shadow:0 2px 10px rgba(0,0,0,.22)}
  .act-x .sh-ty{display:none}.sh-ty{margin:0 -14px;padding:0 14px 8px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x}.sh-ty::-webkit-scrollbar{display:none}.shell.sh-saved .sh-ty{display:none}
  .shell.act-x #shell-home:not(.open):not(.drag) .fl-box:not([hidden]){display:block;border:0;margin-top:0}.act-x #shell-home:not(.open):not(.drag) .fl-box>:not(.fl-top){display:none}
  .shell.act-x #shell-home .fl-box{border:0;margin-top:0}.act-x .fl-top{padding-top:0}
}
@media (min-width:641px){
  #shell-act{margin:10px 14px 0}.shell.act-x #shell-home .sh-kb:not([hidden]){display:block;flex:none;min-height:44px;border:0;background:none;color:var(--river);font-size:16px;font-weight:600;text-align:left;padding:0;cursor:pointer}
  .shell.act-x #shell-home .fl-box{border:0;margin-top:0}}
@media (min-width:500px) and (max-height:500px) and (pointer:coarse){#shell-act{right:auto;left:var(--lx);width:var(--col);top:calc(var(--top) + 50px)}body.shell{--strip:52px}}`;
})();
