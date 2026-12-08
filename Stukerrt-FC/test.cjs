
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const core=require("./src/core.js");
const start=Date.UTC(2026,11,4,19,20),s=core.newCampaign(start);
assert.equal(s.next,Date.UTC(2026,11,4,20));assert.equal(s.phase,"førkamp");
assert.ok(core.standings(s).every(row=>row.k===0&&row.p===0));
const playerShapes=new Set(),rolls=new Set();
for(let i=0;i<200;i++){
 const p=core.makePlayer("wing-"+i,"Test",i+1,"Kant"),twin=core.clone(p);playerShapes.add(JSON.stringify(p.attrs));
 const upgrades=core.award(p,core.threshold(1)),other=core.award(twin,core.threshold(1));
 assert.equal(core.rating(twin),core.rating(p));assert.deepEqual(upgrades,other);const gains=upgrades[0].gains;
 assert.equal(Object.values(gains).reduce((a,b)=>a+b),3);assert.ok(Object.keys(gains).length>=2);rolls.add(JSON.stringify(Object.entries(gains).sort()));
 const bank=core.makePlayer("gk-"+i,"Keeper",1,"Keeper");assert.equal(core.keys(bank.role).length,6);
 for(let rank=0;rank<110;rank++)core.award(bank,core.threshold(bank.level));
 assert.ok(Object.values(bank.attrs).every(n=>Number.isFinite(n)&&n<=99));assert.equal(core.rating(bank),99);
}
assert.equal(playerShapes.size,200);assert.ok(rolls.size>20);
const say=(key,txt,when=start,user="81")=>core.chat(s,{id:key,userId:user,name:"Nordlys",text:txt},when);
say("1","!signer Spiss");say("2","!klar");assert.equal(say("1","!signer Spiss").duplicate,true);
say("3","Heia!");say("4","Mer!",start+9);say("5","Mer!",start+300000);assert.equal(s.people["tw:81"].xp,10);
core.update(s,s.next-1);assert.equal(s.id,0);const first=s.next;core.update(s,first);assert.equal(s.id,1);assert.equal(s.next-first,3600000);
assert.ok(s.xi.includes("tw:81"));assert.equal(s.records.length,0);
const match=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"src/match.js"),"utf8")+"\n;({model,sample})",{SFC:core,state:s});
const scorelines=new Set();
for(let round=0;round<60;round++){
 const frames=match.model();
 assert.equal(Math.round(frames.at(-1).end),180);
 for(let i=0;i<frames.length;i++){
  const f=frames[i];assert.ok(f.end>f.start);assert.ok(Math.abs((frames[i-1]?.end||0)-f.start)<.003);
  const a=match.sample((f.start+f.end)/2);
  assert.equal(a.positions.length,22);assert.ok(a.ball.every(Number.isFinite)&&a.positions.every(x=>x.every(Number.isFinite)));
  if(f.restart)assert.ok(["corner","avspark","frispark","målspark","offside","innkast","straffe"].includes(f.type));
  if(i&&!f.restart&&!["corner","avspark"].includes(f.type)){const b=frames[i-1].to;assert.ok(Math.hypot(f.from[0]-b[0],f.from[1]-b[1])<.001)}
 }
 core.control(s,"finish",{},first+round*3600000+590000);
 assert.deepEqual(Array.from(frames.at(-1).score),[s.home,s.away]);scorelines.add(s.home+"-"+s.away);
 const rec=s.records.at(-1),pairs=[[0,rec.opp],...rec.others.map(r=>r.slice(0,2))];
 assert.equal(new Set(pairs.flat()).size,12);assert.ok(core.standings(s).every(row=>row.k===round+1));
 const prevCount=s.records.length;core.control(s,"finish");assert.equal(s.records.length,prevCount);
 const at=s.next;core.update(s,at);assert.equal(s.next-at,3600000);
}
assert.ok(scorelines.size>=8);
const replicated=core.migrate(JSON.parse(JSON.stringify(s)));assert.equal(replicated.id,s.id);assert.equal(replicated.people["tw:81"].xp,s.people["tw:81"].xp);
console.log("PASS. 200 distinct same-position cards, "+rolls.size+" upgrade combinations, 60 completed rounds, "+scorelines.size+" scorelines. Score, model, timetable and 12-team table agree.");


function testSubstitution(){
 const now=Date.UTC(2026,11,4,18,0),s=core.newCampaign(now);
 const msg=(id,text,t=now,customKey="")=>core.chat(s,{id:customKey||[id,text,t].join("/"),userId:String(id),name:"Spiller"+id,text},t);
 for(let i=1;i<=13;i++)msg(i,"!signer Kant");
 assert.equal(s.squad.length,13);assert.deepEqual(s.bench,["tw:12","tw:13"]);msg(12,"!signer",now+1);assert.equal(s.squad.length,13);
 const kick=s.next;core.update(s,kick);assert.equal(new Set(s.xi).size,11);assert.ok(s.squad.slice(0,11).every(id=>s.xi.includes(id)));assert.equal(core.reserve(s).id,"tw:12");
 core.control(s,"level",{id:"tw:3"},kick+5);core.control(s,"dismiss",{},kick+6);
 let phaseTime=kick;while(s.phase!=="pause"){phaseTime+=12000;core.update(s,phaseTime)}
 const firstXI=s.xi.slice(),score=[s.home,s.away],out=s.people["tw:3"];
 const first=msg("viewer","!bytt Spiller2",phaseTime+10,"vote-1");
 const second=msg("viewer","!bytt #"+out.num,phaseTime+20,"vote-2");
 assert.ok(first.changed&&second.changed);assert.equal(msg("viewer","!bytt #"+out.num,phaseTime+21,"vote-2").duplicate,true);
 msg("other","!bytt spiller3",phaseTime+30);assert.equal(Object.keys(s.subVotes).length,2);
 const poll=s.poll;assert.equal(s.phase,"pause");core.update(s,poll+1);assert.equal(s.phase,"spill");
 assert.equal(s.substitution.outId,"tw:3");assert.equal(s.substitution.inId,"tw:12");assert.equal(s.substitution.votes,2);assert.equal(s.pop.kind,"sub");
 assert.equal(s.xi.filter((x,i)=>x!==firstXI[i]).length,1);assert.deepEqual(s.bench,["tw:13","tw:3"]);assert.deepEqual([s.home,s.away],score);
 const clone=core.migrate(JSON.parse(JSON.stringify(s)));core.update(clone,poll+200);assert.deepEqual(clone.xi,s.xi);
 const match=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"src/match.js"),"utf8")+"\n;({model})",{SFC:core,state:s});
 const end=Array.from(match.model().at(-1).score);core.control(s,"finish",{},poll+300000);assert.deepEqual([s.home,s.away],end);
 assert.equal(out.minutes,45);assert.equal(s.people["tw:12"].minutes,45);assert.equal(s.people["tw:13"].minutes,0);
 const oldStats=core.clone(out);core.control(s,"reset-team",{},poll+303000);assert.deepEqual(out,oldStats);assert.equal(s.squad.length,0);assert.equal(s.bench.length,0);
 msg(3,"!signer",poll+304000);assert.deepEqual(s.squad,["tw:3"]);assert.deepEqual(out,oldStats);
 core.control(s,"next",{},poll+305000);assert.ok(s.xi.includes("tw:3"));assert.ok(!s.xi.includes("tw:12"));assert.equal(s.bench.length,0);
 while(s.phase!=="pause")core.control(s,"step");core.control(s,"step");assert.equal(s.substitution,null);
 console.log("PASS. First 11 starters, two ordered reserves, one counted vote per chatter, one substitution, both players credited 45 minutes, re-sign after reset preserves stats.");
}
testSubstitution();

function testRivalDevelopment(){
 const names=new Set();
 for(let club=1;club<core.clubs.length;club++){
  const fresh=core.rivalSquad(club),mature=core.rivalSquad(club,200);
  assert.deepEqual(mature,core.rivalSquad(club,20000));
  for(const [slot,p] of fresh.entries()){
   assert(!names.has(p.name));names.add(p.name);
   assert.equal(p.id,mature[slot].id);
   assert(core.rating(mature[slot])<=core.rating(p)+4);
   assert(mature[slot].trainingPoints<=24);
   for(const k of core.keys(p.role))assert(mature[slot].attrs[k]>=p.attrs[k]);
  }
 }
 assert.equal(names.size,121);
 const home=core.rivalSquad(1),away=core.rivalSquad(2),betterShots=core.clone(home),betterKeeper=core.clone(home);
 for(const p of betterShots.slice(1))p.attrs.Skudd+=15;
 for(const k of ["Grep","Refleks","Plassering","Rekkevidde"])betterKeeper[0].attrs[k]+=15;
 function goals(xi){
  const total=[0,0];for(let round=1;round<=1000;round++){
   for(const [,visiting,result] of core.fixtureChances(round,2,"Balansert",xi,false,null,away))
    if(result==="goal")total[Number(visiting)]++;
  }
  return total;
 }
 const base=goals(home);assert(goals(betterShots)[0]>base[0]);assert(goals(betterKeeper)[1]<base[1]);
 const s=core.newRehearsal(start);const frozen=core.fixturePlan(s);core.control(s,"finish",{},start+600000);
 assert.deepEqual(core.fixturePlan(core.migrate(core.clone(s))),frozen);
 assert.equal(s.rivalRound,0);core.control(s,"next",{},start+3600000);assert.equal(s.rivalRound,1);
 console.log("PASS. Rival identities, growth ceiling, shot and keeper effects, and fixture strength across save and kickoff.");
}
testRivalDevelopment();



function testMatchday(){
 const state=core.newCampaign(start);
 for(let i=0;i<13;i++)core.chat(state,{id:"s"+i,userId:"p"+i,name:core.roster[i][0],text:"!signer"},start);
 assert.equal(new Set(Object.values(state.people).slice(0,11).map(p=>p.role)).size,6);
 core.control(state,"next",{},start);
 const firstPlan=core.fixturePlan(state).filter(c=>c[0]<45);
 while(state.phase!=="pause")core.control(state,"step",{},start);
 const out=core.lineup(state)[9];core.chat(state,{id:"v",userId:"v",name:"Seer",text:"!bytt "+out.num},start+50);
 core.chat(state,{id:"t",userId:"v",name:"Seer",text:"!offensiv"},start+60);core.control(state,"step",{},start+70);
 assert.deepEqual(core.fixturePlan(state).filter(c=>c[0]<45),firstPlan);
 core.control(state,"finish",{},start+200);
 const report=state.lastReport,players=report.players;
 assert.deepEqual(report.score,[state.home,state.away]);assert.equal(players.filter(p=>p.club===0).length,12);
 assert.equal(players.find(p=>p.id===out.id).minutes,45);assert.equal(players.find(p=>p.id===state.substitution.inId).minutes,45);
 assert.equal(players.reduce((n,p)=>n+p.minutes,0),1980);
 assert.equal(players.reduce((n,p)=>n+p.goals,0),state.home+state.away);
 assert.equal(report.chances.filter(c=>c.outcome==="save").length,players.reduce((n,p)=>n+p.saves,0));
 for(const c of report.chances){assert(c.spot.every(Number.isFinite));assert(c.probability>0&&c.probability<1);assert(c.key.endsWith("-"+c.minute))}
 const allGoals=core.standings(state).reduce((n,t)=>n+t.gf,0),careers=Object.values(state.careers);
 assert.equal(careers.reduce((n,p)=>n+p.goals,0),allGoals);assert.equal(careers.reduce((n,p)=>n+p.minutes,0),6*1980);
 assert.equal(careers.reduce((n,p)=>n+p.awards,0),6);
 const before=JSON.stringify(state.careers);core.control(state,"finish",{},start+300);core.control(state,"reset-team",{},start+400);assert.equal(JSON.stringify(state.careers),before);
 const saved=core.encodeState(state),packed=JSON.parse(saved);
 assert.equal(packed.highlights,undefined);
 const restored=core.migrate({...packed,replay:{playing:false,rate:.5}});
 assert.deepEqual(restored.lastReport,report);assert.equal(restored.replay,undefined);
 for(const command of ["demo-replay","replay","replay-update"])assert.equal(core.control(restored,command,{index:0},start),false);
 assert.equal(core.matchReport.build(core.fixtureConfig(state),core.fixturePlan(state),15).chances.every(c=>c.minute<=15),true);
 assert.equal(core.standings(state).reduce((n,t)=>n+t.gd,0),0);
 const old=core.migrate(null,start),early=core.fixturePlan(old);assert.equal(old.matchEdition,undefined);assert.deepEqual(core.fixturePlan(core.migrate(JSON.parse(core.encodeState(old)))),early);
 console.log("PASS. Halftime preserves played events, all six match reports reconcile to the league, career totals survive reset, a saved slow-motion replay returns to live play.");
}
testMatchday();
function testDecisiveMoments(){
 const cuts=[[4,11],[1238,89],[4,60],[32,39,4]].map(([fixture,minute,movementVersion])=>({fixture,minute,movementVersion,balanceVersion:movementVersion>=4?1:undefined,opp:[4,1,7,9,3,11,2,6,10,5,8][(fixture-1)%11],xiCards:core.newRehearsal().xiCards,rivalRound:0,tactic:"Balansert",corner:core.corners[fixture%3]}));
 for(const [i,c] of cuts.entries()){
  const data={fixture:c.fixture,movementVersion:c.movementVersion,balanceVersion:c.balanceVersion,opp:c.opp,home:c.xiCards,away:core.rivalSquad(c.opp,c.rivalRound),tactic:c.tactic,corner:c.corner};
  const events=core.matchday.opportunities(data,core),shot=events.find(e=>e[0]===c.minute);
  if(i===0){assert.equal(shot[2],"goal");assert(["through","counter"].includes(shot[3]))}
  if(i===1){assert.equal(shot[4],0);assert.equal(shot[2],"goal");assert(shot[5].keeperUp)}
  if(i===2){assert.equal(shot[3],"rebound");assert.equal(shot[5].parentResult,"save");assert.equal(shot[2],"save")}
  const frames=core.openPlay({...data,events},core),strike=frames.find(f=>f.mode==="shot"&&f.chance[0]===c.minute);
  if(i===3){
   assert.equal(strike.finish,"goal");
   const setup=frames.slice(strike.index-8,strike.index);
   const layoff=setup.find(f=>f.play==="layoff"),back=setup.find(f=>f.returnRun);
   assert(layoff&&back);assert.equal(layoff.previousOwner,strike.shooter);
   assert.equal(layoff.id,strike.assistant);assert.equal(back.previousOwner,strike.assistant);assert.equal(back.id,strike.shooter);
  }
  assert.equal(strike.shooter,strike.previousOwner);assert.deepEqual(strike.chance,shot);
  assert.equal(frames.find(f=>f.half===1).homeDir,-1);
  assert.equal(frames.filter(f=>f.mode==="shot").length,events.length);
 }
 const home=core.newRehearsal().xiCards,away=core.rivalSquad(4),improved=core.clone(home);improved[9].attrs.Skudd+=15;
 const experiment=xi=>{let attempts=0,goals=0;for(let fixture=1;fixture<=400;fixture++){
  const events=core.matchday.opportunities({fixture,opp:4,home:xi,away,tactic:"Balansert",corner:core.corners[0],balanceVersion:1},core);
  for(const [,v,result,,slot] of events)if(!v&&slot===9){attempts++;goals+=result==="goal"}
 }return goals/attempts};
 assert(experiment(improved)>experiment(home));
 console.log("PASS. Scored counter, 89th-minute goalkeeper equaliser, genuine double save, second-half orientation and a controlled shooting-attribute experiment.");
}
testDecisiveMoments();

function testSavedMovement(){
 const state=core.newRehearsal(start);
 assert.equal(state.movementVersion,8);assert.equal(state.balanceVersion,1);
 core.control(state,"finish",{},start+600000);
 const restored=core.migrate(JSON.parse(core.encodeState(state)));
 const frames=config=>core.openPlay({...config,events:core.matchday.opportunities(config,core)},core);
 const played=frames(core.fixtureConfig(state)),again=frames(core.fixtureConfig(restored));
 assert.deepEqual(again.map(f=>[f.id,f.type,f.end,f.to]),played.map(f=>[f.id,f.type,f.end,f.to]));
 delete restored.movementVersion;delete restored.balanceVersion;
 const older=core.migrate(JSON.parse(core.encodeState(restored)));
 assert.equal(older.movementVersion,undefined);
 const previous=frames(core.fixtureConfig(older));assert(previous.every(f=>!f.returnRun&&f.play!=="overlapRun"));
 core.control(older,"next",{},start+3600000);
 assert.equal(older.movementVersion,8);
 assert.deepEqual(older.records[0],state.records[0]);
 console.log("PASS. Ball paths match live play after reload. Older fixtures retain their movement until the next kickoff.");
}
testSavedMovement();

function testMatureTeamBalance(){
 const home=core.newRehearsal(start).xiCards,strong=core.clone(home);
 for(const card of strong)for(const stat of core.keys(card.role))card.attrs[stat]=Math.min(99,card.attrs[stat]+20);
 const results=[0,0,0];
 for(let fixture=1;fixture<=1100;fixture++){
  const opp=fixture%11+1,game={fixture,opp,away:core.rivalSquad(opp,100),corner:core.corners[fixture%3],tactic:"Balansert"};
  for(const [index,[cards,version]] of [[home,1],[strong,1],[strong,0]].entries()){
   const events=core.matchday.opportunities({...game,home:cards,balanceVersion:version},core),score=[0,0];
   for(const e of events)if(e[2]==="goal")score[+e[1]]++;
   results[index]+=score[0]>score[1];
  }
 }
 assert(results[1]>results[0]+200);assert(results[1]<results[2]-70);assert(results[1]<.87*1100);
 console.log("PASS. Mature cards retain an advantage and opponents still win matches under the new rating curve.");
}
testMatureTeamBalance();

function testBroadcastClock(){
 const s=core.newRehearsal(start);
 assert.equal(core.matchday.secondsPerMinute(s)*45,90);
 const length=2000;
 assert.equal(core.seconds(s,start+length/2),1);
 const old=core.clone(s);old.movementVersion=3;delete old.clockVersion;old.minuteLengths=Array(45).fill(2000);
 const imported=core.migrate(old,start+1000);
 assert(Math.abs(core.seconds(imported,start+1000)-3)<.004);
 core.control(s,"pause",{},start+length/2);
 const frozen=core.seconds(s,start+20000);
 assert.equal(frozen,1);
 core.control(s,"pause",{},start+1000+length/2);
 const kickoff=start+1000;
 core.update(s,kickoff+89999);assert.equal(s.minute,44);
 core.update(s,kickoff+90000);assert.equal(s.phase,"pause");
 core.update(s,kickoff+124999);assert.equal(s.phase,"pause");
 core.update(s,kickoff+125000);assert.equal(s.phase,"spill");
 assert.equal(core.matchday.secondsPerMinute(s)*45,90);
 const saved=core.migrate(JSON.parse(core.encodeState(s)),kickoff+130000);
 assert.equal(saved.clockVersion,2);
 core.update(saved,kickoff+214999);assert.equal(saved.minute,89);
 core.update(saved,kickoff+215000);assert.equal(saved.phase,"slutt");
 assert.equal(saved.completedAt,kickoff+215000);assert.equal(saved.next,start+3600000);
 console.log("PASS. Two 90-second halves, 35-second ballot, continuous animation, saved clock and hourly kickoff.");
}
testBroadcastClock();

function testContinuousFieldClock(){
 const match=core.newRehearsal(start);
 // Render independently from irregular host ticks. The old clock stopped at
 // every minute boundary until the operator/OBS packet arrived.
 for(const hz of [30,60,144]){
  let packet=core.clone(match),latest=0;
  for(let i=0;i<8*hz;i++){
   const elapsed=i*1000/hz,now=start+elapsed;
   if(elapsed-latest>=743){core.update(packet,now);latest=elapsed}
   assert(Math.abs(core.seconds(packet,now)-elapsed/1000)<.00001);
  }
 }
 core.control(match,"pause",{},start+2450);
 assert.equal(core.seconds(match,start+4500),2.45);
 core.control(match,"pause",{},start+5450);
 assert.equal(core.seconds(match,start+6050),3.05);
 core.update(match,start+218000);
 assert.equal(match.phase,"slutt");assert.equal(match.completedAt,start+218000);
 const restored=core.migrate(JSON.parse(core.encodeState(match)),start+220000);
 assert.deepEqual(restored.lastReport.score,[match.home,match.away]);
 const legacy=core.newRehearsal(start);legacy.movementVersion=3;delete legacy.clockVersion;
 legacy.minute=12;legacy.paused=true;legacy.offset=700;legacy.minuteLengths=Array(45).fill(2100);
 core.migrate(legacy,start+3000);
 assert.equal(core.seconds(legacy,start+3000),74);
 assert.equal(core.seconds(core.migrate(legacy,start+4000),start+4000),74);
 console.log("PASS. Field time stays 1:1 at 30, 60 and 144 Hz between delayed ticks, including pause, reload and halftime.");
}
testContinuousFieldClock();

function testFirstTouches(){
 const state=core.newRehearsal(start),ui={clipSource:null};
 const sim=vm.runInNewContext(fs.readFileSync(path.join(__dirname,"src/match.js"),"utf8")+"\n;({model,sample})",{SFC:core,state,ui});
 let checked=0;
 for(let game=0;game<70;game++){
  const frames=sim.model();
  for(const [index,f] of frames.entries()){
   if(!index||f.restart)continue;
   const before=frames[index-1];
   if(before.mode!=="pass"||before.id!==f.previousOwner)continue;
   const left=sim.sample(f.start-.00001),right=sim.sample(f.start+.00001);
   assert(Math.hypot(left.ball[0]-right.ball[0],left.ball[1]-right.ball[1])<.003,JSON.stringify({game,t:f.start,previous:before.type,action:f.type,id:f.id,owner:f.previousOwner,left:left.ball,right:right.ball,from:f.from,prior:before.to,release:f.release,elapsed:f.end-f.start}));
   assert(Math.abs(left.height-right.height)<.003,JSON.stringify({game,t:f.start,previous:before.type,action:f.type,left:left.height,right:right.height}));
   for(let p=0;p<22;p++)assert(Math.hypot(left.positions[p][0]-right.positions[p][0],left.positions[p][1]-right.positions[p][1])<.001);
   checked++;
  }
  core.control(state,"next",{},start+(game+1)*3600000);
 }
 assert(checked>2000);console.log("PASS. "+checked+" pass receptions have continuous ball, player and height coordinates.");
}
testFirstTouches();

// Positions, ball paths and event times recorded by the preceding release.
// Round coordinates to a tenth of a millimetre before hashing so harmless
// platform-specific floating-point differences do not affect the fixtures.
function checkSavedFixtures(){
 const expected=[
  "a43219b0acce26aa3711801a58c7fe3e238e83b5d6c99f52277ad71de3a4ddf4",
  "36f68f1f5e8fdf357a6b3b060dc8b2bbbcba22de07bfc3ca330ee33b21f0e6f6",
  "36f68f1f5e8fdf357a6b3b060dc8b2bbbcba22de07bfc3ca330ee33b21f0e6f6",
  "807b91948fafc4a7b083fcd50a122a489f3c036aa2af9667e7fd46b8afa0f52b"
 ];
 for(const [index,digest] of expected.entries()){
  const hash=require("node:crypto").createHash("sha256");
  for(const id of [1,17,48]){
   const state=core.newRehearsal(0);
   Object.assign(state,{id,opp:id%11+1,movementVersion:index+1,corner:core.corners[id%3],tactic:core.tactics[id%3]});
   const frames=core.openPlay({...core.fixtureConfig(state),events:core.fixturePlan(state)},core);
   hash.update(JSON.stringify(frames.map(f=>[f.type,f.start,f.end,f.id,f.positions,f.next,f.from,f.to,f.score]),
    (_,value)=>typeof value==="number"?Math.round(value*10000):value));
  }
  assert.equal(hash.digest("hex"),digest);
 }
 console.log("PASS. Saved fixtures reproduce the prior release across four movement versions.");
}
checkSavedFixtures();
