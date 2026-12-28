import {PMTiles} from 'pmtiles';import {VectorTile} from '@mapbox/vector-tile';import * as PB from 'pbf';import fs from 'fs';import zlib from 'zlib';const Pbf=PB.default||PB.PbfReader||PB.Pbf;
class F{constructor(p){this.fd=fs.openSync(p,'r');this.p=p}getKey(){return this.p}async getBytes(o,l){const b=Buffer.alloc(l);fs.readSync(this.fd,b,0,l,o);return{data:b.buffer.slice(b.byteOffset,b.byteOffset+l)}}}
const D=import.meta.dirname+'/../docs/lexington_va/';
const T=(lo,la,n)=>[(lo+180)/360*n,(1-Math.asinh(Math.tan(la*Math.PI/180))/Math.PI)/2*n];
// details
const dp=new PMTiles(new F(D+'detail.pmtiles')),det={};let a=T(-81.23,39.21,4096).map(Math.floor),b=T(-77.79,36.75,4096).map(Math.floor);
for(let x=a[0];x<=b[0];x++)for(let y=a[1];y<=b[1];y++){const t=await dp.getZxy(12,x,y);if(!t)continue;const j=JSON.parse(new TextDecoder().decode(t.data)).s||{};for(const i in j){const q=j[i];det[i]={dr:q.dr,bk:q.bk,acc:q.acc,tr:q.tr,st:q.st,g:q.g,el:q.el,tp:q.tp||q.wt,rt:q.rt}}}
console.log('details',Object.keys(det).length,JSON.stringify(Object.values(det)[5000]));fs.writeFileSync('det.json',JSON.stringify(det));export{det};
// land class at a point: {c, g(closed)}
const L=new PMTiles(new F(D+'land.pmtiles')),N=8192,cache=new Map();
async function tile(x,y){const k=x+'/'+y;if(cache.has(k))return cache.get(k);const t=await L.getZxy(13,x,y);let fs_=[];if(t){const v=new VectorTile(new Pbf(new Uint8Array(t.data))).layers.land;if(v)for(let i=0;i<v.length;i++){const f=v.feature(i);fs_.push([f.properties,f.loadGeometry(),f.extent])}}if(cache.size>4000)cache.clear();cache.set(k,fs_);return fs_}
const inR=(g,x,y)=>{let s=false;for(const r of g)for(let i=0,j=r.length-1;i<r.length;j=i++){const p=r[i],q=r[j];if((p.y>y)!==(q.y>y)&&x<(q.x-p.x)*(y-p.y)/(q.y-p.y)+p.x)s=!s}return s};
export async function cls(lo,la){const [X,Y]=T(lo,la,N),x=Math.floor(X),y=Math.floor(Y);let best=null;for(const [p,g,e] of await tile(x,y))if(inR(g,(X-x)*e,(Y-y)*e)&&(!best||p.c<best.c))best=p;return best}

// land_core g list

