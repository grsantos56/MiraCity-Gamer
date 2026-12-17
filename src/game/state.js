// ================== ESTADO ==================
let uid=0;
const G={
  mode:'title',paused:false,time:9*60,clock:0,
  cars:[],peds:[],bullets:[],parts:[],pickups:[],decals:[],heli:null,
  player:null,cam:{x:0,y:0,z:1,shake:0},
  wanted:0,wantedPts:0,unseen:0,lastSeen:null,shotT:0,
  money:0,stats:{kills:0,cops:0,stolen:0,boom:0,dist:0,play:0,shells:0},
  spawnT:0,policeT:0,missionIdx:0,finished:false,shells:[],
  hurt:0,deadT:0,deadKind:null,god:false,waypoint:null,
};
const NPC_DMG=0.42;
const WANT_TH=[0,1,6,14,26,44];
const CARS={
  compacto:{name:'Compacto',len:40,wid:22,max:260,acc:200,brake:560,turn:2.7,grip:9,hp:120,mass:1},
  seda:{name:'Sedã',len:46,wid:24,max:290,acc:220,brake:580,turn:2.5,grip:8.5,hp:150,mass:1.2},
  esportivo:{name:'Esportivo',len:46,wid:23,max:400,acc:330,brake:720,turn:2.9,grip:9.5,hp:130,mass:1.1},
  muscle:{name:'Muscle',len:48,wid:25,max:370,acc:290,brake:620,turn:2.45,grip:7.5,hp:170,mass:1.4},
  picape:{name:'Picape',len:50,wid:26,max:280,acc:200,brake:540,turn:2.25,grip:8,hp:230,mass:1.6},
  van:{name:'Van',len:54,wid:27,max:250,acc:170,brake:500,turn:2.05,grip:8,hp:270,mass:2},
  taxi:{name:'Táxi',len:46,wid:24,max:290,acc:220,brake:580,turn:2.5,grip:8.5,hp:150,mass:1.2,taxi:1},
  policia:{name:'Viatura',len:48,wid:25,max:360,acc:300,brake:660,turn:2.75,grip:9,hp:230,mass:1.5,police:1},
  hilux:{name:'Hilux',len:52,wid:24,max:330,acc:250,brake:600,turn:2.35,grip:8.6,hp:260,mass:1.7},
  sw4:{name:'SW4',len:52,wid:23,max:345,acc:255,brake:620,turn:2.35,grip:8.7,hp:270,mass:1.75},
  unoz:{name:'Uno Zaali',len:37,wid:19,max:370,acc:300,brake:680,turn:2.85,grip:9.3,hp:120,mass:0.95},
  uno:{name:'Uno com escada',len:37,wid:19,max:240,acc:185,brake:540,turn:2.7,grip:8.6,hp:115,mass:0.95},
  moto:{name:'Moto',len:21,wid:8,max:300,acc:280,brake:600,turn:3.3,grip:9.5,hp:80,mass:0.45,moto:1},
  pop:{name:'Pop 100',len:20.5,wid:7.5,max:235,acc:210,brake:560,turn:3.3,grip:9.2,hp:70,mass:0.4,moto:1,seat:0.4,seatX:-0.12},
  gol:{name:'Gol com som',len:41,wid:20,max:325,acc:245,brake:600,turn:2.7,grip:9,hp:135,mass:1.1,som:3},
  trator:{name:'Trator',len:50,wid:25,max:115,acc:130,brake:420,turn:2.3,grip:8.5,hp:420,mass:3.2},
  blindado:{name:'Blindado',len:58,wid:28,max:320,acc:240,brake:540,turn:2.15,grip:8.5,hp:520,mass:3,police:1,swat:1},
};
const CIV_TYPES=['compacto','compacto','compacto','picape','uno','uno','unoz','unoz','hilux','hilux','sw4','sw4','moto','moto','pop','pop','pop','gol','gol','trator'];
const CAR_COLORS=['#e74c3c','#3498db','#f1c40f','#ecf0f1','#2c3e50','#16a085','#8e44ad','#d35400','#7f8c8d','#c0392b','#27ae60','#f39c12','#1abc9c','#34495e','#bdc3c7','#ff6fa8','#5dade2'];
const WEAPONS={
  fists:{name:'Punhos',melee:1,dmg:8,rate:0.36,range:13},
  pistol:{name:'Pistola',dmg:24,rate:0.26,spread:0.035,speed:1050,range:520,snd:'pistol'},
  smg:{name:'Submetralhadora',dmg:14,rate:0.085,spread:0.085,speed:1050,range:460,snd:'smg'},
  shotgun:{name:'Escopeta',dmg:15,pellets:7,rate:0.75,spread:0.22,speed:950,range:300,snd:'shotgun'},
  rifle:{name:'Fuzil de assalto',dmg:24,rate:0.11,spread:0.045,speed:1250,range:620,snd:'rifle'},
  sniper:{name:'Fuzil de precisão',dmg:130,rate:1.3,spread:0.004,speed:1900,range:950,snd:'sniper'},
  rpg:{name:'Lança-foguetes',dmg:0,rate:1.1,spread:0.01,speed:560,range:820,rocket:1,snd:'rpg'},
};
const WORDER=['fists','pistol','smg','shotgun','rifle','sniper','rpg'];
const SKINS=['#f1c9a5','#e0ac69','#c68642','#8d5524','#5c3a21','#ffdbac'];
const HAIRS=['#1b1b1b','#3b2314','#6a4e2e','#a0522d','#d4b06a','#2b2b2b','#777'];
const SHIRTS=['#e74c3c','#3498db','#f1c40f','#ecf0f1','#16a085','#9b59b6','#e67e22','#ff6fa8','#2ecc71','#34495e','#1abc9c','#ffffff'];
