// Mattehelten – tester for julekalenderen (jul.js): dato og luker, testmodus, temautvalg per klasse, gave én gang, ❄️, ødelagt lagring,
// og at kalenderen ikke rører stjerner, mestring eller boss. Kjøres av tests/run.js.
module.exports=function({R,ok,CUR,ls,els}){
  const reset=()=>{ls.clear();R('julFake=null;julJust=0;julPend=0');};
  const at=(m,d)=>R(`julFake=new Date(${m===12?2026:m===1?2027:2026},${m-1},${d},12);0`);
  const info=()=>R('julInfo()');
  const rr=(g,id,c,n,d)=>R(`recordRound(${g},'${id}',${c},${n},'${d||R('mhDay(0)')}')`);
  // Kamp-simulering (som mastery.test.js): svar riktig/feil, tåler «prøv igjen»
  const answer=right=>{for(let k=0;k<3;k++){const S=R('S'),qd=S.current;
    if(R('isChoiceQ(S.current)')){const key=R('choiceKey(S.current)'),w=qd.choices.map(String).find(c=>c!==key);R('submitChoice')(right?key:w,null);}
    else{els['ans-input'].value=String(right?(qd.ansTxt!=null?qd.ansTxt:qd.ans):qd.ans+1);R('submitAnswer()');}
    if(R('S.answered'))return;}};
  const fight=(rightFn,max=40)=>{for(let i=0;i<max&&!R('S.bossOver');i++){answer(rightFn(R('S.current'),i));R('handleNext()');}};
  const door=n=>{const d=R(`julDoor(julState(julInfo().year),${n})`);return d;};
  const owned=()=>JSON.parse(ls.get('mh_shop_owned')||'[]');

  // ---- 1) Dato: teaser, åpne luker, åpent til 6. januar ----
  reset();
  at(11,23);ok(info().phase==='off','jul: 23. november er kalenderen skjult');
  at(11,24);let i=info();ok(i.phase==='tease'&&i.days===7,`jul: 24. november = teaser, 7 dager igjen (${JSON.stringify(i)})`);
  at(11,30);i=info();ok(i.phase==='tease'&&i.days===1&&i.max===0,'jul: 30. november = teaser, i morgen');
  at(12,1);i=info();ok(i.phase==='open'&&i.today===1&&i.max===1&&i.year===2026,'jul: 1. desember = luke 1');
  at(12,7);i=info();ok(i.today===7&&i.max===7,'jul: 7. desember = luke 1–7 kan åpnes');
  ok(R('julCanOpen(7)')&&R('julCanOpen(3)')&&!R('julCanOpen(8)')&&!R('julCanOpen(0)'),'jul: bare luker med dato ≤ i dag kan åpnes');
  at(12,24);i=info();ok(i.today===24&&i.max===24,'jul: julaften = luke 24');
  at(12,27);i=info();ok(i.phase==='open'&&i.today===0&&i.max===24,'jul: romjula: ingen ny luke, alle kan tas igjen');
  at(1,6);i=info();ok(i.phase==='open'&&i.max===24&&i.year===2026,'jul: 6. januar er kalenderen fra 2026 fortsatt åpen');
  R('julFake=new Date(2027,0,7,12)');ok(info().phase==='off','jul: 7. januar er kalenderen stengt');
  R('julFake=new Date(2026,5,15,12)');ok(info().phase==='off','jul: sommer = skjult');

  // ---- 2) Testmodus ?jul=N ----
  let d=R('julTestDate("?jul=7")');ok(d&&d.getFullYear()===2026&&d.getMonth()===11&&d.getDate()===7,'jul: ?jul=7 = 7. desember 2026');
  ok(R('julTestDate("?boss=1&jul=24")').getDate()===24,'jul: ?jul=N sammen med andre parametre');
  ok(R('julTestDate("?jul=0")')===null&&R('julTestDate("?jul=40")')===null&&R('julTestDate("")')===null&&R('julTestDate("?juletre=3")')===null,'jul: ugyldig testmodus ignoreres');

  // ---- 3) Fast, blandet rekkefølge; monstre; gaver ----
  const ord=R('JUL_ORDER');ok(ord.length===24&&[...ord].sort((a,b)=>a-b).every((n,k)=>n===k+1)&&ord.some((n,k)=>n!==k+1),'jul: 24 luker i fast, blandet rekkefølge');
  ok(R('julMon(24).tid')==='jul24'&&R('julMon(24).name')==='Nisse-trollet','jul: luke 24 er Nisse-trollet');
  ok(new Set(Array.from({length:23},(_,k)=>R(`julMon(${k+1}).tid`))).size===6,'jul: monstrene roterer mellom de 6 julemonstrene');
  const gifts={1:'nisselue',4:'snoaura',7:'rein',10:'snofall',13:'snomann',16:'juletrehatt',19:'pingvin',22:'stjernelue',24:'julekrone'};
  ok(Object.entries(gifts).every(([n,id])=>R(`julGift(${n})`)&&R(`julGift(${n}).id`)===id),'jul: gavene ligger på riktige luker');
  ok(['rein','snomann','pingvin'].every(id=>R(`pgItem('${id}').slot`)==='pet'),'jul: pets rein, snømann og pingvin (pet-atlaset)');
  {const pets=R("PG_ITEMS.filter(i=>i.slot==='pet').map(i=>i.emoji)");ok(new Set(pets).size===pets.length,'jul: pets har unike emoji (figPetDecor finner dem på emojien)');}
  // Mattegåter: hver dag uten ting har en gåte i alle tre nivåene, fasiten er blant valgene, ingen like valg
  for(let n=1;n<=24;n++){if(gifts[n])continue;for(const g of [1,3,6]){const r=R(`julRiddle(${n},${g})`);
    ok(r&&r.q.length>10&&r.c.includes(r.a)&&new Set(r.c).size===r.c.length,`jul: mattegåte luke ${n}, ${g}. klasse: ${JSON.stringify(r)}`);}
    const c=R(`julCoins(${n})`);ok(c>=10&&c<=20,`jul: ${c} mynter luke ${n}`);}
  ok(R('julRiddle(1,1)')===null,'jul: dager med ting har ingen gåte');

  // ---- 4) Temaer fra valgt klasse ----
  reset();at(12,1);
  ok(R('julGrade()')===0,'jul: ingen klasse valgt ennå');
  R('setSetting("julGrade",1)');ok(R('julGrade()')===1,'jul: klassen lagres i innstillingene');
  R('setSetting("julGrade",9)');ok(R('julGrade()')===0,'jul: ugyldig klasse = spør igjen');
  const ids=(g,n)=>R(`julTopics(${g},${n})`).map(t=>t.id);
  const core1=CUR[1].topics.filter(t=>!t.optional).map(t=>t.id);
  ok(JSON.stringify(ids(1,1))===JSON.stringify(core1.slice(0,3)),`jul: luke 1 i 1. klasse = de 3 første temaene (${ids(1,1)})`);
  ok(ids(1,7).length===4&&ids(1,13).length===5&&ids(1,24).length===6,'jul: flere temaer utover i desember (k = 2 + ⌈N/6⌉)');
  ok(!ids(1,24).some(id=>CUR[1].topics.find(t=>t.id===id).optional)&&!ids(2,24).some(id=>CUR[2].topics.find(t=>t.id===id).optional),'jul: valgfrie temaer er ikke med');
  ok(JSON.stringify(ids(3,1))===JSON.stringify(CUR[3].topics.map(t=>t.id)),'jul: 3. klasse får temaene fra 3. klasse');
  // Åpne temaer i klassen kommer med (barnet har spilt langt i 1. klasse)
  core1.slice(0,7).forEach(id=>rr(1,id,6,8));
  ok(ids(1,1).length>=7&&ids(1,1).includes(core1[6]),`jul: åpne temaer i klassen er med (${ids(1,1)})`);

  // ---- 5) Kamp: monsteret gir seg alltid, gaven én gang, ❄️ ----
  reset();at(12,1);R('setSetting("julGrade",1)');
  ok(R('julStars(5,5)')===3&&R('julStars(4,5)')===2&&R('julStars(3,5)')===1&&R('julStars(0,5)')===1,'jul: ❄️ 5/5 → 3, 4 → 2, ellers 1');
  ok(R('julStars(8,8)')===3&&R('julStars(7,8)')===2&&R('julStars(6,8)')===2&&R('julStars(5,8)')===1,'jul: ❄️ for luke 24 (8 oppgaver: 6 → 2)');
  ok(R('julFight(2)')===false,'jul: en låst luke kan ikke spilles');
  const before={learn:ls.get('mh_learn')||null,boss:[...ls.keys()].filter(k=>/^mh_(boss_|mst_)/.test(k)).length,coins:R('prog.coins')};
  ok(R('julFight(1)')===true&&R('S.boss')&&R('!!S.jul')&&R('S.jul.n')===1&&R('S.bossQ')===5,'jul: luke 1 = 5 oppgaver med boss-motoren');
  ok(R('S.bossTopics').every(t=>core1.includes(t.id)),'jul: oppgavene er fra 1. klasse');
  fight(()=>false);let S=R('S');
  ok(S.bossOver&&S.enemyDefeated&&S.questions.length===5,`jul: monsteret gir seg til slutt selv med bare feil (${S.questions.length})`);
  ok(!S.questions.some(q=>q.revenge||q.mini),'jul: ingen revansj eller minioppgave');
  d=door(1);ok(d&&d.gift&&d.stars===1&&d.day==='2026-12-01',`jul: luke 1 lagret med 1 ❄️ (${JSON.stringify(d)})`);
  ok(owned().filter(x=>x==='nisselue').length===1,'jul: nisselua er gitt');
  ok(/Nisselue/.test(els['br-sub'].innerHTML)&&/julWear/.test(els['br-btns'].innerHTML),'jul: resultatet viser gaven og «Ta på»');
  ok((ls.get('mh_learn')||null)===before.learn&&[...ls.keys()].filter(k=>/^mh_(boss_|mst_)/.test(k)).length===before.boss,'jul: stjerner, mestring og boss er urørt');
  ok(!R('isGradeUnlocked(2)')||R('getSetting("startGrade")')>=2,'jul: ingen nye klassetrinn åpnes');
  R('julWear("nisselue",null)');ok(JSON.parse(ls.get('mh_shop_equipped')||'{}').hat==='nisselue','jul: «Ta på» tar på nisselua');
  R('julExit()');
  // Spill igjen: flere ❄️, men gaven bare én gang
  R('julFight(1)');fight(()=>true);S=R('S');
  ok(S.enemyDefeated&&door(1).stars===3,'jul: prøv igjen gir flere ❄️ (5/5 → 3)');
  ok(owned().filter(x=>x==='nisselue').length===1,'jul: gaven gis bare én gang');
  R('julExit()');R('julFight(1)');fight((q,k)=>k>1);ok(door(1).stars===3,'jul: beste ❄️ beholdes');
  R('julExit()');ok(R('julTotal(julState(2026))')===3,'jul: ❄️ telles sammen');
  // Mynter og gåte de andre dagene, bare første gang
  at(12,2);const c0=R('prog.coins');R('julFight(2)');fight(()=>true);
  const c1=R('prog.coins'),cc=R('julCoins(2)');ok(c1-c0>=cc,`jul: luke 2 gir ${cc} mynter (fikk ${c1-c0})`);
  ok(/jul-riddle/.test(els['br-skills'].innerHTML)&&/mattegåte/.test(els['br-skills'].innerHTML),'jul: luke 2 viser dagens mattegåte');
  R('julExit()');const c2=R('prog.coins');R('julFight(2)');fight(()=>false);
  ok(R('prog.coins')-c2<cc,'jul: myntene gis ikke på nytt');
  R('julExit()');
  // Kalenderen og banneret
  at(12,3);R('julDecorate()');ok(/luke 3 er klar/.test(els['jul-offer'].innerHTML),`jul: banneret sier at luke 3 er klar: ${els['jul-offer'].innerHTML}`);
  R('julRender()');ok(/Luke 3 er klar/.test(R('julMsg(julInfo(),julState(2026))')),'jul: kalenderen peker på dagens luke');
  ok((els['jul-grid'].innerHTML.match(/jul-door done/g)||[]).length===2&&/jul-door ready today/.test(els['jul-grid'].innerHTML),'jul: to åpnede luker og dagens luke hopper');
  ok((els['jul-grid'].innerHTML.match(/jul-door locked/g)||[]).length===21,'jul: resten er låst');
  at(12,2);R('julDecorate()');ok(!/er klar/.test(els['jul-offer'].innerHTML)&&/❄️/.test(els['jul-offer'].innerHTML),'jul: etter dagens luke viser banneret ❄️');
  at(11,30);R('julDecorate()');ok(/åpner 1\. desember/.test(els['jul-offer'].innerHTML)&&/I morgen/.test(els['jul-offer'].innerHTML),'jul: teaser med nedtelling 30. november');
  // Butikken: julegaver kan ikke kjøpes, vises når de er gitt
  ok(R("pgItemOpen(pgItem('nisselue'))")&&!R("pgItemOpen(pgItem('julekrone'))"),'jul: en julegave er åpen i butikken bare når den er gitt');
  ls.set('mh_shop_equipped','{}');R('openShop()');ok(/Nisselue/.test(els['pg-shop-list'].innerHTML)&&/🎁 Julegave/.test(els['pg-shop-list'].innerHTML)&&!/Julekrone/.test(els['pg-shop-list'].innerHTML),'jul: butikken viser fått julegave som «🎁 Julegave», ikke de andre');
  R('pgShopPick("nisselue")');ok(/Julegave fra luke 1/.test(els['pg-shop-info'].innerHTML),'jul: butikken forteller hvilken luke gaven kom fra');
  R('pgShopAct()');ok(JSON.parse(ls.get('mh_shop_equipped')).hat==='nisselue'&&owned().filter(x=>x==='nisselue').length===1,'jul: julegaven kan tas på i butikken (ikke kjøpes)');
  R('closeShop()');

  // ---- 6) Luke 24: 8 oppgaver, Nisse-trollet, merket «Julehelt» ----
  at(12,24);R('julFight(24)');ok(R('S.bossQ')===8&&R('S.bossB.name')==='Nisse-trollet','jul: luke 24 = 8 oppgaver mot Nisse-trollet');
  fight(()=>true);ok(door(24).stars===3&&owned().includes('julekrone')&&R('!!unlockedAchievements.julehelt'),'jul: luke 24 gir julekrona og merket «Julehelt»');
  R('julExit()');

  // ---- 7) Ødelagt lagring og nytt år ----
  for(const bad of ['garbage','[]','null','{"year":2026,"doors":[]}','{"year":2026,"doors":{"1":"x","2":null,"3":{"stars":"lots","gift":true}}}']){
    reset();at(12,5);ls.set('mh_jul',bad);let err=null;
    try{R('julDecorate();julRender()');}catch(e){err=e.message;}
    ok(!err,`jul: ødelagt lagring krasjer ikke (${bad}): ${err}`);
    ok(R('julWaiting(julState(2026),julInfo()).length')>=4,`jul: ødelagt lagring = luker kan åpnes (${bad})`);
    ok(R('julTotal(julState(2026))')<=3,`jul: ødelagt lagring gir ikke ❄️ (${bad})`);
  }
  reset();at(12,1);ls.set('mh_jul',JSON.stringify({year:2025,doors:{1:{stars:3,day:'2025-12-01',gift:true}}}));
  ok(!door(1)&&R('julTotal(julState(2026))')===0,'jul: kalenderen fra i fjor teller ikke i år');
  R('julFake=null');
};
