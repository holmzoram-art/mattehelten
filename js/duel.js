// Mattehelten – «Utfordre pappa»: duell på samme nettbrett der barnet er læreren og avslører den voksnes feil.
// Alle js-filer deler globalt navnerom (vanlige <script>-tagger i fast rekkefølge, se index.html).
//
// 6 omganger. Hver omgang: barnets tur (oppgave fra barnets egne åpne temaer, ingen tid, riktig = 1 poeng, feil = kort hint og nytt forsøk)
// og den voksnes tur, enten
//   ⏱️ voksenoppgave (5.–7. klasse; storesøster/-bror: 3.–4.) med 10 sekunders frist som bare gjelder den voksne (riktig = 1 poeng), eller
//   ⚖️ dommer-runde: den voksne svarer på en barneoppgave (to av tre ganger med «🤫 Svar 10 med vilje» i liten skrift), barnet dømmer ✅/❌.
//      Riktig dømt = 1 poeng til barnet. Avslørt feil: barnet viser riktig svar (valg + tierramme/tallinje); første forsøk = «🔍 Feildetektiv!» + 1 ekstra.
//      Feil dømt = 1 poeng til den voksne. Den hemmelige feilen er en ekte, typisk feil: detectMisc (learning.js) gir samme feiltype.
// Påvirker ikke stjerner, mestring, tilpasning, boss eller statistikk: ingen recordAttempt/famRecord/statsLog/recordRound, og S røres ikke.
// Lagring: mh_duel = {name, emo, lvl, n (fullførte dueller), caught (avslørte feil totalt), coinDay}. Merket «Feildetektiv» (BADGES).
// 3 🪙 for første fullførte duell hver dag. Kroker: maps.js (knappen på klassekartet: duelDecorate). Skjermen #screen-duel lages fra JS.
const DUEL_ROUNDS=6,DUEL_SECS=10;
const DUEL_WHO=[{id:'pappa',name:'Pappa',emo:'🧔',lvl:'adult'},{id:'mamma',name:'Mamma',emo:'👩',lvl:'adult'},{id:'bestefar',name:'Bestefar',emo:'👴',lvl:'adult'},
  {id:'bestemor',name:'Bestemor',emo:'👵',lvl:'adult'},{id:'storesoster',name:'Storesøster',emo:'👧',lvl:'sib'},{id:'storebror',name:'Storebror',emo:'👦',lvl:'sib'}];
// Voksenoppgaver: temaer med hele tall eller desimaltall som kan tastes på 10 sekunder (ikke brøksvar)
const DUEL_ADULT={adult:{5:['pct5','round5','dec5'],6:['geo6','neg6'],7:['alg7','ratio7','stat7']},sib:{3:['mul15','div25','add100r'],4:['mul110','div110','frac4']}};
// Feiltyper den voksne kan gjøre med vilje (vekt: de typiske misoppfatningene oftest)
const DUEL_MW={starttall:3,snudd:3,pluss:3,minus:3,veksling:3,dobbel:3,halv:3,likhet:3,plass:2,visere:2,halvtime:2,mynt:2,ti:1.5,en:1};
if(typeof BADGES!=='undefined'&&!BADGES.some(b=>b.id==='feildetektiv')){
  BADGES.push({id:'feildetektiv',icon:'🔍',name:'Feildetektiv',desc:'Ta en voksen i en feil i «Utfordre pappa»',secret:false});
  ACHIEVEMENTS.feildetektiv={icon:'🔍',title:'Feildetektiv!',sub:'Du tok en voksen i en feil!'};
}
let DU=null,duelSel=null; // DU: duellen som pågår; duelSel: valgt motstander i oppsettet

// ---- Lagring (tåler ødelagt lagring) ----
function duelStore(){
  const s=mhLoad('mh_duel',null),o=s&&typeof s==='object'&&!Array.isArray(s)?s:{};
  return{name:typeof o.name==='string'&&o.name.trim()?o.name.trim().slice(0,14):'Pappa',emo:typeof o.emo==='string'&&o.emo?o.emo.slice(0,8):'🧔',lvl:o.lvl==='sib'?'sib':'adult',
    n:Math.max(0,(+o.n)|0),caught:Math.max(0,(+o.caught)|0),coinDay:typeof o.coinDay==='string'?o.coinDay:''};
}
// «pappa», «mamma» … midt i en setning; et navn som er skrevet inn, beholdes
function duelLow(n){n=String(n);return DUEL_WHO.some(w=>w.name===n)?n.toLowerCase():n;}
function duelEsc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}

// ---- Oppgaver ----
// Barnets trinn og temaer: samme som «Gå til kamp» (fightGrade/fightOpen i learn.js), uten valgfrie temaer
function duelGrade(){let g=0;try{if(typeof fightGrade==='function')g=+fightGrade();}catch(e){}if(!(g>=1&&CUR[g]))g=parseInt(getSetting('startGrade'),10)||1;while(g>1&&!CUR[g])g--;return g;}
function duelKidTopics(g){
  const ts=(CUR[g]&&CUR[g].topics)||[];let open=[];
  try{open=typeof fightOpen==='function'?fightOpen(g):ts.filter((t,i)=>typeof isTopicUnlocked==='function'?isTopicUnlocked(g,i):i===0);}catch(e){open=ts.slice(0,1);}
  const core=open.filter(t=>!t.optional);return core.length?core:ts.filter(t=>!t.optional).slice(0,1);
}
// Dommer-runder: temaer barnet kan (⭐), ellers de åpne
function duelJudgeTopics(g){const ts=duelKidTopics(g);let p=[];try{p=ts.filter(t=>typeof topicStars==='function'&&topicStars(g,t.id)>=1);}catch(e){}return p.length?p:ts;}
function duelAdultTopics(lvl){const m=DUEL_ADULT[lvl]||DUEL_ADULT.adult,out=[];Object.keys(m).forEach(k=>{const g=+k;(m[k]||[]).forEach(id=>{const t=CUR[g]&&CUR[g].topics.find(x=>x.id===id);if(t)out.push({g,t});});});return out;}
function duelIsCh(qd){return !!(qd&&Array.isArray(qd.choices)&&qd.choices.length);}
function duelKey(qd){try{return typeof loopKey==='function'?loopKey(qd):String(qd.eq||qd.q);}catch(e){return String(qd&&qd.q);}}
function duelAnsTxt(qd){return qd.ansTxt!=null?String(qd.ansTxt):typeof qd.ans==='number'?nf(qd.ans):String(qd.ans);}
// Et svar (tekst fra tastaturet eller et valg) → verdi: valg = teksten, ellers tallet (null = ugyldig)
function duelVal(qd,raw){raw=String(raw==null?'':raw).trim();if(raw==='')return null;return duelIsCh(qd)?raw:parseAns(raw);}
// Riktig? Som submitAnswer i battle.js (brøk må være eksakt, ellers 0,01 toleranse). null = ugyldig svar
function duelIsRight(qd,raw){
  const v=duelVal(qd,raw);if(v===null)return null;
  if(duelIsCh(qd))return v===String(qd.ansTxt!=null?qd.ansTxt:qd.ans);
  if(String(raw).includes('/')){const ex=qd.ansTxt!=null?parseAns(qd.ansTxt):qd.ans;return Math.abs(v-ex)<1e-9;}
  return Math.abs(v-qd.ans)<0.01;
}
// Ny oppgave fra temaene: minst brukte tema først, ingen gjentakelse i duellen. ok(qd) = filter. {qd,t,g} eller null
function duelPick(D,list,ok){
  const cnt={};(D.log||[]).forEach(e=>{if(e.tid)cnt[e.tid]=(cnt[e.tid]||0)+1;});
  const ord=shuffle(list.slice()).sort((a,b)=>(cnt[(a.t||a).id]||0)-(cnt[(b.t||b).id]||0));let alt=null;
  for(const it of ord){const t=it.t||it,g=it.g||D.g;
    for(let i=0;i<30;i++){let qd=null;try{qd=t.gen(g,t.id);}catch(e){qd=null;}
      if(!qd||qd.q==null||!ok(qd))continue;
      if(!D.used.has(duelKey(qd)))return{qd,t,g};if(!alt)alt={qd,t,g};}}
  return alt;
}
function duelKidOk(qd){return duelIsCh(qd)||typeof qd.ans==='number'&&isFinite(qd.ans);}
function duelAdultOk(qd){return !duelIsCh(qd)&&typeof qd.ans==='number'&&isFinite(qd.ans)&&qd.ansTxt==null;}
// Dommer-oppgave: en vanlig barneoppgave der en typisk feil finnes (ikke Ja/Nei, ikke 0-oppgaver), så ærlige og hemmelige runder ser like ut
function duelJudgeOk(qd){return !(typeof isZeroQ==='function'&&isZeroQ(qd))&&duelBlunders(qd).length>0;}

// ---- Hemmelige feil: ekte, typiske feil. detectMisc(qd,given) gir samme feiltype ----
function duelBlunders(qd){
  if(!qd)return[];
  const out=[],c=qd.ans,o=qd.ops||{},x=qd.x||{};
  // Bom med 10 bare i tosifrede tall (8 + 5 = 3: glemte tieren; 47 + 10 = 67), og ikke «3 + 3 = 0»
  const add=v=>{let m=null;try{m=detectMisc(qd,v);}catch(e){}if(!m||!DUEL_MW[m])return;if(out.some(b=>String(b.given)===String(v)))return;
    if(typeof v==='number'&&(m==='ti'&&(c<10||v<1)||m==='minus'&&v<1))return;out.push({given:v,misc:m});};
  if(duelIsCh(qd)){ // valgoppgave: et av de gale valgene med feiltype (qd.whyM)
    if(qd.choices.length<3)return[];const key=String(qd.ansTxt!=null?qd.ansTxt:qd.ans);
    qd.choices.forEach(ch=>{if(String(ch)!==key)add(String(ch));});return out;}
  if(typeof c!=='number'||!Number.isInteger(c)||c<0)return[];
  const cand=[c-1,c+1,c+10,c-10];
  if(typeof o.a==='number'&&typeof o.b==='number'){const a=o.a,b=o.b;
    if(o.op==='-'&&!o.unk){cand.push(a+b);if(a>=10&&a%10<b%10)cand.push(10*(Math.floor(a/10)-Math.floor(b/10))+(b%10-a%10));}
    if(o.op==='+'&&!o.unk)cand.push(Math.abs(a-b));
    if(o.op==='+'&&o.unk)cand.push((o.unk==='a'?b:a)+a+b);
    if(o.op==='-'&&o.unk)cand.push(a+(a-b));
    if(o.op==='·')cand.push(a+b);}
  if(typeof o.a==='number'&&o.op==='half')cand.push(2*o.a);
  if(typeof o.a==='number'&&o.op==='dbl'&&o.a%2===0)cand.push(o.a/2);
  if(c>=10&&c%10)cand.push(+String(c).split('').reverse().join(''));
  if(qd.strat==='likhet'&&typeof x.lv==='number'){cand.push(x.lv);if(typeof x.c==='number')cand.push(x.lv+x.c);}
  if(c>=20&&c%10===0)cand.push(c/10);
  cand.filter(v=>Number.isInteger(v)&&v>=0&&v!==c).forEach(add);
  return out;
}
function duelBlunder(qd){const bs=duelBlunders(qd);return bs.length?wPick(bs,b=>DUEL_MW[b.misc]||1):null;}
// Den lille skriften til den voksne
function duelSecret(D){const c=D&&D.cur;if(!c)return '';return c.bl?(duelIsCh(c.qd)?`🤫 Pssst! Trykk på «${c.bl.given}» med vilje.`:`🤫 Pssst! Svar ${c.bl.given} med vilje.`):'🤫 Pssst! Svar riktig nå.';}

// ---- Plan: 6 omganger, 3 voksenoppgaver og 3 dommer-runder (2 med hemmelig feil), en dommer-runde i omgang 1 eller 2.
// Første duell noensinne: omgang 1 er en dommer-runde med feil (det morsomste først).
function duelPlan(first){
  let k;for(let i=0;i<100;i++){k=shuffle(['adult','adult','adult','judge','judge','judge']);if(first?k[0]==='judge':k[0]==='judge'||k[1]==='judge')break;}
  if(first&&k[0]!=='judge'){const j=k.indexOf('judge');k[j]=k[0];k[0]='judge';}
  const js=k.map((x,i)=>x==='judge'?i:-1).filter(i=>i>=0),err=new Set(first?[js[0],pick(js.slice(1))]:shuffle(js.slice()).slice(0,2));
  return k.map((kind,i)=>({kind,err:kind==='judge'&&err.has(i)}));
}

// ---- Duellen (tilstand og regler; tegning i duelRender) ----
function duelHeroEmo(){try{return localStorage.getItem('mh_player')&&typeof getCharEmoji==='function'?getCharEmoji(getCharIdx(),curLvl()):getPlayer().emoji;}catch(e){return '🦸';}}
function duelNew(o){
  const st=duelStore(),g=duelGrade(),p=typeof getPlayer==='function'?getPlayer():{name:'Helt'};o=o||st;
  duelTimerStop();
  DU={g,name:String(o.name||'Pappa').slice(0,14),emo:o.emo||'🧔',lvl:o.lvl==='sib'?'sib':'adult',kidName:p.name||'Helt',kidEmo:duelHeroEmo(),
    r:0,ph:'kid',kid:0,opp:0,plan:duelPlan(st.n===0),used:new Set(),log:[],cur:null,inp:'',caught:0,detective:0,fooled:0,wrongcall:0,adultOk:0,adultN:0,tmr:0,coins:0,badge:false};
  duelKidTurn();
  return DU;
}
function duelUse(D,qd){D.used.add(duelKey(qd));}
function duelKidTurn(){
  const D=DU;let p=duelPick(D,duelKidTopics(D.g),duelKidOk);
  if(!p){const t=CUR[D.g].topics[0];p={qd:t.gen(D.g,t.id),t,g:D.g};}
  duelUse(D,p.qd);
  D.ph='kid';D.inp='';D.cur={qd:p.qd,tid:p.t.id,tries:0,max:duelIsCh(p.qd)&&p.qd.choices.length<=2?1:2,wrongs:[],hint:null,ok:false};
}
function duelOppGo(){
  const D=DU;if(!D||D.ph!=='oppIntro')return;
  const pl=D.plan[D.r]||{kind:'adult'};D.inp='';
  if(pl.kind==='judge'){
    let p=duelPick(D,duelJudgeTopics(D.g),duelJudgeOk);
    if(!p){pl.kind='adult';return duelOppGo();} // ingen passende barneoppgave: voksenoppgave i stedet
    duelUse(D,p.qd);
    const bl=pl.err?duelBlunder(p.qd):null;
    D.cur={qd:p.qd,tid:p.t.id,bl,given:null,right:null,call:null,out:null,fixTry:0,fixWrong:[],opts:null};D.ph='judgeAns';
  }else{
    const p=duelPick(D,duelAdultTopics(D.lvl),duelAdultOk);duelUse(D,p.qd);
    D.cur={qd:p.qd,tid:p.t.id,g:p.g,ok:false,timeout:false,given:null};D.ph='adult';D.adultN++;
    D.tEnd=Date.now()+DUEL_SECS*1000;D.tickS=0;
  }
}
// Barnets svar. true/false, null = ugyldig
function duelKidAnswer(raw){
  const D=DU;if(!D||D.ph!=='kid')return null;const c=D.cur,qd=c.qd,ok=duelIsRight(qd,raw);if(ok===null)return null;
  c.tries++;D.inp='';
  if(ok){c.ok=true;D.kid++;D.ph='kidDone';}
  else if(c.tries<c.max){const v=duelVal(qd,raw);let m=null;try{m=detectMisc(qd,v);}catch(e){}c.wrongs.push(String(raw).trim());try{c.hint=loopHint(qd,v,m);}catch(e){c.hint={t:'Prøv igjen!',v:null};}}
  else{c.wrongs.push(String(raw).trim());D.ph='kidDone';}
  if(D.ph==='kidDone')D.log.push({kind:'kid',qd,tid:c.tid,ok:c.ok,tries:c.tries});
  return ok;
}
// Voksenoppgave: svar innen fristen
function duelAdultAnswer(raw){
  const D=DU;if(!D||D.ph!=='adult')return null;const c=D.cur,ok=duelIsRight(c.qd,raw);if(ok===null)return null;
  duelTimerStop();c.given=String(raw).trim();c.ok=ok;if(ok){D.opp++;D.adultOk++;}D.ph='adultDone';D.inp='';
  D.log.push({kind:'adult',qd:c.qd,tid:c.tid,ok,timeout:false});
  return ok;
}
function duelAdultTimeout(){
  const D=DU;if(!D||D.ph!=='adult')return false;duelTimerStop();
  D.cur.timeout=true;D.cur.ok=false;D.ph='adultDone';D.inp='';D.log.push({kind:'adult',qd:D.cur.qd,tid:D.cur.tid,ok:false,timeout:true});
  return true;
}
// Dommer-runde: den voksne svarer (hva som helst; det er svaret på skjermen som dømmes)
function duelJudgeAnswer(raw){
  const D=DU;if(!D||D.ph!=='judgeAns')return null;const c=D.cur,ok=duelIsRight(c.qd,raw);if(ok===null)return null;
  c.given=duelVal(c.qd,raw);c.givenTxt=duelIsCh(c.qd)?String(raw).trim():nf(c.given);c.right=ok;D.ph='judgeCall';D.inp='';
  return ok;
}
// Barnet dømmer: says=true «✅ Riktig», false «❌ Feil». Gir utfallet: caught | right | fooled | wrongcall
function duelCall(says){
  const D=DU;if(!D||D.ph!=='judgeCall')return null;const c=D.cur;says=!!says;c.call=says;
  if(!says&&!c.right){c.out='caught';D.kid++;D.caught++;D.ph='fix';c.opts=duelFixOpts(c.qd,c.given);}
  else if(says&&c.right){c.out='right';D.kid++;D.ph='judgeDone';}
  else if(says){c.out='fooled';D.opp++;D.fooled++;D.ph='judgeDone';}
  else{c.out='wrongcall';D.opp++;D.wrongcall++;D.ph='judgeDone';}
  try{c.misc=c.right?null:detectMisc(c.qd,c.given);}catch(e){c.misc=null;}
  if(D.ph==='judgeDone')duelJudgeLog(D);
  return c.out;
}
function duelJudgeLog(D){const c=D.cur;D.log.push({kind:'judge',qd:c.qd,tid:c.tid,given:c.given,givenTxt:c.givenTxt,right:c.right,err:!!c.bl,out:c.out,misc:c.misc,det:!!c.det});}
// Barnet viser riktig svar: valgknapper (riktig, den voksnes svar og ett til)
function duelFixOpts(qd,given){
  if(duelIsCh(qd)){const key=String(qd.ansTxt!=null?qd.ansTxt:qd.ans);return qd.choices.map(ch=>({t:String(ch),ok:String(ch)===key}));}
  const c=qd.ans,vs=[c,given],more=duelBlunders(qd).map(b=>b.given).concat([c+1,c+2,c-1,c+10]);
  for(const v of more){if(typeof v==='number'&&v>=0&&!vs.some(x=>Math.abs(x-v)<1e-9)){vs.push(v);break;}}
  return shuffle(vs.map((v,i)=>({t:i?nf(v):duelAnsTxt(qd),ok:!i})));
}
// Et valg i «vis riktig svar». Riktig på første forsøk = 🔍 Feildetektiv + 1 ekstra
function duelFix(i){
  const D=DU;if(!D||D.ph!=='fix')return null;const c=D.cur,o=c.opts&&c.opts[i];if(!o||c.fixWrong.includes(i))return null;
  if(o.ok){if(!c.fixTry){c.det=true;D.kid++;D.detective++;}D.ph='judgeDone';duelJudgeLog(D);return true;}
  c.fixTry++;c.fixWrong.push(i);return false;
}
// Videre: barnets tur → den voksnes tur → neste omgang → slutt
function duelNext(){
  const D=DU;if(!D)return;
  if(D.ph==='kidDone'){D.ph='oppIntro';D.cur=null;return;}
  if(D.ph==='adultDone'||D.ph==='judgeDone'){D.r++;if(D.r>=DUEL_ROUNDS){D.ph='done';duelFinish();}else duelKidTurn();}
}
function duelWinner(D){D=D||DU;return D.kid>D.opp?'kid':D.kid<D.opp?'opp':'tie';}
function duelFinish(){
  const D=DU,st=duelStore(),day=mhDay(0);
  st.n++;st.caught+=D.caught;st.name=D.name;st.emo=D.emo;st.lvl=D.lvl;
  if(st.coinDay!==day){D.coins=3;st.coinDay=day;prog.coins+=D.coins;saveProg();try{renderHUD();}catch(e){}}
  mhSave('mh_duel',st);
  D.badge=D.caught>0&&!(typeof unlockedAchievements!=='undefined'&&unlockedAchievements.feildetektiv);
  if(D.caught>0&&typeof unlockAchievement==='function')unlockAchievement('feildetektiv');
}

// ---- Forklaringer (til barnet, om den voksnes feil) ----
function duelEq(qd,val){const b=String(qd.eq||qd.q);if(/= \?$/.test(b)||!/[a-zæøå]{2}/i.test(b)&&(b.match(/\?/g)||[]).length===1)return b.replace(/\?(?![^?]*\?)/,val);return null;}
function duelEqAns(qd){const a=duelAnsTxt(qd),e=duelEq(qd,a);return e||`Svaret er ${a}.`;}
function duelExplain(qd,given,misc,N){
  const o=(qd&&qd.ops)||{},a=o.a,b=o.b,c=qd.ans,story=!!(qd.eq&&qd.eq!==qd.q);N=N||'Pappa';
  switch(misc){
    case 'starttall':return o.unk?`${N} telte tallene, ikke hoppene.`:o.op==='-'?`${N} telte med ${a}. Start på ${a}, og hopp ${b} tilbake.`:`${N} telte med ${Math.max(a,b)}. Start på ${Math.max(a,b)}, og hopp ${Math.min(a,b)} fram.`;
    case 'snudd':return typeof c==='number'&&c<100?`${N} snudde sifrene! ${c} er ${loopTier(Math.floor(c/10))} og ${loopEner(c%10)}.`:`${N} snudde sifrene!`;
    case 'pluss':return o.op==='·'?`${N} la sammen. Ganging er like grupper!`:o.unk?`${N} la sammen alt. Hvor mange mangler?`:story?`${N} la sammen. Her skal vi ta bort!`:`${N} la sammen. Minus betyr å ta bort!`;
    case 'minus':return `${N} trakk fra. Pluss betyr å legge til!`;
    case 'veksling':return `${N} glemte å veksle en tier!`;
    case 'dobbel':return `${N} doblet. Halvparten blir mindre!`;
    case 'halv':return `${N} tok halvparten. Dobbelt blir større!`;
    case 'likhet':return `${N} glemte at begge sider skal være like.`;
    case 'plass':return `${N} blandet tiere og enere!`;
    case 'visere':return `${N} blandet viserne på klokka!`;
    case 'halvtime':return `${N} tok halv time feil vei!`;
    case 'mynt':return `${N} talte mynter, ikke kroner!`;
    case 'ti':return `${N} bommet med 10. Se på tierne!`;
    case 'en':return `${N} bommet med 1. Tell en gang til!`;
  }
  return given!=null?`${N} svarte ${duelEsc(String(given))}. Det stemmer ikke.`:'';
}
// Bilde: feiltypens hintbilde (tierramme, tallinje, tiere og enere), ellers oppgavens hint. reveal = med svaret (etterpå)
function duelVis(qd,given,misc,reveal){
  let v=null;const c=qd&&qd.ans;
  if(reveal&&misc==='snudd'&&typeof c==='number'&&c>=10&&c<100)return{kind:'blocks',a:c}; // «18 er 1 tier og 8 enere»
  try{if(misc&&!duelIsCh(qd))v=loopHint(qd,given,misc).v;}catch(e){v=null;}
  if(!v)try{const p=loopPlan(qd);v=p?(reveal&&p.r)||p.v:null;}catch(e){v=null;}
  if(v&&reveal&&v.kind==='line'){v=Object.assign({},v);if(v.endLab==='?')v.endLab='';if(v.top==='?')v.top='';if(v.hide&&v.hide.length){v.hl=v.hide;v.hide=[];}}
  if(!v&&reveal)try{v=loopReveal(qd);}catch(e){v=null;}
  return v;
}

// ---- Samtalestarter til den voksne ----
function duelTalk(D){
  D=D||DU;const L=D.log,c=L.find(e=>e.kind==='judge'&&e.out==='caught'),f=L.find(e=>e.kind==='judge'&&e.out==='fooled');
  if(c){const e=duelEq(c.qd,c.givenTxt);return e?`Spør: «Hvordan så du at ${e} var feil?»`:'Spør: «Hvordan så du at jeg tok feil?»';}
  if(f)return `Snakk sammen om ${duelEqAns(f.qd).replace(/\.$/,'')}. Tell på fingrene eller tegn!`;
  const k=L.find(e=>e.kind==='kid'&&e.ok&&!duelIsCh(e.qd)&&/^[^?]* = \?$/.test(String(e.qd.eq||e.qd.q)));
  if(k)return `Spør: «Hvordan regnet du ${String(k.qd.eq||k.qd.q).replace(/ = \?$/,'')}?»`;
  return 'Spør: «Hvilken oppgave var vanskeligst?»';
}

// ---- Tidtaker (bare voksenoppgaver) ----
function duelTimerStop(){if(DU&&DU.tmr){clearTimeout(DU.tmr);DU.tmr=0;}}
function duelTick(){
  const D=DU;if(!D||D.ph!=='adult'||D.paused)return;
  const left=Math.max(0,D.tEnd-Date.now()),s=Math.ceil(left/1000);
  const f=document.getElementById('du-tfill'),n=document.getElementById('du-tnum'),w=document.getElementById('du-timer');
  if(f&&f.style)f.style.width=(left/(DUEL_SECS*10))+'%';if(n)n.textContent=String(s);if(w&&w.classList)w.classList.toggle('hot',s<=3);
  if(left<=0){duelAdultTimeout();if(typeof sndBad==='function')sndBad();duelRender();return;}
  if(s<=3&&s!==D.tickS){D.tickS=s;if(typeof tone==='function')tone(880,.06,'square',.07);}
  D.tmr=setTimeout(duelTick,100);
}

// ---- Skjermen (#screen-duel, lages første gang) ----
function duelScreen(){
  let s=document.getElementById('screen-duel');if(s&&s.classList)return s;
  const col=document.querySelector('.game-col');if(!col)return null;
  s=document.createElement('div');s.id='screen-duel';s.className='screen';
  s.innerHTML=`<div class="du-wrap" id="du-wrap">
    <div class="du-hdr"><button class="back-btn" onclick="duelBack()" aria-label="Tilbake">←</button><div class="du-title" id="du-title">Utfordre pappa</div><div class="du-dots" id="du-dots" aria-label="Omganger"></div></div>
    <div class="du-score" id="du-score">
      <div class="du-p kid" id="du-pk"><span class="du-av" id="du-avk">🦸</span><span class="du-pn" id="du-nk"></span><span class="du-pts" id="du-sk">0</span></div>
      <div class="du-vs">VS</div>
      <div class="du-p opp" id="du-po"><span class="du-pts" id="du-so">0</span><span class="du-pn" id="du-no"></span><span class="du-av" id="du-avo">🧔</span></div>
    </div>
    <div class="du-stage" id="du-stage" aria-live="polite"></div>
    <div class="du-pop" id="du-pop"></div>
  </div>`;
  col.appendChild(s);
  return s;
}
function duelSay(t,o){if(typeof speak==='function')try{speak(t,Object.assign({grade:DU?DU.g:duelGrade()},o||{}));}catch(e){}}
function duelSayQ(qd,pre,post,force){if(!qd||typeof ttsQText!=='function'||typeof speak!=='function')return;try{speak([pre||'',ttsQText(qd),post||''].join(' ').trim(),{raw:true,grade:DU?DU.g:1,force:!!force});}catch(e){}}
function duelRM(){try{return !!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(e){return false;}}
// Åpne oppsettet (fra knappen på klassekartet)
function duelOpen(){
  if(!duelScreen())return;
  duelTimerStop();DU=null;
  const st=duelStore(),p=DUEL_WHO.find(w=>w.name===st.name);
  duelSel=p?Object.assign({},p):{id:'own',name:st.name,emo:'🧑',lvl:st.lvl};
  duelRender();showScreen('duel');
  duelSay(`Hvem vil du utfordre?`);
}
function duelWho(id){const p=DUEL_WHO.find(w=>w.id===id);if(!p)return;duelSel=Object.assign({},p);if(typeof tone==='function')tone(880,.05,'sine',.1);duelRender();}
function duelOwnName(v){v=String(v||'').replace(/[<>]/g,'').trim().slice(0,14);if(v)duelSel={id:'own',name:v,emo:'🧑',lvl:'adult'};
  document.querySelectorAll('#du-stage .du-wbtn').forEach(b=>b.classList.toggle('sel',!!(duelSel&&b.dataset.id===duelSel.id)));
  const h=document.getElementById('du-how');if(h)h.innerHTML=duelHowHTML();}
function duelStart(){
  const inp=document.getElementById('du-name');if(inp&&inp.value&&inp.value.trim())duelOwnName(inp.value);
  const st=duelStore(),o=duelSel||st;st.name=o.name;st.emo=o.emo;st.lvl=o.lvl;mhSave('mh_duel',st); // husk motstanderen til neste gang
  duelNew(o);if(typeof sndOk==='function')sndOk();
  duelRender(true);
}
function duelBack(){
  const D=DU;
  if(!D||D.ph==='done'){duelQuit();return;}
  if(D.ph==='adult'){D.paused=true;D.left=Math.max(0,D.tEnd-Date.now());duelTimerStop();}
  const o=document.getElementById('du-pop');if(!o)return duelQuit();
  o.innerHTML=`<div class="du-popc"><div class="du-popt">Avslutte duellen?</div><div class="du-pops">Poengene blir ikke lagret.</div>
    <div class="du-popb"><button type="button" class="du-btn" onclick="duelQuit()">Avslutt</button><button type="button" class="du-btn go" onclick="duelPopClose()">▶ Spill videre</button></div></div>`;
  o.classList.add('show');duelSay('Vil du avslutte duellen?');
}
function duelPopClose(){const o=document.getElementById('du-pop');if(o)o.classList.remove('show');const D=DU;if(D&&D.paused){D.paused=false;if(D.ph==='adult'){D.tEnd=Date.now()+(D.left||0);duelTick();}}}
function duelQuit(){duelTimerStop();DU=null;const o=document.getElementById('du-pop');if(o)o.classList.remove('show');
  if(typeof ttsStop==='function')ttsStop();
  if(!localStorage.getItem('mh_player')){showScreen('chars');return;}
  showScreen('grades');if(typeof buildGradeMap==='function')buildGradeMap();}

// ---- Tastatur og valg ----
// Små (1.–4. klasse): som tastaturet i kampen. Voksne og 5.+ klasse: også ± og komma (og / når trinnet har brøk)
function duelPadKeys(kind){
  const g=DU?DU.g:1,big=kind==='adult'||g>=5,frac=kind!=='adult'&&!!(CUR[g]&&CUR[g].topics.some(t=>t.frac));
  return big?[7,8,9,'del',4,5,6,'neg',1,2,3,',',0].concat(frac?['/']:[],['ok']):[7,8,9,'del',4,5,6,'ok',1,2,3,0];
}
function duelPadHTML(kind){
  const ks=duelPadKeys(kind),wide=ks.length>12,lab={del:'⌫',neg:'±',ok:'✔'};
  return `<div class="du-ansrow"><div class="du-ans" id="du-ans">?</div></div><div class="du-pad${wide?' wide':''}">${ks.map(k=>`<button type="button" class="du-k${k==='ok'?' ok':k==='del'||k==='neg'?' fn':''}${k===0&&wide&&ks.length===14?' zero':''}" onclick="duelPress('${k}')" aria-label="${k==='del'?'Slett':k==='ok'?'Svar':k==='neg'?'Minus':k}">${lab[k]||k}</button>`).join('')}</div>`;
}
function duelPadOn(){const D=DU;return !!(D&&(D.ph==='kid'&&!duelIsCh(D.cur.qd)||D.ph==='adult'||D.ph==='judgeAns'&&!duelIsCh(D.cur.qd)));}
function duelPress(k){
  const D=DU;if(!duelPadOn()||D.paused)return;k=String(k);
  if(k==='ok'){if(!D.inp)return;return duelSubmit(D.inp);}
  if(k==='del')D.inp=D.inp.slice(0,-1);
  else if(k==='neg')D.inp=D.inp.startsWith('-')?D.inp.slice(1):'-'+D.inp;
  else if(k===','||k==='.'){if(!/[,/]/.test(D.inp))D.inp+=',';}
  else if(k==='/'){if(!/[,/]/.test(D.inp)&&D.inp)D.inp+='/';}
  else if(/^\d$/.test(k)&&D.inp.replace('-','').length<6)D.inp+=k;
  const a=document.getElementById('du-ans');if(a){a.textContent=D.inp||'?';if(a.classList)a.classList.remove('bad');}
}
function duelSubmit(raw){
  const D=DU;if(!D)return;const ph=D.ph;let r=null;
  if(ph==='kid')r=duelKidAnswer(raw);else if(ph==='adult')r=duelAdultAnswer(raw);else if(ph==='judgeAns')r=duelJudgeAnswer(raw);else return;
  if(r===null){const a=document.getElementById('du-ans');if(a&&a.classList){a.classList.remove('bad');void a.offsetWidth;a.classList.add('bad');}return;}
  duelAfter(ph,r);
}
function duelChoice(i){
  const D=DU;if(!D||D.paused)return;const c=D.cur;
  if(D.ph==='fix'){const r=duelFix(i);if(r===null)return;duelAfter('fix',r);return;}
  if(!c||!duelIsCh(c.qd))return;const v=c.qd.choices[i];if(v==null)return;
  if(D.ph==='kid'&&c.wrongs.includes(String(v)))return;
  duelSubmit(String(v));
}
function duelJudge(says){if(!DU||DU.ph!=='judgeCall')return;duelAfter('judgeCall',duelCall(says));}
function duelGo(){const D=DU;if(!D)return;if(D.ph==='oppIntro'){duelOppGo();duelRender();if(D.ph==='adult')duelTick();return;}duelNext();duelRender(true);}
// Lyd, opplesing og feiring etter et trekk
function duelAfter(ph,r){
  const D=DU;if(!D)return;const N=D.name,c=D.cur;
  duelRender();
  if(ph==='kid'){
    if(r===true){if(typeof sndOk==='function')sndOk();duelBump('kid');if(!duelRM()&&typeof launch==='function')launch(40);duelSay('Riktig! Ett poeng!');}
    else if(D.ph==='kid'){if(typeof sndBad==='function')sndBad();duelSay(c.hint&&c.hint.t?c.hint.t:'Prøv igjen!');}
    else{if(typeof sndBad==='function')sndBad();duelSay(`Svaret er ${duelAnsTxt(c.qd)}.`);}
  }else if(ph==='adult'){
    if(r){if(typeof sndOk==='function')sndOk();duelBump('opp');duelSay(`${N} klarte det.`);}
    else{if(typeof sndBad==='function')sndBad();duelSay(`Feil, ${duelLow(N)}!`);}
  }else if(ph==='judgeAns'){
    if(typeof tone==='function')tone(660,.08,'triangle',.12);
    duelSayQ(c.qd,'',`${N} sier ${typeof ttsText==='function'?ttsText(c.givenTxt):c.givenTxt}. Stemmer det?`);
  }else if(ph==='judgeCall'){
    if(r==='caught'){if(typeof sndOk==='function')sndOk();duelBump('kid');if(!duelRM()&&typeof launch==='function')launch(60);duelSay(`Du tok ${duelLow(N)}! Hva er riktig svar?`);}
    else if(r==='right'){if(typeof sndOk==='function')sndOk();duelBump('kid');duelSay(`Riktig dømt! ${N} hadde rett.`);}
    else if(r==='fooled'){if(typeof sndBad==='function')sndBad();duelBump('opp');duelSay(`${N} lurte deg! ${duelExplain(c.qd,c.givenTxt,c.misc,N)}`);}
    else{if(typeof sndBad==='function')sndBad();duelBump('opp');duelSay(`${N} hadde faktisk rett!`);}
  }else if(ph==='fix'){
    if(r===true){if(c.det){duelBump('kid');if(typeof sndCombo==='function')sndCombo();if(!duelRM()&&typeof launch==='function')launch(90,['#ffd93d','#00ff88','#06d6ff']);}else if(typeof sndOk==='function')sndOk();
      duelSay(`${c.det?'Feildetektiv! ':'Sånn ja! '}${duelExplain(c.qd,c.givenTxt,c.misc,N)}`);}
    else{if(typeof sndBad==='function')sndBad();duelSay('Nesten! Prøv igjen!');}
  }
}
function duelBump(who){
  const el=document.getElementById(who==='kid'?'du-sk':'du-so');if(!el||!el.classList)return;
  el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');
  const p=document.getElementById(who==='kid'?'du-pk':'du-po');if(p&&p.insertAdjacentHTML&&!duelRM()){p.insertAdjacentHTML('beforeend','<span class="du-plus">+1</span>');setTimeout(()=>{const x=p.querySelector&&p.querySelector('.du-plus');if(x&&x.remove)x.remove();},1100);}
}

// ---- Tegning ----
function duelHowHTML(){const s=duelSel||duelStore(),N=duelEsc(s.name),K=duelEsc(typeof getPlayer==='function'?getPlayer().name:'Helt');
  return `<div>${duelEsc(duelHeroEmo())} <b>${K}</b> svarer på sine egne oppgaver.</div><div>⏱️ <b>${N}</b> får vanskelige oppgaver og bare ${DUEL_SECS} sekunder.</div>
    <div>⚖️ Noen ganger svarer ${duelLow(N)} på ${K} sin oppgave, og ${K} er dommer. ${N}: les den lille skriften 🤫</div>`;}
function duelSetupHTML(){
  const s=duelSel||duelStore(),own=s.id==='own';
  return `<div class="du-setup"><div class="du-st">Hvem utfordrer du? ⚔️</div>
    <div class="du-who">${DUEL_WHO.map(w=>`<button type="button" class="du-wbtn${s.id===w.id?' sel':''}" data-id="${w.id}" onclick="duelWho('${w.id}')"><span class="du-wemo">${w.emo}</span><span>${w.name}</span></button>`).join('')}</div>
    <input type="text" id="du-name" class="du-name" maxlength="14" autocomplete="off" enterkeyhint="go" placeholder="✏️ Eller skriv et navn" value="${own?duelEsc(s.name):''}" oninput="duelOwnName(this.value)" onkeydown="if(event.key==='Enter'){this.blur();duelStart();}"/>
    <div class="du-how" id="du-how">${duelHowHTML()}</div>
    <button type="button" class="du-go big" onclick="duelStart()">⚔️ Start duellen!</button>
    <div class="du-note">Ingen stjerner og ingen statistikk – bare moro! 🎉</div></div>`;
}
function duelTurnHTML(who,txt){return `<div class="du-turn ${who}">${txt}</div>`;}
function duelCardHTML(qd,o){
  o=o||{};const vis=o.noVis?'':renderVis(qd.vis),q=String(qd.q),long=/[a-zæøå]{4}/i.test(q)&&q.length>22;
  return `<div class="du-card${o.adult?' adult':''}${o.say?' say':''}">${o.say?'<button type="button" class="tts-btn du-say" onclick="duelSayCur()" aria-label="Les opp">🔊</button>':''}
    <div class="du-q${long?' long':''}">${duelEsc(q)}</div>${vis?`<div class="du-vis">${vis}</div>`:''}${o.extra||''}</div>`;
}
function duelSayCur(){const D=DU;if(D&&D.cur&&D.cur.qd)duelSayQ(D.cur.qd,'','',true);}
function duelChHTML(c,o){o=o||{};return `<div class="du-ch">${c.qd.choices.map((v,i)=>{const t=String(v),key=duelAnsTxt(c.qd),bad=(c.wrongs||[]).includes(t);
  return `<button type="button" class="du-c${bad?' bad':''}${o.show&&t===key?' good':''}"${bad||o.show?' disabled':''} onclick="duelChoice(${i})">${duelEsc(t)}</button>`;}).join('')}</div>`;}
function duelResHTML(cls,title,body){return `<div class="du-res ${cls}"><div class="du-rt">${title}</div>${body?`<div class="du-rb">${body}</div>`:''}</div>`;}
function duelGoHTML(txt,who){return `<button type="button" class="du-go${who?' '+who:''}" onclick="duelGo()">${txt}</button>`;}
function duelNextTxt(D){return D.r+1>=DUEL_ROUNDS?'🏆 Se hvem som vant!':'▶ Neste omgang';}
function duelStageHTML(){
  const D=DU;if(!D)return duelSetupHTML();
  const c=D.cur,N=duelEsc(D.name),K=duelEsc(D.kidName),E=D.emo,KE=duelEsc(D.kidEmo);
  switch(D.ph){
    case 'kid':{const h=c.hint;
      return duelTurnHTML('kid',`${KE} ${K} sin tur!`)+duelCardHTML(c.qd,{say:true,extra:h?`<div class="du-help">💡 ${duelEsc(h.t||'Prøv igjen!')}${h.v&&!c.qd.vis?`<div class="du-hv">${renderVis(h.v)}</div>`:''}</div>`:''})
        +(duelIsCh(c.qd)?duelChHTML(c):duelPadHTML('kid'));}
    case 'kidDone':{const rv=c.ok?'':renderVis(duelVis(c.qd,null,null,true));
      return duelTurnHTML('kid',`${KE} ${K} sin tur!`)+duelCardHTML(c.qd,{extra:duelIsCh(c.qd)?duelChHTML(c,{show:true}):''})
        +(c.ok?duelResHTML('good','⭐ Riktig! +1',(duelEq(c.qd,'x')?`<div class="du-eq">${duelEsc(duelEqAns(c.qd))}</div>`:'')+(c.tries>1?'Du fant det selv! 💪':'')):duelResHTML('info','Se her! 👀',`<div class="du-eq">${duelEsc(duelEqAns(c.qd))}</div>${rv?`<div class="du-hv">${rv}</div>`:''}`))
        +duelGoHTML(`${duelEsc(E)} ${N} sin tur ▶`,'opp');}
    case 'oppIntro':{const j=(D.plan[D.r]||{}).kind==='judge';
      return `<div class="du-intro"><div class="du-big">${duelEsc(E)}</div><div class="du-it">${N} sin tur!</div>
        <div class="du-is">${j?`⚖️ Dommer-runde! ${N} svarer, og ${K} sier om det stemmer.`:`⏱️ Voksenoppgave! ${N} har bare ${DUEL_SECS} sekunder.`}</div>
        ${duelGoHTML(j?'▶ Klar!':'▶ Klar, ferdig, gå!','opp')}</div>`;}
    case 'adult':
      return duelTurnHTML('opp',`${duelEsc(E)} ${N} sin tur! ⏱️`)+`<div class="du-timer" id="du-timer"><div class="du-tbar"><i id="du-tfill"></i></div><span class="du-tnum" id="du-tnum">${DUEL_SECS}</span></div>`
        +duelCardHTML(c.qd,{adult:true})+duelPadHTML('adult');
    case 'adultDone':{const a=duelAnsTxt(c.qd);
      return duelTurnHTML('opp',`${duelEsc(E)} ${N} sin tur! ⏱️`)+duelCardHTML(c.qd,{adult:true})
        +(c.ok?duelResHTML('opp',`✅ ${N} klarte det! +1`,''):c.timeout?duelResHTML('fun',`⏰ For sent, ${duelLow(N)}! 😂`,`Svaret er <b>${duelEsc(a)}</b>.`):duelResHTML('fun',`❌ Feil, ${duelLow(N)}! 😂`,`${N} svarte ${duelEsc(c.given)}. Svaret er <b>${duelEsc(a)}</b>.`))
        +duelGoHTML(duelNextTxt(D));}
    case 'judgeAns':
      return duelTurnHTML('opp',`${duelEsc(E)} ${N} svarer · ${K} er dommer ⚖️`)+duelCardHTML(c.qd)
        +(duelIsCh(c.qd)?duelChHTML({qd:c.qd,wrongs:[]}):duelPadHTML('judge'))+`<div class="du-secret">${duelEsc(duelSecret(D))}</div>`;
    case 'judgeCall':
      return duelTurnHTML('kid',`⚖️ ${K} er dommer!`)+duelCardHTML(c.qd,{say:true})
        +`<div class="du-claim"><span class="du-cav">${duelEsc(E)}</span><span class="du-bubble">Svaret er <b>${duelEsc(c.givenTxt)}</b>!</span></div>
        <div class="du-judge"><button type="button" class="du-yes" onclick="duelJudge(true)">✅<span>Riktig</span></button><button type="button" class="du-no" onclick="duelJudge(false)">❌<span>Feil!</span></button></div>`;
    case 'fix':{const hv=c.qd.vis?'':renderVis(duelVis(c.qd,c.given,c.misc,false));
      return duelTurnHTML('kid',`🔍 Du tok ${duelLow(N)}! +1`)+duelCardHTML(c.qd,{extra:hv?`<div class="du-hv">${hv}</div>`:''})
        +`<div class="du-ask">Hva er riktig svar? 🤔</div><div class="du-ch">${c.opts.map((o,i)=>`<button type="button" class="du-c${c.fixWrong.includes(i)?' bad':''}"${c.fixWrong.includes(i)?' disabled':''} onclick="duelChoice(${i})">${duelEsc(o.t)}</button>`).join('')}</div>`;}
    case 'judgeDone':{
      const ex=duelEsc(duelExplain(c.qd,c.givenTxt,c.misc,D.name)),eq=`<div class="du-eq">${duelEsc(duelEqAns(c.qd))}</div>`,rv=renderVis(duelVis(c.qd,c.given,c.misc,true)),pic=rv?`<div class="du-hv">${rv}</div>`:'';
      let r;
      if(c.out==='right')r=duelResHTML('good','✅ Riktig dømt! +1',`${N} hadde rett denne gangen.`);
      else if(c.out==='caught')r=c.det?duelResHTML('gold','🔍 Feildetektiv! +1',ex+eq+pic):duelResHTML('good','Sånn ja! 👍',ex+eq+pic);
      else if(c.out==='fooled')r=duelResHTML('fun',`😜 ${N} lurte deg! +1 til ${duelLow(N)}`,ex+eq+pic);
      else r=duelResHTML('info',`😮 ${N} hadde faktisk rett!`,`+1 til ${duelLow(N)}.`+eq+pic);
      return duelCardHTML(c.qd,{noVis:!!rv})+r+duelGoHTML(duelNextTxt(D));}
    case 'done':return duelDoneHTML();
  }
  return '';
}
function duelDoneHTML(){
  const D=DU,w=duelWinner(D),N=duelEsc(D.name),K=duelEsc(D.kidName);
  const t=w==='kid'?'Du vant! 🏆':w==='tie'?'Uavgjort! 🤝':`${N} vant denne gangen! 😅`;
  const s=w==='kid'?`${N} må øve mer! 😄`:w==='tie'?'Dere er like gode!':'Ta revansj!';
  const st=[];if(D.caught)st.push(`🔍 Du tok ${duelLow(N)} i ${D.caught} ${D.caught===1?'feil':'feil'}!`);if(D.fooled)st.push(`😜 ${N} lurte deg ${D.fooled===1?'én gang':D.fooled+' ganger'}.`);
  st.push(`⏱️ ${N} klarte ${D.adultOk} av ${D.adultN} voksenoppgaver.`);
  return `<div class="du-final ${w}"><div class="du-fem" id="du-fem">${w==='opp'?duelEsc(D.emo):'🏆'}</div><div class="du-ft">${t}</div><div class="du-fs">${s}</div>
    <div class="du-board"><div class="du-bp kid${w==='kid'?' win':''}"><span class="du-bav" id="du-bavk">${duelEsc(D.kidEmo)}</span><span class="du-bn">${K}</span><span class="du-bs">${D.kid}</span></div>
      <div class="du-bp opp${w==='opp'?' win':''}"><span class="du-bav">${duelEsc(D.emo)}</span><span class="du-bn">${N}</span><span class="du-bs">${D.opp}</span></div></div>
    <div class="du-stats">${st.map(x=>`<div>${x}</div>`).join('')}</div>
    ${D.badge?'<div class="du-badge">🏅 Nytt merke: 🔍 Feildetektiv!</div>':''}${D.coins?`<div class="du-coins">+${D.coins} 🪙</div>`:''}
    <div class="du-talk"><b>👪 Til ${duelLow(N)}:</b> ${duelEsc(duelTalk(D))}</div>
    <div class="du-btns"><button type="button" class="du-btn" onclick="duelQuit()">🗺️ Kartet</button><button type="button" class="du-btn go" onclick="duelAgain()">🔁 En duell til</button></div></div>`;
}
function duelAgain(){const D=DU;duelNew(D?{name:D.name,emo:D.emo,lvl:D.lvl}:duelStore());duelRender(true);}
// Tegn skjermen for fasen. fresh = ny fase som skal leses opp / scrolles til toppen
function duelRender(fresh){
  const s=duelScreen();if(!s)return;const D=DU,wr=document.getElementById('du-wrap');
  if(wr&&wr.classList)wr.classList.toggle('du-setup-on',!D);
  const ti=document.getElementById('du-title');if(ti)ti.textContent=D?`Utfordre ${duelLow(D.name)}`:'Utfordre pappa';
  const dots=document.getElementById('du-dots');if(dots)dots.innerHTML=D&&D.ph!=='done'?Array.from({length:DUEL_ROUNDS},(_,i)=>`<i class="${i<D.r?'on':i===D.r?'cur':''}"></i>`).join('')+`<span>${Math.min(D.r+1,DUEL_ROUNDS)}/${DUEL_ROUNDS}</span>`:'';
  if(D){
    const set=(id,v)=>{const e=document.getElementById(id);if(e&&e.textContent!==String(v))e.textContent=String(v);};
    set('du-nk',D.kidName);set('du-no',D.name);set('du-sk',D.kid);set('du-so',D.opp);set('du-avo',D.emo);
    const ak=document.getElementById('du-avk');if(ak&&!ak._du){ak._du=1;ak.textContent=D.kidEmo;if(typeof figHeroPoster==='function')try{figHeroPoster(ak);}catch(e){}}
    const kidTurn=['kid','kidDone','judgeCall','fix'].includes(D.ph),oppTurn=['oppIntro','adult','adultDone','judgeAns'].includes(D.ph);
    const pk=document.getElementById('du-pk'),po=document.getElementById('du-po');
    if(pk&&pk.classList)pk.classList.toggle('turn',kidTurn);if(po&&po.classList)po.classList.toggle('turn',oppTurn);
  }
  const st=document.getElementById('du-stage');if(!st)return;
  st.innerHTML=duelStageHTML();
  if(fresh){try{window.scrollTo(0,0);}catch(e){}}
  if(D&&D.ph==='done'&&fresh)duelCelebrate();
  if(fresh&&D)duelSayPhase();
}
function duelSayPhase(){
  const D=DU;if(!D)return;const N=D.name;
  if(D.ph==='kid')duelSayQ(D.cur.qd,'Din tur!');
  else if(D.ph==='oppIntro')duelSay((D.plan[D.r]||{}).kind==='judge'?`${N} sin tur! Du er dommer. Følg godt med!`:`${N} sin tur! ${N} har bare ti sekunder!`);
  else if(D.ph==='done'){const w=duelWinner(D);duelSay(w==='kid'?'Du vant!':w==='tie'?'Uavgjort! Dere er like gode!':`${N} vant denne gangen. Ta revansj!`);}
}
function duelCelebrate(){
  const D=DU,w=duelWinner(D),em=document.getElementById('du-fem'),bk=document.getElementById('du-bavk');
  if(w!=='opp'&&em&&typeof figHero==='function'){try{em.textContent=D.kidEmo;figHero(em,'win',{once:true});}catch(e){}}
  if(bk&&typeof figHeroPoster==='function')try{figHeroPoster(bk);}catch(e){}
  if(w==='kid'){if(!(typeof heroVictoryFx==='function'&&heroVictoryFx(150))&&!duelRM()&&typeof launch==='function')launch(150);if(typeof sndLvl==='function')sndLvl();if(typeof sidekickReact==='function')sidekickReact('celebrate');}
  else if(w==='tie'){if(!duelRM()&&typeof launch==='function')launch(70);if(typeof sndOk==='function')sndOk();}
  else{if(typeof tone==='function'){tone(523,.12);setTimeout(()=>tone(659,.18),120);}}
}

// ---- Knappen på klassekartet (hook: buildGradeMap i maps.js) ----
function duelDecorate(){
  let el=document.getElementById('duel-offer');
  if(!el){el=document.createElement('button');el.id='duel-offer';el.type='button';el.className='duel-offer';}
  const st=duelStore();
  el.innerHTML=`<span class="duel-offer-icon">${duelEsc(st.emo)}</span><span class="duel-offer-txt"><b>Utfordre ${duelEsc(duelLow(st.name))}!</b><span>Ta ${duelEsc(duelLow(st.name))} i en feil! 🔍</span></span><span class="duel-offer-go">⚔️</span>`;
  el.onclick=()=>duelOpen();
  const wrap=document.getElementById('adv-map-wrap');if(wrap&&wrap.insertAdjacentElement)wrap.insertAdjacentElement('beforebegin',el);
}
// Tastatur på PC: tall, komma, minus, ← og Enter
if(typeof document!=='undefined'&&typeof document.addEventListener==='function')document.addEventListener('keydown',e=>{
  const sc=document.getElementById('screen-duel');if(!sc||!sc.classList||!sc.classList.contains('active')||!DU)return;
  const t=e.target;if(t&&/^(INPUT|TEXTAREA)$/.test(t.tagName||''))return;
  const pop=document.getElementById('du-pop');if(pop&&pop.classList&&pop.classList.contains('show')){if(e.key==='Escape'){e.preventDefault();duelPopClose();}return;}
  if(!duelPadOn())return;const k=e.key;
  if(/^[0-9]$/.test(k))duelPress(k);else if(k==='Backspace')duelPress('del');else if(k==='Enter')duelPress('ok');else if(k===','||k==='.')duelPress(',');else if(k==='-')duelPress('neg');else if(k==='/')duelPress('/');else return;
  e.preventDefault();
});
