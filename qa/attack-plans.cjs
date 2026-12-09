"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const start=1900000000000,game=S.newCampaign(start);
S.control(game,"attack-channel",{value:"left"},start);
S.control(game,"next",{},start);
assert.equal(game.firstChannel,"left");
const getFrames=s=>S.openPlay({...S.fixtureConfig(s),events:S.fixturePlan(s)},S);
const original=JSON.stringify(getFrames(game).filter(f=>!f.half));
S.update(game,start+90000);
let k=0;
const vote=(id,cmd)=>S.chat(game,{id:String(++k),userId:id,name:id,text:"!angrep "+cmd},start+90000+k);
vote("a","midten");vote("a","høyre");vote("b","midten");
assert.equal(S.channelBallot(game).selected,"left");assert.equal(Object.keys(game.channelVotes).length,2);
vote("b","høyre");assert.equal(S.channelBallot(game).selected,"right");
S.control(game,"attack-channel",{value:"middle",window:"next"},start+90010);
assert.equal(S.channelBallot(game).selected,"right");
S.update(game,start+125000);
assert.equal(game.channel,"right");assert.equal(game.nextChannel,"middle");
assert.equal(JSON.stringify(getFrames(game).filter(f=>!f.half)),original);
assert.deepEqual(getFrames(S.decodeState(S.encodeState(game))),getFrames(game));
const value={},count=Number(process.argv[2]||300);
for(const name of Object.keys(S.matchday.channels)){
 const stat=value[name]={shots:0,left:0,cross:0,through:0,territory:[0,0,0]};
 for(let i=1;i<=count;i++){
  const opp=i%11+1;
  const config={...S.fixtureConfig(game),fixture:i,opp,away:S.rivalSquad(opp),channel:name,firstChannel:name};
  const events=S.matchday.opportunities(config,S);
  for(const [,visiting,,pattern,,info] of events){
   if(visiting||!["through","counter","cutback","cross","distance"].includes(pattern))continue;
   stat.shots++;stat.left+=Number(info.flank===-1);stat.cross+=Number(pattern==="cross"||pattern==="cutback");stat.through+=Number(pattern==="through");
  }
  const frames=S.openPlay({...config,events},S),r=S.matchReport.build(config,events,90,frames);
  r.tracking.teams[0].channels.forEach((v,j)=>stat.territory[j]+=v);
 }
 stat.territory=stat.territory.map(Math.round);
}
assert(value.left.left/value.left.shots>.67);assert(value.right.left/value.right.shots<.33);
assert(value.middle.through>value.auto.through);assert(value.left.cross>value.middle.cross);
assert(value.left.territory[0]>value.right.territory[0]);assert(value.right.territory[2]>value.left.territory[2]);
console.log(JSON.stringify({fixturesPerPlan:count,value}));
