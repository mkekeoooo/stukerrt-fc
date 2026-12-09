"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const cap=Number(process.argv[2]||5000),sampled=Number(process.argv[3]||120);
const stats={kicks:0,goal:0,save:0,wide:0,post:0,checked:0,expected:0,maxTakerGap:0,maxKeeperGap:0,maxEnter:0,maxJoint:0};
const base=S.newRehearsal(1),slots=new Set();
const metres=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
for(let id=1;id<=cap;id++){
 const config={...S.fixtureConfig(base),fixture:id,opp:1+id%11,away:S.rivalSquad(1+id%11,id%18)};
 const events=S.matchday.opportunities(config,S),pens=events.filter(e=>e[3]==="penalty");
 let frames;
 for(const [minute,visiting,outcome,,slot,info] of pens){
  stats.kicks++;stats[outcome]++;stats.expected+=info.probability;slots.add(slot);
  assert.equal(info.supplier,null);assert(info.probability>.3&&info.probability<.98);
  if(stats.checked>=sampled)continue;
  frames??=S.openPlay({...config,events},S);
  const kick=frames.find(f=>f.mode==="shot"&&f.chance[0]===minute);assert(kick);
  assert.equal(kick.play,"penaltyKick");assert.equal(kick.assistant,null);assert.equal(kick.end,minute*S.matchday.secondsPerMinute(config));
  assert.equal(frames[kick.index-1].play,"penaltyReady");
  const mirror=Number(!!visiting)!==kick.half,local=([x,y])=>mirror?[100-x,100-y]:[x,y];
  const spot=local(kick.from),taker=local(kick.positions[kick.shooter]),keeper=local(kick.positions[kick.keeper]);
  assert(metres(spot,S.matchday.penaltySpot)<.001);stats.maxTakerGap=Math.max(stats.maxTakerGap,metres(taker,spot));stats.maxKeeperGap=Math.max(stats.maxKeeperGap,100-keeper[0]);
  for(let i=0;i<22;i++)if(i!==kick.keeper&&i!==kick.shooter){const p=local(kick.positions[i]);if(p[1]>20.4&&p[1]<79.6)stats.maxEnter=Math.max(stats.maxEnter,p[0]-(100-16.5/1.05))}
  assert(frames.every(f=>f.end>f.start&&f.positions.every(p=>p.every(Number.isFinite))));
  for(let i=1;i<frames.length;i++)if(frames[i].play?.startsWith("penalty"))stats.maxJoint=Math.max(stats.maxJoint,metres(frames[i-1].to,frames[i].from));
  const report=S.matchReport.build(config,events,90,frames);
  assert.equal(report.chances.find(c=>c.minute===minute).provider,null);stats.checked++;
 }
}
assert(stats.kicks>cap*.08&&stats.kicks<cap*.5);assert(stats.goal>stats.kicks*.52&&stats.goal<stats.kicks*.9);
assert(stats.checked>5);assert(Math.abs(stats.expected-stats.goal)<Math.max(stats.kicks*.10,10));assert(stats.maxJoint<.01);
assert(stats.maxTakerGap<.01);assert(stats.maxKeeperGap<.01);assert(stats.maxEnter<.1);
console.log(JSON.stringify({fixtures:cap,...stats,preferredSlots:[...slots]}));
