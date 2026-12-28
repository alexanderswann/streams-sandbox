// Writes the new wild score into the Lexington map's data files (tiles, detail, index, names, export, profiles).
// Usage: node apply.js <data folder> <docs/lexington_va> [out folder]. Reads the original files or its own earlier output: a file it has written before is brought up to date.
const fs=require("fs"),z=require("zlib"),path=require("path"),crypto=require("crypto"),A=require("assert");
const {R,run,K,nearby,up,dn,STOCK}=require("./build.js"),W=require("./words.js");run();
const src=process.argv[3]+"/",out=(process.argv[4]||process.argv[3])+"/",gz=b=>z.gzipSync(b,{level:9});
const {CODE,KEY,LABEL}=W,unstocked=i=>!!(STOCK[i]&&STOCK[i][2]);      // the state does not stock this creek, so no stocked score
const rdT=(f)=>z.gunzipSync(fs.readFileSync(src+f)).toString(),js=s=>JSON.parse(s.slice(s.search(/[{[]/),s.length).replace(/;\s*$/,""));

// what the files being read say now: the lines without an id are found by it
const LK=["wl","w3","sB","sN","sR","dm","pa"];
{const I=js(rdT("index.js.gz"));R.forEach((r,i)=>{r.fs=I.fs[i];r.ss=I.ss[i];r.was=LK.map(k=>(I[k]||[])[i]??"").join("|")})}

// ---- each stretch's new fields. In the tiles and the index: sB sN sR the three scores, w3 their labels in that order, fs the highest,
// wl its label, dm the drive in minutes ("dr" is taken: the limestone share), pa 1 where some bank or a site is public. In the detail record: the words (words.js)
const SX=["brook","brown","rainbow"],js1=(f,k)=>{const w={};new Function("window",z.gunzipSync(fs.readFileSync(__dirname+"/../docs/lexington_va/"+f)).toString())(w);return w[k]};
const CF=js1("creek_facts.js.gz","CREEK_FACTS"),BIG=new Map(js1("big_trout_data.js.gz","BIG").rows.map(o=>[o.id,o.s[0]]));
const T3=R.map((r,i)=>{const o={wl:CODE[r.lab],w3:SX.map(s=>CODE[r.S[s].lab]).join("")};for(const s of SX)if(r.S[s].ws!=null)o["s"+KEY[s]]=r.S[s].ws;const d=/Drive (\d+) min/.exec(r.acc||"");if(d)o.dm=+d[1];if(CF.acc.charCodeAt(i*3)-48>0||CF.near[i])o.pa=1;return o});
const N=R.map((r,i)=>{const o=W(r,R,K);if(BIG.get(i)>0)o.bb=BIG.get(i);return o});
const put=(p,i,full)=>{const r=R[i];if(full&&typeof p.ht==="string")p.ht=p.ht.replace(/ · fish score × [\d.]+/g,"");if(r.ws==null)delete p.fs;else p.fs=r.ws;for(const k of["sB","sN","sR","dm","pa"])delete p[k];Object.assign(p,T3[i]);if(full){for(const k of["rk","wb","wy","wf","wu","wg","wk","w","bb"])delete p[k];Object.assign(p,N[i]);if(STOCK[i]){p.tr=STOCK[i][0];p.st=STOCK[i][1];if(unstocked(i))p.ss=p.sx=null}}return p};

// ---- the half-month colours carry score x season: scaled with the score
// shortcut: scaled from the rounded letters, so a colour can be a point or two off; the pipeline can recompute them exactly
const core=z.gunzipSync(fs.readFileSync(src+"map3d_core.js.gz")).toString(),AL=JSON.parse(/"alpha":\s*("(?:[^"\\]|\\.)*")/.exec(core)[1]);
const hm=(s,old,nw)=>typeof s!=="string"||!s?s:[...s].map(c=>{const v=AL.indexOf(c);return v<0?c:AL[old>0?Math.max(0,Math.min(AL.length-1,Math.round(v*nw/old))):0]}).join("");

// ---- protobuf, just enough for vector tiles
const rv=(b,p)=>{let r=0,m=1;for(;;){const c=b[p.i++];r+=(c&127)*m;if(c<128)return r;m*=128}},wv=(o,v)=>{while(v>127){o.push(v%128|128);v=Math.floor(v/128)}o.push(v)};
const fields=b=>{const p={i:0},o=[];while(p.i<b.length){const s=p.i,t=rv(b,p),k=t>>>3,w=t&7;let v;if(w===0)v=rv(b,p);else if(w===2){const l=rv(b,p);v=b.subarray(p.i,p.i+=l)}else p.i+=w===1?8:4;A(w!==3&&w!==4);o.push({k,v,raw:b.subarray(s,p.i)})}return o};
const packed=b=>{const p={i:0},o=[];while(p.i<b.length)o.push(rv(b,p));return o},len=(k,b)=>{const h=[];wv(h,k<<3|2);wv(h,b.length);return Buffer.concat([Buffer.from(h),b])},pk=a=>{const o=[];a.forEach(v=>wv(o,v));return Buffer.from(o)};
const val=b=>{const f=fields(b)[0];return f.k===1?f.v.toString():f.k===4||f.k===5||f.k===7?f.v:f.k===6?(f.v%2?-(f.v+1)/2:f.v/2):f.k===3?f.raw.readDoubleLE(1):f.raw.readFloatLE(1)};
const venc=v=>typeof v==="string"?len(1,Buffer.from(v)):pk([5<<3,v]);

// ---- streams-lo lines carry no id: found by their old properties, then the nearest
const lk=p=>[p.fs,p.o,p.d,p.ss??"",p.was??LK.map(k=>p[k]??"").join("|")].join("|"),byP=new Map();R.forEach(r=>{const k=lk(r);(byP.get(k)||byP.set(k,[]).get(k)).push(r.i)});
const mid=R.map(r=>{const l=r.g.reduce((a,b)=>b.length>a.length?b:a);return l[l.length>>1]});
let lo=0,loMiss=0;const loFind=(p,x,y,tol)=>{lo++;let b=-1,d=1e9;for(const i of byP.get(lk(p))||[]){const m=mid[i],e=Math.hypot((m[0]-x)*.79,m[1]-y);if(e<d){d=e;b=i}}if(b<0||d>tol){loMiss++;return-1}return b};
const seen=new Set(),byN=new Map();R.forEach(r=>{if(r.n)(byN.get(r.n)||byN.set(r.n,[]).get(r.n)).push(r.i)});
function tile(b,Z,X,Y){return Buffer.concat(fields(b).map(F=>{if(F.k!==3)return F.raw;const fl=fields(F.v),nm=fl.find(f=>f.k===1).v.toString();if(nm!=="streams"&&nm!=="streams-lo")return F.raw;
 const keys=fl.filter(f=>f.k===3).map(f=>f.v.toString()),vals=fl.filter(f=>f.k===4).map(f=>f.v),dv=vals.map(val),ext=(fl.find(f=>f.k===5)||{v:4096}).v,vi=new Map(dv.map((v,i)=>[typeof v+v,i]).reverse()),ki=k=>{let i=keys.indexOf(k);if(i<0)i=keys.push(k)-1;return i},vn=v=>{const k=typeof v+v;if(!vi.has(k))vi.set(k,vals.push(venc(v))-1);return vi.get(k)};
 const feats=fl.filter(f=>f.k===2).map(f=>{const g=fields(f.v),t=packed((g.find(q=>q.k===2)||{v:Buffer.alloc(0)}).v),p={};for(let i=0;i<t.length;i+=2)p[keys[t[i]]]=dv[t[i+1]];let id;
  if(nm==="streams"){id=g.find(q=>q.k===1).v;if(id>=R.length)return f.raw;seen.add(id)}
  else{const c=packed(g.find(q=>q.k===4).v),zz=v=>v%2?-(v+1)/2:v/2;let i=0,x=0,y=0;const P=[];while(i<c.length){const h=c[i++],n=h>>>3;if((h&7)===7)continue;for(let j=0;j<n;j++){x+=zz(c[i++]);y+=zz(c[i++]);P.push([x,y])}}const q=P[P.length>>1],w=2**Z,lon=(X+q[0]/ext)/w*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*(Y+q[1]/ext)/w)))*180/Math.PI;id=loFind(p,lon,lat,.05);if(id<0)return f.raw}
  const r=R[id],old=p.fs;if(r.ws==null)delete p.fs;else p.fs=r.ws;if(p.hm!==undefined)p.hm=hm(p.hm,old,r.ws??0);
  const nt=[];for(let i=0;i<t.length;i+=2){const k=keys[t[i]];if(k in T3[id]||LK.includes(k)||unstocked(id)&&(k==="ss"||k==="hs"))continue;if(k==="fs"){if(p.fs!==undefined)nt.push(t[i],vn(p.fs))}else if(k==="hm")nt.push(t[i],vn(p.hm));else nt.push(t[i],t[i+1])}if(old===undefined&&p.fs!==undefined)nt.push(ki("fs"),vn(p.fs));for(const k in T3[id])nt.push(ki(k),vn(T3[id][k]));
  return len(2,Buffer.concat(g.map(q=>q.k===2?len(2,pk(nt)):q.raw)))});
 return len(3,Buffer.concat([...fl.filter(f=>![2,3,4].includes(f.k)).map(f=>f.raw),...feats,...keys.map(k=>len(3,Buffer.from(k))),...vals.map(v=>len(4,v))]))}))}

// ---- PMTiles: same tiles in the same order, new bytes, new directory
const u64=(b,n)=>Number(b.readBigUInt64LE(n)),zxy=id=>{let Z=0,t=0;for(;;Z++){const n=4**Z;if(t+n>id)break;t+=n}let d=id-t,x=0,y=0;for(let s=1;s<2**Z;s*=2){const rx=1&(d/2),ry=1&(d^rx);if(!ry){if(rx){x=s-1-x;y=s-1-y}[x,y]=[y,x]}x+=s*rx;y+=s*ry;d=Math.floor(d/4)}return[Z,x,y]};
function pmtiles(f,fn){const b=fs.readFileSync(src+f);A(u64(b,48)===0,"leaf directories");const root=z.gunzipSync(b.subarray(u64(b,8),u64(b,8)+u64(b,16))),p={i:0},n=rv(root,p),rd=()=>Array.from({length:n},()=>rv(root,p));const di=rd(),rl=rd(),ln=rd(),of=rd();A(rl.every(x=>x===1));
 const T=u64(b,56);let id=0,o=0;const body=[],nl=[];for(let i=0;i<n;i++){id+=di[i];const s=of[i]===0?o:of[i]-1;o=s+ln[i];const t=gz(fn(z.gunzipSync(b.subarray(T+s,T+o)),...zxy(id)));body.push(t);nl.push(t.length)}
 const dir=gz(pk([n,...di,...rl,...nl,...nl.map((_,i)=>i?0:1)]));A(dir.length<16257,"root directory too big");let meta=b.subarray(u64(b,24),u64(b,24)+u64(b,32));
 if(f==="map.pmtiles"){const m=JSON.parse(z.gunzipSync(meta));(m.vector_layers||[]).forEach(l=>{if(/^streams/.test(l.id))Object.assign(l.fields,{wl:"String",w3:"String",sB:"Number",sN:"Number",sR:"Number",dm:"Number",pa:"Number"})});meta=gz(JSON.stringify(m))}
 const h=Buffer.from(b.subarray(0,127)),w=(v,at)=>h.writeBigUInt64LE(BigInt(v),at),data=Buffer.concat(body);w(127,8);w(dir.length,16);w(127+dir.length,24);w(meta.length,32);w(127+dir.length+meta.length,40);w(0,48);w(127+dir.length+meta.length,56);w(data.length,64);
 fs.writeFileSync(out+f,Buffer.concat([h,dir,meta,data]));console.log(f,b.length,"->",data.length)}
const only=(process.argv[5]||"map,detail,rest").split(",");
if(only.includes("map")){pmtiles("map.pmtiles",tile);console.log("streams in tiles",seen.size,"low-zoom lines",lo,"not matched",loMiss);A(seen.size>R.length*.99&&loMiss<lo*.01)}
if(only.includes("detail"))pmtiles("detail.pmtiles",b=>{const j=JSON.parse(b);for(const i in j.s)if(R[i])put(j.s[i],+i,true);return Buffer.from(JSON.stringify(j))});
if(only.includes("rest")){
 {const s=rdT("index.js.gz"),o=js(s);A(o.fs.every((v,i)=>v===R[i].fs));o.fs=R.map(r=>r.ws);o.ss=o.ss.map((v,i)=>unstocked(i)?null:v);for(const k of["wl","w3","sB","sN","sR","dm","pa"])o[k]=T3.map(t=>t[k]??null);fs.writeFileSync(out+"index.js.gz",gz(s.slice(0,s.indexOf("{"))+JSON.stringify(o)+";\n"))}
 // ---- names: each creek at its best stretch, with its label and its best evidence
 {const s=rdT("names.js.gz"),o=js(s),mv={};let bad=0,moved=0,stk=0;const SS=js(rdT("index.js.gz")).ss.map((v,i)=>unstocked(i)?null:v);
  for(const e of o.e){if(e[0]!=="s")continue;const mi=+/([\d.]+) mi/.exec(e[2])[1],nm=R[e[6]].n,bx=e[5],L=new Set([e[6]]),q=[e[6]];
   while(q.length){const i=q.pop();for(const j of[...up[i],dn[i]])if(j>=0&&R[j].n===nm&&!L.has(j)){L.add(j);q.push(j)}}
   const inb=i=>{const m=mid[i];return m[0]>=bx[0]-.002&&m[0]<=bx[2]+.002&&m[1]>=bx[1]-.002&&m[1]<=bx[3]+.002};
   (byN.get(nm)||[]).forEach(i=>{if(R[i].d===R[e[6]].d&&R[i].k===R[e[6]].k&&inb(i))L.add(i)});
   // a river cut in two by a lake (the Jackson) has parts in two drainages: every stretch of the name in the box, where that fits its miles better
   const mile=l=>l.reduce((t,i)=>t+R[i].mi,0),part=[...L].filter(inb),all=(byN.get(nm)||[]).filter(inb),A1=Math.abs(mile(all)-mi)<Math.abs(mile(part)-mi)-.15?all:part,sum=mile(A1);if(Math.abs(sum-mi)>Math.max(.15,mi*.05))bad++;
   const c=A1.filter(i=>R[i].ws!=null&&!R[i].lake),b=c.length?c.reduce((x,i)=>R[i].ws>R[x].ws?i:x):e[6],lab=LABEL[R[b].lab]+(R[b].bs?" "+R[b].bs:""),ev=A1.some(i=>SX.some(s=>R[i].S[s].conf))?"b":"-";
   if(b!==e[6]){moved++;const ok=e[3]+","+e[4],m=mid[b];mv[ok]=(e[3]=+m[0].toFixed(5))+","+(e[4]=+m[1].toFixed(5));e[6]=b}
   e[2]=e[2].replace(/fish score \d+( \([^)]*\))?/,`fish score ${R[b].ws??0} (${lab})`);e[8]=ev;
   // e[10]: for each species the creek's best stretch, [score, label, lon, lat, stretch], or 0 where there is no score
   e[10]=SX.map(s=>{const q=A1.filter(i=>R[i].S[s].ws!=null);if(!q.length)return 0;const g=q.reduce((x,i)=>R[i].S[s].ws>R[x].S[s].ws?i:x),m=mid[g];return[R[g].S[s].ws,CODE[R[g].S[s].lab],+m[0].toFixed(5),+m[1].toFixed(5),g]});
   // e[9]: the best stocked stretch, [stocked score, lon, lat, stretch]
   const sk=A1.filter(i=>SS[i]>0);if(e.length>9)e[9]=null;if(sk.length){const g=sk.reduce((x,i)=>SS[i]>SS[x]?i:x),m=mid[g];e[9]=[SS[g],+m[0].toFixed(5),+m[1].toFixed(5),g];stk++}}
  fs.writeFileSync(out+"names.js.gz",gz(s.slice(0,s.indexOf("{"))+JSON.stringify(o)+";\n"));console.log("names",o.e.filter(e=>e[0]==="s").length,"length off",bad,"best stretch moved",moved,"stocked",stk);
  // the pages key the best stocked score by the creek's point, so its table moves with it; a creek none of whose
  // stretches has a stocked score (13 did in the page's own table) comes off it
  const best=new Map(o.e.filter(e=>e[0]==="s").map(e=>[e[3]+","+e[4],e[9]]));let off=0;
  for(const f of["stream_map.html","stream_map_3d.html"]){let h=fs.readFileSync(out+f,"utf8"),n=0;h=h.replace(/(window\.STOCKED_BEST = )(\{.*?\})(;\s*\n)/,(_,a,t,c)=>{const T=JSON.parse(t),m={};for(const k in T.m){const j=mv[k]||k;if(mv[k])n++;if(T.m[k]>0&&!best.get(j)){off++;continue}m[j]=T.m[k]>0?best.get(j)[0]:T.m[k]}T.m=m;return a+JSON.stringify(T)+c});console.log(f,"stocked keys moved",n,"not stocked, taken off",off);off=0;fs.writeFileSync(out+f,h)}}
 // ---- the export: the reaches at 45 or more now
 {const DG="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_",s=rdT("export_data.json.gz"),d=JSON.parse(s),ks=Object.keys(d.cols),keep=R.filter(r=>(r.ws??0)>=d.min),enc=v=>{v=v<0?~(v<<1):v<<1;let o="";while(v>=32){o+=DG[v&31|32];v>>>=5}return o+DG[v]};let px=0,py=0;
  // rows already in the file keep their own values; the rest come from the stretch (its gauge is "g" there)
  const was=new Map();{const at=k=>{const c=d.cols[k];return Array.isArray(c)?i=>c[i]:i=>c.u[c.i[i]]},g=Object.fromEntries(ks.map(k=>[k,at(k)]));for(let i=0;i<d.n;i++)was.set(g.y(i)+","+g.x(i)+","+g.fs(i),i);var old=(r,k)=>{const i=was.get(r.y+","+r.x+","+r.fs);return i===undefined?(k==="g"?r.gauge:r[k])??null:g[k](i)}}
  console.log("export rows found again",keep.filter(r=>was.has(r.y+","+r.x+","+r.fs)).length);
  const lines=keep.map(r=>r.g.map(l=>{let x=px,y=py,o="";l.forEach((c,j)=>{const X=Math.round(c[0]*1e5),Y=Math.round(c[1]*1e5);o+=enc(Y-y)+enc(X-x);x=X;y=Y;if(!j){px=X;py=Y}});return o}).join(".")).join(",");
  const cols={};for(const k of new Set([...ks,"wl"])){const c=keep.map(r=>k==="fs"?r.ws:k==="wl"?CODE[r.lab]:k==="tr"&&STOCK[r.i]?STOCK[r.i][0]:unstocked(r.i)&&(k==="ss"||k==="sx")?null:old(r,k)),u=[...new Set(c)];if(u.length<c.length/4&&typeof(u.find(v=>v!=null))==="string"){const m=new Map(u.map((v,i)=>[v,i]));cols[k]={u,i:c.map(v=>m.get(v))}}else cols[k]=c}
  Object.assign(d,{n:keep.length,cols,lines,raw:{}});fs.writeFileSync(out+"export_data.json.gz",gz(JSON.stringify(d)));console.log("export",keep.length)}
 // ---- profiles: each point takes the score of the stretch it lies on
 {const near=(x,y,n)=>{const c=nearby(x,y,150);if(!c.length)return-1;const m=c.find(([i])=>R[i].n===n);return(m||c[0])[0]};
  const si=rdT("profiles_index.js.gz"),I=js(si),by=new Map(I.profiles.map(p=>[p.id,p]));let miss=0,pts=0,same=0;
  for(const g of I.regions){const s=rdT(g.file+".gz"),at=s.indexOf("] = ")+4,P=JSON.parse(s.slice(at).replace(/;\s*$/,""));
   for(const p of P){const q=by.get(p.id),nm=/^Unnamed/.test(p.name)?null:p.name;let bi=-1;const old=p.score.slice();
    p.score=p.lat.map((la,k)=>{pts++;const i=near(p.lon[k],la,nm);if(i<0){miss++;return-1}if(R[i].ws!=null&&(bi<0||R[i].ws>R[bi].ws))bi=i;return i});
    // a point off the drawn stretches (the creek's first yards) takes the next one down
    for(let k=p.score.length-1,i=-1;k>=0;k--){if(p.score[k]<0)p.score[k]=i;i=p.score[k];if(i>=0&&R[i].fs===old[k])same++}p.score=p.score.map(i=>i<0?null:R[i].ws);
    p.best_score=bi<0?0:R[bi].ws;p.wl=bi<0?"n":CODE[R[bi].lab];
    if(q){q.s=Math.round(p.best_score);q.wl=p.wl;const n=q.ss.length,m=p.score.length;q.ss=q.ss.map((_,k)=>p.score[Math.round(k*(m-1)/Math.max(n-1,1))]??0);q.g=+p.km.reduce((t,k,j)=>t+(j&&(p.score[j]??0)>=I.good?k-p.km[j-1]:0),0).toFixed(2)}}
   fs.writeFileSync(out+g.file+".gz",gz(s.slice(0,at)+JSON.stringify(P)+";\n"))}
  fs.writeFileSync(out+"profiles_index.js.gz",gz(si.slice(0,si.indexOf("{"))+JSON.stringify(I)+";\n"));console.log("profile points",pts,"no stretch",miss,"old score agreed",(100*same/pts).toFixed(1)+"%")}
}
