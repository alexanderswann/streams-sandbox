// The one state of the Lexington maps (Andrew, 2026-12-28): what is open, what is chosen, what is filtered. The panel, the
// map, the list and the address all read it, and change it only through setState:
//   mapUI.state          {panel, mode, fish, type, stream, drive, access, sort, selected, filters}
//   mapUI.setState(c)    any of those. What was pressed shows at once: "ui-state" on document, before this returns. The map
//                        and the list follow in the next frame, once ("streamfilter"); a newer press drops an older one's work
// The filters live in streamFilter (map_filter.js in the page), which is the only thing that turns them into a map filter;
// fish, type, stream, drive and access here are names for its fields, so nothing is kept twice.
(function () {
  "use strict";
  const own = {panel: "results", sort: "best", selected: null};
  // the filter's field behind each name, and how to set it
  const VIA = {fish: v => ({sp: v, kd: "", rec: false}), type: v => ({kind: v}), stream: v => ({ty: v}), drive: v => ({dr: +v || 0}), access: v => ({pa: v ? 1 : 0})},
    KEY = {fish: "sp", type: "kind", stream: "ty", drive: "dr", access: "pa"};
  // a change in the names above -> [the page's own, the filter's]
  function split(c) {
    const a = {}, f = {};
    Object.entries(c).forEach(([k, v]) => { if (k === "filters") Object.assign(f, v); else if (VIA[k]) Object.assign(f, VIA[k](v)); else if (k in own) a[k] = v; else if (k !== "mode") throw new Error("no such state: " + k); });
    return [a, f];
  }
  if (typeof document === "undefined") { module.exports = {split}; return; }
  const filters = () => window.streamFilter ? streamFilter.state() : {};
  const state = {get mode() { return mapAct.mode; }, get filters() { return filters(); }};
  Object.keys(own).forEach(k => Object.defineProperty(state, k, {get: () => own[k], enumerable: true}));
  Object.keys(KEY).forEach(k => Object.defineProperty(state, k, {get: () => filters()[KEY[k]], enumerable: true}));
  function setState(c) {
    const [a, f] = split(c), was = own.panel;
    Object.assign(own, a);
    if (c.mode) mapAct.set(c.mode);
    if (Object.keys(f).length) streamFilter.update(f);      // (says "ui-state" itself)
    else document.dispatchEvent(new CustomEvent("ui-state", {detail: {was}}));
  }
  window.mapUI = {state, setState};
})();
