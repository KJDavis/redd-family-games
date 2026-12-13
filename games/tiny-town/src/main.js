// Tiny Town — a pocket dollhouse town: drag friends, pets, food and furniture around.
// Made in Claude Desktop and brought into this repo as-is.

/* show which version is loaded (commit code + date, filled in by vite.config.ts) */
document.getElementById('ver').textContent='v '+(typeof __BUILD__!=='undefined'?__BUILD__:'unknown');

{
const W=1000,H=600,$=s=>document.querySelector(s);
const stage=$('#stage'),wrap=$('#stageWrap'),entL=$('#ents'),bgL=$('#bg'),shadeEl=$('#shade'),fixL=$('#fix'),mapEl=$('#map');
let scale=1;
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const SKINS=['#ffe0c2','#f5c79e','#e0a878','#b87a4b','#8d5a35','#5e3a22','#a5d8ff','#b2f2bb'];
const HAIRC=['#2b1d14','#6b3e1f','#c8873a','#f2d16b','#e8e8e8','#e0564e','#5aa0e6','#e77fc4','#7bd389','#9b6be0'];
const CLOTH=['#ff6b6b','#ffa94d','#ffd43b','#69db7c','#38d9a9','#4dabf7','#748ffc','#da77f2','#f783ac','#ffffff','#868e96','#212529'];
const FURNC=['#e8677a','#4dabf7','#69db7c','#ffa94d','#9775fa','#f783ac','#38d9a9','#ffd43b'];
const STYLES=['short','long','puffs','spiky','bun','pony','curly','mohawk','bald'];
const SLBL={short:'Short',long:'Long',puffs:'Puffs',spiky:'Spiky',bun:'Bun',pony:'Ponytail',curly:'Curly',mohawk:'Mohawk',bald:'Bald'};
const EYES=['dot','lash','big','happy'],OUTFITS=['tee','dress','overalls','hoodie'];
const PETS=['cat','dog','bunny','hamster'],PETI={cat:'🐱 Cat',dog:'🐶 Dog',bunny:'🐰 Bunny',hamster:'🐹 Hamster'};
const PETC=['#f4a261','#8d6e63','#ffffff','#adb5bd','#3d3d3d','#f6d365','#e9c46a','#ffc9de'];
const FOODS=['🍎','🍐','🍊','🍌','🍕','🍰','🧁','🍩','🥐','🍪','🥕','🍔','🍓','🍉','🧃','☕','🍦','🍧','🍨','🍭','🥚','🥩','🌽','🍞','🥔','🧀','🥛','🍳','🍖','🍿','🥪','🍟','🥥'];
const COOK={'🥚':'🍳','🥩':'🍖','🌽':'🍿','🍞':'🥪','🥔':'🍟'};
const HATS=['🎩','👑','🧢','🎀','⛑️','👒'],FACE=['🕶️','👓'];
const TOYS=['⚽','🧸','🎈','🪀','🧩','🦆','🚗'];
const NAMES=['Pip','Juno','Rex','Mo','Bea','Ziggy','Lulu','Otto','Nell','Kip','Tess','Bo','Ivy','Sol','Remy','Dot'];
const PNAMES=['Mittens','Biscuit','Clover','Peanut','Socks','Noodle','Pepper','Waffles'];
const BOUNCY=['⚽','🪀','🧸','🦆','🏐'];
function shade(hex,a){let n=parseInt(hex.slice(1),16);const c=v=>Math.max(0,Math.min(255,v));return '#'+((1<<24)|(c((n>>16)+a)<<16)|(c((n>>8&255)+a)<<8)|c((n&255)+a)).toString(16).slice(1)}
const r=(x,y,w,h,f,rx=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}"/>`;
const ci=(x,y,R,f)=>`<circle cx="${x}" cy="${y}" r="${R}" fill="${f}"/>`;
const el=(x,y,a,b,f)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
const pa=(d,f,x='')=>`<path d="${d}" fill="${f}" ${x}/>`;
const tx=(x,y,s,t,f='#fff')=>`<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${f}" font-family="Baloo 2,sans-serif" font-weight="800">${t}</text>`;
const ln=(d,c,w)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

/* ---------- sound ---------- */
let AC=null,muted=false;
function tone(f,d=.12,type='sine',vol=.12,slide=0,delay=0){if(muted)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(40,f+slide),t+d);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.02)}catch(e){}}
const sfx={pick:()=>tone(500,.1,'sine',.12,300),drop:()=>tone(320,.12,'triangle',.12,-150),pop:()=>tone(700,.08,'square',.05,250),
 munch:()=>{tone(180,.07,'square',.07);tone(150,.07,'square',.07,0,.12);tone(210,.07,'square',.07,0,.24)},
 boing:()=>tone(240,.25,'sine',.14,500),sparkle:()=>[880,1100,1320,1760].forEach((f,i)=>tone(f,.12,'sine',.07,0,i*.07)),
 splash:()=>tone(1200,.35,'sawtooth',.025,-1000),click:()=>tone(900,.04,'square',.05),
 flush:()=>{tone(500,.7,'sawtooth',.035,-380);tone(900,.6,'sine',.05,-700,.15)},
 ding:()=>{tone(1320,.5,'sine',.08);tone(1760,.6,'sine',.06,0,.12)},
 bell:()=>[0,.15,.3,.45].forEach(d=>tone(1500,.14,'triangle',.07,0,d)),
 meow:()=>tone(750,.35,'sine',.1,-300),woof:()=>{tone(220,.1,'square',.07,-60);tone(200,.1,'square',.07,-60,.18)},squeak:()=>{tone(1400,.06,'sine',.08);tone(1600,.06,'sine',.08,0,.1)},
 tune:()=>[523,659,784,659,698,880,784,659,523,587,659,523].forEach((f,i)=>tone(f,.2,'triangle',.08,0,i*.2))};

/* ---------- places ---------- */
const tiles=(c,l='rgba(255,255,255,.55)',s=40)=>`linear-gradient(90deg,${l} 2px,transparent 2px) 0 0/${s}px ${s}px,linear-gradient(${l} 2px,transparent 2px) 0 0/${s}px ${s}px,${c}`;
const wood='repeating-linear-gradient(90deg,#d99c63 0 98px,#c4864f 98px 100px)';
const PL={
 living:{b:'house',name:'Living room',floor:400,wall:'repeating-linear-gradient(90deg,#fde4c4 0 32px,#fbd8ae 32px 64px)',ground:wood},
 kitchen:{b:'house',name:'Kitchen',floor:400,wall:tiles('#b2f2bb'),ground:'repeating-conic-gradient(#fff9db 0 25%,#ffe066 0 50%) 0 0/60px 60px'},
 bedroom:{b:'house',name:'Bedroom',floor:400,wall:'radial-gradient(circle,#fff 3px,transparent 4px) 0 0/36px 36px,#c5b3f6',ground:'linear-gradient(#8fb0e8,#7a9edd)'},
 bath:{b:'house',name:'Bathroom',floor:400,wall:tiles('#a5d8ff'),ground:'repeating-conic-gradient(#fff 0 25%,#bde0fe 0 50%) 0 0/40px 40px'},
 cafe:{b:'cafe',name:'Café',floor:400,wall:'linear-gradient(#ffd6b3 0 250px,#c97b63 250px 256px,#f4b183 256px)',ground:'repeating-conic-gradient(#f8eadb 0 25%,#d98e74 0 50%) 0 0/56px 56px'},
 park:{b:'park',name:'Park',floor:380,out:1,wall:n=>n?'linear-gradient(#0d1b3d,#3a4a86)':'linear-gradient(#6fcdfd,#d4f3ff)',ground:'linear-gradient(#83d35f,#5bb043)'},
 salon:{b:'salon',name:'Salon',floor:400,wall:'radial-gradient(circle,#f3e8ff 3px,transparent 4px) 0 0/34px 34px,#e3cfff',ground:'repeating-conic-gradient(#fff 0 25%,#f6c7e1 0 50%) 0 0/60px 60px'},
 beach:{b:'beach',name:'Beach',floor:400,out:1,foam:1,wall:n=>n?'linear-gradient(#0d1b3d 0 250px,#173a73 250px)':'linear-gradient(#6fcdfd 0 250px,#2f9be0 250px 262px,#3fb4ec 262px)',ground:'linear-gradient(#f9e2a6,#f0cf7c)'},
 class:{b:'school',name:'Classroom',floor:400,wall:'linear-gradient(#fff3bf 0 300px,#c97b63 300px 306px,#ffd8a8 306px)',ground:'repeating-linear-gradient(90deg,#e8b77f 0 98px,#d6a46c 98px 100px)'},
 sbath:{b:'school',name:'Restroom',floor:400,wall:tiles('#c3fae8'),ground:'repeating-conic-gradient(#fff 0 25%,#96f2d7 0 50%) 0 0/40px 40px'},
 shop:{b:'shop',name:'Shop',floor:400,wall:'linear-gradient(#2f9e44 0 40px,#e6fcf5 40px)',ground:tiles('#dee2e6','#fff',60)},
 clinic:{b:'hospital',name:'Clinic',floor:400,wall:'linear-gradient(#e7f5ff 0 300px,#74c0fc 300px 310px,#d0ebff 310px)',ground:tiles('#f1f3f5','#dee2e6',50)},
};
const BUILD={house:{name:'House',icon:'🏠',rooms:['living','kitchen','bedroom','bath']},cafe:{name:'Café',icon:'☕',rooms:['cafe']},park:{name:'Park',icon:'🌳',rooms:['park']},
 salon:{name:'Salon',icon:'💇',rooms:['salon']},beach:{name:'Beach',icon:'🏖',rooms:['beach']},school:{name:'School',icon:'🏫',rooms:['class','sbath']},
 shop:{name:'Shop',icon:'🛒',rooms:['shop']},hospital:{name:'Clinic',icon:'🩺',rooms:['clinic']}};

/* ---------- furniture types ---------- */
const FT={};
function def(t,o){FT[t]=Object.assign({w:100,h:100,cat:'Decor',name:t},o)}
const fc=f=>f.col||'#e8677a';
def('sofa',{w:280,h:130,cat:'Living',name:'Sofa',col:1,surf:[[20,260,72]],seats:[[75,117,'sit'],[140,117,'sit'],[205,117,'sit']],
 draw:f=>{const c=fc(f);return r(10,0,260,80,c,24)+r(30,72,220,34,shade(c,20),12)+r(0,40,46,80,shade(c,-25),18)+r(234,40,46,80,shade(c,-25),18)+r(20,100,240,20,shade(c,-45),6)+r(30,120,10,10,'#5a3a2a')+r(240,120,10,10,'#5a3a2a')}});
def('armchair',{w:120,h:120,cat:'Living',name:'Armchair',col:1,seats:[[60,105,'sit']],
 draw:f=>{const c=fc(f);return r(10,0,100,72,c,24)+r(20,60,80,30,shade(c,20),10)+r(0,34,28,74,shade(c,-25),12)+r(92,34,28,74,shade(c,-25),12)+r(12,108,8,12,'#5a3a2a')+r(100,108,8,12,'#5a3a2a')}});
def('chair',{w:70,h:140,cat:'Living',name:'Chair',col:1,seats:[[35,125,'sit']],
 draw:f=>{const c=f.col||'#7950f2';return r(8,0,54,84,c,14)+r(0,78,70,14,shade(c,25),6)+r(6,90,8,50,shade(c,-30))+r(56,90,8,50,shade(c,-30))}});
def('table',{w:150,h:90,cat:'Living',name:'Table',surf:[[5,145,4]],draw:()=>r(10,10,12,80,'#8b5a3c',4)+r(128,10,12,80,'#8b5a3c',4)+r(0,0,150,16,'#b07a4f',6)});
def('roundtable',{w:120,h:90,cat:'Café',name:'Café table',surf:[[8,112,4]],draw:()=>r(54,8,12,76,'#555')+el(60,86,34,6,'#444')+el(60,8,62,11,'#fff')+el(60,6,62,9,'#f1f3f5')});
def('tv',{w:180,h:170,cat:'Living',name:'TV',surf:[[0,180,110]],tap:f=>{f.on=!f.on;sfx.click();redraw(f)},
 draw:f=>ln('M70 0 L55 -30 M110 0 L125 -30','#333',3)+r(10,0,160,105,'#3a3a48',12)+`<rect x="20" y="10" width="140" height="85" rx="6" fill="#1c2230" class="${f.on?'tvon':''}"/>`+(f.on?tx(90,66,34,'🐠'):'')+r(0,110,180,60,'#a0704d',8)+r(12,122,72,36,'#b8835c',5)+r(96,122,72,36,'#b8835c',5)});
def('lamp',{w:60,h:210,cat:'Living',name:'Lamp',tap:f=>{S.dark[f.scene]=!S.dark[f.scene];sfx.click();render()},
 draw:f=>{const on=!S.dark[f.scene];return (on?ci(30,40,75,'rgba(255,243,168,.35)'):'')+r(27,55,6,145,'#555')+el(30,203,24,7,'#444')+pa('M6 60 L18 8 L42 8 L54 60Z',on?'#ffd166':'#c9a23e')}});
def('rug',{w:400,h:110,cat:'Decor',name:'Rug',col:1,low:1,draw:f=>{const c=f.col||'#7fb7e8';return el(200,55,200,55,c)+el(200,55,160,40,shade(c,30))+el(200,55,110,25,c)}});
def('plant',{w:60,h:110,cat:'Decor',name:'Plant',tap:(f,d)=>{shake(d);fx('🦋',f.x,f.y-100)},draw:()=>pa('M30 70 Q0 40 8 10 Q30 30 30 70 Q30 20 52 8 Q62 40 30 70',  '#40c057')+pa('M8 70 H52 L46 110 H14Z','#e8590c')});
def('toybox',{w:110,h:80,cat:'Bedroom',name:'Toy box',surf:[[0,110,0]],tap:(f,d)=>{shake(d);spawn(rnd(TOYS),f.x,f.y-80,2+Math.random()*4,-12)},
 draw:()=>r(0,10,110,70,'#4dabf7',10)+r(-4,0,118,20,'#1c7ed6',8)+tx(55,58,22,'TOYS')});
def('window',{w:170,h:130,cat:'Decor',name:'Window',wall:1,draw:()=>r(0,0,170,130,'#8b5a3c',10)+r(10,10,150,110,S.night?'#25356b':'#bfe8ff',6)+ci(119,45,14,S.night?'#f1f3f5':'#fff59a')+r(82,10,6,110,'#8b5a3c')+r(10,62,150,6,'#8b5a3c')+pa('M0 0 H36 Q24 65 34 138 H0Z','#ff8fab')+pa('M170 0 H134 Q146 65 136 138 H170Z','#ff8fab')});
const ARTS=[()=>r(0,0,90,60,'#a5d8ff')+pa('M0 60 L30 25 L50 45 L65 30 L90 60Z','#51cf66')+ci(70,15,8,'#ffd43b'),()=>r(0,0,90,60,'#fff0f6')+ci(45,30,10,'#ffd43b')+[0,72,144,216,288].map(a=>`<circle cx="${45+Math.cos(a*Math.PI/180)*16}" cy="${30+Math.sin(a*Math.PI/180)*16}" r="9" fill="#f783ac"/>`).join(''),
 ()=>r(0,0,90,60,'#74c0fc')+r(0,44,90,16,'#1c7ed6')+pa('M25 44 H65 L58 52 H32Z','#fff')+pa('M45 14 V42 H30Z','#ff6b6b'),()=>r(0,0,90,60,'#ffe066')+pa('M45 50 Q15 30 28 16 Q40 8 45 22 Q50 8 62 16 Q75 30 45 50Z','#e64980')];
def('picture',{w:100,h:80,cat:'Decor',name:'Picture',wall:1,tap:f=>{f.on=((f.on|0)+1)%ARTS.length;sfx.click();redraw(f)},draw:f=>r(0,0,100,80,'#f2c94c',6)+`<g transform="translate(5 10)">${ARTS[f.on|0]()}</g>`});
def('clock',{w:70,h:70,cat:'Decor',name:'Clock',wall:1,tap:f=>{f.on=((f.on|0)+1)%12;sfx.click();redraw(f)},draw:f=>ci(35,35,35,'#ff8787')+ci(35,35,28,'#fff')+`<line x1="35" y1="35" x2="35" y2="14" stroke="#333" stroke-width="3" stroke-linecap="round"/><line x1="35" y1="35" x2="35" y2="20" stroke="#e03131" stroke-width="4" stroke-linecap="round" transform="rotate(${(f.on|0)*30} 35 35)"/>`+ci(35,35,3,'#333')});
def('shelf',{w:160,h:30,cat:'Decor',name:'Shelf',wall:1,surf:[[0,160,0]],draw:()=>r(0,0,160,12,'#8b5a3c',4)+pa('M20 12 V30 H34Z M140 12 V30 H126Z','#6b4630')});
def('bookshelf',{w:140,h:220,cat:'Bedroom',name:'Bookshelf',surf:[[0,140,0]],tap:(f,d)=>{shake(d);spawn(rnd(['📕','📗','📘','📙']),f.x,f.y-150,-3+Math.random()*6,-6)},
 draw:()=>r(0,0,140,220,'#a46a3f',8)+[20,90,160].map(y=>r(10,y,120,56,'#7a4a2a',3)+[...Array(6)].map((_,i)=>r(14+i*19,y+8+(i%2)*6,15,48-(i%2)*6,rnd2(i+y),2)).join('')).join('')});
function rnd2(i){return ['#ff6b6b','#4dabf7','#ffd43b','#69db7c','#da77f2','#ffa94d'][i%6]}
def('bed',{w:260,h:130,cat:'Bedroom',name:'Bed',col:1,surf:[[20,250,60]],seats:[[205,52,'lie']],
 draw:f=>{const c=f.col||'#748ffc';return r(0,0,32,130,'#a46a3f',10)+r(236,44,24,86,'#a46a3f',8)+r(20,60,230,46,'#fff',14)+r(112,56,138,50,c,14)+r(112,56,138,10,shade(c,30),6)+el(64,58,32,13,'#fff')+el(64,58,26,9,'#f1f3f5')+r(30,104,220,14,'#8b5a3c',4)}});
def('wardrobe',{w:160,h:290,cat:'Bedroom',name:'Wardrobe',surf:[[0,160,10]],tap:(f,d)=>{shake(d);spawn(rnd([...HATS,...FACE]),f.x-60,f.y-150,-(3+Math.random()*4),-9)},
 draw:()=>r(0,10,160,270,'#c08457',10)+r(-6,0,172,20,'#a46a3f',6)+r(12,30,64,236,'#d39a6a',6)+r(84,30,64,236,'#d39a6a',6)+ci(68,150,5,'#ffd43b')+ci(92,150,5,'#ffd43b')+tx(80,90,34,'👒')+r(20,280,14,10,'#6b4630')+r(126,280,14,10,'#6b4630')});
def('fridge',{w:130,h:250,cat:'Kitchen',name:'Fridge',surf:[[5,125,0]],tap:(f,d)=>{shake(d);spawn(rnd(FOODS.slice(0,26)),f.x-55,f.y-130,-(3+Math.random()*4),-9)},
 draw:()=>`<rect width="130" height="250" rx="16" fill="#eef4f8" stroke="#b8c7d3" stroke-width="4"/>`+ln('M2 90 H128','#b8c7d3',4)+r(104,30,8,40,'#9aaab7',4)+r(104,110,8,60,'#9aaab7',4)+ci(30,40,7,'#ff6b6b')+ci(52,55,6,'#ffd43b')+r(24,120,34,26,'#fff')});
def('stove',{w:130,h:150,cat:'Kitchen',name:'Stove',surf:[[6,124,10]],tap:(f)=>cook(f),
 draw:f=>r(0,16,130,134,'#e9ecef',10)+r(0,6,130,12,'#495057',4)+el(35,8,22,4,f.on?'#ff6b6b':'#343a40')+el(95,8,22,4,f.on?'#ff6b6b':'#343a40')+r(15,60,100,62,'#343a40',8)+r(25,70,80,42,f.on?'#ffa94d':'#495057',6)+ci(30,36,6,'#adb5bd')+ci(65,36,6,'#adb5bd')+ci(100,36,6,'#adb5bd')});
def('kcounter',{w:180,h:150,cat:'Kitchen',name:'Counter',surf:[[0,180,4]],tap:(f,d)=>{shake(d);spawn(rnd(['🍞','🥚','🧀','🥔','🌽','🥩']),f.x,f.y-110,-3+Math.random()*6,-9)},
 draw:()=>r(0,8,180,142,'#ffe8cc',6)+r(10,30,75,110,'#ffd8a8',6)+r(95,30,75,110,'#ffd8a8',6)+ci(75,85,4,'#a9746e')+ci(105,85,4,'#a9746e')+r(0,0,180,14,'#868e96',4)});
def('toilet',{w:80,h:130,cat:'Bathroom',name:'Toilet',seats:[[40,115,'sit']],tap:(f,d)=>flushT(f,d),
 draw:()=>`<rect x="10" y="0" width="60" height="52" rx="8" fill="#f8f9fa" stroke="#ced4da" stroke-width="3"/>`+r(52,10,12,6,'#adb5bd',3)+pa('M2 70 H78 Q76 110 50 112 L54 130 H26 L30 112 Q4 110 2 70Z','#fff','stroke="#ced4da" stroke-width="3"')+el(40,70,38,10,'#dee2e6')+el(40,70,28,6,'#74c0fc')});
def('sink',{w:90,h:150,cat:'Bathroom',name:'Sink',surf:[[0,90,52]],tap:f=>{sfx.splash();fx('💧',f.x,f.y-110,4)},
 draw:()=>r(40,26,10,26,'#adb5bd',3)+r(40,24,28,8,'#adb5bd',3)+r(0,50,90,22,'#fff',10)+el(45,54,36,6,'#d0ebff')+r(32,70,26,80,'#f1f3f5',8)});
def('bathtub',{w:260,h:120,cat:'Bathroom',name:'Bathtub',seats:[[215,42,'lie']],surf:[[0,260,30]],tap:f=>{f.on=!f.on;sfx.splash();fx('🫧',f.x,f.y-90,5);redraw(f)},
 draw:f=>r(230,0,10,34,'#adb5bd',3)+r(214,0,26,8,'#adb5bd',3)+el(130,34,124,12,'#a5d8ff')+(f.on?[30,70,110,150,190,220].map((x,i)=>ci(x,28-(i%2)*6,12+(i%3)*3,'#fff')).join(''):'')+`<rect x="0" y="30" width="260" height="78" rx="32" fill="#fff" stroke="#ced4da" stroke-width="3"/>`+r(30,104,16,16,'#adb5bd',6)+r(214,104,16,16,'#adb5bd',6)});
def('tpaper',{w:50,h:50,cat:'Bathroom',name:'Paper roll',wall:1,tap:f=>spawn('🧻',f.x,f.y,-1,-3),draw:()=>r(0,10,50,8,'#adb5bd',4)+ci(25,30,18,'#fff')+ci(25,30,6,'#dee2e6')+r(7,30,36,20,'#fff')});
def('mirror',{w:120,h:150,cat:'Bathroom',name:'Mirror',wall:1,tap:f=>{sfx.sparkle();fx('✨',f.x,f.y-80,3)},draw:()=>el(60,75,60,75,'#f2c94c')+el(60,75,50,65,'#dff4ff')+ln('M30 50 L55 30 M28 75 L75 38','#fff',7)});
def('counter',{w:400,h:150,cat:'Café',name:'Long counter',surf:[[0,400,4]],draw:()=>r(0,12,400,138,'#f4a261',6)+[20,145,270].map(x=>r(x,34,110,100,'#e98d43',8)).join('')+r(0,0,400,16,'#8b5a3c',5)});
def('coffee',{w:80,h:80,cat:'Café',name:'Coffee maker',tap:f=>{spawn('☕',f.x,f.y-8,0,0);fx('💨',f.x,f.y-80)},draw:()=>r(0,0,80,80,'#495057',10)+r(10,10,60,18,'#868e96',4)+ci(60,19,5,'#ff6b6b')+r(34,30,12,14,'#212529')+r(26,56,28,22,'#fff',4)});
def('case',{w:200,h:62,cat:'Café',name:'Cake case',surf:[[0,200,0]],tap:(f,d)=>{shake(d);spawn(rnd(['🍰','🧁','🍩','🥐','🍪']),f.x-80+Math.random()*160,f.y-64,0,-4)},
 draw:()=>`<rect width="200" height="62" rx="8" fill="rgba(210,240,255,.75)" stroke="#fff" stroke-width="4"/>`+tx(100,44,30,'🍰🧁🍩🥐')});
def('menuboard',{w:200,h:120,cat:'Café',name:'Menu board',wall:1,draw:()=>r(0,0,200,120,'#8b5a3c',10)+r(8,8,184,104,'#2f3e46',6)+tx(100,40,24,'MENU')+tx(100,72,18,'☕ 2  🍰 3','#ffd43b')+tx(100,98,18,'🍩 1  🥐 2','#ffd43b')});
def('jukebox',{w:110,h:215,cat:'Café',name:'Jukebox',tap:f=>{sfx.tune();fx('🎵',f.x,f.y-190,3);setTimeout(()=>fx('🎶',f.x,f.y-190,3),900);
  S.ents.filter(e=>e.scene===f.scene&&(e.kind==='char'||e.kind==='pet')).forEach(c=>anim(els.get(c.id),'dance',2600))},
 draw:()=>pa('M0 215 V60 Q0 0 55 0 Q110 0 110 60 V215Z','#e64980')+pa('M12 205 V64 Q12 14 55 14 Q98 14 98 64 V205Z','#ffd43b')+pa('M24 120 V68 Q24 28 55 28 Q86 28 86 68 V120Z','#4dabf7')+ci(55,160,26,'#495057')+ci(55,160,12,'#868e96')+tx(55,86,34,'♪')});
def('grocery',{w:200,h:230,cat:'Shop',name:'Grocery shelf',surf:[[0,200,0]],tap:(f,d)=>{shake(d);spawn(rnd(['🥚','🥩','🌽','🍞','🥔','🧀','🥛','🍎','🍌','🥕','🍉','🧃']),f.x,f.y-120,-4+Math.random()*8,-8)},
 draw:()=>r(0,0,200,230,'#e9ecef',8)+[14,84,154].map((y,i)=>r(8,y,184,60,'#fff',4)+tx(100,y+46,34,['🍎🍌🥕🌽','🥛🧀🥚🍞','🍉🥔🧃🥩'][i])+r(8,y+58,184,6,'#2f9e44',2)).join('')});
def('register',{w:140,h:120,cat:'Shop',name:'Checkout',surf:[[0,62,40]],tap:f=>{sfx.ding();fx('🪙',f.x+30,f.y-110,4);bubble('Ka-ching!',f.x+30,f.y-130)},
 draw:()=>r(0,40,140,80,'#2f9e44',8)+r(10,52,120,56,'#40c057',6)+r(72,0,60,42,'#495057',8)+r(80,6,44,14,'#8ce99a',3)+r(78,26,48,10,'#868e96',3)});
def('cart',{w:110,h:100,cat:'Shop',name:'Cart',surf:[[12,96,40]],tap:(f,d)=>{shake(d);sfx.click()},
 draw:()=>pa('M8 20 H104 L92 70 H22Z','none','stroke="#868e96" stroke-width="5" stroke-linejoin="round"')+ln('M30 20 L36 70 M55 20 V70 M80 20 L76 70 M14 42 H98','#adb5bd',3)+ln('M0 6 H12 L22 70 H94','#495057',5)+ci(30,90,9,'#343a40')+ci(86,90,9,'#343a40')});
def('hbed',{w:260,h:140,cat:'Clinic',name:'Clinic bed',seats:[[205,62,'lie']],surf:[[20,250,70]],tap:f=>{sfx.sparkle();fx('❤️',f.x,f.y-110,3)},
 draw:()=>r(0,20,14,120,'#adb5bd',5)+r(246,40,14,100,'#adb5bd',5)+r(10,70,240,30,'#e7f5ff',10)+r(120,66,130,34,'#74c0fc',10)+el(60,68,32,12,'#fff')+r(20,98,220,10,'#868e96',4)+ci(30,128,10,'#495057')+ci(230,128,10,'#495057')});
def('xray',{w:180,h:140,cat:'Clinic',name:'X-ray screen',wall:1,tap:f=>{f.on=!f.on;sfx.click();redraw(f)},
 draw:f=>r(0,0,180,140,'#495057',10)+r(10,10,160,120,f.on?'#1864ab':'#212529',6)+(f.on?ci(90,34,14,'#e7f5ff')+r(86,48,8,44,'#e7f5ff',3)+ln('M66 56 H114 M68 66 H112 M70 76 H110 M62 54 L50 86 M118 54 L130 86 M84 92 L76 124 M96 92 L104 124','#e7f5ff',5):tx(90,78,18,'TAP ME','#495057'))});
def('medcab',{w:120,h:120,cat:'Clinic',name:'Supply box',wall:1,tap:(f,d)=>{shake(d);spawn(rnd(['🩹','🌡️','🍭','🧸']),f.x,f.y,-3+Math.random()*6,-5)},
 draw:()=>r(0,0,120,120,'#fff',12)+`<rect width="120" height="120" rx="12" fill="none" stroke="#ced4da" stroke-width="4"/>`+pa('M60 92 Q22 66 34 44 Q46 28 60 46 Q74 28 86 44 Q98 66 60 92Z','#ff6b6b')});
def('desk',{w:120,h:110,cat:'School',name:'Desk',surf:[[0,120,6]],draw:()=>r(0,0,120,16,'#e8b77f',5)+r(8,16,104,26,'#d6a46c',3)+r(12,40,8,70,'#868e96')+r(100,40,8,70,'#868e96')});
const DOODLES=['A B C','1 + 1 = 2','☺ hello!','★ ☀ ♥'];
def('chalkboard',{w:300,h:160,cat:'School',name:'Chalkboard',wall:1,tap:f=>{f.on=((f.on|0)+1)%DOODLES.length;sfx.click();redraw(f)},
 draw:f=>r(0,0,300,160,'#8b5a3c',10)+r(10,10,280,130,'#2b8a3e',4)+tx(150,90,44,DOODLES[f.on|0],'#f8f9fa')+r(30,140,60,8,'#fff',3)});
def('bell',{w:60,h:70,cat:'School',name:'Bell',wall:1,tap:f=>{sfx.bell();fx('🔔',f.x,f.y-60);S.ents.filter(e=>e.scene===f.scene&&e.kind==='char').forEach(c=>{anim(els.get(c.id),'hop',460)})},
 draw:()=>r(25,0,10,14,'#868e96')+pa('M6 56 Q6 14 30 14 Q54 14 54 56Z','#fcc419')+r(0,52,60,8,'#f59f00',4)+ci(30,64,6,'#f59f00')});
def('tree',{w:280,h:390,cat:'Outside',name:'Apple tree',tap:(f,d)=>{shake(d);spawn(rnd(['🍎','🍐','🍊','🍎']),f.x-90+Math.random()*180,f.y-240,0,0);fx('🍃',f.x,f.y-260,2)},
 draw:()=>pa('M115 390 Q120 270 118 190 H162 Q160 270 168 390Z','#8b5a3c')+ci(140,130,95,'#40a85a')+ci(70,170,62,'#4cbd68')+ci(212,170,62,'#4cbd68')+ci(140,80,65,'#5ccc77')+[[100,120],[180,100],[160,180],[60,180]].map(([x,y])=>ci(x,y,8,'#ff6b6b')).join('')});
def('palm',{w:220,h:380,cat:'Outside',name:'Palm tree',tap:(f,d)=>{shake(d);spawn('🥥',f.x+Math.random()*40-20,f.y-300,-3+Math.random()*6,0)},
 draw:()=>pa('M100 380 Q90 240 116 110 H130 Q110 240 124 380Z','#b08050')+[[-50,10],[-20,-30],[30,-34],[60,8],[10,40]].map(([dx,dy])=>pa(`M122 110 Q${122+dx} ${80+dy} ${122+dx*2} ${110+dy*1.6} Q${122+dx} ${100+dy} 122 116Z`,'#2f9e44')).join('')+ci(114,118,9,'#8b5a3c')+ci(130,120,9,'#8b5a3c')});
def('bench',{w:240,h:110,cat:'Outside',name:'Bench',surf:[[0,240,52]],seats:[[60,97,'sit'],[120,97,'sit'],[180,97,'sit']],
 draw:()=>r(10,0,220,16,'#c0723d',6)+r(10,24,220,16,'#c0723d',6)+r(30,0,10,56,'#6b4630')+r(200,0,10,56,'#6b4630')+r(0,48,240,16,'#d9884d',6)+r(18,62,10,48,'#6b4630')+r(212,62,10,48,'#6b4630')});
def('fountain',{w:200,h:160,cat:'Outside',name:'Fountain',surf:[[10,190,82]],tap:f=>{sfx.splash();fx('💧',f.x,f.y-150,6)},
 draw:()=>ln('M100 18 Q70 -10 50 40 M100 18 Q130 -10 150 40','#a5e3ff',6)+r(92,18,16,70,'#adb5bd')+el(100,20,30,8,'#ced4da')+r(0,80,200,80,'#adb5bd',16)+el(100,82,100,14,'#ced4da')+el(100,84,86,9,'#6ec6ff')});
def('flowers',{w:120,h:70,cat:'Outside',name:'Flower bed',tap:f=>spawn(rnd(['🌸','🌼','🌷','🌻']),f.x,f.y-60,-(2+Math.random()*3),-8),
 draw:()=>['#ff6b6b','#ffd43b','#f783ac','#ffa94d','#da77f2'].map((c,i)=>r(12+i*22,30,4,40,'#2b8a3e')+ci(14+i*22,26+(i%2)*8,10,c)+ci(14+i*22,26+(i%2)*8,4,'#fff3bf')).join('')});
def('umbrella',{w:160,h:230,cat:'Outside',name:'Beach umbrella',tap:(f,d)=>{shake(d);sfx.click()},
 draw:()=>r(77,40,6,190,'#868e96')+pa('M0 60 Q80 -30 160 60Z','#ff6b6b')+pa('M40 60 Q80 -20 80 0 Q80 -20 120 60Z','#fff')});
def('towel',{w:200,h:30,cat:'Outside',name:'Beach towel',col:1,low:1,surf:[[0,200,8]],seats:[[175,-6,'lie']],draw:f=>{const c=f.col||'#4dabf7';return r(0,6,200,24,c,6)+r(0,12,200,6,'#fff')+r(0,22,200,4,'#fff')}});
def('sandcastle',{w:120,h:110,cat:'Outside',name:'Sandcastle',tap:f=>{sfx.sparkle();fx('✨',f.x,f.y-90,3);spawn(rnd(['🦀','🐚','⭐','🐚']),f.x+50,f.y-40,3,-6)},
 draw:()=>r(10,50,100,60,'#e9c46a',4)+r(0,30,34,80,'#f4d58d',3)+r(86,30,34,80,'#f4d58d',3)+r(42,20,36,90,'#f4d58d',3)+pa('M42 20 L60 0 L78 20Z','#e9c46a')+r(58,-16,3,18,'#495057')+pa('M61 -16 L76 -11 L61 -6Z','#ff6b6b')+r(50,80,20,30,'#c9a14a',10)});
def('icecart',{w:160,h:170,cat:'Outside',name:'Ice cream cart',surf:[[10,150,40]],tap:(f,d)=>{shake(d);spawn(rnd(['🍦','🍧','🍨']),f.x,f.y-150,-3+Math.random()*6,-6)},
 draw:()=>pa('M0 34 Q80 -14 160 34Z','#f783ac')+r(76,10,8,30,'#fff')+r(10,40,140,90,'#fff',10)+r(10,40,140,14,'#ffc9de',6)+tx(80,104,30,'🍦🍨')+ci(36,148,18,'#495057')+ci(124,148,18,'#495057')});
def('stylechair',{w:120,h:150,cat:'Salon',name:'Salon chair',seats:[[60,120,'sit']],draw:()=>r(20,0,80,82,'#e64980',22)+r(5,70,110,18,'#f06595',8)+r(55,88,10,46,'#868e96')+el(60,140,45,8,'#adb5bd')});
def('salonshelf',{w:200,h:70,cat:'Salon',name:'Bottle shelf',wall:1,surf:[[0,200,50]],draw:()=>pa('M20 50 V22 Q20 14 28 14 H36 Q44 14 44 22 V50Z','#f783ac')+r(60,20,22,30,'#4dabf7',6)+r(66,10,10,12,'#1c7ed6')+pa('M100 50 Q100 18 116 18 Q132 18 132 50Z','#69db7c')+r(150,24,30,26,'#ffd43b',5)+r(0,50,200,12,'#9c6ad6',4)});
def('fence',{w:1000,h:70,fixed:1,wall:1,low:1,draw:()=>[...Array(26)].map((_,i)=>`<path d="M${i*40+6} 70 V12 L${i*40+18} 0 L${i*40+30} 12 V70Z" fill="#fff4e0" stroke="#e0c9a6" stroke-width="2"/>`).join('')+r(0,22,1000,8,'#e0c9a6')+r(0,50,1000,8,'#e0c9a6')});
def('cloud',{w:170,h:60,fixed:1,wall:1,low:1,draw:()=>S.night?'':el(60,38,55,22,'#fff')+el(105,30,45,26,'#fff')});
def('sun',{w:96,h:96,fixed:1,wall:1,tap:()=>{S.night=!S.night;sfx.sparkle();render();save()},
 draw:()=>S.night?ci(48,48,34,'#f1f3f5')+ci(64,38,30,'#25356b'):[...Array(8)].map((_,i)=>`<rect x="45" y="0" width="6" height="18" rx="3" fill="#ffc53d" transform="rotate(${i*45} 48 48)"/>`).join('')+ci(48,48,28,'#ffd43b')});
def('stars',{w:1000,h:300,fixed:1,wall:1,low:1,draw:()=>S.night?[...Array(40)].map((_,i)=>ci((i*263)%1000,(i*97)%280,1+i%3,'rgba(255,255,255,.8)')).join(''):''});

/* ---------- characters & pets ---------- */
function charSVG(c,mini){
  const s=mini||c.size!=='kid'?1:.8,k=c.skin,h=c.hair,m=c.mood;let back='',front='';
  const cap=pa('M14 38 Q14 8 40 8 Q66 8 66 38 Q60 22 40 22 Q22 22 14 38Z',h);
  switch(c.style){
    case 'short':front=cap;break;
    case 'long':back=pa('M12 36 Q12 4 40 4 Q68 4 68 36 L70 86 Q58 92 54 72 L26 72 Q22 92 10 86Z',h);front=pa('M14 36 Q16 8 40 8 Q64 8 66 36 Q54 18 40 24 Q26 18 14 36Z',h);break;
    case 'puffs':back=ci(13,18,13,h)+ci(67,18,13,h);front=cap;break;
    case 'spiky':front=pa('M14 36 L15 14 L24 21 L27 4 L36 17 L42 2 L48 17 L56 6 L58 21 L66 14 L66 36 Q56 22 40 22 Q24 22 14 36Z',h);break;
    case 'bun':back=ci(40,6,12,h);front=cap;break;
    case 'pony':back=pa('M58 12 Q88 18 78 64 Q70 44 58 34Z',h);front=cap;break;
    case 'curly':back=[[14,32],[18,15],[30,6],[44,4],[58,9],[66,22],[68,40],[12,46]].map(([x,y])=>ci(x,y,11,h)).join('');front=cap;break;
    case 'mohawk':front=pa('M32 22 Q30 -4 40 -8 Q50 -4 48 22Z',h);break;
  }
  let eyes;
  const arcs=(d)=>ln(d?'M27 38 Q31 43 35 38 M45 38 Q49 43 53 38':'M27 41 Q31 36 35 41 M45 41 Q49 36 53 41','#222',3);
  if(m==='wow')eyes=ci(31,40,4.6,'#222')+ci(49,40,4.6,'#222');
  else if(m==='yum')eyes=arcs(0);else if(m==='sleep')eyes=arcs(1);
  else if(c.eyes==='happy')eyes=arcs(0);
  else if(c.eyes==='big')eyes=ci(31,39,6.5,'#fff')+ci(49,39,6.5,'#fff')+ci(32,40,3.6,'#222')+ci(50,40,3.6,'#222');
  else eyes=ci(31,40,3.4,'#222')+ci(49,40,3.4,'#222')+ci(32.2,38.8,1.1,'#fff')+ci(50.2,38.8,1.1,'#fff')+(c.eyes==='lash'?ln('M26 36 L28 38 M28 34 L30 37 M54 36 L52 38 M52 34 L50 37','#222',1.8):'');
  const mouth=m==='wow'?el(40,53,4.5,5.5,'#7a2c2c'):m==='yum'?`<ellipse class="chew" cx="40" cy="53" rx="6" ry="4" fill="#7a2c2c"/>`:m==='sleep'?el(40,53,3,2,'#7a2c2c'):ln('M33 50 Q40 57 47 50','#7a2c2c',3);
  const o=c.outfit||'tee',sh=c.shirt,pt=c.pants,sd=shade(sh,-22);
  const sit=!mini&&c.seat&&seatPos(c.seat)?.pose==='sit',ly=sit?135:150,lh=sit?26:42;
  const legs=o==='dress'?r(29,112,10,lh-6,pt,5)+r(41,112,10,lh-6,pt,5):r(27,106,12,lh,pt,5)+r(41,106,12,lh,pt,5);
  const torso=o==='dress'?pa('M25 66 Q40 60 55 66 L64 122 Q40 128 16 122Z',sh):
    o==='overalls'?r(21,64,38,50,sh,13)+r(25,84,30,30,pt,6)+r(28,66,4,20,pt)+r(48,66,4,20,pt)+ci(30,86,2.5,'#ffd43b')+ci(50,86,2.5,'#ffd43b'):
    o==='hoodie'?el(40,66,20,8,sd)+r(21,64,38,50,sh,13)+r(28,94,24,12,sd,5)+ln('M36 68 V80 M44 68 V80','#fff',1.6):r(21,64,38,50,sh,13);
  const hat=c.hat?tx(40,16,34,c.hat,'#000'):'';
  const face=c.face?tx(40,50,30,c.face,'#000'):'';
  const vb=mini?'4 -10 72 104':'0 0 80 160';
  return `<svg viewBox="${vb}" width="80" height="160"><g transform="translate(40 160) scale(${s}) translate(-40 -160)">
  ${el(40,156,22,4,'rgba(0,0,0,.18)')}${back}${legs}${el(32,ly,8,5,c.shoes||'#3a2a2a')}${el(48,ly,8,5,c.shoes||'#3a2a2a')}
  ${r(11,68,11,38,sh,5.5)}${r(58,68,11,38,sh,5.5)}${ci(16.5,108,6,k)}${ci(63.5,108,6,k)}${r(35,56,10,12,k)}${torso}
  ${ci(40,38,26,k)}${ci(15,40,5,k)}${ci(65,40,5,k)}${front}${eyes}
  <circle cx="25" cy="48" r="4" fill="#ff8a8a" opacity=".45"/><circle cx="55" cy="48" r="4" fill="#ff8a8a" opacity=".45"/>
  ${mouth}${face}${hat}</g></svg>`;
}
const PETHEAD={cat:[54,26],dog:[54,26],bunny:[52,30],hamster:[46,36]};
function petSVG(p,mini){
  const c=p.col,d=shade(c,-30),l=shade(c,30),m=p.mood,[hx,hy]=PETHEAD[p.species];
  let b='';
  if(p.species==='cat')b=ln('M14 42 Q0 30 6 12',c,7)+el(32,46,22,14,c)+r(16,52,7,12,c,3)+r(40,52,7,12,c,3)+pa('M42 20 L43 4 L52 14Z M58 14 L66 4 L66 22Z',c)+ci(hx,hy,15,c)+ci(hx+1,hy+5,2,'#ff8fab')+ln(`M${hx+6} ${hy+5} H${hx+18} M${hx-4} ${hy+5} H${hx-16}`,'rgba(0,0,0,.35)',1.2);
  if(p.species==='dog')b=ln('M12 40 Q2 28 8 16',c,7)+el(32,44,22,14,c)+r(16,50,8,14,c,3)+r(40,50,8,14,c,3)+ci(hx,hy,15,c)+el(hx-12,hy,6,12,d)+el(hx+12,hy,6,12,d)+el(hx+2,hy+7,8,6,l)+ci(hx+3,hy+4,2.6,'#333')+(m!=='yum'?el(hx+3,hy+13,3,4,'#ff8fab'):'');
  if(p.species==='bunny')b=ci(14,46,7,'#fff')+ci(32,46,17,c)+el(22,60,8,4,c)+el(42,60,8,4,c)+el(46,8,5,15,c)+el(58,8,5,15,c)+el(46,8,2,10,'#ffc9de')+el(58,8,2,10,'#ffc9de')+ci(hx,hy,13,c)+ci(hx+1,hy+5,2,'#ff8fab');
  if(p.species==='hamster')b=el(36,46,26,18,c)+el(42,52,14,9,'#fff8ee')+ci(30,28,6,d)+ci(56,28,6,d)+ci(hx-9,hy+6,4,'#ffc9de')+ci(hx+13,hy+6,4,'#ffc9de')+ci(hx+2,hy+5,1.8,'#c2255c')+el(24,62,5,3,'#ffc9de')+el(48,62,5,3,'#ffc9de');
  const ex=[hx-5,hx+6],ey=hy-2;
  const eyes=m==='yum'||m==='sleep'?ln(`M${ex[0]-3} ${ey} Q${ex[0]} ${ey+(m==='sleep'?3:-3)} ${ex[0]+3} ${ey} M${ex[1]-3} ${ey} Q${ex[1]} ${ey+(m==='sleep'?3:-3)} ${ex[1]+3} ${ey}`,'#222',2.2):
    ex.map(x=>ci(x,ey,m==='wow'?4.5:3.6,'#fff')+ci(x,ey,m==='wow'?3.2:2.4,'#222')).join('');
  const mouth=m==='yum'?`<ellipse class="chew" cx="${hx+1}" cy="${hy+9}" rx="3.5" ry="2.5" fill="#7a2c2c"/>`:'';
  const flip=(p.dir||1)<0?'translate(72 0) scale(-1 1)':'';
  return `<svg viewBox="${mini?'0 -6 72 72':'0 0 72 64'}" width="72" height="64">${mini?'':el(36,62,24,3,'rgba(0,0,0,.18)')}<g transform="${flip}">${b}${eyes}${mouth}</g></svg>`;
}
function furnSVG(f,box){const t=FT[f.type];return box?`<svg viewBox="-6 -6 ${t.w+12} ${t.h+12}" preserveAspectRatio="xMidYMid meet">${t.draw(f)}</svg>`:`<svg width="${t.w}" height="${t.h}" viewBox="0 0 ${t.w} ${t.h}">${t.draw(f)}</svg>`}

/* ---------- state ---------- */
let S;
const newId=()=>S.nid++;
function mkChar(o={}){return Object.assign({id:S?newId():0,kind:'char',name:rnd(NAMES),size:Math.random()<.35?'kid':'adult',skin:rnd(SKINS.slice(0,6)),style:rnd(STYLES.slice(0,8)),hair:rnd(HAIRC),eyes:rnd(EYES),outfit:rnd(OUTFITS),shirt:rnd(CLOTH),pants:rnd(CLOTH),shoes:rnd(['#3a2a2a','#ff6b6b','#4dabf7','#fff','#ffd43b']),hat:null,face:null,held:null,seat:null,on:null,mood:'happy',scene:'living',x:500,y:500},o)}
function mkPet(o={}){return Object.assign({id:S?newId():0,kind:'pet',species:rnd(PETS),col:rnd(PETC),name:rnd(PNAMES),dir:1,mood:'happy',on:null,scene:'living',x:500,y:520},o)}
function mkItem(emoji,scene,x,y){return {id:newId(),kind:'item',emoji,scene,x,y,heldBy:null,on:null}}
function mkFurn(type,scene,x,y,o={}){const t=FT[type];return Object.assign({id:newId(),kind:'furn',type,scene,x,y,on:null,col:t.col?rnd(FURNC):null},o)}
function seed(){
  S={place:'living',map:false,night:false,dark:{},last:{},nid:1,ents:[]};
  const F=(t,sc,x,y,o)=>{const f=mkFurn(t,sc,x,y,o);S.ents.push(f);return f};
  const I=(em,f,lx)=>{const t=FT[f.type];S.ents.push(mkItem(em,f.scene,f.x-t.w/2+lx,f.y-t.h+t.surf[0][2]))};
  const IF=(em,sc,x,y)=>S.ents.push(mkItem(em,sc,x,y));
  const C=(o,f,i)=>{const c=mkChar(o);S.ents.push(c);if(f)sitOn(c,f.id+':'+i);return c};
  const P=o=>S.ents.push(mkPet(o));
  // living
  F('window','living',385,190);F('picture','living',160,170);F('rug','living',450,575,{col:'#7fb7e8'});
  const sofa=F('sofa','living',400,425,{col:'#e8677a'});F('tv','living',130,425);F('lamp','living',790,425);
  const tb=F('table','living',665,425);F('plant','living',930,425);F('toybox','living',110,575);
  I('🍎',tb,60);I('🍪',tb,100);IF('🧸','living',700,540);
  C({name:'Pip',size:'adult',skin:'#f5c79e',style:'puffs',hair:'#e77fc4',eyes:'lash',outfit:'tee',shirt:'#ffd43b',pants:'#4dabf7'},sofa,0);
  C({name:'Juno',size:'adult',skin:'#8d5a35',style:'bun',hair:'#2b1d14',eyes:'dot',outfit:'dress',shirt:'#38d9a9',pants:'#748ffc',x:560,y:525,scene:'living'});
  P({name:'Mittens',species:'cat',col:'#f4a261',scene:'living',x:290,y:545});
  // kitchen
  F('window','kitchen',300,190);const sh=F('shelf','kitchen',640,180);
  const kc=F('kcounter','kitchen',570,425);const st=F('stove','kitchen',740,425);F('fridge','kitchen',900,425);
  const kt=F('table','kitchen',250,480);const ch1=F('chair','kitchen',150,480,{col:'#ffa94d'});F('chair','kitchen',350,480,{col:'#ffa94d'});
  I('🍞',sh,40);I('🧀',sh,110);I('🥚',st,40);I('🥔',kc,50);I('🌽',kc,120);I('🥛',kt,75);
  C({name:'Kip',size:'kid',skin:'#e0a878',style:'curly',hair:'#c8873a',eyes:'big',outfit:'overalls',shirt:'#ffffff',pants:'#4dabf7'},ch1,0);
  // bedroom
  F('window','bedroom',500,190);F('picture','bedroom',250,165,{on:1});F('rug','bedroom',470,575,{col:'#f783ac'});
  const bed=F('bed','bedroom',330,430,{col:'#748ffc'});const bs=F('bookshelf','bedroom',720,430);F('lamp','bedroom',600,430);F('wardrobe','bedroom',890,430);F('plant','bedroom',140,430);
  I('📕',bs,40);I('🧸',bed,180);
  C({name:'Otto',size:'kid',skin:'#ffe0c2',style:'short',hair:'#f2d16b',eyes:'dot',outfit:'hoodie',shirt:'#9775fa',pants:'#495057'},bed,0);
  P({name:'Clover',species:'bunny',col:'#ffffff',scene:'bedroom',x:560,y:540});
  // bathroom
  F('mirror','bath',200,190);F('tpaper','bath',330,350);F('sink','bath',200,430);F('toilet','bath',420,430);
  const tub=F('bathtub','bath',700,430);F('plant','bath',930,430);I('🦆',tub,60);
  // cafe
  F('menuboard','cafe',160,160);F('window','cafe',640,200);const ct=F('counter','cafe',240,420);
  S.ents.push(mkFurn('coffee','cafe',110,274));S.ents.push(mkFurn('case','cafe',300,274));
  const rt=F('roundtable','cafe',660,420);const cc=F('chair','cafe',565,420,{col:'#7950f2'});F('chair','cafe',755,420,{col:'#7950f2'});F('jukebox','cafe',915,420);
  I('🍩',rt,45);I('☕',rt,80);
  C({name:'Rex',size:'adult',skin:'#ffe0c2',style:'spiky',hair:'#e0564e',eyes:'dot',outfit:'tee',shirt:'#4dabf7',pants:'#212529',hat:'🧢'},cc,0);
  // park
  F('stars','park',500,300);F('sun','park',908,120);F('cloud','park',470,110);F('cloud','park',700,160);F('fence','park',500,386);
  F('tree','park',160,425);F('bench','park',480,412);F('fountain','park',760,425);F('flowers','park',930,395);
  IF('⚽','park',620,520);IF('🪁','park',240,545);
  C({name:'Mo',size:'adult',skin:'#b87a4b',style:'short',hair:'#6b3e1f',eyes:'happy',outfit:'hoodie',shirt:'#ff6b6b',pants:'#868e96',face:'🕶️',scene:'park',x:330,y:505});
  P({name:'Biscuit',species:'dog',col:'#e9c46a',scene:'park',x:410,y:545});
  // salon
  F('salonshelf','salon',140,180);F('mirror','salon',390,260);F('stylechair','salon',390,425);F('chair','salon',105,425,{col:'#38d9a9'});F('plant','salon',230,425);F('wardrobe','salon',890,425);
  IF('🎀','salon',600,525);
  C({name:'Bea',size:'adult',skin:'#e0a878',style:'long',hair:'#f2d16b',eyes:'lash',outfit:'dress',shirt:'#da77f2',pants:'#ffffff',scene:'salon',x:180,y:520});
  // beach
  F('stars','beach',500,300);F('sun','beach',100,120);F('cloud','beach',640,90);F('palm','beach',140,440);F('umbrella','beach',620,425);
  const tw=F('towel','beach',600,525,{col:'#4dabf7'});F('sandcastle','beach',380,545);F('icecart','beach',870,440);
  IF('🏐','beach',250,565);IF('🐚','beach',480,585);
  C({name:'Ziggy',size:'adult',skin:'#5e3a22',style:'mohawk',hair:'#7bd389',eyes:'dot',outfit:'tee',shirt:'#ffa94d',pants:'#4dabf7',face:'🕶️'},tw,0);
  // classroom
  F('chalkboard','class',500,230);F('bell','class',840,140);F('clock','class',180,150);F('bookshelf','class',910,430);
  const d1=F('desk','class',300,480);const d2=F('desk','class',620,480);const sc1=F('chair','class',200,480,{col:'#4dabf7'});F('chair','class',520,480,{col:'#4dabf7'});
  I('📘',d1,40);I('🍎',d2,70);
  C({name:'Tess',size:'kid',skin:'#f5c79e',style:'pony',hair:'#6b3e1f',eyes:'big',outfit:'overalls',shirt:'#ffd43b',pants:'#e64980'},sc1,0);
  P({name:'Peanut',species:'hamster',col:'#f6d365',scene:'class',x:760,y:550});
  // school restroom
  F('mirror','sbath',260,190);F('sink','sbath',180,430);F('sink','sbath',320,430);F('toilet','sbath',560,430);F('toilet','sbath',740,430);F('tpaper','sbath',650,350);F('tpaper','sbath',830,350);F('plant','sbath',930,430);
  // shop
  F('grocery','shop',170,430);F('grocery','shop',410,430);F('fridge','shop',620,430);F('register','shop',850,440);F('cart','shop',560,570);F('plant','shop',940,430);
  C({name:'Sol',size:'adult',skin:'#8d5a35',style:'curly',hair:'#2b1d14',eyes:'happy',outfit:'tee',shirt:'#69db7c',pants:'#495057',scene:'shop',x:760,y:520});
  // clinic
  F('window','clinic',170,190);F('xray','clinic',480,210);F('medcab','clinic',720,180);F('clock','clinic',880,150);F('hbed','clinic',330,440);F('chair','clinic',650,440,{col:'#74c0fc'});F('plant','clinic',920,440);
  C({name:'Nell',size:'adult',skin:'#ffe0c2',style:'bun',hair:'#e8e8e8',eyes:'dot',outfit:'tee',shirt:'#ffffff',pants:'#74c0fc',face:'👓',scene:'clinic',x:780,y:520});
  attachAll();
}
function load(){try{const j=JSON.parse(localStorage.getItem('tinytown-v2'));if(j&&j.ents&&j.dark){j.ents.forEach(e=>{if(e.kind==='char'||e.kind==='pet')e.mood=e.seat&&seatPos(e.seat,j)?.pose==='lie'?'sleep':'happy';delete e.vx;delete e.vy});return j}}catch(e){}return null}
let saveT;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('tinytown-v2',JSON.stringify(S))}catch(e){}},400)}
const get=id=>S.ents.find(e=>e.id===id);
function seatPos(key,st=S){if(!key)return null;const [fid,i]=key.split(':').map(Number);const f=st.ents.find(e=>e.id===fid);if(!f)return null;const t=FT[f.type],s=t.seats&&t.seats[i];if(!s)return null;return {x:f.x-t.w/2+s[0],y:f.y-t.h+s[1],pose:s[2],f}}
function sitOn(c,key){const p=seatPos(key);if(!p)return;c.seat=key;c.scene=p.f.scene;c.x=p.x;c.y=p.y;c.on=null;c.mood=p.pose==='lie'?'sleep':'happy'}
function surfaces(scene,self){const out=[];for(const f of S.ents){if(f.kind!=='furn'||f.scene!==scene||f===self||(self&&f.on===self.id))continue;const t=FT[f.type];if(t.surf)for(const [a,b,y] of t.surf)out.push([f.x-t.w/2+a,f.x-t.w/2+b,f.y-t.h+y,f.id])}return out}
function attachAll(){for(const e of S.ents){if(e.kind==='furn'&&FT[e.type].wall)continue;if(e.seat||e.heldBy)continue;for(const s of surfaces(e.scene,e))if(e.x>=s[0]&&e.x<=s[1]&&Math.abs(e.y-s[2])<3){setOn(e,s[3]);break}}}
function setOn(e,fid){const f=fid&&get(fid);if(f){e.on=fid;e.odx=e.x-f.x;e.ody=e.y-f.y}else e.on=null}
S=load();if(!S)seed();

/* ---------- top bar, pocket, map ---------- */
function renderTop(){
  let h='';
  if(S.map)h+=`<span class="title">🗺 Tiny Town</span>`;
  else{const b=BUILD[PL[S.place].b];h+=`<button class="btn map" id="toMap">🗺 Map</button>`;
    h+=b.rooms.length>1?b.rooms.map(k=>`<button class="btn ${k===S.place?'on':''}" data-pl="${k}">${PL[k].name}</button>`).join(''):`<span class="title">${b.icon} ${b.name}</span>`;
    h+=`<button class="btn small" id="bld">🛋 Build</button>`}
  h+=`<button class="btn small" id="newF">＋ Friend</button><button class="btn small" id="newP">＋ Pet</button><button class="btn small" id="mute">${muted?'🔇':'🔊'}</button><button class="btn small" id="reset">↺</button>`;
  $('#top').innerHTML=h;
  $('#top').querySelectorAll('[data-pl]').forEach(b=>b.onclick=()=>go(b.dataset.pl));
  if($('#toMap'))$('#toMap').onclick=()=>{S.map=true;sfx.click();render();save()};
  if($('#bld'))$('#bld').onclick=openBuild;
  $('#newF').onclick=()=>openEditor(null,'char');$('#newP').onclick=()=>openEditor(null,'pet');
  $('#mute').onclick=()=>{muted=!muted;renderTop()};
  const rs=$('#reset');rs.onclick=()=>{if(rs.dataset.armed){try{localStorage.removeItem('tinytown-v2')}catch(e){}S=null;seed();render();save()}else{rs.dataset.armed=1;rs.textContent='Reset town? Tap again';setTimeout(()=>{if(rs.isConnected){delete rs.dataset.armed;rs.textContent='↺'}},2500)}};
}
function go(pl){S.map=false;S.place=pl;S.last[PL[pl].b]=pl;sfx.click();render();save()}
const pocketList=()=>S.ents.filter(e=>e.scene==='pocket'&&!e.heldBy);
function slotHTML(e){return e.kind==='char'?charSVG(e,1):e.kind==='pet'?petSVG(e,1):e.kind==='furn'?furnSVG(e,1):e.emoji}
function renderPocket(){
  const L=pocketList(),p=$('#pocket');
  p.innerHTML=`<div class="lbl">🎒<br>Pocket</div>`+[...Array(10)].map((_,i)=>{const e=L[i];return e?`<div class="slot" data-id="${e.id}">${slotHTML(e)}</div>`:`<div class="slot empty"></div>`}).join('')+`<div id="bin" title="Bin">🗑</div>`;
  p.querySelectorAll('.slot[data-id]').forEach(s=>s.addEventListener('pointerdown',unpocket));
}
function mapSVG(){
  const cnt=b=>S.ents.filter(e=>(e.kind==='char'||e.kind==='pet')&&PL[e.scene]&&PL[e.scene].b===b).length;
  const badge=(b,x,y)=>{const n=cnt(b);return n?`<g transform="translate(${x} ${y})">${ci(0,0,16,'#ff6b6b')}${tx(0,6,18,n)}</g>`:''};
  const label=(t,x,y)=>`<rect x="${x-t.length*6-14}" y="${y}" width="${t.length*12+28}" height="32" rx="16" fill="#fff"/>${tx(x,y+23,20,t,'#3a2a5a')}`;
  const bld=(id,x,y,w,h,wall,roof,name,extra='')=>`<g class="bld" data-b="${id}" transform="translate(${x} ${y})">
    ${r(8,h*.4+8,w,h*.6,'rgba(0,0,0,.18)',10)}${r(0,h*.4,w,h*.6,wall,10)}<path d="M-10 ${h*.44} L${w/2} 0 L${w+10} ${h*.44}Z" fill="${roof}" stroke="${roof}" stroke-width="10" stroke-linejoin="round"/>
    ${r(w/2-15,h-38,30,38,'#7a4a2a',7)}${r(14,h*.54,26,22,'#bfe8ff',4)}${r(w-40,h*.54,26,22,'#bfe8ff',4)}${extra}${label(name,w/2,h+8)}${badge(id,w+2,h*.42)}</g>`;
  return `<svg viewBox="0 0 1000 600" width="1000" height="600">
  ${[...Array(9)].map((_,i)=>ln(`M${(i*137)%1000} ${40+(i*71)%540} q15 -10 30 0 q15 10 30 0`,'rgba(255,255,255,.5)',3)).join('')}
  <path d="M90 90 Q70 30 210 40 Q500 10 800 46 Q965 70 955 250 Q975 420 860 520 Q700 590 480 565 Q250 590 120 520 Q25 420 55 260 Q45 150 90 90Z" fill="#8fd16a" stroke="#6bb24c" stroke-width="12"/>
  ${el(450,530,200,48,'#f7dc9a')}
  ${ln('M150 250 H900 M490 250 V500 M300 250 V420 M720 250 V440 M490 470 H860','#f3e3c3',28)}
  ${bld('house',110,70,150,130,'#ffd6e0','#e64980','House',pa('M75 70 Q62 60 66 52 Q72 46 75 54 Q78 46 84 52 Q88 60 75 70Z','#e64980'))}
  ${bld('cafe',350,62,150,128,'#ffe8cc','#f08c00','Café',tx(75,74,24,'☕','#000'))}
  ${bld('salon',590,70,140,124,'#f3d9fa','#ae3ec9','Salon',tx(70,76,24,'✂','#ae3ec9'))}
  ${bld('school',790,150,170,140,'#ffe3e3','#c92a2a','School',ci(85,48,12,'#fcc419'))}
  ${bld('shop',540,290,160,124,'#d3f9d8','#2f9e44','Shop',[0,1,2,3,4].map(i=>r(i*32,50,32,14,i%2?'#fff':'#2f9e44')).join(''))}
  ${bld('hospital',770,330,150,126,'#ffffff','#4dabf7','Clinic',pa('M75 82 Q58 70 62 60 Q68 52 75 62 Q82 52 88 60 Q92 70 75 82Z','#ff6b6b'))}
  <g class="bld" data-b="park" transform="translate(170 290)"><rect x="-20" y="0" width="230" height="175" fill="rgba(0,0,0,0)"/>${el(90,80,110,60,'#69c94a')}${ci(40,50,30,'#2f9e44')}${ci(140,44,34,'#2f9e44')}${ci(95,30,26,'#40c057')}${el(95,90,30,12,'#6ec6ff')}${label('Park',95,140)}${badge('park',190,40)}</g>
  <g class="bld" data-b="beach" transform="translate(330 470)"><rect x="40" y="-90" width="200" height="150" fill="rgba(0,0,0,0)"/>${r(118,-56,6,70,'#868e96')}${pa('M80 -40 Q121 -90 162 -40Z','#ff6b6b')}${r(60,0,70,16,'#4dabf7',4)}${tx(200,10,30,'🐚','#000')}${label('Beach',120,24)}${badge('beach',210,-30)}</g>
  </svg>`;
}

/* ---------- rendering ---------- */
const els=new Map();
function render(){
  renderTop();renderPocket();
  entL.innerHTML='';els.clear();fixL.innerHTML='';
  if(S.map){mapEl.style.display='block';mapEl.innerHTML=mapSVG();bgL.innerHTML='';shadeEl.style.background='transparent';
    mapEl.querySelectorAll('[data-b]').forEach(g=>g.addEventListener('pointerdown',ev=>{ev.preventDefault();hideHint();const b=g.dataset.b;go(S.last[b]||BUILD[b].rooms[0])}));return}
  mapEl.style.display='none';
  const pl=PL[S.place],wall=typeof pl.wall==='function'?pl.wall(S.night):pl.wall;
  bgL.innerHTML=`<div style="position:absolute;left:0;top:0;width:1000px;height:${pl.floor}px;background:${wall}"></div><div style="position:absolute;left:0;top:${pl.floor}px;width:1000px;height:${H-pl.floor}px;background:${pl.ground}"></div>`+
   (pl.out?'':`<div style="position:absolute;left:0;top:${pl.floor-10}px;width:1000px;height:12px;background:#fff6ea;box-shadow:0 3px 0 rgba(0,0,0,.08)"></div>`)+
   (pl.foam?`<div style="position:absolute;left:0;top:${pl.floor-8}px;width:1000px;height:22px;background:radial-gradient(circle at 20px 0,#fff 14px,transparent 15px) 0 0/40px 22px repeat-x"></div>`:'');
  if(S.place==='salon'){fixL.innerHTML=panelHTML();bindPanel()}
  S.ents.filter(e=>e.scene===S.place).forEach(makeEl);
  S.ents.filter(e=>e.scene===S.place&&e.kind==='char').forEach(place);
  shadeEl.style.background=!pl.out&&S.dark[S.place]?'rgba(14,18,60,.6)':pl.out&&S.night?'rgba(20,24,80,.3)':'transparent';
}
function inner(e){return e.kind==='char'?charSVG(e):e.kind==='pet'?petSVG(e):e.kind==='furn'?furnSVG(e):e.emoji}
function dims(e){if(e.kind==='furn'){const t=FT[e.type];return [t.w,t.h]}return e.kind==='char'?[80,160]:e.kind==='pet'?[72,64]:[48,48]}
function makeEl(e){
  const d=document.createElement('div');const [w,h]=dims(e);d.className='ent '+e.kind;d.dataset.id=e.id;d.style.width=w+'px';d.style.height=h+'px';
  if(e.kind==='item')d.textContent=e.emoji;else d.innerHTML=inner(e);
  if(e.kind==='furn'&&FT[e.type].fixed){d.classList.add('fixed');d.addEventListener('pointerdown',ev=>{ev.preventDefault();hideHint();FT[e.type].tap&&FT[e.type].tap(e,d)});if(!FT[e.type].tap)d.style.pointerEvents='none'}
  else d.addEventListener('pointerdown',onDown);
  entL.appendChild(d);els.set(e.id,d);place(e);
}
function redraw(e){const d=els.get(e.id);if(!d)return;if(e.kind==='item')d.textContent=e.emoji;else d.innerHTML=inner(e)}
function off(c,dx,dy){const s=c.size==='kid'?.8:1;dx*=s;dy*=s;const p=c.seat&&seatPos(c.seat);return p&&p.pose==='lie'?[c.x+dy,c.y-dx]:[c.x+dx,c.y+dy]}
function zOf(e){if(drag&&drag.id===e.id)return 4000;if(e.kind==='furn'){const t=FT[e.type];return t.low?2:t.wall?5:10+Math.round(e.y/10)}return 100+Math.round(e.y)}
function place(e){
  const d=els.get(e.id),[w,h]=dims(e);
  if(d){d.style.left=(e.x-w/2)+'px';d.style.top=(e.y-h)+'px';d.style.zIndex=e.heldBy?zOf(get(e.heldBy)||e)+1:zOf(e);
    if(e.kind==='char')d.classList.toggle('lie',!!(e.seat&&seatPos(e.seat)?.pose==='lie'))}
  if(e.kind==='char'&&e.held){const it=get(e.held);if(it){const [hx,hy]=off(e,23,-52);it.x=hx;it.y=hy+24;const di=els.get(it.id);if(di){di.style.left=(it.x-24)+'px';di.style.top=(it.y-48)+'px';di.style.zIndex=zOf(e)+1}}}
}
function moveDeps(f,depth=0){
  if(depth>4)return;
  for(const e of S.ents){if(e.scene!==f.scene)continue;
    if(e.on===f.id){e.x=f.x+e.odx;e.y=f.y+e.ody;place(e);if(e.kind==='furn')moveDeps(e,depth+1)}
    if(e.kind==='char'&&e.seat&&+e.seat.split(':')[0]===f.id){const p=seatPos(e.seat);if(p){e.x=p.x;e.y=p.y;place(e)}}}
}

/* ---------- effects ---------- */
function fx(t,x,y,n=1){for(let i=0;i<n;i++){const d=document.createElement('div');d.className='fx';d.textContent=t;d.style.left=(x-15+(Math.random()*30-15))+'px';d.style.top=(y-15)+'px';d.style.setProperty('--dx',(Math.random()*60-30)+'px');d.style.animationDelay=(i*.08)+'s';stage.appendChild(d);setTimeout(()=>d.remove(),1300+i*80)}}
function bubble(t,x,y){const d=document.createElement('div');d.className='bubble';d.textContent=t;d.style.left=Math.max(60,Math.min(940,x))+'px';d.style.top=Math.max(4,y-40)+'px';stage.appendChild(d);setTimeout(()=>d.remove(),1650)}
function anim(el,cls,ms){if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);if(ms)setTimeout(()=>el.classList.remove(cls),ms)}
const shake=d=>anim(d,'shake',450);

/* ---------- physics ---------- */
const falling=new Set();
function fall(e,vx=0,vy=0){
  const pl=PL[e.scene];if(!pl)return;const t=e.kind==='furn'?FT[e.type]:null;
  e.on=null;e.x=Math.max(25,Math.min(975,e.x));
  if(t&&t.wall){place(e);moveDeps(e);return}
  const fm=pl.floor+(t?20:12);
  e.floorY=e.y>=fm?Math.min(e.y,596):fm+(t?2:Math.random()*30);
  if(e.y>=fm&&!vx&&!vy){e.y=Math.min(e.y,596);place(e);if(t)moveDeps(e);return}
  e.vx=vx;e.vy=vy;falling.add(e.id);
}
function tick(){
  for(const id of [...falling]){
    const e=get(id);
    if(!e||S.map||e.scene!==S.place||e.heldBy||(drag&&drag.id===id)){falling.delete(id);continue}
    const py=e.y;e.vy+=.9;e.x+=e.vx;e.y+=e.vy;
    if(e.x<25){e.x=25;e.vx=-e.vx*.6}if(e.x>975){e.x=975;e.vx=-e.vx*.6}
    if(e.vy>0){
      let land=null,lf=null;
      for(const s of surfaces(e.scene,e))if(e.x>=s[0]&&e.x<=s[1]&&py<=s[2]+.5&&e.y>=s[2]&&s[2]<e.floorY&&(land===null||s[2]<land)){land=s[2];lf=s[3]}
      if(land===null&&e.y>=e.floorY){land=e.floorY;lf=null}
      if(land!==null){e.y=land;
        if(e.vy>7&&e.kind==='item'){e.vy=-e.vy*.38;e.vx*=.75}
        else{if(e.vy>4)sfx.drop();e.vy=0;e.vx*=.8;if(Math.abs(e.vx)<.5){e.vx=0;falling.delete(id);setOn(e,lf);save()}}}
    }
    place(e);if(e.kind==='furn')moveDeps(e);
  }
  requestAnimationFrame(tick);
}
function spawn(emoji,x,y,vx,vy){
  const sc=S.place,items=S.ents.filter(e=>e.scene===sc&&e.kind==='item'&&!e.heldBy);
  if(items.length>=45)removeEnt(items[0]);
  const e=mkItem(emoji,sc,x,y);S.ents.push(e);makeEl(e);fall(e,vx,vy);sfx.pop();save();return e;
}

/* ---------- special actions ---------- */
function cook(f){
  f.on=true;redraw(f);sfx.click();fx('♨️',f.x,f.y-150,2);
  setTimeout(()=>{S.ents.filter(e=>e.on===f.id&&e.kind==='item').forEach(it=>{if(COOK[it.emoji]){it.emoji=COOK[it.emoji];redraw(it);fx('✨',it.x,it.y-40,2)}});
    f.on=false;if(els.get(f.id))redraw(f);sfx.ding();save()},1300);
}
function flushT(f,d){
  sfx.flush();shake(d);fx('🌀',f.x,f.y-80,2);
  S.ents.filter(e=>e.on===f.id&&e.kind==='item').forEach(removeEnt);
  const c=S.ents.find(e=>e.kind==='char'&&e.seat&&+e.seat.split(':')[0]===f.id);if(c)bubble(rnd(['Flush!','Swoosh!','All done!']),c.x,c.y-160);
}
function panelHTML(){
  const sw=(k,arr)=>arr.map(c=>`<span class="sw" data-k="${k}" data-v="${c}" style="background:${c}"></span>`).join('');
  return `<div id="panel"><div style="font-size:18px">✨ Style Studio <span style="font-weight:600;font-size:13px">— seat a friend in the pink chair</span></div>
  <div class="row">Hair ${sw('hair',HAIRC)}</div>
  <div class="row"><button data-k="style">✂️ New cut</button><button data-k="outfit">👗 Outfit</button><button data-k="off">🧽 Clear hat</button></div>
  <div class="row">Top ${sw('shirt',CLOTH.slice(0,9))}</div>
  <div class="row">Bottom ${sw('pants',CLOTH.slice(3,12))}</div></div>`;
}
function bindPanel(){
  $('#panel').querySelectorAll('[data-k]').forEach(b=>b.addEventListener('pointerdown',ev=>{ev.stopPropagation();ev.preventDefault();
    const c=S.ents.find(e=>e.kind==='char'&&e.scene===S.place&&e.seat&&seatPos(e.seat)?.f.type==='stylechair');
    if(!c){bubble('Sit someone in the pink chair!',390,280);sfx.boing();return}
    const k=b.dataset.k;
    if(k==='style')c.style=STYLES[(STYLES.indexOf(c.style)+1)%STYLES.length];
    else if(k==='outfit')c.outfit=OUTFITS[(OUTFITS.indexOf(c.outfit||'tee')+1)%OUTFITS.length];
    else if(k==='off'){c.hat=null;c.face=null}
    else c[k]=b.dataset.v;
    redraw(c);sfx.sparkle();fx('✨',c.x,c.y-130,3);save()}));
}

/* ---------- dragging ---------- */
let drag=null,longT=null;
function pt(ev){const rc=wrap.getBoundingClientRect();return {x:(ev.clientX-rc.left)/scale,y:(ev.clientY-rc.top)/scale}}
function onDown(ev){
  ev.preventDefault();hideHint();
  const id=+ev.currentTarget.dataset.id,e=get(id);if(!e)return;
  const p=pt(ev);falling.delete(id);
  drag={id,sx:ev.clientX,sy:ev.clientY,ox:e.x-p.x,oy:e.y-p.y,moved:false};
  if(e.kind==='char'||e.kind==='pet')longT=setTimeout(()=>{if(drag&&!drag.moved&&drag.id===id){drag=null;openEditor(e,e.kind)}},550);
}
function startMove(e){
  drag.moved=true;clearTimeout(longT);sfx.pick();e.on=null;
  if(e.kind==='char'){e.seat=null;e.mood='wow';redraw(e)}
  if(e.kind==='pet'){e.mood='wow';redraw(e)}
  if(e.kind==='item'&&e.heldBy){const c=get(e.heldBy);if(c)c.held=null;e.heldBy=null}
  els.get(e.id)?.classList.add('drag');place(e);
}
window.addEventListener('pointermove',ev=>{
  if(!drag)return;const e=get(drag.id);if(!e)return;
  if(!drag.moved){if(Math.hypot(ev.clientX-drag.sx,ev.clientY-drag.sy)<7)return;startMove(e)}
  const p=pt(ev),[,h]=dims(e);e.x=Math.max(20,Math.min(980,p.x+drag.ox));e.y=Math.max(Math.min(h,200)-10,Math.min(598,p.y+drag.oy));place(e);
  if(e.kind==='furn')moveDeps(e);
  const ob=overEl(ev,'#bin');$('#bin').classList.toggle('hot',ob);$('#pocket').classList.toggle('hot',!ob&&overEl(ev,'#pocket'));
});
window.addEventListener('pointerup',ev=>{
  clearTimeout(longT);if(!drag)return;const d=drag;drag=null;const e=get(d.id);if(!e)return;
  $('#pocket').classList.remove('hot');$('#bin')?.classList.remove('hot');els.get(e.id)?.classList.remove('drag');
  if(!d.moved){tap(e);return}
  if(overEl(ev,'#bin')){toBin(e);return}
  if(overEl(ev,'#pocket')&&pocketList().length<10){toPocket(e);return}
  if(e.kind==='char'){e.mood='happy';const s=findSeat(e);if(s){sitOn(e,s);redraw(e);place(e);sfx.drop()}else{redraw(e);fall(e)}}
  else if(e.kind==='pet'){e.mood='happy';redraw(e);fall(e)}
  else if(e.kind==='item')dropItem(e);
  else fall(e);
  place(e);save();
});
window.addEventListener('pointercancel',()=>{if(drag){const e=get(drag.id);drag=null;if(e){els.get(e.id)?.classList.remove('drag');if(e.kind==='char'||e.kind==='pet'){e.mood='happy';redraw(e)}fall(e)}}});
function overEl(ev,sel){const n=$(sel);if(!n)return false;const rc=n.getBoundingClientRect();return ev.clientX>=rc.left&&ev.clientX<=rc.right&&ev.clientY>=rc.top-10&&ev.clientY<=rc.bottom}
function findSeat(c){let best=null,bd=85;
  for(const f of S.ents){if(f.kind!=='furn'||f.scene!==c.scene||!FT[f.type].seats)continue;
    FT[f.type].seats.forEach((_,i)=>{const key=f.id+':'+i;if(S.ents.some(o=>o!==c&&o.seat===key))return;const p=seatPos(key);
      const hx=p.pose==='lie'?p.x-70:p.x,hy=p.pose==='lie'?p.y+20:p.y;const dd=Math.hypot(c.x-hx,c.y-hy);if(dd<bd){bd=dd;best=key}})}
  return best}
function dropItem(it){
  const cx=it.x,cy=it.y-24;
  for(const f of S.ents)if(f.kind==='furn'&&f.type==='toilet'&&f.scene===it.scene){const lx=cx-(f.x-40),ly=cy-(f.y-130);if(lx>0&&lx<80&&ly>20&&ly<108){removeEnt(it);flushT(f,els.get(f.id));return}}
  let head=null,body=null;
  for(const c of S.ents){if(c.kind!=='char'||c.scene!==it.scene)continue;const [hx,hy]=off(c,0,-122);
    if(Math.hypot(cx-hx,cy-hy)<42)head=c;else if(!c.seat||seatPos(c.seat)?.pose!=='lie'){if(Math.abs(cx-c.x)<42&&cy>c.y-100&&cy<c.y)body=c}}
  if(head&&FOODS.includes(it.emoji))return eat(head,it);
  if(head&&HATS.includes(it.emoji))return wear(head,it,'hat');
  if(head&&FACE.includes(it.emoji))return wear(head,it,'face');
  if(head||body)return hold(head||body,it);
  if(FOODS.includes(it.emoji))for(const p of S.ents){if(p.kind!=='pet'||p.scene!==it.scene)continue;if(Math.abs(cx-p.x)<45&&cy>p.y-75&&cy<p.y+10)return eat(p,it)}
  fall(it);
}
function removeEnt(it){
  if(it.kind==='item'&&it.heldBy){const h=get(it.heldBy);if(h)h.held=null}
  if(it.kind==='char'&&it.held){const o=get(it.held);if(o){o.heldBy=null;if(o.scene==='pocket')o.scene=S.place}}
  S.ents=S.ents.filter(e=>e!==it);els.get(it.id)?.remove();els.delete(it.id);falling.delete(it.id);
  if(it.kind==='furn')for(const e of S.ents){
    if(e.on===it.id){e.on=null;if(e.scene===S.place)fall(e)}
    if(e.kind==='char'&&e.seat&&+e.seat.split(':')[0]===it.id){e.seat=null;e.mood='happy';redraw(e);place(e);if(e.scene===S.place)fall(e)}}
}
function eat(c,it){
  removeEnt(it);c.mood='yum';redraw(c);sfx.munch();
  const [hx,hy]=c.kind==='char'?off(c,0,-122):[c.x,c.y-50];
  fx(it.emoji==='☕'||it.emoji==='🧃'||it.emoji==='🥛'?'💦':'✨',hx,hy,3);bubble(rnd(['Yum!','😋','Nom nom','Mmm!']),hx,hy-40);
  setTimeout(()=>{if(c.mood==='yum'){c.mood=c.seat&&seatPos(c.seat)?.pose==='lie'?'sleep':'happy';redraw(c)}},1600);save();
}
function wear(c,it,slot){const old=c[slot];c[slot]=it.emoji;removeEnt(it);redraw(c);sfx.sparkle();fx('✨',c.x,c.y-140,3);if(old)spawn(old,c.x-30,c.y-140,-3,-6);save()}
function hold(c,it){
  if(c.held&&c.held!==it.id){const o=get(c.held);if(o){o.heldBy=null;fall(o,-2,-4)}}
  c.held=it.id;it.heldBy=c.id;it.on=null;place(c);sfx.drop();save();
}
const PETSAY={cat:['Meow!','Purr…','❤️'],dog:['Woof!','Arf!','❤️'],bunny:['❤️','*sniff*','Boing!'],hamster:['Squeak!','❤️','*nibble*']};
function tap(e){
  if(e.kind==='char'){anim(els.get(e.id),'hop',460);sfx.boing();const lie=e.seat&&seatPos(e.seat)?.pose==='lie';const [hx,hy]=off(e,0,-122);bubble(lie?rnd(['Zzz…','💤','5 more minutes!']):rnd(['Hi!','👋','😄','❤️','Hehe!','⭐','🎵',e.name+'!']),hx,hy-40);return}
  if(e.kind==='pet'){anim(els.get(e.id),'hop',460);({cat:sfx.meow,dog:sfx.woof,bunny:sfx.squeak,hamster:sfx.squeak})[e.species]();bubble(rnd(PETSAY[e.species]),e.x,e.y-70);return}
  if(e.kind==='furn'){const t=FT[e.type];if(t.tap)t.tap(e,els.get(e.id));else{shake(els.get(e.id));sfx.click()}return}
  if(e.heldBy){const c=get(e.heldBy);if(c&&FOODS.includes(e.emoji))return eat(c,e);anim(els.get(e.id),'hop',460);return}
  if(BOUNCY.includes(e.emoji)){fall(e,(Math.random()<.5?-1:1)*(5+Math.random()*5),-14);sfx.boing()}
  else if(e.emoji==='🎈'){fall(e,Math.random()*4-2,-20);sfx.pop()}
  else{fall(e,0,-7);sfx.pop()}
}
function toPocket(e){
  if(e.kind==='furn'){const keep=S.ents.slice();for(const o of keep){if(o.on===e.id){o.on=null;fall(o)}if(o.kind==='char'&&o.seat&&+o.seat.split(':')[0]===e.id){o.seat=null;o.mood='happy';redraw(o);place(o);fall(o)}}}
  e.scene='pocket';e.seat=null;e.on=null;
  if(e.kind==='char'||e.kind==='pet')e.mood='happy';
  if(e.kind==='char'&&e.held){const it=get(e.held);if(it){it.scene='pocket';els.get(it.id)?.remove();els.delete(it.id)}}
  els.get(e.id)?.remove();els.delete(e.id);sfx.pop();renderPocket();save();
}
function toBin(e){
  fx('💨',e.x,e.y-30,3);sfx.pop();removeEnt(e);save();
}
function unpocket(ev){
  ev.preventDefault();hideHint();if(S.map){bubble('Go to a place first!',500,300);return}
  const e=get(+ev.currentTarget.dataset.id);if(!e)return;
  const p=pt(ev),[,h]=dims(e),oy=Math.min(h/2,80);e.scene=S.place;e.x=Math.max(20,Math.min(980,p.x));e.y=Math.min(598,p.y+oy);
  if(e.kind==='char'||e.kind==='pet')e.mood='wow';
  makeEl(e);if(e.kind==='char'&&e.held){const it=get(e.held);if(it){it.scene=S.place;makeEl(it)}}
  drag={id:e.id,sx:ev.clientX,sy:ev.clientY,ox:e.x-p.x,oy:e.y-p.y,moved:true};
  els.get(e.id).classList.add('drag');place(e);sfx.pick();renderPocket();
}

/* ---------- editor ---------- */
let edC=null,edKind='char',edNew=false,delArmed=false;
function openEditor(c,kind){
  edKind=kind;edNew=!c;delArmed=false;edC=c||(kind==='pet'?mkPet():mkChar());
  if(c){c.mood='happy';redraw(c)}
  $('#edName').value=edC.name;$('#ed').classList.add('open');drawEd();
}
function drawEd(){
  const c=edC,pet=edKind==='pet';$('#edSvg').className=pet?'pet':'';$('#edSvg').innerHTML=pet?petSVG(c):charSVG(c);
  const sw=(k,arr)=>`<div class="row">${arr.map(v=>`<span class="sw ${c[k]===v?'sel':''}" data-k="${k}" data-v="${v}" style="background:${v}"></span>`).join('')}</div>`;
  const bt=(k,arr,lb=v=>v)=>`<div class="row">${arr.map(v=>`<button class="st ${(c[k]||'')===v?'sel':''}" data-k="${k}" data-v="${v}">${lb(v)}</button>`).join('')}</div>`;
  let h;
  if(pet)h=`<h3>Animal</h3>${bt('species',PETS,v=>PETI[v])}<h3>Colour</h3>${sw('col',PETC)}`;
  else h=`<h3>Size</h3>${bt('size',['kid','adult'],v=>v==='kid'?'Kid':'Grown-up')}<h3>Skin</h3>${sw('skin',SKINS)}
   <h3>Hair style</h3>${bt('style',STYLES,v=>SLBL[v])}<h3>Hair colour</h3>${sw('hair',HAIRC)}
   <h3>Eyes</h3>${bt('eyes',EYES,v=>({dot:'Round',lash:'Lashes',big:'Big',happy:'Smiley'})[v])}
   <h3>Outfit</h3>${bt('outfit',OUTFITS,v=>({tee:'T-shirt',dress:'Dress',overalls:'Overalls',hoodie:'Hoodie'})[v])}
   <h3>Top</h3>${sw('shirt',CLOTH)}<h3>Bottom</h3>${sw('pants',CLOTH)}<h3>Shoes</h3>${sw('shoes',['#3a2a2a','#ff6b6b','#4dabf7','#ffffff','#ffd43b','#da77f2'])}
   <h3>Hat &amp; glasses</h3>${bt('hat',['',...HATS],v=>v||'no hat')}${bt('face',['',...FACE],v=>v||'no glasses')}`;
  $('#edCtl').innerHTML=h+`<div class="btns"><button class="btn on" id="edDone">${edNew?(S.map?'Add to pocket':'Add to town'):'Done'}</button><button class="btn small" id="edRand">🎲 Surprise me</button>${edNew?'':`<button class="btn small" id="edDel">🗑 Remove</button>`}</div>`;
  $('#edCtl').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{c[b.dataset.k]=b.dataset.v||null;sfx.click();drawEd();if(!edNew)redraw(c)});
  $('#edDone').onclick=closeEd;
  $('#edRand').onclick=()=>{const rr=pet?mkPet():mkChar();(pet?['species','col']:['size','skin','style','hair','eyes','outfit','shirt','pants','shoes']).forEach(k=>c[k]=rr[k]);sfx.sparkle();drawEd();if(!edNew)redraw(c)};
  const del=$('#edDel');if(del)del.onclick=()=>{removeEnt(c);$('#ed').classList.remove('open');edC=null;render();save()};
}
$('#edName').addEventListener('input',ev=>{if(edC)edC.name=ev.target.value.trim()||'Friend'});
function closeEd(){
  const c=edC;$('#ed').classList.remove('open');edC=null;if(!c)return;
  if(edNew){c.id=newId();S.ents.push(c);
    if(S.map){c.scene='pocket';renderPocket()}
    else{c.scene=S.place;c.x=380+Math.random()*240;c.y=150;makeEl(c);fall(c);bubble('Hi, I\'m '+c.name+'!',c.x,c.y+(c.kind==='pet'?90:20))}}
  else redraw(c);
  if(S.map)render();sfx.sparkle();save();
}
$('#ed').addEventListener('pointerdown',ev=>{if(ev.target.id==='ed')closeEd()});

/* ---------- build menu ---------- */
const CATS=['Living','Kitchen','Bedroom','Bathroom','Café','School','Shop','Clinic','Salon','Outside','Decor'];
let bCat='Living';
function openBuild(){$('#build').classList.add('open');drawBuild()}
function drawBuild(){
  $('#bCats').innerHTML=CATS.map(c=>`<button class="st ${c===bCat?'sel':''}" data-c="${c}">${c}</button>`).join('');
  $('#bCats').querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{bCat=b.dataset.c;drawBuild()});
  const list=Object.keys(FT).filter(k=>FT[k].cat===bCat&&!FT[k].fixed);
  $('#bGrid').innerHTML=list.map(k=>`<div class="bItem" data-t="${k}">${furnSVG({type:k,col:FT[k].col?FURNC[0]:null,on:0,scene:S.place},1)}${FT[k].name}</div>`).join('');
  $('#bGrid').querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>addFurn(b.dataset.t));
}
function addFurn(type){
  const t=FT[type],f=mkFurn(type,S.place,380+Math.random()*240,t.wall?200+t.h/2:Math.max(t.h+20,250));
  S.ents.push(f);$('#build').classList.remove('open');makeEl(f);fall(f);sfx.sparkle();save();
}
$('#bClose').onclick=()=>$('#build').classList.remove('open');
$('#build').addEventListener('pointerdown',ev=>{if(ev.target.id==='build')$('#build').classList.remove('open')});

/* ---------- life: pets wander, sleepers snore ---------- */
setInterval(()=>{
  if(S.map||document.hidden)return;
  const here=S.ents.filter(e=>e.scene===S.place);
  const pets=here.filter(e=>e.kind==='pet'&&!(drag&&drag.id===e.id)&&!falling.has(e.id));
  if(pets.length&&Math.random()<.7){const p=rnd(pets);p.dir=Math.random()<.5?-1:1;redraw(p);fall(p,p.dir*(2+Math.random()*3),-6)}
  here.filter(e=>e.kind==='char'&&e.seat&&seatPos(e.seat)?.pose==='lie').forEach(c=>{if(Math.random()<.5){const [hx,hy]=off(c,0,-122);fx('💤',hx+10,hy-30)}});
},2200);

/* ---------- layout ---------- */
function hideHint(){$('#hint').style.opacity=0}
function fit(){
  const top=$('#top').offsetHeight,pk=$('#pocket').offsetHeight;
  const aw=innerWidth-28,ah=innerHeight-top-pk-40;
  scale=Math.max(.2,Math.min(aw/W,ah/H));
  wrap.style.width=W*scale+'px';wrap.style.height=H*scale+'px';stage.style.transform=`scale(${scale})`;
}
const ro=new ResizeObserver(fit);ro.observe(document.body);
window.addEventListener('resize',fit);
render();fit();requestAnimationFrame(tick);
setTimeout(hideHint,7000);
}
