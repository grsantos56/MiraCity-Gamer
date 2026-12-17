// ================== FÍSICA DOS CARROS ==================
function carCircles(c){
  const off=c.spec.len/2-c.spec.wid/2,fx=Math.cos(c.a),fy=Math.sin(c.a);
  return[[c.x+fx*off,c.y+fy*off],[c.x-fx*off,c.y-fy*off]];
}
// carPhysics, carWorldCollide e carCarCollide: ver physics.js
function carDamage(c,amt,src){
  if(c.dead||amt<=0)return;
  if(c.invuln)amt*=0.25;
  c.hp-=amt;
  if(c.hp<=0&&c.burn<=0){
    c.hp=0;c.burn=0.001;
    if(c.driver&&c.driver.pk!=='player')bailOut(c,true);
  }
}
function bailOut(c,flee){
  const d=c.driver;if(!d)return;
  const fx=Math.cos(c.a),fy=Math.sin(c.a);
  let ex=c.x+fy*(c.spec.wid/2+12),ey=c.y-fx*(c.spec.wid/2+12);
  if(solidAt(ex,ey)){ex=c.x-fy*(c.spec.wid/2+12);ey=c.y+fx*(c.spec.wid/2+12)}
  d.car=null;d.x=ex;d.y=ey;c.driver=null;
  if(flee&&d.pk==='civ'){d.state='flee';d.threat=G.player;d.fleeT=8}
  if(d.pk==='gang'&&(d.hostile||d.mission)){d.state='attack';d.hostile=true}
  if(c.ai.mode!=='parked')c.ai={mode:'parked'};
  c.throttle=0;c.steer=0;
  // tripulação extra
  for(let k=0;k<c.crew;k++){
    const q=makePed(d.pk,c.x-fy*(c.spec.wid/2+12)+rnd(-6,6),c.y+fx*(c.spec.wid/2+12),{weapon:d.weapon,hostile:d.hostile,mission:d.mission});
    q.state=d.state;q.myCar=c;if(d.pk==='cop')q.state='chase';
  }
  c.crew=0;
  return d;
}
function explode(x,y,src,big){
  const R=big?150:120;
  sfx('explode',x,y,1);G.cam.shake=Math.max(G.cam.shake,dist(x,y,G.cam.x,G.cam.y)<700?14:4);
  part(x,y,0,0,0.25,R*0.9,'rgba(255,250,220,1)','flash');
  for(let i=0;i<26;i++)part(x+rnd(-20,20),y+rnd(-20,20),rnd(-160,160),rnd(-160,160),rnd(0.4,0.9),rnd(10,22),pick(['#ffdd55','#ff9a2e','#ff5a1f']),'fire');
  for(let i=0;i<18;i++)part(x+rnd(-25,25),y+rnd(-25,25),rnd(-60,60),rnd(-60,60),rnd(1.2,2.6),rnd(14,26),'rgba(40,40,40,0.7)','smoke');
  for(let i=0;i<10;i++)part(x,y,rnd(-300,300),rnd(-300,300),rnd(0.5,1),rnd(3,5),'#222','debris');
  decal({type:'scorch',x,y,r:rnd(34,46),life:40});
  const byPlayer=src&&(src===G.player||src.pk==='player');
  for(const p of G.peds){
    if(p.car)continue;const d=dist(x,y,p.x,p.y);
    if(d<R*1.15){const k=1-d/(R*1.15),ux=(p.x-x)/(d||1),uy=(p.y-y)/(d||1);
      knockPed(p,ux*(70+rnd(0,50))*k,uy*(70+rnd(0,50))*k,(45+rnd(0,40))*k+15,'blast',k>0.25);
      if(p.alive)hurtPed(p,170*k,src,ux*400*k,uy*400*k)}
  }
  for(const c of G.cars){
    const d=dist(x,y,c.x,c.y);
    if(d<R+20){const k=1-d/(R+20);blastCar(c,x,y,k);if(!c.dead)carDamage(c,160*k,src);
      if(!c.dead&&c.driver&&c.driver.pk==='player')hurtPed(G.player,60*k,src)}
  }
  if(G.heli&&dist(x,y,G.heli.x,G.heli.y)<110)heliDamage(G.heli,240,src);
  if(byPlayer){crime(3)}
  for(const p of G.peds)if(p.alive&&!p.car&&p.pk==='civ'&&dist2(p.x,p.y,x,y)<400*400){p.state='flee';p.threat={x,y};p.fleeT=9}
}
function updateCarFire(c,dt){
  if(c.dead){c.smokeT-=dt;if(c.smokeT<=0){c.smokeT=0.25;part(c.x+rnd(-8,8),c.y+rnd(-8,8),rnd(-10,10),rnd(-30,-10),2,rnd(8,14),'rgba(30,30,30,0.55)','smoke')}return}
  if(c.burn>0){
    c.burn+=dt;
    if(Math.random()<0.6)part(c.x+rnd(-10,10),c.y+rnd(-10,10),rnd(-20,20),rnd(-40,-10),rnd(0.3,0.6),rnd(7,12),pick(['#ffdd55','#ff9a2e','#ff5a1f']),'fire');
    if(Math.random()<0.4)part(c.x,c.y,rnd(-15,15),rnd(-40,-15),1.6,rnd(10,16),'rgba(30,30,30,0.6)','smoke');
    if(c.burn>3.6){
      c.dead=true;c.burn=0;c.color='#2a2522';c.siren=false;
      const src=c.lastHitBy||null;
      if(c.driver){
        const d=c.driver;
        if(d.pk==='player'){d.car=null;c.driver=null;G.player.x=c.x;G.player.y=c.y;}
        else{d.car=null;c.driver=null;d.x=c.x;d.y=c.y}
        hurtPed(d,500,src);
      }
      explode(c.x,c.y,src);
      G.stats.boom++;
      if(c.onDestroy)c.onDestroy(c);
    }
  }else if(c.hp<c.maxHp*0.3){
    c.smokeT-=dt;if(c.smokeT<=0){c.smokeT=c.hp<c.maxHp*0.15?0.06:0.14;part(c.x+Math.cos(c.a)*c.spec.len*0.35,c.y+Math.sin(c.a)*c.spec.len*0.35,rnd(-15,15),rnd(-30,-10),1.2,rnd(7,12),c.hp<c.maxHp*0.15?'rgba(40,40,40,0.6)':'rgba(200,200,200,0.5)','smoke')}
  }
}
