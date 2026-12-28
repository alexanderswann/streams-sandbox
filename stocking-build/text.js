// The stocking words of every stretch, from match.js. A count is given only on the stretches of the state's own mapped section, with the county;
// the rest of the same creek says "on another stretch"; a creek that only shares the name says nothing.
// module: ({R, listings, unknown, byId}, tr of each stretch, st of each stretch) => [{i, tr, st, off}] for the stretches whose words change;
// off: nothing left says the state stocks this creek, so its stocked score goes too
const KX=111320*Math.cos(37.95*Math.PI/180),KY=110990,MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],YEAR=2026;
const nm=r=>(r.n||"").replace(/ \(side channel\)$/,""),day=d=>`${MON[Math.floor(d/100)%100-1]} ${d%100}, ${Math.floor(d/1e4)}`;
// the same creek under two names on the map: a fork the state's list calls by the river's name
const ALSO={"Pads Creek":"South Fork Pads Creek"};
// a stocked section past the map's edge, on a creek the map does have: [listing, creek, a point on it]
const EDGE=[["WV|Lost River","Lost River",-78.88,38.82],["WV|Dry Fork (Randolph)","Dry Fork",-79.52,38.8]];
const OLD=/^(VA DWR|WVDNR) stocked it (on another stretch, (about [\d.]+ mi away, )?)?\d+x in \d{4}/;
module.exports=({R,listings,unknown,byId},TR,ST)=>{
 const live=listings.filter(x=>x.n),by=new Map;R.forEach((r,i)=>{if(nm(r))(by.get(nm(r))||by.set(nm(r),[]).get(nm(r))).push(i)});
 const ends=R.map(r=>r.g.flatMap(l=>[l[0],l[l.length-1]]).map(p=>[p[0]*KX,p[1]*KY])),gap=(a,b)=>{let m=1e9;for(const p of ends[a])for(const q of ends[b])m=Math.min(m,Math.hypot(p[0]-q[0],p[1]-q[1]));return m};
 // one creek: stretches of one name whose ends lie within 400 m, or 2.5 km (a lake between) where they run to the same water
 const par=R.map((_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},join=(a,b)=>{for(const i of a)for(const j of b)if(f(i)!==f(j)){const g=gap(i,j);if(g<400||g<2500&&(R[i].d===R[j].d||R[i].d===nm(R[i])||R[j].d===nm(R[j])))par[f(i)]=f(j)}};
 const names=new Set;for(const x of live)for(const i of x.reaches)if(nm(R[i]))names.add(nm(R[i]));for(const e of EDGE)names.add(e[1]);
 for(const n of[...names,...Object.keys(ALSO)])join(by.get(n)||[],by.get(n)||[]);for(const n in ALSO)join(by.get(n)||[],by.get(ALSO[n])||[]);
 const label=x=>{const c=x.county||(x.sec.length?byId[x.sec[0]].c.map(c=>c.replace(/( County)?$/," County")).join(" and "):"");return x.water.replace(/ \*$/,"")+(c?", "+c:"")};
 const who=x=>x.st==="VA"?"VA DWR":"WVDNR",say=(x,else_,m)=>`${who(x)} stocked it ${else_?`on another stretch, ${m?`about ${m} mi away, `:""}`:""}${x.n}x in ${YEAR}, last ${day(x.last)}${x.sp.length?` (${x.sp.join(", ")})`:""}: ${label(x)}`+(else_?"":(x.creek?" (the state doesn't map which stretch)":"")+x.notes.map(([n,t])=>` (and ${n} more ${t})`).join(""));
 const here=new Map,creek=new Map,add=(m,k,x)=>(m.get(k)||m.set(k,[]).get(k)).push(x);
 for(const x of live)for(const i of x.reaches){add(here,i,x);if(nm(R[i])){const l=creek.get(f(i));if(!l||!l.includes(x))add(creek,f(i),x)}}
 for(const[k,n,X,Y]of EDGE){const x=live.find(x=>x.key===k),i=(by.get(n)||[]).reduce((b,i)=>Math.hypot(R[i].x-X,R[i].y-Y)<Math.hypot(R[b].x-X,R[b].y-Y)?i:b);if(x)add(creek,f(i),x)}
 const near=(i,l)=>{const[d,x]=l.map(x=>[x.reaches.length&&!x.creek?Math.min(...x.reaches.map(j=>gap(i,j))):1e8,x]).sort((a,b)=>a[0]-b[0])[0];return[x,1,d<1e8?Math.max(1,Math.round(d/1609)):0]};
 const out=[];R.forEach((r,i)=>{const seg=(TR[i]||"").split(" · ").filter(Boolean),at=seg.findIndex(s=>OLD.test(s)),keep=seg.filter(s=>!OLD.test(s)),h=here.get(i),c=nm(r)&&creek.get(f(i)),u=unknown[i];
  // the rest of a creek says so only where the map already gave it a count: no new stretch is called stocked for its name alone
  const say_=h?h.map(x=>say(x)):u?[`${u[0]==="V"?"VA DWR":"WVDNR"} maps this as stocked water; how often in ${YEAR} is unknown: ${byId[u].w}`]:c&&at>=0?[say(...near(i,c))]:[];
  const k=at<0?keep.length:Math.min(at,keep.length);keep.splice(k,0,...say_);const tr=keep.join(" · ");
  const left=say_[0]||keep.find(s=>/trout stocking plan|WVDNR stocked trout stream/.test(s)),had=ST[i]||"",st=OLD.test(had)?(left?`${left} (${/^WVDNR/.test(left)?"WVDNR":"VA DWR"})`:null):ST[i]??null;
  if(tr!==(TR[i]||"")||st!==(ST[i]??null))out.push({i,tr,st,off:!left&&at>=0,kind:h?"here":u?"unknown":say_.length?"elsewhere":"none"})});
 return{out,f}};
