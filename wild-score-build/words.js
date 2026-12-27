// The card's words for one stretch, all from that stretch's own numbers.
const LABEL={confirmed:"Confirmed wild trout",likely:"Likely",possible:"Possible",unlikely:"Unlikely",nodata:"Not enough data",lake:"Lake"};
module.exports=(r,R,K)=>{
 const nm=x=>x.n?(/^(North|South|East|West|Middle|Left|Right)\b.*\b(Fork|Branch|Prong)\b|River/.test(x.n)?"the ":"")+x.n.replace(/ \(side channel\)/,""):"an unnamed creek";
 const mi=d=>d<.1?"under 0.1 mi":d.toFixed(1)+" mi",cfs=v=>v>=10?String(Math.round(v)):v>=1?v.toFixed(1):v.toFixed(2),deg=Math.round(r.T)+" °F";
 const B=r.B,t=B?B.raw.t:null,f=B?B.raw.f:null,seen=(r.ev||[]).find(e=>e.k==="sight");
 const src=r.Tsrc==="measured"?`measured on ${r.Td} summer days, latest ${r.Tyr}`:r.Tsrc==="measured nearby"?"measured nearby on the same creek":/gauge/.test(r.Tsrc)?(r.Tsrc==="gauge"?"measured by a USGS gauge":"from USGS gauges nearby"):"estimated";
 const pm="± "+Math.max(1,Math.round(r.err))+" °F",warmT=`about ${deg} in summer`,flow=r.dry==null?"":`${cfs(r.dry)} cfs in a drought`;
 const rv=r.recv&&r.recv.r,into=rv?(rv.lake?"a lake":r.warmDown?(rv.smb?"a smallmouth river":"warm water"):""):"";
 const rec=!r.top?(seen?seen.w:"no wild trout survey or listing found"):r.top.w;
 const barW=b=>`${b.w}${b.k==="complete"?" (complete barrier)":b.k==="partial"?" (partial barrier)":" (barrier not assessed)"}`;
 const c=r.near&&r.near.conf,far=r.near&&r.near.beyond,src2=c?R[c.to]:null;
 const list=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+(a.length>2?",":"")+" and "+a.at(-1);
 let why="";
 if(r.lab==="lake")why="This stretch lies in a lake or reservoir, so it has no wild trout stream score.";
 else if(r.lab==="confirmed")why=`Confirmed: ${r.top.w}. Water ${warmT}${flow?`, ${flow}`:""}.`+(t<.35?" That is warm for trout, so they may gather in colder spots.":"");
 else if(r.lab==="likely")why=`Likely: ${warmT}, ${flow}, and ${r.pC>=K.labels.likely_connection&&c?`open to wild trout water ${mi(c.mi)} away`:"fed by measured cold springs"}. Not confirmed by a survey.`;
 else if(r.lab==="unlikely"){const a=[];if(f!=null&&f<.5)a.push(`low summer flow (${flow})`);if(t!=null&&t<.5)a.push(warmT);if(!a.length&&B)a.push(warmT,flow);if(into)a.push("drains to "+into);if(r.stk)a.push("only stocked trout on record");else if(!r.top||r.top.l==="d")a.push(rec);why="Unlikely: "+list(a)+"."}
 else if(r.lab==="possible"){const g=[],b=[];(t>=.6?g:b).push(warmT);if(f!=null)(f>=.6?g:b).push(flow);if(r.pC>=K.labels.likely_connection&&c)g.push(`wild trout water ${mi(c.mi)} away`);else if(r.cinS>=.1&&r.cinw!=null)g.push(R[r.cinw].Tsrc==="estimate"?"cooler water estimated upstream":"cold water measured upstream");if(r.top&&r.top.l==="c")g.push(r.top.w);if(r.stk)b.push("only stocked trout on record");else if(!r.top||r.top.l>"c")b.push(rec);if(r.none)b.push(`a ${r.none} survey found no trout`);if(into)b.push("drains to "+into);why="Possible: "+list(g)+(g.length&&b.length?", but ":"")+list(b)+"."}
 else why=B&&r.dry!=null?`Not enough data: ${r.typical?"its flow is a guess from other creeks":warmT+" is too close to the limit to call"}, and ${rec}.`:`Not enough data: no flow estimate here, and ${rec}.`;
 let lim="";if(B&&r.lab!=="lake"){const T=`${t<.35?"Warm water":t<.6?"Water near the limit":"Summer water"}: about ${deg}, ${pm} (${src}). ${B.s[0].toUpperCase()+B.s.slice(1)} trout need a summer average under about ${Math.round(Math.min(K.temperature.summer_mean_limit_F[B.s],K.temperature.weekly_mean_limit_F[B.s]-K.temperature.weekly_above_summer_F))} °F`;
  const Fw=f==null?"Flow: no estimate":`${f<.35?"Low flow":f<.6?"Flow is marginal":"Flow"}: ${flow}, ${r.low!=null?cfs(r.low)+" cfs in a normal late summer":""}${f!=null&&f<.6&&r.T>K.flow.warm_from_F+1?", too little for water this warm":""}`;lim=Math.min(t,f??1)>=.6?`None clear: water about ${deg}, ${pm} (${src})${flow?`, and ${flow}`:""}`:f!=null&&f<t?Fw+(t<.6?`. ${T}`:""):T+(f!=null&&f<.6?`. ${Fw}`:"")}
 const con=[];if(r.lab!=="lake"){if(rv)con.push(`Flows into ${nm(rv)} in ${mi(r.recv.d)} (${{confirmed:"wild trout water",cold:"cold water",stocked:r.warmDown?"stocked, warm in summer":"stocked",warm:rv.smb?"warm, smallmouth water":"warm water",lake:"a lake",unknown:"trout use unknown"}[rv.cls]})`);
  if(!rv)con.push("No bigger named water within 15 mi downstream");
  if(!r.conf){if(c)con.push(`Nearest confirmed wild trout: ${src2.n&&src2.n===r.n?"farther along this creek":nm(src2)}, ${mi(c.mi)} by water, ${c.bar.length?"past "+list(c.bar.slice(0,3).map(barW)):"no known barrier"}`);
   else if(far)con.push(`Wild trout in ${nm(R[far.to])}, ${mi(far.mi)} by water, can't get here past ${barW(far.bar.find(b=>b.k==="complete"))}`);else con.push(`No confirmed wild trout water within ${K.connection.max_miles} mi by water`)}
  if(r.guard)con.push(`${r.guard.w} ${mi(r.guard.d)} down keeps other fish out, which can protect the trout here`)}
 const ref=r.ref?`Possible seasonal or cold-water refuge: about ${Math.round(R[r.ref.to].T-r.T)} °F colder in summer than ${nm(R[r.ref.to])}, ${mi(r.ref.mi)} away. That is not a year-round population.`:r.stk&&!r.conf?"Stocked fish in the cooler months. Stocking is no sign of wild trout.":"";
 return{label:LABEL[r.lab],why:why.replace(/\s+/g," "),lim,con:con.join(". ")+(con.length?".":""),ref,rec:seen&&seen.why&&(!r.top||r.top.l>"c")?`${seen.w[0].toUpperCase()+seen.w.slice(1)} (${seen.why})`:""}};
module.exports.LABEL=LABEL;
