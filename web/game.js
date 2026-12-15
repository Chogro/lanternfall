(()=>{'use strict';
/* ===== 01-data.js ===== */
/* Lanternfall: an original co-op survivors-style game. Everything is drawn in code.
   Source files in src/ are joined into game.js by build.js (node build.js). */
const $=s=>document.querySelector(s);
const TAU=Math.PI*2,SC=2,MAXP=4;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const rand=(a,b)=>a+Math.random()*(b-a);
const d2=(ax,ay,bx,by)=>(ax-bx)*(ax-bx)+(ay-by)*(ay-by);
const angDiff=(a,b)=>{let d=(a-b)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d};
const fmt=t=>{t=Math.max(0,Math.floor(t));return String(t/60|0).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct=v=>Math.round(v*100)+'%';
const FONT='Nunito,system-ui,sans-serif',DISP='Grenze,Georgia,serif';
/* seeded random, so every computer builds the same shop and the same items from a seed */
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pickW=(r,list,wf)=>{let s=0;for(const x of list)s+=wf(x);let v=r()*s;for(const x of list){if((v-=wf(x))<0)return x}return list[list.length-1]};

/* ---------- players and elements ---------- */
const PCOL=[
  {main:'#ff6b57',dark:'#a8382c',light:'#ffc0b3',glow:'rgba(255,120,95,0.9)'},
  {main:'#4fd6ff',dark:'#1c78a0',light:'#c2f1ff',glow:'rgba(90,215,255,0.9)'},
  {main:'#ffd25a',dark:'#a8821c',light:'#fff0b8',glow:'rgba(255,215,100,0.9)'},
  {main:'#c08cff',dark:'#6a3fb0',light:'#ead6ff',glow:'rgba(190,140,255,0.9)'}];
const EF=1,EC=2,ES=4,EP=8;
const ELS=[EF,EC,ES,EP],ELN={1:'Fire',2:'Cold',4:'Lightning',8:'Poison'},ELC={1:'#ff9a4d',2:'#9fe8ff',4:'#fff27a',8:'#a6e65e'};
const elName=m=>ELS.filter(b=>m&b).map(b=>ELN[b]).join(' and ')||'Physical';
const RAR=[{n:'Common',c:'#d5dccf',m:1},{n:'Rare',c:'#5fb4ff',m:1.5},{n:'Epic',c:'#c07bff',m:2.2},{n:'Legendary',c:'#ffb347',m:3.2}];
const RW=[62,26,10,2.5];
function rollRar(r,luck,min){luck=Math.min(LUCK_CAP,luck||0);const w=RW.map((v,i)=>i<(min||0)?0:v*Math.pow(1+luck,i));let s=w.reduce((a,b)=>a+b,0),v=r()*s;for(let i=0;i<4;i++){if((v-=w[i])<0)return i}return 3}
const SPECIAL={u:{n:'Unique',c:'#ffe066'},x:{n:'Cursed',c:'#ff5d7a'},e:{n:'Evolution',c:'#7dffd8'},s:{n:'Synergy',c:'#7dffd8'}};

/* ---------- classes ---------- */
const CLASSES=[
  {name:'Warden',hp:150,spd:150,w:'cleave',el:0,role:'Tank',blurb:'Shield-bearer. Tough, and cleaves anything that gets close.'},
  {name:'Ember seer',hp:95,spd:168,w:'bolt',el:EF,role:'Caster',blurb:'Fragile, but hurls sparks that hunt the nearest foe and set it alight.'},
  {name:'Thornwalker',hp:105,spd:188,w:'volley',el:EP,role:'Skirmisher',blurb:'Fast on foot. Looses fans of venomous thorns the way they run.'},
  {name:'Lampkeeper',hp:120,spd:160,w:'orbit',el:EF,role:'Guardian',blurb:'Carries the old lamp. Flames circle close, and allies heal in its warmth.'},
  {name:'Summoner',hp:121,spd:162,w:'summon',el:0,role:'Summoner',blurb:'Calls creatures out of the earth. Grow five kinds of swarm until they do the fighting.'},
  {name:'Frostweaver',hp:100,spd:165,w:'shards',el:EC,role:'Controller',blurb:'Throws fans of ice that chill, then freeze. Frozen foes shatter under lightning.'},
  {name:'Stormcaller',hp:105,spd:170,w:'strike',el:ES,role:'Caster',blurb:'Calls lightning down on the crowd. Shocked foes take more from everything.'},
  {name:'Blightcaller',hp:115,spd:158,w:'flask',el:EP,role:'Area',blurb:'Lobs flasks that leave poison pools. Add fire and the pools explode.'},
  {name:'Bladedancer',hp:110,spd:195,w:'glaive',el:0,role:'Duelist',blurb:'The fastest hero. Spinning glaives fly out and come back, cutting both ways.'},
  {name:'Tinker',hp:125,spd:155,w:'turret',el:ES,role:'Builder',blurb:'Sets down spark turrets that hold a spot on their own while you roam.'},
  {name:'Moonhunter',hp:105,spd:176,w:'moonshot',el:0,role:'Marksman',blurb:'A hunter of the pale moon. Long piercing beams find the toughest foe in sight.'},
  {name:'Songweaver',hp:115,spd:166,w:'hymn',el:0,role:'Support',blurb:'Sings the dark back. Each verse hurts foes, heals friends and lifts their strength.'}];

/* ---------- weapons ----------
   own: only that class can roll it. sum: a summon, with its own cap. evo: the passive that evolves it at level 8. */
const WMAX=8,PMAX=6,MB=1.75,MCAP=20;
const WEAP={
  cleave:{name:'Cleave',ab:'Clv',el:0,desc:'A wide swing in front of you.',cd:l=>1.05-l*0.05,dmg:l=>19+l*8,rad:l=>84+l*7,evo:'vigor',en:'Moonsplitter',ed:'Swings all the way round and throws a crescent of light that cuts through everything.'},
  bolt:{name:'Spark bolt',ab:'Spk',el:EF,desc:'Sparks that seek the nearest foe and burn it.',cd:l=>0.95-l*0.05,dmg:l=>11+l*4,n:l=>1+(l>>1),pr:l=>l>=4?1:0,evo:'kindle',en:'Sunflare',ed:'Two more sparks, and every spark bursts into flame where it lands.'},
  volley:{name:'Thorn volley',ab:'Thn',el:EP,desc:'A fan of venomous thorns where you are heading.',cd:l=>1-l*0.045,dmg:l=>8+l*3,n:l=>2+l,pr:l=>l>=3?1:0,evo:'swift',en:'Bramblestorm',ed:'Half again as many thorns, piercing deep and always poisoning.'},
  orbit:{name:'Lantern ring',ab:'Rng',el:EF,desc:'Flames that circle you and scorch what they touch.',dmg:l=>7+l*3,n:l=>1+l,rad:l=>66+l*5,evo:'reach',en:'Solar halo',ed:'Two more flames on a wider ring, burning everything they touch.'},
  nova:{name:'Dawn pulse',ab:'Pls',el:0,desc:'A burst of light that throws foes back.',cd:l=>3.4-l*0.22,dmg:l=>14+l*7,rad:l=>110+l*12,evo:'mend',en:'Daybreak',ed:'A far larger pulse that also heals every hero it reaches.'},
  chain:{name:'Forked spark',ab:'Frk',el:ES,desc:'Lightning that leaps from foe to foe and shocks them.',cd:l=>1.7-l*0.1,dmg:l=>13+l*5,n:l=>2+l,evo:'static',en:'Thunderhead',ed:'Three forks at once, each leaping further.'},
  shards:{name:'Frost shards',ab:'Ice',el:EC,desc:'A fan of ice at the nearest foe. Enough cold freezes it solid.',cd:l=>1.1-l*0.05,dmg:l=>9+l*3.5,n:l=>3+(l>>1),pr:l=>1+(l>>2),evo:'frostbite',en:'Glacial lance',ed:'Shards become lances that freeze whatever they strike at once.'},
  strike:{name:'Thunderstrike',ab:'Thd',el:ES,desc:'Lightning falls on foes near you.',cd:l=>1.6-l*0.08,dmg:l=>18+l*6,n:l=>1+((l+1)>>1),rad:l=>42+l*4,evo:'haste',en:'Skyfall',ed:'Twice the strikes, each with a wider blast.'},
  flask:{name:'Plague flask',ab:'Fsk',el:EP,desc:'A flask that bursts into a pool of poison.',cd:l=>2.2-l*0.11,dmg:l=>6+l*2.5,n:l=>1+(l>>2),rad:l=>55+l*6,evo:'venom',en:'Pestilence',ed:'Bigger, longer pools that hit far harder.'},
  glaive:{name:'Whirling glaive',ab:'Glv',el:0,desc:'A spinning blade that flies out and comes back.',cd:l=>1.5-l*0.07,dmg:l=>12+l*4.5,n:l=>1+(l>>1),evo:'focus',en:'Thousand cuts',ed:'Three more glaives, and glaives strike critically far more often.'},
  turret:{name:'Spark turret',ab:'Tur',el:ES,desc:'Sets down a turret that shoots lightning at foes near it.',cd:l=>3.2-l*0.16,dmg:l=>7+l*3,n:l=>1+(l>>1),sum:'turret',evo:'abundance',en:'Tesla array',ed:'Turrets hit harder and their bolts leap between foes.'},
  tether:{name:'Kindred link',ab:'Lnk',el:0,desc:'A searing beam between allies. Every hero shares it.',dmg:l=>5+l*3.5,w:l=>7+l*3,team:1},
  summon:{name:'Call mosslings',ab:'Msl',el:0,own:4,sum:'moss',desc:'Mosslings sprout beside you and bite nearby foes.',cd:l=>2.3-l*0.16,dmg:l=>(5+l*2.5)*1.1*MB,n:l=>4+l,evo:'kinship',en:'Moss knights',ed:'Bigger, tougher mosslings that bite far harder.'},
  wisp:{name:'Bind wisps',ab:'Wsp',el:EF,own:4,sum:'wisp',desc:'Wisps float near you and shoot fire at foes.',cd:l=>3-l*0.2,dmg:l=>(6+l*2.4)*MB,n:l=>2+l,evo:'kinship',en:'Sunwisps',ed:'Wisps shoot two flames at a time, faster.'},
  hulk:{name:'Raise barkhulk',ab:'Hlk',el:0,own:4,sum:'hulk',desc:'A slow wooden giant that draws foes to it and slams the ground.',cd:l=>7-l*0.45,dmg:l=>(16+l*6)*MB,n:l=>1+(l>>1),evo:'kinship',en:'Ironbark ancients',ed:'Huge, near-unbreakable hulks with far wider slams.'},
  spore:{name:'Seed sporelings',ab:'Spr',el:EP,own:4,sum:'spore',desc:'Little runners that burst into poison on the first foe they reach.',cd:l=>1.8-l*0.1,dmg:l=>(10+l*4)*MB,n:l=>3+l,evo:'kinship',en:'Plague bloom',ed:'Sporelings leave lasting poison clouds where they burst.'},
  moonshot:{name:'Moonshot',ab:'Mon',el:0,own:10,desc:'A long beam of moonlight at the toughest foe in reach, piercing everything in its path.',cd:l=>1.7-l*0.08,dmg:l=>22+l*9,n:l=>1+(l>>2),w:l=>9+l,evo:'rend',en:'Harvest moon',ed:'Two more beams, each twice as wide, and every foe struck bleeds.'},
  hymn:{name:'Hymn of dawn',ab:'Hym',el:0,own:11,desc:'A ring of song that hurts foes around you, heals allies in it and lifts their damage for a few seconds.',cd:l=>2.5-l*0.12,dmg:l=>10+l*4.5,rad:l=>150+l*14,evo:'might',en:'Grand chorus',ed:'A far wider ring that heals twice as much and lifts allies for longer.'},
  fmoth:{name:'Rouse frostmoths',ab:'Fmt',el:EC,own:4,sum:'fmoth',desc:'Moths of frost that dive on foes and chill them.',cd:l=>2.6-l*0.15,dmg:l=>(5+l*2)*MB,n:l=>2+l,evo:'kinship',en:'Rime swarm',ed:'Every dive freezes its target solid.'}};
const WIDS=Object.keys(WEAP);
const STATN={dmg:'Damage',n:'Count',rad:'Area',w:'Width',pr:'Pierce',cd:'Recharge'};
const SUMS=['moss','wisp','hulk','spore','fmoth'];
const SUMW={moss:'summon',wisp:'wisp',hulk:'hulk',spore:'spore',fmoth:'fmoth'};
const SUMN={moss:'Mosslings',wisp:'Wisps',hulk:'Barkhulks',spore:'Sporelings',fmoth:'Frostmoths'};

/* ---------- passives (rarity multiplies what a level gives) ---------- */
const PAS={
  vigor:{name:'Vigor',per:20,txt:v=>`+${Math.round(v)} max health, healed at once.`},
  swift:{name:'Swift',per:0.07,txt:v=>`+${pct(v)} move speed.`},
  might:{name:'Might',per:0.1,txt:v=>`+${pct(v)} damage.`},
  haste:{name:'Haste',per:0.07,txt:v=>`Weapons recharge ${pct(v)} faster.`},
  reach:{name:'Reach',per:0.1,txt:v=>`+${pct(v)} area.`},
  lure:{name:'Lure',per:0.3,txt:v=>`+${pct(v)} pickup range.`},
  mend:{name:'Mend',per:0.5,txt:v=>`Heal ${v.toFixed(1)} health every second.`},
  tough:{name:'Bark skin',per:0.05,txt:v=>`Take ${pct(v)} less damage.`},
  focus:{name:'Focus',per:0.05,txt:v=>`+${pct(v)} chance to strike critically.`},
  luck:{name:'Luck',per:0.12,txt:v=>`+${pct(v)} luck. Better upgrades and items (luck counts up to +${pct(LUCK_CAP)}).`},
  wisdom:{name:'Wisdom',per:0.1,txt:v=>`+${pct(v)} experience.`},
  greed:{name:'Greed',per:0.15,txt:v=>`+${pct(v)} gold (all gold bonuses together stop at +${pct(GOLD_CAP-1)}).`},
  abundance:{name:'Abundance',per:1,max:3,txt:v=>`+${Math.round(v)} projectile${v>=2?'s':''}, sparks, flasks and glaives.`},
  kinship:{name:'Kinship',per:0.15,txt:v=>`Your summons and turrets deal ${pct(v)} more damage and have ${pct(v)} more health.`},
  kindle:{name:'Kindle',per:0.08,txt:v=>`${pct(v)} chance on hit to set foes burning.`},
  frostbite:{name:'Frostbite',per:0.08,txt:v=>`${pct(v)} chance on hit to chill foes.`},
  static:{name:'Static',per:0.08,txt:v=>`${pct(v)} chance on hit to shock foes.`},
  venom:{name:'Venom',per:0.08,txt:v=>`${pct(v)} chance on hit to poison foes.`},
  rend:{name:'Rend',per:0.08,txt:v=>`${pct(v)} chance on hit to make foes bleed.`}};
const PIDS=Object.keys(PAS);
const pmax=id=>PAS[id].max||PMAX;

/* ---------- class talents: upgrades only that class can roll ---------- */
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
  warmth:{cls:3,name:'Warmth',max:3,desc:l=>`You and allies near you recover ${(l*0.8).toFixed(1)} health a second.`},
  searing:{cls:3,name:'Searing glow',max:3,desc:l=>`Foes close to you burn for ${4+l*5} damage a second.`},
  swarm:{cls:4,name:'Swarm',max:99,desc:()=>`Every kind of summon: keep 3 more at once. Take it as often as you like, up to ${MCAP} of each.`},
  feral:{cls:4,name:'Feral',max:3,desc:l=>`Summons strike ${l*20}% harder and move ${l*10}% faster.`},
  brood:{cls:4,name:'Brood',max:3,desc:l=>`Summons arrive ${l*25}% faster and have ${l*30}% more health.`},
  rotburst:{cls:4,name:'Rot burst',max:3,desc:l=>`A fallen summon bursts, hitting foes around it for ${20+l*20} damage.`},
  overgrowth:{cls:4,name:'Overgrowth',max:3,desc:l=>`Each time a summon arrives, ${l*15}% chance a second one comes with it.`},
  deepcold:{cls:5,name:'Deep cold',max:3,desc:l=>`Your cold hits chill ${l} extra time${l>1?'s':''}, so foes freeze sooner.`},
  shatterpt:{cls:5,name:'Shatterpoint',max:3,desc:l=>`Shatters deal ${l*40}% more damage. Frozen foes take ${l*10}% more from you.`},
  icearmor:{cls:5,name:'Ice armor',max:3,desc:l=>`Take ${l*8}% less damage. When struck, foes around you freeze.`},
  conductor:{cls:6,name:'Conductor',max:3,desc:l=>`Thunderstrike calls ${l} more bolt${l>1?'s':''}.`},
  overload:{cls:6,name:'Overload',max:3,desc:l=>`Shocked foes explode when they die, hitting foes around them for ${20+l*15} damage.`},
  staticfield:{cls:6,name:'Static field',max:3,desc:l=>`Foes near you are shocked and take ${3+l*4} damage a second.`},
  virulence:{cls:7,name:'Virulence',max:3,desc:l=>`Your poison deals ${l*30}% more damage.`},
  contagion:{cls:7,name:'Contagion',max:3,desc:l=>`A poisoned foe that dies passes its poison to ${l+1} foes nearby.`},
  miasma:{cls:7,name:'Miasma',max:3,desc:l=>`Foes near you are poisoned for ${3+l*4} damage a second.`},
  flurry:{cls:8,name:'Flurry',max:3,desc:l=>`Whirling glaive throws ${l} more glaive${l>1?'s':''}.`},
  bloodlust:{cls:8,name:'Bloodlust',max:3,desc:l=>`Each kill makes you ${l*2}% faster and quicker to attack for 3 seconds, stacking up to 10 times.`},
  riposte:{cls:8,name:'Riposte',max:3,desc:l=>`${l*8}% chance to dodge a hit completely and strike back.`},
  overclock:{cls:9,name:'Overclock',max:3,desc:l=>`Turrets fire ${l*20}% faster and last ${l*3} seconds longer.`},
  arcrelay:{cls:9,name:'Arc relay',max:3,desc:l=>`Lightning arcs between your turrets and you, hurting foes it crosses for ${6+l*5} a second.`},
  scrapshield:{cls:9,name:'Scrap shield',max:3,desc:l=>`A shield that soaks ${l*20} damage, rebuilt every 8 seconds.`},
  deadeye:{cls:10,name:'Deadeye',max:3,desc:l=>`Moonshot deals ${l*12}% more damage and reaches ${l*10}% further.`},
  huntmark:{cls:10,name:"Hunter's mark",max:3,desc:l=>`Foes your Moonshot strikes are marked for 4 seconds and take ${l*6}% more damage from everyone.`},
  splitshot:{cls:10,name:'Split shot',max:2,desc:l=>`Moonshot fires ${l} more beam${l>1?'s':''}.`},
  anthem:{cls:11,name:'Anthem',max:3,desc:l=>`Your hymn lifts allies' damage by a further ${l*6}%.`},
  lullaby:{cls:11,name:'Lullaby',max:3,desc:l=>`Foes your hymn strikes are slowed by ${l*12}% for 2 seconds.`},
  crescendo:{cls:11,name:'Crescendo',max:3,desc:l=>`Every ${['','fourth','third','second'][l]} hymn rings half again as wide and hits twice as hard.`}};
const TKEYS=Object.keys(TAL);

/* ---------- unique upgrades: overpowered, very rare, once each, and at most UQ_MAX in one run ---------- */
const UQ_MAX=3;
const UNQ={
  lodestone:{name:'Lodestone heart',rare:0.25,desc:'Every light and coin on the field flies to you the moment it drops, wherever it is.'},
  twinsoul:{name:'Twinned soul',desc:'Every weapon fires a second time right after the first, at half damage.'},
  phoenix:{name:'Phoenix feather',desc:'When you fall, rise again at full health in a burst of fire. Once each wave.'},
  chrono:{name:'Chronoshard',desc:'Foes move 30% slower and your weapons recharge 25% faster.'},
  sunheart:{name:'Overflowing lantern',desc:'Your light reaches twice as far, and foes inside it take 40% more damage.'},
  bloodmoon:{name:'Bloodmoon idol',desc:'Every kill heals you 1 health, and kills drop gold far more often.'},
  worldsplit:{name:'Worldsplitter',desc:'Every 6 seconds a wave of light hits every foe on screen.'},
  hivemind:{name:'Hivemind',cls:4,desc:'Summons deal double damage, and each kill they make heals you.'},
  elemheart:{name:'Elemental heart',desc:'Every hit has a 25% chance to burn, chill, shock and poison.'},
  gilded:{name:'Gilded touch',desc:'+100% gold. Each coin you pick up heals you.'},
  quiver:{name:'Endless quiver',desc:'+3 projectiles, sparks, flasks and glaives, and +2 pierce.'},
  colossus:{name:'Colossus',desc:'Double health, 30% more area, and take 25% less damage.'}};
/* ---------- curses: a drawback for a far bigger boost ---------- */
const CUR={
  bloodpact:{name:'Blood pact',desc:'+60% damage. Healing does half as much.'},
  glassbones:{name:'Glass bones',desc:'Weapons recharge 35% faster and you move 20% faster. Take 50% more damage.'},
  greedmark:{name:"Greed's mark",desc:'+100% gold and +50% experience. Foes have 30% more health.'},
  frenzy:{name:'Frenzied heart',desc:'+50% damage and weapons recharge 50% faster. 35% less max health.'},
  hollow:{name:'Hollow light',desc:'+40% area and +3 projectiles. Your light shrinks to half.'},
  ravenous:{name:'Ravenous swarm',cls:4,desc:'Summons deal 80% more damage. You take 25% more damage and summons have 30% less health.'},
  brittle:{name:'Brittle edge',desc:'+25% critical chance and +75% critical damage. Take 30% more damage.'}};

/* ---------- synergies: two weapons together unlock a third ---------- */
const SYN={
  starfall:{name:'Starfall',need:['bolt','volley'],desc:'Stars fall on foes near you, burning and poisoning at once, so they explode.'},
  frostorm:{name:'Permafrost storm',need:['shards','strike|chain'],desc:'Freezing lightning strikes foes near you and shatters them.'},
  pyreplague:{name:'Pyre plague',need:['flask','orbit|bolt'],desc:'Your poison pools also burn, so foes in them explode.'},
  tempest:{name:'Blade tempest',need:['cleave','glaive'],desc:'Three blades spin around you without end.'},
  sunburst:{name:'Sunburst',need:['nova','orbit'],desc:'Every few seconds a burst of light leaves the ground burning around you.'},
  teslagrid:{name:'Tesla grid',need:['turret','chain|strike'],desc:'Your turrets fire forked lightning and link to each other.'},
  eldertreant:{name:'Elder treant',need:['summon','hulk'],sum:'treant',desc:'An ancient treant joins you. It slams the ground and sprouts mosslings that do not count toward your caps.'},
  blightflame:{name:'Blightflame spirit',need:['wisp','spore'],sum:'blight',desc:'A spirit that throws burning poison, so foes it hits explode.'},
  rimemother:{name:'Rime mother',need:['fmoth','summon'],sum:'rime',desc:'A great frost moth that freezes everything around it.'}};
const SYNLV=4;

/* ---------- foes, bosses, elite traits ---------- */
const FOES={
  shade:{hp:12,spd:64,r:14,dmg:8,xp:1},moth:{hp:7,spd:120,r:10,dmg:5,xp:1},brute:{hp:75,spd:46,r:26,dmg:16,xp:5},
  spitter:{hp:24,spd:58,r:15,dmg:7,xp:3},bloat:{hp:60,spd:40,r:22,dmg:10,xp:4},splitter:{hp:40,spd:55,r:19,dmg:9,xp:3},
  mite:{hp:6,spd:96,r:9,dmg:4,xp:1},boss:{hp:2600,spd:55,r:58,dmg:22,xp:10}};
const KIND=['shade','moth','brute','spitter','boss','bloat','splitter','mite'],KIX={};KIND.forEach((k,i)=>KIX[k]=i);
const PARTC={shade:'#b48ae0',moth:'#cbb8f0',brute:'#e0906a',spitter:'#c8f070',boss:'#ffd9e6',bloat:'#a6e65e',splitter:'#9a7fd6',mite:'#b48ae0'};
const BOSSES=[{name:'The Wick-Eater',a:'#5a3156',b:'#110611',e:'#fff0f6'},{name:'The Moth Mother',a:'#3c4a7a',b:'#0b0f24',e:'#dfe6ff'},{name:'The Gravel King',a:'#5c4a34',b:'#160f08',e:'#ffd9a8'}];
const ETR={
  fire:{n:'Fire aura',c:'#ff9a4d'},tele:{n:'Teleports',c:'#c58bff'},fast:{n:'Swift',c:'#9fe8ff'},stone:{n:'Stone skin',c:'#c9c2b0'},
  vamp:{n:'Vampiric',c:'#ff5d7a'},cold:{n:'Cold aura',c:'#9fe8ff'},storm:{n:'Storm-touched',c:'#fff27a'},summ:{n:'Summoner',c:'#b48ae0'},
  huge:{n:'Huge',c:'#e0906a'},regen:{n:'Regenerates',c:'#7dffb0'},multi:{n:'Multishot',c:'#c8f070'}};
const ETK=Object.keys(ETR);
const ENAME=[['Grim','Hollow','Murk','Ash','Gloam','Rot','Dusk','Bleak','Wither','Soot','Mire','Sorrow'],['maw','fang','shroud','wing','hide','gut','spine','eye','claw','husk','tongue','heart']];

/* ---------- mutators: harder runs for more experience and gold ---------- */
const MUT={
  volatile:{name:'Volatile dead',bonus:0.25,desc:'Foes explode when they die, hurting heroes close by.'},
  horde:{name:'Horde',bonus:0.35,desc:'60% more foes.'},
  brutal:{name:'Brutal',bonus:0.3,desc:'Foes hit 60% harder.'},
  swiftdark:{name:'Swift dark',bonus:0.25,desc:'Foes move 30% faster.'},
  elitetide:{name:'Elite tide',bonus:0.4,desc:'Elites come three times as often, each with one more trait.'},
  nomercy:{name:'No mercy',bonus:0.3,desc:'Hearts never drop, and all healing is halved.'},
  glass:{name:'Glass lanterns',bonus:0.35,desc:'Heroes have 40% less health.'}};
const MKEYS=Object.keys(MUT);

/* ---------- gear ---------- */
const GSL=['helm','armor','amulet','ring','boots'],GSLN={helm:'Helm',armor:'Armor',amulet:'Amulet',ring:'Ring',boots:'Boots'};
const GBASE={helm:['Hood','Cap','Visor','Circlet'],armor:['Coat','Mantle','Hauberk','Robe'],amulet:['Charm','Pendant','Locket','Talisman'],ring:['Band','Loop','Signet','Ring'],boots:['Treads','Boots','Striders','Walkers']};
const GLEG={helm:['Dawnward Crown','Hood of Long Nights','Gloamseer Visor'],armor:['Hearthguard Mantle','Starwoven Robe','Mossheart Hauberk'],amulet:['Eye of the Lantern','Cinder Locket','Tidewhisper Charm'],ring:['Band of Seven Wicks','Moonthread Loop','Emberkin Signet'],boots:['Wayfarer Striders','Duskrunner Treads','Lightstep Walkers']};
/* affixes: [what it reads, low, high, stat, weight, prefix, rarity needed] */
const AFX={
  dmg:['+{v}% damage',5,14,'dmg',10,'Sharp'],hp:['+{v} max health',10,30,'hp',10,'Hale'],spd:['+{v}% move speed',3,8,'spd',7,'Swift'],
  cdr:['Weapons recharge {v}% faster',3,9,'cdr',8,'Quick'],area:['+{v}% area',5,14,'area',7,'Wide'],crit:['+{v}% critical chance',2,6,'crit',6,'Keen'],
  critd:['+{v}% critical damage',10,30,'critd',5,'Cruel'],regen:['Heal {v} health a second',0.3,1.2,'regen',6,'Living'],armor:['Take {v}% less damage',3,8,'armor',7,'Stout'],
  pick:['+{v}% pickup range',10,30,'pick',4,'Drawing'],gold:['+{v}% gold',5,15,'gold',5,'Gilded'],xp:['+{v}% experience',4,10,'xp',5,'Wise'],
  luck:['+{v}% luck',5,15,'luck',4,'Lucky'],mdmg:['+{v}% summon damage',8,20,'mdmg',5,'Mossy'],mhp:['+{v}% summon health',10,25,'mhp',4,'Rooted'],
  mcap:['+{v} to every summon cap',1,2,'mcap',2,'Teeming',1],proj:['+{v} projectile',1,1,'proj',2,'Twin',2],
  fire:['{v}% chance to burn',4,10,'fire',4,'Burning'],cold:['{v}% chance to chill',4,10,'cold',4,'Frozen'],
  shock:['{v}% chance to shock',4,10,'shock',4,'Charged'],poison:['{v}% chance to poison',4,10,'poison',4,'Venomous'],
  eld:['+{v}% burn, shock and poison damage',8,20,'eld',4,'Fierce'],bleed:['{v}% chance to make foes bleed',4,10,'bleed',4,'Serrated']};
const AKEYS=Object.keys(AFX);
const SETS={
  rime:{name:'Rimeguard',c:'#9fe8ff',pcs:{helm:'Rimeguard Visor',armor:'Rimeguard Hauberk',ring:'Rimeguard Band',boots:'Rimeguard Treads'},af:[['cold',8],['armor',5]],
    bonus:'Your hits chill. Frozen foes take 50% more damage, and foes near you freeze when you are struck.'},
  storm:{name:'Stormcrown',c:'#fff27a',pcs:{helm:'Stormcrown Circlet',amulet:'Stormcrown Torc',ring:'Stormcrown Loop',boots:'Stormcrown Striders'},af:[['shock',8],['cdr',5]],
    bonus:'Every 4 seconds lightning strikes 5 foes near you. Shocked foes take 25% more damage.'},
  pyre:{name:'Pyre and Plague',c:'#ff9a4d',pcs:{armor:'Pyreplague Robe',amulet:'Pyreplague Censer',ring:'Pyreplague Signet',boots:'Pyreplague Walkers'},af:[['fire',6],['poison',6]],
    bonus:'Hits burn and poison 25% of the time, and explosions from fire and poison hit twice as hard.'},
  grove:{name:"Grovemother's",c:'#7dffb0',pcs:{helm:"Grovemother's Crown",armor:"Grovemother's Bark",amulet:"Grovemother's Seed",boots:"Grovemother's Roots"},af:[['mdmg',15],['mhp',15]],
    bonus:'+3 to every summon cap. Summons deal 40% more damage and heal you when they kill.'},
  lantern:{name:"Lanternbearer's",c:'#ffe7b0',pcs:{helm:"Lanternbearer's Hood",armor:"Lanternbearer's Coat",amulet:"Lanternbearer's Wick",ring:"Lanternbearer's Ring"},af:[['dmg',8],['hp',15]],
    bonus:'Your light reaches 30% further, +20% damage, and every pickup heals 1.'}};
const SETK=Object.keys(SETS);
/* cursed legendaries: huge power and a downside that stays. Once worn they cannot come off. */
const CLEG={
  drowned:{sl:'helm',name:'Crown of the Drowned King',af:[['dmg',80],['area',20]],down:'Healing does nothing.'},
  heartseek:{sl:'amulet',name:"Heartseeker's Brand",af:[['crit',25],['critd',100]],down:'40% less max health.'},
  ashen:{sl:'boots',name:'Ashen Treads',af:[['spd',45],['cdr',20]],down:'Standing still burns you for 6% of your health a second.'},
  hunger:{sl:'ring',name:'Ring of Hungering Dark',af:[['proj',4],['dmg',30]],down:'Your light shrinks to a sliver.'},
  grave:{sl:'armor',name:'Gravemantle',af:[['hp',150],['armor',25]],down:'You move 25% slower and cannot be healed by hearts.'}};
const CLK=Object.keys(CLEG);
/* growing relics: hatch after enough kills */
const RELIC={
  egg:{name:'Ember egg',kills:400,hn:'Cinder drake',desc:'Hatches into a drake that flies beside you breathing fire.'},
  seed:{name:'Frost seed',kills:500,hn:"Winter's heart",desc:'Grows into a heart of ice: a frost nova freezes foes around you every 5 seconds.'},
  shard:{name:'Storm shard',kills:450,hn:'Tempest',desc:'Becomes a tempest: lightning strikes 3 foes near you every 2 seconds.'},
  lily:{name:'Grave lily',kills:350,hn:'Bloom of rot',desc:'Blooms so foes you kill sometimes burst into poison clouds.'},
  pearl:{name:'Moon pearl',kills:600,hn:'Moonward',desc:'Becomes a ward: +25% damage, and a shield blocks one hit every 8 seconds.'}};
const RLK=Object.keys(RELIC);
const CONS={tome:{name:'Tome of insight',desc:'Gain a level-up right away.',price:70},tonic:{name:'Heartroot tonic',desc:'+25 max health for this run, and heal fully.',price:55}};

/* ---------- armory: permanent upgrades bought with gold, with no last rank ----------
   per: what one rank gives. Prices grow with every rank. */
const ARM={
  vit:{name:'Vitality',cost:50,per:3,txt:r=>`+${r*3}% max health`},
  pow:{name:'Power',cost:60,per:2,txt:r=>`+${r*2}% damage`},
  hst:{name:'Celerity',cost:70,per:1.5,txt:r=>`Weapons recharge ${+(r*1.5).toFixed(1)}% faster`},
  spd:{name:'Fleetness',cost:50,per:1.25,txt:r=>`+${+(r*1.25).toFixed(2)}% move speed`},
  ward:{name:'Ward',cost:70,per:1,txt:r=>`Take ${r}% less damage (at most 75% from everything)`},
  rec:{name:'Recovery',cost:60,per:0.075,txt:r=>`Heal ${+(r*0.075).toFixed(3)} health a second`},
  mag:{name:'Magnetism',cost:40,per:5,txt:r=>`+${r*5}% pickup range`},
  grd:{name:'Fortune',cost:80,per:3,txt:r=>`+${r*3}% gold`},
  wis:{name:'Insight',cost:80,per:2.5,txt:r=>`+${+(r*2.5).toFixed(1)}% experience`},
  lck:{name:'Lucky star',cost:90,per:2.5,txt:r=>`+${+(r*2.5).toFixed(1)}% luck`},
  bond:{name:'Bond',cost:70,per:4,txt:r=>`Summons +${r*4}% damage and health`},
  rr:{name:'Rerolls',cost:150,txt:r=>`${r} reroll${r===1?'':'s'} of level-up choices each run`},
  head:{name:'Head start',cost:300,txt:r=>`Start each run with ${r} free level-up${r===1?'':'s'}`},
  rev:{name:'Second chance',cost:600,txt:r=>`Get back up on your own ${r} time${r===1?'':'s'} each run`}};
const AIDS=Object.keys(ARM);
const armCost=(id,r)=>Math.round(ARM[id].cost*2.2*Math.pow(1.42,r));

/* ---------- talent tree: a point for every 25 waves survived, counted over every run ---------- */
const TP_WAVES=25;
const TREE={
  might:{name:'Might',nodes:[
    {id:'m1',name:'Sharpened',max:5,txt:r=>`+${r*3}% damage`},{id:'m2',name:'Keen eye',max:5,txt:r=>`+${r*2}% critical chance`},
    {id:'m3',name:'Brutality',max:3,txt:r=>`+${r*15}% critical damage`},{id:'m4',name:'Elementalist',max:3,txt:r=>`+${r*15}% burn, shock and poison damage, and +${r*4}% to every element's chance`},
    {id:'m5',name:'Wrath',max:1,txt:()=>'Every 30th hit you land unleashes a burst for triple damage'}]},
  ward:{name:'Ward',nodes:[
    {id:'w1',name:'Toughness',max:5,txt:r=>`+${r*5}% max health`},{id:'w2',name:'Iron skin',max:5,txt:r=>`Take ${r*3}% less damage`},
    {id:'w3',name:'Regrowth',max:3,txt:r=>`Heal ${(r*0.3).toFixed(1)} health a second`},{id:'w4',name:'Guardian',max:2,txt:r=>`Revive allies ${r*35}% faster`},
    {id:'w5',name:'Undying',max:1,txt:()=>'Once each run, a hit that would fell you leaves you at 1 health instead'}]},
  fortune:{name:'Fortune',nodes:[
    {id:'f1',name:'Gilded',max:5,txt:r=>`+${r*6}% gold`},{id:'f2',name:'Scholar',max:5,txt:r=>`+${r*6}% experience`},
    {id:'f3',name:'Lucky',max:3,txt:r=>`+${r*8}% luck`},{id:'f4',name:'Merchant',max:3,txt:r=>`Shop prices ${r*8}% lower`},
    {id:'f5',name:'Midas',max:1,txt:()=>'Coins fly to you from anywhere, and +25% gold'}]},
  swarm:{name:'Swarm',nodes:[
    {id:'s1',name:'Brood',max:5,txt:r=>`Summons +${r*8}% damage`},{id:'s2',name:'Hardy',max:5,txt:r=>`Summons +${r*10}% health`},
    {id:'s3',name:'Legion',max:3,txt:r=>`+${r} to every summon cap`},{id:'s4',name:'Quickening',max:3,txt:r=>`Summons arrive ${r*10}% faster`},
    {id:'s5',name:'Overlord',max:1,txt:()=>'Summons +30% damage and 20% faster'}]}};
const TBR=Object.keys(TREE),TNODE={};
for(const b of TBR)TREE[b].nodes.forEach((n,i)=>{TNODE[n.id]={...n,br:b,i,parent:i?TREE[b].nodes[i-1].id:null}});

/* ---------- waves ---------- */
const WAVE_T=45,SHOP_EVERY=5,GOLD_M=0.85;
/* limits that keep a run from running away: luck's pull on rarity, the most all gold bonuses add up to, and how much less each repeat of a boon gives */
const LUCK_CAP=1,GOLD_CAP=2.5,FILL_DECAY=0.9;
/* how many foes come: more every wave, more again with more heroes and with each Beckoning bell */
const foeRateW=w=>1.2+0.36*w+0.02*w*w;
const foeCapW=w=>Math.min(720,150+18*w+0.25*w*w);
/* never more than this many foes at once, so big parties with many bells stay smooth. A bigger crowd than this
   makes each foe tougher and worth more instead (see crowd()). */
const FOE_MAX=700,GEM_MAX=160;
/* the secret relic: sold in every shop, without end. Each one brings more foes. */
const BELL={name:'Beckoning bell',rate:0.2,cap:0.15,hp:0.1,dmg:0.1,desc:'It rings out into the dark. Each bell hung for the rest of the run: 20% more foes come, 15% more crowd in at once, and every foe has 10% more health and hits 10% harder. Stacks without end.'};
const bellCost=(n,w)=>Math.round((40+6*Math.max(1,w))*Math.pow(1.3,n));
const hpMul=w=>(1+0.25*(w-1)+0.03*(w-1)*(w-1))*Math.pow(1.06,Math.max(0,w-15));
const dmgMul=w=>(1+0.08*(w-1)+0.004*(w-1)*(w-1))*Math.pow(1.03,Math.max(0,w-20));
/* dread: when heroes cut foes down faster than they should, the dark answers with tougher foes.
   It starts after the first boss, rises while a typical foe dies in under ttk seconds of its first hit, and falls when foes last longer or a hero falls. */
const DREAD={wave:6,ttk:0.8,rise:0.025,fall:0.05,max:30,down:0.8,rate:0.1};
const dreadHp=d=>1+d,dreadDmg=d=>1+0.3*d;
/* hero levels for the passive tree: experience comes from waves cleared, more for deeper waves */
const hxWave=w=>Math.max(1,w|0);

/* ===== 01-passive.js ===== */
/* ---------- passive tree: one web shared by every hero ----------
   Each hero starts at its own point on the rim and spends points walking inward, toward the
   ailment clusters and the heart. Nodes beyond a hero's start belong to that hero alone.
   Points come from hero levels, which rise with every wave a hero clears (deeper waves give more). */
const PSTAT={
  dmg:['+{v}% damage',(s,v)=>{s.dmg+=v/100}],hp:['+{v}% max health',(s,v)=>{s.hpm+=v/100}],spd:['+{v}% move speed',(s,v)=>{s.spd+=v/100}],
  cdr:['Weapons recharge {v}% faster',(s,v)=>{s.cdr+=v/100}],area:['+{v}% area',(s,v)=>{s.area+=v/100}],crit:['+{v}% critical chance',(s,v)=>{s.crit+=v/100}],
  critd:['+{v}% critical damage',(s,v)=>{s.critd+=v/100}],regen:['Heal {v} health a second',(s,v)=>{s.regen+=v}],arm:['Take {v}% less damage',(s,v)=>{s.arm+=v/100}],
  pick:['+{v}% pickup range',(s,v)=>{s.pick+=v/100}],gold:['+{v}% gold',(s,v)=>{s.gold+=v/100}],xp:['+{v}% experience',(s,v)=>{s.xp+=v/100}],
  luck:['+{v}% luck',(s,v)=>{s.luck+=v/100}],mdmg:['Summons deal {v}% more damage',(s,v)=>{s.mdmg+=v/100}],mhp:['Summons have {v}% more health',(s,v)=>{s.mhp+=v/100}],
  mcap:['+{v} to every summon cap',(s,v)=>{s.mcap+=v}],
  burn:['{v}% chance to burn',(s,v)=>{s.imb[0]+=v/100}],chill:['{v}% chance to chill',(s,v)=>{s.imb[1]+=v/100}],
  shock:['{v}% chance to shock',(s,v)=>{s.imb[2]+=v/100}],pois:['{v}% chance to poison',(s,v)=>{s.imb[3]+=v/100}],
  bleed:['{v}% chance to make foes bleed',(s,v)=>{s.bleed+=v/100}],
  burnM:['Burns deal {v}% more damage',(s,v)=>{s.burnM+=v/100}],poisM:['Poison deals {v}% more damage',(s,v)=>{s.poisM+=v/100}],
  bleedM:['Bleeding deals {v}% more damage',(s,v)=>{s.bleedM+=v/100}],adur:['Burns, poison and bleeding last {v}% longer',(s,v)=>{s.adur+=v/100}],
  frzM:['Frozen foes take {v}% more damage',(s,v)=>{s.frzM+=v/100}],frz:['Foes freeze after {v} fewer chill',(s,v)=>{s.frz+=v}],
  skM:['Shocked foes take {v}% more damage',(s,v)=>{s.skM+=v/100}],wdm:["+{v}% damage with your hero's own weapon",(s,v)=>{s.wdm+=v/100}]};
const SNAME={hp:'Vitality',arm:'Hardened',dmg:'Strength',cdr:'Quickness',spd:'Swiftness',regen:'Renewal',area:'Breadth',mdmg:'Kinship',mhp:'Rootedness',
  chill:'Frost touch',shock:'Static touch',pois:'Venom touch',crit:'Precision',burn:'Kindling',bleed:'Serration',burnM:'Fierce flame',poisM:'Potency',
  bleedM:'Cruelty',adur:'Lingering',frzM:'Brittle cold',skM:'Conductivity',critd:'Ferocity',gold:'Greed',xp:'Insight',pick:'Long reach',luck:'Fortune'};
/* notables with an effect of their own, and the ten keystones: big power with a price */
const PFX={
  wildfire:{txt:'Burning foes that die set a foe near them burning.',ap:s=>{s.burnSpread=1}},
  festering:{txt:'Poison can build up twice as high on a foe.',ap:s=>{s.pcap*=2}},
  pandemic:{txt:'Poisoned foes that die pass their poison to 2 foes nearby.',ap:s=>{s.poisSpread+=2}},
  exsang:{txt:'Bleeding foes that die burst, making foes around them bleed.',ap:s=>{s.bleedBurst=1}},
  lacerate:{txt:'Critical hits always make foes bleed.',ap:s=>{s.critBleed=1}},
  unbreak:{name:'Unbreakable',txt:'+40% max health and take 15% less damage. You move 10% slower.',ap:s=>{s.hpm+=0.4;s.arm+=0.15;s.spd-=0.1}},
  livflame:{name:'Living flame',txt:'Every hit sets foes burning, and burns deal 50% more. You take 15% more damage.',ap:s=>{s.imb[0]+=1;s.burnM+=0.5;s.dtm*=1.15}},
  venomsaint:{name:'Venom saint',txt:'Every hit poisons, and poison deals 40% more. 20% less damage.',ap:s=>{s.imb[3]+=1;s.poisM+=0.4;s.dmg-=0.2}},
  radiance:{name:'Radiance',txt:'Your light reaches 50% further, you heal 2 health a second, and foes in your light take 20% more damage. You take 10% more damage.',ap:s=>{s.light*=1.5;s.regen+=2;s.lightDmg+=0.2;s.dtm*=1.1}},
  legion:{name:'Legion',txt:'+3 to every summon cap, and summons deal 50% more damage. Your own weapons deal 40% less.',ap:s=>{s.mcap+=3;s.mdmg+=0.5;s.wpm*=0.6}},
  abszero:{name:'Absolute zero',txt:'Foes freeze after 2 fewer chills, and frozen foes take 30% more damage. You can no longer burn foes.',ap:s=>{s.frz+=2;s.frzM+=0.3;s.noBurn=1}},
  overcharged:{name:'Overcharged',txt:'+25% chance to shock, and shocked foes take 30% more damage. You take 10% more damage.',ap:s=>{s.imb[2]+=0.25;s.skM+=0.3;s.dtm*=1.1}},
  plaguelord:{name:'Plague lord',txt:'Poison deals 60% more and can build up twice as high. Healing does half as much.',ap:s=>{s.poisM+=0.6;s.pcap*=2;s.heal*=0.5}},
  crimson:{name:'Crimson dance',txt:'Every critical hit makes foes bleed, and bleeding deals 80% more. 20% less max health.',ap:s=>{s.critBleed=1;s.bleedM+=0.8;s.hpm-=0.2}},
  engineer:{name:'Grand engineer',txt:'+2 turrets at once, and turrets deal 50% more damage. You move 10% slower.',ap:s=>{s.tcap+=2;s.mdmg+=0.5;s.spd-=0.1}},
  hunter:{name:'Apex hunter',txt:'+40% critical damage and +8% critical chance. You take 10% more damage.',ap:s=>{s.critd+=0.4;s.crit+=0.08;s.dtm*=1.1}},
  choir:{name:'Choir eternal',txt:'Heal 3 health a second, and your healing does 30% more. 15% less damage.',ap:s=>{s.regen+=3;s.heal+=0.3;s.dmg-=0.15}}};
/* per hero: [the two path nodes], its own small node, two notables that each start a run with a talent rank, and its keystone */
const PCLS=[
  {path:[[['hp',8]],[['arm',3]]],c1:['Cleave mastery',[['wdm',15]]],n1:['Iron vow','bulwark',[['hp',10]]],n2:['Vengeful steel','retaliate',[['dmg',8]]],key:'unbreak'},
  {path:[[['dmg',6]],[['cdr',4]]],c1:['Spark mastery',[['wdm',15]]],n1:['Hearthfire','kindling',[['burnM',20]]],n2:['Surge','overcharge',[['cdr',5]]],key:'livflame'},
  {path:[[['spd',4]],[['dmg',6]]],c1:['Thorn mastery',[['wdm',15]]],n1:['Barbed heart','barbed',[['pois',5]]],n2:['Windrunner','fleet',[['spd',5]]],key:'venomsaint'},
  {path:[[['regen',0.4]],[['area',6]]],c1:['Ring mastery',[['wdm',15]]],n1:['Warm hands','warmth',[['regen',0.5]]],n2:['Searing heart','searing',[['area',8]]],key:'radiance'},
  {path:[[['mdmg',8]],[['mhp',10]]],c1:['Deep call',[['mdmg',12]]],n1:['Brood mother','brood',[['mhp',15]]],n2:['Swarmcaller','swarm',[['mdmg',15]]],key:'legion'},
  {path:[[['area',6]],[['chill',4]]],c1:['Shard mastery',[['wdm',15]]],n1:['Deep winter','deepcold',[['chill',5]]],n2:['Shatterpoint','shatterpt',[['frzM',15]]],key:'abszero'},
  {path:[[['cdr',4]],[['shock',4]]],c1:['Thunder mastery',[['wdm',15]]],n1:['Conduit','conductor',[['shock',5]]],n2:['Static skin','staticfield',[['arm',4]]],key:'overcharged'},
  {path:[[['pois',4]],[['area',6]]],c1:['Flask mastery',[['wdm',15]]],n1:['Virulent','virulence',[['poisM',20]]],n2:['Miasma','miasma',[['adur',15]]],key:'plaguelord'},
  {path:[[['crit',3]],[['spd',4]]],c1:['Glaive mastery',[['wdm',15]]],n1:['Flurry','flurry',[['crit',4]]],n2:['Riposte','riposte',[['bleed',6]]],key:'crimson'},
  {path:[[['hp',8]],[['cdr',4]]],c1:['Turret mastery',[['mdmg',15]]],n1:['Overclocked','overclock',[['cdr',5]]],n2:['Scrap shield','scrapshield',[['hp',10]]],key:'engineer'},
  {path:[[['crit',3]],[['dmg',6]]],c1:['Moon mastery',[['wdm',15]]],n1:['Deadeye','deadeye',[['critd',10]]],n2:["Hunter's mark",'huntmark',[['crit',3]]],key:'hunter'},
  {path:[[['regen',0.4]],[['hp',8]]],c1:['Hymn mastery',[['wdm',15]]],n1:['Anthem','anthem',[['dmg',5]]],n2:['Lullaby','lullaby',[['area',8]]],key:'choir'}];
/* heroes added later start between two of the first ten, beside the cluster they lead into: [hero, cluster] */
const PLATE=[[10,9],[11,0]];
/* the ten clusters between the heroes' starts: [entry, two smalls, notable] */
const PCLU=[
  {name:'Fortitude',e:[['hp',8]],a:[['arm',3]],b:[['regen',0.5]],n:['Stoneheart',[['hp',15],['arm',5]]]},
  {name:'Pyre',e:[['burn',5]],a:[['burnM',15]],b:[['burnM',15]],n:['Wildfire',[['burn',8],['burnM',20]],'wildfire']},
  {name:'Venom',e:[['pois',5]],a:[['poisM',15]],b:[['adur',10]],n:['Festering',[['poisM',20]],'festering']},
  {name:'Fortune',e:[['pick',15]],a:[['gold',6]],b:[['xp',6]],n:['Treasure seeker',[['gold',10],['luck',10],['xp',5]]]},
  {name:'Summoning',e:[['mdmg',8]],a:[['mhp',12]],b:[['mdmg',8]],n:['Pack leader',[['mcap',1],['mdmg',15]]]},
  {name:'Rime',e:[['chill',5]],a:[['frzM',10]],b:[['chill',5]],n:['Deep freeze',[['frz',1],['frzM',20]]]},
  {name:'Storm',e:[['shock',5]],a:[['skM',10]],b:[['shock',5]],n:['Overload',[['shock',8],['skM',15]]]},
  {name:'Plague',e:[['poisM',15]],a:[['pois',5]],b:[['adur',10]],n:['Pandemic',[['poisM',15]],'pandemic']},
  {name:'Hemorrhage',e:[['bleed',5]],a:[['bleedM',20]],b:[['bleed',5]],n:['Exsanguinate',[['bleedM',25]],'exsang']},
  {name:'Precision',e:[['crit',3]],a:[['critd',15]],b:[['crit',3]],n:['Lacerate',[['critd',25]],'lacerate']}];
const PRING=[[['dmg',5]],[['hp',6]],[['area',5]],[['cdr',3]],[['dmg',5]],[['hp',6]],[['crit',2]],[['spd',3]],[['dmg',5]],[['hp',6]]];
/* build the web: positions on a circle, nodes in a fixed order so a hero's picks fit in a short code */
const PT={n:[],adj:[],root:[]};
(function buildTree(){
  const N=PT.n,pol=(r,a)=>[Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r)];
  const add=(o)=>{o.i=N.length;N.push(o);return o.i};
  const sa=i=>-Math.PI/2+i*TAU/10,ba=i=>sa(i)+TAU/20,dg=Math.PI/180;
  const sec=[],clu=[],ring=[];
  for(let i=0;i<10;i++){const a=sa(i),P=PCLS[i],st=k=>({});
    const r=add({k:'r',cls:i,pos:pol(520,a),name:CLASSES[i].name+' start',st:[]});
    const p1=add({k:'s',pos:pol(450,a),st:P.path[0]}),J=add({k:'s',pos:pol(380,a),st:P.path[1]});
    const c1=add({k:'c',cls:i,pos:pol(590,a),name:P.c1[0],st:P.c1[1]});
    const n1=add({k:'n',cls:i,pos:pol(655,a-7*dg),name:P.n1[0],tal:P.n1[1],st:P.n1[2]});
    const n2=add({k:'n',cls:i,pos:pol(655,a+7*dg),name:P.n2[0],tal:P.n2[1],st:P.n2[2]});
    const ky=add({k:'k',cls:i,pos:pol(725,a),name:PFX[P.key].name,fx:P.key,st:[]});
    sec.push({r,p1,J,c1,n1,n2,ky});PT.root[i]=r}
  for(let i=0;i<10;i++){const b=ba(i),C=PCLU[i];
    clu.push({e:add({k:'s',pos:pol(330,b),st:C.e,grp:C.name}),a:add({k:'s',pos:pol(270,b-6*dg),st:C.a,grp:C.name}),b:add({k:'s',pos:pol(270,b+6*dg),st:C.b,grp:C.name}),
      n:add({k:'n',pos:pol(215,b),name:C.n[0],st:C.n[1],fx:C.n[2],grp:C.name})})}
  for(let i=0;i<10;i++)ring.push(add({k:'s',pos:pol(130,ba(i)),st:PRING[i]}));
  const ctr=add({k:'n',pos:[0,0],name:'Heart of the lantern',st:[['dmg',10],['hp',10],['burnM',10],['poisM',10],['bleedM',10]]});
  PT.ctr=ctr;
  /* later heroes go after the heart, so saved trees from before them keep their meaning */
  const late=[];
  for(const [h,ci] of PLATE){const a=ba(ci),P=PCLS[h];
    const r=add({k:'r',cls:h,pos:pol(520,a),name:CLASSES[h].name+' start',st:[]});
    const p1=add({k:'s',pos:pol(462,a),st:P.path[0]}),J=add({k:'s',pos:pol(400,a),st:P.path[1]});
    const c1=add({k:'c',cls:h,pos:pol(590,a),name:P.c1[0],st:P.c1[1]});
    const n1=add({k:'n',cls:h,pos:pol(655,a-5*dg),name:P.n1[0],tal:P.n1[1],st:P.n1[2]});
    const n2=add({k:'n',cls:h,pos:pol(655,a+5*dg),name:P.n2[0],tal:P.n2[1],st:P.n2[2]});
    const ky=add({k:'k',cls:h,pos:pol(725,a),name:PFX[P.key].name,fx:P.key,st:[]});
    late.push({r,p1,J,c1,n1,n2,ky,ci});PT.root[h]=r}
  for(const n of N){if(!n.name)n.name=SNAME[n.st[0][0]]||'Passive';PT.adj[n.i]=[]}
  for(const s of late)PT.adj[s.r]=PT.adj[s.r]||[];
  const E=[],link=(a,b)=>{E.push([a,b]);PT.adj[a].push(b);PT.adj[b].push(a)};
  for(let i=0;i<10;i++){const s=sec[i];link(s.r,s.p1);link(s.p1,s.J);link(s.J,clu[i].e);link(s.J,clu[(i+9)%10].e);
    link(s.r,s.c1);link(s.c1,s.n1);link(s.c1,s.n2);link(s.n1,s.ky);link(s.n2,s.ky)}
  for(let i=0;i<10;i++){const c=clu[i];link(c.e,c.a);link(c.e,c.b);link(c.a,c.n);link(c.b,c.n);link(c.n,ring[i]);link(ring[i],ring[(i+1)%10]);link(ring[i],ctr)}
  for(const s of late){link(s.r,s.p1);link(s.p1,s.J);link(s.J,clu[s.ci].e);link(s.r,s.c1);link(s.c1,s.n1);link(s.c1,s.n2);link(s.n1,s.ky);link(s.n2,s.ky)}
  PT.e=E;
})();
const PTN=PT.n.length,PTLEN=Math.ceil(PTN/6);
/* a hero's picks: one bit per node, six to a character */
const ptHas=(s,i)=>!!(((B64I[(s||'')[i/6|0]]|0)>>(i%6))&1);
function ptWith(s,i,on){const a=[];for(let k=0;k<PTLEN;k++)a.push(B64I[(s||'')[k]]|0);if(on)a[i/6|0]|=1<<(i%6);else a[i/6|0]&=~(1<<(i%6));
  let o=a.map(v=>B64[v]).join('');while(o.endsWith('A'))o=o.slice(0,-1);return o}
function ptList(s){const o=[];for(let i=0;i<PTN;i++)if(ptHas(s,i)&&PT.n[i].k!=='r')o.push(i);return o}
const ptOk=(cls,i)=>{const n=PT.n[i];return !!n&&n.k!=='r'&&(n.cls===undefined||n.cls===cls)};
/* only nodes that join up with the hero's start count; anything else is dropped */
function ptClean(cls,s){
  if(typeof s!=='string')return '';s=s.replace(/[^A-Za-z0-9_-]/g,'').slice(0,PTLEN);
  const seen=new Set([PT.root[cls]]),q=[PT.root[cls]];
  while(q.length){const a=q.shift();for(const b of PT.adj[a])if(!seen.has(b)&&ptHas(s,b)&&ptOk(cls,b)){seen.add(b);q.push(b)}}
  let o='';for(const i of seen)if(i!==PT.root[cls])o=ptWith(o,i,true);return o;
}
const ptNext=(cls,s,i)=>ptOk(cls,i)&&!ptHas(s,i)&&PT.adj[i].some(j=>j===PT.root[cls]||ptHas(s,j));
function ptCanDrop(cls,s,i){if(!ptHas(s,i))return false;const t=ptWith(s,i,false);return ptList(ptClean(cls,t)).length===ptList(t).length}
/* hero levels: every wave cleared gives the hero who played it experience equal to the wave number */
const hxNeed=l=>50+3*l;
function heroLv(xp){let l=1;xp=Math.max(0,xp||0);while(l<999&&xp>=hxNeed(l)){xp-=hxNeed(l);l++}return [l,xp,hxNeed(l)]}
function nodeText(n){
  const out=n.st.map(([k,v])=>PSTAT[k][0].replace('{v}',v)+(k==='frz'&&v!==1?'s':''));
  if(n.tal)out.push(`Start every run with a rank of ${TAL[n.tal].name}: ${TAL[n.tal].desc(1)}`);
  if(n.fx)out.push(PFX[n.fx].txt);
  return out.map(t=>t.trim().replace(/\.+$/,'')).join('. ')+'.';
}
/* add a hero's tree to its numbers */
function ptApply(s,p){
  const str=p.meta&&p.meta.p?p.meta.p[p.cls]:'';if(!str)return;
  for(const i of ptList(str)){const n=PT.n[i];if(n.cls!==undefined&&n.cls!==p.cls)continue;for(const [k,v] of n.st)PSTAT[k][1](s,v);if(n.fx)PFX[n.fx].ap(s)}
}
function ptTal(p){const o={},str=p.meta&&p.meta.p?p.meta.p[p.cls]:'';if(!str)return o;for(const i of ptList(str)){const n=PT.n[i];if(n.tal&&n.cls===p.cls)o[n.tal]=(o[n.tal]||0)+1}return o}

/* ===== 02-art.js ===== */
/* ---------- sprites ---------- */
const cv=$('#cv'),ctx=cv.getContext('2d');
const fog=document.createElement('canvas'),fctx=fog.getContext('2d');
function glow(col){
  const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
  const r=g.createRadialGradient(32,32,0,32,32,32);
  r.addColorStop(0,col);r.addColorStop(0.35,col.replace(/[\d.]+\)$/,m=>(parseFloat(m)*0.45).toFixed(2)+')'));r.addColorStop(1,'rgba(0,0,0,0)');
  g.fillStyle=r;g.fillRect(0,0,64,64);return c;
}
const G={warm:glow('rgba(255,236,200,0.55)'),mint:glow('rgba(125,255,190,0.8)'),violet:glow('rgba(197,139,255,0.85)'),
  pink:glow('rgba(255,140,170,0.85)'),spit:glow('rgba(200,255,100,0.8)'),ember:glow('rgba(255,205,175,0.9)'),white:glow('rgba(235,250,255,0.9)'),
  fire:glow('rgba(255,150,70,0.9)'),cold:glow('rgba(150,230,255,0.9)'),shock:glow('rgba(255,245,130,0.95)'),poison:glow('rgba(160,235,90,0.85)'),
  gold:glow('rgba(255,215,110,0.95)'),red:glow('rgba(255,90,110,0.85)')};
PCOL.forEach((c,i)=>{G['p'+i]=glow(c.glow)});
const ELG={1:G.fire,2:G.cold,4:G.shock,8:G.poison};
const EG={shade:glow('rgba(190,255,225,0.7)'),brute:glow('rgba(255,140,90,0.75)'),spitter:G.spit,moth:glow('rgba(230,220,255,0.6)'),boss:glow('rgba(255,235,245,0.75)'),bloat:G.poison,splitter:glow('rgba(210,190,255,0.7)'),mite:glow('rgba(190,255,225,0.6)')};
const EYES={
  shade:{c:'#c8ffe6',p:[[-0.32,-0.2],[0.32,-0.2]],s:0.13},mite:{c:'#c8ffe6',p:[[-0.32,-0.2],[0.32,-0.2]],s:0.16},
  brute:{c:'#ff8a5c',p:[[-0.28,-0.3],[0.28,-0.3]],s:0.09},spitter:{c:'#d8ff6a',p:[[0,-0.25]],s:0.24},
  moth:{c:'#efe6ff',p:[[-0.12,-0.95],[0.12,-0.95]],s:0.1},bloat:{c:'#e6ff9a',p:[[-0.25,-0.35],[0.25,-0.35]],s:0.1},
  splitter:{c:'#e6dcff',p:[[-0.36,-0.15],[0,-0.3],[0.36,-0.15]],s:0.1},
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
const lin=(g,r,a,b)=>{const gr=g.createLinearGradient(-r,-r,r,r);gr.addColorStop(0,a);gr.addColorStop(1,b);return gr};
const dShade=(a,b,rim)=>(g,r)=>{
  g.beginPath();g.moveTo(-r*0.85,-r*0.1);g.arc(0,-r*0.15,r*0.85,Math.PI,0);
  g.quadraticCurveTo(r*0.95,r*0.55,r*0.55,r*1.05);g.lineTo(r*0.3,r*0.7);g.lineTo(r*0.05,r*1.15);g.lineTo(-r*0.2,r*0.72);g.lineTo(-r*0.5,r*1.05);
  g.quadraticCurveTo(-r*0.95,r*0.55,-r*0.85,-r*0.1);g.closePath();
  g.fillStyle=lin(g,r,a,b);g.fill();
  shade(g,()=>g.ellipse(r*0.6,r*0.4,r*0.7,r*1.1,-0.4,0,TAU));
  g.strokeStyle=rim;g.lineWidth=r*0.1;g.lineCap='round';g.beginPath();g.arc(0,-r*0.15,r*0.72,Math.PI*1.08,Math.PI*1.45);g.stroke();
};
function dBrute(g,r){
  g.fillStyle='#d6c8ae';
  for(const s of [-1,1]){g.beginPath();g.moveTo(s*r*0.3,-r*0.6);g.quadraticCurveTo(s*r*0.95,-r*0.9,s*r*0.8,-r*1.3);g.quadraticCurveTo(s*r*0.62,-r*0.92,s*r*0.08,-r*0.72);g.closePath();g.fill()}
  g.fillStyle='#1d1022';
  for(const s of [-1,1]){g.beginPath();g.ellipse(s*r*0.88,r*0.38,r*0.28,r*0.42,s*0.35,0,TAU);g.fill()}
  g.beginPath();g.moveTo(-r*0.92,r*0.72);g.bezierCurveTo(-r*1.05,-r*0.35,-r*0.55,-r*0.95,0,-r*0.92);
  g.bezierCurveTo(r*0.55,-r*0.95,r*1.05,-r*0.35,r*0.92,r*0.72);g.quadraticCurveTo(0,r*0.98,-r*0.92,r*0.72);g.closePath();
  g.fillStyle=lin(g,r,'#553559','#160b19');g.fill();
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
  g.beginPath();g.arc(0,-r*0.2,r*0.8,0,TAU);g.fillStyle=lin(g,r,'#62763a','#141a0a');g.fill();
  shade(g,()=>g.arc(r*0.45,r*0.15,r*0.75,0,TAU));
  g.strokeStyle='#a6c066';g.lineWidth=r*0.08;g.beginPath();g.arc(0,-r*0.2,r*0.7,Math.PI*1.05,Math.PI*1.45);g.stroke();
  g.fillStyle='#0a0d05';g.beginPath();g.ellipse(0,-r*0.25,r*0.4,r*0.32,0,0,TAU);g.fill();
}
/* bloat: a swollen sac of poison that bursts when it dies */
function dBloat(g,r){
  g.beginPath();g.ellipse(0,0,r,r*0.92,0,0,TAU);g.fillStyle=lin(g,r,'#6f8a3a','#1a240b');g.fill();
  shade(g,()=>g.ellipse(r*0.5,r*0.35,r*0.8,r*0.9,-0.4,0,TAU));
  g.fillStyle='rgba(200,255,120,0.35)';for(const [x,y,s] of [[-0.4,-0.3,0.18],[0.35,0.1,0.14],[-0.1,0.4,0.12],[0.2,-0.5,0.1]]){g.beginPath();g.arc(x*r,y*r,s*r,0,TAU);g.fill()}
  g.strokeStyle='#b8d878';g.lineWidth=r*0.06;g.beginPath();g.ellipse(0,0,r*0.9,r*0.82,0,Math.PI*1.1,Math.PI*1.45);g.stroke();
  g.fillStyle='#0b1004';g.beginPath();g.ellipse(0,r*0.2,r*0.3,r*0.12,0,0,TAU);g.fill();
}
/* splitter: three shades huddled into one, which come apart when it dies */
function dSplit(g,r){
  for(const [x,y,s] of [[-0.42,0.15,0.6],[0.42,0.15,0.6],[0,-0.25,0.7]]){g.save();g.translate(x*r,y*r);dShade('#4b3a7a','#160d29','#9b88d8')(g,r*s);g.restore()}
}
const dBoss=B=>(g,r)=>{
  for(const [tx,ty,a] of BOSS_TIPS){
    g.strokeStyle='#2b1b26';g.lineWidth=r*0.1;g.lineCap='round';g.beginPath();g.moveTo(Math.cos(a)*r*0.7,Math.sin(a)*r*0.7);g.lineTo(tx*r,ty*r);g.stroke();
    g.fillStyle='#e2d8c6';g.beginPath();g.ellipse(Math.cos(a)*r*0.86,Math.sin(a)*r*0.86,r*0.09,r*0.13,a+Math.PI/2,0,TAU);g.fill();
  }
  g.beginPath();g.ellipse(0,0,r,r*0.88,0,0,TAU);g.fillStyle=lin(g,r,B.a,B.b);g.fill();
  g.save();g.clip();g.fillStyle='rgba(0,0,0,0.3)';g.beginPath();g.ellipse(r*0.55,r*0.3,r*0.75,r*0.9,-0.4,0,TAU);g.fill();
  g.fillStyle='#e6dccb';
  for(let i=0;i<7;i++){const x=(i-3)*r*0.26,top=-r*0.88*Math.sqrt(1-(x/r)**2),len=r*(0.12+0.1*(i%3));
    g.beginPath();g.moveTo(x-r*0.1,top-2);g.lineTo(x+r*0.1,top-2);g.lineTo(x+r*0.06,top+len);g.arc(x,top+len,r*0.06,0,Math.PI);g.closePath();g.fill()}
  g.restore();
  g.strokeStyle='rgba(255,255,255,0.25)';g.lineWidth=r*0.05;g.beginPath();g.ellipse(0,0,r*0.94,r*0.82,0,Math.PI*1.1,Math.PI*1.45);g.stroke();
  g.fillStyle='#070207';g.beginPath();g.ellipse(0,r*0.38,r*0.55,r*0.24,0,0,TAU);g.fill();
  g.fillStyle='#efe5d4';
  for(let i=0;i<7;i++){const x=-r*0.42+i*r*0.14;
    g.beginPath();g.moveTo(x-r*0.05,r*0.19);g.lineTo(x+r*0.05,r*0.19);g.lineTo(x,r*0.31);g.fill();
    g.beginPath();g.moveTo(x-r*0.04,r*0.58);g.lineTo(x+r*0.04,r*0.58);g.lineTo(x,r*0.48);g.fill()}
};
/* summons: eyes in their summoner's colour */
const eyesOf=(g,r,slot,y,sp,sz)=>{g.fillStyle=PCOL[slot].light;for(const s of [-1,1]){g.beginPath();g.arc(s*r*sp,y*r,r*sz,0,TAU);g.fill()}};
const dMoss=slot=>(g,r)=>{
  g.fillStyle='#10241a';for(const s of [-1,1]){g.beginPath();g.ellipse(s*r*0.45,r*0.78,r*0.3,r*0.2,0,0,TAU);g.fill()}
  g.beginPath();g.ellipse(0,0,r,r*0.86,0,0,TAU);g.fillStyle=lin(g,r,'#5d9e5c','#1b3d26');g.fill();
  shade(g,()=>g.ellipse(r*0.5,r*0.35,r*0.7,r*0.8,-0.4,0,TAU));
  g.fillStyle='#8fe39a';
  for(const [a,l] of [[-0.5,0.9],[0,1.1],[0.5,0.9]]){g.save();g.translate(Math.sin(a)*r*0.4,-r*0.75);g.rotate(a);g.beginPath();g.ellipse(0,-r*0.35*l,r*0.18,r*0.42*l,0,0,TAU);g.fill();g.restore()}
  g.fillStyle='#0b140d';g.beginPath();g.ellipse(0,r*0.05,r*0.62,r*0.36,0,0,TAU);g.fill();
  eyesOf(g,r,slot,0.03,0.27,0.15);
};
const dHulk=slot=>(g,r)=>{
  g.fillStyle='#21160d';for(const s of [-1,1]){g.beginPath();g.ellipse(s*r*0.42,r*0.85,r*0.26,r*0.18,0,0,TAU);g.fill()}
  g.strokeStyle='#3b2a19';g.lineWidth=r*0.24;g.lineCap='round';for(const s of [-1,1]){g.beginPath();g.moveTo(s*r*0.6,-r*0.2);g.quadraticCurveTo(s*r*1.05,r*0.2,s*r*0.85,r*0.6);g.stroke()}
  g.beginPath();g.moveTo(-r*0.7,r*0.8);g.lineTo(-r*0.8,-r*0.4);g.quadraticCurveTo(0,-r*1.05,r*0.8,-r*0.4);g.lineTo(r*0.7,r*0.8);g.closePath();
  g.fillStyle=lin(g,r,'#6b4f33','#24170c');g.fill();
  g.strokeStyle='rgba(0,0,0,0.35)';g.lineWidth=r*0.05;for(let i=-2;i<=2;i++){g.beginPath();g.moveTo(i*r*0.22,-r*0.6);g.lineTo(i*r*0.25,r*0.75);g.stroke()}
  g.fillStyle='#5aa860';for(const [x,y] of [[-0.5,-0.7],[0,-0.95],[0.5,-0.7],[0.25,-0.85]]){g.beginPath();g.arc(x*r,y*r,r*0.2,0,TAU);g.fill()}
  g.fillStyle='#120a05';g.beginPath();g.ellipse(0,-r*0.25,r*0.42,r*0.2,0,0,TAU);g.fill();
  eyesOf(g,r,slot,-0.27,0.2,0.09);
};
const dSpore=slot=>(g,r)=>{
  g.fillStyle='#2b1f2c';for(const s of [-1,1]){g.beginPath();g.ellipse(s*r*0.35,r*0.8,r*0.2,r*0.14,0,0,TAU);g.fill()}
  g.fillStyle='#ece3cf';g.fillRect(-r*0.35,-r*0.1,r*0.7,r*0.85);
  g.beginPath();g.ellipse(0,-r*0.2,r,r*0.7,0,Math.PI,0);g.fillStyle=lin(g,r,'#9bd35c','#3f6b1e');g.fill();
  g.fillStyle='#e8ffc0';for(const [x,y] of [[-0.5,-0.45],[0.1,-0.7],[0.55,-0.4]]){g.beginPath();g.arc(x*r,y*r,r*0.12,0,TAU);g.fill()}
  eyesOf(g,r,slot,0.25,0.17,0.12);
};
const dTurret=slot=>(g,r)=>{
  g.fillStyle='#2a2420';g.beginPath();g.moveTo(-r*0.9,r*0.9);g.lineTo(-r*0.5,r*0.2);g.lineTo(r*0.5,r*0.2);g.lineTo(r*0.9,r*0.9);g.closePath();g.fill();
  g.fillStyle='#6b5a44';g.fillRect(-r*0.18,-r*0.6,r*0.36,r*0.9);
  g.beginPath();g.arc(0,-r*0.7,r*0.48,0,TAU);g.fillStyle=lin(g,r,'#b8a27a','#4a3a24');g.fill();
  g.strokeStyle=PCOL[slot].main;g.lineWidth=r*0.12;g.beginPath();g.arc(0,-r*0.7,r*0.3,0,TAU);g.stroke();
  g.fillStyle='#fff7c0';g.beginPath();g.arc(0,-r*0.7,r*0.14,0,TAU);g.fill();
};
const dTreant=slot=>(g,r)=>{
  g.fillStyle='#2f5f36';for(const [x,y,s] of [[-0.6,-0.75,0.45],[0,-1.0,0.55],[0.6,-0.75,0.45],[-0.3,-0.55,0.4],[0.3,-0.55,0.4]]){g.beginPath();g.arc(x*r,y*r,s*r,0,TAU);g.fill()}
  g.fillStyle='#5fb36a';for(const [x,y,s] of [[-0.55,-0.85,0.2],[0.1,-1.15,0.22],[0.6,-0.85,0.18]]){g.beginPath();g.arc(x*r,y*r,s*r,0,TAU);g.fill()}
  dHulk(slot)(g,r*0.85);
};
const SPR={shade:makeSpr(14,dShade('#5a3478','#1c0d29','#a57bd0')),mite:makeSpr(9,dShade('#5a3478','#1c0d29','#a57bd0')),brute:makeSpr(26,dBrute),spitter:makeSpr(15,dSpit),
  bloat:makeSpr(22,dBloat),splitter:makeSpr(19,dSplit),boss:BOSSES.map(B=>makeSpr(58,dBoss(B))),
  moss:PCOL.map((c,i)=>makeSpr(9,dMoss(i))),hulk:PCOL.map((c,i)=>makeSpr(20,dHulk(i))),spore:PCOL.map((c,i)=>makeSpr(8,dSpore(i))),
  turret:PCOL.map((c,i)=>makeSpr(13,dTurret(i))),treant:PCOL.map((c,i)=>makeSpr(34,dTreant(i)))};

/* ---------- heroes: one hooded figure, each class with its own gear ---------- */
function drawHero(g,x,y,cls,slot,face,walk,s,down){
  const C=PCOL[slot]||PCOL[0],st=Math.sin(walk*11),b=down?0:st*1.4;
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
  g.lineCap='round';
  if(cls===0){g.fillStyle='#cdbb98';g.beginPath();g.arc(9,-3+b,7.5,0,TAU);g.fill();g.strokeStyle='#5c4b35';g.lineWidth=2;g.stroke();g.fillStyle='#5c4b35';g.beginPath();g.arc(9,-3+b,2,0,TAU);g.fill()}
  else if(cls===1){g.strokeStyle='#7a5b3e';g.lineWidth=2.4;g.beginPath();g.moveTo(11,10+b);g.lineTo(11,-30+b);g.stroke();g.fillStyle='#fff3c9';g.beginPath();g.arc(11,-32+b,3.2,0,TAU);g.fill()}
  else if(cls===2){g.strokeStyle='#8a6a44';g.lineWidth=2.4;g.beginPath();g.arc(6,-4+b,12,-1.1,1.1);g.stroke();
    g.strokeStyle='#e8e2d0';g.lineWidth=0.8;g.beginPath();g.moveTo(6+12*Math.cos(-1.1),-4+b+12*Math.sin(-1.1));g.lineTo(6+12*Math.cos(1.1),-4+b+12*Math.sin(1.1));g.stroke()}
  else if(cls===3){g.strokeStyle='#5a4a3a';g.lineWidth=2;g.beginPath();g.moveTo(8,8+b);g.lineTo(12,-24+b);g.lineTo(17.5,-22+b);g.stroke();
    g.fillStyle='#3a3026';g.fillRect(14,-21+b,7,9);g.fillStyle='#fff1c4';g.fillRect(15.5,-19.5+b,4,6)}
  else if(cls===4){g.fillStyle='#3d7a4c';g.beginPath();g.moveTo(-10,-12+b);g.quadraticCurveTo(0,-5+b,10,-12+b);g.lineTo(9,-7+b);g.quadraticCurveTo(0,0+b,-9,-7+b);g.closePath();g.fill();
    g.strokeStyle='#4d3a26';g.lineWidth=2.4;g.beginPath();g.moveTo(10,10+b);g.quadraticCurveTo(13,-10+b,10,-26+b);g.quadraticCurveTo(15,-31+b,16,-25+b);g.stroke();
    g.fillStyle='#7ee89a';g.beginPath();g.ellipse(6.5,-30+b,3.4,1.8,-0.6,0,TAU);g.fill();g.beginPath();g.ellipse(13.5,-32+b,3.4,1.8,0.6,0,TAU);g.fill();
    g.fillStyle='#e2ffe9';g.beginPath();g.arc(10.3,-28.5+b,2.6,0,TAU);g.fill()}
  else if(cls===5){g.fillStyle='#d8f3ff';g.beginPath();g.moveTo(-7,-28+b);g.lineTo(-4,-34+b);g.lineTo(-1,-28+b);g.lineTo(2,-35+b);g.lineTo(5,-28+b);g.closePath();g.fill();
    g.strokeStyle='#8fb6c8';g.lineWidth=2.2;g.beginPath();g.moveTo(12,10+b);g.lineTo(12,-24+b);g.stroke();
    g.fillStyle='#bff0ff';g.beginPath();g.moveTo(12,-36+b);g.lineTo(15.5,-28+b);g.lineTo(12,-22+b);g.lineTo(8.5,-28+b);g.closePath();g.fill()}
  else if(cls===6){g.strokeStyle='#3c3a4a';g.lineWidth=2.4;g.beginPath();g.moveTo(11,10+b);g.lineTo(11,-24+b);g.stroke();
    g.strokeStyle='#fff27a';g.lineWidth=2;g.beginPath();g.moveTo(8,-34+b);g.lineTo(13,-29+b);g.lineTo(9,-28+b);g.lineTo(14,-22+b);g.stroke();
    g.fillStyle='rgba(255,242,122,0.5)';g.beginPath();g.arc(11,-28+b,4,0,TAU);g.fill()}
  else if(cls===7){g.fillStyle='#e8e0cc';g.beginPath();g.moveTo(-1,-22+b);g.quadraticCurveTo(4,-18+b,9,-17+b);g.quadraticCurveTo(4,-14+b,-1,-16+b);g.closePath();g.fill();
    g.fillStyle='#4c3b2b';g.fillRect(9,-6+b,3,4);g.fillStyle='#9be05a';g.beginPath();g.arc(10.5,2+b,5,0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,0.4)';g.beginPath();g.arc(9,0.5+b,1.6,0,TAU);g.fill()}
  else if(cls===8){g.fillStyle='#d9dde6';for(const [ox,oy,rot] of [[10,-6,0.4],[-11,-2,-0.6]]){g.save();g.translate(ox,oy+b);g.rotate(rot+walk*6);
      g.beginPath();for(let i=0;i<4;i++){const a=i*TAU/4;g.lineTo(Math.cos(a)*6,Math.sin(a)*6);g.lineTo(Math.cos(a+0.6)*2.5,Math.sin(a+0.6)*2.5)}g.closePath();g.fill();g.restore()}
    g.fillStyle='#2a1d1d';g.fillRect(-9,-13+b,18,3)}
  else if(cls===10){g.fillStyle='#4a3a2a';g.fillRect(-14,-16+b,4,15);g.fillStyle='#d8d0c0';for(let i=0;i<3;i++)g.fillRect(-14+i*1.4,-20+b,1,4);
    g.strokeStyle='#6b5236';g.lineWidth=2.4;g.beginPath();g.arc(4,-7+b,19,-1.25,1.25);g.stroke();
    g.strokeStyle='#e8e2d0';g.lineWidth=0.8;g.beginPath();g.moveTo(4+19*Math.cos(-1.25),-7+b+19*Math.sin(-1.25));g.lineTo(4+19*Math.cos(1.25),-7+b+19*Math.sin(1.25));g.stroke();
    g.fillStyle='#e6ecff';g.beginPath();g.arc(-1,-26+b,4.6,Math.PI*0.3,Math.PI*1.7);g.arc(1.4,-26+b,3.7,Math.PI*1.6,Math.PI*0.4,true);g.closePath();g.fill()}
  else if(cls===11){g.fillStyle='#e0b85a';g.beginPath();g.moveTo(-9,-13+b);g.quadraticCurveTo(0,-8+b,9,-13+b);g.lineTo(8,-9+b);g.quadraticCurveTo(0,-4+b,-8,-9+b);g.closePath();g.fill();
    g.beginPath();g.moveTo(-8,-11+b);g.quadraticCurveTo(-14+st*2,-4+b,-12+st*2,4+b);g.lineTo(-9+st*2,3+b);g.quadraticCurveTo(-10,-4+b,-5,-10+b);g.closePath();g.fill();
    g.strokeStyle='#c9a24a';g.lineWidth=2.2;g.beginPath();g.moveTo(9,4+b);g.quadraticCurveTo(5,-6+b,8,-14+b);g.moveTo(17,4+b);g.quadraticCurveTo(21,-6+b,18,-14+b);g.moveTo(8,4+b);g.lineTo(18,4+b);g.moveTo(7,-11+b);g.lineTo(19,-11+b);g.stroke();
    g.strokeStyle='rgba(255,250,230,0.85)';g.lineWidth=0.7;g.beginPath();for(let i=0;i<3;i++){g.moveTo(11+i*2,-11+b);g.lineTo(11+i*2,4+b)}g.stroke();
    g.fillStyle='rgba(255,236,170,0.9)';g.beginPath();g.arc(-4,-30+b+Math.sin(walk*5)*1.5,1.8,0,TAU);g.fill();g.fillRect(-2.6,-37+b+Math.sin(walk*5)*1.5,0.9,7)}
  else{g.fillStyle='#8a6a3a';g.fillRect(-12,-12+b,7,10);g.fillStyle='#c9a66b';g.fillRect(-11,-11+b,5,3);
    g.strokeStyle='#5c5040';g.lineWidth=2.6;g.beginPath();g.moveTo(8,8+b);g.lineTo(14,-14+b);g.stroke();
    g.fillStyle='#a8a8b0';g.fillRect(11,-20+b,8,6);g.fillStyle='#fff27a';g.beginPath();g.arc(-2,-26+b,2.2,0,TAU);g.fill()}
  g.restore();
}

/* ground tile and scattered scenery */
function makeGround(A){
  const T=256,c=document.createElement('canvas');c.width=c.height=T;const g=c.getContext('2d');
  g.fillStyle=A.g;g.fillRect(0,0,T,T);
  let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
  const wrap=(fn,x,y)=>{for(const dx of [-T,0,T])for(const dy of [-T,0,T])fn(x+dx,y+dy)};
  for(let i=0;i<14;i++){const x=r()*T,y=r()*T,rr=16+r()*56,col=r()<0.5?A.sp[0]:A.sp[1];
    wrap((X,Y)=>{g.fillStyle=col;g.beginPath();g.ellipse(X,Y,rr,rr*0.6,0,0,TAU);g.fill()},x,y)}
  for(let i=0;i<80;i++){const x=r()*T,y=r()*T,col=r()<0.5?A.gr[0]:A.gr[1],h=4+r()*4;
    wrap((X,Y)=>{g.strokeStyle=col;g.lineWidth=1.3;g.beginPath();for(let k=-1;k<=1;k++){g.moveTo(X+k*2,Y);g.lineTo(X+k*4,Y-h+Math.abs(k)*1.5)}g.stroke()},x,y)}
  for(let i=0;i<10;i++){const x=r()*T,y=r()*T,sz=1.5+r()*2.5;
    wrap((X,Y)=>{g.fillStyle=A.pb[0];g.beginPath();g.ellipse(X,Y,sz,sz*0.7,0,0,TAU);g.fill();g.fillStyle=A.pb[1];g.fillRect(X-sz*0.5,Y-sz*0.5,sz*0.6,sz*0.4)},x,y)}
  for(let i=0;i<9;i++){const x=r()*T,y=r()*T,col=r()<0.6?A.fl[0]:A.fl[1];
    wrap((X,Y)=>{g.fillStyle=col;g.beginPath();g.arc(X,Y,1.6,0,TAU);g.fill()},x,y)}
  return ctx.createPattern(c,'repeat');
}
/* one ground pattern for each area, made the first time it is needed */
const GRND=[];const groundFor=a=>GRND[a]||(GRND[a]=makeGround(AREAS[a]||AREAS[0]));
function hash(x,y,i){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(i+7,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296}
const shroomsVis=[];
function decor(x0,y0,x1,y1,a){
  const C=300,A=AREAS[a|0]||AREAS[0],odd=[stump,reeds,pillar,crystal,crater][a|0]||stump;
  for(let cx=Math.floor(x0/C)-1;cx<=Math.floor(x1/C);cx++)for(let cy=Math.floor(y0/C)-1;cy<=Math.floor(y1/C);cy++){
    if(hash(cx,cy,0)<0.45)continue;
    const k=hash(cx,cy,1),x=(cx+0.15+0.7*hash(cx,cy,2))*C,y=(cy+0.15+0.7*hash(cx,cy,3))*C;
    if(x<x0-90||x>x1+90||y<y0-90||y>y1+90)continue;
    if(k<0.4)rocks(x,y,cx,cy,A);else if(k<0.72)shrooms(x,y,cx,cy,A);else odd(x,y,cx,cy);
  }
}
function rocks(x,y,cx,cy,A){
  const n=2+(hash(cx,cy,5)*3|0);
  for(let i=0;i<n;i++){const rx=x+(hash(cx,cy,10+i)-0.5)*60,ry=y+(hash(cx,cy,20+i)-0.5)*30,s=10+hash(cx,cy,30+i)*16;
    ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(rx+3,ry+s*0.45,s*1.05,s*0.35,0,0,TAU);ctx.fill();
    ctx.fillStyle=A.rk[0];ctx.beginPath();ctx.ellipse(rx,ry,s,s*0.7,0,0,TAU);ctx.fill();
    ctx.fillStyle=A.rk[1];ctx.beginPath();ctx.ellipse(rx+s*0.25,ry+s*0.15,s*0.72,s*0.48,0,0,TAU);ctx.fill();
    ctx.strokeStyle=A.rk[2];ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(rx,ry,s*0.88,s*0.58,0,Math.PI*1.05,Math.PI*1.6);ctx.stroke()}
}
function shrooms(x,y,cx,cy,A){
  const n=3+(hash(cx,cy,6)*4|0);
  for(let i=0;i<n;i++){const a=i/n*TAU+hash(cx,cy,7)*3,mx=x+Math.cos(a)*26,my=y+Math.sin(a)*14,s=3+hash(cx,cy,40+i)*3;
    ctx.fillStyle='#cfc6b0';ctx.fillRect(mx-1,my-s,2,s+1);
    ctx.fillStyle=A.cap;ctx.beginPath();ctx.ellipse(mx,my-s,s*1.2,s*0.8,0,Math.PI,0);ctx.fill();
    shroomsVis.push([mx,my-s])}
}
function stump(x,y){
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(x+5,y+9,24,7,0,0,TAU);ctx.fill();
  ctx.fillStyle='#33261d';ctx.fillRect(x-16,y-10,32,18);ctx.beginPath();ctx.ellipse(x,y+8,16,5,0,0,TAU);ctx.fill();
  ctx.fillStyle='#261c15';ctx.fillRect(x+5,y-10,11,18);
  ctx.fillStyle='#4a3828';ctx.beginPath();ctx.ellipse(x,y-10,16,6,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#2a1f17';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(x,y-10,9,3.2,0,0,TAU);ctx.stroke();
}
/* the odd piece of scenery each area has instead of a tree stump */
function reeds(x,y,cx,cy){
  ctx.fillStyle='rgba(6,22,20,0.6)';ctx.beginPath();ctx.ellipse(x,y+6,30,9,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#4f7a4a';ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<9;i++){const rx=x-22+i*5.5,h=18+hash(cx,cy,60+i)*22,b=(hash(cx,cy,70+i)-0.5)*8;ctx.moveTo(rx,y+6);ctx.quadraticCurveTo(rx+b*0.5,y+6-h*0.6,rx+b,y+6-h)}ctx.stroke();
  ctx.fillStyle='#6b4a2e';for(let i=0;i<3;i++){const rx=x-14+i*13+(hash(cx,cy,80+i)-0.5)*6,h=26+hash(cx,cy,90+i)*14;ctx.fillRect(rx-2,y+6-h,4,9)}
}
function pillar(x,y,cx,cy){
  const h=26+hash(cx,cy,61)*34;
  ctx.fillStyle='rgba(0,0,0,0.3)';ctx.beginPath();ctx.ellipse(x+6,y+8,26,7,0,0,TAU);ctx.fill();
  ctx.fillStyle='#4a3f37';ctx.fillRect(x-13,y-h,26,h+6);ctx.fillStyle='#3a312b';ctx.fillRect(x+4,y-h,9,h+6);
  ctx.fillStyle='#5e5148';ctx.beginPath();ctx.moveTo(x-15,y-h);ctx.lineTo(x-6,y-h-8);ctx.lineTo(x+3,y-h-3);ctx.lineTo(x+15,y-h-9);ctx.lineTo(x+15,y-h);ctx.closePath();ctx.fill();
  ctx.strokeStyle='#2a221d';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x-6,y-h*0.7);ctx.lineTo(x-2,y-h*0.45);ctx.lineTo(x-7,y-h*0.2);ctx.stroke();
  ctx.fillStyle='#5a4c42';ctx.beginPath();ctx.ellipse(x+24,y+4,9,5,0.3,0,TAU);ctx.fill();
}
function crystal(x,y,cx,cy){
  ctx.fillStyle='rgba(0,0,0,0.25)';ctx.beginPath();ctx.ellipse(x+4,y+7,22,6,0,0,TAU);ctx.fill();
  for(let i=0;i<4;i++){const ox=(i-1.5)*9,h=18+hash(cx,cy,62+i)*26,t=(hash(cx,cy,72+i)-0.5)*10;
    ctx.fillStyle=i%2?'#8fc4e0':'#b8e4f8';ctx.beginPath();ctx.moveTo(x+ox-5,y+6);ctx.lineTo(x+ox+t,y+6-h);ctx.lineTo(x+ox+5,y+6);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(255,255,255,0.5)';ctx.beginPath();ctx.moveTo(x+ox-2,y+4);ctx.lineTo(x+ox+t*0.9,y+4-h*0.9);ctx.lineTo(x+ox,y+4);ctx.closePath();ctx.fill()}
}
function crater(x,y,cx,cy){
  const s=22+hash(cx,cy,63)*16;
  ctx.fillStyle='#120f1c';ctx.beginPath();ctx.ellipse(x,y,s,s*0.55,0,0,TAU);ctx.fill();
  ctx.strokeStyle='#4a3f6a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,s,s*0.55,0,Math.PI*0.9,Math.PI*2.1);ctx.stroke();
  ctx.fillStyle='#d8c8ff';ctx.beginPath();ctx.arc(x+(hash(cx,cy,64)-0.5)*s*0.6,y+2,2.2,0,TAU);ctx.fill();
}
function drawPortrait(c,cls,slot,big){
  const w=c.width,h=c.height,g=c.getContext('2d');g.clearRect(0,0,w,h);
  const r=g.createRadialGradient(w/2,h*0.57,4,w/2,h*0.57,w/2);r.addColorStop(0,'rgba(255,240,210,0.32)');r.addColorStop(1,'rgba(255,240,210,0)');
  g.fillStyle=r;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,0.35)';g.beginPath();g.ellipse(w/2,h*0.85,w*0.2,h*0.055,0,0,TAU);g.fill();
  drawHero(g,w/2,h*0.67,cls,slot,1,0,w/60,false);
}
/* the app icon: a lantern among two pairs of eyes */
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

/* ===== 03-save.js ===== */
/* ---------- saved progress ----------
   Gold, armory ranks, talent points and the talent tree belong to the person playing on this computer.
   They are kept in this browser or app, and on claude.ai also in the page's private per-person storage. */
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',B64I={};for(let i=0;i<64;i++)B64I[B64[i]]=i;
const PKEY='lanternfall-profile';
const PF0=()=>({v:3,t:0,gold:150,arm:{},tp:0,tree:{},best:0,bestR:0,bestH:0,rm:0,tut:0,runs:0,wv:0,mut:[],hx:CLASSES.map(()=>0),pt:{},bell:0,set:{shake:1,nums:1,auto:0,split:1,mus:60,gfx:0,tips:1}});
let PF=PF0(),pfRef=null,pfBusy=false,pfAgain=false,pfTimer=0,pfNote='';
function pfClean(o){
  const p=PF0();if(!o||typeof o!=='object')return p;
  p.t=Number(o.t)||0;p.gold=Math.max(0,Math.floor(Number(o.gold)||0));p.tp=clamp(Math.floor(Number(o.tp)||0),0,999);
  p.best=clamp(Math.floor(Number(o.best)||0),0,9999);p.runs=clamp(Math.floor(Number(o.runs)||0),0,1e6);
  p.bestR=clamp(Math.floor(Number(o.bestR)||0),0,9999);p.bestH=clamp(Math.floor(Number(o.bestH)||0),0,9999);p.rm=clamp(Number(o.rm)|0,0,2);
  /* the first-run tips are for new players: a save that has played before starts with them done */
  p.tut='tut' in o?clamp(Number(o.tut)|0,0,99):p.runs>0?99:0;
  if(o.arm&&typeof o.arm==='object')for(const id of AIDS)p.arm[id]=clamp(Math.floor(Number(o.arm[id])||0),0,9999);
  p.wv=clamp(Math.floor(Number(o.wv)||0),0,1e7);p.bell=o.bell?1:0;
  /* a talent point for every 25 waves ever survived here: saves from when it took 50 get the points they are now owed */
  p.tp=clamp(Math.max(p.tp,Math.floor(p.wv/TP_WAVES)),0,999);
  /* before version 3, hero experience was every bit of light gathered; it now comes from waves cleared.
     The square root of the old total comes out close to what the same runs earn now. */
  const old=(Number(o.v)||1)<3;
  if(Array.isArray(o.hx))CLASSES.forEach((c,i)=>{const v=Math.max(0,Number(o.hx[i])||0);p.hx[i]=Math.floor(old?Math.sqrt(v):v)});
  if(o.pt&&typeof o.pt==='object')CLASSES.forEach((c,i)=>{const v=ptClean(i,o.pt[i]);if(!v)return;
    if(ptList(v).length>heroLv(p.hx[i])[0]-1){if(old)pfNote='Passive points were recounted for the new rules, and trees with too few points were handed back to spend again.';return}
    p.pt[i]=v});
  if(o.tree&&typeof o.tree==='object')for(const id in TNODE)p.tree[id]=clamp(Math.floor(Number(o.tree[id])||0),0,TNODE[id].max);
  if(Array.isArray(o.mut))p.mut=o.mut.filter(k=>MUT[k]).slice(0,MKEYS.length);
  if(o.set&&typeof o.set==='object')for(const k in p.set)if(k in o.set)p.set[k]=k==='mus'?clamp(Math.round(Number(o.set[k])||0),0,100):k==='gfx'?clamp(Number(o.set[k])|0,0,2):o.set[k]?1:0;
  return p;
}
try{const raw=localStorage.getItem(PKEY);if(raw)PF=pfClean(JSON.parse(raw))}catch(e){}
/* start over: everything earned goes, the settings stay */
function pfReset(){const set={...PF.set};PF=PF0();PF.set=set;PF.t=Date.now();pfNote='';if(pfTimer){clearTimeout(pfTimer);pfTimer=0}pfWrite()}
/* call after any change: saves a moment later, one write at a time */
function pfSave(){PF.t=Date.now();if(pfTimer)return;pfTimer=setTimeout(()=>{pfTimer=0;pfWrite()},1200)}
addEventListener('pagehide',()=>{if(pfTimer){clearTimeout(pfTimer);pfTimer=0;pfWrite()}});
function pfWrite(){
  try{localStorage.setItem(PKEY,JSON.stringify(PF))}catch(e){}
  if(!pfRef)return;
  if(pfBusy){pfAgain=true;return}
  pfBusy=true;
  Promise.resolve().then(()=>pfRef.set(JSON.parse(JSON.stringify(PF)))).catch(()=>{}).then(()=>{pfBusy=false;if(pfAgain){pfAgain=false;pfWrite()}});
}
async function pfCloud(){
  try{
    for(let i=0;i<20&&!(window.claude&&window.claude.use);i++)await new Promise(r=>setTimeout(r,200));
    if(!(window.claude&&window.claude.use))return;
    const db=await window.claude.use('db'),u=await window.claude.use('user');if(!db||!u)return;
    const id=await u.id();if(!id)return;
    const ref=db.collection('data/users/'+id).doc('profile');
    const snap=await Promise.race([ref.get(),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),10000))]);
    if(snap.exists){const o=pfClean(snap.data());if(o.t>PF.t){PF=o;try{localStorage.setItem(PKEY,JSON.stringify(PF))}catch(e){}if(typeof onProfile==='function')onProfile()}}
    else if(snap.metadata&&snap.metadata.fromCache)return;
    pfRef=ref;
    if(!snap.exists||PF.t>pfClean(snap.data()).t)pfWrite();
  }catch(e){}
}
/* what this computer's profile adds to a hero, packed small enough to send to the host */
const metaOf=()=>({a:{...PF.arm},t:{...PF.tree},p:{...PF.pt}});
const metaCode=m=>AIDS.map(id=>(clamp(m.a[id]|0,0,9999)).toString(36)).join(',')+'.'+Object.keys(TNODE).map(id=>B64[clamp(m.t[id]|0,0,63)]).join('')+'.'+CLASSES.map((c,i)=>(m.p&&m.p[i])||'').join('~');
function metaParse(s){const m={a:{},t:{},p:{}};if(typeof s!=='string')return m;const [a,t,pp]=s.split('.'),aa=(a||'').split(','),ps=(pp||'').split('~');
  AIDS.forEach((id,i)=>{m.a[id]=clamp(parseInt(aa[i]||'0',36)||0,0,9999)});CLASSES.forEach((c,i)=>{const v=ptClean(i,ps[i]);if(v)m.p[i]=v});Object.keys(TNODE).forEach((id,i)=>{m.t[id]=clamp(B64I[(t||'')[i]]|0,0,TNODE[id].max)});return m}
const treeSpent=()=>Object.values(PF.tree).reduce((a,b)=>a+b,0);

/* ===== 04-state.js ===== */
/* ---------- canvas size ---------- */
let W=1,H=1,DPR=1,zoom=1;
/* graphics quality: 0 full, 1 lighter, 2 lightest. Lighter draws the field at a lower resolution and skips small
   touches (foe shadows, status glows, extra sparks). The Auto setting moves between them by how smoothly frames come. */
let GQ=0,PCAP=380;
const FOG_DIV=2;
const GQ_RES=[1,0.8,0.62],GQ_PARTS=[380,200,90],GQ_NAME=['full','lighter','lightest'];
function setGQ(q){q=clamp(q|0,0,2);if(q===GQ)return;GQ=q;PCAP=GQ_PARTS[q];resize()}
const vZoom=(w,h,lo)=>clamp(Math.min(w/980,h/640),lo||0.6,1.25);
function resize(){
  const r=cv.getBoundingClientRect();W=Math.max(1,r.width);H=Math.max(1,r.height);
  DPR=Math.min(2,window.devicePixelRatio||1)*GQ_RES[GQ];cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  fog.width=Math.max(1,Math.round(W/FOG_DIV));fog.height=Math.max(1,Math.round(H/FOG_DIV));
  zoom=vZoom(W,H);
}
resize();
new ResizeObserver(resize).observe(cv);

/* ---------- state ---------- */
let S=null;
const DEVS=['k0','k1','g0','g1','g2','g3'];
let L={slots:[0,1,2,3].map(i=>({j:false,c:[0,1,4,5][i],r:false,dev:null,bot:false})),count:0,act:0};
function fresh(){return{v:5,cams:{},bell:0,dread:0,ttkE:DREAD.ttk,dreadB:0,xpTot:0,gf:0,mode:'play',demo:false,t:0,players:[],foes:[],shots:[],gems:[],parts:[],texts:[],fx:[],minions:[],pools:[],later:[],mid:1,
  xp:0,lv:1,next:10,pend:0,choices:null,acc:0,kills:0,id:1,team:{tether:0,tcd:0},cam:{x:0,y:0},shake:0,banner:null,lob:[],online:null,pr:0,rd:Math.random()*1e9|0,
  wave:1,wt:0,cleared:0,bossN:0,shopN:0,shop:null,after:null,gold:0,mut:[],rew:1,foeHp:1,foeDmg:1,foeSpd:1,foeRate:1,healM:1,ring:false,waveOn:false,tpRun:0,det:0,
  rm:0,area:0,ev:null,evW:-9,objs:[],oid:1,objT:0,bo:null,pings:[],bf:{dmg:0,cdr:0,gold:0},tipT:0}}
const tl=(p,id)=>(p&&p.tal&&p.tal[id])||0;
const PL=[];/* players by slot, rebuilt each frame */
function indexPlayers(){PL.length=0;for(const p of S.players)PL[p.slot]=p}
function mkP(slot,c,x,o){
  o=o||{};const C=CLASSES[c];
  const p={slot,cls:c,x,y:slot>1?40:0,fx:slot%2?-1:1,fy:0,face:slot%2?-1:1,hp:C.hp,max:C.hp,down:false,rev:0,inv:0,hurt:0,walk:0,
    w:{[C.w]:{lv:1,cd:0.4,bon:0}},pas:{},tal:{},uq:{},cu:{},syn:{},sy:{},fb:{},fc:{},gear:{},bag:[],relic:null,
    meta:o.meta||{a:{},t:{}},bot:!!o.bot,dev:o.dev||null,mc:{},kills:0,dmg:0,rr:0,srev:0,sreT:0,undy:0,phx:0,shield:0,shT:0,ward:0,wardT:0,
    bl:0,blT:0,hits:0,wr:0,slow:0,still:0,bonusHp:0,st:null,sets:{},ice:0,dodge:0,aur:0,ptal:{},tk:0,rv:0,gc:0,dn:0,fo:0,pw:null};
  p.rr=p.meta.a.rr||0;p.srev=p.meta.a.rev||0;p.undy=p.meta.t.w5?1:0;
  recalc(p);p.hp=p.max;return p;
}
const pv=(p,id)=>p.pas[id]?p.pas[id].v:0;
function addAfx(s,k,v){
  switch(k){
    case 'dmg':s.dmg+=v/100;break;case 'hp':s.hp+=v;break;case 'spd':s.spd+=v/100;break;case 'cdr':s.cdr+=v/100;break;case 'area':s.area+=v/100;break;
    case 'crit':s.crit+=v/100;break;case 'critd':s.critd+=v/100;break;case 'regen':s.regen+=v;break;case 'armor':s.arm+=v/100;break;case 'pick':s.pick+=v/100;break;
    case 'gold':s.gold+=v/100;break;case 'xp':s.xp+=v/100;break;case 'luck':s.luck+=v/100;break;case 'mdmg':s.mdmg+=v/100;break;case 'mhp':s.mhp+=v/100;break;
    case 'mcap':s.mcap+=v;break;case 'proj':s.proj+=v;break;case 'fire':s.imb[0]+=v/100;break;case 'cold':s.imb[1]+=v/100;break;
    case 'shock':s.imb[2]+=v/100;break;case 'poison':s.imb[3]+=v/100;break;case 'eld':s.eld+=v/100;break;case 'bleed':s.bleed+=v/100;break;
  }
}
/* every number a hero has, from class, upgrades, gear, relic, armory and talent tree */
function recalc(p){
  const C=CLASSES[p.cls],a=p.meta.a||{},t=p.meta.t||{};
  /* talent ranks the passive tree hands out: add what is new, take back what was refunded */
  const tg=ptTal(p),had=p.ptal||{};
  for(const id of new Set([...Object.keys(tg),...Object.keys(had)])){const d=(tg[id]||0)-(had[id]||0);if(d&&TAL[id])p.tal[id]=clamp((p.tal[id]||0)+d,0,TAL[id].max)}
  p.ptal=tg;
  const s={hp:C.hp,hpm:1,spd:1,dmg:1,cdr:0,area:1,pick:1,regen:0,arm:0,dtm:1,crit:0.05,critd:1.75,proj:0,pierce:0,xp:1,gold:1,luck:0,
    mdmg:1,mhp:1,mspd:1,mcap:0,mcd:1,imb:[0,0,0,0],eld:1,heal:1,light:1,detm:1,noHeart:0,burnStill:0,
    bleed:0,burnM:1,poisM:1,bleedM:1,adur:1,frzM:0,frz:0,skM:0,wdm:1,wpm:1,lightDmg:0,pcap:1,tcap:0,critBleed:0,burnSpread:0,poisSpread:0,bleedBurst:0,noBurn:0};
  s.hp+=pv(p,'vigor');s.spd+=pv(p,'swift');s.dmg+=pv(p,'might');s.cdr+=pv(p,'haste');s.area+=pv(p,'reach');s.pick+=pv(p,'lure');s.regen+=pv(p,'mend');
  s.arm+=pv(p,'tough');s.crit+=pv(p,'focus');s.luck+=pv(p,'luck');s.xp+=pv(p,'wisdom');s.gold+=pv(p,'greed');s.proj+=Math.round(pv(p,'abundance'));
  s.mdmg+=pv(p,'kinship');s.mhp+=pv(p,'kinship');s.imb[0]+=pv(p,'kindle');s.imb[1]+=pv(p,'frostbite');s.imb[2]+=pv(p,'static');s.imb[3]+=pv(p,'venom');s.bleed+=pv(p,'rend');
  const f=p.fb;s.dmg+=f.dmg||0;s.hp+=f.hp||0;s.spd+=f.spd||0;s.cdr+=f.cdr||0;s.area+=f.area||0;
  s.spd+=0.07*tl(p,'fleet');s.arm+=0.1*tl(p,'bulwark')+0.08*tl(p,'icearmor');
  const ar=id=>(a[id]||0)*ARM[id].per/100;
  s.hpm+=ar('vit');s.dmg+=ar('pow');s.cdr+=ar('hst');s.spd+=ar('spd');s.arm+=ar('ward');s.regen+=(a.rec||0)*ARM.rec.per;
  s.pick+=ar('mag');s.gold+=ar('grd');s.xp+=ar('wis');s.luck+=ar('lck');s.mdmg+=ar('bond');s.mhp+=ar('bond');
  ptApply(s,p);duoApply(s,p);
  s.dmg+=0.03*(t.m1||0);s.crit+=0.02*(t.m2||0);s.critd+=0.15*(t.m3||0);s.eld+=0.15*(t.m4||0);for(let i=0;i<4;i++)s.imb[i]+=0.04*(t.m4||0);
  s.hpm+=0.05*(t.w1||0);s.arm+=0.03*(t.w2||0);s.regen+=0.3*(t.w3||0);
  s.gold+=0.06*(t.f1||0)+(t.f5?0.25:0);s.xp+=0.06*(t.f2||0);s.luck+=0.08*(t.f3||0);
  s.mdmg+=0.08*(t.s1||0)+(t.s5?0.3:0);s.mhp+=0.1*(t.s2||0);s.mcap+=(t.s3||0);s.mcd*=1-0.1*(t.s4||0);s.mspd+=t.s5?0.2:0;
  const sets={};
  for(const sl of GSL){const it=p.gear[sl]&&itemOf(p.gear[sl]);if(!it)continue;for(const [k,v] of it.af)addAfx(s,k,v);if(it.set)sets[it.set]=(sets[it.set]||0)+1;
    if(it.cur==='drowned')s.heal=0;if(it.cur==='heartseek')s.hpm-=0.4;if(it.cur==='ashen')s.burnStill=1;if(it.cur==='hunger')s.light*=0.3;if(it.cur==='grave'){s.spd-=0.25;s.noHeart=1}}
  p.sets=sets;
  if(sets.rime>=3)s.imb[1]+=1;
  if(sets.pyre>=3){s.imb[0]+=0.25;s.imb[3]+=0.25;s.detm=2}
  if(sets.grove>=3){s.mcap+=3;s.mdmg+=0.4}
  if(sets.lantern>=3){s.light*=1.3;s.dmg+=0.2}
  if(p.relic&&p.relic.h&&p.relic.id==='pearl')s.dmg+=0.25;
  const u=p.uq;
  if(u.chrono)s.cdr+=0.25;if(u.sunheart)s.light*=2;if(u.gilded)s.gold+=1;if(u.quiver){s.proj+=3;s.pierce+=2}
  if(u.colossus){s.hpm+=1;s.area+=0.3;s.arm+=0.25}
  const c=p.cu;
  if(c.bloodpact){s.dmg+=0.6;s.heal*=0.5}if(c.glassbones){s.cdr+=0.35;s.spd+=0.2;s.dtm*=1.5}if(c.greedmark){s.gold+=1;s.xp+=0.5}
  if(c.frenzy){s.dmg+=0.5;s.cdr+=0.5;s.hpm-=0.35}if(c.hollow){s.area+=0.4;s.proj+=3;s.light*=0.5}
  if(c.ravenous){s.mdmg+=0.8;s.dtm*=1.25;s.mhp-=0.3}if(c.brittle){s.crit+=0.25;s.critd+=0.75;s.dtm*=1.3}
  if(u.hivemind)s.mdmg*=2;
  if(s.noBurn)s.imb[0]=0;
  if(S&&S.mut&&S.mut.includes('glass'))s.hpm-=0.4;
  if(S&&S.mut&&S.mut.includes('nomercy')){s.heal*=0.5;s.noHeart=1}
  s.hp=(s.hp+p.bonusHp)*Math.max(0.2,s.hpm);s.arm=Math.min(0.75,s.arm);s.gold=Math.min(GOLD_CAP,s.gold);s.mhp=Math.max(0.2,s.mhp);s.spd=Math.max(0.3,s.spd);
  const old=p.max;p.st=s;p.max=Math.max(1,Math.round(s.hp));if(old&&p.max>old)p.hp+=p.max-old;p.hp=Math.min(p.hp,p.max);
}
const pSpeed=p=>CLASSES[p.cls].spd*p.st.spd*(1+0.02*tl(p,'bloodlust')*p.bl)*(p.slow>0?0.6:1);
const cdm=p=>1/(1+p.st.cdr+0.02*tl(p,'bloodlust')*p.bl+(S.bf.cdr>0?0.3:0));
const lightR=p=>(p.cls===3?300+25*tl(p,'brightlamp'):265)*p.st.light*(S.ev==='fog'?0.7:1);
const heal=(p,v)=>{if(!p||p.down)return;p.hp=Math.min(p.max,p.hp+v*p.st.heal*S.healM)};

/* ---------- items: rebuilt from a short code, so every computer sees the same item ---------- */
const ITEMC=new Map();
function itemOf(code){let it=ITEMC.get(code);if(!it){it=genItem(code);ITEMC.set(code,it)}return it}
const newSeed=()=>(Math.random()*2147483647|0)+1;
const itemCode=(k,wave)=>newSeed().toString(36)+'.'+Math.max(1,wave|0).toString(36)+'.'+k;
const afxRound=(k,v)=>k==='regen'?Math.round(v*10)/10:Math.max(1,Math.round(v));
function genItem(code){
  const [s36,w36,k]=String(code).split('.');const seed=parseInt(s36,36)||1,wave=clamp(parseInt(w36,36)||1,1,999),r=rng(seed),sc=Math.min(4,1+0.04*(wave-1));
  const t=(k||'g')[0],a=parseInt((k||'')[1],10)||0,b=parseInt((k||'')[2],10)||0,pm=1+0.08*(wave-1);
  const roll=(id,m)=>{const A=AFX[id];if(A[2]<=2)return [id,A[1]+(A[2]>A[1]&&r()<0.35?1:0)];return [id,afxRound(id,(A[1]+(A[2]-A[1])*r())*m)]};
  if(t==='s'){const sid=SETK[a]||SETK[0],SE=SETS[sid],sl=Object.keys(SE.pcs)[b%4];const af=SE.af.map(([id,v])=>[id,afxRound(id,v*sc)]);
    const ex=pickW(r,AKEYS.filter(x=>!AFX[x][6]&&!af.some(q=>q[0]===x)),x=>AFX[x][4]);af.push(roll(ex,sc*1.3));
    return {code,t,sl,rar:3,name:SE.pcs[sl],af,set:sid,price:Math.round(250*pm)}}
  if(t==='c'){const cid=CLK[a]||CLK[0],CL=CLEG[cid];return {code,t,sl:CL.sl,rar:3,name:CL.name,af:CL.af.map(([id,v])=>[id,afxRound(id,v*Math.min(2,sc))]),cur:cid,down:CL.down,price:Math.round(300*pm)}}
  if(t==='r'){const rid=RLK[a]||RLK[0];return {code,t,rar:2,name:RELIC[rid].name,relic:rid,af:[],price:Math.round(180*pm)}}
  if(t==='t'||t==='h'){const id=t==='t'?'tome':'tonic';return {code,t,rar:1,name:CONS[id].name,cons:id,af:[],price:Math.round(CONS[id].price*pm)}}
  const rar=clamp(a,0,3),sl=GSL[clamp(b,0,4)],n=rar+1,af=[];
  const pool=AKEYS.filter(x=>!AFX[x][6]||AFX[x][6]<=rar);
  for(let i=0;i<n&&pool.length;i++){const id=pickW(r,pool,x=>AFX[x][4]);pool.splice(pool.indexOf(id),1);af.push(roll(id,sc*(1+0.25*rar)))}
  const base=GBASE[sl][Math.floor(r()*4)];
  const name=rar===3?GLEG[sl][Math.floor(r()*3)]:`${AFX[af[0][0]][5]} ${base.toLowerCase()}`;
  return {code,t:'g',sl,rar,name:name[0].toUpperCase()+name.slice(1),af,price:Math.round([40,90,180,360][rar]*pm)};
}
const afxText=([k,v])=>AFX[k][0].replace('{v}',k==='regen'?v.toFixed(1):v);
const isLocked=(p,sl)=>{const c=p.gear[sl];return !!(c&&itemOf(c).t==='c')};
/* a hero receives an item: consumables act at once, relics take the relic spot, gear goes on or into the bag */
function giveItem(p,code){
  const it=itemOf(code);
  if(it.cons==='tome'){S.pend++;return 'used'}
  if(it.cons==='tonic'){p.bonusHp+=25;recalc(p);p.hp=p.max;return 'used'}
  if(it.relic){if(p.relic&&!p.relic.h){p.bag.push(code);return 'bag'}p.relic={id:it.relic,code,k:0,h:false};return 'relic'}
  if(!p.gear[it.sl]&&!isLocked(p,it.sl)){p.gear[it.sl]=code;recalc(p);return 'worn'}
  if(it.t==='c'&&!isLocked(p,it.sl)){if(p.gear[it.sl])p.bag.push(p.gear[it.sl]);p.gear[it.sl]=code;recalc(p);return 'worn'}
  if(p.bag.length<10){p.bag.push(code);return 'bag'}
  return 'full';
}

/* ---------- spatial grid ---------- */
const grid=new Map(),CELL=64,byId=new Map(),mgrid=new Map();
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
function randomFoes(x,y,r,n){
  const arr=[];near(x,y,r,e=>{if(d2(e.x,e.y,x,y)<r*r)arr.push(e)});
  for(let i=arr.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[arr[i],arr[j]]=[arr[j],arr[i]]}return arr.slice(0,n);
}
function nearestPlayer(x,y){let b=null,bd=Infinity;for(const p of S.players){if(p.down)continue;const q=d2(p.x,p.y,x,y);if(q<bd){bd=q;b=p}}return b}
const alive=()=>S.players.filter(p=>!p.down);
/* the Kindred link only joins heroes who are near each other */
const TETH_R=650;
const tetherOn=()=>S.team.tether>0&&tetherPairs().length>0;
function tetherPairs(){const a=alive();if(a.length<2)return [];const out=[];for(let i=0;i<a.length;i++){const j=(i+1)%a.length;if(a.length===2&&i===1)break;if(d2(a[i].x,a[i].y,a[j].x,a[j].y)<TETH_R*TETH_R)out.push([a[i],a[j]])}return out}

/* ---------- foes ---------- */
/* every hero has a view of their own: foes come in from just outside the views, around a hero picked at random */
const VSZ={};
const viewSize=p=>(p&&VSZ[p.slot])||[W/zoom,H/zoom];
function spawnAnchor(){const a=S.players.filter(p=>!p.down),ps=a.length?a:S.players;return ps.length?ps[Math.random()*ps.length|0]:null}
function inAnyView(x,y){for(const p of S.players){const [vw,vh]=viewSize(p);if(Math.abs(x-p.x)<vw/2+12&&Math.abs(y-p.y)<vh/2+12)return true}return false}
function edgePoint(m,anchor){
  const a=S.demo?null:anchor||spawnAnchor(),cx=a?a.x:S.cam.x,cy=a?a.y:S.cam.y,[vw,vh]=a?viewSize(a):[W/zoom,H/zoom];
  let x=cx,y=cy;
  for(let k=0;k<5;k++){
    const hw=vw/2+m,hh=vh/2+m;let u=Math.random()*4*(hw+hh);
    if(u<2*hw){x=cx-hw+u;y=cy-hh}else if((u-=2*hw)<2*hw){x=cx-hw+u;y=cy+hh}else if((u-=2*hw)<2*hh){x=cx-hw;y=cy-hh+u}else{u-=2*hh;x=cx+hw;y=cy-hh+u}
    if(!a||!inAnyView(x,y))break;
  }
  return [x,y];
}
const eliteChance=()=>Math.min(0.12,0.012+0.0015*S.wave)*(S.mut.includes('elitetide')?3:1);
function spawnFoe(k,x,y){
  const F=FOES[k];if(x===undefined)[x,y]=edgePoint(40);
  const n=S.players.length,w=S.wave;
  const cw=k==='boss'?1:crowd(),hm=S.demo?2.5:hpMul(w)*(1+0.35*(n-1))*S.foeHp*foeTough()*cw,dm=S.demo?1:dmgMul(w)*S.foeDmg*foeHard()*Math.sqrt(cw);
  const e={id:S.id++,k,x,y,hp:F.hp*hm,max:F.hp*hm,r:F.r,spd:F.spd*rand(0.9,1.1)*S.foeSpd,dmg:F.dmg*dm,xp:F.xp*cw,cw,vx:0,vy:0,fl:0,ph:Math.random()*TAU,cd:rand(1,3),
    oh:[0,0,0,0],th:[0,0,0,0],blT:0,bld:0,blo:-1,elite:false,boss:false,dead:false,bn:0,bd:0,bo:-1,pn:0,pd:0,po:-1,ch:0,cs:0,fz:0,sk:0,dt:0,tick:0.5,tr:null,dr:1,tg:null,tgT:0};
  if(S.ev==='blood'){e.spd*=1.2;e.dmg*=1.25}else if(S.ev==='swarm'){e.hp*=0.6;e.max*=0.6;e.xp*=0.7}
  if(!S.demo&&k!=='boss'&&k!=='mite'&&w>=2&&Math.random()<eliteChance())makeElite(e);
  S.foes.push(e);return e;
}
/* what dread and bells add to every foe */
const foeTough=()=>dreadHp(S.dread)*(1+BELL.hp*S.bell),foeHard=()=>dreadDmg(S.dread)*(1+BELL.dmg*S.bell);
function makeElite(e){
  const w=S.wave,n=Math.min(5,1+(w>=8)+(w>=18)+(w>=32)+(S.mut.includes('elitetide')?1:0));
  const pool=ETK.slice(),tr=[];for(let i=0;i<n;i++)tr.push(pool.splice(Math.random()*pool.length|0,1)[0]);
  e.elite=true;e.tr=tr;e.hp*=8;e.r*=1.45;e.xp*=6;e.spd*=0.92;
  if(tr.includes('huge')){e.hp*=1.8;e.r*=1.2;e.dmg*=1.4}
  if(tr.includes('fast'))e.spd*=1.6;
  if(tr.includes('stone'))e.dr=0.5;
  e.max=e.hp;e.tc=rand(2,4);e.sc=rand(3,6);e.mc=rand(1,3);e.ac=0.5;
  e.nm=ENAME[0][Math.random()*12|0]+ENAME[1][Math.random()*12|0];
}
function pickType(w){
  const t=[['shade',10],['moth',w>=2?4+w*0.3:0],['brute',w>=3?1.2+w*0.12:0],['spitter',w>=4?1.5+w*0.1:0],['splitter',w>=6?1.5+w*0.08:0],['bloat',w>=8?1+w*0.06:0]];
  let s=0;for(const x of t)s+=x[1];let r=Math.random()*s;for(const x of t){if((r-=x[1])<0)return x[0]}return 'shade';
}
function spawnBoss(v){
  const e=spawnFoe('boss'),n=S.players.length;
  e.boss=true;e.bv=v%BOSSES.length;e.hp=e.max=FOES.boss.hp*hpMul(S.wave)*(S.bossN?0.55:0.4)*(S.rm===1?0.5:1)*(1+0.5*(n-1))*S.foeHp*foeTough();e.dmg=FOES.boss.dmg*dmgMul(S.wave)*S.foeDmg*foeHard();e.cd=4;e.c2=6;e.ds=0;e.elite=false;e.tr=null;e.r=FOES.boss.r;
  S.bossN++;S.banner={txt:BOSSES[e.bv].name+' rises',t:0};S.shake=12;sfx('boss');
}
function closeIn(){
  const hs=S.players.filter(p=>!p.down&&!p.bot),t=hs.length?hs[Math.random()*hs.length|0]:spawnAnchor();if(!t)return;
  const [vw,vh]=viewSize(t),R=Math.hypot(vw,vh)/2+20,N=Math.round((34+Math.min(60,S.wave*2.5))*(1+0.1*S.bell));
  for(let i=0;i<N;i++){const a=i/N*TAU;spawnFoe(S.wave>6&&i%3===0?'brute':'shade',t.x+Math.cos(a)*R,t.y+Math.sin(a)*R)}
  S.banner={txt:'They close in from every side',t:0};
}
const foeCapRaw=()=>foeCapW(S.wave)*(1+0.3*(S.players.length-1))*(1+BELL.cap*S.bell);
const foeCap=()=>Math.round(Math.min(FOE_MAX,foeCapRaw()));
/* how many times bigger the crowd would be without the ceiling: each foe gets that much more health and light, and hits a little harder */
const crowd=()=>S.demo?1:Math.max(1,foeCapRaw()/FOE_MAX);
/* the run is a chain of waves; each one is harder, and every fifth ends with a boss and then the shop */
function director(dt){
  if(S.demo){S.acc+=7*dt;while(S.acc>=1){S.acc-=1;if(S.foes.length<90)spawnFoe(Math.random()<0.75?'shade':'moth')}return}
  if(!S.waveOn)return;
  const w=S.wave,n=S.players.length;
  S.wt+=dt;
  dreadTick(dt);
  const rate=foeRateW(w)*(1+0.4*(n-1))*S.foeRate*(1+BELL.rate*S.bell)*(1+DREAD.rate*Math.min(5,S.dread))*(S.rm===1?0.35:1)*(S.ev==='swarm'?2:1),cap=foeCap();
  const bossUp=S.foes.some(e=>e.boss&&!e.dead);
  if(S.wt<WAVE_T||(S.rm===1&&bossUp)){S.acc+=rate*dt;while(S.acc>=1){S.acc-=1;if(S.foes.length<cap)spawnFoe(pickType(w))}}
  if(w>=3&&S.rm!==1&&!S.ring&&S.wt>WAVE_T*0.55){S.ring=true;if(Math.random()<0.45)closeIn()}
  if((S.rm===1?S.wt>=6:S.wt>=WAVE_T)&&!bossUp)endWave();
}
/* dread rises while foes fall too fast after their first hit, and eases when they last or the screen fills */
function dreadTick(dt){
  if(S.demo||S.wave<DREAD.wave||S.wt>=WAVE_T)return;
  const err=clamp((DREAD.ttk-S.ttkE)/DREAD.ttk,-1,1);
  let d=err*(err>0?DREAD.rise:DREAD.fall);
  if(S.foes.length>foeCap()*0.6)d=Math.min(d,-DREAD.fall*0.5);
  S.dread=clamp(S.dread+d*dt,0,DREAD.max);
  const b=Math.floor(S.dread);if(b>S.dreadB){S.dreadB=b;S.banner={txt:b<2?'The dark takes notice. Foes grow tougher':'The dread deepens',t:0}}else if(S.dread<S.dreadB-0.5)S.dreadB=Math.floor(S.dread);
}
/* each foe killed tells dread how long it lasted after its first hit */
function dreadKill(e){if(e.boss||e.elite||e.fh===undefined)return;S.ttkE+=(Math.min(4,S.t-e.fh)-S.ttkE)*0.02}
function startWave(w){
  S.wave=w;S.wt=0;S.ring=false;S.waveOn=true;S.mode='play';S.acc=0;
  for(const p of S.players)p.phx=0;
  S.banner={txt:bossWave(w)?`Wave ${w}: a boss comes`:`Wave ${w}`,t:0};
  if(bossWave(w)){const nb=1+Math.floor(w/(S.rm===1?15:20));for(let i=0;i<nb;i++)spawnBoss(S.bossN)}
  waveExtras(w);
  sync();
}
function endWave(){
  S.cleared=S.wave;S.waveOn=false;waveExtrasEnd();
  if(!S.online||S.online==='host')waveDone(S.wave);
  if(shopWave(S.wave)){
    for(const e of S.foes){if(!e.dead&&S.parts.length<PCAP)for(let i=0;i<3;i++)S.parts.push({x:e.x,y:e.y,vx:rand(-80,80),vy:rand(-120,20),t:0,life:0.5,c:PARTC[e.k],s:3})}
    S.foes=[];S.shots=S.shots.filter(s=>s.c>=0);S.pools=S.pools.filter(q=>q.o>=0);
    for(const g of S.gems){const p=nearestPlayer(g.x,g.y)||S.players[0];collect(g,p)}S.gems=[];
    while(S.xp>=S.next)levelUp();
    S.after='shop';
    if(S.pend>0)openLevel();else openShop();
  }else{for(const g of S.gems)g.m=1;startWave(S.wave+1)}
}

/* a wave cleared, on this computer: every 25 (over all runs) is a talent point, and the hero played gains experience for the passive tree */
function waveDone(w){PF.wv++;if(PF.wv%TP_WAVES===0){PF.tp++;S.tpRun++;toast('+1 talent point for the talent tree','#ffd76a')}setBest();heroXp(hxWave(w));pfSave()}
/* each run mode keeps its own best wave */
function setBest(){if(S.demo)return;const k=['best','bestR','bestH'][S.rm|0];PF[k]=Math.max(PF[k]|0,S.cleared)}
function levelUp(){S.xp-=S.next;S.lv++;S.next=xpNeed(S.lv);S.pend++}
/* heroes played on this computer level up for the passive tree */
function heroXp(v){
  if(S.demo||!(v>0))return;
  const cl=new Set();for(const p of S.players)if(!p.bot&&(!S.online||p.slot===mySlot()))cl.add(p.cls);
  for(const c of cl){const b=heroLv(PF.hx[c])[0];PF.hx[c]+=v;const a=heroLv(PF.hx[c])[0];
    if(a>b)toast(`${CLASSES[c].name} reached hero level ${a}: +${a-b} passive point${a-b>1?'s':''}`,'#7dffd8')}
  pfSave();
}
/* short notes on this screen only */
const TOASTS=[];
function toast(txt,c){TOASTS.push({txt,c:c||'#f6efdc',t:0});if(TOASTS.length>4)TOASTS.shift()}

/* ===== 05-combat.js ===== */
/* ---------- hits, elements and combos ---------- */
function hurt(e,d,kx,ky,kb,slot,src,el){
  if(e.dead||!(d>0))return;
  if(e.fh===undefined)e.fh=S.t;
  const p=slot>=0?PL[slot]:null;let crit=false;
  if(p){
    let c=p.st.crit+(src==='glaive'&&p.w.glaive&&p.w.glaive.evo?0.25:0);
    if(src!=='dot'&&Math.random()<c){crit=true;d*=p.st.critd}
    if((p.uq.sunheart||p.st.lightDmg)&&d2(p.x,p.y,e.x,e.y)<lightR(p)**2)d*=(p.uq.sunheart?1.4:1)*(1+p.st.lightDmg);
    if(e.fz>0)d*=1+0.1*tl(p,'shatterpt')+(p.sets.rime>=3?0.5:0)+p.st.frzM;
    if(e.sk>0)d*=1.2+(p.sets.storm>=3?0.25:0)+p.st.skM;
    if(S.bf.dmg>0)d*=1.3;
    if(p.sgT>S.t)d*=1+p.sgv;
    if(p.meta.t.m5&&src!=='dot'&&src!=='combo'&&++p.wr>=30){p.wr=0;S.later.push({k:'wrath',x:e.x,y:e.y,t:0.05,d:d*3,s:p.slot})}
  }else if(e.sk>0)d*=1.2;
  d*=e.dr;
  if(e.mk>S.t)d*=1+e.mkv;
  e.hp-=d;e.fl=0.08;
  const m=e.boss?0:(e.k==='brute'||e.elite)?0.35:1;e.vx+=kx*kb*m;e.vy+=ky*kb*m;
  if(PF.set.nums&&(crit||src==='combo'||!/^(moss|sear|dot|min|aura)$/.test(src)||Math.random()<0.3))addText({x:e.x+rand(-6,6),y:e.y-e.r-4,v:Math.round(d),t:0,c:crit?-4:slot});
  if(p)p.dmg+=d;else if(slot===-1){const a=alive();for(const q of a)q.dmg+=d/a.length}
  if(e.tr&&e.tr.includes('storm')&&Math.random()<0.1){const tp=nearestPlayer(e.x,e.y);if(tp)for(let i=-1;i<=1;i++){const a=Math.atan2(tp.y-e.y,tp.x-e.x)+i*0.3;S.shots.push({k:'esp',x:e.x,y:e.y,vx:Math.cos(a)*220,vy:Math.sin(a)*220,life:2.5,dmg:e.dmg*0.5,r:6,pr:0,hit:[],c:-1})}}
  sfx('hit');
  if(src!=='dot'&&src!=='combo'){
    let mm=el|0;
    if(p){const im=p.st.imb;for(let i=0;i<4;i++)if(im[i]>0&&Math.random()<im[i])mm|=ELS[i];if(p.uq.elemheart)for(let i=0;i<4;i++)if(Math.random()<0.25)mm|=ELS[i]}
    if(mm)applyEl(e,mm,d,p);
    if(p&&(Math.random()<p.st.bleed||(crit&&p.st.critBleed)))bleedOn(e,d,p);
  }
  if(e.hp<=0&&!e.dead)kill(e,p,src);
}
function applyEl(e,m,d,p,frz){
  if(e.dead)return;const slot=p?p.slot:-1,eld=p?p.st.eld:1;
  const ad=p?p.st.adur:1;
  if(m&EC){e.ch=2.5;e.cs+=1+(p?tl(p,'deepcold'):0)+(frz?5:0);if(e.cs>=Math.max(2,5-(p?p.st.frz:0))&&!e.boss){e.cs=0;e.fz=e.elite?0.9:1.6}}
  if(m&ES){if(e.fz>0&&!e.boss){shatter(e,d,p);return}e.sk=3}
  if((m&EF)&&!(p&&p.st.noBurn)){if(e.pn>0&&e.dt<=0){detonate(e,p);return}e.bn=3*ad;e.bd=Math.max(e.bd,d*0.3*eld*(p?p.st.burnM:1));e.bo=slot}
  if(m&EP){if(e.bn>0&&e.dt<=0){detonate(e,p);return}e.pn=4*ad;e.pd=Math.min(e.pd+d*0.22*eld*(1+0.3*(p?tl(p,'virulence'):0))*(p?p.st.poisM:1),e.max*0.25*(p?p.st.pcap:1)+d);e.po=slot}
}
/* bleeding: a third ailment, physical, that hurts more while the foe keeps moving */
function bleedOn(e,d,p){if(e.dead)return;e.blT=4*(p?p.st.adur:1);e.bld=Math.max(e.bld||0,d*0.25*(p?p.st.bleedM:1));e.blo=p?p.slot:-1
}
function shatter(e,d,p){
  const slot=p?p.slot:-1;e.fz=0;e.cs=0;
  const dd=d*3*(1+0.4*(p?tl(p,'shatterpt'):0))+e.max*0.2;
  addText({x:e.x,y:e.y-e.r-18,v:'Shatter',t:0,c:-5});addFx({k:'burst',x:e.x,y:e.y,r:e.r+30,t:0,life:0.35,c:5});
  for(let i=0;i<6;i++){const a=i/6*TAU;S.shots.push({k:'ice',x:e.x,y:e.y,vx:Math.cos(a)*420,vy:Math.sin(a)*420,life:0.45,dmg:d*0.6,r:6,pr:2,hit:[e.id],c:slot,el:EC})}
  hurt(e,dd,0,0,0,slot,'combo',0);
}
function detonate(e,p){
  if(S.det>14)return;S.det++;
  const slot=p?p.slot:-1,dm=p?p.st.detm*p.st.eld:1,R=90*(p&&p.st.detm>1?1.3:1);
  const dd=((e.bd+e.pd)*3+e.max*0.08)*dm;e.bn=e.pn=0;e.bd=e.pd=0;e.dt=0.6;
  addText({x:e.x,y:e.y-e.r-18,v:'Detonate',t:0,c:-6});addFx({k:'burst',x:e.x,y:e.y,r:R,t:0,life:0.4,c:4});S.shake=Math.max(S.shake,3);
  near(e.x,e.y,R+40,o=>{if(d2(o.x,o.y,e.x,e.y)>=(R+o.r)**2)return;if(o!==e){o.bn=Math.max(o.bn,2);o.bd=Math.max(o.bd,dd*0.08)}
    const dx=o.x-e.x,dy=o.y-e.y,q=Math.hypot(dx,dy)||1;hurt(o,dd,dx/q,dy/q,200,slot,'combo',0)});
}
function aoe(x,y,R,d,slot,src,el,kb){
  near(x,y,R+40,e=>{const dx=e.x-x,dy=e.y-y,q=Math.hypot(dx,dy)||1;if(q<R+e.r)hurt(e,d,dx/q,dy/q,kb||0,slot,src,el)});
}
function drop(x,y,k,v){
  if((k==='xp'||k==='gold')&&S.gems.length>GEM_MAX)for(let i=0;i<8;i++){const g=S.gems[Math.random()*S.gems.length|0];if(g.k===k&&!g.gone){g.v+=v;return}}
  const g={x,y,k,v,m:0,sp:0,to:-1};
  if(k==='xp'||k==='gold'){for(const p of S.players)if(!p.down&&(p.uq.lodestone||(k==='gold'&&p.meta.t.f5))){g.m=1;g.to=p.slot;g.sp=300;break}}
  S.gems.push(g);
}
function kill(e,p,src){
  e.dead=true;S.kills++;dreadKill(e);if(!S.demo)killExtras(e,p);
  if(p){p.kills++;if(p.relic&&!p.relic.h&&++p.relic.k>=RELIC[p.relic.id].kills)hatch(p);
    if(tl(p,'bloodlust')){p.bl=Math.min(10,p.bl+1);p.blT=3}
    if(p.uq.bloodmoon)heal(p,1);
    if((src==='min')&&(p.uq.hivemind||p.sets.grove>=3))heal(p,1);
    const ov=tl(p,'overload');if(ov&&e.sk>0){aoe(e.x,e.y,70,(20+15*ov)*p.st.dmg,p.slot,'combo',0,120);addFx({k:'ring',x:e.x,y:e.y,r:70,t:0,life:0.3,c:6})}
    const cg=tl(p,'contagion')+(tl(p,'contagion')?1:0)+p.st.poisSpread;if(cg&&e.pn>0){let n=cg;near(e.x,e.y,150,o=>{if(n<=0||o===e||o.dead)return;n--;o.pn=4*p.st.adur;o.pd=Math.max(o.pd,e.pd*0.8);o.po=p.slot})}
    if(p.st.burnSpread&&e.bn>0){const t=nearest(e.x,e.y,170,2).find(o=>o!==e&&!o.dead);if(t){t.bn=Math.max(t.bn,3*p.st.adur);t.bd=Math.max(t.bd,e.bd);t.bo=p.slot}}
    if(p.st.bleedBurst&&e.blT>0){near(e.x,e.y,130,o=>{if(o!==e&&!o.dead&&d2(o.x,o.y,e.x,e.y)<95*95)bleedOn(o,e.bld*4/p.st.bleedM,p)});addFx({k:'burst',x:e.x,y:e.y,r:95,t:0,life:0.3,c:10})}
    if(p.relic&&p.relic.h&&p.relic.id==='lily'&&Math.random()<0.12)S.pools.push({x:e.x,y:e.y,r:55,t:0,life:3,dps:(8+2*S.wave)*p.st.dmg,el:EP,o:p.slot,k:'poison'});
    const wf=src==='bolt'?tl(p,'wildfire'):0;
    if(wf&&Math.random()<0.15+0.12*wf){const t=nearest(e.x,e.y,320,3).find(o=>o!==e&&!o.dead);if(t)sparkAt(p,e.x,e.y-6,t)}
  }
  if(isHost()){NQ.dd.push([KIX[e.k],e.x,e.y]);if(NQ.dd.length>25)NQ.dd.shift()}
  if(S.mut.includes('volatile')&&!S.demo){addFx({k:'ring',x:e.x,y:e.y,r:60,t:0,life:0.3,c:4});for(const q of S.players)if(!q.down&&d2(q.x,q.y,e.x,e.y)<60*60)hurtPlayer(q,e.dmg*0.8)}
  if(e.k==='bloat'){S.pools.push({x:e.x,y:e.y,r:70,t:0,life:4,dps:e.dmg*0.8,el:EP,o:-9,k:'foe'});addFx({k:'burst',x:e.x,y:e.y,r:70,t:0,life:0.4,c:7});
    for(const q of S.players)if(!q.down&&d2(q.x,q.y,e.x,e.y)<70*70)hurtPlayer(q,e.dmg*1.2)}
  if(e.k==='splitter')for(let i=0;i<3;i++){const a=i/3*TAU;spawnFoe('mite',e.x+Math.cos(a)*18,e.y+Math.sin(a)*18)}
  const gm=S.rew*(S.ev==='blood'?2:1)*(S.bf.gold>0?2:1),xm=S.rew*(S.ev==='fog'?1.5:1)*(S.rm===1&&!e.boss?1.5:1);
  if(e.boss){
    /* in boss rush a boss comes every wave, so each one is worth what a fifth of a normal boss is */
    const rush=S.rm===1,nb=rush?1+Math.floor(S.wave/15):1;
    for(let i=0;i<(rush?10:24);i++)drop(e.x+rand(-60,60),e.y+rand(-50,50),'xp',(8+(rush?Math.floor(S.wave/5):S.bossN)*4)*xm/nb);
    for(let i=0;i<(rush?4:12);i++)drop(e.x+rand(-70,70),e.y+rand(-60,60),'gold',Math.max(1,Math.round((3+S.wave*0.1)*gm/nb)));
    const ni=S.rm===1?(Math.random()<0.6?1:0):2+(S.wave>=20?1:0);for(let i=0;i<ni;i++)drop(e.x+rand(-40,40),e.y+rand(-40,40),'item',itemCode('g'+(1+(Math.random()<0.35?1:0)+(Math.random()<0.12?1:0))+(Math.random()*5|0),S.wave));
    if(Math.random()<0.1)drop(e.x,e.y+30,'item',itemCode('c'+(Math.random()*CLK.length|0),S.wave));
    if(Math.random()<0.25)drop(e.x+30,e.y,'item',itemCode('r'+(Math.random()*RLK.length|0),S.wave));
    drop(e.x,e.y,'heart',0);S.banner={txt:BOSSES[e.bv||0].name+' falls',t:0};S.shake=10;
    for(const q of S.players)if(!q.down)heal(q,q.max);
  }else{
    drop(e.x,e.y,'xp',Math.max(1,Math.round(e.xp*(1+0.05*(S.wave-1))*xm)));
    const gc=e.elite?1:(0.06+(p&&p.uq.bloodmoon?0.12:0));
    if(!S.demo&&Math.random()<gc){const n=e.elite?3+(Math.random()*3|0):1;for(let i=0;i<n;i++)drop(e.x+rand(-14,14),e.y+rand(-10,10),'gold',Math.max(1,Math.round((1+Math.min(S.wave,30)*0.03)*gm*(e.cw||1))))}
    if(!S.demo&&!S.mut.includes('nomercy')&&(e.elite||Math.random()<0.008))drop(e.x+8,e.y,'heart',0);
    if(e.elite&&!S.demo){if(Math.random()<0.06)drop(e.x-10,e.y,'item',itemCode('g'+(Math.random()<0.25?2:1)+(Math.random()*5|0),S.wave));if(Math.random()<0.015)drop(e.x,e.y-10,'item',itemCode('r'+(Math.random()*RLK.length|0),S.wave))}
  }
  const n=S.parts.length<PCAP?(e.boss?40:5):0,col=PARTC[e.k];
  for(let i=0;i<n;i++)S.parts.push({x:e.x,y:e.y,vx:rand(-120,120),vy:rand(-150,60),t:0,life:rand(0.3,0.6),c:col,s:rand(2,4)});
}
function hatch(p){p.relic.h=true;const R=RELIC[p.relic.id];S.banner={txt:`P${p.slot+1}'s ${R.name} became ${R.hn}`,t:0};sfx('level');recalc(p);
  if(p.relic.id==='egg')spawnMinion(p,'drake',{})}
/* gold comes in whole coins; the fractions left over carry to the next pickup */
function addGold(v){S.gf+=Math.max(0,v||0);const w=Math.floor(S.gf);if(w<=0)return;S.gf-=w;S.gold+=w;if(!S.online||S.online==='host'){PF.gold+=w;pfSave()}}
function collect(g,p){
  if(!p)return;
  if(g.k==='heart'){if(!p.st.noHeart){heal(p,30);addText({x:p.x,y:p.y-34,v:'+30',t:0,c:-2});sfx('heal')}}
  else if(g.k==='gold'){const v=g.v*p.st.gold*GOLD_M;addGold(v);p.gc=(p.gc||0)+v;if(p.uq.gilded)heal(p,1);sfx('coin')}
  else if(g.k==='item'){const it=itemOf(g.v),r=giveItem(p,g.v);S.banner={txt:r==='full'?`P${p.slot+1}'s bag is full`:`P${p.slot+1} found ${it.name}`,t:0};sfx('level')}
  else{const v=g.v*p.st.xp;S.xp+=v;S.xpTot+=v;sfx('gem');bountyHit('light',g.v)}
  if(p.sets.lantern>=3)heal(p,1);
}
function hurtPlayer(p,d,src){
  if(S.demo||p.down||p.inv>0)return;
  const rp=tl(p,'riposte');
  if(rp&&Math.random()<0.08*rp){p.inv=0.3;addText({x:p.x,y:p.y-34,v:'Dodge',t:0,c:-2});aoe(p.x,p.y,80,(20+10*rp)*p.st.dmg*(1+S.wave*0.08),p.slot,'combo',0,260);addFx({k:'ring',x:p.x,y:p.y-6,r:80,t:0,life:0.3,c:p.slot});return}
  if(p.relic&&p.relic.h&&p.relic.id==='pearl'&&p.ward<=0){p.ward=8;p.inv=0.4;addFx({k:'ring',x:p.x,y:p.y-6,r:40,t:0,life:0.3,c:8});return}
  d*=(1-p.st.arm)*p.st.dtm;
  if(p.shield>0){const a=Math.min(p.shield,d);p.shield-=a;d-=a;if(d<=0){p.inv=0.3;return}}
  p.hp-=d;p.tk=(p.tk||0)+d;if(S.bo&&S.bo.k==='nohit'&&!S.bo.d)S.bo.p=0;p.inv=0.45;p.hurt=0.2;if(PF.set.shake)S.shake=Math.max(S.shake,5);sfx('ouch');
  const rt=tl(p,'retaliate');
  if(rt&&p.hp>0){aoe(p.x,p.y,115,(15+15*rt)*p.st.dmg,p.slot,'ret',0,380);addFx({k:'ring',x:p.x,y:p.y-6,r:115,t:0,life:0.4,c:p.slot})}
  if((tl(p,'icearmor')||p.sets.rime>=3)&&p.ice<=0){p.ice=tl(p,'icearmor')?1:3;near(p.x,p.y,130,e=>{if(d2(e.x,e.y,p.x,p.y)<120*120)applyEl(e,EC,10,p,1)});addFx({k:'ring',x:p.x,y:p.y-6,r:110,t:0,life:0.35,c:5})}
  if(p.hp<=0){
    if(p.undy>0){p.undy=0;p.usedUndy=1;p.hp=1;p.inv=1.5;S.banner={txt:`P${p.slot+1} refuses to fall`,t:0};return}
    if(p.uq.phoenix&&!p.phx){p.phx=1;p.hp=p.max;p.inv=2;aoe(p.x,p.y,180,(60+S.wave*12)*p.st.dmg,p.slot,'combo',EF,400);addFx({k:'burst',x:p.x,y:p.y,r:180,t:0,life:0.6,c:4});S.banner={txt:`P${p.slot+1} rises from the flames`,t:0};sfx('revive');return}
    p.hp=0;p.down=true;p.rev=0;p.dn=(p.dn||0)+1;p.pw=null;p.sreT=p.srev>0&&S.rm!==2?2.5:0;sfx('down');S.dread*=DREAD.down;
    if(S.players.some(q=>!q.down))S.banner={txt:S.rm===2?`P${p.slot+1} has fallen for good`:`P${p.slot+1} is down. Stand beside them to revive.`,t:0}}
}

/* ---------- weapons ---------- */
const nearOrAhead=(p,r)=>nearest(p.x,p.y,r,1)[0]||null;
function wdm(p,w){return p.st.dmg*p.st.wpm*(w===p.w[CLASSES[p.cls].w]?p.st.wdm:1)*(1+(w.bon||0))*(w.evo?1.5:1)*(w.echo?0.5:1)}
const FIRE={
  cleave(p,w,l){
    const D=WEAP.cleave,R=D.rad(l)*p.st.area*(w.evo?1.2:1),a=Math.atan2(p.fy,p.fx),h=w.evo?Math.PI:1.15,back=l>=5,d=D.dmg(l)*wdm(p,w);let struck=0;
    near(p.x,p.y,R+40,e=>{const dx=e.x-p.x,dy=e.y-p.y,dd=Math.hypot(dx,dy)||1;if(dd>R+e.r)return;
      const da=Math.abs(angDiff(Math.atan2(dy,dx),a));
      if(da<=h||(back&&da>=Math.PI-h)||dd<e.r+16){struck++;hurt(e,d,dx/dd,dy/dd,240,p.slot,'cleave',0)}});
    const bl=tl(p,'bloodied');if(bl&&struck&&p.hp<p.max)heal(p,Math.min(struck*0.5*bl,5*bl));
    if(w.evo)S.shots.push({k:'cres',x:p.x,y:p.y-8,vx:Math.cos(a)*520,vy:Math.sin(a)*520,life:0.8,dmg:d*0.8,r:24*p.st.area,pr:99,hit:[],c:p.slot,el:0});
    addFx({k:'arc',x:p.x,y:p.y-6,a,r:R,h:Math.min(h,Math.PI),t:0,life:0.22,c:p.slot,b:back&&!w.evo});sfx('swing');return true;
  },
  bolt(p,w,l){
    const D=WEAP.bolt,n=D.n(l)+tl(p,'overcharge')+p.st.proj+(w.evo?2:0),c=nearest(p.x,p.y,520,n);if(!c.length)return false;
    for(let i=0;i<n;i++)sparkAt(p,p.x,p.y-14,c[i%c.length],l,wdm(p,w),w.evo);
    sfx('zap');return true;
  },
  volley(p,w,l){
    const D=WEAP.volley,n=Math.round((D.n(l)+p.st.proj)*(w.evo?1.5:1)),a=Math.atan2(p.fy,p.fx),pr=D.pr(l)+tl(p,'barbed')+p.st.pierce+(w.evo?2:0),bs=tl(p,'backshot'),d=D.dmg(l)*wdm(p,w);
    const fan=(base,cnt)=>{for(let i=0;i<cnt;i++){const aa=base+(i-(cnt-1)/2)*0.15;
      S.shots.push({k:'thorn',x:p.x+Math.cos(aa)*10,y:p.y-8+Math.sin(aa)*10,vx:Math.cos(aa)*560,vy:Math.sin(aa)*560,life:0.75,dmg:d,r:5*p.st.area,pr,hit:[],c:p.slot,el:EP,ev:w.evo})}};
    fan(a,n);if(bs)fan(a+Math.PI,bs>=2?n:2);
    sfx('twang');return true;
  },
  moonshot(p,w,l){
    const D=WEAP.moonshot,ev=w.evo,de=tl(p,'deadeye'),n=D.n(l)+(ev?2:0)+tl(p,'splitshot')+Math.floor(p.st.proj/2),wd=D.w(l)*p.st.area*(ev?2:1),d=D.dmg(l)*wdm(p,w)*(1+0.12*de),L=760*(1+0.1*de),hm=tl(p,'huntmark');
    let best=null,bh=0;near(p.x,p.y,560,e=>{if(e.hp>bh&&d2(e.x,e.y,p.x,p.y)<560*560){bh=e.hp;best=e}});
    if(!best)return false;
    const a0=Math.atan2(best.y-p.y,best.x-p.x),sx=p.x,sy=p.y-10;
    for(let i=0;i<n;i++){const a=a0+(i-(n-1)/2)*0.14,ca=Math.cos(a),sa=Math.sin(a),ex=sx+ca*L,ey=sy+sa*L;
      near((sx+ex)/2,(sy+ey)/2,L/2+40,e=>{if(segDist(e.x,e.y,sx,sy,ex,ey)<wd+e.r){hurt(e,d,ca,sa,90,p.slot,'moon',0);if(ev)bleedOn(e,d*0.6,p);if(hm){e.mk=S.t+4;e.mkv=0.06*hm}}});
      addFx({k:'zap',pts:[[sx,sy],[ex,ey]],c:p.slot,t:0,life:0.22})}
    sfx('twang');return true;
  },
  hymn(p,w,l){
    const D=WEAP.hymn,ev=w.evo,cs=tl(p,'crescendo'),cr=cs>0&&((w.cc=(w.cc||0)+1)%(5-cs)===0),R=D.rad(l)*p.st.area*(ev?1.4:1)*(cr?1.5:1),d=D.dmg(l)*wdm(p,w)*(cr?2:1),lu=tl(p,'lullaby');
    near(p.x,p.y,R+40,e=>{const dx=e.x-p.x,dy=e.y-p.y,q=Math.hypot(dx,dy)||1;if(q<R+e.r){hurt(e,d,dx/q,dy/q,80,p.slot,'hymn',0);if(lu){e.sl=S.t+2;e.slv=0.12*lu}}});
    const bv=0.15+0.06*tl(p,'anthem'),bt=ev?5:3,hv=(ev?2:1);
    for(const q of S.players)if(!q.down&&d2(q.x,q.y,p.x,p.y)<R*R){heal(q,(q.max*0.02+2+l*0.5)*hv);q.sgv=q.sgT>S.t?Math.max(q.sgv||0,bv):bv;q.sgT=Math.max(q.sgT||0,S.t+bt)}
    addFx({k:'ring',x:p.x,y:p.y-6,r:R,t:0,life:0.5,c:p.slot});sfx('heal');return true;
  },
  nova(p,w,l){
    const D=WEAP.nova,R=D.rad(l)*p.st.area*(w.evo?1.4:1),d=D.dmg(l)*wdm(p,w);
    aoe(p.x,p.y,R,d,p.slot,'nova',0,380);
    if(w.evo)for(const q of S.players)if(!q.down&&d2(q.x,q.y,p.x,p.y)<R*R)heal(q,q.max*0.05);
    addFx({k:'ring',x:p.x,y:p.y-6,r:R,t:0,life:0.45,c:p.slot});sfx('nova');return true;
  },
  chain(p,w,l){
    const D=WEAP.chain,n=D.n(l)+(w.evo?4:0),d=D.dmg(l)*wdm(p,w),jr=180*(w.evo?1.5:1),forks=w.evo?3:1;
    const starts=nearest(p.x,p.y,420,forks);if(!starts.length)return false;
    for(const st of starts){let cur=st;const pts=[[p.x,p.y-16]],hit=new Set();
      for(let j=0;j<n&&cur;j++){
        const [px,py]=pts[pts.length-1];pts.push([(px+cur.x)/2+rand(-12,12),(py+cur.y)/2+rand(-12,12)],[cur.x,cur.y]);
        hit.add(cur.id);const from=cur;hurt(cur,d,0,0,0,p.slot,'chain',ES);
        let best=null,bd=jr*jr;near(from.x,from.y,jr,e=>{if(hit.has(e.id))return;const q=d2(e.x,e.y,from.x,from.y);if(q<bd){bd=q;best=e}});cur=best;
      }
      addFx({k:'zap',pts,t:0,life:0.2,c:p.slot})}
    sfx('zap');return true;
  },
  shards(p,w,l){
    const D=WEAP.shards,t=nearOrAhead(p,500),n=D.n(l)+p.st.proj,a=t?Math.atan2(t.y-p.y,t.x-p.x):Math.atan2(p.fy,p.fx),d=D.dmg(l)*wdm(p,w)*(w.evo?1.4:1);
    for(let i=0;i<n;i++){const aa=a+(i-(n-1)/2)*0.13;S.shots.push({k:w.evo?'lance':'shard',x:p.x,y:p.y-10,vx:Math.cos(aa)*540,vy:Math.sin(aa)*540,life:0.9,dmg:d,r:(w.evo?9:6)*p.st.area,pr:D.pr(l)+p.st.pierce,hit:[],c:p.slot,el:EC,fz:w.evo?1:0})}
    sfx('ice');return true;
  },
  strike(p,w,l){
    const D=WEAP.strike,n=(D.n(l)+tl(p,'conductor'))*(w.evo?2:1),R=D.rad(l)*p.st.area*(w.evo?1.5:1),d=D.dmg(l)*wdm(p,w);
    const ts=randomFoes(p.x,p.y,380,n);if(!ts.length)return false;
    for(const e of ts){aoe(e.x,e.y,R,d,p.slot,'strike',ES,60);addFx({k:'sky',x:e.x,y:e.y,r:R,t:0,life:0.3,c:6})}
    sfx('thunder');return true;
  },
  flask(p,w,l){
    const D=WEAP.flask,n=D.n(l)+Math.ceil(p.st.proj/2),R=D.rad(l)*p.st.area*(w.evo?1.5:1),ts=randomFoes(p.x,p.y,420,n);
    for(let i=0;i<n;i++){const e=ts[i%Math.max(1,ts.length)];const tx=e?e.x:p.x+p.fx*160+rand(-40,40),ty=e?e.y:p.y+p.fy*160+rand(-40,40);
      S.shots.push({k:'flask',x:p.x,y:p.y-12,sx:p.x,sy:p.y-12,tx,ty,t:0,life:0.55,dmg:D.dmg(l)*wdm(p,w)*(w.evo?1.6:1)*2,r:R,c:p.slot,pr:0,hit:[],dur:(3+0.25*l)*(w.evo?1.5:1),noHit:1})}
    sfx('lob');return true;
  },
  glaive(p,w,l){
    const D=WEAP.glaive,n=D.n(l)+tl(p,'flurry')+p.st.proj+(w.evo?3:0),ts=nearest(p.x,p.y,360,n),d=D.dmg(l)*wdm(p,w),base=Math.atan2(p.fy,p.fx);
    for(let i=0;i<n;i++){const e=ts[i];const a=e?Math.atan2(e.y-p.y,e.x-p.x)+rand(-0.1,0.1):base+(i-(n-1)/2)*0.5;
      S.shots.push({k:'glv',x:p.x,y:p.y-8,vx:Math.cos(a)*620,vy:Math.sin(a)*620,life:1.6,out:0.42,dmg:d,r:11*p.st.area,pr:99,hit:[],c:p.slot,el:0,rot:0})}
    sfx('swing');return true;
  },
  turret(p,w,l){
    const cap=WEAP.turret.n(l)+(p.st.proj>0?1:0)+p.st.tcap;if((p.mc.turret||0)>=cap)return false;
    const a=Math.random()*TAU;spawnMinion(p,'turret',{x:p.x+Math.cos(a)*40,y:p.y+Math.sin(a)*24,life:14+3*tl(p,'overclock')});sfx('lob');return true;
  }
};
function sparkAt(p,x,y,e,l,dm,evo){
  if(l===undefined){const w=p.w.bolt||{lv:1,bon:0};l=w.lv;dm=wdm(p,w);evo=w.evo}
  const dx=e.x-x,dy=e.y-y,dd=Math.hypot(dx,dy)||1,kd=tl(p,'kindling');
  S.shots.push({k:'bolt',x,y,vx:dx/dd*470+rand(-60,60),vy:dy/dd*470+rand(-60,60),life:1.4,dmg:WEAP.bolt.dmg(l)*dm,r:6,pr:WEAP.bolt.pr(l)+p.st.pierce,hit:[],tg:e.id,c:p.slot,el:EF,ex:(kd?0.15+0.15*kd:0)+(evo?0.5:0)});
}
function orbitGeo(p,w){const b=tl(p,'brightlamp');return [WEAP.orbit.n(w.lv)+b+(w.evo?2:0),WEAP.orbit.rad(w.lv)*p.st.area*(1+0.1*b)*(w.evo?1.3:1)]}
function orbitHits(p,w){
  const D=WEAP.orbit,[n,R]=orbitGeo(p,w),d=D.dmg(w.lv)*wdm(p,w);
  for(let i=0;i<n;i++){const a=S.t*3+i*TAU/n,bx=p.x+Math.cos(a)*R,by=p.y-6+Math.sin(a)*R;
    near(bx,by,50,e=>{if(S.t<e.oh[p.slot])return;if(d2(e.x,e.y,bx,by)<(e.r+12)*(e.r+12)){e.oh[p.slot]=S.t+0.5;const dx=e.x-p.x,dy=e.y-p.y,dd=Math.hypot(dx,dy)||1;hurt(e,d,dx/dd,dy/dd,140,p.slot,'orbit',EF)}})}
}
const synDmg=(p,ids,m)=>ids.reduce((s,id)=>s+(p.w[id]?WEAP[id].dmg(p.w[id].lv)*(1+(p.w[id].bon||0)):0),0)*p.st.dmg*m;
const synOn=(p,id)=>!!p.syn[id];
function timer(p,k,dt,every){p.sy[k]=(p.sy[k]||0)-dt;if(p.sy[k]<=0){p.sy[k]=every;return true}return false}
function weapons(p,dt){
  const cm=cdm(p);
  for(const id in p.w){const w=p.w[id],D=WEAP[id];
    if(id==='orbit'){orbitHits(p,w);continue}
    if(D.sum&&id!=='turret'){summonTick(p,id,w,dt);continue}
    if(w.ec>0){w.ec-=dt;if(w.ec<=0){w.echo=1;FIRE[id](p,w,w.lv);w.echo=0}}
    w.cd-=dt;if(w.cd>0)continue;
    const ok=FIRE[id](p,w,w.lv);
    w.cd=ok?D.cd(w.lv)*cm*(id==='volley'?1-0.07*tl(p,'fleet'):1)*(id==='turret'?1:1):0.12;
    if(ok&&p.uq.twinsoul&&id!=='turret')w.ec=0.15;
  }
  /* auras from class talents */
  if(timer(p,'aura',dt,0.5)){
    const sg=tl(p,'searing'),sf=tl(p,'staticfield'),mi=tl(p,'miasma');
    if(sg)near(p.x,p.y,135,e=>{if(d2(e.x,e.y,p.x,p.y)<(95*p.st.area+e.r)**2)hurt(e,(4+5*sg)*0.5*p.st.dmg,0,0,0,p.slot,'sear',EF)});
    if(sf)near(p.x,p.y,150,e=>{if(d2(e.x,e.y,p.x,p.y)<(110*p.st.area+e.r)**2)hurt(e,(3+4*sf)*0.5*p.st.dmg,0,0,0,p.slot,'aura',ES)});
    if(mi)near(p.x,p.y,150,e=>{if(d2(e.x,e.y,p.x,p.y)<(110*p.st.area+e.r)**2)hurt(e,(3+4*mi)*0.5*p.st.dmg,0,0,0,p.slot,'aura',EP)});
  }
  /* synergies */
  if(synOn(p,'starfall')&&timer(p,'star',dt,2.5)){const d=synDmg(p,['bolt','volley'],1.2);for(const e of randomFoes(p.x,p.y,420,5))S.later.push({k:'star',x:e.x,y:e.y,t:0.5,d,s:p.slot})}
  if(synOn(p,'frostorm')&&timer(p,'frost',dt,3)){const d=synDmg(p,['shards','strike','chain'],1);for(const e of randomFoes(p.x,p.y,400,3)){
    near(e.x,e.y,120,o=>{if(d2(o.x,o.y,e.x,e.y)<80*80)applyEl(o,EC,d,p,1)});aoe(e.x,e.y,80,d,p.slot,'strike',ES,60);addFx({k:'sky',x:e.x,y:e.y,r:80,t:0,life:0.35,c:5})}}
  if(synOn(p,'tempest')){const R=95*p.st.area,d=synDmg(p,['cleave','glaive'],0.5);
    for(let i=0;i<3;i++){const a=-S.t*5+i*TAU/3,bx=p.x+Math.cos(a)*R,by=p.y-6+Math.sin(a)*R;
      near(bx,by,50,e=>{if(S.t<e.th[p.slot])return;if(d2(e.x,e.y,bx,by)<(e.r+16)**2){e.th[p.slot]=S.t+0.35;hurt(e,d,0,0,60,p.slot,'tempest',0)}})}}
  if(synOn(p,'sunburst')&&timer(p,'sun',dt,3)){const R=140*p.st.area,d=synDmg(p,['nova','orbit'],0.7);aoe(p.x,p.y,R,d,p.slot,'nova',EF,200);
    S.pools.push({x:p.x,y:p.y,r:120*p.st.area,t:0,life:2.5,dps:d*0.4,el:EF,o:p.slot,k:'fire'});addFx({k:'ring',x:p.x,y:p.y-6,r:R,t:0,life:0.5,c:4})}
  /* relics */
  if(p.relic&&p.relic.h){const id=p.relic.id;
    if(id==='seed'&&timer(p,'seed',dt,5)){near(p.x,p.y,170,e=>{if(d2(e.x,e.y,p.x,p.y)<130*130){applyEl(e,EC,10,p,1);hurt(e,(10+2*S.wave)*p.st.dmg,0,0,0,p.slot,'nova',0)}});addFx({k:'ring',x:p.x,y:p.y-6,r:130,t:0,life:0.5,c:5})}
    if(id==='shard'&&timer(p,'shard',dt,2)){for(const e of randomFoes(p.x,p.y,360,3)){aoe(e.x,e.y,50,(20+4*S.wave)*p.st.dmg,p.slot,'strike',ES,40);addFx({k:'sky',x:e.x,y:e.y,r:50,t:0,life:0.3,c:6})}}
  }
  if(p.sets.storm>=3&&timer(p,'storm',dt,4)){for(const e of randomFoes(p.x,p.y,380,5)){aoe(e.x,e.y,55,(18+3*S.wave)*p.st.dmg,p.slot,'strike',ES,40);addFx({k:'sky',x:e.x,y:e.y,r:55,t:0,life:0.3,c:6})}}
  if(p.uq.worldsplit&&timer(p,'world',dt,6)){const [vx,vy]=viewSize(p),vw=vx/2+40,vh=vy/2+40,d=(40+10*S.wave)*p.st.dmg;
    for(const e of S.foes)if(!e.dead&&Math.abs(e.x-p.x)<vw&&Math.abs(e.y-p.y)<vh)hurt(e,d,0,0,0,p.slot,'combo',0);addFx({k:'flash',x:p.x,y:p.y,r:0,t:0,life:0.35,c:p.slot});S.shake=Math.max(S.shake,4)}
  if(tl(p,'scrapshield')&&timer(p,'scrap',dt,8))p.shield=20*tl(p,'scrapshield')*(1+S.wave*0.05);
}
function teamWeapons(dt){
  if(!tetherOn())return;S.team.tcd-=dt;if(S.team.tcd>0)return;S.team.tcd=0.2;
  const ps=alive(),l=S.team.tether,dm=ps.reduce((s,p)=>s+p.st.dmg,0)/ps.length,ar=ps.reduce((s,p)=>s+p.st.area,0)/ps.length;
  const w=WEAP.tether.w(l)*ar,d=WEAP.tether.dmg(l)*dm;
  for(const [a,b] of tetherPairs())for(const e of S.foes){if(e.dead)continue;if(segDist(e.x,e.y,a.x,a.y-10,b.x,b.y-10)<w+e.r)hurt(e,d,0,0,0,-1,'link',0)}
}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1;const t=clamp(((px-ax)*dx+(py-ay)*dy)/L2,0,1);return Math.hypot(px-ax-t*dx,py-ay-t*dy)}

/* ---------- summons ---------- */
const MT={
  moss:{r:9,spd:205,hp:l=>26+6*l},wisp:{r:7,spd:230,hp:l=>20+5*l,fly:1},hulk:{r:20,spd:105,hp:l=>180+60*l},spore:{r:8,spd:255,hp:()=>14},
  fmoth:{r:8,spd:300,hp:l=>16+4*l,fly:1},turret:{r:13,spd:0,hp:l=>60+20*l},treant:{r:34,spd:95,hp:()=>900},blight:{r:12,spd:200,hp:()=>400,fly:1},
  rime:{r:16,spd:200,hp:()=>500,fly:1},drake:{r:12,spd:260,hp:()=>1,fly:1,inv:1}};
const MIX={};Object.keys(MT).forEach((k,i)=>MIX[k]=i);const MKD=Object.keys(MT);
function capOf(p,type){const wid=SUMW[type],w=p.w[wid];if(!w)return 0;return Math.min(MCAP,WEAP[wid].n(w.lv)+3*tl(p,'swarm')+p.st.mcap)}
function spawnMinion(p,type,o){
  const T=MT[type],wid=SUMW[type]||type,w=p.w[wid]||{lv:5,bon:0},lv=w.lv;
  const hp=(type==='treant'?900+60*S.wave:type==='blight'||type==='rime'?400+40*S.wave:T.hp(lv))*p.st.mhp*(1+0.3*tl(p,'brood'))*(w.evo?1.5:1);
  const a=Math.random()*TAU,x=o.x!==undefined?o.x:p.x+Math.cos(a)*24,y=o.y!==undefined?o.y:p.y+Math.sin(a)*14;
  const m={mn:1,t:type,id:S.mid++,o:p.slot,x,y,r:T.r*(w.evo&&type!=='turret'?1.25:1),hp,max:hp,cd:0.4,tg:0,rt:0,ix:Math.random()*TAU,lg:0,inv:0.6,fl:0,ph:Math.random()*TAU,vx:0,vy:0,face:1,life:o.life||0,tmp:o.tmp||0,evo:w.evo?1:0};
  S.minions.push(m);p.mc[type]=(p.mc[type]||0)+1;
  if(S.parts.length<PCAP)for(let i=0;i<4;i++)S.parts.push({x,y:y+4,vx:rand(-60,60),vy:rand(-110,-30),t:0,life:rand(0.3,0.5),c:type==='fmoth'?'#bff0ff':type==='wisp'?'#ffd08a':'#8fe39a',s:rand(2,3)});
  return m;
}
function summonTick(p,id,w,dt){
  const type=WEAP[id].sum;w.cd-=dt;if(w.cd>0)return;
  const cap=capOf(p,type);if((p.mc[type]||0)>=cap){w.cd=0.25;return}
  const br=tl(p,'brood');w.cd=WEAP[id].cd(w.lv)*cdm(p)*p.st.mcd/(1+0.25*br);
  spawnMinion(p,type,{});
  const og=tl(p,'overgrowth');if(og&&Math.random()<0.15*og&&(p.mc[type]||0)<cap)spawnMinion(p,type,{});
}
function minionDmg(p,m){
  const wid=m.t==='turret'?'turret':SUMW[m.t],w=(wid&&p.w[wid])||{lv:5,bon:0},base=wid&&WEAP[wid]?WEAP[wid].dmg(w.lv):(20+6*S.wave)*MB;
  return base*(1+(w.bon||0))*p.st.mdmg*p.st.dmg*(1+0.2*tl(p,'feral'))*(m.evo?1.6:1);
}
function minionDeath(m,p){
  const rb=tl(p,'rotburst');if(rb&&m.t!=='turret'){aoe(m.x,m.y,72,(20+20*rb)*p.st.mdmg*p.st.dmg,p.slot,'rot',EP,160);addFx({k:'ring',x:m.x,y:m.y,r:72,t:0,life:0.35,c:p.slot})}
  if(S.parts.length<PCAP)for(let i=0;i<6;i++)S.parts.push({x:m.x,y:m.y,vx:rand(-90,90),vy:rand(-120,40),t:0,life:rand(0.3,0.5),c:m.t==='turret'?'#b8a27a':'#5d9e5c',s:rand(2,3)});
}
function mGrid(){mgrid.clear();for(const m of S.minions){const k=gkey(Math.floor(m.x/32),Math.floor(m.y/32));let a=mgrid.get(k);if(!a){a=[];mgrid.set(k,a)}a.push(m)}}
function updMinions(dt){
  for(const p of S.players)p.mc={};
  for(const m of S.minions){
    const p=PL[m.o];if(!p){m.dead=1;continue}
    const wid=SUMW[m.t];
    if(wid&&!p.w[wid]){m.dead=1;continue}
    if(m.t==='treant'&&!p.syn.eldertreant||m.t==='blight'&&!p.syn.blightflame||m.t==='rime'&&!p.syn.rimemother){m.dead=1;continue}
    if(m.life>0){m.life-=dt;if(m.life<=0){m.dead=1;continue}}
    if(m.tmp>0){m.tmp-=dt;if(m.tmp<=0){m.dead=1;continue}}
    m.inv-=dt;m.fl-=dt;m.lg-=dt;m.cd-=dt;m.rt-=dt;
    const T=MT[m.t],fer=tl(p,'feral'),hunt=420*p.st.area,sp=T.spd*(1+0.1*fer)*p.st.mspd;
    if(m.t==='turret'){
      if(m.cd<=0){const t=nearest(m.x,m.y,300,1)[0];if(t){m.cd=0.8/(1+0.2*tl(p,'overclock'));const dx=t.x-m.x,dy=t.y-m.y-6,dd=Math.hypot(dx,dy)||1;
        S.shots.push({k:'tb',x:m.x,y:m.y-18,vx:dx/dd*600,vy:dy/dd*600,life:0.7,dmg:minionDmg(p,{t:'turret',evo:p.w.turret&&p.w.turret.evo}),r:6,pr:0,hit:[],c:p.slot,el:ES,ch:(p.w.turret&&p.w.turret.evo)||p.syn.teslagrid?2:0})}else m.cd=0.3}
    }else if(m.t==='drake'){
      const a=S.t*1.2+m.ix;const tx=p.x+Math.cos(a)*60,ty=p.y-30+Math.sin(a)*24;m.x+=(tx-m.x)*Math.min(1,dt*4);m.y+=(ty-m.y)*Math.min(1,dt*4);m.face=Math.cos(a)<0?1:-1;
      if(m.cd<=0){const t=nearest(m.x,m.y,240,1)[0];if(t){m.cd=1.5;const a2=Math.atan2(t.y-m.y,t.x-m.x),d=(15+S.wave*3)*p.st.dmg;
        near(m.x,m.y,230,e=>{const dx=e.x-m.x,dy=e.y-m.y,q=Math.hypot(dx,dy)||1;if(q<200&&Math.abs(angDiff(Math.atan2(dy,dx),a2))<0.45)hurt(e,d,dx/q,dy/q,80,p.slot,'min',EF)});
        addFx({k:'cone',x:m.x,y:m.y,a:a2,r:200,t:0,life:0.3,c:4})}else m.cd=0.3}
      continue;
    }else{
      let tg=m.tg?byId.get(m.tg):null;
      if(tg&&(tg.dead||d2(tg.x,tg.y,p.x,p.y)>hunt*hunt))tg=null;
      if(!tg&&m.rt<=0){m.rt=0.25+Math.random()*0.2;let bd=(270*p.st.area)**2;
        near(m.x,m.y,270*p.st.area,e=>{const q=d2(e.x,e.y,m.x,m.y);if(q<bd&&d2(e.x,e.y,p.x,p.y)<hunt*hunt){bd=q;tg=e}})}
      m.tg=tg?tg.id:0;
      const od=Math.hypot(p.x-m.x,p.y-m.y);
      if(od>560){m.x=p.x+rand(-30,30);m.y=p.y+rand(-20,20);m.vx=m.vy=0;continue}
      const ranged=m.t==='wisp'||m.t==='blight';
      let tx,ty,stop;
      if(tg&&!ranged){tx=tg.x;ty=tg.y;stop=tg.r+m.r*0.5}
      else{const a=m.ix+S.t*(ranged?0.9:0.5),rr=m.t==='hulk'||m.t==='treant'?80:ranged?70:58;tx=p.x+Math.cos(a)*rr;ty=p.y+(T.fly?-24:4)+Math.sin(a)*rr*0.6;stop=3}
      const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy)||1,v=sp*(!tg&&od>300?1.5:1);
      if(d>stop){const st=Math.min(d-stop,v*dt);m.x+=dx/d*st;m.y+=dy/d*st;if(Math.abs(dx)>3)m.face=dx>0?1:-1}
      if(tg&&m.cd<=0){
        const ex=tg.x-m.x,ey=tg.y-m.y,ed=Math.hypot(ex,ey)||1,dm=minionDmg(p,m);
        if(m.t==='wisp'&&ed<260){m.cd=1.1/(m.evo?1.5:1);const nb=m.evo?2:1;for(let i=0;i<nb;i++)S.shots.push({k:'wb',x:m.x,y:m.y,vx:ex/ed*480+rand(-40,40),vy:ey/ed*480+rand(-40,40),life:0.8,dmg:dm,r:5,pr:0,hit:[],c:p.slot,el:EF,tg:tg.id})}
        else if(m.t==='blight'&&ed<300){m.cd=1.6;S.shots.push({k:'bomb',x:m.x,y:m.y,sx:m.x,sy:m.y,tx:tg.x,ty:tg.y,t:0,life:0.5,dmg:dm*1.5,r:55,c:p.slot,pr:0,hit:[],noHit:1,el:EF|EP})}
        else if(ed<tg.r+m.r+8){
          if(m.t==='hulk'||m.t==='treant'){m.cd=1.4;const R=(m.t==='treant'?90:60)*(m.evo?1.5:1);aoe(m.x,m.y,R,dm,p.slot,'min',0,200);addFx({k:'ring',x:m.x,y:m.y+6,r:R,t:0,life:0.3,c:p.slot})}
          else if(m.t==='spore'){m.dead=1;aoe(m.x,m.y,45,dm,p.slot,'min',EP,80);addFx({k:'burst',x:m.x,y:m.y,r:45,t:0,life:0.3,c:7});
            if(m.evo)S.pools.push({x:m.x,y:m.y,r:55,t:0,life:3,dps:dm*0.5,el:EP,o:p.slot,k:'poison'});continue}
          else if(m.t==='fmoth'){m.cd=0.9;m.lg=0.16;hurt(tg,dm,ex/ed,ey/ed,30,p.slot,'min',EC);if(m.evo)applyEl(tg,EC,dm,p,1)}
          else{m.cd=0.7;m.lg=0.16;hurt(tg,dm,ex/ed,ey/ed,45,p.slot,'moss',0)}
        }
      }
      if(m.t==='rime'&&m.cd<=0){m.cd=4;near(m.x,m.y,150,e=>{if(d2(e.x,e.y,m.x,m.y)<120*120){applyEl(e,EC,10,p,1);hurt(e,minionDmg(p,m)*0.5,0,0,0,p.slot,'min',0)}});addFx({k:'ring',x:m.x,y:m.y,r:120,t:0,life:0.5,c:5})}
      if(m.t==='treant'&&(m.c2=(m.c2||8)-dt)<=0){m.c2=8;for(let i=0;i<2;i++)spawnMinion(p,'moss',{x:m.x+rand(-30,30),y:m.y+rand(-20,20),tmp:10})}
    }
    m.x+=m.vx*dt;m.y+=m.vy*dt;const dec=Math.max(0,1-dt*8);m.vx*=dec;m.vy*=dec;
    if(m.inv<=0&&!S.demo&&!MT[m.t].inv)near(m.x,m.y,m.r+60,e=>{if(m.inv>0||e.dead||e.fz>0)return;const R=e.r+m.r;if(d2(e.x,e.y,m.x,m.y)>=R*R)return;
      m.hp-=e.dmg*0.5;m.inv=0.5;m.fl=0.08;if(m.t!=='turret'){const ex=m.x-e.x,ey=m.y-e.y,ed=Math.hypot(ex,ey)||1;m.vx+=ex/ed*130;m.vy+=ey/ed*130}});
    if(m.hp<=0&&!m.dead){m.dead=1;minionDeath(m,p)}
  }
  S.minions=S.minions.filter(m=>!m.dead);
  for(const m of S.minions){const p=PL[m.o];if(p&&!m.tmp)p.mc[m.t]=(p.mc[m.t]||0)+1}
  /* unique summons from synergies come back after a while */
  for(const p of S.players){if(p.down)continue;for(const [sid,type] of [['eldertreant','treant'],['blightflame','blight'],['rimemother','rime']]){
    if(p.syn[sid]&&!(p.mc[type]>0)){p.sy['re'+type]=(p.sy['re'+type]||0)-dt;if(p.sy['re'+type]<=0){p.sy['re'+type]=10;spawnMinion(p,type,{})}}}
    if(p.relic&&p.relic.h&&p.relic.id==='egg'&&!(p.mc.drake>0))spawnMinion(p,'drake',{})}
  /* keep them from piling onto one spot */
  mGrid();
  for(const [k,a] of mgrid){const cx=Math.floor(k/60000)-30000,cy=k%60000-30000;
    for(const m of a){if(m.t==='turret')continue;for(let ox=-1;ox<=1;ox++)for(let oy=-1;oy<=1;oy++){const b2=mgrid.get(gkey(cx+ox,cy+oy));if(!b2)continue;
      for(const o of b2){if(o.id<=m.id||o.t==='turret')continue;let dx=o.x-m.x,dy=o.y-m.y;const q=dx*dx+dy*dy,R=(m.r+o.r)*0.8;if(q>=R*R||q===0)continue;
        const dd=Math.sqrt(q),push=(R-dd)*0.5;dx/=dd;dy/=dd;m.x-=dx*push;m.y-=dy*push;o.x+=dx*push;o.y+=dy*push}}}}
  /* arcs between a tinker's turrets */
  for(const p of S.players){const ar=tl(p,'arcrelay');if(!(ar||p.syn.teslagrid)||p.down)continue;if(!timer(p,'arc',dt,0.25))continue;
    const ts=S.minions.filter(m=>m.o===p.slot&&m.t==='turret');const pts=[p,...ts];const d=(6+5*Math.max(1,ar))*0.25*p.st.dmg*(p.syn.teslagrid?2:1);
    for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1];for(const e of S.foes)if(!e.dead&&segDist(e.x,e.y,a.x,a.y-10,b.x,b.y-14)<10+e.r)hurt(e,d,0,0,0,p.slot,'aura',ES)}}
}

/* ===== 06-world.js ===== */
/* ---------- projectiles, pools and delayed blasts ---------- */
function landLob(s){
  if(s.k==='flask'){const o=PL[s.c];S.pools.push({x:s.tx,y:s.ty,r:s.r,t:0,life:s.dur,dps:s.dmg,el:EP|(o&&o.syn.pyreplague?EF:0),o:s.c,k:o&&o.syn.pyreplague?'pyre':'poison'})}
  else{aoe(s.tx,s.ty,s.r,s.dmg,s.c,'min',s.el,120);addFx({k:'burst',x:s.tx,y:s.ty,r:s.r,t:0,life:0.35,c:4})}
}
function updShots(dt){
  for(const s of S.shots){
    s.life-=dt;
    if(s.k==='flask'||s.k==='bomb'){s.t+=dt;const k=clamp(s.t/0.55,0,1);s.x=s.sx+(s.tx-s.sx)*k;s.y=s.sy+(s.ty-s.sy)*k-Math.sin(k*Math.PI)*60;if(s.life<=0)landLob(s);continue}
    if(s.k==='bolt'||s.k==='wb'){
      let tg=byId.get(s.tg);
      if(!tg||tg.dead){tg=s.tg>0?nearest(s.x,s.y,200,1)[0]:null;s.tg=tg?tg.id:-1}
      if(tg){const dx=tg.x-s.x,dy=tg.y-s.y,dd=Math.hypot(dx,dy)||1,k=Math.min(1,dt*7);s.vx+=(dx/dd*500-s.vx)*k;s.vy+=(dy/dd*500-s.vy)*k}
    }
    if(s.k==='glv'){s.rot+=dt*20;s.out-=dt;const o=PL[s.c];
      if(s.out<=0&&o){if(!s.back){s.back=1;s.hit=[]}const dx=o.x-s.x,dy=o.y-8-s.y,dd=Math.hypot(dx,dy)||1;s.vx=dx/dd*700;s.vy=dy/dd*700;if(dd<24)s.life=0}}
    s.x+=s.vx*dt;s.y+=s.vy*dt;
    if(s.c<0){for(const p of S.players){if(!p.down&&d2(p.x,p.y-8,s.x,s.y)<(s.r+11)*(s.r+11)){hurtPlayer(p,s.dmg);s.life=0}}continue}
    if(s.noHit)continue;
    near(s.x,s.y,s.r+44,e=>{
      if(s.life<=0||s.hit.includes(e.id))return;
      if(d2(e.x,e.y,s.x,s.y)<(e.r+s.r)*(e.r+s.r)){s.hit.push(e.id);const v=Math.hypot(s.vx,s.vy)||1;
        hurt(e,s.dmg,s.vx/v,s.vy/v,s.k==='thorn'?90:s.k==='cres'?160:60,s.c,s.k==='wb'||s.k==='tb'?'min':s.k,s.el||0);
        if(s.fz)applyEl(e,EC,s.dmg,PL[s.c],1);
        if(s.ex){const ex=s.dmg*s.ex,R=46;near(e.x,e.y,R+40,o=>{if(o!==e&&d2(o.x,o.y,e.x,e.y)<(R+o.r)*(R+o.r))hurt(o,ex,0,0,0,s.c,'kin',EF)});addFx({k:'ring',x:e.x,y:e.y,r:R,t:0,life:0.25,c:s.c})}
        if(s.ch>0){let cur=e,n=s.ch;const hit=new Set([e.id]),pts=[[e.x,e.y]];while(n-->0&&cur){let best=null,bd=170*170;near(cur.x,cur.y,170,o=>{if(hit.has(o.id))return;const q=d2(o.x,o.y,cur.x,cur.y);if(q<bd){bd=q;best=o}});
          if(!best)break;hit.add(best.id);pts.push([best.x,best.y]);hurt(best,s.dmg*0.7,0,0,0,s.c,'min',ES);cur=best}if(pts.length>1)addFx({k:'zap',pts,t:0,life:0.18,c:s.c})}
        if(s.pr--<=0)s.life=0}
    });
  }
  S.shots=S.shots.filter(s=>s.life>0);
}
function updPools(dt){
  for(const q of S.pools){q.t+=dt;q.tk=(q.tk||0)-dt;if(q.tk>0)continue;q.tk=0.5;
    if(q.o===-9){for(const p of S.players)if(!p.down&&d2(p.x,p.y,q.x,q.y)<q.r*q.r)hurtPlayer(p,q.dps*0.5);continue}
    near(q.x,q.y,q.r+40,e=>{if(d2(e.x,e.y,q.x,q.y)<(q.r+e.r*0.5)**2)hurt(e,q.dps*0.5,0,0,0,q.o,'dot',0);if(!e.dead&&q.el)applyEl(e,q.el,q.dps*0.5,PL[q.o])})}
  S.pools=S.pools.filter(q=>q.t<q.life);
  if(S.pools.length>60)S.pools.splice(0,S.pools.length-60);
}
function updLater(dt){
  for(const l of S.later){l.t-=dt;if(l.t>0)continue;
    if(l.k==='star'){aoe(l.x,l.y,60,l.d,l.s,'star',EF|EP,80);addFx({k:'burst',x:l.x,y:l.y,r:60,t:0,life:0.35,c:4})}
    else if(l.k==='wrath'){aoe(l.x,l.y,100,l.d,l.s,'combo',0,200);addFx({k:'burst',x:l.x,y:l.y,r:100,t:0,life:0.4,c:l.s})}}
  S.later=S.later.filter(l=>l.t>0);
}

/* ---------- foes ---------- */
const foeBob=e=>Math.sin(S.t*6+e.ph)*(e.k==='brute'||e.boss||e.k==='bloat'?1:2);
function updFoes(dt,vw,vh){
  const tn=S.minions.filter(m=>m.t==='hulk'||m.t==='treant'),slowF=S.players.some(p=>!p.down&&p.uq.chrono)?0.7:1;
  const cap=foeCap();
  for(const e of S.foes){
    if(e.dead)continue;
    e.fl-=dt;e.dt-=dt;
    if(e.bn>0){e.bn-=dt;if(e.bn<=0)e.bd=0}if(e.pn>0){e.pn-=dt;if(e.pn<=0)e.pd=0}if(e.ch>0){e.ch-=dt;if(e.ch<=0)e.cs=0}if(e.fz>0)e.fz-=dt;if(e.sk>0)e.sk-=dt;if(e.blT>0){e.blT-=dt;if(e.blT<=0)e.bld=0}
    e.tick-=dt;
    if(e.tick<=0){e.tick=0.5;const dd=(e.bn>0?e.bd:0)+(e.pn>0?e.pd:0)+(e.blT>0?e.bld*(e.fz>0?1:1.5):0);if(dd>0)hurt(e,dd*0.5,0,0,0,e.bo>=0?e.bo:e.po>=0?e.po:e.blo,'dot',0);if(e.dead)continue;
      if(e.tr){if(e.tr.includes('regen'))e.hp=Math.min(e.max,e.hp+e.max*0.015);
        for(const p of S.players){if(p.down)continue;const q=d2(p.x,p.y,e.x,e.y);
          if(e.tr.includes('fire')&&q<(e.r+70)**2)hurtPlayer(p,e.dmg*0.25);if(e.tr.includes('cold')&&q<(e.r+90)**2)p.slow=1.2}}}
    let tx,ty,tp=null;
    if(e.tgT>0){e.tgT-=dt}else{e.tgT=0.4;e.tg=null;let bd=170*170;for(const m of tn){const q=d2(m.x,m.y,e.x,e.y);if(q<bd){bd=q;e.tg=m}}}
    if(e.tg&&!e.tg.dead){tx=e.tg.x;ty=e.tg.y}else{tp=nearestPlayer(e.x,e.y);tx=tp?tp.x:S.cam.x;ty=tp?tp.y:S.cam.y}
    let dx=tx-e.x,dy=ty-e.y;const d=Math.hypot(dx,dy)||1;dx/=d;dy/=d;
    if(e.gr&&tp){dx=-dx;dy=-dy}
    let sp=e.spd*slowF*(e.ch>0?0.6:1)*(e.zsT>S.t?0.7:1)*(e.sl>S.t?1-e.slv:1);
    if(e.fz>0)sp=0;
    else if(e.k==='moth'){const w=Math.sin(S.t*3+e.ph)*0.9,c=Math.cos(w),s=Math.sin(w);const nx=dx*c-dy*s;dy=dx*s+dy*c;dx=nx}
    else if(e.k==='spitter'){
      if(d<230)sp=-e.spd*0.7;else if(d<300)sp=0;
      e.cd-=dt;if(e.cd<=0&&d<460){e.cd=2.8;S.shots.push({k:'spit',x:e.x,y:e.y-e.r*0.3,vx:dx*170,vy:dy*170,life:4,dmg:e.dmg,r:7,pr:0,hit:[],c:-1})}
    }else if(e.boss){
      e.cd-=dt;e.c2-=dt;
      if(e.bv===1){
        if(e.cd<=0){e.cd=4;for(let i=0;i<6;i++){const a=i/6*TAU;if(S.foes.length<cap+40)spawnFoe('moth',e.x+Math.cos(a)*80,e.y+Math.sin(a)*80)}}
        if(e.c2<=0){e.c2=6;for(let i=0;i<14;i++){const a=i/14*TAU;S.shots.push({k:'spit',x:e.x,y:e.y,vx:Math.cos(a)*190,vy:Math.sin(a)*190,life:4,dmg:e.dmg*0.6,r:8,pr:0,hit:[],c:-1})}}
      }else if(e.bv===2){
        if(e.cd<=0){e.cd=5;addFx({k:'ring',x:e.x,y:e.y,r:180,t:0,life:0.5,c:8});S.shake=Math.max(S.shake,8);for(const p of S.players)if(!p.down&&d2(p.x,p.y,e.x,e.y)<180*180)hurtPlayer(p,e.dmg)}
        if(e.c2<=0&&e.ds<=0){e.c2=8;e.ds=0.8;e.dx=dx;e.dy=dy}
      }else{
        if(e.cd<=0){e.cd=5;for(let i=0;i<8;i++){const a=i/8*TAU;if(S.foes.length<cap+40)spawnFoe('shade',e.x+Math.cos(a)*85,e.y+Math.sin(a)*85)}}
        if(e.c2<=0&&e.ds<=0){e.c2=7;e.ds=0.7;e.dx=dx;e.dy=dy}
      }
      if(e.ds>0){e.ds-=dt;sp=0;e.x+=e.dx*420*dt;e.y+=e.dy*420*dt}
    }
    if(e.tr&&e.fz<=0){
      if(e.tr.includes('tele')){e.tc-=dt;if(e.tc<=0){e.tc=rand(3,5);if(tp&&d>160){addFx({k:'ring',x:e.x,y:e.y,r:40,t:0,life:0.3,c:9});const a=Math.random()*TAU;e.x=tp.x+Math.cos(a)*90;e.y=tp.y+Math.sin(a)*70;addFx({k:'ring',x:e.x,y:e.y,r:40,t:0,life:0.3,c:9})}}}
      if(e.tr.includes('summ')){e.sc-=dt;if(e.sc<=0){e.sc=6;for(let i=0;i<3;i++)if(S.foes.length<cap+40)spawnFoe('shade',e.x+rand(-50,50),e.y+rand(-50,50))}}
      if(e.tr.includes('multi')){e.mc-=dt;if(e.mc<=0&&tp&&d<480){e.mc=3;for(let i=-1;i<=1;i++){const a=Math.atan2(dy,dx)+i*0.25;S.shots.push({k:'spit',x:e.x,y:e.y,vx:Math.cos(a)*180,vy:Math.sin(a)*180,life:3.5,dmg:e.dmg*0.6,r:7,pr:0,hit:[],c:-1})}}}
    }
    e.x+=(dx*sp+e.vx)*dt;e.y+=(dy*sp+e.vy)*dt;
    const dec=Math.max(0,1-dt*7);e.vx*=dec;e.vy*=dec;
    if(e.fz<=0&&!e.gr)for(const p of S.players)if(!p.down&&p.inv<=0&&d2(e.x,e.y,p.x,p.y)<(e.r+12)*(e.r+12)){hurtPlayer(p,e.dmg);if(e.tr&&e.tr.includes('vamp'))e.hp=Math.min(e.max,e.hp+e.max*0.1)}
    /* a foe left far behind every hero comes back in at the edge of someone's view */
    if(!e.boss){const np=tp||nearestPlayer(e.x,e.y);if(np){const [qw,qh]=viewSize(np);if(Math.abs(e.x-np.x)>qw/2+420||Math.abs(e.y-np.y)>qh/2+420){[e.x,e.y]=edgePoint(40);e.vx=e.vy=0}}}
  }
  separate();
}
/* foes push apart. Each nearby pair is looked at once, cell by cell with the cells beside it; a boss reaches
   further than one cell, so it looks around itself. */
function pushPair(e,o){
  let ox=o.x-e.x,oy=o.y-e.y;const q=ox*ox+oy*oy,R=e.r+o.r;if(q>=R*R||q===0)return;
  const dd=Math.sqrt(q),push=(R-dd)*0.5;ox/=dd;oy/=dd;
  const fe=e.boss?0:o.boss?1:0.5;e.x-=ox*push*fe;e.y-=oy*push*fe;o.x+=ox*push*(1-fe);o.y+=oy*push*(1-fe);
}
const NBR=[1,60000-1,60000,60000+1];
function separate(){
  for(const [k,a] of grid){
    for(let i=0;i<a.length;i++){const e=a[i];if(e.dead||e.boss)continue;for(let j=i+1;j<a.length;j++){const o=a[j];if(!o.dead&&!o.boss)pushPair(e,o)}}
    for(const dk of NBR){const b=grid.get(k+dk);if(!b)continue;
      for(const e of a){if(e.dead||e.boss)continue;for(const o of b)if(!o.dead&&!o.boss)pushPair(e,o)}}
  }
  for(const e of S.foes)if(e.boss&&!e.dead)near(e.x,e.y,e.r+40,o=>{if(o!==e&&!o.dead&&(!o.boss||o.id>e.id))pushPair(e,o)});
}
function updGems(dt){
  for(const g of S.gems){
    let best=null,bd=Infinity;
    if(g.to>=0&&PL[g.to]&&!PL[g.to].down){best=PL[g.to];bd=d2(best.x,best.y,g.x,g.y)}
    else for(const p of S.players){if(p.down)continue;const q=d2(p.x,p.y,g.x,g.y);if(q<bd){bd=q;best=p}}
    if(!best)continue;
    if(!g.m&&bd<(70*best.st.pick)**2)g.m=1;
    if(g.m){g.sp=(g.sp||120)+dt*900;const dx=best.x-g.x,dy=best.y-6-g.y,dd=Math.hypot(dx,dy)||1;
      g.x+=dx/dd*Math.min(dd,g.sp*dt);g.y+=dy/dd*Math.min(dd,g.sp*dt);
      if(dd<14){g.gone=1;collect(g,best)}}
  }
  S.gems=S.gems.filter(g=>!g.gone);
}

/* ---------- heroes ---------- */
const isLocal=p=>!p.bot&&(!S.online||p.slot===mySlot());
function padVec(gp){let ax=gp.axes[0]||0,ay=gp.axes[1]||0;if(Math.hypot(ax,ay)<0.2){ax=0;ay=0}
  if(gp.buttons[14]&&gp.buttons[14].pressed)ax=-1;if(gp.buttons[15]&&gp.buttons[15].pressed)ax=1;
  if(gp.buttons[12]&&gp.buttons[12].pressed)ay=-1;if(gp.buttons[13]&&gp.buttons[13].pressed)ay=1;return [ax,ay]}
function devVec(dev){
  let x=0,y=0;
  if(dev==='k0'||dev==='k1'){const K=KEYS[dev==='k0'?0:1];if(keys.has(K.l))x--;if(keys.has(K.r))x++;if(keys.has(K.u))y--;if(keys.has(K.d))y++}
  else if(dev&&dev[0]==='g'){const gp=PADS[+dev[1]];if(gp)[x,y]=padVec(gp)}
  return [x,y];
}
function readMove(p){
  const solo=S.players.filter(isLocal).length<2;let x=0,y=0;
  if(solo){for(const d of DEVS){const v=devVec(d);x+=v[0];y+=v[1]}}else{const v=devVec(p.dev);x=v[0];y=v[1]}
  for(const id in touch){const t=touch[id];if(!solo&&t.slot!==p.slot)continue;x+=t.mx;y+=t.my}
  const m=Math.hypot(x,y);if(m>1){x/=m;y/=m}return [x,y];
}
function demoMove(p){
  const a=S.t*0.45+(p.slot?Math.PI:0),tx=Math.cos(a)*150,ty=Math.sin(a*0.8)*90,dx=tx-p.x,dy=ty-p.y,d=Math.hypot(dx,dy);
  return d<6?[0,0]:[dx/d*Math.min(1,d/40),dy/d*Math.min(1,d/40)];
}
/* the AI helper: keeps clear of foes and shots, gathers light, revives fallen allies, stays with the team */
function botReach(p){let r=0;if(p.w.cleave)r=Math.max(r,85*p.st.area);if(p.w.orbit)r=Math.max(r,orbitGeo(p,p.w.orbit)[1]+10);return r}
function botMove(p){
  let fx=0,fy=0,threat=0;
  const mw=CLASSES[p.cls].w,rc=(mw==='cleave'||mw==='orbit')&&p.hp>p.max*0.35?botReach(p):0,R=rc?Math.max(40,rc*0.7):230;
  near(p.x,p.y,R,e=>{const dx=p.x-e.x,dy=p.y-e.y,q=Math.hypot(dx,dy)||1;const w=(e.boss?3:e.elite?2:1)*Math.pow(Math.max(0,1-(q-e.r)/R),2)*1.6;fx+=dx/q*w;fy+=dy/q*w;threat+=w});
  if(rc&&threat<3){const t=nearest(p.x,p.y,500,1)[0];if(t){const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy)||1;if(d>rc*0.6){fx+=dx/d*0.9;fy+=dy/d*0.9}}}
  for(const s of S.shots){if(s.c>=0)continue;const dx=p.x-s.x,dy=p.y-s.y,q=Math.hypot(dx,dy)||1;if(q<140){const w=(1-q/140)*2;fx+=dx/q*w;fy+=dy/q*w;threat+=w}}
  for(const q of S.pools){if(q.o!==-9)continue;const dx=p.x-q.x,dy=p.y-q.y,dd=Math.hypot(dx,dy)||1;if(dd<q.r+30){fx+=dx/dd*2;fy+=dy/dd*2}}
  let ax=0,ay=0;
  const fallen=S.players.find(q=>q.down&&q!==p);
  if(fallen&&threat<4){const dx=fallen.x-p.x,dy=fallen.y-p.y,d=Math.hypot(dx,dy)||1;if(d>30){ax+=dx/d*2.2;ay+=dy/d*2.2}}
  else{
    let g=null,gd=260*260;for(const o of S.gems){const q=d2(o.x,o.y,p.x,p.y);if(q<gd){gd=q;g=o}}
    if(g&&threat<2.5){const dx=g.x-p.x,dy=g.y-p.y,d=Math.hypot(dx,dy)||1;ax+=dx/d;ay+=dy/d}
    /* stay with the nearest player: heroes can roam apart now */
    let bud=null,bq=Infinity;for(const q of S.players){if(q.bot||q.down||q===p)continue;const dq=d2(q.x,q.y,p.x,p.y);if(dq<bq){bq=dq;bud=q}}
    if(bud){const dx=bud.x-p.x,dy=bud.y-p.y,d=Math.hypot(dx,dy)||1;if(d>170){ax+=dx/d*(d-170)/90;ay+=dy/d*(d-170)/90}}
    if(threat>0.3){const nx=-fy,ny=fx,m=Math.hypot(nx,ny)||1;ax+=nx/m*0.6;ay+=ny/m*0.6}
  }
  let x=fx*1.8+ax,y=fy*1.8+ay;const m=Math.hypot(x,y);if(m<0.15)return [0,0];if(m>1){x/=m;y/=m}return [x,y];
}
function revive(p,f,by){if(by>=0&&by!==p.slot&&PL[by])PL[by].rv=(PL[by].rv||0)+1;p.down=false;p.hp=Math.round(p.max*f);p.inv=1.5;p.rev=0;addFx({k:'ring',x:p.x,y:p.y-6,r:120,t:0,life:0.5,c:by>=0?by:p.slot});sfx('revive')}
function updPlayers(dt){
  for(const p of S.players){
    p.inv-=dt;p.hurt-=dt;p.slow-=dt;p.ice-=dt;p.ward-=dt;if(p.blT>0){p.blT-=dt;if(p.blT<=0)p.bl=0}
    if(p.down){
      if(S.rm===2){p.rev=0;continue}
      const h=S.players.find(q=>q!==p&&!q.down&&d2(q.x,q.y,p.x,p.y)<80*80);
      if(h){p.rev+=dt*(1+0.35*(h.meta.t.w4||0));if(p.rev>=2.5)revive(p,0.4,h.slot)}
      else p.rev=Math.max(0,p.rev-dt*0.6);
      if(p.down&&p.srev>0&&!S.demo){p.sreT-=dt;if(p.sreT<=0){p.srev--;revive(p,0.5,p.slot);S.banner={txt:`P${p.slot+1} gets back up`,t:0}}}
      continue;
    }
    if(S.online&&!p.bot&&!p.lost&&p.slot!==mySlot()){followRemote(p,dt);heal(p,p.st.regen*dt);continue}
    const [mx,my]=S.demo?demoMove(p):p.bot||p.lost?botMove(p):readMove(p),m=Math.hypot(mx,my);
    if(m>0.05&&!p.pw){const sp=pSpeed(p)*zoneSpd(p);p.x+=mx*sp*dt;p.y+=my*sp*dt;p.fx=mx/m;p.fy=my/m;if(Math.abs(mx)>0.15)p.face=mx>0?1:-1;p.walk+=dt*m;p.still=0}else p.still+=dt;
    if(p.bot||p.lost){const t=nearest(p.x,p.y,300,1)[0];if(t){const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy)||1;p.fx=dx/d;p.fy=dy/d;p.face=dx>0?1:-1}}
    if(p.st.burnStill&&p.still>0.5)p.hp=Math.max(1,p.hp-p.max*0.06*dt);
    heal(p,p.st.regen*dt);
  }
  for(const p of S.players){const wm=tl(p,'warmth');if(!wm||p.down)continue;
    for(const q of S.players)if(!q.down&&d2(q.x,q.y,p.x,p.y)<230*230)heal(q,0.8*wm*dt)}
}
/* shared screen (split screen turned off, players on one computer): nobody may drift off it */
function leash(vw,vh){
  if(S.online||PF.set.split||S.demo)return;
  const a=S.players.filter(p=>!p.down&&!p.bot);if(a.length<2)return;
  let cx=0,cy=0;for(const p of a){cx+=p.x;cy+=p.y}cx/=a.length;cy/=a.length;
  const lx=Math.max(150,vw*0.4),ly=Math.max(120,vh*0.36);
  for(const p of a){p.x=clamp(p.x,cx-lx,cx+lx);p.y=clamp(p.y,cy-ly,cy+ly)}
}
/* a friend's hero on the host: follow the position their computer reports */
function followRemote(p,dt){
  const g=NET&&NET.gs&&NET.gs[p.slot];if(!g||!Array.isArray(g.pos))return;
  const [x,y,face,walk,fx,fy]=g.pos.map(Number);if(!isFinite(x)||!isFinite(y))return;
  const k=Math.min(1,dt*18);p.x+=(x-p.x)*k;p.y+=(y-p.y)*k;p.face=face<0?-1:1;
  if(isFinite(walk))p.walk=walk/1000;if((fx||fy)&&isFinite(fx)&&isFinite(fy)){const m=Math.hypot(fx,fy);p.fx=fx/m;p.fy=fy/m}
}
function decay(dt){
  for(const t of S.texts)t.t+=dt;S.texts=S.texts.filter(t=>t.t<0.8);
  for(const q of S.parts){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=300*dt}S.parts=S.parts.filter(q=>q.t<q.life);
  for(const f of S.fx)f.t+=dt;S.fx=S.fx.filter(f=>f.t<f.life);
  for(const t of TOASTS)t.t+=dt;while(TOASTS.length&&TOASTS[0].t>4)TOASTS.shift();
  S.shake=PF.set.shake?Math.max(0,S.shake-dt*30):0;
  if(S.banner){S.banner.t+=dt;if(S.banner.t>3)S.banner=null}
}
/* the views on this screen: one per hero played here. Several heroes on one computer split the screen
   (2: side by side, 3 or 4: four panes, a spare one showing the whole team), unless split screen is off. */
function viewList(){
  const F={x:0,y:0,w:W,h:H,z:zoom};
  if(!S||S.demo||S.mode==='title')return [{...F,key:'all'}];
  if(S.online){const me=S.players.find(p=>p.slot===mySlot());return [{...F,key:me?'p'+me.slot:'all',p:me||null}]}
  const hs=S.players.filter(p=>!p.bot);
  if(hs.length===1)return [{...F,key:'p'+hs[0].slot,p:hs[0]}];
  if(!hs.length||!PF.set.split)return [{...F,key:'all'}];
  const g=4,out=[];
  if(hs.length===2){
    if(W>=H*0.9){const w=(W-g)/2;hs.forEach((p,i)=>out.push({x:i*(w+g),y:0,w,h:H,p}))}
    else{const h=(H-g)/2;hs.forEach((p,i)=>out.push({x:0,y:i*(h+g),w:W,h,p}))}
  }else{const w=(W-g)/2,h=(H-g)/2;for(let i=0;i<4;i++)out.push({x:(i%2)*(w+g),y:(i>>1)*(h+g),w,h,p:hs[i]||null,ov:!hs[i]})}
  for(const v of out){v.key=v.p?'p'+v.p.slot:'ov';v.z=vZoom(v.w,v.h,0.45);
    if(v.ov){let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const p of S.players){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y)}
      v.z=clamp(Math.min(v.w/(x1-x0+700),v.h/(y1-y0+500)),0.15,v.z);v.tx=(x0+x1)/2;v.ty=(y0+y1)/2}}
  return out;
}
function viewTarget(v){
  if(v.p)return [v.p.x,v.p.y];
  if(v.ov)return [v.tx,v.ty];
  const a=S.players.filter(p=>!p.down&&(S.demo||!p.bot)),ps=a.length?a:S.players;if(!ps.length)return null;
  let tx=0,ty=0;for(const p of ps){tx+=p.x;ty+=p.y}tx/=ps.length;ty/=ps.length;
  if(S.mode==='title')ty+=v.h/v.z*0.26;
  return [tx,ty];
}
function camFollow(dt){
  const vs=viewList(),k=Math.min(1,dt*5);
  for(const v of vs){const t=viewTarget(v);if(!t)continue;let c=S.cams[v.key];if(!c)c=S.cams[v.key]={x:t[0],y:t[1]};
    c.x+=(t[0]-c.x)*k;c.y+=(t[1]-c.y)*k;v.cam=c;
    if(v.p)VSZ[v.p.slot]=[v.w/v.z,v.h/v.z];else if(!v.ov)for(const p of S.players)if(!p.bot)VSZ[p.slot]=[v.w/v.z,v.h/v.z]}
  if(vs[0].cam){S.cam.x=vs[0].cam.x;S.cam.y=vs[0].cam.y}
}
const xpNeed=l=>Math.round((5+l*6+Math.pow(l,2)*1.5)*(1+0.3*(S.players.length-1)));
function step(dt){
  S.t+=dt;S.det=0;
  const vw=W/zoom,vh=H/zoom;
  indexPlayers();buildGrid();
  updPlayers(dt);
  leash(vw,vh);
  camFollow(dt);
  director(dt);
  worldTick(dt);tipTick(dt);
  for(const p of S.players)if(!p.down)weapons(p,dt);
  teamWeapons(dt);
  updMinions(dt);
  updShots(dt);
  updPools(dt);
  updLater(dt);
  updFoes(dt,vw,vh);
  updGems(dt);
  S.foes=S.foes.filter(e=>!e.dead);
  decay(dt);
  while(S.xp>=S.next)levelUp();
  if(S.pend>0&&(S.mode==='play'||S.mode==='title')){
    if(S.demo){for(const p of S.players){const o=roll(p,false);apply(p,o[Math.random()*o.length|0])}S.pend=0}
    else openLevel();
  }
  if(!S.demo&&S.mode==='play'&&S.players.every(p=>p.down&&!(p.srev>0&&S.rm!==2)))endGame();
}

/* ===== 07-extras.js ===== */
/* ---------- version 1.5: run modes, areas, night events, things on the map, bounties, duo bonuses,
   end-of-run awards, gifts, pings, first-run tips and the codex ---------- */

/* run modes, picked on the title screen; in an online game the host's choice counts */
const RMODE=[
  {name:'Normal',desc:'Endless waves. Every fifth brings a boss, then the shop.'},
  {name:'Boss rush',desc:'A boss every wave and the shop after every third. Fewer small foes, but far more light from each, and +25% gold.'},
  {name:'One life',desc:'No reviving: a hero who falls is out for the rest of the run. +50% gold and experience.'}];
const RM_REW=[1,1.25,1.5];
const bossWave=w=>S.rm===1||w%SHOP_EVERY===0;
const shopWave=w=>S.rm===1?w%3===0:w%SHOP_EVERY===0;
const rmBest=()=>[PF.best,PF.bestR,PF.bestH][S&&S.rm|0]|0;

/* areas: the land changes every ten waves, each with a hazard of its own */
const AREAS=[
  {name:'Gloamwood',g:'#10241f',sp:['rgba(28,62,51,0.26)','rgba(6,20,17,0.3)'],gr:['#1e4a3b','#2a6150'],pb:['#2b403b','#41605a'],fl:['#d9f0c0','#f3b6c9'],
    rk:['#2e423d','#22332f','#557069'],cap:'#3fae8a',hz:null,desc:'The old forest where every run begins. Nothing here but the dark.'},
  {name:'Sunken marsh',g:'#0f2224',sp:['rgba(30,70,64,0.3)','rgba(4,16,18,0.34)'],gr:['#2b5a46','#3d7058'],pb:['#26403c','#3a5c55'],fl:['#c8e6a0','#9fd8c8'],
    rk:['#2a3d3a','#1d2c2a','#4c6a62'],cap:'#7fbf5a',hz:'mire',desc:'Pools of black water slow everyone who wades in, hero and foe alike.'},
  {name:'Ashen ruins',g:'#1d1714',sp:['rgba(70,44,30,0.26)','rgba(12,8,6,0.32)'],gr:['#4a3a2c','#5c4632'],pb:['#3a302a','#5a4a40'],fl:['#ffb070','#ffd9a0'],
    rk:['#463a32','#2f2621','#7a6656'],cap:'#ff8a4d',hz:'vent',desc:'Cracks in the stone flare with fire every few seconds. Lure foes onto them, and step off when they glow.'},
  {name:'Frostmere',g:'#13202b',sp:['rgba(60,90,120,0.26)','rgba(6,12,20,0.3)'],gr:['#3a5a70','#4f7690'],pb:['#344a5a','#5a7a90'],fl:['#e8f6ff','#b8dcff'],
    rk:['#3d5262','#2a3a46','#7d9bb0'],cap:'#9fe8ff',hz:'ice',desc:'Sheets of ice chill foes that cross them, and heroes slide over them faster.'},
  {name:'Starfall barrens',g:'#191526',sp:['rgba(70,50,110,0.26)','rgba(8,6,16,0.32)'],gr:['#43386a','#564a86'],pb:['#3a3350','#5c5280'],fl:['#fff2a8','#d8c8ff'],
    rk:['#3e3656','#2a2440','#7a6ca8'],cap:'#c9a8ff',hz:'star',desc:'Stars fall where a circle glows. The blast hurts foes and heroes, and leaves light behind.'}];
const areaOf=w=>Math.floor(Math.max(0,(w|0)-1)/10)%AREAS.length;

/* night events: now and then a wave comes with a twist */
const EVENTS={
  blood:{name:'Blood moon',desc:'Foes are faster and hit harder, but drop twice the gold.',c:'#ff7a7a'},
  fog:{name:'Thick fog',desc:'Your light shrinks, but foes drop half again as much light.',c:'#c4d2de'},
  swarm:{name:'Swarm night',desc:'Twice as many foes come, but each one is weaker.',c:'#c8f070'},
  runner:{name:'Treasure runner',desc:'A gilded moth flees with a hoard of gold. Catch it before the wave ends.',c:'#ffd76a'}};
const EVK=Object.keys(EVENTS);

/* things on the map */
const SHRINES=[
  {name:'Shrine of might',c:'#ff9a6a',desc:'+30% damage for every hero, for 20 seconds.',bf:'dmg',gl:'ember'},
  {name:'Shrine of haste',c:'#9fe8ff',desc:"Every hero's weapons recharge 30% faster, for 20 seconds.",bf:'cdr',gl:'cold'},
  {name:'Shrine of mending',c:'#7dffb0',desc:'Heals every hero to full.',bf:null,gl:'mint'},
  {name:'Shrine of plenty',c:'#ffd76a',desc:'Pulls every light and coin on the field to you, and doubles gold for 20 seconds.',bf:'gold',gl:'gold'}];
const BUFN={dmg:'Might',cdr:'Haste',gold:'Plenty'};
const OBJK=['shrine','chest','trap','mire','vent','ice','star'];
const OBJR={shrine:48,chest:22,trap:36,mire:100,vent:58,ice:110,star:70};
const OBJN={shrine:'Shrines',chest:'Chests',trap:'Spike traps',mire:'Mire pools',vent:'Ember vents',ice:'Ice sheets',star:'Falling stars'};
const OBJD={shrine:'Stand in one for two seconds to light it. Each kind helps the whole team: might, haste, mending or plenty.',
  chest:'Walk into one to open it for gold, and sometimes gear or a heart. From wave 6, one in ten is a mimic.',
  trap:'Spikes burst up when a foe steps on the plate, hurting every foe around it. They never hurt heroes.',
  mire:AREAS[1].desc,vent:AREAS[2].desc,ice:AREAS[3].desc,star:AREAS[4].desc};

/* bounties: a small goal for the team, posted at the start of a wave */
const BOUNTY={
  kills:{txt:n=>`Slay ${n} foes this wave`,need:w=>Math.round((30+w*5)*Math.min(2.2,1+0.3*(S.players.length-1))),big:0},
  elites:{txt:n=>`Slay ${n} elites this wave`,need:w=>w>=12?3:2,big:1},
  nohit:{txt:n=>`No hero gets hurt for ${n} seconds`,need:()=>20,big:1},
  light:{txt:n=>`Gather ${n} light this wave`,need:w=>40+w*4,big:0},
  chest:{txt:n=>`Open ${n} chests this wave`,need:()=>2,big:0},
  shrine:{txt:()=>'Light a shrine this wave',need:()=>1,big:0},
  quick:{txt:n=>`Defeat the boss within ${n} seconds`,need:()=>50,big:1}};
const BOK=Object.keys(BOUNTY);

/* duo bonuses: two heroes who fight well together lift the whole team */
const DUOS=[
  {a:0,b:3,name:'Hearthguard',desc:'+12% max health, and heal 1 health a second.',ap:s=>{s.hpm+=0.12;s.regen+=1}},
  {a:1,b:5,name:'Steam and ember',desc:'+8% damage, and +6% chance to burn and to chill.',ap:s=>{s.dmg+=0.08;s.imb[0]+=0.06;s.imb[1]+=0.06}},
  {a:2,b:7,name:'Venom kin',desc:'Poison deals 25% more, and +5% chance to poison.',ap:s=>{s.poisM+=0.25;s.imb[3]+=0.05}},
  {a:4,b:9,name:'Wild machines',desc:'Summons and turrets deal 15% more damage and have 15% more health.',ap:s=>{s.mdmg+=0.15;s.mhp+=0.15}},
  {a:6,b:8,name:'Thunder dance',desc:'+8% move speed and +5% critical chance.',ap:s=>{s.spd+=0.08;s.crit+=0.05}},
  {a:5,b:6,name:'Shatterstorm',desc:'Frozen foes take 15% more damage, and +5% chance to shock.',ap:s=>{s.frzM+=0.15;s.imb[2]+=0.05}},
  {a:0,b:8,name:'Blade and bulwark',desc:'+6% damage, and take 6% less damage.',ap:s=>{s.dmg+=0.06;s.arm+=0.06}},
  {a:1,b:7,name:'Pyre and plague',desc:'Burns and poison deal 20% more.',ap:s=>{s.burnM+=0.2;s.poisM+=0.2}},
  {a:9,b:6,name:'Live wires',desc:'+10% chance to shock, and summons and turrets deal 15% more damage.',ap:s=>{s.imb[2]+=0.1;s.mdmg+=0.15}},
  {a:10,b:2,name:'Twin hunters',desc:'+25% critical damage and +8% move speed.',ap:s=>{s.critd+=0.25;s.spd+=0.08}},
  {a:10,b:6,name:'Night storm',desc:'Shocked foes take 12% more damage, and +5% critical chance.',ap:s=>{s.skM+=0.12;s.crit+=0.05}},
  {a:11,b:0,name:'Battle hymn',desc:'+8% damage, and take 8% less damage.',ap:s=>{s.dmg+=0.08;s.arm+=0.08}},
  {a:11,b:3,name:'Lantern choir',desc:'Your light reaches 20% further, and heal 1.5 health a second.',ap:s=>{s.light*=1.2;s.regen+=1.5}},
  {a:11,b:4,name:'Choir of the wild',desc:'Summons deal 20% more damage and have 10% more health.',ap:s=>{s.mdmg+=0.2;s.mhp+=0.1}}];
const duosOf=cls=>{const c=new Set(cls);return DUOS.filter(D=>c.has(D.a)&&c.has(D.b))};
function duoApply(s,p){if(!S||S.demo||!S.players)return;for(const D of duosOf(S.players.map(q=>q.cls)))D.ap(s)}
const duoLine=cls=>duosOf(cls).map(D=>`<b>${esc(D.name)}</b> (${CLASSES[D.a].name} and ${CLASSES[D.b].name}): ${esc(D.desc)}`).join('<br>');

/* awards at the end of a run with two or more heroes: [column in the end rows, name, what for] */
const AWARDS=[[2,'Slayer','most foes slain'],[3,'Heavy hitter','most damage dealt'],[6,'Iron wall','took the most damage'],[7,'Lifeline','most friends revived'],
  [8,'Treasure hunter','most gold gathered'],[10,'Pathfinder','most shrines and chests found'],[9,'Nine lives','fell the most times']];
const endRow=p=>[p.slot,p.cls,p.kills,Math.round(p.dmg),buildText(p),p.bot?1:0,Math.round(p.tk||0),p.rv||0,Math.round(p.gc||0),p.dn||0,p.fo||0];
function awardsHTML(rows){
  if(rows.length<2)return '';const out=[];
  for(const [i,name,why] of AWARDS){let best=null,bv=0,tie=false;
    for(const r of rows){const v=Number(r[i])||0;if(v>bv){bv=v;best=r;tie=false}else if(v>0&&v===bv)tie=true}
    if(best&&!tie)out.push(`<div class="aw" style="--pc:${PCOL[best[0]].main}"><b>${name}</b><span>P${best[0]+1} ${CLASSES[best[1]].name}${best[5]?' (AI)':''}</span><span class="hint">${why}: ${Math.round(bv).toLocaleString()}</span></div>`)}
  return out.length?`<div class="awards">${out.join('')}</div>`:'';
}

/* pings: hold the ping key, pick a direction, let go */
const PINGS=[{n:'Help me',c:'#ff7a8a'},{n:'Go here',c:'#7dffb0'},{n:'Danger',c:'#ffb347'},{n:'Loot here',c:'#ffd76a'}];
const PING_T=6;

/* first-run tips, one at a time */
const TIPS=[
  {t:'Move with WASD, the arrow keys, a gamepad or touch. Your weapons fire on their own.',ok:()=>S.t>9},
  {t:'Foes drop light. Walk over it to fill the bar at the top and level up.',ok:()=>S.lv>=2},
  {t:'Each level-up, pick one of three upgrades. A weapon at level 8 with its matching passive can evolve.',ok:()=>S.lv>=4},
  {t:'Chests, shrines and spike traps lie out in the dark. Open chests, stand in a shrine to light it, and lure foes onto traps.',ok:()=>S.wave>=3||S.players.some(p=>p.fo>0)},
  {t:'A bounty at the top pays gold when the team finishes it. Every fifth wave a boss comes, then the shop.',ok:()=>S.wave>=4},
  {t:'With friends: stand beside a fallen hero to revive them. Hold Q (Right Shift, or Y on a gamepad), pick a direction and let go to ping.',ok:()=>S.wave>=5}];

/* ---------- the run: called when a wave starts and ends ---------- */
function waveExtras(w){
  const a=areaOf(w);
  if(a!==S.area){S.area=a;S.objs=S.objs.filter(o=>o.k==='shrine'||o.k==='chest'||o.k==='trap');if(w>1){S.banner={txt:`Wave ${w}: ${AREAS[a].name}`,t:0};toast(AREAS[a].desc,'#d9e6dc')}}
  S.ev=null;
  if(!S.demo&&S.rm!==1&&!bossWave(w)&&w>=4&&S.evW<w-1&&Math.random()<0.28){
    const k=EVK[Math.random()*EVK.length|0];S.ev=k;S.evW=w;S.banner={txt:`Wave ${w}: ${EVENTS[k].name}`,t:0};toast(EVENTS[k].desc,EVENTS[k].c);
    if(k==='runner'){const e=spawnFoe('moth');e.gr=1;e.elite=false;e.tr=null;e.hp=e.max=e.max*30+60*w;e.spd=140;e.dmg=0;e.r=13}}
  S.bo=null;
  if(!S.demo){let k=null;
    if(bossWave(w)){if(Math.random()<(S.rm===1?0.3:0.7))k='quick'}
    else if(w>=2&&Math.random()<0.65){const pool=['kills','light','chest','shrine'];if(w>=3)pool.push('nohit');if(w>=4)pool.push('elites');k=pool[Math.random()*pool.length|0]}
    if(k)S.bo={k,n:BOUNTY[k].need(w),p:0,d:0,t:0}}
}
function waveExtrasEnd(){
  const r=S.foes.find(e=>e.gr&&!e.dead);if(r){r.dead=true;toast('The treasure runner got away','#ffd76a')}
  if(S.bo&&!S.bo.d){S.bo.d=-1;toast('Bounty missed','#c9b8a0')}
  S.ev=null;
}
function bountyHit(k,v){const b=S.bo;if(!b||b.d||b.k!==k)return;b.p+=v===undefined?1:v;if(b.p>=b.n)bountyWin()}
function bountyWin(){
  const b=S.bo;if(!b||b.d)return;b.d=1;b.p=b.n;
  /* boss rush posts a bounty nearly every wave, so there each one pays less and gives no level-up */
  const w=Math.max(1,S.wave),rush=S.rm===1,g=Math.round((25+w*8)*S.rew*(rush?0.3:1)),big=BOUNTY[b.k].big&&!rush;
  addGold(g);if(big)S.pend++;
  S.banner={txt:`Bounty claimed: +${g} gold${big?' and a level-up':''}`,t:0};sfx('level');
}
/* a boss kill may finish the boss bounty; a runner kill pays out */
function killExtras(e,p){
  if(e.gr){const w=Math.max(1,S.wave);for(let i=0;i<20;i++)drop(e.x+rand(-60,60),e.y+rand(-50,50),'gold',Math.max(1,Math.round((2+w*0.12)*S.rew)));
    drop(e.x,e.y,'item',itemCode('g'+(1+(Math.random()<0.4?1:0))+(Math.random()*5|0),w));S.banner={txt:'The treasure runner falls',t:0};sfx('level')}
  if(e.boss&&S.bo&&S.bo.k==='quick'&&!S.bo.d&&!S.foes.some(o=>o.boss&&!o.dead&&o!==e))bountyWin();
  bountyHit('kills');if(e.elite)bountyHit('elites');
}

/* ---------- each step on the host (or alone) ---------- */
function worldTick(dt){
  for(const k in S.bf)if(S.bf[k]>0)S.bf[k]=Math.max(0,S.bf[k]-dt);
  for(const q of S.pings)q.t+=dt;if(S.pings.length)S.pings=S.pings.filter(q=>q.t<PING_T);
  if(S.demo||S.mode!=='play')return;
  const b=S.bo;
  if(b&&!b.d){b.t+=dt;if(b.k==='nohit'){b.p+=dt;if(b.p>=b.n)bountyWin()}else if(b.k==='quick'&&b.t>b.n){b.d=-1;toast('Bounty missed','#c9b8a0')}}
  objTick(dt);
}
function placeObj(k,p,near0){
  const [vw,vh]=viewSize(p),d0=near0?60:Math.hypot(vw,vh)/2+40,d1=d0+(near0?380:520);
  for(let i=0;i<8;i++){const a=Math.random()*TAU,d=rand(d0,d1),x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d*0.85;
    if(S.objs.some(o=>d2(o.x,o.y,x,y)<(o.r+OBJR[k]+90)**2))continue;
    const o={id:S.oid++,k,x,y,r:k==='mire'||k==='ice'?Math.round(OBJR[k]*rand(0.8,1.2)):OBJR[k],v:k==='shrine'?Math.random()*SHRINES.length|0:0,s:0,t:k==='vent'?rand(0,4):k==='star'?1.4:0};
    S.objs.push(o);return o}
  return null;
}
function objTick(dt){
  const hs=S.players.filter(p=>!p.down),A=AREAS[S.area],w=Math.max(1,S.wave),fd=dmgMul(w)*S.foeDmg;
  S.objT-=dt;
  if(S.objT<=0&&hs.length){S.objT=1.5;
    for(const p of hs){
      let loot=0,hz=0,sh=0;for(const o of S.objs){if(d2(o.x,o.y,p.x,p.y)>1400*1400)continue;if(o.k==='shrine'||o.k==='chest'||o.k==='trap')loot++;if(o.k===A.hz)hz++;if(o.k==='shrine'&&o.s<2)sh++}
      if(loot<4&&Math.random()<0.55){const r=Math.random();placeObj(r<0.42?'chest':r<0.72||sh?'trap':'shrine',p)}
      if(A.hz&&A.hz!=='star'&&hz<5)placeObj(A.hz,p);
      if(A.hz==='star'&&Math.random()<0.6)placeObj('star',p,true)}}
  for(const o of S.objs){
    if(o.k==='shrine'){if(o.s>=2){o.t-=dt;continue}
      const on=hs.find(p=>d2(p.x,p.y,o.x,o.y)<o.r*o.r);
      if(on){o.s=Math.min(1,o.s+dt/2);if(o.s>=1)lightShrine(o,on)}else o.s=Math.max(0,o.s-dt*0.5)}
    else if(o.k==='chest'){const p=hs.find(q=>d2(q.x,q.y,o.x,o.y)<(o.r+14)**2);if(p)openChest(o,p)}
    else if(o.k==='trap'){o.s-=dt;o.t-=dt;if(o.t>0)continue;let hit=false;
      near(o.x,o.y,o.r+30,e=>{if(!hit&&!e.gr&&d2(e.x,e.y,o.x,o.y)<(o.r+e.r*0.4)**2)hit=true});
      if(hit){o.t=2.2;o.s=0.35;const d=(40+16*w)*crowd();near(o.x,o.y,o.r+90,e=>{if(d2(e.x,e.y,o.x,o.y)<(o.r+30+e.r)**2)hurt(e,e.boss?d*0.4:d,0,0,0,-1,'trap',0)});
        addFx({k:'burst',x:o.x,y:o.y,r:o.r+30,t:0,life:0.3,c:8});sfx('swing')}}
    else if(o.k==='mire'){near(o.x,o.y,o.r,e=>{if(inZone(o,e.x,e.y))e.zsT=S.t+0.2})}
    else if(o.k==='ice'){near(o.x,o.y,o.r,e=>{if(!e.boss&&inZone(o,e.x,e.y)&&Math.random()<dt*1.2)applyEl(e,EC,10,null)})}
    else if(o.k==='vent'){o.t+=dt;if(o.t<5)continue;o.t=0;const d=(30+12*w)*crowd();
      near(o.x,o.y,o.r+40,e=>{if(d2(e.x,e.y,o.x,o.y)<(o.r+e.r)**2)hurt(e,e.boss?d*0.4:d,0,0,0,-1,'vent',EF)});
      for(const p of hs)if(d2(p.x,p.y,o.x,o.y)<o.r*o.r)hurtPlayer(p,10*fd);
      addFx({k:'burst',x:o.x,y:o.y,r:o.r,t:0,life:0.45,c:4})}
    else if(o.k==='star'){o.t-=dt;if(o.t>0)continue;o.dead=1;const d=(40+15*w)*crowd();
      near(o.x,o.y,o.r+40,e=>{if(d2(e.x,e.y,o.x,o.y)<(o.r+e.r)**2)hurt(e,e.boss?d*0.4:d,0,0,0,-1,'star',0)});
      for(const p of hs)if(d2(p.x,p.y,o.x,o.y)<o.r*o.r)hurtPlayer(p,12*fd);
      drop(o.x,o.y,'xp',Math.max(1,Math.round((2+w*0.3)*S.rew)));addFx({k:'sky',x:o.x,y:o.y,r:o.r,t:0,life:0.4,c:9});if(PF.set.shake)S.shake=Math.max(S.shake,4)}
  }
  S.objs=S.objs.filter(o=>!o.dead&&!(o.k==='shrine'&&o.s>=2&&o.t<=0)&&S.players.some(p=>d2(p.x,p.y,o.x,o.y)<2600*2600));
}
function lightShrine(o,p){
  const R=SHRINES[o.v];o.s=2;o.t=20;p.fo=(p.fo||0)+1;
  if(R.bf)S.bf[R.bf]=20;
  if(o.v===2)for(const q of S.players)if(!q.down)heal(q,q.max);
  if(o.v===3)for(const g of S.gems)if(g.k==='xp'||g.k==='gold'){g.m=1;g.to=p.slot;g.sp=Math.max(g.sp||0,320)}
  S.banner={txt:`P${p.slot+1} lit the ${R.name}`,t:0};toast(R.desc,R.c);addFx({k:'ring',x:o.x,y:o.y,r:170,t:0,life:0.6,c:p.slot});sfx('level');bountyHit('shrine');
}
function openChest(o,p){
  o.dead=1;p.fo=(p.fo||0)+1;bountyHit('chest');const w=Math.max(1,S.wave);
  if(w>=6&&Math.random()<0.1){const e=spawnFoe('brute',o.x,o.y);makeElite(e);e.nm='Mimic';S.banner={txt:'It was a mimic!',t:0};sfx('boss');return}
  const n=5+Math.min(10,w/3|0);for(let i=0;i<n;i++)drop(o.x+rand(-30,30),o.y+rand(-24,24),'gold',Math.max(1,Math.round((1.5+w*0.06)*S.rew)));
  if(Math.random()<0.35)drop(o.x,o.y-8,'item',itemCode('g'+rollRar(Math.random,p.st.luck+0.02*w,0)+(Math.random()*5|0),w));
  if(Math.random()<0.25&&!S.mut.includes('nomercy'))drop(o.x+12,o.y,'heart',0);
  addFx({k:'burst',x:o.x,y:o.y,r:50,t:0,life:0.35,c:4});sfx('coin');
}

/* mire and ice are flat ovals on the ground */
const inZone=(o,x,y)=>{const dx=x-o.x,dy=(y-o.y)/0.6;return dx*dx+dy*dy<o.r*o.r};
function zoneSpd(p){if(!S.objs.length)return 1;for(const o of S.objs)if((o.k==='mire'||o.k==='ice')&&inZone(o,p.x,p.y))return o.k==='mire'?0.7:1.2;return 1}

/* ---------- pings ---------- */
function addPing(slot,k,x,y){
  if(!S||S.demo||!isFinite(x)||!isFinite(y))return;
  S.pings=S.pings.filter(q=>q.s!==slot||q.t<PING_T-2);S.pings.push({s:slot,k:clamp(k|0,0,3),x,y,t:0});if(S.pings.length>8)S.pings.shift();sfx('ping');
}
function pingWho(dev){const hs=S.players.filter(isLocal);if(!hs.length)return null;return hs.length<2?hs[0]:hs.find(q=>q.dev===dev)||null}
function pingOpen(dev){if(!S||S.demo||S.mode!=='play')return;const p=pingWho(dev);if(p&&!p.down)p.pw={dev}}
function pingKind(p){const [x,y]=readMove(p);if(Math.hypot(x,y)<0.4)return -1;const a=Math.atan2(y,x),q=Math.PI/4;return a>-q&&a<q?1:a>=q&&a<3*q?2:a<=-q&&a>-3*q?0:3}
function pingClose(dev){
  if(!S)return;const p=S.players.find(q=>q.pw&&(q.pw.dev===dev||S.players.filter(isLocal).length<2));if(!p)return;
  let k=pingKind(p);p.pw=null;if(S.mode!=='play'||p.down)return;if(k<0)k=1;
  const x=k===0?p.x:p.x+p.fx*190,y=k===0?p.y-10:p.y+p.fy*190;
  if(S.online==='guest'){NET.pgn=(NET.pgn||0)+1;netPres({pg:[NET.pgn,k,Math.round(x),Math.round(y)]});S.pings.push({s:p.slot,k,x,y,t:0});sfx('ping')}
  else addPing(p.slot,k,x,y);
}

/* ---------- first-run tips ---------- */
function tipTick(dt){
  if(S.demo||!PF.set.tips||(PF.tut|0)>=TIPS.length||S.mode!=='play')return;
  S.tipT=(S.tipT||0)+dt;if(S.tipT>7&&TIPS[PF.tut|0].ok()){PF.tut=(PF.tut|0)+1;S.tipT=0;pfSave()}
}

/* ---------- drawing: things on the ground, their glow, pings, and lines at the top of the screen ---------- */
function drawObjs(vis){
  for(const o of S.objs){if(!vis(o.x,o.y,o.r+40))continue;const {x,y,r}=o;
    if(o.k==='mire'){ctx.fillStyle='rgba(6,22,20,0.78)';ctx.beginPath();ctx.ellipse(x,y,r,r*0.62,0,0,TAU);ctx.fill();ctx.strokeStyle='rgba(90,140,110,0.5)';ctx.lineWidth=2;ctx.stroke();
      ctx.fillStyle='rgba(120,170,130,0.45)';for(let i=0;i<4;i++){const a=S.t*0.6+i*1.7+o.id,bx=x+Math.cos(a*1.3)*r*0.5,by=y+Math.sin(a)*r*0.3;ctx.beginPath();ctx.arc(bx,by,2+((S.t*2+i)%1)*3,0,TAU);ctx.fill()}}
    else if(o.k==='ice'){ctx.fillStyle='rgba(190,230,255,0.22)';ctx.beginPath();ctx.ellipse(x,y,r,r*0.6,0,0,TAU);ctx.fill();ctx.strokeStyle='rgba(220,245,255,0.45)';ctx.lineWidth=1.5;ctx.stroke();
      ctx.strokeStyle='rgba(255,255,255,0.35)';ctx.beginPath();for(let i=0;i<3;i++){const sx=x-r*0.5+i*r*0.35;ctx.moveTo(sx,y-r*0.2);ctx.lineTo(sx+r*0.25,y+r*0.12)}ctx.stroke()}
    else if(o.k==='vent'){const hot=o.t>3.8?(o.t-3.8)/1.2:0;ctx.fillStyle='rgba(20,10,6,0.7)';ctx.beginPath();ctx.ellipse(x,y,r,r*0.55,0,0,TAU);ctx.fill();
      ctx.strokeStyle=hot>0?`rgba(255,${150-hot*80|0},60,${0.5+hot*0.5})`:'rgba(255,120,60,0.35)';ctx.lineWidth=3;ctx.beginPath();
      ctx.moveTo(x-r*0.7,y-r*0.1);ctx.lineTo(x-r*0.25,y+r*0.12);ctx.lineTo(x+r*0.1,y-r*0.15);ctx.lineTo(x+r*0.65,y+r*0.08);ctx.moveTo(x-r*0.1,y-r*0.3);ctx.lineTo(x+r*0.05,y+r*0.3);ctx.stroke()}
    else if(o.k==='trap'){ctx.fillStyle='#2a2a30';ctx.beginPath();ctx.ellipse(x,y,r,r*0.55,0,0,TAU);ctx.fill();ctx.strokeStyle='#55555e';ctx.lineWidth=2;ctx.stroke();
      const up=o.s>0;ctx.fillStyle=up?'#d8dde6':'#77777f';
      for(let i=0;i<7;i++){const a=i/7*TAU+0.3,sx=x+Math.cos(a)*r*0.55,sy=y+Math.sin(a)*r*0.3;ctx.beginPath();if(up){ctx.moveTo(sx-3,sy);ctx.lineTo(sx,sy-16);ctx.lineTo(sx+3,sy)}else ctx.arc(sx,sy,2.2,0,TAU);ctx.fill()}}
    else if(o.k==='chest'){ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.ellipse(x+3,y+12,22,6,0,0,TAU);ctx.fill();
      ctx.fillStyle='#6b4423';ctx.fillRect(x-17,y-8,34,20);ctx.fillStyle='#86572e';ctx.beginPath();ctx.moveTo(x-17,y-8);ctx.quadraticCurveTo(x,y-22,x+17,y-8);ctx.fill();
      ctx.fillStyle='#e8b84a';ctx.fillRect(x-17,y-3,34,3);ctx.fillRect(x-2,y-6,4,9);ctx.fillStyle='#fff1b0';ctx.fillRect(x-1,y-4,2,3)}
    else if(o.k==='shrine'){const R=SHRINES[o.v],lit=o.s<2;ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.ellipse(x+3,y+8,22,7,0,0,TAU);ctx.fill();
      ctx.strokeStyle=lit?R.c:'rgba(255,255,255,0.12)';ctx.globalAlpha=lit?0.35:1;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y,r,r*0.55,0,0,TAU);ctx.stroke();ctx.globalAlpha=1;
      ctx.fillStyle='#4a4f55';ctx.beginPath();ctx.moveTo(x-12,y+6);ctx.lineTo(x-9,y-30);ctx.lineTo(x+9,y-30);ctx.lineTo(x+12,y+6);ctx.closePath();ctx.fill();
      ctx.fillStyle='#5c636b';ctx.fillRect(x-14,y-34,28,6);ctx.fillStyle=lit?R.c:'#2a2e33';ctx.beginPath();ctx.moveTo(x,y-50+Math.sin(S.t*6+o.id)*2);ctx.quadraticCurveTo(x+7,y-40,x,y-35);ctx.quadraticCurveTo(x-7,y-40,x,y-50+Math.sin(S.t*6+o.id)*2);ctx.fill();
      if(lit&&o.s>0){ctx.strokeStyle=R.c;ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y-14,30,-Math.PI/2,-Math.PI/2+TAU*o.s);ctx.stroke()}}
    else if(o.k==='star'){const k=1-clamp(o.t/1.4,0,1);ctx.strokeStyle=`rgba(255,240,170,${0.35+0.5*k})`;ctx.lineWidth=2.5;ctx.setLineDash([8,6]);ctx.beginPath();ctx.ellipse(x,y,r,r*0.6,0,0,TAU);ctx.stroke();ctx.setLineDash([]);
      ctx.fillStyle=`rgba(255,240,170,${0.12+0.2*k})`;ctx.beginPath();ctx.ellipse(x,y,r*k,r*0.6*k,0,0,TAU);ctx.fill()}
  }
}
function drawObjGlow(vis){
  for(const o of S.objs){if(!vis(o.x,o.y,o.r+60))continue;
    if(o.k==='shrine'&&o.s<2){const g=G[SHRINES[o.v].gl]||G.warm;ctx.globalAlpha=0.55+0.15*Math.sin(S.t*4+o.id);ctx.drawImage(g,o.x-30,o.y-72,60,60)}
    else if(o.k==='vent'&&o.t>3.8){ctx.globalAlpha=clamp((o.t-3.8)/1.2,0,1)*0.8;ctx.drawImage(G.ember,o.x-o.r*1.2,o.y-o.r*0.8,o.r*2.4,o.r*1.6)}
    else if(o.k==='star'){const k=1-clamp(o.t/1.4,0,1);ctx.globalAlpha=0.3+0.6*k;ctx.drawImage(G.white,o.x-14,o.y-14-(1-k)*300,28,28)}
    else if(o.k==='chest'){ctx.globalAlpha=0.35;ctx.drawImage(G.gold,o.x-22,o.y-26,44,44)}}
  ctx.globalAlpha=1;
}
function drawPings(vis){
  for(const q of S.pings){if(!vis(q.x,q.y,60))continue;const P=PINGS[q.k],a=clamp(Math.min(q.t*4,(PING_T-q.t)/0.8),0,1),r=22+6*Math.sin(q.t*8);
    ctx.globalAlpha=a;ctx.strokeStyle=P.c;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(q.x,q.y,r,r*0.6,0,0,TAU);ctx.stroke();
    ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(q.x,q.y,r+12*((q.t*1.5)%1),(r+12*((q.t*1.5)%1))*0.6,0,0,TAU);ctx.stroke();
    ctx.fillStyle=P.c;ctx.beginPath();ctx.moveTo(q.x,q.y-6);ctx.lineTo(q.x-8,q.y-26);ctx.lineTo(q.x+8,q.y-26);ctx.closePath();ctx.fill()}
  ctx.globalAlpha=1;
}
/* labels over pings, and the wheel around a hero holding the ping key (screen space) */
function pingLabels(sx,sy,vis){
  ctx.textAlign='center';ctx.font=`800 12px ${FONT}`;
  for(const q of S.pings){if(!vis(q.x,q.y,60))continue;ctx.globalAlpha=clamp(Math.min(q.t*4,(PING_T-q.t)/0.8),0,1);txt(`P${q.s+1}: ${PINGS[q.k].n}`,sx(q.x),sy(q.y-30),PINGS[q.k].c)}
  ctx.globalAlpha=1;
  for(const p of S.players){if(!p.pw||!isLocal(p))continue;const k=pingKind(p),X=sx(p.x),Y=sy(p.y-12);
    ctx.fillStyle='rgba(4,12,10,0.6)';ctx.beginPath();ctx.arc(X,Y,74,0,TAU);ctx.fill();
    [[0,-52],[58,0],[0,58],[-58,0]].forEach(([dx,dy],i)=>{const on=k===i;ctx.font=`800 ${on?14:12}px ${FONT}`;txt(PINGS[i].n,X+dx,Y+dy+4,on?PINGS[i].c:'rgba(240,240,230,0.7)')})}
}
/* event, bounty, buffs and run mode under the wave number; returns where the next line may go */
function hudTop(y){
  ctx.textAlign='center';ctx.font=`700 13px ${FONT}`;
  if(S.ev&&EVENTS[S.ev]){txt(`${EVENTS[S.ev].name}: ${EVENTS[S.ev].desc}`,W/2,y,EVENTS[S.ev].c);y+=18}
  const b=S.bo;
  if(b&&BOUNTY[b.k]&&(b.d!==-1)){const done=b.d===1,n=b.n,pv=Math.min(n,b.p);
    txt(done?`Bounty claimed: ${BOUNTY[b.k].txt(n)}`:`Bounty: ${BOUNTY[b.k].txt(n)}${b.k==='shrine'?'':b.k==='nohit'||b.k==='quick'?` (${Math.floor(b.k==='quick'?Math.max(0,n-b.t):pv)}s)`:` (${Math.floor(pv)} / ${n})`}`,W/2,y,done?'#9dffcf':'#ffe7a0');y+=18}
  const bf=Object.keys(BUFN).filter(k=>S.bf[k]>0);
  if(bf.length){txt(bf.map(k=>`${BUFN[k]} ${Math.ceil(S.bf[k])}s`).join('   '),W/2,y,'#d8f6ff');y+=18}
  return y;
}
function drawTip(bot,top,minY){
  if(S.demo||!PF.set.tips||(PF.tut|0)>=TIPS.length||S.mode!=='play')return;
  const t=TIPS[PF.tut|0].t,w=Math.min(top?420:560,W-32),x=(W-w)/2;ctx.font=`700 14px ${FONT}`;
  const words=t.split(' '),lines=[];let l='';for(const wd of words){const tt=l?l+' '+wd:wd;if(ctx.measureText(tt).width>w-28&&l){lines.push(l);l=wd}else l=tt}if(l)lines.push(l);
  const h=30+lines.length*19,y=top||Math.max(90,(bot||H)-10-h);
  /* in a small window there may be no room between the messages at the top and the hero panels: then the tip waits */
  if(!top&&y<(minY||0))return;if(y+h>H-4)return;
  ctx.globalAlpha=0.92;ctx.fillStyle='rgba(6,18,15,0.88)';rr(x,y,w,h,12);ctx.fill();ctx.strokeStyle='rgba(125,255,190,0.35)';ctx.lineWidth=1.5;ctx.stroke();
  ctx.textAlign='left';ctx.font=`800 11px ${FONT}`;txt(`Tip ${(PF.tut|0)+1} of ${TIPS.length}`,x+14,y+17,'#7dffb0');
  ctx.font=`700 14px ${FONT}`;lines.forEach((ln,i)=>txt(ln,x+14,y+36+i*19,'#eef3e6'));ctx.globalAlpha=1;
}
/* the screen tint of a night event */
const fogTint=()=>S.ev==='blood'?'rgba(26,4,8,':S.ev==='fog'?'rgba(10,14,18,':'rgba(2,7,9,';

/* ---------- online: things on the map travel with each area of the snapshot ---------- */
function objCode(inb,X,Y){
  let s='';for(const o of S.objs){if(!inb(o,o.r))continue;
    const st=o.k==='shrine'?(o.s>=2?63:Math.round(o.s*40)):o.k==='vent'?Math.round(o.t*10):o.k==='star'?Math.round(clamp(o.t,0,1.5)*40):o.k==='trap'?(o.s>0?1:0):0;
    s+=e1(OBJK.indexOf(o.k))+X(o.x)+Y(o.y)+e1(Math.round(o.r/4))+e1(o.v)+e1(st);if(s.length>160)break}
  return s;
}
function objParse(s,cx,cy){
  const out=[];
  for(let i=0;i+8<=s.length;i+=8){const k=OBJK[r1(s,i)];if(!k)continue;const st=r1(s,i+7);
    out.push({id:i,k,x:r2(s,i+1)-2048+cx,y:r2(s,i+3)-2048+cy,r:r1(s,i+5)*4,v:clamp(r1(s,i+6),0,SHRINES.length-1),s:k==='shrine'?(st===63?2:st/40):k==='trap'?(st?0.3:0):0,t:k==='vent'?st/10:k==='star'?st/40:0})}
  return out;
}

/* ---------- gifts in the shop ---------- */
function giftHTML(p){
  if(!S.shop)return '';
  const others=S.players.filter(q=>q.slot!==p.slot),far=others.filter(q=>!q.bot&&!isLocal(q)&&S.online);
  if(!far.length)return '';
  return `<div class="gift"><b>Give gold</b><span class="hint">Gold is kept on each player's own computer. Send some to a friend.</span><div class="row sm">${far.map(q=>[50,250].map(v=>
    `<button class="ghost sm" data-a="gift" data-i="${q.slot}" data-v="${v}" ${PF.gold<v?'disabled':''}>Give ${v} to P${q.slot+1}</button>`).join('')).join('')}</div></div>`;
}
const giveBtns=(p,i,it)=>S.players.filter(q=>q.slot!==p.slot&&(!q.bot||(it.sl&&!it.cons&&!it.relic))).map(q=>`<button class="ghost sm" data-a="give${q.slot}" data-i="${i}">Give to P${q.slot+1}${q.bot?' (AI)':''}</button>`).join('');
/* an item from one hero's bag to another hero: AI helpers wear it, players get it in their bag */
function giveItem2(p,q,i){
  const c=p.bag[i];if(!c||!q)return false;const it=itemOf(c);
  if(q.bot){if(it.cons||it.relic||!it.sl)return false;p.bag.splice(i,1);q.gear[it.sl]=c;recalc(q)}
  else{if(q.bag.length>=10)return false;p.bag.splice(i,1);q.bag.push(c)}
  S.banner={txt:`P${p.slot+1} gave P${q.slot+1} ${it.name}`,t:0};sfx('gem');return true;
}

/* ---------- codex: everything in the game, for new players ---------- */
function codexHTML(){
  const sec=UI.cx||'heroes',tabs=[['heroes','Heroes'],['weapons','Weapons'],['foes','Foes'],['world','The world'],['bonds','Bonds'],['power','Uniques and curses'],['modes','Modes']];
  const card=(name,kind,body,col)=>`<div class="item" style="--ic:${col||'#c9d6cc'}"><b>${esc(name)}</b><span class="ik">${esc(kind)}</span><span class="ia">${body}</span></div>`;
  let h='';
  if(sec==='heroes')h=CLASSES.map((C,k)=>card(C.name,`${C.role}, ${C.hp} health, speed ${C.spd}`,`${esc(C.blurb)} Starts with <b>${WEAP[C.w].name}</b>. Talents: ${TKEYS.filter(id=>TAL[id].cls===k).map(id=>`${TAL[id].name} (${esc(TAL[id].desc(1))})`).join(' ')}`,C.el?ELC[C.el]:'#e6dcc4')).join('');
  else if(sec==='weapons')h=WIDS.map(id=>{const D=WEAP[id];return card(D.name,(D.own!==undefined?`${CLASSES[D.own].name} only, `:'')+(D.team?'shared by the team':D.sum?'summon':'weapon')+(D.el?`, ${ELN[D.el].toLowerCase()}`:''),
    `${esc(D.desc)}${D.evo?` <b>Evolves</b> at level ${WMAX} with the ${PAS[D.evo].name} passive into <b>${esc(D.en)}</b>: ${esc(D.ed)}`:''}`,D.el?ELC[D.el]:'#e6dcc4')}).join('');
  else if(sec==='foes'){const FD={shade:'The common foe. Slow, and comes in crowds.',moth:'Fast and weak, and flutters as it flies.',brute:'Big and slow, and hits hard.',spitter:'Keeps its distance and spits poison.',
      bloat:'Bursts into a poison pool when it dies.',splitter:'Splits into three mites when it dies.',mite:'Tiny and quick. Born from splitters.'};
    h=Object.keys(FD).map(k=>card(k[0].toUpperCase()+k.slice(1),`${FOES[k].hp} health at wave 1`,esc(FD[k]),PARTC[k])).join('')+
      BOSSES.map(B=>card(B.name,'Boss','Comes every fifth wave (every wave in boss rush). Watch for its charge and its calls for help.',B.e)).join('')+
      card('Elites','Named foes','Tougher foes with a name and one or more traits: '+ETK.map(k=>ETR[k].n).join(', ')+'.','#c58bff')+
      card('Dread','Rises when foes fall too fast','When the team kills foes within a moment of hitting them, the dark grows tougher. It eases when foes last longer or the screen fills.','#ff9a8a');}
  else if(sec==='world')h=AREAS.map((A,i)=>card(A.name,`Area, waves ${i*10+1} to ${i*10+10}`+(i?'':', and again every 50'),esc(A.desc),A.cap)).join('')+
      EVK.map(k=>card(EVENTS[k].name,'Night event',esc(EVENTS[k].desc),EVENTS[k].c)).join('')+
      ['shrine','chest','trap'].map(k=>card(OBJN[k],'On the map',esc(OBJD[k]),k==='chest'?'#e8b84a':k==='shrine'?'#ffd76a':'#c9c2b0')).join('')+
      SHRINES.map(R=>card(R.name,'Shrine',esc(R.desc),R.c)).join('')+
      card('Bounties','Team goals','At the start of a wave a bounty may be posted: slay foes or elites, gather light, open chests, light a shrine, go unhurt, or beat a boss quickly. Finishing one pays gold, and the hard ones a level-up as well.','#ffe7a0');
  else if(sec==='bonds')h=DUOS.map(D=>card(D.name,`Duo: ${CLASSES[D.a].name} and ${CLASSES[D.b].name}`,esc(D.desc)+' The whole team gets it while both heroes are in the run.','#7dffd8')).join('')+
      Object.keys(SYN).map(k=>card(SYN[k].name,'Synergy: '+SYN[k].need.map(n=>n.split('|').map(id=>WEAP[id].name).join(' or ')).join(' with '),esc(SYN[k].desc)+` Both at level ${SYNLV} or more.`,'#7dffd8')).join('');
  else if(sec==='power')h=Object.keys(UNQ).map(k=>card(UNQ[k].name,'Unique'+(UNQ[k].cls!==undefined?`, ${CLASSES[UNQ[k].cls].name} only`:''),esc(UNQ[k].desc),'#ffe066')).join('')+
      Object.keys(CUR).map(k=>card(CUR[k].name,'Curse'+(CUR[k].cls!==undefined?`, ${CLASSES[CUR[k].cls].name} only`:''),esc(CUR[k].desc),'#ff5d7a')).join('');
  else h=RMODE.map((M,i)=>card(M.name,'Run mode',esc(M.desc),['#c9d6cc','#ff8fb0','#ffb347'][i])).join('')+
      MKEYS.map(k=>card(MUT[k].name,`Mutator, +${pct(MUT[k].bonus)} rewards`,esc(MUT[k].desc),'#ffb0c0')).join('');
  return `<p class="lead">Everything you can meet in Lanternfall.</p><div class="tabs">${tabs.map(([k,n])=>`<button class="ghost sm" data-a="cx" data-id="${k}" aria-pressed="${k===sec}">${n}</button>`).join('')}</div><div class="grid codex">${h}</div>`;
}

/* ===== 07-upgrades.js ===== */
/* ---------- level-ups ----------
   Options: w weapon, p passive, c class talent, u unique, x curse, e evolution, s synergy, f filler (no limit), h heal.
   Weapons, passives, talents and fillers roll a rarity that multiplies what they give. Every 20th level is all Legendary. */
const NWEAP=6,NPAS=6,RBON=[0,0.12,0.3,0.6];
const FILL={
  might:{name:'Ember of might',txt:m=>`+${pct(0.04*m)} damage for the rest of the run.`,ap:(p,m)=>{p.fb.dmg=(p.fb.dmg||0)+0.04*m}},
  hearth:{name:'Hearthstone',txt:m=>`+${Math.round(12*m)} max health, and heal fully.`,ap:(p,m)=>{p.fb.hp=(p.fb.hp||0)+12*m;recalc(p);p.hp=p.max}},
  quick:{name:'Quickening dust',txt:m=>`Weapons recharge ${pct(0.025*m)} faster.`,ap:(p,m)=>{p.fb.cdr=(p.fb.cdr||0)+0.025*m}},
  wide:{name:'Widening glass',txt:m=>`+${pct(0.04*m)} area.`,ap:(p,m)=>{p.fb.area=(p.fb.area||0)+0.04*m}},
  purse:{name:'Coin purse',txt:m=>`+${Math.round((10+S.wave*3)*m*GOLD_M)} gold.`,ap:(p,m)=>addGold((10+S.wave*3)*m*GOLD_M)}};
const FKEYS=Object.keys(FILL);
const hasSum=p=>Object.keys(p.w).some(id=>WEAP[id].sum);
const canUse=(p,id)=>WEAP[id].own===undefined||WEAP[id].own===p.cls;
function synReady(p,sid){return SYN[sid].need.every(n=>n.split('|').some(id=>p.w[id]&&p.w[id].lv>=SYNLV))}
function roll(p,leg){
  const pool=[],nW=Object.keys(p.w).length,nP=Object.keys(p.pas).length,luck=p.st.luck,add=(o,wt)=>{o.wt=wt;pool.push(o)};
  for(const id of WIDS){
    const D=WEAP[id];
    if(id==='tether'){if(S.players.length>1&&S.team.tether<WMAX)add({t:'w',id,lv:S.team.tether+1},S.team.tether?2:2.5);continue}
    if(!canUse(p,id))continue;
    const h=p.w[id];
    if(h){if(h.lv<WMAX)add({t:'w',id,lv:h.lv+1},id===CLASSES[p.cls].w?8:5.5)}
    else if(nW<NWEAP)add({t:'w',id,lv:1},D.own===p.cls?3:0.7);
  }
  const evoP=new Set(Object.keys(p.w).map(id=>WEAP[id].evo).filter(Boolean));
  for(const id of PIDS){
    if(id==='kinship'&&!hasSum(p))continue;
    const h=p.pas[id];
    if(h){if(h.lv<pmax(id))add({t:'p',id,lv:h.lv+1},evoP.has(id)?1.8:1.2)}
    else if(nP<NPAS)add({t:'p',id,lv:1},evoP.has(id)?1.6:0.9);
  }
  for(const id of TKEYS){const T=TAL[id],l=tl(p,id);if(T.cls!==p.cls||l>=T.max)continue;
    if(id==='swarm'&&!SUMS.some(k=>p.w[SUMW[k]]&&capOf(p,k)<MCAP))continue;
    add({t:'c',id,lv:l+1},id==='swarm'?6:5)}
  if(S.lv>=4&&Object.keys(p.uq).length<UQ_MAX)for(const id in UNQ){const U=UNQ[id];if(p.uq[id]||(U.cls!==undefined&&U.cls!==p.cls))continue;add({t:'u',id,lv:1},0.025*(U.rare||1)*Math.min(2,1+luck)*(leg?4:1))}
  if(S.lv>=6&&Object.keys(p.cu).length<3)for(const id in CUR){const C=CUR[id];if(p.cu[id]||(C.cls!==undefined&&C.cls!==p.cls))continue;add({t:'x',id,lv:1},0.3)}
  for(const id in p.w){const w=p.w[id],D=WEAP[id];if(w.lv>=WMAX&&!w.evo&&D.evo&&p.pas[D.evo])add({t:'e',id,lv:1},40)}
  for(const sid in SYN)if(!p.syn[sid]&&synReady(p,sid))add({t:'s',id:sid,lv:1},20);
  for(const id of FKEYS)add({t:'f',id,lv:(p.fc[id]||0)+1},pool.length<6?2:0.35);
  const out=[];
  while(out.length<3&&pool.length){let s=0;for(const o of pool)s+=o.wt;let r=Math.random()*s,k=0;for(;k<pool.length-1;k++){if((r-=pool[k].wt)<0)break}
    const o=pool.splice(k,1)[0];if(o.t==='f'&&out.some(q=>q.t==='f'))continue;out.push(o)}
  if(!out.length)out.push({t:'h',id:'h',lv:1});
  for(const o of out){delete o.wt;o.r='wpcf'.includes(o.t)?(leg?3:rollRar(Math.random,luck,0)):3}
  return out;
}
function apply(p,o){
  const m=RAR[o.r|0].m,nm=`P${p.slot+1}`;
  if(o.t==='w'){
    if(o.id==='tether'){S.team.tether=Math.min(WMAX,S.team.tether+(o.r>=3?2:1))}
    else if(p.w[o.id]){const w=p.w[o.id];w.lv=Math.min(WMAX,w.lv+(o.r>=3?2:1));w.bon=(w.bon||0)+RBON[o.r|0]}
    else p.w[o.id]={lv:o.r>=3?2:1,cd:0.3,bon:RBON[o.r|0]};
  }else if(o.t==='p'){const h=p.pas[o.id]||(p.pas[o.id]={lv:0,v:0});h.lv=Math.min(pmax(o.id),h.lv+1);h.v+=PAS[o.id].per*m;if(o.id==='abundance')h.v=Math.min(3,h.v)}
  else if(o.t==='c'&&TAL[o.id]){const T=TAL[o.id];p.tal[o.id]=Math.min(T.max,tl(p,o.id)+(o.id==='swarm'?[1,1,2,3][o.r|0]:o.r>=2?2:1))}
  else if(o.t==='u'&&UNQ[o.id]){p.uq[o.id]=1;S.banner={txt:`${nm} claims ${UNQ[o.id].name}`,t:0}}
  else if(o.t==='x'&&CUR[o.id]){p.cu[o.id]=1;S.banner={txt:`${nm} takes ${CUR[o.id].name}`,t:0}}
  else if(o.t==='e'&&p.w[o.id]){p.w[o.id].evo=1;S.banner={txt:`${nm}'s ${WEAP[o.id].name} became ${WEAP[o.id].en}`,t:0}}
  else if(o.t==='s'&&SYN[o.id]){p.syn[o.id]=1;S.banner={txt:`${nm} unlocked ${SYN[o.id].name}`,t:0}}
  else if(o.t==='f'&&FILL[o.id]){const n=p.fc[o.id]||0;FILL[o.id].ap(p,m*Math.pow(FILL_DECAY,n));p.fc[o.id]=n+1}
  else heal(p,p.max);
  recalc(p);runMods();
  if(o.t==='p'&&o.id==='vigor')p.hp=Math.min(p.max,p.hp+PAS.vigor.per*m);
}
/* run-wide numbers that depend on mutators and on curses anyone carries */
function runMods(){
  const M=S.mut,cu=k=>S.players.some(p=>p.cu&&p.cu[k]);
  S.rew=(1+M.reduce((a,k)=>a+(MUT[k]?MUT[k].bonus:0),0))*RM_REW[S.rm|0];
  S.foeHp=cu('greedmark')?1.3:1;S.foeDmg=M.includes('brutal')?1.6:1;S.foeSpd=M.includes('swiftdark')?1.3:1;S.foeRate=M.includes('horde')?1.6:1;
  S.healM=1;
}
const fmtS=(id,k,v)=>k==='cd'?v.toFixed(2)+'s':k==='dmg'&&id==='tether'?Math.round(v*5)+' a second':String(Math.round(v));
function wDelta(id,a,b){
  const D=WEAP[id];if(a===0)return D.desc;
  const out=[],sum=D.sum&&D.sum!=='turret';
  for(const k of ['dmg','n','rad','w','pr','cd']){if(!D[k])continue;const x=D[k](a),y=D[k](b);if(x!==y)out.push((sum&&k==='n'?'Most at once':sum&&k==='cd'?'Arrives every':k==='n'&&id==='turret'?'Turrets':STATN[k])+' '+fmtS(id,k,x)+' to '+fmtS(id,k,y))}
  if(id==='cleave'&&a<5&&b>=5)out.push('now swings behind you too');
  return (out.join(', ')||'Stronger')+'.';
}
function optInfo(o,p){
  const m=RAR[o.r|0].m,rb=RBON[o.r|0],bonus=rb?` Also +${pct(rb)} damage.`:'';
  if(o.t==='w'){const D=WEAP[o.id];
    if(o.id==='tether'){const a=S.team.tether,b=Math.min(WMAX,a+(o.r>=3?2:1));return {name:D.name,tag:a?`Shared, level ${b}`:'New, shared by every hero',desc:a?wDelta(o.id,a,b):D.desc}}
    const h=p&&p.w[o.id],a=h?h.lv:0,b=Math.min(WMAX,a+(o.r>=3?2:1));
    return {name:D.name,tag:a?`Level ${b}`:(D.sum?'New summon':'New weapon'),desc:(a?wDelta(o.id,a,b):D.desc+(o.r>=3?' Starts at level 2.':''))+bonus+(D.evo&&!(h&&h.evo)?` Evolves into ${D.en} at level ${WMAX} with the ${PAS[D.evo].name} passive${p&&p.pas[D.evo]?', which you have':''}.`:'')}}
  if(o.t==='p'){const P=PAS[o.id],h=p&&p.pas[o.id],ws=p?Object.keys(p.w).filter(id=>WEAP[id].evo===o.id&&!p.w[id].evo):[];
    return {name:P.name,tag:h?`Passive, level ${h.lv+1}`:'New passive',desc:P.txt(P.per*m)+(ws.length?` Evolves your ${ws.map(id=>WEAP[id].name).join(' and ')} at level ${WMAX}.`:'')}}
  if(o.t==='c'){const T=TAL[o.id],l=Math.min(T.max,tl(p,o.id)+(o.id==='swarm'?[1,1,2,3][o.r|0]:o.r>=2?2:1));return {name:T.name,tag:`${CLASSES[T.cls].name} talent${T.max<99?`, level ${l}`:''}`,desc:o.id==='swarm'?`Every kind of summon: keep ${3*(l-tl(p,o.id))} more at once, up to ${MCAP} of each.`:T.desc(l)}}
  if(o.t==='u'){const n=p&&p.uq?Object.keys(p.uq).length:0;return {name:UNQ[o.id].name,tag:`Unique, ${Math.min(UQ_MAX,n+1)} of ${UQ_MAX} this run`,desc:UNQ[o.id].desc}}
  if(o.t==='x')return {name:CUR[o.id].name,tag:'Curse',desc:CUR[o.id].desc+' It cannot be removed.'};
  if(o.t==='e'){const D=WEAP[o.id];return {name:D.en,tag:`Evolves ${D.name}`,desc:D.ed}}
  if(o.t==='s')return {name:SYN[o.id].name,tag:'Synergy',desc:SYN[o.id].desc};
  if(o.t==='f'){const n=Math.max(0,(o.lv|0)-1);return {name:FILL[o.id].name,tag:n?`Boon, taken ${n} time${n>1?'s':''}`:'Boon',desc:FILL[o.id].txt(m*Math.pow(FILL_DECAY,n))+' Each time you take it again, it gives 10% less.'}}
  return {name:'Second wind',tag:'Heal',desc:'Restore all health.'};
}
/* bots and absent players pick on their own */
function botPick(p,opts){
  let best=0,bs=-1;
  opts.forEach((o,i)=>{const sc=({e:100,s:90,u:80,c:60,w:o.t==='w'&&p.w[o.id]?55:40,p:30,f:12,h:5,x:-50})[o.t]+(o.r|0)*6+(o.t==='w'&&p.cls===4&&WEAP[o.id]&&WEAP[o.id].own===4?30:0)+(o.t==='w'&&o.id===CLASSES[p.cls].w?25:0)+Math.random()*4;if(sc>bs){bs=sc;best=i}});
  return best;
}
const lvNum=()=>S.lv-S.pend+1;
function openLevel(){
  const leg=lvNum()%20===0;
  S.mode='level';S.pr++;S.choices=S.players.map(p=>({opts:roll(p,leg),sel:0,done:false,leg}));
  for(const k in touch)delete touch[k];
  autoPicks();
  if(S.mode!=='level')return;
  renderLevel();sync();sfx('level');
}
/* AI helpers, absent friends, and anyone here with auto-pick on take their upgrade without stopping the game */
const autoMine=p=>!!PF.set.auto&&isLocal(p)&&S.online!=='guest';
const needsAuto=p=>p.bot||(S.online==='host'&&p.slot!==0&&p.lost)||autoMine(p);
function autoPicks(){
  if(!S.choices)return;
  S.players.forEach((p,ci)=>{const c=S.choices&&S.choices[ci];if(c&&!c.done&&needsAuto(p)){const i=botPick(p,c.opts);if(autoMine(p))pickNote(p,c.opts[i]);choose(ci,i,true)}});
}
function pickNote(p,o){if(!o)return;const I=optInfo(o,p),sp=SPECIAL[o.t];toast(`${S.players.filter(q=>!q.bot).length>1?`P${p.slot+1} `:''}auto-picked ${I.name} (${sp?sp.n:RAR[o.r|0].n})`,sp?sp.c:RAR[o.r|0].c)}
function toggleAuto(){
  PF.set.auto=PF.set.auto?0:1;pfSave();autoBtn();
  if(S.mode!=='level'||!S.choices)return;
  if(S.online==='guest')guestAuto();else{autoPicks();if(S.mode==='level')renderLevel()}
}
function autoBtn(){const b=$('#lvAuto');if(!b)return;b.setAttribute('aria-pressed',String(!!PF.set.auto));b.textContent=PF.set.auto?'Auto-pick is on':'Auto-pick is off'}
function optHTML(o,p,ci,i,sel){
  const I=optInfo(o,p),sp=SPECIAL[o.t],col=sp?sp.c:RAR[o.r|0].c,rn=sp?sp.n:RAR[o.r|0].n;
  return `<button class="opt${sel?' sel':''} k-${o.t} r${o.r|0}" style="--rc:${col}" data-c="${ci}" data-i="${i}"><span class="rn">${rn}</span><span class="on">${esc(I.name)}</span><span class="tg">${esc(I.tag)}</span><span class="ds">${esc(I.desc)}</span></button>`;
}
function renderLevel(){
  if(!S.choices)return;
  const shown=S.players.map((p,ci)=>[p,ci]).filter(([p])=>!p.bot);
  const leg=S.choices.some(c=>c&&c.leg);
  autoBtn();
  $('#lvT').textContent=(leg?'Legendary level ':'Level ')+(S.online==='guest'?S.lvT:lvNum());
  $('#lvL').textContent=leg?'Every 20th level, every choice is Legendary.':shown.length>1?'Each hero takes one upgrade.':'Take one upgrade.';
  const box=$('#lvCols');box.className='cols n'+shown.length;
  box.innerHTML=shown.map(([p,ci])=>{const c=S.choices[ci];if(!c)return '';
    const mine=isMine(ci),who=S.online?(mine?'You':`P${p.slot+1}`):'P'+(p.slot+1),solo=shown.length<2;
    const k=keyHint(p);
    const hint=c.done?(mine?'Chosen. Waiting for the others.':'Chosen.'):!mine?'Choosing now.':solo||S.online?'Arrow keys or W/S, then Space or Enter':k;
    const rr=mine&&!c.done&&p.rr>0?`<button class="ghost rr" data-c="${ci}" data-a="reroll">Reroll (${p.rr} left)</button>`:'';
    return `<div class="col p${p.slot+1}${c.done?' done':''}${mine?'':' theirs'}"><div class="ch"><b>${who}, ${CLASSES[p.cls].name}</b><span>${hint}</span></div>${c.opts.map((o,i)=>optHTML(o,p,ci,i,mine&&c.sel===i&&!c.done)).join('')}${rr}</div>`;
  }).join('');
}
function keyHint(p){const d=p.dev;return d==='k0'?'W/S to move, Space to take':d==='k1'?'Up/Down to move, Enter to take':d&&d[0]==='g'?`Pad ${+d[1]+1}: up/down, then A`:'Click to take'}
const isMine=ci=>{const p=S.players[ci];if(!p||p.bot)return false;return !S.online||p.slot===mySlot()};
function choose(ci,i,auto){
  if(S.online==='guest'){guestPick(ci,i);return}
  const c=S.choices&&S.choices[ci];if(!c||c.done||!c.opts[i])return;
  apply(S.players[ci],c.opts[i]);c.done=true;if(!auto)sfx('gem');
  if(S.choices.every(x=>x.done)){
    S.pend--;
    if(S.pend>0){const leg=lvNum()%20===0;S.pr++;S.choices=S.players.map(p=>({opts:roll(p,leg),sel:0,done:false,leg}));autoPicks();if(S.mode==='level'&&S.choices)renderLevel();return}
    S.choices=null;S.mode='play';
    if(S.after==='shop'){S.after=null;openShop()}else sync();
    return;
  }
  if(!auto)renderLevel();
}
function reroll(ci){
  if(S.online==='guest'){guestReroll(ci);return}
  const c=S.choices&&S.choices[ci],p=S.players[ci];if(!c||c.done||!p||p.rr<=0)return;
  p.rr--;c.opts=roll(p,c.leg);c.sel=0;sfx('gem');renderLevel();
}
function levelKey(dev,a){
  const hs=S.players.filter(isLocal),solo=hs.length<2;
  let ci=S.online?S.players.findIndex(p=>p.slot===mySlot()):solo?S.players.indexOf(hs[0]):S.players.findIndex(p=>p.dev===dev&&!p.bot);
  const c=S.choices&&S.choices[ci];
  if(!c||c.done)return;const n=c.opts.length;
  if(a==='up'||a==='left')c.sel=(c.sel+n-1)%n;else if(a==='down'||a==='right')c.sel=(c.sel+1)%n;else if(a==='ok'){choose(ci,c.sel);return}
  if(S.online==='guest')NET.gsel=c.sel;
  renderLevel();
}
const optCode=o=>`${o.t}.${o.id}.${o.lv|0}.${o.r|0}`;
function parseOpt(v){
  const [t,id,lv,r]=String(v).split('.'),R=clamp(Number(r)|0,0,3),l=Math.max(1,Number(lv)|0);
  const ok=(t==='w'&&WEAP[id])||(t==='p'&&PAS[id])||(t==='c'&&TAL[id])||(t==='u'&&UNQ[id])||(t==='x'&&CUR[id])||(t==='e'&&WEAP[id])||(t==='s'&&SYN[id])||(t==='f'&&FILL[id]);
  return ok?{t,id,lv:l,r:R}:{t:'h',id:'h',lv:1,r:0};
}

/* ===== 08-shop.js ===== */
/* ---------- the shop: before wave 1 and after every fifth wave ----------
   Gold is kept on each computer (PF.gold) and pays for wares in a run and for armory ranks that last.
   Each hero has their own stock, gear and bag. AI helpers get a free piece of gear instead. */
const STOCKN=6;
function stockFor(p){
  const w=Math.max(1,S.wave),luck=p.st.luck+0.025*w,out=[itemCode('t',w),itemCode('h',w)];
  for(let i=0;i<STOCKN-2;i++){const r=Math.random();
    if(r<0.07&&w>=5)out.push(itemCode('c'+(Math.random()*CLK.length|0),w));
    else if(r<0.2)out.push(itemCode('s'+(Math.random()*SETK.length|0)+(Math.random()*4|0),w));
    else if(r<0.3&&!p.relic)out.push(itemCode('r'+(Math.random()*RLK.length|0),w));
    else out.push(itemCode('g'+rollRar(Math.random,luck,0)+(Math.random()*5|0),w))}
  return out;
}
const priceOf=(p,code)=>Math.max(1,Math.round(itemOf(code).price*(1-0.08*((p.meta.t&&p.meta.t.f4)||0))));
const sellOf=code=>Math.round(itemOf(code).price*0.35);
const rerollCost=p=>15+12*(S.shop.rr[p.slot]||0)+S.wave*3;
const shopDone=p=>p.bot||(S.online==='host'&&p.slot!==0&&p.lost);
function openShop(){
  S.mode='shop';S.shopN++;S.waveOn=false;S.foes=[];S.shots=[];S.pools=[];S.later=[];
  S.shop={n:S.shopN,st:[],sold:[],rdy:[],rr:[],gift:[],gf:[],gfn:0};indexPlayers();
  for(const p of S.players){
    if(p.down&&S.rm!==2)revive(p,1,p.slot);if(!p.down)p.hp=p.max;
    S.shop.st[p.slot]=stockFor(p);S.shop.sold[p.slot]=[];S.shop.rdy[p.slot]=shopDone(p);S.shop.rr[p.slot]=0;
    if(p.bot){const code=itemCode('g'+rollRar(Math.random,0.4+0.03*S.wave,1)+(Math.random()*5|0),Math.max(1,S.wave));const it=itemOf(code);
      if(!p.gear[it.sl]||itemOf(p.gear[it.sl]).rar<it.rar){p.gear[it.sl]=code;recalc(p)}S.shop.gift[p.slot]=code}
  }
  UI.tab='wares';UI.who=firstLocal();
  for(const k in touch)delete touch[k];
  renderShop();sync();sfx('level');
}
function firstLocal(){const p=S.players.find(q=>isLocal(q));return p?p.slot:0}
function closeShop(){
  S.shop=null;S.mode='play';
  for(const p of S.players){p.hp=p.max;p.inv=1.5}
  startWave(S.wave+1);
}
function checkShopDone(){if(S.mode==='shop'&&S.shop&&S.players.every(p=>S.shop.rdy[p.slot]||shopDone(p)))closeShop()}
/* one shop action for one hero; paid=true when a friend's computer already took the gold */
function shopAct(slot,a,i,code,paid){
  const p=S.players.find(q=>q.slot===slot),sh=S.shop;if(!p||!sh||S.mode!=='shop')return false;
  if(a==='ready'){sh.rdy[slot]=i===undefined?!sh.rdy[slot]:!!i;checkShopDone();return true}
  if(a==='buy'){const c=sh.st[slot]&&sh.st[slot][i];if(!c||sh.sold[slot][i]||(code&&code!==c))return false;
    const pr=priceOf(p,c);if(!paid){if(PF.gold<pr)return false;PF.gold-=pr;pfSave()}
    sh.sold[slot][i]=1;const r=giveItem(p,c);
    if(r==='full'){sh.sold[slot][i]=0;if(!paid){PF.gold+=pr;pfSave()}return false}
    sfx('coin');return true}
  if(a==='reroll'){const cost=rerollCost(p);if(!paid){if(PF.gold<cost)return false;PF.gold-=cost;pfSave()}
    sh.rr[slot]=(sh.rr[slot]||0)+1;sh.st[slot]=stockFor(p);sh.sold[slot]=[];sfx('gem');return true}
  if(a==='bell'){const cost=bellCost(S.bell,S.wave);if(!paid){if(PF.gold<cost)return false;PF.gold-=cost;PF.bell=1;pfSave()}
    S.bell++;S.banner={txt:`P${p.slot+1} hung a Beckoning bell. More foes will come.`,t:0};sfx('boss');return true}
  if(a==='equip'){const c=p.bag[i];if(!c||(code&&code!==c))return false;const it=itemOf(c);
    if(it.relic){if(p.relic&&!p.relic.h)return false;p.bag.splice(i,1);p.relic={id:it.relic,code:c,k:0,h:false};recalc(p);return true}
    if(!it.sl||isLocked(p,it.sl))return false;
    p.bag.splice(i,1);if(p.gear[it.sl])p.bag.push(p.gear[it.sl]);p.gear[it.sl]=c;recalc(p);sfx('gem');return true}
  if(a==='unequip'){const sl=GSL[i];if(!sl||!p.gear[sl]||isLocked(p,sl)||p.bag.length>=10)return false;p.bag.push(p.gear[sl]);delete p.gear[sl];recalc(p);return true}
  if(a==='gift'){const q=S.players.find(x=>x.slot===(i|0)),amt=clamp(Number(code)|0,0,250);if(!q||q===p||q.bot||!amt)return false;
    if(!paid){if(PF.gold<amt)return false;PF.gold-=amt;pfSave()}
    if(q.slot===mySlot()&&S.online){PF.gold+=amt;pfSave()}else sh.gf.push([++sh.gfn,q.slot,amt,p.slot,performance.now()]);
    S.banner={txt:`P${p.slot+1} gave P${q.slot+1} ${amt} gold`,t:0};sfx('coin');return true}
  if(a.startsWith('give')){const q=S.players.find(x=>x.slot===(Number(a.slice(4))|0)),c=p.bag[i];if(!c||(code&&code!==c)||!q||q===p)return false;return giveItem2(p,q,i)}
  if(a==='sell'){const c=p.bag[i];if(!c||(code&&code!==c))return false;p.bag.splice(i,1);if(!paid){PF.gold+=sellOf(c);pfSave()}sfx('coin');return true}
  return false;
}
/* ---------- shop screen ---------- */
const UI={tab:'wares',who:0,meta:'armory'};
function itemHTML(code,o){
  const it=itemOf(code);o=o||{};
  const col=it.cur?'#ff5d7a':it.set?SETS[it.set].c:RAR[it.rar].c,kind=it.cons?'Consumable':it.relic?'Growing relic':`${it.cur?'Cursed legendary':it.set?SETS[it.set].name+' set':RAR[it.rar].n} ${GSLN[it.sl].toLowerCase()}`;
  let body=it.cons?CONS[it.cons].desc:it.relic?RELIC[it.relic].desc+` Hatches after ${RELIC[it.relic].kills} kills.`:it.af.map(afxText).join('. ')+'.';
  if(it.set){const n=o.p?o.p.sets[it.set]||0:0;body+=` <span class="setb${n>=3?' on':''}">Set (${Math.min(n,3)}/3): ${esc(SETS[it.set].bonus)}</span>`}
  if(it.cur)body+=` <span class="down">Cannot be removed. ${esc(it.down)}</span>`;
  return `<div class="item" style="--ic:${col}"><b>${esc(it.name)}</b><span class="ik">${esc(kind)}</span><span class="ia">${body}</span>${o.extra||''}</div>`;
}
const goldTxt=()=>`<span class="coin"></span>${Math.floor(PF.gold).toLocaleString()} gold`;
function renderShop(){
  if(!S.shop)return;
  const hs=S.players.filter(isLocal);if(!hs.some(p=>p.slot===UI.who))UI.who=hs[0]?hs[0].slot:0;
  const p=S.players.find(q=>q.slot===UI.who);if(!p)return;
  const sh=S.shop,boss=bossWave(S.wave+1);
  $('#shT').textContent=S.wave?`Wave ${S.wave} survived`:'Before the first wave';
  $('#shL').innerHTML=`${S.rm===2?'Heroes rest here. Fallen heroes stay down in a one-life run.':'Heroes rest here and get back up.'} Next is wave ${S.wave+1}${boss?', with a boss':''}${S.wave+1>1&&areaOf(S.wave+1)!==areaOf(S.wave)?`, in the ${AREAS[areaOf(S.wave+1)].name}`:''}. You have ${goldTxt()}.`;
  $('#shWho').innerHTML=hs.length>1?hs.map(q=>`<button class="ptab p${q.slot+1}${q.slot===UI.who?' on':''}" data-who="${q.slot}" style="--pc:${PCOL[q.slot].main}">P${q.slot+1} ${CLASSES[q.cls].name}</button>`).join(''):'';
  document.querySelectorAll('#shTabs [data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===UI.tab)));
  let h='';
  if(UI.tab==='wares'){
    const st=sh.st[p.slot]||[],sold=sh.sold[p.slot]||[],pend=S.online==='guest'?NET.pend:null;
    h=`<div class="grid">${st.map((c,i)=>{const pr=priceOf(p,c),gone=sold[i]||(pend&&pend.has(sh.n+':'+i));
      return itemHTML(c,{p,extra:`<button class="buy" data-a="buy" data-i="${i}" ${gone||PF.gold<pr?'disabled':''}>${gone?'Bought':`Buy for ${pr}`}</button>`})}).join('')}</div>
      <div class="row"><button class="ghost" data-a="reroll" ${PF.gold<rerollCost(p)?'disabled':''}>New stock for ${rerollCost(p)} gold</button></div>${bellHTML()}${giftHTML(p)}`;
  }else if(UI.tab==='gear'){
    h=`<h3>Worn</h3><div class="grid">${GSL.map((sl,i)=>p.gear[sl]?itemHTML(p.gear[sl],{p,extra:isLocked(p,sl)?'':`<button class="ghost sm" data-a="unequip" data-i="${i}">Take off</button>`}):`<div class="item empty"><b>${GSLN[sl]}</b><span class="ik">Nothing worn</span></div>`).join('')}
      ${p.relic?itemHTML(p.relic.code,{p,extra:`<span class="prog">${p.relic.h?'Hatched: '+esc(RELIC[p.relic.id].hn):`${p.relic.k} of ${RELIC[p.relic.id].kills} kills`}</span>`}):''}</div>
      <h3>Bag (${p.bag.length}/10)</h3>${p.bag.length?`<div class="grid">${p.bag.map((c,i)=>{const it=itemOf(c),lock=it.sl&&isLocked(p,it.sl);
        return itemHTML(c,{p,extra:`<div class="row sm">${it.cons?'':`<button class="ghost sm" data-a="equip" data-i="${i}" ${lock||(it.relic&&p.relic&&!p.relic.h)?'disabled':''}>${it.relic?'Carry':'Wear'}</button>`}<button class="ghost sm" data-a="sell" data-i="${i}">Sell for ${sellOf(c)}</button>${giveBtns(p,i,it)}</div>`})}).join('')}</div>`:'<p class="hint">Gear you find or buy while a slot is full goes here.</p>'}
      ${setSummary(p)}`;
  }else h=metaHTML(UI.tab);
  $('#shBody').innerHTML=h;
  const rd=S.players.map(q=>{const r=sh.rdy[q.slot]||shopDone(q),mine=isLocal(q);
    return mine?`<button class="rdy" style="--pc:${PCOL[q.slot].main}" data-a="ready" data-who="${q.slot}" aria-pressed="${!!r}">${r?`P${q.slot+1} ready`:`P${q.slot+1}: ready for wave ${S.wave+1}`}</button>`:
      `<span class="tagp" style="--pc:${PCOL[q.slot].main}">P${q.slot+1} ${q.bot?'AI helper, ready':r?'ready':'shopping'}</span>`}).join('');
  $('#shReady').innerHTML=rd;
}
function bellHTML(){
  const c=bellCost(S.bell,S.wave),seen=PF.bell||S.bell>0;
  return `<div class="secret"><div class="item" style="--ic:#b48ae0"><b>${seen?BELL.name:'Something in the shadows'}</b><span class="ik">${seen?'Secret relic':'At the back of the stall'}${S.bell?`, ${S.bell} hung this run`:''}</span>
    <span class="ia">${seen?BELL.desc:'A covered shape hangs where the lantern light does not reach. The keeper will not say what it is, only that it calls.'}</span>
    <button class="buy" data-a="bell" ${PF.gold<c?'disabled':''}>${seen?'Hang another':'Take it'} for ${c.toLocaleString()}</button></div></div>`;
}
function setSummary(p){
  const on=Object.entries(p.sets).filter(([,n])=>n>0);
  if(!on.length)return '';
  return `<p class="hint">${on.map(([k,n])=>`${SETS[k].name}: ${n} of 3 worn${n>=3?' (bonus on)':''}`).join('. ')}.</p>`;
}
/* armory, talent tree, mutators and settings: in the shop and on the title screen */
function metaHTML(tab){
  if(tab==='armory'){
    return `<p class="lead">Ranks bought here last for every run, on this computer. Every upgrade can be bought again and again; each rank costs more than the last. You have ${goldTxt()}.</p><div class="arm">${AIDS.map(id=>{const A=ARM[id],r=PF.arm[id]||0,c=armCost(id,r);
      return `<div class="ar"><b>${A.name}</b><span class="rk">Rank ${r}</span><span class="ds">${r?A.txt(r):'Not bought yet'}. Next: ${A.txt(r+1)}</span><button class="buy" data-a="arm" data-id="${id}" ${PF.gold<c?'disabled':''}>Buy for ${c.toLocaleString()}</button></div>`}).join('')}</div>`;
  }
  if(tab==='talents'){
    const left=PF.tp-treeSpent();
    return `<p class="lead">You earn a talent point for every ${TP_WAVES} waves survived, counted over all your runs on this computer: <b>${PF.wv%TP_WAVES} of ${TP_WAVES}</b> toward the next. Points left: <b>${left}</b> of ${PF.tp}. Each talent needs a rank in the one above it.</p>
      <div class="tree">${TBR.map(b=>`<div class="br"><h3>${TREE[b].name}</h3>${TREE[b].nodes.map(n=>{const r=PF.tree[n.id]||0,par=TNODE[n.id].parent,open=!par||(PF.tree[par]||0)>0,can=open&&r<n.max&&left>0;
        return `<button class="node${r?' has':''}${open?'':' lock'}" data-a="tree" data-id="${n.id}" ${can?'':'aria-disabled="true"'}><b>${n.name}</b><span class="rk">${r} / ${n.max}</span><span class="ds">${n.txt(Math.max(1,r))}</span></button>`}).join('')}</div>`).join('')}</div>
      <div class="row"><button class="ghost" data-a="treereset" ${treeSpent()?'':'disabled'}>Take back all points</button></div>`;
  }
  if(tab==='mutators'){
    const on=PF.mut,b=on.reduce((a,k)=>a+MUT[k].bonus,0);
    return `<p class="lead">Twists you can turn on for harder runs. Each one adds to the experience and gold you earn. Now: <b>+${pct(b)}</b>.${S.online==='guest'?' The host\'s choices apply in online games.':''}</p>
      <div class="arm">${MKEYS.map(k=>`<div class="ar"><b>${MUT[k].name}</b><span class="rk">+${pct(MUT[k].bonus)}</span><span class="ds">${MUT[k].desc}</span><button class="rdy sm" data-a="mut" data-id="${k}" aria-pressed="${on.includes(k)}" style="--pc:var(--mint)">${on.includes(k)?'On':'Off'}</button></div>`).join('')}</div>`;
  }
  if(tab==='passives')return ptHTML();
  if(tab==='codex')return codexHTML();
  if(tab==='reset'){
    if(UI.rst===2)return `<p class="lead"><b>Your account is fresh.</b> You have 150 gold and nothing else. Good luck out there.</p>`;
    if(NET)return `<p class="lead">Leave the online game first, then you can reset your account here.</p>`;
    const lose=`<ul class="lose"><li>Gold, back to 150 (you have ${PF.gold.toLocaleString()})</li><li>Every armory rank</li><li>Talent points and the talent tree (${PF.tp} points)</li><li>Every hero level and passive tree</li><li>Mutators you turned on, your best wave (${PF.best}) and runs played (${PF.runs})</li><li>The secret you found in the shop, if you found it</li></ul>`;
    if(UI.rst===1)return `<p class="warn">Are you sure? This erases everything below on this computer and in your saved profile. It cannot be undone.</p>${lose}
      <div class="row"><button class="danger" data-a="reset2">Yes, erase everything</button><button class="ghost" data-a="reset0">No, keep my progress</button></div>`;
    return `<p class="lead">Start over from nothing, as if you had never played. Your settings (sound, music, auto-pick, split screen) stay. This takes away:</p>${lose}
      <div class="row"><button class="ghost" data-a="reset1">Reset my account</button></div>`;
  }
  if(tab==='settings'){
    const row=(k,n,d)=>`<div class="ar"><b>${n}</b><span class="ds">${d}</span><button class="rdy sm" data-a="set" data-id="${k}" aria-pressed="${!!PF.set[k]}" style="--pc:var(--mint)">${PF.set[k]?'On':'Off'}</button></div>`;
    return `<div class="arm">${row('auto','Auto-pick upgrades','Level-ups pick an upgrade for you without stopping the game, the way an AI helper would.')}${row('split','Split screen','Players on one computer each get their own part of the screen and can roam apart. Turn it off to share one view.')}
      <div class="ar"><b>Music volume</b><span class="rk">${PF.set.mus}%</span><span class="ds">Heavy tracks made for Lanternfall. M mutes all sound.</span><div class="row sm" style="grid-column:1/-1"><button class="ghost sm" data-a="mus" data-id="-10" aria-label="Music quieter">Quieter</button><button class="ghost sm" data-a="mus" data-id="10" aria-label="Music louder">Louder</button></div></div>
      <div class="ar"><b>Graphics</b><span class="rk">${['Auto','Full','Fast'][PF.set.gfx|0]}</span><span class="ds">${(PF.set.gfx|0)===0?`Auto draws lighter when the game starts to lag, and fuller again when it runs smoothly. Now: ${GQ_NAME[GQ]}.`:(PF.set.gfx|0)===1?'Always the full picture, even when the game lags.':'Always the lightest picture: lower resolution and fewer small effects, for slower computers.'}</span>
        <div class="row sm" style="grid-column:1/-1">${['Auto','Full','Fast'].map((n,i)=>`<button class="${(PF.set.gfx|0)===i?'rdy':'ghost'} sm" data-a="gfx" data-id="${i}" aria-pressed="${(PF.set.gfx|0)===i}" style="--pc:var(--mint)">${n}</button>`).join('')}</div></div>
      ${row('shake','Screen shake','The view shakes on big hits.')}${row('nums','Damage numbers','Numbers rise from foes you hit.')}
      <div class="ar"><b>Tips for new players</b><span class="ds">${PF.set.tips?((PF.tut|0)>=TIPS.length?'All tips seen.':`Tip ${(PF.tut|0)+1} of ${TIPS.length} is next.`):'Off.'} Short tips at the start of your first runs.</span>
        <div class="row sm" style="grid-column:1/-1"><button class="rdy sm" data-a="set" data-id="tips" aria-pressed="${!!PF.set.tips}" style="--pc:var(--mint)">${PF.set.tips?'On':'Off'}</button><button class="ghost sm" data-a="tipsagain">Show tips again</button></div></div>
      ${SA?`<div class="ar"><b>Full screen</b><span class="ds">F11 also switches it.</span><button class="ghost sm" data-a="fs">Switch</button></div>`:''}</div>
      <p class="hint">Best run: wave ${PF.best}${PF.bestR?`, boss rush wave ${PF.bestR}`:''}${PF.bestH?`, one life wave ${PF.bestH}`:''}. Runs played: ${PF.runs}.</p>`;
  }
  return '';
}
/* armory, tree and settings changes made on this computer */
function metaAct(a,id){
  if(a==='arm'){const A=ARM[id];if(!A)return;const r=PF.arm[id]||0,c=armCost(id,r);if(PF.gold<c)return;PF.gold-=c;PF.arm[id]=r+1;pfSave();sfx('level');
    if(S&&!S.demo&&S.mode!=='title')for(const p of S.players)if(isLocal(p)){if(id==='rr')p.rr++;if(id==='rev')p.srev++}metaChanged()}
  else if(a==='tree'){const n=TNODE[id];if(!n)return;const r=PF.tree[id]||0,par=n.parent;if(r>=n.max||PF.tp-treeSpent()<=0||(par&&!(PF.tree[par]>0)))return;
    PF.tree[id]=r+1;pfSave();sfx('gem');metaChanged()}
  else if(a==='treereset'){PF.tree={};pfSave();metaChanged()}
  else if(a==='mut'){if(!MUT[id])return;PF.mut=PF.mut.includes(id)?PF.mut.filter(k=>k!==id):PF.mut.concat(id);pfSave()}
  else if(a==='set'){if(!(id in PF.set)||id==='mus'||id==='gfx')return;PF.set[id]=PF.set[id]?0:1;pfSave();if(id==='auto')autoBtn()}
  else if(a==='mus'){PF.set.mus=clamp((PF.set.mus|0)+(Number(id)||0),0,100);pfSave();musVol()}
  else if(a==='gfx'){PF.set.gfx=clamp(Number(id)|0,0,2);pfSave();PERF.hold=0;PERF.fails=0;setGQ(PF.set.gfx===2?2:0);PERF.ema=16.7;PERF.down=PERF.up=0}
  else if(a==='pt'||a==='ptreset'||a==='ptc'||a==='ptz'){ptAct(a,id);return}
  else if(a==='cx'){UI.cx=String(id||'heroes')}
  else if(a==='tipsagain'){PF.tut=0;PF.set.tips=1;pfSave();if(S)S.tipT=0}
  else if(a==='reset0'||a==='reset1'){UI.rst=a==='reset1'?1:0}
  else if(a==='reset2'){if(NET||UI.rst!==1)return;pfReset();UI.rst=2;sfx('down');onProfile()}
  else if(a==='fs'){if(window.lfDesktop&&window.lfDesktop.toggleFullScreen)window.lfDesktop.toggleFullScreen()}
}
function metaChanged(){
  if(!S||S.demo||S.mode==='title')return;
  const m=metaOf();
  for(const p of S.players)if(isLocal(p)){const und=p.undy;p.meta=m;if(!S.online||S.online==='host'){recalc(p);if(!und&&m.t.w5&&!p.usedUndy)p.undy=1}}
  if(S.online==='guest')netPres({mt:metaCode(m)});
}

/* ===== 09-render.js ===== */
/* ---------- drawing ---------- */
const FXC={4:{light:'#ffc08a',main:'#ff7a30'},5:{light:'#e0f8ff',main:'#7fd8ff'},6:{light:'#fff7b0',main:'#ffe14d'},7:{light:'#ddff9f',main:'#8fd94a'},
  8:{light:'#efe4d0',main:'#a89a80'},9:{light:'#ead6ff',main:'#b48ae0'},10:{light:'#ffb3bd',main:'#d8344a'},'-1':{light:'#e8fbff',main:'#bfefff'}};
const fxCol=c=>c>=0&&c<4?PCOL[c]:FXC[c]||FXC[-1];
const TXC={'-1':'#f2fbff','-2':'#8dffa8','-3':'#ffd76a','-4':'#ffe066','-5':'#bff4ff','-6':'#ffb070'};
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
const TXP=new Map(),FONT13=`800 13px ${FONT}`,FONT15=`800 15px ${FONT}`;
function txtPic(s,font,col){const id=font+'|'+col+'|'+s;let o=TXP.get(id);if(o)return o;
  if(TXP.size>400)TXP.clear();
  const m=ctx.font;ctx.font=font;const w=Math.ceil(ctx.measureText(s).width)+8;ctx.font=m;
  const c=document.createElement('canvas'),h=24;c.width=w*SC;c.height=h*SC;const g=c.getContext('2d');g.scale(SC,SC);
  g.font=font;g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,0.6)';g.lineJoin='round';g.strokeText(s,w/2,17);g.fillStyle=col;g.fillText(s,w/2,17);
  o={c,w,h};TXP.set(id,o);return o}
function txt(s,x,y,col){ctx.lineWidth=4;ctx.strokeStyle='rgba(0,0,0,0.6)';ctx.lineJoin='round';ctx.strokeText(s,x,y);ctx.fillStyle=col;ctx.fillText(s,x,y)}
/* small pictures drawn once and reused: foes on screen number in the hundreds, so each is one image, not many shapes */
const PIC={};
function pic(id,w,h,ox,oy,fn){let o=PIC[id];if(o)return o;
  const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w*SC));c.height=Math.max(1,Math.ceil(h*SC));
  const g=c.getContext('2d');g.scale(SC,SC);g.translate(ox,oy);fn(g);return PIC[id]={c,w,h,ox,oy}}
const MOTH_R=24;
function drawMoth(x,y,r,ph,fl,a,b,c){
  const fi=Math.round(Math.abs(Math.sin(S.t*22+ph))*5),R=MOTH_R;
  const o=pic('m'+a+b+c+(fl?1:0)+fi,R*3.6,R*2.4,R*1.8,R*1.1,g=>{const f=0.35+0.65*fi/5;
    g.fillStyle=fl?'#fff':a;
    for(const s of [-1,1]){g.beginPath();g.ellipse(s*R*0.55,R*0.35,R*0.6*f,R*0.45,s*-0.5,0,TAU);g.fill()}
    g.fillStyle=fl?'#fff':b;
    for(const s of [-1,1]){g.beginPath();g.ellipse(s*R*0.7,-R*0.15,R*0.85*f,R*0.6,s*0.35,0,TAU);g.fill()}
    if(!fl){g.fillStyle=c;for(const s of [-1,1]){g.beginPath();g.arc(s*R*0.75*f,-R*0.2,R*0.15,0,TAU);g.fill()}}
    g.fillStyle='#1d1328';g.beginPath();g.ellipse(0,0,R*0.26,R*0.62,0,0,TAU);g.fill()}),k=r/R;
  ctx.drawImage(o.c,x-o.ox*k,y-r*0.4-o.oy*k,o.w*k,o.h*k);
}
const ringPic=(c,r)=>{const rk=Math.round(r);return pic('r'+c+rk,rk*2.2+6,rk*0.76+6,rk*1.1+3,rk*0.38+3,g=>{g.strokeStyle=c;g.globalAlpha=0.8;g.lineWidth=3;g.beginPath();g.ellipse(0,0,rk*1.1,rk*0.38,0,0,TAU);g.stroke()})};
const icePic=r=>{const rk=Math.round(r);return pic('i'+rk,rk*2+4,rk*2+6,rk+2,rk*1.15+3,g=>{g.fillStyle='rgba(170,230,255,0.45)';g.strokeStyle='rgba(235,250,255,0.9)';g.lineWidth=1.5;g.beginPath();
  g.moveTo(0,-rk*1.15);g.lineTo(rk*0.95,-rk*0.2);g.lineTo(rk*0.6,rk*0.85);g.lineTo(-rk*0.6,rk*0.85);g.lineTo(-rk*0.95,-rk*0.2);g.closePath();g.fill();g.stroke()})};
/* the glow around a foe's eyes, as one picture per kind and size */
function eyePic(key,r,col,halo){
  const rk=Math.round(r*2)/2,E=EYES[key],s=Math.max(1.6,E.s*rk),pad=halo?s*3+1:s*1.2+1;
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const [px,py] of E.p){x0=Math.min(x0,px*rk);x1=Math.max(x1,px*rk);y0=Math.min(y0,py*rk);y1=Math.max(y1,py*rk)}
  return pic('e'+key+rk+col+(halo?1:0),x1-x0+pad*2,y1-y0+pad*2,pad-x0,pad-y0,g=>{
    for(const [px,py] of E.p){const x=px*rk,y=py*rk;
      if(halo){const h=s*6;g.globalCompositeOperation='lighter';g.drawImage(EG[key],x-h/2,y-h/2,h,h)}
      else{g.fillStyle=col;g.beginPath();g.arc(x,y,s,0,TAU);g.fill();if(key==='spitter'){g.fillStyle='#0a0d05';g.fillRect(x-s*0.18,y-s*0.8,s*0.36,s*1.6)}}}})}
function drawFoe(e){
  const bob=e.fz>0?0:foeBob(e);
  if(e.elite){const o=ringPic(e.tr&&e.tr.length?ETR[e.tr[0]].c:'#c58bff',e.r);ctx.drawImage(o.c,e.x-o.ox,e.y+e.r*0.9-o.oy,o.w,o.h)}
  if(e.k==='moth')drawMoth(e.x,e.y+bob,e.r,e.ph,e.fl>0,'#4b3d6a','#7d68a8','#d9ccff');
  else{const spr=e.boss?SPR.boss[e.bv|0]:SPR[e.k]||SPR.shade,s=spr.s*e.r/spr.r;
    if(e.boss&&e.ds>0){ctx.globalAlpha=0.35;ctx.drawImage(spr.img,e.x-e.dx*30-s/2,e.y-e.dy*30-s/2,s,s);ctx.globalAlpha=1}
    ctx.drawImage(e.fl>0?spr.white:spr.img,e.x-s/2,e.y-s/2+bob,s,s)}
  if(e.fz>0){const o=icePic(e.r);ctx.drawImage(o.c,e.x-o.ox,e.y-o.oy,o.w,o.h)}
}
const eyeOpen=e=>!(e.fz>0)&&((S.t*0.6+e.ph)%5)>=0.1&&!!EYES[e.boss?'boss':e.k];
function eyeDots(list){
  const by=new Map();
  for(const e of list){if(!eyeOpen(e))continue;const col=e.boss?BOSSES[e.bv|0].e:EYES[e.k].c;let a=by.get(col);if(!a)by.set(col,a=[]);a.push(e)}
  for(const [col,a] of by){ctx.fillStyle=col;ctx.beginPath();
    for(const e of a){const E=EYES[e.boss?'boss':e.k],r=e.r,s=Math.max(1.6,E.s*r),bob=foeBob(e);for(const [px,py] of E.p){const x=e.x+px*r,y=e.y+bob+py*r;ctx.moveTo(x+s,y);ctx.arc(x,y,s,0,TAU)}}
    ctx.fill()}
  ctx.fillStyle='#0a0d05';
  for(const e of list)if(e.k==='spitter'&&!e.boss&&eyeOpen(e)){const E=EYES.spitter,r=e.r,s=Math.max(1.6,E.s*r),bob=foeBob(e);for(const [px,py] of E.p)ctx.fillRect(e.x+px*r-s*0.18,e.y+bob+py*r-s*0.8,s*0.36,s*1.6)}
}
function eyes(e,halo){
  if(!eyeOpen(e))return;
  const key=e.boss?'boss':e.k,bob=foeBob(e),r=e.r,o=eyePic(key,r,e.boss?BOSSES[e.bv|0].e:EYES[key].c,true);
  ctx.drawImage(o.c,e.x-o.ox,e.y+bob-o.oy,o.w,o.h);
  if(e.boss&&halo)for(const [tx,ty] of BOSS_TIPS){const h=(30+Math.sin(S.t*13+tx*5)*6)*r/58;ctx.drawImage(G.ember,e.x+tx*r-h/2,e.y+bob+ty*r-h/2,h,h)}
}
/* status glows, elite auras: drawn in the additive light pass */
function foeLight(e){
  const r=e.r*2.4;
  if(e.bn>0){ctx.globalAlpha=0.5+0.2*Math.sin(S.t*20+e.ph);ctx.drawImage(G.fire,e.x-r/2,e.y-r*0.7,r,r)}
  if(e.pn>0){ctx.globalAlpha=0.45;ctx.drawImage(G.poison,e.x-r/2,e.y-r*0.45,r,r)}
  if(e.sk>0&&((S.t*12+e.ph)|0)%2){ctx.globalAlpha=0.8;const q=e.r*1.3;ctx.drawImage(G.shock,e.x+rand(-e.r,e.r)*0.6-q/2,e.y-e.r*0.5-q/2,q,q)}
  if(e.ch>0&&!(e.fz>0)){ctx.globalAlpha=0.35;ctx.drawImage(G.cold,e.x-r/2,e.y-r/2,r,r)}
  if(e.blT>0){ctx.globalAlpha=0.5;const q=e.r*1.5;ctx.drawImage(G.red,e.x-q/2,e.y-q*0.35,q,q);const k=(S.t*1.6+e.ph)%1;ctx.globalAlpha=0.9*(1-k);ctx.drawImage(G.red,e.x+Math.sin(e.ph*7)*e.r*0.4-5,e.y+k*e.r-5,10,10)}
  if(e.tr){for(const t of e.tr){if(t==='fire'){const R=e.r+70;ctx.globalAlpha=0.32+0.08*Math.sin(S.t*6);ctx.drawImage(G.fire,e.x-R,e.y-R*0.7,R*2,R*1.4)}
    else if(t==='cold'){const R=e.r+90;ctx.globalAlpha=0.28;ctx.drawImage(G.cold,e.x-R,e.y-R*0.7,R*2,R*1.4)}}}
  ctx.globalAlpha=1;
}
function drawMinion(m){
  const o=m.o|0;
  if(m.t==='wisp'||m.t==='blight'){const y=m.y-14+Math.sin(S.t*4+m.ph)*4,big=m.t==='blight',s=big?14:7+(m.evo?2:0);
    ctx.fillStyle=m.fl>0?'#fff':big?'#a6e65e':'#ffcf7a';ctx.beginPath();ctx.moveTo(m.x,y-s*1.8);ctx.quadraticCurveTo(m.x+s,y-s*0.3,m.x,y+s);ctx.quadraticCurveTo(m.x-s,y-s*0.3,m.x,y-s*1.8);ctx.fill();
    ctx.fillStyle=big?'#ff9a4d':'#fff5d6';ctx.beginPath();ctx.arc(m.x,y,s*0.45,0,TAU);ctx.fill();
    ctx.fillStyle=PCOL[o].dark;for(const s2 of [-1,1]){ctx.beginPath();ctx.arc(m.x+s2*s*0.22,y-s*0.1,s*0.12+0.6,0,TAU);ctx.fill()}return}
  if(m.t==='fmoth'||m.t==='rime'){const r=m.t==='rime'?16:7+(m.evo?2:0);drawMoth(m.x,m.y-16+Math.sin(S.t*5+m.ph)*3,r,m.ph,m.fl>0,'#3f6f8a','#9fdcf2',PCOL[o].light);return}
  if(m.t==='drake'){const y=m.y+Math.sin(S.t*6+m.ph)*3,f=m.face||1,fl=Math.sin(S.t*16+m.ph);
    ctx.save();ctx.translate(m.x,y);ctx.scale(f,1);
    ctx.fillStyle='#b5481e';ctx.beginPath();ctx.moveTo(-4,-2);ctx.lineTo(-18,-10-fl*6);ctx.lineTo(-8,4);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(4,-2);ctx.lineTo(16,-12-fl*6);ctx.lineTo(8,3);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ff7a30';ctx.beginPath();ctx.ellipse(0,0,11,6,0,0,TAU);ctx.fill();ctx.beginPath();ctx.ellipse(-12,-3,6,4,0.3,0,TAU);ctx.fill();
    ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(20,3);ctx.lineTo(9,4);ctx.fill();ctx.fillStyle='#fff0c0';ctx.beginPath();ctx.arc(-14,-4,1.6,0,TAU);ctx.fill();ctx.restore();return}
  const set=SPR[m.t]||SPR.moss,spr=set[o]||set[0],sc=m.evo?1.25:1,hop=m.t==='turret'?0:Math.abs(Math.sin(S.t*(m.t==='hulk'||m.t==='treant'?5:12)+m.ph))*3,s=spr.s*sc;
  let x=m.x,y=m.y-hop;
  if(m.lg>0){const t=m.tg&&byId.get(m.tg),k=Math.sin(clamp(m.lg/0.16,0,1)*Math.PI)*6;
    if(t){const dx=t.x-m.x,dy=t.y-m.y,d=Math.hypot(dx,dy)||1;x+=dx/d*k;y+=dy/d*k}else x+=(m.face||1)*k}
  ctx.drawImage(m.fl>0?spr.white:spr.img,x-s/2,y-s/2,s,s);
  if(m.evo&&m.t!=='turret'){ctx.strokeStyle='rgba(255,230,140,0.7)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(x,y-m.r*1.15,m.r*0.45,Math.PI*1.1,Math.PI*1.9);ctx.stroke()}
}
function orbits(halo){
  for(const p of S.players){if(p.down)continue;const g=p.og||(p.w.orbit?orbitGeo(p,p.w.orbit):null);if(!g||!g[0])continue;
    const [n,R]=g,ev=p.w.orbit&&p.w.orbit.evo;
    for(let i=0;i<n;i++){const a=S.t*3+i*TAU/n,x=p.x+Math.cos(a)*R,y=p.y-6+Math.sin(a)*R;
      if(halo)ctx.drawImage(ev?G.fire:G['p'+p.slot],x-18,y-18,36,36);
      else{ctx.fillStyle='#fff6dc';ctx.beginPath();ctx.arc(x,y,ev?6:4.5,0,TAU);ctx.fill();ctx.strokeStyle=PCOL[p.slot].light;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,7.5,a+1.3,a+2.7);ctx.stroke()}}}
}
function blades(){
  for(const p of S.players){if(p.down||!(p.syn&&p.syn.tempest))continue;const R=95*(p.ar||(p.st?p.st.area:1));
    for(let i=0;i<3;i++){const a=-S.t*5+i*TAU/3,x=p.x+Math.cos(a)*R,y=p.y-6+Math.sin(a)*R;ctx.save();ctx.translate(x,y);ctx.rotate(S.t*14);
      ctx.fillStyle='#e8ecf4';ctx.beginPath();for(let k=0;k<4;k++){const b=k*TAU/4;ctx.lineTo(Math.cos(b)*11,Math.sin(b)*11);ctx.lineTo(Math.cos(b+0.6)*4,Math.sin(b+0.6)*4)}ctx.closePath();ctx.fill();ctx.restore()}}
}
function drawTether(){
  const ps=alive();if(ps.length<2)return;const ar=ps.reduce((s,p)=>s+(p.ar||(p.st?p.st.area:1)),0)/ps.length,w=WEAP.tether.w(S.team.tether)*ar;
  for(const [a,b] of tetherPairs()){const ax=a.x,ay=a.y-10,bx=b.x,by=b.y-10;
    const gr=ctx.createLinearGradient(ax,ay,bx,by);gr.addColorStop(0,PCOL[a.slot].main);gr.addColorStop(1,PCOL[b.slot].main);
    const line=()=>{ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke()};
    ctx.strokeStyle=gr;ctx.lineCap='round';ctx.globalAlpha=0.28;ctx.lineWidth=w*2;line();
    ctx.globalAlpha=0.9;ctx.lineWidth=Math.max(2,w*0.4);ctx.setLineDash([16,12]);ctx.lineDashOffset=-S.t*140;line();ctx.setLineDash([]);ctx.globalAlpha=1}
}
function drawArcs(){
  for(const p of S.players){if(p.down||!(p.arc||(p.tal&&tl(p,'arcrelay'))||(p.syn&&p.syn.teslagrid)))continue;
    const ts=S.minions.filter(m=>m.o===p.slot&&m.t==='turret');if(!ts.length)continue;const pts=[p,...ts];
    ctx.strokeStyle=PCOL[p.slot].light;ctx.globalAlpha=0.55;ctx.lineWidth=2;ctx.beginPath();
    for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1];ctx.moveTo(a.x,a.y-10);const mx=(a.x+b.x)/2+rand(-8,8),my=(a.y+b.y)/2-12+rand(-8,8);ctx.lineTo(mx,my);ctx.lineTo(b.x,b.y-14)}
    ctx.stroke();ctx.globalAlpha=1}
}
function drawFx(f){
  const k=f.t/f.life,C=fxCol(f.c);ctx.globalAlpha=Math.max(0,1-k);ctx.lineCap='round';ctx.lineJoin='round';
  if(f.k==='arc'){ctx.strokeStyle=C.light;ctx.lineWidth=12*(1-k)+2;const R=f.r*(0.75+0.25*k);
    ctx.beginPath();ctx.arc(f.x,f.y,R,f.a-f.h,f.a+f.h);ctx.stroke();
    if(f.b){ctx.beginPath();ctx.arc(f.x,f.y,R,f.a+Math.PI-f.h,f.a+Math.PI+f.h);ctx.stroke()}}
  else if(f.k==='ring'){ctx.strokeStyle=C.light;ctx.lineWidth=10*(1-k)+1;ctx.beginPath();ctx.arc(f.x,f.y,f.r*(0.25+0.75*k),0,TAU);ctx.stroke()}
  else if(f.k==='burst'){ctx.fillStyle=C.main;ctx.globalAlpha=Math.max(0,0.5*(1-k));ctx.beginPath();ctx.arc(f.x,f.y,f.r*(0.4+0.6*k),0,TAU);ctx.fill();
    ctx.globalAlpha=Math.max(0,1-k);ctx.strokeStyle=C.light;ctx.lineWidth=4*(1-k)+1;ctx.stroke()}
  else if(f.k==='sky'){ctx.strokeStyle=C.light;ctx.lineWidth=5*(1-k)+1.5;ctx.beginPath();let y=f.y-260,x=f.x+rand(-10,10);ctx.moveTo(x,y);
    while(y<f.y){y+=40;x=f.x+rand(-16,16)*(f.y-y)/260;ctx.lineTo(x,Math.min(y,f.y))}ctx.stroke();
    ctx.beginPath();ctx.arc(f.x,f.y,f.r*(0.3+0.7*k),0,TAU);ctx.stroke()}
  else if(f.k==='cone'){ctx.fillStyle=C.main;ctx.globalAlpha=Math.max(0,0.45*(1-k));ctx.beginPath();ctx.moveTo(f.x,f.y);ctx.arc(f.x,f.y,f.r,f.a-0.45,f.a+0.45);ctx.closePath();ctx.fill()}
  else if(f.k==='zap'){for(const [lw,col] of [[7,C.main],[2.5,'#f4fdff']]){ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();f.pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke()}}
  ctx.globalAlpha=1;
}
function drawPool(q){
  const a=Math.min(1,(q.life-q.t)/0.6)*Math.min(1,q.t/0.2),col=q.k==='foe'?'rgba(150,200,60,':q.k==='fire'?'rgba(255,130,60,':q.k==='pyre'?'rgba(220,170,60,':'rgba(140,220,80,';
  ctx.fillStyle=col+(0.22*a)+')';ctx.beginPath();ctx.ellipse(q.x,q.y,q.r,q.r*0.62,0,0,TAU);ctx.fill();
  ctx.strokeStyle=col+(0.5*a)+')';ctx.lineWidth=2;if(q.k==='foe')ctx.setLineDash([6,6]);ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle=col+(0.5*a)+')';for(let i=0;i<4;i++){const b=(S.t*0.7+i*0.27+q.x*0.01)%1,ang=i*1.9+q.y*0.01;ctx.beginPath();ctx.arc(q.x+Math.cos(ang)*q.r*0.55,q.y+Math.sin(ang)*q.r*0.33-b*8,2+b*2,0,TAU);ctx.fill()}
}
function drawShot(s){
  const c=s.c>=0?PCOL[s.c]:PCOL[0];
  switch(s.k){
    case 'bolt':ctx.strokeStyle=c.light;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(s.x-s.vx*0.035,s.y-s.vy*0.035);ctx.lineTo(s.x,s.y);ctx.stroke();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.x,s.y,3,0,TAU);ctx.fill();break;
    case 'thorn':ctx.strokeStyle='#dff7b8';ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(s.x-s.vx*0.022,s.y-s.vy*0.022);ctx.lineTo(s.x,s.y);ctx.stroke();break;
    case 'shard':case 'ice':case 'lance':ctx.strokeStyle=s.k==='lance'?'#e8fbff':'#bff0ff';ctx.lineWidth=s.k==='lance'?4.5:3;ctx.beginPath();ctx.moveTo(s.x-s.vx*0.03,s.y-s.vy*0.03);ctx.lineTo(s.x,s.y);ctx.stroke();break;
    case 'glv':ctx.save();ctx.translate(s.x,s.y);ctx.rotate(s.rot||S.t*20);ctx.fillStyle='#e8ecf4';ctx.beginPath();
      for(let k=0;k<4;k++){const b=k*TAU/4;ctx.lineTo(Math.cos(b)*10,Math.sin(b)*10);ctx.lineTo(Math.cos(b+0.6)*4,Math.sin(b+0.6)*4)}ctx.closePath();ctx.fill();ctx.restore();break;
    case 'flask':case 'bomb':ctx.fillStyle=s.k==='bomb'?'#ff9a4d':'#9be05a';ctx.beginPath();ctx.arc(s.x,s.y,5,0,TAU);ctx.fill();ctx.fillStyle='#4c3b2b';ctx.fillRect(s.x-1.5,s.y-9,3,4);break;
    case 'tb':case 'wb':ctx.fillStyle=s.k==='tb'?'#fff7b0':'#ffe0a0';ctx.beginPath();ctx.arc(s.x,s.y,3.2,0,TAU);ctx.fill();break;
    case 'cres':{const a=Math.atan2(s.vy,s.vx);ctx.strokeStyle='#fff6dc';ctx.lineWidth=5;ctx.beginPath();ctx.arc(s.x-Math.cos(a)*14,s.y-Math.sin(a)*14,s.r,a-1,a+1);ctx.stroke();break}
    case 'esp':ctx.fillStyle='#fff27a';ctx.beginPath();ctx.arc(s.x,s.y,5,0,TAU);ctx.fill();break;
    default:ctx.fillStyle='#d8ff6a';ctx.beginPath();ctx.arc(s.x,s.y,6,0,TAU);ctx.fill();ctx.fillStyle='#3d4a14';ctx.beginPath();ctx.arc(s.x+1.5,s.y+1.5,2.5,0,TAU);ctx.fill();
  }
}
const SHOTG={bolt:'p',spit:'spit',esp:'shock',ice:'cold',shard:'cold',lance:'cold',tb:'shock',wb:'fire',flask:'poison',bomb:'fire',cres:'warm',thorn:'mint'};
function drawGem(g){
  if(g.k==='heart'){const o=pic('heart',20,20,10,10,c=>{c.fillStyle='#ff7a9a';c.beginPath();c.moveTo(0,6);c.bezierCurveTo(-9,-1,-5,-9,0,-4);c.bezierCurveTo(5,-9,9,-1,0,6);c.fill()});ctx.drawImage(o.c,g.x-10,g.y-10,20,20);return}
  if(g.k==='gold'){const fi=Math.round(Math.abs(Math.cos(S.t*4+g.x*0.05))*4),o=pic('coin'+fi,14,14,7,7,c=>{c.fillStyle='#ffcf4a';c.beginPath();c.ellipse(0,0,fi+1.5,5.5,0,0,TAU);c.fill();c.fillStyle='#fff3b0';c.fillRect(-0.8,-3,1.6,6)});ctx.drawImage(o.c,g.x-7,g.y-7,14,14);return}
  if(g.k==='item'){const r=g.r!==undefined?g.r:itemOf(g.v).rar,col=g.c||(itemOf(g.v).cur?'#ff5d7a':RAR[r].c);ctx.fillStyle='#3a2a1a';rr(g.x-8,g.y-6,16,12,3);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();
    ctx.fillStyle=col;ctx.fillRect(g.x-2,g.y-3,4,5);return}
  const t=g.v>=20?2:g.v>=5?1:0,fi=Math.round((0.5+0.5*Math.sin(S.t*5+g.x*0.1))*3),s=[3.8,5,6.5][t];
  const o=pic('gem'+t+fi,20,20,10,10,c=>{c.fillStyle=['#a9ffcb','#d7b4ff','#ffc2d4'][t];
    c.beginPath();c.moveTo(0,-s*1.35);c.lineTo(s,0);c.lineTo(0,s*1.35);c.lineTo(-s,0);c.closePath();c.fill();
    c.fillStyle=`rgba(255,255,255,${0.25+0.2*fi})`;c.beginPath();c.moveTo(0,-s*1.35);c.lineTo(0,0);c.lineTo(-s,0);c.closePath();c.fill()});
  ctx.drawImage(o.c,g.x-10,g.y-10,20,20);
}
const pLight=p=>p.lr||(p.st?lightR(p):265);
/* the view being drawn: where it sits on the screen (CSS pixels) and its zoom */
let VX=0,VY=0,VW=1,VH=1,VZ=1;
const HOLE=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(0,0,0,1)');r.addColorStop(0.5,'rgba(0,0,0,0.8)');r.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return c})();
function drawFog(cx,cy){
  const fw=Math.max(1,Math.min(fog.width,Math.round(VW/FOG_DIV))),fh=Math.max(1,Math.min(fog.height,Math.round(VH/FOG_DIV))),k=fw/VW;
  fctx.setTransform(1,0,0,1,0,0);fctx.globalCompositeOperation='source-over';fctx.clearRect(0,0,fw,fh);
  fctx.fillStyle=`${fogTint()}${S.mode==='shop'?0.45:S.ev==='fog'?0.78:0.68})`;fctx.fillRect(0,0,fw,fh);
  fctx.globalCompositeOperation='destination-out';
  const hole=(x,y,r,a)=>{const X=((x-cx)*VZ+VW/2)*k,Y=((y-cy)*VZ+VH/2)*k,R=r*VZ*k;if(X<-R||Y<-R||X>fw+R||Y>fh+R||a<=0)return;
    fctx.globalAlpha=Math.min(1,a);fctx.drawImage(HOLE,X-R,Y-R,R*2,R*2);fctx.globalAlpha=1};
  for(const p of S.players)hole(p.x,p.y-10,p.down?110:pLight(p),1);
  for(const f of S.fx)if(f.k==='ring'||f.k==='burst'||f.k==='sky')hole(f.x,f.y,(f.r||60)*1.2,0.6*(1-f.t/f.life));
  if(tetherOn())for(const [a,b] of tetherPairs())for(let i=1;i<4;i++){const t=i/4;hole(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,110,0.7)}
  for(const e of S.foes)if(e.boss)hole(e.x,e.y-40,130,0.5);
  for(const q of S.pools)if(q.k!=='foe')hole(q.x,q.y,q.r*1.2,0.35);
  for(const o of S.objs){if(o.k==='shrine')hole(o.x,o.y-20,o.s<2?95:50,o.s<2?0.55:0.25);else if(o.k==='chest')hole(o.x,o.y,55,0.35);else if(o.k==='star')hole(o.x,o.y,o.r,0.45);else if(o.k==='vent'&&o.t>3.8)hole(o.x,o.y,o.r*1.3,0.5)}
  for(const q of S.pings)hole(q.x,q.y,60,0.5);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.drawImage(fog,0,0,fw,fh,VX,VY,VW,VH);
}
/* draw every view, then what sits over all of them */
function render(){
  const vs=viewList();
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  if(vs.length>1){ctx.fillStyle='#020605';ctx.fillRect(0,0,W,H)}
  for(const v of vs){
    let c=S.cams[v.key];if(!c){const t=viewTarget(v)||[S.cam.x,S.cam.y];c={x:t[0],y:t[1]}}
    VX=v.x;VY=v.y;VW=v.w;VH=v.h;VZ=v.z;
    ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.beginPath();ctx.rect(VX,VY,VW,VH);ctx.clip();
    drawView(v,c.x,c.y,vs.length>1);
    ctx.restore();
  }
  VX=0;VY=0;VW=W;VH=H;VZ=zoom;
  hudGlobal(vs);
}
function drawView(v,camx,camy,split){
  const sh=PF.set.shake?S.shake:0,vw=VW/VZ,vh=VH/VZ,cx=camx+(sh?rand(-sh,sh):0),cy=camy+(sh?rand(-sh,sh):0);
  const x0=cx-vw/2,y0=cy-vh/2,x1=cx+vw/2,y1=cy+vh/2;
  const vis=(x,y,m)=>x>x0-m&&x<x1+m&&y>y0-m&&y<y1+m;
  const world=()=>ctx.setTransform(DPR*VZ,0,0,DPR*VZ,DPR*(VX+VW/2-cx*VZ),DPR*(VY+VH/2-cy*VZ));
  world();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  const ar=S.mode==='title'?0:areaOf(S.wave);
  ctx.fillStyle=groundFor(ar);ctx.fillRect(x0-2,y0-2,vw+4,vh+4);
  shroomsVis.length=0;decor(x0,y0,x1,y1,ar);
  if(S.objs.length)drawObjs(vis);
  for(const q of S.pools)if(vis(q.x,q.y,q.r))drawPool(q);
  const fv=S.foes.filter(e=>vis(e.x,e.y,e.r*2)),mv=S.minions.filter(m=>vis(m.x,m.y,30));
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();
  if(GQ<2)for(const e of fv){const rx=e.r*0.85,y=e.y+e.r*0.95;ctx.moveTo(e.x+rx,y);ctx.ellipse(e.x,y,rx,e.r*0.3,0,0,TAU)}
  for(const p of S.players){ctx.moveTo(p.x+13,p.y+11);ctx.ellipse(p.x,p.y+11,13,4.5,0,0,TAU)}
  if(GQ<1)for(const m of mv){const r=(m.r||9)*0.9;ctx.moveTo(m.x+r,m.y+r);ctx.ellipse(m.x,m.y+r,r,r*0.35,0,0,TAU)}
  ctx.fill();
  const list=fv.concat(S.players,mv).sort((a,b)=>a.y-b.y);
  for(const o of list){
    if(o.mn){drawMinion(o);continue}
    if(o.slot===undefined){drawFoe(o);continue}
    ctx.save();
    if(o.down){ctx.globalAlpha=0.75;drawHero(ctx,o.x,o.y+4,o.cls,o.slot,o.face,0,1,true)}
    else{if(o.inv>0&&((S.t*18)|0)%2)ctx.globalAlpha=0.55;drawHero(ctx,o.x,o.y,o.cls,o.slot,o.face,o.walk,1,false)}
    ctx.restore();
    if(!o.down&&(o.shield>0||o.sh>0)){ctx.strokeStyle='rgba(200,230,255,0.55)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(o.x,o.y-8,20,0,TAU);ctx.stroke()}
  }
  drawFog(cx,cy);
  world();
  ctx.globalCompositeOperation='lighter';
  for(const p of S.players){const r=p.down?50:110;ctx.globalAlpha=0.3;ctx.drawImage(G.warm,p.x-r,p.y-12-r,r*2,r*2);
    if(!p.down){const b=Math.sin(p.walk*11)*1.4;ctx.globalAlpha=0.9;
      if(p.cls===1)ctx.drawImage(G.white,p.x+p.face*11-12,p.y-32+b-12,24,24);
      if(p.cls===3)ctx.drawImage(G.ember,p.x+p.face*17.5-16,p.y-16+b-16,32,32);
      if(p.cls===4)ctx.drawImage(G.mint,p.x+p.face*10.3-14,p.y-28.5+b-14,28,28);
      if(p.cls===5)ctx.drawImage(G.cold,p.x+p.face*12-12,p.y-29+b-12,24,24);
      if(p.cls===6)ctx.drawImage(G.shock,p.x+p.face*11-12,p.y-28+b-12,24,24);
      if(p.cls===10)ctx.drawImage(G.white,p.x-p.face*1-10,p.y-26+b-10,20,20);
      if(p.cls===11)ctx.drawImage(G.gold,p.x+p.face*13-12,p.y-4+b-12,24,24)}}
  for(const p of S.players){if(p.down)continue;const au=p.au!==undefined?p.au:(tl(p,'searing')?1:0)|(tl(p,'staticfield')?2:0)|(tl(p,'miasma')?4:0);if(!au)continue;
    const R=110*(p.ar||(p.st?p.st.area:1))*1.15;ctx.globalAlpha=0.42+0.1*Math.sin(S.t*5);
    if(au&1)ctx.drawImage(G.ember,p.x-R,p.y-2-R*0.65,R*2,R*1.3);if(au&2)ctx.drawImage(G.shock,p.x-R,p.y-2-R*0.65,R*2,R*1.3);if(au&4)ctx.drawImage(G.poison,p.x-R,p.y-2-R*0.65,R*2,R*1.3)}
  ctx.globalAlpha=0.45;for(const m of S.minions){if(!vis(m.x,m.y,30))continue;const s=m.t==='wisp'||m.t==='blight'||m.t==='drake'?40:22;ctx.drawImage(m.t==='wisp'||m.t==='drake'?G.fire:m.t==='fmoth'||m.t==='rime'?G.cold:m.t==='blight'?G.poison:G['p'+(m.o|0)],m.x-s/2,m.y-14-s/2+ (m.t==='wisp'||m.t==='blight'?0:8),s,s)}
  ctx.globalAlpha=0.55;for(const [x,y] of shroomsVis)ctx.drawImage(G.mint,x-12,y-12,24,24);
  if(S.objs.length)drawObjGlow(vis);
  for(const e of S.foes)if((GQ<1||e.elite||e.boss)&&vis(e.x,e.y,e.r*3))foeLight(e);
  ctx.globalAlpha=1;
  if(tetherOn())drawTether();
  drawArcs();
  for(const g of S.gems){if(!vis(g.x,g.y,20))continue;
    if(g.k==='gold'){ctx.drawImage(G.gold,g.x-11,g.y-11,22,22);continue}
    if(g.k==='item'){const col=itemGlow(g);ctx.drawImage(col,g.x-22,g.y-22,44,44);ctx.globalAlpha=0.35;ctx.drawImage(col,g.x-8,g.y-70,16,70);ctx.globalAlpha=1;continue}
    if(GQ>0&&g.k==='xp'&&g.v<5)continue;
    const s=g.k==='heart'?30:g.v>=20?34:g.v>=5?26:18;
    ctx.drawImage(g.k==='heart'||g.v>=20?G.pink:g.v>=5?G.violet:G.mint,g.x-s/2,g.y-s/2,s,s)}
  for(const s of S.shots){if(!vis(s.x,s.y,30))continue;const k=SHOTG[s.k];if(!k)continue;const gl=k==='p'?G['p'+(s.c>=0?s.c:0)]:G[k],z=s.k==='spit'||s.k==='bomb'?32:s.k==='thorn'?18:24;ctx.drawImage(gl,s.x-z/2,s.y-z/2,z,z)}
  orbits(true);
  for(const e of fv)if(GQ<1||e.elite||e.boss)eyes(e,true);
  for(const f of S.fx)drawFx(f);
  for(const q of S.parts){ctx.globalAlpha=Math.max(0,1-q.t/q.life);ctx.fillStyle=q.c;ctx.fillRect(q.x-q.s/2,q.y-q.s/2,q.s,q.s)}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  for(const g of S.gems)if(vis(g.x,g.y,12))drawGem(g);
  ctx.lineCap='round';
  for(const s of S.shots)if(vis(s.x,s.y,20))drawShot(s);
  orbits(false);blades();
  eyeDots(fv);
  if(S.pings.length)drawPings(vis);
  for(const e of fv){
    if(e.elite){const w=Math.max(30,e.r*2),f=e.hf!==undefined?e.hf:Math.max(0,e.hp/e.max);ctx.fillStyle='rgba(0,0,0,0.6)';ctx.fillRect(e.x-w/2,e.y-e.r*1.6,w,4);ctx.fillStyle=e.tr&&e.tr.length?ETR[e.tr[0]].c:'#c58bff';ctx.fillRect(e.x-w/2,e.y-e.r*1.6,w*f,4)}}
  for(const p of S.players)if(p.down&&S.players.length>1){
    ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.beginPath();ctx.arc(p.x,p.y,26,0,TAU);ctx.stroke();
    if(p.rev>0){ctx.strokeStyle='#fff6dc';ctx.beginPath();ctx.arc(p.x,p.y,26,-Math.PI/2,-Math.PI/2+TAU*Math.min(1,p.rev/2.5));ctx.stroke()}}
  hudView(v,cx,cy,vis,split);
}
const IGL={};
function itemGlow(g){const col=g.c||(itemOf(g.v).cur?'#ff5d7a':itemOf(g.v).set?SETS[itemOf(g.v).set].c:RAR[itemOf(g.v).rar].c);if(!IGL[col]){const m=/^#(..)(..)(..)$/.exec(col);IGL[col]=glow(`rgba(${parseInt(m[1],16)},${parseInt(m[2],16)},${parseInt(m[3],16)},0.9)`)}return IGL[col]}
function hudView(v,cx,cy,vis,split){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  const sx=x=>(x-cx)*VZ+VX+VW/2,sy=y=>(y-cy)*VZ+VY+VH/2;
  ctx.textAlign='center';ctx.textBaseline='alphabetic';
  for(let ti=GQ?Math.max(0,S.texts.length-(GQ>1?20:35)):0;ti<S.texts.length;ti++){const t=S.texts[ti];ctx.globalAlpha=clamp((0.7-t.t)*4,0,1);const big=typeof t.v==='string'||t.c===-4;
    const o=txtPic(String(t.v),big?FONT15:FONT13,t.c>=0&&t.c<4?PCOL[t.c].light:TXC[t.c]||'#f2fbff'),X=sx(t.x),Y=sy(t.y)-t.t*40;
    if(X<VX-o.w||X>VX+VW+o.w||Y<VY-30||Y>VY+VH+30)continue;ctx.drawImage(o.c,X-o.w/2,Y-17,o.w,o.h)}
  ctx.globalAlpha=1;
  if(S.mode==='title')return;
  ctx.font=`700 11px ${FONT}`;
  for(const e of S.foes){if(!e.elite||!e.nm||!vis(e.x,e.y,e.r))continue;const y=sy(e.y-e.r*1.6)-6;
    ctx.font=`800 12px ${FONT}`;txt(e.nm,sx(e.x),y-12,'#f3e6ff');ctx.font=`700 10px ${FONT}`;txt((e.tr||[]).map(t=>ETR[t].n).join(', '),sx(e.x),y,'#c9b8e0')}
  if(S.players.length>1)for(const p of S.players){if(!vis(p.x,p.y,60))continue;ctx.font=`800 13px ${FONT}`;txt(p.down?(S.rm===2?`P${p.slot+1} fallen`:`P${p.slot+1} down`):`P${p.slot+1}`,sx(p.x),sy(p.y-44),PCOL[p.slot].main)}
  if(S.pings.length||S.players.some(p=>p.pw))pingLabels(sx,sy,vis);
  if(v.key!=='all'&&!v.ov||S.foes.some(e=>e.boss))edgeMarks(v,cx,cy,sx,sy,split);
  if(split){
    if(v.p){const I=panelInfo(v.p,VH<420);drawPanel(v.p,I,VX+12,VY+VH-12-I.ph,Math.min(240,VW-24))}
    else{ctx.font=`700 18px ${DISP}`;ctx.textAlign='left';txt('The whole team',VX+14,VY+VH-16,'#c9d6cc')}
  }
}
/* arrows on the edge of a view toward heroes and bosses out of sight, with how far away they are */
function edgeMarks(v,cx,cy,sx,sy,split){
  const mx=VX+VW/2,my=VY+VH/2,l=VX+30,r=VX+VW-30,t=VY+(VY<20?96:30),b=VY+VH-(v.p&&VH>300?(VW<520||split?130:110):30),list=[];
  if(v.key!=='all'&&!v.ov)for(const q of S.players)if(q!==v.p)list.push([q.x,q.y-10,PCOL[q.slot].main,q.down?`P${q.slot+1} down`:`P${q.slot+1}`,q.down]);
  for(const e of S.foes)if(e.boss&&!e.dead)list.push([e.x,e.y,'#ff8fb0','Boss',0]);
  for(const [x,y,col,lab,pulse] of list){
    const X=sx(x),Y=sy(y);if(X>VX+4&&X<VX+VW-4&&Y>VY+4&&Y<VY+VH-4)continue;
    const dx=X-mx,dy=Y-my;let k=Infinity;if(dx>0)k=Math.min(k,(r-mx)/dx);if(dx<0)k=Math.min(k,(l-mx)/dx);if(dy>0)k=Math.min(k,(b-my)/dy);if(dy<0)k=Math.min(k,(t-my)/dy);
    if(!isFinite(k)||k<0)continue;const px=mx+dx*k,py=my+dy*k,a=Math.atan2(dy,dx);
    ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.globalAlpha=pulse?0.55+0.45*Math.sin(S.t*8):0.92;
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(15,0);ctx.lineTo(-6,-10);ctx.lineTo(-6,10);ctx.closePath();ctx.fill();ctx.strokeStyle='rgba(0,0,0,0.65)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    ctx.globalAlpha=1;ctx.font=`800 12px ${FONT}`;ctx.textAlign='center';txt(`${lab} ${Math.round(Math.hypot(x-cx,y-cy)/40)}m`,px-Math.cos(a)*24,py-Math.sin(a)*22+4,col);
  }
}
/* one hero's panel: name, health, weapons, summons and relic */
function panelInfo(p,cmp){
  const sumL=cmp?[]:sumList(p),rel=!cmp&&p.relic&&!p.relic.h&&p.relic.id,ids=Object.keys(p.w).filter(id=>!WEAP[id].sum||id==='turret');if(S.team.tether)ids.push('tether');
  const noW=!ids.length&&sumL.length;return {cmp,sumL,rel,ids,noW,ph:cmp?42:72+(sumL.length&&!noW?22:0)+(rel?14:0)};
}
function drawPanel(p,I,x,y,pw){
  const {cmp,sumL,rel,ids,noW,ph}=I,C=PCOL[p.slot],bw=pw-20,n=S.players.length;
    ctx.fillStyle='rgba(5,14,11,0.84)';rr(x,y,pw,ph,12);ctx.fill();ctx.strokeStyle=C.dark;ctx.lineWidth=1.5;ctx.stroke();
    ctx.font=`800 13px ${FONT}`;ctx.textAlign='left';ctx.fillStyle=C.main;ctx.fillText(`P${p.slot+1} ${CLASSES[p.cls].name}${p.bot?' (AI)':p.lost?' (away)':''}`,x+10,y+19);
    ctx.textAlign='right';ctx.fillStyle='#eef3e6';ctx.fillText(p.down?'Down':`${Math.ceil(p.hp)} / ${p.max}`,x+pw-10,y+19);
    ctx.fillStyle='rgba(255,255,255,0.1)';rr(x+10,y+26,bw,9,4.5);ctx.fill();
    const f=p.hp/p.max;if(f>0){ctx.fillStyle=f<0.3&&((S.t*4)|0)%2?'#ff4d6a':C.main;rr(x+10,y+26,Math.max(9,bw*f),9,4.5);ctx.fill()}
    const shv=p.shield||p.sh||0;if(shv>0){ctx.fillStyle='rgba(200,230,255,0.7)';rr(x+10,y+26,Math.max(6,bw*Math.min(1,shv/p.max)),4,2);ctx.fill()}
    if(cmp)return;
    if(p.down){ctx.textAlign='left';ctx.fillStyle='#eef3e6';ctx.fillText(n>1?'Stand beside them to revive':'Fallen',x+10,y+58);return}
    const cw=Math.min(44,(bw-(ids.length-1)*4)/Math.max(4,ids.length));
    ctx.textAlign='center';ctx.font=`700 12px ${FONT}`;
    ids.forEach((id,j)=>{const qx=x+10+j*(cw+4),qy=y+42,w=p.w[id],ev=w&&w.evo,lv=id==='tether'?S.team.tether:w.lv;
      ctx.fillStyle=ev?'rgba(125,255,216,0.18)':id==='tether'?'rgba(194,241,255,0.14)':'rgba(255,255,255,0.08)';rr(qx,qy,cw,20,6);ctx.fill();
      ctx.fillStyle=ev?'#9dffe0':'#eef3e6';ctx.fillText((cw>=38?WEAP[id].ab+' ':WEAP[id].ab[0])+lv,qx+cw/2,qy+15)});
    if(sumL.length){ctx.font=`700 11px ${FONT}`;const sw=(bw-(sumL.length-1)*4)/sumL.length;
      sumL.forEach(([k,c,cap],j)=>{const qx=x+10+j*(sw+4),qy=y+(noW?42:66);ctx.fillStyle='rgba(125,255,176,0.14)';rr(qx,qy,sw,18,6);ctx.fill();
        ctx.fillStyle='#bdf7c8';ctx.fillText(sw>=56?`${WEAP[SUMW[k]].ab} ${c}/${cap}`:`${c}/${cap}`,qx+sw/2,qy+13)})}
    if(rel){ctx.textAlign='left';ctx.font=`700 11px ${FONT}`;ctx.fillStyle='#ffe7b0';ctx.fillText(`${RELIC[p.relic.id].name}: ${p.relic.k} / ${RELIC[p.relic.id].kills} kills to hatch`,x+10,y+ph-7)}
}
function hudGlobal(vs){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  if(vs.length>1){ctx.strokeStyle='rgba(125,255,190,0.16)';ctx.lineWidth=1;for(const v of vs)ctx.strokeRect(v.x+0.5,v.y+0.5,v.w-1,v.h-1)}
  if(S.mode==='title')return;
  const m=12;ctx.textBaseline='alphabetic';
  ctx.fillStyle='rgba(0,0,0,0.5)';rr(m,m,W-2*m,10,5);ctx.fill();
  const xf=clamp(S.xp/S.next,0,1);if(xf>0){ctx.fillStyle='#7dffb0';rr(m,m,Math.max(10,(W-2*m)*xf),10,5);ctx.fill()}
  ctx.font=`800 14px ${FONT}`;ctx.textAlign='left';txt(`Level ${S.lv}`,m,44,'#eef3e6');
  ctx.fillStyle='#ffcf4a';ctx.beginPath();ctx.arc(m+6,58,5,0,TAU);ctx.fill();txt(`${Math.floor(S.online==='guest'?PF.gold:PF.gold).toLocaleString()}`,m+16,63,'#ffe7a0');
  ctx.textAlign='right';txt(`${S.kills.toLocaleString()} slain`,W-m,44,'#eef3e6');
  ctx.font=`700 12px ${FONT}`;let ry=62;if(S.rm){txt(RMODE[S.rm].name,W-m,ry,'#ffb347');ry+=16}if(S.rew>1.001){txt(`Rewards +${pct(S.rew-1)}`,W-m,ry,'#ffb0c0');ry+=16}
  if(S.bell){txt(`${S.bell} bell${S.bell>1?'s':''} ringing: +${pct(BELL.rate*S.bell)} foes`,W-m,ry,'#d6a8ff');ry+=16}
  if(S.dread>=0.05){txt(`Dread: foes +${pct(dreadHp(S.dread)-1)} health, +${pct(dreadDmg(S.dread)-1)} damage`,W-m,ry,'#ff9a8a');ry+=16}
  ctx.textAlign='center';ctx.font=`700 30px ${DISP}`;
  const bosses=S.foes.filter(e=>e.boss);
  if(S.mode!=='shop'&&S.wave>0){txt(`Wave ${S.wave}`,W/2,52,'#f6efdc');
    ctx.font=`600 13px ${FONT}`;const left=S.rm===1?0:WAVE_T-S.wt;txt(left>0?`${fmt(left)} left${shopWave(S.wave)?', then the shop':''}`:bosses.length?`Defeat the boss${S.rm===1&&shopWave(S.wave)?', then the shop':''}`:'Clearing',W/2,70,'#a9bfb3')}
  const ty=S.mode!=='shop'&&S.wave>0?hudTop(90):88;
  bosses.slice(0,3).forEach((b,i)=>{const bw=Math.min(440,W-40),bx=(W-bw)/2,y=ty+6+i*30;ctx.font=`700 16px ${DISP}`;txt(BOSSES[b.bv|0].name,W/2,y,'#ffd9e6');
    ctx.fillStyle='rgba(0,0,0,0.6)';rr(bx,y+6,bw,10,5);ctx.fill();const f=b.hf!==undefined?b.hf:b.hp/b.max;ctx.fillStyle='#d9628f';rr(bx,y+6,Math.max(10,bw*clamp(f,0,1)),10,5);ctx.fill()});
  let ptop=vs.length===1?H:H/2+40;
  if(vs.length===1){
    const n=S.players.length,cols=n<=2?n:Math.min(n,W<700?2:4),pw=Math.min(240,(W-(cols+1)*m)/cols),rows=Math.ceil(n/cols),cmp=n>2&&H<560;
    S.players.forEach((p,i)=>{const I=panelInfo(p,cmp),col=i%cols,row=Math.floor(i/cols),py=H-m-(rows-row)*(I.ph+6)+6;ptop=Math.min(ptop,py);
      drawPanel(p,I,n<=2?(i===0?m:W-m-pw):m+col*(pw+m)+(W-(cols*(pw+m)+m))/2,py,pw)});
  }else{let by=ry+20;for(const p of S.players)if(p.bot){const I=panelInfo(p,true);drawPanel(p,I,W-m-200,by,200);by+=I.ph+6}}
  {const nb=Math.min(3,S.foes.filter(e=>e.boss).length);TOASTS.forEach((t,i)=>{ctx.globalAlpha=clamp(Math.min(t.t*4,(4-t.t)/0.8),0,1);ctx.textAlign='center';ctx.font=`800 15px ${FONT}`;txt(t.txt,W/2,ty+10+nb*30+i*22,t.c)});ctx.globalAlpha=1}
  {const tb=ty+16+Math.min(3,bosses.length)*30+TOASTS.length*22;drawTip(ptop,vs.length>1?tb:0,tb)}
  if(S.banner){const t=S.banner.t,a=t<0.3?t/0.3:t>2.5?(3-t)/0.5:1;ctx.globalAlpha=clamp(a,0,1);ctx.textAlign='center';
    ctx.font=`700 ${W<520?20:28}px ${DISP}`;txt(S.banner.txt,W/2,Math.max(150,H*0.28),'#f6efdc');ctx.globalAlpha=1}
  for(const id in touch){const t=touch[id];ctx.strokeStyle='rgba(255,255,255,0.3)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.ox,t.oy,48,0,TAU);ctx.stroke();
    ctx.fillStyle=PCOL[t.slot].main;ctx.globalAlpha=0.6;ctx.beginPath();ctx.arc(t.ox+t.mx*48,t.oy+t.my*48,20,0,TAU);ctx.fill();ctx.globalAlpha=1}
}
/* a summoner's live counts: [type, how many, cap] */
function sumList(p){
  if(p.ms)return p.ms;
  const out=[];for(const k of SUMS)if(p.w[SUMW[k]])out.push([k,p.mc[k]||0,capOf(p,k)]);return out;
}

/* ===== 10-music.js ===== */
/* ---------- music: heavy tracks written for Lanternfall, played live by a small synth ----------
   Distorted power-chord guitars, bass, drums and a lead, all made with Web Audio, so nothing is
   downloaded and nothing needs a licence. Each mode has its own track: a slow doom riff on the title,
   a galloping thrash riff in waves (harder from wave 10), a blast-beat track while a boss lives,
   and a quiet clean arpeggio in the shop. */
const mtf=n=>440*Math.pow(2,(n-69)/12);
const DRUMS={
  gallop:{k:'x.x...x.x.x...x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},
  thrash:{k:'x.x.x.x.x.x.x.x.',s:'....x.......x...',h:'x.x.x.x.x.x.x.x.'},
  double:{k:'xxxxxxxxxxxxxxxx',s:'....x.......x...',h:'x...x...x...x...'},
  half:{k:'x.....x.x.......',s:'........x.......',h:'x...x...x...x...'},
  blast:{k:'x.x.x.x.x.x.x.x.',s:'.x.x.x.x.x.x.x.x',h:'x.x.x.x.x.x.x.x.'},
  doom:{k:'x.......x.x.....',s:'........x.......',h:'x.......x.......'},
  soft:{k:'x.......x.......',s:'................',h:'..x...x...x...x.'}};
/* guitar bars, 16 steps each: x a muted chug, 0-9 and a-f a power chord that many semitones up, - holds, . rests */
const SONGS={
  battle:{bpm:152,root:40,arr:['A','A','B','B','A','D','C','C'],sec:{
    A:{d:['gallop','thrash'],g:['x.xxx.xxx.xx5-3-','x.xxx.xxx.xx1---','x.xxx.xxx.xx5-7-','8---7---5---3-1-']},
    B:{d:['thrash','thrash'],g:['0-.0-.0-1-.0-.3-','0-.0-.0-1-.5-.3-','0-.0-.0-1-.0-.3-','a---8---7---5-6-']},
    C:{d:['half','half'],g:['0---..x.x...1---','..x.x...0---..xx','0---..x.x...3---','x.x.x.x.1-1-1-1-']},
    D:{d:['thrash','double'],g:['x.xx3.33x.xx5.55','x.xx6.66x.xx7.77','x.xx3.33x.xx5.55','8-8-7-7-6-6-5---']}}},
  boss:{bpm:176,root:40,arr:['A','A','B','A','B','B'],sec:{
    A:{d:['blast','blast'],g:['xxxx1-xxxx0-xx6-','xxxx1-xxxx3-xx6-','xxxx1-xxxx0-xx6-','7-6-5-4-3-2-1-0-']},
    B:{d:['double','double'],g:['0--0--0-1--1--1-','0--0--0-6--6--6-','0--0--0-1--1--1-','3-3-3-3-1-1-1-1-'],
      l:[[0,76,6],[6,75,2],[8,76,8],[16,79,6],[22,77,2],[24,76,4],[28,75,4],[32,76,6],[38,75,2],[40,76,8],[48,72,4],[52,71,4],[56,70,4],[60,71,4]]}}},
  title:{bpm:76,root:38,arr:['A','L','B','L'],sec:{
    A:{d:['doom','doom'],g:['0-------------3-','1---------------','0-------------5-','3-------1-------']},
    L:{d:['doom','doom'],g:['0-------------3-','1---------------','0-------------5-','3-------1-------'],
      l:[[0,62,8],[8,65,8],[16,64,12],[28,62,4],[32,62,8],[40,69,8],[48,67,8],[56,65,4],[60,64,4]]},
    B:{d:['half','half'],g:['0---0---0---1---','0---0---3---1---','0---0---0---1---','5-------3-------']}}},
  shop:{bpm:92,clean:1,arr:['A'],sec:{A:{d:['soft','soft'],ch:[[52,55,59],[48,52,55],[45,48,52],[47,51,54]]}}}};
const ARP=[0,1,2,3,2,1,0,1,0,1,2,3,2,1,2,1];
let MU=null;const MUS={song:null,pos:0,next:0,sw:0,last:60,lvl:-1};
function distCurve(k){const n=2048,c=new Float32Array(n);for(let i=0;i<n;i++){const x=i/(n-1)*2-1;c[i]=(1+k)*x/(1+k*Math.abs(x))}return c}
/* the mixing desk; ac can be an offline context when testing */
function musBuild(ac,dest){
  const g=ac.createGain();g.gain.value=0;g.connect(dest||ac.destination);
  const gIn=ac.createGain(),hp=ac.createBiquadFilter(),ws=ac.createWaveShaper(),mid=ac.createBiquadFilter(),cab=ac.createBiquadFilter(),gOut=ac.createGain();
  hp.type='highpass';hp.frequency.value=85;ws.curve=distCurve(30);ws.oversample='2x';mid.type='peaking';mid.frequency.value=800;mid.Q.value=0.9;mid.gain.value=-6;
  cab.type='lowpass';cab.frequency.value=4300;cab.Q.value=0.6;gOut.gain.value=0.11;
  gIn.connect(hp).connect(ws).connect(mid).connect(cab).connect(gOut);
  /* a short delay on one side doubles the guitar across the stereo field */
  const L=ac.createStereoPanner(),R=ac.createStereoPanner(),dl=ac.createDelay(0.05);L.pan.value=-0.55;R.pan.value=0.55;dl.delayTime.value=0.016;
  gOut.connect(L).connect(g);gOut.connect(dl).connect(R).connect(g);
  const bIn=ac.createGain(),blp=ac.createBiquadFilter();blp.type='lowpass';blp.frequency.value=900;bIn.gain.value=0.3;bIn.connect(blp).connect(g);
  const dIn=ac.createGain(),cmp=ac.createDynamicsCompressor();dIn.gain.value=0.55;cmp.threshold.value=-14;cmp.ratio.value=4;dIn.connect(cmp).connect(g);
  const lIn=ac.createGain(),lws=ac.createWaveShaper(),llp=ac.createBiquadFilter(),lOut=ac.createGain(),ld=ac.createDelay(1),lfb=ac.createGain();
  lws.curve=distCurve(6);llp.type='lowpass';llp.frequency.value=3200;lOut.gain.value=0.07;ld.delayTime.value=0.34;lfb.gain.value=0.28;
  lIn.connect(lws).connect(llp).connect(lOut).connect(g);lOut.connect(ld).connect(lfb).connect(ld);lfb.connect(g);
  const cIn=ac.createGain(),clp=ac.createBiquadFilter(),cd=ac.createDelay(1),cfb=ac.createGain();clp.type='lowpass';clp.frequency.value=2600;cIn.gain.value=0.16;
  cd.delayTime.value=0.49;cfb.gain.value=0.3;cIn.connect(clp).connect(g);clp.connect(cd).connect(cfb).connect(cd);cfb.connect(g);
  const nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
  return {ac,g,gIn,bIn,dIn,lIn,cIn,nb};
}
function mNoise(M,t,dur,type,f,q,v,dest){const A=M.ac,s=A.createBufferSource(),fl=A.createBiquadFilter(),e=A.createGain();s.buffer=M.nb;fl.type=type;fl.frequency.value=f;fl.Q.value=q;
  e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(0.001,t+dur);s.connect(fl).connect(e).connect(dest||M.dIn);s.start(t,Math.random()*0.5);s.stop(t+dur+0.02)}
function mKick(M,t,v){const A=M.ac,o=A.createOscillator(),e=A.createGain();o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(44,t+0.11);
  e.gain.setValueAtTime(v,t);e.gain.exponentialRampToValueAtTime(0.001,t+0.3);o.connect(e).connect(M.dIn);o.start(t);o.stop(t+0.32);mNoise(M,t,0.015,'highpass',2500,0.7,v*0.3)}
function mSnare(M,t,v){const A=M.ac,o=A.createOscillator(),e=A.createGain();o.type='triangle';o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(150,t+0.08);
  e.gain.setValueAtTime(v*0.6,t);e.gain.exponentialRampToValueAtTime(0.001,t+0.1);o.connect(e).connect(M.dIn);o.start(t);o.stop(t+0.12);mNoise(M,t,0.19,'bandpass',1900,0.6,v)}
function mGtr(M,t,note,dur,mute,v){
  const A=M.ac,f=mtf(note),lp=A.createBiquadFilter(),e=A.createGain();lp.type='lowpass';lp.frequency.value=mute?620:3400;lp.Q.value=mute?2.2:0.5;
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+0.004);
  if(mute)e.gain.setTargetAtTime(0,t+0.025,0.045);else{e.gain.setTargetAtTime(v*0.72,t+0.04,0.25);e.gain.setTargetAtTime(0,t+Math.max(0.03,dur-0.03),0.025)}
  lp.connect(e).connect(M.gIn);
  const end=t+(mute?0.25:dur+0.15);
  for(const iv of mute?[0,7]:[0,7,12])for(const dt of [-7,7]){const o=A.createOscillator();o.type='sawtooth';o.frequency.value=f*Math.pow(2,iv/12);o.detune.value=dt;o.connect(lp);o.start(t);o.stop(end)}
}
function mBass(M,t,note,dur,v){const A=M.ac,o=A.createOscillator(),e=A.createGain();o.type='sawtooth';o.frequency.value=mtf(note);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+0.006);e.gain.setTargetAtTime(0,t+Math.max(0.03,dur-0.02),0.03);o.connect(e).connect(M.bIn);o.start(t);o.stop(t+dur+0.2)}
function mLead(M,t,note,dur,v){
  const A=M.ac,f=mtf(note),o=A.createOscillator(),o2=A.createOscillator(),e=A.createGain(),lfo=A.createOscillator(),lg=A.createGain();
  o.type='sawtooth';o2.type='square';o.frequency.value=f;o2.frequency.value=f*1.004;lfo.frequency.value=5.6;
  lg.gain.setValueAtTime(0,t);lg.gain.linearRampToValueAtTime(f*0.011,t+Math.min(0.35,dur));lfo.connect(lg);lg.connect(o.frequency);lg.connect(o2.frequency);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+0.03);e.gain.setTargetAtTime(0,t+Math.max(0.05,dur-0.06),0.06);
  o.connect(e);o2.connect(e);e.connect(M.lIn);for(const x of [o,o2,lfo]){x.start(t);x.stop(t+dur+0.4)}
}
function mPluck(M,t,note,v){const A=M.ac,o=A.createOscillator(),o2=A.createOscillator(),e=A.createGain();o.type='triangle';o2.type='sine';o.frequency.value=mtf(note);o2.frequency.value=mtf(note+12);
  e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+0.005);e.gain.exponentialRampToValueAtTime(0.001,t+0.9);o.connect(e);o2.connect(e);e.connect(M.cIn);o.start(t);o2.start(t);o.stop(t+1);o2.stop(t+1)}
/* one sixteenth note of a song */
function musStep(M,SG,pos,t,sd,hard){
  const per=64,sec=SG.sec[SG.arr[Math.floor(pos/per)%SG.arr.length]],w=pos%per,bar=w>>4,st=w&15,D=DRUMS[sec.d[hard?1:0]];
  if(D.k[st]==='x')mKick(M,t,0.9);if(D.s[st]==='x')mSnare(M,t,0.75);
  if(D.h[st]==='x')mNoise(M,t,0.045,'highpass',7500,0.7,0.16);
  if(st===0&&bar===0)mNoise(M,t,1.3,'highpass',4500,0.5,0.28);
  if(SG.clean){const ch=sec.ch[bar],k=ARP[st];mPluck(M,t,k===3?ch[0]+12:ch[k],0.5);if(st===0||st===8)mBass(M,t,ch[0]-12,sd*7.5,0.6);
    if(st===0&&bar===3)mGtr(M,t,ch[0]-12,sd*15,false,0.18)}
  else{const row=sec.g[bar],ch=row[st];
    if(ch==='x'){mGtr(M,t,SG.root,sd,true,0.5);mBass(M,t,SG.root-12,sd*0.9,0.7)}
    else if(ch!=='.'&&ch!=='-'){const off=parseInt(ch,16);let n=1;while(st+n<16&&row[st+n]==='-')n++;mGtr(M,t,SG.root+off,sd*n,false,0.55);mBass(M,t,SG.root-12+off,sd*n,0.7)}}
  if(sec.l)for(const [s0,note,len] of sec.l)if(s0===w)mLead(M,t,note,len*sd,0.5);
}
function musWant(){
  if(!S||S.mode==='title'||S.mode==='over')return 'title';
  if(S.mode==='shop')return 'shop';
  if(S.mode==='level'||S.mode==='pause')return MUS.song||'battle';
  return S.foes.some(e=>e.boss&&!e.dead)?'boss':'battle';
}
const musLevel=()=>muted||document.hidden||!(PF.set.mus>0)?0:PF.set.mus/100*0.42*(S&&S.mode==='pause'?0.35:1);
function musVol(){if(!MU)return;const v=musLevel();if(Math.abs(v-MUS.lvl)>0.001){MUS.lvl=v;MU.g.gain.setTargetAtTime(v,MU.ac.currentTime,0.15)}}
/* called every frame: schedules a little ahead, switches tracks with a short fade */
function musTick(){
  if(!AC||AC.state!=='running')return;
  if(!MU){if(!(PF.set.mus>0)||muted)return;try{MU=musBuild(AC)}catch(e){return}}
  const now=AC.currentTime,want=musWant();
  if(want!==MUS.song){
    if(MUS.song&&!MUS.sw){MUS.sw=now+0.35;MU.g.gain.setTargetAtTime(0,now,0.08);MUS.lvl=-1}
    if(!MUS.song||now>=MUS.sw){MUS.song=want;MUS.sw=0;MUS.pos=0;MUS.next=now+0.06;MUS.lvl=-1}else return;
  }
  musVol();
  if(MUS.lvl<=0)return;
  const SG=SONGS[MUS.song],sd=60/SG.bpm/4,hard=MUS.song==='battle'&&S&&S.wave>=10;
  if(MUS.next<now-0.25)MUS.next=now+0.05;
  while(MUS.next<now+0.16){try{musStep(MU,SG,MUS.pos,MUS.next,sd,hard)}catch(e){}MUS.pos++;MUS.next+=sd}
}
function toggleMusic(){
  if(PF.set.mus>0){MUS.last=PF.set.mus;PF.set.mus=0}else PF.set.mus=MUS.last||60;
  pfSave();audioOn();musVol();musBtn();if(UI.metaOpen&&UI.meta==='settings')renderMeta();if(S&&S.mode==='shop'&&UI.tab==='settings')renderShop();
}
function musBtn(){const b=$('#bMus');if(!b)return;b.textContent=PF.set.mus>0?'Music on':'Music off';b.setAttribute('aria-pressed',String(PF.set.mus>0))}

/* ===== 10-passive-ui.js ===== */
/* ---------- passive tree screen: on the title screen and in the shop ----------
   Drag to move around, scroll or use the buttons to zoom. Click a lit node to take it, and a taken
   node to give it back (when nothing further out depends on it). */
let PTD=null;
function ptDefault(){
  if(S&&S.mode==='shop'){const p=S.players.find(q=>q.slot===UI.who);if(p)return p.cls}
  if(NET&&NET.role==='guest')return NET.myC;
  const s=L.slots.find(x=>x.j&&!x.bot);return s?s.c:L.slots[0].c;
}
function ptState(c){const [lv,xp,need]=heroLv(PF.hx[c]),str=PF.pt[c]||'',spent=ptList(str).length;return {lv,xp,need,str,spent,left:Math.max(0,lv-1-spent)}}
const PT_FULL=[-800,-800,1600,1600];
function ptHTML(){
  if(UI.ptc===undefined)UI.ptc=ptDefault();
  const c=UI.ptc,C=CLASSES[c],{lv,xp,need,str,spent,left}=ptState(c),vb=UI.pv||PT_FULL;
  const on=i=>i===PT.root[c]||ptHas(str,i);
  let ed='';
  for(const [a,b] of PT.e){const A=PT.n[a].pos,B=PT.n[b].pos,st=on(a)&&on(b)?'on':(on(a)&&ptNext(c,str,b))||(on(b)&&ptNext(c,str,a))?'nx':'';
    ed+=`<line x1="${A[0]}" y1="${A[1]}" x2="${B[0]}" y2="${B[1]}"${st?` class="${st}"`:''}/>`}
  let nd='';
  for(const n of PT.n){const i=n.i,mine=n.cls===undefined||n.cls===c;
    const st=on(i)?'on':ptNext(c,str,i)?(left>0?'nx':'nx0'):mine?'':'lock';
    const R={s:12,c:14,n:19,k:25,r:21}[n.k]+(i===PT.ctr?5:0),lab=n.k==='r'?CLASSES[n.cls].name:n.k!=='s'?n.name:'';
    nd+=`<g class="pn k-${n.k}${st?' '+st:''}${n.k==='r'&&n.cls===c?' me':''}" data-pt="${i}" transform="translate(${n.pos[0]} ${n.pos[1]})"><circle r="${R}"/>${n.k==='k'||i===PT.ctr?`<circle class="in" r="${R-8}"/>`:''}${lab?`<text y="${R+19}">${esc(lab)}</text>`:''}</g>`}
  return `<div class="pthead"><div class="ptcls">${CLASSES.map((K,k)=>`<button class="ghost sm${k===c?' on':''}" data-a="ptc" data-id="${k}" aria-pressed="${k===c}">${K.name}</button>`).join('')}</div>
    <p class="lead"><b>${C.name}</b>, hero level ${lv}: ${Math.floor(xp).toLocaleString()} of ${need.toLocaleString()} experience to the next. Every wave you clear gives the hero you played experience equal to the wave's number (wave 30 gives 30), and each hero level gives a passive point. Points left: <b>${left}</b> of ${lv-1}.</p></div>
    <div class="ptwrap"><svg class="ptree" viewBox="${vb.map(v=>Math.round(v)).join(' ')}" role="img" aria-label="Passive tree for ${esc(C.name)}"><g class="ed">${ed}</g>${nd}</svg>
    <div class="ptside"><div id="ptInfo" class="ptinfo">${ptInfo(UI.ph,c)}</div>
      <div class="row sm"><button class="ghost sm" data-a="ptz" data-id="in">Zoom in</button><button class="ghost sm" data-a="ptz" data-id="out">Zoom out</button><button class="ghost sm" data-a="ptz" data-id="home">Go to ${esc(C.name)}</button><button class="ghost sm" data-a="ptz" data-id="fit">Show all</button></div>
      <div class="row sm"><button class="ghost sm" data-a="ptreset" ${spent?'':'disabled'}>Take back all ${spent} point${spent===1?'':'s'}</button></div>
      <p class="hint">Gold rings are ${esc(C.name)}'s own. Bright edges show what you can take next. Drag to move around the tree.</p></div></div>`;
}
function ptInfo(i,c){
  if(c===undefined)c=UI.ptc;
  if(UI.ptMsg){const m=UI.ptMsg;UI.ptMsg='';return `<p class="warn">${esc(m)}</p>`+(i!==undefined&&PT.n[i]?ptInfo(i,c):'')}
  const n=PT.n[i];if(!n)return '<p class="hint">Point at a node to see what it does.</p>';
  const str=PF.pt[c]||'',kind=n.k==='k'?'Keystone':n.k==='n'?'Notable':n.k==='r'?'Start':n.k==='c'?'Hero passive':'Passive',own=n.cls!==undefined&&n.k!=='r'?`, ${CLASSES[n.cls].name} only`:'';
  let st;
  if(n.k==='r')st=n.cls===c?`${CLASSES[c].name} starts here.`:`${CLASSES[n.cls].name} starts here. Other heroes walk around it.`;
  else if(n.cls!==undefined&&n.cls!==c)st=`Only ${CLASSES[n.cls].name} can take this.`;
  else if(ptHas(str,i))st=ptCanDrop(c,str,i)?'Taken. Click to give the point back.':'Taken. Give back the nodes beyond it first.';
  else if(ptNext(c,str,i))st=ptState(c).left>0?'Click to take it for 1 point.':'You can reach this, but you have no points left.';
  else st='Take a node next to it first.';
  return `<b>${esc(n.k==='r'?CLASSES[n.cls].name:n.name)}</b><span class="ik">${kind}${own}${n.grp?`, ${esc(n.grp)} cluster`:''}</span>${n.k==='r'?'':`<p>${esc(nodeText(n))}</p>`}<p class="hint">${st}</p>`;
}
function ptRefresh(){if(S&&S.mode==='shop')renderShop();else if(UI.metaOpen)renderMeta()}
function ptAct(a,id){
  const c=UI.ptc===undefined?ptDefault():UI.ptc;
  if(a==='ptc'){UI.ptc=clamp(Number(id)|0,0,CLASSES.length-1);UI.ph=undefined;return}
  if(a==='ptz'){const v=(UI.pv||PT_FULL).slice();
    if(id==='fit'){UI.pv=null;return}
    if(id==='home'){const r=PT.n[PT.root[c]].pos;UI.pv=[r[0]*0.62-450,r[1]*0.62-450,900,900];return}
    const k=id==='in'?0.7:1/0.7,w=clamp(v[2]*k,300,1600),cx=v[0]+v[2]/2,cy=v[1]+v[3]/2;UI.pv=[cx-w/2,cy-w/2,w,w];return}
  if(a==='ptreset'){delete PF.pt[c];pfSave();metaChanged();return}
  if(a==='pt'){const i=Number(id)|0,str=PF.pt[c]||'',{left}=ptState(c);
    if(ptHas(str,i)){if(!ptCanDrop(c,str,i)){UI.ptMsg='Give back the nodes further out first.';return}PF.pt[c]=ptWith(str,i,false)}
    else{if(!ptOk(c,i)){UI.ptMsg=PT.n[i]&&PT.n[i].k==='r'?'Starts cannot be taken.':'Only that hero can take this.';return}
      if(!ptNext(c,str,i)){UI.ptMsg='Take a node next to it first.';return}
      if(left<=0){UI.ptMsg='No passive points left. Hero levels bring more.';return}
      PF.pt[c]=ptWith(str,i,true)}
    if(!PF.pt[c])delete PF.pt[c];pfSave();sfx('gem');metaChanged()}
}
/* moving and zooming the tree, and picking nodes, with mouse, pen or touch */
const ptBox=sv=>sv.viewBox.baseVal;
function ptScale(sv){const b=ptBox(sv),r=sv.getBoundingClientRect();return Math.max(b.width/Math.max(1,r.width),b.height/Math.max(1,r.height))}
document.addEventListener('pointerdown',e=>{const sv=e.target.closest&&e.target.closest('svg.ptree');if(!sv||e.button>0)return;
  const b=ptBox(sv);PTD={sv,x:e.clientX,y:e.clientY,vb:[b.x,b.y,b.width,b.height],k:ptScale(sv),moved:false}});
document.addEventListener('pointermove',e=>{
  if(PTD){const dx=e.clientX-PTD.x,dy=e.clientY-PTD.y;if(!PTD.moved&&Math.hypot(dx,dy)>6)PTD.moved=true;
    if(PTD.moved){const v=PTD.vb;UI.pv=[v[0]-dx*PTD.k,v[1]-dy*PTD.k,v[2],v[3]];PTD.sv.setAttribute('viewBox',UI.pv.map(Math.round).join(' '))}return}
});
document.addEventListener('pointerover',e=>{const g=e.target.closest&&e.target.closest('svg.ptree [data-pt]');if(!g)return;UI.ph=+g.dataset.pt;const b=$('#ptInfo');if(b)b.innerHTML=ptInfo(UI.ph)});
document.addEventListener('pointerup',e=>{if(!PTD)return;const d=PTD;PTD=null;if(d.moved)return;
  const g=e.target.closest&&e.target.closest('svg.ptree [data-pt]');if(!g)return;audioOn();UI.ph=+g.dataset.pt;ptAct('pt',g.dataset.pt);ptRefresh()});
document.addEventListener('pointercancel',()=>{PTD=null});
document.addEventListener('wheel',e=>{const sv=e.target.closest&&e.target.closest('svg.ptree');if(!sv)return;e.preventDefault();
  const b=ptBox(sv),r=sv.getBoundingClientRect(),k=ptScale(sv),w=clamp(b.width*(e.deltaY>0?1.15:1/1.15),300,1600);
  const px=b.x+b.width/2+(e.clientX-r.left-r.width/2)*k,py=b.y+b.height/2+(e.clientY-r.top-r.height/2)*k,f=w/b.width;
  UI.pv=[px-(px-b.x)*f,py-(py-b.y)*f,w,w];sv.setAttribute('viewBox',UI.pv.map(Math.round).join(' '))},{passive:false});

/* ===== 10-ui.js ===== */
/* ---------- screens ---------- */
function sync(){
  const m=S.mode;
  $('#title').hidden=m!=='title'||UI.metaOpen;$('#meta').hidden=!(m==='title'&&UI.metaOpen);
  $('#lvl').hidden=m!=='level';$('#pause').hidden=m!=='pause';$('#end').hidden=m!=='over';$('#shop').hidden=m!=='shop';
  const b=$('#bPause');b.disabled=!(m==='play'||m==='pause');b.textContent=m==='pause'?'Resume':'Pause';
  const g=S.online==='guest',h=S.online==='host';
  $('#pRe').hidden=g;
  $('#pT').textContent='Paused';
  $('#pL').textContent=g||h?'Press Esc or P to carry on. Pausing pauses for everyone.':'Press Esc or P to carry on.';
  $('#pQuit').textContent=g?'Leave game':'End this run';
  $('#eC').textContent=g?'Leave game':h?'Back to lobby':'Change heroes';
  $('#eHint').textContent=g?'Play again asks the host to start a new run.':'Space or Enter plays again.';
}
function setPause(on){
  if(S.online==='guest'){if(NET&&NET.recon){leaveOnline(`You left game ${NET.code}. Press "Rejoin game ${NET.code}" to go back in.`,true);return}
    if(S.mode==='play'||S.mode==='pause'){NET.pz++;netPres({pz:NET.pz})}return}
  if(on&&S.mode==='play')S.mode='pause';else if(!on&&S.mode==='pause')S.mode='play';for(const k in touch)delete touch[k];sync();
}
function endGame(){
  S.mode='over';S.waveOn=false;sfx('down');
  if(!S.demo){setBest();pfSave()}
  renderEnd();sync();
}
function buildText(p){
  const ws=Object.entries(p.w).map(([id,w])=>(w.evo?WEAP[id].en:WEAP[id].name)+' '+w.lv);if(S.team.tether)ws.push('Kindred link '+S.team.tether);
  for(const id in p.syn||{})if(SYN[id])ws.push(SYN[id].name);
  for(const id in p.uq||{})if(UNQ[id])ws.push(UNQ[id].name);
  for(const id in p.cu||{})if(CUR[id])ws.push(CUR[id].name+' (curse)');
  return ws.join(', ');
}
function renderEnd(rows){
  $('#eT').textContent='The last lantern went out';
  $('#eS').textContent=`${S.rm?RMODE[S.rm].name+': y':'Y'}ou survived ${S.cleared} wave${S.cleared===1?'':'s'} (best ${Math.max(rmBest(),S.cleared)}), reached level ${S.lv}, slew ${S.kills.toLocaleString()} foes and earned ${Math.floor(S.gold).toLocaleString()} gold to keep.`;
  rows=rows||S.players.map(endRow);
  $('#eAw').innerHTML=awardsHTML(rows);
  $('#eB').innerHTML=rows.map(([slot,cls,k,d,b,bot])=>`<tr><td><b style="color:${PCOL[slot].main}">P${slot+1}</b> ${CLASSES[cls].name}${bot?' (AI)':''}</td><td class="n">${Number(k).toLocaleString()}</td><td class="n">${Number(d).toLocaleString()}</td><td>${esc(b)}</td></tr>`).join('');
}
function again(){
  if(S.online==='guest'){NET.ag++;netPres({ag:NET.ag});return}
  const on=S.online,lob=S.lob.length?S.lob:[{slot:0,c:0}];
  if(on==='host')for(const s of lob){if(s.slot>0&&!s.bot){const g=Object.values(NET.peers).find(x=>x.slot===s.slot);if(g&&g.pres)s.meta=metaParse(g.pres.mt)}}
  newGame(lob,on==='host'?'host':null);if(on==='host')hostStarted();
}
function toTitle(){
  if(S.online==='guest'){leaveOnline();return}
  if(S.mode!=='over'&&!S.demo&&S.mode!=='title'){setBest();pfSave()}
  const on=S.online;newDemo();L.count=0;L.slots.forEach(s=>{if(!s.bot)s.r=false});
  if(on==='host'&&NET)netPres({st:'lobby',s:null});
  renderLobby();sync();
}
function newDemo(){
  S=fresh();S.demo=true;S.mode='title';
  const a=L.slots[0].c,b=L.slots[1].j?L.slots[1].c:(a+1+Math.floor(Math.random()*(CLASSES.length-1)))%CLASSES.length;
  S.players=[mkP(0,a,-150),mkP(1,b,150)];
  for(const p of S.players){const k=Object.keys(p.w)[0];p.w[k].lv=4;p.w.nova={lv:2,cd:1,bon:0}}
  S.team.tether=2;runMods();
}
function newGame(lob,online){
  S=fresh();S.online=online||null;S.mode='play';S.lob=lob.map(s=>({...s}));S.wave=0;S.cleared=0;
  S.mut=PF.mut.slice();S.rm=PF.rm|0;
  const n=lob.length;
  S.players=lob.map((s,i)=>{const p=mkP(s.slot,s.c,(i-(n-1)/2)*70,{bot:!!s.bot,dev:s.dev||null,meta:s.meta||metaOf()});p.y=(i%2)*30-15;return p});
  /* duo bonuses need the whole party, so every hero is counted again once all are here */
  for(const p of S.players){recalc(p);p.hp=p.max}
  for(const D of duosOf(S.players.map(p=>p.cls)))toast(`Duo bonus, ${D.name}: ${D.desc}`,'#7dffd8');
  runMods();S.next=xpNeed(1);
  S.pend=(PF.arm.head||0)+(S.rm===1?3:0);
  PF.runs++;pfSave();
  for(const k in touch)delete touch[k];
  openShop();
}

/* ---------- title screen: party of up to four ---------- */
function freeKeyboard(){for(const d of ['k0','k1'])if(!L.slots.some(s=>s.j&&!s.bot&&s.dev===d))return d;return null}
function renderLobby(){
  if(NET){renderNetLobby();return}
  updateOnlineUI();renderTitleBar();
  $('#slots').innerHTML=L.slots.map((s,i)=>slotCard(s,i,{mine:true})).join('');
  duoNote(L.slots.filter(s=>s.j).map(s=>s.c));
  drawPortraits();status();
}
/* the run mode row on the title screen; in an online lobby a friend sees the host's choice */
const hostRm=()=>clamp(Number(NET&&NET.host&&NET.host.rm)|0,0,RMODE.length-1);
const rmBestOf=i=>[PF.best,PF.bestR,PF.bestH][i]|0;
function modeHTML(){
  const g=!!(NET&&NET.role!=='host'),cur=g?hostRm():PF.rm|0;
  return `<b>Mode</b>${RMODE.map((M,i)=>`<button class="${i===cur?'rdy':'ghost'} sm" data-rm="${i}" aria-pressed="${i===cur}" ${g?'disabled':''} style="--pc:var(--mint)">${M.name}</button>`).join('')}<span class="hint">${esc(RMODE[cur].desc)}${g?' The host picks the mode.':''}</span>`;
}
function duoNote(cls){const h=duoLine(cls);$('#tDuo').innerHTML=h?'Duo bonus for the team: '+h:''}
function renderTitleBar(){
  const pp=CLASSES.reduce((a,c,k)=>a+ptState(k).left,0);
  $('#tMode').innerHTML=modeHTML();
  $('#tBar').innerHTML=`<span>${goldTxt()}</span><span>Best: wave ${rmBestOf(NET&&NET.role!=='host'?hostRm():PF.rm|0)}</span><span>Talent points: ${PF.tp-treeSpent()}</span>${pp?`<span>Passive points: ${pp}</span>`:''}${PF.mut.length?`<span>Mutators: ${PF.mut.length}</span>`:''}${pfNote?`<span class="warn">${esc(pfNote)}</span>`:''}`;
}
function drawPortraits(){
  document.querySelectorAll('#slots canvas[data-c]').forEach(c=>drawPortrait(c,+c.dataset.c,+c.dataset.p));
}
const bar=(v,max)=>`<span class="sb"><i style="width:${clamp(v/max,0.08,1)*100}%"></i></span>`;
/* one party slot: who, a big portrait, the hero's role, numbers and gear, and a strip to pick any hero */
function slotCard(s,i,o){
  const pc=`p${i+1}`;
  if(!s.j){
    if(o.net)return `<div class="slot ${pc} empty" data-s="${i}"><div class="who">Player ${i+1}</div><p class="bl">${o.wait||'Open'}</p>${o.host?`<button class="ghost" data-a="bot">Add an AI helper</button>`:''}</div>`;
    const kb=freeKeyboard(),first=L.slots.findIndex(x=>!x.j)===i;
    const keyTxt=[!L.slots.some(x=>x.j&&x.dev==='k0')&&'Space',!L.slots.some(x=>x.j&&x.dev==='k1')&&'Enter'].filter(Boolean).join(' or ');
    return `<div class="slot ${pc} empty" data-s="${i}"><div class="who">Player ${i+1}</div>
      <div class="row sm">${kb?`<button class="join" data-a="join">Join</button>`:''}<button class="ghost" data-a="bot">Add an AI helper</button></div>
      <p class="hint">${first&&keyTxt?`Or press ${keyTxt}. `:''}A gamepad joins with its A button.</p></div>`;
  }
  const C=CLASSES[s.c],W0=WEAP[C.w],me=o.mine,who=o.who||(s.bot?`AI helper, player ${i+1}`:`Player ${i+1}`);
  const ctl=s.bot?'Plays on its own':s.dev==='k0'?'WASD and Space':s.dev==='k1'?'Arrows and Enter':s.dev&&s.dev[0]==='g'?`Gamepad ${+s.dev[1]+1}`:o.net?'':'Mouse';
  const tal=TKEYS.filter(k=>TAL[k].cls===s.c).map(k=>TAL[k].name).join(', '),hl=s.bot?0:heroLv(PF.hx[s.c])[0],hpts=s.bot?0:ptState(s.c).left;
  return `<div class="slot ${pc}${s.r||s.bot?' ready':''}" data-s="${i}">
    <div class="who">${esc(who)}${me&&(!o.net||s.bot)?`<button class="leave" data-a="leave">${s.bot?'Remove':'Leave'}</button>`:''}</div>
    <div class="hero"><canvas class="por" width="168" height="168" data-c="${s.c}" data-p="${i}"></canvas>
      <div><b class="hn">${C.name}</b><div class="pick">${me?`<button class="arw" data-a="prev" aria-label="Previous hero">&lsaquo;</button>`:''}<span class="role">${C.role}${C.el?`, ${ELN[C.el].toLowerCase()}`:''}</span>${me?`<button class="arw" data-a="next" aria-label="Next hero">&rsaquo;</button>`:''}</div></div></div>
    <p class="bl">${C.blurb}</p>
    <dl class="st"><div><dt>Health</dt><dd>${bar(C.hp,150)}${C.hp}</dd></div><div><dt>Speed</dt><dd>${bar(C.spd,195)}${C.spd}</dd></div></dl>
    <p class="wp"><b>${W0.name}</b>: ${W0.desc}</p>
    <p class="tl">Talents: ${tal}</p>
    ${me&&!s.bot?`<p class="hl">Hero level ${hl}${hpts?`, <b>${hpts} passive point${hpts>1?'s':''} to spend</b>`:''}</p>`:''}
    ${me?`<div class="gal">${CLASSES.map((c,k)=>`<button class="mini${k===s.c?' on':''}" data-a="cls" data-k="${k}" aria-label="${c.name}" title="${c.name}"><canvas width="44" height="44" data-c="${k}" data-p="${i}"></canvas></button>`).join('')}</div>`:''}
    ${s.bot?'':me?`<button class="rdy" data-a="ready" aria-pressed="${s.r}">${s.r?'Ready':'Ready up'}</button>`:`<p class="rs">${s.r?'Ready':'Picking a hero'}</p>`}
    ${ctl?`<p class="hint">${ctl}${me&&!s.bot&&s.dev?`. ${s.dev==='k0'?'A/D':s.dev==='k1'?'Left/Right':'Left/right'} changes hero.`:''}</p>`:''}</div>`;
}
function status(){
  const el=$('#tStatus'),js=L.slots.filter(s=>s.j),hs=js.filter(s=>!s.bot);let t;
  if(NET)t=netStatus();
  else if(L.count>0)t=`Starting in ${Math.ceil(L.count)}.`;
  else if(!hs.length)t=js.length?'Join as a player to start. AI helpers cannot play alone.':'Press Space or Enter to join, or click Join.';
  else t=hs.every(s=>s.r)?'Starting.':'Pick a hero, then ready up.';
  if(el.textContent!==t)el.textContent=t;
}
function checkStart(){if(NET)return;const hs=L.slots.filter(s=>s.j&&!s.bot);if(hs.length&&hs.every(s=>s.r)){if(!L.count)L.count=L.slots.some(s=>!s.j)&&hs.length<2?2.2:1.4}else L.count=0;status()}
function lobbyAct(s,a,k){
  if(NET){netLobbyAct(s,a,k);return}
  const sl=L.slots[s];
  if(a==='join'){const d=freeKeyboard();if(!d)return;L.slots[s]={j:true,c:sl.c,r:false,dev:d,bot:false}}
  else if(a==='bot'){L.slots[s]={j:true,c:(sl.c+s*3)%CLASSES.length,r:true,dev:null,bot:true}}
  else if(a==='leave'){L.slots[s]={j:false,c:sl.c,r:false,dev:null,bot:false}}
  else if(a==='prev'||a==='next'){if(!sl.j)return;sl.c=(sl.c+(a==='next'?1:CLASSES.length-1))%CLASSES.length;if(!sl.bot)sl.r=false}
  else if(a==='cls'){if(!sl.j)return;sl.c=clamp(k|0,0,CLASSES.length-1);if(!sl.bot)sl.r=false}
  else if(a==='ready'){if(!sl.j||sl.bot)return;sl.r=!sl.r}
  renderLobby();checkStart();
  if(S&&S.demo&&s<2&&(a==='prev'||a==='next'||a==='cls')){const p=S.players[s];if(p&&p.cls!==sl.c){p.cls=sl.c;p.w={[CLASSES[sl.c].w]:{lv:4,cd:0.3,bon:0},nova:{lv:2,cd:1,bon:0}};recalc(p)}}
}
function lobbyKey(dev,a){
  if(NET){if(a==='ok')netLobbyAct(mySlot(),'ready');else if(a==='left')netLobbyAct(mySlot(),'prev');else if(a==='right')netLobbyAct(mySlot(),'next');return}
  const i=L.slots.findIndex(s=>s.j&&!s.bot&&s.dev===dev);
  if(i<0){if(a!=='ok')return;const f=L.slots.findIndex(s=>!s.j);if(f<0)return;L.slots[f]={j:true,c:L.slots[f].c,r:false,dev,bot:false};renderLobby();checkStart();return}
  if(a==='ok')lobbyAct(i,'ready');else if(a==='left')lobbyAct(i,'prev');else if(a==='right')lobbyAct(i,'next');
}
function startGame(){
  const lob=L.slots.map((s,i)=>({slot:i,c:s.c,j:s.j,bot:s.bot,dev:s.dev})).filter(s=>s.j);
  L.count=0;L.slots.forEach(s=>{if(!s.bot)s.r=false});
  if(lob.some(s=>!s.bot))newGame(lob);
}
/* armory, talents, mutators and settings from the title screen */
function openMeta(tab){UI.metaOpen=true;UI.meta=tab;UI.rst=0;renderMeta();sync()}
function closeMeta(){UI.metaOpen=false;renderLobby();sync()}
function renderMeta(){
  document.querySelectorAll('#mTabs [data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===UI.meta)));
  $('#mBody').innerHTML=metaHTML(UI.meta);
}
function onProfile(){musBtn();autoBtn();if(S&&S.mode==='title'){if(UI.metaOpen)renderMeta();else renderLobby()}if(S&&S.mode==='shop')renderShop()}

/* ===== 11-net.js ===== */
/* ---------- online co-op, up to four ----------
   The host's computer runs the game. It publishes a compact snapshot in its presence about 15 times
   a second; each friend's computer draws it and reports back its own hero's position, its picks and
   its shop actions. Gold, the armory and talents stay on each person's own computer. */
let NET=null,ROOM=null,netState='checking',netNote='',busy=false,listKey='';
/* raise whenever the snapshot or the messages change, so players on different versions are told to update */
const PROTO=7;
const SA=!!window.lfDesktop;
let MYID=Math.random().toString(36).slice(2,10);
/* rejoining: a friend's computer remembers the game it is in and the name it used there. If the page reloads or
   the connection drops for good, "Rejoin" goes back in under that same name, and the host hands back the same hero.
   While the connection is only patchy, a friend keeps trying on their own for this long before giving up. */
const RJ_KEY='lanternfall-rejoin',RJ_FRESH=10*60000,RECON_MS=60000,REJOIN_HOLD=60000;
function rjGet(){try{const r=JSON.parse(localStorage.getItem(RJ_KEY)||'null');return r&&typeof r.c==='string'&&/^[A-Z]{4}$/.test(r.c)&&typeof r.id==='string'&&r.id.length<=16&&Date.now()-(+r.t||0)<RJ_FRESH?r:null}catch(e){return null}}
function rjSet(code){try{localStorage.setItem(RJ_KEY,JSON.stringify({c:code,id:MYID,t:Date.now()}))}catch(e){}}
function rjClear(){try{localStorage.removeItem(RJ_KEY)}catch(e){}}
const maxAck=q=>Array.isArray(q.ac)?q.ac.reduce((m,a)=>Math.max(m,Array.isArray(a)?Number(a[0])|0:0),0):0;
const MISMATCH='Someone here has a different version of Lanternfall. Everyone reload the page, or close and reopen the app, to get the newest one.';
const NQ={fx:[],tx:[],dd:[]};
const CODEC='ABCDEFGHJKLMNPQRSTUVWXYZ';
const e1=n=>B64[clamp(n|0,0,63)];
const e2=n=>{n=clamp(Math.round(n),0,4095);return B64[n>>6]+B64[n&63]};
const e3=n=>{n=n&262143;return B64[n>>12]+B64[(n>>6)&63]+B64[n&63]};
const r1=(s,i)=>B64I[s[i]]|0;
const r2=(s,i)=>(B64I[s[i]]|0)*64+(B64I[s[i+1]]|0);
const r3=(s,i)=>(B64I[s[i]]|0)*4096+(B64I[s[i+1]]|0)*64+(B64I[s[i+2]]|0);
const SHOTK=['bolt','thorn','spit','esp','ice','shard','lance','glv','flask','bomb','tb','wb','cres'],SHOTS={bolt:470,thorn:560,spit:170,esp:220,ice:420,shard:540,lance:540,tb:600,wb:480,cres:520};
const SHOTI={};SHOTK.forEach((k,i)=>SHOTI[k]=i);
const POOLK=['poison','fire','pyre','foe'],SYNK=Object.keys(SYN),UQK=Object.keys(UNQ),CUK=Object.keys(CUR);
const TXW=['Shatter','Detonate','Dodge','+30','+1 talent point'];
const mySlot=()=>NET?(NET.role==='host'?0:NET.slot):0;
const isHost=()=>!!(NET&&NET.role==='host'&&S&&S.online==='host');
const netMismatch=()=>!!(NET&&(NET.role==='host'?Object.values(NET.peers).some(g=>g.pres&&g.pres.pv!==PROTO):NET.host&&NET.host.pv!==PROTO));
function addFx(f){S.fx.push(f);if(isHost()){NQ.fx.push(f);if(NQ.fx.length>14)NQ.fx.shift()}}
function addText(t){if(S.texts.length>=70)return;S.texts.push(t);if(isHost()){NQ.tx.push(t);if(NQ.tx.length>20)NQ.tx.shift()}}
function netPres(patch){
  if(!NET)return;const n=NET;
  for(const k in patch){if(patch[k]===null)delete n.pres[k];else n.pres[k]=patch[k]}
  n.r.presence(patch).catch(()=>{if(patch.s)n.budget=Math.max(1600,n.budget-300)});
}
async function initNet(){
  try{
    const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if(local&&!window.claude)await new Promise(res=>{const s=document.createElement('script');s.src='netmock.js';s.onload=s.onerror=res;document.head.appendChild(s)});
    for(let i=0;i<20&&!(window.claude&&window.claude.use);i++)await new Promise(r=>setTimeout(r,200));
    if(!(window.claude&&window.claude.use)){netState='off';updateOnlineUI();return}
    const r=await window.claude.use('room');
    if(!r){netState='off';updateOnlineUI();return}
    ROOM=r;netState='on';
    {const rj=rjGet();if(rj&&!NET&&!netNote)netNote=`You were in game ${rj.c}. Press "Rejoin game ${rj.c}" to go back in.`}
    updateOnlineUI();
    setInterval(listGames,1000);
  }catch(e){netState='off';updateOnlineUI()}
}
function updateOnlineUI(){
  const idle=!NET,on=netState==='on';
  $('#oIdle').hidden=!idle;$('#oLive').hidden=idle;
  $('#oHost').disabled=$('#oJoinB').disabled=$('#oCode').disabled=!on;
  if(NET)$('#oCodeT').textContent=(NET.role==='host'?'Hosting game ':'Joined game ')+NET.code;
  $('#oMsg').textContent=netNote||(NET?(NET.role==='host'?`Friends open ${SA?'Lanternfall':'this page'} and join with code ${NET.code}. Up to 3 can join. You can fill open places with AI helpers.`:NET.slot>=0?'Connected. Pick a hero and ready up.':`Looking for game ${NET.code}.`):
    on?(SA?'Friends open Lanternfall on their own computers. One of you hosts, the others join with the code.':'Friends open this same page from its claude.ai link. One of you hosts, the others join with the code.'):
    netState==='checking'?'Checking for online play.':SA?'Online play is not available right now.':'Online play needs this page opened from its claude.ai link, signed in, with your friends invited to it.');
  if(!idle||!on){$('#oList').innerHTML='';listKey=''}
}
function listGames(){
  if(!ROOM||NET||!S||S.mode!=='title')return;
  const ads=[];
  for(const p of ROOM.peers()){if(p.sameTab)continue;const a=p.presence&&p.presence.ad;if(a&&a.v===PROTO&&typeof a.c==='string'&&/^[A-Z]{4}$/.test(a.c)&&!a.f&&!ads.some(x=>x[0]===a.c))ads.push([a.c,clamp(a.n|0,1,4)])}
  const rj=rjGet(),key=JSON.stringify(ads)+(rj?rj.c:'');if(key===listKey)return;listKey=key;
  $('#oList').innerHTML=(rj?`<button class="rdy" style="--pc:var(--mint)" data-code="${rj.c}" data-rj="1">Rejoin game ${rj.c}</button>`:'')+
    ads.filter(([c])=>!rj||c!==rj.c).slice(0,6).map(([c,n])=>`<button class="ghost" data-code="${c}">Join game ${c} (${n} of 4)</button>`).join('');
}
async function openRoom(code,host){try{return await (SA?ROOM.join('lf-'+code.toLowerCase(),{anchor:!!host}):ROOM.join('lf-'+code.toLowerCase()))}catch(e){return ROOM}}
async function hostOnline(){
  if(!ROOM||NET||busy)return;busy=true;netNote='';
  let code='';for(let i=0;i<4;i++)code+=CODEC[Math.random()*CODEC.length|0];
  const r=await openRoom(code,true);busy=false;
  NET={role:'host',code,r,pres:{},peers:{},gs:{},q:0,acc:0,budget:3800,count:0,lk:'',ov:null};
  const c0=L.slots[0].c;L.slots=L.slots.map((s,i)=>i===0?{j:true,c:c0,r:false,dev:null,bot:false}:s.bot?s:{j:false,c:s.c,r:false,dev:null,bot:false});L.count=0;
  netPres({g:code,role:'host',pv:PROTO,st:'lobby',lb:lobbyCode(),rm:PF.rm|0});
  advertise();
  renderLobby();
}
const lobbyCode=()=>L.slots.map(s=>[s.j?1:0,s.c,s.r?1:0,s.bot?1:0,s.id||'']);
function advertise(){if(!NET||NET.role!=='host')return;const n=L.slots.filter(s=>s.j).length;ROOM.presence({ad:{c:NET.code,f:n>=4||(S&&S.online)?1:0,v:PROTO,n}}).catch(()=>{})}
async function joinOnline(raw,rejoin){
  if(!ROOM||NET||busy)return;
  const code=String(raw||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4);
  if(code.length!==4){netNote='A game code is 4 letters.';updateOnlineUI();return}
  /* only the Rejoin button takes back the old name, so a second tab joining by code is a player of its own */
  busy=true;netNote='';
  const r=await openRoom(code,false);
  if(rejoin){const rj=rjGet();if(rj&&rj.c===code){
    /* another tab of this browser may still be in the game under that name: give the room a moment to list who is there
       and a closed page time to drop out, then take a new name if that one is still in use */
    const sleep=ms=>new Promise(f=>setTimeout(f,ms)),taken=()=>r.peers().some(p=>!p.sameTab&&p.presence&&p.presence.id===rj.id);
    netNote='Rejoining...';updateOnlineUI();await sleep(1200);
    for(let i=0;i<24&&taken();i++)await sleep(250);
    MYID=taken()?Math.random().toString(36).slice(2,10):rj.id;netNote=''}}
  busy=false;
  NET={role:'guest',code,r,pres:{},host:null,seen:performance.now(),slot:-1,acc:0,lastQ:null,rd:null,pz:0,ag:0,gsel:0,picked:-1,rqn:0,seq:0,acts:[],pend:new Set(),
    lastGold:null,lastCl:null,lk:'',lvk:'',shk:'',ov:null,full:0,myC:L.slots[0].c,myR:false,recon:0,rjT:0,sn:Math.random().toString(36).slice(2,8)};
  L.count=0;
  netPres({g:code,role:'guest',id:MYID,sn:NET.sn,pv:PROTO,cls:NET.myC,rdy:false,pz:0,ag:0,mt:metaCode(metaOf()),vw:[Math.round(W/zoom),Math.round(H/zoom)]});
  renderLobby();
}
/* keep: the player did not choose to leave (the connection was lost), so Rejoin stays on offer */
function leaveOnline(msg,keep){
  const n=NET;NET=null;netNote=msg||'';if(!keep&&n&&n.role==='guest')rjClear();listKey='';
  if(n){
    if(n.r!==ROOM)n.r.leave().catch(()=>{});
    else ROOM.presence({g:null,role:null,id:null,sn:null,cls:null,rdy:null,st:null,s:null,lb:null,pos:null,pk:null,rq:null,pz:null,ag:null,ac:null,mt:null,vw:null,pg:null,rm:null}).catch(()=>{});
    ROOM.presence({ad:null}).catch(()=>{});
  }
  L.slots=L.slots.map(s=>s.bot&&n&&n.role==='host'?s:{j:false,c:s.c,r:false,dev:null,bot:false});L.count=0;
  newDemo();renderLobby();sync();
}
function netStatus(){
  if(netMismatch())return MISMATCH;
  if(NET.role==='host'){const js=L.slots.filter(s=>s.j),hs=js.filter(s=>!s.bot);
    if(NET.count>0)return `Starting in ${Math.ceil(NET.count)}.`;
    if(hs.length<2&&!js.some(s=>s.bot))return `Share code ${NET.code} with your friends.`;
    return hs.every(s=>s.r)?'Starting.':L.slots[0].r?'Waiting for everyone to ready up.':'Pick a hero, then ready up.'}
  if(!NET.host)return 'Looking for the host.';
  if(NET.full)return NET.host.st==='game'?'That game has already started. If a player has been gone for a minute, you take over their hero. Otherwise you can join when it ends.':'That game is full.';
  if(NET.slot<0)return 'Joining.';
  return NET.myR?'Waiting for the others.':'Pick a hero, then ready up.';
}
function renderNetLobby(){
  updateOnlineUI();renderTitleBar();
  const me=mySlot(),host=NET.role==='host';
  let slots;
  if(host)slots=L.slots;
  else{const lb=NET.host&&Array.isArray(NET.host.lb)?NET.host.lb:[];slots=[0,1,2,3].map(i=>{const a=Array.isArray(lb[i])?lb[i]:[];return {j:a[0]===1,c:clamp(Number(a[1])|0,0,CLASSES.length-1),r:a[2]===1,bot:a[3]===1,id:a[4]}});
    if(me>=0)slots[me]={...slots[me],c:NET.myC,r:NET.myR,j:true}}
  $('#slots').innerHTML=slots.map((s,i)=>{
    const mine=i===me&&me>=0;
    if(!s.j)return slotCard(s,i,{net:true,host,wait:host?`Waiting for a friend to join with code <b>${NET.code}</b>.`:'Open'});
    const who=mine?`You, player ${i+1}`:s.bot?`AI helper, player ${i+1}`:i===0?'Host, player 1':`Player ${i+1}`;
    return slotCard(s,i,{net:true,mine:mine||(host&&s.bot),who});
  }).join('');
  duoNote(slots.filter(s=>s.j).map(s=>s.c));
  drawPortraits();status();
}
function netLobbyAct(s,a,k){
  if(a==='leave'&&!(NET.role==='host'&&L.slots[s]&&L.slots[s].bot)){leaveOnline();return}
  if(NET.role==='host'){
    const sl=L.slots[s];if(!sl)return;
    if(s!==0&&!sl.bot&&a!=='bot')return;
    if(a==='bot'){if(sl.j)return;L.slots[s]={j:true,c:(s*3)%CLASSES.length,r:true,dev:null,bot:true}}
    else if(a==='leave'){L.slots[s]={j:false,c:sl.c,r:false,dev:null,bot:false}}
    else if(a==='prev'||a==='next')sl.c=(sl.c+(a==='next'?1:CLASSES.length-1))%CLASSES.length;
    else if(a==='cls')sl.c=clamp(k|0,0,CLASSES.length-1);
    else if(a==='ready'&&!sl.bot)sl.r=!sl.r;
    if(!sl.bot&&a!=='ready'&&a!=='bot'&&a!=='leave')sl.r=false;
    netPres({lb:lobbyCode()});advertise();renderLobby();return;
  }
  if(s!==mySlot())return;
  if(a==='prev'||a==='next'){NET.myC=(NET.myC+(a==='next'?1:CLASSES.length-1))%CLASSES.length;NET.myR=false}
  else if(a==='cls'){NET.myC=clamp(k|0,0,CLASSES.length-1);NET.myR=false}
  else if(a==='ready'||a==='join')NET.myR=!NET.myR;
  netPres({cls:NET.myC,rdy:NET.myR});renderLobby();
}
function netTick(dt){if(NET.role==='host')hostTick(dt);else guestTick(dt)}

/* ---------- host ---------- */
function hostTick(dt){
  const now=performance.now(),N=NET;
  for(const pe of N.r.peers()){if(pe.sameTab)continue;const q=pe.presence;
    if(!q||q.g!==N.code||q.role!=='guest'||typeof q.id!=='string'||q.id.length>16)continue;
    let g=N.peers[q.id];if(!g){g=N.peers[q.id]={id:q.id,slot:-1,pz:q.pz,ag:q.ag,ack:maxAck(q),rqn:q.rq?q.rq.n|0:0,mt:'',sn:q.sn};}
    /* the same friend back from a reload: start their counters afresh, so nothing they did before is done twice */
    if(g.sn!==q.sn){g.sn=q.sn;g.pz=q.pz;g.ag=q.ag;g.pgn=Array.isArray(q.pg)?Number(q.pg[0])|0:0;g.ack=maxAck(q);g.rqn=q.rq?q.rq.n|0:0}
    g.pres=q;g.seen=now;
  }
  let changed=false;
  for(const id in N.peers){const g=N.peers[id];if(now-g.seen<=(SA?5000:2500))continue;
    if(g.slot>=0){if(S.online){const p=S.players.find(q=>q.slot===g.slot);if(p&&!p.lost){p.lost=true;p.oid=id;p.lostAt=now;S.banner={txt:`P${g.slot+1} lost connection. An AI keeps their hero going until they rejoin.`,t:0};autoPicks();if(S.shop)checkShopDone()}}
      else{L.slots[g.slot]={j:false,c:L.slots[g.slot].c,r:false,dev:null,bot:false};changed=true}}
    delete N.peers[id];
  }
  N.gs={};
  for(const id in N.peers){const g=N.peers[id],q=g.pres;
    if(g.slot<0){
      if(!S.online){const f=L.slots.findIndex((s,i)=>i>0&&!s.j);if(f>0){g.slot=f;L.slots[f]={j:true,c:0,r:false,dev:null,bot:false,id};changed=true}}
      /* a friend coming back gets their own hero; someone new may take a hero whose player has been gone a while */
      else{const p=S.players.find(q=>q.lost&&!q.bot&&q.oid===id)||S.players.find(q=>q.lost&&!q.bot&&q.slot!==0&&now-(q.lostAt||0)>REJOIN_HOLD);
        if(p){const back=p.oid===id;g.slot=p.slot;p.lost=false;p.oid=id;S.banner={txt:back?`P${p.slot+1} is back`:`A new player took over P${p.slot+1}`,t:0};g.pz=q.pz;g.ag=q.ag;g.pgn=Array.isArray(q.pg)?Number(q.pg[0])|0:0;g.ack=maxAck(q);g.rqn=q.rq?q.rq.n|0:0}}
      if(g.slot<0)continue;
    }
    N.gs[g.slot]=q;
    if(!S.online){const sl=L.slots[g.slot];const c=clamp(Number(q.cls)|0,0,CLASSES.length-1),r=q.rdy===true;if(sl.c!==c||sl.r!==r||sl.id!==id){sl.c=c;sl.r=r;sl.id=id;changed=true}continue}
    const p=S.players.find(x=>x.slot===g.slot);if(!p)continue;
    if(typeof q.mt==='string'&&q.mt!==g.mt){const old=p.meta,m=metaParse(q.mt);g.mt=q.mt;p.meta=m;
      p.rr+=Math.max(0,(m.a.rr|0)-(old.a.rr|0));p.srev+=Math.max(0,(m.a.rev|0)-(old.a.rev|0));recalc(p)}
    if(S.mode==='level'&&S.choices){const ci=S.players.indexOf(p),c=S.choices[ci];
      if(q.rq&&q.rq.r===S.pr&&(q.rq.n|0)!==g.rqn){g.rqn=q.rq.n|0;reroll(ci)}
      if(q.pk&&q.pk.r===S.pr&&c&&!c.done){const i=Number(q.pk.i)|0;if(i>=0&&i<c.opts.length)choose(ci,i)}}
    else if(q.rq)g.rqn=q.rq.n|0;
    if(Array.isArray(q.ac))for(const a of q.ac){if(!Array.isArray(a))continue;const sq=Number(a[0])|0;if(sq<=g.ack)continue;g.ack=sq;
      if(S.mode==='shop'&&S.shop&&a[1]&&(a[4]|0)===S.shop.n)shopAct(p.slot,String(a[1]),a[2]===undefined?undefined:a[2],typeof a[3]==='string'?a[3]:undefined,true)}
    if(g.pz!==q.pz){g.pz=q.pz;if(S.mode==='play')setPause(true);else if(S.mode==='pause')setPause(false)}
    if(g.ag!==q.ag){g.ag=q.ag;if(S.mode==='over')again()}
    if(Array.isArray(q.vw)&&q.vw.length===2)VSZ[g.slot]=[clamp(+q.vw[0]||600,300,3000),clamp(+q.vw[1]||600,300,3000)];
    if(Array.isArray(q.pg)&&(Number(q.pg[0])|0)!==(g.pgn|0)){g.pgn=Number(q.pg[0])|0;if(S.mode==='play')addPing(g.slot,Number(q.pg[1])|0,Number(q.pg[2]),Number(q.pg[3]))}
  }
  if(changed){netPres({lb:lobbyCode()});advertise();if(S.mode==='title')renderLobby()}
  if(!S.online){
    if(S.mode!=='title')return;
    const hs=L.slots.filter(s=>s.j&&!s.bot),key=JSON.stringify(lobbyCode())+netMismatch();if(key!==N.lk){N.lk=key;renderLobby()}
    if(hs.length&&hs.every(s=>s.r)&&L.slots.filter(s=>s.j).length>1&&!netMismatch()){if(!N.count)N.count=1.6;N.count-=dt;status();if(N.count<=0)startOnline()}
    else if(N.count){N.count=0;status()}
    return;
  }
  N.acc+=dt;if(N.acc>=1/15){N.acc=0;sendSnap()}
}
function startOnline(){
  const lob=L.slots.map((s,i)=>({slot:i,c:s.c,j:s.j,bot:s.bot,id:s.id})).filter(s=>s.j).map(s=>{
    if(s.slot===0||s.bot)return s;const g=Object.values(NET.peers).find(x=>x.slot===s.slot);return {...s,meta:g&&g.pres?metaParse(g.pres.mt):{a:{},t:{}}}});
  NET.count=0;
  newGame(lob,'host');hostStarted();
  L.slots[0].r=false;
}
function hostStarted(){
  NQ.fx.length=NQ.tx.length=NQ.dd.length=0;
  for(const p of S.players){const g=Object.values(NET.peers).find(x=>x.slot===p.slot);if(g)p.oid=g.id}
  for(const id in NET.peers){const g=NET.peers[id],q=g.pres||{};g.pz=q.pz;g.ag=q.ag;g.mt=q.mt;g.pgn=Array.isArray(q.pg)?Number(q.pg[0])|0:0;g.rqn=q.rq?q.rq.n|0:0;g.ack=Array.isArray(q.ac)?q.ac.reduce((m,a)=>Math.max(m,Array.isArray(a)?Number(a[0])|0:0),0):0}
  netPres({st:'game',lb:null});advertise();
}
const wCode=p=>Object.entries(p.w).map(([id,w])=>e1(WIDS.indexOf(id))+e1(Math.min(WMAX,w.lv)+(w.evo?16:0))).join('');
/* the parts of the world the friends can see: one area per friend, merged when friends stand close together */
function netAreas(){
  const out=[];
  for(const id in NET.peers){const g=NET.peers[id];if(g.slot<0)continue;const p=S.players.find(q=>q.slot===g.slot);if(!p)continue;
    const [vw,vh]=viewSize(p);out.push({x0:p.x-vw/2-90,x1:p.x+vw/2+90,y0:p.y-vh/2-90,y1:p.y+vh/2+90,k:1<<p.slot})}
  for(let again=true;again;){again=false;
    for(let i=0;i<out.length&&!again;i++)for(let j=i+1;j<out.length;j++){const a=out[i],b=out[j];
      const x0=Math.min(a.x0,b.x0),x1=Math.max(a.x1,b.x1),y0=Math.min(a.y0,b.y0),y1=Math.max(a.y1,b.y1);
      const ov=Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))*Math.max(0,Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0));
      if(x1-x0<3900&&y1-y0<3900&&ov>0.3*Math.min((a.x1-a.x0)*(a.y1-a.y0),(b.x1-b.x0)*(b.y1-b.y0))){out[i]={x0,x1,y0,y1,k:a.k|b.k};out.splice(j,1);again=true;break}}}
  for(const r of out){r.cx=Math.round((r.x0+r.x1)/2);r.cy=Math.round((r.y0+r.y1)/2)}
  return out;
}
function sendSnap(){
  const gi={};for(const id in NET.peers)if(NET.peers[id].slot>=0)gi[id]=NET.peers[id].slot;
  const s={q:++NET.q,rd:S.rd,m:S.mode,t:Math.round(S.t*10),gi,
    x:[Math.floor(S.xp),S.next,S.lv,S.kills,lvNum(),S.pend],w:[S.wave,Math.round(S.wt*10),S.cleared,S.waveOn?1:0],gd:Math.floor(S.gold),rw:Math.round(S.rew*100),
    tt:S.team.tether,sh:Math.round(S.shake),bn:S.banner?[S.banner.txt,Math.round(S.banner.t*10)]:0,bl:S.bell,dr:Math.round(S.dread*100),
    rm:S.rm,ev:S.ev?EVK.indexOf(S.ev)+1:0,bo:S.bo?[BOK.indexOf(S.bo.k),S.bo.n,Math.floor(S.bo.p),S.bo.d,Math.round(S.bo.t)]:0,
    bf:S.bf.dmg>0||S.bf.cdr>0||S.bf.gold>0?[Math.ceil(S.bf.dmg),Math.ceil(S.bf.cdr),Math.ceil(S.bf.gold)]:0,
    pg:S.pings.length?S.pings.map(q=>[q.s,q.k,Math.round(q.x),Math.round(q.y),Math.round(q.t*10)]):0,
    p:S.players.map(p=>{const og=p.w.orbit?orbitGeo(p,p.w.orbit):[0,0];
      return [p.slot,p.cls,Math.round(p.x),Math.round(p.y),p.face,Math.round((p.walk%0.5712)*1000),Math.ceil(p.hp),p.max,p.down?1:0,Math.round(p.rev*100),p.inv>0?1:0,
        wCode(p),Object.entries(p.pas).map(([id,h])=>e1(PIDS.indexOf(id))+e1(h.lv)).join(''),Object.entries(p.tal).map(([id,l])=>e1(TKEYS.indexOf(id))+e1(l)).join(''),
        Math.round(pSpeed(p)),(p.bot?1:0)|(p.lost?2:0)|(tl(p,'arcrelay')||p.syn.teslagrid?4:0),(tl(p,'searing')?1:0)|(tl(p,'staticfield')?2:0)|(tl(p,'miasma')?4:0),
        og[0],Math.round(og[1]),Math.round(lightR(p)),Math.round(p.st.area*100),Math.round(p.shield),sumList(p).map(([k,c,cap])=>e1(SUMS.indexOf(k))+e1(c)+e1(cap)).join(''),
        p.relic?[RLK.indexOf(p.relic.id),p.relic.k,p.relic.h?1:0]:0,p.kills,Math.round(p.dmg),Object.keys(p.syn).map(k=>e1(SYNK.indexOf(k))).join(''),p.rr]}),
    bs:S.foes.filter(e=>e.boss&&!e.dead).slice(0,3).map(e=>[e.id,e.bv|0,Math.round(clamp(e.hp/e.max,0,1)*1000),e.ds>0?Math.round(e.dx*100):0,e.ds>0?Math.round(e.dy*100):0,Math.round(e.x),Math.round(e.y)])};
  if(S.mode==='level'&&S.choices){s.pr=S.pr;s.ch=S.choices.map(c=>[c.opts.map(optCode),c.done?1:0,c.leg?1:0])}
  if(S.mode==='shop'&&S.shop){const sh=S.shop,o={n:sh.n,st:{},so:{},rd:{},rr:{},ge:{},bg:{},rl:{}};
    for(const p of S.players){const k=p.slot;o.rd[k]=sh.rdy[k]||shopDone(p)?1:0;if(p.bot)continue;
      o.st[k]=sh.st[k]||[];o.so[k]=(sh.st[k]||[]).map((c,i)=>sh.sold[k][i]?1:0).join('');o.rr[k]=sh.rr[k]||0;
      o.ge[k]=GSL.map(sl=>p.gear[sl]||'');o.bg[k]=p.bag;if(p.relic)o.rl[k]=[p.relic.code,p.relic.k,p.relic.h?1:0]}
    /* gold given to a friend: each one is sent for a few seconds, and their computer adds it once */
    const now=performance.now(),gf=(sh.gf||[]).filter(g=>now-g[4]<10000);if(gf.length)o.gf=gf.map(g=>g.slice(0,4));
    s.sh=o}
  if(S.mode==='over')s.es=S.players.map(endRow);
  const areas=netAreas(),live=S.foes.filter(e=>!e.dead),els=[];
  const ins=(r,o,m)=>o.x>r.x0-(m||0)&&o.x<r.x1+(m||0)&&o.y>r.y0-(m||0)&&o.y<r.y1+(m||0);
  for(const r of areas)for(const e of live)if(e.elite&&!e.boss&&els.length<8&&!els.includes(e)&&ins(r,e))els.push(e);
  s.el=els.map(e=>[e.id,e.nm,(e.tr||[]).map(t=>e1(ETK.indexOf(t))).join(''),Math.round(clamp(e.hp/e.max,0,1)*100)]);
  s.r=[];
  /* the Windows app links players directly and can send more, so friends far apart each still see the full crowd */
  const cap=SA?Math.min(8600,NET.budget+2400*Math.max(0,areas.length-1)):NET.budget;
  let left=cap-JSON.stringify({...NET.pres,s}).length-8;
  areas.forEach((r,ai)=>{
    const cx=r.cx,cy=r.cy,X=v=>e2(v-cx+2048),Y=v=>e2(v-cy+2048),rx=v=>Math.round(v-cx),ry=v=>Math.round(v-cy),inb=o=>ins(r,o);
    const e=NQ.fx.filter(f=>f.k==='zap'?f.pts.some(([x,y])=>inb({x,y})):inb(f,f.r||0)).slice(-10).map(f=>f.k==='arc'?[0,rx(f.x),ry(f.y),Math.round(f.a*100),Math.round(f.r),Math.round(f.h*100),f.b?1:0,f.c]:f.k==='ring'?[1,rx(f.x),ry(f.y),Math.round(f.r),f.c]:
      f.k==='zap'?[2,f.c].concat(...f.pts.slice(0,14).map(([x,y])=>[rx(x),ry(y)])):f.k==='burst'?[3,rx(f.x),ry(f.y),Math.round(f.r),f.c]:f.k==='sky'?[4,rx(f.x),ry(f.y),Math.round(f.r),f.c]:
      f.k==='cone'?[6,rx(f.x),ry(f.y),Math.round(f.a*100),Math.round(f.r),f.c]:[5]);
    const tx=NQ.tx.filter(inb).slice(-14).map(t=>{const w=typeof t.v==='string'?TXW.indexOf(t.v):-1;return X(t.x)+Y(t.y)+e1(clamp((t.c|0)+6,0,63))+e3(w>=0?262100+w:clamp(Math.round(Number(t.v)||0),0,262099))}).join('');
    const d=NQ.dd.filter(([,x,y])=>inb({x,y})).map(([k,x,y])=>e1(k)+X(x)+Y(y)).join('');
    const pl=S.pools.filter(q=>ins(r,q,q.r)).slice(0,20).map(q=>e1(POOLK.indexOf(q.k)<0?0:POOLK.indexOf(q.k))+X(q.x)+Y(q.y)+e1(q.r/4)+e1(q.t*10)+e1(q.life*10)).join('');
    const A=[cx,cy,r.k,e,tx,d,pl,'','','','',objCode((o,m)=>ins(r,o,m),X,Y)];
    let budget=(left-JSON.stringify(A).length-1)/(areas.length-ai);
    const used0=JSON.stringify(A).length+1;
    const mx=(r.x0+r.x1)/2,my=(r.y0+r.y1)/2,dist=o=>(o.x-mx)*(o.x-mx)+(o.y-my)*(o.y-my);
    let mn='';const mMax=budget*0.3;
    for(const m of S.minions){if(!inb(m))continue;if(mn.length+9>mMax)break;mn+=e3(m.id)+e1(m.o|(m.fl>0?4:0)|(m.lg>0?8:0)|(m.face<0?16:0)|(m.evo?32:0))+e1(MIX[m.t])+X(m.x)+Y(m.y)}
    budget-=mn.length;
    const foes=live.filter(inb).sort((a,b)=>(b.boss-a.boss)||(b.elite-a.elite)||dist(a)-dist(b));
    let f='',g='',o='';const fMax=budget*0.68;
    for(const e of foes){if(f.length+9>fMax)break;f+=e3(e.id)+e1(KIX[e.k]|(e.elite?8:0)|(e.fl>0?16:0)|(e.gr?32:0))+e1((e.bn>0?1:0)|(e.pn>0?2:0)|(e.ch>0?4:0)|(e.fz>0?8:0)|(e.sk>0?16:0)|(e.blT>0?32:0))+X(e.x)+Y(e.y)}
    budget-=f.length;const gMax=budget*0.55;
    const gems=S.gems.filter(inb).sort((a,b)=>dist(a)-dist(b));
    for(const q of gems){if(g.length+5>gMax)break;let t=q.k==='heart'?3:q.k==='gold'?4:q.v>=20?2:q.v>=5?1:0;
      if(q.k==='item'){const it=itemOf(q.v);t=it.cur?9:it.set?10+SETK.indexOf(it.set):5+it.rar}
      g+=e1(t)+X(q.x)+Y(q.y)}
    budget-=g.length;
    for(const q of S.shots){if(!inb(q))continue;if(o.length+7>budget)break;const k=SHOTI[q.k];if(k===undefined)continue;const a=Math.round(Math.atan2(q.vy||0,q.vx||0)/TAU*128)&127;
      o+=e3(k|(((q.c|0)+1)&7)<<4|a<<7)+X(q.x)+Y(q.y)}
    A[7]=mn;A[8]=f;A[9]=g;A[10]=o;s.r.push(A);
    left-=used0+mn.length+f.length+g.length+o.length;
  });
  NQ.fx.length=NQ.tx.length=NQ.dd.length=0;
  netPres({s});
}

/* ---------- friend ---------- */
function guestTick(dt){
  const now=performance.now(),N=NET;let h=null;
  for(const pe of N.r.peers()){if(pe.sameTab)continue;const q=pe.presence;if(q&&q.g===N.code&&q.role==='host'){h=q;break}}
  if(h){N.seen=now;N.host=h}
  else if(S.online&&N.slot>=0){
    /* in a game and the host has gone quiet: keep trying for a while, the game is still there when we get back */
    if(now-N.seen>1500){N.recon=N.recon||now;S.banner={txt:`Connection lost. Reconnecting${'.'.repeat(1+((now/450|0)%3))} Esc leaves the game.`,t:0}}
    if(now-N.seen>RECON_MS){leaveOnline(`Lost the connection to game ${N.code}. Press "Rejoin game ${N.code}" to go back in.`,true);return}
  }
  else{
    if(now-N.seen>(SA?15000:6000)){if(N.host&&N.slot>=0){leaveOnline(`Lost touch with game ${N.code}. If it is still open, press "Rejoin game ${N.code}".`,true);return}
      leaveOnline(N.host?'The host left the game.':SA?`Could not reach game ${N.code}. Check the code and that you are all online. Some school or work networks block direct connections between players.`:`No game found with code ${N.code}.`);return}
  }
  /* in a game, only a host we can see right now counts: its last snapshot from before a drop says nothing new */
  const hp=h||!S.online?N.host:null;
  if(hp){
    if(hp.pv!==PROTO){if(S.mode==='title'&&N.lk!=='mismatch'){N.lk='mismatch';renderLobby()}}
    else if(hp.st==='game'&&hp.s&&typeof hp.s==='object'){
      const gi=hp.s.gi&&typeof hp.s.gi==='object'?hp.s.gi:{},sl=MYID in gi?clamp(Number(gi[MYID])|0,0,3):-1;
      if(sl<0){
        /* the host took us for gone; it hands our hero back as soon as it sees us again */
        if(S.online){N.recon=N.recon||now;S.banner={txt:`Reconnecting${'.'.repeat(1+((now/450|0)%3))} Esc leaves the game.`,t:0};
          if(now-N.recon>RECON_MS){leaveOnline(`Could not get back into game ${N.code}. Press "Rejoin game ${N.code}" to try again.`,true);return}}
        else{N.full=1;if(N.lk!=='full'){N.lk='full';renderLobby()}}}
      else{N.full=0;N.slot=sl;if(N.recon){N.recon=0;S.banner={txt:'Back in the game',t:0}}
        if(!S.online)enterGuestGame();
        if(hp.s.q!==N.lastQ){N.lastQ=hp.s.q;N.snapAt=now;try{applySnap(hp.s)}catch(e){console.error(e)}}
        else if(now-(N.snapAt||now)>1500&&S.mode==='play'&&!N.recon)S.banner={txt:'Waiting for the host',t:0}}
    }else if(S.online){newDemo();N.myR=false;netPres({rdy:false});renderLobby();sync()}
    else if(S.mode==='title'){
      const lb=Array.isArray(hp.lb)?hp.lb:[],i=lb.findIndex(a=>Array.isArray(a)&&a[4]===MYID);
      N.slot=i;N.full=i<0&&lb.filter(a=>Array.isArray(a)&&a[0]===1).length>=4?1:0;
      const key=JSON.stringify(lb)+'|'+N.slot+'|'+N.full;if(key!==N.lk){N.lk=key;renderLobby()}
    }
  }
  /* while we are in this host's game or lobby, remember it, so Rejoin can bring us back */
  if(N.host&&N.slot>=0&&!N.recon&&now-N.rjT>3000){N.rjT=now;rjSet(N.code)}
  N.acc+=dt;
  if(N.acc>=1/30){N.acc=0;const patch={},vw=[Math.round(W/zoom),Math.round(H/zoom)];
    if(String(vw)!==String(N.pres.vw))patch.vw=vw;
    const me=S.online&&S.players.find(p=>p.slot===N.slot);
    if(me){const pos=[Math.round(me.x),Math.round(me.y),me.face,Math.round((me.walk%0.5712)*1000),Math.round(me.fx*100),Math.round(me.fy*100)];if(String(pos)!==String(N.pres.pos))patch.pos=pos}
    if(Object.keys(patch).length)netPres(patch)}
}
function enterGuestGame(){
  S=fresh();S.online='guest';S.mode='play';S.players=[];S.next=1;S.lvT=1;S.wave=1;
  const N=NET;N.lastQ=null;N.rd=null;N.gsel=0;N.picked=-1;N.lvk='';N.shk='';N.myR=false;N.pend.clear();N.lastGold=null;N.lastCl=null;
  netPres({rdy:false,pk:null});
  for(const k in touch)delete touch[k];sync();
}
function guestAct(a,i,code){
  const N=NET;if(!N||!S.shop)return;N.seq++;N.acts.push([N.seq,a,i,code||'',S.shop.n]);if(N.acts.length>8)N.acts.shift();netPres({ac:N.acts.slice()});
}
function guestShop(a,i){
  const p=S.players.find(q=>q.slot===NET.slot),sh=S.shop;if(!p||!sh)return;
  if(a==='buy'){const c=sh.st[p.slot]&&sh.st[p.slot][i];if(!c||sh.sold[p.slot][i]||NET.pend.has(sh.n+':'+i))return;const pr=priceOf(p,c);if(PF.gold<pr||bagFull(p,c))return;
    PF.gold-=pr;pfSave();NET.pend.add(sh.n+':'+i);guestAct('buy',i,c);sfx('coin')}
  else if(a==='reroll'){const cost=rerollCost(p);if(PF.gold<cost)return;PF.gold-=cost;pfSave();guestAct('reroll');sfx('gem')}
  else if(a==='sell'){const c=p.bag[i];if(!c)return;PF.gold+=sellOf(c);pfSave();p.bag.splice(i,1);guestAct('sell',i,c);sfx('coin')}
  else if(a==='equip'){const c=p.bag[i];if(c)guestAct('equip',i,c)}
  else if(a==='unequip')guestAct('unequip',i);
  else if(a==='ready'){sh.rdy[p.slot]=!sh.rdy[p.slot];guestAct('ready',sh.rdy[p.slot]?1:0)}
  else if(a==='bell'){const cost=bellCost(S.bell,S.wave);if(PF.gold<cost)return;PF.gold-=cost;PF.bell=1;pfSave();S.bell++;guestAct('bell');sfx('boss')}
  renderShop();
}
const bagFull=(p,c)=>{const it=itemOf(c);if(it.cons)return false;if(it.relic)return !!(p.relic&&!p.relic.h)&&p.bag.length>=10;return !!p.gear[it.sl]&&p.bag.length>=10&&it.t!=='c'};
function setsOf(p){const s={};for(const sl of GSL){const c=p.gear[sl];if(c){const it=itemOf(c);if(it.set)s[it.set]=(s[it.set]||0)+1}}return s}
function applySnap(s){
  const N=NET,now=performance.now(),prev=S.mode,bit=1<<clamp(N.slot|0,0,3);
  const A=(Array.isArray(s.r)?s.r:[]).find(a=>Array.isArray(a)&&(Number(a[2])&bit))||[],cx=Number(A[0])||0,cy=Number(A[1])||0,str=i=>typeof A[i]==='string'?A[i]:'';
  const isNew=s.rd!==N.rd;N.rd=s.rd;
  if(isNew){S.players=[];S.foes=[];S.minions=[];S.fx=[];S.texts=[];S.parts=[];S.cams={};S.t=0;S.xp=0;S.lv=1;N.picked=-1;N.lastGold=null;N.lastCl=null;PF.runs++;pfSave()}
  S.mode=['play','level','pause','over','shop'].includes(s.m)?s.m:'play';
  S.rm=clamp(Number(s.rm)|0,0,RMODE.length-1);
  const ht=(Number(s.t)||0)/10;if(Math.abs(S.t-ht)>0.4)S.t=ht;
  const x=Array.isArray(s.x)?s.x.map(v=>Number(v)||0):[0,1,1,0,1,0];
  if(!isNew&&(x[0]>S.xp||x[2]>S.lv))sfx('gem');
  S.xp=x[0];S.next=Math.max(1,x[1]);S.lv=x[2];S.kills=x[3];S.lvT=x[4];S.pend=x[5];
  const w=Array.isArray(s.w)?s.w.map(v=>Number(v)||0):[1,0,0,1];S.wave=w[0];S.wt=w[1]/10;S.cleared=w[2];S.waveOn=w[3]===1;
  const gd=Number(s.gd)||0;if(N.lastGold===null)N.lastGold=gd;else if(gd>N.lastGold){PF.gold+=gd-N.lastGold;N.lastGold=gd;pfSave();sfx('coin')}S.gold=gd;
  if(N.lastCl===null)N.lastCl=S.cleared;else if(S.cleared>N.lastCl){for(let i=N.lastCl;i<S.cleared&&i<N.lastCl+5;i++)waveDone(i+1);N.lastCl=S.cleared}
  S.bell=clamp(Number(s.bl)|0,0,9999);S.dread=clamp((Number(s.dr)||0)/100,0,DREAD.max);
  S.rew=(Number(s.rw)||100)/100;
  S.team.tether=clamp(Number(s.tt)|0,0,WMAX);S.shake=Math.max(S.shake,Number(s.sh)||0);
  if(Array.isArray(s.bn)&&typeof s.bn[0]==='string'){if(!S.banner||S.banner.txt!==s.bn[0]){S.banner={txt:s.bn[0].slice(0,90),t:(Number(s.bn[1])||0)/10};if(/rises|boss comes/.test(s.bn[0]))sfx('boss')}}
  else S.banner=null;
  S.ev=EVK[(Number(s.ev)|0)-1]||null;
  S.bo=Array.isArray(s.bo)&&BOK[s.bo[0]]?{k:BOK[s.bo[0]],n:Number(s.bo[1])||1,p:Number(s.bo[2])||0,d:Number(s.bo[3])|0,t:Number(s.bo[4])||0}:null;
  {const bf=Array.isArray(s.bf)?s.bf:[0,0,0];S.bf={dmg:Number(bf[0])||0,cdr:Number(bf[1])||0,gold:Number(bf[2])||0}}
  S.pings=(Array.isArray(s.pg)?s.pg.slice(0,8):[]).filter(Array.isArray).map(a=>({s:clamp(Number(a[0])|0,0,3),k:clamp(Number(a[1])|0,0,3),x:Number(a[2])||0,y:Number(a[3])||0,t:(Number(a[4])||0)/10}));
  {const ar=areaOf(S.wave);if(ar!==S.area){if(!isNew&&S.wave>1&&S.mode==='play')toast(`${AREAS[ar].name}: ${AREAS[ar].desc}`,'#d9e6dc');S.area=ar}}
  const ps=[];
  for(const a of (Array.isArray(s.p)?s.p.slice(0,4):[])){
    if(!Array.isArray(a))continue;
    const slot=clamp(Number(a[0])|0,0,3),cls=clamp(Number(a[1])|0,0,CLASSES.length-1);let p=S.players.find(q=>q.slot===slot);
    if(!p){p=mkP(slot,cls,Number(a[2])||0,{meta:slot===N.slot?metaOf():{a:{},t:{}}});p.y=Number(a[3])||0}
    p.cls=cls;p.tx=Number(a[2])||0;p.ty=Number(a[3])||0;
    const hp=Number(a[6])||0;if(slot===N.slot&&!isNew&&hp<p.hp-0.5){sfx('ouch');S.shake=Math.max(S.shake,5)}
    p.hp=hp;p.max=Math.max(1,Number(a[7])||1);p.down=a[8]===1;p.rev=(Number(a[9])||0)/100;p.inv=a[10]===1?0.1:0;
    p.w={};const wc=String(a[11]||'');for(let i=0;i+1<wc.length;i+=2){const id=WIDS[r1(wc,i)],v=r1(wc,i+1);if(id)p.w[id]={lv:clamp(v&15,1,WMAX),evo:v&16?1:0,cd:0}}
    p.pas={};const pc=String(a[12]||'');for(let i=0;i+1<pc.length;i+=2){const id=PIDS[r1(pc,i)];if(id)p.pas[id]={lv:r1(pc,i+1),v:0}}
    p.tal={};const tc=String(a[13]||'');for(let i=0;i+1<tc.length;i+=2){const id=TKEYS[r1(tc,i)];if(id)p.tal[id]=clamp(r1(tc,i+1),1,TAL[id].max)}
    p.spd=clamp(Number(a[14])||160,60,500);const fl=Number(a[15])|0;p.bot=!!(fl&1);p.lost=!!(fl&2);p.arc=!!(fl&4);p.au=Number(a[16])|0;
    p.og=[Number(a[17])|0,Number(a[18])||0];p.lr=Number(a[19])||265;p.ar=(Number(a[20])||100)/100;p.sh=Number(a[21])||0;
    const ms=String(a[22]||'');p.ms=[];for(let i=0;i+2<ms.length;i+=3){const k=SUMS[r1(ms,i)];if(k)p.ms.push([k,r1(ms,i+1),r1(ms,i+2)])}
    p.relic=Array.isArray(a[23])&&RLK[a[23][0]]?{id:RLK[a[23][0]],k:Number(a[23][1])|0,h:a[23][2]===1,code:p.relic&&p.relic.code}:null;
    p.kills=Number(a[24])||0;p.dmg=Number(a[25])||0;
    p.syn={};const sy=String(a[26]||'');for(let i=0;i<sy.length;i++){const k=SYNK[r1(sy,i)];if(k)p.syn[k]=1}
    p.rr=Number(a[27])|0;
    if(slot!==N.slot){p.face=a[4]<0?-1:1;p.walk=(Number(a[5])||0)/1000}
    ps.push(p);
  }
  S.players=ps.sort((a,b)=>a.slot-b.slot);
  const oldM=new Map();for(const m of S.minions)oldM.set(m.id,m);
  const msn=[],ms=str(7);
  for(let i=0;i+9<=ms.length;i+=9){const id=r3(ms,i),fl=r1(ms,i+3),t=MKD[r1(ms,i+4)]||'moss',tx=r2(ms,i+5)-2048+cx,ty=r2(ms,i+7)-2048+cy;
    let m=oldM.get(id);if(!m||m.t!==t)m={mn:1,id,t,o:fl&3,x:tx,y:ty,r:MT[t].r,ph:(id*0.37%1)*TAU,fl:0,lg:0,face:1,tg:0};
    m.tx=tx;m.ty=ty;m.o=fl&3;if(fl&4)m.fl=0.08;if((fl&8)&&m.lg<=0)m.lg=0.16;m.face=fl&16?-1:1;m.evo=fl&32?1:0;msn.push(m)}
  S.minions=msn;
  const old=new Map();for(const e of S.foes)old.set(e.id,e);
  const bmap=new Map();for(const b of (Array.isArray(s.bs)?s.bs:[]))if(Array.isArray(b))bmap.set(Number(b[0]),b);
  const emap=new Map();for(const b of (Array.isArray(s.el)?s.el:[]))if(Array.isArray(b))emap.set(Number(b[0]),b);
  const fs=[],f=str(8);
  for(let i=0;i+9<=f.length;i+=9){
    const id=r3(f,i),fl=r1(f,i+3),st=r1(f,i+4),k=KIND[fl&7]||'shade',tx=r2(f,i+5)-2048+cx,ty=r2(f,i+7)-2048+cy;
    let e=old.get(id);
    if(!e||e.k!==k)e={id,k,x:tx,y:ty,r:FOES[k].r,ph:(id*0.618%1)*TAU,fl:0,hp:1,max:1,elite:false,boss:k==='boss',vx:0,vy:0};
    e.tx=tx;e.ty=ty;e.elite=!!(fl&8);e.gr=!!(fl&32);if(fl&16)e.fl=0.08;
    e.bn=st&1?1:0;e.pn=st&2?1:0;e.ch=st&4?1:0;e.fz=st&8?1:0;e.sk=st&16?1:0;e.blT=st&32?1:0;
    const el=emap.get(id);
    if(el){e.nm=String(el[1]||'').slice(0,20);e.tr=String(el[2]||'').split('').map(ch=>ETK[B64I[ch]]).filter(Boolean);e.hf=(Number(el[3])||0)/100}
    e.r=FOES[k].r*(e.elite?1.45*(e.tr&&e.tr.includes('huge')?1.2:1):1);
    const b=bmap.get(id);if(e.boss){e.bv=b?clamp(Number(b[1])|0,0,2):0;e.hf=b?(Number(b[2])||0)/1000:1;e.ds=b&&(b[3]||b[4])?1:0;e.dx=b?(Number(b[3])||0)/100:0;e.dy=b?(Number(b[4])||0)/100:0}
    fs.push(e);
  }
  /* bosses out of sight still get their health bar and an arrow at the edge of the screen */
  for(const [id,b] of bmap){if(fs.some(e=>e.id===id)||b.length<7)continue;const bx=Number(b[5])||0,by=Number(b[6])||0;
    let e=old.get(id);if(!e||e.k!=='boss')e={id,k:'boss',x:bx,y:by,r:FOES.boss.r,ph:0,fl:0,hp:1,max:1,elite:false,boss:true,vx:0,vy:0};
    e.tx=bx;e.ty=by;e.far=1;e.bv=clamp(Number(b[1])|0,0,2);e.hf=(Number(b[2])||0)/1000;e.ds=0;fs.push(e)}
  S.foes=fs;
  const gs=[],g=str(9);
  for(let i=0;i+5<=g.length;i+=5){const t=r1(g,i),x2=r2(g,i+1)-2048+cx,y2=r2(g,i+3)-2048+cy;
    if(t>=5){const c2=t===9?'#ff5d7a':t>=10?(SETS[SETK[t-10]]||SETS.rime).c:RAR[clamp(t-5,0,3)].c;gs.push({x:x2,y:y2,k:'item',r:clamp(t-5,0,3),c:c2})}
    else gs.push({x:x2,y:y2,k:t===3?'heart':t===4?'gold':'xp',v:[1,5,20,0,1][t]||1})}
  S.gems=gs;
  const pl=str(6),pools=[];
  for(let i=0;i+8<=pl.length;i+=8)pools.push({k:POOLK[r1(pl,i)]||'poison',x:r2(pl,i+1)-2048+cx,y:r2(pl,i+3)-2048+cy,r:r1(pl,i+5)*4,t:r1(pl,i+6)/10,life:r1(pl,i+7)/10});
  S.pools=pools;
  S.objs=objParse(str(11),cx,cy);
  const ss=[],o=str(10);
  for(let i=0;i+7<=o.length;i+=7){const v=r3(o,i),k=SHOTK[v&15]||'bolt',c2=((v>>4)&7)-1,a=(v>>7)/128*TAU,sp=SHOTS[k]||0,sx=r2(o,i+3)-2048+cx,sy=r2(o,i+5)-2048+cy;
    ss.push({k,c:c2,sx,sy,x:sx,y:sy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,r:k==='cres'?24:6,t0:now})}
  S.shots=ss;
  for(const a of (Array.isArray(A[3])?A[3].slice(0,18):[])){
    if(!Array.isArray(a))continue;const n=a.map(v=>Number(v)||0);
    if(n[0]===0)S.fx.push({k:'arc',x:n[1]+cx,y:n[2]+cy,a:n[3]/100,r:n[4],h:n[5]/100,b:n[6]===1,c:n[7],t:0,life:0.22});
    else if(n[0]===1)S.fx.push({k:'ring',x:n[1]+cx,y:n[2]+cy,r:n[3],c:n[4],t:0,life:0.45});
    else if(n[0]===2){const pts=[];for(let j=2;j+1<n.length&&pts.length<20;j+=2)pts.push([n[j]+cx,n[j+1]+cy]);S.fx.push({k:'zap',pts,c:n[1],t:0,life:0.2})}
    else if(n[0]===3)S.fx.push({k:'burst',x:n[1]+cx,y:n[2]+cy,r:n[3],c:n[4],t:0,life:0.4});
    else if(n[0]===4)S.fx.push({k:'sky',x:n[1]+cx,y:n[2]+cy,r:n[3],c:n[4],t:0,life:0.3});
    else if(n[0]===6)S.fx.push({k:'cone',x:n[1]+cx,y:n[2]+cy,a:n[3]/100,r:n[4],c:n[5],t:0,life:0.3});
  }
  if(S.fx.length>50)S.fx.splice(0,S.fx.length-50);
  const t=str(4);let hits=0;
  for(let i=0;i+8<=t.length;i+=8){const cc=r1(t,i+4)-6,v=r3(t,i+5);
    if(S.texts.length<70)S.texts.push({x:r2(t,i)-2048+cx,y:r2(t,i+2)-2048+cy,v:v>=262100?TXW[v-262100]||'':v,t:0,c:cc});if(cc!==-2)hits++}
  if(hits)sfx('hit');
  const d=str(5);
  for(let i=0;i+5<=d.length;i+=5){const k=KIND[r1(d,i)]||'shade',px=r2(d,i+1)-2048+cx,py=r2(d,i+3)-2048+cy;
    if(S.parts.length<PCAP)for(let j=0;j<(k==='boss'?40:5);j++)S.parts.push({x:px,y:py,vx:rand(-120,120),vy:rand(-150,60),t:0,life:rand(0.3,0.6),c:PARTC[k],s:rand(2,4)})}
  if(S.mode==='level'&&Array.isArray(s.ch)){
    if(s.pr!==S.pr){S.pr=s.pr;N.gsel=0}
    const my=S.players.findIndex(p=>p.slot===N.slot);
    S.choices=s.ch.slice(0,4).map((c,ci)=>({opts:(Array.isArray(c)&&Array.isArray(c[0])?c[0]:[]).slice(0,3).map(parseOpt),sel:ci===my?N.gsel:0,done:(Array.isArray(c)&&c[1]===1)||(ci===my&&N.picked===S.pr),leg:Array.isArray(c)&&c[2]===1}));
    const key=JSON.stringify(s.ch)+'|'+N.gsel+'|'+N.picked+'|'+S.pr;
    if(key!==N.lvk||prev!=='level'){N.lvk=key;renderLevel()}
    if(PF.set.auto)guestAuto();
  }
  if(S.mode==='shop'&&s.sh&&typeof s.sh==='object'){
    const o2=s.sh,n=Number(o2.n)|0;if(!S.shop||S.shop.n!==n){N.pend.clear();UI.tab=UI.tab||'wares'}
    const sh={n,st:[],sold:[],rdy:[],rr:[]};
    for(const p of S.players){const k=p.slot,st=o2.st&&Array.isArray(o2.st[k])?o2.st[k].filter(c=>typeof c==='string').slice(0,STOCKN):[];
      sh.st[k]=st;sh.sold[k]=String(o2.so&&o2.so[k]||'').split('').map(ch=>ch==='1');sh.rdy[k]=!!(o2.rd&&o2.rd[k]);sh.rr[k]=Number(o2.rr&&o2.rr[k])|0;
      const ge=o2.ge&&Array.isArray(o2.ge[k])?o2.ge[k]:[];p.gear={};GSL.forEach((sl,i)=>{if(typeof ge[i]==='string'&&ge[i])p.gear[sl]=ge[i]});
      p.bag=o2.bg&&Array.isArray(o2.bg[k])?o2.bg[k].filter(c=>typeof c==='string').slice(0,10):[];
      const rl=o2.rl&&o2.rl[k];if(Array.isArray(rl)&&typeof rl[0]==='string'){const it=itemOf(rl[0]);if(it.relic)p.relic={id:it.relic,code:rl[0],k:Number(rl[1])|0,h:rl[2]===1}}
      p.sets=setsOf(p)}
    for(const key of [...N.pend]){const [nn,ii]=key.split(':').map(Number);if(nn!==n||sh.sold[N.slot]&&sh.sold[N.slot][ii])N.pend.delete(key)}
    if(Array.isArray(o2.gf)){N.gseen=N.gseen||new Set();
      for(const g2 of o2.gf){if(!Array.isArray(g2))continue;const [id,to,amt,from]=g2.map(v=>Number(v)|0),gk=n+':'+id;if(to!==N.slot||N.gseen.has(gk))continue;
        N.gseen.add(gk);const v=clamp(amt,0,250);PF.gold+=v;pfSave();toast(`P${from+1} gave you ${v} gold`,'#ffd76a');S.banner={txt:`P${from+1} gave you ${v} gold`,t:0};sfx('coin')}}
    S.shop=sh;
    const key=JSON.stringify(o2)+'|'+UI.tab+'|'+[...N.pend].join();
    if(key!==N.shk||prev!=='shop'){N.shk=key;renderShop()}
  }else if(S.mode!=='shop')S.shop=null;
  if(S.mode==='over'&&prev!=='over'&&Array.isArray(s.es)){setBest();pfSave();
    renderEnd(s.es.slice(0,4).filter(Array.isArray).map(a=>[clamp(Number(a[0])|0,0,3),clamp(Number(a[1])|0,0,CLASSES.length-1),Number(a[2])||0,Number(a[3])||0,String(a[4]||'').slice(0,400),a[5]===1?1:0,...[6,7,8,9,10].map(j=>Number(a[j])||0)]))}
  if(S.mode!==prev){if(S.mode==='level')sfx('level');if(S.mode==='over')sfx('down');if(S.mode==='shop'){UI.tab='wares';renderShop();sfx('level')}sync()}
}
/* auto-pick on a friend's computer: choose for your own hero the way an AI helper would */
function guestAuto(){
  if(S.online!=='guest'||S.mode!=='level'||!S.choices||!PF.set.auto)return;
  const ci=S.players.findIndex(p=>p.slot===NET.slot),c=S.choices[ci],p=S.players[ci];
  if(!c||c.done||!c.opts.length||NET.picked===S.pr)return;const i=botPick(p,c.opts);pickNote(p,c.opts[i]);guestPick(ci,i);
}
function guestPick(ci,i){
  const c=S.choices&&S.choices[ci];if(!c||c.done||!isMine(ci)||!c.opts[i])return;
  NET.picked=S.pr;NET.gsel=i;c.done=true;netPres({pk:{r:S.pr,i}});sfx('gem');renderLevel();
}
function guestReroll(ci){
  const c=S.choices&&S.choices[ci],p=S.players[ci];if(!c||c.done||!isMine(ci)||!p||p.rr<=0)return;
  NET.rqn++;netPres({rq:{r:S.pr,n:NET.rqn}});
}
function guestSim(dt){
  const now=performance.now(),me=S.players.find(p=>p.slot===NET.slot);
  if(S.mode==='play'){
    S.t+=dt;
    for(const q of S.pings)q.t+=dt;
    tipTick(dt);
    if(me){me.inv-=dt;if(!me.down){const [mx,my]=readMove(me),m=Math.hypot(mx,my);
      if(m>0.05&&!me.pw){const sp=(me.spd||160)*zoneSpd(me);me.x+=mx*sp*dt;me.y+=my*sp*dt;me.fx=mx/m;me.fy=my/m;if(Math.abs(mx)>0.15)me.face=mx>0?1:-1;me.walk+=dt*m}}}
  }
  decay(dt);
  const k=Math.min(1,dt*14);for(const p of S.players)if(p!==me&&p.tx!==undefined){p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}
  if(me&&S.mode!=='play'&&me.tx!==undefined){me.x+=(me.tx-me.x)*k;me.y+=(me.ty-me.y)*k}
  const kf=Math.min(1,dt*12);for(const e of S.foes){e.x+=(e.tx-e.x)*kf;e.y+=(e.ty-e.y)*kf;e.fl-=dt}
  for(const m of S.minions){m.x+=(m.tx-m.x)*kf;m.y+=(m.ty-m.y)*kf;m.fl-=dt;m.lg-=dt}
  for(const q of S.shots){const a=(now-q.t0)/1000;q.x=q.sx+q.vx*a;q.y=q.sy+q.vy*a}
  for(const q of S.pools)q.t+=dt;
  byId.clear();for(const e of S.foes)byId.set(e.id,e);
  if(S.players.length)camFollow(dt);
}

/* ===== 12-main.js ===== */
/* ---------- audio ---------- */
let AC=null,muted=false;const lastS={};
try{muted=localStorage.getItem('lanternfall-mute')==='1'}catch(e){}
function audioOn(){try{if(!AC){const A=window.AudioContext||window.webkitAudioContext;if(A)AC=new A()}if(AC&&AC.state==='suspended')AC.resume()}catch(e){}}
const SFX={hit:['square',220,110,0.05,0.02],gem:['sine',900,1400,0.06,0.03],swing:['triangle',300,140,0.09,0.04],zap:['sawtooth',1200,500,0.06,0.015],
  twang:['triangle',520,300,0.06,0.03],nova:['sine',200,600,0.25,0.06],level:['triangle',523,1046,0.35,0.07],ouch:['sawtooth',160,70,0.16,0.06],
  down:['sine',320,70,0.6,0.08],revive:['triangle',392,784,0.3,0.07],boss:['sawtooth',70,45,1.0,0.09],heal:['sine',600,900,0.15,0.05],
  coin:['sine',1300,1900,0.07,0.025],ping:['sine',880,1320,0.14,0.06],ice:['triangle',1500,900,0.08,0.025],thunder:['sawtooth',140,40,0.3,0.05],lob:['triangle',420,260,0.08,0.03]};
const GAP={hit:0.045,gem:0.035,zap:0.06,twang:0.05,swing:0.05,coin:0.04,ice:0.06,thunder:0.08,lob:0.06};
function sfx(k){
  if(muted||!AC||!S||S.demo)return;const now=AC.currentTime;
  if(now-(lastS[k]||0)<(GAP[k]||0.02))return;lastS[k]=now;
  const [type,f0,f1,dur,vol]=SFX[k];
  try{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,now);o.frequency.exponentialRampToValueAtTime(f1,now+dur);
    g.gain.setValueAtTime(vol,now);g.gain.exponentialRampToValueAtTime(0.0001,now+dur);o.connect(g).connect(AC.destination);o.start(now);o.stop(now+dur+0.02)}catch(e){}
}
function toggleMute(){
  muted=!muted;try{localStorage.setItem('lanternfall-mute',muted?'1':'0')}catch(e){}musVol();
  const b=$('#bSnd');b.textContent=muted?'Sound off':'Sound on';b.setAttribute('aria-pressed',String(!muted));
}

/* ---------- input: two keyboard halves and up to four gamepads ---------- */
const keys=new Set(),touch={};let PADS=[];const padPrev=[{},{},{},{}];
const KEYS=[{u:'KeyW',d:'KeyS',l:'KeyA',r:'KeyD'},{u:'ArrowUp',d:'ArrowDown',l:'ArrowLeft',r:'ArrowRight'}];
const KMAP={KeyW:['k0','up'],KeyS:['k0','down'],KeyA:['k0','left'],KeyD:['k0','right'],Space:['k0','ok'],ArrowUp:['k1','up'],ArrowDown:['k1','down'],ArrowLeft:['k1','left'],
  ArrowRight:['k1','right'],Enter:['k1','ok'],NumpadEnter:['k1','ok'],Escape:[null,'pause'],KeyP:[null,'pause'],KeyM:[null,'mute'],
  KeyQ:['k0','ping'],ShiftRight:['k1','ping'],Slash:['k1','ping']};
function menu(dev,a){
  if(a==='mute'){toggleMute();return}
  if(a==='ping'){pingOpen(dev);return}
  if(a==='pause'){if(S.mode==='play')setPause(true);else if(S.mode==='pause')setPause(false);else if(S.mode==='title'&&UI.metaOpen)closeMeta();return}
  if(!dev)return;
  if(S.mode==='title'){if(!UI.metaOpen)lobbyKey(dev,a)}
  else if(S.mode==='level')levelKey(dev,a);
  else if(S.mode==='over'&&a==='ok')again();
  else if(S.mode==='pause'&&a==='ok')setPause(false);
  else if(S.mode==='shop'&&a==='ok'){const hs=S.players.filter(isLocal),p=hs.length<2?hs[0]:hs.find(q=>q.dev===dev);if(!p)return;
    if(S.online==='guest')guestShop('ready');else{shopAct(p.slot,'ready');if(S.mode==='shop')renderShop()}}
}
addEventListener('keydown',e=>{
  audioOn();
  if(e.code==='F11'&&window.lfDesktop&&window.lfDesktop.toggleFullScreen){e.preventDefault();window.lfDesktop.toggleFullScreen();return}
  const m=KMAP[e.code];if(!m)return;
  if(e.target&&e.target.closest&&e.target.closest('input,textarea'))return;
  if(m[1]==='ok'&&e.target&&e.target.closest&&e.target.closest('button'))return;
  e.preventDefault();keys.add(e.code);if(!e.repeat)menu(m[0],m[1]);
});
addEventListener('keyup',e=>{keys.delete(e.code);const m=KMAP[e.code];if(m&&m[1]==='ping')pingClose(m[0])});
addEventListener('blur',()=>{keys.clear();if(S)for(const p of S.players)p.pw=null});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.mode==='play'&&!S.online)setPause(true)});
function pollPads(){
  let list=[];try{list=[...(navigator.getGamepads?navigator.getGamepads():[])]}catch(e){}
  PADS=[0,1,2,3].map(i=>list[i]||null);
  PADS.forEach((gp,i)=>{if(!gp){padPrev[i]={};return}const b=k=>!!(gp.buttons[k]&&gp.buttons[k].pressed);
    const st={ok:b(0),up:b(12)||gp.axes[1]<-0.6,down:b(13)||gp.axes[1]>0.6,left:b(14)||gp.axes[0]<-0.6,right:b(15)||gp.axes[0]>0.6,pause:b(9),ping:b(3)};
    for(const a in st)if(st[a]&&!padPrev[i][a])menu(a==='pause'?null:'g'+i,a);
    if(!st.ping&&padPrev[i].ping)pingClose('g'+i);padPrev[i]=st});
}
const ptr=e=>{const r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
cv.addEventListener('pointerdown',e=>{
  audioOn();if(e.pointerType==='mouse'||S.mode!=='play')return;
  const hs=S.players.filter(isLocal);if(!hs.length)return;
  const [x,y]=ptr(e),vw=viewList().find(v=>v.p&&isLocal(v.p)&&x>=v.x&&x<v.x+v.w&&y>=v.y&&y<v.y+v.h),slot=vw?vw.p.slot:hs[clamp(Math.floor(x/W*hs.length),0,hs.length-1)].slot;
  touch[e.pointerId]={slot,ox:x,oy:y,x,y,mx:0,my:0};try{cv.setPointerCapture(e.pointerId)}catch(err){}e.preventDefault();
});
cv.addEventListener('pointermove',e=>{
  const t=touch[e.pointerId];if(!t)return;const [x,y]=ptr(e),R=48;let dx=x-t.ox,dy=y-t.oy;const d=Math.hypot(dx,dy);
  if(d>R){t.ox+=dx/d*(d-R);t.oy+=dy/d*(d-R);dx=x-t.ox;dy=y-t.oy}
  t.x=x;t.y=y;t.mx=dx/R;t.my=dy/R;
});
const endTouch=e=>{delete touch[e.pointerId]};
cv.addEventListener('pointerup',endTouch);cv.addEventListener('pointercancel',endTouch);

const blurAfter=fn=>e=>{audioOn();fn(e);if(e.currentTarget&&e.currentTarget.blur)e.currentTarget.blur()};
$('#slots').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audioOn();lobbyAct(+b.closest('.slot').dataset.s,b.dataset.a,b.dataset.k)});
$('#lvCols').addEventListener('click',e=>{const r=e.target.closest('[data-a=reroll]');if(r){reroll(+r.dataset.c);return}const b=e.target.closest('.opt');if(!b||!isMine(+b.dataset.c))return;choose(+b.dataset.c,+b.dataset.i)});
$('#shWho').addEventListener('click',e=>{const b=e.target.closest('[data-who]');if(!b)return;UI.who=+b.dataset.who;renderShop()});
$('#shTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;UI.tab=b.dataset.tab;renderShop()});
$('#shBody').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;audioOn();
  const a=b.dataset.a,i=b.dataset.i===undefined?undefined:+b.dataset.i;
  if(['buy','reroll','equip','unequip','sell','bell'].includes(a)){if(S.online==='guest')guestShop(a,i);else shopAct(UI.who,a,i)}
  else if(a==='gift'){const v=Number(b.dataset.v)|0;if(S.online==='guest'){if(PF.gold<v)return;PF.gold-=v;pfSave();guestAct('gift',i,String(v));sfx('coin')}else shopAct(UI.who,'gift',i,String(v))}
  else if(a.startsWith('give')){const me=S.online==='guest'?NET.slot:UI.who,p=S.players.find(q=>q.slot===me);if(!p||!p.bag[i])return;
    if(S.online==='guest')guestAct(a,i,p.bag[i]);else shopAct(me,a,i,p.bag[i])}
  else metaAct(a,b.dataset.id);
  if(S.mode==='shop')renderShop()});
$('#shReady').addEventListener('click',e=>{const b=e.target.closest('[data-a=ready]');if(!b)return;audioOn();
  if(S.online==='guest')guestShop('ready');else{shopAct(+b.dataset.who,'ready');if(S.mode==='shop')renderShop()}});
$('#mTabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;UI.meta=b.dataset.tab;renderMeta()});
$('#mBody').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled||b.getAttribute('aria-disabled')==='true')return;audioOn();metaAct(b.dataset.a,b.dataset.id);renderMeta()});
$('#mClose').addEventListener('click',blurAfter(closeMeta));
document.querySelectorAll('#tMenu [data-meta]').forEach(b=>b.addEventListener('click',blurAfter(()=>openMeta(b.dataset.meta))));
$('#tMode').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b||b.disabled)return;audioOn();PF.rm=clamp(+b.dataset.rm|0,0,RMODE.length-1);pfSave();
  if(NET&&NET.role==='host')netPres({rm:PF.rm});renderLobby()});
$('#bPause').addEventListener('click',blurAfter(()=>setPause(S.mode==='play')));
$('#bSnd').addEventListener('click',blurAfter(toggleMute));
$('#bMus').addEventListener('click',blurAfter(toggleMusic));
$('#lvAuto').addEventListener('click',blurAfter(()=>{audioOn();toggleAuto()}));
$('#pRes').addEventListener('click',blurAfter(()=>setPause(false)));
$('#pRe').addEventListener('click',blurAfter(again));
$('#pQuit').addEventListener('click',blurAfter(()=>{if(S.online==='guest')leaveOnline();else endGame()}));
$('#eA').addEventListener('click',blurAfter(again));
$('#eC').addEventListener('click',blurAfter(toTitle));
$('#oHost').addEventListener('click',blurAfter(hostOnline));
$('#oJoin').addEventListener('submit',e=>{e.preventDefault();audioOn();joinOnline($('#oCode').value);$('#oCode').blur()});
$('#oList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;audioOn();joinOnline(b.dataset.code,!!b.dataset.rj)});
$('#oLeave').addEventListener('click',blurAfter(()=>leaveOnline()));
if(muted){muted=false;toggleMute()}
musBtn();autoBtn();

/* ---------- desktop apps ----------
   Installed from Claude, the game gets its own window and icon. The standalone Windows app shows its
   version and offers a restart once an update has downloaded. */
function initStandalone(){
  const D=window.lfDesktop;if(!D)return;
  const box=$('#appBox'),b=$('#bApp'),msg=$('#appMsg');
  b.hidden=true;b.addEventListener('click',()=>D.restart());
  const q=$('#bQuit');if(q&&D.quit){q.hidden=false;q.addEventListener('click',()=>D.quit())}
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

/* ---------- loop and boot ---------- */
let last=0,bgTimer=0;
/* Auto graphics: when frames keep coming slowly, draw lighter; when they come easily for a long while, try fuller again.
   A step back up that brings the slowness back waits longer each time. */
const PERF={ema:16.7,down:0,up:0,hold:0,fails:0};
function perfTick(ms){
  const m=PF.set.gfx|0;if(m){setGQ(m===1?0:2);return}
  if(document.hidden||S.mode!=='play'||ms<=0||ms>250)return;
  const P=PERF,now=performance.now();P.ema+=(ms-P.ema)*0.06;
  if(P.ema>23){P.up=0;P.down+=ms;if(P.down>2500&&GQ<2){setGQ(GQ+1);P.down=0;P.ema=16.7;if(now<P.hold+30000)P.fails++;P.hold=now+45000*(1+P.fails)}}
  else{P.down=Math.max(0,P.down-ms*0.5);if(P.ema<17.5&&GQ>0&&now>P.hold){P.up+=ms;if(P.up>15000){setGQ(GQ-1);P.up=0;P.hold=now}}else P.up=0}
}
function tick(now,draw){
  if(draw)perfTick(now-last);
  const dt=Math.min(0.05,Math.max(0,(now-last)/1000));last=now;
  pollPads();
  if(S.demo&&S.t>150&&S.mode==='title')newDemo();
  if(S.online==='guest')guestSim(dt);
  else if(S.mode==='play'||S.mode==='title'){if(dt>0.034){step(dt/2);if(S.mode==='play'||S.mode==='title')step(dt/2)}else step(dt)}
  else if(S.mode==='shop'||S.mode==='over'){S.t+=dt;decay(dt);camFollow(dt)}
  if(S.mode==='title'&&L.count>0){L.count-=dt;status();if(L.count<=0)startGame()}
  if(NET)netTick(dt);
  if(draw){render();musTick()}
}
function frame(now){if(!document.hidden||!bgTimer)tick(now,true);requestAnimationFrame(frame)}
/* a host whose window is hidden keeps the game running for the others */
document.addEventListener('visibilitychange',()=>{
  clearInterval(bgTimer);bgTimer=0;
  if(document.hidden&&NET&&NET.role==='host')bgTimer=setInterval(()=>tick(performance.now(),false),33);
});
function start(data){
  try{if(data&&data.S&&data.S.v===5&&Array.isArray(data.S.players)&&data.S.players.length&&!data.S.online&&!data.S.demo){S=data.S;if(data.L&&data.L.slots&&data.L.slots.length===4)L=data.L;L.count=0;
    if(S.mode==='play')S.mode='pause';if(S.mode==='level'&&!S.choices)S.mode='play';if(S.mode==='shop'&&!S.shop)openShop()}}catch(e){S=null}
  if(!S)newDemo();
  renderLobby();if(S.mode==='level')renderLevel();if(S.mode==='over')renderEnd();if(S.mode==='shop')renderShop();sync();
  requestAnimationFrame(t=>{last=t;frame(t)});
  initNet();initDesktop();if(!SA)pfCloud();
}
/* test hook, only when served from this computer during development */
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)||/[?&]lftest\b/.test(location.search))window.__lf={get S(){return S},get L(){return L},get PF(){return PF},get NET(){return NET},
  fn:{startWave,endWave,openShop,closeShop,spawnBoss,spawnFoe,giveItem,itemCode,itemOf,recalc,apply,roll,shopAct,makeElite,hurtPlayer,kill,openLevel,choose,lobbyAct,startGame,metaAct,pfSave,botPick,step,addGold,render,hostOnline,joinOnline,netLobbyAct,leaveOnline,guestPick:typeof guestPick==='function'?guestPick:null,mySlot,heroXp,heroLv,viewList,ptNext,ptWith,ptHas,ptList,ptAct,ptState,bellCost,toggleAuto,musWant,musBuild,musStep,netAreas,waveDone,foeCap,toggleMusic,tick,waveExtras,placeObj,addPing,lightShrine,openChest,bountyWin,awardsHTML,codexHTML,newGame,endGame,renderEnd,pingOpen,pingClose},get PT(){return PT},get VSZ(){return VSZ},get MUS(){return MUS},SONGS};
if(window.claude&&window.claude.hot&&window.claude.hot.snapshot)window.claude.hot.snapshot(()=>({S,L}));
if(window.claude&&window.claude.hot&&window.claude.hot.ready)window.claude.hot.ready(start);else start(window.claude&&window.claude.hot?window.claude.hot.data:{});

})();
