// Mattehelten – tester for «Ta med helten» (sikkerhetskopi som fil), «Én runde til» betyr én, og pause uten tap.
// Kjøres av tests/run.js.
module.exports=function({R,ok,CUR,ls,els}){
  const J=v=>JSON.stringify(v),snap=()=>J([...ls.entries()].sort()),day=o=>R(`mhDay(${o})`);
  const reset=()=>{ls.clear();R('prog={xp:0,coins:0,streak:0,lastDay:"",days:0};unlockedAchievements={};pendingEvolution=null;PAR_BK.pend=null;PAR_BK.msg="";PZ=null');};
  const answer=right=>{ // svar på S.current (valg eller tall)
    const qd=R('S.current');
    if(R('isChoiceQ(S.current)')){const key=R('choiceKey(S.current)'),w=qd.choices.map(String).find(c=>c!==key);R('submitChoice')(right?key:w,null);}
    else{els['ans-input'].value=String(right?(qd.ansTxt!=null?qd.ansTxt:qd.ans):qd.ans+1);R('submitAnswer()');}
  };
  const finish=right=>{for(let k=0;k<3&&!R('S.answered');k++)answer(right);};
  const newDone=()=>R('S.questions.filter(q=>!q.revenge&&!q.mini).length');

  // ============================================================
  // 1) Lagre fremgang: bare spillets nøkler (mh_*, hs_*, adapt_*), uendret tekst
  // ============================================================
  reset();
  const game={mh_player:J({emoji:'🐉',name:'Mio'}),mh_learn:J({'1:add10':{r:[[day(-2),7,8],[day(-1),8,8],[day(0),8,8]],s:3,cr:day(0)},'1:sub10':{r:[[day(0),6,8]],s:1}}),
    mh_prog3:J({xp:120,coins:40,days:9}),mh_settings:J({session:4,tts:'auto',startGrade:1}),hs_1_add10:J([{score:10,c:8,n:8}]),adapt_1_add10_3x4:J({a:4,e:1}),mh_boss_1:'1',mh_rank:'2'};
  const foreign={other:'x',theme:'dark','MH_player':'y',mhx:'z',xmh_a:'1',hsx:'2',adapt:'3','julekalender-2025':'4',mh:'5'};
  Object.entries(game).forEach(([k,v])=>ls.set(k,v));Object.entries(foreign).forEach(([k,v])=>ls.set(k,v));ls.set('mh_backup',J({at:1}));
  let f=R('parBkFile()');
  ok(f.app==='mattehelten'&&f.v===1&&!isNaN(Date.parse(f.saved)),'bk: filen har app, v og saved');
  ok(J(Object.keys(f.data).sort())===J(Object.keys(game).sort()),`bk: bare spillets nøkler i filen (${Object.keys(f.data)})`);
  ok(Object.keys(game).every(k=>f.data[k]===game[k]),'bk: verdiene er nøyaktig som i localStorage');
  ok(!('mh_backup' in f.data),'bk: mh_backup (enhetens egen) er ikke med');
  ok(/^mattehelten-mio-\d{4}-\d{2}-\d{2}\.json$/.test(R('parBkName()'))&&R('parBkName()').includes(day(0)),`bk: filnavn (${R('parBkName()')})`);
  ok(R("parBkSlug('Åse Øyvor')")==='ase-oyvor'&&R("parBkSlug('')")==='helt'&&R("parBkSlug('Helt')")==='helt'&&R("parBkSlug('../<x>')")==='x'&&R("parBkSlug('Zoë')")==='zoe','bk: navnet i filnavnet er trygt');
  ls.set('mh_player',J({emoji:'🦸',name:'Helt'}));ok(R('parBkName()').startsWith('mattehelten-helt-'),'bk: «Helt» gir helt i filnavnet');ls.set('mh_player',game.mh_player);
  const txt=J(f);

  // Oppsummering av filen: helt, klasse, stjerner, kroner, spilledager
  let c=R(`parBkCheck(${J(txt)})`);
  ok(c.ok&&c.sum.name==='Mio'&&c.sum.emoji==='🐉'&&c.sum.grade===1&&c.sum.stars===4&&c.sum.crowns===1&&c.sum.days===9,`bk: sjekk og oppsummering (${J(c.sum)})`);
  ok(Math.abs(c.at-Date.parse(f.saved))<1,'bk: datoen fra filen');
  ok(R("parBkCheck('\\uFEFF'+"+J(txt)+").ok"),'bk: tåler BOM foran filen');
  ok(R('parBkSum({}).name')==='Helt'&&R('parBkSum({}).stars')===0&&!R('parBkSum({}).has'),'bk: tom lagring oppsummeres som Helt med 0 ⭐');

  // ============================================================
  // 2) Feil fil: vennlig melding, ingenting endres
  // ============================================================
  const bad=[['',/tom/],['abc',/ødelagt eller ikke ferdig/],['{"app":"mattehelten","v":1,"saved":"x","data":{"mh_player":"{\\"name\\":\\"Mio\\"}"', /ødelagt eller ikke ferdig/],
    [J({}),/ikke en kopi/],[J([1,2]),/ikke en kopi/],[J({app:'annet',v:1,data:{mh_player:'{}'}}),/ikke en kopi/],
    [J({app:'mattehelten',v:2,data:{mh_player:'{}'}}),/nyere/],[J({app:'mattehelten',v:'1',data:{mh_player:'{}'}}),/ukjent/],
    [J({app:'mattehelten',v:1}),/mangler/],[J({app:'mattehelten',v:1,data:[]}),/mangler/],[J({app:'mattehelten',v:1,data:{}}),/tom/],
    [J({app:'mattehelten',v:1,data:{mh_player:'{}',other:'x'}}),/hører til/],[J({app:'mattehelten',v:1,data:{mh_learn:{a:1}}}),/hører til/],
    ['{"app":"mattehelten","v":1,"data":{"__proto__":"x"}}',/hører til/],[J({app:'mattehelten',v:1,data:{mh_player:'tull'}}),/ødelagt/],
    [J({app:'mattehelten',v:1,data:{mh_player:'[1]'}}),/ødelagt/],['x'.repeat(4e6+1),/stor/]];
  bad.forEach(([t,re],i)=>{const r=R(`parBkCheck(${J(t)})`);ok(!r.ok&&re.test(r.why),`bk: feil fil ${i} avvises med riktig melding (${r.why})`);});
  ok(!R('parBkCheck(null).ok')&&!R('parBkCheck(42).ok'),'bk: ikke tekst avvises');
  let s0=snap();
  bad.forEach(([t])=>R(`parBkShow(parBkCheck(${J(t)}))`));
  ok(snap()===s0,'bk: feil fil endrer ingenting i lagringen');
  ok(!R('PAR_BK.pend')&&/kan ikke brukes/.test(R('PAR_BK.msg'))&&/Ingenting er endret/.test(R('PAR_BK.msg')),'bk: vennlig melding ved feil fil');
  ok(R('parBkImport()')===false&&snap()===s0,'bk: «Bytt» uten godkjent fil gjør ingenting');
  R('parBkRead({size:5e6})');ok(snap()===s0&&/for stor/.test(R('PAR_BK.msg')),'bk: for stor fil leses ikke');
  ok(R('parBkApply(null)')===false&&R('parBkApply({})')===false&&snap()===s0,'bk: parBkApply tåler tull');

  // ============================================================
  // 3) Hent fremgang: erstatter spillets nøkler (fjerner de gamle først), andre nøkler røres ikke
  // ============================================================
  reset();
  const other={mh_player:J({emoji:'🦊',name:'Lillebror'}),mh_learn:J({'2:add100':{r:[[day(0),8,8]],s:2}}),hs_2_add100:'[]',adapt_2_add100_x:J({a:1,e:0}),mh_pause:J({}),mh_jul:J({open:{3:1}})};
  Object.entries(other).forEach(([k,v])=>ls.set(k,v));Object.entries(foreign).forEach(([k,v])=>ls.set(k,v));
  c=R(`parBkCheck(${J(txt)})`);
  const now=R('Date.now()');
  ok(R(`parBkApply(parBkCheck(${J(txt)}).f,${now})`)===true,'bk: henting lykkes');
  const gameNow=Object.fromEntries([...ls.entries()].filter(([k])=>/^(mh_|hs_|adapt_)/.test(k)&&k!=='mh_backup'));
  ok(J(Object.keys(gameNow).sort())===J(Object.keys(game).sort())&&Object.keys(game).every(k=>gameNow[k]===game[k]),'bk: spillets nøkler er nøyaktig som i filen (de gamle er fjernet)');
  ok(Object.entries(foreign).every(([k,v])=>ls.get(k)===v),'bk: andre nøkler er urørt');
  const bk=JSON.parse(ls.get('mh_backup'));ok(bk.at===Date.parse(f.saved)&&bk.imp===now,'bk: mh_backup = kopiens tidspunkt (så påminnelsen stemmer)');
  // Hele veien: eksport → tømt nettleser → import gir samme fremgang
  reset();Object.entries(game).forEach(([k,v])=>ls.set(k,v));const f1=R('parBkFile()');
  ls.clear();ls.set('fremmed','1');R(`parBkShow(parBkCheck(${J(J(f1))}))`);
  ok(R('PAR_BK.pend')&&R('PAR_BK.pend.sum.name')==='Mio','bk: tømt nettleser: filen vises før noe skrives');
  ok(ls.size===1,'bk: ingenting skrives før den voksne bekrefter');
  ok(/I filen/.test(R('parBkBoxHTML()'))&&/Mio/.test(R('parBkBoxHTML()'))&&/erstatter fremgangen/.test(R('parBkBoxHTML()'))&&/Nå på denne enheten/.test(R('parBkBoxHTML()')),'bk: bekreftelsen viser filen, enheten og advarselen');
  ok(/1\. klasse · ⭐ 4 · 👑 1 · 🌙 9 spilledager/.test(R('parBkBoxHTML()')),`bk: klasse, stjerner, kroner og spilledager i bekreftelsen`);
  ok(!/mindre fremgang/.test(R('parBkBoxHTML()')),'bk: ingen ekstra advarsel når enheten er tom');
  ls.set('mh_learn',J({'1:add10':{r:[],s:3},'1:sub10':{r:[],s:3}}));ok(/Kopien har mindre fremgang/.test(R('parBkBoxHTML()')),'bk: advarsel når kopien har mindre fremgang enn enheten');ls.delete('mh_learn');
  R('parBkCancel()');ok(!R('PAR_BK.pend')&&ls.size===1,'bk: Avbryt endrer ingenting');
  R(`parBkShow(parBkCheck(${J(J(f1))}))`);ok(R('parBkImport()')===true,'bk: Bytt til kopien');
  ok(Object.keys(game).every(k=>ls.get(k)===game[k])&&ls.get('fremmed')==='1','bk: samme fremgang etter import i tømt nettleser');
  ok(R("topicStars(1,'add10')")===3&&R("hasCrown(1,'add10')")&&R("topicStars(1,'sub10')")===1,'bk: stjerner og krone er tilbake');

  // Fullt lager midt i skrivingen: det gamle legges tilbake
  reset();Object.entries(other).forEach(([k,v])=>ls.set(k,v));ls.set('fremmed','1');s0=snap();
  R('globalThis.__set=localStorage.setItem;globalThis.__n=0;localStorage.setItem=(k,v)=>{if(++__n===3)throw new Error("QuotaExceededError");return __set(k,v);}');
  ok(R(`parBkApply(parBkCheck(${J(txt)}).f)`)===false,'bk: fullt lager gir false');
  R('localStorage.setItem=__set');
  ok(snap()===s0,'bk: fullt lager: alt er som før');

  // ============================================================
  // 4) Påminnelse, testmodus og siden
  // ============================================================
  reset();ok(R('parBkDue()')==='','bk: ny spiller: ingen påminnelse');
  R('prog.days=7');ok(R('parBkDue()')==='never','bk: 7 spilledager uten kopi gir påminnelse');
  R(`mhSave('mh_backup',{at:Date.now()-5*864e5})`);ok(R('parBkDue()')==='','bk: kopi for 5 dager siden: ingen påminnelse');
  R(`mhSave('mh_backup',{at:Date.now()-31*864e5})`);ok(R('parBkDue()')==='old','bk: kopi for 31 dager siden gir påminnelse');
  let h=R('parHTML()');
  ok(/Ta med helten/.test(h)&&/Lagre fremgang/.test(h)&&/Hent fremgang/.test(h)&&/par-bk-nudge/.test(h)&&/over en måned/.test(h),'bk: siden har seksjonen og påminnelsen');
  ok(!/undefined|NaN|\[object/.test(h),'bk: ingen rare ord på siden');
  ok(/Kopi<\/button>/.test(h),'bk: «Kopi» i hopp-til-menyen');
  R(`mhSave('mh_backup',{at:Date.now()})`);h=R('parHTML()');ok(!/class="par-bk-nudge"/.test(h)&&/Siste kopi: <b>i dag<\/b>/.test(h),'bk: ny kopi: ingen påminnelse, «Siste kopi: i dag»');
  ok(/Nettleseren kan slette/.test(R('parBkSafeHTML()')),'bk: lagringsstatus ukjent: forsiktig tekst');
  R('PAR_BK.persist=true');ok(/Lagringen er beskyttet/.test(R('parBkSafeHTML()')),'bk: varig lagring: «Lagringen er beskyttet»');R('PAR_BK.persist=null');
  // Uten nettleser-API-er krasjer ingenting
  ok(R('parBkCanShare()')===false&&(R('parPersistInit()'),true),'bk: uten navigator: nedlasting, ingen krasj');
  // Testmodus (?jul=N / ?boss=N) ruller tilbake alt: da verken lagres eller hentes noe
  reset();Object.entries(game).forEach(([k,v])=>ls.set(k,v));s0=snap();
  R('julSnap={}');ok(R('parBkTest()')&&R('parBkSave()')===false&&/Testmodus/.test(R('parBkBoxHTML()')),'bk: testmodus: ingen kopi');
  R(`PAR_BK.pend=parBkCheck(${J(txt)})`);ok(R('parBkImport()')===false&&snap()===s0,'bk: testmodus: ingen henting');
  R('julSnap=null;PAR_BK.pend=null');ok(!R('parBkTest()'),'bk: vanlig modus igjen');

  // ============================================================
  // 5) «Én runde til» betyr én: «Ferdig nå? 🌙» etter neste runde
  // ============================================================
  reset();const done=n=>{for(let i=0;i<n;i++)R('funRoundDone(null)');};
  done(4);ok(R('funSessionDue()')===4&&R('funShowDay()')&&/Bra jobba i dag/.test(els['fun-day'].innerHTML),'økt: vanlig sammendrag etter 4 runder');
  R('funDayMore()');ok(R('funState().one')===5&&R('funSessionDue()')===0,'økt: «Én runde til» venter på én runde');
  done(1);ok(R('funSessionDue()')===5,'økt: etter én runde til: tid for «Ferdig nå?»');
  ok(R('funShowDay()')===true&&/Ferdig nå\? 🌙/.test(els['fun-day'].innerHTML)&&/Ferdig for i dag/.test(els['fun-day'].innerHTML)&&/Én runde til/.test(els['fun-day'].innerHTML)&&!/riktige i dag/.test(els['fun-day'].innerHTML),'økt: kort «Ferdig nå? 🌙» med de to knappene');
  ok(R('funSessionDue()')===0&&R('funState().one')===0,'økt: vises én gang');
  done(1);ok(R('funSessionDue()')===0,'økt: uten ny «Én runde til»: ingen spørsmål etter runde 6');
  done(2);ok(R('funSessionDue()')===8&&R('funShowDay()')&&/Bra jobba i dag/.test(els['fun-day'].innerHTML),'økt: neste vanlige grense (8) som før');
  R('funDayMore()');done(1);R('funShowDay()');R('funDayMore()');done(1);ok(R('funSessionDue()')===10&&R('funShowDay()')&&/Ferdig nå/.test(els['fun-day'].innerHTML),'økt: «Én runde til» to ganger på rad: én runde hver gang');
  R(`mhSave('mh_fun',Object.assign(funState(),{day:'${day(-1)}',one:3}))`);ok(R('funState().one')===0&&R('funSessionDue()')===0,'økt: ny dag nullstiller «én til»');
  // Med ekte runder: «Én runde til» → én runde → «Ferdig nå?»
  reset();R("setSetting('session',2)");done(2);R('funShowDay()');R('funDayMore()');
  R("startGame(1,'add10')");for(let i=0;i<30&&!R('S.chestDone');i++){finish(true);R('handleNext()');}
  ok(R('S.chestDone')&&R('funSessionDue()')===3&&R('funOneDue()'),'økt: en ekte runde etter «Én runde til» gir «Ferdig nå?»');
  R('closeChest()');

  // ============================================================
  // 6) Pause uten tap: ← → «Stopp» lagrer runden, «Fortsett der du slapp?» fortsetter den
  // ============================================================
  reset();R("markLearnSeen(1,'add10')");
  R("startGame(1,'add10')");
  ok(R('battleBackKeeps()')===true,'pause: vanlig runde huskes');
  finish(true);R('handleNext()');finish(false);R('handleNext()');finish(true);R('handleNext()'); // 3 ferdige (pluss ev. revansj senere)
  const before={q:R('S.questions').map(e=>[e.q,e.ok,e.fixed,e.revenge,e.mini]),score:R('S.score'),idx:R('S.idx'),ehp:R('S.enemyHp'),php:R('S.playerHp'),combo:R('S.combo'),coins:R('S.funCoins'),cur:R('S.current.q'),ans:R('S.current.ans'),lp:J(R('S.lp'))};
  const stats0=J(R("mhLoad('mh_stats',{})"));
  R('battleBackStop()');
  let P=JSON.parse(ls.get('mh_pause'))['1:add10'];
  ok(P&&P.v===1&&P.g===1&&P.id==='add10'&&P.q.length===before.q.length&&P.cur&&P.cur.q===before.cur&&!P.ans,'pause: runden er lagret i mh_pause');
  ok(!/function/.test(ls.get('mh_pause'))&&P.cur._e===undefined&&P.cur._t0===undefined,'pause: bare data (ingen funksjoner eller lenker)');
  ok(R("pauseWhere(pauseGet(1,'add10')).n")===newDone()+1&&R("pauseWhere(pauseGet(1,'add10')).mx")===8,'pause: «Du var på oppgave N av 8»');
  // Neste start av temaet: «Fortsett der du slapp?»
  R('S={grade:1,topicId:"add10",questions:[],idx:0}');
  R("startGame(1,'add10')");
  ok(R('PZ')&&R('PZ.g')===1&&R('PZ.id')==='add10'&&R('S.questions.length')===0,'pause: startGame spør først');
  ok(/Fortsett der du slapp\?/.test(els['pz-overlay'].innerHTML)&&new RegExp(`oppgave ${before.q.filter(x=>!x[3]&&!x[4]).length+1} av 8`).test(els['pz-overlay'].innerHTML),`pause: dialogen viser hvor barnet var`);
  R('pauseLater()');ok(!R('PZ')&&JSON.parse(ls.get('mh_pause'))['1:add10'],'pause: «Ikke nå» beholder pausen');
  R("startGame(1,'add10')");R('pauseResume()');
  ok(J(R('S.questions').map(e=>[e.q,e.ok,e.fixed,e.revenge,e.mini]))===J(before.q),'pause: samme besvarte oppgaver');
  ok(R('S.score')===before.score&&R('S.idx')===before.idx&&R('S.enemyHp')===before.ehp&&R('S.playerHp')===before.php&&R('S.combo')===before.combo&&R('S.funCoins')===before.coins,'pause: score, idx, HP, combo og mynter er som før');
  ok(R('S.current.q')===before.cur&&R('S.current.ans')===before.ans&&!R('S.answered'),'pause: samme oppgave som da barnet stoppet (kan ikke hoppe over den)');
  ok(J(R('S.lp'))===before.lp,'pause: revansj-køen og lynoppgaven er som før');
  ok(!JSON.parse(ls.get('mh_pause'))['1:add10'],'pause: pausen slettes når den fortsettes (kan ikke brukes to ganger)');
  ok(J(R("mhLoad('mh_stats',{})"))===stats0,'pause: ingenting telles på nytt ved fortsettelse');
  for(let i=0;i<30&&!R('S.chestDone');i++){finish(true);R('handleNext()');}
  const NQ=R('S.questions').filter(q=>!q.revenge&&!q.mini),last=R("mstRounds(mstGet(1,'add10'))").slice(-1)[0];
  ok(R('S.chestDone')&&NQ.length===8&&last&&last[2]===8&&last[1]===NQ.filter(q=>q.ok).length,`pause: runden teller som en vanlig runde med 8 nye oppgaver (${J(last)})`);
  ok(R("mhLoad('mh_stats',{})")[day(0)].n===8,'pause: 8 oppgaver i statistikken, ingen dobbelt');
  R('closeChest()');

  // Midt i «prøv igjen»: samme oppgave med hint, første forsøk er alt telt
  reset();R("startGame(1,'sub10')");finish(true);R('handleNext()');
  for(let k=0;k<20&&(R('isChoiceQ(S.current)')&&R('S.current.choices.length')<=2);k++)R('loadQuestion()'); // vil ha en oppgave med nytt forsøk (ikke Ja/Nei)
  answer(false);
  ok(!R('S.answered')&&R('S.current._n')===1,'pause: midt i «prøv igjen»');
  const q2=R('S.current.q'),n2=R('S.questions.length'),att=J(R("mhLoad('mh_fam',{})"));
  R('battleBackStop()');P=JSON.parse(ls.get('mh_pause'))['1:sub10'];
  ok(P.cur._n===1&&P.ce===P.q.length-1,'pause: «prøv igjen» lagres med raden for første forsøk');
  ok(R("pauseWhere(pauseGet(1,'sub10')).n")===R("pauseNew(pauseGet(1,'sub10').q)"),'pause: oppgaven som prøves igjen er den barnet er på');
  R("startGame(1,'sub10')");R('pauseResume()');
  ok(R('S.current.q')===q2&&R('S.current._n')===1&&R('S.current._e')===R('S.questions')[n2-1]&&R('S.questions.length')===n2,'pause: samme oppgave, andre forsøk');
  answer(true);
  ok(R('S.answered')&&R('S.questions.length')===n2&&R(`S.questions[${n2-1}].fixed`)===true&&R(`S.questions[${n2-1}].ok`)===false,'pause: riktig etter pausen = rettet selv, ikke riktig på første forsøk');
  ok(J(R("mhLoad('mh_fam',{})"))===att,'pause: første forsøk telles ikke på nytt');

  // Alt besvart før «Stopp»: rett til kista ved fortsettelse
  reset();R("startGame(1,'ten1')");for(let i=0;i<30&&!R('loopRoundOver()');i++){finish(true);if(!R('loopRoundOver()'))R('handleNext()');}
  ok(R('loopRoundOver()')&&!R('S.chestDone'),'pause: runden er ferdig, kista ikke vist');
  R('battleBackStop()');R("startGame(1,'ten1')");R('pauseResume()');
  ok(R('S.chestDone')&&R("mstRounds(mstGet(1,'ten1'))").length===1&&R("mstRounds(mstGet(1,'ten1'))")[0][2]===8,'pause: fortsettelse av ferdig runde gir kista med 8 oppgaver');
  R('closeChest()');

  // Utløper etter 2 døgn, ødelagt pause og flere temaer
  reset();R("startGame(1,'add10')");finish(true);R('handleNext()');R('battleBackStop()');
  R("startGame(1,'sub10')");finish(true);R('handleNext()');R('battleBackStop()');
  P=JSON.parse(ls.get('mh_pause'));ok(P['1:add10']&&P['1:sub10'],'pause: én pause per tema');
  P['1:add10'].at=Date.now()-2*864e5-1000;ls.set('mh_pause',J(P));
  ok(R("pauseGet(1,'add10')")===null&&!JSON.parse(ls.get('mh_pause'))['1:add10']&&JSON.parse(ls.get('mh_pause'))['1:sub10'],'pause: utløper etter 2 døgn (andre temaer beholdes)');
  P=JSON.parse(ls.get('mh_pause'));P['1:sub10'].at=Date.now()-47*36e5;ls.set('mh_pause',J(P));ok(R("pauseGet(1,'sub10')")!==null,'pause: 47 timer gammel pause gjelder');
  R('PZ=null');R("startGame(1,'add10')");ok(!R('PZ')&&R('S.topicId')==='add10'&&R('S.questions.length')===0&&R('S.current'),'pause: uten pause starter en ny runde');
  ['tull','[1,2]','{"1:add10":5}','{"1:add10":{"v":1,"g":1,"id":"add10","at":0,"q":[]}}',J({'1:add10':{v:1,g:1,id:'add10',at:Date.now(),q:[{}],idx:0,score:0,streak:0,combo:0,ehp:100,php:100,ans:false,cur:null}}),
    J({'1:add10':{v:1,g:1,id:'add10',at:Date.now(),q:Array(9).fill({q:'1 + 1 = ?'}),idx:9,score:0,streak:0,combo:0,ehp:100,php:100,ans:true}})].forEach((v,i)=>{
    ls.set('mh_pause',v);R('PZ=null');let thr=false;try{R("startGame(1,'add10')");}catch(e){thr=true;}
    ok(!thr&&!R('PZ')&&R('S.questions.length')===0,`pause: ødelagt pause ${i} gir ny runde uten krasj`);});
  // Ikke boss, troll eller julekalender
  reset();CUR[1].topics.forEach(t=>R(`recordRound(1,'${t.id}',6,8)`));R('startBoss(1)');finish(true);
  ok(R('battleBackKeeps()')===false&&R('pauseSave()')===false&&!ls.has('mh_pause'),'pause: ikke i bosskamp');
  R('bossCleanup()');
  // Via «Gå til kamp»: samme tema spør også
  reset();R("markLearnSeen(1,'add10')");R("startGame(1,'add10')");finish(true);R('handleNext()');R('battleBackStop()');
  R('PZ=null');R('goFight()');ok(R('PZ')&&R('PZ.id')==='add10','pause: «Gå til kamp» til samme tema spør «Fortsett der du slapp?»');
  R('pauseLater()');
  // Stopp før noe er besvart: ingen pause (som før)
  reset();R("startGame(1,'add10')");ok(R('battleBackAsk()')===false&&R('pauseSave()')===false&&!ls.has('mh_pause'),'pause: ingen pause før første svar');
  reset();
};
