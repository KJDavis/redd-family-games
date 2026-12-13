// Desert Snake: menus, controls and drawing.
// The game rules (points, speeds, timings, win/lose checks) live in rules.ts.
// Made in Claude Desktop and brought into this repo.
import {
  GRID_SIZE, DIRS, MAX_QUEUED_TURNS, canTurn, nextHead,
  SPEEDS_MS, DEFAULT_SPEED_MS, stepTime,
  TIERS as TIER_RULES, TIER_IDS, tierChance, pickTier, fruitsOnBoard,
  CACTUS_EVERY, CACTUS_LIFE, CACTUS_ALMOST_GONE, CACTUS_SAFE_DISTANCE, CACTUS_SAFE_AHEAD,
  MINES_EVERY, MINE_ARM_MS, MINE_SAFE_DISTANCE, MINE_SAFE_AHEAD, minesForWave, isEvery,
  TIME_ATTACK_MS, STORM, bestScoreKey,
} from './rules';

const N=GRID_SIZE,cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const $=id=>document.getElementById(id);
const menu=$('menu'),ov=$('ov'),ovT=$('ovT'),ovP=$('ovP'),go=$('go'),scoreEl=$('score'),bestEl=$('best');
let snake,prev,dir,queue,foods=[],score,eaten,best=0,state='ready',speed=DEFAULT_SPEED_MS,wrap=false,acc=0,last=0,cell=20,eatFlash=0,dunes=[],pops=[],cacti=[],deathBy='';
const MODES=[
 {id:'cacti',short:'Cacti',name:'Cactus bloom',desc:`A cactus sprouts every ${CACTUS_EVERY} fruits and sinks after ${CACTUS_LIFE} more.`,def:true},
 {id:'wrap',short:'Wrap',name:'Wrap around',desc:'Slide through a wall and come out the other side.'},
 {id:'speedup',short:'Speed up',name:'Speed up',desc:'The snake gets a little faster with every fruit.'},
 {id:'time',short:'Time',name:'Time attack',desc:`You get ${TIME_ATTACK_MS/1000} seconds. Score as much as you can.`},
 {id:'frenzy',short:'Frenzy',name:'Fruit frenzy',desc:`${fruitsOnBoard(true)} fruits on the board at once.`},
 {id:'lucky',short:'Lucky',name:'Lucky harvest',desc:'Rare, epic and legendary fruit show up far more often.'},
 {id:'storm',short:'Sandstorm',name:'Sandstorm',desc:'A storm warning shows which way the wind will blow. Some gusts bury the board in sand so you can only see near your head. Others shove you one square sideways unless you are heading with or against the wind.'},
 {id:'mines',short:'Minefield',name:'Minefield',desc:`Mines drop after every ${MINES_EVERY} fruits, more each time, closing in from the edges. They never go away.`}
];
let modes={},timeLeft=0,mines=[],wave=0,boom=null,storm={phase:'idle',t:0},pushDir=null;
for(const m of MODES)modes[m.id]=!!m.def;
try{const s=localStorage.getItem('dsnake-speed');if(s)speed=+s;
  const m=JSON.parse(localStorage.getItem('dsnake-modes')||'null');
  if(m&&typeof m==='object'){for(const k in modes)if(k in m)modes[k]=!!m[k]}
  else if(localStorage.getItem('dsnake-wrap')==='1')modes.wrap=true;
}catch(e){}
function bestKey(){return bestScoreKey(MODES.filter(m=>modes[m.id]).map(m=>m.id))}
function loadBest(){try{best=+localStorage.getItem(bestKey())||0}catch(e){best=0}bestEl.textContent=best;$('mBest').textContent='Best with these modes: '+best}

/* ---------- fruit drawings: g = context, (x,y) = centre, c = cell size ---------- */
function shadow(g,x,y,c,w){g.fillStyle='rgba(80,40,10,.22)';g.beginPath();g.ellipse(x,y+c*.36,c*w,c*.08,0,0,7);g.fill()}
function shine(g,x,y,c,rx,ry){g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.ellipse(x,y,c*rx,c*ry,-.5,0,7);g.fill()}
function leaf(g,x,y,c,rot){g.save();g.translate(x,y);g.rotate(rot);g.fillStyle='#4f8a3c';g.beginPath();g.ellipse(c*.1,0,c*.12,c*.05,0,0,7);g.fill();g.restore()}
function rad(g,x,y,c,r,a,b,d){const gr=g.createRadialGradient(x-r*.35,y-r*.35,r*.08,x,y,r);gr.addColorStop(0,a);gr.addColorStop(.6,b);gr.addColorStop(1,d);return gr}

/* how each tier looks (its rules are in rules.ts) */
const TIER_LOOK={
 common:{col:'#8a7560'},
 uncommon:{col:'#2f8a4f'},
 rare:{col:'#2f6fc0',glow:'70,140,230'},
 epic:{col:'#8a35c4',glow:'170,80,230'},
 legendary:{col:'#c98a00',glow:'255,200,40'}
};
const TIERS=Object.fromEntries(TIER_IDS.map(k=>[k,{...TIER_RULES[k],...TIER_LOOK[k]}]));
function blob(g,x,y,c,r,a,b,d){g.fillStyle=rad(g,x,y,c,r,a,b,d);g.beginPath();g.arc(x,y,r,0,7);g.fill()}
function stem(g,x,y,c,len){g.strokeStyle='#5a3418';g.lineWidth=c*.055;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+c*.03,y-c*len);g.stroke()}

const FRUITS=[
 /* ---------- common ---------- */
 {id:'apple',name:'Apple',tier:'common',draw(g,x,y,c){
   shadow(g,x,y,c,.3);
   g.fillStyle=rad(g,x,y,c,c*.38,'#ff8a7a','#d8312b','#8e1a16');
   g.beginPath();g.moveTo(x,y-c*.2);
   g.bezierCurveTo(x+c*.2,y-c*.38,x+c*.44,y-c*.2,x+c*.36,y+c*.08);
   g.bezierCurveTo(x+c*.3,y+c*.32,x+c*.12,y+c*.38,x,y+c*.3);
   g.bezierCurveTo(x-c*.12,y+c*.38,x-c*.3,y+c*.32,x-c*.36,y+c*.08);
   g.bezierCurveTo(x-c*.44,y-c*.2,x-c*.2,y-c*.38,x,y-c*.2);g.fill();
   stem(g,x,y-c*.18,c,.2);leaf(g,x+c*.04,y-c*.32,c,-.5);shine(g,x-c*.17,y-c*.06,c,.05,.1)}},
 {id:'fig',name:'Fig',tier:'common',draw(g,x,y,c){
   shadow(g,x,y,c,.3);
   g.fillStyle=rad(g,x,y,c,c*.42,'#c27aae','#6b2a5a','#3f1636');
   g.beginPath();g.moveTo(x,y-c*.36);
   g.bezierCurveTo(x+c*.18,y-c*.28,x+c*.38,y,x+c*.3,y+c*.2);
   g.bezierCurveTo(x+c*.2,y+c*.36,x-c*.2,y+c*.36,x-c*.3,y+c*.2);
   g.bezierCurveTo(x-c*.38,y,x-c*.18,y-c*.28,x,y-c*.36);g.fill();
   g.strokeStyle='#4a7a3a';g.lineWidth=c*.09;g.lineCap='round';g.beginPath();g.moveTo(x,y-c*.34);g.lineTo(x+c*.06,y-c*.46);g.stroke();
   shine(g,x-c*.12,y-c*.02,c,.05,.1)}},
 {id:'orange',name:'Orange',tier:'common',draw(g,x,y,c){
   shadow(g,x,y,c,.3);blob(g,x,y+c*.02,c,c*.36,'#ffc070','#f28a12','#b45a00');
   g.fillStyle='rgba(150,70,0,.25)';for(const [dx,dy] of[[.12,.1],[-.1,.15],[.05,-.12],[-.16,-.02],[.18,-.08],[0,.22]]){g.beginPath();g.arc(x+dx*c,y+dy*c,c*.018,0,7);g.fill()}
   leaf(g,x+c*.02,y-c*.32,c,-.4);shine(g,x-c*.14,y-c*.1,c,.05,.09)}},
 {id:'strawberry',name:'Strawberry',tier:'common',draw(g,x,y,c){
   shadow(g,x,y,c,.26);
   g.fillStyle=rad(g,x,y,c,c*.4,'#ff7b84','#e02434','#8a0e1a');
   g.beginPath();g.moveTo(x-c*.32,y-c*.16);g.bezierCurveTo(x-c*.34,y+c*.1,x-c*.1,y+c*.36,x,y+c*.38);
   g.bezierCurveTo(x+c*.1,y+c*.36,x+c*.34,y+c*.1,x+c*.32,y-c*.16);g.bezierCurveTo(x+c*.2,y-c*.28,x-c*.2,y-c*.28,x-c*.32,y-c*.16);g.fill();
   g.fillStyle='#ffe58a';for(const [dx,dy] of[[-.15,-.06],[0,-.08],[.15,-.06],[-.08,.08],[.08,.08],[0,.22],[-.18,.06],[.18,.06]]){g.beginPath();g.ellipse(x+dx*c,y+dy*c,c*.02,c*.03,0,0,7);g.fill()}
   g.fillStyle='#3f8a34';for(let i=0;i<5;i++){g.save();g.translate(x,y-c*.24);g.rotate(-Math.PI/2+(i-2)*.55);g.beginPath();g.ellipse(c*.13,0,c*.13,c*.05,0,0,7);g.fill();g.restore()}}},
 {id:'lemon',name:'Lemon',tier:'common',draw(g,x,y,c){
   shadow(g,x,y,c,.32);
   g.fillStyle=rad(g,x,y,c,c*.4,'#fff6a0','#f5d020','#b89200');
   g.beginPath();g.ellipse(x,y,c*.34,c*.26,-.3,0,7);g.fill();
   for(const s of[1,-1]){g.beginPath();g.ellipse(x+s*c*.32*Math.cos(.3),y-s*c*.32*Math.sin(.3),c*.07,c*.06,-.3,0,7);g.fill()}
   leaf(g,x+c*.2,y-c*.22,c,-.9);shine(g,x-c*.1,y-c*.08,c,.08,.04)}},

 /* ---------- uncommon ---------- */
 {id:'banana',name:'Banana',tier:'uncommon',draw(g,x,y,c){
   shadow(g,x,y,c,.34);g.lineCap='round';
   g.strokeStyle='#b88a12';g.lineWidth=c*.26;g.beginPath();g.arc(x+c*.02,y-c*.34,c*.5,Math.PI*.22,Math.PI*.78);g.stroke();
   g.strokeStyle='#ffd84a';g.lineWidth=c*.2;g.beginPath();g.arc(x+c*.02,y-c*.36,c*.5,Math.PI*.24,Math.PI*.76);g.stroke();
   g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=c*.05;g.beginPath();g.arc(x+c*.02,y-c*.42,c*.5,Math.PI*.32,Math.PI*.62);g.stroke();
   g.fillStyle='#4a3010';for(const a of[.2,.8]){g.beginPath();g.arc(x+c*.02+Math.cos(Math.PI*a)*c*.5,y-c*.35+Math.sin(Math.PI*a)*c*.5,c*.06,0,7);g.fill()}}},
 {id:'cherry',name:'Cherries',tier:'uncommon',draw(g,x,y,c){
   shadow(g,x,y,c,.34);
   g.strokeStyle='#4f7a2a';g.lineWidth=c*.05;g.lineCap='round';
   g.beginPath();g.moveTo(x-c*.17,y+c*.08);g.quadraticCurveTo(x-c*.1,y-c*.25,x+c*.05,y-c*.38);
   g.moveTo(x+c*.18,y+c*.12);g.quadraticCurveTo(x+c*.15,y-c*.2,x+c*.05,y-c*.38);g.stroke();
   leaf(g,x+c*.05,y-c*.38,c,-.3);
   for(const [dx,dy] of[[-.17,.16],[.18,.2]]){blob(g,x+dx*c,y+dy*c,c,c*.17,'#ff6b7a','#c8102e','#6e0618');shine(g,x+(dx-.06)*c,y+(dy-.06)*c,c,.03,.05)}}},
 {id:'pear',name:'Pear',tier:'uncommon',draw(g,x,y,c){
   shadow(g,x,y,c,.3);
   g.fillStyle=rad(g,x,y+c*.1,c,c*.42,'#f0f59a','#b8d040','#6f8a1c');
   g.beginPath();g.arc(x,y+c*.14,c*.26,0,7);g.fill();g.beginPath();g.arc(x,y-c*.1,c*.16,0,7);g.fill();
   g.beginPath();g.moveTo(x-c*.16,y-c*.1);g.lineTo(x-c*.25,y+c*.1);g.lineTo(x+c*.25,y+c*.1);g.lineTo(x+c*.16,y-c*.1);g.fill();
   stem(g,x,y-c*.24,c,.16);leaf(g,x+c*.03,y-c*.34,c,-.6);shine(g,x-c*.1,y+c*.05,c,.04,.1)}},
 {id:'peach',name:'Peach',tier:'uncommon',draw(g,x,y,c){
   shadow(g,x,y,c,.32);blob(g,x,y+c*.02,c,c*.36,'#ffd3a8','#ff9a76','#d0506a');
   g.strokeStyle='rgba(170,60,70,.45)';g.lineWidth=c*.04;g.beginPath();g.moveTo(x+c*.02,y-c*.3);g.quadraticCurveTo(x+c*.16,y,x+c*.04,y+c*.34);g.stroke();
   leaf(g,x+c*.02,y-c*.32,c,-.3);shine(g,x-c*.15,y-c*.08,c,.05,.09)}},
 {id:'mango',name:'Mango',tier:'uncommon',draw(g,x,y,c){
   shadow(g,x,y,c,.34);
   const gr=g.createLinearGradient(x-c*.35,y+c*.3,x+c*.35,y-c*.3);gr.addColorStop(0,'#e0402a');gr.addColorStop(.5,'#ff9a1a');gr.addColorStop(1,'#f5d33a');
   g.fillStyle=gr;g.beginPath();g.ellipse(x,y+c*.02,c*.4,c*.28,-.5,0,7);g.fill();
   leaf(g,x+c*.22,y-c*.24,c,-.8);shine(g,x-c*.08,y-c*.06,c,.1,.04)}},

 /* ---------- rare ---------- */
 {id:'grapes',name:'Grapes',tier:'rare',draw(g,x,y,c){
   shadow(g,x,y,c,.26);
   for(const [dx,dy] of[[-.2,-.16],[0,-.16],[.2,-.16],[-.1,.02],[.1,.02],[0,.2]])blob(g,x+dx*c,y+dy*c,c,c*.11,'#b9a3ff','#6a3fc8','#331a70');
   stem(g,x,y-c*.26,c,.16);leaf(g,x+c*.02,y-c*.34,c,-.2)}},
 {id:'melon',name:'Watermelon',tier:'rare',draw(g,x,y,c){
   shadow(g,x,y,c,.38);const cy=y-c*.12;
   g.fillStyle='#2f7a3a';g.beginPath();g.arc(x,cy,c*.42,0,Math.PI);g.fill();
   g.fillStyle='#bfe6a0';g.beginPath();g.arc(x,cy,c*.36,0,Math.PI);g.fill();
   g.fillStyle='#ef3e4a';g.beginPath();g.arc(x,cy,c*.31,0,Math.PI);g.fill();
   g.fillStyle='#2a1208';for(const [dx,dy] of[[-.15,.07],[0,.15],[.15,.07],[-.05,.04],[.07,.05]]){g.beginPath();g.ellipse(x+dx*c,cy+dy*c,c*.025,c*.04,0,0,7);g.fill()}}},
 {id:'pineapple',name:'Pineapple',tier:'rare',draw(g,x,y,c){
   shadow(g,x,y,c,.26);
   g.fillStyle='#3f8a34';for(let i=0;i<5;i++){g.save();g.translate(x,y-c*.12);g.rotate(-Math.PI/2+(i-2)*.35);g.beginPath();g.ellipse(c*.18,0,c*.2,c*.05,0,0,7);g.fill();g.restore()}
   g.fillStyle=rad(g,x,y+c*.12,c,c*.3,'#ffe07a','#e0a21c','#9a6406');g.beginPath();g.ellipse(x,y+c*.12,c*.22,c*.26,0,0,7);g.fill();
   g.save();g.beginPath();g.ellipse(x,y+c*.12,c*.22,c*.26,0,0,7);g.clip();
   g.strokeStyle='rgba(120,70,0,.5)';g.lineWidth=c*.03;
   for(let k=-3;k<=3;k++){g.beginPath();g.moveTo(x+k*c*.12-c*.3,y-c*.2);g.lineTo(x+k*c*.12+c*.3,y+c*.45);g.moveTo(x+k*c*.12+c*.3,y-c*.2);g.lineTo(x+k*c*.12-c*.3,y+c*.45);g.stroke()}
   g.restore()}},
 {id:'kiwi',name:'Kiwi',tier:'rare',draw(g,x,y,c){
   shadow(g,x,y,c,.32);blob(g,x,y,c,c*.36,'#a07a4a','#7a5530','#4a3018');
   blob(g,x,y,c,c*.3,'#c8f070','#7cc030','#4f8a18');
   g.fillStyle='#f4ffd8';g.beginPath();g.ellipse(x,y,c*.1,c*.07,0,0,7);g.fill();
   g.fillStyle='#1d130c';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.ellipse(x+Math.cos(a)*c*.16,y+Math.sin(a)*c*.16,c*.02,c*.035,a,0,7);g.fill()}}},

 /* ---------- epic ---------- */
 {id:'dragon',name:'Dragon fruit',tier:'epic',draw(g,x,y,c){
   shadow(g,x,y,c,.32);
   g.fillStyle=rad(g,x,y,c,c*.4,'#ff8ac8','#e0207a','#8a0a48');g.beginPath();g.ellipse(x,y+c*.04,c*.3,c*.36,0,0,7);g.fill();
   for(const [dx,dy,r] of[[-.28,-.08,-2.4],[.28,-.08,-.7],[-.3,.18,-2.8],[.3,.18,-.3],[0,-.34,-1.57],[-.14,-.3,-2],[.14,-.3,-1.1]]){
     g.save();g.translate(x+dx*c,y+dy*c);g.rotate(r);g.fillStyle='#e0207a';g.beginPath();g.moveTo(-c*.06,-c*.05);g.lineTo(c*.14,0);g.lineTo(-c*.06,c*.05);g.fill();
     g.fillStyle='#7ccc3a';g.beginPath();g.moveTo(c*.06,-c*.025);g.lineTo(c*.15,0);g.lineTo(c*.06,c*.025);g.fill();g.restore()}
   shine(g,x-c*.12,y-c*.05,c,.04,.1)}},
 {id:'pomegranate',name:'Pomegranate',tier:'epic',draw(g,x,y,c){
   shadow(g,x,y,c,.32);
   g.fillStyle='#8a1020';for(let i=0;i<4;i++){g.save();g.translate(x,y-c*.28);g.rotate(-Math.PI/2+(i-1.5)*.4);g.beginPath();g.moveTo(0,-c*.04);g.lineTo(c*.14,0);g.lineTo(0,c*.04);g.fill();g.restore()}
   blob(g,x,y+c*.04,c,c*.34,'#ff6a78','#c41230','#5e0410');
   shine(g,x-c*.14,y-c*.06,c,.05,.1)}},

 /* ---------- legendary ---------- */
 {id:'star',name:'Golden starfruit',tier:'legendary',draw(g,x,y,c){
   shadow(g,x,y,c,.32);
   g.fillStyle=rad(g,x,y,c,c*.42,'#fff4a8','#ffc21a','#c07a00');
   g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=(i%2?.19:.42)*c;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill();
   g.strokeStyle='rgba(150,90,0,.5)';g.lineWidth=c*.03;g.stroke();
   shine(g,x-c*.08,y-c*.1,c,.04,.08)}},
 {id:'rainbow',name:'Rainbow berry',tier:'legendary',draw(g,x,y,c){
   shadow(g,x,y,c,.3);
   const gr=g.createLinearGradient(x-c*.34,y-c*.34,x+c*.34,y+c*.34);
   ['#ff4d6d','#ff9f1c','#ffe14d','#4dd67a','#3fa7ff','#9b5cff'].forEach((col,i)=>gr.addColorStop(i/5,col));
   g.fillStyle=gr;g.beginPath();g.arc(x,y+c*.02,c*.34,0,7);g.fill();
   g.fillStyle='rgba(255,255,255,.75)';for(const [dx,dy] of[[-.12,-.1],[.1,-.02],[-.02,.14],[.16,.16],[-.18,.08]]){g.beginPath();g.arc(x+dx*c,y+dy*c,c*.025,0,7);g.fill()}
   leaf(g,x+c*.02,y-c*.32,c,-.4);
   const t=performance.now()/300;g.fillStyle='#fff';
   for(let i=0;i<3;i++){const a=t+i*2.1,sx=x+Math.cos(a)*c*.46,sy=y+Math.sin(a)*c*.46,s=c*.06;g.beginPath();g.moveTo(sx,sy-s);g.lineTo(sx+s*.3,sy);g.lineTo(sx,sy+s);g.lineTo(sx-s*.3,sy);g.fill()}}}
];
function pickFruit(){
  const tier=pickTier(modes.lucky);
  const pool=FRUITS.filter(f=>f.tier===tier);
  return pool[Math.floor(Math.random()*pool.length)];
}

/* legend, grouped by rarity */
function renderLegend(){
  $('fruits').innerHTML=Object.entries(TIERS).map(([k,t])=>`<section class="tier" style="--t:${t.col}"><h4><span>${t.name}</span> +${t.points} pts · ${Math.round(tierChance(k,modes.lucky)*1000)/10}% chance${t.lifeSteps?' · vanishes':''}</h4><ul class="fl">${
    FRUITS.filter(f=>f.tier===k).map(f=>`<li><canvas data-f="${f.id}" width="72" height="72"></canvas>${f.name}</li>`).join('')}</ul></section>`).join('');
  drawLegend();
}
function drawLegend(){document.querySelectorAll('[data-f]').forEach(el=>{const g=el.getContext('2d'),f=FRUITS.find(q=>q.id===el.dataset.f);g.clearRect(0,0,72,72);f.draw(g,36,34,64)})}
setInterval(drawLegend,120);

function syncOpts(){
  document.querySelectorAll('[data-sp]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sp===speed));
  wrap=modes.wrap;
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-checked',!!modes[b.dataset.mode]));
  loadBest();
}
const ICONS={
 cacti:'<ellipse cx="20" cy="36" rx="10" ry="2.5" fill="#c9a467"/><rect x="16" y="7" width="8" height="29" rx="4" fill="#3d8a44"/><rect x="7" y="17" width="10" height="5" rx="2.5" fill="#3d8a44"/><rect x="7" y="10" width="5" height="12" rx="2.5" fill="#3d8a44"/><rect x="23" y="20" width="10" height="5" rx="2.5" fill="#3d8a44"/><rect x="28" y="12" width="5" height="13" rx="2.5" fill="#3d8a44"/><circle cx="20" cy="7" r="3" fill="#ff6fa8"/><circle cx="20" cy="7" r="1.2" fill="#ffe14d"/>',
 wrap:'<rect x="4" y="4" width="32" height="32" rx="5" fill="none" stroke="#a4532d" stroke-width="3" stroke-dasharray="5 4"/><path d="M8 20h24" stroke="#2f6b4f" stroke-width="6" stroke-linecap="round"/><path d="M31 13l7 7-7 7M2 13l7 7-7 7" fill="none" stroke="#e0a02e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
 speedup:'<path d="M23 3L9 22h9l-3 15 15-20h-9z" fill="#ffc21a" stroke="#b07a00" stroke-width="2" stroke-linejoin="round"/><path d="M3 14h6M1 21h6M4 28h5" stroke="#e0a02e" stroke-width="2.5" stroke-linecap="round"/>',
 time:'<circle cx="20" cy="22" r="14" fill="#fff8e8" stroke="#a4532d" stroke-width="3.5"/><rect x="16" y="3" width="8" height="4" rx="1.5" fill="#a4532d"/><path d="M20 22V13M20 22l6 4" stroke="#3a2414" stroke-width="3" stroke-linecap="round"/><path d="M20 22L20 8A14 14 0 0 1 33 17z" fill="#ef3e4a" opacity=".35"/>',
 frenzy:'<circle cx="12" cy="25" r="8" fill="#d8312b"/><circle cx="28" cy="25" r="8" fill="#f28a12"/><circle cx="20" cy="13" r="8" fill="#6a3fc8"/><path d="M20 5l2-4" stroke="#5a3418" stroke-width="2" stroke-linecap="round"/><circle cx="9" cy="22" r="2" fill="#fff" opacity=".5"/><circle cx="25" cy="22" r="2" fill="#fff" opacity=".5"/><circle cx="17" cy="10" r="2" fill="#fff" opacity=".5"/>',
 storm:'<path d="M3 13h20a5 5 0 1 0-5-5" fill="none" stroke="#c98a4a" stroke-width="3" stroke-linecap="round"/><path d="M3 21h29a5 5 0 1 1-5 5" fill="none" stroke="#a4532d" stroke-width="3" stroke-linecap="round"/><path d="M6 29h12" stroke="#c98a4a" stroke-width="3" stroke-linecap="round"/><g fill="#e0a02e"><circle cx="30" cy="10" r="1.6"/><circle cx="35" cy="15" r="1.3"/><circle cx="24" cy="33" r="1.5"/><circle cx="33" cy="35" r="1.2"/><circle cx="9" cy="35" r="1.3"/></g>',
 mines:'<g stroke="#3a2a24" stroke-width="3.5" stroke-linecap="round"><path d="M20 5v6M20 29v6M5 20h6M29 20h6M9.5 9.5l4 4M26.5 26.5l4 4M30.5 9.5l-4 4M13.5 26.5l-4 4"/></g><circle cx="20" cy="20" r="10" fill="#4a3a34"/><circle cx="16.5" cy="16.5" r="3" fill="#fff" opacity=".35"/><circle cx="20" cy="20" r="3" fill="#ff3b3b"/>',
 lucky:'<g fill="#3f9a4a"><circle cx="14" cy="14" r="7"/><circle cx="26" cy="14" r="7"/><circle cx="14" cy="26" r="7"/><circle cx="26" cy="26" r="7"/></g><circle cx="20" cy="20" r="4" fill="#2f7a3a"/><path d="M22 24q4 8 10 12" stroke="#2f7a3a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M33 3l1.5 3.5L38 8l-3.5 1.5L33 13l-1.5-3.5L28 8l3.5-1.5z" fill="#ffc21a"/>'
};
$('modes').innerHTML=MODES.map(m=>`<button class="mode" role="switch" data-mode="${m.id}" aria-checked="false" aria-label="${m.name}" aria-describedby="tip"><svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[m.id]}</svg><span>${m.short}</span></button>`).join('');
const SPEEDS=[
 {sp:SPEEDS_MS.calm,name:'Calm',desc:'Slow and steady, like a turtle. Good for learning or long relaxed runs.',
  icon:'<ellipse cx="20" cy="33" rx="14" ry="2.5" fill="#c9a467"/><ellipse cx="8" cy="30" rx="3" ry="2.5" fill="#7fb069"/><ellipse cx="29" cy="30" rx="3" ry="2.5" fill="#7fb069"/><ellipse cx="33" cy="22" rx="5" ry="4" fill="#7fb069"/><circle cx="34.5" cy="21" r="1.2" fill="#1d130c"/><path d="M5 29a13 13 0 0 1 26 0z" fill="#8a5a2c"/><path d="M10 28l3-7h10l3 7M18 15v6" stroke="#5e3a18" stroke-width="1.6" fill="none"/><path d="M4 28l-3 2" stroke="#7fb069" stroke-width="2.5" stroke-linecap="round"/>'},
 {sp:SPEEDS_MS.normal,name:'Normal',desc:'The classic snake pace.',
  icon:'<ellipse cx="20" cy="34" rx="15" ry="2.5" fill="#c9a467"/><path d="M6 30c0-6 10-6 10-12s-8-6-8-10" fill="none" stroke="#2f6b4f" stroke-width="6" stroke-linecap="round"/><path d="M16 30c6 0 8-6 16-4" fill="none" stroke="#e0a02e" stroke-width="5" stroke-linecap="round"/><path d="M6 30h10" stroke="#2f6b4f" stroke-width="6" stroke-linecap="round"/><ellipse cx="8.5" cy="7.5" rx="5" ry="4.2" fill="#22513a"/><circle cx="7" cy="6" r="1.6" fill="#fff"/><circle cx="10.5" cy="6" r="1.6" fill="#fff"/><path d="M8.5 11.5v3l-1.5 1.5M8.5 14.5l1.5 1.5" stroke="#c0303a" stroke-width="1.2" fill="none" stroke-linecap="round"/>'},
 {sp:SPEEDS_MS.fast,name:'Fast',desc:'Quick like a rabbit. You will need sharp reflexes.',
  icon:'<ellipse cx="20" cy="34" rx="14" ry="2.5" fill="#c9a467"/><ellipse cx="18" cy="25" rx="11" ry="7" fill="#d9cbb8" stroke="#8a7560" stroke-width="1.2"/><circle cx="30" cy="19" r="5.5" fill="#d9cbb8" stroke="#8a7560" stroke-width="1.2"/><ellipse cx="29" cy="8" rx="2.2" ry="7" fill="#d9cbb8" stroke="#8a7560" stroke-width="1.2" transform="rotate(-12 29 8)"/><ellipse cx="33.5" cy="9" rx="2.2" ry="7" fill="#d9cbb8" stroke="#8a7560" stroke-width="1.2" transform="rotate(14 33.5 9)"/><ellipse cx="29" cy="8.5" rx="1" ry="4.5" fill="#f4b6c2" transform="rotate(-12 29 8)"/><circle cx="31.5" cy="18" r="1.2" fill="#1d130c"/><circle cx="35" cy="20.5" r="1" fill="#f08aa0"/><circle cx="7" cy="23" r="3" fill="#fff" stroke="#8a7560" stroke-width="1"/><path d="M2 16h6M1 21h3M3 27h4" stroke="#e0a02e" stroke-width="2" stroke-linecap="round"/>'}
];
$('speeds').innerHTML=SPEEDS.map(v=>`<button class="mode" data-sp="${v.sp}" aria-pressed="false" aria-label="${v.name} speed" aria-describedby="tip"><svg viewBox="0 0 40 40" aria-hidden="true">${v.icon}</svg><span>${v.name}</span></button>`).join('');
const tip=$('tip');let tipT=0;
function showTip(b){
  if(b.dataset.sp){const v=SPEEDS.find(q=>q.sp===+b.dataset.sp);tip.innerHTML=`<b>${v.name} speed</b>${v.desc}<em>${speed===v.sp?'Selected':'Tap to pick'}</em>`}
  else{const m=MODES.find(q=>q.id===b.dataset.mode);
  tip.innerHTML=`<b>${m.name}</b>${m.desc}<em>${modes[m.id]?'On · tap to turn off':'Off · tap to turn on'}</em>`;}
  tip.hidden=false;
  const box=menu.getBoundingClientRect(),r=b.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight;
  let x=r.left+r.width/2-tw/2-box.left;x=Math.max(8,Math.min(x,box.width-tw-8));
  let y=r.bottom-box.top+8;if(y+th>box.height-8)y=r.top-box.top-th-8;
  tip.style.left=x+'px';tip.style.top=Math.max(8,y)+'px';
}
function hideTip(){tip.hidden=true}
document.querySelectorAll('[data-mode],#speeds [data-sp]').forEach(b=>{
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showTip(b)});
  b.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')hideTip()});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))showTip(b)});
  b.addEventListener('blur',hideTip);
});
document.querySelector('.panes').addEventListener('scroll',hideTip);
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{
  const k=b.dataset.mode;modes[k]=!modes[k];save('dsnake-modes',JSON.stringify(modes));syncOpts();if(k==='lucky')renderLegend();
  showTip(b);clearTimeout(tipT);if(!b.matches(':hover'))tipT=setTimeout(hideTip,2600);
}));
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-selected',t===b));
  document.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.tab);
  document.querySelector('.panes').scrollTop=0;hideTip();
}));
function save(k,v){try{localStorage.setItem(k,v)}catch(e){}}

for(let i=0;i<14;i++)dunes.push({x:Math.random(),y:Math.random(),r:.08+Math.random()*.14});

function reset(){
  const m=Math.floor(N/2);
  snake=[{x:m,y:m},{x:m-1,y:m},{x:m-2,y:m}];
  prev=snake.map(s=>({...s}));
  dir='right';queue=[];score=0;eaten=0;pops=[];cacti=[];mines=[];wave=0;boom=null;foods=[];scoreEl.textContent=0;fillFoods();
}
function addFood(){
  const free=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!snake.some(s=>s.x===x&&s.y===y)&&!cacti.some(k=>k.x===x&&k.y===y)&&!mines.some(k=>k.x===x&&k.y===y)&&!foods.some(f=>f.x===x&&f.y===y))free.push({x,y});
  if(!free.length)return false;
  const p=free[Math.floor(Math.random()*free.length)],t=pickFruit();
  const T=TIERS[t.tier];foods.push({...p,t,T,life:T.lifeSteps||0,max:T.lifeSteps||1});return true;
}
function fillFoods(){const n=fruitsOnBoard(modes.frenzy);while(foods.length<n&&addFood());}
function curSpeed(){return stepTime(speed,eaten,modes.speedup)}

function resize(){
  const r=cv.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
  cv.width=Math.round(r.width*dpr);cv.height=Math.round(r.height*dpr);
  cell=cv.width/N;draw();
}
const ro=new ResizeObserver(resize);ro.observe(cv);

function turn(d){
  if(state==='ready'||state==='over')return;
  if(state==='paused')togglePause();
  const lastDir=queue.length?queue[queue.length-1]:dir;
  if(!canTurn(d,lastDir))return;
  if(queue.length<MAX_QUEUED_TURNS)queue.push(d);
}

function step(){
  prev=snake.map(s=>({...s}));
  if(queue.length)dir=queue.shift();
  let mv=dir;
  if(pushDir){const [a,b]=DIRS[dir],[c,e]=DIRS[pushDir];
    if(a*c+b*e===0){mv=pushDir;pops.push({x:snake[0].x+.5,y:snake[0].y+.3,txt:'Whoosh!',life:1,col:'#ffe08a'})}
    pushDir=null}
  const next=nextHead(snake[0],mv,wrap);
  if(!next)return die();
  const nx=next.x,ny=next.y;
  const fi=foods.findIndex(f=>f.x===nx&&f.y===ny),grow=fi>=0,food=foods[fi];
  const body=grow?snake:snake.slice(0,-1);
  if(body.some(s=>s.x===nx&&s.y===ny))return die('self');
  if(cacti.some(k=>!k.dying&&k.x===nx&&k.y===ny))return die('cactus');
  {const now=performance.now(),mi=mines.find(k=>k.x===nx&&k.y===ny&&now-k.born>MINE_ARM_MS);if(mi){boom={x:mi.x,y:mi.y,t:now};return die('mine')}}
  snake.unshift({x:nx,y:ny});
  if(grow){
    const T=food.T,p=T.points;score+=p;eaten++;scoreEl.textContent=score;eatFlash=T.lifeSteps?1.6:1;
    pops.push({x:nx+.5,y:ny+.5,txt:'+'+p,sub:T.glow?T.name:'',life:1,col:T.glow?`rgb(${T.glow})`:'#fff4e0'});
    foods.splice(fi,1);
    if(score>best){best=score;bestEl.textContent=best;save(bestKey(),best)}
    const now=performance.now();
    for(const k of cacti)if(!k.dying&&--k.left<=0){k.dying=now;pops.push({x:k.x+.5,y:k.y+.2,txt:'Gone!',life:1,col:'#bfe6a0'})}
    if(modes.cacti&&isEvery(eaten,CACTUS_EVERY))spawnCactus(nx,ny,now);
    if(modes.mines&&isEvery(eaten,MINES_EVERY))spawnMines(nx,ny,now);
    fillFoods();if(!foods.length)return win();
  }else{
    snake.pop();
    const before=foods.length;foods=foods.filter(f=>!f.T.lifeSteps||--f.life>0);if(foods.length<before)fillFoods();
  }
}

function spawnMines(hx,hy,now){
  wave++;
  const want=minesForWave(wave),[dx,dy]=DIRS[dir],cand=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    if(snake.some(s=>s.x===x&&s.y===y)||cacti.some(k=>k.x===x&&k.y===y)||mines.some(k=>k.x===x&&k.y===y)||foods.some(f=>f.x===x&&f.y===y))continue;
    if(Math.abs(x-hx)+Math.abs(y-hy)<MINE_SAFE_DISTANCE)continue;
    let ahead=false;for(let i=1;i<=MINE_SAFE_AHEAD;i++)if((hx+dx*i+N)%N===x&&(hy+dy*i+N)%N===y)ahead=true;
    if(ahead)continue;
    const d=Math.max(Math.abs(x+.5-N/2),Math.abs(y+.5-N/2))/(N/2); // 0 centre .. 1 edge
    cand.push({x,y,w:.05+d**4});
  }
  for(let n=0;n<want&&cand.length;n++){
    const tot=cand.reduce((s,c)=>s+c.w,0);let r=Math.random()*tot,i=0;
    for(;i<cand.length-1;i++)if((r-=cand[i].w)<0)break;
    const p=cand.splice(i,1)[0];mines.push({x:p.x,y:p.y,born:now+n*90});
    for(let j=cand.length-1;j>=0;j--)if(Math.abs(cand[j].x-p.x)<=1&&Math.abs(cand[j].y-p.y)<=1)cand.splice(j,1); // keep gaps between mines
  }
  pops.push({x:hx+.5,y:hy-.3,txt:'Mines!',life:1,col:'#ff6b5a'});
}
function drawMine(k,now,c){
  const age=now-k.born;if(age<0)return;
  const x=(k.x+.5)*c,y=(k.y+.5)*c,armed=age>MINE_ARM_MS;
  if(!armed){ // warning marker while it lands
    const blink=Math.floor(age/130)%2;
    ctx.strokeStyle=blink?'rgba(220,40,40,.9)':'rgba(220,40,40,.35)';ctx.lineWidth=c*.07;
    ctx.beginPath();ctx.arc(x,y,c*.38,0,7);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-c*.2,y-c*.2);ctx.lineTo(x+c*.2,y+c*.2);ctx.moveTo(x+c*.2,y-c*.2);ctx.lineTo(x-c*.2,y+c*.2);ctx.stroke();
  }
  const drop=armed?1:Math.min(1,age/350),s=drop<1?drop:1;
  if(s<=0)return;
  ctx.fillStyle='rgba(60,30,10,.28)';ctx.beginPath();ctx.ellipse(x+c*.05,y+c*.3,c*.3*s,c*.08*s,0,0,7);ctx.fill();
  ctx.save();ctx.translate(x,y-(1-drop)*c*1.5);ctx.scale(s,s);
  ctx.strokeStyle='#2e221d';ctx.lineWidth=c*.09;ctx.lineCap='round';
  for(let i=0;i<8;i++){const a=i*Math.PI/4;ctx.beginPath();ctx.moveTo(Math.cos(a)*c*.2,Math.sin(a)*c*.2);ctx.lineTo(Math.cos(a)*c*.37,Math.sin(a)*c*.37);ctx.stroke()}
  const g=ctx.createRadialGradient(-c*.08,-c*.1,c*.02,0,0,c*.27);g.addColorStop(0,'#7a6a62');g.addColorStop(1,'#2e221d');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,c*.26,0,7);ctx.fill();
  const on=armed&&Math.floor(now/450+k.x+k.y)%2===0;
  ctx.fillStyle=on?'#ff3b3b':armed?'#7a1a1a':'#ffb000';ctx.beginPath();ctx.arc(0,0,c*.08,0,7);ctx.fill();
  if(on){ctx.fillStyle='rgba(255,60,60,.3)';ctx.beginPath();ctx.arc(0,0,c*.18,0,7);ctx.fill()}
  ctx.restore();
}
function spawnCactus(hx,hy,now){
  const [dx,dy]=DIRS[dir],ok=[];
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    if(snake.some(s=>s.x===x&&s.y===y)||cacti.some(k=>k.x===x&&k.y===y)||mines.some(k=>k.x===x&&k.y===y)||foods.some(f=>f.x===x&&f.y===y))continue;
    if(Math.abs(x-hx)+Math.abs(y-hy)<CACTUS_SAFE_DISTANCE)continue;
    let ahead=false;for(let i=1;i<=CACTUS_SAFE_AHEAD;i++)if((hx+dx*i+N)%N===x&&(hy+dy*i+N)%N===y)ahead=true;
    if(!ahead)ok.push({x,y});
  }
  if(!ok.length)return;
  const p=ok[Math.floor(Math.random()*ok.length)];
  cacti.push({...p,left:CACTUS_LIFE,born:now,dying:0});
}
function die(why){deathBy=why||'';
  state='over';
  ovT.textContent='Game over';
  ovP.textContent=(deathBy==='mine'?'Boom! You hit a mine. ':deathBy==='cactus'?'Ouch, a cactus! ':deathBy==='self'?'You bit yourself! ':'You hit the wall! ')+`You ate ${eaten} fruit for ${score} point${score===1?'':'s'}.`+(score>0&&score===best?' New best!':` Best: ${best}.`);
  go.textContent='Play again';ov.hidden=false;go.focus();
}
function win(){state='over';ovT.textContent='You filled the desert!';ovP.textContent=`Perfect run: ${score} points.`;go.textContent='Play again';ov.hidden=false;go.focus()}
function timeUp(){state='over';ovT.textContent="Time's up!";ovP.textContent=`You ate ${eaten} fruit for ${score} point${score===1?'':'s'} in ${TIME_ATTACK_MS/1000} seconds.`+(score>0&&score===best?' New best!':` Best: ${best}.`);go.textContent='Play again';ov.hidden=false;go.focus()}
function fmt(ms){const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function showMenu(){state='ready';ov.hidden=true;menu.hidden=false;loadBest();$('startB').focus()}

function start(){hideTip();syncOpts();reset();state='play';ov.hidden=true;menu.hidden=true;acc=0;last=performance.now();timeLeft=modes.time?TIME_ATTACK_MS:0;storm={phase:'idle',t:STORM.firstMs+Math.random()*STORM.firstExtraMs};pushDir=null;$('timeBox').hidden=!modes.time;$('time').textContent=fmt(timeLeft)}
function togglePause(){
  if(state==='play'){state='paused';ovT.textContent='Paused';ovP.textContent='Press Space or tap Resume. Menu takes you back to the start screen.';go.textContent='Resume';ov.hidden=false}
  else if(state==='paused'){state='play';ov.hidden=true;last=performance.now()}
}

go.addEventListener('click',()=>{state==='paused'?togglePause():start()});
$('pauseB').addEventListener('click',()=>{state==='ready'||state==='over'?start():togglePause()});
document.querySelectorAll('[data-d]').forEach(b=>b.addEventListener('click',()=>turn(b.dataset.d)));
document.querySelectorAll('[data-sp]').forEach(b=>b.addEventListener('click',()=>{speed=+b.dataset.sp;save('dsnake-speed',speed);syncOpts();showTip(b);clearTimeout(tipT);if(!b.matches(':hover'))tipT=setTimeout(hideTip,2600)}));
$('startB').addEventListener('click',start);
$('toMenu').addEventListener('click',showMenu);

const KEYS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',W:'up',S:'down',A:'left',D:'right'};
addEventListener('keydown',e=>{
  const onBtn=e.target&&e.target.closest&&e.target.closest('button');
  if(state==='ready'&&!menu.hidden){if(e.key==='Enter'&&!onBtn){e.preventDefault();start()}return}
  if(KEYS[e.key]){e.preventDefault();if(state==='over')start();turn(KEYS[e.key]);return}
  if((e.key===' '||e.key==='Enter')&&onBtn&&state!=='play')return;
  if(e.key===' '||e.key==='p'||e.key==='P'){e.preventDefault();if(state==='ready'||state==='over')start();else togglePause()}
  if(e.key==='Enter'&&state!=='play'){e.preventDefault();state==='paused'?togglePause():start()}
});

let tx=0,ty=0;
cv.addEventListener('pointerdown',e=>{tx=e.clientX;ty=e.clientY});
cv.addEventListener('pointerup',e=>{
  const dx=e.clientX-tx,dy=e.clientY-ty;
  if(Math.max(Math.abs(dx),Math.abs(dy))<20)return;
  turn(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
});

const probe=document.createElement('i');probe.style.display='none';document.body.appendChild(probe);
function css(v){probe.style.color=`var(${v})`;return getComputedStyle(probe).color}
const ease=t=>t<.5?2*t*t:1-(-2*t+2)**2/2;

/* smooth positions: each segment slides from its old cell to its new one */
function points(t){
  const pts=snake.map((s,i)=>{
    const p=prev[i]||prev[prev.length-1];
    let dx=s.x-p.x,dy=s.y-p.y;
    if(dx>1)dx-=N;if(dx<-1)dx+=N;if(dy>1)dy-=N;if(dy<-1)dy+=N;
    return{x:p.x+dx*t+.5,y:p.y+dy*t+.5};
  });
  for(let i=1;i<pts.length;i++){ // keep the chain continuous across wrapped edges
    const a=pts[i-1],b=pts[i];
    if(b.x-a.x>N/2)b.x-=N;if(a.x-b.x>N/2)b.x+=N;
    if(b.y-a.y>N/2)b.y-=N;if(a.y-b.y>N/2)b.y+=N;
  }
  return pts;
}

function drawSnake(pts,c){
  const n=pts.length,L=Math.max(n,8),w=i=>c*(.8-.32*i/L);
  ctx.lineCap='round';ctx.lineJoin='round';
  // shadow
  ctx.strokeStyle='rgba(80,40,10,.2)';
  for(let i=n-2;i>=0;i--){ctx.lineWidth=w(i);ctx.beginPath();ctx.moveTo(pts[i+1].x*c+c*.08,pts[i+1].y*c+c*.12);ctx.lineTo(pts[i].x*c+c*.08,pts[i].y*c+c*.12);ctx.stroke()}
  // body bands
  for(let i=n-2;i>=0;i--){
    ctx.lineWidth=w(i);ctx.strokeStyle=i%3===1?'#e0a02e':'#2f6b4f';
    ctx.beginPath();ctx.moveTo(pts[i+1].x*c,pts[i+1].y*c);ctx.lineTo(pts[i].x*c,pts[i].y*c);ctx.stroke();
  }
  // highlight ridge
  for(let i=n-2;i>=0;i--){
    ctx.lineWidth=w(i)*.32;ctx.strokeStyle=i%3===1?'rgba(255,236,170,.55)':'rgba(140,210,170,.45)';
    ctx.beginPath();ctx.moveTo(pts[i+1].x*c-c*.07,pts[i+1].y*c-c*.09);ctx.lineTo(pts[i].x*c-c*.07,pts[i].y*c-c*.09);ctx.stroke();
  }
  // head
  const h=pts[0],nk=pts[1]||{x:h.x-1,y:h.y};
  let vx=h.x-nk.x,vy=h.y-nk.y;const m=Math.hypot(vx,vy);
  if(m<.01){[vx,vy]=DIRS[dir]}else{vx/=m;vy/=m}
  const hx=h.x*c,hy=h.y*c,px=-vy,py=vx;
  ctx.fillStyle=(()=>{const g=ctx.createRadialGradient(hx-c*.15,hy-c*.18,c*.05,hx,hy,c*.5);g.addColorStop(0,'#6fb88c');g.addColorStop(1,'#22513a');return g})();
  ctx.beginPath();ctx.ellipse(hx+vx*c*.04,hy+vy*c*.04,c*.47,c*.43,Math.atan2(vy,vx),0,7);ctx.fill();
  if(state==='play'&&Math.floor(performance.now()/300)%3===0){
    ctx.strokeStyle='#c0303a';ctx.lineWidth=c*.06;
    const t0x=hx+vx*c*.44,t0y=hy+vy*c*.44,t1x=hx+vx*c*.72,t1y=hy+vy*c*.72;
    ctx.beginPath();ctx.moveTo(t0x,t0y);ctx.lineTo(t1x,t1y);
    ctx.lineTo(t1x+(vx*.1+px*.1)*c,t1y+(vy*.1+py*.1)*c);
    ctx.moveTo(t1x,t1y);ctx.lineTo(t1x+(vx*.1-px*.1)*c,t1y+(vy*.1-py*.1)*c);ctx.stroke();
  }
  for(const s of[1,-1]){
    const ex=hx+vx*c*.14+px*c*.2*s,ey=hy+vy*c*.14+py*c*.2*s;
    ctx.fillStyle='#fff8e8';ctx.beginPath();ctx.arc(ex,ey,c*.12,0,7);ctx.fill();
    ctx.fillStyle='#1d130c';ctx.beginPath();ctx.arc(ex+vx*c*.04,ey+vy*c*.04,c*.065,0,7);ctx.fill();
  }
}

function cactusShape(g,c,flower){
  const gr=g.createLinearGradient(-c*.2,0,c*.2,0);gr.addColorStop(0,'#5fae5a');gr.addColorStop(.5,'#3d8a44');gr.addColorStop(1,'#2c6a34');
  g.fillStyle=gr;
  const rr=(x,y,w,h,r)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
  rr(-c*.14,-c*.82,c*.28,c*.82,c*.14);
  rr(-c*.4,-c*.42,c*.3,c*.13,c*.065);rr(-c*.4,-c*.66,c*.13,c*.34,c*.065);
  rr(c*.1,-c*.54,c*.28,c*.13,c*.065);rr(c*.25,-c*.76,c*.13,c*.34,c*.065);
  g.strokeStyle='rgba(200,240,170,.45)';g.lineWidth=c*.025;g.lineCap='round';
  g.beginPath();g.moveTo(-c*.05,-c*.72);g.lineTo(-c*.05,-c*.08);g.moveTo(c*.05,-c*.72);g.lineTo(c*.05,-c*.08);g.stroke();
  g.fillStyle='#fff8e0';
  for(const [x,y] of[[-.14,-.6],[.14,-.5],[-.14,-.3],[.14,-.22],[-.4,-.56],[.38,-.66],[0,-.8],[-.3,-.36],[.27,-.48]]){g.beginPath();g.arc(x*c,y*c,c*.022,0,7);g.fill()}
  if(flower){g.fillStyle='#ff6fa8';for(let i=0;i<5;i++){const a=i*Math.PI*.4;g.beginPath();g.arc(Math.cos(a)*c*.06,-c*.84+Math.sin(a)*c*.06,c*.05,0,7);g.fill()}
    g.fillStyle='#ffe14d';g.beginPath();g.arc(0,-c*.84,c*.035,0,7);g.fill()}
}
function drawCactus(k,now,c){
  const x=(k.x+.5)*c,y=(k.y+.92)*c;
  let s;
  if(k.dying)s=Math.max(0,1-(now-k.dying)/450);
  else{const t=Math.min(1,(now-k.born)/420);s=1+2.7*(t-1)**3+1.7*(t-1)**2}
  // dust ring while sprouting or sinking
  const dt=k.dying?now-k.dying:now-k.born;
  if(dt<600){ctx.fillStyle=`rgba(190,140,80,${.5*(1-dt/600)})`;for(let i=0;i<6;i++){const a=i*Math.PI/3,r=c*(.25+dt/600*.4);ctx.beginPath();ctx.arc(x+Math.cos(a)*r,y-c*.05+Math.sin(a)*r*.35,c*.08*(1-dt/600)+c*.02,0,7);ctx.fill()}}
  ctx.fillStyle='rgba(80,40,10,.25)';ctx.beginPath();ctx.ellipse(x+c*.06,y,c*.3*Math.max(s,.3),c*.09,0,0,7);ctx.fill();
  ctx.save();ctx.translate(x,y);ctx.scale(Math.min(1,s*1.2)*1.25,s*1.15);cactusShape(ctx,c,k.left<=CACTUS_ALMOST_GONE);ctx.restore();
  if(!k.dying&&s>.95){
    const bx=x+c*.44,by=y-c*.98,low=k.left<=CACTUS_ALMOST_GONE;
    ctx.fillStyle=low?'#2f8a4f':'#fff4e0';ctx.strokeStyle='rgba(60,30,10,.35)';ctx.lineWidth=c*.04;
    ctx.beginPath();ctx.arc(bx,by,c*.24,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle=low?'#fff':'#5a2d17';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font=`600 ${c*.3}px Rubik,sans-serif`;ctx.fillText(k.left,bx,by+c*.01);ctx.textBaseline='alphabetic';
  }
}
const WIND_ARROW={left:'←',right:'→',up:'↑',down:'↓'};
function tickStorm(dt){
  storm.t-=dt;
  if(storm.t>0)return;
  if(storm.phase==='idle'){
    storm={phase:'warn',t:STORM.warningMs,dir:['left','right','up','down'][Math.floor(Math.random()*4)],type:Math.random()<.5?'blind':'push'};
  }else if(storm.phase==='warn'){
    storm.phase='gust';storm.t=storm.type==='blind'?STORM.blindMs:STORM.pushMs;storm.len=storm.t;
    if(storm.type==='push')pushDir=storm.dir;
  }else{storm={phase:'idle',t:STORM.gapMs+Math.random()*STORM.gapExtraMs};pushDir=null}
}
function drawStorm(c,W){
  if(!modes.storm||storm.phase==='idle'||state==='ready')return;
  const now=performance.now(),[wx,wy]=DIRS[storm.dir],gust=storm.phase==='gust';
  // blinding sand: thick everywhere except a small clear patch around the head
  if(gust&&storm.type==='blind'){
    const k=Math.min(1,(storm.len-storm.t)/500,storm.t/600),h=snake[0],hx=(h.x+.5)*c,hy=(h.y+.5)*c;
    const g=ctx.createRadialGradient(hx,hy,c*1.4,hx,hy,c*3.6);
    g.addColorStop(0,'rgba(150,98,48,0)');g.addColorStop(.35,`rgba(160,105,50,${.6*k})`);g.addColorStop(1,`rgba(140,90,42,${.96*k})`);
    ctx.fillStyle=g;ctx.fillRect(0,0,W,W);
  }
  // streaks of blowing sand
  const n=gust?(storm.type==='blind'?140:90):26,sp=gust?W*1.6:W*.6;
  ctx.lineCap='round';
  for(let i=0;i<n;i++){
    const r1=Math.sin(i*12.9898)*43758.5453%1,r2=Math.sin(i*78.233)*12345.678%1,a=Math.abs(r1),b=Math.abs(r2);
    const along=((now/1000*sp*(.6+b*.8)+a*W*3)%(W*1.4))-W*.2,across=b*W;
    const x=wx?(wx>0?along:W-along):across,y=wy?(wy>0?along:W-along):across,len=c*(gust?1.4:.8)*(.5+a);
    ctx.strokeStyle=`rgba(${i%3?'235,200,140':'170,110,50'},${gust?.75:.45})`;ctx.lineWidth=c*(.05+.07*b);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-wx*len,y-wy*len);ctx.stroke();
  }
  // banner
  const msg=storm.phase==='warn'?(storm.type==='blind'?`Sandstorm ${WIND_ARROW[storm.dir]}  hard to see!`:`Gust ${WIND_ARROW[storm.dir]}  line up with the wind!`):
    (storm.type==='blind'?`Sandstorm ${WIND_ARROW[storm.dir]}`:`Gust ${WIND_ARROW[storm.dir]}`);
  ctx.font=`600 ${Math.max(13,c*.62)}px Rubik,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  const tw=ctx.measureText(msg).width+c*1.2,bx=W/2,by=c*1.1,flash=storm.phase==='warn'&&Math.floor(now/250)%2;
  ctx.fillStyle=flash?'rgba(160,60,20,.92)':'rgba(58,30,12,.85)';ctx.beginPath();ctx.roundRect(bx-tw/2,by-c*.55,tw,c*1.1,c*.55);ctx.fill();
  ctx.fillStyle='#fff4e0';ctx.fillText(msg,bx,by+1);ctx.textBaseline='alphabetic';
}
function draw(){
  if(!snake)return;
  const W=cv.width,c=cell,sand=css('--sand'),sand2=css('--sand2');
  ctx.fillStyle=sand;ctx.fillRect(0,0,W,W);
  for(const d of dunes){
    const g=ctx.createRadialGradient(d.x*W,d.y*W,0,d.x*W,d.y*W,d.r*W);
    g.addColorStop(0,sand2);g.addColorStop(1,sand2.replace('rgb(','rgba(').replace(')',', 0)'));ctx.fillStyle=g;ctx.fillRect(0,0,W,W);
  }
  ctx.fillStyle='rgba(120,70,30,.13)';
  for(let y=1;y<N;y++)for(let x=1;x<N;x++){ctx.beginPath();ctx.arc(x*c,y*c,c*.05,0,7);ctx.fill()}
  for(const food of foods){
    const now=performance.now(),bob=Math.sin(now/400)*c*.04,fx=(food.x+.5)*c,fy=(food.y+.52)*c+bob;
    const T=food.T;
    if(T.glow){
      const R=c*(T.lifeSteps?.95:.75)*(1+.08*Math.sin(now/250)),g=ctx.createRadialGradient(fx,fy,0,fx,fy,R);g.addColorStop(0,`rgba(${T.glow},.55)`);g.addColorStop(1,`rgba(${T.glow},0)`);
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(fx,fy,R,0,7);ctx.fill();
    }
    if(T.lifeSteps){
      ctx.strokeStyle=`rgba(${T.glow},.9)`;ctx.lineWidth=c*.06;ctx.lineCap='round';ctx.beginPath();
      ctx.arc(fx,fy,c*.55,-Math.PI/2,-Math.PI/2+Math.PI*2*food.life/food.max);ctx.stroke();
    }
    if(!(T.lifeSteps&&food.life<15&&Math.floor(now/120)%2))food.t.draw(ctx,fx,fy,c);
  }
  {const now=performance.now();for(const k of mines)drawMine(k,now,c);for(const k of cacti)drawCactus(k,now,c)}
  const t=state==="play"?Math.min(acc/curSpeed(),1):1,pts=points(t);
  if(wrap){for(const ox of[-1,0,1])for(const oy of[-1,0,1]){ctx.save();ctx.translate(ox*N*c,oy*N*c);drawSnake(pts,c);ctx.restore()}}
  else drawSnake(pts,c);
  if(boom){const a=(performance.now()-boom.t)/600;if(a<1){const bx=(boom.x+.5)*c,by=(boom.y+.5)*c;
    const g=ctx.createRadialGradient(bx,by,0,bx,by,c*(1+a*3));g.addColorStop(0,`rgba(255,240,180,${1-a})`);g.addColorStop(.4,`rgba(255,120,40,${.8*(1-a)})`);g.addColorStop(1,'rgba(255,60,20,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(bx,by,c*(1+a*3),0,7);ctx.fill()}}
  ctx.textAlign='center';ctx.font=`400 ${c*.7}px "Rubik Mono One",sans-serif`;
  for(const p of pops){ctx.globalAlpha=p.life;ctx.fillStyle='rgba(60,30,10,.5)';ctx.fillText(p.txt,p.x*c+2,(p.y-.6-(1-p.life))*c+2);ctx.fillStyle=p.col;ctx.fillText(p.txt,p.x*c,(p.y-.6-(1-p.life))*c);if(p.sub){ctx.save();ctx.font=`600 ${c*.42}px Rubik,sans-serif`;ctx.fillStyle='rgba(60,30,10,.55)';ctx.fillText(p.sub,p.x*c+1,(p.y-1.3-(1-p.life))*c+1);ctx.fillStyle=p.col;ctx.fillText(p.sub,p.x*c,(p.y-1.3-(1-p.life))*c);ctx.restore()}}
  ctx.globalAlpha=1;
  drawStorm(c,W);
  if(eatFlash>0){ctx.fillStyle=`rgba(255,240,200,${Math.min(eatFlash,1)*.3})`;ctx.fillRect(0,0,W,W)}
  if(state==='over'){ctx.fillStyle='rgba(192,48,58,.18)';ctx.fillRect(0,0,W,W)}
}

function loop(now){
  const dt=Math.min(now-last,250);last=now;
  if(state==='play'&&modes.storm)tickStorm(dt);
  if(state==='play'&&modes.time){timeLeft-=dt;$('time').textContent=fmt(Math.max(0,timeLeft));if(timeLeft<=0)timeUp()}
  if(state==='play'){acc+=dt;while(state==='play'&&acc>=curSpeed()){acc-=curSpeed();step()}}
  if(eatFlash>0)eatFlash=Math.max(0,eatFlash-dt/250);
  for(const p of pops)p.life-=dt/700;pops=pops.filter(p=>p.life>0);
  cacti=cacti.filter(k=>!k.dying||now-k.dying<450);
  draw();requestAnimationFrame(loop);
}
syncOpts();renderLegend();reset();resize();$('startB').focus({preventScroll:true});requestAnimationFrame(n=>{last=n;loop(n)});
