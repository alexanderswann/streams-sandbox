// Tests each species' score against Virginia DWR's wild trout list. Run: WS_DATA=<data folder> node --max-old-space-size=8000 wild-score-build/check.js
const A=require("assert"),{R,run,SP}=require("./build.js"),LB=["confirmed","mixed","likely","possible","unlikely","nodata"];
const code=r=>{const m=/\(VA DWR\): ([^·]*?), (\d\d[A-Z]{2,4}-\d+)/.exec(r.tr||"");return m?m[2]:null},key=r=>(r.n||"u"+(code(r)||r.k))+"|"+r.d,hash=s=>{let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const main=(L,f)=>{const t={};for(const r of L){const l=f(r);t[l]=(t[l]||0)+(r.mi||.01)}return Object.entries(t).sort((a,b)=>b[1]-a[1])[0][0]},tally=a=>LB.map(l=>[l,a.filter(x=>x===l).length]).filter(x=>x[1]).map(x=>x.join(" ")).join(", ");
// one entry per creek DWR lists with its species named
const by=new Map();for(const r of R)if(r.listSp.length){const k=key(r);(by.get(k)||by.set(k,[]).get(k)).push(r)}
run();const pub=R.map(r=>Object.fromEntries(SP.map(s=>[s,[r.S[s].lab,r.S[s].ws]])));
for(const r of R)for(const s of SP){const o=r.S[s];if(o.lab==="confirmed")A(o.top&&/[ab]/.test(o.top.l)&&!(o.top.k==="sight"||o.top.k==="patch"));if(o.lab==="unlikely")A(o.ws<=25);if(o.lab==="nodata")A(o.ws===null);if(o.lab==="likely")A(o.lim>=.6)}
// hidden: a fifth of the creeks at a time loses every record of its own
const hid=[],F=5;for(let f=0;f<F;f++){const h=r=>hash(key(r))%F===f;run(h,false);for(const r of R)if(h(r))hid[r.i]=Object.fromEntries(SP.map(s=>[s,[r.S[s].lab,r.S[s].ws]]))}
const out={};for(const s of SP){const has=[],not=[];for(const[k,L]of by)(L.some(r=>r.listSp.includes(s))?has:not).push([k,L.filter(r=>r.listSp.length&&(!L.some(q=>q.listSp.includes(s))||r.listSp.includes(s)))]);
 const g=(X,m)=>X.map(([,L])=>main(L,r=>m[r.i][s][0]));const auc=(()=>{const v=X=>X.map(([,L])=>Math.max(...L.map(r=>hid[r.i][s][1]??12)));const a=v(has),b=v(not);let w=0;for(const x of a)for(const y of b)w+=x>y?1:x===y?.5:0;return(w/a.length/b.length).toFixed(2)})();
 console.log(`\n${s.toUpperCase()}: DWR names it on ${has.length} creeks; ${not.length} listed creeks name only other trout`);
 console.log("  listed, as built:        ",tally(g(has,pub)));console.log("  listed, records hidden:  ",tally(g(has,hid)));console.log("  others only, as built:   ",tally(g(not,pub)));console.log("  others only, hidden:     ",tally(g(not,hid)),"| ranks a listed creek above the others",auc);
 out[s]={miss:has.filter(([,L])=>/unlikely|nodata/.test(main(L,r=>pub[r.i][s][0]))).map(x=>x[0]),missH:has.filter(([,L])=>/unlikely/.test(main(L,r=>hid[r.i][s][0]))).map(([k,L])=>{const r=L.reduce((a,b)=>b.a>a.a?b:a);return`${k} a${r.a} T${r.T.toFixed(0)} dry${r.dry} pH${r.pH??"-"}`}),falseP:not.filter(([,L])=>/confirmed|likely$/.test(main(L,r=>pub[r.i][s][0]))&&main(L,r=>pub[r.i][s][0])!=="unlikely").map(([k,L])=>k+": "+main(L,r=>pub[r.i][s][0])+": "+((L.find(r=>/[abc]/.test((r.S[s].top||{}).l))||L[0]).S[s].top||{}).w)}
 console.log("  missed as built",out[s].miss.length,out[s].miss.slice(0,12).join("; "));console.log("  unlikely when hidden",out[s].missH.length,out[s].missH.slice(0,14).join("; "));console.log("  called wild where DWR names others only",out[s].falseP.length,out[s].falseP.slice(0,14).join("; "))}
const none=R.filter(r=>r.anyNone>=2000&&!/sample \d{4}: (brook|brown|rainbow)/.test(r.tr)),nk=new Map();for(const r of none){const k=key(r);(nk.get(k)||nk.set(k,[]).get(k)).push(r)}
for(const s of SP)console.log("no-trout surveys,",nk.size,"creeks,",s,"as built:",tally([...nk.values()].map(L=>main(L,r=>pub[r.i][s][0]))),"| hidden:",tally([...nk.values()].map(L=>main(L,r=>hid[r.i][s][0]))));
console.log("rules hold");module.exports=out;
