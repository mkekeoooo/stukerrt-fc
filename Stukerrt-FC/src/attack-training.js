"use strict";
let drillSession=null,drillLastFrame=0,drillAccumulator=0,drillSavedAt=0,drillLastHud="";
const drillKey="stukerrt-tre-mot-to-1",drillKeys=new Set(),drillOutcomes={goal:"Mål!",save:"Keeper redder",wide:"Utenfor",post:"Stolpetreff",tackle:"Taklet",block:"Skuddet blokkeres",intercept:"Pasningen brytes",loose:"Pasningen går fra mottakeren",time:"Tiden er ute"};
function trainingSelector(){
 return `<div class="club-segment" aria-label="Velg treningsøvelse">${clubButton("practice-penalties","Straffeduell",clubUI.drill!=="attack")}${clubButton("practice-attack","Tre mot to",clubUI.drill==="attack")}</div>`;
}
function prepareDrill(fresh=false){
 if(drillSession&&!fresh)return drillSession;
 const {opp,keepers}=trainingTeams(),rival=SFC.rivalSquad(opp,state.rivalRound??SFC.roundCount(state));
 const xi=SFC.lineup(state),teams={attack:[xi[8],xi[9],xi[10]],defence:[rival[2],rival[3]],keeper:keepers[1]};
 const room=[opp,...teams.attack,...teams.defence,teams.keeper].map(v=>typeof v==="number"?v:v.id).join("/");
 let old;
 try{old=JSON.parse(sessionStorage.getItem(drillKey))}catch{}
 if(!fresh&&old?.room===room&&old.game?.attack?.length===3&&old.game?.defence?.length===2&&Array.isArray(old.results)&&old.results.length<=5){
  drillSession=old;
 }else{
  const seed=SFC.hash(room+"/"+Date.now()+"/"+(++trainingSequence));
  drillSession={room,opp,seed,teams,results:[],best:old?.best||0,target:0,game:SFCAttackDrill.create(teams,seed)};
 }
 drillLastFrame=0;drillAccumulator=0;drillLastHud="";return drillSession;
}
function saveDrill(){if(drillSession)try{sessionStorage.setItem(drillKey,JSON.stringify(drillSession))}catch{}}
function drillPassOptions(s){return [0,1,2].filter(i=>i!==s.owner)}
function drillHud(d){
 const s=d.game,p=s.attack[s.owner],ended=s.phase==="done",last=d.results.length===5&&ended;
 const choices=drillPassOptions(s);
 const score=d.results.filter(r=>r.reason==="goal").length;
 return `<div class="club-card-head"><h2>${last?"Fem angrep spilt":ended?esc(drillOutcomes[s.result]):s.phase==="ready"?"Angrep "+(d.results.length+1):esc(p.name)}</h2><strong>${last?score+" / 5":s.phase==="play"?"#"+p.num:""}</strong></div>
 ${s.phase==="ready"||ended?`<p>${ended?(last?score+" mål på fem angrep. Beste serie: "+d.best+" mål.":esc(p.name)+" · "+s.passes+" fullførte pasninger · "+Math.ceil(s.time)+" sek."):esc(d.teams.attack.map(p=>p.name).join(" · "))}</p><button class="club-primary" type="button" data-action="${s.phase==="ready"?"drill-start":last?"drill-new":"drill-next"}">${s.phase==="ready"?"Start angrep":last?"Spill ny serie":"Neste angrep"} →</button>`:
 `<div class="drill-passes">${choices.map((slot,i)=>`<button type="button" data-action="drill-pass-${slot}" ${s.flight?"disabled":""}><kbd>${i+1}</kbd> Spill #${s.attack[slot].num} · ${esc(s.attack[slot].name)}</button>`).join("")}</div><div class="drill-shots"><span>Sikt</span>${[-1,0,1].map((n,i)=>clubButton("drill-target-"+n,["Bakre","Midten","Fremre"][i],d.target===n)).join("")}</div><button class="club-primary" type="button" data-action="drill-shoot" ${s.flight?"disabled":""}>Skyt <kbd>F</kbd></button>`}
 <p class="drill-help">Klikk i gresset for å løpe, på en medspiller for å passe eller i målet for å skyte. På tastatur bruker du WASD eller piltastene, 1 og 2 for pasning og F for skudd.</p>`;
}
function drillContent(){
 const d=prepareDrill(),score=d.results.filter(r=>r.reason==="goal").length;
 return clubHeader("Stukerrt Stadion · Trening","Tre mot to",trainingSelector())+
 `<div class="duel-layout"><section class="duel-field"><div class="duel-score drill-score"><b>SFC · ${esc(clubCode(d.opp))}</b><strong>${score} / 5</strong><span>Angrep ${Math.min(5,d.game.attempt+1)}</span></div>
 <canvas id="drill-canvas" width="760" height="470" tabindex="0" aria-label="Tre angripere mot to forsvarere og keeper. Stukerrt angriper mot høyre."></canvas><div class="duel-caption"><span id="drill-clock"></span><b id="drill-live"></b></div></section>
 <section id="drill-controls" class="club-card duel-controls" aria-live="polite">${drillHud(d)}</section></div>`;
}
function drillAction(a){
 let d=prepareDrill(),s=d.game;
 if(a==="drill-new"){d=prepareDrill(true);s=d.game}
 else if(a==="drill-next"&&s.phase==="done"&&d.results.length<5){d.game=SFCAttackDrill.create(d.teams,d.seed,d.results.length);s=d.game}
 else if(a==="drill-start"){SFCAttackDrill.start(s);drillLastFrame=0}
 else if(a.startsWith("drill-pass-"))SFCAttackDrill.pass(s,Number(a.slice(11)));
 else if(a.startsWith("drill-target-"))d.target=Math.max(-1,Math.min(1,Number(a.slice(13))));
 else if(a==="drill-shoot")SFCAttackDrill.shoot(s,SFCAttackDrill.center+d.target*2.85);
 saveDrill();drillLastHud="";refreshClub(true);
 if(s.phase==="play")$("#drill-canvas")?.focus({preventScroll:true});
}
const drillField={x:22,y:16,w:704,h:433};
function drillPoint(x,y){return [drillField.x+x*drillField.w/56,drillField.y+y*drillField.h/50]}
function drillPerson(g,p,opponentId,away,keeper,active){
 const [x,y]=drillPoint(p.x,p.y),kit=kits[opponentId]||kits[4],base=keeper?"#4a91b2":away?kit[0]:"#bd3546",bright=keeper?"#a1cfdf":away?kit[1]:"#f7777c";
 if(active){g.strokeStyle="#f1f0a3";g.lineWidth=2;g.beginPath();g.ellipse(x,y+1,13,5.4,0,0,2*Math.PI);g.stroke()}
 ellipse(g,x+1,y+1,7,2.4,"#18312788");g.save();g.translate(x,y);
 const walk=Math.sin((p.x+p.y)*2.1)*Math.min(2,Math.hypot(p.vx,p.vy)*.45);
 strokePath(g,[[-2,-8],[-2-walk,0]],"#1b2829",3.3);strokePath(g,[[2,-8],[2+walk,0]],"#1b2829",3.3);
 const look=playerLook(p.id,p.appearance);strokePath(g,[[-4,-13],[-6,-8]],look.shades[0],2.2);strokePath(g,[[4,-13],[6,-8]],look.shades[0],2.2);
 paintShirt(g,p.num,look,base,bright,away,keeper,away?-1:1,false);g.restore();
 if(!away){const label=p.name.length>15?p.name.slice(0,14)+"…":p.name;g.font="bold 11px Arial";g.textAlign="center";const w=g.measureText(label).width+8,tx=clamp(x,w/2+2,758-w/2);g.fillStyle=active?"#293626ed":"#172b2ac9";g.fillRect(tx-w/2,y+5,w,14);g.fillStyle=active?"#f7f5b5":"#e7e8d7";g.fillText(label,tx,y+16)}
}
function drillLandscape(g){
 g.fillStyle="#233b32";g.fillRect(0,0,760,470);const {x,y,w,h}=drillField;
 for(let i=0;i<8;i++){g.fillStyle=i%2?"#44744d":"#497b50";g.fillRect(x+i*w/8,y,w/8,h)}
 const line=(pts,close=false)=>strokePath(g,pts.map(([px,py])=>drillPoint(px,py)),"#d1dec0bb",1.5,close);
 line([[0,0],[56,0],[56,50],[0,50]],true);line([[56,4.84],[39.5,4.84],[39.5,45.16],[56,45.16]]);
 line([[56,15.84],[50.5,15.84],[50.5,34.16],[56,34.16]]);const spot=drillPoint(45,25);ellipse(g,...spot,2,1.5,"#e7edcc");
 const arc=[];for(let i=0;i<=30;i++){const a=2.22+i*1.84/30;arc.push([45+9.15*Math.cos(a),25+9.15*Math.sin(a)])}line(arc);
 const [gx,gy]=drillPoint(56,25-goalWidth/2),[,gb]=drillPoint(56,25+goalWidth/2);
 const depth=goalDepth*w/56,back=gx+depth;
 pathFill(g,[[gx,gy],[back,gy+1],[back,gb+3],[gx,gb+2]],"#152b2570");
 g.fillStyle="#bbd0c221";g.fillRect(gx,gy,depth,gb-gy);
 for(let j=1;j<5;j++)strokePath(g,[[gx+j*depth/5,gy],[gx+j*depth/5,gb]],"#cdd8cd76",.8);
 for(let j=1;j<10;j++)strokePath(g,[[gx,gy+j*(gb-gy)/10],[back,gy+j*(gb-gy)/10]],"#d2ddd28a",.8);
 goalTube(g,[[gx,gy],[back,gy],[back,gb],[gx,gb]],1.65,false);
 for(const yPost of [gy,gb]){ellipse(g,gx,yPost,3,3,"#253b34");ellipse(g,gx-.3,yPost-.4,2.2,2.2,"#fff9e2")}
}
function drawDrill(now){
 const d=drillSession,c=$("#drill-canvas");if(!d||!c)return;
 const s=d.game,dt=drillLastFrame?Math.min(.10,(now-drillLastFrame)/1000):0;drillLastFrame=now;
 if(s.phase==="play"){
  const dirX=Number(drillKeys.has("d")||drillKeys.has("arrowright"))-Number(drillKeys.has("a")||drillKeys.has("arrowleft"));
  const dirY=Number(drillKeys.has("s")||drillKeys.has("arrowdown"))-Number(drillKeys.has("w")||drillKeys.has("arrowup"));
  if(dirX||dirY){const p=s.attack[s.owner];SFCAttackDrill.movement(s,p.x+dirX*5,p.y+dirY*5)}
  drillAccumulator+=dt;
  while(drillAccumulator>=SFCAttackDrill.step){SFCAttackDrill.tick(s);drillAccumulator-=SFCAttackDrill.step}
  if(s.phase==="done"){
   d.results.push({reason:s.result,passes:s.passes,time:s.time});
   if(d.results.length===5)d.best=Math.max(d.best,d.results.filter(r=>r.reason==="goal").length);
   if(ui.sound&&audioCtx?.state==="running"&&["goal","save","post"].includes(s.result))soundBurst(s.result);
   saveDrill();refreshClub(true);return;
  }
  if(now-drillSavedAt>2000){saveDrill();drillSavedAt=now}
 }
 const sig=[s.phase,s.owner,s.flight?.mode,d.target,d.results.length].join("/");
 if(sig!==drillLastHud){setHTML($("#drill-controls"),drillHud(d));drillLastHud=sig}
 setText($("#drill-clock"),Math.max(0,Math.ceil(SFCAttackDrill.limit-s.time))+" sek");
 setText($("#drill-live"),s.result?drillOutcomes[s.result]:s.flight?.mode==="shot"?"Avslutning":s.phase==="ready"?"Tre mot to":s.attack[s.owner].name+" · "+s.passes+" pasninger");
 const g=c.getContext("2d");drillLandscape(g);
 if(s.aim&&s.phase==="play"&&!s.flight){const [x,y]=drillPoint(s.aim.x,s.aim.y);g.strokeStyle="#eced94a8";g.beginPath();g.ellipse(x,y,5,3.8,0,0,Math.PI*2);g.stroke()}
 if(s.trail.length>1&&!motionPreference?.matches)strokePath(g,s.trail.map(p=>drillPoint(p.x,p.y)),"#e1ead490",1.3);
 const figures=[...s.attack.map((p,i)=>[p,false,false,i===s.owner&&!s.flight]),...s.defence.map(p=>[p,true,false,false]),[s.keeper,true,true,false]];
 for(const [p,away,keeper,active] of figures.sort((a,b)=>a[0].y-b[0].y))drillPerson(g,p,d.opp,away,keeper,active);
 const [bx,by]=drillPoint(s.ball.x,s.ball.y);ellipse(g,bx+1,by+1,3.9,1.9,"#1d3828");ellipse(g,bx,by-1.6,3.45,3.45,"#faf2d8");ellipse(g,bx-.55,by-1.9,1.25,1.17,"#293631");
}
function bindDrill(){
 const active=()=>clubUI.page==="training"&&clubUI.drill==="attack"&&drillSession;
 const reset=()=>{drillKeys.clear();drillLastFrame=0;drillAccumulator=0;if(active())saveDrill()};
 window.addEventListener("blur",reset);document.addEventListener("visibilitychange",reset);window.addEventListener("pagehide",reset);
 document.addEventListener("pointerdown",e=>{
  if(!active()||e.target.id!=="drill-canvas"||drillSession.game.phase!=="play")return;
  const r=e.target.getBoundingClientRect(),px=(e.clientX-r.left)*760/r.width,py=(e.clientY-r.top)*470/r.height;
  const s=drillSession.game,x=(px-drillField.x)*56/drillField.w,y=(py-drillField.y)*50/drillField.h;
  if(x>=55&&Math.abs(y-25)<5){SFCAttackDrill.shoot(s,y);return}
  const match=drillPassOptions(s).find(i=>{const [cx,cy]=drillPoint(s.attack[i].x,s.attack[i].y);return Math.hypot(px-cx,py-(cy-7))<20});
  if(match!==undefined)SFCAttackDrill.pass(s,match);else SFCAttackDrill.movement(s,x,y);
 });
 document.addEventListener("keydown",e=>{
  if(!active()||e.ctrlKey||e.altKey||e.metaKey||["INPUT","SELECT","TEXTAREA"].includes(e.target?.tagName)||drillSession.game.phase!=="play")return;
  const key=e.key.toLowerCase(),s=drillSession.game;
  if(["a","s","d","w","arrowleft","arrowright","arrowup","arrowdown"].includes(key)){e.preventDefault();drillKeys.add(key);return}
  if(!e.repeat&&["1","2","f"].includes(key)){e.preventDefault();if(key==="f")drillAction("drill-shoot");else drillAction("drill-pass-"+drillPassOptions(s)[Number(key)-1])}
 });
 document.addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(drillKeys.delete(k)&&active()&&!drillKeys.size)drillSession.game.aim=null});
}
