// Proposed stream types for every reach. Nothing here touches the map. RULE holds every threshold.
import fs from 'fs';import{near,F,sum,ix,match,R,dn,SPR}from'./net.mjs';const J=f=>JSON.parse(fs.readFileSync(f));
export const RULE={lime:40,limeBed:20,freeLime:20,slope:1,slopeLow:.3, // % limestone in the watershed (20 is enough where the creek also runs on it); % slope
 alkHi:80,alkLo:40,alkN:3,                 // mg/L as CaCO3, median
 n:10,sprRange:9.5,sprWinter:7.5,runoff:16,// temperature: samples per season; degC between winter and summer means
 fedRange:13,fedWinter:6.5,fedShare:.25,sprShare:1,sprMi2:30,   // measured springs as a share of August flow
 tailRange:13,tailSummer:20,fewN:4,near:.75};                   // a site speaks for the same creek until the watershed changes by a quarter
const D=J('det.json'),SP=J('springs.json').features.map(f=>f.geometry.coordinates),old={};new Function('window',fs.readFileSync('creek_facts.js','utf8'))(old);const C=old.CREEK_FACTS,lime=i=>(C.lime.charCodeAt(i)-48)*2;
const tr=J('damtrace.json');
// main upstream link
const up=new Int32Array(F.length).fill(-1);dn.forEach((d,i)=>{if(d>=0&&(up[d]<0||F[i][2]>F[up[d]][2]))up[d]=i});
// spring water measured three times or more, passed downstream
const sure=new Float64Array(F.length);for(const[,q,n,,,i0]of SPR)if(n>=3)for(let i=i0;i>=0;i=dn[i])sure[i]+=q;
// big dams: the creek below each, 10 miles or until the watershed doubles
const dam=new Map(),damAt=new Set();for(const k in tr){const{d,path,s}=tr[k];if(!(d[4]>=60&&d[5]>=5000&&d[6]>=5)&&!/Upper North River #76|Pedlar River Dam/.test(d[0])||s>250||/Tailings/.test(d[7]))continue;damAt.add(ix.get(path[0][0]));const far=/Philpott|Gathright/.test(d[0])?35:10;for(const[c,m,a]of path){if(m>far||a>2*path[0][2])break;const i=ix.get(c);if(!dam.has(i)||m<dam.get(i)[1])dam.set(i,[d[0].trim(),m,d[4],d[6]])}}
// measured sites, spread along their creek
const T=new Map(),A=new Map();const spread=(M,f,v,better)=>{const put=(i,o)=>{const w=M.get(i);if(!w||better(o,w))M.set(i,o)};put(f,{...v,far:0});for(const nx of[i=>damAt.has(i)?-1:dn[i],i=>damAt.has(i)?-1:up[i]]){let i=f,g=0;while((i=nx(i))>=0&&g++<60){const r=F[i][2]/F[f][2];if(r<RULE.near||r>1/RULE.near)break;put(i,{...v,far:Math.abs(Math.log(r))+.001*g})}}};
const good=s=>s.k==='daily'||Math.min(...s.c)>=RULE.n;
for(const s of J('sites.json'))if(s.k==='daily'||Math.min(...s.c)>=RULE.fewN)spread(T,s.f,{...s,g:good(s)},(a,b)=>a.g!==b.g?a.g:a.far<b.far-.02||(Math.abs(a.far-b.far)<=.02&&(a.k==='daily')>(b.k==='daily')));
if(fs.existsSync('alk.json')){const{S,P}=J('alk.json');const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1];const key=s=>String(s||'').toUpperCase().replace(/[^A-Z ]/g,' ').split(/\s+/).filter(x=>x.length>3&&!/^(CREEK|RIVER|BRANCH|FORK|NORTH|SOUTH|EAST|WEST|MIDDLE|LITTLE|NEAR|ROUTE|BRIDGE|ABOVE|BELOW|LICK|MILL|SPRING)$/.test(x));
 for(const id in P){const v=P[id].a.length>=RULE.alkN?P[id].a:P[id].h.length>=RULE.alkN?P[id].h:null,s=S[id];if(!v||!s)continue;const h=near(s[2],s[1],150);if(!h.length)continue;const n=String(s[0]).toUpperCase();let b=h.find(([i])=>key(F[i][1]).some(w=>n.includes(w)));if(!b)b=h[0][1]<60&&Math.max(...h.map(x=>F[x[0]][2]))<3*Math.max(.1,F[h[0][0]][2])?h[0]:null;if(b)spread(A,b[0],{id,n:s[0],v:med(v),c:v.length},(a,b)=>a.far<b.far)}}
const M=111320,cs=y=>Math.cos(y*Math.PI/180),sd=(p,a,b)=>{const k=M*cs(p[1]),ax=(a[0]-p[0])*k,ay=(a[1]-p[1])*M,dx=(b[0]-a[0])*k,dy=(b[1]-a[1])*M,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));return Math.hypot(ax+t*dx,ay+t*dy)};
// what an agency or study says for a stretch: [creek, test(km2, lat, lon), type or null (trait only), trait, words]
export const PUB=[
 ['Mossy Creek',(a,y,x)=>y>38.3&&x<-78.98,'S','l','Virginia DWR: "classic limestone creek", "spring creek", stable flows'],
 ['Jackson River',(a,y)=>a>=887.9&&a<=1145&&y<37.9515,'T','','Virginia DWR: tailwater, Gathright Dam to Covington'],
 ['Smith River',a=>a>=549,'T','','Virginia DWR: cold water released from Philpott Dam'],
 ['North River',(a,y,x)=>a>=61&&a<=66.5&&y<38.345&&x<-79.2,'T','','Virginia DWR: "North River Tailwaters", but its trout plan says the lake is too small and shallow for a cold release all year','m'],
 ['Buffalo Creek',(a,y,x)=>a>=105&&a<=230&&y>37.7&&y<37.78&&x<-79.49,'F','s','Virginia DWR: "spring-fed, freestone stream"'],
 ['South River',(a,y,x)=>a>=190&&a<=330&&y>37.98&&x>-79.02,null,'s','Virginia DWR: large springs cool it on the way to Waynesboro'],
 ['Second Creek',(a,y,x)=>a>=120&&y<37.75&&x<-80.4,null,'s','West Virginia DNR: "large spring-fed stream"'],
 ['Rich Creek',(a,y,x)=>a>=30&&x<-80.6&&y<37.45,null,'s','West Virginia DNR: "cold spring-fed stream"'],
 ['Spring Run',(a,y,x)=>y>38.9&&x<-78.9&&x>-79.3,'S','l','West Virginia agencies\' study: fed by the largest spring in the region, about 53 F'],
];
export function run(usePub=true){const type=[],conf=[],tra=[],why=[],raw=[];
 for(const r of R){const id=r[0],a=r[3]/100,y=r[7]/1e5,x=r[6]/1e5,gr=r[5]==null?null:r[5]/10,L=lime(id),bk=(D[id].bk||''),bed=/\(carbonate\)/.test(bk.split(' · ')[0]);let i=ix.get(match[id]);if(i!=null&&!(F[i][2]/a>.6&&F[i][2]/a<1.7))i=null;if(i!=null&&r[1]&&F[i][1]&&r[1].toUpperCase()!==F[i][1].toUpperCase())i=null;
  const t=i!=null?T.get(i):null,al=i!=null?A.get(i):null,dm=i!=null?dam.get(i):null,share=i!=null&&F[i][3]>0?sum[i]/F[i][3]:0,cfs=i!=null?sum[i]:0;
  let sp=null;for(const p of SP)if(Math.abs(p[1]-y)<.06&&Math.abs(p[0]-x)<.06)for(const l of r[9])for(let k=0;k+1<l.length;k++){const q=sd(p,l[k],l[k+1]);if(q<=300&&(sp==null||q<sp))sp=q}
  const steady=t&&!dm&&t.a<=RULE.sprRange&&t.w>=RULE.sprWinter&&(L>=20||bed),swing=t&&t.g&&t.a>=RULE.runoff,hard=al&&al.v>=RULE.alkHi,soft=al&&al.v<RULE.alkLo;
  const fed=!dm&&(share>=RULE.fedShare||(t&&t.g&&t.a<=RULE.fedRange&&t.w>=RULE.fedWinter&&(L>=20||bed)));
  const rock=L>=RULE.lime||(L>=RULE.limeBed&&bed),w=[];let T1='U',c='-',q=new Set();
  if(t)w.push(`water ${t.a} C between winter and summer (${t.k}, ${t.c.join('/')})`);if(al)w.push(`alkalinity ${al.v} (${al.c})`);if(share>=.1)w.push(`measured springs ${cfs.toFixed(1)} cfs, ${Math.round(share*100)}% of August flow`);if(dm)w.push(`${dm[1]} mi below ${dm[0]}`);
  if(dm&&t&&t.g&&t.a<=RULE.tailRange&&t.u<=RULE.tailSummer){T1='T';c='h'}
  else if(a>2600&&/^(New|Roanoke|Staunton) River$/.test(r[1])){T1='U';w.push('large river with several dams above it, and no agency type found')}
  else if(steady&&(t.g||rock)){T1='S';c=t.g?'h':'m'}
  else if(share>=RULE.sprShare&&rock&&a/2.59<=RULE.sprMi2&&gr!=null&&gr<=RULE.slope&&!(t&&t.g&&t.a>RULE.fedRange)){T1='S';c=sure[i]>=.5*sum[i]||(t&&t.g)?'m':'l'}
  else if((rock&&!soft)||(hard&&L>=RULE.limeBed)){T1='L';c=hard?'h':(sp!=null||share>=.1||(al&&al.v>=RULE.alkLo))&&L>=RULE.lime?'m':'l'}
  else if(rock&&soft){T1='U';w.push('rock says limestone, water does not')}
  else if(hard){T1='U';w.push('hard water without mapped limestone')}
  else if(bk&&gr!=null&&(gr>=RULE.slopeLow||swing)){T1='F';const cl=L<RULE.freeLime&&!bed;c=cl&&swing&&!dm?'h':cl&&(gr>=RULE.slope||swing||soft)&&!dm?'m':'l'}
  if(dm&&T1!=='T'&&c!=='-')c='l';
  if(fed&&T1!=='S')q.add('s');if(T1!=='L'&&T1!=='U'&&T1!=='F'&&(rock||hard))q.add('l');if(T1==='F'&&hard)q.add('l');if(dm&&T1!=='T')q.add('d');
  if(usePub){const p=PUB.find(p=>p[0]===r[1]&&p[1](a,y,x));if(p){if(p[2]){T1=p[2];c=p[5]||'h';if(T1==='T')q.delete('d')}else if(T1==='F'&&c==='h')c='m';for(const z of p[3])if(z!==(T1==='S'?'s':0))q.add(z);w.unshift(p[4])}}
  raw[id]={t,al,dm,share,cfs,sp,p:usePub?PUB.findIndex(p=>p[0]===r[1]&&p[1](a,y,x)):-1};type[id]=T1;conf[id]=c;tra[id]=[...q].sort().join('');why[id]=w.join('; ')}
 const by={};for(const r of R)if(r[1]&&r[3]>=2590)(by[r[1]]??=[]).push(r);const t0=[...type],c0=[...conf];
 for(const n in by){const g=by[n].filter(r=>'FLU'.includes(t0[r[0]])&&!/several dams/.test(why[r[0]])&&!(usePub&&PUB.some(p=>p[2]&&p[0]===n&&p[1](r[3]/100,r[7]/1e5,r[6]/1e5))));for(const r of g){const v={},cf={};let tot=0;for(const q of g){const a=q[3]/r[3];if(a<.85||a>1.18||Math.abs(q[7]-r[7])>9000||Math.abs(q[6]-r[6])>11000)continue;const k=t0[q[0]];v[k]=(v[k]||0)+1;(cf[k]??=[]).push(c0[q[0]]);tot++}
  const [k,m]=Object.entries(v).sort((a,b)=>b[1]-a[1])[0],i=r[0];if(k!==t0[i]&&m>=.6*tot&&tot>=4){type[i]=k;conf[i]=k==='U'?'-':'l';why[i]+='; same as the creek around it'}}}
 return{type,conf,tra,why,raw}}
export{R,C,lime,D,T,A,dam};
