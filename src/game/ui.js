// ================== CANVAS ==================
const cv=document.getElementById('c');
const hcv=document.getElementById('hud');
const hctx=hcv.getContext('2d');
let VW=window.innerWidth,VH=window.innerHeight,DPR=1,HDPR=1,MAXDPR=1.5;
function resize(){
  VW=window.innerWidth;VH=window.innerHeight;
  DPR=Math.min(window.devicePixelRatio||1,MAXDPR)*(typeof AQ_READY!=='undefined'?AQ.scale:1);HDPR=Math.min(window.devicePixelRatio||1,2);
  hcv.width=Math.round(VW*HDPR);hcv.height=Math.round(VH*HDPR);
  if(typeof resize3D==='function')resize3D();
}
window.addEventListener('resize',resize);
const $=id=>document.getElementById(id);

// ================== UI ==================
let bigT=null,toastT=null,zoneT=null;
function setObjective(html){const el=$('objective');if(!html){el.style.opacity=0;return}el.innerHTML=html;el.style.opacity=1}
function bigMsg(t,s,cls,dur){
  const el=$('bigMsg');el.className=cls||'';el.querySelector('.t').textContent=t;el.querySelector('.s').textContent=s||'';el.style.opacity=1;
  clearTimeout(bigT);bigT=setTimeout(()=>el.style.opacity=0,(dur||2.5)*1000);
}
function toast(msg,dur){const el=$('toast');el.textContent=msg;el.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>el.style.opacity=0,(dur||2.6)*1000)}
function say(sp,txt){toast(sp.n+': '+txt,3.8)}
function showZone(name){const el=$('zone');el.textContent=name;el.style.opacity=1;clearTimeout(zoneT);zoneT=setTimeout(()=>el.style.opacity=0,2600)}
let dialogOpen=false,dlgQ=[],dlgCb=null,dlgT=0;
function dialog(lines,cb){
  if(!lines||!lines.length){cb&&cb();return}
  dlgQ=lines.slice();dlgCb=cb;dialogOpen=true;IN.fire=false;IN.alt=false;resetJoy();
  nextLine();
}
function nextLine(){
  const el=$('dialog');
  if(!dlgQ.length){el.style.display='none';dialogOpen=false;const cb=dlgCb;dlgCb=null;cb&&cb();return}
  const[who,txt]=dlgQ.shift();
  const av=el.querySelector('.av');av.style.background=who.c;av.textContent=who.l;
  el.querySelector('.who').textContent=who.n;el.querySelector('.txt').textContent=txt;
  el.style.display='flex';dlgT=performance.now();
}
$('dialog').addEventListener('pointerdown',e=>{e.preventDefault();if(performance.now()-dlgT<280)return;sfx('click',0,0,0.6);nextLine()});
