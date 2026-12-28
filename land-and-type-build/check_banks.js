// self-check: a 1 km creek flowing east between two parcels to the north and one to the south
global.window=global;global.document={createElement:()=>({}),head:{appendChild(){}}};require("../docs/lib/streams/property.js");
const sq=(k,x0,y0,x1,y1,pid=k)=>({properties:{k,pid},geometry:{type:"Polygon",coordinates:[[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]]]}}),dx=1/111320;
const y=0,f=[sq("A",0,0,500*dx,.01),sq("B",500*dx,0,1000*dx,.01),sq("C",0,-.01,1000*dx,0),sq("H",0,-20*dx,1000*dx,20*dx,"HYDRO")];
const r=property.banks([[0,0.00001],[1000*dx,0.00001]],f),n=r.runs.map(q=>q.map(z=>z.key+Math.round(z.len)).join());
console.assert(JSON.stringify(n)==='["C1000","A500,B500"]',n);console.assert(r.cross.length===1,r.cross);console.log("banks ok",n,r.miles.toFixed(2));
const at=(x,a)=>property.standing(f,x*dx,.001,a);     // 111 m north of the A/C line
let o=at(300,10);console.assert(o.t==="You're on parcel A"&&/0\.\d|360|370/.test(o.w),o);
o=at(495,10);console.assert(o.near&&o.t==="Too close to tell",o);o=at(-300,10);console.assert(!o.own&&/No tax parcel/.test(o.t),o);console.log("standing ok");
