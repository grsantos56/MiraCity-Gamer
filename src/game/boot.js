// ================== INÍCIO DE JOGO ==================
// ponto livre mais perto (nunca nascer dentro de prédio ou água)
function freeSpot(x,y,maxR){
  const ok=(px,py)=>!solidAt(px,py)&&!solidAt(px+7,py)&&!solidAt(px-7,py)&&!solidAt(px,py+7)&&!solidAt(px,py-7);
  if(ok(x,y))return{x,y};
  maxR=maxR||400;
  for(let r=10;r<=maxR;r+=10){const n=Math.max(8,Math.round(r/5));for(let i=0;i<n;i++){const a=i/n*TAU,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(ok(px,py))return{x:px,y:py}}}
  return{x,y};
}
function spawnSpot(P){const s=spawnSpot0(P),f=freeSpot(s.x,s.y);s.x=f.x;s.y=f.y;return s}
function spawnSpot0(P){
  // um pouco ao lado do marcador, na calçada, olhando ao longo da rua
  if(P.e===undefined){const r=nearestRoad(P.x,P.y,800,e=>e.main);if(!r)return{x:P.x,y:P.y,a:0};const e=RG.edges[r.e];return{x:r.x-r.dir[1]*(e.hw+26),y:r.y+r.dir[0]*(e.hw+26),a:Math.atan2(r.dir[1],r.dir[0])}}
  const e=RG.edges[P.e];const s=P.s+(P.s+110<e.len?110:-110);const p=pointAt(e,s);
  const side=((P.x-p.x)*-p.dy+(P.y-p.y)*p.dx)>=0?1:-1;const off=e.hw+(e.urban?26:18);
  return{x:p.x-p.dy*side*off,y:p.y+p.dx*side*off,a:Math.atan2(p.dy,p.dx)*(1)+(P.s+110<e.len?0:Math.PI)};
}
function resetRuntime(){
  G.cars=[];G.peds=[];G.bullets=[];G.parts=[];G.pickups=[];G.decals=[];G.heli=null;
  G.wanted=0;G.wantedPts=0;G.unseen=0;G.lastSeen=null;G.deadT=0;G.freeze=false;G.armed={safe:false};G.waypoint=null;
  M=null;setObjective('');
  const P=PLACES.safe;
  const sp=spawnSpot(P);
  const pl=makePed('player',sp.x,sp.y,{shirt:'#ff4f6d',hair:'#1b1b1b',skin:'#c68642',hp:100,a:sp.a});
  pl.ammo={};pl.weapon='fists';pl.fireCd=0;pl.aimT=0;pl.lastCar=null;
  G.player=pl;G.cam.x=pl.x;G.cam.y=pl.y;
  CAM.yaw=sp.a;CAM.pitch=0.26;CAM.init=false;CAM.fx=pl.x;CAM.fz=pl.y;CAM.px=pl.x;CAM.pz=pl.y;
  if(renderer)ensureChunks(true);
  placeStaticPickups();placeShells();placeTapes();G.jobCar=null;G.jobSess=null;
  for(let i=0;i<18;i++)spawnTraffic(true);
  for(let i=0;i<28;i++)spawnPed(true);
  for(let i=0;i<9;i++)spawnParked(true);
  // um carro estacionado bem na frente de casa
  const s=laneNear(P.x,P.y,0);const c=makeCar('uno',s.x,s.y,s.a,{color:'#14b8c4'});c.parked=true;
  G.lastDist=-1;G.fade=1;
}
function newGame(){
  clearSave();
  G.money=50;G.missionIdx=0;G.finished=false;G.shells=[];G.stats={kills:0,cops:0,stolen:0,boom:0,dist:0,play:0,shells:0};G.time=17*60;G.radioSet=false;
  G.done={};G.career={};G.tapes=[];G.turf=ZONES.map(z=>z.fac);G.storyDone=false;
  resetRuntime();
  G.mode='play';
  setTimeout(()=>{if(G.mode==='play'&&!M&&G.missionIdx===0)startMission(0)},900);
}
function continueGame(s){
  G.done={};if(s.done)for(const id of s.done)G.done[id]=1;else for(let i=0;i<Math.min(s.mi||0,MISSIONS.length);i++)G.done[MISSIONS[i].id]=1;
  if(s.fin)for(const d of MISSIONS)G.done[d.id]=1;
  G.career=s.career||{};G.tapes=s.tapes||[];G.turf=(s.turf&&s.turf.length===ZONES.length)?s.turf:ZONES.map(z=>z.fac);G.storyDone=!!s.story;
  G.money=s.money;G.missionIdx=MISSIONS.filter(d=>G.done[d.id]).length;G.finished=!!s.fin;G.shells=s.shells||[];G.stats=Object.assign({kills:0,cops:0,stolen:0,boom:0,dist:0,play:0,shells:0},s.stats||{});G.time=s.time||9*60;
  resetRuntime();
  const pl=G.player;pl.ammo=s.ammo||{};pl.weapon=s.weapon||'fists';if(pl.weapon!=='fists'&&pl.ammo[pl.weapon]===undefined)pl.weapon='fists';pl.armor=s.armor||0;
  if(s.sound===false)setSound(false);AU.station=s.station||0;G.radioSet=true;
  G.mode='play';
  if(G.missionIdx===0)setTimeout(()=>{if(!M&&G.missionIdx===0)startMission(0)},900);
  else toast('Bem-vindo de volta a Mirador!',2.5);
}

// ================== MENUS ==================
function togglePause(){
  if(G.mode!=='play')return;
  const el=$('pause');
  if(el.style.display==='flex'){el.style.display='none';G.paused=false;return}
  closeModals();
  G.paused=true;IN.fire=false;IN.alt=false;resetJoy();
  const P=progressData();
  $('pauseInfo').textContent='História: '+P.mainD+'/'+P.mainN+' · Secundárias: '+P.sideD+'/'+P.sideN+' · Progresso: '+(P.pct*100).toFixed(1)+'% · '+fmtMoney(G.money);
  $('pJob').style.display=M&&M.def.job?'':'none';
  $('pSound').textContent='Som: '+(AU.on?'ligado':'desligado');$('pGfx').textContent=gfxLabel();
  $('pExtra').innerHTML='';$('pNew').textContent='Novo jogo';newConfirm=false;
  el.style.display='flex';
}
function closeModals(){for(const id of['pause','shop','mapView','ending'])$(id).style.display='none'}
let newConfirm=false;
$('bPause').addEventListener('click',()=>{audioResume();togglePause()});
$('pResume').addEventListener('click',()=>togglePause());
$('pProg').addEventListener('click',()=>showProgress());
$('pJob').addEventListener('click',()=>{togglePause();if(M&&M.def.job)failMission('Você encerrou o bico')});
$('pSound').addEventListener('click',()=>{audioInit();setSound(!AU.on);$('pSound').textContent='Som: '+(AU.on?'ligado':'desligado');saveGame()});
$('pGfx').addEventListener('click',()=>{
  applyGfxLevel((gfxLevel()+2)%3);G.gfxLocked=true;
  $('pGfx').textContent=gfxLabel();try{localStorage.setItem('mirador_gfx2',String(gfxLevel()))}catch(e){}
});
$('pHelp').addEventListener('click',()=>{
  $('pExtra').innerHTML='';
  const rows=[['Andar / dirigir','Arraste no lado esquerdo da tela. No carro: para cima acelera, para baixo freia e dá ré, para os lados vira.'],['Câmera','Arraste no lado direito da tela para olhar em volta. A câmera volta para trás de você sozinha.'],['ATIRAR / SOCAR','Mira automática no inimigo mais próximo. Segure para continuar atirando. Dentro do carro, atira pela janela.'],['ENTRAR / SAIR','Chegue perto de qualquer carro. Se tiver motorista, você o tira do carro.'],['CORRER / FREIO','A pé: corrida. No carro: freio de mão para derrapar.'],['História','São 5 atos. Marcadores com letra são personagens com missão: B Bené, I Iracema, L Lúcia, S Delegada, D Dudu, P Pimenta, Z Zeca/Padre. Várias missões podem estar abertas ao mesmo tempo.'],['Bicos','Marcadores menores (T, R, V, E, Q, K, X, G) começam serviços sem fim: mototáxi, resgate, vigilante, entregas, rachas, contratos, exportação e guerra de território. Cada um tem 100 níveis. Para encerrar, use a pausa ou saia do veículo por 20 segundos.'],['Progresso','Na pausa, toque em Progresso para ver quanto falta para os 100%.'],['Física','Os pneus têm limite de aderência: freie antes das curvas. Se o carro tombar ou capotar, vire o direcional para os lados para balançar e desvirar. Atropelamentos, explosões e quedas de moto derrubam as pessoas de verdade.'],['Estrelas','Crimes chamam a polícia. Fique fora da vista dela até as estrelas sumirem, ou pague a Pintura (P).'],['Mapa','Toque no mapa para marcar um destino; o GPS roxo mostra o caminho.'],['PC','WASD/setas andam, arraste com o mouse no lado direito para girar a câmera, Espaço atira, E entra, Shift corre/freia, Q arma, R rádio, M mapa, P pausa.']];
  for(const[a,b]of rows){const d=document.createElement('div');d.className='stat';d.style.flexDirection='column';d.style.gap='2px';const s1=document.createElement('b');s1.textContent=a;const s2=document.createElement('span');s2.style.opacity='.85';s2.style.fontWeight='500';s2.textContent=b;d.append(s1,s2);$('pExtra').appendChild(d)}
  try{$('pExtra').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
});
$('pStats').addEventListener('click',()=>{
  $('pExtra').innerHTML='';const s=G.stats;
  const rows=[['Missões concluídas',QUESTS.filter(q=>G.done[q.id]).length+'/'+QUESTS.length],['Pequis dourados',G.shells.length+'/'+SHELLS.length],['Carros roubados',s.stolen],['Carros explodidos',s.boom],['Inimigos derrubados',s.kills],['Distância dirigida',(s.dist/10000).toFixed(1)+' km'],['Tempo de jogo',Math.floor(s.play/60)+' min']];
  for(const[a,b]of rows){const d=document.createElement('div');d.className='stat';const s1=document.createElement('span');s1.textContent=a;const s2=document.createElement('b');s2.textContent=b;d.append(s1,s2);$('pExtra').appendChild(d)}
  try{$('pExtra').scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
});
$('pNew').addEventListener('click',()=>{
  if(!newConfirm){newConfirm=true;$('pNew').textContent='Toque de novo para apagar o progresso';return}
  newConfirm=false;closeModals();G.paused=false;newGame();
});
$('shopClose').addEventListener('click',()=>{$('shop').style.display='none';G.paused=false});
function toggleMap(){
  if(G.mode!=='play')return;
  const el=$('mapView');
  if(el.style.display==='flex'){el.style.display='none';G.paused=false;return}
  closeModals();G.paused=true;IN.fire=false;resetJoy();el.style.display='flex';gpsT=0;updateGPS(1);drawFullMap();
}
$('bMap').addEventListener('click',()=>{audioResume();toggleMap()});
$('mapClose').addEventListener('click',()=>toggleMap());
$('mapCanvas').addEventListener('pointerdown',e=>{
  const r=$('mapCanvas').getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width*WW,y=(e.clientY-r.top)/r.height*WH;
  if(G.waypoint&&dist(x,y,G.waypoint.x,G.waypoint.y)<250){G.waypoint=null;toast('Destino removido',1.4)}
  else{
    // encaixa no chão andável mais próximo
    let bx=x,by=y;
    for(let rr=0;rr<400;rr+=20){let ok=false;for(let a=0;a<TAU;a+=0.5){const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;const t=tileAt(px,py);if(t===TR||isWalk(t)){bx=px;by=py;ok=true;break}}if(ok)break}
    G.waypoint={x:bx,y:by,r:34,color:'#c77dff'};toast('Destino marcado no GPS',1.4);
  }
  gpsT=0;updateGPS(1);drawFullMap();sfx('click',0,0,1);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&G.mode==='play'&&!G.paused)togglePause()});
function showEnding(){
  closeModals();G.paused=true;IN.fire=false;resetJoy();
  const ex=$('endStats');ex.innerHTML='';const s=G.stats;
  for(const[a,b]of[['Tempo de jogo',Math.floor(s.play/60)+' min'],['Carros roubados',s.stolen],['Carros explodidos',s.boom],['Pequis dourados',G.shells.length+'/'+SHELLS.length],['Dinheiro',fmtMoney(G.money)]]){const d=document.createElement('div');d.className='stat';const s1=document.createElement('span');s1.textContent=a;const s2=document.createElement('b');s2.textContent=b;d.append(s1,s2);ex.appendChild(d)}
  $('ending').style.display='flex';sfx('mission',0,0,1);
}
$('endClose').addEventListener('click',()=>{$('ending').style.display='none';G.paused=false});

// ================== TELA DE TÍTULO ==================
function drawTitleArt(){
  const c=$('titleArt');const w=c.clientWidth||window.innerWidth,h=c.clientHeight||window.innerHeight;const d=Math.min(window.devicePixelRatio||1,2);
  c.width=w*d;c.height=h*d;const g=c.getContext('2d');g.scale(d,d);
  const hz=h*0.74;
  const sky=g.createLinearGradient(0,0,0,hz);sky.addColorStop(0,'#1b0b3a');sky.addColorStop(0.45,'#6a1b6e');sky.addColorStop(0.78,'#e2486b');sky.addColorStop(1,'#ffb02e');
  g.fillStyle=sky;g.fillRect(0,0,w,hz);
  const sr=Math.min(w,h)*0.2,sx=w*0.62,sy=hz-sr*0.35;
  const sun=g.createLinearGradient(0,sy-sr,0,sy+sr);sun.addColorStop(0,'#fff3a0');sun.addColorStop(1,'#ff6a3d');
  g.fillStyle=sun;g.beginPath();g.arc(sx,sy,sr,0,TAU);g.fill();
  g.fillStyle='#e2486b';for(let k=0;k<6;k++){const y=sy+sr*0.1+k*sr*0.15;g.fillRect(sx-sr,y,sr*2,2+k*1.2)}
  const r=mulberry32(7);
  g.fillStyle='#2a0f45';
  for(let x=-10;x<w;){const bw=20+r()*50,bh=h*(0.08+r()*0.22)*(Math.abs(x-w*0.45)<w*0.25?1.5:1);g.fillRect(x,hz-bh,bw,bh);
    g.fillStyle='rgba(255,200,120,0.55)';for(let wy=hz-bh+8;wy<hz-6;wy+=10)for(let wx=x+5;wx<x+bw-5;wx+=9)if(r()<0.3)g.fillRect(wx,wy,3,4);g.fillStyle='#2a0f45';x+=bw+2+r()*6}
  const sea=g.createLinearGradient(0,hz,0,h);sea.addColorStop(0,'#7a4a2a');sea.addColorStop(1,'#2a160c');g.fillStyle=sea;g.fillRect(0,hz,w,h-hz);
  g.fillStyle='rgba(255,170,80,0.35)';g.beginPath();g.moveTo(w*0.42,h);g.lineTo(w*0.58,hz);g.lineTo(w*0.6,hz);g.lineTo(w*0.62,h);g.fill()
  const palm=(x,s,flip)=>{g.strokeStyle='#14051f';g.lineWidth=s*0.09;g.beginPath();g.moveTo(x,h);g.quadraticCurveTo(x+(flip?-1:1)*s*0.3,h-s*0.6,x+(flip?-1:1)*s*0.15,h-s);g.stroke();
    g.fillStyle='#14051f';const tx=x+(flip?-1:1)*s*0.15,ty=h-s;for(let k=0;k<7;k++){const a=-Math.PI*0.95+k*Math.PI*0.32;g.save();g.translate(tx,ty);g.rotate(a);g.beginPath();g.ellipse(s*0.28,0,s*0.3,s*0.06,0.25,0,TAU);g.fill();g.restore()}};
  palm(w*0.08,h*0.55,false);palm(w*0.93,h*0.45,true);palm(w*0.2,h*0.32,false);
}

// ================== AQUECIMENTO ==================
// Decodifica modelos, envia texturas e compila shaders enquanto o título está na tela,
// para nada disso travar o jogo quando o primeiro carro ou policial aparecer.
async function prewarm(){
  const idle=()=>new Promise(r=>setTimeout(r,16)),on=()=>G.mode==='title',tmp=[];
  const tex=async t=>{for(let i=0;i<200&&!(t.image&&t.image.complete);i++)await idle();try{await t.image.decode()}catch(e){}if(on())renderer.initTexture(t)};
  try{
    const P=PLACES.safe;CAM.fx=P.x;CAM.fz=P.y;CAM.px=P.x-90;CAM.py=surfH(P.x,P.y)+45;CAM.pz=P.y;CAM.yaw=0;
    camera.position.set(CAM.px,CAM.py,CAM.pz);camera.lookAt(P.x,surfH(P.x,P.y),P.y);
    await gwInit();await idle();if(!on())return;
    ensureChunks(true);groundPump();
    for(const k of new Set(Object.values(MODEL_FOR))){await idle();if(!on())return;if(typeof M3D==='undefined'||!M3D[k])continue;m3dGeo(k);await tex(m3dMat(k,false).map)}
    const chars=[null].concat(typeof RIGD!=='undefined'?Object.keys(RIGD):[]);
    for(const k of chars){await idle();if(!on())return;if(k)await tex(getRig(k).mat.map);if(!on())return;
      const m=makeCharMesh({pk:'civ',alive:true,x:P.x,y:P.y,_rig:k,name:'',state:'idle',weapon:'fists'});m.position.set(P.x,surfH(P.x,P.y),P.y);tmp.push(m)}
    for(const t of['compacto','moto','policia']){const c=makeCar(t,P.x,P.y,0);removeEnt(G.cars,c);const m=makeCarMesh(c);m.traverse(o=>{if(o.isMesh)o.castShadow=true});m.position.set(P.x,surfH(P.x,P.y),P.y);tmp.push(m)}
    await idle();if(!on())return;
    for(const m of tmp)scene.add(m);envT=0;updateEnv(0);aimSun(surfH(P.x,P.y));renderFrame();
  }catch(e){console.warn('aquecimento',e)}
  finally{for(const m of tmp){scene.remove(m);if(m.userData.dispose)m.userData.dispose()}}
}

// ================== BOOT ==================
function boot(){
  resize();
  try{const v=localStorage.getItem('mirador_gfx2');if(v!==null){const l=+v;Q.post=l>=2;Q.shadows=l>=1;G.gfxLocked=true}}catch(e){}
  if(typeof THREE==='undefined'){const b=document.querySelector('#title .box');b.innerHTML='<h1>MIRA<br>DOR</h1><div class="sub">Não foi possível carregar o motor 3D. Verifique a internet e recarregue a página.</div>';return}
  genWorld();buildMapImage();genShells();genTapes();genZones();
  loadGfx().then(()=>boot2(save0));
}
let save0=null;
function boot2(){
  init3D();
  drawTitleArt();window.addEventListener('resize',()=>{if(G.mode==='title')drawTitleArt()});
  const save=loadSave();
  if(!save){$('tContinue').style.display='none';$('tNew').textContent='Jogar'}
  const start=fn=>{audioInit();audioResume();$('title').style.display='none';fn();setTimeout(()=>{const r=$('rotate');if(r)r.style.display='none'},9000)};
  $('tContinue').addEventListener('click',()=>start(()=>continueGame(save)));
  $('tNew').addEventListener('click',()=>start(()=>newGame()));
  requestAnimationFrame(t=>{last=t;frame(t)});
  prewarm();
  window.__PS={G,CAM,get M(){return M},startMission,PLACES,MISSIONS,enterCar,exitCar,setMinWanted,teleport:(x,y)=>{const f=G.player.car||G.player;f.x=x;f.y=y;G.cam.x=x;G.cam.y=y}};
}
var AQ_READY=true;
