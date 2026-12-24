// OSM + relieve -> mapa.json. Coordenadas de la maqueta: x = este, z = sur, metros.
const fs=require('fs'),rel=JSON.parse(fs.readFileSync('uni.json')).elements,osm=JSON.parse(fs.readFileSync('osm.json')).elements.map(e=>e.type==='relation'?rel.find(r=>r.id===e.id)||e:e),D=JSON.parse(fs.readFileSync('dem.json'));
const KX=93330,KZ=110900;
// compresión por tramos [real, maqueta]: el campus y su entorno quedan 1:1, lo repetido se acorta
const WX=[[-3000,-710],[600,910],[1260,1570],[9000,4279]],WZ=[[-9000,-4715],[-1060,-745],[-560,-245],[9000,3101]];
const warp=(t,v,a=0,b=1)=>{let i=1;while(i<t.length-1&&v>t[i][a])i++;const p=t[i-1],q=t[i];return p[b]+(v-p[a])*(q[b]-p[b])/(q[a]-p[a])};
const px=lon=>warp(WX,(lon+71.605)*KX),pz=lat=>warp(WZ,-(lat+33.0425)*KZ),core=(x,z)=>x>905&&x<1575&&z>-750&&z<-240;
const r1=v=>Math.round(v*10)/10,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let seed=9;const rnd=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;
const bs=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
const raw={x0:(D.W+71.605)*KX,z0:-(D.N+33.0425)*KZ,dx:(D.E-D.W)*KX/D.NX,dz:(D.N-D.S)*KZ/D.NZ,nx:D.NX+1,nz:D.NZ+1,h:D.h};
let dem=raw;
let H=function(x,z){const u=clamp((x-dem.x0)/dem.dx,0,dem.nx-1.001),v=clamp((z-dem.z0)/dem.dz,0,dem.nz-1.001),i=u|0,j=v|0,a=bs(u-i),b=bs(v-j);let s=0;
  for(let m=0;m<4;m++)for(let n=0;n<4;n++)s+=b[m]*a[n]*dem.h[clamp(j+m-1,0,dem.nz-1)*dem.nx+clamp(i+n-1,0,dem.nx-1)];return Math.max(1,s)};
{const x0=380,z0=-1560,d=15,nx=165,nz=152,h=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)h.push(+(H(warp(WX,x0+i*d,1,0),warp(WZ,z0+j*d,1,0))*.75).toFixed(1));dem={x0,z0,dx:d,dz:d,nx,nz,h}}
// borde del centro inventado (x=400, ver borde.cjs): el juego funde esa ladera con el relieve real
const BORDE=JSON.parse(fs.readFileSync('borde.json')),sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
{const H0=H;H=(x,z)=>{const h=Math.max(1.5,H0(x,z));if(x>700)return h;const k=clamp((z+200)/5,0,BORDE.length-1.001),i=k|0,o=BORDE[i]+(BORDE[i+1]-BORDE[i])*(k-i),t=sm(400,520+180*sm(40,120,z),x);return Math.max(0,o)*(1-t)+h*t}}
const XE=px(D.E)-40,ZN=pz(D.N)+40,ZS=pz(D.S)-40,inside=(x,z)=>x<XE&&z>ZN&&z<ZS&&x>(z>100?700:520);

/* calles */
const HALF={enlace:4.5,ruta:4.6,muelle:5,primary:5,primary_link:2.9,motorway:5,motorway_link:3,secondary:4.2,secondary_link:3,tertiary:3.7,tertiary_link:3,unclassified:3.2,residential:3.2,living_street:2.5,service:2.4,pedestrian:2.2,steps:1.2,footway:1,path:.9};
const GRADE={ruta:.13,muelle:.03,primary:.07,primary_link:.12,motorway:.08,secondary:.14,tertiary:.18,residential:.22,living_street:.25,service:.24,steps:.75};
const nodes=new Map(),ways=[];
const node=(x,z)=>{const k=x.toFixed(1)+','+z.toFixed(1);let n=nodes.get(k);if(!n)nodes.set(k,n={x,z,y:0,main:false,e:[]});return n};
function addWay(type,half,pts,main,name){
  let run=[];const flush=()=>{if(run.length>1)ways.push({type,half,main,name,n:run});run=[]};
  pts.forEach(([x,z],i)=>{if(!inside(x,z)&&name!=='union'){flush();return}
    if(run.length){const a=run.at(-1),l=Math.hypot(x-a.x,z-a.z),m=Math.ceil(l/9);for(let k=1;k<m;k++)run.push(node(a.x+(x-a.x)*k/m,a.z+(z-a.z)*k/m))}
    const n=node(x,z);if(run.at(-1)!==n)run.push(n)});flush();
}
const pt=p=>[px(p.lon),pz(p.lat)],plen=p=>p.slice(1).reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0);
const every=(p,d)=>{const o=[p[0]];let acc=0;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);while(acc+d<=l){acc+=d;o.push([a[0]+(b[0]-a[0])*acc/l,a[1]+(b[1]-a[1])*acc/l])}acc-=l}const e=p.at(-1);if(Math.hypot(o.at(-1)[0]-e[0],o.at(-1)[1]-e[1])<d*.4&&o.length>1)o.pop();o.push(e);return o};
const soft=(p,n)=>{for(let k=0;k<n;k++)p=p.map((q,i)=>i&&i<p.length-1?[(p[i-1][0]+q[0]*2+p[i+1][0])/4,(p[i-1][1]+q[1]*2+p[i+1][1])/4]:q);return p};
// Avenida España: una sola calzada ancha, siguiendo el trazado real hacia Viña
const eq=(a,b)=>Math.abs(a.lat-b.lat)+Math.abs(a.lon-b.lon)<1e-6,ES=osm.filter(e=>e.type==='way'&&e.tags?.name==='Avenida España'&&e.tags.highway==='primary');
let chain=null;(function dfs(w,seen,g){if(chain)return;g=g.concat(w.geometry);if(w.id===550280261){chain=g;return}for(const n of ES)if(!seen.has(n.id)&&eq(n.geometry[0],w.geometry.at(-1)))dfs(n,new Set([...seen,n.id]),g)})(ES.find(e=>e.id===359414403),new Set(),[]);
const esp=soft(every(chain.map(pt),12),5);
addWay('primary',8,esp,true,'Avenida España');
addWay('rail',1.6,esp.slice(2,-2).map((q,i)=>{const a=esp[i+1],b=esp[i+3],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[q[0]+(b[1]-a[1])/l*14.5,q[1]-(b[0]-a[0])/l*14.5]}),true,'');
{const e=esp[0];addWay('secondary',6,[[398,-75],[450,-75],[520,-75],[590,-75],e],false,'union');addWay('secondary',6,[[398,20],[450,20],[512,19],[560,0],[600,-38],e],false,'union')}
// muelle Barón y caleta: explanadas que entran al mar
const at=(X,Z)=>{const x=warp(WX,X),z=warp(WZ,Z);let k=0,d=1e9;esp.forEach((q,i)=>{const e=Math.hypot(q[0]-x,q[1]-z);if(e<d){d=e;k=i}});const a=esp[Math.max(0,k-2)],b=esp[Math.min(esp.length-1,k+2)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return{p:esp[k],t:[(b[0]-a[0])/l,(b[1]-a[1])/l],n:[(b[1]-a[1])/l,-(b[0]-a[0])/l]}};
const MB=at(75,-300),CP=at(1700,-1480),RF=at(3850,-1990),off=(q,n,t=0)=>[q.p[0]+q.n[0]*n+q.t[0]*t,q.p[1]+q.n[1]*n+q.t[1]*t];
addWay('muelle',5,[0,30,60,90,120,150,180,205].map(n=>off(MB,n)),false,'union');
addWay('muelle',17,[24,38,52,66].map(n=>off(CP,n)),false,'union');addWay('muelle',2.6,[66,90,120,142].map(n=>off(CP,n,-10)),false,'union');
const pip=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const uni=osm.find(e=>e.type==='relation'&&/Federico Santa Mar/.test(e.tags?.name||''));
const rings=[];{let left=uni.members.filter(m=>m.role!=='inner'&&m.geometry).map(m=>m.geometry.map(p=>[px(p.lon),pz(p.lat)]));const eq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.5;
  while(left.length){let r=left.shift(),go=true;while(go&&!eq(r[0],r.at(-1))){go=false;for(let i=0;i<left.length;i++){let q=left[i];if(eq(q.at(-1),r.at(-1)))q=[...q].reverse();if(eq(q[0],r.at(-1))){r=r.concat(q.slice(1));left.splice(i,1);go=true;break}}}rings.push(r)}}
const campus=(x,z)=>rings.some(r=>pip(x,z,r));
const taken=new Map(),TK=20,mark=p=>{for(const q of every(p,6)){const k=Math.floor(q[0]/TK)+','+Math.floor(q[1]/TK);taken.has(k)||taken.set(k,[]);taken.get(k).push(q)}};
const gap=(q)=>{let d=99;for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)for(const o of taken.get((Math.floor(q[0]/TK)+i)+','+(Math.floor(q[1]/TK)+j))||[])d=Math.min(d,Math.hypot(o[0]-q[0],o[1]-q[1]));return d};
// Ruta de los Cerros: camino que sube, cruza y baja respetando la pendiente (A* con rumbo)
const segd0=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)};
const casas=osm.filter(e=>e.type==='way'&&e.tags?.building&&e.geometry).map(e=>e.geometry.map(pt)).filter(p=>core(...p[0]));
const GC=10,GX=390,GZ=-1700,GW=228,GH=212,block=new Uint8Array(GW*GH),hh=new Float32Array(GW*GH);
for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){const x=GX+i*GC,z=GZ+j*GC,k=j*GW+i;hh[k]=H(x,z);let d=1e9,sd=0;for(let q=1;q<esp.length;q++){const a=esp[q-1],b=esp[q],e=segd0(x,z,a,b);if(e<d){d=e;sd=(x-a[0])*(b[1]-a[1])-(z-a[1])*(b[0]-a[0])}}
  if(sd>0&&d<400&&(x>665||z<-110))block[k]=1;else if(d<30)block[k]=2;if(campus(x,z)||z>395)block[k]=1}
for(const p of casas){const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);for(let j=Math.floor((Math.min(...zs)-9-GZ)/GC);j<=(Math.max(...zs)+9-GZ)/GC;j++)for(let i=Math.floor((Math.min(...xs)-9-GX)/GC);i<=(Math.max(...xs)+9-GX)/GC;i++)if(i>=0&&j>=0&&i<GW&&j<GH&&!block[j*GW+i])block[j*GW+i]=3}
const DIR=[[1,0],[2,1],[1,1],[1,2],[0,1],[-1,2],[-1,1],[-2,1],[-1,0],[-2,-1],[-1,-1],[-1,-2],[0,-1],[1,-2],[1,-1],[2,-1]],used=new Float32Array(GW*GH);
let suave=0;function leg(a,b,h0){const id=(x,z)=>[Math.round((x-GX)/GC),Math.round((z-GZ)/GC)],[ai,aj]=id(...a),[bi,bj]=id(...b),cost=new Float64Array(GW*GH*16).fill(1e18),from=new Int32Array(GW*GH*16).fill(-1),heap=[];
  const put=(c,s)=>{let i=heap.push([c,s])-1;while(i){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;[heap[p],heap[i]]=[heap[i],heap[p]];i=p}},pop=()=>{const t=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let i=0;for(;;){let m=i;for(const c of[2*i+1,2*i+2])if(c<heap.length&&heap[c][0]<heap[m][0])m=c;if(m===i)break;[heap[m],heap[i]]=[heap[i],heap[m]];i=m}}return t};
  for(let h=0;h<16;h++)if(h0==null||h===h0){const s=(aj*GW+ai)*16+h;cost[s]=0;put(0,s)}
  while(heap.length){const [c,s]=pop();if(c>cost[s])continue;const h=s%16,k=(s-h)/16,i=k%GW,j=(k-i)/GW;
    if(Math.abs(i-bi)<2&&Math.abs(j-bj)<2){const o=[];let t=s;while(t>=0){const q=(t-t%16)/16;o.push([GX+q%GW*GC,GZ+Math.floor(q/GW)*GC]);t=from[t]}return{p:o.reverse(),h}}
    for(let d=-2;d<3;d++){const n=(h+d+16)%16,I=i+DIR[n][0],J=j+DIR[n][1];if(I<1||J<1||I>=GW-1||J>=GH-1)continue;const m=J*GW+I,near=Math.hypot(I-ai,J-aj)<7||Math.hypot(I-bi,J-bj)<7;
      if(block[m]===1||(block[m]===2&&!near))continue;const l=Math.hypot(...DIR[n])*GC,g=Math.abs(hh[m]-hh[k])/l;if(g>(suave&&!near?.24:.42))continue;
      const q=c+l*(1+(g/.11)**2*(suave?2:.7)+(block[m]===3?14:0)+used[m]*9)+[0,5,16][Math.abs(d)],S=m*16+n;if(q<cost[S]){cost[S]=q;from[S]=s;put(q,S)}}}
  console.log('sin camino',a,b);return null}
const cerca=(x,z)=>esp.reduce((a,q)=>Math.hypot(q[0]-x,q[1]-z)<Math.hypot(a[0]-x,a[1]-z)?q:a),E0=cerca(760,-215),E1=cerca(2135,-1090);
let ruta=[],hd=null;const PASO=[E0,[835,-95],[925,85],[1230,60],[1560,-170],[1700,-300],[1850,-470],[1960,-760],[2060,-940],E1];
for(let i=1;i<PASO.length;i++){const l=leg(PASO[i-1],PASO[i],hd);if(!l)throw Error('ruta');ruta=ruta.concat(ruta.length?l.p.slice(1):l.p);hd=l.h;PASO[i]=i<PASO.length-1?l.p.at(-1):PASO[i];
  for(const q of l.p.slice(0,-3)){const ci=Math.round((q[0]-GX)/GC),cj=Math.round((q[1]-GZ)/GC);for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)used[(cj+b)*GW+ci+a]=1}}
ruta[0]=E0;ruta.push(E1);ruta=soft(every(ruta,9),5);addWay('ruta',4.6,ruta,false,'Ruta de los Cerros');
const snap=(p,isCore)=>{const nd=ways.flatMap(w=>w.type==='rail'||w.type==='muelle'||(isCore&&w.type!=='ruta')?[]:w.n),f=(q,R)=>{let b=null,d=R;for(const n of nd){const e=Math.abs(n.x-q[0])>R||Math.abs(n.z-q[1])>R?1e9:Math.hypot(n.x-q[0],n.z-q[1]);if(e<d){d=e;b=[n.x,n.z]}}return b};
  p=p.map(q=>f(q,isCore?4:7)||q);if(!isCore){for(const end of[0,1]){const q=end?p.at(-1):p[0],n=f(q,30);if(n&&Math.hypot(n[0]-q[0],n[1]-q[1])>.1&&Math.abs(H(...n)-H(...q))<Math.hypot(n[0]-q[0],n[1]-q[1])*.35+1)end?p.push(n):p.unshift(n)}}
  return p.filter((q,i)=>!i||Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1])>.5)};
mark(ruta);
// demás calles: todas en el campus; fuera de él, solo las que quedan bien separadas
for(const w of ways)mark(w.n.map(n=>[n.x,n.z]));
const RANK={secondary:0,tertiary:1,unclassified:2,residential:3,living_street:4,steps:5};
const cand=osm.filter(e=>e.type==='way'&&e.geometry&&e.tags?.highway&&HALF[e.tags.highway]&&!e.tags.tunnel&&e.tags.area!=='yes'&&!e.tags.indoor).map(e=>({t:e.tags,p:e.geometry.map(pt)})).filter(e=>e.p.length>1);
for(const e of cand){const m=e.p[e.p.length>>1];e.core=core(...m);e.len=plen(e.p);e.rank=RANK[e.t.highway]??9}
cand.sort((a,b)=>b.core-a.core||a.rank-b.rank||b.len-a.len);
for(const e of cand){const h=e.t.highway;if(e.t.name==='Avenida España'||/primary|motorway/.test(h)||/_link/.test(h))continue;
  {const c=off(RF,36);if(every(e.p,6).some(q=>Math.hypot(q[0]-c[0],q[1]-c[1])<32))continue}
  if(e.core){if(['footway','path'].includes(h)&&(e.t.bridge||['sidewalk','crossing'].includes(e.t.footway)))continue;{const p=['steps','footway','path'].includes(h)?e.p:snap(e.p,true);if(p.length>1)addWay(h,HALF[h],p,false,e.t.name||'')}mark(e.p);continue}
  if(e.rank>5||e.len<(e.rank<2?14:26))continue;const q=every(e.p,6),need=e.rank<2?15:h==='steps'?17:25,ok=q.filter(o=>gap(o)>need).length/q.length;
  if(ok<(e.rank<2?.3:.6))continue;const p=h==='steps'?soft(every(e.p,8),2):snap(soft(every(e.p,8),2),false);if(p.length<2)continue;addWay(h,HALF[h]+(e.rank<4?.4:0),p,false,e.t.name||'');mark(p)}

/* ---------- red de calles: cruces con nodo común, un solo grupo, alturas sin escalones ---------- */
const PIE=['steps','footway','path','rail','pedestrian'],car=w=>!PIE.includes(w.type)&&w.type!=='muelle';
const PRI=['primary','ruta','enlace','secondary','tertiary'],cls=w=>!w.empinada&&(PRI.includes(w.type)||w.name==='union')?0:1; // empinada: tan inclinada en la realidad que se trata como secundaria
const rango=w=>w.main?0:w.name==='union'?1:w.type==='ruta'?2:w.type==='enlace'?3:w.type==='secondary'?4:w.type==='tertiary'?5:9-w.half;
const proy=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return{t,x:a.x+dx*t,z:a.z+dz*t,d:Math.hypot(x-a.x-dx*t,z-a.z-dz*t)}};
const largo=n=>n.slice(1).reduce((s,q,i)=>s+Math.hypot(q.x-n[i].x,q.z-n[i].z),0);
// edificios reales grandes: cortan la calle de servicio que los atraviesa
const casco=[];for(const e of osm){if(!e.tags?.building)continue;for(const g of e.type==='way'?[e.geometry]:(e.members||[]).filter(m=>m.role==='outer'&&m.geometry).map(m=>m.geometry)){if(!g||g.length<4)continue;const p=g.map(pt);if(!p.every(q=>core(...q)))continue;const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);casco.push({p,A:Math.abs(p.reduce((s,q,i)=>{const o=p[(i+1)%p.length];return s+q[0]*o[1]-o[0]*q[1]},0)/2),x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)})}}
const aCasa=(x,z,min=0)=>{let d=99;for(const o of casco)if(o.A>=min&&x>o.x0-9&&x<o.x1+9&&z>o.z0-9&&z<o.z1+9){if(pip(x,z,o.p))return -1;for(let i=1;i<o.p.length;i++)d=Math.min(d,segd0(x,z,o.p[i-1],o.p[i]))}return d};
const tramoLibre=(a,b,r,min)=>{const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/2));for(let i=0;i<=n;i++)if(aCasa(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,min)<r)return false;return true};
for(const w of ways.splice(0)){if(!car(w)||w.main||w.type==='ruta'||!core(w.n[0].x,w.n[0].z)){ways.push(w);continue}
  if(w.type==='service')w.half=2.1;let run=[w.n[0]];const fin=()=>{if(run.length>1)ways.push({...w,n:run})};
  for(let i=1;i<w.n.length;i++){if(!tramoLibre(w.n[i-1],w.n[i],w.half+.4,250)){fin();run=[w.n[i]]}else run.push(w.n[i])}fin()}
const seg=()=>{const m=new Map(),L=[];for(const w of ways)if(car(w))for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i],s={w,a,b,i,cut:[],k:L.length};L.push(s);for(let u=Math.floor((Math.min(a.x,b.x)-12)/30);u<=Math.floor((Math.max(a.x,b.x)+12)/30);u++)for(let v=Math.floor((Math.min(a.z,b.z)-12)/30);v<=Math.floor((Math.max(a.z,b.z)+12)/30);v++){const k=u+','+v;m.has(k)||m.set(k,[]);m.get(k).push(s)}}return{L,m,at:(x,z)=>m.get(Math.floor(x/30)+','+Math.floor(z/30))||[]}};
const rehacer=L=>{const by=new Map();for(const s of L)if(s.cut.length){by.has(s.w)||by.set(s.w,new Map());by.get(s.w).set(s.i,s)}
  for(const [w,l] of by){const o=[w.n[0]];for(let i=1;i<w.n.length;i++){const s=l.get(i);if(s)for(const [,n] of s.cut.sort((a,b)=>a[0]-b[0]))if(o.at(-1)!==n)o.push(n);if(o.at(-1)!==w.n[i])o.push(w.n[i])}w.n=o}};
function cruces(){ // todo cruce o casi-cruce queda con un nodo compartido
  const {L,m}=seg(),done=new Set();let c=0;
  for(const l of m.values())for(let i=0;i<l.length;i++)for(let j=0;j<i;j++){const s=l[i],r=l[j];if(s.a===r.a||s.a===r.b||s.b===r.a||s.b===r.b)continue;
    const dx=s.b.x-s.a.x,dz=s.b.z-s.a.z,ex=r.b.x-r.a.x,ez=r.b.z-r.a.z,D=dx*ez-dz*ex;if(Math.abs(D)<1e-6)continue;const fx=r.a.x-s.a.x,fz=r.a.z-s.a.z,t=(fx*ez-fz*ex)/D,u=(fx*dz-fz*dx)/D;if(t<0||t>1||u<0||u>1)continue;
    const k=Math.min(s.k,r.k)*1e6+Math.max(s.k,r.k);if(done.has(k))continue;done.add(k);
    const X=s.a.x+dx*t,Z=s.a.z+dz*t,q=[s.a,s.b,r.a,r.b].map(n=>[Math.hypot(n.x-X,n.z-Z),n]).sort((a,b)=>a[0]-b[0])[0],n=q[0]<3?q[1]:node(X,Z);
    if(n!==s.a&&n!==s.b)s.cut.push([t,n]);if(n!==r.a&&n!==r.b)r.cut.push([u,n]);c++}
  rehacer(L);return c}
const grado=()=>{const g=new Map();for(const w of ways)if(car(w))w.n.forEach((n,i)=>g.set(n,(g.get(n)||0)+(i&&i<w.n.length-1?2:1)));return g};
function puntas(){ // extremos que casi tocan otra calle
  const g=grado(),{L,at}=seg();let c=0;for(const w of ways)if(car(w))for(const e of[0,1]){const n=e?w.n.at(-1):w.n[0];if(g.get(n)>1||n.x<405)continue;let b=null;
    for(const s of at(n.x,n.z)){if(s.w===w)continue;const p=proy(n.x,n.z,s.a,s.b);if(p.d<s.w.half+w.half+5&&(!b||p.d<b.p.d)&&tramoLibre(n,p,2.5,250))b={p,s}}
    if(!b)continue;const {p,s}=b,q=Math.hypot(s.a.x-p.x,s.a.z-p.z)<2.5?s.a:Math.hypot(s.b.x-p.x,s.b.z-p.z)<2.5?s.b:node(p.x,p.z);if(q!==s.a&&q!==s.b)s.cut.push([p.t,q]);
    if(w.n.includes(q))continue;c++;e?w.fin=q:w.ini=q}
  rehacer(L);for(const w of ways){if(w.ini)w.n.unshift(w.ini);if(w.fin)w.n.push(w.fin);delete w.ini;delete w.fin}return c}
const grupos=()=>{const up=new Map(),f=n=>{while(up.get(n)!==n){up.set(n,up.get(up.get(n)));n=up.get(n)}return n};for(const w of ways)if(car(w))for(const n of w.n)up.has(n)||up.set(n,n);for(const w of ways)if(car(w))for(let i=1;i<w.n.length;i++)up.set(f(w.n[i-1]),f(w.n[i]));
  const G=new Map();for(const w of ways)if(car(w)){const k=f(w.n[0]);G.has(k)||G.set(k,{ways:[],n:new Set(),len:0});const o=G.get(k);o.ways.push(w);o.len+=largo(w.n);for(const n of w.n)o.n.add(n)}return[...G.values()].sort((a,b)=>b.len-a.len)};
const bloq=(x,z)=>{const i=Math.round((x-GX)/GC),j=Math.round((z-GZ)/GC);return i<0||j<0||i>=GW||j>=GH?0:block[j*GW+i]};
const recto=(a,b,g=.26)=>{const d=Math.hypot(a.x-b.x,a.z-b.z),m=Math.ceil(d/5),ha=H(a.x,a.z),hb=H(b.x,b.z);if(Math.abs(ha-hb)/d>g)return false;for(let i=1;i<m;i++){const x=a.x+(b.x-a.x)*i/m,z=a.z+(b.z-a.z)*i/m,c=bloq(x,z);if((c===1&&!campus(x,z)&&z<300)||(core(x,z)&&aCasa(x,z)<4))return false;if(Math.abs(H(x,z)-(ha+(hb-ha)*i/m))>5)return false}return true};
const enlace=(type,half,n,name)=>{const w={type,half,main:false,name,n:n.filter((q,i)=>!i||q!==n[i-1])};ways.push(w);return w};
const linea=(a,b)=>{const m=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/9)),n=[a];for(let i=1;i<m;i++)n.push(node(a.x+(b.x-a.x)*i/m,a.z+(b.z-a.z)*i/m));n.push(b);return n};
const trazo=(a,b,type,half,name)=>{const l=leg([a.x,a.z],[b.x,b.z],null);if(!l)return null;const p=soft(every([[a.x,a.z],...l.p.slice(1,-1),[b.x,b.z]],9),4);return enlace(type,half,p.map((q,i)=>i===0?a:i===p.length-1?b:node(...q)),name)};
// lo ya ocupado por calles encarece el trazado: así no nacen caminos pegados unos a otros
const ocupar=()=>{used.fill(0);for(const w of ways)if(car(w))for(const n of w.n){const i=Math.round((n.x-GX)/GC),j=Math.round((n.z-GZ)/GC);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)if(i+a>=0&&j+b>=0&&i+a<GW&&j+b<GH)used[(j+b)*GW+i+a]=.5}};
const cercano=(x,z,ok=()=>true)=>{let b=null,d=1e9;for(const w of ways)if(car(w)&&ok(w))for(const n of w.n){const e=Math.hypot(n.x-x,n.z-z);if(e<d){d=e;b=n}}return b};
console.log('cruces',cruces(),'puntas',puntas(),cruces(),'grupos',grupos().length);ocupar();
// el centro inventado (x=400) se une a los cerros del este por dos alturas
for(const [z,b,name] of [[214,[835,-95],'Subida Oriente'],[100,[700,-60],'Bajada del Plan']]){const A=node(400,z),B=node(414,z),t=name==='Subida Oriente'?cercano(...b,w=>w.type==='ruta'):cercano(...b,w=>car(w)&&!w.main&&w.name!=='union'),w=trazo(B,t,'enlace',4.5,name);
  if(w){w.n.unshift(A,node(407,z));console.log(name,Math.round(largo(w.n)),'m')}cruces();ocupar()}
// cada cerro con subidas propias desde la avenida, además de la Ruta de los Cerros
// prueba varias bocas y se queda con la que exige menos corte de cerro
suave=1;for(const [x0,x1,Z,name] of [[1610,1800,[[1848,-600],[1800,-800]],'Subida Esperanza'],[1715,1860,[[1848,-600],[1800,-800]],'Subida Portales'],[2110,2330,[[2100,-880],[2200,-1000]],'Subida Recreo'],[430,690,[[870,-40],[880,40],[800,60]],'Subida Barón']]){let b=null;
  const ns=(x0<600?ways.find(w=>w.name==='Bajada del Plan'):ways.find(w=>w.main&&w.type==='primary')).n.filter(n=>n.x>x0&&n.x<x1);for(let i=0;i<ns.length;i+=4)for(const z of Z){const t=cercano(...z,w=>!w.main&&w.type!=='ruta'&&w.name!=='union');const w=trazo(ns[i],t,'enlace',4.2,name);if(!w)continue;ways.pop();
    const yE=Math.min(...Array.from({length:12},(_,a)=>H(ns[i].x+30*Math.cos(a*Math.PI/6),ns[i].z+30*Math.sin(a*Math.PI/6))));let s=0,c=0;w.n.forEach((q,k)=>{if(k)s+=Math.hypot(q.x-w.n[k-1].x,q.z-w.n[k-1].z);c=Math.max(c,H(q.x,q.z)-Math.max(3,yE)-2-.105*s)});const sc=c+s*.012;if(!b||sc<b.sc)b={sc,w,c,s}}
  if(b&&b.c<12)ways.push(b.w);console.log(name,b?Math.round(b.s)+' m, corte '+b.c.toFixed(1)+' @'+b.w.n[0].x+','+b.w.n[0].z:'sin trazado',b&&b.c<12?'':'DESCARTADA');cruces();ocupar()}suave=0;
for(let k=0;k<160;k++){const G=grupos();if(G.length<2)break;const o=G[1];let P=[];
  if(o.len>=45)for(const a of o.n)for(const b of G[0].n){const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<230&&b.x>405)P.push([d*(1+Math.max(0,Math.abs(H(a.x,a.z)-H(b.x,b.z))/d-.14)*10),a,b,d])}
  P.sort((a,b)=>a[0]-b[0]);const r=P.slice(0,400).find(p=>p[3]<90&&recto(p[1],p[2]));let w=null;
  if(r)w=enlace('residential',3.4,linea(r[1],r[2]),'');
  else if(P.length&&o.len>150){w=trazo(P[0][1],P[0][2],'residential',3.4,'');if(w&&largo(w.n)>420){ways.pop();w=null}}
  if(!w){for(const q of o.ways)ways.splice(ways.indexOf(q),1);continue}cruces();ocupar()}
console.log('grupos tras unir',grupos().length);
// calles sin salida que pueden cerrar un circuito
{let c=0;const vec=()=>{const v=new Map();for(const w of ways)if(car(w))for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i],l=Math.hypot(a.x-b.x,a.z-b.z);for(const [p,q] of[[a,b],[b,a]]){v.has(p)||v.set(p,[]);v.get(p).push([q,l])}}return v};let v=vec();
  for(const [e,k] of grado()){if(k!==1||e.x<560||core(e.x,e.z)||!v.get(e)||v.get(e).length>1)continue;const D=new Map([[e,0]]),st=[e];while(st.length){const n=st.shift();for(const [m,l] of v.get(n)||[]){const d=D.get(n)+l;if(d<260&&d<(D.get(m)??1e9)){D.set(m,d);st.push(m)}}}
    let b=null;for(const w of ways)if(car(w)&&!w.main)for(const n of w.n){const d=Math.hypot(n.x-e.x,n.z-e.z);if(d<95&&d>12&&!D.has(n)&&(!b||d<b.d)&&recto(e,n,.2))b={d,n}}
    if(!b)continue;enlace('residential',3.4,linea(e,b.n),'');c++;cruces();v=vec()}
  console.log('circuitos cerrados',c,'puntas',puntas(),cruces(),'grupos',grupos().length)}

/* alturas */
let N,GL,PAR;const GR=w=>w.main||w.name==='union'?.07:w.type==='ruta'?.1:cls(w)?.18:.105;
function grafo(){for(const n of nodes.values()){n.e=[];n.main=false}ways.forEach((w,i)=>{w.k=i;w.r=rango(w)});
  const manda=(a,b)=>a.r<b.r||(a.r===b.r&&a.k<b.k); // a manda sobre b
  {const {L,at}=seg();for(const s of L)for(const r of at(s.a.x,s.a.z)){if(r.w===s.w||!manda(r.w,s.w))continue;const R=r.w.half+2,f=t=>proy(s.a.x+(s.b.x-s.a.x)*t,s.a.z+(s.b.z-s.a.z)*t,r.a,r.b).d-R,u=f(0);if(u*f(1)>=0)continue;let a=0,b=1;for(let k=0;k<16;k++){const m=(a+b)/2;if(f(m)*u>0)a=m;else b=m}const l=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z);if(a*l<1.5||(1-a)*l<1.5||s.cut.some(c=>Math.abs(c[0]-a)*l<1.5))continue;s.cut.push([a,node(s.a.x+(s.b.x-s.a.x)*a,s.a.z+(s.b.z-s.a.z)*a)])}rehacer(L)}
  const S=seg(),own=new Map();
  for(const w of ways)for(let i=0;i<w.n.length;i++){const n=w.n[i];own.has(n)||own.set(n,new Set());own.get(n).add(w);if(w.main)n.main=true;if(i){const a=w.n[i-1],l=Math.hypot(n.x-a.x,n.z-a.z)||.1,g=car(w)?GR(w):GRADE[w.type]||.3;a.e.push([n,l,g]);n.e.push([a,l,g])}}
  N=[...nodes.values()].filter(n=>n.e.length);N.forEach((n,i)=>n.id=i);GL=[];PAR=[];
  // dentro de la calzada de una calle mayor manda la altura de esa calle
  for(const w of ways){if(w.type==='rail')continue;for(const n of w.n){if(n.x<=401)continue;const mine=own.get(n);let b=null;for(const s of S.at(n.x,n.z)){if(mine.has(s.w)||(car(w)&&!manda(s.w,w)))continue;const p=proy(n.x,n.z,s.a,s.b);if(p.d<s.w.half+2.1&&(!b||s.w.r<b.r||(s.w.r===b.r&&p.d<b.d)))b={r:s.w.r,d:p.d,s,t:p.t}}
    if(b&&![...mine].some(v=>v.r<b.r))GL.push([n,b.s.a,b.s.b,b.t,b.r])}}
  GL.sort((a,b)=>a[4]-b[4]);
  // calles vecinas sin cruce: el desnivel no puede pasar de lo que cabe como talud
  const cell=new Map(),ck=(i,j)=>i+','+j,c24=v=>Math.floor(v/24);for(const w of ways)if(car(w))for(const n of w.n){const k=ck(c24(n.x),c24(n.z));cell.has(k)||cell.set(k,[]);cell.get(k).push([n,w])}
  // distancia por la calle: vecinos que ya se controlan por la pendiente no necesitan otro límite
  const cerca2=new Map(),ruta2=n=>{let D=cerca2.get(n);if(D)return D;D=new Map([[n,0]]);const st=[n];while(st.length){const p=st.shift();for(const [m,l] of p.e){const d=D.get(p)+l;if(d<40&&d<(D.get(m)??1e9)){D.set(m,d);st.push(m)}}}cerca2.set(n,D);return D};
  const seen=new Set();for(const w of ways)if(car(w))for(const n of w.n)for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const [m,v] of cell.get(ck(c24(n.x)+i,c24(n.z)+j))||[]){if(m.id<=n.id)continue;const D=Math.hypot(m.x-n.x,m.z-n.z);if(D>24||(ruta2(n).get(m)??1e9)<D*1.6+3)continue;const k=n.id*1e5+m.id;if(seen.has(k))continue;seen.add(k);const gap=D-w.half-v.half-3,lim=gap<=0?.07*D+.12:gap*.75+.3;PAR.push([n,m,lim])}
}
function alturas(){const E=[];for(const n of N)for(const [m,l,g] of n.e)if(m.id>n.id)E.push([n,m,l*g]);const R=[...E].reverse();
  for(const n of N){let y=H(n.x,n.z);if(n.main)for(let a=0;a<12;a++)for(const r of[15,30])y=Math.min(y,H(n.x+r*Math.cos(a*Math.PI/6),n.z+r*Math.sin(a*Math.PI/6)));n.y0=Math.max(3,y);n.pin=n.x<=401;if(n.pin)n.y0=n.z<30?0:H(n.x,n.z);n.y=n.y0}
  const lim=(a,b,o)=>{const d=b.y-a.y,x=Math.abs(d)-o;if(x<=0)return;const c=Math.sign(d)*x*.5;if(a.pin)b.y-=c*2;else if(b.pin)a.y+=c*2;else{a.y+=c;b.y-=c}};
  const ALTO=N.filter(n=>n.main&&!n.pin);
  for(let k=0;k<2400;k++){const fin=k>1500,sua=fin?.05:.3;
    for(const n of N){if(n.pin)continue;let s=0,w=0;for(const [m,l] of n.e){s+=m.y/l;w+=1/l}n.y+=(s/w-n.y)*(n.main?.5:sua);if(!fin)n.y+=(n.y0-n.y)*(n.main?.002:.02)}
    for(const [a,b,o] of PAR)lim(a,b,o);for(const [a,b,o] of k&1?E:R)lim(a,b,o);
    for(const n of ALTO)if(n.y>n.y0+6)n.y=n.y0+6; // la avenida no se deja levantar por las subidas
    if(k<2100)for(const [n,a,b,t] of GL)n.y=a.y+(b.y-a.y)*t;else if(k<2300)for(const [n,a,b,t] of GL)n.y+=(a.y+(b.y-a.y)*t-n.y)*.3}}
const falla=()=>{const o=[];for(const w of ways)if(car(w))for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i],l=Math.hypot(a.x-b.x,a.z-b.z),g=Math.abs(a.y-b.y)/l,c=Math.abs(a.y-H(a.x,a.z));if(l>2.5&&(g>GR(w)*1.15+.01||c>11))o.push([w,g,c,a])}return o};
for(let k=0;k<9;k++){grafo();alturas();const F=falla(),W=new Map();for(const [w,g,c,a] of F){const o=W.get(w)||{g:0,c:0,a};if(g/GR(w)>o.g){o.g=g/GR(w);o.a=a}o.c=Math.max(o.c,c);W.set(w,o)}
  console.log('vuelta',k,'fallas',F.length,'calles',W.size,'pegados',GL.length,'vecinos',PAR.length,[...W].sort((a,b)=>b[1].g-a[1].g).slice(0,5).map(([w,o])=>w.type+' '+w.name+' x'+o.g.toFixed(1)+' corte '+o.c.toFixed(0)+' @'+(o.a.x|0)+','+(o.a.z|0)).join(' | '));
  if(k===8)break;let q=0;for(const [w] of [...W].sort((a,b)=>b[0].r-a[0].r||b[1].g-a[1].g)){if(cls(w)===0){if(w.name!=='union'&&(w.type==='tertiary'||w.type==='secondary')){w.empinada=true;q++}continue}if(q>=25)continue;const i=ways.indexOf(w);if(i<0)continue;ways.splice(i,1);const G=grupos();if(G.slice(1).reduce((s,g)=>s+g.len,0)>(k>2?320:130)){ways.splice(i,0,w);continue}for(const g of G.slice(1))for(const x of g.ways)ways.splice(ways.indexOf(x),1);q++}
  if(!q)break}
const worst=Math.max(...falla().map(f=>f[1]),0);console.log('grupos finales',grupos().length);

/* distancia a calles */
const C=30,rh=new Map(),key=(x,z)=>Math.floor(x/C)+','+Math.floor(z/C);
for(const w of ways)for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i],s={a,b,w};const ks=new Set();for(let t=0;t<=1;t+=.5)for(const u of[-C,0,C])for(const v of[-C,0,C])ks.add(key(a.x+(b.x-a.x)*t+u,a.z+(b.z-a.z)*t+v));for(const k of ks){rh.has(k)||rh.set(k,[]);rh.get(k).push(s)}}
const segd=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)};
const clear=(x,z)=>{let d=99;for(const s of rh.get(key(x,z))||[])d=Math.min(d,segd(x,z,s.a,s.b)-s.w.half);return d};

/* edificios */
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2};
const boxes=[],polys=[],bh=new Map(),BC=40;let dropped=0;
const regB=o=>{for(let i=Math.floor((o.x-o.r)/BC);i<=Math.floor((o.x+o.r)/BC);i++)for(let j=Math.floor((o.z-o.r)/BC);j<=Math.floor((o.z+o.r)/BC);j++){const k=i+','+j;bh.has(k)||bh.set(k,[]);bh.get(k).push(o)}};
for(const e of osm){const t=e.tags||{};if(!t.building)continue;
  const gs=e.type==='way'?[e.geometry]:(e.members||[]).filter(m=>m.role==='outer'&&m.geometry).map(m=>m.geometry);
  for(const g of gs){if(!g)continue;let p=g.map(q=>[px(q.lon),pz(q.lat)]);if(p.length<4)continue;p.pop();
    if(p.some(q=>!core(q[0],q[1])))continue;
    p=p.filter((q,i)=>{const a=p[(i+p.length-1)%p.length],b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return Math.abs((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]))/(l||1)>.35});
    if(p.length<3)continue;let A=area(p);if(A<0){p.reverse();A=-A}if(A<14)continue;
    const cx=p.reduce((s,q)=>s+q[0],0)/p.length,cz=p.reduce((s,q)=>s+q[1],0)/p.length;
    let hit=false;for(const s of [...new Set(p.concat([[cx,cz]]).flatMap(q=>rh.get(key(q[0],q[1]))||[]))]){if(['footway','path','steps','service'].includes(s.w.type)&&A>600)continue;
      if(pip((s.a.x+s.b.x)/2,(s.a.z+s.b.z)/2,p)||p.some(q=>segd(q[0],q[1],s.a,s.b)<Math.min(1.4,s.w.half))){hit=true;break}}
    if(hit){dropped++;continue}
    const cam=campus(cx,cz)?1:0;let lv=Math.round(parseFloat(t.height)/3)||+t['building:levels']||0;
    if(!lv)lv=cam?(A>250?4:2):t.building==='apartments'?5:A>900?3:A>260?2:1+(rnd()*2|0);lv=clamp(lv,1,30);
    let best;for(let i=0;i<p.length;i++){const q=p[i],n=p[(i+1)%p.length],a=Math.atan2(-(n[1]-q[1]),n[0]-q[0]),c=Math.cos(a),s=Math.sin(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const o of p){const u=o[0]*c-o[1]*s,v=o[0]*s+o[1]*c;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
      const ar=(u1-u0)*(v1-v0);if(!best||ar<best.ar){const u=(u0+u1)/2,v=(v0+v1)/2;best={ar,w:u1-u0,d:v1-v0,a,x:u*c+v*s,z:-u*s+v*c}}}
    const r=Math.max(...p.map(q=>Math.hypot(q[0]-cx,q[1]-cz)));regB({x:cx,z:cz,r,p});
    if(A/best.ar>.86)boxes.push([r1(best.x),r1(best.z),r1(best.w),r1(best.d),+best.a.toFixed(2),lv,lv<3&&A<220&&!cam&&rnd()<.6?1:0,cam]);
    else polys.push([lv,cam,...p.flat().map(r1)]);
  }}
const real=boxes.length+polys.length;
// Ascensor Barón: la ladera más empinada y despejada junto a la avenida
let AB=null;for(let i=8;i<esp.length-8;i++){const a=esp[i-2],b=esp[i+2],q=esp[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];if(q[0]<660||q[0]>920)continue;
  const f=t=>[q[0]+n[0]*t,q[1]+n[1]*t],g=H(...f(76))-H(...f(18)),cl=Math.min(...[22,32,42,52,62,72].map(t=>clear(...f(t))));const sc=g+Math.min(cl,5)*4;if(!AB||sc>AB.sc)AB={sc,g,cl,a:f(16),b:f(76)}}
console.log('ascensor Barón',AB);
const hitos=[['Muelle Barón',...off(MB,110),Math.atan2(-MB.n[0],-MB.n[1])],['Caleta Portales',...off(CP,46),Math.atan2(-CP.n[0],-CP.n[1])],['Reloj de Flores',...off(RF,36),Math.atan2(RF.n[0],RF.n[1])],['Ascensor Barón',...AB.a,Math.atan2(AB.b[0]-AB.a[0],AB.b[1]-AB.a[1])]].map(h=>[h[0],r1(h[1]),r1(h[2]),+h[3].toFixed(3)]);
const hitoLibre=(x,z)=>!hitos.some(h=>Math.hypot(h[1]-x,h[2]-z)<19)&&segd(x,z,{x:AB.a[0],z:AB.a[1]},{x:AB.b[0],z:AB.b[1]})>11;

/* relleno de casas donde el mapa abierto no tiene edificios */
const keep=osm.filter(e=>e.type==='way'&&(e.tags?.leisure||e.tags?.amenity==='university')&&e.geometry).map(e=>e.geometry.map(q=>[px(q.lon),pz(q.lat)]));
const coast=(()=>{const w=osm.filter(e=>e.tags?.natural==='coastline').map(e=>e.geometry.map(q=>[px(q.lon),pz(q.lat)]));let l=w.shift();while(w.length){const i=w.findIndex(q=>Math.hypot(q[0][0]-l.at(-1)[0],q[0][1]-l.at(-1)[1])<1),j=w.findIndex(q=>Math.hypot(q.at(-1)[0]-l[0][0],q.at(-1)[1]-l[0][1])<1);if(i>=0)l=l.concat(w.splice(i,1)[0].slice(1));else if(j>=0)l=w.splice(j,1)[0].concat(l.slice(1));else break}return l})();
const land=(()=>{const a=coast[0],b=coast.at(-1),p=[...coast,[b[0]-9000,b[1]],[b[0]-9000,9000],[a[0]+9000,9000],[a[0]+9000,a[1]]];return p})();
const coastNear=(x,z)=>coast.some(q=>Math.abs(q[0]-x)<22&&Math.abs(q[1]-z)<22);
const hitB=(x,z,r)=>{for(let i=Math.floor((x-r)/BC);i<=Math.floor((x+r)/BC);i++)for(let j=Math.floor((z-r)/BC);j<=Math.floor((z+r)/BC);j++)for(const o of bh.get(i+','+j)||[]){if(o.p){if(Math.hypot(o.x-x,o.z-z)<o.r+r&&(pip(x,z,o.p)||o.p.some((q,k)=>{const n=o.p[(k+1)%o.p.length];return segd(x,z,{x:q[0],z:q[1]},{x:n[0],z:n[1]})<r*.85})))return true}else if(Math.hypot(o.x-x,o.z-z)<(o.r+r)*.8)return true}return false};
for(const w of ways)if(['residential','living_street','tertiary','unclassified','secondary','steps','ruta','enlace'].includes(w.type)&&w.name!=='union'){
  let acc=5;for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i],l=Math.hypot(b.x-a.x,b.z-a.z);
    while(acc<l){const t=acc/l,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,an=Math.atan2(-uz,ux);
      for(const v of[-1,1,-2,2]){if(Math.abs(v)>1&&core(x,z))continue;const W=7+rnd()*3.5,d=7+rnd()*3,o=Math.sign(v)*(w.half+1.7+d/2+(Math.abs(v)-1)*11.5),X=x+Math.sin(an)*o,Z=z+Math.cos(an)*o,r=Math.hypot(W,d)/2;
        if(!inside(X,Z)||clear(X,Z)<Math.min(W,d)/2+.9||(X<700&&Z>-60&&Z<60)||[[-1,-1],[1,-1],[1,1],[-1,1]].some(([p,q])=>clear(X+ux*p*W/2+Math.sin(an)*q*d/2,Z+uz*p*W/2+Math.cos(an)*q*d/2)<.6))continue;
        if(!hitoLibre(X,Z)||hitB(X,Z,r)||campus(X,Z)||(core(X,Z)&&keep.some(k=>pip(X,Z,k)))||coastNear(X,Z)||!pip(X,Z,land))continue;
        if(Math.abs(H(X+12,Z)-H(X-12,Z))/24>.95||Math.abs(H(X,Z+12)-H(X,Z-12))/24>.95)continue;
        boxes.push([r1(X),r1(Z),r1(W),r1(d),+an.toFixed(2),1+(rnd()*2.6|0),rnd()<.62?1:0,0]);regB({x:X,z:Z,r});
      }acc+=9.5+rnd()*3}acc-=l}}

const TY=['steps','footway','path','pedestrian','rail','muelle'];
const out={fuente:'Calles y edificios: © colaboradores de OpenStreetMap, ODbL. Relieve: SRTM (NASA/USGS).',
  dem:{...dem,x0:r1(dem.x0),z0:r1(dem.z0)},
  coast:coast.filter(q=>q[0]>-1500&&q[0]<XE+900).map(q=>q.map(r1)),
  roads:ways.map(w=>[w.type==='muelle'?3:w.type==='pedestrian'?3:w.type==='rail'?4:w.type==='path'?2:TY.includes(w.type)?TY.indexOf(w.type)+1:0,+w.half.toFixed(1),w.type==='ruta'?2:w.main&&w.type!=='rail'?1:0,w.n.flatMap(n=>[r1(n.x),r1(n.z),+n.y.toFixed(2)]),cls(w)]),
  hitos,
  boxes,polys,campus:rings.map(r=>r.map(q=>q.map(r1))),
  places:osm.filter(e=>e.type==='node'&&e.tags?.place&&e.tags.name).map(e=>[e.tags.name,Math.round(px(e.lon)),Math.round(pz(e.lat))]).filter(p=>inside(p[1],p[2])),
  lim:[Math.round(XE),Math.round(ZN),Math.round(ZS)]};
const txt='{\n'+Object.entries(out).map(([k,v])=>JSON.stringify(k)+':'+(Array.isArray(v)?'[\n'+v.map(x=>JSON.stringify(x)).join(',\n')+'\n]':JSON.stringify(v))).join(',\n')+'\n}\n';
fs.writeFileSync(process.argv[2]||'../../mapa.json',txt);
const len=ways.reduce((s,w)=>s+(['footway','path','steps','rail','pedestrian'].includes(w.type)?0:w.n.slice(1).reduce((q,n,i)=>q+Math.hypot(n.x-w.n[i].x,n.z-w.n[i].z),0)),0);
const ey=ways.filter(w=>w.main&&w.type!=='rail').flatMap(w=>w.n.map(n=>n.y));
{const w=ways.find(w=>w.type==='ruta');let g=0,up=0,L=0;for(let i=1;i<w.n.length;i++){const a=w.n[i-1],b=w.n[i],l=Math.hypot(a.x-b.x,a.z-b.z);L+=l;g=Math.max(g,Math.abs(a.y-b.y)/l);up+=Math.max(0,b.y-a.y)}console.log('RUTA m',Math.round(L),'pend',g.toFixed(2),'sube',Math.round(up),'max y',Math.max(...w.n.map(n=>n.y)),'corte max',Math.max(...w.n.map(n=>Math.abs(n.y-H(n.x,n.z)))).toFixed(1),w.n.filter((_,i)=>i%14===0).map(n=>[n.x,n.z,n.y].map(Math.round).join('/')).join(' '))}
console.log({KB:Math.round(txt.length/1024),vias:ways.length,kmCalle:+(len/1000).toFixed(1),reales:real,descartados:dropped,relleno:boxes.length+polys.length-real,polys:polys.length,campusB:boxes.filter(b=>b[7]).length+polys.filter(p=>p[1]).length,rings:rings.map(r=>r.length),coast:out.coast.length,penMax:+worst.toFixed(2),espana:[Math.min(...ey),Math.max(...ey)].map(r1),lim:out.lim,dem:[dem.x0,dem.z0,dem.dx,dem.dz].map(r1)});
