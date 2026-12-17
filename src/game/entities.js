// ================== FÁBRICAS ==================
function makeCar(type,x,y,a,o={}){
  const s=CARS[type];
  const c={kind:'car',type,spec:s,x,y,a,vx:0,vy:0,av:0,vf:0,speed:0,hp:o.hp||s.hp,maxHp:o.hp||s.hp,
    color:o.color||(s.taxi?'#f4d03f':s.police?(s.swat?'#2b2f3a':'#f5f7fa'):pick(CAR_COLORS)),
    stripe:o.stripe||null,driver:null,crew:0,ai:{mode:'parked'},siren:false,burn:0,dead:false,
    throttle:0,steer:0,hb:false,mission:o.mission||null,id:++uid,skidL:null,skidR:null,hornT:0,smokeT:0,name:o.name||null,lastPlayer:0};
  G.cars.push(c);return c;
}
function makePed(kind,x,y,o={}){
  const hp=o.hp||(kind==='cop'?80:kind==='gang'?70:kind==='player'?100:50);
  const p={kind:'ped',pk:kind,x,y,a:o.a!==undefined?o.a:rnd(0,TAU),vx:0,vy:0,kx:0,ky:0,r:8,hp,maxHp:hp,armor:o.armor||0,
    shirt:o.shirt||(kind==='cop'?'#1f3a7a':kind==='gang'?pick(['#111','#1d1d1d','#5a0f0f']):pick(SHIRTS)),
    skin:o.skin||pick(SKINS),hair:o.hair||pick(HAIRS),cap:o.cap||(kind==='cop'?'#14284f':kind==='gang'&&Math.random()<0.5?'#b71c1c':null),
    weapon:o.weapon||null,cool:rnd(0.3,1.2),state:o.state||'wander',dir:rndi(0,3),turnT:rnd(2,7),fleeT:0,threat:null,
    alive:true,dead:0,car:null,walk:0,moving:false,hostile:!!o.hostile,mission:o.mission||null,name:o.name||null,id:++uid,
    arrest:0,seeT:0,sees:false,laneOff:rnd(-9,9),walkSpd:rnd(15,22),punchT:0,invuln:!!o.invuln,boss:!!o.boss,myCar:null,
    home:o.home||null,alertR:o.alertR||360,accuracy:o.accuracy||1};
  G.peds.push(p);return p;
}
function removeEnt(arr,e){const i=arr.indexOf(e);if(i>=0)arr.splice(i,1)}

// ================== PARTÍCULAS / DECALQUES ==================
const colCache={};
function parseCol(c){
  let v=colCache[c];if(v)return v;
  if(c[0]==='#')v=[c,1];
  else{const m=c.match(/[\d.]+/g);const h=n=>('0'+Math.round(+n).toString(16)).slice(-2);v=['#'+h(m[0])+h(m[1])+h(m[2]),m[3]!==undefined?+m[3]:1]}
  colCache[c]=v;return v;
}
function part(x,y,vx,vy,life,size,color,type){
  if(G.parts.length>600)G.parts.shift();
  type=type||'dot';const[hex,al]=parseCol(color);
  const p={x,y,vx,vy,life,max:life,size,colorHex:hex,alpha:al,type,h:8,vh:0,grav:false};
  switch(type){
    case'smoke':p.h=rnd(6,16);p.vh=rnd(14,32);p.vx*=0.35;p.vy*=0.35;break;
    case'dust':p.h=1.5;p.vh=rnd(3,8);break;
    case'fire':p.h=rnd(4,12);p.vh=rnd(22,48);p.vx*=0.5;p.vy*=0.5;break;
    case'flash':p.h=12;break;
    case'spark':p.h=rnd(6,14);p.vh=rnd(-40,150);p.grav=true;break;
    case'debris':p.h=8;p.vh=rnd(90,260);p.grav=true;break;
    default:p.h=rnd(8,14);p.vh=rnd(-10,70);p.grav=true;
  }
  G.parts.push(p);
}
function floatText(x,y,txt,color){G.parts.push({x,y,vx:0,vy:0,life:1.4,max:1.4,size:14,color:color||'#7dffa1',type:'text',txt,h:24})}
function decal(o){if(G.decals.length>260)G.decals.shift();o.life=o.life||30;G.decals.push(o)}
function sparks(x,y,n,c){for(let i=0;i<n;i++)part(x,y,rnd(-220,220),rnd(-220,220),rnd(0.15,0.35),rnd(1.5,3),c||'#ffd56b','spark')}
function blood(x,y,n){for(let i=0;i<n;i++)part(x,y,rnd(-90,90),rnd(-90,90),rnd(0.2,0.5),rnd(1.5,3),'#8a0d12','dot')}
