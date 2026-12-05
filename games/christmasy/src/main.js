// Christmasy vs. the Cheese Plague — the whole game: input, sound, levels, physics, drawing.
// Made in Claude Desktop and brought into this repo as-is.

const cv=document.getElementById('game'),ctx=cv.getContext('2d');
const W=800,H=480,T=32,ROWS=15;

/* ---------- input ---------- */
const keys={},pressed={};
const GAMEKEYS=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
addEventListener('keydown',e=>{if(GAMEKEYS.includes(e.code))e.preventDefault();if(!keys[e.code])pressed[e.code]=true;keys[e.code]=true;initAudio();});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
cv.addEventListener('pointerdown',()=>{pressed.Click=true;initAudio();});
for(const b of document.querySelectorAll('#touch button')){
  const k=b.dataset.k;
  const on=e=>{e.preventDefault();if(!keys[k])pressed[k]=true;keys[k]=true;initAudio();};
  const off=e=>{e.preventDefault();keys[k]=false;};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);
  b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off);
}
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
 {name:'Throne of the Mouse King',sky:['#2a0f2f','#5a1f3a'],far:['#3b1640','#2a0f30'],bg:'castle',win:'#ffc93c',top:'#d4af37',dirt:'#3a1a3a',brick:'#6a2a4a'}
];

function genLevel(i){
  const R=rng(7331+i*1013),ri=(a,b)=>a+Math.floor(R()*(b-a+1));
  const wid=110+i*14,m=[];for(let y=0;y<ROWS;y++)m.push(new Array(wid).fill(' '));
  const spawns=[],types=['E'];if(i>=2)types.push('R');if(i>=4)types.push('J');if(i>=6)types.push('E','R');
  const lava=THEMES[i].lava,diff=i/9;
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
      x+=len;
    }else if(r<0.48){ // gap
      const g=ri(2,2+Math.round(diff*2));for(let k=0;k<g;k++)pit(x+k);
      if(R()<0.6)set(x+Math.floor(g/2),h-3,'o');
      if(i>=2&&R()<0.25+diff*0.3)bat(x+Math.floor(g/2),h-4);
      x+=g;const nh=clamp(h+ri(-1,1),8,12);for(let k=0;k<3;k++)col(x+k,nh);h=nh;x+=3;
    }else if(r<0.6){ // step
      const nh=clamp(h+ri(-2,2),7,12),len=ri(3,6);for(let k=0;k<len;k++)col(x+k,nh);h=nh;x+=len;
    }else if(r<0.72){ // floating platform over wide gap
      const g=ri(6,7+Math.round(diff)),a=Math.floor((g-3)/2);
      for(let k=0;k<g;k++)pit(x+k);
      for(let k=0;k<3;k++){set(x+a+k,h-2,'=');set(x+a+k,h-4,'o');}
      if(i>=5&&R()<0.5)spawns.push({type:'R',tx:x+a+1,ty:h-3});
      x+=g;for(let k=0;k<3;k++)col(x+k,h);x+=3;
    }else if(r<0.84){ // cheese graters
      const len=ri(6,9);for(let k=0;k<len;k++)col(x+k,h);
      const n=ri(1,1+Math.round(diff*1.4));for(let k=0;k<n;k++)set(x+2+k,h-1,'^');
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
  const gx=wid-7;set(gx,h-1,'F');
  return{m,w:wid,spawns,start:{x:2*T,y:11*T-30},goal:{x:gx*T,y:(h-3)*T,w:T,h:3*T,top:h}};
}
function bossLevel(){
  const wid=25,m=[];for(let y=0;y<ROWS;y++)m.push(new Array(wid).fill(' '));
  for(let x=0;x<wid;x++){m[13][x]='#';m[14][x]='#';}
  for(let y=0;y<ROWS;y++){m[y][0]='#';m[y][24]='#';}
  for(let k=3;k<=6;k++)m[10][k]='=';for(let k=18;k<=21;k++)m[10][k]='=';
  m[9][4]='W';m[9][20]='W';
  return{m,w:wid,spawns:[],start:{x:3*T,y:13*T-30},goal:null};
}

/* ---------- world state ---------- */
let state='title',stateT=0,F=0,levelIdx=0,lvl=null,camX=0,lives=5,vials=0,score=0,shake=0,playFrames=0;
let items=[],shots=[],usedToilets=[];
let enemies=[],parts=[],projs=[],boss=null,checkpoint=null,banner=null;
let saved=0;try{saved=+localStorage.getItem('rustyCheeseLevel')||0;}catch(e){}
const P={x:0,y:0,w:20,h:30,vx:0,vy:0,face:1,onGround:false,coyote:0,buf:0,hp:3,inv:0,anim:0,prevBottom:0,hitWall:false,power:null,powerT:0,powerMax:1,shootCd:0,sq:0,idleT:0};

function tileAt(tx,ty){if(!lvl||ty<0||ty>=ROWS||tx<0||tx>=lvl.w)return' ';return lvl.m[ty][tx];}
function solidAt(tx,ty){if(tx<0||tx>=lvl.w)return true;if(ty<0||ty>=ROWS)return false;const c=lvl.m[ty][tx];return c==='#'||c==='='||c==='P'||c==='W'||c==='w';}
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
function makeBoss(){return{x:560,y:-260,w:110,h:100,vx:0,vy:0,hp:10,max:10,state:'drop',t:0,inv:0,face:-1,onGround:false,spawnT:0,hitWall:false};}

function loadLevel(i,keepCp){
  levelIdx=i;lvl=i<10?genLevel(i):bossLevel();
  enemies=lvl.spawns.map(s=>makeEnemy(s.type,s.tx,s.ty));parts=[];projs=[];banner=null;items=[];shots=[];usedToilets=[];
  if(!keepCp)checkpoint=null;
  const sp=checkpoint||lvl.start;
  Object.assign(P,{x:sp.x,y:sp.y,vx:0,vy:0,hp:3,inv:60,face:1,buf:0,coyote:0,power:null,powerT:0,shootCd:0,sq:0,idleT:0});
  boss=i===10?makeBoss():null;
  camX=clamp(P.x-W*0.4,0,lvl.w*T-W);
}
function newGame(i){lives=5;vials=0;score=0;playFrames=0;checkpoint=null;loadLevel(i,false);go('intro');}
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
function givePower(k){P.power=k;P.powerT=P.powerMax=POWERS[k].t;SFX.power();banner={s:POWERS[k].name,t:90,sub:POWERS[k].hint};}
function flush(tx,ty){
  lvl.m[ty][tx]='w';usedToilets.push({tx,ty,t:0});SFX.flush();P.vy=kJumpHeld()?-11:-9;
  const kinds=['plunger','bubble','spring'];
  items.push({kind:kinds[Math.floor(Math.random()*3)],x:tx*T+5,y:ty*T-24,w:22,h:22,vx:0,vy:-7,t:0});
  floatText('FLUSH!',tx*T+16,ty*T-34,'#7fd3ff');sparks(tx*T+16,ty*T,'#9be7ff',12);
}
function defeatEnemy(e){
  e.alive=false;score+=100;SFX.stomp();
  if(e.type==='R'||e.type==='B'){parts.push({k:'poof',x:e.x+e.w/2,y:e.y+e.h/2,life:25});floatText('+100',e.x,e.y-10);}
  else{parts.push({k:'cured',x:e.x,y:e.y+e.h-30,vx:P.x<e.x?1.3:-1.3,vy:0,life:110,shirt:['#3a86ff','#e63946','#8338ec','#06d6a0'][Math.floor(e.t)%4]});
    floatText('CURED! +100',e.x-10,e.y-14,'#7dffa8');sparks(e.x+12,e.y+10,'#fff6a8',10);}
}
function damageBoss(){
  const b=boss;b.hp--;b.inv=50;shake=12;SFX.stomp();SFX.squeak();score+=500;floatText('BONK!',b.x+40,b.y-30,'#ffd43b');
  if(b.hp===b.max/2)banner={s:'THE MOUSE KING IS FURIOUS!',t:100};
  if(b.hp<=0){b.state='dead';b.t=0;projs=[];shots=[];enemies.forEach(e=>e.alive=false);score+=5000;}
}
function levelClear(){
  SFX.win();score+=1000;go('clear');
  saved=Math.max(saved,Math.min(levelIdx+1,10));try{localStorage.setItem('rustyCheeseLevel',saved);}catch(e){}
}

/* ---------- update ---------- */
function update(){
  F++;stateT++;if(shake>0)shake--;
  if(pressed.KeyP){if(state==='play'){go('paused');return;}if(state==='paused'){state='play';return;}}
  switch(state){
    case'title':if(pressed.KeyC&&saved>0)newGame(saved);else if(kOK())newGame(0);break;
    case'intro':updateParts();if(stateT>120||(stateT>25&&kOK()))go('play');break;
    case'play':updatePlay();break;
    case'paused':break;
    case'dead':updateParts();
      if(stateT===24){P.vy=-11;parts.push({k:'cap',x:P.x+10,y:P.y-6,vx:-P.face*2.2,vy:-8,g:0.4,life:140,rot:0});}
      if(stateT>=24){P.vy+=0.5;P.y+=P.vy;}
      if(stateT>115){if(lives<0)go('over');else{loadLevel(levelIdx,true);go('play');}}break;
    case'clear':updateParts();if(stateT>140){loadLevel(levelIdx+1,false);go('intro');}break;
    case'over':if(stateT>40&&kOK()){lives=5;checkpoint=null;loadLevel(levelIdx,false);go('intro');}break;
    case'win':updateParts();if(F%3===0)parts.push({k:'conf',x:Math.random()*W,y:-10,vx:(Math.random()-.5)*2,vy:2+Math.random()*2,life:260,c:['#ffc93c','#e8762c','#2a9d8f','#e63946','#fff'][F%5],rot:0});
      if(stateT>90&&kOK())go('title');break;
  }
}
function updatePlay(){
  playFrames++;
  P.prevBottom=P.y+P.h;
  const L=kLeft(),Rt=kRight(),acc=P.onGround?0.7:0.45,max=4.3;
  if(L&&!Rt){P.vx-=acc;P.face=-1;}else if(Rt&&!L){P.vx+=acc;P.face=1;}
  else{P.vx*=P.onGround?0.75:0.95;if(Math.abs(P.vx)<0.1)P.vx=0;}
  P.vx=clamp(P.vx,-max-2,max+2);if(Math.abs(P.vx)>max&&(L||Rt))P.vx*=0.9;
  if(kJump())P.buf=8;else if(P.buf>0)P.buf--;
  P.coyote=P.onGround?6:P.coyote-1;
  if(P.buf>0&&P.coyote>0){P.vy=P.power==='spring'?-15:-12.2;P.buf=0;P.coyote=0;P.onGround=false;SFX.jump();P.sq=-0.25;dust(P.x+10,P.y+P.h,3);}
  if(!kJumpHeld()&&P.vy<-4)P.vy=-4;
  P.vy=Math.min(P.vy+0.6,13);
  const vyBefore=P.vy;
  moveBody(P);
  if(P.onGround&&vyBefore>4){P.sq=Math.min(0.32,vyBefore*0.028);dust(P.x+4,P.y+P.h,2,-1);dust(P.x+16,P.y+P.h,2,1);}
  P.sq*=0.8;if(Math.abs(P.sq)<0.01)P.sq=0;
  P.walking=P.onGround&&(!!L!==!!Rt);
  if(P.onGround&&!P.walking&&Math.abs(P.vx)<0.3)P.idleT++;else P.idleT=0;
  if(P.onGround&&Math.abs(P.vx)>3.5&&F%16===0)dust(P.x+10-P.face*8,P.y+P.h,1,-P.face);
  if(P.onGround&&((L&&P.vx>2)||(Rt&&P.vx<-2))&&F%3===0)dust(P.x+10,P.y+P.h,1,Math.sign(P.vx));
  if(P.onGround&&vyBefore>1){const ty=Math.floor((P.y+P.h+1)/T);
    for(let tx=Math.floor(P.x/T);tx<=Math.floor((P.x+P.w-1)/T);tx++)if(tileAt(tx,ty)==='W'){flush(tx,ty);break;}}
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
  if(P.y>H+40){killPlayer();return;}
  const fx=Math.floor((P.x+P.w/2)/T);
  if(tileAt(fx,ROWS-1)==='~'&&P.y+P.h>13*T+14){sparks(P.x+10,13*T+14,'#ffc93c',14);killPlayer();return;}

  for(const e of enemies)updateEnemy(e);
  enemies=enemies.filter(e=>e.alive);
  if(boss)updateBoss();
  updateProjs();updateItems();
  enemies=enemies.filter(e=>e.alive);
  if(levelIdx===10){for(const u of usedToilets)if(++u.t>900){lvl.m[u.ty][u.tx]='W';u.done=true;}usedToilets=usedToilets.filter(u=>!u.done);}
  updateParts();
  if(lvl.goal&&state==='play'&&overlap(P,lvl.goal))levelClear();
  const target=clamp(P.x-W*0.4,0,lvl.w*T-W);camX+=(target-camX)*0.15;
}
function updateEnemy(e){
  if(e.x<camX-300||e.x>camX+W+300)return;
  e.t++;
  const sp=(e.type==='R'?1.7:0.75)+levelIdx*0.06;
  if(e.type==='B'){
    if(e.x0===undefined){e.x0=e.x;e.by=e.y;}
    e.x+=e.dir*(1.1+levelIdx*0.05);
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
  if(e.y>H+50){e.alive=false;return;}
  if(state==='play'&&overlap(P,e)){
    if(P.vy>0&&P.prevBottom<=e.y+10){
      defeatEnemy(e);P.vy=kJumpHeld()?(P.power==='spring'?-14:-11.5):-8;
    }else if(P.power==='bubble')defeatEnemy(e);
    else hurt();
  }
}
function updateBoss(){
  const b=boss;b.t++;if(b.inv>0)b.inv--;
  const ph2=b.hp<=b.max/2,toward=(P.x+P.w/2<b.x+b.w/2)?-1:1;
  switch(b.state){
    case'drop':if(b.onGround){shake=25;SFX.boom();b.state='roar';b.t=0;banner={s:'THE MOUSE KING!',t:120};}break;
    case'roar':b.vx=0;if(b.t===10)SFX.squeak();if(b.t>70){b.state='walk';b.t=0;}break;
    case'walk':b.face=toward;b.vx=b.face*(ph2?2.0:1.2);
      if(b.t>(ph2?80:130)){b.state=Math.random()<0.5?'crouch':'throw';b.t=0;b.vx=0;}break;
    case'crouch':b.vx=0;if(b.t>28){b.vy=ph2?-14:-12.5;b.vx=b.face*3.2;b.state='leap';b.t=0;}break;
    case'leap':if(b.onGround&&b.t>5){shake=18;SFX.boom();const s=ph2?4:3.2,cx=b.x+b.w/2;
      projs.push({type:'wheel',x:cx-40,y:13*T-22,w:22,h:22,vx:-s,vy:0,rot:0},{type:'wheel',x:cx+18,y:13*T-22,w:22,h:22,vx:s,vy:0,rot:0});
      b.state='walk';b.t=0;b.vx=0;}break;
    case'throw':b.vx=0;b.face=toward;
      if(b.t===30){SFX.squeak();const n=ph2?5:3,dx=P.x-(b.x+b.w/2);
        for(let k=0;k<n;k++)projs.push({type:'wedge',x:b.x+b.w/2+b.face*30,y:b.y+10,w:16,h:14,vx:dx/70+(k-(n-1)/2)*1.1,vy:-9-Math.random()*2,rot:0});}
      if(b.t>60){b.state='walk';b.t=0;}break;
    case'dead':b.vx=0;if(b.t%8===0)sparks(b.x+Math.random()*b.w,b.y+Math.random()*b.h,'#ffd43b',6);
      if(b.t===1)parts.push({k:'crown',x:b.x+b.w/2,y:b.y-20,vx:2,vy:-8,g:0.3,life:200,rot:0});
      if(b.t>220){SFX.win();go('win');}break;
  }
  if(b.state!=='walk'&&b.state!=='leap')b.vx=b.state==='leap'?b.vx:b.vx;
  b.vy=Math.min(b.vy+0.6,16);moveBody(b);
  if(ph2&&b.state!=='dead'){b.spawnT++;
    if(b.spawnT>320&&enemies.length<3){b.spawnT=0;const side=Math.random()<.5?1:22,fly=Math.random()<.5;
      const e=makeEnemy(fly?'B':'R',fly?(side===1?5:19):side,fly?6:12);e.dir=side===1?1:-1;enemies.push(e);}}
  if(b.state!=='dead'&&b.state!=='drop'&&state==='play'&&overlap(P,b)){
    if(P.vy>0&&P.prevBottom<=b.y+22){
      P.vy=-11;P.y=b.y-P.h;
      if(b.inv===0)damageBoss();
    }else{hurt();P.vx=P.x<b.x?-6:6;}
  }
}
function updateProjs(){
  for(const p of projs){
    if(p.type==='wedge'){p.vy+=0.35;p.x+=p.vx;p.y+=p.vy;p.rot+=0.2;if(p.y+p.h>=13*T){p.dead=true;sparks(p.x+8,13*T,'#ffc93c',6);}}
    else{p.x+=p.vx;p.rot+=p.vx*0.1;if(p.x<T||p.x+p.w>24*T)p.dead=true;}
    if(!p.dead&&state==='play'&&overlap(P,p)){
      if(p.type==='wheel'&&P.vy>0&&P.prevBottom<=p.y+8){p.dead=true;P.vy=-8;score+=50;SFX.stomp();sparks(p.x+11,p.y,'#ffc93c');}
      else if(P.power==='bubble'){p.dead=true;sparks(p.x+8,p.y+8,'#9be7ff',8);}
      else{hurt();if(p.type==='wedge')p.dead=true;}
    }
  }
  projs=projs.filter(p=>!p.dead);
}
function updateItems(){
  for(const it of items){it.t++;it.vy=Math.min(it.vy+0.4,8);moveBody(it);
    if(it.t>12&&overlap(P,it)){it.dead=true;givePower(it.kind);}
    if(it.y>H+40)it.dead=true;}
  items=items.filter(i=>!i.dead);
  for(const s of shots){s.vy+=0.12;s.x+=s.vx;s.y+=s.vy;s.life--;s.rot+=0.3;
    if(s.life<=0||solidAt(Math.floor((s.x+s.w/2)/T),Math.floor((s.y+s.h/2)/T)))s.dead=true;
    for(const e of enemies)if(e.alive&&!s.dead&&overlap(s,e)){defeatEnemy(e);s.dead=true;}
    for(const p of projs)if(!s.dead&&overlap(s,p)){p.dead=true;s.dead=true;sparks(p.x,p.y,'#ffc93c',6);}
    if(boss&&!s.dead&&boss.state!=='dead'&&boss.state!=='drop'&&overlap(s,boss)){s.dead=true;if(boss.inv===0)damageBoss();}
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
  drawBear(sx,sy,face,{mode:mode||(air?'jump':(walk?'walk':'idle')),t:F,walk,vy:-1,sq:0},sc);
}
/* Christmasy the bear. a.mode: idle | walk | jump | fall | dead | cheer */
function drawBear(sx,sy,face,a,sc=1){
  const BR='#7a4524',BD='#5e321a',CR='#e8d6b8',SH='#eeeae2',m=a.mode,t=a.t||0,w=a.walk||0;
  let by=0,legB=0,legF=0,armB=0.15,pa=-0.1,lean=0,eyes='n',mouth=false,capY=0,cap=true,spin=0,ox=0,earW=0;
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
    cap=t<24;mouth=true;
    if(t<24){eyes='wide';ox=(Math.random()-.5)*3;armB=2.2;pa=-0.9;legB=0.4;legF=-0.4;}
    else{eyes='x';spin=(t-24)*0.2*face;armB=2.8;pa=-1.6;legB=0.6;legF=-0.6;}
  }
  const sq=a.sq||0,sxS=sq>0?1+sq*0.7:1+sq*0.5,syS=1-sq;
  ctx.save();ctx.translate(sx+10+ox,sy+30);
  if(spin){ctx.translate(0,-16);ctx.rotate(spin);ctx.translate(0,16);}
  ctx.scale(face*sc*sxS,sc*syS);ctx.rotate(lean);
  const leg=(hx,ang,col)=>{ctx.save();ctx.translate(hx,-11+by*0.3);ctx.rotate(ang);rr(-3.5,0,7,11,3,col);rr(-3.5,7.5,9,3.5,1.5,CR);ctx.restore();};
  const arm=(x,y,ang,col)=>{ctx.save();ctx.translate(x,y);ctx.rotate(ang);rr(-2.5,-1,5,10,2.5,col);circ(0,9,2.8,col);ctx.restore();};
  // back limbs
  leg(-3,legB,BD);
  arm(-6,-21+by,armB,BD);
  // body (breathes)
  ctx.save();ctx.translate(0,-9+by);ctx.scale(1,m==='idle'?1+Math.sin(t*0.035)*0.05:1);
  rr(-9,-15,18,15,4,SH);rect(-9,-3,18,3,'#d6d0c4');rect(-2,-15,4,3,'#d6d0c4');ctx.restore();
  leg(3,legF,BR);
  // head
  const hy=-31+by;
  ctx.save();ctx.translate(-6,hy-7);ctx.rotate(-earW);circ(0,0,3.6,BR);circ(0,0,1.8,CR);ctx.restore();
  ctx.save();ctx.translate(5,hy-8);ctx.rotate(earW);circ(0,0,3.4,BR);circ(0,0,1.7,CR);ctx.restore();
  circ(0,hy,8.5,BR);
  ell(5.5,hy+3,4.5,3.4,CR);circ(8.5,hy+1.5,1.5,'#3b1d10');
  if(mouth)ell(6,hy+5.3,1.6,m==='dead'?2.2:1.4,'#3b1d10');else rect(5,hy+5,3,1,'#3b1d10');
  if(eyes==='blink')rect(1.5,hy-2,3.5,1.2,'#111');
  else if(eyes==='wide'){circ(3,hy-2,2.6,'#fff');circ(3.6,hy-2,1.3,'#111');}
  else if(eyes==='happy'){ctx.strokeStyle='#111';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(3,hy-1,1.8,Math.PI*1.1,Math.PI*1.9);ctx.stroke();}
  else if(eyes==='x'){ctx.strokeStyle='#111';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(1.5,hy-3.5);ctx.lineTo(4.5,hy-0.5);ctx.moveTo(4.5,hy-3.5);ctx.lineTo(1.5,hy-0.5);ctx.stroke();}
  else{circ(3,hy-2,1.6,'#111');circ(3.5,hy-2.5,0.5,'#fff');}
  if(eyes!=='x'&&eyes!=='blink'){ctx.save();ctx.globalAlpha=0.35;circ(4,hy+2,1.6,'#ff7a8a');ctx.restore();}
  if(cap){const cy=hy-6+capY;ctx.fillStyle='#4a9fe8';ctx.beginPath();ctx.ellipse(0,cy,8.5,5.5,0,Math.PI,0);ctx.fill();
    rect(-8.5,cy-1,17,2,'#4a9fe8');rr(5,cy-1.5,9,3,1.5,'#3a86d0');circ(0,cy-5.3,1.2,'#3a86d0');}
  // plunger + front arm
  if(m!=='dead'||t<24){
    const gx=6,gy=-15+by;
    ctx.save();ctx.translate(gx,gy);ctx.rotate(pa);
    rr(-11,-1.6,23,3.4,1.5,'#c8763a');rect(-11,-1.6,23,1,'#e3a46a');rr(11,-3,4,6,1,'#c9341f');
    ctx.fillStyle='#e0452e';ctx.beginPath();ctx.moveTo(14,-4);ctx.lineTo(22,-9);ctx.lineTo(22,9);ctx.lineTo(14,4);ctx.closePath();ctx.fill();
    rect(21,-9,2.5,18,'#b52a17');ctx.restore();
    ctx.strokeStyle=BR;ctx.lineWidth=5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(4,-21+by);ctx.lineTo(gx,gy);ctx.stroke();circ(gx,gy,3,BR);
  }else arm(5,-21+by,-2.6,BR);
  ctx.restore();
  if(m==='dead'&&t>=24){for(let k=0;k<3;k++){const an=t*0.15+k*2.1;txt('★',sx+10+Math.cos(an)*14,sy-6+Math.sin(an)*5,10,'#ffd43b');}}
}
function drawCap(x,y,rot){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.fillStyle='#4a9fe8';ctx.beginPath();ctx.ellipse(0,0,8.5,5.5,0,Math.PI,0);ctx.fill();rect(-8.5,-1,17,2,'#4a9fe8');rr(5,-1.5,9,3,1.5,'#3a86d0');ctx.restore();}
function drawCheeseZombie(sx,sy,dir,t){
  ctx.save();ctx.translate(sx+12,sy+28);ctx.scale(dir<0?-1:1,1);
  const b=Math.sin(t*0.2)*2;
  rect(-7,-7+Math.max(0,b),5,7,'#d9a520');rect(2,-7+Math.max(0,-b),5,7,'#d9a520');
  rr(-11,-29,22,23,5,'#f7c948');
  circ(-5,-12,3,'#e0a82e');circ(-6,-23,1.8,'#e0a82e');circ(5,-9,2,'#e0a82e');
  circ(3,-21,3.2,'#fff');circ(4,-21,1.6,'#2b2b2b');circ(8.5,-22,2,'#fff');circ(9,-22,1,'#2b2b2b');
  rect(2,-14,7,2,'#7a4a10');
  rect(8,-18+b,10,4,'#f7c948');rect(6,-12-b,11,4,'#eebb3a');
  ctx.restore();
}
function drawRat(sx,sy,dir,t){
  ctx.save();ctx.translate(sx+13,sy+16);ctx.scale(dir<0?-1:1,1);
  ctx.strokeStyle='#e89aa8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-11,-6);ctx.quadraticCurveTo(-20,-14+Math.sin(t*.3)*3,-24,-4);ctx.stroke();
  const l=Math.sin(t*0.5)*2;rect(-7+l,-3,3,3,'#e89aa8');rect(4-l,-3,3,3,'#e89aa8');
  ell(-1,-8,12,7,'#7c7c88');ell(9,-9,6,5,'#8b8b98');circ(5,-15,4,'#8b8b98');circ(5,-15,2,'#e89aa8');
  circ(10,-10,1.5,'#e63946');circ(15,-9,1.5,'#e2577a');
  ctx.restore();
}
function drawBatRat(sx,sy,dir,t){
  ctx.save();ctx.translate(sx+13,sy+12);ctx.scale(dir<0?-1:1,1);
  const f=Math.sin(t*0.45);
  const wing=(dx,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(-5+dx,-3);ctx.lineTo(-15+dx,-13-f*9);ctx.lineTo(-7+dx,-9-f*5);ctx.lineTo(1+dx,-16-f*9);ctx.lineTo(4+dx,-3);ctx.closePath();ctx.fill();};
  wing(-3,'#4e3f5e');
  ctx.strokeStyle='#e89aa8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,2);ctx.quadraticCurveTo(-18,8,-22,0);ctx.stroke();
  ell(-1,1,11,7,'#7c7c88');circ(9,0,6,'#8b8b98');circ(6,-6,3.2,'#8b8b98');circ(6,-6,1.6,'#e89aa8');
  circ(11,-1,1.6,'#ff3355');circ(15,1,1.5,'#e2577a');rect(-4,7,2,3,'#e89aa8');rect(3,7,2,3,'#e89aa8');
  wing(2,'#6b5b7b');
  ctx.restore();
}
function drawPowerIcon(kind,x,y){
  if(kind==='plunger'){rect(x+9,y+1,4,12,'#c8763a');ctx.fillStyle='#e0452e';ctx.beginPath();ctx.moveTo(x+3,y+21);ctx.lineTo(x+19,y+21);ctx.lineTo(x+14,y+11);ctx.lineTo(x+8,y+11);ctx.closePath();ctx.fill();rect(x+3,y+19,16,2,'#b52a17');}
  else if(kind==='bubble'){ctx.save();ctx.globalAlpha=.55;circ(x+11,y+11,10,'#9be7ff');ctx.restore();ctx.strokeStyle='#e0f8ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x+11,y+11,10,0,Math.PI*2);ctx.stroke();circ(x+7,y+7,2.8,'#fff');}
  else{ctx.strokeStyle='#c0c8cf';ctx.lineWidth=2.5;ctx.beginPath();for(let k=0;k<4;k++){ctx.moveTo(x+4,y+17-k*3.5);ctx.lineTo(x+18,y+15-k*3.5);}ctx.stroke();rect(x+2,y+17,18,4,'#e63946');rect(x+2,y+1,18,3,'#e63946');}
}
function drawHopper(sx,sy,t,air){
  const sq=air?1.1:1+Math.max(0,Math.sin(t*0.15))*0.08;
  ctx.save();ctx.translate(sx+14,sy+24);ctx.scale(1/sq,sq);
  ell(0,-9,14,9,'#e0a82e');ell(0,-13,14,8,'#f7c948');
  circ(-6,-12,2,'#e0a82e');circ(7,-10,1.6,'#e0a82e');
  circ(-3,-15,2.6,'#fff');circ(4,-15,2.6,'#fff');circ(-2.5,-15,1.2,'#222');circ(4.5,-15,1.2,'#222');
  rect(-3,-9,6,2,'#7a4a10');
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
function drawMouseKing(sx,sy,face,st,t,inv,sc=1){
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
    ctx.fillStyle='#ffd43b';ctx.beginPath();ctx.moveTo(6,-110);ctx.lineTo(6,-130);ctx.lineTo(15,-118);ctx.lineTo(24,-137);ctx.lineTo(33,-118);ctx.lineTo(42,-130);ctx.lineTo(42,-110);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#b07d00';ctx.lineWidth=2;ctx.stroke();
    circ(24,-116,3.5,'#e63946');circ(13,-114,2.4,'#4cc9f0');circ(35,-114,2.4,'#4cc9f0');
  }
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
  for(let x=c0;x<=c1;x++)if(lvl.m[ROWS-1][x]==='~'){
    const px=x*T-camX,top=13*T+12+Math.sin((x*T+F*2)/20)*3;
    rect(px,top,T+1,H-top,'#ffb627');rect(px,top,T+1,5,'#ffe08a');
    if(hash(x+Math.floor(F/40))>0.7)circ(px+16,top+14+(F%40)*0.3,3,'#ffe08a');
  }
}
function drawTiles(th){
  const c0=Math.max(0,Math.floor(camX/T)),c1=Math.min(lvl.w-1,Math.floor((camX+W)/T)+1);
  for(let y=0;y<ROWS;y++)for(let x=c0;x<=c1;x++){
    const c=lvl.m[y][x];if(c===' '||c==='~')continue;
    const px=Math.round(x*T-camX),py=y*T;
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
}
function drawGoal(){
  if(!lvl.goal)return;const g=lvl.goal,px=g.x-camX-8,top=g.y+T;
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
    else if(p.k==='dust'){ctx.save();ctx.globalAlpha=p.life/30;circ(sx,p.y,3+(22-p.life)*0.35,'#e9dfcc');ctx.restore();}
    else if(p.k==='conf'){rect(p.x,p.y,6,10,p.c);}
  }
}
function drawHUD(){
  rect(0,0,W,36,'rgba(20,10,4,.55)');
  const label=levelIdx<10?`LEVEL ${levelIdx+1}: ${THEMES[levelIdx].name.toUpperCase()}`:'FINAL BOSS';
  txt(label,12,18,18,'#ffc93c','left');
  for(let i=0;i<3;i++)heart(W/2-30+i*30,8,18,i<P.hp?'#ff4d6d':'rgba(255,255,255,.2)');
  if(P.power){drawPowerIcon(P.power,W/2+66,7);rr(W/2+92,13,70,10,4,'rgba(255,255,255,.2)');
    rr(W/2+92,13,70*P.powerT/P.powerMax,10,4,P.powerT<180&&Math.floor(F/8)%2?'#ff4d6d':'#7fd3ff');}
  drawVial(W-230,2);txt('x'+vials,W-192,18,18,'#fff','left');
  drawPlumber(W-128,4,1,0,false,0.8);txt('x'+Math.max(0,lives),W-104,18,18,'#fff','left');
  txt(String(score).padStart(6,'0'),W-12,18,16,'#fff','right');
}
function drawBossBar(){
  if(!boss||boss.state==='drop')return;
  const w=360,x=W/2-w/2,y=448;
  rr(x-4,y-4,w+8,22,6,'rgba(0,0,0,.6)');rr(x,y,w*Math.max(0,boss.hp)/boss.max,14,4,boss.hp<=boss.max/2?'#e63946':'#ffd43b');
  txt('MOUSE KING',W/2,y-16,16,'#ffd43b');
}
function panel(h=180){rr(W/2-260,H/2-h/2,520,h,18,'rgba(30,16,6,.85)');}

function drawWorld(){
  const th=THEMES[levelIdx];
  drawBG(th,camX);drawLiquid();drawTiles(th);drawGoal();
  for(const e of enemies){const sx=e.x-camX;
    if(e.type==='E')drawCheeseZombie(sx,e.y,e.dir,e.t);else if(e.type==='R')drawRat(sx,e.y,e.dir,e.t);else if(e.type==='B')drawBatRat(sx,e.y,e.dir,e.t);else drawHopper(sx,e.y,e.t,!e.onGround);}
  if(boss){const b=boss;let sc=1;if(b.state==='dead')sc=Math.max(0.25,1-b.t/120);
    drawMouseKing(b.x-camX+(1-sc)*55,b.y+(1-sc)*100,b.face,b.state,F,b.state==='dead'?(b.t<120?b.t:0):b.inv,sc);}
  for(const p of projs){ctx.save();ctx.translate(p.x-camX+p.w/2,p.y+p.h/2);ctx.rotate(p.rot);
    if(p.type==='wedge'){ctx.fillStyle='#ffc93c';ctx.beginPath();ctx.moveTo(-9,7);ctx.lineTo(9,7);ctx.lineTo(-9,-8);ctx.closePath();ctx.fill();circ(-4,2,2,'#e0a82e');}
    else{circ(0,0,11,'#e8a420');circ(0,0,8,'#ffc93c');rect(-1,-8,2,16,'#e0a82e');rect(-8,-1,16,2,'#e0a82e');}
    ctx.restore();}
  for(const it of items){ctx.save();ctx.globalAlpha=0.4;circ(it.x-camX+11,it.y+11,15+Math.sin(F*0.2)*2,'#fff');ctx.restore();drawPowerIcon(it.kind,it.x-camX,it.y);}
  for(const s of shots){ctx.save();ctx.translate(s.x-camX+7,s.y+5);ctx.rotate(s.rot*s.face);rect(-8,-1.5,12,3,'#c8763a');
    ctx.fillStyle='#e0452e';ctx.beginPath();ctx.moveTo(3,-2);ctx.lineTo(9,-6);ctx.lineTo(9,6);ctx.lineTo(3,2);ctx.fill();ctx.restore();}
  const px=P.x-camX;
  if(P.power==='spring'&&state==='play'){ctx.strokeStyle='#c0c8cf';ctx.lineWidth=2;ctx.beginPath();for(let k=0;k<3;k++){ctx.moveTo(px+2,P.y+31+k*3);ctx.lineTo(px+18,P.y+30+k*3);}ctx.stroke();}
  if(!(P.inv>0&&Math.floor(P.inv/5)%2&&state==='play')){const md=state==='dead'?'dead':!P.onGround?(P.vy<0?'jump':'fall'):((P.walking||Math.abs(P.vx)>1.5)?'walk':'idle');
    drawBear(px,P.y,P.face,{mode:md,t:state==='dead'?stateT:(md==='idle'?P.idleT:F),walk:P.anim,vy:P.vy,sq:P.sq},1.3);}
  if(P.power==='bubble'&&state==='play'&&!(P.powerT<120&&Math.floor(F/6)%2)){
    ctx.save();ctx.globalAlpha=0.25;circ(px+10,P.y+12,27,'#9be7ff');ctx.restore();
    ctx.strokeStyle='rgba(224,248,255,.8)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(px+10,P.y+12,27,0,Math.PI*2);ctx.stroke();circ(px,P.y,4,'rgba(255,255,255,.8)');}
  if(P.power==='plunger'&&state==='play'&&F%10===0)sparks(P.x+(P.face>0?26:-6),P.y+14,'#ffd43b',1);
  drawParts();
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
  drawPlumber(150,H-94,1,F*0.15,false,1.8);
  drawCheeseZombie(260,H-92,-1,F);drawCheeseZombie(320,H-92,-1,F+20);
  drawMouseKing(560,H-64-100,-1,'walk',F,0,1);
  if(Math.floor(F/30)%2)txt('PRESS SPACE OR TAP TO START',W/2,236,26,'#fff');
  if(saved>0)txt(`Press C to continue from Level ${saved+1}${saved>=10?' (Boss)':''}`,W/2,272,18,'#7dffa8');
}
function render(){
  ctx.save();
  if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  if(state==='title'){drawTitle();ctx.restore();return;}
  drawWorld();
  ctx.restore();
  drawHUD();if(boss)drawBossBar();
  if(banner){txt(banner.s,W/2,110,34,'#ffd43b');if(banner.sub)txt(banner.sub,W/2,146,18,'#fff');}
  if(state==='intro'){panel(170);
    if(levelIdx<10){txt(`LEVEL ${levelIdx+1}`,W/2,H/2-40,26,'#fff');txt(THEMES[levelIdx].name.toUpperCase(),W/2,H/2+2,40,'#ffc93c');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';
      ctx.fillText(levelIdx===0?'Stomp cheese-people to cure them. Land on toilets for power-ups!':'Find the shut-off valve at the end of the level.',W/2,H/2+48);ctx.restore();}
    else{txt('FINAL BOSS',W/2,H/2-36,26,'#fff');txt('THE MOUSE KING',W/2,H/2+4,42,'#ffd43b');
      ctx.save();ctx.font='15px system-ui';ctx.textAlign='center';ctx.fillStyle='#fff3d6';ctx.fillText('Jump on his head! The toilets refill every 15 seconds.',W/2,H/2+48);ctx.restore();}}
  if(state==='clear'){panel(150);txt('VALVE SHUT OFF!',W/2,H/2-26,40,'#7dffa8');txt(levelIdx===9?'Onward to the throne room...':'Level clear  +1000',W/2,H/2+24,22,'#fff');}
  if(state==='dead'&&stateT>30){txt(lives<0?'OH NO!':'OUCH!',W/2,H/2,48,'#ff4d6d');}
  if(state==='paused'){panel(120);txt('PAUSED',W/2,H/2-12,44,'#ffc93c');txt('Press P to resume',W/2,H/2+30,18,'#fff');}
  if(state==='over'){panel(170);txt('GAME OVER',W/2,H/2-30,48,'#ff4d6d');txt(`Press Space or tap to retry Level ${levelIdx+1}`,W/2,H/2+30,20,'#fff');}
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
    if(stateT>90&&Math.floor(F/30)%2)txt('PRESS SPACE OR TAP',W/2,400,22,'#7dffa8');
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
