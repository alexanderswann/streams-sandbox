// Which stocking belongs to which stretch. Each state record is tied to the state's own mapped section by state, county, water, the words in
// brackets and the plan's category, never by name alone. Usage: node --max-old-space-size=6000 match.js <wild-score data folder> <out.json>
//   lists.json     the states' dated stockings (get.js): {va: [[day, county, water, category, [species]]], wv: [[day, water]]}
//   sections.json  the states' mapped stocked sections (get.js): [{id, st, w, c, d, l: lines}]
// Out: {through, listings: [{key, st, county, water, n, last, sp, sec, notes, why, reaches}], unknown: {reach: words}}
const fs=require("fs"),z=require("zlib"),D=process.argv[2]+"/",J=f=>JSON.parse(fs.readFileSync(__dirname+"/"+f)),LS=J("lists.json"),SEC=J("sections.json"),YEAR=2026;
const rj=fs.existsSync(D+"R.json")?fs.readFileSync(D+"R.json"):z.gunzipSync(fs.readFileSync(D+"R.json.gz")),{R}=JSON.parse(rj);
const key=t=>t.toLowerCase().replace(/\brt\.?\s/g,"route ").replace(/[^a-z0-9]/g,"");

// ---- one listing -> its mapped sections. Left: "county|water|category" of the state's list. Right: [section name, county, category] on its map.
// An empty right side: the state maps no section, so only the creek is known. Anything not here must match name and county exactly
const VA={"Albemarle|Moormans River (S. Fork)|B":["Moormans River (South Fork)"],"Amherst|Pedlar River (Upper)|B":["Pedlar River Upper"],"Amherst|Pedlar River (Lower)|A":["Pedlar River Lower"],"Amherst|Pedlar River (Below Dam)|DH":["Pedlar River (Below dam)"],
 "Amherst|Piney River|DH":["Piney River|DH"],"Amherst|Piney River (S. Fork & Proper)|B":["Piney River|B","Piney River, SF"],"Augusta|South River (Catch and Release section)|CR":["South River (Waynesboro)"],"Augusta|North River (Upper)|B":["North River"],
 "Augusta|North River (Natural Chimneys)|B":["North River (Natural Chimney/Lower)"],"Bath|Back Creek|A":["Back Creek"],"Bath|Back Creek|DH":["Back Creek (DH)"],"Bath|Jackson River Special Reg *|":["Jackson River (HV Spec Reg)"],"Bath|Wilson Creek (Only)|+":["Wilson Creek"],
 "Rockbridge|South River|B":["South River (Rockbridge)"],"Greene|South River|B":["South River (upper)","South River (lower)"],"Henry|Smith River (Dam)|B":["Smith River|PNT/B"],"Henry|Smith River (Lower)|A":["Smith River|PNT/A"],"Giles|Big Stoney Creek|A":["Stony Creek"],
 "Roanoke|Roanoke River (Salem)|A":["Roanoke River (Salem)|PNT/A"],"Roanoke|Roanoke River (Salem)|DH":["Roanoke River (Salem)|DH"],"Roanoke|Roanoke River (Green Hill Park)|DH":["Roanoke River (GHP)"],"Lynchburg|Ivy Creek|":["Ivy Creek(Peak's View Park)"],"Lynchburg|Ivy Creek|C":["Ivy Creek(Peak's View Park)"],
 "Rockingham|North Fork Shenandoah River|B":["North Fork Shenandoah River (upper)","North Fork Shenandoah (Lairs Run)","North Fork Shenandoah River (LW bridge)"],"Rockingham|German River|C":["German River (upper)","German River (lower)"],"Shenandoah|Peters Mill Creek|C":["Peters Mill Run"],"Floyd|Burkes Fork|A":["Burks Fork"],"Patrick|South Mayo River (North Fork)|C":["South Mayo River (NF)"],"Patrick|South Mayo River (South Fork)|C":["South Mayo River (SF)"],
 "Patrick|Dan River (Above Talbott)|B":["Dan River|PNT/B"],"Pulaski|Peak Creek-Below Gatewood Reservoir|B":["#VA149"],"Pulaski|Peak Creek-Town of Pulaski|B":["#VA63"]};
const WV={"Howard Creek":"Howards Creek","Laurel Fork (Randolph)":"Laurel Fork of Dry Fork","Laurel Fork (Randolph) Rt. 33 only – lower section":"Laurel Fork of Dry Fork","Laurel Creek Cherry River":"Laurel Creek of Cherry River",
 "Meadow Creek of Anthony Creek":"Meadow Creek of Anthony","Meadow Creek of New River":"Meadow Creek New River","Meadow Creek (Summers)":"Meadow Creek New River","East River":"East River of New River","Indian Creek":"Indian Creek of New River","Second Creek (C&R)":"Second Creek (Fly Fishing Only)",
 "Cherry River":"Cherry River","North Fork Cherry River":"North Fork of Cherry River","South Fork Cherry River":"South Fork of Cherry River","South Fork Cranberry River":"South Fork of Cranberry River","Cranberry River (C&R)":"Cranberry River - Area 1 (C&R)","Elk River (Randolph, Webster)":"Elk River",
 "West Fork Greenbrier River":"West Fork of Greenbrier River","West Fork Greenbrier River (rail grade)":"West Fork of Greenbrier River","Little River West Fork Greenbrier River":"Little River (West Fork)","Greenbrier River (Cass section)":"Greenbrier River (Cass)","Greenbrier River (Marlinton)":"Greenbrier River (Marlinton Section)",
 "Greenbrier River (rail stocking) downstream from Greenbrier River":"Greenbrier River Rail","Greenbrier River Rail Stocking (downstream from Greenbrier River section below Durbin upstream of Greenbrier River Cass section)":"Greenbrier River Rail",
 "South Branch (Franklin)":"South Branch (Franklin Section)","South Branch (Smoke Hole)":"South Branch (Smoke Hole Section)","South Branch (Petersburg)":"South Branch Potomac River","South Branch (C&R)":"South Branch of the Potomac River (C&R)",
 "North Fork South Branch":"North Fork of South Branch","North Fork South Branch (C&R)":"North Fork of South Branch (C&R)","Tygart River Headwaters":"Tygart Valley River (Headwaters)","Tygart Valley River Headwaters":"Tygart Valley River (Headwaters)",
 "Shavers Fork Rail Stocking (Bowden to Bemis)":"Shavers Fork (Lower RR Section)"};
// extra stockings whose place on the water the state doesn't give: said beside the count, never added to it
const EXTRA=/youth event|kid's day/i,SHARED={"Bath|Douthat Lake & Wilson Creek|+":["Bath|Wilson Creek (Only)|+","listed for Douthat Lake and Wilson Creek together"]};
const LAKE=/\b(lake|pond|ponds|reservoir|park pond|mountain)\b/i;

const L=new Map(),add=(k,o,d,sp)=>{const x=L.get(k)||L.set(k,{key:k,...o,n:0,last:0,sp:{},notes:[]}).get(k);if(Math.floor(d/1e4)===YEAR){x.n++;x.last=Math.max(x.last,d)}for(const s of sp)x.sp[s]=1;return x},through=Math.max(...LS.va.map(r=>r[0]));
const extra={};
for(const[d,c0,w0,q,sp]of LS.va){const c=c0.replace(/ County$/,"").replace(/^City of /,"");let w=w0.replace(/\s*-?\s*\(?double stocking\)?/i,"").trim();const k=c+"|"+w+"|"+q;
 if(SHARED[k]){if(d>YEAR*1e4){const e=extra[k]??={to:SHARED[k][0],n:0,t:SHARED[k][1]};e.n++}continue}
 if(EXTRA.test(w)){if(d>YEAR*1e4){const to=c+"|"+w.replace(/\s*\(.*/,"")+"|"+q,e=extra[to+"|x"]??={to,n:0,t:"for a youth or kids' day, place not given"};e.n++}continue}
 if(!LAKE.test(w.replace(/\(.*/,"")))add(k,{st:"VA",county:c0,water:w},d,sp)}
for(const[d,w0]of LS.wv){const w=w0.replace(/&amp;/g,"&");if(/gold rush|lake|pond|tailwaters|reservoir|no waters|catfish|conclude/i.test(w))continue;const s=WV[w]||w;add("WV|"+s,{st:"WV",county:"",water:s},d,[]).names=[...new Set([...(L.get("WV|"+s).names||[]),w])]}
for(const e of Object.values(extra)){const x=L.get(e.to)||[...L.values()].find(o=>o.key.startsWith(e.to.slice(0,e.to.lastIndexOf("|")+1)));if(x)x.notes.push([e.n,e.t])}

// ---- the sections of each listing
const used=new Set;for(const x of L.values()){const cn=x.county.replace(/ County$/,"").replace(/^City of /,"");let s;
 if(x.st==="VA"){const a=VA[x.key]||[x.water];s=SEC.filter(s=>s.st==="VA"&&s.c[0].replace(/ County$/,"")===cn&&a.some(t=>{const[n,q]=t.split("|");return n==="#"+s.id||key(s.w)===key(n)&&(!q||s.d.split("/").includes(q)||s.d===q)}))}
 else s=SEC.filter(s=>s.st==="WV"&&s.d!=="NS"&&key(s.w)===key(x.water));
 x.sec=s.map(s=>s.id);if(x.n)s.forEach(s=>used.add(s.id))}

// ---- the sections' stretches: at least half of the stretch within 75 m of the line (120 m where the names agree), and not a side creek with a name of its own
const KX=111320*Math.cos(37.95*Math.PI/180),KY=110990,C=300,G=new Map(),P=p=>[p[0]*KX,p[1]*KY],hy=Math.hypot;
SEC.forEach((s,k)=>s.l.forEach(l=>{for(let i=1;i<l.length;i++){const a=P(l[i-1]),b=P(l[i]),n=Math.max(1,Math.ceil(hy(a[0]-b[0],a[1]-b[1])/C)),u=new Set;for(let j=0;j<=n;j++)u.add(Math.floor((a[0]+(b[0]-a[0])*j/n)/C)+","+Math.floor((a[1]+(b[1]-a[1])*j/n)/C));for(const c of u)(G.get(c)||G.set(c,[]).get(c)).push([a,b,k])}}));
const sd=(p,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy||1)));return hy(a[0]+t*dx-p[0],a[1]+t*dy-p[1])};
const nm=r=>(r.n||"").replace(/ \(side channel\)$/,""),core=t=>t.toLowerCase().replace(/\(.*?\)/g,"").replace(/\b(creek|river|run|branch|fork|the|of|upper|lower|north|south|big|section|rockbridge)\b/g,"").replace(/[^a-z]/g,"");
const on=SEC.map(()=>[]);R.forEach((r,i)=>{let n=0;const m=new Map;for(const l of r.g)for(let k=1;k<l.length;k++){const a=P(l[k-1]),b=P(l[k]),q=Math.max(1,Math.ceil(hy(a[0]-b[0],a[1]-b[1])/20));for(let j=0;j<q;j++){const p=[a[0]+(b[0]-a[0])*(j+.5)/q,a[1]+(b[1]-a[1])*(j+.5)/q],X=Math.floor(p[0]/C),Y=Math.floor(p[1]/C),h=new Map;n++;
 for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const s of G.get((X+u)+","+(Y+v))||[]){const d=sd(p,s[0],s[1]);if(d<=120&&d<(h.get(s[2])??1e9))h.set(s[2],d)}for(const[k,d]of h){const o=m.get(k)||m.set(k,[0,0]).get(k);o[1]++;if(d<=75)o[0]++}}}
 for(const[k,o]of m){const same=nm(r)&&core(nm(r))===core(SEC[k].w);if((same?o[1]:o[0])/n>=.5)on[k].push([i,o[0]/n])}});
on.forEach((a,k)=>{const mi={};let t=0;for(const[i,f]of a){mi[nm(R[i])]=(mi[nm(R[i])]||0)+R[i].mi*f;t+=R[i].mi*f}SEC[k].r=a.filter(([i])=>!nm(R[i])||core(nm(R[i]))===core(SEC[k].w)||mi[nm(R[i])]/t>=.3).map(x=>x[0]);SEC[k].left=[...new Set(a.map(x=>nm(R[x[0]])))].filter(n=>n&&!SEC[k].r.some(i=>nm(R[i])===n))});

// ---- the Virginia counties a stretch's middle or ends lie in (big-trout-build/counties.json)
const CO=J("../big-trout-build/counties.json").features.map(f=>[f.properties.NAME||f.properties.n,f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates]);
const inR=(q,x,y)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
const inC=(r,c)=>CO.some(([n,g])=>n===c&&r.g.some(l=>[l[0],l[l.length>>1],l.at(-1)].some(p=>g.some(q=>inR(q[0],p[0],p[1])))));
const byId=Object.fromEntries(SEC.map(s=>[s.id,s]));for(const x of L.values()){x.reaches=[...new Set(x.sec.flatMap(i=>byId[i].r))].sort((a,b)=>a-b);x.sp=Object.keys(x.sp).sort();
 // no mapped section: the creek of that name in that county, where there is only one; the words then say the stretch isn't known
 if(x.st==="VA"&&x.n&&!x.sec.length){const w=key(x.water.replace(/\s*\(.*/,"")),a=R.filter(r=>key(nm(r))===w&&inC(r,x.county)),into=[...new Set(a.map(r=>r.d))];x.into=into;if(a.length&&into.length===1){x.creek=1;x.reaches=a.map(r=>R.indexOf(r))}}}
// ---- stocked sections none of this year's records can be tied to: their count is unknown
const unknown={};for(const s of SEC)if(!used.has(s.id)&&!/NS$|WT$|SR$|^FF/.test(s.d))for(const i of s.r)unknown[i]=s.id;
for(const x of L.values())if(x.n)for(const i of x.reaches)delete unknown[i];
module.exports={R,SEC,listings:[...L.values()],unknown,through,byId};
if(require.main===module){fs.writeFileSync(process.argv[3],JSON.stringify({through,listings:[...L.values()],unknown,sections:SEC.map(({l,...s})=>s)}));
 const v=[...L.values()].filter(x=>x.n);console.log("records through",through,"listings this year",v.length,"on this map",v.filter(x=>x.reaches.length).length,"stretches with a count",new Set(v.flatMap(x=>x.reaches)).size,"stretches unknown",Object.keys(unknown).length)}
