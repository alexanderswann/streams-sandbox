import fs from 'fs';import zlib from 'zlib';import {Readable} from 'stream';import readline from 'readline';
// grab-sample water temperatures 1990 on, streams only, box by box
const boxes=[];for(let x=-81.23;x<-77.8;x+=.43)for(let y=36.62;y<39.2;y+=.43)boxes.push([x,y,Math.min(x+.43,-77.79),Math.min(y+.43,39.21)].map(v=>v.toFixed(3)).join());
const q=(b,k,extra='')=>`https://www.waterqualitydata.us/data/${k}/search?bBox=${b}&siteType=Stream&characteristicName=Alkalinity&characteristicName=Alkalinity%2C%20total&characteristicName=Total%20hardness&startDateLo=01-01-1970&mimeType=csv&zip=no${extra}`;
const csv=l=>{const o=[];let c='',i=false;for(const ch of l){if(ch==='"')i=!i;else if(ch===','&&!i){o.push(c);c=''}else c+=ch}o.push(c);return o};
const S={},P={};let rows=0,bad=[];const it=[...boxes];
const lines=async function*(u){const r=await fetch(u,{signal:AbortSignal.timeout(280000)});if(!r.ok)throw r.status;yield*readline.createInterface({input:Readable.fromWeb(r.body)})};
await Promise.all([1].map(async()=>{let b;while(b=it.shift()){await new Promise(k=>setTimeout(k,4000));for(let t=0;t<3;t++)try{let h=null;const s={},p={};let n=0;
 for await(const l of lines(q(b,'Station'))){const c=csv(l);if(!h){h=Object.fromEntries(c.map((v,i)=>[v,i]));continue}if(c.length<10)continue;s[c[h.MonitoringLocationIdentifier]]=[c[h.MonitoringLocationName],+c[h.LatitudeMeasure],+c[h.LongitudeMeasure],+c[h.DrainageAreaMeasure_MeasureValue??h['DrainageAreaMeasure/MeasureValue']]||null]}
 h=null;for await(const l of lines(q(b,'Result','&dataProfile=narrowResult'))){const c=csv(l);if(!h){h=Object.fromEntries(c.map((v,i)=>[v,i]));continue}let v=+c[h.ResultMeasureValue],u=c[h['ResultMeasure/MeasureUnitCode']];if(!c[h.ResultMeasureValue]||!isFinite(v))continue;if(!/mg/i.test(u)||v<0||v>600)continue;const ch=c[h.CharacteristicName];const id=c[h.MonitoringLocationIdentifier];((p[id]??={})[/lkal/.test(ch)?'a':'h']??=[]).push(v);n++}
 Object.assign(S,s);for(const id in p){const m=(P[id]??={a:[],h:[]});for(const k in p[id])m[k].push(...p[id][k])}rows+=n;console.log(b,n);break}catch(e){if(t==2){bad.push(b);console.log(b,'FAIL',String(e))}else await new Promise(k=>setTimeout(k,60000))}}}));
fs.writeFileSync('alk.json',JSON.stringify({S,P}));console.log('sites',Object.keys(P).length,'rows',rows,'failed',bad);
