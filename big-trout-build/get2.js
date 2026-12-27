const fs=require("fs");const J=async u=>{for(let i=0;i<4;i++)try{const r=await fetch(u);if(r.ok)return await r.json();console.log(r.status,u.slice(0,120),(await r.text()).slice(0,150));if(r.status<429)return null;await new Promise(k=>setTimeout(k,8000))}catch(e){await new Promise(k=>setTimeout(k,2500))}return null};
(async()=>{
 const S="https://services2.arcgis.com/SbxFMy5nFd6wmwCw/arcgis/rest/services/Springs_Groundwater_Layers/FeatureServer/1";
 const m=await J(S+"?f=json");console.log(m.fields.slice(0,20).map(f=>f.name+"="+f.alias).join(" | "));
 let a=[];for(let o=0;;o+=1000){const j=await J(S+"/query?where=1%3D1&outFields=DEQ_NUM,DATE_MEASU,DISCHARGE_,DISCHARGE1,DISCHARG_1,Temp_Water,pH,LATNAD83DD,LONGNAD83D,Year,MonthNum,COUNTY&returnGeometry=false&f=json&orderByFields=OBJECTID&resultRecordCount=1000&resultOffset="+o);a.push(...j.features.map(f=>f.attributes));if(j.features.length<1000)break}
 fs.writeFileSync("spr.json",JSON.stringify(a));console.log("spring rows",a.length,JSON.stringify(a.slice(500,503)));
 const out={};for(const st of ["00003","00008","00001"])for(const y of [2021,2022,2023,2024,2025,2026]){
  let u=`https://api.waterdata.usgs.gov/ogcapi/v1/collections/daily/items?f=json&limit=50000&skipGeometry=false&bbox=-81.2,36.6,-77.8,39.05&parameter_code=00010&statistic_id=${st}&time=${y}-05-15/${y}-09-30&properties=monitoring_location_id,time,value,approval_status`;
  while(u){const j=await J(u);if(!j)break;for(const f of j.features){const p=f.properties,k=p.monitoring_location_id;const o=out[k]??={x:f.geometry.coordinates[0],y:f.geometry.coordinates[1],d:{}};((o.d[st]??={})[y]??={})[p.time]=+p.value}
   const n=(j.links||[]).find(l=>l.rel==="next");u=n&&j.features.length?n.href:null}
  console.log(st,y,Object.keys(out).length)}
 fs.writeFileSync("gt.json",JSON.stringify(out))})()
