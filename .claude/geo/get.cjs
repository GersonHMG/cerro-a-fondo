const fs=require('fs');(async()=>{const q=fs.readFileSync('q.txt','utf8');
for(const u of ['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter']){
 try{const r=await fetch(u,{method:'POST',headers:{'User-Agent':'map-prototype/1.0','Accept':'*/*','Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q),signal:AbortSignal.timeout(150000)});const t=await r.text();console.log(u,r.status,t.length);if(r.ok&&t.includes('"elements"')){fs.writeFileSync('osm.json',t);return}console.log(t.slice(0,300))}catch(e){console.log(u,e.message,e.cause?.code)}}
})()
