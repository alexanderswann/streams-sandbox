// how well the score separates known water. State fish samples on unstocked reaches; the link to a trout river is left out, since it is built from the same records
const {R,C,W,LIM,parts,gateT,gateW}=require("./score.js");
const auc=(g,b)=>{const a=[...g.map(v=>[v,1]),...b.map(v=>[v,0])].sort((x,y)=>x[0]-y[0]);let s=0,i=0;while(i<a.length){let j=i;while(j<a.length&&a[j][0]===a[i][0])j++;const rk=(i+j+1)/2;for(let k=i;k<j;k++)if(a[k][1])s+=rk;i=j}return(s-g.length*(g.length+1)/2)/(g.length*b.length)};
const br=R.filter(r=>!r.lake&&!r.st&&/fish sample \d+: [^·]*(brown|rainbow)/.test(r.tr||"")),no=R.filter(r=>!r.lake&&!r.st&&/fish sample \d+: no trout/.test(r.tr||"")&&!/fish sample \d+: [^·]*(brown|rainbow|brook)/.test(r.tr||"")&&!/class I/.test(r.tr||""));
const cls=R.filter(r=>!r.lake&&!r.st&&/Wild trout stream, class I{1,2} \([^)]*(brown|rainbow)/.test(r.tr||""));
const g=(a)=>{const c={};for(const r of a){const k=gateT(r,"brown")+"/"+gateW(r);c[k]=(c[k]||0)+1}return c};
console.log("samples with wild brown/rainbow",br.length,g(br));console.log("samples no trout",no.length,g(no));console.log("class I-II brown/rainbow",cls.length,g(cls));
const sc=r=>gateT(r,"brown")==="Fail"||gateW(r)==="Fail"?0:Math.max(parts(r,"RESIDENT","brown",null).score,parts(r,"RESIDENT","rainbow",null).score)||0;
const save={...W};const run=()=>[auc(br.map(sc),no.map(sc)),auc(cls.map(sc),no.map(sc))].map(v=>v.toFixed(3)).join(" / ");W.conn=0;console.log("all but link (samples / class)",run());
for(const k in save)if(k!=="conn"){W[k]=0;console.log("without",k,run());W[k]=save[k]}
const only=k=>{for(const j in W)W[j]=j===k?save[j]:0};for(const k in save)if(k!=="conn"){only(k);console.log("only",k,run())}Object.assign(W,save);
const m=(n,k,f)=>{const a=C.filter(x=>R[x.i].n===n&&(!k||R[x.i].k===k)&&(!f||f(R[x.i]))).sort((a,b)=>b.s-a.s);const all=R.filter(r=>r.n===n&&(!k||r.k===k)&&(!f||f(r)));const rank=a[0]?C.filter(x=>x.s>a[0].s).length+1:null;console.log(n.padEnd(26),"reaches",all.length,"best",a[0]?a[0].s.toFixed(0)+" "+a[0].type+" rank "+rank+" of "+C.length:"none, failed",JSON.stringify(g(all)))};
console.log("GOOD");m("Smith River",null,r=>r.dam);m("Jackson River",null,r=>r.dam);for(const n of ["Mossy Creek","Buffalo Creek","Little Stony Creek","Beaver Creek","Smith Creek","Saint Marys River","Whitetop Laurel Creek","Bullpasture River"])m(n);
console.log("POOR");for(const n of ["James River","New River","Greenbrier River","Roanoke River","Holiday Creek","Tinker Creek","Muddy Creek","North Anna River"])m(n);
