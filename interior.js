/* ---------- Primera persona: interior de cada vehículo ---------- */
const CABINA=(()=>{
  const VISTAS=['Desde atrás','Primera persona','Desde el capó'],LLAVE='cerro-a-fondo-vista',M4=new THREE.Euler(0,0,0,'YXZ'),Q=new THREE.Quaternion(),E=new THREE.Vector3();
  // ojo: [lado, alto, adelante]; ws: parabrisas [adelante, alto] abajo y arriba; at: luneta arriba y abajo; cin: borde de ventana; nar: punta del capó
  const auto=(o)=>({ojo:[-.36,1.17,-.14],ws:[[.98,.93],[.34,1.37]],at:[[-1.1,1.36],[-1.55,.96]],cin:.95,nar:[2.02,.75],vol:.185,tela:0x5b5f63,tab:0x2a2d30,...o});
  const D=[auto({ojo:[-.36,1.32,-.12],ws:[[1.0,1.0],[.32,1.54]],at:[[-1.42,1.52],[-1.62,1.02]],cin:1.01,nar:[1.84,.72],tela:0x8a6a4c}),
    auto({ojo:[-.4,1.65,-.02],ws:[[1.04,1.2],[.56,1.88]],at:[[-.44,1.86],[-.48,1.24]],cin:1.22,nar:[1.8,1.1],vol:.2,tela:0x6b5a3f,tab:0x3a3a34}),
    auto({ojo:[-.36,1.05,-.3],ws:[[.94,.78],[.06,1.25]],at:[[-.8,1.23],[-1.3,.9]],cin:.84,nar:[1.9,.48],vol:.17,tela:0x8f2018,tab:0x191b1d}),
    auto({}),auto({tela:0x26282a,taxi:1}),auto({tela:0xb0261c,tab:0x17191b,vol:.165}),
    {ojo:[-.62,1.95,2.36],ws:[[3.56,1.37],[3.0,2.52]],at:[[-3.6,2.5],[-3.66,1.4]],cin:1.4,vol:.25,tela:0x2f5f8c,tab:0x3a3d40,bus:1}];
  const esfera=(()=>{ // reloj con números, para velocidad y vueltas
    return(tope,paso,txt,k=1)=>{const c=document.createElement('canvas');c.width=c.height=192;const g=c.getContext('2d');g.fillStyle='#101214';g.beginPath();g.arc(96,96,95,0,7);g.fill();g.strokeStyle='#c9ccce';g.lineWidth=5;g.stroke();g.fillStyle='#f4f1e6';g.textAlign='center';g.textBaseline='middle';g.font='700 23px "Barlow Semi Condensed",sans-serif';
      for(let v=0;v<=tope;v+=paso/2){const a=Math.PI*(1.25-1.5*v/tope),m=v%paso===0,x=Math.cos(a),y=-Math.sin(a);g.lineWidth=m?5:2.5;g.strokeStyle='#f4f1e6';g.beginPath();g.moveTo(96+x*88,96+y*88);g.lineTo(96+x*(m?74:80),96+y*(m?74:80));g.stroke();if(m)g.fillText(v*k,96+x*56,96+y*56)}
      g.font='700 17px "Barlow Semi Condensed",sans-serif';g.fillStyle='#ffc42e';g.fillText(txt,96,146);return new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c)})}})();
  const liso=k=>new THREE.MeshBasicMaterial({color:k}),luz=(k,q=.16)=>mat(k,{emissive:new THREE.Color(k).multiplyScalar(q)});

  function arma(m,d){
    const g=new THREE.Group(),W=m.hw-.09,[ex,ey,ef]=d.ojo,[[wf,wy],[tf,ty]]=d.ws,[[rf,ry],[lf,ly]]=d.at,tab=luz(d.tab),tela=luz(d.tela),techo=luz(d.bus?0xe4dcc4:0xcfc9bb),pan=luz(d.bus?0xd9cba0:d.tela),neg=luz(0x17191b,.3),cro=luz(0xc9ccce,.2),col=m.pinta||(m.fijo?mat(0xc4261d):body);
    g.position.y=-(m.baja||0);g.visible=false;m.g.add(g);
    const pon=(geo,k,x,y,f,sombra)=>{const o=new THREE.Mesh(geo,k);o.position.set(x,y,-f);o.castShadow=!!sombra;g.add(o);return o},caja=(w,h,l,x,y,f,k,s)=>pon(new THREE.BoxGeometry(w,h,l),k,x,y,f,s);
    // viga entre dos puntos [lado, alto, adelante]
    const viga=(a,b,w,h,k,s=1)=>{const A=new THREE.Vector3(a[0],a[1],-a[2]),B=new THREE.Vector3(b[0],b[1],-b[2]),o=new THREE.Mesh(new THREE.BoxGeometry(w,h,A.distanceTo(B)),k);o.position.copy(A).add(B).multiplyScalar(.5);o.lookAt(B);o.castShadow=!!s;g.add(o);return o};
    const piso=d.bus?.78:ey-.92,am=d.bus?2.1:ef-.42,E2=W*(d.bus?.97:.86); // E2: medio ancho arriba, la cabina se angosta
    caja(W*2,.05,wf-lf,0,piso,(wf+lf)/2,luz(0x222426),1);caja(E2*2+.06,.05,tf-rf+.06,0,ty+.02,(tf+rf)/2,techo,1);
    for(const s of[-1,1]){
      caja(.06,d.cin-piso,wf-lf,s*W,(d.cin+piso)/2,(wf+lf)/2,pan,1);caja(.09,.045,wf-lf,s*(W-.02),d.cin,(wf+lf)/2,tab);
      viga([s*(W-.01),wy,wf],[s*E2,ty,tf],.07,.06,tab);viga([s*E2,ty,tf],[s*E2,ry,rf],.06,.07,techo);viga([s*(W-.01),ly,lf],[s*E2,ry,rf],.1,.08,techo);
      if(!d.bus){viga([s*W,d.cin,am],[s*E2,ty,am+.05],.05,.09,tab);caja(.05,.05,.32,s*(W-.06),d.cin-.17,ef+.28,neg);caja(.03,.03,.13,s*(W-.05),d.cin-.07,ef+.5,cro)}
      const esp=d.bus?[s*(W+.24),1.98,3.1]:[s*(W+.17),d.cin+.08,wf-.32];caja(d.bus?.16:.19,d.bus?.36:.13,.05,...esp,neg);caja(d.bus?.13:.165,d.bus?.32:.105,.01,esp[0],esp[1],esp[2]-.031,liso(0x9fbccb));viga([s*W,esp[1]-.03,esp[2]],esp,.03,.03,neg,0)}
    caja(W*2,.06,.05,0,wy,wf,tab);caja(E2*2,.09,.08,0,ty-.02,tf,techo);caja(W*2,.07,.06,0,ly,lf,techo,1);caja(W*2,ly-piso,.05,0,(ly+piso)/2,lf,pan,1);
    // tablero, visera y relojes
    const lt=d.bus?.5:.42,yt=wy-.02;caja(W*2-.04,.07,lt,0,yt-.03,wf-lt/2,tab);caja(W*2-.04,.34,.06,0,yt-.2,wf-lt+.05,tab);
    const rx=ex,rf2=wf-lt-.0,rel=new THREE.Group(),R1=d.bus?.095:.066;rel.position.set(rx,yt+(d.bus?.17:.015),-(rf2+(d.bus?.1:.01)));rel.rotation.x=d.bus?-.5:-.22;g.add(rel);
    const en=(geo,k,x,y,z)=>{const o=new THREE.Mesh(geo,k);o.position.set(x,y,z);rel.add(o);return o};en(new THREE.BoxGeometry(R1*4.7,R1*2.3,.05),neg,0,0,-.03);en(new THREE.BoxGeometry(R1*4.9,.018,.13),tab,0,R1*1.2,.02);
    const vmax=[180,160,220,180,180,220,120][MODELS.indexOf(m)],rmax=Math.ceil(m.red/1000)+1,ag=[];
    [[esfera(vmax,20*(vmax>160?2:1),'km/h'),-1],[esfera(rmax,1,'x1000'),1]].forEach(([k,s])=>{en(new THREE.CircleGeometry(R1,32),k,s*R1*1.1,0,.001);const a=new THREE.Group(),q=new THREE.Mesh(new THREE.BoxGeometry(R1*.8,R1*.06,.004),liso(0xff5a36));q.position.x=R1*.32;a.add(q);a.position.set(s*R1*1.1,0,.007);rel.add(a);ag.push(a);en(new THREE.CircleGeometry(R1*.13,14),liso(0x33383b),s*R1*1.1,0,.011)});
    // radio, rejillas, guantera y palanca
    const cx=d.bus?.15:0;caja(.27,.09,.02,cx,yt-.13,rf2+.01,neg);const vis=pon(new THREE.PlaneGeometry(.17,.045),LETRERO(d.bus?'604 FM':'88.4 FM',160,44,'#12251b','#7dffb0',{luz:1}),cx,yt-.125,rf2-.003);for(const s of[-1,1]){pon(new THREE.CylinderGeometry(.014,.014,.02,12).rotateX(Math.PI/2),cro,cx+s*.11,yt-.13,rf2-.005);for(let i=0;i<3;i++)caja(.11,.008,.012,cx+s*.075,yt-.045-i*.016,rf2,neg)}
    caja(.36,.012,.01,W-.32,yt-.12,rf2+.015,neg);const pl=viga([ex+.33,piso+.05,ef+.46],[ex+.35,ey-.62,ef+.36],.022,.022,cro,0);pon(new THREE.SphereGeometry(.035,14,10),neg,ex+.35,ey-.6,ef+.36);
    for(const x of d.bus?[-.45,.5]:[-.3,.34])viga([x+.28,wy+.05,wf-.02],[x-.24,wy+.075,wf-.05],.014,.012,neg,0); // plumillas
    for(const x of d.bus?[ex]:[ex,-ex])caja(.32,.016,.1,x,ty-.03,tf-.12,techo);
    if(!d.bus){viga([0,ty-.02,tf-.02],[0,ty-.075,tf-.03],.02,.02,neg,0);caja(.23,.065,.025,0,ty-.095,tf-.04,neg);caja(.21,.05,.004,0,ty-.095,tf-.055,liso(0x9fbccb))}
    else{caja(.62,.16,.03,.1,ty-.12,tf-.12,neg);caja(.58,.13,.004,.1,ty-.12,tf-.137,liso(0x9fbccb))}
    // volante y manos
    const vol=new THREE.Group(),giro=new THREE.Group(),man=new THREE.Group(),r=d.vol;vol.position.set(ex,ey-(d.bus?.47:.35),-(ef+(d.bus?.5:.47)));vol.rotation.x=d.bus?-.85:-.38;g.add(vol);vol.add(giro,man);
    const v=(q,geo,k,x=0,y=0,z=0)=>{const o=new THREE.Mesh(geo,k);o.position.set(x,y,z);q.add(o);return o};v(giro,new THREE.TorusGeometry(r,.0145,10,40),m.tun?luz(0xb0261c):neg);v(giro,new THREE.CylinderGeometry(.05,.055,.035,20).rotateX(Math.PI/2),tab);for(const a of m.tun||m.name==='Ventolera'?[Math.PI/2*3,Math.PI/6,Math.PI*5/6]:[0,Math.PI,Math.PI/2*3]){const o=v(giro,new THREE.BoxGeometry(r,.026,.012),m.tun?cro:neg,Math.cos(a)*r/2,Math.sin(a)*r/2);o.rotation.z=a}
    v(vol,new THREE.CylinderGeometry(.03,.04,.3,12).rotateX(Math.PI/2),neg,0,0,-.17);
    const piel=luz(0xc98f64),manga=luz(d.bus?0x9fb8cf:0x34495c);for(const s of[-1,1]){const a=s>0?.35:Math.PI-.35,x=Math.cos(a)*r,y=Math.sin(a)*r,p=v(man,new THREE.SphereGeometry(.036,14,10),piel,x,y,.012);p.scale.set(.85,1.25,1);const A=new THREE.Vector3(x+s*.005,y-.02,.03),C=new THREE.Vector3(s*(r+.1),y-.36,.38),o=new THREE.Mesh(new THREE.CylinderGeometry(.045,.029,A.distanceTo(C),12).rotateX(-Math.PI/2),manga);o.position.copy(A).add(C).multiplyScalar(.5);o.lookAt(C);man.add(o)}
    // capó
    if(d.nar){const lar=Math.hypot(d.nar[0]-wf,wy-d.nar[1]),h=caja(m.w-.06,.05,lar,0,(wy+d.nar[1])/2+.02,(wf+d.nar[0])/2,col,1);h.rotation.x=-Math.atan2(wy-d.nar[1],d.nar[0]-wf);if(m.name==='Ventolera')for(const s of[-.16,.16])v(h,new THREE.BoxGeometry(.13,.004,lar),mat(0xf0ede6),s,.027,0)}
    const asiento=(x,f,w=.46,alto=ey-.12)=>{caja(w,.14,.46,x,piso+.3,f+.05,tela);const o=caja(w,alto-piso-.32,.12,x,(alto+piso+.32)/2,f-.24,tela);o.rotation.x=.12;caja(w*.5,.14,.08,x,alto+.09,f-.3,tela)};
    const as=[];
    if(!d.bus){asiento(-ex,ef-.02);if(lf<-1){const f=(rf+lf)/2+.3;caja(W*1.8,.14,.45,0,piso+.3,f+.1,tela);caja(W*1.8,.46,.12,0,piso+.6,f-.2,tela)}
      if(d.taxi){caja(.2,.1,.08,.06,yt+.05,rf2+.09,neg);pon(new THREE.PlaneGeometry(.17,.06),LETRERO('$ 450',128,46,'#1c0806','#ff4a2e',{luz:1}),.06,yt+.055,rf2+.049)}
      if(m.tun)for(const s of[0,1])pon(new THREE.CylinderGeometry(.032,.032,.05,18).rotateX(Math.PI/2),neg,-W+.1,wy+.09+s*.075,wf-.2-s*.07),pon(new THREE.CircleGeometry(.027,20),liso(s?0xffc42e:0x7fd0ff),-W+.1,wy+.09+s*.075,wf-.227-s*.07)}
    else{ // salón de la micro: asientos, pasamanos, boletos y flecos
      for(let i=0;i<6;i++){const f=.75-i*.72;for(const s of[-1,1]){if(s>0&&i===5)continue;for(const x of[.42,.82]){caja(.37,.09,.4,s*x,piso+.42,f,tela);const o=caja(.37,.52,.07,s*x,piso+.72,f-.22,tela);o.rotation.x=.1;
        const t=new THREE.Group(),pz=mat(elige2(i*4+(s>0?2:0)+(x>.5?1:0)));t.position.set(s*x,piso+.46,-(f-.03));const w=(geo,k,a,b,c)=>{const q=new THREE.Mesh(geo,k);q.position.set(a,b,c);t.add(q)};w(new THREE.CylinderGeometry(.13,.16,.5,10),pz,0,.28,0);w(new THREE.SphereGeometry(.115,12,10),luz([0xf0c9a4,0xd9a577,0xb87f56][(i+(s>0?1:0))%3]),0,.66,0);w(new THREE.SphereGeometry(.123,12,8,0,7,0,1.5),luz([0x1c1714,0x3a2417,0x6a4526][(i*2+(x>.5?1:0))%3]),0,.69,.015);t.visible=false;g.add(t);as.push([t,pz])}}}
      as.sort((a,b)=>a[0].position.z-b[0].position.z);
      for(const s of[-1,1]){viga([s*.42,ty-.2,1.5],[s*.42,ty-.2,-3.3],.03,.03,cro,0);for(const f of[1.25,-.3,-1.8])viga([s*.3,piso,f],[s*.42,ty-.2,f],.03,.03,cro,0);for(let f=1;f>-3.2;f-=1)caja(.04,ty-.08-d.cin,.06,s*W,(ty+d.cin)/2,f,pan)}
      caja(.05,1.0,.62,ex+.42,piso+.5,1.75,pan);caja(.52,.12,.5,ex,piso+.62,ef-.05,tela);
      caja(.3,.06,.24,ex+.62,yt+.03,wf-.36,cro);for(let i=0;i<3;i++)pon(new THREE.CylinderGeometry(.03,.03,.05,14),luz([0xf0ede6,0xffc42e,0xe88fa0][i],.3),ex+.53+i*.085,yt+.085,wf-.36);
      for(let i=0;i<26;i++){const x=-W+.06+i*(W*2-.12)/25;caja(.05,.09+.03*Math.sin(i*1.3)**2,.008,x,ty-.09,tf+.03,luz(i%2?0xffc42e:0xc4261d,.3))}
      pon(new THREE.PlaneGeometry(.5,.12),LETRERO('PASE ESCOLAR $150',256,60,'#f4f1e6','#c4261d'),.62,yt+.1,wf-.28)}
    const ext=m.g.children.filter(o=>o!==g);m.cabina={g,d,giro,man,ag,as,vmax,rmax,ext};
  }
  const elige2=i=>[0x2f7d8c,0xd8432b,0xe0a526,0x5b7f3a,0x7a4a86,0xc96f8c,0x3f5f9e][i*3%7];
  MODELS.forEach((m,i)=>arma(m,D[i]));

  let vista=0,puesto=null;try{const n=+localStorage.getItem(LLAVE);if(VISTAS[n])vista=n}catch(_){}
  function elige(n){vista=n%VISTAS.length;car.oy=car.op=0;try{localStorage.setItem(LLAVE,vista)}catch(_){}}
  const dentro=()=>vista===1;
  function muestra(si){ // cambia la carrocería por el interior solo cuando hace falta
    const c=si?car.m.cabina:null;if(c!==puesto){if(puesto){puesto.g.visible=false;for(const o of puesto.ext)o.visible=true}puesto=c;if(c){c.g.visible=true;for(const o of c.ext)o.visible=false}}
    if(!c)return;const dial=(a,x)=>a.rotation.z=Math.PI*(1.25-1.5*clamp(x,0,1));
    c.giro.rotation.z=-car.steer*4.2;c.man.rotation.z=clamp(-car.steer*1.1,-.42,.42);dial(c.ag[0],car.sp*3.6/c.vmax);dial(c.ag[1],car.rpm/1000/c.rmax);
    if(c.as.length){const l=TURNO.on?TURNO.R.pas:[];c.as.forEach(([t,k],i)=>{t.visible=i<l.length;if(l[i])k.color.setHex(l[i].est?0x22304f:elige2(i))})}
  }
  function camara(){const o=car.m.cabina.d.ojo;E.set(o[0],o[1]-(car.m.baja||0),-o[2]);car.g.updateMatrixWorld();car.g.localToWorld(E);cam.position.copy(E);cam.quaternion.copy(car.g.quaternion).multiply(Q.setFromEuler(M4.set(car.op-(car.m.cabina.d.bus?.2:.1),car.oy,0)))}
  return{VISTAS,elige,muestra,camara,sigue(){elige(vista+1);toast('Vista: '+VISTAS[vista].toLowerCase())},dentro,get vista(){return vista}};
})();
