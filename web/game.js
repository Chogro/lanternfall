{
'use strict';
/* Lanternfall: an original co-op survivors-style game. Everything is drawn in code. */
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d');
const fog=document.createElement('canvas'),fctx=fog.getContext('2d');
const TAU=Math.PI*2,WIN_T=720,SC=2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rand=(a,b)=>a+Math.random()*(b-a);
const d2=(ax,ay,bx,by)=>(ax-bx)*(ax-bx)+(ay-by)*(ay-by);
const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const fmt=t=>{t=Math.max(0,Math.floor(t));return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const FONT='Nunito,system-ui,sans-serif',DISP='Grenze,Georgia,serif';

/* ---------- data ---------- */
const PCOL=[
  {main:'#ff6b57',dark:'#a8382c',light:'#ffc0b3',glow:'rgba(255,120,95,0.9)'},
  {main:'#4fd6ff',dark:'#1c78a0',light:'#c2f1ff',glow:'rgba(90,215,255,0.9)'}];
const CLASSES=[
  {name:'Warden',hp:150,spd:150,pace:'Slow',w:'cleave',blurb:'Shield-bearer. Tough, and cleaves anything that gets close.'},
  {name:'Ember seer',hp:95,spd:168,pace:'Steady',w:'bolt',blurb:'Fragile, but hurls sparks that hunt the nearest foe.'},
  {name:'Thornwalker',hp:105,spd:188,pace:'Quick',w:'volley',blurb:'Fast on foot. Looses fans of thorns the way they run.'},
  {name:'Lampkeeper',hp:120,spd:160,pace:'Steady',w:'orbit',blurb:'Carries the old lamp. Flames circle close around them.'},
  {name:'Summoner',hp:121,spd:162,pace:'Steady',w:'summon',blurb:'Calls mosslings out of the earth. Grow the swarm until it does the fighting.'}];
const WEAP={
  cleave:{name:'Cleave',ab:'Clv',desc:'A wide swing in front of you.',cd:l=>1.15-l*0.07,dmg:l=>16+l*7,rad:l=>78+l*9},
  bolt:{name:'Spark bolt',ab:'Spk',desc:'Sparks that seek the nearest foe.',cd:l=>0.95-l*0.07,dmg:l=>11+l*4,n:l=>1+(l>>1),pr:l=>l>=4?1:0},
  volley:{name:'Thorn volley',ab:'Thn',desc:'A fan of thorns where you are heading.',cd:l=>1-l*0.06,dmg:l=>8+l*3,n:l=>2+l,pr:l=>l>=3?1:0},
  orbit:{name:'Lantern ring',ab:'Rng',desc:'Flames that circle you and scorch what they touch.',dmg:l=>7+l*3,n:l=>1+l,rad:l=>66+l*6},
  nova:{name:'Dawn pulse',ab:'Pls',desc:'A burst of light that throws foes back.',cd:l=>3.4-l*0.3,dmg:l=>14+l*7,rad:l=>110+l*16},
  chain:{name:'Forked spark',ab:'Frk',desc:'Lightning that leaps from foe to foe.',cd:l=>1.7-l*0.13,dmg:l=>13+l*5,n:l=>2+l},
  tether:{name:'Kindred link',ab:'Lnk',desc:'A searing beam between you and your ally. Both heroes share it.',dmg:l=>5+l*3.5,w:l=>7+l*3,team:1},
  summon:{name:'Call mosslings',ab:'Msl',desc:'Mosslings sprout beside you and hunt nearby foes.',cd:l=>2.3-l*0.22,dmg:l=>(5+l*2.5)*1.1,n:l=>4+l+(l>=5?1:0),own:4}};
const STATN={dmg:'Damage',n:'Count',rad:'Area',w:'Width',pr:'Pierce',cd:'Recharge'};
/* class talents: upgrades only that class can roll */
const MOSS_CAP=40;
const TAL={
  bulwark:{cls:0,name:'Bulwark',max:3,desc:l=>`Take ${l*10}% less damage from every hit.`},
  retaliate:{cls:0,name:'Retaliate',max:3,desc:l=>`When struck, a shockwave hits foes around you for ${15+l*15} damage and throws them back.`},
  bloodied:{cls:0,name:'Bloodied shield',max:3,desc:l=>`Each foe your Cleave strikes heals you ${(l*0.5).toFixed(1)} health.`},
  kindling:{cls:1,name:'Kindling',max:3,desc:l=>`Sparks burst on impact, hitting foes around the target for ${15+l*15}% of the spark's damage.`},
  overcharge:{cls:1,name:'Overcharge',max:3,desc:l=>`Spark bolt throws ${l} extra spark${l>1?'s':''} each time.`},
  wildfire:{cls:1,name:'Wildfire',max:3,desc:l=>`A foe killed by a spark has a ${15+l*12}% chance to throw a new spark.`},
  barbed:{cls:2,name:'Barbed thorns',max:3,desc:l=>`Thorns pierce ${l} more foe${l>1?'s':''}.`},
  fleet:{cls:2,name:'Fleetfoot',max:3,desc:l=>`+${l*7}% move speed, and Thorn volley recharges ${l*7}% faster.`},
  backshot:{cls:2,name:'Backshot',max:2,desc:l=>l<2?'Thorn volley also looses 2 thorns behind you.':'Thorn volley looses a full fan behind you.'},
  brightlamp:{cls:3,name:'Bright lamp',max:3,desc:l=>`Lantern ring gains ${l} more flame${l>1?'s':''} and circles ${l*10}% wider. Your light reaches further.`},
  warmth:{cls:3,name:'Warmth',max:3,desc:l=>`You and an ally near you recover ${(l*0.8).toFixed(1)} health a second.`},
  searing:{cls:3,name:'Searing glow',max:3,desc:l=>`Foes close to you burn for ${4+l*5} damage a second.`},
  swarm:{cls:4,name:'Swarm',max:99,desc:()=>`Keep 3 more mosslings at once. Take it as often as you like, up to ${MOSS_CAP}.`},
  feral:{cls:4,name:'Feral',max:3,desc:l=>`Mosslings bite ${l*20}% harder and run ${l*10}% faster.`},
  brood:{cls:4,name:'Brood',max:3,desc:l=>`Mosslings sprout ${l*25}% faster and have ${l*30}% more health.`},
  rotburst:{cls:4,name:'Rot burst',max:3,desc:l=>`A fallen mossling bursts, hitting foes around it for ${15+l*15} damage.`}};
const TKEYS=Object.keys(TAL);
const tl=(p,id)=>(p.tal&&p.tal[id])||0;
const pSpeed=p=>CLASSES[p.cls].spd*(1+0.08*(p.pas.swift||0)+0.07*tl(p,'fleet'));
const mossCap=p=>p.w.summon?Math.min(MOSS_CAP,WEAP.summon.n(p.w.summon.lv)+3*tl(p,'swarm')):0;
const orbitGeo=(p,w)=>{const b=tl(p,'brightlamp');return [WEAP.orbit.n(w.lv)+b,WEAP.orbit.rad(w.lv)*(1+0.12*(p.pas.reach||0))*(1+0.1*b)]};
const PAS={
  vigor:{name:'Vigor',desc:'+20 max health, healed at once.'},
  swift:{name:'Swift',desc:'+8% move speed.'},
  might:{name:'Might',desc:'+12% damage.'},
  haste:{name:'Haste',desc:'Weapons recharge 8% faster.'},
  reach:{name:'Reach',desc:'+12% weapon area and beam width.'},
  lure:{name:'Lure',desc:'+35% pickup range.'},
  mend:{name:'Mend',desc:'Heal 0.6 health every second.'}};
const FOES={
  shade:{hp:12,spd:64,r:14,dmg:8,xp:1},
  moth:{hp:7,spd:120,r:10,dmg:5,xp:1},
  brute:{hp:75,spd:46,r:26,dmg:16,xp:5},
  spitter:{hp:24,spd:58,r:15,dmg:7,xp:3},
  boss:{hp:2600,spd:55,r:58,dmg:26,xp:10}};
const PARTC={shade:'#b48ae0',moth:'#cbb8f0',brute:'#e0906a',spitter:'#c8f070',boss:'#ffd9e6'};

/* ---------- sprites ---------- */
function glow(col){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,col);r.addColorStop(0.35,col.replace(/[\d.]+\)$/,m=>(parseFloat(m)*0.45).toFixed(2)+')'));r.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);return c;
}
const G={warm:glow('rgba(255,236,200,0.55)'),mint:glow('rgba(125,255,190,0.8)'),violet:glow('rgba(197,139,255,0.85)'),
  pink:glow('rgba(255,140,170,0.85)'),p0:glow(PCOL[0].glow),p1:glow(PCOL[1].glow),spit:glow('rgba(200,255,100,0.8)'),
  ember:glow('rgba(255,205,175,0.9)'),white:glow('rgba(235,250,255,0.9)')};
const EG={shade:glow('rgba(190,255,225,0.7)'),brute:glow('rgba(255,140,90,0.75)'),spitter:G.spit,moth:glow('rgba(230,220,255,0.6)'),boss:glow('rgba(255,235,245,0.75)')};
const EYES={
  shade:{c:'#c8ffe6',p:[[-0.32,-0.2],[0.32,-0.2]],s:0.13},
  brute:{c:'#ff8a5c',p:[[-0.28,-0.3],[0.28,-0.3]],s:0.09},
  spitter:{c:'#d8ff6a',p:[[0,-0.25]],s:0.24},
  moth:{c:'#efe6ff',p:[[-0.12,-0.95],[0.12,-0.95]],s:0.1},
  boss:{c:'#fff0f6',p:[[-0.45,-0.18],[0.45,-0.18],[-0.22,-0.34],[0.22,-0.34],[0,-0.42]],s:0.075}};
const BOSS_TIPS=[];
for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*0.36;BOSS_TIPS.push([Math.cos(a)*1.22,Math.sin(a)*1.22-0.12,a])}

function makeSpr(r,fn){
  const s=r*3,c=document.createElement('canvas');c.width=c.height=Math.ceil(s*SC);
  const g=c.getContext('2d');g.scale(SC,SC);g.translate(s/2,s/2);fn(g,r);
  const w=document.createElement('canvas');w.width=w.height=c.width;const h=w.getContext('2d');
  h.drawImage(c,0,0);h.globalCompositeOperation='source-in';h.fillStyle='#fff';h.fillRect(0,0,w.width,w.height);
  return {img:c,white:w,r,s};
}
function shade(g,fn,col){g.save();g.clip();g.fillStyle=col||'rgba(0,0,0,0.3)';g.beginPath();fn();g.fill();g.restore()}
function dShade(g,r){
  g.beginPath();g.moveTo(-r*0.85,-r*0.1);g.arc(0,-r*0.15,r*0.85,Math.PI,0);
  g.quadraticCurveTo(r*0.95,r*0.55,r*0.55,r*1.05);g.lineTo(r*0.3,r*0.7);g.lineTo(r*0.05,r*1.15);g.lineTo(-r*0.2,r*0.72);g.lineTo(-r*0.5,r*1.05);
  g.quadraticCurveTo(-r*0.95,r*0.55,-r*0.85,-r*0.1);g.closePath();
  const gr=g.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,'#5a3478');gr.addColorStop(1,'#1c0d29');g.fillStyle=gr;g.fill();
  shade(g,()=>g.ellipse(r*0.6,r*0.4,r*0.7,r*1.1,-0.4,0,TAU));
  g.strokeStyle='#a57bd0';g.lineWidth=r*0.1;g.lineCap='round';g.beginPath();g.arc(0,-r*0.15,r*0.72,Math.PI*1.08,Math.PI*1.45);g.stroke();
}
function dBrute(g,r){
  g.fillStyle='#d6c8ae';
  for(const s of [-1,1]){g.beginPath();g.moveTo(s*r*0.3,-r*0.6);g.quadraticCurveTo(s*r*0.95,-r*0.9,s*r*0.8,-r*1.3);g.quadraticCurveTo(s*r*0.62,-r*0.92,s*r*0.08,-r*0.72);g.closePath();g.fill()}
  g.fillStyle='#1d1022';
  for(const s of [-1,1]){g.beginPath();g.ellipse(s*r*0.88,r*0.38,r*0.28,r*0.42,s*0.35,0,TAU);g.fill()}
  g.beginPath();g.moveTo(-r*0.92,r*0.72);g.bezierCurveTo(-r*1.05,-r*0.35,-r*0.55,-r*0.95,0,-r*0.92);
  g.bezierCurveTo(r*0.55,-r*0.95,r*1.05,-r*0.35,r*0.92,r*0.72);g.quadraticCurveTo(0,r*0.98,-r*0.92,r*0.72);g.closePath();
  const gr=g.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,'#553559');gr.addColorStop(1,'#160b19');g.fillStyle=gr;g.fill();
  g.save();g.clip();g.fillStyle='rgba(0,0,0,0.3)';g.beginPath();g.ellipse(r*0.65,r*0.35,r*0.6,r*1.1,-0.3,0,TAU);g.fill();
  g.strokeStyle='rgba(255,255,255,0.06)';g.lineWidth=r*0.06;
  for(let i=0;i<3;i++){g.beginPath();g.arc(0,r*0.9,r*(0.5+i*0.18),Math.PI*1.2,Math.PI*1.8);g.stroke()}
  g.restore();
  g.strokeStyle='#8f6a95';g.lineWidth=r*0.07;g.lineCap='round';g.beginPath();g.moveTo(-r*0.85,r*0.2);g.bezierCurveTo(-r*0.95,-r*0.3,-r*0.5,-r*0.85,-r*0.05,-r*0.86);g.stroke();
  g.fillStyle='#070308';g.beginPath();g.ellipse(0,r*0.18,r*0.36,r*0.1,0,0,TAU);g.fill();
  g.fillStyle='#e9e0cc';for(const s of [-1,1]){g.beginPath();g.moveTo(s*r*0.24,r*0.16);g.lineTo(s*r*0.18,r*0.0);g.lineTo(s*r*0.31,r*0.13);g.fill()}
}
function dSpit(g,r){
  g.fillStyle='#172010';g.beginPath();g.ellipse(0,r*1.05,r*0.65,r*0.22,0,0,TAU);g.fill();
  g.strokeStyle='#2c3a1c';g.lineWidth=r*0.32;g.lineCap='round';g.beginPath();g.moveTo(0,r*1.0);g.quadraticCurveTo(-r*0.45,r*0.55,0,r*0.1);g.stroke();
  g.fillStyle='#2a341a';
  for(let i=0;i<5;i++){const a=-Math.PI/2+(i-2)*0.45;g.beginPath();g.moveTo(Math.cos(a-0.13)*r*0.78,-r*0.2+Math.sin(a-0.13)*r*0.78);g.lineTo(Math.cos(a)*r*1.12,-r*0.2+Math.sin(a)*r*1.12);g.lineTo(Math.cos(a+0.13)*r*0.78,-r*0.2+Math.sin(a+0.13)*r*0.78);g.fill()}
  g.beginPath();g.arc(0,-r*0.2,r*0.8,0,TAU);
  const gr=g.createLinearGradient(-r,-r,r,r*0.6);gr.addColorStop(0,'#62763a');gr.addColorStop(1,'#141a0a');g.fillStyle=gr;g.fill();
  shade(g,()=>g.arc(r*0.45,r*0.15,r*0.75,0,TAU));
  g.strokeStyle='#a6c066';g.lineWidth=r*0.08;g.beginPath();g.arc(0,-r*0.2,r*0.7,Math.PI*1.05,Math.PI*1.45);g.stroke();
  g.fillStyle='#0a0d05';g.beginPath();g.ellipse(0,-r*0.25,r*0.4,r*0.32,0,0,TAU);g.fill();
}
function dBoss(g,r){
  for(const [tx,ty,a] of BOSS_TIPS){
    g.strokeStyle='#2b1b26';g.lineWidth=r*0.1;g.lineCap='round';g.beginPath();g.moveTo(Math.cos(a)*r*0.7,Math.sin(a)*r*0.7);g.lineTo(tx*r,ty*r);g.stroke();
    g.fillStyle='#e2d8c6';g.beginPath();g.ellipse(Math.cos(a)*r*0.86,Math.sin(a)*r*0.86,r*0.09,r*0.13,a+Math.PI/2,0,TAU);g.fill();
  }
  g.beginPath();g.ellipse(0,0,r,r*0.88,0,0,TAU);
  const gr=g.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,'#5a3156');gr.addColorStop(1,'#110611');g.fillStyle=gr;g.fill();
  g.save();g.clip();g.fillStyle='rgba(0,0,0,0.3)';g.beginPath();g.ellipse(r*0.55,r*0.3,r*0.75,r*0.9,-0.4,0,TAU);g.fill();
  g.fillStyle='#e6dccb';
  for(let i=0;i<7;i++){const x=(i-3)*r*0.26,top=-r*0.88*Math.sqrt(1-(x/r)**2),len=r*(0.12+0.1*(i%3));
    g.beginPath();g.moveTo(x-r*0.1,top-2);g.lineTo(x+r*0.1,top-2);g.lineTo(x+r*0.06,top+len);g.arc(x,top+len,r*0.06,0,Math.PI);g.closePath();g.fill()}
  g.restore();
  g.strokeStyle='#9a6a94';g.lineWidth=r*0.05;g.beginPath();g.ellipse(0,0,r*0.94,r*0.82,0,Math.PI*1.1,Math.PI*1.45);g.stroke();
  g.fillStyle='#070207';g.beginPath();g.ellipse(0,r*0.38,r*0.55,r*0.24,0,0,TAU);g.fill();
  g.fillStyle='#efe5d4';
  for(let i=0;i<7;i++){const x=-r*0.42+i*r*0.14;
    g.beginPath();g.moveTo(x-r*0.05,r*0.19);g.lineTo(x+r*0.05,r*0.19);g.lineTo(x,r*0.31);g.fill();
    g.beginPath();g.moveTo(x-r*0.04,r*0.58);g.lineTo(x+r*0.04,r*0.58);g.lineTo(x,r*0.48);g.fill()}
}
/* mossling: a little moss creature with a leafy tuft, eyes in its summoner's colour */
const dMoss=slot=>(g,r)=>{
  g.fillStyle='#10241a';for(const s of [-1,1]){g.beginPath();g.ellipse(s*r*0.45,r*0.78,r*0.3,r*0.2,0,0,TAU);g.fill()}
  g.beginPath();g.ellipse(0,0,r,r*0.86,0,0,TAU);
  const gr=g.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,'#5d9e5c');gr.addColorStop(1,'#1b3d26');g.fillStyle=gr;g.fill();
  shade(g,()=>g.ellipse(r*0.5,r*0.35,r*0.7,r*0.8,-0.4,0,TAU));
  g.fillStyle='#8fe39a';
  for(const [a,l] of [[-0.5,0.9],[0,1.1],[0.5,0.9]]){g.save();g.translate(Math.sin(a)*r*0.4,-r*0.75);g.rotate(a);g.beginPath();g.ellipse(0,-r*0.35*l,r*0.18,r*0.42*l,0,0,TAU);g.fill();g.restore()}
  g.fillStyle='#0b140d';g.beginPath();g.ellipse(0,r*0.05,r*0.62,r*0.36,0,0,TAU);g.fill();
  g.fillStyle=PCOL[slot].light;for(const s of [-1,1]){g.beginPath();g.arc(s*r*0.27,r*0.03,r*0.15,0,TAU);g.fill()}
};
const SPR={shade:makeSpr(14,dShade),brute:makeSpr(26,dBrute),spitter:makeSpr(15,dSpit),boss:makeSpr(58,dBoss),moss:[makeSpr(9,dMoss(0)),makeSpr(9,dMoss(1))]};

function drawHero(g,x,y,cls,slot,face,walk,s,down){
  const C=PCOL[slot],st=Math.sin(walk*11),b=down?0:st*1.4;
  g.save();g.translate(x,y);if(down)g.rotate(Math.PI*0.45);g.scale(s*face,s);
  g.fillStyle='#1a1418';
  g.beginPath();g.ellipse(-5+st*3,10,4,2.6,0,0,TAU);g.fill();
  g.beginPath();g.ellipse(5-st*3,10,4,2.6,0,0,TAU);g.fill();
  const gr=g.createLinearGradient(-12,-20,12,10);gr.addColorStop(0,C.main);gr.addColorStop(1,C.dark);
  g.fillStyle=gr;g.beginPath();g.moveTo(-5,-18+b);g.quadraticCurveTo(-13,-2+b,-13,8+b);g.quadraticCurveTo(0,13+b,13,8+b);g.quadraticCurveTo(13,-2+b,5,-18+b);g.closePath();g.fill();
  g.fillStyle='rgba(0,0,0,0.22)';g.beginPath();g.moveTo(2,-16+b);g.quadraticCurveTo(13,-2+b,13,8+b);g.quadraticCurveTo(7,11+b,3,11+b);g.closePath();g.fill();
  g.strokeStyle=C.light;g.lineWidth=1.6;g.lineCap='round';g.beginPath();g.moveTo(-5,-17+b);g.quadraticCurveTo(-12,-2+b,-12,7+b);g.stroke();
  g.fillStyle='rgba(0,0,0,0.35)';g.fillRect(-11,1+b,22,2.4);
  g.fillStyle=C.dark;g.beginPath();g.moveTo(-6,-26+b);g.quadraticCurveTo(-12,-31+b,-14,-24+b);g.quadraticCurveTo(-9,-22+b,-6,-19+b);g.fill();
  g.beginPath();g.arc(0,-21+b,8.5,0,TAU);g.fill();
  g.fillStyle='#0d0a10';g.beginPath();g.ellipse(2.5,-20+b,4.6,5,0,0,TAU);g.fill();
  g.fillStyle='#fff6e0';g.fillRect(3,-21+b,1.6,1.8);g.fillRect(5.6,-21+b,1.6,1.8);
  if(cls===0){g.fillStyle='#cdbb98';g.beginPath();g.arc(9,-3+b,7.5,0,TAU);g.fill();g.strokeStyle='#5c4b35';g.lineWidth=2;g.stroke();g.fillStyle='#5c4b35';g.beginPath();g.arc(9,-3+b,2,0,TAU);g.fill()}
  else if(cls===1){g.strokeStyle='#7a5b3e';g.lineWidth=2.4;g.beginPath();g.moveTo(11,10+b);g.lineTo(11,-30+b);g.stroke();g.fillStyle='#fff3c9';g.beginPath();g.arc(11,-32+b,3.2,0,TAU);g.fill()}
  else if(cls===2){g.strokeStyle='#8a6a44';g.lineWidth=2.4;g.beginPath();g.arc(6,-4+b,12,-1.1,1.1);g.stroke();
    g.strokeStyle='#e8e2d0';g.lineWidth=0.8;g.beginPath();g.moveTo(6+12*Math.cos(-1.1),-4+b+12*Math.sin(-1.1));g.lineTo(6+12*Math.cos(1.1),-4+b+12*Math.sin(1.1));g.stroke()}
  else if(cls===3){g.strokeStyle='#5a4a3a';g.lineWidth=2;g.beginPath();g.moveTo(8,8+b);g.lineTo(12,-24+b);g.lineTo(17.5,-22+b);g.stroke();
    g.fillStyle='#3a3026';g.fillRect(14,-21+b,7,9);g.fillStyle='#fff1c4';g.fillRect(15.5,-19.5+b,4,6)}
  else {g.fillStyle='#3d7a4c';g.beginPath();g.moveTo(-10,-12+b);g.quadraticCurveTo(0,-5+b,10,-12+b);g.lineTo(9,-7+b);g.quadraticCurveTo(0,0+b,-9,-7+b);g.closePath();g.fill();
    g.strokeStyle='#4d3a26';g.lineWidth=2.4;g.beginPath();g.moveTo(10,10+b);g.quadraticCurveTo(13,-10+b,10,-26+b);g.quadraticCurveTo(15,-31+b,16,-25+b);g.stroke();
    g.fillStyle='#7ee89a';g.beginPath();g.ellipse(6.5,-30+b,3.4,1.8,-0.6,0,TAU);g.fill();g.beginPath();g.ellipse(13.5,-32+b,3.4,1.8,0.6,0,TAU);g.fill();
    g.fillStyle='#e2ffe9';g.beginPath();g.arc(10.3,-28.5+b,2.6,0,TAU);g.fill()}
  g.restore();
}

/* ground tile and scattered scenery */
function makeGround(){
  const T=256,c=document.createElement('canvas');c.width=c.height=T;const g=c.getContext('2d');
  g.fillStyle='#10241f';g.fillRect(0,0,T,T);
  let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
  const wrap=(fn,x,y)=>{for(const dx of [-T,0,T])for(const dy of [-T,0,T])fn(x+dx,y+dy)};
  for(let i=0;i<14;i++){const x=r()*T,y=r()*T,rr=16+r()*56,col=r()<0.5?'rgba(28,62,51,0.26)':'rgba(6,20,17,0.3)';
    wrap((X,Y)=>{g.fillStyle=col;g.beginPath();g.ellipse(X,Y,rr,rr*0.6,0,0,TAU);g.fill()},x,y)}
  for(let i=0;i<80;i++){const x=r()*T,y=r()*T,col=r()<0.5?'#1e4a3b':'#2a6150',h=4+r()*4;
    wrap((X,Y)=>{g.strokeStyle=col;g.lineWidth=1.3;g.beginPath();for(let k=-1;k<=1;k++){g.moveTo(X+k*2,Y);g.lineTo(X+k*4,Y-h+Math.abs(k)*1.5)}g.stroke()},x,y)}
  for(let i=0;i<10;i++){const x=r()*T,y=r()*T,sz=1.5+r()*2.5;
    wrap((X,Y)=>{g.fillStyle='#2b403b';g.beginPath();g.ellipse(X,Y,sz,sz*0.7,0,0,TAU);g.fill();g.fillStyle='#41605a';g.fillRect(X-sz*0.5,Y-sz*0.5,sz*0.6,sz*0.4)},x,y)}
  for(let i=0;i<9;i++){const x=r()*T,y=r()*T,col=r()<0.6?'#d9f0c0':'#f3b6c9';
    wrap((X,Y)=>{g.fillStyle=col;g.beginPath();g.arc(X,Y,1.6,0,TAU);g.fill()},x,y)}
  return ctx.createPattern(c,'repeat');
}
const GROUND=makeGround();
function hash(x,y,i){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(i+7,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296}
const shroomsVis=[];
function decor(x0,y0,x1,y1){
  const C=300;
  for(let cx=Math.floor(x0/C)-1;cx<=Math.floor(x1/C);cx++)for(let cy=Math.floor(y0/C)-1;cy<=Math.floor(y1/C);cy++){
    if(hash(cx,cy,0)<0.45)continue;
    const k=hash(cx,cy,1),x=(cx+0.15+0.7*hash(cx,cy,2))*C,y=(cy+0.15+0.7*hash(cx,cy,3))*C;
    if(x<x0-90||x>x1+90||y<y0-90||y>y1+90)continue;
    if(k<0.4)rocks(x,y,cx,cy);else if(k<0.72)shrooms(x,y,cx,cy);else stump(x,y);
  }
}
function rocks(x,y,cx,cy){
  const n=2+(hash(cx,cy,5)*3|0);
  for(let i=0;i<n;i++){const rx=x+(hash(cx,cy,10+i)-0.5)*60,ry=y+(hash(cx,cy,20+i)-0.5)*30,s=10+hash(cx,cy,30+i)*16;
    ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(rx+3,ry+s*0.45,s*1.05,s*0.35,0,0,TAU);ctx.fill();
    ctx.fillStyle='#2e423d';ctx.beginPath();ctx.ellipse(rx,ry,s,s*0.7,0,0,TAU);ctx.fill();
    ctx.fillStyle='#22332f';ctx.beginPath();ctx.ellipse(rx+s*0.25,ry+s*0.15,s*0.72,s*0.48,0,0,TAU);ctx.fill();
    ctx.strokeStyle='#557069';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(rx,ry,s*0.88,s*0.58,0,Math.PI*1.05,Math.PI*1.6);ctx.stroke()}
}
function shrooms(x,y,cx,cy){
  const n=3+(hash(cx,cy,6)*4|0);
  for(let i=0;i<n;i++){const a=i/n*TAU+hash(cx,cy,7)*3,mx=x+Math.cos(a)*26,my=y+Math.sin(a)*14,s=3+hash(cx,cy,40+i)*3;
    ctx.fillStyle='#cfc6b0';ctx.fillRect(mx-1,my-s,2,s+1);
    ctx.fillStyle='#3fae8a';ctx.beginPath();ctx.ellipse(mx,my-s,s*1.2,s*0.8,0,Math.PI,0);ctx.fill();
    shroomsVis.push([mx,my-s])}
}
function stump(x,y){
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(x+5,y+9,24,7,0,0,TAU);ctx.fill();
  ctx.fillStyle='#33261d';ctx.fillRect(x-16,y-10,32,18);ctx.beginPath();ctx.ellipse(x,y+8,16,5,0,0,TAU);ctx.fill();
  ctx.fillStyle='#261c15';ctx.fillRect(x+5,y-10,11,18);
  ctx.fillStyle='#4a3828';ctx.beginPath();ctx.ellipse(x,y-10,16,6,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#2a1f17';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(x,y-10,9,3.2,0,0,TAU);ctx.stroke();
}

/* ---------- canvas size ---------- */
let W=1,H=1,DPR=1,zoom=1;
function resize(){
  const r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  DPR=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  fog.width=Math.max(1,Math.round(W/2));fog.height=Math.max(1,Math.round(H/2));
  zoom=clamp(Math.min(W/980,H/640),0.6,1.25);
}
resize();
const sizeObs=new ResizeObserver(resize);sizeObs.observe(cv);

/* ---------- audio ---------- */
let AC=null,muted=false;const lastS={};
try{muted=localStorage.getItem('lanternfall-mute')==='1'}catch(e){}
function audioOn(){try{if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A()}if(AC&&AC.state==='suspended')AC.resume()}catch(e){}}
const SFX={hit:['square',220,110,0.05,0.02],gem:['sine',900,1400,0.06,0.03],swing:['triangle',300,140,0.09,0.04],zap:['sawtooth',1200,500,0.06,0.015],
  twang:['triangle',520,300,0.06,0.03],nova:['sine',200,600,0.25,0.06],level:['triangle',523,1046,0.35,0.07],ouch:['sawtooth',160,70,0.16,0.06],
  down:['sine',320,70,0.6,0.08],revive:['triangle',392,784,0.3,0.07],boss:['sawtooth',70,45,1.0,0.09],heal:['sine',600,900,0.15,0.05]};
const GAP={hit:0.045,gem:0.035,zap:0.06,twang:0.05,swing:0.05};
function sfx(k){
  if(muted||!AC||S.demo)return;const now=AC.currentTime;
  if(now-(lastS[k]||0)<(GAP[k]||0.02))return;lastS[k]=now;
  const [type,f0,f1,dur,vol]=SFX[k];
  try{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,now);o.frequency.exponentialRampToValueAtTime(f1,now+dur);
    g.gain.setValueAtTime(vol,now);g.gain.exponentialRampToValueAtTime(0.0001,now+dur);o.connect(g).connect(AC.destination);o.start(now);o.stop(now+dur+0.02)}catch(e){}
}
function toggleMute(){
  muted=!muted;try{localStorage.setItem('lanternfall-mute',muted?'1':'0')}catch(e){}
  const b=$('#bSnd');b.textContent=muted?'Sound off':'Sound on';b.setAttribute('aria-pressed',String(!muted));
}

/* ---------- state ---------- */
let S=null;
let L={slots:[{j:false,c:0,r:false},{j:false,c:1,r:false}],count:0};
function fresh(){return{mode:'play',demo:false,t:0,players:[],foes:[],shots:[],gems:[],parts:[],texts:[],fx:[],minions:[],mid:1,xp:0,lv:1,next:10,pend:0,choices:null,
  acc:0,kills:0,id:1,team:{tether:0,tcd:0},ev:{ring:75,boss:[300,600]},bossN:0,cam:{x:0,y:0},shake:0,banner:null,lob:[],online:null,pr:0,rd:Math.random()*1e9|0}}
function mkP(slot,c,x){const C=CLASSES[c];return{slot,cls:c,x,y:0,fx:slot?-1:1,fy:0,face:slot?-1:1,hp:C.hp,max:C.hp,down:false,rev:0,inv:0,hurt:0,
  w:{[C.w]:{lv:1,cd:0.4}},pas:{},tal:{},mc:0,kills:0,dmg:0,walk:0}}
const xpNeed=l=>Math.round((4+l*5+l**1.5*1.2)*(S.players.length>1?1.3:1));
function newDemo(){
  S=fresh();S.mode='title';S.demo=true;
  S.players=[mkP(0,1,-60),mkP(1,4,60)];
  const [a,b]=S.players;a.w.bolt.lv=3;a.w.nova={lv:2,cd:1};b.w.summon.lv=3;b.tal.swarm=1;b.w.chain={lv:2,cd:0.5};S.team.tether=2;
  S.next=xpNeed(1);S.cam.y=60;
  for(let i=0;i<30;i++){const a2=Math.random()*TAU,r=rand(190,420);spawnFoe(Math.random()<0.75?'shade':'moth',Math.cos(a2)*r,Math.sin(a2)*r*0.7)}
}
function newGame(lob){
  S=fresh();S.lob=lob.map(o=>({slot:o.slot,c:o.c}));const n=lob.length;
  S.players=lob.map((o,i)=>mkP(o.slot,o.c,n>1?(i?40:-40):0));S.next=xpNeed(1);
  for(const k in touch)delete touch[k];
  sync();
}

/* ---------- spatial grid ---------- */
const grid=new Map(),CELL=64,byId=new Map();
const gkey=(cx,cy)=>(cx+30000)*60000+(cy+30000);
function buildGrid(){
  grid.clear();byId.clear();
  for(const e of S.foes){if(e.dead)continue;byId.set(e.id,e);const k=gkey(Math.floor(e.x/CELL),Math.floor(e.y/CELL));let a=grid.get(k);if(!a){a=[];grid.set(k,a)}a.push(e)}
}
function near(x,y,r,fn){
  const x0=Math.floor((x-r)/CELL),x1=Math.floor((x+r)/CELL),y0=Math.floor((y-r)/CELL),y1=Math.floor((y+r)/CELL);
  for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){const a=grid.get(gkey(cx,cy));if(a)for(const e of a)if(!e.dead)fn(e)}
}
function nearest(x,y,r,n){
  const arr=[];near(x,y,r,e=>{const q=d2(e.x,e.y,x,y);if(q<r*r)arr.push([q,e])});
  arr.sort((a,b)=>a[0]-b[0]);return arr.slice(0,n).map(a=>a[1]);
}
function nearestPlayer(x,y){let b=null,bd=Infinity;for(const p of S.players){if(p.down)continue;const q=d2(p.x,p.y,x,y);if(q<bd){bd=q;b=p}}return b}
const tetherOn=()=>S.team.tether>0&&S.players.length>1&&!S.players[0].down&&!S.players[1].down;

/* ---------- spawning ---------- */
function edgePoint(m){
  const hw=W/zoom/2+m,hh=H/zoom/2+m;let u=Math.random()*4*(hw+hh);
  if(u<2*hw)return [S.cam.x-hw+u,S.cam.y-hh];u-=2*hw;
  if(u<2*hw)return [S.cam.x-hw+u,S.cam.y+hh];u-=2*hw;
  if(u<2*hh)return [S.cam.x-hw,S.cam.y-hh+u];u-=2*hh;
  return [S.cam.x+hw,S.cam.y-hh+u];
}
function spawnFoe(k,x,y){
  const F=FOES[k];if(x===undefined)[x,y]=edgePoint(40);
  const n=S.players.length,m=S.demo?3:(1+S.t/105)*(n>1?1.35:1);
  const e={id:S.id++,k,x,y,hp:F.hp*m,max:F.hp*m,r:F.r,spd:F.spd*rand(0.9,1.1),dmg:F.dmg*(S.demo?1:1+S.t/600),xp:F.xp,vx:0,vy:0,fl:0,
    ph:Math.random()*TAU,cd:rand(1,3),oh:[0,0],elite:false,boss:false,dead:false};
  if(!S.demo&&k!=='boss'&&S.t>100&&Math.random()<0.012){e.elite=true;e.hp*=9;e.max=e.hp;e.r*=1.45;e.xp*=6;e.spd*=0.9}
  S.foes.push(e);return e;
}
function pickType(t){
  const w=[['shade',10],['moth',t>25?4+t/60:1],['brute',t>80?1.2+t/150:0],['spitter',t>140?1.6+t/300:0]];
  let s=0;for(const x of w)s+=x[1];let r=Math.random()*s;
  for(const x of w){if((r-=x[1])<0)return x[0]}return 'shade';
}
function spawnBoss(){
  const e=spawnFoe('boss'),n=S.players.length;
  e.boss=true;e.hp=e.max=FOES.boss.hp*(1+S.bossN*1.6)*(n>1?1.5:1);e.dmg=FOES.boss.dmg*(1+S.bossN*0.4);e.cd=4;e.c2=6;e.ds=0;
  S.bossN++;S.banner={txt:'The Wick-Eater rises',t:0};S.shake=12;sfx('boss');
}
function closeIn(){
  const R=Math.hypot(W/zoom,H/zoom)/2+20,N=36;
  for(let i=0;i<N;i++){const a=i/N*TAU;spawnFoe(S.t>300&&i%3===0?'brute':'shade',S.cam.x+Math.cos(a)*R,S.cam.y+Math.sin(a)*R)}
  S.banner={txt:'They close in from every side',t:0};
}
function director(dt){
  const t=S.t,n=S.players.length;
  const rate=S.demo?7:(0.9+t*0.033+(t/60)**2*0.22)*(n>1?1.45:1),cap=S.demo?90:460;
  S.acc+=rate*dt;
  while(S.acc>=1){S.acc-=1;if(S.foes.length<cap)spawnFoe(S.demo?(Math.random()<0.75?'shade':'moth'):pickType(t))}
  if(S.demo)return;
  if(t>=S.ev.ring){S.ev.ring+=80;closeIn()}
  if(S.ev.boss.length&&t>=S.ev.boss[0]){S.ev.boss.shift();spawnBoss()}
}

/* ---------- combat ---------- */
function hurt(e,d,kx,ky,kb,slot,src){
  if(e.dead)return;
  e.hp-=d;e.fl=0.08;
  const m=e.boss?0:(e.k==='brute'||e.elite)?0.35:1;e.vx+=kx*kb*m;e.vy+=ky*kb*m;
  if((src!=='moss'&&src!=='sear')||Math.random()<0.35)addText({x:e.x+rand(-6,6),y:e.y-e.r-4,v:Math.round(d),t:0,c:slot});
  let pl=null;
  if(slot>=0){pl=S.players.find(q=>q.slot===slot);if(pl)pl.dmg+=d}
  else{const [a,b]=S.players;a.dmg+=d/2;b.dmg+=d/2;pl=d2(a.x,a.y,e.x,e.y)>d2(b.x,b.y,e.x,e.y)?b:a}
  sfx('hit');
  if(e.hp<=0)kill(e,pl,src);
}
function drop(x,y,k,v){
  if(k==='xp'&&S.gems.length>320){const g=S.gems[Math.random()*S.gems.length|0];if(g.k==='xp'){g.v+=v;return}}
  S.gems.push({x,y,k,v,m:0,sp:0});
}
function kill(e,pl,src){
  e.dead=true;S.kills++;if(pl)pl.kills++;
  const wf=pl&&src==='bolt'?tl(pl,'wildfire'):0;
  if(wf&&Math.random()<0.15+0.12*wf){const t=nearest(e.x,e.y,320,3).find(o=>o!==e&&!o.dead);if(t)sparkAt(pl,e.x,e.y-6,t)}
  if(isHost()){NQ.dd.push([KIX[e.k],e.x,e.y]);if(NQ.dd.length>25)NQ.dd.shift()}
  if(e.boss){
    for(let i=0;i<24;i++)drop(e.x+rand(-60,60),e.y+rand(-50,50),'xp',8+S.bossN*4);
    drop(e.x,e.y,'heart',0);S.banner={txt:'The Wick-Eater falls',t:0};S.shake=10;
    for(const p of S.players)if(!p.down)p.hp=p.max;
  }else{
    drop(e.x,e.y,'xp',Math.max(1,Math.round(e.xp*(1+S.t/360))));
    if(e.elite||Math.random()<0.008)drop(e.x+8,e.y,'heart',0);
  }
  const n=S.parts.length<380?(e.boss?40:5):0,col=PARTC[e.k];
  for(let i=0;i<n;i++)S.parts.push({x:e.x,y:e.y,vx:rand(-120,120),vy:rand(-150,60),t:0,life:rand(0.3,0.6),c:col,s:rand(2,4)});
}
function hurtPlayer(p,d){
  if(S.demo||p.down||p.inv>0)return;
  d*=1-0.1*tl(p,'bulwark');
  p.hp-=d;p.inv=0.45;p.hurt=0.2;S.shake=Math.max(S.shake,5);sfx('ouch');
  const rt=tl(p,'retaliate');
  if(rt&&p.hp>0){const R=115,dd=(15+15*rt)*(1+0.12*(p.pas.might||0));
    near(p.x,p.y,R+40,e=>{const dx=e.x-p.x,dy=e.y-p.y,q=Math.hypot(dx,dy)||1;if(q<R+e.r)hurt(e,dd,dx/q,dy/q,380,p.slot,'ret')});
    addFx({k:'ring',x:p.x,y:p.y-6,r:R,t:0,life:0.4,c:p.slot})}
  if(p.hp<=0){p.hp=0;p.down=true;p.rev=0;sfx('down');
    if(S.players.some(q=>!q.down))S.banner={txt:`P${p.slot+1} is down. Stand beside them to revive.`,t:0}}
}

const FIRE={
  cleave(p,l,dm,ar){
    const D=WEAP.cleave,R=D.rad(l)*ar,a=Math.atan2(p.fy,p.fx),h=1.15,back=l>=5,d=D.dmg(l)*dm;let struck=0;
    near(p.x,p.y,R+40,e=>{const dx=e.x-p.x,dy=e.y-p.y,dd=Math.hypot(dx,dy)||1;if(dd>R+e.r)return;
      const da=Math.abs(angDiff(Math.atan2(dy,dx),a));
      if(da<=h||(back&&da>=Math.PI-h)||dd<e.r+16){struck++;hurt(e,d,dx/dd,dy/dd,240,p.slot)}});
    const bl=tl(p,'bloodied');
    if(bl&&struck&&p.hp<p.max){const hv=Math.min(struck*0.5*bl,5*bl);p.hp=Math.min(p.max,p.hp+hv);if(hv>=2)addText({x:p.x,y:p.y-34,v:'+'+Math.round(hv),t:0,c:-2})}
    addFx({k:'arc',x:p.x,y:p.y-6,a,r:R,h,t:0,life:0.22,c:p.slot,b:back});sfx('swing');return true;
  },
  bolt(p,l,dm){
    const D=WEAP.bolt,n=D.n(l)+tl(p,'overcharge'),c=nearest(p.x,p.y,520,n);if(!c.length)return false;
    for(let i=0;i<n;i++)sparkAt(p,p.x,p.y-14,c[i%c.length],l,dm);
    sfx('zap');return true;
  },
  volley(p,l,dm,ar){
    const D=WEAP.volley,n=D.n(l),a=Math.atan2(p.fy,p.fx),pr=D.pr(l)+tl(p,'barbed'),bs=tl(p,'backshot');
    const fan=(base,cnt)=>{for(let i=0;i<cnt;i++){const aa=base+(i-(cnt-1)/2)*0.17;
      S.shots.push({k:'thorn',x:p.x+Math.cos(aa)*10,y:p.y-8+Math.sin(aa)*10,vx:Math.cos(aa)*560,vy:Math.sin(aa)*560,life:0.75,dmg:D.dmg(l)*dm,r:5*ar,pr,hit:[],c:p.slot})}};
    fan(a,n);if(bs)fan(a+Math.PI,bs>=2?n:2);
    sfx('twang');return true;
  },
  nova(p,l,dm,ar){
    const D=WEAP.nova,R=D.rad(l)*ar,d=D.dmg(l)*dm;
    near(p.x,p.y,R+40,e=>{const dx=e.x-p.x,dy=e.y-p.y,dd=Math.hypot(dx,dy)||1;if(dd<R+e.r)hurt(e,d,dx/dd,dy/dd,380,p.slot)});
    addFx({k:'ring',x:p.x,y:p.y-6,r:R,t:0,life:0.45,c:p.slot});sfx('nova');return true;
  },
  chain(p,l,dm){
    const D=WEAP.chain,n=D.n(l),d=D.dmg(l)*dm;let cur=nearest(p.x,p.y,420,1)[0];if(!cur)return false;
    const pts=[[p.x,p.y-16]],hit=new Set();
    for(let j=0;j<n&&cur;j++){
      const [px,py]=pts[pts.length-1];pts.push([(px+cur.x)/2+rand(-12,12),(py+cur.y)/2+rand(-12,12)],[cur.x,cur.y]);
      hit.add(cur.id);const from=cur;hurt(cur,d,0,0,0,p.slot);
      let best=null,bd=180*180;near(from.x,from.y,180,e=>{if(hit.has(e.id))return;const q=d2(e.x,e.y,from.x,from.y);if(q<bd){bd=q;best=e}});cur=best;
    }
    addFx({k:'zap',pts,t:0,life:0.2,c:p.slot});sfx('zap');return true;
  }
};
/* a seeking spark from x,y toward foe e; Kindling makes it burst on impact */
function sparkAt(p,x,y,e,l,dm){
  if(l===undefined){l=p.w.bolt?p.w.bolt.lv:1;dm=1+0.12*(p.pas.might||0)}
  const dx=e.x-x,dy=e.y-y,dd=Math.hypot(dx,dy)||1,kd=tl(p,'kindling');
  S.shots.push({k:'bolt',x,y,vx:dx/dd*470+rand(-60,60),vy:dy/dd*470+rand(-60,60),life:1.4,dmg:WEAP.bolt.dmg(l)*dm,r:6,pr:WEAP.bolt.pr(l),hit:[],tg:e.id,c:p.slot,ex:kd?0.15+0.15*kd:0});
}
function orbitHits(p,w,dm){
  const D=WEAP.orbit,[n,R]=orbitGeo(p,w),d=D.dmg(w.lv)*dm;
  for(let i=0;i<n;i++){const a=S.t*3+i*TAU/n,bx=p.x+Math.cos(a)*R,by=p.y-6+Math.sin(a)*R;
    near(bx,by,50,e=>{if(S.t<e.oh[p.slot])return;if(d2(e.x,e.y,bx,by)<(e.r+12)*(e.r+12)){e.oh[p.slot]=S.t+0.5;const dx=e.x-p.x,dy=e.y-p.y,dd=Math.hypot(dx,dy)||1;hurt(e,d,dx/dd,dy/dd,140,p.slot)}})}
}
function weapons(p,dt){
  const dm=1+0.12*(p.pas.might||0),ar=1+0.12*(p.pas.reach||0),hs=1-0.08*(p.pas.haste||0);
  for(const id in p.w){const w=p.w[id];
    if(id==='orbit'){orbitHits(p,w,dm);continue}
    if(id==='summon'){summonTick(p,w,dt,hs);continue}
    w.cd-=dt;if(w.cd>0)continue;
    w.cd=FIRE[id](p,w.lv,dm,ar)?WEAP[id].cd(w.lv)*hs*(id==='volley'?1-0.07*tl(p,'fleet'):1):0.12;
  }
  const sg=tl(p,'searing');
  if(sg){p.sg=(p.sg||0)-dt;if(p.sg<=0){p.sg=0.5;const R=95*ar,d=(4+5*sg)*0.5*dm;
    near(p.x,p.y,R+40,e=>{if(d2(e.x,e.y,p.x,p.y)<(R+e.r)*(R+e.r))hurt(e,d,0,0,0,p.slot,'sear')})}}
}

/* ---------- mosslings ---------- */
function summonTick(p,w,dt,hs){
  w.cd-=dt;if(w.cd>0)return;
  if(p.mc>=mossCap(p)){w.cd=0.25;return}
  const br=tl(p,'brood');w.cd=WEAP.summon.cd(w.lv)*hs/(1+0.25*br);
  const a=Math.random()*TAU,hp=(26+6*w.lv)*1.1*(1+0.3*br),x=p.x+Math.cos(a)*24,y=p.y+Math.sin(a)*14;
  S.minions.push({mn:1,id:S.mid++,o:p.slot,x,y,r:9,hp,max:hp,cd:0.4,tg:0,rt:0,ix:Math.random()*TAU,lg:0,inv:0.6,fl:0,ph:Math.random()*TAU,vx:0,vy:0,face:1});
  p.mc++;
  if(S.parts.length<380)for(let i=0;i<5;i++)S.parts.push({x,y:y+4,vx:rand(-60,60),vy:rand(-110,-30),t:0,life:rand(0.3,0.5),c:'#8fe39a',s:rand(2,3)});
}
function mossBurst(m,p){
  const rb=tl(p,'rotburst');if(!rb)return;const R=72,d=(15+15*rb)*(1+0.12*(p.pas.might||0));
  near(m.x,m.y,R+40,e=>{const dx=e.x-m.x,dy=e.y-m.y,q=Math.hypot(dx,dy)||1;if(q<R+e.r)hurt(e,d,dx/q,dy/q,160,p.slot,'rot')});
  addFx({k:'ring',x:m.x,y:m.y,r:R,t:0,life:0.35,c:p.slot});
}
function updMinions(dt){
  const ps=[];for(const p of S.players)ps[p.slot]=p;
  for(const m of S.minions){
    const p=ps[m.o];if(!p||!p.w.summon){m.dead=1;continue}
    m.inv-=dt;m.fl-=dt;m.lg-=dt;m.cd-=dt;m.rt-=dt;
    const fer=tl(p,'feral'),ar=1+0.12*(p.pas.reach||0),hunt=420*ar;
    let tg=m.tg?byId.get(m.tg):null;
    if(tg&&(tg.dead||d2(tg.x,tg.y,p.x,p.y)>hunt*hunt))tg=null;
    if(!tg&&m.rt<=0){m.rt=0.25+Math.random()*0.2;let bd=(270*ar)**2;
      near(m.x,m.y,270*ar,e=>{const q=d2(e.x,e.y,m.x,m.y);if(q<bd&&d2(e.x,e.y,p.x,p.y)<hunt*hunt){bd=q;tg=e}})}
    m.tg=tg?tg.id:0;
    const od=Math.hypot(p.x-m.x,p.y-m.y);
    if(od>560){m.x=p.x+rand(-30,30);m.y=p.y+rand(-20,20);m.vx=m.vy=0;continue}
    let tx,ty,stop;
    if(tg){tx=tg.x;ty=tg.y;stop=tg.r+m.r*0.5}
    else{const a=m.ix+S.t*0.5;tx=p.x+Math.cos(a)*58;ty=p.y+4+Math.sin(a)*34;stop=3}
    const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy)||1,sp=205*(1+0.1*fer)*(!tg&&od>300?1.5:1);
    if(d>stop){const st=Math.min(d-stop,sp*dt);m.x+=dx/d*st;m.y+=dy/d*st;if(Math.abs(dx)>3)m.face=dx>0?1:-1}
    else if(tg&&m.cd<=0){m.cd=0.7;m.lg=0.16;hurt(tg,WEAP.summon.dmg(p.w.summon.lv)*(1+0.12*(p.pas.might||0))*(1+0.2*fer),dx/d,dy/d,45,p.slot,'moss')}
    m.x+=m.vx*dt;m.y+=m.vy*dt;const dec=Math.max(0,1-dt*8);m.vx*=dec;m.vy*=dec;
    if(m.inv<=0&&!S.demo)near(m.x,m.y,m.r+60,e=>{if(m.inv>0||e.dead)return;const R=e.r+m.r;if(d2(e.x,e.y,m.x,m.y)>=R*R)return;
      m.hp-=e.dmg*0.5;m.inv=0.5;m.fl=0.08;const ex=m.x-e.x,ey=m.y-e.y,ed=Math.hypot(ex,ey)||1;m.vx+=ex/ed*130;m.vy+=ey/ed*130});
    if(m.hp<=0){m.dead=1;mossBurst(m,p);if(S.parts.length<380)for(let i=0;i<6;i++)S.parts.push({x:m.x,y:m.y,vx:rand(-90,90),vy:rand(-120,40),t:0,life:rand(0.3,0.5),c:'#5d9e5c',s:rand(2,3)})}
  }
  S.minions=S.minions.filter(m=>!m.dead);
  // keep them from piling onto one spot
  const ms=S.minions,n=ms.length;
  for(let i=0;i<n;i++){const a=ms[i];for(let j=i+1;j<n;j++){const b=ms[j];let ox=b.x-a.x,oy=b.y-a.y;const q=ox*ox+oy*oy;if(q>=256||q===0)continue;
    const dd=Math.sqrt(q),push=(16-dd)*0.5;ox/=dd;oy/=dd;a.x-=ox*push;a.y-=oy*push;b.x+=ox*push;b.y+=oy*push}}
  for(const p of S.players)p.mc=0;for(const m of ms)if(ps[m.o])ps[m.o].mc++;
}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;const t=clamp(((px-ax)*dx+(py-ay)*dy)/L2,0,1);return Math.hypot(px-ax-t*dx,py-ay-t*dy)}
function teamWeapons(dt){
  if(!tetherOn())return;S.team.tcd-=dt;if(S.team.tcd>0)return;S.team.tcd=0.2;
  const [a,b]=S.players,l=S.team.tether;
  const dm=1+0.06*((a.pas.might||0)+(b.pas.might||0)),ar=1+0.06*((a.pas.reach||0)+(b.pas.reach||0));
  const w=WEAP.tether.w(l)*ar,d=WEAP.tether.dmg(l)*dm;
  for(const e of S.foes){if(e.dead)continue;if(segDist(e.x,e.y,a.x,a.y-10,b.x,b.y-10)<w+e.r)hurt(e,d,0,0,0,-1)}
}

/* ---------- per-frame updates ---------- */
function updShots(dt){
  for(const s of S.shots){
    s.life-=dt;
    if(s.k==='bolt'){
      let tg=byId.get(s.tg);
      if(!tg||tg.dead){tg=s.tg>0?nearest(s.x,s.y,200,1)[0]:null;s.tg=tg?tg.id:-1}
      if(tg){const dx=tg.x-s.x,dy=tg.y-s.y,dd=Math.hypot(dx,dy)||1,k=Math.min(1,dt*7);s.vx+=(dx/dd*500-s.vx)*k;s.vy+=(dy/dd*500-s.vy)*k}
    }
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(s.k==='spit'){for(const p of S.players){if(!p.down&&d2(p.x,p.y-8,s.x,s.y)<(s.r+11)*(s.r+11)){hurtPlayer(p,s.dmg);s.life=0}}continue}
    near(s.x,s.y,s.r+44,e=>{
      if(s.life<=0||s.hit.includes(e.id))return;
      if(d2(e.x,e.y,s.x,s.y)<(e.r+s.r)*(e.r+s.r)){s.hit.push(e.id);const v=Math.hypot(s.vx,s.vy)||1;hurt(e,s.dmg,s.vx/v,s.vy/v,s.k==='thorn'?90:60,s.c,s.k);
        if(s.ex){const ex=s.dmg*s.ex,R=46;near(e.x,e.y,R+40,o=>{if(o!==e&&d2(o.x,o.y,e.x,e.y)<(R+o.r)*(R+o.r))hurt(o,ex,0,0,0,s.c,'kin')});addFx({k:'ring',x:e.x,y:e.y,r:R,t:0,life:0.25,c:s.c})}
        if(s.pr--<=0)s.life=0}
    });
  }
  S.shots=S.shots.filter(s=>s.life>0);
}
const foeBob=e=>Math.sin(S.t*6+e.ph)*(e.k==='brute'||e.boss?1:2);
function updFoes(dt,vw,vh){
  for(const e of S.foes){
    if(e.dead)continue;
    e.fl-=dt;
    const tp=nearestPlayer(e.x,e.y),tx=tp?tp.x:S.cam.x,ty=tp?tp.y:S.cam.y;
    let dx=tx-e.x,dy=ty-e.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
    let sp=e.spd;
    if(e.k==='moth'){const w=Math.sin(S.t*3+e.ph)*0.9,c=Math.cos(w),s=Math.sin(w);const nx=dx*c-dy*s;dy=dx*s+dy*c;dx=nx}
    else if(e.k==='spitter'){
      if(d<230)sp=-e.spd*0.7;else if(d<300)sp=0;
      e.cd-=dt;if(e.cd<=0&&d<460){e.cd=2.8;S.shots.push({k:'spit',x:e.x,y:e.y-e.r*0.3,vx:dx*170,vy:dy*170,life:4,dmg:e.dmg,r:7,pr:0,hit:[],c:-1})}
    }else if(e.boss){
      e.cd-=dt;e.c2-=dt;
      if(e.cd<=0){e.cd=5;for(let i=0;i<8;i++){const a=i/8*TAU;spawnFoe('shade',e.x+Math.cos(a)*85,e.y+Math.sin(a)*85)}}
      if(e.c2<=0&&e.ds<=0){e.c2=7;e.ds=0.7;e.dx=dx;e.dy=dy}
      if(e.ds>0){e.ds-=dt;sp=0;e.x+=e.dx*420*dt;e.y+=e.dy*420*dt}
    }
    e.x+=(dx*sp+e.vx)*dt;e.y+=(dy*sp+e.vy)*dt;
    const dec=Math.max(0,1-dt*7);e.vx*=dec;e.vy*=dec;
    near(e.x,e.y,e.r+40,o=>{
      if(o.id<=e.id)return;let ox=o.x-e.x,oy=o.y-e.y;const q=ox*ox+oy*oy,R=e.r+o.r;if(q>=R*R||q===0)return;
      const dd=Math.sqrt(q),push=(R-dd)*0.5;ox/=dd;oy/=dd;
      const fe=e.boss?0:o.boss?1:0.5;e.x-=ox*push*fe;e.y-=oy*push*fe;o.x+=ox*push*(1-fe);o.y+=oy*push*(1-fe);
    });
    for(const p of S.players)if(!p.down&&d2(e.x,e.y,p.x,p.y)<(e.r+12)*(e.r+12))hurtPlayer(p,e.dmg);
    if(!e.boss&&(Math.abs(e.x-S.cam.x)>vw/2+420||Math.abs(e.y-S.cam.y)>vh/2+420)){[e.x,e.y]=edgePoint(40);e.vx=e.vy=0}
  }
}
function updGems(dt){
  for(const g of S.gems){
    let best=null,bd=Infinity;
    for(const p of S.players){if(p.down)continue;const q=d2(p.x,p.y,g.x,g.y);if(q<bd){bd=q;best=p}}
    if(!best)continue;
    if(!g.m&&bd<(70*(1+0.35*(best.pas.lure||0)))**2)g.m=1;
    if(g.m){g.sp=(g.sp||120)+dt*900;const dx=best.x-g.x,dy=best.y-6-g.y,dd=Math.hypot(dx,dy)||1;
      g.x+=dx/dd*Math.min(dd,g.sp*dt);g.y+=dy/dd*Math.min(dd,g.sp*dt);
      if(dd<14){g.gone=1;
        if(g.k==='heart'){best.hp=Math.min(best.max,best.hp+30);addText({x:best.x,y:best.y-34,v:'+30',t:0,c:-2});sfx('heal')}
        else{S.xp+=g.v;sfx('gem')}}}
  }
  S.gems=S.gems.filter(g=>!g.gone);
}
function readMove(slot){
  const solo=S.players.length<2||!!S.online;let x=0,y=0;
  for(let i=0;i<2;i++){if(!solo&&i!==slot)continue;const K=KEYS[i];if(keys.has(K.l))x--;if(keys.has(K.r))x++;if(keys.has(K.u))y--;if(keys.has(K.d))y++}
  PADS.forEach((gp,i)=>{if(!solo&&i!==slot)return;let ax=gp.axes[0]||0,ay=gp.axes[1]||0;if(Math.hypot(ax,ay)<0.2){ax=0;ay=0}
    if(gp.buttons[14]&&gp.buttons[14].pressed)ax=-1;if(gp.buttons[15]&&gp.buttons[15].pressed)ax=1;
    if(gp.buttons[12]&&gp.buttons[12].pressed)ay=-1;if(gp.buttons[13]&&gp.buttons[13].pressed)ay=1;x+=ax;y+=ay});
  for(const id in touch){const t=touch[id];if(!solo&&t.slot!==slot)continue;x+=t.mx;y+=t.my}
  const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}return [x,y];
}
function demoMove(p){
  const a=S.t*0.45+(p.slot?Math.PI:0),tx=Math.cos(a)*150,ty=Math.sin(a*0.8)*90,dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);
  return d<6?[0,0]:[dx/d*Math.min(1,d/40),dy/d*Math.min(1,d/40)];
}
function leash(vw,vh){
  if(S.players.length<2)return;const [a,b]=S.players;
  if(S.online&&NET&&NET.ov){vw=Math.min(vw,NET.ov[0]);vh=Math.min(vh,NET.ov[1])}
  const fa=a.down||(S.online&&a.slot!==mySlot()),fb=b.down||(S.online&&b.slot!==mySlot());
  for(const ax of ['x','y']){const lim=ax==='x'?Math.max(160,vw*0.62):Math.max(140,vh*0.55),d=b[ax]-a[ax],o=Math.abs(d)-lim;if(o<=0)continue;const s=Math.sign(d);
    if(fa&&fb)continue;if(fa)b[ax]-=s*o;else if(fb)a[ax]+=s*o;else{a[ax]+=s*o/2;b[ax]-=s*o/2}}
}
/* the friend's hero on the host: follow the position their page reports */
function followRemote(p,dt){
  const g=NET&&NET.peer;if(!g||!Array.isArray(g.pos))return;
  const [x,y,face,walk,fx,fy]=g.pos.map(Number);if(!isFinite(x)||!isFinite(y))return;
  const k=Math.min(1,dt*18);p.x+=(x-p.x)*k;p.y+=(y-p.y)*k;p.face=face<0?-1:1;
  if(isFinite(walk))p.walk=walk/1000;if((fx||fy)&&isFinite(fx)&&isFinite(fy)){const m=Math.hypot(fx,fy);p.fx=fx/m;p.fy=fy/m}
}
function decay(dt){
  for(const t of S.texts)t.t+=dt;S.texts=S.texts.filter(t=>t.t<0.7);
  for(const q of S.parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=300*dt}S.parts=S.parts.filter(q=>q.t<q.life);
  for(const f of S.fx)f.t+=dt;S.fx=S.fx.filter(f=>f.t<f.life);
  S.shake=Math.max(0,S.shake-dt*30);
  if(S.banner){S.banner.t+=dt;if(S.banner.t>3)S.banner=null}
}
function camFollow(dt){
  const vh=H/zoom;let tx=0,ty=0;for(const p of S.players){tx+=p.x;ty+=p.y}tx/=S.players.length;ty/=S.players.length;
  if(S.mode==='title')ty+=vh*0.26;
  const k=Math.min(1,dt*5);S.cam.x+=(tx-S.cam.x)*k;S.cam.y+=(ty-S.cam.y)*k;
}
function step(dt){
  S.t+=dt;
  const vw=W/zoom,vh=H/zoom;
  buildGrid();
  for(const p of S.players){
    p.inv-=dt;p.hurt-=dt;
    if(p.down){
      const h=S.players.find(q=>q!==p&&!q.down&&d2(q.x,q.y,p.x,p.y)<80*80);
      if(h){p.rev+=dt;if(p.rev>=2.5){p.down=false;p.hp=Math.round(p.max*0.4);p.inv=1.5;p.rev=0;addFx({k:'ring',x:p.x,y:p.y-6,r:120,t:0,life:0.5,c:h.slot});sfx('revive')}}
      else p.rev=Math.max(0,p.rev-dt*0.6);
      continue;
    }
    if(S.online&&p.slot!==mySlot()){followRemote(p,dt);if(p.pas.mend)p.hp=Math.min(p.max,p.hp+0.6*p.pas.mend*dt);continue}
    const [mx,my]=S.demo?demoMove(p):readMove(p.slot),m=Math.hypot(mx,my);
    if(m>0.05){const sp=pSpeed(p);p.x+=mx*sp*dt;p.y+=my*sp*dt;p.fx=mx/m;p.fy=my/m;if(Math.abs(mx)>0.15)p.face=mx>0?1:-1;p.walk+=dt*m}
    if(p.pas.mend)p.hp=Math.min(p.max,p.hp+0.6*p.pas.mend*dt);
  }
  for(const p of S.players){const wm=tl(p,'warmth');if(!wm||p.down)continue;
    for(const q of S.players)if(!q.down&&d2(q.x,q.y,p.x,p.y)<230*230)q.hp=Math.min(q.max,q.hp+0.8*wm*dt)}
  leash(vw,vh);
  camFollow(dt);
  director(dt);
  for(const p of S.players)if(!p.down)weapons(p,dt);
  teamWeapons(dt);
  updMinions(dt);
  updShots(dt);
  updFoes(dt,vw,vh);
  updGems(dt);
  S.foes=S.foes.filter(e=>!e.dead);
  decay(dt);
  while(S.xp>=S.next){S.xp-=S.next;S.lv++;S.next=xpNeed(S.lv);S.pend++}
  if(S.pend>0){
    if(S.demo){for(const p of S.players){const o=roll(p);apply(p,o[Math.random()*o.length|0])}S.pend=0}
    else openLevel();
  }
  if(!S.demo){if(S.players.every(p=>p.down))endGame(false);else if(S.t>=WIN_T)endGame(true)}
}

/* ---------- level-ups ---------- */
function roll(p){
  const pool=[],nW=Object.keys(p.w).length;
  for(const id in WEAP){
    if(id==='tether'){if(S.players.length>1&&S.team.tether<5)pool.push({t:'w',id,lv:S.team.tether+1,wt:S.team.tether?2.5:3});continue}
    if(WEAP[id].own!==undefined&&WEAP[id].own!==p.cls)continue;
    const h=p.w[id];
    if(h){if(h.lv<5)pool.push({t:'w',id,lv:h.lv+1,wt:3})}else if(nW<4)pool.push({t:'w',id,lv:1,wt:1.3});
  }
  for(const id in PAS){const l=p.pas[id]||0;if(l<5)pool.push({t:'p',id,lv:l+1,wt:1.1})}
  for(const id in TAL){const T=TAL[id],l=tl(p,id);if(T.cls!==p.cls||l>=T.max)continue;
    if(id==='swarm'&&mossCap(p)>=MOSS_CAP)continue;
    pool.push({t:'c',id,lv:l+1,wt:id==='swarm'?4:3.2})}
  const out=[];
  while(out.length<3&&pool.length){let s=0;for(const o of pool)s+=o.wt;let r=Math.random()*s,k=0;for(;k<pool.length-1;k++){if((r-=pool[k].wt)<0)break}out.push(pool.splice(k,1)[0])}
  if(!out.length)out.push({t:'h'});
  return out;
}
function apply(p,o){
  if(o.t==='w'){
    if(o.id==='tether'){if(S.team.tether<5)S.team.tether++;else p.hp=p.max}
    else if(p.w[o.id])p.w[o.id].lv=Math.min(5,p.w[o.id].lv+1);
    else p.w[o.id]={lv:1,cd:0.2};
  }else if(o.t==='p'){p.pas[o.id]=Math.min(5,(p.pas[o.id]||0)+1);if(o.id==='vigor'){p.max+=20;p.hp=Math.min(p.max,p.hp+20)}}
  else if(o.t==='c'&&TAL[o.id])p.tal[o.id]=Math.min(TAL[o.id].max,tl(p,o.id)+1);
  else p.hp=p.max;
}
const fmtS=(id,k,v)=>k==='cd'?v.toFixed(2)+'s':k==='dmg'&&id==='tether'?Math.round(v*5)+' a second':String(Math.round(v));
function wDelta(id,l){
  const D=WEAP[id];if(l===1)return D.desc;
  const out=[];
  for(const k of ['dmg','n','rad','w','pr','cd']){if(!D[k])continue;const a=D[k](l-1),b=D[k](l);if(a!==b)out.push((id==='summon'&&k==='n'?'Most at once':id==='summon'&&k==='cd'?'Sprout time':STATN[k])+' '+fmtS(id,k,a)+' to '+fmtS(id,k,b))}
  if(id==='cleave'&&l===5)out.push('now swings behind you too');
  return out.join(', ')+'.';
}
function openLevel(){
  S.mode='level';S.choices=S.players.map(p=>({opts:roll(p),sel:0,done:false}));S.pr++;
  for(const k in touch)delete touch[k];
  renderLevel();sync();sfx('level');
}
function optHTML(o,ci,i,sel){
  let name,tag,desc;
  if(o.t==='w'){const D=WEAP[o.id];name=D.name;tag=o.lv===1?(D.team?'New, shared':'New weapon'):(D.team?'Shared, level ':'Level ')+o.lv;desc=wDelta(o.id,o.lv)}
  else if(o.t==='p'){const P=PAS[o.id];name=P.name;tag=o.lv===1?'New passive':'Passive, level '+o.lv;desc=P.desc}
  else if(o.t==='c'){const T=TAL[o.id];name=T.name;tag=(o.lv===1?CLASSES[T.cls].name+' talent':'Talent, level '+o.lv);desc=T.desc(o.lv)}
  else{name='Second wind';tag='Heal';desc='Restore all health.'}
  return `<button class="opt${sel?' sel':''}${o.t==='c'?' tal':''}" data-c="${ci}" data-i="${i}"><span class="on">${name}</span><span class="tg">${tag}</span><span class="ds">${desc}</span></button>`;
}
function renderLevel(){
  if(!S.choices)return;
  const solo=S.players.length<2;
  $('#lvT').textContent='Level '+(S.online==='guest'?S.lvT:S.lv-S.pend+1);
  const box=$('#lvCols');box.className='cols'+(solo?' solo':'');
  box.innerHTML=S.players.map((p,ci)=>{const c=S.choices[ci];if(!c)return '';
    const mine=isMine(ci),who=S.online?(mine?'You':'Your friend'):'P'+(p.slot+1);
    const hint=c.done?(mine?'Chosen. Waiting for your ally.':'Chosen.'):!mine?'Choosing now.':solo||S.online?'W/S or arrows, then Space or Enter':p.slot===0?'W/S to move, Space to take':'Up/Down to move, Enter to take';
    return `<div class="col p${p.slot+1}${c.done?' done':''}${mine?'':' theirs'}"><div class="ch"><b>${who}, ${CLASSES[p.cls].name}</b><span>${hint}</span></div>${c.opts.map((o,i)=>optHTML(o,ci,i,mine&&c.sel===i&&!c.done)).join('')}</div>`;
  }).join('');
}
const isMine=ci=>!S.online||(S.players[ci]&&S.players[ci].slot===mySlot());
function choose(ci,i){
  if(S.online==='guest'){guestPick(ci,i);return}
  const c=S.choices&&S.choices[ci];if(!c||c.done||!c.opts[i])return;
  apply(S.players[ci],c.opts[i]);c.done=true;sfx('gem');
  if(S.choices.every(x=>x.done)){
    S.pend--;
    if(S.pend>0)S.choices=S.players.map(p=>({opts:roll(p),sel:0,done:false}));
    else{S.choices=null;S.mode='play';sync();return}
  }
  renderLevel();
}
function levelKey(slot,a){
  const solo=S.players.length<2,ci=solo?0:S.online?S.players.findIndex(p=>p.slot===mySlot()):S.players.findIndex(p=>p.slot===slot),c=S.choices&&S.choices[ci];
  if(!c||c.done)return;const n=c.opts.length;
  if(a==='up'||a==='left')c.sel=(c.sel+n-1)%n;else if(a==='down'||a==='right')c.sel=(c.sel+1)%n;else if(a==='ok'){choose(ci,c.sel);return}
  if(S.online==='guest')NET.gsel=c.sel;
  renderLevel();
}

/* ---------- screens ---------- */
function sync(){
  $('#title').hidden=S.mode!=='title';$('#lvl').hidden=S.mode!=='level';$('#pause').hidden=S.mode!=='pause';
  $('#end').hidden=!(S.mode==='over'||S.mode==='win');
  const b=$('#bPause');b.disabled=!(S.mode==='play'||S.mode==='pause');b.textContent=S.mode==='pause'?'Resume':'Pause';
  const g=S.online==='guest',h=S.online==='host';
  $('#pRe').hidden=g;
  const lost=h&&NET&&NET.lost;
  $('#pT').textContent=lost?'Your friend left':'Paused';
  $('#pL').textContent=lost?'Wait here for them to join again with the same code, or carry on alone.':g?'Press Esc or P to carry on. Pausing pauses for both of you.':'Press Esc or P to carry on.';
  $('#pQuit').textContent=$('#eC').textContent=g?'Leave game':h?'Back to lobby':'Change heroes';
  $('#eHint').textContent=g?'Play again asks the host to start a new round.':'Space or Enter plays again.';
}
function setPause(on){
  if(S.online==='guest'){if(S.mode==='play'||S.mode==='pause'){NET.pz++;netPres({pz:NET.pz})}return}
  if(on&&S.mode==='play')S.mode='pause';else if(!on&&S.mode==='pause')S.mode='play';for(const k in touch)delete touch[k];sync();
}
function endGame(win){S.mode=win?'win':'over';sfx(win?'level':'down');renderEnd();sync()}
function renderEnd(){
  const win=S.mode==='win';
  $('#eT').textContent=win?'Dawn breaks. You held the line.':'The last lantern went out';
  $('#eS').textContent=`Survived ${fmt(S.t)}, reached level ${S.lv}, and slew ${S.kills} foes.`;
  $('#eB').innerHTML=S.players.map(p=>{
    const ws=Object.entries(p.w).map(([id,w])=>WEAP[id].name+' '+w.lv);if(S.team.tether)ws.push('Kindred link '+S.team.tether);
    for(const id in p.tal||{})if(TAL[id]&&p.tal[id])ws.push(TAL[id].name+' '+p.tal[id]);
    return `<tr><td><b style="color:${PCOL[p.slot].main}">P${p.slot+1}</b> ${CLASSES[p.cls].name}</td><td class="n">${p.kills}</td><td class="n">${Math.round(p.dmg).toLocaleString()}</td><td>${ws.join(', ')}</td></tr>`;
  }).join('');
}
function again(){
  if(S.online==='guest'){NET.ag++;netPres({ag:NET.ag});return}
  const on=S.online;newGame(S.lob.length?S.lob:[{slot:0,c:0}]);if(on==='host')S.online='host';
}
function toTitle(){
  if(S.online==='guest'){leaveOnline();return}
  const on=S.online;newDemo();L.count=0;L.slots.forEach(s=>s.r=false);
  if(on==='host'&&NET){netPres({st:'lobby',s:null,rdy:false})}
  renderLobby();sync();
}
function startGame(){
  const lob=L.slots.map((s,i)=>({slot:i,c:s.c,j:s.j})).filter(s=>s.j);
  L.count=0;L.slots.forEach(s=>s.r=false);
  if(lob.length)newGame(lob);renderLobby();
}

/* lobby */
function drawPortrait(c,cls,slot){
  const g=c.getContext('2d');g.clearRect(0,0,168,168);
  const r=g.createRadialGradient(84,96,4,84,96,84);r.addColorStop(0,'rgba(255,240,210,0.32)');r.addColorStop(1,'rgba(255,240,210,0)');
  g.fillStyle=r;g.fillRect(0,0,168,168);g.fillStyle='rgba(0,0,0,0.35)';g.beginPath();g.ellipse(84,143,34,9,0,0,TAU);g.fill();
  drawHero(g,84,112,cls,slot,1,0,2.8,false);
}
function renderLobby(){
  if(NET){renderNetLobby();return}
  updateOnlineUI();
  $('#slots').innerHTML=L.slots.map((s,i)=>{
    const k=i?{mv:'the arrow keys',ok:'Enter',lr:'Left/Right'}:{mv:'WASD',ok:'Space',lr:'A/D'};
    if(!s.j)return `<div class="slot p${i+1} empty" data-s="${i}"><div class="who">Player ${i+1}</div><button class="join" data-a="join">Join</button><p class="hint">or press ${k.ok}. Moves with ${k.mv}.</p></div>`;
    return slotHTML(s,i,k,`Player ${i+1}`);
  }).join('');
  document.querySelectorAll('#slots .por').forEach(c=>{const s=+c.closest('.slot').dataset.s;drawPortrait(c,L.slots[s].c,s)});
  status();
}
const statsHTML=C=>`<dl class="st"><div><dt>Health</dt><dd>${C.hp}</dd></div><div><dt>Pace</dt><dd>${C.pace}</dd></div><div><dt>Weapon</dt><dd>${WEAP[C.w].name}</dd></div></dl>`;
function slotHTML(s,i,k,who){
  const C=CLASSES[s.c];
  return `<div class="slot p${i+1}${s.r?' ready':''}" data-s="${i}"><canvas class="por" width="168" height="168"></canvas><div class="info">
    <div class="who">${who}<button class="leave" data-a="leave">Leave</button></div>
    <div class="pick"><button class="arw" data-a="prev" aria-label="Previous hero">&lsaquo;</button><b>${C.name}</b><button class="arw" data-a="next" aria-label="Next hero">&rsaquo;</button></div>
    <p class="bl">${C.blurb}</p>${statsHTML(C)}
    <button class="rdy" data-a="ready" aria-pressed="${s.r}">${s.r?'Ready':'Ready up'}</button>
    <p class="hint">${k.lr} to change hero, ${k.ok} to ${s.r?'cancel':'ready up'}.</p></div></div>`;
}
function status(){
  const el=$('#tStatus'),js=L.slots.filter(s=>s.j);let t;
  if(NET){const o=NET.peer,mine=L.slots[mySlot()];
    t=netMismatch()?MISMATCH:NET.count>0?`Starting in ${Math.ceil(NET.count)}.`:!o?(NET.role==='host'?`Share code ${NET.code} with your friend.`:'Looking for the host.'):
      mine.r&&o.rdy===true?'Starting.':mine.r?'Waiting for your friend to ready up.':'Pick a hero, then ready up.'}
  else if(L.count>0)t=js.length<2?`Starting solo in ${Math.ceil(L.count)}. Player 2 can still join.`:`Starting in ${Math.ceil(L.count)}.`;
  else if(!js.length)t='Press Space or Enter to join, or click Join.';
  else t='Pick a hero, then ready up.';
  if(el.textContent!==t)el.textContent=t;
}
function checkStart(){if(NET)return;const js=L.slots.filter(s=>s.j);if(js.length&&js.every(s=>s.r)){if(!L.count)L.count=js.length<2?2.4:1.6}else L.count=0;status()}
function lobbyAct(s,a){
  if(NET){netLobbyAct(s,a);return}
  const sl=L.slots[s];
  if(a==='join'){sl.j=true;sl.r=false}
  else if(a==='leave'){sl.j=false;sl.r=false}
  else if(a==='prev'||a==='next'){if(!sl.j)return;sl.c=(sl.c+(a==='next'?1:CLASSES.length-1))%CLASSES.length;sl.r=false}
  else if(a==='ready'){if(!sl.j)return;sl.r=!sl.r}
  renderLobby();checkStart();
}
function lobbyKey(s,a){if(NET)s=mySlot();const sl=L.slots[s];if(a==='ok')lobbyAct(s,sl.j?'ready':'join');else if(a==='left')lobbyAct(s,'prev');else if(a==='right')lobbyAct(s,'next')}

/* ---------- input ---------- */
const keys=new Set(),touch={};let PADS=[];const padPrev=[{},{}];
const KEYS=[{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD'},{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight'}];
const KMAP={KeyW:[0,'up'],KeyS:[0,'down'],KeyA:[0,'left'],KeyD:[0,'right'],Space:[0,'ok'],ArrowUp:[1,'up'],ArrowDown:[1,'down'],ArrowLeft:[1,'left'],
  ArrowRight:[1,'right'],Enter:[1,'ok'],NumpadEnter:[1,'ok'],Escape:[-1,'pause'],KeyP:[-1,'pause'],KeyM:[-1,'mute']};
function menu(slot,a){
  if(a==='mute'){toggleMute();return}
  if(a==='pause'){if(S.mode==='play')setPause(true);else if(S.mode==='pause')setPause(false);return}
  if(slot<0)return;
  if(S.mode==='title')lobbyKey(slot,a);
  else if(S.mode==='level')levelKey(slot,a);
  else if((S.mode==='over'||S.mode==='win')&&a==='ok')again();
  else if(S.mode==='pause'&&a==='ok')setPause(false);
}
addEventListener('keydown',e=>{
  audioOn();const m=KMAP[e.code];if(!m)return;
  if(e.target&&e.target.closest&&e.target.closest('input,textarea'))return;
  if((m[1]==='ok')&&e.target&&e.target.closest&&e.target.closest('button'))return;
  e.preventDefault();keys.add(e.code);if(!e.repeat)menu(m[0],m[1]);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>keys.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.mode==='play')setPause(true)});
function pollPads(){
  let list=[];try{list=[...(navigator.getGamepads?navigator.getGamepads():[])].filter(Boolean)}catch(e){}
  PADS=list.slice(0,2);
  PADS.forEach((gp,i)=>{const b=k=>!!(gp.buttons[k]&&gp.buttons[k].pressed);
    const st={ok:b(0),up:b(12)||gp.axes[1]<-0.6,down:b(13)||gp.axes[1]>0.6,left:b(14)||gp.axes[0]<-0.6,right:b(15)||gp.axes[0]>0.6,pause:b(9)};
    for(const a in st)if(st[a]&&!padPrev[i][a])menu(a==='pause'?-1:i,a);padPrev[i]=st});
}
const ptr=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{
  audioOn();if(e.pointerType==='mouse'||S.mode!=='play')return;
  const [x,y]=ptr(e),ps=S.players,slot=ps.length<2?ps[0].slot:(x<W/2?ps[0].slot:ps[1].slot);
  touch[e.pointerId]={slot,ox:x,oy:y,x,y,mx:0,my:0};try{cv.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
  const t=touch[e.pointerId];if(!t)return;const [x,y]=ptr(e),R=48;let dx=x-t.ox,dy=y-t.oy;const d=Math.hypot(dx,dy);
  if(d>R){t.ox+=dx/d*(d-R);t.oy+=dy/d*(d-R);dx=x-t.ox;dy=y-t.oy}
  t.x=x;t.y=y;t.mx=dx/R;t.my=dy/R;
});
const endTouch=e=>{delete touch[e.pointerId]};
cv.addEventListener('pointerup',endTouch);cv.addEventListener('pointercancel',endTouch);

$('#slots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audioOn();lobbyAct(+b.closest('.slot').dataset.s,b.dataset.a)});
$('#lvCols').addEventListener('click',e=>{const b=e.target.closest('.opt');if(!b||!isMine(+b.dataset.c))return;choose(+b.dataset.c,+b.dataset.i)});
const blurAfter=fn=>e=>{audioOn();fn();if(e.currentTarget.blur)e.currentTarget.blur()};
$('#bPause').addEventListener('click',blurAfter(()=>setPause(S.mode==='play')));
$('#bSnd').addEventListener('click',blurAfter(toggleMute));
$('#pRes').addEventListener('click',blurAfter(()=>setPause(false)));
$('#pRe').addEventListener('click',blurAfter(again));
$('#pQuit').addEventListener('click',blurAfter(toTitle));
$('#eA').addEventListener('click',blurAfter(again));
$('#eC').addEventListener('click',blurAfter(toTitle));
if(muted){muted=false;toggleMute()}

/* ---------- drawing ---------- */
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function txt(s,x,y,col){ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineJoin='round';ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y)}
function drawMoth(e,bob){
  const r=e.r,f=0.35+0.65*Math.abs(Math.sin(S.t*22+e.ph)),fl=e.fl>0;
  ctx.save();ctx.translate(e.x,e.y+bob-r*0.4);
  ctx.fillStyle=fl?'#fff':'#4b3d6a';
  for(const s of [-1,1]){ctx.beginPath();ctx.ellipse(s*r*0.55,r*0.35,r*0.6*f,r*0.45,s*-0.5,0,TAU);ctx.fill()}
  ctx.fillStyle=fl?'#fff':'#7d68a8';
  for(const s of [-1,1]){ctx.beginPath();ctx.ellipse(s*r*0.7,-r*0.15,r*0.85*f,r*0.6,s*0.35,0,TAU);ctx.fill()}
  if(!fl){ctx.fillStyle='#d9ccff';for(const s of [-1,1]){ctx.beginPath();ctx.arc(s*r*0.75*f,-r*0.2,r*0.15,0,TAU);ctx.fill()}}
  ctx.fillStyle='#1d1328';ctx.beginPath();ctx.ellipse(0,0,r*0.26,r*0.62,0,0,TAU);ctx.fill();
  ctx.restore();
}
function drawFoe(e){
  const bob=foeBob(e);
  if(e.elite){ctx.strokeStyle='rgba(197,139,255,0.75)';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.x,e.y+e.r*0.9,e.r*1.1,e.r*0.38,0,0,TAU);ctx.stroke()}
  if(e.k==='moth'){drawMoth(e,bob);return}
  const spr=SPR[e.boss?'boss':e.k],s=spr.s*e.r/spr.r;
  if(e.boss&&e.ds>0){ctx.globalAlpha=0.35;ctx.drawImage(spr.img,e.x-e.dx*30-s/2,e.y-e.dy*30-s/2,s,s);ctx.globalAlpha=1}
  ctx.drawImage(e.fl>0?spr.white:spr.img,e.x-s/2,e.y-s/2+bob,s,s);
}
function eyes(e,halo){
  const key=e.boss?'boss':e.k,E=EYES[key];if(!E)return;
  if(((S.t*0.6+e.ph)%5)<0.1)return;
  const bob=foeBob(e),r=e.r,s=Math.max(1.6,E.s*r);
  for(const [px,py] of E.p){const x=e.x+px*r,y=e.y+bob+py*r;
    if(halo){const h=s*6;ctx.drawImage(EG[key],x-h/2,y-h/2,h,h)}
    else{ctx.fillStyle=E.c;ctx.beginPath();ctx.arc(x,y,s,0,TAU);ctx.fill();if(key==='spitter'){ctx.fillStyle='#0a0d05';ctx.fillRect(x-s*0.18,y-s*0.8,s*0.36,s*1.6)}}}
  if(e.boss&&halo)for(const [tx,ty] of BOSS_TIPS){const h=(30+Math.sin(S.t*13+tx*5)*6)*r/58;ctx.drawImage(G.ember,e.x+tx*r-h/2,e.y+bob+ty*r-h/2,h,h)}
}
function drawMoss(m){
  const spr=SPR.moss[m.o]||SPR.moss[0],hop=Math.abs(Math.sin(S.t*12+m.ph))*3,s=spr.s;
  let x=m.x,y=m.y-hop;
  if(m.lg>0){const t=m.tg&&byId.get(m.tg),k=Math.sin(clamp(m.lg/0.16,0,1)*Math.PI)*6;
    if(t){const dx=t.x-m.x,dy=t.y-m.y,d=Math.hypot(dx,dy)||1;x+=dx/d*k;y+=dy/d*k}else x+=m.face*k}
  ctx.drawImage(m.fl>0?spr.white:spr.img,x-s/2,y-s/2,s,s);
}
function orbits(halo){
  for(const p of S.players){const w=p.w.orbit;if(!w||p.down)continue;
    const [n,R]=orbitGeo(p,w);
    for(let i=0;i<n;i++){const a=S.t*3+i*TAU/n,x=p.x+Math.cos(a)*R,y=p.y-6+Math.sin(a)*R;
      if(halo)ctx.drawImage(G['p'+p.slot],x-18,y-18,36,36);
      else{ctx.fillStyle='#fff6dc';ctx.beginPath();ctx.arc(x,y,4.5,0,TAU);ctx.fill();ctx.strokeStyle=PCOL[p.slot].light;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,7.5,a+1.3,a+2.7);ctx.stroke()}}}
}
function drawTether(){
  const [a,b]=S.players,ar=1+0.06*((a.pas.reach||0)+(b.pas.reach||0)),w=WEAP.tether.w(S.team.tether)*ar,ax=a.x,ay=a.y-10,bx=b.x,by=b.y-10;
  const gr=ctx.createLinearGradient(ax,ay,bx,by);gr.addColorStop(0,PCOL[a.slot].main);gr.addColorStop(1,PCOL[b.slot].main);
  const line=()=>{ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()};
  ctx.strokeStyle=gr;ctx.lineCap='round';ctx.globalAlpha=0.28;ctx.lineWidth=w*2;line();
  ctx.globalAlpha=0.9;ctx.lineWidth=Math.max(2,w*0.4);ctx.setLineDash([16,12]);ctx.lineDashOffset=-S.t*140;line();ctx.setLineDash([]);ctx.globalAlpha=1;
}
function drawFx(f){
  const k=f.t/f.life,C=f.c>=0?PCOL[f.c]:{light:'#e8fbff',main:'#bfefff'};ctx.globalAlpha=Math.max(0,1-k);ctx.lineCap='round';ctx.lineJoin='round';
  if(f.k==='arc'){ctx.strokeStyle=C.light;ctx.lineWidth=12*(1-k)+2;const R=f.r*(0.75+0.25*k);
    ctx.beginPath();ctx.arc(f.x,f.y,R,f.a-f.h,f.a+f.h);ctx.stroke();
    if(f.b){ctx.beginPath();ctx.arc(f.x,f.y,R,f.a+Math.PI-f.h,f.a+Math.PI+f.h);ctx.stroke()}}
  else if(f.k==='ring'){ctx.strokeStyle=C.light;ctx.lineWidth=10*(1-k)+1;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(0.25+0.75*k),0,TAU);ctx.stroke()}
  else if(f.k==='zap'){for(const [lw,col] of [[7,C.main],[2.5,'#f4fdff']]){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();f.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}}
  ctx.globalAlpha=1;
}
function drawFog(cx,cy){
  const fw=fog.width,fh=fog.height,k=fw/W;
  fctx.setTransform(1,0,0,1,0,0);fctx.globalCompositeOperation='source-over';fctx.clearRect(0,0,fw,fh);
  const dawn=S.demo?0:clamp((S.t-WIN_T+90)/90,0,1);
  fctx.fillStyle=`rgba(2,7,9,${0.68*(1-dawn*0.6)})`;fctx.fillRect(0,0,fw,fh);
  fctx.globalCompositeOperation='destination-out';
  const hole=(x,y,r,a)=>{const X=((x-cx)*zoom+W/2)*k,Y=((y-cy)*zoom+H/2)*k,R=r*zoom*k;if(X<-R||Y<-R||X>fw+R||Y>fh+R)return;
    const g=fctx.createRadialGradient(X,Y,0,X,Y,R);g.addColorStop(0,`rgba(0,0,0,${a})`);g.addColorStop(0.5,`rgba(0,0,0,${a*0.8})`);g.addColorStop(1,'rgba(0,0,0,0)');
    fctx.fillStyle=g;fctx.fillRect(X-R,Y-R,R*2,R*2)};
  for(const p of S.players)hole(p.x,p.y-10,p.down?110:p.cls===3?300+25*tl(p,'brightlamp'):265,1);
  for(const f of S.fx)if(f.k==='ring')hole(f.x,f.y,f.r*1.1,0.6*(1-f.t/f.life));
  if(tetherOn()){const [a,b]=S.players;for(let i=1;i<4;i++){const t=i/4;hole(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,110,0.7)}}
  for(const e of S.foes)if(e.boss)hole(e.x,e.y-40,130,0.5);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.drawImage(fog,0,0,W,H);
}
function render(){
  const vw=W/zoom,vh=H/zoom,cx=S.cam.x+(S.shake?rand(-S.shake,S.shake):0),cy=S.cam.y+(S.shake?rand(-S.shake,S.shake):0);
  const x0=cx-vw/2,y0=cy-vh/2,x1=cx+vw/2,y1=cy+vh/2;
  const vis=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
  const world=()=>ctx.setTransform(DPR*zoom,0,0,DPR*zoom,DPR*(W/2-cx*zoom),DPR*(H/2-cy*zoom));
  world();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.fillStyle=GROUND;ctx.fillRect(x0-2,y0-2,vw+4,vh+4);
  shroomsVis.length=0;decor(x0,y0,x1,y1);
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();
  for(const e of S.foes){if(!vis(e.x,e.y,e.r*2))continue;const rx=e.r*0.85,y=e.y+e.r*0.95;ctx.moveTo(e.x+rx,y);ctx.ellipse(e.x,y,rx,e.r*0.3,0,0,TAU)}
  for(const p of S.players){ctx.moveTo(p.x+13,p.y+11);ctx.ellipse(p.x,p.y+11,13,4.5,0,0,TAU)}
  for(const m of S.minions){if(!vis(m.x,m.y,20))continue;ctx.moveTo(m.x+8,m.y+9);ctx.ellipse(m.x,m.y+9,8,3,0,0,TAU)}
  ctx.fill();
  const list=S.foes.filter(e=>vis(e.x,e.y,e.r*2)).concat(S.players,S.minions.filter(m=>vis(m.x,m.y,20))).sort((a,b)=>a.y-b.y);
  for(const o of list){
    if(o.mn){drawMoss(o);continue}
    if(o.slot===undefined){drawFoe(o);continue}
    ctx.save();
    if(o.down){ctx.globalAlpha=0.75;drawHero(ctx,o.x,o.y+4,o.cls,o.slot,o.face,0,1,true)}
    else{if(o.inv>0&&((S.t*18)|0)%2)ctx.globalAlpha=0.55;drawHero(ctx,o.x,o.y,o.cls,o.slot,o.face,o.walk,1,false)}
    ctx.restore();
  }
  drawFog(cx,cy);
  world();
  // light pass
  ctx.globalCompositeOperation='lighter';
  for(const p of S.players){const r=p.down?50:110;ctx.globalAlpha=0.3;ctx.drawImage(G.warm,p.x-r,p.y-12-r,r*2,r*2);
    if(!p.down){const b=Math.sin(p.walk*11)*1.4;ctx.globalAlpha=0.9;
      if(p.cls===1)ctx.drawImage(G.white,p.x+p.face*11-12,p.y-32+b-12,24,24);
      if(p.cls===3)ctx.drawImage(G.ember,p.x+p.face*17.5-16,p.y-16+b-16,32,32);
      if(p.cls===4)ctx.drawImage(G.mint,p.x+p.face*10.3-14,p.y-28.5+b-14,28,28)}}
  for(const p of S.players){const sg=tl(p,'searing');if(!sg||p.down)continue;const R=(95*(1+0.12*(p.pas.reach||0)))*1.25;
    ctx.globalAlpha=0.5+0.12*Math.sin(S.t*5);ctx.drawImage(G.ember,p.x-R,p.y-2-R*0.65,R*2,R*1.3)}
  ctx.globalAlpha=0.45;for(const m of S.minions){if(!vis(m.x,m.y,20))continue;ctx.drawImage(G['p'+m.o]||G.p0,m.x-11,m.y-11,22,22)}
  ctx.globalAlpha=0.55;for(const [x,y] of shroomsVis)ctx.drawImage(G.mint,x-12,y-12,24,24);
  ctx.globalAlpha=1;
  if(tetherOn())drawTether();
  for(const g of S.gems){if(!vis(g.x,g.y,20))continue;const s=g.k==='heart'?30:g.v>=20?34:g.v>=5?26:18;
    ctx.drawImage(g.k==='heart'||g.v>=20?G.pink:g.v>=5?G.violet:G.mint,g.x-s/2,g.y-s/2,s,s)}
  for(const s of S.shots){if(!vis(s.x,s.y,30))continue;
    if(s.k==='bolt')ctx.drawImage(G['p'+s.c],s.x-14,s.y-14,28,28);else if(s.k==='spit')ctx.drawImage(G.spit,s.x-16,s.y-16,32,32);else ctx.drawImage(G.mint,s.x-9,s.y-9,18,18)}
  orbits(true);
  for(const e of S.foes)if(vis(e.x,e.y,e.r*2))eyes(e,true);
  for(const f of S.fx)drawFx(f);
  for(const q of S.parts){ctx.globalAlpha=Math.max(0,1-q.t/q.life);ctx.fillStyle=q.c;ctx.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s)}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  // solid cores
  for(const g of S.gems){if(!vis(g.x,g.y,12))continue;
    if(g.k==='heart'){ctx.fillStyle='#ff7a9a';ctx.beginPath();ctx.moveTo(g.x,g.y+6);ctx.bezierCurveTo(g.x-9,g.y-1,g.x-5,g.y-9,g.x,g.y-4);ctx.bezierCurveTo(g.x+5,g.y-9,g.x+9,g.y-1,g.x,g.y+6);ctx.fill();continue}
    const s=g.v>=20?6.5:g.v>=5?5:3.8;
    ctx.fillStyle=g.v>=20?'#ffc2d4':g.v>=5?'#d7b4ff':'#a9ffcb';
    ctx.beginPath();ctx.moveTo(g.x,g.y-s*1.35);ctx.lineTo(g.x+s,g.y);ctx.lineTo(g.x,g.y+s*1.35);ctx.lineTo(g.x-s,g.y);ctx.closePath();ctx.fill();
    ctx.fillStyle=`rgba(255,255,255,${0.55+0.3*Math.sin(S.t*5+g.x*0.1)})`;ctx.beginPath();ctx.moveTo(g.x,g.y-s*1.35);ctx.lineTo(g.x,g.y);ctx.lineTo(g.x-s,g.y);ctx.closePath();ctx.fill()}
  ctx.lineCap='round';
  for(const s of S.shots){if(!vis(s.x,s.y,20))continue;
    if(s.k==='bolt'){ctx.strokeStyle=PCOL[s.c].light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(s.x-s.vx*0.035,s.y-s.vy*0.035);ctx.lineTo(s.x,s.y);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x,s.y,3,0,TAU);ctx.fill()}
    else if(s.k==='thorn'){ctx.strokeStyle='#dff7b8';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(s.x-s.vx*0.022,s.y-s.vy*0.022);ctx.lineTo(s.x,s.y);ctx.stroke()}
    else{ctx.fillStyle='#d8ff6a';ctx.beginPath();ctx.arc(s.x,s.y,6,0,TAU);ctx.fill();ctx.fillStyle='#3d4a14';ctx.beginPath();ctx.arc(s.x+1.5,s.y+1.5,2.5,0,TAU);ctx.fill()}}
  orbits(false);
  for(const e of S.foes){if(!vis(e.x,e.y,e.r*2))continue;eyes(e,false);
    if(e.elite&&S.online!=='guest'){const w=e.r*2;ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(e.x-w/2,e.y-e.r*1.6,w,4);ctx.fillStyle='#c58bff';ctx.fillRect(e.x-w/2,e.y-e.r*1.6,w*Math.max(0,e.hp/e.max),4)}}
  for(const p of S.players)if(p.down&&S.players.length>1){
    ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.beginPath();ctx.arc(p.x,p.y,26,0,TAU);ctx.stroke();
    if(p.rev>0){const o=S.players.find(q=>q!==p);ctx.strokeStyle=PCOL[o.slot].main;ctx.beginPath();ctx.arc(p.x,p.y,26,-Math.PI/2,-Math.PI/2+TAU*p.rev/2.5);ctx.stroke()}}
  hud(cx,cy);
}
function hud(cx,cy){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  const sx=x=>(x-cx)*zoom+W/2,sy=y=>(y-cy)*zoom+H/2,m=12;
  ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.font=`800 13px ${FONT}`;
  for(const t of S.texts){ctx.globalAlpha=clamp((0.7-t.t)*4,0,1);txt(String(t.v),sx(t.x),sy(t.y)-t.t*40,t.c===-2?'#8dffa8':t.c>=0?PCOL[t.c].light:'#f2fbff')}
  ctx.globalAlpha=1;
  if(S.mode==='title')return;
  if(S.players.length>1)for(const p of S.players){ctx.font=`800 13px ${FONT}`;txt(p.down?`P${p.slot+1} down`:`P${p.slot+1}`,sx(p.x),sy(p.y-44),PCOL[p.slot].main)}
  ctx.fillStyle='rgba(0,0,0,0.5)';rr(m,m,W-2*m,10,5);ctx.fill();
  const xf=clamp(S.xp/S.next,0,1);if(xf>0){ctx.fillStyle='#7dffb0';rr(m,m,Math.max(10,(W-2*m)*xf),10,5);ctx.fill()}
  ctx.font=`800 14px ${FONT}`;ctx.textAlign='left';txt(`Level ${S.lv}`,m,44,'#eef3e6');
  ctx.textAlign='right';txt(`${S.kills} slain`,W-m,44,'#eef3e6');
  ctx.textAlign='center';ctx.font=`700 30px ${DISP}`;txt(fmt(S.t),W/2,52,'#f6efdc');
  ctx.font=`600 13px ${FONT}`;txt('Dawn at 12:00',W/2,70,'#a9bfb3');
  const boss=S.foes.find(e=>e.boss);
  if(boss){const bw=Math.min(440,W-40),bx=(W-bw)/2;ctx.font=`700 16px ${DISP}`;txt('The Wick-Eater',W/2,94,'#ffd9e6');
    ctx.fillStyle='rgba(0,0,0,0.6)';rr(bx,100,bw,10,5);ctx.fill();ctx.fillStyle='#d9628f';rr(bx,100,Math.max(10,bw*boss.hp/boss.max),10,5);ctx.fill()}
  const n=S.players.length,pw=Math.min(236,(W-3*m)/2),ph=70;
  S.players.forEach((p,i)=>{
    const x=i===0?m:W-m-pw,y=H-m-ph,C=PCOL[p.slot],bw=pw-20;
    ctx.fillStyle='rgba(5,14,11,0.84)';rr(x,y,pw,ph,12);ctx.fill();ctx.strokeStyle=C.dark;ctx.lineWidth=1.5;ctx.stroke();
    ctx.font=`800 13px ${FONT}`;ctx.textAlign='left';ctx.fillStyle=C.main;ctx.fillText(`P${p.slot+1} ${CLASSES[p.cls].name}`,x+10,y+19);
    ctx.textAlign='right';ctx.fillStyle='#eef3e6';ctx.fillText(p.down?'Down':`${Math.ceil(p.hp)} / ${p.max}`,x+pw-10,y+19);
    ctx.fillStyle='rgba(255,255,255,0.1)';rr(x+10,y+26,bw,9,4.5);ctx.fill();
    const f=p.hp/p.max;if(f>0){ctx.fillStyle=f<0.3&&((S.t*4)|0)%2?'#ff4d6a':C.main;rr(x+10,y+26,Math.max(9,bw*f),9,4.5);ctx.fill()}
    if(p.down){ctx.textAlign='left';ctx.fillStyle='#eef3e6';ctx.fillText(n>1?'Stand beside them to revive':'Fallen',x+10,y+58);return}
    const ids=Object.keys(p.w);if(S.team.tether)ids.push('tether');if(p.w.summon)ids.push('#moss');
    const cw=Math.min(52,(bw-(ids.length-1)*5)/Math.max(4,ids.length));
    ctx.textAlign='center';ctx.font=`700 13px ${FONT}`;
    ids.forEach((id,j)=>{const qx=x+10+j*(cw+5),qy=y+42;
      if(id==='#moss'){ctx.fillStyle='rgba(125,255,176,0.16)';rr(qx,qy,cw,20,6);ctx.fill();
        ctx.fillStyle='#bdf7c8';ctx.fillText(cw>=40?`${p.mc||0}/${mossCap(p)}`:String(p.mc||0),qx+cw/2,qy+15);return}
      const lv=id==='tether'?S.team.tether:p.w[id].lv;
      ctx.fillStyle=id==='tether'?'rgba(194,241,255,0.14)':'rgba(255,255,255,0.08)';rr(qx,qy,cw,20,6);ctx.fill();
      ctx.fillStyle='#eef3e6';ctx.fillText((cw>=40?WEAP[id].ab+' ':WEAP[id].ab[0])+lv,qx+cw/2,qy+15)});
  });
  if(S.banner){const t=S.banner.t,a=t<0.3?t/0.3:t>2.5?(3-t)/0.5:1;ctx.globalAlpha=clamp(a,0,1);ctx.textAlign='center';
    ctx.font=`700 ${W<520?22:30}px ${DISP}`;txt(S.banner.txt,W/2,Math.max(130,H*0.27),'#f6efdc');ctx.globalAlpha=1}
  for(const id in touch){const t=touch[id];ctx.strokeStyle='rgba(255,255,255,0.3)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.ox,t.oy,48,0,TAU);ctx.stroke();
    ctx.fillStyle=PCOL[t.slot].main;ctx.globalAlpha=0.6;ctx.beginPath();ctx.arc(t.ox+t.mx*48,t.oy+t.my*48,20,0,TAU);ctx.fill();ctx.globalAlpha=1}
}

/* ---------- online co-op ----------
   The host's page runs the game. Through the page's shared room it publishes a compact snapshot
   in its presence about 15 times a second; the friend's page draws that snapshot and reports
   back its own hero's position, its level-up pick and pause or replay requests. */
let NET=null,ROOM=null,netState='checking',netNote='',busy=false,listKey='';
/* online protocol version: raise it whenever the snapshot or the messages change, so two
   players on different versions are told to reload instead of joining a broken game */
const PROTO=2;
/* the standalone desktop app (its own online play, not claude.ai's) */
const SA=!!window.lfDesktop;
const netMismatch=()=>!!(NET&&NET.peer&&NET.peer.pv!==PROTO);
const MISMATCH='Your friend has a different version of Lanternfall. Both of you reload the page, or close and reopen the app, to get the newest one.';
const NQ={fx:[],tx:[],dd:[]};
const KIND=['shade','moth','brute','spitter','boss'],KIX={shade:0,moth:1,brute:2,spitter:3,boss:4};
const WCODE={cleave:'c',bolt:'b',volley:'v',orbit:'o',nova:'n',chain:'k',summon:'s'},WDEC={c:'cleave',b:'bolt',v:'volley',o:'orbit',n:'nova',k:'chain',s:'summon'};
const CODEC='ABCDEFGHJKLMNPQRSTUVWXYZ';
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',B64I={};for(let i=0;i<64;i++)B64I[B64[i]]=i;
const e1=n=>B64[clamp(n|0,0,63)];
const e2=n=>{n=clamp(Math.round(n),0,4095);return B64[n>>6]+B64[n&63]};
const e3=n=>{n=n&262143;return B64[n>>12]+B64[(n>>6)&63]+B64[n&63]};
const r1=(s,i)=>B64I[s[i]]|0;
const r2=(s,i)=>(B64I[s[i]]|0)*64+(B64I[s[i+1]]|0);
const r3=(s,i)=>(B64I[s[i]]|0)*4096+(B64I[s[i+1]]|0)*64+(B64I[s[i+2]]|0);
const mySlot=()=>NET?(NET.role==='host'?0:1):0;
const isHost=()=>!!(NET&&NET.role==='host'&&S.online==='host');
function addFx(f){S.fx.push(f);if(isHost()){NQ.fx.push(f);if(NQ.fx.length>12)NQ.fx.shift()}}
function addText(t){if(S.texts.length>=70)return;S.texts.push(t);if(isHost()){NQ.tx.push(t);if(NQ.tx.length>20)NQ.tx.shift()}}
function netPres(patch){
  if(!NET)return;const n=NET;
  for(const k in patch){if(patch[k]===null)delete n.pres[k];else n.pres[k]=patch[k]}
  n.r.presence(patch).catch(()=>{if(patch.s)n.budget=Math.max(1600,n.budget-300)});
}
const optCode=o=>o.t==='h'?'h':`${o.t}.${o.id}.${o.lv}`;
function parseOpt(v){const [t,id,lv]=String(v).split('.');const l=clamp(Number(lv)|0,1,5);
  if(t==='w'&&WEAP[id])return {t,id,lv:l};if(t==='p'&&PAS[id])return {t,id,lv:l};
  if(t==='c'&&TAL[id])return {t,id,lv:clamp(Number(lv)|0,1,TAL[id].max)};return {t:'h'}}

/* ---------- desktop app ----------
   Installed from the Claude desktop app, the game gets its own window and icon, and like the
   page it always loads the newest published version. */
function drawIcon(){
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),R=56;
  g.beginPath();g.moveTo(R,0);g.arcTo(256,0,256,256,R);g.arcTo(256,256,0,256,R);g.arcTo(0,256,0,0,R);g.arcTo(0,0,256,0,R);g.closePath();
  const bg=g.createLinearGradient(0,0,256,256);bg.addColorStop(0,'#1a3a30');bg.addColorStop(1,'#06110d');g.fillStyle=bg;g.fill();
  g.save();g.clip();
  const gl=g.createRadialGradient(128,132,6,128,132,128);gl.addColorStop(0,'rgba(255,220,160,0.9)');gl.addColorStop(0.3,'rgba(255,170,90,0.4)');gl.addColorStop(1,'rgba(255,170,90,0)');
  g.fillStyle=gl;g.fillRect(0,0,256,256);
  for(const [x,y] of [[40,206],[214,196]]){g.fillStyle='rgba(10,4,16,0.85)';g.beginPath();g.ellipse(x,y,26,22,0,0,TAU);g.fill();
    g.fillStyle='#c8ffe6';for(const s of [-1,1]){g.beginPath();g.arc(x+s*9,y-4,3.6,0,TAU);g.fill()}}
  const ink='#24180f';
  g.strokeStyle=ink;g.lineWidth=10;g.lineCap='round';g.beginPath();g.arc(128,66,22,Math.PI*1.05,Math.PI*1.95);g.stroke();
  g.fillStyle=ink;g.beginPath();g.moveTo(86,98);g.lineTo(170,98);g.lineTo(154,72);g.lineTo(102,72);g.closePath();g.fill();
  g.fillStyle='#fff0c8';g.beginPath();g.moveTo(98,98);g.lineTo(158,98);g.lineTo(162,170);g.lineTo(94,170);g.closePath();g.fill();
  g.fillStyle='#ffb347';g.beginPath();g.moveTo(128,108);g.bezierCurveTo(146,130,146,156,128,160);g.bezierCurveTo(110,156,110,130,128,108);g.fill();
  g.fillStyle='#fff8e0';g.beginPath();g.ellipse(128,146,7,11,0,0,TAU);g.fill();
  g.strokeStyle=ink;g.lineWidth=7;g.beginPath();g.moveTo(98,98);g.lineTo(94,170);g.moveTo(158,98);g.lineTo(162,170);g.stroke();
  g.fillStyle=ink;g.fillRect(82,168,92,16);
  g.restore();
  return c.toDataURL('image/png');
}
/* the standalone app: show its version, and a restart button once an update has downloaded */
function initStandalone(){
  const D=window.lfDesktop;if(!D)return;
  const box=$('#appBox'),b=$('#bApp'),msg=$('#appMsg');
  b.hidden=true;b.addEventListener('click',()=>D.restart());
  try{D.getVersion().then(v=>{if(!b.hidden)return;box.hidden=false;msg.textContent=`Version ${v}. New versions download on their own.`}).catch(()=>{})}catch(e){}
  try{D.onUpdate(s=>{if(!s)return;box.hidden=false;
    if(s.type==='ready'){b.hidden=false;b.textContent='Restart to update';msg.textContent=`Version ${s.version} is ready. It installs when you restart or close the game.`}
    else if(s.type==='available'&&b.hidden)msg.textContent=`Downloading version ${s.version}.`})}catch(e){}
}
async function initDesktop(){
  if(SA){initStandalone();return}
  try{
    for(let i=0;i<20&&!(window.claude&&window.claude.use);i++)await new Promise(r=>setTimeout(r,200));
    if(!(window.claude&&window.claude.use))return;
    const d=await window.claude.use('desktop');if(!d)return;
    if(d.window||d.fs){
      d.app.dock.setIcon(drawIcon()).catch(()=>{});
      const want={width:1280,height:820,minWidth:720,minHeight:540,backgroundColor:'#0b1c17'},key=JSON.stringify(want);
      let done=true;try{done=localStorage.getItem('lanternfall-window')===key;if(!done)localStorage.setItem('lanternfall-window',key)}catch(e){}
      if(!done)d.window.setOptions(want).catch(()=>{});
      return;
    }
    if(!d.install)return;
    const box=$('#appBox'),b=$('#bApp'),msg=$('#appMsg');
    const offer=st=>{
      box.hidden=!(st==='available'||st==='installed');b.hidden=false;
      if(st==='available'){b.textContent='Install as app';b.dataset.m='request';msg.textContent='Gives Lanternfall its own window and icon on this computer. It updates itself whenever a new version comes out.'}
      else if(st==='installed'){msg.textContent='Lanternfall is installed on this computer.';if(d.install.open){b.textContent='Open the app';b.dataset.m='open'}else b.hidden=true}
    };
    b.addEventListener('click',()=>{const m=b.dataset.m;if(!m||!d.install[m])return;
      d.install[m]().then(r=>{if(r==='installed')offer('installed');else if(r==='failed'||r==='unavailable')msg.textContent='That did not work. You can also install it from this page\'s menu in the Claude desktop app.'}).catch(()=>{})});
    offer(await d.install.state());
  }catch(e){}
}

async function initNet(){
  try{
    const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if(local&&!window.claude)await new Promise(res=>{const s=document.createElement('script');s.src='netmock.js';s.onload=s.onerror=res;document.head.appendChild(s)});
    for(let i=0;i<20&&!(window.claude&&window.claude.use);i++)await new Promise(r=>setTimeout(r,200));
    if(!(window.claude&&window.claude.use)){netState='off';updateOnlineUI();return}
    const r=await window.claude.use('room');
    if(!r){netState='off';updateOnlineUI();return}
    ROOM=r;netState='on';updateOnlineUI();
    setInterval(listGames,1000);
  }catch(e){netState='off';updateOnlineUI()}
}
function updateOnlineUI(){
  const idle=!NET,on=netState==='on';
  $('#oIdle').hidden=!idle;$('#oLive').hidden=idle;
  $('#oHost').disabled=$('#oJoinB').disabled=$('#oCode').disabled=!on;
  if(NET)$('#oCodeT').textContent=(NET.role==='host'?'Hosting game ':'Joined game ')+NET.code;
  $('#oMsg').textContent=netNote||(NET?(NET.role==='host'?`Your friend opens ${SA?'Lanternfall':'this page'} and joins with code ${NET.code}. Each of you plays with your own keyboard.`:NET.peer?'Connected. Pick a hero and ready up.':`Looking for game ${NET.code}.`):
    on?(SA?'Your friend opens Lanternfall on their computer. One of you hosts, the other joins with the code.':'Your friend opens this same page from its claude.ai link. One of you hosts, the other joins with the code.'):
    netState==='checking'?'Checking for online play.':SA?'Online play is not available right now.':'Online play needs this page opened from its claude.ai link, signed in, with your friend invited to it.');
  if(!idle||!on){$('#oList').innerHTML='';listKey=''}
}
function listGames(){
  if(!ROOM||NET||S.mode!=='title')return;
  const ads=[];
  for(const p of ROOM.peers()){if(p.sameTab)continue;const a=p.presence&&p.presence.ad;if(a&&a.v===PROTO&&typeof a.c==='string'&&/^[A-Z]{4}$/.test(a.c)&&!a.f&&!ads.includes(a.c))ads.push(a.c)}
  const key=ads.join(',');if(key===listKey)return;listKey=key;
  $('#oList').innerHTML=ads.slice(0,6).map(c=>`<button class="ghost" data-code="${c}">Join game ${c}</button>`).join('');
}
async function openRoom(code){try{return await ROOM.join('lf-'+code.toLowerCase())}catch(e){return ROOM}}
async function hostOnline(){
  if(!ROOM||NET||busy)return;busy=true;netNote='';
  let code='';for(let i=0;i<4;i++)code+=CODEC[Math.random()*CODEC.length|0];
  const r=await openRoom(code);busy=false;
  NET={role:'host',code,r,pres:{},peer:null,seen:0,q:0,acc:0,budget:3800,count:0,pz:null,ag:null,ov:null,lk:'',lost:false};
  L.slots[0]={j:true,c:L.slots[0].c,r:false};L.slots[1]={j:false,c:L.slots[1].c,r:false};L.count=0;
  netPres({g:code,role:'host',pv:PROTO,cls:L.slots[0].c,rdy:false,st:'lobby'});
  ROOM.presence({ad:{c:code,f:0,v:PROTO}}).catch(()=>{});
  renderLobby();
}
async function joinOnline(raw){
  if(!ROOM||NET||busy)return;
  const code=String(raw||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  if(code.length!==4){netNote='A game code is 4 letters.';updateOnlineUI();return}
  busy=true;netNote='';
  const r=await openRoom(code);busy=false;
  const t=performance.now();
  NET={role:'guest',code,r,pres:{},peer:null,seen:t,acc:0,lastQ:null,rd:null,pz:0,ag:0,gsel:0,picked:-1,lk:'',lvk:'',hv:null,ov:null};
  L.slots[1]={j:true,c:L.slots[1].c,r:false};L.slots[0]={j:false,c:L.slots[0].c,r:false};L.count=0;
  netPres({g:code,role:'guest',pv:PROTO,cls:L.slots[1].c,rdy:false,pz:0,ag:0,vw:[Math.round(W/zoom),Math.round(H/zoom)]});
  renderLobby();
}
function leaveOnline(msg){
  const n=NET;NET=null;netNote=msg||'';
  if(n){
    if(n.r!==ROOM)n.r.leave().catch(()=>{});
    else ROOM.presence({g:null,role:null,cls:null,rdy:null,st:null,s:null,pos:null,pk:null,pz:null,ag:null,vw:null}).catch(()=>{});
    ROOM.presence({ad:null}).catch(()=>{});
  }
  L.slots=[{j:false,c:L.slots[0].c,r:false},{j:false,c:L.slots[1].c,r:false}];L.count=0;
  newDemo();renderLobby();sync();
}
function findPeer(role){for(const p of NET.r.peers()){if(p.sameTab)continue;const q=p.presence;if(q&&q.g===NET.code&&q.role===role)return q}return null}
function renderNetLobby(){
  updateOnlineUI();
  const me=mySlot(),o=NET.peer;
  $('#slots').innerHTML=[0,1].map(i=>{
    if(i===me)return slotHTML(L.slots[i],i,{lr:'A/D or arrows',ok:'Space or Enter'},`You, player ${i+1}`);
    if(!o)return `<div class="slot p${i+1} empty" data-s="${i}"><div class="who">Player ${i+1}</div><p class="bl">${NET.role==='host'?`Waiting for your friend to join with code <b>${NET.code}</b>.`:'Waiting for the host.'}</p></div>`;
    const c=clamp(Number(o.cls)|0,0,CLASSES.length-1),C=CLASSES[c],r=o.rdy===true;
    return `<div class="slot p${i+1}${r?' ready':''}" data-s="${i}"><canvas class="por" width="168" height="168" data-c="${c}"></canvas><div class="info"><div class="who">Your friend, player ${i+1}</div><div class="pick"><b>${C.name}</b></div><p class="bl">${C.blurb}</p>${statsHTML(C)}<p class="rs">${r?'Ready':'Picking a hero'}</p></div></div>`;
  }).join('');
  document.querySelectorAll('#slots .por').forEach(c=>{const s=+c.closest('.slot').dataset.s;drawPortrait(c,s===me?L.slots[s].c:+c.dataset.c,s)});
  status();
}
function netLobbyAct(s,a){
  const me=mySlot();if(s!==me)return;const sl=L.slots[me];
  if(a==='leave'){leaveOnline();return}
  if(a==='prev'||a==='next'){sl.c=(sl.c+(a==='next'?1:CLASSES.length-1))%CLASSES.length;sl.r=false}
  else if(a==='ready'||a==='join')sl.r=!sl.r;
  netPres({cls:sl.c,rdy:sl.r});renderLobby();
}
function netTick(dt){if(NET.role==='host')hostTick(dt);else guestTick(dt)}

/* host side */
function hostTick(dt){
  const g=findPeer('guest'),now=performance.now(),had=!!NET.peer;
  if(g){NET.seen=now;NET.peer=g;if(NET.lost){NET.lost=NET.lostP=false;sync()}if(Array.isArray(g.vw)&&g.vw.length===2)NET.ov=[clamp(+g.vw[0]||600,300,3000),clamp(+g.vw[1]||600,300,3000)]}
  else if(now-NET.seen>2000)NET.peer=null;
  if(!!NET.peer!==had)ROOM.presence({ad:{c:NET.code,f:NET.peer?1:0,v:PROTO}}).catch(()=>{});
  if(!S.online){
    if(S.mode!=='title')return;
    const p=NET.peer,key=p?`${p.cls}|${p.rdy}|${p.pv}`:'-';if(key!==NET.lk){NET.lk=key;renderLobby()}
    if(L.slots[0].r&&p&&p.rdy===true&&!netMismatch()){if(!NET.count)NET.count=1.6;NET.count-=dt;status();if(NET.count<=0)startOnline()}
    else if(NET.count){NET.count=0;status()}
    return;
  }
  const p=NET.peer;
  if(!p){
    NET.pz=null;NET.ag=null;
    if(S.mode==='level'&&S.choices){const ci=S.players.findIndex(q=>q.slot===1),c=S.choices[ci];if(c&&!c.done)choose(ci,0)}
    if(!NET.lost&&S.mode!=='over'&&S.mode!=='win'){NET.lost=true;sync()}
    if(NET.lost&&!NET.lostP&&S.mode==='play'){NET.lostP=true;setPause(true)}
  }
  else{
    if(p.pk&&p.pk.r===S.pr&&S.mode==='level'&&S.choices){const ci=S.players.findIndex(q=>q.slot===1),c=S.choices[ci],i=Number(p.pk.i)|0;if(c&&!c.done&&i>=0&&i<c.opts.length)choose(ci,i)}
    if(NET.pz===null)NET.pz=p.pz;else if(p.pz!==NET.pz){NET.pz=p.pz;if(S.mode==='play')setPause(true);else if(S.mode==='pause')setPause(false)}
    if(NET.ag===null)NET.ag=p.ag;else if(p.ag!==NET.ag){NET.ag=p.ag;if(S.mode==='over'||S.mode==='win')again()}
  }
  NET.acc+=dt;if(NET.acc>=1/15){NET.acc=0;sendSnap()}
}
function startOnline(){
  const p=NET.peer;if(!p)return;
  const gc=clamp(Number(p.cls)|0,0,CLASSES.length-1);
  NET.count=0;NET.pz=null;NET.ag=null;NET.lost=NET.lostP=false;NQ.fx.length=NQ.tx.length=NQ.dd.length=0;
  newGame([{slot:0,c:L.slots[0].c},{slot:1,c:gc}]);S.online='host';
  L.slots[0].r=false;netPres({rdy:false,st:'game'});
  sync();
}
function sendSnap(){
  const cx=Math.round(S.cam.x),cy=Math.round(S.cam.y),ov=NET.ov||[W/zoom,H/zoom],hw=ov[0]/2+90,hh=ov[1]/2+90;
  const X=v=>e2(v-cx+2048),Y=v=>e2(v-cy+2048),inb=o=>Math.abs(o.x-cx)<hw&&Math.abs(o.y-cy)<hh,rx=v=>Math.round(v-cx),ry=v=>Math.round(v-cy);
  const boss=S.foes.find(e=>e.boss&&!e.dead);
  const s={q:++NET.q,rd:S.rd,m:S.mode,t:Math.round(S.t*10),c:[cx,cy],hv:[Math.round(W/zoom),Math.round(H/zoom)],
    x:[Math.floor(S.xp),S.next,S.lv,S.kills,S.lv-S.pend+1],tt:S.team.tether,sh:Math.round(S.shake),
    bs:boss?Math.round(clamp(boss.hp/boss.max,0,1)*1000):-1,bn:S.banner?[S.banner.txt,Math.round(S.banner.t*10)]:0,
    p:S.players.map(p=>[p.slot,p.cls,Math.round(p.x),Math.round(p.y),p.face,Math.round((p.walk%0.5712)*1000),Math.ceil(p.hp),p.max,p.down?1:0,
      Math.round(p.rev*100),p.inv>0?1:0,Object.entries(p.w).map(([id,w])=>WCODE[id]+w.lv).join(''),p.pas.reach||0,p.kills,Math.round(p.dmg),
      Math.round(pSpeed(p)),Object.entries(p.tal).map(([id,l])=>B64[TKEYS.indexOf(id)]+e1(l)).join(''),p.mc||0]),
    e:NQ.fx.map(f=>f.k==='arc'?[0,rx(f.x),ry(f.y),Math.round(f.a*100),Math.round(f.r),Math.round(f.h*100),f.b?1:0,f.c]:
      f.k==='ring'?[1,rx(f.x),ry(f.y),Math.round(f.r),f.c]:[2,f.c].concat(...f.pts.map(([x,y])=>[rx(x),ry(y)]))),
    tx:NQ.tx.map(t=>X(t.x)+Y(t.y)+e2(typeof t.v==='number'?t.v:30)+e1(t.c>=0?t.c:t.c===-2?3:2)).join(''),
    d:NQ.dd.map(([k,x,y])=>e1(k)+X(x)+Y(y)).join('')};
  if(S.mode==='level'&&S.choices){s.pr=S.pr;s.ch=S.choices.map(c=>[c.opts.map(optCode),c.done?1:0])}
  NQ.fx.length=NQ.tx.length=NQ.dd.length=0;
  const dist=o=>(o.x-cx)*(o.x-cx)+(o.y-cy)*(o.y-cy);
  const foes=S.foes.filter(e=>!e.dead&&inb(e)).sort((a,b)=>dist(a)-dist(b));
  const gems=S.gems.filter(inb).sort((a,b)=>dist(a)-dist(b));
  const shots=S.shots.filter(inb);
  let budget=NET.budget-JSON.stringify({...NET.pres,s:{...s,mn:'',f:'',g:'',o:''}}).length;
  let mn='';const mMax=budget*0.3;
  for(const m of S.minions){if(!inb(m))continue;if(mn.length+8>mMax)break;mn+=e3(m.id)+e1(m.o|(m.fl>0?2:0)|(m.lg>0?4:0)|(m.face<0?8:0))+X(m.x)+Y(m.y)}
  budget-=mn.length;s.mn=mn;
  let f='',g='',o='';const fMax=budget*0.68;
  for(const e of foes){if(f.length+8>fMax)break;f+=e3(e.id)+e1(KIX[e.k]|(e.elite?8:0)|(e.fl>0?16:0))+X(e.x)+Y(e.y)}
  budget-=f.length;const gMax=budget*0.55;
  for(const q of gems){if(g.length+5>gMax)break;g+=e1(q.k==='heart'?3:q.v>=20?2:q.v>=5?1:0)+X(q.x)+Y(q.y)}
  budget-=g.length;
  for(const q of shots){if(o.length+6>budget)break;const a=Math.round(Math.atan2(q.vy,q.vx)/TAU*128)&127;o+=e2((q.k==='bolt'?0:q.k==='thorn'?1:2)+(q.c===1?4:0)+a*8)+X(q.x)+Y(q.y)}
  s.f=f;s.g=g;s.o=o;
  netPres({s});
}

/* friend side */
function guestTick(dt){
  const h=findPeer('host'),now=performance.now();
  if(h){NET.seen=now;NET.peer=h}
  else{
    if(now-NET.seen>(SA?15000:6000)){leaveOnline(NET.peer?'The host left the game.':SA?`Could not reach game ${NET.code}. Check the code and that you are both online. Some school or work networks block direct connections between players.`:`No game found with code ${NET.code}.`);return}
    if(S.online&&S.mode==='play'&&now-NET.seen>1500)S.banner={txt:'Waiting for the host',t:0};
  }
  const hp=NET.peer;
  if(hp){
    if(hp.st==='game'&&hp.s&&typeof hp.s==='object'&&hp.pv===PROTO){
      if(!S.online)enterGuestGame();
      if(hp.s.q!==NET.lastQ){NET.lastQ=hp.s.q;NET.snapAt=now;try{applySnap(hp.s)}catch(e){}}
      else if(now-(NET.snapAt||now)>1500&&S.mode==='play')S.banner={txt:'Waiting for the host',t:0};
    }else if(S.online){newDemo();L.slots[1].r=false;netPres({rdy:false});renderLobby();sync()}
    else if(S.mode==='title'){const key=`${hp.cls}|${hp.rdy}|${hp.pv}`;if(key!==NET.lk){NET.lk=key;renderLobby()}}
  }
  NET.acc+=dt;
  if(NET.acc>=1/30){NET.acc=0;const patch={},vw=[Math.round(W/zoom),Math.round(H/zoom)];
    if(String(vw)!==String(NET.pres.vw))patch.vw=vw;
    const me=S.online&&S.players.find(p=>p.slot===1);
    if(me){const pos=[Math.round(me.x),Math.round(me.y),me.face,Math.round((me.walk%0.5712)*1000),Math.round(me.fx*100),Math.round(me.fy*100)];if(String(pos)!==String(NET.pres.pos))patch.pos=pos}
    if(Object.keys(patch).length)netPres(patch)}
}
function enterGuestGame(){
  S=fresh();S.online='guest';S.mode='play';S.players=[];S.next=1;S.lvT=1;
  NET.lastQ=null;NET.rd=null;NET.gsel=0;NET.picked=-1;NET.lvk='';L.slots[1].r=false;netPres({rdy:false,pk:null});
  for(const k in touch)delete touch[k];sync();
}
function applySnap(s){
  const now=performance.now(),c=Array.isArray(s.c)?s.c.map(Number):[0,0],cx=c[0]||0,cy=c[1]||0,prev=S.mode;
  const isNew=s.rd!==NET.rd;NET.rd=s.rd;
  if(isNew){S.players=[];S.foes=[];S.minions=[];S.fx=[];S.texts=[];S.parts=[];S.cam.x=cx;S.cam.y=cy;S.t=0;S.xp=0;S.lv=1;NET.picked=-1}
  S.mode=['play','level','pause','over','win'].includes(s.m)?s.m:'play';
  const ht=(Number(s.t)||0)/10;if(Math.abs(S.t-ht)>0.4)S.t=ht;
  const x=Array.isArray(s.x)?s.x.map(v=>Number(v)||0):[0,1,1,0,1];
  if(!isNew&&(x[0]>S.xp||x[2]>S.lv))sfx('gem');
  S.xp=x[0];S.next=Math.max(1,x[1]);S.lv=x[2];S.kills=x[3];S.lvT=x[4];
  S.team.tether=clamp(Number(s.tt)|0,0,5);S.shake=Math.max(S.shake,Number(s.sh)||0);
  if(Array.isArray(s.bn)&&typeof s.bn[0]==='string'){if(!S.banner||S.banner.txt!==s.bn[0]){S.banner={txt:s.bn[0].slice(0,80),t:(Number(s.bn[1])||0)/10};if(/rises/.test(s.bn[0]))sfx('boss')}}
  else S.banner=null;
  if(Array.isArray(s.hv)&&s.hv.length===2)NET.ov=[clamp(+s.hv[0]||600,300,3000),clamp(+s.hv[1]||600,300,3000)];
  const ps=[];
  for(const a of (Array.isArray(s.p)?s.p.slice(0,2):[])){
    if(!Array.isArray(a))continue;
    const slot=a[0]===1?1:0,cls=clamp(Number(a[1])|0,0,CLASSES.length-1);let p=S.players.find(q=>q.slot===slot);
    if(!p){p=mkP(slot,cls,Number(a[2])||0);p.y=Number(a[3])||0}
    p.cls=cls;p.tx=Number(a[2])||0;p.ty=Number(a[3])||0;
    const hp=Number(a[6])||0;if(slot===1&&!isNew&&hp<p.hp-0.5){sfx('ouch');S.shake=Math.max(S.shake,5)}
    p.hp=hp;p.max=Math.max(1,Number(a[7])||1);p.down=a[8]===1;p.rev=(Number(a[9])||0)/100;p.inv=a[10]===1?0.1:0;
    p.w={};const wc=String(a[11]||'');for(let i=0;i+1<wc.length;i+=2){const id=WDEC[wc[i]];if(id)p.w[id]={lv:clamp(Number(wc[i+1])|0,1,5),cd:0}}
    p.pas={reach:clamp(Number(a[12])|0,0,5)};p.kills=Number(a[13])||0;p.dmg=Number(a[14])||0;p.spd=clamp(Number(a[15])||160,60,400);
    p.tal={};const tc=String(a[16]||'');for(let i=0;i+1<tc.length;i+=2){const id=TKEYS[B64I[tc[i]]];if(id)p.tal[id]=clamp(r1(tc,i+1),1,TAL[id].max)}
    p.mc=clamp(Number(a[17])|0,0,MOSS_CAP);
    if(slot!==1){p.face=a[4]<0?-1:1;p.walk=(Number(a[5])||0)/1000}
    ps.push(p);
  }
  S.players=ps.sort((a,b)=>a.slot-b.slot);
  const oldM=new Map();for(const m of S.minions)oldM.set(m.id,m);
  const msn=[],ms=typeof s.mn==='string'?s.mn:'';
  for(let i=0;i+8<=ms.length;i+=8){const id=r3(ms,i),fl=r1(ms,i+3),tx=r2(ms,i+4)-2048+cx,ty=r2(ms,i+6)-2048+cy;
    let m=oldM.get(id);if(!m)m={mn:1,id,o:fl&1,x:tx,y:ty,r:9,ph:(id*0.37%1)*TAU,fl:0,lg:0,face:1,tg:0};
    m.tx=tx;m.ty=ty;if(fl&2)m.fl=0.08;if((fl&4)&&m.lg<=0)m.lg=0.16;m.face=fl&8?-1:1;msn.push(m)}
  S.minions=msn;
  const old=new Map();for(const e of S.foes)old.set(e.id,e);
  const fs=[],f=typeof s.f==='string'?s.f:'';
  for(let i=0;i+8<=f.length;i+=8){
    const id=r3(f,i),fl=r1(f,i+3),k=KIND[fl&7]||'shade',tx=r2(f,i+4)-2048+cx,ty=r2(f,i+6)-2048+cy;
    let e=old.get(id);
    if(!e||e.k!==k)e={id,k,x:tx,y:ty,r:FOES[k].r,ph:(id*0.618%1)*TAU,fl:0,hp:1,max:1,elite:false,boss:k==='boss',vx:0,vy:0};
    e.tx=tx;e.ty=ty;e.elite=!!(fl&8);e.r=FOES[k].r*(e.elite?1.45:1);if(fl&16)e.fl=0.08;
    if(e.boss){e.hp=Math.max(0,Number(s.bs)||0);e.max=1000}
    fs.push(e);
  }
  S.foes=fs;
  const gs=[],g=typeof s.g==='string'?s.g:'';
  for(let i=0;i+5<=g.length;i+=5){const t=r1(g,i);gs.push({x:r2(g,i+1)-2048+cx,y:r2(g,i+3)-2048+cy,k:t===3?'heart':'xp',v:[1,5,20,0][t]||1})}
  S.gems=gs;
  const ss=[],o=typeof s.o==='string'?s.o:'';
  for(let i=0;i+6<=o.length;i+=6){const v=r2(o,i),kind=v&3,a=(v>>3)/128*TAU,sp=[480,560,170][kind]||480,sx=r2(o,i+2)-2048+cx,sy=r2(o,i+4)-2048+cy;
    ss.push({k:['bolt','thorn','spit'][kind]||'bolt',c:(v>>2)&1,sx,sy,x:sx,y:sy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,t0:now})}
  S.shots=ss;
  for(const a of (Array.isArray(s.e)?s.e.slice(0,16):[])){
    if(!Array.isArray(a))continue;const n=a.map(v=>Number(v)||0),cc=n[0]===2?n[1]:n[0]===1?n[4]:n[7];const col=cc===1?1:0;
    if(n[0]===0)S.fx.push({k:'arc',x:n[1]+cx,y:n[2]+cy,a:n[3]/100,r:n[4],h:n[5]/100,b:n[6]===1,c:col,t:0,life:0.22});
    else if(n[0]===1)S.fx.push({k:'ring',x:n[1]+cx,y:n[2]+cy,r:n[3],c:col,t:0,life:0.45});
    else if(n[0]===2){const pts=[];for(let j=2;j+1<n.length&&pts.length<20;j+=2)pts.push([n[j]+cx,n[j+1]+cy]);S.fx.push({k:'zap',pts,c:col,t:0,life:0.2})}
  }
  if(S.fx.length>40)S.fx.splice(0,S.fx.length-40);
  const t=typeof s.tx==='string'?s.tx:'';let hits=0;
  for(let i=0;i+7<=t.length;i+=7){const col=r1(t,i+6),v=r2(t,i+4);
    if(S.texts.length<70)S.texts.push({x:r2(t,i)-2048+cx,y:r2(t,i+2)-2048+cy,v:col===3?'+'+v:v,t:0,c:col===3?-2:col===2?-1:col});if(col!==3)hits++}
  if(hits)sfx('hit');
  const d=typeof s.d==='string'?s.d:'';
  for(let i=0;i+5<=d.length;i+=5){const k=KIND[r1(d,i)]||'shade',px=r2(d,i+1)-2048+cx,py=r2(d,i+3)-2048+cy;
    if(S.parts.length<380)for(let j=0;j<(k==='boss'?40:5);j++)S.parts.push({x:px,y:py,vx:rand(-120,120),vy:rand(-150,60),t:0,life:rand(0.3,0.6),c:PARTC[k],s:rand(2,4)})}
  if(S.mode==='level'&&Array.isArray(s.ch)){
    if(s.pr!==S.pr){S.pr=s.pr;NET.gsel=0}
    const my=S.players.findIndex(p=>p.slot===1);
    S.choices=s.ch.slice(0,2).map((c,ci)=>({opts:(Array.isArray(c)&&Array.isArray(c[0])?c[0]:[]).slice(0,3).map(parseOpt),sel:ci===my?NET.gsel:0,done:(Array.isArray(c)&&c[1]===1)||(ci===my&&NET.picked===S.pr)}));
    const key=JSON.stringify(s.ch)+'|'+NET.gsel+'|'+NET.picked+'|'+S.pr;
    if(key!==NET.lvk||prev!=='level'){NET.lvk=key;renderLevel()}
  }
  if(S.mode!==prev){if(S.mode==='level')sfx('level');if(S.mode==='over'||S.mode==='win'){renderEnd();sfx(S.mode==='win'?'level':'down')}sync()}
}
function guestPick(ci,i){
  const c=S.choices&&S.choices[ci];if(!c||c.done||!isMine(ci)||!c.opts[i])return;
  NET.picked=S.pr;NET.gsel=i;c.done=true;netPres({pk:{r:S.pr,i}});sfx('gem');renderLevel();
}
function guestSim(dt){
  const now=performance.now(),me=S.players.find(p=>p.slot===1),other=S.players.find(p=>p.slot!==1);
  if(S.mode==='play'){
    S.t+=dt;
    if(me){me.inv-=dt;if(!me.down){const [mx,my]=readMove(1),m=Math.hypot(mx,my);
      if(m>0.05){const sp=me.spd||160;me.x+=mx*sp*dt;me.y+=my*sp*dt;me.fx=mx/m;me.fy=my/m;if(Math.abs(mx)>0.15)me.face=mx>0?1:-1;me.walk+=dt*m}}}
    if(me&&other)leash(W/zoom,H/zoom);
    decay(dt);
  }
  const k=Math.min(1,dt*14);if(other&&other.tx!==undefined){other.x+=(other.tx-other.x)*k;other.y+=(other.ty-other.y)*k}
  const kf=Math.min(1,dt*12);for(const e of S.foes){e.x+=(e.tx-e.x)*kf;e.y+=(e.ty-e.y)*kf;e.fl-=dt}
  for(const m of S.minions){m.x+=(m.tx-m.x)*kf;m.y+=(m.ty-m.y)*kf;m.fl-=dt;m.lg-=dt}
  for(const q of S.shots){const a=(now-q.t0)/1000;q.x=q.sx+q.vx*a;q.y=q.sy+q.vy*a}
  if(S.players.length)camFollow(dt);
}
$('#oHost').addEventListener('click',e=>{audioOn();hostOnline();e.currentTarget.blur()});
$('#oJoin').addEventListener('submit',e=>{e.preventDefault();audioOn();joinOnline($('#oCode').value);$('#oCode').blur()});
$('#oList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audioOn();joinOnline(b.dataset.code)});
$('#oLeave').addEventListener('click',e=>{leaveOnline();e.currentTarget.blur()});

/* ---------- loop and boot ---------- */
let last=0;
function frame(now){
  const dt=Math.min(0.05,Math.max(0,(now-last)/1000));last=now;
  pollPads();
  if(S.demo&&S.t>150&&S.mode==='title')newDemo();
  if(S.online==='guest')guestSim(dt);
  else if(S.mode==='play'||S.mode==='title'){if(dt>0.025){step(dt/2);if(S.mode==='play'||S.mode==='title')step(dt/2)}else step(dt)}
  if(S.mode==='title'&&L.count>0){L.count-=dt;status();if(L.count<=0)startGame()}
  if(NET)netTick(dt);
  render();
  requestAnimationFrame(frame);
}
function start(data){
  try{if(data&&data.S&&Array.isArray(data.S.players)&&data.S.players.length&&!data.S.online){S=data.S;if(!Array.isArray(S.minions))S.minions=[];S.mid=S.mid||1;for(const p of S.players){p.tal=p.tal||{};p.mc=p.mc||0}if(data.L&&data.L.slots)L=data.L;L.count=0;if(S.mode==='play')S.mode='pause';if(S.mode==='level'&&!S.choices)S.mode='play'}}catch(e){S=null}
  if(!S)newDemo();
  renderLobby();if(S.mode==='level')renderLevel();if(S.mode==='over'||S.mode==='win')renderEnd();sync();
  requestAnimationFrame(t=>{last=t;frame(t)});
  initNet();initDesktop();
}
if(window.claude&&window.claude.hot&&window.claude.hot.snapshot)window.claude.hot.snapshot(()=>({S,L}));
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(start);else start(window.claude&&window.claude.hot?window.claude.hot.data:{});
}
