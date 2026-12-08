const homeShape=[[5,50],[24,18],[21,39],[22,62],[24,83],[40,50],[46,68],[52,37],[59,18],[65,51],[58,82]];
const awayShape=homeShape.map(([x,y])=>[100-x,100-y]);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const dist=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*.65);
const touch=(point,id)=>[point[0]+(id<11?1.38:-1.38),point[1]+.65];
function awayPlayers(){return SFC.rivalSquad(state.opp,state.rivalRound??0,state.matchEdition===2?2:1)}
function homePlayersAt(archive,half){return half===0&&state.firstHalfCards?state.firstHalfCards:SFC.lineup(state)}
function label(id,archive=false,half=null){
  if(id<11)return homePlayersAt(archive,half)[id].name;
  return awayPlayers(archive)[id-11].name;
}
function shapeFrame(previous,actor,target,seconds,index,kind,players,visitors){
  const homeAttacks=actor<11, side=homeAttacks?1:-1;
  const anchor=previous[actor], pressure=[...Array(11).keys()].map(i=>homeAttacks?i+11:i).filter(i=>i%11!==0)
    .sort((a,b)=>dist(previous[a],target)-dist(previous[b],target));
  return previous.map((point,i)=>{
    const home=i<11,j=i%11,base=(home?homeShape:awayShape)[j];
    const pace=(home?players[i]:visitors[j]).attrs.Fart;
    if(i===actor)return blend(point,target,clamp(seconds*(4.2+pace*.035)/Math.max(.01,dist(point,target)),0,1));
    const push=(target[0]-50)*(j===0?.12:.42), width=(target[1]-50)*(j===0?.18:.23);
    let goal=[base[0]+push,base[1]+width];
    if(j){
      const onBallSide=home===homeAttacks;
      if(onBallSide){
        const lane=j===8||j===1?(home?18:82):j===4||j===10?(home?83:17):base[1];
        goal=[goal[0]+side*(j>=7?9:3), lane+width*.62];
        if(j===9&&Math.abs(target[0]-50)>15)goal=[home?84:16,47+width*.35];
      }else if(i===pressure[0]){
        goal=[target[0]+side*4,target[1]+(point[1]>target[1]?3:-3)];
      }else if(i===pressure[1]){
        goal=[target[0]+side*10,mix(target[1],50,.44)];
      }else{goal[0]-=(home?1:-1)*4;goal[1]=mix(goal[1],target[1],.11)}
      goal[1]+=Math.sin(index*.73+j*.83)*3;
    }
    const step=clamp(seconds*(j===0?2.1:3.3+pace*.032)/Math.max(1,dist(goal,point)),0,.94);
    return blend(point,[clamp(goal[0],3,97),clamp(goal[1],5,95)],step);
  });
}
function buildGame(tactic,corner="Kort corner",players=SFC.regulars,fixture=46,opp=4,showcase=fixture===46,firstHalf=null,rivalRound=null){
  const visitors=SFC.rivalSquad(opp,rivalRound,1);
  let positions=[...homeShape,...awayShape].map(p=>p.slice()),owner=7,ball=touch(positions[owner],owner),time=0;
  const frames=[];
  // Each plan row is a duration weight, action, actor and destination.
  function play(end,rows){
    const span=end-time,weight=rows.reduce((s,r)=>s+r[0],0);
    for(const [w,type,id,x,y,action] of rows){
      const seconds=span*w/weight,target=[x,y],previousOwner=owner;
      const next=shapeFrame(positions,id,target,seconds,frames.length,type,time<270&&firstHalf?firstHalf:players,visitors);
      const isShot=type==="mål",onGoal=x>50?100.3:-.3;
      const stop=isShot?[onGoal,y]:touch(next[id],id);
      frames.push({start:time,end:time+seconds,type,id,previousOwner,positions,next,from:ball,to:stop,action});
      time+=seconds;positions=next;ball=stop;owner=id;
    }
  }
  function buildup(end,away,variant){
    const n=i=>i+(away?11:0),x=v=>away?100-v:v,y=v=>variant?100-v:v;
    play(end,[[1,"pasning",n(3),x(27),y(64),"Spiller ut bakfra"],[2,"fører",n(3),x(37),y(59),"Tar med seg ballen"],
      [1,"pasning",n(6),x(46),y(68),"Finner indreløperen"],[2,"fører",n(6),x(56),y(61),"Driver gjennom midten"],
      [1,"pasning",n(10),x(67),y(81),"Vender spillet ut mot kanten"],[2,"fører",n(10),x(78),y(72),"Utfordrer backen"],
      [1.4,"brudd",away?2:13,x(77),y(58),"Stopperen leser pasningen"]]);
  }
  let possessionIndex=fixture;
  function fill(end){
    while(end-time>1){const total=end-time,count=Math.ceil(total/19);buildup(time+total/count,owner>=11,possessionIndex++%3===0)}
  }
  function finishAttack(min,away,outcome,pattern="cross",slot=9){
    const end=min*6,px=x=>away?100-x:x,who=i=>i+(away?11:0),keeper=away?0:11;
    fill(end-15);const shooter=who(slot),provider=who(slot===8?10:8);
    const plan=[[1.4,"pasning",who(7),px(56),46,"Bryter gjennom midten"],[2.2,"fører",who(7),px(65),40,"Trekker en stopper ut"],
      [1.5,"pasning",provider,px(74),24,"Spiller kanten fri"],[2.1,"fører",provider,px(85),22,"Kommer rundt på kanten"],
      [1.7,"innlegg",shooter,px(86),48,"Løper inn foran mål"]];
    if(outcome==="goal")plan.push([.85,"mål",shooter,px(87),47,"Avslutter i hjørnet"]);
    else plan.push([1.05,outcome==="block"?"brudd":"redning",outcome==="block"?(away?2:13):keeper,px(outcome==="block"?84:95),49,outcome==="block"?"Bryter innlegget":"Keeper fanger avslutningen"]);
    if(pattern==="corner"){
      // The set piece is a camera cut during dead time. The delivery, header
      // and net contact then occupy the same timeline as all the other play.
      const taker=8;
      const boxHome=[[5,50],[55,25],[84,42],[88,62],[54,76],[67,52],[78,40],[89,13],[98.4,1.3],[85,55],[90,69]];
      const boxAway=[[97,50],[93,38],[91,50],[89,60],[94,70],[80,46],[86,69],[82,32],[87,20],[65,52],[76,69]];
      positions=[...boxHome,...boxAway].map(p=>p.slice());owner=taker;ball=touch(positions[taker],taker);
      const sequence=[[1.5,"corner",taker,98.4,1.3,"Stukerrt gjør klar hjørnesparket"]];
      if(corner==="Kort corner")sequence.push([1.2,"pasning",7,91,9,"Kort variant langs linja"],[1.6,"fører",7,92,17,"Åpner vinkelen for innlegget"]);
      sequence.push([2.4,"innlegg",shooter,91,corner==="Første stolpe"?42:corner==="Bakre stolpe"?59:51,"Spissen angriper innlegget"],
        [1.1,outcome==="goal"?"mål":"redning",outcome==="goal"?shooter:keeper,outcome==="goal"?91:96,corner==="Første stolpe"?46:54,outcome==="goal"?"Stanger ballen inn i hjørnet":"Keeper slår unna headingen"]);
      play(end,sequence);frames[frames.length-2].headDelivery=true;frames[frames.length-1].header=true;
    }else if(pattern==="breakaway"){
      play(end,[[1.3,"pasning",who(7),px(49),48,"Bryter på midten"],[1.8,"pasning",shooter,px(71),44,"Spissen løper gjennom leddet"],
        [3.1,"fører",shooter,px(84),46,"Alene med keeper"],[1.1,outcome==="goal"?"mål":"redning",outcome==="goal"?shooter:keeper,px(outcome==="goal"?88:90),49,outcome==="goal"?"Setter ballen forbi keeper":"Keeper møter og blokkerer skuddet"]]);
    }else play(end,plan);
    if(outcome==="goal"){
      const celebration=positions.map((p,i)=>{
        if(i===shooter)return [clamp(p[0]+(away?-4:4),2,98),clamp(p[1]-7,4,96)];
        if((i<11)!==away&&i%11>=6)return blend(p,positions[shooter],.38);
        return p.slice();
      });
      frames.push({start:time,end:time+3.8,type:"feiring",id:shooter,previousOwner:shooter,positions,next:celebration,from:ball,to:ball,action:"Mål"});
      time+=3.8;
      owner=away?7:18;
      positions=[...homeShape,...awayShape].map(p=>p.slice());
      positions[owner]=[50,50];
      ball=touch(positions[owner],owner);
      frames.push({start:time,end:time+1.2,type:"avspark",id:owner,previousOwner:owner,positions,next:positions,from:ball,to:ball});
      time+=1.2;
    }
  }
  const chances=SFC.fixtureChances(fixture,opp,tactic,players,showcase,firstHalf,rivalRound==null?null:visitors);
  let half=false,wingBreak=false;
  for(const chance of chances){
    if(chance[0]>45&&!half){fill(45*6);half=true}
    if(showcase&&chance[0]>60&&!wingBreak){
      fill(60*6-4);play(60*6,[[1,"brudd",8,58,25,players[8].name+" leser pasningen"]]);
      play(60*6+15,[[3.7,"fører",8,76,15,"Akselererer langs venstrekanten"],[1.9,"fører",8,85,21,"Løfter blikket mot feltet"],[2,"innlegg",9,83,48,"Slår inn foran mål"],[1,"redning",11,95,51,"Keeper fanger avslutningen"],[1.4,"fører",11,93,56,"Holder ballen og ser opp"]]);wingBreak=true;
    }
    finishAttack(...chance);
  }
  fill(90*6);
  const counts=[[0,0,0],[0,0,0]];
  let score=[0,0];
  frames.forEach((f,i)=>{
    f.index=i;
    if(f.type==="feiring"){score=score.slice();score[f.id<11?0:1]++}
    f.score=score;f.stats=counts.map(r=>r.slice());
    const side=f.previousOwner<11?0:1;
    if(f.type==="pasning"||f.type==="innlegg")counts[side][0]++;
    if(f.type==="mål"||f.type==="redning")counts[side][1]++;
    if(!["avspark","corner","feiring"].includes(f.type))counts[side][2]+=f.end-f.start;
  });
  return frames;
}
let timeline,scheme,modelInput;
function model(){
  // Host snapshots may replace equivalent player arrays. Compare their stable
  // identities once per update and keep the per-frame path allocation-free.
  if(modelInput&&modelInput.xi===state.xiCards&&modelInput.half===state.firstHalfCards&&modelInput.id===state.id&&modelInput.opp===state.opp&&modelInput.channel===state.channel&&modelInput.firstChannel===state.firstChannel&&modelInput.tactic===state.tactic&&modelInput.corner===state.corner&&modelInput.edition===state.matchEdition&&modelInput.movement===state.movementVersion&&modelInput.balance===state.balanceVersion&&modelInput.round===state.rivalRound&&modelInput.formation===state.formation&&modelInput.firstFormation===state.firstFormation&&modelInput.tacticalVersion===state.tacticalVersion&&modelInput.lawVersion===state.lawVersion&&modelInput.penaltyTaker===state.penaltyTaker)return timeline;
  const cards=SFC.lineup(state);
  const cardKey=team=>(team||[]).map(p=>[p.id,p.num,p.role,...SFC.keys(p.role).map(k=>p.attrs[k])].join("/")).join(",");
  const key=[state.id,state.opp,state.matchEdition,state.movementVersion,state.balanceVersion,state.tactic,state.corner,state.rivalRound,state.formation,state.firstFormation,state.channel,state.firstChannel,state.lawVersion,state.penaltyTaker,state.tacticalVersion,cardKey(cards),cardKey(state.firstHalfCards)].join("|");
  if(!timeline||scheme!==key){
    timeline=state.matchEdition===2?SFC.openPlay({...SFC.fixtureConfig(state),events:SFC.fixturePlan(state)},SFC):buildGame(state.tactic,state.corner,cards,state.id,state.opp,state.id===46&&state.baseline!=="ny",state.firstHalfCards,state.rivalRound);
    scheme=key;
  }
  modelInput={channel:state.channel,firstChannel:state.firstChannel,xi:state.xiCards,half:state.firstHalfCards,id:state.id,opp:state.opp,tactic:state.tactic,corner:state.corner,edition:state.matchEdition,movement:state.movementVersion,balance:state.balanceVersion,round:state.rivalRound,formation:state.formation,firstFormation:state.firstFormation,tacticalVersion:state.tacticalVersion,lawVersion:state.lawVersion,penaltyTaker:state.penaltyTaker};
  return timeline;
}
// Calculate the path, facing direction and footfall phase once for each action.
function prepareMotion(frames){
 const distanceRun=new Float64Array(22),lastFacing=new Int8Array(22);
 let cutStart=0,referee=[49,61],refereeDistance=0,lastGoal=null;
 for(let index=0;index<frames.length;index++){
  const f=frames[index],prev=frames[index-1],next=frames[index+1],duration=f.end-f.start;
  if(f.type==="feiring")lastGoal=index;
  if(lastGoal!==null&&(f.half!==frames[lastGoal].half||f.start-frames[lastGoal].start>=5.2||f.mode==="shot"))lastGoal=null;
  f.goalAnnouncement=lastGoal;
  if(Number.isFinite(f.wallPeak)){
   const leap={players:f.wall,peak:f.wallPeak};
   f.wallLeap=leap;
   if(prev&&f.wallPeak-prev.end<.24)prev.wallLeap=leap;
   if(next&&next.start-f.wallPeak<.24)next.wallLeap=leap;
  }
  const cut=action=>!action||action.restartCut||(!action.restartPlacement&&(action.restart||action.type==="avspark"||action.type==="corner"));
  if(cut(f))cutStart=index;
  f.cutStart=cutStart;
  const attack=(f.previousOwner<11?1:-1)*(f.homeDir||1);
  const endOfPlay=axis=>(f.next[5][axis]+f.next[16][axis]+f.to[axis])/3;
  const aim=[clamp(endOfPlay(0)-attack*5,12,88),clamp(endOfPlay(1)+10,13,87)];
  if(index===0||f.type==="avspark")referee=[49,61];
  const gap=Math.hypot((aim[0]-referee[0])*1.05,(aim[1]-referee[1])*.68);
  const step=Math.min(gap,duration*4.9);
  f.refereeFrom=referee;f.refereeStride=refereeDistance;
  referee=blend(referee,aim,gap?step/gap:0);f.refereeTo=referee;refereeDistance+=step;
  if(f.naturalTouch&&prev?.mode==="pass"&&prev.play!=="keeperClaim"&&prev.id===f.previousOwner&&!prev.headDelivery&&["pass","carry","shot"].includes(f.mode)){
   const time=Math.min(.38,duration*(f.mode==="carry"?1:f.release));
   const dx=prev.to[0]-prev.from[0],dy=prev.to[1]-prev.from[1],metres=Math.hypot(dx*1.05,dy*.68);
   const speed=metres/Math.max(.05,(prev.end-prev.start)*(1-prev.release));
   if(metres>.1&&time>.12){
    const cushion=prev.passPath?clamp(.37-(prev.controlSkill-55)*.003,.19,.44):.32;
    f.firstTouch={time,dx:dx/metres,dy:dy/metres,speed:Math.min(5.5,speed*cushion)};
   }
  }
  f.motion=new Float64Array(22*4);f.strideStart=distanceRun.slice();f.facing=new Int8Array(22);
  for(let id=0;id<22;id++){
   const a=f.positions[id],b=f.next[id];
   for(let axis=0;axis<2;axis++){
    const delta=b[axis]-a[axis];
    const tangent=neighbor=>{
     if(!neighbor)return 0;
     const step=(neighbor.next[id][axis]-neighbor.positions[id][axis])*duration/(neighbor.end-neighbor.start);
     return step*delta<=0?0:2*delta*step/(delta+step);
    };
    f.motion[id*4+axis*2]=cut(f)?0:tangent(prev);
    f.motion[id*4+axis*2+1]=cut(next)?0:tangent(next);
   }
   const dx=b[0]-a[0],dy=b[1]-a[1];
   if(cut(f)||!lastFacing[id])lastFacing[id]=(id<11?1:-1)*(f.homeDir||1);
   if(Math.abs(dx)>.38&&Math.abs(dx)>.16*Math.abs(dy))lastFacing[id]=Math.sign(dx);
   f.facing[id]=lastFacing[id];
   distanceRun[id]+=Math.hypot(dx*1.05,dy*.68);
  }
 }
 let cutEnd=frames.length-1;
 for(let i=frames.length-1;i>=0;i--){
  frames[i].cutEnd=cutEnd;
  if(frames[i].cutStart===i)cutEnd=i-1;
 }
 return frames;
}
function runner(frames,index,id,p){
 const f=frames[index];
 if(!f.motion)prepareMotion(frames);
 const a=f.positions[id],b=f.next[id];
 if(f.keeperRead!=null&&id===f.keeper){
  const reach=clamp((p-f.keeperRead)/(1-f.keeperRead),0,1);
  return blend(a,b,reach*reach*(3-2*reach));
 }
 const k=id*4,p2=p*p,p3=p2*p;
 const move=3*p2-2*p3,left=p3-2*p2+p,right=p3-p2,m=f.motion;
 return [a[0]+(b[0]-a[0])*move+m[k]*left+m[k+1]*right,
         a[1]+(b[1]-a[1])*move+m[k+2]*left+m[k+3]*right];
}
function frameTime(frames,seconds){
  const t=clamp(seconds,0,frames[frames.length-1].end);
  let lo=0,hi=frames.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].end<=t)lo=mid+1;else hi=mid}
  const f=frames[lo],p=clamp((t-f.start)/(f.end-f.start),0,1);
  return {lo,p,f,t};
}
function sample(seconds,archive=false){
  const frames=model(archive),{lo,p,f,t}=frameTime(frames,seconds);
  const positions=f.positions.map((pos,i)=>runner(frames,lo,i,p));
  if(f.edition===2)return sampleLeague(frames,lo,p,positions,archive);
  if(["feiring","avspark","corner"].includes(f.type))return {positions,ball:f.to,carrier:f.type==="feiring"?null:f.id,receiver:null,caption:f.type==="avspark"?"Avspark fra midtsirkelen":f.type==="corner"?"Stukerrt gjør klar hjørnesparket":"Mål! Ballen er i nettet.",from:f.from,flight:0,type:f.type,phase:p,frame:f,height:0};
  const carried=f.type==="fører",release=carried?0:.15,flight=clamp((p-release)/(1-release),0,1);
  const foot=touch(positions[f.id],f.id),isStrike=f.type==="mål",carrier=carried?f.id:p<release?f.previousOwner:flight>.975&&!isStrike?f.id:null;
  const sourcePos=touch(positions[f.previousOwner],f.previousOwner);
  let ball;if(carried){
    const touches=Math.sin(p*Math.PI)*Math.abs(Math.sin((t-f.start)*Math.PI*1.6));
    const dirX=f.next[f.id][0]-f.positions[f.id][0],dirY=f.next[f.id][1]-f.positions[f.id][1];
    const norm=Math.max(1,Math.hypot(dirX,dirY));ball=[foot[0]+touches*.85*dirX/norm,foot[1]+touches*.85*dirY/norm];
  }else if(p<release){ball=blend(f.from,sourcePos,p/release)}else{
    const releasePos=runner(frames,lo,f.previousOwner,release);
    ball=blend(touch(releasePos,f.previousOwner),f.to,flight);
  }
  const subject=label(carried?f.id:f.previousOwner,archive),recipient=label(f.id,archive);
  let caption=carried?`${subject} fører ballen`:f.type==="mål"?`${subject} skyter mot mål`:f.type==="redning"?`${subject} skyter · ${recipient} går for redningen`:f.type==="brudd"?`${recipient} går i brudd`:`${subject} ${f.type==="innlegg"?"slår inn til":"spiller til"} ${recipient}`;
  const arc=f.type==="innlegg"?26:f.type==="mål"?13:f.type==="redning"?10:3;
  const height=carried?0:f.headDelivery?Math.sin(Math.PI*flight)*24+flight*22:f.header?(1-flight)*22+Math.sin(Math.PI*flight)*5:Math.sin(Math.PI*flight)*arc;
  if(f.header)caption=f.type==="mål"?subject+" header mot mål":subject+" header – "+recipient+" strekker seg";
  return {positions,ball,carrier,receiver:carried||isStrike?null:f.id,caption,from:f.from,flight,type:f.type,phase:p,frame:f,height};
}
const footAtRelease=new WeakMap();
function leagueBall(frames,index,p,positions=null){
 const f=frames[index],owner=f.previousOwner,id=f.id;
 const at=i=>positions?positions[i]:runner(frames,index,i,p);
 const startOffset=[f.from[0]-f.positions[owner][0],f.from[1]-f.positions[owner][1]];
 const length=f.end-f.start,mode=f.mode;
 let ball=f.from,carrier=null,receiver=null,flight=0,height=0;
 if(mode==="still"){
  if(f.type!=="feiring"&&f.play!=="freeKickSteps"&&f.play!=="freeKickRun")carrier=id;
  if(f.restartPlacement){
   const settle=clamp(p/.8,0,1),travel=settle*settle*(3-2*settle);
   ball=blend(f.from,f.to,travel);
   if(settle<1)carrier=null;
  }
  if(f.naturalTouch&&f.type==="innkast")height=16*p*p*(3-2*p);
 }else if(f.play==="secondBall"){
  // The deflection loses speed on the grass. Its first landing and smaller
  // second hop take real seconds, even when the players reach it early.
  const elapsed=p*length,travel=-Math.expm1(-f.drag*elapsed)/-Math.expm1(-f.drag*length);
  ball=blend(f.from,f.to,travel);flight=p;
  const landing=Math.min(length*.70,.33+f.startHeight*.018);
  const hop=Math.min(length-landing,landing*.48);
  if(elapsed<landing){
   const u=elapsed/landing;
   height=(1-u)*f.startHeight+4*u*(1-u)*(f.deflection==="post"?4.8:3.1);
  }else if(elapsed<landing+hop){
   const u=(elapsed-landing)/hop;height=4*u*(1-u)*(1+f.startHeight*.11);
  }
  if(length-elapsed<.20)receiver=id;
 }else if(mode==="tackle"&&f.naturalTouch){
  const closing=clamp((p-.64)/.36,0,1),transfer=closing*closing*(3-2*closing);
  const oldFoot=at(owner),newFoot=at(id);
  const held=[oldFoot[0]+startOffset[0],oldFoot[1]+startOffset[1]];
  const won=[newFoot[0]+f.to[0]-f.next[id][0],newFoot[1]+f.to[1]-f.next[id][1]];
  ball=blend(held,won,transfer);
  carrier=p<.71?owner:p>.93?id:null;receiver=p<.93?id:null;
 }else if(mode==="carry"){
  const endOffset=[f.to[0]-f.next[id][0],f.to[1]-f.next[id][1]];
  const dx=f.next[id][0]-f.positions[id][0],dy=f.next[id][1]-f.positions[id][1],d=Math.max(1,Math.hypot(dx,dy));
  const rolling=Math.sin(Math.PI*p)*Math.abs(Math.sin(length*p*Math.PI*1.65))*Math.min(1.15,d*.2);
  const foot=at(id);
  ball=[foot[0]+mix(startOffset[0],endOffset[0],p)+dx/d*rolling,foot[1]+mix(startOffset[1],endOffset[1],p)+dy/d*rolling];carrier=id;
  if(f.type==="sikrer"){
   const settle=p*p*(3-2*p);
   height=f.outlet||f.keeperAction?mix(f.handHeight??11,f.outlet?8.5:0,settle):11*(1-p);
  }
 }else{
  const loose=mode==="loose",release=loose?0:f.release;
  const outlet=f.play==="keeperRoll"||f.play==="keeperThrow",releaseHeight=f.play==="keeperRoll"?1.5:14;
  let releasePos=footAtRelease.get(f);
  if(!releasePos){releasePos=loose?f.from:runner(frames,index,owner,release);footAtRelease.set(f,releasePos)}
  const dx=f.to[0]-releasePos[0],dy=f.to[1]-releasePos[1],d=Math.max(1,Math.hypot(dx,dy));
  const offset=[dx/d*.95,dy/d*.95],kick=loose?f.from:[releasePos[0]+offset[0],releasePos[1]+offset[1]];
  if(p<release){
   const turn=p/release;
   const foot=at(owner);
   ball=[foot[0]+mix(startOffset[0],offset[0],turn),foot[1]+mix(startOffset[1],offset[1],turn)];carrier=owner;
   if(f.overhead)height=16;
   if(outlet)height=mix(8.5,releaseHeight,turn*turn*(3-2*turn));
   if(f.header&&mode==="shot")height=17;
  }else{
   flight=clamp((p-release)/(1-release),0,1);
   const slowing=f.passPath==="roll"?.32:f.passPath==="drive"?.18:f.passPath==="loft"?.08:mode==="shot"?.06:.16;
   const travel=flight+slowing*flight*(1-flight),arc=Math.sin(Math.PI*flight);
   ball=blend(kick,f.to,travel);const bend=(f.curve||0)*arc*(f.homeDir||1);
   ball=[ball[0]-dy/d*bend,ball[1]+dx/d*bend];
   if(f.freeKickBend){
    const length=Math.hypot(dx*1.05,dy*.68)||1,across=f.freeKickBend*arc;
    ball=[ball[0]-dy*.68/length*across/1.05,ball[1]+dx*1.05/length*across/.68];
   }
   height=arc*f.loft;
   if(f.overhead)height+=(1-flight)*16;
   if(f.headDelivery)height+=flight*17;
   if(f.header&&mode==="shot")height+=(1-flight)*17;
   if(outlet)height+=(1-flight)*releaseHeight;
   if(f.finish==="save"||f.play==="keeperClaim")height+=flight*(f.handHeight??11);
   if(f.impactHeight)height+=flight*f.impactHeight;
   if(f.parry&&loose)height+=(1-flight)*(f.handHeight??11);
   if(mode!=="shot"||f.finish==="save"||f.finish==="block")receiver=id;
  }
 }
 if(f.firstTouch&&carrier===owner){
  const {time,dx,dy,speed}=f.firstTouch,elapsed=p*length;
  if(elapsed<time){
   // Absorb a proportion of the incoming pace and finish the touch at rest.
   const remaining=1-elapsed/time,roll=speed*elapsed*remaining*remaining;
   ball=[ball[0]+roll*dx,ball[1]+roll*dy];
  }
 }
 return {ball,carrier,receiver,flight,height};
}
function sampleLeague(frames,index,p,positions,archive){
 const f=frames[index];
 return {...leagueBall(frames,index,p,positions),positions,caption:shortMatchCaption(f,p,archive),from:f.from,type:f.type,phase:p,frame:f};
}
function cameraBall(seconds,archive,frame){
 const frames=model(archive),{lo,p,f}=frameTime(frames,seconds);
 if(f.edition!==2)return sample(seconds,archive);
 if(f.segment!==frame.segment)return {ball:seconds<frame.start?frame.from:frame.to,height:0};
 return {...leagueBall(frames,lo,p),frame:f,type:f.type,phase:p};
}
function shortMatchCaption(f,p,archive){
 const homeCards=SFC.lineup(state),before=state.firstHalfCards;
 const players=f.half===0&&before?before:homeCards;
 const name=i=>i<11?(players?.[i]?.name||label(i,archive)):awayPlayers(archive)[i-11].name.split(" ").at(-1);
 if(f.type==="feiring")return name(f.shooter)+" scorer!";
 if(f.play==="freeKickSteps")return "Muren stiller opp foran "+name(f.id);
 if(f.play==="freeKickRun")return name(f.id)+" tar sats";
 if(f.play==="secondBall"){
  const left=(1-p)*(f.end-f.start);
  if(left<.16)return name(f.id)+" er først på returen";
  if(p>.36)return name(f.id)+" og "+name(f.challenger)+" går etter ballen";
  return f.deflection==="post"?"Stolpe! Ballen er løs":f.deflection==="block"?"Blokkert! Ballen er løs":name(f.keeper)+" gir retur";
 }
 const after=f.aftermath,t=f.start+(f.end-f.start)*p;
 if(after&&t<after.at+2.6){
  if(after.finish==="post")return name(after.shooter)+" treffer stolpen!";
  if(after.finish==="wide")return name(after.shooter)+" skyter utenfor";
  if(after.finish==="block")return name(after.marker)+" blokkerer!";
  if(after.finish==="save"&&!after.doubleSave&&after.keeperAction==="spread")return name(after.keeper)+" gjør seg stor og stopper avslutningen";
  if(after.finish==="save"&&!after.doubleSave&&after.keeperAction==="dive")return name(after.keeper)+" kaster seg og holder skuddet";
  if(after.finish==="save")return name(after.keeper)+(after.doubleSave?" med dobbeltredning!":after.parry?" slår den ut!":" holder skuddet");
 }
 if(f.restart)return f.action;
 if(f.mode==="shot"){
  const subject=name(f.shooter);
  if(p<f.release)return (f.header?subject+" går opp i feltet":subject+" gjør seg klar til skudd");
  if(f.freeKickRoute==="around")return subject+" skrur den rundt muren";
  if(f.freeKickRoute==="over")return subject+" løfter den over muren";
  return f.header?subject+" header":f.chance[3]==="freeKick"?subject+" skrur frisparket":subject+" skyter";
 }
 if(f.play==="keeperClaim"||f.play==="keeperSweep"){
  if(p<f.release)return name(f.previousOwner)+(f.play==="keeperClaim"?" ser inn i feltet":" ser løpet i bakrommet");
  const keeper=name(f.keeper);
  return f.play==="keeperClaim"?keeper+" kommer ut for å fange innlegget":keeper+" stormer ut foran "+name(f.intended);
 }
 if(f.type==="sikrer"&&f.keeperAction==="claim")return name(f.id)+" plukker ned innlegget";
 if(f.play==="sweepControl")return name(f.id)+" bryter med beina";
 if(f.play==="keeperRoll")return name(f.previousOwner)+" triller til "+name(f.id);
 if(f.play==="keeperThrow")return name(f.previousOwner)+" kaster ut til "+name(f.id);
 if(f.play==="throwIn")return name(f.previousOwner)+" kaster inn til "+name(f.id);
 if(f.play==="cornerWon")return name(f.id)+" klarerer til corner";
 if(f.play==="fouled")return name(f.id)+" får frispark";
 if(f.type==="tungtouch")return name(f.id)+" får en tung førstetouch";
 if(f.play==="pressWin")return name(f.id)+" snapper opp ballen";
 if(f.type==="sikrer")return name(f.id)+" holder skuddet";
 if(f.type==="retur")return name(f.id)+" tar returen";
 if(f.type==="takling")return name(f.id)+(p<.78?" setter inn taklingen":" vinner duellen");
 if(f.type==="brudd"){
  if(p<f.release&&Number.isInteger(f.intended))return name(f.previousOwner)+" ser etter "+name(f.intended);
  if(p<f.release+(1-f.release)*.70)return name(f.id)+" leser pasningen";
  return name(f.id)+" bryter pasningen";
 }
 if(f.play==="overlapRun")return name(f.id)+" trekker innover";
 if(f.play==="overlap")return name(f.id)+" kommer på overlapp";
 if(f.play==="wallFirst")return name(f.previousOwner)+" spiller og går";
 if(f.play==="layoff")return name(f.previousOwner)+" legger igjen";
 if(f.play==="oneTwo"&&f.returnRun)return p<.85?name(f.previousOwner)+" spiller tilbake til "+name(f.id):name(f.id)+" får den tilbake";
 if(f.mode==="carry")return name(f.id)+" fører";
 if(f.type==="innlegg")return name(f.previousOwner)+" slår inn til "+name(f.id);
 if(f.type==="langpasning")return name(f.previousOwner)+" vender mot "+name(f.id);
 return name(f.previousOwner)+" → "+name(f.id);
}
