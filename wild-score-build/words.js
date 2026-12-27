// The card's words for one stretch, all from that stretch's own numbers: the shared facts, then one row for each species.
const LABEL={confirmed:"Confirmed",mixed:"Mixed or origin unknown",likely:"Likely",possible:"Possible",unlikely:"Unlikely",nodata:"Not enough data",lake:"Lake"};
const CODE={confirmed:"c",mixed:"m",likely:"l",possible:"p",unlikely:"u",nodata:"n",lake:"k"},KEY={brook:"B",brown:"N",rainbow:"R"};
module.exports=(r,R,K)=>{
 const nm=x=>x.n?(/^(North|South|East|West|Middle|Left|Right)\b.*\b(Fork|Branch|Prong)\b|River/.test(x.n)?"the ":"")+x.n.replace(/ \(side channel\)/,""):"an unnamed creek";
 const mi=d=>d<.1?"under 0.1 mi":d.toFixed(1)+" mi",cfs=v=>v>=10?String(Math.round(v)):v>=1?v.toFixed(1):v.toFixed(2),cap=s=>s?s[0].toUpperCase()+s.slice(1):s,list=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a.at(-1);
 const src=r.Tsrc==="measured"?`measured on ${r.Td} summer days, latest ${r.Tyr}`:r.Tsrc==="measured nearby"?"measured nearby on this creek":/gauge/.test(r.Tsrc)?"from a USGS gauge":"estimated";
 const barW=b=>`${b.w}${b.k==="complete"?" (complete barrier)":b.k==="partial"?" (partial barrier)":" (barrier not assessed)"}`,rv=r.recv&&r.recv.r;
 const o={wf:[`about ${Math.round(r.T)} °F in summer, ± ${Math.max(1,Math.round(r.err))} °F (${src})`,r.dry==null?"no flow estimate":`${cfs(r.dry)} cfs in a drought year${r.low!=null?`, ${cfs(r.low)} cfs in a normal late summer`:""}`,r.pH==null?"":`pH ${r.pH.toFixed(1)}, the middle of ${r.pHn} readings to ${r.pHy}`,
  rv?`into ${nm(rv)} in ${mi(r.recv.d)}${{confirmed:", wild trout water",cold:", cold water",stocked:r.warmDown?", stocked, warm in summer":", stocked",warm:rv.smb?", warm, smallmouth water":", warm water",lake:"",unknown:""}[rv.cls]}`:""]};
 if(r.lake)return o;
 if(r.unk.length)o.wu=cap(r.unk[0])+". That record doesn't name the species.";
 if(r.guard)o.wg=`${r.guard.w} ${mi(r.guard.d)} down can keep browns and rainbows away from the brook trout here.`;
 const sk=["rainbow","brown","brook"].filter(s=>r.sk[s]).map(s=>s+(r.sk[s]>1?" "+r.sk[s]:""));if(sk.length)o.wk=sk.join(", ");else if(r.skAny)o.wk="species not named"+(r.skAny>1?" "+r.skAny:"");
 o.w=r.ord.map(s=>{const q=r.S[s],t=q.top,C=q.near.conf,M=q.near.mixed,only=q.only,past=t&&/survey|repeat/.test(t.k),yr=t&&t.yr>1?t.yr:0;
  const near=C&&C.mi>0&&(!M||C.mi<=M.mi*2)?C:null,lf={temp:"too warm",flow:"too little water",acid:"too acid",other:only>1?`a ${only} survey found other trout only`:"DWR lists other trout only",source:"none known nearby","no flow estimate":"no flow estimate"}[q.lf]||(q.dead?"cut off from cold water":"");
  const see=t&&t.k==="sight"?(/^(one|only one)/.test(t.w)?"one sighting":"sightings only"):past?"found "+yr:t&&t.k==="patch"?"mapped drainage":t&&t.k==="edna"?"DNA found":"";
  const phrase=q.lab==="confirmed"?(t.k==="list"?(q.ev.find(e=>e.yr>=2000&&/survey|repeat/.test(e.k))?"survey "+Math.max(...q.ev.filter(e=>/survey|repeat/.test(e.k)).map(e=>e.yr)):"DWR list"):"survey "+yr):q.lab==="mixed"?(r.sk[s]||r.skAny?"stocked here too":see)
   :q.lab==="likely"?see||(near?`wild ${s}s ${mi(near.mi)} away`.replace("brooks","brook trout"):"no record here"):q.lab==="possible"?see||"no record here":q.lab==="unlikely"?lf||"few good signs":lf||"no record here";
  // the evidence, best first, then what was looked at and does not count
  const ev=q.ev.slice(0,3).map(e=>cap(e.w)+(e.k==="survey"||(e.k==="repeat"&&e.n===1)?", "+e.yr:e.k==="list"?" (the list gives no survey year)":e.k==="sight"&&e.yr?`, latest ${e.yr}${e.why?` (${e.why})`:""}`:"")+".");
  if(q.lab==="mixed")ev.push(r.sk[s]?`The state also stocks ${s} trout here${r.sk[s]>1?", latest "+r.sk[s]:""}, so a fish here could be wild or stocked.`:r.skAny?"The state stocks trout here without naming the species, so a fish here could be wild or stocked.":`Nothing here proves these ${s} trout hatched in the creek, so where they came from is unknown.`);
  if(!q.ev.length)ev.push(`No record of ${s} trout on this stretch.`);
  if(only)ev.push(only>1?`A ${only} survey here found other trout, not ${s}.`:`Virginia DWR's wild trout list names other trout here, not ${s}.`);
  if(r.none&&!q.rec)ev.push(`A ${r.none} survey here found no trout.`);
  const lim=q.lf==="temp"?`Summer water, near or over the ${Math.round(Math.min(K.temperature.summer_mean_limit_F[s],K.temperature.weekly_mean_limit_F[s]-K.temperature.weekly_above_summer_F))} °F average ${s} trout can live in`:q.lf==="flow"?`Low flow${r.T>K.flow.warm_from_F+1?", too little for water this warm":""}`:q.lf==="acid"?"Acid water":q.lf==="source"?`No wild ${s} trout known within ${K.connection.max_miles} mi by water`:q.lf==="other"?"Surveyed or listed for other trout only":q.lf==="no flow estimate"?"No flow estimate":q.dead?"Drains to warm water, with no cold source":q.comp.length?`Shares the water with wild ${list(q.comp)} trout`:"None clear";
  const c=q.rec?"":C?`Wild ${s} trout ${mi(C.mi)} away by water, ${R[C.to].n&&R[C.to].n===r.n?"farther along this creek":"in "+nm(R[C.to])}${C.bar.length?", past "+list(C.bar.slice(0,2).map(barW)):""}`:q.near.beyond?`Wild ${s} trout in ${nm(R[q.near.beyond.to])}, ${mi(q.near.beyond.mi)} away, can't get here past ${barW(q.near.beyond.bar.find(b=>b.k==="complete"))}`:M?`${cap(s)} trout ${mi(M.mi)} away ${R[M.to].n&&R[M.to].n===r.n?"along this creek":"in "+nm(R[M.to])}, wild or stocked not known`:`No wild ${s} trout known within ${K.connection.max_miles} mi by water`;
  const p=v=>v==null?"-":Math.round(100*v),L=r.L[s];
  return[KEY[s],q.ws,CODE[q.lab],phrase,ev.join(" "),lim,c,q.cf,[p(L.t),p(L.f),r.pH==null?"-":p(L.p),p(q.hab)].join(" "),...(q.ref?[`${Math.round(R[q.ref.to].T-r.T)} °F colder in summer than ${nm(R[q.ref.to])}, ${mi(q.ref.mi)} away. Trout may use it in hot weather. That is not a population living here.`]:[])]});
 return o};
Object.assign(module.exports,{LABEL,CODE,KEY});
