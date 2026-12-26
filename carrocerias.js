/* ---------- Sedán, taxi, tuneado y micro: diseños propios, sin marcas ---------- */
// Perfiles en metros vistos de lado: [adelante +, alto]. "talle" angosta la cabina hacia arriba.
const LETRERO=(txt,w,h,fondo,tinta,o={})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=fondo;g.fillRect(0,0,w,h);g.fillStyle=tinta;g.textAlign='center';g.textBaseline='middle';g.font=`700 ${h*.72|0}px "Barlow Semi Condensed","Arial Narrow",sans-serif`;g.fillText(txt,w/2,h*.55,w*.92);const t=new THREE.CanvasTexture(c);return o.luz?new THREE.MeshBasicMaterial({map:t}):mat(0xffffff,{map:t})};
function taller(m,G){
  const pon=(g,M,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,M);o.position.set(x,y,z);o.castShadow=true;G.add(o);return o};
  const talle=(g,y0,k)=>{const p=g.attributes.position;if(p.count)for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)*(1-k*Math.max(0,p.getY(i)-y0)));g.computeVertexNormals();return g};
  const placa=(q,w,b=0)=>new THREE.ExtrudeGeometry(q,{depth:w-b*2,bevelEnabled:b>0,bevelThickness:b,bevelSize:b*.7,bevelOffset:-b*.7,bevelSegments:2,curveSegments:14}).translate(0,0,-w/2+b).rotateY(Math.PI/2);
  const forma=p=>{const q=new THREE.Shape();p.forEach((v,i)=>i?q.lineTo(...v):q.moveTo(...v));q.closePath();return q};
  return{pon,talle,placa,forma,caja:(w,h,d,x,y,f,M)=>pon(new THREE.BoxGeometry(w,h,d),M,x,y,-f), // f: hacia adelante
    arcos(p,ejes,y,r,bajo){const q=new THREE.Shape();p.forEach((v,i)=>i?q.lineTo(...v):q.moveTo(...v));for(const e of ejes){q.lineTo(e+r,bajo);q.lineTo(e+r,y);q.absarc(e,y,r,0,Math.PI,false);q.lineTo(e-r,bajo)}q.closePath();return q}}}
function sedan(m,G){
  const t=taller(m,G),dy=m.baja||0,N=mat(0x1b1d1f),vid=mat(0x24323a),cro=mat(0xc9ccce),pin=m.pinta||body,g=new THREE.Group();G.add(g);g.position.y=-dy;const T=taller(m,g),e=m.wb/2,W=m.w,ry=m.r+dy;
  const baja=T.arcos([[-2.08,.27],[-2.13,.5],[-2.14,.8],[-2.09,.95],[-1.5,.99],[.9,.935],[1.6,.845],[2.0,.735],[2.09,.66],[2.1,.45],[2.05,.24]],[e,-e],ry,.385,.22);
  T.pon(T.placa(baja,W,.045),pin);T.pon(new THREE.BoxGeometry(W-.3,.4,3.6),N,0,.48,0);
  const tal=q=>T.talle(q,.95,.5),cab=T.forma([[-1.6,.94],[-1.14,1.36],[-.88,1.39],[.12,1.395],[.32,1.365],[1.0,.92]]);T.pon(tal(T.placa(cab,W-.08,.02)),pin);
  if(m.techo)T.pon(tal(T.placa(T.forma([[-1.3,1.2],[-1.15,1.375],[-.88,1.41],[.12,1.415],[.34,1.38],[.5,1.27],[.3,1.34],[-1.1,1.33]]),W-.06)),mat(m.techo));
  for(const p of[[[-1.2,.99],[-1.0,1.3],[-.44,1.325],[-.44,.985]],[[-.37,.985],[-.37,1.325],[.12,1.33],[.27,1.3],[.72,.965]]])T.pon(tal(T.placa(T.forma(p),W-.065)),vid);
  T.pon(tal(T.placa(T.forma([[.93,.985],[.38,1.345],[.4,1.36],[.97,.99]]),W-.22)),vid);T.pon(tal(T.placa(T.forma([[-1.52,1.03],[-1.18,1.34],[-1.2,1.355],[-1.56,1.04]]),W-.24)),vid);
  const par=m.tun?pin:N;T.caja(W+.05,.23,.2,0,.42,2.06,par);T.caja(W+.05,.23,.2,0,.43,-2.08,par);for(const s of[-1,1]){T.caja(.03,.07,1.5,s*(W/2+.005),.56,0,N);T.caja(.02,.62,.012,s*(W/2-.002),.66,-.4,N);T.caja(.02,.62,.012,s*(W/2-.002),.66,.78,N);
    for(const f of[-.3,.55])T.caja(.03,.035,.16,s*(W/2+.006),.83,f-.25,m.techo?N:pin);T.caja(.16,.12,.1,s*(W/2+.05),1.02,.74,N);
    T.pon(new THREE.BoxGeometry(.43,.16,.07),mat(0xf4f1e4,{emissive:0x7a745c}),s*.5,.66,-2.09);T.pon(new THREE.BoxGeometry(.13,.15,.16),mat(0xe8862a),s*(W/2-.085),.66,-2.045);T.pon(new THREE.BoxGeometry(.42,.17,.06),m.lamp,s*.56,.77,2.125)}
  T.caja(.54,.12,.05,0,.665,2.1,N);for(let i=-2;i<3;i++)T.caja(.015,.1,.02,i*.1,.665,2.13,cro);T.caja(.52,.012,.02,0,.665,2.13,cro);
  T.caja(1.1,.09,.04,0,.31,2.15,N);T.pon(new THREE.BoxGeometry(.38,.13,.02),m.patente,0,.45,-2.175);T.pon(new THREE.BoxGeometry(.38,.13,.02),m.patente,0,.6,2.2).rotation.y=Math.PI;
  if(m.techo){T.pon(new THREE.BoxGeometry(.34,.12,.02),LETRERO('TAXI',128,44,'#f3f1ec','#c8291c'),0,1.02,-.98).rotation.x=.9;for(const s of[-1,1])T.pon(new THREE.PlaneGeometry(.62,.13),LETRERO('CERRO·88',192,40,'#17191b','#f2b91d'),s*(W/2+.012),.72,-.2).rotation.y=s*Math.PI/2;T.pon(new THREE.CylinderGeometry(.006,.006,.8,5),cro,.45,1.6,-.1).rotation.x=.7}
  if(m.tun){T.caja(W+.06,.1,.5,0,.24,1.94,pin);for(const s of[-1,1]){T.caja(.07,.14,1.62,s*(W/2+.01),.27,0,pin);T.pon(new THREE.BoxGeometry(.24,.1,.04),mat(0xfaf6e2,{emissive:0x6a6450}),s*.55,.4,-2.17)}T.caja(W+.05,.14,.24,0,.28,-2.07,pin);T.caja(1.36,.04,.24,0,1.06,-2.0,pin);for(const s of[-.55,.55])T.caja(.05,.1,.14,s,1.0,-2.0,pin);
    T.pon(new THREE.CylinderGeometry(.055,.055,.22,14).rotateX(Math.PI/2),cro,.5,.27,2.2)}
}
function micro(m,G){
  const T=taller(m,G),W=m.w,R=mat(0xc4261d),C=mat(0xe9cf86),N=mat(0x17191b),V=mat(0x202b32),cro=mat(0xc9ccce),e=m.wb/2,F=m.hd,tal=q=>T.talle(q,1.35,.045);
  T.pon(T.placa(T.arcos([[-F+.02,.42],[-F,1.05],[F-.06,1.05],[F,.9],[F,.42]],[e,-e],m.r,.54,.36),W,.05),C);
  T.pon(tal(T.placa(T.forma([[-F,1.02],[-F+.03,2.5],[-F+.22,2.76],[-F+.7,2.84],[1.9,2.84],[2.55,2.76],[2.95,2.5],[F-.12,1.3],[F,1.02]]),W,.06)),R);
  T.pon(T.placa(T.forma([[1.2,.95],[2.1,1.02],[F+.012,1.04],[F+.012,.78],[2.4,.72]]),W+.012),R); // el rojo baja hacia el frente
  const vs=[-3.55,-2.72,-1.72,-.72,.28];vs.forEach((x,i)=>{const w=i?.92:.7;T.pon(tal(T.placa(T.forma([[x,1.42],[x,2.32],[x+w,2.32],[x+w,1.42]]),W+.02)),V)});
  T.pon(tal(T.placa(T.forma([[2.2,1.4],[2.2,2.32],[2.78,2.32],[3.16,1.4]]),W+.02)),V);
  T.pon(tal(T.placa(T.forma([[F-.14,1.36],[2.98,2.5],[3.02,2.52],[F-.08,1.38]]),W-.14)),V);T.pon(tal(T.placa(T.forma([[-F+.02,1.5],[-F+.03,2.4],[-F-.012,2.4],[-F-.022,1.5]]),W-.3)),V);
  for(const f of[1.68,-2.9]){T.caja(.03,1.9,.8,W/2+.006,1.4,f,N);for(const s of[-.2,.2])T.caja(.03,1.5,.32,W/2+.02,1.5,f+s,V)} // puertas del lado derecho
  for(const s of[-1,1]){T.caja(.1,.36,.2,s*(W/2+.13),1.92,3.02,N);T.caja(.24,.04,.04,s*(W/2+.03),2.14,2.94,N);
    for(const d of[0,.25])T.pon(new THREE.CylinderGeometry(.12,.12,.06,18).rotateX(Math.PI/2),mat(0xfff5d6,{emissive:0x8a8060}),s*(W/2-.24-d),.86,-F-.02);T.pon(new THREE.BoxGeometry(.13,.16,.05),mat(0xe8862a),s*(W/2-.08),.86,-F-.005);
    T.pon(new THREE.BoxGeometry(.18,.4,.05),m.lamp,s*(W/2-.17),1.12,F+.01);T.pon(new THREE.CylinderGeometry(.075,.075,.05,14).rotateX(Math.PI/2),mat(0xfff5d6),s*.72,.55,-F-.03);
    for(const w of[-.12,.12])T.caja(.03,.03,.03,s*.35+w,1.36,F-.1,N)}
  T.caja(1.1,.36,.05,0,.84,F+.005,N);for(let i=0;i<4;i++)T.caja(1.0-.06*i,.03,.04,0,.97-i*.085,F+.03,R);T.caja(W-.1,.13,.1,0,.46,F-.01,R);T.caja(W-.1,.2,.1,0,.5,-F,N);
  T.pon(new THREE.BoxGeometry(.4,.13,.02),m.patente,0,.5,-F-.06);T.caja(1.3,.16,2.6,0,2.9,-1.2,R);T.caja(.8,.1,.7,0,2.88,1.0,R);
  T.pon(new THREE.BoxGeometry(1.7,.24,.03),LETRERO('LOS PLACERES · VIÑA',512,72,'#101214','#f4f1e6',{luz:1}),0,2.36,-3.085).rotation.x=.33;
  T.pon(new THREE.BoxGeometry(.8,.17,.03),LETRERO('PLACERES',192,40,'#101214','#ff8a1e',{luz:1}),-.45,1.56,-3.55).rotation.x=.33;T.pon(new THREE.BoxGeometry(.5,.24,.02),LETRERO('604',96,48,'#f4f1e6','#c4261d'),.55,1.6,-3.53).rotation.x=.33;
}
const RUEDA={ // llantas por fuera de la goma, a los dos lados
  tapa(s,m){const r=m.r;for(const l of[-1,1]){s.add(new THREE.Mesh(new THREE.CylinderGeometry(r*.68,r*.68,.02,24).rotateZ(Math.PI/2).translate(l*(m.an/2+.005),0,0),mat(0xc3c7ca)));for(let i=0;i<9;i++)s.add(new THREE.Mesh(new THREE.BoxGeometry(.012,r*.2,.03).translate(l*(m.an/2+.014),r*.46,0).rotateX(i*Math.PI*2/9),mat(0x3a3e41)))}},
  seis(s,m){const r=m.r;for(const l of[-1,1]){s.add(new THREE.Mesh(new THREE.CylinderGeometry(r*.76,r*.76,.01,28).rotateZ(Math.PI/2).translate(l*(m.an/2+.002),0,0),mat(0x2b2e30)),new THREE.Mesh(new THREE.TorusGeometry(r*.75,.022,8,28).rotateY(Math.PI/2).translate(l*(m.an/2+.006),0,0),mat(0xdfe3e6)));for(let i=0;i<6;i++)s.add(new THREE.Mesh(new THREE.BoxGeometry(.022,r*.74,.058).translate(l*(m.an/2+.014),r*.38,0).rotateX(i*Math.PI/3),mat(0xdfe3e6)))}},
  micro(s,m){const r=m.r;for(const l of[-1,1]){s.add(new THREE.Mesh(new THREE.CylinderGeometry(r*.62,r*.62,.03,24).rotateZ(Math.PI/2).translate(l*(m.an/2+.005),0,0),mat(0xb9bdc0)),new THREE.Mesh(new THREE.CylinderGeometry(r*.24,r*.28,.1,14).rotateZ(Math.PI/2).translate(l*(m.an/2+.03),0,0),mat(0x8b9094)));for(let i=0;i<8;i++)s.add(new THREE.Mesh(new THREE.BoxGeometry(.012,.07,.07).translate(l*(m.an/2+.022),r*.46,0).rotateX(i*Math.PI/4),mat(0x3a3e41)))}}};
