// ================== FÍSICA DOS VEÍCULOS ==================
// Escala: 10 unidades = 1 m, então a gravidade real (9,8 m/s²) vale 98 u/s².
// Pneus com aderência limitada (derrapagem, carro que "sai de frente" ou "de traseira"),
// transferência de peso, freio com limite de atrito (ABS), marchas, suspensão com mola e
// amortecedor, saltos, capotagem (caixa rígida que tomba sobre as arestas) e batidas com
// impulso, atrito e momento de inércia.
const PH={G:98,GRAV:150,GRIP:1.45,BRAKE:1.22,DMAX:0.98,K:95,C:8.5,KR:105,CR:8,KP:90,CP:8.5,STEP:1/120,ACC:0.7};
const PH_MU={compacto:1,seda:1,esportivo:1.12,muscle:0.96,picape:0.92,van:0.88,taxi:1,policia:1.06,hilux:0.97,sw4:0.98,gol:1,pop:1.04,trator:0.95,unoz:1.06,uno:0.95,moto:1.08,blindado:0.92};
const PH_RWD={esportivo:1,muscle:1,policia:1,hilux:1,sw4:1,trator:1,picape:1,van:1,blindado:1};
const PH_GEAR=[0,0.2,0.38,0.56,0.76,1.06],PH_GPOW=[1,0.86,0.75,0.65,0.57];
function physOf(c){
  if(c.P)return c.P;
  const s=c.spec,mk=typeof m3dKey==='function'?m3dKey(c.type):null;
  const hgt=s.moto?s.len*0.7:(mk?M3D[mk].dims[1]*s.len:s.len*0.42);
  const P={l:s.len/2,w:s.wid/2,hh:hgt/2,hgt,Lb:s.len*0.62,mu:PH_MU[c.type]||1,rwd:!!PH_RWD[c.type],moto:!!s.moto};
  P.k2y=(s.len*s.len+s.wid*s.wid)/12;        // inércia de giro (guinada) por unidade de massa
  P.k2r=(P.w*P.w+P.hh*P.hh)*1.33;            // inércia de rolagem em torno da aresta
  P.k2p=(P.l*P.l+P.hh*P.hh)*1.33;            // inércia de arfagem
  P.sag=PH.GRAV/PH.K;                         // quanto a suspensão afunda parada
  return c.P=P;
}
// distância do centro da carroceria até o canto mais baixo, para uma atitude (arfagem th, rolagem ph)
function carU(P,th,ph){return P.l*Math.abs(Math.sin(th))+(P.hh*Math.abs(Math.cos(ph))+P.w*Math.abs(Math.sin(ph)))*Math.abs(Math.cos(th))}
function surfMu(x,y){const t=tileAt(x,y);return t===TR?1:t===TS||t===TP||t===TPL?0.95:t===TSA?0.72:0.66}
function carUpY(c){return Math.cos(c.th||0)*Math.cos(c.ph||0)}
function carInit(c,P){
  const g=surfH(c.x,c.y);c.zc=g+P.hh;c.vz=0;c.ph=0;c.th=0;c.phv=0;c.thv=0;c._g=undefined;c.av=c.av||0;
  c.gear=1;c.rpm=0;c.shiftT=0;c._wt=0;c.aLat=0;c.aLong=0;c.sMu=surfMu(c.x,c.y);c._sT=0;c.air=0;c.wheels=true;
}
function carPhysics(c,dt){
  const P=physOf(c);
  if(c.zc===undefined)carInit(c,P);
  c._sT-=dt;if(c._sT<=0){c._sT=0.2;c.sMu=surfMu(c.x,c.y)}
  const n=Math.max(1,Math.ceil(dt/PH.STEP)),h=dt/n;
  c._land=0;
  for(let i=0;i<n;i++){carStep(c,P,h);carWorldCollide(c,P)}
  c.speed=Math.hypot(c.vx,c.vy);
  c.vf=c.vx*Math.cos(c.a)+c.vy*Math.sin(c.a);
  if(!c.wheels)c.air+=dt;else c.air=0;
  // pouso forte / lataria raspando
  if(c._land>55){
    const k=Math.min(1,c._land/260);
    sparks(c.x,c.y,Math.min(14,c._land/22|0));
    for(const f of[-1,1])for(const s of[-1,1])tireDust(c,f,s);
    if(c._land>150)carDamage(c,(c._land-150)*0.25,null);
    if(c.driver&&c.driver.pk==='player'){sfx('crash',c.x,c.y,k*0.8);G.cam.shake=Math.max(G.cam.shake,k*7)}
  }
  // carro capotado ou de lado: motorista da IA abandona
  const up=carUpY(c);c.flip=up<-0.5;c.side=!c.flip&&up<0.45;
  if((c.flip||c.side)&&c.driver&&c.driver.pk!=='player'&&c.speed<40&&Math.abs(c.phv)<1){c.upT=(c.upT||0)+dt;if(c.upT>0.8){bailOut(c,true);c.upT=0}}else c.upT=0;
  // marcas de pneu e fumaça
  const fx=Math.cos(c.a),fy=Math.sin(c.a);
  if(c.skidding&&!c.dead&&c.wheels){
    const off=c.spec.len/2-6,w=c.spec.wid/2-3;
    const rx=c.x-fx*off,ry=c.y-fy*off;
    const L=[rx-fy*w,ry+fx*w],Rr=[rx+fy*w,ry-fx*w];
    if(c.skidL&&dist2(c.skidL[0],c.skidL[1],L[0],L[1])>36){decal({type:'skid',x:c.skidL[0],y:c.skidL[1],x2:L[0],y2:L[1],life:16});decal({type:'skid',x:c.skidR[0],y:c.skidR[1],x2:Rr[0],y2:Rr[1],life:16});c.skidL=L;c.skidR=Rr}
    else if(!c.skidL){c.skidL=L;c.skidR=Rr}
    if(Math.random()<(c.spin?0.4:0.22))tireDust(c,-1,Math.random()<0.5?-1:1);
  }else c.skidL=null;
}
// poeira leve e rente ao chão, saindo de um pneu (f: frente/trás, s: lado); cor de terra fora do asfalto
function tireDust(c,f,s){
  const fx=Math.cos(c.a),fy=Math.sin(c.a),o=f*c.spec.len*0.31,w=c.spec.moto?0:s*(c.spec.wid/2-3);
  part(c.x+fx*o-fy*w,c.y+fy*o+fx*w,rnd(-6,6)-c.vx*0.05,rnd(-6,6)-c.vy*0.05,0.45,rnd(2.5,4),(c.sMu||1)<0.9?'rgba(176,140,104,0.2)':'rgba(215,212,206,0.15)','dust');
}
function carStep(c,P,h){
  const s=c.spec,ca=Math.cos(c.a),sa=Math.sin(c.a);
  // chão sob as quatro rodas (inclui pontes)
  const hl=P.l*0.78,hw=P.w*0.8;
  const hf=surfH(c.x+ca*hl,c.y+sa*hl),hb=surfH(c.x-ca*hl,c.y-sa*hl),hL=surfH(c.x+sa*hw,c.y-ca*hw),hR=surfH(c.x-sa*hw,c.y+ca*hw);
  const g=(hf+hb+hL+hR)*0.25,gp=Math.atan2(hf-hb,2*hl),gr=Math.atan2(hL-hR,2*hw);
  if(c._g===undefined||Math.abs(g-c._g)>30){c._g=g;if(c.zc<g+P.hh-2||c.zc>g+P.hh+60){c.zc=g+P.hh;c.vz=0}}
  const vzG=clamp((g-c._g)/h,-150,150);c._g=g;   // degrau no chão não vira catapulta
  const thR=c.th-gp,phR=c.ph-gr;
  const upright=Math.abs(phR)<0.55&&Math.abs(thR)<0.5;
  const pw=g+P.hh+P.sag-c.zc;                 // compressão da suspensão (>0: rodas no chão)
  const down=P.moto&&c.down;
  const wheels=upright&&pw>0&&!down;
  c.wheels=wheels;
  const hasDrv=!!c.driver&&!c.dead;
  let aLat=0,aL=0;
  if(wheels){
    const load=clamp(PH.K*pw/PH.GRAV,0,1.25);
    const mu=P.mu*load*(c.sMu||1);
    let thr=c.throttle||0,st=c.steer||0,hb=!!c.hb;
    if(!hasDrv){thr=0;st=0;hb=true}
    let vf=c.vx*ca+c.vy*sa,vl=-c.vx*sa+c.vy*ca;
    const vf0=vf,wt=c._wt||0;
    // ---- marchas ----
    const r=Math.max(0,vf)/s.max;let gear=c.gear||1;
    while(gear<5&&r>=PH_GEAR[gear])gear++;
    while(gear>1&&r<PH_GEAR[gear-1]-0.05)gear--;
    if(gear>c.gear&&thr>0.3&&!P.moto)c.shiftT=0.13;
    c.gear=gear;c.rpm=clamp((r-PH_GEAR[gear-1])/(PH_GEAR[gear]-PH_GEAR[gear-1]),0,1);
    if(c.shiftT>0)c.shiftT-=h;
    // ---- força longitudinal ----
    let aD=0,aR=0,spin=false,hold=false;
    if(thr>0.05){
      if(vf<-6)aR+=PH.BRAKE*PH.G*mu*Math.min(1,thr*1.3);
      else if(c.shiftT<=0){
        let d=s.acc*PH.ACC*thr*PH_GPOW[gear-1]*(1.1-0.2*c.rpm)*Math.max(0,1-r*r*r*r);
        const trac=mu*PH.G*1.1*(P.rwd?1+wt:1-wt);
        if(d>trac){spin=d>trac*1.15;d=trac*0.94}
        aD+=d;
      }
    }else if(thr<-0.05){
      if(vf>6)aR+=PH.BRAKE*PH.G*mu*Math.min(1,-thr*1.3);
      else if(vf>-s.max*0.3)aD-=s.acc*PH.ACC*0.55*(-thr);
    }else if(hasDrv&&Math.abs(vf)<10)hold=true;
    aR+=1.6+4.6e-4*vf*vf+(Math.abs(thr)<0.05&&hasDrv?7:0);   // rolagem + ar + freio-motor
    if(hb)aR+=0.85*PH.G*mu;
    let aS=-PH.G*Math.sin(gp);                                 // ladeira
    if((hb||hold)&&Math.abs(vf)<8&&Math.abs(aS)<mu*PH.G){aS=0;aR+=60}
    vf+=(aD+aS)*h;
    const dR=aR*h;if(Math.abs(vf)<=dR)vf=0;else vf-=Math.sign(vf)*dR;
    aL=(vf-vf0)/h;
    // ---- direção: geometria (bicicleta) limitada pela aderência da frente ----
    const sp=Math.abs(vf);
    const delta=st*PH.DMAX/(1+sp/380);
    let wk=vf*Math.tan(delta)/P.Lb;
    const latF=mu*PH.GRIP*PH.G*(1-wt);
    if(Math.abs(wk)*sp>latF)wk=Math.sign(wk)*latF/Math.max(sp,1);
    const slide=clamp((Math.abs(vl)-25)/110,0,1);
    const latR=mu*PH.GRIP*PH.G*(1+wt)*(hb?0.42:(spin&&P.rwd?0.68:1));
    const lat=(latF+latR)*0.5;
    // os pneus só conseguem girar o carro com um torque limitado
    const ya=lat*P.Lb*1.05/P.k2y;
    const kY=hb?2.6:10.5*(1-0.55*slide);
    let dav=(wk-c.av)*(1-Math.exp(-kY*h));dav=clamp(dav,-ya*h,ya*h);
    c.av+=dav;
    if(hb&&sp>40)c.av+=st*Math.sign(vf)*2.6*h*Math.min(1.2,sp/160);
    if(spin&&P.rwd&&Math.abs(st)>0.2&&sp>30)c.av+=st*1.7*h;
    // velocidade no mundo antes de girar o carro
    const wx=ca*vf-sa*vl,wy=sa*vf+ca*vl;
    c.a+=c.av*h;
    const ca2=Math.cos(c.a),sa2=Math.sin(c.a);
    vf=wx*ca2+wy*sa2;vl=-wx*sa2+wy*ca2;
    vl+=PH.G*Math.sin(gr)*h;
    // ---- aderência lateral: puxa a velocidade para onde o carro aponta, até o limite de atrito ----
    let dv=-vl*16*h;const lim=lat*h;dv=clamp(dv,-lim,lim);
    vl+=dv;aLat=dv/h;
    c.vx=ca2*vf-sa2*vl;c.vy=sa2*vf+ca2*vl;
    c.spin=spin;c._wt=clamp(aL/PH.G*0.2,-0.2,0.2);
    c.skidding=(Math.abs(vl)>42&&Math.hypot(vf,vl)>60)||(hb&&sp>70)||spin;
  }else{
    c.skidding=false;c.spin=false;
    const pb0=g+carU(P,thR,phR)-c.zc;
    if(pb0>-1||down){ // deslizando na lataria (de lado, capotado ou moto caída)
      const v=Math.hypot(c.vx,c.vy);if(v>0.01){const d=Math.min(v,(down?0.55:0.6)*PH.G*h);c.vx-=c.vx/v*d;c.vy-=c.vy/v*d}
      c.av*=Math.exp(-2.6*h);
      if(c.speed>60&&Math.random()<0.25)sparks(c.x+rnd(-8,8),c.y+rnd(-8,8),1);
    }
    c.a+=c.av*h;
  }
  c.x+=c.vx*h;c.y+=c.vy*h;
  c.aLat=aLat;c.aLong=aL;
  // ---- vertical e atitude ----
  c.vz-=PH.GRAV*h;
  let aPh=0,aTh=0;
  if(down){c.zc=g+P.w*0.9;c.vz=0;c.ph=0;c.th=0;c.phv=c.thv=0;return}
  if(wheels){
    const acc=clamp(PH.K*pw-PH.C*(c.vz-vzG),0,PH.GRAV*4);
    c.vz+=acc*h;
    const phEq=gr+clamp(-aLat*0.0008,-0.08,0.08),thEq=gp+clamp(aL*0.0009,-0.07,0.07);
    if(P.moto){c.ph=0;c.phv=0}
    else if(Math.abs(phR)<0.2)aPh=-PH.KR*(c.ph-phEq)-PH.CR*c.phv;
    else{const e=0.01,dU=(carU(P,thR,phR+e)-carU(P,thR,phR-e))/(2*e);aPh=-PH.GRAV*dU/P.k2r-aLat*P.hh*0.6/P.k2r-0.8*c.phv}
    aTh=-PH.KP*(c.th-thEq)-PH.CP*c.thv;
    const pb=g+P.hh-c.zc;
    if(pb>2.6){c.zc+=pb-2.6;if(c.vz<vzG){const imp=vzG-c.vz;c.vz=vzG;if(imp>c._land)c._land=imp}}   // fim de curso da suspensão
  }else{
    const pb=g+carU(P,thR,phR)-c.zc;
    if(pb>0){
      c.zc+=pb;
      if(c.vz<vzG){const imp=vzG-c.vz;c.vz=vzG+(imp>20?imp*0.18:0);if(imp>c._land)c._land=imp;if(imp>20){c.phv*=0.78;c.thv*=0.78}}
      const e=0.01,dUp=(carU(P,thR,phR+e)-carU(P,thR,phR-e))/(2*e),dUt=(carU(P,thR+e,phR)-carU(P,thR-e,phR))/(2*e);
      aPh=-PH.GRAV*dUp/P.k2r-1.1*c.phv;
      aTh=-PH.GRAV*dUt/P.k2p-1.6*c.thv;
      if(Math.abs(thR)>1.2)aTh-=Math.sign(thR)*5;   // carro não fica em pé sobre o para-choque
      // o jogador pode balançar o carro para desvirar (como no GTA)
      if(c.driver&&c.driver.pk==='player'&&!P.moto&&Math.abs(c.phv)<2.5)aPh+=(c.steer||0)*10;
    }else{aPh=-0.05*c.phv;aTh=-0.05*c.thv}
  }
  c.zc+=c.vz*h;
  c.phv+=aPh*h;c.thv+=aTh*h;c.ph+=c.phv*h;c.th+=c.thv*h;
  if(c.ph>Math.PI)c.ph-=TAU;else if(c.ph<-Math.PI)c.ph+=TAU;
  // arfagem além da vertical = mesma atitude com rolagem +180° e frente invertida
  if(c.th>Math.PI/2||c.th<-Math.PI/2){c.th=(c.th>0?Math.PI:-Math.PI)-c.th;c.thv=-c.thv;c.ph+=c.ph>0?-Math.PI:Math.PI;c.a+=Math.PI}
}
// ---------- batida em prédios/muros: impulso com atrito e inércia ----------
function carWorldCollide(c,P){
  const s=c.spec,off=s.len/2-s.wid/2,r=s.wid/2;
  const fx=Math.cos(c.a),fy=Math.sin(c.a);let maxImp=0,hx=0,hy=0;
  const pvx=c.vx,pvy=c.vy;
  for(const sg of[1,-1]){
    const ox=fx*off*sg,oy=fy*off*sg;
    const[px,py]=circlePush(c.x+ox,c.y+oy,r);
    if(px||py){
      c.x+=px;c.y+=py;
      const d=Math.hypot(px,py),nx=px/d,ny=py/d;
      const rx=ox-nx*r,ry=oy-ny*r;
      const cvx=c.vx-c.av*ry,cvy=c.vy+c.av*rx,vn=cvx*nx+cvy*ny;
      if(vn<0){
        const rn=rx*ny-ry*nx,j=-1.25*vn/(1+rn*rn/P.k2y);
        c.vx+=j*nx;c.vy+=j*ny;c.av+=rn*j/P.k2y;
        const tx=-ny,ty=nx,vt=cvx*tx+cvy*ty,rt=rx*ty-ry*tx;
        let jt=-vt/(1+rt*rt/P.k2y);jt=clamp(jt,-0.35*j,0.35*j);
        c.vx+=jt*tx;c.vy+=jt*ty;c.av+=rt*jt/P.k2y;
        if(!P.moto){const dl=-(j*nx+jt*tx)*fy+(j*ny+jt*ty)*fx;c.phv-=dl*0.003}
        if(-vn>maxImp){maxImp=-vn;hx=c.x+rx;hy=c.y+ry}
      }
    }
  }
  c.x=clamp(c.x,T,WW-T);c.y=clamp(c.y,T,WH-T);
  if(maxImp>55){
    carDamage(c,(maxImp-55)*0.16,null);
    sparks(hx,hy,Math.min(14,maxImp/25|0));
    if(maxImp>170)glassBits(hx,hy,maxImp);
    if(c.driver&&c.driver.pk==='player'){sfx('crash',c.x,c.y,Math.min(1,maxImp/300));G.cam.shake=Math.max(G.cam.shake,Math.min(8,maxImp/60));if(maxImp>260&&!P.moto)hurtPed(G.player,(maxImp-260)*0.04,null)}
    if(P.moto&&maxImp>140&&c.driver)ejectRider(c,maxImp,pvx,pvy);
  }
}
function glassBits(x,y,imp){const n=Math.min(10,imp/40|0);for(let i=0;i<n;i++)part(x,y,rnd(-160,160),rnd(-160,160),rnd(0.3,0.7),rnd(1.5,2.6),pick(['#cfeaff','#a9d6f5','#e8f6ff']),'debris')}
// ---------- batida entre veículos ----------
function carCarCollide(a,b){
  const Pa=physOf(a),Pb=physOf(b);
  if(a.zc!==undefined&&b.zc!==undefined&&Math.abs(a.zc-b.zc)>Pa.hh+Pb.hh)return; // um passa por cima do outro
  const ra=a.spec.wid/2,rb=b.spec.wid/2,oa=a.spec.len/2-ra,ob=b.spec.len/2-rb;
  const fa0=Math.cos(a.a),fa1=Math.sin(a.a),fb0=Math.cos(b.a),fb1=Math.sin(b.a);
  for(let sa=1;sa>=-1;sa-=2)for(let sb=1;sb>=-1;sb-=2){
    const ax=a.x+fa0*oa*sa,ay=a.y+fa1*oa*sa,bx=b.x+fb0*ob*sb,by=b.y+fb1*ob*sb;
    const dx=bx-ax,dy=by-ay,d2=dx*dx+dy*dy,rr=ra+rb;
    if(d2<rr*rr&&d2>1e-6){
      const d=Math.sqrt(d2),nx=dx/d,ny=dy/d,pen=rr-d;
      const ma=a.spec.mass*(a.dead?1.5:1),mb=b.spec.mass*(b.dead?1.5:1),tot=ma+mb;
      a.x-=nx*pen*mb/tot;a.y-=ny*pen*mb/tot;b.x+=nx*pen*ma/tot;b.y+=ny*pen*ma/tot;
      const cx=ax+nx*ra,cy=ay+ny*ra;
      const rax=cx-a.x,ray=cy-a.y,rbx=cx-b.x,rby=cy-b.y;
      const vax=a.vx-a.av*ray,vay=a.vy+a.av*rax,vbx=b.vx-b.av*rby,vby=b.vy+b.av*rbx;
      const rv=(vbx-vax)*nx+(vby-vay)*ny;
      if(rv<0){
        const pa=[a.vx,a.vy],pbv=[b.vx,b.vy];
        const Ia=ma*Pa.k2y,Ib=mb*Pb.k2y;
        const ran=rax*ny-ray*nx,rbn=rbx*ny-rby*nx;
        const j=-1.2*rv/(1/ma+1/mb+ran*ran/Ia+rbn*rbn/Ib);
        a.vx-=j/ma*nx;a.vy-=j/ma*ny;a.av-=ran*j/Ia;
        b.vx+=j/mb*nx;b.vy+=j/mb*ny;b.av+=rbn*j/Ib;
        const tx=-ny,ty=nx,rvt=(vbx-vax)*tx+(vby-vay)*ty,rat=rax*ty-ray*tx,rbt=rbx*ty-rby*tx;
        let jt=-rvt/(1/ma+1/mb+rat*rat/Ia+rbt*rbt/Ib);jt=clamp(jt,-0.3*j,0.3*j);
        a.vx-=jt/ma*tx;a.vy-=jt/ma*ty;a.av-=rat*jt/Ia;
        b.vx+=jt/mb*tx;b.vy+=jt/mb*ty;b.av+=rbt*jt/Ib;
        // tranco lateral faz a carroceria balançar (e pode capotar em batidas fortes)
        if(!Pa.moto){const dvx=a.vx-pa[0],dvy=a.vy-pa[1];a.phv-=(-dvx*fa1+dvy*fa0)*0.0032}
        if(!Pb.moto){const dvx=b.vx-pbv[0],dvy=b.vy-pbv[1];b.phv-=(-dvx*fb1+dvy*fb0)*0.0032}
        const imp=-rv;
        if(imp>60){
          carDamage(a,(imp-60)*0.2*mb/tot,b);carDamage(b,(imp-60)*0.2*ma/tot,a);
          sparks((ax+bx)/2,(ay+by)/2,Math.min(12,imp/30|0));
          if(imp>170)glassBits(cx,cy,imp);
          const pA=a.driver&&a.driver.pk==='player',pB=b.driver&&b.driver.pk==='player';
          if(pA||pB){
            sfx('crash',a.x,a.y,Math.min(1,imp/300));G.cam.shake=Math.max(G.cam.shake,Math.min(7,imp/70));
            const other=pA?b:a;
            if(other.spec.police&&other.driver)crimeSeen(3,true);
            else if(other.driver&&other.ai.mode==='traffic'){other.ai.panic=6;if(imp>150)crimeSeen(1)}
          }
          if(Pa.moto&&a.driver&&imp>120)ejectRider(a,imp,pa[0],pa[1]);
          if(Pb.moto&&b.driver&&imp>120)ejectRider(b,imp,pbv[0],pbv[1]);
        }
      }
    }
  }
}
// ---------- piloto de moto arremessado ----------
function ejectRider(c,imp,vx,vy){
  const d=c.driver;if(!d)return;
  if(d.pk==='player'){d.car=null;c.driver=null;c.lastDriver=d;c.ai={mode:'parked'};c.throttle=0;c.steer=0;c.hb=false;sfx('door',c.x,c.y,0.6)}
  else bailOut(c,true);
  d.x=c.x;d.y=c.y;
  c.down=1;
  knockPed(d,vx*0.85,vy*0.85,70+imp*0.25,'eject');
  hurtPed(d,imp*0.12,null,vx*0.3,vy*0.3);
}
// ---------- empurrão de explosão em veículos ----------
function blastCar(c,x,y,k){
  const d=Math.max(1,dist(x,y,c.x,c.y)),P=physOf(c);
  c.vx+=(c.x-x)/d*300*k;c.vy+=(c.y-y)/d*300*k;c.av+=rnd(-4,4)*k;
  if(c.zc===undefined)carInit(c,P);
  c.vz+=(60+rnd(0,90))*k;
  if(!P.moto){c.phv+=rnd(-6,6)*k;c.thv+=rnd(-2.2,2.2)*k}else c.down=1;
}
