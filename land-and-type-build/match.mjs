import fs from 'fs';const F=JSON.parse(fs.readFileSync('fl.json')),R=JSON.parse(fs.readFileSync('reach.json')),D=JSON.parse(fs.readFileSync('dams.json'));
const M=111320,cs=Math.cos(38*Math.PI/180),X=p=>[p[0]*M*cs,p[1]*M];const G=new Map(),C=400;
const lines=F.map(f=>f[6].map(l=>l.map(X)));
lines.forEach((ls,i)=>ls.forEach(l=>{for(let k=0;k+1<l.length;k++){const a=l[k],b=l[k+1];for(let x=Math.floor(Math.min(a[0],b[0])/C);x<=Math.floor(Math.max(a[0],b[0])/C);x++)for(let y=Math.floor(Math.min(a[1],b[1])/C);y<=Math.floor(Math.max(a[1],b[1])/C);y++){const q=x+','+y;let s=G.get(q);if(!s)G.set(q,s=[]);s.push([i,a,b])}}}));
const sd=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)};
const near=(p,r)=>{const o=new Map(),cx=Math.floor(p[0]/C),cy=Math.floor(p[1]/C),k=Math.ceil(r/C);for(let x=cx-k;x<=cx+k;x++)for(let y=cy-k;y<=cy+k;y++)for(const[i,a,b]of G.get(x+','+y)||[]){const d=sd(p,a,b);if(d<r&&d<(o.get(i)??1e9))o.set(i,d)}return o};
const out={};let un=0,far=0;
for(const r of R){const score=new Map();let n=0;for(const l of r[9])for(const f of[.1,.5,.9]){const p=X(l[Math.min(l.length-1,Math.floor(l.length*f))]);n++;for(const[i,d]of near(p,250)){const e=score.get(i)||[0,0];e[0]++;e[1]+=d;score.set(i,e)}}
 let best=null,bs=1e9;for(const[i,[c,d]]of score){const ar=r[3]>0&&F[i][2]>0?Math.abs(Math.log(r[3]/100/F[i][2])):1;const s=d/c+120*(n-c)/n*2+80*Math.min(3,ar)+(r[1]&&F[i][1]&&r[1]!==F[i][1]?60:0);if(s<bs){bs=s;best=i}}
 if(best===null||bs>330){un++;continue}out[r[0]]=F[best][0]}
console.log('unmatched',un,'of',R.length,'area unit check',JSON.stringify(R.filter(r=>r[1]==='Mossy Creek'&&r[7]>3830000).slice(0,3).map(r=>[r.slice(0,9),out[r[0]],F.find(f=>f[0]===out[r[0]])?.slice(0,4)])));
fs.writeFileSync('match.json',JSON.stringify(out));
// downstream links
const K=p=>p[0].toFixed(4)+','+p[1].toFixed(4),st=new Map();F.forEach((f,i)=>{const k=K(f[6][0][0]);if(!st.has(k))st.set(k,[]);st.get(k).push(i)});
const dn=F.map((f,i)=>{const l=f[6].at(-1);const c=(st.get(K(l.at(-1)))||[]).filter(j=>j!==i);return c.length?c.sort((a,b)=>F[b][2]-F[a][2])[0]:-1});console.log('links',dn.filter(x=>x>=0).length);
const len=i=>lines[i].reduce((s,l)=>s+l.reduce((t,p,k)=>k?t+Math.hypot(p[0]-l[k-1][0],p[1]-l[k-1][1]):0,0),0)/1609;
const T={};for(const d of D){if(!(d[4]>=25&&d[5]>=100))continue;const A=d[6]*2.59;let b=null,s0=1e9;for(const[i,q]of near(X([d[3],d[2]]),600)){const s=q+(A>0?200*Math.min(3,Math.abs(Math.log((F[i][2]||.01)/A))):0);if(s<s0){s0=s;b=i}}if(b===null)continue;
 let i=b,m=0;const path=[];for(let g=0;g<400&&i>=0;g++){path.push([F[i][0],+m.toFixed(1),F[i][2],F[i][5]]);m+=len(i);if(m>30)break;i=dn[i]}T[d[8]+'|'+d[0]]={d,fa:F[b][2],s:Math.round(s0),path}}
fs.writeFileSync('damtrace.json',JSON.stringify(T));for(const k of Object.keys(T).filter(k=>/Gathright|Philpott|76$|Pedlar|Moores|Sugar Hollow|81c|Elkhorn|Upper North/.test(k)))console.log(k,T[k].d[6]*2.59|0,'fl',T[k].fa|0,T[k].s,T[k].path.length,T[k].path.at(-1)[1]);
