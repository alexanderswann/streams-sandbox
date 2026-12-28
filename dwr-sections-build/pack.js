// out.json -> dwr_streams.js.gz (Potts Creek 286 left out: too far from ours to be sure)
const fs=require("fs"),zlib=require("zlib"),M=require("./mvt.js"),D=require("path").join(__dirname,"../docs/lexington_va/");
const LEFT=new Set([286]);const o=JSON.parse(fs.readFileSync("dwr/out.json")),rep=JSON.parse(fs.readFileSync("dwr/rep.json"));const secs=new Map(o.secs);
const ok=id=>secs.get(id).some(s=>!LEFT.has(s));const full=o.full.filter(ok).sort((a,b)=>a-b),part=o.part.filter(p=>ok(p.id));
// the first zoom each cut reach is in the tiles
const mz={},want=new Set(part.map(p=>p.id)),m=M.open(D+"map.pmtiles"),all=new Set();for(const e of m.all){const[z,x,y]=M.zxy(e.id);for(const q of M.layer(m.tile(e),"streams",z,x,y)){all.add(q.id);if(want.has(q.id))mz[q.id]=Math.min(mz[q.id]??99,z)}}
const enc=l=>{let a=0,b=0;return l.flatMap(([x,y])=>{const X=Math.round(x*1e5),Y=Math.round(y*1e5),r=[X-a,Y-b];a=X;b=Y;return r})};
const P=part.map(p=>{const q=Object.assign({},p.p);["c","cd","lc","xi","yi","le","gr","q"].forEach(k=>delete q[k]);return[p.id,mz[p.id],q,p.seg.map(enc)]});
const drawn=rep.filter(r=>r.st!=="off"&&!LEFT.has(r.id));
const out={source:"Virginia DWR, Stocked Trout Streams (TroutApp/MapServer/1)",read:"2026-12-26",reaches:+/"n0":(\d+)/.exec(zlib.gunzipSync(fs.readFileSync(D+"map3d_core.js.gz")))[1],sections:drawn.length,ids:full.map((v,i)=>i?v-full[i-1]:v),parts:P};
const js="// The stream sections on Virginia DWR's stocked / special regulation trout list, on this build's reaches: whole reaches by\n// id (each after the first as the step from the one before), and the part reaches where a section starts or ends\nwindow.DWR_STREAMS = "+JSON.stringify(out)+";\n";
fs.writeFileSync(D+"dwr_streams.js.gz",zlib.gzipSync(js,{level:9}));console.log(full.length,P.length,"reaches",all.size,"sections",drawn.length,"raw",js.length,"gz",fs.statSync(D+"dwr_streams.js.gz").size,JSON.stringify(P[0]).slice(0,300));
