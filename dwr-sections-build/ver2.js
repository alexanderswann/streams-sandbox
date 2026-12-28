const fs=require("fs");let s=fs.readFileSync("ver.js","utf8");s=s.slice(0,s.indexOf("// section ends"));eval(s+`
const near=p=>{let b=1e9;for(const{l}of lines)for(let i=0;i+1<l.length;i++){if(Math.abs(l[i][0]-p[0])>4000||Math.abs(l[i][1]-p[1])>4000)continue;b=Math.min(b,sd(p,l[i],l[i+1]))}return b};
const E=[];dw.forEach(d=>{const e=d.ls.flatMap(l=>[l[0],l[l.length-1]]);e.forEach((p,i)=>{if(!e.some((q,j)=>i!==j&&Math.hypot(p[0]-q[0],p[1]-q[1])<30))E.push({w:d.w+"#"+d.id,p,d:near(p)})})});
const on=E.filter(e=>e.d<2000);console.log("DWR ends on our map",on.length,"our border within 50 m",on.filter(e=>e.d<=50).length);on.filter(e=>e.d>50).forEach(e=>console.log("  short by",Math.round(e.d)+" m",e.w));
// our loose ends that stop where DWR's do not
const oe=lines.flatMap(x=>[[x.l[0],x.n],[x.l[x.l.length-1],x.n]]);const loose=oe.filter(([p],i)=>!oe.some(([q],j)=>i!==j&&Math.hypot(p[0]-q[0],p[1]-q[1])<8));let ok=0;const o=[];for(const[p,n]of loose){const b=Math.min(...dw.flatMap(d=>d.ls.flatMap(l=>[l[0],l[l.length-1]])).map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));if(b<=60)ok++;else o.push(n+" "+Math.round(b)+"m at "+(p[1]/KY).toFixed(4)+","+(p[0]/KX).toFixed(4))}
console.log("our loose ends",loose.length,"at a DWR end",ok);console.log(o.join("\\n"))`);
