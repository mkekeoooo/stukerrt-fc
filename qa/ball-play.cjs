"use strict";
const assert=require("node:assert/strict");
const crypto=require("node:crypto");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const core=require("../Stukerrt-FC/src/core.js");
const env={SFC:core,state:null};
const source=fs.readFileSync(path.join(__dirname,"../Stukerrt-FC/src/match.js"),"utf8");
const {model,prepareMotion,leagueBall,runner}=vm.runInNewContext(source+"\n;({model,prepareMotion,leagueBall,runner})",env);
const distance=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
function fixture(id,version){
 const state=core.newRehearsal(0);
 Object.assign(state,{id,opp:id%11+1,tactic:core.tactics[id%3],corner:core.corners[id%3],movementVersion:version});
 env.state=core.decodeState(core.encodeState(state),0);
 return env.state;
}

// Recorded before changing any movement code. Reopening a version 7 save
// must reproduce every action, player, timestamp and score in its fixture.
const traces=[
 [1,"060a687434007c4866e52efb5c56e9b5a307ccb6f44be64a3cf01bdcf30de213"],
 [8,"e34f10a748ad7a8cbae85db4d961e5f4891ccc46ea23674f6e4aaa33279d7bc1"],
 [19,"642e548c2acf51a25b1975d0f044f2cd9c09400ea1c6c08e5280237a4c51b11d"],
 [44,"1f4d389c1146940ed47445a7279d8130920038a07f5243aa771c3a49195e64da"],
 [73,"e45cb5b1b50ce7814be73a7606d3b6bff2a99dd9e4133eb9be1f3d155fca5947"],
 [137,"c1f856ef14d60233e4ebc083991a4acd130653335a540986c28d125e192385fa"]
];
for(const [id,hash] of traces){
 fixture(id,7);
 assert.equal(crypto.createHash("sha256").update(JSON.stringify(model(),(_key,x)=>typeof x==="number"?Math.round(x*1e6)/1e6:x)).digest("hex"),hash,"version 7 fixture "+id);
}
const fixtures=Number(process.argv[2]||350),paths={roll:0,drive:0,loft:0},kicks={wall:0,around:0,over:0};
const causes={block:0,save:0,post:0},wins={attack:0,defence:0};
let followUps=0,keeperHeaders=0,maxContactGap=0,maxBootGap=0,maxHeaderRange=0;
// Late corners involving the goalkeeper occur rarely in the fixture draw.
const ids=new Set([...Array.from({length:fixtures},(_,i)=>i+1),22,1162,1275,1690,2002]);
for(const n of ids){
 const state=fixture(n,8),frames=model(),config=core.fixtureConfig(state),plan=core.fixturePlan(state);
 const full=core.matchReport.build(config,plan,90,frames);
 assert(Math.abs(frames.at(-1).end-180)<1e-6);
 for(const f of frames)assert(f.end>f.start&&f.next.flat().every(Number.isFinite));
 prepareMotion(frames);
 for(const f of frames){
  const at=t=>leagueBall(frames,f.index,t),prev=frames[f.index-1];
  if(f.passPath){
   paths[f.passPath]++;
   const mid=at(f.release+(1-f.release)*.5);
   assert(Number.isFinite(f.controlSkill));
   if(f.passPath==="loft")assert(mid.height>=8);else assert(mid.height<=.5);
  }
  if(f.freeKickRoute){
   kicks[f.freeKickRoute]++;
   assert.equal(new Set(f.wall).size,3);
   assert(f.wall.every(id=>id%11!==0&&(id<11)!==(f.shooter<11)));
   for(const id of f.wall)assert(distance(f.positions[id],f.from)>=9.14,"wall too close at the kick");
   if(f.freeKickRoute!=="wall"){
    for(let i=0;i<=40;i++){
     const phase=f.release+(1-f.release)*i/40,ball=at(phase);
     for(const id of f.wall){
      const gap=distance(ball.ball,runner(frames,f.index,id,phase));
      assert(gap>1.10||ball.height>17,"shot passed through the wall in fixture "+n);
     }
    }
   }
   assert(f.wallPeak>=f.start+f.release*(f.end-f.start)&&f.wallPeak<=f.end+1e-7);
   assert.equal(prev.play,"freeKickRun");
   const steps=frames[f.index-2];
   assert.equal(steps.play,"freeKickSteps");
   assert(distance(steps.from,steps.to)<1e-7&&distance(steps.to,prev.to)<1e-7&&distance(prev.to,f.from)<1e-7);
   assert(distance(prev.positions[f.shooter],prev.next[f.shooter])>.5);
   assert(distance(prev.next[f.shooter],f.from)<.9);
  }
  if(f.mode==="shot"&&f.header&&f.shooter%11===0){
   const goalX=(f.shooter<11)===(f.homeDir===1)?100:0;
   maxHeaderRange=Math.max(maxHeaderRange,distance(f.from,[goalX,50]));keeperHeaders++;
  }
  if(f.play!=="secondBall")continue;
  const next=frames[f.index+1];
  assert.equal(prev.mode,"shot");assert.equal(prev.finish,f.deflection);
  assert.notEqual(f.id<11,f.challenger<11);
  const win=(prev.shooter<11)===(f.id<11)?"attack":"defence";
  wins[win]++;causes[f.deflection]++;
  const a=leagueBall(frames,prev.index,1),b=at(0),c=at(1);
  assert(distance(a.ball,b.ball)<1e-7&&Math.abs(a.height-b.height)<1e-6);
  assert.equal(c.height,0);assert.equal(at(.1).carrier,null);
  maxBootGap=Math.max(maxBootGap,distance(c.ball,f.next[f.id]));
  if(next&&!next.restart){
   const d=leagueBall(frames,next.index,0);
   maxContactGap=Math.max(maxContactGap,distance(c.ball,d.ball));
   assert(Math.abs(c.height-d.height)<1e-6);
  }
  const pace1=distance(b.ball,at(.25).ball),pace4=distance(at(.75).ball,c.ball);
  assert(pace1>=pace4-1e-7,"rebound must slow before collection");
  if(prev.chance[5].reboundSlot!=null){
   assert.equal(f.id%11,prev.chance[5].reboundSlot);
   assert.equal(win,"attack");followUps++;
  }
  const chance=full.chances.find(c=>c.minute===f.sourceMinute);
  const card=id=>(id>=11?config.away:f.half===0&&config.firstHalf?config.firstHalf:config.home)[id%11];
  assert.equal(chance.rebound.winner,card(f.id).name);
  assert.equal(chance.rebound.challenger,card(f.challenger).name);
  if(n<=40){
   const live=core.matchReport.build(config,plan,f.sourceMinute,frames);
   assert.equal(live.chances.at(-1).rebound,undefined,"winner shown before first touch");
  }
 }
}
assert(Object.values({...paths,...kicks,...causes,...wins}).every(n=>n>0));
assert(followUps>0&&keeperHeaders>0&&maxHeaderRange<20);
assert(maxContactGap<1e-5&&maxBootGap<.70,"first touch missed the ball");
console.log(JSON.stringify({fixtures:ids.size,version7Restores:traces.length,paths,kicks,causes,wins,followUps,keeperHeaders,maxContactGap,maxBootGap,maxHeaderRange}));
