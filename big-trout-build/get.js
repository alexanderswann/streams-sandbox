const fs=require("fs"),B=[-81.2,36.6,-77.8,39.05];
const J=async(u,o)=>{for(let i=0;i<5;i++)try{const r=await fetch(u,o);if(r.ok)return await r.json();console.log(r.status,u.slice(0,140));if(r.status<429)return null;await new Promise(k=>setTimeout(k,6000))}catch(e){await new Promise(k=>setTimeout(k,2500))}return null};
const arc=async(base,where,fields,name,geom=true)=>{let all=[],off=0;for(;;){const q=new URLSearchParams({where,geometry:B.join(),geometryType:"esriGeometryEnvelope",inSR:4326,outSR:4326,spatialRel:"esriSpatialRelIntersects",outFields:fields,returnGeometry:geom,resultOffset:off,resultRecordCount:1000,f:"json",maxAllowableOffset:.0003});const j=await J(base+"/query?"+q);if(!j||j.error){console.log(name,"error",JSON.stringify(j&&j.error).slice(0,200));break}all.push(...j.features);if(!j.exceededTransferLimit||!j.features.length)break;off+=j.features.length}
 fs.writeFileSync(name+".json",JSON.stringify(all));console.log(name,all.length,String(JSON.stringify(all[0]&&all[0].attributes)).slice(0,400))};
const S="https://services.arcgis.com/QVENGdaPbd4LUkLV/arcgis/rest/services/";
(async()=>{await Promise.all([
 arc("https://gisdata.deq.virginia.gov/arcgis/rest/services/public/EDMA/MapServer/3","Causes IS NOT NULL","ID305B,WaterName,AU_Category,Causes,Aquatic_Life","deq"),
 arc(S+"Aquatic_Barrier_Prioritization_RoadBarriers_v360/FeatureServer/0","1=1","SARPID,Name,River,Road,NearestCrossingID,BarrierSeverity,YearSurveyed,CrossingType","cross"),
 arc(S+"Aquatic_Barrier_Prioritization_Dams_v360/FeatureServer/0","1=1","SARPID,Name,River,Height,Passability,Estimated,Removed,StorageVolume,WaterbodyAcres,Hazard","dams")]);
 await arc("https://energy.virginia.gov/gis/rest/services/DGMR/KarstView/FeatureServer/1","1=1","*","springs");
 // gauges with water temperature, new USGS API
 const m=await J("https://api.waterdata.usgs.gov/ogcapi/v1/collections/time-series-metadata/items?f=json&limit=1000&parameter_code=00010&bbox="+B.join());console.log("ts",m&&m.features.length,JSON.stringify(m&&m.features[0].properties).slice(0,900));if(m)fs.writeFileSync("tsm.json",JSON.stringify(m.features));
})()
