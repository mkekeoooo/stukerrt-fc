"use strict";
// Coordinates use pitch length and width percentages. Distances use metres on a 105 × 68 pitch.
function SFCOpenPlay(config,tools){
 const {fixture,opp,home,away,firstHalf,tactic,events}=config;
 const minuteSeconds=tools.matchday.secondsPerMinute(config),halfSeconds=45*minuteSeconds;
 const livePace=config.movementVersion>=4;
 const continuousRestarts=config.movementVersion>=5;
 const pressingGame=config.movementVersion>=6;
 const keeperGame=config.movementVersion>=7;
 const touchGame=config.movementVersion>=8;
 const combinations=config.movementVersion>=2,keeperDistribution=config.movementVersion>=3;
 const bases=[[5,50],[26,13],[22,36],[22,64],[26,87],[37,48],[47,67],[50,32],[62,12],[64,48],[62,88]];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const distance=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
 const rotate=([x,y])=>[100-x,100-y];
 const orient=(p,visiting)=>visiting?rotate(p):p.slice();
 const halfway=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const slot=(i)=>i%11;
 const frames=[];
 let half=0,now=0,owner=7,positions,ball,random,homeXI,styles,normalStyles,shapeCenter,formations;
 const liveScore=[0,0];
 let priorPasser=-1,passesInPossession=0,recentCarry=0,nextCombination=0,lastThrow=-30;
 let lastLoss=null,profiles=[],nextDuel=0;
 const sideOf=i=>i>=11?1:0;
 const onSide=(side,j)=>side*11+j;
 const cornersAhead=continuousRestarts?events.filter(e=>e[3]==="corner").map(e=>({
  time:e[0]*minuteSeconds,half:e[0]>45?1:0,side:Number(e[1]),flank:e[5].flank,
  taker:onSide(Number(e[1]),e[5].supplier),keeperUp:e[5].keeperUp,
  outlet:e[5].recipe==="Kort corner"?onSide(Number(e[1]),cornerOutlet(e[5].flank,e[5].supplier,e[4])):-1
 })):[];
 const card=i=>(sideOf(i)?away:homeXI)[slot(i)];
 const field=(i,x,y)=>orient([x,y],sideOf(i));
 const foot=(p,side)=>[p[0]+(side?-1:1)*.86,p[1]+.55];
 function cornerOutlet(flank,taker,shooter){
  return (flank<0?[8,1,7,6]:[10,4,6,7]).find(j=>j!==taker&&j!==shooter);
 }
 function lane(a,b,p){
  const dx=(b[0]-a[0])*1.05,dy=(b[1]-a[1])*.68;
  const t=clamp(((p[0]-a[0])*1.05*dx+(p[1]-a[1])*.68*dy)/(dx*dx+dy*dy||1),0,1);
  const point=halfway(a,b,t);
  return {point,t,dist:distance(p,point)};
 }
 function nearest(p,side,fieldPlayers=true){
  let best=-1,gap=Infinity;
  for(let j=fieldPlayers?1:0;j<11;j++){
   const i=onSide(side,j),d=distance(p,positions[i]);if(d<gap){gap=d;best=i}
  }
  return {id:best,gap};
 }
 function resetPositions(){
  positions=[...(formations[0]?.positions||bases).map(p=>p.slice()),...(formations[1]?.positions||bases).map(rotate)];
 }
 function secondLastDefender(side){
  const depths=positions.slice(11*(1-side),11*(2-side)).map(p=>side?100-p[0]:p[0]);
  return depths.sort((a,b)=>b-a)[1];
 }
 function beyondLineAtRelease(pass,side){
  // The receiving run can cross the line while the passer takes a touch.
  // Use the instant of the kick and keep marginal, sub-metre calls onside.
  const depth=i=>{
   const x=pass.positions[i][0]+(pass.next[i][0]-pass.positions[i][0])*pass.release;
   return side?100-x:x;
  };
  let first=0,second=0;
  for(let j=0;j<11;j++){
   const x=depth(onSide(1-side,j));
   if(x>first){second=first;first=x}else if(x>second)second=x;
  }
  const kickOffset=Math.sign(pass.to[0]-pass.from[0])*(side?-1:1)*.86;
  return depth(pass.id)>Math.max(50,depth(pass.previousOwner)+kickOffset,second)+1;
 }
 function desired(i,target,inPossession,pressers){
  const side=sideOf(i),j=slot(i),style=styles[side],b=orient(target,side),base=bases[j];
  const onBall=side===inPossession,progress=b[0],nearSide=(b[1]<50?-1:1);
  const laneSign=base[1]<45?-1:base[1]>55?1:0;
  const sameWing=laneSign===nearSide,depth=(progress-50)*.40;
  let x=base[0]+depth+(style.line-.46)*15,y=base[1]+(b[1]-50)*.18;
  if(j===0){
   x=onBall?clamp(progress*.14,4,14):clamp(2+progress*.105,2.1,10);
   y=50+(b[1]-50)*(onBall?.12:.23);
  }else if(onBall){
   if(j===1||j===4){
    x+=sameWing?7+style.width*12:3;y=50+laneSign*(35+style.width*6);
   }else if(j===2||j===3){x=Math.min(x,progress-9);y=base[1]+(b[1]-50)*.12}
   else if(j===5){x=clamp(progress-16,23,65);y=clamp(50+(b[1]-50)*.40,26,74)}
   else if(j===6||j===7){
    x=clamp(progress+(sameWing?-3:8)+(style.direct-.5)*8,36,82);
    y=clamp(b[1]*.45+base[1]*.55+(sameWing?-nearSide*8:0),16,84);
   }else if(j===9){
    x=clamp(progress+14+style.direct*7,53,92);y=50+nearSide*(progress>66?9:-6);
   }else{
    x=clamp(progress+(sameWing?13:18),49,93);
    y=progress>69&&!sameWing?50+laneSign*13:50+laneSign*(31+style.width*10);
   }
  }else{
   const line=clamp(progress-10+style.press*4,9,47);
   if(j>=1&&j<=4){x=line+(j===1||j===4?2:0);y=50+(base[1]-50)*.78+(b[1]-50)*.28}
   else if(j<=7){x=line+9+(j===5?0:4);y=50+(base[1]-50)*.73+(b[1]-50)*.31}
   else{x=line+20+(j===9?5:0);y=50+(base[1]-50)*.56+(b[1]-50)*.22}
   if(i===pressers[0]){
    x=progress-2.0-style.press;y=b[1]+(base[1]<b[1]?-1:1)*1.8;
   }else if(i===pressers[1]){
    x=progress-7.5;y=b[1]*.72+50*.28+(base[1]<50?-3:3);
   }
  }
  const shape=formations[side];
  if(shape&&j&&i!==pressers[0]&&i!==pressers[1]){
   const assigned=shape.positions[j];
   x+=(assigned[0]-base[0])*(onBall?.83:.79);
   y+=(assigned[1]-base[1])*(onBall?.82:.74);
   if(shape.name==="3-4-2-1"&&j===5){x=onBall?clamp(progress-27,14,55):clamp(progress-10,9,47);y=50+(b[1]-50)*.18}
  }
  if(pressingGame&&j){
   const profile=profiles[i],transition=lastLoss&&now-lastLoss.at<4.2;
   if(onBall&&j>=5){
    if(profile==="runner"&&transition)x+=5.5;
    if(profile==="target"&&j>=8&&progress<70)x-=4;
    if(profile==="finisher"&&progress>72)y+=(50-y)*.20;
    if(profile==="creator"&&i!==owner&&distance(positions[i],target)<12)y+=base[1]>50?3:-3;
   }else if(!onBall&&transition&&side===lastLoss.side&&style.press>.48){
    if(i===pressers[0]){x=progress-.7;y=b[1]+(y>b[1]?1:-1)*.7}
    else if(i===pressers[1]){x=progress-4.3;y=b[1]+(50-b[1])*.28}
    else if(j<=4){x-=1.4;y=50+(y-50)*.92}
   }
  }
  return field(i,clamp(x,j===0?1:3,97),clamp(y,3.8,96.2));
 }
 function movement(kind,id,target,seconds,options,formationTarget){
  const attacking=options.attacking??sideOf(owner),defending=1-attacking;
  const markers=Array.from({length:10},(_,i)=>onSide(defending,i+1)).sort((a,b)=>distance(positions[a],target)-distance(positions[b],target));
  const upcoming=cornersAhead.find(c=>c.half===half&&c.time>now&&c.time-now<=22);
  const result=positions.map((p,i)=>{
   const pressing=i===markers[0]||i===markers[1];
   let goal=options.runs?.[i]||desired(i,pressing?target:formationTarget,attacking,markers);
   if(upcoming&&i!==id&&i!==owner&&!options.runs?.[i]){
    const until=upcoming.time-now;
    if(i===upcoming.taker){
     // Keep a wide outlet available as the attack develops. The corner taker
     // can then follow the clearance towards the flag at ordinary running pace.
     const progress=clamp((22-until)/12,0,1);
     goal=halfway(goal,orient([74+25*progress,upcoming.flank<0?3:97],upcoming.side),.65+.35*progress);
    }else if(i===upcoming.outlet){
     const progress=clamp((20-until)/11,0,1);
     goal=halfway(goal,orient([91,upcoming.flank<0?10:90],upcoming.side),progress);
    }else if(upcoming.keeperUp&&slot(i)===0&&sideOf(i)===upcoming.side){
     goal=orient([90,upcoming.flank<0?58:42],upcoming.side);
    }
   }
   if(i===id)goal=target;
   const a=card(i).attrs,isFresh=half===1&&sideOf(i)===0&&firstHalf&&home[slot(i)].id!==firstHalf[slot(i)].id;
   const elapsed=isFresh?now-halfSeconds:now;
   const recovery=1-clamp(elapsed/(2*halfSeconds),0,1)*clamp((92-a.Fysikk)/260,.025,.17);
   const keeperJoining=touchGame&&upcoming?.keeperUp&&slot(i)===0&&sideOf(i)===upcoming.side;
   const urgent=i===id||options.runs?.[i]||i===markers[0]||i===markers[1]||keeperJoining;
   const pace=(urgent?4.7+a.Fart*.041:2.9+a.Fart*.030)*recovery;
   const dist=distance(p,goal),step=clamp(seconds*pace/(dist||1),0,1);
   return halfway(p,goal,step);
  });
  // Give a supporting teammate room to take a touch, even when two runs converge.
  for(let i=0;i<22;i++)for(let j=i+1;j<Math.floor(i/11)*11+11;j++){
   const d=distance(result[i],result[j]);
   if(d<2.1){
    const wall=options.wall;
    if(wall?.includes(i)&&wall.includes(j))continue;
    const move=i===id||j!==id&&wall?.includes(i)?j:i,other=move===i?j:i;
    const dy=result[move][1]-result[other][1];result[move][1]=clamp(result[move][1]+Math.sign(dy||j-i)*Math.min(1.8,2.1-d,livePace?seconds*1.35:Infinity),2,98);
   }
  }
  return result;
 }
 function passTechnique(kind,from,to,metres,meta){
  if(kind==="innlegg"||meta?.headDelivery||meta?.overhead||meta?.keeperSet||
     meta?.play==="keeperThrow"||meta?.play==="keeperRoll")return null;
  const passer=card(owner),passing=slot(owner)===0?passer.attrs.Utspark:passer.attrs.Pasning;
  const weight=clamp((passing-60)/40,-1,1);
  const side=sideOf(owner),driven=meta?.play==="cutback"||meta?.play==="through"||meta?.play==="counter";
  let lifted=kind==="langpasning"&&metres>20;
  if(metres>25&&!driven&&!lifted){
   for(let j=1;j<11;j++){
    const cover=lane(from,to,positions[onSide(1-side,j)]);
    if(cover.t>.18&&cover.t<.82&&cover.dist<2.6){lifted=true;break}
   }
  }
  if(lifted&&!driven)return {path:"loft",speed:clamp(17+metres*.10+weight,18,24),loft:clamp(metres*.37,8,19)};
  if(driven||metres>19)return {path:"drive",speed:clamp(13.5+metres*.13+weight,14,22),loft:.48};
  return {path:"roll",speed:clamp(8.7+metres*.30+weight*.65,9,15),loft:.14};
 }
 // One frame is one football action. The receiver meets the ball at the frame's final position.
 function add(kind,id,target,duration,mode,action,options={}){
  if(duration<.00001)return;
  const start=now,previousOwner=owner;
  if(livePace&&frames.at(-1)?.restart&&id!==owner){
   options={...options,runs:{...options.runs,[owner]:positions[owner]}};
  }
  if(livePace&&mode==="tackle")options={...options,runs:{...options.runs,[previousOwner]:target}};
  // The receiving run and its nearest markers react to this pass. The rest of
  // the team shifts its shape over real time as the ball travels across it.
  const formationTarget=livePace&&shapeCenter?halfway(shapeCenter,target,-Math.expm1(-duration/2.0)):target;
  const next=movement(kind,id,target,duration,options,formationTarget);
  const from=ball.slice();
  let to=options.ballEnd||foot(next[id],sideOf(id));
  if(livePace&&!options.ballEnd){
   const step=distance(positions[id],next[id]);
   // Offer the near foot to the arriving pass. A runner carries the ball ahead.
   const source=mode==="carry"?positions[id]:from;
   const sign=mode==="carry"?1:-1;
   const dx=(next[id][0]-source[0])*1.05,dy=(next[id][1]-source[1])*.68;
   const length=Math.hypot(dx,dy),reach=mode==="carry"?clamp(step*.24,.40,.96):.64;
   if(length>.1)to=[next[id][0]+sign*reach*dx/length/1.05,next[id][1]+sign*reach*dy/length/.68];
   if(mode==="carry"&&id===previousOwner){
    const held=[next[id][0]+from[0]-positions[id][0],next[id][1]+from[1]-positions[id][1]];
    const gap=distance(held,to);
    if(gap>duration*3)to=halfway(held,to,duration*3/gap);
   }
  }
  if(options.handOffset)to=[next[id][0]+options.handOffset[0],next[id][1]+options.handOffset[1]];
  const meters=distance(from,to);
  const keeperPass=keeperDistribution&&slot(previousOwner)===0&&mode==="pass";
  const kickStrength=keeperPass?clamp((card(previousOwner).attrs.Utspark-60)*.055,-1.7,2):0;
  const technique=touchGame&&mode==="pass"?passTechnique(kind,from,to,meters,options.meta):null;
  const speed=technique?.speed??((mode==="shot"?27:kind==="innlegg"?18:kind==="langpasning"?22:15.5)+kickStrength);
  const flight=clamp((meters+.8)/speed,Math.min(.18,duration*.75),duration*.91);
  // A long passing window includes the carrier's approach. Give that time a
  // football action rather than leaving the ball motionless before the kick.
  const quick=options.meta?.play==="layoff"||options.meta?.play==="oneTwo";
  const touchTime=.095;
  const passTime=touchTime+(Math.max(meters,distance(from,positions[id]))+.9)/speed;
  const restart=livePace&&frames.at(-1)?.restart;
  if(restart&&mode==="pass"&&!options.fixedRelease&&!(continuousRestarts&&options.meta?.headDelivery)&&duration-passTime>.42){
   const time=Math.max(.35,passTime),take=add(kind,id,target,time,mode,action,{...options,fixedRelease:touchTime/time});
   const receiver=positions[id],here=orient(receiver,sideOf(id)),pressure=nearest(receiver,1-sideOf(id));
   const run=clamp(duration-time,.35,2.1)*1.8;
   const advance=orient([clamp(here[0]+(pressure.gap>3?run:run*.45),2,97),clamp(here[1]+(here[1]<50?1:-1)*run*.36,3,97)],sideOf(id));
   add("fører",id,options.carryTarget||advance,duration-time,"carry","Tar med ballen fra dødballen",{runs:options.runs,meta:{play:"firstTouch"}});
   return take;
  }
  if(livePace&&quick&&mode==="pass"&&!options.fixedRelease&&duration-passTime>.30){
   // The wall player redirects with one touch. Give spare time to the runner
   // after the return ball so neither player has to wait to hit an event mark.
   const pass=add(kind,id,target,passTime,mode,action,{...options,fixedRelease:touchTime/passTime});
   add("fører",id,target,duration-passTime,"carry","Tar returen med seg i løpet",{runs:options.runs,meta:{play:"firstTouch"}});
   return pass;
  }
  if(livePace&&mode==="pass"&&previousOwner!==id&&!options.afterApproach&&!options.fixedRelease){
   const lead=duration-flight-.32;
   const last=frames.at(-1);
   if(lead>.58&&!last?.restart){
    const base=positions[previousOwner],dx=to[0]-base[0],dy=to[1]-base[1];
    const length=Math.max(1,distance(to,base));
    const distanceToCarry=Math.min(lead*(slot(previousOwner)?3.2:1.9),length*.32);
    const step=[clamp(base[0]+dx/length*distanceToCarry,1.8,98.2),clamp(base[1]+dy/length*distanceToCarry,2,98)];
    add("fører",previousOwner,step,lead,"carry","Tar med seg ballen i pasningsretningen",{
     attacking:options.attacking,runs:{...options.runs,[id]:target},meta:{play:"firstTouch"}
    });
    return add(kind,id,target,duration-lead,mode,action,{...options,afterApproach:true});
   }
  }
  let release=options.fixedRelease??(options.meta?.header ? .035 : 1-flight/duration);
  if(touchGame&&mode==="shot"&&options.handOffset&&!options.fixedRelease&&!options.meta?.header){
   // A late-reacting keeper may stop short of his original target. Reserve
   // the flight time to both ends of his reach before scheduling his reaction.
   const k=positions[options.meta.keeper],offset=options.handOffset;
   const range=Math.max(meters,distance(from,[k[0]+offset[0],k[1]+offset[1]]));
   release=Math.min(release,clamp(1-(range+1)/28/duration,.045,.85));
  }
  let keeperRead;
  if(options.meta?.keeperSet){
   const k=options.meta.keeper,attrs=card(k).attrs;
   const delay=clamp(.17-(attrs.Refleks-55)*.002,.08,.20);
   keeperRead=clamp(release+delay/duration,release,.98);
   const maxTravel=(1-keeperRead)*duration*(4.5+attrs.Fart*.032);
   const travel=distance(positions[k],next[k]);
   if(travel>maxTravel)next[k]=halfway(positions[k],next[k],maxTravel/travel);
   if(options.handOffset)to=[next[k][0]+options.handOffset[0],next[k][1]+options.handOffset[1]];
  }
  const frame={start,end:start+duration,type:kind,mode,id,previousOwner,positions,next,from,to,action,
   ...(keeperRead!=null?{keeperRead}:{}),...(technique?{passPath:technique.path,controlSkill:card(id).attrs.Dribling??card(id).attrs.Grep}:{}),
   release,loft:technique?.loft??options.loft??(kind==="innlegg"?24:kind==="langpasning"?17:mode==="shot"?8:2),
   curve:options.curve||0,edition:2,half,homeDir:1,...(livePace?{naturalTouch:true}:{}),...options.meta};
  if(pressingGame&&sideOf(id)!==sideOf(previousOwner)&&["tackle","pass","loose"].includes(mode)){
   const recovery=lastLoss?.side===sideOf(id)&&start-lastLoss.at<4.2&&styles[sideOf(id)].press>.48;
   frame.regain=!!recovery;lastLoss={at:frame.end,side:sideOf(previousOwner)};
  }
  frames.push(frame);shapeCenter=formationTarget;positions=next;ball=to;owner=id;now=frame.end;
  return frame;
 }
 function dead(kind,id,point,duration,action,incoming=positions,runs=null){
  if(pressingGame)lastLoss=null;
  const startBall=ball,continuous=continuousRestarts&&kind!=="avspark";
  owner=id;positions=positions.slice();positions[id]=point.slice();ball=livePace?point.slice():foot(point,sideOf(id));
  let ready=positions;
  if(livePace&&kind!=="avspark"){
   // The ball is dead, but runners still check their shoulders and find space.
   // Preserve the wall and the distance opponents must give the taker.
   const side=sideOf(id),markers=[];
   ready=positions.map((start,runner)=>{
    if(runner===id)return start;
    if(runs?.[runner])return runs[runner];
    const team=sideOf(runner),d=distance(start,point);
    let goal=desired(runner,point,side,markers);
    if(team!==side&&d<10){
     const x=start[0]-point[0],y=start[1]-point[1],length=Math.max(d,.01);
     goal=[point[0]+x*10/length,point[1]+y*10/length];
    }else if(kind==="frispark"&&team!==side&&d<14)return start;
    else if(kind==="corner"||kind==="frispark"){
     // Stay in the set-piece formation. The attacking runner shows for the
     // delivery as their marker tracks toward the near or far post.
     const area=orient(start,side);
     if(area[0]<75||slot(runner)===0)return start;
     goal=orient([clamp(area[0]+(team===side?1.4:.75),1,98),clamp(area[1]+(50-area[1])*.05,3,97)],side);
    }
    const step=Math.min(1,duration*1.65/(distance(start,goal)||1));
    const at=halfway(start,goal,step);
    return [clamp(at[0],1,99),clamp(at[1],1,99)];
   });
  }
  if(continuous){
   ready=ready.map((target,runner)=>{
    if(runner===id)return point;
    const start=incoming[runner],metres=distance(start,target);
    return halfway(start,target,Math.min(1,duration*4.6/Math.max(.001,metres)));
   });
  }
  frames.push({start:now,end:now+duration,type:kind,mode:"still",id,previousOwner:id,positions:continuous?incoming:positions,next:ready,from:continuous?startBall:ball,to:ball,action,restart:true,edition:2,half,homeDir:1,...(livePace?{naturalTouch:true}:{}),...(continuous?{restartPlacement:true}:{})});
  positions=ready;shapeCenter=point;
  now+=duration;priorPasser=-1;passesInPossession=0;recentCarry=0;
 }
 function kickOff(side,duration,caption){
  resetPositions();const starter=onSide(side,7);
  for(let i=0;i<22;i++)if(i!==starter){
   const a=orient(positions[i],sideOf(i));
   a[0]=Math.min(slot(i)>=8?46:47.5,a[0]);
   if(sideOf(i)!==side&&distance(a,[50,50])<9.5)a[0]=40;
   positions[i]=orient(a,sideOf(i));
  }
  positions[onSide(side,9)]=orient([47,54],side);
  if(!livePace){dead("avspark",starter,[50,50],duration,caption);return}
  const signal=Math.min(.40,duration*.38),partner=onSide(side,9);
  dead("avspark",starter,[50,50],signal,caption);
  add("pasning",partner,orient([46.5,54],side),duration-signal,"pass","Triller i gang fra midten",{fixedRelease:.16,loft:.45});
 }
 function passCandidates(){
  const side=sideOf(owner),other=1-side,here=positions[owner],p=orient(here,side),style=styles[side],options=[];
  const markers=[nearest(here,other).id,-1],opponents=positions.slice(other*11,other*11+11);
  const line=Math.max(50,p[0],secondLastDefender(side));
  for(let j=0;j<11;j++){
   const id=onSide(side,j);if(id===owner)continue;
   if(j===0&&(p[0]>54||slot(owner)===0))continue;
   const formation=desired(id,here,side,markers),current=positions[id];
   const aim=halfway(current,formation,.39);
   const ahead=(side?-1:1);aim[0]=clamp(aim[0]+ahead*(j>=8?3.5:j>=5?1.8:.35),2,97);
   const length=distance(here,aim);if(length<3||length>62)continue;
   let danger=Infinity,interceptor=-1,cutPoint=null,space=Infinity;
   opponents.forEach((opp,k)=>{
    space=Math.min(space,distance(opp,aim));const route=lane(here,aim,opp);
    if(route.t>.13&&route.t<.91&&route.dist<danger){danger=route.dist;interceptor=onSide(other,k);cutPoint=route.point}
   });
   const advance=(aim[0]-here[0])*ahead,ideal=13+style.direct*9;
   let weight=.8+clamp(advance,-21,25)*(.044+style.direct*.034)+Math.min(space,14)*.085+Math.min(danger,10)*.10-Math.abs(length-ideal)*.045;
   if(style.channel&&style.channel!=="auto"&&advance>-4&&p[0]>25){
    const idealY=style.channel==="left"?21:style.channel==="right"?79:50;
    weight+=.80-Math.abs(orient(aim,side)[1]-idealY)*.024;
   }
   if(id===priorPasser)weight-=.65;
   if(p[0]>65&&advance<0)weight+=.48;
   if(slot(owner)===0){
    if(j<=4)weight+=1.1;
    if(keeperDistribution)weight+=clamp((card(owner).attrs.Utspark-60)*.013,-.46,.51)*clamp((length-17)/12,-.55,2.1);
   }
   if(passesInPossession>=4&&advance>7)weight+=.48;
   if(style.protecting&&advance<2&&space>6)weight+=.65;
   if(style.chasing&&advance>8)weight+=.62;
   if(pressingGame){
    const who=profiles[owner],receiver=profiles[id],turn=lastLoss&&now-lastLoss.at<4.2;
    if(who==="creator"&&advance>7&&danger>3)weight+=.34;
    if(receiver==="runner"&&turn&&advance>4&&space>3)weight+=.68;
    if(receiver==="target"&&advance>4&&space<6)weight+=.24;
    if(who==="distributor"&&length>21&&danger>4)weight+=.34;
    if(turn&&space<3&&advance<2)weight-=.32;
   }
   const offside=orient(current,side)[0]>line+1.1;
   if(offside)weight-=3.9;
   options.push({id,aim,length,space,danger,interceptor,cutPoint,offside,weight:Math.exp(clamp(weight,-2.8,4)*1.36)});
  }
  return options;
 }
 function tryCombination(options,pressure,room){
  if(room<5.4||now<nextCombination||slot(owner)===0)return false;
  const side=sideOf(owner),sideSlot=slot(owner),here=orient(positions[owner],side);
  if(here[0]<27||here[0]>82||random()>.17)return false;
  const passer=owner,style=styles[side],offsideLine=Math.max(50,here[0],secondLastDefender(side));
  // A winger can hold the defender inside while the fullback overtakes on the touchline.
  const flank=sideSlot===8?-1:sideSlot===10?1:0;
  if(flank&&here[1]*flank>50*flank+11&&random()<.60+style.width*.22){
   const back=onSide(side,flank<0?1:4),start=orient(positions[back],side);
   const outside=flank<0?8:92,target=field(back,Math.min(94,here[0]+8),outside);
   if(start[0]<=here[0]+1&&distance(positions[back],target)<23&&nearest(target,1-side).gap>3.5){
    const level=field(back,Math.min(offsideLine-1.6,here[0]+1.8),outside);
    add("fører",passer,field(passer,here[0]+2,clamp(here[1]-flank*6,7,93)),1.6,"carry","Trekker backen innover",{runs:{[back]:level},meta:{play:"overlapRun"}});
    const atRelease=orient(positions[back],side)[0];
    if(atRelease<=Math.max(50,orient(positions[owner],side)[0],secondLastDefender(side))+.3){
     add("pasning",back,target,1.9,"pass","Slipper backen rundt på utsiden",{meta:{play:"overlap"}});
     passesInPossession++;priorPasser=passer;
    }
    recentCarry=0;nextCombination=now+11;return true;
   }
  }
  if(pressure.gap>10)return false;
  const support=options.filter(c=>slot(c.id)>0&&!c.offside&&c.length>=5&&c.length<17&&c.danger>2&&c.space>2.7&&orient(positions[c.id],side)[0]>here[0]-5);
  if(!support.length)return false;
  const wall=tools.matchday.pick(support,support.map(c=>c.weight),random());
  if(pressingGame&&room>=6.3&&tryThirdPlayer(wall,options,side,here,offsideLine))return true;
  const buddy=orient(positions[wall.id],side),laneSign=buddy[1]>here[1]?-1:1;
  const stride=clamp(7.1+(card(passer).attrs.Fart-48)*.09+random()*3.2,6,14);
  const target=field(passer,clamp(here[0]+stride,4,94),clamp(here[1]+laneSign*(2.5+random()*3),5,95));
  if(nearest(target,1-side).gap<2.8)return false;
  const check=field(passer,Math.min(offsideLine-1.1,here[0]+4),clamp(here[1]+laneSign*2.7,5,95));
  add("pasning",wall.id,wall.aim,1.35,"pass","Spiller opp og går selv",{runs:{[passer]:check},meta:{play:"wallFirst"}});
  const line=Math.max(50,orient(positions[wall.id],side)[0],secondLastDefender(side));
  const checked=orient(positions[passer],side)[0];
  if(checked<=line+.3){
   const path=positions.map((p,id)=>({id,...lane(positions[wall.id],target,p)}))
    .filter(x=>sideOf(x.id)!==side&&slot(x.id)!==0&&x.t>.15&&x.t<.9).sort((a,b)=>a.dist-b.dist)[0];
   const chance=path?clamp(.45-path.dist*.09+(card(path.id).attrs.Forsvar-card(wall.id).attrs.Pasning)*.008,.03,.64):0;
   if(path&&path.dist<3.6&&random()<chance){
    add("brudd",path.id,path.point,1.15,"pass","Leser veggspillet",{attacking:side});
    priorPasser=-1;passesInPossession=0;
   }else{
    add("pasning",passer,target,1.4,"pass","Får veggpasningen i steget",{meta:{play:"oneTwo",returnRun:true}});
    priorPasser=wall.id;passesInPossession+=2;
   }
  }else{priorPasser=passer;passesInPossession++}
  recentCarry=0;nextCombination=now+12;return true;
 }
 function tryThirdPlayer(wall,options,side,here,line){
  const feeder=owner;
  const runners=options.filter(c=>c.id!==wall.id&&!c.offside&&slot(c.id)>=5&&c.space>3.2&&distance(c.aim,wall.aim)<23&&Math.abs(c.aim[1]-wall.aim[1])>5&&orient(c.aim,side)[0]>=here[0]+1);
  if(!runners.length||random()>(profiles[feeder]==="creator"?.78:.49))return false;
  const third=tools.matchday.pick(runners,runners.map(r=>r.weight*(profiles[r.id]==="runner"?1.5:1)),random()),local=orient(third.aim,side);
  const check=orient([Math.min(line-1.1,local[0]),local[1]],side),target=orient([clamp(local[0]+4.2,3,95),clamp(local[1],5,95)],side);
  add("pasning",wall.id,wall.aim,1.42,"pass","Spiller opp på feilvendt medspiller",{runs:{[third.id]:check},meta:{play:"thirdStart"}});
  const legal=orient(positions[third.id],side)[0]<=Math.max(50,orient(positions[wall.id],side)[0],secondLastDefender(side))+.3;
  if(legal){
   const defenders=positions.map((p,id)=>({id,...lane(positions[wall.id],target,p)})).filter(d=>sideOf(d.id)!==side&&d.t>.17&&d.t<.85).sort((a,b)=>a.dist-b.dist);
   const cover=defenders[0];
   if(cover&&cover.dist<3.8&&random()<clamp(.50-cover.dist*.11+(card(cover.id).attrs.Forsvar-card(wall.id).attrs.Pasning)*.006,.06,.65)){
    add("brudd",cover.id,cover.point,1.3,"pass","Bryter pasningen mot tredjemann",{attacking:side,meta:{intended:third.id}});
    priorPasser=-1;passesInPossession=0;
   }else{
    add("pasning",third.id,target,1.55,"pass","Legger av til tredjemann i fart",{meta:{play:"thirdMan",link:feeder}});
    priorPasser=wall.id;passesInPossession+=2;
   }
  }else{priorPasser=feeder;passesInPossession++}
  nextCombination=now+11;recentCarry=0;return true;
 }
 function tryTakeOn(id,marker,room){
  const side=sideOf(id),here=orient(positions[id],side),a=card(id).attrs,b=card(marker.id).attrs;
  if(slot(id)===0||room<2.4||now<nextDuel||here[0]<27||marker.gap<1||marker.gap>6)return false;
  const risk=profiles[id]==="carrier"?.63:slot(id)>=8?.37:.16;
  if(random()>risk)return false;
  const flank=here[1]<40?1:here[1]>60?-1:(positions[id][1]<positions[marker.id][1]?-1:1);
  const draw=orient([clamp(here[0]+1,3,96),clamp(here[1]-flank*2.7,3,97)],side);
  const run=orient([clamp(here[0]+5.1,3,96),clamp(here[1]+flank*4.4,3,97)],side);
  add("finte",id,draw,.47,"carry","Viser ballen én vei",{runs:{[marker.id]:draw},meta:{play:"takeOn",duelist:id,challenger:marker.id}});
  const success=clamp(.47+(a.Dribling-b.Forsvar)*.012+(a.Fart-b.Fart)*.004+(a.Fysikk-b.Fysikk)*.002,.16,.82);
  if(random()<success){
   add("fører",id,run,1.18,"carry","Skjærer forbi forsvareren",{runs:{[marker.id]:draw},meta:{play:"takeOnWon",duelist:id,challenger:marker.id}});
   recentCarry++;priorPasser=-1;
  }else{
   add("takling",marker.id,halfway(positions[id],positions[marker.id],.43),.91,"tackle","Leser finta og vinner ballen",{attacking:side,meta:{play:"takeOnStopped",duelist:id,challenger:marker.id}});
   recentCarry=0;passesInPossession=0;priorPasser=-1;
  }
  nextDuel=now+5.4;return true;
 }
 function throwIn(side,point,room){
  const taker=nearest(point,side).id;
  dead("innkast",taker,point,.65,"Gjør klar til innkast");
  const targets=[];
  for(let j=1;j<11;j++){
   const id=onSide(side,j);if(id===taker)continue;
   const candidate=positions[id],d=distance(point,candidate);
   const free=nearest(candidate,1-side).gap;
   targets.push({id,cost:Math.abs(d-9)+Math.max(0,4-free)*1.6});
  }
  targets.sort((a,b)=>a.cost-b.cost);
  const partner=targets[0].id,target=positions[partner].slice();
  target[1]=clamp(target[1],5,95);
  const duration=Math.min(room-.65,clamp(distance(point,target)/12+.22,.72,2.1));
  add("kast",partner,target,duration,"pass","Kaster inn til en medspiller",{fixedRelease:.14,loft:6,meta:{overhead:true,play:"throwIn"}});
  lastThrow=now;
 }
 function touchlineDuel(side,here,pressure,room){
  const edge=(here[1]<50?here[1]:100-here[1])*.68;
  if(room<3.6||edge>11||pressure.gap>9||now-lastThrow<9||random()>.18)return false;
  const point=[clamp(here[0]+(side?-1:1)*2.1,2,98),here[1]<50?0:100];
  const deflects=pressure.gap<4.8&&random()<.58;
  const lastTouch=deflects?pressure.id:owner,winningSide=deflects?side:1-side,taker=nearest(point,winningSide);
  if(taker.gap>11)return false;
  if(deflects)add("takling",lastTouch,halfway(here,positions[lastTouch],.45),.51,"tackle","Stikker fram en fot ved sidelinja",{attacking:side});
  const time=clamp(distance(ball,point)/10,.35,.92);
  add("utspill",lastTouch,positions[lastTouch],time,"loose",deflects?"Taklingen går ut til innkast":"Touchen går over sidelinja",{ballEnd:point,loft:.65,runs:{[taker.id]:point}});
  throwIn(winningSide,point,room-time-(deflects?.51:0));return true;
 }
 // A cross or a through ball can belong to the keeper before it becomes a
 // shot. Compare reachable positions in metres and respect the penalty area.
 function tryKeeperIntervention(side,room){
  if(!keeperGame||slot(owner)===0||room<2.8)return false;
  const from=orient(ball,side);
  if(from[0]<43||from[0]>92)return false;
  const cross=from[0]>63&&Math.abs(from[1]-50)>19;
  if(!cross&&(from[0]>79||Math.abs(from[1]-50)>25))return false;
  const keeper=onSide(1-side,0),attrs=card(keeper).attrs,set=orient(positions[keeper],side);
  if(set[0]<83||Math.abs(set[1]-50)>26)return false;
  const depth=cross?Math.min(96,set[0]-1.8):clamp(set[0]-6.2,80,89);
  const local=[depth,50+(from[1]-50)*(cross?.24:.33)],target=orient(local,side);
  const distanceToBall=distance(ball,target);
  if(distanceToBall<10||distanceToBall>52)return false;
  // A wide delivery may be claimed only inside the box. A sweeper uses his feet.
  if(cross&&(depth<84.3||set[0]<84.3||Math.abs(local[1]-50)>29))return false;
  const flight=distanceToBall/(cross?16.5:18.5),windup=cross?.24:.20;
  const control=cross?.78:.32;
  if(flight+windup+control>room)return false;
  const line=Math.max(from[0],secondLastDefender(side))+1;
  let runner=-1,gap=Infinity;
  for(let j=1;j<11;j++){
   const id=onSide(side,j);
   if(id===owner||(!cross&&orient(positions[id],side)[0]>line))continue;
   const d=distance(positions[id],target);
   if(d<gap){runner=id;gap=d}
  }
  if(runner<0||gap>(cross?25:30))return false;
  const reach=distance(positions[keeper],target);
  const keeperTime=reach/(4.8+.027*attrs.Fart)+clamp(.24-(attrs.Plassering-50)*.002,.11,.26);
  if(keeperTime>flight+.12||gap/(4.9+card(runner).attrs.Fart*.032)<keeperTime-.2)return false;
  const chance=clamp((cross?.46:.34)+(attrs.Plassering-60)*.004,.16,.64);
  if(random()>chance)return false;
  const play=cross?"keeperClaim":"keeperSweep",duration=windup+flight;
  const arrival=add(cross?"innlegg":"gjennomspill",keeper,target,duration,"pass",
   cross?"Slår inn foran mål":"Slår i bakrommet",{
    attacking:side,runs:{[runner]:target},fixedRelease:windup/duration,loft:cross?21:2.1,
    ...(cross?{handOffset:[side?.25:-.25,0]}:{}),
    meta:{play,keeper,keeperSet:true,intended:runner,...(cross?{keeperAction:"claim",handHeight:16.5}:{})}
   });
  if(cross){
   add("sikrer",keeper,positions[keeper],control,"carry","Holder innlegget i fast grep",{
    meta:{keeper,keeperAction:"claim",handHeight:arrival.handHeight}
   });
  }else{
   const awayPoint=halfway(positions[keeper],orient([92,50],side),.25);
   add("fører",keeper,awayPoint,control,"carry","Tar med ballen vekk fra spissen",{meta:{play:"sweepControl"}});
  }
  passesInPossession=0;priorPasser=-1;recentCarry=0;return true;
 }
 function keeperOutlet(room){
  const held=frames.at(-1);
  if(!keeperGame||held?.type!=="sikrer"||slot(owner)!==0||room<1)return false;
  const quality=card(owner).attrs.Utspark;
  const options=passCandidates().filter(c=>c.space>2.8&&c.danger>2.4&&!c.offside&&c.length<24+(quality-55)*.17);
  const timed=options.map(c=>{
   const roll=c.length<16,windup=roll?.26:.39;
   const flight=c.length/(roll?11:16)+.08;
   return {c,roll,windup,time:windup+flight};
  }).filter(o=>o.time<room-.06);
  if(!timed.length)return false;
  const {c,roll,windup,time}=tools.matchday.pick(timed,timed.map(o=>o.c.weight),random());
  held.outlet=true;
  const keeper=owner,play=roll?"keeperRoll":"keeperThrow";
  add("pasning",c.id,c.aim,time,"pass",roll?"Triller ut til en ledig medspiller":"Kaster forbi første pressledd",{
   fixedRelease:windup/time,loft:roll?.62:7.8,runs:{[keeper]:positions[keeper]},meta:{play,keeper}
  });
  priorPasser=keeper;passesInPossession=1;recentCarry=0;return true;
 }
 function openAction(limit){
  if(now>=72*minuteSeconds)styles=normalStyles.map((s,side)=>tools.matchday.closingStyle(s,liveScore[side]-liveScore[1-side],now/minuteSeconds));
  const side=sideOf(owner),other=1-side,here=positions[owner],local=orient(here,side),a=card(owner).attrs;
  const pressure=nearest(here,other),style=styles[side],room=limit-now;
  if(room<.42){add("fører",owner,here,room,"carry","Holder på ballen");return}
  if(keeperOutlet(room)||tryKeeperIntervention(side,room))return;
  if(livePace&&touchlineDuel(side,here,pressure,room))return;
  if(pressingGame&&tryTakeOn(owner,pressure,room))return;
  if(livePace&&room>1.55&&pressure.gap<4.1){
   const last=frames.at(-1);
   if(last?.mode==="pass"&&last.id===owner&&sideOf(last.previousOwner)===side){
    const incoming=distance(last.from,last.to)/((last.end-last.start)*(1-last.release));
    const defender=card(pressure.id).attrs.Forsvar;
    const chance=clamp(.07+(defender-a.Dribling)*.004+(incoming-14)*.007+(3-pressure.gap)*.025,.015,.32);
    if(random()<chance){
     const loose=halfway(here,positions[pressure.id],.57);
     add("tungtouch",owner,here,.38,"loose","Førstetouchen går litt for langt",{ballEnd:loose,loft:.6,attacking:side});
     add("brudd",pressure.id,loose,.57,"loose","Snapper opp den løse ballen",{attacking:side,loft:.4,meta:{play:"pressWin"}});
     priorPasser=-1;passesInPossession=0;recentCarry=0;return;
    }
   }
  }
  const carryChance=clamp(.24+(a.Dribling-60)*.006+(pressure.gap-5)*.021-recentCarry*.21,.07,.63);
  const options=passCandidates().filter(c=>c.length/(c.length>31?21:17)+.25<room&&!(combinations&&c.offside&&room<5));
  if(combinations&&tryCombination(options,pressure,room))return;
  if(!options.length||(slot(owner)!==0&&random()<carryChance)){
   const sign=side?-1:1,step=clamp(pressure.gap*.7+3+random()*5,4,13);
   const target=[clamp(here[0]+sign*(local[0]>86?-2:step),3,96),clamp(here[1]+(here[1]-positions[pressure.id][1])*.18+(random()-.5)*7,4,96)];
   const duration=Math.min(room,1.35+random()*1.25);
   const take=pressure.gap<7.5&&random()<clamp(.34+(card(pressure.id).attrs.Forsvar-a.Dribling)*.012+styles[other].press*.13,.09,.69);
   const touchline=here[1]<10?0:here[1]>90?100:null;
   if(take&&touchline!==null&&room>3.7&&random()<.63){
    const point=[clamp(here[0]+sign*(random()*5-1),3,97),touchline];
    add("klarering",pressure.id,here,.72,"pass","Setter inn taklingen",{attacking:side});
    add("utspill",pressure.id,here,1.05,"loose","Ballen går over sidelinja",{ballEnd:point,attacking:other});
    const taker=nearest(point,side).id;
    if(livePace)throwIn(side,point,room-1.77);
    else dead("innkast",taker,point,1.12,"Innkast fra sidelinja");
   }else if(take){
    add("takling",pressure.id,halfway(here,positions[pressure.id],.39),duration,"tackle","Vinner skulderduellen",{attacking:side});
    passesInPossession=0;recentCarry=0;priorPasser=-1;
   }else{add("fører",owner,target,duration,"carry",pressure.gap<7?"Drar seg forbi presset":"Tar meter med ballen");recentCarry++}
   return;
  }
  const choice=tools.matchday.pick(options,options.map(o=>o.weight),random()),previous=owner;
  const long=choice.length>31,blocked=choice.interceptor>=0&&choice.danger<4.2;
  const passingSkill=keeperDistribution&&slot(owner)===0?a.Utspark:a.Pasning;
  const chance=clamp(.37-choice.danger*.055+(card(choice.interceptor<0?pressure.id:choice.interceptor).attrs.Forsvar-passingSkill)*.008+(pressure.gap<4?.1:0),.035,.74);
  const duration=Math.min(room,clamp(.45+choice.length/(long?16:14)+random()*.48,1.05,3.6));
  if(!continuousRestarts&&choice.offside&&room>duration+1.25){
   add("pasning",choice.id,choice.aim,duration,"pass","Prøver bakrommet");
   const spot=positions[choice.id].slice(),defender=nearest(spot,other).id;
   dead("offside",defender,spot,1.1,"Offside · frispark til forsvaret");
  }else if(blocked&&random()<chance){
   add("brudd",choice.interceptor,choice.cutPoint,duration,"pass","Leser pasningsbanen",{attacking:side,runs:livePace?{[choice.id]:choice.aim}:undefined,meta:livePace?{intended:choice.id}:undefined});
   passesInPossession=0;priorPasser=-1;
  }else{
   const reverse=(choice.aim[0]-here[0])*(side?-1:1)<-5;
   const text=slot(previous)===0?"Setter i gang fra keeper":long?"Vender spillet":reverse?"Spiller seg ut av press":choice.id===priorPasser?"Får ballen tilbake på én touch":"Spiller langs bakken";
   const prior=frames.at(-1),exempt=prior?.restart&&["innkast","corner","målspark"].includes(prior.type);
   const pass=add(long?"langpasning":"pasning",choice.id,choice.aim,duration,"pass",text,{curve:long?(random()-.5)*2:0,meta:{play:slot(previous)===0?"distribution":long?"switch":reverse?"recycle":choice.id===priorPasser?"oneTwo":null}});
   if(continuousRestarts&&!exempt&&room-duration>1.15&&beyondLineAtRelease(pass,side)){
    const spot=positions[choice.id].slice(),defender=nearest(spot,other).id;
    dead("offside",defender,spot,1.1,"Assistenten vinker for offside");
    recentCarry=0;return;
   }
   passesInPossession++;priorPasser=previous;
  }
  recentCarry=0;
 }
 function fill(end){while(end-now>.00001)openAction(end)}
 function regain(side,seconds){
  if(sideOf(owner)===side)return;
  const id=nearest(positions[owner],side).id;
  add("brudd",id,halfway(positions[owner],positions[id],.5),seconds,"pass","Går foran og bryter pasningen",{attacking:1-side});
  priorPasser=-1;passesInPossession=0;recentCarry=0;
 }
 function prepareSetPiece(side,pattern,flank,taker,shooter,marker,spot){
  // Set pieces have a dead-ball camera cut and an explicit, stationary starting ball.
  positions=positions.slice();
  const area=pattern==="corner"?[99.2,flank<0?1:99]:spot;
  for(let i=0;i<22;i++){
   const attacking=sideOf(i)===side,j=slot(i);
   const x=attacking?[5,58,77,80,54,67,81,75,85,88,84][j]:[97,91,92,91,92,81,86,80,75,52,66][j];
   const y=[50,17,40,59,81,53,65,35,22,47,75][j]+(random()-.5)*5;
   positions[i]=orient([x,clamp(y,3,97)],side);
  }
  positions[taker]=orient(area,side);
  if(pattern==="corner"){positions[shooter]=orient([85,flank<0?56:44],side);positions[marker]=orient([89,flank<0?55:45],side)}
  else if(livePace){
   const dx=(100-area[0])*1.05,dy=(50-area[1])*.68,r=Math.max(.1,Math.hypot(dx,dy));
   const along=Math.min(9.45,r-.3);
   for(const [index,j] of [2,3,5].entries()){
    const across=(index-1)*1.05;
    const x=area[0]+(along*dx-across*dy)/r/1.05,y=area[1]+(along*dy+across*dx)/r/.68;
    positions[onSide(1-side,j)]=orient([clamp(x,1,99),clamp(y,2,98)],side);
   }
  }else{for(const [index,j] of [2,3,5].entries())positions[onSide(1-side,j)]=orient([86+(index-1)*.3,area[1]+(50-area[1])*.34+index*2.15],side)}
  return orient(area,side);
 }
 function approachRestart(side,pattern,flank,spot,until,taker,shooter,outlet,blocker){
  const budget=until-now;
  if(budget<1.6)return null;
  const other=1-side,toField=(x,y)=>orient([x,y],side);
  if(pattern==="corner"){
   const channel=toField(89,flank<0?14:86),out=toField(100.6,flank<0?4:96);
   const defender=nearest(channel,other).id,runner=nearest(channel,side).id;
   const anticipated=distance(positions[defender],out);
   const clearance=clamp(anticipated/20+.20,.65,budget*.62);
   const chase=budget-clearance,press={[runner]:channel};
   if(continuousRestarts){
    press[shooter]=spot;
    press[taker]=toField(99.2,flank<0?1:99);
    if(outlet!=null)press[outlet]=toField(91,flank<0?10:90);
   }
   if(owner===defender){
    add("fører",defender,channel,chase,"carry","Løper mot egen dødlinje under press",{runs:press});
   }else{
    const defendingPass=sideOf(owner)===other;
    add(defendingPass?"pasning":"brudd",defender,channel,chase,"pass",defendingPass?"Støttepasning under press":"Kommer først på ballen ute i kanalen",{runs:press,attacking:sideOf(owner)});
   }
   add("tilcorner",defender,positions[defender],until-now,"loose","Klarerer over egen dødlinje",{ballEnd:out,attacking:other,loft:4.5,runs:continuousRestarts?press:undefined,meta:{play:"cornerWon"}});
   return null;
  }
  const who=continuousRestarts&&!touchGame?shooter:nearest(spot,side).id,marker=nearest(spot,other).id,duel=Math.min(.75,budget*.24);
  const mode=owner===who?"carry":"pass",type=owner===who?"fører":sideOf(owner)===side?"pasning":"brudd";
  const cover={};
  if(touchGame&&pattern==="freeKick"){
   const shape=freeKickSetup(side,spot,blocker,onSide(other,0));
   for(const id of shape.wall)cover[id]=shape.runs[id];
   cover[shooter]=spot;
  }
  add(type,who,spot,budget-duel,mode,"Utfordrer foran feltet",{runs:{...cover,[marker]:spot},attacking:sideOf(owner),carryTarget:touchGame?spot:null});
  const contact=positions[who];
  add("felt",who,contact,until-now,"carry","Får frispark etter duellen",{runs:{[marker]:contact},meta:{play:"fouled"}});
  return positions[who].slice();
 }
 function freeKickSetup(side,point,marker,keeper){
  const spot=orient(point,side),near=spot[1]<50?-1:1;
  const dx=(100-spot[0])*1.05,dy=(50+near*2.7-spot[1])*.68;
  const length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length;
  const offset=(ahead,across)=>orient([clamp(spot[0]+(ahead*ux-across*uy)/1.05,.8,99.2),
   clamp(spot[1]+(ahead*uy+across*ux)/.68,1,99)],side);
  const runs={},wall=[],other=1-side;
  for(let j=1;j<11;j++){
   const id=onSide(other,j),at=positions[id],d=distance(at,point);
   if(d<9.5&&d>.01){
    const clear=halfway(point,at,9.5/d);
    runs[id]=[clamp(clear[0],1,99),clamp(clear[1],1,99)];
   }else runs[id]=at;
  }
  for(const across of [0,-1.12,1.12]){
   const station=offset(9.55,across);
   let best=null,least=Infinity;
   for(let j=1;j<11;j++){
    const id=onSide(other,j),d=distance(positions[id],station);
    if(!wall.includes(id)&&d<least){best=id;least=d}
   }
   const member=across===0&&marker!=null?marker:best;
   wall.push(member);runs[member]=station;
  }
  runs[keeper]=orient([98.3,50-near*2.35],side);
  return {runs,wall,back:offset(-2.65,-near*1.35),plant:offset(-.42,-near*.20)};
 }
 function finishFreeKick(shot){
  const dx=(shot.to[0]-shot.from[0])*1.05,dy=(shot.to[1]-shot.from[1])*.68;
  const length=Math.hypot(dx,dy)||1;
  let low=0,high=0,loft=21;
  for(const id of shot.wall){
   const start=shot.positions[id],along=clamp(lane(shot.from,shot.to,start).t,.08,.92);
   const phase=shot.release+(1-shot.release)*along;
   const body=halfway(start,shot.next[id],phase),x=(body[0]-shot.from[0])*1.05,y=(body[1]-shot.from[1])*.68;
   const across=(dx*y-dy*x)/length,arc=Math.sin(Math.PI*along);
   high=Math.max(high,(across+2.25)/arc);low=Math.min(low,(across-2.25)/arc);
   if(Math.abs(across)<3)loft=Math.max(loft,22/arc);
  }
  const bend=high< -low?high:low;
  if(shot.freeKickRoute==="around"&&Math.abs(bend)>7)shot.freeKickRoute="over";
  if(shot.freeKickRoute==="over"){
   shot.loft=clamp(loft,21,39);shot.curve=0;
  }else if(shot.freeKickRoute==="around"){
   shot.freeKickBend=Math.sign(bend||1)*Math.max(3,Math.abs(bend));shot.curve=0;
  }
  const centre=shot.wall[0],contact=shot.finish==="block"?1:lane(shot.from,shot.to,shot.positions[centre]).t;
  shot.wallPeak=shot.start+(shot.end-shot.start)*(shot.release+(1-shot.release)*contact);
 }
 function takePenalty(side,shooter,marker,keeper,end,info){
  const field=(x,y)=>orient([x,y],side),spot=orient(info.spot,side),channel=field(88,50+info.flank*12);
  const plan=positions.map((point,i)=>{
   if(i===shooter)return spot;
   if(i===keeper)return field(100,50);
   const local=orient(point,side),y=clamp(local[1],5,95);
   const arc=Math.sqrt(Math.max(0,9.3**2-((y-50)*.68)**2))/1.05;
   return field(Math.min(local[0],83.5,info.spot[0]-arc-.4),y);
  });
  const remain=end-now,whistle=end-Math.min(5.5,remain*.45);
  const approach={...plan,[shooter]:channel,[marker]:channel};
  if(whistle-now>1.3){
   const contactTime=Math.min(.65,(whistle-now)*.18);
   add(owner===shooter?"fører":sideOf(owner)===side?"pasning":"brudd",shooter,channel,whistle-now-contactTime,owner===shooter?"carry":"pass","Bryter inn i straffefeltet",{runs:approach,attacking:sideOf(owner)});
   add("felt",shooter,channel,whistle-now,"carry","Felles i feltet. Dommeren peker på merket!",{runs:approach,meta:{play:"penaltyWon"}});
  }
  // During the stoppage the taker retrieves the ball, the keeper sets on
  // the line and the remaining twenty players leave the area at running pace.
  const incoming=positions,setup=end-now-.75;
  const place=Math.max(.2,setup*.7);
  const ready=incoming.map((p,i)=>{
   const d=distance(p,plan[i]);return halfway(p,plan[i],Math.min(1,place*7/Math.max(.001,d)));
  });
  ready[shooter]=spot;
  const placed=spot.slice(),startBall=ball.slice();
  frames.push({start:now,end:now+place,type:"straffe",mode:"still",id:shooter,previousOwner:shooter,positions:incoming,next:ready,from:startBall,to:placed,action:"Legger ballen på elleve meter",restart:true,restartPlacement:true,edition:2,naturalTouch:true,half,homeDir:1,play:"penaltySetup"});
  positions=ready;now+=place;owner=shooter;ball=placed;shapeCenter=placed;
  const waiting=end-now-.75;
  if(waiting>.001){
   const mark=positions.map((p,i)=>{const d=distance(p,plan[i]);return halfway(p,plan[i],Math.min(1,waiting*7/Math.max(.001,d)))});
   frames.push({start:now,end:now+waiting,type:"straffe",mode:"still",id:shooter,previousOwner:shooter,positions,next:mark,from:placed,to:placed,action:"Keeperen venter på streken",edition:2,naturalTouch:true,half,homeDir:1,play:"penaltyReady"});
   now+=waiting;positions=mark;
  }
 }
 // Set along the line from the centre of goal to the striker. On a
 // breakaway the keeper can narrow the angle before the shot is struck.
 function keeperSetPoint(side,spot,pattern,keeper){
  const oneOnOne=pattern==="through"||pattern==="counter";
  const placement=clamp((card(keeper).attrs.Plassering-45)/40,0,1);
  const depth=oneOnOne?clamp((100-spot[0])*.42,3.8,7.2)+placement:
   pattern==="distance"||pattern==="freeKick"?2.4+placement*.6:2+placement*.45;
  const fraction=Math.min(.65,depth/Math.max(1,100-spot[0]));
  return orient([100-depth,50+(spot[1]-50)*fraction],side);
 }
 // Reserve the unused post and a cutback lane for two different runners.
 // Their markers approach from the goal side. Everyone still travels through
 // the same movement limiter as the player on the ball.
 function boxSupport(side,shooter,provider,marker,spot,flank){
  const early={},delivery={},runners=[],taken=new Set([shooter,provider,marker]);
  const post=spot[1]>51?-1:spot[1]<49?1:-flank;
  const lanes=[[94,50+post*8],[80,50+flank*6]];
  for(let n=0;n<lanes.length;n++){
   const [x,y]=lanes[n],target=orient([x,y],side);
   let runner,defender,best=Infinity;
   for(const j of [9,8,10,7,6,5]){
    const id=onSide(side,j);if(taken.has(id))continue;
    const cost=distance(positions[id],target)+(n===1&&j>=8?3:0);
    if(cost<best){runner=id;best=cost}
   }
   best=Infinity;
   const guarded=orient([x+2.2,50+(y-50)*.78],side);
   for(const j of [2,3,1,4,5,6]){
    const id=onSide(1-side,j);if(taken.has(id))continue;
    const cost=distance(positions[id],guarded);
    if(cost<best){defender=id;best=cost}
   }
   taken.add(runner);taken.add(defender);runners.push(runner);
   early[runner]=orient([x-(n===0?8:4),y+(n===0?post*6:flank*3)],side);
   early[defender]=orient([x-3,50+(y-50)*.6],side);
   delivery[runner]=target;delivery[defender]=guarded;
  }
  return {early,delivery,runners};
 }
 function keeperSave(side,shooter,keeper,info,pattern){
  const start=orient(ball,side),set=orient(positions[keeper],side);
  const tight=(pattern==="through"||pattern==="counter")&&distance(positions[shooter],positions[keeper])<15;
  const depth=clamp(set[0]-(tight?.85:0),Math.min(99,start[0]+1.2),99.2);
  const t=clamp((depth-start[0])/Math.max(.5,100-start[0]),0,1);
  const lineY=start[1]+(info.targetY-start[1])*t;
  const across=(lineY-set[1])*.68;
  const kind=tight?"spread":info.parry?"parry":Math.abs(across)>1.35?"dive":"catch";
  const skill=clamp((card(keeper).attrs.Rekkevidde-45)/40,0,1);
  const reach=clamp(Math.abs(across)*.63,.18,.85+skill*.45);
  const lean=Math.sign(across)*reach;
  // The keeper's feet finish inside the line of the ball. His hands cover
  // the last stretch, including when a short rebound limits his travel.
  return {target:orient([depth,lineY-lean/.68],side),
   contact:[(side?1:-1)*.38,(side?-1:1)*lean/.68],
   height:kind==="spread"?4.5:kind==="catch"?11:7+info.variation*7,kind};
 }
 // Find the first player who can reach the moving rebound. A scheduled
 // follow-up has a named shooter, so its supporting run starts before the shot.
 function chaseRebound(shot,side,info){
  const origin=orient(ball,side),v=info.variation;
  const required=info.reboundSlot==null?null:onSide(side,info.reboundSlot);
  const parry=shot.finish==="save",woodwork=shot.finish==="post";
  const out=origin[1]===50?info.flank:Math.sign(origin[1]-50);
  const speed=parry?8+4*v:woodwork?10+5*v:6+4*v;
  const drag=parry?.85:woodwork?.66:1.05;
  const players=positions.map((start,id)=>{
   const a=card(id).attrs,reading=slot(id)===0?a.Plassering:sideOf(id)===side?a.Dribling:a.Forsvar;
   const reaction=clamp(.24-(reading-55)*.002,.13,.30)+(id===shot.id?.17:0);
   return {id,start,reaction,pace:(4.7+a.Fart*.041)*.82};
  });
  const arrival=(player,point)=>player.reaction+distance(player.start,point)/player.pace;
  const horizon=Math.min(required===null?3:2.55,(half+1)*halfSeconds-now);
  let dx=woodwork?-.90:parry?-.46:-.72,dy=out*Math.sqrt(1-dx*dx);
  if(required!==null){
   const target=orient(positions[required],side);
   const x=(target[0]-origin[0])*1.05,y=(target[1]-origin[1])*.68;
   const length=Math.hypot(x,y);
   if(length>2){dx=dx*.30+x/length*.70;dy=dy*.30+y/length*.70}
  }
  const length=Math.hypot(dx,dy)||1;
  function pointAt(t){
   const travel=speed*-Math.expm1(-drag*t)/drag;
   return orient([clamp(origin[0]+dx/length*travel/1.05,1,99),clamp(origin[1]+dy/length*travel/.68,2,98)],side);
  }
  const eligible=required===null?players:[players[required]];
  let point,winner,duration;
  for(let t=.45;;t+=.10){
   duration=Math.min(t,horizon);point=pointAt(duration);
   winner=eligible.reduce((best,p)=>arrival(p,point)<arrival(best,point)?p:best);
   if(arrival(winner,point)<=duration||duration>=horizon)break;
  }
  // An unusually deep runner may only reach the near edge of the projected
  // landing area within the available time. Deflect toward that reachable foot.
  const gap=distance(winner.start,point),reach=Math.max(0,duration-winner.reaction)*winner.pace;
  if(gap>reach)point=halfway(winner.start,point,reach/gap);
  const rivals=players.filter(p=>sideOf(p.id)!==sideOf(winner.id));
  const challenger=rivals.reduce((best,p)=>arrival(p,point)<arrival(best,point)?p:best);
  const margin=distance(challenger.start,point);
  const challenge=halfway(point,challenger.start,Math.min(1,1.35/Math.max(.01,margin)));
  const height=parry?(shot.handHeight??11):(shot.impactHeight??0);
  const plant=halfway(point,winner.start,Math.min(1,.48/Math.max(.01,distance(winner.start,point))));
  add("retur",winner.id,plant,duration,"loose","Begge lag jakter på returen",{
   ballEnd:point,attacking:side,runs:{[challenger.id]:challenge},
   meta:{play:"secondBall",sourceMinute:shot.chance[0],challenger:challenger.id,
    deflection:shot.finish,drag,startHeight:height,
    ...(parry?{parry:true,keeper:shot.keeper,keeperAction:shot.keeperAction,handHeight:height}:{})}
  });
 }
 function attack(chance){
  const [minute,visiting,result,pattern,finisher,info]=chance,side=Number(visiting),other=1-side;
  const end=minute*minuteSeconds,limit=end-now;
  const penalty=pattern==="penalty",setPiece=pattern==="corner"||pattern==="freeKick"||penalty;
  const setPieceLead=touchGame&&pattern==="freeKick"?7.6:livePace?(pattern==="corner"&&info.recipe==="Kort corner"?7.2:4.7):9.5;
  const buildUp=livePace?(pattern==="counter"?12.5:pattern==="through"?14.5:15.5)+info.variation*2:16.5+info.variation*3;
  const lead=Math.min(limit,setPiece?setPieceLead:buildUp);
  const before=livePace&&setPiece?Math.min(penalty?12:pattern==="corner"?7:8,Math.max(0,limit-lead)):0;
  fill(end-lead-before);
  const shooter=onSide(side,finisher),provider=onSide(side,info.supplier??finisher),marker=onSide(other,info.marker),keeper=onSide(other,0);
  let short=pattern==="corner"&&info.recipe==="Kort corner"?onSide(side,continuousRestarts?
   cornerOutlet(info.flank,info.supplier,finisher):[7,8,10].find(j=>j!==finisher&&j!==info.supplier)):null;
  const blocker=result==="block"?marker:null;
  const actualFoul=before&&!penalty?approachRestart(side,pattern,info.flank,orient(info.spot,side),end-lead,provider,shooter,short,blocker):null;
  const p=(x,y)=>orient([x,y],side),flank=info.flank,near=flank<0;
  const [shotX,shotY]=info.spot;
  const shotPosition=p(shotX,shotY),keeperPosition=keeperGame&&!penalty?keeperSetPoint(side,info.spot,pattern,keeper):p(97,50+(shotY-50)*.28);
  const goalSide=p(shotX+3.8,shotY+(50-shotY)*.18);
  const support=keeperGame&&["cross","cutback","corner"].includes(pattern)?boxSupport(side,shooter,provider,marker,info.spot,flank):null;
  const prepRuns={...support?.early,[shooter]:shotPosition,[keeper]:keeperPosition,[marker]:goalSide};
  const followUp=touchGame&&info.reboundSlot!=null?onSide(side,info.reboundSlot):null;
  const followRun=followUp!==null&&followUp!==shooter?{[followUp]:p(91.5,50+Math.sign(info.targetY-50)*9)}:{};
  Object.assign(prepRuns,followRun);
  let freeKick=null;
  if(penalty){
   takePenalty(side,shooter,marker,keeper,end,info);
  }else if(pattern==="rebound"){
   add("fører",shooter,shotPosition,Math.max(.4,end-now-.85),"carry","Samler returen før forsvaret får ryddet",{runs:{[marker]:goalSide,[keeper]:keeperPosition},meta:{play:"rebound"}});
  }else if(pattern==="corner"||pattern==="freeKick"){
   const taker=pattern==="corner"?provider:shooter;
   const incoming=positions;
   const stagedKick=touchGame&&pattern==="freeKick"&&end-now>=3.3;
   const point=stagedKick?(actualFoul||shotPosition):prepareSetPiece(side,pattern,flank,taker,shooter,marker,actualFoul?orient(actualFoul,side):info.spot);
   if(stagedKick)freeKick=freeKickSetup(side,point,blocker,keeper);
   if(info.keeperUp&&slot(shooter)!==0)positions[onSide(side,0)]=p(88,near?60:40);
   if(livePace&&pattern==="corner"&&info.recipe==="Kort corner"){
    positions[short]=p(91,near?10:90);
   }
   dead(pattern==="corner"?"corner":"frispark",taker,point,Math.min(2.1,(end-now)*.30),info.keeperUp?"Keeperen er med opp!":pattern==="corner"?"Legger ballen ved cornerflagget":"Stiller opp til frispark",incoming,freeKick?.runs);
   if(pattern==="corner"){
    const assistTarget=shotPosition;
    if(continuousRestarts&&short!=null&&distance(positions[short],point)>18){
     // After a quick change of ends the planned outlet may still be tracking
     // back. Use an available teammate or deliver directly into the area.
     let closest=18;short=null;
     for(let j=1;j<11;j++){
      const option=onSide(side,j);
      if(option===shooter||option===taker)continue;
      const gap=distance(positions[option],point);
      if(gap<closest){short=option;closest=gap}
     }
    }
    if(short!=null){
     add("pasning",short,p(92,near?12:88),1.3,"pass","Tar den kort",{runs:prepRuns});
     add("pasning",provider,p(91,near?15:85),1.4,"pass","Får ballen tilbake",{runs:prepRuns});
    }
    const runs={...support?.delivery,...followRun,[keeper]:keeperPosition,[marker]:goalSide};
    if(info.keeperUp)runs[onSide(side,0)]=p(92,near?58:42);
    add("innlegg",shooter,assistTarget,Math.max(.7,end-now-1),"pass","Skrur corneren inn i feltet",{loft:30,curve:flank*2.5,runs,meta:{...(support?{boxRunners:support.runners}:{}),headDelivery:true,play:info.keeperUp?"keeperUp":null}});
   }else if(freeKick){
    const remain=end-now,shotTime=Math.min(remain*.52,clamp(distance(point,p(100,info.targetY))/24+.18,.72,3.1));
    const approach=Math.min(.83,(remain-shotTime)*.46);
    const setup={ballEnd:point,runs:freeKick.runs,wall:freeKick.wall};
    add("frisparktilløp",shooter,freeKick.back,remain-shotTime-approach,"still","Muren stiller opp",{
     ...setup,meta:{play:"freeKickSteps",wall:freeKick.wall}});
    add("frisparktilløp",shooter,freeKick.plant,approach,"still","Tar sats mot ballen",{
     ...setup,meta:{play:"freeKickRun",wall:freeKick.wall}});
   }else add("fører",shooter,point,Math.max(.2,end-now-1.25),"carry","Venter på fløyta");
  }else{
   regain(side,Math.min(2.1,(end-now)*.15));
   const wide=p(pattern==="cutback"?94:pattern==="cross"?82:pattern==="counter"?50:65,near?15:85);
   const serve=pattern==="through"?p(64,near?39:61):pattern==="distance"?p(73,near?25:75):wide;
   const runs={...prepRuns,[provider]:serve},budget=end-now;
   const link=onSide(side,[5,7,6,3].find(j=>j!==finisher&&j!==info.supplier&&onSide(side,j)!==owner));
   const origin=orient(positions[owner],side),stepX=clamp(origin[0]+13,32,70);
   const boxWall=combinations&&(pattern==="through"||pattern==="distance")&&info.variation>.52;
   const overlap=combinations&&(pattern==="cross"||pattern==="cutback")&&info.variation<.42;
   const thirdRun=pressingGame&&budget>=7.4&&owner!==provider&&owner!==link&&!overlap&&
    (pattern==="through"||pattern==="cutback"||pattern==="counter")&&info.variation>.23&&info.variation<.68;
   if(thirdRun){
    const initiating=owner,point=orient(positions[link],side),depth=clamp(point[0]+5,38,77),inside=p(depth,near?38:62);
    const launch=orient(positions[provider],side),checking=p(Math.min(launch[0]+2,secondLastDefender(side)-1),near?29:71);
    add("pasning",link,inside,budget*.22,"pass","Finner feilvendt støtte mellom leddene",{runs:{...prepRuns,[provider]:checking},meta:{play:"thirdStart"}});
    const outlet=pattern==="cutback"?p(86,near?16:84):p(clamp(depth+13,60,82),near?32:68);
    add("pasning",provider,outlet,budget*.24,"pass","Setter opp tredjemann på utsiden av presset",{runs:prepRuns,meta:{play:"thirdMan",link:initiating}});
    if(budget>=11)add("fører",provider,halfway(positions[provider],serve,.45),budget*.13,"carry","Tar med ballen inn i rommet",{runs:prepRuns});
   }else if(livePace&&budget<12){
    // In transition there is time for an outlet and a final ball. Keep the receiver running through both.
    const outlet=halfway(positions[provider],serve,.45),seconds=budget*.29;
    if(owner===provider)add("fører",provider,outlet,seconds,"carry","Driver inn i ledig rom",{runs:prepRuns});
    else add("pasning",provider,outlet,seconds,"pass","Spiller ut av gjenvinningspresset",{runs:prepRuns});
   }else if(boxWall){
    const pocket=p(65,near?43:57),returnPoint=p(70,near?33:67);
    if(owner===provider)add("fører",provider,serve,budget*.19,"carry","Fører frem mellom leddene",{runs});
    else add("pasning",provider,serve,budget*.19,"pass","Spiller opp mellom leddene",{runs});
    add("pasning",shooter,pocket,budget*.23,"pass","Opp på spissens fot",{runs:{[provider]:returnPoint,[marker]:goalSide,[keeper]:keeperPosition},meta:{play:"wallFirst"}});
    add("pasning",provider,returnPoint,budget*.19,"pass","Legger av og løper videre",{runs:{[shooter]:p(76,near?42:58),[keeper]:keeperPosition,[marker]:goalSide},meta:{play:"layoff"}});
   }else if(overlap){
    const wideSlot=(near?[8,1,7,6]:[10,4,6,7]).find(j=>j!==finisher&&j!==info.supplier&&onSide(side,j)!==owner);
    const winger=onSide(side,wideSlot),inside=p(70,near?25:75),takeover=p(83,near?10:90);
    add("pasning",winger,inside,budget*.22,"pass","Setter opp kanten",{runs:{...prepRuns,[provider]:p(71,near?9:91)}});
    add("fører",winger,p(75,near?33:67),budget*.16,"carry","Trekker forsvareren innover",{runs:{...prepRuns,[provider]:p(77,near?10:90)},meta:{play:"overlapRun"}});
    add("pasning",provider,takeover,budget*.23,"pass","Slipper overlappen på utsiden",{runs:prepRuns,meta:{play:"overlap"}});
   }else{
    add("pasning",link,p(stepX,clamp(origin[1]*.45+26,22,77)),budget*.19,"pass","Finner støtte i mellomrommet",{runs});
    add(pattern==="counter"?"langpasning":"pasning",provider,serve,budget*.23,"pass",
     pattern==="counter"?"Slår tidlig ut av presset":pattern==="cross"||pattern==="cutback"?"Frispiller kanten":"Spiller forbi første pressledd",{runs});
    const runTarget=pattern==="cutback"?p(94,near?18:82):pattern==="cross"?p(86,near?14:86):p(pattern==="distance"?79:68,near?37:63);
    add("fører",provider,runTarget,budget*.19,"carry",pattern==="cutback"?"Går helt ned mot dødlinja":"Trekker en motspiller ut",{runs:prepRuns});
   }
   const isCross=pattern==="cross",deliveryEnd=pattern==="through"||pattern==="counter"?p(79,near?40:60):shotPosition;
   const extra=pattern==="through"||pattern==="counter"?budget*(livePace&&budget<12?.12:.15):0;
   const last=livePace?clamp(distance(positions[shooter],p(100,info.targetY))/24+.18,.78,1.8):Math.max(.56,Math.min(1.25,budget*.095));
   add(isCross?"innlegg":"pasning",shooter,deliveryEnd,Math.max(.15,end-now-last-extra),"pass",tools.matchday.patternNames[pattern],
    {loft:isCross?26:pattern==="through"?3:1.9,curve:isCross?flank*2.2:0,meta:{...(support?{boxRunners:support.runners}:{}),headDelivery:info.header,play:boxWall?"oneTwo":pattern,returnRun:boxWall},runs:{...support?.delivery,...followRun,[keeper]:keeperPosition,[marker]:goalSide}});
   if(extra)add("fører",shooter,shotPosition,extra,"carry","Løper inn alene mot keeper",{runs:{[keeper]:keeperGame?keeperPosition:p(93,50+(shotY-50)*.33)}});
  }
  const strikeDuration=end-now;
  const endY=info.targetY;
  const shotTarget=p(result==="goal"?100.6:result==="wide"?101.1:100,endY);
  const kind={goal:"mål",wide:"utenfor",save:"redning",block:"blokk",post:"stolpe"}[result];
  const id=result==="save"?keeper:result==="block"?marker:shooter;
  let destination=positions[shooter];
  if(result==="save")destination=p(96.4,clamp(endY,44.9,55.1));
  if(result==="block")destination=halfway(positions[shooter],p(100,endY),.29);
  const opts={attacking:side,loft:info.header?9:pattern==="freeKick"?18:9,curve:pattern==="freeKick"?flank*3.2:flank*.35,
   meta:{chance,header:info.header,shooter,assistant:info.supplier==null?null:provider,keeper,finish:result}};
  if(keeperGame&&!penalty){
   opts.meta.keeperSet=true;
   if(support)opts.runs={...support.delivery};
   if(result!=="save"){
    const set=orient(positions[keeper],side);
    opts.runs={...opts.runs,[keeper]:p(set[0],clamp(set[1]+(endY-set[1])*.54,43,57))};
   }
  }
  if(keeperGame&&result==="save"&&!penalty){
   const save=keeperSave(side,shooter,keeper,info,pattern);
   destination=save.target;opts.handOffset=save.contact;
   opts.meta.keeperAction=save.kind;opts.meta.handHeight=save.height;
  }
  if(penalty){
   opts.fixedRelease=.17;opts.loft=info.high?13:3;opts.runs={[keeper]:p(98.8,50+info.dive*4.5)};opts.meta.play="penaltyKick";
   if(result==="save")destination=p(98.8,clamp(endY,44.9,55.1));
  }
  if(result==="goal"||result==="wide"||result==="post")opts.ballEnd=shotTarget;
  if(touchGame){
   opts.runs={...opts.runs,...followRun};
   if(id!==shooter)opts.runs[shooter]=positions[shooter];
   if(result==="post"||result==="block")opts.meta.impactHeight=2+info.variation*(result==="post"?12:5);
  }
  if(freeKick){
   opts.wall=freeKick.wall;opts.meta.wall=freeKick.wall;
   for(const id of freeKick.wall)opts.runs[id]=freeKick.runs[id];
   if(result==="block"){
    destination=freeKick.runs[marker];opts.curve=0;opts.loft=2;
    opts.meta.impactHeight=9+info.variation*7;opts.meta.freeKickRoute="wall";
   }else{
    const bend=info.variation>.48;
    opts.meta.freeKickRoute=bend?"around":"over";
    opts.curve=flank*(bend?5.7:1.55);opts.loft=bend?11:25;
   }
  }
  const shot=add(kind,id,destination,strikeDuration,"shot",tools.matchday.patternNames[pattern],opts);
  if(freeKick&&shot)finishFreeKick(shot);
  const saveFollow=shot?.keeperAction?{keeper,keeperAction:shot.keeperAction,handHeight:shot.handHeight}:{};
  if(result==="goal"){
   liveScore[side]++;
   const stored=ball.slice();
   const join=info.supplier==null?onSide(side,finisher===9?10:9):provider;
   add("feiring",shooter,p(93,near?28:72),2.6,"still","Mål!",{ballEnd:stored,runs:{[join]:p(91,near?31:69)},meta:{chance,shooter,assistant:opts.meta.assistant,keeper}});
   kickOff(other,1.05,"Setter i gang fra midten");
  }else if(result==="wide"){
   if(!continuousRestarts)resetPositions();
   const keeperAt=orient(positions[keeper],side);
   const spot=continuousRestarts?p(clamp(keeperAt[0],95.1,99),clamp(keeperAt[1],37.2,62.8)):p(95,near?44:56);
   dead("målspark",keeper,spot,1.25,"Keeper gjør klar til utspark");
  }else if(touchGame&&(result==="post"||result==="block"||info.parry)){
   chaseRebound(shot,side,info);
  }else if(info.reboundSlot!=null){
   const runner=onSide(side,info.reboundSlot),bounce=p(88+info.variation*3,50+(endY<50?-1:1)*(10+info.variation*8));
   add("retur",runner,bounce,2.1,"loose","Jakter returen i feltet",{attacking:side,loft:5,meta:{keeper,parry:info.parry,play:"rebound",...saveFollow}});
  }else if(result==="post"){
   const def=nearest(ball,other).id;
   add("retur",def,p(91,50+(endY-50)*1.65),1.15,"loose","Fanger returen fra stolpen",{attacking:side,loft:3});
  }else if(result==="save"&&info.parry){
   const bounce=p(90+info.variation*3,50+flank*(14+info.variation*9));
   const defender=nearest(bounce,other).id;
   add("retur",defender,bounce,1.35,"loose","Slår ballen ut av målområdet",{attacking:other,loft:6,meta:{keeper,parry:true,...saveFollow}});
  }else if(result==="save"){
   add("sikrer",keeper,positions[keeper],.8,"carry","Holder skuddet",{meta:saveFollow});
  }else if(result==="block"){
   const loose=p(Math.min(96,shotX-3),clamp(shotY+flank*(6+info.variation*6),9,91)),first=nearest(loose,other).id;
   add("retur",first,loose,1.05,"loose","Klarerer etter blokkeringen",{attacking:other,loft:3});
  }
  passesInPossession=0;priorPasser=-1;recentCarry=0;
 }
 for(half=0;half<2;half++){
  random=tools.rng(tools.hash("field/2/"+fixture+"/"+opp+"/"+half));
  homeXI=half===0&&firstHalf?firstHalf:home;
  if(pressingGame){profiles=homeXI.concat(away).map(p=>tools.matchday.playerStyle(p).key);lastLoss=null;nextDuel=half*halfSeconds}
  formations=[tools.matchday.formationFor(config,0,half),tools.matchday.formationFor(config,1,half)];
  normalStyles=[tools.matchday.matchStyle(config,0,half),tools.matchday.matchStyle(config,1,half)];styles=normalStyles;
  kickOff(half,1.15,half?"Andre omgang er i gang":"Kampen er i gang");
  for(const event of events)if((event[0]>45)===Boolean(half))attack(event);
  fill((half+1)*halfSeconds);
 }
 // If the taker is far from the flag, let their preceding off-ball run carry
 // them there. Never move an earlier touch, tackle or restart to make room.
 if(continuousRestarts)for(let i=1;i<frames.length;i++){
  const restart=frames[i];if(!restart.restartPlacement)continue;
  const runner=restart.id,pace=7.6,changes=[];
  let target=restart.next[runner],j=i;
  for(;j>=0;j--){
   const frame=frames[j],start=frame.positions[runner],reach=pace*(frame.end-frame.start);
   const gap=distance(start,target);
   if(gap<=reach+.001)break;
   const previous=frames[j-1];
   if(!previous||previous.half!==restart.half||previous.restart||
      previous.id===runner||previous.previousOwner===runner)break;
   if(touchGame&&(previous.wall?.includes(runner)||previous.boxRunners?.includes(runner)||
      previous.challenger===runner||previous.keeper===runner))break;
   target=halfway(target,start,reach/gap);
   changes.push({frame,previous,at:target});
  }
  const start=frames[j]?.positions[runner],time=frames[j]&&(frames[j].end-frames[j].start);
  if(start&&distance(start,target)<=pace*time+.001){
   for(const {frame,previous,at} of changes){frame.positions[runner]=at;previous.next[runner]=at}
  }else{
   // A previous touch can make the complete walk impossible in the condensed
   // fixture. Cut once on the whistle to the last few steps of the run-up.
   const at=restart.positions[runner],spot=restart.next[runner],gap=distance(at,spot);
   const lead=Math.min(gap,3.8*(restart.end-restart.start));
   restart.positions=restart.positions.slice();
   restart.positions[runner]=halfway(spot,at,lead/Math.max(.001,gap));
   restart.restartCut=true;
  }
 }
 const score=[0,0],counts=[[0,0,0],[0,0,0]];
 // Turn the field around after the interval. The renderer and pointer picking use these same positions.
 const mirrored=new WeakMap();
 function mirrorPlayers(players){if(!mirrored.has(players))mirrored.set(players,players.map(rotate));return mirrored.get(players)}
 let aftermath=null,segment=0,cornerLeft=false;
 frames.forEach((f,i)=>{
  if(f.half){f.positions=mirrorPlayers(f.positions);f.next=mirrorPlayers(f.next);f.from=rotate(f.from);f.to=rotate(f.to);f.homeDir=-1}
  if(f.type==="feiring")score[sideOf(f.shooter)]++;
  if(f.restart){segment++;cornerLeft=f.type==="corner"&&f.from[0]<10&&f.from[1]<10}
  f.segment=segment;f.cornerLeft=cornerLeft;
  if(f.mode==="shot")cornerLeft=false;
  f.index=i;f.score=score.slice();f.stats=counts.map(r=>r.slice());
  if(f.type==="avspark")aftermath=null;
  if(aftermath&&f.start<aftermath.at+3)f.aftermath=aftermath;
  if(f.mode==="shot")aftermath={...(f.keeperAction?{keeperAction:f.keeperAction}:{}),at:f.end,finish:f.finish,shooter:f.shooter,keeper:f.keeper,marker:onSide(1-sideOf(f.shooter),f.chance[5].marker),pattern:f.chance[3],doubleSave:f.chance[5].parentResult==="save",parry:f.chance[5].parry};
  const team=sideOf(f.previousOwner);if(f.mode==="pass"&&sideOf(f.id)===team)counts[team][0]++;
  if(f.mode==="shot")counts[team][1]++;if(!f.restart&&f.type!=="feiring")counts[team][2]+=f.end-f.start;
 });
 return frames;
}
if(typeof module!=="undefined"&&module.exports)module.exports=SFCOpenPlay;
