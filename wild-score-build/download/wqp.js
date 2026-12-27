// summer spot water temperatures on streams and springs, Water Quality Portal (USGS, EPA, state agencies)
const fs=require("fs"),rl=require("readline"),{Readable}=require("stream");
const B=[-81.02,36.71,-77.79,39.01];const out=fs.createWriteStream("out/wqp.tsv");const st={};
function csv(l){const o=[];let c="",q=false;for(let i=0;i<l.length;i++){const h=l[i];if(q){if(h==='"'){if(l[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"')q=true;else if(h===','){o.push(c);c=""}else c+=h}o.push(c);return o}
async function lines(url,f){const r=await fetch(url);if(!r.ok)throw r.status+" "+url.slice(0,200);let H=null;for await(const l of rl.createInterface({input:Readable.fromWeb(r.body)})){const a=csv(l);if(!H){H=a;continue}f(Object.fromEntries(H.map((k,i)=>[k,a[i]])))}}
(async()=>{let n=0,k=0;const box=[];for(let x=0;x<4;x++)for(let y=0;y<3;y++)box.push([B[0]+x*(B[2]-B[0])/4,B[1]+y*(B[3]-B[1])/3,B[0]+(x+1)*(B[2]-B[0])/4,B[1]+(y+1)*(B[3]-B[1])/3].map(v=>v.toFixed(4)));
 for(const b of box){const common=`bBox=${b.join(",")}&characteristicName=Temperature%2C%20water&siteType=Stream&siteType=Spring&startDateLo=01-01-2005&mimeType=csv&zip=no`;
  try{await lines("https://www.waterqualitydata.us/data/Station/search?"+common,o=>{st[o.MonitoringLocationIdentifier]={n:o.MonitoringLocationName,y:+o.LatitudeMeasure,x:+o.LongitudeMeasure,t:o.MonitoringLocationTypeName}});
   await lines("https://www.waterqualitydata.us/data/Result/search?"+common+"&dataProfile=narrowResult",o=>{n++;const d=o.ActivityStartDate;if(!/-(07|08)-/.test(d))return;const v=+o.ResultMeasureValue,u=o["ResultMeasure/MeasureUnitCode"];if(!isFinite(v)||o.ResultMeasureValue==="")return;const c=/F/.test(u)?(v-32)/1.8:v;if(c<4||c>40)return;k++;out.write([o.MonitoringLocationIdentifier,d,c.toFixed(2),o.ResultDetectionConditionText||""].join("\t")+"\n")});
   console.log(b.join(),Object.keys(st).length,n,k)}catch(e){console.log("ERR",b.join(),String(e).slice(0,200))}}
 out.end();fs.writeFileSync("out/wqpst.json",JSON.stringify(st))})();
