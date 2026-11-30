// Mattehelten – Julekalender: 24 luker fra 1. desember (åpen til og med 6. januar). Barnet velger klassen sin, og hver luke er en kort,
// snill kamp mot et julemonster (5 oppgaver, luke 24: 8) med boss-motoren (boss.js: bossBegin med S.jul, slik review.js gjør med S.troll).
// Alle js-filer deler globalt navnerom (vanlige <script>-tagger i fast rekkefølge, se index.html).
//
// Regler: luke N kan åpnes når datoen er ≥ N. desember (glemte luker kan tas igjen). 24.–30. november: teaser med nedtelling.
// Monsteret gir seg alltid til slutt, og gaven gis uansett, men bare én gang. ❄️ 1–3 etter antall riktige på første forsøk
// (alle → 3, ≥ 80 % → 2, ellers 1); luken kan spilles igjen for flere ❄️. Påvirker ikke stjerner, mestring eller boss.
// Oppgavene: åpne temaer i valgt klasse + de første k temaene (k = 2 + ⌈N/6⌉), uten valgfrie temaer.
// Testmodus: ?jul=N later som det er N. desember 2026. Lagring rulles tilbake når siden lukkes (julRestore).
// Lagring: mh_jul = {year, doors:{N:{stars,day,gift:true}}}; klassen i mh_settings.julGrade. Gavene er PG_ITEMS med jul:N (progression.js).
// Figurer (figures.js, emoji uten dem): monstrene jul1–jul6 og jul24 (figMon), pets rein/snomann/pingvin, stillbildet jul-tre.
// Kroker med typeof-vern: maps.js (banner på klassekartet), boss.js (S.jul), figures.js (julemonster i kamp), progression.js (butikken).
const JUL_ORDER=[13,4,21,9,1,17,6,19,11,2,23,8,15,3,20,7,12,22,10,18,5,14,16,24]; // fast, blandet rekkefølge (samme hvert år)
const JUL_COLS=['#c81d3a','#14803c','#1d5fd1','#b7791f','#7c3aed','#0f8f86','#d9480f'];
const JUL_CONF=['#ff4466','#ffffff','#00c46a','#ffd93d','#bfe9ff'];
const JUL_MONS=[
  {tid:'jul1',emoji:'⛄',name:'Snømannen Snøball',start:'Hoho! Kom an!',
   taunt:'Hoho! Jeg har gjemt gaven i snøen. Svar riktig, så finner du den!',
   hit:['Au! Gulrotnesa mi!','Brrr, du er flink!','Hjelp, jeg smelter!','Snø-uff!'],
   miss:['Hoho, bom! Prøv igjen!','Brrr! Tenk en gang til!','Nesten! Prøv igjen!'],
   ko:'Uff, du er for flink! Her er gaven din! 🎁'},
  {tid:'jul2',emoji:'🍪',name:'Pepperkake-Per',start:'Knask knask! Kom an!',
   taunt:'Knask knask! Jeg har gjemt gaven i bakebollen. Klarer du å finne den?',
   hit:['Au! Det knaket!','Smuler overalt!','Du er rask som en rosin!','Knask… riktig igjen!'],
   miss:['Knask! Bom!','Hihi, prøv igjen!','Nesten! Tenk deg om!'],
   ko:'Knask! Du vant! Her er gaven din! 🎁'},
  {tid:'jul3',emoji:'🐻‍❄️',name:'Isbjørn-ungen',start:'Brumm! Kom an!',
   taunt:'Brumm! Jeg passer på gaven. Vil du leke matte med meg?',
   hit:['Brumm! Du er sterk!','Au, labben min!','Riktig igjen!','Du er kul som is!'],
   miss:['Brumm, bom!','Grrr, prøv igjen!','Nesten! Prøv en gang til!'],
   ko:'Brumm! Du vant! Her er gaven din! 🎁'},
  {tid:'jul4',emoji:'🔴',name:'Glitre-kula',start:'Pling plong! Kom an!',
   taunt:'Pling plong! Jeg henger på juletreet og passer på gaven!',
   hit:['Pling! Det glitret!','Au, jeg snurrer!','Wow, du er god!','Kling klang!'],
   miss:['Pling, bom!','Glitter-bom! Prøv igjen!','Nesten!'],
   ko:'Pling! Du vant! Her er gaven din! 🎁'},
  {tid:'jul5',emoji:'🧝',name:'Nisse-alven',start:'Hihi! Kom an!',
   taunt:'Hihi! Jeg har pakket inn gaven med hundre sløyfer!',
   hit:['Hihi, du er flink!','Oi, sløyfa røk!','Riktig! Nissen blir glad!','Au, lua mi!'],
   miss:['Hihi, bom!','Prøv igjen, du!','Nesten! Tenk deg om!'],
   ko:'Hihi! Du vant! Her er gaven din! 🎁'},
  {tid:'jul6',emoji:'🎁',name:'Pakke-monsteret',start:'Rassel rassel! Kom an!',
   taunt:'Rassel rassel! Hva er inni meg? Svar riktig, så får du se!',
   hit:['Au, papiret revner!','Rassel! Du er god!','Sløyfa løsner!','Oi, lokket letter!'],
   miss:['Rassel, bom!','Hehe, prøv igjen!','Nesten!'],
   ko:'Rassel! Du vant! Jeg åpner meg! 🎁'},
];
const JUL_BOSS={tid:'jul24',emoji:'🎅',name:'Nisse-trollet',start:'Ho ho hå! Kom an!',
  taunt:'Ho ho hå! Pluss-trollet har blitt nisse! Klarer du julaftens store kamp?',
  hit:['Ho ho au!','Skjegget mitt!','Hå hå, du er god!','Nisselua faller av!'],
  miss:['Ho ho, bom!','Hå hå, prøv igjen!','Nesten! Ho ho!'],
  ko:'Ho ho hå! Du er en ekte Julehelt! God jul! 🎄'};
// Dagens mattegåte (dager uten ting i gave): [spørsmål, svar, valg] for 1.–2. (A), 3.–4. (B) og 5.–7. klasse (C)
const JUL_RIDDLES={
  A:{2:['Nissen har 3 pakker. Han får 2 til. Hvor mange pakker har han nå?',5,[4,5,6]],
     3:['Et reinsdyr har 4 bein. Hvor mange bein har 2 reinsdyr?',8,[6,8,10]],
     5:['Du har 6 pepperkaker. Du spiser 2. Hvor mange er igjen?',4,[3,4,5]],
     6:['Hvor mange fingre har to nisser til sammen?',20,[10,15,20]],
     8:['En snømann har 3 knapper. Hvor mange knapper har 3 snømenn?',9,[6,9,12]],
     9:['Det er 10 lys i lysslyngen. 3 er slukket. Hvor mange lyser?',7,[6,7,8]],
     11:['Nissen teller: 2, 4, 6 … Hva sier han så?',8,[7,8,10]],
     12:['Du er på luke 12. Hvor mange luker er det igjen til luke 24?',12,[10,12,14]],
     14:['En pingvin har 2 vinger. Hvor mange vinger har 5 pingviner?',10,[7,10,12]],
     15:['Det er 5 kuler på treet. Katten tar 1. Du henger på 3 nye. Hvor mange kuler nå?',7,[7,8,9]],
     17:['Nissen spiser grøt hver dag i en uke. Hvor mange grøter blir det?',7,[5,7,10]],
     18:['Det henger 8 sokker på peisen. Halvparten er røde. Hvor mange er røde?',4,[2,4,6]],
     20:['Hvor mange ører har 3 nisser?',6,[3,6,9]],
     21:['Tre alver har 2 luer hver. Hvor mange luer er det?',6,[5,6,8]],
     23:['Hvor mange luker er det i julekalenderen?',24,[20,24,25]]},
  B:{2:['Nissen har 4 sekker med 5 gaver i hver. Hvor mange gaver?',20,[9,20,25]],
     3:['Et reinsdyr har 4 bein. Hvor mange bein har 8 reinsdyr?',32,[24,32,36]],
     5:['24 pepperkaker deles likt på 6 barn. Hvor mange får hver?',4,[3,4,6]],
     6:['Det er 7 dager i en uke. Hvor mange dager er det på 3 uker?',21,[14,21,24]],
     8:['Hvor mange fingre har 6 nisser til sammen?',60,[36,60,66]],
     9:['Du har 50 kr. En nisse koster 35 kr. Hvor mye har du igjen?',15,[15,25,85]],
     11:['Juletreet har 9 greiner med 4 kuler på hver. Hvor mange kuler?',36,[32,36,40]],
     12:['Halvparten av 48 lys er blå. Hvor mange er blå?',24,[22,24,26]],
     14:['Nissen pakker 8 gaver i timen. Hvor mange på 6 timer?',48,[42,48,54]],
     15:['56 sokker henger i 7 like rader. Hvor mange i hver rad?',8,[7,8,9]],
     17:['Hvilket tall er 100 mindre enn 1000?',900,[800,900,990]],
     18:['3 reinsdyr spiser 4 gulrøtter hver. Hvor mange gulrøtter?',12,[7,12,16]],
     20:['Hvor mange minutter er en halv time?',30,[15,30,50]],
     21:['En firedel av 20 pepperkaker er hjerter. Hvor mange hjerter?',5,[4,5,10]],
     23:['Hvor mange timer er det i ett døgn?',24,[12,24,60]]},
  C:{2:['Nissen kjører 120 km på 2 timer. Hvor mange km i timen?',60,[40,60,240]],
     3:['En gave koster 80 kr. Den blir 25 % billigere. Hva koster den nå?',60,[55,60,75]],
     5:['Ett kakestykke er 1/8 av kaka. Hvor mange stykker er det i 3 kaker?',24,[11,16,24]],
     6:['Det er −5 grader. Det blir 8 grader varmere. Hvor mange grader er det nå?',3,['−3',3,13]],
     8:['Tre barn får 4, 6 og 8 gaver. Hva er gjennomsnittet?',6,[5,6,18]],
     9:['Nissen har noen pakker. Han får 12 til og har 30. Hvor mange hadde han?',18,[18,22,42]],
     11:['Treet er 2,5 m. Stjerna på toppen er 0,3 m. Hvor høyt blir det?','2,8 m',['2,53 m','2,8 m','3,5 m']],
     12:['En pakke er 6 cm bred og 9 cm lang. Hva er arealet?','54 cm²',['15 cm²','30 cm²','54 cm²']],
     14:['Det er 2 røde kuler for hver 3 grønne. Det er 10 røde. Hvor mange grønne?',15,[12,15,20]],
     15:['10 % av 250 pepperkaker blir spist. Hvor mange er det?',25,[10,25,50]],
     17:['3 alver har 3 sekker hver, med 3 pakker i hver sekk. Hvor mange pakker?',27,[9,27,33]],
     18:['Hvor mange sekunder er 3 minutter?',180,[90,180,300]],
     20:['Du har 200 kr og kjøper 3 gaver til 45 kr. Hvor mye har du igjen?',65,[65,75,155]],
     21:['Hva er halvparten av 3/4?','3/8',['3/8','1/4','3/2']],
     23:['Nissen deler ut 1 000 000 pakker på 10 timer. Hvor mange i timen?','100 000',['10 000','100 000','1 000 000']]},
};
if(typeof BADGES!=='undefined'&&!BADGES.some(b=>b.id==='julehelt')){
  BADGES.push({id:'julehelt',icon:'🎄',name:'Julehelt',desc:'Åpne luke 24 i julekalenderen',secret:true});
  ACHIEVEMENTS.julehelt={icon:'🎄',title:'Julehelt!',sub:'Du åpnet luke 24!'};
}

// ---- Dato og testmodus ----
let julFake=null,julCurN=0,julPend=0,julJust=0; // julFake: testdato (?jul=N); julCurN: luken i popupen; julPend: luke som venter på klassevalg
function julTestDate(search){const m=/[?&]jul=(\d{1,2})(?:&|$)/.exec(String(search||''));const n=m?+m[1]:0;return n>=1&&n<=31?new Date(2026,11,n,12):null;}
try{julFake=julTestDate(location.search);}catch(e){}
// Testmodus lagrer ikke: alt i localStorage rulles tilbake når siden lukkes (som ?boss=N), så en voksen kan prøve
// ?jul=24 på barnets nettbrett uten å åpne lukene på forhånd.
let julSnap=null;
function julRestore(){const s=julSnap;if(!s)return;julSnap=null;try{const now=[];for(let i=0;i<localStorage.length;i++)now.push(localStorage.key(i));
  now.forEach(k=>{if(!Object.prototype.hasOwnProperty.call(s,k))localStorage.removeItem(k);});Object.keys(s).forEach(k=>localStorage.setItem(k,s[k]));}catch(e){}}
if(julFake&&typeof localStorage!=='undefined'&&typeof window!=='undefined'&&window.addEventListener){try{julSnap={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);julSnap[k]=localStorage.getItem(k);}window.addEventListener('pagehide',julRestore);}catch(e){julSnap=null;}}
function julNow(){return julFake?new Date(julFake.getTime()):new Date();}
function julDay(){const d=julNow();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
// {phase:'off'|'tease'|'open', year (desemberåret), today (dagens luke 1–24, 0 = ingen), max (høyeste luke som kan åpnes), days (til 1. des)}
function julInfo(d){
  d=d||julNow();const y=d.getFullYear(),m=d.getMonth(),dd=d.getDate();
  if(m===11)return{phase:'open',year:y,today:dd<=24?dd:0,max:Math.min(dd,24),days:0};
  if(m===0&&dd<=6)return{phase:'open',year:y-1,today:0,max:24,days:0};
  if(m===10&&dd>=24)return{phase:'tease',year:y,today:0,max:0,days:31-dd};
  return{phase:'off',year:y,today:0,max:0,days:0};
}

// ---- Lagring (tåler ødelagt lagring; et nytt år starter med tom kalender) ----
function julState(year){
  const s=mhLoad('mh_jul',null),o=s&&typeof s==='object'&&!Array.isArray(s)?s:{};
  const doors=o.doors&&typeof o.doors==='object'&&!Array.isArray(o.doors)?o.doors:{};
  return +o.year===+year?{year:+year,doors}:{year:+year,doors:{}};
}
function julDoor(st,n){const d=st&&st.doors&&st.doors[n];if(!d||typeof d!=='object'||!d.gift)return null;return{stars:Math.max(0,Math.min(3,Math.round(+d.stars)||0)),day:typeof d.day==='string'?d.day:'',gift:true};}
function julTotal(st){let t=0;for(let n=1;n<=24;n++){const d=julDoor(st,n);if(d)t+=d.stars;}return t;}
function julWaiting(st,info){const w=[];for(let n=1;n<=(info.phase==='open'?info.max:0);n++)if(!julDoor(st,n))w.push(n);return w;}
function julCanOpen(n,info){info=info||julInfo();return info.phase==='open'&&n>=1&&n<=info.max;}

// ---- Luken: oppgaver, monster, gave ----
function julQ(n){return n===24?8:5;}
function julStars(c,q){return c>=q?3:c>=q*.75?2:1;}
function julMon(n){return n===24?JUL_BOSS:JUL_MONS[(n-1)%JUL_MONS.length];}
function julGift(n){return typeof PG_ITEMS!=='undefined'?PG_ITEMS.find(i=>i.jul===n)||null:null;}
function julCoins(n){return 10+(n*7)%11;} // 10–20 🪙 de andre dagene
function julGrade(){const g=parseInt(typeof getSetting==='function'?getSetting('julGrade'):0,10);return g>=1&&g<=7&&CUR[g]?g:0;}
// Åpne temaer i klassen + de første k temaene i læreplanrekkefølge (k = 2 + ⌈N/6⌉), uten valgfrie
function julTopics(g,n){
  const ts=CUR[g]?.topics||[],k=2+Math.ceil(Math.max(1,n)/6);let i0=0;
  return ts.filter((t,i)=>{if(t.optional)return false;return i0++<k||isTopicUnlocked(g,i);});
}
function julRiddle(n,g){const b=g<=2?'A':g<=4?'B':'C',r=JUL_RIDDLES[b][n];return r?{q:r[0],a:String(r[1]),c:r[2].map(String)}:null;}
function julEsc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function julSay(t){if(typeof speak==='function')try{speak(t,{grade:julGrade()||1});}catch(e){}}
function julRM(){try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){return false;}}
function julSnow(s){s=Math.max(0,Math.min(3,s|0));return '❄️'.repeat(s)+'<span class="jul-snow-off">❄️</span>'.repeat(3-s);}
function julToast(i,t,s){if(typeof pgToast==='function')pgToast(i,t,s);julSay(s);}
function julJingle(){[659,659,659,0,659,659,659,0,659,784,523,587,659].forEach((f,i)=>{if(f)setTimeout(()=>tone(f,.14,'triangle',.2),i*120);});}
function julWarm(n){try{const id=typeof figMonId==='function'&&figMonId(julMon(n).tid);if(id&&typeof figWarm==='function')figWarm([figSrcOf(id,'idle'),figSrcOf(id,'au')],1);}catch(e){}}

// ---- Banner på klassekartet (hook: slutten av buildGradeMap) ----
function julDecorate(){
  const info=julInfo();let el=document.getElementById('jul-offer');
  if(info.phase==='off'){if(el&&el.remove)el.remove();return;}
  if(!el){el=document.createElement('button');el.id='jul-offer';el.type='button';}
  const st=julState(info.year),w=julWaiting(st,info),todayReady=!!info.today&&!julDoor(st,info.today);
  let t,s,cls='';
  if(info.phase==='tease'){t='Julekalenderen åpner 1. desember!';s=info.days<=1?'I morgen! 🎅':`Om ${info.days} dager! 🎅`;cls=' tease';}
  else if(todayReady){t=`Julekalender – luke ${info.today} er klar!`;s='Trykk her! 🎁'+(w.length>1?` Ta igjen ${w.length-1} til.`:'');cls=' ready';}
  else if(w.length){t='Julekalender';s=`${w.length} ${w.length===1?'luke venter':'luker venter'}! 🎁`;cls=' ready';}
  else{t='Julekalender';s=`Du har ${julTotal(st)} ❄️`+(info.today&&info.today<24?' · Ny luke i morgen! 🌙':'');}
  el.className='jul-offer'+cls;
  el.innerHTML=`<span class="jul-offer-icon">🎄</span><span class="jul-offer-txt"><b>${t}</b><span>${s}</span></span><span class="jul-offer-go">${info.phase==='tease'?'⏳':'🎁'}</span>`;
  el.onclick=()=>julOpen();
  const ti=document.querySelector('#screen-grades .wm-title');if(ti&&ti.insertAdjacentElement)ti.insertAdjacentElement('afterend',el);
  if(todayReady)julWarm(info.today);
}

// ---- Kalenderskjermen (#screen-jul, lages fra JS første gang) ----
function julScreen(){
  let s=document.getElementById('screen-jul');if(s)return s;
  const col=document.querySelector('.game-col');if(!col)return null;
  s=document.createElement('div');s.id='screen-jul';s.className='screen';
  s.innerHTML=`<div class="jul-wrap">
    <div class="jul-snowfall" aria-hidden="true">${Array.from({length:14},(_,i)=>`<i style="left:${(i*37+11)%97}%;animation-delay:${((i*1.7)%7).toFixed(1)}s;animation-duration:${7+(i%5)}s;font-size:${.7+(i%3)*.3}rem">❄</i>`).join('')}</div>
    <div class="jul-hdr"><button class="back-btn" onclick="julBack()" aria-label="Tilbake">←</button><div class="jul-title">Julekalender${julFake?` <span class="jul-test">🧪 Testmodus (${julFake.getDate()}. des) – ingenting lagres</span>`:''}</div><div class="jul-total" id="jul-total">❄️ 0</div></div>
    <div class="jul-lights" aria-hidden="true">${'<i></i>'.repeat(12)}</div>
    <div class="jul-top"><span class="jul-tree" id="jul-tree">🎄</span><div class="jul-msg" id="jul-msg" onclick="julSay(this.textContent)"></div></div>
    <div class="jul-grid" id="jul-grid"></div>
    <div class="jul-foot"><button type="button" class="jul-gradebtn" id="jul-gradebtn" onclick="julAskGrade()"></button><div class="jul-test" id="jul-test"></div></div>
  </div>`;
  col.appendChild(s);
  return s;
}
function julMsg(info,st){
  const w=julWaiting(st,info),tot=julTotal(st);
  if(info.phase==='tease')return `Kalenderen åpner 1. desember! ${info.days<=1?'I morgen!':`Om ${info.days} dager!`} 🎅`;
  if(info.phase!=='open')return 'Vi ses neste jul! 🎄';
  if(info.today&&!julDoor(st,info.today))return `Luke ${info.today} er klar! Trykk på den! 🎁`+(w.length>1?` Du kan også ta igjen ${w.length-1} ${w.length-1===1?'luke':'luker'}.`:'');
  if(w.length)return `Du kan ta igjen ${w.length} ${w.length===1?'luke':'luker'}! 🎁`;
  if(info.today&&info.today<24)return `Bra jobba! Kom tilbake i morgen for luke ${info.today+1}! 🌙`;
  return `God jul! 🎄 Du har ${tot} ❄️!`;
}
function julRender(){
  const s=julScreen();if(!s)return;
  const info=julInfo(),st=julState(info.year),g=julGrade(),just=julJust;julJust=0;
  const wr=s.querySelector&&s.querySelector('.jul-wrap');if(wr){wr.scrollTop=0;wr.scrollLeft=0;} // en fokusert luke skal aldri dytte innholdet
  document.getElementById('jul-total').textContent=`❄️ ${julTotal(st)}`;
  const tr=document.getElementById('jul-tree');if(tr&&typeof figStill==='function')figStill(tr,'jul-tre'); // juletreet som figur når den finnes
  document.getElementById('jul-msg').textContent=julMsg(info,st);
  document.getElementById('jul-grid').innerHTML=JUL_ORDER.map((n,i)=>{
    const d=julDoor(st,n),open=julCanOpen(n,info),today=n===info.today,it=julGift(n);
    const cls=['jul-door',d?'done':open?'ready':'locked',today&&'today',n===24&&'big',n===just&&'just'].filter(Boolean).join(' ');
    const inner=d?`<span class="jul-dn">${n}</span><span class="jul-dg"${it&&it.slot==='pet'?` data-pet="${it.id}"`:''}>${it?julEsc(it.emoji):'🪙'}</span><span class="jul-ds">${julSnow(d.stars)}</span>`:
      `<span class="jul-dnum">${n}</span>${today?'<span class="jul-dtag">I dag!</span>':open?'':'<span class="jul-dlock">🔒</span>'}`;
    return `<button type="button" class="${cls}" style="--dc:${JUL_COLS[(i*3)%JUL_COLS.length]}" onclick="julTap(${n})" aria-label="Luke ${n}${d?', åpnet':open?', klar':', låst'}">${inner}</button>`;
  }).join('');
  if(typeof figPet==='function'&&s.querySelectorAll)s.querySelectorAll('#jul-grid [data-pet]').forEach(e=>figPet(e,e.getAttribute('data-pet'))); // pets som bilder
  const gb=document.getElementById('jul-gradebtn');gb.textContent=g?`🎒 ${g}. klasse · Bytt`:'🎒 Velg klasse';
  const tt=document.getElementById('jul-test');tt.textContent=julFake?`🧪 Testmodus: ${julFake.getDate()}. desember`:'';
  if(info.today&&!julDoor(st,info.today))julWarm(info.today);
}
// Åpne kalenderen (fra banneret). quiet: tilbake fra en kamp (ikke klassevalg eller opplesing)
function julOpen(quiet){
  const info=julInfo();if(info.phase==='off')return;
  if(!julScreen())return;
  julPopClose();julRender();showScreen('jul');
  if(quiet)return;
  const st=julState(info.year);
  if(!julGrade()){julPend=info.today&&!julDoor(st,info.today)?info.today:0;julAskGrade();return;} // første gang: hvilken klasse?
  julSay(julMsg(info,st));
}
function julBack(){julPopClose();showScreen('grades');if(typeof buildGradeMap==='function')buildGradeMap();}
function julTap(n){
  const info=julInfo(),st=julState(info.year);
  if(julDoor(st,n))return julShowDoor(n);
  if(!julCanOpen(n,info)){
    const b=document.querySelector(`.jul-door[onclick="julTap(${n})"]`);if(b&&!julRM()){b.classList.remove('jul-wiggle');void b.offsetWidth;b.classList.add('jul-wiggle');}
    tone(330,.08,'triangle',.1);
    julToast('🔒',`Luke ${n}`,info.phase==='tease'?'Kalenderen åpner 1. desember! 🎅':`Luke ${n} åpner ${n}. desember!`);return;}
  if(!julGrade()){julPend=n;julAskGrade();return;}
  julIntro(n);
}

// ---- Popup (klassevalg, luke-intro, åpnet luke) ----
function julPop(html,cls){
  let o=document.getElementById('jul-pop');
  if(!o){o=document.createElement('div');o.id='jul-pop';document.body.appendChild(o);}
  o.className='boss-overlay jul-pop show'+(cls?' '+cls:'');o.innerHTML=html;o.scrollTop=0;
  return o;
}
function julPopClose(){const o=document.getElementById('jul-pop');if(o&&o.classList)o.classList.remove('show');}
function julAskGrade(){
  const cur=julGrade()||parseInt(typeof getSetting==='function'?getSetting('startGrade'):1,10)||1;
  julPop(`<div class="boss-tag jul-tag">🎄 JULEKALENDER 🎄</div>
    <div class="boss-name jul-ask-t">Hvilken klasse går du i?</div>
    <div class="boss-rule">Da får du oppgaver som passer for deg! 🎒</div>
    <div class="jul-grades">${[1,2,3,4,5,6,7].map(g=>`<button type="button" class="jul-gbtn${g===cur?' sel':''}" onclick="julSetGrade(${g})" aria-label="${g}. klasse">${g}<small>klasse</small></button>`).join('')}</div>
    <div class="boss-btns"><button class="wp-cancel" onclick="julPopClose();julPend=0">← Tilbake</button></div>`,'ask');
  julSay('Hvilken klasse går du i?');
}
function julSetGrade(g){
  g=+g;if(!(g>=1&&g<=7)||!CUR[g])return;
  setSetting('julGrade',g);tone(880,.06,'sine',.12);julPopClose();julRender();
  const n=julPend;julPend=0;if(n&&julCanOpen(n))julIntro(n);
}
function julIntro(n){
  const m=julMon(n),g=julGrade();if(!g)return;
  julCurN=n;julWarm(n);
  julPop(`<div class="boss-tag jul-tag">🎄 LUKE ${n} 🎄</div>
    <div class="boss-emoji jul-mon" id="jul-mon">${m.emoji}</div>
    <div class="boss-name">${julEsc(m.name)}</div>
    <div class="boss-taunt">${julEsc(m.taunt)}</div>
    <div class="boss-rule">${julQ(n)} oppgaver · ${g}. klasse · Vinn gaven! 🎁</div>
    <div class="boss-btns"><button class="wp-cancel" onclick="julPopClose()">← Ikke nå</button><button class="boss-go" onclick="julGo()">Kjemp! ⚔️</button></div>`,n===24?'big':'');
  if(typeof figMon==='function')figMon(document.getElementById('jul-mon'),g,m.tid,'idle');
  tone(784,.1,'triangle',.15);
  julSay(m.taunt);
}
function julShowDoor(n){
  const info=julInfo(),st=julState(info.year),d=julDoor(st,n);if(!d)return;
  const it=julGift(n),g=julGrade()||1;
  julCurN=n;
  julPop(`<div class="boss-tag jul-tag">🎄 LUKE ${n} 🎄</div>
    <div class="boss-emoji jul-gift-big" id="jul-gift-big">${it?julEsc(it.emoji):'🪙'}</div>
    <div class="boss-name jul-name">${it?julEsc(it.name):`${julCoins(n)} mynter`}</div>
    <div class="jul-snowrow">${julSnow(d.stars)}</div>
    <div class="boss-rule">${d.stars>=3?'Du har alle ❄️ her! 🌟':'Spill igjen for flere ❄️!'}</div>
    ${it?'':julRiddleHTML(n,g)}
    <div class="boss-btns"><button class="wp-cancel" onclick="julPopClose()">← Tilbake</button>${julCanOpen(n,info)&&julGrade()?`<button class="boss-go${d.stars>=3?' gold':''}" onclick="julGo()">🔁 Spill igjen</button>`:''}</div>`);
  if(it&&it.slot==='pet'&&typeof figPet==='function')figPet(document.getElementById('jul-gift-big'),it.id); // pet som bilde
  julSay(it?`Luke ${n}. Du fikk ${it.name}.`:`Luke ${n}.`);
}
function julGo(){const n=julCurN;julPopClose();julFight(n);}

// ---- Dagens mattegåte ----
function julRiddleHTML(n,g){
  const r=julRiddle(n,g);if(!r)return '';
  const cs=r.c.slice();for(let i=cs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cs[i],cs[j]]=[cs[j],cs[i]];}
  return `<div class="jul-riddle" data-n="${n}" data-g="${g}"><div class="jul-riddle-t">🧩 Dagens mattegåte <button type="button" class="jul-rsay" onclick="julRiddleSay(this)" aria-label="Les opp">🔊</button></div>
    <div class="jul-riddle-q">${julEsc(r.q)}</div>
    <div class="jul-riddle-c">${cs.map(c=>`<button type="button" class="jul-rbtn" data-v="${julEsc(c)}" onclick="julRiddleTap(this)">${julEsc(c)}</button>`).join('')}</div>
    <div class="jul-riddle-fb" aria-live="polite"></div></div>`;
}
function julRiddleSay(b){const box=b&&b.closest&&b.closest('.jul-riddle'),r=box&&julRiddle(+box.dataset.n,+box.dataset.g);if(r&&typeof speak==='function')try{speak(r.q,{force:true});}catch(e){}}
function julRiddleTap(b){
  const box=b&&b.closest&&b.closest('.jul-riddle');if(!box)return;
  const r=julRiddle(+box.dataset.n,+box.dataset.g),fb=box.querySelector('.jul-riddle-fb');if(!r)return;
  if(b.getAttribute('data-v')===r.a){
    box.querySelectorAll('.jul-rbtn').forEach(x=>{x.disabled=true;});b.classList.add('right');
    if(fb)fb.textContent='Riktig! 🎉 Du er en gåte-mester!';sndOk();if(!julRM())launch(50,JUL_CONF);julSay('Riktig! Du er en gåte-mester!');
  }else{b.classList.add('wrong');b.disabled=true;if(fb)fb.textContent='Nesten! Prøv en til! 💪';tone(392,.12,'triangle',.1);julSay('Nesten! Prøv en til!');}
}

// ---- Kampen (boss-motoren) ----
function julFight(n){
  const info=julInfo(),g=julGrade();if(!g||!julCanOpen(n,info))return false;
  const ts=julTopics(g,n);if(!ts.length)return false;
  const m=julMon(n),q=julQ(n);
  julPopClose();
  bossBegin(g,ts,m,{q,need:q,tag:'🎄 ',jul:{n,tid:m.tid}});
  setSpeech(`${m.emoji} ${m.start}`);
  return true;
}
// Ta vare på en gave (ingen dobbel i listen)
function julOwn(id){const own=pgOwned();if(!own.includes(id)){own.push(id);localStorage.setItem('mh_shop_owned',JSON.stringify(own));}}
// Resultat (kalles fra showBossResult når S.jul): monsteret har gitt seg, gaven gis første gang, ❄️ lagres (beste beholdes)
function julResult(){
  const J=S.jul||{},n=+J.n,g=S.grade,m=julMon(n),c=bossFirstOk(),q=S.bossQ||julQ(n),stars=julStars(c,q);
  const info=julInfo(),st=julState(info.year),old=julDoor(st,n),first=!old,more=old?Math.max(0,stars-old.stars):stars;
  st.doors[n]={stars:Math.max(old?old.stars:0,stars),day:old&&old.day?old.day:julDay(),gift:true};
  mhSave('mh_jul',st);
  const it=first?julGift(n):null;let coins=0;
  if(first){if(it)julOwn(it.id);else{coins=julCoins(n);prog.coins+=coins;saveProg();renderHUD();}}
  if(first&&n===24)unlockAchievement('julehelt');
  if(prog.coins>=50)unlockAchievement('coins50');if(prog.coins>=100)unlockAchievement('coins100');
  julJust=n;
  const tot=julTotal(st),o=document.getElementById('boss-result');
  o.classList.add('win','jul');
  const em=document.getElementById('br-emoji');
  if(typeof figClear==='function')figClear(em);
  em.className='boss-emoji boss-ko jul-box';em.textContent='🎁';
  const reveal=it?it.emoji:first?'🪙':'❄️';
  setTimeout(()=>{if(o.classList.contains('show')&&S.jul&&S.jul.n===n){em.textContent=reveal;em.classList.add('jul-open');if(it&&it.slot==='pet'&&typeof figPet==='function')figPet(em,it.id);tone(1046,.12,'triangle',.18);}},julRM()?0:800);
  const title=first?(n===24?'God jul, Julehelt! 🎄':`Luke ${n} er åpnet! 🎉`):more?`${more} ${more===1?'ny':'nye'} ❄️! 🎉`:'Bra jobba! 🎉';
  document.getElementById('br-title').textContent=title;
  const eq=pgEquipped(),worn=it&&eq[it.slot]===it.id;
  let gift='';
  if(it)gift=`${it.slot!=='fx'?'<span class="jul-hero" id="jul-hero"></span>':''}<div class="boss-unlock">🎁 Du fikk ${julEsc(it.emoji)} <b>${julEsc(it.name)}</b>!</div>`;
  else if(coins)gift=`<div class="boss-unlock">🎁 Du fikk ${coins} 🪙!</div>`;
  if(first&&n===24)gift+='<div class="boss-unlock">🏅 Nytt merke: Julehelt!</div>';
  document.getElementById('br-sub').innerHTML=`<div class="boss-quote">${m.emoji} «${julEsc(m.ko)}»</div>${gift}
    <div class="jul-snowrow">${julSnow(stars)}</div><div class="jul-tot">Du har <b>${tot}</b> ❄️!</div>`;
  const h=document.getElementById('jul-hero');
  if(it&&h){h.textContent=localStorage.getItem('mh_player')?getCharEmoji(getCharIdx(),curLvl()):getPlayer().emoji;applyHeroDecor(h,{decor:pgDecor(it)});if(typeof figHero==='function')figHero(h,'idle');}
  document.getElementById('br-skills').innerHTML=julGift(n)?'':julRiddleHTML(n,g);
  const rw=[['✅',`${c} av ${q}`],['❄️',`${stars} av 3`]];if(coins)rw.push(['🪙',`+${coins}`]);
  document.getElementById('br-rewards').innerHTML=rw.map(([i,v])=>`<div class="chest-reward"><span class="chest-reward-icon">${i}</span><div class="chest-reward-val">${v}</div></div>`).join('');
  document.getElementById('br-btns').innerHTML=it&&!worn?
    `<button class="wp-cancel" onclick="julExit()">🎄 Kalender</button><button class="boss-go gold" onclick="julWear('${it.id}',this)">✨ Ta på!</button>`:
    `<button class="boss-go gold" onclick="julExit()">🎄 Til kalenderen</button>${stars<3&&julCanOpen(n,info)?'<button class="wp-cancel" onclick="julRetry()">🔁 Flere ❄️</button>':''}`;
  document.getElementById('br-test').classList.toggle('show',false);
  o.classList.add('show');
  if(it&&it.slot==='fx')setTimeout(()=>{if(o.classList.contains('show'))pgPlayFx(pgDecor(it).fx,120);},900);
  else if(!heroVictoryFx(150))launch(150,JUL_CONF);
  julJingle();sidekickReact('celebrate');
  pgBossResult(true,g,false); // PROGRESSION: spilledag, NIVÅ OPP, feiring
  julSay(title.replace(/\d+ nye? ❄️/,'Flere snøfnugg')+(it?` Du fikk ${it.name}!`:coins?` Du fikk ${coins} mynter!`:''));
}
// Ta på gaven med en gang (fra resultatet)
function julWear(id,btn){
  const it=typeof pgItem==='function'?pgItem(id):null;if(!it||!pgOwned().includes(id))return;
  const eq=pgEquipped();eq[it.slot]=id;localStorage.setItem('mh_shop_equipped',JSON.stringify(eq));
  renderHUD();
  const h=document.getElementById('jul-hero');if(h)applyHeroDecor(h);
  if(it.slot==='fx')pgPlayFx(pgDecor(it).fx,100);else if(!julRM())launch(60,JUL_CONF);
  tone(988,.08,'square',.1);setTimeout(()=>tone(1319,.2,'square',.1),80);
  if(btn){btn.textContent='✓ På deg!';btn.disabled=true;}
  julSay(`Nå har du ${it.name}!`);
}
function julExit(){
  document.getElementById('boss-result').classList.remove('show','jul');
  bossCleanup();
  if(!localStorage.getItem('mh_player')){showScreen('chars');return;}
  julOpen(true);
  // Samme rekkefølge som etter bossen: NIVÅ OPP først, så «sterkere»
  if(typeof pgLevelUp==='function'&&curLvl()>pgLvlSeen){pgEvoHeld=pendingEvolution||pgEvoHeld;pendingEvolution=null;pgLevelUp();return;}
  if(pendingEvolution)showEvolution();
}
function julRetry(){
  const n=S.jul&&S.jul.n;
  document.getElementById('boss-result').classList.remove('show','jul');
  bossCleanup();
  if(!n||!julFight(n))julOpen(true);
}
// ← i kampen: tilbake til kalenderen (boss.js rydder etterpå)
document.querySelector('#screen-game .battle-back')?.addEventListener('click',()=>{if(S&&S.boss&&S.jul&&!S.bossOver)julOpen(true);});
