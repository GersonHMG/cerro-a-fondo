/* ---------- Circuitos: puntos de paso, guía, tiempos y medallas ---------- */
const CARR=(()=>{
  const LLAVE='cerro-a-fondo-tiempos',CADA=36,MED=[['Oro',1,'#e0a526'],['Plata',1.18,'#aeb4b8'],['Bronce',1.45,'#b0713c']]; // CADA: puntos de 4 m entre un paso y otro
  let L=[],R=null,best={};try{best=JSON.parse(localStorage.getItem(LLAVE)||'{}')||{}}catch(_){}
  const reloj=t=>{const d=Math.round(t*10);return Math.floor(d/600)+':'+String(Math.floor(d/10)%60).padStart(2,'0')+','+d%10};
  const cargar=async()=>{const r=await fetch('circuitos.json');if(!r.ok)throw Error('circuitos '+r.status);const todo=(await r.json()).map(c=>{const n=c.p.length/3,q=Array.from({length:n},(_,i)=>({x:c.p[i*3],z:c.p[i*3+1],w:c.p[i*3+2]}));let largo=0;for(let i=1;i<n;i++)largo+=Math.hypot(q[i].x-q[i-1].x,q[i].z-q[i-1].z);return{...c,nombre:c.n,q,n,largo:largo*c.vueltas}});L=todo.filter(c=>!c.paradas);TURNO.usa(todo.filter(c=>c.paradas))};
  const metas=(c,k=car.k)=>MED.map(m=>[m[0],(c.t[k]||c.t[0])*m[1],m[2]]);
  const medalla=(c,t,k=car.k)=>t==null?null:metas(c,k).find(m=>t<=m[1]+.05)||null;
  const mejor=(c,k=car.k)=>best[c.id]&&best[c.id][k]||null;

  /* --- arcos y flechas en la calle --- */
  const cuadros=(()=>{const c=document.createElement('canvas');c.width=256;c.height=32;const g=c.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#1d1f20':'#f6f3ea';g.fillRect(i*16,j*16,16,16)}return new THREE.CanvasTexture(c)})();
  const liso=(k,o)=>new THREE.MeshBasicMaterial({color:k,...o}),amar=liso(0xffc42e),meta=liso(0xffffff,{map:cuadros}),velo=liso(0xffc42e,{transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false});
  const arco=()=>{const g=new THREE.Group(),m=(geo,k)=>{const o=new THREE.Mesh(geo,k);g.add(o);return o},a=m(new THREE.CylinderGeometry(.16,.16,7,8),amar),b=m(new THREE.CylinderGeometry(.16,.16,7,8),amar),t=m(new THREE.BoxGeometry(1,1,.24),amar),v=m(new THREE.PlaneGeometry(1,1),velo);g.visible=false;S.add(g);return{g,a,b,t,v}};
  const A=[arco(),arco()],NF=16,fs=new THREE.Shape();[[-1.1,.9],[0,-.5],[1.1,.9],[1.1,1.7],[0,.35],[-1.1,1.7]].forEach((p,i)=>i?fs.lineTo(...p):fs.moveTo(...p));
  const fl=new THREE.InstancedMesh(new THREE.ShapeGeometry(fs).rotateX(Math.PI/2),liso(0xffc42e,{transparent:true,opacity:.85,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),NF);fl.frustumCulled=false;fl.visible=false;S.add(fl);
  const T=new THREE.Object3D();
  const pt=i=>R.c.cerrado?R.c.q[i%R.c.n]:R.c.q[Math.min(R.c.n-1,i)];
  const rumbo=i=>{const a=pt(Math.max(0,i-1)),b=pt(i+1);return Math.atan2(a.x-b.x,a.z-b.z)};
  function pon(o,k){const vis=k<R.pasos.length;o.g.visible=vis;if(!vis)return;const i=R.pasos[k],p=pt(i),h=p.w+1,fin=k===R.pasos.length-1;o.g.position.set(p.x,surf(p.x,p.z),p.z);o.g.rotation.y=i>=R.N?rumbo(i-2):rumbo(i);
    o.a.position.set(-h,3,0);o.b.position.set(h,3,0);o.t.position.set(0,6.3,0);o.t.scale.set(h*2+.6,fin?1.5:.6,1);o.t.material=fin?meta:amar;o.v.position.set(0,3,0);o.v.scale.set(h*2,6,1);o.v.visible=o===A[0]}
  function flechas(){for(let k=0;k<NF;k++){const i=(Math.floor(R.i/3)+1+k)*3,p=pt(i),b=pt(i+1),y=surf(p.x,p.z);T.position.set(p.x,y+.14,p.z);const l=Math.hypot(b.x-p.x,b.z-p.z)||1;T.rotation.set(Math.atan2(surf(b.x,b.z)-y,l),rumbo(i),0,'YXZ');const s=i<=R.N?1:0;T.scale.set(s,s,s);T.updateMatrix();fl.setMatrixAt(k,T.matrix)}fl.instanceMatrix.needsUpdate=true}

  /* --- carrera --- */
  function correr(id){
    const c=L.find(q=>q.id===id);if(!c)return;TURNO.fin();fin();lift.ride=-1;
    const N=c.cerrado?c.n*c.vueltas:c.n-1,m=Math.max(2,Math.round(N/CADA)),pasos=Array.from({length:m},(_,k)=>Math.round((k+1)*N/m));
    R={c,N,pasos,k:0,i:0,t:0,fase:'cuenta',espera:3.4,cuenta:0,parc:[],rev:0};
    coloca(c.cerrado?0:1);A.forEach((o,j)=>pon(o,j));fl.visible=true;flechas();document.body.classList.add('carrera');$('fix').textContent='Volver al último paso (R)';pinta(true);
  }
  function coloca(i){const p=pt(i),y=rumbo(i);stopCar();Object.assign(car,{x:p.x,z:p.z,yaw:y,h:null});enterCar();stepCar(.001);P.x=car.x;P.z=car.z;P.y=car.y;P.yaw=y}
  function vuelve(){if(!R||R.fase!=='corre')return;const i=R.k?R.pasos[R.k-1]:R.c.cerrado?0:1;coloca(i);R.i=i;flechas()}
  function fin(){if(!R)return;R=null;A.forEach(o=>o.g.visible=false);fl.visible=false;document.body.classList.remove('carrera');$('fix').textContent='Volver a la calle (R)';$('race').hidden=$('cuenta').hidden=true}
  function llega(){
    const c=R.c,t=Math.round(R.t*10)/10,k=car.k,v=mejor(c,k),rec=!v||t<v.t;if(rec){(best[c.id]=best[c.id]||{})[k]={t,p:R.parc.map(x=>+x.toFixed(1))};try{localStorage.setItem(LLAVE,JSON.stringify(best))}catch(_){}}
    const r={c,t,k,antes:v&&v.t,rec,med:medalla(c,t,k)};fin();MENU.resultado(r);
  }
  const quieto=()=>!!R&&R.fase==='cuenta';
  function paso(dt){
    if(!R)return;
    if(R.fase==='cuenta'){R.espera-=dt;const n=Math.ceil(R.espera-.4);if(n!==R.cuenta){R.cuenta=n;$('cuenta').hidden=false;$('cuenta').textContent=n>0?n:'¡Ya!';SND.bang('pito',n>0?.4:1)}if(n<=0){R.fase='corre';R.ya=.8}pinta();return}
    R.t+=dt;if(R.ya>0&&(R.ya-=dt)<=0)$('cuenta').hidden=true;
    const sig=R.pasos[R.k],de=R.k?R.pasos[R.k-1]:0;let b=R.i,bd=1e9;for(let i=de;i<=Math.min(R.N,sig+4);i++){const p=pt(i),d=Math.hypot(p.x-car.x,p.z-car.z);if(d<bd){bd=d;b=i}}
    if(b!==R.i){R.i=b;flechas()}
    const p=pt(sig);if(Math.hypot(p.x-car.x,p.z-car.z)<p.w+4.5){
      R.parc.push(R.t);const v=mejor(R.c),d=v&&v.p&&v.p.length===R.pasos.length?R.t-v.p[R.k]:null;R.k++;if(R.k===R.pasos.length){SND.bang('meta',1);return llega()}
      SND.bang('punto',.6);const vu=R.c.vueltas>1&&Math.floor(sig/R.c.n)>Math.floor(de/R.c.n);if(vu)toast('Última vuelta');else if(d!=null)toast((d<0?'−':'+')+Math.abs(d).toFixed(1).replace('.',',')+' s');
      A.reverse();A.forEach((o,j)=>pon(o,R.k+j))}
    const a=rumbo(R.i)-car.yaw;R.rev=Math.cos(a)<-.35&&car.v>3?R.rev+dt:0;if(R.rev>1.2){toast('Vas en sentido contrario');R.rev=-1.5}
    pinta();
  }
  let ult='';
  function pinta(todo){
    if(!R)return;const c=R.c,vu=c.vueltas>1?'vuelta '+Math.min(c.vueltas,Math.floor((R.k?R.pasos[R.k-1]:0)/c.n)+1)+' de '+c.vueltas+', ':'',m=metas(c).find(q=>R.t<=q[1]),a=reloj(R.t),s=(q=>q[0].toUpperCase()+q.slice(1))(vu+'paso '+R.k+' de '+R.pasos.length);
    if(todo){$('race').hidden=false;$('r-n').textContent=c.nombre}
    if(ult!==a+s){ult=a+s;$('r-t').textContent=a;$('r-p').textContent=s;$('r-m').textContent=m?m[0]+': '+reloj(m[1]):'Sin medalla, ¡termina igual!'}
  }
  function linea(c,fx,fz,w){if(!R)return;c.strokeStyle='#ffc42e';c.lineWidth=w;c.lineJoin=c.lineCap='round';c.beginPath();for(const q of R.c.q)c.lineTo(fx(q.x),fz(q.z));if(R.c.cerrado)c.closePath();c.stroke();const p=pt(R.pasos[R.k]);c.fillStyle='#d8432b';c.strokeStyle='#fff';c.lineWidth=w*.5;c.beginPath();c.arc(fx(p.x),fz(p.z),w*1.4,0,7);c.stroke();c.fill()}
  return{flecha:fl.geometry,cargar,correr,paso,vuelve,fin,quieto,linea,reloj,metas,mejor,medalla,get L(){return L},get on(){return !!R},get R(){return R}};
})();
