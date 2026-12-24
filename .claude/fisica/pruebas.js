// Pruebas de la física. Se cargan en la página y miden con stepCar(), no con tiempo real.
window.T=(()=>{
const M=maqueta,c=M.car,K=M.K,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),r2=v=>Math.round(v*100)/100,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),G=9.81;
const keys=()=>{for(const k in K)K[k]=0},S0=window.surf,get0=cells.get;
const put=(x,z,yaw,on=true)=>{keys();stopCar();Object.assign(c,{x,z,yaw,h:null,cy:yaw,on,hits:0,rol:0,pit:0});stepCar(1e-3)};
const bad=()=>![c.x,c.z,c.y,c.vx,c.vy,c.vz,c.w,c.pit,c.rol,c.yaw].every(Number.isFinite);
// pista infinita: suelo dado por fn, sin edificios; el auto vuelve al centro cada vez que se aleja
function pista(fn,run){window.surf=fn;cells.get=()=>[];try{return run()}finally{window.surf=S0;cells.get=get0}}
const CX=-100,CZ=-60,flat=()=>0;
function st(dt){stepCar(dt);if(Math.abs(c.x-CX)>45){c.x=CX;}if(Math.abs(c.z-CZ)>45)c.z=CZ}
function speed(dt,v,max=60){let t=0;while(c.v<v&&t<max){st(dt);t+=dt}return t}
function perf(k,dt=1/60){setCar(k);const o={auto:c.m.name};
 pista(flat,()=>{
  put(CX,CZ,0);K.KeyW=1;const p0=c.pit;let t=0,sq=0;while(c.v<27.78&&t<60){st(dt);t+=dt;sq=Math.max(sq,c.pit);if(c.v<13.89)o.t50=r2(t)}o.t100=r2(t);o.cabeceoAcel=r2((sq-p0)*57.3);
  for(;t<90;t+=dt)st(dt);o.vmax=r2(c.v*3.6);o.marcha=c.gear;
  put(CX,CZ,0);K.KeyW=1;speed(dt,22.22);keys();K.KeyS=1;let d=0,n=0,v0=c.v;while(c.v>.3&&n<9){const v=c.v;st(dt);d+=(v+c.v)/2*dt;n+=dt;o.cabeceoFreno=r2(Math.min(o.cabeceoFreno||0,c.pit*57.3))}o.freno80=r2(d*(22.22/v0)**2);
  o.lat={};for(const v of [8,14,20,28]){put(CX,CZ,0);K.KeyW=1;speed(dt,v,40);let a=0,m=0,rl=0,sl=0;for(let i=0;i<8/dt;i++){keys();K.KeyD=1;if(c.sp<v)K.KeyW=1;st(dt);if(i>4/dt){a+=Math.abs(c.w)*c.sp;m++;rl=Math.max(rl,Math.abs(c.rol));sl=Math.max(sl,Math.abs(Math.atan2(c.vx*Math.cos(c.yaw)-c.vz*Math.sin(c.yaw),c.v)))}}o.lat[v*3.6|0]=[r2(a/m/G)+' g','bal '+r2(rl*57.3),'desl '+r2(sl*57.3),r2(c.sp*3.6)+' km/h']}
  // freno de mano: a 60 km/h, doblar + espacio 0,7 s, luego acelerar contravolanteando sin tocar el volante
  put(CX,CZ,0);K.KeyW=1;speed(dt,16.7);keys();K.KeyD=1;K.Space=1;let mx=0,y0=c.yaw;for(let i=0;i<.7/dt;i++){st(dt);mx=Math.max(mx,Math.abs(Math.atan2(c.vx*Math.cos(c.yaw)-c.vz*Math.sin(c.yaw),c.v)))}
  keys();K.KeyW=1;let rec=0;for(let i=0;i<4/dt;i++){st(dt);const s=Math.abs(Math.atan2(c.vx*Math.cos(c.yaw)-c.vz*Math.sin(c.yaw),c.v));mx=Math.max(mx,s);if(s>.1)rec=(i+1)*dt}
  o.derrape={angulo:r2(mx*57.3),recupera:r2(rec),giro:r2(wrap(c.yaw-y0)*57.3),kmh:r2(c.sp*3.6)};
  // reversa
  put(CX,CZ,0);K.KeyS=1;for(let i=0;i<5/dt;i++)st(dt);o.reversa=r2(c.v*3.6);
  keys();{let t=0;while(c.sp>.01&&t<60){st(dt);t+=dt}o.reversaSuelta=r2(t)+' s'}
  put(CX,CZ,0);K.KeyW=1;speed(dt,13.89);keys();{let t=0;while(c.sp>.01&&t<90){st(dt);t+=dt}o.soltar50=r2(t)+' s'}
  // eslalon brusco a 100: que no haga trompo
  put(CX,CZ,0);K.KeyW=1;speed(dt,27.8);let sm=0;for(let i=0;i<6/dt;i++){keys();K.KeyW=1;K[(i*dt/.7|0)%2?'KeyA':'KeyD']=1;st(dt);sm=Math.max(sm,Math.abs(Math.atan2(c.vx*Math.cos(c.yaw)-c.vz*Math.sin(c.yaw),c.v)))}o.eslalon100=r2(sm*57.3)+'° máx';
 });
 for(const [n,s] of [['p20',.2],['p35',.35]])for(const [e,yaw] of [['subiendo',-Math.PI/2],['bajando',Math.PI/2],['de lado',0]])pista((x)=>(x-CX)*s,()=>{put(CX,CZ,yaw);const x=c.x,z=c.z,y=c.y;let mv=0;for(let i=0;i<20/dt;i++){stepCar(dt);if(i>1/dt)mv=Math.max(mv,c.sp,Math.abs(c.vy))}(o[n]=o[n]||{})[e]=r2(Math.hypot(c.x-x,c.z-z)*1000)+' mm, v máx '+mv.toFixed(4);});
 // arranque en subida: velocidad a los 6 s y en bajada libre
 for(const s of [.2,.3,.4])pista((x)=>(x-CX)*s,()=>{put(CX,CZ,-Math.PI/2);K.KeyW=1;let d=0;for(let i=0;i<6/dt;i++){stepCar(dt);d+=c.v*dt;if(c.x-CX>40){const a=c.x;c.x=CX;c.y-=(a-CX)*s;c.h=c.h.map(h=>h-(a-CX)*s)}}(o.sube=o.sube||{})[s*100+' %']=r2(c.v*3.6)+' km/h a 6 s'});
 keys();return o}

// ruta completa con teclado (teclas a pulsos), frenando antes de las curvas
function ruta(k,main,rev,o={}){setCar(k);const dt=o.dt||1/60,src=roads.find(r=>r[2]===main)[0],half=roads.find(r=>r[2]===main)[1],a=[...src].map(q=>[q.x,q.z]);if(rev)a.reverse();
 const p=[a[0]];for(let i=1;i<a.length;i++){const d=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]),n=Math.max(1,Math.round(d/3));for(let j=1;j<=n;j++)p.push([mix(a[i-1][0],a[i][0],j/n),mix(a[i-1][1],a[i][1],j/n)])}
 for(let e=0;e<3;e++)for(let i=1;i<p.length-1;i++){p[i]=[(p[i-1][0]+2*p[i][0]+p[i+1][0])/4,(p[i-1][1]+2*p[i][1]+p[i+1][1])/4]}
 // derecha de la calzada
 const off=o.off??(main===1?half*.45:1.4),P2=p.map((q,i)=>{const u=p[Math.max(0,i-1)],w=p[Math.min(p.length-1,i+1)],l=Math.hypot(w[0]-u[0],w[1]-u[1])||1;return[q[0]-(w[1]-u[1])/l*off,q[1]+(w[0]-u[0])/l*off]});
 const N=P2.length,vm=new Array(N).fill(o.max||c.m.gears[3]/3.6*.9),len=[0];for(let i=1;i<N;i++)len[i]=len[i-1]+Math.hypot(P2[i][0]-P2[i-1][0],P2[i][1]-P2[i-1][1]);
 for(let i=3;i<N-3;i++){const A=P2[i-3],B1=P2[i],C=P2[i+3],t=Math.abs(wrap(Math.atan2(C[1]-B1[1],C[0]-B1[0])-Math.atan2(B1[1]-A[1],B1[0]-A[0]))),l=(len[i+3]-len[i-3])/2;vm[i]=Math.min(vm[i],Math.sqrt(.5*c.m.mu*G*l/Math.max(t,1e-4)))}
 vm[N-1]=3;for(let i=N-2;i>=0;i--)vm[i]=Math.min(vm[i],Math.sqrt(vm[i+1]**2+2*4*(len[i+1]-len[i])));
 {const i=o.i||0;put(P2[i+1][0],P2[i+1][1],Math.atan2(P2[i+1][0]-P2[i+3][0],P2[i+1][1]-P2[i+3][1]))}
 const r={auto:c.m.name,largo:Math.round(len[N-1])};const vu=[];r.vuelos=vu;let la=0,i=o.i||0,t=0,dev=0,wide=0,top=0,air=0,mxair=0,stuck=0,pwm=0,minv=99,hits=[],h0=0,slow=null,roll=0;
 for(;t<(o.t||600);t+=dt){
  let b=1e9,bi=i;for(let j=Math.max(0,i-5);j<Math.min(N,i+25);j++){const d=(P2[j][0]-c.x)**2+(P2[j][1]-c.z)**2;if(d<b){b=d;bi=j}}i=bi;if(i>=N-3)break;
  const e=Math.sqrt(b);dev=Math.max(dev,e);if(e>half-off)wide+=dt;
  const look=4+c.sp*.42;let j=i;while(j<N-1&&len[j]-len[i]<look)j++;
  const [fx,fz]=fwd(c.yaw),dx=P2[j][0]-c.x,dz=P2[j][1]-c.z,u=-dx*fz+dz*fx,f=dx*fx+dz*fz,want=Math.atan(2*2.4*u/(u*u+f*f)),lock=Math.min(.6,2.4*c.m.mu*G/Math.max(c.v*c.v,1)+c.m.edge*1.05);
  keys();if(want>.004&&c.steer<Math.min(want,lock))K.KeyD=1;else if(want<-.004&&c.steer>Math.max(want,-lock))K.KeyA=1;
  const goal=vm[Math.min(N-1,i+1+Math.round(c.sp*.12/3))];if(c.sp<goal-.3)K.KeyW=1;else if(c.sp>goal+1)K.KeyS=1;
  stepCar(dt);top=Math.max(top,c.sp);mxair=Math.max(mxair,c.air);if(!c.air&&la>.25)vu.push([r2(la)+'s',Math.round(c.x),Math.round(c.z),Math.round(c.sp*3.6)+'km/h'].join(' '));la=c.air;roll=Math.max(roll,Math.abs(c.rol));
  if(c.hits>h0){h0=c.hits;hits.push(Math.round(c.x)+','+Math.round(c.z))}
  if(bad()){r.nan=1;break}if(t>5&&c.sp<1){stuck+=dt;if(stuck>5){r.atascado=[Math.round(c.x),Math.round(c.z),'pend '+r2(c.slope),'i'+i+'/'+N];break}}else stuck=0;if(e>25){r.perdido=[Math.round(c.x),Math.round(c.z)];break}}
 keys();return Object.assign(r,{ok:i>=N-3,t:Math.round(t),media:Math.round(len[i]/t*3.6),tope:Math.round(top*3.6),desvMax:r2(dev),fueraDeCalzada:r2(wide)+' s',vueloMax:r2(mxair),balMax:r2(roll*57.3),golpes:hits})}
const dentro=()=>{for(const o of get0.call(cells,Math.floor(c.x/CS)+','+Math.floor(c.z/CS))||[]){if(o.poly){if(inPoly(c.x,c.z,o.poly))return true;continue}const dx=c.x-o.x,dz=c.z-o.z;if(Math.abs(dx*o.c-dz*o.s)<o.hw&&Math.abs(dx*o.s+dz*o.c)<o.hd)return true}return false};
const VM=[40.4,37,55.5];
// choque contra la hilera de edificios de la calle z=-75 (fachada en z≈-63): ángulo respecto de la fachada
function choque(k,ang,dt=1/60){setCar(k);const a=ang/57.2958,yaw=Math.PI+(Math.PI/2-a);put(-240,-78,yaw);const w=obst.filter(o=>Math.abs(o.z+51)<3&&Math.abs(o.x+230)<60).map(o=>o.z-o.hd);const bl=obst.filter(o=>Math.abs(o.z+51)<3&&Math.abs(o.x+230)<60).sort((a,b)=>Math.abs(a.x+230)-Math.abs(b.x+230))[0],face=ang===90?bl.z-bl.hd:Math.min(...w);
 c.z=face-9;c.x=ang===90?bl.x:-240;c.h=null;stepCar(1e-3);const [fx,fz]=fwd(yaw);c.vx=fx*VM[k];c.vz=fz*VM[k];K.KeyW=1;let hit=-1,mz=-99,after=null,inn=false,xs=[];
 for(let t=0;t<4;t+=dt){stepCar(dt);inn=inn||dentro();mz=Math.max(mz,c.z);if(hit<0&&c.hits){hit=t}if(hit>=0&&!after&&t>hit+.1)after={kmh:r2(c.sp*3.6),giro:r2(wrap(c.yaw-yaw)*57.3)};if(t>3)xs.push([c.x,c.z,c.yaw])}
 const j=ang===90?r2(Math.max(...xs.map(p=>Math.hypot(p[0]-xs[0][0],p[1]-xs[0][1])))*1000)+' mm':undefined,x=c.x,z=c.z;keys();K.KeyS=1;for(let t=0;t<2.5;t+=dt)stepCar(dt);const sal=r2(Math.hypot(c.x-x,c.z-z));keys();
 return{ang,entra:r2(VM[k]*3.6),despues:after,centroMasCercaDeFachada:r2(face-mz),atraviesa:inn,temblor:j,saleEnReversa:sal+' m'}}
function salto(k,kmh,dt=1/60){setCar(k);const x=-200,z=-75,yaw=-Math.PI/2;put(x,z,yaw);const n=props.length,p=addProp('rampa',x+30,z,yaw),v=kmh/3.6;c.vx=v;let air=0,hy=0,j0=null,L=0,mp=0,mr=0,q=null,pit0=0;K.KeyW=0;
 for(let t=0;t<7;t+=dt){keys();if(c.sp<v&&!j0)K.KeyW=1;stepCar(dt);if(c.air){if(!j0)j0=[c.x,c.z,c.pit];air=Math.max(air,c.air);L=Math.hypot(c.x-j0[0],c.z-j0[1])}hy=Math.max(hy,c.y);if(j0&&!c.air){mp=Math.max(mp,Math.abs(c.pit));mr=Math.max(mr,Math.abs(c.rol))}}
 keys();props.splice(n);dropProp(p);return{kmh,vuelo:r2(air)+' s',largo:r2(L)+' m',altura:r2(hy),cabeceoAlCaer:r2(mp*57.3),fin:r2(c.sp*3.6)+' km/h',golpes:c.hits,desvio:r2(c.z-z)}}
// azar: autos lanzados a velocidad máxima por todo el mapa, volante al azar
function azar(n,seed0=1){let s=seed0;const R=()=>{s=(s*16807)%2147483647;return s/2147483647},o={n,dentro:[],mar:[],nan:[],atascado:[],hits:0,vy:0};
 for(let i=0;i<n;i++){const k=i%3;setCar(k);const rd=roads[R()*roads.length|0][0],q=rd[R()*rd.length|0];if(!inWorld(q.x,q.z))continue;put(q.x,q.z,R()*6.283);if(dentro()||noCar(c.x,c.z))continue;const [fx,fz]=fwd(c.yaw);c.vx=fx*VM[k];c.vz=fz*VM[k];const id=[k,Math.round(q.x),Math.round(q.z),r2(c.yaw)].join(' ');let sd=0;
  for(let t=0;t<1440;t++){if(t%60===0)sd=(R()*3|0)-1;keys();K.KeyW=1;if(sd)K[sd>0?'KeyD':'KeyA']=1;stepCar(1/240);if(bad()){o.nan.push(id);break}if(dentro()){o.dentro.push(id);break}if(!inWorld(c.x,c.z)||noCar(c.x,c.z)){o.mar.push(id);break}}
  o.hits+=c.hits;if(bad())continue;let best=0;for(const key of ['KeyS','KeyW','KeyS']){const x=c.x,z=c.z;keys();K[key]=1;for(let t=0;t<180;t++){if(t===90)K.KeyD=1;stepCar(1/60);best=Math.max(best,Math.hypot(c.x-x,c.z-z))}}if(best<1.5)o.atascado.push(id+' -> '+[Math.round(c.x),Math.round(c.z),r2(best),'pend '+r2(c.slope),'rol '+r2(c.rol),'pit '+r2(c.pit),'air '+r2(c.air),'carga '+c.load.map(v=>Math.round(v/100)).join('/'),'topes '+EDGE.map(([u,l])=>{const [fx,fz]=fwd(c.yaw),x=c.x-fz*u+fx*l,z=c.z+fx*u+fz*l;return(!inWorld(x,z)?'M':noCar(x,z)?'E':'')+r2(surf(x,z)+.1-Math.max(c.y+l*Math.sin(c.pit)+u*Math.sin(c.rol),l>0?Math.max(c.h[0],c.h[1]):Math.max(c.h[2],c.h[3])))}).join(',')].join(' '))}
 keys();return o}
// muro liso de 400 m: ángulo de entrada, velocidad justo después, sin otros edificios
function muro(k,ang,dt=1/60){setCar(k);const w={x:CX,z:CZ+20,hw:400,hd:.15,c:1,s:0};window.surf=flat;cells.get=()=>[w];try{const a=ang/57.2958,yaw=Math.PI+(Math.PI/2-a);put(CX,CZ+10,yaw);const [fx,fz]=fwd(yaw);c.vx=fx*VM[k];c.vz=fz*VM[k];K.KeyW=1;let h=-1,v=0,g=0,mz=-99,xs=[],lado=false;
 for(let t=0;t<4;t+=dt){stepCar(dt);if(Math.abs(c.x-CX)>45)c.x=CX;lado=lado||c.z>CZ+20;mz=Math.max(mz,c.z);if(h<0&&c.hits)h=t;if(h>=0&&!v&&t>h+.15){v=c.sp;g=wrap(c.yaw-yaw)}if(t>3)xs.push(c.z)}
 return[ang+'°',r2(VM[k]*3.6)+'→'+r2(v*3.6)+' km/h','gira '+r2(g*57.3)+'°','distancia mín '+r2(CZ+19.85-mz)+' m',lado?'ATRAVIESA':'no atraviesa','temblor '+r2((Math.max(...xs)-Math.min(...xs))*1000)+' mm'].join(', ')}finally{keys();window.surf=S0;cells.get=get0}}
// rampa a paso de hombre, por atrás y de costado; y objetos golpeados
function rampas(k){setCar(k);const o={};const con=(dx,dz,yaw,v,f)=>{const n=props.length,p=addProp('rampa',-170,-75,-Math.PI/2);put(-170+dx,-75+dz,yaw);const r=f(v);keys();props.splice(n);dropProp(p);return r};
 const go=v=>{let mr=0,mp=0,my=0,q=0;for(let t=0;t<9;t+=1/60){keys();if(c.sp<v)K.KeyW=1;stepCar(1/60);mr=Math.max(mr,Math.abs(c.rol));mp=Math.max(mp,Math.abs(c.pit));my=Math.max(my,c.y)}return 'avanza '+r2(Math.hypot(c.x+170,c.z+75))+' m del centro, altura '+r2(my)+', cabeceo '+r2(mp*57.3)+', balanceo '+r2(mr*57.3)+', golpes '+c.hits+', vel '+r2(c.sp*3.6)};
 o.lento=con(-9,0,-Math.PI/2,2,go);o.porAtras=con(12,0,Math.PI/2,12,go);o.costado=con(1,-9,Math.PI,5,go);o.media=con(-12,1.9,-Math.PI/2,12,go);
 for(const t of ['cono','caja','barril']){put(-200,-75,-Math.PI/2);c.vx=20;const n=props.length,p=addProp(t,-190,-75.2,0),v0=c.vx;for(let i=0;i<40;i++){stepCar(1/60);stepProps(1/60)}const v=c.vx;for(let i=0;i<300;i++)stepProps(1/60);o[t]='72 → '+r2(v*3.6)+' km/h, el objeto voló '+r2(Math.hypot(p.x+190,p.z+75.2))+' m';props.splice(n);dropProp(p)}
 return o}
return{rampas,muro,ruta,choque,salto,azar,dentro,M,c,K,cl,r2,wrap,keys,put,pista,st,speed,perf,bad,flat,CX,CZ};
})();
