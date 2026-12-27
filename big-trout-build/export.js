// candidates -> bt.json: one entry per creek stretch, with access, place name, type, months, math and words
const fs=require("fs");const S=require("./score.js"),L=require("./land.js");const{R,C,up,dn,W}=S;const FL=JSON.parse(fs.readFileSync(__dirname+"/flow.json"));
const km=(a,b)=>Math.hypot((a.x-b.x)*88,(a.y-b.y)*111.2),base=n=>(n||"").replace(/ \(side channel\)/,"");
const ga={};for(const r of R)if(r.gauge&&!/side channel/.test(r.n||"")&&FL[r.gauge]&&FL[r.gauge].runs&&FL[r.gauge].to>"2026-12-15")(ga[r.gauge]??=[]).push(r);const gs=Object.entries(ga).map(([id,a])=>({id,r:a.sort((x,y)=>x.a-y.a)[a.length>>1]}));
const gaugeFor=r=>{let b=null,bs=1e9;for(const g of gs){const s=Math.abs(Math.log(g.r.a/r.a))*.5+km(g.r,r)/40+Math.abs(g.r.lime-r.lime)/60;if(s<bs){bs=s;b=g}}return b};
// the river an unnamed creek reaches, and how far above the next named creek's mouth
const place=i=>{let c=i,n=0;while(c>=0&&!base(R[c].n)&&n++<300)c=dn[c];if(c<0)return null;const M=base(R[c].n);let d=0,e=c;for(let k=0;k<200;k++){const j=dn[e];d+=R[e].mi||0;if(j<0||base(R[j].n)!==M)return{M,d,to:null};const t=up[j].find(u=>u!==e&&base(R[u].n)&&base(R[u].n)!==M);if(t!=null)return{M,d,to:base(R[t].n)};e=j}return{M,d:null}};
const nm=r=>{if(base(r.n))return base(r.n);const p=place(r.id);return p?`Unnamed creek, enters ${p.M}${p.d==null?"":p.to?` ${p.d<.1?"beside":p.d.toFixed(1)+" mi above"} ${p.to}`:` ${p.d.toFixed(1)} mi above its mouth`}`:"Unnamed creek"};
// Virginia counties and cities (US Census TIGERweb, State_County layer 1, read 2026-12-27)
const CO=JSON.parse(fs.readFileSync(__dirname+"/counties.json")).features.flatMap(f=>(f.geometry.type==="Polygon"?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>({n:f.properties.NAME,p,x0:Math.min(...p[0].map(q=>q[0])),x1:Math.max(...p[0].map(q=>q[0])),y0:Math.min(...p[0].map(q=>q[1])),y1:Math.max(...p[0].map(q=>q[1]))})));
const inR=(l,x,y)=>{let c=false;for(let i=0,j=l.length-1;i<l.length;j=i++)if((l[i][1]>y)!==(l[j][1]>y)&&x<(l[j][0]-l[i][0])*(y-l[i][1])/(l[j][1]-l[i][1])+l[i][0])c=!c;return c};
const county=r=>{const c=CO.find(c=>r.x>=c.x0&&r.x<=c.x1&&r.y>=c.y0&&r.y<=c.y1&&inR(c.p[0],r.x,r.y)&&!c.p.slice(1).some(h=>inR(h,r.x,r.y)));return c?c.n.replace(/ city$/," (city)"):"West Virginia"};
(async()=>{
 C.sort((a,b)=>b.s-a.s);const out=[];
 // the best 400, then up to 8 for each Virginia county, so a county with weaker water still has a list
 const per={};for(const x of C){if(x.s<45)break;const r=R[x.i],co=county(r);if(out.length>=400){if(co==="West Virginia"||(per[co]||0)>=8)continue}if(/side channel/.test(r.n||"")||r.mi<.05)continue;const far=base(r.n)?8:1.5;
  if(out.some(o=>o.x.type===x.type&&base(R[o.x.i].n)===base(r.n)&&km(R[o.x.i],r)<far))continue;
  const g=r.g.slice().sort((a,b)=>b.length-a.length),pts=r.g.flatMap(l=>L.every(l,100));let ok=0,bad=0,how=null;for(const q of pts){const l=await L.legal(q,r.n);if(l&&l[0]!=="A"){ok++;how??=l}else if((await L.land(q)).bad)bad++;else if(l){how??=l;ok+=.01}}
  const f=ok/pts.length,acc=f>=.5?(how[0]==="L"?"permit":"public"):ok>0?"part":bad/pts.length>=.5||/No Public Access|Restricted/.test(r.flags||"")?"private":"unknown";
  out.push({x,acc,u:how?how[1]:null,f,co});per[co]=(per[co]||0)+1}
 const rows=out.map(({x,acc,u,f,co})=>{const r=R[x.i],P=x.P,rv=P?R[P.to]:null,b=x[x.sp==="brown"?"b":"q"],T=x.X.T||r.T,gg=gaugeFor(r),F=FL[gg.id];
  const uns=[x.type!=="CONFLUENCE"&&r.gt==="Unsure",r.gw==="Unsure"],meas=T.err<=1;
  const conf=meas&&r.wildBR&&!uns[1]?"High":!uns[0]&&!uns[1]&&(meas||r.wildBR)&&!(x.type==="CONFLUENCE"&&!x.X.proven)?"Medium":"Low";
  const loss=Object.entries(b.p).filter(e=>e[1]!=null&&W[e[0]]).map(([k,v])=>[k,W[k]-v]).sort((a,b)=>b[1]-a[1]);
  const lim=x.type==="CONFLUENCE"&&!x.X.proven?"cold inflow":uns[0]?"temp":uns[1]?"water":loss[0][0];
  const runs=F.runs,last=runs.at(-1),yrs=10;
  return{id:r.id,co,n:nm(r),un:base(r.n)?0:1,t:x.type[0],w:x.X.why||null,trib:x.X.trib!=null?nm(R[x.X.trib]):null,pr:x.X.proven?1:0,tl:x.X.trib!=null?[+R[x.X.trib].x.toFixed(4),+R[x.X.trib].y.toFixed(4)]:null,rt:x.X.trib!=null?[+r.T.v.toFixed(0),r.T.err]:null,
   s:[Math.round(x.b.score),Math.round(x.q.score)],p:Object.fromEntries(Object.keys(W).map(k=>[k,[x.b.p[k]==null?null:+x.b.p[k].toFixed(1),x.q.p[k]==null?null:+x.q.p[k].toFixed(1)]])),av:b.av,pen:b.pen,wq:r.wq||[],
   T:[+T.v.toFixed(1),T.err,T.src,T.m7,T.x7],g:[r.gt,r.gtr,r.gw],el:r.el,gr:r.gr,a:+(r.a/2.59).toFixed(1),dry:r.dry,low:r.low,lime:r.lime,can:r.can,spr:(r.spr||[]).length,sq:+(r.sq||0).toFixed(1),dam:r.dam?1:0,
   rv:rv?nm(rv):null,rm:P?+P.d.toFixed(1):null,q:rv?rv.qual:null,bar:P?P.bar.map(b=>[b.t,+b.at.toFixed(1),b.full?1:0]):null,un2:P?P.un:null,rec:r.wildBR?1:0,trout:r.trophy?1:0,st:r.st?1:0,
   c:conf,lim,acc,u:acc==="private"||acc==="unknown"?null:u,f:+f.toFixed(2),dr:S.num(r.acc,/Drive (\d+) min/),hk:acc==="public"||acc==="permit"?S.num(r.acc,/hike (\d+) min/):null,
   hw:r.dam?null:{g:gg.id,gn:gg.r.n,ga:+(gg.r.a/2.59).toFixed(0),km:+(km(gg.r,r)*.621).toFixed(0),last:last&&[last[0],last[1],last[2]],per:+(runs.length/yrs).toFixed(1),from:F.from.slice(0,4)},
   xy:[+r.x.toFixed(4),+r.y.toFixed(4)],l:r.g.map(l=>l.map(p=>p.map(v=>+v.toFixed(4))))}});
 fs.writeFileSync(__dirname+"/bt.json",JSON.stringify({W,rows,q:Object.fromEntries([...new Set(rows.filter(o=>o.hw).map(o=>o.hw.g))].map(g=>[g,FL[g].q]))}));
 const cnt=k=>rows.reduce((c,o)=>(c[k(o)]=(c[k(o)]||0)+1,c),{});console.log(rows.length,fs.statSync(__dirname+"/bt.json").size,cnt(o=>o.t),cnt(o=>o.acc),cnt(o=>o.c),cnt(o=>o.un));
 rows.slice(0,25).forEach((o,i)=>console.log(i+1,Math.max(...o.s),o.t,o.w||"",o.n,"|",o.acc,o.u||"",o.dr,"min",o.c,o.lim,"T",o.T.slice(0,3).join(","),"|",o.rv,o.rm,(o.bar||[]).map(b=>b[0]+"@"+b[1]).join(";"),o.trib||""));
})();
