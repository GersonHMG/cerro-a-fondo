/* ---------- Micrero 604: pasajeros, pasajes, moral y sal ---------- */
const TURNO=(()=>{
  const LLAVE='cerro-a-fondo-604',ADULTO=450,ESCOLAR=150,FULL=10,SAL=8,DURA=6;
  let L=[],R=null,best={};try{best=JSON.parse(localStorage.getItem(LLAVE)||'{}')||{}}catch(_){}
  const plata=n=>'$'+String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g,'.'),az=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
  const pt=i=>R.c.q[clamp(i,0,R.c.n-1)],rumbo=i=>{const a=pt(i-1),b=pt(i+1);return Math.atan2(a.x-b.x,a.z-b.z)};
  // punto del mundo a `u` metros a la derecha y `l` hacia adelante del punto i de la ruta
  const lado=(i,u,l=0)=>{const p=pt(i),[fx,fz]=fwd(rumbo(i));return{x:p.x-fz*u+fx*l,z:p.z+fx*u+fz*l}};
  const horario=c=>c.largo/11.5+c.paradas.length*11;

  /* --- figuras --- */
  const PIEL=[0xf0c9a4,0xd9a577,0xb87f56,0x8a5a3c],ROPA=[0x2f7d8c,0xd8432b,0xe0a526,0x5b7f3a,0x7a4a86,0xc96f8c,0x3f5f9e],PELO=[0x1c1714,0x3a2417,0x6a4526,0x9a9590];
  const G={cab:new THREE.SphereGeometry(.13,12,10),pelo:new THREE.SphereGeometry(.142,12,8,0,7,0,1.5),tor:new THREE.CylinderGeometry(.15,.19,.58,10),pie:new THREE.BoxGeometry(.13,.78,.15).translate(0,-.39,0),bra:new THREE.BoxGeometry(.09,.55,.1).translate(0,-.25,0),moc:new THREE.BoxGeometry(.28,.38,.16)};
  function persona(est){
    const g=new THREE.Group(),m=(geo,k,x,y,z)=>{const o=new THREE.Mesh(geo,k);o.position.set(x,y,z);g.add(o);return o},ropa=mat(est?0x22304f:elegir(ROPA)),piel=mat(elegir(PIEL)),pan=mat(est?0x8b8f94:elegir([0x2b2e33,0x3b4a63,0x6b5a48]));
    m(G.cab,piel,0,1.55,0);m(G.pelo,mat(elegir(PELO)),0,1.58,.015);m(G.tor,ropa,0,1.08,0);if(est){m(G.moc,mat(elegir([0xd8432b,0xe0a526,0x2f7d8c])),0,1.12,.23);m(new THREE.BoxGeometry(.12,.1,.05),mat(0xffffff),0,1.34,-.13)}
    g.userData={p:[m(G.pie,pan,-.09,.79,0),m(G.pie,pan,.09,.79,0)],b:[m(G.bra,ropa,-.23,1.33,0),m(G.bra,ropa,.23,1.33,0)]};const e=est?.94:.95+Math.random()*.12;g.scale.set(e,e,e);S.add(g);return g}
  const elegir=l=>l[Math.floor(Math.random()*l.length)];
  function camina(g,x,z,dt,v=2.6){ // da un paso hacia el punto; true al llegar
    const dx=x-g.position.x,dz=z-g.position.z,d=Math.hypot(dx,dz),u=g.userData;if(d<.12){for(const o of[...u.p,...u.b])o.rotation.x=0;return true}
    const s=Math.min(d,v*dt);g.position.x+=dx/d*s;g.position.z+=dz/d*s;g.position.y=surf(g.position.x,g.position.z);g.rotation.y=Math.atan2(-dx,-dz);u.f=(u.f||0)+s*4.2;const a=Math.sin(u.f)*.6;u.p[0].rotation.x=a;u.p[1].rotation.x=-a;u.b[0].rotation.x=-a;u.b[1].rotation.x=a;return false}

  /* --- paraderos, guía y sal --- */
  const vid=mat(0x9fc3cc,{transparent:true,opacity:.45,side:THREE.DoubleSide}),gris=mat(0x3a4146),rojo=mat(0xc4261d);
  function paradero(i,nombre){
    const p=pt(i),g=new THREE.Group(),b=(w,h,d,x,y,z,k)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),k);o.position.set(x,y,z);g.add(o);return o},c=lado(i,p.w+2.7,-1);
    b(1.7,.1,4.4,-.2,2.5,0,rojo);for(const z of[-2,2])b(.09,2.5,.09,.5,1.25,z,gris);b(.04,1.5,4,.5,1.45,0,vid);b(.4,.07,2.6,.22,.5,.4,mat(0xb98a55));for(const z of[-.6,1.4])b(.3,.5,.07,.22,.25,z,gris);
    b(.08,2.9,.08,-.7,1.45,-3,gris);for(const s of[0,Math.PI]){const o=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.5),LETRERO(nombre,384,128,'#f4f1e6','#1d1f20'));o.position.set(-.7,2.75,-3+(s?-.05:.05));o.rotation.y=s;g.add(o);const q=new THREE.Mesh(new THREE.PlaneGeometry(.7,.42),LETRERO('604',128,76,'#c4261d','#ffffff'));q.position.set(-.7,3.22,-3+(s?-.05:.05));q.rotation.y=s;g.add(q)}
    g.position.set(c.x,surf(c.x,c.z),c.z);g.rotation.y=rumbo(i);S.add(g);const o=lado(i,p.w+3.2,-1);return{g,o:solid(o.x,o.z,.15,2.1,rumbo(i))}}
  const blanda=k=>new THREE.MeshBasicMaterial({color:k,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
  const zona=new THREE.Mesh(new THREE.BufferGeometry(),blanda(0xffc42e)),punta=new THREE.Mesh(new THREE.ConeGeometry(.9,1.7,4).rotateX(Math.PI),new THREE.MeshBasicMaterial({color:0xffc42e}));zona.visible=punta.visible=false;zona.frustumCulled=false;S.add(zona,punta);
  function marca(){ // pista donde detenerse, pegada a la calle
    const i=R.c.paradas[R.k][1],w=pt(i).w,v=[],ix=[];for(let k=0;k<=6;k++)for(const u of[Math.max(-.2,w-3.4),w-.2]){const q=lado(i,u,-6+k*2);v.push(q.x,surf(q.x,q.z)+.13,q.z)}for(let k=0;k<6;k++){const a=k*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}
    zona.geometry.dispose();zona.geometry=new THREE.BufferGeometry();zona.geometry.setAttribute('position',new THREE.Float32BufferAttribute(v,3));zona.geometry.setIndex(ix);const q=lado(i,w-1.8);punta.position.set(q.x,0,q.z);punta.userData.y=surf(q.x,q.z)+5.6;zona.visible=punta.visible=true}
  const NF=14,fl=new THREE.InstancedMesh(CARR.flecha,blanda(0xffc42e),NF),T=new THREE.Object3D();fl.frustumCulled=false;fl.visible=false;S.add(fl);
  function flechas(){for(let k=0;k<NF;k++){const i=(Math.floor(R.i/3)+2+k)*3,p=pt(i),b=pt(i+1),y=surf(p.x,p.z);T.position.set(p.x,y+.14,p.z);T.rotation.set(Math.atan2(surf(b.x,b.z)-y,Math.hypot(b.x-p.x,b.z-p.z)||1),rumbo(i),0,'YXZ');const s=i<=R.c.paradas[R.k][1]-2?.8:0;T.scale.set(s,s,s);T.updateMatrix();fl.setMatrixAt(k,T.matrix)}fl.instanceMatrix.needsUpdate=true;
    const ve=j=>Math.abs(j-R.i)<90;R.c.paradas.forEach(([,j],k)=>{const v=ve(j);R.par[k].g.visible=v;for(const p of R.esp[k])p.g.visible=v});for(const s of R.sal)s.g.visible=ve(s.i)} // solo se dibuja lo que está cerca
  const montonG=(()=>{const v=[[0,.62],[.16,.56],[.42,.3],[.74,.1],[1,0]].map(p=>new THREE.Vector2(p[0],p[1])).reverse();return new THREE.LatheGeometry(v,18)})(),blanco=mat(0xffffff,{emissive:0x8a8f94});
  function sal(i,u){const q=lado(i,u),g=new THREE.Group();g.add(new THREE.Mesh(montonG,blanco));const f=new THREE.Mesh(new THREE.CylinderGeometry(.2,.24,.62,14),mat(0xbfe0ea)),t=new THREE.Mesh(new THREE.CylinderGeometry(.15,.21,.16,14),mat(0xb9bdc0)),s=new THREE.Group();f.position.y=0;t.position.y=.39;s.add(f,t);for(const a of[0,Math.PI]){const e=new THREE.Mesh(new THREE.PlaneGeometry(.95,.48),LETRERO('SAL',128,64,'#ffffff','#23677a'));e.position.z=a?-.26:.26;e.rotation.y=a;s.add(e)}s.position.y=1.35;g.add(s);g.position.set(q.x,surf(q.x,q.z)+.04,q.z);S.add(g);return{g,s,x:q.x,z:q.z,i}}

  /* --- turno --- */
  function correr(id){
    const c=L.find(q=>q.id===id);if(!c)return;CARR.fin();fin();lift.ride=-1;if(car.k!==6)cambia(6);
    const n=c.paradas.length;R={c,i:0,k:0,t:0,dinero:0,propina:0,moral:80,sube:0,esc:0,full:0,sales:0,boost:0,pas:[],esp:[],sal:[],par:[],anda:[],fase:'ruta',pausa:0,duda:null,perdidos:0};
    for(let k=0;k<n;k++){const [nom,i]=c.paradas[k];R.par.push(paradero(i,nom));
      R.esp.push(k===n-1?[]:Array.from({length:k?az(1,4):4},(_,j)=>{const est=k===0&&j===1||Math.random()<.36,g=persona(est),q=lado(i,pt(i).w+1.5+(j%2)*.7,1.6-j*1.05);g.position.set(q.x,surf(q.x,q.z),q.z);g.rotation.y=rumbo(i)+Math.PI/2+(Math.random()-.5)*.7;return{est,g,baja:Math.min(n-1,k+az(1,5))}}))}
    for(let k=1;k<n;k++){const a=c.paradas[k-1][1],b=c.paradas[k][1];for(let i=a+16;i<b-13;i+=az(34,48)){const w=pt(i).w;R.sal.push(sal(i,(Math.random()*1.2-.35)*Math.max(.6,Math.min(w,6)-1.6)))}}
    coloca(0);fl.visible=true;marca();flechas();document.body.classList.add('carrera');$('fix').textContent='Volver a la ruta (R)';$('turno').hidden=false;$('pase').hidden=true;pinta(true);toast('Detente en la zona amarilla para que suban');
  }
  function coloca(i){const w=pt(i).w,q=lado(i,Math.max(0,w-1.9));stopCar();Object.assign(car,{x:q.x,z:q.z,yaw:rumbo(i),h:null,oy:0,op:0});enterCar();stepCar(.001);P.x=car.x;P.z=car.z;P.y=car.y;P.yaw=car.yaw}
  function vuelve(){if(R&&!R.duda){coloca(R.i);flechas()}}
  function fin(){if(!R)return;for(const p of R.par){S.remove(p.g);unsolid(p.o)}for(const l of R.esp)for(const p of l)S.remove(p.g);for(const p of R.anda)S.remove(p.g);for(const s of R.sal)S.remove(s.g);R=null;car.boost=1;cam.fov=FOV;cam.updateProjectionMatrix();fl.visible=zona.visible=punta.visible=false;document.body.classList.remove('carrera');$('fix').textContent='Volver a la calle (R)';$('turno').hidden=$('pase').hidden=true}
  const FOV=cam.fov;
  function animo(d){R.moral=clamp(R.moral+d,0,100);if(d<0){R.golpe=.5}}
  function cobra(n){R.dinero+=n;SND.bang('punto',.45)}
  function acaba(renuncia){
    const c=R.c,falta=horario(c)-R.t,bono=renuncia?0:Math.max(0,Math.round(falta)*15),total=R.dinero+R.propina+bono,antes=best[c.id],rec=!renuncia&&(antes==null||total>antes);
    if(rec){best[c.id]=total;try{localStorage.setItem(LLAVE,JSON.stringify(best))}catch(_){}}
    const r={c,renuncia,total,pasajes:R.dinero,propina:R.propina,bono,moral:Math.round(R.moral),sube:R.sube,esc:R.esc,full:R.full,sales:R.sales,antes,rec};fin();SND.bang(renuncia?'choque':'meta',renuncia?.4:1);MENU.turno(r)}
  function decide(acepta){ // responde al estudiante que está en la puerta
    if(!R||!R.duda)return;const p=R.duda;R.duda=null;$('pase').hidden=true;if(acepta){R.esc++;animo(4);cobra(ESCOLAR);toast('Pase aceptado: +'+plata(ESCOLAR))}else{R.full++;animo(-FULL);cobra(ADULTO);toast('Pasaje completo: +'+plata(ADULTO)+', moral −'+FULL)}
    aborda(p);R.pausa=.35;pinta()}
  function aborda(p){S.remove(p.g);R.pas.push(p);R.sube++}
  const puerta=(f,u=.5)=>{const [fx,fz]=fwd(car.yaw),a=car.m.hw+u;return{x:car.x-fz*a+fx*f,z:car.z+fx*a+fz*f}};
  const enZona=()=>{const i=R.c.paradas[R.k][1],p=pt(i),[fx,fz]=fwd(rumbo(i)),dx=car.x-p.x,dz=car.z-p.z,l=dx*fx+dz*fz,u=-dx*fz+dz*fx;return Math.abs(l)<8.5&&Math.abs(u)<p.w+2.5&&Math.cos(car.yaw-rumbo(i))>.5};
  function sigue(){R.fase='ruta';R.k++;R.duda=null;$('pase').hidden=true;marca();flechas()}
  function deja(txt){ // se fue sin atender: reclaman los que quedaron abajo y los que no pudieron bajar
    const n=R.esp[R.k].length,b=R.pas.filter(p=>p.baja<=R.k);for(const p of b)p.baja=R.k+1;const d=n*2+b.length*4;R.perdidos+=n;if(d){animo(-d);toast(txt+': moral −'+d)}sigue()}
  function atiende(dt){
    if(R.duda)return;if((R.pausa-=dt)>0)return;
    const ult=R.k===R.c.paradas.length-1,b=R.pas.findIndex(p=>ult||p.baja<=R.k);
    if(b>=0){const p=R.pas.splice(b,1)[0],q=puerta(-2.9,.3),i=R.c.paradas[R.k][1],d=lado(i,pt(i).w+2,-9-Math.random()*5);p.g.position.set(q.x,surf(q.x,q.z),q.z);p.g.visible=true;S.add(p.g);R.anda.push({g:p.g,x:d.x,z:d.z,t:7});const t=R.moral>=75?100:R.moral>=50?50:0;if(t){R.propina+=t;SND.bang('punto',.2)}R.pausa=ult?.28:.5;return}
    if(ult)return acaba(false);
    const l=R.esp[R.k];if(!l.length){SND.bang('cambio',.8);toast('Todos arriba, ¡vamos!');return sigue()}
    const p=l[0],q=puerta(1.68);if(!camina(p.g,q.x,q.z,dt,3.6))return;l.shift();
    if(p.est){R.duda=p;$('pase').hidden=false;SND.bang('pito',.25)}else{cobra(ADULTO);aborda(p);R.pausa=.3}
  }
  function paso(dt){
    if(!R)return;R.t+=dt;
    let b=R.i,bd=1e9;for(let i=Math.max(0,R.i-12);i<=Math.min(R.c.n-1,R.i+20);i++){const p=pt(i),d=Math.hypot(p.x-car.x,p.z-car.z);if(d<bd){bd=d;b=i}}if(b!==R.i){R.i=b;flechas()}
    if(bd>45&&!R.lejos){R.lejos=1;toast('Te saliste del recorrido. R para volver')}else if(bd<20)R.lejos=0;
    R.boost=Math.max(0,R.boost-dt);car.boost=R.boost?1.9:1;const fv=FOV+(R.boost?9:0);if(Math.abs(cam.fov-fv)>.05){cam.fov=mix(cam.fov,fv,1-Math.exp(-5*dt));cam.updateProjectionMatrix()}
    const [fx,fz]=fwd(car.yaw);R.sal=R.sal.filter(s=>{s.s.rotation.y+=dt*2;const dx=s.x-car.x,dz=s.z-car.z;if(Math.abs(-dx*fz+dz*fx)>car.m.hw+.6||Math.abs(dx*fx+dz*fz)>car.m.hd+.6||Math.abs(s.g.position.y-car.y)>3)return true;
      S.remove(s.g);R.boost=DURA;R.sales++;animo(-SAL);SND.bang('punto',1);toast('¡Sal! Más rápido, moral −'+SAL);return false});
    R.anda=R.anda.filter(a=>{a.t-=dt;if(!camina(a.g,a.x,a.z,dt,1.7)&&a.t>0)return true;S.remove(a.g);return false});
    punta.position.y=punta.userData.y+Math.sin(R.t*3)*.35;punta.rotation.y=R.t*1.5;zona.material.opacity=.42+.18*Math.sin(R.t*4);
    const si=R.c.paradas[R.k][1],ult=R.k===R.c.paradas.length-1;
    if(R.fase==='ruta'){if(car.sp<.7&&enZona()){R.fase='paradero';R.pausa=.35;SND.bang('cambio',.6)}else if(!ult&&R.i>si+9)deja('Te saltaste '+R.c.paradas[R.k][0])}
    else{if(!enZona())deja('Dejaste gente en el paradero');else if(car.sp<1.2)atiende(dt)}
    if(!R)return;if(R.moral<=0)return acaba(true);R.golpe=Math.max(0,(R.golpe||0)-dt);pinta();
  }
  let ult='';
  function pinta(todo){
    const c=R.c,[nom,i]=c.paradas[R.k],d=Math.max(0,i-R.i)*4,f=horario(c)-R.t,bj=R.pas.filter(p=>p.baja<=R.k).length,m=Math.round(R.moral),a=[plata(R.dinero+R.propina),R.fase==='ruta'?nom+(d>12?', '+Math.round(d/10)*10+' m':', detente aquí'):nom+', puertas abiertas',R.pas.length+(R.pas.length===1?' pasajero':' pasajeros')+(bj?', '+(bj===1?'baja 1':'bajan '+bj):''),f>0?'Bono por llegar en '+Math.floor(f/60)+':'+String(Math.floor(f%60)).padStart(2,'0'):'Sin bono por horario',m,R.boost?Math.ceil(R.boost):0].join('|');
    if(todo)$('t-n').textContent=c.nombre;if(!todo&&a===ult)return;ult=a;const q=a.split('|');$('t-d').textContent=q[0];$('t-p').textContent=q[1];$('t-g').textContent=q[2];$('t-h').textContent=q[3];$('t-m').textContent='Moral '+m;$('t-b').style.width=m+'%';$('t-b').style.background=m<30?'#ff6a4d':m<60?'#ffc42e':'#7fd08a';$('t-s').hidden=!R.boost;$('t-s').textContent='Sal: '+q[5]+' s';
  }
  function linea(c,fx,fz,w){if(!R)return;c.strokeStyle='#ffc42e';c.lineWidth=w;c.lineJoin=c.lineCap='round';c.beginPath();for(const q of R.c.q)c.lineTo(fx(q.x),fz(q.z));c.stroke();R.c.paradas.forEach(([,i],k)=>{const p=R.c.q[i],s=k===R.k;c.fillStyle=s?'#d8432b':k<R.k?'#8c8f90':'#fff';c.strokeStyle=s?'#fff':'#1d1f20';c.lineWidth=w*.4;c.beginPath();c.arc(fx(p.x),fz(p.z),w*(s?1.5:.9),0,7);c.stroke();c.fill()})}
  function tecla(e){if(!R||!R.duda||e.repeat)return;const n=/^(?:Digit|Numpad)([12])$/.exec(e.code);if(n)decide(n[1]==='1')}
  $('p-si').onclick=()=>{decide(true);$('v').focus()};$('p-no').onclick=()=>{decide(false);$('v').focus()};
  return{correr,paso,vuelve,fin,linea,tecla,decide,plata,horario,mejor:c=>best[c.id],usa(l){L=l},get L(){return L},get on(){return !!R},get R(){return R}};
})();
