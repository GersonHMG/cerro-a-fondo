/* ---------- Auto: diseño propio, mira hacia -z local ---------- */
// x,z,y: centro del auto a ras de suelo; vx,vz,vy: velocidad del centro de masa; w: giro (+ = izquierda)
// pit,rol: cabeceo (+ = nariz arriba) y balanceo (+ = lado derecho arriba); v: velocidad hacia adelante (solo lectura)
const car={x:34,z:17,yaw:Math.PI/2,v:0,sp:0,steer:0,h:null,y:0,vx:0,vy:0,vz:0,w:0,pit:0,rol:0,pr:0,rr:0,comp:[0,0,0,0],load:[0,0,0,0],spin:[0,0,0,0],
  thr:0,brk:0,gear:1,rpm:0,cut:0,rev:0,slide:0,air:0,jx:0,jz:0,slope:0,hits:0,on:false,brake:false,g:null,wheels:[],oy:0,op:0,idle:9,cy:Math.PI/2,k:0,color:0};
let WB=2.4,TRACK=1.5; // distancia entre ejes, trocha: setCar pone las de cada vehículo
const PAINT=[0x23677a,0xd8432b,0xe0a526,0x3f7a4c,0x7a4a86,0xf0ede6,0xb9ab8e,0x24272a],body=mat(PAINT[0]);
// diseños propios: perfil de carrocería, cabina y techo, más su comportamiento:
// mass kg, front = peso adelante, cg = altura del centro de masa, drive = parte de la tracción adelante (1, .5 o 0),
// mu = agarre, edge = ángulo (rad) donde la goma llega a su máximo, freq/zeta = resorte y amortiguador, bar = barra estabilizadora,
// bump = recorrido hasta el tope, step = escalón que ya cuenta como muro, yawK = inercia de giro por kg,
// torque Nm a peak rpm, red = corte, gears = km/h de cada marcha al corte, aero = freno del aire,
// help = control de estabilidad, tcs = parte del agarre que usa la tracción, counter = contravolante automático
const MODELS=[
  {name:'Quiltro',mass:1150,front:.6,cg:.52,drive:1,mu:1,edge:.15,freq:1.5,zeta:.42,bar:.5,bump:.17,step:.5,yawK:1.5,
   torque:165,peak:4000,red:6200,gears:[45,78,115,156],aero:1.12,help:4.5,tcs:.96,counter:.6,r:.33,w:1.66,hood:1.32,
   b:[[-1.8,.32],[-1.9,.55],[-1.86,.9],[-1.7,1.02],[1.05,1],[1.6,.9],[1.86,.68],[1.88,.32]],c:[[-1.62,1],[-1.42,1.52],[.3,1.54],[.98,.98]],t:[[-1.5,1.5],[-1.42,1.6],[.28,1.62],[.42,1.5]],light:.67},
  {name:'Cerrera',mass:1900,front:.54,cg:.74,drive:.5,mu:.9,edge:.17,freq:1.25,zeta:.4,bar:.9,bump:.24,step:.7,yawK:1.9,
   torque:410,peak:2400,red:4400,gears:[33,60,95,145],aero:2.1,help:4,tcs:.95,counter:.5,r:.44,w:1.76,hood:1.72,
   b:[[-1.95,.5],[-1.95,1.22],[-.55,1.22],[-.55,1.12],[.95,1.2],[1.75,1.12],[1.92,.9],[1.92,.5]],c:[[-.5,1.15],[-.46,1.86],[.55,1.88],[1.02,1.18]],t:[[-.56,1.84],[-.5,1.95],[.52,1.97],[.68,1.84]],light:.9},
  {name:'Ventolera',mass:1300,front:.46,cg:.44,drive:0,mu:1.18,edge:.13,freq:2.1,zeta:.5,bar:.8,bump:.1,step:.4,yawK:1.55,
   torque:380,peak:5000,red:7600,gears:[66,104,146,196],aero:1.25,help:3.4,tcs:.95,counter:.8,r:.34,w:1.74,hood:1.14,
   b:[[-1.92,.26],[-1.98,.62],[-1.9,.9],[-1.2,.9],[.7,.8],[1.7,.6],[1.96,.42],[1.94,.26]],c:[[-1.35,.86],[-.8,1.22],[.0,1.24],[.95,.76]],t:[[-.95,1.18],[-.8,1.27],[0,1.29],[.14,1.18]],light:.52,wing:true},
  // wb/tr: ejes y trocha; hd/hw: medio largo y medio ancho; ip/ir: inercia de cabeceo y balanceo por kg; voz: timbre del motor
  {name:'Vecino',mass:1050,front:.61,cg:.5,drive:1,mu:.96,edge:.15,freq:1.45,zeta:.4,bar:.5,bump:.16,step:.45,yawK:1.6,wb:2.43,tr:1.45,hd:2.12,hw:.84,an:.19,
   torque:140,peak:4200,red:6400,gears:[48,86,128,170],aero:1.05,help:4.5,tcs:.96,counter:.6,r:.31,w:1.68,hood:1.24,b:sedan,rueda:'tapa',light:.6,pint:5,voz:3},
  {name:'Vecino taxi',mass:1130,front:.6,cg:.53,drive:1,mu:.92,edge:.16,freq:1.3,zeta:.36,bar:.4,bump:.17,step:.45,yawK:1.6,wb:2.43,tr:1.45,hd:2.12,hw:.84,an:.19,
   torque:135,peak:3800,red:6000,gears:[44,80,120,158],aero:1.1,help:4.5,tcs:.96,counter:.6,r:.31,w:1.68,hood:1.24,b:sedan,rueda:'tapa',light:.6,techo:0xf2b91d,fijo:1,voz:3},
  {name:'Vecino rasante',mass:1010,front:.6,cg:.41,drive:1,mu:1.12,edge:.13,freq:2.2,zeta:.5,bar:.8,bump:.09,step:.38,yawK:1.55,wb:2.43,tr:1.5,hd:2.14,hw:.86,an:.21,
   torque:225,peak:5200,red:7800,gears:[60,98,140,188],aero:1.12,help:4,tcs:.95,counter:.75,r:.3,w:1.68,hood:1.15,b:sedan,rueda:'seis',baja:.09,tun:1,light:.52,pint:6,voz:4},
  {name:'Micro',mass:5200,front:.42,cg:.88,drive:0,mu:.84,edge:.18,freq:1.3,zeta:.45,bar:1.1,bump:.2,step:.55,yawK:5,ip:4.6,ir:.75,wb:4.1,tr:1.84,hd:3.72,hw:1.1,an:.28,
   torque:620,peak:1700,red:2900,gears:[20,38,64,98],aero:4.2,help:4,tcs:.95,counter:.4,r:.43,w:2.2,hood:2,ojo:2.6,giro:.82,lejos:11.5,b:micro,rueda:'micro',light:.86,fijo:1,voz:5}];
const CASCO=m=>{const c=Math.min(.85,m.hw),a=m.hd-.38,u=m.hw-.38,o=[[0,a,.38],[0,-a,.38],[-u,a,.38],[u,a,.38],[-u,-a,.38],[u,-a,.38]],L=m.hd-c-.1,n=Math.max(1,Math.ceil(L*2/1.3)),k=m.hw-c;for(let i=0;i<=n;i++)for(const s of k>.05?[-k,k]:[0])o.push([s,-L+2*L*i/n,c]);return o};
const BORDE=m=>{const w=m.hw-.05,l=m.hd-.02,o=[];for(const s of[1,-1])o.push([-w,l*s],[0,l*s],[w,l*s]);for(const f of m.hd>3?[-l/2,0,l/2]:[0])o.push([-m.hw,f],[m.hw,f]);return o};
for(const m of MODELS){
  const G=m.g=new THREE.Group();m.wheels=[];
  const prof=(pts,w,M)=>{const q=new THREE.Shape();pts.forEach((p,i)=>i?q.lineTo(...p):q.moveTo(...p));q.closePath();
    const o=new THREE.Mesh(new THREE.ExtrudeGeometry(q,{depth:w,bevelEnabled:false}).translate(0,0,-w/2).rotateY(Math.PI/2),M);o.castShadow=o.receiveShadow=true;G.add(o)};
  const b=(w,h,d,x,y,z,M)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),M);o.position.set(x,y,z);o.castShadow=true;G.add(o)},grey=mat(0xc9c7c2),dark=mat(0x33393c);
  if(typeof m.b==='function'){m.lamp=mat(0x9c2218,{emissive:0x000000});if(m.techo)m.pinta=mat(0x17191b);m.patente=m.techo?LETRERO('CE RO·88',160,52,'#ec5a24','#17191b'):LETRERO('CE RO·'+(m.voz===5?'05':m.tun?'16':'61'),160,52,'#f4f2ec','#17191b');m.b(m,G)}else{
  prof(m.b,m.w,body);prof(m.c,m.w-.2,dark);prof(m.t,m.w-.12,mat(0xe9e6de));
  b(m.w+.04,.16,.14,0,m.b[0][1]+.1,-1.9,grey);b(m.w+.04,.16,.14,0,m.b[0][1]+.1,1.94,grey);
  if(m.name==='Cerrera'){b(1.4,.1,1.2,0,1.2,1.25,dark);for(const u of[-.7,.7])b(.08,.5,.08,u,1.45,.62,grey);b(1.48,.08,.08,0,1.7,.62,grey)}
  if(m.wing){for(const u of[-.6,.6])b(.08,.28,.2,u,1.02,1.7,dark);b(1.66,.07,.42,0,1.18,1.74,body)}
  for(const u of[-.58,.58]){const f=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.1,18).rotateX(Math.PI/2),mat(0xfff5d6,{emissive:0x8a8060}));f.position.set(u,m.light,-1.89);G.add(f)}
  m.lamp=mat(0x9c2218,{emissive:0x000000});for(const u of[-.66,.66])b(.22,.18,.08,u,m.light+.08,1.94,m.lamp)}
  for(const [u,w] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
    const h=new THREE.Group(),t=new THREE.Mesh(new THREE.CylinderGeometry(m.r,m.r,m.an||.24,24).rotateZ(Math.PI/2),mat(0x26282a)),k=new THREE.Mesh(new THREE.BoxGeometry(.26,m.r*1.1,.1),mat(0xd5d3ce));
    t.castShadow=true;const spin=new THREE.Group();spin.add(t);if(m.rueda)RUEDA[m.rueda](spin,m);else spin.add(k);h.add(spin);h.position.set(u*(m.tr||1.5)/2,m.r,w*(m.wb||2.4)/2);G.add(h);m.wheels.push({h,spin,front:w<0})}
  G.visible=false;S.add(G);
}
const beamL=new THREE.SpotLight(0xffedc4,0,75,.62,.55,1.2),beamT=new THREE.Object3D();beamL.target=beamT;S.add(beamL,beamT);
function setCar(k){MODELS.forEach((m,i)=>m.g.visible=i===k);const m=MODELS[k];Object.assign(car,{k,m,g:m.g,wheels:m.wheels,lamp:m.lamp});WB=m.wb||2.4;TRACK=m.tr||1.5;HULL=m.casco;EDGE=m.borde}

const fwd=a=>[-Math.sin(a),-Math.cos(a)];
const noCar=(x,z)=>onStair(x,z)||PLATS.some(p=>x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1);
/* ---------- Física: cuerpo rígido sobre cuatro resortes, 240 pasos por segundo ---------- */
const GRAV=9.81,CORN=[[-1,1],[1,1],[-1,-1],[1,-1]]; // [lado, frente]: adelante izq., adelante der., atrás izq., atrás der.
const grade=(a,c,b)=>{const p=(c-a)/.35,q=(b-c)/.35;return clamp(Math.abs(p-q)<1.2?(p+q)/2:p*q>0?Math.sign(p)*Math.min(Math.abs(p),Math.abs(q)):0,-1.3,1.3)};
const GR=[0,0,0]; // altura y pendientes (x, z) bajo una rueda, promediadas en la huella
function patch(x,z){const c=surf(x,z),a=surf(x-.35,z),b=surf(x+.35,z),d=surf(x,z-.35),e=surf(x,z+.35);GR[0]=(c*2+a+b+d+e)/6+.1;GR[1]=grade(a,c,b);GR[2]=grade(d,c,e)}
const cgOff=()=>WB*(car.m.front-.5); // centro de masa respecto del centro del auto, + = adelante
function stopCar(){Object.assign(car,{v:0,sp:0,vx:0,vy:0,vz:0,w:0,pr:0,rr:0,steer:0,thr:0,brk:0,gear:1,rpm:0,cut:0,rev:0,slide:0,air:0})}
function settle(){ // apoya el auto en el suelo, en reposo sobre sus resortes
  const [fx,fz]=fwd(car.yaw),h=CORN.map(([u,w])=>{patch(car.x-fz*u*TRACK/2+fx*w*WB/2,car.z+fx*u*TRACK/2+fz*w*WB/2);return GR[0]}),s=(h[0]+h[1]-h[2]-h[3])/2/WB;
  Object.assign(car,{h,y:(h[0]+h[1]+h[2]+h[3])/4,pit:Math.atan(s),rol:Math.atan((h[1]+h[3]-h[0]-h[2])/2/TRACK),pr:0,rr:0,vy:(car.vx*fx+car.vz*fz)*s,air:0,comp:[0,0,0,0],slope:s});
}
// velocidad del auto en un punto dado como (derecha u, adelante l)
const PV=[0,0];function pointVel(u,l,fx,fz){const k=l-cgOff();PV[0]=car.vx+car.w*(k*fz+u*fx);PV[1]=car.vz+car.w*(-k*fx+u*fz)}
function impulse(jx,jz,u,l){const [fx,fz]=fwd(car.yaw),m=car.m;car.vx+=jx/m.mass;car.vz+=jz/m.mass;car.w+=(-(l-cgOff())*(-jx*fz+jz*fx)+u*(jx*fx+jz*fz))/(m.mass*m.yawK)}
const soft=(u,l,nx,nz,fx,fz)=>{const r=-(l-cgOff())*(-nx*fz+nz*fx)+u*(nx*fx+nz*fz);return (1+r*r/car.m.yawK)/car.m.mass}; // cuánto cede ese punto a un golpe
function bounce(u,l,nx,nz,fx,fz){ // choque: frena lo que entra al muro, roza lo que va a lo largo
  pointVel(u,l,fx,fz);const vn=PV[0]*nx+PV[1]*nz;if(vn>=0)return 0;
  const tx=-nz,tz=nx,vt=PV[0]*tx+PV[1]*tz,j=-vn*(1+(vn<-2?.16:0))/soft(u,l,nx,nz,fx,fz),t=clamp(-vt/soft(u,l,tx,tz,fx,fz),-.22*j,.22*j);
  impulse(nx*j+tx*t,nz*j+tz*t,u,l);return -vn;
}
let HULL,EDGE;const HULL0=[[0,1.53,.38],[0,-1.53,.38],[-.47,1.53,.38],[.47,1.53,.38],[0,.7,.85],[0,-.7,.85],[-.47,-1.53,.38],[.47,-1.53,.38]];
function carHit(){ // círculos que cubren la carrocería contra los volúmenes del mapa
  let hard=0;
  for(let pass=0,any=true;any&&pass<4;pass++){any=false;
    for(const [u0,l0,R0] of HULL){
      const [fx,fz]=fwd(car.yaw),cx=car.x-fz*u0+fx*l0,cz=car.z+fx*u0+fz*l0;
      for(const o of cells.get(Math.floor(cx/CS)+','+Math.floor(cz/CS))||[]){if(o.poly)continue;
        const dx=cx-o.x,dz=cz-o.z,u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c;let a=u-clamp(u,-o.hw,o.hw),b=v-clamp(v,-o.hd,o.hd),l=Math.hypot(a,b),pen=R0-l;
        if(pen<=1e-5)continue;
        if(l<1e-6){const pu=o.hw-Math.abs(u),pv=o.hd-Math.abs(v);a=b=0;if(pu<pv)a=Math.sign(u)||1;else b=Math.sign(v)||1;pen=Math.min(pu,pv)+R0}else{a/=l;b/=l}
        const nx=a*o.c+b*o.s,nz=-a*o.s+b*o.c;any=true;car.x+=nx*pen;car.z+=nz*pen;
        hard=Math.max(hard,bounce(u0-R0*(-nx*fz+nz*fx),l0-R0*(nx*fx+nz*fz),nx,nz,fx,fz));break}
    }}
  car.bang=Math.max(car.bang||0,hard);if(hard>1.5)car.hits++;
}
const EDGE0=[[-.8,1.9],[0,1.9],[.8,1.9],[-.85,0],[.85,0],[-.8,-1.9],[0,-1.9],[.8,-1.9]];
for(const m of MODELS){m.casco=m.hd?CASCO(m):HULL0;m.borde=m.hd?BORDE(m):EDGE0;m.hd=m.hd||1.92;m.hw=m.hw||.83}
setCar(0);
const barred=(x,z,ref)=>!inWorld(x,z)||!!noCar(x,z)||surf(x,z)+.1-ref>car.m.step;
function carEdge(ox,oz,oa){ // mar, escaleras, andenes y taludes demasiado altos: se comportan como muro
  let back=false,hard=0;const [fx,fz]=fwd(car.yaw),sp=Math.sin(car.pit),sr=Math.sin(car.rol),h=car.h;
  for(const [u,l] of EDGE){
    const x=car.x-fz*u+fx*l,z=car.z+fx*u+fz*l,ref=l?Math.max(car.y+l*sp+u*sr,l>0?Math.max(h[0],h[1]):Math.max(h[2],h[3])):1e9;
    if(!barred(x,z,ref))continue;
    let nx=0,nz=0;for(let i=0;i<16;i++){const c=Math.cos(i*Math.PI/8),s=Math.sin(i*Math.PI/8),k=barred(x+c*.6,z+s*.6,ref)?-1:1;nx+=c*k;nz+=s*k}
    let n=Math.hypot(nx,nz);if(n<.5){nx=car.x-x;nz=car.z-z;n=Math.hypot(nx,nz)} // punto rodeado: empuja hacia el centro del auto
    const hit=bounce(u,l,nx/n,nz/n,fx,fz);if(hit>0){back=true;hard=Math.max(hard,hit)}
  }
  if(back){car.x=ox;car.z=oz;car.yaw=oa}
  car.bang=Math.max(car.bang||0,hard);if(hard>1.5)car.hits++;
}
const tyre=s=>Math.sin(1.4*Math.atan(2.08*s)); // agarre lateral: sube hasta s=1 y luego cae de a poco
const pull=(m,rpm)=>{const a=(rpm-m.peak)/m.peak;return m.torque*Math.max(.3,1-.55*a*a)};
const ratio=(m,g)=>m.red*Math.PI/30*3.6/m.gears[g-1]; // vueltas del motor (rad) por metro
function engine(m,v,q){ // caja automática: devuelve la fuerza en las ruedas a fondo
  const at=g=>Math.max(0,v)*ratio(m,g)*30/Math.PI,n=m.gears.length;
  car.cut=Math.max(0,car.cut-q);
  if(!car.cut&&!car.air){let g=car.gear;
    if(g<n&&at(g)>m.red*(.62+.34*car.thr))g++;else if(g>1&&at(g-1)<m.red*(.4+.38*car.thr))g--;
    if(g!==car.gear){car.gear=g;car.cut=.16}}
  const r=at(car.gear);car.rpm=mix(car.rpm,Math.max(r,m.red*(car.gear===1?.16+.3*car.thr:.16)),1-Math.exp(-14*q));
  if(r>m.red*1.02)return 0;
  return pull(m,Math.max(r,m.red*.42))*ratio(m,car.gear)*.9*(car.cut?.35:1)*(car.boost||1);
}
const W4=[0,1,2,3].map(()=>({}));
function subCar(q,gas,st,hand){
  const m=car.m,M=m.mass,[fx,fz]=fwd(car.yaw),rx=-fz,rz=fx,d=cgOff(),sp=Math.sin(car.pit),cp=Math.cos(car.pit),sr=Math.sin(car.rol),cr=Math.cos(car.rol);
  const vf=car.vx*fx+car.vz*fz,vr=car.vx*rx+car.vz*rz,sv=Math.hypot(vf,vr),om=6.283*m.freq;
  // pedales
  let drive=0,want=0;car.rev=gas<0&&vf<.4?car.rev+q:0;
  if(gas>0){if(vf<-.4)want=1;else drive=gas}else if(gas<0){if(vf>.4||(car.rev<.15&&vf>-.4))want=-gas;else drive=gas}
  if(!car.on)want=1;
  car.thr+=clamp(Math.abs(drive)-car.thr,-9*q,5*q);car.brk+=clamp(want-car.brk,-10*q,7*q);car.brake=want>0||hand;
  // volante: menos ángulo a más velocidad, con contravolante suave al derrapar
  const slip=vf>4?Math.atan2(vr,vf):0,sl=Math.sign(slip)*Math.max(0,Math.abs(slip)-.06),turn=WB*m.mu*GRAV/Math.max(vf*vf,1);
  const lock=Math.min(m.giro||.6,turn+m.edge*(hand?1.5:1.05)),aim=clamp(st*lock+sl*m.counter,-(m.giro||.6)-.02,(m.giro||.6)+.02),fast=mix(3.4,1.7,smooth(5,35,sv))*q*(st?1:1.5);
  car.steer+=clamp(aim-car.steer,-fast,fast);
  // suelo y resortes
  let on=0,Fy=0,Mp=0,Mr=0,Fx=0,Fz=0,Mw=0,over=0,ox=0,oz=0;const vyc=car.vy-d*car.pr*cp;
  for(let i=0;i<4;i++){const [a,b]=CORN[i],u=a*TRACK/2*cr,l=b*WB/2*cp,w=W4[i];
    pointVel(u,l,fx,fz);patch(car.x+rx*u+fx*l,car.z+rz*u+fz*l);w.vx=PV[0];w.vz=PV[1];w.gx=GR[1];w.gz=GR[2];
    car.h[i]=Math.min(GR[0],car.h[i]+(2+1.1*Math.hypot(PV[0],PV[1]))*q); // un canto se trepa, no se salta de golpe
    w.c=car.comp[i]=car.h[i]-(car.y+b*WB/2*sp+a*TRACK/2*sr);w.rate=w.gx*w.vx+w.gz*w.vz-(vyc+b*WB/2*cp*car.pr+a*TRACK/2*cr*car.rr)}
  let hx0=0,hz0=0,cap=0;
  for(let i=0;i<4;i++){const w=W4[i],s=i<2?m.front*M/2:(1-m.front)*M/2,k=s*om*om;
    let f=s*GRAV+k*w.c+2*m.zeta*s*om*clamp(w.rate,-1.6,1.6)+m.bar*k*(w.c-Math.max(car.comp[i^1],-.15));
    if(w.c>m.bump)f+=k*7*(w.c-m.bump)+3*s*om*Math.max(0,w.rate);
    if(w.c<-GRAV/om/om)f=0;
    f=car.load[i]=w.f=clamp(f,0,s*GRAV*7);if(f>0)on++;
    if(w.c-m.bump-.12>over){over=w.c-m.bump-.12;ox=w.gx;oz=w.gz}
    const de=i<2?car.steer:0,hx=fx*Math.cos(de)+rx*Math.sin(de),hz=fz*Math.cos(de)+rz*Math.sin(de),g1=hx*w.gx+hz*w.gz,g2=-hz*w.gx+hx*w.gz;
    w.hx=hx;w.hz=hz;w.L1=Math.hypot(1,g1);w.L2=Math.hypot(1,g2);w.g1=g1;w.g2=g2;w.vl=(w.vx*hx+w.vz*hz)*w.L1;w.vt=(-w.vx*hz+w.vz*hx)*w.L2;
    const N=f*Math.hypot(1,w.gx,w.gz);w.cap=m.mu*N*clamp(1.08-.08*N/(s*GRAV),.72,1.05);
    // el suelo empuja en ángulo recto a la pendiente: de ahí sale la gravedad en subidas, bajadas y peraltes
    w.fx=-f*w.gx;w.fz=-f*w.gz;w.fy=f;hx0+=w.fx;hz0+=w.fz;cap+=w.cap}
  const hold=on>1&&car.thr<.02&&!drive&&sv<.4&&Math.abs(car.w)<.4&&Math.hypot(hx0,hz0)<cap*.9;
  // motor y frenos, rueda por rueda, dentro del círculo de agarre
  const df=m.drive,vd=df===1?(W4[0].vl+W4[1].vl)/2:df===0?(W4[2].vl+W4[3].vl)/2:(W4[0].vl+W4[1].vl+W4[2].vl+W4[3].vl)/4;
  const full=engine(m,vd,q);let force=0;
  if(drive>0)force=full*car.thr;else if(drive<0)force=-Math.min(M*3.6,full)*car.thr*clamp((8+vf)/2,0,1);
  const roll=M*.13+(drive?0:vf>1?.42*m.torque*car.rpm/m.red*ratio(m,car.gear):vf<-.5?M*1.3:0); // rodadura y freno motor
  const F2=W4[0].f+W4[1].f||1,R2=W4[2].f+W4[3].f||1,share=M/4/q;
  for(let i=0;i<4;i++){const w=W4[i],front=i<2;let fl=0,ft=0,spin=w.vl/m.r;
    if(w.f>0&&!hold){
      if(hand&&!front){ // rueda trabada: solo frena contra el deslizamiento
        const s=Math.hypot(w.vl,w.vt)||1,k=Math.min(w.cap*.72,s*share*.5);fl=-w.vl/s*k;ft=-w.vt/s*k;spin=0;
      }else{
        const dr=force*(front?df*w.f/F2:(1-df)*w.f/R2),top=w.cap*(drive>0?m.tcs-(.3*Math.abs(st)+clamp((Math.abs(slip)-.08)*2.5,0,.5))*(1-car.slide):.9);
        fl=clamp(dr,-top,top);if(Math.abs(dr)>top)spin+=Math.sign(dr)*Math.min(14,(Math.abs(dr)/top-1)*18);
        const br=Math.min(car.brk*w.cap*(.95-.12*Math.abs(st)),w.cap*.95)+roll*((front?df:1-df)*.4+.05);
        fl-=Math.sign(w.vl)*Math.min(br,Math.abs(w.vl)*share*.7);fl=clamp(fl,-w.cap*.97,w.cap*.97);
        const top2=Math.abs(w.vt)*share*.6,al=Math.atan2(w.vt,Math.max(Math.abs(w.vl),3))/m.edge;
        ft=-clamp(tyre(al)*w.cap*Math.sqrt(1-(fl/w.cap)**2),-top2,top2);
      }}
    else if(hold)spin=0;
    car.spin[i]=spin;
    w.fx+=fl*w.hx/w.L1-ft*w.hz/w.L2;w.fz+=fl*w.hz/w.L1+ft*w.hx/w.L2;w.fy+=fl*w.g1/w.L1+ft*w.g2/w.L2;
    if(hold)w.fx=w.fz=0;
    const [a,b]=CORN[i],u=a*TRACK/2*cr,l=b*WB/2*cp-d,lon=w.fx*fx+w.fz*fz,lat=w.fx*rx+w.fz*rz;
    Fx+=w.fx;Fz+=w.fz;Fy+=w.fy;Mp+=w.fy*(l+m.cg*sp)+lon*m.cg;Mr+=w.fy*(u+m.cg*sr)+lat*m.cg;Mw+=-l*lat+u*lon}
  const drag=m.aero*Math.hypot(car.vx,car.vz);Fx-=drag*car.vx;Fz-=drag*car.vz;
  car.vx+=Fx/M*q;car.vz+=Fz/M*q;car.vy+=(Fy/M-GRAV)*q;car.w+=Mw/(M*m.yawK)*q;car.pr+=Mp/(M*(m.ip||1.55))*q;car.rr+=Mr/(M*(m.ir||.42))*q;
  if(hold)car.vx=car.vz=car.w=0;
  // ayudas: estabilidad en el suelo, nariz y nivel en el aire
  if(on){
    car.slide=hand&&sv>4?1:Math.max(0,car.slide-q*(Math.abs(slip)>.25&&gas>0&&st?.2:1.1));
    const lim=m.mu*GRAV/Math.max(sv,2),ref=-clamp(vf*Math.tan(st*Math.min(m.giro||.6,turn))/WB+sl*.8,-lim,lim),ex=car.w-ref;
    if(Math.abs(car.w)>Math.abs(ref)||car.w*ref<0)car.w-=ex*Math.min(1,m.help*(1-.85*car.slide)*q);
    if(Math.abs(slip)>.6&&car.w*slip>0)car.w*=1-Math.min(1,7*(Math.abs(slip)-.6)/.3*q); // tope al trompo
  }else{
    const tp=clamp(Math.atan2(car.vy,Math.max(sv,4))*Math.sign(vf||1),-.5,.4);
    car.pr+=((tp-car.pit)*3-car.pr*2)*q;car.rr+=(-car.rol*5-car.rr*2.5)*q;car.w+=(-st*.7-car.w)*1.2*q;
  }
  // avanza
  const x0=car.x,z0=car.z,a0=car.yaw;
  car.x+=(car.vx-car.w*d*fz)*q;car.z+=(car.vz+car.w*d*fx)*q;car.yaw+=car.w*q;car.y+=(car.vy-d*car.pr*cp)*q;
  car.pit+=car.pr*q;car.rol+=car.rr*q;
  for(const [p,r,k] of [['pit','pr',.85],['rol','rr',.7]])if(Math.abs(car[p])>k){car[p]=Math.sign(car[p])*k;if(car[r]*car[p]>0)car[r]=0}
  if(over>0){ // suspensión a tope: el chasis golpea el suelo y pierde lo que iba contra él
    car.y+=over*.5;const n=Math.hypot(ox,1,oz),vn=(car.vy-car.vx*ox-car.vz*oz)/n;if(vn<0){car.land=Math.max(car.land||0,-vn);car.vy-=vn/n;car.vx+=vn*ox/n;car.vz+=vn*oz/n;car.pr*=.9;car.rr*=.9}}
  carHit();carEdge(x0,z0,a0);
  if(on){if(car.air>.5&&car.on){const L=Math.hypot(car.x-car.jx,car.z-car.jz);if(L>3)toast('Salto de '+Math.round(L)+' m, '+car.air.toFixed(1).replace('.',',')+' s')}car.air=0;
    car.slope=mix(car.slope,(car.h[0]+car.h[1]-car.h[2]-car.h[3])/2/WB,1-Math.exp(-12*q))}
  else{if(!car.air){car.jx=car.x;car.jz=car.z}car.air+=q;car.slope*=1-2*q}
}
function stepCar(dt){
  const on=car.on,gas=on?clamp((K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-joy.y,-1,1):0,
    st=on?clamp((K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+joy.x,-1,1):0,hand=!on||!!K.Space,n=Math.max(1,Math.ceil(dt*240-1e-6));
  if(!car.h)settle();
  for(let i=0;i<n;i++)subCar(dt/n,Math.abs(gas)<.08?0:gas,st,hand);
  const [fx,fz]=fwd(car.yaw);car.v=car.vx*fx+car.vz*fz;car.sp=Math.hypot(car.vx,car.vz);
  car.stuck=on&&Math.abs(gas)>.5&&car.sp<.35?(car.stuck||0)+dt:0;if(car.stuck>2.5&&car.stuck-dt<=2.5)toast('¿Atascado? Pulsa R para volver a la calle');
  poseCar(dt);
}
const bq=new THREE.Euler(0,0,0,'YXZ');
function poseCar(dt){
  const m=car.m,[fx,fz]=fwd(car.yaw),droop=GRAV/(6.283*m.freq)**2;
  car.g.position.set(car.x,car.y,car.z);car.g.quaternion.setFromEuler(bq.set(car.pit,car.yaw,car.rol));car.g.updateMatrixWorld();
  car.wheels.forEach((w,i)=>{w.spin.rotation.x-=car.spin[i]*dt;w.h.position.y=m.r+clamp(car.comp[i],-droop,m.bump+.05);if(w.front)w.h.rotation.y=-car.steer});
  car.lamp.emissive.setHex(car.on&&car.brake?0xd02818:hour===2?0x5a120c:0);
  if(hour===2){beamL.position.set(car.x+fx*m.hd,car.y+1,car.z+fz*m.hd);beamT.position.set(car.x+fx*22,car.y+Math.tan(car.pit)*22-.6,car.z+fz*22);beamT.updateMatrixWorld()}
}
function nearestRoad(x,z,yaw){
  let best=1e9,to;for(const [p,w] of roads)for(let i=1;i<p.length;i++){const q=p[i],d=(q.x-x)**2+(q.z-z)**2;if(d<best&&inWorld(q.x,q.z)){best=d;to=[p[i-1],q,w]}}
  const [a,b,w]=to;let y=Math.atan2(a.x-b.x,a.z-b.z);if(Math.cos(y-yaw)<0)y+=Math.PI;return {x:b.x,z:b.z,yaw:y,w};
}
function putCar(x,z,yaw=car.yaw){const q=nearestRoad(x,z,yaw);stopCar();Object.assign(car,{x:q.x,z:q.z,yaw:q.yaw,h:null,cy:q.yaw,oy:0,op:0})}
const resetCar=()=>putCar(car.x,car.z);
const nearCar=()=>!car.on&&lift.ride<0&&Math.hypot(P.x-car.x,P.z-car.z)<car.m.hd+1.5&&Math.abs(P.y-car.y)<2;
function enterCar(){car.on=true;car.cy=car.yaw;car.oy=car.op=0;car.idle=9}
function leaveCar(){
  if(car.sp>2)return;
  const [fx,fz]=fwd(car.yaw);car.on=false;stopCar();P.yaw=car.yaw;P.pitch=0;P.vy=0;
  for(const [u,w] of [[-car.m.hw-.77,0],[car.m.hw+.77,0],[0,-car.m.hd-.8],[0,car.m.hd+.8]]){const x=P.x=car.x-fz*u+fx*w,z=P.z=car.z+fx*u+fz*w;push();if(Math.hypot(P.x-x,P.z-z)<.05&&Math.abs(ground(x,z)-car.y)<1.4)break}
  P.y=ground(P.x,P.z);
}
const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c};
const camBlocked=(x,y,z)=>ground(x,z)>y-.35||(cells.get(Math.floor(x/CS)+','+Math.floor(z/CS))||[]).some(o=>{if(o.poly)return inPoly(x,z,o.poly);if(Math.min(o.hw,o.hd)<.8)return false;const dx=x-o.x,dz=z-o.z;return Math.abs(dx*o.c-dz*o.s)<o.hw+.3&&Math.abs(dx*o.s+dz*o.c)<o.hd+.3});
let camD=7;
function carCam(){
  if(CABINA.dentro())return CABINA.camara();
  if(CABINA.vista===2){const p=car.g.localToWorld(new THREE.Vector3(0,car.m.hood,-(car.m.ojo||1.05)));cam.position.copy(p);cam.rotation.set(car.pit*.8-.06+car.op,car.yaw+car.oy,car.rol*.5);return}
  const a=car.cy+car.oy,e=clamp(.27-car.op,.04,1.2),px=car.x,py=car.y+(car.m.lejos?2:1.25),D=car.m.lejos||7,pz=car.z,sx=Math.sin(a)*Math.cos(e),sy=Math.sin(e)-car.slope*.6*Math.cos(car.oy),sz=Math.cos(a)*Math.cos(e);
  let d=1.5;while(d<D&&!camBlocked(px+sx*(d+.25),py+sy*(d+.25),pz+sz*(d+.25)))d+=.25;
  camD=d<camD?d:mix(camD,d,.06);
  cam.position.set(px+sx*camD,py+sy*camD,pz+sz*camD);cam.lookAt(px,py+.35,pz);
}

