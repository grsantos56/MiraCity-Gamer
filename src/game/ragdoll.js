// ================== FÍSICA DAS PESSOAS (boneco de pano) ==================
// 15 pontos com massa ligados por hastes (dinâmica por posições), com gravidade, chão,
// atrito e paredes. Os ossos do esqueleto animado seguem esses pontos, então quem é
// atropelado, explodido, baleado ou cai da moto voa, rola e cai de verdade.
// Vivo: assenta no chão e levanta com a animação de levantar.
const RD_B=['Hips','Spine2','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
const RD_M=[3,2.6,1,1,0.7,0.45,1,0.7,0.45,1.8,1.2,0.6,1.8,1.2,0.6];
const RD_R=[1.7,1.8,1.5,1.1,0.9,0.7,1.1,0.9,0.7,1.4,1.1,0.9,1.4,1.1,0.9];
// [a,b,rigidez] ; rigidez 1 = haste rígida
const RD_C=[[0,9,1],[0,12,1],[9,12,1],[0,1,1],[1,3,1],[1,6,1],[3,6,1],
  [9,3,0.18],[12,6,0.18],[9,6,0.12],[12,3,0.12],[0,3,0.25],[0,6,0.25],
  [1,2,1],[2,3,0.5],[2,6,0.5],
  [3,4,1],[4,5,1],[6,7,1],[7,8,1],[9,10,1],[10,11,1],[12,13,1],[13,14,1]];
// limites de dobra: distância mínima (fração do comprimento estendido)
const RD_L=[[3,5,0.42],[6,8,0.42],[9,11,0.55],[12,14,0.55],[0,2,0.8],[10,1,0.6],[13,1,0.6]];
const RD_G=130;
const _rq=[new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion(),new THREE.Quaternion()];
const _rv=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
const _rm=new THREE.Matrix4(),_rm2=new THREE.Matrix4();
function rdPrep(R){
  if(R.rdp)return R.rdp;
  const W=R.restWP,bi=R.bi,ix=n=>bi[n];
  const dir=(a,b)=>W[ix(b)].clone().sub(W[ix(a)]).normalize();
  const o={invWQ:R.restWQ.map(q=>q.clone().invert())};
  o.hipU=dir('Hips','Spine2');o.hipR=dir('RightUpLeg','LeftUpLeg');
  const mid=W[ix('LeftArm')].clone().add(W[ix('RightArm')]).multiplyScalar(0.5);
  o.chU=mid.sub(W[ix('Spine2')]).normalize();o.chR=dir('RightArm','LeftArm');
  o.lim={LeftArm:dir('LeftArm','LeftForeArm'),LeftForeArm:dir('LeftForeArm','LeftHand'),RightArm:dir('RightArm','RightForeArm'),RightForeArm:dir('RightForeArm','RightHand'),
    LeftUpLeg:dir('LeftUpLeg','LeftLeg'),LeftLeg:dir('LeftLeg','LeftFoot'),RightUpLeg:dir('RightUpLeg','RightLeg'),RightLeg:dir('RightLeg','RightFoot'),Neck:dir('Neck','Head')};
  o.neckOff=W[ix('Neck')].clone().sub(W[ix('Spine2')]);
  o.hipQ=frameQ(o.hipU,o.hipR,new THREE.Quaternion()).invert();
  o.chQ=frameQ(o.chU,o.chR,new THREE.Quaternion()).invert();
  return R.rdp=o;
}
// orientação de uma base (u = para cima, r = lado) como quatérnio
function frameQ(u,r,out){
  const y=_rv[3].copy(u).normalize(),x=_rv[4].copy(r);x.addScaledVector(y,-x.dot(y)).normalize();
  const z=_rv[2].crossVectors(x,y);
  _rm2.makeBasis(x,y,z);return out.setFromRotationMatrix(_rm2);
}
function rdCreate(S,vx,vy,vz){
  S.root.updateMatrixWorld(true);
  const n=RD_B.length,X=new Float32Array(n*3),V=new Float32Array(n*3),O=new Float32Array(n*3),GY=new Float32Array(n);
  for(let i=0;i<n;i++){const v=S.B(RD_B[i]).getWorldPosition(_rv[0]);X[i*3]=v.x;X[i*3+1]=v.y;X[i*3+2]=v.z;V[i*3]=vx;V[i*3+1]=vz;V[i*3+2]=vy}
  const C=[];
  for(const[a,b,k]of RD_C){C.push([a,b,Math.hypot(X[a*3]-X[b*3],X[a*3+1]-X[b*3+1],X[a*3+2]-X[b*3+2]),k,0])}
  // comprimento estendido de cada membro para os limites de dobra
  const L=(a,b)=>Math.hypot(X[a*3]-X[b*3],X[a*3+1]-X[b*3+1],X[a*3+2]-X[b*3+2]);
  const ext={3:L(3,4)+L(4,5),6:L(6,7)+L(7,8),9:L(9,10)+L(10,11),12:L(12,13)+L(13,14),0:L(0,1)+L(1,2),10:L(10,9)+L(9,0)+L(0,1),13:L(13,12)+L(12,0)+L(0,1)};
  for(const[a,b,f]of RD_L)C.push([a,b,(ext[a]||L(a,b))*f,1,1]);
  return{X,V,O,GY,C,t:0,still:0,asleep:false,yaw:S.root.rotation.y};
}
function rdKick(rd,imp){
  const V=rd.V,m=imp.mode;
  for(let i=0;i<RD_B.length;i++){
    let k=1,kz=1;
    if(m==='car'){const leg=i>=9,hip=i===0;k=leg?1.15:hip?0.85:0.55;kz=leg?0.55:hip?0.9:1.25}
    else if(m==='shot'){k=i===1||i===2?1.5:i===0?0.9:0.55;kz=0.6}
    else if(m==='blast'||m==='eject'){k=0.85+Math.random()*0.3;kz=0.85+Math.random()*0.3}
    else if(m==='punch'){k=i<=2?1.2:0.6;kz=0.5}
    V[i*3]+=imp.vx*k;V[i*3+1]+=imp.vz*kz;V[i*3+2]+=imp.vy*k;
  }
  rd.asleep=false;rd.still=0;
}
function rdStep(rd,h){
  const X=rd.X,V=rd.V,O=rd.O,GY=rd.GY,n=RD_B.length;
  for(let i=0;i<n;i++){
    const j=i*3;O[j]=X[j];O[j+1]=X[j+1];O[j+2]=X[j+2];
    V[j+1]-=RD_G*h;
    X[j]+=V[j]*h;X[j+1]+=V[j+1]*h;X[j+2]+=V[j+2]*h;
    GY[i]=surfH(X[j],X[j+2])+RD_R[i];
  }
  for(let it=0;it<6;it++){
    for(const c of rd.C){
      const a=c[0]*3,b=c[1]*3;
      const dx=X[b]-X[a],dy=X[b+1]-X[a+1],dz=X[b+2]-X[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-4;
      if(c[4]&&d>=c[2])continue;              // limite de dobra só empurra
      const wa=1/RD_M[c[0]],wb=1/RD_M[c[1]],k=(d-c[2])/d/(wa+wb)*c[3];
      X[a]+=dx*k*wa;X[a+1]+=dy*k*wa;X[a+2]+=dz*k*wa;
      X[b]-=dx*k*wb;X[b+1]-=dy*k*wb;X[b+2]-=dz*k*wb;
    }
    for(let i=0;i<n;i++){const j=i*3+1;if(X[j]<GY[i])X[j]=GY[i]}
  }
  // paredes (tronco e cabeça) e atrito com o chão
  for(const i of[0,1,2]){const j=i*3;const[px,py]=circlePush(X[j],X[j+2],2.2);if(px||py)for(let q=0;q<n;q++){X[q*3]+=px;X[q*3+2]+=py}}
  let mx=0;
  for(let i=0;i<n;i++){
    const j=i*3;
    if(X[j+1]<=GY[i]+0.15){X[j]=X[j]+(O[j]-X[j])*0.22;X[j+2]=X[j+2]+(O[j+2]-X[j+2])*0.22}
    V[j]=(X[j]-O[j])/h*0.995;V[j+1]=(X[j+1]-O[j+1])/h*0.995;V[j+2]=(X[j+2]-O[j+2])/h*0.995;
    const s=V[j]*V[j]+V[j+1]*V[j+1]+V[j+2]*V[j+2];if(s>mx)mx=s;
  }
  if(mx<16){rd.still+=h;if(rd.still>0.6)rd.asleep=true}else rd.still=0;
}
// aplica a pose do boneco aos ossos (espaço do esqueleto)
function rdApply(S,rd){
  const R=S.R,o=rdPrep(R),X=rd.X,B=S.B,mesh=S.mesh;
  S.root.updateMatrixWorld(true);
  _rm.copy(mesh.matrixWorld).invert();
  const P=[];for(let i=0;i<RD_B.length;i++)P.push(new THREE.Vector3(X[i*3],X[i*3+1],X[i*3+2]).applyMatrix4(_rm));
  const sub=(a,b)=>_rv[0].copy(P[a]).sub(P[b]);
  // quadril
  const up=sub(1,0).clone(),rt=sub(9,12).clone();
  const qh=frameQ(up,rt,new THREE.Quaternion()).multiply(o.hipQ);       // rotação desde a pose de descanso
  const W={};
  const hips=B('Hips');W.Hips=qh.clone().multiply(R.restWQ[R.bi.Hips]);hips.quaternion.copy(W.Hips);hips.position.copy(P[0]);
  const rest=n=>{const b=B(n);if(b)b.quaternion.copy(R.restQ[R.bi[n]])};
  W.Spine=W.Hips.clone().multiply(R.restQ[R.bi.Spine]);rest('Spine');
  W.Spine1=W.Spine.clone().multiply(R.restQ[R.bi.Spine1]);rest('Spine1');
  // peito
  const cu=_rv[1].copy(P[3]).add(P[6]).multiplyScalar(0.5).sub(P[1]).clone(),cr=sub(3,6).clone();
  const qc=frameQ(cu,cr,new THREE.Quaternion()).multiply(o.chQ);
  W.Spine2=qc.clone().multiply(R.restWQ[R.bi.Spine2]);
  B('Spine2').quaternion.copy(W.Spine1.clone().invert().multiply(W.Spine2));
  // pescoço apontando para a cabeça
  const neckPos=o.neckOff.clone().applyQuaternion(qc).add(P[1]);
  const setDir=(name,parentW,qPar,d)=>{
    const b=B(name);if(!b)return null;
    const d0=o.lim[name].clone().applyQuaternion(qPar);
    const q=_rq[0].setFromUnitVectors(d0,d.normalize()).multiply(qPar);   // rotação total desde o descanso
    const w=q.clone().multiply(R.restWQ[R.bi[name]]);
    b.quaternion.copy(parentW.clone().invert().multiply(w));
    return{w,q:q.clone()};
  };
  W.Neck0=W.Spine2.clone().multiply(R.restQ[R.bi.Neck]);
  setDir('Neck',W.Spine2,qc,P[2].clone().sub(neckPos));rest('Head');
  // braços
  for(const s of['Left','Right']){
    const sh=B(s+'Shoulder');let pw=W.Spine2;
    if(sh){sh.quaternion.copy(R.restQ[R.bi[s+'Shoulder']]);pw=W.Spine2.clone().multiply(R.restQ[R.bi[s+'Shoulder']])}
    const a=s==='Left'?3:6;
    const ua=setDir(s+'Arm',pw,qc,P[a+1].clone().sub(P[a]));
    if(ua)setDir(s+'ForeArm',ua.w,ua.q,P[a+2].clone().sub(P[a+1]));
    rest(s+'Hand');
  }
  // pernas
  for(const s of['Left','Right']){
    const a=s==='Left'?9:12;
    const ul=setDir(s+'UpLeg',W.Hips,qh,P[a+1].clone().sub(P[a]));
    if(ul)setDir(s+'Leg',ul.w,ul.q,P[a+2].clone().sub(P[a+1]));
    rest(s+'Foot');
  }
}
// ---------- ciclo de vida no personagem ----------
function rdBegin(p,S,imp){
  if(!S.rd){
    for(const k in S.acts){S.acts[k].stop();S.w[k]=0}
    S.shot=null;S.blendT=0;
    const sp=S.spd||0,a=p.a||0;
    S.rd=rdCreate(S,Math.cos(a)*sp*0.6,Math.sin(a)*sp*0.6,0);
  }
  rdKick(S.rd,imp);S.rd.t=0;S.spd=0;
  p.rag=true;p.rdP=null;
}
function rdCancel(p,S){
  S.rd=null;p.rag=false;
  S.mixer.stopAllAction();for(const k in S.acts)S.w[k]=0;
}
function rdUpdate(p,S,dt){
  const rd=S.rd,X=rd.X;
  // teleporte / renasceu / entrou em carro: abandona o boneco
  if(p.car||(p.alive&&dist2(X[0],X[2],p.x,p.y)>60*60)){rdCancel(p,S);return false}
  if(!rd.asleep){const n=Math.min(4,Math.max(1,Math.ceil(dt/(1/90))));for(let i=0;i<n;i++)rdStep(rd,dt/n)}
  rd.t+=dt;
  p.x=X[0];p.y=X[2];
  S.root.position.set(X[0],surfH(X[0],X[2]),X[2]);S.root.rotation.set(0,rd.yaw,0);
  rdApply(S,rd);
  if(!p.alive){if(rd.asleep&&!p.rdP)p.rdP={X:X.slice(),yaw:rd.yaw};return true}
  p.down=Math.max(p.down||0,0.3);
  if((rd.asleep&&rd.t>0.9)||rd.t>3.2)rdGetUp(p,S);
  return true;
}
// levanta: escolhe o giro do corpo para casar com o início da animação de levantar
function rdGetUp(p,S){
  const rd=S.rd,X=rd.X;
  const hx=X[0],hz=X[2],dx=X[6]-hx,dz=X[8]-hz;
  const beta=Math.atan2(dz,dx);
  for(const k in S.acts){S.acts[k].stop();S.w[k]=0}
  const a=chAct(S,'standup');a.reset();a.timeScale=1;a.time=0;a.enabled=true;a.setEffectiveWeight(1);a.play();S.mixer.update(0);
  S.root.updateMatrixWorld(true);
  const hp=S.B('Hips').getWorldPosition(_rv[0]).clone(),hd=S.B('Head').getWorldPosition(_rv[1]).clone();
  S.root.worldToLocal(hp);S.root.worldToLocal(hd);
  const a0=Math.atan2(hd.z-hp.z,hd.x-hp.x);               // ângulo da cabeça no início da animação (local)
  // mapeamento local->mundo: ângulo do mundo = ângulo local - rotation.y
  const yaw=a0-beta;
  p.a=-yaw;S.root.rotation.set(0,yaw,0);
  // corrige posição para o quadril da animação cair onde está o quadril do boneco
  S.root.position.set(hx,surfH(hx,hz),hz);S.root.updateMatrixWorld(true);
  const hw=S.B('Hips').getWorldPosition(_rv[2]);
  S.root.position.x+=hx-hw.x;S.root.position.z+=hz-hw.z;
  p.x=S.root.position.x;p.y=S.root.position.z;S.px=p.x;S.py=p.y;S.spd=0;S.loco='idle';
  // fotografia da pose do boneco no novo referencial, para misturar
  rdApply(S,rd);
  S.snap=S.mesh.skeleton.bones.map(b=>b.quaternion.clone());S.snapHip=S.B('Hips').position.clone();
  S.rd=null;p.rag=false;
  a.reset();a.time=0;a.timeScale=1.5;a.play();S.w.standup=1;S.shot='standup';S.shotT=S.R.clips.standup.duration/1.5;S.blendT=0.4;S.dead=false;
  p.down=S.shotT*0.85;
}
// mistura do fim do boneco para a animação
function rdBlend(S,dt){
  if(!(S.blendT>0)||!S.snap)return;
  const w=clamp(S.blendT/0.4,0,1);
  const bs=S.mesh.skeleton.bones;
  for(let i=0;i<bs.length;i++)bs[i].quaternion.slerp(S.snap[i],w);
  S.B('Hips').position.lerp(S.snapHip,w);
  S.blendT-=dt;if(S.blendT<=0)S.snap=null;
}
// recria o corpo caído quando a malha é refeita (pessoa voltou a ficar perto da câmera)
function rdRestore(p,S){
  const rd=rdCreate(S,0,0,0);rd.X.set(p.rdP.X);rd.yaw=p.rdP.yaw;rd.asleep=true;
  S.rd=rd;S.root.position.set(rd.X[0],surfH(rd.X[0],rd.X[2]),rd.X[2]);S.root.rotation.set(0,rd.yaw,0);rdApply(S,rd);
}
