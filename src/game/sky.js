// ================== CÉU ==================
// Cúpula com degradê, sol, nuvens iluminadas pelo sol e estrelas. As nuvens saem de uma textura de ruído
// gerada uma vez ao carregar, então custam só algumas leituras de textura por pixel de céu.

// h = hora (0 a 24). O sol nasce a leste (+x) perto das 5h40 e se põe a oeste (-x) perto das 18h50.
const SKY={mesh:null,u:null,dir:null,light:null,fogA:null,fogB:null,gold:0};
const SUNRISE=5.67,SUNSET=18.85;
const goldenAt=h=>{const b=(x,a,p,q,z)=>x<=a||x>=z?0:x<p?(x-a)/(p-a):x>q?(z-x)/(z-q):1,s=t=>t*t*(3-2*t);return s(Math.max(b(h,16.2,17.8,19,20.3),b(h,4.9,5.7,6.2,7.6)*0.85))};

function noiseTexture(){
  const N=512,d=new Uint8Array(N*N*4),oct=(per,seed)=>{ // ruído de valor que se repete sem emenda
    const g=new Float32Array(per*per);for(let i=0;i<per*per;i++)g[i]=hash2(i%per+seed*131,Math.floor(i/per)+seed*57);
    return(x,y)=>{const X=x*per/N,Y=y*per/N,i=Math.floor(X),j=Math.floor(Y);let a=X-i,b=Y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
      const i1=(i+1)%per,j1=(j+1)%per;return lerp(lerp(g[j*per+i],g[j*per+i1],a),lerp(g[j1*per+i],g[j1*per+i1],a),b)}};
  const A=[4,8,16,32,64,128].map((p,i)=>oct(p,i+1)),B=[8,16,32,64,128].map((p,i)=>oct(p,i+11));
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    let f=0,w=0.5,r=0,v=0.5;for(const o of A){f+=o(x,y)*w;w*=0.52}for(const o of B){r+=(1-Math.abs(o(x,y)*2-1))*v;v*=0.5}
    const k=(y*N+x)*4;d[k]=clamp(f*255,0,255);d[k+1]=clamp(r*255,0,255);d[k+2]=0;d[k+3]=255;
  }
  const t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
function buildSky(){
  const C=()=>({value:new THREE.Color()});
  SKY.dir=new THREE.Vector3(0.5,0.8,0.3).normalize();SKY.light=SKY.dir.clone();SKY.fogA=new THREE.Color();SKY.fogB=new THREE.Color();
  const u=SKY.u={noise:{value:noiseTexture()},t:{value:0},sunD:{value:SKY.dir},gold:{value:0},night:{value:0},top:C(),mid:C(),horA:C(),horB:C(),lit:C(),shade:C(),sunC:C()};
  const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:`
precision highp float;
uniform sampler2D noise;uniform float t,gold,night;uniform vec3 sunD,top,mid,horA,horB,lit,shade,sunC;varying vec3 vD;
float dens(vec2 p){
  float n=texture2D(noise,p).r*0.72+texture2D(noise,p*3.1+vec2(0.37,t*0.0006)).r*0.28;
  return smoothstep(0.52,0.67,n);
}
float hash(vec3 p){p=fract(p*0.3183+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
void main(){
  vec3 d=normalize(vD);float y=max(d.y,0.0),s=max(dot(d,sunD),0.0);
  // lado do sol e lado oposto do horizonte
  vec2 dh=normalize(d.xz+1e-5),sh=normalize(sunD.xz+1e-5);float side=smoothstep(-0.7,1.0,dot(dh,sh));
  vec3 hor=mix(horB,horA,side);
  vec3 c=mix(hor,mid,smoothstep(0.0,0.17,y));c=mix(c,top,smoothstep(0.08,0.5,y));
  float up=smoothstep(-0.06,0.02,sunD.y);
  // halo e disco do sol
  c+=sunC*(pow(s,5.0)*0.07*gold+pow(s,48.0)*mix(0.35,0.22,gold)+pow(s,420.0)*0.9)*up*(1.0-night*0.6);
  float disk=smoothstep(0.99925,0.99955,s);
  // estrelas
  if(night>0.3&&d.y>0.02){vec3 q=d*170.0,f=floor(q);float h=hash(f);if(h>0.994){float r=length(fract(q)-0.5);c+=vec3(0.75,0.82,1.0)*smoothstep(0.32,0.0,r)*(h-0.994)*170.0*smoothstep(0.3,1.0,night)*smoothstep(0.02,0.25,d.y);}}
  float cov=0.0;
  if(d.y>0.004){
    vec2 p=d.xz/(d.y+0.16);
    // nuvens altas, finas e esticadas
    vec2 q=vec2(dot(p,vec2(0.8,0.6)),dot(p,vec2(-0.6,0.8)));
    float ci=texture2D(noise,q*vec2(0.035,0.13)+vec2(t*0.0005,0.2)).g*texture2D(noise,q*vec2(0.09,0.3)+vec2(0.0,t*0.0004)).r;
    ci=smoothstep(0.3,0.62,ci)*smoothstep(0.02,0.16,d.y)*0.6;
    c=mix(c,mix(lit,c,0.25)*(1.0+0.5*pow(s,6.0)*gold),ci);
    // nuvens baixas, com volume: compara a densidade na direção do sol
    vec2 w=p*0.085+vec2(t*0.0011,t*0.0004);float a=dens(w);
    vec2 toS=sh*(0.018+0.022*gold);float b=dens(w+toS)*0.6+dens(w+toS*2.2)*0.4;
    float li=clamp(0.66+(a-b)*1.1-a*mix(0.25,0.42,gold),0.0,1.0);
    vec3 cc=mix(shade,lit,li);
    cc+=sunC*pow(s,10.0)*(1.0-a)*(0.25+0.55*gold)*up;           // borda acesa perto do sol
    cov=a*smoothstep(0.01,0.1,d.y);
    cc=mix(hor,cc,smoothstep(0.0,0.2,d.y)*0.75+0.25);           // perde contraste ao longe
    c=mix(c,cc,cov*0.94);cov=max(cov,ci*0.5);
  }
  c+=sunC*disk*mix(6.0,4.0,gold)*up*(1.0-cov*0.85);
  c=mix(hor,c,smoothstep(-0.005,0.03,d.y));
  gl_FragColor=vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`});
  skyMesh=SKY.mesh=new THREE.Mesh(new THREE.SphereGeometry(2200,32,20),mat);
  skyMesh.renderOrder=10;skyMesh.frustumCulled=false;scene.add(skyMesh);
}
// cores por momento do dia, em sRGB: [dia, pôr do sol, noite]
const SKY_C={
  top:[[0.15,0.43,0.86],[0.15,0.20,0.46],[0.03,0.05,0.14]],
  mid:[[0.38,0.64,0.92],[0.70,0.33,0.38],[0.06,0.08,0.20]],
  horA:[[0.80,0.88,0.95],[0.98,0.46,0.14],[0.11,0.13,0.27]],
  horB:[[0.80,0.88,0.95],[0.62,0.42,0.50],[0.10,0.13,0.27]],
  lit:[[1.0,1.0,1.0],[0.97,0.46,0.26],[0.17,0.20,0.33]],
  shade:[[0.68,0.74,0.83],[0.27,0.17,0.31],[0.07,0.09,0.18]],
  sunC:[[1.0,0.95,0.82],[1.0,0.56,0.22],[0.3,0.2,0.2]],
};
function skyColor(k,g,n,out){const[a,b,c]=SKY_C[k],m=i=>lerp(lerp(a[i],b[i],g),c[i],n);return out.setRGB(m(0),m(1),m(2))}
function updateSky(h,n){
  const u=SKY.u,g=goldenAt(h),day=h>3&&h<22?h:h>=22?22:3;SKY.gold=g;
  const a=Math.PI*(day-SUNRISE)/(SUNSET-SUNRISE);
  SKY.dir.set(Math.cos(a),Math.sin(a)*0.92,0.34).normalize();
  // a luz nunca fica rasante demais, senão as sombras cobririam a rua inteira
  SKY.light.copy(SKY.dir);SKY.light.y=Math.max(SKY.light.y,0.3);SKY.light.normalize();
  const gn=g*(1-n*0.35),nn=n*(1-g*0.75);
  for(const k in SKY_C)skyColor(k,gn,nn,u[k].value).convertSRGBToLinear();
  u.gold.value=g;u.night.value=n;SKY.fogA.copy(u.horA.value);SKY.fogB.copy(u.horB.value);
}
// a neblina usa a cor do horizonte para onde a câmera olha
function skyFog(yaw){
  const d=SKY.dir,l=Math.hypot(d.x,d.z)||1,c=(Math.cos(yaw)*d.x+Math.sin(yaw)*d.z)/l,t=clamp((c+0.7)/1.7,0,1);
  scene.fog.color.copy(SKY.fogB).lerp(SKY.fogA,t*t*(3-2*t));
  if(!POST.on)acesSRGB(scene.fog.color); // sem efeitos, o three.js aplica a neblina depois do ajuste de cor
}
// mesma conta do ACESFilmicToneMapping do three.js, seguida da conversão para sRGB
function acesSRGB(c){
  const e=renderer.toneMappingExposure/0.6,r=c.r*e,g=c.g*e,b=c.b*e,f=v=>(v*(v+0.0245786)-0.000090537)/(v*(0.983729*v+0.4329510)+0.238081);
  const x=f(0.59719*r+0.35458*g+0.04823*b),y=f(0.07600*r+0.90834*g+0.01566*b),z=f(0.02840*r+0.13383*g+0.83777*b);
  return c.setRGB(clamp(1.60475*x-0.53108*y-0.07367*z,0,1),clamp(-0.10208*x+1.10813*y-0.00605*z,0,1),clamp(-0.00327*x-0.07276*y+1.07602*z,0,1)).convertLinearToSRGB();
}
