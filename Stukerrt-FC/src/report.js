"use strict";
const SFCReport=(()=>{
 const fields=["games","minutes","goals","assists","shots","onTarget","keyPasses","blocks","saves","cleanSheets","awards","penaltiesTaken","penaltyGoals","penaltySaves","takeOns","takeOnsWon","recoveries","thirdRuns"];
 const blank=()=>Object.fromEntries(fields.map(k=>[k,0]));
 const teamStats=()=>({shots:0,onTarget:0,corners:0,xg:0,passes:0,attempted:0,interceptions:0,seconds:0});
 const flipped=p=>[100-p[0],100-p[1]];

 // Store only the end of the actual attacking possession. Reports remain
 // portable without keeping the pitch timeline or any future events.
 function shotMove(frames,index,config){
  const shot=frames[index],side=Number(shot.shooter>=11);
  const squad=side?config.away:shot.half===0&&config.firstHalf?config.firstHalf:config.home;
  const right=(shot.homeDir!==-1)!==Boolean(side);
  const point=xy=>(right?xy:flipped(xy)).map(n=>Math.round(n*10)/10);
  const name=slot=>squad[slot%11].name;
  const steps=[];
  for(let i=index;i>=0&&steps.length<6;i--){
   const f=frames[i];
   if(f.half!==shot.half||f.restart||shot.end-f.end>12)break;
   const strike=i===index;
   if(!strike&&(Number(f.previousOwner>=11)!==side||Number(f.id>=11)!==side||!["pass","carry"].includes(f.mode)))break;
   if(f.mode==="carry"&&Math.hypot((f.to[0]-f.from[0])*1.05,(f.to[1]-f.from[1])*.68)<1.25)continue;
   const runs=(f.boxRunners||[]).flatMap((slot,i)=>{
    const from=f.positions[slot],to=f.next[slot];
    if(Math.hypot((to[0]-from[0])*1.05,(to[1]-from[1])*.68)<2.5)return [];
    return [{who:name(slot),role:i?"cutback":"post",from:point(from),to:point(to)}];
   });
   if(strike&&f.keeperAction){
    const defending=side?(f.half===0&&config.firstHalf?config.firstHalf:config.home):config.away;
    runs.push({who:defending[0].name,role:f.keeperAction,from:point(f.positions[f.keeper]),to:point(f.next[f.keeper])});
   }
   steps.push({...(runs.length?{runs}:{}),...(f.passPath?{passPath:f.passPath}:{}),...(f.freeKickRoute?{freeKickRoute:f.freeKickRoute}:{}),kind:strike?"shot":f.mode,from:point(f.from),to:point(f.to),
    player:name(strike?f.shooter:f.previousOwner),receiver:f.mode==="pass"?name(f.id):null,
    detail:f.action||"",type:f.type});
  }
  return steps.reverse();
 }
 function build(config,events,minute=90,frames=null){
  const {fixture,home,away,firstHalf,opp}=config,homeClub=config.homeClub??0;
  const players=new Map(),totals=[teamStats(),teamStats()],score=[0,0],chances=[];
  function register(card,club,slot){
   if(!players.has(card.id))players.set(card.id,{...blank(),id:card.id,name:card.name,num:card.num,role:card.role,club,slot,passes:0,attempted:0,interceptions:0,conceded:0});
   return players.get(card.id);
  }
  const sides=[homeClub,opp],teams=visiting=>visiting?away:home;
  function at(side,slot,early){
   const team=side===0&&early&&firstHalf?firstHalf:teams(side);
   return register(team[slot],sides[side],slot);
  }
  for(let side=0;side<2;side++)for(let slot=0;slot<11;slot++){
   at(side,slot,true).minutes+=Math.min(45,minute);
   if(minute>45)at(side,slot,false).minutes+=minute-45;
  }
  const shots=new Map(),rebounds=new Map();
  const mapData=()=>({finalThird:0,channels:[0,0,0],entries:0,regains:0,takeOns:0,takeOnsWon:0,thirdRuns:0,links:new Map()});
  const keeperWork=config.movementVersion>=7&&frames?[{claims:0,sweeps:0,rolls:0,throws:0},{claims:0,sweeps:0,rolls:0,throws:0}]:null;
  const map=[mapData(),mapData()],windows=Array.from({length:18},()=>[0,0]),touches=new Map();
  const cutoff=frames?.length?minute*frames.at(-1).end/90:0;
  for(const f of frames||[]){
   if(f.end>cutoff+.001)break;
   const team=Number(f.previousOwner>=11),early=f.half===0,a=at(team,f.previousOwner%11,early);
   if(f.mode==="shot")shots.set(f.chance[0],f);
   if(f.play==="secondBall"){
    const winner=at(Number(f.id>=11),f.id%11,early),rival=at(Number(f.challenger>=11),f.challenger%11,early);
    rebounds.set(f.sourceMinute,{winner:winner.name,club:winner.club,challenger:rival.name});
    continue;
   }
   if(keeperWork&&f.keeper!=null){
    const work=keeperWork[Number(f.keeper>=11)];
    if(f.play==="keeperClaim")work.claims++;
    if(f.play==="keeperSweep")work.sweeps++;
    if(f.play==="keeperRoll")work.rolls++;
    if(f.play==="keeperThrow")work.throws++;
   }
   if(f.restart||f.type==="feiring")continue;
   totals[team].seconds+=f.end-f.start;
   const attackRight=(f.homeDir!==-1)!==Boolean(team),local=p=>attackRight?p:flipped(p);
   const start=local(f.from),end=local(f.to),duration=f.end-f.start;
   if(start[0]<66.67&&end[0]>=66.67&&Number(f.id>=11)===team)map[team].entries++;
   const fraction=start[0]>=66.67&&end[0]>=66.67?1:start[0]<66.67&&end[0]<66.67?0:
    (Math.max(start[0],end[0])-66.67)/Math.max(.0001,Math.abs(end[0]-start[0]));
   if(fraction>0){
    const time=duration*fraction,channel=Math.min(2,Math.floor(Math.max(0,(start[1]+end[1])/2)/33.3334));
    map[team].finalThird+=time;map[team].channels[channel]+=time;
    const portionStart=start[0]>=66.67?f.start:f.end-time,portionEnd=portionStart+time,interval=frames.at(-1).end/18;
    // At the whistle, fractional frame durations can land a few ulps past
    // a bin boundary. Credit the action only to the half that was played.
    const firstWindow=early?0:9,lastWindow=firstWindow+9;
    for(let i=Math.max(firstWindow,Math.floor(portionStart/interval));i<lastWindow&&i*interval<portionEnd;i++){
     windows[i][team]+=Math.max(0,Math.min(portionEnd,(i+1)*interval)-Math.max(portionStart,i*interval));
    }
   }
   if(f.mode==="carry"||f.mode==="pass"){
    const t=touches.get(a.id)||{id:a.id,name:a.name,club:a.club,num:a.num,count:0,x:0,y:0};
    t.count++;t.x+=start[0];t.y+=start[1];touches.set(a.id,t);
   }
   if(f.mode==="pass"){
    totals[team].attempted++;a.attempted++;
    if(team===Number(f.id>=11)){
     totals[team].passes++;a.passes++;
     const to=at(team,f.id%11,early),key=JSON.stringify([a.id,to.id]),links=map[team].links;
     const line=links.get(key)||{from:a.id,to:to.id,fromName:a.name,toName:to.name,count:0};line.count++;links.set(key,line);
    }
   }
   if(f.type==="brudd"||f.type==="takling"){const side=Number(f.id>=11);totals[side].interceptions++;at(side,f.id%11,early).interceptions++}
   if(f.play==="takeOn"){a.takeOns++;map[team].takeOns++}
   if(f.play==="takeOnWon"){a.takeOnsWon++;map[team].takeOnsWon++}
   if(f.regain){const side=Number(f.id>=11);at(side,f.id%11,early).recoveries++;map[side].regains++}
   if(f.play==="thirdMan"){const side=Number(f.id>=11);at(side,f.id%11,early).thirdRuns++;map[side].thirdRuns++}
  }
  for(const [m,visiting,outcome,pattern,slot,info] of events){
   if(m>minute)break;
   const side=Number(visiting),early=m<=45,shooter=at(side,slot,early),keeper=at(1-side,0,early),marker=at(1-side,info.marker,early);
   const feed=info.supplier==null?null:at(side,info.supplier,early),team=totals[side],onTarget=outcome==="save"||outcome==="goal";
   team.shots++;team.xg+=info.probability;shooter.shots++;
   if(onTarget){shooter.onTarget++;team.onTarget++}
   if(pattern==="corner")team.corners++;
   if(pattern==="penalty"){shooter.penaltiesTaken++;if(outcome==="goal")shooter.penaltyGoals++;if(outcome==="save")keeper.penaltySaves++}
   if(feed)feed.keyPasses++;
   if(outcome==="goal"){score[side]++;shooter.goals++;keeper.conceded++;if(feed)feed.assists++}
   if(outcome==="block")marker.blocks++;
   if(outcome==="save")keeper.saves++;
   const actual=shots.get(m);
   const spot=actual?(actual.half?flipped(actual.from):actual.from.slice()):(side?flipped(info.spot):info.spot.slice());
   const move=actual&&config.movementVersion>=7?shotMove(frames,actual.index,config):null;
   const rebound=rebounds.get(m);
   chances.push({...(move?{move}:{}),...(rebound?{rebound}:{}),minute:m,side,outcome,pattern,shooter:shooter.name,shooterId:shooter.id,provider:feed?.name??null,keeper:keeper.name,marker:marker.name,header:info.header,parry:info.parry,spot,probability:info.probability,score:score.slice(),key:fixture+"-"+m});
  }
  const rows=[...players.values()].filter(p=>p.minutes>0);
  for(const p of rows){
   p.games=1;
   if(minute===90&&p.slot===0&&p.minutes>=60&&!p.conceded)p.cleanSheets=1;
   const defensive=p.slot===0?(p.saves*.23+p.cleanSheets*.6-p.conceded*.14):p.blocks*.36;
   const influence=Math.min(.65,p.interceptions*.10)+Math.min(.4,p.passes*.018)+Math.min(.30,p.takeOnsWon*.12+p.recoveries*.10+p.thirdRuns*.08);
   p.matchRating=Math.max(4,Math.min(10,Math.round((6+p.goals*.98+p.assists*.70+p.keyPasses*.12+p.onTarget*.08+defensive+influence)*10)/10));
  }
  const best=rows.slice().sort((a,b)=>b.matchRating-a.matchRating||b.minutes-a.minutes||a.num-b.num)[0];
  if(minute===90&&best)best.awards=1;
  const tracking=frames?{windows,teams:map.map(m=>({...m,links:[...m.links.values()].sort((a,b)=>b.count-a.count).slice(0,8)})),touches:[...touches.values()].map(t=>({...t,x:t.x/t.count,y:t.y/t.count}))}:null;
  return {fixture,homeClub,venueSide:config.venueSide,opp,minute,score,totals,chances,...(keeperWork?{keeperWork}:{}),players:rows,star:best?.id||null,hasTracking:!!frames,tracking};
 }
 function credit(careers,report,round){
  for(const p of report.players){
   const entry=careers[p.id]??={...blank(),id:p.id};
   Object.assign(entry,{name:p.name,num:p.num,club:p.club,role:p.role});
   for(const k of fields)entry[k]=(entry[k]||0)+(p[k]||0);
   if(!Number.isInteger(round)||round<1)continue;
   const season=Math.ceil(round/11),visiting=p.club===report.opp;
   const gf=report.score[Number(visiting)],ga=report.score[Number(!visiting)];
   const line={round,...(Number.isInteger(report.venueSide)?{away:Number(visiting)!==report.venueSide}:{}),opp:visiting?report.homeClub:report.opp,gf,ga,minutes:p.minutes,goals:p.goals,assists:p.assists,saves:p.saves,rating:p.matchRating,star:!!p.awards};
   entry.recent??=[];entry.recent.unshift(line);if(entry.recent.length>10)entry.recent.length=10;
   if(entry.season?.number!==season)entry.season={number:season,games:0,goals:0,assists:0,minutes:0,saves:0,awards:0,ratingSum:0};
   for(const k of ["games","goals","assists","minutes","saves","awards"])entry.season[k]+=p[k];
   entry.season.ratingSum+=Math.round(p.matchRating*10);
  }
 }
 function leaders(careers,stat="goals",limit=5){
  return Object.values(careers||{}).filter(p=>p[stat]>0).sort((a,b)=>b[stat]-a[stat]||(stat==="goals"?b.assists-a.assists:0)||a.minutes-b.minutes||a.id.localeCompare(b.id)).slice(0,limit);
 }
 function bestEleven(reports){
  const slots=Array(11).fill(null),better=(a,b)=>a.matchRating>b.matchRating||a.matchRating===b.matchRating&&(a.minutes>b.minutes||a.minutes===b.minutes&&(a.goals+a.assists>b.goals+b.assists||a.goals+a.assists===b.goals+b.assists&&a.id<b.id));
  for(const report of reports)for(const p of report.players){
   if(p.minutes<45)continue;
   if(!slots[p.slot]||better(p,slots[p.slot]))slots[p.slot]=p;
  }
  return slots.filter(Boolean).map(({id,club,name,num,slot,matchRating,goals,assists,saves})=>({id,club,name,num,slot,rating:matchRating,goals,assists,saves}));
 }
 return {build,credit,leaders,bestEleven};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=SFCReport;
