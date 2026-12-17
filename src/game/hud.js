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
let gpsPath=null,gpsT=0,gpsKey='';
function updateGPS(dt){
  gpsT-=dt;if(gpsT>0)return;gpsT=0.8;
  const tg=currentTarget();if(!tg){gpsPath=null;return}
  const pl=G.player.car||G.player;
  if(dist(pl.x,pl.y,tg.x,tg.y)<250){gpsPath=null;return}
  const p=routePoints(pl.x,pl.y,tg.x,tg.y);
  gpsPath=p?[{x:pl.x,y:pl.y}].concat(p.map(q=>({x:q[0],y:q[1]})),[{x:tg.x,y:tg.y}]):null;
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
  if(gpsPath){g.strokeStyle='#c77dff';g.lineWidth=3;g.lineJoin='round';g.beginPath();for(let i=0;i<gpsPath.length;i++){const x=(gpsPath[i].x-f.x)*k,y=(gpsPath[i].y-f.y)*k;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()}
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
function drawFullMap(){
  const c=document.getElementById('mapCanvas');
  const maxW=window.innerWidth-24,maxH=window.innerHeight-86;
  let w=maxW,h=w*WH/WW;if(h>maxH){h=maxH;w=h*WW/WH}
  c.style.width=w+'px';c.style.height=h+'px';c.width=w*HDPR;c.height=h*HDPR;
  const g=c.getContext('2d');g.setTransform(HDPR,0,0,HDPR,0,0);
  g.imageSmoothingEnabled=true;g.drawImage(mapImg,0,0,w,h);
  const kx=w/WW,ky=h/WH;const P=(x,y)=>[x*kx,y*ky];
  g.textAlign='center';g.textBaseline='middle';
  const C=RG.center;const[cx,cy]=P(C.x,C.y);
  g.font='400 '+Math.max(12,w/40)+'px Bungee,Rubik';g.fillStyle='rgba(0,0,0,0.55)';g.fillText('MIRADOR',cx+1,cy-30+1);g.fillStyle='#fff';g.fillText('MIRADOR',cx,cy-30);
  const riv=OSMD.water.find(r=>r.k===0);if(riv){const m=Math.floor(riv.pts.length/4)*2;const[rx,ry]=P(riv.pts[m],riv.pts[m+1]);g.font='italic 700 11px Rubik';g.fillStyle='#d7f0ff';g.fillText('Rio Itapecuru',rx,ry-10)}
  // territórios (depois que a guerra começa)
  if(typeof ZONES!=='undefined'&&G.turf&&G.done.a3_01){const fc={carcara:'rgba(141,110,99,0.22)',milicia:'rgba(55,71,79,0.25)',tubarao:'rgba(183,28,28,0.18)',player:'rgba(76,175,80,0.28)'};
    for(let i=0;i<ZONES.length;i++){const z=ZONES[i];const[x0,y0]=P(z.cx-z.S/2,z.cy-z.S/2);g.fillStyle=fc[G.turf[i]]||'rgba(0,0,0,0)';g.fillRect(x0,y0,z.S*kx,z.S*ky);g.strokeStyle='rgba(0,0,0,0.18)';g.lineWidth=1;g.strokeRect(x0,y0,z.S*kx,z.S*ky)}}
  if(gpsPath){g.strokeStyle='#c77dff';g.lineWidth=3;g.beginPath();gpsPath.forEach((p,i)=>{const[x,y]=P(p.x,p.y);i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke()}
  const names={safe:'Casa (salvar)',arsenal:'Arsenal',paint:'Pintura',hosp:'Hospital',pol:'Delegacia'};
  for(const ic of placeIcons()){const[x,y]=P(ic.x,ic.y);g.fillStyle='#111';g.fillRect(x-8,y-8,16,16);g.fillStyle=ic.color;g.font='900 11px Rubik';g.fillText(ic.letter,x,y+1);
    const nm=ic.small?'':(ic.name||names[ic.key]||'');g.font='700 10px Rubik';g.fillStyle='#000';g.fillText(nm,x+1,y+15);g.fillStyle='#fff';g.fillText(nm,x,y+14)}
  for(const m of activeMarkers()){const[x,y]=P(m.x,m.y);g.fillStyle=m.color;g.beginPath();g.arc(x,y,7,0,TAU);g.fill();g.strokeStyle='#000';g.lineWidth=2;g.stroke();if(m.letter){g.fillStyle='#111';g.font='900 9px Rubik';g.fillText(m.letter,x,y+1)}}
  const f=G.player.car||G.player;const[px,py]=P(f.x,f.y);
  g.save();g.translate(px,py);g.rotate(f.a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(10,0);g.lineTo(-6,-7);g.lineTo(-2,0);g.lineTo(-6,7);g.closePath();g.fill();g.stroke();g.restore();
  g.font='600 10px Rubik';g.textAlign='right';g.fillStyle='rgba(0,0,0,0.6)';g.fillRect(0,h-18,w,18);g.fillStyle='#fff';g.fillText('Ruas: © colaboradores do OpenStreetMap · Prédios: Google Open Buildings (CC BY 4.0) via Overture Maps · Animações: Mixamo · Modelos 3D: Meshy',w-6,h-8);
}
