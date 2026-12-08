
const $=s=>s[0]==="#"&&!s.includes(" ")?document.getElementById(s.slice(1)):document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const params=new URLSearchParams(location.search);
const embedded=typeof window.SFC_EMBEDDED==="boolean"&&window.SFC_EMBEDDED;
const remote=document.querySelector('meta[name="sfc-local-host"]')?.content==="local"&&!embedded;
const outputOnly=!embedded&&(document.querySelector('meta[name="sfc-output"]')?.content==="program"||location.pathname==="/obs"||params.has("overlay"));
let state,initialPacket,startupNote="",browserWriteBlocked=false,validBrowserSave=false,nextBrowserBackup=0,storageProblem=false,observedPrimary=null;
let startupArchive=false,archiveRef=null,protectArchiveBackup=false;
function readPreview(){
 const key=SFC.roomKey,primary=localStorage.getItem(key);
 observedPrimary=primary;
 if(primary?.startsWith("sfc-db/")){startupArchive=true;return SFC.newCampaign()}
 if(primary){
  try{const game=SFC.decodeState(primary);validBrowserSave=true;return game}
  catch(error){
   if(error.code==="SFC_FUTURE_VERSION"){browserWriteBlocked=true;startupNote=error.message;return SFC.newRehearsal()}
   try{localStorage.setItem(key+".damaged",primary)}
   catch{browserWriteBlocked=true}
   startupNote="Kunne ikke åpne ligalagringen. Prøvesendingen starter på nytt.";
  }
 }
 const fallback=localStorage.getItem(key+".previous");
 if(fallback){try{const game=SFC.decodeState(fallback);startupNote="Ligaen er gjenopprettet fra forrige lagring.";return game}catch{}}
 return SFC.newRehearsal();
}
try{
 if(remote)initialPacket=JSON.parse(document.getElementById("sfc-initial").textContent);
 state=remote?(initialPacket?.state||SFC.newCampaign()):readPreview();
}catch{state=remote?SFC.newCampaign():SFC.newRehearsal()}
let savePending=false,saveTicket=null,browserQueue=Promise.resolve();
function withBrowserLock(work){
 if(typeof navigator!=="undefined"&&navigator.locks)return navigator.locks.request(SFC.roomKey,work);
 const result=browserQueue.then(work);browserQueue=result.catch(()=>{});return result;
}
async function readOtherTab(force=false){
 const raw=localStorage.getItem(SFC.roomKey);
 if(!raw)return false;
 if(!force&&raw===observedPrimary){
  // The database commit can succeed even when a tab closes before it
  // publishes its local-storage notice. Consult the small revision record.
  if(!archiveRef||await SFCBrowserStore.revision(archiveRef)===archiveRef.revision)return false;
 }
 const ref=SFCBrowserStore.pointer(raw);let game;
 if(ref){
  const {current,previous}=await SFCBrowserStore.read(ref);
  try{game=SFC.decodeState(current?.raw);protectArchiveBackup=false}
  catch(error){
   if(error.code==="SFC_FUTURE_VERSION"||!previous?.raw)throw error;
   game=SFC.decodeState(previous.raw);protectArchiveBackup=true;startupNote="Ligaen er gjenopprettet fra forrige lagring.";
  }
  archiveRef={...ref,revision:current?.revision||0};
 }else{game=SFC.decodeState(raw);archiveRef=null;protectArchiveBackup=false}
 state=game;observedPrimary=raw;validBrowserSave=true;savePending=false;
 return true;
}
async function writeBrowserSave(raw,backup=null){
 const key=SFC.roomKey,now=Date.now(),rotate=validBrowserSave&&now>=nextBrowserBackup&&!protectArchiveBackup;
 let large=!!archiveRef||raw.length>=1100000&&typeof indexedDB!=="undefined";
 if(!large){
  try{
   const previous=backup??(rotate?localStorage.getItem(key):null);
   if(previous)localStorage.setItem(key+".previous",previous);
   localStorage.setItem(key,raw);observedPrimary=raw;
  }catch(error){if(typeof indexedDB==="undefined")throw error;large=true}
 }
 if(large){
  const prior=backup??(!archiveRef&&validBrowserSave?observedPrimary:null);
  const ref=await SFCBrowserStore.commit(archiveRef,raw,prior,rotate);
  const committed=SFCBrowserStore.pointer(ref);
  if(archiveRef?.bucket===committed.bucket)archiveRef=committed;
  localStorage.setItem(key,ref);archiveRef=committed;observedPrimary=ref;
 }
 validBrowserSave=true;storageProblem=false;protectArchiveBackup=false;
 if(rotate||backup!==null)nextBrowserBackup=now+30000;
}
function saveFailure(){
 if(!storageProblem&&document.getElementById("feedback"))note("Nettleseren kunne ikke lagre ligaen. Bruk Last ned ligalagring i senderegien.");
 storageProblem=true;savePending=true;
}
async function flushBrowser(){
 if(!savePending||browserWriteBlocked)return;
 savePending=false;
 try{await writeBrowserSave(SFC.encodeState(state))}
 catch{saveFailure()}
}
function persistState(){
 saveTicket=null;
 if(!savePending||browserWriteBlocked||startupArchive)return;
 return withBrowserLock(async()=>{
  if(!savePending)return;
  if(await readOtherTab()){refreshControls();drawNow();return}
  await flushBrowser();
 }).catch(saveFailure);
}
function save(){
 if(remote||browserWriteBlocked)return;
 savePending=true;
 if(saveTicket!==null)return;
 // Keep synchronous storage and serialization out of the pass-reception frame.
 saveTicket=typeof requestIdleCallback==="function"?requestIdleCallback(persistState,{timeout:800}):setTimeout(persistState,0);
}
const motionPreference=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
const ui={mode:"tv",compact:false,tab:"chat",focus:false,selected:null,sound:false,notes:[],ticks:0,airKey:"",scoreKey:"",uiKey:"",pausedBoard:false};
const glyphs={screen:"M3 4h18v13H3z M9 21h6 M12 17v4",expand:"M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6",chat:"M4 4h16v12h-9l-5 4v-4H4z",play:"M7 4l12 8-12 8z",pause:"M7 5v14 M17 5v14",volume:"M4 9h4l5-4v14l-5-4H4z M16 8c3 2 3 6 0 8 M19 5c5 4 5 10 0 14",mute:"M4 9h4l5-4v14l-5-4H4z M16 9l5 6 M21 9l-5 6",settings:"M3 6h7 M14 6h7 M3 17h3 M10 17h11 M10 3v6h4V3z M6 14v6h4v-6z",rewind:"M4 12a8 8 0 1 1 2 5 M4 5v7h7",ball:"M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0 M12 7l5 4-2 5H9l-2-5z",tv:"M3 5h18v14H3z M2 22h20",pitch:"M3 4h18v16H3z M12 4v16 M3 9h3v6H3 M21 9h-3v6h3",card:"M5 3h14v14l-7 5-7-5z M9 9h6 M9 12h6",cup:"M8 3h8v7c0 6-8 6-8 0z M8 5H4v3c0 2 2 4 5 4 M16 5h4v3c0 2-1 4-5 4 M12 15v5 M8 21h8",arrow:"M3 12h15 M13 7l5 5-5 5"};
const icon=(n)=>`<svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[n]||glyphs.screen}"/></svg>`;
const action=(a,text,c="")=>`<button type="button" class="action ${c}" data-action="${a}">${text}</button>`;
const canonical=id=>String(id).trim().toLowerCase().replace(/^@/,"").slice(0,25);
const fieldSecondsPerMinute=()=>SFC.matchday.secondsPerMinute(state);
const minuteTime=secs=>{const virtual=Math.min(5400,Math.floor(secs*60/fieldSecondsPerMinute()));return `${String(Math.floor(virtual/60)).padStart(2,"0")}:${String(virtual%60).padStart(2,"0")}`};
const timeOf=stamp=>new Date(stamp).toLocaleTimeString("nb-NO",{hour:"2-digit",minute:"2-digit"});
const studioName=()=>$("#chatter")?.value.trim().slice(0,25)||"Kapteinen";
function opponent(archive){return state.phase==="førkamp"?SFC.nextOpponent(state.opp):state.opp}
function shortCode(home,archive=false){return home?"SFC":SFC.clubs[opponent(archive)][1]}
function teamName(home,archive=false){return home?"Stukerrt FC":SFC.clubs[opponent(archive)][0]}
function actor(id,archive=false,half=null){return id<11?homePlayersAt(archive,half)[id]:awayPlayers(archive)[id-11]}
function shield(home=true){return `<span class="shield ${home?"":"away"}" aria-hidden="true">${home?"SF":"B"}</span>`}
function seasonClockLabel(){const n=SFC.roundCount(state)-(state.phase==="slutt"?1:0),i=Math.max(0,n);return "S"+(1+Math.floor(i/11))+" · R"+(1+i%11)}
function tableMarkup(page=0){
 const rows=SFC.currentTable(state),offset=page*4;
 return `<div class="air-table"><div class="air-heading"><b>Sesong ${SFC.seasonBook(state).number} · Tabell</b><span>${offset+1}–${Math.min(offset+4,rows.length)} / ${rows.length}</span></div><div class="air-table-head"><span>PL.</span><span>LAG</span><span>K</span><span>POENG</span></div>${rows.slice(offset,offset+4).map((r,i)=>`<div class="air-table-row ${r.id===0?"is-home":""}"><span>${offset+i+1}</span><b>${esc(r.name)}</b><span>${r.k}</span><strong>${r.p}</strong></div>`).join("")}</div>`;
}
function shell(){document.body.classList.toggle("output",outputOnly);document.body.classList.toggle("embedded",embedded);
 document.getElementById("app").innerHTML=`
 <header class="studio-top"><div class="identity">${shield()}<span>STUKERRT FC<small>TV-STUDIO</small></span></div><div class="head-actions"><span class="studio-status" id="link-state">Lokal prøvesending</span>${action("desk",icon("settings")+"<span>Kontrollpult</span>","neutral")}</div></header>
 <main id="console">${clubNav()}<div id="broadcast-desk"><div class="session-bar"><div><span class="section-code">SFC TV</span><h1>Kampsending</h1></div><div class="controlset"><div class="segments" aria-label="Kameravalg">${action("cam-tv",icon("tv")+" TV-kamera")}${action("cam-tactics",icon("pitch")+" Taktikk")}</div>${action("wide",icon("expand")+'<span>Stor bane</span>',"neutral")}</div></div>
 <div class="size-tools"><label for="air-size">Kampvindu</label><select id="air-size"><option value="360">360 × 270</option><option value="480">480 × 360</option><option value="640" selected>640 × 480</option></select><button type="button" class="action neutral" data-action="context" aria-controls="monitor" aria-pressed="false">Vis plassering i 1080p</button></div><div id="monitor"><section class="program" id="program" aria-label="Grafikk som vises i OBS"><div class="tv-shell"> 

 <div class="stadium" id="stadium"><canvas id="match-canvas" width="1440" height="780" aria-label="Fotballkamp med 22 spillere. Handlingen beskrives i kommentatorfeltet."></canvas><div class="scorebug"><div class="bug-main"><span class="bug-team home">SFC</span><b id="score">0 – 3</b><span class="bug-team visitor" id="away-code"></span></div><div class="bug-foot"><span id="tv-clock">00:00</span><b id="tv-period">1. OMG</b><small id="bug-round"></small></div></div>
 <div class="watermark"><span>SFC</span> TV</div><div class="tactic-key"><span><i></i> Ballfører</span><span><b>→</b> Mottaker</span></div><div id="broadcast-pop"></div><div id="break-overlay"></div></div>
 <div class="lower-third"><div class="voice"><i></i><span id="voice-mode">KAMPKOMMENTAR</span></div><div class="call"><b id="call-title"></b><span id="call-detail"></span></div><div id="performer" class="performer"><b id="performer-num" class="num-tile" hidden></b><span><span id="performer-name"></span><small id="performer-role"></small></span></div><div id="goal-overlay"></div></div></div><div id="alternate"></div></section></div>
 <div class="transport"><div class="transport-left"><span class="onlamp"></span><b id="transport-mode">Kampkamera</b><span class="transport-detail" id="transport-detail">Stukerrt Stadion</span></div><div class="transport-buttons"><button type="button" class="action neutral" id="next-demo" data-action="admin-next" hidden>Spill ny demokamp</button>${action("audio",icon("mute"),"iconbtn")}</div></div>
 ${analysisShell()}<section id="desk" class="desk"><div class="desk-tabs">${action("tab-chat",icon("chat")+" Prøv Twitch-chatten")}${action("tab-admin",icon("settings")+" Senderegi")}</div>
 <div id="chat-panel"><div class="chat-layout"><div><label for="chatter">Seernavn i demoen</label><input id="chatter" maxlength="25" value="Kapteinen" autocomplete="off"></div><form id="chat-form"><label for="message">Twitch-melding</label><div class="input-line"><input id="message" maxlength="400" value="!signer" autocomplete="off"><button type="submit" class="action red-button">Send</button></div></form></div><div class="chat-keys">${["!signer","!kort","!følg","!form","!sistesjanse","!sistemål","!toppscorer","!tabell","!nivå"].map(x=>action("chat-"+x,x,"chip")).join("")}${action("demo-level","Prøv nivåøkning","chip gain")}${action("demo-half","Prøv pausebytte","chip gain")}</div><div id="vote-test" hidden><label for="off-player">Hvem skal ut?</label> <select id="off-player"></select> ${action("vote-selected","Stem på byttet","chip")} ${action("end-half","Avslutt pause","chip")}</div><div id="chat-log" role="log" aria-live="polite"></div><details id="card-album"><summary>Se de fire kortfargene</summary><p>Tre ferdighetspoeng trekkes ved hvert nivå. Posisjonen og spillerens egne styrker påvirker trekningen. Fargen følger totalratingen.</p><div id="sample-cards"></div></details></div>
 <div id="admin-panel" hidden><div class="admin-grid"><section><h3>Kampregi</h3><div class="admin-actions">${action("admin-pause","Stans / fortsett")}${action("admin-step","Neste hendelse")}${action("admin-finish","Spill til slutt")}</div></section><section><h3>Grafikk i OBS</h3><div class="admin-actions">${["Auto","Kamp","Kompakt","Tabell"].map(x=>action("layout-"+x,x)).join("")}${action("admin-dismiss","Rydd innslag")}</div></section><section><h3>Avspark <b id="next-kick"></b></h3><div class="admin-actions">${action("admin-delay","Utsett 5 min")}${action("admin-next","Neste demokamp")}</div></section><section><h3>Dødball</h3><select id="corner">${SFC.corners.map(c=>`<option>${c}</option>`).join("")}</select></section></div><details id="rival-book"><summary>Spillere i ligaen</summary><label>Klubb <select id="rival-club">${SFC.clubs.slice(1).map(([name],i)=>`<option value="${i+1}">${esc(name)}</option>`).join("")}</select></label><div id="rival-roster"></div></details><section class="roster-admin"><h3>Troppen <span id="squad-size"></span></h3><div id="bench-tools" hidden><label for="bench-search">Søk på benken</label><input id="bench-search" type="search" placeholder="Navn eller draktnummer" autocomplete="off"></div><div id="bench-list" aria-live="polite"></div><nav id="bench-pages" aria-label="Benkplasser" hidden>${action("bench-prev","Forrige","chip")}<span id="bench-range"></span>${action("bench-next","Neste","chip")}</nav>${action("reset-ask","Nullstill troppen","chip")}<div id="reset-confirm" hidden><p>Alle plasser i elleveren og på benken åpnes for ny signering. Spillerne beholder kort, XP og nivå. En pågående kamp fullføres med laget som startet.</p>${action("reset-confirm","Nullstill troppen nå","red-button")}${action("reset-cancel","Avbryt","neutral")}</div></section><section class="save-controls"><label for="interval-mode">Mellom kampene</label> <select id="interval-mode"><option value="magazine">Resultater og liganytt</option><option value="clock">Kun nedtelling</option></select></section><section class="save-controls"><h3>Ligalagring</h3>${action("save-league","Last ned ligalagring","chip")}${remote?"":action("load-league","Åpne ligalagring","chip")+'<input type="file" id="league-file" accept=".json,application/json" hidden><div id="restore-confirm" hidden><p id="restore-summary"></p>'+action("restore-league","Bruk denne lagringen","chip")+action("restore-cancel","Avbryt","chip")+'</div>'}</section><div class="source-row"><p class="host-note" id="source-note"></p>${remote?action("copy-source","Kopier OBS-adresse","chip"):""}</div></div></section>
 </div><section id="club-room" hidden></section><div id="feedback" role="status"></div></main>`;
}
function setText(el,txt){if(el&&el.textContent!==txt)el.textContent=txt}
function setHTML(el,txt){if(el&&el._markup!==txt){el.innerHTML=txt;el._markup=txt}}
function note(text){const n=$("#feedback");if(!n||!text)return;n.textContent=text;n.classList.add("shown");clearTimeout(note.timer);note.timer=setTimeout(()=>n.classList.remove("shown"),3300)}
function currentLayout(){
 const forced=params.get("overlay");
 const plan=forced==="Kampvisning"?"Kamp":["Kamp","Kompakt","Tabell","Auto"].includes(forced)?forced:state.overlay||"Kamp";
 if(plan!=="Auto")return plan;
 if(state.phase==="førkamp")return "Kompakt";
 if(state.phase==="slutt")return Date.now()<(state.completedAt||state.stamp)+12000?"Kamp":"Kompakt";
 return "Kamp";
}

function renderRivals(){
 const book=$("#rival-book");if(!book.open)return;const club=Number($("#rival-club").value),round=SFC.roundCount(state),key=club+"/"+round;
 if(book.dataset.squad===key)return;book.dataset.squad=key;
 const roster=SFC.rivalSquad(club,round);$("#rival-roster").innerHTML=roster.map(p=>`<details><summary>#${p.num} · ${esc(p.name)} · ${esc(p.role)} · ${SFC.rating(p)} OVR</summary><div>${SFC.keys(p.role).map(k=>esc(k)+" "+p.attrs[k]).join(" · ")}</div><small>Startet på ${p.baseRating} OVR · ${p.trainingPoints} treningspoeng</small></details>`).join("");
}
function refreshMinuteControls(){
 if(outputOnly)return;
 refreshClub();refreshAnalysis();
 $("#corner").disabled=state.phase==="slutt"||state.minute>=(SFC.fixturePlan(state).find(c=>c[3]==="corner")?.[0]??90)-3;
}
let benchPage=0;
const pageCapacity=12;
function refreshBench(){
 const bench=state.benchCards||(state.bench||[]).map(id=>SFC.player(state,id)).filter(Boolean);
 const query=$("#bench-search").value.trim().toLocaleLowerCase("nb-NO");
 const number=query.replace(/^#/,"");
 const matches=query?bench.filter(p=>p.name.toLocaleLowerCase("nb-NO").includes(query)||String(p.num)===number):bench;
 const last=Math.max(0,Math.ceil(matches.length/pageCapacity)-1);
 benchPage=clamp(benchPage,0,last);
 const first=benchPage*pageCapacity,shown=matches.slice(first,first+pageCapacity);
 $("#bench-tools").hidden=bench.length<=pageCapacity&&!query;
 $("#bench-pages").hidden=!bench.length||(last===0&&!query);
 $('[data-action="bench-prev"]').disabled=benchPage===0;
 $('[data-action="bench-next"]').disabled=benchPage>=last;
 setText($("#bench-range"),matches.length?(first+1)+"–"+(first+shown.length)+" av "+matches.length:"0 treff");
 setText($("#bench-list"),shown.length?shown.map(p=>"#"+p.num+" "+p.name).join(" · "):query?"Ingen spillere passer søket.":"Benken er ledig.");
}
function refreshControls(){
 warmNextGround();
 document.body.classList.toggle("away-ground",!!terraceClub());setText($("#transport-detail"),SFC.groundInfo(state).name);
 $("#next-demo").hidden=outputOnly||!!ui.liveRoom||state.phase!=="slutt";
 if(outputOnly){document.body.dataset.camera=ui.mode;return}
 refreshMinuteControls();renderRivals();$("#interval-mode").value=state.interval||"magazine";
 const squadSize=state.squad?.length??state.squadSize??0;
 setText($("#squad-size"),Math.min(11,squadSize)+"/11 startplasser · "+Math.max(0,squadSize-11)+" på benken");
 refreshBench();
 $("#vote-test").hidden=state.phase!=="pause"||!!ui.liveRoom;const select=$("#off-player");const choices=SFC.lineup(state).map(p=>'<option value="'+p.num+'">#'+p.num+' '+esc(p.name)+'</option>').join("");
 if(select.dataset.list!==choices){select.dataset.list=choices;select.innerHTML=choices;select.selectedIndex=9}
 const layout=currentLayout();document.body.dataset.layout=layout;document.body.dataset.camera=ui.mode;document.body.classList.toggle("wide",ui.focus);
 for(const b of document.querySelectorAll("[data-action]")){
  const a=b.dataset.action,active=(a==="cam-"+ui.mode)||(a==="tab-"+ui.tab)||(a==="layout-"+state.overlay)||(a==="wide"&&ui.focus);
  if(a.startsWith("cam-")||a.startsWith("tab-")||a==="wide"||a.startsWith("layout-"))b.setAttribute("aria-pressed",String(active));
 }
 $("#monitor").classList.toggle("large-preview",ui.focus);$("#chat-panel").hidden=ui.tab!=="chat";$("#admin-panel").hidden=ui.tab!=="admin";$("#corner").value=state.corner;
 setText($("#next-kick"),timeOf(state.next));setText($("#transport-mode"),ui.mode==="tactics"?"Taktikkamera":"Kampkamera");
 const au=$('[data-action="audio"]');setHTML(au,icon(ui.sound?"volume":"mute"));au.setAttribute("aria-label",ui.sound?"Slå av kamplyd":"Slå på kamplyd");au.setAttribute("aria-pressed",String(ui.sound));au.title=ui.sound?"Slå av kamplyd":"Slå på kamplyd";
 const wide=$('[data-action="wide"]');wide.setAttribute("aria-label",ui.focus?"Lukk stor bane":"Stor bane");if(wide.querySelector("span"))wide.querySelector("span").textContent=ui.focus?"Lukk stor bane":"Stor bane";
 setText($("#source-note"),remote?sourceAddress():"Prøvesending med simulert Twitch-chat. Studioverktøyene ligger utenfor OBS-bildet.");
}
function timerText(ms){const n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
const halftimeReports=new WeakMap();
function halftimeLine(){
 if(state.matchEdition!==2)return "Stem i Twitch-chatten";
 const frames=model();
 if(halftimeReports.has(frames))return halftimeReports.get(frames);
 const report=SFC.currentReport(state,frames),[home,away]=report.totals;
 const shots="Skudd "+home.shots+"–"+away.shots;
 const goals=n=>n.toLocaleString("nb-NO",{maximumFractionDigits:1,minimumFractionDigits:1});
 const line=shots+" · xG "+goals(home.xg)+"–"+goals(away.xg);
 halftimeReports.set(frames,line);return line;
}
function intermission(el){
 if(state.phase==="førkamp"){
  const key="kickoff/"+state.next+"/"+state.opp;
  if(el.dataset.stage!==key){
   el.dataset.stage=key;
   el.innerHTML='<div class="break-card"><small>NESTE KAMP</small><b>SFC – '+esc(shortCode(false))+'</b><span>Avspark om <time class="break-timer"></time></span></div>';
  }
  setText(el.querySelector(".break-timer"),timerText(state.next-Date.now()));return;
 }
 if(state.phase==="slutt"){
  const key="fulltime/"+state.id;if(el.dataset.stage===key)return;el.dataset.stage=key;
  const r=state.lastReport,star=state.finalStar||r?.players.find(p=>p.id===r.star);
  el.innerHTML=`<aside class="fulltime-note"><small>SLUTTSIGNAL · R${state.id}</small><b>${esc(SFC.scoreLine(state))}</b>${star?`<span>Kampens spiller · <strong>${esc(star.name)}</strong></span>`:""}</aside>`;return;
 }
 const now=Date.now(),kind=state.paused?"stopped":"half";
 const remaining=kind==="half"?timerText(state.poll-now):timerText(state.next-now);
 const votes=Object.values(state.votes||{}),counts=SFC.tactics.map(t=>votes.filter(v=>v===t).length);
 const subCounts=SFC.subCounts(state),reserve=state.benchCards?.[0]||SFC.reserve(state),stadium=$("#stadium");
 const choosing=Boolean(reserve&&state.teamResetFixture!==state.id),roomForAll=stadium.clientHeight>=stadium.clientWidth*.59;
 const pageSize=roomForAll?11:6,page=choosing&&!roomForAll?Math.floor(Math.max(0,35000-(state.poll-now))/5000)%2:0;
 const sig=[kind,state.id,roomForAll,page,...subCounts,reserve?.id,...counts,state.home,state.away,state.next,state.teamResetFixture].join("|");
 if(el.dataset.stage!==sig){
  el.dataset.stage=sig;
  if(kind==="stopped")el.innerHTML='<div class="break-card"><small>KAMPSENDING</small><b>Kampen er stanset</b><span>Fortsetter på streamerens signal</span></div>';
  if(kind==="half"){
   const xi=SFC.lineup(state),top=Math.max(...subCounts),voted=subCounts.reduce((n,v)=>n+v,0);
   const header=`<header class="half-score"><span>PAUSE</span><strong>${esc(SFC.scoreLine(state))}</strong><time class="break-timer"></time></header>`;
   const ranked=xi.map((p,i)=>({p,votes:subCounts[i]})).sort((a,b)=>a.p.num-b.p.num);
   const ballot=ranked.slice(page*pageSize,page*pageSize+pageSize).map(({p,votes})=>
    `<div class="vote-player${votes&&votes===top?" leads":""}"><small>#${p.num}</small><b>${esc(p.name)}</b>${votes?`<span aria-label="${votes} stemmer">${votes}</span>`:""}</div>`).join("");
   const tacticTotal=counts.reduce((n,v)=>n+v,0),highest=Math.max(...counts);
   const options=SFC.tactics.map((t,i)=>`<div class="vote-tactic${counts[i]&&counts[i]===highest?" leads":""}"><b>!${t.toLocaleLowerCase("nb-NO")}</b><span>${counts[i]} ${counts[i]===1?"stemme":"stemmer"}</span></div>`).join("");
   const total=choosing?voted:tacticTotal;
   const detail=choosing?`<span class="half-bench"><i>INN</i> #${reserve.num} ${esc(reserve.name)}</span>`:"";
   const count=total?(total+" "+(total===1?"stemme":"stemmer")):"Ingen stemmer ennå";
   el.innerHTML=`<section class="air-half vote-board">${header}<div class="vote-title"><h2>${choosing?"Hvem skal ut?":"Velg taktikk"}</h2>${detail}</div><div class="${choosing?"vote-players":"vote-tactics"}">${choosing?ballot:options}</div>
    <footer><b>${choosing?"!bytt nummer":"Andre omgang"}</b><span>${choosing&&!roomForAll?"Side "+(page+1)+"/2 · ":""}${count}</span></footer></section>`;
  }
 }
 setText(el.querySelector(".break-timer"),remaining);
}
let insertBox=null;
function positionBroadcastInsert(pop,cv,bx,by){
 if(!pop.className){insertBox=null;return}
 // Read layout once when an insert opens or the game window changes size.
 // offsetWidth is its unscaled size, including a table's border and padding.
 const pitch=pitchSizes.get(cv);
 if(!pitch?.width||!pitch.height)return;
 if(!insertBox||insertBox.key!==ui.airKey||insertBox.pitch!==pitch){
  insertBox={key:ui.airKey,pitch,w:pop.offsetWidth/pitch.width,h:pop.offsetHeight/pitch.height};
 }
 const {w,h}=insertBox;
 if(!w||!h){insertBox=null;return}
 let left=pop.classList.contains("near-left");
 const wasSmall=pop.classList.contains("insert-narrow");
 const leftSpace=bx-.055,rightSpace=1-bx-.055;
 const above=by<.97-h-.045,below=by>1.015;
 let small=false,covered=false;
 if(!above&&!below){
  const space=left?leftSpace:rightSpace,other=left?rightSpace:leftSpace;
  if(space<w&&other>space+.025)left=!left;
  const room=left?leftSpace:rightSpace;
  small=room<w+(wasSmall?.025:0);
  covered=small&&room<w*.80&&by>.97-h*.80-.045;
 }
 pop.classList.toggle("near-left",left);
 pop.classList.toggle("insert-narrow",small);
 pop.classList.toggle("insert-covered",covered);
}
function clearBallFromGraphics(scene){
 const cv=$("#match-canvas"),info=tvSurfaces.get(cv);if(!info)return;
 const cam=info.camera,p=pointFor(info.mode,goalBallPosition(scene)),bx=.5+(p[0]-cam.x)*cam.z/info.viewW,by=.5+(p[1]-ballElevation(scene,info.mode)-cam.y)*cam.z/info.viewH;
 const stadium=$("#stadium"),right=stadium.classList.contains("corner-camera");
 // Keep the score visible on high crosses without covering the flight.
 const shift=scorebugRight(bx,by,scene.frame.cornerLeft,right);
 if(right!==!!shift)stadium.classList.toggle("corner-camera",!!shift);
 positionBroadcastInsert($("#broadcast-pop"),cv,bx,by);
}
function airCard(p,roll){
 const [tier,grade]=SFC.tier(SFC.rating(p));
 const stat=k=>`<div><span>${esc(SFC.abbr[k])}</span><b>${p.attrs[k]}</b>${roll?.gains[k]?`<em>+${roll.gains[k]}</em>`:""}</div>`;
 return `<article class="air-card ${tier}"><div class="air-portrait"><img src="${portrait(p)}" alt=""><b>${SFC.rating(p)}</b><span>${esc(SFC.posShort[p.role])}</span></div><div class="air-attributes"><h3>${esc(p.name)}</h3><div class="air-grade">${esc(grade)} · #${p.num}</div><div class="air-stats">${SFC.keys(p.role).map(stat).join("")}</div></div></article>`;
}
function cardAlbum(){
 const el=$("#sample-cards");if(el.children.length)return;
 for(const [name,target,num] of [["Kapteinen",60,27],["Nordlys",65,18],["Torden",75,10],["Snørev",85,7]]){
  const p=SFC.makePlayer("album-"+name,name,num,"Kant",60);
  while(SFC.rating(p)<target)SFC.award(p,SFC.threshold(p.level)-p.xp);
  const c=document.createElement("div");c.innerHTML=cardHTML(p,null)+'<span>Nivå '+p.level+'</span>';el.appendChild(c);
 }
}

function scoreFor(scene,archive){return archive||scene.frame.edition===2&&state.phase==="spill"?scene.frame.score:[state.home,state.away]}
function actionLabel(f,sec,archive){
 if(f.type==="feiring")return "MÅL";
 if(f.play==="secondBall")return "RETUR I FELTET";
 if(f.play==="freeKickSteps"||f.play==="freeKickRun")return "FRISPARK";
 const after=f.aftermath;
 if(after&&sec<after.at+2.6)return SFC.matchday.finishNames[after.finish]?.toLocaleUpperCase("nb-NO")||"AVSLUTNING";
 if(f.mode==="shot")return SFC.matchday.patternNames[f.chance[3]].toLocaleUpperCase("nb-NO");
 if(f.play)return ({keeperClaim:"FELTARBEID",keeperSweep:"UTRUSNING",sweepControl:"KEEPERBRUDD",keeperRoll:"UTSPILL LANGS BAKKEN",keeperThrow:"UTKAST",thirdStart:"TREKANTSPILL",thirdMan:"TREDJEMANNSLØP",takeOn:"DRIBLEDUELL",takeOnWon:"FORBI PRESS",takeOnStopped:"TAKLING",penaltyWon:"STRAFFESPARK",penaltyReady:"FØR STRAFFEN",penaltySetup:"STRAFFEMERKET",throwIn:"INNKAST",cornerWon:"CORNER",fouled:"FRISPARK",firstTouch:"FØRSTETOUCH",pressWin:"GJENVINNING",keeperUp:"KEEPER I FELTET",oneTwo:"VEGGSPILL",wallFirst:"VEGGSPILL",layoff:"VEGGSPILL",overlapRun:"OVERLAPP",overlap:"OVERLAPP",switch:"SPILLVENDING",recycle:"OPPBYGGING",distribution:"FRA KEEPER"})[f.play]||SFC.matchday.patternNames[f.play]?.toLocaleUpperCase("nb-NO")||"KAMPKOMMENTAR";
 return "KAMPKOMMENTAR";
}
function renderPop(scene,now,compact=false){
 const pop=state.pop;
 const visible=pop&&pop.until>now&&!["mål","feiring"].includes(scene.type)?pop:null;
 const localPick=ui.selected&&ui.selected.until>now&&(!["mål","feiring"].includes(scene.type))?ui.selected:null;
 const tablePage=visible?.kind==="league"?Math.floor(Math.max(0,now-visible.from)/3100)%3:0;
 const key=(compact?"hud:":"pitch:")+tablePage+":"+(visible?.kind==="league"?state.minute:"")+":"+(localPick?"pick:"+localPick.time:visible?visible.serial+"|"+visible.kind:"");
 if(ui.airKey===key)return;ui.airKey=key;const el=$(compact?"#compact-pop":"#broadcast-pop");el.className="";el.innerHTML="";
 if(localPick||visible?.card){const p=localPick?.card||visible.card,roll=localPick?null:visible?.roll;
   const title=localPick?"Spillerkort":visible.kind==="level"?"Nivå "+roll.level:visible.kind==="signed"?"Signert · "+(visible.place||"Stukerrt FC"):visible.kind==="progress"?"Spillerutvikling":visible.kind==="role"?"Ny posisjon":visible.kind==="ready"?"Klar til uttak":"Spillerkort";
   el.className="show-card"+(!compact&&scene.ball[0]>54?" near-left":"");el.innerHTML=`<div class="pop-label"><i></i>${title}</div>${compact?airCard(p,roll):cardHTML(p,roll)}${visible?.kind==="progress"&&!localPick?`<div class="roll-detail"><b>Nivå ${p.level}</b> · ${p.xp} / ${SFC.threshold(p.level)} XP</div>`:""}${roll?`<div class="roll-detail"><span class="ovr-change">OVR ${roll.before} → ${roll.after}</span>${Object.entries(roll.gains).map(([k,v])=>`<span>${k} <b>+${v}</b></span>`).join("")||"Alle ferdigheter er på maks."}</div>`:""}`;
 }else if(visible?.kind==="form"||visible?.kind==="scorers"){
   el.className="form-insert"+(!compact&&scene.ball[0]>50?" near-left":"");
   if(visible.kind==="form"){
    const q=visible.entry,keeper=q.role==="Keeper";
    el.innerHTML=`<small>${SFC.clubs[q.club][1]} / ${q.average?"SISTE ":""}${q.games} KAMPER</small><strong>${esc(q.name)}</strong><span>${keeper?q.saves+" redninger":q.goals+" m\u00e5l / "+q.assists+" m\u00e5lgivende"}${q.average?" / "+smallNum(q.average)+" i snitt":""}</span>`;
   }else el.innerHTML='<small>STUKERRT LEAGUE'+(visible.season?' / SESONG '+visible.season:'')+'</small><strong>Toppscorere</strong>'+visible.leaders.map((q,i)=>`<span><em>${i+1}</em> ${esc(q.name)} <b>${q.goals}</b></span>`).join("");
 }else if(visible?.kind==="objectives"){el.className="form-insert";el.innerHTML='<small>SESONGOPPDRAG</small><strong>'+esc(visible.name)+'</strong>'+visible.goals.map(t=>`<span>${esc(t.label)} <b>${t.value}/${t.goal}</b></span>`).join("")
 }else if(visible?.kind==="weekXI"){el.className="form-insert";el.innerHTML='<small>STUKERRT LEAGUE</small><strong>Rundens lag</strong>'+visible.picks.map(p=>`<span>${esc(p.name)} <b>${smallNum(p.rating)}</b></span>`).join("")
 }else if(visible?.kind==="sub"){const sub=visible.sub;el.className="sub-insert";el.innerHTML=`<small>STUKERRT FC · 46′ · SPILLERBYTTE</small><b><i>INN ▲</i> #${sub.inNum} ${esc(sub.inName)}</b><b><i>UT ▼</i> #${sub.outNum} ${esc(sub.outName)}</b>`}
 else if(visible?.kind==="league"){el.className="show-league";el.innerHTML=tableMarkup(tablePage)}else if(visible?.kind==="score"){el.className="score-insert";el.innerHTML=`<small>STUKERRT LEAGUE · RUNDE ${state.phase==="førkamp"?1:state.id}</small><b>${state.phase==="førkamp"?"Første avspark "+timeOf(state.next):esc(SFC.scoreLine(state,true))}</b>`}
}
function performerStrip(player,visiting,dead,ballotOpen,hasReserve){
 const strip=$("#performer"),mode=dead?(ballotOpen?(hasReserve?"tactics":"vote"):"standby"):"player";
 if(strip.dataset.mode===mode&&(dead||strip.shownPlayer===player&&strip.shownVisiting===visiting))return;
 strip.dataset.mode=mode;strip.shownPlayer=dead?null:player;strip.shownVisiting=visiting;
 const number=$("#performer-num");
 number.hidden=dead;
 if(!dead){
  number.classList.toggle("away",visiting);setText(number,String(player.num));
  setText($("#performer-name"),player.name);setText($("#performer-role"),player.role+" · "+SFC.rating(player)+" OVR");
 }else{
  setText($("#performer-name"),mode==="standby"?"Spill i Twitch-chatten":mode==="tactics"?"Også taktikkvalg":"Avstemning");
  setText($("#performer-role"),mode==="standby"?"!signer · !kort":mode==="tactics"?"!offensiv · !defensiv":"Twitch-chat");
 }
}
function goalLowerThird(scene,sec,archive,dead){
 const el=$("#goal-overlay"),index=scene.frame.goalAnnouncement;
 const goal=!dead&&index!=null?model(archive)[index]:null;
 const visible=goal&&sec-goal.start<5.2;
 const key=visible?state.id+"/"+goal.start:"";
 if((el.dataset.cue||"")===key)return;
 el.dataset.cue=key;
 if(!visible){el.replaceChildren();return}
 const scorer=actor(goal.shooter??goal.id,archive,goal.half);
 const club=goal.id<11?0:opponent(archive),minute=Math.round(goal.start/fieldSecondsPerMinute());
 const assist=Number.isInteger(goal.assistant)?label(goal.assistant,archive,goal.half):null;
 el.innerHTML=`<div class="goal-ribbon" style="--club-color:${club?visitorKit(archive)[0]:"#ee727a"}">
  ${crest(club)}<div class="goal-credit"><strong>#${scorer.num} ${esc(scorer.name)}</strong>
  <span>${assist?"Målgivende · "+esc(assist):esc(teamName(club===0,archive))}</span></div>
  <div class="goal-minute"><b>MÅL</b><time>${minute}′</time></div></div>`;
}
function overviewSoundless(scene,sec,archive){
 const f=scene.frame,score=scoreFor(scene,archive);
 const approaching=(1-scene.phase)*(f.end-f.start)<.12;
 const a=scene.carrier??(approaching?scene.receiver:null)??(f.type==="feiring"?f.id:f.previousOwner),p=actor(a,archive,f.half);
 const kit=visitorKit(archive);if($("#away-code").dataset.kit!==kit[0]){$("#away-code").dataset.kit=kit[0];$("#away-code").style.backgroundColor=kit[0]}setText($("#score"),(terraceClub()?[score[1],score[0]]:score).join(" – "));setText($("#away-code"),shortCode(false,archive));setText($("#bug-round"),seasonClockLabel());
 setText($("#tv-clock"),minuteTime(sec));const status=state.phase==="førkamp"?"FØR KAMP":state.phase==="slutt"?"SLUTT":state.phase==="pause"?"PAUSE":state.paused?"STANSET":state.minute<45?"1. OMG":"2. OMG";setText($("#tv-period"),status);
 setText($("#voice-mode"),!archive&&state.phase==="pause"&&!state.paused?"FØRSTE OMGANG":actionLabel(f,sec,archive));
 const dead=!archive&&(state.phase!=="spill"||state.paused);
 const ballotOpen=dead&&state.phase==="pause"&&!state.paused,hasReserve=ballotOpen&&(state.benchCards?.[0]||SFC.reserve(state))&&state.teamResetFixture!==state.id;
 setText($("#call-title"),dead?(state.phase==="førkamp"?"Spill for Stukerrt FC":state.phase==="slutt"?"Sluttsignal på "+SFC.groundInfo(state).name:ballotOpen?halftimeLine():"Kampen er stanset"):scene.caption);
 setText($("#call-detail"),dead?(state.phase==="førkamp"?"Skriv !signer i Twitch-chatten":state.phase==="slutt"?"Neste avspark "+timeOf(state.next):state.phase==="pause"?"!offensiv   /   !balansert   /   !defensiv":"Fortsetter på streamerens signal"):(f.action||"Spillet fortsetter"));
 performerStrip(p,a>=11,dead,ballotOpen,hasReserve);
 goalLowerThird(scene,sec,archive,dead);
 const breakArea=$("#break-overlay");
 if(dead)intermission(breakArea);else if(breakArea.dataset.stage){breakArea.dataset.stage="";breakArea.innerHTML=""}
 renderPop(scene,Date.now());
}
let lastFrame=-Infinity,frameHandle=0,liveSource="",statusMsg="",outputClock=0;
function drawNow(now=Date.now()){
 const sec=SFC.seconds(state,now),archive=false,layout=currentLayout();
 if(document.body.dataset.layout!==layout)document.body.dataset.layout=layout;
 if(layout!=="Kamp"){phaseAudio(archive);
  const alt=$("#alternate");
  if(layout==="Tabell"){const page=Math.floor(Date.now()/4100)%3,sig=layout+"|"+state.id+"|"+SFC.roundCount(state)+"|"+state.minute+"|"+page;
   if(alt.dataset.sig!==sig){alt.dataset.sig=sig;alt.innerHTML=tableMarkup(page)}return;
  }
  const waiting=state.phase==="førkamp"||state.phase==="slutt";
  const slide=waiting&&state.phase==="slutt"&&state.interval!=="clock"&&state.next-now>60000?Math.floor(Math.max(0,now-(state.completedAt||now)-12000)/16000)%5:0;
  const sig=waiting?"interval/"+state.id+"/"+state.phase+"/"+slide+"/"+state.interval:"hud";
  if(alt.dataset.sig!==sig){
   alt.dataset.sig=sig;ui.airKey="";
   if(waiting){
    const finished=state.phase==="slutt",next=SFC.nextOpponent(state.opp),op=finished?state.opp:next;
    const away=SFC.groundInfo(state).away,codes=away?[SFC.clubs[op][1],"SFC"]:["SFC",SFC.clubs[op][1]];
    const result=finished?(away?state.away+"–"+state.home:state.home+"–"+state.away):"mot";
    alt.innerHTML=`<div class="hud"><article class="interval-score" aria-label="Kampinformasjon"><header><b>STUKERRT LEAGUE</b><span>${finished?"SLUTT":"FØR KAMP"}</span></header><div class="interval-result"><span>${esc(codes[0])}</span><strong>${result}</strong><span style="--visitor:${kits[op][0]}">${esc(codes[1])}</span></div><footer><span>${finished?"Neste · "+esc(SFC.clubs[next][1]):"Avspark om"}</span><b id="compact-clock"></b></footer></article><div id="compact-pop"></div></div>`;
    const magazine=slide?SFC.programme(state):null,item=magazine?.items[slide-1];
    if(item)alt.innerHTML=`<div class="hud"><article class="interval-score magazine-card"><header><b>${esc(item.title)}</b><span>SFC TV</span></header><div class="magazine-lines">${item.lines.map(([a,b])=>`<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div><footer><span>Neste avspark</span><b id="compact-clock"></b></footer></article><div id="compact-pop"></div></div>`;
   }else alt.innerHTML='<div class="hud"><div class="compact-score"><span>SFC TV</span><b id="compact-title"></b><i id="compact-clock"></i></div><div class="hud-prompt">Twitch-chat <b>!signer</b></div><div id="compact-pop"></div></div>';
  }
  if(!waiting)setText($("#compact-title"),SFC.scoreLine(state));
  setText($("#compact-clock"),waiting?timerText(state.next-Date.now()):state.phase==="pause"?"PAUSE":minuteTime(sec));

  renderPop({type:"hud",ball:[0,0]},Date.now(),true);return;
 }
 const firstWhistle=45*fieldSecondsPerMinute();
 const waitingForRestart=state.phase==="pause"||state.phase==="spill"&&state.minute<45&&sec>=firstWhistle;
 const pitchTime=waitingForRestart?Math.min(sec,firstWhistle-.000001):sec;
 const cv=$("#match-canvas");const scene=drawBoard(cv,pitchTime,{archive,mode:ui.mode});overviewSoundless(scene,sec,archive);clearBallFromGraphics(scene);soundEvent(scene.frame,sec,archive);
}
function animate(now){
 if(!outputOnly&&!embedded&&clubUI.page!=="broadcast"){if(!document.hidden&&clubUI.page==="training")paintTraining(now);frameHandle=requestAnimationFrame(animate);return}
 const running=state.phase==="spill"&&!state.paused;
 const layout=currentLayout(),interval=running&&layout==="Kamp"?0:running&&layout==="Kompakt"?1000/30:240;
 // OBS supplies its configured frame cadence. On a high-refresh monitor,
 // presenting every callback avoids alternating two and three refreshes.
 if(!document.hidden&&now-lastFrame>=interval){
  const presentation=performance.timeOrigin+now,wall=Date.now();
  drawNow(Number.isFinite(presentation)&&Math.abs(wall-presentation)<100?presentation:wall);
  lastFrame=now;
 }
 frameHandle=requestAnimationFrame(animate);
}
function message(name,text,bot=false){ui.notes.push({name,text,bot});ui.notes=ui.notes.slice(-5);$("#chat-log").innerHTML=ui.notes.map(m=>`<div><b class="${m.bot?"bot":""}">${esc(m.name)}</b><span>${esc(m.text)}</span></div>`).join("")}
function showState(){refreshControls();drawNow();save()}
async function dispatch(kind,payload){
 if(remote){const requestedHost=activeHost;const response=await fetch("/operator/"+kind,{method:"POST",headers:{"Content-Type":"application/json","X-SFC-Roster":"summary","X-SFC-Operator":document.querySelector('meta[name="sfc-operator"]')?.content||""},body:JSON.stringify(payload)});
 if(response.status===403){location.reload();return {}}
 if(!response.ok)throw Error("Kontrollpulten fikk ikke kontakt med kampen.");const out=await response.json();if(activeHost===requestedHost||out.host===activeHost)acceptPacket(out);return out}
 async function applyLocal(){
  if(!browserWriteBlocked)await readOtherTab();
  const result=kind==="chat"?SFC.chat(state,payload):{changed:SFC.control(state,payload.action,payload.data)};
  showState();await flushBrowser();return result;
 }
 return withBrowserLock(applyLocal);
}
async function tryChat(txt){
 const name=studioName(),userId="demo-"+canonical(name);if(!txt.trim())return;
 message(name,txt);const result=await dispatch("chat",{id:"demo-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),userId,name,text:txt});
 if(result.reply)message("Lokal regi",result.reply,true);
}
const direct=(action,data={})=>dispatch("control",{action,data});
function fitPlacement(){
 const monitor=$("#monitor");
 if(monitor.classList.contains("placement-view"))monitor.style.setProperty("--placement-scale",String(monitor.clientWidth/1920));
 if(remote&&!outputOnly)setText($("#source-note"),sourceAddress());
}
function sourceAddress(){
 const placed=$("#monitor")?.classList.contains("placement-view"),width=$("#air-size")?.value||"640";
 return location.origin+"/obs"+(placed?"?scene=1080&width="+width:"");
}
function fitSceneOutput(){
 if(!outputOnly||params.get("scene")!=="1080")return;
 const width=Number(params.get("width")),size=[360,480,640].includes(width)?width:640;
 document.body.classList.add("scene-1080");document.body.style.setProperty("--air-width",size+"px");
 document.body.style.setProperty("--scene-scale",Math.min(innerWidth/1920,innerHeight/1080));
}
function setPlacement(on){
 const button=$("[data-action=context]");
 $("#monitor").classList.toggle("placement-view",on);
 button.setAttribute("aria-pressed",String(on));
 setText(button,on?"Tilbake til kampvinduet":"Vis plassering i 1080p");
 fitPlacement();
}
async function runAction(a){
 if(a.startsWith("move-step-")){chooseMoveStep(Number(a.slice(10)));return}
 if(await clubAction(a))return;
 if(a==="desk"&&clubUI.page!=="broadcast")await openClub("broadcast");
 if(!remote&&a==="load-league"){$("#league-file").click();return}
 if(!remote&&(a==="restore-cancel"||a==="restore-league")){
  if(ui.restoring)return;
  if(a==="restore-league"&&ui.restoreCandidate){
   const restored=ui.restoreCandidate,confirm=$("#restore-confirm"),buttons=confirm.querySelectorAll("button");
   ui.restoring=true;confirm.setAttribute("aria-busy","true");for(const b of buttons)b.disabled=true;
   const applyButton=confirm.querySelector('[data-action="restore-league"]');
   setText(applyButton,"Åpner lagringen …");
   try{
    await withBrowserLock(async()=>{
     if(!browserWriteBlocked)await readOtherTab();
     const protectedBytes=browserWriteBlocked&&!SFCBrowserStore.pointer(observedPrimary)?observedPrimary:null;
     await writeBrowserSave(SFC.encodeState(restored),protectedBytes||SFC.encodeState(state));
     // An idle save in this tab must see the imported league as soon as the
     // persistent write is visible to other tabs.
     state=restored;savePending=false;validBrowserSave=true;browserWriteBlocked=false;nextBrowserBackup=Date.now()+30000;
    });
   }finally{ui.restoring=false;confirm.setAttribute("aria-busy","false");setText(applyButton,"Bruk denne lagringen");for(const b of buttons)b.disabled=false}
   Object.assign(clubUI,{week:null,season:null,archive:null,match:0,id:null,filter:"",shape:null,slot:9,profile:null,dossierId:null,reserveOpen:false});
   clubUI.request++;clubSignature="";leagueMinuteKey="";training=null;drillSession=null;
   ui.selected=null;ui.airKey="";benchPage=0;lastFrame=-Infinity;
   refreshControls();drawNow();note("Ligalagringen er åpnet.");
  }
  ui.restoreCandidate=null;$("#restore-confirm").hidden=true;return;
 }
 if(a==="save-league"){
  let bytes;
  if(remote){
   const response=await fetch("/operator/save",{headers:{"X-SFC-Operator":document.querySelector('meta[name="sfc-operator"]').content}});
   if(!response.ok)throw Error("Kunne ikke hente ligalagringen. Åpne kontrollpulten på nytt.");
   bytes=await response.blob();
  }else if(browserWriteBlocked){
   const raw=localStorage.getItem(SFC.roomKey),ref=SFCBrowserStore.pointer(raw);
   const preserved=ref?(await SFCBrowserStore.read(ref)).current?.raw:raw;
   if(!preserved)throw Error("Den opprinnelige lagringen kunne ikke leses.");
   bytes=new Blob([preserved],{type:"application/json"});
  }else bytes=new Blob([SFC.encodeState(state)],{type:"application/json"});
  const url=URL.createObjectURL(bytes),link=document.createElement("a");
  link.href=url;link.download="Stukerrt-FC-"+(ui.liveRoom?"liga":"provesending")+"-r"+state.id+"-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  return;
 }
 if(a==="bench-prev"||a==="bench-next"){benchPage+=a==="bench-prev"?-1:1;refreshBench();return}
 if(a.startsWith("analysis-")||a==="report-home"||a==="report-away"){
  if(a.startsWith("analysis-"))ui.analysisTab=a.slice(9);else ui.reportTeam=Number(a==="report-away");
  refreshAnalysis();return;
 }
 if(a==="context"){setPlacement(!$("#monitor").classList.contains("placement-view"));return}
 if(a==="reset-ask"||a==="reset-cancel"){$("#reset-confirm").hidden=a!=="reset-ask";return}
 if(a==="reset-confirm"){await direct("reset-team");$("#reset-confirm").hidden=true;note("Troppen er tømt. Spillerkortene er bevart.");return}
 if(a==="demo-half"){await direct("demo-half");$("#program").scrollIntoView({block:"start"});return}
 if(a==="vote-selected"){await tryChat("!bytt "+$("#off-player").value);return}
 if(a==="end-half"&&state.phase==="pause"){await direct("step");$("#program").scrollIntoView({block:"start"});return}

 if(remote){
  if(a.startsWith("cam-")){await direct("camera",{value:a.slice(4)});return}
 }
 if(a==="copy-source"){
  const url=sourceAddress();
  try{await navigator.clipboard.writeText(url);note("OBS-adressen er kopiert.")}
  catch{const range=document.createRange();range.selectNodeContents($("#source-note"));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);note("Bruk Ctrl+C for å kopiere adressen.")}
  return;
 }
 if(a==="wide"){setPlacement(false);ui.focus=!ui.focus;refreshControls();window.scrollTo(0,0);return}
 if(a==="desk"){ui.focus=false;ui.tab="admin";refreshControls();$("#desk").scrollIntoView({block:"start"});return}
 if(a.startsWith("tab-")){ui.tab=a.slice(4);refreshControls();return}
 if(a.startsWith("cam-")){ui.mode=a.slice(4);refreshControls();drawNow();return}
 if(a==="audio"){await toggleSound();return}
 if(a.startsWith("chat-")){await tryChat(a.slice(5));return}
 if(a==="demo-level"){const name=studioName(),id="tw:demo-"+canonical(name);if(!state.people[id])await tryChat("!signer");
 await dispatch("control",{action:"dismiss"});await dispatch("control",{action:"level",data:{id}});const p=state.people[id];if(p)message("Lokal regi",`${name} når nivå ${p.level}. ${Object.entries(p.log[0]?.gains||{}).map(([k,v])=>k+" +"+v).join(" · ")}`,true);return}
 if(a.startsWith("layout-")){await dispatch("control",{action:"layout",data:{value:a.slice(7)}});return}
 if(a.startsWith("admin-")){await dispatch("control",{action:a.slice(6)});return}
}
let activeHost="",revision=-1,connectionLabel="OBS koblet til";
function acceptPacket(packet){
 if(!packet||activeHost===packet.host&&packet.revision<=revision)return;
 if(packet.clock){
  const tick=packet.clock;
  if(packet.host!==activeHost||state.id!==tick.id||state.phase!=="spill")return;
  state.minute=tick.minute;state.stamp=tick.stamp;state.offset=0;revision=packet.revision;
  refreshMinuteControls();return;
 }
 if(!packet.state)return;
 activeHost=packet.host;revision=packet.revision;state=packet.state;ui.mode=state.camera||"tv";
 if((ui.requestedSound??false)!==!!state.sound){ui.requestedSound=!!state.sound;setAudio(ui.requestedSound).then(refreshControls)}
 ui.liveRoom=!!packet.live;document.body.classList.toggle("live-room",!!packet.live);
 if(packet.live&&ui.tab==="chat")ui.tab="admin";
 connectionLabel=packet.botStatus||"OBS koblet til";setText($("#link-state"),connectionLabel);refreshControls();lastFrame=-Infinity;
}
function connect(){
 const feed=new EventSource(outputOnly?"/events?clock=1":"/events?studio=1&clock=1&roster=summary");
 feed.onmessage=e=>{try{
  const packet=JSON.parse(e.data);
  // A new host process issues fresh operator credentials. OBS can adopt the
  // new snapshot directly. The desk reopens its authenticated session.
  if(!outputOnly&&activeHost&&packet.state&&packet.host!==activeHost){feed.close();location.reload();return}
  acceptPacket(packet);
 }catch{setText($("#link-state"),"Venter på kampdata")}};
 feed.onopen=()=>setText($("#link-state"),connectionLabel);
 feed.onerror=()=>setText($("#link-state"),"Kobler til på nytt");
}
function boot(){shell();bindClub();observePitch($("#match-canvas"));fitSceneOutput();if(outputOnly&&params.get("scene")==="1080")window.addEventListener("resize",fitSceneOutput);$("#match-analysis").addEventListener("toggle",refreshAnalysis);$("#report-select").addEventListener("change",refreshAnalysis);$("#move-choice").addEventListener("change",e=>{ui.moveKey=e.target.value;ui.moveStep=null;refreshAnalysis()});$("#rival-book").addEventListener("toggle",renderRivals);$("#rival-club").addEventListener("change",renderRivals);if(!outputOnly)new ResizeObserver(fitPlacement).observe($("#monitor"));$("#air-size").addEventListener("change",e=>{document.body.style.setProperty("--air-width",e.target.value+"px");fitPlacement()});$("#card-album").addEventListener("toggle",e=>{if(e.target.open)cardAlbum()});refreshControls();drawNow();save();if(remote){if(initialPacket)acceptPacket(initialPacket);connect()}
 document.addEventListener("click",e=>{const button=e.target.closest("[data-action]");if(button){runAction(button.dataset.action).catch(err=>note(err.message));return}
 if(e.target.id==="match-canvas"&&!outputOnly){const id=pickFromBoard(e.target,e.clientX,e.clientY);if(id!==null){ui.selected={card:actor(id,false,tvSurfaces.get(e.target)?.scene.frame.half),time:Date.now(),until:Date.now()+6500};drawNow()}}});
 $("#chat-form").addEventListener("submit",e=>{e.preventDefault();tryChat($("#message").value).catch(err=>note(err.message))});
 $("#bench-search").addEventListener("input",()=>{benchPage=0;refreshBench()});
 $("#league-file")?.addEventListener("change",async e=>{
  const file=e.target.files?.[0];e.target.value="";if(!file)return;
  ui.restoreCandidate=null;$("#restore-confirm").hidden=true;
  try{
   const candidate=SFC.decodeState(await file.text());
   ui.restoreCandidate=candidate;
   setText($("#restore-summary"),"Åpne runde "+candidate.id+" med "+candidate.squad.length+" påmeldte spillere? Den åpne prøvesendingen erstattes.");
   $("#restore-confirm").hidden=false;
  }catch{note("Filen kunne ikke åpnes som en Stukerrt FC-lagring.")}
 });
 $("#corner").addEventListener("change",e=>dispatch("control",{action:"corner",data:{value:e.target.value}}).catch(err=>note(err.message)));
 document.addEventListener("keydown",e=>{if(clubUI.page==="training"&&clubUI.drill!=="attack"&&!e.repeat&&!["INPUT","SELECT","TEXTAREA"].includes(e.target?.tagName)){const key=e.key.toLowerCase(),a=({"1":"train-dir--1","2":"train-dir-0","3":"train-dir-1","arrowleft":"train-dir--1","arrowdown":"train-dir-0","arrowright":"train-dir-1"})[key];if(a){e.preventDefault();trainingAction(a);return}}if(e.key==="Escape"){if($("#monitor").classList.contains("placement-view")){setPlacement(false);$("[data-action=context]").focus()}else if(ui.selected){ui.selected=null;ui.airKey="";drawNow()}else if(ui.focus){ui.focus=false;refreshControls()}}});
 window.addEventListener("storage",e=>{if(!remote&&e.key===SFC.roomKey&&e.newValue)withBrowserLock(async()=>{if(await readOtherTab()){refreshControls();drawNow()}}).catch(saveFailure)});
 if(startupNote&&!outputOnly)note(startupNote);
 window.addEventListener("pagehide",persistState);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)persistState()});
 frameHandle=requestAnimationFrame(animate);
}
const appRoot=document.getElementById?.("app");
setInterval(()=>{
 if(remote||startupArchive)return;
 const change=SFC.updateKind(state);if(!change)return;
 if(change==="clock"){if(appRoot)refreshMinuteControls()}
 else{save();if(appRoot)refreshControls()}
},250);
if(appRoot&&startupArchive){
 appRoot.textContent="Åpner ligaen …";
 readOtherTab(true).catch(error=>{
  browserWriteBlocked=true;startupNote="Kunne ikke åpne ligalagringen. "+(error.message||"Åpne en sikkerhetskopi i senderegien.");
 }).finally(()=>{startupArchive=false;boot()});
}else if(appRoot)boot();

