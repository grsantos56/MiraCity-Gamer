// ================== AJUDANTES ==================
let M=null;
function focusEnt(){const pl=G.player;return pl.car||pl}
function tgtPlace(k,r,color){return{x:PLACES[k].x,y:PLACES[k].y,r:r||38,color:color||'#ffd23f'}}
function near(t,r){const f=focusEnt();return dist(f.x,f.y,t.x,t.y)<(r||t.r||38)}
function laneNear(x,y,minD){
  const cand=[];
  for(let r=1200;r<=20000&&cand.length<6;r*=2){
    for(const ei of edgesNear(x,y,r)){
      const e=RG.edges[ei];if(!e.main||e.c>5)continue;
      for(let s=30;s<e.len-30;s+=60)for(const fw of e.o?[true]:[true,false]){const L=laneSpot(e,s,fw);const d=dist(L.x,L.y,x,y);if(d<(minD||0)||d>r)continue;cand.push([d,L])}
    }
  }
  cand.sort((a,b)=>a[0]-b[0]);
  for(const[,L]of cand){if(!G.cars.some(c=>dist2(c.x,c.y,L.x,L.y)<75*75))return L}
  return cand.length?cand[0][1]:{x,y,a:0,ei:0,fw:true,k:1};
}

function walkSpot(x,y,r0,r1,tilesOK){
  for(let k=0;k<60;k++){
    const a=rnd(0,TAU),r=rnd(r0,r1);const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
    const t=tileAt(px,py);if(tilesOK?tilesOK.includes(t):(isWalk(t)||t===TG)){return{x:(Math.floor(px/T)+0.5)*T,y:(Math.floor(py/T)+0.5)*T}}
  }
  return{x,y};
}
function mCar(type,x,y,a,o){const c=makeCar(type,x,y,a,Object.assign({mission:M},o||{}));M.ents.push(c);return c}
function mPed(kind,x,y,o){const p=makePed(kind,x,y,Object.assign({mission:M},o||{}));M.ents.push(p);return p}
function gangGuy(x,y,o){
  return mPed('gang',x,y,Object.assign({hostile:true,weapon:pick(['pistol','pistol','smg']),state:'attack',shirt:pick(['#111','#1d1d1d','#2b0d0d']),cap:'#b71c1c'},o||{}));
}
