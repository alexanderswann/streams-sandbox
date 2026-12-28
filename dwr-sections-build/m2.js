// DWR sections -> our reaches: whole reaches by id, part reaches cut where the section starts or ends
const fs=require("fs");const R=JSON.parse(fs.readFileSync("dwr/reaches.json"));const G=JSON.parse(fs.readFileSync("dwr/raw.geojson")).features;
const KX=111320*Math.cos(37.95*Math.PI/180),KY=110990;const P=([x,y])=>[(x+79.4)*KX,(y-37.9)*KY],U=([x,y])=>[+(x/KX-79.4).toFixed(6),+(y/KY+37.9).toFixed(6)];
const H=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(const r of R){r.pp=r.parts.map(l=>l.map(P));r.len=0;r.pp.forEach(l=>{for(let i=0;i+1<l.length;i++)r.len+=H(l[i],l[i+1])})}
const C=500,grid=new Map();R.forEach((r,i)=>{const s=new Set();r.pp.forEach(l=>l.forEach(([x,y])=>s.add(Math.floor(x/C)+","+Math.floor(y/C))));s.forEach(k=>(grid.get(k)||grid.set(k,[]).get(k)).push(i))});
const near=p=>{const s=new Set(),gx=Math.floor(p[0]/C),gy=Math.floor(p[1]/C);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)(grid.get((gx+a)+","+(gy+b))||[]).forEach(i=>s.add(i));return s};
// nearest point of a set of lines: distance, and whether it is past a line's end
const proj=(p,ls)=>{let b={d:1e9};ls.forEach((l,k)=>{for(let j=0;j+1<l.length;j++){const X=l[j+1][0]-l[j][0],Y=l[j+1][1]-l[j][1],L=X*X+Y*Y||1e-9,t0=((p[0]-l[j][0])*X+(p[1]-l[j][1])*Y)/L,t=Math.max(0,Math.min(1,t0)),d=H(p,[l[j][0]+t*X,l[j][1]+t*Y]);if(d<b.d-1e-6)b={d,k,past:(j===0&&t0<-1e-9)||(j===l.length-2&&t0>1+1e-9),end:j===0&&t0<0?0:1}}});return b};
const norm=s=>(s||"").toLowerCase().replace(/\(.*?\)/g," ").replace(/['’.]/g,"").replace(/,\s*(nf|sf|north fork|south fork)\b/,(m,a)=>" "+a).replace(/\bnf\b/,"north fork").replace(/\bsf\b/,"south fork").replace(/\bst\b/,"saint").replace(/\b(lower|upper|tailwater|c)\b/g," ").replace(/\s+/g," ").trim();
const ALIAS={"spring run":"pheasanty run","pounding mill creek":"ponding mill creek","runnett bag creek":"rennet bag creek","holliday creek":"holiday creek","slate lick run":"slate lick branch","south rockfish river":"south fork rockfish river","pads creek":"south fork pads creek"};
const key=n=>{n=norm(n);const m=/^(north|south) fork (.*)$/.exec(n);return n};
const dens=(l,s)=>{const o=[];for(let i=0;i+1<l.length;i++){const n=Math.max(1,Math.ceil(H(l[i],l[i+1])/s));for(let j=0;j<n;j++)o.push([l[i][0]+(l[i+1][0]-l[i][0])*j/n,l[i][1]+(l[i+1][1]-l[i][1])*j/n])}o.push(l[l.length-1]);return o};
const along=(l,q)=>{const L=[0];for(let j=0;j+1<l.length;j++)L.push(L[j]+H(l[j],l[j+1]));let j=1;while(j<l.length-1&&L[j]<q)j++;const t=(q-L[j-1])/(L[j]-L[j-1]||1);return[l[j-1][0]+(l[j][0]-l[j-1][0])*t,l[j-1][1]+(l[j][1]-l[j-1][1])*t]};
const T=120,FAR=300,rep=[],use=new Map();   // reach index -> covered intervals
for(const f of G){const raw=(f.geometry.type==="LineString"?[f.geometry.coordinates]:f.geometry.coordinates);const w=f.properties;
 // parts that touch are one line, so an inner joint is not taken for an end
 let ls=raw.map(l=>l.map(P));for(let go=true;go;){go=false;for(let i=0;i<ls.length&&!go;i++)for(let j=0;j<ls.length&&!go;j++)if(i!==j){const a=ls[i],b=ls[j];let m=null;if(H(a[a.length-1],b[0])<5)m=a.concat(b.slice(1));else if(H(a[a.length-1],b[b.length-1])<5&&i<j)m=a.concat(b.slice().reverse().slice(1));else if(H(a[0],b[0])<5&&i<j)m=a.slice().reverse().concat(b.slice(1));if(m){ls=ls.filter((_,k)=>k!==i&&k!==j);ls.push(m);go=true}}}
 const pts=ls.flatMap(l=>dens(l,10)),mi=ls.reduce((s,l)=>{for(let i=0;i+1<l.length;i++)s+=H(l[i],l[i+1]);return s},0)/1609.34;
 const votes=new Map(),dd=[];let far=0;const cand=new Set();
 for(const p of pts){let b=[1e9];for(const i of near(p)){const d=proj(p,R[i].pp).d;if(d<FAR)cand.add(i);if(d<b[0])b=[d,i]}if(b[0]>T)far++;else{dd.push(b[0]);votes.set(b[1],(votes.get(b[1])||0)+10)}}
 const row={id:w.OBJECTID,w:w.Waterbody.trim(),c:w.County.trim(),d:w.Designation,mi,far:far/pts.length,ls};rep.push(row);
 if(row.far>.98){row.st="off";continue}
 const byN={};votes.forEach((v,i)=>{const n=norm(R[i].p.n);byN[n]=(byN[n]||0)+v});const tot=[...votes.values()].reduce((a,b)=>a+b,0);
 let nm=norm(w.Waterbody);nm=ALIAS[nm]||nm;const names=new Set(Object.keys(byN).filter(n=>n&&(n===nm||byN[n]/tot>.1&&n.replace(/^(north|south|east|west) (fork|branch) /,"")===nm.replace(/^(north|south|east|west) (fork|branch) /,"")||byN[n]/tot>.25)));
 row.names=[...names].filter(n=>byN[n]/tot>.02);row.other=[...names].filter(n=>n!==nm&&byN[n]/tot>.02);
 dd.sort((a,b)=>a-b);row.med=dd[dd.length>>1];row.p95=dd[Math.floor(dd.length*.95)];
 const got=new Map();
 for(const i of cand){const r=R[i],named=names.has(norm(r.p.n)),v=(votes.get(i)||0)/r.len;const lone=!names.size&&(votes.get(i)||0)>=60;if(!named&&!(v>.5)&&!lone)continue;if(!named&&names.size&&r.p.n)continue;
  const cov=[];r.pp.forEach((l,k)=>{let s=0;const L=[0];for(let j=0;j+1<l.length;j++)L.push(L[j]+H(l[j],l[j+1]));const at=q=>{let j=1;while(j<l.length-1&&L[j]<q)j++;const t=(q-L[j-1])/(L[j]-L[j-1]||1);return[l[j-1][0]+(l[j][0]-l[j-1][0])*t,l[j-1][1]+(l[j][1]-l[j-1][1])*t]};const full=L[L.length-1],n=Math.max(2,Math.ceil(full/4));let a=null;
   for(let q=0;q<=n;q++){const pr=proj(at(full*q/n),ls),ok=(pr.past&&pr.d>3)||pr.d>=(named?FAR:T)?0:pr.d<T?1:2;if(a&&ok!==a[1]){cov.push([k,a[0],full*(q-(ok&&a[1]?0:1))/n,full,a[1]]);a=ok?[cov[cov.length-1][2],ok]:null}else if(ok&&!a)a=[full*q/n,ok];if(q===n&&a)cov.push([k,a[0],full,full,a[1]])}});
  if(cov.length)got.set(i,cov)}
 // the pieces within T of the section's line, and those further off (up to FAR) only where they join two of them; specks dropped
 {const ps=[];got.forEach((cov,i)=>cov.forEach(c=>{const l=R[i].pp[c[0]];ps.push({i,c,e:[along(l,c[1]),along(l,c[2])],n:c[2]-c[1]})}));
  const group=q=>{const u=q.map((_,j)=>j),f=j=>u[j]===j?j:f(u[j]);for(let a=0;a<q.length;a++)for(let b=a+1;b<q.length;b++)if(q[a].e.some(x=>q[b].e.some(y=>H(x,y)<25)))u[f(a)]=f(b);const m=new Map();q.forEach((x,j)=>{const k=f(j);(m.get(k)||m.set(k,[]).get(k)).push(x)});return[...m.values()]};
  const near1=group(ps.filter(x=>x.c[4]===1)),far=group(ps.filter(x=>x.c[4]===2)),keep=[],big=Math.max(0,...near1.map(g=>g.reduce((s,x)=>s+x.n,0)));
  near1.forEach(g=>{const n=g.reduce((s,x)=>s+x.n,0);if(n>=60||n===big)keep.push(g)});
  const add=far.filter(g=>keep.filter(k=>k.some(x=>x.e.some(a=>g.some(y=>y.e.some(b=>H(a,b)<25))))).length>1);row.bridge=add.reduce((s,g)=>s+g.reduce((s,x)=>s+x.n,0),0);
  got.clear();[...keep,...add].flat().forEach(x=>(got.get(x.i)||got.set(x.i,[]).get(x.i)).push(x.c))}
 row.reach=got.size;row.got=0;got.forEach((cov,i)=>{const r=R[i];let c=0;cov.forEach(x=>c+=x[2]-x[1]);row.got+=c;const u=use.get(i)||use.set(i,[]).get(i);cov.forEach(x=>u.push([x[0],x[1],x[2],x[3],row.id]))});row.got/=1609.34;
 // the section's own length covered by what was drawn
 const drawn=[...got.keys()].flatMap(i=>R[i].pp);let hit=0;pts.forEach(p=>{if(drawn.length&&proj(p,drawn).d<FAR)hit++});row.hit=hit/pts.length;
 row.st=row.hit<.98||Math.abs(row.got/mi-1)>.12||row.med>25?"check":"ok";
}
// output
const full=[],part=[];use.forEach((cov,i)=>{const r=R[i];let miss=0;r.pp.forEach((l,k)=>{let L=0;for(let j=0;j+1<l.length;j++)L+=H(l[j],l[j+1]);const iv=cov.filter(c=>c[0]===k).map(c=>[c[1],c[2]]).sort((a,b)=>a[0]-b[0]);let e=0;for(const[a,b]of iv){if(a>e)miss+=a-e;e=Math.max(e,b)}miss+=Math.max(0,L-e)});
 if(miss<15){full.push(r.id);return}
 const seg=[];r.pp.forEach((l,k)=>{const L=[0];for(let j=0;j+1<l.length;j++)L.push(L[j]+H(l[j],l[j+1]));const iv=cov.filter(c=>c[0]===k).map(c=>[c[1],c[2]]).sort((a,b)=>a[0]-b[0]),mg=[];for(const v of iv){const z=mg[mg.length-1];if(z&&v[0]<=z[1]+12)z[1]=Math.max(z[1],v[1]);else mg.push(v)}
  for(const[a,b]of mg){if(b-a<8)continue;const at=q=>{let j=1;while(j<l.length-1&&L[j]<q)j++;const t=(q-L[j-1])/(L[j]-L[j-1]||1);return[l[j-1][0]+(l[j][0]-l[j-1][0])*t,l[j-1][1]+(l[j][1]-l[j-1][1])*t]};seg.push([at(a),...l.filter((_,j)=>L[j]>a+.5&&L[j]<b-.5),at(b)].map(U))}});
 if(seg.length)part.push({id:r.id,p:r.p,seg,secs:[...new Set(cov.map(c=>c[4]))]})});
fs.writeFileSync("dwr/out.json",JSON.stringify({full,part,secs:[...use].map(([i,c])=>[R[i].id,[...new Set(c.map(x=>x[4]))]])}));fs.writeFileSync("dwr/rep.json",JSON.stringify(rep));
const c={};rep.forEach(r=>c[r.st]=(c[r.st]||0)+1);console.log(c,"full",full.length,"part",part.length,"mi",rep.reduce((s,r)=>s+(r.got||0),0).toFixed(1));
const show=r=>[r.id,r.w,r.c,r.d,"dwr "+r.mi.toFixed(2),"ours "+(r.got||0).toFixed(2),"hit "+(r.hit||0).toFixed(2),"med "+Math.round(r.med)+"/"+Math.round(r.p95),"["+(r.other||[]).join(",")+"]"].join(" | ");
rep.filter(r=>r.st==="check").forEach(r=>console.log("CHECK",show(r)));rep.filter(r=>r.st==="ok"&&r.other.length).forEach(r=>console.log("name",show(r)));
const bb=r=>r.ls.flat().map(U).some(([x,y])=>x>-80.97&&x<-77.84&&y>36.77&&y<38.95);rep.filter(r=>r.st==="off"&&bb(r)).forEach(r=>console.log("OFF in box",r.w,r.c,U(r.ls[0][0])));
