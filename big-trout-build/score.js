// Big Trout score: gates, points, types for every reach. Weights are the one short list below. Run: node score.js
const fs=require("fs"),D=__dirname+"/";
const {R,falls}=JSON.parse(fs.readFileSync(D+"../R.json"));const dn=JSON.parse(fs.readFileSync(D+"dn.json"));
const W={cold:25,conn:20,hold:20,food:15,steady:10,oxygen:5,overlooked:5};                 // Andrew's starting weights
const LIM={brown:{m63:69.8,m7:73.9,x7:77.7,best:65},rainbow:{m63:69.8,m7:null,x7:75.2,best:62}};   // °F; rainbow's 63-day limit is borrowed from brown
const SPRING_CAP=3;                                                                        // °F: springs never cool the estimate more; best fit at 40 gauges (cal.js)
const ERR=3,ERRDAM=8,SPRING_EFOLD=3,FAR=15;                                                 // °F, °F, miles, miles: my assumptions
const only=(process.argv[2]||"").split(",").filter(Boolean);for(const k of only)W[k]=0;       // weight test: node score.js conn
const clip=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),F=c=>c*1.8+32,num=(s,re)=>{const m=re.exec(s||"");return m?+m[1].replace(/,/g,""):null};
const N=R.length,up=Array.from({length:N},()=>[]);dn.forEach((d,i)=>{if(d>=0)up[d].push(i)});
const order=[...R.keys()].sort((a,b)=>R[a].a-R[b].a||R[b].el-R[a].el);
const near=(pts,max)=>{const G=new Map(),k=(x,y)=>x+","+y;R.forEach((r,i)=>r.g.forEach(l=>l.forEach(p=>{const c=k(Math.floor(p[0]*100),Math.floor(p[1]*100));(G.get(c)||G.set(c,[]).get(c)).push([p[0],p[1],i])})));
 return pts.map(([x,y])=>{let b=-1,bd=max;const X=Math.floor(x*100),Y=Math.floor(y*100);for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of G.get(k(X+a,Y+c))||[]){const d=Math.hypot((q[0]-x)*88000,(q[1]-y)*111200);if(d<bd){bd=d;b=q[2]}}return b})};
// ---- per-reach readings
for(const r of R){r.low=num(r.dq,/low flow about ([\d.,]+) cfs/);r.dry=num(r.dq,/([\d.,]+) cfs in a drought year/);r.dam=/releases set the flow/.test(r.dq);r.kept=num(r.dq,/kept flowing (\d+)%/);
 r.lake=/^reservoir|^lake/.test(r.dq||"");r.est=F(+r.fx.split(" ")[2]);r.can=+r.fx.split(" ")[3]||0;r.lime=num(r.dr,/^(\d+)%/)||0;r.cls=(r.dq||"").split(" · ")[0].split(" (")[0];}
// ---- springs with a measured temperature (Virginia DEQ springs database)
const S={};for(const m of JSON.parse(fs.readFileSync(D+"spr.json"))){const s=S[m.DEQ_NUM]??={x:m.LONGNAD83D,y:m.LATNAD83DD,t:[],q:[]};if(m.Temp_Water>0)s.t.push(m.Temp_Water);const g=parseFloat(m.DISCHARGE1);if(g>0)s.q.push(g/448.83)}
const md=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
const sp=Object.entries(S).filter(([,s])=>s.t.length&&s.q.length).map(([id,s])=>({id,x:s.x,y:s.y,t:F(md(s.t)),q:md(s.q)})).filter(s=>s.t<62&&s.q>=.05);
const sr=near(sp.map(s=>[s.x,s.y]),200);const H=new Float64Array(N);sr.forEach((i,k)=>{if(i<0)return;(R[i].spr??=[]).push(sp[k])});
let snapped=sr.filter(i=>i>=0).length;
for(const i of order){const r=R[i];let h=0,q=0;for(const u of up[i]){h+=H[u];q+=R[u].sq||0}for(const s of r.spr||[]){h+=s.q*Math.max(0,r.est-s.t);q+=s.q}h*=Math.exp(-(r.mi||0)/SPRING_EFOLD);q*=Math.exp(-(r.mi||0)/SPRING_EFOLD);H[i]=h;r.sq=q;r.cool=r.low?clip(h/Math.max(r.low,q),0,SPRING_CAP):0;}
// ---- temperature: gauge, then the map's estimate cooled by measured springs
for(const g of JSON.parse(fs.readFileSync(D+"gauge.json"))){if(g.est&&Math.abs((g.m63||g.est)-g.est)>12&&!g.dam)continue;if(g.m63==null)continue;const lim=g.dam?20:2,A=R[g.r].a;
 const put=(i,d,dir)=>{(R[i].gz??=[]).push({g,d,dir})};let i=g.r,d=0;put(i,0,"at");while(dn[i]>=0){d+=(R[i].mi||0);i=dn[i];if(d>lim||(g.dam?!R[i].dam:R[i].a>A*1.25))break;put(i,d,"below")}
 i=g.r;d=0;for(;;){const u=up[i].filter(j=>R[j].a>R[i].a*.6).sort((a,b)=>R[b].a-R[a].a)[0];if(u==null)break;d+=R[i].mi||0;i=u;if(d>lim||(g.dam?!R[i].dam:R[i].a<A*.8))break;put(i,d,"above")}}
for(const r of R){const e=r.est-r.cool,z=(r.gz||[]).sort((a,b)=>a.d-b.d),at=z[0];let T=null;
 if(at){const a=z.find(o=>o.dir==="below"),b=z.find(o=>o.dir==="above");
  if(at.dir==="at"||at.d<=2)T={v:at.g.m63,m7:at.g.m7,x7:at.g.x7,err:at.d<.3?0:1,src:at.d<.3?"measured":"measured nearby",g:at.g.id,d:at.d};
  else if(a&&b&&a.g!==b.g){const f=a.d/(a.d+b.d),m=k=>a.g[k]!=null&&b.g[k]!=null?a.g[k]*(1-f)+b.g[k]*f:null;T={v:m("m63"),m7:m("m7"),x7:m("x7"),err:1.5,src:"between two gauges",g:a.g.id+"+"+b.g.id,d:Math.min(a.d,b.d)}}
  else if(at.d<=5)T={v:at.g.m63,m7:at.g.m7,x7:at.g.x7,err:2.5,src:"gauge "+at.d.toFixed(0)+" mi away",g:at.g.id,d:at.d}}
 r.T=T||{v:e,m7:null,x7:null,err:r.dam?ERRDAM:ERR,src:r.cool>1?"estimate, cooled by measured springs":"estimate"};}
// ---- water quality: Virginia DEQ 2024 impaired rivers that are fish problems, not swimming ones
const deq=JSON.parse(fs.readFileSync(D+"deq.json"));{const P=[],w=[];for(const f of deq){const c=f.attributes.Causes||"",k=[/temperature/i.test(c)&&"temperature",/\bpH\b|acid/i.test(c)&&"acid water",/dissolved oxygen/i.test(c)&&"low oxygen",/sediment|turbid|solids/i.test(c)&&"silt",/benthic|bioassess/i.test(c)&&"poor insect life"].filter(Boolean);if(!k.length||!f.geometry)continue;
 for(const l of f.geometry.paths)for(let i=0;i<l.length;i+=1){P.push(l[i]);w.push(k)}}const n=near(P,60),cnt=new Map();n.forEach((i,j)=>{if(i<0)return;const m=cnt.get(i)||cnt.set(i,{}).get(i);for(const k of w[j])m[k]=(m[k]||0)+1});for(const[i,m]of cnt){const k=Object.keys(m).filter(x=>m[x]>=2);if(k.length)R[i].wq=k}}
for(const r of R)if(/acid/.test(r.flags||""))(r.wq??=[]).includes("acid water")||r.wq.push("acid water");
const WQ={temperature:0,"acid water":15,"low oxygen":15,silt:5,"poor insect life":8};
// ---- falls on a reach
{const n=near(falls.map(f=>f.ll),40);falls.forEach((f,j)=>{const i=n[j];if(i<0||f.s==="steep reach")return;const h=f.h??f.hm??null;if(f.l==="falls"||(h>=2&&(f.cf??2)>=2))(R[i].fall??=[]).push({n:f.name||f.s||"drop",h,sure:f.l==="falls"})})}
// ---- quality trout river: trophy or tailwater rules, or state-listed wild brown/rainbow. Stocking alone never counts
{const Z=JSON.parse(fs.readFileSync(D+"../ext/dwr/l1.json")).features.filter(f=>f.properties.Designation==="SR"&&/16"|20|24"|Brown/i.test(f.properties.Notes||""));const P=[],o=[];for(const f of Z){const g=f.geometry.type[0]==="M"?f.geometry.coordinates:[f.geometry.coordinates];for(const l of g)for(const p of l){P.push(p);o.push(f.properties.Waterbody)}}
 near(P,60).forEach((i,j)=>{if(i>=0&&R[i].a>=10&&o[j]!=="Roaring Run")R[i].trophy=o[j]})}
for(const r of R){const c=/Wild trout stream, class (I{1,3}|IV) \(([^)]*)\)/.exec(r.tr||""),wild=c&&/brown|rainbow/.test(c[2]),smp=!r.st&&/fish sample \d+: [^·]*(brown|rainbow)/.test(r.tr||"");
 r.wildBR=!!(wild||smp);r.qual=r.lake?0:r.trophy?1:wild&&r.a>=40&&/^I{1,2}$/.test(c[1])?1:(wild&&r.a>=15)||(smp&&r.a>=25)?.7:0;if(r.qual&&r.T.err<=1&&r.T.v>LIM.brown.m63)r.qual*=.5;}
// ---- the way to the nearest quality river
const pathTo=i=>{let d=0,c=i,un=0;const bar=[],seen=new Set();const add=b=>{const k=b.t+b.at.toFixed(1);if(![...bar].some(x=>x.t===b.t&&Math.abs(x.at-b.at)<.25)){bar.push(b)}};const pend=[];
 for(let n=0;n<400;n++){const r=R[c];if(r.qual&&n>0||r.qual&&n===0){const b=pend.filter(p=>p.at<=d-.02||(n>0&&p.at<=d+.05));b.forEach(add);return{to:c,d,un,bar}}
  if(r.lake&&n>0)return null;
  if(r.bd){const mi=num(r.bd,/Inventory: ([\d.]+) mi down/),kind=/^(\w+)/.exec(r.bd)[1];if(mi!=null){pend.push({t:kind+(/complete barrier/.test(r.bd)?" (complete)":" (partial)"),full:/complete barrier/.test(r.bd),at:d+mi});}un=Math.max(un,num(r.bd,/past (\d+) crossing/)||0)}
  for(const f of r.fall||[])if(n>0||true)pend.push({t:f.n+(f.h?" ≈"+Math.round(f.h*3.28)+" ft":""),full:f.h==null?f.sure:f.h>=2.5,at:d+(r.mi||0)/2,fall:1});
  if(r.gr>15&&r.mi>.1)pend.push({t:"very steep channel",full:false,at:d+(r.mi||0)/2});
  if(/mostly dry|seasonal/.test(r.cls)&&n>0)pend.push({t:"dry stretch",full:false,at:d+(r.mi||0)/2});
  d+=r.mi||0;if(d>FAR||dn[c]<0)return null;c=dn[c]}return null};
// ---- gates
const gateT=(r,s)=>{const L=LIM[s],T=r.T;if(T.err<=1&&((L.m7&&T.m7>L.m7)||(T.x7&&T.x7>L.x7)))return"Fail";let g=T.v-T.err>L.m63?"Fail":T.v+T.err<=L.m63?"Pass":"Unsure";if(g==="Pass"&&(r.wq||[]).includes("temperature")&&T.err>1)g="Unsure";return g};
const gateW=r=>/mostly dry|seasonal/.test(r.cls)||(r.dry!=null&&r.dry<.3)?"Fail":r.dry==null?"Unsure":r.dry<1||(r.kept!=null&&r.kept<90)||/intermittent/.test(r.dq.split(" · ").pop())?"Unsure":"Pass";
const cold=(v,s)=>v<50?.6:v<55?.6+.4*(v-50)/5:clip((69.8+1-v)/(70.8-LIM[s].best));
const sinu=r=>{let L=0,E=0;for(const l of r.g){if(l.length<3)continue;for(let k=1;k<l.length;k++)L+=Math.hypot((l[k][0]-l[k-1][0])*88,(l[k][1]-l[k-1][1])*111.2);E+=Math.hypot((l.at(-1)[0]-l[0][0])*88,(l.at(-1)[1]-l[0][1])*111.2)}return E>0?L/E:1};
const parts=(r,type,s,P,extra={})=>{const p={},T=extra.T||r.T,river=extra.river||r;
 p.cold=W.cold*(.8*cold(T.v,s)+.2*clip(r.can/80));
 p.conn=P?W.conn*R[P.to].qual*(1-P.d/FAR)*P.bar.reduce((f,b)=>f*(b.full?0:.6),1)*(P.un?.85:1):0;
 const gr=river.gr,hg=gr<=2?clip(.6+gr*.4):clip(1-(gr-2)/5),sn=clip((sinu(river)-1)/.5),vol=clip(Math.log10((river.dry||.05)/.5)/2);
 p.hold=W.hold*(type==="SEASONAL"?.6*hg+.4*sn:.5*vol+.3*hg+.2*sn);
 p.food=W.food*(type==="SEASONAL"?clip(river.lime/60):.6*clip(river.lime/60)+.4*clip(Math.log10(river.a/5)/1.6));
 p.steady=r.dam||!r.q||r.dry==null?null:W.steady*clip((r.dry/r.q-.04)/.26);
 p.oxygen=W.oxygen*(river.gr<.3?.4+river.gr*2:river.gr<=4?1:clip(1-(river.gr-4)/6));
 const listed=!!(r.tr&&/class|stocked|Special/i.test(r.tr)),hike=num(r.acc,/hike (\d+) min/)||0;
 p.overlooked=W.overlooked*((r.n?0:.4)+(listed||r.st?0:.3)+.3*clip(hike/45));
 let tot=0,av=0;for(const k in p)if(p[k]!=null){tot+=p[k];av+=W[k]}const pen=(r.wq||[]).reduce((a,k)=>a+WQ[k],0)+(gateW(r)==="Unsure"&&r.el>750&&!r.sq?3:0);
 return{p,pen,av,score:clip(100*tot/av-pen,0,100)}};
const C=[];const add=(r,type,P,X={})=>{const b=parts(r,type,"brown",P,X),q=parts(r,type,"rainbow",P,X);C.push({i:r.id,type,P,X,b,q,s:Math.max(b.score,q.score),sp:b.score>=q.score?"brown":"rainbow"})};
for(const r of R){if(r.lake)continue;const P=pathTo(r.id);r.P=P;const gt=gateT(r,"brown"),gw=gateW(r);r.gt=gt;r.gw=gw;r.gtr=gateT(r,"rainbow");
 const open=P&&!P.bar.some(b=>b.full);
 const joins=open&&P.d>0&&P.d<=5&&r.a<40&&r.gr<=6;                                     // small creek beside a trout river: resident only if both gates pass
 if(gt!=="Fail"&&gw!=="Fail"&&!(joins&&(gt==="Unsure"||gw==="Unsure")))add(r,"RESIDENT",P);
 else if(open&&P.d>0&&P.d<=5&&gw!=="Fail"&&r.gr<=6&&(r.dry||0)>=.3){const rv=R[P.to],cool=rv.T.v-r.T.v;const why=cool>=4?"cold-water refuge":r.gr>=.5&&r.gr<=4?"spawning":"high-water feeding";add(r,"SEASONAL",P,{why,cool});}}
// confluence: a warm-ish trout river where a clearly colder creek comes in
for(const r of R){if(!r.qual||r.a<40||r.lake)continue;for(const u of up[r.id]){const t=R[u];if(t.a>r.a*.5||t.lake||t.dam)continue;const dT=r.T.v-t.T.v;if(dT<4||!(t.dry>=.5)||t.dry<(r.dry||0)*.02||t.T.v>67||r.T.v<66)continue;add(r,"CONFLUENCE",{to:r.id,d:0,un:0,bar:[]},{T:{v:t.T.v,err:t.T.err,src:t.T.src},river:r,trib:t.id,dT,proven:t.T.err<=1});}}
module.exports={R,C,up,dn,W,LIM,near,num,snapped,sinu,pathTo,gateT,gateW,parts};
if(require.main===module){const c={};for(const r of R){const k=r.gt+"/"+r.gw;c[k]=(c[k]||0)+1}console.log("gates temp/water",c,"springs snapped",snapped,"of",sp.length,"qual reaches",R.filter(r=>r.qual).length,"wq",R.filter(r=>r.wq).length);const t={};for(const x of C)t[x.type]=(t[x.type]||0)+1;console.log(t);
 const seen=new Set();let n=0;for(const x of C.sort((a,b)=>b.s-a.s)){const r=R[x.i],k=x.type[0]+(r.n||"u"+r.k+Math.round(r.x*30)+Math.round(r.y*30))+r.d;if(seen.has(k))continue;seen.add(k);const rv=x.P&&R[x.P.to];console.log(++n,x.s.toFixed(0),x.type.slice(0,4),x.X.why||(x.X.trib!=null?"at "+(R[x.X.trib].n||"unnamed")+(x.X.proven?" proven":" possible"):""),"|",r.n||"(unnamed)",">",r.k,"|",r.a.toFixed(0)+"km2",r.T.v.toFixed(0)+"F±"+r.T.err,r.T.src,r.gt,r.gw,"dry",r.dry,"gr",r.gr,"|to",rv?(rv.n||"unnamed")+" "+x.P.d.toFixed(1)+"mi":"-",x.P?x.P.bar.map(b=>b.t).join(";"):"","|",Object.entries(x.b.p).map(([k,v])=>k.slice(0,4)+(v==null?"-":v.toFixed(0))).join(" "),"-"+x.b.pen,r.wq||"");if(n>=55)break}}
