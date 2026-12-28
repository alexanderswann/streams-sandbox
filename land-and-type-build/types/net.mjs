// springs with measured flow, passed down the creek network: how much of a creek's low flow is measured spring water
import fs from 'fs';const J=f=>JSON.parse(fs.readFileSync(f));const F=J('fl.json'),match=J('match.json'),R=J('reach.json');
const M=111320,cs=Math.cos(38*Math.PI/180),X=p=>[p[0]*M*cs,p[1]*M],C=500,G=new Map();
F.forEach((f,i)=>f[6].forEach(l=>{for(let k=0;k+1<l.length;k++){const a=X(l[k]),b=X(l[k+1]);for(let x=Math.floor(Math.min(a[0],b[0])/C);x<=Math.floor(Math.max(a[0],b[0])/C);x++)for(let y=Math.floor(Math.min(a[1],b[1])/C);y<=Math.floor(Math.max(a[1],b[1])/C);y++){const q=x+','+y;G.has(q)||G.set(q,[]);G.get(q).push([i,a,b])}}}));
const sd=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
export const near=(lon,lat,r)=>{const p=X([lon,lat]),cx=Math.floor(p[0]/C),cy=Math.floor(p[1]/C),n=Math.ceil(r/C),o=new Map();for(let x=cx-n;x<=cx+n;x++)for(let y=cy-n;y<=cy+n;y++)for(const[i,a,b]of G.get(x+','+y)||[]){const d=sd(p,a,b);if(d<=r&&d<(o.get(i)??1e9))o.set(i,d)}return[...o].sort((a,b)=>a[1]-b[1])};
const K=p=>p[0].toFixed(4)+','+p[1].toFixed(4),st=new Map();F.forEach((f,i)=>{const k=K(f[6][0][0]);st.has(k)||st.set(k,[]);st.get(k).push(i)});
export const dn=F.map((f,i)=>{const c=(st.get(K(f[6].at(-1).at(-1)))||[]).filter(j=>j!==i);return c.length?c.sort((a,b)=>F[b][2]-F[a][2])[0]:-1});
// springs
const med=a=>[...a].sort((x,y)=>x-y)[a.length>>1],by={};
for(const r of J('deq.json')){const g=+r.DISCHARGE1;if(!(g>0))continue;(by['VA '+r.DEQ_NUM]??={lat:r.LATNAD83DD,lon:r.LONGNAD83D,g:[],t:[]}).g.push(g);if(r.Temp_Water>0)by['VA '+r.DEQ_NUM].t.push(r.Temp_Water)}
for(const r of J('wv.json'))if(r.gal_min>0&&!/Sinks of Gandy/.test(r.Spring))by['WV '+r.No+' '+r.Spring]={lat:r.Latitude,lon:r.Longitude,g:[r.gal_min],t:[]};
const add=new Float64Array(F.length),big=new Map();let on=0,off=0;const SPR=[];
for(const k in by){const s=by[k];const cfs=med(s.g)/448.83,h=near(s.lon,s.lat,500)[0];if(!h){off++;continue}on++;add[h[0]]+=cfs;SPR.push([k,+cfs.toFixed(2),s.g.length,F[h[0]][1],Math.round(h[1]),h[0]])}
const sum=Float64Array.from(add),deg=new Int32Array(F.length);dn.forEach(d=>d>=0&&deg[d]++);const Q=[];deg.forEach((d,i)=>d||Q.push(i));let seen=0;for(let z=0;z<Q.length;z++){const i=Q[z];seen++;const d=dn[i];if(d>=0){sum[d]+=sum[i];if(!--deg[d])Q.push(d)}}
console.log('springs with flow on a creek',on,'too far',off,'network done',seen,'of',F.length);
export{F,sum,R,match,SPR};export const ix=new Map(F.map((f,i)=>[f[0],i]));
if(process.argv[1].endsWith('net.mjs')){console.log('biggest',SPR.sort((a,b)=>b[1]-a[1]).slice(0,40).map(s=>s.slice(0,5).join('|')).join('\n'));
 const o={};for(const r of R){const i=ix.get(match[r[0]]);if(i==null)continue;o[r[0]]=[+sum[i].toFixed(2),F[i][3],F[i][4]]}fs.writeFileSync('sprshare.json',JSON.stringify(o));
 const g={};for(const r of R){const v=o[r[0]];if(!v||!r[1]||!v[0])continue;const k=r[1]+' > '+r[2];(g[k]??=[]).push([v[0]/(v[1]||1e9),v[0],v[1],r[3]/259])}
 console.log('named creeks where measured springs are a large share of modeled August flow');for(const[k,v]of Object.entries(g).map(([k,v])=>[k,v.sort((a,b)=>b[3]-a[3])[0]]).sort((a,b)=>b[1][0]-a[1][0]).slice(0,70))console.log(k,'share',v[0].toFixed(2),'springs cfs',v[1],'aug',v[2],'mi2',v[3].toFixed(1))}
