// Desenho do chão de um bloco. Módulo usado pelo jogo e pelo worker (ground/worker.js):
// não pode depender de nada do jogo, só do que recebe por parâmetro.
const TAU=Math.PI*2;
export const T=20; // tamanho do quadrado do mapa (10 unidades = 1 metro)
export const TG=0,TR=1,TS=2,TB=3,TSA=4,TW=5,TP=6,TPL=7,TF=8;
export const CH=32,CHP=CH*T,CRES=0.8; // quadrados por bloco, tamanho do bloco e resolução média

export function hash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
export function offsetLine(pts,off){
  const out=[];const n=pts.length;
  for(let i=0;i<n;i++){
    let nx=0,ny=0;
    if(i>0){const dx=pts[i][0]-pts[i-1][0],dy=pts[i][1]-pts[i-1][1],l=Math.hypot(dx,dy)||1;nx+=-dy/l;ny+=dx/l}
    if(i<n-1){const dx=pts[i+1][0]-pts[i][0],dy=pts[i+1][1]-pts[i][1],l=Math.hypot(dx,dy)||1;nx+=-dy/l;ny+=dx/l}
    const l=Math.hypot(nx,ny)||1;let k=off/l*((i>0&&i<n-1)?2/Math.max(0.6,l):1);
    if(i===0||i===n-1)k=off/l;
    out.push([pts[i][0]+nx*k,pts[i][1]+ny*k]);
  }
  return out;
}
// padrão de textura em unidades do mundo (o chão é desenhado em coordenadas do mundo)
function gpat(g,imgs,k,size){
  const im=imgs[k];if(!im)return null;
  const p=g.createPattern(im,'repeat');if(!p)return null;
  const s=size/im.width;try{p.setTransform(new DOMMatrix([s,0,0,s,0,0]))}catch(e){}
  return p;
}
// variação suave do cerrado, de 0 (terra exposta) a 1 (mato verde); x,y em quadrados do mapa
export function groundNoise(x,y){
  const v=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
    return(hash2(i,j)*(1-a)+hash2(i+1,j)*a)*(1-b)+(hash2(i,j+1)*(1-a)+hash2(i+1,j+1)*a)*b};
  return v(x/7,y/7)*0.65+v(x/2.6+50,y/2.6)*0.35;
}
// manchas de terra e de mato: imagem pequena ampliada, com borda extra para emendar com os blocos vizinhos
function groundTint(g,cx,cy){
  const N=CH+2,c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(N,N):Object.assign(document.createElement('canvas'),{width:N,height:N});
  const q=c.getContext('2d'),d=q.createImageData(N,N),a=d.data;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const n=groundNoise(cx*CH+i-0.5,cy*CH+j-0.5),o=(j*N+i)*4,C=n<0.36?[126,98,64]:n<0.6?[138,154,75]:[104,134,58];
    a[o]=C[0];a[o+1]=C[1];a[o+2]=C[2];a[o+3]=255*(n<0.36?0.1+Math.min(1,(0.36-n)/0.14)*0.3:0.1+Math.min(1,(n-0.36)/0.14)*0.2);
  }
  q.putImageData(d,0,0);g.drawImage(c,(cx*CH-1)*T,(cy*CH-1)*T,N*T,N*T);
}
function strokePts(g,P){g.beginPath();for(let i=0;i<P.length;i++)i?g.lineTo(P[i][0],P[i][1]):g.moveTo(P[i][0],P[i][1]);g.stroke()}
// env: {img: texturas do chão, trees: há árvores 3D, tget: tipo do quadrado (tx,ty), L: o que existe no bloco}
export function renderChunk(g,cx,cy,res,env){
  const{img,trees,tget,L}=env;
  res=res||CRES;g.scale(res,res);g.translate(-cx*CHP,-cy*CHP);
  const tx0=cx*CH,ty0=cy*CH;
  // texturas reais (CC0): grama, terra vermelha, calçada, asfalto, paralelepípedo
  const PG=gpat(g,img,'grama',110),PT=gpat(g,img,'terra',90),PC=gpat(g,img,'calcada',36),PA=gpat(g,img,'asfalto',70),PP=gpat(g,img,'paralelepipedo',34);
  if(PG){g.fillStyle=PG;g.fillRect(cx*CHP,cy*CHP,CHP,CHP);groundTint(g,cx,cy)}
  for(let ty=ty0;ty<ty0+CH;ty++)for(let tx=tx0;tx<tx0+CH;tx++){
    const t=tget(tx,ty),x=tx*T,y=ty*T,h=hash2(tx,ty);
    switch(t){
      case TP:if(PG){g.globalAlpha=0.4;g.fillStyle=h<0.5?'#4f9a35':'#5aa040';g.fillRect(x,y,T,T);g.globalAlpha=1}else{g.fillStyle=h<0.5?'#5f9a40':'#64a045';g.fillRect(x,y,T,T)}if(h<0.06){g.fillStyle='#fff4a3';g.fillRect(x+h*200,y+8,3,3)}break;
      case TPL:g.fillStyle=PC||(h<0.5?'#b3aca0':'#aea79b');g.fillRect(x,y,T,T);g.fillStyle='rgba(0,0,0,0.05)';g.fillRect(x,y,T,1);break;
      case TB:g.fillStyle='#4a4444';g.fillRect(x,y,T,T);break;
      case TW:g.fillStyle='#2f7fb0';g.fillRect(x,y,T,T);break;
      case TF:if(PG){g.globalAlpha=0.45;g.fillStyle='#3f5b22';g.fillRect(x,y,T,T);g.globalAlpha=1}else{g.fillStyle='#4f6b2c';g.fillRect(x,y,T,T)}break;
      default:{ // cerrado: capim, terra vermelha
        const n=hash2(Math.floor(tx/4),Math.floor(ty/4));
        if(PG)break; // já colorido por groundTint
        g.fillStyle=n<0.18?'#a98a52':n<0.55?'#8a9a4b':n<0.8?'#93a052':'#7f9346';g.fillRect(x,y,T,T)
        if(h<0.3){g.fillStyle=h<0.12?'#b07a4a':'#6f8a3a';g.beginPath();g.ellipse(x+h*40+2.5,y+(1-h)*14+2,3,2,h*20,0,6.2832);g.fill()}
      }
    }
  }
  if(!L)return;
  g.lineCap='round';g.lineJoin='round';
  // rios
  for(const w of L.water){g.strokeStyle='#8a7048';g.lineWidth=w.k===0?190:70;strokePts(g,w.P)}
  for(const w of L.water){g.strokeStyle='#2f7fb0';g.lineWidth=w.k===0?150:52;strokePts(g,w.P)}
  for(const w of L.water){g.strokeStyle='rgba(255,255,255,0.12)';g.lineWidth=4;g.setLineDash([30,60]);strokePts(g,w.P);g.setLineDash([])}
  // trilhas
  for(const p of L.paths){g.strokeStyle=PT||'#b48552';g.lineWidth=22;strokePts(g,p.P)}
  // acostamento de terra / calçadas
  for(const e of L.edges){if(e.urban){g.strokeStyle=PC||'#c2bbae';g.lineWidth=e.w+48;strokePts(g,e.pts)}else if(e.s!==2){g.strokeStyle=PT||'#a88458';g.lineWidth=e.w+26;strokePts(g,e.pts)}}
  for(const e of L.edges){if(e.urban){g.strokeStyle='#8e877c';g.lineWidth=e.w+8;strokePts(g,e.pts)}}
  // pistas
  for(const e of L.edges){
    g.strokeStyle=e.s===2?(PT||'#b8784b'):e.s===1?(PP||'#8e8a83'):(PA||'#3e4147');g.lineWidth=e.w;strokePts(g,e.pts);
  }
  // textura: bloquetes e terra
  for(const e of L.edges){
    if(e.s===1&&!PP){g.strokeStyle='rgba(255,255,255,0.07)';g.lineWidth=e.w-14;g.setLineDash([6,10]);strokePts(g,e.pts);g.setLineDash([])}
    if(e.s===2){g.strokeStyle='rgba(90,50,25,0.18)';g.lineWidth=8;const off=e.hw*0.45;for(const sd of[-1,1]){strokePts(g,offsetLine(e.pts,off*sd))}}
  }
  // faixa central (via dupla em todas as pistas asfaltadas)
  for(const e of L.edges){
    if(e.s!==0)continue;
    g.strokeStyle=e.c<=1?'#f2c94c':'#e8e3d6';g.lineWidth=4;g.setLineDash(e.c<=1?[]:[46,56]);strokePts(g,e.pts);g.setLineDash([]);
    g.strokeStyle='rgba(255,255,255,0.72)';g.lineWidth=3;for(const sd of[-1,1])strokePts(g,offsetLine(e.pts,sd*(e.hw-7)));
  }
  // esconde a pista pintada só no vão (onde o tabuleiro está acima do vale)
  for(const b of L.bridges||[]){
    g.strokeStyle=PG||'#8a9a4b';g.lineWidth=b.w+44;g.lineCap='round';
    const H=b.H,Gn=b.G,P=b.P;if(!H||!Gn||H.length!==P.length){strokePts(g,P);continue}
    for(let i=1;i<P.length;i++){
      if(Math.max(H[i]-Gn[i],H[i-1]-Gn[i-1])<10)continue;
      g.beginPath();g.moveTo(P[i-1][0],P[i-1][1]);g.lineTo(P[i][0],P[i][1]);g.stroke();
    }
  }
  // sombras das árvores
  for(const o of L.decor){if(o.type==='lamp'||o.type==='tlight'||!o.s)continue;const s=o.s;g.fillStyle=o.type==='tree'&&trees?'rgba(0,0,0,0.16)':'rgba(0,0,0,0.2)';g.beginPath();g.arc(o.x+s*0.4,o.y+s*0.35,s*(o.type==='palm'?0.85:1.1),0,TAU);g.fill()}
}
