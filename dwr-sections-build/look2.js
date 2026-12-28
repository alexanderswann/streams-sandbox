const M=require("./mvt.js"),D=require("path").join(__dirname,"../docs/lexington_va/");
const f=M.open(D+"detail.pmtiles");console.log(f.H.min,f.H.max,f.all.length,JSON.stringify(f.meta).slice(0,900));
const fs=require("fs");
// reaches from map z13
const m=M.open(D+"map.pmtiles");const R={};const LA=y=>Math.atan(Math.sinh(Math.PI*(1-2*y/8192)))*180/Math.PI;
// a tile's lines run past its edge: cut there, so no stretch is held twice
const clip=(l,x,y)=>{const w=x/8192*360-180,e=(x+1)/8192*360-180,n=LA(y),so=LA(y+1),out=[];let c=null;for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1],d=[b[0]-a[0],b[1]-a[1]];let t0=0,t1=1,ok=true;for(const[p,q]of[[-d[0],a[0]-w],[d[0],e-a[0]],[-d[1],a[1]-so],[d[1],n-a[1]]]){if(p===0){if(q<0)ok=false}else{const r=q/p;if(p<0)t0=Math.max(t0,r);else t1=Math.min(t1,r)}}
 if(!ok||t0>=t1){c=null;continue}const A=[a[0]+d[0]*t0,a[1]+d[1]*t0],B=[a[0]+d[0]*t1,a[1]+d[1]*t1];if(!c||t0>0){c=[A];out.push(c)}c.push(B);if(t1<1)c=null}return out};for(const e of m.all){const[z,x,y]=M.zxy(e.id);if(z!==13)continue;for(const q of M.layer(m.tile(e),"streams",z,x,y)){const r=R[q.id]=R[q.id]||{id:q.id,p:q.props,parts:[]};q.lines.forEach(l=>clip(l,x,y).forEach(c=>r.parts.push(c)))}}
const a=Object.values(R);let bb=[180,90,-180,-90];a.forEach(r=>r.parts.flat().forEach(([x,y])=>{bb=[Math.min(bb[0],x),Math.min(bb[1],y),Math.max(bb[2],x),Math.max(bb[3],y)]}));
console.log(a.length,"multi-part",a.filter(r=>r.parts.length>1).length,bb,"ss",a.filter(r=>r.p.ss!=null).length,"lk",a.filter(r=>r.p.lk).length);
fs.writeFileSync("dwr/reaches.json",JSON.stringify(a));
