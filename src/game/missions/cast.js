// ================== HISTÓRIA: PERSONAGENS NOVOS ==================
const LUCIA={n:'Lúcia (Rádio Sertão)',c:'#4fc3f7',l:'L'};
const SONIA={n:'Delegada Sônia',c:'#b0bec5',l:'S'};
const TONHO={n:'Tonho Carcará',c:'#a1887f',l:'T'};
const DOUTOR={n:'Dr. Abelardo Moura',c:'#eeeeee',l:'M'};
const DUDU={n:'Dudu Mototáxi',c:'#ffb74d',l:'D'};
const PIMENTA={n:'Pimenta',c:'#ef5350',l:'P'};
const PADRE={n:'Padre Zé',c:'#ce93d8',l:'Z'};
const RUCO={n:'Ruço',c:'#ffab91',l:'R'};
const RAIM={n:'Seu Raimundo (fita)',c:'#fff59d',l:'R'};
const ZECAF={n:'Zeca',c:'#9ccc65',l:'Z'};
const BENE2={n:'Tio Bené',c:'#ffd23f',l:'B'};
const IRA2={n:'Dona Iracema',c:'#ff8c42',l:'I'};
const JUN2={n:'Juninho',c:'#ce93d8',l:'J'};

const PLACE_NAMES={hosp:'Hospital',pol:'Delegacia',park:'Praça Getúlio Vargas',market:'Mercado',bank:'Banco do Sertão',bene:'Oficina do Bené',safe:'sua casa',
  arsenal:'Arsenal do Pimenta',paint:'Pintura Relâmpago',zeca:'Oficina do Zeca',iracema:'Galpão da Iracema',vargas:'Chácara Vargas',patio:'pátio de cargas',
  radio:'Rádio Sertão FM',prefeitura:'Prefeitura',posto:'Posto Sertanejo',rodoviaria:'Rodoviária',fazenda:'Fazenda Moura',carcara:'Casarão dos Carcarás',
  ceramica:'Cerâmica São José',matadouro:'Matadouro',dudu:'Ponto do Mototáxi',cemiterio:'Cemitério',escola:'Escola Estadual',deposito:'Depósito Moura',pista:'pista de pouso'};
function placeName(k){if(k&&typeof k==='object')return k.name||'destino';return PLACE_NAMES[k]||k}
// facções
const FAC={
  tubarao:{shirt:['#111','#1d1d1d','#2b0d0d'],cap:'#b71c1c'},
  carcara:{shirt:['#6d4c41','#8d6e63','#5d4037','#795548'],cap:'#3e2723'},
  milicia:{shirt:['#263238','#37474f','#212121'],cap:'#111111'},
};
function facGuy(M,x,y,fac,o={}){
  const F=FAC[fac||'carcara'];
  const p=mPed('gang',x,y,Object.assign({hostile:true,weapon:pick(o.weapons||['pistol','pistol','smg']),state:o.guard?'guard':'attack',shirt:pick(F.shirt),cap:F.cap},o));
  if(o.guard){p.home={x,y};p.alertR=o.alertR||420}
  p.blipColor='#ff3b3b';return p;
}
// teletransporte (usado pelos testes automáticos)
function tp(x,y){const f=G.player.car||G.player;const s=freeSpot(x,y,300);f.x=s.x;f.y=s.y;if(f.vx!==undefined){f.vx=f.vy=0}if(f.zc!==undefined)f.zc=undefined;G.cam.x=s.x;G.cam.y=s.y}
function mAlive(M){return G.peds.filter(p=>p.mission===M&&p.alive&&p.hostile)}
function placeXY(k){if(k&&typeof k==='object')return{x:k.x,y:k.y};const p=PLACES[k]||RG.center;return{x:p.x,y:p.y}}
function tgtAt(k,r,color){const p=placeXY(k);return{x:p.x,y:p.y,r:r||38,color:color||'#ffd23f'}}
function spot(k,r0,r1,tiles){const p=placeXY(k);return walkSpot(p.x,p.y,r0,r1,tiles||[TS,TPL,TP,TSA,TG])}
// carro com motorista controlado pela IA
function mDriven(M,type,s,o={}){
  const c=mCar(type,s.x,s.y,s.a,{color:o.color,stripe:o.stripe,hp:o.hp});
  const d=mPed(o.pk||'gang',s.x,s.y,{hostile:!!o.hostile,weapon:o.weapon||null,shirt:o.shirt,name:o.name,invuln:!!o.invuln});d.car=c;c.driver=d;c.crew=o.crew||0;
  return c;
}
