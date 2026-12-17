// ================== ATO V · ELEIÇÃO ==================
const ACT5=[
QD('a5_01',{act:5,title:'Véspera',giver:BENE2,at:'bene',reward:4000,req:['a4_12'],
 intro:[[BENE2,'O Moura não vai aceitar perder. Vai mandar a milícia inteira pra rua.'],[BENE2,'Você precisa de gente. Fala com o Zeca, com o Pimenta e com o Dudu.']],
 stages:[stVisit(['zeca','arsenal','dudu'],{text:'Reúna seus <b>aliados</b>'})],
 outro:[[ZECAF,'Tô dentro.'],[PIMENTA,'Arsenal aberto pra você.'],[DUDU,'Todos os mototaxistas da cidade são seus olhos, mano.']]}),

QD('a5_02',{act:5,title:'Munição',giver:PIMENTA,at:'arsenal',reward:5000,req:['a5_01'],
 intro:[[PIMENTA,'Escondi caixas de munição pela cidade pra quando chegasse esse dia.'],[PIMENTA,'Recolhe as cinco antes que a milícia ache.']],
 stages:[stCollect({at:'arsenal',n:5,r0:400,r1:2200,timer:240,item:'Munição!',text:'Recolha as <b>caixas de munição</b>'})],
 after(){giveWeapon('smg',150);giveWeapon('shotgun',20);G.player.armor=100},
 outro:[[PIMENTA,'Toma: colete novo, munição cheia. Agora sim.']]}),

QD('a5_03',{act:5,title:'Urnas',giver:LUCIA,at:'radio',reward:6000,req:['a5_02'],
 intro:[[LUCIA,'Os milicianos roubaram uma van com urnas da Escola Estadual!'],[LUCIA,'Destrói a van antes que eles troquem as urnas. Depois recupera o que sobrar e leva pra Prefeitura.']],
 stages:[stDestroy({type:'van',name:'van das urnas',label:'Van',hp:400,color:'#eeeeee',at:'escola',min:300,cruise:170}),
   {text:'Recupere as <b>urnas</b>',start(M){const c=M.vars.tgt;const k=addPickup('package',c.x+26,c.y,{static:true,onTake:()=>{M.vars.got=true}});M.vars.k=k;M.target={x:k.x,y:k.y,r:20,color:'#7dffa1'}},update(M){return!!M.vars.got},auto(M){removeEnt(G.pickups,M.vars.k);M.vars.got=true}},
   stDrive('prefeitura',{car:null,text:'Leve as urnas para a <b>Prefeitura</b>'})],
 outro:[[LUCIA,'As urnas chegaram lacradas. A eleição vai ser limpa.']]}),

QD('a5_04',{act:5,title:'Cerco',giver:SONIA,at:'pol',reward:6000,req:['a5_03'],
 intro:[[SONIA,'(presa na delegacia) Isaléo! O Moura mandou a milícia invadir a delegacia pra me calar!'],[SONIA,'Eu sei que não mereço. Mas sem mim não tem depoimento.']],
 stages:[stHold({at:'pol',secs:75,r:120,waves:5,n:5,every:13,fac:'milicia',text:'Defenda a <b>Delegacia</b>'})],
 outro:[[SONIA,'Obrigada... Eu vou contar tudo pro juiz. Tudo.']]}),

QD('a5_05',{act:5,title:'Ponte',giver:IRA2,at:'hosp',reward:7000,req:['a5_04'],
 intro:[[IRA2,'(do hospital, no celular) Isaléo, três caminhões da milícia vêm da fazenda trazendo gente armada.'],[IRA2,'Se chegarem no centro, vai ser um massacre. Para eles na estrada.']],
 stages:[stDestroy({as:'t1',type:'van',name:'1º caminhão',label:'Caminhão 1',hp:360,color:'#37474f',at:'fazenda',min:200,cruise:160}),
   stDestroy({as:'t2',type:'van',name:'2º caminhão',label:'Caminhão 2',hp:360,color:'#37474f',at:'fazenda',min:200,cruise:160}),
   stDestroy({as:'t3',type:'van',name:'3º caminhão',label:'Caminhão 3',hp:360,color:'#37474f',at:'fazenda',min:200,cruise:160})],
 outro:[[IRA2,'Nenhum chegou. Você salvou muita gente hoje, menino.']]}),

QD('a5_06',{act:5,title:'Rota de Fuga',giver:LUCIA,at:'radio',reward:6500,req:['a5_05'],
 intro:[[LUCIA,'A apuração começou e o Moura tá perdendo feio.'],[LUCIA,'Ele mandou abastecer o avião na pista de pouso. Vai fugir! Corre!']],
 stages:[stDrive('pista',{car:null,inCar:true,timer:200,text:'Corra até a <b>pista de pouso</b>'}),
   stKill({at:'pista',n:8,fac:'milicia',text:'Elimine os <b>seguranças</b> da pista'}),
   stWreck({at:'pista',n:1,type:'van',name:'caminhão de combustível',color:'#e65100',hp:240})],
 outro:[[LUCIA,'Sem combustível, sem avião. O Moura vai ter que fugir de carro... pra fazenda dele.']]}),

QD('a5_07',{act:5,title:'Porteira',giver:ZECAF,at:'zeca',reward:8000,req:['a5_06'],
 intro:[[ZECAF,'O Moura se trancou na fazenda com o resto da milícia.'],[ZECAF,'A gente entra junto. Eu, o Pimenta e o Dudu vamos chamar a atenção pela estrada. Você entra pela porteira.']],
 stages:[stGo('fazenda',{text:'Vá até a <b>Fazenda Moura</b>',r:80}),
   stKill({at:'fazenda',n:14,fac:'milicia',text:'Invada a fazenda: elimine a <b>milícia</b>',guard:true,first:8,weapons:['smg','shotgun','pistol','rifle']})],
 outro:[[ZECAF,'(rádio) A milícia tá correndo pro mato! O Moura tá na casa grande!']]}),

QD('a5_08',{act:5,title:'O Doutor',giver:ZECAF,at:'fazenda',reward:15000,req:['a5_07'],
 intro:[[DOUTOR,'Raimundo era teimoso. Você também é. Que família cansativa.'],[CAIO,'Ele só queria a oficina dele. Você tinha a cidade inteira.'],[DOUTOR,'Exatamente. A cidade inteira. Menos aquele pedaço de chão.']],
 stages:[stBoss({at:'fazenda',name:'Dr. Abelardo Moura',fac:'milicia',guards:8,hp:900,armor:150,weapon:'shotgun',shirt:'#eeeeee',acc:1.3}),
   stDestroy({type:'blindado',name:'carro do Moura',label:'Carro do Moura',hp:800,color:'#212121',at:'fazenda',min:150,cruise:190,spotR:9999,fleeSay:[DOUTOR,'Você não vai me pegar! Eu sou dono dessa cidade!'],failEsc:'O Moura escapou'})],
 outro:[[DOUTOR,'(entre os destroços) Isso... não acabou...'],[CAIO,'Acabou sim, doutor. A polícia federal chegou. A delegada falou tudo.']]}),

QD('a5_09',{act:5,title:'A Verdade',giver:LUCIA,at:'radio',reward:8000,req:['a5_08'],
 intro:[[LUCIA,'Tenho a última fita do seu pai. Ele gravou na noite em que morreu.'],[LUCIA,'Vou pôr no ar agora. Fica aqui com a gente. Ninguém pode cortar essa transmissão.']],
 stages:[stHold({at:'radio',secs:60,r:110,waves:3,n:3,every:16,fac:'milicia',text:'Proteja a <b>Rádio</b> durante a última fita'}),
   stTalk([[RAIM,'(fita) Isaléo, meu filho. Se você está ouvindo isso, eu não consegui.'],[RAIM,'(fita) Não deixa ninguém te dizer que Mirador tem dono. Mirador é de quem vive nela.'],[RAIM,'(fita) Cuida do seu tio. E cuida da oficina. Eu te amo, filho.']])],
 outro:[[LUCIA,'(no ar) Esse foi Raimundo Lima. Mecânico, pai, e o homem que disse não.']]}),

QD('a5_10',{act:5,title:'Mirador Amanhece',giver:BENE2,at:'bene',reward:50000,req:['a5_09'],actEnd:'ATO V CONCLUÍDO',
 intro:[[BENE2,'Vamos visitar seu pai, Isaléo. Ele merece saber.']],
 stages:[stPickup({at:'bene',name:'Tio Bené',shirt:'#d35400',hair:'#dddddd',skin:'#c68642',onBoard:[BENE2,'Devagar, que eu já tô velho.']}),
   stDrive('cemiterio',{name:'carro',text:'Leve o tio Bené ao <b>Cemitério</b>'}),
   stTalk([[BENE2,'Raimundo, meu irmão. O menino conseguiu.'],[CAIO,'Pai... a oficina continua aberta. E Mirador é nossa.'],[BENE2,'Vamos pra casa, filho. Amanhã tem carro pra consertar.']])],
 after(){G.finished=true;G.storyDone=true;setTimeout(showEnding,4200)}}),
];
