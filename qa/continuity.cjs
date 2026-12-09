"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const S=require("../Stukerrt-FC/src/core.js");
const dir=path.resolve(process.argv[2]||path.join(__dirname,"../reference/previous-release")),previous=require(path.join(dir,"Stukerrt-FC/src/core.js"));
const round=1900000000000,hash=a=>crypto.createHash("sha256").update(JSON.stringify(a)).digest("hex");
const fields=f=>[f.type,f.start,f.end,f.previousOwner,f.id,f.positions,f.next,f.from,f.to,f.score];
const s=previous.newCampaign(round);let checked=0;
for(let i=0;i<15;i++)previous.chat(s,{id:"s"+i,userId:"u"+i,name:"Kamp "+i,text:"!signer"},round);
for(let i=0;i<12;i++){
 const t=round+i*3600000;previous.control(s,"next",{},t);
 for(const when of [0,48000,90500,141000]){
  previous.update(s,t+when);
  if(s.phase==="pause")previous.chat(s,{id:"b"+i,userId:"u8",name:"Kamp 8",text:"!bytt "+s.xiCards[8].num},t+when);
  const saved=previous.encodeState(s),newState=S.decodeState(saved,t+when);
  assert.deepEqual(S.fixturePlan(newState),previous.fixturePlan(s));
  const oldFrames=previous.openPlay({...previous.fixtureConfig(s),events:previous.fixturePlan(s)},previous);
  const newFrames=S.openPlay({...S.fixtureConfig(newState),events:S.fixturePlan(newState)},S);
  assert.equal(hash(oldFrames.map(fields)),hash(newFrames.map(fields)));
  S.control(newState,"finish",{},t+240000);const oldEnd=previous.decodeState(saved,t+when);previous.control(oldEnd,"finish",{},t+240000);
  assert.deepEqual(newState.records,oldEnd.records);assert.deepEqual(newState.xi,oldEnd.xi);
  assert.equal(newState.lastReport.score.join(),oldEnd.lastReport.score.join());
  for(const [id,p] of Object.entries(oldEnd.people))assert.equal(S.rating(newState.people[id]),previous.rating(p));
  checked++;
 }
 previous.control(s,"finish",{},t+240000);
}
const after=S.decodeState(previous.encodeState(s),round+12*3600000);
S.control(after,"next",{},round+12*3600000);assert.equal(after.movementVersion,8);assert.equal(after.records.length,12);
assert(fs.existsSync(path.join(dir,"SHA256SUMS.txt")));
console.log(JSON.stringify({oldVersion:s.movementVersion,independentSavedStates:checked,rounds:12,restoredPeople:Object.keys(after.people).length,upgradeVersion:after.movementVersion}));
