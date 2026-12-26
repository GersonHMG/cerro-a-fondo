// Carga el juego completo en Node con un three.js de mentira, para medir geometría y manejar sin navegador.
const fs=require('fs'),path=require('path'),vm=require('vm'),root=path.join(__dirname,'..','..');
class V3{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}set(x,y,z){this.x=x;this.y=y;this.z=z;return this}copy(o){return this.set(o.x,o.y,o.z)}clone(){return new V3(this.x,this.y,this.z)}
  add(o){return this.set(this.x+o.x,this.y+o.y,this.z+o.z)}sub(o){return this.set(this.x-o.x,this.y-o.y,this.z-o.z)}multiplyScalar(k){return this.set(this.x*k,this.y*k,this.z*k)}length(){return Math.hypot(this.x,this.y,this.z)}normalize(){return this.multiplyScalar(1/(this.length()||1))}dot(o){return this.x*o.x+this.y*o.y+this.z*o.z}
  crossVectors(a,b){return this.set(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)}distanceTo(o){return Math.hypot(this.x-o.x,this.y-o.y,this.z-o.z)}}
class V2{constructor(x=0,y=0){this.x=x;this.y=y}}
class Curve{constructor(p){this.p=p}
  getPoint(t){t=Math.min(1,Math.max(0,t));const p=this.p,l=p.length,q=(l-1)*t;let i=Math.floor(q),w=q-i;if(w===0&&i===l-1){i=l-2;w=1}
    const s=(a,b)=>new V3(2*a.x-b.x,2*a.y-b.y,2*a.z-b.z),p1=p[i],p2=p[i+1],p0=i>0?p[i-1]:s(p[0],p[1]),p3=i+2<l?p[i+2]:s(p[l-1],p[l-2]);
    const d2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;let d0=d2(p0,p1)**.25,d1=d2(p1,p2)**.25,d3=d2(p2,p3)**.25;if(d1<1e-4)d1=1;if(d0<1e-4)d0=d1;if(d3<1e-4)d3=d1;
    const f=k=>{const a=p0[k],b=p1[k],c=p2[k],d=p3[k],m0=((b-a)/d0-(c-a)/(d0+d1)+(c-b)/d1)*d1,m1=((c-b)/d1-(d-b)/(d1+d3)+(d-c)/d3)*d1;return b+m0*w+(-3*b+3*c-2*m0-m1)*w*w+(2*b-2*c+m0+m1)*w**3};return new V3(f('x'),f('y'),f('z'))}
  getSpacedPoints(n){const L=[0],M=200;let a=this.getPoint(0);for(let i=1;i<=M;i++){const b=this.getPoint(i/M);L.push(L[i-1]+a.distanceTo(b));a=b}
    const o=[];for(let i=0;i<=n;i++){const s=L[M]*i/n;let k=0;while(k<M-1&&L[k+1]<s)k++;o.push(this.getPoint((k+(s-L[k])/(L[k+1]-L[k]))/M))}return o}}
function fake(){const f=function(){};const own={};const p=new Proxy(f,{get(t,k){if(k===Symbol.toPrimitive)return()=>0;if(k===Symbol.iterator)return function*(){};if(k==='then')return undefined;if(k in own)return own[k];
    if(['position','rotation','target'].includes(k))return own[k]=Object.assign(k==='target'?{position:new V3(),updateMatrixWorld(){}}:new V3(),{array:[],count:0});if(k==='visible')return true;if(k==='length'||k==='count')return 0;if(k==='array')return own[k]=[];if(k==='children')return own[k]=[];return own[k]=fake()},
  set(t,k,v){own[k]=v;return true},apply(){return p},construct(){return fake()}});return p}
const THREE=new Proxy({Vector3:V3,Vector2:V2,CatmullRomCurve3:Curve,ShapeUtils:{triangulateShape:()=>[]}},{get:(t,k)=>k in t?t[k]:t[k]=fake()});
module.exports=cargar;cargar.base=async()=>(await cargar({base:1})).run;
async function cargar(opt={}){
  const el=new Map(),mk=()=>{const o=fake();return o},errors=[];
  const ctx=vm.createContext({THREE,console:{...console,error:(...a)=>{errors.push(a);console.error(...a)}},setTimeout:(f)=>setImmediate(f),clearTimeout(){},performance,devicePixelRatio:1,innerWidth:800,innerHeight:600,addEventListener(){},requestAnimationFrame(){},localStorage:{getItem:()=>null,setItem(){}},
    document:{getElementById:i=>{if(!el.has(i))el.set(i,mk());return el.get(i)},createElement:mk,documentElement:fake(),body:fake(),querySelector:mk,querySelectorAll:()=>[],addEventListener(){}},Option:function(){},ResizeObserver:class{observe(){}},matchMedia:()=>({matches:false,addEventListener(){}}),
    fetch:async n=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(opt.json||path.join(root,n),'utf8'))})});
  ctx.window=ctx;ctx.globalThis=ctx;
  const run=(s,n)=>vm.runInContext(s,ctx,{filename:n||'x'});
  run(fs.readFileSync(opt.mapa||path.join(root,'mapa.js'),'utf8'),'mapa.js');
  if(opt.base)return{run,errors};
  if(opt.solo)await run('loadBig()');else{for(const f of['carrocerias.js','vehiculo.js','interior.js','sonido.js','musica.js','circuitos.js','micrero.js','menu.js','juego.js'])run(fs.readFileSync(path.join(root,f),'utf8'),f);await run('ready')}
  return {run,ctx,errors};
}
