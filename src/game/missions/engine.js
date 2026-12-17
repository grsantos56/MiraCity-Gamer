// ================== MOTOR DE MISSÕES ==================
// Todas as missões (história + linhas secundárias) ficam em QUESTS; cada uma tem id, pré-requisitos (req)
// e um lugar (at) onde aparece o marcador do personagem que dá a missão.
let lastObj='';
let QUESTS=MISSIONS.slice();
const ACTS={1:'Ato I · Maré Alta',2:'Ato II · O Vazio',3:'Ato III · Terra de Ninguém',4:'Ato IV · O Doutor',5:'Ato V · Eleição'};
const LINES={main:'História',dudu:'Dudu Mototáxi',pimenta:'Arsenal do Pimenta',zeca:'Oficina do Zeca',bene:'Tio Bené',padre:'Padre Zé',fitas:'As Fitas do Seu Raimundo'};
function questAvail(d){return !G.done[d.id]&&(d.req||[]).every(r=>G.done[r])&&(!d.cond||d.cond())}
function questSub(def){
  const same=QUESTS.filter(q=>def.line==='main'?(q.line==='main'&&q.act===def.act):q.line===def.line);
  const k=same.indexOf(def)+1;
  return(def.line==='main'?ACTS[def.act]:LINES[def.line]||'Missão secundária')+' · '+k+'/'+same.length;
}
function startMission(i){
  const def=typeof i==='number'?QUESTS[i]:i;
  if(typeof JOB!=='undefined'&&JOB)endJob(true);
  M={i:QUESTS.indexOf(def),def,stage:-1,vars:{},ents:[],timer:null,counter:null,boss:null,progress:null,blips:[],target:null,kills:0};
  G.armed['q_'+def.id]=false;
  if(def.setup){try{def.setup(M)}catch(e){console.error(e)}}
  bigMsg(def.title,questSub(def),'good',2.6);
  sfx('start',0,0,1);
  dialog(def.intro,()=>nextStage());
}
function nextStage(){
  if(!M)return;
  M.stage++;M.st=M.def.stages[M.stage];M.target=null;M.progress=null;M.counter=null;M.timer=null;
  if(!M.st){completeMission();return}
  if(M.st.start){try{M.st.start(M)}catch(e){console.error(e);failMission('Algo deu errado, tente de novo');return}}
  refreshObjective(true);
}
function refreshObjective(force){
  if(!M||!M.st)return;
  const t=typeof M.st.text==='function'?M.st.text(M):M.st.text;
  if(force||t!==lastObj){lastObj=t;setObjective(t)}
}
function updateMission(dt){
  if(!M||!M.st)return;
  if(M.timer!==null){M.timer-=dt;if(M.timer<=0){failMission('O tempo acabou');return}}
  let r;try{r=M.st.update(M,dt)}catch(e){console.error(e);failMission('Algo deu errado, tente de novo');return}
  if(!M)return;
  if(r===true)nextStage();
  else if(typeof r==='string')failMission(r);
  else refreshObjective(false);
}
function completeMission(){
  const m=M;const def=m.def;
  if(def.job){jobDone(m);return}
  const finish=()=>{
    G.money+=def.reward;
    G.done[def.id]=1;
    G.missionIdx=MISSIONS.filter(d=>G.done[d.id]).length;
    bigMsg('MISSÃO CONCLUÍDA','+'+fmtMoney(def.reward)+' · '+def.title,'good',3.8);sfx('mission',0,0,1);
    if(def.after){try{def.after(m)}catch(e){console.error(e)}}
    if(def.actEnd)setTimeout(()=>{bigMsg(def.actEnd,'Novos marcadores no mapa','good',5);sfx('mission',0,0,0.7)},4300);
    if(def.unlockMsg)setTimeout(()=>toast(def.unlockMsg,4.5),2000);
    cleanupMission(m);M=null;setObjective('');lastObj='';disarmMarkers();
    saveGame();
  };
  m.st=null;setObjective('');
  if(def.outro)dialog(def.outro,finish);else finish();
}
function failMission(reason){
  if(!M)return;
  const m=M;
  if(m.def.job){jobEnd(m,reason);return}
  bigMsg('MISSÃO FALHOU',reason,'bad',3.6);sfx('fail',0,0,0.8);
  cleanupMission(m);M=null;setObjective('');lastObj='';G.freeze=false;disarmMarkers();
}
function disarmMarkers(){for(const d of QUESTS)G.armed['q_'+d.id]=false}
function cleanupMission(m){
  for(const e of m.ents){
    e.mission=null;
    if(e.kind==='ped'&&e.alive){if(e.pk==='gang'){e.state='flee';e.threat=G.player;e.fleeT=8;e.hostile=false}if(e.pk==='npc'){e.state='wander';e.invuln=false}}
    if(e.kind==='car'&&e.driver&&e.driver.pk!=='player'&&e.ai.mode!=='traffic'&&!e.dead){if(['race','goto','flee','cruise','chase'].includes(e.ai.mode)){trafficFromHere(e)}}
    if(e.kind==='car')e.hold=false;
  }
  for(let i=G.pickups.length-1;i>=0;i--)if(G.pickups[i].type==='package')G.pickups.splice(i,1);
  if(m.cleanup){try{m.cleanup()}catch(e){}}
  G.freeze=false;
}

// ================== MARCADORES ==================
const SERVICE=[['arsenal','A','#7dffa1'],['paint','P','#ff4fa3'],['safe','C','#4aa3ff']];
// um marcador por lugar: a primeira missão disponível daquele personagem
function missionMarkers(){
  if(M||(typeof JOB!=='undefined'&&JOB))return[];
  const out=[],used=new Set();
  for(const def of QUESTS){
    if(!def.at||used.has(def.at)||!questAvail(def))continue;
    const p=PLACES[def.at];if(!p)continue;used.add(def.at);
    out.push({x:p.x,y:p.y,r:34,color:def.giver.c,letter:def.giver.l,mission:true,def});
  }
  return out;
}
function nextMissionMarker(){const l=missionMarkers();return l.length?l[0]:null}
function activeMarkers(){
  const out=[];
  if(M&&M.target&&!M.target.noRing)out.push(M.target);
  if(typeof JOB!=='undefined'&&JOB&&JOB.target&&!JOB.target.noRing)out.push(JOB.target);
  for(const m of missionMarkers())out.push(m);
  if(G.waypoint)out.push(G.waypoint);
  return out;
}
function serviceMarkers(){const l=SERVICE.map(([k,l,c])=>({x:PLACES[k].x,y:PLACES[k].y,r:26,color:c,letter:l,key:k}));return typeof jobMarkers==='function'?l.concat(jobMarkers()):l}
function currentTarget(){
  if(M)return M.target;
  if(typeof JOB!=='undefined'&&JOB&&JOB.target)return JOB.target;
  if(G.waypoint)return G.waypoint;
  // o mais perto dos marcadores de história
  const f=focusEnt();let best=null,bd=Infinity;for(const m of missionMarkers()){const d=dist2(f.x,f.y,m.x,m.y);if(m.def.line==='main')return m;if(d<bd){bd=d;best=m}}
  return best;
}
function checkTriggers(){
  const pl=G.player;if(!pl.alive||G.deadT>0)return;
  const f=focusEnt();
  // missões
  if(!M){
    for(const nm of missionMarkers()){
      const key='q_'+nm.def.id;
      const d=dist(f.x,f.y,nm.x,nm.y);
      if(d>90)G.armed[key]=true;
      if(d<38&&G.armed[key]!==false){
        if(G.wanted>0){if(!G.warnT||G.clock-G.warnT>4){G.warnT=G.clock;toast('Despiste a polícia antes de começar a missão')}}
        else{startMission(nm.def);return}
      }
    }
  }
  if(typeof checkJobTriggers==='function')checkJobTriggers(f);
  // serviços
  for(const[k]of SERVICE){
    const p=PLACES[k];const d=dist(f.x,f.y,p.x,p.y);
    if(d>70){G.armed[k]=true;continue}
    if(d<30&&G.armed[k]!==false){
      G.armed[k]=false;
      if(k==='arsenal'){if(pl.car)toast('Saia do carro para entrar no Arsenal');else openShop()}
      else if(k==='safe'){if(pl.car)toast('Saia do carro para entrar em casa');else{pl.hp=100;saveGame();toast('Jogo salvo · vida restaurada');sfx('pickup',0,0,1)}}
      else if(k==='paint'){
        if(!pl.car){toast('Traga um carro para a Pintura Relâmpago');continue}
        if(G.wanted>0){if(G.money>=250){G.money-=250;clearWanted();pl.car.color=pick(CAR_COLORS);pl.car.hp=pl.car.maxHp;pl.car.burn=0;bigMsg('CARRO NOVO','Pintura nova, polícia despistada · -$250','good',2.5);sfx('cash',0,0,1)}else toast('Pintura custa $250')}
        else if(pl.car.hp<pl.car.maxHp){if(G.money>=100){G.money-=100;pl.car.hp=pl.car.maxHp;pl.car.burn=0;toast('Carro consertado · -$100');sfx('cash',0,0,1)}else toast('Conserto custa $100')}
        else{pl.car.color=pick(CAR_COLORS);toast('Pintura de graça, por conta da casa!')}
      }
    }
  }
}
