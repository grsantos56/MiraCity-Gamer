// ================== MODELOS DAS ARMAS ==================
// "Ultimate Gun Pack", Quaternius (CC0). Cano para +X, punho na origem.
const GUN_SCALE={pistol:1.5,smg:1.9,shotgun:1.65,rifle:1.65,sniper:1.6};
// aparência por dono; não muda dano nem cadência
const GUN_LOOK={
  player:{pistol:['Pistol_2'],smg:['SubmachineGun_2'],shotgun:['Shotgun_3'],rifle:['AssaultRifle_2'],sniper:['SniperRifle_6']},
  cop:{pistol:['Pistol_1'],smg:['SubmachineGun_5'],shotgun:['Shotgun_1'],rifle:['AssaultRifle2_1'],sniper:['SniperRifle_6']},
  other:{pistol:['Pistol_5','Revolver_1','Revolver_3'],smg:['SubmachineGun_1','SubmachineGun_3'],shotgun:['Shotgun_SawedOff','Shotgun_4'],rifle:['AssaultRifle_3','AssaultRifle_5'],sniper:['SniperRifle_6']},
};
const gunCache={};let gunMat=null;
function gunModelFor(p,w){
  const L=(GUN_LOOK[p.pk]||GUN_LOOK.other)[w];if(!L||typeof GUND==='undefined')return null;
  if(p._gv===undefined)p._gv=Math.random();
  return L[Math.floor(p._gv*L.length)];
}
function gunGeo(name,scale){
  const key=name+scale;if(gunCache[key])return gunCache[key];
  const D=GUND[name],n=D.n,b=s=>{const x=atob(s),a=new Uint8Array(x.length);for(let i=0;i<x.length;i++)a[i]=x.charCodeAt(i);return a};
  const p=new Int16Array(b(D.pos).buffer),m=new Int8Array(b(D.nrm).buffer),c=b(D.col),P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=p[i*3+k]*D.k*scale;N[i*3+k]=m[i*3+k]/127;C[i*3+k]=D.pal[c[i]][k]}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(b(D.idx).buffer),1));g.computeBoundingSphere();
  return gunCache[key]=g;
}
function gunMesh(name,scale){
  if(!gunMat)gunMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.5,metalness:0.25});
  const m=new THREE.Mesh(gunGeo(name,scale),gunMat);m.castShadow=true;return m;
}
