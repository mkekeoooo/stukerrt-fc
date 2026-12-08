function analysisShell(){
 return `<details id="match-analysis"><summary><b>Kampanalyse</b><span id="analysis-status"></span></summary>
 <div class="analysis-top"><div class="segments" role="group" aria-label="Kampanalyse">
 ${action("analysis-pitch","Kampbilde")}${action("analysis-moves","Sjanser")}${action("analysis-pressure","Spillemønster")}${action("analysis-players","Spillerbørs")}${action("analysis-table","Tabell")}${action("analysis-league","Toppscorere")}
 </div><select id="report-select" aria-label="Velg kamp"></select><select id="move-choice" aria-label="Velg målsjanse" hidden></select></div><div id="report-content"></div></details>`;
}
const decimal=n=>n.toLocaleString("nb-NO",{maximumFractionDigits:2,minimumFractionDigits:2});
function pitchDiagram(report){
 const shotGroup=report.chances.map(c=>{
  const [x,y]=c.spot,stroke=c.side?kits[report.opp][0]:"#ff827e",r=c.outcome==="goal"?3.05:2.1;
  const tip=c.minute+"' "+c.shooter+" · "+SFC.matchday.finishNames[c.outcome];
  return `<g><title>${esc(tip)}</title><circle cx="${2+x*.96}" cy="${2+y*.64}" r="${r}" fill="${c.outcome==="goal"?stroke:"#172b23"}" stroke="${stroke}" stroke-width=".92"/>${c.outcome==="goal"?`<circle cx="${2+x*.96}" cy="${2+y*.64}" r=".8" fill="#19231a"/>`:""}</g>`;
 }).join("");
 return `<figure class="shot-map"><svg viewBox="0 0 100 68" role="img" aria-label="Skuddposisjoner. Stukerrt angriper mot høyre."><rect x="2" y="2" width="96" height="64"/><path d="M50 2v64M2 14h15v40H2M98 14H83v40h15M2 24h5v20H2M98 24h-5v20h5"/><circle cx="50" cy="34" r="8.5"/>${shotGroup}</svg><figcaption><span>SFC →</span><span>Fylt sirkel = mål</span><span>← ${esc(SFC.clubs[report.opp][1])}</span></figcaption></figure>`;
}
function statLine(title,home,away,awayKit){
 const total=Number(home)+Number(away);
 return `<div class="match-stat"><div><b>${home}</b><span>${title}</span><b>${away}</b></div><i style="--home:${total?100*home/total:50}%;--away:${awayKit}"></i></div>`;
}
function keeperReport(r){
 if(!r.keeperWork)return "";
 const names=r.keeperWork.map((work,side)=>{
  const keepers=r.players.filter(p=>p.club===(side?r.opp:r.homeClub)&&p.slot===0);
  const names=keepers.map(p=>esc(p.name)).join(" / ")||"–",saves=keepers.reduce((n,p)=>n+p.saves,0);
  return `<tr><th><small>${esc(SFC.clubs[side?r.opp:r.homeClub][1])}</small> ${names}</th><td>${saves}</td><td>${work.claims}</td><td>${work.sweeps}</td><td>${work.rolls+work.throws}</td></tr>`;
 }).join("");
 return `<div class="report-scroll keeper-report"><table><caption>Keeperduellen</caption><thead><tr><th>Keeper</th><th>Redninger</th><th>Grep på innlegg</th><th>Utrusninger</th><th>Utkast / trill</th></tr></thead><tbody>${names}</tbody></table></div>`;
}
function pitchReport(r){
 const [a,b]=r.totals,held=a.seconds+b.seconds,pct=held?Math.round(a.seconds*100/held):0,ink=kits[r.opp][0];
 const events=r.chances.slice().reverse().map(c=>{
  const club=SFC.clubs[c.side?r.opp:0][1],name=SFC.matchday.finishNames[c.outcome];
  const description=c.outcome==="goal"&&c.provider?"Målgivende · "+c.provider:c.outcome==="save"?"Keeper · "+c.keeper:c.outcome==="block"?"Blokkert av "+c.marker:SFC.matchday.patternNames[c.pattern];
  return `<li><strong>${c.minute}′</strong><span class="report-team" style="--club:${c.side?ink:"#dc6369"}">${club}</span><div><b>${esc(c.shooter)} · ${name}</b><small>${esc(description)}</small></div></li>`;
 }).join("");
 return `<div class="match-analysis-grid">${pitchDiagram(r)}<div class="match-metrics">${statLine("Skudd",a.shots,b.shots,ink)}${statLine("På mål",a.onTarget,b.onTarget,ink)}
 ${r.hasTracking?statLine("Ballbesittelse (%)",pct,held?100-pct:0,ink)+statLine("Pasninger fremme",a.passes,b.passes,ink):""}
 <div class="expected-goals"><b>${decimal(a.xg)}</b><abbr title="Summen av kampmotorens målsannsynlighet for hvert skudd">Forventede mål (xG)</abbr><b>${decimal(b.xg)}</b></div></div></div>
 ${keeperReport(r)}${events?`<ol class="chance-log">${events}</ol>`:'<p class="analysis-empty">Skuddene vises her fra første avslutning.</p>'}`;
}
function moveReport(r,choice){
 const chance=r.chances.find(c=>c.key===choice);
 if(!chance)return '<p class="analysis-empty">Den første målsjansen vises når avslutningen er ferdig.</p>';
 const club=SFC.clubs[chance.side?r.opp:0],result=SFC.matchday.finishNames[chance.outcome];
 const header=`<header class="move-heading"><div><span>${esc(club[0])} · ${chance.minute}′</span><h2>${esc(chance.shooter)} · ${result}</h2></div><strong>${decimal(chance.probability)} <small>xG</small></strong></header>`;
 if(!chance.move?.length)return header+'<p class="analysis-empty">Denne lagringen har skudddata. Pasningsforløpet registreres i nye kamper.</p>';
 const active=Number.isInteger(ui.moveStep)&&ui.moveStep<chance.move.length?ui.moveStep:chance.move.length-1;
 const verbs={pass:"Pasning",carry:"Føring",shot:"Skudd"};
 const delivery={roll:"Pasning langs bakken",drive:"Hard pasning",loft:"Løftet pasning"};
 const setPlay={over:"Over muren",around:"Rundt muren",wall:"I muren"};
 const x=p=>4+p[0]*1.12,y=p=>4+p[1]*.70;
 const movement={post:"løp mot stolpen",cutback:"tilbyr støtte bakover",spread:"blokkerer på nært hold",dive:"kaster seg etter skuddet",parry:"slår skuddet ut",catch:"holder skuddet"};
 const paths=chance.move.map((step,i)=>{
  const x1=x(step.from),y1=y(step.from),x2=x(step.to),y2=y(step.to);
  const title=(delivery[step.passPath]||setPlay[step.freeKickRoute]||verbs[step.kind])+" · "+step.player+(step.receiver?" → "+step.receiver:"");
  const runs=(step.runs||[]).map(run=>`<g class="support-run"><title>${esc(run.who)} · ${movement[run.role]}</title><path d="M${x(run.from)} ${y(run.from)}L${x(run.to)} ${y(run.to)}"/><circle cx="${x(run.to)}" cy="${y(run.to)}" r="1.2"/></g>`).join("");
  return `<g data-move-line="${i}" class="move-line ${step.kind}${i===active?" is-active":""}"><title>${esc(title)}</title>${runs}
   <path d="M${x1} ${y1}L${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="1.55"/><circle class="move-end" cx="${x2}" cy="${y2}" r="${step.kind==="shot"?2.45:1.55}"/></g>`;
 }).join("");
 const labels=chance.move.map((step,i)=>`<li><button type="button" data-action="move-step-${i}" aria-pressed="${i===active}"><span>${i+1}</span><div><b>${esc(step.player)}${step.receiver?" → "+esc(step.receiver):""}</b><small>${step.kind==="shot"?(setPlay[step.freeKickRoute]||esc(SFC.matchday.patternNames[chance.pattern]))+" · "+result:step.kind==="carry"?verbs.carry:step.type==="innlegg"?"Innlegg":delivery[step.passPath]||verbs.pass}</small></div></button></li>`).join("");
 return header+`<div class="move-layout"><figure class="move-pitch"><svg viewBox="0 0 121 79" role="img" aria-label="Angrepet fram mot avslutningen. ${esc(club[0])} angriper mot høyre.">
  <rect x="4" y="4" width="112" height="70" rx=".8"/><path class="field-mark" d="M60 4v70M4 18h17v42H4M116 18H99v42h17M4 29h6v19H4M116 29h-6v19h6"/><circle class="field-mark" cx="60" cy="39" r="9.5"/>${paths}</svg>
  <figcaption><span>${esc(club[1])} angriper →</span>${chance.move.map((step,i)=>`<span data-move-note="${i}"${i===active?"":" hidden"}>${(step.runs||[]).map(r=>esc(r.who)+" · "+movement[r.role]).join("<br>")}</span>`).join("")}</figcaption></figure><ol class="move-steps">${labels}</ol></div>${chance.rebound?`<p class="rebound-result"><b>Retur vunnet</b> ${esc(chance.rebound.winner)} (${esc(SFC.clubs[chance.rebound.club][1])}) kom først, foran ${esc(chance.rebound.challenger)}.</p>`:""}`;
}
function chooseMoveStep(index){
 const panel=$("#report-content"),button=panel.querySelector('[data-action="move-step-'+index+'"]');
 if(!button)return;
 ui.moveStep=index;
 for(const b of panel.querySelectorAll('[data-action^="move-step-"]'))b.setAttribute("aria-pressed",String(b===button));
 for(const note of panel.querySelectorAll("[data-move-note]"))note.hidden=Number(note.dataset.moveNote)!==index;
 for(const line of panel.querySelectorAll("[data-move-line]"))line.classList.toggle("is-active",Number(line.dataset.moveLine)===index);
}
function playerReport(r){
 const star=r.players.find(p=>p.id===r.star),side=ui.reportTeam||0;
 const players=r.players.filter(p=>p.club===(side?r.opp:0)).sort((a,b)=>a.slot-b.slot||b.minutes-a.minutes);
 return `${star&&r.minute===90?`<div class="player-award"><span>Kampens spiller</span><b>${esc(star.name)}</b><strong>${star.matchRating.toFixed(1)}</strong></div>`:""}
 <div class="report-teams">${action("report-home","Stukerrt FC","chip")}${action("report-away",esc(SFC.clubs[r.opp][0]),"chip")}</div>
 <div class="report-scroll"><table><thead><tr><th>Spiller</th><th>Min.</th><th>Mål</th><th>Assist</th><th>Brudd</th><th>Redn.</th><th>Børs</th></tr></thead><tbody>${players.map(p=>`<tr><th><small>#${p.num}</small> ${esc(p.name)}</th><td>${p.minutes}</td><td>${p.goals||"–"}</td><td>${p.assists||"–"}</td><td>${p.interceptions||"–"}</td><td>${p.saves||"–"}</td><td><b>${p.matchRating.toLocaleString("nb-NO",{minimumFractionDigits:1})}</b></td></tr>`).join("")}</tbody></table></div>`;
}
function fieldPressure(r){
 if(!r?.tracking)return '<p class="analysis-empty">Denne kampen har ingen registrert posisjonshistorikk.</p>';
 const side=ui.reportTeam||0,club=side?r.opp:0,ink=kits[r.opp][0],t=r.tracking.teams[side];
 const maximum=Math.max(1,...r.tracking.windows.flat()),width=15;
 const columns=r.tracking.windows.map(([a,b],i)=>{
  const y=40-a*32/maximum,h=b*32/maximum,x=7+i*width;
  return `<g><title>${i*5}–${(i+1)*5} min · SFC ${smallNum(a)} s · ${clubCode(r.opp)} ${smallNum(b)} s i siste tredel av den viste kampen</title><rect x="${x}" y="${y}" width="10" height="${40-y}" fill="#f57b78"/><rect x="${x}" y="41" width="10" height="${h}" fill="${ink}"/></g>`;
 }).join("");
 const goals=r.chances.filter(c=>c.outcome==="goal").map(c=>`<circle cx="${7+c.minute/90*263}" cy="${c.side?76:5}" r="2" fill="${c.side?ink:"#f57b78"}"><title>${c.minute}′ · ${esc(c.shooter)}</title></circle>`).join("");
 const pct=(n,total)=>total?Math.round(n*100/total):0;
 const links=t.links.slice(0,5).map(l=>`<li><span>${esc(l.fromName)} <b>→</b> ${esc(l.toName)}</span><strong>${l.count}</strong></li>`).join("");
 return `<section class="pressure-report"><div class="club-card-head"><h2>Tid i siste tredel</h2><span>${r.minute}′</span></div>
 <div class="pressure-legend"><i></i>SFC <i style="background:${ink}"></i>${clubCode(r.opp)} <span>● Mål</span></div>
 <svg viewBox="0 0 280 82" role="img" aria-label="Tid i angrepstredelen per fem kampminutter. Stukerrt vises over midtlinjen."><path d="M4 40.5H276M141 4V78" stroke="#71836c" stroke-width=".7" stroke-dasharray="2 2"/>${columns}${goals}</svg><div class="pressure-axis"><span>0′</span><span>45′</span><span>90′</span></div>
 <div class="report-teams">${action("report-home","Stukerrt FC","chip")}${action("report-away",esc(clubName(r.opp)),"chip")}</div>
 <div class="pattern-grid"><div><h3>Angrepsside · ${clubCode(club)}</h3>
 ${["Venstre","Midten","Høyre"].map((k,i)=>`<div class="attribute"><span>${k}</span><i><b style="width:${pct(t.channels[i],t.finalThird)}%"></b></i><strong>${pct(t.channels[i],t.finalThird)}%</strong></div>`).join("")}
 <p>${t.entries} innganger i siste tredel · ${t.regains} raske gjenvinninger · ${t.takeOnsWon}/${t.takeOns} vellykkede dribleforsøk</p></div>
 <div><h3>Pasninger mellom spillere</h3>${links?'<ol class="link-list">'+links+'</ol>':'<p>Ingen fullførte pasninger ennå.</p>'}</div></div></section>`;
}
function scoringTable(){
 const scorers=state.scorers||SFC.matchReport.leaders(state.careers,"goals",12);
 if(!scorers.length)return '<p class="analysis-empty">Toppscorerne vises etter første ferdigspilte ligarunde med mål.</p>';
 return `<div class="report-scroll"><table><thead><tr><th>Spiller (karriere)</th><th>Lag</th><th>Mål</th><th>Assist</th><th>Kamper</th></tr></thead><tbody>${scorers.map((p,i)=>`<tr><th><small>${i+1}.</small> ${esc(p.name)}</th><td>${SFC.clubs[p.club][1]}</td><td><b>${p.goals}</b></td><td>${p.assists}</td><td>${p.games}</td></tr>`).join("")}</tbody></table></div>`;
}
function fullTable(){
 const rows=SFC.currentTable(state),modern=state.baseline==="ny";
 return `<div class="report-scroll"><table><thead><tr><th>Lag</th><th>K</th><th>V</th><th>U</th><th>T</th>${modern?"<th>+/−</th>":""}<th>Poeng</th><th>Form</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.id===0?"own-club":""}"><th><small>${i+1}.</small> ${esc(r.name)}</th><td>${r.k}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>${modern?`<td>${r.gd>0?"+":""}${r.gd}</td>`:""}<td><b>${r.p}</b></td><td class="recent-form">${r.form.map(out=>`<span data-result="${out}">${out}</span>`).join("")||"–"}</td></tr>`).join("")}</tbody></table></div>`;
}
function refreshAnalysis(){
 const box=$("#match-analysis");if(!box||outputOnly)return;
 setText($("#analysis-status"),state.phase==="førkamp"?"Før avspark":"R"+state.id+" · "+(state.phase==="slutt"?"Slutt":state.minute+"′"));
 if(!box.open)return;
 const tab=ui.analysisTab||"pitch",selector=$("#report-select"),last=state.lastReport;
 const prior=last&&last.fixture!==state.id;
 const options='<option value="current">Denne kampen · R'+state.id+'</option>'+(prior?'<option value="last">Forrige kamp · R'+last.fixture+'</option>':"");
 if(selector.dataset.options!==options){selector.dataset.options=options;selector.innerHTML=options}
 const leagueTab=tab==="league"||tab==="table";selector.hidden=leagueTab||!prior;
 let report=selector.value==="last"||state.phase==="slutt"&&last?.fixture===state.id?last:null;
 if(!leagueTab&&!report&&state.matchEdition===2)report=SFC.currentReport(state,model());
 for(const b of box.querySelectorAll('[data-action^="analysis-"]'))b.setAttribute("aria-pressed",String(b.dataset.action==="analysis-"+tab));
 const choice=$("#move-choice"),moves=tab==="moves"&&report?report.chances:[];
 choice.hidden=!moves.length;
 if(moves.length){
  const options=moves.slice().reverse().map(c=>`<option value="${esc(c.key)}">${c.minute}′ · ${esc(c.shooter)} · ${SFC.matchday.finishNames[c.outcome]}</option>`).join("");
  if(choice.dataset.options!==options){choice.innerHTML=options;choice.dataset.options=options}
  const picked=moves.find(c=>c.key===ui.moveKey)||moves.at(-1);
  if(choice.dataset.picked!==picked.key){ui.moveStep=null;choice.dataset.picked=picked.key}
  choice.value=picked.key;
 }
 const el=$("#report-content"),sig=[tab,report?.fixture,report?.minute,report?.star,ui.reportTeam,SFC.roundCount(state),state.phase,report?.chances.length,state.substitution?.inId,tab==="moves"?choice.value:""].join("/");
 if(el.dataset.report===sig)return;el.dataset.report=sig;
 if(tab==="league"){el.innerHTML=scoringTable();return}
 if(tab==="table"){el.innerHTML=fullTable();return}
 if(!report){el.innerHTML='<p class="analysis-empty">Kampanalysen starter ved neste avspark.</p>';return}
 const away=report.venueSide===1,codes=away?[SFC.clubs[report.opp][1],"SFC"]:["SFC",SFC.clubs[report.opp][1]];
 const score=(away?[report.score[1],report.score[0]]:report.score).join(" – "),status=report.minute===90?"Slutt":report.minute+"′";
 el.innerHTML=`<header class="report-score"><b>${esc(codes[0])}</b><strong>${score}</strong><b>${esc(codes[1])}</b><span>${status} · R${report.fixture}</span></header>`+(tab==="moves"?moveReport(report,choice.value):tab==="players"?playerReport(report):tab==="pressure"?fieldPressure(report):pitchReport(report));
 for(const b of el.querySelectorAll('[data-action^="report-"]'))b.setAttribute("aria-pressed",String(b.dataset.action===(ui.reportTeam?"report-away":"report-home")));
}
