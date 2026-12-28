// The Lexington maps on a phone (Andrew, 2026-12-27): what a phone is, its sheets, its Back button, and its styles. Loaded
// before the shell script in both pages (stream_map.html, stream_map_3d.html), which calls it:
//   phoneMap.is()             a phone: 640 px wide or less, or held sideways (500 px high or less, a finger)
//   phoneMap.media(css)       the page's two width tests, "@media (max-width:640px){" and "(min-width:641px){", as that
//   phoneMap.sheet(el, o)     a sheet with three heights: peek, half and full, dragged by its head only
//   phoneMap.clear(h)         the part of the map in sight, h: how high the sheet over it is
//   phoneMap.choose(list, f)  "What did you tap?", when a tap could mean more than one thing
//   phoneMap.init(map, o)     Back closes what is on top, the location button's messages, the update note
(function () {
  "use strict";
  const PHONE = "(max-width:640px),(max-height:500px) and (pointer:coarse)", SIDE = "(min-width:500px) and (max-height:500px) and (pointer:coarse)",
    WIDE = ["(min-height:501px)", "(pointer:fine)", "(pointer:none)"].map(q => "(min-width:641px) and " + q).join(",");
  const phone = matchMedia(PHONE), side = matchMedia(SIDE), finger = matchMedia("(pointer:coarse)");
  const $ = (s, el = document) => el.querySelector(s), shown = e => !!e && !e.hidden && e.getClientRects().length > 0;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const media = css => css.replaceAll("@media (max-width:640px){", `@media ${PHONE}{`).replaceAll("@media (min-width:641px){", `@media ${WIDE}{`);
  let M = null, O = {};

  // ---- the part of the map in sight ----
  // (--strip on <body>: the height of a row that stands under the search bar)
  const barFoot = () => { const b = $("#shell-top"); return b && phone.matches ? b.getBoundingClientRect().bottom + (parseFloat(getComputedStyle(document.body).getPropertyValue("--strip")) || 0) : 0; };
  const tabsH = () => { const t = $("#shell-tabs"); return t && phone.matches ? t.offsetHeight : 0; };
  function clear(h) {
    const b = $("#shell-top"), W = innerWidth, H = innerHeight;
    if (side.matches) return {l: b.getBoundingClientRect().right + 10, r: W - 70, t: 34, b: H - 24};
    return {l: 16, r: W - 70, t: barFoot() + 10, b: Math.max(barFoot() + 90, H - tabsH() - h - 10)};
  }
  const pad = h => { const c = clear(h); return {top: Math.round(c.t) + 14, bottom: Math.round(innerHeight - c.b) + 14, left: Math.round(c.l) + 14, right: Math.round(innerWidth - c.r)}; };

  // ---- a sheet with three heights ----
  // o: {head: what drags it, size(px), peek(): px, most(): px, natural(): px or 0, close(), at: the first height, on(at)}
  const sheets = new Set();
  const half = () => Math.round((innerHeight - tabsH()) * (side.matches ? 0.75 : 0.5));
  function sheet(el, o) {
    const s = {at: o.at || "half", el,
      heights() {
        const nat = o.natural ? o.natural() : 0, most = Math.min(o.most(), nat || Infinity), mid = Math.min(half(), most);
        return {peek: Math.min(Math.max(90, Math.round(o.peek())), mid), half: mid, full: most};
      },
      set(at) { s.at = at; el.dataset.at = at; if (phone.matches) o.size(s.heights()[at]); else o.size(0); if (o.on) o.on(at); },
      off() { sheets.delete(s); }};
    let y0 = null, h0 = 0, h = 0, last = [], moved = false;
    el.addEventListener("pointerdown", e => {
      if (!phone.matches || !e.target.closest(o.head) || e.target.closest("button,a,input,select,summary,label")) return;
      y0 = e.clientY; h = h0 = (o.box || el).getBoundingClientRect().height; moved = false; last = [[e.timeStamp, y0]];
    });
    el.addEventListener("pointermove", e => {
      if (y0 == null || (!moved && Math.abs(e.clientY - y0) < 6)) return;
      if (!moved) { moved = true; el.setPointerCapture(e.pointerId); el.classList.add("dragging"); el.dataset.at = "full"; }
      last.push([e.timeStamp, e.clientY]); if (last.length > 5) last.shift();
      h = Math.max(40, Math.min(o.most(), h0 + y0 - e.clientY)); o.size(h);
    });
    const drop = e => {
      if (y0 == null) return;
      y0 = null; el.classList.remove("dragging");
      if (!moved) return;
      // where it would come to rest: a flick counts as another 0.15 s of its speed
      const [t1, y1] = last[0], [, y2] = last[last.length - 1], t2 = e.timeStamp, end = e.type === "pointercancel" ? h : h - (t2 > t1 ? (y2 - y1) / (t2 - t1) * 150 : 0), H = s.heights();
      // swept off the screen from its lowest height it closes; from higher up it stops there first
      if (o.close && (h0 < H.peek + 20 ? end : h) < H.peek * 0.5) return o.close();
      s.set(["peek", "half", "full"].sort((a, b) => Math.abs(H[a] - end) - Math.abs(H[b] - end))[0]);
    };
    el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
    // a tap on the handle, or Enter on it: the next height
    el.addEventListener("click", e => { if (!e.target.closest(".sh-grab")) return; if (moved) { moved = false; return; } const H = s.heights(); s.set(s.at === "peek" ? "half" : s.at === "half" && H.full > H.half ? "full" : "peek"); });
    sheets.add(s); s.set(s.at);
    return s;
  }
  let sized = 0;
  const again = () => { cancelAnimationFrame(sized); sized = requestAnimationFrame(() => sheets.forEach(s => document.contains(s.el) ? s.set(s.at) : s.off())); };
  addEventListener("resize", again); phone.addEventListener("change", again);

  // a card, land, a gauge: the popup as a sheet. close(): puts it away
  let cardSheet = null;
  function popSheet(el, close) {
    const c = $(".maplibregl-popup-content", el), x = $(".maplibregl-popup-close-button", c), pp = $(".pp", c) || c.lastElementChild, g = document.createElement("div");
    g.className = "sh-grab"; g.setAttribute("role", "button"); g.setAttribute("aria-label", "Taller or shorter");
    c.insertBefore(g, x ? x.nextSibling : c.firstChild);
    const foot = e => e.getBoundingClientRect().bottom - c.getBoundingClientRect().top + c.scrollTop;
    const s = cardSheet = sheet(el, {head: ".sh-grab,.sh-hd,.pp > b", box: c, close, at: "half",
      size: h => h ? el.style.setProperty("--pop-h", Math.round(h) + "px") : el.style.removeProperty("--pop-h"),
      most: () => innerHeight - tabsH() - (side.matches ? barFoot() + 4 : barFoot() + 8),
      natural: () => foot(c.lastElementChild) + 18,
      // peek: the name, the best score with its label, and the access; another card: its head and first lines
      peek: () => { const was = el.dataset.at; el.dataset.at = "peek"; const a = $(".cr-a summary", c) || $(".cr-a", c), h = a ? foot(a) + 4 : Math.min(half() * 0.6, foot(c.lastElementChild) + 18); el.dataset.at = was; return h; }});
    // its access or its scores came in: a peek is measured again
    if (window.ResizeObserver && pp) new ResizeObserver(() => { if (!document.contains(el)) return; if (!el.classList.contains("dragging")) s.set(s.at); }).observe(pp);
    return s;
  }

  // ---- "What did you tap?" ----
  function choose(list, f) {
    let d = $("#sh-pick");
    if (!d) { d = document.createElement("div"); d.id = "sh-pick"; document.body.appendChild(d); }
    d.innerHTML = `<div class="dbox" role="dialog" aria-label="What did you tap?"><div class="dhd">What did you tap?</div>` +
      list.map((q, i) => `<button type="button" class="dopt" data-i="${i}"><b>${esc(q.t)}</b><small>${esc(q.s)}</small></button>`).join("") + `<button type="button" class="dno">Cancel</button></div>`;
    d.hidden = false;
    d.onclick = e => { const b = e.target.closest("[data-i]"); if (!b && e.target !== d && !e.target.closest(".dno")) return; d.hidden = true; if (b) f(list[+b.dataset.i]); };
    arm();
  }

  // ---- Back closes what is on top before it leaves the page ----
  // One extra step in the history while anything is open. Its address is the page's own (replaceState), so nothing moves
  const tops = [
    () => { const d = $("dialog[open]"); return d && (() => d.close()); },
    () => shown($("#sh-dir")) && (() => { $("#sh-dir").hidden = true; }),
    () => shown($("#sh-pick")) && (() => { $("#sh-pick").hidden = true; }),
    () => shown($("#shell-menu")) && (() => $("#shell-menu .sh-x").click()),
    () => { const l = $("#layers"); return l && !l.classList.contains("min") && (() => $(".tg", l).click()); },
    () => { const x = $(".mw .mwh button[aria-label*=lose], .mw .mwx"); return shown(x) && (() => x.click()); },
    () => shown($("#shell-results .ssl")) && (() => $("#shell-search .ssc").click()),
    () => O.popped && O.popped() && (() => O.shut()),
    // a searched creek: Back clears the search, also while its card is still on its way
    () => { const i = $("#shell-search input"); return i && i.value && (() => { $("#shell-search .ssx").click(); i.blur(); }); },
    () => shown($("#ft")) && (() => ($("#ft .x[data-a=back]") || $("#ft .x[data-a=close]")).click()),
    () => shown($("#bt")) && (() => $("#bt .x").click()),
    () => phone.matches && $("#shell-home.open") && (() => $("#shell-tabs [data-t=map]").click())];
  const topmost = () => { for (const t of tops) { const f = t(); if (f) return f; } return null; };
  let armed = false, quiet = 0;
  function arm() {
    if (armed || !(finger.matches || phone.matches) || !topmost()) return;
    try { history.replaceState({map: 1}, "", location.href); history.pushState({over: 1}, "", location.href); armed = true; } catch (e) { /* too many */ }
  }
  addEventListener("popstate", e => {
    if (!armed || !e.state || !e.state.map) return;
    armed = false; quiet = Date.now();          // the older address comes back with the step: the map stays where it is
    const f = topmost();
    if (!f) return history.back();
    f(); document.dispatchEvent(new Event("streamsearch")); setTimeout(arm, 60);
  });
  document.addEventListener("click", () => setTimeout(arm, 60)); document.addEventListener("shell-popup", () => setTimeout(arm, 60)); document.addEventListener("focusin", () => setTimeout(arm, 60));

  // ---- my location: every answer the phone can give, and no tracking while the page is out of sight ----
  function where(n = 0) {
    const ctl = (M._controls || []).find(c => c instanceof maplibregl.GeolocateControl), b = $(".maplibregl-ctrl-geolocate"), say = t => O.toast(t, 6000);
    if (!ctl || !b) return void (ctl && n < 40 && setTimeout(where, 250, n + 1));      // (it is drawn once the browser has said whether it can)
    const NO = "Location is off for this site. Turn it on in your browser's settings for this page, then tap again.";
    let denied = false;
    // MapLibre turns the button off once location is denied, with no word: it stays live here and says why
    const live = () => { if (b.disabled) { denied = true; b.disabled = false; b.setAttribute("aria-label", "My location is off. Tap for help"); } };
    new MutationObserver(live).observe(b, {attributes: true, attributeFilter: ["disabled"]}); live();
    b.addEventListener("click", e => {
      if (!("geolocation" in navigator)) { e.stopImmediatePropagation(); return say("This browser can't share your location."); }
      if (!denied) return;
      e.stopImmediatePropagation();
      navigator.geolocation.getCurrentPosition(() => { denied = false; b.setAttribute("aria-label", "Find my location"); ctl._watchState = "OFF"; ctl.trigger(); }, q => say(q.code === 1 ? NO : "Your location isn't available right now."), {timeout: 10000, maximumAge: 60000});
    }, true);
    ctl.on("error", e => say(e.code === 1 ? NO : e.code === 3 ? "Finding you is taking too long. Try again with a clear view of the sky." : "Your location isn't available right now. Try again in the open."));
    let told = false;
    ctl.on("trackuserlocationstart", () => { told = false; });
    ctl.on("geolocate", e => { if (told || !(e.coords.accuracy > 150)) return; told = true; const ft = e.coords.accuracy * 3.28084;
      say(`Rough location only: you could be ${ft < 2640 ? Math.round(ft / 100) * 100 + " ft" : (ft / 5280).toFixed(1) + " miles"} from the dot.`); });
    let held = false;
    document.addEventListener("visibilitychange", () => {
      const on = /^(ACTIVE|WAITING|BACKGROUND)/.test(ctl._watchState || "");
      if (document.hidden && on && ctl._geolocationWatchID != null) { navigator.geolocation.clearWatch(ctl._geolocationWatchID); held = true; }
      else if (!document.hidden && held) { held = false; if (on) ctl._geolocationWatchID = navigator.geolocation.watchPosition(ctl._onSuccess, ctl._onError, ctl.options.positionOptions); }
    });
  }

  // ---- a newer page on the site: said on coming back to the map, never reloaded by itself ----
  function updates() {
    const mine = Date.parse(document.lastModified); let asked = Date.now(), told = false;
    const look = async () => {
      if (told || document.hidden || Date.now() - asked < 6e5 || navigator.onLine === false) return;
      asked = Date.now();
      try {
        const r = await fetch(location.pathname, {method: "HEAD", cache: "no-store"}), t = Date.parse(r.headers.get("last-modified"));
        if (!r.ok || !(t > mine + 6e4)) return;
        told = true;
        const n = document.createElement("div"); n.id = "new-note"; n.setAttribute("role", "status");
        n.innerHTML = `<span>There's a newer version of this map.</span><button type="button">Update</button>`;
        n.lastChild.onclick = async () => { n.firstChild.textContent = "Updating…"; await Promise.allSettled([...document.scripts].filter(s => s.src.startsWith(location.origin)).map(s => fetch(s.src, {cache: "reload"}))); location.reload(); };
        ($("#shell-notes") || document.body).appendChild(n);
      } catch (e) { /* no connection: asked again later */ }
    };
    document.addEventListener("visibilitychange", look); setInterval(look, 9e5);
  }

  // ---- the phone's own text size: iPhone's Dynamic Type, Android's font size (where the browser tells) ----
  function textSize() {
    const e = document.createElement("div");
    e.style.cssText = "position:absolute;visibility:hidden;font:-apple-system-body;width:calc(100px * env(preferred-text-scale, 1))"; document.body.appendChild(e);
    const read = () => { const f = CSS.supports("font", "-apple-system-body") && finger.matches ? parseFloat(getComputedStyle(e).fontSize) / 17 : 1, k = Math.min(1.6, Math.max(1, f, e.offsetWidth / 100)); document.body.style.setProperty("--ts", k.toFixed(2)); };
    read(); document.addEventListener("visibilitychange", read);
  }

  function init(map, o) {
    M = map; O = o;
    where(); updates(); textSize();
    // north up again, once two fingers have turned the flat map (the 3D map has its compass)
    const n = document.createElement("button");
    n.type = "button"; n.className = "sh-fab sh-north"; n.hidden = true; n.setAttribute("aria-label", "Turn the map north up"); n.innerHTML = "<span>N</span>";
    n.onclick = () => M.easeTo({bearing: 0, duration: 300}); $("#shell-fabs").appendChild(n);
    const turn = () => { n.hidden = Math.abs(M.getBearing()) < 1; n.firstChild.style.transform = `rotate(${-M.getBearing()}deg)`; };
    M.on("rotate", turn); turn();
    // the filters alone, full screen: Layers with everything else put aside
    const L = $("#layers"), f = document.createElement("div");
    f.className = "sh-ffoot"; f.innerHTML = `<button type="button" class="sh-chip">Clear all</button><button type="button" class="sh-chip on">Show results</button>`;
    f.firstChild.onclick = () => window.streamFilter && streamFilter.clear();
    f.lastChild.onclick = () => { $(".tg", L).click(); if (phone.matches) $("#shell-tabs [data-t=find]").click(); };
    L.appendChild(f);
    new MutationObserver(() => { if (L.classList.contains("min") && L.classList.contains("only-f")) { L.classList.remove("only-f"); $(".ph b", L).textContent = "Layers"; } }).observe(L, {attributes: true, attributeFilter: ["class"]});
    // Find my trout and Big Trout: sheets like the others
    const dress = p => {
      const s = sheet(p, {head: ".h", size: h => { p.style.height = h ? h + "px" : ""; }, most: () => innerHeight - tabsH() - barFoot() - 8, peek: () => 120, at: p.classList.contains("tall") ? "full" : "half"});
      let was = p.classList.contains("tall");
      new MutationObserver(() => { const t = p.classList.contains("tall"); if (t !== was) { was = t; s.set(t ? "full" : "half"); } }).observe(p, {attributes: true, attributeFilter: ["class"]});
    };
    new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(p => /^(ft|bt)$/.test(p.id) && dress(p)))).observe($("#shell-side"), {childList: true});
    // a pinch on a panel must not zoom the page (iPhone); the map has its own
    document.addEventListener("gesturestart", e => { if (!e.target.closest(".maplibregl-canvas-container")) e.preventDefault(); }, {passive: false});
    $("#shell-tabs").addEventListener("click", () => { const b = $("#bt"); if (shown(b)) $(".x", b).click(); }, true);
    // moving the map: the card steps down to its peek, and goes once its creek is well off the screen
    M.on("dragstart", e => { if (phone.matches && e.originalEvent && O.popped() && cardSheet && cardSheet.at !== "peek") cardSheet.set("peek"); });
    M.on("moveend", e => {
      const p = O.popped(); if (!p || !e.originalEvent || !(phone.matches || finger.matches)) return;
      const q = M.project(p.getLngLat()), c = M.getContainer();
      const X = c.clientWidth * .4, Y = c.clientHeight * .4;
      if (q.x < -X || q.y < -Y || q.x > c.clientWidth + X || q.y > c.clientHeight + Y) O.shut(true);
    });
  }

  const CSS_ = `
/* wild, stocked and hidden differ in shape as well as in color */
.rk-pin.rk-blue,.sh-seg .rk-blue,.sh-kp.rk-blue{border-radius:5px}.rk-pin.rk-gold,.sh-seg .rk-gold,.sh-kp.rk-gold{border-radius:50% 50% 50% 2px}
/* the scores: a row each, the name, the label and the number never side by side with another score's */
.shell .sh-scs{flex-direction:column;gap:6px}.shell .sh-sc,.shell .sh-sc:has(em){flex:none;width:100%;height:auto;min-height:48px;padding:6px 14px}
.shell .sh-sc>span{flex:1;min-width:0}.shell .sh-sc>b{flex:none;white-space:nowrap}.shell .sh-sc.none{min-height:44px}.shell .sh-sc.top{margin:2px 0;box-shadow:inset 0 0 0 2px #fff,0 0 0 2px #10231f}
.shell .sh-card .sh-chk{display:flex;align-items:center;justify-content:center;width:100%;height:50px;margin-top:10px;border:2px solid var(--spruce);border-radius:12px;background:var(--gold);color:var(--ink);font-size:17px;font-weight:700;cursor:pointer}
.shell .cr{margin:0}.shell .cr-a{margin-top:8px}.shell .cr :is(.cr-ask,.cr-ok){display:flex;align-items:center;justify-content:center;width:22px;height:22px;color:#fff;font:800 15px/1 system-ui,sans-serif;font-style:normal}
.cr-ask::before{content:"!"}.cr-ok{background:#1f7a34}.cr-ok::before{content:"✓"}
.sh-frow{display:contents}.sh-ffoot,.sh-kb{display:none}
.shell .rk-again{margin:10px 0;min-height:44px}
#new-note{display:flex;align-items:center;gap:8px}#new-note span{flex:1}#new-note button{min-height:44px;border:0;border-radius:22px;background:var(--river);color:#fff;font-weight:600;font-size:16px;padding:0 16px}
.sh-north span{display:block;font:800 20px/1 system-ui,sans-serif;border-top:4px solid var(--red);padding-top:2px}.sh-north[hidden]{display:none}
#sh-pick{position:fixed;inset:0;z-index:19;background:rgba(0,0,0,.32);display:flex;align-items:flex-end;justify-content:center}#sh-pick[hidden]{display:none}
#sh-pick .dbox{background:#fff;color:var(--ink);width:100%;max-width:440px;max-height:80%;overflow-y:auto;box-sizing:border-box;border-radius:16px 16px 0 0;padding:14px 16px calc(12px + env(safe-area-inset-bottom))}
#sh-pick .dhd{font-weight:700;font-size:18px}#sh-pick .dopt{display:block;width:100%;min-height:56px;margin-top:10px;padding:8px 14px 6px;border:1.5px solid var(--spruce);border-radius:12px;background:#fff;color:var(--ink);text-align:left;cursor:pointer}
#sh-pick .dopt b{display:block;font-size:17px;line-height:1.25}#sh-pick .dopt small{font-size:14px;color:var(--soft)}#sh-pick .dno{display:block;width:100%;min-height:48px;margin-top:8px;border:0;background:none;color:var(--ink);font-size:16px}
#sh-dir .dbox{max-height:92%;overflow-y:auto}
/* a finger: pinch zooms the map, so + and - go; nothing here zooms the page */
@media (pointer:coarse){
  html,body.shell{overscroll-behavior:none;touch-action:pan-x pan-y}
  .shell :is(button,a,summary,label,select){touch-action:manipulation}
  .shell :is(.maplibregl-ctrl-zoom-in,.maplibregl-ctrl-zoom-out,.maplibregl-ctrl-fullscreen,.chatl){display:none!important}
  .shell .maplibregl-ctrl-group:has(.maplibregl-ctrl-fullscreen){display:none}
  .shell .rk-m{padding:7px}.shell .sft button{pointer-events:none}.shell .ssx{width:44px}.shell #shell-search .ssb input{height:44px}
  .shell .prop-b.sm{min-height:44px;font-size:16px;padding:6px 14px}.shell .prop-ask summary{min-height:44px;display:flex;align-items:center}
  .shell .sh-pop :is(.gfav,.lkb,.rts){min-height:44px}.shell .maplibregl-ctrl-attrib-button{width:44px;height:44px;background-position:center;background-repeat:no-repeat;top:0;right:0}
  .shell .maplibregl-ctrl-attrib.maplibregl-compact{min-height:44px;min-width:44px;box-sizing:border-box;background-color:transparent}.shell .maplibregl-ctrl-attrib.maplibregl-compact-show{background:#fff;padding-right:46px;max-width:min(420px,calc(100vw - 30px));max-height:40vh;overflow:auto}
}
.shell .maplibregl-ctrl-scale{font-size:13px;font-weight:600;color:var(--ink)}.shell .maplibregl-ctrl-attrib-inner{font-size:13px}.shell .bsw{font-size:13px!important}
/* bigger text on the phone: the panels' words grow with it, the map's own buttons stay */
.shell :is(.sh-pop .pp,.rk,.sv,#layers .pb,#shell-menu .sh-mi,#ft .b,#bt .b,.ssr,#sh-pick .dbox,#sh-dir .dbox){zoom:var(--ts,1)}

@media (max-width:640px){
  .shell #map{position:fixed;inset:0;height:auto;width:auto}
  .shell #shell-side,.shell #shell-menu{overscroll-behavior:contain}
  .shell #shell-top{left:calc(10px + env(safe-area-inset-left));right:calc(10px + env(safe-area-inset-right))}
  .shell #shell-fabs{right:calc(10px + env(safe-area-inset-right));top:calc(var(--top) + 62px + var(--strip,0px))}.shell #shell-notes{top:calc(var(--top) + 58px + var(--strip,0px));right:76px}
  .shell #shell-toast{width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;font-size:16px;top:calc(var(--top) + 60px + var(--strip,0px));box-shadow:0 2px 12px rgba(0,0,0,.4)}
  .shell #shell-fabs :is(.sh-fab,.maplibregl-ctrl-group){width:52px;height:52px;border-radius:26px!important}.shell #shell-fabs :is(.maplibregl-ctrl-group button,.bsw){width:52px;height:52px}
  .shell #shell-fabs .maplibregl-ctrl-group:has(.bsw){width:64px;margin-right:-6px!important;border-radius:16px!important}.shell #shell-fabs .bsw{width:64px}.shell #shell-fabs .maplibregl-ctrl-group:has(.chatl){display:none}.shell .sh-north{background:#fff;color:var(--ink)}
  .shell #shell-tabs{padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)}
  .shell #net-note{bottom:auto;top:calc(var(--top) + 62px + var(--strip,0px))}
  .shell .sh-grab{height:26px;touch-action:none}.shell .sh-grab::before{width:44px;background:#8a979d}
  .shell :is(.sh-hd,.sh-pop .pp > b,#ft .h,#bt .h){touch-action:none}
  /* what is filtered, in two lines; not over a card's map */
  .shell .sfnote .sfnt{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}.shell .sfnote .sfnt br{display:none}.shell .sfnote .sfx{width:44px;height:44px}.shell:has(.sh-pop) .sfnote{display:none}
  .shell #net-note{left:10px;transform:none;max-width:calc(100% - 92px);flex-wrap:wrap;gap:6px}.shell #net-note span{flex:1 1 150px}
  .prop-letter .prop-row{position:sticky;bottom:0;background:#fff;padding:8px 0}
  /* the whole screen's sheet: nothing floats over it */
  .shell:has(.sh-pop[data-at=full],#shell-home.full) #shell-fabs,.shell:has(.sh-pop) #zoom-label{display:none}
  /* the sheet: filters in one row that swipes, then the list, then the key */
  .shell #shell-home{max-height:none;padding-bottom:0}.shell #shell-home.open{height:auto}
  .shell #shell-home .sh-frow{display:flex;flex:none;align-items:center;gap:8px;margin:0 -14px;padding:3px 14px 7px;overflow-x:auto;overscroll-behavior:contain;scrollbar-width:none;touch-action:pan-x}
  .sh-frow::-webkit-scrollbar{display:none}.shell .sh-frow>*{flex:none}
  .shell #shell-home .sh-frow .sh-quick,.shell #shell-home:not(.open):not(.drag) .sh-frow .sh-quick{display:contents}.shell .sh-quick>*{order:3}.shell .sh-quick .sh-fbtn{order:1}.shell .sh-quick :is(.sh-fp,.sh-fclr){order:2}.shell .sh-quick select.sh-chip{font-size:16px}
  .shell .sh-frow .sh-seg{order:4}.shell .sh-frow .sh-seg button{min-width:48px;padding:3px 12px 0}
  .shell #shell-home .sh-frow #ft-open,.shell #shell-home:not(.open) .sh-frow #ft-open{display:block;order:0;width:auto;min-height:44px;margin:0;font-size:16px}
  .shell #shell-home .sh-frow #bt-open,.shell #shell-home:not(.open) .sh-frow #bt-open{display:block;order:5;width:auto;margin:0}
  .shell.sh-saved .sh-frow{display:none!important}
  .shell #shell-home .sh-body{flex:1;padding-bottom:14px;overscroll-behavior:contain}
  .shell .rk{display:flex;flex-direction:column}.shell .rk-hd{order:9;margin-top:10px}.shell .sv .rk-hd{margin-top:0}
  .shell .rk .rk-r{min-height:56px;padding:5px 0;gap:10px}.shell .rk .rk-r b{line-height:1.2}.shell .rk .rk-r small{line-height:1.25}
  .shell #shell-home:not(.full) .rk .rk-r small~small{display:none}.shell .rk .rk-r .rk-s{font-size:20px;border-bottom-width:5px}
  .shell #shell-home:not(.open) .sh-more{flex-wrap:nowrap;min-height:44px;padding:0 0 4px}.shell #shell-home .sh-more{flex:none;width:100%}
  .shell #shell-home:not(.open) .sh-more>span:first-child{font-size:14px;line-height:1.2}.shell #shell-home:not(.open) .sh-kl{display:none}
  .shell #shell-home:not(.open) .sh-kb:not([hidden]){display:block;flex:none;min-height:44px;margin-bottom:4px;border:0;background:none;color:var(--river);font-size:16px;font-weight:600;text-align:left;padding:0}
  /* cards */
  .shell .sh-pop .maplibregl-popup-content{max-height:none!important;height:var(--pop-h,50vh);overscroll-behavior:contain;padding-bottom:18px}
  /* (a block, not a flex box: Safari puts a flex box under the floating close button) */
  .shell .sh-pop .sh-grab{z-index:1;display:block}.shell .sh-pop .sh-grab::before{position:absolute;left:50%;top:10px;margin-left:-22px}.shell .sh-pop .maplibregl-popup-close-button{z-index:3;margin:6px -6px 0 4px}
  .shell .sh-card .sh-name{padding-right:0}
  .shell .sh-pop[data-at=peek] :is(.sh-hd .dw,.sh-rank,.sh-sc.none,.sw>.sw-r~.sw-r,.sw~.sw){display:none}
  .shell .sh-pop[data-at=peek] .maplibregl-popup-content{overflow:hidden}
  /* Layers, and the filters alone: the whole screen, a switch each */
  .shell #layers:not(.min){background:#fff;opacity:1;inset:0;height:auto;max-height:none;border-radius:0;z-index:13;padding:calc(var(--top) - 4px) calc(14px + env(safe-area-inset-right)) 0 calc(14px + env(safe-area-inset-left))}
  .shell #layers .pb{flex:1;display:flex;flex-direction:column;overscroll-behavior:contain;padding-bottom:calc(20px + env(safe-area-inset-bottom))}.shell #layers .pb>*{flex:none}
  .shell #layers .pb>[data-g=land]{order:1}.shell #layers .pb>[data-g=access]{order:2}.shell #layers .pb>[data-g=fish]{order:3}.shell #layers .pb>[data-g=water]{order:4}.shell #layers .pb>details.sh-grp{order:5}.shell #layers .pb>[data-g=names]{order:6}.shell #layers .pb>details.sh-grp~details.sh-grp{order:7}
  .shell #layers:not(.min) .tg{width:auto;height:44px;padding:0 18px;font-size:0;background:var(--spruce);color:#fff}.shell #layers:not(.min) .tg::before{content:"Done";font-size:16px;font-weight:700}
  .shell #layers label.li{gap:10px;min-height:52px!important;flex-wrap:nowrap}.shell #layers label.li>span:last-of-type{flex:1;min-width:0}
  .shell #layers label.li input[type=checkbox]{order:9;-webkit-appearance:none;appearance:none;position:relative;width:54px;height:32px;margin:0 2px;border:2px solid #56676a;border-radius:16px;background:#fff;cursor:pointer}
  .shell #layers label.li input[type=checkbox]::before{content:"";position:absolute;left:4px;top:4px;width:20px;height:20px;border-radius:50%;background:#56676a;transition:transform .12s}
  .shell #layers label.li input[type=checkbox]:checked{background:var(--spruce);border-color:var(--spruce)}.shell #layers label.li input[type=checkbox]:checked::before{background:#fff;transform:translateX(22px)}
  .shell #layers label.li input[type=checkbox]:indeterminate::before{transform:translateX(11px);background:var(--river)}
  .shell #layers label.li input[type=radio]{width:26px;height:26px}
  .shell #layers.only-f .pb>:not([data-g=fish]),.shell #layers.only-f [data-g=fish]>:not(.sh-filter),.shell #layers.only-f .sh-filter>summary{display:none}
  .shell #layers.only-f :is(.sh-grp,.sh-grp .sh-grp){background:none;padding:0;margin:0}.shell #layers.only-f .sf .sfg{flex-wrap:wrap}.shell #layers.only-f .sf .sfl{margin-top:8px}
  .shell #layers.only-f:not(.min) .sh-ffoot{display:flex;flex:none;gap:10px;margin:0 -14px;padding:10px 14px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #cfd8c0;background:#fff}.shell .sh-ffoot .sh-chip{flex:1;justify-content:center;min-height:50px;border-radius:25px}
  .shell #shell-menu{padding-top:calc(var(--top) + 6px);padding-left:calc(16px + env(safe-area-inset-left))}.shell #shell-menu .sh-x{top:var(--top)}
  /* Find my trout, Big Trout: over the tabs, not under them */
  .shell :is(#ft,#ft.tall,.ft-log #ft,#bt){bottom:var(--tabs);height:50vh;max-height:none}.shell.ft-log #ft{bottom:var(--tabs)}
  .shell:is(.ft-on,.bt-on) #shell-tabs{visibility:visible!important}.shell :is(#ft,#bt) .h{position:relative;padding-top:20px}
  .shell :is(#ft,#bt) .h::before{content:"";position:absolute;left:50%;top:8px;width:44px;height:5px;margin-left:-22px;border-radius:3px;background:#8a979d}.shell :is(#ft,#bt) .b{flex:1;overscroll-behavior:contain;padding-bottom:16px}
}
@media (max-width:640px) and (max-height:620px){
  .shell #shell-fabs{top:calc(var(--top) + 56px + var(--strip,0px));gap:5px}.shell #shell-fabs :is(.sh-fab,.maplibregl-ctrl-group,.maplibregl-ctrl-group button,.bsw){height:46px}
}
/* a phone held sideways: the search, the sheet and the tabs in a column at the left, the map and its buttons beside it */
@media ${SIDE}{
  body.shell{--col:min(360px,52vw);--tabs:calc(50px + env(safe-area-inset-bottom));--lx:calc(8px + env(safe-area-inset-left))}
  .shell #shell-top{left:var(--lx);right:auto;width:var(--col);box-sizing:border-box;height:46px}
  .shell :is(#shell-home,#ft,#bt,.maplibregl-popup.sh-pop){left:var(--lx);right:auto;width:var(--col);box-sizing:border-box}
  .shell #shell-results{left:var(--lx);right:auto;width:var(--col)}
  .shell #shell-tabs{left:0;right:auto;width:calc(var(--lx) + var(--col));padding-right:0}.shell #shell-tabs button{flex-direction:row;gap:5px}
  .shell #shell-notes{left:calc(var(--lx) + var(--col) + 10px);top:34px;right:72px}.shell #net-note{left:calc(var(--lx) + var(--col) + 10px);transform:none;top:34px;max-width:calc(100% - var(--lx) - var(--col) - 84px)}
  .shell #shell-fabs{top:calc(env(safe-area-inset-top) + 28px)}.shell #shell-hint{left:auto;right:76px;transform:none;bottom:20px;max-width:240px}.shell #shell-hint::after{display:none}
  .shell .maplibregl-ctrl-bottom-right,.shell .maplibregl-ctrl-bottom-left{bottom:0}.shell .maplibregl-ctrl-bottom-left,.shell #zoom-label{left:calc(var(--lx) + var(--col) + 6px)}.shell #zoom-label{bottom:12px}
  .shell #shell-toast{left:calc((100% + var(--lx) + var(--col)) / 2);top:40px}
  .shell #layers:not(.min){padding-top:26px}
  #test-site-bar{left:calc((100% + var(--lx) + var(--col)) / 2)!important}
}
@media (min-width:641px){
  /* the SANDBOX tag: at the map's foot, clear of the search, the card and the buttons */
  #test-site-bar{top:auto!important;bottom:0!important;left:calc(50% + 200px)!important;border-radius:7px 7px 0 0!important}
}
@media (min-width:641px) and (min-height:501px) and (max-width:1000px){
  /* a tablet: a card lies over the panel, not over the map */
  .shell .maplibregl-popup.sh-pop{left:0;top:72px;bottom:60px;width:320px;z-index:7}.shell .sh-pop .maplibregl-popup-content{height:100%!important;max-height:none!important;border-radius:0;box-shadow:none}
  #test-site-bar{left:calc(50% + 160px)!important}
}`;
  // its styles come after the shell's own, so they stand over them
  const css = () => { if ($("#phone-css")) return; const s = document.createElement("style"); s.id = "phone-css"; s.textContent = media(CSS_).replaceAll("env(safe-area-inset-left)", "env(safe-area-inset-left, 0px)").replaceAll("env(safe-area-inset-right)", "env(safe-area-inset-right, 0px)"); document.head.appendChild(s); };
  window.phoneMap = {is: () => phone.matches, side: () => side.matches, finger: () => finger.matches, media, css, sheet, popSheet, half, clear, pad, choose, arm, init, barFoot, tabsH,
    // the address that came back with Back: not a link to follow
    quiet: () => Date.now() - quiet < 400};
})();
