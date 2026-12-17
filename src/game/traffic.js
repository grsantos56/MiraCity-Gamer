// ================== TRÂNSITO ==================
// Cada carro segue um trajeto contínuo (ai.P) e enxerga o que está em cima dele: para atrás do carro da
// frente, para na faixa do semáforo e só entra no cruzamento com a vez reservada e com espaço para sair.
// ai.s = posição no trajeto; ai.J = próximos cruzamentos {K cruzamento, s0 entrada, s1 saída, stop, go}.
const TRF={LOOK:420,GAP:9,BRK:58,HARD:95,CREEP:14};
const boxOf=n=>n.box||(n.box=boxHw(n)+10);
// ---------- montagem do trajeto ----------
function cutLine(L,d){ // tira d unidades do começo
  let a=L[0];
  for(let i=1;i<L.length;i++){
    const b=L[i],l=dist(a[0],a[1],b[0],b[1]);
    if(d<l){const t=d/l;return[[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],...L.slice(i)]}
    d-=l;a=b;
  }
  return L.slice(-2);
}
function lineLen(L){let s=0;for(let i=1;i<L.length;i++)s+=dist(L[i-1][0],L[i-1][1],L[i][0],L[i][1]);return s}
const revLine=L=>L.slice().reverse();
function pushPt(ai,x,y){
  const P=ai.P,q=P[P.length-1];
  if(!q){P.push({x,y,s:0});return}
  const d=dist(q.x,q.y,x,y);if(d<1.5)return;
  P.push({x,y,s:q.s+d});
}
function pickExit(c,u,ei){
  const ai=c.ai,n=RG.nodes[u],from=RG.edges[ei];
  let opts=n.adj.filter(o=>o!==ei);if(!opts.length)opts=[ei];
  if(ai.flee){
    const pl=G.player;let bs=-1,b=opts[0];
    for(const o of opts){const e=RG.edges[o],v=RG.nodes[e.a===u?e.b:e.a],sc=dist(v.x,v.y,pl.x,pl.y)+rnd(0,500);if(sc>bs){bs=sc;b=o}}
    return b;
  }
  const I=from.b===u?from.pts:revLine(from.pts),m=I.length,hx=I[m-1][0]-I[m-2][0],hy=I[m-1][1]-I[m-2][1],hl=Math.hypot(hx,hy)||1;
  let tot=0;const ws=opts.map(o=>{const e=RG.edges[o],P=e.a===u?e.pts:revLine(e.pts),dx=P[1][0]-P[0][0],dy=P[1][1]-P[0][1];
    const w=0.6+Math.max(0,(dx*hx+dy*hy)/(hl*(Math.hypot(dx,dy)||1)))*2+(e.c<=2?0.6:0);tot+=w;return w});
  let r=Math.random()*tot;for(let i=0;i<opts.length;i++){r-=ws[i];if(r<=0)return opts[i]}
  return opts[0];
}
// acrescenta a faixa atual até o próximo nó e a curva que leva à rua seguinte
function extendPath(c){
  const ai=c.ai,e=RG.edges[ai.ei],u=ai.node,n=RG.nodes[u];
  const out=pickExit(c,u,ai.ei),f=RG.edges[out],fw=f.a===u,uturn=out===ai.ei;
  let A=ai.lane,B=laneOf(f,fw);
  const K=n.cl,junc=!!K,la=lineLen(A),lb=lineLen(B);
  let r=junc?boxOf(n):uturn?34:Math.min(26,e.hw*0.6);
  const rin=Math.min(r,e.len*0.45,Math.max(la-3,la*0.3)),rout=Math.min(r,lb*0.45);
  A=revLine(cutLine(revLine(A),rin));B=cutLine(B,rout);
  for(const p of A)pushPt(ai,p[0],p[1]);
  const P=ai.P,s0=P[P.length-1].s,m=A.length,p0=A[m-1],p1=B[0];
  const a0=Math.atan2(p0[1]-A[m-2][1],p0[0]-A[m-2][0]),a1=Math.atan2(B[1][1]-p1[1],B[1][0]-p1[0]);
  const k=dist(p0[0],p0[1],p1[0],p1[1])*(uturn?0.75:0.39),turn=Math.abs(angDiff(a1,a0)),N=turn<0.12?2:uturn?10:7;
  const c0=[p0[0]+Math.cos(a0)*k,p0[1]+Math.sin(a0)*k],c1=[p1[0]-Math.cos(a1)*k,p1[1]-Math.sin(a1)*k];
  for(let i=1;i<=N;i++){const t=i/N,q=1-t,w0=q*q*q,w1=3*q*q*t,w2=3*q*t*t,w3=t*t*t;
    pushPt(ai,w0*p0[0]+w1*c0[0]+w2*c1[0]+w3*p1[0],w0*p0[1]+w1*c0[1]+w2*c1[1]+w3*p1[1])}
  if(junc){
    const j=ai.J[ai.J.length-1],s1=P[P.length-1].s;
    if(j&&j.K===K&&!j.end){j.s1=s1;j.out=out;j.key+='>'+out} // ainda dentro do mesmo cruzamento
    else ai.J.push({K,in:ai.ei,out,key:ai.ei+'>'+out,s0,s1,stop:s0-(K.light?14:4),go:false,t0:0});
    const v=RG.nodes[fw?f.b:f.a];if(v.cl!==K||f.len>271)ai.J[ai.J.length-1].end=true;
  }
  ai.ei=out;ai.fw=fw;ai.node=fw?f.b:f.a;ai.lane=B;
  ai.cr.push([P[P.length-1].s,ai.mode==='cruise'?null:cruiseFor(f)]);
}
function setTraffic(c,ei,fw,k){
  const e=RG.edges[ei],L=laneOf(e,fw)||e.lf;
  const ai=c.ai={mode:'traffic',ei,fw,node:fw?e.b:e.a,P:[],J:[],cr:[],s:0,i:0,wait:0,stuck:0,rev:0,shift:0,panic:0,cruise:cruiseFor(e)};
  // começa no ponto da faixa ao lado do carro
  let bd=1e18,bi=1,bt=0;
  for(let i=1;i<L.length;i++){const a=L[i-1],b=L[i],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((c.x-a[0])*dx+(c.y-a[1])*dy)/(dx*dx+dy*dy||1),0,1),d=dist2(c.x,c.y,a[0]+dx*t,a[1]+dy*t);if(d<bd){bd=d;bi=i;bt=t}}
  const a=L[bi-1],b=L[bi];
  ai.lane=[[lerp(a[0],b[0],bt),lerp(a[1],b[1],bt)],...L.slice(bi)];
  if(lineLen(ai.lane)<3){const d=Math.atan2(b[1]-a[1],b[0]-a[0]);ai.lane=[[b[0]-Math.cos(d)*4,b[1]-Math.sin(d)*4],b]}
}
function trafficFromHere(c){
  const r=nearestRoad(c.x,c.y,3000,e=>e.main);
  if(!r){c.ai={mode:'parked'};return}
  const keep=c.ai&&c.ai.flee,fw=(Math.cos(c.a)*r.dir[0]+Math.sin(c.a)*r.dir[1])>=0;
  setTraffic(c,r.e,fw);
  if(keep){c.ai.flee=true;c.ai.mode='flee'}
}
// ---------- posição no trajeto ----------
function pathNear(P,x,y,i0,i1){
  let bd=1e18,o=null;
  for(let i=Math.max(1,i0);i<=i1&&i<P.length;i++){
    const a=P[i-1],b=P[i],dx=b.x-a.x,dy=b.y-a.y,l=b.s-a.s||1;
    const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(l*l),0,1),px=a.x+dx*t,py=a.y+dy*t,d=dist2(x,y,px,py);
    if(d<bd){bd=d;o={i,s:a.s+l*t,ux:dx/l,uy:dy/l,lat:-(x-px)*dy/l+(y-py)*dx/l,d:0}}
  }
  if(o)o.d=Math.sqrt(bd);
  return o;
}
function pathAt(P,i,s){
  while(i<P.length-1&&P[i].s<s)i++;
  const a=P[i-1],b=P[i],t=clamp((s-a.s)/(b.s-a.s||1),0,1);
  return{x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),ux:(b.x-a.x)/(b.s-a.s||1),uy:(b.y-a.y)/(b.s-a.s||1)};
}
// velocidade que as curvas à frente permitem
function curveCap(c,sp){
  const ai=c.ai,P=ai.P,lat=physOf(c).mu*PH.GRIP*PH.G*0.42;
  for(let i=ai.i;i<P.length-1;i++){
    const ds=P[i].s-ai.s;if(ds>240)break;
    const a=P[i-1],b=P[i],d=P[i+1];
    const turn=Math.abs(angDiff(Math.atan2(d.y-b.y,d.x-b.x),Math.atan2(b.y-a.y,b.x-a.x)));if(turn<0.05)continue;
    const R=Math.max(14,Math.min(70,(d.s-a.s)/2)/turn),v=Math.max(30,Math.sqrt(lat*R));
    sp=Math.min(sp,Math.sqrt(v*v+2*TRF.BRK*Math.max(0,ds-6)));
  }
  return sp;
}
const stopCap=d=>d<=0?0:Math.min(Math.sqrt(2*TRF.BRK*d),d*2.2+3);
// ---------- o que há no caminho ----------
// devolve o obstáculo mais próximo {gap, v, o}; de passagem, guarda os carros que estão sobre o trajeto
function scanPath(c,range){
  const ai=c.ai,P=ai.P,hw=c.spec.wid/2,front=ai.s+c.spec.len/2;let best=null;
  const cars=ai.seen=[];
  let i1=ai.i;while(i1<P.length-1&&P[i1].s<ai.s+range)i1++;
  for(const o of G.cars){
    if(o===c)continue;
    if(dist2(o.x,o.y,c.x,c.y)>(range+60)*(range+60))continue;
    if(o.zc!==undefined&&c.zc!==undefined&&Math.abs(o.zc-c.zc)>22)continue;
    const q=pathNear(P,o.x,o.y,ai.i,i1);if(!q||q.s<=ai.s+1)continue;
    const ca=Math.abs(Math.cos(o.a)*q.ux+Math.sin(o.a)*q.uy),sa=Math.sqrt(Math.max(0,1-ca*ca));
    const ol=o.spec.len/2,ow=o.spec.wid/2,side=sa*ol+ca*ow,lon=ca*ol+sa*ow;
    if(q.s-lon-front<-8&&Math.abs(q.lat-ai.shift)>hw*0.8)continue;   // já está ao lado
    if(q.d>side+hw+3+Math.abs(ai.shift)||Math.abs(q.lat-ai.shift)>side+hw+3)continue;
    const v=(o.vx||0)*q.ux+(o.vy||0)*q.uy,h={gap:q.s-lon-front,v:Math.max(0,v),o,s:q.s,lon,lat:q.lat,side};
    cars.push(h);if(!best||h.gap<best.gap)best=h;
  }
  // pedestres na pista
  c.obPed=null;
  for(const p of G.peds){
    if(!p.alive||p.car||dist2(p.x,p.y,c.x,c.y)>120*120)continue;
    const q=pathNear(P,p.x,p.y,ai.i,i1);if(!q||q.s<=ai.s||q.s-ai.s>100||Math.abs(q.lat-ai.shift)>hw+8||q.d>hw+30)continue;
    const gap=q.s-front-5;if(gap<-4)continue;if(gap>30){const t=tileAt(p.x,p.y);if(t!==TR&&t!==TSA)continue}
    if(!best||gap<best.gap){best={gap,v:0,o:p,ped:true,lat:q.lat,side:6,lon:4,s:q.s};c.obPed=p}
    if(p.pk==='player')c.blockedByPlayer=true;
  }
  return best;
}
// ---------- semáforo ----------
function lightFor(K,ei){return K.light?lightColor(K,K.light.grp[ei]||0):'none'}
// ---------- vez no cruzamento ----------
// dois trajetos se cruzam? (resultado guardado por par de movimentos)
function movePts(c,j){const P=c.ai.P,o=[];let i=c.ai.i;while(i>1&&P[i-1].s>j.s0-16)i--;for(let s=j.s0-16;s<=j.s1+16;s+=7){while(i<P.length-1&&P[i].s<s)i++;if(i<P.length&&i>0&&P[i-1].s<=s+7)o.push(pathAt(P,i,s))}return o}
function movesCross(n,a,ja,b,jb){
  if(ja.in===jb.in)return false;                    // mesma fila: um segue o outro
  if(ja.out===jb.out)return true;
  const C=n.cx||(n.cx={}),k=ja.key<jb.key?ja.key+'|'+jb.key:jb.key+'|'+ja.key;
  if(C[k]!==undefined)return C[k];
  const A=ja.pts||(ja.pts=movePts(a,ja)),B=jb.pts||(jb.pts=movePts(b,jb));
  if(A.length<4||B.length<4)return true;
  let r=false;for(const p of A){for(const q of B)if(dist2(p.x,p.y,q.x,q.y)<27*27){r=true;break}if(r)break}
  return C[k]=r;
}
// alguém que já tem a vez, mas está parado esperando justamente este carro, não conta
const holds=(c,o)=>o.c!==c&&!(o.c.speed<4&&o.c.ai.ob===c);
function occList(n){
  const L=n.occ||(n.occ=[]);
  for(let i=L.length-1;i>=0;i--){const{c,j}=L[i];
    if(j.done||!j.go||c.dead||!c.driver||!c.ai.J||!c.ai.J.includes(j)||!G.cars.includes(c))L.splice(i,1)}
  return L;
}
// há lugar para o carro inteiro depois do cruzamento?
function exitFree(c,j,n){
  let need=c.spec.len+16;
  for(const{c:o,j:jo}of occList(n))if(o!==c&&jo.out===j.out&&(!o.ai||o.ai.s<jo.s1+o.spec.len/2))need+=o.spec.len+14;
  for(const h of c.ai.seen)if(h.v<14&&h.s>j.s0-10&&h.s-h.lon-j.s1<need)return false;
  return true;
}
function askTurn(c,j,n,ahead){
  const ai=c.ai,st=lightFor(n,j.in),d=j.stop-(ai.s+c.spec.len/2);
  const canStop=d>0&&d>c.speed*c.speed/(2*TRF.HARD);
  if(st==='red'||st==='yellow'&&canStop){j.ok=false;ai.why='sinal';return false}
  if(!j.t0)j.t0=G.clock;
  if(!ahead)return false;                           // ainda não é o primeiro da fila
  if(!exitFree(c,j,n)){j.ok=false;ai.why='saida';return false}
  // cruzamentos colados: só entra se também puder passar pelo próximo
  const nx=ai.J[ai.J.indexOf(j)+1];
  if(nx&&nx.stop-j.s1<c.spec.len+8&&!nx.go){
    const n2=nx.K,s2=lightFor(n2,nx.in);
    if((s2==='red'||s2==='yellow')&&(ai.wait||0)<15){j.ok=false;ai.why='sinal2';return false}
    if(occList(n2).some(o=>holds(c,o)&&movesCross(n2,c,nx,o.c,o.j))){j.ok=false;ai.why='colado';return false}
  }
  j.ok=true;j.tick=G.clock;
  const Q=n.q||(n.q=[]);if(!Q.some(q=>q.j===j))Q.push({c,j});
  for(const o of occList(n))if(holds(c,o)&&movesCross(n,c,j,o.c,o.j)){ai.why='vez';return false}
  // quem chegou antes e também pode ir tem preferência
  for(let i=Q.length-1;i>=0;i--){const q=Q[i];
    if(q.j.go||q.j.done||!q.j.ok||G.clock-q.j.tick>0.3){if(q.j!==j)Q.splice(i,1);continue}
    if(q.c!==c&&q.j.t0<j.t0-(n.light?5:0)&&movesCross(n,c,j,q.c,q.j)){ai.why='fila';return false}}
  // quem não segue as regras (jogador, perseguição) passando pelo cruzamento
  if((ai.wait||0)<6)for(const o of G.cars){
    if(o===c||o.dead||!o.driver||o.ai.J&&o.driver.pk!=='player'&&!o.ai.flee)continue;
    const tx=n.x-o.x,ty=n.y-o.y,dn=Math.hypot(tx,ty);
    if(o.speed>15&&dn<75+o.speed*1.1&&(dn<75||tx*o.vx+ty*o.vy>0.6*dn*o.speed)){ai.why='passagem';return false}}
  return true;
}
// distância até onde é preciso parar (1e9 = caminho livre)
function junctionStop(c,ob){
  const ai=c.ai,front=ai.s+c.spec.len/2,rear=ai.s-c.spec.len/2;
  while(ai.J.length&&rear>ai.J[0].s1+2){ai.J[0].done=true;ai.J.shift()}
  if(ai.flee||ai.panic>0){for(const j of ai.J)j.go=false;return 1e9}
  for(const j of ai.J){
    const n=j.K,d=j.stop-front;
    if(d>Math.max(90,c.speed*c.speed/(2*TRF.BRK)+50))break;
    if(front>j.s0-5){ // já entrou: termina de passar
      if(!j.go){j.go=true;occList(n).push({c,j})}
      continue}
    if(j.go){ // ganhou a vez mas o sinal fechou antes de entrar
      const st=lightFor(n,j.in);
      if((st==='red'||st==='yellow')&&d>0&&d>c.speed*c.speed/(2*TRF.HARD)){j.go=false;occList(n)}
      else continue;
    }
    if(askTurn(c,j,n,!ob||ob.gap>d-4)){j.go=true;j.t=G.clock;occList(n).push({c,j});continue}
    return d;
  }
  return 1e9;
}
// ---------- direção ----------
function aiTraffic(c,dt){
  const ai=c.ai;
  if(!ai.P){trafficFromHere(c);return}
  if(aiStuck(c,dt,0))return;
  let g=0;while((!ai.P.length||ai.P[ai.P.length-1].s-ai.s<TRF.LOOK||ai.J.length&&!ai.J[ai.J.length-1].end)&&g++<14)extendPath(c);
  const P=ai.P;
  while(P.length>30&&ai.i>14){P.splice(0,10);ai.i-=10}
  const q=pathNear(P,c.x,c.y,ai.i-1||1,ai.i+5);
  if(!q||q.d>130){trafficFromHere(c);return}
  if(q.s>=ai.s-30){ai.s=q.s;ai.i=q.i}
  while(ai.cr.length&&ai.cr[0][0]<ai.s){const v=ai.cr.shift()[1];if(v&&!ai.flee)ai.cruise=v}
  let sp=ai.flee?c.spec.max*0.88:ai.cruise*(ai.panic>0?1.9:1);
  if(ai.panic>0)ai.panic-=dt;
  sp=curveCap(c,sp);
  c.blockedByPlayer=false;ai.why='';
  const ob=ai.flee?null:scanPath(c,clamp(70+c.speed*c.speed/(2*TRF.BRK),130,330));
  const jd=junctionStop(c,ob);
  if(jd<1e8)sp=Math.min(sp,stopCap(jd));
  if(ob&&!(ai.squeeze>G.clock&&!ob.ped)){
    let gap=ob.gap-TRF.GAP;
    // dois carros se esperando: o mais antigo passa devagar
    const o=ob.o;
    // frente a frente no meio do cruzamento: um dos dois se espreme e passa
    if(!ob.ped&&ai.wait>7&&o.driver&&o.ai.J&&o.speed<6&&Math.cos(o.a-c.a)<0.5&&c.id<o.id)ai.squeeze=G.clock+4;
    if(!ob.ped&&ai.wait>2.5&&ob.gap>1.5&&o.ai&&o.ai.ob===c&&c.id<o.id)gap=Math.max(gap,4);
    const v=gap<=0?(ob.v<4?0:ob.v*0.8):Math.min(Math.sqrt(ob.v*ob.v+2*TRF.BRK*gap),ob.v+gap*1.6+2);
    if(v<sp){sp=v;if(jd>=1e8||jd>ob.gap)ai.why=ob.ped?'pessoa':'carro'}
  }
  if(ai.squeeze>G.clock)sp=Math.min(sp,22);
  ai.ob=ob&&!ob.ped&&ob.gap<30?ob.o:null;
  goAround(c,ob,dt);
  // mira num ponto à frente do trajeto
  const aim=pathAt(P,ai.i,ai.s+clamp(15+c.speed*0.24,17,70));
  driveToward(c,aim.x-aim.uy*ai.shift,aim.y+aim.ux*ai.shift,sp);
  if(sp<1)c.throttle=c.vf>5?-1:0;
  honkPed(c,dt);
  if(c.speed<6)ai.wait+=dt;else ai.wait=0;
  if(c.blockedByPlayer&&ai.wait>1.2&&c.hornT<=0){c.hornT=rnd(2,4);sfx('horn',c.x,c.y,0.6)}
  c.hornT-=dt;
  aiStuck(c,dt,sp);
}
// desvia de carro quebrado, abandonado ou parado pelo jogador
function goAround(c,ob,dt){
  const ai=c.ai;let want=0;
  const still=ob&&(ob.ped?ob.o.pk==='player'&&!ob.o.moving:ob.o.speed<3&&(ob.o.dead||!ob.o.driver||ob.o.driver.pk==='player'||!ob.o.ai.J));
  if(still&&ob.gap<70)ai.block=(ai.block||0)+dt;else if(!ai.pass)ai.block=0;
  if(ai.block>1.5&&!ai.pass&&still){
    const need=ob.side+c.spec.wid/2+6;
    for(const t of[ob.lat-need,ob.lat+need]){ // primeiro pela esquerda
      if(Math.abs(t)>58)continue;
      const free=!G.cars.some(o=>{if(o===c||o===ob.o||dist2(o.x,o.y,c.x,c.y)>260*260)return false;const q=pathNear(ai.P,o.x,o.y,ai.i,ai.i+12);return q&&q.s>ai.s-10&&Math.abs(q.lat-t)<o.spec.wid/2+c.spec.wid/2+4});
      if(free){ai.pass={t,s:ob.s+ob.lon+c.spec.len*0.6,until:G.clock+9};break}
    }
  }
  if(ai.pass){want=ai.pass.t;if(ai.s>ai.pass.s||G.clock>ai.pass.until){ai.pass=null;ai.block=0;want=0}}
  ai.shift+=clamp(want-ai.shift,-45*dt,45*dt);
}
// pedestre na pista: buzina e ele sai da frente
function honkPed(c,dt){
  const ai=c.ai,pp=c.obPed;
  if(pp&&pp.pk!=='player'&&c.speed<45&&!ai.flee){ai.pedT=(ai.pedT||0)+dt;
    if(ai.pedT>1.4){ai.pedT=0;if(c.hornT<=0){c.hornT=rnd(2,4);sfx('horn',c.x,c.y,0.5)}
      const fx=Math.cos(c.a),fy=Math.sin(c.a),s=(-(pp.x-c.x)*fy+(pp.y-c.y)*fx)>=0?1:-1;
      pp.kx+=-fy*s*95;pp.ky+=fx*s*95;pp.dodged=1.2;if(pp.wps&&pp.wps.length)pp.wps.shift()}}
  else ai.pedT=0;
}
