/* ---------- Música original, sintetizada: una pista por momento del juego ---------- */
const MUS=(()=>{
  const NOTA={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11},midi=s=>{const m=/^([A-G]#?)(\d)$/.exec(s);return NOTA[m[1]]+12*(+m[2]+1)},hz=m=>440*2**((m-69)/12);
  // melodía: nota.duración en semicorcheas, _ es silencio; cada bloque dura 4 compases (64)
  const mel=s=>{const o=new Map();let t=0;for(const w of s.trim().split(/[\s|]+/)){const [n,l]=w.split('.');if(n!=='_')o.set(t,[midi(n),+l]);t+=+l}o.largo=t;return o};
  const AC={m:[0,3,7],M:[0,4,7],m7:[0,3,7,10],M7:[0,4,7,11],7:[0,4,7,10]},ac=s=>s.split(' ').map(w=>{const [,r,q]=/^([A-G]#?)(.+)$/.exec(w);return[NOTA[r],AC[q]]});
  const P={
    menu:{n:'Neblina en la bahía',bpm:82,tipo:'bolero',b:[
      [ac('Am7 FM7 Dm7 E7'),mel('E5.6 D5.2 C5.4 A4.4 | A4.6 C5.2 E5.8 | F5.6 E5.2 D5.4 F5.4 | E5.4 D5.2 B4.2 G#4.8')],
      [ac('Am7 CM GM E7'),mel('A5.6 G5.2 E5.4 C5.4 | G5.6 E5.2 C5.8 | D5.4 B4.4 G4.4 B4.4 | E5.6 D5.2 B4.8')]],forma:[[0,0],[0,1],[1,1],[0,1],[1,1],[1,0]]},
    libre:{n:'Cumbia del ascensor',bpm:98,tipo:'cumbia',b:[
      [ac('Dm Gm CM FM'),mel('_.2 D5.2 F5.2 A5.2 A5.3 G5.1 F5.4 | _.2 G5.2 A#5.2 A5.2 G5.4 D5.4 | _.2 E5.2 G5.2 E5.2 C5.3 D5.1 E5.4 | F5.6 C5.2 A4.4 _.4')],
      [ac('Dm A#M A7 Dm'),mel('A5.3 A5.1 F5.2 D5.2 F5.4 A5.4 | A#5.3 A5.1 F5.2 D5.2 A#4.4 D5.4 | C#5.2 E5.2 G5.2 A5.2 G5.4 E5.4 | D5.4 F5.2 E5.2 D5.8')]],forma:[[0,0],[0,1],[0,1],[1,1],[0,0],[1,1],[0,1],[1,0]]},
    carrera:{n:'Cuesta arriba',bpm:150,tipo:'rock',b:[
      [ac('Em Em GM AM'),mel('E5.2 E5.1 G5.1 B5.2 A5.2 G5.2 E5.2 D5.2 E5.2 | E5.2 E5.1 G5.1 B5.2 D6.2 B5.4 G5.4 | D5.2 D5.1 G5.1 B5.2 A5.2 G5.4 D5.4 | C#5.2 E5.2 A5.4 G5.2 F#5.2 E5.4')],
      [ac('CM DM Em B7'),mel('G5.3 E5.1 C5.2 E5.2 G5.4 E5.4 | A5.3 F#5.1 D5.2 F#5.2 A5.4 F#5.4 | B5.2 B5.2 G5.2 B5.2 E6.4 B5.4 | D#5.2 F#5.2 A5.2 B5.2 D#6.4 B5.4')]],forma:[[0,0],[0,1],[0,1],[1,1],[0,0],[1,1],[0,1],[1,1]]}};
  function banda(ctx,out){ // instrumentos; cada nota se desconecta sola al terminar
    const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=nb.getChannelData(0);let s=11;for(let i=0;i<d.length;i++)d[i]=(s=s*16807%2147483647)/1073741824-1;
    const env=(g,t,a,v,l)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,Math.max(t+a,t+l*.6));g.gain.exponentialRampToValueAtTime(.0005,t+l)};
    const filtro=(tp,f,q,to)=>{const b=ctx.createBiquadFilter();b.type=tp;b.frequency.value=f;b.Q.value=q;b.connect(to);return b};
    const tono=(tipo,f,t,l,v,lp,a=.008,des=[0])=>{const g=ctx.createGain(),b=filtro('lowpass',lp,.7,g);g.connect(out);env(g,t,a,v,l);des.forEach((c,i)=>{const o=ctx.createOscillator();o.type=tipo;o.frequency.value=f;o.detune.value=c;o.connect(b);o.start(t);o.stop(t+l+.03);if(!i)o.onended=()=>g.disconnect()})};
    const ruido=(tp,f,q,t,l,v)=>{const g=ctx.createGain(),n=ctx.createBufferSource();g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+l);n.buffer=nb;n.connect(filtro(tp,f,q,g));n.start(t,(t*7.3)%.7,l+.02);n.onended=()=>g.disconnect()};
    const golpe=(f0,f1,t,l,v)=>{const g=ctx.createGain(),o=ctx.createOscillator();g.connect(out);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+l);o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+l*.6);o.connect(g);o.start(t);o.stop(t+l+.02);o.onended=()=>g.disconnect()};
    const acorde=([r,q],t,l,v,tipo,lp)=>{for(const i of q){let m=48+r+i;if(m<55)m+=12;tono(tipo,hz(m),t,l,v,lp,.006,[-5,5])}};
    return(p,paso,t)=>{const q=60/p.bpm/4,x=paso%16,blq=p.forma[Math.floor(paso/64)%p.forma.length],[ch,ml]=p.b[blq[0]],c=ch[Math.floor(paso/16)%4],[r,ints]=c,raiz=(r<4?36:24)+r+(r<4?0:0),n=blq[1]?ml.get(paso%64):null,baj=(m,l,v)=>tono('triangle',hz(m),t,l*q,v,700,.01);
      if(p.tipo==='bolero'){
        if(x===0)baj(raiz+12,6,.34);if(x===8)baj(raiz+7+(raiz<30?12:0),4,.26);if(x===12)baj(raiz+12,3,.24);
        if([2,6,10,14].includes(x)){const k=ints[(x>>2)%ints.length];tono('triangle',hz(60+(r+k)%12),t,q*3.4,.10,1800,.01)}
        if(x===4||x===12)acorde(c,t,q*3,.028,'triangle',1500);if(x%2===0)ruido('highpass',6500,.7,t,.045,x%8===4?.05:.025);if(x===6||x===14)golpe(320,250,t,.12,.10);
        if(n)tono('sawtooth',hz(n[0]),t,n[1]*q*.98,.052,1500,.04,[-7,7]);
      }else if(p.tipo==='cumbia'){
        if(x===0)baj(raiz+12,3.4,.40);if(x===8)baj(raiz+12+7-(r>7?12:0),1.8,.34);if(x===12)baj(raiz+12+ints[1],3,.34);
        if(x%8===4||x%8===6)acorde(c,t,q*1.3,.034,'square',1700);
        if(x%4===0)ruido('bandpass',4200,1.6,t,.13,.12);else if(x%4>1)ruido('bandpass',5200,2,t,.05,.07); // güiro
        if(x===0||x===8)golpe(120,48,t,.2,.42);if(x===4||x===12)golpe(330,235,t,.13,.18);if(x===14)golpe(250,180,t,.14,.20);if(paso%64>59)golpe(420-20*(paso%4),300,t,.1,.14);
        if(n)tono('square',hz(n[0]),t,n[1]*q*.92,.040,2300,.015,[-8,8]);
      }else{
        if(x%2===0)baj(raiz+12+(x%8===6?7:0)-(x%8===6&&r>7?12:0),1.8,.34);if(x%4===2)acorde(c,t,q*1.4,.034,'sawtooth',2200);
        if(x===0||x===8||x===10)golpe(140,46,t,.18,.50);if(x===4||x===12){ruido('bandpass',1900,.7,t,.14,.32);golpe(210,150,t,.09,.20)}ruido('highpass',7500,.7,t,.035,x%4===2?.09:.045);
        if(paso%64===0)ruido('highpass',4500,.5,t,.9,.14);if(paso%64>59)ruido('bandpass',1700,.8,t,.07,.24);
        if(n)tono('sawtooth',hz(n[0]),t,n[1]*q*.9,.052,2900,.008,[-9,9]);
      }}}
  /* --- en vivo --- */
  let vol=.6,g=null,toca=null,cual='menu',act='',sig=0,paso=0,dueno=null;try{const v=parseFloat(localStorage.getItem('cerro-a-fondo-musica'));if(v>=0&&v<=1)vol=v}catch(_){}
  function setVol(v){vol=Math.max(0,Math.min(1,v));try{localStorage.setItem('cerro-a-fondo-musica',vol)}catch(_){}}
  function update(){ // agenda un cuarto de segundo por delante
    const ctx=SND.ctx,M=SND.S;if(!ctx||!M||SND.muted||ctx.state!=='running')return;
    if(dueno!==ctx){dueno=ctx;act=''}
    const t=ctx.currentTime;if(act!==cual){if(g){const v=g;v.gain.cancelScheduledValues(t);v.gain.setTargetAtTime(0,t,.12);setTimeout(()=>v.disconnect(),1200)}g=ctx.createGain();g.gain.value=0;g.connect(M.mix);toca=banda(ctx,g);act=cual;paso=0;sig=t+.15}
    g.gain.setTargetAtTime(vol*vol*1.5*(car.on&&!MENU.open?.8:1),t,.08);if(vol===0){sig=Math.max(sig,t);if(sig<t+.02)sig=t+.02;return}
    const p=P[act],q=60/p.bpm/4;if(sig<t)sig=t+.03;while(sig<t+.25){toca(p,paso,sig);paso++;sig+=q}}
  return{P,banda,update,setVol,pon:n=>{cual=n},get vol(){return vol},get cual(){return cual},get titulo(){return P[cual].n}};
})();
