// reach network check: does each reach's downstream neighbour come out of shared endpoints + growing drainage area?
const fs=require("fs");const {R}=JSON.parse(fs.readFileSync(__dirname+"/../R.json"));
const k=q=>q[0].toFixed(4)+","+q[1].toFixed(4),M=new Map();
for(const r of R)for(const l of r.g)for(const p of l){const x=k(p);let s=M.get(x);if(!s)M.set(x,s=new Set);s.add(r.id)}
let none=0,big=0;const dn=new Int32Array(R.length).fill(-1);
for(const r of R){const c=new Set;for(const l of r.g)for(const p of l)for(const i of M.get(k(p)))if(i!==r.id&&R[i].a>=r.a&&(R[i].a>r.a||R[i].el<r.el))c.add(i);
 let b=null;for(const i of c)if(!b||R[i].a<b.a||(R[i].a===b.a&&R[i].el>b.el))b=R[i];if(b)dn[r.id]=b.id;else{none++;if(r.a>50)big++}}
console.log("reaches",R.length,"no downstream",none,"of them >50 sq mi",big);
// how far does a walk get?
const h={};for(const r of R){let i=r.id,n=0;while(dn[i]>=0&&n<2000){i=dn[i];n++}const e=R[i];const c=e.a>300?">300":e.a>50?"50-300":e.a>10?"10-50":"<10";h[c]=(h[c]||0)+1}console.log("walk ends at area",h);
fs.writeFileSync(__dirname+"/dn.json",JSON.stringify([...dn]));
