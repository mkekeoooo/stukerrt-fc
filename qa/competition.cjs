"use strict";
const assert=require("node:assert/strict");
const S=require("../Stukerrt-FC/src/core.js");
const start=1900000000000;
const s=S.newCampaign(start);
const chat=(id,cmd,n)=>S.chat(s,{id:cmd+":"+n,userId:id,name:"Kaptein",text:cmd},start+n);
chat("1","!signer Spiss",0);chat("1","!trening Skudd",1);
const viewer=s.people["tw:1"],base=viewer.attrs.Skudd;
const roll=S.award(viewer,40)[0];assert(roll.gains.Skudd>=1&&viewer.attrs.Skudd>base);
assert.equal(Object.values(roll.gains).reduce((a,b)=>a+b),3);
let allPairings=new Set(),firstSeason=null,checks=0,collected=0;
const hostLegs=new Map(),homeCounts=Array(12).fill(0);
for(let round=1;round<=23;round++){
 const now=start+round*3600000,formation=Object.keys(S.matchday.formations)[round%4];
 S.control(s,"formation",{value:formation},now-1);S.control(s,"next",{},now);
 assert.equal(s.formation,formation);assert.equal(S.seasonBook(s).number,Math.ceil(round/11));
 assert.equal(S.seasonBook(s).week,(round-1)%11+1);
 const fixture=S.liveRound(s);assert.equal(fixture.length,6);
 assert.equal(new Set(fixture.flatMap(f=>[f.a,f.b])).size,12);
 if(round<=11)for(const f of fixture){const key=[f.a,f.b].sort((a,b)=>a-b).join("/");assert(!allPairings.has(key));allPairings.add(key)}
 if(round<=22)for(const [i,f] of fixture.entries()){const shown=S.venueFixture(f,s.groundRound,i),key=[f.a,f.b].sort((a,b)=>a-b).join("/");if(round<=11){homeCounts[shown.a]++;hostLegs.set(key,shown.a)}else assert.equal(hostLegs.get(key),shown.b)}
 assert(fixture.every(f=>f.goals.length===0&&f.score.join()==="0,0"&&f.shots.join()==="0,0"));
 let first=JSON.stringify(S.fixturePlan(s).filter(c=>c[0]<=45)),firstFrames;
 function frames(){const config=S.fixtureConfig(s);return S.openPlay({...config,events:S.fixturePlan(s)},{matchday:S.matchday,rng:S.rng,hash:S.hash})}
 if(round<=4)firstFrames=JSON.stringify(frames().filter(f=>!f.half));
 S.update(s,now+90000);assert.equal(s.phase,"pause");
 const firstLive=S.liveRound(s);
 assert(firstLive.every(f=>f.goals.every(g=>g.minute<=45)));
 S.control(s,"formation",{value:"4-4-2"},now+90001);S.update(s,now+125000);
 assert.equal(s.formation,"4-4-2");assert.equal(JSON.stringify(S.fixturePlan(s).filter(c=>c[0]<=45)),first);
 if(firstFrames)assert.equal(JSON.stringify(frames().filter(f=>!f.half)),firstFrames);
 for(const minute of [46,63,79,89]){
  S.update(s,now+35000+minute*2000);
  const live=S.liveRound(s);for(const [i,f] of live.entries()){
   assert(f.goals.every(g=>g.minute<=minute));assert(f.score.every((v,side)=>v>=firstLive[i].score[side]&&v<=f.shots[side]));
   assert.deepEqual(f.score,[0,1].map(side=>f.goals.filter(g=>g.side===side).length));checks++;
  }
 }
 S.update(s,now+215000);assert.equal(s.phase,"slutt");
 const book=S.seasonBook(s),f=S.liveRound(s),record=s.records.at(-1);
 assert.equal(book.week,(round-1)%11+1);assert.equal(book.number,Math.ceil(round/11));
 assert.deepEqual(f.slice(1).map(m=>[m.a,m.b,...m.score]),record.others);
 assert.deepEqual(S.competitionTable(book.rounds.slice(0,-1),f),S.competitionTable(book.rounds));
 assert(S.competitionTable(book.rounds).every(team=>team.k===book.week));
 assert.equal(record.summaries.length,6);
 assert.equal(new Set(record.eleven.map(p=>p.id)).size,11);assert.deepEqual(record.eleven.map(p=>p.slot),Array.from({length:11},(_,i)=>i));
 const xpState=JSON.stringify(viewer.lastReward);S.control(s,"finish",{},now+216000);assert.equal(JSON.stringify(viewer.lastReward),xpState);
 for(const [i,m] of f.entries()){assert.equal(record.summaries[i].goals.length,m.goals.length);collected+=m.goals.length}
 if(round%11===0){assert.equal(book.champions.length,round/11);assert.equal(book.champions.at(-1).club,S.competitionTable(book.rounds)[0].id);assert(record.honours.goals)}
 if(round===11)firstSeason=JSON.stringify(S.competitionTable(book.rounds));
}
assert.equal(allPairings.size,66);
assert(homeCounts.every(c=>c===5||c===6));assert.equal(S.careerProfile(s,0,viewer.id).objectives[0].value,1);
assert.equal(JSON.stringify(S.competitionTable(S.campaignSeason(s,1).rounds)),firstSeason);
const copy=S.decodeState(S.encodeState(s),start);
assert.deepEqual(S.seasonBook(copy),S.seasonBook(s));
const p=S.careerProfile(copy,0,viewer.id);
assert.equal(p.entry.recent.length,10);assert.equal(p.entry.games,23);assert.equal(p.entry.season.games,1);
assert(p.entry.recent.every(line=>line.minutes===90&&line.rating>=4&&line.rating<=10));
assert(S.careerDirectory(s,0).some(q=>q.id===viewer.id));
assert.equal(s.careers[viewer.id].games,23);
const result=chat("1","!karriere",999);assert(result.reply.includes("23 kamper"));
console.log(JSON.stringify({rounds:23,uniqueSeasonFixtures:allPairings.size,liveScoreChecks:checks,archivedGoals:collected,champions:S.seasonBook(s).champions,career:p.entry.recent.length,bytes:Buffer.byteLength(S.encodeState(s))}));
