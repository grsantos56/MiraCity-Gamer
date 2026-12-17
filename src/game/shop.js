// ================== LOJA ==================
const SHOP=[
  {label:'Pistola + 48 balas',price:300,act:()=>giveWeapon('pistol',48)},
  {label:'Munição de pistola (36)',price:60,need:'pistol',act:()=>giveWeapon('pistol',36)},
  {label:'Submetralhadora + 120',price:1200,unlock:4,act:()=>giveWeapon('smg',120)},
  {label:'Munição de SMG (90)',price:150,need:'smg',act:()=>giveWeapon('smg',90)},
  {label:'Escopeta + 20',price:1800,unlock:5,act:()=>giveWeapon('shotgun',20)},
  {label:'Cartuchos (14)',price:160,need:'shotgun',act:()=>giveWeapon('shotgun',14)},
  {label:'Fuzil de assalto + 90',price:3500,unlock:6,act:()=>giveWeapon('rifle',90)},
  {label:'Munição de fuzil (60)',price:260,need:'rifle',act:()=>giveWeapon('rifle',60)},
  {label:'Fuzil de precisão + 10',price:4500,unlock:7,act:()=>giveWeapon('sniper',10)},
  {label:'Balas de precisão (8)',price:320,need:'sniper',act:()=>giveWeapon('sniper',8)},
  {label:'Lança-foguetes + 5',price:6000,unlock:8,act:()=>giveWeapon('rpg',5)},
  {label:'Foguetes (3)',price:900,need:'rpg',act:()=>giveWeapon('rpg',3)},
  {label:'Colete à prova de balas',price:400,act:()=>{G.player.armor=100}},
  {label:'Kit médico (vida cheia)',price:150,act:()=>{G.player.hp=100}},
];
function openShop(){
  const el=document.getElementById('shop');
  document.getElementById('shopTitle').textContent='Arsenal do Pimenta';
  renderShop();el.style.display='flex';G.paused=true;sfx('click',0,0,1);
}
function renderShop(){
  document.getElementById('shopSub').textContent='Seu dinheiro: '+fmtMoney(G.money);
  const list=document.getElementById('shopList');list.innerHTML='';
  SHOP.forEach(it=>{
    const b=document.createElement('button');b.className='mb';
    const locked=it.unlock&&G.missionIdx<it.unlock;
    const noNeed=it.need&&G.player.ammo[it.need]===undefined;
    const l=document.createElement('span');l.textContent=locked?it.label+' — libera na missão '+(it.unlock+1):noNeed?it.label+' — precisa da arma':it.label;
    const p=document.createElement('span');p.className='pr';p.textContent=fmtMoney(it.price);
    b.append(l,p);
    b.disabled=locked||noNeed||G.money<it.price;
    b.onclick=()=>{if(G.money<it.price)return;G.money-=it.price;it.act();sfx('cash',0,0,1);saveGame();renderShop()};
    list.appendChild(b);
  });
}
