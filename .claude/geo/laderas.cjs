// node laderas.cjs [mapa=ruta] -> cortes verticales y superficie de ladera sin casas
const a=process.argv.slice(2).find(a=>a.startsWith('mapa='));require('./juego_node.cjs')({mapa:a&&a.slice(5),solo:1}).then(g=>console.log(g.run(`(()=>{
const o={},gr=new Map();for(const b of B.boxes){const k=Math.floor(b[0]/25)+','+Math.floor(b[1]/25);gr.has(k)||gr.set(k,[]);gr.get(k).push([b[0],b[1]])}for(const p of B.polys){const k=Math.floor(p[2]/25)+','+Math.floor(p[3]/25);gr.has(k)||gr.set(k,[]);gr.get(k).push([p[2],p[3]])}
const Z={todo:null};for(const p of B.places)if(/Barón|Placeres Bajo|Esperanza|^Recreo/.test(p[0]))Z[p[0]]=[p[1],p[2]];for(const n in B.lugar)if(/^Mir/.test(n))Z[n]=[B.lugar[n].x,B.lugar[n].z,130];
for(const n in Z){const c=Z[n],R=c&&(c[2]||330);let N=0,h=[0,0,0],mx=0,at='',lib=0,vac=0;
 for(let x=402,ii=0;x<B.lim[0]-4;x+=2,ii++)for(let z=B.lim[1]+4,jj=0;z<B.lim[2]-4;z+=2,jj++){if(c&&Math.hypot(x-c[0],z-c[1])>R)continue;const y=terrain(x,z);if(y<1)continue;const A=terrain(x+2,z),D=terrain(x,z+2);if(A<0||D<0)continue;N++;const s=Math.hypot(A-y,D-y)/2;if(s>1)h[0]++;if(s>1.5)h[1]++;if(s>2.5)h[2]++;if(s>mx){mx=s;at=x+','+z}
  if(ii%5===0&&jj%5===0&&y>9){lib++;let d=1e9;const i=Math.floor(x/25),j=Math.floor(z/25);for(let u=-1;u<2;u++)for(let v=-1;v<2;v++)for(const q of gr.get((i+u)+','+(j+v))||[])d=Math.min(d,Math.hypot(q[0]-x,q[1]-z));if(d>22&&!(B.flag(x,z)&1))vac++}}
 o[n]={ha:Math.round(N*4/1e4),m2_45g:h[0]*4,m2_56g:h[1]*4,m2_68g:h[2]*4,max:+mx.toFixed(1),at,vacio:Math.round(vac/lib*100)+'%'}}
o.casas=B.boxes.length;return Object.entries(o).map(([k,v])=>k+' '+JSON.stringify(v)).join('\\n')})()`)))
