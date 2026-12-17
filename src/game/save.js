// ================== SAVE ==================
const SAVE_KEY='portosol_save_v1';
function saveGame(){
  if(G.mode!=='play')return;
  const pl=G.player;
  const s={v:2,money:G.money,mi:G.missionIdx,fin:G.finished,done:Object.keys(G.done),career:G.career,turf:G.turf,tapes:G.tapes,story:!!G.storyDone,ammo:pl.ammo,weapon:pl.weapon,armor:pl.armor,shells:G.shells,stats:G.stats,time:G.time,sound:AU.on,station:AU.station};
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(s))}catch(e){}
}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY));return s&&(s.v===1||s.v===2)?s:null}catch(e){return null}}
function clearSave(){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}
