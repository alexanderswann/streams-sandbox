// Stream type and land access for every reach of the Lexington map -> docs/lexington_va/creek_facts.js
import fs from 'fs';
// ---- the rules (every threshold is here) ----
export const RULE={
 damFt:60, damAcreFt:5000, damMi2:5,        // a dam big enough to change the river below it (National Inventory of Dams)
 damMiles:10, damGrow:2,                    // its effect is followed this far down, or until the drainage area doubles
 springLime:75, springNear:300, springSlope:1, springMi2:20,   // % limestone, meters to a mapped spring, % slope, sq mi
 limeStrong:70, lime:40,                    // % of the watershed on limestone or dolomite
 freeLime:20, freeSlope:1, freeSlopeLow:0.3,                  // under this much limestone, and at least this slope (%); between the two slopes: low confidence
};
const J=f=>JSON.parse(fs.readFileSync(f)),R=J('reach.json'),det=J('det.json'),match=J('match.json'),dams=J('damtrace.json'),F=J('facts.json'),SP=J('springs.json').features.map(f=>[f.geometry.coordinates,f.properties.tip]);
const M=111320,cs=y=>Math.cos(y*Math.PI/180),sd=(p,a,b)=>{const k=M*cs(p[1]),ax=(a[0]-p[0])*k,ay=(a[1]-p[1])*M,dx=(b[0]-a[0])*k,dy=(b[1]-a[1])*M,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));return Math.hypot(ax+t*dx,ay+t*dy)};
const by={};for(const i in match)(by[match[i]]??=[]).push(+i);
// below each big dam
const tail={};for(const k in dams){const{d,path,s}=dams[k];const[nm,riv,,,ft,af,mi2]=d;if(!(ft>=RULE.damFt&&af>=RULE.damAcreFt&&mi2>=RULE.damMi2)||s>250||/Tailings/.test(d[7]))continue;
 for(const[c,m,a]of path){if(m>RULE.damMiles||a>RULE.damGrow*path[0][2])break;for(const i of by[c]||[])if(!tail[i]||m<tail[i][1])tail[i]=[nm.replace(/ Dam$/,''),m,ft,path[0][2]]}}
const P=[ // what the states publish: [name, test on (area km2, lat, lon), type, confidence, words, link]
 ['Mossy Creek',(a,y,x)=>y>38.3&&x<-78.98,'S','h',"Virginia DWR calls it a limestone spring creek",'https://dwr.virginia.gov/waterbody/mossy-creek/'],
 ['Jackson River',(a,y)=>a>=887.9&&a<=1145&&y<37.9515,'T','h',"Virginia DWR manages it as a tailwater, from Gathright Dam to Covington",'https://dwr.virginia.gov/waterbody/jackson-river/'],
 ['Smith River',a=>a>=549,'T','h',"Virginia DWR manages it as a tailwater, below Philpott Dam",'https://dwr.virginia.gov/waterbody/smith-river/'],
 ['North River',(a,y,x)=>a>=39.5&&a<=63&&y<38.345&&x<-79.2,'T','m',"Virginia DWR lists this stretch, between Elkhorn Lake and the Staunton Dam, as the North River Tailwaters",'https://dwr.virginia.gov/waterbody/north-river/'],
 ['Buffalo Creek',(a,y,x)=>a>=105&&a<=230&&y>37.7&&y<37.78&&x<-79.49,'F','h',"Virginia DWR calls it a spring-fed freestone stream",'https://dwr.virginia.gov/blog/special-regulation-trout-something-for-everyone/','s'],
];
const TAG=[['South River',(a,y,x)=>a>=190&&a<=330&&y>37.98&&x>-79.02,"Virginia DWR says large springs cool it on the way to Waynesboro"],['Second Creek',(a,y,x)=>a>=120&&y<37.75&&x<-80.4,"West Virginia DNR calls it a large spring-fed stream"],['Rich Creek',(a,y,x)=>a>=30&&x<-80.6&&y<37.45,"West Virginia DNR calls it cold and spring-fed"]];
const n=R.length,T=Array(n).fill('U'),Cn=Array(n).fill('-'),lm=Array(n).fill(0),E={},acc=Array(n).fill('00'),near={},cnt={};
const ch=v=>String.fromCharCode(48+v);
for(const r of R){const[id,nm,,ak,,g10,xi,yi]=r,a=ak/100,y=yi/1e5,x=xi/1e5,gr=g10==null?null:g10/10,d=det[id]||{};const lime=+(/^(\d+)%/.exec(d.dr||'')||[0,0])[1],ev={};lm[id]=lime;
 let sp=null;for(const[p,t]of SP)if(Math.abs(p[1]-y)<.06&&Math.abs(p[0]-x)<.06)for(const l of r[9])for(let i=0;i+1<l.length;i++){const q=sd(p,l[i],l[i+1]);if(q<=RULE.springNear&&(!sp||q<sp[0]))sp=[q,t]}
 const pub=P.find(p=>p[0]===nm&&p[1](a,y,x)),tg=TAG.find(p=>p[0]===nm&&p[1](a,y,x));
 if(sp)ev.s=Math.round(sp[0]*3.281/10)*10;if(tg)ev.g=TAG.indexOf(tg);
 if(pub){T[id]=pub[2];Cn[id]=pub[3];ev.p=P.indexOf(pub)}
 else if(tail[id]&&a>=.7*tail[id][3]){T[id]='T';Cn[id]='l';ev.d=[tail[id][0],tail[id][2],Math.round(tail[id][1]*10)/10]}
 else if(sp&&lime>=RULE.springLime&&gr!=null&&gr<=RULE.springSlope&&a/2.59<=RULE.springMi2){T[id]='S';Cn[id]='l'}
 else if(lime>=RULE.lime){T[id]='L';Cn[id]=lime>=RULE.limeStrong?'m':'l'}
 else if(d.bk&&gr!=null&&gr>=RULE.freeSlopeLow){T[id]='F';Cn[id]=lime<RULE.freeLime&&gr>=RULE.freeSlope?'m':'l'}
 if(Object.keys(ev).length)E[id]=ev;
 const f=F[id];const tot=f.O+f.X+f.P+f.N||1,o=f.O/tot,pr=(f.P+f.X)/tot;acc[id]=ch(o>0&&o<.05?1:Math.floor(o*20+1e-6))+ch(Math.min(20,Math.round(pr*20)))+ch((f.off>30?1:0)+(f.X/tot>.05?2:0));
 if(f.ap.filter(Boolean).length)near[id]=[...new Set(f.ap.filter(Boolean))].slice(0,3);
 const k=T[id]+Cn[id];(cnt[k]??=[0,0])[0]++;cnt[k][1]+=tot/1609}
for(const k in cnt)cnt[k][1]=Math.round(cnt[k][1]);console.log(cnt);
const dz={};for(const i in E)if(E[i].d)(dz[E[i].d[0]]??=new Set()).add(R.find(r=>r[0]==i)[1]||'unnamed');console.log(Object.entries(dz).map(([k,v])=>k+': '+[...v].join(', ')).join('\n'));
console.log('published',P.map((p,i)=>p[0]+' '+Object.values(E).filter(e=>e.p===i).length),TAG.map((p,i)=>p[0]+' '+Object.values(E).filter(e=>e.g===i).length));
console.log('spring creeks',[...new Set(R.filter(r=>T[r[0]]==='S').map(r=>(r[1]||'unnamed')+' '+Cn[r[0]]))].join('; '));
const o={built:'2026-12-26',jackson:P.findIndex(p=>p[0]==='Jackson River'),rule:RULE,pub:P.map(p=>[p[4],p[5]]),tag:TAG.map(p=>p[2]),type:T.join(''),conf:Cn.join(''),lime:lm.map(v=>ch(Math.round(v/2))).join(''),acc:acc.join(''),ev:E,near};
fs.writeFileSync('creek_facts.js','window.CREEK_FACTS='+JSON.stringify(o)+';\n');
for(const f of['creek_facts.js'])console.log(f,fs.statSync(f).size,(await import('zlib')).gzipSync(fs.readFileSync(f)).length);
