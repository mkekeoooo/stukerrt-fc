"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const core=require("../Stukerrt-FC/src/core.js");
const world={SFC:core,state:null,ui:{}};
const sim=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../Stukerrt-FC/src/match.js"),"utf8")+";({model,sample})",world);
const meters=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
const rounds=Number(process.argv[2]||400);
const shortPasses=[],corners={},fixturesWithCuts=new Set();
let restarts=0,stagedCuts=0,maxJog=0,maxBoundary=0;
for(let fixture=1;fixture<=rounds;fixture++){
 const s=world.state=core.newRehearsal(0);
 Object.assign(s,{id:fixture,opp:fixture%11+1,tactic:core.tactics[fixture%3],corner:core.corners[fixture%3]});
 const frames=sim.model();sim.sample(0);
 for(let j=1;j<frames.length;j++){
  const f=frames[j];
  const refSpeed=meters(f.refereeFrom,f.refereeTo)/(f.end-f.start);
  assert(refSpeed<4.901,"referee speed at "+fixture+" / "+j);
  if(f.type!=="avspark")assert(meters(f.refereeFrom,frames[j-1].refereeTo)<.00001);
  if(f.action==="Tar den kort")shortPasses.push({meters:meters(f.from,f.to),fixture,t:f.start});
  if(!f.restartPlacement)continue;
  if(f.type==="offside"){
   assert.notEqual(f.id<11,frames[j-1].id<11);
   assert(meters(f.to,frames[j-1].next[frames[j-1].id])<.001);
  }
  const a=sim.sample(f.start-1e-6),b=sim.sample(f.start+1e-6);
  assert(meters(a.ball,b.ball)<.001,"ball at "+fixture+" / "+j);
  if(f.restartCut){stagedCuts++;fixturesWithCuts.add(fixture)}
  f.positions.forEach((start,id)=>{
   if(!f.restartCut||id!==f.id){
    const gap=meters(a.positions[id],b.positions[id]);maxBoundary=Math.max(maxBoundary,gap);
    assert(gap<.001,"runner "+id+" at "+fixture+" / "+j);
   }
   maxJog=Math.max(maxJog,meters(start,f.next[id])/(f.end-f.start));
  });
  assert.deepEqual(frames[j+1].from,f.to);
  corners[f.type]=(corners[f.type]||0)+1;restarts++;
 }
}
assert(restarts>rounds&&stagedCuts/restarts<.07);
assert(maxJog<7.61);
shortPasses.sort((a,b)=>a.meters-b.meters);
const longest=shortPasses.at(-1),p95=shortPasses[Math.floor(.95*shortPasses.length)];
assert(longest.meters<18,"short corner beyond supporting distance: "+JSON.stringify(longest));
console.log(JSON.stringify({rounds,restarts,stagedCuts,cutFixtures:fixturesWithCuts.size,types:corners,maxBoundary,maxJog,shortCorners:shortPasses.length,shortCornerP95:p95,longestShortCorner:longest}));
