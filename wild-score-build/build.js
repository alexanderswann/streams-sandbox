// Wild trout scores, one each for brook, brown and rainbow: limits (temperature, low flow, acidity), creek network, evidence, label.
// Run: node --max-old-space-size=8000 wild-score-build/build.js <data folder>   (settings: config.json)
const fs=require("fs"),path=require("path");
const D=path.resolve(process.argv[2]||process.env.WS_DATA||".")+"/",C0=JSON.parse(fs.readFileSync(__dirname+"/config.json"));
const val=o=>Object.fromEntries(Object.entries(o).filter(([k])=>k[0]!=="_").map(([k,v])=>[k,v.value]));
const K=Object.fromEntries(["temperature","flow","acidity","connection","evidence","habitat","labels","score"].map(k=>[k,val(C0[k])]));
const T=K.temperature,Q=K.flow,N_=K.connection,E=K.evidence,L=K.labels,T_A=K.acidity,SP=["brook","brown","rainbow"];
const read=f=>JSON.parse(fs.readFileSync(D+f));
const F=c=>c*1.8+32,clip=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),num=(s,re)=>{const m=re.exec(s||"");return m?+m[1].replace(/,/g,""):null};
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2};
const Phi=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const {R,falls}=read("R.json"),dn=read("bt/dn.json"),n=R.length,up=Array.from({length:n},()=>[]);dn.forEach((d,i)=>{if(d>=0)up[d].push(i)});
// the stocking words by county and section, not by creek name (stocking-build/words.js)
const STOCK=JSON.parse(require("zlib").gunzipSync(fs.readFileSync(__dirname+"/../stocking-build/words.json.gz")));for(const i in STOCK)R[i].tr=STOCK[i][0];
const order=[...R.keys()].sort((a,b)=>R[a].a-R[b].a||R[b].el-R[a].el);

// ---- nearest stretches to a point, by distance to the line (m)
const G=new Map();R.forEach((r,i)=>r.g.forEach(l=>{for(let k=1;k<l.length;k++){const a=l[k-1],b=l[k],m=Math.max(1,Math.ceil(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]))/.005));const S=new Set();for(let j=0;j<=m;j++)S.add(Math.floor((a[0]+(b[0]-a[0])*j/m)*100)+","+Math.floor((a[1]+(b[1]-a[1])*j/m)*100));for(const c of S)(G.get(c)||G.set(c,[]).get(c)).push([a,b,i])}}));
const segd=(p,a,b)=>{const x1=(a[0]-p[0])*88000,y1=(a[1]-p[1])*111200,x2=(b[0]-p[0])*88000,y2=(b[1]-p[1])*111200,dx=x2-x1,dy=y2-y1,t=clip(-(x1*dx+y1*dy)/(dx*dx+dy*dy||1));return Math.hypot(x1+t*dx,y1+t*dy)};
const nearby=(x,y,max)=>{const o=new Map(),X=Math.floor(x*100),Y=Math.floor(y*100);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const s of G.get((X+a)+","+(Y+b))||[]){const d=segd([x,y],s[0],s[1]);if(d<=max&&d<(o.get(s[2])??1e9))o.set(s[2],d)}return[...o].sort((p,q)=>p[1]-q[1])};
const norm=s=>(s||"").toLowerCase().replace(/\b(creek|run|river|branch|fork|draft|hollow|stream|the)\b/g,"").replace(/[^a-z]/g,"");
// a point named after a creek goes to that creek when it is close by, else to the nearest line
const snap=(x,y,name,max,strict=true)=>{const c=nearby(x,y,max);if(!c.length)return-1;const k=norm(name);const m=k.length>2&&c.find(([i])=>{const w=norm(R[i].n);return w.length>2&&(k.includes(w)||w.includes(k))});if(m)return m[0];const w=norm(R[c[0][0]].n);return c[0][1]<=max/2&&!(strict&&k.length>2&&w.length>2)?c[0][0]:-1};   // a named point never lands on a creek with another name
// the same creek up and down from a stretch, with miles
const along=(i,max)=>{const o=[[i,0]],nm=R[i].n;let c=i,d=0;while(dn[c]>=0&&d<max){d+=R[c].mi||0;c=dn[c];if(R[c].n!==nm||d>max)break;o.push([c,d])}c=i;d=0;for(;;){d+=R[c].mi||0;const u=up[c].filter(j=>R[j].n===nm).sort((a,b)=>R[b].a-R[a].a)[0];if(u==null||d>max)break;c=u;o.push([c,d])}return o};

// ---- readings on each stretch
R.forEach((r,i)=>{r.i=i;r.low=num(r.dq,/low flow about ([\d.,]+) cfs/);r.dry=num(r.dq,/([\d.,]+) cfs in a drought year/);r.dam=/releases set the flow/.test(r.dq||"");r.lake=/^reservoir|^lake/.test(r.dq||"");const t=(r.fx||"").split(" ");r.est=F(+t[2]);r.fxp=t;r.typical=/scaled from the creek below|no flow estimate/.test(r.dq||"");});
// ---- springs with a measured flow and temperature (Virginia DEQ)
{const S={};for(const m of read("bt/spr.json")){const s=S[m.DEQ_NUM]??={x:m.LONGNAD83D,y:m.LATNAD83DD,t:[],q:[]};if(m.Temp_Water>0)s.t.push(m.Temp_Water);const g=parseFloat(m.DISCHARGE1);if(g>0)s.q.push(g/448.83)}
 for(const s of Object.values(S)){if(!s.t.length||!s.q.length)continue;const t=F(med(s.t)),q=med(s.q);if(t>=62||q<.05)continue;const i=(nearby(s.x,s.y,200)[0]||[-1])[0];if(i>=0)(R[i].spr??=[]).push({t,q})}
 const H=new Float64Array(n);for(const i of order){const r=R[i];let h=0,q=0;for(const u of up[i]){h+=H[u];q+=R[u].sq||0}for(const s of r.spr||[]){h+=s.q*Math.max(0,r.est-s.t);q+=s.q}const e=Math.exp(-(r.mi||0)/3);h*=e;q*=e;H[i]=h;r.sq=q;r.cool=r.low?clip(h/Math.max(r.low,q),0,T.spring_cooling_cap_F):0}}
// ---- temperature: the estimate, pulled toward readings on the same creek; a gauge replaces it
for(const r of R){r.T=r.est-(r.cool||0);r.err=T.estimate_error_F;r.Tsrc="estimate"}
{const st=read("../out/wqpst.json"),by={};for(const l of fs.readFileSync(D+"../out/wqp.tsv","utf8").split("\n")){const[i,d,v]=l.split("\t");if(i)((by[i]??={})[d]??=[]).push(+v)}
 const at=new Map();for(const id in by){const s=st[id];if(!s||s.t==="Spring")continue;const i=snap(s.x,s.y,s.n,120,false);if(i<0)continue;const m=at.get(i)||at.set(i,{}).get(i);for(const d in by[id])(m[d]??=[]).push(...by[id][d])}
 const best=new Map();let sites=0;for(const[i,m]of at){const v=Object.values(m).map(med),k=v.length;if(k<T.min_measured_days)continue;sites++;const Tm=F(med(v)),w0=T.estimate_error_F**2/(T.estimate_error_F**2+T.grab_sample_spread_F**2/k);const e=R[i].est-(R[i].cool||0);
  for(const[j,d]of along(i,6)){if(d>0&&!(R[j].a>R[i].a*.5&&R[j].a<R[i].a*2))continue;const w=w0*Math.exp(-d/T.measured_reach_miles);if(w>((best.get(j)||{}).w||.05))best.set(j,{w,res:Tm-e,Tm,k,d,yr:Object.keys(m).sort().at(-1).slice(0,4)})}}
 for(const[j,b]of best){const r=R[j];r.T+=b.w*b.res;r.err=T.estimate_error_F*Math.sqrt(1-b.w);r.err=Math.max(r.err,.8);if(b.d<.3){r.Tsrc="measured";r.Tm=b.Tm}else r.Tsrc="measured nearby";r.Td=b.k;r.Tyr=b.yr}
 console.log("stretches with measured summer readings",at.size,"used sites",sites,"stretches adjusted",best.size)}
for(const g of read("bt/gauge.json")){if(g.m63==null||(Math.abs(g.m63-g.est)>12&&!g.dam))continue;const lim=g.dam?20:2,A=R[g.r].a;
 const put=(j,d,dir)=>{(R[j].gz??=[]).push({g,d,dir})};put(g.r,0,"at");
 let c=g.r,d=0;while(dn[c]>=0){d+=R[c].mi||0;c=dn[c];if(d>lim||(g.dam?!R[c].dam:R[c].a>A*1.25))break;put(c,d,"below")}
 c=g.r;d=0;for(;;){const u=up[c].filter(j=>R[j].a>R[c].a*.6).sort((a,b)=>R[b].a-R[a].a)[0];if(u==null)break;d+=R[c].mi||0;c=u;if(d>lim||(g.dam?!R[c].dam:R[c].a<A*.8))break;put(c,d,"above")}}
for(const r of R){if(!r.gz)continue;const z=r.gz.sort((a,b)=>a.d-b.d),p=z[0],q=z.find(o=>o.g!==p.g&&o.dir!==p.dir);
 if(p.d<=2||!q){if(p.d>8)continue;r.T=p.g.m63;r.m7=p.g.m7;r.err=p.d<.3?.8:p.d<=2?1.2:2.5;r.Tsrc=p.d<.3?"gauge":"gauge nearby"}else{const f=p.d/(p.d+q.d);r.T=p.g.m63*(1-f)+q.g.m63*f;r.m7=null;r.err=1.5;r.Tsrc="gauges above and below"}r.Td=null}

// ---- acidity: the median of pH readings since 2005 on the same creek
{const st=read("../out/phst.json"),by=new Map();for(const l of fs.readFileSync(D+"../out/ph.tsv","utf8").split("\n")){const[i,d,v]=l.split("\t"),s=st[i];if(!s||s.t==="Spring"||!(+v>0))continue;let r=s.r;if(r===undefined)r=s.r=snap(s.x,s.y,s.n,120,false);if(r>=0)(by.get(r)||by.set(r,[]).get(r)).push([+v,d.slice(0,4)])}
 const best=new Map();for(const[i,v]of by){if(v.length<T_A.min_readings)continue;const m=med(v.map(x=>x[0])),y=v.map(x=>x[1]).sort().at(-1);for(const[j,d]of along(i,T_A.same_creek_miles)){if(d>0&&!(R[j].a>R[i].a*.4&&R[j].a<R[i].a*2.5))continue;if(d<((best.get(j)||{}).d??99))best.set(j,{d,m,y,n:v.length})}}
 for(const[j,b]of best){R[j].pH=b.m;R[j].pHn=b.n;R[j].pHy=b.y}console.log("stretches with pH readings",best.size)}

// ---- limits, one per species, 0 to 1: the chance the summer water stays under the limit, the low flow, and acidity
const limF=s=>Math.min(T.summer_mean_limit_F[s],T.weekly_mean_limit_F[s]-T.weekly_above_summer_F);
const calcLimits=r=>{r.L={};for(const s of SP){let t=Phi((limF(s)-r.T)/r.err);if(r.m7!=null&&r.err<=1.2)t=Math.min(t,Phi((T.weekly_mean_limit_F[s]-r.m7)/r.err));
  let f=null;if(r.dry!=null){const need=Q.drought_flow_needed_cfs[s]*Math.min(Q.most_times,2**(Math.max(0,r.T-Q.warm_from_F)/Q.doubles_every_F));f=1/(1+(need/Math.max(r.dry,.001))**Q.steepness);if(r.q&&r.low/r.q<Q.poor_base_flow_share&&!r.dam)f*=Q.poor_base_flow_factor;if(/seasonal|mostly dry/.test(r.fl||""))f=Math.min(f,.15)}
  const p=r.pH==null?1:Phi((r.pH-T_A.critical_pH[s])/T_A.pH_spread);r.L[s]={t,f,p,lim:f==null?null:Math.min(t,f,p)}}};
for(const r of R)calcLimits(r);
const bestLim=r=>Math.max(...SP.map(s=>r.L[s].lim??0)),bestT=r=>Math.max(...SP.map(s=>r.L[s].t));

// Virginia DWR's own lines of its stocked waters (find-trout-build/dwr_reaches.json): a stocking the map tied to a stretch far from its line
// is left out. It put the Jackson River's Rt. 623 stocking on the tailwater, 15 miles down
const LINE=new Map();{const nk=t=>t.toLowerCase().replace(/\brt\.?\s/g,"route ").replace(/[^a-z0-9]/g,"");for(const x of JSON.parse(fs.readFileSync(__dirname+"/../find-trout-build/dwr_reaches.json")))(LINE.get(nk(x.w))||LINE.set(nk(x.w),[]).get(nk(x.w))).push(...x.l);var far=(r,name)=>{const L=LINE.get(nk(name));if(!L)return false;const m=E.stocked_line_miles*1609;return!r.g.some(g=>g.some(p=>L.some(l=>l.some((q,k)=>k&&segd(p,l[k-1],q)<=m))))}}
let misplaced=0;
// ---- stocking, by species: r.sk[species] = latest year, r.skAny = latest year stocked with the species not named
const CD={RBT:"rainbow",BNT:"brown",BKT:"brook"},spIn=t=>SP.filter(s=>new RegExp(s,"i").test(t||""));
{const w={};new Function("window",require("zlib").gunzipSync(fs.readFileSync(__dirname+"/../docs/lexington_va/creek_history.js.gz")).toString())(w);const W_=JSON.parse(fs.readFileSync(__dirname+"/stocking.json"));
 for(const r of R){r.sk={};r.skAny=0;r.special=[]}
 for(const x of w.CREEK_HISTORY.stock){const e=W_[x[1]+"|"+x[0]]||[],c={};let any=0;for(const v of e){const y=Math.floor(v.d/1e4),l=spIn(v.s);if(!v.s)any=Math.max(any,y);for(const s of l)c[s]=Math.max(c[s]||0,y)}
  for(const k of[4,5])x[k].reduce((v,d)=>{const r=R[v+d];if(r&&!far(r,x[0])){for(const s in c)r.sk[s]=Math.max(r.sk[s]||0,c[s]);if(!Object.keys(c).length)r.skAny=Math.max(r.skAny,any)}return v+d},0)}
 for(const r of R)r.skh=[{...r.sk},r.skAny];                                 // the history's part alone, for pack.js
 for(const r of R){const t=r.tr||"";let m;for(const x of t.matchAll(/VA DWR stocked it [^·]*? in (\d{4})(?:[^·(]*\(([^)]*Trout)\))?(?:[^·:]*: ([^·]*))?/g)){if(/, [^,]*(County|City)\b/.test(x[3])?+(/another stretch, about ([\d.]+) mi/.exec(x[0])||[0,0])[1]>E.stocked_line_miles:x[3]&&far(r,x[3].trim())){misplaced++;continue}const l=spIn(x[2]);if(l.length)for(const s of l)r.sk[s]=Math.max(r.sk[s]||0,+x[1]);else r.skAny=Math.max(r.skAny,+x[1])}
  if((m=/stocking plan \(([^)]*)\)/.exec(t))&&/^special/.test(m[1]))r.special=m[1].split(", ").slice(1).map(k=>CD[k]).filter(Boolean);else if(m){const l=m[1].split(", ").map(k=>CD[k]).filter(Boolean);for(const s of l)r.sk[s]??=1;if(!l.length&&!Object.keys(r.sk).length)r.skAny||=1}
  for(const x of t.matchAll(/WVDNR stocked (?:it [^·]*? in (\d{4})|trout stream)/g))if(+(/another stretch, about ([\d.]+) mi/.exec(x[0])||[0,0])[1]<=E.stocked_line_miles)r.skAny=Math.max(r.skAny,+x[1]||1);r.stk=Object.keys(r.sk).length>0||r.skAny>0}}
console.log("stocking records far from DWR's own line, left out",misplaced);
// the same species stocked here, or (near) along the same creek or a short way off by water
const stockedHere=(r,s)=>r.sk[s]||r.skAny||0;
{const lim=E.stocked_near_miles;for(const s of SP){const q=[],d=new Float64Array(n).fill(Infinity);R.forEach((r,i)=>{if(stockedHere(r,s)){d[i]=0;q.push(i)}});for(let h=0;h<q.length;h++){const i=q[h];for(const j of[dn[i],...up[i]]){if(j<0||R[j].lake)continue;const e=d[i]+((R[i].mi||0)+(R[j].mi||0))/2;if(e<=lim&&e<d[j]-1e-9){d[j]=e;q.push(j)}}}R.forEach((r,i)=>{(r.skNear??={})[s]=d[i]<=lim})}}

// ---- evidence for each species, a (strongest) to d. A record of one species says nothing about another.
// r.ev[species] = [{l,k,w,yr}], r.unk = records that name no species, r.only = latest record on this stretch that names other species but not this one
for(const r of R){const t=r.tr||"";r.ev={brook:[],brown:[],rainbow:[]};r.unk=[];r.only={};const named=new Set();let m;
 // a listing drawn a little past a creek's mouth touches the river too: it is the side creek's, not the river's
 const side=nm=>{const w=norm(nm);if(!w||!r.n||norm(r.n).includes(w)||w.includes(norm(r.n)))return false;return bestT(r)<L.unlikely_limit||[r.i,dn[r.i],...up[r.i]].some(c=>c>=0&&up[c].some(u=>norm(R[u].n)===w&&R[u].a<r.a))};
 const lists=[...t.matchAll(/Wild trout stream, class (I{1,3}|IV)(?: \(([^)]*)\))? \(VA DWR\)(?:: ([^,·]*))?/g)].filter(x=>!side(x[3]));r.listed=lists.length>0;r.listSp=[...new Set(lists.flatMap(x=>spIn(x[2])))];
 for(const x of lists){const l=spIn(x[2]);if(!l.length)r.unk.push("Virginia DWR lists it as wild trout water, class "+x[1]);for(const s of l)if(!r.ev[s].some(e=>e.k==="list"))r.ev[s].push({l:"b",k:"list",w:`Virginia DWR lists it for wild ${s} trout, class ${x[1]}`,yr:0});l.forEach(s=>named.add(s))}
 if(!lists.length&&/Wild trout water[^·]*\(VA DWR\)/.test(t))r.unk.push("Virginia DWR calls it wild trout water");
 if(/Wild trout water \(WVDNR/.test(t))r.unk.push("West Virginia DNR maps it as wild trout water");
 if(/Natural trout water, class VI|Trout water, designated use|B2 trout/.test(t))r.unk.push("the state's water rules treat it as trout water");
 if((m=/Wild brook trout patch \([^)]*\): ([^·]*)/.exec(t)))for(const s of spIn(m[1]))r.ev[s].push({l:"c",k:"patch",w:`in a drainage mapped for wild ${s} trout (Eastern Brook Trout Joint Venture)`,yr:0});
 let none=0,found=0;for(const x of t.matchAll(/([A-Z][^·]*?) fish sample (\d{4}): ([^·]*)/g)){const y=+x[2],who=x[1].replace(/ \(copy[^)]*\)/,""),l=spIn(x[3]);if(/^no trout/.test(x[3])){none=Math.max(none,y);continue}found=Math.max(found,y);
  for(const s of l){named.add(s);r.ev[s].push({l:"s",k:"survey",w:`${who} survey found ${s} trout`,yr:y})}
  for(const s of SP)if(!l.includes(s)&&l.length&&y>=E.survey_since)r.only[s]=Math.max(r.only[s]||0,y)}
 r.none=none>found?none:0;r.anyNone=none;
 for(const s of SP)if(r.listSp.length&&!r.listSp.includes(s))r.only[s]=Math.max(r.only[s]||0,1);
 if(/eDNA sample[^·]*brook trout found/.test(t))r.ev.brook.push({l:"c",k:"edna",w:"brook trout DNA found in the water",yr:0})}
// repeat surveys: USGS brook trout counts (with young fish), and Virginia DWR's observation records for each species
{const P=new Map(),put=(s,i,y,yoy)=>{const k=s+i,m=P.get(k)||P.set(k,{s,i,y:new Set(),yoy:new Set()}).get(k);m.y.add(y);if(yoy)m.yoy.add(y)};
 const rows=fs.readFileSync(D+"../fish/SE_BKT_SampleCounts.csv","utf8").split(/\r?\n/).slice(1);let used=0;
 for(const l of rows){const a=l.replace(/"([^"]*)"/g,(_,s)=>s.replace(/,/g,";")).split(",");const y=+a[3],x=+a[4];if(!(y>36.7&&y<39.02&&x>-81.03&&x<-77.77))continue;const i=snap(x,y,a[2],150);if(i<0)continue;const v=k=>+a[k]||0,yoy=v(10)+v(11)+v(12),ad=v(13)+v(14)+v(15);const yr=+a[6].split("/")[2];if(yoy+ad<=0||!(yr>0))continue;used++;put("brook",i,yr,yoy>0)}
 const du={brook:0,brown:0,rainbow:0},ID={"010052":"brook","010051":"brown","010050":"rainbow"};for(const f of read("../out/dwrobs.json")){const a=f.attributes,g=f.geometry&&f.geometry.rings&&f.geometry.rings[0],s=ID[a.SppBova];if(!g||!s||a.Obscure||!a.ObsDate)continue;const x=g.reduce((s,p)=>s+p[0],0)/g.length,y=g.reduce((s,p)=>s+p[1],0)/g.length;const nm=a.Waterbody||((a.LocDescription||"").split(";")[1]||"")||((/, (.*) in /.exec(a.Comments||"")||[])[1]||"");const i=snap(x,y,nm,150);if(i<0)continue;du[s]++;put(s,i,new Date(a.ObsDate).getUTCFullYear(),false)}
 for(const{s,i,y,yoy}of P.values()){const ys=[...y].sort(),last=ys.at(-1);
  for(const[j,d]of along(i,1)){const r=R[j];if(d>0&&!(r.a>R[i].a*.4&&r.a<R[i].a*2.5))continue;r.ev[s].push({l:"s",k:"repeat",w:`surveys found ${s} trout in ${ys.length} year${ys.length>1?"s":""}${ys.length>1?`, ${ys[0]} to ${last}`:""}${yoy.size?", young fish included":""}`,yr:last,n:ys.length,span:last-ys[0],yoy:yoy.size})}}
 console.log("USGS samples used",used,"DWR records used",JSON.stringify(du))}
// what a survey proves. Brook trout are native: one survey is b, several are a. Grown browns or rainbows could be stocked, so they need
// young fish, or (browns only) finds over many years with no stocking near; else the find counts, but where the fish came from is unknown
for(const r of R)for(const s of SP){const near=r.skNear[s]||r.special.includes(s);for(const e of r.ev[s])if(e.l==="s"){const long=e.n>=E.brown_years_needed&&e.span>=E.brown_span_years;
 if(e.yr<E.survey_since)e.l="c";else if(e.yoy||(s==="brook"&&!near)||(s==="brown"&&!near&&long))e.l=e.n>=3||(e.n>=2&&e.yoy)?"a":"b";else{e.l="c";e.o=near?"stocked":"unproven"}}}
// citizen sightings, by species, checked one by one
{const by=new Map(),SN={"Salvelinus fontinalis":"brook","Oncorhynchus mykiss":"rainbow","Salmo trutta":"brown"};let on=0,off=0;for(const o of read("../out/inat.json")){const s=SN[(o.t||"").split(" ").slice(0,2).join(" ")];if(!s||/×/.test(o.t)||!o.ll)continue;const[y,x]=o.ll.split(",").map(Number),c=nearby(x,y,Math.max(400,Math.min(o.acc||400,1000)));if(!c.length)continue;const[i,d]=c[0],other=(c.find(([j])=>R[j].n!==R[i].n)||[0,1e9])[1];
  const why=o.cap?"captive":o.g!=="research"?"identification not confirmed":!o.ph?"no photo":o.ob?"location hidden":o.acc==null?"no location accuracy":o.acc>E.sighting_max_accuracy_m?"location only good to "+Math.round(o.acc*3.28/10)*10+" ft":d>E.sighting_max_distance_m?"not at the creek":other<o.acc?"could be the next creek":"";
  if(why)off++;else on++;for(const[j]of along(i,1)){const k=s+j,m=by.get(k)||by.set(k,{s,j,L:[]}).get(k);m.L.push({ok:!why,why,y:(o.d||"").slice(0,4),u:o.u})}}
 for(const{s,j,L:L_}of by.values()){const r=R[j],ok=L_.filter(x=>x.ok),ys=new Set(ok.map(x=>x.y)),us=new Set(ok.map(x=>x.u));const c=ys.size>=2&&us.size>=2&&!r.skNear[s];r.ev[s].push({l:c?"c":"d",k:"sight",yr:+L_.map(x=>x.y).sort().at(-1)||0,w:c?`${ok.length} verified sightings in ${ys.size} different years`:L_.length===1?(ok.length?"one verified sighting":"only one unconfirmed sighting"):ok.length?`${L_.length} sightings, ${ok.length} with a checked location`:`${L_.length} sightings, none with a confirmed location`,why:(L_.find(x=>x.why)||{}).why||""})}
 console.log("sightings on a creek",on,"not confirmed",off)}

// ---- barriers, by stretch. type: complete, partial, unassessed
for(const r of R)r.bar=[];

{let c=0;const add=(i,b)=>{if(i<0||R[i].bar.some(x=>x.w===b.w))return;R[i].bar.push(b);c++};
 for(const f of read("bt/dams.json")){const a=f.attributes,g=f.geometry;if(!g||a.Removed==="yes")continue;const p=/complete/i.test(a.Passability)?"complete":/partial/i.test(a.Passability)?"partial":/no barrier/i.test(a.Passability)?"":"unassessed";if(!p)continue;add(snap(g.x,g.y,a.River,60),{k:p,w:a.Estimated==="yes"?"a likely small dam":(a.Name&&!/^unknown/i.test(a.Name)?a.Name:"a dam")})}
 for(const f of read("bt/cross.json")){const a=f.attributes,g=f.geometry,s=a.BarrierSeverity||"";if(!g||!/complete|severe|moderate|partial/i.test(s))continue;add(snap(g.x,g.y,a.River,50),{k:/complete/i.test(s)?"complete":"partial",w:"a "+(a.CrossingType||"road crossing").toLowerCase()+(a.Road?" at "+a.Road:"")})}
 for(const f of falls){if(f.s==="steep reach")continue;const h=(f.h??f.hm??null),ft=h==null?null:h*3.28;if(!(f.l==="falls"||(ft>=N_.complete_fall_ft&&(f.cf??2)>=2)))continue;const i=(nearby(f.ll[0],f.ll[1],40)[0]||[-1])[0];add(i,{k:ft>=N_.complete_fall_ft||ft==null?"complete":"partial",w:(f.name&&!/^unnamed/i.test(f.name)?f.name:"a waterfall")+(ft?" ("+Math.round(ft)+" ft)":"")})}
 console.log("barriers placed",c)}
// ---- smallmouth bass records, for naming warm rivers
{const m=new Map();for(const s of read("../out/smb.json")){if(!/^Bass/.test(s.n))continue;const i=snap(s.x,s.y,s.w,150);if(i>=0)m.set(i,1)}for(const[i]of m)for(const[j]of along(i,8))R[j].smb=true}

// ==== the part that depends on evidence: run once for the map, and again with creeks hidden for the test
const lvl={a:0,b:1,c:2,d:3},kRank={list:0,repeat:1,survey:2,edna:3,patch:4,sight:5};
function run(hide=()=>false,useNone=true){
 for(const r of R){const h=hide(r);r.hid=h;r.S={};for(const s of SP){const ev=h?[]:[...r.ev[s]].sort((x,y)=>lvl[x.l]-lvl[y.l]||kRank[x.k]-kRank[y.k]||y.yr-x.yr);let top=ev[0]||null;const l=r.L[s],lim=l.lim??0;
   if(top&&top.k==="patch"&&lim<L.unlikely_limit)top=ev.find(e=>e.k!=="patch")||null;   // a patch covers a whole drainage: only where the stretch itself suits the species
   if(top&&top.k!=="list"&&top.l==="b"&&l.t<L.unlikely_limit)top={...top,l:"c"};          // one survey year in water that is too warm: a passing fish
   if(top&&top.l==="c"&&!top.o)top=ev.find(e=>e.o)||top;const rec=!!top&&(top.l==="a"||top.l==="b")&&!r.lake,here=stockedHere(r,s);
   // wild and stocked fish of the same species may both be here, or a found fish could be either
   const mixed=!r.lake&&!h&&((rec&&!!here)||(!rec&&!!here&&ev.some(e=>e.l==="c"&&(e.k==="patch"?lim>=L.unlikely_limit:e.k!=="sight")))||(!rec&&ev.some(e=>e.o)));
   r.S[s]={ev,top,rec,mixed,conf:rec&&!mixed,src:rec&&!mixed?1:mixed?2:top&&top.k==="patch"&&lim>=L.likely_limit?3:0}}
  const lim=bestLim(r),any=SP.some(s=>r.S[s].conf);r.conf=any;r.cls=r.lake?"lake":any?"confirmed":r.stk?"stocked":lim>=L.likely_limit?"cold":bestT(r)<L.unlikely_limit?"warm":"unknown";
  if(r.dam&&r.T<=66&&r.err<=2.5&&!any)r.cls="cold"}
 // nearest source along the water. Going up past a complete barrier is blocked; washing down is not
 const search=(isSrc,past=false)=>{const eff=new Float64Array(n).fill(Infinity),S=new Array(n);const h=[];const push=(e,i)=>{h.push([e,i]);let c=h.length-1;while(c){const p=(c-1)>>1;if(h[p][0]<=h[c][0])break;[h[p],h[c]]=[h[c],h[p]];c=p}},pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let c=0;for(;;){let m=c;const a=2*c+1,b=a+1;if(a<h.length&&h[a][0]<h[m][0])m=a;if(b<h.length&&h[b][0]<h[m][0])m=b;if(m===c)break;[h[m],h[c]]=[h[c],h[m]];c=m}}return t};
  R.forEach((r,i)=>{if(isSrc(r)){eff[i]=0;S[i]={to:i,mi:0,bar:[],f:1};push(0,i)}});
  while(h.length){const[e,i]=pop();if(e>eff[i])continue;const s=S[i];const go=(j,upw)=>{const r=R[j];if(r.lake)return;let f=s.f,bar=s.bar;if(upw){if(!past&&r.bar.some(b=>b.k==="complete"))return;for(const b of r.bar){f*=b.k==="complete"?1:b.k==="partial"?N_.partial_barrier_factor:N_.unassessed_dam_factor;bar=[...bar,b]}}
    const mi=s.mi+((R[i].mi||0)+(r.mi||0))/2,len=((R[i].mi||0)+(r.mi||0))/2*(r.cls==="warm"||bestT(r)<L.unlikely_limit?N_.warm_mile_counts_as:1);if(mi>N_.max_miles)return;const c=e+len-N_.fade_miles*Math.log(f/s.f);if(c<eff[j]-1e-9){eff[j]=c;S[j]={to:s.to,mi,bar,f};push(c,j)}};
   if(dn[i]>=0)go(dn[i],false);for(const u of up[i])go(u,true)}
  return{eff,S}};
 const X={};for(const s of SP)X[s]={conf:search(r=>r.S[s].src===1),mixed:search(r=>r.S[s].src>1),stk:search(r=>!!stockedHere(r,s)),beyond:search(r=>r.S[s].src===1,true)};
 // cold water coming in from above: springs and cold side creeks, as a share of the low flow
 for(const i of order){const r=R[i];let q=r.sq||0,who=null;for(const u of up[i]){const t=R[u];const cold=t.cls==="confirmed"||t.cls==="cold";const add=(cold?(t.low||0):(t.cin||0))*Math.exp(-(r.mi||0)/N_.cold_inflow_fade_miles);if(add>0&&(!who||add>who.q))who={q:add,i:cold?u:t.cinw};q+=add}r.cin=q;r.cinw=who?who.i:null}
 for(const r of R)score(r,X,useNone);
 return R}
// what a creek runs into: the first clearly bigger water below it, up to 15 miles
const receiving=r=>{let c=r.i,d=0;const nm=r.n;while(dn[c]>=0&&d<15){d+=R[c].mi||0;c=dn[c];const t=R[c];if(t.lake)return{r:t,d};if(t.n&&t.n!==nm&&t.a>r.a*1.5)return{r:t,d}}return null};
const HF=K.score.habitat_floor,HW=K.habitat.weights,HC=K.habitat;
function score(r,X,useNone){
 const p=r.fxp,v=k=>p[k]==="-"||p[k]===undefined?null:+p[k];let B=1,H=1,Ch=1,Ac=1,area=r.a;for(const k of p.slice(8)){const x=+k.slice(1);if("cdu".includes(k))Ch=.2;else if(k==="a"){if(r.pH==null)Ac=.2}else if(k[0]==="B")B=x;else if(k[0]==="H")H=x;else if(k[0]==="A")area=x}
 const terrain=(v(4)??20)/100,can=clip((v(3)??0)/100),shade=clip((1-(1-terrain)*(1-.8*can))/.45),rem=clip(((v(6)||0)+(v(7)||0))/120),base=r.dam?1:r.q?clip((r.low/r.q-.1)/.4):.4,dry=r.dry??.05,G_=(lo,hi,z)=>clip(1-(r.gr<lo?(lo-r.gr)/lo*.5:Math.max(0,r.gr-hi)/(z-hi)));
 const recv=receiving(r);r.recv=recv;const cin=r.low?clip(r.cin/r.low):0;r.cinS=cin;const g=e=>isFinite(e)?Math.exp(-e/N_.fade_miles):0,W=N_.source_weight;
 const warmDown=!!recv&&recv.r.cls!=="confirmed"&&recv.r.cls!=="cold"&&bestT(recv.r)<L.unlikely_limit;r.warmDown=warmDown;
 for(const s of SP){const o=r.S[s],l=r.L[s],x1=X[s],native=s==="brook",i=r.i;o.near={conf:x1.conf.S[i],mixed:x1.mixed.S[i],stk:x1.stk.S[i],beyond:x1.beyond.S[i]};
  const pC=W.confirmed*g(x1.conf.eff[i]),pM=W.mixed*g(x1.mixed.eff[i]),pS=W.stocked*g(x1.stk.eff[i]),cold=native?W.cold*Math.max(r.cls==="cold"?1:0,cin):0;o.pC=pC;o.pM=pM;
  const conn=o.rec?1:clip(Math.max(pC,pM,pS,cold)),fl=N_.floor[s];
  const deadEnd=warmDown&&!o.rec&&!o.mixed&&!(o.top&&o.top.l==="c")&&cin<.1&&(l.lim??0)<L.likely_limit&&Math.max(pC,pM)<L.likely_connection;o.dead=deadEnd;
  // habitat, each species its own way
  const qual=clip((limF(s)-r.T)/(limF(s)-HC.comfortable_F[s])),size=native?clip(Math.log(Math.max(area*6,1))/Math.log(50)):clip(Math.log(Math.max(dry/HC.size_from_cfs[s],1))/Math.log(HC.size_full_cfs[s]/HC.size_from_cfs[s])),grade=G_(...HC.gradient_percent[s]),w=HW[s];
  const hab=w.temperature*qual+w.size*size+w.gradient*grade+w.shade*shade+w.base_flow*base+w.remote*rem;
  const comp=native&&!r.hid?SP.slice(1).filter(k=>r.S[k].rec||r.S[k].top&&r.S[k].top.k==="patch"&&r.S[k].top.l==="c"):[];o.comp=comp;
  let lim=l.lim??(o.rec?l.t:null);const raw=lim;if(o.rec&&lim!=null)lim=1-(1-lim)*E.doubt_kept[o.top.l];o.hab=hab;o.lim=raw;
  const only=!o.rec&&!r.hid&&!o.mixed&&!(o.top&&o.top.l==="c"&&o.top.k!=="patch")?r.only[s]||0:0;o.only=only;
  const reach=Math.max(pC,pM),c3=!!o.top&&o.top.l==="c",none=useNone&&r.none>=E.survey_since&&!o.rec;
  let x=null,lab;if(lim!=null){x=100*lim*(fl+(1-fl)*conn)*(HF+(1-HF)*hab)*(o.top?E.factor[o.top.l]:1)*B*H*Ch*Ac*(deadEnd?N_.warm_dead_end_factor:1)*(comp.length?HC.competition_factor:1)*(only?E.other_species_only_factor:1)*(none?E.no_trout_factor:1);x=clip(x,0,100)}
  if(r.lake)lab="lake";else if(o.conf)lab="confirmed";else if(o.mixed&&(o.rec||(raw??0)>=L.unlikely_limit))lab="mixed";
  else if(raw==null)lab="nodata";
  else if(Ch<1||Ac<1||raw<L.unlikely_limit||deadEnd)lab="unlikely";
  else if(raw>=L.likely_limit&&(pC>=L.likely_connection||(o.top&&o.top.k==="patch"))&&!none&&!only)lab="likely";
  else if(!native&&!c3&&reach<L.possible_connection)lab=only||none?"unlikely":"nodata";      // not native here: with none known nearby there is nothing to go on
  else if(raw>=L.likely_limit||reach>=L.likely_connection||c3||(native&&cin>=.1))lab=r.typical&&!c3&&reach<L.likely_connection&&r.a<1.3?"nodata":"possible";
  else lab="nodata";
  if(lab==="possible"&&x<L.possible_score_min)lab="unlikely";      // a few good signs, all weak
  if(lab==="unlikely"&&x!=null)x=Math.min(x,L.unlikely_score_cap);
  if(lab==="confirmed"){const f=E.confirmed_floor[o.top.l];x=f+(100-f)*(x??0)/100}else if(lab==="mixed")x=Math.min(L.mixed_score_cap,x);else if(lab==="likely")x=Math.min(L.likely_score_cap,x);else if(lab==="possible")x=Math.min(L.possible_score_cap,x);
  o.lab=lab;o.x=x;o.ws=x==null||lab==="nodata"||lab==="lake"?null:Math.round(x);
  // what holds it back most, for the row
  o.lf=raw==null?"no flow estimate":only&&!native&&reach<L.possible_connection&&raw>=L.unlikely_limit?"other":l.p<=Math.min(l.t,l.f??1)&&l.p<.6?"acid":l.f!=null&&l.f<l.t&&l.f<.6?"flow":l.t<.6?"temp":!native&&!o.rec&&!c3&&reach<L.possible_connection?"source":only?"other":"";
  const ty=r.Tsrc!=="estimate",hi=o.top&&(o.top.l==="a"||o.top.yr>=2010);
  o.cf=lab==="confirmed"?(hi?"High":"Medium"):lab==="mixed"||lab==="nodata"||lab==="possible"?"Low":lab==="likely"?(ty&&l.t>=.8?"Medium":"Low"):lab==="unlikely"?(raw<.1?(ty?"High":"Medium"):"Low"):"";
  const st=o.near.stk,s1=o.near.conf,src=[s1,st].filter(q=>q&&q.mi>0&&q.mi<=5).sort((a,b)=>a.mi-b.mi)[0];o.ref=!o.rec&&lab!=="likely"&&!r.lake&&src&&(R[src.to].T-r.T>=4)&&(r.dry||0)>=.2?src:null}
 // a complete barrier within 5 mi below wild brook trout can keep browns and rainbows out
 r.guard=null;if(r.S.brook.conf&&!r.S.brook.comp.length){let c=r.i,d=0;while(c>=0&&d<5){const b=R[c].bar.find(x=>x.k==="complete");if(b){r.guard={w:b.w[0].toUpperCase()+b.w.slice(1),d};break}d+=R[c].mi||0;c=dn[c]}}
 // the species shown when none is picked: the highest score; ties go to the stronger label
 const rk={confirmed:0,mixed:1,likely:2,possible:3,unlikely:4,nodata:5,lake:6};r.ord=[...SP].sort((a,b)=>rk[r.S[a].lab]-rk[r.S[b].lab]||(r.S[b].ws??-1)-(r.S[a].ws??-1));
 r.bs=SP.filter(s=>r.S[s].ws!=null).sort((a,b)=>r.S[b].ws-r.S[a].ws||rk[r.S[a].lab]-rk[r.S[b].lab])[0]||null;r.ws=r.bs?r.S[r.bs].ws:null;r.lab=r.lake?"lake":r.bs?r.S[r.bs].lab:"nodata"}
module.exports={STOCK,R,dn,up,run,K,C0,bestLim,bestT,limF,D,receiving,nearby,along,SP,stockedHere};
if(require.main===module){run();for(const s of SP){const c={};for(const r of R)c[r.S[s].lab]=(c[r.S[s].lab]||0)+1;console.log(s,JSON.stringify(c))}}
