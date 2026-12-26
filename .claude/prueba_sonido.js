// Pega esto en la consola: renderiza el sonido sin parlantes y lo mide
window.medir=async()=>{const {SND}=maqueta,sr=44100,R={};
 const stat=(d,a,b)=>{let p=0,s=0;for(let i=a*sr|0;i<(b*sr|0);i++){p=Math.max(p,Math.abs(d[i]));s+=d[i]*d[i]}return[+Math.sqrt(s/((b-a)*sr)).toFixed(3),+p.toFixed(2)]};
 const pitch=(d,a,lo,hi)=>{const N=16384,o=a*sr|0;let b=0,f=0;for(let q=lo;q<hi;q+=.5){let c=0,s=0;for(let i=0;i<N;i++){const w=.5-.5*Math.cos(6.2832*i/N),v=d[o+i]*w;c+=v*Math.cos(6.2832*q*i/sr);s+=v*Math.sin(6.2832*q*i/sr)}const m=c*c+s*s;if(m>b){b=m;f=q}}return f};
 const bright=(d,a,b)=>{let z=0;for(let i=(a*sr|0)+1;i<(b*sr|0);i++)if(d[i]*d[i-1]<0)z++;return Math.round(z/(b-a)/2)};
 for(let k=0;k<6;k++){const m=['Quiltro','Cerrera','Ventolera','Vecino','Vecino rasante','Micro'][k],red=[6200,4400,7600,6400,7800,2900][k],c=new OfflineAudioContext(1,sr*9,sr),n=SND.build(c,c.destination);
  const B={k,on:true,red,cut:0,air:0,skid:0,horn:false};
  const at=(t,o)=>{for(let u=t;u<t+1;u+=.05)n.set({...B,...o},u)};
  at(0,{rpm:red*.16,thr:0,sp:0});at(1,{rpm:red*.5,thr:1,sp:12});at(2,{rpm:red*.98,thr:1,sp:35});at(3,{rpm:red*.6,thr:0,sp:25});at(4,{rpm:red*.5,thr:.2,sp:15,skid:1});at(5,{rpm:red*.16,thr:0,sp:0,horn:true});
  at(6,{rpm:red*.16,thr:0,sp:0});n.hit.choque(1,6.3);n.hit.caida(1,6.3);at(7,{on:false,rpm:0,thr:0,sp:0});at(8,{on:false,rpm:0,thr:0,sp:0});
  const d=(await c.startRendering()).getChannelData(0),cyl=SND.V[k].n;
  R[m]={ralenti:stat(d,.4,1),medio:stat(d,1.4,2),corte:stat(d,2.4,3),soltado:stat(d,3.4,4),derrape:stat(d,4.4,5),bocina:stat(d,5.3,6),golpe:stat(d,6.3,6.6),apagado:stat(d,8.4,9),
   hzRalenti:[pitch(d,.45,10,400),red*.16/120*cyl],hzMedio:[pitch(d,1.45,10,700),red*.5/120*cyl],brillo:[bright(d,.4,1),bright(d,2.4,3)],finito:d.every(Number.isFinite)}}
 return R}
