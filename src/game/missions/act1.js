// ================== MISSÕES ==================
const MISSIONS=[
{title:'De volta a Mirador',giver:BENE,at:null,reward:250,
 intro:[[CAIO,'Mirador... seis anos longe e essa cidade continua quente.'],[BENET,'Isaléo? Que bom que chegou! Os Tubarões estão apertando a oficina. Vem pra cá.'],[BENET,'Pega um carro aí — ninguém vai sentir falta de um — e me encontra na oficina.'],[DICA,'Arraste no lado esquerdo da tela para andar e no lado direito para girar a câmera. Chegue perto de um carro e toque em ENTRAR.']],
 stages:[
  {text:'Entre em um <b>carro</b> (chegue perto e toque em ENTRAR)',update(){return!!G.player.car}},
  {text:'Dirija até a <b>Oficina do Bené</b> (siga o GPS roxo no minimapa)',start(M){M.target=tgtPlace('bene',40)},update(M){return near(M.target,48)}},
 ],
 outro:[[BENE,'Olha só quem voltou! Tá a cara do seu pai.'],[BENE,'O Vargas e os Tubarões querem a oficina pra lavar dinheiro. Eu não vendo.'],[BENE,'Fica por aqui. Quando quiser trabalho, é só passar no marcador amarelo.'],[DICA,'Toque em MAPA para ver as ruas de Mirador. Na sua CASA (C) você salva o jogo. No ARSENAL (A) compra armas.']]},

{title:'Peça Urgente',giver:BENE,at:'bene',reward:500,
 intro:[[BENE,'O Zeca, lá do outro lado da cidade, precisa dessa peça pra ontem.'],[BENE,'Leva a minha picape. Se arrebentar a picape, a peça vai junto. E o relógio tá correndo.']],
 stages:[
  {text:'Entre na <b>picape do Bené</b>',start(M){const s=laneNear(PLACES.bene.x,PLACES.bene.y,60);const c=mCar('picape',s.x,s.y,s.a,{color:'#d35400'});M.vars.car=c;c.blipColor='#4aa3ff';M.blips=[c]},
   update(M){const c=M.vars.car;if(c.dead||c.burn>0)return'A picape foi destruída';M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};return G.player.car===c}},
  {text:M=>G.player.car===M.vars.car?'Entregue a peça na <b>Oficina do Zeca</b>':'Volte para a <b>picape</b>!',start(M){M.timer=130;M.blips=[]},
   update(M){const c=M.vars.car;if(c.dead||c.burn>0)return'A picape (e a peça) foi destruída';
     if(G.player.car!==c){M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};return}
     M.target=tgtPlace('zeca',44);return near(M.target,52)}},
 ],
 outro:[[ZECA,'Na hora certa! Fala pro Bené que eu tô devendo uma.'],[ZECA,'E cuidado: os Tubarões andam de olho em quem ajuda o velho.']]},

{title:'Cobrança',giver:BENE,at:'bene',reward:600,
 intro:[[BENE,'O Juninho me deve três meses de conserto. Ele vive de bobeira ali pelo Mercado.'],[BENE,'Não precisa machucar muito. Só… convence ele a pagar.'],[DICA,'Use os PUNHOS: toque em ARMA para trocar e em ATIRAR para socar.']],
 stages:[
  {text:'Encontre o <b>Juninho</b> perto do Mercado',start(M){
     const sp=walkSpot(PLACES.market.x,PLACES.market.y,40,260,[TS,TPL,TP]);const x=sp.x,y=sp.y;
     const j=mPed('npc',x,y,{name:'Juninho',state:'idle',shirt:'#ce93d8',hp:70});j.maxDmg=22;M.vars.j=j;j.blipColor='#ce93d8';M.blips=[j]},
   update(M){const j=M.vars.j;if(!j.alive)return'O Juninho precisava estar vivo!';M.target={x:j.x,y:j.y,r:26,color:'#ce93d8'};const f=focusEnt();return dist(f.x,f.y,j.x,j.y)<170}},
  {text:'Alcance o <b>Juninho</b> e dê uns socos nele',start(M){
     const j=M.vars.j;j.state='flee';j.threat=G.player;j.fleeT=999;j.fleeSpd=80;say(JUN,'Ih, é o sobrinho do Bené! Fui!');
     if(!G.player.car)G.player.weapon='fists';
     j.onHurt=p=>{if(p.hp<=32){p.state='surrender';p.invuln=true}}},
   update(M){const j=M.vars.j;if(!j.alive)return'O Juninho precisava estar vivo!';M.target={x:j.x,y:j.y,r:22,color:'#ce93d8'};
     if(j.state==='surrender')return true;const f=focusEnt();if(dist(f.x,f.y,j.x,j.y)>1100)return'O Juninho fugiu'}},
  {text:'Pegue a <b>grana</b> do Juninho',start(M){const j=M.vars.j;say(JUN,'Tá bom, tá bom! Leva tudo, pelo amor!');
     const k=addPickup('package',j.x+22,j.y,{static:true,onTake:()=>{M.vars.got=true}});M.vars.bag=k;M.target={x:k.x,y:k.y,r:20,color:'#7dffa1'}},
   update(M){return!!M.vars.got}},
  {text:'Leve a grana para o <b>Bené</b>',start(M){M.target=tgtPlace('bene',40);const j=M.vars.j;j.state='flee';j.fleeT=6;j.invuln=false;M.blips=[]},update(M){return near(M.target,48)}},
 ],
 outro:[[BENE,'Ha! Sabia que você resolvia.'],[BENE,'Mas tem coisa pior vindo. O Vargas mandou dizer que hoje à noite os Tubarões passam aqui.']]},

{title:'Visita Indesejada',giver:BENE,at:'bene',reward:800,
 intro:[[BENE,'Eles estão chegando, Isaléo. Pega essa pistola. Era do seu pai.'],[CAIO,'Fica lá dentro, tio. Deixa comigo.'],[DICA,'Com uma arma na mão, ATIRAR mira sozinho no inimigo mais próximo. Mantenha o botão pressionado.']],
 setup(){giveWeapon('pistol',72);G.player.weapon='pistol'},
 stages:[
  {text:M=>'Elimine os <b>Tubarões</b> ('+(M.kills||0)+'/8)',start(M){
     const P=PLACES.bene;M.vars.t=0;M.vars.wave=1;
     for(let k=0;k<5;k++){const s=walkSpot(P.x,P.y,320,460);const g=gangGuy(s.x,s.y,{weapon:k<3?'pistol':null});g.blipColor='#ff3b3b'}
     M.blips=M.ents.filter(e=>e.kind==='ped')},
   update(M,dt){
     M.vars.t+=dt;
     if(M.vars.wave===1&&((M.kills||0)>=4||M.vars.t>30)){
       M.vars.wave=2;const P=PLACES.bene;const s=laneNear(P.x,P.y,700);
       const c=mCar('hilux',s.x,s.y,s.a,{color:'#111',stripe:'#d32f2f'});
       const d=mPed('gang',s.x,s.y,{hostile:true,weapon:'smg',shirt:'#111',cap:'#b71c1c'});d.car=c;c.driver=d;c.crew=2;
       c.ai={mode:'goto',tx:P.x,ty:P.y,stop:120,speed:330,onArrive:car=>{const dr=bailOut(car,false);if(dr)dr.state='attack';for(const q of G.peds)if(q.mission===M&&q.alive&&!q.car)q.state='attack'}};
       say(BENE,'Isaléo! Tem um carro preto chegando cheio de Tubarão!');
     }
     M.blips=G.peds.filter(p=>p.mission===M&&p.alive);
     return(M.kills||0)>=8}},
 ],
 outro:[[BENE,'Eles vão voltar, mas agora sabem que a oficina tem dono.'],[BENE,'Vai falar com a Dona Iracema, no galpão da Rua da Serraria. Ela odeia o Vargas mais do que eu.'],[DICA,'A Submetralhadora foi liberada no Arsenal (A).']]},

{title:'Carga Quente',giver:IRA,at:'iracema',reward:1500,
 intro:[[IRA,'Então você é o sobrinho do Bené. Tem cara de quem sabe dirigir.'],[IRA,'Cinco caixas minhas ficaram espalhadas aqui pela Serraria depois de uma batida. Recolhe antes que a polícia ache.'],[IRA,'E se a polícia aparecer… você nunca me viu.']],
 stages:[
  {text:M=>'Recolha as <b>caixas</b> pela Serraria ('+M.vars.n+'/5)',start(M){
     M.timer=195;M.vars.n=0;M.vars.pk=[];
     const spots=[];const I=PLACES.iracema;
     for(let k=0;k<400&&spots.length<5;k++){
       const sp=walkSpot(I.x,I.y,500,1900,[TS,TPL,TSA,TG,TP]);
       if(dist(sp.x,sp.y,I.x,I.y)<450)continue;
       if(spots.some(q=>dist(q.x,q.y,sp.x,sp.y)<500))continue;
       spots.push(sp);
     }
     for(const s of spots){const k=addPickup('package',s.x,s.y,{static:true,onTake:()=>{M.vars.n++;floatText(s.x,s.y,'Caixa!','#ffd23f')}});k.blipColor='#ffd23f';M.vars.pk.push(k)}
     M.vars.need=spots.length},
   update(M){M.blips=M.vars.pk.filter(k=>G.pickups.includes(k));
     let b=null,bd=1e9;const f=focusEnt();for(const k of M.blips){const d=dist(f.x,f.y,k.x,k.y);if(d<bd){bd=d;b=k}}
     M.target=b?{x:b.x,y:b.y,r:18,color:'#ffd23f',noRing:true}:null;
     return M.vars.n>=M.vars.need}},
  {text:'A polícia viu tudo! <b>Despiste a polícia</b>',start(M){M.blips=[];setMinWanted(2)},update(){return G.wanted===0}},
  {text:M=>G.wanted>0?'<b>Despiste a polícia</b> primeiro!':'Leve a carga ao <b>galpão da Iracema</b>',
   update(M){if(G.wanted>0){M.target=null;return}M.target=tgtPlace('iracema',44,'#ff8c42');return near(M.target,50)}},
 ],
 outro:[[IRA,'Limpo e sem polícia atrás. Gostei de você, Isaléo.'],[DICA,'A Escopeta foi liberada no Arsenal.']]},

{title:'Caça ao Tubarão',giver:IRA,at:'iracema',reward:2000,
 intro:[[IRA,'Um carro do Vargas está rodando pela cidade com o livro-caixa dele.'],[IRA,'Quero aquele carro em pedaços. Atira, bate, joga no Itapecuru, tanto faz.']],
 stages:[
  {text:'Encontre o <b>carro do Tubarão</b>',start(M){
     const s=laneNear(RG.center.x+rnd(-1500,1500),RG.center.y+rnd(-1500,1500),900);
     const c=mCar('hilux',s.x,s.y,s.a,{color:'#151515',stripe:'#d32f2f',hp:420});
     const d=mPed('gang',s.x,s.y,{hostile:true,weapon:'pistol'});d.car=c;c.driver=d;c.crew=1;
     setTraffic(c,s.ei,s.fw,s.k);c.ai.mode='cruise';c.ai.cruise=170;
     M.vars.car=c;c.blipColor='#ff3b3b';M.blips=[c]},
   update(M){const c=M.vars.car;M.target={x:c.x,y:c.y,r:30,color:'#ff3b3b'};if(c.dead)return true;const f=focusEnt();return dist(f.x,f.y,c.x,c.y)<420}},
  {text:'Destrua o <b>carro do Tubarão</b>!',start(M){const c=M.vars.car;M.vars.far=0;if(c.dead)return;c.ai.flee=true;c.ai.mode='flee';say(IRA,'Ele te viu! Não deixa escapar!')},
   update(M,dt){const c=M.vars.car;M.target={x:c.x,y:c.y,r:30,color:'#ff3b3b'};if(c.dead)return true;
     M.counter='Carro do Tubarão: '+Math.max(0,Math.round(c.hp/c.maxHp*100))+'%';
     const f=focusEnt();if(dist(f.x,f.y,c.x,c.y)>1500){M.vars.far+=dt;if(M.vars.far>7)return'O carro do Tubarão escapou'}else M.vars.far=0}},
 ],
 outro:[[IRA,'Ha! O Vargas vai sentir esse no bolso.'],[IRA,'Hoje à noite tem racha pelas avenidas. Aparece aqui quando estiver pronto.']]},

{title:'Racha da Avenida',giver:IRA,at:'iracema',reward:2500,
 intro:[[IRA,'O racha de Mirador é do Vargas. Os pilotos dele sempre ganham. Sempre.'],[IRA,'Te arrumei um Uno envenenado. Duas voltas. Chega em primeiro e a grana é sua.'],[DICA,'No carro: joystick para cima acelera, para baixo freia e dá ré, para os lados vira. Segure FREIO nas curvas para derrapar.']],
 setup(M){
   const C=RG.center,anchors=[];
   for(let k=0;k<6;k++){const ang=k/6*TAU+0.4;const x=C.x+Math.cos(ang)*5200,y=C.y+Math.sin(ang)*3800;
     let best=-1,bd=Infinity;for(let i=0;i<RG.nodes.length;i++){const n=RG.nodes[i];if(!n.main)continue;if(!n.adj.some(ei=>RG.edges[ei].c<=4))continue;const d=dist2(n.x,n.y,x,y);if(d<bd){bd=d;best=i}}
     if(best>=0&&anchors[anchors.length-1]!==best)anchors.push(best)}
   let route=[];
   for(let k=0;k<anchors.length;k++){const a=RG.nodes[anchors[k]],b=RG.nodes[anchors[(k+1)%anchors.length]];const p=routePoints(a.x,a.y,b.x,b.y)||[[a.x,a.y],[b.x,b.y]];route=route.concat(route.length?p.slice(1):p)}
   const cps=[];let acc=0;
   for(let k=1;k<route.length;k++){acc+=dist(route[k-1][0],route[k-1][1],route[k][0],route[k][1]);if(acc>=550||k===route.length-1){cps.push({x:route[k][0],y:route[k][1]});acc=0}}
   M.vars.cps=cps;M.vars.route=route;
   const s0=route[0],s1=route[Math.min(3,route.length-1)];M.vars.start={x:s0[0],y:s0[1],a:Math.atan2(s1[1]-s0[1],s1[0]-s0[0])};
 },
 stages:[
  {text:'Vá até a <b>largada</b> do racha',start(M){const st=M.vars.start;M.target={x:st.x,y:st.y,r:60,color:'#ffd23f'}},update(M){return near(M.target,75)}},
  {text:'Prepare-se…',start(M){
     const pl=G.player,st=M.vars.start;
     if(pl.car){exitCar(true)}
     for(let i=G.cars.length-1;i>=0;i--){const c=G.cars[i];if(!c.mission&&dist(c.x,c.y,st.x,st.y)<420&&c!==pl.lastCar){if(c.driver)c.driver.remove=true;G.cars.splice(i,1)}}
     const ca=Math.cos(st.a),sa=Math.sin(st.a);
     const mk=(back,lat)=>({x:st.x-ca*back-sa*lat,y:st.y-sa*back+ca*lat});
     const p0=mk(0,14);
     const car=mCar('unoz',p0.x,p0.y,st.a,{color:'#ffd23f',stripe:'#111'});
     enterCar(car,true);M.vars.car=car;
     const cols=['#d32f2f','#7b1fa2','#1565c0'];const pos=[[0,-14],[70,14],[70,-14]];M.vars.racers=[];
     for(let k=0;k<3;k++){const q=mk(pos[k][0],pos[k][1]);const c=mCar(k===2?'hilux':'unoz',q.x,q.y,st.a,{color:cols[k],stripe:'#fff'});
       const d=mPed('gang',q.x,q.y,{});d.car=c;c.driver=d;c.ai={mode:'race',cps:M.vars.cps,cpi:0,skill:[0.9,0.87,0.85][k],path:null,repath:0,lead:0};c.hold=true;M.vars.racers.push(c);c.blipColor='#ff7b7b'}
     M.blips=M.vars.racers;M.vars.cd=3.99;G.freeze=true;M.vars.last=4;CAM.yaw=st.a;CAM.init=false},
   update(M,dt){M.vars.cd-=dt;const s=Math.ceil(M.vars.cd);if(s!==M.vars.last&&s>0){M.vars.last=s;bigMsg(String(s),'','good',0.8);sfx('beep',0,0,1)}
     if(M.vars.cd<=0){G.freeze=false;bigMsg('VAI!','','good',1);sfx('go',0,0,1);for(const c of M.vars.racers)c.hold=false;return true}}},
  {text:M=>'Racha: Volta <b>'+Math.min(2,Math.floor(M.vars.cpi/M.vars.cps.length)+1)+'/2</b> · Posição <b>'+M.vars.pos+'º</b>',start(M){M.vars.cpi=0;M.vars.pos=4},
   update(M,dt){
     const pl=G.player,car=M.vars.car,n=M.vars.cps.length,total=n*2;
     if(car.dead||car.burn>0)return'Seu carro foi destruído';
     if(pl.car!==car)return'Você abandonou o racha';
     const cp=M.vars.cps[M.vars.cpi%n];
     M.target={x:cp.x,y:cp.y,r:70,color:M.vars.cpi===total-1?'#7dffa1':'#ffd23f'};
     if(dist(car.x,car.y,cp.x,cp.y)<90){M.vars.cpi++;sfx('beep',0,0,0.8);if(M.vars.cpi>=total)return true}
     const pd=dist(car.x,car.y,cp.x,cp.y);let pos=1;
     for(const r of M.vars.racers){
       if(!r.ai||r.ai.mode!=='race'||r.dead)continue;
       const rcp=M.vars.cps[r.ai.cpi%n];const rd=dist(r.x,r.y,rcp.x,rcp.y);
       r.ai.lead=(r.ai.cpi-M.vars.cpi)*600+(pd-rd);
       if(r.ai.lead>0)pos++;
       if(r.ai.cpi>=total){return'Você perdeu o racha'}
     }
     M.vars.pos=pos}},
 ],
 outro:[[IRA,'Primeiro lugar! Mirador inteira viu os pilotos do Vargas comendo poeira.'],[IRA,'Fica com o Uno. Você mereceu.']],
 after(M){if(M.vars.car)M.vars.car.mission=null}},

{title:'Sequestro',giver:IRA,at:'iracema',reward:3000,
 intro:[[IRA,'Isaléo… pegaram o Bené. É o recado do Vargas.'],[IRA,'Ele está num pátio de cargas na saída da cidade, cercado de capangas.'],[CAIO,'Então eu vou buscar ele. Agora.']],
 setup(M){
   const pa=PLACES.patio;let cx=pa.x,cy=pa.y;if(pa.P){cx=0;cy=0;for(const p of pa.P){cx+=p[0];cy+=p[1]}cx/=4;cy/=4}
   const b=mPed('npc',cx,cy,{name:'Bené',state:'idle',shirt:'#d35400',hair:'#dddddd',invuln:true,skin:'#c68642'});M.vars.bene=b;
   for(let k=0;k<8;k++){const s=walkSpot(cx,cy,60,240,[TPL,TS,TSA,TG]);const g=gangGuy(s.x,s.y,{state:'guard',home:{x:s.x,y:s.y},alertR:400});g.blipColor='#ff3b3b'}
 },
 stages:[
  {text:M=>'Resgate o Bené: elimine os capangas ('+(M.kills||0)+'/8)',start(M){M.blips=M.ents.filter(e=>e.kind==='ped'&&e.pk==='gang')},
   update(M){const b=M.vars.bene;M.target={x:b.x,y:b.y,r:26,color:'#ffd23f'};M.blips=M.blips.filter(p=>p.alive);return(M.kills||0)>=8}},
  {text:M=>G.player.car?'Encoste o carro ao lado do <b>Bené</b>':'Pegue um <b>carro</b> e encoste ao lado do <b>Bené</b>',start(){say(BENE,'Isaléo! Sabia que você vinha. Me tira daqui!')},
   update(M){const b=M.vars.bene,pl=G.player;M.target={x:b.x,y:b.y,r:40,color:'#ffd23f'};
     if(pl.car&&dist(pl.car.x,pl.car.y,b.x,b.y)<95&&pl.car.speed<80){removeEnt(G.peds,b);M.vars.car=pl.car;pl.car.mission=M;setMinWanted(3);say(BENE,'Pisa fundo! A polícia também tá vindo!');return true}}},
  {text:M=>G.player.car===M.vars.car?'Leve o Bené ao <b>hospital</b>':'Volte para o <b>carro do Bené</b>!',
   update(M){const c=M.vars.car;if(c.dead||c.burn>0)return'O Bené não sobreviveu…';
     if(G.player.car!==c){M.target={x:c.x,y:c.y,r:30,color:'#4aa3ff'};return}
     M.target=tgtPlace('hosp',46,'#ffffff');return near(M.target,56)}},
 ],
 outro:[[BENE,'Tô velho pra isso, garoto…'],[BENE,'O Vargas guarda o dinheiro sujo dele no Banco do Sertão. Quer derrubar ele? Começa por lá.'],[DICA,'O Lança-foguetes foi liberado no Arsenal.']],
 after(M){if(M.vars.car)M.vars.car.mission=null}},

{title:'O Grande Golpe',giver:IRA,at:'iracema',reward:25000,
 intro:[[IRA,'O cofre do Banco do Sertão está cheio do dinheiro do Vargas.'],[IRA,'Você entra, segura a posição enquanto meu pessoal esvazia o cofre, e some.'],[IRA,'A polícia vem com tudo. Compra um colete no Arsenal antes. Sério.']],
 stages:[
  {text:'Vá até o <b>Banco do Sertão</b>',start(M){M.target=tgtPlace('bank',40,'#7dffa1')},update(M){return near(M.target,46)}},
  {text:M=>G.player.car?'Saia do carro e <b>segure a posição</b>':(M.vars.inside?'Esvaziando o cofre… <b>segure a posição!</b>':'Volte para a <b>área do cofre</b>!'),
   start(M){M.progress=0;setMinWanted(2);sfx('alert',0,0,1);say(IRA,'Alarme disparado! Segura aí!');M.vars.w2=false;
     const P=PLACES.bank;for(let k=0;k<4;k++){const s=walkSpot(P.x,P.y,220,340);gangGuy(s.x,s.y,{shirt:'#4b5563',cap:'#111',weapon:k%2?'smg':'pistol',name:null})}},
   update(M,dt){const pl=G.player;const P=PLACES.bank;
     M.vars.inside=!pl.car&&dist(pl.x,pl.y,P.x,P.y)<75;
     if(M.vars.inside)M.progress+=dt/16;
     if(M.progress>0.45&&!M.vars.w2){M.vars.w2=true;for(let k=0;k<3;k++){const s=walkSpot(P.x,P.y,260,380);gangGuy(s.x,s.y,{shirt:'#4b5563',cap:'#111',weapon:'smg'})}}
     M.blips=G.peds.filter(p=>p.mission===M&&p.alive);
     return M.progress>=1}},
  {text:'Você está com a grana! <b>Fuja e despiste a polícia</b>',start(M){M.progress=null;M.target=null;setMinWanted(4);M.blips=[]},update(){return G.wanted===0}},
  {text:M=>G.wanted>0?'<b>Despiste a polícia</b> antes de ir para casa':'Leve o dinheiro para a <b>sua casa</b>',
   update(M){if(G.wanted>0){M.target=null;return}M.target=tgtPlace('safe',40,'#4aa3ff');return near(M.target,48)}},
 ],
 outro:[[IRA,'Vinte e cinco mil pra você, e o Vargas sem um centavo.'],[IRA,'Agora ele só tem a chácara e os capangas. Quando estiver pronto, a gente acaba com isso.']]},

{title:'Maré Alta',giver:IRA,at:'iracema',reward:50000,
 intro:[[IRA,'O Vargas está trancado na chácara dele, na saída da cidade.'],[IRA,'Termina isso, Isaléo. Por Mirador. Pelo Bené.'],[CAIO,'Hoje a maré vira.']],
 stages:[
  {text:'Vá até a <b>Chácara Vargas</b>',start(M){M.target={x:PLACES.vargas.x,y:PLACES.vargas.y,r:60,color:'#ff5252'}},update(M){return near(M.target,430)}},
  {text:'Invada a chácara e derrube o <b>Vargas</b>',start(M){
     const P=PLACES.vargas;M.target=null;
     for(let k=0;k<10;k++){const s=walkSpot(P.x,P.y,80,330,[TPL,TS,TSA,TG]);const g=gangGuy(s.x,s.y,{state:'guard',home:{x:s.x,y:s.y},alertR:430,weapon:pick(['smg','pistol','shotgun'])});g.blipColor='#ff3b3b'}
     const v=mPed('gang',P.x+P.nx*40,P.y+P.ny*40,{name:'VARGAS',boss:true,hp:650,armor:100,weapon:'shotgun',shirt:'#f5f5f5',hair:'#222',skin:'#e0ac69',state:'guard',alertR:520,hostile:true});
     v.home={x:P.x+P.nx*40,y:P.y+P.ny*40};v.accuracy=1.3;M.boss=v;v.blipColor='#ff5252';
     M.blips=M.ents.filter(e=>e.kind==='ped')},
   update(M){const v=M.boss;M.blips=M.blips.filter(p=>p.alive);if(!v.alive){M.vars.vDead=true;return true}if(v.hp<v.maxHp*0.5)return true}},
  {text:'O Vargas está fugindo! <b>Destrua o carro dele</b>',start(M){
     const v=M.boss;M.vars.far=0;
     if(!v.alive||M.vars.vDead){M.vars.vDead=true;return}
     const s=laneNear(v.x,v.y,140);
     const c=mCar('unoz',s.x,s.y,s.a,{color:'#5a0f0f',stripe:'#f5f5f5',hp:520});
     removeEnt(G.peds,v);v.car=c;G.peds.push(v);c.driver=v;
     setTraffic(c,s.ei,s.fw,s.k);c.ai.flee=true;c.ai.mode='flee';
     M.vars.car=c;M.boss=null;c.blipColor='#ff5252';M.blips=[c];
     say(VAR,'Você não vai me pegar, moleque!')},
   update(M,dt){if(M.vars.vDead)return true;const c=M.vars.car;M.target={x:c.x,y:c.y,r:30,color:'#ff5252'};
     if(c.dead)return true;
     M.counter='Carro do Vargas: '+Math.max(0,Math.round(c.hp/c.maxHp*100))+'%';
     const f=focusEnt();if(dist(f.x,f.y,c.x,c.y)>1600){M.vars.far+=dt;if(M.vars.far>8)return'O Vargas escapou'}else M.vars.far=0}},
 ],
 outro:[[IRA,'Acabou. Os Tubarões sumiram de Mirador.'],[BENE,'Seu pai ia ter orgulho de você, garoto.'],[CAIO,'Mirador é nossa. E a oficina continua aberta.']],
 after(){G.finished=true;setTimeout(()=>{bigMsg('ATO I CONCLUÍDO','A história continua: procure os novos marcadores no mapa','good',5);sfx('mission',0,0,0.7)},4200)}},
];
MISSIONS.forEach((d,i)=>{d.id='a1_'+(i+1);d.act=1;d.line='main';d.req=i?['a1_'+i]:[]});
