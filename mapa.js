const $=i=>document.getElementById(i), msg=$('msg');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,t)=>a+(b-a)*t;
const smooth=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};
let seed=71; const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};

/* ---------- Trazado: 1 unidad = 1 metro, +z sube al cerro ---------- */
const LIM={x:290,z0:-146,z1:244};
const PROFILE=[[40,0],[85,27],[115,28.5],[145,44],[172,45],[205,61],[225,62.5],[260,80],[340,125]];
const CAMINO=[[-275,20,0],[-240,42,4],[-180,58,12],[-120,74,21.2],[-75,93,27],[0,100,28],[80,100,28],[160,105,29],[230,110,30],[262,124,33.6],[262,145,35.8],[225,158,39.6],[150,160,44],[50,158,44],[-60,158,45],[-150,155,47.5],[-190,160,50.5],[-215,180,53.5],[-195,203,56],[-140,212,59.3],[-40,212,62],[80,212,62],[170,211,62],[280,214,63.5],[340,214,63.5],[401,214,63.5]];
const RAMAL=[[196,107,29.5],[235,103,29.4],[290,100,29],[345,100,28.6],[401,100,28.5]]; // sale del camino hacia los cerros del este
const STAIRS=[{x:14,z0:36,z1:91,y0:0,y1:28},{x:-30,z0:104,z1:153,y0:28,y1:44.7},{x:40,z0:163,z1:207,y0:44,y1:62}];
const SW=2.2, RW=4.5; // medio ancho de escalera y de calle
const PLATS=[{x0:-6,x1:6,z0:27,z1:36,y:.12},{x0:-6,x1:6,z0:90,z1:97,y:28.1}];
const curva=(l,n)=>new THREE.CatmullRomCurve3(l.map(p=>new THREE.Vector3(p[0],p[2],p[1])),false,'centripetal').getSpacedPoints(n);
const camino=curva(CAMINO,410),ramal=curva(RAMAL,52);

function nearRoad(x,z){
  let best=1e9,y=0;
  for(const via of[camino,ramal])for(let i=1;i<via.length;i++){
    const a=via[i-1],b=via[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    const d=(x-a.x-dx*t)**2+(z-a.z-dz*t)**2;
    if(d<best){best=d;y=mix(a.y,b.y,t)}
  }
  return {d:Math.sqrt(best),y};
}
function shape(x,z){
  if(z<-150)return -7;
  let h=0;
  if(z>40)for(let i=1;i<PROFILE.length;i++){const a=PROFILE[i-1],b=PROFILE[i];if(z<=b[0]||i===PROFILE.length-1){h=mix(a[1],b[1],clamp((z-a[0])/(b[0]-a[0]),0,1));break}}
  h+=smooth(50,120,z)*(Math.sin(x/47)*1.6+Math.sin(x/21+z/30)*.8);
  h=Math.max(0,h-13*Math.exp(-(((x-115)/15)**2))*smooth(36,50,z)*(1-smooth(80,94,z))); // quebrada
  if(z>10){const r=nearRoad(x,z);h=mix(h,r.y,1-smooth(RW+1.5,RW+11,r.d))}
  for(const s of STAIRS){
    const zz=clamp(z,s.z0,s.z1),d=Math.hypot(x-s.x,z-zz);
    h=mix(h,mix(s.y0,s.y1,(zz-s.z0)/(s.z1-s.z0))-.15,1-smooth(SW+1,SW+5,d));
  }
  if(z>36&&z<90)h=mix(h,mix(0,28,(z-36)/54)-1.6,1-smooth(5,8,Math.abs(x)));
  return h;
}
const G=2.5,X0=-400,Z0=-160,NX=320,NZ=200,H=new Float32Array((NX+1)*(NZ+1));
for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++)H[j*(NX+1)+i]=shape(X0+i*G,Z0+j*G);
let B=null; // zona real, se carga desde mapa.json
const terrain=(x,z)=>B&&(x>=400||x<-400||z>340)?B.at(x,z):terrainOld(x,z);
const inWorld=(x,z)=>x>=400?!!B&&x<B.lim[0]&&z>B.lim[1]&&z<B.lim[2]&&B.at(x,z)>-1:x>=-LIM.x&&z>=LIM.z0&&z<=LIM.z1;
const onStep=(x,z)=>!!B&&x>=400&&(B.flag(x,z)&2)>0;
function terrainOld(x,z){ // misma triangulación que la malla visible
  const u=clamp((x-X0)/G,0,NX-.001),v=clamp((z-Z0)/G,0,NZ-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*(NX+1)+i;
  const a=H[k],b=H[k+1],c=H[k+NX+1],d=H[k+NX+2];
  return f+g<=1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g);
}
const onStair=(x,z)=>STAIRS.find(s=>Math.abs(x-s.x)<=SW&&z>=s.z0&&z<=s.z1);
const props=[],RAMP={w:4.4,l:7,h:1.7};
function surf(x,z){let h=terrain(x,z);const y=h;for(const p of props)if(p.t==='rampa'){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz>20)continue;const c=Math.cos(p.yaw),s=Math.sin(p.yaw),u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<RAMP.w/2&&Math.abs(v)<RAMP.l/2)h=Math.max(h,y+RAMP.h*(.5-v/RAMP.l))}return h}
function ground(x,z){
  const s=onStair(x,z);if(s)return mix(s.y0,s.y1,(z-s.z0)/(s.z1-s.z0))+.1;
  let h=surf(x,z);
  for(const p of PLATS)if(x>p.x0&&x<p.x1&&z>p.z0&&z<p.z1)h=Math.max(h,p.y);
  return h;
}

/* ---------- Escena ---------- */
let R;
try{R=new THREE.WebGLRenderer({canvas:$('v'),antialias:true})}catch(e){msg.textContent='Este navegador no pudo iniciar WebGL. Prueba con la aceleración gráfica activada.';throw e}
R.setPixelRatio(Math.min(devicePixelRatio,1.5));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene(),SKY=0xd5d6d4;S.background=new THREE.Color(SKY);S.fog=new THREE.Fog(SKY,240,2100);
const cam=new THREE.PerspectiveCamera(70,1,.2,4200);cam.rotation.order='YXZ';
const hemi=new THREE.HemisphereLight(0xffffff,0x8b8a86,.72);S.add(hemi);
const sun=new THREE.DirectionalLight(0xfff6e8,.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-120,right:120,top:120,bottom:-120,near:10,far:420});sun.shadow.bias=-.0006;sun.shadow.normalBias=.25;S.add(sun,sun.target);
const mat=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o));
const add=(g,m,x=0,y=0,z=0,sh=true)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;S.add(o);return o};

/* ---------- Color: fachadas, techos, suelo, mar y cielo ---------- */
const MUROS=[0xe2a336,0xd9673f,0xc8453a,0x3f8fa8,0x69b0c6,0x2f6690,0x79b08a,0x4f8a5b,0xe6c35c,0xd98a9a,0x9a86b8,0xf0e6d0,0xe9dcc0,0xd7b98e,0xe98b5a,0xb7cdd2,0xf3efe6],TEJAS=[0x9b4a35,0x7d8589,0x8d9498,0xa85a3c,0x6b4a3c,0x4d6b5c],PUERTAS=[0x5a3a28,0x7a2e26,0x24465a,0x2f5a45,0x3a3d40];
const azar=(x,z,k=0)=>{const v=Math.sin(x*12.9898+z*78.233+k*37.719)*43758.5453;return v-Math.floor(v)},elige=(l,x,z,k)=>l[azar(x,z,k)*l.length|0];
const LUZ={uN:{value:0},uT:{value:0}}; // ventanas encendidas y tiempo del mar
function fachada(m,poly){ // ventanas, calamina, murales y techo plano dibujados en el sombreador
  m.onBeforeCompile=s=>{s.uniforms.uN=LUZ.uN;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vF;varying float vA;'+(poly?'attribute float aT;':'')).replace('#include <begin_vertex>','#include <begin_vertex>\nvA=normal.y;'+(poly?'vF=vec4(dot(position.xz,vec2(-normal.z,normal.x)),aT,0.,.5);'
      :'vec3 e=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));bool sd=abs(normal.x)>.5;float W=sd?e.z:e.x;vF=vec4((sd?position.z:position.x)*W+W*.5,e.y*(1.-position.y),W,fract(sin(dot(floor(instanceMatrix[3].xz),vec2(12.99,78.23)))*4375.85));'));
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec4 vF;varying float vA;uniform float uN;float azr(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4758.54);}
float caja(vec2 c,vec2 a,vec2 b,vec2 w){vec2 q=smoothstep(a-w,a+w,c)*(1.-smoothstep(b-w,b+w,c));return q.x*q.y;}`)
     .replace('#include <color_fragment>',`#include <color_fragment>
vec3 glow=vec3(0.);
if(abs(vA)<.5){
  float cw=vF.z>0.?vF.z/max(1.,floor(vF.z/2.5)):2.7;vec2 q=vec2(vF.x/cw,vF.y/3.),c=fract(q),id=floor(q),fw=max(fwidth(q),vec2(.004));float de=1.-smoothstep(.16,.5,max(fw.x,fw.y)),h=azr(id+floor(vF.w*97.));
  if(vF.z>5.5&&vF.w>.955&&vF.y>.4){vec2 m=vec2(vF.x,vF.y)*.55+vF.w*300.;float g=sin(m.x+sin(m.y*1.3))+sin(m.y*1.7+cos(m.x*.8));diffuseColor.rgb=g>.9?vec3(.93,.72,.25):g>.2?vec3(.85,.30,.22):g>-.5?vec3(.16,.48,.56):vec3(.95,.90,.80);h=0.;}
  float o=vF.x*4.5;diffuseColor.rgb*=1.-.11*(.5+.5*sin(o*6.2832))*(1.-smoothstep(.12,.5,fwidth(o)));
  float hay=step(.14,h)*de,ma=caja(c,vec2(.24,.22),vec2(.76,.76),fw)*hay,vi=caja(c,vec2(.29,.27),vec2(.71,.71),fw)*hay;vi*=1.-.8*(1.-smoothstep(.0,.02+fw.x,abs(c.x-.5)));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.93,.88),ma);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.24,.29)+.10*c.y,vi);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.93,.88),(1.-smoothstep(.16,.2+fwidth(vF.y),vF.y))*.75);
  glow=vec3(1.,.70,.34)*uN*step(.5,azr(id.yx+floor(vF.w*61.)))*(vi+(1.-de)*.10);
}else if(vA>.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.60,.61,.61),.72);`)
     .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')};
  m.customProgramCacheKey=()=>'fachada'+(poly?1:0);return m}
const mz3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function suelo(x,z,y,s,d,mar){ // pasto, tierra, veredón y arena según pendiente, altura y distancia a la calle
  const n=Math.sin(x/37+Math.sin(z/51)*1.7)*.5+Math.sin(z/29+x/83)*.3+(azar(x,z)-.5)*.35;
  let c=mz3([.43,.55,.30],[.70,.62,.38],clamp(.42+n*.5+y/420,0,1));
  c=mz3(c,[.68,.62,.52],(1-smooth(1,11,d))*.75);c=mz3(c,[.62,.48,.35],smooth(.55,1.05,s)*.75);c=mz3(c,[.55,.51,.47],smooth(1.1,1.8,s));
  return mar?mz3([.87,.79,.60],c,smooth(3.2,6.5,y)):c}
const cielo={uA:{value:new THREE.Color(0x3f8fce)},uB:{value:new THREE.Color(0xc4e0ec)},uS:{value:new THREE.Color(0xfff1cf)},uD:{value:new THREE.Vector3(-.52,.72,-.44).normalize()},uN:LUZ.uN,uT:LUZ.uT};
const domo=new THREE.Mesh(new THREE.SphereGeometry(3900,32,20),new THREE.ShaderMaterial({uniforms:cielo,side:THREE.BackSide,depthWrite:false,fog:false,vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vP;uniform vec3 uA,uB,uS,uD;uniform float uN,uT;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 d=normalize(vP);float y=max(d.y,0.);vec3 c=mix(uB,uA,pow(smoothstep(0.,.75,y),.65));float s=max(dot(d,uD),0.);c+=uS*(pow(s,900.)*1.2+pow(s,14.)*.16)*(1.-.75*uN);
if(y>.03){vec2 q=d.xz/(y+.16)*1.5+uT*.004;float k=n(q)*.55+n(q*2.3)*.3+n(q*5.1)*.15;c=mix(c,mix(uB,uS,.55)*(1.-.75*uN),smoothstep(.52,.78,k)*.62*smoothstep(.03,.22,y));c+=uN*step(.9965,h(floor(d.xz/(y+.4)*190.)))*.6*smoothstep(.05,.3,y)*smoothstep(.5,1.,uN);}
gl_FragColor=vec4(c,1.);}`}));domo.frustumCulled=false;domo.renderOrder=-1;S.add(domo);

{ // terreno
  const pos=new Float32Array(H.length*3),ix=[];
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const k=j*(NX+1)+i;pos.set([X0+i*G,H[k],Z0+j*G],k*3);
    if(i<NX&&j<NZ)ix.push(k,k+NX+1,k+1,k+1,k+NX+1,k+NX+2)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(ix);g.computeVertexNormals();
  const no=g.attributes.normal.array,tc=new Float32Array(H.length*3);for(let k=0;k<H.length;k++){const x=pos[k*3],y=pos[k*3+1],z=pos[k*3+2],n=no[k*3+1];tc.set(z<44?mz3([.70,.68,.63],suelo(x,z,y,0,99),smooth(30,44,z)):suelo(x,z,y,Math.sqrt(1-n*n)/n,Math.max(0,nearRoad(x,z).d-RW-2)),k*3)}
  g.setAttribute('color',new THREE.BufferAttribute(tc,3));add(g,mat(0xffffff,{vertexColors:true}),0,0,0,true);
  const olas=mat(0x1f7088);olas.onBeforeCompile=s=>{s.uniforms.uT=LUZ.uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform float uT;').replace('#include <color_fragment>',`#include <color_fragment>
float d=distance(vW.xz,cameraPosition.xz),o=sin(vW.x*.11+uT*.9+sin(vW.z*.07+uT*.5)*2.)*sin(vW.z*.17-uT*.7+sin(vW.x*.05)*2.),p=sin(vW.x*.63+uT*1.6+sin(vW.z*.41)*1.5)*sin(vW.z*.8-uT*1.3);
diffuseColor.rgb+=vec3(.05,.10,.10)*o*exp(-d/900.)+vec3(.10,.14,.14)*smoothstep(.55,1.,p)*exp(-d/160.);`)};
  const sea=add(new THREE.PlaneGeometry(18000,10000),olas,1500,-2.2,-5100,false);sea.rotation.x=-Math.PI/2;
}
function ribbon(pts,half,lift,color,off){
  const p=[],ix=[],N=6;
  pts.forEach((c,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z),nx=-(b.z-a.z)/l,nz=(b.x-a.x)/l;
    for(let k=0;k<=N;k++){const s=(k/N*2-1)*half,x=c.x+nx*s,z=c.z+nz*s;p.push(x,terrain(x,z)+lift,z);
      if(i&&k<N){const q=i*(N+1)+k,r=q-N-1;ix.push(r,r+1,q,r+1,q+1,q)}}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  add(g,mat(color,{side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:off,polygonOffsetUnits:off*4}),0,0,0,false);
}
const line=(x0,z0,x1,z1)=>{const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/4),o=[];for(let i=0;i<=n;i++)o.push({x:mix(x0,x1,i/n),z:mix(z0,z1,i/n)});return o};
const STREETS=[[-398,-75,398,-75,7],[-398,20,398,20,6]];
for(const x of [-300,-160,-55,55,160,300])STREETS.push([x,-75,x,20,4.5]);
const vistas=[[camino,RW],[ramal,RW],...STREETS.map(s=>[line(...s),s[4]])];
for(const [p,w] of vistas)ribbon(p,w+1.7,.05,0xc9c8c3,-1);
for(const [p,w] of vistas)ribbon(p,w,.1,0x63666c,-2);
// para manejar solo cuenta lo que queda dentro del límite del mundo
const roads=vistas.map(([p,w])=>[p.filter(q=>q.x>-LIM.x+2),w,0,0]).filter(r=>r[0].length>1);

/* ---------- Volúmenes repetidos y colisiones ---------- */
const boxes=[],casas=[],roofs=[],obst=[],cells=new Map(),CS=20;
function solid(x,z,hw,hd,a=0){
  const o={x,z,hw,hd,c:Math.cos(a),s:Math.sin(a),r:Math.hypot(hw,hd)};obst.push(o);
  for(let i=Math.floor((x-o.r-1)/CS);i<=Math.floor((x+o.r+1)/CS);i++)for(let j=Math.floor((z-o.r-1)/CS);j<=Math.floor((z+o.r+1)/CS);j++){const k=i+','+j;cells.has(k)||cells.set(k,[]);cells.get(k).push(o)}
  return o;
}
const unsolid=o=>{for(const l of cells.values()){const i=l.indexOf(o);if(i>=0)l.splice(i,1)}};
const box=(x,y,z,w,h,d,c,a=0)=>boxes.push([x,y,z,w,h,d,c,a]); // y = base
const GREYS=[0xe3e1dc,0xd4d2cd,0xc6c5c1,0xb9b9b6,0xdad6cd];
const homes=[];
function house(x,z,w,d,a,floors,roof,door){
  const c=Math.cos(a),s=Math.sin(a);let lo=1e9,hi=-1e9;
  for(const u of[-1,0,1])for(const v of[-1,0,1]){const y=terrain(x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2);lo=Math.min(lo,y);hi=Math.max(hi,y)}
  const top=hi+floors*3,_=rnd();
  casas.push([x,lo-.5,z,w,top-lo+.5,d,elige(MUROS,x,z),a]);solid(x,z,w/2,d/2,a);homes.push({x,z,r:Math.hypot(w,d)/2,w,d,a});
  if(roof)roofs.push([x,top,z,w+.6,1.6+rnd()*1.2,d+.6,a]);else box(x,top,z,w+.3,.35,d+.3,0xa7a7a4,a);
  if(door){const v=door*(d/2+.04),X=x+s*v,Z=z+c*v;box(X,terrain(X,Z)-.1,Z,1.1,2.2,.12,elige(PUERTAS,x,z,2),a)}
}
const reserved=(x,z,r)=>(x>-14-r&&x<20+r&&z>24-r&&z<98+r)||(Math.abs(x)<64+r&&z>68-r&&z<96)
  ||STAIRS.some(s=>Math.abs(x-s.x)<SW+1.5+r&&z>s.z0-3-r&&z<s.z1+3+r)||(Math.abs(x-115)<14+r&&z<92);
const free=(x,z,r)=>!homes.some(h=>Math.hypot(h.x-x,h.z-z)<(h.r+r)*.86);

/* ---------- Hitos: volúmenes propios que recuerdan lugares conocidos ---------- */
const HITOS=[['Reloj Turri',74,-51,24,['Reloj Turri',40,-68,72,-51,.27]],['Edificio de la Armada',-40,30,26,['Edificio de la Armada',-34.5,-6,-38,36,.12]]];
const DARK=0x6b6c6e,STONE=0xe9e6de;
const mole=(x,z,w,d,a=0)=>{solid(x,z,w/2,d/2,a);homes.push({x,z,r:Math.hypot(w,d)/2,w,d,a})};
{ // edificio en cuña con torre de reloj
  const s=new THREE.Shape();[[64.5,49],[64.5,53],[87,62],[87,40]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();
  const up=(y,h,k,c)=>{const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}).translate(-76,-51,0).scale(k,k,1).translate(76,51,0).rotateX(-Math.PI/2);add(g,mat(c),0,y,0)};
  up(0,17,1,STONE);for(const y of[4.4,8.2,12])up(y,.35,1.03,0xc6c5c1);up(17,.7,1.06,0xc6c5c1);
  box(68.5,17,-51,6,3,6,STONE);box(68.5,20,-51,5,6,5,STONE);box(68.5,26,-51,5.8,.6,5.8,0xc6c5c1);
  add(new THREE.SphereGeometry(2.5,20,10,0,Math.PI*2,0,Math.PI/2),mat(0x4f8078),68.5,26.6,-51);add(new THREE.CylinderGeometry(.08,.2,4,8),mat(DARK),68.5,31,-51);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,g=new THREE.Group(),f=(geo,c,y,z,rz=0)=>{const m=new THREE.Mesh(geo,mat(c));m.position.set(0,y,z);m.rotation.z=rz;g.add(m);return m};
    f(new THREE.CylinderGeometry(1.9,1.9,.2,32).rotateX(Math.PI/2),DARK,0,2.55);f(new THREE.CylinderGeometry(1.65,1.65,.2,32).rotateX(Math.PI/2),0xffffff,0,2.62);
    f(new THREE.BoxGeometry(.18,1.3,.08).translate(0,.55,0),DARK,0,2.78,-.6);f(new THREE.BoxGeometry(.14,1.5,.08).translate(0,.65,0),DARK,0,2.8,1.1);g.position.set(68.5,23.2,-51);g.rotation.y=a;S.add(g)}
  const al=Math.atan2(9,22.5);for(const y of[1,5.4,9.2,13])for(let i=0;i<6;i++)for(const v of[-1,1]){const t=(i+.6)/6.2;box(64.5+22.5*t,y,-51+v*(2.03+9*t),1.3,2.3,.25,DARK,-v*al)}
  mole(79.5,-51,15,19);mole(68.5,-51,8,8);
}
{ // palacio frente a la plaza: pabellones, mansarda y frontón
  const STONE=0xa9bdc8,X=-40,Z=36.5,b=(u,y,v,w,h,d,c)=>box(X+u,y,Z+v,w,h,d,c);
  b(0,0,0,42,14,14,STONE);b(0,14,0,43,.6,15,0xc6c5c1);b(0,14.6,.3,40,3.2,12,0x8c8d8e);
  for(const u of[-18.5,18.5]){b(u,0,-.8,7,15,15,STONE);b(u,15,-.8,7.6,.6,15.6,0xc6c5c1);b(u,15.6,-.6,6,4.4,12,0x8c8d8e)}
  b(0,0,-1.2,11,17,15,STONE);b(0,17,-1.2,12,.6,16,0xc6c5c1);roofs.push([X,17.6,Z-1.2,12,3,16,0]);b(0,20,-1.2,2.6,4,2.6,STONE);b(0,24,-1.2,.15,6,.15,DARK);
  for(const u of[-4.4,-1.6,1.6,4.4])b(u,4.6,-9,.7,12,.7,0xf6f3ea);b(0,0,-8.75,2.6,3.8,.2,DARK);
  for(let i=0;i<13;i++)for(const y of[1.2,5.2,9.4]){const u=-15.6+i*2.6;if(Math.abs(u)>5.8)b(u,y,-7.05,1.2,2.6,.2,DARK)}
  for(const u of[-20,-17])for(const y of[1.2,5.2,9.4])b(u,y,-8.35,1.2,2.6,.2,DARK);
  mole(X,Z-.6,45,17);
}
for(const [a,b] of [[-393,-308],[-292,-168],[-152,-63],[63,152],[168,292],[308,393]])for(const z of[-51,-4]){ // manzanas del plan
  let x=a===63&&z<-20?89:a;while(x<b-9){const w=Math.min(b-x,13+rnd()*11),d=22+rnd()*3;house(x+w/2,z,w-.3,d,0,2+(rnd()*5|0),false,z<-20?-1:1);x+=w}
}
for(let x=-392;x<390;){const w=11+rnd()*7;x+=w;if(!reserved(x,34,w/2)&&!(x>-73&&x<-8)&&nearRoad(x,34).d>w/2+13)house(x,35,w-.4,11,0,2+(rnd()*3|0),rnd()<.4,-1)}
for(let i=8;i<camino.length-3;){ // casas que miran al camino
  const p=camino[i],q=camino[i+1],a=Math.atan2(-(q.z-p.z),q.x-p.x);
  for(const v of[-1,1]){const w=7+rnd()*4,d=8+rnd()*3,o=v*(RW+2.4+d/2),x=p.x+Math.sin(a)*o,z=p.z+Math.cos(a)*o,r=Math.hypot(w,d)/2;
    if(z>34&&!reserved(x,z,w/2)&&free(x,z,r)&&nearRoad(x,z).d>RW+1.8+d/2)house(x,z,w,d,a,1+(rnd()*3|0),rnd()<.6,-v)}
  i+=3;
}
for(let n=0;n<5200&&homes.length<1150;n++){ // relleno de laderas
  const x=mix(-390,390,rnd()),z=mix(48,335,rnd()),w=6+rnd()*4,d=6+rnd()*4,r=Math.hypot(w,d)/2;
  if(!reserved(x,z,r)&&free(x,z,r)&&nearRoad(x,z).d>RW+2.5+r)house(x,z,w,d,(rnd()-.5)*.6,1+(rnd()*2|0),rnd()<.65,0);
}

// Plaza
add(new THREE.BoxGeometry(96,.1,72),mat(0xd8d6d0),0,.03,-30.5,false);
for(const [r,h,y] of [[8,.45,0],[6,.45,.45],[4,.45,.9]])add(new THREE.CylinderGeometry(r,r,h,40),mat(0xbdbbb6),0,y+h/2,-28);
add(new THREE.CylinderGeometry(.55,1.5,14,6),mat(0xe9e7e2),0,8.3,-28);
add(new THREE.CylinderGeometry(.45,.7,2.1,8),mat(0x7b6248),0,16.3,-28);add(new THREE.SphereGeometry(.38,12,8),mat(0x7b6248),0,17.7,-28);
for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=Math.cos(a)*3,z=-28+Math.sin(a)*3;box(x,1.35,z,1.3,1.6,1.3,0xbdbbb6,a);box(x,2.95,z,.6,1.7,.6,0x7b6248,a)}
solid(0,-28,6.6,6.6);
const trees=[];
for(const x of[-40,-29,-18,18,29,40])for(const z of[-58,-8])trees.push([x,z]);
for(const z of[-45,-32,-20])for(const x of[-40,40])trees.push([x,z]);
for(const [x,z] of trees){add(new THREE.CylinderGeometry(.2,.28,4,7),mat(0x7b6248),x,2,z);add(new THREE.IcosahedronGeometry(2.5,1),mat(0x5f9148),x,5.4,z);solid(x,z,.35,.35)}
for(const x of[-23,23])for(const z of[-44,-34,-22,-14]){box(x,.05,z,.7,.5,3,0x96958f);solid(x,z,.35,1.5)}

// Muelle
for(let i=0;i<34;i++){const x=(i<17?-250:90)+(i%17)*10,n=1+(rnd()*3|0);for(let k=0;k<n;k++)box(x,k*2.6,-122,2.5,2.55,12,[0xc8453a,0x2f6690,0xe2a336,0x4f8a5b][rnd()*4|0]);solid(x,-122,1.25,6)}
for(const x of[-170,170]){for(const u of[-7,7])for(const v of[-6,6]){box(x+u,0,-137+v,1.1,28,1.1,0xd9772b);solid(x+u,-137+v,.55,.55)}
  box(x,28,-137,16,2,14,0xd9772b);box(x,30,-150,2.2,2.2,62,0xd9772b);box(x,32,-137,1.2,11,1.2,0xd9772b)}
for(let x=-280;x<=280;x+=14)box(x,0,-147.6,.6,.7,.6,0x6b6c6e);
box(-95,-3,-172,96,8,18,0x7a2e26);box(-126,5,-172,16,13,14,0xe3e1dc);box(-126,18,-172,5,5,5,0xb9b9b6);

// Escaleras
for(const s of STAIRS){const n=Math.round((s.y1-s.y0)/.2),run=(s.z1-s.z0)/n;
  for(let i=0;i<n;i++)box(s.x,s.y0+(i+1)*.2-1.1,s.z0+(i+.5)*run,SW*2,1.1,run+.01,i%12===0?0xb1afaa:0xdedcd6);
  for(const v of[-1,1])for(let z=s.z0;z<=s.z1;z+=3)box(s.x+v*(SW+.12),mix(s.y0,s.y1,(z-s.z0)/(s.z1-s.z0)),z,.09,1.05,.09,0x6b6c6e);
}
function beam(x,y0,z0,y1,z1,t,c){const m=add(new THREE.BoxGeometry(t,t,Math.hypot(y1-y0,z1-z0)),mat(c),x,(y0+y1)/2,(z0+z1)/2);m.rotation.x=-Math.atan2(y1-y0,z1-z0)}
for(const s of STAIRS)for(const v of[-1,1])beam(s.x+v*(SW+.12),s.y0+1.05,s.z0,s.y1+1.05,s.z1,.09,0x6b6c6e);
// Paseo mirador
for(const [a,b] of [[-46,-8],[19,62]]){for(let x=a;x<=b;x+=2)box(x,terrain(x,90.6)-.2,90.6,.09,1.3,.09,0x6b6c6e);
  for(let x=a;x<b;x+=2){const y=terrain(x+1,90.6);box(x+1,y+1.02,90.6,2.05,.09,.09,0x6b6c6e)}solid((a+b)/2,90.6,(b-a)/2,.15)}

/* ---------- Ascensor: dos carros en contrapeso ---------- */
const LOW={z:38,y:.25},TOP={z:88,y:28.1},RED=0xd8432b,TRIP=20,cars=[];
for(const x of[-2.3,2.3])for(const u of[-.8,.8])beam(x+u,LOW.y-.9,LOW.z-2,TOP.y-.9,TOP.z,.16,0x5d5e60);
for(let i=0;i<46;i++){const t=i/45;box(0,mix(LOW.y,TOP.y,t)-1.35,mix(LOW.z-1,TOP.z,t),8,.25,.3,0x8c8a85)}
for(const x of[-2.3,2.3]){
  const g=new THREE.Group(),b=(w,h,d,X,Y,Z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(X,Y,Z);m.castShadow=m.receiveShadow=true;g.add(m)};
  b(3,.16,3.8,0,-.08,0,0x8c8a85);b(3.2,.16,4,0,2.6,0,RED);
  for(const u of[-1.44,1.44]){b(.08,.9,3.8,u,.45,0,RED);for(const v of[-1.8,0,1.8])b(.1,2.6,.1,u,1.3,v,RED)}
  for(const v of[-1.86,1.86])for(const u of[-1.05,1.05])b(.85,.9,.08,u,.45,v,RED);
  b(2.6,.7,.3,0,-.5,-1.2,0x5d5e60);S.add(g);cars.push({g,x});
}
for(const p of PLATS){box(0,p.y-2,(p.z0+p.z1)/2,p.x1-p.x0,2,p.z1-p.z0,0xc9c7c2);
  const back=p.y<1?[28.5,40]:[84,95],m=(back[0]+back[1])/2,l=back[1]-back[0];
  for(const x of[-5.4,5.4]){box(x,p.y-3,m,.5,8,l,0xcfcdc7);solid(x,m,.25,l/2)}
  box(0,p.y+5,m,12.4,.5,l+1.4,0xa7a7a4);box(0,p.y+4,p.y<1?28:95.5,11.3,1.2,.3,RED)}
solid(0,63,4.9,28.2); // la vía no se cruza a pie
const lift={t:0,dir:0,ride:-1}; // t=0: carro 0 abajo, carro 1 arriba
function placeCars(){const e=smooth(0,1,lift.t);cars.forEach((c,i)=>{const t=i?1-e:e;c.g.position.set(c.x,mix(LOW.y,TOP.y,t),mix(LOW.z,TOP.z,t))})}

const casaM=fachada(mat(0xffffff));
function flush(list,geo,color,M){ // color -1: teja elegida según el lugar
  const m=new THREE.InstancedMesh(geo,M||mat(0xffffff),list.length),o=new THREE.Object3D(),c=new THREE.Color();
  list.forEach((b,i)=>{const [x,y,z,w,h,d]=b;o.position.set(x,y,z);o.rotation.y=color?b[6]:b[7];o.scale.set(w,h,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setHex(color===-1?elige(TEJAS,x,z,1):color||b[6]))});
  m.castShadow=m.receiveShadow=true;m.frustumCulled=!!geo.boundingSphere;S.add(m);return m;
}
flush(boxes,new THREE.BoxGeometry(1,1,1).translate(0,.5,0));flush(casas,new THREE.BoxGeometry(1,1,1).translate(0,.5,0),0,casaM);
{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.closePath();
 flush(roofs,new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5),-1)}

/* ---------- Zona real: Avenida España, Cerro Placeres, campus y Recreo ---------- */
const rG0=()=>{const s=new THREE.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.closePath();return new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2)};
const tick=t=>{msg.textContent=t;return new Promise(r=>setTimeout(r,0))};
async function loadBig(){
  const res=await fetch('mapa.json');if(!res.ok)throw Error('mapa '+res.status);const m=await res.json(),D=m.dem;
  await tick('Levantando los cerros…');
  const C=2,x0=-1000,z0=-1900,nx=1920,nz=1280,W=nx+1,Y=new Float32Array(W*(nz+1)),F=new Uint8Array(Y.length),land=new Uint8Array(Y.length);
  // tierra o mar: cruces de cada fila con la línea de costa
  const a=m.coast[0],b=m.coast[m.coast.length-1],west=a[0]<b[0],[l,r]=west?[a,b]:[b,a],ring=west?[...m.coast]:[...m.coast].reverse();
  ring.unshift([l[0]-9000,l[1]]);ring.push([r[0]+9000,r[1]],[r[0]+9000,9000],[l[0]-9000,9000]);
  for(let j=0;j<=nz;j++){const z=z0+j*C+.01,xs=[];for(let i=0,k=ring.length-1;i<ring.length;k=i++){const p=ring[i],q=ring[k];if((p[1]>z)!==(q[1]>z))xs.push((q[0]-p[0])*(z-p[1])/(q[1]-p[1])+p[0])}
    xs.sort((p,q)=>p-q);for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil((xs[k]-x0)/C));i<=nx&&x0+i*C<=xs[k+1];i++)land[j*W+i]=1}
  const bs=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6];
  const cols=[];for(let i=0;i<=nx;i++){const u=clamp((x0+i*C-D.x0)/D.dx,0,D.nx-1.001),k=u|0;cols.push([bs(u-k),[-1,0,1,2].map(n=>clamp(k+n,0,D.nx-1))])}
  for(let j=0;j<=nz;j++){const z=z0+j*C,v=clamp((z-D.z0)/D.dz,0,D.nz-1.001),k=v|0,bz=bs(v-k),row=[-1,0,1,2].map(n=>clamp(k+n,0,D.nz-1)*D.nx),old=terrainOld(400,z),ww=mix(120,300,smooth(40,120,z));
    for(let i=0;i<=nx;i++){const x=x0+i*C,q=j*W+i;if(x<=400){Y[q]=terrainOld(x,z);land[q]=z>=-150?1:0;continue}
      const [bx,ci]=cols[i];let s=0;for(let e=0;e<4;e++)for(let f=0;f<4;f++)s+=bz[e]*bx[f]*D.h[row[e]+ci[f]];Y[q]=mix(Math.max(0,old),Math.max(1.5,s),smooth(400,400+ww,x))}}
  // calles talladas en el terreno
  await tick('Trazando Avenida España…');
  // la franja entre la avenida y el mar queda baja, para que siempre se vea la bahía
  {const near=new Float32Array(Y.length).fill(1e9),sea=new Uint8Array(Y.length);
    for(const w of m.roads)if(w[2]===1&&w[0]===0){const f=w[3];for(let i=3;i<f.length;i+=3){const ax=f[i-3],az=f[i-2],bx=f[i],bz=f[i+1],dx=bx-ax,dz=bz-az,L=dx*dx+dz*dz||1;
      for(let j=Math.max(0,Math.ceil((Math.min(az,bz)-150-z0)/C));j<=(Math.max(az,bz)+150-z0)/C;j++)for(let n=Math.max(701,Math.ceil((Math.min(ax,bx)-150-x0)/C));n<=(Math.max(ax,bx)+150-x0)/C;n++){const x=x0+n*C,z=z0+j*C,t=clamp(((x-ax)*dx+(z-az)*dz)/L,0,1),d=(x-ax-dx*t)**2+(z-az-dz*t)**2,k=j*W+n;if(d<near[k]){near[k]=d;sea[k]=(x-ax)*dz-(z-az)*dx>0?1:0}}}}
    for(let k=0;k<Y.length;k++)if(sea[k]&&near[k]<22500)Y[k]=Math.min(Y[k],mix(5,14,smooth(90,150,Math.sqrt(near[k]))))}
  const dd=new Float32Array(Y.length).fill(99),de=new Float32Array(Y.length).fill(99),sw=new Float32Array(Y.length),sy=new Float32Array(Y.length);
  const ways=m.roads.map(([type,half,main,f,cls])=>{const p=[];for(let i=0;i<f.length;i+=3)p.push({x:f[i],z:f[i+1],y:f[i+2]});return{type,half,main,cls:cls??(main?0:1),p}});
  {const wd=new Float32Array(Y.length).fill(1e9),wy=new Float32Array(Y.length),we=new Uint8Array(Y.length),ends=new Map(),ek=p=>p.x+','+p.z;
  for(const w of ways)if(w.type===0)w.p.forEach((p,i)=>ends.set(ek(p),(ends.get(ek(p))||0)+(i&&i<w.p.length-1?2:1)));
  for(const w of ways){const foot=w.type>0&&w.type<4,h=foot&&w.half<3?2.4:w.half,shelf=w.type===3?1.5:foot?0:w.main===1?4:w.half>=3?2.2:1.2,rk=w.type===4?3:w.type===3&&w.half>2.5?300:foot?2:w.main===1?5000:w.main===2?1500:w.cls===0?400:40,rad=h+shelf+(w.main===1?18:9),cells=[],e0=ends.get(ek(w.p[0]))>1,e1=ends.get(ek(w.p[w.p.length-1]))>1;
    for(let i=1;i<w.p.length;i++){const p=w.p[i-1],q=w.p[i],dx=q.x-p.x,dz=q.z-p.z,L=dx*dx+dz*dz||1;
      const i0=Math.max(701,Math.ceil((Math.min(p.x,q.x)-rad-x0)/C)),i1=Math.min(nx,Math.floor((Math.max(p.x,q.x)+rad-x0)/C)),j0=Math.max(0,Math.ceil((Math.min(p.z,q.z)-rad-z0)/C)),j1=Math.min(nz,Math.floor((Math.max(p.z,q.z)+rad-z0)/C));
      for(let j=j0;j<=j1;j++)for(let n=i0;n<=i1;n++){const x=x0+n*C,z=z0+j*C,u=((x-p.x)*dx+(z-p.z)*dz)/L,t=clamp(u,0,1),d=Math.hypot(x-p.x-dx*t,z-p.z-dz*t),k=j*W+n;if(d>rad)continue;
        if(wd[k]===1e9)cells.push(k);if(d<wd[k]){wd[k]=d;wy[k]=mix(p.y,q.y,t);we[k]=(u<0&&i===1&&e0)||(u>1&&i===w.p.length-1&&e1)?1:0}}}
    for(const k of cells){const e=Math.max(0,wd[k]-h-.4),q=clamp(1-e/2,0,1),v=Math.exp(-.7*e)*(1+(rk-1)*q*q)*(we[k]?.02:1)*(foot&&!(w.type===3&&w.half>2.5)?.1:1),d=wd[k]-h-shelf;sw[k]+=v;sy[k]+=v*wy[k];if(d<dd[k])dd[k]=d;if(w.main===1&&w.type===0&&d<de[k])de[k]=d;
      if(wd[k]<h+1.2){land[k]=1;F[k]|=w.type===1?2:w.type===0?(w.main===1?5:w.main===2?9:1):0}wd[k]=1e9}}}
  // cerca de una calle el suelo queda plano; más allá se funde con la ladera (talud más tendido junto a la avenida)
  for(let k=0;k<Y.length;k++){if(sw[k]>0){const a=smooth(0,8.5,dd[k]),b=de[k]<18?smooth(0,17,de[k]):1;Y[k]=mix(sy[k]/sw[k],Y[k],Math.min(a,b))}if(!land[k])Y[k]=-7}
  // suaviza cruces: promedio entre celdas de calzada vecinas (una pendiente pareja no cambia)
  {const cal=[];for(let k=W;k<Y.length-W;k++)if(F[k]&1&&dd[k]<.6)cal.push(k);const N=new Float32Array(cal.length);
    for(let v=0;v<10;v++){cal.forEach((k,i)=>{let s=Y[k]*2,n=2;for(const [a,b] of[[1,-1],[W,-W],[W+1,-W-1],[W-1,1-W]])if(F[k+a]&1&&F[k+b]&1&&dd[k+a]<.6&&dd[k+b]<.6){s+=Y[k+a]+Y[k+b];n+=2}N[i]=s/n});cal.forEach((k,i)=>Y[k]=N[i])}}
  // taludes: ninguna ladera más empinada que TAL si hay espacio; entre dos calles muy juntas reparte el desnivel en partes iguales
  const TAL=.72,fijo=new Uint8Array(Y.length);for(let k=0;k<Y.length;k++)if(!land[k]||F[k]&3||dd[k]<=.3||k%W<=701||k%W>=nx-1||k<W||k>=nz*W)fijo[k]=1;
  const tender=()=>{const V8=[[1,C],[-1,C],[W,C],[-W,C],[W+1,C*Math.SQRT2],[W-1,C*Math.SQRT2],[1-W,C*Math.SQRT2],[-W-1,C*Math.SQRT2]],tocada=new Uint8Array(Y.length);let act=[];
    const paso=k=>{let lo=-1e9,hi=1e9;for(const [o,d] of V8){const n=k+o;if(!land[n])continue;const v=Y[n],e=TAL*d;if(v-e>lo)lo=v-e;if(v+e<hi)hi=v+e}const y=Y[k];return lo>hi?(lo+hi)/2:y<lo?lo:y>hi?hi:y};
    for(let k=0;k<Y.length;k++)if(!fijo[k])act.push(k);
    for(let v=0;v<140&&act.length;v++){const nxt=[];if(v&1)act.reverse();for(const k of act){const y=paso(k);if(Math.abs(y-Y[k])>.02){Y[k]=y;tocada[k]=1;for(const [o] of V8)if(!fijo[k+o]&&!marca[k+o]){marca[k+o]=1;nxt.push(k+o)}if(!marca[k]){marca[k]=1;nxt.push(k)}}}for(const k of nxt)marca[k]=0;act=nxt.sort((a,b)=>a-b)}
    const l=[];for(let k=0;k<Y.length;k++)if(tocada[k])l.push(k);const N=new Float32Array(l.length); // redondea los pliegues que quedan
    for(let v=0;v<4;v++){l.forEach((k,i)=>{let s=Y[k]*4,n=4;for(const o of[1,-1,W,-W])if(land[k+o]){s+=Y[k+o];n++}N[i]=s/n});l.forEach((k,i)=>Y[k]=N[i])}};
  const marca=new Uint8Array(Y.length);tender();
  const at=(x,z)=>{const u=clamp((x-x0)/C,0,nx-.001),v=clamp((z-z0)/C,0,nz-.001),i=u|0,j=v|0,f=u-i,g=v-j,k=j*W+i,a=Y[k],b=Y[k+1],c=Y[k+W],d=Y[k+W+1];return f+g<=1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g)};
  B={at,lim:m.lim,boxes:m.boxes,polys:m.polys,places:m.places,campus:m.campus.map(r=>r.flat()),flag:(x,z)=>F[clamp(Math.round((z-z0)/C),0,nz)*W+clamp(Math.round((x-x0)/C),0,nx)]};

  const vh=new Map(),VC=24;for(const w of ways)if(w.type===0||w.type===3)for(let i=1;i<w.p.length;i++){const a=w.p[i-1],b=w.p[i],r=w.half+2;for(let u=Math.floor((Math.min(a.x,b.x)-r)/VC);u<=Math.floor((Math.max(a.x,b.x)+r)/VC);u++)for(let v=Math.floor((Math.min(a.z,b.z)-r)/VC);v<=Math.floor((Math.max(a.z,b.z)+r)/VC);v++){const k=u+','+v;vh.has(k)||vh.set(k,[]);vh.get(k).push([a,b,w])}}
  const dEje=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)};
  const calzada=(x,z,mg,no)=>(vh.get(Math.floor(x/VC)+','+Math.floor(z/VC))||[]).some(([a,b,w])=>w!==no&&dEje(x,z,a,b)<w.half+mg);
  // lugares porteños: se buscan en el relieve, entre una calle de abajo y otra de arriba
  // nada construido dentro de una calzada: se va la casa; si es un edificio del campus, se corta la calle de servicio
  const esq=([x,z,w,d,a])=>{const c=Math.cos(a),s=Math.sin(a);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2])},pares=f=>{const o=[];for(let i=2;i<f.length;i+=2)o.push([f[i],f[i+1]]);return o};
  const pisa=(p,cam)=>{let cx=0,cz=0;for(const q of p){cx+=q[0]/p.length;cz+=q[1]/p.length}const hit=(x,z)=>(vh.get(Math.floor(x/VC)+','+Math.floor(z/VC))||[]).some(([a,b,w])=>(!cam||w.main)&&dEje(x,z,a,b)<w.half+.35);if(hit(cx,cz))return true;
    for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.5));for(let k=0;k<n;k++)if(hit(mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)))return true}return false};
  m.boxes=m.boxes.filter(b=>!pisa(esq(b),b[7]));m.polys=m.polys.filter(p=>!pisa(pares(p),p[1]));Object.assign(B,{boxes:m.boxes,polys:m.polys});
  const muros=[...m.boxes.filter(b=>b[7]).map(esq),...m.polys.filter(p=>p[1]).map(pares)].map(p=>({p,x0:Math.min(...p.map(q=>q[0])),x1:Math.max(...p.map(q=>q[0])),z0:Math.min(...p.map(q=>q[1])),z1:Math.max(...p.map(q=>q[1]))}));
  const tapada=(x,z,r)=>muros.some(o=>{if(x<o.x0-r||x>o.x1+r||z<o.z0-r||z>o.z1+r)return false;let c=false;for(let i=0,j=o.p.length-1;i<o.p.length;j=i++){const a=o.p[i],b=o.p[j];if(dEje(x,z,{x:a[0],z:a[1]},{x:b[0],z:b[1]})<r)return true;if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c});
  for(const w of ways.splice(0)){if(w.type!==0||w.main){ways.push(w);continue}let run=[w.p[0]],bad=tapada(w.p[0].x,w.p[0].z,w.half+.2);if(bad)run=[];const fin=()=>{if(run.length>1)ways.push({...w,p:run});run=[]};
    for(let i=1;i<w.p.length;i++){const a=w.p[i-1],b=w.p[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.5));for(let k=1;k<=n;k++){const q={x:mix(a.x,b.x,k/n),z:mix(a.z,b.z,k/n),y:mix(a.y,b.y,k/n)};if(tapada(q.x,q.z,w.half+.2))fin();else if(k===n||!run.length)run.push(q)}}fin()}
  const lugar={},ocup=[],lejos=(x,z,r)=>!ocup.some(o=>Math.hypot(o[0]-x,o[1]-z)<r+o[2])&&!m.hitos.some(h=>Math.hypot(h[1]-x,h[2]-z)<r+20),duro=[];
  for(const p of m.polys)for(let i=2;i<p.length;i+=2)duro.push([p[i],p[i+1]]);for(const b of m.boxes)if(b[7])duro.push([b[0],b[1]]);
  const buscar=(cx,cz,R,L,r0,r1,hw)=>{let best=null;for(let gx=-R;gx<=R;gx+=7)for(let gz=-R;gz<=R;gz+=7){const x=cx+gx,z=cz+gz;if(gx*gx+gz*gz>R*R||x<430||x>m.lim[0]-90||z<m.lim[1]+60||z>m.lim[2]-60)continue;const y0=at(x,z);if(y0<2)continue;
    for(let i=0;i<16;i++){const a=i*Math.PI/8,s=Math.sin(a),c=Math.cos(a),y1=at(x+s*L,z+c*L),g=y1-y0;if(g<r0||g>r1)continue;let ok=1;
      for(let v=hw>4?-6:-3;v<=L+(hw>4?7:3)&&ok;v+=hw>4?2.5:3){if(v>0&&v<L&&Math.abs(at(x+s*v,z+c*v)-mix(y0,y1,v/L))>5)ok=0;for(const u of[-hw,0,hw])if(calzada(x+c*u+s*v,z-s*u+c*v,1.8))ok=0}
      if(!ok)continue;let lo=0,hi=0;for(const d of hw>4?[8,10,12,14,16]:[5,7,9,11,13]){if(!lo&&calzada(x-s*d,z-c*d,.5))lo=d;if(!hi&&calzada(x+s*(L+d),z+c*(L+d),.5))hi=d}if(!lo||!hi)continue;
      const mxx=x+s*L/2,mzz=z+c*L/2;if(!lejos(mxx,mzz,L/2+10)||duro.some(q=>Math.hypot(q[0]-mxx,q[1]-mzz)<L/2+8))continue;
      const sc=g-Math.hypot(gx,gz)/R*22-(lo+hi)*.3;if(!best||sc>best.sc)best={sc,x,z,a,L,y0,y1}}}
    if(best)ocup.push([best.x+Math.sin(best.a)*L/2,best.z+Math.cos(best.a)*L/2,L/2+6]);return best};
  // aplana una franja (escalera o mirador) sin tocar calzadas
  const franja=(p,v0,v1,hw,y,fl)=>{const s=Math.sin(p.a),c=Math.cos(p.a),r=Math.hypot(Math.max(Math.abs(v0),Math.abs(v1)),hw)+6;for(let j=Math.ceil((p.z-r-z0)/C);j<=(p.z+r-z0)/C;j++)for(let n=Math.ceil((p.x-r-x0)/C);n<=(p.x+r-x0)/C;n++){const X=x0+n*C,Z=z0+j*C,dx=X-p.x,dz=Z-p.z,u=dx*c-dz*s,v=dx*s+dz*c,d=Math.max(Math.abs(u)-hw,v0-v,v-v1);if(d>5||calzada(X,Z,2.4))continue;const k=j*W+n;if(!land[k])continue;Y[k]=mix(y(clamp(v,v0,v1)),Y[k],smooth(1.4,5,d));if(d<1.6)fijo[k]=1;if(fl&&d<1.2)F[k]|=fl}};
  const cerro=n=>{const p=m.places.find(p=>p[0]===n);return p?[p[1],p[2]]:null};
  for(const [n,c,R,L,r0,r1,hw] of [['Ascensor Polanco',[760,150],300,34,11,34,4.1],['Ascensor Lecheros',cerro('Cerro Barón'),330,52,16,34,5],['Ascensor Placeres',cerro('Placeres Bajo'),380,52,15,36,5],['Ascensor Esperanza',cerro('Cerro Esperanza'),300,52,15,38,5],
    ['Escalera de Barón',[900,-40],330,42,11,26,3],['Escalera de Placeres',cerro('Placeres Bajo'),480,42,11,26,3],['Escalera de Esperanza',cerro('Cerro Esperanza'),330,42,11,26,3],['Escalera de Recreo',cerro('Recreo'),330,42,11,26,3]]){
    const p=c&&buscar(c[0],c[1],R,L,r0,r1,hw);if(!p)continue;lugar[n]=p;if(/^Esc/.test(n))franja(p,-1,L+1,2.4,v=>mix(p.y0,p.y1,clamp(v/L,0,1)),2)}
  // miradores: vereda ancha al borde de la calle donde la ladera cae hacia la bahía
  for(const [n,c,R] of [['Mirador Barón',cerro('Cerro Barón'),260],['Mirador Placeres',cerro('Placeres Bajo'),480],['Mirador Esperanza',cerro('Cerro Esperanza'),420],['Mirador Recreo',cerro('Recreo'),420]]){if(!c)continue;let b=null;
    for(const w of ways)if(w.type===0&&w.main!==1)for(let i=1;i<w.p.length;i++){const p=w.p[i-1],q=w.p[i],l=Math.hypot(q.x-p.x,q.z-p.z);if(l<4||Math.hypot(q.x-c[0],q.z-c[1])>R)continue;
      for(const v of[-1,1]){const nx=-(q.z-p.z)/l*v,nz=(q.x-p.x)/l*v;if(nz>-.1)continue;const o=w.half+2+4,X=(p.x+q.x)/2+nx*o,Z=(p.z+q.z)/2+nz*o,y=at((p.x+q.x)/2,(p.z+q.z)/2);let ok=y>12&&Math.abs(at(X,Z)-y)<4;
        for(const u of[-7,-3.5,0,3.5,7])for(const e of[-2.4,1,4.4])if(ok&&calzada(X+nz*u+nx*e,Z-nx*u+nz*e,.6))ok=false;if(!ok||!lejos(X,Z,16)||duro.some(e=>Math.hypot(e[0]-X,e[1]-Z)<16))continue;
        let sc=0;for(const d of[12,22,35,55,80,120,170,230]){const h=y-at(X+nx*d,Z+nz*d);sc+=h<2?-14:Math.min(h,45)*.5}if(!b||sc>b.sc)b={sc,x:X,z:Z,a:Math.atan2(nx,nz),y}}}
    if(b&&b.sc>20){lugar[n]=b;ocup.push([b.x,b.z,14]);franja(b,-4,4.4,7.4,()=>b.y,0)}}
  B.lugar=lugar;tender();
  // terreno por sectores, con detalle cerca y simple lejos
  await tick('Levantando los cerros…');
  const T=128,TS=T*C,tiles=new Map(),tile=(x,z)=>{const i=Math.floor((x-x0)/TS),j=Math.floor((z-z0)/TS),k=i+','+j;let t=tiles.get(k);if(!t)tiles.set(k,t={x:x0+(i+.5)*TS,z:z0+(j+.5)*TS,road:[],walk:[],boxes:[],roofs:[],doors:[],pp:[],pn:[],pc:[],pt:[],arb:[],pal:[]});return t};
  const nearM=mat(0xffffff,{vertexColors:true}),farM=mat(0xffffff,{vertexColors:true});
  // malla de un sector; las simples bajan un poco bajo las calles para que nunca asomen sobre la calzada
  const malla=(gi0,gj0,cells,st,m)=>{const n=cells/st,V=n+1,N=V*V+4*V,pos=new Float32Array(N*3),nor=new Float32Array(N*3),col=new Float32Array(N*3),ix=[],use=new Uint8Array(V*V);
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const gi=Math.min(nx,gi0+i*st),gj=Math.min(nz,gj0+j*st),k=gj*W+gi,q=(j*V+i)*3;
      pos[q]=x0+gi*C;pos[q+1]=Y[k]-(st>1&&F[k]&1?.1*st:0);pos[q+2]=z0+gj*C;
      const a=gi+st<=nx?k+st:k,b=gi>=st?k-st:k,c=gj+st<=nz?k+st*W:k,d=gj>=st?k-st*W:k,ex=(Y[a]-Y[b])/((a-b)*C),ez=(Y[c]-Y[d])/((c-d)/W*C),L=Math.hypot(ex,1,ez);nor[q]=-ex/L;nor[q+1]=1/L;nor[q+2]=-ez/L;
      col.set(m===farM&&F[k]&1?[.40,.41,.43]:suelo(pos[q],pos[q+2],Y[k],F[k]&1?0:Math.hypot(ex,ez),dd[k],1),q);
      if(i<n&&j<n&&gi+st<=nx&&gj+st<=nz){const X=x0+gi*C,Z=z0+gj*C;if(X>=-400&&X<400&&Z>=-160&&Z<340)continue;const o=st*W;if(Math.max(Y[k],Y[k+st],Y[k+o],Y[k+o+st])<-5)continue;const v=j*V+i;ix.push(v,v+V,v+1,v+1,v+V,v+V+1);use[v]=1}}
    if(!ix.length)return null;
    let q=V*V;const borde=(f,g,flip)=>{const s=q;for(let i=0;i<=n;i++,q++){const v=f(i);for(let c=0;c<3;c++){pos[q*3+c]=pos[v*3+c]-(c===1?1.2:0);nor[q*3+c]=nor[v*3+c];if(col)col[q*3+c]=col[v*3+c]}}
      for(let i=0;i<n;i++)if(use[g(i)]){const a=f(i),b=f(i+1),c=s+i,d=s+i+1;flip?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d)}};
    borde(i=>i,i=>i,true);borde(i=>n*V+i,i=>(n-1)*V+i,false);borde(i=>i*V,i=>i*V,false);borde(i=>i*V+n,i=>i*V+n-1,true);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));if(col)g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(ix);return add(g,m,0,0,0,false)};
  for(let tj=0;tj<nz/T;tj++)for(let ti=0;ti<nx/T;ti++){const far=malla(ti*T,tj*T,T,4,farM);if(!far)continue;const t=tile(x0+(ti+.5)*TS,z0+(tj+.5)*TS);t.far=far;t.sub=[];
    for(const a of[0,1])for(const b of[0,1]){const gi=(ti+a/2)*T,gj=(tj+b/2)*T,mk=st=>malla(gi,gj,T/2,st,nearM);t.sub.push({x:x0+gi*C+TS/4,z:z0+gj*C+TS/4,mk,mid:mk(2),fine:undefined})}}
  // cintas de calle, veredas, escaleras y vías
  const quad=(list,p,q,n0,n1,o0,o1,lift,c,N)=>list.push([p,q,n0,n1,o0,o1,lift,c,N]);
  // corta los tramos que el corte de otra calle o de un acantilado dejó sin apoyo
  for(const w of ways.splice(0)){if(w.main||w.type===4||(m.roads[0].length>4&&w.type===0)){ways.push(w);continue}
    let run=[];const flush=()=>{if(run.length>1)ways.push({...w,p:run});run=[]};
    w.p.forEach((q,i)=>{const a=w.p[Math.max(0,i-1)],b=w.p[Math.min(w.p.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,nx=-(b.z-a.z)/l*w.half,nz=(b.x-a.x)/l*w.half;
      const c=at(q.x,q.z),e=Math.abs(at(q.x+nx,q.z+nz)-at(q.x-nx,q.z-nz)),g=i?Math.abs(c-at(a.x,a.z))/(Math.hypot(q.x-a.x,q.z-a.z)||1):0;
      if(Math.abs(c-q.y)>2||e>w.half*1.1){flush();return}if(g>(w.type===1?1.1:.42))flush();run.push(q)});flush()}
  for(const w of ways){const step=w.type===1?1.1:4,p=[];w.p.forEach((q,i)=>{if(i){const a=w.p[i-1],n=Math.max(1,Math.ceil(Math.hypot(q.x-a.x,q.z-a.z)/step));for(let k=1;k<=n;k++)p.push({x:mix(a.x,q.x,k/n),z:mix(a.z,q.z,k/n)})}else p.push({x:q.x,z:q.z})});
    const nn=p.map((c,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;return[-(b.z-a.z)/l,(b.x-a.x)/l]});
    const c=[.40,.70,.76,.74,.40][w.type];
    for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],t=tile((a.x+b.x)/2,(a.z+b.z)/2),h=w.half;
      if(w.type===4){for(const s of[-.75,.75])quad(t.road,a,b,nn[i-1],nn[i],s-.09,s+.09,.2,.36,1);quad(t.walk,a,b,nn[i-1],nn[i],-1.7,1.7,.08,.62,2);continue}
      if(w.type===0&&h>=3)for(const v of[-1,1]){const o=v*(h+.8);if([[a,nn[i-1]],[b,nn[i]]].some(([q,n])=>[h+.1,h+.8,h+1.5].some(e=>calzada(q.x+n[0]*v*e,q.z+n[1]*v*e,.05,null))))continue;quad(t.walk,a,b,nn[i-1],nn[i],v>0?h:-h-1.6,v>0?h+1.6:-h,.15,.79,1)}
      quad(t.road,a,b,nn[i-1],nn[i],-h,h,w.main?.17:w.type?.1:.13,w.type===1&&i%2?.88:c,Math.max(2,Math.ceil(h/1.3)));
      if(w.main&&i%2)for(const s of w.main===1?[-h/3,h/3]:[0])quad(t.road,a,b,nn[i-1],nn[i],s-.08,s+.08,.21,.86,1);
    }
    // remate redondo en las puntas: rellena la cuña que quedaba entre dos calles que se juntan en ángulo
    if(w.type===0&&p.length>1)for(const e of[0,p.length-1]){const q=p[e],o=p[e?e-1:1],l=Math.hypot(q.x-o.x,q.z-o.z)||1,ux=(q.x-o.x)/l,uz=(q.z-o.z)/l,h=w.half,pt=t=>({x:q.x+ux*h*Math.sin(t),z:q.z+uz*h*Math.sin(t)}),no=t=>[-uz*Math.cos(t),ux*Math.cos(t)];
      for(let k=0;k<5;k++){const t0=k*Math.PI/10,t1=(k+1)*Math.PI/10,A=pt(t0),D=pt(t1);if(D.x<x0+2)break;quad(tile(q.x,q.z).road,A,D,no(t0),no(t1),-h,h,w.main?.165:.125,c,4)}}
    if(w.type===0)roads.push([w.p,w.half,w.main,w.cls]);
  }
  const strip=(list,off)=>{const p=[],c=[],ix=[];for(const [a,b,n0,n1,o0,o1,lift,k,N] of list){const v=p.length/3;for(const [q,n] of [[a,n0],[b,n1]])for(let i=0;i<=N;i++){const o=mix(o0,o1,i/N),x=q.x+n[0]*o,z=q.z+n[1]*o;p.push(x,terrain(x,z)+lift,z);c.push(k,k,k*1.01)}
      for(let i=0;i<N;i++)ix.push(v+i,v+i+1,v+N+1+i,v+i+1,v+N+2+i,v+N+1+i)}
    const g=new THREE.BufferGeometry(),n=new Float32Array(p.length);for(let i=1;i<n.length;i+=3)n[i]=1;g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(ix);
    return add(g,off<-1?roadM:walkM,0,0,0,false)};
  const rm=o=>mat(0xffffff,{vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:o,polygonOffsetUnits:o*4}),roadM=rm(-2),walkM=rm(-1);

  // edificios
  await tick('Construyendo Cerro Placeres…');
  const WHITE=0xf7f3e8,tint=(x,z)=>elige(MUROS,x,z),K0=0xead9b4;
  {const hs=[];for(let n=0;n<1500;n++){const x=mix(406,700,rnd()),z=mix(48,330,rnd()),w=6+rnd()*4,d=6+rnd()*4,k=Math.round((z-z0)/C)*W+Math.round((x-x0)/C);if(dd[k]<9||hs.some(h=>Math.hypot(h[0]-x,h[1]-z)<10)||m.boxes.some(b=>Math.abs(b[0]-x)<10&&Math.abs(b[1]-z)<10))continue;const h=[x,z,w,d,(rnd()-.5)*.6,1+(rnd()*2|0),rnd()<.6?1:0,0];hs.push(h)}m.boxes.push(...hs)}
  {const libre=(x,z,r)=>Object.entries(lugar).every(([n,p])=>{const dx=x-p.x,dz=z-p.z,s=Math.sin(p.a),c=Math.cos(p.a),u=dx*c-dz*s,v=dx*s+dz*c,M=/^Mir/.test(n);return Math.max(Math.abs(u)-(M?9:/^Esc/.test(n)?3.4:6),(M?-5:-9)-v,v-(M?42:p.L+9))>r*.8});
   m.boxes=m.boxes.filter(([x,z,w,d,a,lv,roof,cam])=>{if(cam)return true;const r=Math.hypot(w,d)/2;if(!libre(x,z,r))return false;const c=Math.cos(a),s=Math.sin(a);let lo=1e9,hi=-1e9;for(const u of[-1,0,1])for(const v of[-1,0,1]){const y=terrain(x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2);lo=Math.min(lo,y);hi=Math.max(hi,y)}return hi-lo<7&&lo>-1});
   // laderas: casas alineadas con la pendiente donde quedó cerro vacío
   const g=new Map(),GC=16,ky=(x,z)=>Math.floor(x/GC)+','+Math.floor(z/GC),pon=(x,z,q)=>{const k=ky(x,z);g.has(k)||g.set(k,[]);g.get(k).push([x,z,q])},cam=(x,z)=>B.campus.some(p=>{let c=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])c=!c;return c});
   for(const b of m.boxes)pon(b[0],b[1],Math.hypot(b[2],b[3])/2);
   for(const p of m.polys)for(let i=2,n=p.length;i<n;i+=2){const j=i+2<n?i+2:2,l=Math.hypot(p[j]-p[i],p[j+1]-p[i+1]),c=Math.max(1,Math.ceil(l/6));for(let q=0;q<c;q++)pon(mix(p[i],p[j],q/c),mix(p[i+1],p[j+1],q/c),4)}
   for(let gz=m.lim[1]+20;gz<m.lim[2]-14;gz+=9)for(let gx=412;gx<m.lim[0]-14;gx+=9){const x=gx+(rnd()-.5)*6,z=gz+(rnd()-.5)*6,q=rnd(),e=rnd(),lv=rnd();const y=at(x,z);if(y<9||q>.8)continue;
     const w=6.2+e*3,d=5.6+(q*7%1)*2.2,r=Math.hypot(w,d)/2,k=Math.round((z-z0)/C)*W+Math.round((x-x0)/C);if(dd[k]<r+.4||!libre(x,z,r)||tapada(x,z,r+1)||cam(x,z)||m.hitos.some(h=>Math.hypot(h[1]-x,h[2]-z)<26))continue;
     let ok=true;for(let i=-1;i<2&&ok;i++)for(let j=-1;j<2&&ok;j++)for(const o of g.get(ky(x+i*GC,z+j*GC))||[])if(Math.hypot(o[0]-x,o[1]-z)<(o[2]+r)*.94){ok=false;break}if(!ok)continue;
     const dx=at(x+4,z)-at(x-4,z),dz=at(x,z+4)-at(x,z-4),a=Math.hypot(dx,dz)<.5?e*3:Math.atan2(dx,dz),c=Math.cos(a),s=Math.sin(a);let lo=1e9,hi=-1e9;for(const u of[-1,0,1])for(const v of[-1,0,1]){const y=at(x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2);lo=Math.min(lo,y);hi=Math.max(hi,y)}
     if(hi-lo>6.2||lo<4)continue;m.boxes.push([x,z,w,d,a,1+(lv*2.3|0),q<.5?1:0,0]);pon(x,z,r)}
   B.boxes=m.boxes}
  m.boxes.forEach(([x,z,w,d,a,lv,roof,cam],i)=>{const c=Math.cos(a),s=Math.sin(a);let lo=1e9,hi=-1e9;for(const u of[-1,0,1])for(const v of[-1,0,1]){const y=terrain(x+c*u*w/2+s*v*d/2,z-s*u*w/2+c*v*d/2);lo=Math.min(lo,y);hi=Math.max(hi,y)}
    const t=tile(x,z),top=hi+lv*3;t.boxes.push([x,lo-3,z,w,top-lo+3,d,cam?K0:tint(x,z),a]);solid(x,z,w/2,d/2,a);
    if(roof)t.roofs.push([x,top,z,w+.6,1.4+(i%5)*.25,d+.6,a]);if(w<16){let D=null;for(const v of[-1,1]){const X=x+s*v*(d/2+.05),Z=z+c*v*(d/2+.05),y=terrain(X,Z),g=(calzada(X+s*v*3,Z+c*v*3,2)?0:3)+hi-y;if(!D||g<D.g)D={g,X,Z,y}}t.doors.push([D.X,D.y-.1,D.Z,1.1,2.2,.12,elige(PUERTAS,x,z,2),a])}});
  const tri=(t,a,b,c,n,k,top)=>{const e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],d=(e[1]*f[2]-e[2]*f[1])*n[0]+(e[2]*f[0]-e[0]*f[2])*n[1]+(e[0]*f[1]-e[1]*f[0])*n[2];for(const q of d>0?[a,b,c]:[a,c,b]){t.pp.push(...q);t.pn.push(...n);t.pc.push(...k);t.pt.push(top-q[1])}};
  const col=new THREE.Color();
  m.polys.forEach((f,i)=>{const [lv,cam]=f,p=f.slice(2),n=p.length/2,v=[];let lo=1e9,hi=-1e9,sx=0,sz=0;for(let k=0;k<n;k++){const x=p[k*2],z=p[k*2+1],y=terrain(x,z);v.push(new THREE.Vector2(x,z));lo=Math.min(lo,y);hi=Math.max(hi,y);sx+=x/n;sz+=z/n}
    const t=tile(sx,sz),top=hi+lv*3,k=col.setHex(cam?K0:tint(sx,sz)).toArray();lo-=.6;
    for(let q=0;q<n;q++){const a=v[q],b=v[(q+1)%n],dx=b.x-a.x,dz=b.y-a.y,l=Math.hypot(dx,dz)||1,N=[dz/l,0,-dx/l],A=[a.x,lo,a.y],E=[b.x,lo,b.y],G=[a.x,top,a.y],Q=[b.x,top,b.y];tri(t,A,E,Q,N,k,top);tri(t,A,Q,G,N,k,top);solid((a.x+b.x)/2,(a.y+b.y)/2,l/2,.15,Math.atan2(-dz,dx))}
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(v,[]))tri(t,[v[a].x,top,v[a].y],[v[b].x,top,v[b].y],[v[c].x,top,v[c].y],[0,1,0],k,top);
    const xs=v.map(q=>q.x),zs=v.map(q=>q.y),o={poly:p};for(let a=Math.floor(Math.min(...xs)/CS);a<=Math.floor(Math.max(...xs)/CS);a++)for(let b=Math.floor(Math.min(...zs)/CS);b<=Math.floor(Math.max(...zs)/CS);b++){const e=a+','+b;cells.has(e)||cells.set(e,[]);cells.get(e).push(o)}});
  await tick('Últimos detalles…');
  { // árboles: palmeras junto a la avenida, el resto en laderas y bordes de calle
    const sitio=(x,z)=>{if(at(x,z)<2.5||!inWorld(x,z)||calzada(x,z,2)||onStep(x,z))return false;for(const h of m.hitos)if(Math.hypot(h[1]-x,h[2]-z)<30)return false;for(const p of Object.values(lugar)){const dx=x-p.x,dz=z-p.z,s=Math.sin(p.a),c=Math.cos(p.a),u=dx*c-dz*s,v=dx*s+dz*c;if(Math.abs(u)<10&&v>-18&&v<(p.L||42)+16)return false}
      for(const o of cells.get(Math.floor(x/CS)+','+Math.floor(z/CS))||[]){if(o.poly)continue;const dx=x-o.x,dz=z-o.z;if(Math.abs(dx*o.c-dz*o.s)<o.hw+1.3&&Math.abs(dx*o.s+dz*o.c)<o.hd+1.3)return false}return !tapada(x,z,1.5)};
    const planta=(x,z,l,e)=>{if(!sitio(x,z))return;tile(x,z)[l].push([x,at(x,z)-.2,z,e,e*(.85+.4*azar(x,z,3)),e,azar(x,z,4)*6.28]);solid(x,z,.28,.28)};
    for(const w of ways)if(w.type===0&&w.main){let ac=0;for(let i=1;i<w.p.length;i++){const a=w.p[i-1],b=w.p[i],l=Math.hypot(b.x-a.x,b.z-a.z);ac+=l;if(ac<(w.main===1?26:34)||!l)continue;ac=0;for(const v of[-1,1]){const o=v*(w.half+(w.main===1?5.4:3.4));planta(b.x-(b.z-a.z)/l*o,b.z+(b.x-a.x)/l*o,w.main===1?'pal':'arb',.9+.25*azar(b.x,b.z,v))}}}
    for(let gz=m.lim[1]+20;gz<m.lim[2]-10;gz+=19)for(let gx=412;gx<m.lim[0]-10;gx+=19)if(azar(gx,gz,5)<.72)planta(gx+azar(gx,gz,6)*15,gz+azar(gx,gz,7)*15,'arb',.7+.6*azar(gx,gz,8))}
  const H2=[];const pieza=(x,z,yaw)=>{const c=Math.cos(yaw),s=Math.sin(yaw),w=(u,v)=>[x+c*u+s*v,z-s*u+c*v];return{w,y:(u,v)=>terrain(...w(u,v)),b:(u,y,v,W,h,d,k,a=0)=>{const [X,Z]=w(u,v);H2.push([X,y,Z,W,h,d,k,yaw+a])},s:(u,v,W,d,a=0)=>{const [X,Z]=w(u,v);solid(X,Z,W/2,d/2,yaw+a)}}};
  { // Congreso: gran pórtico de dos torres unidas en lo alto
    const q=pieza(455,-28,0),y=Math.min(q.y(-22,-16),q.y(22,16),q.y(0,0))-1;
    q.b(0,y,0,48,7,36,0xc6c5c1);for(const u of[-16,16]){q.b(u,y+7,0,13,38,28,STONE);for(let i=0;i<5;i++)q.b(u-5+i*2.5,y+8,-14.2,.7,34,.6,0xa7a7a4)}
    q.b(0,y+33,0,45,12,29,STONE);q.b(0,y+45,0,46,1,30,0xa7a7a4);q.b(0,y+46,0,20,4,16,0xc6c5c1);
    for(let k=0;k<3;k++)q.b(0,y+35+k*3.2,-14.7,40,1.5,.3,DARK);for(let i=0;i<9;i++)q.b(-20+i*5,y+1.6,-18.1,3,4,.2,DARK);
    for(let i=0;i<7;i++){const u=-21+i*7,g=q.y(u,-27);q.b(u,g-.5,-27,.18,11.5,.18,DARK);q.b(u+1,g+9.4,-27,1.9,1.2,.06,i===3?RED:0xf6f3ea)}for(let k=0;k<4;k++)q.b(0,y+5-k*1.6,-18.6-k*.9,30-k*2,1.7,1.2,0xd4d2cd);q.s(0,0,48,36);HITOS.push(['Congreso',455,-28,64,['Congreso',398,-118,452,-28,.24]]);
  }
  const hito=n=>m.hitos.find(h=>h[0]===n);
  { // muelle largo con barandas y faroles
    const [n,x,z,a]=hito('Muelle Barón'),q=pieza(x,z,a);
    for(let v=-94;v<74;v+=3)for(const u of[-4.6,4.6]){const y=q.y(u,v);if(y<-1)continue;q.b(u,y,v,.12,1.1,.12,DARK);q.b(u,(y+q.y(u,v+3))/2+1.05,v+1.5,.12,.1,3.05,DARK);if((v+94)%24===0){q.b(u,y,v,.2,6,.2,DARK);q.b(u*.86,y+6,v,1.5,.2,.4,0xf6f3ea)}}
    HITOS.push([n,x,z,95,[n,...q.w(0,58),...q.w(0,0),-.03]]);
  }
  { // caleta: botes en la explanada y mercado con techo a dos aguas
    const [n,x,z,a]=hito('Caleta Portales'),q=pieza(x,z,a),rf=[];
    const hs=new THREE.Shape();hs.moveTo(-1,-2.6);hs.lineTo(1,-2.6);hs.quadraticCurveTo(1.35,.8,0,3.2);hs.quadraticCurveTo(-1.35,.8,-1,-2.6);const hg=new THREE.ExtrudeGeometry(hs,{depth:.95,bevelEnabled:false}).rotateX(-Math.PI/2);
    for(let i=0;i<10;i++){const u=-14+(i%5)*4.6,v=-12+(i>4?8:0),[X,Z]=q.w(u,v),y=q.y(u,v),o=add(hg,mat([0x2f6690,0xe2a336,0xc8453a][i%3]),X,y+.25,Z);o.rotation.y=a+(i%3-1)*.12;q.b(u,y+1.15,v+1,1.3,1.1,1.4,0xf6f3ea);q.b(u,y,v,.5,.5,3.4,DARK);q.s(u,v,2.3,5.6)}
    const y=q.y(4,11);for(let i=0;i<7;i++)for(const v of[8.5,14.5])q.b(-10+i*4,y,v,.25,3.4,.25,DARK);const [X,Z]=q.w(2,11.5);rf.push([X,y+3.4,Z,27,2.2,8,a]);for(let i=0;i<6;i++)q.b(-8+i*4,y,12.5,2.8,1,1.4,0xd4d2cd);q.s(2,12.5,24,1.6);
    flush(rf,rG0(),0x2f6690);HITOS.push([n,x,z,42,[n,...q.w(13,-18),...q.w(-5,6),-.04]]);
  }
  { // reloj de flores: disco inclinado que marca la hora local
    const [n,x,z,a]=hito('Reloj de Flores'),q=pieza(x,z,a),y=Math.max(q.y(0,0),q.y(0,-6),q.y(6,4),q.y(-6,4),q.y(0,-24)-.5),g=new THREE.Group(),d=new THREE.Group();
    const cyl=(r,h,k,Y)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48),mat(k));o.position.y=Y;o.receiveShadow=true;d.add(o)};cyl(7.6,1,0x5f9148,0);cyl(6.9,.2,0xe9e6de,.55);cyl(4.4,.2,0x5f9148,.62);
    for(let i=0;i<12;i++){const o=new THREE.Mesh(new THREE.BoxGeometry(i%3?.35:.6,.3,1.5),mat(DARK)),t=i*Math.PI/6;o.position.set(Math.sin(t)*5.7,.75,-Math.cos(t)*5.7);o.rotation.y=-t;d.add(o)}
    const hand=(l,w)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,.2,l).translate(0,0,-l/2+.6),mat(RED));o.position.y=1;d.add(o);return o},h1=hand(3.6,.5),h2=hand(5.4,.34);
    B.clock=()=>{const t=new Date(),k=t.getMinutes()/60;h2.rotation.y=-k*Math.PI*2;h1.rotation.y=-(t.getHours()%12+k)*Math.PI/6};B.clock();
    d.rotation.set(.55,Math.PI,0,'YXZ');g.add(d);g.position.set(x,y+3.6,z);g.rotation.y=a;S.add(g);{ // loma de jardín con macizos de flores alrededor
      const f=q.y(0,2)-3,lo=add(new THREE.CylinderGeometry(9.2,13.5,y-.4-f,40),mat(0x5f9148),...((w,h)=>[w[0],h,w[1]])(q.w(0,1),(y-.4+f)/2));lo.scale.z=.85;lo.rotation.y=a;q.b(0,y-.6,2.6,12,3.4,3.4,0x5f9148);
      const fl=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.5,0),mat(0xffffff),54),M=new THREE.Matrix4(),K=new THREE.Color();for(let i=0;i<54;i++){const t=i*Math.PI*2/54,R=i%2?8.6:8.1;fl.setMatrixAt(i,M.makeTranslation(Math.sin(t)*R,.1,Math.cos(t)*R));fl.setColorAt(i,K.setHex([0xf6f3ea,0xe6c35c,RED][i%3]))}fl.castShadow=true;d.add(fl)};q.s(0,1,15,13);HITOS.push([n,x,z,40,[n,...q.w(5,-25),x,z,.04]]);
  }
  const ascensor=(n,x,z,a,L,vista)=>{ // funicular de dos carros, solo como referencia visual
    const q=pieza(x,z,a),yb=q.y(0,0)+.4;let yt=q.y(0,L)+.6;for(let v=8;v<L;v+=4)yt=Math.max(yt,yb+(q.y(0,v)+1.2-yb)*L/v);
    const P0=v=>mix(yb,yt,v/L),sl=Math.atan2(yt-yb,L);
    for(const u of[-2.9,-1.3,1.3,2.9]){const o=new THREE.Mesh(new THREE.BoxGeometry(.16,.16,Math.hypot(L,yt-yb)),mat(DARK)),[X,Z]=q.w(u,L/2);o.position.set(X,(yb+yt)/2,Z);o.rotation.set(-sl,a,0,'YXZ');o.castShadow=true;S.add(o)}
    for(let v=2;v<L;v+=2.4){q.b(0,P0(v)-.4,v,7,.25,.3,0x8c8a85);if(v%12<2.4){const g=q.y(0,v)-1;q.b(0,g,v,5,Math.max(.1,P0(v)-g-.4),.6,0xb9b9b6)}}
    for(const [u,v] of[[-2.1,L*.24],[2.1,L*.76]]){const y=P0(v)+.6;q.b(u,y,v,2.6,.3,3.4,DARK);q.b(u,y+.3,v,2.5,.9,3.3,RED);q.b(u,y+1.2,v,2.2,1.2,3,0x33393c);q.b(u,y+2.4,v,2.8,.2,3.6,RED)}
    q.b(0,yb-9,-3,9,14,6,STONE);q.b(0,yb+1.2,-6.1,3,2.8,.2,DARK);q.b(0,yb+5,-3,10,.4,7,RED);q.b(0,yt-9,L+3,9,14,7,STONE);q.b(0,yt+5,L+3,10,.4,8,RED);
    q.s(0,-3,9,6);q.s(0,L+3,9,7);q.s(0,L/2,7,L);HITOS.push(vista?[n,x,z,34,[n,...q.w(-20,-24),...q.w(0,26),.12]]:[n,...q.w(0,L*.3),30,[n,...(n==='Ascensor Esperanza'?q.w(3,-13):q.w(8,-3)),...q.w(0,L*(n==='Ascensor Esperanza'?.5:.42)),n==='Ascensor Esperanza'?.24:.5]]);
  };
  {const [n,x,z,a]=hito('Ascensor Barón');ascensor(n,x,z,a,60,true)}
  for(const [n,p] of Object.entries(lugar)){const q=pieza(p.x,p.z,p.a);
    if(n==='Ascensor Polanco'){ // torre vertical con pasarela hasta la calle de arriba
      const yb=q.y(0,0)-1,yt=q.y(0,p.L)+.4,T=8;q.b(0,yb,T,6.4,yt+7-yb,6.4,STONE);q.b(0,yt+7,T,7.6,.5,7.6,0xa7a7a4);q.b(0,yt+7.5,T,5,2.2,5,RED);q.b(0,yt+9.7,T,.15,4,.15,DARK);
      for(let y=yb+5;y<yt-2;y+=4)for(const u of[-3.25,3.25])q.b(u,y,T,.15,2.2,1.6,DARK);for(let y=yb+5;y<yt-2;y+=4)q.b(0,y,T-3.25,1.6,2.2,.15,DARK);
      q.b(0,yb+1,T-3.3,2.4,2.8,.3,DARK);q.b(0,yb+4.2,T-4.2,4,.3,2.4,RED);const l=p.L-T-3,m0=T+3.2+l/2;q.b(0,yt-.5,m0,2.8,.5,l+3,0xc6c5c1);
      for(const u of[-1.35,1.35]){q.b(u,yt+1,m0,.1,.1,l+3,RED);for(let v=0;v<=l;v+=2)q.b(u,yt,T+3.4+v,.08,1.05,.08,RED)}for(let v=6;v<l-3;v+=8){const g=q.y(0,T+3+v)-1;if(yt-g>2)q.b(0,g,T+3+v,.7,yt-.5-g,.7,0xb9b9b6)}
      q.s(0,T,6.4,6.4);HITOS.push([n,...q.w(0,T),30,[n,...q.w(4,-15),...q.w(0,T),.34]])}
    else if(/^Asc/.test(n))ascensor(n,p.x,p.z,p.a,p.L,false);
    else if(/^Esc/.test(n)){ // peldaños, descansos y pasamanos
      const N=Math.max(8,Math.round((p.y1-p.y0)/.34)),r=p.L/N;for(let i=0;i<N;i++){const y=mix(p.y0,p.y1,(i+1)/N);q.b(0,y-1.3,(i+.5)*r,4.4,1.3,r+.02,i%2?0xdedcd6:0xb9b9b6)}
      for(const u of[-2.3,2.3])for(let v=0;v<p.L;v+=3){const y=mix(p.y0,p.y1,v/p.L);q.b(u,y,v,.1,1.1,.1,DARK);for(let k=0;k<3;k++)q.b(u,mix(p.y0,p.y1,(v+k+.5)/p.L)+1,v+k+.5,.1,.12+(p.y1-p.y0)/p.L,1.02,DARK)}
      for(const v of[.5,p.L/2,p.L-.5]){const y=mix(p.y0,p.y1,v/p.L);q.b(2.3,y,v,.16,4.6,.16,DARK);q.b(2,y+4.5,v,.9,.2,.4,0xf6f3ea)}HITOS.push([n,...q.w(0,p.L*.3),24,[n,...q.w(1,-7),...q.w(0,p.L*.5),.22]])}
    else{ // mirador: baranda al borde, bancos, catalejo y mástil
      const y=p.y+.02;q.b(0,y-1.4,0,14.8,1.5,8.6,0xd4d2cd);for(let u=-7.2;u<=7.21;u+=1.8)q.b(u,y+.1,4.1,.1,1.1,.1,DARK);q.b(0,y+1.15,4.1,14.6,.1,.12,DARK);q.b(0,y+.65,4.1,14.6,.06,.08,DARK);
      for(const u of[-7.2,7.2]){for(let v=-.4;v<4;v+=1.5)q.b(u,y+.1,v,.1,1.1,.1,DARK);q.b(u,y+1.15,1.8,.12,.1,4.7,DARK)}for(const u of[-4,4]){q.b(u,y+.1,1.2,3,.45,.7,0x96958f);q.s(u,1.2,3,.7)}
      q.b(0,y+.1,3,.18,1.1,.18,DARK);q.b(0,y+1.2,3,.3,.3,.9,RED);q.b(-6.2,y+.1,2.8,.14,9,.14,DARK);q.b(-5.3,y+7.8,2.8,1.8,1.1,.05,RED);q.s(0,4.1,14.6,.3);
      HITOS.push([n,...q.w(0,0),18,[n,...q.w(1.6,-1.6),...q.w(1.6,40),-.12]])}}
  { // USM: torre almenada con reloj y arquería sobre el edificio que mira a la avenida
    const E=ways.filter(w=>w.main===1&&w.type===0).flatMap(w=>w.p);let b=null;for(const f of m.polys){if(!f[1])continue;const p=f.slice(2),n=p.length/2;let A=0;for(let i=0,j=n-1;i<n;j=i++)A+=(p[j*2]*p[i*2+1]-p[i*2]*p[j*2+1])/2;A=Math.abs(A);if(A<500)continue;
      for(let i=0;i<n;i++){const x0=p[i*2],z0=p[i*2+1],j=(i+1)%n,x1=p[j*2],z1=p[j*2+1],l=Math.hypot(x1-x0,z1-z0);if(l<22)continue;const X=(x0+x1)/2,Z=(z0+z1)/2,N=[(z1-z0)/l,-(x1-x0)/l],e=E.reduce((a,q)=>Math.hypot(q.x-X,q.z-Z)<Math.hypot(a.x-X,a.z-Z)?q:a),d=Math.hypot(e.x-X,e.z-Z),k=(N[0]*(e.x-X)+N[1]*(e.z-Z))/d;if(d>150||k<.6)continue;const sc=Math.min(l,70)*k-d*.25;if(!b||sc>b.sc)b={sc,X,Z,N,l,lv:f[0]}}}
    if(b){HITOS.usm=[b.X,b.Z];const q=pieza(b.X,b.Z,Math.atan2(b.N[0],b.N[1])),g=Math.min(q.y(-5,3),q.y(5,3),q.y(0,-3))-1,top=Math.max(q.y(0,0),q.y(-b.l/2,-1),q.y(b.l/2,-1))+b.lv*3,H=top+13,K=0xead9b4;
      q.b(0,g,-1,10,H-g,9,K);q.b(0,H,-1,10.8,.6,9.8,0xc6c5c1);for(const u of[-4.6,-1.55,1.55,4.6])for(const v of[-5.2,3.2])q.b(u,H+.6,v,1.7,1.7,1.2,K);for(const u of[-4.8,4.8])for(const v of[-2.4,.6])q.b(u,H+.6,v,1.2,1.7,1.7,K);
      for(const [u,v] of[[-5,3.5],[5,3.5],[-5,-5.5],[5,-5.5]])q.b(u,g,v,1.8,H-g+3.4,1.8,0xe9e6de);
      for(const e of[1,-1]){const o=add(new THREE.CylinderGeometry(2.5,2.5,.3,28).rotateX(Math.PI/2),mat(0xffffff),0,0,0,false),[X,Z]=q.w(0,e>0?3.6:-5.6);o.position.set(X,H-4,Z);o.rotation.y=Math.atan2(b.N[0],b.N[1]);q.b(0,H-4.1,e>0?3.8:-5.8,.3,1.9,.12,DARK);q.b(.6,H-4.1,e>0?3.8:-5.8,1.4,.25,.12,DARK)}
      q.b(0,g+1,3.55,3.4,5.4,.3,DARK);for(const y of[top-3,top+1.5])for(const u of[-2.4,0,2.4])q.b(u,y,3.55,1.1,2.8,.2,DARK);q.s(0,-1,11,10);
      const n=Math.floor((b.l/2-8)/4.2);for(let i=0;i<n;i++)for(const v of[-1,1]){const u=v*(8.4+i*4.2),y=q.y(u,1);q.b(u,y,.12,2.2,3.4,.2,DARK);q.b(u+v*2.1,y-1,.4,.7,top-y+1.6,.8,K);for(let k=1;k<b.lv;k++)q.b(u,y+k*3+1.4,.12,1.4,1.7,.2,DARK)}}
  }
  flush(H2,new THREE.BoxGeometry(1,1,1).translate(0,.5,0));
  const bG=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),rs=new THREE.Shape();rs.moveTo(-.5,0);rs.lineTo(.5,0);rs.lineTo(0,1);rs.closePath();const rG=new THREE.ExtrudeGeometry(rs,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
  const mezcla=ps=>{const p=[],n=[],c=[],k=new THREE.Color();for(const [g0,hex] of ps){const g=g0.index?g0.toNonIndexed():g0;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);k.setHex(hex);for(let i=0;i<g.attributes.position.count;i++)c.push(k.r,k.g,k.b)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));return g};
  const arbG=mezcla([[new THREE.CylinderGeometry(.16,.24,2.6,5).translate(0,1.3,0),0x6e553d],[new THREE.IcosahedronGeometry(1.75,1).translate(0,3.7,0),0x4f8a43],[new THREE.IcosahedronGeometry(1.15,1).translate(.9,4.5,.4),0x62a04e]]);
  const hoja=a=>{const g=new THREE.ConeGeometry(.42,3.1,4).scale(1,1,.25).rotateX(Math.PI/2).translate(0,0,1.45).rotateX(.42).rotateY(a).translate(0,7.6,0);return g},palG=mezcla([[new THREE.CylinderGeometry(.17,.3,7.6,6).translate(0,3.8,0),0x8a6b4a],...[0,1,2,3,4,5,6].map(i=>[hoja(i*.8976),i%2?0x4c8a3e:0x5f9c48])]),verde=mat(0xffffff,{vertexColors:true});
  const inst=(t,list,geo,color,M)=>{const g=new THREE.BufferGeometry();g.index=geo.index;g.attributes=geo.attributes;const y=list.reduce((s,b)=>s+b[1],0)/list.length;g.boundingSphere=new THREE.Sphere(new THREE.Vector3(t.x,y,t.z),330);return flush(list,g,color,M)};
  const all=[...tiles.values()],polyM=fachada(mat(0xffffff,{vertexColors:true}),1);
  for(const t of all){if(t.road.length)t.roadM=strip(t.road,-2);if(t.walk.length)t.walkM=strip(t.walk,-1);if(t.boxes.length)t.boxM=inst(t,t.boxes,bG,0,casaM);if(t.roofs.length)t.roofM=inst(t,t.roofs,rG,-1);if(t.doors.length)t.doorM=inst(t,t.doors,bG);
    if(t.pp.length){const g=new THREE.BufferGeometry();for(const [n,a] of [['position',t.pp],['normal',t.pn],['color',t.pc]])g.setAttribute(n,new THREE.Float32BufferAttribute(a,3));g.setAttribute('aT',new THREE.Float32BufferAttribute(t.pt,1));t.polyM=add(g,polyM)}
    if(t.arb.length)t.arbM=inst(t,t.arb,arbG,0xffffff,verde);if(t.pal.length)t.palM=inst(t,t.pal,palG,0xffffff,verde);
    t.arb=t.pal=t.pt=t.road=t.walk=t.boxes=t.roofs=t.doors=t.pp=t.pn=t.pc=null}
  B.show=(x,z)=>{for(const t of all){const d=Math.hypot(t.x-x,t.z-z),n=d<500,set=(o,v)=>{if(o)o.visible=v};
    set(t.far,!n&&d<3100);if(t.sub)for(const s of t.sub){const f=n&&Math.hypot(s.x-x,s.z-z)<215;if(f&&s.fine===undefined)s.fine=s.mid?s.mk(1):null;set(s.fine,f);set(s.mid,n&&!f)}
    set(t.roadM,d<620);set(t.walkM,n);set(t.boxM,d<2150);set(t.polyM,d<2150);set(t.roofM,d<1300);set(t.doorM,d<420);set(t.arbM,d<760);set(t.palM,d<900);
    for(const o of[t.boxM,t.polyM,t.roofM,t.arbM,t.palM])if(o)o.castShadow=d<310}};
}

