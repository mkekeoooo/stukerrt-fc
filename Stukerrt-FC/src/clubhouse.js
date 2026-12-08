"use strict";
const clubUI={page:"broadcast",shape:null,slot:9,side:0,week:null,season:null,match:0,club:0,id:null,filter:"",archive:null,directory:null,profile:null,request:0,loadedRoster:""};
const departments=[["broadcast","tv","Sending"],["tactics","pitch","Taktikktavle"],["league","cup","Ligasenter"],["careers","card","Spillerkarrierer"],["training","ball","Treningsfelt"]];
function clubNav(){
 return '<nav class="club-nav" aria-label="Klubbmeny">'+departments.map(([key,glyph,label])=>`<button type="button" data-action="club-${key}" aria-pressed="${key==="broadcast"}">${icon(glyph)}<span>${label}</span></button>`).join("")+'</nav>';
}
const clubName=id=>SFC.clubs[id]?.[0]||"Ukjent klubb";
const clubCode=id=>SFC.clubs[id]?.[1]||"–";
const smallNum=n=>Number(n).toLocaleString("nb-NO",{maximumFractionDigits:2});
function clubHeader(kicker,title,extra=""){
 return `<header class="club-heading"><div><p>${esc(kicker)}</p><h1>${esc(title)}</h1></div>${extra}</header>`;
}
function clubSelect(id,label,options,value){
 return `<label class="club-select">${esc(label)}<select id="${id}">${options.map(([v,title])=>`<option value="${esc(v)}"${String(v)===String(value)?" selected":""}>${esc(title)}</option>`).join("")}</select></label>`;
}
function clubButton(key,label,selected=false){
 return `<button type="button" data-action="${esc(key)}" aria-pressed="${!!selected}">${esc(label)}</button>`;
}
function shapeForView(){
 const matchLive=["spill","pause"].includes(state.phase);
 const upcoming=!matchLive||(clubUI.window|| (state.phase==="pause"?"active":"next"))==="next";
 const round=upcoming?SFC.roundCount(state)+(matchLive?2:1):SFC.groundInfo(state).round;
 const opp=upcoming?SFC.nextOpponent(state.opp):state.opp,rival=!!clubUI.side;
 const config={opp,movementVersion:6,tacticalVersion:1};
 const active=upcoming?state.nextFormation:state.phase==="pause"?SFC.formationBallot(state).selected:state.formation;
 const scope=(upcoming?"next/":"live/")+round;
 const preview=(upcoming||state.phase==="pause")&&clubUI.shapeScope===scope?clubUI.shape:null;
 const shape=rival?SFC.matchday.formationFor(config,1,1):SFC.matchday.formations[preview||active]||SFC.matchday.formations["4-3-3"];
 const xi=rival?SFC.rivalSquad(opp,upcoming?round-1:state.rivalRound):upcoming?SFC.nextLineup(state,shape.name):SFC.lineup(state);
 const ground=upcoming?SFC.grounds[SFC.secondClubHosts(round)?opp:0]:SFC.groundInfo(state).name;
 return {shape,xi,rival,opp,round,ground,upcoming,matchLive,scope};
}
function scoutingCard(opp,round){
 const team=SFC.rivalSquad(opp,Math.max(0,(round||1)-1));
 const threat=team.slice(1).sort((a,b)=>(b.attrs.Skudd*.72+b.attrs.Fart*.28)-(a.attrs.Skudd*.72+a.attrs.Fart*.28))[0];
 const defend=(a,b)=>Math.round(([a,b].reduce((sum,i)=>sum+team[i].attrs.Forsvar*.65+team[i].attrs.Fart*.20+team[i].attrs.Fysikk*.15,0))/2);
 const results=[];
 for(const r of SFC.seasonBook(state).rounds){
  for(const [a,b,x,y] of [[0,r.opp,r.home,r.away],...(r.others||[])]){
   if(a!==opp&&b!==opp)continue;
   const gf=a===opp?x:y,ga=a===opp?y:x;
   results.push({gf,ga,other:a===opp?b:a});
  }
 }
 return `<section class="club-card"><div class="club-card-head"><h2>Speiderrapport</h2><span>${esc(clubCode(opp))}</span></div><p>${esc(SFC.matchday.identity(opp).name)} · ${esc(clubName(opp))}</p><p>Vår venstreside møter forsvarsstyrke <b>${defend(3,4)}</b>. På høyresiden møter vi <b>${defend(1,2)}</b>.</p><p>Avslutter å passe på · <button class="club-inline" type="button" data-action="pick-profile-${opp}-${esc(encodeURIComponent(threat.id))}">${esc(threat.name)}</button> · Skudd ${threat.attrs.Skudd}</p>${results.length?`<div class="scout-form" aria-label="Siste seriekamper">${results.slice(-5).map(r=>`<span class="result-badge ${r.gf>r.ga?"win":r.gf===r.ga?"draw":"loss"}" title="${esc(clubName(r.other))} · ${r.gf}–${r.ga}">${r.gf>r.ga?"V":r.gf===r.ga?"U":"T"}</span>`).join("")}</div>`:""}</section>`;
}
function channelCard(upcoming,breaks){
 if(!upcoming&&!state.firstChannel)return "";
 const ballot=SFC.channelBallot(state),selection=upcoming?state.nextChannel||"auto":breaks?ballot.selected:state.channel||"auto";
 const eligible=upcoming||breaks;
 return `<section class="club-card"><div class="club-card-head"><h2>Angrepsplan</h2><span>${breaks?"Etter pausen":upcoming?"Neste kamp":"På banen"}</span></div>
 ${eligible?`<div class="shape-options">${Object.entries(SFC.matchday.channels).map(([k,label])=>clubButton("channel-"+k,label+(breaks&&ballot.scores[k]?" · "+ballot.scores[k]:""),selection===k)).join("")}</div>`:`<p>${esc(SFC.matchday.channels[selection])}</p>`}
 <p>${selection==="middle"?"Laget søker pasninger mellom leddene og flere gjennombrudd.":selection==="auto"?"Ballfører velger side etter rommet og pasningsmulighetene.":"Laget søker flere pasninger til kanten, innlegg og tilbakespill fra dødlinjen."}</p>${breaks?"<small>Stem med <code>!angrep venstre</code>, <code>midten</code>, <code>høyre</code> eller <code>fritt</code>.</small>":""}</section>`;
}
function selectionCard(){
 const mode=state.nextSelectionMode||"queue";
 return `<section class="club-card">${clubSelect("selection-mode","Uttak til neste kamp",[["queue","Påmeldingskø"],["rotate","Roter etter ventetid"]],mode)}<p>${mode==="rotate"?"De som har ventet flest troppsrunder får plass først. Ved lik ventetid går plassen til spilleren med færrest minutter, deretter tidligst påmeldt.":"De elleve første i køen starter. Første reserve kan komme inn etter pauseavstemningen."}</p></section>`;
}
function tacticalContent(){
 const {shape,xi,rival,opp,round,ground,upcoming,matchLive}=shapeForView(),slot=clubUI.slot,p=xi[slot],duty=shape.duties[slot];
 const traits=slot===0?["Refleks","Grep","Plassering"]:/(stopper|anker|ballvinner|back)/i.test(duty)?["Forsvar","Fysikk","Pasning"]:/spiss|tier/i.test(duty)?["Skudd","Dribling","Fart"]:["Pasning","Dribling","Fart"];
 const breaks=!upcoming&&state.phase==="pause"&&state.tacticalVersion,editable=breaks||upcoming,queued=breaks?SFC.formationBallot(state).selected:state.nextFormation||"4-3-3";
 const status=breaks?"Etter pausen":"Neste avspark";
 return clubHeader(ground+(round?" · Runde "+((round-1)%11+1):""),"Taktikktavle",`<div class="club-segment">${matchLive?clubSelect("tactic-window","Kamp",[["active","På banen nå"],["next","Neste kamp"]],upcoming?"next":"active"):""}${clubButton("tactic-team-0","Stukerrt FC",!rival)}${clubButton("tactic-team-1",clubName(opp),rival)}</div>`)+
 `<div class="tactics-layout"><section class="board-pane"><div class="board-heading"><b>${esc(clubName(rival?opp:0))}</b><strong>${shape.name}</strong></div>
 <div class="formation-pitch" role="group" aria-label="Taktikktavle med elleve spillere"><i class="board-box left"></i><i class="board-box right"></i><i class="board-circle"></i>
 ${shape.positions.map(([x,y],i)=>`<button class="board-player${rival?" visiting":""}" type="button" data-action="board-slot-${i}" style="left:${8+x*1.17}%;top:${8+y*.84}%" aria-pressed="${slot===i}" aria-label="${esc(xi[i].name+", "+shape.duties[i])}"><strong>${xi[i].num}</strong><span>${esc(xi[i].name)}</span></button>`).join("")}
 </div><p class="board-direction">Angrepsretning <b>→</b></p></section>
 <div class="tactics-panel"><section class="club-card"><h2>${rival?"Motstanderens system":"Kampplan"}</h2>
 ${rival||!editable?"":`<div class="shape-options">${Object.keys(SFC.matchday.formations).map(k=>clubButton("shape-"+k,k,shape.name===k)).join("")}</div>`}
 <p>${esc(shape.idea)}</p>${rival||!editable?"":`<button class="club-primary" data-action="apply-shape" type="button"${queued===shape.name?" disabled":""}>${queued===shape.name?"Valgt":breaks?"Bruk etter pausen":"Velg til neste kamp"} · ${shape.name}</button><small>Nå på banen: ${esc(state.formation||"4-3-3")} · ${status}: ${esc(queued)}</small>`}</section>
 ${rival?scoutingCard(opp,round):channelCard(upcoming,breaks)}${!rival&&upcoming?selectionCard():""}
 ${breaks&&!rival?`<section class="club-card"><h2>Chatten velger formasjon</h2><p>Stem med <code>!formasjon 442</code>. Siste stemme per seer teller.</p><div class="ballot-lines">${Object.entries(SFC.formationBallot(state).scores).map(([k,v])=>`<span><b>${k}</b> ${v}</span>`).join("")}</div>${state.halfFormation?"<small>Regiens valg gjelder etter pausen.</small>":""}</section>`:""}<section class="club-card"><div class="player-name"><span>#${p.num}</span><div><h2>${esc(p.name)}</h2><p>${esc(duty)} · ${esc(p.role)} · ${SFC.rating(p,SFC.matchday.dutyRole(shape.name,slot))} i rollen</p></div></div>
 ${traits.map(k=>`<div class="attribute"><span>${esc(k)}</span><i><b style="width:${Number(p.attrs[k])}%"></b></i><strong>${Number(p.attrs[k])}</strong></div>`).join("")}
 ${rival||!upcoming?"":`<div class="next-taker"><small>Straffeskytter ved neste avspark</small><b>${esc(xi[SFC.matchday.bestPenaltyTaker(xi,state.nextPenaltyTaker)].name)}${state.nextPenaltyTaker?"":" · Auto"}</b><div>${clubButton("board-taker","Velg "+p.name,state.nextPenaltyTaker===p.id)}${state.nextPenaltyTaker?clubButton("board-auto","Auto",false):""}</div></div>`}<button class="club-inline" type="button" data-action="board-career">Se spillerkarriere →</button></section></div></div>`;
}
function savedFixtures(record){
 return [[0,record.opp,record.home,record.away],...(record.others||[])].map(([a,b,h,v],i)=>{
  const detail=record.summaries?.[i];return {a,b,known:true,score:[h,v],shots:detail?.shots,xg:detail?.xg,tracked:!!detail,goals:(detail?.goals||[]).map(([minute,side,name,provider])=>({minute,side,name,provider}))};
 });
}
function workingWeek(){
 const now=SFC.seasonBook(state),arch=clubUI.archive;
 const book=arch&&(arch.number<now.number||clubUI.week!==null&&clubUI.week<=arch.rounds.length)?arch:now,week=clubUI.week??book.week;
 const ongoing=book.number===now.number&&week===now.week;
 const saved=book.rounds[week-1],before=book.rounds.slice(0,week-1);
 if(ongoing)return {book,week,fixtures:SFC.liveRound(state),before,phase:state.phase,live:true};
 if(saved)return {book,week,fixtures:savedFixtures(saved),before,phase:"slutt",live:false};
 let next=book.rounds.at(-1)?.opp??opponent(false);
 const firstFuture=book.rounds.length?book.rounds.length+1:1;
 if(!book.rounds.length){next=opponent(false)}
 for(let i=firstFuture;i<=week;i++)if(book.rounds.length||i>firstFuture)next=SFC.nextOpponent(next);
 return {book,week,fixtures:SFC.pairings(next).map(([a,b])=>({a,b,score:[0,0],goals:[],known:false})),before,phase:"future",live:false};
}
function phaseName(phase){
 return {slutt:"Slutt",pause:"Pause",førkamp:"Før avspark",future:"Kommende"}[phase]||state.minute+"′";
}
function seasonStandings(rows,baseline,showDelta){
 return '<div class="table-scroll"><table class="club-table"><thead><tr><th>Pl.</th><th>Klubb</th><th>K</th><th>+/−</th><th>P</th></tr></thead><tbody>'+
 rows.map((r,i)=>{
  const shift=showDelta?baseline.findIndex(o=>o.id===r.id)-i:0;
  return `<tr class="${r.id===0?"own-club":""}"><td>${i+1}</td><th scope="row"><button class="table-club" type="button" data-action="dossier-${r.id}">${crest(r.id)}${esc(r.name)}</button> ${shift?`<small class="movement ${shift>0?"up":"down"}">${shift>0?"↑":"↓"}${Math.abs(shift)}</small>`:""}</th><td>${r.k}</td><td>${r.gd>0?"+":""}${r.gd}</td><td><b>${r.p}</b></td></tr>`;
 }).join("")+'</tbody></table></div>';
}
function elevenList(record){
 if(!record?.eleven?.length)return "";
 const stars=SFC.roundStars(record),best=stars[0];
 return `<details class="week-eleven club-card"><summary><span>Rundens lag</span><strong>${esc(best.name)} · ${smallNum(best.rating)}</strong></summary><ol>${record.eleven.map(p=>`<li><button type="button" data-action="pick-profile-${p.club}-${esc(encodeURIComponent(p.id))}"><small>#${p.num}</small><b>${esc(p.name)}</b><span>${clubCode(p.club)}</span><strong>${smallNum(p.rating)}</strong></button></li>`).join("")}</ol></details>`;
}
function leadersCard(record){
 if(!record?.leaders)return "";
 const stat=clubUI.leaderStat||"goals",rows=record.leaders[stat]||[];
 const labels=[["goals","Mål"],["assists","Målgivende"],["saves","Redninger"]];
 return `<section class="club-card week-eleven"><div class="club-card-head"><h2>Sesongens spillere</h2></div><div class="club-segment">${labels.map(([key,label])=>clubButton("leaders-"+key,label,key===stat)).join("")}</div>${rows.length?`<ol>${rows.map((p,i)=>`<li><button type="button" data-action="pick-profile-${p.club}-${esc(encodeURIComponent(p.id))}"><small>${i+1}.</small><b>${esc(p.name)}</b><span>${clubCode(p.club)}</span><strong>${smallNum(p.value)}</strong></button></li>`).join("")}</ol>`:"<p>Ingen registrert etter denne runden.</p>"}</section>`;
}
function dossierContent(d){
 if(!d)return clubHeader("Stukerrt League","Klubbprofil")+'<p class="directory-note">Henter klubbdata …</p>';
 const current=SFC.currentTable(state),i=current.findIndex(r=>r.id===d.club),row=current[i]||d.standing,mt=d.meetings;
 const fixtureLabel=r=>"S"+Math.ceil(r/11)+" · R"+((r-1)%11+1);
 const recent=(m)=>`<li><small>${fixtureLabel(m.round)}</small><button class="club-inline" type="button" data-action="dossier-${m.other}">${esc(clubName(m.other))}</button><span>${m.away===undefined?"":m.away?"B":"H"}</span><b>${m.gf}–${m.ga}</b></li>`;
 return clubHeader("Ligasenter","Klubbprofil",clubSelect("dossier-picker","Klubb",SFC.clubs.map(([n],k)=>[k,n]),d.club))+
 `<button class="club-inline" type="button" data-action="dossier-return">← Til serierunden</button><section class="dossier-hero">${crest(d.club,true)}<div><p>${esc(d.ground)}</p><h2>${esc(clubName(d.club))}</h2><p>${esc(d.style)} · Sesong ${d.season}</p></div><strong>${i+1}<small>PLASS</small></strong></section>
 <div class="career-totals">${[["Kamper",row.k],["Poeng",row.p],["Målforskjell",row.gd>0?"+"+row.gd:row.gd],["Serietitler",d.titles.length]].map(([n,v])=>`<div><b>${v}</b><span>${n}</span></div>`).join("")}</div>
 <div class="league-layout"><div><section class="club-card"><h2>Kampprogram</h2><ul class="dossier-list">${d.future.map(m=>`<li><small>${m.live?"Pågår":fixtureLabel(m.round)}</small><button class="club-inline" type="button" data-action="dossier-${m.other}">${esc(clubName(m.other))}<small>${esc(m.ground)}</small></button><span>${m.away?"B":"H"}</span></li>`).join("")}</ul></section>
 <section class="club-card"><h2>Siste resultater</h2>${d.form.length?`<ul class="dossier-list">${d.form.slice().reverse().map(recent).join("")}</ul>`:"<p>Første seriekamp gjenstår.</p>"}</section></div><div>
 <section class="club-card"><h2>Mot ${esc(clubName(mt.opponent))}</h2><p>${mt.w} seire · ${mt.d} uavgjorte · ${mt.l} tap</p>${mt.last.length?`<ul class="dossier-list">${mt.last.slice().reverse().map(recent).join("")}</ul>`:"<p>Klubbene har ennå ikke møttes i denne ligaen.</p>"}</section>
 <section class="club-card"><h2>Sesongens bidrag</h2>${Object.keys(d.leaders).length?`<ul class="dossier-list">${[["goals","Mål"],["assists","Målg."],["saves","Redn."]].filter(([key])=>d.leaders[key]).map(([key,title])=>{const p=d.leaders[key];return `<li><small>${title}</small><button type="button" class="club-inline" data-action="pick-profile-${d.club}-${esc(encodeURIComponent(p.id))}">${esc(p.name)}</button><b>${p.value}</b></li>`}).join("")}</ul>`:"<p>Spillerbidrag registreres ved full tid.</p>"}${d.titles.length?`<p>Seriemester i sesong ${d.titles.join(", ")}.</p>`:""}</section></div></div>`;
}
function reserveContent(d){
 if(!d)return clubHeader("Stukerrt FC","Reservebanene")+clubButton("dossier-return","Til serierunden");
 const {fixture:f}=d,season=Math.ceil(d.round/11),week=(d.round-1)%11+1;
 const teams=["Rødt lag","Blått lag"],goals=f.events.filter(e=>e[2]==="goal");
 const ownButton=p=>p[3]?`<span>${esc(p[2])}<small>Akademiet</small></span>`:`<button type="button" class="club-inline" data-action="pick-profile-0-${esc(encodeURIComponent(p[0]))}">${esc(p[2])}</button>`;
 return clubHeader("Sesong "+season+" · Runde "+week,"Reservebanene",clubSelect("reserve-picker","Kamp",Array.from({length:d.count},(_,i)=>[i,"Bane "+(i+1)]),d.match))+
 `<button type="button" class="club-inline" data-action="dossier-return">← Til serierunden</button><div class="league-layout"><div><section class="club-card"><div class="club-card-head"><h2>Bane ${d.match+1}</h2><span>Slutt · 20 min</span></div><div class="reserve-score"><b>Rødt</b><strong>${f.score.join(" – ")}</strong><b>Blått</b></div><p>${f.shots.join(" – ")} i skudd.</p>
 ${goals.length?`<ol class="goal-list">${goals.map(([m,side,,who,passer])=>`<li><b>${m}'</b><div><strong>${esc(f.teams[side][who][2])}</strong>${passer===null?"":`<small>fra ${esc(f.teams[side][passer][2])}</small>`}</div><span>${side?"BLÅ":"RØD"}</span></li>`).join("")}</ol>`:"<p>Ingen scoringer.</p>"}</section>
 <section class="club-card"><h2>Femmerlagene</h2><div class="reserve-lineups">${f.teams.map((team,side)=>`<div><h3>${teams[side]}</h3><ul>${team.map((p,i)=>`<li><small>${i===0?"K":"#"+p[1]}</small>${ownButton(p)}</li>`).join("")}</ul></div>`).join("")}</div></section></div>
 <div><section class="club-card"><h2>Sesongens reserver</h2><div class="table-scroll"><table class="club-table"><thead><tr><th>Spiller</th><th>K</th><th>M</th><th>A</th><th>P</th></tr></thead><tbody>${d.leaders.map(p=>`<tr><th><button class="club-inline" type="button" data-action="pick-profile-0-${esc(encodeURIComponent(p.id))}">${esc(p.name)}</button></th><td>${p.games}</td><td>${p.goals}</td><td>${p.assists}</td><td>${p.points}</td></tr>`).join("")}</tbody></table></div></section>
 <section class="club-card"><h2>${d.participants} seerspillere</h2><p>Spillere fra kamptroppen som fikk null A-lagsminutter, spilte femmer etter sluttsignalet. Akademiet fylte eventuelle ledige plasser. Reservepoeng er tre for seier og ett for uavgjort.</p></section></div></div>`;
}
function reserveKey(index){
 return [typeof activeHost==="string"?activeHost:"",(state.reserveInfo||state.reserveRound)?.round||0,index].join("/");
}
async function showReserves(index){
 const key=reserveKey(index);
 if(clubUI.reservePending===key&&clubUI.reserveRequest===clubUI.request)return;
 clubUI.reserveOpen=true;clubUI.dossierId=null;clubUI.reserveIndex=index;
 const req=++clubUI.request;clubUI.reserveRequest=req;clubUI.reservePending=key;
 try{
  const data=remote?await clubGet("reserves?match="+index):SFC.reserveRoom(state,index);
  if(req!==clubUI.request||clubUI.page!=="league"||!clubUI.reserveOpen)return;
  clubUI.reserveData=data;clubUI.reserveLoaded=key;refreshClub(true);
 }finally{if(req===clubUI.reserveRequest)clubUI.reservePending=null}
}
async function showDossier(club){
 if(!Number.isInteger(club)||!SFC.clubs[club])return;
 clubUI.dossierId=club;clubUI.dossier=null;
 clubUI.dossierKey=[club,state.id,SFC.roundCount(state),typeof activeHost==="string"?activeHost:""].join("/");
 const req=++clubUI.request;
 const data=remote?await clubGet("club?club="+club):SFC.clubDossier(state,club);
 if(req!==clubUI.request||clubUI.page!=="league"||clubUI.dossierId!==club)return;
 clubUI.dossier=data;refreshClub(true);
}
function honoursList(honours){
 if(!honours)return "";
 return [["goals","Toppscorer"],["assists","Flest målgivende"],["saves","Flest redninger"],["player","Sesongens spiller"]].filter(([key])=>honours[key]).map(([key,title])=>{
  const p=honours[key];return `<p>${title} · <button class="club-inline" type="button" data-action="pick-profile-${p.club}-${esc(encodeURIComponent(p.id))}">${esc(p.name)}</button> (${smallNum(p.value)})</p>`;
 }).join("");
}
function leagueContent(){
 if(clubUI.reserveOpen)return reserveContent(clubUI.reserveData);
 if(clubUI.dossierId!=null)return dossierContent(clubUI.dossier);
 const {book,week,fixtures,before,phase,live}=workingWeek(),current=SFC.seasonBook(state),active=phase!=="future"&&phase!=="førkamp"&&(phase==="slutt"||state.minute>0);
 const prior=SFC.competitionTable(before),rows=active?SFC.competitionTable(before,fixtures):prior;
 const matchRound=live?SFC.groundInfo(state).round:phase==="future"?(book.number-1)*11+week:book.rounds[week-1]?.groundRound;
 const presented=fixtures.map((f,i)=>SFC.venueFixture(f,matchRound,i));
 const chosen=presented[clubUI.match]||presented[0],tag=phaseName(phase);
 const standingsLabel=phase==="slutt"?"Tabell etter runden":phase==="spill"||phase==="pause"?"Livetabell":"Tabell før avspark";
 const currentWeek=book.number===current.number?current.week:11;
 const seasons=Array.from({length:current.number},(_,i)=>[i+1,"Sesong "+(i+1)]).reverse();
 const champion=book.champions.find(c=>c.number===book.number);
 const honours=week===11&&phase==="slutt"&&book.rounds.at(-1)?.honours;
 const leaderboardRound=phase==="slutt"?book.rounds[week-1]:before.at(-1);
 const reserves=state.reserveInfo||state.reserveRound;
 return clubHeader("Stukerrt League","Ligasenter",clubSelect("season-picker","Sesong",seasons,book.number))+
 `<div class="round-strip" aria-label="Serierunder">${Array.from({length:11},(_,i)=>clubButton("week-"+(i+1),String(i+1),week===i+1)).join("")}</div>
 <div class="league-layout"><div><section class="club-card"><div class="club-card-head"><h2>Runde ${week}</h2><span class="time-pill">${tag}</span></div>
 <div class="fixtures">${presented.map((f,i)=>`<button type="button" data-action="fixture-${i}" aria-pressed="${i===clubUI.match}"><span>${esc(clubName(f.a))}</span><strong>${f.known?f.score.join(" – "):"–"}</strong><span>${esc(clubName(f.b))}</span></button>`).join("")}</div></section>
 <section class="club-card fixture-detail"><div class="club-card-head"><h2>${clubCode(chosen.a)} <span>–</span> ${clubCode(chosen.b)}</h2><span>${esc(SFC.grounds[chosen.a])}</span></div>
 ${chosen.tracked?`<div class="fixture-numbers"><span>Skudd <b>${chosen.shots.join(" – ")}</b></span><span>xG <b>${chosen.xg.map(smallNum).join(" – ")}</b></span></div>`:""}
 ${chosen.goals.length?`<ol class="goal-list">${chosen.goals.map(g=>`<li><b>${g.minute}′</b><div><strong>${esc(g.name||clubName(g.side?chosen.b:chosen.a))}</strong>${g.provider?`<small>fra ${esc(g.provider)}</small>`:""}</div><span>${clubCode(g.side?chosen.b:chosen.a)}</span></li>`).join("")}</ol>`:`<p>${phase==="future"||phase==="førkamp"?"Kampen starter sammen med resten av runden.":chosen.tracked?"Ingen scoringer.":"Denne runden har kun registrert sluttresultat."}</p>`}</section></div>
 <div><section class="club-card"><h2>${standingsLabel}</h2>${seasonStandings(rows,prior,active&&before.length>0)}</section>${phase==="slutt"?elevenList(book.rounds[week-1]):""}
 ${champion&&week===11&&phase==="slutt"?`<section class="club-card champion"><p>Seriemester · Sesong ${book.number}</p><h2>${esc(clubName(champion.club))}</h2><p>${champion.points} poeng på elleve runder</p>${honoursList(honours)}</section>`:""}
 ${leadersCard(leaderboardRound)}
 ${reserves&&book.number===current.number?`<button type="button" class="club-inline" data-action="show-reserves">Reservebanene · siste runde →</button>`:""}
 ${phase==="slutt"?clubButton("print-round","Last ned rundebilde (PNG)"):""}
 ${!live&&book.number===current.number?`<button class="club-inline" data-action="week-${currentWeek}" type="button">Til aktiv runde →</button>`:""}</div></div>`;
}
function roleAttributes(profile){
 return SFC.keys(profile.role).map(k=>`<div class="attribute"><span>${esc(k)}</span><i><b style="width:${Number(profile.attrs[k])}%"></b></i><strong>${Number(profile.attrs[k])}</strong></div>`).join("");
}
function lockerValues(p){
 if(clubUI.lookId===p.id&&clubUI.lookPreview)return clubUI.lookPreview;
 const look=playerLook(p.id,p.appearance);
 return {frisyre:look.shape,hår:look.hairIndex,hud:look.skinIndex};
}
function lockerCommand(values){return "!stil "+Object.keys(SFC.looks).map(k=>SFC.looks[k][values[k]]).join(" ")}
function reserveCareer(p){
 const q=p.reserve;if(!q?.last)return "";
 const last=q.last,current=state.reserveInfo||state.reserveRound,season=q.season||{};
 return `<section class="club-card"><div class="club-card-head"><h2>Reservekarriere</h2><span>${q.games} kamper</span></div><p>${q.goals} mål · ${q.assists} målgivende · ${q.saves} redninger</p><p>Sesong ${season.number} · ${season.points} reservepoeng. Sist på bane ${last.match+1}: ${last.gf}–${last.ga}${last.keeper?" som keeper":""}.</p>${current?.round===last.round?`<button type="button" class="club-inline" data-action="own-reserves-${last.match}">Se denne femmerkampen →</button>`:""}</section>`;
}
function lockerRoom(p){
 if(!p.objectives||!p.attrs)return "";
 const values=lockerValues(p),sample={...p,appearance:values},labels={frisyre:"Frisyre",hår:"Hårfarge",hud:"Hudtone"};
 return `<details class="club-card locker-room"${clubUI.lockerOpen===p.id?" open":""}><summary>Garderobe</summary><div class="locker-grid"><img alt="Forhåndsvisning av ${esc(p.name)}" src="${portrait(sample)}"><div>${Object.keys(SFC.looks).map((k,i)=>clubSelect("look-"+i,labels[k],SFC.looks[k].map((name,n)=>[n,name]),values[k])).join("")}</div></div><p>Bruk kommandoen i Twitch-chatten for å oppdatere din egen spiller.</p><div class="locker-command"><code id="look-command">${esc(lockerCommand(values))}</code>${clubButton("copy-look","Kopier")}</div></details>`;
}
function careerDetail(p){
 if(!p)return '<section class="club-card"><h2>Velg en spiller</h2></section>';
 const e=p.entry||{},season=e.season?.number===SFC.seasonBook(state).number?e.season:{},recent=e.recent||[];
 const rating=value=>Number(value).toLocaleString("nb-NO",{minimumFractionDigits:1,maximumFractionDigits:1});
 return `<section class="career-hero"><div class="career-shirt"><small>${clubCode(p.club)}</small><b>${p.num}</b></div><div><p>${esc(clubName(p.club))} · ${esc(p.role)}</p><h2>${esc(p.name)}</h2><p>${p.academy?"Akademiet":p.club?"Ligaspiller":"Seerspiller"}${p.level?" · Nivå "+p.level:""}</p></div><div class="career-ovr"><strong>${p.ovr??"–"}</strong><small>OVR</small></div></section>
 ${p.attrs?clubButton("print-player","Last ned spillerkort (PNG)"):""}
 <div class="career-totals">${[["Kamper",e.games],["Mål",e.goals],["Målgivende",e.assists],[p.role==="Keeper"?"Redninger":"Banens beste",p.role==="Keeper"?e.saves:e.awards]].map(([n,v])=>`<div><b>${v||0}</b><span>${n}</span></div>`).join("")}</div>${lockerRoom(p)}${reserveCareer(p)}
 ${e.weekSelections||e.titles?`<p class="career-honours">${[e.titles?e.titles+" seriemesterskap":"",e.weekSelections?"Rundens lag × "+e.weekSelections:""].filter(Boolean).join(" · ")}</p>`:""}
 <section class="club-card"><div class="club-card-head"><h2>Siste kamper</h2><span>${season.games?"Sesongsnitt "+rating(season.ratingSum/(10*season.games)):""}</span></div>
 ${recent.length?`<div class="career-diary">${recent.map(m=>`<div><b class="result-badge ${m.gf===m.ga?"draw":m.gf>m.ga?"win":"loss"}">${m.gf===m.ga?"U":m.gf>m.ga?"V":"T"}</b><span><b>${esc(clubName(m.opp))}</b><small>S${Math.ceil(m.round/11)} · R${(m.round-1)%11+1}${m.away===undefined?"":m.away?" · B":" · H"} · ${m.minutes} min${m.goals?" · "+m.goals+" mål":""}${m.assists?" · "+m.assists+" målg.":""}${m.saves?" · "+m.saves+" redn.":""}</small></span><b>${m.gf}–${m.ga}</b><strong aria-label="Spillerbørs ${rating(m.rating)}">${rating(m.rating)}</strong></div>`).join("")}</div>`:`<p>${e.games?"Karrieretallene inkluderer eldre kamper. Kampdagboken fylles fra neste sluttsignal.":"Kampdagboken åpner etter spillerens første fullførte kamp."}</p>`}</section>
 ${p.objectives?`<section class="club-card"><h2>Sesongoppdrag</h2>${p.objectives.map(t=>`<div class="objective"><div><b>${esc(t.label)}</b><span>${Math.min(t.value,t.goal)} / ${t.goal} · +${t.xp} XP</span></div><i><b style="width:${Math.min(100,100*t.value/t.goal)}%"></b></i></div>`).join("")}${p.reward?`<small>Sist opptjent · ${p.reward.base+p.reward.bonus} XP${p.reward.completed.length?" · "+p.reward.completed.map(esc).join(", "):""}</small>`:""}</section>`:""}
 ${p.attrs?`<section class="club-card"><div class="club-card-head"><h2>Spillerutvikling</h2><span>${p.club||p.academy?"":(p.xp||0)+" / "+SFC.threshold(p.level)+" XP"}</span></div><p><b>${esc(SFC.matchday.playerStyle(p).name)}</b> · ${esc(SFC.matchday.playerStyle(p).description)}</p>${roleAttributes(p)}
 ${p.club||p.academy?"":`<p>Treningsfokus <b>${esc(p.training||"Auto")}</b>. Skriv <code>!trening ${esc(SFC.keys(p.role)[0])}</code> i chatten for å styre ett av de tre poengene ved neste nivå.</p>`}
 ${p.log.length?`<p>Siste nivåøkning · ${Object.entries(p.log[0].gains).map(([k,v])=>esc(k)+" +"+v).join(" · ")}</p>`:""}</section>`:""}`;
}
function careerFiltered(list){
 const term=clubUI.filter.toLocaleLowerCase("nb-NO").trim().replace(/^[@#]/,"");
 return list.filter(p=>!term||p.name.toLocaleLowerCase("nb-NO").includes(term)||p.role.toLocaleLowerCase("nb-NO").includes(term)||String(p.num)===term);
}
function careerListHTML(){
 const all=remote?clubUI.directory||[]:SFC.careerDirectory(state,clubUI.club);
 const items=careerFiltered(all);
 return (items.slice(0,40).map(p=>`<button type="button" class="directory-row" data-action="career-id-${esc(encodeURIComponent(p.id))}" aria-pressed="${p.id===clubUI.id}"><span>${p.num}</span><b>${esc(p.name)}<small>${esc(p.role)}</small></b><strong>${p.ovr??"–"}</strong></button>`).join("")||'<p class="directory-note">Ingen treff.</p>')+
 (items.length>40?`<p class="directory-note">Viser de første 40 av ${items.length}. Søk på navn eller draktnummer.</p>`:"");
}
function careerContent(){
 const all=remote?clubUI.directory||[]:SFC.careerDirectory(state,clubUI.club);
 clubUI.id??=all[0]?.id;
 const profile=remote?clubUI.profile:SFC.careerProfile(state,clubUI.club,clubUI.id);
 return clubHeader("Stukerrt League","Spillerkarrierer",clubSelect("career-club","Klubb",SFC.clubs.map(([n],i)=>[i,n]),clubUI.club))+
 `<div class="career-layout"><section class="club-card career-directory"><label for="career-search">Finn spiller</label><input id="career-search" type="search" autocomplete="off" placeholder="Navn, rolle eller nummer" value="${esc(clubUI.filter)}"><div id="career-list">${careerListHTML()}</div></section><div id="career-profile">${careerDetail(profile)}</div></div>`;
}
let clubSignature="",leagueMinuteKey="";
function refreshLeagueClock(panel){
 const current=panel.querySelector(".fixtures");
 if(!current)return false;
 const template=document.createElement("template");template.innerHTML=leagueContent();
 const fresh=template.content;
 // Keep the six buttons alive while the clock is moving. Replacing the list
 // between pointer-down and pointer-up loses clicks and keyboard focus.
 const now=current.querySelectorAll("button"),next=fresh.querySelectorAll(".fixtures button");
 if(now.length!==next.length)return false;
 for(let i=0;i<now.length;i++)setText(now[i].querySelector("strong"),next[i].querySelector("strong").textContent);
 for(const selector of [".time-pill",".fixture-detail"]){
  const a=panel.querySelector(selector),b=fresh.querySelector(selector);
  if(a&&b&&a.innerHTML!==b.innerHTML)a.innerHTML=b.innerHTML;
 }
 const body=panel.querySelector(".club-table tbody"),rows=new Map([...body.rows].map(row=>[row.querySelector("button")?.dataset.action,row]));
 for(const [i,r] of [...fresh.querySelector(".club-table tbody").rows].entries()){
  const old=rows.get(r.querySelector("button")?.dataset.action);if(!old)return false;
  if(old!==body.rows[i]){if(body.moveBefore)body.moveBefore(old,body.rows[i]);else body.insertBefore(old,body.rows[i])}
  for(const col of [0,2,3,4])if(old.cells[col].innerHTML!==r.cells[col].innerHTML)old.cells[col].innerHTML=r.cells[col].innerHTML;
  const arrow=old.querySelector(".movement"),nextArrow=r.querySelector(".movement");
  if(arrow?.outerHTML!==nextArrow?.outerHTML){arrow?.remove();if(nextArrow)old.cells[1].appendChild(nextArrow.cloneNode(true))}
 }
 return true;
}
function careerKey(){return [typeof activeHost==="string"?activeHost:"",clubUI.club,SFC.roundCount(state),state.squadSize??state.squad?.length,state.substitution?.inId].join("/")}
function refreshClub(force=false){
 if(outputOnly||embedded||clubUI.page==="broadcast")return;
 if(!force&&remote&&clubUI.page==="careers"&&clubUI.loadedRoster!==careerKey()){loadCareer().catch(err=>note(err.message));return}
 if(!force&&clubUI.page==="league"&&clubUI.reserveOpen&&clubUI.reserveLoaded!==reserveKey(clubUI.reserveIndex||0)){
  showReserves(clubUI.reserveIndex||0).catch(err=>note(err.message));return;
 }
 if(!force&&clubUI.page==="league"&&clubUI.dossierId!=null){
  const key=[clubUI.dossierId,state.id,SFC.roundCount(state),typeof activeHost==="string"?activeHost:""].join("/");
  if(clubUI.dossierKey!==key){showDossier(clubUI.dossierId).catch(err=>note(err.message));return}
 }
 const token=[clubUI.page,state.id,state.nextSelectionMode,state.channel,state.halfChannel,state.nextChannel,Object.values(state.channelVotes||{}).join(),Object.values(state.shapeVotes||{}).join(),state.nextPenaltyTaker,clubUI.page==="league"?state.minute:"",state.phase,state.squadSize??state.squad?.length,state.formation,state.halfFormation,state.nextFormation,SFC.roundCount(state),state.substitution?.inId].join("/");
 if(!force&&token===clubSignature)return;clubSignature=token;
 const panel=$("#club-room");if(!panel)return;
 if(clubUI.page==="league"&&clubUI.dossierId==null&&!clubUI.reserveOpen){
  const key=[state.id,state.phase,clubUI.week,clubUI.season,clubUI.match,clubUI.leaderStat,SFC.roundCount(state)].join("/");
  if(!force&&key===leagueMinuteKey&&refreshLeagueClock(panel))return;
  leagueMinuteKey=key;
 }else leagueMinuteKey="";
 if(clubUI.page==="training"&&!force&&($("#duel-canvas")||$("#drill-canvas")))return;
 setHTML(panel,clubUI.page==="training"?trainingContent():clubUI.page==="league"?leagueContent():clubUI.page==="tactics"?tacticalContent():careerContent());
}
async function clubGet(path){
 const res=await fetch("/operator/"+path,{headers:{"X-SFC-Operator":document.querySelector('meta[name="sfc-operator"]').content}});
 if(!res.ok)throw Error("Kunne ikke hente klubbdata.");return res.json();
}
async function loadCareer(){
 if(!remote){refreshClub(true);return}
 const req=++clubUI.request,club=clubUI.club;clubUI.loadedRoster=careerKey();
 const rows=await clubGet("players?club="+club);
 if(req!==clubUI.request||clubUI.page!=="careers")return;
 clubUI.directory=rows;clubUI.id??=rows[0]?.id;
 const p=clubUI.id?await clubGet("profile?club="+club+"&id="+encodeURIComponent(clubUI.id)):null;
 if(req!==clubUI.request||clubUI.page!=="careers")return;
 clubUI.profile=p;refreshClub(true);
}
async function openClub(page){
 if(!departments.some(([key])=>key===page))return;
 if(page==="league"){clubUI.dossierId=null;clubUI.reserveOpen=false}
 if(clubUI.page==="training"&&page!=="training"){drillLastFrame=0;drillAccumulator=0;drillKeys.clear();saveDrill()}
 clubUI.page=page;clubUI.request++;clubSignature="";
 $("#broadcast-desk").hidden=page!=="broadcast";$("#club-room").hidden=page==="broadcast";
 for(const [key] of departments)document.querySelector('[data-action="club-'+key+'"]')?.setAttribute("aria-pressed",String(key===page));
 if(page==="careers")await loadCareer();
 else refreshClub(true);
 if(page==="broadcast"){fitPlacement();drawNow()}
}
async function selectSeason(number){
 const current=SFC.seasonBook(state),req=++clubUI.request;
 const book=remote?await clubGet("season?number="+number):SFC.campaignSeason(state,number);
 if(req!==clubUI.request||!book)return;
 clubUI.archive=number===current.number&&!remote?null:book;
 clubUI.season=number;clubUI.week=number===current.number?null:11;clubUI.match=0;refreshClub(true);
}
async function clubAction(a){
 if(a==="copy-look"){
  const tag=$("#look-command");
  try{await navigator.clipboard.writeText(tag.textContent);note("Chatkommandoen er kopiert.")}
  catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(tag);selection.removeAllRanges();selection.addRange(range);note("Bruk Ctrl+C for å kopiere.")}
  return true;
 }
 if(a==="print-round"){await downloadMatchweek();return true}
 if(a==="print-player"){
  const p=remote?clubUI.profile:SFC.careerProfile(state,clubUI.club,clubUI.id);
  await downloadPlayerCard(p,SFC.seasonBook(state).number);return true;
 }
 if(a.startsWith("practice-")){clubUI.drill=a==="practice-attack"?"attack":"penalties";drillLastFrame=0;drillAccumulator=0;drillKeys.clear();refreshClub(true);return true}
 if(a.startsWith("drill-")){drillAction(a);return true}
 if(a.startsWith("train-")){trainingAction(a);return true}
 if(a.startsWith("club-")){await openClub(a.slice(5));return true}
 if(a.startsWith("shape-")){clubUI.shapeScope=shapeForView().scope;clubUI.shape=a.slice(6)}
 else if(a.startsWith("board-slot-"))clubUI.slot=Number(a.slice(11));
 else if(a.startsWith("tactic-team-"))clubUI.side=Number(a.slice(12));
 else if(a.startsWith("channel-")){const {upcoming}=shapeForView(),value=a.slice(8);await direct("attack-channel",{value,window:upcoming?"next":"active"});note(SFC.matchday.channels[value]+" er valgt.")}
 else if(a==="apply-shape"){const {shape,upcoming}=shapeForView();await direct("formation",{value:shape.name,window:upcoming?"next":"active"});clubUI.shape=null;note(shape.name+" er valgt.")}
 else if(a==="board-taker"){const {xi}=shapeForView();await direct("penalty-taker",{value:xi[clubUI.slot].id});note("Straffeskytter valgt til neste kamp.")}
 else if(a==="board-auto"){await direct("penalty-taker",{value:"auto"});note("Automatisk straffeskytter valgt.")}
 else if(a==="board-career"){const {xi,rival,opp}=shapeForView();clubUI.club=rival?opp:0;clubUI.id=xi[clubUI.slot].id;clubUI.filter="";clubUI.directory=clubUI.profile=null;await openClub("careers");return true}
 else if(a.startsWith("week-")){
  const week=Number(a.slice(5)),now=SFC.seasonBook(state);
  if(remote&&(!clubUI.archive||clubUI.archive.number===now.number&&clubUI.archive.rounds.length<week)&&week<=now.rounds.length&&week!==now.week)await selectSeason(now.number);
  clubUI.week=week===now.week&&(!clubUI.archive||clubUI.archive.number===now.number)?null:week;clubUI.match=0;
 }
 else if(a.startsWith("fixture-"))clubUI.match=Number(a.slice(8));
 else if(a==="show-reserves"){await showReserves(0);return true}
 else if(a.startsWith("own-reserves-")){await openClub("league");await showReserves(Number(a.slice(13)));return true}
 else if(a==="dossier-return"){clubUI.dossierId=null;clubUI.reserveOpen=false;clubUI.request++}
 else if(a.startsWith("dossier-")){await showDossier(Number(a.slice(8)));return true}
 else if(a.startsWith("leaders-")&&["goals","assists","saves"].includes(a.slice(8)))clubUI.leaderStat=a.slice(8);
 else if(a.startsWith("career-id-")){clubUI.id=decodeURIComponent(a.slice(10));clubUI.profile=null;await loadCareer();return true}
 else if(a.startsWith("pick-profile-")){const m=/^pick-profile-(\d+)-(.+)$/.exec(a);if(!m)return false;clubUI.club=Number(m[1]);clubUI.id=decodeURIComponent(m[2]);clubUI.filter="";clubUI.directory=clubUI.profile=null;await openClub("careers");return true}
 else return false;
 refreshClub(true);return true;
}
function bindClub(){
 bindDrill();
 document.addEventListener("change",e=>{
  if(/^look-[012]$/.test(e.target.id)){
   const p=remote?clubUI.profile:SFC.careerProfile(state,clubUI.club,clubUI.id),id=e.target.id;
   if(p){const field=Object.keys(SFC.looks)[Number(id.slice(5))];clubUI.lookPreview={...lockerValues(p),[field]:Number(e.target.value)};clubUI.lookId=clubUI.lockerOpen=p.id;setHTML($("#career-profile"),careerDetail(p));$("#"+id)?.focus({preventScroll:true})}
  }
  if(e.target.id==="tactic-window"){clubUI.window=e.target.value;clubUI.shape=null;refreshClub(true)}
  if(e.target.id==="dossier-picker")showDossier(Number(e.target.value)).catch(err=>note(err.message));
  if(e.target.id==="reserve-picker")showReserves(Number(e.target.value)).catch(err=>note(err.message));
  if(e.target.id==="selection-mode")direct("selection-mode",{value:e.target.value}).catch(err=>note(err.message));
  if(e.target.id==="interval-mode")direct("interval",{value:e.target.value}).catch(err=>note(err.message));
  if(e.target.id==="season-picker")selectSeason(Number(e.target.value)).catch(err=>note(err.message));
  if(e.target.id==="career-club"){clubUI.club=Number(e.target.value);clubUI.id=null;clubUI.directory=clubUI.profile=null;clubUI.filter="";loadCareer().catch(err=>note(err.message))}
 });
 document.addEventListener("input",e=>{
  if(e.target.id==="career-search"){clubUI.filter=e.target.value;setHTML($("#career-list"),careerListHTML())}
 });
}
