/* ---------- Sonido: todo se sintetiza aquí, sin grabaciones ---------- */
const SND=(()=>{
  // un timbre por vehículo, en el orden de MODELS. n: cilindros; off: desfase de cada explosión; tone: [Hz, caída s, nivel] de cada pulso;
  // hiss: soplido; lp: apertura del filtro [ralentí, a fondo]; body: resonancia del escape [Hz, dB]; dist: aspereza; horn: bocina
  const V=[
    {n:4,off:[0,.03,-.02,.04],tone:[[95,.012,1],[210,.007,.55],[480,.003,.25]],hiss:.10,lp:[520,3000],body:[185,7],dist:1.6,vol:.5,horn:[430,540]},
    {n:4,off:[0,.05,-.03,.02],tone:[[62,.02,1.1],[125,.012,.7],[1500,.0022,.38],[2300,.0014,.22]],hiss:.18,lp:[900,2600],body:[95,9],dist:1.9,vol:.55,horn:[290,365]},
    {n:6,off:[0,.012,0,-.012,.01,0],tone:[[120,.009,1],[260,.006,.8],[620,.003,.5],[1250,.0016,.25]],hiss:.07,lp:[650,6200],body:[310,8],dist:2.6,vol:.46,horn:[495,620]},
    {n:4,off:[0,.02,-.025,.03],tone:[[105,.011,1],[235,.006,.5],[540,.003,.22]],hiss:.12,lp:[480,2700],body:[165,7],dist:1.5,vol:.5,horn:[400,500]},
    {n:4,off:[0,.015,-.01,.02],tone:[[84,.016,1.1],[190,.008,.8],[430,.004,.4],[1100,.002,.2]],hiss:.09,lp:[700,5200],body:[230,10],dist:2.7,vol:.5,horn:[430,540]},
    {n:6,off:[0,.02,-.02,.03,-.01,.02],tone:[[48,.026,1.2],[98,.015,.8],[1300,.0024,.3],[2100,.0015,.16]],hiss:.22,lp:[800,2300],body:[82,10],dist:1.9,vol:.58,horn:[233,294]}];
  const REF=2400,lim=(v,a,b)=>Math.max(a,Math.min(b,v)),near=(p,v,t,k)=>p.setTargetAtTime(v,t,k);
  let seed=7;const rand=()=>(seed=seed*16807%2147483647)/2147483647;

  function cycle(ctx,v){ // ocho ciclos de motor a REF rpm, con pequeñas diferencias para que no suene a zumbido
    const sr=ctx.sampleRate,T=Math.round(sr*120/REF),C=8,N=T*C,b=ctx.createBuffer(1,N,sr),d=b.getChannelData(0);
    for(let c=0;c<C;c++)for(let i=0;i<v.n;i++){
      const at=Math.round((c+(i+v.off[i])/v.n)*T)+N,a=(.86+.14*Math.cos(i*2.4))*(.93+.14*rand());
      for(let k=0;k<T;k++){const t=k/sr;let s=0;for(const [f,q,g] of v.tone)s+=g*Math.exp(-t/q)*Math.sin(6.2832*f*t);
        s+=v.hiss*(rand()*2-1)*Math.exp(-t/.006);d[(at+k)%N]+=s*a}}
    let m=0,p=0;for(const x of d)m+=x/N;for(let i=0;i<N;i++){d[i]-=m;p=Math.max(p,Math.abs(d[i]))}for(let i=0;i<N;i++)d[i]/=p;
    return b;
  }
  function build(ctx,out){
    const G=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g};
    const F=(type,f,q,to,gain=0)=>{const b=ctx.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;b.gain.value=gain;b.connect(to);return b};
    const loop=(buf,to)=>{const s=ctx.createBufferSource();s.buffer=buf;s.loop=true;s.connect(to);s.start();return s};
    const squash=ctx.createDynamicsCompressor();squash.threshold.value=-14;squash.ratio.value=5;squash.attack.value=.004;squash.release.value=.16;
    const cap=ctx.createWaveShaper(),cc=new Float32Array(2049);for(let i=0;i<2049;i++){const x=i/1024-1;cc[i]=Math.abs(x)<.6?x:Math.sign(x)*(.6+.35*Math.tanh((Math.abs(x)-.6)/.35))}cap.curve=cc;cap.connect(out); // tope suave: un choque no satura
    const master=G(1,cap);squash.connect(master);
    const nb=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=rand()*2-1;
    const eng=V.map(v=>{
      const gain=G(0,squash),sh=ctx.createWaveShaper(),c=new Float32Array(1025);for(let i=0;i<1025;i++)c[i]=Math.tanh((i/512-1)*v.dist)/Math.tanh(v.dist);sh.curve=c;sh.connect(gain);
      const lp=F('lowpass',v.lp[0],.8,sh),body=F('peaking',v.body[0],1.1,lp,v.body[1]),mid=F('peaking',v.body[0]*2.8,.9,body,11),cut=F('highpass',70,.7,mid),pre=G(.42,cut); // el realce medio deja oír el ralentí en parlantes chicos
      return{v,gain,lp,src:loop(cycle(ctx,v),pre)}});
    const air=G(0,squash),airF=F('bandpass',500,1.1,air);loop(nb,airF);            // admisión
    const road=G(0,squash),roadF=F('lowpass',240,.5,road);loop(nb,roadF);           // rodado
    const wind=G(0,squash),windF=F('bandpass',700,.5,wind);loop(nb,windF);          // viento
    const skid=G(0,squash),s1=F('bandpass',950,9,skid),s2=F('bandpass',1480,12,skid);loop(nb,s1);loop(nb,s2);
    const cry=G(0,skid),saw=ctx.createOscillator();saw.type='triangle';saw.frequency.value=880;saw.connect(cry);cry.gain.value=.12;saw.start();
    const horn=G(0,squash),hf=F('lowpass',2200,.7,horn),ho=[0,1].map(()=>{const o=ctx.createOscillator();o.type='sawtooth';o.connect(hf);o.start();return o});
    // s: {k,on,rpm,red,thr,cut,sp,air,skid,horn}
    function set(s,t){
      const v=V[s.k],r=lim(s.rpm/s.red,.12,1.05),pull=s.cut?.1:s.thr;
      eng.forEach((e,i)=>{const live=s.on&&i===s.k;near(e.gain.gain,live?e.v.vol*(.56+.14*r+.36*pull)*(s.cut?.65:1):0,t,live?.03:.09);
        if(live){near(e.src.playbackRate,Math.max(s.rpm,s.red*.13)/REF,t,.025);near(e.lp.frequency,v.lp[0]+(v.lp[1]-v.lp[0])*lim(.16*r+.84*pull*(.35+.65*r),0,1),t,.035)}});
      near(air.gain,s.on?.16*pull*r:0,t,.05);near(airF.frequency,260+1500*r,t,.05);
      const g=s.air>.05?0:1,q=lim(s.sp/45,0,1.2);
      near(road.gain,s.on?.55*g*Math.min(1,s.sp/22):0,t,.05);near(roadF.frequency,130+9*s.sp,t,.08);
      near(wind.gain,s.on?.42*q*q:0,t,.12);near(windF.frequency,420+17*s.sp,t,.12);
      near(skid.gain,s.on?.85*g*s.skid*Math.min(1,s.sp/7):0,t,s.skid>.05?.035:.07);
      const w=1+.05*Math.sin(t*23)+.03*Math.sin(t*41),f=(s.k===1||s.k===5?640:s.k===2?980:830)*(.88+.2*Math.min(1,s.sp/30))*w;
      near(s1.frequency,f,t,.02);near(s2.frequency,f*1.56,t,.02);near(saw.frequency,f,t,.02);
      near(horn.gain,s.horn&&s.on?.2:0,t,.012);ho.forEach((o,i)=>near(o.frequency,v.horn[i],t,.005));
    }
    const puff=(f,q,vol,len,t,type='lowpass')=>{const g=G(0,squash),b=F(type,f,q,g),s=ctx.createBufferSource();s.buffer=nb;s.connect(b);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);s.start(t,rand()*1.5,len+.02);s.onended=()=>g.disconnect()};
    const ring=(f0,f1,vol,len,t,type='sine')=>{const g=G(0,squash),o=ctx.createOscillator();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);o.connect(g);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);o.start(t);o.stop(t+len+.02);o.onended=()=>g.disconnect()};
    const hit={
      choque(p,t){ring(110,38,.6*p,.28,t);puff(1100+1800*p,.6,.6*p,.16+.22*p,t);for(const f of[317,523,811,1270])ring(f*(.95+.1*rand()),f*.93,.11*p,.12+.3*p*rand(),t,'triangle')},
      caida(p,t){ring(82,34,.85*p,.24,t);puff(420,.7,.5*p,.16,t)},
      cono(p,t){puff(900,1.5,.4*p,.09,t,'bandpass');ring(230,140,.3*p,.09,t)},
      caja(p,t){puff(1500,1,.55*p,.12,t,'bandpass');ring(190,105,.55*p,.13,t,'triangle')},
      barril(p,t){for(const f of[214,391,655,1020])ring(f,f*.98,.2*p,.5,t,'triangle');puff(1800,.8,.3*p,.07,t)},
      pito(p,t){ring(p>.9?1040:620,p>.9?1035:616,.34,p>.9?.5:.18,t,'triangle')},
      punto(p,t){ring(880,878,.2,.12,t,'triangle');ring(1320,1316,.2,.28,t+.08,'triangle')},
      meta(p,t){[523,659,784,1047].forEach((f,i)=>ring(f,f*.998,.24,.4,t+i*.1,'triangle'))},
      partida(p,t){for(let i=0;i<5;i++)puff(620,1.6,.28,.07,t+i*.085,'bandpass')},
      cambio(p,t){puff(300,1,.22*p,.05,t);ring(120,70,.18*p,.06,t)},
      petardo(p,t){for(let i=0;i<3;i++)puff(900+500*rand(),1,.42*p*(.6+.4*rand()),.06,t+i*.06+.03*rand(),'bandpass')}};
    return{master,squash,set,hit,mix:cap};
  }

  /* --- en vivo --- */
  let ctx=null,S=null,muted=false,vol=1,was=null,wait={};const gone={air:0,on:false,gear:1,thr:0};
  try{muted=localStorage.getItem('cerro-a-fondo-sonido')==='no';const v=parseFloat(localStorage.getItem('cerro-a-fondo-efectos'));if(v>=0&&v<=1)vol=v}catch(_){}
  const setVol=v=>{vol=lim(v,0,1);if(S)S.master.gain.value=.8*vol;try{localStorage.setItem('cerro-a-fondo-efectos',vol)}catch(_){}};
  const label=()=>{const b=$('snd');b.textContent='Sonido: '+(muted?'no':'sí')+' (N)';b.setAttribute('aria-pressed',!muted)};
  function wake(){ // los navegadores solo permiten audio después de un toque o una tecla
    if(muted||document.hidden)return;
    const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    if(!ctx)try{ctx=new A({latencyHint:'interactive'});S=build(ctx,ctx.destination);S.master.gain.value=.8*vol}catch(e){console.warn('Sin sonido:',e);ctx=null;muted=true;label();return}
    if(ctx.state!=='running')ctx.resume().catch(()=>{});
  }
  function toggle(){muted=!muted;try{localStorage.setItem('cerro-a-fondo-sonido',muted?'no':'si')}catch(_){}
    if(muted){if(ctx)ctx.suspend().catch(()=>{})}else wake();label()}
  for(const e of['pointerup','click','keydown'])addEventListener(e,wake,true);
  document.addEventListener('visibilitychange',()=>{if(!ctx)return;if(document.hidden)ctx.suspend().catch(()=>{});else wake()});
  const live=()=>S&&!muted&&ctx.state==='running';
  function bang(kind,p){ // p de 0 a 1; evita repetir el mismo golpe muchas veces por segundo
    if(!live())return;const t=ctx.currentTime;if(t<(wait[kind]||0))return;wait[kind]=t+.11;S.hit[kind](lim(p,.05,1),t);
  }
  function skidOf(){ // cuánto patina la rueda más exigida: de lado, trabada o girando en vacío
    let m=0;for(let i=0;i<4;i++){const w=W4[i];if(!(w.f>0))continue;
      const side=Math.atan2(Math.abs(w.vt),Math.max(Math.abs(w.vl),3))/car.m.edge,free=Math.abs(car.spin[i]*car.m.r-w.vl);
      m=Math.max(m,(side-.9)/1.1,(free-3)/13)}
    return lim(m,0,1)}
  const state=()=>({k:car.m.voz??car.k,on:car.on&&!MENU.open,rpm:car.rpm,red:car.m.red,thr:car.thr,cut:car.cut,sp:car.sp,air:car.air,skid:car.on&&car.sp>1.5?skidOf():0,horn:!!K.KeyH});
  function update(){
    const b=car.bang||0,l=car.land||0;car.bang=car.land=0;
    if(car.on){
      if(!gone.on)bang('partida',1);
      if(b>1.2)bang('choque',.12+b/22);
      if(gone.air>.22&&!car.air||l>1.2)bang('caida',Math.max(gone.air*.7,l/9));
      if(car.gear!==gone.gear&&car.sp>2)bang('cambio',car.m.mass>1500?1:.55);
      if((car.k===2||car.m.tun)&&gone.thr>.6&&car.thr<=.6&&car.rpm>car.m.red*.6)bang('petardo',.8);
    }
    Object.assign(gone,{air:car.air,on:car.on,gear:car.gear,thr:car.thr});
    if(live())S.set(was=state(),ctx.currentTime);
  }
  return{V,build,update,toggle,setVol,get vol(){return vol},bang,label,state,get ctx(){return ctx},get S(){return S},get muted(){return muted},get last(){return was}};
})();
