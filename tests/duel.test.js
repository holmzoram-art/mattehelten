// Mattehelten – tester for «Utfordre pappa» (duel.js): plan og omganger, at hemmelige feil er ekte feil av riktig type, oppgaveutvalg,
// poeng i alle utfall, forklaringer, samtalestarter, merket og mynter, og at stjerner/mestring/statistikk/S ikke endres. Kjøres av tests/run.js.
module.exports=function({R,ok,CUR,ls,ctx,solve}){
  const day=()=>R('mhDay(0)');
  const reset=()=>{ls.clear();R('DU=null;duelSel=null;unlockedAchievements={};prog=mhProg();0');};
  const rr=(g,id,c,n)=>R(`recordRound(${g},'${id}',${c},${n},'${day()}')`);
  const D=()=>R('DU');
  const isCh=qd=>Array.isArray(qd.choices)&&qd.choices.length>0;
  const key=qd=>String(qd.ansTxt!=null?qd.ansTxt:isCh(qd)?qd.ans:R('nf')(qd.ans));
  const BAD=/undefined|NaN|null|\[object|\$\{/;
  const words=s=>String(s).trim().split(/\s+/).length;

  // ---- 1) Merket og lagring ----
  reset();
  ok(R("BADGES.some(b=>b.id==='feildetektiv'&&b.icon==='🔍'&&!b.secret)")&&R("!!ACHIEVEMENTS.feildetektiv"),'duel: merket Feildetektiv finnes i BADGES');
  let st=R('duelStore()');ok(st.name==='Pappa'&&st.emo==='🧔'&&st.lvl==='adult'&&st.n===0&&st.caught===0,'duel: standard motstander er Pappa');
  for(const bad of ['{ødelagt','[1,2]','"tekst"','null','{"name":5,"n":"x","caught":-3,"lvl":"zzz"}']){ls.set('mh_duel',bad);let s=null;try{s=R('duelStore()');}catch(e){s=null;}
    ok(s&&s.name==='Pappa'&&s.n===0&&s.caught===0&&s.lvl==='adult',`duel: ødelagt mh_duel (${bad}) gir standardverdier`);}
  ls.set('mh_duel',JSON.stringify({name:'Mamma',emo:'👩',lvl:'adult',n:4,caught:7}));st=R('duelStore()');ok(st.name==='Mamma'&&st.n===4&&st.caught===7,'duel: motstander og tellere huskes');

  // ---- 2) Plan: 6 omganger, 3 voksenoppgaver + 3 dommer-runder, 2 hemmelige feil, dommer tidlig ----
  let planOk=true,early=true,firstOk=true,errOnJudge=true,varied=new Set();
  for(let i=0;i<400;i++){const first=i%4===0,p=R(`duelPlan(${first})`);
    const nj=p.filter(x=>x.kind==='judge').length,na=p.filter(x=>x.kind==='adult').length,ne=p.filter(x=>x.err).length;
    if(p.length!==6||nj!==3||na!==3||ne!==2)planOk=false;
    if(p.some(x=>x.err&&x.kind!=='judge'))errOnJudge=false;
    if(p[0].kind!=='judge'&&p[1].kind!=='judge')early=false;
    if(first&&!(p[0].kind==='judge'&&p[0].err))firstOk=false;
    if(!first)varied.add(p.map(x=>x.kind[0]+(x.err?'!':'')).join(''));}
  ok(planOk,'duel: plan = 6 omganger, 3 voksenoppgaver, 3 dommer-runder, 2 hemmelige feil');
  ok(errOnJudge,'duel: hemmelige feil bare i dommer-runder');
  ok(early,'duel: en dommer-runde i omgang 1 eller 2');
  ok(firstOk,'duel: første duell noensinne starter med en dommer-runde med feil');
  ok(varied.size>=8,`duel: planen varierer (${varied.size} ulike)`);
  ok(R('DUEL_ROUNDS')===6&&R('DUEL_SECS')===10,'duel: 6 omganger, 10 sekunder');

  // ---- 3) Hemmelige feil er ekte, typiske feil, og av den typen detectMisc gir ----
  const seen={},rev=n=>+String(n).split('').reverse().join('');
  let real=true,typed=true,consist=true,solved=0,withBl=0,total=0,secretOk=true,explOk=true,visOk=true,fixOk=true;
  for(const g of [1,2])for(const t of CUR[g].topics){for(let i=0;i<250;i++){const qd=t.gen(g,t.id);total++;
    ctx.__q=qd;const bs=R('duelBlunders(__q)');if(!bs.length)continue;withBl++;
    for(const b of bs){seen[b.misc]=(seen[b.misc]||0)+1;
      if(R(`detectMisc(__q,${JSON.stringify(b.given)})`)!==b.misc)consist=false;
      if(R(`duelIsRight(__q,${JSON.stringify(String(b.given))})`)!==false)real=false;
      if(isCh(qd)){if(!qd.choices.map(String).includes(String(b.given))||String(b.given)===key(qd))real=false;continue;}
      const c=qd.ans,o=qd.ops||{},v=b.given;
      if(!(Number.isInteger(v)&&v>=0&&v!==c))real=false;
      const base=qd.eq||qd.q,s=solve(base);if(s!==undefined){solved++;if(Math.abs(s-v)<1e-9)real=false;}
      // uavhengig sjekk av feiltypen
      const T={snudd:()=>v===rev(c)&&c>=10,ti:()=>Math.abs(v-c)===10,en:()=>Math.abs(v-c)===1,
        starttall:()=>Math.abs(v-c)===1,pluss:()=>o.op==='-'&&!o.unk?v===o.a+o.b:o.op==='·'?v===o.a+o.b:o.unk?v>c:true,minus:()=>o.op==='+'&&v===Math.abs(o.a-o.b),
        veksling:()=>o.op==='-'&&v>c,dobbel:()=>o.op==='half'&&v===2*o.a,halv:()=>o.op==='dbl'&&v===o.a/2,likhet:()=>qd.strat==='likhet',plass:()=>v*10===c};
      if(!T[b.misc]||!T[b.misc]())typed=false;
      // Forklaring til barnet: kort, nevner Pappa, viser riktig svar; bilde med tierramme/tallinje/klosser
      const ex=R(`duelExplain(__q,${JSON.stringify(v)},'${b.misc}','Pappa')`);
      if(!/^Pappa /.test(ex)||words(ex)>14||BAD.test(ex))explOk=false;
      if(!String(R('duelEqAns(__q)')).includes(key(qd)))explOk=false;
      if(qd.ops&&g===1&&!qd.vis&&!R(`renderVis(duelVis(__q,${v},'${b.misc}',true))`))visOk=false;
      // «Vis riktig svar»: tre valg med riktig svar og den voksnes svar, ingen like
      const op=R(`duelFixOpts(__q,${v})`);if(op.length!==3||op.filter(x=>x.ok).length!==1||op.find(x=>x.ok).t!==key(qd)||!op.some(x=>x.t===R('nf')(v))||new Set(op.map(x=>x.t)).size!==3)fixOk=false;
    }
    const bl=R('duelBlunder(__q)');R('__D={cur:{qd:__q,bl:duelBlunder(__q)}}');const sec=R('duelSecret(__D)');
    if(!/^🤫 Pssst! (Svar|Trykk på «)/.test(sec)||!sec.includes(String(R('__D.cur.bl.given')))||!/med vilje/.test(sec))secretOk=false;
    if(!bl)secretOk=false;}}
  ok(withBl>total*.4,`duel: mange barneoppgaver kan få en hemmelig feil (${withBl} av ${total})`);
  ok(consist,'duel: detectMisc gir samme feiltype som den hemmelige feilen');
  ok(real,'duel: den hemmelige feilen er alltid et galt svar');
  ok(solved>200,`duel: uavhengig løser bekrefter feilene (${solved})`);
  ok(typed,'duel: feiltypen stemmer med tallene (starttall ±1, snudde sifre, pluss for minus …)');
  ['starttall','snudd','pluss','minus','veksling','ti','en','dobbel','halv'].forEach(m=>ok(seen[m]>0,`duel: feiltypen ${m} forekommer (${JSON.stringify(seen)})`));
  ok(secretOk,'duel: den lille skriften sier hva den voksne skal svare med vilje');
  ok(explOk,'duel: forklaringen er kort, nevner den voksne og riktig svar');
  ok(visOk,'duel: forklaringen har bilde (tierramme/tallinje) i 1. klasse');
  ok(fixOk,'duel: «vis riktig svar» har tre ulike valg med fasit og den voksnes svar');
  // Typiske eksempler
  R("__q={q:'8 + 3 = ?',ans:11,ops:{a:8,b:3,op:'+'}}");let ex=R('duelBlunders(__q)').map(b=>b.misc+':'+b.given);
  ok(ex.includes('starttall:10'),`duel: 8 + 3 → «10» er starttall (${ex})`);ok(ex.includes('snudd:11')===false,'duel: 11 snudd er 11 (ingen feil)');
  R("__q={q:'7 + 5 = ?',ans:12,ops:{a:7,b:5,op:'+'}}");ex=R('duelBlunders(__q)').map(b=>b.misc+':'+b.given);
  ok(ex.includes('snudd:21')&&ex.includes('minus:2')&&ex.includes('ti:22'),`duel: 7 + 5 → 21 snudd, 2 minus, 22 ti (${ex})`);
  R("__q={q:'9 - 2 = ?',ans:7,ops:{a:9,b:2,op:'-'}}");ex=R('duelBlunders(__q)').map(b=>b.misc+':'+b.given);
  ok(ex.includes('pluss:11'),`duel: 9 - 2 → 11 er pluss i stedet for minus (${ex})`);
  R("__q={q:'42 - 17 = ?',ans:25,ops:{a:42,b:17,op:'-'}}");ex=R('duelBlunders(__q)').map(b=>b.misc+':'+b.given);
  ok(ex.includes('veksling:35')&&ex.includes('snudd:52'),`duel: 42 - 17 → 35 veksling, 52 snudd (${ex})`);
  ok(R("duelBlunders({q:'Stemmer det?',ans:'Ja',choices:['Ja','Nei'],whyM:{Nei:'en'}})").length===0,'duel: Ja/Nei blir ikke dommer-oppgave');
  ok(R("duelBlunders({q:'5 + 0 = ?',ans:5,ops:{a:5,b:0,op:'+'}})").length>0&&!R("duelJudgeOk({q:'5 + 0 = ?',ans:5,ops:{a:5,b:0,op:'+'}})"),'duel: 0-oppgaver blir ikke dommer-oppgave');
  R("__q={q:'Hva er klokka?',ans:'Klokka 6',choices:['Klokka 12','Klokka 7','Klokka 6'],whyM:{'Klokka 12':'visere'}}");
  ok(JSON.stringify(R('duelBlunders(__q)'))==='[{"given":"Klokka 12","misc":"visere"}]','duel: valgoppgave: feilen er valget med feiltype (visere)');
  R('__D={cur:{qd:__q,bl:{given:"Klokka 12",misc:"visere"}}}');ok(R('duelSecret(__D)')==='🤫 Pssst! Trykk på «Klokka 12» med vilje.','duel: hemmelig beskjed for valgoppgave');
  R("__D={cur:{qd:{q:'8 + 3 = ?',ans:11},bl:null}}");ok(R('duelSecret(__D)')==='🤫 Pssst! Svar riktig nå.','duel: ærlig runde har også liten skrift');

  // ---- 4) Riktig svar (som i kampen) ----
  ok(R("duelIsRight({ans:11},'11')")===true&&R("duelIsRight({ans:11},'10')")===false&&R("duelIsRight({ans:11},'')")===null&&R("duelIsRight({ans:11},'-')")===null,'duel: tallsvar sjekkes, tomt/ugyldig = null');
  ok(R("duelIsRight({ans:2.5},'2,5')")===true&&R("duelIsRight({ans:0.42,ansTxt:'5/12'},'10/24')")===true&&R("duelIsRight({ans:0.42,ansTxt:'5/12'},'3/7')")===false,'duel: komma og brøk som i kampen');
  ok(R("duelIsRight({ans:'Ja',choices:['Ja','Nei']},'Ja')")===true&&R("duelIsRight({ans:'Ja',choices:['Ja','Nei']},'Nei')")===false,'duel: valgsvar');

  // ---- 5) Oppgaveutvalg: barnets egne åpne temaer (ikke valgfrie), dommer fra temaer med ⭐, voksenoppgaver fra 5.–7. ----
  reset();
  let ids=R('duelKidTopics(1)').map(t=>t.id);ok(JSON.stringify(ids)==='["add10"]',`duel: nytt barn i 1. klasse får bare første tema (${ids})`);
  ok(R('duelGrade()')===1,'duel: nytt barn = 1. klasse');
  rr(1,'add10',8,8);rr(1,'sub10',7,8);rr(1,'ten1',3,8);
  ids=R('duelKidTopics(1)').map(t=>t.id);
  const open=CUR[1].topics.filter((t,i)=>R(`isTopicUnlocked(1,${i})`)).map(t=>t.id);
  ok(ids.includes('add10')&&ids.includes('sub10')&&ids.includes('ten1')&&ids.every(id=>open.includes(id)),`duel: barnets oppgaver fra åpne temaer (${ids})`);
  ok(!ids.some(id=>CUR[1].topics.find(t=>t.id===id).optional),'duel: valgfrie temaer er ikke med');
  ids=R('duelJudgeTopics(1)').map(t=>t.id);ok(JSON.stringify(ids.sort())==='["add10","sub10"]',`duel: dommer-oppgaver bare fra temaer med ⭐ (${ids})`);
  R("setSetting('startGrade',2)");ok(R('duelGrade()')===2,'duel: barnets trinn følger «Gå til kamp» (startGrade 2)');R("setSetting('startGrade',1)");
  const ad=R("duelAdultTopics('adult')"),sb=R("duelAdultTopics('sib')");
  ok(ad.length===8&&ad.every(x=>x.g>=5&&x.g<=7),`duel: voksenoppgaver fra 5.–7. klasse (${ad.map(x=>x.t.id)})`);
  ok(sb.length===6&&sb.every(x=>x.g>=3&&x.g<=4),'duel: storesøster/-bror får 3.–4. klasse');
  let adOk=true;for(const x of ad.concat(sb))for(let i=0;i<150;i++){const qd=x.t.gen(x.g,x.t.id);ctx.__q=qd;
    if(!R('duelAdultOk(__q)'))continue;const s=solve(qd.q);if(s===undefined||Math.abs(s-qd.ans)>.006)adOk=false;
    if(R(`duelIsRight(__q,${JSON.stringify(R('nf')(qd.ans))})`)!==true)adOk=false;}
  ok(adOk,'duel: voksenoppgavene har riktig fasit og kan tastes');

  // ---- 6) Hele dueller: poeng i alle utfall, og ingenting i mestring/statistikk endres ----
  // pol: kid(i)→true/false (riktig), adult(i)→'right'|'wrong'|'timeout', pappa(c)→'secret'|'right'|'wrong', call(c)→true/false, fix(c)→antall feil før riktig
  function play(pol){
    const exp={kid:0,opp:0,caught:0,det:0,fooled:0,wrong:0,adult:0,kidN:0,judgeN:0,adultN:0,keys:[]};let i=0,guard=0;
    while(D()&&D().ph!=='done'&&guard++<300){
      const d=D(),c=d.cur,ph=d.ph;
      if(ph==='kid'){exp.kidN++;exp.keys.push(R('duelKey(DU.cur.qd)'));const right=pol.kid(exp.kidN-1);
        for(let k=0;k<3&&D().ph==='kid';k++){
          if(isCh(c.qd)){const cs=c.qd.choices.map(String),w=cs.filter(x=>x!==key(c.qd)&&!R('DU.cur.wrongs').includes(x));R(`duelChoice(${cs.indexOf(right||!w.length?key(c.qd):w[0])})`);}
          else{const v=right?key(c.qd):String((typeof c.qd.ans==='number'?c.qd.ans:0)+1+k);for(const ch of v)R(`duelPress('${ch===','?',':ch==='-'?'neg':ch}')`);R("duelPress('ok')");}}
        if(right)exp.kid++;}
      else if(ph==='adult'){exp.adultN++;const p=pol.adult(exp.adultN-1);
        if(p==='timeout')R('duelAdultTimeout()');else R(`duelSubmit(${JSON.stringify(p==='right'?key(c.qd):String(c.qd.ans+7))})`);
        if(p==='right'){exp.opp++;exp.adult++;}}
      else if(ph==='judgeAns'){exp.judgeN++;exp.keys.push(R('duelKey(DU.cur.qd)'));const p=pol.pappa(c);let ans=p==='secret'&&c.bl?String(c.bl.given):p==='wrong'?(isCh(c.qd)?String(R('duelBlunders(DU.cur.qd)')[0].given):String(c.qd.ans+1)):key(c.qd);
        if(isCh(c.qd))R(`duelChoice(${c.qd.choices.map(String).indexOf(ans)})`);else R(`duelSubmit(${JSON.stringify(ans)})`);}
      else if(ph==='judgeCall'){const says=pol.call(c),right=c.right;R(`duelJudge(${says})`);
        if(!says&&!right){exp.kid++;exp.caught++;}else if(says&&right)exp.kid++;else if(says){exp.opp++;exp.fooled++;}else{exp.opp++;exp.wrong++;}}
      else if(ph==='fix'){const nw=pol.fix(c);let w=0;
        for(let k=0;k<5&&D().ph==='fix';k++){const os=R('DU.cur.opts'),fw=R('DU.cur.fixWrong');let idx=os.findIndex((o,j)=>!o.ok&&!fw.includes(j));if(w>=nw||idx<0)idx=os.findIndex(o=>o.ok);else w++;R(`duelChoice(${idx})`);}
        if(nw===0){exp.kid++;exp.det++;}}
      else R('duelGo()');
      i++;}
    return exp;
  }
  const snap=()=>{const o={};for(const [k,v] of ls)if(!['mh_duel','mh_ach','mh_prog3'].includes(k))o[k]=v;return JSON.stringify(o);};
  // a) Barnet svarer riktig, den voksne følger den lille skriften, barnet dømmer riktig og finner riktig svar første gang
  reset();rr(1,'add10',8,8);rr(1,'sub10',7,8);rr(1,'ten1',3,8);
  R("S.questions=[{q:'x',ok:true}];S.score=5;S.grade=1;S.topicId='add10'");
  const S0=R('S'),Sq=JSON.stringify(R('S.questions')),before=snap(),c0=R('prog.coins');
  R("duelNew({name:'Pappa',emo:'🧔',lvl:'adult'})");
  ok(D()&&D().ph==='kid'&&D().r===0&&D().kid===0&&D().opp===0,'duel: duellen starter med barnets tur');
  ok(D().plan[0].kind==='judge'&&D().plan[0].err,'duel: første duell: dommer-runde med feil i omgang 1');
  let e=play({kid:()=>true,adult:i=>i===0?'right':i===1?'wrong':'timeout',pappa:()=>'secret',call:c=>c.right,fix:()=>0});
  let d=D();
  ok(d.ph==='done'&&d.r===6,'duel: ferdig etter 6 omganger');
  ok(e.kidN===6&&e.judgeN===3&&e.adultN===3,`duel: 6 barneoppgaver, 3 dommer-runder, 3 voksenoppgaver (${e.kidN}/${e.judgeN}/${e.adultN})`);
  ok(new Set(e.keys).size===e.keys.length,'duel: ingen oppgave gjentas i duellen');
  ok(d.kid===e.kid&&d.opp===e.opp,`duel: poengene stemmer (barn ${d.kid}=${e.kid}, voksen ${d.opp}=${e.opp})`);
  ok(d.kid===6+3+2&&d.opp===1,`duel: 6 egne + 3 riktig dømt + 2 Feildetektiv = 11, voksen 1 (${d.kid}-${d.opp})`);
  ok(d.caught===2&&d.detective===2&&d.adultOk===1&&d.adultN===3,'duel: 2 avslørte feil, 2 Feildetektiv, 1 av 3 voksenoppgaver');
  ok(R('duelWinner()')==='kid','duel: barnet vinner');
  ok(snap()===before,'duel: stjerner, mestring, tilpasning og statistikk er uendret');
  ok(!ls.has('mh_stats'),'duel: ingen statistikk (mh_stats) lagres');
  ok(R('S')===S0&&JSON.stringify(R('S.questions'))===Sq&&R('S.score')===5,'duel: kampens tilstand (S) røres ikke');
  ok(R('prog.coins')===c0+3&&d.coins===3,'duel: 3 mynter for første duell i dag');
  ok(R('!!unlockedAchievements.feildetektiv')&&d.badge,'duel: merket Feildetektiv første gang en feil avsløres');
  st=R('duelStore()');ok(st.n===1&&st.caught===2&&st.name==='Pappa','duel: mh_duel teller fullførte dueller og avslørte feil');
  const talk=R('duelTalk()');ok(/^Spør: «Hvordan så du at .+ var feil\?»$/.test(talk)&&!BAD.test(talk),`duel: samtalestarter om feilen (${talk})`);
  const html=R('duelDoneHTML()');ok(html.includes('Du vant')&&html.includes('Feildetektiv')&&html.includes('+3 🪙')&&html.includes('Til pappa'),'duel: resultatet viser vinner, merke, mynter og samtalestarter');
  // b) En duell til samme dag: ingen nye mynter, merket deles ikke ut på nytt
  R("duelAgain()");e=play({kid:i=>i%2===0,adult:()=>'timeout',pappa:()=>'secret',call:()=>true,fix:()=>0});d=D();
  ok(d.ph==='done'&&d.kid===e.kid&&d.opp===e.opp,`duel: alltid ✅: poeng stemmer (${d.kid}-${d.opp})`);
  ok(d.fooled===2&&d.caught===0&&d.opp===2&&d.kid===3+1,`duel: barnet som alltid sier ✅ blir lurt 2 ganger (${d.kid}-${d.opp})`);
  ok(R('prog.coins')===c0+3&&d.coins===0&&!d.badge,'duel: mynter bare én gang per dag, merket bare første gang');
  ok(R('duelStore()').n===2,'duel: to fullførte dueller');
  ok(/^Snakk sammen om .+\. Tell på fingrene eller tegn!$/.test(R('duelTalk()')),`duel: samtalestarter når barnet ble lurt (${R('duelTalk()')})`);
  // c) Barnet sier alltid ❌, den voksne svarer alltid riktig: «Pappa hadde rett» gir poeng til den voksne
  R("duelAgain()");e=play({kid:()=>false,adult:()=>'right',pappa:()=>'right',call:()=>false,fix:()=>0});d=D();
  ok(d.kid===0&&d.opp===6&&d.wrongcall===3&&R('duelWinner()')==='opp',`duel: barnet dømmer feil hver gang: den voksne vinner (${d.kid}-${d.opp})`);
  ok(R('duelDoneHTML()').includes('vant denne gangen'),'duel: tap er vennlig («… vant denne gangen»)');
  ok(snap()===before,'duel: fortsatt ingen endring i mestring/statistikk etter tre dueller');
  // d) Feil først i «vis riktig svar»: ingen Feildetektiv-bonus, men poeng for å avsløre
  R("duelAgain()");e=play({kid:()=>true,adult:()=>'wrong',pappa:()=>'secret',call:c=>!(!c.right),fix:()=>1});d=D();
  ok(d.caught===2&&d.detective===0&&d.kid===6+3,`duel: avslørt feil uten bonus når riktig svar kom på andre forsøk (${d.kid})`);
  // e) Uavgjort
  R('DU.kid=4;DU.opp=4');ok(R('duelWinner()')==='tie'&&R('duelDoneHTML()').includes('Uavgjort'),'duel: uavgjort');

  // ---- 7) Enkeltregler ----
  reset();rr(1,'add10',8,8);R("duelNew({name:'Bestemor',emo:'👵',lvl:'adult'})");
  ok(D().name==='Bestemor','duel: valgt motstander brukes');
  // Barnets tur: første feil gir hint og nytt forsøk (ingen straff), andre feil viser svaret
  let q=D().cur.qd;if(!isCh(q)){R(`duelKidAnswer('${q.ans+1}')`);ok(D().ph==='kid'&&D().cur.tries===1&&D().cur.hint&&D().cur.hint.t&&D().kid===0,'duel: første feil gir hint og nytt forsøk');
    R(`duelKidAnswer('${q.ans+2}')`);ok(D().ph==='kidDone'&&!D().cur.ok&&D().kid===0,'duel: andre feil viser svaret, 0 poeng');}
  ok(R("duelKidAnswer('5')")===null,'duel: svar utenfor barnets tur ignoreres');
  R('duelNext()');ok(D().ph==='oppIntro','duel: så den voksnes tur (intro)');
  R("DU.plan[0]={kind:'adult',err:false};duelOppGo()");ok(D().ph==='adult'&&D().cur.qd&&D().tEnd>Date.now(),'duel: voksenoppgave med frist');
  ok(R("duelAdultAnswer('abc')")===null&&D().ph==='adult','duel: ugyldig svar fra den voksne ignoreres');
  ok(R('duelAdultTimeout()')===true&&D().ph==='adultDone'&&D().cur.timeout&&D().opp===0,'duel: for sent = 0 poeng');
  ok(R('duelStageHTML()').includes('For sent'),'duel: «For sent» vises');
  ok(R('duelAdultTimeout()')===false,'duel: fristen kan ikke gå ut to ganger');
  // Dommer: ærlig runde, den voksne gjør en egen feil (ikke den hemmelige) – det er svaret på skjermen som dømmes
  R('duelNext()');R('DU.ph="kidDone";duelNext()');R("DU.plan[1]={kind:'judge',err:false};duelOppGo()");
  ok(D().ph==='judgeAns'&&D().cur.bl===null,'duel: ærlig dommer-runde har ingen hemmelig feil');
  q=D().cur.qd;R(isCh(q)?`duelChoice(${q.choices.map(String).findIndex(x=>x!==key(q))})`:`duelSubmit('${q.ans+1}')`);
  ok(D().ph==='judgeCall'&&D().cur.right===false,'duel: egen feil fra den voksne dømmes også');
  ok(R('duelStageHTML()').includes('du-yes')&&R('duelStageHTML()').includes('du-no'),'duel: store ✅/❌-knapper');
  R('duelJudge(false)');ok(D().ph==='fix'&&D().kid===1&&D().cur.out==='caught','duel: ❌ på feil svar = avslørt, +1');
  ok(R("duelStageHTML()").includes('Hva er riktig svar'),'duel: barnet viser riktig svar');
  // Opplesing: den hemmelige beskjeden leses aldri opp, og står bare på den voksnes tur
  ok(!/Pssst/.test(R("(()=>{DU.ph='judgeCall';return duelStageHTML();})()")),'duel: den lille skriften vises ikke når barnet dømmer');
  // Teksten barnet ser: norsk, ingen rester
  R("DU=null");ok(/Hvem utfordrer du/.test(R('duelStageHTML()'))&&!BAD.test(R('duelStageHTML()')),'duel: oppsettet spør hvem barnet utfordrer');
  R("duelSel={id:'own',name:'Onkel <b>Per</b>',emo:'🧑',lvl:'adult'}");ok(!R('duelHowHTML()').includes('<b>Per</b>'),'duel: navn fra tastaturet blir escapet');
};
