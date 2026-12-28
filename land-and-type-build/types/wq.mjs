import fs from 'fs';import zlib from 'zlib';import {Readable} from 'stream';import readline from 'readline';
// grab-sample water temperatures 1990 on, streams only, box by box
const boxes=[];for(let x=-81.23;x<-77.8;x+=.43)for(let y=36.62;y<39.2;y+=.43)boxes.push([x,y,Math.min(x+.43,-77.79),Math.min(y+.43,39.21)].map(v=>v.toFixed(3)).join());
const q=(b,k,extra='')=>`https://www.waterqualitydata.us/data/${k}/search?bBox=${b}&siteType=Stream&characteristicName=Temperature%2C%20water&startDateLo=01-01-1990&mimeType=csv&zip=no${extra}`;
const csv=l=>{const o=[];let c='',i=false;for(const ch of l){if(ch==='"')i=!i;else if(ch===','&&!i){o.push(c);c=''}else c+=ch}o.push(c);return o};
const S={},P={};let rows=0,bad=[];const it=[...boxes];
const lines=async function*(u){const r=await fetch(u,{signal:AbortSignal.timeout(280000)});if(!r.ok)throw r.status;yield*readline.createInterface({input:Readable.fromWeb(r.body)})};
await Promise.all([1,2,3].map(async()=>{let b;while(b=it.shift()){for(let t=0;t<3;t++)try{let h=null;const s={},p={};let n=0;
 for await(const l of lines(q(b,'Station'))){const c=csv(l);if(!h){h=Object.fromEntries(c.map((v,i)=>[v,i]));continue}if(c.length<10)continue;s[c[h.MonitoringLocationIdentifier]]=[c[h.MonitoringLocationName],+c[h.LatitudeMeasure],+c[h.LongitudeMeasure],+c[h.DrainageAreaMeasure_MeasureValue??h['DrainageAreaMeasure/MeasureValue']]||null]}
 h=null;for await(const l of lines(q(b,'Result','&dataProfile=narrowResult'))){const c=csv(l);if(!h){h=Object.fromEntries(c.map((v,i)=>[v,i]));continue}let v=+c[h.ResultMeasureValue],u=c[h['ResultMeasure/MeasureUnitCode']];if(!c[h.ResultMeasureValue]||!isFinite(v))continue;if(/F/.test(u))v=(v-32)/1.8;if(v<-1||v>40)continue;const d=c[h.ActivityStartDate],id=c[h.MonitoringLocationIdentifier];((p[id]??={})[d]??=[]).push(v);n++}
 Object.assign(S,s);for(const id in p){const m=(P[id]??=Array.from({length:12},()=>[]));for(const d in p[id])m[+d.slice(5,7)-1].push(+(p[id][d].reduce((x,y)=>x+y,0)/p[id][d].length).toFixed(1))}rows+=n;console.log(b,n);break}catch(e){if(t==2){bad.push(b);console.log(b,'FAIL',String(e))}else await new Promise(k=>setTimeout(k,5000))}}}));
fs.writeFileSync('wq.json',JSON.stringify({S,P}));console.log('sites',Object.keys(P).length,'rows',rows,'failed',bad);
