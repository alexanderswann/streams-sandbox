// independent check of the packed file against DWR's raw lines
const fs=require("fs"),z=require("zlib");global.window={};eval(z.gunzipSync(fs.readFileSync(require("path").join(__dirname,"../docs/lexington_va/")+"dwr_streams.js.gz")).toString());
const S=window.DWR_STREAMS,R=new Map(JSON.parse(fs.readFileSync("dwr/reaches.json")).map(r=>[r.id,r])),G=JSON.parse(fs.readFileSync("dwr/raw.geojson")).features;
const KX=111320*Math.cos(37.95*Math.PI/180),KY=110990,P=([x,y])=>[x*KX,y*KY];const lines=[];let at=0;S.ids.forEach(d=>{at+=d;const r=R.get(at);r.parts.forEach(l=>lines.push({n:r.p.n,l:l.map(P)}))});
S.parts.forEach(([id,mz,p,ls])=>ls.forEach(l=>{let x=0,y=0;const o=[];for(let i=0;i<l.length;i+=2)o.push(P([(x+=l[i])/1e5,(y+=l[i+1])/1e5]));lines.push({n:p.n,l:o})}));
const sd=(p,a,b)=>{const X=b[0]-a[0],Y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*X+(p[1]-a[1])*Y)/(X*X+Y*Y||1)));return Math.hypot(a[0]+t*X-p[0],a[1]+t*Y-p[1])};
const dw=G.map(f=>({w:f.properties.Waterbody.trim(),id:f.properties.OBJECTID,ls:(f.geometry.type==="LineString"?[f.geometry.coordinates]:f.geometry.coordinates).map(l=>l.map(P))}));
const segs=[];dw.forEach(d=>d.ls.forEach(l=>{for(let i=0;i+1<l.length;i++)segs.push([l[i],l[i+1],d.w])}));
let tot=0,h={"<=30":0,"30-60":0,"60-120":0,">120":0};const bad={};for(const{n,l}of lines)for(let i=0;i+1<l.length;i++){const m=[(l[i][0]+l[i+1][0])/2,(l[i][1]+l[i+1][1])/2],L=Math.hypot(l[i][0]-l[i+1][0],l[i][1]-l[i+1][1]);let b=1e9;for(const[a,c]of segs){if(Math.abs(a[0]-m[0])>2500||Math.abs(a[1]-m[1])>2500)continue;const d=sd(m,a,c);if(d<b)b=d}tot+=L;h[b<=30?"<=30":b<=60?"30-60":b<=120?"60-120":">120"]+=L;if(b>120)bad[n]=(bad[n]||0)+Math.round(L)}
console.log("miles drawn",(tot/1609.34).toFixed(1),"distance to a DWR line (share)",Object.fromEntries(Object.entries(h).map(([k,v])=>[k,(v/tot*100).toFixed(1)+"%"])),bad);
// section ends
const seq=["Jackson River Tailwater","Irish Creek","Mossy Creek","Maury River","Buffalo Creek","St. Marys River","Little Irish Creek","Roaring Run","South River (Rockbridge)"];
const free=ls=>{const e=ls.flatMap(l=>[l[0],l[l.length-1]]);return e.filter((p,i)=>!e.some((q,j)=>i!==j&&Math.hypot(p[0]-q[0],p[1]-q[1])<30))};
const fo=free(lines.map(x=>x.l));let big=0;const out={};for(const d of dw){for(const p of free(d.ls)){let b=1e9;for(const q of fo)b=Math.min(b,Math.hypot(p[0]-q[0],p[1]-q[1]));(out[d.w+"#"+d.id]=out[d.w+"#"+d.id]||[]).push(Math.round(b))}}
for(const k in out)if(seq.includes(k.split("#")[0]))console.log("ends (m)",k,out[k].join(", "));
const all=Object.entries(out).filter(([k,v])=>v.some(x=>x<5000)).flatMap(([k,v])=>v);all.sort((a,b)=>a-b);console.log("all ends",all.length,"median",all[all.length>>1],"within 40 m",all.filter(x=>x<=40).length,"over 150 m",Object.entries(out).filter(([k,v])=>v.some(x=>x>150&&x<20000)).map(([k,v])=>k+":"+v).join(" ; "));
