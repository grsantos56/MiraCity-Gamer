// ================== TEXTURA DO CHÃO (ruas vetoriais do OpenStreetMap) ==================
// o desenho em si fica em src/ground/draw.js
let chunkIdx=null;
function shade(hex,amt){
  const k=hex+amt;let v=shadeCache.get(k);if(v)return v;
  let r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  if(amt<0){r*=1+amt;g*=1+amt;b*=1+amt}else{r+=(255-r)*amt;g+=(255-g)*amt;b+=(255-b)*amt}
  v=`rgb(${r|0},${g|0},${b|0})`;shadeCache.set(k,v);return v;
}
const shadeCache=new Map();
function rrect(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function prepChunkIndex(){
  chunkIdx=new Map();
  const add=(key,kind,o)=>{let L=chunkIdx.get(key);if(!L){L={edges:[],water:[],paths:[],decor:[],bld:[],bridges:[]};chunkIdx.set(key,L)}L[kind].push(o)};
  const span=(pts,m,kind,o)=>{let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const p of pts){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
    for(let cx=Math.floor((x0-m)/CHP);cx<=Math.floor((x1+m)/CHP);cx++)for(let cy=Math.floor((y0-m)/CHP);cy<=Math.floor((y1+m)/CHP);cy++)add(cx*1000+cy,kind,o)};
  for(const e of RG.edges)span(e.pts,e.hw+60,'edges',e);
  for(const w of OSMD.water){const P=[];for(let k=0;k<w.pts.length;k+=2)P.push([w.pts[k],w.pts[k+1]]);w.P=P;span(P,110,'water',w)}
  for(const p of OSMD.paths){const P=p.pts.map(q=>q);p.P=P;span(P,30,'paths',p)}
  for(const B of BRIDGES){const P=B.pts.map(p=>[p[0],p[1]]);span(P,B.w/2+48,'bridges',{P,w:B.w,H:B.pts.map(p=>p[2]),G:B.pts.map(p=>groundH(p[0],p[1]))})}
  for(const o of decor)add(Math.floor(o.x/CHP)*1000+Math.floor(o.y/CHP),'decor',o);
  for(const b of buildings)add(Math.floor(b.cx/CHP)*1000+Math.floor(b.cy/CHP),'bld',b);
}
// ================== MOTOR 3D ==================
let renderer=null,scene,camera,hemi,sun,skyMesh,oceanMesh,vcMat,bldMat,winTex,winLitTex,radTex,atlasTex;
let ovMesh,lightMesh,bulletLines,ptsAdd,ptsNorm,lampBulbMat,signMeshes=[];
const Q={shadows:true,post:!('ontouchstart' in window),msaa:('ontouchstart' in window)?0:4,shadowRes:((window.innerWidth*window.innerHeight)<600000||('ontouchstart' in window))?1024:2048};
const CAM={yaw:Math.PI/2,pitch:0.26,lookT:0,px:0,py:40,pz:0,fx:0,fz:0,dist:60,fov:54,ready:false};
const gChunks=new Map();
const CHUNK_R=2;
const meshOwners=new Set();
let frameId=0;
const C3={};
function c3(hex){let v=C3[hex];if(v)return v;const L=x=>Math.pow(x,2.2);const r=L(parseInt(hex.slice(1,3),16)/255),g=L(parseInt(hex.slice(3,5),16)/255),b=L(parseInt(hex.slice(5,7),16)/255);v={r,g,b};C3[hex]=v;return v}
const C3S={};function c3s(hex){let v=C3S[hex];if(v)return v;v={r:parseInt(hex.slice(1,3),16)/255,g:parseInt(hex.slice(3,5),16)/255,b:parseInt(hex.slice(5,7),16)/255};C3S[hex]=v;return v}
const SRGB=t=>{t.encoding=THREE.sRGBEncoding;return t};
function cmul(c,k){return{r:Math.min(1,c.r*k),g:Math.min(1,c.g*k),b:Math.min(1,c.b*k)}}

// ---------- construtor de geometria ----------
function GB(){return{p:[],n:[],c:[],u:[],i:[]}}
function gbPoly(g,vs,col,uvs){
  const a=vs[0],b=vs[1],c=vs[2];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  const base=g.p.length/3;
  for(let k=0;k<vs.length;k++){const v=vs[k];g.p.push(v[0],v[1],v[2]);g.n.push(nx,ny,nz);g.c.push(col.r,col.g,col.b);if(uvs)g.u.push(uvs[k*2],uvs[k*2+1]);else g.u.push(0.004,0.004)}
  g.i.push(base,base+1,base+2);if(vs.length===4)g.i.push(base,base+2,base+3);
}
function gbBox(g,x0,y0,z0,x1,y1,z1,col,o){
  o=o||{};const L=x1-x0,W=z1-z0,H=y1-y0;
  const wu=(o.ws||20)*4,wv=(o.hs||16)*4,ou=o.ou||0;
  const uv=len=>o.win?[ou,0,ou+len/wu,0,ou+len/wu,H/wv,ou,H/wv]:null;
  const sc=o.side||col;
  gbPoly(g,[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],o.north||sc,uv(L));
  gbPoly(g,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],sc,uv(L));
  gbPoly(g,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],sc,uv(W));
  gbPoly(g,[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],sc,uv(W));
  if(!o.noTop)gbPoly(g,[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],o.top||col,null);
  if(o.bottom)gbPoly(g,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],col,null);
}
function gbCylX(g,cx,cy,cz,r,w,segs,col){ // cilindro deitado (eixo Z) para rodas
  const z0=cz-w/2,z1=cz+w/2;
  for(let k=0;k<segs;k++){
    const a0=k/segs*TAU,a1=(k+1)/segs*TAU;
    const x0=cx+Math.cos(a0)*r,y0=cy+Math.sin(a0)*r,x1=cx+Math.cos(a1)*r,y1=cy+Math.sin(a1)*r;
    gbPoly(g,[[x0,y0,z1],[x1,y1,z1],[x1,y1,z0],[x0,y0,z0]],col);
    gbPoly(g,[[cx,cy,z1],[x0,y0,z1],[x1,y1,z1]],cmul(col,1.6));
    gbPoly(g,[[cx,cy,z0],[x1,y1,z0],[x0,y0,z0]],cmul(col,1.6));
  }
}
function gbGeo(g){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(g.c,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(g.u,2));
  geo.setIndex(g.i);geo.computeBoundingSphere();return geo;
}
function gbRoof(g,x0,z0,x1,z1,h,col){
  const w=x1-x0,d=z1-z0,rh=Math.min(w,d)*0.38;const dark=cmul(col,0.78);
  if(w>=d){const zm=(z0+z1)/2;
    gbPoly(g,[[x1,h,z0],[x0,h,z0],[x0,h+rh,zm],[x1,h+rh,zm]],col);
    gbPoly(g,[[x0,h,z1],[x1,h,z1],[x1,h+rh,zm],[x0,h+rh,zm]],dark);
    gbPoly(g,[[x0,h,z0],[x0,h,z1],[x0,h+rh,zm]],cmul(col,0.9));
    gbPoly(g,[[x1,h,z1],[x1,h,z0],[x1,h+rh,zm]],cmul(col,0.9));
  }else{const xm=(x0+x1)/2;
    gbPoly(g,[[x0,h,z0],[x0,h,z1],[xm,h+rh,z1],[xm,h+rh,z0]],col);
    gbPoly(g,[[x1,h,z1],[x1,h,z0],[xm,h+rh,z0],[xm,h+rh,z1]],dark);
    gbPoly(g,[[x1,h,z0],[x0,h,z0],[xm,h+rh,z0]],cmul(col,0.9));
    gbPoly(g,[[x0,h,z1],[x1,h,z1],[xm,h+rh,z1]],cmul(col,0.9));
  }
}
function bh3(b){return b.h}
function gbOut(g,vs,col,uvs,ref){
  const a=vs[0],b=vs[1],c=vs[2];
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  let fx=0,fy=0,fz=0;for(const v of vs){fx+=v[0];fy+=v[1];fz+=v[2]}fx/=vs.length;fy/=vs.length;fz/=vs.length;
  if(nx*(fx-ref[0])+ny*(fy-ref[1])+nz*(fz-ref[2])<0){vs=vs.slice().reverse();if(uvs){const u=[];for(let i=vs.length-1;i>=0;i--)u.push(uvs[i*2],uvs[i*2+1]);uvs=u}}
  gbPoly(g,vs,col,uvs);
}

function addBuilding3D(g,b){
  const P=b.poly,n=P.length,wall=c3(b.wall),roof=c3(b.roof);const Y0=b.y0||0,H=b.y1||b.h;
  const win=b.kind!=='container'&&b.kind!=='warehouse'&&b.kind!=='garage';
  const ws=26,hs=22,ou=Math.floor(b.seed*4)/4;
  const ref=[b.cx,(Y0+H)/2,b.cy];
  for(let i=0;i<n;i++){
    const a=P[i],c=P[(i+1)%n];const L=dist(a[0],a[1],c[0],c[1]);
    const HR=H-Y0-4;const uv=win?[ou,-4/(hs*4),ou+L/(ws*4),-4/(hs*4),ou+L/(ws*4),HR/(hs*4),ou,HR/(hs*4)]:null;
    const wc=i%2?cmul(wall,0.93):wall,bc=cmul(wc,0.62);
    const vs=[[a[0],Y0,a[1]],[c[0],Y0,c[1]],[c[0],H,c[1]],[a[0],H,a[1]]];
    const base=g.p.length/3;gbOut(g,vs,wc,uv,ref);
    for(let q=base;q<base+4;q++){if(g.p[q*3+1]<Y0+1){g.c[q*3]=bc.r;g.c[q*3+1]=bc.g;g.c[q*3+2]=bc.b}}
  }
  if(b.kind==='house'&&n===4){
    const ex=3,Q=P.map(p=>{const dx=p[0]-b.cx,dy=p[1]-b.cy,l=Math.hypot(dx,dy)||1;return[p[0]+dx/l*ex,p[1]+dy/l*ex]});
    const L01=dist(Q[0][0],Q[0][1],Q[1][0],Q[1][1]),L12=dist(Q[1][0],Q[1][1],Q[2][0],Q[2][1]);
    const q=L01>=L12?Q:[Q[1],Q[2],Q[3],Q[0]];
    const rh=Math.min(L01,L12)*0.32,top=H+rh,rref=[b.cx,H,b.cy];
    const m30=[(q[3][0]+q[0][0])/2,(q[3][1]+q[0][1])/2],m12=[(q[1][0]+q[2][0])/2,(q[1][1]+q[2][1])/2];
    const gr=g.roof||g,TL=22,ln=dist(q[0][0],q[0][1],q[1][0],q[1][1])/TL,sl=Math.hypot(rh,dist(q[0][0],q[0][1],q[3][0],q[3][1])/2)/TL,rl=roofTint(roof);
    gbOut(gr,[[q[0][0],H,q[0][1]],[q[1][0],H,q[1][1]],[m12[0],top,m12[1]],[m30[0],top,m30[1]]],rl,[0,0,ln,0,ln,sl,0,sl],rref);
    gbOut(gr,[[q[2][0],H,q[2][1]],[q[3][0],H,q[3][1]],[m30[0],top,m30[1]],[m12[0],top,m12[1]]],cmul(rl,0.84),[0,0,ln,0,ln,sl,0,sl],rref);
    gbOut(g,[[q[1][0],H,q[1][1]],[q[2][0],H,q[2][1]],[m12[0],top,m12[1]]],cmul(wall,0.9),null,rref);
    gbOut(g,[[q[3][0],H,q[3][1]],[q[0][0],H,q[0][1]],[m30[0],top,m30[1]]],cmul(wall,0.9),null,rref);
    gbOut(g.roof||g,[[Q[0][0],H,Q[0][1]],[Q[1][0],H,Q[1][1]],[Q[2][0],H,Q[2][1]],[Q[3][0],H,Q[3][1]]],cmul(roofTint(roof),0.45),null,[b.cx,H+50,b.cy]);
  }else{
    const ref2=[b.cx,Y0-100,b.cy];
    const gf=g.flat||g,U=p=>[p[0]/60,p[1]/60];for(let i=1;i<n-1;i++)gbOut(gf,[[P[0][0],H,P[0][1]],[P[i][0],H,P[i][1]],[P[i+1][0],H,P[i+1][1]]],roofTint(roof),[...U(P[0]),...U(P[i]),...U(P[i+1])],ref2);
    if(b.kind==='shop'||b.kind==='special'||b.kind==='garage'||b.kind==='warehouse'){
      const pc=cmul(wall,0.82);
      for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n];gbOut(g,[[a[0],H,a[1]],[c[0],H,c[1]],[c[0],H+5,c[1]],[a[0],H+5,a[1]]],pc,null,ref)}
    }
    if(b.kind==='shop'&&n===4){ // toldo colorido na fachada
      const a=P[0],c=P[1];const nx=-(c[1]-a[1]),ny=c[0]-a[0],l=Math.hypot(nx,ny)||1;let ox=nx/l*10,oy=ny/l*10;
      if((a[0]+ox-b.cx)*ox+(a[1]+oy-b.cy)*oy<0){ox=-ox;oy=-oy}
      const aw=c3(['#d84315','#1565c0','#2e7d32','#f9a825','#6a1b9a'][Math.floor(b.seed*5)]);
      const ga=groundH(a[0],a[1]),gc=groundH(c[0],c[1]);
      gbOut(g,[[a[0],ga+26,a[1]],[c[0],gc+26,c[1]],[c[0]+ox,gc+20,c[1]+oy],[a[0]+ox,ga+20,a[1]+oy]],aw,null,[b.cx,Y0-50,b.cy]);
    }
  }
}
function roofTint(c){return{r:c.r*0.4+0.6,g:c.g*0.4+0.6,b:c.b*0.4+0.6}}
function addTree3D(g,o){
  if(o.type==='tree'&&TR3.on)return;
  const G0=groundH(o.x,o.y)-1;const g2={p:[],n:[],c:[],u:[],i:[]};addTree3Dflat(g2,o);
  const base=g.p.length/3;for(let k=0;k<g2.p.length;k+=3){g.p.push(g2.p[k],g2.p[k+1]+G0,g2.p[k+2])}
  g.n.push(...g2.n);g.c.push(...g2.c);g.u.push(...g2.u);for(const i of g2.i)g.i.push(i+base);
}
function addTree3Dflat(g,o){
  const s=o.s,h=hash2(o.x|0,o.y|0);
  if(o.type==='lamp'){const c=c3('#3a3f46');gbBox(g,o.x-1,0,o.y-1,o.x+1,48,o.y+1,c);gbBox(g,o.x-4,46,o.y-4,o.x+4,49,o.y+4,c3('#fff2c0'),{bottom:true});return}
  if(o.type==='tlight'){
    const c=c3('#2c3036'),box=c3('#1a1c1e');
    gbBox(g,o.x-1.1,0,o.y-1.1,o.x+1.1,54,o.y+1.1,c);
    gbBox(g,o.x-3.4,40,o.y-3.4,o.x+3.4,56,o.y+3.4,box,{bottom:true});
    return;
  }
  if(o.type==='palm'){
    const H=s*3,tc=c3('#8a6a3c');gbBox(g,o.x-1.5,0,o.y-1.5,o.x+1.5,H,o.y+1.5,tc);
    const l1=c3('#3e8f3e'),l2=c3('#2f7a35');
    for(let k=0;k<8;k++){const a=k/8*TAU+h*3,ca=Math.cos(a),sa=Math.sin(a),L=s*1.55,wd=s*0.28;
      const tip=[o.x+ca*L,H-s*0.55,o.y+sa*L],mid=[o.x+ca*L*0.5,H+s*0.2,o.y+sa*L*0.5],px=-sa*wd,pz=ca*wd,base=[o.x,H,o.y];
      const t1=[base,[mid[0]+px,mid[1],mid[2]+pz],tip],t2=[base,tip,[mid[0]-px,mid[1],mid[2]-pz]];
      gbPoly(g,t1,k%2?l1:l2);gbPoly(g,t1.slice().reverse(),k%2?l1:l2);gbPoly(g,t2,k%2?l2:l1);gbPoly(g,t2.slice().reverse(),k%2?l2:l1);
    }
    return;
  }
  if(o.type&&o.type!=='tree')return;
  const th=s*0.9,tw=Math.max(1.6,s*0.09);gbBox(g,o.x-tw,0,o.y-tw,o.x+tw,th,o.y+tw,c3('#6b4a2b'));
  const col=c3(o.c||'#4f7a2a'),R=s*1.05,cy=th+s*0.7,ry=s*0.75;
  const pts=[];for(let k=0;k<6;k++){const a=k/6*TAU+h*2;pts.push([o.x+Math.cos(a)*R,cy,o.y+Math.sin(a)*R])}
  const top=[o.x,cy+ry,o.y],bot=[o.x,cy-ry*0.7,o.y],ref=[o.x,cy,o.y];
  for(let k=0;k<6;k++){const a=pts[k],b=pts[(k+1)%6];gbOut(g,[a,b,top],k%2?col:cmul(col,1.12),null,ref);gbOut(g,[b,a,bot],cmul(col,0.78),null,ref)}
}

function makeWinTextures(){
  const S=512,M=128,a=document.createElement('canvas'),b=document.createElement('canvas'),m=document.createElement('canvas');a.width=a.height=b.width=b.height=m.width=m.height=S;
  const g=a.getContext('2d'),h=b.getContext('2d'),k=m.getContext('2d');
  // reboco (foto CC0) como base clara
  const pl=GFX.img.parede;
  if(pl){for(let y=0;y<S;y+=pl.height)for(let x=0;x<S;x+=pl.width)g.drawImage(pl,x,y)}else{g.fillStyle='#e6e1d8';g.fillRect(0,0,S,S)}
  h.fillStyle='#000';h.fillRect(0,0,S,S);k.fillStyle='#fff';k.fillRect(0,0,S,S);
  const r=mulberry32(55);
  const cell=(row,col)=>[col*M,S-(row+1)*M];   // linha 0 = térreo (base da textura)
  const op=(x,y,w,hh)=>{k.fillStyle='#000';k.fillRect(x,y,w,hh)};   // máscara: abertura não recebe a cor da parede
  const rect=(c,x,y,w,hh)=>{g.fillStyle=c;g.fillRect(x,y,w,hh)};
  const shutters=(x,y,w,hh,col)=>{rect('#e9e4da',x-5,y-5,w+10,hh+10);rect(col,x,y,w,hh);g.fillStyle='rgba(0,0,0,0.25)';for(let i=y+5;i<y+hh;i+=7)g.fillRect(x+2,i,w-4,2);rect('rgba(0,0,0,0.35)',x+w/2-1,y,2,hh);rect('#d8d2c6',x-8,y+hh+4,w+16,5);op(x-5,y-5,w+10,hh+19)};
  const glass=(x,y,w,hh,lit)=>{rect('#e9e4da',x-5,y-5,w+10,hh+10);rect('#3d4b5c',x,y,w,hh);rect('rgba(255,255,255,0.18)',x+3,y+3,w*0.3,hh-6);rect('#dcd6cb',x+w/2-2,y,4,hh);rect('#dcd6cb',x,y+hh/2-2,w,4);rect('#d8d2c6',x-8,y+hh+4,w+16,5);op(x-5,y-5,w+10,hh+19);
    if(lit&&r()<0.45){h.fillStyle=['#ffd27a','#ffe9b0','#ffc25a','#bfe3ff'][Math.floor(r()*4)];h.fillRect(x,y,w,hh)}};
  const bars=(x,y,w,hh)=>{g.fillStyle='#2b2b2b';for(let i=x+4;i<x+w;i+=9)g.fillRect(i,y,2,hh);g.fillRect(x,y+hh*0.33,w,2);g.fillRect(x,y+hh*0.66,w,2)};
  // térreo: janela de madeira, porta, porta de enrolar, janela com grade
  {const [x,y]=cell(0,0);shutters(x+30,y+34,68,58,['#2f6b3a','#1f4f7a','#7a4a22','#2f6b3a'][0]);}
  {const [x,y]=cell(0,1);rect('#e9e4da',x+36,y+12,56,M-12);rect('#6b4224',x+40,y+16,48,M-16);g.fillStyle='rgba(0,0,0,0.22)';g.fillRect(x+44,y+22,18,40);g.fillRect(x+66,y+22,18,40);g.fillRect(x+44,y+70,18,46);g.fillRect(x+66,y+70,18,46);rect('#d9b45a',x+80,y+76,4,4);op(x+36,y+12,56,M-12);}
  {const [x,y]=cell(0,2);rect('#d4d0c8',x+8,y+16,M-16,M-16);rect('#8c929a',x+12,y+20,M-24,M-20);g.fillStyle='rgba(0,0,0,0.22)';for(let i=y+24;i<y+M;i+=6)g.fillRect(x+12,i,M-24,2);rect('#6c7279',x+12,y+20,M-24,6);op(x+8,y+16,M-16,M-16);}
  {const [x,y]=cell(0,3);glass(x+30,y+34,68,58,true);bars(x+30,y+34,68,58);}
  // primeiro andar (lojas e sobrados): janelas
  for(let c=0;c<4;c++){const [x,y]=cell(2,c);if(c%2)glass(x+32,y+30,64,62,true);else shutters(x+32,y+30,64,62,['#1f4f7a','#2f6b3a','#7a2f2f','#1f4f7a'][c]);}
  // faixas decorativas (friso) e cobogó
  for(let c=0;c<4;c++){const [x,y]=cell(1,c);g.fillStyle='rgba(0,0,0,0.08)';g.fillRect(x,y+M-10,M,3);if(c===2){for(let i=0;i<3;i++)for(let j=0;j<2;j++){g.fillStyle='#bdb7ac';g.fillRect(x+44+i*14,y+40+j*14,10,10);g.fillStyle='#55504a';g.fillRect(x+47+i*14,y+43+j*14,4,4)}op(x+42,y+38,44,30)}}
  {const [x,y]=cell(3,0);g.fillStyle='rgba(0,0,0,0.1)';g.fillRect(0,y+M-8,S,4)}
  // sujeira de chuva na base de cada andar
  for(let row=0;row<4;row++){const y=S-row*M;const gr=g.createLinearGradient(0,y-26,0,y);gr.addColorStop(0,'rgba(60,45,30,0)');gr.addColorStop(1,'rgba(60,45,30,0.16)');g.fillStyle=gr;g.fillRect(0,y-26,S,26)}
  // canal alfa: 1 = reboco (recebe a cor da casa), 0.5 = abertura (mantém a cor própria)
  const id=g.getImageData(0,0,S,S),md=k.getImageData(0,0,S,S).data;for(let i=0;i<md.length;i+=4)id.data[i+3]=md[i]>127?255:128;g.putImageData(id,0,0);
  winTex=SRGB(new THREE.CanvasTexture(a));winLitTex=SRGB(new THREE.CanvasTexture(b));
  for(const t of[winTex,winLitTex]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())}
  winTex.premultiplyAlpha=false;
  // radial / atlas
  const rc=document.createElement('canvas');rc.width=rc.height=64;const rg=rc.getContext('2d');
  const gr=rg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(0.22,'rgba(255,255,255,0.72)');gr.addColorStop(0.55,'rgba(255,255,255,0.28)');gr.addColorStop(1,'rgba(255,255,255,0)');
  rg.fillStyle=gr;rg.fillRect(0,0,64,64);radTex=new THREE.CanvasTexture(rc);
  const ac=document.createElement('canvas');ac.width=128;ac.height=64;const ag=ac.getContext('2d');
  const g2=ag.createRadialGradient(32,32,0,32,32,32);g2.addColorStop(0,'rgba(255,255,255,1)');g2.addColorStop(0.28,'rgba(255,255,255,0.65)');g2.addColorStop(0.62,'rgba(255,255,255,0.22)');g2.addColorStop(1,'rgba(255,255,255,0)');
  ag.fillStyle=g2;ag.fillRect(0,0,64,64);ag.fillStyle='#fff';ag.fillRect(68,4,56,56);atlasTex=new THREE.CanvasTexture(ac);
}
function textSprite(txt,bg,fg,w,h,font){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillText(txt,w/2,h/2+2);
  const t=SRGB(new THREE.CanvasTexture(c));t.anisotropy=4;return t;
}

// ---------- inicialização ----------
function init3D(){
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:(window.devicePixelRatio||1)<2,powerPreference:'high-performance'});
  renderer.setPixelRatio(DPR);renderer.setSize(VW,VH,false);
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  renderer.shadowMap.enabled=Q.shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();
  scene.fog=new THREE.Fog(0xcfe6f3,700,1750);
  camera=new THREE.PerspectiveCamera(54,VW/VH,2,3000);
  hemi=new THREE.HemisphereLight(0xe8f4ff,0x6b7a55,0.5);scene.add(hemi);
  sun=new THREE.DirectionalLight(0xfff0d0,1.0);sun.position.set(0.5,1,0.35);scene.add(sun);scene.add(sun.target);
  sun.castShadow=Q.shadows;sun.shadow.mapSize.set(Q.shadowRes,Q.shadowRes);
  const sc=sun.shadow.camera;sc.left=-SUN.half;sc.right=SUN.half;sc.top=SUN.half;sc.bottom=-SUN.half;sc.near=10;sc.far=3200;sun.shadow.bias=-0.0006;sun.shadow.normalBias=1.2;
  makeWinTextures();
  vcMat=new THREE.MeshLambertMaterial({vertexColors:true});
  bldMat=new THREE.MeshLambertMaterial({vertexColors:true,map:winTex,emissiveMap:winLitTex,emissive:0xffffff,emissiveIntensity:0});
  bldMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#ifdef USE_MAP\n vec4 texelColor=texture2D(map,vUv);texelColor=mapTexelToLinear(texelColor);float tk=smoothstep(0.62,0.92,texelColor.a);diffuseColor.rgb*=texelColor.rgb*mix(vec3(1.0),vColor,tk);\n#endif').replace('#include <color_fragment>','');};
  roofMat=new THREE.MeshLambertMaterial({vertexColors:true,map:gtex('telha')});
  flatMat=new THREE.MeshLambertMaterial({vertexColors:true,map:gtex('laje')});
  // céu
  buildSky();
  // mar
  const og=new THREE.PlaneGeometry(90000,90000);og.rotateX(-Math.PI/2);
  oceanMesh=new THREE.Mesh(og,new THREE.MeshLambertMaterial({color:0x8a9a4b}));oceanMesh.position.set(WW/2,-30,WH/2);oceanMesh.renderOrder=8;scene.add(oceanMesh);
  initTrees3D();initGrass();LAMPS.length=0;
  buildWater();buildBridgeMeshes();buildProps();
  buildDecor3D();buildLights3D();buildSigns();initNightLights();
  // sobreposições dinâmicas (sombras/decalques e luzes)
  ovMesh=makeQuadBuffer(700,new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,transparent:true,opacity:0.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  lightMesh=makeQuadBuffer(500,new THREE.MeshBasicMaterial({map:atlasTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,fog:false}));
  // tiros
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(400*6),3));
  bulletLines=new THREE.LineSegments(bg,new THREE.LineBasicMaterial({color:0xffe9a0,transparent:true,opacity:0.9}));bulletLines.frustumCulled=false;scene.add(bulletLines);
  ptsAdd=makePoints(true);ptsNorm=makePoints(false);
  initMarkers();
  window.addEventListener('resize',resize3D);resize3D();
  initPost();
  CAM.ready=true;
}
function resize3D(){
  if(!renderer)return;
  renderer.setPixelRatio(DPR);renderer.setSize(VW,VH,false);
  camera.aspect=VW/VH;camera.updateProjectionMatrix();
  if(composer)composer.setSize(cv.width,cv.height,false);
}
function makeQuadBuffer(n,mat){
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*12),3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*12),3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*8),2).setUsage(THREE.DynamicDrawUsage));
  const idx=new Uint16Array(n*6);for(let k=0;k<n;k++){idx.set([k*4,k*4+1,k*4+2,k*4,k*4+2,k*4+3],k*6)}
  geo.setIndex(new THREE.BufferAttribute(idx,1));geo.setDrawRange(0,0);
  const m=new THREE.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=1;scene.add(m);
  m.userData={n,cnt:0};return m;
}
const QB={m:null,p:null,c:null,u:null,k:0,y:0.5};
function qbBegin(m,y){QB.m=m;QB.p=m.geometry.attributes.position.array;QB.c=m.geometry.attributes.color.array;QB.u=m.geometry.attributes.uv.array;QB.k=0;QB.y=y}
function qbQuad(cx,cz,ax,az,bx,bz,col,solid){ // centro + dois semi-eixos
  if(QB.k>=QB.m.userData.n)return;
  const k=QB.k++,p=QB.p,y=QB.y;
  const pts=[[cx-ax-bx,cz-az-bz],[cx+ax-bx,cz+az-bz],[cx+ax+bx,cz+az+bz],[cx-ax+bx,cz-az+bz]];
  for(let i=0;i<4;i++){p[k*12+i*3]=pts[i][0];p[k*12+i*3+1]=y+surfH(pts[i][0],pts[i][1]);p[k*12+i*3+2]=pts[i][1];QB.c[k*12+i*3]=col[0];QB.c[k*12+i*3+1]=col[1];QB.c[k*12+i*3+2]=col[2]}
  const u=QB.u;if(solid){u.set([0.56,0.1,0.95,0.1,0.95,0.9,0.56,0.9],k*8)}else u.set([0,0,0.5,0,0.5,1,0,1],k*8);
}
function qbEnd(){const g=QB.m.geometry;g.setDrawRange(0,QB.k*6);g.attributes.position.needsUpdate=true;g.attributes.color.needsUpdate=true;g.attributes.uv.needsUpdate=true}
function makePoints(add){
  const N=700,geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('pcol',new THREE.BufferAttribute(new Float32Array(N*4),4).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('psize',new THREE.BufferAttribute(new Float32Array(N),1).setUsage(THREE.DynamicDrawUsage));
  geo.setDrawRange(0,0);
  const mat=new THREE.ShaderMaterial({uniforms:{tex:{value:radTex},scale:{value:300},maxp:{value:200},linOut:{value:0}},
    vertexShader:'attribute float psize;attribute vec4 pcol;varying vec4 vC;uniform float scale;uniform float maxp;void main(){vC=pcol;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=min(psize*scale/max(1.0,-mv.z),maxp);gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D tex;uniform float linOut;varying vec4 vC;void main(){vec4 t=texture2D(tex,gl_PointCoord);float a=vC.a*t.a;if(a<0.01)discard;gl_FragColor=vec4(vC.rgb*t.rgb,a);if(linOut>0.5)gl_FragColor.rgb=pow(gl_FragColor.rgb,vec3(2.2));}',
    transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});
  LIN_MATS.push(mat);
  const p=new THREE.Points(geo,mat);p.frustumCulled=false;p.renderOrder=3;scene.add(p);p.userData={N};return p;
}

// ---------- chão desenhado em segundo plano (Web Workers) ----------
// O desenho detalhado de um bloco leva centenas de ms; fora da thread principal ele não trava o jogo.
// Cada bloco nasce com uma versão simples (cor por quadrado) e recebe a textura: média e, perto do jogador, alta.
const GW={ws:[],ready:[],lo:CRES,hi:('ontouchstart' in window)?CRES:1.6};
function gwInit(){
  if(GW.ws.length||typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined')return Promise.resolve();
  const keys=['grama','terra','calcada','asfalto','paralelepipedo'].filter(k=>GFX.img[k]);
  return Promise.all(keys.map(k=>createImageBitmap(GFX.img[k]))).then(B=>{
    const img={};keys.forEach((k,i)=>img[k]=B[i]);
    const n=(navigator.hardwareConcurrency||2)>=4?2:1;
    for(let i=0;i<n;i++){
      const w=new GroundWorker();w.busy=null;
      w.onmessage=e=>{w.busy=null;GW.ready.push(e.data);if(G.mode!=='play')groundPump()};
      w.onerror=e=>{console.warn('worker do chão indisponível:',e.message);gwFail()};
      w.postMessage({img,trees:TR3.on});GW.ws.push(w);
    }
  }).catch(()=>gwFail());
}
// sem workers: volta ao desenho direto
function gwFail(){for(const w of GW.ws)w.terminate();GW.ws=[];GW.ready=[];for(const[,ch]of gChunks)if(ch.lod===0)setGroundTex(ch,groundTexSync(ch.cx,ch.cy),1)}
function groundTexSync(cx,cy){const c=document.createElement('canvas');c.width=c.height=Math.round(CHP*CRES);renderChunk(c.getContext('2d'),cx,cy,CRES,{img:GFX.img,trees:TR3.on,tget,L:chunkIdx.get(cx*1000+cy)});return SRGB(new THREE.CanvasTexture(c))}
const TILE_RGB={[TG]:[112,116,52],[TR]:[104,98,90],[TS]:[150,144,134],[TB]:[74,68,68],[TSA]:[134,82,56],[TW]:[47,127,176],[TP]:[92,128,52],[TPL]:[160,153,142],[TF]:[84,98,44]};
function groundTexQuick(cx,cy){
  const a=new Uint8Array(CH*CH*4);
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const c=TILE_RGB[tget(cx*CH+i,cy*CH+CH-1-j)],o=(j*CH+i)*4;a[o]=c[0];a[o+1]=c[1];a[o+2]=c[2];a[o+3]=255}
  const t=SRGB(new THREE.DataTexture(a,CH,CH,THREE.RGBAFormat));t.magFilter=t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;return t;
}
function setGroundTex(ch,tex,lod){
  if(lod)tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const m=ch.g.material,old=m.map;m.map=tex;ch.lod=lod;if(old&&old!==tex)old.dispose();
}
function groundPump(){
  // no máximo uma textura enviada à placa de vídeo por quadro
  while(GW.ready.length){
    const r=GW.ready.shift(),ch=gChunks.get(r.k);
    if(r.err){console.warn('worker do chão:',r.err);if(ch)setGroundTex(ch,groundTexSync(ch.cx,ch.cy),2);break}
    if(!ch||ch.lod>=r.lod){r.b.close();continue}
    const t=SRGB(new THREE.Texture(r.b));t.flipY=false;t.needsUpdate=true;t.onUpdate=()=>{r.b.close();t.onUpdate=null};
    setGroundTex(ch,t,r.lod);renderer.initTexture(t);break;
  }
  for(const w of GW.ws){
    if(w.busy!==null)continue;
    const px=CAM.fx/CHP-0.5+Math.cos(CAM.yaw)*0.6,py=CAM.fz/CHP-0.5+Math.sin(CAM.yaw)*0.6;
    let best=null,bs=1e9,bl=0;
    for(const[k,ch]of gChunks){
      if(ch.lod===2||GW.ws.some(o=>o.busy===k))continue;
      const d=Math.max(Math.abs(ch.cx-px),Math.abs(ch.cy-py));let lod=0,sc=0;
      if(ch.lod===0){lod=1;sc=d}else if(GW.hi>GW.lo&&d<1.25){lod=2;sc=d+1.5}else continue;
      if(GW.ready.some(r=>r.k===k))continue;
      if(sc<bs){bs=sc;best=ch;bl=lod}
    }
    if(!best)break;
    const cx=best.cx,cy=best.cy,k=cx*1000+cy,tl=new Uint8Array(CH*CH);
    for(let j=0;j<CH;j++)for(let i=0;i<CH;i++)tl[j*CH+i]=tget(cx*CH+i,cy*CH+j);
    const S=chunkIdx.get(k),L=S&&{edges:S.edges.map(e=>({pts:e.pts,w:e.w,hw:e.hw,s:e.s,c:e.c,o:e.o,urban:e.urban,bridge:!!e.bridge})),water:S.water.map(q=>({k:q.k,P:q.P})),paths:S.paths.map(q=>({P:q.P})),decor:S.decor.map(o=>({x:o.x,y:o.y,s:o.s,type:o.type})),bridges:(S.bridges||[]).map(b=>({P:b.P,w:b.w}))};
    w.busy=k;w.postMessage({k,cx,cy,lod:bl,res:bl===2?GW.hi:GW.lo,tiles:tl,L});
  }
}
// ---------- chão + prédios por bloco ----------
const EC={x:-99,y:-99,done:false};
function ensureChunks(force){
  if(!chunkIdx)prepChunkIndex();
  const cx=Math.floor(CAM.fx/CHP),cy=Math.floor(CAM.fz/CHP);
  if(!force&&EC.done&&EC.x===cx&&EC.y===cy)return;
  EC.x=cx;EC.y=cy;EC.done=true;
  const nx=Math.ceil(WW/CHP)-1,ny=Math.ceil(WH/CHP)-1;
  let built=0;const want=[];
  for(let dy=-CHUNK_R;dy<=CHUNK_R;dy++)for(let dx=-CHUNK_R;dx<=CHUNK_R;dx++){const x=cx+dx,y=cy+dy;if(x<0||y<0||x>nx||y>ny)continue;want.push([Math.abs(dx)+Math.abs(dy),x,y])}
  want.sort((a,b)=>a[0]-b[0]);
  for(const[,x,y]of want){const k=x*1000+y;if(gChunks.has(k))continue;if(built>=(force?99:1)){EC.done=false;break}buildChunk(x,y);built++}
  for(const[k,ch]of gChunks){const x=Math.floor(k/1000),y=k%1000;if(Math.abs(x-cx)>CHUNK_R+1||Math.abs(y-cy)>CHUNK_R+1){scene.remove(ch.g);ch.g.geometry.dispose();ch.g.material.map.dispose();ch.g.material.dispose();if(ch.b){scene.remove(ch.b);if(ch.b.geometry)ch.b.geometry.dispose();for(const x of(ch.b.userData.extra||[])){scene.remove(x);x.geometry.dispose()}}if(ch.w){scene.remove(ch.w);ch.w.geometry.dispose()}gChunks.delete(k)}}
}

function terrainGeo(cx,cy){
  const N=CHP/HGS;const geo=new THREE.PlaneGeometry(CHP,CHP,N,N);geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;const ox=cx*CHP+CHP/2,oz=cy*CHP+CHP/2;
  for(let i=0;i<pos.count;i++){const x=pos.getX(i)+ox,z=pos.getZ(i)+oz;pos.setY(i,groundH(x,z))}
  geo.computeVertexNormals();return geo;
}
function buildChunk(cx,cy){
  const bg=GW.ws.length>0,tex=bg?groundTexQuick(cx,cy):groundTexSync(cx,cy);if(!bg)tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const gm=new THREE.Mesh(terrainGeo(cx,cy),groundMat(tex));
  gm.position.set(cx*CHP+CHP/2,0,cy*CHP+CHP/2);gm.receiveShadow=true;scene.add(gm);
  let bm=null,wm=null;const L=chunkIdx.get(cx*1000+cy);
  if(L&&(L.bld.length||L.decor.length)){
    const g=GB();g.roof=GB();g.flat=GB();for(const b of L.bld)addBuilding3D(g,b);for(const o of L.decor)addTree3D(g,o);
    if(g.p.length){bm=new THREE.Mesh(gbGeo(g),bldMat);bm.castShadow=true;bm.receiveShadow=true;scene.add(bm)}
    for(const[gg,mm]of[[g.roof,roofMat],[g.flat,flatMat]])if(gg.p.length){const x=new THREE.Mesh(gbGeo(gg),mm);x.castShadow=true;x.receiveShadow=true;scene.add(x);(bm||(bm=new THREE.Group())).userData.extra=(bm.userData.extra||[]).concat(x)}
    const W=[];for(const o of L.decor){if(o.type!=='lamp'||!o.next)continue;const a=o,b=o.next;const ha=groundH(a.x,a.y)+44,hb=groundH(b.x,b.y)+44;
      let px=a.x,py=a.y,ph=ha;for(let k=1;k<=6;k++){const t=k/6;const x=lerp(a.x,b.x,t),y=lerp(a.y,b.y,t),h=lerp(ha,hb,t)-Math.sin(t*Math.PI)*7;W.push(px,ph,py,x,h,y);px=x;py=y;ph=h}}
    if(W.length){const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(W,3));wm=new THREE.LineSegments(wg,wireMat||(wireMat=new THREE.LineBasicMaterial({color:0x1b1b1b})));scene.add(wm)}
  }
  gChunks.set(cx*1000+cy,{g:gm,b:bm,w:wm,cx,cy,lod:bg?0:2});
}
let wireMat=null;
function buildWater(){
  const g=GB();
  for(const r of RIVERS){
    const P=r.pts,hw=r.hw+18;
    for(let i=0;i<P.length;i++){
      const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;
      const y=P[i][2]-r.lvl;
      g.p.push(P[i][0]-dy*hw,y,P[i][1]+dx*hw,P[i][0]+dy*hw,y,P[i][1]-dx*hw);
      g.n.push(0,1,0,0,1,0);g.c.push(1,1,1,1,1,1);g.u.push(0,i*0.1,1,i*0.1);
      if(i>0){const k=(i-1)*2+(g.base||0);g.i.push(k,k+2,k+1,k+1,k+2,k+3)}
    }
    g.base=g.p.length/3;
  }
  // verificação de orientação: quer normais para cima
  const geo=gbGeo(g);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{linOut:{value:0},t:{value:0},deep:{value:new THREE.Color(0.08,0.32,0.38)},shallow:{value:new THREE.Color(0.2,0.55,0.55)},sky:{value:new THREE.Color(0.75,0.86,0.95)},camPos:{value:new THREE.Vector3()},fogC:{value:new THREE.Color()},fogN:{value:650},fogF:{value:1600},night:{value:0},sunD:{value:new THREE.Vector3(0,1,0)},sunC:{value:new THREE.Color()}},
    vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'uniform float t,fogN,fogF,night,linOut;uniform vec3 deep,shallow,sky,camPos,fogC,sunD,sunC;varying vec3 vW;void main(){float r=sin(vW.x*0.045+t*1.3)*0.5+sin(vW.z*0.06-t*1.05)*0.5+sin((vW.x-vW.z)*0.11+t*2.1)*0.35;vec3 V=normalize(camPos-vW);float fr=pow(1.0-clamp(V.y,0.0,1.0),3.0);vec3 c=mix(deep,shallow,0.5+0.18*r);c=mix(c,sky*(1.0-night*0.8),0.25+0.55*fr);c+=vec3(0.9,0.85,0.7)*smoothstep(0.85,1.15,r)*0.18*(1.0-night);vec3 N=normalize(vec3(cos(vW.x*0.045+t*1.3)*0.10+cos((vW.x-vW.z)*0.31+t*2.1)*0.07,1.0,cos(vW.z*0.06-t*1.05)*0.10-cos((vW.x-vW.z)*0.27+t*1.7)*0.07));c+=sunC*pow(max(dot(reflect(-V,N),sunD),0.0),90.0)*0.8;float d=length(camPos-vW);c=mix(c,fogC,smoothstep(fogN,fogF,d));gl_FragColor=vec4(c,0.9);if(linOut>0.5)gl_FragColor.rgb=pow(max(gl_FragColor.rgb,vec3(0.0)),vec3(2.2));}'});
  LIN_MATS.push(mat);
  waterMesh=new THREE.Mesh(geo,mat);waterMesh.frustumCulled=false;waterMesh.renderOrder=1;scene.add(waterMesh);
}
let waterMesh=null;
function buildBridgeMeshes(){
  // pontes: tabuleiro de concreto, asfalto com faixas, calçadas, guarda-corpo, pilares e postes
  const gc=GB(),ga=GB(),gs=GB(),gm=GB();
  const W=c3('#ffffff'),C2=c3('#d9d6d0'),C3=c3('#b9b5ae'),MET=c3('#7f878f'),POST=c3('#e4e0d8'),LMP=c3('#3a3f46'),GLOW=c3('#fff2c0');
  const DECK=14,SW=16,CURB=3.2,PAR=9;
  // caixa orientada ao longo de um segmento (para trilhos, mureta)
  const obox=(g,a,b,o0,o1,h0,h1,col,uvk)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;
    const P=(p,o,h)=>[p[0]+nx*o,p[2]+h,p[1]+ny*o];const L=l/(uvk||40),Hh=(h1-h0)/(uvk||40),Wd=Math.abs(o1-o0)/(uvk||40);
    const m=[(a[0]+b[0])/2+nx*(o0+o1)/2,(a[2]+b[2])/2+(h0+h1)/2,(a[1]+b[1])/2+ny*(o0+o1)/2];
    gbOut(g,[P(a,o0,h1),P(a,o1,h1),P(b,o1,h1),P(b,o0,h1)],col,[0,0,Wd,0,Wd,L,0,L],m);
    gbOut(g,[P(a,o0,h0),P(b,o0,h0),P(b,o0,h1),P(a,o0,h1)],col,[0,0,L,0,L,Hh,0,Hh],m);
    gbOut(g,[P(a,o1,h0),P(b,o1,h0),P(b,o1,h1),P(a,o1,h1)],col,[0,0,L,0,L,Hh,0,Hh],m);
    gbOut(g,[P(a,o0,h0),P(a,o1,h0),P(b,o1,h0),P(b,o0,h0)],col,null,m);};
  // prisma vertical (pilar / poste)
  const pillar=(g,x,z,y0,y1,rx,rz,ang,col,uvk)=>{const ca=Math.cos(ang),sa=Math.sin(ang);const k=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[x+ca*rx*i-sa*rz*j,z+sa*rx*i+ca*rz*j]);
    for(let s=0;s<4;s++){const p=k[s],q=k[(s+1)%4];const L=Math.hypot(q[0]-p[0],q[1]-p[1])/(uvk||40),Hh=(y1-y0)/(uvk||40);gbOut(g,[[p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]]],col,[0,0,L,0,L,Hh,0,Hh],[x,(y0+y1)/2,z])}
    gbOut(g,[[k[0][0],y1,k[0][1]],[k[1][0],y1,k[1][1]],[k[2][0],y1,k[2][1]],[k[3][0],y1,k[3][1]]],col,null,[x,y1-50,z])};
  for(const B of BRIDGES){
    const P=B.pts,hw=B.w/2,ho=hw+SW;let acc=0,nextPier=60,nextLamp=40,lampSide=1;
    let total=0;for(let i=1;i<P.length;i++)total+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
    for(let i=1;i<P.length;i++){
      const a=P[i-1],b=P[i];let dx=b[0]-a[0],dy=b[1]-a[1];const l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;const nx=-dy,ny=dx;
      const Q=(p,o,h)=>[p[0]+nx*o,p[2]+h,p[1]+ny*o];const v0=acc/50,v1=(acc+l)/50;
      const mid=[(a[0]+b[0])/2,(a[2]+b[2])/2,(a[1]+b[1])/2];
      gbOut(ga,[Q(a,hw+3,1.2),Q(a,-hw-3,1.2),Q(b,-hw-3,1.2),Q(b,hw+3,1.2)],W,[1,v0,0,v0,0,v1,1,v1],[mid[0],mid[1]-60,mid[2]]);
      for(const sd of[1,-1]){
        const o1=sd*hw,o2=sd*ho,oc=sd*(ho+2);
        // calçada elevada + meio-fio
        gbOut(gs,[Q(a,o1,CURB),Q(a,o2,CURB),Q(b,o2,CURB),Q(b,o1,CURB)],W,[0,acc/30,SW/30,acc/30,SW/30,(acc+l)/30,0,(acc+l)/30],[mid[0],mid[1]-60,mid[2]]);
        gbOut(gc,[Q(a,o1,0.6),Q(b,o1,0.6),Q(b,o1,CURB),Q(a,o1,CURB)],C3,[0,0,l/40,0,l/40,0.08,0,0.08],[mid[0]-nx*sd*60,mid[1],mid[2]-ny*sd*60]);
        // lateral da laje (viga de borda)
        gbOut(gc,[Q(a,oc,-DECK),Q(b,oc,-DECK),Q(b,oc,CURB+PAR*0.45),Q(a,oc,CURB+PAR*0.45)],C2,[0,0,l/40,0,l/40,(DECK+CURB+PAR*0.45)/40,0,(DECK+CURB+PAR*0.45)/40],[mid[0]-nx*sd*60,mid[1],mid[2]-ny*sd*60]);
        // mureta de concreto + corrimão metálico sobre postes
        obox(gc,a,b,sd*ho,sd*(ho+2),CURB,CURB+PAR*0.45,C2,40);
        obox(gm,a,b,sd*(ho+0.4),sd*(ho+1.6),CURB+PAR+1.6,CURB+PAR+2.8,MET,40);
        obox(gm,a,b,sd*(ho+0.6),sd*(ho+1.4),CURB+PAR*0.75,CURB+PAR*0.75+0.9,MET,40);
      }
      // fundo da laje
      gbOut(gc,[Q(a,ho+2,-DECK),Q(b,ho+2,-DECK),Q(b,-ho-2,-DECK),Q(a,-ho-2,-DECK)],C3,[0,v0,2,v0,2,v1,0,v1],[mid[0],mid[1]+60,mid[2]]);
      // postes do guarda-corpo, pilares e iluminação ao longo do segmento
      for(let s=(Math.ceil(acc/22)*22)-acc;s<l;s+=22){const x=a[0]+dx*s,z=a[1]+dy*s,y=a[2]+(b[2]-a[2])*s/l;
        for(const sd of[1,-1])pillar(gc,x+nx*sd*(ho+1),z+ny*sd*(ho+1),y+CURB,y+CURB+PAR+1.8,1.3,1.3,Math.atan2(dy,dx),POST,40)}
      while(nextPier<acc+l){const s=nextPier-acc,x=a[0]+dx*s,z=a[1]+dy*s,y=a[2]+(b[2]-a[2])*s/l;
        if(nextPier>40&&nextPier<total-40){const gy=groundH(x,z);if(y-DECK-gy>12){
          const ang=Math.atan2(dy,dx);
          pillar(gc,x,z,y-DECK-6,y-DECK,4.5,ho+1,ang,C2,40); // travessa
          for(const sd of[1,-1])pillar(gc,x+nx*sd*hw*0.55,z+ny*sd*hw*0.55,gy-8,y-DECK-6,3.6,3.6,ang,C3,40);}}
        nextPier+=95}
      while(nextLamp<acc+l){const s=nextLamp-acc,x=a[0]+dx*s,z=a[1]+dy*s,y=a[2]+(b[2]-a[2])*s/l,sd=lampSide;
        const px=x+nx*sd*(ho-3),pz=z+ny*sd*(ho-3);
        pillar(gm,px,pz,y+CURB,y+CURB+44,0.9,0.9,0,LMP,40);
        obox(gm,[px,pz,y+CURB+43],[px-nx*sd*9,pz-ny*sd*9,y+CURB+43],-0.5,0.5,0,1.2,LMP,40);
        pillar(gm,px-nx*sd*9,pz-ny*sd*9,y+CURB+40.5,y+CURB+43,2.2,1.4,Math.atan2(dy,dx),GLOW,40);
        LAMPS.push({x:px-nx*sd*9,y:pz-ny*sd*9});
        lampSide=-lampSide;nextLamp+=120}
      acc+=l;
    }
  }
  if(!gc.p.length)return;
  if(!brMats){
    // asfalto da ponte com faixa central amarela e bordas brancas
    const c=document.createElement('canvas');c.width=128;c.height=256;const x=c.getContext('2d');
    const pa=GFX.img.asfalto?x.createPattern(GFX.img.asfalto,'repeat'):null;x.fillStyle=pa||'#3e4147';x.fillRect(0,0,128,256);
    x.fillStyle='#f2c94c';x.fillRect(60,0,4,110);x.fillRect(66,0,4,110);x.fillStyle='rgba(255,255,255,0.85)';x.fillRect(4,0,4,256);x.fillRect(120,0,4,256);
    const at=SRGB(new THREE.CanvasTexture(c));at.wrapS=THREE.ClampToEdgeWrapping;at.wrapT=THREE.RepeatWrapping;at.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    brMats={c:new THREE.MeshLambertMaterial({vertexColors:true,map:gtex('concreto')}),a:new THREE.MeshLambertMaterial({vertexColors:true,map:at,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,depthWrite:true}),
      s:new THREE.MeshLambertMaterial({vertexColors:true,map:gtex('calcada')}),m:new THREE.MeshLambertMaterial({vertexColors:true})};
  }
  for(const[g,m,ord]of[[gc,brMats.c,2],[ga,brMats.a,3],[gs,brMats.s,2],[gm,brMats.m,2]]){if(!g.p.length)continue;const me=new THREE.Mesh(gbGeo(g),m);me.castShadow=m!==brMats.a;me.receiveShadow=m!==brMats.a;me.renderOrder=ord;scene.add(me)}
}
function buildSigns(){
  for(const k in PLACES){
    const P=PLACES[k];if(!P||!P.b||!P.label)continue;const b=P.b;
    const cols={hosp:['#ffffff','#d32f2f'],pol:['#1f3a7a','#ffffff'],bank:['#1f6f5c','#ffe08a'],arsenal:['#7a1f1f','#ffd36b'],paint:['#ff4fa3','#ffffff'],zeca:['#556b2f','#fff'],bene:['#d35400','#fff'],iracema:['#b0462f','#fff'],vargas:['#2b1a1a','#ffd23f'],safe:['#3e6db5','#fff']};
    const cl=cols[k]||['#333','#fff'];
    // ponto da fachada: do centro do prédio na direção da rua
    let fx=b.face?b.face[0]:P.x-b.cx,fy=b.face?b.face[1]:P.y-b.cy;const fl=Math.hypot(fx,fy)||1;fx/=fl;fy/=fl;
    let best=null;const n=b.poly.length;
    for(let i=0;i<n;i++){const a=b.poly[i],c=b.poly[(i+1)%n];const ex=c[0]-a[0],ey=c[1]-a[1];const den=fx*ey-fy*ex;if(Math.abs(den)<1e-6)continue;
      const t=((a[0]-b.cx)*ey-(a[1]-b.cy)*ex)/den,u=((a[0]-b.cx)*fy-(a[1]-b.cy)*fx)/den;if(t>0&&u>=0&&u<=1&&(!best||t<best.t))best={t,len:Math.hypot(ex,ey)}}
    if(!best)continue;
    const w=Math.min(best.len-8,Math.max(70,P.label.length*8.5));if(w<30)continue;
    const t=textSprite(P.label,cl[0],cl[1],512,72,'400 44px Bungee, Rubik, sans-serif');
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*72/512),new THREE.MeshBasicMaterial({map:t}));
    const gx=b.cx+fx*(best.t+1.2),gy=b.cy+fy*(best.t+1.2);m.position.set(gx,groundH(gx,gy)+Math.min(b.h-8,30),gy);m.rotation.y=Math.atan2(fx,fy);
    scene.add(m);signMeshes.push(m);
  }
}

// ---------- decoração instanciada ----------
function buildDecor3D(){for(const o of decor)if(o.type==='lamp')LAMPS.push({x:o.x,y:o.y})}
const TL={mats:null};
function buildLights3D(){
  const geo=new THREE.SphereGeometry(4,12,8); // maior que a caixa (meia largura 3,4), para a luz aparecer nas quatro faces
  TL.mats={
    red:new THREE.MeshBasicMaterial({color:0x8c0200}),
    yellow:new THREE.MeshBasicMaterial({color:0x9a5200}),
    green:new THREE.MeshBasicMaterial({color:0x027a1c}),
    off:new THREE.MeshBasicMaterial({color:0x151515})
  };
  for(const o of RG.tlights||[]){
    const m=new THREE.Mesh(geo,TL.mats.red);
    m.position.set(o.x,groundH(o.x,o.y)+50,o.y);
    m.frustumCulled=false;
    scene.add(m);o.mesh=m;
  }
}
function syncLights(){
  const fx=CAM.fx,fz=CAM.fz;
  for(const o of RG.tlights||[]){
    const m=o.mesh;if(!m)continue;
    const far=Math.abs(o.x-fx)>920||Math.abs(o.y-fz)>920;
    m.visible=!far;if(far)continue;
    const n=RG.nodes[o.node];
    const st=lightColor(n,o.grp);
    m.material=TL.mats[st]||TL.mats.red;
    m.position.y=groundH(o.x,o.y)+(st==='green'?44:st==='yellow'?48:52); // verde embaixo, amarelo no meio, vermelho em cima
  }
}

const LAMPS=[];
const LAMP_PL=[];
const HL={spot:null,glow:null};
let tlGeo=null,hlBall=null,hlMat=null,tlMat=null;
function initNightLights(){
  while(LAMP_PL.length)scene.remove(LAMP_PL.pop());
  if(HL.spot){scene.remove(HL.spot);if(HL.spot.target)scene.remove(HL.spot.target);HL.spot=null}
  if(HL.glow){scene.remove(HL.glow);HL.glow=null}
  for(let i=0;i<3;i++){const p=new THREE.PointLight(0xffd4a0,0,180,2);p.castShadow=false;p.visible=false;scene.add(p);LAMP_PL.push(p)}
  const s=new THREE.SpotLight(0xfff1c4,0,300,0.7,0.88,2);s.castShadow=false;s.visible=false;scene.add(s);scene.add(s.target);HL.spot=s;
  if(!LAMPS.length)return;
  const geo=new THREE.SphereGeometry(3.2,8,6);
  lampBulbMat=new THREE.MeshBasicMaterial({color:0xffe4a8,fog:false,transparent:true,opacity:0.92});
  const im=new THREE.InstancedMesh(geo,lampBulbMat,LAMPS.length);
  const m4=new THREE.Matrix4();
  for(let i=0;i<LAMPS.length;i++){const l=LAMPS[i];m4.makeTranslation(l.x,groundH(l.x,l.y)+47.5,l.y);im.setMatrixAt(i,m4)}
  im.instanceMatrix.needsUpdate=true;im.frustumCulled=false;im.visible=false;scene.add(im);HL.glow=im;
}
function syncNightLights(){
  const n=nightK(),fx=CAM.fx,fz=CAM.fz,s=HL.spot;
  if(HL.glow)HL.glow.visible=n>0.1;
  if(n<0.08){
    for(const p of LAMP_PL){p.intensity=0;p.visible=false}
    if(s)s.visible=false;
    return;
  }
  const best=[-1,-1,-1],bd=[1e15,1e15,1e15];
  for(let i=0;i<LAMPS.length;i++){
    const l=LAMPS[i],d=dist2(l.x,l.y,fx,fz);if(d>560*560)continue;
    if(d<bd[2]){let k=2;while(k>0&&d<bd[k-1]){bd[k]=bd[k-1];best[k]=best[k-1];k--}bd[k]=d;best[k]=i}
  }
  for(let i=0;i<3;i++){
    const p=LAMP_PL[i],j=best[i];
    if(j<0){p.intensity=0;p.visible=false;continue}
    const l=LAMPS[j];p.visible=true;p.intensity=0.55+0.4*n;p.position.set(l.x,groundH(l.x,l.y)+46,l.y);
  }
  const c=G.player.car;
  if(s&&c&&!c.dead&&n>0.12){
    const ca=Math.cos(c.a),sa=Math.sin(c.a),y=(c.zc!==undefined?c.zc:surfH(c.x,c.y))+7,len=c.spec.len;
    s.visible=true;s.intensity=0.85+0.45*n;
    s.position.set(c.x+ca*len*0.38,y,c.y+sa*len*0.38);
    s.target.position.set(c.x+ca*180,y-6,c.y+sa*180);
  }else if(s)s.visible=false;
}

// ---------- modelos de carros ----------
const geoCache=new Map();
function carGeo(type,color,stripe){
  const key=type+color+(stripe||'');let geo=geoCache.get(key);if(geo)return geo;
  const s=CARS[type],L=s.len,W=s.wid,g=GB();
  const body=c3(color),glass=c3('#1d2a3a'),tire=c3('#141414'),dead=color==='#2a2522';
  const wr=4.4,by=2.6;
  const tall=type==='van'||type==='blindado';
  const bh=tall?15:type==='picape'?8.5:type==='esportivo'?6.5:8;
  gbBox(g,-L/2,by,-W/2,L/2,by+bh,W/2,body,{top:cmul(body,1.05),bottom:true});
  if(!dead){gbBox(g,-L/2-0.4,by+bh*0.2,-W/2+2,-L/2,by+bh*0.6,W/2-2,c3('#2a2a2a'));gbBox(g,L/2,by+bh*0.15,-W/2+2,L/2+0.4,by+bh*0.5,W/2-2,c3('#2a2a2a'))}
  const top=by+bh;
  const gl=dead?c3('#111111'):glass;
  if(type==='picape'){
    gbBox(g,-L*0.02,top,-W/2+1.5,L*0.24,top+7,W/2-1.5,gl,{top:body});
    const bd=cmul(body,0.85);gbBox(g,-L/2,top,-W/2,-L*0.05,top+3,-W/2+1.5,bd);gbBox(g,-L/2,top,W/2-1.5,-L*0.05,top+3,W/2,bd);gbBox(g,-L/2,top,-W/2,-L/2+1.5,top+3,W/2,bd);
  }else if(tall){
    gbBox(g,L*0.3,by+bh*0.45,-W/2+0.6,L/2+0.3,top-1,W/2-0.6,gl,{noTop:true});
    gbBox(g,-L/2+3,by+bh*0.5,-W/2-0.3,L*0.25,by+bh*0.78,W/2+0.3,gl,{noTop:true});
  }else{
    const sp=type==='esportivo',ch=sp?5:6.5;
    const x0=sp?-L*0.22:-L*0.27,x1=sp?L*0.12:L*0.16;
    gbBox(g,x0,top,-W/2+2,x1,top+ch,W/2-2,gl,{top:body});
  }
  // rodas
  for(const[wx,wz]of[[L*0.3,-W/2+1.5],[L*0.3,W/2-1.5],[-L*0.3,-W/2+1.5],[-L*0.3,W/2-1.5]])gbCylX(g,wx,wr,wz,wr,3.4,8,tire);
  if(!dead){
    const hl=c3('#fff6cc'),tl=c3('#e01818');
    gbBox(g,L/2,by+bh*0.55,-W/2+1.5,L/2+0.6,by+bh*0.85,-W/2+5.5,hl);gbBox(g,L/2,by+bh*0.55,W/2-5.5,L/2+0.6,by+bh*0.85,W/2-1.5,hl);
    gbBox(g,-L/2-0.6,by+bh*0.55,-W/2+1.5,-L/2,by+bh*0.85,-W/2+5,tl);gbBox(g,-L/2-0.6,by+bh*0.55,W/2-5,-L/2,by+bh*0.85,W/2-1.5,tl);
    if(s.police&&type!=='blindado'){gbBox(g,-L*0.3,by+0.5,-W/2-0.2,L*0.25,by+bh*0.7,W/2+0.2,c3('#1b2f63'),{noTop:true})}
    if(type==='blindado')gbBox(g,-L*0.4,by+bh*0.3,-W/2-0.3,L*0.35,by+bh*0.45,W/2+0.3,c3('#f2c230'),{noTop:true});
    if(s.taxi)gbBox(g,-L*0.08,top+6.5,-4,-L*0.08+5,top+9.5,4,c3('#222222'),{top:c3('#ffffff')});
    if(stripe)gbBox(g,-L/2+1,top+0.05,-2.2,L/2-1,top+0.25,2.2,c3(stripe));
  }
  geo=gbGeo(g);geoCache.set(key,geo);return geo;
}
// ---------- veículos 3D do Meshy ----------
const MODEL_FOR={moto:'moto',compacto:'carro',picape:'picape',policia:'viatura',blindado:'viatura',uno:'uno',hilux:'hilux',sw4:'sw4',gol:'gol',pop:'pop',trator:'trator',unoz:'unoz',seda:'carro',taxi:'carro',van:'hilux',esportivo:'unoz',muscle:'hilux'};
const MODEL_BAR={viatura:[0.08,0.392]};let lbGeoS=null;
const m3dCache={};
function m3dKey(type){const k=MODEL_FOR[type];return (typeof M3D!=='undefined'&&k&&M3D[k])?k:null}
function m3dGeo(k){
  let o=m3dCache['g'+k];if(o)return o;const D=M3D[k],n=D.n;
  const b=s=>{const x=atob(s),a=new Uint8Array(x.length);for(let i=0;i<x.length;i++)a[i]=x.charCodeAt(i);return a};
  const p16=new Int16Array(b(D.pos).buffer),n8=new Int8Array(b(D.nrm).buffer),u16=new Uint16Array(b(D.uv).buffer);
  const P=new Float32Array(n*3),N=new Float32Array(n*3),UV=new Float32Array(n*2);
  for(let i=0;i<n*3;i++){P[i]=p16[i]/30000;N[i]=n8[i]/127}for(let i=0;i<n*2;i++)UV[i]=u16[i]/65535;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(UV,2));
  const ib=b(D.idx);g.setIndex(new THREE.BufferAttribute(D.i32?new Uint32Array(ib.buffer):new Uint16Array(ib.buffer),1));g.computeBoundingSphere();
  return m3dCache['g'+k]=g;
}
function m3dMat(k,dead){
  const key=(dead?'d':'m')+k;let o=m3dCache[key];if(o)return o;
  let t=m3dCache['t'+k];if(!t){t=new THREE.TextureLoader().load(M3D[k].tex);t.flipY=false;t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());m3dCache['t'+k]=t}
  o=new THREE.MeshStandardMaterial({map:t,roughness:dead?1:0.62,metalness:dead?0:0.12,color:dead?0x2e2a27:0xffffff,side:THREE.DoubleSide});
  return m3dCache[key]=o;
}
// ---------- igreja e árvores da praça ----------
function buildProps(){
  if(typeof M3D==='undefined'||!PROPS.length)return;
  const byK={};for(const p of PROPS)(byK[p.k]=byK[p.k]||[]).push(p);
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=new THREE.Vector3(),pos=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
  for(const k in byK){
    if(!M3D[k])continue;const L=byK[k];
    const im=new THREE.InstancedMesh(m3dGeo(k),m3dMat(k,false),L.length);
    L.forEach((p,i)=>{let gy=groundH(p.x,p.y);if(p.poly)for(const c of p.poly)gy=Math.min(gy,groundH(c[0],c[1]));
      pos.set(p.x,gy-0.6,p.y);q.setFromAxisAngle(Y,-p.ang);sc.setScalar(p.len);m4.compose(pos,q,sc);im.setMatrixAt(i,m4)});
    im.instanceMatrix.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;im.frustumCulled=false;
    scene.add(im);
  }
}
let lbGeo=null,lbRed=null,lbBlue=null,lbOff=null;
function makeCarMesh(c){
  const grp=new THREE.Group();
  const mk=m3dKey(c.type);let inner;
  if(mk){
    inner=new THREE.Group();const mesh=new THREE.Mesh(m3dGeo(mk),m3dMat(mk,c.dead));mesh.scale.setScalar(c.spec.len);mesh.receiveShadow=true;inner.add(mesh);
    grp.userData.mh=M3D[mk].dims[1]*c.spec.len;
  }else inner=new THREE.Mesh(carGeo(c.type,c.dead?'#2a2522':c.color,c.dead?null:c.stripe),vcMat);
  // pivô no centro da carroceria: a física gira o carro em torno dele (balanço, capotagem)
  const P=physOf(c),piv=new THREE.Group();piv.rotation.order='ZXY';piv.position.y=P.hh;inner.position.y=-P.hh;
  piv.add(inner);grp.add(piv);grp.userData.inner=inner;grp.userData.piv=piv;
  if(!mk)grp.userData.dispose=()=>inner.geometry.dispose();
  if(c.spec.police&&!c.dead){
    if(!lbGeo){lbGeo=new THREE.BoxGeometry(4,2.4,5.5);lbRed=new THREE.MeshBasicMaterial({color:0xff2020});lbBlue=new THREE.MeshBasicMaterial({color:0x2060ff});lbOff=new THREE.MeshLambertMaterial({color:0x553333})}
    const tall=c.type==='blindado',bar=mk&&MODEL_BAR[mk];
    if(bar&&!lbGeoS)lbGeoS=new THREE.BoxGeometry(3.4,0.9,4.6);
    const y=bar?bar[1]*c.spec.len+0.3:mk?grp.userData.mh-0.6:2.6+(tall?15:8)+(tall?1.2:7.6),x=bar?bar[0]*c.spec.len:-c.spec.len*0.06;
    const a=new THREE.Mesh(bar?lbGeoS:lbGeo,lbOff),b=new THREE.Mesh(bar?lbGeoS:lbGeo,lbOff);
    a.position.set(x,y,-2.6);b.position.set(x,y,2.6);inner.add(a,b);grp.userData.lb=[a,b];if(bar){a.visible=b.visible=false;grp.userData.lbHide=true}
  }
  if(!c.dead){
    if(!hlBall){
      hlBall=new THREE.SphereGeometry(1.65,8,6);tlGeo=new THREE.BoxGeometry(0.9,1.4,2.8);
      hlMat=new THREE.MeshBasicMaterial({color:0xffefc4,fog:false,transparent:true,opacity:0.9});
      tlMat=new THREE.MeshBasicMaterial({color:0xff3824,fog:false,transparent:true,opacity:0.85});
    }
    const L=c.spec.len,W=c.spec.wid,moto=!!c.spec.moto,mh=grp.userData.mh||0;
    const hy=mk?(-mh*0.28):(2.6+(c.type==='van'||c.type==='blindado'?15:c.type==='picape'?8.5:8)*0.58);
    const fx=L*(mk?0.51:0.48),tx=-L*(mk?0.51:0.48),sz=moto?0:W*(mk?0.28:0.34);
    const add=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=false;inner.add(m);return m};
    grp.userData.hl=moto?[add(hlBall,hlMat,fx,hy,0)]:[add(hlBall,hlMat,fx,hy,-sz),add(hlBall,hlMat,fx,hy,sz)];
    grp.userData.tl=moto?[add(tlGeo,tlMat,tx,hy,0)]:[add(tlGeo,tlMat,tx,hy,-sz),add(tlGeo,tlMat,tx,hy,sz)];
    for(const m of grp.userData.hl.concat(grp.userData.tl))m.visible=false;
  }
  return grp;
}
function carKey(c){return c.type+c.color+(c.stripe||'')+(c.dead?'x':'')}

// ---------- modelos de pessoas ----------
const PANTS=['#2b2f3a','#3b4a6b','#5a4a3a','#222222','#6b6f78','#2f3d63','#4a3b2b'];
function pedBodyGeo(p){
  const key='b'+p.shirt+p.skin+p.hair+(p.cap||'')+p.pk;let geo=geoCache.get(key);if(geo)return geo;
  const g=GB(),sh=c3(p.shirt),sk=c3(p.skin),hr=c3(p.hair);
  gbBox(g,-2.3,8,-3.7,2.3,15,3.7,sh);
  if(p.pk==='cop'){gbBox(g,2.3,12,1,2.6,13.5,2.4,c3('#f2c230'));gbBox(g,-2.4,8,-3.8,2.4,9.2,3.8,c3('#111111'))}
  if(p.pk==='player'){gbBox(g,2.3,12,-3,2.45,15,-1.6,sk);gbBox(g,2.3,12,1.6,2.45,15,3,sk)}
  gbBox(g,-1,15,-1,1,16,1,sk);
  gbBox(g,-2.1,16,-2,2.1,20,2,sk);
  gbBox(g,2.1,17.6,-1.2,2.3,18.2,-0.4,c3('#111111'));gbBox(g,2.1,17.6,0.4,2.3,18.2,1.2,c3('#111111'));
  if(p.cap){const cp=c3(p.cap);gbBox(g,-2.3,19.2,-2.2,2.3,21,2.2,cp);gbBox(g,2.3,19.2,-2,4.8,19.7,2,cp)}
  else{gbBox(g,-2.4,18.8,-2.25,1.4,20.8,2.25,hr);gbBox(g,-2.4,15.5,-2.25,-1.6,19,2.25,hr)}
  geo=gbGeo(g);geoCache.set(key,geo);return geo;
}
function limbGeo(kind,color){
  const key=kind+color;let geo=geoCache.get(key);if(geo)return geo;
  const g=GB(),c=c3(color);
  if(kind==='leg'){gbBox(g,-1.2,-8,-1.2,1.2,0,1.2,c,{bottom:true});gbBox(g,-1.3,-8,-1.3,2.4,-6.8,1.3,c3('#1b1b1b'),{bottom:true})}
  else if(kind==='arm'){gbBox(g,-0.95,-7,-0.95,0.95,0,0.95,c,{bottom:true})}
  else if(kind==='gun'){gbBox(g,-0.6,-13,-0.5,0.6,-6.5,0.5,c3('#222222'),{bottom:true})}
  else if(kind==='rifle'){gbBox(g,-0.7,-17,-0.6,0.7,-5,0.6,c3('#262626'),{bottom:true})}
  else if(kind==='rpg'){gbBox(g,-1.4,-16,-1.4,1.4,6,1.4,c3('#3a4a2a'),{bottom:true})}
  geo=gbGeo(g);geoCache.set(key,geo);return geo;
}
function makePedMesh(p){
  if(!p.pants)p.pants=p.pk==='cop'?'#1b2a4a':p.pk==='player'?'#2f3d63':pick(PANTS);
  const grp=new THREE.Group();
  const body=new THREE.Mesh(pedBodyGeo(p),vcMat);grp.add(body);
  const legL=new THREE.Mesh(limbGeo('leg',p.pants),vcMat),legR=new THREE.Mesh(limbGeo('leg',p.pants),vcMat);
  legL.position.set(0,8,-1.7);legR.position.set(0,8,1.7);
  const armCol=p.pk==='cop'?p.shirt:p.skin;
  const armL=new THREE.Mesh(limbGeo('arm',armCol),vcMat),armR=new THREE.Mesh(limbGeo('arm',armCol),vcMat);
  armL.position.set(0,14.6,-4.6);armR.position.set(0,14.6,4.6);
  grp.add(legL,legR,armL,armR);
  grp.userData={legL,legR,armL,armR,gun:null,gunKind:null};
  return grp;
}
function setPedGun(p,m){
  const w=p.weapon&&p.weapon!=='fists'?p.weapon:null;
  const kind=!w?null:w==='rpg'?'rpg':w!=='pistol'?'rifle':'gun';
  if(m.userData.gunKind===kind)return;
  if(m.userData.gun){m.userData.armR.remove(m.userData.gun);m.userData.gun=null}
  if(kind){const gm=new THREE.Mesh(limbGeo(kind,'#000000'),vcMat);m.userData.armR.add(gm);m.userData.gun=gm}
  m.userData.gunKind=kind;
}
function makeHeliMesh(){
  const grp=new THREE.Group(),g=GB();
  const wh=c3('#f5f7fa'),nv=c3('#1d2d5a'),gl=c3('#1b2838');
  gbBox(g,-14,0,-8,16,14,8,wh,{bottom:true,top:nv});gbBox(g,10,3,-7,22,12,7,gl,{bottom:true});
  gbBox(g,-46,6,-2,-14,10,2,nv,{bottom:true});gbBox(g,-50,6,-1,-44,20,1,nv,{bottom:true});
  gbBox(g,-10,-5,-9,12,-4,-8,c3('#333333'),{bottom:true});gbBox(g,-10,-5,8,12,-4,9,c3('#333333'),{bottom:true});
  gbBox(g,-2,14,-2,2,18,2,c3('#333333'));
  const body=new THREE.Mesh(gbGeo(g),vcMat);grp.add(body);
  const rg=new THREE.BoxGeometry(110,0.8,4);const rotor=new THREE.Mesh(rg,new THREE.MeshLambertMaterial({color:0x222222}));
  const r2=new THREE.Mesh(rg,rotor.material);r2.rotation.y=Math.PI/2;rotor.add(r2);rotor.position.y=18.5;grp.add(rotor);
  grp.userData.rotor=rotor;
  const lt=new THREE.Mesh(new THREE.BoxGeometry(3,2,3),new THREE.MeshBasicMaterial({color:0xff2020}));lt.position.set(0,15,0);grp.add(lt);grp.userData.lt=lt;
  return grp;
}

// ---------- capturáveis e marcadores ----------
function makePickupMesh(k){
  // arma ou munição: mostra o modelo da arma
  if((k.type==='weapon'||k.type==='ammo')&&GUN_SCALE[k.weapon]&&typeof GUND!=='undefined')return gunMesh(GUN_LOOK.player[k.weapon][0],k.weapon==='pistol'?4:2.6);
  const g=GB();const col={cash:'#2f9e44',health:'#ffffff',armor:'#1e88e5',weapon:'#222222',ammo:'#333333',shell:'#ffcf33',package:'#a0703a',tape:'#7e57c2'}[k.type]||'#fff';
  const c=c3(col);
  if(k.type==='shell'){gbBox(g,-4,-4,-4,4,4,4,c,{bottom:true});gbBox(g,-2,-2,-5,2,2,5,cmul(c,1.2),{bottom:true})}
  else if(k.type==='tape'){gbBox(g,-7,-4.5,-1.6,7,4.5,1.6,c,{bottom:true});gbBox(g,-4,-1.5,-1.8,4,2,1.8,c3('#fff59d'),{bottom:true})}
  else if(k.type==='cash'){gbBox(g,-6,-1.5,-3.5,6,1.5,3.5,c,{bottom:true});gbBox(g,-2,-1.6,-3.6,2,1.6,3.6,c3('#b2f2bb'),{bottom:true})}
  else if(k.type==='health'){gbBox(g,-5,-5,-5,5,5,5,c,{bottom:true});gbBox(g,-1.5,-3.5,-5.2,1.5,3.5,5.2,c3('#e53935'),{bottom:true});gbBox(g,-3.5,-1.5,-5.2,3.5,1.5,5.2,c3('#e53935'),{bottom:true})}
  else if(k.type==='armor'){gbBox(g,-5,-6,-2,5,6,2,c,{bottom:true});gbBox(g,-3,-4,-2.2,3,4,2.2,c3('#bbdefb'),{bottom:true})}
  else if(k.type==='package'){gbBox(g,-7,-7,-7,7,7,7,c,{bottom:true});gbBox(g,-7.2,-1.5,-7.2,7.2,1.5,7.2,c3('#d8b27a'),{bottom:true})}
  else{gbBox(g,-8,-2.5,-2,8,2.5,2,c,{bottom:true});gbBox(g,-8.2,-2.6,-0.6,8.2,2.6,0.6,c3('#ffd36b'),{bottom:true})}
  const m=new THREE.Mesh(gbGeo(g),vcMat);
  return m;
}
const MK=[];const letterTex={};
function initMarkers(){
  const cg=new THREE.CylinderGeometry(1,1,1,28,1,true);cg.translate(0,0.5,0);
  const rg=new THREE.RingGeometry(0.82,1,32);rg.rotateX(-Math.PI/2);
  for(let k=0;k<16;k++){
    const mat=new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.32,depthWrite:false,side:THREE.DoubleSide,fog:false});
    const cyl=new THREE.Mesh(cg,mat);
    const ring=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:0xffd23f,transparent:true,opacity:0.85,depthWrite:false,side:THREE.DoubleSide}));
    const spr=new THREE.Sprite(new THREE.SpriteMaterial({depthTest:false,fog:false}));spr.renderOrder=5;
    cyl.renderOrder=2;ring.renderOrder=2;
    scene.add(cyl,ring,spr);cyl.visible=ring.visible=spr.visible=false;
    MK.push({cyl,ring,spr});
  }
}
function letterSprite(l,color){
  const key=l+color;if(letterTex[key])return letterTex[key];
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  g.fillStyle='#000';g.globalAlpha=0.35;g.beginPath();g.arc(33,35,28,0,TAU);g.fill();g.globalAlpha=1;
  g.fillStyle=color;g.beginPath();g.arc(32,32,27,0,TAU);g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke();
  g.fillStyle='#111';g.font='400 30px Bungee, Rubik, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(l,32,35);
  const t=SRGB(new THREE.CanvasTexture(c));letterTex[key]=t;return t;
}

// ---------- sol: a área de sombra acompanha o que a câmera vê ----------
// Área menor = sombra mais nítida; a posição anda em passos de 1 texel para a borda não tremer.
const SUN={half:470,ahead:200,d:null,x:null,y:null,c:null};
function aimSun(fy){
  if(!SUN.d){SUN.d=new THREE.Vector3();SUN.x=new THREE.Vector3();SUN.y=new THREE.Vector3();SUN.c=new THREE.Vector3()}
  const z=SKY.light;SUN.d.copy(z).multiplyScalar(2000);SUN.x.set(0,1,0).cross(z).normalize();SUN.y.copy(z).cross(SUN.x);
  const c=SUN.c.set(CAM.fx+Math.cos(CAM.yaw)*SUN.ahead,fy,CAM.fz+Math.sin(CAM.yaw)*SUN.ahead),tx=SUN.half*2/sun.shadow.mapSize.x;
  const a=c.dot(SUN.x),b=c.dot(SUN.y);
  c.addScaledVector(SUN.x,Math.round(a/tx)*tx-a).addScaledVector(SUN.y,Math.round(b/tx)*tx-b);
  sun.target.position.copy(c);sun.position.copy(c).add(SUN.d);
}
// ---------- câmera / visibilidade ----------
function inView(x,y,m){
  const dx=x-CAM.px,dy=y-CAM.pz,d=Math.hypot(dx,dy);
  if(d<200+(m||0))return true;if(d>1150)return false;
  const a=Math.atan2(dy,dx);return Math.abs(angDiff(a,CAM.yaw))<1.05;
}
function viewHalf(){return[600,600]}
function updateCamera3(dt){
  const pl=G.player,f=pl.car||pl;
  CAM.lookT-=dt;
  let dist,height,look,fov;
  const aspect=VW/VH,baseF=aspect<1?70:54;
  if(pl.car){
    const c=pl.car,sp=c.speed;
    if(CAM.lookT<=0){const tgt=c.vf<-30?c.a:c.a;CAM.yaw+=angDiff(tgt,CAM.yaw)*(1-Math.exp(-dt*3.2))}
    dist=88+Math.min(40,sp*0.06);height=34+Math.min(10,sp*0.015);look=14;fov=baseF+Math.min(14,sp*0.022);
    CAM.pitch+=(0.24-CAM.pitch)*(1-Math.exp(-dt*(CAM.lookT>0?0:1.5)));
  }else{
    dist=56;height=24;look=15;fov=baseF*(pl.weapon==='sniper'&&pl.aimT>-1.2?0.6:1); // luneta: aproxima ao atirar
  }
  if(aspect<1){dist*=1.45;height*=1.5}
  CAM.fov+=(fov-CAM.fov)*(1-Math.exp(-dt*3));
  const fx=f.x,fz=f.y,fy=(pl.car?12:16)+(pl.car&&pl.car.zc!==undefined?Math.max(surfH(fx,fz),pl.car.zc-physOf(pl.car).hh):surfH(fx,fz));
  const cy=Math.cos(CAM.yaw),sy=Math.sin(CAM.yaw);
  const hd=dist*Math.cos(CAM.pitch)*1.05,vd=height*0.3+dist*Math.sin(CAM.pitch)*1.25;
  // colisão da câmera com prédios
  let dd=hd;
  for(let t=10;t<=hd;t+=8){if(tileAt(fx-cy*t,fz-sy*t)===TB){dd=Math.max(14,t-10);break}}
  const tx=fx-cy*dd,tz=fz-sy*dd;let ty=fy+vd*(dd/hd)+4;
  for(let t=0.25;t<=1.01;t+=0.25){const gx=lerp(fx,tx,t),gz=lerp(fz,tz,t);ty=Math.max(ty,groundH(gx,gz)+10+t*6)}
  const k=1-Math.exp(-dt*(pl.car?9:12));
  if(!CAM.init){CAM.px=tx;CAM.py=ty;CAM.pz=tz;CAM.init=true}
  CAM.px+=(tx-CAM.px)*k;CAM.py+=(ty-CAM.py)*k;CAM.pz+=(tz-CAM.pz)*k;
  CAM.fx=fx;CAM.fz=fz;
  const sh=G.cam.shake*0.6;
  camera.position.set(CAM.px+(Math.random()-0.5)*sh,CAM.py+(Math.random()-0.5)*sh,CAM.pz+(Math.random()-0.5)*sh);
  camera.lookAt(fx+cy*look,fy+2,fz+sy*look);
  if(Math.abs(camera.fov-CAM.fov)>0.1){camera.fov=CAM.fov;camera.updateProjectionMatrix()}
  G.cam.x=fx;G.cam.y=fz;
  G.cam.shake*=Math.exp(-dt*9);if(G.cam.shake<0.15)G.cam.shake=0;
}
const _pv=typeof THREE!=='undefined'?new THREE.Vector3():null;
function proj(x,h,y){
  _pv.set(x,h+surfH(x,y),y).project(camera);
  return{x:(_pv.x+1)/2*VW,y:(1-_pv.y)/2*VH,ok:_pv.z<1&&_pv.z>-1};
}

// ---------- ambiente (dia/noite) ----------
let envT=0;
function updateEnv(dt){
  envT-=dt;if(envT>0)return;envT=0.5;
  const n=nightK(),h=G.time/60;
  updateSky(h,n);
  const g=SKY.gold,hor=new THREE.Color().copy(SKY.fogB).lerp(SKY.fogA,0.6).convertLinearToSRGB();
  if(waterMesh){const u=waterMesh.material.uniforms;u.sky.value.copy(hor);u.fogC.value.copy(hor);u.night.value=n;u.sunD.value.copy(SKY.dir);u.sunC.value.setRGB(1,lerp(0.93,0.62,g),lerp(0.78,0.3,g)).multiplyScalar((1-n)*clamp(SKY.dir.y*12+0.6,0,1))}
  hemi.intensity=lerp(lerp(0.5,0.62,g),0.3,n);sun.intensity=lerp(lerp(1.0,1.45,g),0.03,n*(1-g*0.4));
  if(Q.shadows)sun.castShadow=n<0.85;
  hemi.color.setRGB(lerp(lerp(0.92,1.0,g),0.55,n),lerp(lerp(0.96,0.8,g),0.62,n),lerp(1,0.84,g*(1-n)));
  hemi.groundColor.setHex(0x6b7a55);
  sun.color.setRGB(1,lerp(0.94,0.66,g),lerp(0.82,0.38,g));
  renderer.toneMappingExposure=1.0;
  oceanMesh.material.color.setRGB(lerp(0.54,0.12,n),lerp(0.6,0.14,n),lerp(0.29,0.1,n)).convertSRGBToLinear();
  bldMat.emissiveIntensity=n*0.72;
  scene.fog.near=lerp(700,620,n);scene.fog.far=lerp(1750,1680,n);
  if(POST.bloom){
    POST.bloom.intensity=lerp(0.48,0.78,n);
    if(POST.bloom.luminanceMaterial)POST.bloom.luminanceMaterial.threshold=lerp(0.78,0.48,n);
  }
  if(POST.vignette){POST.vignette.darkness=lerp(0.3,0.22,n);POST.vignette.offset=lerp(0.4,0.36,n)}
}

// ---------- sincronização por quadro ----------
function syncEntities(dt){
  frameId++;
  const fx=CAM.fx,fz=CAM.fz;
  for(const c of G.cars){
    const d2=dist2(c.x,c.y,fx,fz);
    c._seen=frameId;
    if(d2>1250*1250){if(c._m)c._m.visible=false;continue}
    const key=carKey(c);
    if(!c._m||c._mk!==key){if(c._m){scene.remove(c._m);if(c._m.userData.dispose)c._m.userData.dispose()}c._m=makeCarMesh(c);c._mk=key;c._m.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(c._m);meshOwners.add(c)}
    const m=c._m;m.visible=true;
    const P=physOf(c),piv=m.userData.piv;
    const baseY=c.zc!==undefined?c.zc-P.hh:surfH(c.x,c.y);
    m.position.set(c.x,baseY,c.y);m.rotation.y=-c.a;
    if(c.spec.moto){
      // inclinação física da moto: tan(ângulo) = aceleração lateral / gravidade
      const lt=c.down?1.35:(c.driver||Math.abs(c.speed)>5)?clamp(Math.atan((c.aLat||0)/PH.G),-0.75,0.75):0.14;
      c._lean=lerp(c._lean||0,lt,c.down?0.2:0.18);piv.rotation.set(c._lean,0,c.th||0);
    }else piv.rotation.set(c.ph||0,0,c.th||0);
    if(m.userData.lb){const on=((G.clock*6)|0)%2===0;m.userData.lb[0].material=c.siren?(on?lbRed:lbOff):lbOff;m.userData.lb[1].material=c.siren?(!on?lbBlue:lbOff):lbOff;if(m.userData.lbHide){m.userData.lb[0].visible=c.siren&&on;m.userData.lb[1].visible=c.siren&&!on}}
    if(m.userData.hl){const on=nightK()>0.18&&!c.dead&&!!c.driver;for(const h of m.userData.hl)h.visible=on;for(const t of m.userData.tl||[])t.visible=on}
  }
  for(const p of G.peds){
    p._seen=frameId;
    const d2=dist2(p.x,p.y,fx,fz);
    const ride=!!(p.car&&p.car.spec.moto&&p.car._m&&p.car._m.visible&&d2<520*520);
    if((p.car&&!ride)||d2>520*520){if(p._m)p._m.visible=false;continue}
    if(!p._m){p._m=makeCharMesh(p);scene.add(p._m);meshOwners.add(p)}
    const m=p._m,S=m.userData.ch;m.visible=true;
    if(ride){
      const inner=p.car._m.userData.inner,s=p.car.spec,len=s.len;
      if(m.parent!==inner)inner.add(m);
      m.position.set((s.seatX||-0.14)*len,(s.seat||0.455)*len+0.5-S.hipH,0);m.rotation.set(0,0,0);
    }else{
      if(m.parent!==scene)scene.add(m);
      m.position.set(p.x,surfH(p.x,p.y),p.y);m.rotation.set(0,-p.a,0);
    }
    S.riding=ride;S.mesh.castShadow=d2<360*360;
    const vis=inView(p.x,p.y,40);
    updateChar(p,S,dt,(vis&&d2<260*260)?0:vis?1:3);
    placeCharGun(p,S,dt);
  }
  for(const k of G.pickups){
    k._seen=frameId;
    if(k.cd>0||dist2(k.x,k.y,fx,fz)>650*650){if(k._m)k._m.visible=false;continue}
    if(!k._m){k._m=makePickupMesh(k);scene.add(k._m);meshOwners.add(k)}
    k._m.visible=true;k._m.position.set(k.x,surfH(k.x,k.y)+10+Math.sin(k.t*3)*2.5,k.y);k._m.rotation.y=k.t*2;
  }
  for(const e of meshOwners){if(e._seen!==frameId){if(e._m.parent)e._m.parent.remove(e._m);if(e._m.userData.dispose)e._m.userData.dispose();e._m=null;meshOwners.delete(e)}}
  // helicóptero
  if(G.heli){
    if(!G.heli._m){G.heli._m=makeHeliMesh();scene.add(G.heli._m)}
    const h=G.heli,m=h._m;h._gy=h._gy===undefined?surfH(h.x,h.y):lerp(h._gy,surfH(h.x,h.y),0.03);m.position.set(h.x,h._gy+150,h.y);m.rotation.y=-h.a;m.rotation.z=clamp(-Math.hypot(h.vx,h.vy)*0.0006,-0.2,0);
    m.userData.rotor.rotation.y=h.rot;m.userData.lt.visible=((G.clock*4)|0)%2===0;
  }
  if(syncEntities.heli&&syncEntities.heli!==G.heli&&syncEntities.heli._m){scene.remove(syncEntities.heli._m);syncEntities.heli._m=null}
  syncEntities.heli=G.heli;
}
function syncMarkers(){
  const tg=currentTarget();const list=activeMarkers().concat(serviceMarkers()).sort((a,b)=>(a===tg?-1e12:dist2(a.x,a.y,CAM.px,CAM.pz))-(b===tg?-1e12:dist2(b.x,b.y,CAM.px,CAM.pz)));
  const t=G.clock;
  for(let i=0;i<MK.length;i++){
    const o=MK[i],m=list[i];
    if(!m){o.cyl.visible=o.ring.visible=o.spr.visible=false;continue}
    const r=m.r||32,tall=m.key?40:(m.mission||m===currentTarget()?130:90);
    const dc=dist(CAM.px,CAM.pz,m.x,m.y);
    o.cyl.visible=dc>r*1.3;o.ring.visible=true;
    const gy=surfH(m.x,m.y);o.cyl.position.set(m.x,gy+0.5,m.y);o.cyl.scale.set(r*0.85,tall,r*0.85);
    o.cyl.material.color.set(m.color);o.cyl.material.opacity=0.22+0.08*Math.sin(t*4);
    o.ring.position.set(m.x,gy+1,m.y);o.ring.scale.setScalar(r*(0.92+0.08*Math.sin(t*4)));o.ring.material.color.set(m.color);
    if(m.letter&&dc>110){o.spr.visible=true;o.spr.material.map=letterSprite(m.letter,m.color);o.spr.material.needsUpdate=true;o.spr.position.set(m.x,gy+(m.key?32:tall+16)+Math.sin(t*3)*3,m.y);const ss=clamp(dc*0.045,14,40);o.spr.scale.set(ss,ss,1)}
    else o.spr.visible=false;
  }
}
function syncOverlays(){
  // sombras e decalques
  qbBegin(ovMesh,0.6);
  const fx=CAM.fx,fz=CAM.fz;
  for(const d of G.decals){
    if(Math.abs(d.x-fx)>900||Math.abs(d.y-fz)>900)continue;
    const fade=Math.min(1,d.life/4);
    if(d.type==='skid'){const dx=d.x2-d.x,dy=d.y2-d.y,l=Math.hypot(dx,dy)||1;qbQuad((d.x+d.x2)/2,(d.y+d.y2)/2,dx/2,dy/2,-dy/l*1.8,dx/l*1.8,[0.05,0.05,0.05],true)}
    else if(d.type==='blood'){const r=d.r*fade;qbQuad(d.x,d.y,r,0,0,r*0.75,[0.42,0.02,0.04])}
    else if(d.type==='scorch'){const r=d.r*1.4*fade;qbQuad(d.x,d.y,r,0,0,r,[0.02,0.02,0.02])}
  }
  if(!renderer.shadowMap.enabled||nightK()>0.8)for(const c of G.cars){
    if(!c._m||!c._m.visible)continue;const ca=Math.cos(c.a),sa=Math.sin(c.a),hl=c.spec.len/2+4,hw=c.spec.wid/2+4;
    qbQuad(c.x+3,c.y+3,ca*hl,sa*hl,-sa*hw,ca*hw,[0,0,0],false);
  }
  if(!renderer.shadowMap.enabled||nightK()>0.8)for(const p of G.peds){if(!p._m||!p._m.visible||!p.alive)continue;qbQuad(p.x+1.5,p.y+1.5,8,0,0,8,[0,0,0])}
  qbEnd();
  // luzes noturnas
  const n=nightK();
  qbBegin(lightMesh,0.8);
  if(n>0.02){
    const w=[0.48*n,0.4*n,0.22*n];
    for(const l of LAMPS){if(Math.abs(l.x-fx)>850||Math.abs(l.y-fz)>850)continue;qbQuad(l.x,l.y,108,0,0,108,w)}
    for(const o of RG.tlights||[]){
      if(Math.abs(o.x-fx)>700||Math.abs(o.y-fz)>700)continue;
      const st=lightColor(RG.nodes[o.node],o.grp);
      const col=st==='green'?[0.08*n,0.45*n,0.14*n]:st==='yellow'?[0.48*n,0.36*n,0.05*n]:[0.48*n,0.06*n,0.05*n];
      qbQuad(o.x,o.y,28,0,0,28,col);
    }
    const beam=[0.52*n,0.46*n,0.3*n],wash=[0.22*n,0.2*n,0.14*n];
    for(const c of G.cars){
      if(!c._m||!c._m.visible||c.dead||!c.driver)continue;
      const ca=Math.cos(c.a),sa=Math.sin(c.a),pl=c.driver&&c.driver.pk==='player';
      const len=pl?108:72,wid=pl?24:16,off=c.spec.len/2+(pl?42:32);
      qbQuad(c.x+ca*off,c.y+sa*off,ca*len,sa*len,-sa*wid,ca*wid,beam);
      qbQuad(c.x+ca*(off+len*0.15),c.y+sa*(off+len*0.15),ca*len*0.55,sa*len*0.55,-sa*wid*1.7,ca*wid*1.7,wash);
      if(c.siren){const on=((G.clock*6)|0)%2===0;qbQuad(c.x,c.y,55,0,0,55,on?[0.7*n,0.05,0.05]:[0.05,0.12,0.8*n])}
    }
    if(G.heli){const pl=G.player.car||G.player;qbQuad(lerp(G.heli.x,pl.x,0.85),lerp(G.heli.y,pl.y,0.85),75,0,0,75,[0.7*n,0.7*n,0.65*n])}
  }
  for(const p of G.parts)if(p.type==='flash'&&p.size>30){const a=p.life/p.max;qbQuad(p.x,p.y,p.size*2,0,0,p.size*2,[a,a*0.6,a*0.25])}
  qbEnd();
}
function syncBullets(){
  const arr=bulletLines.geometry.attributes.position.array;let k=0;
  for(const b of G.bullets){
    if(b.rocket||k>=399)continue;
    const gy=surfH(b.x,b.y)+12;arr[k*6]=b.x;arr[k*6+1]=gy;arr[k*6+2]=b.y;arr[k*6+3]=b.x-b.vx*0.022;arr[k*6+4]=gy;arr[k*6+5]=b.y-b.vy*0.022;k++;
  }
  bulletLines.geometry.setDrawRange(0,k*2);bulletLines.geometry.attributes.position.needsUpdate=true;
}
function syncParticles(){
  const fill=(pts,filter)=>{
    const g=pts.geometry,P=g.attributes.position.array,C=g.attributes.pcol.array,S=g.attributes.psize.array;let k=0;
    for(const p of G.parts){
      if(k>=pts.userData.N)break;if(!filter(p))continue;
      const a=p.life/p.max;const c=c3s(p.colorHex||'#ffffff');
      P[k*3]=p.x;P[k*3+1]=(p.h||8)+surfH(p.x,p.y);P[k*3+2]=p.y;
      let size=p.size*2.2,al=a;
      if(p.type==='smoke'){size=p.size*(3.2-a*1.4);al=a*(p.alpha||0.55)}
      else if(p.type==='dust'){size=p.size*(2.6-a*1.4);al=a*p.alpha}
      else if(p.type==='fire'){size=p.size*(1+a)*1.4;al=Math.min(1,a*1.5)}
      else if(p.type==='flash'){size=p.size*2.6*(1.2-a*0.4);al=a}
      else if(p.type==='spark'){size=Math.max(2.5,p.size*1.6);al=a}
      else if(p.type==='debris'){size=p.size*1.6;al=Math.min(1,a*2)}
      C[k*4]=c.r;C[k*4+1]=c.g;C[k*4+2]=c.b;C[k*4+3]=al;S[k]=size;k++;
    }
    for(const b of G.bullets)if(b.rocket&&k<pts.userData.N&&filter({type:'rocket'})){P[k*3]=b.x;P[k*3+1]=12+surfH(b.x,b.y);P[k*3+2]=b.y;C.set([1,0.8,0.4,1],k*4);S[k]=9;k++}
    g.setDrawRange(0,k);g.attributes.position.needsUpdate=true;g.attributes.pcol.needsUpdate=true;g.attributes.psize.needsUpdate=true;
  };
  fill(ptsAdd,p=>p.type==='fire'||p.type==='flash'||p.type==='spark'||p.type==='rocket');
  fill(ptsNorm,p=>p.type==='smoke'||p.type==='dust'||p.type==='debris'||p.type==='dot');
  const sc=(VH*DPR)/(2*Math.tan(camera.fov*Math.PI/360));
  ptsAdd.material.uniforms.scale.value=sc;ptsNorm.material.uniforms.scale.value=sc;
  const mp=Math.min(VH*DPR*0.22,240);ptsAdd.material.uniforms.maxp.value=mp;ptsNorm.material.uniforms.maxp.value=mp;
}
function updateParticles(dt){
  for(let i=G.parts.length-1;i>=0;i--){
    const p=G.parts[i];p.life-=dt;if(p.life<=0){G.parts.splice(i,1);continue}
    p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.type==='text'){p.h+=18*dt;continue}
    p.h+=p.vh*dt;
    if(p.grav){p.vh-=420*dt;if(p.h<1){p.h=1;p.vh*=-0.3;p.vx*=0.6;p.vy*=0.6}}
    const f=p.type==='smoke'?1.0:3;p.vx*=Math.exp(-f*dt);p.vy*=Math.exp(-f*dt);
    if(p.type==='smoke'||p.type==='fire')p.vh*=Math.exp(-0.6*dt);
  }
  for(let i=G.decals.length-1;i>=0;i--){const d=G.decals[i];d.life-=dt;if(d.life<=0)G.decals.splice(i,1)}
}
function render3D(dt){
  if(!renderer)return;
  updateCamera3(dt);
  updateEnv(dt);
  ensureChunks(false);groundPump();
  skyMesh.position.copy(camera.position);
  const fy=surfH(CAM.fx,CAM.fz);
  aimSun(fy);
  if(waterMesh){const u=waterMesh.material.uniforms;u.t.value=G.clock;u.camPos.value.copy(camera.position)}
  SKY.u.t.value=G.clock;skyFog(CAM.yaw);
  updateTrees3D(dt);updateGrass(dt);
  syncEntities(dt);syncLights();syncNightLights();syncMarkers();syncOverlays();syncBullets();syncParticles();
  renderFrame();
}

// ================== GRÁFICOS EXTRAS ==================
// Texturas: Poly Haven (CC0). Efeitos: biblioteca "postprocessing" (pmndrs, MIT) v6.22.5.
const GFX={img:{},ready:false};
let roofMat=null,flatMat=null,brMats=null;
function loadGfx(){
  if(typeof TEXD==='undefined')return Promise.resolve();
  return Promise.all(Object.keys(TEXD).filter(k=>typeof TEXD[k]==='string').map(k=>new Promise(res=>{const im=new Image();im.onload=()=>{GFX.img[k]=k==='terra'?softSoil(im):im;res()};im.onerror=()=>res();im.src=TEXD[k]}))).then(()=>{GFX.ready=true});
}
// terra laterítica menos saturada (vermelho puro parecia tapete)
function softSoil(im){
  try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
    const d=x.getImageData(0,0,c.width,c.height),a=d.data;
    for(let i=0;i<a.length;i+=4){const l=a[i]*0.3+a[i+1]*0.59+a[i+2]*0.11;
      a[i]=l+(a[i]-l)*0.5+6;a[i+1]=l+(a[i+1]-l)*0.5+2;a[i+2]=l+(a[i+2]-l)*0.5-4}
    x.putImageData(d,0,0);return c}catch(e){return im}
}
function gtex(k,rep){
  const im=GFX.img[k];if(!im)return null;
  const t=new THREE.Texture(im);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;
  t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.needsUpdate=true;return t;
}

// ---------- árvores (foto do modelo 3D do jogador em planos cruzados) ----------
// perto: projetam sombra; longe: sem sombra. Cada árvore custa 6 triângulos.
const TR3={on:false,list:[],t:9,fx:1e9,fz:1e9,near:null,far:null,NEAR:400,FAR:7000,R0:420,R1:1750};
function initTrees3D(){
  if(typeof TEXD==='undefined'||!TEXD.bbArvore||!GFX.img.bbArvore)return;
  for(const o of decor)if(o.type==='tree')TR3.list.push(o);
  const N=TR3.list.length;if(!N)return;
  TR3.on=true;
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sv=new THREE.Vector3(),p=new THREE.Vector3(),Y=new THREE.Vector3(0,1,0);
  TR3.mat=new Float32Array(N*16);
  const meta=TEXD.bbArvoreMeta;
  TR3.list.forEach((o,i)=>{const r=hash2(Math.round(o.x),Math.round(o.y)),len=o.s*2.6*(0.85+r*0.3);
    p.set(o.x,groundH(o.x,o.y)-0.6,o.y);q.setFromAxisAngle(Y,r*TAU);sv.setScalar(len);m4.compose(p,q,sv);m4.toArray(TR3.mat,i*16)});
  // 3 planos verticais a 60° (estrela), base no chão, tamanho 1 = largura da copa
  const hf=0.5,y0=meta.y0,y1=meta.y1,P=[],U=[],Nn=[],I=[];
  for(let k=0;k<3;k++){const a=k*Math.PI/3,ax=Math.cos(a)*hf*meta.w,az=Math.sin(a)*hf*meta.w,b=P.length/3;
    P.push(-ax,y0,-az, ax,y0,az, ax,y1,az, -ax,y1,-az);const u0=k===0?0:0.5;U.push(u0,0,u0+0.5,0,u0+0.5,1,u0,1);
    const nx=-Math.sin(a)*0.35,nz=Math.cos(a)*0.35;for(let v=0;v<4;v++)Nn.push(nx,0.94,nz);I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setIndex(I);
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,0.5,0),1.2);
  const tex=gtex('bbArvore');tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;tex.flipY=true;tex.needsUpdate=true;
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:0.5,side:THREE.DoubleSide});
  // os dois lados do plano recebem a mesma luz (senão o verso da copa fica preto/roxo)
  mat.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront')};
  const dmat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:tex,alphaTest:0.5,side:THREE.DoubleSide});
  const near=new THREE.InstancedMesh(g,mat,TR3.NEAR);near.castShadow=true;near.receiveShadow=false;near.customDepthMaterial=dmat;near.frustumCulled=false;near.count=0;scene.add(near);TR3.near=near;
  const far=new THREE.InstancedMesh(g,mat,TR3.FAR);far.frustumCulled=false;far.count=0;scene.add(far);TR3.far=far;
}
function updateTrees3D(dt){
  if(!TR3.on)return;TR3.t+=dt;
  const fx=CAM.fx,fz=CAM.fz;
  if(TR3.t<0.4&&Math.hypot(fx-TR3.fx,fz-TR3.fz)<40)return;
  TR3.t=0;TR3.fx=fx;TR3.fz=fz;
  const L=TR3.list,R0=TR3.R0*TR3.R0,R1=TR3.R1*TR3.R1;
  const fa=TR3.far.instanceMatrix.array,na=TR3.near.instanceMatrix.array,M=TR3.mat;let nf=0,nn=0;
  for(let i=0;i<L.length;i++){const o=L[i],dx=o.x-fx,dz=o.y-fz,d=dx*dx+dz*dz;
    if(d<R0&&nn<TR3.NEAR){na.set(M.subarray(i*16,i*16+16),nn*16);nn++}
    else if(d<R1&&nf<TR3.FAR){fa.set(M.subarray(i*16,i*16+16),nf*16);nf++}}
  TR3.near.count=nn;TR3.far.count=nf;TR3.near.instanceMatrix.needsUpdate=true;TR3.far.instanceMatrix.needsUpdate=true;
}

// ---------- pós-processamento ----------
let composer=null;
const POST={on:false};
function postAvailable(){return typeof POSTPROCESSING!=='undefined'&&renderer&&renderer.capabilities.isWebGL2}
function initPost(){
  disposePost();
  if(!Q.post||!postAvailable())return;
  try{
    const P=POSTPROCESSING;
    composer=new P.EffectComposer(renderer,{frameBufferType:THREE.HalfFloatType,multisampling:Q.msaa});
    composer.addPass(new P.RenderPass(scene,camera));
    const bloom=new P.BloomEffect({luminanceThreshold:0.78,luminanceSmoothing:0.22,intensity:0.48,kernelSize:P.KernelSize.MEDIUM});
    bloom.resolution.height=360;
    // contraste suave: não mexe nos tons escuros, que ficariam negativos e trocariam de cor à noite
    const contrast=new P.Effect('SoftContrast','void mainImage(const in vec4 i,const in vec2 uv,out vec4 o){vec3 c=max(i.rgb,vec3(0.0));float l=dot(c,vec3(0.2126,0.7152,0.0722));o=vec4(max(c*1.06-0.028*smoothstep(0.02,0.14,l),vec3(0.0)),i.a);}');
    const vignette=new P.VignetteEffect({offset:0.4,darkness:0.3});
    const fx=[bloom,new P.HueSaturationEffect({saturation:0.08}),contrast,new P.ToneMappingEffect({mode:P.ToneMappingMode.ACES_FILMIC}),vignette];
    composer.addPass(new P.EffectPass(camera,...fx));
    composer.setSize(cv.width,cv.height,false);
    POST.on=true;POST.bloom=bloom;POST.vignette=vignette;setLinOut(1);
  }catch(e){console.warn('pos-processamento desligado',e);disposePost()}
}
function disposePost(){if(composer){try{composer.dispose()}catch(e){}composer=null}POST.on=false;POST.bloom=null;POST.vignette=null;setLinOut(0)}
// shaders próprios escrevem cor em sRGB; com pós-processamento o alvo é linear
const LIN_MATS=[];
function setLinOut(v){for(const m of LIN_MATS)if(m.uniforms&&m.uniforms.linOut)m.uniforms.linOut.value=v}
function renderFrame(){
  if(composer&&POST.on){composer.render()}else renderer.render(scene,camera);
}
// níveis de gráfico: 2 = premium (efeitos + sombras), 1 = alto (sombras), 0 = leve
function gfxLevel(){return Q.post?2:Q.shadows?1:0}
function applyGfxLevel(l){
  Q.post=l>=2;Q.shadows=l>=1;
  renderer.shadowMap.enabled=Q.shadows;sun.castShadow=Q.shadows;
  scene.traverse(o=>{if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>m.needsUpdate=true)}});
  if(Q.post)initPost();else disposePost();
}
function gfxLabel(){return['Gráficos: leve','Gráficos: alto (sombras)','Gráficos: premium (efeitos)'][gfxLevel()]}
