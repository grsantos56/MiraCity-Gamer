// ================== TIROS ==================
// ponta do cano por arma: à frente, para a direita e altura
const MUZZLE={pistol:[7.5,0.2,14.3],smg:[8,1.3,14.6],shotgun:[10,1.3,14.3],rifle:[10,1.3,14.6],sniper:[12,1.3,14.5],rpg:[10,2,15.6]};
function fireBullet(owner,x,y,ang,w,spread){
  const n=w.pellets||1;owner.shotAt=G.clock;
  const mul=owner.pk==='player'?1:NPC_DMG;
  for(let k=0;k<n;k++){
    const a=ang+rnd(-1,1)*(spread!==undefined?spread:w.spread||0);
    G.bullets.push({x,y,px:x,py:y,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,life:w.range/w.speed,dmg:w.dmg*mul,owner,rocket:!!w.rocket});
  }
  // clarão na ponta do cano (a pé); de dentro do carro, na janela
  const mz=!owner.car&&MUZZLE[w.snd],ca=Math.cos(ang),sa=Math.sin(ang);
  part(mz?owner.x+ca*mz[0]-sa*mz[1]:x,mz?owner.y+sa*mz[0]+ca*mz[1]:y,ca*40,sa*40,0.06,w.rocket?14:9,'rgba(255,230,140,1)','flash');
  if(mz)G.parts[G.parts.length-1].h=mz[2];
  sfx(w.snd||'pistol',x,y,owner.pk==='player'?1:0.55);
  // reação ao barulho
  for(const p of G.peds){
    if(!p.alive||p.car||p.pk!=='civ')continue;
    if(dist2(p.x,p.y,x,y)<340*340){p.state='flee';p.threat=owner;p.fleeT=rnd(5,9)}
  }
  if(owner.pk==='player'){
    G.shotT-=0;if(G.clock-G.lastShotCrime>1.2||!G.lastShotCrime){G.lastShotCrime=G.clock;crimeSeen(1,G.wanted>0)}
  }
}
function updateBullets(dt){
  const pl=G.player;
  for(let i=G.bullets.length-1;i>=0;i--){
    const b=G.bullets[i];
    b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
    let dead=b.life<=0;
    if(b.rocket&&Math.random()<0.8)part(b.px,b.py,rnd(-15,15),rnd(-15,15),0.7,rnd(5,9),'rgba(200,200,200,0.55)','smoke');
    // parede
    if(!dead){
      const len=dt*Math.hypot(b.vx,b.vy),n=Math.max(1,Math.ceil(len/10));
      for(let s=1;s<=n;s++){
        const x=lerp(b.px,b.x,s/n),y=lerp(b.py,b.y,s/n),t=tileAt(x,y);
        if(t===TB||t===TF){dead=true;b.x=x;b.y=y;if(b.rocket)explode(x,y,b.owner);else sparks(x,y,3);break}
      }
    }
    if(!dead){
      for(const p of G.peds){
        if(!p.alive||p.car||p===b.owner)continue;
        if(b.owner.pk!=='player'&&p.pk===b.owner.pk)continue;
        if(b.owner.pk==='gang'&&p.pk!=='player'&&p.pk!=='cop')continue;
        if(Math.abs(p.x-b.x)>40&&Math.abs(p.x-b.px)>40)continue;
        if(segPointDist2(b.px,b.py,b.x,b.y,p.x,p.y)<(p.r+2)*(p.r+2)){
          if(b.rocket){explode(b.x,b.y,b.owner);dead=true;break}
          hurtPed(p,b.dmg,b.owner,b.vx*0.05,b.vy*0.05);blood(p.x,p.y,4);dead=true;break;
        }
      }
    }
    if(!dead){
      for(const c of G.cars){
        if(c.dead||c===b.owner.car)continue;
        if(Math.abs(c.x-b.x)>60&&Math.abs(c.y-b.y)>60)continue;
        const r=c.spec.wid/2+2;let hit=false;
        for(const[cx,cy]of carCircles(c))if(segPointDist2(b.px,b.py,b.x,b.y,cx,cy)<r*r){hit=true;break}
        if(hit){
          if(b.rocket){explode(b.x,b.y,b.owner);dead=true;break}
          c.lastHitBy=b.owner;
          carDamage(c,b.dmg*0.55,b.owner);sparks(b.x,b.y,2,'#fff2b0');dead=true;
          if(c.driver){
            if(c.driver.pk==='player')hurtPed(pl,b.dmg*0.3,b.owner);
            else if(b.owner.pk==='player'){
              if(c.driver.pk==='civ'){if(c.ai.mode==='traffic')c.ai.panic=8;if(Math.random()<0.15)bailOut(c,true)}
              if(c.spec.police){crime(2);setMinWanted(1)}
              if(c.driver&&c.driver.pk!=='civ'&&c.driver.pk!=='cop'&&Math.random()<0.04){hurtPed(c.driver,b.dmg,b.owner)}
            }
          }
          break;
        }
      }
    }
    if(!dead&&G.heli&&b.owner.pk==='player'&&dist2(b.x,b.y,G.heli.x,G.heli.y)<30*30){
      if(b.rocket)explode(b.x,b.y,b.owner);else{heliDamage(G.heli,b.dmg,b.owner);sparks(b.x,b.y,3)}dead=true;
    }
    if(dead)G.bullets.splice(i,1);
  }
}

// ================== DANO ==================
let RG_SEQ=0;
// impulso físico numa pessoa (vira boneco de pano quando a malha está por perto)
function knockPed(p,vx,vy,vz,mode,down){
  p.rgImp={vx,vy,vz,mode,t:++RG_SEQ};p.rgT=G.clock;
  if(p.alive&&down!==false&&mode!=='shot'&&!p.car&&!(p.pk==='player'&&(G.god||G.deadT>0))){p.down=Math.max(p.down||0,2.4);p.kx=vx*0.35;p.ky=vy*0.35}
}
function hurtPed(p,dmg,src,kx,ky){
  if(!p.alive||dmg<=0)return;
  p.hitAt=G.clock+Math.random()*1e-4;
  if(p.pk==='player'){
    if(G.god||G.deadT>0)return;
    if(p.armor>0){const a=Math.min(p.armor,dmg*0.75);p.armor-=a;dmg-=a}
    p.hp-=dmg;G.hurt=Math.min(1,G.hurt+0.35);
    if(kx&&!p.car){p.kx+=kx*0.5;p.ky+=ky*0.5}
    if(p.hp<=0){p.hp=0;playerDie()}
    return;
  }
  if(p.invuln){p.kx+=(kx||0)*0.3;p.ky+=(ky||0)*0.3;return}
  if(p.maxDmg)dmg=Math.min(dmg,p.maxDmg);
  if(p.armor>0){const a=Math.min(p.armor,dmg*0.6);p.armor-=a;dmg-=a}
  p.hp-=dmg;p.kx+=kx||0;p.ky+=ky||0;
  const byP=src&&src.pk==='player';
  if(byP){
    if(p.pk==='civ'&&p.state!=='fight'){if(Math.random()<0.18&&!p.car&&dmg<30){p.state='fight';p.fleeT=12;p.threat=src;p.strafe=Math.random()<0.5?1:-1}else{p.state='flee';p.threat=src;p.fleeT=rnd(7,11)}crimeSeen(1)}
    if(p.pk==='cop'){crime(3);setMinWanted(1);if(p.state!=='chase')p.state='chase'}
    if(p.pk==='gang'&&(p.state==='guard'||p.state==='wander')){p.state='attack';alertGroup(p)}
    if(p.onHurt)p.onHurt(p,src);
  }
  if(p.hp<=0)killPed(p,src);
}
function killPed(p,src){
  p.alive=false;p.dead=0;p.vx=p.vy=0;
  if(!(p.rgT>G.clock-0.05))knockPed(p,p.kx*1.4,p.ky*1.4,18,'shot');
  decal({type:'blood',x:p.x+rnd(-3,3),y:p.y+rnd(-3,3),r:rnd(9,14),life:35});
  const byP=src&&src.pk==='player';
  if(!p.mission||p.dropCash){
    if(p.pk==='civ'&&Math.random()<0.7)addPickup('cash',p.x+rnd(-6,6),p.y+rnd(-6,6),{amt:rndi(5,45)});
    if(p.pk==='cop'||p.pk==='gang'){if(p.weapon&&p.weapon!=='fists')addPickup('ammo',p.x+rnd(-6,6),p.y+rnd(-6,6),{weapon:p.weapon,amt:p.weapon==='smg'?40:p.weapon==='shotgun'?8:p.weapon==='rifle'?30:18});if(Math.random()<0.5)addPickup('cash',p.x+rnd(-8,8),p.y+rnd(-8,8),{amt:rndi(20,90)})}
  }
  if(M&&p.mission===M)M.kills=(M.kills||0)+1;
  if(byP){
    G.stats.kills++;
    if(p.pk==='civ'){crime(3);setMinWanted(1)}
    if(p.pk==='cop'){crime(6);setMinWanted(2);G.stats.cops++}
  }
  if(p.onDeath)p.onDeath(p,src);
}
function bustPlayer(){
  if(G.deadT>0||G.god)return;
  G.deadT=4;G.deadKind='busted';G.player.hp=Math.max(1,G.player.hp);
  sfx('fail',0,0,1);
  bigMsg('PRESO','A polícia te pegou','bad',3.6);
}
function playerDie(){
  if(G.deadT>0)return;
  G.deadT=4;G.deadKind='dead';sfx('fail',0,0,1);
  bigMsg('ELIMINADO','Você foi derrubado','bad',3.6);
}

// ================== CRIME / PROCURADO ==================
function copNear(r){
  const pl=G.player,f=pl.car||pl;
  for(const p of G.peds)if(p.alive&&p.pk==='cop'&&dist2(p.x,p.y,f.x,f.y)<r*r&&los(p.x,p.y,f.x,f.y))return true;
  return false;
}
function crimeSeen(pts,always){if(always||copNear(440))crime(pts)}
function crime(pts){
  if(G.noWanted)return;
  G.wantedPts=Math.min(60,G.wantedPts+pts);updateWantedLevel();
}
function setMinWanted(l){
  if(G.noWanted)return;
  if(G.wantedPts<WANT_TH[l])G.wantedPts=WANT_TH[l];
  updateWantedLevel();G.unseen=0;const t=G.player.car||G.player;G.lastSeen={x:t.x,y:t.y};
}
function updateWantedLevel(){
  let l=0;for(let k=1;k<=5;k++)if(G.wantedPts>=WANT_TH[k])l=k;
  if(l>G.wanted){G.unseen=0;const t=G.player.car||G.player;G.lastSeen={x:t.x,y:t.y};if(G.wanted===0)sfx('alert',0,0,0.8)}
  G.wanted=l;
}
function clearWanted(){G.wanted=0;G.wantedPts=0;G.unseen=0;G.lastSeen=null}
function evadeTime(){return 5+G.wanted*2.6}
function updateWanted(dt){
  if(G.wanted===0)return;
  let seen=false;
  for(const p of G.peds)if(p.alive&&p.pk==='cop'&&p.sees){seen=true;break}
  if(!seen&&G.heli&&!G.heli.leaving){const t=G.player.car||G.player;if(dist(G.heli.x,G.heli.y,t.x,t.y)<330)seen=true}
  if(seen){G.unseen=0;const t=G.player.car||G.player;G.lastSeen={x:t.x,y:t.y}}
  else{
    G.unseen+=dt;
    if(G.unseen>evadeTime()){
      G.unseen=0;const nl=G.wanted-1;G.wantedPts=nl>0?WANT_TH[nl]:0;updateWantedLevel();
      if(G.wanted===0)toast('Você despistou a polícia!');
    }
  }
}

// ================== POLÍCIA E HELICÓPTERO ==================
function laneSpot(e,s,fw){
  const p=pointAt(e,s);const dx=fw?p.dx:-p.dx,dy=fw?p.dy:-p.dy;const off=e.hw*0.46;
  const n=e.pts.length;
  return{x:p.x-dy*off,y:p.y+dx*off,a:Math.atan2(dy,dx),ei:e.idx,fw,k:fw?p.k:n-p.k};
}
function randomLane(px,py,r0,r1,needOff,filter){
  const set=[...edgesNear(px,py,r1)];
  for(let tries=0;tries<16&&set.length;tries++){
    const e=RG.edges[pick(set)];if(!e.main||(filter&&!filter(e)))continue;
    const fw=Math.random()<0.5;const s=e.len>300?rnd(120,e.len-120):rnd(20,Math.max(21,e.len-20)); /* longe das esquinas */
    const L=laneSpot(e,s,fw);const d=dist(L.x,L.y,px,py);
    if(d<r0||d>r1)continue;if(needOff&&inView(L.x,L.y,60))continue;
    if(G.cars.some(c=>dist2(c.x,c.y,L.x,L.y)<80*80))continue;
    return L;
  }
  return null;
}
// com 5 estrelas, parte da tropa de choque vem de fuzil
function swatGun(){return G.wanted>=5&&Math.random()<0.4?'rifle':'smg'}
function spawnPoliceCar(){
  const pl=G.player.car||G.player;
  const L=randomLane(pl.x,pl.y,650,1300,true);if(!L)return null;
  const swat=G.wanted>=4&&Math.random()<0.45;
  const c=makeCar(swat?'blindado':'policia',L.x,L.y,L.a);
  const cop=makePed('cop',L.x,L.y,{weapon:swat?swatGun():'pistol',hp:swat?120:80,armor:swat?50:0});
  cop.car=c;c.driver=cop;c.crew=1;c.siren=true;c.ai={mode:'police'};
  c.vx=Math.cos(L.a)*200;c.vy=Math.sin(L.a)*200;
  return c;
}

function managePolice(dt){
  G.policeT-=dt;
  if(G.policeT>0)return;G.policeT=2.2;
  const want=[0,1,2,3,4,6][G.wanted];
  let n=0;for(const c of G.cars)if(c.spec.police&&!c.dead&&c.driver&&c.ai.mode==='police')n++;
  let foot=0;for(const p of G.peds)if(p.alive&&p.pk==='cop'&&!p.car)foot++;
  if(n+Math.floor(foot/2)<want)spawnPoliceCar();
  // helicóptero
  if(G.wanted>=4&&!G.heli){const pl=G.player;const a=rnd(0,TAU);G.heli={x:pl.x+Math.cos(a)*900,y:pl.y+Math.sin(a)*900,a:0,vx:0,vy:0,hp:380,cool:3,rot:0,leaving:false,t:0}}
  if(G.heli&&G.wanted<3)G.heli.leaving=true;
}
function updateHeli(dt){
  const h=G.heli;if(!h)return;
  h.rot+=dt*30;h.t+=dt;
  const pl=G.player.car||G.player;
  let tx,ty;
  if(h.leaving){const a=Math.atan2(h.y-pl.y,h.x-pl.x);tx=h.x+Math.cos(a)*500;ty=h.y+Math.sin(a)*500}
  else{const a=h.t*0.6;tx=pl.x+Math.cos(a)*170+(pl.vx||0)*0.6;ty=pl.y+Math.sin(a)*170+(pl.vy||0)*0.6}
  const dx=tx-h.x,dy=ty-h.y,d=Math.hypot(dx,dy)||1;
  const sp=Math.min(320,d*1.2);
  h.vx=lerp(h.vx,dx/d*sp,dt*1.5);h.vy=lerp(h.vy,dy/d*sp,dt*1.5);
  h.x+=h.vx*dt;h.y+=h.vy*dt;h.a=Math.atan2(pl.y-h.y,pl.x-h.x);
  if(h.leaving&&dist(h.x,h.y,pl.x,pl.y)>1600){G.heli=null;return}
  if(!h.leaving&&G.wanted>=4){
    h.cool-=dt;
    if(h.cool<=0&&dist(h.x,h.y,pl.x,pl.y)<450){
      h.burst=(h.burst||0)+1;h.cool=h.burst%4===0?2.4:0.14;
      const fake={pk:'cop',x:h.x,y:h.y,car:null};
      const ang=Math.atan2(pl.y-h.y,pl.x-h.x);
      fireBullet(fake,h.x,h.y,ang,{dmg:14,speed:1000,range:600,spread:0.12,snd:'smg'});
    }
  }
}
function heliDamage(h,amt,src){
  h.hp-=amt;
  if(h.hp<=0&&G.heli===h){
    G.heli=null;explode(h.x,h.y,src,true);crime(6);
    for(let i=0;i<20;i++)part(h.x,h.y,rnd(-250,250),rnd(-250,250),rnd(0.6,1.2),rnd(3,6),'#333','debris');
    toast('Helicóptero abatido!');
  }
}

// ================== CAPTURÁVEIS ==================
function addPickup(type,x,y,o={}){
  const p={type,x,y,amt:o.amt||0,weapon:o.weapon||null,t:rnd(0,6),life:o.life||(o.static?1e9:30),static:!!o.static,respawn:o.respawn||0,cd:0,id:o.id,mission:o.mission||null,onTake:o.onTake||null};
  G.pickups.push(p);return p;
}
function updatePickups(dt){
  const pl=G.player;const px=pl.car?pl.car.x:pl.x,py=pl.car?pl.car.y:pl.y;const rr=pl.car?34:20;
  for(let i=G.pickups.length-1;i>=0;i--){
    const k=G.pickups[i];k.t+=dt;
    if(k.cd>0){k.cd-=dt;continue}
    if(!k.static){k.life-=dt;if(k.life<=0){G.pickups.splice(i,1);continue}}
    if(!pl.alive||G.deadT>0)continue;
    if(dist2(px,py,k.x,k.y)<rr*rr){
      if(takePickup(k)){
        if(k.respawn)k.cd=k.respawn;else G.pickups.splice(i,1);
      }
    }
  }
}
function takePickup(k){
  const pl=G.player;
  switch(k.type){
    case'cash':G.money+=k.amt;floatText(k.x,k.y,'+'+fmtMoney(k.amt));sfx('cash',k.x,k.y,0.7);return true;
    case'health':if(pl.hp>=100)return false;pl.hp=100;floatText(k.x,k.y,'Vida','#ff7a8a');sfx('pickup',k.x,k.y,1);return true;
    case'armor':if(pl.armor>=100)return false;pl.armor=100;floatText(k.x,k.y,'Colete','#7ab8ff');sfx('pickup',k.x,k.y,1);return true;
    case'weapon':giveWeapon(k.weapon,k.amt);floatText(k.x,k.y,WEAPONS[k.weapon].name,'#ffd36b');sfx('pickup',k.x,k.y,1);return true;
    case'ammo':if(!pl.ammo[k.weapon]&&pl.ammo[k.weapon]!==0){giveWeapon(k.weapon,k.amt);}else pl.ammo[k.weapon]+=k.amt;floatText(k.x,k.y,'+'+k.amt+' balas','#ffd36b');sfx('pickup',k.x,k.y,0.6);return true;
    case'shell':collectShell(k);return true;
    case'tape':collectTape(k);return true;
    case'package':if(k.onTake)k.onTake(k);sfx('pickup',k.x,k.y,1);return true;
  }
  return false;
}
function giveWeapon(w,amt){
  const pl=G.player;
  const had=pl.ammo[w]!==undefined;
  pl.ammo[w]=(pl.ammo[w]||0)+amt;
  if(!had||WORDER.indexOf(w)>WORDER.indexOf(pl.weapon))pl.weapon=w;
}

// ================== SPAWN ==================
function nightK(){const h=G.time/60;if(h>=20||h<5)return 1;if(h>=18)return(h-18)/2;if(h<7)return 1-(h-5)/2;return 0}
function spawnTraffic(initial){
  const pl=G.player.car||G.player;
  const L=initial?randomLane(pl.x,pl.y,150,1100,false):randomLane(pl.x,pl.y,550,1300,true,e=>e.c<=5);
  if(!L)return null;
  const cop=G.wanted===0&&Math.random()<0.06;
  const c=makeCar(cop?'policia':pick(CIV_TYPES),L.x,L.y,L.a);
  const drv=makePed(cop?'cop':'civ',L.x,L.y,cop?{weapon:'pistol'}:{});
  drv.car=c;c.driver=drv;if(cop)c.crew=1;
  setTraffic(c,L.ei,L.fw,L.k);
  // nasce numa velocidade que dá para parar no cruzamento; colado nele, não nasce
  extendPath(c);const j=c.ai.J[0],d=j?j.stop-c.spec.len/2-12:1e3;
  if(d<15){removeEnt(G.cars,c);removeEnt(G.peds,drv);return null}
  const v=Math.min(rnd(60,120),Math.sqrt(2*TRF.BRK*d));c.vx=Math.cos(L.a)*v;c.vy=Math.sin(L.a)*v;
  return c;
}

function spawnPed(initial){
  const pl=G.player;
  for(let tries=0;tries<8;tries++){
    const set=[...edgesNear(pl.x,pl.y,initial?900:1000)];if(!set.length)return null;
    const e=RG.edges[pick(set)];if(!e.main||e.c>5)continue;
    const s=rnd(10,Math.max(11,e.len-10));const p=pointAt(e,s);const side=Math.random()<0.5?1:-1;
    const off=e.hw+(e.urban?13:12);const x=p.x-p.dy*side*off,y=p.y+p.dx*side*off;
    const d=dist(x,y,pl.x,pl.y);
    if(initial?d<120:(d<500||inView(x,y,40)))continue;
    if(isSolid(tileAt(x,y)))continue;
    const gang=PLACES.iracema&&dist(x,y,PLACES.iracema.x,PLACES.iracema.y)<2500&&Math.random()<0.12;
    const q=makePed(gang?'gang':'civ',x,y,gang?{weapon:Math.random()<0.5?'pistol':null}:{});
    return q;
  }
}

function spawnParked(initial){
  const pl=G.player;
  for(let tries=0;tries<8;tries++){
    const set=[...edgesNear(pl.x,pl.y,1000)];if(!set.length)return null;
    const e=RG.edges[pick(set)];if(!e.urban)continue;
    if(e.len<330)continue;const s=rnd(140,e.len-140);const p=pointAt(e,s);const side=Math.random()<0.5?1:-1;
    const off=e.hw+10;const x=p.x-p.dy*side*off,y=p.y+p.dx*side*off;
    const d=dist(x,y,pl.x,pl.y);
    if(initial?d<150||d>900:(d<560||d>1000||inView(x,y,60)))continue;
    if(G.cars.some(c=>dist2(c.x,c.y,x,y)<90*90))continue;
    const ang=Math.atan2(p.dy,p.dx)+(side>0?0:Math.PI);
    const c=makeCar(pick(CIV_TYPES),x,y,ang);c.ai={mode:'parked'};c.parked=true;
    if(carCircles(c).some(([cx,cy])=>{const q=circlePush(cx,cy,c.spec.wid/2);return q[0]||q[1]})){removeEnt(G.cars,c);continue}
    return c;
  }
}

function manageSpawns(dt){
  G.spawnT-=dt;if(G.spawnT>0)return;G.spawnT=0.35;
  const pl=G.player;const fx=pl.car?pl.car.x:pl.x,fy=pl.car?pl.car.y:pl.y;
  // remove distantes
  for(let i=G.cars.length-1;i>=0;i--){
    const c=G.cars[i];if(c.mission||c===pl.car||c===pl.lastCar)continue;
    const d=dist(c.x,c.y,fx,fy);
    const keep=c.spec.police&&c.driver&&G.wanted>0&&d<2200;
    const jam=c.ai.J&&c.ai.wait>25&&d>450;   // preso há muito tempo, longe dos olhos do jogador
    if(!keep&&(jam||d>(c.dead?1000:1700))&&!inView(c.x,c.y,100)){
      if(c.driver){c.driver.remove=true}
      G.cars.splice(i,1);
    }
  }
  for(let i=G.peds.length-1;i>=0;i--){
    const p=G.peds[i];if(p===pl)continue;
    if(p.remove){G.peds.splice(i,1);continue}
    if(p.mission||p.car)continue;
    const d=dist(p.x,p.y,fx,fy);
    const keep=p.pk==='cop'&&G.wanted>0&&d<1400;
    if((!keep&&d>1350&&!inView(p.x,p.y,60))||(!p.alive&&p.dead>25&&!inView(p.x,p.y,40))){G.peds.splice(i,1)}
  }
  const n=nightK();
  let traffic=0,parked=0,peds=0;
  for(const c of G.cars){if(c.dead)continue;if(c.ai.mode==='traffic'&&!c.spec.police)traffic++;else if(c.parked&&!c.driver)parked++}
  for(const p of G.peds)if(p.alive&&!p.car&&p.pk==='civ')peds++;
  if(traffic<Math.round(lerp(20,13,n)))spawnTraffic(false);
  if(peds<Math.round(lerp(26,12,n)))spawnPed(false);
  if(parked<6)spawnParked(false);
}
