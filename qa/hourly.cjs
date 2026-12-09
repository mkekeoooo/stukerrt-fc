"use strict";
// Exercise the wall-clock schedule of an unattended broadcast. No Twitch
// credentials or external channel are involved. Preserve every real kickoff.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {attach}=require("./host-requests.cjs"),S=require("../Stukerrt-FC/src/core.js");
const folder=path.resolve(process.argv[2]||path.join(__dirname,"hourly-schedule")),planned=Number(process.argv[3]||4);
const wait=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(folder,{recursive:true});
const log=row=>{const out={time:Date.now(),...row};fs.appendFileSync(path.join(folder,"results.ndjson"),JSON.stringify(out)+"\n");console.log(out)};
async function main(){
 const firstNext=(Math.floor(Date.now()/3600000)+1)*3600000;
 let count=0,lastCompleted=0,kickoff=0,standby=0,view,signed=false,checked=false;
 while(count<planned){
  for(const key of Object.keys(require.cache))if(key.includes(path.sep+"Stukerrt-FC"+path.sep))delete require.cache[key];
  let onChat;
  const {createHost}=require("../Stukerrt-FC/host.cjs"),host=createHost({folder,port:0,live:true,listenForChat:options=>{onChat=options.onChat;options.status("Lokal inngang");return {close(){}}}});
  await host.start();host.server.address=()=>({port:4173});
  const h=attach(host);await h.request("/studio");
  const stream=await h.request("/events?studio=1&clock=1&roster=summary","GET",null,h.headers(),p=>{if(p.clock)Object.assign(view,p.clock);else view=p.state});
  if(!signed){for(let i=1;i<=13;i++)onChat({id:"s"+i,userId:"u"+i,name:"Timevakt"+i,text:"!signer"});signed=true;log({stage:"waiting",firstNext,players:13})}
  try{
   while(true){
    if(Date.now()>firstNext+(planned-1)*3600000+30000)throw Error("Hourly kickoff missed");
    if((view.phase==="slutt"||view.phase==="forkamp")&&view.id===lastCompleted){standby++;assert.equal(view.next,firstNext+count*3600000)}
    if(view.phase==="spill"&&view.id===count+1){
     kickoff=view.stamp-view.minute*2000;const due=firstNext+count*3600000;
     assert.equal(kickoff,due);count++;checked=false;log({stage:"kickoff",count,fixture:view.id,kickoff,standby});standby=0;
     if(count===planned)break;
    }
    if(view.phase==="pause"&&!checked){
     onChat({id:"shape"+count,userId:"v",name:"Trener",text:"!formasjon 4231"});
     onChat({id:"sub"+count,userId:"v",name:"Trener",text:"!bytt "+view.xiCards[8].num});
     checked=true;
    }
    if(view.phase==="slutt"&&view.id>lastCompleted){
     assert(checked);assert.equal(view.completedAt-kickoff,215000);assert.equal(view.formation,"4-2-3-1");assert.equal(view.roundsPlayed,count);
     assert.deepEqual(view.lastReport.score,[view.home,view.away]);lastCompleted=view.id;
     log({stage:"finished",count,score:view.lastReport.score,next:view.next,rounds:view.roundsPlayed});break;
    }
    await wait(view.phase==="forkamp"||view.phase==="slutt"?Math.max(100,Math.min(5000,view.next-Date.now()+30)):330);
   }
  }finally{stream.close();await host.stop()}
  if(count<planned){const bytes=fs.readFileSync(path.join(folder,"league.json"),"utf8");assert.equal(S.decodeState(bytes).records.length,lastCompleted)}
 }
 log({stage:"passed",kickoffs:count,fullMatches:lastCompleted});
}
main().catch(e=>{log({failure:String(e),stack:e.stack});process.exitCode=1});
