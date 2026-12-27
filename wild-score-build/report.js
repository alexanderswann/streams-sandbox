// The tables for the approval note: test creeks, brook headwaters that drop, biggest drops and gains by creek.
const {R,run,K}=require("./build.js"),W=require("./words.js");run();
const out={},w=r=>W(r,R,K),row=r=>({i:r.i,n:r.n||"Unnamed creek",k:r.k,d:r.d,a:r.a,old:r.fs,new:r.ws,label:w(r).label,why:w(r).why,lim:w(r).lim,x:r.x,y:r.y});
const T=[["Woods Creek","Maury River"],["Whistle Creek"],["Gordons Run"],["Colliers Creek"],["South Buffalo Creek"],["Lick Run","Buffalo Creek"],["Lick Run","Stuart Run"],["Saint Marys River"]];
out.test=T.map(([n,k])=>{const L=R.filter(r=>r.n===n&&(!k||r.k===k)&&r.ws!=null).sort((a,b)=>b.a-a.a),labs={};L.forEach(r=>labs[r.lab]=(labs[r.lab]||0)+1);const o=L.map(r=>r.fs),v=L.map(r=>r.ws);return{...row(L[0]),stretches:L.length,labs,oldRange:[Math.min(...o),Math.max(...o)],newRange:[Math.min(...v),Math.max(...v)]}});
const at=(n,x,y)=>row(R.filter(r=>r.n===n&&r.ws!=null).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0]);
out.points={jackson:at("Jackson River",-79.955,37.945),goshen:at("Maury River",-79.43,37.945),lexington:at("Maury River",-79.44,37.795)};
const hw=R.filter(r=>r.conf&&/brook/i.test(r.top.sp||"")&&r.a<=5&&r.fs>0);out.headwaters={n:hw.length,drop:hw.filter(r=>r.fs-r.ws>20).map(row).sort((a,b)=>a.new-a.old-b.new+b.old)};
// one line per named creek: its best stretch before against its best stretch now (creeks of 1 mi or more)
const by=new Map();for(const r of R)if(r.n&&r.fs!=null&&r.ws!=null&&r.lab!=="lake"){const k=r.n+"|"+(r.k||"")+"|"+r.d;(by.get(k)||by.set(k,[]).get(k)).push(r)}
const C=[...by.values()].filter(L=>L.reduce((s,r)=>s+(r.mi||0),0)>=1).map(L=>{const o=L.reduce((a,b)=>b.fs>a.fs?b:a),v=L.reduce((a,b)=>b.ws>a.ws?b:a);return{...row(v),old:o.fs,new:v.ws,diff:v.ws-o.fs}}).sort((a,b)=>a.diff-b.diff);
out.creeks=C.length;out.drops=C.slice(0,20);out.gains=C.slice(-20).reverse();
const c={};for(const r of R)c[r.lab]=(c[r.lab]||0)+1;out.labels=c;
require("fs").writeFileSync(process.argv[3],JSON.stringify(out,null,1));
