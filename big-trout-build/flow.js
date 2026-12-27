// full daily-flow record of each active undammed gauge -> percentile for the time of year, and every high-water run of the last 10 years
const fs=require("fs");const {R}=JSON.parse(fs.readFileSync(__dirname+"/../R.json"));const dn=JSON.parse(fs.readFileSync(__dirname+"/dn.json"));
const by={};for(const r of R)if(r.gauge&&!/releases set the flow/.test(r.dq)){const b=by[r.gauge];if(!b||r.a<b.a&&r.a>b.a*.97)by[r.gauge]=r}
const file=__dirname+"/flow.json",out=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{};
const J=async u=>{for(let i=0;i<3;i++)try{const r=await fetch(u);if(r.ok)return await r.json();console.log(r.status);if(r.status===429)return null;}catch(e){await new Promise(k=>setTimeout(k,2000))}return null};
(async()=>{const T=Date.now();const ids=Object.keys(by);console.log("undammed gauges",ids.length);
 const one=async id=>{if(out[id]||Date.now()-T>100000)return;const d=new Map();let u=`https://api.waterdata.usgs.gov/ogcapi/v1/collections/daily/items?f=json&limit=50000&skipGeometry=true&monitoring_location_id=USGS-${id}&parameter_code=00060&statistic_id=00003&properties=time,value`;
  while(u){const j=await J(u);if(!j)return;for(const f of j.features)if(f.properties.value!=null)d.set(f.properties.time,+f.properties.value);const n=(j.links||[]).find(l=>l.rel==="next");u=n&&j.features.length>=50000?n.href:null}
  if(d.size<3650){out[id]={short:d.size};return}
  const doy=t=>Math.floor((Date.parse("2001-"+t.slice(5).replace("02-29","02-28"))-Date.parse("2001-01-01"))/864e5),B=Array.from({length:365},()=>[]);for(const[t,v]of d)B[doy(t)].push(v);
  const P=B.map((_,i)=>{const a=[];for(let k=-7;k<=7;k++)a.push(...B[(i+k+365)%365]);a.sort((x,y)=>x-y);return a});const pct=(t,v)=>{const a=P[doy(t)];let lo=0;while(lo<a.length&&a[lo]<v)lo++;return Math.round(100*lo/a.length)};
  const days=[...d.keys()].sort(),from="2016-12-27",runs=[];let cur=null;for(const t of days){if(t<from)continue;const p=pct(t,d.get(t));if(p>=90){if(cur&&Date.parse(t)-Date.parse(cur[1])<=864e5){cur[1]=t;cur[2]=Math.max(cur[2],p)}else runs.push(cur=[t,t,p])}}
  // percentile table (10,25,50,75,90) every 5 days, for the live reading
  const q=[];for(let i=0;i<365;i+=5){const a=P[i];q.push([.1,.25,.5,.75,.9].map(f=>+a[Math.floor(f*(a.length-1))].toPrecision(3)))}
  out[id]={n:d.size,from:days[0],to:days.at(-1),last:d.get(days.at(-1)),lastp:pct(days.at(-1),d.get(days.at(-1))),runs,q}};
 for(let i=0;i<ids.length;i+=6)await Promise.all(ids.slice(i,i+6).map(one));
 fs.writeFileSync(file,JSON.stringify(out));console.log("done",Object.keys(out).length,"active",Object.values(out).filter(o=>o.to>"2026-12-15").length);const e=Object.entries(out).find(x=>x[1].runs);console.log(JSON.stringify(e).slice(0,600))})()
