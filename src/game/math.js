// Dados do mapa: © colaboradores do OpenStreetMap (licença ODbL)

// Prédios: Overture Maps Foundation, a partir do Google Open Buildings (CC BY 4.0) e do OpenStreetMap (ODbL)

// Relevo: dados de elevação Terrarium (Tilezen/Mapzen; SRTM e outras fontes abertas)

// Esqueleto e animações: Mixamo (Adobe), integradas ao jogo. Corpo: malha Y Bot simplificada e recolorida.

// Personagens do jogador (Meshy) com animações próprias + Mixamo redirecionadas.

// Veículos e igreja 3D gerados no Meshy (conta do jogador).

// Texturas: Poly Haven (CC0). Árvore: foto do modelo 3D enviado pelo jogador.
TEXD.bbArvoreMeta={"w": 1.0885278550730044, "y0": -0.005388751757787181, "y1": 1.0831391033152171};

'use strict';

// ================== UTILIDADES ==================
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const rndi=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const dist=(ax,ay,bx,by)=>Math.hypot(bx-ax,by-ay);
const dist2=(ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay;return dx*dx+dy*dy};
function angDiff(a,b){let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fmtMoney(n){return '$'+Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.')}
function hash2(x,y){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
function segD2(ax,ay,bx,by,px,py){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;let t=l2?((px-ax)*dx+(py-ay)*dy)/l2:0;t=t<0?0:t>1?1:t;const qx=ax+dx*t-px,qy=ay+dy*t-py;return qx*qx+qy*qy}
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function polyArea(P){let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2}
