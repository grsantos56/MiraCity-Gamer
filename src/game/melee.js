// ================== COMBATE CORPO A CORPO ==================
// Jab, cruzado e guarda: Universal Animation Library (Quaternius, CC0).
// Unidades: 10 = 1 metro. dist = distância ideal entre os dois no impacto; reach = até onde ainda acerta.
// imp = instante do contato e len = duração do golpe, em segundos; cd = espera até o próximo;
// push = empurrão (a pessoa desliza push/6 unidades); stun = tempo em que o alvo fica atordoado.
const MOVES={
  jab:{imp:0.12,len:0.6,cd:0.36,dist:8.6,reach:11.5,dmg:8,push:8,stun:0.28,ts:1},
  cross:{imp:0.17,len:0.72,cd:0.46,dist:7.8,reach:11,dmg:11,push:13,stun:0.36,ts:1},
  elbow:{imp:0.2,len:0.58,cd:0.5,dist:6.9,reach:9.5,dmg:13,push:17,stun:0.42,ts:1.05,heavy:1},
  kick:{imp:0.3,len:0.68,cd:0.78,dist:11.8,reach:14.5,dmg:17,push:36,stun:0.65,ts:1,heavy:1},
};
const COMBO=['jab','cross','elbow','kick'];
const MELEE_START=19;        // distância máxima para o golpe já partir com um passo à frente
let meleeSeq=0;
const fighting=p=>!!p.atk||p.fightT>0;
function meleeHittable(p,t){return t&&t!==p&&t.alive&&!t.car&&!t.rag&&!(t.down>0)&&!t.remove}
// melhor alvo perto: prefere quem está à frente e quem está brigando
function meleeTarget(p,facing,range){
  let best=null,bs=1e9;
  for(const t of G.peds){
    if(!meleeHittable(p,t))continue;
    const d=dist(p.x,p.y,t.x,t.y);if(d>range)continue;
    const ad=Math.abs(angDiff(Math.atan2(t.y-p.y,t.x-p.x),facing));
    if(ad>1.9&&t!==p.foe)continue;
    if(!los(p.x,p.y,t.x,t.y))continue;
    const hostile=t.state==='fight'||t.state==='attack'||t.state==='chase'||t===p.foe;
    const s=d*(1+ad*0.7)*(hostile?0.6:1)*(t.invuln?3:1);
    if(s<bs){bs=s;best=t}
  }
  return best;
}
function startMelee(p,name,tgt){
  p.atk={name,mv:MOVES[name],t:0,id:++meleeSeq,tgt,done:false};
  p.fightT=2.6;if(tgt){p.foe=tgt;p.a=Math.atan2(tgt.y-p.y,tgt.x-p.x)}
}
// jogador: cada toque continua a sequência jab, cruzado, cotovelada e chute
function punch(){
  const pl=G.player,tgt=meleeTarget(pl,pl.a,MELEE_START);
  if(!(G.clock<(pl.comboT||0)))pl.combo=0;
  let nm=COMBO[pl.combo%COMBO.length];
  if(nm==='elbow'&&tgt&&dist(pl.x,pl.y,tgt.x,tgt.y)>14)nm='cross'; // cotovelo só de perto
  startMelee(pl,nm,tgt);
  pl.combo=(pl.combo||0)+1;pl.fireCd=MOVES[nm].cd;pl.comboT=G.clock+MOVES[nm].cd+0.7;
}
// personagens: um de cada vez, para o jogador não ser cercado por golpes simultâneos
function npcMelee(p,tgt,pow){
  if(p.atk||p.stunT>0||p.cool>0||G.clock<(G.npcHitT||0)||!meleeHittable(p,tgt))return;
  const r=Math.random(),d=dist(p.x,p.y,tgt.x,tgt.y),nm=r<0.5?'jab':r<0.8?'cross':d<11&&r<0.92?'elbow':'kick';
  startMelee(p,nm,tgt);p.atk.pow=pow||0.6;
  p.cool=MOVES[nm].cd+rnd(0.45,1);G.npcHitT=G.clock+0.4;
}
function meleeLand(p,t,a){
  const mv=a.mv,ux=Math.cos(p.a),uy=Math.sin(p.a),pow=a.pow||1;
  // quem está em guarda às vezes bloqueia
  const block=t.pk!=='player'&&t.state==='fight'&&!t.atk&&!(t.stunT>0)&&Math.random()<0.2;
  const k=block?0.3:1;
  t.hitMel={heavy:!!mv.heavy&&!block,k:block?0.35:mv.heavy?1.35:a.name==='cross'?1.4:1.1,ux,uy,block};
  t.fightT=2.6;if(!t.foe||!t.foe.alive||t.pk!=='player')t.foe=p;
  if(!block){t.stunT=Math.max(t.stunT||0,mv.stun*(t.pk==='player'?0.45:t.boss?0.5:1));if(t.atk&&!t.atk.done&&(mv.heavy||t.pk!=='player'))t.atk=null}
  p.hs=t.hs=block?0.02:mv.heavy?0.07:0.04; // pausa mínima no contato: dá peso ao golpe
  const wasUp=t.hp>t.maxHp*0.4;
  hurtPed(t,mv.dmg*pow*k,p,ux*mv.push*k,uy*mv.push*k);
  // o chute derruba quem já está cansado
  if(a.name==='kick'&&!block&&t.alive&&!wasUp&&!t.invuln&&!t.mission&&!t.boss&&t.pk!=='player'&&t.state!=='surrender')knockPed(t,ux*30,uy*30,8,'punch');
  sfx(block?'block':mv.heavy?'punchH':'punch',t.x,t.y,p.pk==='player'||t.pk==='player'?1:0.5);
  if(p.pk==='player')G.cam.shake=Math.max(G.cam.shake,mv.heavy?1.8:0.8);
}
// por quadro, antes de andar: passo à frente, momento do contato e atordoamento
function meleeTick(p,dt){
  if(p.fightT>0)p.fightT-=dt;
  if(p.hs>0)p.hs-=dt;
  if(p.foe&&(!p.foe.alive||p.foe.car||p.foe.remove||!(p.fightT>0)))p.foe=null;
  if(p.stunT>0){p.stunT-=dt;p.vx=p.vy=0;if(p.pk!=='player'){p.svx=p.svy=0}}
  const a=p.atk;if(!a)return;
  const mv=a.mv,t=meleeHittable(p,a.tgt)?a.tgt:null;
  // alvo fugindo: segura o braço armado por um instante até chegar perto
  const hold=!a.done&&t&&(a.wait||0)<0.28&&a.t+dt>=mv.imp-0.03&&dist(p.x,p.y,t.x,t.y)>mv.reach-1.5;
  if(hold)a.wait=(a.wait||0)+dt;else if(!(p.hs>0))a.t+=dt;
  if(!a.done){
    let vx=0,vy=0;
    if(t){
      const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy)||1;
      p.a+=angDiff(Math.atan2(dy,dx),p.a)*Math.min(1,dt*18);
      const gap=d-mv.dist,left=Math.max(0.05,mv.imp-a.t);
      // acompanha o alvo e fecha só a distância que falta
      const s=clamp(gap/left,-22,45);vx=dx/d*s+(t.svx||0)*0.8;vy=dy/d*s+(t.svy||0)*0.8;
      const m=Math.hypot(vx,vy);if(m>74){vx*=74/m;vy*=74/m}
    }else{const m=clamp(Math.hypot(p.vx,p.vy)*0.75,10,55);vx=Math.cos(p.a)*m;vy=Math.sin(p.a)*m}
    p.vx=p.svx=vx;p.vy=p.svy=vy;
    if(a.t>=mv.imp){
      a.done=true;
      const h=t||meleeTarget(p,p.a,mv.reach);
      const ok=h&&dist(p.x,p.y,h.x,h.y)<=mv.reach&&Math.abs(angDiff(Math.atan2(h.y-p.y,h.x-p.x),p.a))<0.7&&los(p.x,p.y,h.x,h.y);
      a.ok=ok;if(ok)meleeLand(p,h,a);else sfx('whoosh',p.x,p.y,p.pk==='player'?0.8:0.4);
    }
  }else{const m=a.ok||p.pk!=='player'?0.12:0.75;p.vx*=m;p.vy*=m;if(m<0.5){const k=Math.exp(-14*dt);p.svx*=k;p.svy*=k}} // errou correndo: não perde o embalo
  if(a.t>=mv.len||p.stunT>0&&!a.done&&p.pk!=='player')p.atk=null;
}
