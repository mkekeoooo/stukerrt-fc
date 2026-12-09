const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../Stukerrt-FC"),folder=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(__dirname,"watch-"));
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
fs.mkdirSync(folder,{recursive:true});
const log=row=>{console.log(JSON.stringify(row));fs.appendFileSync(path.join(folder,"results.ndjson"),JSON.stringify(row)+"\n")};
async function watch(n){
 for(const p of Object.keys(require.cache))if(p.startsWith(root+path.sep))delete require.cache[p];
 const core=require(path.join(root,"src/core.js")),save=path.join(folder,"league.json");
 const s=n===1?core.newCampaign():core.migrate(JSON.parse(fs.readFileSync(save,"utf8")));
 if(n===1)for(let i=1;i<=13;i++)core.chat(s,{id:"s"+i,userId:"u"+i,name:"Spiller"+i,text:"!signer"});
 const kickoff=Date.now();core.control(s,"next",{},kickoff);
 const env={SFC:core,state:core.clone(s),ui:{},console};
 const match=vm.runInNewContext(fs.readFileSync(path.join(root,"src/match.js"),"utf8")+"\n;({model,sample})",env);
 let lastPoll=0,nextPacket=0,pending=null,last=0,samples=0,receptions=0,previous=null,voted=false,maxDrift=0;
 // Render independently from the host tick, with a delayed observer snapshot.
 for(;;){
  const now=Date.now();
  if(pending&&now>=nextPacket){env.state=pending;pending=null}
  if(now-lastPoll>=250){
   if(core.update(s,now)){
    pending=core.clone(s);nextPacket=now+95+(n%4)*61;
   }
   lastPoll=now;
  }
  if(s.phase==="pause"&&!voted){
   core.chat(s,{id:"v"+n,userId:"voter",name:"Benken",text:"!bytt "+s.xiCards[9].num},now);
   core.chat(s,{id:"t"+n,userId:"voter",name:"Benken",text:n%2?"!offensiv":"!defensiv"},now);
   voted=true;
  }
  const field=core.seconds(env.state,now),scene=match.sample(field);
  assert(field>=last-.001,"observer clock moved backwards");
  assert(scene.positions.every(p=>p.every(Number.isFinite))&&scene.ball.every(Number.isFinite));
  if(env.state.phase==="spill"){
   const expected=Math.min(env.state.minute<45?90:180,(now-kickoff)/1000-(env.state.minute>=45?35:0));
   maxDrift=Math.max(maxDrift,Math.abs(expected-field));
  }
  if(previous&&previous!==scene.frame&&previous.mode==="pass")receptions++;
  previous=scene.frame;last=field;samples++;
  if(env.state.phase==="slutt"){
   assert(voted);assert.equal(s.completedAt-kickoff,215000);assert(maxDrift<.01);
   assert.deepEqual(s.lastReport.score,[...scene.frame.score]);fs.writeFileSync(save,core.encodeState(s));
   log({round:n,fixture:s.id,score:s.lastReport.score,samples,receptions,elapsed:s.completedAt-kickoff,maxDrift});
   return;
  }
  await wait(29+n%7);
 }
}
(async()=>{for(let n=Number(process.argv[3]||1);n<=Number(process.argv[4]||31);n++)await watch(n)})().catch(err=>{log({failure:String(err),stack:err.stack});process.exitCode=1});
