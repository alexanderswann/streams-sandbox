// Wild trout score: limits (temperature, low flow), creek network, evidence, label and reason for every stretch.
// Run: node --max-old-space-size=8000 wild-score-build/build.js <data folder>   (settings: config.json)
const fs=require("fs"),path=require("path");
const D=path.resolve(process.argv[2]||process.env.WS_DATA||".")+"/",C0=JSON.parse(fs.readFileSync(__dirname+"/config.json"));
const val=o=>Object.fromEntries(Object.entries(o).filter(([k])=>k[0]!=="_").map(([k,v])=>[k,v.value]));
const K=Object.fromEntries(["temperature","flow","connection","evidence","labels","score"].map(k=>[k,val(C0[k])]));
const T=K.temperature,Q=K.flow,N_=K.connection,E=K.evidence,L=K.labels,SP=["brook","brown","rainbow"];
const read=f=>JSON.parse(fs.readFileSync(D+f));
const F=c=>c*1.8+32,clip=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),num=(s,re)=>{const m=re.exec(s||"");return m?+m[1].replace(/,/g,""):null};
const med=a=>{a=[...a].sort((x,y)=>x-y);return a.length%2?a[a.length>>1]:(a[a.length/2-1]+a[a.length/2])/2};
const Phi=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
const {R,falls}=read("R.json"),dn=read("bt/dn.json"),n=R.length,up=Array.from({length:n},()=>[]);dn.forEach((d,i)=>{if(d>=0)up[d].push(i)});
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

// ---- limits, one per species, 0 to 1: the chance the summer water stays under the limit, and the low flow
const limF=s=>Math.min(T.summer_mean_limit_F[s],T.weekly_mean_limit_F[s]-T.weekly_above_summer_F);
const calcLimits=r=>{r.L={};for(const s of SP){let t=Phi((limF(s)-r.T)/r.err);if(r.m7!=null&&r.err<=1.2)t=Math.min(t,Phi((T.weekly_mean_limit_F[s]-r.m7)/r.err));
  let f=null;if(r.dry!=null){const need=Q.drought_flow_needed_cfs[s]*Math.min(Q.most_times,2**(Math.max(0,r.T-Q.warm_from_F)/Q.doubles_every_F));f=1/(1+(need/Math.max(r.dry,.001))**Q.steepness);if(r.q&&r.low/r.q<Q.poor_base_flow_share&&!r.dam)f*=Q.poor_base_flow_factor;if(/seasonal|mostly dry/.test(r.fl||""))f=Math.min(f,.15)}
  r.L[s]={t,f,lim:f==null?null:Math.min(t,f)}}};
for(const r of R)calcLimits(r);
const bestLim=r=>Math.max(...SP.map(s=>r.L[s].lim??0)),bestT=r=>Math.max(...SP.map(s=>r.L[s].t));

// ---- evidence, a (strongest) to e. Stocking gives none; a listing names the creek; a brook trout patch covers a catchment
const SPN=/brook|brown|rainbow/;const STK=/stocked|stocking plan/i;
for(const r of R){const t=r.tr||"",ev=[];r.stk=!!r.st||STK.test(t);let m;
 // a listing drawn a little past a creek's mouth touches the river too: it is the side creek's, not the river's
 const side=nm=>{const w=norm(nm);if(!w||!r.n||norm(r.n).includes(w)||w.includes(norm(r.n)))return false;return bestT(r)<L.unlikely_limit||[r.i,dn[r.i],...up[r.i]].some(c=>c>=0&&up[c].some(u=>norm(R[u].n)===w&&R[u].a<r.a))};
 const lists=[...t.matchAll(/Wild trout stream, class (I{1,3}|IV)(?: \(([^)]*)\))? \(VA DWR\)(?:: ([^,·]*))?/g)];r.listed=lists.some(x=>!side(x[3]));
 if((m=lists.find(x=>!side(x[3]))))ev.push({l:"b",k:"list",w:"Virginia DWR lists it as wild trout water, class "+m[1],sp:m[2]||""});
 else if(/Wild trout water[^·]*\(VA DWR\)/.test(t))ev.push({l:"b",k:"list",w:"Virginia DWR lists it as wild trout water",sp:""});
 if(/Wild trout water \(WVDNR/.test(t))ev.push({l:"b",k:"list",w:"West Virginia DNR lists it as wild trout water",sp:""});
 if((m=/Wild brook trout patch \([^)]*\): ([^·]*)/.exec(t)))ev.push({l:"b",k:"patch",w:"mapped as a wild brook trout patch (EBTJV)",sp:"brook"});
 let none=0,found=0,fs_="";for(const x of t.matchAll(/([A-Z][^·]*?) fish sample (\d{4}): ([^·]*)/g)){const y=+x[2];if(/^no trout/.test(x[3]))none=Math.max(none,y);else if(SPN.test(x[3])&&y>found){found=y;fs_=x[1].replace(/ \(copy[^)]*\)/,"")+" found "+x[3].replace(/\s*\(.*/,"").trim()+" in "+y}}
 r.none=none>found?none:0;r.anyNone=none;
 if(found&&!r.stk&&found>=none)ev.push({l:found>=E.survey_since?"b":"c",k:"survey",w:fs_,sp:fs_});
 if(/eDNA sample[^·]*brook trout found/.test(t)&&!r.stk)ev.push({l:"c",k:"edna",w:"brook trout DNA found in the water",sp:"brook"});
 if(/Natural trout water, class VI|Trout water, designated use/.test(t))ev.push({l:"c",k:"use",w:"the state's water rules treat it as trout water",sp:""});
 r.ev=ev;}
// repeat surveys: USGS brook trout counts (Southeast), and Virginia DWR's observation records
{const P=new Map(),put=(i,y,yoy,src)=>{const m=P.get(i)||P.set(i,{y:new Set(),yoy:new Set(),src:new Set()}).get(i);m.y.add(y);if(yoy)m.yoy.add(y);m.src.add(src)};
 const rows=fs.readFileSync(D+"../fish/SE_BKT_SampleCounts.csv","utf8").split(/\r?\n/).slice(1);let used=0;
 for(const l of rows){const a=l.replace(/"([^"]*)"/g,(_,s)=>s.replace(/,/g,";")).split(",");const y=+a[3],x=+a[4];if(!(y>36.7&&y<39.02&&x>-81.03&&x<-77.77))continue;const i=snap(x,y,a[2],150);if(i<0)continue;const v=k=>+a[k]||0,yoy=v(10)+v(11)+v(12),ad=v(13)+v(14)+v(15);const yr=+a[6].split("/")[2];if(yoy+ad<=0||!(yr>0))continue;used++;put(i,yr,yoy>0,"USGS brook trout surveys")}
 let du=0;for(const f of read("../out/dwrobs.json")){const a=f.attributes,g=f.geometry&&f.geometry.rings&&f.geometry.rings[0];if(!g||a.SppBova!=="010052"||a.Obscure||!a.ObsDate)continue;const x=g.reduce((s,p)=>s+p[0],0)/g.length,y=g.reduce((s,p)=>s+p[1],0)/g.length;const nm=a.Waterbody||((a.LocDescription||"").split(";")[1]||"")||((/, (.*) in /.exec(a.Comments||"")||[])[1]||"");const i=snap(x,y,nm,150);if(i<0)continue;du++;put(i,new Date(a.ObsDate).getUTCFullYear(),false,"Virginia DWR survey records")}
 for(const[i,m]of P){const ys=[...m.y].sort(),last=ys.at(-1);const lev=ys.length>=2&&(m.yoy.size||ys.length>=3)&&last>=E.survey_since?"a":last>=E.survey_since?"b":"c";
  for(const[j,d]of along(i,1)){const r=R[j];if(d>0&&!(r.a>R[i].a*.4&&r.a<R[i].a*2.5))continue;if(r.stk&&!m.yoy.size)continue;r.ev.push({l:lev,k:"repeat",w:`surveys found brook trout in ${ys.length} year${ys.length>1?"s":""}, ${ys[0]}${ys.length>1?" to "+last:""}${m.yoy.size?", young fish included":""}`,sp:"brook",yrs:ys.length})}}
 console.log("USGS samples used",used,"DWR records used",du,"survey stretches",P.size)}
// citizen sightings, checked one by one
{const by=new Map();let on=0,off=0;for(const o of read("../out/inat.json")){if(!/fontinalis|mykiss|^Salmo trutta$/.test(o.t||"")||!o.ll)continue;const[y,x]=o.ll.split(",").map(Number),c=nearby(x,y,Math.max(400,Math.min(o.acc||400,1000)));if(!c.length)continue;const[i,d]=c[0],other=(c.find(([j])=>R[j].n!==R[i].n)||[0,1e9])[1];
  const why=o.cap?"captive":o.g!=="research"?"identification not confirmed":!o.ph?"no photo":o.ob?"location hidden":o.acc==null?"no location accuracy":o.acc>E.sighting_max_accuracy_m?"location only good to "+Math.round(o.acc*3.28/10)*10+" ft":d>E.sighting_max_distance_m?"not at the creek":other<o.acc?"could be the next creek":"";
  if(why)off++;else on++;for(const[j,dd]of along(i,1)){const m=by.get(j)||by.set(j,[]).get(j);m.push({ok:!why,why,y:(o.d||"").slice(0,4),u:o.u,t:o.t})}}
 for(const[i,L_]of by){const r=R[i],ok=L_.filter(x=>x.ok),ys=new Set(ok.map(x=>x.y)),us=new Set(ok.map(x=>x.u));const c=ys.size>=2&&us.size>=2&&!r.stk;r.ev.push({l:r.stk?"e":c?"c":"d",k:"sight",w:c?`${ok.length} verified sightings in ${ys.size} different years`:L_.length===1?(ok.length?"one verified sighting":"only one unconfirmed sighting"):ok.length?`${L_.length} sightings, ${ok.length} with a checked location`:`${L_.length} sightings, none with a confirmed location`,why:(L_.find(x=>x.why)||{}).why||"",sp:""})}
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
const lvl={a:0,b:1,c:2,d:3,e:4};
function run(hide=()=>false,useNone=true){
 for(const r of R){const h=hide(r);r.E=h?[]:[...r.ev].sort((x,y)=>lvl[x.l]-lvl[y.l]||(x.k==="patch")-(y.k==="patch"));let top=r.E[0]||null;
  // a patch covers a whole catchment, so it only counts where the stretch itself can hold trout
  if(top&&top.k==="patch"&&bestLim(r)<L.unlikely_limit)top=r.E.find(e=>e.k!=="patch")||null;
  if(top&&top.k==="repeat"&&top.l==="b"&&bestT(r)<L.unlikely_limit)top={...top,l:"c"};   // one survey year in water that is too warm: a passing fish
  r.top=top;r.conf=!!top&&(top.l==="a"||top.l==="b")&&!r.lake;
  // a gauge that reads clearly too warm beats a catchment patch, never a survey or a listing
  if(r.conf&&top.k==="patch"&&r.err<=1.2&&bestT(r)<.1)r.conf=false;
  const lim=bestLim(r);r.cls=r.lake?"lake":r.conf?"confirmed":r.stk?"stocked":lim>=L.likely_limit?"cold":bestT(r)<L.unlikely_limit?"warm":"unknown";
  if(r.dam&&r.T<=66&&r.err<=2.5&&!r.conf)r.cls="cold";}
 // nearest source of each kind along the water. Going up past a complete barrier is blocked; washing down is not
 const search=(kind,past=false)=>{const eff=new Float64Array(n).fill(Infinity),S=new Array(n);const h=[];const push=(e,i)=>{h.push([e,i]);let c=h.length-1;while(c){const p=(c-1)>>1;if(h[p][0]<=h[c][0])break;[h[p],h[c]]=[h[c],h[p]];c=p}},pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let c=0;for(;;){let m=c;const a=2*c+1,b=a+1;if(a<h.length&&h[a][0]<h[m][0])m=a;if(b<h.length&&h[b][0]<h[m][0])m=b;if(m===c)break;[h[m],h[c]]=[h[c],h[m]];c=m}}return t};
  R.forEach((r,i)=>{if(r.cls===kind){eff[i]=0;S[i]={to:i,mi:0,bar:[],f:1};push(0,i)}});
  while(h.length){const[e,i]=pop();if(e>eff[i])continue;const s=S[i];const go=(j,upw)=>{const r=R[j];if(r.lake)return;let f=s.f,bar=s.bar;if(upw){if(!past&&r.bar.some(b=>b.k==="complete"))return;for(const b of r.bar){f*=b.k==="complete"?1:b.k==="partial"?N_.partial_barrier_factor:N_.unassessed_dam_factor;bar=[...bar,b]}}
    const mi=s.mi+((R[i].mi||0)+(r.mi||0))/2,len=((R[i].mi||0)+(r.mi||0))/2*(r.cls==="warm"||bestT(r)<L.unlikely_limit?N_.warm_mile_counts_as:1);if(mi>N_.max_miles)return;const c=e+len-N_.fade_miles*Math.log(f/s.f);if(c<eff[j]-1e-9){eff[j]=c;S[j]={to:s.to,mi,bar,f};push(c,j)}};
   if(dn[i]>=0)go(dn[i],false);for(const u of up[i])go(u,true)}
  return{eff,S}};
 const X={confirmed:search("confirmed"),cold:search("cold"),stocked:search("stocked"),beyond:search("confirmed",true)};
 // cold water coming in from above: springs and cold side creeks, as a share of the low flow
 for(const i of order){const r=R[i];let q=r.sq||0,who=null;for(const u of up[i]){const t=R[u];const cold=t.cls==="confirmed"||t.cls==="cold";const add=(cold?(t.low||0):(t.cin||0))*Math.exp(-(r.mi||0)/N_.cold_inflow_fade_miles);if(add>0&&(!who||add>who.q))who={q:add,i:cold?u:t.cinw};q+=add}r.cin=q;r.cinw=who?who.i:null}
 for(const r of R)score(r,X,useNone);
 return R}
// what a creek runs into: the first clearly bigger water below it, up to 15 miles
const receiving=r=>{let c=r.i,d=0;const nm=r.n;while(dn[c]>=0&&d<15){d+=R[c].mi||0;c=dn[c];const t=R[c];if(t.lake)return{r:t,d};if(t.n&&t.n!==nm&&t.a>r.a*1.5)return{r:t,d}}return null};
const HF=K.score.habitat_floor;
function score(r,X,useNone){
 const p=r.fxp,v=k=>p[k]==="-"||p[k]===undefined?null:+p[k];let B=1,H=1,Ch=1,Ac=1,c1=null,tw=false,area=r.a;for(const k of p.slice(8)){const x=+k.slice(1);if("cdu".includes(k))Ch=.2;else if(k==="a")Ac=.2;else if(k==="w")tw=true;else if(k[0]==="B")B=x;else if(k[0]==="H")H=x;else if(k[0]==="A")area=x}
 const terrain=(v(4)??20)/100,can=clip((v(3)??0)/100),shade=clip((1-(1-terrain)*(1-.8*can))/.45),north=clip(((v(5)??0)/100+.15)/.3),rem=clip(((v(6)||0)+(v(7)||0))/120);
 const recv=receiving(r);r.recv=recv;const s1=X.confirmed.S[r.i],e1=X.confirmed.eff[r.i],s2=X.cold.S[r.i],e2=X.cold.eff[r.i],e3=X.stocked.eff[r.i],g=e=>isFinite(e)?Math.exp(-e/N_.fade_miles):0,W=N_.source_weight;
 const pC=W.confirmed*g(e1),pK=r.cls==="cold"?W.cold:W.cold*g(e2),pS=W.stocked*g(e3),cin=r.low?clip(r.cin/r.low):0;
 const conn=r.conf?1:clip(Math.max(pC,pK,pS,W.cold*cin));r.pC=pC;r.cinS=cin;
 const warmDown=!!recv&&recv.r.cls!=="confirmed"&&recv.r.cls!=="cold"&&bestT(recv.r)<L.unlikely_limit;r.warmDown=warmDown;
 const deadEnd=warmDown&&!r.conf&&!(r.top&&r.top.l==="c")&&cin<.1&&bestLim(r)<L.likely_limit&&pC<L.likely_connection;r.deadEnd=deadEnd;
 let best=null;for(const s of SP){let l=r.L[s];if(l.lim==null){if(!r.conf)continue;l={...l,lim:l.t}}const brook=s==="brook";const size=clip(Math.log(Math.max(area*(brook?6:1),1))/Math.log(50)),temp=clip((77-r.T)/9),gt=brook?12:8,gr=clip(1-Math.max(Math.max(1-r.gr,r.gr-gt),0)/10);
  const hab=.30*size+.30*(.5*temp+.35*shade+.15*north)+.15*gr+.25*rem;let lim=l.lim;const lv=r.top&&r.conf?r.top.l:null;const named=!r.conf||!r.top.sp||r.top.sp.includes(s);if(lv&&named)lim=1-(1-lim)*E.doubt_kept[lv];
  let C=N_.floor+(1-N_.floor)*conn;if(deadEnd)C*=N_.warm_dead_end_factor;let x=100*lim*C*(HF+(1-HF)*hab)*(r.top?E.factor[r.top.l]:1)*B*H*Ch*Ac;if(useNone&&r.none>=E.survey_since&&!r.conf)x*=E.no_trout_factor;if(!best||x>best.x)best={x,s,lim,raw:l,hab,C}}
 r.B=best;const lim=best?best.raw.lim:null;let lab;
 if(r.lake)lab="lake";else if(r.conf)lab="confirmed";else if(!best)lab="nodata";
 else if(Ch<1||Ac<1||lim<L.unlikely_limit||deadEnd)lab="unlikely";
 else if(lim>=L.likely_limit&&(pC>=L.likely_connection||cin>=.25&&r.sq>0)&&!(useNone&&r.none))lab="likely";
 else if(lim>=L.likely_limit||pC>=L.likely_connection||cin>=.1||(r.top&&r.top.l==="c"))lab=r.typical&&!(r.top&&r.top.l==="c")&&pC<L.likely_connection&&r.a<1.3?"nodata":"possible";
 else lab="nodata";
 r.lab=lab;let x=best?clip(best.x,0,100):null;if(lab==="unlikely"&&x!=null)x=Math.min(x,L.unlikely_score_cap);if(lab==="nodata"&&x!=null)x=Math.min(x,L.no_data_score_cap);r.ws=x==null?null:Math.round(x);
 // seasonal use is its own flag: a trout river within 5 mi, open, and this water clearly colder than the river in summer
 const st=X.stocked.S[r.i],src=[s1,st].filter(s=>s&&s.mi>0&&s.mi<=5).sort((a,b)=>a.mi-b.mi)[0];r.ref=!r.conf&&lab!=="likely"&&!r.lake&&src&&(R[src.to].T-r.T>=4)&&(r.dry||0)>=.2?src:null;
 // a complete barrier within 5 mi below a wild brook trout stretch can protect it
 r.guard=null;if(r.conf&&/brook/.test(r.top.sp||"")){let c=r.i,d=0;while(c>=0&&d<5){const b=R[c].bar.find(x=>x.k==="complete");if(b){r.guard={w:b.w[0].toUpperCase()+b.w.slice(1),d};break}d+=R[c].mi||0;c=dn[c]}}
 r.near={conf:s1,cold:s2,stk:st,beyond:X.beyond.S[r.i]};}
module.exports={R,dn,up,run,K,C0,bestLim,bestT,limF,D,receiving,nearby,along,SP};
if(require.main===module){run();const c={};for(const r of R)c[r.lab]=(c[r.lab]||0)+1;console.log(c)}
