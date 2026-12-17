// ================== JOGADOR ==================
function cycleWeapon(){
  const pl=G.player;const owned=WORDER.filter(w=>w==='fists'||pl.ammo[w]!==undefined);
  let i=owned.indexOf(pl.weapon);pl.weapon=owned[(i+1)%owned.length];
  toast(WEAPONS[pl.weapon].name+(pl.weapon==='fists'?'':' · '+(pl.ammo[pl.weapon]||0)+' balas'),1.4);sfx('click',0,0,1);
}
function findTarget(x,y,facing,range,wide){
  let best=null,bs=1e18;const pl=G.player;
  const consider=(e,ex,ey,hostile)=>{
    const d=dist(x,y,ex,ey);if(d>range||d<1)return;
    const a=Math.atan2(ey-y,ex-x);const ad=Math.abs(angDiff(a,facing));
    if(!hostile&&ad>(wide?1.2:0.75))return;
    if(!los(x,y,ex,ey))return;
    const s=d*(1+ad*0.9)*(hostile?0.3:1);if(s<bs){bs=s;best={x:ex,y:ey,e}}
  };
  for(const p of G.peds){
    if(!p.alive||p===pl||p.car||p.invuln)continue;
    const hostile=(p.hostile&&p.pk!=='npc')||(p.pk==='cop'&&G.wanted>0)||(p.pk==='gang'&&p.state==='attack')||p.state==='fight';
    consider(p,p.x,p.y,hostile);
  }
  for(const c of G.cars){
    if(c.dead||c===pl.car)continue;
    const hostile=(c.spec.police&&c.driver&&G.wanted>0)||(c.mission&&c.driver&&c.driver.pk==='gang');
    if(hostile)consider(c,c.x,c.y,true);
  }
  if(G.heli)consider(G.heli,G.heli.x,G.heli.y,true);
  return best;
}
function punch(){
  const pl=G.player;pl.punchT=0.2;pl.fireCd=WEAPONS.fists.rate;
  let best=null,bd=48;
  for(const p of G.peds){if(!p.alive||p===pl||p.car)continue;const d=dist(pl.x,pl.y,p.x,p.y);if(d<bd){bd=d;best=p}}
  if(best)pl.a=Math.atan2(best.y-pl.y,best.x-pl.x);
  const fx=Math.cos(pl.a),fy=Math.sin(pl.a);let hit=false;
  for(const p of G.peds){
    if(!p.alive||p===pl||p.car)continue;
    const rx=p.x-pl.x,ry=p.y-pl.y,f=rx*fx+ry*fy,l=Math.abs(-rx*fy+ry*fx);
    if(f>0&&f<32&&l<17){hurtPed(p,WEAPONS.fists.dmg,pl,fx*170,fy*170);hit=true}
  }
  sfx(hit?'punch':'click',pl.x,pl.y,hit?1:0.3);
}
function playerFire(){
  const pl=G.player;if(pl.fireCd>0)return;
  const w=WEAPONS[pl.weapon];
  if(w.melee){punch();return}
  if(!(pl.ammo[pl.weapon]>0)){
    const alt=WORDER.slice().reverse().find(k=>k!=='fists'&&pl.ammo[k]>0);
    toast('Sem munição!',1.2);pl.weapon=alt||'fists';pl.fireCd=0.3;return;
  }
  const tgt=findTarget(pl.x,pl.y,CAM.yaw,w.range,false);
  const ang=tgt?Math.atan2(tgt.y-pl.y,tgt.x-pl.x):CAM.yaw;
  if(tgt){G.aimAt=tgt.e;G.aimT=0.35}
  pl.a=ang;pl.aimT=0.45;
  fireBullet(pl,pl.x+Math.cos(ang)*14,pl.y+Math.sin(ang)*14,ang,w);
  pl.ammo[pl.weapon]--;pl.fireCd=w.rate;
  G.cam.shake=Math.max(G.cam.shake,w.rocket?5:pl.weapon==='shotgun'||pl.weapon==='sniper'?4:1.2);
}
function driveBy(){
  const pl=G.player,c=pl.car;if(pl.fireCd>0)return;
  let wk=pl.weapon;
  if(wk==='fists'){wk=['smg','pistol','rifle','shotgun','sniper'].find(k=>pl.ammo[k]>0);if(!wk){pl.fireCd=0.5;toast('Sem arma para atirar do carro',1.4);return}}
  if(!(pl.ammo[wk]>0))return;
  const w=WEAPONS[wk];
  const tgt=findTarget(c.x,c.y,CAM.yaw,w.range*0.9,true);
  if(tgt){G.aimAt=tgt.e;G.aimT=0.35}
  const ang=tgt?Math.atan2(tgt.y-c.y,tgt.x-c.x):c.a;
  const off=c.spec.len/2+8;
  const ox=tgt?c.x+Math.cos(ang)*(c.spec.wid/2+8):c.x+Math.cos(c.a)*off,oy=tgt?c.y+Math.sin(ang)*(c.spec.wid/2+8):c.y+Math.sin(c.a)*off;
  fireBullet(pl,ox,oy,ang,w);pl.ammo[wk]--;pl.fireCd=w.rate*1.15;
}
function tryEnterExit(){
  const pl=G.player;if(!pl.alive||G.deadT>0||G.freeze||dialogOpen)return;
  if(pl.car){exitCar();return}
  let best=null,bd=1e9;
  for(const c of G.cars){if(c.dead)continue;const d=dist(pl.x,pl.y,c.x,c.y)-c.spec.len/2;if(d<bd){bd=d;best=c}}
  if(best&&bd<30)enterCar(best);else toast('Chegue mais perto de um carro',1.4);
}
function enterCar(c,silent){
  const pl=G.player;
  if(pl.down>0&&!silent)return;
  pl.down=0;c.down=0;
  if(c.burn>0&&!silent){toast('Esse carro está pegando fogo!');return}
  if(c.driver&&c.driver!==pl){
    const d=c.driver;const cr=c.crew;
    c.crew=0;bailOut(c,false);
    if(d.pk==='civ'){if(Math.random()<0.2){d.state='fight';d.fleeT=10}else{d.state='flee';d.fleeT=8;d.threat=pl}crimeSeen(2)}
    else if(d.pk==='cop'){d.state='chase';crime(4);setMinWanted(1);for(let k=0;k<cr;k++){const q=makePed('cop',d.x+rnd(-8,8),d.y+rnd(-8,8),{weapon:'pistol'});q.state='chase'}}
    else if(d.pk==='gang'){d.state='attack';d.hostile=true}
    G.stats.stolen++;sfx('jack',c.x,c.y,1);
  }
  c.driver=pl;pl.car=c;c.ai={mode:'player'};c.parked=false;c.siren=false;c.hold=false;
  pl.lastCar=c;pl.vx=pl.vy=0;
  if(!silent)sfx('door',c.x,c.y,1);
  if(!G.radioSet){G.radioSet=true;AU.station=1}
  if(AU.station>0&&!silent)toast('Rádio: '+STATIONS[AU.station]+'  (botão RÁDIO troca)',2.4);
}
function exitCar(silent){
  const pl=G.player,c=pl.car;if(!c)return;
  const fx=Math.cos(c.a),fy=Math.sin(c.a),off=c.spec.wid/2+12,lo=c.spec.len/2+12;
  const cands=[[fy*off,-fx*off],[-fy*off,fx*off],[fx*lo,fy*lo],[-fx*lo,-fy*lo]];
  let ox=cands[0][0],oy=cands[0][1];
  for(const[a,b]of cands){const[px,py]=circlePush(c.x+a,c.y+b,pl.r);if(!px&&!py&&!solidAt(c.x+a,c.y+b)){ox=a;oy=b;break}}
  pl.x=c.x+ox;pl.y=c.y+oy;pl.car=null;c.driver=null;c.ai={mode:'parked'};c.lastDriver=pl;c.throttle=0;c.steer=0;c.hb=false;
  pl.kx=pl.ky=0;pl.a=c.a;
  if(!silent)sfx('door',c.x,c.y,1);
}
function updatePlayer(dt){
  const pl=G.player;
  pl.fireCd-=dt;pl.aimT-=dt;
  const c=pl.car;
  if(!pl.alive||G.deadT>0||G.freeze||dialogOpen){
    pl.vx=pl.vy=0;
    if(c){c.throttle=0;c.steer=0;c.hb=true}
    return;
  }
  if(pl.down>0&&!c){pl.vx=pl.vy=0;return}
  // destrava: se ficou dentro de parede, vai para o ponto livre mais perto
  if(!c&&!pl.rag&&solidAt(pl.x,pl.y)){pl.stuckT=(pl.stuckT||0)+dt;if(pl.stuckT>0.5){const f=freeSpot(pl.x,pl.y);pl.x=f.x;pl.y=f.y;pl.stuckT=0}}else pl.stuckT=0;
  const mv=moveVec();
  if(c){
    if(mv.kb){
      const k=IN.keys;c.throttle=k.u?1:k.d?-1:0;c.steer=(k.r?1:0)-(k.l?1:0);
    }else if(mv.m>0.12){
      const fy=-mv.y,sx=mv.x;
      c.throttle=Math.abs(fy)<0.18?(Math.abs(sx)>0.3?0.35:0):clamp(fy*1.35,-1,1);
      c.steer=clamp(sx*1.35,-1,1);
    }else{c.throttle=0;c.steer=0}
    c.hb=IN.alt;
    if(IN.fire)driveBy();
    G.stats.dist+=c.speed*dt;
  }else{
    const sp=(IN.alt?135:100)*FOOT_K;
    const cy=Math.cos(CAM.yaw),sy=Math.sin(CAM.yaw);
    const fwd=-mv.y,side=mv.x;
    const wx=cy*fwd-sy*side,wy=sy*fwd+cy*side;
    pl.vx=wx*sp;pl.vy=wy*sp;
    if(mv.m>0.1&&pl.aimT<=0)pl.a=Math.atan2(wy,wx);
    if(mv.m>0.3&&CAM.lookT<=0&&fwd>0.2)CAM.yaw+=angDiff(pl.a,CAM.yaw)*dt*1.1*mv.m;
    pl.run=mv.m>0.7||IN.alt;
    if(IN.fire)playerFire();
  }
}
