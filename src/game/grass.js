// ================== CAPIM E DETALHE DO CHÃO ==================
// Texturas: "Sparse Grass" e "Grass Medium 02", Poly Haven (CC0).
// 1) Perto da câmera o chão ganha a foto da grama em alta resolução, por cima do desenho do bloco.
// 2) Os tufos são o modelo 3D "fotografado" de frente e de lado em dois planos cruzados (4 triângulos).
const GDET={tex:{value:null},on:{value:0}};
const groundShader=s=>{
  s.uniforms.gDet=GDET.tex;s.uniforms.gDetOn=GDET.on;
  // repetições inteiras por bloco: a textura emenda entre blocos vizinhos
  s.fragmentShader='uniform sampler2D gDet;uniform float gDetOn;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {
    float gz=1.0/gl_FragCoord.w,gf=gDetOn*(1.0-smoothstep(350.0,900.0,gz));
    if(gf>0.0){
      vec3 b=diffuseColor.rgb;float mx=max(b.r,max(b.g,b.b)),mn=min(b.r,min(b.g,b.b));
      // só em grama e terra: asfalto, calçada e paralelepípedo são acinzentados; água é azul
      float w=smoothstep(0.45,0.7,(mx-mn)/max(mx,0.001))*step(b.b,b.g);
      vec3 d=mapTexelToLinear(texture2D(gDet,vUv*14.0)).rgb/vec3(0.0802,0.0458,0.0458);d.b=d.g;
      float m=dot(mapTexelToLinear(texture2D(gDet,vUv.yx*5.0)).rgb,vec3(5.4,11.0,0.0))*1.07;
      d=mix(vec3(dot(d,vec3(0.4,0.6,0.0))),d,0.4)*mix(1.0,m,0.3);
      diffuseColor.rgb*=mix(vec3(1.0),clamp(d,0.35,2.0),w*gf);
    }
  }`);
};
function groundMat(tex){const m=new THREE.MeshLambertMaterial({map:tex});m.onBeforeCompile=groundShader;return m}

const TOUCH='ontouchstart' in window;
const GR={on:false,mesh:null,blocks:new Map(),B:160,R:TOUCH?240:380,CELL:TOUCH?12:7.6,MAX:TOUCH?1800:8000,fx:1e9,fz:1e9,dirty:true,time:{value:0},focus:{value:null}};
function initGrass(){
  const det=gtex('gramaHD');
  if(det){GDET.tex.value=det;GDET.on.value=1;renderer.initTexture(det)}
  if(!GFX.img.tufos||!TEXD.tufosMeta)return;
  const P=[],U=[],Nn=[],I=[];
  for(let k=0;k<2;k++){const b=k*4;
    for(const[x,y]of[[-0.5,0],[0.5,0],[0.5,1],[-0.5,1]]){P.push(k?0:x,y,k?x:0);U.push(x+0.5,y);Nn.push(0,1,0)}
    I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  GR.vari=new THREE.InstancedBufferAttribute(new Float32Array(GR.MAX),1);GR.vari.setUsage(THREE.DynamicDrawUsage);g.setAttribute('gv',GR.vari);g.setIndex(I);
  const tex=gtex('tufos');tex.wrapS=tex.wrapT=THREE.ClampToEdgeWrapping;
  const mat=new THREE.MeshLambertMaterial({map:tex,alphaTest:0.4,side:THREE.DoubleSide});
  GR.focus.value=new THREE.Vector3();
  mat.onBeforeCompile=s=>{
    s.uniforms.gT=GR.time;s.uniforms.gF=GR.focus;s.uniforms.gR={value:GR.R};
    s.vertexShader='attribute float gv;uniform float gT,gR;uniform vec3 gF;varying vec2 vGuv;varying float vDry;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    { // linha 0 do atlas: frente; linha 1: lado. Encolhe no limite da área e balança com o vento.
      float side=abs(position.z)>0.0?1.0:0.0;
      vGuv=vec2((gv+clamp(uv.x,0.004,0.996))*0.25,(1.0-side+clamp(uv.y,0.004,0.996))*0.5);
      vec3 o=(instanceMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
      transformed*=1.0-smoothstep(gR*0.7,gR,distance(o.xz,gF.xz));
      vDry=pow(fract(o.x*0.137+o.z*0.071),3.0)*0.8; // uns poucos tufos secos
      float b=uv.y*uv.y*0.09;
      transformed.x+=b*sin(gT*1.7+o.x*0.03+o.z*0.02);transformed.z+=b*cos(gT*1.3+o.z*0.035);
    }`);
    s.fragmentShader='varying vec2 vGuv;varying float vDry;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`vec4 tx=mapTexelToLinear(texture2D(map,vGuv));
      // as folhas são finas: sem isto somem nos níveis menores da textura
      vec2 dx=dFdx(vGuv)*2048.0,dy=dFdy(vGuv)*1024.0;
      tx.a*=1.0+0.75*max(0.0,0.5*log2(max(dot(dx,dx),dot(dy,dy))));
      diffuseColor*=tx;diffuseColor.rgb*=mix(vec3(0.62,0.80,0.34),vec3(0.95,0.86,0.50),vDry);`)
      .replace('( gl_FrontFacing ) ? vLightFront : vLightBack','vLightFront').replace('( gl_FrontFacing ) ? vIndirectFront : vIndirectBack','vIndirectFront');
  };
  const m=new THREE.InstancedMesh(g,mat,GR.MAX);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.count=0;scene.add(m);GR.mesh=m;GR.on=true;
}
// tufos de um quadrado de GR.B unidades: sempre os mesmos para o mesmo lugar
function grassBlock(bx,by){
  const B=GR.B,C=GR.CELL,x0=bx*B,y0=by*B,out=[],n=Math.floor(B/C),c=x0+B/2,d=y0+B/2;
  const E=[];for(const ei of edgesNear(c,d,B))E.push(RG.edges[ei]);
  const L=chunkIdx&&chunkIdx.get(Math.floor(c/CHP)*1000+Math.floor(d/CHP)),W=L?L.paths:[];
  const hit=(pts,x,y,r)=>{for(let k=1;k<pts.length;k++)if(segD2(pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1],x,y)<r*r)return true;return false};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const a=bx*n+i,b=by*n+j,h=hash2(a,b),h2=hash2(b+7919,a);
    const x=x0+(i+h2)*C,y=y0+(j+hash2(a+104729,b))*C,t=tileAt(x,y);
    if(t!==TG&&t!==TF)continue;
    // mais capim onde o chão é verde, quase nada na terra exposta
    const v=groundNoise(x/T,y/T);if(h>clamp((v-0.26)*3,0.04,0.95))continue;
    if(E.some(e=>hit(e.pts,x,y,e.hw+(e.urban?26:e.s!==2?15:4)))||W.some(p=>hit(p.P,x,y,14)))continue;
    out.push(x,groundH(x,y)-0.15,y,h2*TAU,0.75+hash2(a,b+15485863)*0.7,Math.floor(hash2(a+31,b+57)*4));
  }
  return out;
}
const _gm=new THREE.Matrix4(),_gq=new THREE.Quaternion(),_gp=new THREE.Vector3(),_gs=new THREE.Vector3(),_gy=new THREE.Vector3(0,1,0);
function updateGrass(dt){
  if(!GR.on)return;
  const lv=gfxLevel();GR.mesh.visible=lv>0;if(!lv)return;
  GR.time.value+=dt;GR.focus.value.set(CAM.fx,0,CAM.fz);
  const B=GR.B,R=GR.R,x=CAM.fx,z=CAM.fz;let made=0,miss=false;
  if(!GR.dirty&&Math.hypot(x-GR.fx,z-GR.fz)<25)return;
  const list=[];
  for(let by=Math.floor((z-R)/B);by<=Math.floor((z+R)/B);by++)for(let bx=Math.floor((x-R)/B);bx<=Math.floor((x+R)/B);bx++){
    const k=bx*100000+by;let o=GR.blocks.get(k);
    if(!o){if(made>=2){miss=true;continue}o=grassBlock(bx,by);GR.blocks.set(k,o);made++}
    list.push(o);
  }
  GR.dirty=miss;GR.fx=x;GR.fz=z;
  if(GR.blocks.size>200)GR.blocks.clear();
  const M=TEXD.tufosMeta,A=GR.mesh.instanceMatrix.array,V=GR.vari.array,R2=(R+25)*(R+25);let n=0;
  for(const o of list)for(let i=0;i<o.length&&n<GR.MAX;i+=6){
    const dx=o[i]-x,dz=o[i+2]-z;if(dx*dx+dz*dz>R2)continue;
    const v=o[i+5],s=o[i+4]*14.5; // o modelo está em metros; um pouco maior que o real para aparecer na câmera do jogo
    _gp.set(o[i],o[i+1],o[i+2]);_gq.setFromAxisAngle(_gy,o[i+3]);_gs.set(M[v*2][0]*s,M[v*2][1]*s,M[v*2+1][0]*s);
    _gm.compose(_gp,_gq,_gs).toArray(A,n*16);V[n++]=v;
  }
  GR.mesh.count=n;GR.mesh.instanceMatrix.needsUpdate=true;GR.vari.needsUpdate=true;
}
