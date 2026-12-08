"use strict";
let training=null,trainingBackground=null,trainingSequence=0;
const trainingKey="stukerrt-traff-1";
const directions=["Venstre","Midten","Høyre"];
const trainingResults={goal:"Mål!",save:"Redning!",wide:"Utenfor",post:"Stolpetreff"};
function trainingTeams(){
 const opp=opponent(false),home=SFC.lineup(state),away=SFC.rivalSquad(opp,state.rivalRound??SFC.roundCount(state));
 return {opp,order:[SFC.matchday.duelSquad(home,state.nextPenaltyTaker||state.penaltyTaker),SFC.matchday.duelSquad(away)],keepers:[home[0],away[0]]};
}
function readyTraining(fresh=false){
 if(training&&!fresh)return training;
 const teams=trainingTeams(),room=String(state.id)+"/"+teams.opp+"/"+teams.order[0].map(p=>p.id).join("|");
 let saved=null;
 if(!fresh)try{const data=JSON.parse(sessionStorage.getItem(trainingKey));if(data?.room===room&&Array.isArray(data.kicks)&&data.kicks.length<=160&&data.kicks.every(k=>k&&(k.side===0||k.side===1)&&Object.hasOwn(trainingResults,k.result)))saved=data}catch{}
 training={...teams,room,seed:saved?.seed??SFC.hash(room+"/"+Date.now()+"/"+(++trainingSequence)),kicks:saved?.kicks||[],direction:0,high:false,stage:"aim",anchor:performance.now(),shotAt:0,lastPaint:0};
 if(training.kicks.length)training.stage="result";
 return training;
}
function storeTraining(){
 try{sessionStorage.setItem(trainingKey,JSON.stringify({room:training.room,seed:training.seed,kicks:training.kicks}))}catch{}
}
function timingAt(t,now){
 if(motionPreference?.matches)return .72;
 const cycle=Math.max(0,now-t.anchor)/1250;
 return 1-Math.abs(2*(cycle%1)-1);
}
function markers(kicks,side){
 const own=kicks.filter(k=>k.side===side),from=Math.max(0,own.length-5),recent=own.slice(from);
 return Array.from({length:Math.max(5,recent.length)},(_,i)=>{
  const k=recent[i],result=k?k.result==="goal"?"scored":"missed":"empty";
  return `<i class="${result}" aria-label="Straffe ${from+i+1}: ${k?trainingResults[k.result]:"Ikke tatt"}">${k?k.result==="goal"?"●":"×":"·"}</i>`;
 }).join("");
}
function trainingContent(){
 if(clubUI.drill==="attack")return drillContent();
 const t=readyTraining(),s=SFC.matchday.duelStatus(t.kicks),last=t.kicks.at(-1),result=t.stage==="result";
 const shown=t.stage==="shot"?t.kicks.slice(0,-1):t.kicks,score=t.stage==="shot"?SFC.matchday.duelStatus(shown).score:s.score;
 const side=t.stage==="aim"?s.side:last?.side??0,op=t.opp,player=result||t.stage==="shot"?t.order[side][(s.taken[side]-1)%11]:t.order[side][s.taken[side]%11];
 const keeper=t.keepers[1-side],turn=side?"Du står i mål":"Du tar straffen";
 const label=s.decided&&result?(s.winner===0?"Stukerrt vinner!":clubName(op)+" vinner!"):result?trainingResults[last.result]:turn;
 const choices=directions.map((d,i)=>clubButton("train-dir-"+(i-1),d,t.direction===i-1)).join("");
 const note=side?"Velg side som keeper. Trykk når markøren er i det lyse feltet.":"Velg hjørne og høyde. Trykk når markøren er i det lyse feltet.";
 const after=last?(last.side===0?last.shooter:last.keeper)+" · "+(last.side===0?"Avslutning":"Keeper"):"";
 return clubHeader("Stukerrt Stadion · Trening","Straffeduell",trainingSelector())+
 `<div class="duel-layout"><section class="duel-field"><div class="duel-score"><div><b>SFC</b><span>${markers(shown,0)}</span></div><strong>${score.join(" – ")}</strong><div><b>${clubCode(op)}</b><span>${markers(shown,1)}</span></div></div>
 <canvas id="duel-canvas" width="640" height="340" aria-label="Straffeskytter og keeper på Stukerrt Stadion"></canvas><div class="duel-caption"><span>${(result||t.stage==="shot"?last?.round:s.round)>5?"Ekstraomgang":"Straffe"} ${result||t.stage==="shot"?last?.round:s.round}</span><b>${esc(label)}</b></div></section>
 <section class="club-card duel-controls"><div aria-live="polite"><p class="duel-eyebrow">${s.decided&&result?"Sluttresultat":result?"Etter skuddet":turn}</p><h2>${esc(result?label:side?keeper.name:player.name)}</h2></div>
 ${result?`<p>${esc(after)}${s.decided?" · "+s.score.join("–"):""}</p><button class="club-primary" data-action="${s.decided?"train-new":"train-next"}" type="button">${s.decided?"Spill ny duell":"Neste straffe"} →</button>`:`<p>${esc(side?"Mot "+player.name+" · Skudd "+player.attrs.Skudd:"Mot "+keeper.name+" · Refleks "+keeper.attrs.Refleks)}</p>
 <fieldset ${t.stage!=="aim"?"disabled":""}><legend>${side?"Kast deg mot":"Sikt mot"}</legend><div class="duel-choices">${choices}</div>
 ${side?"":'<div class="duel-height">'+clubButton("train-low","Lavt",!t.high)+clubButton("train-high","Høyt",t.high)+'</div>'}
 <div class="duel-meter" aria-hidden="true"><i></i><b id="duel-needle"></b></div><button class="club-primary" type="button" data-action="train-strike">${side?"Kast deg":"Skyt"}</button></fieldset><small>${motionPreference?.matches?"Tidsmåleren er tilpasset redusert bevegelse.":note}</small>`}
 </section></div>`;
}
function trainingAction(a){
 const t=readyTraining();
 if(a==="train-new"){readyTraining(true);storeTraining()}
 else if(a==="train-next"&&t.stage==="result"&&!SFC.matchday.duelStatus(t.kicks).decided){t.stage="aim";t.direction=0;t.high=false;t.anchor=performance.now()}
 else if(t.stage!=="aim")return;
 else if(a.startsWith("train-dir-")){const d=Number(a.slice(10));if([-1,0,1].includes(d))t.direction=d}
 else if(a==="train-low"||a==="train-high")t.high=a==="train-high";
 else if(a==="train-strike"){
  const now=performance.now(),kick=SFC.matchday.duelAttempt(t,{direction:t.direction,high:t.high,timing:timingAt(t,now)},SFC);
  if(!kick)return;t.kicks.push(kick);t.shotAt=now;t.stage="shot";storeTraining();
  if(ui.sound&&audioCtx?.state==="running")soundBurst("kick");
 }
 refreshClub(true);paintTraining(performance.now());
}
function trainingLandscape(){
 if(trainingBackground)return trainingBackground;
 const sheet=document.createElement("canvas");sheet.width=640;sheet.height=340;const g=sheet.getContext("2d");
 const sky=g.createLinearGradient(0,0,0,150);sky.addColorStop(0,"#142634");sky.addColorStop(1,"#637477");g.fillStyle=sky;g.fillRect(0,0,640,150);
 const random=SFC.rng(8426),palette=["#314b4f","#c26866","#c6b28a","#8e3142","#49717c","#d1d1b3","#365942"];
 for(let i=0;i<32;i++){const x=i*22,h=8+random()*23;g.fillStyle=i%2?"#233a42":"#2d4348";g.fillRect(x,58-h,20,h+18)}
 pathFill(g,[[0,51],[90,42],[338,47],[520,40],[640,50],[640,62],[0,62]],"#12272f");
 for(let row=0;row<5;row++){g.fillStyle=row%2?"#26373c":"#304249";g.fillRect(0,60+row*7,640,7);
  for(let i=0;i<100;i++){const x=i*6.5+random()*4,y=58+row*7+random()*3;g.fillStyle=palette[Math.floor(random()*palette.length)];g.fillRect(x,y,2,3);g.fillRect(x-1,y+3,4,2)}}
 for(const x of [44,585]){strokePath(g,[[x,62],[x+5,9]],"#3d515a",2);g.fillStyle="#ece7c7";g.fillRect(x-8,8,25,3);for(let i=0;i<5;i++){g.fillStyle="#ffffdc";g.fillRect(x-8+i*5,10,3,2)}}
 g.fillStyle="#30433e";g.fillRect(0,96,640,12);
 for(let n=0;n<8;n++){g.fillStyle=n%2?"#ece8d1":"#972c39";g.fillRect(n*83,98,80,10);g.fillStyle=n%2?"#314039":"#fff2dc";g.font="bold 8px Arial";g.textAlign="center";g.fillText(n%2?"STUKERRT FC":"SFC TV",n*83+40,106)}
 const grass=g.createLinearGradient(0,108,0,340);grass.addColorStop(0,"#477648");grass.addColorStop(1,"#366442");g.fillStyle=grass;g.fillRect(0,108,640,232);
 for(let i=0;i<8;i++){const y=108+i*i*4.4,h=4.4*(2*i+1);if(i%2){g.fillStyle="#b9d8830c";g.fillRect(0,y,640,h)}}
 for(let i=0;i<1000;i++){const x=random()*640,y=110+random()*230;g.fillStyle=i%2?"#b4d59120":"#172e1d22";g.fillRect(x,y,1+(y-108)/125,1)}
 strokePath(g,[[0,145],[640,145]],"#ccdbc294",1);strokePath(g,[[102,145],[70,171],[570,171],[538,145]],"#e1e9ceaa",1.3);
 strokePath(g,[[28,145],[-65,215],[700,215],[611,145]],"#d5e0c498",1.6);ellipse(g,320,231,3.8,1.4,"#ecebd6");
 trainingBackground=sheet;return sheet;
}
function penaltyGoalPoint(across,height,depth){
 const distance=1-.054*depth;
 return [320+across*38.5*distance,145-height*38.5*distance-depth*4.2];
}
function penaltyNet(g,ripple,hit,high){
 const edge=goalWidth/2,point=penaltyGoalPoint;
 const impact=Math.sin(ripple*7.7)*Math.exp(-ripple*3.6)*.68;
 function back(a,v){
  const loose=Math.max(0,1-(a/edge)**2);
  const distance=loose*(.06*Math.sin(v*Math.PI)+impact*Math.exp(-((a-hit)**2)/.94-((v-(high?.76:.22))**2)/.11));
  return point(a,2.1*v,mix(goalDepth,1.38,v)+distance);
 }
 const rearColor="#e3e5d183",sideColor="#e9ebdca6";
 function grid(at,cols,rows,ink){
  g.beginPath();
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){const p=at(i/cols,j/rows);j?g.lineTo(...p):g.moveTo(...p)}
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const p=at(i/cols,j/rows);i?g.lineTo(...p):g.moveTo(...p)}
  g.lineWidth=.85;g.strokeStyle=ink;g.stroke();
 }
 const atRear=(u,v)=>back((2*u-1)*edge,v);
 pathFill(g,[atRear(0,0),atRear(1,0),atRear(1,1),atRear(0,1)],"#263c3972");
 grid(atRear,27,9,rearColor);
 for(const a of [-edge,edge]){
  const at=(u,v)=>point(a,mix(goalHeight,2.1,u)*v,mix(goalDepth,1.38,v)*u);
  pathFill(g,[at(0,0),at(1,0),at(1,1),at(0,1)],"#d4ded120");
  grid(at,3,9,sideColor);goalTube(g,[at(0,1),at(1,1),at(1,0),at(0,0)],1.8,false);
 }
 const roof=(u,v)=>point((u*2-1)*edge,mix(goalHeight,2.1,v)-.06*(1-(2*u-1)**2)*Math.sin(Math.PI*v),v*1.38);
 grid(roof,27,3,sideColor);goalTube(g,[atRear(0,0),atRear(1,0)],1.3,false);
 penaltyFrame(g);
}
function penaltyFrame(g){
 const e=goalWidth/2,p=penaltyGoalPoint;
 goalTube(g,[p(-e,0,0),p(-e,goalHeight,0),p(e,goalHeight,0),p(e,0,0)],3.6,true);
}
function penaltyPlayer(g,p,x,y,scale,team,keeper,tilt,step){
 const look=playerLook(p.id,p.appearance),kit=kits[training.opp]||kits[4],base=keeper?(team?"#5b9ebf":"#6fae62"):team?kit[0]:"#b73848",bright=keeper?"#aaceb7":team?kit[1]:"#f17b73";
 ellipse(g,x+3,y+1,scale*7,scale*1.6,"#132a225f");g.save();g.translate(x,y);g.rotate(tilt);g.scale(scale,scale);
 const leg=keeper?Math.abs(tilt)*3.2:step,arms=keeper?Math.abs(tilt)*11:0;
 strokePath(g,[[-2,-10],[-3-leg,-5],[-3-leg*.7,0]],"#333941",3.1);strokePath(g,[[2,-10],[3+leg,-5],[3+leg*.7,0]],"#333941",3.1);
 strokePath(g,[[-3-leg,-3],[-3-leg*.7,0]],bright,2.4);strokePath(g,[[3+leg,-3],[3+leg*.7,0]],bright,2.4);
 strokePath(g,[[-4,-16],[-6-arms*.4,-12-arms],[-7-arms*.6,-11-arms]],keeper?"#e1e8ce":look.shades[0],2.6);
 strokePath(g,[[4,-16],[6+arms*.4,-12-arms],[7+arms*.6,-11-arms]],keeper?"#e1e8ce":look.shades[0],2.6);
 paintShirt(g,p.num,look,base,bright,team,keeper,1,keeper);g.restore();
}
function paintTraining(now){
 if(clubUI.drill==="attack"){drawDrill(now);return}
 if(clubUI.page!=="training"||!training)return;
 const t=training,canvas=$("#duel-canvas");if(!canvas||now-t.lastPaint<24)return;t.lastPaint=now;
 const last=t.kicks.at(-1),anim=t.stage==="shot"?Math.min(1,(now-t.shotAt)/(motionPreference?.matches?150:1200)):t.stage==="result"?1:0;
 if(t.stage==="shot"&&anim>=1){t.stage="result";if(ui.sound&&audioCtx?.state==="running"&&["goal","save","post"].includes(last.result))soundBurst(last.result);refreshClub(true);return}
 const status=SFC.matchday.duelStatus(t.kicks),side=t.stage==="aim"?status.side:last.side;
 const player=t.order[side][(status.taken[side]-(t.stage==="aim"?0:1))%11],keeper=t.keepers[1-side],g=canvas.getContext("2d");
 g.drawImage(trainingLandscape(),0,0);const travel=Math.max(0,Math.min(1,(anim-.19)/.66)),dive=t.stage==="aim"?0:last.dive;
 const flight=1-(1-travel)**1.25,impact=anim>.85?(anim-.85)/.15:0,goal=t.stage!=="aim"&&last.result==="goal";
 const offset=t.stage==="aim"?0:(last.targetY-50)*.68;
 penaltyNet(g,goal?impact:0,offset,last?.high);
 const aim=t.direction,high=t.high;
 if(t.stage==="aim"){const x=320+aim*108,y=side?110:high?80:127;g.strokeStyle="#e9f4b4";g.lineWidth=1.6;g.setLineDash([6,4]);g.beginPath();g.ellipse(x,y,17,side?15:9,0,0,Math.PI*2);g.stroke();g.setLineDash([])}
 const saved=t.stage!=="aim"&&last.result==="save",shotSide=Math.sign(offset);
 const target=t.stage==="aim"?[320,230]:penaltyGoalPoint(last.result==="post"?shotSide*goalWidth/2:offset,last.high?1.88:.48,0);
 const commitment=saved?clamp(offset/2.5,-1,1):dive;
 const jump=Math.sin(Math.min(1,travel)*Math.PI*.78),tilt=commitment*.9,keeperScale=2.65;
 const arm=Math.abs(tilt)*11,handX=(shotSide||1)*(7+arm*.6),handY=-11-arm;
 const reachX=(handX*Math.cos(tilt)-handY*Math.sin(tilt))*keeperScale,reachY=(handX*Math.sin(tilt)+handY*Math.cos(tilt))*keeperScale;
 const keeperX=320+(saved?target[0]-320-reachX:dive*81)*flight;
 const keeperY=saved?mix(144,target[1]-reachY,flight):144-Math.abs(dive)*jump*17;
 penaltyPlayer(g,keeper,keeperX,keeperY,keeperScale,1-side,true,tilt*flight,0);
 const stride=anim>0&&anim<.24?Math.sin(anim/.24*Math.PI):0;
 penaltyPlayer(g,player,287+stride*19,242-stride*7,3.4,side,false,-stride*.1,stride*2.7);
 let bx=mix(320,target[0],flight),by=mix(230,target[1],flight)-Math.sin(travel*Math.PI)*(t.stage!=="aim"&&last.high?25:10);
 if(goal&&impact>0){const catchAt=penaltyGoalPoint(offset,last.high?1.88:.48,1.67);bx=mix(bx,catchAt[0],Math.min(1,impact*2));by=mix(by,catchAt[1],Math.min(1,impact*2))+impact*impact*4}
 if(t.stage!=="aim"&&last.result==="post"){bx-=shotSide*impact*14;by+=impact*6}
 const size=5.9-3.1*flight;ellipse(g,bx,Math.min(232,by+4+Math.sin(travel*Math.PI)*18),size*1.1,size*.38,"#1833225c");ellipse(g,bx,by,size,size,"#eee9d6");ellipse(g,bx+size*.12,by-size*.1,size*.39,size*.33,"#2c3433");
 if(goal&&impact>0)penaltyFrame(g);
 const needle=$("#duel-needle");if(needle)needle.style.left=(t.stage==="aim"?timingAt(t,now):last.timing)*100+"%";
}
