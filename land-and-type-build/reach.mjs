import {PMTiles} from 'pmtiles';import {VectorTile} from '@mapbox/vector-tile';import * as PB from 'pbf';import fs from 'fs';const Pbf=PB.default||PB.PbfReader||PB.Pbf;
class F{constructor(p){this.fd=fs.openSync(p,'r');this.p=p}getKey(){return this.p}async getBytes(o,l){const b=Buffer.alloc(l);fs.readSync(this.fd,b,0,l,o);return{data:b.buffer.slice(b.byteOffset,b.byteOffset+l)}}}
const D=import.meta.dirname+'/../docs/lexington_va/';const p=new PMTiles(new F(D+'map.pmtiles'));const z=12,n=2**z;const R=new Map(),dams=[],wt=[],gz={};
const X=l=>Math.floor((l+180)/360*n),Y=l=>Math.floor((1-Math.asinh(Math.tan(l*Math.PI/180))/Math.PI)/2*n);
for(let x=X(-81.23);x<=X(-77.79);x++)for(let y=Y(39.21);y<=Y(36.75);y++){const t=await p.getZxy(z,x,y);if(!t)continue;const v=new VectorTile(new Pbf(new Uint8Array(t.data)));
 for(const k in v.layers)gz[k]=(gz[k]||0)+v.layers[k].length;const s=v.layers.streams;if(s)for(let i=0;i<s.length;i++){const f=s.feature(i),q=f.properties;let r=R.get(f.id);if(!r)R.set(f.id,r={i:f.id,p:q,g:[]});const g=f.toGeoJSON(x,y,z).geometry;r.g.push(...(g.type==='LineString'?[g.coordinates]:g.coordinates))}}
console.log('reaches',R.size,'max id',Math.max(...R.keys()),JSON.stringify(gz));
fs.writeFileSync('reach.json',JSON.stringify([...R.values()].map(r=>[r.i,r.p.n||null,r.p.k||null,r.p.a,r.p.q??null,r.p.gr??null,r.p.xi,r.p.yi,r.p.fs??null,r.g.map(l=>l.map(c=>[+c[0].toFixed(5),+c[1].toFixed(5)]))])));
