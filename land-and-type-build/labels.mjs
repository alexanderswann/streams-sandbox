// creek_labels.js: per reach, one character for its wild label's species and one for its stocked label's (see labels.js)
import fs from 'fs';import {createRequire} from 'module';import zlib from 'zlib';
const C=import.meta.dirname+'/../',{find,words}=createRequire(import.meta.url)(C+'docs/lib/streams/labels.js');
const D=JSON.parse(fs.readFileSync('det.json')),W=JSON.parse(fs.readFileSync('W.json')),h={};new Function('window',fs.readFileSync('creek_history.js','utf8'))(h);const H=h.CREEK_HISTORY,n=71336,KS={Brook:'B',Rainbow:'R',Brown:'N',Tiger:'T'};
const st={};for(const x of H.stock){const c={};for(const e of W[x[1]+'|'+x[0]].filter(e=>e.d>20250000))for(const k of e.s.split(', ')){const q=KS[k.split(' ')[0]];if(q)c[q]=(c[q]||0)+1}const s=Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).join('');for(const j of[4,5])x[j].reduce((v,d)=>(st[v+d]=s,v+d),0)}
const hist={};for(const[id,[d,i]]of Object.entries(H.reach)){if(d>=.1)continue;const y=H.site[i][4].filter(e=>e[1]>0||e[2]===1).at(-1);if(y)hist[id]=y[0]}
const sets=[''],ix=s=>{let i=sets.indexOf(s);if(i<0)i=sets.push(s)-1;return String.fromCharCode(48+i)};const R=JSON.parse(fs.readFileSync('reach.json')),nm={};for(const r of R)nm[r[0]]=r[1];let w='',s='';const cnt={};
for(let id=0;id<n;id++){const x=D[id]||{},o=find(x.tr,'',[],nm[id]),sch=st[id]||Object.keys(o.st).join('')||[...new Set(o.plan)].join(''),stk=sch||(o.special&&!/WVDNR/.test(x.tr)?'?':''),conf={...o.conf};if(hist[id]&&!(conf.B&&conf.B.y>hist[id]))conf.B={y:hist[id]};
 const l=['B','R','N'].map(k=>[k,conf[k]&&!stk.includes(k)?conf[k].y:0,o.des[k]?1:0]).filter(e=>e[1]||e[2]).sort((a,b)=>b[1]-a[1]||b[2]-a[2]).map(e=>e[0]).join('');
 w+=ix(l);s+=ix(stk);const L=words('Wild',l);cnt[L]=(cnt[L]||0)+1}
if(sets.length>70)throw sets.length;const t='window.CREEK_LABELS='+JSON.stringify({built:'2026-12-27',sets,w,s,hist});fs.writeFileSync('creek_labels.js',t);const z=zlib.gzipSync(t,{level:9});fs.writeFileSync(C+'docs/lexington_va/creek_labels.js.gz',z);console.log(z.length,sets.length,cnt);
const pick=(q,f)=>{const c={};for(const r of R)if(r[1]===q&&(!f||f(r))){const k=words('Wild',sets[w.charCodeAt(r[0])-48])+' / '+(sets[s.charCodeAt(r[0])-48]||'-');c[k]=(c[k]||0)+1}console.log(q,JSON.stringify(c))};
for(const q of['South Buffalo Creek','Mossy Creek','Saint Marys River','Staunton River','Rapidan River','Tye River','Jackson River','Smith River','Buffalo Creek','Irish Creek','Second Creek','Ramseys Draft','Little Stony Creek'])pick(q);
const sb=R.find(r=>r[1]==='South Buffalo Creek'&&/DWR/.test(D[r[0]].tr));console.log(sb&&D[sb[0]].tr);
