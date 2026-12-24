const fs=require('fs');const S=-33.0545,N=-33.0135,W=-71.6145,E=-71.5575,NX=144,NZ=124;
(async()=>{const pts=[];for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)pts.push([N+(S-N)*j/NZ,W+(E-W)*i/NX]);
const out=[];for(let k=0;k<pts.length;k+=100){const loc=pts.slice(k,k+100).map(p=>p[0].toFixed(6)+','+p[1].toFixed(6)).join('|');
for(let a=0;;a++){try{const r=await fetch('https://api.opentopodata.org/v1/srtm30m',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'map-prototype/1.0'},body:JSON.stringify({locations:loc,interpolation:'cubic'})});if(!r.ok)throw Error(r.status);const d=await r.json();out.push(...d.results.map(q=>q.elevation==null?0:+q.elevation.toFixed(1)));break}catch(e){if(a>5)throw e;await new Promise(r=>setTimeout(r,3000))}}
await new Promise(r=>setTimeout(r,1100))}
fs.writeFileSync('dem.json',JSON.stringify({S,N,W,E,NX,NZ,h:out}));console.log('listo',out.length,Math.max(...out))})()
