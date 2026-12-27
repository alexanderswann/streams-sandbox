// Last step: the offline list's sizes and hashes for the changed files. Usage: node offline.js <docs/lexington_va>
const fs=require("fs"),c=require("crypto"),D=process.argv[2]+"/",o=JSON.parse(fs.readFileSync(D+"offline.json")),h=b=>c.createHash("sha256").update(b).digest("hex");let n=0;
for(const e of o.files){let b=fs.readFileSync(D+e[0]);if(/\.html$/.test(e[0]))b=Buffer.from(b.toString().replaceAll("\r\n","\n"));const k=h(b).slice(0,16);if(k!==e[2]){n++;e[1]=b.length;e[2]=k}}
// the shared page code: refreshed, and species.js added, which the pages can't open without
if(!(o.shared||[]).some(e=>e[0]==="lib/streams/species.js"))o.shared.push(["lib/streams/species.js",0,""]);
for(const e of o.shared||[]){if(!/^lib\/streams\//.test(e[0]))continue;const b=Buffer.from(fs.readFileSync(D+"../"+e[0]).toString().replaceAll("\r\n","\n")),k=h(b).slice(0,16);if(k!==e[2]){n++;e[1]=b.length;e[2]=k}}
if(n)o.version=h(JSON.stringify(o.files)).slice(0,12);fs.writeFileSync(D+"offline.json",JSON.stringify(o));console.log(n,"of",o.files.length,"files changed");
