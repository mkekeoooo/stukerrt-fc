const core=require("../Stukerrt-FC/src/core.js");
const movementVersion=core.newRehearsal(0).movementVersion;
const home=core.newRehearsal().xiCards,all={},worst={};
function record(key,value,detail){
 if(!all[key])all[key]=[];all[key].push(value);
 if(!worst[key]||value>worst[key].value)worst[key]={value,...detail};
}
const meters=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
const rounds=Number(process.argv[2]||300);
for(let fixture=1;fixture<=rounds;fixture++){
 const opp=fixture%11+1,game={fixture,opp,home,away:core.rivalSquad(opp),tactic:core.tactics[fixture%3],corner:core.corners[fixture%3],movementVersion,balanceVersion:1};
 const frames=core.openPlay({...game,events:core.matchday.opportunities(game,core)},core);
 for(const [index,f] of frames.entries()){
  const duration=f.end-f.start,detail={fixture,index,action:f.action};
  if(f.mode==="pass"){
   record("pass speed",meters(f.from,f.to)/((1-f.release)*duration),detail);
   record("time before pass",duration*f.release,detail);
  }
  if(f.mode==="shot"){
   const goal=[f.homeDir*(f.shooter<11?1:-1)>0?100:0,50];
   record("shot distance",meters(f.from,goal),detail);
   record("shot speed",meters(f.from,f.to)/((1-f.release)*duration),detail);
  }
  if(!f.restart&&index){
   record("ball gap",meters(frames[index-1].to,f.from),detail);
   for(let id=0;id<22;id++)record("player speed",meters(f.positions[id],f.next[id])/duration,detail);
  }
 }
 record("end time",frames.at(-1).end,{fixture});
}
for(const [key,values] of Object.entries(all)){
 values.sort((a,b)=>a-b);
 const q=p=>Number(values[Math.min(values.length-1,Math.floor(values.length*p))].toFixed(3));
 console.log(key,JSON.stringify({samples:values.length,p50:q(.5),p95:q(.95),p99:q(.99),max:worst[key]}));
}
