// ================== MÃOS NAS ARMAS ==================
// A arma fica presa à mão direita, e os braços são calculados para as mãos alcançarem a empunhadura e o
// guarda-mão (cinemática inversa). Roda depois da animação, então vale para parado, andando e correndo.
// Espaço do corpo: +Z frente, +X esquerda, +Y cima. Espaço da arma: +X cano, +Y cima, +Z direita.

// g: centro da empunhadura; t: inclinação da mão nela; f: ponto de apoio da mão esquerda (recua até fm se o
// braço não alcançar); v: apoio vertical; b: altura da coronha. Em unidades do modelo.
const GUN_HOLD={
  Pistol_1:{g:[-0.05,0.02],t:0.22},Pistol_2:{g:[-0.05,0.02],t:0.22},Pistol_5:{g:[-0.03,0],t:0.22},
  Revolver_1:{g:[-0.06,-0.05],t:0.35},Revolver_3:{g:[-0.05,-0.05],t:0.35},
  SubmachineGun_1:{g:[-0.08,-0.05],t:0.3,f:[1.5,0.46],fm:1.35,b:0.5},SubmachineGun_2:{g:[-0.08,-0.05],t:0.3,f:[1.5,0.4],fm:1.3,b:0.3},
  SubmachineGun_3:{g:[0,-0.08],t:0.1,f:[1.5,0],fm:1.5,v:1,b:0.4},SubmachineGun_5:{g:[-0.08,-0.05],t:0.3,f:[1.9,0.4],fm:1.3,b:0.3},
  Shotgun_1:{g:[-0.12,0.02],t:0.75,f:[2.2,-0.1],fm:1.45,b:0.12},Shotgun_3:{g:[-0.12,0.02],t:0.75,f:[2.1,-0.14],fm:1.45,b:0.15},
  Shotgun_4:{g:[-0.12,0.02],t:0.75,f:[1.8,-0.08],fm:1.2,b:0.15},Shotgun_SawedOff:{g:[-0.12,0],t:0.65,f:[1.9,0.16],fm:1.3,b:0.1},
  AssaultRifle_2:{g:[-0.02,0],t:0.25,f:[1.95,0.4],fm:1.6,b:0.2},AssaultRifle_3:{g:[-0.02,0],t:0.25,f:[1.95,0.4],fm:1.6,b:0.5},
  AssaultRifle_5:{g:[-0.02,0],t:0.25,f:[1.95,0.4],fm:1.6,b:0.2},AssaultRifle2_1:{g:[-0.08,0.02],t:0.35,f:[1.75,0.47],fm:1.3,b:0.4},
  SniperRifle_6:{g:[-0.15,0],t:0.6,f:[1.9,0.03],fm:1.1,b:0.05},
  rpg:{g:[1.2,-1.3],t:0.1,f:[3.6,-1.1],fm:2.6,v:1,b:0},
};

// ---------- dedos ----------
// Os esqueletos acabam no pulso. Aqui cada mão ganha duas juntas de dedos, e os vértices passam a segui-las.
function addFingers(R,D,geo){
  if(R.hand)return;R.hand={};
  const P=geo.attributes.position,SI=geo.attributes.skinIndex,SW=geo.attributes.skinWeight,n=P.count;
  const bs=D.bones.map(b=>{const o=new THREE.Bone();o.position.set(b[2],b[3],b[4]);o.quaternion.set(b[5],b[6],b[7],b[8]);return o});
  D.bones.forEach((b,i)=>{if(b[1]>=0)bs[b[1]].add(bs[i])});bs[0].updateMatrixWorld(true);
  const idx=k=>D.bones.findIndex(b=>b[0]===k),V=()=>new THREE.Vector3(),ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
  for(const[side,sx]of[['Left',1],['Right',-1]]){
    const hi=idx(side+'Hand'),ex=idx(side+'HandMiddle4'),own=b=>b===hi||b===ex,h=bs[hi].getWorldPosition(V()),hq=bs[hi].getWorldQuaternion(new THREE.Quaternion()),hinv=hq.clone().invert();
    const vs=[];for(let i=0;i<n;i++){let w=0;for(let k=0;k<4;k++)if(own(SI.array[i*4+k]))w+=SW.array[i*4+k];if(w>90)vs.push([i,V().fromBufferAttribute(P,i).sub(h)])}
    // direção dos dedos: do pulso ao centro da metade de fora
    const dir=h.clone().sub(bs[idx(side+'ForeArm')].getWorldPosition(V())).normalize();let len=0;
    for(let it=0;it<3;it++){len=0;for(const[,v]of vs)len=Math.max(len,v.dot(dir));const c=V();let m=0;for(const[,v]of vs)if(v.dot(dir)>len*0.62){c.add(v);m++}if(m)dir.copy(c).normalize()}
    // normal da palma: o lado mais fino dos dedos
    const a=V().crossVectors(dir,Math.abs(dir.z)<0.8?V().set(0,0,1):V().set(0,1,0)).normalize(),b=V().crossVectors(dir,a),tip=vs.filter(([,v])=>v.dot(dir)>len*0.68);
    const pal=V(),q=V();let bt=1e9;
    for(let k=0;k<36;k++){const t=k*Math.PI/36;q.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t));let lo=1e9,hh=-1e9;for(const[,v]of tip){const d=v.dot(q);lo=Math.min(lo,d);hh=Math.max(hh,d)}if(hh-lo<bt){bt=hh-lo;pal.copy(q)}}
    if(pal.x*dir.y*sx-pal.y*dir.x*sx<0)pal.negate();
    const lat=V().crossVectors(dir,pal).normalize();if(lat.z<0)lat.negate();
    let wide=0;for(const[,v]of tip)wide=Math.max(wide,v.dot(lat));
    // juntas
    const f1=D.bones.length,k1=0.5,k2=0.74,o1=dir.clone().multiplyScalar(len*k1).applyQuaternion(hinv),o2=dir.clone().multiplyScalar(len*(k2-k1)).applyQuaternion(hinv);
    D.bones.push([side+'F1',hi,o1.x,o1.y,o1.z,0,0,0,1],[side+'F2',f1,o2.x,o2.y,o2.z,0,0,0,1]);
    for(const[i,v]of vs){
      const t=v.dot(dir)/len;if(t<0.4||(t<0.7&&v.dot(lat)>wide*1.12))continue; // palma e polegar ficam na mão
      const A=ss(0.42,0.58,t),B=ss(0.67,0.81,t),W=new Map();
      for(let k=0;k<4;k++){const bn=SI.array[i*4+k],w=SW.array[i*4+k];if(!w)continue;
        const put=(x,y)=>{if(y>0)W.set(x,(W.get(x)||0)+y)};if(own(bn)){put(hi,w*(1-A));put(f1,w*A*(1-B));put(f1+1,w*A*B)}else put(bn,w)}
      const L=[...W].sort((x,y)=>y[1]-x[1]).slice(0,4),sum=L.reduce((x,y)=>x+y[1],0);let rest=255;
      for(let k=0;k<4;k++){const w=L[k]?(k===L.length-1?rest:Math.round(L[k][1]/sum*255)):0;SI.array[i*4+k]=L[k]?L[k][0]:0;SW.array[i*4+k]=w;rest-=w}
    }
    R.hand[side]={dir,pal,len,axis:V().crossVectors(dir,pal).normalize().applyQuaternion(hinv)};
  }
}
function curl(S,side,a,b){
  const ax=S.R.hand[side].axis;S.B(side+'F1').quaternion.setFromAxisAngle(ax,a);S.B(side+'F2').quaternion.setFromAxisAngle(ax,b);
}

// ---------- cálculo ----------
const _IK={P:{},Q:{},v:Array.from({length:14},()=>new THREE.Vector3()),q:Array.from({length:10},()=>new THREE.Quaternion()),m:new THREE.Matrix4(),m2:new THREE.Matrix4()};
for(const n of['Hips','Spine','Spine1','Spine2','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand']){_IK.P[n]=new THREE.Vector3();_IK.Q[n]=new THREE.Quaternion()}
const IK_CHAIN=[['Hips',null],['Spine','Hips'],['Spine1','Spine'],['Spine2','Spine1'],['LeftShoulder','Spine2'],['LeftArm','LeftShoulder'],['RightShoulder','Spine2'],['RightArm','RightShoulder']];
const ARM_B=['LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand'];
function ikNode(S,n,p){
  const b=S.B(n),P=_IK.P,Q=_IK.Q;
  if(!p){P[n].copy(b.position);Q[n].copy(b.quaternion);return}
  P[n].copy(b.position).applyQuaternion(Q[p]).add(P[p]);Q[n].copy(Q[p]).multiply(b.quaternion);
}
// rotação que leva (dedos d0, palma n0) para (d1, n1)
function basisQ(d0,n0,d1,n1,out){
  const[x,y,z]=_IK.v;
  z.crossVectors(d0,n0).normalize();y.crossVectors(z,d0);_IK.m.makeBasis(d0,y,z).transpose();
  x.crossVectors(d1,n1).normalize();y.crossVectors(x,d1);_IK.m2.makeBasis(d1,y,x);
  return out.setFromRotationMatrix(_IK.m2.multiply(_IK.m));
}
// a animação só reescreve um osso quando o valor muda: guarda a pose animada e a devolve antes do quadro seguinte
function armSave(S){if(!S.armQ)S.armQ=ARM_B.map(()=>new THREE.Quaternion());ARM_B.forEach((n,i)=>S.armQ[i].copy(S.B(n).quaternion));S.armDirty=true}
function armRestore(S){if(S.armDirty){ARM_B.forEach((n,i)=>S.B(n).quaternion.copy(S.armQ[i]));S.armDirty=false}}
// leva o pulso até T com a mão na orientação hq; pole: para onde o cotovelo aponta; w: peso
function armIK(S,side,T,hq,pole,w){
  const A=side+'Arm',F=side+'ForeArm',H=side+'Hand',R=S.R,P=_IK.P,Q=_IK.Q,v=_IK.v,q=_IK.q,bi=R.bi,H0=R.hand[side];
  const la=S.B(F).position.length(),lf=S.B(H).position.length(),a=P[A];
  const d=v[3].subVectors(T,a);let D=d.length();d.divideScalar(D||1);D=clamp(D,Math.abs(la-lf)*1.05,(la+lf)*0.995);
  const pl=v[4].copy(pole).addScaledVector(d,-pole.dot(d)).normalize(),ca=clamp((la*la+D*D-lf*lf)/(2*la*D),-1,1);
  const up=v[5].copy(d).multiplyScalar(ca).addScaledVector(pl,Math.sqrt(1-ca*ca));
  const el=v[6].copy(a).addScaledVector(up,la),wr=v[7].copy(a).addScaledVector(d,D),fo=v[8].subVectors(wr,el).normalize();
  const ra=v[9].subVectors(R.restWP[bi[F]],R.restWP[bi[A]]).normalize(),rf=v[10].subVectors(R.restWP[bi[H]],R.restWP[bi[F]]).normalize();
  const qa=q[0].setFromUnitVectors(ra,up).multiply(R.restWQ[bi[A]]);
  // antebraço: metade da torção da mão, para o pulso não ficar "espremido"
  const r0=q[1].setFromUnitVectors(rf,fo),n0=v[11].copy(H0.pal).applyQuaternion(r0),n1=v[12].copy(H0.pal).applyQuaternion(q[2].copy(hq).multiply(q[3].copy(R.restWQ[bi[H]]).invert()));
  n0.addScaledVector(fo,-n0.dot(fo));n1.addScaledVector(fo,-n1.dot(fo));
  const tw=n0.lengthSq()>1e-6&&n1.lengthSq()>1e-6?Math.atan2(v[13].crossVectors(n0,n1).dot(fo),n0.dot(n1)):0;
  const qf=q[4].setFromAxisAngle(fo,tw*0.55).multiply(r0).multiply(R.restWQ[bi[F]]);
  const ba=S.B(A).quaternion,bf=S.B(F).quaternion,bh=S.B(H).quaternion;
  q[5].copy(Q[side+'Shoulder']).invert().multiply(qa);q[6].copy(qa).invert().multiply(qf);q[7].copy(qf).invert().multiply(hq);
  if(w>0.999){ba.copy(q[5]);bf.copy(q[6]);bh.copy(q[7])}else{ba.slerp(q[5],w);bf.slerp(q[6],w);bh.slerp(q[7],w)}
}
// posição do pulso e rotação da mão no espaço da arma (uma vez por arma e esqueleto)
function holdFor(S,name,sc){
  const key=name+sc,c=S.R.holds||(S.R.holds={});if(c[key])return c[key];
  const M=GUN_HOLD[name]||GUN_HOLD.rpg,R=S.R,u=S.body.scale.y,V=(x,y,z)=>new THREE.Vector3(x,y,z),o={M};
  const LR=R.hand.Right.len*u,LL=R.hand.Left.len*u,ct=Math.cos(M.t),st=Math.sin(M.t);
  const mk=(side,d,n)=>basisQ(R.hand[side].dir,R.hand[side].pal,d.normalize(),n,new THREE.Quaternion()).multiply(R.restWQ[R.bi[side+'Hand']]);
  // direita: dedos para a frente, palma encostada do lado direito
  const dr=V(ct,-st,-0.1);o.rq=mk('Right',dr,V(0,0,-1));
  o.rp=V(M.g[0]*sc,M.g[1]*sc,0.36).addScaledVector(dr,-0.36*LR);
  if(!M.f){ // pistola: a esquerda envolve a direita
    const dl=V(0.9,-0.28,0.34);o.lq=mk('Left',dl,V(-0.3,0.1,1).normalize());o.lp=V(M.g[0]*sc+0.2,M.g[1]*sc-0.22,-0.5).addScaledVector(dl,-0.38*LL);o.lx=0;
  }else if(M.v){const dl=V(0.98,-0.12,0.1);o.lq=mk('Left',dl,V(0,0,1));o.lp=V(0,M.f[1]*sc,-0.36).addScaledVector(dl,-0.36*LL);o.lx=1}
  else{const dl=V(0.74,0.05,0.67);o.lq=mk('Left',dl,V(0,1,0));o.lp=V(0,M.f[1]*sc-0.36,0.05).addScaledVector(dl,-0.42*LL);o.lx=1}
  return c[key]=o;
}
const _gh={o:new THREE.Vector3(),d:new THREE.Vector3(),o2:new THREE.Vector3(),d2:new THREE.Vector3(),q:new THREE.Quaternion(),t:new THREE.Vector3(),h:new THREE.Quaternion(),pr:new THREE.Vector3(-0.75,-1,-0.15),pl:new THREE.Vector3(0.45,-1,0),x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1),ry:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2),a:new THREE.Vector3(),b:new THREE.Vector3()};
const FULL_BODY={hit:1,jab:1,cross:1,elbow:1,kick:1,standup:1};
function placeCharGun(p,S,dt){
  const busted=p.pk==='player'&&G.deadKind==='busted';
  const w=p.weapon&&p.weapon!=='fists'&&p.alive&&!busted&&!S.rd&&!S.riding&&!(p.down>0)&&p.state!=='surrender'?p.weapon:null;
  if(S.gunKind!==w){
    if(S.gun){S.root.remove(S.gun);S.gun=null}
    if(w){const nm=gunModelFor(p,w);S.gunName=nm||'rpg';S.gunSc=nm?GUN_SCALE[w]:1;S.gunBack=nm?GUND[nm].x0:-5;
      S.gun=nm?gunMesh(nm,S.gunSc):new THREE.Mesh(gunMeshGeo('rpg'),vcMat);S.gun.castShadow=true;S.root.add(S.gun)}
    S.gunKind=w;S.gw=0;S.ga=S.lowGun?0:1;
    const k=S.R.key?1:0.6;curl(S,'Right',w?1.35:0.22*k,w?1.3:0.3*k);curl(S,'Left',0.22*k,0.3*k);
  }
  if(!S.gun)return;
  const H=holdFor(S,S.gunName,S.gunSc),M=H.M,long=!!M.f,rpg=S.gunName==='rpg',g=_gh,P=_IK.P,Q=_IK.Q,s=S.body.scale.y,u=1/s,sc=S.gunSc;
  const full=S.shot&&FULL_BODY[S.shot],k=Math.min(1,dt*(G.clock-(p.shotAt===undefined?-9:p.shotAt)<0.3?30:12)); // ao atirar, levanta mais rápido
  S.ga+=((S.lowGun?0:1)-S.ga)*k;if(Math.abs(S.ga-(S.lowGun?0:1))<0.005)S.ga=S.lowGun?0:1;
  const tw=full?0:long?1:S.lowGun||S.target.quickdraw?0:1;S.gw+=(tw-S.gw)*k;if(Math.abs(S.gw-tw)<0.005)S.gw=tw;
  armSave(S);
  for(const[n,pr]of IK_CHAIN)ikNode(S,n,pr);
  const gw=S.gw,sr=P.RightArm,sl=P.LeftArm,reach=(S.B('LeftForeArm').position.length()+S.B('LeftHand').position.length())*0.97,fm=M.v||!long?M.fm:lerp(Math.min(M.fm,1.1),M.fm,S.ga);
  if(gw>0){
    const cx=(sr.x+sl.x)/2,cy=(sr.y+sl.y)/2,cz=(sr.z+sl.z)/2;
    // mira
    if(rpg){g.o.set(sr.x-0.35*u,sr.y+1.25*u,sr.z+0.6*u);g.d.set(0,0.02,1)}
    else if(long){g.o.set(sr.x+0.55*u,sr.y+(0.15-M.b*sc)*u,sr.z+clamp(-S.gunBack*sc+0.75,2.7,3.7)*u);g.d.set(0,0,1)}
    else{g.o.set(cx-0.25*u,cy+0.25*u,cz+4.75*u);g.d.set(0,0,1)}
    // baixa: cruzada à frente do corpo, cano para o chão
    if(long){
      if(rpg){g.o2.copy(g.o);g.d2.set(0,0.3,1)}else{g.o2.set(cx-1*u,cy-3.1*u,cz+2.35*u);g.d2.set(0.85,-0.42,0.42)}
      g.o.lerp(g.o2,1-S.ga);g.d.lerp(g.d2,1-S.ga);
    }
    const since=G.clock-(p.shotAt===undefined?-9:p.shotAt),kick=since>=0&&since<0.16?(1-since/0.16)*(w==='shotgun'||w==='sniper'||rpg?1.7:w==='pistol'?1:0.5):0;
    if(kick){g.o.z-=0.3*u*kick;g.d.y+=0.07*kick}
    g.d.normalize();
    g.b.crossVectors(g.d,g.y).normalize();g.a.crossVectors(g.b,g.d);_IK.m.makeBasis(g.d,g.a,g.b);g.q.setFromRotationMatrix(_IK.m);
    // tronco torcido (levou um tiro): a arma recua até a mão esquerda alcançar
    g.t.copy(H.lp);if(H.lx)g.t.x+=fm*sc;g.t.multiplyScalar(u).applyQuaternion(g.q).add(g.o).sub(sl);const far=g.t.length()-reach;
    if(far>0)g.o.addScaledVector(g.t.normalize(),-Math.min(far,2.5*u));
    armIK(S,'Right',g.t.copy(H.rp).multiplyScalar(u).applyQuaternion(g.q).add(g.o),g.h.copy(g.q).multiply(H.rq),g.pr,gw);
  }
  if(!long&&gw<1&&!full){ // pistola abaixada: braço um pouco aberto, para a arma não entrar na perna
    const ra=S.B('RightArm').quaternion;ra.premultiply(g.h.copy(Q.RightShoulder)).premultiply(g.h.setFromAxisAngle(g.z,-0.2*(1-gw))).premultiply(g.h.copy(Q.RightShoulder).invert());
  }
  // a arma acompanha a mão direita, onde quer que ela esteja
  ikNode(S,'RightForeArm','RightArm');P.RightArm.copy(S.B('RightArm').position).applyQuaternion(Q.RightShoulder).add(P.RightShoulder);Q.RightArm.copy(Q.RightShoulder).multiply(S.B('RightArm').quaternion);
  ikNode(S,'RightForeArm','RightArm');ikNode(S,'RightHand','RightForeArm');
  g.q.copy(Q.RightHand).multiply(g.h.copy(H.rq).invert());
  g.o.copy(H.rp).multiplyScalar(-u).applyQuaternion(g.q).add(P.RightHand);
  if(gw>0){
    // a mão esquerda recua no guarda-mão se o braço não alcançar
    let x=H.lx?M.f[0]:0;
    for(let i=0;i<5;i++){g.t.copy(H.lp);g.t.x+=x*sc;g.t.multiplyScalar(u).applyQuaternion(g.q).add(g.o);if(!H.lx||x<=fm||g.t.distanceTo(sl)<=reach)break;x=Math.max(fm,x-(M.f[0]-fm)/4)}
    S.gap=g.t.distanceTo(sl)/reach;armIK(S,'Left',g.t,g.h.copy(g.q).multiply(H.lq),g.pl,gw);
  }
  curl(S,'Left',lerp(0.22,M.f&&!M.v?1.2:1.25,gw),lerp(0.3,M.f&&!M.v?1.15:1.2,gw));
  S.gun.position.copy(g.o).multiplyScalar(s).applyQuaternion(g.ry);S.gun.quaternion.copy(g.ry).multiply(g.q);
}
