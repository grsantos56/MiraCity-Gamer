// ================== IA DOS CARROS ==================
function driveToward(c,tx,ty,speedT){
  const ang=Math.atan2(ty-c.y,tx-c.x);
  const diff=angDiff(ang,c.a);
  const sp=Math.max(c.speed,8);
  c.steer=clamp(diff*(2.8+3.0/(1+sp/90)),-1,1);
  // não dá para fazer a curva mais rápido do que os pneus aguentam
  const P=physOf(c),lat=P.mu*PH.GRIP*PH.G*0.7,d=Math.max(dist(c.x,c.y,tx,ty),12);
  const kap=Math.abs(2*Math.sin(diff))/d;
  if(kap>1e-4)speedT=Math.min(speedT,Math.max(26,Math.sqrt(lat/kap)));
  // alvo atrás ou de lado: reduz para fazer a volta (senão fica rodando em círculo em volta do ponto)
  const ad=Math.abs(diff);if(ad>0.4)speedT=Math.min(speedT,lerp(110,24,clamp((ad-0.4)/1.15,0,1)));
  const err=speedT-(c.vf||0);
  if(err<-8)c.throttle=clamp(err/18,-1,-0.4);
  else c.throttle=clamp(speedT/c.spec.max+err/70,0,1);
  c.hb=ad>1.1&&c.speed>50;
  return diff;
}
// velocidade máxima para chegar às próximas curvas freando a tempo
function pathCornerCap(c,wps,sp){
  let x=c.x,y=c.y,acc=0,n=Math.min(wps.length,6);
  for(let i=0;i<n-1;i++){
    const w=wps[i],w1=wps[i+1];
    acc+=i?dist(wps[i-1].x,wps[i-1].y,w.x,w.y):dist(x,y,w.x,w.y);
    const a1=Math.atan2(w.y-y,w.x-x),a2=Math.atan2(w1.y-w.y,w1.x-w.x);
    const turn=Math.abs(angDiff(a2,a1));
    if(turn>0.22){
      const P=physOf(c),lat=P.mu*PH.GRIP*PH.G*0.6,R=Math.max(34,78/Math.max(turn,0.28));
      const vc=Math.sqrt(lat*R)*(turn>0.85?0.7:1);
      const dd=Math.max(0,acc-8),brk=PH.BRAKE*PH.G*P.mu*0.78;
      sp=Math.min(sp,Math.sqrt(vc*vc+2*brk*dd));
    }
    x=w.x;y=w.y;
  }
  return sp;
}
function brakeRange(c){const brk=PH.BRAKE*PH.G*physOf(c).mu*0.7;return clamp(40+c.speed*c.speed/(2*brk),110,300)}
function brakeSpeed(c,ob,gap){const brk=PH.BRAKE*PH.G*physOf(c).mu*0.7,d=Math.max(0,ob-gap);return Math.min(Math.sqrt(2*brk*d),d*1.6)}
function laneOf(e,fw){return fw?e.lf:e.lb}
function cruiseFor(e){return[160,150,138,105,95,72,62][e.c]*rnd(0.85,1.1)}
function obstacleAhead(c,range,queueOnly){
  const fx=Math.cos(c.a),fy=Math.sin(c.a);let best=999;const hw=c.spec.wid/2;c.obPed=null;
  for(const o of G.cars){
    if(o===c||o.dead)continue;const rx=o.x-c.x,ry=o.y-c.y;
    const hd=Math.abs(angDiff(o.a,c.a));
    if(queueOnly&&(!o.driver||hd>0.7))continue;
    if(rx*rx+ry*ry>range*range*1.6)continue;
    const f=rx*fx+ry*fy;if(f<=-o.spec.len*0.15||f>range)continue;
    const l=Math.abs(-rx*fy+ry*fx);
    const oncoming=hd>2.15,crossing=!queueOnly&&hd>0.55&&hd<2.15;
    if(oncoming&&l>hw+8)continue;
    if(crossing&&(o.speed||0)<18)continue;
    const lat=hw+o.spec.wid/2+(crossing?o.spec.len*0.22:6);
    if(l>lat)continue;
    let v=f-o.spec.len/2;
    if(crossing){
      const rvx=(o.vx||0)-c.vx,rvy=(o.vy||0)-c.vy,a2=rvx*rvx+rvy*rvy;
      if(a2>4){
        const t=clamp(-(rx*rvx+ry*rvy)/a2,0,1.1);
        const px=rx+rvx*t,py=ry+rvy*t;
        if(px*px+py*py>(c.spec.wid+o.spec.wid+28)*(c.spec.wid+o.spec.wid+28))continue;
        v=Math.min(v,Math.max(12,t*Math.max(c.speed,16)));
      }
    }
    if(v<best)best=v;
  }
  if(queueOnly)return best;
  // pedestres: só quem está na pista (motorista não para por quem está na calçada)
  const pr=Math.min(range,90);
  for(const p of G.peds){
    if(!p.alive||p.car)continue;const rx=p.x-c.x,ry=p.y-c.y;
    if(rx*rx+ry*ry>pr*pr*1.5)continue;
    const f=rx*fx+ry*fy;if(f<=0||f>pr)continue;
    const l=Math.abs(-rx*fy+ry*fx);if(l<hw+8){const t=tileAt(p.x,p.y);if(f>34&&t!==TR&&t!==TSA)continue;if(f<best){best=f;c.obPed=p}if(p.pk==='player'&&f<90)c.blockedByPlayer=true}
  }
  return best;
}
function aiStuck(c,dt,want){
  const ai=c.ai;
  if(ai.rev>0){ai.rev-=dt;c.throttle=-0.7;c.steer=ai.revSteer||0;c.hb=false;return true}
  if(want===0)return false;   // só consulta a manobra de ré (não zera o contador)
  if(want>25&&c.speed<8){ai.stuck=(ai.stuck||0)+dt;if(ai.stuck>1.4){
    // só dá ré se não tiver ninguém logo atrás
    const fx=Math.cos(c.a),fy=Math.sin(c.a);let free=true;
    for(const o of G.cars){if(o===c)continue;const rx=o.x-c.x,ry=o.y-c.y,f=rx*fx+ry*fy;if(f<0&&f>-(c.spec.len+o.spec.len)/2-30&&Math.abs(-rx*fy+ry*fx)<c.spec.wid/2+o.spec.wid/2+4){free=false;break}}
    if(free){ai.stuck=0;ai.rev=rnd(0.7,1.1);ai.revSteer=Math.random()<0.5?1:-1}else{ai.stuck=0.8;ai.ignore=0.6}}}
  else ai.stuck=0;
  return false;
}
function aiRoute(c,dt,tx,ty,speed,o={}){
  const ai=c.ai;
  if(aiStuck(c,dt,0))return 1e9;
  ai.repath=(ai.repath||0)-dt;
  if(ai.repath<=0||!ai.path){
    ai.repath=o.repath||0.8;
    const rp=routePoints(c.x,c.y,tx,ty);
    ai.path=rp?rp.map(q=>({x:q[0],y:q[1]})):[];ai.pi=0;
    let bi=0,bd=Infinity;for(let i=0;i<Math.min(ai.path.length,14);i++){const d=dist2(c.x,c.y,ai.path[i].x,ai.path[i].y);if(d<bd){bd=d;bi=i}}
    ai.pi=bi;
    if(bi+1<ai.path.length){const a=ai.path[bi],b=ai.path[bi+1];if(dist2(c.x,c.y,b.x,b.y)<dist2(a.x,a.y,b.x,b.y))ai.pi=bi+1}
  }
  const dT=dist(c.x,c.y,tx,ty);
  let w;
  if((dT<(o.direct||280)&&los(c.x,c.y,tx,ty))||ai.pi>=ai.path.length)w={x:tx,y:ty};
  else{
    w=ai.path[ai.pi];
    while(dist(c.x,c.y,w.x,w.y)<50&&ai.pi<ai.path.length){ai.pi++;w=ai.pi<ai.path.length?ai.path[ai.pi]:{x:tx,y:ty}}
  }
  let sp=speed;
  if(ai.path&&ai.pi<ai.path.length)sp=pathCornerCap(c,ai.path.slice(ai.pi,ai.pi+6),sp);
  if(o.stopAt){sp=Math.min(sp,Math.max(0,brakeSpeed(c,dT,o.stopAt)));if(dT<o.stopAt)sp=0}
  if(!o.noAvoid){const ob=obstacleAhead(c,brakeRange(c));if(ob<999)sp=Math.min(sp,Math.max(30,brakeSpeed(c,ob,c.spec.len/2+10)))}
  driveToward(c,w.x,w.y,sp);
  aiStuck(c,dt,sp);
  return dT;
}

function aiPolice(c,dt){
  const pl=G.player,ai=c.ai;
  if(G.wanted===0){c.siren=false;trafficFromHere(c);c.ai.cruise=rnd(150,190);return}
  c.siren=true;
  const target=pl.car||pl;
  const sees=c.driver&&c.driver.sees;
  let tx,ty;
  if(sees||dist(c.x,c.y,target.x,target.y)<240){tx=target.x+(target.vx||0)*0.35;ty=target.y+(target.vy||0)*0.35}
  else if(G.lastSeen){tx=G.lastSeen.x;ty=G.lastSeen.y;
    if(dist(c.x,c.y,tx,ty)<120){ // procura aleatoriamente
      ai.search=(ai.search||0)+dt;if(ai.search>2){G.lastSeen={x:G.lastSeen.x+rnd(-500,500),y:G.lastSeen.y+rnd(-500,500)};ai.search=0}
    }}
  else{tx=target.x;ty=target.y}
  const onFoot=!pl.car;
  const dP=dist(c.x,c.y,pl.x,pl.y);
  if(onFoot&&dP<170){
    c.throttle=0;c.hb=true;c.steer=0;
    if(c.speed<60&&pl.alive){deployCops(c);return}
    return;
  }
  aiRoute(c,dt,tx,ty,c.spec.max*0.97,{direct:300,noAvoid:true,repath:0.6});
}
function deployCops(c){
  const d=c.driver;if(!d)return;
  const crew=c.crew;c.crew=0;
  bailOut(c,false);
  d.state='chase';d.myCar=c;
  c.siren=true;c.copCar=true;c.ai={mode:'parked'};
  for(let k=0;k<crew;k++){
    const q=makePed('cop',c.x+rnd(-10,10),c.y+rnd(-10,10),{weapon:c.spec.swat?swatGun():'pistol',hp:c.spec.swat?120:80,armor:c.spec.swat?50:0});
    q.state='chase';q.myCar=c;
  }
}
function aiUpdateCar(c,dt){
  const ai=c.ai;
  if(c.dead||!c.driver){c.throttle=0;c.steer=0;c.hb=c.speed>5;return}
  if(c.driver.pk==='player')return;
  switch(ai.mode){
    case'traffic':aiTraffic(c,dt);break;
    case'police':aiPolice(c,dt);break;
    case'goto':{
      const d=aiRoute(c,dt,ai.tx,ai.ty,ai.speed||c.spec.max*0.8,{stopAt:ai.stop||50});
      if(d<(ai.stop||50)+30&&!ai.arrived){ai.arrived=true;if(ai.onArrive)ai.onArrive(c)}
      break;}
    case'race':{
      const cp=ai.cps[ai.cpi%ai.cps.length];
      const pl=G.player;
      let rub=1;
      if(ai.lead!==undefined){rub=ai.lead>0?clamp(1-ai.lead*0.0001,0.78,1):clamp(1-ai.lead*0.00012,1,1.18)}
      const d=aiRoute(c,dt,cp.x,cp.y,c.spec.max*ai.skill*rub,{noAvoid:true,direct:260,repath:0.5});
      if(d<85){ai.cpi++;ai.path=null;ai.repath=0}
      break;}
    case'chase':{
      const t=G.player.car||G.player;
      aiRoute(c,dt,t.x,t.y,c.spec.max*0.9,{noAvoid:true,direct:320,repath:0.6});
      break;}
    case'cruise':
    case'flee':aiTraffic(c,dt);break;
    default:c.throttle=0;c.steer=0;c.hb=true;
  }
}

// ================== IA DOS PEDESTRES ==================
function pedAttach(p){
  const r=nearestRoad(p.x,p.y,700,e=>e.main&&e.c<=5);
  if(!r){p.wps=[];p.pe=-1;return}
  const e=RG.edges[r.e];
  const cr=r.dir[0]*(p.y-r.y)-r.dir[1]*(p.x-r.x);
  const fw=Math.random()<0.5;
  p.pe=r.e;p.pfw=fw;p.pside=(cr>=0?1:-1)*(fw?1:-1);
  const off=e.hw+(e.urban?13:12);
  const P=fw?e.pts:e.pts.slice().reverse();const L=offsetLine(P,p.pside*off);
  const n=e.pts.length;const k=fw?r.k:n-r.k;
  p.wps=L.slice(k).map(q=>({x:q[0],y:q[1]})).filter(q=>!solidAt(q.x,q.y));p.pnode=fw?e.b:e.a;
}
function pedPlan(p){
  const u=p.pnode,n=RG.nodes[u];
  if(!n||!n.adj.length){pedAttach(p);return}
  let opts=n.adj.filter(ei=>ei!==p.pe&&RG.edges[ei].c<=5);if(!opts.length)opts=n.adj.slice();
  const ei=pick(opts),e=RG.edges[ei],fw=e.a===u;
  if(Math.random()<0.15)p.pside=-p.pside;
  const off=e.hw+(e.urban?13:12);
  const L=offsetLine(fw?e.pts:e.pts.slice().reverse(),p.pside*off);
  p.wps=L.map(q=>({x:q[0]+rnd(-3,3),y:q[1]+rnd(-3,3)})).filter(q=>!solidAt(q.x,q.y));p.pe=ei;p.pfw=fw;p.pnode=fw?e.b:e.a;
}
function keepSlide(p){
  if(!p.slide)p.slide=Math.random()<0.5?1:-1;
  p.slideT=0.45;
}
function applySlide(p,vx,vy,k){
  keepSlide(p);
  const s=p.slide;
  return[vx*k-vy*s*(1-k),vy*k+vx*s*(1-k)];
}
function pathBlocked(x0,y0,x1,y1){
  if(solidAt(x1,y1))return true;
  const mx=(x0+x1)*0.5,my=(y0+y1)*0.5;
  return solidAt(mx,my)||!los(x0,y0,x1,y1);
}
function pedWander(p,dt){
  if(p.pe===undefined||!p.wps)pedAttach(p);
  if(!p.wps.length){if(p.pe>=0)pedPlan(p);if(!p.wps.length)return[0,0]}
  while(p.wps.length&&solidAt(p.wps[0].x,p.wps[0].y))p.wps.shift();
  if(!p.wps.length){if(p.pe>=0)pedPlan(p);if(!p.wps.length)return[0,0]}
  const w=p.wps[0];const d=dist(p.x,p.y,w.x,w.y);
  const jammed=p.blocked||pathBlocked(p.x,p.y,w.x,w.y);
  if(d<12||(jammed&&d<40)){p.wps.shift();p.jamT=0;return[0,0]}
  let vx=(w.x-p.x)/d*p.walkSpd,vy=(w.y-p.y)/d*p.walkSpd;
  if(jammed){
    p.jamT=(p.jamT||0)+dt;
    [vx,vy]=applySlide(p,vx,vy,0.25);
    if(p.jamT>0.5){p.wps.shift();p.jamT=0;if(!p.wps.length){p.pe=undefined;p.wps=null;pedAttach(p)}}
  }else p.jamT=0;
  return[vx,vy];
}

function moveTo(p,tx,ty,sp){
  if(!sp)return[0,0];
  const d=dist(p.x,p.y,tx,ty)||1;
  let vx=(tx-p.x)/d*sp,vy=(ty-p.y)/d*sp;
  const look=Math.min(18,d);
  const jammed=p.blocked||pathBlocked(p.x,p.y,p.x+(tx-p.x)/d*look,p.y+(ty-p.y)/d*look);
  if(jammed)[vx,vy]=applySlide(p,vx,vy,0.28);
  return[vx,vy];
}
function avoidCars(p,vx,vy){
  if((!vx&&!vy)||p.car)return[vx,vy];
  const sp=Math.hypot(vx,vy)||1,fx=vx/sp,fy=vy/sp;
  let best=null,along=48,side=0;
  for(const c of G.cars){
    if(c.dead||c.driver===p)continue;
    const cx=c.x-p.x,cy=c.y-p.y;
    const f=cx*fx+cy*fy;if(f<-10||f>52)continue;
    const l=-cx*fy+cy*fx;
    const hw=c.spec.wid/2+14;
    if(Math.abs(l)>hw+10)continue;
    if(f<along){along=f;best=c;side=l}
  }
  if(!best)return[vx,vy];
  const s=side>=0?1:-1;
  p.slide=s;keepSlide(p);
  return[vx-fy*s*sp*0.9,vy+fx*s*sp*0.9];
}
// campo de fluxo (caminho a pé até o jogador)
const FF={R:60,size:121,dist:new Int16Array(121*121),q:new Int32Array(121*121),ox:0,oy:0,t:0};
function updateFlow(dt){
  FF.t-=dt;if(FF.t>0)return;FF.t=0.35;
  const f=G.player.car||G.player;const S=FF.size;
  FF.ox=Math.floor(f.x/T)-FF.R;FF.oy=Math.floor(f.y/T)-FF.R;FF.dist.fill(-1);
  let h=0,tl=0;const st=FF.R*S+FF.R;FF.dist[st]=0;FF.q[tl++]=st;
  while(h<tl){
    const k=FF.q[h++],x=k%S,y=(k/S)|0,d=FF.dist[k];
    for(let dd=0;dd<4;dd++){
      const nx=x+DX[dd],ny=y+DY[dd];if(nx<0||ny<0||nx>=S||ny>=S)continue;
      const nk=ny*S+nx;if(FF.dist[nk]>=0)continue;
      if(isSolid(tget(FF.ox+nx,FF.oy+ny)))continue;
      FF.dist[nk]=d+1;FF.q[tl++]=nk;
    }
  }
}
function flowDir(x,y){
  const S=FF.size,tx=Math.floor(x/T)-FF.ox,ty=Math.floor(y/T)-FF.oy;
  if(tx<1||ty<1||tx>=S-1||ty>=S-1)return null;
  const d=FF.dist[ty*S+tx];if(d<=0)return null;
  let bx=-1,by=-1,bd=d;
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){
    if(!ox&&!oy)continue;const nd=FF.dist[(ty+oy)*S+tx+ox];if(nd<0||nd>=bd)continue;
    if(ox&&oy&&(FF.dist[ty*S+tx+ox]<0||FF.dist[(ty+oy)*S+tx]<0))continue;
    bd=nd;bx=tx+ox;by=ty+oy;
  }
  if(bx<0)return null;
  return{x:(FF.ox+bx+0.5)*T,y:(FF.oy+by+0.5)*T};
}
function chaseMove(p,tx,ty,sp,sees){
  if(sees||dist(p.x,p.y,tx,ty)<60)return moveTo(p,tx,ty,sp);
  const w=flowDir(p.x,p.y);if(w)return moveTo(p,w.x,w.y,sp);
  return moveTo(p,tx,ty,sp);
}
function npcShoot(p,tx,ty){
  const w=WEAPONS[p.weapon];if(!w||w.melee)return;
  const ang=Math.atan2(ty-p.y,tx-p.x);p.a=ang;
  const d=dist(p.x,p.y,tx,ty);
  const spr=(w.spread||0.05)+0.06+d*0.00012;
  fireBullet(p,p.x+Math.cos(ang)*12,p.y+Math.sin(ang)*12,ang,w,spr/p.accuracy);
  p.cool=(w.rate+rnd(0.5,1.0))*(p.weapon==='smg'?0.45:p.weapon==='rifle'?0.75:1);
  if(p.weapon==='smg'||p.weapon==='rifle'){p.burst=(p.burst||0)+1;if(p.burst<(p.weapon==='smg'?4:3))p.cool=w.rate;else p.burst=0}
}
function pedSeesPlayer(p,range){
  const pl=G.player,t=pl.car||pl;
  const d=dist(p.x,p.y,t.x,t.y);if(d>range)return false;
  return los(p.x,p.y,t.x,t.y);
}
function updatePedAI(p,dt){
  const pl=G.player;let vx=0,vy=0,run=false;
  const tgt=pl.car||pl;
  const dP=dist(p.x,p.y,tgt.x,tgt.y);
  p.seeT-=dt;
  if(p.seeT<=0){p.seeT=0.25+Math.random()*0.1;p.sees=(p.pk==='cop'||p.hostile||p.state==='guard')?pedSeesPlayer(p,560):false}
  switch(p.state){
    case'wander':[vx,vy]=pedWander(p,dt);break;
    case'idle':vx=vy=0;break;
    case'flee':{
      p.fleeT-=dt;if(p.fleeT<=0){p.state=p.pk==='npc'?'idle':'wander';p.pe=undefined;p.wps=null;break}
      const th=p.threat||pl;const d=dist(p.x,p.y,th.x,th.y)||1;
      const sp=p.fleeSpd||74;vx=(p.x-th.x)/d*sp;vy=(p.y-th.y)/d*sp;
      if(p.blocked)[vx,vy]=applySlide(p,vx,vy,0.4);
      run=true;break}
    case'surrender':vx=vy=0;p.a=Math.atan2(pl.y-p.y,pl.x-p.x);break;
    case'fight':{
      p.fleeT-=dt;
      if(pl.car){p.state='flee';p.threat=pl.car;p.fleeT=6;p.pe=undefined;p.wps=null;break}
      if(p.fleeT<=0||dP>500){p.state='wander';p.pe=undefined;p.wps=null;break}
      const canSee=los(p.x,p.y,pl.x,pl.y);
      p.a=Math.atan2(pl.y-p.y,pl.x-p.x);
      const s=p.strafe||(p.strafe=Math.random()<0.5?1:-1);
      if(Math.random()<0.008)p.strafe=-s;
      const od=dP||1;
      if(p.atk||p.stunT>0)break;
      if(!canSee||dP>17){
        [vx,vy]=chaseMove(p,pl.x,pl.y,78,dP<100&&canSee);
        vx+=-(pl.y-p.y)/od*28*s;vy+=(pl.x-p.x)/od*28*s;
        run=dP>28;
      }else if(dP<9){
        [vx,vy]=moveTo(p,p.x*2-pl.x,p.y*2-pl.y,48);
      }else{
        vx=-(pl.y-p.y)/od*36*s;vy+=(pl.x-p.x)/od*36*s;
      }
      if(dP<60)p.fightT=Math.max(p.fightT||0,0.5);
      if(canSee&&dP<MELEE_START)npcMelee(p,pl,0.55);
      break}
    case'guard':{
      if(p.home){const dh=dist(p.x,p.y,p.home.x,p.home.y);if(dh>30)[vx,vy]=moveTo(p,p.home.x,p.home.y,32)}
      if(p.sees&&dP<p.alertR){p.state='attack';alertGroup(p)}
      break}
    case'attack':{
      if(!pl.alive){p.state='guard';break}
      const sees=p.sees;
      const want=p.weapon==='shotgun'?110:p.weapon?200:-46; // sem arma: chega até a distância do soco
      if(!p.weapon&&sees&&dP<60)p.fightT=Math.max(p.fightT||0,0.5);
      if(!sees||dP>want+60){[vx,vy]=chaseMove(p,tgt.x,tgt.y,p.boss?72:88,sees);run=true}
      else if(dP<want-60&&p.weapon){[vx,vy]=moveTo(p,p.x*2-tgt.x,p.y*2-tgt.y,50)}
      else{const s=p.strafe||(p.strafe=Math.random()<0.5?1:-1);const d=dP||1;vx=-(tgt.y-p.y)/d*32*s;vy=(tgt.x-p.x)/d*32*s;if(Math.random()<0.005)p.strafe=-s}
      if(sees){p.a=Math.atan2(tgt.y-p.y,tgt.x-p.x);
        if(p.weapon&&p.cool<=0&&dP<(WEAPONS[p.weapon].range*0.85))npcShoot(p,tgt.x,tgt.y);
        else if(!p.weapon&&dP<MELEE_START)npcMelee(p,pl,0.65)}
      break}
    case'chase':{ // policial a pé
      if(G.wanted===0){p.state=p.myCar&&!p.myCar.dead?'return':'wander';break}
      const car=p.myCar;
      if(pl.car&&car&&!car.dead&&!car.driver&&dist(pl.car.x,pl.car.y,p.x,p.y)>260&&dist(p.x,p.y,car.x,car.y)<420){p.state='return';break}
      if(p.sees){p.a=Math.atan2(tgt.y-p.y,tgt.x-p.x);G.lastSeen={x:tgt.x,y:tgt.y}}
      const shoot=G.wanted>=2&&p.weapon&&p.sees&&dP<380;
      if(dP>(shoot?170:16)||!p.sees){[vx,vy]=chaseMove(p,tgt.x,tgt.y,95,p.sees);run=true}
      if(shoot&&p.cool<=0)npcShoot(p,tgt.x,tgt.y);
      // prisão
      const slow=!pl.car||pl.car.speed<25;
      if(p.stunT>0)p.arrest=Math.max(0,p.arrest-dt*2);
      else if(dP<(pl.car?40:22)&&slow){p.arrest+=dt;if(p.arrest>1.3)bustPlayer()}else p.arrest=Math.max(0,p.arrest-dt);
      break}
    case'return':{
      const car=p.myCar;
      if(!car||car.dead){p.state=G.wanted?'chase':'wander';break}
      if(G.wanted&&!pl.car){p.state='chase';break}
      if(car.driver&&car.driver.pk==='player'){p.state='chase';break}
      if(dist(p.x,p.y,car.x,car.y)<34){
        if(!car.driver){car.driver=p;p.car=car;car.ai={mode:G.wanted?'police':'parked'};if(!G.wanted)trafficFromHere(car);car.siren=G.wanted>0}
        else{car.crew++;p.remove=true}
        break}
      [vx,vy]=moveTo(p,car.x,car.y,88);run=true;break}
  }
  [vx,vy]=avoidCars(p,vx,vy);
  p.vx=vx;p.vy=vy;p.run=run;
  if(vx||vy){if((p.state!=='attack'&&p.state!=='chase'||!p.sees)&&!(p.state==='fight'&&dP<60))p.a=Math.atan2(vy,vx)}
}
function alertGroup(p){
  for(const q of G.peds)if(q.alive&&q!==p&&q.state==='guard'&&q.mission===p.mission&&dist2(q.x,q.y,p.x,p.y)<500*500)q.state='attack';
}
function updatePed(p,dt){
  if(!p.alive){p.dead+=dt;if(!p.rag){p.x+=p.kx*dt;p.y+=p.ky*dt;p.kx*=Math.exp(-5*dt);p.ky*=Math.exp(-5*dt)}return}
  if(p.car){p.atk=null;p.x=p.car.x;p.y=p.car.y;p.down=0;return}
  if(p.down>0){ // caído no chão (atropelado, explosão, queda da moto)
    p.atk=null;p.down-=dt;p.vx=p.vy=0;p.svx=p.svy=0;p.moving=false;
    if(!p.rag){p.x+=p.kx*dt;p.y+=p.ky*dt;p.kx*=Math.exp(-4*dt);p.ky*=Math.exp(-4*dt);const[px,py]=circlePush(p.x,p.y,p.r);p.x+=px;p.y+=py}
    else{p.kx=p.ky=0}
    return;
  }
  p.cool-=dt;
  if(p.pk!=='player'){
    // destrava pedestre que ficou dentro de prédio
    if(solidAt(p.x,p.y)){p.wallT=(p.wallT||0)+dt;if(p.wallT>1){const f=freeSpot(p.x,p.y,200);p.x=f.x;p.y=f.y;p.wallT=0;p.wps=null;p.pe=undefined}}else p.wallT=0;
    updatePedAI(p,dt);p.vx*=FOOT_K;p.vy*=FOOT_K}
  meleeTick(p,dt);
  // inércia: ninguém sai do zero nem para na hora
  const ki=1-Math.exp(-dt*(p.pk==='player'?11:8));
  p.svx=(p.svx||0)+(p.vx-(p.svx||0))*ki;p.svy=(p.svy||0)+(p.vy-(p.svy||0))*ki;
  const ox=p.x,oy=p.y;
  p.x+=(p.svx+p.kx)*dt;p.y+=(p.svy+p.ky)*dt;
  p.kx*=Math.exp(-6*dt);p.ky*=Math.exp(-6*dt);
  const[px,py]=circlePush(p.x,p.y,p.r);
  p.x+=px;p.y+=py;
  if(px||py){p.blocked=true;keepSlide(p)}
  else{
    p.blocked=false;
    if((p.slideT||0)>0)p.slideT-=dt;else p.slide=0;
  }
  p.x=clamp(p.x,T,WW-T);p.y=clamp(p.y,T,WH-T);
  const sp=Math.hypot(p.x-ox,p.y-oy)/dt;
  p.moving=sp>5;p.walk+=sp*dt*(sp<30?0.22:0.12);
}
function pedCarCollide(p,c){
  if(c.zc!==undefined&&c.zc-physOf(c).hh-surfH(p.x,p.y)>16)return;
  if(p.rag)return;
  const r=c.spec.wid/2;
  for(const[cx,cy]of carCircles(c)){
    const dx=p.x-cx,dy=p.y-cy,d2=dx*dx+dy*dy,rr=r+p.r;
    if(d2<rr*rr){
      const d=Math.sqrt(d2)||1,nx=dx/d,ny=dy/d;
      const toward=-(c.vx*nx+c.vy*ny);
      if(c.speed>60&&toward<-20&&!c.dead){
        const src=c.driver||c.lastDriver;
        const dmg=c.speed*(p.pk==='player'?0.09:0.24);
        if(c.speed>(p.pk==='player'?110:80)||p.hp<=dmg)knockPed(p,c.vx*1.05+nx*50,c.vy*1.05+ny*50,15+c.speed*0.18,'car');
        hurtPed(p,dmg,src,c.vx*0.8+nx*120,c.vy*0.8+ny*120);
        c.vx*=0.93;c.vy*=0.93;
        blood(p.x,p.y,5);
        if(c.driver&&c.driver.pk==='player'){sfx('hit',p.x,p.y,0.7);if(p.alive&&p.pk==='civ')crimeSeen(1)}
      }
      p.x=cx+nx*rr;p.y=cy+ny*rr;
      if(p.pk!=='player'){
        p.blocked=true;keepSlide(p);
        const s=p.slide;
        p.kx+=-ny*s*90;p.ky+=nx*s*90;
      }
      return;
    }
  }
}
function dodgeCars(){
  for(const c of G.cars){
    if(c.dead)continue;
    const spd=c.speed||0;if(spd<40)continue;
    const fx=c.vx/spd,fy=c.vy/spd;
    const look=spd>=120?110:70,half=c.spec.wid/2+10;
    for(const p of G.peds){
      if(!p.alive||p.car||p.pk==='player'||p.dodged>0)continue;
      const rx=p.x-c.x,ry=p.y-c.y;const f=rx*fx+ry*fy;if(f<0||f>look)continue;
      const l=-rx*fy+ry*fx;if(Math.abs(l)>half+8)continue;
      p.dodged=spd>=100?1.4:0.9;
      const s=l>0?1:-1;
      p.slide=s;keepSlide(p);p.blocked=true;
      p.kx+=-fy*s*(spd>=100?240:140);p.ky+=fx*s*(spd>=100?240:140);
      if(spd>=80&&p.pk==='civ'&&p.state==='wander'){p.state='flee';p.threat=c;p.fleeT=3.2}
    }
  }
  for(const p of G.peds)if(p.dodged>0)p.dodged-=0.016;
}
