// Tester for Lynblikk (Pakke 1, K3): temaet flash1 i js/topics12.js, visFlash/VIS.die/VIS.hands i js/vis.js og oppvarmingen i loopNext.
// Fasitløseren er uavhengig av generatoren: den teller det barnet ser i bildet (prikker på terningen, fingre som er oppe,
// prikker og tomme ruter i tierrammene) og leser spørsmålet.
const fs=require('fs'),path=require('path');
module.exports=function({R,ok,CUR,ls,els,solve}){
  const J=JSON.stringify,renderVis=R('renderVis'),loopHint=R('loopHint'),loopReveal=R('loopReveal'),detectMisc=R('detectMisc'),EXTRA=R('window.EXTRA_SUBS');
  const topic=(g,id)=>CUR[g].topics.find(x=>x.id===id),T=topic(1,'flash1');
  const plain=h=>String(h).replace(/<[^>]*>/g,' ').replace(/\p{Extended_Pictographic}️?/gu,' ').replace(/\s+/g,' ').trim();
  const words=h=>plain(h).split(' ').filter(w=>/[\p{L}\d]/u.test(w)).length; // som tests/content2.test.js
  const hasNum=(s,n)=>new RegExp(`(^|[^\\d])${n}([^\\d]|$)`).test(String(s));
  const EMO=/\p{Extended_Pictographic}/u,BAD=/\b(pa|Naesten|Storst|sma|lan|gar|fa|forste|monster)\b|undefined|NaN|Infinity|\[object|\bnull\b/;
  const textOk=(s,w)=>{ok(!BAD.test(s),`flash: dårlig tekst (${w}): ${s}`);ok(!/ {2}| [,.!]|\p{L} \?|\b1 (fingre|tomme|prikker)\b/u.test(s),`flash: mellomrom/grammatikk (${w}): ${s}`);};
  const S=()=>R('S'),el=id=>R(`document.getElementById(${J(id)})`);
  const ans=v=>{el('ans-input').value=String(v);R('submitAnswer()');};

  // ---- Uavhengig løser: les bildet ----
  function look(h){
    const dice=h.split('<svg class="vd"').slice(1).map(s=>{const p=[...s.split('</svg>')[0].matchAll(/class="vd-pip" cx="(\d+)" cy="(\d+)"/g)].map(m=>`${m[1]},${m[2]}`);return p;});
    const hands=h.split('<svg class="vh-hand"').slice(1).map(s=>(s.split('</svg>')[0].match(/class="vh-up"/g)||[]).length);
    const frames=h.split('class="lv-frame"').slice(1).map(s=>[...s.split('</div>')[0].matchAll(/class="lv-c( lv-([12]))?/g)].map(m=>m[2]?+m[2]:0));
    return {dice,hands,frames};
  }
  // Gyldige terningmønstre (3 x 3 rutenett: 27, 50, 73)
  const DIE={1:[['50,50']],2:[['27,27','73,73'],['73,27','27,73']],3:[['27,27','50,50','73,73'],['73,27','50,50','27,73']],4:[['27,27','73,27','27,73','73,73']],
    5:[['27,27','73,27','50,50','27,73','73,73']],6:[['27,27','27,50','27,73','73,27','73,50','73,73'],['27,27','50,27','73,27','27,73','50,73','73,73']]};
  const dieOk=p=>(DIE[p.length]||[]).some(v=>J(v.slice().sort())===J(p.slice().sort()));
  function solveFlash(qd){
    const h=renderVis(Object.assign({},qd.vis,{flash:0})),L=look(h),q=qd.q;
    if(L.dice.length){ok(L.dice.length<=2&&L.dice.every(dieOk),`flash: terningen har et ukjent mønster ${J(L.dice)}`);
      ok(/^Hvor mange (prikker|til sammen)\?$/.test(q)&&(L.dice.length===2)===/til sammen/.test(q),`flash: spørsmålet passer ikke terningene: ${q}`);return L.dice.reduce((a,p)=>a+p.length,0);}
    if(L.hands.length){ok(/fingre/.test(q)&&L.hands.every(n=>n>=0&&n<=5),`flash: hender ${J(L.hands)} ${q}`);
      if(L.hands.length===2)ok(L.hands[0]===5&&L.hands[1]>0,`flash: to hender skal være en hel hånd og noen til ${J(L.hands)}`);
      return L.hands.reduce((a,b)=>a+b,0);}
    const F=L.frames;ok(F.length>=1&&F.length<=2&&F.every(f=>f.length===10),`flash: tierrammer ${J(F)}`);
    const all=[].concat(...F),filled=all.filter(Boolean).length;
    ok(all.every((k,i)=>!k||i===0||all[i-1]),`flash: prikkene fyller rammen fra start (rad for rad) ${J(F)}`);
    if(F.length===2)ok(F[0].every(Boolean),`flash: første ramme er full når det er to rammer ${J(F)}`);
    if(q==='Hvor mange mangler til 10?'){ok(F.length===1&&filled<10,`flash: mangler til 10 med én ramme ${J(F)}`);return all.filter(k=>!k).length;}
    ok(/^Hvor mange (prikker|til sammen)\?$/.test(q),`flash: ukjent spørsmål ${q}`);
    if(/til sammen/.test(q))ok(all.includes(1)&&all.includes(2)&&all.lastIndexOf(1)<all.indexOf(2),`flash: «og så n til» har to farger, de nye etter ${J(F)}`);
    return filled;
  }
  const quantity=v=>{const L=look(renderVis(v));return L.dice.length?L.dice.reduce((a,p)=>a+p.length,0):L.hands.length?L.hands.reduce((a,b)=>a+b,0):[].concat(...L.frames).filter(Boolean).length;};

  // ---- 1) Temaet: plass, valgfritt, monster, foreldretips, navn ----
  ok(!!T&&CUR[1].topics.indexOf(T)===CUR[1].topics.findIndex(x=>x.id==='ten1')+1,'flash: Lynblikk står rett etter Tiervenner');
  ok(T&&T.optional===true&&!R("mstCore(1).some(t=>t.id==='flash1')"),'flash: valgfritt tema, teller ikke for bossen');
  ok(T&&T.name==='Lynblikk'&&T.desc&&!/^[\x00-\x7f]+$/.test(T.icon)&&T.name.length<=20,'flash: navn, beskrivelse og ikon');textOk(T.name+' '+T.desc,'navn');
  {const m=R("FUN_MONSTERS['flash1']");ok(m&&m.e&&m.n&&m.a&&m.e!==T.icon&&m.n.length<=16,'flash: eget monster');}
  ok(R("typeof PAR_TOPIC['flash1']==='string'&&PAR_TOPIC['flash1'].length>20")&&R("!!(PAR_FAM['lynblikk']&&PAR_FAM['lynblikk'][1].length<=150)"),'flash: foreldretips for temaet og regnemåten');
  ok(R("T12_NOMINI.has('flash1')")&&R("mhMini({q:'5 + 2 = ?',eq:'5 + 2 = ?',ans:7},1,'flash1')")===null,'flash: ingen minioppgave i Lynblikk');
  ls.clear();R("recordRound(1,'ten1',6,8)");ok(R(`isTopicUnlocked(1,${CUR[1].topics.indexOf(T)})`)&&R(`isTopicUnlocked(1,${CUR[1].topics.indexOf(T)+1})`),'flash: åpnes med ⭐ i Tiervenner, og stenger ikke temaet etter');
  ls.clear();

  // ---- 2) Mange oppgaver på alle nivåer: fasit, bilde, hint, tilbakemelding, opplesing ----
  const lv0=R('t12Stars');R('t12Stars=function(){return globalThis.__flv;}');
  const setLvl=(st,idx)=>{R(`globalThis.__flv=${st};S={grade:1,topicId:'flash1',topic:CUR[1].topics.find(t=>t.id==='flash1'),questions:[],idx:${idx},score:0,streak:0,combo:0,current:null,answered:false}`);};
  const stat={},subs=new Set(),keys=new Set();
  for(const st of [0,1,2])for(const idx of [0,3,7])for(let i=0;i<250;i++){
    setLvl(st,idx);const qd=T.gen(1,'flash1'),k=`${st}:${idx}`,s=stat[k]=stat[k]||[];s.push(qd);subs.add(qd.sub);keys.add(qd.key);
    const a=qd.ans,vh=renderVis(qd.vis);
    // fasit og regnestykket (eq = strukturen, til resultatlisten)
    let exp;try{exp=solveFlash(qd);}catch(e){ok(false,`flash: løseren krasjet ${e.message} (${qd.q})`);}
    ok(exp===a,`flash: feil fasit ${qd.sub} ${qd.q} → ${a} (bildet viser ${exp}) ${J(qd.vis)}`);
    ok(Number.isInteger(a)&&a>=1&&a<=20&&!qd.choices&&!qd.ops,`flash: svar med tall 1–20 (${a})`);
    ok(typeof qd.eq==='string'&&solve(qd.eq)===a,`flash: eq ${qd.eq} = ${a}`);
    // bildet vises kort, og ingen tall står i det
    ok(qd.vis.flash>=1000&&qd.vis.flash<=2500,`flash: visningstid ${qd.vis.flash}`);
    ok(/^<div class="vf" style="--vf:\d+ms">/.test(vh)&&(vh.match(/class="vf-again"/g)||[]).length===1&&(vh.match(/class="vf-cover"/g)||[]).length===1,`flash: lynbilde med én «Se igjen» ${qd.sub}`);
    ok(!/\d/.test(plain(vh))&&!/aria-label="[^"]*\d/.test(vh),`flash: bildet har ikke tallet som tekst (${plain(vh)})`);
    ok(!/\d/.test(qd.q.replace(/\b10\b/,'')),`flash: spørsmålet røper ikke antallet: ${qd.q}`);
    // hintet: strukturen, ikke svaret
    ok(typeof qd.hint==='string'&&words(qd.hint)<=6&&!hasNum(qd.hint,a),`flash: hint for langt eller røper svaret: ${qd.hint} (${a})`);textOk(qd.hint,'hint');
    ok(qd.hv&&!qd.hv.flash&&quantity(qd.hv)===quantity(Object.assign({},qd.vis,{flash:0})),`flash: hintbildet viser det samme antallet, uten blink ${J(qd.hv)}`);
    if(['l1r','l1f'].includes(qd.sub)&&a>5)ok(/og \d til$|^To (fulle rader|hele hender)$/.test(qd.hint),`flash: hint med 5-strukturen: ${qd.hint}`);
    if(qd.sub==='l1r'&&a>5){const F=look(renderVis(qd.hv)).frames[0];ok(F.filter(k=>k===1).length===5&&F.filter(k=>k===2).length===a-5,`flash: hintbildet viser 5 og ${a-5} i to farger`);}
    if(qd.sub==='l1x'){const F=look(renderVis(qd.hv)).frames;ok(/^10 og \d til$/.test(qd.hint)&&F[0].every(k=>k===1)&&F[1].filter(k=>k===2).length===a-10,`flash: 10 og ${a-10} til, i to farger`);}
    if(qd.sub==='l1o')ok(/^Full (rad|ramme) og \d til$|^Rammen er full$/.test(qd.hint),`flash: «og så n til»: ${qd.hint}`);
    for(const w of [a+1,a-1,a+2,a+10,a>=12?+String(a).split('').reverse().join(''):null].filter(v=>v!=null&&v>=0&&v!==a)){
      R('S').current=qd;const h=loopHint(qd,w,detectMisc(qd,w)),hv=renderVis(h.v);
      ok(h.t&&words(h.t)<=10&&!hasNum(h.t,a)&&!/=\s*\d/.test(h.t),`flash: hint ved første feil røper svaret eller er langt: ${h.t} (${a})`);textOk(h.t,'loopHint');
      ok(hv.length>40&&!/class="vf"/.test(hv)&&!new RegExp(`>${a}<`).test(hv),`flash: hint uten bilde, med blink eller med svaret ${J(h.v)}`);
      if(Math.abs(w-a)<=2)ok(h.t===qd.hint+'!',`flash: hintet er strukturen (${h.t})`);
      R('S').current=Object.assign({},qd,{givenTxt:String(w)});let f='';try{f=T.fb(qd.q,w,a);}catch(e){f='THROW '+e.message;}
      ok(f.includes(`<strong>${a}</strong>`)&&!/THROW|Du svarte/.test(f)&&words(f)<=12,`flash: tilbakemelding (${words(f)} ord): ${plain(f)}`);textOk(f.replace(/<[^>]*>/g,''),'fb');}
    const rv=loopReveal(qd);ok(rv&&!rv.flash&&renderVis(rv).length>40,'flash: bilde når svaret vises');
    // opplesing
    ok(typeof qd.say==='string'&&qd.say.length>8&&!EMO.test(qd.say)&&/[?.!]$/.test(qd.say)&&!/ [+=·-] /.test(qd.say),`flash: say ${qd.say}`);textOk(qd.say,'say');
    ok(R('ttsQText')(qd)===R('ttsText')(qd.say),'flash: opplesingen bruker say');
    ok(qd.strat==='lynblikk'&&qd.type==='Lynblikk'&&EXTRA[qd.sub]&&R('fmtSub')(qd.sub)===EXTRA[qd.sub]&&qd.key.startsWith(qd.sub+'|'),`flash: sub/strat/key ${qd.sub}`);
  }
  R('S').current=null;
  ok(J([...subs].sort())===J(['l1d','l1f','l1m','l1o','l1r','l1t','l1x']),`flash: alle deloppgavene finnes ${[...subs]}`);
  ok(keys.size>=50,`flash: mange ulike oppgaver (${keys.size})`);

  // ---- 3) Trapp: terning → fingre/tierramme → mangler til 10 → to tierrammer og «7, og så 2 til» ----
  const share=(k,f)=>stat[k].filter(f).length/stat[k].length,mean=(k,f)=>stat[k].reduce((s,q)=>s+f(q),0)/stat[k].length;
  ok(share('0:0',q=>q.sub==='l1t')>.3&&share('2:7',q=>q.sub==='l1t')===0,'flash: trapp: terningen først');
  ok(share('0:0',q=>['l1m','l1o','l1x','l1d'].includes(q.sub))===0&&stat['0:0'].every(q=>q.ans<=7),'flash: trapp: første steg bare små antall (terning, én hånd, tierramme til 7)');
  ok(share('0:7',q=>q.sub==='l1m')>0&&share('1:3',q=>q.sub==='l1m')>.1,'flash: trapp: «mangler til 10» fra nivå 1 (også sist i første runde)');
  ok(share('1:3',q=>['l1o','l1x'].includes(q.sub))<share('2:3',q=>['l1o','l1x'].includes(q.sub)),'flash: trapp: flere «og så n til» og to tierrammer med stjerner');
  ok(stat['1:3'].every(q=>q.sub!=='l1o'||q.ans<=10)&&stat['2:3'].some(q=>q.sub==='l1o'&&q.ans>10),'flash: «og så n til» går over tieren først på nivå 2');
  ok(mean('0:0',q=>q.ans)<mean('1:3',q=>q.ans)&&mean('1:3',q=>q.ans)<mean('2:7',q=>q.ans),'flash: trapp: større antall oppover');
  ok(mean('0:0',q=>q.vis.flash)>mean('2:3',q=>q.vis.flash)&&stat['2:3'].every(q=>q.vis.flash>=1500),'flash: litt kortere visning med stjerner, men aldri under 1,5 s');
  R('(f=>{t12Stars=f;})')(lv0);ls.clear();

  // ---- 4) «Se igjen» virker én gang ----
  {const cls=new Set(),w={classList:{contains:c=>cls.has(c),add:c=>cls.add(c)},closest:()=>null},b={closest:()=>w,disabled:false};
   ok(R('visFlashAgain')(b)===true&&cls.has('vf-re')&&b.disabled,'flash: «Se igjen» viser bildet igjen');
   ok(R('visFlashAgain')(b)===false,'flash: «Se igjen» virker bare én gang');
   ok(R('visFlashAgain')(null)===false&&R('visFlashAgain')({})===false,'flash: «Se igjen» tåler rare kall');}
  ok(R("renderVis({kind:'tenframe',a:7})").indexOf('class="vf"')<0&&/--vf:1500ms/.test(R("renderVis({kind:'die',n:4,flash:1500})"))&&/--vf:3000ms/.test(R("renderVis({kind:'die',n:4,flash:99999})")),'flash: bare bilder med flash blinker, og tiden har et tak');
  ok(J(look(R("renderVis({kind:'hands',a:5,b:3})")).hands)==='[5,3]'&&J(look(R("renderVis({kind:'hands',a:4})")).hands)==='[4]','flash: hender med fingre oppe');
  ok(look(R("renderVis({kind:'die',d:[6,2],r:3})")).dice.every(dieOk),'flash: to terninger, også vridd');
  // CSS: rolig dekke etter --vf, knapp først etter dekket, stor nok på nettbrett, redusert bevegelse, hintet skjult til første feil
  {const css=fs.readFileSync(path.join(__dirname,'..','css','content.css'),'utf8');
   ok(/\.vf-cover\{[^}]*animation:vfHide \.5s ease var\(--vf,1500ms\) forwards/.test(css)&&/\.vf\.vf-re \.vf-cover\{animation-name:vfHide2;\}/.test(css),'flash: CSS: dekket tones inn etter visningstiden, og «Se igjen» starter den på nytt');
   ok(/\.vf-again\{pointer-events:auto;min-height:44px;min-width:44px;[^}]*touch-action:manipulation/.test(css)&&/\.vf\.vf-re \.vf-again\{display:none;\}/.test(css),'flash: CSS: «Se igjen» på dekket er stor nok for en finger og blir borte etter bruk');
   ok(/class="vf-cover"><span class="vf-eyes"[^>]*>🙈<\/span><button type="button" class="vf-again" onclick="visFlashAgain\(this\)"/.test(R("renderVis({kind:'die',n:3,flash:1500})")),'flash: «Se igjen» står på dekket (synlig bare når bildet er dekket)');
   ok(/#q-card:has\(\.vf\) \.q-hint\{display:none;\}/.test(css)&&/:has\(\.fb-box\.correct,\.fb-box\.wrong\) \.vf-cover/.test(css),'flash: CSS: hintet skjult mens bildet står, bildet tilbake etter svaret');
   ok(/prefers-reduced-motion:reduce\)\{[^\n]*\.vf-cover/.test(css)&&!/infinite/.test(css.slice(css.indexOf('Lynblikk'))),'flash: CSS: redusert bevegelse og ingen blinking');}

  // ---- 5) I kampen: prøv igjen med strukturhint, så fasit; en hel runde teller som vanlig ----
  ls.clear();R("startGame(1,'flash1')");
  {const q=S().current;ok(q&&q.vis&&q.vis.flash&&/class="vf"/.test(renderVis(q.vis)),'flash: kampen starter med et lynbilde');
   ans(q.ans+1);ok(!S().answered&&el('loop-help').innerHTML.includes(q.hint)&&!/class="vf"/.test(el('loop-help').innerHTML),'flash: første feil gir strukturhintet med bilde uten blink');
   ans(q.ans);ok(S().answered&&S().questions[0].fixed===true&&S().questions[0].ok===false,'flash: riktig på andre forsøk');
   R('handleNext()');const q2=S().current;ans(q2.ans+1);ans(q2.ans+2);
   ok(S().answered&&el('fb-box').innerHTML.includes(`<strong>${q2.ans}</strong>`),'flash: andre feil viser fasit og strukturen');}
  ls.clear();
  {R("startGame(1,'flash1')");for(let i=0;i<14&&!R('loopRoundOver()');i++){if(i)R('handleNext()');ans(S().current.ans);}
   const Q=S().questions.filter(x=>!x.revenge&&!x.mini);ok(Q.length===8&&Q.every(x=>x.ok)&&new Set(Q.map(x=>x.k)).size===8,'flash: en runde = 8 ulike lynblikk');
   R('showChest()');ok(R("topicStars(1,'flash1')")>=2,'flash: feilfri runde gir stjerner');R('closeChest()');}

  // ---- 6) Oppvarming i Pluss til 10, Minus til 10 og Tiervenner ----
  const play=(id,right)=>{R(`startGame(1,'${id}')`);for(let i=0;i<20;i++){const q=S().current;const v=right(q);ans(v);if(!S().answered)ans(Array.isArray(q.choices)&&q.choices.length?String(q.ansTxt??q.ans):q.ans);if(R('loopRoundOver()'))break;R('handleNext()');}return S().questions;};
  const rightOf=q=>Array.isArray(q.choices)&&q.choices.length?String(q.ansTxt??q.ans):q.ans;
  const isWarm=x=>x.mini&&/^l1/.test(x.sub);
  ls.clear();{let n=0;for(let r=0;r<15;r++)if(play('add10',rightOf).some(isWarm))n++;ok(n===0,'flash: ingen oppvarming før barnet har spilt Lynblikk');}
  ls.clear();R("recordRound(1,'flash1',5,8)");
  {let warm=0,bad=0,first=true,one=true,eight=true,miniOne=true,extra2=true,subsOk=true,level=true;const label=[];
   for(const id of ['add10','sub10','ten1'])for(let r=0;r<24;r++){const Q=play(id,rightOf),W=Q.filter(isWarm);
     if(W.length){warm++;if(!isWarm(Q[0]))first=false;}
     if(W.length>1)one=false;if(Q.filter(x=>!x.revenge&&!x.mini).length!==8)eight=false;if(Q.filter(x=>x.mini).length>1)miniOne=false;if(Q.filter(x=>x.revenge||x.mini).length>2)extra2=false;
     W.forEach(x=>{if(!({add10:['l1o','l1f','l1r'],sub10:['l1r','l1f','l1m'],ten1:['l1m']})[id].includes(x.sub))subsOk=false;if(x.sub==='l1o'&&x.correct>10)level=false;if(!x.ok)bad++;});}
   ok(warm>=12&&warm<=60,`flash: oppvarming omtrent annenhver runde (${warm} av 72)`);
   ok(first&&one,'flash: oppvarmingen er første oppgave, høyst én per runde');
   ok(eight&&miniOne&&extra2,'flash: runden har fortsatt 8 nye oppgaver, én lynoppgave og høyst 2 ekstra');
   ok(subsOk&&level&&bad===0,'flash: oppvarmingen passer temaet (tiervenner: mangler til 10) og har riktig fasit');}
  // Teller ikke: stjerner, statistikk og tilpasning bare fra de 8 nye
  {let Q=null;for(let r=0;r<40&&!(Q&&Q.some(isWarm));r++){ls.clear();R("recordRound(1,'flash1',5,8)");Q=play('ten1',q=>isWarm(q)||q.mini?(rightOf(q)===q.ans?q.ans+1:rightOf(q)):rightOf(q));}
   ok(Q&&Q.some(isWarm),'flash: fant en runde med oppvarming');
   if(Q&&Q.some(isWarm)){const w=Q.find(isWarm),st=R('mhLoad')('mh_stats',{}),d=st[R('mhDay()')];
     ok(!w.ok&&w.fixed&&R('roundScore()').n===8&&R('roundScore()').c===8&&S().score===8,'flash: en bommet oppvarming trekker ikke ned runden');
     ok(d&&d.t['1:ten1'][0]===8&&d.x&&d.x[0]>=1,'flash: statistikken teller oppvarmingen som ekstra');}}
  // Ikke i andre temaer, boss, repetisjon eller 2. klasse; tilbakemeldingen viser fasit
  {ls.clear();R("recordRound(1,'flash1',5,8)");let any=false;
   for(let r=0;r<12;r++){for(const id of ['add20','cmp1','flash1'])if(play(id,rightOf).some(x=>x.mini&&/^l1/.test(x.sub)&&x.sub&&id!=='flash1'))any=true;}
   R("startGame(1,'add10');S.questions=[];S.lp=null;S.maxQ=6");for(let i=0;i<20;i++){R('S.questions=[];S.lp=null');if(R('loopNext()').warm)any=true;}
   R("startGame(1,'add10');S.boss=true");for(let i=0;i<20;i++){R('S.questions=[];S.lp=null');if(R('loopNext()').warm)any=true;}
   R("startGame(2,'add100')");for(let i=0;i<20;i++){R('S.questions=[];S.lp=null');if(R('loopNext()').warm)any=true;}
   ok(!any,'flash: oppvarming bare i add10/sub10/ten1, ikke i boss, repetisjon eller 2. klasse');
   let w=null;for(let i=0;i<60&&!w;i++){R("startGame(1,'add10')");if(S().current.warm)w=S().current;}
   ok(w&&w.mini&&el('q-cat').textContent==='⚡ Lynoppgave','flash: oppvarmingen vises som lynoppgave (bonus)');
   if(w){ans(w.ans+1);ans(w.ans+2);const f=el('fb-box').innerHTML;ok(S().answered&&f.includes(`<strong>${w.ans}</strong>`)&&words(f)<=14,`flash: tilbakemelding på oppvarmingen viser fasit: ${plain(f)}`);}}
  ls.clear();

  // ---- 7) Lær: tre steg om strukturen, så én ekte oppgave med lynbilde ----
  {const LG=R('LEARN_GUIDES').flash1;ok(Array.isArray(LG)&&LG.length>=4&&LG.length<=6,'flash: Lær har 4–6 steg');
   if(LG){LG.forEach(s=>{ok(s.visual&&s.visual.length>40&&!/undefined|NaN/.test(s.visual),`flash: Lær-bilde ${s.title}`);ok(words(s.text)<=22,`flash: Lær-tekst lang: ${s.text}`);textOk(s.text,'Lær');textOk(s.title,'Lær');});
     const last=LG[LG.length-1],a=last.ask;ok(/din tur/i.test(last.title)&&a&&LG.filter(s=>s.ask).length===1,'flash: Lær slutter med én oppgave');
     if(a){ok(a.vis&&a.vis.flash&&solveFlash(a)===a.ans&&solve(a.eq)===a.ans,'flash: Lær-oppgaven blinker og har riktig fasit');
       ok(a.say&&!EMO.test(a.say)&&a.help&&words(a.help.t)<=12&&!hasNum(a.help.t,a.ans)&&!a.help.v.flash&&quantity(a.help.v)===a.ans,`flash: Lær-hintet viser strukturen, ikke svaret: ${a.help&&a.help.t}`);
       const pr=R("learnPractice(1,'flash1',CUR[1].topics.find(t=>t.id==='flash1'),LEARN_GUIDES.flash1[LEARN_GUIDES.flash1.length-1])");ok(pr&&pr.qd&&pr.qd.ans===a.ans,'flash: Lær har en ekte øvingsoppgave');}}}

  // ---- 8) Pause (K1, mh_pause): oppvarmingen kommer ikke på nytt, og et lynblikk tåler å lagres og vises igjen ----
  {const warmStart=id=>{for(let i=0;i<80;i++){R(`battleStart(1,'${id}',null)`);if(S().current.warm)return S().current;}return null;};
   ls.clear();R("recordRound(1,'flash1',5,8)");let w=warmStart('ten1');ok(!!w,'flash: pause: fant en runde med oppvarming');
   if(w){ans(w.ans);R('handleNext()');ans(rightOf(S().current));const n0=S().questions.length;ok(R('pauseSave()')===true,'flash: pause: runden med oppvarming lagres');
     const P=R("pauseGet(1,'ten1')");ok(P&&P.lp&&P.lp.warm===1&&P.q.filter(x=>x.mini).length===1,'flash: pause: oppvarmingen er lagret som brukt');
     R("battleStart(1,'ten1',pauseGet(1,'ten1'))");ok(S().questions.length===n0&&!S().current.warm,'flash: pause: fortsettelsen starter ikke med en ny oppvarming');
     let more=0;for(let i=0;i<14&&!R('loopRoundOver()');i++){if(S().answered)R('handleNext()');if(S().current.warm)more++;ans(rightOf(S().current));if(!S().answered)ans(rightOf(S().current));}
     const Q=S().questions;ok(more===0&&Q.filter(x=>x.mini).length===1&&Q.filter(x=>!x.revenge&&!x.mini).length===8,'flash: pause: høyst én oppvarming i den fortsatte runden, og fortsatt 8 nye');}
   // oppvarmingen midt i «prøv igjen»: lagres og vises igjen med lynbilde og strukturhint, uten å telle på nytt
   ls.clear();R("recordRound(1,'flash1',5,8)");w=warmStart('sub10');ok(!!w,'flash: pause: fant en oppvarming i Minus til 10');
   if(w){ans(w.ans+1);ok(!S().answered&&R('pauseSave()')===true,'flash: pause: oppvarming midt i prøv igjen lagres');
     R("battleStart(1,'sub10',pauseGet(1,'sub10'))");const c=S().current;
     ok(c&&c.warm&&c.mini&&c.vis&&c.vis.flash&&/class="vf"/.test(el('q-vis').innerHTML)&&el('loop-help').innerHTML.includes(c.hint),'flash: pause: oppvarmingen vises igjen som lynbilde med hintet');
     ans(c.ans);ok(S().answered&&S().questions.length===1&&S().questions[0].fixed&&!S().questions[0].ok,'flash: pause: riktig på andre forsøk, ingenting telles to ganger');}
   // et vanlig lynblikk som ikke er besvart ennå
   ls.clear();R("battleStart(1,'flash1',null)");ans(S().current.ans);R('handleNext()');const q=S().current;
   ok(R('pauseSave()')===true,'flash: pause: Lynblikk-runden lagres');
   R("battleStart(1,'flash1',pauseGet(1,'flash1'))");const c=S().current;
   ok(c&&c.key===q.key&&c.vis&&c.vis.flash===q.vis.flash&&J(c.hv)===J(q.hv)&&/^<div class="vf"/.test(el('q-vis').innerHTML),'flash: pause: samme lynblikk vises igjen, med flash');
   ans(c.ans+1);ok(!S().answered&&el('loop-help').innerHTML.includes(c.hint),'flash: pause: hintet virker etter fortsettelsen');
   ans(c.ans);ok(S().answered&&S().questions.length===2,'flash: pause: svaret telles én gang');
   ls.clear();}
  R('S').current=null;R('S').boss=false;
};
