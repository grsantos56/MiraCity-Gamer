// ================== TODAS AS MISSÕES ==================
// ajustes de linha da Iracema na Ato I: ela vira personagem principal da história
QUESTS=MISSIONS.concat(ACT2,ACT3,ACT4,ACT5,SIDE);
const MAIN_TOTAL=QUESTS.filter(q=>q.line==='main').length;
// soluções automáticas das etapas do Ato I (usadas só pelos testes)
(function(){const S=i=>MISSIONS[i].stages,go=k=>()=>tp(PLACES[k].x,PLACES[k].y);
  const carNow=(x,y,t)=>{let c=G.player.car;if(c&&(c.dead||c.burn>0)){exitCar(true);c=null}if(!c){const s=laneNear(x,y,0);c=makeCar(t||'compacto',s.x,s.y,s.a);enterCar(c,true)}return c};
  S(0)[0].auto=()=>{carNow(G.player.x,G.player.y)};S(0)[1].auto=go('bene');
  S(1)[0].auto=M=>{tp(M.vars.car.x,M.vars.car.y);enterCar(M.vars.car,true)};S(1)[1].auto=go('zeca');
  S(2)[0].auto=M=>{const j=M.vars.j;tp(j.x+30,j.y)};S(2)[1].auto=M=>{M.vars.j.state='surrender'};S(2)[2].auto=M=>{M.vars.got=true};S(2)[3].auto=go('bene');
  S(3)[0].auto=M=>{M.kills=8};
  S(4)[0].auto=M=>{M.vars.n=M.vars.need};S(4)[1].auto=()=>clearWanted();S(4)[2].auto=go('iracema');
  S(5)[0].auto=M=>{const c=M.vars.car;tp(c.x+100,c.y)};S(5)[1].auto=M=>{carDamage(M.vars.car,99999,G.player)};
  S(6)[0].auto=M=>{tp(M.vars.start.x,M.vars.start.y)};S(6)[1].auto=M=>{M.vars.cd=0};
  S(6)[2].auto=M=>{const n=M.vars.cps.length;M.vars.cpi=n*2-1;const cp=M.vars.cps[M.vars.cpi%n];const c=M.vars.car;c.x=cp.x;c.y=cp.y};
  S(7)[0].auto=M=>{M.kills=8};S(7)[1].auto=M=>{const b=M.vars.bene;const c=carNow(b.x,b.y,'van');c.x=b.x+40;c.y=b.y;c.vx=c.vy=0;c.zc=undefined};S(7)[2].auto=()=>{clearWanted();tp(PLACES.hosp.x,PLACES.hosp.y)};
  S(8)[0].auto=go('bank');S(8)[1].auto=M=>{if(G.player.car)exitCar(true);M.progress=1};S(8)[2].auto=()=>clearWanted();S(8)[3].auto=go('safe');
  S(9)[0].auto=go('vargas');S(9)[1].auto=M=>{const v=M.boss;if(v){v.alive=false;v.dead=0}M.vars.vDead=true};S(9)[2].auto=M=>{M.vars.vDead=true};
})();
