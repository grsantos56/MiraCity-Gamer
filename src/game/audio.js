// ================== ÁUDIO (sintetizado) ==================
const AU={ctx:null,master:null,sfx:null,music:null,noise:null,on:true,engine:null,siren:null,station:0,nextNote:0,step:0,timer:null};
const STATIONS=['Rádio desligado','Sol FM · tropical','Neon 89 · synthwave','Batida Porto · funk'];
function audioInit(){
  if(AU.ctx)return;
  try{
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
    AU.ctx=new C();
    AU.master=AU.ctx.createGain();AU.master.gain.value=AU.on?0.8:0;AU.master.connect(AU.ctx.destination);
    const comp=AU.ctx.createDynamicsCompressor();comp.connect(AU.master);
    AU.sfx=AU.ctx.createGain();AU.sfx.gain.value=0.9;AU.sfx.connect(comp);
    AU.music=AU.ctx.createGain();AU.music.gain.value=0.0;AU.music.connect(comp);
    const len=AU.ctx.sampleRate;AU.noise=AU.ctx.createBuffer(1,len,AU.ctx.sampleRate);
    const d=AU.noise.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;
    // motor
    const eo=AU.ctx.createOscillator();eo.type='sawtooth';eo.frequency.value=50;
    const ef=AU.ctx.createBiquadFilter();ef.type='lowpass';ef.frequency.value=380;
    const eg=AU.ctx.createGain();eg.gain.value=0;
    eo.connect(ef);ef.connect(eg);eg.connect(AU.sfx);eo.start();
    AU.engine={o:eo,f:ef,g:eg};
    // sirene
    const so=AU.ctx.createOscillator();so.type='triangle';so.frequency.value=700;
    const sg=AU.ctx.createGain();sg.gain.value=0;so.connect(sg);sg.connect(AU.sfx);so.start();
    AU.siren={o:so,g:sg};
    AU.timer=setInterval(musicTick,30);
  }catch(e){AU.ctx=null}
}
function audioResume(){if(AU.ctx&&AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{})}
function setSound(on){AU.on=on;if(AU.master)AU.master.gain.setTargetAtTime(on?0.8:0,AU.ctx.currentTime,0.05)}
function env(g,t,a,peak,d){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)}
function noiseHit(t,dur,freq,type,vol,q,dest){
  const s=AU.ctx.createBufferSource();s.buffer=AU.noise;
  const f=AU.ctx.createBiquadFilter();f.type=type||'lowpass';f.frequency.value=freq;f.Q.value=q||0.7;
  const g=AU.ctx.createGain();env(g,t,0.003,vol,dur);
  s.connect(f);f.connect(g);g.connect(dest||AU.sfx);s.start(t,Math.random()*0.5);s.stop(t+dur+0.05);
  return f;
}
function tone(t,freq,dur,type,vol,dest,slideTo){
  const o=AU.ctx.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(slideTo,t+dur);
  const g=AU.ctx.createGain();env(g,t,0.005,vol,dur);
  o.connect(g);g.connect(dest||AU.sfx);o.start(t);o.stop(t+dur+0.05);
}
function sfx(name,x,y,vol){
  if(!AU.ctx||!AU.on)return;
  let v=vol===undefined?1:vol;
  if(x||y){const d=dist(x,y,G.cam.x,G.cam.y);if(d>1100)return;v*=clamp(1-d/1100,0,1)}
  if(v<0.02)return;
  const t=AU.ctx.currentTime;
  switch(name){
    case'pistol':noiseHit(t,0.16,1800,'lowpass',0.7*v);tone(t,160,0.08,'square',0.15*v,null,60);break;
    case'smg':noiseHit(t,0.09,2400,'lowpass',0.5*v);break;
    case'shotgun':noiseHit(t,0.35,900,'lowpass',0.95*v);tone(t,90,0.2,'square',0.2*v,null,40);break;
    case'rifle':noiseHit(t,0.14,1500,'lowpass',0.75*v);tone(t,120,0.07,'square',0.16*v,null,45);break;
    case'sniper':noiseHit(t,0.55,1300,'lowpass',1.0*v);tone(t,110,0.25,'square',0.2*v,null,35);break;
    case'rpg':noiseHit(t,0.5,600,'bandpass',0.6*v,1.5);tone(t,220,0.4,'sawtooth',0.12*v,null,80);break;
    case'explode':noiseHit(t,1.3,500,'lowpass',1.0*v);tone(t,70,0.9,'sine',0.6*v,null,30);break;
    case'punch':noiseHit(t,0.08,600,'lowpass',0.6*v);tone(t,120,0.08,'sine',0.4*v,null,60);break;
    case'punchH':noiseHit(t,0.12,380,'lowpass',0.85*v);noiseHit(t,0.03,2200,'highpass',0.16*v);tone(t,85,0.13,'sine',0.55*v,null,42);break;
    case'block':noiseHit(t,0.06,900,'bandpass',0.4*v,1);break;
    case'whoosh':noiseHit(t,0.11,1100,'bandpass',0.16*v,1.2);break;
    case'hit':noiseHit(t,0.12,500,'lowpass',0.6*v);break;
    case'crash':noiseHit(t,0.35,1200,'bandpass',0.8*v,0.8);noiseHit(t,0.2,3000,'highpass',0.25*v);break;
    case'horn':tone(t,392,0.35,'square',0.09*v);tone(t,494,0.35,'square',0.07*v);break;
    case'cash':tone(t,1318,0.08,'square',0.08*v);tone(t+0.07,1760,0.12,'square',0.08*v);break;
    case'pickup':tone(t,660,0.08,'triangle',0.2*v);tone(t+0.08,990,0.14,'triangle',0.2*v);break;
    case'jack':noiseHit(t,0.15,900,'lowpass',0.6*v);tone(t,200,0.1,'square',0.1*v,null,90);break;
    case'door':noiseHit(t,0.1,800,'lowpass',0.5*v);tone(t,90,0.06,'sine',0.3*v);break;
    case'click':tone(t,900,0.04,'square',0.06*v);break;
    case'beep':tone(t,880,0.16,'square',0.12*v);break;
    case'go':tone(t,1320,0.5,'square',0.14*v);break;
    case'alert':for(let k=0;k<3;k++){tone(t+k*0.22,880,0.18,'square',0.1*v);tone(t+k*0.22+0.11,660,0.1,'square',0.1*v)}break;
    case'start':[523,659,784].forEach((f,k)=>tone(t+k*0.1,f,0.25,'triangle',0.2*v));break;
    case'mission':[523,659,784,1046].forEach((f,k)=>tone(t+k*0.12,f,0.35,'triangle',0.22*v));tone(t+0.5,1046,0.6,'square',0.06*v);break;
    case'fail':[392,330,262].forEach((f,k)=>tone(t+k*0.18,f,0.35,'triangle',0.22*v));break;
  }
}
let sirenPhase=0;
function audioUpdate(dt){
  if(!AU.ctx)return;
  const t=AU.ctx.currentTime;const pl=G.player;
  const c=pl&&pl.car;
  if(c&&!c.dead&&AU.on&&!G.paused){
    const sp=Math.abs(c.vf||0);const gr=c.gear||1,g=c.spin?Math.min(1,(c.rpm||0)+0.5):(c.rpm||0);
    AU.engine.o.frequency.setTargetAtTime(36+g*58+(gr-1)*6+Math.abs(c.throttle)*10-(c.shiftT>0?14:0),t,c.shiftT>0?0.03:0.05);
    AU.engine.f.frequency.setTargetAtTime(300+sp*1.2,t,0.1);
    AU.engine.g.gain.setTargetAtTime(0.05+Math.abs(c.throttle)*0.05,t,0.08);
  }else AU.engine.g.gain.setTargetAtTime(0,t,0.08);
  // sirene mais próxima
  let best=1e9;
  for(const k of G.cars)if(k.siren&&!k.dead){const d=dist(k.x,k.y,G.cam.x,G.cam.y);if(d<best)best=d}
  sirenPhase+=dt;
  const sv=best<1000&&!G.paused?0.06*(1-best/1000):0;
  AU.siren.g.gain.setTargetAtTime(sv,t,0.1);
  AU.siren.o.frequency.setTargetAtTime(700+260*Math.sin(sirenPhase*TAU*0.7),t,0.03);
  // rádio dentro do carro; na rua, o paredão de som do carro mais próximo
  if(c&&c.spec.som)c.mudo=AU.station===0;
  let mv=0;AU.play=0;
  if(!G.paused&&AU.on){
    if(c&&AU.station>0){AU.play=AU.station;mv=c.spec.som?0.6:0.42}
    else{let o=null,bd=SOM_R;for(const k of G.cars)if(k.spec.som&&!k.dead&&!k.mudo&&k!==c){const d=dist(k.x,k.y,G.cam.x,G.cam.y);if(d<bd){bd=d;o=k}}
      if(o){AU.play=o.spec.som;mv=0.5*(1-bd/SOM_R)**2*(c?0.5:1)}}
  }
  AU.music.gain.setTargetAtTime(mv,t,0.25);
}
// ---------- rádio ----------
const SOM_R=520; // alcance do paredão (52 m)
const NOTE=n=>440*Math.pow(2,(n-69)/12);
function musicTick(){
  const sn=AU.play||0;if(!AU.ctx||!sn)return;
  const ctx=AU.ctx;const bpm=[0,118,100,128][sn];const st=60/bpm/4;
  if(AU.nextNote<ctx.currentTime-0.2)AU.nextNote=ctx.currentTime+0.05;
  while(AU.nextNote<ctx.currentTime+0.15){playStep(sn,AU.step,AU.nextNote,st);AU.step=(AU.step+1)%128;AU.nextNote+=st}
}
function kick(t,v){const o=AU.ctx.createOscillator();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(42,t+0.18);const g=AU.ctx.createGain();env(g,t,0.002,v,0.28);o.connect(g);g.connect(AU.music);o.start(t);o.stop(t+0.35)}
function playStep(s,step,t,st){
  const b=step%16,bar=Math.floor(step/16)%8;
  if(s===1){ // tropical
    const prog=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]];const ch=prog[Math.floor(bar/2)%4];
    if(b%4===0)kick(t,0.7);
    if(b%4===2)noiseHit(t,0.05,7000,'highpass',0.18,0.7,AU.music);
    if(b===4||b===12)noiseHit(t,0.12,1800,'bandpass',0.25,1.2,AU.music);
    const bass=[0,0,12,0,0,7,0,12];if(b%2===0)tone(t,NOTE(ch[0]-24+bass[(b/2)|0]),st*1.6,'sawtooth',0.12,AU.music);
    if([2,6,10,14].includes(b))ch.forEach(n=>tone(t,NOTE(n+12),st*1.2,'triangle',0.05,AU.music));
    const mel=[76,0,74,72,0,69,0,72,74,0,76,0,79,0,76,0];if(bar%2===1&&mel[b])tone(t,NOTE(mel[b]),st*1.8,'square',0.035,AU.music);
  }else if(s===2){ // synthwave
    const prog=[[45,52,57],[41,48,53],[43,50,55],[40,47,52]];const ch=prog[Math.floor(bar/2)%4];
    if(b===0||b===8)kick(t,0.8);
    if(b===4||b===12)noiseHit(t,0.25,1500,'bandpass',0.4,0.6,AU.music);
    if(b%2===0)noiseHit(t,0.03,8000,'highpass',0.1,0.7,AU.music);
    tone(t,NOTE(ch[0]-12+(b%2?12:0)),st*0.9,'sawtooth',0.07,AU.music);
    const arp=[0,1,2,1];tone(t,NOTE(ch[arp[b%4]]+24),st*0.8,'square',0.03,AU.music);
    if(b===0)ch.forEach(n=>tone(t,NOTE(n+12),st*14,'sawtooth',0.02,AU.music));
  }else if(s===3){ // batida
    const kp=[1,0,0,1,0,0,1,0,0,0,1,0,0,1,0,0];
    if(kp[b])kick(t,0.85);
    if(b===4||b===12)noiseHit(t,0.09,2500,'bandpass',0.45,1,AU.music);
    if(b%2===1)noiseHit(t,0.03,9000,'highpass',0.12,0.7,AU.music);
    const lead=[64,0,64,0,67,0,64,62,0,60,0,62,0,64,0,0];if(lead[b]&&bar%4<2)tone(t,NOTE(lead[b]),st*1.2,'square',0.04,AU.music);
    if(b%4===0)tone(t,NOTE([40,40,43,38][Math.floor(bar/2)%4]),st*2,'sine',0.25,AU.music);
  }
}
function nextStation(){
  AU.station=(AU.station+1)%STATIONS.length;AU.step=0;
  toast('Rádio: '+STATIONS[AU.station]);
}
