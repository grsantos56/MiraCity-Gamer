// ================== LOOP ==================
let lastDistT=0;
function update(dt){
  G.clock+=dt;G.stats.play+=dt;
  G.time+=dt*(G.time>1020&&G.time<1170?0.5:1);if(G.time>=1440)G.time-=1440;
  updatePlayer(dt);
  updateCareers(dt);
  for(const c of G.cars){
    if(c.hold){c.throttle=0;c.steer=0;c.hb=true}else aiUpdateCar(c,dt);
    carPhysics(c,dt);updateCarFire(c,dt);
  }
  const cs=G.cars;
  for(let i=0;i<cs.length;i++)for(let j=i+1;j<cs.length;j++){const a=cs[i],b=cs[j];const dx=a.x-b.x,dy=a.y-b.y;if(dx*dx+dy*dy<4900)carCarCollide(a,b)}
  for(const p of G.peds)updatePed(p,dt);
  for(const c of cs){for(const p of G.peds){if(!p.alive||p.car)continue;const dx=p.x-c.x,dy=p.y-c.y;if(dx*dx+dy*dy<3600)pedCarCollide(p,c)}}
  const ps=G.peds;
  for(let i=0;i<ps.length;i++){const a=ps[i];if(!a.alive||a.car)continue;for(let j=i+1;j<ps.length;j++){const b=ps[j];if(!b.alive||b.car)continue;const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;const sep=a.foe===b||b.foe===a?6.2:16;if(d2<sep*sep&&d2>0.01){const d=Math.sqrt(d2),p=(sep-d)/2/d;a.x-=dx*p;a.y-=dy*p;b.x+=dx*p;b.y+=dy*p}}}
  dodgeCars();updateFlow(dt);
  updateBullets(dt);updateParticles(dt);updatePickups(dt);
  managePolice(dt);updateHeli(dt);updateWanted(dt);
  manageSpawns(dt);
  updateMission(dt);checkTriggers();
  updateGPS(dt);G.aimT=(G.aimT||0)-dt;
  lastDistT-=dt;if(lastDistT<=0){lastDistT=0.7;const f=G.player.car||G.player;const d=streetAt(f.x,f.y);if(d&&d!==G.lastDist){G.lastDist=d;showZone(d)}}
  G.hurt=Math.max(0,G.hurt-dt*0.9);if(G.fade>0)G.fade=Math.max(0,G.fade-dt*1.1);
  if(G.deadT>0){G.player.alive=G.deadKind==='busted';G.deadT-=dt;if(G.deadT<=0)respawn()}
  G.saveT=(G.saveT||0)+dt;if(G.saveT>25){G.saveT=0;saveGame()}
}
function respawn(){
  const busted=G.deadKind==='busted';
  if(M)failMission(busted?'Você foi preso':'Você foi derrubado');
  const pl=G.player;
  if(pl.car){pl.car.driver=null;pl.car.ai={mode:'parked'};pl.car=null}
  const P=busted?PLACES.pol:PLACES.hosp;
  pl.alive=true;pl.hp=100;pl.armor=0;pl.kx=pl.ky=0;pl.down=0;pl.rag=false;pl.rgImp=null;pl.rdP=null;pl.svx=pl.svy=0;pl.vx=pl.vy=0;
  const fee=Math.min(G.money,busted?300:150);G.money-=fee;
  if(busted){for(const k of Object.keys(pl.ammo))pl.ammo[k]=Math.floor(pl.ammo[k]/2)}
  clearWanted();if(G.heli)G.heli.leaving=true;
  for(const p of G.peds)if(p.pk==='cop'&&!p.car&&p.alive){p.state='wander';p.arrest=0}
  for(const c of G.cars)if(c.spec.police&&c.driver&&c.ai.mode==='police'){c.siren=false;trafficFromHere(c)}
  G.deadT=0;G.deadKind=null;G.fade=1;G.cam.x=pl.x;G.cam.y=pl.y;CAM.init=false;const sp=spawnSpot(P);pl.x=sp.x;pl.y=sp.y;CAM.yaw=sp.a;pl.a=sp.a;
  toast(busted?'Fiança: -'+fmtMoney(fee)+' e metade da munição':'Conta do hospital: -'+fmtMoney(fee),3);
  saveGame();
}
let last=performance.now();
// qualidade automática: ajusta a resolução aos poucos, para baixo e para cima, pela mediana do tempo de quadro
// (uma travada isolada não conta). As texturas nunca são reduzidas; efeitos e sombras só saem em último caso.
const AQ={dts:[],t:0,slow:0,fast:0,wait:6,scale:1,warm:3};
function setScale(v){AQ.scale=v;DPR=Math.min(window.devicePixelRatio||1,MAXDPR)*v;resize3D()}
function autoQuality(dt){
  if(G.paused||dialogOpen)return;
  if(AQ.warm>0){AQ.warm-=dt;return}
  AQ.dts.push(dt);AQ.t+=dt;if(AQ.t<1)return;
  const a=AQ.dts.sort((x,y)=>x-y),m=a[a.length>>1];AQ.dts=[];AQ.t=0;
  AQ.slow=m>0.0225?AQ.slow+1:0;AQ.fast=m<0.0178?AQ.fast+1:0;
  if(AQ.slow>=2){
    AQ.slow=0;if(AQ.rose){AQ.wait=Math.min(60,AQ.wait*2);AQ.rose=false}
    const low=(gfxLevel()===0||G.gfxLocked)?0.65:0.75;
    if(AQ.scale>low+0.01)setScale(Math.max(low,AQ.scale-(m>0.033?0.15:0.08)));
    else if(m>0.03&&!G.gfxLocked&&gfxLevel()>0){applyGfxLevel(gfxLevel()-1);toast('Gráficos ajustados para rodar liso',2)}
  }else if(AQ.fast>=AQ.wait&&AQ.scale<1){AQ.fast=0;AQ.rose=true;setScale(Math.min(1,AQ.scale+0.08))}
}
function frame(now){
  requestAnimationFrame(frame);
  let dt=(now-last)/1000;last=now;if(dt>0.1)dt=0.1;if(dt<=0)return;
  if(G.mode!=='play')return;
  if(!G.paused&&!dialogOpen){
    const n=dt>1/40?2:1;for(let i=0;i<n;i++)update(dt/n);
  }else if(dialogOpen){G.clock+=dt;updateParticles(dt*0.3)}
  audioUpdate(dt);
  autoQuality(dt);render3D(dt);drawHUD(hctx);
  updateButtons();
}
let lastBtnState='';
function updateButtons(){
  const pl=G.player;const inCar=!!pl.car;
  const st=inCar+'|'+pl.weapon;
  if(st===lastBtnState)return;lastBtnState=st;
  $('lEnter').textContent=inCar?'SAIR':'ENTRAR';
  $('lAlt').textContent=inCar?'FREIO':'CORRER';
  $('iAlt').style.display=inCar?'none':'';
  $('bRadio').style.display=inCar?'flex':'none';
  $('lFire').textContent=pl.weapon==='fists'&&!inCar?'SOCAR':'ATIRAR';
  $('lWeap').textContent={fists:'PUNHO',pistol:'PISTOLA',smg:'SMG',shotgun:'ESCOPETA',rifle:'FUZIL',sniper:'PRECISÃO',rpg:'RPG'}[pl.weapon]||'ARMA';
}
