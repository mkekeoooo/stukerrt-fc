"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
const S=require("../Stukerrt-FC/src/core.js"),{createHost}=require("../Stukerrt-FC/host.cjs"),{attach}=require("./host-requests.cjs");
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function finishAfterRestart(bytes,fixture,kickoff){
 const scratch=fs.realpathSync(os.tmpdir()),work=fs.mkdtempSync(path.join(scratch,"sfc-scheduled-restart-"));
 fs.writeFileSync(path.join(work,"league.json"),bytes);
 const saved=S.decodeState(bytes);assert.equal(saved.id,fixture);assert.equal(saved.phase,"spill");
 let view,chat,stream,voted=false;
 const host=createHost({folder:work,port:0,live:true,listenForChat:options=>{chat=options.onChat;options.status("Lokal prøve");return {close(){}}}});
 const seen=new Set(),address=await host.start(),api=attach(host,address);
 try{
  await api.request("/studio");
  stream=await api.request("/events?studio=1&clock=1&roster=summary","GET",null,api.headers(),packet=>{
   if(packet.clock)Object.assign(view,packet.clock);else view=packet.state;
   if(view)seen.add(view.phase);
  });
  assert.equal(view.id,fixture);
  while(view.phase!=="slutt"){
   assert(Date.now()<kickoff+227000,"Recovered fixture missed its final whistle");
   if(view.phase==="pause"&&!voted){chat({id:"recovery-vote",userId:"watcher",name:"Trener",text:"!formasjon 433"});voted=true}
   await wait(250);
  }
  assert(voted);assert.equal(view.formation,"4-3-3");assert.equal(view.completedAt,kickoff+215000);
  assert.equal(view.roundsPlayed,saved.records.length+1);assert.deepEqual(view.lastReport.score,[view.home,view.away]);
 }finally{stream?.close();await host.stop()}
 const disk=S.decodeState(fs.readFileSync(path.join(work,"league.json"),"utf8"));
 assert.equal(disk.records.length,view.roundsPlayed);assert.deepEqual(disk.lastReport.score,view.lastReport.score);
 assert.deepEqual([...seen],["spill","pause","slutt"]);
 const result={fixture,kickoff,stage:"recovered-full-time",fullTime:disk.completedAt,score:disk.lastReport.score,rounds:disk.records.length,
  next:disk.next,halftimeVote:voted,fromSavedKickoff:true,persisted:true};
 const real=fs.realpathSync(work);assert(path.dirname(real)===scratch&&/^sfc-scheduled-restart-[a-zA-Z0-9]{6}$/.test(path.basename(real)));
 fs.rmSync(real,{recursive:true});return result;
}
async function main(){
 if(process.argv[2]==="--rehearsal"){
  const now=Date.now(),s=S.newCampaign(now);
  S.control(s,"next",{},now);console.log(JSON.stringify(await finishAfterRestart(S.encodeState(s),s.id,now)));return;
 }
 const folder=path.resolve(process.argv[2]),log=path.join(folder,"results.ndjson"),target=Number(process.argv[3]||4);
 while(true){
  const rows=fs.readFileSync(log,"utf8").trim().split(/\r?\n/).map(s=>JSON.parse(s));
  const first=rows.find(r=>r.stage==="waiting"),due=first.firstNext+(target-1)*3600000;
  assert(Date.now()<due+20000,"Expected the saved kickoff within 20 seconds");
  if(rows.some(r=>r.stage==="passed"&&r.kickoffs===target)){
   const k=rows.find(r=>r.stage==="kickoff"&&r.count===target);
   const result=await finishAfterRestart(fs.readFileSync(path.join(folder,"league.json"),"utf8"),k.fixture,k.kickoff);
   fs.writeFileSync(path.join(folder,"restart-result.json"),JSON.stringify(result,null,2)+"\n");
   console.log(JSON.stringify(result));return;
  }
  await wait(Math.max(150,Math.min(45000,due-Date.now()-1000)));
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
