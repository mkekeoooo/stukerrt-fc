"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const core = require("../Stukerrt-FC/src/core.js");
const source = fs.readFileSync(path.join(__dirname, "../Stukerrt-FC/src/match.js"), "utf8");
const env = {SFC: core, state: null};
const pitch = vm.runInNewContext(source + "\n;({model,runner,leagueBall,prepareMotion})", env);
const distance = (a,b) => Math.hypot((a[0]-b[0])*1.05, (a[1]-b[1])*.68);

function fixture(n, version){
 const state = core.newRehearsal(0);
 Object.assign(state, {id:n, opp:1+n%11, movementVersion:version, tactic:core.tactics[n%3], corner:core.corners[n%3]});
 env.state = state;
 return state;
}

// Golden traces taken from Matchday commit d9dfa40, before version 7.
function signature(frames){
 let value = 2166136261;
 for(const f of frames){
  // Ignore differences below a micrometre between JavaScript math libraries.
  const row = JSON.stringify([f.type,f.start,f.end,f.previousOwner,f.id,f.positions,f.next,f.from,f.to,f.score],
   (_key,x)=>typeof x==="number"?Math.round(x*1e6)/1e6:x);
  for(let i=0;i<row.length;i++)value = Math.imul(value ^ row.charCodeAt(i), 16777619) >>> 0;
 }
 return value.toString(16).padStart(8,"0");
}
const golden = [[1,"1cd90ffb"],[8,"a406b257"],[19,"8817ce8c"],[44,"c490a2fd"],[73,"e916eee2"],[137,"d78b543f"]];
for(const [id,expected] of golden){
 const state = fixture(id,6);
 env.state = core.decodeState(core.encodeState(state),0);
 assert.equal(signature(pitch.model()),expected,"restored version 6 fixture "+id);
}

const counts = {catch:0,dive:0,spread:0,parry:0,keeperClaim:0,keeperSweep:0,keeperRoll:0,keeperThrow:0,deliveries:0,moves:0,contacts:0};
const fields = {keeperClaim:"claims",keeperSweep:"sweeps",keeperRoll:"rolls",keeperThrow:"throws"};
let maxContactGap=0, maxHeightGap=0;
for(let n=1;n<=160;n++){
 const state=fixture(n,7),frames=pitch.model();
 const events=core.fixturePlan(state),config=core.fixtureConfig(state);
 pitch.prepareMotion(frames);
 const report=core.matchReport.build(config,events,90,frames);
 const work=[{claims:0,sweeps:0,rolls:0,throws:0},{claims:0,sweeps:0,rolls:0,throws:0}];
 assert.equal(report.chances.length,events.length);
 for(const chance of report.chances){
  assert(chance.move.length>=1&&chance.move.length<=6);
  assert.equal(chance.move.at(-1).kind,"shot");
  assert.equal(chance.move.at(-1).player,chance.shooter);
  for(const step of chance.move){
   assert([...step.from,...step.to].every(Number.isFinite));
   for(const run of step.runs||[])assert(run.who&&[...run.from,...run.to].every(Number.isFinite));
  }
  counts.moves++;
 }
 for(let i=0;i<frames.length;i++){
  const f=frames[i];
  if(f.boxRunners){
   assert.equal(new Set([f.id,...f.boxRunners]).size,3);
   assert(f.boxRunners.every(id=>id!==f.previousOwner && (id<11)===(f.id<11)));
   counts.deliveries++;
  }
  if(f.keeperRead!=null){
   assert(f.keeperRead>=f.release && f.keeperRead<=1);
   assert(distance(pitch.runner(frames,i,f.keeper,f.keeperRead),f.positions[f.keeper])<1e-8);
  }
  if(fields[f.play]){
   counts[f.play]++;
   work[Number(f.keeper>=11)][fields[f.play]]++;
   if(f.play==="keeperClaim"){
    const [x,y]=f.to;
    assert((x<=16||x>=84)&&Math.abs(y-50)<=30,"claim outside the area");
    assert.equal(f.id,f.keeper);
   }else if(f.play==="keeperSweep"){
    assert.equal(f.id,f.keeper);
    assert(pitch.leagueBall(frames,i,1).height<1e-7,"sweeper must play with feet");
   }else{
    assert.equal(f.previousOwner,f.keeper);
    assert.equal(frames[i-1].outlet,true);
   }
  }
  if(f.mode==="shot"&&f.keeperAction)counts[f.keeperAction]++;
  const next=frames[i+1];
  if(!next||next.restart||f.segment!==next.segment||!(f.keeperAction||next.keeperAction||fields[f.play]||fields[next.play]))continue;
  const before=pitch.leagueBall(frames,i,1),after=pitch.leagueBall(frames,i+1,0);
  maxContactGap=Math.max(maxContactGap,distance(before.ball,after.ball));
  maxHeightGap=Math.max(maxHeightGap,Math.abs(before.height-after.height));
  counts.contacts++;
 }
 assert.deepEqual(report.keeperWork,work);
 for(const minute of [0,45]){
  const live=core.matchReport.build(config,events,minute,frames);
  assert(live.chances.every(c=>c.minute<=minute));
  if(!minute)assert.equal(live.chances.length,0);
 }
}
for(const [kind,count] of Object.entries(counts))assert(count>0,kind+" never exercised");
assert(maxContactGap<1e-5,"ball jumped "+maxContactGap+" metres");
assert(maxHeightGap<1e-5,"ball height jumped "+maxHeightGap);
console.log(JSON.stringify({version6Restores:golden.length,fixtures:160,...counts,maxContactGap,maxHeightGap}));
