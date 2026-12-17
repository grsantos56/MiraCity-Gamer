// ================== HUD ==================
function drawStar(g,x,y,r,fill){
  g.beginPath();for(let k=0;k<10;k++){const rr=k%2?r*0.45:r;const a=-Math.PI/2+k*Math.PI/5;g.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}g.closePath();
  if(fill){g.fillStyle=fill;g.fill()}g.lineWidth=2;g.strokeStyle='#000';g.stroke();
}
function hudText(g,txt,x,y,size,color,align,font){
  g.font=(font||'900 ')+size+'px '+(font&&font.includes('Bungee')?'':'Rubik,sans-serif');
  g.textAlign=align||'left';g.textBaseline='middle';
  g.lineWidth=Math.max(3,size/5);g.strokeStyle='rgba(0,0,0,0.85)';g.lineJoin='round';g.strokeText(txt,x,y);
  g.fillStyle=color;g.fillText(txt,x,y);
}
function drawHUD(g){
  g.setTransform(HDPR,0,0,HDPR,0,0);g.clearRect(0,0,VW,VH);
  const pl=G.player;
  const safeT=10,safeR=10;
  const R=VW<500?52:60;
  const mx=VW-safeR-R-4,my=safeT+R+4;
  drawMinimap(g,mx,my,R);
  // barras
  const bw=R*2,bx=mx-R,by=my+R+10;
  g.fillStyle='rgba(0,0,0,0.6)';g.fillRect(bx-2,by-2,bw+4,10);
  g.fillStyle=pl.hp<30&&((G.clock*4)|0)%2?'#ff9090':'#e5484d';g.fillRect(bx,by,bw*clamp(pl.hp/100,0,1),6);
  if(pl.armor>0){g.fillStyle='rgba(0,0,0,0.6)';g.fillRect(bx-2,by+9,bw+4,8);g.fillStyle='#4aa3ff';g.fillRect(bx,by+11,bw*clamp(pl.armor/100,0,1),4)}
  const h=Math.floor(G.time/60),mi=Math.floor(G.time%60);
  hudText(g,String(h).padStart(2,'0')+':'+String(mi).padStart(2,'0'),mx,by+(pl.armor>0?28:20),13,'#fff','center');
  // dinheiro, estrelas, arma
  const rx=mx-R-12;
  hudText(g,fmtMoney(G.money),rx,safeT+18,VW<500?20:24,'#7dffa1','right','400 '+(VW<500?17:20)+'px Bungee,Rubik,sans-serif');
  const evading=G.wanted>0&&G.unseen>0.6;
  for(let k=0;k<5;k++){
    const sx=rx-k*20-8,sy=safeT+44;
    const on=k<G.wanted;
    drawStar(g,sx,sy,8,on?(evading&&((G.clock*4)|0)%2?'#888':'#ffd23f'):'rgba(255,255,255,0.18)');
  }
  const w=WEAPONS[pl.weapon];
  let wl=w.name+(w.melee?'':'  '+(pl.ammo[pl.weapon]||0));
  hudText(g,wl,rx,safeT+68,13,'#fff','right');
  if(pl.car){hudText(g,Math.round(pl.car.speed*0.36)+' km/h · '+pl.car.spec.name,rx,safeT+86,12,'#ffe08a','right');
    if(pl.car.burn>0&&((G.clock*5)|0)%2)hudText(g,'CARRO PEGANDO FOGO! SAIA!',VW/2,VH*0.25,18,'#ff6b3d','center')}
  // missão: timer / barra / chefe
  const ob=document.getElementById('objective');let topY=110;
  if(ob.style.opacity==='1'){const r=ob.getBoundingClientRect();topY=r.bottom+22}else if(VH>VW)topY=190;
  if(M&&M.timer!==null&&M.timer!==undefined){
    const tm=Math.max(0,M.timer),s=Math.ceil(tm);
    hudText(g,Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),VW/2,topY,26,tm<10?'#ff6b6b':'#fff','center','400 22px Bungee,Rubik,sans-serif');topY+=30;
  }
  if(M&&M.counter){hudText(g,M.counter,VW/2,topY,15,'#ffe08a','center');topY+=22}
  if(M&&M.boss&&M.boss.alive){
    const b=M.boss,ww=Math.min(300,VW*0.6);
    hudText(g,b.name,VW/2,topY,13,'#ff8a8a','center');
    g.fillStyle='rgba(0,0,0,0.6)';g.fillRect(VW/2-ww/2-2,topY+9,ww+4,10);g.fillStyle='#ff3b3b';g.fillRect(VW/2-ww/2,topY+11,ww*clamp(b.hp/b.maxHp,0,1),6);
  }
  if(M&&M.progress!==undefined&&M.progress!==null){
    const ww=Math.min(320,VW*0.6),y=VH*0.72;
    g.fillStyle='rgba(0,0,0,0.6)';g.fillRect(VW/2-ww/2-3,y-3,ww+6,18);g.fillStyle='#ffd23f';g.fillRect(VW/2-ww/2,y,ww*clamp(M.progress,0,1),12);
  }
  // bússola para o objetivo
  const tg=currentTarget();
  if(tg){
    const f=pl.car||pl;
    const rel=angDiff(Math.atan2(tg.y-f.y,tg.x-f.x),CAM.yaw);
    const ax=VW/2,ay=VH>VW?topY+34:VH-44;if(VH>VW)topY+=70;
    g.save();g.translate(ax,ay);g.rotate(rel);
    g.fillStyle=tg.color||'#ffd23f';g.strokeStyle='#000';g.lineWidth=3;
    g.beginPath();g.moveTo(0,-20);g.lineTo(13,8);g.lineTo(0,2);g.lineTo(-13,8);g.closePath();g.stroke();g.fill();g.restore();
    const dm=Math.round(dist(f.x,f.y,tg.x,tg.y)/10);
    hudText(g,dm+' m',ax,ay+22,12,'#fff','center');
    const sp=proj(tg.x,30,tg.y);
    if(sp.ok&&sp.x>0&&sp.x<VW&&sp.y>0&&sp.y<VH&&dm>8)hudText(g,dm+' m',sp.x,sp.y-8,12,tg.color||'#ffd23f','center');
  }
  // textos flutuantes e nomes
  for(const p of G.parts){if(p.type!=='text')continue;const s=proj(p.x,p.h||24,p.y);if(!s.ok)continue;g.globalAlpha=Math.min(1,p.life/p.max*2);hudText(g,p.txt,s.x,s.y,15,p.color,'center');g.globalAlpha=1}
  for(const p of G.peds){if(!p.alive||p.car||!(p.boss||p.name)||!p._m||!p._m.visible)continue;const s=proj(p.x,26,p.y);if(!s.ok)continue;hudText(g,p.name,s.x,s.y,12,p.boss?'#ff6b6b':'#ffe08a','center')}
  if(G.aimT>0&&G.aimAt){const e=G.aimAt;const s=proj(e.x,e.kind==='car'?10:13,e.y);if(s.ok){g.strokeStyle=e.kind==='ped'&&!e.alive?'#888':'#ff4040';g.lineWidth=2.5;g.beginPath();g.arc(s.x,s.y,11,0,TAU);g.moveTo(s.x-17,s.y);g.lineTo(s.x-6,s.y);g.moveTo(s.x+6,s.y);g.lineTo(s.x+17,s.y);g.moveTo(s.x,s.y-17);g.lineTo(s.x,s.y-6);g.moveTo(s.x,s.y+6);g.lineTo(s.x,s.y+17);g.stroke()}}
  // dano
  if(G.hurt>0){
    const gr=g.createRadialGradient(VW/2,VH/2,Math.min(VW,VH)*0.3,VW/2,VH/2,Math.max(VW,VH)*0.7);
    gr.addColorStop(0,'rgba(200,0,0,0)');gr.addColorStop(1,`rgba(200,0,0,${G.hurt*0.42})`);g.fillStyle=gr;g.fillRect(0,0,VW,VH);
  }
  if(pl.hp<25&&pl.alive){g.fillStyle=`rgba(120,0,0,${0.15+0.1*Math.sin(G.clock*6)})`;g.fillRect(0,0,VW,VH)}
  if(G.deadT>0){const a=clamp((4-G.deadT)/2,0,0.75);g.fillStyle=G.deadKind==='busted'?`rgba(20,30,90,${a})`:`rgba(60,0,0,${a})`;g.fillRect(0,0,VW,VH)}
  if(G.fade>0){g.fillStyle=`rgba(0,0,0,${G.fade})`;g.fillRect(0,0,VW,VH)}
}
let gpsPath=null,wpPath=null,gpsT=0,gpsKey='';
function buildRoute(from,to){
  if(!to)return null;
  if(dist(from.x,from.y,to.x,to.y)<60)return null;
  const p=routePoints(from.x,from.y,to.x,to.y);
  if(p&&p.length)return[{x:from.x,y:from.y}].concat(p.map(q=>({x:q[0],y:q[1]})),[{x:to.x,y:to.y}]);
  return[{x:from.x,y:from.y},{x:to.x,y:to.y}];
}
function refreshRoutes(){
  const pl=G.player.car||G.player;
  let tg=null;try{tg=currentTarget()}catch(_){}
  gpsPath=buildRoute(pl,tg);
  wpPath=G.waypoint?buildRoute(pl,G.waypoint):null;
}
function updateGPS(dt){
  gpsT-=dt;if(gpsT>0)return;gpsT=0.8;
  refreshRoutes();
}
function placeIcons(){
  const icons=[
    ['safe','C','#4aa3ff'],['arsenal','A','#ff7043'],['paint','P','#ff4fa3'],['hosp','+','#ffffff'],['pol','D','#5c7cfa'],
  ];
  const l=icons.map(([k,l,c])=>({x:PLACES[k].x,y:PLACES[k].y,letter:l,color:c,key:k}));
  if(typeof jobMarkers==='function'&&!M)for(const j of jobMarkers())l.push({x:j.x,y:j.y,letter:j.letter,color:j.color,key:j.key,name:CAREERS[j.job].name,small:true});
  return l;
}
function drawMinimap(g,cx,cy,R){
  const pl=G.player,f=pl.car||pl;
  const k=R/1500,th=-Math.PI/2-CAM.yaw,ct=Math.cos(th),st=Math.sin(th);
  const P=(x,y)=>{const dx=(x-f.x)*k,dy=(y-f.y)*k;return[cx+dx*ct-dy*st,cy+dx*st+dy*ct]};
  g.save();g.beginPath();g.arc(cx,cy,R,0,TAU);g.closePath();
  g.fillStyle='#2a83c0';g.fill();g.clip();
  g.save();g.translate(cx,cy);g.rotate(th);
  g.imageSmoothingEnabled=false;g.globalAlpha=0.92;g.drawImage(mapImg,0,0,mapImg.width,mapImg.height,-f.x*k,-f.y*k,WW*k,WH*k);g.globalAlpha=1;g.imageSmoothingEnabled=true;
  const mini=wpPath||gpsPath;
  if(mini){g.strokeStyle='#c77dff';g.lineWidth=3;g.lineJoin='round';g.beginPath();for(let i=0;i<mini.length;i++){const x=(mini[i].x-f.x)*k,y=(mini[i].y-f.y)*k;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
  g.restore();
  for(const ic of placeIcons()){const[x,y]=P(ic.x,ic.y);if(dist(x,y,cx,cy)>R-6)continue;g.fillStyle='#111';g.fillRect(x-6,y-6,12,12);g.fillStyle=ic.color;g.font='900 9px Rubik';g.textAlign='center';g.textBaseline='middle';g.fillText(ic.letter,x,y+0.5)}
  for(const c of G.cars){if(!c.spec.police||c.dead||!c.driver)continue;const[x,y]=P(c.x,c.y);g.fillStyle=((G.clock*5)|0)%2?'#ff3030':'#3b6bff';g.beginPath();g.arc(x,y,3.5,0,TAU);g.fill()}
  for(const p of G.peds){if(!p.alive||p.car)continue;if(p.pk==='cop'||(p.hostile&&p.mission)||(p.pk==='gang'&&p.state==='attack')){const[x,y]=P(p.x,p.y);g.fillStyle=p.pk==='cop'?'#6b8cff':'#ff3b3b';g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill()}}
  if(M&&M.blips)for(const b of M.blips){if(b.alive===false||b.dead)continue;const[x,y]=P(b.x,b.y);g.fillStyle=b.blipColor||'#ff3b3b';g.beginPath();g.arc(x,y,3.8,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=1;g.stroke()}
  if(G.heli){const[x,y]=P(G.heli.x,G.heli.y);g.fillStyle='#ff3030';g.fillRect(x-4,y-4,8,8)}
  g.restore();
  const tg=currentTarget();
  for(const m of activeMarkers()){
    let[x,y]=P(m.x,m.y);const d=dist(x,y,cx,cy);
    if(d>R-7){if(m!==tg&&!m.letter)continue;x=cx+(x-cx)/d*(R-7);y=cy+(y-cy)/d*(R-7)}
    g.fillStyle=m.color;g.beginPath();g.arc(x,y,m===tg?6:5,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=1.5;g.stroke();
    if(m.letter){g.fillStyle='#111';g.font='900 8px Rubik';g.textAlign='center';g.textBaseline='middle';g.fillText(m.letter,x,y+0.5)}
  }
  g.save();g.translate(cx,cy);g.rotate(f.a+th);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1.5;g.beginPath();g.moveTo(8,0);g.lineTo(-5,-5.5);g.lineTo(-2,0);g.lineTo(-5,5.5);g.closePath();g.fill();g.stroke();g.restore();
  g.lineWidth=3;g.strokeStyle='rgba(0,0,0,0.75)';g.beginPath();g.arc(cx,cy,R,0,TAU);g.stroke();
  g.lineWidth=1.5;g.strokeStyle='rgba(255,255,255,0.6)';g.beginPath();g.arc(cx,cy,R-2,0,TAU);g.stroke();
  const nx=cx+Math.cos(th-Math.PI/2)*(R-9),ny=cy+Math.sin(th-Math.PI/2)*(R-9);
  hudText(g,'N',nx,ny,10,'#fff','center');
}
const MV={cx:0,cy:0,s:0,hover:null};
const mapPtr=new Map();
let mapPinch=null,mapMoved=0,mapDown=null;
function mapIsOpen(){const el=document.getElementById('mapView');return el&&el.style.display==='flex'}
function fmtMapDist(u){const m=u/10;return m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m)+' m'}
function fmtMapCoord(x,y){return Math.round(x/10)+' m, '+Math.round(y/10)+' m'}
function mapViewSize(){
  const c=document.getElementById('mapCanvas');
  const w=Math.max(140,c.clientWidth||window.innerWidth-24);
  const h=Math.max(140,c.clientHeight||window.innerHeight-120);
  return{c,w,h};
}
function mapSMin(){const{w,h}=mapViewSize();return Math.min(w/WW,h/WH)*0.96}
function mapClamp(){
  const{w,h}=mapViewSize();
  MV.s=clamp(MV.s,mapSMin(),0.55);
  const mx=w/(2*MV.s),my=h/(2*MV.s);
  MV.cx=mx>=WW/2?WW/2:clamp(MV.cx,mx,WW-mx);
  MV.cy=my>=WH/2?WH/2:clamp(MV.cy,my,WH-my);
}
function mapP(x,y){const{w,h}=mapViewSize();return[(x-MV.cx)*MV.s+w/2,(y-MV.cy)*MV.s+h/2]}
function mapW(sx,sy){const{w,h}=mapViewSize();return{x:MV.cx+(sx-w/2)/MV.s,y:MV.cy+(sy-h/2)/MV.s}}
function mapZoomAt(sx,sy,fac){
  const{w,h}=mapViewSize();
  const wx=MV.cx+(sx-w/2)/MV.s,wy=MV.cy+(sy-h/2)/MV.s;
  MV.s*=fac;mapClamp();
  MV.cx=wx-(sx-w/2)/MV.s;MV.cy=wy-(sy-h/2)/MV.s;mapClamp();
}
function mapFocusPlayer(){
  const f=G.player.car||G.player;
  MV.cx=f.x;MV.cy=f.y;
  const{w,h}=mapViewSize();
  MV.s=Math.min(w,h)/7200;mapClamp();
}
function mapFocusCity(){
  MV.cx=WW/2;MV.cy=WH/2;MV.s=mapSMin();mapClamp();
}
function mapPathLen(p){let L=0;for(let i=1;i<p.length;i++)L+=dist(p[i-1].x,p[i-1].y,p[i].x,p[i].y);return L}
function mapSnap(x,y){
  const rd=nearestRoad(x,y,320);if(rd&&rd.d<220)return{x:rd.x,y:rd.y};
  let bx=x,by=y;
  for(let rr=0;rr<400;rr+=20){let ok=false;for(let a=0;a<TAU;a+=0.5){const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;const t=tileAt(px,py);if(t===TR||isWalk(t)){bx=px;by=py;ok=true;break}}if(ok)break}
  return{x:bx,y:by};
}
function mapHitScreen(sx,sy,x,y,r){const[px,py]=mapP(x,y);return Math.hypot(px-sx,py-sy)<r}
function mapSetInfo(txt){const el=document.getElementById('mapInfo');if(el)el.textContent=txt}
function mapUpdateChrome(){
  const el=document.getElementById('mapClear');if(el)el.style.display=G.waypoint?'':'none';
  const f=G.player.car||G.player;
  if(G.waypoint){
    const st=streetAt(G.waypoint.x,G.waypoint.y)||'Destino';
    const L=(wpPath||gpsPath)?mapPathLen(wpPath||gpsPath):dist(f.x,f.y,G.waypoint.x,G.waypoint.y);
    mapSetInfo(st+' · '+fmtMapDist(L)+' · '+fmtMapCoord(G.waypoint.x,G.waypoint.y));
  }else if(MV.hover){
    const st=streetAt(MV.hover.x,MV.hover.y)||'Mirador';
    mapSetInfo(st+' · '+fmtMapDist(dist(f.x,f.y,MV.hover.x,MV.hover.y))+' · '+fmtMapCoord(MV.hover.x,MV.hover.y));
  }else mapSetInfo('Arraste para mover · toque para marcar destino');
}
function mapClearRoute(){
  G.waypoint=null;wpPath=null;refreshRoutes();
  toast('Rota removida',1.4);mapUpdateChrome();if(mapIsOpen())drawFullMap();
}
function mapPlacePin(sx,sy){
  const names={safe:'Casa (salvar)',arsenal:'Arsenal',paint:'Pintura',hosp:'Hospital',pol:'Delegacia'};
  if(G.waypoint&&mapHitScreen(sx,sy,G.waypoint.x,G.waypoint.y,28)){mapClearRoute();sfx('click',0,0,1);return}
  let wx,wy,label=null;
  for(const ic of placeIcons()){
    if(mapHitScreen(sx,sy,ic.x,ic.y,20)){wx=ic.x;wy=ic.y;label=ic.name||names[ic.key]||null;break}
  }
  if(wx===undefined){
    for(const m of activeMarkers()){
      if(m===G.waypoint)continue;
      if(mapHitScreen(sx,sy,m.x,m.y,20)){wx=m.x;wy=m.y;label=m.letter?('Marcador '+m.letter):null;break}
    }
  }
  if(wx===undefined){const w=mapW(sx,sy);const sn=mapSnap(w.x,w.y);wx=sn.x;wy=sn.y}
  G.waypoint={x:wx,y:wy,r:34,color:'#c77dff'};
  refreshRoutes();
  const st=label||streetAt(wx,wy)||'Destino';
  const f=G.player.car||G.player;
  const L=(wpPath||gpsPath)?mapPathLen(wpPath||gpsPath):dist(f.x,f.y,wx,wy);
  toast(st+' · '+fmtMapDist(L),1.8);
  mapUpdateChrome();drawFullMap();sfx('click',0,0,1);
}
function mapLocal(e){const r=document.getElementById('mapCanvas').getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}}
function handleMapKey(e){
  const k=e.key.toLowerCase();
  const{w,h}=mapViewSize();
  if(k==='m'||k==='escape'){toggleMap();return true}
  if(k==='+'||k==='='||e.key==='Add'){mapZoomAt(w/2,h/2,1.22);drawFullMap();mapUpdateChrome();return true}
  if(k==='-'||k==='_'||e.key==='Subtract'){mapZoomAt(w/2,h/2,1/1.22);drawFullMap();mapUpdateChrome();return true}
  if(k==='c'||k==='home'){mapFocusPlayer();drawFullMap();mapUpdateChrome();return true}
  if(k==='backspace'||k==='delete'){if(G.waypoint)mapClearRoute();return true}
  const step=e.shiftKey?0.28:0.16,vw=w/MV.s,vh=h/MV.s;
  if(k==='arrowleft'||k==='a'){MV.cx-=vw*step;mapClamp();drawFullMap();return true}
  if(k==='arrowright'||k==='d'){MV.cx+=vw*step;mapClamp();drawFullMap();return true}
  if(k==='arrowup'||k==='w'){MV.cy-=vh*step;mapClamp();drawFullMap();return true}
  if(k==='arrowdown'||k==='s'){MV.cy+=vh*step;mapClamp();drawFullMap();return true}
  return true;
}
function bindMapUi(){
  const c=document.getElementById('mapCanvas');
  c.addEventListener('pointerdown',e=>{
    e.preventDefault();
    try{c.setPointerCapture(e.pointerId)}catch(_){}
    const p=mapLocal(e);
    mapPtr.set(e.pointerId,{x:p.x,y:p.y});
    if(mapPtr.size===1){mapMoved=0;mapDown={x:p.x,y:p.y};mapPinch=null;c.classList.add('drag')}
    if(mapPtr.size>=2){const[a,b]=[...mapPtr.values()];mapPinch={d:Math.hypot(a.x-b.x,a.y-b.y),mx:(a.x+b.x)/2,my:(a.y+b.y)/2};mapMoved=20}
  });
  c.addEventListener('pointermove',e=>{
    if(!mapPtr.has(e.pointerId)){
      if(mapIsOpen()&&mapPtr.size===0){const p=mapLocal(e);MV.hover=mapW(p.x,p.y);mapUpdateChrome()}
      return;
    }
    const p=mapLocal(e),prev=mapPtr.get(e.pointerId);
    mapPtr.set(e.pointerId,{x:p.x,y:p.y});
    if(mapPtr.size>=2&&mapPinch){
      const[a,b]=[...mapPtr.values()];
      const d=Math.hypot(a.x-b.x,a.y-b.y),mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
      if(mapPinch.d>10)mapZoomAt(mx,my,d/mapPinch.d);
      MV.cx-=(mx-mapPinch.mx)/MV.s;MV.cy-=(my-mapPinch.my)/MV.s;
      mapPinch={d,mx,my};mapClamp();drawFullMap();mapUpdateChrome();return;
    }
    const dx=p.x-prev.x,dy=p.y-prev.y;mapMoved+=Math.hypot(dx,dy);
    MV.cx-=dx/MV.s;MV.cy-=dy/MV.s;mapClamp();drawFullMap();
    MV.hover=mapW(p.x,p.y);mapUpdateChrome();
  });
  const up=e=>{
    mapPtr.delete(e.pointerId);if(mapPtr.size<2)mapPinch=null;
    if(mapPtr.size===0){c.classList.remove('drag');if(mapDown&&mapMoved<16)mapPlacePin(mapDown.x,mapDown.y);mapDown=null}
  };
  c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
  c.addEventListener('wheel',e=>{
    e.preventDefault();
    const p=mapLocal(e);mapZoomAt(p.x,p.y,e.deltaY>0?1/1.18:1.18);drawFullMap();mapUpdateChrome();
  },{passive:false});
  document.getElementById('mapZoomIn').addEventListener('click',()=>{const{w,h}=mapViewSize();mapZoomAt(w/2,h/2,1.28);drawFullMap();mapUpdateChrome();sfx('click',0,0,.5)});
  document.getElementById('mapZoomOut').addEventListener('click',()=>{const{w,h}=mapViewSize();mapZoomAt(w/2,h/2,1/1.28);drawFullMap();mapUpdateChrome();sfx('click',0,0,.5)});
  document.getElementById('mapMe').addEventListener('click',()=>{mapFocusPlayer();drawFullMap();mapUpdateChrome();sfx('click',0,0,.5)});
  document.getElementById('mapFit').addEventListener('click',()=>{mapFocusCity();drawFullMap();mapUpdateChrome();sfx('click',0,0,.5)});
  document.getElementById('mapClear').addEventListener('click',()=>mapClearRoute());
  window.addEventListener('resize',()=>{if(mapIsOpen()){mapClamp();drawFullMap()}});
}
function drawFullMap(){
  const{c,w,h}=mapViewSize();
  if(MV.s<=0){const f=G.player.car||G.player;MV.cx=f.x;MV.cy=f.y;MV.s=Math.min(w,h)/7200;mapClamp()}
  const bw=Math.round(w*HDPR),bh=Math.round(h*HDPR);
  if(c.width!==bw||c.height!==bh){c.width=bw;c.height=bh}
  const g=c.getContext('2d');g.setTransform(HDPR,0,0,HDPR,0,0);
  g.fillStyle='#6a7d42';g.fillRect(0,0,w,h);
  const x0=MV.cx-w/(2*MV.s),y0=MV.cy-h/(2*MV.s),vw=w/MV.s,vh=h/MV.s;
  if(mapImg){
    g.imageSmoothingEnabled=MV.s*MAPK<1.2;
    g.drawImage(mapImg,x0/MAPK,y0/MAPK,vw/MAPK,vh/MAPK,0,0,w,h);
  }
  const P=(x,y)=>mapP(x,y);
  const inView=(x,y,m)=>{const[sx,sy]=P(x,y);return sx>-m&&sy>-m&&sx<w+m&&sy<h+m};
  g.textAlign='center';g.textBaseline='middle';
  if(MV.s<mapSMin()*1.8){
    const C=RG.center;const[cx,cy]=P(C.x,C.y);
    g.font='400 '+Math.max(14,w/28)+'px Bungee,Rubik';g.fillStyle='rgba(0,0,0,0.55)';g.fillText('MIRADOR',cx+1,cy-30+1);g.fillStyle='#fff';g.fillText('MIRADOR',cx,cy-30);
    const riv=OSMD.water.find(r=>r.k===0);if(riv){const m=Math.floor(riv.pts.length/4)*2;const[rx,ry]=P(riv.pts[m],riv.pts[m+1]);g.font='italic 700 12px Rubik';g.fillStyle='#d7f0ff';g.fillText('Rio Itapecuru',rx,ry-10)}
  }
  if(typeof ZONES!=='undefined'&&G.turf&&G.done&&G.done.a3_01){const fc={carcara:'rgba(141,110,99,0.22)',milicia:'rgba(55,71,79,0.25)',tubarao:'rgba(183,28,28,0.18)',player:'rgba(76,175,80,0.28)'};
    for(let i=0;i<ZONES.length;i++){const z=ZONES[i];const[x0z,y0z]=P(z.cx-z.S/2,z.cy-z.S/2);g.fillStyle=fc[G.turf[i]]||'rgba(0,0,0,0)';g.fillRect(x0z,y0z,z.S*MV.s,z.S*MV.s);g.strokeStyle='rgba(0,0,0,0.18)';g.lineWidth=1;g.strokeRect(x0z,y0z,z.S*MV.s,z.S*MV.s)}}
  if(vw<9000){
    const r=Math.hypot(vw,vh)*0.6;
    g.lineCap='round';g.lineJoin='round';
    for(const ei of edgesNear(MV.cx,MV.cy,r)){
      const e=RG.edges[ei];g.strokeStyle=e.s===2?'#c9a06a':e.c<=2?'#f4efe3':'#ddd8d0';
      g.lineWidth=Math.max(1.6,e.w*MV.s*0.55);g.beginPath();
      e.pts.forEach((p,i)=>i?g.lineTo((p[0]-MV.cx)*MV.s+w/2,(p[1]-MV.cy)*MV.s+h/2):g.moveTo((p[0]-MV.cx)*MV.s+w/2,(p[1]-MV.cy)*MV.s+h/2));g.stroke();
    }
    for(const B of BRIDGES){
      const stroke=(col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();B.pts.forEach((p,i)=>{const[x,y]=P(p[0],p[1]);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()};
      stroke('#3a3d44',Math.max(2.4,B.w*MV.s*0.72));
      stroke('#7f878f',Math.max(1.2,B.w*MV.s*0.12));
      stroke('#f2c94c',Math.max(1,1.8*MV.s*40));
    }
  }
  const f0=G.player.car||G.player;
  const route=(wpPath&&wpPath.length>1)?wpPath:(G.waypoint?[{x:f0.x,y:f0.y},{x:G.waypoint.x,y:G.waypoint.y}]:gpsPath);
  if(route&&route.length>1){
    g.strokeStyle='rgba(40,0,60,0.55)';g.lineWidth=Math.max(6,7*MV.s*40);g.lineJoin='round';g.lineCap='round';
    g.beginPath();route.forEach((p,i)=>{const[x,y]=P(p.x,p.y);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
    g.strokeStyle='#e0a6ff';g.lineWidth=Math.max(3.5,4.5*MV.s*40);
    g.beginPath();route.forEach((p,i)=>{const[x,y]=P(p.x,p.y);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
  }
  const names={safe:'Casa (salvar)',arsenal:'Arsenal',paint:'Pintura',hosp:'Hospital',pol:'Delegacia'};
  const showNm=MV.s>0.028;
  for(const ic of placeIcons()){
    if(!inView(ic.x,ic.y,40))continue;const[x,y]=P(ic.x,ic.y);
    g.fillStyle='#111';g.fillRect(x-8,y-8,16,16);g.fillStyle=ic.color;g.font='900 11px Rubik';g.fillText(ic.letter,x,y+1);
    if(showNm||!ic.small){const nm=ic.small?'':(ic.name||names[ic.key]||'');if(nm){g.font='700 10px Rubik';g.fillStyle='#000';g.fillText(nm,x+1,y+16);g.fillStyle='#fff';g.fillText(nm,x,y+15)}}
  }
  for(const m of activeMarkers()){
    if(m===G.waypoint)continue;
    if(!inView(m.x,m.y,30))continue;const[x,y]=P(m.x,m.y);
    g.fillStyle=m.color;g.beginPath();g.arc(x,y,7,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=2;g.stroke();
    if(m.letter){g.fillStyle='#111';g.font='900 9px Rubik';g.fillText(m.letter,x,y+1)}
  }
  if(G.waypoint){
    let[x,y]=P(G.waypoint.x,G.waypoint.y);
    const wpad=22,woff=x<wpad||y<wpad||x>w-wpad||y>h-wpad;
    if(woff){const dx=x-w/2,dy=y-h/2,m=Math.max(Math.abs(dx)/(w/2-wpad),Math.abs(dy)/(h/2-wpad))||1;x=w/2+dx/m;y=h/2+dy/m}
    g.save();g.translate(x,y-2);
    g.beginPath();g.moveTo(0,10);g.bezierCurveTo(14,-8,8,-30,0,-30);g.bezierCurveTo(-8,-30,-14,-8,0,10);g.closePath();
    g.fillStyle='#c77dff';g.strokeStyle='#000';g.lineWidth=2;g.fill();g.stroke();
    g.beginPath();g.arc(0,-18,5,0,TAU);g.fillStyle='#fff';g.fill();g.restore();
    hudText(g,fmtMapCoord(G.waypoint.x,G.waypoint.y),x,y+22,11,'#f4d6ff','center');
  }
  const f=G.player.car||G.player;let[px,py]=P(f.x,f.y);
  const pad=16,off=px<pad||py<pad||px>w-pad||py>h-pad;
  if(off){const dx=px-w/2,dy=py-h/2,m=Math.max(Math.abs(dx)/(w/2-pad),Math.abs(dy)/(h/2-pad))||1;px=w/2+dx/m;py=h/2+dy/m}
  g.save();g.translate(px,py);g.rotate(f.a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;
  g.beginPath();g.moveTo(12,0);g.lineTo(-7,-8);g.lineTo(-2,0);g.lineTo(-7,8);g.closePath();g.fill();g.stroke();g.restore();
  // escala + norte
  const meters=[20,50,100,200,500,1000,2000];let best=200,bd=1e9;
  for(const m of meters){const pxLen=m*10*MV.s;const d=Math.abs(pxLen-90);if(d<bd){bd=d;best=m}}
  const bar=best*10*MV.s;const bx=14,by=h-28;
  g.fillStyle='rgba(0,0,0,0.55)';g.fillRect(bx-6,by-14,bar+12,22);
  g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+bar,by);g.moveTo(bx,by-5);g.lineTo(bx,by+5);g.moveTo(bx+bar,by-5);g.lineTo(bx+bar,by+5);g.stroke();
  g.font='700 11px Rubik';g.fillStyle='#fff';g.textAlign='center';g.fillText(best>=1000?(best/1000)+' km':best+' m',bx+bar/2,by-6);
  g.fillStyle='rgba(0,0,0,0.55)';g.beginPath();g.arc(w-28,28,16,0,TAU);g.fill();
  g.fillStyle='#fff';g.font='900 13px Rubik';g.textAlign='center';g.textBaseline='middle';g.fillText('N',w-28,28);
  g.font='600 9px Rubik';g.textAlign='right';g.fillStyle='rgba(0,0,0,0.5)';g.fillRect(0,h-16,w,16);g.fillStyle='rgba(255,255,255,0.75)';
  g.fillText('Ruas: © OSM · Prédios: Google Open Buildings (CC BY 4.0)',w-6,h-7);
}
