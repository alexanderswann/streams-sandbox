import {cls,det} from './land.mjs';import {PMTiles} from 'pmtiles';import {VectorTile} from '@mapbox/vector-tile';import * as PB from 'pbf';import fs from 'fs';const Pbf=PB.default||PB.PbfReader||PB.Pbf;
class F{constructor(p){this.fd=fs.openSync(p,'r');this.p=p}getKey(){return this.p}async getBytes(o,l){const b=Buffer.alloc(l);fs.readSync(this.fd,b,0,l,o);return{data:b.buffer.slice(b.byteOffset,b.byteOffset+l)}}}
const R=JSON.parse(fs.readFileSync('reach.json')),M=111320,cs=y=>Math.cos(y*Math.PI/180),dist=(p,q)=>Math.hypot((p[0]-q[0])*M*cs(p[1]),(p[1]-q[1])*M);
const code=p=>!p?'N':p.c===3?'P':p.g||!/^OA/.test(p.a||'OA')?'X':'O';
const dec=s=>{const o=[];let la=0,lo=0;for(let i=0;i<s.length;){let b,h=0,r=0;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<h;h+=5}while(b>=32);la+=r&1?~(r>>1):r>>1;h=0;r=0;do{b=s.charCodeAt(i++)-63;r|=(b&31)<<h;h+=5}while(b>=32);lo+=r&1?~(r>>1):r>>1;o.push([lo/1e5,la/1e5])}return o};
function* along(l,step){for(let i=0;i+1<l.length;i++){const d=dist(l[i],l[i+1]);if(!d)continue;const n=Math.max(1,Math.round(d/step)),ux=(l[i+1][0]-l[i][0])*M*cs(l[i][1])/d,uy=(l[i+1][1]-l[i][1])*M/d;for(let k=0;k<n;k++){const t=(k+.5)/n;yield[l[i][0]+(l[i+1][0]-l[i][0])*t,l[i][1]+(l[i+1][1]-l[i][1])*t,d/n,ux,uy]}}}
// official access points
const mp=new PMTiles(new F(import.meta.dirname+'/../docs/lexington_va/'+'map.pmtiles')),h=await mp.getHeader(),Z=h.maxZoom,n=2**Z,T=(lo,la)=>[(lo+180)/360*n,(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*n].map(Math.floor);
const a=T(-81.23,39.21),b=T(-77.79,36.75),AP=new Map();
for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++){const t=await mp.getZxy(Z,x,y);if(!t)continue;const l=new VectorTile(new Pbf(new Uint8Array(t.data))).layers.parking;if(!l)continue;for(let i=0;i<l.length;i++){const f=l.feature(i);if(f.properties.k!=='access')continue;const g=f.toGeoJSON(x,y,Z).geometry.coordinates;AP.set((f.properties.n||'')+g.map(v=>v.toFixed(3)),{p:f.properties,g})}}
console.log('access points',AP.size,JSON.stringify([...AP.values()].slice(0,3)));
const ap=[...AP.values()],out={};let i=0;
R.sort((p,q)=>p[7]-q[7]||p[6]-q[6]);
for(const r of R){const s={O:0,X:0,P:0,N:0};for(const l of r[9])for(const[x,y,w,ux,uy]of along(l,80))for(const sd of[-1,1]){let c='N';for(const o of[25,60,120]){c=code(await cls(x-uy*sd*o/M/cs(y),y+ux*sd*o/M));if(c!=='N')break}s[c]+=w/2}
 const d=det[r[0]]||{};let off=0;const runs=(d.rt||{}).runs||[];for(const u of runs)if(u.k>=2)for(const[x,y,w]of along(dec(u.g),30)){const c=code(await cls(x,y));if(c==='P'||c==='X')off+=w}
 const near=ap.filter(q=>Math.abs(q.g[1]-r[7]/1e5)<.05&&r[9].some(l=>l.some(p=>dist(p,q.g)<120))).map(q=>q.p.n||'');
 out[r[0]]={O:Math.round(s.O),X:Math.round(s.X),P:Math.round(s.P),N:Math.round(s.N),off:Math.round(off),ap:near};if(++i%20000===0)console.log(i)}
fs.writeFileSync('facts.json',JSON.stringify(out));const v=Object.values(out),t=k=>Math.round(v.reduce((q,x)=>q+x[k],0)/1609);console.log('miles',t('O'),t('X'),t('P'),t('N'),'with access point',v.filter(x=>x.ap.length).length,'walk-in crosses private',v.filter(x=>x.off>30).length);
for(const id of[63290,63755,65789,65815,65820,65771])console.log(id,JSON.stringify(out[id]));
