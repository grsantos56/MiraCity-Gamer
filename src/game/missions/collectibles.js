// ================== COLECIONÁVEIS ==================
let SHELLS=[];
function genShells(){
  const r=mulberry32(4242);SHELLS=[];
  for(let k=0;k<120000&&SHELLS.length<100;k++){
    const x=r()*WW,y=r()*WH;const t=tileAt(x,y);
    if(!(t===TPL||t===TP||t===TSA||t===TG||t===TS))continue;
    if(dist(x,y,RG.center.x,RG.center.y)>12500)continue;
    let open=0;for(let d=0;d<4;d++)if(!isSolid(tileAt(x+DX[d]*24,y+DY[d]*24)))open++;if(open<4)continue;
    if(SHELLS.some(q=>dist(q.x,q.y,x,y)<800))continue;
    SHELLS.push({x,y,id:SHELLS.length});
  }
}

function placeShells(){
  for(const s of SHELLS)if(!G.shells.includes(s.id))addPickup('shell',s.x,s.y,{static:true,id:s.id});
}
function collectShell(k){
  if(!G.shells.includes(k.id))G.shells.push(k.id);
  G.money+=250;G.stats.shells=G.shells.length;
  sfx('mission',0,0,0.6);
  if(G.shells.length>=SHELLS.length){G.money+=50000;bigMsg('COLECIONADOR','Todos os 100 pequis dourados! +$50.000','good',3.5)}
  else toast('Pequi dourado '+G.shells.length+'/'+SHELLS.length+' · +$250');
  saveGame();
}
function placeStaticPickups(){
  const H=PLACES.hosp,P=PLACES.pol,K=PLACES.park;
  addPickup('health',H.x+H.ny*20,H.y-H.nx*20,{static:true,respawn:60});
  addPickup('armor',P.x+P.ny*20,P.y-P.nx*20,{static:true,respawn:90});
  addPickup('health',K.x,K.y+20,{static:true,respawn:60});
  const k2=walkSpot(K.x,K.y,30,120,[TP,TPL,TS]);addPickup('weapon',k2.x,k2.y,{static:true,respawn:120,weapon:'pistol',amt:36});
  const st=walkSpot(RG.center.x-3000,RG.center.y-1500,0,900,[TP,TPL]);addPickup('weapon',st.x,st.y,{static:true,respawn:150,weapon:'shotgun',amt:10});
  const port=walkSpot(PLACES.iracema.x,PLACES.iracema.y,300,700,[TS,TPL,TSA]);addPickup('weapon',port.x,port.y,{static:true,respawn:150,weapon:'smg',amt:60});
  const S=PLACES.safe;addPickup('armor',S.x+S.ny*30,S.y-S.nx*30,{static:true,respawn:120});
}
