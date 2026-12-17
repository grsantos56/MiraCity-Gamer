// ================== BICOS (CARREIRAS), TERRITÓRIO, COLECIONÁVEIS E PROGRESSO ==================
// Os bicos são missões geradas na hora (sem fim). Cada carreira tem 100 níveis; cada nível pede
// mais serviços que o anterior. Fazer 100% de tudo leva mais de um ano jogando sem parar.
let JOB=null;function endJob(){}
function rankNeed(r){return Math.ceil(2*Math.pow(r,1.2))}
const RANK_CUM=[0];for(let r=1;r<=100;r++)RANK_CUM.push(RANK_CUM[r-1]+rankNeed(r));
const JOBS_PER_CAREER=RANK_CUM[100];
function careerJobs(k){return(G.career&&G.career[k]&&G.career[k].jobs)||0}
function careerRank(k){const j=careerJobs(k);let r=0;while(r<100&&RANK_CUM[r+1]<=j)r++;return r}
const NAMES_M=['Seu Chico','Zé Raimundo','Toinho','Carlão','Biu','Seu Expedito','Valdir','Tonico','Seu Lourival','Edinaldo','Gilmar','Seu Damião'];
const NAMES_F=['Dona Socorro','Maria Clara','Francisca','Dona Lurdes','Cícera','Jaqueline','Dona Raimunda','Valdirene','Tereza','Dona Fátima','Luana','Edileusa'];
function rndName(){return Math.random()<0.5?pick(NAMES_M):pick(NAMES_F)}
function streetName(x,y){const r=nearestRoad(x,y,600,e=>e.main);const n=r&&RG.edges[r.e].name;return n||'perto dali'}
// ponto aleatório na calçada, a uma distância do ponto dado
function rndSpot(x,y,r0,r1){
  for(let k=0;k<80;k++){const a=rnd(0,TAU),d=rnd(r0,r1);const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(px<200||py<200||px>WW-200||py>WH-200)continue;
    const r=nearestRoad(px,py,500,e=>e.main&&e.c<=5);if(!r)continue;const e=RG.edges[r.e];const off=e.hw+(e.urban?20:16);const sx=r.x-r.dir[1]*off,sy=r.y+r.dir[0]*off;
    if(!solidAt(sx,sy)){const f=freeSpot(sx,sy,60);return{x:f.x,y:f.y,name:e.name||'destino'}}}
  const f=freeSpot(x+rnd(-r1,r1),y+rnd(-r1,r1));return{x:f.x,y:f.y,name:'destino'};
}
// veículo do bico (reaproveita o mesmo enquanto estiver inteiro)
function stJobCar(key){const C=CAREERS[key];return{
  text:'Entre no <b>'+C.vehName+'</b>',
  start(M){let c=G.jobCar;if(!c||c.dead||c.burn>0||!G.cars.includes(c)){const at=G.jobSess&&G.jobSess.n>0?focusEnt():placeXY(C.at);const s=laneNear(at.x,at.y,40);c=makeCar(C.veh,s.x,s.y,s.a,{color:C.vehColor});G.jobCar=c}M.vars.car=c;c.blipColor='#4aa3ff';M.blips=[c]},
  update(M){const c=M.vars.car;if(c.dead||c.burn>0)return'O veículo foi destruído';M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};if(G.player.car===c){M.blips=[];return true}},
  auto(M){const c=M.vars.car;tp(c.x,c.y);enterCar(c,true)}}}
function needCar(key){const C=CAREERS[key];if(!C.veh)return[];const c=G.jobCar;if(c&&!c.dead&&!(c.burn>0)&&G.player.car===c)return[{text:'',start(M){M.vars.car=c},update(){return true},auto(){}}];return[stJobCar(key)]}
function pay(base,r){return Math.round(base*(1+r*0.035))}

const CAREERS={
  taxi:{name:'Mototáxi',letter:'T',color:'#ffb74d',at:'dudu',veh:'moto',vehColor:'#ff9800',vehName:'mototáxi',min:2.5,unlock:()=>G.done.d1,
    gen(r,n){const f=focusEnt();const a=rndSpot(f.x,f.y,400,1800),b=rndSpot(a.x,a.y,900,2600+r*12);const nm=rndName();const d=dist(a.x,a.y,b.x,b.y);
      return{title:'Corrida '+(n+1),reward:pay(40+d*0.09,r),stages:needCar('taxi').concat([stPickup({at:a,name:nm,shirt:pick(SHIRTS)}),stDrive(b,{name:'mototáxi',timer:Math.round(20+d/150*1.5*Math.max(0.7,1-r*0.003)),text:'Leve '+nm+' até <b>'+b.name+'</b>'})])}}},
  resgate:{name:'Resgate',letter:'R',color:'#ef5350',at:'hosp',veh:'van',vehColor:'#ffffff',vehName:'ambulância',min:3,unlock:()=>G.done.a2_11,
    gen(r,n){const f=focusEnt();const a=rndSpot(f.x,f.y,500,2200+r*10);const nm=rndName();
      const hurt={text:'Socorra <b>'+nm+'</b>',start(M){const q=mPed('npc',a.x,a.y,{name:nm,state:'idle',invuln:true,shirt:pick(SHIRTS)});knockPed(q,0,0,0,'fall',true);q.down=1e9;M.vars.inj=q},update(){return true},auto(){}};
      const d=dist(a.x,a.y,PLACES.hosp.x,PLACES.hosp.y);
      return{title:'Resgate '+(n+1),reward:pay(70+d*0.08,r),stages:needCar('resgate').concat([hurt,stPickup({ped:'inj',name:nm}),stDrive('hosp',{name:'ambulância',timer:Math.round(25+d/150*1.6*Math.max(0.7,1-r*0.003)),text:'Leve '+nm+' ao <b>Hospital</b>'})])}}},
  vigia:{name:'Vigilante',letter:'V',color:'#64b5f6',at:'pol',veh:'policia',vehColor:null,vehName:'viatura',min:3,unlock:()=>G.done.a2_02,
    gen(r,n){const f=focusEnt();const a=rndSpot(f.x,f.y,700,2000);
      return{title:'Ocorrência '+(n+1),reward:pay(150,r),stages:needCar('vigia').concat([stDestroy({at:a,min:100,type:pick(['hilux','compacto','unoz','picape']),name:'carro dos bandidos',label:'Bandidos',hp:220+r*6,color:'#212121',cruise:150+r,crew:r>40?1:0,spotR:520})])}}},
  entrega:{name:'Entregas',letter:'E',color:'#aed581',at:'market',veh:'picape',vehColor:'#558b2f',vehName:'picape de entrega',min:2.5,unlock:()=>G.done.a1_2,
    gen(r,n){const f=focusEnt();const b=rndSpot(f.x,f.y,900,2800+r*10);const d=dist(f.x,f.y,b.x,b.y);
      return{title:'Entrega '+(n+1),reward:pay(50+d*0.08,r),stages:needCar('entrega').concat([stDrive(b,{name:'picape de entrega',minHp:0.35,hpLabel:'Mercadoria',timer:Math.round(25+d/160*1.6*Math.max(0.7,1-r*0.003)),text:'Entregue a mercadoria em <b>'+b.name+'</b>'})])}}},
  racha:{name:'Rachas',letter:'Q',color:'#ffd23f',at:'paint',veh:null,min:5,unlock:()=>G.done.a1_7,
    gen(r,n){const seed=1000+n*7+r;const rn=mulberry32(seed);
      return{title:'Racha '+(n+1),reward:pay(400,r),stages:stRace({seed,R:2400+rn()*3200,anchors:5+Math.floor(rn()*3),laps:rn()<0.6?1:2,skill:Math.min(0.99,0.86+r*0.0012),rivals:3,dx:(rn()-0.5)*3000,dy:(rn()-0.5)*2400})}}},
  contrato:{name:'Contratos',letter:'K',color:'#e57373',at:'arsenal',veh:null,min:4,unlock:()=>G.done.p6,
    gen(r,n){const f=focusEnt();const a=rndSpot(f.x,f.y,800,2600);const nm=pick(['Peixe','Cabeludo','Galego','Neném','Doidão','Pato','Cachorrão','Mão de Onça','Pirulito','Sombra']);
      return{title:'Contrato: '+nm,reward:pay(350,r),stages:[stGo(a,{text:'Vá até o esconderijo do <b>'+nm+'</b>',r:60}),stBoss({at:a,name:nm,fac:pick(['carcara','milicia','tubarao']),guards:2+Math.min(6,Math.floor(r/15)),hp:180+r*5,armor:Math.min(100,r),weapon:pick(r>=25?['smg','shotgun','rifle']:['pistol','smg','shotgun'])})]}}},
  export:{name:'Exportação',letter:'X',color:'#9ccc65',at:'zeca',veh:null,min:4,unlock:()=>G.done.z5,
    gen(r,n){const f=focusEnt();const a=rndSpot(f.x,f.y,800,2600);const t=pick(['hilux','sw4','gol','pop','unoz','compacto','picape','moto','uno','esportivo','van']);
      return{title:'Pedido de exportação '+(n+1),reward:pay(300,r),stages:stSteal({at:a,type:t,name:(CARS[t].name||t)+' encomendado',color:pick(CAR_COLORS),guards:Math.min(6,Math.floor(r/12)),fac:pick(['carcara','milicia']),to:'zeca',minHp:0.5})}}},
  guerra:{name:'Território',letter:'G',color:'#ba68c8',at:'iracema',veh:null,min:4,unlock:()=>G.done.a3_01,
    gen(r,n){const f=focusEnt();const Z=turfTarget(f.x,f.y);const z=ZONES[Z.i];
      if(Z.attack)return{title:'Guerra: '+z.name,reward:pay(500,r),after:()=>{G.turf[Z.i]='player';toast('Zona conquistada: '+z.name,3)},stages:[stGo(z,{text:'Vá até <b>'+z.name+'</b>',r:70}),stKill({at:z,n:8+Math.min(10,Math.floor(r/8)),fac:G.turf[Z.i],text:'Tome a zona: elimine os <b>'+FAC_N[G.turf[Z.i]]+'</b>'})]};
      return{title:'Defesa: '+z.name,reward:pay(350,r),stages:[stGo(z,{text:'Os rivais atacam <b>'+z.name+'</b>!',r:70}),stHold({at:z,secs:45,r:140,waves:3,n:3+Math.min(5,Math.floor(r/20)),every:12,fac:pick(['carcara','milicia','tubarao']),text:'Defenda <b>'+z.name+'</b>'})]}}},
};
const FAC_N={carcara:'Carcarás',milicia:'milicianos',tubarao:'Tubarões',player:'seus'};

// ---------- território: grade de zonas sobre a cidade ----------
let ZONES=[];
function genZones(){
  ZONES=[];const C=RG.center,N=6,S=2200;const used=new Set();
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    const x=C.x+(i-N/2+0.5)*S,y=C.y+(j-N/2+0.5)*S;const r=nearestRoad(x,y,S*0.7,e=>e.main);if(!r)continue;
    const e=RG.edges[r.e];const off=e.hw+20;const f=freeSpot(r.x-r.dir[1]*off,r.y+r.dir[0]*off,200);
    let name=e.name||('Setor '+(ZONES.length+1));if(used.has(name))name+=' '+(ZONES.length+1);used.add(name);
    ZONES.push({x:f.x,y:f.y,name,cx:x,cy:y,S,fac:['carcara','milicia','tubarao'][(i*7+j*3)%3]});
  }
}
function turfTarget(x,y){
  let bi=-1,bd=Infinity;for(let i=0;i<ZONES.length;i++){if(G.turf[i]==='player')continue;const d=dist2(x,y,ZONES[i].x,ZONES[i].y);if(d<bd){bd=d;bi=i}}
  if(bi>=0)return{i:bi,attack:true};
  return{i:(Math.random()*ZONES.length)|0,attack:false};
}
function turfOwned(){return G.turf?G.turf.filter(t=>t==='player').length:0}

// ---------- sessão de bico ----------
function startJob(key,first){
  const C=CAREERS[key];if(!C||M)return;
  if(first){G.jobSess={key,n:0,money:0};G.jobOut=0;G.jobUsed=false;bigMsg('BICO: '+C.name.toUpperCase(),'Nível '+careerRank(key)+'/100 · saia do veículo por 20 s ou use a pausa para encerrar','good',3)}
  const g=C.gen(careerRank(key),careerJobs(key));
  const def=Object.assign({id:'job_'+key,job:key,line:'job',giver:{n:C.name,c:C.color,l:C.letter},intro:[],outro:[],req:[]},g);
  M={i:-1,def,stage:-1,vars:{},ents:[],timer:null,counter:null,boss:null,progress:null,blips:[],target:null,kills:0};
  if(!first)toast(C.name+': '+def.title,2.2);
  nextStage();
}
function jobDone(m){
  const key=m.def.job,C=CAREERS[key];const before=careerRank(key);
  G.career[key]=G.career[key]||{jobs:0,money:0};G.career[key].jobs++;G.career[key].money+=m.def.reward;
  G.money+=m.def.reward;if(G.jobSess){G.jobSess.n++;G.jobSess.money+=m.def.reward}
  if(m.def.after)try{m.def.after(m)}catch(e){}
  const after=careerRank(key);
  floatText(focusEnt().x,focusEnt().y,'+'+fmtMoney(m.def.reward),'#7dffa1');sfx('cash',0,0,0.8);
  if(after>before){bigMsg(C.name.toUpperCase()+': NÍVEL '+after,'Pagamento +'+Math.round(after*3.5)+'%','good',3);sfx('mission',0,0,0.7)}
  cleanupMission(m);M=null;setObjective('');lastObj='';
  saveGame();
  setTimeout(()=>{if(!M&&G.jobSess&&G.jobSess.key===key&&G.player.alive&&G.deadT<=0&&G.mode==='play')startJob(key,false)},1400);
}
function jobEnd(m,reason){
  const s=G.jobSess||{n:0,money:0};
  bigMsg('BICO ENCERRADO',reason+' · '+s.n+' serviço(s) · +'+fmtMoney(s.money),s.n?'good':'bad',3.6);
  cleanupMission(m);M=null;setObjective('');lastObj='';G.jobSess=null;G.freeze=false;
}
function updateCareers(dt){
  // largou o veículo do bico por muito tempo: encerra
  if(M&&M.def.job){const C=CAREERS[M.def.job];if(C.veh&&G.jobCar){if(G.player.car===G.jobCar)G.jobUsed=true;
    if(G.jobUsed&&G.player.car!==G.jobCar){G.jobOut+=dt;if(G.jobOut>20)failMission('Você largou o '+C.vehName)}else G.jobOut=0}}
  // renda dos territórios: todo dia às 6h
  if(G.lastT!==undefined&&G.time<G.lastT){const n=turfOwned();if(n>0){const v=n*60;G.money+=v;toast('Renda dos territórios: +'+fmtMoney(v),3)}}
  G.lastT=G.time;
}
function jobMarkers(){
  if(M)return[];
  const out=[];for(const k in CAREERS){const C=CAREERS[k];if(!C.unlock())continue;const p=placeXY(C.at);
    const off=k==='taxi'?0:44;out.push({x:p.x+off*0.7,y:p.y+off*0.7,r:24,color:C.color,letter:C.letter,key:'job_'+k,job:k})}
  return out;
}
function checkJobTriggers(f){
  if(M)return;
  for(const mk of jobMarkers()){const d=dist(f.x,f.y,mk.x,mk.y);const key=mk.key;
    if(d>70){G.armed[key]=true;continue}
    if(d<26&&G.armed[key]!==false){G.armed[key]=false;if(G.wanted>0){toast('Despiste a polícia antes de começar o bico');continue}startJob(mk.job,true);return}}
}

// ---------- fitas perdidas do Seu Raimundo (30) ----------
let TAPES=[];
const TAPE_TXT=[
 'Hoje o Isaléo apertou o primeiro parafuso sozinho. Seis anos e já quer ser mecânico.',
 'O rio tá baixo esse ano. Quando o Itapecuru baixa, a cidade inteira fica nervosa.',
 'O Bené jura que consertou um trator com arame e reza. Eu acredito.',
 'Veio um homem de terno perguntar quanto vale a oficina. Eu disse que não tem preço.',
 'Fui pescar no balneário. Não pesquei nada, mas a cerveja tava gelada.',
 'O Moura mandou recado de novo. Disse que a terra dele vai até a minha cerca. Mentira.',
 'A Iracema me emprestou dinheiro sem juros. Tem gente boa nessa cidade.',
 'O Isaléo brigou na escola defendendo um menino menor. Fiquei bravo e orgulhoso ao mesmo tempo.',
 'Festa de São Bento na praça. O padre Zé dançou forró. Ninguém vai acreditar.',
 'Choveu tanto que a Rua da Serraria virou rio. Rebocamos seis carros de graça.',
 'O delegado antigo é amigo do Moura. Não confio em nenhum dos dois.',
 'Comprei um rádio novo pra oficina. A Rádio Sertão toca forró o dia inteiro.',
 'O Zeca abriu a oficina dele do outro lado da cidade. Concorrência boa é amizade.',
 'O Isaléo me perguntou por que eu não vendo a oficina. Respondi: porque é nossa.',
 'Vi a caminhonete branca do Ruço parada na esquina de novo. Três noites seguidas.',
 'O cerrado pegou fogo perto da fazenda Moura. Engraçado, sempre perto das terras dos outros.',
 'Ensinei o Isaléo a dirigir no campo de futebol. Atropelou a trave. Duas vezes.',
 'Hoje faz dez anos que a mãe do Isaléo se foi. Levei flores. Ele não sabe que eu choro.',
 'Os sitiantes vieram pedir ajuda contra os tratores do Moura. Assinei o abaixo-assinado.',
 'A Lúcia da rádio quer me entrevistar sobre a terra. Vou falar tudo.',
 'Gravei a entrevista. Falei o nome do Moura no ar. Agora não tem volta.',
 'O Bené disse pra eu tomar cuidado. Eu disse que cuidado demais é medo com outro nome.',
 'Escondi documentos com o padre Zé. Se precisar, ele sabe o que fazer.',
 'O Isaléo tá virando homem. Teimoso, igual a mim. Coitado.',
 'Recebi uma ligação sem ninguém falar. Só respiração. Desliguei e consertei um carburador.',
 'Hoje a oficina fez vinte anos. Bené trouxe bolo. O Isaléo comeu metade.',
 'Se alguém ouvir essas fitas, saiba: eu não tinha medo. Eu tinha razão.',
 'O Moura ofereceu o dobro. Depois o triplo. Depois parou de oferecer.',
 'Deixei um jogo de chaves pro Isaléo debaixo da bancada. Um dia ele acha.',
 'Amanhã vou cedo pra oficina. Tem um Uno pra entregar. A vida continua.',
];
function genTapes(){
  const r=mulberry32(9090);TAPES=[];const C=RG.center;
  for(let k=0;k<80000&&TAPES.length<TAPE_TXT.length;k++){
    const x=C.x+(r()-0.5)*22000,y=C.y+(r()-0.5)*16000;if(x<300||y<300||x>WW-300||y>WH-300)continue;const t=tileAt(x,y);
    if(!(t===TPL||t===TP||t===TSA||t===TG||t===TS))continue;
    let open=0;for(let d=0;d<4;d++)if(!isSolid(tileAt(x+DX[d]*24,y+DY[d]*24)))open++;if(open<4)continue;
    if(TAPES.some(q=>dist(q.x,q.y,x,y)<1300))continue;if(SHELLS.some(q=>dist(q.x,q.y,x,y)<200))continue;
    TAPES.push({x,y,id:TAPES.length});
  }
}
function placeTapes(){for(const s of TAPES)if(!G.tapes.includes(s.id))addPickup('tape',s.x,s.y,{static:true,id:s.id})}
function collectTape(k){
  if(!G.tapes.includes(k.id))G.tapes.push(k.id);
  G.money+=400;sfx('mission',0,0,0.6);
  const txt=TAPE_TXT[k.id%TAPE_TXT.length];
  toast('Fita '+G.tapes.length+'/'+TAPES.length+' · '+RAIM.n+': "'+txt+'"',7);
  if(G.tapes.length>=TAPES.length)setTimeout(()=>bigMsg('TODAS AS FITAS','Leve-as para a Lúcia na Rádio Sertão','good',4),2500);
  saveGame();
}

// ---------- progresso e estimativa de tempo ----------
function progressData(){
  const mainQ=QUESTS.filter(q=>q.line==='main'),sideQ=QUESTS.filter(q=>q.line!=='main');
  const mainD=mainQ.filter(q=>G.done[q.id]).length,sideD=sideQ.filter(q=>G.done[q.id]).length;
  const car=Object.keys(CAREERS).map(k=>({k,name:CAREERS[k].name,rank:careerRank(k),jobs:careerJobs(k),open:CAREERS[k].unlock(),min:CAREERS[k].min}));
  const carPct=car.reduce((a,c)=>a+Math.min(1,c.jobs/JOBS_PER_CAREER),0)/car.length;
  const colN=SHELLS.length+TAPES.length,colD=G.shells.length+G.tapes.length;
  const turfN=ZONES.length,turfD=turfOwned();
  const pct=0.25*mainD/mainQ.length+0.1*sideD/sideQ.length+0.55*carPct+0.05*colD/Math.max(1,colN)+0.05*turfD/Math.max(1,turfN);
  // horas restantes
  let min=(mainQ.length-mainD)*12+(sideQ.length-sideD)*9+(colN-colD)*3+(turfN-turfD)*5;
  for(const c of car)min+=(JOBS_PER_CAREER-Math.min(JOBS_PER_CAREER,c.jobs))*c.min;
  let total=mainQ.length*12+sideQ.length*9+colN*3+turfN*5;for(const c of car)total+=JOBS_PER_CAREER*c.min;
  return{mainD,mainN:mainQ.length,sideD,sideN:sideQ.length,car,colD,colN,turfD,turfN,pct,hoursLeft:min/60,hoursTotal:total/60};
}
function fmtHours(h){if(h<48)return Math.round(h)+' h';const d=h/24;return Math.round(h).toLocaleString('pt-BR')+' h (≈ '+Math.round(d)+' dias sem parar)'}
function showProgress(){
  const P=progressData();const box=$('pExtra');box.innerHTML='';
  const row=(a,b)=>{const d=document.createElement('div');d.className='stat';const s1=document.createElement('span');s1.textContent=a;const s2=document.createElement('b');s2.textContent=b;d.append(s1,s2);box.appendChild(d)};
  row('Progresso total',(P.pct*100).toFixed(2)+'%');
  row('História principal',P.mainD+'/'+P.mainN+' missões');
  row('Missões secundárias',P.sideD+'/'+P.sideN);
  for(const c of P.car)row('Bico: '+c.name,c.open?('nível '+c.rank+'/100 · '+c.jobs.toLocaleString('pt-BR')+'/'+JOBS_PER_CAREER.toLocaleString('pt-BR')+' serviços'):'bloqueado');
  row('Territórios',P.turfD+'/'+P.turfN+' zonas');
  row('Pequis dourados',G.shells.length+'/'+SHELLS.length);
  row('Fitas do Seu Raimundo',G.tapes.length+'/'+TAPES.length);
  row('Tempo estimado para 100%',fmtHours(P.hoursLeft));
  row('Duração total do 100%',fmtHours(P.hoursTotal));
  try{box.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
}
