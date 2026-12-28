import fs from 'fs';import{run,R,C,lime,PUB,T,A,D}from'./types2.mjs';const P=run(true);
const W={F:'Freestone',L:'Limestone-influenced',S:'Spring creek',T:'Tailwater',U:'Unclassified'},c={h:'high',m:'medium',l:'low','-':'none'};
const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;const al=t=>[t.includes('s')&&'spring-fed',t.includes('l')&&'limestone-influenced',t.includes('d')&&'below a dam'].filter(Boolean).join(', ');
// people read Fahrenheit
const f=s=>s.replace(/water ([\d.]+) C between/g,(_,a)=>`water ${(a*1.8).toFixed(0)} F between`);
const rows=[['reach','stream','runs into','sq mi','lat','lon','old type','old confidence','new type','also','new confidence','limestone % of watershed','rock under reach','evidence'].map(q).join()];let ch=0,cc=0;
for(const r of R){const i=r[0],o=C.type[i],n=P.type[i];if(o!==n)ch++;if(o===n&&C.conf[i]===P.conf[i]&&!P.tra[i])continue;cc++;rows.push([i,r[1]||'unnamed',r[2]||'',(r[3]/259).toFixed(2),r[7]/1e5,r[6]/1e5,W[o],c[C.conf[i]],W[n],al(P.tra[i]),c[P.conf[i]],lime(i),(D[i].bk||'').split(' · ')[0],f(P.why[i])||(n==='U'?'evidence missing or in conflict':'rock and slope only')].map(q).join())}
fs.writeFileSync('changes.csv','\ufeff'+rows.join('\r\n'));console.log('type changes',ch,'rows',cc);
const mi=[...R];const cnt=(t)=>{const o={};for(const r of R)o[t[r[0]]]=(o[t[r[0]]]||0)+1;return o};console.log(cnt(C.type),cnt(P.type));
const g=(name,sel)=>{const v=R.filter(sel);const o={},n={},cf={};for(const r of v){const i=r[0];o[C.type[i]]=(o[C.type[i]]||0)+1;n[P.type[i]+P.tra[i]+' '+P.conf[i]]=(n[P.type[i]+P.tra[i]+' '+P.conf[i]]||0)+1}console.log(name,v.length,'old',JSON.stringify(o),'new',JSON.stringify(n))};
g('F, 20%+ limestone',r=>C.type[r[0]]==='F'&&lime(r[0])>=20);g('old S',r=>C.type[r[0]]==='S');g('old T',r=>C.type[r[0]]==='T');g('L not on carbonate',r=>C.type[r[0]]==='L'&&!/\(carbonate\)/.test((D[r[0]].bk||'').split(' · ')[0]));
const s={};for(const r of R)if(P.type[r[0]]==='S'){const k=(r[1]||'unnamed to '+r[2])+' '+P.conf[r[0]]+' was '+C.type[r[0]];(s[k]??=[]).push(r)}for(const k in s)console.log(k,s[k].length,(s[k][0][7]/1e5).toFixed(3),(s[k][0][6]/1e5).toFixed(3),f(P.why[s[k].at(-1)[0]]).slice(0,170));
const ls={};for(const r of R)if(C.type[r[0]]==='S'&&P.type[r[0]]!=='S'){const k=(r[1]||'unnamed to '+r[2])+' -> '+P.type[r[0]]+P.conf[r[0]];ls[k]=(ls[k]||0)+1}console.log('lost S',ls);
