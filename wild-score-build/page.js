// The page side of the new wild score: small edits to both Lexington maps. Usage: node page.js <docs/lexington_va>
const fs=require("fs");
for(const f of["stream_map.html","stream_map_3d.html"]){const F=process.argv[2]+"/"+f;let s=fs.readFileSync(F,"utf8");const crlf=s.includes("\r\n");if(crlf)s=s.replaceAll("\r\n","\n");
 const rep=(a,b)=>{if(s.split(a).length!==2)throw f+": "+(s.split(a).length-1)+"x "+a.slice(0,80);s=s.replace(a,()=>b)};
 // the breakdown: limits, connection and evidence multiply the habitat points
 const a=s.indexOf("  function table(p, r) {"),b=s.indexOf("  // ---- the stocked-trout score (stocked.py)");
 if(a<0||b<a)throw f+": table";
 s=s.slice(0,a)+`  // the final label beside every wild score (wl, one letter: wild-score-build/apply.js)
  const WL = {c: "Confirmed wild trout", l: "Likely", p: "Possible", u: "Unlikely", n: "Not enough data"};
  window.wildLabel = p => WL[p && p.wl] || "";
  // wb -> the breakdown: species, limit used, temperature and flow chances, connection, habitat (0-100) and its factor,
  // evidence, the no-trout survey's factor, the score before rounding and caps
  function table(p, r) {
    const [sp, lim, t, fl, con, hab, hf, ev, nt, x] = p.wb.split(" "), pc = v => Math.round(100 * v) + "%";
    const row = (a, b, c, cls) => \`<tr\${cls ? \` class="\${cls}"\` : ""}><td>\${a}</td><td>\${b}</td><td>\${c}</td></tr>\`;
    const low = Math.min(+t, fl === "-" ? 1 : +fl);
    const mult = [["Limit", \`the weaker of summer water \${pc(t)} and low flow \${fl === "-" ? "(no estimate)" : pc(fl)}, for \${sp} trout\` +
                   (+lim > low + 0.005 ? "; raised because trout are on record here" : ""), lim],
                  ["Connection", "to wild trout or cold water", con],
                  ["Habitat", \`\${hab} of 100: size, shade, slope, gradient, remoteness\`, hf]];
    if (+ev !== 1) mult.push(["Evidence", "surveys and state listings", ev]);
    if (+nt !== 1) mult.push(["No-trout survey", "a survey here found no trout", nt]);
    if (r.B !== 1) mult.push(["Fire", "a fire since 2016 (see Fire)", r.B]);
    if (r.H !== 1) mult.push(["Heat", "desert heat gate (see Heat)", r.H]);
    if (r.Ch !== 1) mult.push(["Channel", r.chWhy === "nhd" ? "a built channel: NHD maps it as a canal or concrete flood channel"
      : r.chWhy === "buried" ? "buried under the city's streets (culvert or tunnel)" : "a built channel, by its name", r.Ch]);
    if (r.Ac !== 1) mult.push(["Acid water", "measured too acid for trout (pH under 5; see Flags)", r.Ac]);
    const held = Math.round(Math.min(+x, 100)) > +p.fs ? +x > 100 ? ", capped at 100" : \`, held at \${p.fs} while "\${window.wildLabel(p)}"\` : "";
    return \`<div class="fsh">How the wild \${esc(p.fs)} is made</div><table>\${mult.map(([a, b, v]) => row(a, esc(b), times(+(+v).toFixed(2)).replace(" ", "\u00a0"))).join("")}\` +
      row("Score", \`100 \${mult.map(m => times(+(+m[2]).toFixed(2))).join(" ")} = \${x}\${held}\`, \`<b>\${esc(p.fs)}</b>\`, "fsf") + "</table>";
  }

`+s.slice(b);
 rep('const head = `<b class="fsn">${esc(p.fs)}</b>${p.rk','const head = `<b class="fsn">${esc(p.fs ?? "No data")}</b> · ${window.wildLabel(p)}${p.rk');
 rep('    const r = fsParts(p);\n    if (!r) return `<tr class="fwr">','    const r = p.wb ? fsParts(p) : null;\n    if (!r) return `<tr class="fwr">');
 // search and the ranked list
 rep('return e[2].replace(/fish score (\\d+)/, (_, w) => `best wild ${w}` +','return e[2].replace(/fish score (\\d+ \\([^)]*\\))/, (_, w) => `best wild ${w}` +');
 rep('    const stockOf = e =>','    const labelOf = e => (/fish score \\d+ \\(([^)]+)\\)/.exec(e[2]) || [0, ""])[1];\n    const stockOf = e =>');
 rep('      E.forEach((e, i) => {\n        if (e[0] !== "s") return;\n        const w = wildOf(e), s = stockOf(e), v = k === "s" ? s : k === "b" ? Math.max(w, s) : w, r = recordOf(i, E.length);\n',`      // the wild lists (Proven, Best trout 75+) go by the wild score; well stocked creeks have a list of their own
      const own = kind === "stocked", wild = kind === "proven" || k === "b" && F && streamFilter.state().fish >= 75;
      E.forEach((e, i) => {
        if (e[0] !== "s") return;
        const w = wildOf(e), s = stockOf(e), v = own ? s >= 75 ? s : 0 : wild ? w : k === "s" ? s : k === "b" ? Math.max(w, s) : w, r0 = recordOf(i, E.length), lab = labelOf(e);
        // e[8]: the creek's best evidence of wild trout, a to e. One sighting (d) is no record; a stocked creek has stocked trout
        const wildRec = /[abc]/.test(e[8]), r = wildRec || s ? r0 : "", proven = lab !== "Unlikely" && wildRec;
        if (own) e = atStock(e);
`);
 rep('streamFilter.pass(idx[e[6]].properties)','streamFilter.pass(idx[e[6]].properties, own)');
 rep('b: "trout score, the better of wild and stocked"}[k];','b: "trout score, the better of wild and stocked"}[own ? "s" : wild ? "" : k];');
 rep('by the map\'s current ${by}. ','by ${own || wild ? "" : "the map\'s current "}${by}. ');
 rep('No ${kind === "proven" ? "proven " : ""}creek here','No ${kind === "proven" ? "proven " : own ? "well stocked " : ""}creek here');
 // Stocked: the button, its pin, and the creek opened at its best stocked stretch (e[9] in names.js)
 rep('["proven", "Proven", "red"], ["hidden"','["proven", "Proven", "red"], ["stocked", "Stocked", "blue"], ["hidden"');
 rep('/* All, Proven, Hidden */','/* All, Proven, Stocked, Hidden */');
 rep('.rk-gold{','.rk-blue{background:var(--river);border:3px solid #fff;box-shadow:0 0 0 1.5px var(--river);color:#fff}\n.sh-seg{gap:0}.sh-seg button{flex:auto;gap:5px;font-size:15px}\n.rk-gold{');
 rep('    const words = r => { const m = [...r.matchAll','    const atStock = e => e[9] ? Object.assign([...e], {3: e[9][1], 4: e[9][2], 6: e[9][3]}) : e;\n    const words = r => { const m = [...r.matchAll');
 rep('streamSearch.show(i); };','streamSearch.show(i, kind === "stocked" && E[i][9]); };');
 rep('const show = i => load()','const show = (i, at) => load()');
 rep('hits = [i]; inp.value = E[i][1]; choose(0);','hits = [i]; inp.value = E[i][1]; choose(0, true, at);');
 rep('function choose(j, move = true) {','function choose(j, move = true, at = null) {');
 rep('const e = hits[j] < 0 ? coords(inp.value) : E[hits[j]];','const e0 = hits[j] < 0 ? coords(inp.value) : E[hits[j]], e = at ? Object.assign([...e0], {3: at[1], 4: at[2], 6: at[3]}) : e0;');
 rep('kind = b.dataset.k; ','kind = b.dataset.k; if (kind === "stocked" && window.streamFilter && streamFilter.state().fish) streamFilter.update({fish: 0}); ');
 rep('(kind === "proven" && !r)','(kind === "proven" && !proven)');
 rep('xs.push({e, i, w, s, v, r, t:','xs.push({e, i, w, s, v, r, lab, one: !!r0 && !r, rec: wildRec || !!r, t:');
 s=s.replaceAll('rk-pin ${x.r ? "rk-red"','rk-pin ${own ? "rk-blue" : x.rec ? "rk-red"');
 rep('${kind === "proven" ? "Proven means a survey, stocking or sighting names trout there. It doesn\'t mean big fish."','${own ? "Well stocked: the state stocks trout there, and the stocked score is 75 or more. It says nothing about wild trout." : kind === "proven" ? "Proven means a survey, state listing or repeated sightings show wild trout there. It doesn\'t mean big fish. Stocked creeks have their own list."');
 rep('${x.w ? "Wild " + x.w : "No wild score"} ·','${x.w || x.lab ? "Wild " + x.w + " · " + x.lab : "No wild score"} ·');
 rep('"On record: " + words(x.r) : "No trout record on this map"','"On record: " + words(x.r) : x.rec ? "Surveyed, listed or mapped as wild trout water" : x.one ? "Only an unconfirmed sighting" : "No trout record on this map"');
 // Best trout 75+ goes by the wild score where the map shows the better of the two (well stocked creeks: the Stocked list)
 rep('  const pass = p => (!st.fish || (scoreOf(p) !== null && scoreOf(p) >= st.fish)) &&','  const fishKey = () => st.score === "b" && st.fish >= 75 ? "" : st.score;\n  const pass = (p, anyScore) => (anyScore === true || !st.fish || (fishKey() === "" ? +p.fs >= st.fish : scoreOf(p) !== null && scoreOf(p) >= st.fish)) &&');
 rep('...(st.fish ? [[">=", scoreExpr(), st.fish]] : []),','...(st.fish ? [[">=", scoreExpr(fishKey()), st.fish]] : []),');
 rep('const words = () => [st.fish ? `${SCORES[st.score]} ','const words = () => [st.fish ? `${SCORES[fishKey()]} ');
 rep('${SCORES[st.score][0].toUpperCase() + SCORES[st.score].slice(1)} ${st.fish}+','${SCORES[fishKey()][0].toUpperCase() + SCORES[fishKey()].slice(1)} ${st.fish}+');
 rep('· ${esc(p.fl)} · wild ${p.fs}` +','· ${esc(p.fl)} · wild ${p.fs ?? "no data"}${p.wl && p.wl !== "k" ? ` (${wildLabel(p)})` : ""}` +');
 // the card: the label in the badge, then why, the limiting factor and what it connects to
 rep('const badge = (k, t, v, none, top) =>','const lab = window.wildLabel ? wildLabel(p) : "";\n    const badge = (k, t, v, none, top) =>');
 rep('${v === null ? none : v + " of 100"}${top','${v === null ? none : v + " of 100"}${k === "w" && lab ? ", " + lab : ""}${top');
 rep('`<span>${t}${top ? "<i>▲ higher</i>" : ""}</span>','`<span>${t}${top ? "<i>▲ higher</i>" : ""}${k === "w" && lab && v !== null ? `<em>${lab}</em>` : ""}</span>');
 rep('    const parts = [hd, scs];\n',`    const parts = [hd, scs];
    if (p.wy) parts.push(make("div", "sh-wy", \`<p>\${esc(p.wy)}</p>\` + [["Limiting factor", p.wlim], ["Connected to", p.wcon], ["Seasonal use", p.wref], ["Sighting", p.wrec]]
      .filter(x => x[1]).map(([a, b]) => \`<div><b>\${a}</b>\${esc(b)}</div>\`).join("")));
`);
 rep('.sh-sc:disabled{cursor:default}','.sh-sc em{display:block;font:600 13px/1.15 system-ui,sans-serif;margin-top:2px}.shell .sh-sc{gap:8px}.shell .sh-sc:has(em){height:auto;min-height:60px;padding:7px 12px}\n.sh-wy{margin-top:10px;font-size:16px;line-height:1.4}.sh-wy p{margin:0 0 6px}.sh-wy div{margin-top:4px}.sh-wy div b{display:block;font-size:14px;color:#495057}\n.sh-sc:disabled{cursor:default}');
 fs.writeFileSync(F,crlf?s.replaceAll("\n","\r\n"):s);console.log(f,"ok")}
// the profile page: the label beside its best score
{const F=process.argv[2]+"/profiles.html";let s=fs.readFileSync(F,"utf8");const crlf=s.includes("\r\n");if(crlf)s=s.replaceAll("\r\n","\n");const rep=(a,b)=>{if(s.split(a).length!==2)throw"profiles: "+a.slice(0,80);s=s.replace(a,()=>b)};
 rep("into: e.in || null,","into: e.in || null, wl: ({c: \"Confirmed wild trout\", l: \"Likely wild trout\", p: \"Possible wild trout\", u: \"Unlikely wild trout\", n: \"Not enough data on wild trout\"})[e.wl] || \"\",");
 rep('<div class="sb">${esc(sub(p))}</div>','<div class="sb">${p.wl ? p.wl + " · " : ""}${esc(sub(p))}</div>');
 rep("· best fish score ${p.best}</div>","· best fish score ${p.best}${p.wl ? \", \" + p.wl : \"\"}</div>");fs.writeFileSync(F,crlf?s.replaceAll("\n","\r\n"):s);console.log("profiles ok")}
