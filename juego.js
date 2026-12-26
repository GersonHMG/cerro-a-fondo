/* ---------- Sandbox: objetos, vehículos y hora ---------- */
let tt=0;const toast=t=>{$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,2200)};
const KINDS=[['rampa','Rampa'],['cono','Cono'],['caja','Caja'],['barril','Barril'],['barrera','Barrera']],MAXP=150;
const PG={cono:new THREE.ConeGeometry(.3,.85,16).translate(0,.42,0),caja:new THREE.BoxGeometry(1.1,1.1,1.1).translate(0,.55,0),barril:new THREE.CylinderGeometry(.42,.42,1.15,18).translate(0,.57,0),barrera:new THREE.BoxGeometry(3.4,1,.5).translate(0,.45,0)};
const PC={cono:mat(0xd8432b),caja:mat(0xd4d2cd),barril:mat(0x23677a),barrera:mat(0xf0ede6),rampa:mat(0xe0a526,{side:THREE.DoubleSide})},RAD={cono:.35,caja:.7,barril:.5};
function rampGeo(p){ // sigue el terreno para que apoye también en pendiente
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw),v=[],ix=[],N=6,at=(u,w,up)=>{const x=p.x+c*u+s*w,z=p.z-s*u+c*w,y=terrain(x,z);v.push(x,up?y+RAMP.h*(.5-w/RAMP.l)+.03:y-.4,z)};
  for(let i=0;i<=N;i++){const w=RAMP.l*(.5-i/N);for(const [u,up] of [[-1,0],[-1,1],[1,1],[1,0]])at(u*RAMP.w/2,w,up)}
  for(let i=0;i<N;i++)for(let j=0;j<3;j++){const a=i*4+j;ix.push(a,a+4,a+1,a+1,a+4,a+5)}const e=N*4;ix.push(e,e+1,e+2,e,e+2,e+3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ix);const f=g.toNonIndexed();f.computeVertexNormals();return f;
}
function addProp(t,x,z,yaw){
  if(!RAD[t]&&t!=='rampa'&&t!=='barrera')return;if(props.length>=MAXP){toast('Llegaste al máximo de '+MAXP+' objetos');return}
  const p={t,x,z,yaw,x0:x,z0:z,y:0,v:null};
  if(t==='rampa')p.m=add(rampGeo(p),PC[t]);else{p.y=surf(x,z);p.m=add(PG[t],PC[t],x,p.y,z);p.m.rotation.y=yaw}
  if(t==='barrera')p.o=solid(x,z,1.7,.25,yaw);props.push(p);return p;
}
function dropProp(p){S.remove(p.m);if(p.t==='rampa')p.m.geometry.dispose();if(p.o)unsolid(p.o)}
const saveProps=()=>{try{localStorage.setItem('cerro-a-fondo',JSON.stringify(sandbox()))}catch(_){}};
const sandbox=()=>({props:props.map(p=>[p.t,+p.x0.toFixed(1),+p.z0.toFixed(1),+p.yaw.toFixed(2)]),k:car.k,color:car.color,hour});
function place1(t){
  const a=car.on?car.yaw:P.yaw,[fx,fz]=fwd(a),d=car.on?(t==='rampa'?17+Math.abs(car.v)*.9:10+Math.abs(car.v)*.9):t==='rampa'?7:4,x=P.x+fx*d,z=P.z+fz*d;
  if(!inWorld(x,z)||onStair(x,z)){toast('Ahí no cabe');return}addProp(t,x,z,a);saveProps();
}
function undo(){const p=props.pop();if(p){dropProp(p);saveProps()}}
const PM={cono:4,caja:55,barril:70}; // kg: el auto pierde la velocidad que se lleva el objeto
const propWall=(x,z,R0)=>!inWorld(x,z)||(cells.get(Math.floor(x/CS)+','+Math.floor(z/CS))||[]).some(o=>{if(o.poly)return false;const a=x-o.x,b=z-o.z;return Math.abs(a*o.c-b*o.s)<o.hw+R0&&Math.abs(a*o.s+b*o.c)<o.hd+R0});
function stepProps(dt){
  const [fx,fz]=fwd(car.yaw);
  for(const p of props){const R0=RAD[p.t];if(!R0)continue;
    const dx=p.x-car.x,dz=p.z-car.z;
    if(dx*dx+dz*dz<(car.m.hd+1.1)**2&&Math.abs(p.y-car.y)<1.6){
      const f=dx*fx+dz*fz,u=-dx*fz+dz*fx,cu=clamp(u,-car.m.hw,car.m.hw),cf=clamp(f,-car.m.hd,car.m.hd);let a=u-cu,b=f-cf;const l=Math.hypot(a,b),pen=R0-l;
      if(pen>0){if(l>1e-4){a/=l;b/=l}else{a=0;b=Math.sign(car.v)||1}
        const nx=-fz*a+fx*b,nz=fx*a+fz*b,v=p.v||(p.v=[0,0,0,0,0]);if(!propWall(p.x+nx*pen,p.z+nz*pen,R0)){p.x+=nx*pen;p.z+=nz*pen}
        pointVel(cu,cf,fx,fz);const go=(PV[0]-v[0])*nx+(PV[1]-v[2])*nz;
        if(go>.3){SND.bang(p.t,go/14);const J=1.25*go/(soft(cu,cf,nx,nz,fx,fz)+1/PM[p.t]);impulse(-nx*J,-nz*J,cu,cf);
          v[0]+=nx*J/PM[p.t];v[2]+=nz*J/PM[p.t];v[1]=Math.max(v[1],go*.18);v[3]=(rnd()-.5)*8;v[4]=go*.5}}}
    if(!p.v)continue;
    const v=p.v,nx=p.x+v[0]*dt,nz=p.z+v[2]*dt,wall=propWall(nx,nz,R0);
    if(wall){v[0]*=-.4;v[2]*=-.4}else{p.x=nx;p.z=nz}
    v[1]-=14*dt;p.y+=v[1]*dt;const g=surf(p.x,p.z),rest=p.t==='caja'?0:R0*.8;
    if(p.y<=g+rest){p.y=g+rest;v[1]=Math.abs(v[1])>1.5?-v[1]*.3:0;const k=Math.exp(-2.6*dt);v[0]*=k;v[2]*=k;v[3]*=k;v[4]*=k}
    p.m.rotation.y+=v[3]*dt;if(p.t!=='caja')p.m.rotation.x=mix(p.m.rotation.x,Math.PI/2,1-Math.exp(-6*dt));p.m.position.set(p.x,p.y,p.z);
    if(Math.hypot(v[0],v[2])<.15&&v[1]===0)p.v=null;
  }
}
let hour=0; // nombre, horizonte, luz ambiente, color y fuerza del sol, tono ambiente, cielo alto, ventanas encendidas
const HOURS=[['Día',0xc4e0ec,.66,0xfff0d2,.62,0xffffff,0x3f8fce,0],['Atardecer',0xf2b58a,.56,0xffa765,.72,0xffe0cc,0x5d6fae,.4],['Noche',0x22304a,.34,0xa9bfe6,.2,0x9db4e2,0x0b1226,1]];
function setHour(i){hour=i;const [,sky,h,sc,si,hc,alto,n]=HOURS[i];S.background.setHex(sky);S.fog.color.setHex(sky);hemi.intensity=h;hemi.color.setHex(hc);sun.color.setHex(sc);sun.intensity=si;LUZ.uN.value=n;cielo.uA.value.setHex(alto);cielo.uB.value.setHex(sky);cielo.uS.value.setHex(sc);cielo.uD.value.set(-.52,[.72,.12,.6][i],-.44).normalize();beamL.intensity=i===2?2.4:0;if(car.h)poseCar(0);$('v').style.background='#'+sky.toString(16).padStart(6,'0')}
function paintTools(){
  const row=(id,list,cur,fn)=>{const d=$(id);if(!d.children.length)list.forEach((t,i)=>{const b=document.createElement('button');if(id==='paint'){b.style.background='#'+PAINT[i].toString(16).padStart(6,'0');b.setAttribute('aria-label','Color '+(i+1))}else b.textContent=t;b.onclick=()=>{fn(i);paintTools();saveProps();$('v').focus()};d.append(b)});[...d.children].forEach((b,i)=>cur!=null&&b.setAttribute('aria-pressed',i===cur))};
  row('cars',MODELS.map(m=>m.name),car.k,cambia);row('paint',PAINT,car.color,setColor);row('props',KINDS.map((k,i)=>k[1]+' ('+(i+1)+')'),null,i=>place1(KINDS[i][0]));row('hour',HOURS.map(h=>h[0]),hour,setHour);
}
function cambia(i){setCar(i);if(car.m.pint!=null)setColor(car.m.pint);car.h=null;stepCar(.001)}
function setColor(i){car.color=i;body.color.setHex(PAINT[i])}
function loadSandbox(d){
  if(!d)try{d=JSON.parse(localStorage.getItem('cerro-a-fondo')||'null')}catch(_){}
  if(d){if(MODELS[d.k])setCar(d.k);if(PAINT[d.color])setColor(d.color);if(HOURS[d.hour])setHour(d.hour);if(Array.isArray(d.props))for(const p of d.props.slice(0,MAXP))if(Array.isArray(p)&&p.slice(1,4).every(Number.isFinite)&&inWorld(p[1],p[2]))addProp(...p)}
  setHour(hour);paintTools();
}
const tools=()=>{$('tools').hidden=!$('tools').hidden};
function bringCar(){if(lift.ride>=0)return;if(car.on){resetCar();return}putCar(P.x,P.z,P.yaw);stepCar(.001);go('auto')}

/* ---------- Jugador ---------- */
const P={x:16,z:-56,y:0,vy:0,yaw:Math.PI+.22,pitch:.06},K={},joy={x:0,y:0};
const SPOTS={plaza:[16,-56,Math.PI+.22,.06],asc:[0,16,Math.PI,.16],cerro:[30,95,.35,-.12]};
function go(n){if(car.on){car.on=false;stopCar()}if(n==='auto'){const [fx,fz]=fwd(car.yaw);SPOTS.auto=[car.x+fz*(car.m.hw+1.6)-fx*2.2,car.z-fx*(car.m.hw+1.6)-fz*2.2,car.yaw-.75,-.12]}const s=SPOTS[n];lift.ride=-1;[P.x,P.z,P.yaw,P.pitch]=s;push();P.y=ground(P.x,P.z);P.vy=0}
function push(){
  const own={x:car.x,z:car.z,hw:car.m.hw,hd:car.m.hd,c:Math.cos(car.yaw),s:Math.sin(car.yaw)};
  for(const o of [...(cells.get(Math.floor(P.x/CS)+','+Math.floor(P.z/CS))||[]),own]){if(o.poly)continue;
    const dx=P.x-o.x,dz=P.z-o.z,u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,pu=o.hw+.4-Math.abs(u),pv=o.hd+.4-Math.abs(v);
    if(pu>0&&pv>0){let a=0,b=0;if(pu<pv)a=pu*(u<0?-1:1);else b=pv*(v<0?-1:1);P.x+=a*o.c+b*o.s;P.z+=-a*o.s+b*o.c}
  }
}
function tryMove(dx,dz){
  const l=Math.hypot(dx,dz);if(l<1e-6)return;
  const ax=P.x+dx/l*.9,az=P.z+dz/l*.9;
  if(!inWorld(P.x+dx,P.z+dz))return;
  if(!onStair(ax,az)&&!onStair(P.x,P.z)&&!onStep(ax,az)&&!onStep(P.x,P.z)&&(ground(ax,az)-ground(P.x,P.z))/.9>.56)return; // ladera demasiado empinada
  P.x+=dx;P.z+=dz;push();
}
const station=()=>car.on||lift.dir||lift.ride>=0||Math.abs(P.x)>6?-1:P.z>26&&P.z<37?0:P.z>89&&P.z<98?1:-1;
function board(){if(car.on)return leaveCar();const s=station();if(s<0){if(nearCar())enterCar();return}lift.ride=lift.t<.5?(s?1:0):(s?0:1);lift.dir=lift.t<.5?1:-1;P.yaw=0;P.pitch=-.08}
function step(dt){
  if(lift.dir){lift.t=clamp(lift.t+lift.dir*dt/TRIP,0,1);
    if(lift.t===0||lift.t===1){lift.dir=0;if(lift.ride>=0){const up=cars[lift.ride].g.position.z>60;lift.ride=-1;P.x=0;P.z=up?92.5:32;P.y=ground(P.x,P.z);P.yaw=up?Math.PI:0;P.vy=0}}}
  placeCars();if(!CARR.quieto())stepCar(dt);stepProps(dt);CARR.paso(dt);TURNO.paso(dt);
  if(car.on){
    P.x=car.x;P.y=car.y;P.z=car.z;P.yaw=car.yaw;car.idle+=dt;
    const slip=car.v>4?clamp(Math.atan2(-car.vx*Math.cos(car.yaw)+car.vz*Math.sin(car.yaw),car.v),-.7,.7):0,cd=car.yaw+slip*.55-car.cy;car.cy+=Math.atan2(Math.sin(cd),Math.cos(cd))*(1-Math.exp(-5*dt));
    if(car.idle>1.5&&Math.abs(car.v)>2){const k=Math.exp(-3*dt);car.oy=Math.atan2(Math.sin(car.oy),Math.cos(car.oy))*k;car.op*=k}
    return;
  }
  const turn=(K.ArrowLeft?1:0)-(K.ArrowRight?1:0);P.yaw+=turn*1.8*dt;
  if(lift.ride>=0){const c=cars[lift.ride].g.position;P.x=c.x;P.y=c.y;P.z=c.z}
  else{
    let f=(K.KeyW||K.ArrowUp?1:0)-(K.KeyS||K.ArrowDown?1:0)-joy.y,r=(K.KeyD?1:0)-(K.KeyA?1:0)+joy.x;
    const l=Math.hypot(f,r);if(l>1){f/=l;r/=l}
    const v=(K.ShiftLeft||K.ShiftRight?11:5)*dt,s=Math.sin(P.yaw),c=Math.cos(P.yaw);
    tryMove((-s*f+c*r)*v,0);tryMove(0,(-c*f-s*r)*v);
    const g=ground(P.x,P.z);
    if(P.y-g>.6){P.vy-=18*dt;P.y=Math.max(g,P.y+P.vy*dt)}else{P.vy=0;P.y=mix(P.y,g,1-Math.exp(-18*dt))}
  }
}

/* ---------- Plano y textos ---------- */
const M=$('map'),mc=M.getContext('2d'),base=document.createElement('canvas');base.width=440;base.height=330;
const MS=.8,MX=-420;let MZ=-200; // plano con el norte arriba
const mx=x=>(x-MX)*MS,mz=z=>(z-MZ)*MS;
function paintMap(){
  MZ=B?-1480:-200;const x1=B?B.lim[0]:420,z1=B?B.lim[2]:360;base.width=(x1-MX)*MS;base.height=(z1-MZ)*MS;const c=base.getContext('2d');
  const w=Math.floor((x1-MX)/4),h=Math.floor((z1-MZ)/4),t=document.createElement('canvas');t.width=w;t.height=h;const tc=t.getContext('2d'),im=tc.createImageData(w,h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=MX+i*4,z=MZ+j*4,y=terrain(x,z),k=(j*w+i)*4,sea=y<-1,l=sea?0:clamp(236+(terrain(x-6,z-6)-y)*-5,190,250);
    im.data[k]=sea?88:l-14;im.data[k+1]=sea?160:l-4;im.data[k+2]=sea?184:l-42;im.data[k+3]=255}
  tc.putImageData(im,0,0);c.drawImage(t,0,0,w*4*MS,h*4*MS);
  const block=(x,z,w,d,a)=>{c.save();c.translate(mx(x),mz(z));c.rotate(-a);c.fillRect(-w*MS/2,-d*MS/2,w*MS,d*MS);c.restore()};
  c.fillStyle='#c9a98a';for(const h of homes)block(h.x,h.z,h.w,h.d,h.a);
  if(B){for(const b of B.boxes){c.fillStyle=b[7]?'#d8432b':'#c9a98a';block(b[0],b[1],b[2],b[3],b[4])}
    for(const p of B.polys){c.fillStyle=p[1]?'#d8432b':'#b8926f';c.beginPath();for(let i=2;i<p.length;i+=2)c.lineTo(mx(p[i]),mz(p[i+1]));c.fill()}}
  c.strokeStyle='#5f6164';c.lineJoin=c.lineCap='round';for(const [p,w] of roads){c.lineWidth=Math.max(1.6,w*2*MS);c.beginPath();for(const q of p)c.lineTo(mx(q.x),mz(q.z));c.stroke()}
  c.strokeStyle='#d8432b';c.lineWidth=5;c.beginPath();c.moveTo(mx(0),mz(36));c.lineTo(mx(0),mz(90));c.stroke();
}
const VIEW=900/440; // metros por pixel del plano chico
function arrow(c,x,y,k){c.save();c.translate(x,y);c.rotate(-P.yaw);c.scale(k,k);c.fillStyle='#1d1f20';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.moveTo(0,-15);c.lineTo(10,11);c.lineTo(0,5);c.lineTo(-10,11);c.closePath();c.stroke();c.fill();c.restore()}
const dot=(c,x,y,r)=>{c.fillStyle='#23677a';c.strokeStyle='#fff';c.lineWidth=3;c.beginPath();c.arc(x,y,r,0,7);c.stroke();c.fill()};
function place(){
  const h=HITOS.find(h=>Math.hypot(h[1]-P.x,h[2]-P.z)<h[3]);if(h)return h[0];
  if(P.x<400)return onStair(P.x,P.z)?'Escalera':P.z<-84?'Muelle':P.z<8&&Math.abs(P.x)<50?'Plaza':P.z<40?'Plan':P.z<130?'Cerro, primer nivel':P.z<185?'Cerro, segundo nivel':'Cerro, nivel alto';
  const f=B.flag(P.x,P.z);if(f&4)return 'Avenida España';if(f&8)return 'Ruta de los Cerros';if(B.campus.some(r=>inPoly(P.x,P.z,r)))return 'Universidad Santa María';
  let b='',d=1e9;for(const [n,x,z] of B.places){const q=Math.hypot(x-P.x,z-P.z);if(q<d){d=q;b=n}}return b;
}
const ocupado=()=>CARR.on||TURNO.on;
let last='',zone='',frame=0;const WALK=$('keys').textContent;
function hud(){
  mc.fillStyle='#dedbd4';mc.fillRect(0,0,440,330);const k=1/(VIEW*MS),ox=220-mx(P.x)*k,oy=165-mz(P.z)*k;
  mc.drawImage(base,ox,oy,base.width*k,base.height*k);CARR.linea(mc,x=>ox+mx(x)*k,z=>oy+mz(z)*k,7);TURNO.linea(mc,x=>ox+mx(x)*k,z=>oy+mz(z)*k,7);if(!car.on)dot(mc,ox+mx(car.x)*k,oy+mz(car.z)*k,8);arrow(mc,220,165,1);
  if(frame%12===0||!zone)zone=place();const n=lift.ride>=0?'Ascensor':zone;
  const t=n+', '+Math.max(0,Math.round(P.y))+' m de altura'+(car.on?', '+Math.round(car.sp*3.6)+' km/h, '+(car.v<-.4?'reversa':car.gear+'.ª marcha')+(car.air>.1?', en el aire':'')+', pendiente '+Math.round(Math.abs(car.slope)*100)+' %':'');if(t!==last)$('where').textContent=last=t;
  const s=station();const near=s<0&&nearCar();
  $('act').hidden=ocupado()||s<0&&!near&&!car.on;$('act').className=car.on?'drv':'';
  const label=car.on?(car.sp>2?'Frena para bajar':'Bajar del auto (E)'):near?'Subir al auto (E)':s?'Bajar en ascensor (E)':'Subir en ascensor (E)';if($('act').textContent!==label)$('act').textContent=label;
  if($('fix').hidden===car.on){$('fix').hidden=$('ver').hidden=!car.on;$('keys').textContent=car.on?'W acelera, S frena, A y D doblan, Espacio freno de mano, V cámara, H bocina':WALK}
}
function draw(){
  const vis=MENU.camara();CABINA.muestra(!vis&&car.on&&CABINA.dentro());if(vis){cam.position.set(vis[0],vis[1],vis[2]);cam.lookAt(vis[3],vis[4],vis[5])}else if(car.on)carCam();else{cam.position.set(P.x,P.y+1.68,P.z);cam.rotation.set(P.pitch,P.yaw,0)}
  const ex=vis?vis[0]:P.x,ez=vis?vis[2]:P.z,sx=Math.round((vis?vis[3]:P.x)/8)*8,sz=Math.round((vis?vis[5]:P.z)/8)*8;sun.target.position.set(sx,P.y,sz);sun.position.set(sx-110,P.y+150,sz-90);
  if(B&&frame%10===0)B.show(ex,ez);if(B&&B.clock&&frame%600===0)B.clock();frame++;domo.position.copy(cam.position);LUZ.uT.value=performance.now()/1000%3600;R.render(S,cam);hud();
}

const ready=loadBig().catch(e=>{B=null;console.error(e);$('src').textContent='No se pudo cargar la zona de Avenida España. Recarga la página para intentarlo de nuevo.'}).then(()=>{paintMap();fillDest();return B&&CARR.cargar().catch(e=>console.error(e))});

/* ---------- Controles ---------- */
const V=$('v');
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.target.tagName==='SELECT')return;if(!e.repeat&&e.code==='KeyN')SND.toggle();if(!e.repeat&&e.code==='KeyB'){MUS.setVol(MUS.vol?0:.6);toast(MUS.vol?'Música: sí':'Música: no')}if(MENU.tecla(e))return;if(e.code==='Escape'&&!e.repeat&&$('full').hidden)return MENU.pausa();if(e.code==='KeyM'&&!e.repeat)full();if(!$('full').hidden){if(e.code==='Escape')full();return}TURNO.tecla(e);if(!e.repeat&&!ocupado()){const n=/^(?:Digit|Numpad)([1-5])$/.exec(e.code);if(n&&lift.ride<0)place1(KINDS[n[1]-1][0]);if(e.code==='KeyC')tools();if(e.code==='KeyT')bringCar();if(e.code==='KeyZ')undo()}if(e.code==='KeyE'&&!e.repeat&&!ocupado())board();if(car.on&&!e.repeat){if(e.code==='KeyR')vuelve();if(e.code==='KeyV')CABINA.sigue()}if(/^Arrow/.test(e.code)||(e.code==='Space'&&e.target===V))e.preventDefault();K[e.code]=1});
addEventListener('keyup',e=>{K[e.code]=0});addEventListener('blur',()=>{for(const k in K)K[k]=0});
const look=(x,y,s)=>{if(car.on){car.idle=0;car.oy-=x*s;car.op=clamp(car.op-y*s,-.9,.5);return}P.yaw-=x*s;P.pitch=clamp(P.pitch-y*s,-1.45,1.45)};
let drag=null;
V.addEventListener('pointerdown',e=>{V.focus();if(document.pointerLockElement)return;try{V.setPointerCapture(e.pointerId)}catch(_){}drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0}});
V.addEventListener('pointermove',e=>{if(document.pointerLockElement===V)return look(e.movementX,e.movementY,.0022);
  if(!drag||drag.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.d+=Math.abs(x)+Math.abs(y);drag.x=e.clientX;drag.y=e.clientY;look(x,y,-.004)});
V.addEventListener('pointerup',e=>{if(drag&&drag.d<5&&e.pointerType==='mouse'&&!document.pointerLockElement)try{const p=V.requestPointerLock();p&&p.catch&&p.catch(()=>{})}catch(_){}drag=null});
V.addEventListener('pointercancel',()=>drag=null);
const J=$('stick'),knob=J.firstElementChild;
const jm=e=>{const b=J.getBoundingClientRect();let x=(e.clientX-b.left-58)/44,y=(e.clientY-b.top-58)/44;const l=Math.max(1,Math.hypot(x,y));joy.x=x/l;joy.y=y/l;knob.style.transform=`translate(${joy.x*34}px,${joy.y*34}px)`};
J.addEventListener('pointerdown',e=>{J.setPointerCapture(e.pointerId);jm(e)});J.addEventListener('pointermove',e=>{if(J.hasPointerCapture(e.pointerId))jm(e)});
for(const n of['pointerup','pointercancel'])J.addEventListener(n,()=>{joy.x=joy.y=0;knob.style.transform=''});
$('act').onclick=()=>{board();V.focus()};
$('go-auto').onclick=()=>{bringCar();V.focus()};$('snd').onclick=()=>{SND.toggle();V.focus()};SND.label();$('mk').onclick=()=>{tools();V.focus()};$('undo').onclick=()=>{undo();V.focus()};$('wipe').onclick=()=>{while(props.length)dropProp(props.pop());saveProps();V.focus()};
function travel(x,z,lx,lz,pitch){ // a pie o con el auto, a la calle más cercana
  if(car.on){putCar(x,z,lx==null?car.yaw:Math.atan2(x-lx,z-lz));stepCar(.001);return}
  const q=pitch!=null&&inWorld(x,z)?{x,z}:nearestRoad(x,z,0);lift.ride=-1;P.x=q.x;P.z=q.z;P.yaw=lx==null?q.yaw:Math.atan2(q.x-lx,q.z-lz);P.pitch=pitch??.03;P.vy=0;push();P.y=ground(P.x,P.z);zone='';
}
const DEST=[['Plaza','plaza'],['Ascensor','asc'],['Mirador del cerro','cerro']];
function fillDest(){
  if(B){const c=B.campus.reduce((a,q)=>q.length>a.length?q:a),n=c.length/2;let x=0,z=0;for(let i=0;i<c.length;i+=2){x+=c[i]/n;z+=c[i+1]/n}
    const e=roads.filter(r=>r[2]===1).flatMap(r=>r[0]).reduce((a,q)=>Math.hypot(q.x-x,q.z-z)<Math.hypot(a.x-x,a.z-z)?q:a);
    for(const h of HITOS)DEST.push(h[4]||[h[0],h[1],h[2],h[1],h[2]]);const el=Math.hypot(e.x-x,e.z-z),ux=(e.x-x)/el,uz=(e.z-z)/el;let ud=46;while(ud>0&&!inWorld(e.x+ux*(ud+6),e.z+uz*(ud+6)))ud-=5;DEST.push(['Universidad Santa María',e.x+ux*ud,e.z+uz*ud,...(HITOS.usm||[x,z]),.16],['Universidad, dentro del campus',...(()=>{ // el punto del campus con la vista más despejada
      let best=0,o=[x,z];for(const [p,,main] of roads)if(!main)for(const q of p){if(Math.hypot(q.x-x,q.z-z)>190||!inPoly(q.x,q.z,c))continue;const y=ground(q.x,q.z)+1.7;
        for(let a=0;a<16;a++){const dx=Math.cos(a*Math.PI/8),dz=Math.sin(a*Math.PI/8);let d=2;while(d<70&&!camBlocked(q.x+dx*d,y+1,q.z+dz*d))d+=2;let hit=0;for(let e=-3;e<=3;e++)for(let k=d;k<d+50;k+=5)if(camBlocked(q.x+dx*k-dz*e*4,y+4,q.z+dz*k+dx*e*4))hit++;const sc=d<18||d>=70?0:Math.min(d,45)+hit*.6;if(sc>best){best=sc;o=[q.x,q.z,q.x+dx*30,q.z+dz*30,.08]}}}return o})()]);
    for(const [t,k] of [['Cerro Placeres bajo','Placeres Bajo'],['Cerro Barón','Cerro Barón'],['Cerro Esperanza','Cerro Esperanza'],['Recreo','Recreo']]){const q=B.places.find(p=>p[0]===k);if(q)DEST.push([t,q[1],q[2]])}
    const m=roads.filter(r=>r[2]===1).flatMap(r=>r[0]),lo=m.reduce((a,q)=>q.x<a.x?q:a),hi=m.reduce((a,q)=>q.x>a.x?q:a);DEST.push(['Avenida España, inicio en Barón',lo.x,lo.z,lo.x+60,lo.z-90],['Avenida España, final en Viña',hi.x,hi.z,hi.x-90,hi.z-30])}
  if(B){const c=roads.filter(r=>r[2]===2).flatMap(r=>r[0]);if(c.length>9){const t=c.reduce((a,q,i)=>q.y>c[a].y?i:a,0);DEST.splice(3,0,['Ruta de los Cerros, subida',c[3].x,c[3].z,c[7].x,c[7].z],['Ruta de los Cerros, punto alto',c[t].x,c[t].z,c[Math.min(c.length-1,t+4)].x,c[Math.min(c.length-1,t+4)].z])}}
  $('dest').append(...DEST.map((d,i)=>new Option(d[0],i)));
}
$('dest').onchange=e=>{const d=DEST[e.target.value];e.target.value='';if(!d)return;
  if(d.length>2)travel(...d.slice(1));else if(car.on){const s=SPOTS[d[1]];travel(s[0],s[1])}else go(d[1]);zone='';V.focus()};
const big=$('big');
function full(){const f=$('full');f.hidden=!f.hidden;for(const k in K)K[k]=0;if(f.hidden)return V.focus();if(document.pointerLockElement)document.exitPointerLock();
  big.width=base.width;big.height=base.height;const c=big.getContext('2d');c.drawImage(base,0,0);CARR.linea(c,mx,mz,14);TURNO.linea(c,mx,mz,14);dot(c,mx(car.x),mz(car.z),13);arrow(c,mx(P.x),mz(P.z),2);
  c.font='700 34px "Barlow Semi Condensed",sans-serif';c.textAlign='center';c.lineWidth=8;c.strokeStyle='#f3f1ec';c.fillStyle='#1d1f20';
  for(const [t,x,z] of [['Plaza',0,-28],['Avenida España',1290,-690],...(B?B.places.filter(p=>['Cerro Barón','Placeres Bajo','Cerro Esperanza','Recreo'].includes(p[0])):[]),...HITOS.map(h=>h.slice(0,3)),...DEST.filter(d=>d[0]==='Universidad, dentro del campus').map(d=>['Universidad Santa María',d[1],d[2]])]){c.strokeText(t,mx(x),mz(z));c.fillText(t,mx(x),mz(z))}}
$('show').onclick=$('close').onclick=full;
big.onclick=e=>{const b=big.getBoundingClientRect(),k=Math.min(b.width/big.width,b.height/big.height),x=(e.clientX-b.left-(b.width-big.width*k)/2)/k,y=(e.clientY-b.top-(b.height-big.height*k)/2)/k;full();if(ocupado())toast(CARR.on?'En carrera no se puede viajar':'En pleno turno no se puede viajar');else travel(x/MS+MX,y/MS+MZ)};

const vuelve=()=>TURNO.on?TURNO.vuelve():CARR.on?CARR.vuelve():resetCar();
$('fix').onclick=()=>{vuelve();V.focus()};$('ver').onclick=()=>{CABINA.sigue();V.focus()};$('pausa').onclick=()=>MENU.pausa();
function size(){R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/Math.max(1,innerHeight);cam.updateProjectionMatrix()}
addEventListener('resize',size);
// el panel Crear se acomoda entre el título y los botones, midan lo que midan
{const bars=[document.querySelector('header'),document.querySelector('nav')],fit=()=>{const s=document.documentElement.style;s.setProperty('--head',bars[0].getBoundingClientRect().bottom+'px');s.setProperty('--nav',bars[1].offsetHeight+'px')},ro=new ResizeObserver(fit);bars.forEach(b=>ro.observe(b));fit()}
let prev=0;
function loop(t){const dt=Math.min(.05,(t-prev)/1000||0);prev=t;if(!MENU.open)step(dt);SND.update();MUS.update();draw();requestAnimationFrame(loop)}
async function start(d){
  await ready;
  if(d&&inWorld(d.x,d.z)&&Number.isFinite(d.yaw)){P.x=d.x;P.z=d.z;P.yaw=d.yaw}
  const c=d&&d.car;if(c&&inWorld(c.x,c.z)&&Number.isFinite(c.yaw)){car.x=c.x;car.z=c.z;car.yaw=c.yaw}
  loadSandbox(d&&d.box);stepCar(.001);if(c&&c.on)enterCar();
  push();P.y=ground(P.x,P.z);size();placeCars();msg.hidden=true;if(d&&d.box)MENU.cierra();else MENU.abre('inicio');requestAnimationFrame(loop);
}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({...(lift.ride>=0?{x:0,z:32,yaw:0}:{x:P.x,z:P.z,yaw:P.yaw}),car:{x:car.x,z:car.z,yaw:car.yaw,on:car.on},box:sandbox()}));
window.maqueta={CABINA,SND,MUS,CARR,TURNO,MENU,props,place1,undo,setCar,setHour,surf,bringCar,sandbox,travel,nearestRoad,inWorld,terrain,roads,DEST,cam,full,get B(){return B},car,resetCar,P,K,lift,step,draw,go,board,ground,station,camino,homes,R}; // útil para revisar desde la consola
if(hot&&hot.ready)hot.ready(start);else start((hot&&hot.data)||{});
