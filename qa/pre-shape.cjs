"use strict";
// Coordinates use pitch length and width percentages. Distances use metres on a 105 × 68 pitch.
function SFCOpenPlay(config,tools){
 const {fixture,opp,home,away,firstHalf,tactic,events}=config;
 const minuteSeconds=tools.matchday.secondsPerMinute(config),halfSeconds=45*minuteSeconds;
 const livePace=config.movementVersion>=4;
 const combinations=config.movementVersion>=2,keeperDistribution=config.movementVersion>=3;
 const bases=[[5,50],[26,13],[22,36],[22,64],[26,87],[37,48],[47,67],[50,32],[62,12],[64,48],[62,88]];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const distance=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
 const rotate=([x,y])=>[100-x,100-y];
 const orient=(p,visiting)=>visiting?rotate(p):p.slice();
 const halfway=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const slot=(i)=>i%11;
 const frames=[];
 let half=0,now=0,owner=7,positions,ball,random,homeXI,styles,normalStyles;
 const liveScore=[0,0];
 let priorPasser=-1,passesInPossession=0,recentCarry=0,nextCombination=0;
 const sideOf=i=>i>=11?1:0;
 const onSide=(side,j)=>side*11+j;
 const card=i=>(sideOf(i)?away:homeXI)[slot(i)];
 const field=(i,x,y)=>orient([x,y],sideOf(i));
 const foot=(p,side)=>[p[0]+(side?-1:1)*.86,p[1]+.55];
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
  positions=[...bases.map(p=>p.slice()),...bases.map(rotate)];
 }
 function secondLastDefender(side){
  const depths=positions.slice(11*(1-side),11*(2-side)).map(p=>side?100-p[0]:p[0]);
  return depths.sort((a,b)=>b-a)[1];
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
  return field(i,clamp(x,j===0?1:3,97),clamp(y,3.8,96.2));
 }
 function movement(kind,id,target,seconds,options){
  const attacking=options.attacking??sideOf(owner),defending=1-attacking;
  const markers=Array.from({length:10},(_,i)=>onSide(defending,i+1)).sort((a,b)=>distance(positions[a],target)-distance(positions[b],target));
  const result=positions.map((p,i)=>{
   let goal=options.runs?.[i]||desired(i,target,attacking,markers);
   if(i===id)goal=target;
   const a=card(i).attrs,isFresh=half===1&&sideOf(i)===0&&firstHalf&&home[slot(i)].id!==firstHalf[slot(i)].id;
   const elapsed=isFresh?now-halfSeconds:now;
   const recovery=1-clamp(elapsed/(2*halfSeconds),0,1)*clamp((92-a.Fysikk)/260,.025,.17);
   const urgent=i===id||options.runs?.[i]||i===markers[0]||i===markers[1];
   const pace=(urgent?4.7+a.Fart*.041:2.9+a.Fart*.030)*recovery;
   const dist=distance(p,goal),step=clamp(seconds*pace/(dist||1),0,1);
   return halfway(p,goal,step);
  });
  // Give a supporting teammate room to take a touch, even when two runs converge.
  for(let i=0;i<22;i++)for(let j=i+1;j<Math.floor(i/11)*11+11;j++){
   const d=distance(result[i],result[j]);
   if(d<2.1){
    const move=i===id?j:i,other=move===i?j:i;
    const dy=result[move][1]-result[other][1];result[move][1]=clamp(result[move][1]+Math.sign(dy||j-i)*Math.min(1.8,2.1-d,livePace?seconds*1.35:Infinity),2,98);
   }
  }
  return result;
 }
 // One frame is one football action. The receiver meets the ball at the frame's final position.
 function add(kind,id,target,duration,mode,action,options={}){
  if(duration<.00001)return;
  const start=now,previousOwner=owner;
  if(livePace&&frames.at(-1)?.restart&&id!==owner){
   options={...options,runs:{...options.runs,[owner]:positions[owner]}};
  }
  if(livePace&&mode==="tackle")options={...options,runs:{...options.runs,[previousOwner]:target}};
  const next=movement(kind,id,target,duration,options);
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
  const meters=distance(from,to);
  const keeperPass=keeperDistribution&&slot(previousOwner)===0&&mode==="pass";
  const kickStrength=keeperPass?clamp((card(previousOwner).attrs.Utspark-60)*.055,-1.7,2):0;
  const speed=(mode==="shot"?27:kind==="innlegg"?18:kind==="langpasning"?22:15.5)+kickStrength;
  const flight=clamp((meters+.8)/speed,Math.min(.18,duration*.75),duration*.91);
  // A long passing window includes the carrier's approach. Give that time a
  // football action rather than leaving the ball motionless before the kick.
  const quick=options.meta?.play==="layoff"||options.meta?.play==="oneTwo";
  const touchTime=.095;
  const passTime=touchTime+(Math.max(meters,distance(from,positions[id]))+.9)/speed;
  const restart=livePace&&frames.at(-1)?.restart;
  if(restart&&mode==="pass"&&!options.fixedRelease&&duration-passTime>.42){
   const time=Math.max(.35,passTime),take=add(kind,id,target,time,mode,action,{...options,fixedRelease:touchTime/time});
   const receiver=positions[id],here=orient(receiver,sideOf(id)),pressure=nearest(receiver,1-sideOf(id));
   const run=clamp(duration-time,.35,2.1)*1.8;
   const advance=orient([clamp(here[0]+(pressure.gap>3?run:run*.45),2,97),clamp(here[1]+(here[1]<50?1:-1)*run*.36,3,97)],sideOf(id));
   add("fører",id,advance,duration-time,"carry","Tar med ballen fra dødballen",{runs:options.runs,meta:{play:"firstTouch"}});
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
  const frame={start,end:start+duration,type:kind,mode,id,previousOwner,positions,next,from,to,action,
   release:options.fixedRelease??(options.meta?.header ? .035 : 1-flight/duration),loft:options.loft??(kind==="innlegg"?24:kind==="langpasning"?17:mode==="shot"?8:2),
   curve:options.curve||0,edition:2,half,homeDir:1,...(livePace?{naturalTouch:true}:{}),...options.meta};
  frames.push(frame);positions=next;ball=to;owner=id;now=frame.end;
  return frame;
 }
 function dead(kind,id,point,duration,action){
  owner=id;positions=positions.slice();positions[id]=point.slice();ball=livePace?point.slice():foot(point,sideOf(id));
  let ready=positions;
  if(livePace&&kind!=="avspark"){
   // The ball is dead, but runners still check their shoulders and find space.
   // Preserve the wall and the distance opponents must give the taker.
   const side=sideOf(id),markers=[];
   ready=positions.map((start,runner)=>{
    if(runner===id)return start;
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
  frames.push({start:now,end:now+duration,type:kind,mode:"still",id,previousOwner:id,positions,next:ready,from:ball,to:ball,action,restart:true,edition:2,half,homeDir:1});
  positions=ready;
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
   if(id===priorPasser)weight-=.65;
   if(p[0]>65&&advance<0)weight+=.48;
   if(slot(owner)===0){
    if(j<=4)weight+=1.1;
    if(keeperDistribution)weight+=clamp((card(owner).attrs.Utspark-60)*.013,-.46,.51)*clamp((length-17)/12,-.55,2.1);
   }
   if(passesInPossession>=4&&advance>7)weight+=.48;
   if(style.protecting&&advance<2&&space>6)weight+=.65;
   if(style.chasing&&advance>8)weight+=.62;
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
 function openAction(limit){
  if(now>=72*minuteSeconds)styles=normalStyles.map((s,side)=>tools.matchday.closingStyle(s,liveScore[side]-liveScore[1-side],now/minuteSeconds));
  const side=sideOf(owner),other=1-side,here=positions[owner],local=orient(here,side),a=card(owner).attrs;
  const pressure=nearest(here,other),style=styles[side],room=limit-now;
  if(room<.42){add("fører",owner,here,room,"carry","Holder på ballen");return}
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
    dead("innkast",taker,point,1.12,"Innkast fra sidelinja");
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
  if(choice.offside&&room>duration+1.25){
   add("pasning",choice.id,choice.aim,duration,"pass","Prøver bakrommet");
   const spot=positions[choice.id].slice(),defender=nearest(spot,other).id;
   dead("offside",defender,spot,1.1,"Offside · frispark til forsvaret");
  }else if(blocked&&random()<chance){
   add("brudd",choice.interceptor,choice.cutPoint,duration,"pass","Leser pasningsbanen",{attacking:side,runs:livePace?{[choice.id]:choice.aim}:undefined,meta:livePace?{intended:choice.id}:undefined});
   passesInPossession=0;priorPasser=-1;
  }else{
   const reverse=(choice.aim[0]-here[0])*(side?-1:1)<-5;
   const text=slot(previous)===0?"Setter i gang fra keeper":long?"Vender spillet":reverse?"Spiller seg ut av press":choice.id===priorPasser?"Får ballen tilbake på én touch":"Spiller langs bakken";
   add(long?"langpasning":"pasning",choice.id,choice.aim,duration,"pass",text,{curve:long?(random()-.5)*2:0,meta:{play:slot(previous)===0?"distribution":long?"switch":reverse?"recycle":choice.id===priorPasser?"oneTwo":null}});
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
  else{for(const [index,j] of [2,3,5].entries())positions[onSide(1-side,j)]=orient([86+(index-1)*.3,area[1]+(50-area[1])*.34+index*2.15],side)}
  return orient(area,side);
 }
 function attack(chance){
  const [minute,visiting,result,pattern,finisher,info]=chance,side=Number(visiting),other=1-side;
  const end=minute*minuteSeconds,limit=end-now;
  const setPiece=pattern==="corner"||pattern==="freeKick";
  const setPieceLead=livePace?(pattern==="corner"&&info.recipe==="Kort corner"?7.2:4.7):9.5;
  const buildUp=livePace?(pattern==="counter"?12.5:pattern==="through"?14.5:15.5)+info.variation*2:16.5+info.variation*3;
  const lead=Math.min(limit,setPiece?setPieceLead:buildUp);
  fill(end-lead);
  const shooter=onSide(side,finisher),provider=onSide(side,info.supplier??finisher),marker=onSide(other,info.marker),keeper=onSide(other,0);
  const p=(x,y)=>orient([x,y],side),flank=info.flank,near=flank<0;
  const [shotX,shotY]=info.spot;
  const shotPosition=p(shotX,shotY),keeperPosition=p(97,50+(shotY-50)*.28);
  const goalSide=p(shotX+3.8,shotY+(50-shotY)*.18);
  const prepRuns={[shooter]:shotPosition,[keeper]:keeperPosition,[marker]:goalSide};
  if(pattern==="rebound"){
   add("fører",shooter,shotPosition,Math.max(.4,end-now-.85),"carry","Samler returen før forsvaret får ryddet",{runs:{[marker]:goalSide,[keeper]:keeperPosition},meta:{play:"rebound"}});
  }else if(pattern==="corner"||pattern==="freeKick"){
   const taker=pattern==="corner"?provider:shooter;
   const point=prepareSetPiece(side,pattern,flank,taker,shooter,marker,info.spot);
   if(info.keeperUp&&slot(shooter)!==0)positions[onSide(side,0)]=p(88,near?60:40);
   if(livePace&&pattern==="corner"&&info.recipe==="Kort corner"){
    const short=onSide(side,[7,8,10].find(j=>j!==finisher&&j!==info.supplier));
    positions[short]=p(91,near?10:90);
   }
   dead(pattern==="corner"?"corner":"frispark",taker,point,Math.min(2.1,(end-now)*.30),info.keeperUp?"Keeperen er med opp!":pattern==="corner"?"Legger ballen ved cornerflagget":"Stiller opp til frispark");
   if(pattern==="corner"){
    const assistTarget=shotPosition;
    if(info.recipe==="Kort corner"){
     const short=onSide(side,[7,8,10].find(j=>j!==finisher&&j!==info.supplier));
     add("pasning",short,p(92,near?12:88),1.3,"pass","Tar den kort",{runs:prepRuns});
     add("pasning",provider,p(91,near?15:85),1.4,"pass","Får ballen tilbake",{runs:prepRuns});
    }
    const runs={[keeper]:keeperPosition,[marker]:goalSide};
    if(info.keeperUp)runs[onSide(side,0)]=p(92,near?58:42);
    add("innlegg",shooter,assistTarget,Math.max(.7,end-now-1),"pass","Skrur corneren inn i feltet",{loft:30,curve:flank*2.5,runs,meta:{headDelivery:true,play:info.keeperUp?"keeperUp":null}});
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
   if(livePace&&budget<12){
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
    {loft:isCross?26:pattern==="through"?3:1.9,curve:isCross?flank*2.2:0,meta:{headDelivery:info.header,play:boxWall?"oneTwo":pattern,returnRun:boxWall},runs:{[keeper]:keeperPosition,[marker]:goalSide}});
   if(extra)add("fører",shooter,shotPosition,extra,"carry","Løper inn alene mot keeper",{runs:{[keeper]:p(93,50+(shotY-50)*.33)}});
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
  if(result==="goal"||result==="wide"||result==="post")opts.ballEnd=shotTarget;
  add(kind,id,destination,strikeDuration,"shot",tools.matchday.patternNames[pattern],opts);
  if(result==="goal"){
   liveScore[side]++;
   const stored=ball.slice();
   const join=info.supplier==null?onSide(side,finisher===9?10:9):provider;
   add("feiring",shooter,p(93,near?28:72),2.6,"still","Mål!",{ballEnd:stored,runs:{[join]:p(91,near?31:69)},meta:{chance,shooter,assistant:opts.meta.assistant,keeper}});
   kickOff(other,1.05,"Setter i gang fra midten");
  }else if(result==="wide"){
   resetPositions();dead("målspark",keeper,p(95,near?44:56),1.25,"Keeper gjør klar til utspark");
  }else if(info.reboundSlot!=null){
   const runner=onSide(side,info.reboundSlot),bounce=p(88+info.variation*3,50+(endY<50?-1:1)*(10+info.variation*8));
   add("retur",runner,bounce,2.1,"loose","Jakter returen i feltet",{attacking:side,loft:5,meta:{keeper,parry:info.parry,play:"rebound"}});
  }else if(result==="post"){
   const def=nearest(ball,other).id;
   add("retur",def,p(91,50+(endY-50)*1.65),1.15,"loose","Fanger returen fra stolpen",{attacking:side,loft:3});
  }else if(result==="save"&&info.parry){
   const bounce=p(90+info.variation*3,50+flank*(14+info.variation*9));
   const defender=nearest(bounce,other).id;
   add("retur",defender,bounce,1.35,"loose","Slår ballen ut av målområdet",{attacking:other,loft:6,meta:{keeper,parry:true}});
  }else if(result==="save"){
   add("sikrer",keeper,positions[keeper],.8,"carry","Holder skuddet");
  }else if(result==="block"){
   const loose=p(Math.min(96,shotX-3),clamp(shotY+flank*(6+info.variation*6),9,91)),first=nearest(loose,other).id;
   add("retur",first,loose,1.05,"loose","Klarerer etter blokkeringen",{attacking:other,loft:3});
  }
  passesInPossession=0;priorPasser=-1;recentCarry=0;
 }
 for(half=0;half<2;half++){
  random=tools.rng(tools.hash("field/2/"+fixture+"/"+opp+"/"+half));
  homeXI=half===0&&firstHalf?firstHalf:home;
  normalStyles=[tools.matchday.identity(config.homeClub??0,half===0?"Balansert":tactic),tools.matchday.identity(opp)];styles=normalStyles;
  kickOff(half,1.15,half?"Andre omgang er i gang":"Kampen er i gang");
  for(const event of events)if((event[0]>45)===Boolean(half))attack(event);
  fill((half+1)*halfSeconds);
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
  if(f.mode==="shot")aftermath={at:f.end,finish:f.finish,shooter:f.shooter,keeper:f.keeper,marker:onSide(1-sideOf(f.shooter),f.chance[5].marker),pattern:f.chance[3],doubleSave:f.chance[5].parentResult==="save",parry:f.chance[5].parry};
  const team=sideOf(f.previousOwner);if(f.mode==="pass"&&sideOf(f.id)===team)counts[team][0]++;
  if(f.mode==="shot")counts[team][1]++;if(!f.restart&&f.type!=="feiring")counts[team][2]+=f.end-f.start;
 });
 return frames;
}
if(typeof module!=="undefined"&&module.exports)module.exports=SFCOpenPlay;
