// ================== MUNDO (Mirador, MA — ruas do OpenStreetMap) ==================
// escala: 10 unidades = 1 metro
// T, TG…TF, hash2 e offsetLine vêm de src/ground/draw.js (usados também pelo worker do chão)
let MW=0,MH=0,WW=0,WH=0;
let tiles=null,rkind=null,urbanGrid=null;
const buildings=[];
const decor=[];
const PROPS=[];let PLAZA=null; // modelos 3D fixos (igreja, árvores da praça)
const PLACES={};
const DX=[1,0,-1,0],DY=[0,1,0,-1];
const isSolid=t=>t===TB||t===TW||t===TF;
const isWalk=t=>t===TS||t===TPL||t===TP||t===TSA||t===TG;
function tileAt(x,y){const tx=Math.floor(x/T),ty=Math.floor(y/T);if(tx<0||ty<0||tx>=MW||ty>=MH)return TF;return tiles[ty*MW+tx]}
function tget(tx,ty){if(tx<0||ty<0||tx>=MW||ty>=MH)return TF;return tiles[ty*MW+tx]}
function solidAt(x,y){return isSolid(tileAt(x,y))}
const RW=[128,118,108,94,86,78,72]; // largura das vias por classe (todas cabem via dupla)
const RG={nodes:[],edges:[],grid:new Map(),GC:400,center:{x:0,y:0}};

// ---------- grafo viário ----------
function buildGraph(){
  const D=OSMD;
  for(let i=0;i<D.nodes.length;i+=2)RG.nodes.push({x:D.nodes[i],y:D.nodes[i+1],adj:[],main:false});
  for(const e of D.edges){
    const[a,b,c,s,o,n,mid,main]=e;
    const pts=[[RG.nodes[a].x,RG.nodes[a].y]];for(let k=0;k<mid.length;k+=2)pts.push([mid[k],mid[k+1]]);pts.push([RG.nodes[b].x,RG.nodes[b].y]);
    let len=0;const cum=[0];for(let k=1;k<pts.length;k++){len+=dist(pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1]);cum.push(len)}
    const w=RW[c],hw=w/2;
    const ed={a,b,c,s,o:false,name:n>=0?D.names[n]:'',main:!!main,pts,cum,len,w,hw,idx:RG.edges.length};
    const lo=hw*0.46;
    ed.lf=offsetLine(pts,lo);
    ed.lb=offsetLine(pts.slice().reverse(),lo);
    RG.edges.push(ed);
    if(main){RG.nodes[a].adj.push(ed.idx);RG.nodes[b].adj.push(ed.idx);RG.nodes[a].main=RG.nodes[b].main=true}
    for(let k=1;k<pts.length;k++){
      const x0=Math.min(pts[k-1][0],pts[k][0])-hw,x1=Math.max(pts[k-1][0],pts[k][0])+hw,y0=Math.min(pts[k-1][1],pts[k][1])-hw,y1=Math.max(pts[k-1][1],pts[k][1])+hw;
      for(let gx=Math.floor(x0/RG.GC);gx<=Math.floor(x1/RG.GC);gx++)for(let gy=Math.floor(y0/RG.GC);gy<=Math.floor(y1/RG.GC);gy++){
        const key=gx*10000+gy;let L=RG.grid.get(key);if(!L){L=[];RG.grid.set(key,L)}if(L[L.length-1]!==ed.idx)L.push(ed.idx);
      }
    }
  }
}
function edgesNear(x,y,r){
  const out=new Set();const G=RG.GC;
  for(let gx=Math.floor((x-r)/G);gx<=Math.floor((x+r)/G);gx++)for(let gy=Math.floor((y-r)/G);gy<=Math.floor((y+r)/G);gy++){const L=RG.grid.get(gx*10000+gy);if(L)for(const e of L)out.add(e)}
  return out;
}
// ponto mais próximo numa via: {e,k,t,x,y,d,s(distância ao longo),dir:[dx,dy]}
function nearestRoad(x,y,maxR,filter){
  let best=null,bd=Infinity;
  for(let r=200;r<=maxR*2+200&&!best;r*=2){
    for(const ei of edgesNear(x,y,Math.min(r,maxR))){
      const e=RG.edges[ei];if(filter&&!filter(e))continue;
      for(let k=1;k<e.pts.length;k++){
        const a=e.pts[k-1],b=e.pts[k];const dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy||1;
        let t=((x-a[0])*dx+(y-a[1])*dy)/l2;t=t<0?0:t>1?1:t;
        const px=a[0]+dx*t,py=a[1]+dy*t,d=dist2(px,py,x,y);
        if(d<bd){bd=d;const l=Math.sqrt(l2);best={e:ei,k,t,x:px,y:py,d:Math.sqrt(d),s:e.cum[k-1]+l*t,dir:[dx/l,dy/l]}}
      }
    }
    if(r>=maxR)break;
  }
  return best&&best.d<=maxR?best:null;
}
function pointAt(e,s){ // ponto e direção a uma distância s ao longo da via
  s=clamp(s,0,e.len);let k=1;while(k<e.pts.length-1&&e.cum[k]<s)k++;
  const a=e.pts[k-1],b=e.pts[k],l=(e.cum[k]-e.cum[k-1])||1,t=(s-e.cum[k-1])/l;
  return{x:lerp(a[0],b[0],t),y:lerp(a[1],b[1],t),dx:(b[0]-a[0])/l,dy:(b[1]-a[1])/l,k};
}
function nearestNode(x,y){
  let best=-1,bd=Infinity;
  for(let i=0;i<RG.nodes.length;i++){const n=RG.nodes[i];if(!n.main)continue;const d=dist2(x,y,n.x,n.y);if(d<bd){bd=d;best=i}}
  return best;
}
function dijkstra(s,g){
  const N=RG.nodes.length,D=new Float64Array(N).fill(Infinity),P=new Int32Array(N).fill(-1),PE=new Int32Array(N).fill(-1),done=new Uint8Array(N);
  if(s<0||g<0)return null;D[s]=0;
  for(;;){
    let u=-1,bd=Infinity;for(let i=0;i<N;i++)if(!done[i]&&D[i]<bd){bd=D[i];u=i}
    if(u<0||u===g)break;done[u]=1;
    for(const ei of RG.nodes[u].adj){const e=RG.edges[ei];const v=e.a===u?e.b:e.a;const nd=D[u]+e.len;if(nd<D[v]){D[v]=nd;P[v]=u;PE[v]=ei}}
  }
  if(D[g]===Infinity)return null;
  const nodes=[g],eds=[];let u=g;while(u!==s){eds.push(PE[u]);u=P[u];nodes.push(u)}
  nodes.reverse();eds.reverse();return{nodes,edges:eds};
}
// rota pelas ruas: começa e termina no ponto exato da rua (não no cruzamento mais perto)
function edgeSlice(e,s0,s1){
  const P=e.pts,C=e.cum,a=pointAt(e,s0),out=[[a.x,a.y]];
  if(s1>=s0){for(let i=0;i<P.length;i++)if(C[i]>s0+1&&C[i]<s1-1)out.push(P[i])}
  else{for(let i=P.length-1;i>=0;i--)if(C[i]<s0-1&&C[i]>s1+1)out.push(P[i])}
  const b=pointAt(e,s1);out.push([b.x,b.y]);return out;
}
function routePoints(x0,y0,x1,y1){
  const A=nearestRoad(x0,y0,2000,e=>e.main),B=nearestRoad(x1,y1,2000,e=>e.main);
  if(!A||!B)return routePointsN(x0,y0,x1,y1);
  const ea=RG.edges[A.e],eb=RG.edges[B.e];
  if(A.e===B.e)return edgeSlice(ea,A.s,B.s);
  // Dijkstra com duas sementes (as pontas da rua de partida) e dois destinos (as pontas da rua de chegada)
  const N=RG.nodes.length,D=new Float64Array(N).fill(Infinity),P=new Int32Array(N).fill(-1),PE=new Int32Array(N).fill(-1),done=new Uint8Array(N);
  D[ea.a]=Math.min(D[ea.a],A.s);D[ea.b]=Math.min(D[ea.b],ea.len-A.s);
  const ga=eb.a,gb=eb.b;let left=ga===gb?1:2;
  for(;;){
    let u=-1,bd=Infinity;for(let i=0;i<N;i++)if(!done[i]&&D[i]<bd){bd=D[i];u=i}
    if(u<0)break;done[u]=1;if(u===ga||u===gb){if(--left<=0)break}
    for(const ei of RG.nodes[u].adj){const e=RG.edges[ei];const v=e.a===u?e.b:e.a;const nd=D[u]+e.len;if(nd<D[v]){D[v]=nd;P[v]=u;PE[v]=ei}}
  }
  const ca=D[ga]+B.s,cb=D[gb]+(eb.len-B.s);
  if(!isFinite(ca)&&!isFinite(cb))return routePointsN(x0,y0,x1,y1);
  const g=ca<=cb?ga:gb;
  const nodes=[g],eds=[];let u=g;while(P[u]>=0){eds.push(PE[u]);u=P[u];nodes.push(u)}
  nodes.reverse();eds.reverse();
  const s0=nodes[0];
  let pts=edgeSlice(ea,A.s,s0===ea.a?0:ea.len);
  for(let i=0;i<eds.length;i++){const e=RG.edges[eds[i]];const fw=e.a===nodes[i];const Q=fw?e.pts:e.pts.slice().reverse();for(let k=1;k<Q.length;k++)pts.push(Q[k])}
  const end=edgeSlice(eb,g===eb.a?0:eb.len,B.s);for(let k=1;k<end.length;k++)pts.push(end[k]);
  return pts;
}
function routePointsN(x0,y0,x1,y1){
  const s=nearestNode(x0,y0),g=nearestNode(x1,y1);
  const r=dijkstra(s,g);if(!r)return null;
  const pts=[[RG.nodes[s].x,RG.nodes[s].y]];
  for(let i=0;i<r.edges.length;i++){
    const e=RG.edges[r.edges[i]];const fw=e.a===r.nodes[i];
    const P=fw?e.pts:e.pts.slice().reverse();
    for(let k=1;k<P.length;k++)pts.push(P[k]);
  }
  return pts;
}

// ---------- rasterização ----------
function rasterSeg(ax,ay,bx,by,hw,fn){
  const x0=Math.floor((Math.min(ax,bx)-hw)/T),x1=Math.floor((Math.max(ax,bx)+hw)/T),y0=Math.floor((Math.min(ay,by)-hw)/T),y1=Math.floor((Math.max(ay,by)+hw)/T);
  const h2=hw*hw;
  for(let ty=Math.max(0,y0);ty<=Math.min(MH-1,y1);ty++)for(let tx=Math.max(0,x0);tx<=Math.min(MW-1,x1);tx++){
    if(segD2(ax,ay,bx,by,(tx+0.5)*T,(ty+0.5)*T)<=h2)fn(ty*MW+tx);
  }
}
function rasterPoly(P,fn){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const p of P){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
  for(let ty=Math.max(0,Math.floor(y0/T));ty<=Math.min(MH-1,Math.floor(y1/T));ty++)for(let tx=Math.max(0,Math.floor(x0/T));tx<=Math.min(MW-1,Math.floor(x1/T));tx++)
    if(inPoly((tx+0.5)*T,(ty+0.5)*T,P))fn(ty*MW+tx);
}
function polyFree(P,ok){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;for(const p of P){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
  if(x0<T||y0<T||x1>WW-T||y1>WH-T)return false;
  for(let ty=Math.floor(y0/T)-1;ty<=Math.floor(y1/T)+1;ty++)for(let tx=Math.floor(x0/T)-1;tx<=Math.floor(x1/T)+1;tx++){
    const cx=(tx+0.5)*T,cy=(ty+0.5)*T;
    let inside=inPoly(cx,cy,P);
    if(!inside){for(const p of P)if(Math.abs(p[0]-cx)<T*0.6&&Math.abs(p[1]-cy)<T*0.6){inside=true;break}}
    if(inside&&!ok(tget(tx,ty)))return false;
  }
  return true;
}
function urbanAt(x,y){
  const C=500,gx=Math.floor(x/C),gy=Math.floor(y/C),gw=Math.ceil(WW/C);let s=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=gx+dx,Y=gy+dy;if(X<0||Y<0||X>=gw)continue;s+=urbanGrid[Y*gw+X]||0}
  return s; // metros de rua numa área de 150 x 150 m
}
function streetAt(x,y){
  const r=nearestRoad(x,y,140,e=>!!e.name);
  return r?RG.edges[r.e].name:null;
}

// ---------- prédios ----------
function addBuilding(P,h,kind,roof,wall,o){
  if(polyArea(P)>0)P=P.slice().reverse(); // ordem que o construtor 3D espera
  let cx=0,cy=0;for(const p of P){cx+=p[0];cy+=p[1]}cx/=P.length;cy/=P.length;
  let lo=Infinity,hi=-Infinity;if(HG)for(const p of P){const g=groundH(p[0],p[1]);lo=Math.min(lo,g);hi=Math.max(hi,g)}else{lo=hi=0}
  const b=Object.assign({poly:P,h,kind,roof,wall,cx,cy,seed:hash2(cx|0,cy|0),y0:lo-5,y1:hi+h},o||{});
  buildings.push(b);
  const keep=o&&o.keepRoads;
  rasterPoly(P,k=>{if(!(keep&&rkind[k]))tiles[k]=TB});
  return b;
}
function rectOnRoad(e,s,side,front,w,d){
  const p=pointAt(e,s);const nx=-p.dy*side,ny=p.dx*side;
  const fx=p.x+nx*front,fy=p.y+ny*front;
  const P=[[fx-p.dx*w/2,fy-p.dy*w/2],[fx+p.dx*w/2,fy+p.dy*w/2],[fx+p.dx*w/2+nx*d,fy+p.dy*w/2+ny*d],[fx-p.dx*w/2+nx*d,fy-p.dy*w/2+ny*d]];
  return{P,p,nx,ny};
}
const HOUSE_WALL=['#f2efe6','#ffe9c8','#cfe8f7','#f7d6dc','#d9f0d0','#fff1a8','#ffd0a1','#c9e7e3','#e8d5f5','#f6f6f6','#ffc9c9','#a9d8f5'];
const HOUSE_ROOF=['#b5533c','#c46a4a','#9c4f3a','#a8553b','#8f4a35','#c97b4a'];
const SHOP_WALL=['#ff6f61','#4fc3f7','#ffd54f','#81c784','#ba68c8','#ffb74d','#f06292','#4db6ac','#fff3e0'];

// ---------- relevo (elevação real + leito dos rios) ----------
const HGS=40;let HGW=0,HGH=0,HG=null,DK=null,DEM=null;const RIVERS=[],BRIDGES=[];
function decodeDEM(){const D=DEMD,bin=atob(D.d),n=D.w*D.h;DEM=new Float32Array(n);for(let i=0;i<n;i++)DEM[i]=bin.charCodeAt(i*2)|(bin.charCodeAt(i*2+1)<<8)}
function cub(p0,p1,p2,p3,t){return p1+0.5*t*(p2-p0+t*(2*p0-5*p1+4*p2-p3+t*(3*(p1-p2)+p3-p0)))}
function demAt(x,y){
  const S=DEMD.step,w=DEMD.w,h=DEMD.h;const fx=clamp(x/S,0,w-1.001),fy=clamp(y/S,0,h-1.001);const x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0;
  const g=(i,j)=>DEM[clamp(j,0,h-1)*w+clamp(i,0,w-1)];const r=[];
  for(let j=-1;j<=2;j++)r.push(cub(g(x0-1,y0+j),g(x0,y0+j),g(x0+1,y0+j),g(x0+2,y0+j),tx));
  return cub(r[0],r[1],r[2],r[3],ty);
}
function groundH(x,y){
  const fx=clamp(x/HGS,0,HGW-1.001),fy=clamp(y/HGS,0,HGH-1.001),x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,i=y0*HGW+x0;
  return(HG[i]*(1-tx)+HG[i+1]*tx)*(1-ty)+(HG[i+HGW]*(1-tx)+HG[i+HGW+1]*tx)*ty;
}
function deckAt(k){return DK[k]>1} // tabuleiro da ponte (0 = sem ponte)
function surfH(x,y){
  const fx=clamp(x/HGS,0,HGW-1.001),fy=clamp(y/HGS,0,HGH-1.001),x0=fx|0,y0=fy|0,tx=fx-x0,ty=fy-y0,i=y0*HGW+x0;
  if(!(deckAt(i)||deckAt(i+1)||deckAt(i+HGW)||deckAt(i+HGW+1)))return(HG[i]*(1-tx)+HG[i+1]*tx)*(1-ty)+(HG[i+HGW]*(1-tx)+HG[i+HGW+1]*tx)*ty;
  // platô da ponte: não mistura com o leito do rio (senão a pista desce com a água)
  const d0=deckAt(i),d1=deckAt(i+1),d2=deckAt(i+HGW),d3=deckAt(i+HGW+1);
  let fb=0,n=0;if(d0){fb+=DK[i];n++}if(d1){fb+=DK[i+1];n++}if(d2){fb+=DK[i+HGW];n++}if(d3){fb+=DK[i+HGW+1];n++}fb=n?fb/n:0;
  const v=k=>deckAt(k)?DK[k]:fb;
  return(v(i)*(1-tx)+v(i+1)*tx)*(1-ty)+(v(i+HGW)*(1-tx)+v(i+HGW+1)*tx)*ty;
}
function buildTerrain(){
  decodeDEM();
  HGW=Math.ceil(WW/HGS)+1;HGH=Math.ceil(WH/HGS)+1;HG=new Float32Array(HGW*HGH);DK=new Float32Array(HGW*HGH);
  for(let j=0;j<HGH;j++)for(let i=0;i<HGW;i++)HG[j*HGW+i]=demAt(i*HGS,j*HGS);
  // rios: amostras ao longo do leito, altura suavizada
  for(const w of OSMD.water){
    const S=[];for(let k=2;k<w.pts.length;k+=2){const ax=w.pts[k-2],ay=w.pts[k-1],bx=w.pts[k],by=w.pts[k+1];const n=Math.max(1,Math.ceil(dist(ax,ay,bx,by)/40));for(let i=0;i<n;i++)S.push([lerp(ax,bx,i/n),lerp(ay,by,i/n)])}
    S.push([w.pts[w.pts.length-2],w.pts[w.pts.length-1]]);
    let hs=S.map(p=>demAt(p[0],p[1]));
    for(let it=0;it<3;it++){const o=hs.slice();for(let i=0;i<hs.length;i++){let a=0,c=0;for(let k=-8;k<=8;k++){const j=i+k;if(j>=0&&j<hs.length){a+=o[j];c++}}hs[i]=a/c}}
    const hw=w.k===0?75:26,depth=w.k===0?62:30,lvl=w.k===0?26:14;
    RIVERS.push({pts:S.map((p,i)=>[p[0],p[1],hs[i]]),hw,depth,lvl,k:w.k});
  }
  for(const r of RIVERS){
    const R=r.hw+130;
    for(const[x,y,hc]of r.pts){
      for(let j=Math.max(0,Math.floor((y-R)/HGS));j<=Math.min(HGH-1,Math.ceil((y+R)/HGS));j++)for(let i=Math.max(0,Math.floor((x-R)/HGS));i<=Math.min(HGW-1,Math.ceil((x+R)/HGS));i++){
        const d=dist(i*HGS,j*HGS,x,y);if(d>R)continue;
        const t=clamp((d-r.hw*0.5)/(R-r.hw*0.5),0,1),sm=t*t*(3-2*t);
        const target=hc-r.depth*(1-sm)+(1-sm)*0;const k=j*HGW+i;
        const blend=hc+(HG[k]-hc)*sm; // margens convergem para o terreno original
        HG[k]=Math.min(HG[k],Math.min(target,blend));
      }
    }
  }
}
function riverDist(x,y,maxR){
  let best=Infinity,br=null,bp=null;
  for(const r of RIVERS){for(const p of r.pts){if(Math.abs(p[0]-x)>maxR||Math.abs(p[1]-y)>maxR)continue;const d=dist(p[0],p[1],x,y);if(d<best){best=d;br=r;bp=p}}}
  return{d:best,r:br,p:bp};
}
function buildBridges(){
  const DKd=new Float32Array(HGW*HGH);DKd.fill(1e9);
  const dropAt=(x,y)=>demAt(x,y)-groundH(x,y);
  const hits=(pts,w)=>{
    for(const B of BRIDGES){const bw=(B.w+w)*0.5+30;for(const p of pts)for(const q of B.pts)if(dist(p[0],p[1],q[0],q[1])<bw)return true}
    return false;
  };
  for(const e of RG.edges){
    const S=[];for(let s=0;s<=e.len;s+=8){const p=pointAt(e,s);S.push({x:p.x,y:p.y,s,inr:false})}
    let any=false;
    for(const q of S){const rd=riverDist(q.x,q.y,280);if(rd.r&&rd.d<rd.r.hw+90){q.inr=true;any=true}}
    if(!any)continue;
    for(let i=0;i<S.length;i++){
      if(!S[i].inr)continue;let j=i;while(j+1<S.length&&S[j+1].inr)j++;
      let a=i,b=j;
      while(a>0&&dropAt(S[a].x,S[a].y)>5)a--;
      while(b<S.length-1&&dropAt(S[b].x,S[b].y)>5)b++;
      a=Math.max(0,a-3);b=Math.min(S.length-1,b+3);
      const mid=S[(i+j)>>1],rd=riverDist(mid.x,mid.y,280);
      let ux=S[b].x-S[a].x,uy=S[b].y-S[a].y,ul=Math.hypot(ux,uy)||1;ux/=ul;uy/=ul;
      const along=(x,y,sx,sy)=>{
        const out=[];let cx=x,cy=y,vx=sx,vy=sy;
        for(let n=0;n<40;n++){
          const nr=nearestRoad(cx+vx*12,cy+vy*12,22);if(!nr)break;
          let rdx=nr.dir[0],rdy=nr.dir[1],dot=rdx*vx+rdy*vy;if(dot<0){rdx=-rdx;rdy=-rdy;dot=-dot}
          if(dot<0.75||dist(cx,cy,nr.x,nr.y)<3)break;
          cx=nr.x;cy=nr.y;vx=rdx;vy=rdy;out.push({x:cx,y:cy});
          const rr=riverDist(cx,cy,240);
          if(n>8&&dropAt(cx,cy)<4&&(!rr.r||rr.d>rr.r.hw+110))break;
        }
        return out;
      };
      const left=along(S[a].x,S[a].y,-ux,-uy),right=along(S[b].x,S[b].y,ux,uy);
      const spanPts=S.slice(a,b+1);
      const chain=left.slice().reverse().concat(spanPts,right);
      const nL=left.length,nS=spanPts.length,nR=right.length;
      const roadH=p=>{const d=demAt(p.x,p.y),g=groundH(p.x,p.y);return dropAt(p.x,p.y)>8?d:Math.max(d,g)};
      const dryH=(arr,rev)=>{const pts=rev?arr.slice().reverse():arr;for(const p of pts){if(dropAt(p.x,p.y)<8)return roadH(p)}return roadH(pts[0])};
      const hA=dryH(chain,false),hB=dryH(chain,true);
      const midG=groundH(mid.x,mid.y);
      let deck=Math.max(hA,hB);if(deck-midG<16)deck=midG+16;
      const i0=nL,i1=nL+nS-1;
      let pts=[];
      for(let k=0;k<chain.length;k++){
        const p=chain[k];let h;
        if(k<i0){const t=nL>1?k/(nL-1):1;h=lerp(hA,deck,t)}
        else if(k>i1){const t=nR>1?(k-i1-1)/Math.max(1,nR-1):1;h=lerp(deck,hB,t)}
        else{const lift=Math.max(0,Math.min(4,(deck-midG-12)*0.2));const u=nS>1?(k-i0)/(nS-1):0.5;h=deck+Math.sin(u*Math.PI)*lift}
        pts.push([p.x,p.y,h]);
      }
      if(pts.length>3){const sm=[pts[0]];for(let k=1;k<pts.length-1;k++)sm.push([(pts[k-1][0]+pts[k][0]+pts[k+1][0])/3,(pts[k-1][1]+pts[k][1]+pts[k+1][1])/3,pts[k][2]]);sm.push(pts[pts.length-1]);pts=sm}
      if(hits(pts,e.w)||BRIDGES.some(B=>{const p=B.pts[B.pts.length>>1],q=pts[pts.length>>1];return dist(p[0],p[1],q[0],q[1])<240})){i=j;continue}
      BRIDGES.push({pts,w:e.w,e:e.idx});e.bridge=true;
      const R=e.hw+30,R2=R*R;
      for(let k=1;k<pts.length;k++){
        const A=pts[k-1],B=pts[k];
        const x0=Math.min(A[0],B[0])-R,x1=Math.max(A[0],B[0])+R,y0=Math.min(A[1],B[1])-R,y1=Math.max(A[1],B[1])+R;
        for(let jj=Math.floor(y0/HGS);jj<=Math.ceil(y1/HGS);jj++)for(let ii=Math.floor(x0/HGS);ii<=Math.ceil(x1/HGS);ii++){
          if(ii<0||jj<0||ii>=HGW||jj>=HGH)continue;
          const px=ii*HGS,py=jj*HGS,d2=segD2(A[0],A[1],B[0],B[1],px,py);if(d2>R2)continue;
          const dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy||1,t=clamp(((px-A[0])*dx+(py-A[1])*dy)/l2,0,1);
          const h=lerp(A[2],B[2],t)+1.2,k0=jj*HGW+ii,d=Math.sqrt(d2);
          if(d<DKd[k0]){DKd[k0]=d;DK[k0]=h}
        }
        rasterSeg(A[0],A[1],B[0],B[1],e.hw+26,ti=>{if(tiles[ti]===TW)tiles[ti]=TS});
        rasterSeg(A[0],A[1],B[0],B[1],e.hw,ti=>{tiles[ti]=TR;rkind[ti]=1+e.c});
      }
      i=j;
    }
  }
  const fill=new Float32Array(DK);
  for(let j=1;j<HGH-1;j++)for(let i=1;i<HGW-1;i++){
    const k=j*HGW+i;if(DK[k]>1)continue;
    let s=0,c=0;for(const o of[-1,1,-HGW,HGW]){if(DK[k+o]>1){s+=DK[k+o];c++}}
    if(c>=3)fill[k]=s/c;
  }
  DK.set(fill);
  bridgeRamps();
}
// a rua encontra o tabuleiro sem degrau: ergue (ou rebaixa) o chão em rampa de no máximo 11%
function bridgeRamps(){
  const S=HGS,W=HGW,n=HGW*HGH,road=new Uint8Array(n),near=new Uint8Array(n);
  for(const B of BRIDGES)for(const p of B.pts)for(let j=Math.max(1,(p[1]-900)/S|0);j<=Math.min(HGH-2,(p[1]+900)/S|0);j+=1)near.fill(1,j*W+Math.max(1,(p[0]-900)/S|0),j*W+Math.min(W-2,(p[0]+900)/S|0)+1);
  for(const e of RG.edges){
    if(!e.main)continue;const R=e.hw+34;
    for(let k=1;k<e.pts.length;k++){const[ax,ay]=e.pts[k-1],[bx,by]=e.pts[k];
      const i0=Math.max(1,Math.floor((Math.min(ax,bx)-R)/S)),i1=Math.min(W-2,Math.ceil((Math.max(ax,bx)+R)/S)),j0=Math.max(1,Math.floor((Math.min(ay,by)-R)/S)),j1=Math.min(HGH-2,Math.ceil((Math.max(ay,by)+R)/S));
      if(!near[((j0+j1)>>1)*W+((i0+i1)>>1)]&&!near[j0*W+i0]&&!near[j1*W+i1])continue;
      for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)if(segD2(ax,ay,bx,by,i*S,j*S)<R*R)road[j*W+i]=1}
  }
  const N8=[-1,1,-W,W,-W-1,-W+1,W-1,W+1],lo=new Float32Array(n).fill(-1e9),hi=new Float32Array(n).fill(1e9),Q=[];
  const isRoad=k=>road[k]&&!deckAt(k);
  // os cantos colados ao tabuleiro ficam na altura dele
  for(let k=W+1;k<n-W-1;k++){if(!isRoad(k))continue;let a=0,c=0;for(const o of N8)if(deckAt(k+o)){a+=DK[k+o];c++}if(c){lo[k]=hi[k]=a/c;Q.push(k)}}
  const spread=(slope,ok)=>{
    for(let q=0;q<Q.length&&q<4e6;q++){const k=Q[q];
      for(let m=0;m<8;m++){const t=k+N8[m],d=slope*S*(m<4?1:1.414);if(t<W||t>=n-W||!ok(t))continue;
        const a=lo[k]-d,b=hi[k]+d;let up=false;
        if(a>lo[t]+0.01&&a>HG[t]-0.01){lo[t]=a;up=true}
        if(b<hi[t]-0.01&&b<HG[t]+0.01){hi[t]=b;up=true}
        if(up)Q.push(t)}}
  };
  const apply=list=>{for(const k of list)if(lo[k]>HG[k]&&hi[k]>=lo[k])HG[k]=lo[k];else if(hi[k]<HG[k])HG[k]=Math.max(hi[k],lo[k])};
  spread(0.11,isRoad);
  const R=[...new Set(Q)];apply(R);
  // aterro: o terreno em volta desce da rua com inclinação suave
  Q.length=0;for(const k of R){lo[k]=hi[k]=HG[k];Q.push(k)}
  const side=k=>!road[k]&&!deckAt(k)&&tiles[Math.min(MH-1,(k/W|0)*S/T|0)*MW+Math.min(MW-1,(k%W)*S/T|0)]!==TW;
  spread(0.5,side);
  apply([...new Set(Q)].filter(side));
}
const ROAD_GAP=20; // folga mínima entre a parede e a pista (a colisão anda em quadrados de 2 m)
const roadGap=e=>e.urban?24:ROAD_GAP;
// distância entre dois segmentos (0 se cruzam)
function segSegD(a,b,c,d){
  const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
  if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return 0;
  return Math.sqrt(Math.min(segD2(a[0],a[1],b[0],b[1],c[0],c[1]),segD2(a[0],a[1],b[0],b[1],d[0],d[1]),segD2(c[0],c[1],d[0],d[1],a[0],a[1]),segD2(c[0],c[1],d[0],d[1],b[0],b[1])));
}
// trechos de rua a menos de gap(e) do contorno: fn(e,a,b,quanto falta). Devolve a maior falta.
function roadHits(P,gap,fn){
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,worst=0;for(const p of P){x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1])}
  for(const ei of edgesNear((x0+x1)/2,(y0+y1)/2,Math.max(x1-x0,y1-y0)/2+100)){
    const e=RG.edges[ei],R=e.hw+gap(e);
    for(let k=1;k<e.pts.length;k++){
      const a=e.pts[k-1],b=e.pts[k];
      if(Math.max(a[0],b[0])<x0-R||Math.min(a[0],b[0])>x1+R||Math.max(a[1],b[1])<y0-R||Math.min(a[1],b[1])>y1+R)continue;
      let d=inPoly(a[0],a[1],P)?0:Infinity;for(let i=0;i<P.length&&d>0;i++)d=Math.min(d,segSegD(P[i],P[(i+1)%P.length],a,b));
      if(d<R){worst=Math.max(worst,R-d);if(fn)fn(e,a,b,R-d)}
    }
  }
  return worst;
}
// tira casas de cima da rua: empurra para a calçada; se ficar espremida entre duas ruas, encolhe; senão descarta
function fitToStreet(P){
  const C=Q=>{let x=0,y=0;for(const p of Q){x+=p[0];y+=p[1]}return[x/Q.length,y/Q.length]};
  let moved=0;
  for(let it=0;it<8;it++){
    const[cx,cy]=C(P);let worst=0,wx=0,wy=0;
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length];
      for(const v of[a,[(a[0]+b[0])/2,(a[1]+b[1])/2]]){
        const r=nearestRoad(v[0],v[1],260);if(!r)continue;const e=RG.edges[r.e];
        const need=e.hw+roadGap(e)-r.d;
        if(need>worst){let nx=v[0]-r.x,ny=v[1]-r.y,l=Math.hypot(nx,ny);if(l<4){nx=cx-r.x;ny=cy-r.y;l=Math.hypot(nx,ny)||1}worst=need;wx=nx/l;wy=ny/l}
      }
    }
    if(worst<=2)break;
    moved+=worst;if(worst>120||moved>280)return null;
    P=P.map(p=>[p[0]+wx*(worst+2),p[1]+wy*(worst+2)]);
  }
  const[cx,cy]=C(P),gap=e=>roadGap(e)-4;
  for(let k=1;k>0.6;k-=0.08){const Q=k===1?P:P.map(p=>[cx+(p[0]-cx)*k,cy+(p[1]-cy)*k]);if(!roadHits(Q,gap))return Q}
  return null;
}
// prédios do mapa real ficam no lugar; só a parte que avança sobre a rua é cortada
function cutFromStreet(P){
  const A0=Math.abs(polyArea(P));
  for(let it=0;it<6;it++){
    let w=null,wn=0.5;roadHits(P,roadGap,(e,a,b,n)=>{if(n>wn){wn=n;w={e,a,b}}});
    if(!w)return P;
    let cx=0,cy=0;for(const p of P){cx+=p[0];cy+=p[1]}cx/=P.length;cy/=P.length;
    const{e,a,b}=w,l=dist(a[0],a[1],b[0],b[1])||1;let nx=-(b[1]-a[1])/l,ny=(b[0]-a[0])/l;if((cx-a[0])*nx+(cy-a[1])*ny<0){nx=-nx;ny=-ny}
    const lim=e.hw+roadGap(e)+0.5,D=P.map(p=>(p[0]-a[0])*nx+(p[1]-a[1])*ny-lim),Q=[];
    for(let i=0;i<P.length;i++){const j=(i+1)%P.length;if(D[i]>=0)Q.push(P[i]);if((D[i]>=0)!==(D[j]>=0)){const t=D[i]/(D[i]-D[j]);Q.push([lerp(P[i][0],P[j][0],t),lerp(P[i][1],P[j][1],t)])}}
    if(Q.length<3||Math.abs(polyArea(Q))<A0*0.4)return null;
    P=Q;
  }
  return null;
}
// o ponto está na pista (ou a menos de m dela)?
function onRoad(x,y,m){for(const ei of edgesNear(x,y,80)){const e=RG.edges[ei],R=e.hw+m;for(let k=1;k<e.pts.length;k++){const a=e.pts[k-1],b=e.pts[k];if(segD2(a[0],a[1],b[0],b[1],x,y)<R*R)return true}}return false}

// ---------- geração ----------
function genWorld(){
  const D=OSMD;WW=D.W;WH=D.H;MW=Math.ceil(WW/T);MH=Math.ceil(WH/T);
  tiles=new Uint8Array(MW*MH);rkind=new Uint8Array(MW*MH);
  const rng=mulberry32(2106706),R=()=>rng(),pk=a=>a[Math.floor(R()*a.length)],rr=(a,b)=>a+R()*(b-a);
  buildGraph();buildTerrain();
  const town=D.pois.find(p=>p[0]==='town');RG.center=town?{x:town[2],y:town[3]}:{x:WW/2,y:WH/2};
  // densidade urbana
  const C=500,gw=Math.ceil(WW/C),gh=Math.ceil(WH/C);urbanGrid=new Float32Array(gw*gh);
  for(const e of RG.edges){if(e.c>4)continue;for(let k=1;k<e.pts.length;k++){const a=e.pts[k-1],b=e.pts[k];const l=dist(a[0],a[1],b[0],b[1]);const n=Math.ceil(l/100);for(let i=0;i<n;i++){const x=lerp(a[0],b[0],(i+0.5)/n),y=lerp(a[1],b[1],(i+0.5)/n);const gx=Math.floor(x/C),gy=Math.floor(y/C);if(gx>=0&&gy>=0&&gx<gw&&gy<gh)urbanGrid[gy*gw+gx]+=l/n/10}}}
  // água
  for(const w of D.water){const hw=w.k===0?75:26;for(let k=2;k<w.pts.length;k+=2)rasterSeg(w.pts[k-2],w.pts[k-1],w.pts[k],w.pts[k+1],hw,i=>{tiles[i]=TW})}
  // áreas
  const areaPolys=[];
  for(const a of D.areas){
    const P=[];for(let k=0;k<a.pts.length;k+=2)P.push([a.pts[k],a.pts[k+1]]);
    const kind=['park','cemetery','stadium','pitch','marketplace','school','kindergarten','police','townhall','hospital','building'][a.k];
    areaPolys.push({kind,P,name:a.n>=0?D.names[a.n]:'',b:a.b});
    if(a.b)continue;
    const t=kind==='park'||kind==='stadium'||kind==='pitch'?TP:TPL;
    rasterPoly(P,i=>{if(tiles[i]!==TW)tiles[i]=t});
  }
  // ruas
  for(const e of RG.edges){
    const t=e.s===2?TSA:TR;
    for(let k=1;k<e.pts.length;k++)rasterSeg(e.pts[k-1][0],e.pts[k-1][1],e.pts[k][0],e.pts[k][1],e.hw,i=>{tiles[i]=t;rkind[i]=1+e.c});
  }
  for(const p of D.paths)for(let k=1;k<p.pts.length;k++)rasterSeg(p.pts[k-1][0],p.pts[k-1][1],p.pts[k][0],p.pts[k][1],12,i=>{if(tiles[i]===TG||tiles[i]===TW)tiles[i]=TSA});
  // calçadas nas ruas urbanas
  for(const e of RG.edges){
    if(e.c>4||e.s===2)continue;
    const m=pointAt(e,e.len/2);if(urbanAt(m.x,m.y)<260)continue;e.urban=true;
    for(let k=1;k<e.pts.length;k++)rasterSeg(e.pts[k-1][0],e.pts[k-1][1],e.pts[k][0],e.pts[k][1],e.hw+24,i=>{if(tiles[i]===TG||tiles[i]===TP)tiles[i]=TS});
  }
  for(const e of RG.edges){if(e.urban)continue;const m=pointAt(e,e.len/2);if(e.c<=4&&urbanAt(m.x,m.y)>=260)e.urbanDirt=true}
  buildBridges();
  // prédios reais do OpenStreetMap
  for(const a of areaPolys){
    if(!a.b)continue;
    const h=a.kind==='townhall'?78:a.kind==='police'?62:56;
    const wall=a.kind==='police'?'#c9d3e3':a.kind==='townhall'?'#fff6e0':'#f1e6d0',roof=a.kind==='police'?'#24407a':a.kind==='townhall'?'#1f6f5c':'#9a8f80';
    const P=cutFromStreet(a.P);if(!P)continue;
    const b=addBuilding(P,h,'special',roof,wall,{label:a.kind==='townhall'?'PREFEITURA':a.kind==='police'?'POLÍCIA':(a.name||'').toUpperCase().slice(0,20),real:true});
    a.bld=b;
  }
  genPlaces(areaPolys,R,rr,pk);
  // praça principal: igreja e árvores (modelos 3D enviados pelo jogador)
  PROPS.length=0;PLAZA=null;
  const pz=areaPolys.find(a=>a.name==='Praça Getúlio Vargas');
  if(pz&&typeof M3D!=='undefined'){
    const P=pz.P;let cx=0,cy=0;for(const p of P){cx+=p[0];cy+=p[1]}cx/=P.length;cy/=P.length;
    let sxx=0,syy=0,sxy=0;for(const p of P){const dx=p[0]-cx,dy=p[1]-cy;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy}
    const th=0.5*Math.atan2(2*sxy,sxx-syy),ux=Math.cos(th),uy=Math.sin(th),vx=-uy,vy=ux;
    let Lmin=1e9,Lmax=-1e9,Wmin=1e9,Wmax=-1e9;
    for(const p of P){const a=(p[0]-cx)*ux+(p[1]-cy)*uy,b=(p[0]-cx)*vx+(p[1]-cy)*vy;Lmin=Math.min(Lmin,a);Lmax=Math.max(Lmax,a);Wmin=Math.min(Wmin,b);Wmax=Math.max(Wmax,b)}
    PLAZA={P,cx,cy,ux,uy};
    let churchEnd=Lmax;
    if(M3D.igreja){
      const dims=M3D.igreja.dims;let Dd=110,Ww=Dd*dims[2];
      const fit=Math.min(1,(Wmax-Wmin-50)/Ww);Dd*=fit;Ww*=fit;
      const a=Lmax-Dd/2-32,bc=(Wmin+Wmax)/2;
      const x=cx+ux*a+vx*bc,y=cy+uy*a+vy*bc,ang=Math.atan2(-uy,-ux);
      const fx=Math.cos(ang),fy=Math.sin(ang),sx=-fy,sy=fx;
      const poly=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>[x+fx*Dd/2*i+sx*Ww/2*j,y+fy*Dd/2*i+sy*Ww/2*j]);
      rasterPoly(poly,k=>{if(tiles[k]!==TW)tiles[k]=TB});
      PROPS.push({k:'igreja',x,y,ang,len:Dd,poly});
      churchEnd=a-Dd/2-40;
    }
    {
      const rows=[Wmin+(Wmax-Wmin)*0.2,Wmax-(Wmax-Wmin)*0.2];
      for(const b of rows)for(let a=Lmin+55;a<churchEnd-30;a+=92){
        const x=cx+ux*a+vx*b,y=cy+uy*a+vy*b;
        if(!inPoly(x,y,P)||tileAt(x,y)===TR||tileAt(x,y)===TSA||tileAt(x,y)===TB)continue;
        if(Math.hypot(x-cx,y-cy)<60||onRoad(x,y,20))continue;
        decor.push({x,y,type:'tree',s:rr(24,30),c:'#4f7a2a',plaza:1});
        const tx=Math.floor(x/T),ty=Math.floor(y/T);tiles[ty*MW+tx]=TB;
      }
    }
  }
  // casas e prédios reais (contornos do Google Open Buildings via Overture Maps)
  let usedB=0,skipB=0;
  if(typeof BLDD!=='undefined')for(const f of BLDD){
    let P=[];for(let k=0;k<f.length;k+=2)P.push([f[k],f[k+1]]);
    const area=Math.abs(polyArea(P))/100; // m²
    if(area<10){skipB++;continue}
    P=fitToStreet(P);if(!P){skipB++;continue}
    let tot=0,road=0,taken=0;
    rasterPoly(P,k=>{tot++;if(rkind[k])road++;if(tiles[k]===TB||tiles[k]===TW)taken++});
    if(tot===0||road>0||taken/tot>0.25){skipB++;continue}
    let cx=0,cy=0;for(const p of P){cx+=p[0];cy+=p[1]}cx/=P.length;cy/=P.length;
    const h=hash2(cx|0,cy|0),dC=dist(cx,cy,RG.center.x,RG.center.y);
    let kind,H,roof,wall;
    if(area>=260&&dC<6500){kind='shop';H=36+h*16;roof='#8a8f96';wall=SHOP_WALL[Math.floor(h*SHOP_WALL.length)]}
    else if(area>=420){kind='warehouse';H=36+h*12;roof=['#9aa3ad','#8d6e57','#7a8590'][Math.floor(h*3)];wall=['#d8d2c4','#c9c2b0','#e4ddd0'][Math.floor(h*7)%3]}
    else{kind='house';H=30+h*13;roof=HOUSE_ROOF[Math.floor(h*HOUSE_ROOF.length)];wall=HOUSE_WALL[Math.floor(hash2(cy|0,cx|0)*HOUSE_WALL.length)]}
    addBuilding(P,H,kind,roof,wall);usedB++;
  }
  RG.realBuildings=usedB;RG.skipBuildings=skipB;
  // árvores do cerrado, mangueiras e babaçus
  for(let k=0;k<26000;k++){
    const x=R()*WW,y=R()*WH;const t=tileAt(x,y);
    if(t!==TG&&t!==TP)continue;
    if(PLAZA&&inPoly(x,y,PLAZA.P))continue;
    const u=urbanAt(x,y);
    const p=t===TP?0.5:u>260?0.18:0.42;
    if(R()>p||onRoad(x,y,12))continue;
    if(tileAt(x+20,y)===TB||tileAt(x-20,y)===TB||tileAt(x,y+20)===TB||tileAt(x,y-20)===TB)continue;
    const r=R();
    if(r<0.16)decor.push({x,y,type:'palm',s:rr(15,22)});
    else decor.push({x,y,type:'tree',s:u>260?rr(20,32):rr(14,30),c:pk(['#5d7d2c','#4f7a2a','#6b8a34','#3f6b2a','#7a8f3a','#4a6e33'])});
  }
  // postes nas ruas urbanas
  for(const e of RG.edges){if(!e.urban)continue;let prev=null;for(let s=40;s<e.len-20;s+=300){const p=pointAt(e,s);const o={x:p.x+p.dy*(e.hw+10),y:p.y-p.dx*(e.hw+10),type:'lamp'};if(tileAt(o.x,o.y)===TB||onRoad(o.x,o.y,5)){prev=null;continue}decor.push(o);if(prev)prev.next=o;prev=o}}
  buildLights();
}
const LIGHT_GREEN=6,LIGHT_YELLOW=1.1,LIGHT_CLEAR=0.7;
const LIGHT_PHASE=LIGHT_GREEN+LIGHT_YELLOW+LIGHT_CLEAR,LIGHT_CYCLE=LIGHT_PHASE*2;
// nós do mapa muito próximos formam um cruzamento só (avenidas de pista dupla, esquinas tortas)
// RG.nodes[i].cl = {nodes, arms:[{ei,u}], x, y, light}
const boxHw=n=>{let hw=0;for(const ei of n.adj)hw=Math.max(hw,RG.edges[ei].hw);return hw};
function buildJunctions(){
  RG.juncs=[];
  const mk=i=>{const n=RG.nodes[i];return n.cl={nodes:[i],x:n.x,y:n.y}};
  RG.nodes.forEach((n,i)=>{n.cl=null;if(n.main&&n.adj.length>=3)mk(i)});
  const L=RG.edges.filter(e=>e.main&&e.a!==e.b&&RG.nodes[e.a].cl&&RG.nodes[e.b].cl).sort((a,b)=>a.len-b.len);
  for(const e of L){
    if(e.len>boxHw(RG.nodes[e.a])+boxHw(RG.nodes[e.b])+75)continue;
    const A=RG.nodes[e.a].cl,B=RG.nodes[e.b].cl;if(A===B)continue;
    const N=A.nodes.concat(B.nodes);let far=0;for(const p of N)for(const q of N)far=Math.max(far,dist(RG.nodes[p].x,RG.nodes[p].y,RG.nodes[q].x,RG.nodes[q].y));
    if(far>270)continue;
    A.nodes=N;for(const k of B.nodes)RG.nodes[k].cl=A;
    A.x=A.y=0;for(const k of N){A.x+=RG.nodes[k].x/N.length;A.y+=RG.nodes[k].y/N.length}
  }
  for(const n of RG.nodes){const K=n.cl;if(!K||K.arms)continue;K.arms=[];RG.juncs.push(K);
    for(const i of K.nodes)for(const ei of RG.nodes[i].adj){const e=RG.edges[ei],v=e.a===i?e.b:e.a;if(RG.nodes[v].cl!==K||e.len>271)K.arms.push({ei,u:i})}}
}
// divide as ruas de um cruzamento em dois grupos: as duas mais alinhadas abrem juntas, as outras depois
function lightGroups(K){
  const A=K.arms.map(({ei,u})=>{const e=RG.edges[ei],s=Math.min(e.len*0.6,110),p=pointAt(e,e.a===u?s:e.len-s);return{ei,c:e.c,a:Math.atan2(p.y-K.y,p.x-K.x)}});
  let b=1e9,pa=A[0],pb=A[1];
  for(let x=0;x<A.length;x++)for(let y=x+1;y<A.length;y++){const s=Math.PI-Math.abs(angDiff(A[x].a,A[y].a))+(A[x].c+A[y].c)*0.06;if(s<b){b=s;pa=A[x];pb=A[y]}}
  const grp={};for(const x of A)grp[x.ei]=x===pa||x===pb||Math.min(Math.abs(angDiff(x.a,pa.a)),Math.abs(angDiff(x.a,pb.a)))<0.5?0:1;
  return grp;
}
function lightColor(n,g){
  if(!n||!n.light)return'none';
  const t=(G.clock+n.light.off)%LIGHT_CYCLE;
  const phase=t<LIGHT_PHASE?0:1,local=t%LIGHT_PHASE;
  if(g!==phase)return'red';
  if(local<LIGHT_GREEN)return'green';
  if(local<LIGHT_GREEN+LIGHT_YELLOW)return'yellow';
  return'red';
}
function buildLights(){
  RG.lights=[];RG.tlights=[];
  buildJunctions();
  for(const K of RG.juncs){
    let urban=0,main=0,hw=0;
    for(const{ei}of K.arms){const e=RG.edges[ei];if(e.urban)urban++;if(e.c<=3&&e.s!==2)main++;if(e.hw>hw)hw=e.hw}
    if(!urban||K.arms.length<3||K.arms.length<4&&main<2)continue;
    if(RG.lights.some(p=>dist(p.x,p.y,K.x,K.y)<260))continue;
    const L={off:hash2(K.x|0,K.y|0)*LIGHT_CYCLE,stop:hw+38,grp:lightGroups(K)};
    K.light=L;for(const i of K.nodes)RG.nodes[i].light=L;
    RG.lights.push(K);
    for(const{ei,u}of K.arms){
      const e=RG.edges[ei];if(e.s===2)continue;
      const atB=e.b===u,w=boxHw(RG.nodes[u]);
      const s=atB?Math.max(10,e.len-w-20):Math.min(e.len-10,w+20);
      const p=pointAt(e,s);
      const dx=atB?p.dx:-p.dx,dy=atB?p.dy:-p.dy;
      // do lado da pista; se estiver ocupado, tenta o outro lado ou um pouco antes
      let x=0,y=0,ok=false;
      for(const[sd,bk]of[[1,0],[-1,0],[1,16],[-1,16],[1,32],[-1,32]]){
        x=p.x+dy*sd*(e.hw+8)-dx*bk;y=p.y-dx*sd*(e.hw+8)-dy*bk;
        const t=tileAt(x,y);if(t!==TW&&t!==TB&&!onRoad(x,y,2)){ok=true;break}
      }
      if(!ok)continue;
      RG.tlights.push({x,y,node:u,grp:L.grp[ei]});
      decor.push({x,y,type:'tlight',s:6});
    }
  }
}
function genPlaces(areaPolys,R,rr,pk){
  const C=RG.center;
  const freeTile=t=>t===TG||t===TP;
  function onStreet(key,label,o){
    const cand=[];
    for(const e of RG.edges){
      if(!e.main||e.c>4)continue;
      if(o.street&&e.name!==o.street)continue;
      for(let s=40;s<e.len-40;s+=30){const p=pointAt(e,s);cand.push([dist(p.x,p.y,o.x,o.y),e,s])}
    }
    cand.sort((a,b)=>a[0]-b[0]);
    for(const[,e,s]of cand.slice(0,400)){
      for(const side of[1,-1]){
        const front=e.hw+(e.urban?26:20)+(o.yard||0);
        const{P,p,nx,ny}=rectOnRoad(e,s,side,front,o.w,o.d);
        if(!polyFree(P,freeTile))continue;
        let yardP=null;
        if(o.yard){yardP=rectOnRoad(e,s,side,e.hw+(e.urban?26:20),o.w,o.yard).P;if(!polyFree(yardP,freeTile))continue;rasterPoly(yardP,k=>{tiles[k]=TPL})}
        const b=o.open?null:addBuilding(P,o.h,o.kind||'special',o.roof,o.wall,{label,face:[-nx,-ny]});
        if(o.open)rasterPoly(P,k=>{tiles[k]=TPL});
        const md=e.hw+(e.urban?14:12);
        const pl={key,label,x:p.x+nx*md,y:p.y+ny*md,b,P,nx,ny,e:e.idx,s,yard:yardP};
        PLACES[key]=pl;return pl;
      }
    }
    // reserva: perto do centro
    const pl={key,label,x:C.x,y:C.y,b:null,P:null,nx:0,ny:1};PLACES[key]=pl;return pl;
  }
  function fromArea(key,a,label){
    let cx=0,cy=0;for(const p of a.P){cx+=p[0];cy+=p[1]}cx/=a.P.length;cy/=a.P.length;
    const r=nearestRoad(cx,cy,900,e=>e.main);
    let x=cx,y=cy,nx=0,ny=1;
    if(r){const e=RG.edges[r.e];const d=dist(r.x,r.y,cx,cy)||1;nx=(cx-r.x)/d;ny=(cy-r.y)/d;const md=Math.min(d*0.6,e.hw+28);x=r.x+nx*md;y=r.y+ny*md}
    let b=a.bld||null;
    if(!b){ // área sem prédio: constrói um no meio
      const s=0.62;const P=cutFromStreet(a.P.map(p=>[cx+(p[0]-cx)*s,cy+(p[1]-cy)*s]));
      if(P&&polyFree(P,t=>t!==TW&&t!==TR))b=addBuilding(P,a.kind==='hospital'?92:60,'special',a.kind==='hospital'?'#f4f6f7':'#d9d2c3','#ffffff',{label,face:[-nx,-ny]});
    }
    if(b&&!b.face)b.face=[-nx,-ny];if(b&&!b.label)b.label=label;
    const pl={key,label,x,y,b,P:a.P,nx,ny};PLACES[key]=pl;return pl;
  }
  const hosp=areaPolys.find(a=>a.kind==='hospital');
  if(hosp)fromArea('hosp',hosp,'HOSPITAL');else onStreet('hosp','HOSPITAL',{x:C.x,y:C.y-6000,w:260,d:200,h:92,roof:'#f4f6f7',wall:'#ffffff'});
  const pol=areaPolys.find(a=>a.kind==='police'&&/Delegacia/.test(a.name))||areaPolys.find(a=>a.kind==='police');
  if(pol)fromArea('pol',pol,'DELEGACIA');else onStreet('pol','DELEGACIA',{x:C.x,y:C.y+2000,w:200,d:160,h:62,roof:'#24407a',wall:'#c9d3e3'});
  const praca=areaPolys.find(a=>a.name==='Praça Getúlio Vargas')||areaPolys.find(a=>a.kind==='park');
  if(praca){let cx=0,cy=0;for(const p of praca.P){cx+=p[0];cy+=p[1]}PLACES.park={x:cx/praca.P.length,y:cy/praca.P.length,name:praca.name}}else PLACES.park={x:C.x,y:C.y};
  const mk=areaPolys.find(a=>a.kind==='marketplace');
  if(mk){let cx=0,cy=0;for(const p of mk.P){cx+=p[0];cy+=p[1]}PLACES.market={x:cx/mk.P.length,y:cy/mk.P.length}}else PLACES.market={x:C.x,y:C.y};
  onStreet('bank','BANCO DO SERTÃO',{x:C.x+800,y:C.y+1700,w:220,d:170,h:88,roof:'#1f6f5c',wall:'#d9e6df'});
  onStreet('bene','OFICINA DO BENÉ',{street:'Avenida Conselheiro Yedo Lobão',x:C.x-3000,y:C.y,w:200,d:160,h:52,kind:'garage',roof:'#d35400',wall:'#f4e3c8'});
  onStreet('safe','CASA',{x:C.x-1600,y:C.y-1300,w:120,d:130,h:40,kind:'house',roof:'#3e6db5',wall:'#e8eef7'});
  onStreet('arsenal','ARSENAL DO PIMENTA',{x:C.x-1500,y:C.y+900,w:170,d:150,h:48,roof:'#7a1f1f',wall:'#e1c9a8'});
  onStreet('paint','PINTURA RELÂMPAGO',{street:'Avenida Firmino Galvão',x:C.x,y:C.y,w:190,d:160,h:44,kind:'garage',roof:'#ff4fa3',wall:'#ffe1f0'});
  onStreet('zeca','OFICINA DO ZECA',{x:C.x+9000,y:C.y-5500,w:180,d:150,h:46,kind:'garage',roof:'#556b2f',wall:'#efe6d0'});
  onStreet('iracema','GALPÃO IRACEMA',{street:'Rua da Serraria',x:C.x,y:C.y,w:280,d:220,h:70,kind:'warehouse',roof:'#b0462f',wall:'#b8a68e'});
  onStreet('vargas','CHÁCARA VARGAS',{x:C.x+2000,y:C.y+9500,w:240,d:180,h:72,yard:200,roof:'#7a2e2e',wall:'#fbf3e8'});
  onStreet('patio','',{x:C.x-7000,y:C.y+3500,w:420,d:320,h:0,open:true});
  // contêineres no pátio
  const pa=PLACES.patio;
  if(pa&&pa.P){const[a,b2,c,d]=pa.P;for(let i=0;i<5;i++){const u=0.18+i*0.16,v=0.35+(i%2)*0.3;const x=a[0]+(b2[0]-a[0])*u+(d[0]-a[0])*v,y=a[1]+(b2[1]-a[1])*u+(d[1]-a[1])*v;const ex=(b2[0]-a[0])/dist(a[0],a[1],b2[0],b2[1]),ey=(b2[1]-a[1])/dist(a[0],a[1],b2[0],b2[1]);const P=[[x-ey*40-ex*12,y+ex*40-ey*12],[x-ey*40+ex*12,y+ex*40+ey*12],[x+ey*40+ex*12,y-ex*40+ey*12],[x+ey*40-ex*12,y-ex*40-ey*12]];addBuilding(P,26,'container',pk(['#c0392b','#2e6fb5','#2f8f4e','#e67e22']),'#333333')}}
  // lugares da história (atos II a V e missões secundárias)
  onStreet('radio','RÁDIO SERTÃO FM',{x:C.x+700,y:C.y-1100,w:150,d:130,h:58,roof:'#0277bd',wall:'#e1f5fe'});
  onStreet('prefeitura','PREFEITURA',{x:C.x+200,y:C.y+500,w:240,d:170,h:66,roof:'#2e7d32',wall:'#fff8e1'});
  onStreet('posto','POSTO SERTANEJO',{x:C.x-5200,y:C.y+2600,w:240,d:180,h:34,roof:'#c62828',wall:'#ffffff'});
  onStreet('rodoviaria','RODOVIÁRIA',{x:C.x+2600,y:C.y-2400,w:300,d:190,h:40,roof:'#455a64',wall:'#eceff1'});
  onStreet('fazenda','FAZENDA MOURA',{x:C.x-14000,y:C.y-5000,w:300,d:220,h:72,yard:240,roof:'#5d4037',wall:'#fff3e0'});
  onStreet('carcara','CARCARÁS',{x:C.x+10500,y:C.y+11000,w:240,d:180,h:56,roof:'#6d4c41',wall:'#d7ccc8'});
  onStreet('ceramica','CERÂMICA SÃO JOSÉ',{x:C.x-6200,y:C.y-4600,w:320,d:240,h:58,kind:'warehouse',roof:'#bf360c',wall:'#d7a98c'});
  onStreet('matadouro','MATADOURO',{x:C.x+7200,y:C.y+2600,w:260,d:200,h:50,kind:'warehouse',roof:'#8d6e63',wall:'#efebe9'});
  onStreet('dudu','PONTO DO MOTOTÁXI',{x:C.x-500,y:C.y+1300,w:110,d:90,h:32,roof:'#ff9800',wall:'#fff3e0'});
  onStreet('cemiterio','',{x:C.x+1900,y:C.y+3400,w:320,d:240,h:0,open:true});
  onStreet('escola','ESCOLA ESTADUAL',{x:C.x-2400,y:C.y+2800,w:260,d:180,h:44,roof:'#1565c0',wall:'#fffde7'});
  onStreet('deposito','DEPÓSITO MOURA',{x:C.x+4800,y:C.y-9000,w:300,d:220,h:62,kind:'warehouse',roof:'#424242',wall:'#bdbdbd'});
  onStreet('pista','',{x:C.x-20000,y:C.y+8000,w:900,d:140,h:0,open:true});
  // garante que todo marcador fique em chão livre (fora de prédios e da água)
  for(const k in PLACES){const pl=PLACES[k];if(!isSolid(tileAt(pl.x,pl.y)))continue;
    let done=false;for(let r=10;r<=400&&!done;r+=10)for(let a=0;a<TAU;a+=Math.PI/12){const x=pl.x+Math.cos(a)*r,y=pl.y+Math.sin(a)*r;
      if(!isSolid(tileAt(x,y))&&!isSolid(tileAt(x+14,y))&&!isSolid(tileAt(x-14,y))&&!isSolid(tileAt(x,y+14))&&!isSolid(tileAt(x,y-14))){pl.x=x;pl.y=y;done=true;break}}}
  // piscina da chácara
  const va=PLACES.vargas;if(va&&va.yard){const[a,b2,c,d]=va.yard;const P=[[lerp(a[0],b2[0],0.6),lerp(a[1],b2[1],0.6)],[lerp(a[0],b2[0],0.9),lerp(a[1],b2[1],0.9)]];const ex=d[0]-a[0],ey=d[1]-a[1];P.push([P[1][0]+ex*0.45,P[1][1]+ey*0.45],[P[0][0]+ex*0.45,P[0][1]+ey*0.45]);rasterPoly(P,k=>{tiles[k]=TW})}
}

// ================== MINIMAPA BASE ==================
let mapImg=null;const MAPK=40; // unidades por pixel
function buildMapImage(){
  mapImg=document.createElement('canvas');mapImg.width=Math.ceil(WW/MAPK);mapImg.height=Math.ceil(WH/MAPK);
  const g=mapImg.getContext('2d');
  g.fillStyle='#7d8a4a';g.fillRect(0,0,mapImg.width,mapImg.height);
  g.scale(1/MAPK,1/MAPK);
  const C={[TP]:'#5f9e46',[TPL]:'#9a958c',[TW]:'#3a86c8',[TS]:'#a9a39a',[TB]:'#3a3340'};
  for(let ty=0;ty<MH;ty+=2)for(let tx=0;tx<MW;tx+=2){const t=tiles[ty*MW+tx];const c=C[t];if(c){g.fillStyle=c;g.fillRect(tx*T,ty*T,T*2,T*2)}}
  g.lineCap='round';g.lineJoin='round';
  for(const w of OSMD.water){g.strokeStyle='#3a86c8';g.lineWidth=w.k===0?150:52;g.beginPath();for(let k=0;k<w.pts.length;k+=2)k?g.lineTo(w.pts[k],w.pts[k+1]):g.moveTo(w.pts[k],w.pts[k+1]);g.stroke()}
  for(const e of RG.edges){g.strokeStyle=e.s===2?'#b8875c':e.c<=2?'#e8e2d0':'#cfcac0';g.lineWidth=Math.max(e.w*1.3,60);g.beginPath();e.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}
  for(const B of BRIDGES){
    g.strokeStyle='#3e4147';g.lineWidth=Math.max(B.w,52);g.beginPath();B.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    g.strokeStyle='#7f878f';g.lineWidth=Math.max(6,B.w*0.08);g.beginPath();B.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
    g.strokeStyle='#f2c94c';g.lineWidth=5;g.beginPath();B.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();
  }
  for(const b of buildings){g.fillStyle=b.kind==='special'||b.label?'#2a2333':'#4a4050';g.beginPath();b.poly.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.fill()}
}
