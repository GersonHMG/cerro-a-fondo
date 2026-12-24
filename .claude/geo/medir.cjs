// node medir.cjs  -> números de conectividad, pendientes, obstáculos y destinos del mapa cargado en el juego.
(async()=>{const args=process.argv.slice(2),g=await require('./juego_node.cjs')(args.includes('--antes')?{mapa:'respaldo/mapa.js',json:'respaldo/mapa.json'}:{mapa:(args.find(a=>a.startsWith('mapa='))||'').slice(5)||undefined,json:(args.find(a=>a.startsWith('json='))||'').slice(5)||undefined});
const code=`(()=>{const out={},V=${args.includes('-v')};
const res=p=>{const o=[];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<.01)continue;const n=Math.max(1,Math.round(l));for(let k=i>1?1:0;k<=n;k++)o.push({x:a.x+(b.x-a.x)*k/n,z:a.z+(b.z-a.z)*k/n,ux:(b.x-a.x)/l,uz:(b.z-a.z)/l})}return o};
const R=roads.map((r,i)=>({i,h:r[1],t:r[2]||0,c:r[3]??(r[2]?0:1),old:r[0][0].x<400&&r[0][r[0].length-1].x<401,s:res(r[0]),name:r[4]||''})).filter(r=>r.s.length>1);
const hit=(x,z,m)=>{for(const o of cells.get(Math.floor(x/CS)+','+Math.floor(z/CS))||[]){if(o.poly)continue;const dx=x-o.x,dz=z-o.z;if(Math.abs(dx*o.c-dz*o.s)<o.hw+m&&Math.abs(dx*o.s+dz*o.c)<o.hd+m)return o}return null};
// grupos por geometría: el eje de una entra en la calzada de otra
const gk=(x,z)=>Math.floor(x/12)+','+Math.floor(z/12),G=new Map();for(const r of R)for(const q of r.s){const k=gk(q.x,q.z);G.has(k)||G.set(k,[]);G.get(k).push([q,r])}
const par=R.map((_,i)=>i),fi=i=>par[i]===i?i:par[i]=fi(par[i]),id=new Map(R.map((r,i)=>[r,i]));
for(const r of R)for(const q of r.s){const a=Math.floor(q.x/12),b=Math.floor(q.z/12);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [p,s] of G.get((a+i)+','+(b+j))||[])if(s!==r&&Math.hypot(p.x-q.x,p.z-q.z)<s.h-.6)par[fi(id.get(r))]=fi(id.get(s))}
const km=r=>r.s.length/1000,gr=new Map();R.forEach((r,i)=>{const k=fi(i);gr.has(k)||gr.set(k,{km:0,n:0,x:r.s[0].x|0,z:r.s[0].z|0});const o=gr.get(k);o.km+=km(r);o.n++});
out.calles=R.length;out.km=+R.reduce((s,r)=>s+km(r),0).toFixed(2);out.grupos=gr.size;out.gruposDetalle=[...gr.values()].sort((a,b)=>b.km-a.km).slice(0,V?99:8).map(o=>o.n+'c '+o.km.toFixed(2)+'km @'+o.x+','+o.z);
// inundación por celdas de 1 m: calzada libre donde cabe el auto
const K=(x,z)=>(x+1000)*8192+(z+2000),cell=new Map();
for(const r of R)for(const q of r.s)for(let o=-(r.h-.9);o<=r.h-.9;o+=.7){for(const e of[0,.5]){const x=Math.round(q.x-q.uz*o+q.ux*e),z=Math.round(q.z+q.ux*o+q.uz*e),k=K(x,z);if(!cell.has(k))cell.set(k,(!inWorld(x,z)||hit(x,z,.85)||noCar(x,z))?-1:0)}}
const T=new Map(),ty=(x,z)=>{const k=K(x,z);let y=T.get(k);if(y===undefined)T.set(k,y=terrain(x,z));return y};
const st=[];{let b=null,d=1e9;for(const q of R.flatMap(r=>r.s)){const e=Math.hypot(q.x-16,q.z+56);const k=K(Math.round(q.x),Math.round(q.z));if(e<d&&cell.get(k)===0){d=e;b=[Math.round(q.x),Math.round(q.z)]}}st.push(b);cell.set(K(...b),1)}
while(st.length){const [x,z]=st.pop();for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const k=K(x+i,z+j);if(cell.get(k)===0&&Math.abs(ty(x+i,z+j)-ty(x,z))<.4*Math.hypot(i,j)){cell.set(k,1);st.push([x+i,z+j])}}}
let ok=0,tot=0;const noll=[];for(const r of R){let a=0;for(const q of r.s){tot++;let f=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(cell.get(K(Math.round(q.x)+i,Math.round(q.z)+j))===1)f=1;a+=f}ok+=a;if(a<r.s.length*.98)noll.push([Math.round(a/r.s.length*100)+'%',r.s.length+'m',r.s[0].x|0,r.s[0].z|0,r.name].join(' '))}
out.alcanzable=+(ok/tot*100).toFixed(1)+' %';out.noAlcanzables=noll.length;if(V)out.noll=noll;
// pendientes en base 3 m, transversal y escalones
const cls=r=>r.t===1?'Av. España':r.t===2?'Ruta de los Cerros':r.c===0?'principales':'secundarias',P={};
for(const r of R){const c=P[cls(r)]=P[cls(r)]||{km:0,max:0,at:'',all:[],lat:0,latAt:'',latAll:[],esc:0,escAt:''};c.km+=km(r);
  const y=r.s.map(q=>terrain(q.x,q.z));for(let i=3;i<r.s.length;i++){const a=r.s[i-3],b=r.s[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<2)continue;const e=Math.abs(y[i]-y[i-3])/l;c.all.push(e);if(e>c.max){c.max=e;c.at=(b.x|0)+','+(b.z|0)}
    const s2=Math.abs(y[i]-y[i-1]-(y[i-1]-y[i-2]));if(s2>c.esc){c.esc=s2;c.escAt=(b.x|0)+','+(b.z|0)}}
  for(const q of r.s){const o=r.h*.85,e=Math.abs(terrain(q.x-q.uz*o,q.z+q.ux*o)-terrain(q.x+q.uz*o,q.z-q.ux*o))/(2*o);c.latAll.push(e);if(e>c.lat){c.lat=e;c.latAt=(q.x|0)+','+(q.z|0)}}}
{const L=[];for(const r of R){const m=r.t===1||r.t===2||r.c===0?.15:.25,y=r.s.map(q=>terrain(q.x,q.z));let n=0,w=0,at='';for(let i=3;i<r.s.length;i++){const a=r.s[i-3],b=r.s[i],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<2)continue;const e=Math.abs(y[i]-y[i-3])/l;if(e>m+.005){n++;if(e>w){w=e;at=(b.x|0)+','+(b.z|0)}}}if(n)L.push([w,cls(r)+' '+Math.round(w*100)+'% '+n+'m @'+at])}L.sort((a,b)=>b[0]-a[0]);out.sobreMeta=L.length;out.sobreMetaM=L.reduce((s,l)=>s+ +/% (\\d+)m/.exec(l[1])[1],0);out.sobre=L.slice(0,V?60:6).map(l=>l[1])}
const p99=a=>{a.sort((x,y)=>x-y);return a[Math.floor(a.length*.99)]||0},pc=v=>+(v*100).toFixed(1);
out.pend=Object.fromEntries(Object.entries(P).map(([k,c])=>[k,{km:+c.km.toFixed(2),max:pc(c.max),en:c.at,p99:pc(p99(c.all)),latMax:pc(c.lat),latEn:c.latAt,latP99:pc(p99(c.latAll)),quiebre_m:+c.esc.toFixed(2),qEn:c.escAt}]));
// obstáculos dentro de la calzada
const ob=[];for(const r of R){let n=0,f=null;for(const q of r.s)for(let o=-r.h+.15;o<=r.h-.1;o+=.6){const x=q.x-q.uz*o,z=q.z+q.ux*o;if(hit(x,z,0)){n++;f=f||(x|0)+','+(z|0)}}if(n)ob.push(r.s.length+'m '+r.name+' @'+f+' n'+n)}
out.callesConObstaculos=ob.length;out.obst=ob.slice(0,V?99:6);
// casas: base sobre el suelo y puertas en el aire
{let fl=0;for(const [x,z,w,d,a] of B.boxes){const c=Math.cos(a),s=Math.sin(a);let lo=1e9,m=1e9;for(const u of[-1,0,1])for(const v of[-1,0,1])lo=Math.min(lo,terrain(x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2));for(let u=-1;u<=1;u+=.125)for(const v of[-1,1])m=Math.min(m,terrain(x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2),terrain(x+c*v*w/2+s*u*d/2,z-s*v*w/2+c*u*d/2));if(m<lo-3)fl++}out.casas=B.boxes.length+B.polys.length+homes.length;out.casasFlotando=fl}
return JSON.stringify(out,null,1)})()`;
if(!args.includes('--dest'))console.log(g.run(code));
if(args.includes('--dest')){ // destinos: a pie y en auto
console.log(g.run(`(()=>{const o=[];for(const d of DEST){try{
  car.on=false;if(d.length>2)travel(...d.slice(1));else go(d[1]);const X=P.x,Z=P.z,Y=P.yaw;let best=0;for(let a=0;a<8;a++){P.x=X;P.z=Z;P.y=ground(X,Z);P.yaw=a*Math.PI/4;K.KeyW=1;for(let i=0;i<90;i++)step(1/30);K.KeyW=0;best=Math.max(best,Math.hypot(P.x-X,P.z-Z))}
  P.x=X;P.z=Z;let go2=0;const s=d.length>2?d.slice(1):SPOTS[d[1]];car.on=true;for(const k of['KeyW','KeyS']){travel(s[0],s[1],...(d.length>2?s.slice(2):[]));const x=car.x,z=car.z;K[k]=1;for(let i=0;i<120;i++)step(1/30);K[k]=0;go2=Math.max(go2,Math.hypot(car.x-x,car.z-z))}
  if(best<4||go2<8)o.push(d[0]+' pie '+best.toFixed(1)+' auto '+go2.toFixed(1))}catch(e){o.push(d[0]+' ERROR '+e.message)}}car.on=false;return 'Destinos '+DEST.length+', atascados: '+(o.join(' | ')||'0')})()`));}
console.log('errores',g.errors.length)})()
