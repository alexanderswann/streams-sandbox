// Builds creek_history.js: brook trout surveys by site and year, Virginia's stocking by year, dry and flood years.
// node history.mjs   (needs reach.json, match.json, det.json, stock/<year>.html, gage/<site>.txt, SE_BKT_SampleCounts.csv)
import fs from 'fs';import{csv}from'./csv.mjs';
const P='SE_BKT_SampleCounts.csv';
const L=csv(fs.readFileSync(P,'utf8')),H=L.shift(),rows=L.map(r=>Object.fromEntries(H.map((k,i)=>[k,r[i]]))).filter(r=>/Virginia/.test(r.State)&&/^\d+\/\d+\/\d{4}$/.test(r.SampleDate)&&+r.Latitude);
const R=JSON.parse(fs.readFileSync('reach.json')),M=JSON.parse(fs.readFileSync('match.json')),D=JSON.parse(fs.readFileSync('det.json')),by=new Map(R.map(r=>[r[0],r]));
const norm=s=>(s||'').toLowerCase().replace(/['’.]/g,'').replace('ponding','pounding').replace('rennet','runnett').replace('south fork rockfish','south rockfish').replace('east hawksbill','hawksbill').replace(/\bmtn\b/g,'mountain').replace(/\b(n|north) ?(f|fk|fork)\b/g,'north fork').replace(/\b(s|south) ?(f|fk|fork)\b/g,'south fork').replace(/\b(run|creek|river|branch|cr|br|r|the|upper|lower)\b/g,'').replace(/[^a-z]/g,'');
const m=(a,b)=>Math.hypot((a[0]-b[0])*Math.cos(a[1]*Math.PI/180)*111320,(a[1]-b[1])*111320);
const dist=(s,g)=>{let b=1e9;const k=Math.cos(s[1]*Math.PI/180)*111320;for(const l of g)for(let i=0;i<Math.max(1,l.length-1);i++){const a=l[i],e=l[i+1]||a,ax=(a[0]-s[0])*k,ay=(a[1]-s[1])*111320,dx=(e[0]-a[0])*k,dy=(e[1]-a[1])*111320,t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/(dx*dx+dy*dy||1)));b=Math.min(b,Math.hypot(ax+t*dx,ay+t*dy))}return b};
// sites: the same creek name within 100 m is one site
const S=[];for(const r of rows){const p=[+r.Longitude,+r.Latitude];let s=S.find(s=>s.n===r.StreamName&&s.src===r.Source&&m(s.p,p)<100);if(!s)S.push(s={n:r.StreamName,src:r.Source,p,c:new Set,r:[]});s.r.push(r);s.c.add(+r.COMID)}
const cell={};for(const r of R)for(const l of r[9])for(const p of l){const k=Math.floor(p[0]*50)+','+Math.floor(p[1]*50);(cell[k]=cell[k]||new Set).add(r[0])}
let drop=0,out=0;const ok=[];for(const s of S){const c=new Set;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const id of cell[(Math.floor(s.p[0]*50)+i)+','+(Math.floor(s.p[1]*50)+j)]||[])c.add(id);if(!c.size){out++;continue}
 const near=[...c].map(id=>[dist(s.p,by.get(id)[9]),id]).filter(x=>x[0]<=150).sort((a,b)=>a[0]-b[0]);
 const hit=near.find(x=>norm(by.get(x[1])[1])===norm(s.n)&&norm(s.n))||(near[0]&&s.c.has(M[near[0][1]])&&near[0][0]<60?near[0]:null);
 if(!hit){drop++;continue}s.id=hit[1];ok.push(s)}
// dry year: the lowest 7-day flow of July to October is among the lowest tenth of 1978-2022; flood year: the highest day is among the highest tenth
const G=fs.readdirSync('gage').map(f=>{const y={},t=fs.readFileSync('gage/'+f,'utf8');let nm=t.match(/USGS \d+ (.+)/)[1].trim();for(const l of t.split('\n')){if(!l.startsWith('USGS'))continue;const c=l.split('\t'),v=parseFloat(c[3]);if(!(v>=0))continue;const Y=+c[2].slice(0,4),mo=+c[2].slice(5,7);const o=y[Y]=y[Y]||{n:0,mx:0,s:[]};o.n++;o.mx=Math.max(o.mx,v);if(mo>6&&mo<11)o.s.push(v)}
 const Y=Object.keys(y).filter(k=>y[k].n>=350);for(const k of Y){const s=y[k].s;let lo=1e9;for(let i=0;i+7<=s.length;i++)lo=Math.min(lo,s.slice(i,i+7).reduce((a,b)=>a+b)/7);y[k].lo=lo}
 const n=Math.round(Y.length/10);return{id:f.slice(0,8),nm,n:Y.length,dry:[...Y].sort((a,b)=>y[a].lo-y[b].lo).slice(0,n).map(Number).sort(),wet:[...Y].sort((a,b)=>y[b].mx-y[a].mx).slice(0,n).map(Number).sort()}});
const LL={'01620500':[-79.239,38.335],'01632900':[-78.643,38.693],'01634500':[-78.329,39.081],'01665500':[-78.34,38.281],'02011400':[-79.881,38.042],'02015700':[-79.57,38.195],'02018000':[-79.911,37.666],'02027500':[-79.028,37.702],'02059500':[-79.52,37.173],'02070000':[-79.987,36.568],'03173000':[-80.71,37.268],'03180500':[-79.833,38.544]};
const num=v=>v==='NA'||v===''?null:+v,SRC=[...new Set(ok.map(s=>s.src))];
// a year at a site: [year, grown fish caught in the first pass per 100 m or -1, young fish seen 1/0/-1]
const kendall=v=>{let s=0,n=v.length;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)s+=Math.sign(v[j][1]-v[i][1]);const z=(s-Math.sign(s))/Math.sqrt(n*(n-1)*(2*n+5)/18);return Math.abs(z)>=1.96?Math.sign(z):0};
const sites=ok.map(s=>{const y={};for(const r of s.r){const Y=+r.SampleDate.split('/')[2],o=y[Y]=y[Y]||{d:[],a:0,yo:-1};const a=num(r.pass1_Adult),l=+r.StreamLength_m;if(a!=null&&l>0)o.d.push(a/l*100);
  const q=['pass1_YOY','pass2_YOY','pass3_YOY'].map(k=>num(r[k])).filter(v=>v!=null);if(q.length)o.yo=Math.max(o.yo,q.some(v=>v>0)?1:0)}
 const Y=Object.entries(y).map(([k,o])=>[+k,o.d.length?+(o.d.reduce((a,b)=>a+b)/o.d.length).toFixed(1):-1,o.yo]).sort((a,b)=>a[0]-b[0]);
 const v=Y.filter(x=>x[1]>=0),t=v.length>=10&&v.at(-1)[0]-v[0][0]>=15?kendall(v):null;
 const g=G.map((g,i)=>[m(s.p,LL[g.id]),i]).sort((a,b)=>a[0]-b[0])[0][1];
 return{id:s.id,n:s.n,s:SRC.indexOf(s.src),g,t,y:Y}}).sort((a,b)=>b.y.length-a.y.length);
// a reach shows the best site on its own creek (same name) within 1 mile, else a site on the reach itself
const near={};sites.forEach((s,i)=>{const p=ok.find(o=>o.id===s.id&&o.n===s.n&&SRC[s.s]===o.src).p,n=by.get(s.id)[1];s.p=p.map(v=>+v.toFixed(4));for(const r of R){if(r[0]!==s.id&&!(n&&r[1]===n))continue;const d=dist(p,r[9]);if(r[0]===s.id||d<=1609)(near[r[0]]=near[r[0]]||[]).push([Math.round(d/160.9)/10,i])}});
const reach={};for(const k in near)reach[k]=near[k].sort((a,b)=>a[0]-b[0])[0];
// ---- stocking ----
const MO=['January','February','March','April','May','June','July','August','September','October','November','December'],W={};
for(let y=2016;y<=2026;y++){const h=fs.readFileSync(`stock/${y}.html`,'utf8');for(const r of h.slice(h.search(/<tbody/)).split(/<tr[^>]*>/).slice(1)){const d=r.match(/date_stocked">\s*(\w+) (\d+), (\d+)/),c=(r.match(/locality_name">([^<]*)/)||[])[1],w=(r.match(/waterbody_details">([^<\[]*)/)||[])[1];if(!d||!w||/No Stockings/.test(w)||/^Statewide/.test(c))continue;
 const wn=w.replace(/&#8217;|&rsquo;/g,"'").replace(/&amp;/g,'&').replace(/\s+/g,' ').trim(),k=c.trim()+'|'+wn;(W[k]=W[k]||[]).push({d:+d[3]*10000+(MO.indexOf(d[1])+1)*100+ +d[2],s:[...r.matchAll(/<li>([^<]*)<\/li>/g)].map(x=>x[1].trim()).sort().join(', ')})}}
// Which stocking belongs to which reach is settled by stocking-build/ (by county and mapped section): the words it wrote name the water and the county.
const wkey=(c,w)=>c+"|"+w.toLowerCase().replace(/regulation/,"reg").replace(/\W*double stocking\W*$/,"").replace(/[^a-z0-9()]/g,""),keyOf=new Map,pats=new Map,here=new Set,miss={};
// one water under two spellings, such as "(Double stocking)", is one water
for(const k of Object.keys(W)){const w=wkey(...k.split("|")),a=keyOf.get(w);if(a){W[a].push(...W[k]);delete W[k]}else keyOf.set(w,k)}
for(const[id,x]of Object.entries(D)){const q=/VA DWR stocked it (on another stretch, (?:about [\d.]+ mi away, )?)?\d+x in \d{4}, last \w+ \d+, \d{4}(?: \([^)]*\))?: (.*?), ((?:City of )?[^,·(]*?)(?= \(| · |$)( \(the state doesn't map)?/.exec(x.tr||"");if(!q)continue;
 const k=keyOf.get(wkey(q[3],q[2]));if(!k){miss[q[3]+"|"+q[2]]=(miss[q[3]+"|"+q[2]]||0)+1;continue}(pats.get(k)||pats.set(k,[]).get(k)).push(+id);if(!q[1]&&!q[4])here.add(+id)}
console.log("stocked waters",pats.size,"not found in the state's list",miss);
// the reaches on the state's own mapped section; elsewhere on the creek the card says so. The Jackson tailwater
// carries a label from above the lake in the map's data, so it gets none
import zlib from 'zlib';
const lib=import.meta.dirname+'/../docs/lexington_va/',ev=(z,n)=>{const w={};new Function('window',zlib.gunzipSync(fs.readFileSync(lib+z)).toString())(w);return w[n]};
const CF=ev('creek_facts.js.gz','CREEK_FACTS');
const dl=l=>l.map((v,i)=>i?v-l[i-1]:v);
const stock=[...pats].map(([k,all])=>{const ids=all.filter(i=>(CF.ev[i]||{}).p!==CF.jackson);const v=W[k],c=Array(11).fill(0),mo=Array(12).fill(0);for(const e of v){c[Math.floor(e.d/10000)-2016]++;mo[Math.floor(e.d/100)%100-1]++}ids.sort((a,b)=>a-b);return[k.split('|')[1],k.split('|')[0],c,mo,dl(ids.filter(i=>here.has(i))),dl(ids.filter(i=>!here.has(i)))]});
fs.writeFileSync('W.json',JSON.stringify(W));
const o={built:'2026-12-26',src:SRC,gage:G.map(g=>[g.nm,g.dry,g.wet]),site:sites.map(s=>[s.n,s.s,s.g,s.t,s.y]),reach,stock};
fs.writeFileSync('creek_history.js','window.CREEK_HISTORY='+JSON.stringify(o));
console.log({S:S.length,out,drop,sites:sites.length,samples:ok.reduce((a,s)=>a+s.r.length,0),reaches:Object.keys(reach).length,ten:sites.filter(s=>s.y.length>=10).length,trend:sites.reduce((a,s)=>(a[s.t]=(a[s.t]||0)+1,a),{}),waters:stock.length,stockHere:stock.reduce((a,s)=>a+s[4].length,0),stockElse:stock.reduce((a,s)=>a+s[5].length,0),bytes:JSON.stringify(o).length});
G.forEach(g=>console.log(g.nm,g.n,'dry',g.dry.join(),'flood',g.wet.join()));console.log(JSON.stringify(sites.slice(0,2)));console.log(JSON.stringify(stock.slice(0,3)).slice(0,700));
