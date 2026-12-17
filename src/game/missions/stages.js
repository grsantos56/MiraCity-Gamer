// ================== ETAPAS PRONTAS ==================
// Cada etapa tem text/start/update (o motor de missões) e auto (resolve sozinha: usada só nos testes).

// ir até um lugar
function stGo(k,o={}){return{
  text:o.text||('Vá até <b>'+placeName(k)+'</b>'),
  start(M){M.target=tgtAt(k,o.r||40,o.color);if(o.say)say(o.say[0],o.say[1]);if(o.wanted)setMinWanted(o.wanted)},
  update(M){if(o.inCar&&!G.player.car)return;if(o.noWanted&&G.wanted>0){M.target=null;return}M.target=tgtAt(k,o.r||40,o.color);return near(M.target,(o.r||40)+8)},
  auto(M){clearWanted();const p=placeXY(k);tp(p.x,p.y)}}}

// pegar um carro da missão
function stCar(type,o={}){const v=o.as||'car';return{
  text:o.text||('Entre no <b>'+(o.name||'carro')+'</b>'),
  start(M){const at=o.at?placeXY(o.at):focusEnt();const s=laneNear(at.x,at.y,o.min||60);
    const c=mCar(type,s.x,s.y,s.a,{color:o.color,stripe:o.stripe,hp:o.hp});c.blipColor='#4aa3ff';M.vars[v]=c;M.blips=[c];if(o.say)say(o.say[0],o.say[1])},
  update(M){const c=M.vars[v];if(c.dead||c.burn>0)return'O veículo foi destruído';M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};if(G.player.car===c){M.blips=[];return true}},
  auto(M){const c=M.vars[v];tp(c.x,c.y);enterCar(c,true)}}}

// dirigir até um lugar (com o carro da missão, tempo e estado mínimo opcionais)
function stDrive(k,o={}){const v=o.car===undefined?'car':o.car;return{
  text:M=>{const c=v&&M.vars[v];if(c&&G.player.car!==c)return'Volte para o <b>'+(o.name||'carro')+'</b>!';if(o.noWanted&&G.wanted>0)return'<b>Despiste a polícia</b> primeiro!';return o.text||('Leve até <b>'+placeName(k)+'</b>')},
  start(M){if(o.timer)M.timer=o.timer;M.blips=[];if(o.say)say(o.say[0],o.say[1]);if(o.wanted)setMinWanted(o.wanted)},
  update(M){const c=v&&M.vars[v];
    if(c){if(c.dead||c.burn>0)return o.failDead||'O veículo foi destruído';
      if(o.minHp&&c.hp<c.maxHp*o.minHp)return o.failHp||'A carga foi danificada demais';
      if(G.player.car!==c){M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};return}
      if(o.minHp)M.counter=(o.hpLabel||'Carga')+': '+Math.max(0,Math.round((c.hp/c.maxHp-o.minHp)/(1-o.minHp)*100))+'%'}
    else if(o.inCar&&!G.player.car){M.target=null;return}
    if(o.noWanted&&G.wanted>0){M.target=null;return}
    M.target=tgtAt(k,o.r||44,o.color);return near(M.target,(o.r||44)+8)},
  auto(M){const c=v&&M.vars[v];if(c&&G.player.car!==c){tp(c.x,c.y);enterCar(c,true)}clearWanted();const p=placeXY(k);tp(p.x,p.y)}}}

// eliminar inimigos (em ondas)
function stKill(o){return{
  text:M=>(o.text||'Elimine os <b>inimigos</b>')+' ('+Math.min((M.kills||0)-M.vars.k0,o.n)+'/'+o.n+')',
  start(M){M.vars.k0=M.kills||0;M.vars.sp=0;M.vars.t=0;if(o.say)say(o.say[0],o.say[1]);
    const first=Math.min(o.n,o.first||Math.min(o.n,6));
    for(let i=0;i<first;i++){const s=spot(o.at,o.r0||120,o.r1||360);facGuy(M,s.x,s.y,o.fac,{guard:o.guard,weapons:o.weapons})}M.vars.sp=first;
    if(o.car){const s=laneNear(placeXY(o.at).x,placeXY(o.at).y,700);const P=placeXY(o.at);const c=mDriven(M,o.car,s,{hostile:true,weapon:'smg',crew:2,color:'#1a1a1a'});
      c.ai={mode:'goto',tx:P.x,ty:P.y,stop:110,speed:300,onArrive:car=>{const dr=bailOut(car,false);if(dr){dr.state='attack';dr.hostile=true}for(let i=0;i<(car.crew||0);i++)facGuy(M,car.x+rnd(-14,14),car.y+rnd(-14,14),o.fac);car.crew=0}};M.vars.sp+=3}
    M.blips=mAlive(M)},
  update(M,dt){M.vars.t+=dt;const k=(M.kills||0)-M.vars.k0;
    const alive=mAlive(M).length;
    if(M.vars.sp<o.n&&(alive<3||M.vars.t>(o.waveT||22))){M.vars.t=0;const n=Math.min(o.n-M.vars.sp,o.wave||4);for(let i=0;i<n;i++){const s=spot(o.at,o.r0||220,o.r1||420);facGuy(M,s.x,s.y,o.fac,{weapons:o.weapons})}M.vars.sp+=n}
    if(alive===0&&M.vars.sp>=o.n&&k<o.n){const n=o.n-k;for(let i=0;i<n;i++){const s=spot(o.at,o.r0||200,o.r1||400);facGuy(M,s.x,s.y,o.fac,{weapons:o.weapons})}}
    M.blips=mAlive(M);M.target=o.noTarget?null:{x:placeXY(o.at).x,y:placeXY(o.at).y,r:60,color:'#ff3b3b',noRing:true};
    return k>=o.n},
  auto(M){for(const p of mAlive(M)){p.alive=false;p.dead=0}M.kills=M.vars.k0+o.n}}}

// destruir um carro que foge
function stDestroy(o){const v=o.as||'tgt';return{
  text:M=>{const c=M.vars[v];return c&&c.fleeing?(o.text2||'Destrua o <b>'+(o.name||'carro')+'</b>!'):(o.text||'Encontre o <b>'+(o.name||'carro')+'</b>')},
  start(M){const at=o.at?placeXY(o.at):{x:RG.center.x+rnd(-2500,2500),y:RG.center.y+rnd(-2500,2500)};const s=laneNear(at.x,at.y,o.min||500);
    const c=mDriven(M,o.type||'hilux',s,{hostile:true,weapon:o.weapon||'pistol',color:o.color||'#151515',stripe:o.stripe,hp:o.hp||420,crew:o.crew||0});
    setTraffic(c,s.ei,s.fw,s.k);c.ai.mode='cruise';c.ai.cruise=o.cruise||170;M.vars[v]=c;M.vars.far=0;c.blipColor='#ff3b3b';M.blips=[c];if(o.say)say(o.say[0],o.say[1])},
  update(M,dt){const c=M.vars[v];M.target={x:c.x,y:c.y,r:30,color:'#ff3b3b'};if(c.dead||c.burn>0)return true;
    const f=focusEnt(),d=dist(f.x,f.y,c.x,c.y);
    if(!c.fleeing&&d<(o.spotR||420)){c.fleeing=true;c.ai.flee=true;c.ai.mode='flee';if(o.fleeSay)say(o.fleeSay[0],o.fleeSay[1])}
    if(c.fleeing){M.counter=(o.label||'Alvo')+': '+Math.max(0,Math.round(c.hp/c.maxHp*100))+'%';if(d>(o.escR||1600)){M.vars.far+=dt;if(M.vars.far>8)return o.failEsc||'O alvo escapou'}else M.vars.far=0}},
  auto(M){const c=M.vars[v];carDamage(c,99999,G.player)}}}

// vários carros parados (para destruir)
function stWreck(o){return{
  text:M=>(o.text||'Destrua os <b>'+(o.name||'veículos')+'</b>')+' ('+M.vars.wk.filter(c=>c.dead||c.burn>0).length+'/'+o.n+')',
  start(M){M.vars.wk=[];const P=placeXY(o.at);for(let i=0;i<o.n;i++){const s=laneNear(P.x+rnd(-200,200),P.y+rnd(-200,200),20);const c=mCar(o.type||'van',s.x,s.y,s.a,{color:o.color||'#eeeeee',hp:o.hp||200});c.parked=true;c.blipColor='#ff3b3b';M.vars.wk.push(c)}
    for(let i=0;i<(o.guards||0);i++){const s=spot(o.at,60,260);facGuy(M,s.x,s.y,o.fac,{guard:true})}
    M.blips=M.vars.wk.slice();if(o.say)say(o.say[0],o.say[1])},
  update(M){M.blips=M.vars.wk.filter(c=>!(c.dead||c.burn>0)).concat(mAlive(M));const b=M.blips.find(c=>c.kind==='car');M.target=b?{x:b.x,y:b.y,r:30,color:'#ff3b3b'}:null;return M.vars.wk.every(c=>c.dead||c.burn>0)},
  auto(M){for(const c of M.vars.wk)carDamage(c,99999,G.player)}}}

// despistar a polícia
function stLose(level,o={}){return{
  text:o.text||'<b>Despiste a polícia</b>',
  start(M){setMinWanted(level);M.target=null;M.blips=[];if(o.say)say(o.say[0],o.say[1])},
  update(){return G.wanted===0},
  auto(){clearWanted()}}}

// recolher caixas espalhadas
function stCollect(o){return{
  text:M=>(o.text||'Recolha as <b>caixas</b>')+' ('+M.vars.cn+'/'+M.vars.need+')',
  start(M){M.vars.cn=0;M.vars.pk=[];if(o.timer)M.timer=o.timer;const P=placeXY(o.at);const spots=[];
    for(let k=0;k<500&&spots.length<o.n;k++){const sp=walkSpot(P.x,P.y,o.r0||200,o.r1||1400,[TS,TPL,TSA,TG,TP]);if(spots.some(q=>dist(q.x,q.y,sp.x,sp.y)<(o.gap||350)))continue;spots.push(sp)}
    for(const s of spots){const k=addPickup('package',s.x,s.y,{static:true,onTake:()=>{M.vars.cn++;floatText(s.x,s.y,o.item||'Caixa!','#ffd23f')}});k.blipColor='#ffd23f';M.vars.pk.push(k)}
    M.vars.need=spots.length;for(let i=0;i<(o.guards||0);i++){const s=spot(o.at,100,500);facGuy(M,s.x,s.y,o.fac,{guard:true})}if(o.say)say(o.say[0],o.say[1])},
  update(M){M.blips=M.vars.pk.filter(k=>G.pickups.includes(k)).concat(mAlive(M).filter(p=>p.state==='attack'));
    let b=null,bd=1e9;const f=focusEnt();for(const k of M.vars.pk){if(!G.pickups.includes(k))continue;const d=dist(f.x,f.y,k.x,k.y);if(d<bd){bd=d;b=k}}
    M.target=b?{x:b.x,y:b.y,r:18,color:'#ffd23f',noRing:true}:null;return M.vars.cn>=M.vars.need},
  auto(M){for(const k of M.vars.pk){if(G.pickups.includes(k)){removeEnt(G.pickups,k);k.onTake&&k.onTake()}}}}}

// segurar posição (com ondas de inimigos)
function stHold(o){return{
  text:M=>M.vars.inside?(o.text||'<b>Segure a posição!</b>'):(o.textOut||'Volte para a <b>área marcada</b>!'),
  start(M){M.progress=0;M.vars.t=99;M.vars.wv=0;if(o.wanted)setMinWanted(o.wanted);if(o.say)say(o.say[0],o.say[1])},
  update(M,dt){const P=placeXY(o.at),pl=G.player;
    M.vars.inside=(o.foot?!pl.car:true)&&dist((pl.car||pl).x,(pl.car||pl).y,P.x,P.y)<(o.r||90);
    M.target={x:P.x,y:P.y,r:o.r||90,color:'#7dffa1'};
    if(M.vars.inside)M.progress+=dt/o.secs;
    M.vars.t+=dt;if(M.vars.t>(o.every||14)&&M.vars.wv<(o.waves||3)){M.vars.t=0;M.vars.wv++;for(let i=0;i<(o.n||4);i++){const s=spot(o.at,260,420);facGuy(M,s.x,s.y,o.fac,{weapons:o.weapons})}}
    M.blips=mAlive(M);return M.progress>=1},
  auto(M){M.progress=1}}}

// seguir um carro de longe
function stTail(o){const v=o.as||'tail';return{
  text:M=>{const c=M.vars[v];if(!c)return'';const d=dist(focusEnt().x,focusEnt().y,c.x,c.y);return d<(o.minD||0)?'<b>Muito perto!</b> Dê distância':(o.text||'Siga o <b>'+(o.name||'carro')+'</b> sem ser visto')},
  start(M){const s=laneNear(placeXY(o.from).x,placeXY(o.from).y,o.min||80);const P=placeXY(o.to);
    const c=mDriven(M,o.type||'hilux',s,{color:o.color||'#263238',hp:o.hp||600,invuln:true});
    c.ai={mode:'goto',tx:P.x,ty:P.y,stop:70,speed:o.speed||170,onArrive:()=>{M.vars.arrived=true}};M.vars[v]=c;M.vars.far=0;M.vars.close=0;c.blipColor='#ffd23f';M.blips=[c];if(o.say)say(o.say[0],o.say[1])},
  update(M,dt){const c=M.vars[v];if(M.vars.arrived)return true;if(c.dead||c.burn>0)return'O alvo foi destruído';
    M.target={x:c.x,y:c.y,r:28,color:'#ffd23f',noRing:true};
    const f=focusEnt(),d=dist(f.x,f.y,c.x,c.y);
    if(d>(o.maxD||900)){M.vars.far+=dt;if(M.vars.far>7)return'Você perdeu o alvo de vista'}else M.vars.far=0;
    if(o.minD&&d<o.minD){M.vars.close+=dt;if(M.vars.close>3)return'Você foi visto!'}else M.vars.close=Math.max(0,M.vars.close-dt);
    return!!M.vars.arrived},
  auto(M){const c=M.vars[v];const P=placeXY(o.to);c.x=P.x;c.y=P.y;M.vars.arrived=true}}}

// escoltar um aliado até o destino
function stEscort(o){const v=o.as||'ally';return{
  text:M=>o.text||('Proteja o <b>'+(o.name||'comboio')+'</b> até <b>'+placeName(o.to)+'</b>'),
  start(M){const s=laneNear(placeXY(o.from).x,placeXY(o.from).y,o.min||80);const P=placeXY(o.to);
    const c=mDriven(M,o.type||'van',s,{pk:'npc',color:o.color||'#eeeeee',hp:o.hp||700,invuln:true});
    c.ai={mode:'goto',tx:P.x,ty:P.y,stop:60,speed:o.speed||190,onArrive:()=>{M.vars.arrived=true}};M.vars[v]=c;M.vars.t=0;M.vars.att=0;c.blipColor='#4aa3ff';M.blips=[c];if(o.say)say(o.say[0],o.say[1])},
  update(M,dt){const c=M.vars[v];if(M.vars.arrived)return true;if(c.dead||c.burn>0)return'O comboio foi destruído';
    M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff',noRing:true};M.counter=(o.name||'Comboio')+': '+Math.max(0,Math.round(c.hp/c.maxHp*100))+'%';
    M.vars.age=(M.vars.age||0)+dt;const f=focusEnt();if(M.vars.age>15&&dist(f.x,f.y,c.x,c.y)>1600)return'Você abandonou o comboio';
    M.vars.t+=dt;if(M.vars.t>(o.every||16)&&M.vars.att<(o.attackers||3)){M.vars.t=0;M.vars.att++;
      const s=laneNear(c.x,c.y,600);const a=mDriven(M,'hilux',s,{hostile:true,weapon:'smg',color:'#3e2723',crew:1});a.ai={mode:'chase'};a.blipColor='#ff3b3b'}
    M.blips=[c].concat(M.ents.filter(e=>e.kind==='car'&&e!==c&&!e.dead&&e.driver));
    return!!M.vars.arrived},
  auto(M){const c=M.vars[v];M.vars.arrived=true}}}

// buscar alguém de carro (encosta perto, a pessoa entra)
function stPickup(o){const v=o.as||'pax';return{
  text:M=>G.player.car?'Encoste ao lado de <b>'+o.name+'</b>':'Pegue um <b>carro</b> e busque <b>'+o.name+'</b>',
  start(M){let s;const fc=o.from&&M.vars[o.from];if(o.ped&&M.vars[o.ped]){M.vars[v]=M.vars[o.ped]}else{s=fc?freeSpot(fc.x+34,fc.y):spot(o.at,20,90);const q=mPed('npc',s.x,s.y,{name:o.name,state:'idle',shirt:o.shirt||'#4fc3f7',hair:o.hair,skin:o.skin,invuln:true});M.vars[v]=q}
    M.vars[v].blipColor='#7dffa1';M.blips=[M.vars[v]];if(o.say)say(o.say[0],o.say[1])},
  update(M){const q=M.vars[v],pl=G.player;M.target={x:q.x,y:q.y,r:40,color:'#7dffa1'};
    if(pl.car&&dist(pl.car.x,pl.car.y,q.x,q.y)<100&&pl.car.speed<80){removeEnt(G.peds,q);M.vars.car=pl.car;pl.car.mission=M;M.blips=[];if(o.onBoard)say(o.onBoard[0],o.onBoard[1]);return true}},
  auto(M){const q=M.vars[v];let c=G.player.car;if(c&&(c.dead||c.burn>0)){exitCar(true);c=null}if(!c){const s=laneNear(q.x,q.y,0);c=mCar('compacto',s.x,s.y,s.a);enterCar(c,true)}tp(q.x,q.y);removeEnt(G.peds,q);M.vars.car=c;c.mission=M}}}

// derrubar um chefe (com guarda-costas)
function stBoss(o){return{
  text:o.text||('Derrube <b>'+o.name+'</b>'),
  start(M){const P=placeXY(o.at);for(let i=0;i<(o.guards||6);i++){const s=spot(o.at,60,300);facGuy(M,s.x,s.y,o.fac,{guard:true,alertR:460,weapons:o.weapons||['smg','pistol','shotgun']})}
    const s=spot(o.at,10,60);const b=facGuy(M,s.x,s.y,o.fac,{guard:true,alertR:520,name:o.name.toUpperCase(),boss:true,hp:o.hp||500,armor:o.armor||80,weapon:o.weapon||'shotgun',shirt:o.shirt||'#f5f5f5'});
    b.accuracy=o.acc||1.2;M.vars.boss=b;M.boss=b;b.blipColor='#ff5252';M.blips=mAlive(M);if(o.say)say(o.say[0],o.say[1])},
  update(M){M.blips=mAlive(M);const b=M.vars.boss;M.target={x:b.x,y:b.y,r:30,color:'#ff5252',noRing:true};return!b.alive},
  auto(M){const b=M.vars.boss;b.alive=false;b.dead=0;M.boss=null}}}

// plantar algo (bomba, escuta, prova) a pé e, se for bomba, sair de perto antes de explodir
function stPlant(o){return{
  text:M=>M.vars.planted?(o.boom?'<b>Afaste-se!</b> A bomba vai explodir':'Pronto!'):(G.player.car?'Saia do carro e <b>'+(o.verb||'plante a bomba')+'</b>':(M.vars.in?(o.doing||'Plantando…'):(o.text||'Vá até o <b>alvo</b> e '+(o.verb||'plante a bomba')))),
  start(M){const P=o.car&&M.vars[o.car]?M.vars[o.car]:placeXY(o.at);M.vars.spot={x:P.x,y:P.y};M.progress=0;M.vars.planted=false;
    for(let i=0;i<(o.guards||0);i++){const s=spot(o.at,80,300);facGuy(M,s.x,s.y,o.fac,{guard:true})}if(o.say)say(o.say[0],o.say[1])},
  update(M,dt){const pl=G.player,S=o.car&&M.vars[o.car]?M.vars[o.car]:M.vars.spot;
    if(!M.vars.planted){M.target={x:S.x,y:S.y,r:28,color:'#ff8c42'};M.vars.in=!pl.car&&dist(pl.x,pl.y,S.x,S.y)<34;if(M.vars.in)M.progress+=dt/(o.secs||4);
      if(M.progress>=1){M.vars.planted=true;M.progress=null;M.vars.bt=o.boom?6:0;sfx('beep',0,0,1);if(!o.boom)return true}return}
    M.blips=mAlive(M);M.vars.bt-=dt;M.counter='Explosão em '+Math.max(0,Math.ceil(M.vars.bt))+'s';
    if(M.vars.bt<=0){explode(S.x,S.y,G.player,true);if(o.car&&M.vars[o.car])carDamage(M.vars[o.car],99999,G.player);M.counter=null;return true}},
  auto(M){M.vars.planted=true;M.vars.bt=0;if(o.boom){const S=M.vars.spot;if(o.car&&M.vars[o.car])carDamage(M.vars[o.car],99999,G.player)}}}}

// fotografar / vigiar: ficar na distância certa por um tempo
function stPhoto(o){return{
  text:M=>M.vars.close?'<b>Muito perto!</b> Afaste-se':(M.vars.ok?(o.doing||'Fotografando…'):(o.text||'Chegue perto (mas não demais) de <b>'+o.name+'</b>')),
  start(M){const s=spot(o.at,10,80);const q=mPed('npc',s.x,s.y,{name:o.name,state:'idle',shirt:o.shirt||'#eeeeee',invuln:true});M.vars.tgt=q;
    for(let i=0;i<(o.guards||0);i++){const g=spot(o.at,30,140);const gg=facGuy(M,g.x,g.y,o.fac||'milicia',{guard:true,alertR:120});gg.hostile=true}
    M.progress=0;M.vars.cl=0;q.blipColor='#ffd23f';M.blips=[q];if(o.say)say(o.say[0],o.say[1])},
  update(M,dt){const q=M.vars.tgt,f=focusEnt(),d=dist(f.x,f.y,q.x,q.y);M.target={x:q.x,y:q.y,r:24,color:'#ffd23f',noRing:true};
    M.vars.close=d<(o.minD||70);M.vars.ok=!M.vars.close&&d<(o.maxD||240);
    if(M.vars.close){M.vars.cl+=dt;if(M.vars.cl>2.5)return'Você foi visto!'}else M.vars.cl=Math.max(0,M.vars.cl-dt*0.5);
    if(M.vars.ok)M.progress+=dt/(o.secs||7);return M.progress>=1},
  auto(M){M.progress=1}}}

// perseguir a pé e dar uns socos até a pessoa se render
function stChaseFoot(o){return{
  text:M=>M.vars.st===1?'Alcance <b>'+o.name+'</b> e dê uns socos':'Encontre <b>'+o.name+'</b>',
  start(M){const fc=o.from&&M.vars[o.from];const s=fc?freeSpot(fc.x+26,fc.y):spot(o.at,40,220);const q=mPed('npc',s.x,s.y,{name:o.name,state:'idle',shirt:o.shirt||'#ce93d8',hp:70});q.maxDmg=22;M.vars.q=q;M.vars.st=0;q.blipColor='#ce93d8';M.blips=[q];
    q.onHurt=p=>{if(p.hp<=32){p.state='surrender';p.invuln=true}}},
  update(M){const q=M.vars.q;if(!q.alive)return o.name+' precisava estar vivo!';M.target={x:q.x,y:q.y,r:22,color:'#ce93d8',noRing:true};
    const f=focusEnt(),d=dist(f.x,f.y,q.x,q.y);
    if(M.vars.st===0&&d<170){M.vars.st=1;q.state='flee';q.threat=G.player;q.fleeT=999;q.fleeSpd=o.spd||80;if(o.say)say(o.say[0],o.say[1]);if(!G.player.car)G.player.weapon='fists'}
    if(q.state==='surrender'){q.invuln=true;return true}
    if(M.vars.st===1&&d>1100)return o.name+' fugiu'},
  auto(M){M.vars.q.state='surrender'}}}

// conversa no meio da missão
function stTalk(lines){return{text:'',start(M){M.vars.tk=false;dialog(lines,()=>{M.vars.tk=true})},update(M){return M.vars.tk},auto(){let n=0;while(dialogOpen&&n<40){nextLine();n++}}}}
// esperar alguns segundos (ex.: alguém fazendo algo)
function stWait(secs,text){return{text,start(M){M.progress=0},update(M,dt){M.progress+=dt/secs;return M.progress>=1},auto(M){M.progress=1}}}
// visitar vários lugares, em qualquer ordem
function stVisit(keys,o={}){return{
  text:M=>(o.text||'Passe nos lugares marcados')+' ('+M.vars.vs.length+'/'+keys.length+')',
  start(M){M.vars.vs=[]},
  update(M){const f=focusEnt();let best=null,bd=1e9;for(const k of keys){if(M.vars.vs.includes(k))continue;const p=placeXY(k);const d=dist(f.x,f.y,p.x,p.y);if(d<60){M.vars.vs.push(k);floatText(p.x,p.y,placeName(k)+' ✓','#7dffa1');sfx('beep',0,0,0.7);continue}if(d<bd){bd=d;best=k}}
    M.target=best?tgtAt(best,44,o.color):null;return M.vars.vs.length>=keys.length},
  auto(M){M.vars.vs=keys.slice()}}}

// roubar um carro vigiado e levar até um lugar sem estragar muito
function stSteal(o){return[
  {text:'Roube o <b>'+(o.name||'carro')+'</b>',
   start(M){const P=placeXY(o.at);const s=laneNear(P.x,P.y,20);const c=mCar(o.type,s.x,s.y,s.a,{color:o.color,stripe:o.stripe,hp:o.hp});c.parked=true;M.vars.car=c;c.blipColor='#4aa3ff';
     for(let i=0;i<(o.guards||0);i++){const g=spot(o.at,40,220);facGuy(M,g.x,g.y,o.fac,{guard:true})}M.blips=[c];if(o.say)say(o.say[0],o.say[1])},
   update(M){const c=M.vars.car;if(c.dead||c.burn>0)return'O veículo foi destruído';M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};M.blips=[c].concat(mAlive(M));if(G.player.car===c){if(o.wanted)setMinWanted(o.wanted);return true}},
   auto(M){const c=M.vars.car;tp(c.x,c.y);enterCar(c,true)}},
  stDrive(o.to,{name:o.name,minHp:o.minHp,hpLabel:'Estado',noWanted:!!o.wanted,timer:o.timer,text:'Leve o <b>'+(o.name||'carro')+'</b> até <b>'+placeName(o.to)+'</b>'})]}

// racha: largada, contagem e corrida com checkpoints
function stRace(o){return[
  {text:'Vá até a <b>largada</b> do racha',
   start(M){
     const C=RG.center,anchors=[];const n=o.anchors||6,R=o.R||4200,seed=o.seed||1;const rn=mulberry32(seed*977);
     for(let k=0;k<n;k++){const ang=k/n*TAU+rn()*0.6;const rr=R*(0.55+rn()*0.6);const x=C.x+(o.dx||0)+Math.cos(ang)*rr,y=C.y+(o.dy||0)+Math.sin(ang)*rr*0.75;
       let best=-1,bd=Infinity;for(let i=0;i<RG.nodes.length;i++){const nd=RG.nodes[i];if(!nd.main)continue;const d=dist2(nd.x,nd.y,x,y);if(d<bd){bd=d;best=i}}
       if(best>=0&&anchors[anchors.length-1]!==best&&anchors[0]!==best)anchors.push(best)}
     let route=[];
     for(let k=0;k<anchors.length;k++){const a=RG.nodes[anchors[k]],b=RG.nodes[anchors[(k+1)%anchors.length]];const p=routePoints(a.x,a.y,b.x,b.y)||[[a.x,a.y],[b.x,b.y]];route=route.concat(route.length?p.slice(1):p)}
     const cps=[];let acc=0;for(let k=1;k<route.length;k++){acc+=dist(route[k-1][0],route[k-1][1],route[k][0],route[k][1]);if(acc>=(o.gap||520)||k===route.length-1){cps.push({x:route[k][0],y:route[k][1]});acc=0}}
     M.vars.cps=cps;M.vars.laps=o.laps||2;const s0=route[0],s1=route[Math.min(3,route.length-1)];M.vars.start={x:s0[0],y:s0[1],a:Math.atan2(s1[1]-s0[1],s1[0]-s0[0])};
     M.target={x:M.vars.start.x,y:M.vars.start.y,r:60,color:'#ffd23f'}},
   update(M){return near(M.target,75)},
   auto(M){tp(M.vars.start.x,M.vars.start.y)}},
  {text:'Prepare-se…',
   start(M){const pl=G.player,st=M.vars.start;if(pl.car)exitCar(true);
     for(let i=G.cars.length-1;i>=0;i--){const c=G.cars[i];if(!c.mission&&dist(c.x,c.y,st.x,st.y)<420&&c!==pl.lastCar){if(c.driver)c.driver.remove=true;G.cars.splice(i,1)}}
     const ca=Math.cos(st.a),sa=Math.sin(st.a);const mk=(back,lat)=>({x:st.x-ca*back-sa*lat,y:st.y-sa*back+ca*lat});
     const p0=mk(0,14);const car=mCar(o.car||'unoz',p0.x,p0.y,st.a,{color:o.color||'#ffd23f',stripe:'#111'});enterCar(car,true);M.vars.car=car;
     const cols=['#d32f2f','#7b1fa2','#1565c0','#2e7d32','#f57c00'];const pos=[[0,-14],[70,14],[70,-14],[140,14],[140,-14]];M.vars.racers=[];
     for(let k=0;k<(o.rivals||3);k++){const q=mk(pos[k][0],pos[k][1]);const c=mCar(pick(o.rivalCars||['unoz','hilux','compacto']),q.x,q.y,st.a,{color:cols[k],stripe:'#fff'});
       const d=mPed('gang',q.x,q.y,{});d.car=c;c.driver=d;c.ai={mode:'race',cps:M.vars.cps,cpi:0,skill:(o.skill||0.9)-k*0.025,path:null,repath:0,lead:0};c.hold=true;M.vars.racers.push(c);c.blipColor='#ff7b7b'}
     M.blips=M.vars.racers;M.vars.cd=3.99;G.freeze=true;M.vars.last=4;CAM.yaw=st.a;CAM.init=false},
   update(M,dt){M.vars.cd-=dt;const s=Math.ceil(M.vars.cd);if(s!==M.vars.last&&s>0){M.vars.last=s;bigMsg(String(s),'','good',0.8);sfx('beep',0,0,1)}
     if(M.vars.cd<=0){G.freeze=false;bigMsg('VAI!','','good',1);sfx('go',0,0,1);for(const c of M.vars.racers)c.hold=false;return true}},
   auto(M){M.vars.cd=0;G.freeze=false;for(const c of M.vars.racers)c.hold=false}},
  {text:M=>'Racha: Volta <b>'+Math.min(M.vars.laps,Math.floor(M.vars.cpi/M.vars.cps.length)+1)+'/'+M.vars.laps+'</b> · Posição <b>'+M.vars.pos+'º</b>',
   start(M){M.vars.cpi=0;M.vars.pos=(o.rivals||3)+1},
   update(M){const pl=G.player,car=M.vars.car,n=M.vars.cps.length,total=n*M.vars.laps;
     if(M.vars.cpi>=total)return true;
     if(car.dead||car.burn>0)return'Seu carro foi destruído';if(pl.car!==car)return'Você abandonou o racha';
     const cp=M.vars.cps[M.vars.cpi%n];M.target={x:cp.x,y:cp.y,r:70,color:M.vars.cpi===total-1?'#7dffa1':'#ffd23f'};
     if(dist(car.x,car.y,cp.x,cp.y)<90){M.vars.cpi++;sfx('beep',0,0,0.8);if(M.vars.cpi>=total)return true}
     const pd=dist(car.x,car.y,cp.x,cp.y);let pos=1;
     for(const r of M.vars.racers){if(!r.ai||r.ai.mode!=='race'||r.dead)continue;const rcp=M.vars.cps[r.ai.cpi%n];const rd=dist(r.x,r.y,rcp.x,rcp.y);
       r.ai.lead=(r.ai.cpi-M.vars.cpi)*600+(pd-rd);if(r.ai.lead>0)pos++;if(r.ai.cpi>=total)return'Você perdeu o racha'}
     M.vars.pos=pos},
   auto(M){M.vars.cpi=M.vars.cps.length*M.vars.laps}}]}

// definição de missão
function QD(id,o){return Object.assign({id,line:'main',req:[],reward:800,intro:[],outro:[],stages:[]},o)}
function flat(a){return[].concat(...a.map(x=>Array.isArray(x)?x:[x]))}
