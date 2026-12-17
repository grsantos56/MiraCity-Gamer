// ================== PERSONAGENS ANIMADOS ==================
// Esqueleto e animações: Mixamo (Adobe). Corpo: malha simplificada e recolorida por região. Jab, cruzado e guarda: Universal Animation Library (Quaternius, CC0).
const FOOT_K=0.55; // escala de velocidade a pé (casada com o passo das animações)
const CHR={};
const REG={face:0,hair:1,torso:2,uarm:3,farm:4,hand:5,pants:6,shin:7,shoe:8,cap:9,lhair:10,eye:11,badge:12,belt:13,brow:14};
const UPPER=['Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand'];
function _b64(s){const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
function initChars(){
  const D=ANIMD,m=D.mesh,n=m.n;
  const reg=_b64(m.reg),UV=new Float32Array(n*2);
  for(let i=0;i<n;i++){UV[i*2]=(reg[i]+0.5)/16;UV[i*2+1]=0.5}
  const aUV=new THREE.BufferAttribute(UV,2),aSI=new THREE.BufferAttribute(_b64(m.si),4),aSW=new THREE.BufferAttribute(_b64(m.sw),4,true);
  const aIdx=new THREE.BufferAttribute(new Uint16Array(_b64(m.idx).buffer),1);
  const mkGeo=(pk,nk)=>{
    const p16=new Int16Array(_b64(m[pk]).buffer),n8=new Int8Array(_b64(m[nk]).buffer),P=new Float32Array(n*3),N=new Float32Array(n*3);
    for(let i=0;i<n*3;i++){P[i]=p16[i]/100;N[i]=n8[i]/127}
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));
    g.setAttribute('uv',aUV);g.setAttribute('skinIndex',aSI);g.setAttribute('skinWeight',aSW);g.setIndex(aIdx);
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,80,0),140);return g;
  };
  CHR.geoF=mkGeo('pos','nrm');CHR.geoM=mkGeo('posM','nrmM');
  addFingers(CHR,ANIMD,CHR.geoM);rigSetup(CHR,ANIMD,10);
  CHR.spdK=L=>0.1*L.h;
  CHR.ready=true;
}
function rigSetup(R,D,hpDiv){
  const bs=[];for(const b of D.bones){const o=new THREE.Bone();o.name=b[0];o.position.set(b[2],b[3],b[4]);o.quaternion.set(b[5],b[6],b[7],b[8]);bs.push(o);if(b[1]>=0)bs[b[1]].add(o)}
  bs[0].updateMatrixWorld(true);
  R.D=D;R.inv=bs.map(b=>new THREE.Matrix4().copy(b.matrixWorld).invert());
  R.restQ=bs.map(b=>b.quaternion.clone());R.restWQ=bs.map(b=>b.getWorldQuaternion(new THREE.Quaternion()));
  R.bi={};D.bones.forEach((b,i)=>R.bi[b[0]]=i);
  const raise=(name,ang)=>{const i=R.bi[name],pi=D.bones[i][1];const pw=R.restWQ[pi],Q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),ang);
    return pw.clone().invert().multiply(Q).multiply(pw).multiply(R.restQ[i])};
  R.surL=raise('LeftArm',1.25);R.surR=raise('RightArm',-1.25);
  // pose de pilotar moto (direções no espaço do modelo: +Z frente, +X esquerda)
  R.restWP=bs.map(b=>b.getWorldPosition(new THREE.Vector3()));
  const V=(x,y,z)=>new THREE.Vector3(x,y,z).normalize();
  const spec={LeftUpLeg:['LeftLeg',V(0.16,-0.18,0.97)],RightUpLeg:['RightLeg',V(-0.16,-0.18,0.97)],LeftLeg:['LeftFoot',V(0.05,-0.9,0.42)],RightLeg:['RightFoot',V(-0.05,-0.9,0.42)],
    LeftArm:['LeftForeArm',V(0.34,-0.42,0.84)],RightArm:['RightForeArm',V(-0.34,-0.42,0.84)],LeftForeArm:['LeftHand',V(0.12,-0.22,0.97)],RightForeArm:['RightHand',V(-0.12,-0.22,0.97)]};
  const lean=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),0.2),Wq=[];R.ride={};
  D.bones.forEach((b,i)=>{const p=b[1],sp=spec[b[0]];let w;
    if(p<0)w=lean.clone().multiply(R.restWQ[i]);
    else if(sp&&R.bi[sp[0]]!==undefined){const rd=R.restWP[R.bi[sp[0]]].clone().sub(R.restWP[i]).normalize();w=new THREE.Quaternion().setFromUnitVectors(rd,sp[1]).multiply(R.restWQ[i])}
    else w=Wq[p].clone().multiply(R.restQ[i]);
    Wq[i]=w;
    if(p<0)R.ride[b[0]]=w.clone();else if(sp)R.ride[b[0]]=Wq[p].clone().invert().multiply(w);
  });
  R.hipRest=new THREE.Vector3(D.bones[0][2],D.bones[0][3],D.bones[0][4]);
  // rendição: braços para cima, pela direção do osso (vale para pose em T ou braços abaixados)
  const up=(name,child,dir)=>{const i=R.bi[name],pi=D.bones[i][1],rd=R.restWP[R.bi[child]].clone().sub(R.restWP[i]).normalize();
    const w=new THREE.Quaternion().setFromUnitVectors(rd,dir).multiply(R.restWQ[i]);return R.restWQ[pi].clone().invert().multiply(w)};
  R.surL=up('LeftArm','LeftForeArm',V(0.32,0.94,0.08));R.surR=up('RightArm','RightForeArm',V(-0.32,0.94,0.08));
  R.clips={};const fixed={};
  const mk=(name,c,filter,kind)=>{
    const fx=fixed[kind||name]||(fixed[kind||name]=poseClip(R,D,kind||name.replace('Lo',''),c,hpDiv));
    const F=fx.F,times=new Float32Array(F);for(let i=0;i<F;i++)times[i]=i/30;
    const q=fx.q,nb=c.bones.length,tracks=[];
    c.bones.forEach((bi,k)=>{const bn=D.bones[bi][0];if(filter&&!filter(bn))return;
      const v=new Float32Array(F*4);for(let f=0;f<F;f++)for(let j=0;j<4;j++)v[f*4+j]=q[(f*nb+k)*4+j];
      tracks.push(new THREE.QuaternionKeyframeTrack(bn+'.quaternion',times,v))});
    if(fx.hp&&(!filter||filter('Hips'))){const v=fx.hp;tracks.push(new THREE.VectorKeyframeTrack('Hips.position',times,v))}
    const clip=new THREE.AnimationClip(name,(F-1)/30,tracks);clip.loop=c.loop;clip.spd=c.spd;clip.imp=c.imp||0;R.clips[name]=clip;
  };
  for(const k in D.clips)mk(k,D.clips[k]);
  mk('aimP',D.clips.aim,bn=>UPPER.includes(bn),'aimP');mk('carry',D.clips.aim,bn=>UPPER.includes(bn),'carry');
  mk('guardUp',D.clips.guard,bn=>UPPER.includes(bn),'guard');
  const lower=bn=>!UPPER.includes(bn);
  for(const k of['idle','walk','run'])mk(k+'Lo',D.clips[k],lower);
}
// ---------- pose dos braços ----------
// As animações originais de "parado" e "andar" seguravam os braços em guarda. Aqui os braços são
// recalculados uma vez, ao carregar: soltos ao lado do corpo, balançando com a perna oposta no passo,
// pistola com os braços estendidos (aimP) e arma longa cruzada à frente do corpo (carry).
function poseClip(R,D,kind,c,hpDiv){
  const nb=c.bones.length,q16=new Int16Array(_b64(c.q).buffer),h16=c.hp?new Int16Array(_b64(c.hp).buffer):null;
  const idle=kind==='idle',F=idle?121:c.F,q=new Float32Array(F*nb*4),hp=h16?new Float32Array(F*3):null;
  for(let f=0;f<F;f++){const s=idle?0:f;for(let i=0;i<nb*4;i++)q[f*nb*4+i]=q16[s*nb*4+i]/32767;if(hp)for(let i=0;i<3;i++)hp[f*3+i]=h16[s*3+i]/hpDiv}
  if(!['idle','walk','aimP','carry'].includes(kind))return{F,q,hp};
  const Qn=()=>new THREE.Quaternion(),V=(x,y,z)=>new THREE.Vector3(x,y,z).normalize(),bi=R.bi,X=V(1,0,0),Y=V(0,1,0);
  const slot={};c.bones.forEach((b,k)=>slot[b]=k);
  const dirOf=(a,b)=>R.restWP[bi[b]].clone().sub(R.restWP[bi[a]]);
  const aim=(bone,child,dir,yaw)=>Qn().setFromAxisAngle(Y,yaw).multiply(Qn().setFromUnitVectors(dirOf(bone,child).normalize(),dir)).multiply(R.restWQ[bi[bone]]);
  const W=D.bones.map(Qn),L=D.bones.map(Qn);
  const fk=()=>{for(let i=0;i<D.bones.length;i++){const p=D.bones[i][1];if(p<0)W[i].copy(L[i]);else W[i].copy(W[p]).multiply(L[i])}};
  const delta=n=>W[bi[n]].clone().multiply(R.restWQ[bi[n]].clone().invert());
  const gunPose=kind==='aimP'||kind==='carry';
  for(let f=0;f<F;f++){
    D.bones.forEach((b,i)=>{const k=slot[i];if(k===undefined)L[i].copy(R.restQ[i]);else L[i].fromArray(q,(f*nb+k)*4).normalize()});
    const ph=f/(F-1)*TAU,soft=(n,t)=>{if(bi[n]!==undefined)L[bi[n]].slerp(R.restQ[bi[n]],t)};
    soft('LeftShoulder',0.75);soft('RightShoulder',0.75);
    if(gunPose){for(const n of['Spine','Spine1','Spine2'])soft(n,0.8);soft('Neck',0.85);soft('Head',0.85)}
    if(idle){soft('Spine',0.35);L[bi.Spine1].multiply(Qn().setFromAxisAngle(X,Math.sin(ph)*0.014));L[bi.Head].multiply(Qn().setFromAxisAngle(Y,Math.sin(ph)*0.035))}
    fk();
    const fw=V(0,0,1).applyQuaternion(delta('Spine2')),yaw=gunPose?0:Math.atan2(fw.x,fw.z);
    const thigh=s=>{const d=dirOf(s+'UpLeg',s+'Leg').applyQuaternion(delta(s+'UpLeg')).applyAxisAngle(Y,-yaw);return Math.atan2(d.z,-d.y)};
    const step=kind==='walk'?(thigh('Right')-thigh('Left'))*0.5:0;
    for(const[side,sx]of[['Left',1],['Right',-1]]){
      const A=side+'Arm',FA=side+'ForeArm',H=side+'Hand';let up,fo;
      if(kind==='aimP'){
        const la=dirOf(A,FA).length(),lf=dirOf(FA,H).length(),x0=Math.abs(R.restWP[bi[A]].x),sn=clamp((x0*0.92-0.12*la)/lf,0.1,0.75);
        up=V(-0.12*sx,-0.3,0.94);fo=V(-sn*sx,0.14,Math.sqrt(1-sn*sn));
      }else if(kind==='carry'){up=side==='Left'?V(0.14,-0.86,0.48):V(-0.3,-0.94,-0.12);fo=side==='Left'?V(-0.55,-0.08,0.83):V(0.34,-0.42,0.84)}
      else{
        const sw=idle?0.02+Math.sin(ph)*0.02:step*sx*0.72,bend=idle?0.2+Math.sin(ph)*0.015:0.2+0.45*Math.max(0,sw)+0.08,out=idle?0.17:0.15;
        up=V(out*sx,-Math.cos(sw),Math.sin(sw));fo=V(0.05*sx,-Math.cos(sw+bend),Math.sin(sw+bend));
      }
      const wa=aim(A,FA,up,yaw),wf=aim(FA,H,fo,yaw);
      L[bi[A]].copy(W[D.bones[bi[A]][1]]).invert().multiply(wa);L[bi[FA]].copy(wa).invert().multiply(wf);L[bi[H]].copy(R.restQ[bi[H]]);
    }
    for(const i in slot)L[i].toArray(q,(f*nb+slot[i])*4);
  }
  // sinal contínuo entre quadros (evita giro longo na interpolação)
  for(let k=0;k<nb;k++)for(let f=1;f<F;f++){const a=((f-1)*nb+k)*4,b=(f*nb+k)*4;if(q[a]*q[b]+q[a+1]*q[b+1]+q[a+2]*q[b+2]+q[a+3]*q[b+3]<0)for(let j=0;j<4;j++)q[b+j]*=-1}
  return{F,q,hp};
}
// ---------- personagens com modelo próprio (Meshy) ----------
const RIGS={};
const RIG_H={kayo:18.4,gabis:18.3,isaleo:17.8,policial:17.0,kaua:18.2};
function getRig(key){
  if(RIGS[key])return RIGS[key];
  const D=RIGD[key],m=D.mesh,n=m.n,R={key};
  if(!D.clips){D.clips={};const C=RIGD[D.clipsFrom].clips;for(const k in C)if(!D.skip.includes(k))D.clips[k]=C[k]} // mesmo esqueleto: reaproveita as animações
  const p16=new Int16Array(_b64(m.pos).buffer),n8=new Int8Array(_b64(m.nrm).buffer),u16=new Uint16Array(_b64(m.uv).buffer);
  const P=new Float32Array(n*3),N=new Float32Array(n*3),UV=new Float32Array(n*2);
  for(let i=0;i<n*3;i++){P[i]=p16[i]/D.ps;N[i]=n8[i]/127}
  for(let i=0;i<n*2;i++)UV[i]=u16[i]/65535;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(UV,2));
  g.setAttribute('skinIndex',new THREE.BufferAttribute(_b64(m.si),4));g.setAttribute('skinWeight',new THREE.BufferAttribute(_b64(m.sw),4,true));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(_b64(m.idx).buffer),1));
  g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,D.height*0.5,0),D.height*0.9);
  R.geo=g;
  const tex=new THREE.TextureLoader().load(D.tex);tex.flipY=false;tex.encoding=THREE.sRGBEncoding;tex.anisotropy=2;
  R.mat=new THREE.MeshStandardMaterial({map:tex,skinning:true,roughness:0.8,metalness:0});
  addFingers(R,D,g);rigSetup(R,D,D.hs);
  R.scale=(RIG_H[key]||18)/D.height;R.spdK=()=>D.k*R.scale;
  return RIGS[key]=R;
}
function rigFor(p){
  if(typeof RIGD==='undefined')return null;
  if(p._rig!==undefined)return p._rig;
  let k=null;
  if(p.pk==='player')k='isaleo';
  else if(p.pk==='cop'&&Math.random()<0.4)k='policial';
  else if(p.pk==='civ'&&Math.random()<0.12&&G.peds.filter(q=>q._rig==='kaua'&&q.alive).length<2)k='kaua';
  if(!k&&p.pk==='civ'&&Math.random()<0.12&&!G.peds.some(q=>q._rig==='kayo'&&q.alive))k='kayo';
  if(!k&&p.pk==='civ'&&Math.random()<0.12&&!G.peds.some(q=>q._rig==='gabis'&&q.alive))k='gabis';
  if(k&&!RIGD[k])k=null;
  return p._rig=k;
}
// ---------- visual de cada pessoa ----------
const C_SKINS=['#f1c9a5','#e0ac83','#c68a5e','#a86b45','#8a5434','#6b3e26','#4f2c1c'];
const C_HAIR=['#1a1410','#2b1d14','#3d2817','#5a3a1e','#7a5230','#b08a5a','#8f8f8f','#d8d0c0'];
const C_SHIRT=['#e8e8e8','#f5f5f5','#2f6fd6','#d64545','#2f9e5a','#f0c419','#ff7f2a','#7a4fd6','#1fb5b5','#f06aa8','#3c3c3c','#8b5a2b','#9fc9ff','#c7e86a','#ffb3c1','#0f4c81'];
const C_PANTS=['#2b2f3a','#3b4a6b','#5a4a3a','#222222','#6b6f78','#2f3d63','#4a3b2b','#7a6a4f','#1d3a5f','#5c6b3a'];
const C_SHOES=['#f2f2f2','#1b1b1b','#5a3a20','#2f4f8f','#b33a3a','#d8d0c0'];
function lookFor(p){
  if(p._look)return p._look;
  const r=(a)=>a[(Math.random()*a.length)|0];
  const fem=p.pk==='player'?false:p.pk==='npc'?/Iracema|Dona|Maria|Ana|Rita|Tia/i.test(p.name||''):p.pk==='cop'?Math.random()<0.2:p.pk==='gang'?Math.random()<0.15:Math.random()<0.5;
  const L={male:!fem,skin:p.skin||r(C_SKINS),hair:p.hair||r(C_HAIR),shirt:p.shirt||r(C_SHIRT),pants:p.pants||r(C_PANTS),shoe:r(C_SHOES),
    sleeve:Math.random()<0.25,shorts:Math.random()<(fem?0.25:0.35),long:fem?Math.random()<0.75:Math.random()<0.04,bald:!fem&&Math.random()<0.12,cap:p.cap||(!fem&&Math.random()<0.12?r(['#b71c1c','#1d3a5f','#f2f2f2','#2f2f2f']):null),badge:false,belt:null,
    h:fem?0.92+Math.random()*0.09:0.98+Math.random()*0.1};
  if(p.pk==='cop'){L.pants='#16233f';L.shoe='#111111';L.sleeve=true;L.shorts=false;L.long=fem&&Math.random()<0.5;L.badge=true;L.belt='#111111';L.bald=false}
  else if(p.pk==='gang'){L.shorts=Math.random()<0.4;L.shoe=r(['#f2f2f2','#1b1b1b','#b33a3a'])}
  else if(p.pk==='player'){L.pants='#2f3d63';L.shoe='#f2f2f2';L.sleeve=false;L.shorts=false;L.long=false;L.bald=false;L.cap=p.cap||null;L.h=1.03}
  if(L.long)L.cap=null;
  p._look=L;return L;
}
function lookPalette(L){
  const a=new Uint8Array(16*4),set=(i,hex,al)=>{const c=new THREE.Color(hex);a[i*4]=c.r*255;a[i*4+1]=c.g*255;a[i*4+2]=c.b*255;a[i*4+3]=al===undefined?255:al};
  set(REG.face,L.skin);set(REG.hair,L.bald?L.skin:L.hair);set(REG.torso,L.shirt);set(REG.uarm,L.shirt);
  set(REG.farm,L.sleeve?L.shirt:L.skin);set(REG.hand,L.skin);set(REG.pants,L.pants);set(REG.shin,L.shorts?L.skin:L.pants);
  set(REG.shoe,L.shoe);set(REG.cap,L.cap||L.hair);set(REG.lhair,L.hair);set(REG.eye,'#1a1410');set(REG.badge,'#f2c230');
  set(REG.belt,L.belt||L.pants);set(REG.brow,L.bald?L.skin:new THREE.Color(L.hair).multiplyScalar(0.8).getStyle());
  const t=new THREE.DataTexture(a,16,1,THREE.RGBAFormat);t.encoding=THREE.sRGBEncoding;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;
  return t;
}
// ---------- armas na mão ----------
function gunMeshGeo(kind){
  const key='g3'+kind;let geo=geoCache.get(key);if(geo)return geo;
  const g=GB(),k=c3('#1d1d1d'),w=c3('#4a3523');
  gbBox(g,-5,-0.9,-0.9,6.5,0.9,0.9,c3('#3a4a2a'));gbBox(g,6.5,-1.3,-1.3,8.5,1.3,1.3,c3('#5a6a3a'));gbBox(g,0.95,-2,-0.25,1.45,-0.9,0.25,k);gbBox(g,3.35,-1.9,-0.25,3.85,-0.9,0.25,w);
  geo=gbGeo(g);geoCache.set(key,geo);return geo;
}
// ---------- criação ----------
function makeCharMesh(p){
  if(!CHR.ready)initChars();
  const rk=rigFor(p),R=rk?getRig(rk):CHR,L=lookFor(p);
  const root=new THREE.Group(),body=new THREE.Group();
  body.rotation.y=Math.PI/2;body.scale.setScalar(rk?R.scale:0.1*L.h);root.add(body);
  let mat,pal=null;
  if(rk)mat=R.mat;
  else{pal=lookPalette(L);mat=new THREE.MeshStandardMaterial({map:pal,skinning:true,roughness:0.85,metalness:0})}
  const mesh=new THREE.SkinnedMesh(rk?R.geo:(L.male?CHR.geoM:CHR.geoF),mat);
  const bones=[];for(const b of R.D.bones){const o=new THREE.Bone();o.name=b[0];o.position.set(b[2],b[3],b[4]);o.quaternion.set(b[5],b[6],b[7],b[8]);bones.push(o);if(b[1]>=0)bones[b[1]].add(o)}
  mesh.add(bones[0]);mesh.bind(new THREE.Skeleton(bones,R.inv),new THREE.Matrix4());
  body.add(mesh);mesh.castShadow=true;mesh.frustumCulled=true;
  const B=n=>bones[R.bi[n]];
  if(!rk){
    if(!L.cap)B('Cap').scale.setScalar(0);
    if(!L.long)B('Hair').scale.setScalar(0);
    if(!L.badge)B('Badge').scale.setScalar(0);
  }
  const mixer=new THREE.AnimationMixer(mesh);
  const S={R,root,body,mesh,mixer,B,acts:{},w:{},gun:null,gunKind:null,shot:null,shotT:0,atkId:0,rec:null,fist:0,hitSeen:p.hitAt||0,spd:0,px:p.x,py:p.y,loco:'idle',skip:0,acc:0,dead:false,L,idleT:0};
  S.hipH=R.restWP[0].y*body.scale.y;
  root.userData.ch=S;S.rgSeen=p.rgImp?p.rgImp.t:0;
  root.userData.dispose=()=>{mixer.stopAllAction();mixer.uncacheRoot(mesh);if(mesh.skeleton)mesh.skeleton.dispose();if(pal){mat.dispose();pal.dispose()}};   // skeleton.dispose libera a textura de ossos da GPU
  if(!p.alive){if(p.rdP)rdRestore(p,S);else setDeadPose(S)}
  return root;
}
function chAct(S,name){
  let a=S.acts[name];if(a)return a;
  const clip=S.R.clips[name];a=S.mixer.clipAction(clip);
  if(!clip.loop){a.setLoop(THREE.LoopOnce,1);a.clampWhenFinished=true}
  a.setEffectiveWeight(0);S.acts[name]=a;S.w[name]=0;return a;
}
const SYNC={walkLo:'walk',walk:'walkLo',runLo:'run',run:'runLo',idleLo:'idle',idle:'idleLo'};
function setDeadPose(S){
  S.dead=true;S.shot=null;
  for(const k in S.acts){S.acts[k].stop();S.w[k]=0}
  const a=chAct(S,'standup');a.reset();a.timeScale=-1;a.time=0;a.play();a.setEffectiveWeight(1);S.w.standup=1;a.paused=true;
  S.mixer.update(0);
}
// ---------- reação ao golpe ----------
// inclina coluna, pescoço e cabeça na direção do empurrão, por cima de qualquer animação
const REC_B=[['Spine1',0.16],['Spine2',0.2],['Neck',0.22],['Head',0.3]],REC_P=['Hips','Spine'],_rcQ=[0,1,2,3].map(()=>new THREE.Quaternion()),_rcA=new THREE.Vector3();
function recoilRestore(S){if(S.recOn){REC_B.forEach((b,i)=>S.B(b[0]).quaternion.copy(S.recQ[i]));S.recOn=false}}
function recoilApply(S,dt,hold){
  const r=S.rec;if(!hold)r.t+=dt;
  if(r.t>0.42){S.rec=null;return}
  const e=r.t<0.06?r.t/0.06:Math.pow(1-(r.t-0.06)/0.36,2);     // vai rápido, volta devagar
  if(!S.recQ)S.recQ=REC_B.map(()=>new THREE.Quaternion());
  _rcA.set(r.x,0,r.z).normalize();                             // eixo: cima × empurrão
  const W=_rcQ[0].identity();for(const n of REC_P)W.multiply(S.B(n).quaternion);
  REC_B.forEach((b,i)=>{
    const q=S.B(b[0]).quaternion;S.recQ[i].copy(q);
    _rcQ[1].setFromAxisAngle(_rcA,b[1]*r.k*e);
    q.premultiply(W).premultiply(_rcQ[1]).premultiply(_rcQ[2].copy(W).invert());
    W.multiply(q);
  });
  S.recOn=true;
}
// ---------- atualização por quadro ----------
function updateChar(p,S,dt,lod){
  const root=S.root;
  // física: boneco de pano
  if(p.rgImp&&p.rgImp.t!==S.rgSeen){S.rgSeen=p.rgImp.t;if(!S.riding&&!p.car&&!(p.pk==='player'&&G.deadKind==='busted'&&p.alive))rdBegin(p,S,p.rgImp)}
  if(S.rd){if(S.rd.asleep&&S.rd.done&&!p.alive)return;if(rdUpdate(p,S,dt)){if(S.rd&&S.rd.asleep&&!p.alive)S.rd.done=true;return}}
  // velocidade real (suavizada)
  let mv=Math.hypot(p.x-S.px,p.y-S.py);S.px=p.x;S.py=p.y;if(mv>60)mv=0;
  const inst=dt>0?Math.min(mv/dt,200):0;S.spd+= (inst-S.spd)*Math.min(1,dt*10);
  const isPl=p.pk==='player';
  const dead=!p.alive&&!(isPl&&G.deadKind==='busted');
  if(S.riding&&!dead){S.target={idle:1};S.shot=null;S.spd=0;S.loco='idle'}
  // morte
  else if(dead){
    if(!S.dead){
      S.dead=true;S.shot=null;
      const a=chAct(S,'standup');a.reset();a.timeScale=-2.3;a.time=S.R.clips.standup.duration;a.play();
    }
    S.target={standup:1};
  }else{
    if(S.dead){S.dead=false;const a=chAct(S,'standup');a.reset();a.timeScale=1.7;a.time=0;a.paused=false;a.play();S.shot='standup';S.shotT=S.R.clips.standup.duration/1.7}
    const L=S.L,sc=S.R.spdK(L);
    // só levanta a arma em combate; fora dele anda com ela abaixada
    const hasGun=p.weapon&&p.weapon!=='fists'&&p.state!=='surrender',pistol=p.weapon==='pistol';
    const fight=isPl?p.aimT>-1.2:(p.state==='attack'||p.state==='fight'||p.state==='chase')&&p.sees&&(p.pk!=='cop'||G.wanted>=2);
    const armed=hasGun&&fight;S.lowGun=hasGun&&!fight;
    // golpe (soco/chute)
    // a animação segue o relógio do golpe (p.atk.t): o punho chega no quadro em que o dano acontece
    if(p.atk){
      const nm=p.atk.name,a=chAct(S,nm);
      if(S.atkId!==p.atk.id){S.atkId=p.atk.id;a.reset();a.timeScale=1e-5;a.play();S.shot=nm;S.shotT=9}
      a.time=Math.min(p.atk.t*p.atk.mv.ts,S.R.clips[nm].duration-0.001);
    }else if(S.shot&&MOVES[S.shot])S.shot=null;
    // levou dano
    if(p.hitAt&&p.hitAt!==S.hitSeen){S.hitSeen=p.hitAt;
      const hm=p.hitMel;p.hitMel=null;
      if(hm){ // golpe: o tronco cede na direção do empurrão; os fortes fazem cambalear
        const r=Math.atan2(hm.uy,hm.ux)-p.a;S.rec={t:0,k:hm.k,x:Math.cos(r),z:Math.sin(r)};
        if(hm.heavy&&!p.atk){const a=chAct(S,'hit');a.reset();a.timeScale=1.35;a.time=0.1;a.play();S.shot='hit';S.shotT=0.7}
      }else if(!S.shot||S.shot==='hit'||S.shot==='hitUp'){const still=S.spd<6&&!armed,nm=still?'hit':'hitUp';const a=chAct(S,nm);a.reset();a.timeScale=1.5;a.time=still?0.1:0.12;a.play();S.shot=nm;S.shotT=0.55}
    }
    if(S.shot){S.shotT-=dt;if(S.shotT<=0||(S.shot==='standup'&&S.spd>6))S.shot=null}
    // locomoção
    const sp=S.spd;
    if(S.loco==='idle'&&sp>3.5)S.loco='walk';else if(S.loco==='walk'&&sp<2)S.loco='idle';
    if(S.loco!=='run'&&sp>(armed?30:15.5))S.loco='run';else if(S.loco==='run'&&sp<(armed?26:12.5))S.loco='walk';
    const lc=S.loco;
    const T={};
    const natW=S.R.clips.walk.spd*sc,natR=S.R.clips.run.spd*sc,natF=S.R.clips.rifle.spd*sc;
    if(FULL_BODY[S.shot])T[S.shot]=1;
    else{
      const hitUp=S.shot==='hitUp',C=S.R.clips,guard=S.guard=!hasGun&&fighting(p)&&p.state!=='surrender'&&p.state!=='flee';
      S.idleT=(lc==='idle'&&!hitUp&&!guard)?S.idleT+dt:0;
      if(guard&&!hitUp&&lc==='idle')T.guard=1;
      else if(armed&&!pistol&&lc==='run'&&C.runShoot&&!hitUp)T.runShoot=1;
      else if(lc==='idle'&&S.idleT>7&&!hitUp&&(hasGun?(C.quickdraw&&pistol):C.crouch))T[hasGun?'quickdraw':'crouch']=1;
      else if(armed&&!pistol&&lc==='walk'&&sp>17&&!hitUp)T.rifle=1;
      else{
        const up=hitUp?'hitUp':armed?(pistol?'aimP':'aim'):hasGun&&!pistol?'carry':guard&&(lc!=='run'||p.foe)?'guardUp':null;
        T[(lc==='idle'?'idle':lc==='walk'?'walk':'run')+(up?'Lo':'')]=1;
        if(up)T[up]=1;
        if(hitUp&&hasGun){const hold=armed?(pistol?'aimP':'aim'):pistol?null:'carry';if(hold){T.hitUp=0.3;T[hold]=0.7}} // leva o tiro sem largar a arma
      }
    }
    S.target=T;
    // velocidade de reprodução
    // em guarda, recuando: o passo anda para trás
    const bk=S.guard&&(p.svx||0)*Math.cos(p.a)+(p.svy||0)*Math.sin(p.a)<-3?-1:1;
    for(const k of['walk','walkLo'])if(S.acts[k])S.acts[k].timeScale=clamp(sp/natW,0.6,1.7)*bk;
    for(const k of['run','runLo'])if(S.acts[k])S.acts[k].timeScale=clamp(sp/natR,0.7,2.1);
    if(S.acts.rifle)S.acts.rifle.timeScale=clamp(sp/natF,0.6,1.8);
    if(S.acts.runShoot)S.acts.runShoot.timeScale=clamp(sp/(S.R.clips.runShoot.spd*sc),0.7,2.2);
  }
  // pesos (transição suave)
  const T=S.target,k=Math.min(1,dt*(p.atk?24:S.shot?16:10));
  for(const n in T){const a=chAct(S,n);if(!a.isRunning()&&!(S.dead&&n==='standup')){const s=SYNC[n];if(s&&S.acts[s]&&S.acts[s].isRunning())a.time=S.acts[s].time;a.enabled=true;a.paused=false;a.play()}}
  for(const n in S.acts){
    const t=T[n]||0;let w=S.w[n]||0;w+=(t-w)*k;if(t===0&&w<0.01)w=0;S.w[n]=w;
    const a=S.acts[n];a.setEffectiveWeight(w);if(w===0&&t===0&&a.isRunning()&&n!=='standup')a.stop();
  }
  // atualiza esqueleto (economia de CPU para quem está longe)
  armRestore(S);recoilRestore(S);
  S.acc+=dt;
  if(lod===0||(S.skip=(S.skip+1)%(lod+1))===0||S.blendT>0){S.mixer.update(S.acc);S.acc=0}
  rdBlend(S,dt);
  if(S.rec)recoilApply(S,dt,p.hs>0);
  // punhos fechados na briga
  {const t=!S.gunKind&&p.alive&&fighting(p)?1:0;if(S.fist!==t&&!S.gunKind){S.fist=t;const k=S.R.key?1:0.6;for(const s of['Left','Right'])curl(S,s,t?1.45:0.22*k,t?1.5:0.3*k)}}
  if(S.riding&&!dead){for(const n in S.R.ride){const b=S.B(n);if(b)b.quaternion.copy(S.R.ride[n])}S.B('Hips').position.copy(S.R.hipRest)}
  // rendição / preso: braços para cima
  if(p.alive&&(p.state==='surrender'||(isPl&&G.deadKind==='busted'))){
    S.B('LeftArm').quaternion.slerp(S.R.surL,0.9);S.B('RightArm').quaternion.slerp(S.R.surR,0.9);
  }
}
