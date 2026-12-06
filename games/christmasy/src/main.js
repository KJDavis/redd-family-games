// Christmasy vs. the Cheese Plague — the whole game: input, sound, levels, physics, drawing.
// Made in Claude Desktop and brought into this repo as-is.

const cv=document.getElementById('game'),ctx=cv.getContext('2d');
/* show which version is loaded (commit code + date, filled in by vite.config.ts) */
document.getElementById('ver').textContent='v '+(typeof __BUILD__!=='undefined'?__BUILD__:'unknown');
const W=800,H=480,T=32,ROWS=15;

/* ---------- input ---------- */
const keys={},pressed={};
const GAMEKEYS=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
const CODE='YOU NEVER KNOW';let codeProg=0;
addEventListener('keydown',e=>{if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;if(GAMEKEYS.includes(e.code))e.preventDefault();if(!keys[e.code])pressed[e.code]=true;keys[e.code]=true;initAudio();
  if(state==='title'&&e.key&&e.key.length===1&&!e.repeat){const ch=e.key.toUpperCase();
    if(ch===CODE[codeProg])codeProg++;else codeProg=(ch===CODE[0]?1:0);
    if(codeProg===CODE.length){codeProg=0;unlockCheat();}}
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;if(typeof activeTouch!=='undefined'){activeTouch.clear();joyEnd();}});
let clickX=-1,clickY=-1;
const ptr={down:false,x:-1,y:-1,btn:0,paint:false};
const toCanvas=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*480/r.height];};
const BEARBOX={x:112,y:318,w:100,h:104};let bearTaps=0,bearLast=0,bearHop=0,codePending=false;
const codeBox=document.getElementById('codebox'),codeInput=document.getElementById('codeinput'),codeMsg=document.getElementById('codemsg');
function openCodeBox(){codeMsg.textContent='';codeInput.value='';codeBox.hidden=false;try{codeInput.focus();}catch(e){}}
function closeCodeBox(){codeBox.hidden=true;codeInput.blur();}
codeBox.addEventListener('submit',e=>{e.preventDefault();
  const v=codeInput.value.toUpperCase().replace(/[^A-Z]/g,'');
  if(v===CODE.replace(/ /g,'')){closeCodeBox();if(!cheat)unlockCheat();else{cheatMsg=200;SFX.power();}}
  else{codeMsg.textContent=v?'Nope! That\'s not it.':'Type the secret code first.';SFX.hurt();codeBox.classList.remove('shake');void codeBox.offsetWidth;codeBox.classList.add('shake');}
});
document.getElementById('codecancel').addEventListener('click',closeCodeBox);
const saveBox=document.getElementById('savebox'),lvName=document.getElementById('lvname'),slotsEl=document.getElementById('slots'),
  shareEl=document.getElementById('sharecode'),loadEl=document.getElementById('loadcode'),saveMsg=document.getElementById('savemsg');
let slotArm=null;
function sayMsg(t,bad){saveMsg.textContent=t;saveMsg.classList.toggle('bad',!!bad);}
function renderSlots(){
  const a=readSlots();slotsEl.textContent='';
  for(let i=0;i<SLOT_COUNT;i++){
    const d=a[i],row=document.createElement('div');row.className='slot';
    const info=document.createElement('div'),nm=document.createElement('b'),sub=document.createElement('span');
    nm.textContent=d?(d.name||'Untitled level'):'Slot '+(i+1)+': empty';sub.textContent=d?'Slot '+(i+1)+(d.when?' · saved '+d.when:''):'Nothing saved yet';
    info.append(nm,sub);
    const sv=document.createElement('button'),ld=document.createElement('button');sv.type=ld.type='button';
    const armS=slotArm==='s'+i,armL=slotArm==='l'+i;
    sv.className=armS?'warn':'ok';sv.textContent=armS?'Overwrite?':'Save';
    ld.className=armL?'warn':'no';ld.textContent=armL?'Replace?':'Load';ld.disabled=!d;
    sv.addEventListener('click',()=>{
      if(d&&!armS){slotArm='s'+i;renderSlots();sayMsg('Tap Overwrite? to replace "'+(d.name||'Untitled level')+'".');return;}
      edName=lvName.value.trim().slice(0,20);saveCustom();
      const now=new Date(),when=now.toLocaleDateString(undefined,{month:'short',day:'numeric'});
      a[i]={name:edName,code:encodeLevel(),when};slotArm=null;
      if(writeSlots(a)){sayMsg('Saved to slot '+(i+1)+'!');SFX.vial();}else sayMsg('Could not save on this device.',true);
      renderSlots();});
    ld.addEventListener('click',()=>{
      if(!d)return;
      if(!armL){slotArm='l'+i;renderSlots();sayMsg('Loading replaces the level in the builder. Tap Replace? to continue.');return;}
      try{applyLevel(decodeLevel(d.code));slotArm=null;renderSlots();sayMsg('Loaded "'+(edName||'Untitled level')+'"!');SFX.power();}
      catch(err){sayMsg(err.message,true);}});
    row.append(info,sv,ld);slotsEl.append(row);
  }
}
function applyLevel(L){edMsg=null;edM=L.m;edCamY=ED_H*T-EH/ES;edName=L.name;edTheme=L.theme;edCam=0;lvName.value=edName;saveCustom();shareEl.value=encodeLevel();}
function openSaveBox(){slotArm=null;lvName.value=edName;shareEl.value=encodeLevel();loadEl.value='';sayMsg('');renderSlots();saveBox.hidden=false;}
function closeSaveBox(){edName=lvName.value.trim().slice(0,20);saveCustom();saveBox.hidden=true;slotArm=null;}
lvName.addEventListener('input',()=>{edName=lvName.value.trim().slice(0,20);shareEl.value=encodeLevel();saveCustom();});
document.getElementById('saveclose').addEventListener('click',closeSaveBox);
document.getElementById('copycode').addEventListener('click',()=>{
  const v=shareEl.value;const done=()=>{sayMsg('Code copied! Paste it in a message to a friend.');SFX.vial();};
  const fallback=()=>{shareEl.focus();shareEl.select();try{if(document.execCommand('copy')){done();return;}}catch(e){}sayMsg('Press and hold the code, then choose Copy.',true);};
  try{navigator.clipboard.writeText(v).then(done,fallback);}catch(e){fallback();}
});
shareEl.addEventListener('focus',()=>shareEl.select());
document.getElementById('loadbtn').addEventListener('click',()=>{
  if(!loadEl.value.trim()){sayMsg('Paste a level code first.',true);return;}
  try{applyLevel(decodeLevel(loadEl.value));loadEl.value='';renderSlots();sayMsg('Loaded "'+(edName||'Untitled level')+'"! Close this and press PLAY.');SFX.power();}
  catch(err){sayMsg(err.message,true);SFX.hurt();}
});
saveBox.addEventListener('keydown',e=>{if(e.key==='Escape')closeSaveBox();});
cv.addEventListener('click',()=>{if(codePending){codePending=false;openCodeBox();}});
cv.addEventListener('pointerup',()=>{if(codePending)setTimeout(()=>{if(codePending){codePending=false;openCodeBox();}},350);});
codeInput.addEventListener('keydown',e=>{if(e.key==='Escape')closeCodeBox();});
cv.addEventListener('pointerdown',e=>{[clickX,clickY]=toCanvas(e);
  if(state==='title'&&codeBox.hidden&&inBox(BEARBOX)){const now=performance.now();bearTaps=now-bearLast<1600?bearTaps+1:1;bearLast=now;bearHop=16;
    snd(400+bearTaps*160,0.08,'square',null,0.05);if(bearTaps>=5){bearTaps=0;codePending=true;}}ptr.x=clickX;ptr.y=clickY;ptr.down=true;ptr.btn=e.button;pressed.Click=true;initAudio();
  try{cv.setPointerCapture(e.pointerId);}catch(err){}});
cv.addEventListener('pointermove',e=>{[ptr.x,ptr.y]=toCanvas(e);});
const ptrUp=()=>{ptr.down=false;if(state==='build'&&edDirty){saveCustom();edDirty=false;}};
cv.addEventListener('pointerup',ptrUp);cv.addEventListener('pointercancel',ptrUp);
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{if(state==='build'){e.preventDefault();if(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))edCam+=e.deltaX||e.deltaY;else edCamY+=e.deltaY;}},{passive:false});
/* touch controls: each finger is tracked, and you can slide between buttons */
const touchEl=document.getElementById('touch'),shootBtn=document.getElementById('shootBtn'),activeTouch=new Map();
const TKEYS=['TLeft','TRight','TUp','TDown','TJump','TShoot'];
const joy=document.getElementById('joy'),knob=document.getElementById('knob');let joyId=null,joyX=0,joyY=0;
function syncTouch(){
  const now=new Set(activeTouch.values());
  if(joyX<-0.3)now.add('TLeft');if(joyX>0.3)now.add('TRight');
  if(joyY<-0.55&&Math.abs(joyX)<0.6)now.add('TUp');if(joyY>0.55&&Math.abs(joyX)<0.6)now.add('TDown');
  for(const k of TKEYS){const on=now.has(k);if(on&&!keys[k])pressed[k]=true;keys[k]=on;}
  for(const b of touchEl.querySelectorAll('button[data-k]'))b.classList.toggle('down',now.has(b.dataset.k));
}
function touchKeyAt(x,y){const el=document.elementFromPoint(x,y);const b=el&&el.closest?el.closest('#touch button[data-k]'):null;return b?b.dataset.k:null;}
function joyMove(e){
  const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,m=r.width*0.31;
  let dx=e.clientX-cx,dy=e.clientY-cy;const d=Math.hypot(dx,dy);if(d>m){dx*=m/d;dy*=m/d;}
  knob.style.transform=`translate(${dx}px,${dy}px)`;
  const wasL=joyX<-0.3,wasR=joyX>0.3;joyX=dx/m;joyY=dy/m;
  if((joyX<-0.3&&!wasL)||(joyX>0.3&&!wasR)){try{navigator.vibrate&&navigator.vibrate(6);}catch(err){}}
  syncTouch();
}
function joyEnd(){joyId=null;joyX=0;joyY=0;knob.style.transform='';joy.classList.remove('active');syncTouch();}
touchEl.addEventListener('pointerdown',e=>{
  if(e.target.closest&&e.target.closest('#joy')){e.preventDefault();initAudio();joyId=e.pointerId;joy.classList.add('active');try{joy.setPointerCapture(e.pointerId);}catch(err){}joyMove(e);return;}
  const k=touchKeyAt(e.clientX,e.clientY);if(!k)return;
  e.preventDefault();initAudio();
  if(k==='KeyP'){pressed.KeyP=true;return;}
  activeTouch.set(e.pointerId,k);syncTouch();
  try{navigator.vibrate&&navigator.vibrate(8);}catch(err){}
});
touchEl.addEventListener('pointermove',e=>{
  if(e.pointerId===joyId){joyMove(e);return;}
  if(!activeTouch.has(e.pointerId))return;
  const k=touchKeyAt(e.clientX,e.clientY);
  if(k&&k!=='KeyP'&&k!==activeTouch.get(e.pointerId)){activeTouch.set(e.pointerId,k);syncTouch();}
});
const touchUp=e=>{if(e.pointerId===joyId){joyEnd();return;}if(activeTouch.delete(e.pointerId))syncTouch();};
touchEl.addEventListener('pointerup',touchUp);touchEl.addEventListener('pointercancel',touchUp);
touchEl.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('touchstart',()=>document.body.classList.add('touch'),{once:true,passive:true});
/* stop accidental pinch-zoom: when two thumbs move at once (joystick + a button) and one slips
   off a control, phones treat it as a pinch and zoom in, hiding the controls.
   "gesturestart" is the iPhone/iPad pinch; the touchmove check covers other phones. */
const inForm=t=>t&&t.closest&&t.closest('#codebox,#savebox');
document.addEventListener('gesturestart',e=>{if(!inForm(e.target))e.preventDefault();},{passive:false});
document.addEventListener('touchmove',e=>{if(e.touches.length>1&&!inForm(e.target))e.preventDefault();},{passive:false});
/* ---------- full-screen mode ----------
   Adding the class "full" to <body> hides everything but the game (see index.html).
   If the browser can, we ALSO ask for real full screen to hide the browser's bars.
   iPhones can't do that for web pages, but they still get the "full" look. */
const fsBtns=[document.getElementById('fs'),document.getElementById('fs2')];
const nativeFull=()=>document.fullscreenElement||document.webkitFullscreenElement;
function setFull(on){
  document.body.classList.toggle('full',on);
  for(const b of fsBtns)b.setAttribute('aria-label',on?'Exit full screen':'Full screen');
  fsBtns[1].textContent=on?'Exit full screen':'⛶ Full screen';
}
function toggleFull(){
  const d=document,el=d.documentElement,on=!d.body.classList.contains('full');
  setFull(on);
  try{
    if(!on){if(nativeFull())(d.exitFullscreen||d.webkitExitFullscreen).call(d);return;}
    const ask=el.requestFullscreen||el.webkitRequestFullscreen;if(!ask)return;
    const r=ask.call(el);
    if(r&&r.then)r.then(()=>{try{screen.orientation.lock('landscape').catch(()=>{});}catch(e){}}).catch(()=>{});
  }catch(e){}
}
for(const b of fsBtns)b.addEventListener('click',()=>{toggleFull();b.blur();});
// If they leave real full screen another way (like pressing Esc), turn the "full" look off too.
for(const ev of ['fullscreenchange','webkitfullscreenchange'])
  document.addEventListener(ev,()=>{if(!nativeFull())setFull(false);});
// If the browser said no to real full screen, Esc still turns the "full" look off.
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('full')&&!nativeFull())setFull(false);});
const kLeft=()=>keys.ArrowLeft||keys.KeyA||keys.TLeft;
const kRight=()=>keys.ArrowRight||keys.KeyD||keys.TRight;
const kJumpHeld=()=>keys.Space||keys.ArrowUp||keys.KeyW||keys.KeyZ||keys.TJump;
const kJump=()=>pressed.Space||pressed.ArrowUp||pressed.KeyW||pressed.KeyZ||pressed.TJump;
const kShoot=()=>keys.KeyX||keys.KeyJ||keys.KeyF||keys.ShiftLeft||keys.ShiftRight||keys.TShoot;
const kOK=()=>pressed.Enter||pressed.Space||pressed.TJump||pressed.Click;

/* ---------- sound ---------- */
let AC=null;
function initAudio(){try{if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();else if(AC.state==='suspended')AC.resume();}catch(e){}}
function snd(f,d=0.1,type='square',f2=null,vol=0.07){
  if(!AC)return;try{const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(0.001,t+d);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d);}catch(e){}
}
const SFX={jump:()=>snd(330,0.15,'square',660),stomp:()=>snd(500,0.12,'triangle',1000,0.1),
  vial:()=>{snd(880,0.08,'square');setTimeout(()=>snd(1320,0.1,'square'),60)},
  hurt:()=>snd(220,0.25,'sawtooth',90,0.08),die:()=>snd(400,0.6,'triangle',60,0.12),
  boom:()=>snd(120,0.4,'sawtooth',40,0.15),win:()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>snd(f,0.18,'square'),i*120)),
  squeak:()=>snd(1400,0.2,'square',2200,0.06),check:()=>snd(660,0.2,'triangle',990),
  flush:()=>{snd(300,0.45,'sawtooth',70,0.06);setTimeout(()=>snd(900,0.25,'sine',300,0.08),150)},
  power:()=>[523,784,1047,1319].forEach((f,i)=>setTimeout(()=>snd(f,0.1,'square'),i*70)),
  throw:()=>snd(700,0.08,'triangle',300,0.06)};
const POWERS={plunger:{name:'PLUNGER BLASTER!',hint:'Press X to throw plungers',t:900},bubble:{name:'BUBBLE SHIELD!',hint:'Nothing can hurt you',t:600},spring:{name:'SUPER SPRING!',hint:'Mega jumps',t:900}};

/* ---------- helpers ---------- */
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
const rng=seed=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function circ(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
function ell(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();}
function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);ctx.fill();}
function txt(s,x,y,size,color='#fff',align='center'){
  ctx.font=`${size}px "Lilita One","Trebuchet MS",system-ui,sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';
  ctx.lineJoin='round';ctx.lineWidth=Math.max(3,size/5);ctx.strokeStyle='#2a1606';ctx.strokeText(s,x,y);ctx.fillStyle=color;ctx.fillText(s,x,y);
}
function heart(x,y,s,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,y+s*.3);ctx.bezierCurveTo(x,y,x-s/2,y,x-s/2,y+s*.3);
  ctx.bezierCurveTo(x-s/2,y+s*.6,x,y+s*.8,x,y+s);ctx.bezierCurveTo(x,y+s*.8,x+s/2,y+s*.6,x+s/2,y+s*.3);ctx.bezierCurveTo(x+s/2,y,x,y,x,y+s*.3);ctx.fill();}

/* ---------- themes / levels ---------- */
const THEMES=[
 {name:'Main Street',sky:['#6ec6ff','#d8f1ff'],far:['#a9cfe0','#86adc3'],bg:'town',win:'#e6f4fb',top:'#5cae3c',dirt:'#8a5a32',brick:'#c0623e',sun:1},
 {name:'Back Alleys',sky:['#f08a5d','#ffd29d'],far:['#9a6a7a','#6f4a5e'],bg:'town',win:'#ffd27a',top:'#6a7f4a',dirt:'#6b4a3a',brick:'#9e4d3a'},
 {name:'The Sewers',sky:['#163a33','#2b5a4b'],far:['#24493f','#1b3a32'],bg:'pipes',win:'#3d6b5c',top:'#4e7d5a',dirt:'#3c4a44',brick:'#5e6b5f'},
 {name:'Dairy District',sky:['#bfe6ff','#fff7df'],far:['#cfe3b0','#a9cc8a'],bg:'hills',win:'#fff',top:'#7cc04a',dirt:'#a0703c',brick:'#d48a3a',sun:1},
 {name:'Fondue Falls',sky:['#ff9b54','#ffe1a8'],far:['#d9822b','#b5651d'],bg:'hills',win:'#ffd',top:'#e2b23c',dirt:'#8a5a2a',brick:'#c57a2a',lava:1},
 {name:'Grater Gorge',sky:['#8fb8d8','#e4eef5'],far:['#9aa3ad','#7b838c'],bg:'hills',win:'#fff',top:'#8c9aa6',dirt:'#5f656b',brick:'#7d858c',lava:1},
 {name:'Cheese Factory',sky:['#3b3f46','#6b6f78'],far:['#50555e','#3f444b'],bg:'pipes',win:'#ffc93c',top:'#9aa0a8',dirt:'#4a4e55',brick:'#b08a3a',lava:1},
 {name:'Moonlit Rooftops',sky:['#0d1b3a','#2f3f6e'],far:['#1c2a4f','#14203f'],bg:'town',win:'#ffe58a',top:'#6d5a7a',dirt:'#3e3248',brick:'#7a4a5a',stars:1,moon:1},
 {name:'Rat Tunnels',sky:['#1c1410','#3a2a1e'],far:['#2e221a','#241a13'],bg:'cave',win:'#000',top:'#7a6248',dirt:'#3f2f22',brick:'#6a4a32',lava:1},
 {name:'Gouda Gates',sky:['#3a1f5c','#8a5bb0'],far:['#4b2c70','#3a2058'],bg:'castle',win:'#ffc93c',top:'#c9a24a',dirt:'#4a3466',brick:'#7a5aa0',lava:1,stars:1},
 {name:'Throne of the Mouse King',sky:['#2a0f2f','#5a1f3a'],far:['#3b1640','#2a0f30'],bg:'castle',win:'#ffc93c',top:'#d4af37',dirt:'#3a1a3a',brick:'#6a2a4a'},
 {name:'Swiss Cheese Caves',sky:['#3a2a08','#7a5a14'],far:['#6b4f12','#54400e'],bg:'cave',win:'#ffd75e',top:'#e8c04a',dirt:'#8a6a1a',brick:'#c9a040',lava:1},
 {name:'Melted Highway',sky:['#ff7b3a','#ffd08a'],far:['#b8603a','#8a4630'],bg:'town',win:'#ffe08a',top:'#6b6b6b',dirt:'#4a4a4a',brick:'#a0522d',lava:1},
 {name:'Moldy Marsh',sky:['#2e4a3a','#7fa38a'],far:['#3f6b55','#2f5444'],bg:'hills',win:'#cfe',top:'#5f8a4a',dirt:'#3e4a2e',brick:'#6b7a4a',lava:1},
 {name:'Curdle Canyon',sky:['#e07a4a','#ffd9a8'],far:['#b5553a','#8a3f2c'],bg:'hills',win:'#fff',top:'#c9763a',dirt:'#7a3e22',brick:'#a85a32',lava:1,sun:1},
 {name:'Pipe Maze',sky:['#12304a','#2c5a7a'],far:['#1e4566','#16364f'],bg:'pipes',win:'#7fd3ff',top:'#5a8aa8',dirt:'#2a3e4e',brick:'#4a6a82'},
 {name:'Frozen Fridge',sky:['#bfe9ff','#f4fbff'],far:['#d6eef8','#b3dcee'],bg:'hills',win:'#fff',top:'#e8f6ff',dirt:'#7fa8c0',brick:'#9fc7dd',snow:1},
 {name:'Snowy Chinville',sky:['#1d2b55','#4a5a8a'],far:['#2c3a66','#232f55'],bg:'town',win:'#ffd27a',top:'#f4f8ff',dirt:'#5a4a5a',brick:'#a04040',snow:1,stars:1,moon:1},
 {name:'Candy Cane Lane',sky:['#ffd6e0','#fff4f6'],far:['#ffb3c6','#ff8fab'],bg:'hills',win:'#fff',top:'#ffffff',dirt:'#d64560',brick:'#e63946',snow:1},
 {name:'Toy Workshop',sky:['#1f4a2e','#3f7a4a'],far:['#2a5c38','#1e4a2c'],bg:'castle',win:'#ffd43b',top:'#c0392b',dirt:'#5a3a22',brick:'#2e8b57'},
 {name:'Gingerbread Rooftops',sky:['#2a1a3a','#5a3a5a'],far:['#6b3f22','#55311a'],bg:'town',win:'#ffe08a',top:'#f4f1de',dirt:'#8b5a2b',brick:'#a0622d',stars:1,snow:1},
 {name:'Blue Cheese Bog',sky:['#1a2a3a','#3a5a6a'],far:['#2a4a5a','#203a48'],bg:'cave',win:'#7fd3ff',top:'#8fb3c9',dirt:'#3a4a58',brick:'#6a8aa0',lava:1},
 {name:'Fondue Volcano',sky:['#3a0a05','#8a2a10'],far:['#5a1a0a','#451408'],bg:'cave',win:'#ff8a3a',top:'#5a3a2a',dirt:'#2e1a12',brick:'#7a3a22',lava:1},
 {name:'Cracker Cliffs',sky:['#f4d58d','#fff3d0'],far:['#e0b870','#c9a05a'],bg:'hills',win:'#fff',top:'#d9a54a',dirt:'#a07030',brick:'#c98a3a',lava:1,sun:1},
 {name:'Parmesan Peaks',sky:['#9ec9e8','#eef6fb'],far:['#e8e4d8','#cfcabb'],bg:'hills',win:'#fff',top:'#f4f0e0',dirt:'#9a9480',brick:'#c4bca0',snow:1,lava:1},
 {name:'Storm Drains',sky:['#1a1f2e','#3a4258'],far:['#2a3044','#20263a'],bg:'pipes',win:'#9be7ff',top:'#5a6478',dirt:'#2a2e3a',brick:'#4a5268',lava:1},
 {name:'Midnight Market',sky:['#1a0f2e','#3f2a5e'],far:['#2e1f4a','#24183a'],bg:'town',win:'#ff9be0',top:'#7a5a8a',dirt:'#3a2a48',brick:'#8a4a7a',stars:1,moon:1,lava:1},
 {name:'Rat Rail Yard',sky:['#4a2a1a','#8a5a3a'],far:['#5a3a22','#47301c'],bg:'pipes',win:'#ffb36b',top:'#8a6a4a',dirt:'#4a3222',brick:'#7a4a2a',lava:1},
 {name:'Brie Bridges',sky:['#ff8a65','#ffd9b3'],far:['#c96a5a','#a85448'],bg:'hills',win:'#fff',top:'#e8d8b0',dirt:'#8a6a4a',brick:'#b5835a',lava:1,sun:1},
 {name:'Cheddar Citadel',sky:['#e07a10','#ffc93c'],far:['#b5600e','#8a480a'],bg:'castle',win:'#fff3b0',top:'#ffb627',dirt:'#7a4a10',brick:'#d48a1a',lava:1},
 {name:'Shadow Pantry',sky:['#0a0a12','#2a2238'],far:['#1a1626','#12101c'],bg:'castle',win:'#9b8aff',top:'#4a4060',dirt:'#1e1a2a',brick:'#3a3250',lava:1,stars:1},
 {name:"Folaf's Ice Rink",sky:['#9fd3f5','#eaf7ff'],far:['#cfe8f5','#b5dbef'],bg:'hills',win:'#fff',top:'#f4fbff',dirt:'#8fb8d0',brick:'#a8d0e6',snow:1},
 {name:"Fooba's Gym",sky:['#3a2f4a','#6a5a7a'],far:['#4a3e5c','#3a3048'],bg:'gym',win:'#ffd43b',top:'#c94a4a',dirt:'#3a2a2a',brick:'#5a4a6a'}
];
/* the game's stages in order: 30 levels, Fooba Jr after level 10, the Mouse King at the end */
const LEVEL_THEMES=[0,1,2,3,4,5,6,7,8,9,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30];
const STAGES=[];
for(let n=1;n<=30;n++){STAGES.push({kind:'level',n,theme:LEVEL_THEMES[n-1]});if(n===10)STAGES.push({kind:'sub',theme:32});if(n===20)STAGES.push({kind:'folaf',theme:31});}
STAGES.push({kind:'boss',theme:10});
const SUB_IDX=STAGES.findIndex(q=>q.kind==='sub'),FOLAF_IDX=STAGES.findIndex(q=>q.kind==='folaf'),BOSS_IDX=STAGES.length-1;
const stageName=i=>{const q=STAGES[i];return q.kind==='level'?THEMES[q.theme].name:q.kind==='sub'?'Fooba Jr':q.kind==='folaf'?'Folaf':'The Mouse King';};
const stageLabel=i=>{const q=STAGES[i];return q.kind==='level'?'LEVEL '+q.n:(q.kind==='sub'||q.kind==='folaf')?'SUB-BOSS':'FINAL BOSS';};

function genLevel(i,themeIdx){
  const R=rng(7331+i*1013),ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const R2=rng(4242+i*577),ri2=(a,b)=>a+Math.floor(R2()*(b-a+1));
  const wid=110+Math.round(i*7.5),m=[];for(let y=0;y<ROWS;y++)m.push(new Array(wid).fill(' '));
  const spawns=[],types=['E'];if(i>=2)types.push('R');if(i>=4)types.push('J');if(i>=6)types.push('E','R');
  const lava=THEMES[themeIdx].lava,diff=i/19;
  const col=(cx,ch)=>{if(cx<wid)for(let y=ch;y<ROWS;y++)m[y][cx]='#';};
  const set=(cx,cy,c)=>{if(cx>=0&&cx<wid&&cy>=0&&cy<ROWS)m[cy][cx]=c;};
  const enemy=(cx,cy)=>{if(cx>=14)spawns.push({type:types[ri(0,types.length-1)],tx:cx,ty:cy});};
  const pit=cx=>{if(lava)set(cx,ROWS-1,'~');};
  let x=0,h=11,cp=false;
  for(;x<10;x++)col(x,h);
  set(9,h-1,'W');
  const bat=(cx,cy)=>{if(cx>=14&&cy>=1)spawns.push({type:'B',tx:cx,ty:cy});};
  while(x<wid-16){
    if(!cp&&x>wid*0.5){for(let k=0;k<5;k++)col(x+k,h);set(x+2,h-1,'K');set(x+4,h-1,'W');cp=true;x+=5;continue;}
    const r=R();
    if(r<0.28){ // flat run
      const len=ri(5,10);for(let k=0;k<len;k++)col(x+k,h);
      if(R()<0.5+diff*0.4)enemy(x+ri(2,len-2),h-1);
      if(len>=8&&R()<diff*0.6)enemy(x+len-2,h-1);
      const loo=len>=6&&R()<0.35;if(loo)set(x+1,h-1,'W');
      if(R()<0.22+diff*0.33)bat(x+ri(2,len-2),h-5);
      if(R()<0.45){for(let k=1;k<len-1;k++)if(R()<0.6)set(x+k,h-3,'o');}
      else if(!loo&&R()<0.45){const px=x+ri(1,len-4);for(let k=0;k<3;k++)set(px+k,h-3,'=');set(px+1,h-4,R()<0.25?'h':'o');}
      else if(R2()<0.9)set(x+ri2(2,len-3),h-3,'N');
      x+=len;
    }else if(r<0.48){ // gap
      const g=Math.min(4,ri(2,2+Math.round(diff*2)));for(let k=0;k<g;k++)pit(x+k);
      if(R()<0.6)set(x+Math.floor(g/2),h-3,'o');
      if(i>=2&&R()<0.25+diff*0.3)bat(x+Math.floor(g/2),h-4);
      x+=g;const nh=clamp(h+ri(-1,1),8,12);for(let k=0;k<3;k++)col(x+k,nh);h=nh;x+=3;
    }else if(r<0.6){ // step
      const nh=clamp(h+ri(-2,2),7,12),len=ri(3,6);for(let k=0;k<len;k++)col(x+k,nh);h=nh;x+=len;
    }else if(r<0.72){ // floating platform over wide gap
      const g=Math.min(9,ri(6,7+Math.round(diff))),a=Math.floor((g-3)/2);
      for(let k=0;k<g;k++)pit(x+k);
      for(let k=0;k<3;k++){set(x+a+k,h-2,'=');set(x+a+k,h-4,'o');}
      if(i>=5&&R()<0.5)spawns.push({type:'R',tx:x+a+1,ty:h-3});
      x+=g;for(let k=0;k<3;k++)col(x+k,h);x+=3;
    }else if(r<0.84){ // cheese graters
      const len=ri(6,9);for(let k=0;k<len;k++)col(x+k,h);
      const n=Math.min(3,ri(1,1+Math.round(diff*1.4)));for(let k=0;k<n;k++)set(x+2+k,h-1,'^');
      set(x+2,h-4,'o');x+=len;
    }else{ // pipe
      const len=6;for(let k=0;k<len;k++)col(x+k,h);
      const ph=ri(2,3);for(let y=h-ph;y<h;y++){set(x+2,y,'P');set(x+3,y,'P');}
      set(x+2,h-ph-1,'o');set(x+3,h-ph-1,'o');
      if(R()<0.5+diff*0.3)enemy(x+5,h-1);
      x+=len;
    }
  }
  while(x<wid){col(x,h);x++;}
  set(wid-12,h-1,'W');
  if(spawns.filter(q=>q.type==='B').length<2){bat(Math.floor(wid*0.3),4);bat(Math.floor(wid*0.7),4);}
  // keep power-up spots (toilets + sinks) spread out from start to end
  {const GAP=45,spots=[];for(let cx=0;cx<wid;cx++)for(let cy=0;cy<ROWS;cy++)if(m[cy][cx]==='W'||m[cy][cx]==='N')spots.push({x:cx,y:cy,c:m[cy][cx]});
   const keep=[];let last=-999;
   for(const sp of spots){if(sp.x-last<GAP)continue;const prev=keep[keep.length-1];
     if(prev&&sp.c===prev.c){const alt=spots.find(o=>o.x>=sp.x&&o.x<=sp.x+14&&o.c!==sp.c);if(alt){keep.push(alt);last=alt.x;continue;}}
     keep.push(sp);last=sp.x;}
   if(!keep.some(k=>k.c==='N')){
     const ok=k=>k.x>=25&&keep.every(o=>Math.abs(o.x-k.x)>=GAP*0.7);
     const sinks=spots.filter(k=>k.c==='N'&&ok(k));
     if(sinks.length)keep.push(sinks.reduce((a,b)=>Math.abs(b.x-wid/2)<Math.abs(a.x-wid/2)?b:a));
     else{const ts=keep.filter(k=>k.c==='W'&&k.x>12&&k.y>=2&&m[k.y-2][k.x]===' '&&m[k.y-1][k.x]!=='#');
       if(ts.length){const t=ts.reduce((a,b)=>Math.abs(b.x-wid/2)<Math.abs(a.x-wid/2)?b:a);
         m[t.y][t.x]=' ';keep.splice(keep.indexOf(t),1);const sk={x:t.x,y:t.y-2,c:'N'};m[sk.y][sk.x]='N';keep.push(sk);spots.push(sk);}}}
   for(const sp of spots)if(!keep.includes(sp))m[sp.y][sp.x]=' ';}
  const gx=wid-7;set(gx,h-1,'F');
  return{h:ROWS,m,w:wid,spawns,start:{x:2*T,y:11*T-30},goal:{x:gx*T,y:(h-3)*T,w:T,h:3*T,top:h}};
}
function foobaLevel(){
  const wid=25,m=[];for(let y=0;y<ROWS;y++)m.push(new Array(wid).fill(' '));
  for(let x=0;x<wid;x++){m[13][x]='#';m[14][x]='#';}
  for(let y=0;y<ROWS;y++){m[y][0]='#';m[y][24]='#';}
  for(const k of [1,2,3,21,22,23])m[12][k]='=';
  m[11][2]='W';m[11][22]='W';
  return{m,w:wid,spawns:[],start:{x:5*T,y:13*T-30},goal:null,h:ROWS};
}
function folafLevel(){
  const wid=25,m=[];for(let y=0;y<ROWS;y++)m.push(new Array(wid).fill(' '));
  for(let x=0;x<wid;x++){m[13][x]='#';m[14][x]='#';}
  for(let y=0;y<ROWS;y++){m[y][0]='#';m[y][24]='#';}
  for(const k of [1,2,3,21,22,23])m[12][k]='=';
  m[11][1]='W';m[11][23]='W';
  return{m,w:wid,h:ROWS,spawns:[],start:{x:5*T,y:13*T-30},goal:null};
}
function bossLevel(){
  const wid=40,m=[];for(let y=0;y<ROWS;y++)m.push(new Array(wid).fill(' '));
  for(let x=0;x<wid;x++){m[13][x]='#';m[14][x]='#';}
  for(let y=0;y<ROWS;y++){m[y][0]='#';m[y][wid-1]='#';}
  for(const a of [4,18,32])for(let k=a;k<a+4;k++)m[10][k]='=';
  m[9][5]='W';m[9][34]='W';m[9][19]='h';
  return{m,w:wid,spawns:[],start:{x:3*T,y:13*T-30},goal:null,h:ROWS};
}

/* ---------- world state ---------- */
let camY=0;
let state='title',stateT=0,F=0,levelIdx=0,lvl=null,camX=0,lives=5,vials=0,score=0,shake=0,playFrames=0;
let items=[],shots=[],usedToilets=[];
let enemies=[],parts=[],projs=[],boss=null,checkpoint=null,banner=null;
let saved=0;try{saved=+localStorage.getItem('rustyCheeseLevel')||0;}catch(e){}
let beaten=false;try{beaten=localStorage.getItem('christmasyBeaten')==='1';}catch(e){}
let cheat=false;try{cheat=localStorage.getItem('christmasyCheat')==='1';}catch(e){}
let cheatMsg=0,custom=false;
let folafOn=false;try{folafOn=localStorage.getItem('christmasyFolaf')==='1';}catch(e){}
let skin='christmasy';try{if(folafOn&&localStorage.getItem('christmasySkin')==='folaf')skin='folaf';}catch(e){}
function setSkin(k){skin=k;try{localStorage.setItem('christmasySkin',k);}catch(e){}}
const SKINBTN={x:12,y:430,w:178,h:36};
function unlockCheat(){cheat=true;cheatMsg=200;try{localStorage.setItem('christmasyCheat','1');}catch(e){}SFX.power();shake=6;}
/* ---------- level builder data ---------- */
const ED_W=240,ED_H=27,ES=0.9,EH=432;
const TOOLS=['#','=','P','^','W','N','o','h','K','E','R','J','B','M','U','S','F','erase'];
const TOOLNAME={'N':'Sink (tap again: hidden)','Y':'HIDDEN toilet (secret!)','H':'HIDDEN sink (secret!)','M':'Boss: Mouse King','U':'Boss: Fooba Jr','#':'Ground','=':'Bricks','P':'Pipe','^':'Cheese grater','W':'Toilet (tap again: hidden)','o':'Antidote vial','h':'Heart','K':'Checkpoint','E':'Cheese person','R':'Rat','J':'Cheese hopper','B':'Flying rat','S':'Start (Christmasy)','F':'Goal valve','erase':'Eraser'};
const EDCHARS='#=P^WNYHohKERJBMUSF';
let edCamY=0,edName='',edM=null,edTheme=0,edTool='#',edCam=0,edDirty=false,clearArm=0,edMsg=null;
function blankCustom(){const m=[];for(let y=0;y<ED_H;y++)m.push(new Array(ED_W).fill(' '));
  for(let x=0;x<40;x++){m[ED_H-2][x]='#';m[ED_H-1][x]='#';}m[ED_H-3][2]='S';m[ED_H-3][36]='F';return m;}
const padRows=rows=>{const out=rows.map(r=>{const a=r.slice(0,ED_W);while(a.length<ED_W)a.push(' ');return a;});while(out.length<ED_H)out.unshift(new Array(ED_W).fill(' '));return out.slice(out.length-ED_H);};
function loadCustom(){
  try{const d=JSON.parse(localStorage.getItem('christmasyCustom')||'null');
    if(d&&Array.isArray(d.rows)&&d.rows.length>=1&&d.rows.length<=ED_H){
      edM=padRows(d.rows.map(r=>String(r).split('').map(c=>EDCHARS.includes(c)?c:' ')));
      edTheme=clamp(Math.floor(+d.theme)||0,0,THEMES.length-1);edName=String(d.name||'').slice(0,20);return;}}catch(e){}
  edM=blankCustom();
}
function saveCustom(){try{localStorage.setItem('christmasyCustom',JSON.stringify({rows:edM.map(r=>r.join('')),theme:edTheme,name:edName}));}catch(e){}}
/* share codes: the whole level packed into one line of text */
const CODE_PREFIX='CHRISTMASY-';
function encodeLevel(){
  let last=0;for(let x=0;x<ED_W;x++)for(let y=0;y<ED_H;y++)if(edM[y][x]!==' ')last=x;
  const w=last+1;let str='';for(let y=0;y<ED_H;y++)for(let x=0;x<w;x++)str+=edM[y][x]===' '?'.':edM[y][x];
  let out='',i=0;while(i<str.length){const c=str[i];let j=i;while(j<str.length&&str[j]===c)j++;out+=c+(j-i>1?(j-i):'');i=j;}
  const json=JSON.stringify({v:2,n:edName,t:edTheme,w,h:ED_H,d:out});
  return CODE_PREFIX+btoa(unescape(encodeURIComponent(json))).replace(/=+$/,'');
}
function decodeLevel(code){
  code=String(code||'').replace(/\s+/g,'');
  if(!code.toUpperCase().startsWith(CODE_PREFIX))throw new Error('That doesn\'t look like a Christmasy level code.');
  let b=code.slice(CODE_PREFIX.length);while(b.length%4)b+='=';
  let o;try{o=JSON.parse(decodeURIComponent(escape(atob(b))));}catch(e){throw new Error('That code is broken or incomplete. Try copying it again.');}
  const w=Math.floor(+o.w),hh=o&&o.v===1?15:Math.floor(+(o&&o.h));
  if(!o||!(o.v===1||o.v===2)||!(hh>=1&&hh<=ED_H)||!(w>=1&&w<=ED_W)||typeof o.d!=='string'||o.d.length>20000)throw new Error('That code is broken or incomplete.');
  const cells=[];const re=/([^0-9])(\d*)/g;let mm;
  while((mm=re.exec(o.d))){const c=mm[1]==='.'?' ':mm[1],n=mm[2]?+mm[2]:1;if(!(c===' '||EDCHARS.includes(c))||n>ED_H*ED_W)throw new Error('That code has things the builder doesn\'t know.');for(let k=0;k<n;k++)cells.push(c);if(cells.length>hh*w)break;}
  if(cells.length!==hh*w)throw new Error('That code is broken or incomplete.');
  const rows=[];for(let y=0;y<hh;y++){const row=new Array(ED_W).fill(' ');for(let x=0;x<w;x++)row[x]=cells[y*w+x];rows.push(row);}const m=padRows(rows);
  return{m,name:String(o.n||'').slice(0,20),theme:clamp(Math.floor(+o.t)||0,0,THEMES.length-1)};
}
const SLOT_COUNT=6;
function readSlots(){try{const a=JSON.parse(localStorage.getItem('christmasySlots')||'[]');return Array.isArray(a)?a:[];}catch(e){return[];}}
function writeSlots(a){try{localStorage.setItem('christmasySlots',JSON.stringify(a));return true;}catch(e){return false;}}
function customToLevel(){
  let last=0;for(let x=0;x<ED_W;x++)for(let y=0;y<ED_H;y++)if(edM[y][x]!==' ')last=x;
  const w=Math.max(25,Math.min(ED_W,last+6)),m=[],spawns=[];let start=null,goal=null,bossSpawn=null;
  for(let y=0;y<ED_H;y++){m.push(new Array(w).fill(' '));
    for(let x=0;x<w;x++){const c=edM[y][x];
      if('ERJB'.includes(c))spawns.push({type:c,tx:x,ty:y});
      else if(c==='M'||c==='U'){if(!bossSpawn)bossSpawn={kind:c,tx:x,ty:y};}
      else if(c==='S')start={x:x*T+6,y:(y+1)*T-30};
      else if(c==='F')goal={x:x*T,y:(y-2)*T,w:T,h:3*T};
      else m[y][x]=c;}}
  return{m,w,h:ED_H,spawns,bossSpawn,start:start||{x:2*T,y:2*T},goal};
}
function playCustom(){
  if(!edM.some(r=>r.includes('F')||r.includes('M')||r.includes('U'))){edMsg={s:'Place a GOAL valve or a BOSS first!',t:120};SFX.hurt();return;}
  saveCustom();custom=true;lives=5;vials=0;score=0;playFrames=0;checkpoint=null;loadLevel(edTheme,false);go('intro');
}
function openBuilder(){if(!edM){loadCustom();edCamY=ED_H*T-EH/ES;}custom=false;edCam=clamp(edCam,0,ED_W*T-W/ES);go('build');}
const EB={save:{x:420,y:3,w:130,h:24},up:{x:716,y:338,w:38,h:38},left:{x:674,y:384,w:38,h:38},down:{x:716,y:384,w:38,h:38},right:{x:758,y:384,w:38,h:38},play:{x:654,y:EH+6,w:70,h:38},exit:{x:728,y:EH+6,w:68,h:38},
  theme:{x:556,y:3,w:116,h:24},clear:{x:678,y:3,w:116,h:24}};
const toolRect=i=>({x:4+i*35.5,y:EH+6,w:33,h:38});
const inPtr=b=>ptr.x>=b.x&&ptr.x<=b.x+b.w&&ptr.y>=b.y&&ptr.y<=b.y+b.h;
function titleBtns(){
  const sel=beaten||cheat;
  if(cheat)return{sel:{x:178,y:306,w:210,h:40},build:{x:412,y:306,w:210,h:40}};
  return{sel:sel?SELBTN:null,build:null};
}
const EDITBTN={x:290,y:292,w:220,h:38};
const CREDBTN={x:672,y:430,w:116,h:36};
let selIdx=0;
const SEL={cols:8,w:86,h:58,gap:6,x0:28,y0:80};
const selRect=i=>({x:SEL.x0+(i%SEL.cols)*(SEL.w+SEL.gap),y:SEL.y0+Math.floor(i/SEL.cols)*(SEL.h+SEL.gap),w:SEL.w,h:SEL.h});
const inBox=(b)=>clickX>=b.x&&clickX<=b.x+b.w&&clickY>=b.y&&clickY<=b.y+b.h;
const SELBTN={x:290,y:306,w:220,h:40},BACKBTN={x:16,y:16,w:100,h:40},CONTBTN={x:260,y:254,w:280,h:40},WINSEL={x:290,y:420,w:220,h:40};
const P={x:0,y:0,w:20,h:30,vx:0,vy:0,face:1,onGround:false,coyote:0,buf:0,hp:3,inv:0,anim:0,prevBottom:0,hitWall:false,power:null,powerT:0,powerMax:1,shootCd:0,sq:0,idleT:0};

const LH=()=>(lvl&&lvl.h)||ROWS;
function tileAt(tx,ty){if(!lvl||ty<0||ty>=LH()||tx<0||tx>=lvl.w)return' ';return lvl.m[ty][tx];}
function solidAt(tx,ty){if(tx<0||tx>=lvl.w)return true;if(ty<0||ty>=LH())return false;const c=lvl.m[ty][tx];return c==='#'||c==='='||c==='P'||c==='W'||c==='w'||c==='N'||c==='n';}
function moveBody(b){
  b.hitWall=false;b.x+=b.vx;
  let top=Math.floor(b.y/T),bot=Math.floor((b.y+b.h-1)/T);
  if(b.vx>0){const tx=Math.floor((b.x+b.w-1)/T);for(let ty=top;ty<=bot;ty++)if(solidAt(tx,ty)){b.x=tx*T-b.w;b.vx=0;b.hitWall=true;break;}}
  else if(b.vx<0){const tx=Math.floor(b.x/T);for(let ty=top;ty<=bot;ty++)if(solidAt(tx,ty)){b.x=(tx+1)*T;b.vx=0;b.hitWall=true;break;}}
  b.y+=b.vy;b.onGround=false;
  const l=Math.floor(b.x/T),r=Math.floor((b.x+b.w-1)/T);
  // use the exact bottom edge (not -1) so a body resting on the ground touches it every frame;
  // with -1, gravity's small 0.6px nudge missed the ground every other frame and onGround flickered.
  if(b.vy>0){const ty=Math.floor((b.y+b.h)/T);for(let tx=l;tx<=r;tx++)if(solidAt(tx,ty)&&ty>=0){b.y=ty*T-b.h;b.vy=0;b.onGround=true;break;}}
  else if(b.vy<0){const ty=Math.floor(b.y/T);for(let tx=l;tx<=r;tx++)if(solidAt(tx,ty)&&ty>=0){b.y=(ty+1)*T;b.vy=0;break;}}
}
function makeEnemy(type,tx,ty){
  const e={type,x:tx*T+4,y:0,w:24,h:28,vx:0,vy:0,alive:true,t:Math.random()*100,dir:-1,onGround:false,jt:0};
  if(type==='R'){e.w=26;e.h=16;}if(type==='J'){e.w=28;e.h=24;}if(type==='B'){e.w=26;e.h=18;}
  e.y=(ty+1)*T-e.h;return e;
}
const stg=()=>STAGES[levelIdx];
const curTheme=()=>custom?THEMES[edTheme]:THEMES[stg().theme];
const lvlD=()=>custom?8:(stg().kind==='level'?stg().n-1:20);
function makeFooba(){return{kind:'fooba',x:520,y:-300,w:80,h:120,vx:0,vy:0,hp:8,max:8,state:'drop',t:0,inv:0,face:-1,onGround:false,spawnT:0,hitWall:false};}
function makeFolaf(){return{kind:'folaf',hero:false,x:540,y:-300,w:64,h:100,vx:0,vy:0,hp:8,max:8,state:'drop',t:0,inv:0,face:-1,onGround:false,spawnT:0,hitWall:false,bounces:0,rot:0};}
function makeBoss(){return{kind:'king',guard:0,x:20*T-55,y:-260,w:110,h:100,vx:0,vy:0,hp:8,max:8,state:'drop',t:0,inv:0,face:-1,onGround:false,spawnT:0,hitWall:false};}

function loadLevel(i,keepCp){
  levelIdx=i;const q=STAGES[i];lvl=custom?customToLevel():(q.kind==='level'?genLevel(q.n-1,q.theme):q.kind==='sub'?foobaLevel():q.kind==='folaf'?folafLevel():bossLevel());
  enemies=lvl.spawns.map(s=>makeEnemy(s.type,s.tx,s.ty));{const th=custom?THEMES[edTheme]:THEMES[STAGES[i].theme];enemies.forEach(e=>e.v=variantFor(th,e));}parts=[];projs=[];banner=null;items=[];shots=[];usedToilets=[];
  if(!keepCp)checkpoint=null;
  const sp=checkpoint||lvl.start;
  Object.assign(P,{knock:0,x:sp.x,y:sp.y,vx:0,vy:0,hp:3,inv:60,face:1,buf:0,coyote:0,power:null,powerT:0,shootCd:0,sq:0,idleT:0});
  boss=custom?(lvl.bossSpawn?makeCustomBoss(lvl.bossSpawn):null):q.kind==='boss'?makeBoss():q.kind==='sub'?makeFooba():q.kind==='folaf'?makeFolaf():null;
  camX=clamp(P.x-W*0.4,0,lvl.w*T-W);camY=clamp(P.y-H*0.55,0,Math.max(0,LH()*T-H));
}
function newGame(i,withCut){custom=false;lives=5;vials=0;score=0;playFrames=0;checkpoint=null;loadLevel(i,false);
  if(withCut)startCut('intro',()=>go('intro'));else go('intro');}
function go(s){state=s;stateT=0;}
function floatText(s,x,y,c='#fff'){parts.push({k:'text',s,x,y,vx:0,vy:-0.8,life:70,c});}
function dust(x,y,n=2,dir=0){for(let i=0;i<n;i++)parts.push({k:'dust',x:x+(Math.random()-.5)*6,y:y-3,vx:dir*0.6+(Math.random()-.5)*1.2,vy:-Math.random()*0.6,life:22});}
function sparks(x,y,c,n=8){for(let i=0;i<n;i++)parts.push({k:'spark',x,y,vx:(Math.random()-.5)*5,vy:-Math.random()*5,g:0.25,life:30+Math.random()*20,c});}

function hurt(){
  if(P.inv>0||state!=='play'||P.power==='bubble')return;
  P.hp--;P.inv=90;shake=8;SFX.hurt();
  if(P.hp<=0)killPlayer();else{P.vy=-6;P.vx=-P.face*4;}
}
function killPlayer(){
  if(state!=='play')return;
  lives--;SFX.die();P.vy=0;P.vx=0;P.inv=0;shake=10;go('dead');
}
const hi2=t=>760+(t%3)*60;
// On a phone or tablet there's no X key, so tell them to tap the 🪠 button instead.
const isTouch=()=>document.body.classList.contains('touch')||matchMedia('(pointer:coarse)').matches;
function givePower(k){P.power=k;P.powerT=P.powerMax=POWERS[k].t;SFX.power();
  const hint=k==='plunger'&&isTouch()?'Tap 🪠 to throw plungers':POWERS[k].hint;
  banner={s:POWERS[k].name,t:90,sub:hint};}
let sinkBump=null;
function secretFx(tx,ty){floatText('SECRET!',tx*T-8,ty*T-50,'#ffd43b');[784,988,1175,1568].forEach((f,i)=>setTimeout(()=>snd(f,0.09,'triangle'),i*70));for(let i=0;i<10;i++){const an=i*0.63;parts.push({k:'spark',x:tx*T+16+Math.cos(an)*14,y:ty*T+16+Math.sin(an)*14,vx:Math.cos(an)*2,vy:Math.sin(an)*2,g:0,life:26,c:'#ffd43b'});}}
function bumpSink(tx,ty){
  lvl.m[ty][tx]='n';usedToilets.push({tx,ty,t:0,c:'N'});sinkBump={tx,ty,t:12};
  snd(620,0.12,'sine',1200,0.07);setTimeout(()=>snd(900,0.18,'sine',400,0.05),90);
  const kinds=['plunger','bubble','spring'];
  items.push({kind:kinds[Math.floor(Math.random()*3)],x:tx*T+5,y:ty*T-24,w:22,h:22,vx:0,vy:-6,t:0});
  floatText('SPLASH!',tx*T+16,ty*T-30,'#7fd3ff');
  for(let i=0;i<12;i++)parts.push({k:'spark',x:tx*T+16,y:ty*T+6,vx:(Math.random()-.5)*5,vy:-Math.random()*5-1,g:0.25,life:30,c:i%2?'#7fd3ff':'#e0f8ff'});
}
function flush(tx,ty){
  lvl.m[ty][tx]='w';usedToilets.push({tx,ty,t:0,c:'W'});SFX.flush();P.vy=kJumpHeld()?-11:-9;
  const kinds=['plunger','bubble','spring'];
  items.push({kind:kinds[Math.floor(Math.random()*3)],x:tx*T+5,y:ty*T-24,w:22,h:22,vx:0,vy:-7,t:0});
  floatText('FLUSH!',tx*T+16,ty*T-34,'#7fd3ff');sparks(tx*T+16,ty*T,'#9be7ff',12);
}
function defeatEnemy(e){
  e.alive=false;score+=100;SFX.stomp();
  if(e.v==='fooba')for(let i=0;i<8;i++)parts.push({k:'scrap',x:e.x+e.w/2,y:e.y+e.h/2,vx:(Math.random()-.5)*6,vy:-Math.random()*5-1,g:0.3,life:40,rot:Math.random()*6});
  if(e.type==='R'||e.type==='B'){parts.push({k:'poof',x:e.x+e.w/2,y:e.y+e.h/2,life:25});floatText('+100',e.x,e.y-10);}
  else{parts.push({k:'cured',x:e.x,y:e.y+e.h-30,vx:P.x<e.x?1.3:-1.3,vy:0,life:110,shirt:['#3a86ff','#e63946','#8338ec','#06d6a0'][Math.floor(e.t)%4]});
    floatText('CURED! +100',e.x-10,e.y-14,'#7dffa8');sparks(e.x+12,e.y+10,'#fff6a8',10);}
}
function damageBoss(label){
  const b=boss;b.hp--;b.inv=50;shake=12;SFX.stomp();SFX.squeak();score+=500;floatText(label||'BONK!',b.x+b.w/2-30,b.y-30,'#ffd43b');
  if(b.kind==='fooba'&&b.hp<=b.max/2){setFoobaH(b,120);b.state='explode';b.t=0;b.vx=0;b.inv=9999;projs=[];banner={s:'UH OH...',t:60};return;}
  if(b.kind==='folaf'&&b.hp===Math.floor(b.max/2)&&!b.hero){setBossH(b,100);b.state='powerup';b.t=0;b.vx=0;b.inv=9999;projs=[];return;}
  if(b.hp===Math.floor(b.max/2))banner={s:b.kind==='sr'?'FOOBA SR IS FURIOUS!':b.kind==='folaf'?'FOLAF IS FURIOUS!':'THE MOUSE KING IS FURIOUS!',t:100};
  if(b.hp<=0){b.state='dead';b.t=0;if(b.kind==='sr')setFoobaH(b,180);if(b.kind==='folaf')setBossH(b,100);projs=[];shots=[];enemies.forEach(e=>e.alive=false);score+=b.kind==='sr'?4000:5000;}
}
function levelClear(){
  SFX.win();score+=1000;go('clear');
  if(custom)return;
  saved=Math.max(saved,Math.min(levelIdx+1,BOSS_IDX));try{localStorage.setItem('rustyCheeseLevel',saved);}catch(e){}
}

/* ---------- update ---------- */
function update(){
  F++;stateT++;if(shake>0)shake--;
  if(pressed.KeyP){if(state==='play'){go('paused');return;}if(state==='paused'){state='play';return;}}
  switch(state){
    case'title':{
      if(cheatMsg>0)cheatMsg--;
      const tb=titleBtns();
      if(!codeBox.hidden)break;
      if(bearHop>0)bearHop--;
      if(pressed.Click&&inBox(BEARBOX))break;
      if(pressed.Click&&inBox(CREDBTN)){go('credits');break;}
      if(folafOn&&(pressed.KeyQ||(pressed.Click&&inBox(SKINBTN)))){setSkin(skin==='folaf'?'christmasy':'folaf');snd(skin==='folaf'?880:660,0.12,'square');break;}
      if(tb.build&&(pressed.KeyB||(pressed.Click&&inBox(tb.build)))){openBuilder();break;}
      if(tb.sel&&(pressed.KeyL||(pressed.Click&&inBox(tb.sel)))){go('select');break;}
      if(saved>0&&(pressed.KeyC||(pressed.Click&&inBox(CONTBTN)))){newGame(saved);break;}
      if(codeProg>0&&pressed.Space)break; // typing the secret code
      if(kOK())newGame(0,true);break;}
    case'build':updateBuilder();break;
    case'cut':updateCut();break;
    case'credits':if(stateT>15&&(pressed.Escape||kOK()))go('title');break;
    case'select':{
      const n=STAGES.length;
      if(pressed.ArrowRight||pressed.KeyD||pressed.TRight)selIdx=(selIdx+1)%n;
      if(pressed.ArrowLeft||pressed.KeyA||pressed.TLeft)selIdx=(selIdx+n-1)%n;
      if(pressed.ArrowDown||pressed.KeyS||pressed.TDown)selIdx=Math.min(n-1,selIdx+SEL.cols);
      if(pressed.ArrowUp||pressed.KeyW||pressed.TUp)selIdx=Math.max(0,selIdx-SEL.cols);
      if(pressed.Escape||pressed.Backspace||(pressed.Click&&inBox(BACKBTN))){go('title');break;}
      if(pressed.Click){for(let i=0;i<n;i++)if(inBox(selRect(i))){selIdx=i;newGame(i);break;}break;}
      if(pressed.Enter||pressed.Space||pressed.TJump)newGame(selIdx);
      break;}
    case'intro':updateParts();if(stateT>120||(stateT>25&&kOK()))go('play');break;
    case'play':if(custom&&(pressed.Escape||pressed.KeyB)){openBuilder();break;}updatePlay();break;
    case'paused':if(custom&&(pressed.KeyB||pressed.Escape||(pressed.Click&&inBox(EDITBTN)))){openBuilder();break;}
      if(stateT>10&&(pressed.Click||pressed.TJump||pressed.Space))state='play';break;
    case'dead':updateParts();
      if(stateT===24){P.vy=-11;parts.push({k:'cap',x:P.x+10,y:P.y-6,vx:-P.face*2.2,vy:-8,g:0.4,life:140,rot:0});}
      if(stateT>=24){P.vy+=0.5;P.y+=P.vy;}
      if(stateT>115){if(lives<0)go('over');else{loadLevel(levelIdx,true);go('play');}}break;
    case'clear':updateParts();if(stateT>140){if(custom)openBuilder();else{loadLevel(levelIdx+1,false);go('intro');}}break;
    case'over':if(stateT>40&&kOK()){lives=5;checkpoint=null;loadLevel(levelIdx,false);go('intro');}break;
    case'win':updateParts();if(F%3===0)parts.push({k:'conf',x:Math.random()*W,y:-10,vx:(Math.random()-.5)*2,vy:2+Math.random()*2,life:260,c:['#ffc93c','#e8762c','#2a9d8f','#e63946','#fff'][F%5],rot:0});
      if(stateT>90&&(pressed.KeyL||(pressed.Click&&inBox(WINSEL)))){go('select');break;}
      if(stateT>90&&kOK())go('title');break;
  }
}
function updateBuilder(){
  if(edMsg&&--edMsg.t<=0)edMsg=null;
  if(!saveBox.hidden)return;
  const sp=10;
  if(keys.ArrowLeft||keys.KeyA)edCam-=sp;if(keys.ArrowRight||keys.KeyD)edCam+=sp;
  if(keys.ArrowUp||keys.KeyW)edCamY-=sp;if(keys.ArrowDown||keys.KeyS)edCamY+=sp;
  if(ptr.down&&inPtr(EB.left))edCam-=sp;if(ptr.down&&inPtr(EB.right))edCam+=sp;
  if(ptr.down&&inPtr(EB.up))edCamY-=sp;if(ptr.down&&inPtr(EB.down))edCamY+=sp;
  edCam=clamp(edCam,0,ED_W*T-W/ES);edCamY=clamp(edCamY,0,ED_H*T-EH/ES);
  if(clearArm>0)clearArm--;
  if(pressed.Escape){saveCustom();go('title');return;}
  if(pressed.Enter){playCustom();return;}
  for(let i=0;i<9;i++)if(pressed['Digit'+(i+1)])edTool=TOOLS[i];
  if(pressed.Click){
    let hit=false;
    TOOLS.forEach((t,i)=>{if(inBox(toolRect(i))){hit=true;
      const hid={W:'Y',N:'H'}[t];
      if(hid&&edTool===t){edTool=hid;edMsg={s:t==='W'?'Hidden toilet: appears when someone lands on it':'Hidden sink: appears when someone jumps into it',t:110};}
      else if(hid&&edTool===hid){edTool=t;edMsg={s:t==='W'?'Normal toilet':'Normal sink',t:50};}
      else edTool=t;}});
    if(inBox(EB.play)){playCustom();return;}
    if(inBox(EB.exit)){saveCustom();go('title');return;}
    if(inBox(EB.save)){openSaveBox();return;}
    if(inBox(EB.theme)){hit=true;edTheme=(edTheme+1)%THEMES.length;saveCustom();edMsg={s:THEMES[edTheme].name,t:50};}
    if(inBox(EB.clear)){hit=true;if(clearArm>0){edCamY=ED_H*T-EH/ES;edM=blankCustom();saveCustom();clearArm=0;edMsg={s:'Level cleared',t:60};}else clearArm=150;}
    if(inBox(EB.left)||inBox(EB.right)||inBox(EB.up)||inBox(EB.down))hit=true;
    ptr.paint=!hit&&clickY>30&&clickY<EH;
  }
  const paintAt=(x,y)=>{
    if(y<=30||y>=EH)return;
    if([EB.up,EB.down,EB.left,EB.right].some(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h))return;
    const gx=Math.floor((x/ES+edCam)/T),gy=Math.floor((y/ES+edCamY)/T);
    if(gx<0||gx>=ED_W||gy<0||gy>=ED_H)return;
    const c=(edTool==='erase'||ptr.btn===2)?' ':edTool;
    if(edM[gy][gx]===c)return;
    if(c==='S'||c==='F')for(const row of edM)for(let i=0;i<ED_W;i++)if(row[i]===c)row[i]=' ';
    if(c==='M'||c==='U'){for(const row of edM)for(let i=0;i<ED_W;i++)if(row[i]==='M'||row[i]==='U')row[i]=' ';edMsg={s:'One boss per level',t:45};}
    edM[gy][gx]=c;edDirty=true;snd(c===' '?500:1100,0.03,'square',null,0.03);
  };
  if(pressed.Click&&ptr.paint){paintAt(clickX,clickY);if(!ptr.down&&edDirty){saveCustom();edDirty=false;}}
  if(ptr.down&&ptr.paint)paintAt(ptr.x,ptr.y);
}
function updatePlay(){
  playFrames++;
  P.prevBottom=P.y+P.h;
  const L=kLeft(),Rt=kRight(),fast=skin==='folaf'?1.5:1,acc=(P.onGround?0.7:0.45)*fast,max=4.3*fast;
  if(P.knock>0){P.knock--;P.vx*=0.985;}
  else{
  const onIce=lvl.ice&&P.onGround,accI=onIce?acc*0.35:acc;
  if(L&&!Rt){P.vx-=accI;P.face=-1;}else if(Rt&&!L){P.vx+=accI;P.face=1;}
  else{P.vx*=onIce?0.975:P.onGround?0.75:0.95;if(Math.abs(P.vx)<0.1)P.vx=0;}
  if(onIce&&Math.abs(P.vx)>2.5&&F%5===0)parts.push({k:'spark',x:P.x+10,y:P.y+P.h-1,vx:-P.vx*0.2,vy:-0.4,g:0,life:14,c:'#ffffff'});
  P.vx=clamp(P.vx,-max-2,max+2);if(Math.abs(P.vx)>max&&(L||Rt))P.vx*=0.9;}
  if(kJump())P.buf=8;else if(P.buf>0)P.buf--;
  P.coyote=P.onGround?6:P.coyote-1;
  if(P.buf>0&&P.coyote>0){const boost=!custom&&stg().kind==='sub';P.vy=P.power==='spring'?(boost?-16:-15):(boost?-13.8:-12.2);P.buf=0;P.coyote=0;P.onGround=false;SFX.jump();P.sq=-0.25;dust(P.x+10,P.y+P.h,3);}
  if(!kJumpHeld()&&P.vy<-4)P.vy=-4;
  P.vy=Math.min(P.vy+0.6,13);
  {const cols=[Math.floor((P.x+P.w/2)/T),Math.floor(P.x/T),Math.floor((P.x+P.w-1)/T)];
   if(P.vy<0){const row=Math.floor((P.y+P.vy)/T);
     if(row<Math.floor(P.y/T))for(const tx of cols)if(tileAt(tx,row)==='H'){lvl.m[row][tx]='N';P.y=(row+1)*T;P.vy=0;bumpSink(tx,row);secretFx(tx,row);break;}}
   else if(P.vy>0){const feet=P.y+P.h,row=Math.floor((feet+P.vy)/T);
     if(row>Math.floor((feet-1)/T))for(const tx of cols)if(tileAt(tx,row)==='Y'){lvl.m[row][tx]='W';secretFx(tx,row);break;}}}
  const vyBefore=P.vy;
  moveBody(P);
  if(vyBefore<0&&P.vy===0){const ty=Math.floor((P.y-1)/T),cx=Math.floor((P.x+P.w/2)/T);
    const order=[cx,Math.floor(P.x/T),Math.floor((P.x+P.w-1)/T)];for(const tx of order)if(tileAt(tx,ty)==='N'){bumpSink(tx,ty);break;}}
  if(sinkBump&&--sinkBump.t<=0)sinkBump=null;
  if(P.onGround&&vyBefore>4){P.sq=Math.min(0.32,vyBefore*0.028);dust(P.x+4,P.y+P.h,2,-1);dust(P.x+16,P.y+P.h,2,1);}
  P.sq*=0.8;if(Math.abs(P.sq)<0.01)P.sq=0;
  P.walking=P.onGround&&(!!L!==!!Rt);
  if(P.onGround&&!P.walking&&Math.abs(P.vx)<0.3)P.idleT++;else P.idleT=0;
  if(P.onGround&&Math.abs(P.vx)>3.5&&F%16===0)dust(P.x+10-P.face*8,P.y+P.h,1,-P.face);
  if(P.onGround&&((L&&P.vx>2)||(Rt&&P.vx<-2))&&F%3===0)dust(P.x+10,P.y+P.h,1,Math.sign(P.vx));
  if(P.onGround&&vyBefore>1){const ty=Math.floor((P.y+P.h+1)/T);
    for(let tx=Math.floor(P.x/T);tx<=Math.floor((P.x+P.w-1)/T);tx++)if(tileAt(tx,ty)==='W'){flush(tx,ty);break;}}
  if(P.power==='bubble'){const gap=P.powerT<120?18:36,ph=P.powerT%gap;
    if(ph===0){const hi=Math.floor(P.powerT/gap)%2;snd(hi?520:380,0.16,'sine',hi?900:700,0.05);}
    if(ph===6)snd(hi2(P.powerT),0.08,'sine',null,0.025);}
  if(P.power){P.powerT--;if(P.powerT<=0){P.power=null;floatText('power-up ended',P.x-20,P.y-10,'#ccc');}}
  if(P.shootCd>0)P.shootCd--;
  if(P.power==='plunger'&&kShoot()&&P.shootCd===0&&shots.length<3){
    shots.push({x:P.x+(P.face>0?P.w:-14),y:P.y+10,w:14,h:10,vx:P.face*7+P.vx*0.5,vy:-2,life:70,rot:0,face:P.face});P.shootCd=16;SFX.throw();}
  P.anim+=P.walking?Math.max(Math.abs(P.vx),2.5)*0.03:(P.onGround?Math.abs(P.vx)*0.03:0);
  if(P.inv>0)P.inv--;

  // tiles
  const x0=Math.floor(P.x/T),x1=Math.floor((P.x+P.w-1)/T),y0=Math.floor(P.y/T),y1=Math.floor((P.y+P.h-1)/T);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){
    const c=tileAt(tx,ty);
    if(c==='o'){lvl.m[ty][tx]=' ';vials++;score+=50;SFX.vial();sparks(tx*T+16,ty*T+16,'#7dffa8',6);
      if(vials%50===0){lives++;floatText('1-UP!',P.x,P.y-10,'#7dffa8');}}
    else if(c==='h'){lvl.m[ty][tx]=' ';P.hp=Math.min(3,P.hp+1);SFX.vial();floatText('+♥',P.x,P.y-10,'#ff6b81');}
    else if(c==='K'&&(!checkpoint||checkpoint.tx!==tx)){checkpoint={tx,x:tx*T+6,y:(ty+1)*T-P.h};SFX.check();floatText('CHECKPOINT!',tx*T,ty*T-20,'#7dffa8');}
    else if(c==='^'&&P.y+P.h>ty*T+18)hurt();
  }
  if(state!=='play')return;
  if(P.y>LH()*T+40){killPlayer();return;}
  const fx=Math.floor((P.x+P.w/2)/T);
  if(tileAt(fx,LH()-1)==='~'&&P.y+P.h>(LH()-2)*T+14){sparks(P.x+10,(LH()-2)*T+14,'#ffc93c',14);killPlayer();return;}

  for(const e of enemies)updateEnemy(e);
  enemies=enemies.filter(e=>e.alive);
  if(boss)updateBoss();
  updateProjs();updateItems();
  enemies=enemies.filter(e=>e.alive);
  if(boss){for(const u of usedToilets)if(++u.t>900){lvl.m[u.ty][u.tx]=u.c||'W';u.done=true;}usedToilets=usedToilets.filter(u=>!u.done);}
  updateParts();
  if(lvl.goal&&state==='play'&&overlap(P,lvl.goal)){if(boss){if(F%50===0)floatText('Beat the boss first!',P.x-40,P.y-24,'#ff9b8a');}else levelClear();}
  const target=clamp(P.x-W*0.4,0,lvl.w*T-W);camX+=(target-camX)*0.15;
  const tY=clamp(P.y-H*0.55,0,Math.max(0,LH()*T-H));camY+=(tY-camY)*0.12;
}
function updateEnemy(e){
  if(e.x<camX-300||e.x>camX+W+300)return;
  e.t++;
  const vm=VSPD[e.v]||1,sp=((e.type==='R'?1.7:0.75)+lvlD()*0.035)*vm;
  if(e.v==='fire'&&F%14===0)parts.push({k:'spark',x:e.x+e.w/2,y:e.y+4,vx:(Math.random()-.5),vy:-1-Math.random(),g:0.02,life:22,c:Math.random()<.5?'#ff6b3a':'#ffd43b'});
  if(e.type==='B'){
    if(e.x0===undefined){e.x0=e.x;e.by=e.y;}
    e.x+=e.dir*(1.1+lvlD()*0.03)*vm;
    if(e.x>e.x0+110)e.dir=-1;else if(e.x<e.x0-110)e.dir=1;
    e.y=e.by+Math.sin(e.t*0.05)*28;
  }else{
  if(e.type==='J'){
    if(e.onGround){e.vx=0;e.jt++;if(e.jt>70+(Math.floor(e.t)*7)%40){e.jt=0;e.vy=-9.5;e.dir=P.x<e.x?-1:1;e.vx=e.dir*1.8;}}
  }else e.vx=e.dir*sp;
  e.vy=Math.min(e.vy+0.5,12);
  moveBody(e);
  if(e.type!=='J'){
    if(e.hitWall)e.dir*=-1;
    else if(e.onGround){const fx=Math.floor((e.dir>0?e.x+e.w+2:e.x-2)/T),fy=Math.floor((e.y+e.h+4)/T),ay=Math.floor((e.y+e.h-4)/T);
      if(!solidAt(fx,fy)||tileAt(fx,ay)==='^')e.dir*=-1;}
  }
  }
  if(e.y>LH()*T+50){e.alive=false;return;}
  if(state==='play'&&overlap(P,e)){
    if(P.vy>0&&P.prevBottom<=e.y+10){
      defeatEnemy(e);P.vy=kJumpHeld()?(P.power==='spring'?-14:-11.5):-8;
    }else if(P.power==='bubble')defeatEnemy(e);
    else hurt();
  }
}
function makeCustomBoss(sp){const b=sp.kind==='M'?makeBoss():makeFooba();b.x=sp.tx*T+16-b.w/2;b.y=(sp.ty+1)*T-b.h;b.sleep=true;return b;}
function finishCustomBoss(){boss=null;projs=[];if(lvl.goal){banner={s:'VALVE UNLOCKED!',t:140,sub:'Now get to the shut-off valve!'};SFX.power();}else levelClear();}
function updateBoss(){
  const sb=boss;if(sb.sleep){if(Math.abs(P.x-sb.x)<10*T&&Math.abs(P.y-sb.y)<7*T){sb.sleep=false;sb.state='drop';sb.t=0;sb.onGround=false;}else{sb.vy=Math.min(sb.vy+0.6,16);moveBody(sb);return;}}
 if(boss.kind==='fooba')updateFooba();else if(boss.kind==='sr')updateFoobaSr();else if(boss.kind==='folaf')updateFolaf();else updateKing();}
const bossHittable=b=>!['dead','drop','explode','gone','powerup'].includes(b.state);
function bossContact(b,topPad){
  if(!bossHittable(b)||state!=='play'||!overlap(P,b))return;
  const away=P.x+P.w/2<b.x+b.w/2?-1:1;
  if(b.kind==='folaf'&&b.state==='roll'&&b.t>=30){
    if(P.vy>0&&P.prevBottom<=b.y+topPad){P.y=b.y-P.h;P.vy=-10;P.vx=away*6;P.knock=20;if(F%20===0)floatText('TOO FAST!',b.x,b.y-30,'#fff');}
    else{hurt();P.vx=away*6;P.knock=18;}
    return;}
  if(P.vy>0&&P.prevBottom<=b.y+topPad){
    if(b.kind==='king'&&b.guard>0){P.y=b.y-P.h;hurt();P.vy=-9;P.vx=away*8;P.knock=26;floatText('OUCH! SPIKY CROWN!',b.x,b.y-40,'#ff4d6d');return;}
    P.vy=-11;P.y=b.y-P.h;
    if(b.inv===0){damageBoss();
      if(b.kind==='king'&&b.state!=='dead'){b.guard=b.hp<=b.max/2?170:210;P.vx=away*9;P.vy=-12;P.knock=34;P.face=away;dust(P.x+10,P.y+P.h,4,away);
        if(!b.toldGuard){b.toldGuard=true;banner={s:'HIS CROWN GOT SPIKY!',t:120,sub:"Don't stomp him until it cools down"};}}}
  }
  else{hurt();P.vx=P.x<b.x?-6:6;}
}
function setBossH(b,h){if(b.h!==h){b.y+=b.h-h;b.h=h;}}
function setFoobaH(b,h){if(b.h!==h){b.y+=b.h-h;b.h=h;}}
function makeFoobaSr(x){return{kind:'sr',x:clamp(x,2*T,22*T-120),y:-460,w:120,h:180,vx:0,vy:0,hp:8,max:8,state:'drop',t:0,inv:0,face:-1,onGround:false,spawnT:0,hitWall:false};}
function updateFooba(){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  const ph2=b.hp<=b.max/2,toward=(P.x+P.w/2<b.x+b.w/2)?-1:1;
  switch(b.state){
    case'drop':if(b.onGround){shake=25;SFX.boom();b.state='intro';b.t=0;banner={s:'FOOBA JR!',t:120,sub:'He caught the cheese plague... stomp him to cure him!'};}break;
    case'intro':b.vx=0;if(b.t>80){b.state='walk';b.t=0;}break;
    case'walk':b.face=toward;b.vx=b.face*(ph2?1.6:1.0);
      if(b.t>(ph2?70:110)){const r=Math.random();b.state=r<0.4?'windup':r<0.7?'flex':'throw';b.t=0;b.vx=0;}break;
    case'windup':b.vx=0;b.face=toward;if(b.t%10===0)dust(b.x+b.w/2-b.face*30,b.y+b.h,2,-b.face);
      if(b.t>35){b.state='charge';b.t=0;SFX.squeak();}break;
    case'charge':b.vx=b.face*(ph2?7:6);if(b.t%4===0)dust(b.x+b.w/2-b.face*30,b.y+b.h,1,-b.face);
      if(b.hitWall){b.vx=0;shake=16;SFX.boom();b.state='dizzy';b.t=0;setFoobaH(b,96);floatText('DIZZY!',b.x+20,b.y-30,'#ffd43b');}
      else if(b.t>100){b.state='walk';b.t=0;}break;
    case'dizzy':b.vx=0;if(b.t>(ph2?110:150)){setFoobaH(b,120);b.state='walk';b.t=0;}break;
    case'flex':b.vx=0;if(b.t===40){shake=14;SFX.boom();const s=ph2?5.5:4.5,cx=b.x+b.w/2;
        projs.push({type:'wave',x:cx-44,y:b.y+b.h-20,w:26,h:20,vx:-s,vy:0,rot:0},{type:'wave',x:cx+18,y:b.y+b.h-20,w:26,h:20,vx:s,vy:0,rot:0});}
      if(b.t>70){b.state='walk';b.t=0;}break;
    case'throw':b.vx=0;b.face=toward;
      if(b.t===25||(ph2&&b.t===45)){SFX.throw();const dx=P.x-(b.x+b.w/2);
        projs.push({type:'bell',x:b.x+b.w/2+b.face*20,y:b.y+10,w:28,h:14,vx:dx/60,vy:-10,rot:0});}
      if(b.t>70){b.state='walk';b.t=0;}break;
    case'explode':b.vx=0;shake=Math.max(shake,2+b.t/15);if(b.t%8===0)snd(300+b.t*12,0.08,'square',null,0.05);
      if(b.t%6===0)sparks(b.x+Math.random()*b.w,b.y+Math.random()*b.h,'#ff6b3a',3);
      if(b.t===70){shake=34;SFX.boom();setTimeout(()=>SFX.boom(),120);floatText('KA-BOOM!',b.x+b.w/2-40,b.y,'#ff9b54');
        const cx=b.x+b.w/2,cy=b.y+b.h/2;parts.push({k:'boom',x:cx,y:cy,life:30,r:140});
        for(let i=0;i<34;i++)parts.push({k:'scrap',x:cx,y:cy,vx:(Math.random()-.5)*14,vy:-Math.random()*12-2,g:0.4,life:80+Math.random()*40,rot:Math.random()*6});
        sparks(cx,cy,'#ffd43b',20);b.state='gone';b.t=0;}
      break;
    case'gone':if(b.t===60){boss=makeFoobaSr(b.x-20);boss.y=Math.min(boss.y,b.y+b.h-480);banner={s:'FOOBA SR!',t:170,sub:"Fooba Jr's dad is ANGRY! Kick his poop bombs back at him!"};}return;
  }
  b.vy=Math.min(b.vy+0.6,16);moveBody(b);
  bossContact(b,22);
}
function updateFoobaSr(){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  const ph2=b.hp<=b.max/2,toward=(P.x+P.w/2<b.x+b.w/2)?-1:1,cx=b.x+b.w/2;
  switch(b.state){
    case'drop':if(b.onGround){shake=30;SFX.boom();b.state='intro';b.t=0;}break;
    case'intro':b.vx=0;if(b.t%20===0)parts.push({k:'steam',x:cx+(Math.random()-.5)*60,y:b.y+6,vx:0,vy:-1,life:40});if(b.t>90){b.state='walk';b.t=0;}break;
    case'walk':b.face=toward;b.vx=b.face*(ph2?1.5:1.1);
      if(b.t>(ph2?70:95)){const r=Math.random();b.state=r<0.5?'throw':r<0.8?'windup':'pound';b.t=0;b.vx=0;}break;
    case'throw':b.vx=0;b.face=toward;
      if(b.t===25||(ph2&&b.t===50)){SFX.throw();
        projs.push({type:'poop',x:cx-11+b.face*30,y:b.y+30,w:22,h:22,vx:clamp((P.x-cx)/55,-6,6),vy:-11,fuse:0,rot:0,hitWall:false,onGround:false});}
      if(b.t>80){b.state='walk';b.t=0;}break;
    case'windup':b.vx=0;b.face=toward;if(b.t%8===0)dust(cx-b.face*45,b.y+b.h,2,-b.face);
      if(b.t>40){b.state='charge';b.t=0;SFX.squeak();}break;
    case'charge':b.vx=b.face*(ph2?7:6.2);if(b.t%4===0)dust(cx-b.face*45,b.y+b.h,1,-b.face);
      if(b.hitWall){b.vx=0;shake=20;SFX.boom();b.state='dizzy';b.t=0;setFoobaH(b,144);floatText('DIZZY!',b.x+40,b.y-30,'#ffd43b');}
      else if(b.t>110){b.state='walk';b.t=0;}break;
    case'dizzy':b.vx=0;if(b.t>(ph2?120:160)){setFoobaH(b,180);b.state='walk';b.t=0;}break;
    case'pound':b.vx=0;if(b.t===45){shake=18;SFX.boom();const s=ph2?6:5;
        projs.push({type:'wave',x:cx-60,y:b.y+b.h-20,w:26,h:20,vx:-s,vy:0,rot:0},{type:'wave',x:cx+34,y:b.y+b.h-20,w:26,h:20,vx:s,vy:0,rot:0});}
      if(b.t>75){b.state='walk';b.t=0;}break;
    case'dead':b.vx=0;if(b.t%10===0)sparks(b.x+Math.random()*b.w,b.y+Math.random()*b.h,'#fff6a8',6);
      if(b.t===1){banner={s:'FOOBA SR IS CURED!',t:170,sub:'And Fooba Jr is okay too! Thanks, Christmasy!'};SFX.power();}
      if(b.t>180&&state==='play'){if(custom){finishCustomBoss();return;}levelClear();}break;
  }
  if(b.state!=='dead'&&b.state!=='dizzy'&&b.t%45===0)parts.push({k:'steam',x:cx+(Math.random()-.5)*50,y:b.y+4,vx:0,vy:-1,life:40});
  b.vy=Math.min(b.vy+0.6,16);moveBody(b);
  bossContact(b,26);
}
function fartSnd(){snd(95,0.7,'sawtooth',45,0.12);setTimeout(()=>snd(70,0.5,'square',40,0.09),120);setTimeout(()=>snd(110,0.3,'sawtooth',60,0.07),330);}
function updateGas(p){
  p.life--;p.cx+=p.vx;p.vx*=0.99;p.vy*=0.985;p.cy+=p.vy+Math.sin((p.life+p.rot*10)*0.05)*0.25;p.r=Math.min(p.r+0.35,46);p.rot+=0.01;
  const hb=p.r*1.25;p.x=p.cx-hb/2;p.y=p.cy-hb/2;p.w=hb;p.h=hb;
  if(p.life<=0){p.dead=true;return;}
  if(p.life>40&&state==='play'&&overlap(P,p)&&P.power!=='bubble'&&P.inv===0){hurt();floatText('PEE-YEW!',P.x-20,P.y-24,'#8bd16a');}
}
function updateBigSnow(p){
  if(p.delay>0){p.delay--;return;}
  p.vy=Math.min(p.vy+0.55,13);p.y+=p.vy;p.rot+=0.08;
  if(p.y+p.h>=p.gy||p.y>LH()*T){p.dead=true;shake=Math.max(shake,7);snd(150,0.2,'triangle',60,0.07);
    for(let i=0;i<14;i++)parts.push({k:'spark',x:p.x+20,y:p.gy-4,vx:(Math.random()-.5)*7,vy:-Math.random()*5,g:0.25,life:30,c:i%3?'#ffffff':'#d6f0ff'});return;}
  if(state==='play'&&overlap(P,p)){if(P.power==='bubble'){p.dead=true;sparks(p.x+20,p.y+20,'#ffffff',10);}else hurt();}
}
function updatePoop(p){
  p.fuse++;p.rot+=p.vx*0.05;
  const vx=p.vx;p.vy=Math.min(p.vy+0.4,12);moveBody(p);
  if(p.hitWall)p.vx=-vx*0.6;
  if(p.onGround)p.vx*=0.9;
  // kick it!
  if(state==='play'&&overlap(P,p)&&p.fuse>15&&p.fuse<100){p.vx=(P.x+P.w/2<p.x+p.w/2?1:-1)*7;p.vy=-5;p.fuse=Math.min(p.fuse,70);SFX.stomp();floatText('KICK!',p.x,p.y-14,'#fff');}
  if(p.fuse>=110){
    p.dead=true;shake=Math.max(shake,12);SFX.boom();
    const cx=p.x+p.w/2,cy=p.y+p.h/2;parts.push({k:'boom',x:cx,y:cy,life:24,r:80});
    for(let i=0;i<12;i++)parts.push({k:'spark',x:cx,y:cy,vx:(Math.random()-.5)*7,vy:-Math.random()*6,g:0.25,life:30,c:i%2?'#8b5a2b':'#ff9b54'});
    if(state==='play'&&Math.hypot(P.x+P.w/2-cx,P.y+P.h/2-cy)<72)hurt();
    if(boss&&boss.kind==='sr'&&bossHittable(boss)&&boss.inv===0){
      const nx=clamp(cx,boss.x,boss.x+boss.w),ny=clamp(cy,boss.y,boss.y+boss.h);
      if(Math.hypot(nx-cx,ny-cy)<70)damageBoss('OOPS! +500');
    }
  }
}
function updateFolaf(){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  const ph2=b.hp<=b.max/2,toward=(P.x+P.w/2<b.x+b.w/2)?-1:1,cx=b.x+b.w/2;
  switch(b.state){
    case'drop':if(b.onGround){shake=24;SFX.boom();b.state='intro';b.t=0;banner={s:'FOLAF!',t:150,sub:'The polar bear caught the cheese plague! Stomp him when he\'s dazed.'};}break;
    case'intro':b.vx=0;b.face=toward;if(b.t>90){b.state='walk';b.t=0;}break;
    case'walk':b.face=toward;b.vx=b.face*(ph2?2.4:1.8);
      if(b.t>(ph2?55:85)){const r=Math.random();b.state=ph2?(r<0.3?'roll':r<0.5?'snow':r<0.7?'slam':'storm'):(r<0.4?'roll':r<0.75?'snow':'slam');b.t=0;b.vx=0;b.bounces=0;}break;
    case'snow':b.vx=0;b.face=toward;
      if([20,35,50].concat(ph2?[65]:[]).includes(b.t)){SFX.throw();const dx=P.x-cx;
        projs.push({type:'snowball',x:cx-8+b.face*20,y:b.y+20,w:16,h:16,vx:dx/48+(Math.random()-.5)*1.4,vy:-8-Math.random()*2,rot:0});}
      if(b.t>(ph2?80:70)){b.state='stunned';b.t=0;}break;
    case'roll':
      if(b.t<30){b.vx=0;b.face=toward;if(b.t%6===0)snd(300+b.t*15,0.05,'triangle',null,0.04);}
      else{if(b.t===30){setBossH(b,64);SFX.squeak();}
        b.vx=b.face*(ph2?8.5:7);b.rot+=b.face*0.3;if(b.t%3===0)parts.push({k:'spark',x:cx-b.face*20,y:b.y+b.h-4,vx:-b.face*Math.random()*2,vy:-Math.random()*2,g:0.15,life:20,c:'#ffffff'});
        if(b.hitWall){b.face*=-1;b.bounces++;shake=12;SFX.boom();
          if(b.bounces>=(ph2?3:2)){setBossH(b,100);b.state='stunned';b.t=0;b.vx=0;}}}
      break;
    case'slam':if(b.t===1){b.vy=ph2?-15:-13.5;b.vx=toward*3.2;b.face=toward;}
      if(b.onGround&&b.t>6){shake=18;SFX.boom();const s=ph2?5.5:4.5;
        projs.push({type:'wave',ice:1,x:cx-44,y:b.y+b.h-20,w:26,h:20,vx:-s,vy:0,rot:0},{type:'wave',ice:1,x:cx+18,y:b.y+b.h-20,w:26,h:20,vx:s,vy:0,rot:0});
        b.state='stunned';b.t=0;b.vx=0;}break;
    case'stunned':b.vx=0;if(b.t===1){snd(900,0.12,'triangle',300,0.05);floatText('DAZED!',cx-30,b.y-40,'#ffd43b');}if(b.t>55){b.state='walk';b.t=0;}break;
    case'powerup':b.vx=0;
      if(b.t%4===0)parts.push({k:'spark',x:cx+(Math.random()-.5)*80,y:b.y+Math.random()*b.h,vx:0,vy:-1.5,g:0,life:30,c:Math.random()<.5?'#7fd3ff':'#ffffff'});
      if(b.t===10){snd(300,0.6,'sawtooth',1200,0.08);banner={s:'FOLAF IS FURIOUS!',t:170,sub:'FREEZY FOLAF! The floor turned to slippery ice!'};}
      if(b.t===45){b.hero=true;lvl.ice=true;shake=20;SFX.boom();[523,659,784,1047,1319].forEach((f,i)=>setTimeout(()=>snd(f,0.12,'square'),i*80));
        for(let i=0;i<24;i++)parts.push({k:'spark',x:cx,y:b.y+b.h/2,vx:Math.cos(i*0.26)*5,vy:Math.sin(i*0.26)*5,g:0,life:30,c:'#bfe9ff'});}
      if(b.t>90){b.inv=0;b.state='walk';b.t=0;}break;
    case'storm':b.vx=0;b.face=toward;
      if(b.t===12){snd(200,0.8,'sawtooth',900,0.07);floatText('SNOWSTORM!',cx-50,b.y-50,'#d6f0ff');
        const xs=[P.x+P.w/2];for(let k=0;k<5;k++)xs.push((2+Math.random()*(lvl.w-4))*T);
        xs.forEach((x,k)=>{const tx=Math.floor(x/T);let gy=LH()*T;for(let ty=0;ty<LH();ty++)if(solidAt(tx,ty)){gy=ty*T;break;}
          projs.push({type:'bigsnow',x:x-20,y:camY-70,w:40,h:40,vx:0,vy:0,delay:40+k*14,gy,rot:Math.random()*6});});}
      if(b.t>110){b.state='stunned';b.t=0;}break;
    case'dead':b.vx=0;if(b.t%10===0)sparks(b.x+Math.random()*b.w,b.y+Math.random()*b.h,'#e0f8ff',6);
      if(b.t===1){banner={s:'FOLAF IS CURED!',t:190,sub:custom?'Thanks, Christmasy!':'Folaf joined you! Pick his SKIN on the title screen.'};SFX.power();
        if(!custom){folafOn=true;try{localStorage.setItem('christmasyFolaf','1');}catch(e){}}}
      if(b.t>190&&state==='play'){if(custom){finishCustomBoss();return;}levelClear();}break;
  }
  b.vy=Math.min(b.vy+0.6,16);moveBody(b);
  if(b.state==='walk'&&b.hitWall&&b.onGround){
    const fx=b.face>0?Math.floor((b.x+b.w+1)/T):Math.floor((b.x-1)/T),row=Math.floor((b.y+b.h-1)/T);
    if(!'Ww'.includes(tileAt(fx,row))&&!solidAt(fx,row-1)&&!solidAt(fx,row-2)){b.vy=-10;b.vx=b.face*2.4;dust(cx,b.y+b.h,3,0);snd(420,0.1,'square',700,0.04);}}
  bossContact(b,20);
}
function updateKing(){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  const ph2=b.hp<=b.max/2,toward=(P.x+P.w/2<b.x+b.w/2)?-1:1;
  switch(b.state){
    case'drop':if(b.onGround){shake=25;SFX.boom();b.state='roar';b.t=0;banner={s:'THE MOUSE KING!',t:120};}break;
    case'stunned':b.vx=0;if(b.t===1){snd(900,0.12,'triangle',300,0.05);floatText('DAZED!',b.x+b.w/2-30,b.y-40,'#ffd43b');}if(b.t>60){b.state='walk';b.t=0;}break;
    case'roar':b.vx=0;if(b.t===10)SFX.squeak();if(b.t>70){b.state='walk';b.t=0;}break;
    case'walk':b.face=toward;b.vx=b.face*(ph2?2.0:1.2);
      if(b.t>(ph2?80:130)){b.state=(b.spawnT>=(ph2?240:380)&&enemies.length<4)?'summon':['crouch','throw','fart'][Math.floor(Math.random()*3)];b.t=0;b.vx=0;}break;
    case'fart':b.vx=0;b.face=-toward; // turn his back to Christmasy
      if(b.t<40){shake=Math.max(shake,1+b.t/20);if(b.t%10===0)snd(60+b.t,0.08,'sawtooth',null,0.05);}
      if(b.t===40){shake=16;fartSnd();floatText('PFFFRRRT!',b.x+b.w/2-b.face*40-60,b.y-30,'#8bd16a');
        const n=ph2?4:3,rx=b.x+b.w/2-b.face*55,ry=b.y+b.h-40;
        const ty=P.y+P.h/2;for(let k=0;k<n;k++)projs.push({type:'gas',cx:rx-b.face*k*18,cy:ry-k*12,r:18,vx:-b.face*(2.6+k*1.0),vy:(ty-(ry-k*12))/80,life:240+k*30,max:240+k*30,x:0,y:0,w:0,h:0,rot:Math.random()*6});}
      if(b.t>100){b.state='stunned';b.t=0;}break;
    case'summon':b.vx=0;if(b.t===8){SFX.squeak();floatText('MINIONS, ATTACK!',b.x-10,b.y-50,'#ffd43b');}
      if(b.t===30){b.spawnT=0;const n=ph2?3:2;
        for(let k=0;k<n;k++){let tx=0;const kt=Math.floor((b.x+b.w/2)/T);for(let tries=0;tries<20;tries++){tx=clamp(kt-14+Math.floor(Math.random()*29),2,lvl.w-3);if(Math.abs(tx*T-P.x)>5*T)break;}
          const type=['E','R','J'][Math.floor(Math.random()*3)],e=makeEnemy(type,tx,Math.max(0,Math.floor(b.y/T)-4));
          e.v=VARIANTS[Math.floor(Math.random()*VARIANTS.length)];e.dir=e.x<P.x?1:-1;enemies.push(e);
          parts.push({k:'poof',x:e.x+e.w/2,y:e.y+e.h/2,life:25});sparks(e.x+e.w/2,e.y,'#ffd43b',6);}}
      if(b.t>60){b.state='stunned';b.t=0;}break;
    case'crouch':b.vx=0;if(b.t>28){b.vy=ph2?-14:-12.5;b.vx=b.face*3.2;b.state='leap';b.t=0;}break;
    case'leap':if(b.onGround&&b.t>5){shake=18;SFX.boom();const s=ph2?4:3.2,cx=b.x+b.w/2;
      projs.push({type:'wheel',x:cx-40,y:b.y+b.h-22,w:22,h:22,vx:-s,vy:0,rot:0},{type:'wheel',x:cx+18,y:b.y+b.h-22,w:22,h:22,vx:s,vy:0,rot:0});
      b.state='stunned';b.t=0;b.vx=0;}break;
    case'throw':b.vx=0;b.face=toward;
      if(b.t===30){SFX.squeak();const n=ph2?5:3,dx=P.x-(b.x+b.w/2);
        for(let k=0;k<n;k++)projs.push({type:'wedge',x:b.x+b.w/2+b.face*30,y:b.y+10,w:16,h:14,vx:dx/70+(k-(n-1)/2)*1.1,vy:-9-Math.random()*2,rot:0});}
      if(b.t>60){b.state='stunned';b.t=0;}break;
    case'dead':b.vx=0;if(b.t%8===0)sparks(b.x+Math.random()*b.w,b.y+Math.random()*b.h,'#ffd43b',6);
      if(b.t===1)parts.push({k:'crown',x:b.x+b.w/2,y:b.y-20,vx:2,vy:-8,g:0.3,life:200,rot:0});
      if(b.t>220&&custom){finishCustomBoss();return;}
      if(b.t>220){SFX.win();beaten=true;try{localStorage.setItem('christmasyBeaten','1');}catch(e){}startCut('ending',()=>{go('win');});}break;
  }
  if(b.state!=='walk'&&b.state!=='leap')b.vx=b.state==='leap'?b.vx:b.vx;
  b.vy=Math.min(b.vy+0.6,16);moveBody(b);
  if(b.state!=='dead'){b.spawnT++;if(b.guard>0)b.guard--;}
  bossContact(b,22);
}
function updateProjs(){
  for(const p of projs){
    if(p.type==='poop'){updatePoop(p);continue;}
    if(p.type==='gas'){updateGas(p);continue;}
    if(p.type==='bigsnow'){updateBigSnow(p);continue;}
    if(p.type==='wedge'){p.vy+=0.35;p.x+=p.vx;p.y+=p.vy;p.rot+=0.2;if(solidAt(Math.floor((p.x+p.w/2)/T),Math.floor((p.y+p.h)/T))||p.y>LH()*T){p.dead=true;sparks(p.x+8,p.y+p.h,'#ffc93c',6);}}
    else if(p.type==='snowball'){p.vy+=0.35;p.x+=p.vx;p.y+=p.vy;p.rot+=0.2;if(solidAt(Math.floor((p.x+p.w/2)/T),Math.floor((p.y+p.h)/T))||p.y>LH()*T){p.dead=true;for(let i=0;i<8;i++)parts.push({k:'spark',x:p.x+8,y:p.y+p.h,vx:(Math.random()-.5)*4,vy:-Math.random()*3,g:0.2,life:24,c:'#ffffff'});}}
    else if(p.type==='bell'){p.vy+=0.4;p.x+=p.vx;p.y+=p.vy;p.rot+=0.25;if(solidAt(Math.floor((p.x+p.w/2)/T),Math.floor((p.y+p.h)/T))||p.y>LH()*T){p.dead=true;shake=4;sparks(p.x+14,p.y+p.h,'#bbb',6);}}
    else{const vx=p.vx;p.vy=Math.min((p.vy||0)+0.5,10);moveBody(p);p.vx=vx;p.rot+=vx*0.1;if(p.hitWall||p.x<0||p.x+p.w>lvl.w*T||p.y>LH()*T)p.dead=true;}
    if(!p.dead&&state==='play'&&overlap(P,p)){
      if(p.type==='wheel'&&P.vy>0&&P.prevBottom<=p.y+8){p.dead=true;P.vy=-8;score+=50;SFX.stomp();sparks(p.x+11,p.y,'#ffc93c');}
      else if(P.power==='bubble'){p.dead=true;sparks(p.x+8,p.y+8,'#9be7ff',8);}
      else{hurt();if(p.type==='wedge'||p.type==='bell'||p.type==='snowball')p.dead=true;}
    }
  }
  projs=projs.filter(p=>!p.dead);
}
function updateItems(){
  for(const it of items){it.t++;it.vy=Math.min(it.vy+0.4,8);moveBody(it);
    if(it.t>12&&overlap(P,it)){it.dead=true;
      if(P.power){score+=1000;floatText('+1000',it.x-6,it.y-10,'#ffd43b');sparks(it.x+11,it.y+11,'#ffd43b',10);SFX.vial();setTimeout(()=>snd(1760,0.12,'square'),130);}
      else givePower(it.kind);}
    if(it.y>LH()*T+40)it.dead=true;}
  items=items.filter(i=>!i.dead);
  for(const s of shots){s.vy+=0.12;s.x+=s.vx;s.y+=s.vy;s.life--;s.rot+=0.3;
    if(s.life<=0||solidAt(Math.floor((s.x+s.w/2)/T),Math.floor((s.y+s.h/2)/T)))s.dead=true;
    for(const e of enemies)if(e.alive&&!s.dead&&overlap(s,e)){defeatEnemy(e);s.dead=true;}
    for(const p of projs)if(!s.dead&&overlap(s,p)){if(p.type==='gas')continue;if(p.type==='poop')p.fuse=999;else p.dead=true;s.dead=true;sparks(p.x,p.y,'#ffc93c',6);}
    if(boss&&!s.dead&&bossHittable(boss)&&overlap(s,boss)){s.dead=true;if(boss.inv===0)damageBoss();}
  }
  shots=shots.filter(s=>!s.dead);projs=projs.filter(p=>!p.dead);
}
function updateParts(){
  for(const p of parts){p.life--;p.x+=p.vx||0;p.y+=p.vy||0;if(p.g)p.vy+=p.g;if(p.rot!==undefined)p.rot+=0.1;}
  parts=parts.filter(p=>p.life>0);
  if(banner&&--banner.t<=0)banner=null;
}

/* ---------- drawing: characters ---------- */
function drawPlumber(sx,sy,face,walk,air,sc=1,mode){
  drawBear(sx,sy,face,{mode:mode||(air?'jump':(walk?'walk':'idle')),t:F,walk,vy:-1,sq:0,skin},sc);
}
/* Christmasy the bear. a.mode: idle | walk | jump | fall | dead | cheer */
function drawBear(sx,sy,face,a,sc=1){
  const PB=a.skin==='folaf',BR=PB?'#f3efe6':'#7a4524',BD=PB?'#d9d2c3':'#5e321a',CR=PB?'#fffdf8':'#e8d6b8',IN=PB?'#f2cfc6':CR,SH=PB?'#4a9fe8':'#eeeae2',SH2=PB?'#3a86d0':'#d6d0c4',m=a.mode,t=a.t||0,w=a.walk||0;
  let by=0,legB=0,legF=0,armB=0.15,pa=-0.1,lean=0,eyes='n',mouth=false,capY=0,cap=!PB,spin=0,ox=0,earW=0;
  if(m==='idle'){
    by=Math.sin(t*0.035)*1.5;lean=Math.sin(t*0.0175)*0.035;armB=0.2+Math.sin(t*0.035)*0.12;earW=Math.sin(t*0.035)*0.08;
    if(t%200<8||(t%800>=200&&t%800<208))eyes='blink';
    if(t%500>440){earW=Math.sin(t*0.3)*0.2;}
  }else if(m==='walk'){
    const s=Math.sin(w);legF=s*0.65;legB=-s*0.65;armB=-s*0.7+0.1;by=-Math.abs(Math.cos(w))*1.8;pa=-0.1;lean=0.07;earW=Math.cos(w)*0.08;
  }else if(m==='jump'){
    legB=0.8;legF=-0.6;armB=2.5;pa=-0.35;mouth=true;eyes='happy';lean=0.05;earW=-0.15;
  }else if(m==='fall'){
    legB=0.15;legF=-0.25;armB=1.5+Math.sin(t*0.5)*0.35;pa=0.15;eyes='wide';mouth=true;capY=-2;earW=0.2;
  }else if(m==='cheer'){
    const hop=Math.abs(Math.sin(t*0.15));by=-hop*7;armB=2.7+Math.sin(t*0.3)*0.2;pa=-0.9+Math.sin(t*0.3)*0.15;legB=hop*0.4;legF=-hop*0.4;eyes='happy';mouth=true;
  }else if(m==='dead'){
    cap=!PB&&t<24;mouth=true;
    if(t<24){eyes='wide';ox=(Math.random()-.5)*3;armB=2.2;pa=-0.9;legB=0.4;legF=-0.4;}
    else{eyes='x';spin=(t-24)*0.2*face;armB=2.8;pa=-1.6;legB=0.6;legF=-0.6;}
  }
  const sq=a.sq||0,sxS=sq>0?1+sq*0.7:1+sq*0.5,syS=1-sq;
  ctx.save();ctx.translate(sx+10+ox,sy+30);
  if(spin){ctx.translate(0,-16);ctx.rotate(spin);ctx.translate(0,16);}
  ctx.scale(face*sc*sxS,sc*syS);ctx.rotate(lean);
  const leg=(hx,ang,col)=>{ctx.save();ctx.translate(hx,-11+by*0.3);ctx.rotate(ang);rr(-3.5,0,7,11,3,col);rr(-3.5,7.5,9,3.5,1.5,CR);ctx.restore();};
  const arm=(x,y,ang,col)=>{ctx.save();ctx.translate(x,y);ctx.rotate(ang);rr(-2.5,-1,5,10,2.5,col);circ(0,9,2.8,col);ctx.restore();};
  if(a.hero){ // flowing cape with a snowflake
    const fl=Math.sin(t*0.25)*3;ctx.fillStyle='#2f6fd6';ctx.beginPath();ctx.moveTo(-7,-24+by);ctx.lineTo(5,-24+by);
    ctx.quadraticCurveTo(-4,-12+by,-6+fl*0.3,-2);ctx.lineTo(-22+fl,-1);ctx.quadraticCurveTo(-18+fl*0.5,-14+by,-7,-24+by);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#1f4fa6';ctx.lineWidth=1.2;ctx.stroke();
    ctx.save();ctx.translate(-12+fl*0.5,-11+by*0.5);ctx.strokeStyle='#ffffff';ctx.lineWidth=1.1;ctx.lineCap='round';
    for(let k=0;k<3;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(-4.2,0);ctx.lineTo(4.2,0);ctx.moveTo(2.4,0);ctx.lineTo(3.6,-1.2);ctx.moveTo(2.4,0);ctx.lineTo(3.6,1.2);ctx.moveTo(-2.4,0);ctx.lineTo(-3.6,-1.2);ctx.moveTo(-2.4,0);ctx.lineTo(-3.6,1.2);ctx.stroke();}
    ctx.restore();}
  // back limbs
  leg(-3,legB,BD);
  arm(-6,-21+by,armB,BD);
  // body (breathes)
  ctx.save();ctx.translate(0,-9+by);ctx.scale(1,m==='idle'?1+Math.sin(t*0.035)*0.05:1);
  rr(-9,-15,18,15,4,SH);rect(-9,-3,18,3,SH2);rect(-2,-15,4,3,SH2);ctx.restore();
  leg(3,legF,BR);
  // head
  const hy=-31+by;
  if(PB){ctx.save();ctx.strokeStyle='rgba(120,140,160,.55)';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,hy,8.9,0,Math.PI*2);ctx.stroke();ctx.restore();}
  ctx.save();ctx.translate(-6,hy-7);ctx.rotate(-earW);circ(0,0,3.6,BR);circ(0,0,1.8,IN);ctx.restore();
  ctx.save();ctx.translate(5,hy-8);ctx.rotate(earW);circ(0,0,3.4,BR);circ(0,0,1.7,IN);ctx.restore();
  circ(0,hy,8.5,BR);
  ell(5.5,hy+3,4.5,3.4,CR);circ(8.5,hy+1.5,1.5,'#3b1d10');
  if(mouth)ell(6,hy+5.3,1.6,m==='dead'?2.2:1.4,'#3b1d10');else rect(5,hy+5,3,1,'#3b1d10');
  if(eyes==='blink')rect(1.5,hy-2,3.5,1.2,'#111');
  else if(eyes==='wide'){circ(3,hy-2,2.6,'#fff');circ(3.6,hy-2,1.3,'#111');}
  else if(eyes==='happy'){ctx.strokeStyle='#111';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(3,hy-1,1.8,Math.PI*1.1,Math.PI*1.9);ctx.stroke();}
  else if(eyes==='x'){ctx.strokeStyle='#111';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(1.5,hy-3.5);ctx.lineTo(4.5,hy-0.5);ctx.moveTo(4.5,hy-3.5);ctx.lineTo(1.5,hy-0.5);ctx.stroke();}
  else{circ(3,hy-2,1.6,a.angry?'#c1121f':'#111');circ(3.5,hy-2.5,0.5,'#fff');}
  if(a.hero){ // super hero mask (eye stays visible through the hole)
    rr(-8.6,hy-5.2,17.4,5.4,2.4,'#2f6fd6');const fl=Math.sin(t*0.3)*1.5;ctx.fillStyle='#2f6fd6';ctx.beginPath();ctx.moveTo(-8,hy-4);ctx.lineTo(-14,hy-6+fl);ctx.lineTo(-13,hy-2+fl);ctx.closePath();ctx.fill();
    ell(3,hy-2.4,2.6,2,'#ffffff');circ(3.3,hy-2.3,1.3,a.angry?'#c1121f':'#111');}
  if(a.angry){ctx.strokeStyle='#2b2b33';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,hy-6.5);ctx.lineTo(5.5,hy-5);ctx.stroke();}
  if(PB&&m!=='dead'){rect(5,hy+5,3,1,'#2b2b33');}
  if(eyes!=='x'&&eyes!=='blink'){ctx.save();ctx.globalAlpha=0.35;circ(4,hy+2,1.6,'#ff7a8a');ctx.restore();}
  if(cap){const cy=hy-6+capY;ctx.fillStyle='#4a9fe8';ctx.beginPath();ctx.ellipse(0,cy,8.5,5.5,0,Math.PI,0);ctx.fill();
    rect(-8.5,cy-1,17,2,'#4a9fe8');rr(5,cy-1.5,9,3,1.5,'#3a86d0');circ(0,cy-5.3,1.2,'#3a86d0');}
  // plunger + front arm
  if(m!=='dead'||t<24){
    const gx=6,gy=-15+by;
    ctx.save();ctx.translate(gx,gy);ctx.rotate(pa);
    if(PB){drawCroissant(7,-1,0.75);}
    else{rr(-11,-1.6,23,3.4,1.5,'#c8763a');rect(-11,-1.6,23,1,'#e3a46a');rr(11,-3,4,6,1,'#c9341f');
    ctx.fillStyle='#e0452e';ctx.beginPath();ctx.moveTo(14,-4);ctx.lineTo(22,-9);ctx.lineTo(22,9);ctx.lineTo(14,4);ctx.closePath();ctx.fill();
    rect(21,-9,2.5,18,'#b52a17');}ctx.restore();
    ctx.strokeStyle=BR;ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(4,-21+by);ctx.lineTo(gx,gy);ctx.stroke();circ(gx,gy,3,BR);
  }else arm(5,-21+by,-2.6,BR);
  ctx.restore();
  if(m==='dead'&&t>=24){for(let k=0;k<3;k++){const an=t*0.15+k*2.1;txt('★',sx+10+Math.cos(an)*14,sy-6+Math.sin(an)*5,10,'#ffd43b');}}
}
function drawCroissant(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.fillStyle='#c97a2a';ctx.beginPath();ctx.moveTo(-14,4);ctx.quadraticCurveTo(-12,-10,0,-11);ctx.quadraticCurveTo(12,-10,14,4);ctx.quadraticCurveTo(8,-2,0,-3);ctx.quadraticCurveTo(-8,-2,-14,4);ctx.fill();
  ctx.fillStyle='#e0a04a';ctx.beginPath();ctx.ellipse(0,-6,9,5,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#9a5a1e';ctx.lineWidth=1.3;for(const q of [-5,0,5]){ctx.beginPath();ctx.moveTo(q-2,-10);ctx.quadraticCurveTo(q+1,-6,q-1,-2);ctx.stroke();}
  ctx.restore();
}
/* the croissant ball Folaf rolls around in (like the photo) */
function drawCroissantBall(cx,cy,r,rot,face){
  ctx.save();ctx.translate(cx,cy);
  ctx.save();ctx.rotate(rot);
  circ(0,0,r,'#c97a2a');circ(0,0,r*0.82,'#dd9a45');
  ctx.strokeStyle='#9a5a1e';ctx.lineWidth=r*0.08;for(let k=0;k<6;k++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.arc(r*0.35,0,r*0.5,-0.9,0.9);ctx.stroke();}
  ctx.restore();
  // Folaf's face peeking out
  const fx=face*r*0.45;circ(fx,r*0.15,r*0.42,'#f3efe6');circ(fx-r*0.28,-r*0.15,r*0.13,'#f3efe6');circ(fx+r*0.28,-r*0.15,r*0.13,'#f3efe6');
  circ(fx-r*0.13,r*0.08,r*0.05,'#c1121f');circ(fx+r*0.13,r*0.08,r*0.05,'#c1121f');ell(fx,r*0.3,r*0.12,r*0.08,'#fffdf8');circ(fx,r*0.26,r*0.05,'#2b2b33');
  ctx.restore();
}
function drawCap(x,y,rot){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle='#4a9fe8';ctx.beginPath();ctx.ellipse(0,0,8.5,5.5,0,Math.PI,0);ctx.fill();rect(-8.5,-1,17,2,'#4a9fe8');rr(5,-1.5,9,3,1.5,'#3a86d0');ctx.restore();}
/* ---------- enemy variants ---------- */
const VPAL={
  normal:{zb:'#f7c948',zh:'#e0a82e',zl:'#d9a520',za:'#eebb3a',zm:'#7a4a10',rf:'#7c7c88',rh:'#8b8b98',re:'#e89aa8',ri:'#e63946',w1:'#4e3f5e',w2:'#6b5b7b',tail:'#e89aa8'},
  blue:  {zb:'#e3ebf5',zh:'#4a7ab8',zl:'#b9c8da',za:'#cdd9e8',zm:'#2a3a5a',rf:'#4f6f9e',rh:'#5e80b0',re:'#9ec9ff',ri:'#ffd43b',w1:'#22406f',w2:'#3a62a0',tail:'#9ec9ff'},
  fire:  {zb:'#ff9b3a',zh:'#e0531a',zl:'#d9531a',za:'#ff8a2a',zm:'#5a1a08',rf:'#a8402a',rh:'#c0503a',re:'#ffb347',ri:'#ffee55',w1:'#a8241a',w2:'#e0531a',tail:'#ff8a3a'},
  snow:  {zb:'#f6e7a6',zh:'#dcc87a',zl:'#d8c27a',za:'#efdc96',zm:'#6a5020',rf:'#d8dee6',rh:'#e8edf3',re:'#ff9bb0',ri:'#3a7bd5',w1:'#8fc3e0',w2:'#c4e6f7',tail:'#ff9bb0'}
};
const VSPD={fire:1.25,snow:0.85};
const THEME_VARIANT={'The Sewers':'blue','Pipe Maze':'blue','Blue Cheese Bog':'blue','Storm Drains':'blue',
  'Fondue Falls':'fire','Melted Highway':'fire','Fondue Volcano':'fire','Cheddar Citadel':'fire',
  'Frozen Fridge':'snow','Snowy Chinville':'snow','Candy Cane Lane':'snow','Gingerbread Rooftops':'snow','Parmesan Peaks':'snow',
  'Swiss Cheese Caves':'fooba','Moldy Marsh':'fooba','Curdle Canyon':'fooba','Toy Workshop':'fooba','Cracker Cliffs':'fooba','Midnight Market':'fooba',
  'Shadow Pantry':'mix'};
const VARIANTS=['normal','blue','fire','snow','fooba'];
function variantFor(th,e){const v=THEME_VARIANT[th.name]||'normal';return v==='mix'?VARIANTS[Math.floor(hash(e.x*0.37+e.y*1.3)*5)]:v;}
const SK_INK='#1e1e22',SK_PAPER='#fbfaf3';
function skShape(fn,lw=1.6){ctx.beginPath();fn();ctx.fillStyle=SK_PAPER;ctx.fill();ctx.strokeStyle=SK_INK;ctx.lineWidth=lw;ctx.lineJoin='round';ctx.stroke();}
function skLine(x1,y1,x2,y2,lw=1.6){ctx.strokeStyle=SK_INK;ctx.lineWidth=lw;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function rrPath(x,y,w,h,r){if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);}
function flame(x,y,s,t){const f=Math.sin(t*0.5)*1.5;
  ctx.fillStyle='#ff5a1a';ctx.beginPath();ctx.moveTo(x-5*s,y);ctx.quadraticCurveTo(x-4*s,y-8*s-f,x,y-13*s-f);ctx.quadraticCurveTo(x+4*s,y-8*s+f,x+5*s,y);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ffd43b';ctx.beginPath();ctx.moveTo(x-2.5*s,y);ctx.quadraticCurveTo(x-2*s,y-5*s,x,y-8*s-f);ctx.quadraticCurveTo(x+2*s,y-5*s,x+2.5*s,y);ctx.closePath();ctx.fill();}
function snowCap(x,y,w){ell(x,y,w,3.5,'#ffffff');circ(x-w*0.5,y-1.5,3,'#fff');circ(x+w*0.3,y-2,3.5,'#fff');}
function blueVeins(pts){ctx.strokeStyle='#3f6fae';ctx.lineWidth=1.1;ctx.beginPath();for(const q of pts){ctx.moveTo(q[0],q[1]);ctx.quadraticCurveTo(q[2],q[3],q[4],q[5]);}ctx.stroke();}
function foobaFace(x,y,s){ // square eye with a dot, winking eye, buck teeth
  skShape(()=>ctx.rect(x,y,5*s,5*s),1.3);circ(x+2.5*s,y+2.5*s,0.9*s,SK_INK);
  skLine(x+7*s,y+2.5*s,x+10*s,y+2.5*s,1.3);
  skLine(x+1*s,y+8*s,x+9*s,y+8*s,1.3);skShape(()=>ctx.rect(x+3*s,y+8*s,2*s,2.5*s),1);skShape(()=>ctx.rect(x+5*s,y+8*s,2*s,2.5*s),1);
}

function drawCheeseZombie(sx,sy,dir,t,v='normal'){
  ctx.save();ctx.translate(sx+12,sy+28);ctx.scale(dir<0?-1:1,1);
  const b=Math.sin(t*0.2)*2;
  if(v==='fooba'){
    skLine(-5,-7+Math.max(0,b),-5,0);skLine(4,-7+Math.max(0,-b),4,0);
    skShape(()=>rrPath(-11,-29,22,23,5));
    skShape(()=>ctx.rect(8,-18+b,10,4));skShape(()=>ctx.rect(6,-12-b,11,4));
    foobaFace(-1,-25,1);
    ctx.restore();return;
  }
  const c=VPAL[v]||VPAL.normal;
  rect(-7,-7+Math.max(0,b),5,7,c.zl);rect(2,-7+Math.max(0,-b),5,7,c.zl);
  rr(-11,-29,22,23,5,c.zb);
  circ(-5,-12,3,c.zh);circ(-6,-23,1.8,c.zh);circ(5,-9,2,c.zh);
  if(v==='blue')blueVeins([[-10,-18,-5,-21,-2,-16],[-9,-8,-3,-5,0,-9],[4,-27,7,-24,10,-27]]);
  circ(3,-21,3.2,'#fff');circ(4,-21,1.6,v==='fire'?'#c00':'#2b2b2b');circ(8.5,-22,2,'#fff');circ(9,-22,1,'#2b2b2b');
  if(v==='fire'){ctx.strokeStyle='#5a1a08';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(0,-26.5);ctx.lineTo(7,-24);ctx.moveTo(7,-25);ctx.lineTo(11,-26);ctx.stroke();}
  rect(2,-14,7,2,c.zm);
  rect(8,-18+b,10,4,c.zb);rect(6,-12-b,11,4,c.za);
  if(v==='fire'){flame(-4,-28,1,t);flame(4,-28,0.8,t+3);}
  if(v==='snow'){snowCap(0,-29,11);rect(-11,-17,22,3,'#d62828');rect(-7,-17,3,3,'#2e8b57');rect(1,-17,3,3,'#2e8b57');rect(-9,-15,3,7,'#d62828');}
  ctx.restore();
}
function drawRat(sx,sy,dir,t,v='normal'){
  ctx.save();ctx.translate(sx+13,sy+16);ctx.scale(dir<0?-1:1,1);
  const l=Math.sin(t*0.5)*2;
  if(v==='fooba'){
    ctx.strokeStyle=SK_INK;ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(-11,-6);ctx.quadraticCurveTo(-20,-14+Math.sin(t*.3)*3,-24,-4);ctx.stroke();
    skLine(-6+l,-3,-6+l,0);skLine(5-l,-3,5-l,0);
    skShape(()=>ctx.ellipse(-1,-8,12,7,0,0,Math.PI*2));skShape(()=>ctx.arc(5,-15,4,0,Math.PI*2));skShape(()=>ctx.ellipse(9,-9,6,5,0,0,Math.PI*2));
    skShape(()=>ctx.rect(8,-12.5,3.5,3.5),1.2);circ(9.7,-10.7,0.8,SK_INK);skShape(()=>ctx.rect(13,-6,2.5,3),1);
    ctx.restore();return;
  }
  const c=VPAL[v]||VPAL.normal;
  ctx.strokeStyle=c.tail;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-11,-6);ctx.quadraticCurveTo(-20,-14+Math.sin(t*.3)*3,-24,-4);ctx.stroke();
  rect(-7+l,-3,3,3,c.tail);rect(4-l,-3,3,3,c.tail);
  ell(-1,-8,12,7,c.rf);ell(9,-9,6,5,c.rh);circ(5,-15,4,c.rh);circ(5,-15,2,c.re);
  if(v==='blue'){circ(-5,-10,2,'#3f5f8e');circ(2,-6,1.6,'#3f5f8e');}
  circ(10,-10,1.5,c.ri);circ(15,-9,1.5,'#e2577a');
  if(v==='fire'){flame(-24,-3,0.6,t);}
  if(v==='snow'){ctx.strokeStyle='#8b1e1e';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(5,-12,5.5,Math.PI*1.1,Math.PI*1.9);ctx.stroke();circ(5,-15,4.4,'#d62828');rect(5,-6,8,2.5,'#d62828');rect(7,-6,2,6,'#2e8b57');}
  ctx.restore();
}
function drawBatRat(sx,sy,dir,t,v='normal'){
  ctx.save();ctx.translate(sx+13,sy+12);ctx.scale(dir<0?-1:1,1);
  const f=Math.sin(t*0.45);
  const wingPath=(dx)=>{ctx.moveTo(-5+dx,-3);ctx.lineTo(-15+dx,-13-f*9);ctx.lineTo(-7+dx,-9-f*5);ctx.lineTo(1+dx,-16-f*9);ctx.lineTo(4+dx,-3);ctx.closePath();};
  if(v==='fooba'){
    skShape(()=>wingPath(-3));
    ctx.strokeStyle=SK_INK;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(-10,2);ctx.quadraticCurveTo(-18,8,-22,0);ctx.stroke();
    skShape(()=>ctx.ellipse(-1,1,11,7,0,0,Math.PI*2));skShape(()=>ctx.arc(6,-6,3.2,0,Math.PI*2));skShape(()=>ctx.arc(9,0,6,0,Math.PI*2));
    skShape(()=>ctx.rect(8,-3,3.5,3.5),1.2);circ(9.7,-1.2,0.8,SK_INK);skShape(()=>ctx.rect(12,3,2.5,3),1);
    skShape(()=>wingPath(2));
    ctx.restore();return;
  }
  const c=VPAL[v]||VPAL.normal;
  const wing=(dx,col)=>{ctx.fillStyle=col;ctx.beginPath();wingPath(dx);ctx.fill();};
  if(v==='fire'){for(let k=0;k<3;k++){const q=(t*0.6+k*7)%20;ctx.save();ctx.globalAlpha=1-q/20;circ(-14-q,2+Math.sin(t*0.3+k)*3,2.5-q*0.08,k%2?'#ffd43b':'#ff6b3a');ctx.restore();}}
  wing(-3,c.w1);
  ctx.strokeStyle=c.tail;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,2);ctx.quadraticCurveTo(-18,8,-22,0);ctx.stroke();
  ell(-1,1,11,7,c.rf);circ(9,0,6,c.rh);circ(6,-6,3.2,c.rh);circ(6,-6,1.6,c.re);
  circ(11,-1,1.6,v==='normal'?'#ff3355':c.ri);circ(15,1,1.5,'#e2577a');rect(-4,7,2,3,c.tail);rect(3,7,2,3,c.tail);
  wing(2,c.w2);
  if(v==='snow'){ctx.fillStyle='#fff';for(const q of [[-8,-8],[-3,-12],[0,-6],[-11,-11]])ctx.fillRect(q[0]-1,q[1]-f*6-1,2,2);circ(6,-6,3.6,'#d62828');}
  ctx.restore();
}
function drawPowerIcon(kind,x,y){
  if(kind==='plunger'){rect(x+9,y+1,4,12,'#c8763a');ctx.fillStyle='#e0452e';ctx.beginPath();ctx.moveTo(x+3,y+21);ctx.lineTo(x+19,y+21);ctx.lineTo(x+14,y+11);ctx.lineTo(x+8,y+11);ctx.closePath();ctx.fill();rect(x+3,y+19,16,2,'#b52a17');}
  else if(kind==='bubble'){ctx.save();ctx.globalAlpha=.55;circ(x+11,y+11,10,'#9be7ff');ctx.restore();ctx.strokeStyle='#e0f8ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+11,y+11,10,0,Math.PI*2);ctx.stroke();circ(x+7,y+7,2.8,'#fff');}
  else{ctx.strokeStyle='#c0c8cf';ctx.lineWidth=2.5;ctx.beginPath();for(let k=0;k<4;k++){ctx.moveTo(x+4,y+17-k*3.5);ctx.lineTo(x+18,y+15-k*3.5);}ctx.stroke();rect(x+2,y+17,18,4,'#e63946');rect(x+2,y+1,18,3,'#e63946');}
}
function drawHopper(sx,sy,t,air,v='normal'){
  const sq=air?1.1:1+Math.max(0,Math.sin(t*0.15))*0.08;
  ctx.save();ctx.translate(sx+14,sy+24);ctx.scale(1/sq,sq);
  if(v==='fooba'){
    skShape(()=>ctx.ellipse(0,-9,14,9,0,0,Math.PI*2));skShape(()=>ctx.ellipse(0,-13,14,8,0,0,Math.PI*2));
    foobaFace(-5,-18,1);
    ctx.restore();return;
  }
  const c=VPAL[v]||VPAL.normal;
  ell(0,-9,14,9,c.zh);ell(0,-13,14,8,c.zb);
  circ(-6,-12,2,c.zh);circ(7,-10,1.6,c.zh);
  if(v==='blue')blueVeins([[-11,-14,-7,-17,-3,-13],[4,-17,8,-14,11,-16]]);
  circ(-3,-15,2.6,'#fff');circ(4,-15,2.6,'#fff');circ(-2.5,-15,1.2,v==='fire'?'#c00':'#222');circ(4.5,-15,1.2,v==='fire'?'#c00':'#222');
  rect(-3,-9,6,2,c.zm);
  if(v==='fire')flame(0,-20,0.9,t);
  if(v==='snow')snowCap(0,-20,10);
  ctx.restore();
}
function drawHuman(sx,sy,t,alpha,shirt){
  ctx.save();ctx.globalAlpha=Math.max(0,alpha);ctx.translate(sx+10,sy+30);
  const w=Math.sin(t*0.4)*3;
  rect(-5,-10,4,10,'#34495e');rect(1,-10,4,10,'#34495e');rect(-7,-22,14,12,shirt);
  rect(-11,-28+w,4,9,'#f1c27d');rect(7,-28-w,4,9,'#f1c27d');
  rect(-5,-31,10,9,'#f1c27d');rect(-5,-33,10,3,'#5a3a1a');rect(-2,-25,5,1.5,'#7a3a2a');rect(-3,-28,2,2,'#222');rect(2,-28,2,2,'#222');
  ctx.restore();
}
function drawMouseKing(sx,sy,face,st,t,inv,sc=1,guard=0){
  ctx.save();if(inv>0&&Math.floor(inv/4)%2)ctx.globalAlpha=0.45;
  ctx.translate(sx+55,sy+100);ctx.scale(face*sc,(st==='crouch'?0.88:1)*sc);
  ctx.strokeStyle='#e89aa8';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-40,-20);ctx.quadraticCurveTo(-95,-10+Math.sin(t*0.1)*12,-82,-62);ctx.stroke();
  ctx.fillStyle='#b3202a';ctx.beginPath();ctx.moveTo(-14,-82);ctx.lineTo(-62,-6);ctx.lineTo(12,-6);ctx.closePath();ctx.fill();
  rect(-62,-12,74,7,'#f4f1de');for(let i=0;i<6;i++)rect(-56+i*12,-11,3,4,'#222');
  const step=st==='walk'?Math.sin(t*0.25)*5:0;
  ell(-20+step,-6,15,7,'#e89aa8');ell(22-step,-6,15,7,'#e89aa8');
  ell(0,-40,44,34,'#8b8b98');ell(10,-36,26,24,'#c9c9d3');
  ell(30,-46,9,15,'#7c7c88');ell(34,-34,7,6,'#e89aa8');
  circ(24,-76,26,'#8b8b98');
  circ(2,-100,18,'#8b8b98');circ(2,-100,11,'#e89aa8');circ(42,-102,16,'#8b8b98');circ(42,-102,9,'#e89aa8');
  ell(46,-70,17,11,'#a3a3ae');circ(62,-72,5,'#e2577a');
  circ(32,-82,6.5,'#fff');circ(34,-82,3.2,'#c1121f');
  ctx.strokeStyle='#2b2b33';ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(22,-94);ctx.lineTo(41,-87);ctx.stroke();
  rect(44,-62,5,8,'#fff');rect(50,-62,5,8,'#fff');
  ctx.strokeStyle='#ddd';ctx.lineWidth=1.5;ctx.beginPath();
  ctx.moveTo(56,-68);ctx.lineTo(80,-75);ctx.moveTo(56,-66);ctx.lineTo(81,-64);ctx.moveTo(56,-64);ctx.lineTo(78,-55);ctx.stroke();
  if(st!=='dead'){
    const hot=guard>0&&!(guard<50&&Math.floor(guard/5)%2);
    if(hot){ctx.save();ctx.globalAlpha=0.35+0.15*Math.sin(t*0.4);circ(24,-122,24,'#ff4d4d');ctx.restore();
      ctx.fillStyle='#d62828';for(const q of [[4,-128,-2,-146],[24,-136,24,-156],[44,-128,50,-146],[14,-120,8,-140],[34,-120,40,-140]]){ctx.beginPath();ctx.moveTo(q[0]-4,q[1]+6);ctx.lineTo(q[2],q[3]);ctx.lineTo(q[0]+4,q[1]+6);ctx.closePath();ctx.fill();}}
    ctx.fillStyle=hot?'#ff4d4d':'#ffd43b';ctx.beginPath();ctx.moveTo(6,-110);ctx.lineTo(6,-130);ctx.lineTo(15,-118);ctx.lineTo(24,-137);ctx.lineTo(33,-118);ctx.lineTo(42,-130);ctx.lineTo(42,-110);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#b07d00';ctx.lineWidth=2;ctx.stroke();
    circ(24,-116,3.5,'#e63946');circ(13,-114,2.4,'#4cc9f0');circ(35,-114,2.4,'#4cc9f0');
  }
  ctx.restore();
}
/* Fooba Jr (and his angry dad, Fooba Sr): drawn like the pencil sketch they came from */
function drawFooba(sx,sy,face,st,t,inv,dizzy,v){
  const SR=!!(v&&v.sr),k=SR?1.5:1,boomT=v&&v.boom||0;
  const INK='#1e1e22',lw=2.6;
  let PAPER=SR?'#ffe6df':'#fbfaf3';
  if(st==='explode'&&Math.floor(t/4)%2)PAPER='#ff9b8a';
  ctx.save();if(inv>0&&inv<500&&Math.floor(inv/4)%2)ctx.globalAlpha=0.45;
  const h=dizzy?96:120,swell=st==='explode'?1+boomT/70*0.35:1;
  ctx.translate(sx+40*k+(st==='explode'?(Math.random()-.5)*boomT/10:0),sy+h*k);ctx.scale(face*0.92*k*swell,(dizzy?0.72:0.92)*k*swell);
  const ln=(pts,w=lw)=>{ctx.strokeStyle=INK;ctx.lineWidth=w;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)ctx.lineTo(pts[i],pts[i+1]);ctx.stroke();};
  const shape=(fn)=>{ctx.beginPath();fn();ctx.fillStyle=PAPER;ctx.fill();ctx.strokeStyle=INK;ctx.lineWidth=lw;ctx.stroke();};
  const run=st==='charge',walk=st==='walk'||st==='windup'||run,sp=run?0.5:0.18;
  const lg=walk?Math.sin(t*sp)*(run?7:4):0;
  if(st==='charge')ctx.rotate(0.18);
  ln([-11+lg,-30,-11+lg,-8]);ln([-5+lg,-30,-5+lg,-8]);
  ln([7-lg,-30,7-lg,-8]);ln([13-lg,-30,13-lg,-8]);
  shape(()=>{ctx.ellipse(-12+lg,-4,10,5,0,0,Math.PI*2);});shape(()=>{ctx.ellipse(14-lg,-4,10,5,0,0,Math.PI*2);});
  shape(()=>{ctx.moveTo(-22,-56);ctx.lineTo(22,-56);ctx.lineTo(32,-28);ctx.lineTo(-32,-28);ctx.closePath();});
  shape(()=>{ctx.arc(-30,-52,6,Math.PI*0.5,Math.PI*1.5);ctx.arc(-30,-60,4,Math.PI*0.5,Math.PI*1.6);});
  const pump=st==='flex'||st==='pound'?Math.abs(Math.sin(t*0.3))*6:st==='intro'||st==='dead'?Math.abs(Math.sin(t*0.15))*4:st==='throw'?-6:Math.sin(t*0.08)*1.5;
  const arm=(sg)=>{ctx.save();ctx.scale(sg,1);
    shape(()=>{ctx.moveTo(22,-80);ctx.quadraticCurveTo(34,-92-pump,44,-82);ctx.lineTo(50,-84);ctx.lineTo(48,-106-pump);ctx.quadraticCurveTo(54,-114-pump,60,-106-pump);
      ctx.lineTo(60,-74);ctx.quadraticCurveTo(46,-66,22,-68);ctx.closePath();});
    ctx.restore();};
  arm(1);arm(-1);
  shape(()=>{ctx.rect(-23,-88,46,34);});
  ctx.fillStyle=INK;ctx.font='bold 10px "Comic Sans MS","Trebuchet MS",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.save();ctx.scale(face,1);ctx.fillText('Fooba',0,-78);ctx.fillText(SR?'Sr':'Fooba',0,-64);ctx.restore();
  ln([-4,-88,-4,-95]);ln([4,-88,4,-95]);
  ctx.save();if(dizzy)ctx.rotate(Math.sin(t*0.2)*0.12);
  shape(()=>{ctx.arc(0,-124,30,0,Math.PI*2);});
  if(SR&&st!=='dead'){ctx.save();ctx.globalAlpha=0.45;circ(-18,-112,6,'#ff5a4a');circ(18,-112,6,'#ff5a4a');ctx.restore();}
  shape(()=>{ctx.rect(-21,-136,16,13);});
  if(dizzy){ctx.save();ctx.translate(-13,-129.5);ctx.rotate(t*0.3);circ(3,0,2.2,INK);ctx.restore();}else circ(-12,-129+(st==='charge'?0:Math.sin(t*0.05)),2.2,INK);
  if(SR&&st!=='dead'){ln([-24,-146,-5,-138],3.4);ln([6,-138,24,-146],3.4);ln([6,-128,22,-126]);}
  else{
    ctx.strokeStyle=INK;ctx.lineWidth=lw;ctx.beginPath();ctx.arc(-14,-139,8,Math.PI*1.15,Math.PI*1.85);ctx.stroke();
    if(st==='dead'){ctx.beginPath();ctx.arc(14,-128,6,Math.PI*1.1,Math.PI*1.9);ctx.stroke();}else ln([6,-128,22,-128]);
    ln([7,-140,20,-142+(st==='flex'?-3:0)]);
  }
  if(SR){
    // bushy mustache + gritted teeth
    shape(()=>{ctx.rect(-12,-110,24,8);});for(const x of [-6,0,6])ln([x,-110,x,-102],1.6);
    ctx.fillStyle=INK;ctx.beginPath();ctx.moveTo(0,-116);ctx.quadraticCurveTo(-10,-122,-20,-112);ctx.quadraticCurveTo(-10,-114,0,-111);ctx.quadraticCurveTo(10,-114,20,-112);ctx.quadraticCurveTo(10,-122,0,-116);ctx.fill();
  }else{
    ln([-14,-110,14,-110]);
    shape(()=>{ctx.rect(-7,-110,7,9);});shape(()=>{ctx.rect(0,-110,7,9);});
  }
  if(st==='dead'){ctx.save();ctx.globalAlpha=0.35;circ(-20,-114,5,'#ff7a8a');circ(20,-114,5,'#ff7a8a');ctx.restore();}
  ctx.restore();
  ctx.restore();
  if(dizzy)for(let q=0;q<3;q++){const an=t*0.15+q*2.1;txt('★',sx+40*k+Math.cos(an)*26*k,sy-14+Math.sin(an)*8,14*k,'#ffd43b');}
}
function drawGas(p){
  const a=Math.min(1,p.life/40)*Math.min(1,(p.max-p.life)/10),sx=p.cx-camX,r=p.r;
  ctx.save();ctx.globalAlpha=0.42*a;
  for(let k=0;k<5;k++){const an=p.rot+k*1.26;circ(sx+Math.cos(an)*r*0.45,p.cy+Math.sin(an)*r*0.35,r*0.62,k%2?'#8bd16a':'#a6e07e');}
  ctx.globalAlpha=0.55*a;circ(sx,p.cy,r*0.5,'#7cc45a');
  ctx.globalAlpha=0.7*a;ctx.strokeStyle='#5a8a3a';ctx.lineWidth=2;
  for(let k=0;k<3;k++){const x=sx-10+k*10,y=p.cy-r*0.7-((F+k*12)%24)*0.6;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+4,y-5,x,y-10);ctx.quadraticCurveTo(x-4,y-15,x,y-20);ctx.stroke();}
  ctx.restore();
}
function drawPoop(x,y,rot,fuse){
  ctx.save();ctx.translate(x+11,y+22);ctx.rotate(rot*0.2);
  const hot=fuse>80&&Math.floor(fuse/4)%2;
  ell(0,-5,11,5.5,hot?'#c0392b':'#6b3f1f');ell(0,-10,8,4.5,hot?'#d9534f':'#7a4a24');ell(0,-15,5,3.5,hot?'#e57373':'#8b5a2b');
  ctx.beginPath();ctx.moveTo(0,-18);ctx.quadraticCurveTo(3,-23,0,-25);ctx.strokeStyle='#8b5a2b';ctx.lineWidth=2.5;ctx.stroke();
  circ(-3,-9,1.6,'#fff');circ(3,-9,1.6,'#fff');circ(-3,-9,0.8,'#111');circ(3,-9,0.8,'#111');
  ctx.strokeStyle='#ddd';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-25);ctx.quadraticCurveTo(4,-29,6,-32);ctx.stroke();
  if(fuse<110){circ(6+Math.random()*2-1,-33,2.5+Math.random()*1.5,Math.floor(fuse/3)%2?'#ffd43b':'#ff6b3a');}
  ctx.restore();
}
function drawCrown(x,y,rot){
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);
  ctx.fillStyle='#ffd43b';ctx.beginPath();ctx.moveTo(-18,10);ctx.lineTo(-18,-10);ctx.lineTo(-9,2);ctx.lineTo(0,-17);ctx.lineTo(9,2);ctx.lineTo(18,-10);ctx.lineTo(18,10);ctx.closePath();ctx.fill();
  circ(0,4,3.5,'#e63946');ctx.restore();
}
function drawVial(x,y){
  const b=Math.sin(F*0.08+x*0.05)*2;
  ctx.save();ctx.globalAlpha=0.35;circ(x+16,y+18+b,11,'#7dffa8');ctx.restore();
  rect(x+13,y+6+b,6,6,'#dfe9ef');rect(x+12,y+4+b,8,3,'#8a5a32');
  circ(x+16,y+19+b,8,'#dfe9ef');circ(x+16,y+20+b,6.5,'#3ddc84');rect(x+13,y+16+b,3,3,'#c9ffe0');
}

/* ---------- drawing: world ---------- */
function drawBG(th,cx){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,th.sky[0]);g.addColorStop(1,th.sky[1]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  if(th.stars){ctx.fillStyle='#fff';for(let i=0;i<70;i++){const sx=((hash(i)*W*1.5-cx*0.04)%W+W)%W;ctx.fillRect(sx,hash(i+50)*H*0.55,2,2);}}
  if(th.moon){circ(650,80,34,'#fff6d0');circ(666,70,30,th.sky[0]);}
  if(th.snow){ctx.fillStyle='rgba(255,255,255,.85)';for(let i=0;i<70;i++){const fx=((hash(i)*W*1.3+Math.sin(F*0.02+i)*20-cx*0.15)%W+W)%W,fy=(hash(i+9)*H+F*(0.5+hash(i+5)))%H;const sz=2+hash(i+2)*2;ctx.fillRect(fx,fy,sz,sz);}}
  if(th.sun){ctx.save();ctx.globalAlpha=0.35;circ(660,80,52,'#fff3b0');ctx.restore();circ(660,80,36,'#fff3b0');}
  for(let L=0;L<2;L++){
    const f=L?0.45:0.2,sp=L?170:230,base=cx*f,first=Math.floor(base/sp)-1,yb=L?H-40:H-90;
    ctx.fillStyle=th.far[L];
    for(let n=first;n<first+W/sp+3;n++){
      const x=n*sp-base,r=hash(n*7+L*13),r2=hash(n*3+L*5+1);
      ctx.fillStyle=th.far[L];
      if(th.bg==='town'){
        const bw=sp-30,bh=100+r*170,by=yb-bh;ctx.fillRect(x,by,bw,H-by);
        if(r2>0.5)ctx.fillRect(x+bw*0.6,by-30,14,30);
        ctx.fillStyle=th.win;ctx.globalAlpha=L?0.55:0.35;
        for(let wy=by+16;wy<yb-10;wy+=28)for(let wx=x+12;wx<x+bw-16;wx+=24)if(hash(wx*0.3+wy)>0.35)ctx.fillRect(wx,wy,10,14);
        ctx.globalAlpha=1;
      }else if(th.bg==='pipes'){
        ctx.fillRect(x+sp*0.3,0,34,H);ctx.fillRect(x+sp*0.3-5,80+r*200,44,12);
        ctx.fillRect(x,120+r2*220,sp,22);
        ctx.fillStyle=th.win;ctx.globalAlpha=0.3;ctx.fillRect(x+sp*0.3+6,0,6,H);ctx.globalAlpha=1;
      }else if(th.bg==='hills'){
        ctx.beginPath();ctx.ellipse(x+sp/2,yb+30,sp*0.85,90+r*110,0,0,Math.PI*2);ctx.fill();
        if(L&&r2>0.6){rect(x+sp*0.4,yb-60-r*40,26,24,'#f4f1de');rect(x+sp*0.4+4,yb-44-r*40,8,8,'#b5563a');}
      }else if(th.bg==='cave'){
        ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+50,0);ctx.lineTo(x+25,70+r*120);ctx.closePath();ctx.fill();
        ctx.beginPath();ctx.ellipse(x+sp/2,yb+40,sp*0.6,60+r2*80,0,0,Math.PI*2);ctx.fill();
        if(L&&r>0.5){circ(x+sp/2,yb-r2*60,3,'#ffcc33');circ(x+sp/2+10,yb-r2*60,3,'#ffcc33');}
      }else if(th.bg==='gym'){
        ctx.fillRect(x,yb-200,sp-20,H);ctx.fillStyle=th.win;ctx.globalAlpha=L?0.5:0.3;
        ctx.fillRect(x+20,yb-170,sp-60,60);ctx.globalAlpha=1;
        if(L){rect(x+30,yb-60,sp-80,6,'#888');rr(x+22,yb-72,14,30,3,'#2b2b33');rr(x+sp-72,yb-72,14,30,3,'#2b2b33');}
      }else{
        const th2=200+r*140,tx=x+20;ctx.fillRect(tx,yb-th2,64,H);
        for(let k=0;k<4;k++)ctx.fillRect(tx-4+k*18,yb-th2-14,12,14);
        ctx.fillStyle=th.win;ctx.globalAlpha=0.6;ctx.fillRect(tx+26,yb-th2+40,10,22);ctx.globalAlpha=1;
        if(L){rect(tx+18,yb-th2+80,28,40,'#c9a24a');circ(tx+32,yb-th2+96,6,th.far[L]);}
      }
    }
  }
}
function drawLiquid(){
  const c0=Math.max(0,Math.floor(camX/T)),c1=Math.min(lvl.w-1,Math.floor((camX+W)/T)+1);
  for(let x=c0;x<=c1;x++)if(lvl.m[LH()-1][x]==='~'){
    const px=x*T-camX,top=(LH()-2)*T+12+Math.sin((x*T+F*2)/20)*3;
    rect(px,top,T+1,H-top,'#ffb627');rect(px,top,T+1,5,'#ffe08a');
    if(hash(x+Math.floor(F/40))>0.7)circ(px+16,top+14+(F%40)*0.3,3,'#ffe08a');
  }
}
function drawTiles(th){
  const c0=Math.max(0,Math.floor(camX/T)),c1=Math.min(lvl.w-1,Math.floor((camX+W)/T)+1);
  const r0=Math.max(0,Math.floor(camY/T)),r1=Math.min(LH()-1,Math.floor((camY+H)/T)+1);
  for(let y=r0;y<=r1;y++)for(let x=c0;x<=c1;x++){
    const c=lvl.m[y][x];if(c===' '||c==='~')continue;
    drawTile(c,Math.round(x*T-camX),y*T,th,x,y);
    if(lvl.ice&&c==='#'&&tileAt(x,y-1)!=='#'){const px=Math.round(x*T-camX),py=y*T;rect(px,py,T,11,'#cdeeff');rect(px,py,T,3,'#ffffff');ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.moveTo(px+6+(F*0.2+x*9)%20,py+4);ctx.lineTo(px+11+(F*0.2+x*9)%20,py+4);ctx.lineTo(px+7+(F*0.2+x*9)%20,py+9);ctx.lineTo(px+2+(F*0.2+x*9)%20,py+9);ctx.fill();}
  }
}
function drawTile(c,px,py,th,x,y){
    if(c==='#'){
      rect(px,py,T,T,th.dirt);
      if(tileAt(x,y-1)!=='#'||y===0&&false){rect(px,py,T,9,th.top);rect(px+4,py+9,6,3,th.top);rect(px+18,py+9,8,4,th.top);rect(px,py,T,2,'rgba(255,255,255,.25)');}
      else{ctx.fillStyle='rgba(0,0,0,.15)';if(hash(x*31+y)>.5)ctx.fillRect(px+6,py+8,5,4);if(hash(x*17+y*3)>.6)ctx.fillRect(px+20,py+20,6,4);}
    }else if(c==='='){
      rect(px,py,T,T,th.brick);ctx.fillStyle='rgba(0,0,0,.25)';
      ctx.fillRect(px,py+15,T,2);ctx.fillRect(px,py+30,T,2);ctx.fillRect(px+15,py,2,15);ctx.fillRect(px+7,py+17,2,13);ctx.fillRect(px+24,py+17,2,13);
      rect(px,py,T,3,'rgba(255,255,255,.2)');
    }else if(c==='P'){
      rect(px,py,T,T,'#3fa34d');rect(px+4,py,6,T,'#6fd27a');rect(px+T-6,py,6,T,'#2b7a36');
      if(tileAt(x,y-1)!=='P'){rect(px-3,py,T+6,12,'#4cbf5a');rect(px-3,py,T+6,3,'#8fe39a');}
    }else if(c==='^'){
      rect(px+2,py+20,T-4,12,'#aab4bd');for(let k=0;k<4;k++)rect(px+6+k*6,py+23,3,3,'#5b6670');
      ctx.fillStyle='#d7dee4';for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(px+2+k*7,py+20);ctx.lineTo(px+5.5+k*7,py+8);ctx.lineTo(px+9+k*7,py+20);ctx.fill();}
    }else if(c==='N'||c==='n'){
      const u=c==='n',por=u?'#c3cad0':'#ffffff',sh=u?'#9aa4ad':'#d5dde3';
      const yy=py+(sinkBump&&sinkBump.tx===x&&sinkBump.ty===y?-Math.sin(sinkBump.t/12*Math.PI)*8:0);
      rect(px+13,yy,4,9,'#b8c2cc');rect(px+13,yy,12,3,'#cfd6dc');rect(px+22,yy,3,6,'#9aa4ad');circ(px+10,yy+3,2.6,u?'#8a8f99':'#e63946');
      rr(px+1,yy+8,30,6,2,por);
      ctx.fillStyle=por;ctx.beginPath();ctx.moveTo(px+3,yy+14);ctx.quadraticCurveTo(px+16,yy+36,px+29,yy+14);ctx.closePath();ctx.fill();
      rect(px+3,yy+14,26,2,sh);
      if(!u){ctx.save();ctx.globalAlpha=0.3+0.2*Math.sin(F*0.12);circ(px+16,yy+16,15,'#9be7ff');ctx.restore();txt('?',px+16,yy+22,14,'#3a86ff');}
      else if(F%50<25)circ(px+23.5,yy+8+(F%50)*0.5,1.6,'#7fd3ff');
    }else if(c==='W'||c==='w'){
      const u=c==='w',por=u?'#c3cad0':'#ffffff',sh=u?'#9aa4ad':'#d5dde3';
      rr(px+3,py+2,11,18,3,por);rect(px+3,py+16,11,3,sh);rect(px+9,py+5,4,2,'#9aa4ad');
      rr(px+6,py+15,24,9,5,por);rect(px+6,py+14,24,3,u?'#aab4bd':'#7fd3ff');rect(px+8,py+20,20,2,sh);
      rr(px+11,py+23,13,9,2,por);rect(px+11,py+29,13,3,sh);
      if(!u){ctx.save();ctx.globalAlpha=0.35+0.2*Math.sin(F*0.12);circ(px+18,py+6,14,'#9be7ff');ctx.restore();txt('?',px+18,py-14+Math.sin(F*0.1)*3,18,'#7fd3ff');}
    }else if(c==='o')drawVial(px,py);
    else if(c==='h'){const b=Math.sin(F*0.1)*2;heart(px+16,py+8+b,18,'#ff4d6d');}
    else if(c==='K'){
      rect(px+14,py-34,4,66,'#ddd');const on=checkpoint&&checkpoint.tx===x;
      ctx.fillStyle=on?'#3ddc84':'#8a8f99';ctx.beginPath();ctx.moveTo(px+18,py-34);ctx.lineTo(px+40,py-26+Math.sin(F*0.1)*2);ctx.lineTo(px+18,py-18);ctx.fill();
    }
}
function drawGoal(){
  if(!lvl.goal)return;
  if(boss){const g=lvl.goal,px=g.x-camX+16,py=g.y+T-12;rr(px-11,py-4,22,18,4,'#8a8f99');ctx.strokeStyle='#8a8f99';ctx.lineWidth=4;ctx.beginPath();ctx.arc(px,py-4,7,Math.PI,0);ctx.stroke();circ(px,py+4,3,'#2b2b33');}const g=lvl.goal,px=g.x-camX-8,top=g.y+T;
  rect(px,top,48,g.h-T,'#5b6670');rect(px+6,top,8,g.h-T,'#8a96a1');rect(px-4,top,56,12,'#6f7c88');
  ctx.save();ctx.translate(px+24,top-12);ctx.rotate(state==='clear'?stateT*0.2:Math.sin(F*0.05)*0.1);
  ctx.strokeStyle='#e63946';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,16,0,Math.PI*2);ctx.stroke();
  for(let k=0;k<4;k++){ctx.rotate(Math.PI/2);rect(-2,0,4,16,'#e63946');}circ(0,0,5,'#b71c2b');ctx.restore();
  ctx.save();ctx.font='14px "Lilita One",system-ui';ctx.textAlign='center';ctx.fillStyle='#fff';ctx.fillText('SHUT-OFF',px+24,top-38);ctx.restore();
  if(state!=='clear'&&Math.floor(F/20)%2){ctx.save();ctx.globalAlpha=0.5;circ(px+24,top-12,24,'#ffc93c');ctx.restore();}
}
function drawParts(){
  for(const p of parts){
    const sx=p.x-camX;
    if(p.k==='spark'){ctx.save();ctx.globalAlpha=Math.min(1,p.life/20);rect(sx,p.y,4,4,p.c);ctx.restore();}
    else if(p.k==='text')txt(p.s,sx,p.y,18,p.c);
    else if(p.k==='cured'){drawHuman(sx,p.y,F,p.life/40,p.shirt);if(p.life>60){ctx.save();ctx.globalAlpha=.6;circ(sx+10,p.y+10,18+(110-p.life)*0.4,'rgba(255,255,200,.25)');ctx.restore();}}
    else if(p.k==='poof'){ctx.save();ctx.globalAlpha=p.life/25;circ(sx,p.y,14+(25-p.life),'#ddd');ctx.restore();}
    else if(p.k==='crown')drawCrown(sx,p.y,p.rot);
    else if(p.k==='cap')drawCap(sx,p.y,p.rot*2);
    else if(p.k==='boom'){const q=1-p.life/(p.r>100?30:24);ctx.save();ctx.globalAlpha=Math.max(0,1-q);circ(sx,p.y,p.r*(0.3+q*0.7),'#ff9b54');circ(sx,p.y,p.r*(0.2+q*0.5),'#ffd43b');ctx.restore();}
    else if(p.k==='scrap'){ctx.save();ctx.translate(sx,p.y);ctx.rotate(p.rot*3);rect(-5,-4,10,8,'#fbfaf3');ctx.strokeStyle='#1e1e22';ctx.lineWidth=1.2;ctx.strokeRect(-5,-4,10,8);ctx.restore();}
    else if(p.k==='steam'){ctx.save();ctx.globalAlpha=p.life/50;circ(sx,p.y,6+(40-p.life)*0.3,'#e8e8ec');ctx.restore();}
    else if(p.k==='dust'){ctx.save();ctx.globalAlpha=p.life/30;circ(sx,p.y,3+(22-p.life)*0.35,'#e9dfcc');ctx.restore();}
    else if(p.k==='conf'){rect(p.x,p.y,6,10,p.c);}
  }
}
function drawHUD(){
  rect(0,0,W,36,'rgba(20,10,4,.55)');
  const label=custom?(edName||'My level').toUpperCase():stg().kind==='level'?`LEVEL ${stg().n}: ${stageName(levelIdx).toUpperCase()}`:stageLabel(levelIdx);
  txt(label,12,18,18,'#ffc93c','left');
  for(let i=0;i<3;i++)heart(W/2-30+i*30,8,18,i<P.hp?'#ff4d6d':'rgba(255,255,255,.2)');
  if(P.power){drawPowerIcon(P.power,W/2+66,7);rr(W/2+92,13,70,10,4,'rgba(255,255,255,.2)');
    rr(W/2+92,13,70*P.powerT/P.powerMax,10,4,P.powerT<180&&Math.floor(F/8)%2?'#ff4d6d':'#7fd3ff');}
  drawVial(W-230,2);txt('x'+vials,W-192,18,18,'#fff','left');
  drawPlumber(W-128,4,1,0,false,0.8);txt('x'+Math.max(0,lives),W-104,18,18,'#fff','left');
  txt(String(score).padStart(6,'0'),W-12,18,16,'#fff','right');
}
function drawBossBar(){
  if(!boss||boss.sleep||boss.state==='drop'||boss.state==='gone')return;
  const w=360,x=W/2-w/2,y=448;
  rr(x-4,y-4,w+8,22,6,'rgba(0,0,0,.6)');rr(x,y,w*Math.max(0,boss.hp)/boss.max,14,4,boss.hp<=boss.max/2?'#e63946':'#ffd43b');
  txt(boss.kind==='fooba'?'FOOBA JR':boss.kind==='sr'?'FOOBA SR':boss.kind==='folaf'?'FOLAF':'MOUSE KING',W/2,y-16,16,'#ffd43b');
}
function panel(h=180){rr(W/2-260,H/2-h/2,520,h,18,'rgba(30,16,6,.85)');}

function drawWorld(){
  const th=curTheme();
  drawBG(th,camX);ctx.save();ctx.translate(0,-Math.round(camY));drawLiquid();drawTiles(th);drawGoal();
  for(const e of enemies){const sx=e.x-camX;
    if(e.type==='E')drawCheeseZombie(sx,e.y,e.dir,e.t,e.v);else if(e.type==='R')drawRat(sx,e.y,e.dir,e.t,e.v);else if(e.type==='B')drawBatRat(sx,e.y,e.dir,e.t,e.v);else drawHopper(sx,e.y,e.t,!e.onGround,e.v);}
  if(boss){const b=boss;let sc=1;
    if(b.state==='dead'&&b.kind==='king')sc=Math.max(0.25,1-b.t/120);
    if(b.sleep&&Math.floor(F/40)%2===0)txt('Z z z',b.x-camX+b.w/2+30,b.y-20-(F%40)*0.3,18,'#fff');
    if(b.kind==='fooba'){if(b.state!=='gone')drawFooba(b.x-camX,b.y,b.face,b.state,F,b.inv,b.state==='dizzy',{boom:b.state==='explode'?b.t:0});}
    else if(b.kind==='folaf'){const fsx=b.x-camX,fl=b.inv>0&&b.inv<500&&Math.floor(b.inv/4)%2;ctx.save();if(fl)ctx.globalAlpha=0.45;
      if(b.state==='roll'&&b.t>=30)drawCroissantBall(fsx+b.w/2,b.y+b.h/2,b.h/2+4,b.rot,b.face);
      else{const cur=b.state==='roll';if(b.state==='powerup'&&Math.floor(b.t/4)%2){ctx.globalAlpha=0.55;}
        drawBear(fsx+b.w/2-10,b.y+b.h-30,b.state==='powerup'?(Math.floor(b.t/6)%2?1:-1):b.face,{mode:(b.state==='dead'||b.state==='storm'||b.state==='powerup')?'cheer':b.state==='slam'?'jump':(b.state==='walk'?'walk':'idle'),t:F,walk:F*0.2,skin:'folaf',hero:b.hero&&b.state!=='dead'||(b.state==='powerup'&&b.t>=45),angry:b.state!=='dead',sq:cur?Math.min(0.3,b.t/60):0},2.4);}
      ctx.restore();if(b.state==='stunned')for(let k=0;k<4;k++){const an=F*0.16+k*1.57;txt('★',fsx+b.w/2+Math.cos(an)*30,b.y-12+Math.sin(an)*8,16,'#ffd43b');}}
    else if(b.kind==='sr')drawFooba(b.x-camX,b.y,b.face,b.state,F,b.inv,b.state==='dizzy',{sr:1});
    else{const wob=b.state==='stunned'?Math.sin(F*0.35)*3:0;drawMouseKing(b.x-camX+(1-sc)*55+wob,b.y+(1-sc)*100,b.face,(b.state==='summon'||b.state==='fart')?'crouch':b.state,F,b.state==='dead'?(b.t<120?b.t:0):b.inv,sc,b.guard||0);
      if(b.state==='stunned')for(let k=0;k<4;k++){const an=F*0.16+k*1.57;txt('★',b.x-camX+55+b.face*20+Math.cos(an)*34,b.y-38+Math.sin(an)*9,18,'#ffd43b');}}}
  for(const p of projs){ctx.save();ctx.translate(p.x-camX+p.w/2,p.y+p.h/2);ctx.rotate(p.rot);
    if(p.type==='wedge'){ctx.fillStyle='#ffc93c';ctx.beginPath();ctx.moveTo(-9,7);ctx.lineTo(9,7);ctx.lineTo(-9,-8);ctx.closePath();ctx.fill();circ(-4,2,2,'#e0a82e');}
    else if(p.type==='gas'){ctx.restore();drawGas(p);continue;}
    else if(p.type==='bigsnow'){ctx.restore();const sx=p.x-camX+20;
      const near=p.delay>0?1-p.delay/80:Math.min(1,(p.y+p.h)/Math.max(1,p.gy));ctx.save();ctx.globalAlpha=0.25+0.35*near;ell(sx,p.gy-2,8+16*near,4+3*near,'#3b6b8a');ctx.restore();
      if(p.delay<=0){ctx.save();ctx.translate(sx,p.y+20);ctx.rotate(p.rot);circ(0,0,20,'#ffffff');circ(-6,-6,8,'#eef8ff');ctx.strokeStyle='#a8d0e6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,20,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(4,4,12,0.3,1.6);ctx.stroke();ctx.restore();}
      continue;}
    else if(p.type==='poop'){ctx.restore();drawPoop(p.x-camX,p.y,p.rot,p.fuse);continue;}
    else if(p.type==='bell'){rect(-10,-2,20,4,'#888');rr(-15,-7,7,14,2,'#2b2b33');rr(8,-7,7,14,2,'#2b2b33');}
    else if(p.type==='snowball'){circ(0,0,8,'#ffffff');circ(-2,-2,3,'#e8f6ff');ctx.strokeStyle='#b5dbef';ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(0,0,8,0,Math.PI*2);ctx.stroke();}
    else if(p.type==='wave'&&p.ice){ctx.rotate(-p.rot);ctx.save();ctx.globalAlpha=0.85;ctx.fillStyle='#d6f0ff';ctx.beginPath();ctx.moveTo(-13,10);ctx.lineTo(-6,-14);ctx.lineTo(0,2);ctx.lineTo(6,-18);ctx.lineTo(13,10);ctx.closePath();ctx.fill();ctx.restore();ctx.strokeStyle='#7fb8dd';ctx.lineWidth=1.5;ctx.stroke();}
    else if(p.type==='wave'){ctx.rotate(-p.rot);ctx.save();ctx.globalAlpha=0.8;ctx.fillStyle='#fbfaf3';ctx.beginPath();ctx.moveTo(-13,10);ctx.quadraticCurveTo(0,-18,13,10);ctx.closePath();ctx.fill();ctx.restore();ctx.strokeStyle='#1e1e22';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-13,10);ctx.quadraticCurveTo(0,-18,13,10);ctx.stroke();}
    else{circ(0,0,11,'#e8a420');circ(0,0,8,'#ffc93c');rect(-1,-8,2,16,'#e0a82e');rect(-8,-1,16,2,'#e0a82e');}
    ctx.restore();}
  for(const it of items){if(P.power&&state==='play')txt('+1000',it.x-camX+11,it.y-12+Math.sin(F*0.15)*2,13,'#ffd43b');ctx.save();ctx.globalAlpha=0.4;circ(it.x-camX+11,it.y+11,15+Math.sin(F*0.2)*2,'#fff');ctx.restore();drawPowerIcon(it.kind,it.x-camX,it.y);}
  for(const s of shots){ctx.save();ctx.translate(s.x-camX+7,s.y+5);ctx.rotate(s.rot*s.face);if(skin==='folaf'){circ(0,0,7.5,'#bfe9ff');circ(-2.5,-2.5,3,'#ffffff');ctx.strokeStyle='#7fb8dd';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,7.5,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-4,3);ctx.lineTo(4,-3);ctx.moveTo(-4,-3);ctx.lineTo(4,3);ctx.stroke();ctx.restore();if(F%3===0)parts.push({k:'spark',x:s.x+7,y:s.y+5,vx:-s.vx*0.1,vy:(Math.random()-.5),g:0,life:14,c:'#d6f0ff'});continue;}rect(-8,-1.5,12,3,'#c8763a');
    ctx.fillStyle='#e0452e';ctx.beginPath();ctx.moveTo(3,-2);ctx.lineTo(9,-6);ctx.lineTo(9,6);ctx.lineTo(3,2);ctx.fill();ctx.restore();}
  const px=P.x-camX;
  if(!custom&&stg()&&stg().kind==='sub'&&state==='play'&&F%7===0)parts.push({k:'spark',x:P.x+4+Math.random()*12,y:P.y+P.h-2,vx:(Math.random()-.5),vy:-Math.random()*1.5,g:0.05,life:18,c:'#7dffa8'});
  if(P.power==='spring'&&state==='play'){ctx.strokeStyle='#c0c8cf';ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<3;k++){ctx.moveTo(px+2,P.y+31+k*3);ctx.lineTo(px+18,P.y+30+k*3);}ctx.stroke();}
  if(!(P.inv>0&&Math.floor(P.inv/5)%2&&state==='play')){const md=state==='dead'?'dead':!P.onGround?(P.vy<0?'jump':'fall'):((P.walking||Math.abs(P.vx)>1.5)?'walk':'idle');
    drawBear(px,P.y,P.face,{mode:md,t:state==='dead'?stateT:(md==='idle'?P.idleT:F),walk:P.anim,vy:P.vy,sq:P.sq,skin},1.3);}
  if(P.power==='bubble'&&state==='play'&&!(P.powerT<120&&Math.floor(F/6)%2)){
    ctx.save();ctx.globalAlpha=0.25;circ(px+10,P.y+12,27,'#9be7ff');ctx.restore();
    ctx.strokeStyle='rgba(224,248,255,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px+10,P.y+12,27,0,Math.PI*2);ctx.stroke();circ(px,P.y,4,'rgba(255,255,255,.8)');}
  if(P.power==='plunger'&&state==='play'&&F%10===0)sparks(P.x+(P.face>0?26:-6),P.y+14,'#ffd43b',1);
  drawParts();
  ctx.restore();
}

/* ---------- screens ---------- */
function drawTitle(){
  drawBG(THEMES[0],F*0.6);
  rect(0,H-64,W,64,'#8a5a32');rect(0,H-64,W,10,'#5cae3c');
  ctx.save();ctx.globalAlpha=0.9;rr(90,40,620,150,20,'rgba(40,20,6,.75)');ctx.restore();
  txt('CHRISTMASY',W/2,78,40,'#4a9fe8');
  txt('vs. THE CHEESE PLAGUE',W/2,124,44,'#ffc93c');
  ctx.save();ctx.font='16px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';
  ctx.fillText('Something in the pipes is turning the people of Chinville into CHEESE.',W/2,160);ctx.restore();
  drawPlumber(150,H-94-Math.sin(bearHop/16*Math.PI)*14,1,F*0.15,false,1.8,bearHop>0?'cheer':undefined);
  drawCheeseZombie(260,H-92,-1,F);drawCheeseZombie(320,H-92,-1,F+20);
  drawMouseKing(560,H-64-100,-1,'walk',F,0,1);
  if(Math.floor(F/30)%2)txt('PRESS SPACE OR TAP TO START',W/2,236,26,'#fff');
  if(saved>0){const b=CONTBTN;rr(b.x,b.y+3,b.w,b.h,10,'#1f7a4a');rr(b.x,b.y,b.w,b.h,10,'#3ddc84');txt(`CONTINUE: ${stageLabel(Math.min(saved,BOSS_IDX))} (C)`,b.x+b.w/2,b.y+b.h/2,18,'#fff');}
  const tb=titleBtns();
  if(tb.sel){const b=tb.sel;rr(b.x,b.y+3,b.w,b.h,10,'#9a5d12');rr(b.x,b.y,b.w,b.h,10,'#ffc93c');txt('LEVEL SELECT (L)',b.x+b.w/2,b.y+b.h/2,19,'#fff');}
  if(tb.build){const b=tb.build;rr(b.x,b.y+3,b.w,b.h,10,'#1f6b62');rr(b.x,b.y,b.w,b.h,10,'#2a9d8f');txt('LEVEL BUILDER (B)',b.x+b.w/2,b.y+b.h/2,19,'#fff');}
  if(folafOn){const b=SKINBTN;rr(b.x,b.y+3,b.w,b.h,10,'#1f4f7a');rr(b.x,b.y,b.w,b.h,10,'#4a9fe8');txt('SKIN: '+(skin==='folaf'?'FOLAF':'CHRISTMASY')+' (Q)',b.x+b.w/2,b.y+b.h/2,15,'#fff');}
  {const b=CREDBTN;rr(b.x,b.y+3,b.w,b.h,10,'#5a3a1a');rr(b.x,b.y,b.w,b.h,10,'#8a5a32');txt('CREDITS',b.x+b.w/2,b.y+b.h/2,17,'#fff');}
  if(cheatMsg>0&&Math.floor(cheatMsg/8)%4)txt('SECRET UNLOCKED: LEVEL SELECT + LEVEL BUILDER!',W/2,280,19,'#7dffa8');
}
function drawEntity(c,px,py){
  const v=state==='build'?variantFor(THEMES[edTheme],{x:px+edCam,y:py}):'normal';
  if(c==='E')drawCheeseZombie(px+4,py+4,-1,F,v);
  else if(c==='R')drawRat(px+3,py+16,-1,F,v);
  else if(c==='J')drawHopper(px+2,py+8,F,false,v);
  else if(c==='B')drawBatRat(px+3,py+7,-1,F,v);
  else if(c==='S')drawBear(px+6,py+2,1,{mode:'idle',t:F});
  else if(c==='M')drawMouseKing(px+16-55,py+32-100,-1,'walk',F,0,0.55);
  else if(c==='U')sprite(px+16,py+32,0.6,()=>drawFooba(-40,-120,-1,'flex',F,0,false));
  else if(c==='F'){rect(px+8,py+18,16,14,'#5b6670');rect(px+5,py+16,22,5,'#6f7c88');
    ctx.strokeStyle='#e63946';ctx.lineWidth=4;ctx.beginPath();ctx.arc(px+16,py+9,8,0,Math.PI*2);ctx.stroke();circ(px+16,py+9,3,'#b71c2b');}
}
function drawToolIcon(t,b,th){
  ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();
  if(t==='erase'){ctx.strokeStyle='#ff4d6d';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(b.x+10,b.y+10);ctx.lineTo(b.x+b.w-10,b.y+b.h-10);ctx.moveTo(b.x+b.w-10,b.y+10);ctx.lineTo(b.x+10,b.y+b.h-10);ctx.stroke();}
  else if(t==='K'){ctx.translate(b.x+8,b.y+2+34*0.52);ctx.scale(0.52,0.52);drawTile('K',0,0,th,-99,-99);}
  else if(t==='M'){drawMouseKing(b.x+18-55,b.y+b.h-2-100,-1,'walk',F,0,0.3);}
  else if(t==='U'){sprite(b.x+18,b.y+b.h-2,0.27,()=>drawFooba(-40,-120,1,'flex',F,0,false));}
  else{ctx.translate(b.x+3,b.y+5);ctx.scale(0.9,0.9);if('ERJBSF'.includes(t))drawEntity(t,0,0);else drawTile(t,0,0,th,-99,-99);}
  ctx.restore();
}
function btn(b,label,col,size=16){rr(b.x,b.y+2,b.w,b.h,8,'rgba(0,0,0,.35)');rr(b.x,b.y,b.w,b.h,8,col);txt(label,b.x+b.w/2,b.y+b.h/2,size,'#fff');}
function drawBuilder(){
  const th=THEMES[edTheme];
  lvl={m:edM,w:ED_W,h:ED_H};checkpoint=null;camX=edCam;
  drawBG(th,edCam);
  ctx.save();ctx.scale(ES,ES);
  const c0=Math.floor(edCam/T),c1=Math.min(ED_W-1,c0+Math.ceil(W/ES/T)+1);
  ctx.translate(0,-edCamY);
  const r0=Math.max(0,Math.floor(edCamY/T)),r1=Math.min(ED_H-1,r0+Math.ceil(EH/ES/T)+1);
  rect(0,ED_H*T-2,W/ES,2,'rgba(0,0,0,.3)');
  const big=[];
  for(let y=r0;y<=r1;y++)for(let x=c0;x<=c1;x++){const c=edM[y][x];if(c===' ')continue;
    const px=x*T-edCam,py=y*T;if(c==='Y'||c==='H'){ctx.save();ctx.globalAlpha=0.38;drawTile(c==='Y'?'W':'N',px,py,th,x,y);ctx.restore();ctx.save();ctx.setLineDash([4,3]);ctx.strokeStyle='#ffd43b';ctx.lineWidth=2;ctx.strokeRect(px+2,py+2,T-4,T-4);ctx.restore();txt('?',px+16,py+16,15,'#ffd43b');}
    else if(c==='M'||c==='U')big.push([c,px,py]);else if('ERJBSF'.includes(c))drawEntity(c,px,py);else drawTile(c,px,py,th,x,y);}
  for(const q of big)drawEntity(q[0],q[1],q[2]);
  ctx.strokeStyle='rgba(255,255,255,.13)';ctx.lineWidth=1;ctx.beginPath();
  for(let x=c0;x<=c1+1;x++){ctx.moveTo(x*T-edCam+0.5,r0*T);ctx.lineTo(x*T-edCam+0.5,(r1+1)*T);}
  for(let y=r0;y<=r1+1;y++){ctx.moveTo(0,y*T+0.5);ctx.lineTo(W/ES,y*T+0.5);}ctx.stroke();
  if(ptr.y>30&&ptr.y<EH&&ptr.x>=0){const gx=Math.floor((ptr.x/ES+edCam)/T),gy=Math.floor((ptr.y/ES+edCamY)/T);
    ctx.strokeStyle=edTool==='erase'?'#ff4d6d':'#fff';ctx.lineWidth=3;ctx.strokeRect(gx*T-edCam+1.5,gy*T+1.5,T-3,T-3);}
  ctx.restore();
  // top bar
  rect(0,0,W,30,'rgba(20,10,4,.78)');
  const ttl=edName?edName.toUpperCase().slice(0,14):'LEVEL BUILDER';txt(ttl,10,16,17,'#ffc93c','left');const ttlW=ctx.measureText(ttl).width;
  ctx.font='14px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';ctx.fillStyle='#fff3d6';
  ctx.fillText('Tool: '+TOOLNAME[edTool],Math.max(148,ttlW+24),16);
  btn(EB.save,'SAVE / SHARE','#3a86ff',14);
  btn(EB.theme,'THEME '+(edTheme+1),'#2a9d8f',14);
  btn(EB.clear,clearArm>0?'TAP TO CONFIRM':'CLEAR ALL',clearArm>0?'#e63946':'#8a5a32',clearArm>0?12:14);
  // scroll position bar
  const vis=W/ES,tot=ED_W*T;rect(0,EH-4,W,4,'rgba(0,0,0,.4)');rect(edCam/tot*W,EH-4,vis/tot*W,4,'#ffc93c');
  const visH=EH/ES,totH=ED_H*T,barH=EH-34;rect(W-5,30,5,barH,'rgba(0,0,0,.4)');rect(W-5,30+edCamY/totH*barH,5,visH/totH*barH,'#ffc93c');
  btn(EB.up,'▲','rgba(106,74,40,.9)',15);btn(EB.left,'◀','rgba(106,74,40,.9)',15);btn(EB.down,'▼','rgba(106,74,40,.9)',15);btn(EB.right,'▶','rgba(106,74,40,.9)',15);
  // toolbar
  rect(0,EH,W,H-EH,'#2a1a0c');
  const selT=edTool==='Y'?'W':edTool==='H'?'N':edTool,hidOn=edTool==='Y'||edTool==='H';
  TOOLS.forEach((t,i)=>{const b=toolRect(i);rr(b.x,b.y,b.w,b.h,7,t===selT?'#ffc93c':'#4a321c');if(t===selT)rr(b.x+2,b.y+2,b.w-4,b.h-4,6,'#6a4a28');if(t===selT&&hidOn){ctx.save();ctx.globalAlpha=0.4;drawToolIcon(t,b,th);ctx.restore();txt('?',b.x+b.w/2,b.y+b.h/2,18,'#ffd43b');}else drawToolIcon(t,b,th);});
  btn(EB.play,'PLAY','#3ddc84',18);btn(EB.exit,'MENU','#8a5a32',16);
  if(edMsg){panel(90);txt(edMsg.s,W/2,H/2,26,'#ffc93c');}
}
/* ================= CUTSCENES ================= */
const SKIPBTN={x:684,y:12,w:104,h:34};
let cut=null;
function startCut(id,after){cut={id,i:0,t:0,after};go('cut');}
function endCut(){const a=cut.after;cut=null;a();}
function nextScene(){cut.i++;cut.t=0;if(cut.i>=CUTS[cut.id].length)endCut();}
function updateCut(){
  const sc=CUTS[cut.id][cut.i];cut.t++;
  if(pressed.Escape||(pressed.Click&&inBox(SKIPBTN))){endCut();return;}
  if(sc.tick)sc.tick(cut.t);
  const typed=Math.min(sc.text.length,Math.floor(cut.t*1.4));
  if(kOK()&&cut.t>8){if(typed<sc.text.length)cut.t=Math.ceil(sc.text.length/1.4)+1;else nextScene();}
  else if(cut.t>=sc.dur)nextScene();
}
function wrapLines(str,maxW){const words=str.split(' '),out=[];let line='';
  for(const w of words){const tr=line?line+' '+w:w;if(ctx.measureText(tr).width>maxW&&line){out.push(line);line=w;}else line=tr;}if(line)out.push(line);return out;}
function drawCut(){
  const sc=CUTS[cut.id][cut.i],t=cut.t;
  sc.draw(t);
  if(sc.text){
    const shown=sc.text.slice(0,Math.floor(t*1.4));
    ctx.font='18px system-ui,sans-serif';const lines=wrapLines(sc.text,660);
    const bh=24+lines.length*24;rr(40,H-bh-14,720,bh,14,'rgba(20,10,4,.82)');
    ctx.fillStyle='#fff3d6';ctx.textAlign='left';ctx.textBaseline='top';
    let left=shown.length;lines.forEach((ln,k)=>{const part=ln.slice(0,Math.max(0,left));left-=ln.length+1;ctx.fillText(part,64,H-bh-14+14+k*24);});
    if(shown.length>=sc.text.length&&Math.floor(F/25)%2)txt('▼',738,H-30,14,'#ffc93c');
  }
  const b=SKIPBTN;rr(b.x,b.y,b.w,b.h,10,'rgba(0,0,0,.45)');txt('SKIP ▶▶',b.x+b.w/2,b.y+b.h/2,16,'#fff');
  // scene dots
  const n=CUTS[cut.id].length;for(let k=0;k<n;k++)circ(W/2-(n-1)*9+k*18,22,k===cut.i?5:3.5,k===cut.i?'#ffc93c':'rgba(255,255,255,.4)');
}
// ---- little drawing helpers for the scenes ----
const GY=372; // ground line in cutscenes
function sprite(x,y,s,fn){ctx.save();ctx.translate(x,y);ctx.scale(s,s);fn();ctx.restore();}
function streetBG(th,cx){drawBG(th,cx||0);rect(0,GY,W,H-GY,th.dirt);rect(0,GY,W,10,th.top);rect(0,GY+40,W,30,'rgba(0,0,0,.18)');}
function sewerBG(){const th=THEMES[2];drawBG(th,0);
  rect(0,GY,W,H-GY,'#33413b');rect(0,GY,W,8,'#4e7d5a');
  const wy=GY+46;rect(0,wy,W,H-wy,'#2f6b5a');for(let x=0;x<W;x+=40)rect(x+((F*0.6)%40),wy+4+Math.sin((x+F)*0.05)*2,22,3,'#4a9a80');
  // the leaky pipe
  rect(560,0,44,150,'#5a6b5f');rect(552,140,60,18,'#6b7d70');rect(566,0,8,150,'#7a8d80');}
function drawRedCheese(x,y,bites){ // x,y = bottom middle
  const g=0.5+0.5*Math.sin(F*0.12);ctx.save();ctx.globalAlpha=0.25+0.2*g;circ(x,y-14,34+g*6,'#7dff6a');ctx.restore();
  const s=1-bites*0.24;if(s<=0.05)return;
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  ctx.fillStyle='#e63946';ctx.beginPath();ctx.moveTo(-26,0);ctx.lineTo(26,0);ctx.lineTo(26,-12);ctx.lineTo(-26,-34);ctx.closePath();ctx.fill();
  ctx.fillStyle='#ff6b6b';ctx.beginPath();ctx.moveTo(-26,-34);ctx.lineTo(26,-12);ctx.lineTo(20,-12);ctx.lineTo(-26,-30);ctx.closePath();ctx.fill();
  circ(-12,-10,4,'#a8202a');circ(6,-6,3,'#a8202a');circ(14,-4,2.5,'#7dff6a');circ(-4,-18,2.5,'#7dff6a');
  ctx.restore();
  for(let k=0;k<4;k++){const q=(F*0.8+k*20)%60;ctx.save();ctx.globalAlpha=1-q/60;circ(x-14+k*9,y-30-q,3-q*0.03,'#9bff8a');ctx.restore();}
}
function greenDrip(x,t,stopAt){for(let k=0;k<3;k++){const q=(t*2.4+k*80)%240;if(stopAt&&t>stopAt&&q<60)continue;circ(x,158+q,4,stopAt&&t>stopAt-40?'#7fd3ff':'#7dff6a');}}
function christmasTree(x){
  rect(x-12,GY-34,24,34,'#6b3e1e');
  const layer=(top,half,base,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-half,base);ctx.lineTo(x+half,base);ctx.closePath();ctx.fill();};
  layer(GY-210,70,GY-120,'#2e8b57');layer(GY-160,90,GY-70,'#277a4c');layer(GY-110,110,GY-28,'#21693f');
  const L=[[-30,-130],[22,-146],[-50,-84],[0,-100],[48,-82],[-70,-40],[-20,-56],[30,-48],[78,-36],[-4,-160]];
  L.forEach((q,i)=>circ(x+q[0],GY+q[1],5,['#ff4d4d','#ffd43b','#4cc9f0','#ffffff'][(Math.floor(F/18)+i)%4]));
  ctx.fillStyle='#ffd43b';ctx.beginPath();for(let k=0;k<10;k++){const r=k%2?8:18,a=-Math.PI/2+k*Math.PI/5;ctx.lineTo(x+Math.cos(a)*r,GY-214+Math.sin(a)*r);}ctx.closePath();ctx.fill();
}
function fireworks(t){for(let k=0;k<4;k++){const ph=(t+k*41)%90,cyc=Math.floor((t+k*41)/90);if(ph>60)continue;
  const cx=110+((k*263+cyc*151)%580),cy=70+((k*37+cyc*53)%110),r=ph*1.5,col=['#ff4d6d','#ffd43b','#7fd3ff','#7dffa8'][(k+cyc)%4];
  ctx.save();ctx.globalAlpha=Math.max(0,1-ph/60);for(let a=0;a<12;a++){const an=a*Math.PI/6;circ(cx+Math.cos(an)*r,cy+Math.sin(an)*r,3,col);}ctx.restore();
  }}
const SHIRTS=['#3a86ff','#e63946','#8338ec','#06d6a0','#ff9f1c','#ef476f'];

const CUTS={
intro:[
 {dur:330,text:'Deep in the sewers under Chinville, a leaky pipe was dripping strange green chemicals...',
  draw:t=>{sewerBG();greenDrip(582,t);drawRedCheese(520,GY,0);
    const mx=Math.min(-40+t*2.2,430);sprite(mx,GY,2,()=>drawRat(-13,-16,1,t*(mx<430?1:0.2)));
    if(mx>=430&&Math.floor(t/20)%2)txt('sniff sniff',mx+10,GY-50,14,'#fff');}},
 {dur:300,text:'...right onto a piece of cheese. A hungry little mouse found it. A glowing RED cheese.',
  tick:t=>{if(t%45===20&&t<170)snd(300,0.06,'square',200,0.05);},
  draw:t=>{sewerBG();greenDrip(582,t);const bites=Math.min(4,Math.floor(t/45));drawRedCheese(520,GY,bites);
    sprite(456,GY,2,()=>drawRat(-13,-16,1,t%45<20?t:0));
    if(t%45<14&&t<190)for(let k=0;k<4;k++)circ(500+k*9+(t%45)*0.8,GY-20-(t%45)*1.2+k*3,2.5,'#e63946');
    if(bites>=4)txt('GULP!',470,GY-70,26,'#ffd43b');}},
 {dur:360,text:'One bite... and something went VERY wrong. The mouse grew, and grew, and GREW... into THE MOUSE KING!',
  tick:t=>{if(t===30)SFX.boom();if(t>30&&t<170)shake=Math.max(shake,3+t/40);if(t===170)SFX.squeak();if(t===245){SFX.power();shake=12;}},
  draw:t=>{sewerBG();greenDrip(582,t);
    const fl=t>30&&t<170&&Math.floor(t/5)%2;
    if(t<170){const k=Math.max(0,(t-40)/130),sc=2+k*4.5;sprite(456,GY,sc,()=>drawRat(-13,-16,1,F));
      if(fl){ctx.save();ctx.globalAlpha=0.35;rect(0,0,W,H,Math.floor(t/10)%2?'#7dff6a':'#e63946');ctx.restore();}}
    else{const crownOn=t>=245;drawMouseKing(456-55,GY-100,1,crownOn?'walk':'dead',F,0,1);
      if(!crownOn){const cy=Math.min(GY-122,-40+(t-170)*4.5);drawCrown(456+24,cy,0);}
      else{ctx.save();ctx.globalAlpha=0.3+0.2*Math.sin(F*0.2);circ(480,GY-120,70,'#e63946');ctx.restore();
        if(t>260)txt('THE MOUSE KING!',W/2,80,44,'#ffd43b');}}}},
 {dur:260,text:'He burst out of the sewer and into the streets of Chinville!',
  tick:t=>{if(t<60)shake=Math.max(shake,2);if(t===60){SFX.boom();shake=16;}if(t===110)SFX.squeak();},
  draw:t=>{const th=THEMES[0];drawBG(th,0);
    let ky=GY+120,kx=400;if(t>=60){const q=Math.min(1,(t-60)/50);ky=GY+120-Math.sin(q*Math.PI)*230-q*120;}
    if(t>=110)ky=GY;
    drawMouseKing(kx-55,ky-100,1,t>=110?'walk':'crouch',F,0,1);
    rect(0,GY,W,H-GY,th.dirt);rect(0,GY,W,10,th.top);
    rect(300,GY+8,200,26,'#55565c');ell(400,GY+8,52,10,'#2b2b33');
    if(t<60)ell(400+(Math.random()-.5)*4,GY+4,48,9,'#8a8f99');
    else{const q=t-60;ctx.save();ctx.translate(400+q*3,GY+4-q*7+q*q*0.09);ctx.rotate(q*0.3);ell(0,0,48,9,'#8a8f99');ctx.restore();}}},
 {dur:460,text:'Then he let out a HUGE, stinky FART! Everyone in Chinville who breathed the green gas turned into a cheese person or a mouse!',
  tick:t=>{if(t<60)shake=Math.max(shake,1+t/20);
    if(t===60){shake=22;snd(95,0.7,'sawtooth',45,0.14);setTimeout(()=>snd(70,0.5,'square',40,0.1),120);setTimeout(()=>snd(110,0.35,'sawtooth',60,0.08),330);}
    const ox=175,r=(t-70)*2.4;for(let i=0;i<6;i++){const rx=250+i*95;if(ox+r>=rx&&ox+r-2.4<rx)setTimeout(()=>snd(500,0.15,'square',120,0.05),0);}},
  draw:t=>{const th=THEMES[0];streetBG(th,0);
    const kx=120,ox=kx+55,r=Math.max(0,(t-70)*2.4);
    // the gas cloud rolls right across the street
    if(t>=60){const k=Math.min(1,(t-60)/20);ctx.save();
      for(let q=0;q<26;q++){const fx=ox+Math.min(r,(q/25)*r)+Math.sin(q*1.7+t*0.05)*10,fy=GY-30-((q*37)%140)+Math.sin(q+t*0.04)*8;
        ctx.globalAlpha=0.28*k;circ(fx,fy,26+(q%5)*7,q%2?'#8bd16a':'#a6e07e');}
      ctx.globalAlpha=0.35*k;circ(ox+4,GY-40,30+Math.min(r,60)*0.5,'#7cc45a');ctx.restore();}
    // the townspeople
    for(let i=0;i<6;i++){const rx=250+i*95,edge=ox+r,hit=edge>=rx+24;
      if(!hit){sprite(rx,GY,1.5,()=>drawHuman(-10,-30,F+i*9,1,SHIRTS[i]));if(edge>rx-40&&Math.floor(F/10)%2)txt('cough!',rx,GY-62,13,'#fff');}
      else if(i%2)sprite(rx,GY,1.5,()=>drawRat(-13,-16,-1,F+i*5));else sprite(rx,GY,1.5,()=>drawCheeseZombie(-12,-28,-1,F+i*5));
      if(hit&&edge-rx<70){ctx.save();ctx.globalAlpha=1-(edge-rx-24)/46;circ(rx,GY-24,18+(edge-rx)*0.4,'#9bff8a');ctx.restore();}}
    // the king (facing left, so the gas comes out behind him)
    const sq=t<60?1+Math.sin(t*0.9)*0.02:1;drawMouseKing(kx-55,GY-100,-1,t<60?'crouch':'walk',F,0,sq);
    if(t<60&&Math.floor(t/8)%2)txt('hnnngh...',kx+10,GY-150,16,'#fff');
    if(t>=60&&t<150)txt('PFFFRRRT!',ox+70,GY-170-(t-60)*0.3,40+Math.min(10,(t-60)*0.5),'#8bd16a');
    if(t>=150&&t<260)txt('heh heh heh',kx+10,GY-150,16,'#ffd43b');}},
 {dur:300,text:'But one hero knows exactly how to fix leaky pipes... Christmasy the plumber! Time to stop the Mouse King!',
  tick:t=>{if(t===150)SFX.power();},
  draw:t=>{const th=THEMES[0];streetBG(th,0);
    [[120,'E'],[230,'R'],[560,'E'],[680,'R']].forEach(([x,ty],i)=>{const wx=x+Math.sin(t*0.03+i)*18;if(ty==='E')sprite(wx,GY,1.4,()=>drawCheeseZombie(-12,-28,Math.cos(t*0.03+i)>0?1:-1,F+i*7));else sprite(wx,GY,1.4,()=>drawRat(-13,-16,Math.cos(t*0.03+i)>0?1:-1,F+i*7));});
    const bx=Math.min(-40+t*3,390),walking=bx<390;
    drawBear(bx-10,GY-30,1,{mode:walking?'walk':(t>150?'cheer':'idle'),t:F,walk:F*0.2},2.6);
    if(t>150)txt('CHRISTMASY TO THE RESCUE!',W/2,96,38,'#4a9fe8');}}
],
ending:[
 {dur:280,text:'The Mouse King was defeated! Without his crown, he looked... a lot smaller.',
  draw:t=>{const th=THEMES[10];drawBG(th,0);rect(0,GY,W,H-GY,th.dirt);rect(0,GY,W,10,th.top);
    sprite(400,GY,2.4,()=>drawRat(-13,-16,-1,0));for(let k=0;k<3;k++){const an=F*0.12+k*2.1;txt('★',400+Math.cos(an)*30,GY-62+Math.sin(an)*8,16,'#ffd43b');}
    drawCrown(500,GY-10,0.5);drawBear(180-10,GY-30,1,{mode:'idle',t:F},2.4);}},
 {dur:260,text:'The chemicals wore off, and he was just a tiny mouse again. He squeaked "SORRY!" and ran off, and he never ate weird cheese again.',
  tick:t=>{if(t===40)SFX.squeak();},
  draw:t=>{const th=THEMES[10];drawBG(th,0);rect(0,GY,W,H-GY,th.dirt);rect(0,GY,W,10,th.top);
    ctx.fillStyle='#140a10';ctx.beginPath();ctx.arc(720,GY,30,Math.PI,0);ctx.fill();
    const mx=t<50?400:Math.min(720,400+(t-50)*4);if(mx<715)sprite(mx,GY,2.4,()=>drawRat(-13,-16,1,F));
    if(t>30&&t<110)txt('SORRY!',mx,GY-70,22,'#fff');
    drawCrown(500,GY-10,0.5);drawBear(180-10,GY-30,1,{mode:t>120?'cheer':'idle',t:F},2.4);}},
 {dur:300,text:'Then Christmasy went down to the sewer and fixed the leaky pipe, so no more chemicals could ever drip into the cheese.',
  tick:t=>{if(t%24===0&&t<170)snd(180,0.08,'square',90,0.05);if(t===180)SFX.power();},
  draw:t=>{sewerBG();greenDrip(582,t,170);
    const pump=t<170?Math.abs(Math.sin(t*0.13))*12:0;drawBear(520-10,GY-30-pump,1,{mode:t<170?'jump':'cheer',t:F},2.4);
    if(t<170&&t%24<6)for(let k=0;k<4;k++)circ(570+k*8,160+(t%24)*2,2.5,'#cfd6dc');
    if(t>180){ctx.save();ctx.globalAlpha=0.4+0.3*Math.sin(F*0.2);circ(582,150,30,'#ffd43b');ctx.restore();txt('FIXED!',582,110,30,'#7dffa8');}}},
 {dur:340,text:'The cure spread all over Chinville, and every cheese person and mouse turned back into a regular person!',
  tick:t=>{const wx=-60+t*2.8;for(let i=0;i<6;i++){const rx=110+i*118;if(wx>rx-1.4&&wx<=rx+1.4)SFX.vial();}},
  draw:t=>{const th=THEMES[17];streetBG(th,0);const wx=-60+t*2.8;
    ctx.save();ctx.globalAlpha=0.25;const g=ctx.createLinearGradient(wx-160,0,wx,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'#fff6a8');ctx.fillStyle=g;ctx.fillRect(wx-160,0,160,GY);ctx.restore();
    for(let i=0;i<6;i++){const rx=110+i*118,cured=wx>rx;
      if(cured)sprite(rx,GY,1.5,()=>drawHuman(-10,-30,F+i*9,1,SHIRTS[i]));
      else if(i%2)sprite(rx,GY,1.5,()=>drawRat(-13,-16,-1,F+i*5));else sprite(rx,GY,1.5,()=>drawCheeseZombie(-12,-28,-1,F+i*5));
      if(cured&&wx-rx<50)for(let k=0;k<5;k++){const an=k*1.26+F*0.1;txt('✦',rx+Math.cos(an)*24,GY-30+Math.sin(an)*24,12,'#fff6a8');}}}},
 {dur:400,text:'Chinville threw the biggest Christmas party ever, and Christmasy was the guest of honor!',
  tick:t=>{for(let k=0;k<4;k++)if((t+k*41)%90===1)snd(200+k*90,0.25,'triangle',80,0.04);},
  draw:t=>{const th=THEMES[17];drawBG(th,0);fireworks(t);rect(0,GY,W,H-GY,th.dirt);rect(0,GY,W,10,th.top);
    christmasTree(400);
    [80,170,610,700].forEach((x,i)=>sprite(x,GY,1.5,()=>drawHuman(-10,-30,F+i*11,1,SHIRTS[i])));
    drawBear(270-10,GY-30,1,{mode:'cheer',t:F},2.4);
    sprite(530,GY,1.1,()=>drawFooba(-40,-120,-1,'flex',F,0,false));}},
 {dur:280,text:'',
  draw:t=>{const th=THEMES[17];drawBG(th,0);ctx.save();ctx.globalAlpha=0.55;rect(0,0,W,H,'#0a0614');ctx.restore();
    txt('THE END',W/2,150,72,'#ffc93c');
    if(t>40)txt('Thanks for playing Christmasy vs. the Cheese Plague!',W/2,232,22,'#fff3d6');
    if(t>80)txt('Characters by Joden and Sariah',W/2,272,20,'#7fd3ff');
    if(t>120&&Math.floor(F/30)%2)txt('Tap or press Space',W/2,420,16,'#fff');}}
]};

function drawCredits(){
  drawBG(THEMES[17],F*0.4);
  ctx.save();ctx.globalAlpha=0.55;rect(0,0,W,H,'#140b04');ctx.restore();
  txt('CREDITS',W/2,48,40,'#ffc93c');
  txt('Christmasy vs. the Cheese Plague',W/2,92,22,'#fff');
  txt('All characters created by',W/2,140,20,'#fff3d6');
  txt('Joden and Sariah',W/2,184,40,'#7fd3ff');
  // character parade
  const gy=372;rect(0,gy,W,4,'rgba(255,255,255,.2)');
  const cast=[
    ['Christmasy',x=>drawBear(x-10,gy-30,1,{mode:'walk',t:F,walk:F*0.13},1.6)],
    ['Cheese person',x=>{ctx.save();ctx.translate(x,gy);ctx.scale(1.5,1.5);drawCheeseZombie(-12,-28,1,F);ctx.restore();}],
    ['Rat',x=>{ctx.save();ctx.translate(x,gy);ctx.scale(1.5,1.5);drawRat(-13,-16,1,F);ctx.restore();}],
    ['Flying rat',x=>{ctx.save();ctx.translate(x,gy-40+Math.sin(F*0.05)*6);ctx.scale(1.5,1.5);drawBatRat(-13,-12,1,F);ctx.restore();}],
    ['Cheese hopper',x=>{ctx.save();ctx.translate(x,gy-Math.max(0,Math.sin(F*0.08))*14);ctx.scale(1.5,1.5);drawHopper(-14,-24,F,false);ctx.restore();}],
    ['Fooba Jr',x=>{ctx.save();ctx.translate(x,gy);ctx.scale(0.75,0.75);drawFooba(-40,-120,1,'flex',F,0,false);ctx.restore();}],
    ['Folaf',x=>drawBear(x-10,gy-30,1,{mode:'walk',t:F,walk:F*0.13,skin:'folaf'},1.6)],
    ['Fooba Sr',x=>{ctx.save();ctx.translate(x,gy);ctx.scale(0.5,0.5);drawFooba(-60,-180,1,'walk',F,0,false,{sr:1});ctx.restore();}],
    ['Mouse King',x=>drawMouseKing(x-55,gy-100-6,-1,'walk',F,0,0.5)],
  ];
  cast.forEach(([name,fn],i)=>{const x=48+i*88;fn(x);txt(name,x,gy+24,14,'#fff3d6');});
  txt('Thanks for playing!',W/2,434,20,'#ffc93c');
  if(stateT>15&&Math.floor(F/30)%2)txt('Press Space or tap to go back',W/2,462,15,'#fff');
}
function drawSelect(){
  drawBG(THEMES[STAGES[selIdx].theme],F*0.5);
  ctx.save();ctx.globalAlpha=0.5;rect(0,0,W,H,'#140b04');ctx.restore();
  txt('LEVEL SELECT',W/2,46,36,'#ffc93c');
  const bb=BACKBTN;rr(bb.x,bb.y,bb.w,bb.h,9,'rgba(255,255,255,.18)');txt('◀ BACK',bb.x+bb.w/2,bb.y+bb.h/2,16,'#fff');
  STAGES.forEach((q,i)=>{
    const r=selRect(i),th=THEMES[q.theme],on=i===selIdx,lift=on?-3-Math.abs(Math.sin(F*0.08))*3:0;
    if(on)rr(r.x-4,r.y-4+lift,r.w+8,r.h+8,14,'#ffc93c');
    const g=ctx.createLinearGradient(0,r.y,0,r.y+r.h);g.addColorStop(0,th.sky[0]);g.addColorStop(1,th.sky[1]);
    ctx.fillStyle=g;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(r.x,r.y+lift,r.w,r.h,10);else ctx.rect(r.x,r.y+lift,r.w,r.h);ctx.fill();
    rr(r.x,r.y+lift+r.h-12,r.w,12,[0,0,10,10],th.dirt);rect(r.x,r.y+lift+r.h-12,r.w,4,th.top);
    if(q.kind==='level')txt(String(q.n),r.x+r.w/2,r.y+lift+24,24,'#fff');
    else if(q.kind==='sub'){ctx.save();ctx.translate(r.x+r.w/2-40*0.34,r.y+lift+r.h-6-120*0.34);ctx.scale(0.34,0.34);drawFooba(0,0,1,'flex',F,0,false);ctx.restore();}
    else if(q.kind==='folaf'){drawBear(r.x+r.w/2-10,r.y+lift+r.h-12-30,1,{mode:'idle',t:F,skin:'folaf'},1.05);}
    else drawCrown(r.x+r.w/2,r.y+lift+30,0);
  });
  rr(150,404,500,32,10,'rgba(0,0,0,.45)');
  txt(`${stageLabel(selIdx)}: ${stageName(selIdx)}`,W/2,420,20,STAGES[selIdx].kind==='level'?'#fff':'#ffd43b');
  txt('← → ↑ ↓ choose   ·   Space / tap to play   ·   Esc to go back',W/2,458,15,'#fff3d6');
}
function render(){
  if(shootBtn)shootBtn.classList.toggle('off',!(state==='play'&&P.power==='plunger'));
  touchEl.style.visibility=state==='build'?'hidden':'';
  ctx.save();
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  if(state==='title'){drawTitle();ctx.restore();return;}
  if(state==='select'){drawSelect();ctx.restore();return;}
  if(state==='build'){drawBuilder();ctx.restore();return;}
  if(state==='credits'){drawCredits();ctx.restore();return;}
  if(state==='cut'){drawCut();ctx.restore();return;}
  drawWorld();
  ctx.restore();
  drawHUD();if(boss)drawBossBar();
  if(boss&&!boss.sleep&&state==='play'&&!['gone','drop'].includes(boss.state)){const bx=boss.x-camX,by=clamp(boss.y+boss.h/2-camY,60,420);
    if(bx+boss.w<0||bx>W){const r=bx>W,ax=r?W-18:18,pulse=Math.sin(F*0.2)*3;ctx.fillStyle='#ff4d6d';ctx.beginPath();
      ctx.moveTo(ax+(r?10:-10)+(r?pulse:-pulse),by);ctx.lineTo(ax-(r?8:-8),by-12);ctx.lineTo(ax-(r?8:-8),by+12);ctx.closePath();ctx.fill();}}
  if(banner){txt(banner.s,W/2,110,34,'#ffd43b');if(banner.sub)txt(banner.sub,W/2,146,18,'#fff');}
  if(state==='intro'){panel(170);
    if(custom){txt('YOUR LEVEL',W/2,H/2-36,26,'#fff');txt((edName||'My level').toUpperCase(),W/2,H/2+4,42,'#ffc93c');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';ctx.fillText('Reach the shut-off valve!  (Pause or press B to go back to the builder)',W/2,H/2+48);ctx.restore();}
    else if(stg().kind==='level'){txt(`LEVEL ${stg().n} of 30`,W/2,H/2-40,26,'#fff');txt(stageName(levelIdx).toUpperCase(),W/2,H/2+2,40,'#ffc93c');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';
      ctx.fillText(stg().n===1?'Stomp cheese-people to cure them. Land on toilets or bonk sinks for power-ups!':'Find the shut-off valve at the end of the level.',W/2,H/2+48);ctx.restore();}
    else if(stg().kind==='folaf'){txt('SUB-BOSS',W/2,H/2-36,26,'#fff');txt('FOLAF',W/2,H/2+4,42,'#d6f0ff');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';ctx.fillText('Jump over his rolling croissant! Stomp him while he\'s dazed.',W/2,H/2+48);ctx.restore();}
    else if(stg().kind==='sub'){txt('SUB-BOSS',W/2,H/2-36,26,'#fff');txt('FOOBA JR',W/2,H/2+4,42,'#fbfaf3');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';ctx.fillText('Trick him into charging a wall, then stomp him while he\'s dizzy!  Watch out at half health...',W/2,H/2+48);ctx.restore();
      txt('JUMP BOOST ON!  Christmasy jumps extra high in this fight',W/2,H/2+72,14,'#7dffa8');}
    else{txt('FINAL BOSS',W/2,H/2-36,26,'#fff');txt('THE MOUSE KING',W/2,H/2+4,42,'#ffd43b');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';ctx.fillText('Jump on his head! The toilets refill every 15 seconds.',W/2,H/2+48);ctx.restore();}}
  if(state==='clear'){panel(150);txt(!custom&&(stg().kind==='sub'||stg().kind==='folaf')?'SUB-BOSS BEATEN!':'VALVE SHUT OFF!',W/2,H/2-26,40,'#7dffa8');txt(custom?'You beat your level! Back to the builder...':(levelIdx+1===SUB_IDX||levelIdx+1===FOLAF_IDX)?'Something big is coming...':stg().kind==='folaf'?'Folaf joined your team! New skin unlocked!':levelIdx+1===BOSS_IDX?'Onward to the throne room...':stg().kind==='sub'?'Fooba Sr and Fooba Jr are back to normal!':'Level clear  +1000',W/2,H/2+24,22,'#fff');}
  if(state==='dead'&&stateT>30){txt(lives<0?'OH NO!':'OUCH!',W/2,H/2,48,'#ff4d6d');}
  if(state==='paused'){panel(custom?170:120);txt('PAUSED',W/2,H/2-(custom?36:12),44,'#ffc93c');txt('Tap or press P to resume',W/2,H/2+(custom?6:30),18,'#fff');
    if(custom)btn(EDITBTN,'BACK TO BUILDER (B)','#2a9d8f',16);}
  if(state==='over'){panel(170);txt('GAME OVER',W/2,H/2-30,48,'#ff4d6d');txt(`Press Space or tap to retry ${custom?'your level':stageLabel(levelIdx).toLowerCase()}`,W/2,H/2+30,20,'#fff');}
  if(state==='win'){
    ctx.save();ctx.globalAlpha=Math.min(0.75,stateT/80);rect(0,0,W,H,'#1a0f05');ctx.restore();
    drawParts();
    txt('CHINVILLE IS SAVED!',W/2,120,46,'#ffc93c');
    ctx.save();ctx.font='17px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';
    ctx.fillText('The Mouse King shrank back to a normal little mouse, and the',W/2,170);
    ctx.fillText('cheese-people all turned back into regular people. Nice plumbing, Christmasy!',W/2,194);ctx.restore();
    drawPlumber(W/2-70,250,1,0,false,1.6,'cheer');drawCrown(W/2-50,236,0);
    for(let i=0;i<4;i++)drawHuman(W/2+10+i*34,262,F+i*10,1,['#3a86ff','#e63946','#8338ec','#06d6a0'][i]);
    const secs=Math.floor(playFrames/60);
    txt(`SCORE ${score}   VIALS ${vials}   TIME ${Math.floor(secs/60)}:${String(secs%60).padStart(2,'0')}`,W/2,348,22,'#fff');
    if(stateT>90&&Math.floor(F/30)%2)txt('PRESS SPACE OR TAP TO FINISH',W/2,388,20,'#7dffa8');
    if(stateT>90){const b=WINSEL;rr(b.x,b.y+3,b.w,b.h,10,'#9a5d12');rr(b.x,b.y,b.w,b.h,10,'#ffc93c');txt('LEVEL SELECT (L)',b.x+b.w/2,b.y+b.h/2,18,'#fff');}
  }
}

/* ---------- loop ---------- */
let last=performance.now(),acc=0;const STEP=1000/60;
function frame(now){
  acc+=Math.min(100,now-last);last=now;
  while(acc>=STEP){update();acc-=STEP;for(const k in pressed)delete pressed[k];}
  render();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// Pause by itself if you switch apps, change tabs, or lock your phone.
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')go('paused');});
