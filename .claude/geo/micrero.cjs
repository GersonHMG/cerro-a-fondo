// node micrero.cjs [604i|604v] [pase|completo] -> juega un turno entero de la 604 con piloto automático (OUT= otra copia de circuitos.json)
const id=process.argv[2]||'604i',acepta=process.argv[3]!=='completo',fs=require('fs'),path=require('path'),src=process.env.OUT;
require('./juego_node.cjs')().then(g=>{if(src){g.ctx.JR=JSON.parse(fs.readFileSync(src));g.run('TURNO.usa(JR.filter(c=>c.paradas).map(c=>{const n=c.p.length/3,q=Array.from({length:n},(_,i)=>({x:c.p[i*3],z:c.p[i*3+1],w:c.p[i*3+2]}));return{...c,nombre:c.n,q,n,largo:(n-1)*4}}))')}
g.ctx.ID=id;g.ctx.AC=acepta;console.log(g.run(`(()=>{let fin=null;const log=[];MENU.turno=r=>{fin=r};TURNO.correr(ID);const c=TURNO.L.find(q=>q.id===ID),Q=c.q,N=c.n,o=log;
 const cv=Q.map((q,i)=>{const a=Q[Math.max(0,i-2)],b=Q[Math.min(N-1,i+2)],A=Math.hypot(q.x-a.x,q.z-a.z),B=Math.hypot(b.x-q.x,b.z-q.z),D=Math.hypot(b.x-a.x,b.z-a.z),ar=Math.abs((q.x-a.x)*(b.z-a.z)-(q.z-a.z)*(b.x-a.x))/2;return A*B*D?4*ar/(A*B*D):0});
 const v=cv.map((_,i)=>{let m=0;for(let j=Math.max(0,i-2);j<=Math.min(N-1,i+2);j++)m=Math.max(m,cv[j]);return Math.min(22,Math.sqrt(3.4/Math.max(m,1e-4)))});for(let i=N-2;i>=0;i--)v[i]=Math.min(v[i],Math.sqrt(v[i+1]**2+2*3*4));
 let t=0,q=0,tr=0,k=-1,h=0,mx=0,tb=0;car.hits=0;
 while(!fin&&t<900){const R=TURNO.R,s=R.c.paradas[R.k][1],i=R.i,p=Q[s],d=Math.hypot(p.x-car.x,p.z-car.z)*(i>s?-1:1);if(R.duda)TURNO.decide(AC);
  const near=Math.abs(s-i)<9,la=Q[Math.min(N-1,i+1+Math.round(Math.abs(car.v)*.13))],a=Q[Math.max(0,i-1)],b=Q[Math.min(N-1,i+1)],off=near?Math.max(0,la.w-2.6)*.6:0,l=Math.hypot(b.x-a.x,b.z-a.z),lx=la.x-(b.z-a.z)/l*off,lz=la.z+(b.x-a.x)/l*off;
  const e0=Math.atan2(car.x-lx,car.z-lz)-car.yaw,e=Math.atan2(Math.sin(e0),Math.cos(e0));joy.x=clamp(-e*3.2,-1,1);
  const para=R.fase==='paradero',vt=para?0:Math.min(v[Math.min(N-1,i+1)],d>-6?Math.sqrt(Math.max(0,2*2.4*(d-2))):99);joy.y=para||(d<3&&d>-8)?(car.v>.3?1:0):car.v<vt-1?-1:car.v>vt+1?1:-.25;
  if(R.boost)tb=Math.max(tb,car.sp);mx=Math.max(mx,car.sp);const h0=car.hits;step(1/60);t+=1/60;if(car.hits>h0)o.push('choque '+(car.x|0)+','+(car.z|0));if(fin)break;if(TURNO.R.k!==k){k=TURNO.R.k;o.push(Math.round(t)+'s '+c.paradas[k][0]+' $'+TURNO.R.dinero+' m'+TURNO.R.moral+' p'+TURNO.R.pas.length)}
  q=car.sp<.4&&!para?q+1/60:0;if(q>4){tr++;o.push('TRABA '+(car.x|0)+','+(car.z|0));TURNO.vuelve();q=0;if(tr>6)break}}
 joy.x=joy.y=0;const r=fin&&{...fin,c:fin.c.id};return o.join('\\n')+'\\n'+JSON.stringify(r)+'\\nt '+Math.round(t)+' max '+Math.round(mx*3.6)+' con sal '+Math.round(tb*3.6)+' horario '+Math.round(TURNO.horario(c))+' boost '+car.boost+' on '+TURNO.on})()`));console.log('errores',g.errors.length)}).catch(e=>console.log(e));
