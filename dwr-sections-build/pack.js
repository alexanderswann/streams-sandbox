// out.json -> dwr_streams.js.gz (Potts Creek 286 left out: too far from ours to be sure)
const fs=require("fs"),zlib=require("zlib"),M=require("./mvt.js"),D=require("path").join(__dirname,"../docs/lexington_va/");
const LEFT=new Set([286]);const o=JSON.parse(fs.readFileSync("dwr/out.json")),rep=JSON.parse(fs.readFileSync("dwr/rep.json"));const secs=new Map(o.secs);
const ok=id=>secs.get(id).some(s=>!LEFT.has(s));const full=o.full.filter(ok).sort((a,b)=>a-b),part=o.part.filter(p=>ok(p.id));
// the first zoom each cut reach is in the tiles
const mz={},want=new Set(part.map(p=>p.id)),m=M.open(D+"map.pmtiles"),all=new Set();for(const e of m.all){const[z,x,y]=M.zxy(e.id);for(const q of M.layer(m.tile(e),"streams",z,x,y)){all.add(q.id);if(want.has(q.id))mz[q.id]=Math.min(mz[q.id]??99,z)}}
const enc=l=>{let a=0,b=0;return l.flatMap(([x,y])=>{const X=Math.round(x*1e5),Y=Math.round(y*1e5),r=[X-a,Y-b];a=X;b=Y;return r})};
// each section: DWR's own label, its stocking category and its note; and which section(s) each reach is in
const KINDS={PNT:"Put and take",DH:"Delayed harvest",SR:"Special regulation",YTH:"Youth",FF:"Fee fishing"};
const G=new Map(JSON.parse(fs.readFileSync("dwr/raw.geojson")).features.map(f=>[f.properties.OBJECTID,f.properties])),SEC=rep.filter(r=>r.st!=="off"&&!LEFT.has(r.id)),IX=new Map(SEC.map((r,i)=>[r.id,i]));
SEC.forEach(r=>{if(!KINDS[r.d])throw Error("a kind DWR has no name for here: "+r.d)});
const t=v=>(v||"").replace(/\s+/g," ").trim(),sx=id=>secs.get(id).filter(x=>IX.has(x)).map(x=>IX.get(x));
const P=part.map(p=>{const q=Object.assign({},p.p);["c","cd","lc","xi","yi","le","gr","q"].forEach(k=>delete q[k]);return[p.id,mz[p.id],q,p.seg.map(enc),sx(p.id)]});
// where the label stands: the middle of the section, and every 2.5 miles from there (rank 1, seen closer in), on our own line
const RE=new Map(JSON.parse(fs.readFileSync("dwr/reaches.json")).map(r=>[r.id,r])),kx=111320*Math.cos(37.95*Math.PI/180),ky=110990;
function labs(){const seg=new Map(part.map(p=>[p.id,p.seg])),out=[];SEC.forEach((r,i)=>{const pts=[];secs.forEach((x,id)=>{if(x[0]!==r.id||!ok(id))return;(seg.get(id)||RE.get(id).parts).forEach(l=>l.forEach(c=>pts.push([c,id])))});if(!pts.length)return;
 const line=r.ls.reduce((a,b)=>b.length>a.length?b:a),L=[0];for(let j=1;j<line.length;j++)L.push(L[j-1]+Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1]));const T=L[L.length-1],n=Math.floor(T/2/4023);
 for(let k=-n;k<=n;k++){const at=T/2+k*4023,j=L.findIndex(v=>v>=at),p=line[j],q=[p[0]/kx-79.4,p[1]/ky+37.9];let b=[1e9];for(const[c,id]of pts){const d=Math.hypot((c[0]-q[0])*kx,(c[1]-q[1])*ky);if(d<b[0])b=[d,c,id]}if(b[0]>400)continue;
  const f=Object.assign({},RE.get(b[2]).p);["c","cd","lc","xi","yi","le","gr","q"].forEach(z=>delete f[z]);out.push([b[2],k?12.5:10,f,Math.round(b[1][0]*1e5),Math.round(b[1][1]*1e5),i])}});return out}
const drawn=rep.filter(r=>r.st!=="off"&&!LEFT.has(r.id));
const out={source:"Virginia DWR, Stocked Trout Streams (TroutApp/MapServer/1)",read:"2026-12-29",reaches:+/"n0":(\d+)/.exec(zlib.gunzipSync(fs.readFileSync(D+"map3d_core.js.gz")))[1],sections:drawn.length,kinds:KINDS,sec:SEC.map(r=>{const g=G.get(r.id);return[t(g.Waterbody),r.d,t(g.StockSched),t(g.Notes)]}),of:full.map(id=>{const x=sx(id);return x.length>1?x:x[0]}),labs:labs(),ids:full.map((v,i)=>i?v-full[i-1]:v),parts:P};
const js="// The stream sections on Virginia DWR's stocked / special regulation trout list, on this build's reaches: whole reaches by\n// id (each after the first as the step from the one before), and the part reaches where a section starts or ends\nwindow.DWR_STREAMS = "+JSON.stringify(out)+";\n";
console.log("labels",out.labs.length);fs.writeFileSync(D+"dwr_streams.js.gz",zlib.gzipSync(js,{level:9}));console.log(full.length,P.length,"reaches",all.size,"sections",drawn.length,"raw",js.length,"gz",fs.statSync(D+"dwr_streams.js.gz").size,JSON.stringify(P[0]).slice(0,300));
