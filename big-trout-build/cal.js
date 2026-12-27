// does the spring cooling beat the plain estimate at undammed gauges? leave gauges out of the estimate
const fs=require("fs");const {R}=require("./score.js");const G=JSON.parse(fs.readFileSync(__dirname+"/gauge.json")).filter(g=>g.m63&&!g.dam&&Math.abs(g.m63-g.est)<12);
for(const cap of [0,2,3,4,6,99]){const e=G.map(g=>g.est-Math.min(cap,R[g.r].cool)-g.m63);const m=e.reduce((a,b)=>a+b,0)/e.length;console.log("cap",cap,"n",e.length,"bias",m.toFixed(2),"rmse",Math.sqrt(e.reduce((a,b)=>a+b*b,0)/e.length).toFixed(2),"within3",e.filter(x=>Math.abs(x)<=3).length)}
for(const g of G)if(R[g.r].cool>.3)console.log(g.n,"est",g.est,"cool",R[g.r].cool.toFixed(1),"measured",g.m63);
const c=G.filter(g=>g.m63<=69.8).length;console.log("gauges under 69.8:",c);
let tp=0,fp=0,fn=0,tn=0,un=0;for(const g of G){const v=g.est-Math.min(3,R[g.r].cool),t=g.m63<=69.8;if(v+3<=69.8)t?tp++:fp++;else if(v-3>69.8)t?fn++:tn++;else un++}console.log({tp,fp,fn,tn,un});
