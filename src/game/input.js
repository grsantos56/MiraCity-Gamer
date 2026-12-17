// ================== ENTRADA ==================
const IN={jx:0,jy:0,jm:0,fire:false,alt:false,keys:{}};
let joyId=null,joyOx=0,joyOy=0;
const joyZone=$('joyZone'),joyBase=$('joyBase'),joyKnob=$('joyKnob');
function resetJoy(){joyId=null;IN.jx=IN.jy=IN.jm=0;joyBase.style.opacity=0;joyKnob.style.transform=''}
function joyMove(e){
  let dx=e.clientX-joyOx,dy=e.clientY-joyOy;const R=52;let d=Math.hypot(dx,dy);
  if(d>R){joyOx+=dx/d*(d-R);joyOy+=dy/d*(d-R);dx=e.clientX-joyOx;dy=e.clientY-joyOy;d=R}
  joyBase.style.left=joyOx+'px';joyBase.style.top=joyOy+'px';
  joyKnob.style.transform=`translate(${dx}px,${dy}px)`;
  const m=d/R;IN.jm=m<0.12?0:Math.min(1,m);IN.jx=d?dx/d*IN.jm:0;IN.jy=d?dy/d*IN.jm:0;
}
joyZone.addEventListener('pointerdown',e=>{
  e.preventDefault();if(joyId!==null)return;joyId=e.pointerId;
  try{joyZone.setPointerCapture(e.pointerId)}catch(_){}
  joyOx=e.clientX;joyOy=e.clientY;joyBase.style.opacity=1;$('joyHint').style.display='none';const lh=$('lookHint');if(lh)lh.style.display='none';joyMove(e);
});
joyZone.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyMove(e)});
for(const ev of['pointerup','pointercancel','lostpointercapture'])joyZone.addEventListener(ev,e=>{if(e.pointerId===joyId)resetJoy()});
const lookZone=$('lookZone');let lookId=null,lookX=0,lookY=0;
lookZone.addEventListener('pointerdown',e=>{e.preventDefault();if(lookId!==null)return;lookId=e.pointerId;try{lookZone.setPointerCapture(e.pointerId)}catch(_){}lookX=e.clientX;lookY=e.clientY;audioResume();const lh=$('lookHint');if(lh)lh.style.display='none'});
lookZone.addEventListener('pointermove',e=>{if(e.pointerId!==lookId)return;const dx=e.clientX-lookX,dy=e.clientY-lookY;lookX=e.clientX;lookY=e.clientY;CAM.yaw+=dx*0.0075;CAM.pitch=clamp(CAM.pitch+dy*0.004,0.04,0.85);CAM.lookT=1.4});
for(const ev of['pointerup','pointercancel','lostpointercapture'])lookZone.addEventListener(ev,e=>{if(e.pointerId===lookId)lookId=null});
function bindBtn(id,down,up){
  const el=$(id);
  el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();el.classList.add('on');audioResume();down&&down()});
  const rel=e=>{el.classList.remove('on');up&&up()};
  el.addEventListener('pointerup',rel);el.addEventListener('pointercancel',rel);el.addEventListener('pointerleave',rel);
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
bindBtn('bFire',()=>IN.fire=true,()=>IN.fire=false);
bindBtn('bAlt',()=>IN.alt=true,()=>IN.alt=false);
bindBtn('bEnter',()=>tryEnterExit());
bindBtn('bWeap',()=>cycleWeapon());
bindBtn('bRadio',()=>nextStation());
const KEYMAP={w:'u',arrowup:'u',s:'d',arrowdown:'d',a:'l',arrowleft:'l',d:'r',arrowright:'r'};
window.addEventListener('keydown',e=>{
  if(G.mode!=='play')return;
  if(mapIsOpen()){handleMapKey(e);e.preventDefault();return}
  const k=e.key.toLowerCase();
  if(KEYMAP[k]){IN.keys[KEYMAP[k]]=true;e.preventDefault()}
  if(e.repeat)return;
  audioResume();
  if(dialogOpen&&(k===' '||k==='enter'||k==='e')){nextLine();e.preventDefault();return}
  if(k===' '){IN.fire=true;e.preventDefault()}
  if(k==='shift')IN.alt=true;
  if(k==='e'||k==='f'||k==='enter')tryEnterExit();
  if(k==='q')cycleWeapon();
  if(k==='r')nextStation();
  if(k==='m')toggleMap();
  if(k==='p'||k==='escape')togglePause();
});
window.addEventListener('keyup',e=>{
  const k=e.key.toLowerCase();
  if(KEYMAP[k])IN.keys[KEYMAP[k]]=false;
  if(k===' ')IN.fire=false;
  if(k==='shift')IN.alt=false;
});
document.addEventListener('touchmove',e=>{if(!e.target.closest('.panel'))e.preventDefault()},{passive:false});
document.addEventListener('contextmenu',e=>e.preventDefault());
function moveVec(){
  if(joyId!==null)return{x:IN.jx,y:IN.jy,m:IN.jm,kb:false};
  const k=IN.keys;let x=(k.r?1:0)-(k.l?1:0),y=(k.d?1:0)-(k.u?1:0);const m=Math.hypot(x,y);
  if(m)return{x:x/m,y:y/m,m:1,kb:true};
  return{x:0,y:0,m:0,kb:!!(k.u||k.d||k.l||k.r)};
}
