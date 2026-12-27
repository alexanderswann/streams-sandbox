// Checks the score against state listings and surveys it was not shown. Run: WS_DATA=<data folder> node --max-old-space-size=8000 wild-score-build/check.js
const assert=require("assert"),{R,run,along,limF}=require("./build.js");
const q=(o)=>Object.entries(o).map(([k,v])=>k+" "+v).join(", "),tally=(L,f)=>{const c={};for(const r of L){const k=f(r);c[k]=(c[k]||0)+1}return c};
// a listed stream: DWR's own code when shown, else its name and drainage
const code=r=>{const m=/\(VA DWR\): ([^·]*?), (\d\d[A-Z]{2,4})-/.exec(r.tr||"");return m?m[2]:null};
const dwr=R.filter(r=>r.listed),streams=new Map();for(const r of dwr){const k=code(r)||r.n+"|"+r.d;(streams.get(k)||streams.set(k,[]).get(k)).push(r)}
const hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const key=r=>code(r)||(r.n||"u"+r.k)+"|"+r.d,FOLDS=5;
const byStream=(lab)=>{const o={};for(const[k,L]of streams){let mi={},t=0;for(const r of L){const l=lab.get(r.i);mi[l]=(mi[l]||0)+(r.mi||0);t+=r.mi||0}const top=Object.entries(mi).sort((a,b)=>b[1]-a[1])[0][0];o[k]=[top,(mi.unlikely||0)/t,L]}return o};
// 1. as published
run();const pub=new Map(R.map(r=>[r.i,r.lab])),ps=new Map(R.map(r=>[r.i,r.ws]));
const P=byStream(pub);console.log("DWR listed streams",streams.size,"stretches",dwr.length,"| as built, main label:",q(tally(Object.values(P),x=>x[0])),"| stretches:",q(tally(dwr,r=>r.lab)));
// 2. hidden: every fifth of the creeks loses all its own trout evidence, the rest keep theirs; surveys with no trout are not used
const hid=new Map(),hs=new Map();for(let f=0;f<FOLDS;f++){const h=r=>hash(key(r))%FOLDS===f;run(h,false);for(const r of R)if(h(r)){hid.set(r.i,r.lab);hs.set(r.i,r.ws)}}
const H=byStream(hid);console.log("same streams with their listings hidden, main label:",q(tally(Object.values(H),x=>x[0])),"| stretches:",q(tally(dwr,r=>hid.get(r.i))));
const bad=Object.entries(H).filter(([,x])=>x[0]==="unlikely").map(([k,x])=>{const r=x[2].sort((a,b)=>b.a-a.a)[0];return`${k} ${r.n} a${r.a} T${r.T.toFixed(0)} ${r.Tsrc} dry ${r.dry}`});console.log("wrongly Unlikely when hidden:",bad.length,"\n "+bad.slice(0,60).join("\n "));
// 3. surveys that found fish but no trout
const none=R.filter(r=>r.anyNone>=2000&&!/sample \d{4}: (brook|brown|rainbow)/.test(r.tr)),nk=new Map();for(const r of none){const k=(r.n||"unnamed")+"|"+r.d+"|"+r.anyNone;(nk.get(k)||nk.set(k,[]).get(k)).push(r)}
const main=(L,m)=>{const t={};for(const r of L){const l=m.get(r.i);t[l]=(t[l]||0)+(r.mi||.01)}return Object.entries(t).sort((a,b)=>b[1]-a[1])[0][0]};
console.log("creeks with a survey finding no trout:",nk.size,"stretches",none.length,"| not told about the survey:",q(tally([...nk.values()],L=>main(L,hid))),"| as built:",q(tally([...nk.values()],L=>main(L,pub))));
for(const[k,L]of nk)if(main(L,hid)==="likely"||main(L,pub)==="confirmed")console.log("  ",k,"hidden:",main(L,hid),"built:",main(L,pub),(L[0].top||{}).w);
// 4. rules that must hold
for(const[i,l]of pub){const r=R[i];if(l==="unlikely")assert(ps.get(i)<=25)}
run();assert(R.every(r=>r.lab!=="likely"||r.B.raw.lim>=.6));assert(R.every(r=>!(r.top&&/^[de]$/.test(r.top.l)&&r.lab==="confirmed")),"one sighting or stocking never confirms");
const blind=(f,m)=>{const L=R.filter(f);const a=L.filter(r=>m.get(r.i)==="unlikely").length;return a+"/"+L.length};
console.log("rules hold");
module.exports={hid,hs,pub,ps,streams};
