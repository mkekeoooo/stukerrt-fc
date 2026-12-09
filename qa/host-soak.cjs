const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {attach}=require("./host-requests.cjs");
const root=path.resolve(__dirname,"../Stukerrt-FC"),folder=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(__dirname,"studio-"));
const core=require(path.join(root,"src/core.js")),file=path.join(folder,"rehearsal.json");
const wait=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(folder,{recursive:true});
if(!fs.existsSync(file)){
const seed=core.newCampaign();
for(let i=0;i<650;i++)core.chat(seed,{id:"s"+i,userId:"viewer"+i,name:"Supporter"+i,text:"!signer"});
seed.pop=null;seed.queue=[];fs.writeFileSync(file,core.encodeState(seed));
}
async function match(n){
 const module=path.join(root,"host.cjs");for(const item of Object.keys(require.cache))if(item.startsWith(root+path.sep))delete require.cache[item];
 const host=require(module).createHost({folder});host.server.address=()=>({port:4173});
 const {request,headers}=attach(host),studio=await request("/studio"),token=studio.body.match(/name="sfc-operator" content="([^"]+)"/)[1];
 const post=async(route,data)=>{const r=await request("/operator/"+route,"POST",data,{"content-type":"application/json","x-sfc-operator":token});assert.equal(r.status,200);return JSON.parse(r.body)};
 const full=await post("control",{action:"next"}),kick=full.state.stamp;
 let observer,legacy,revisions=[],tiny=0,large=0,tinyBytes=0,largeBytes=0,maxDelta=0,priorClock=0,recv=0,breakVote=false,gotVote=false;
 const compact=(packet,bytes)=>{
  if(packet.clock){assert(observer&&observer.id===packet.clock.id);Object.assign(observer,packet.clock);tiny++;tinyBytes+=bytes;maxDelta=Math.max(bytes,maxDelta)}
  else{observer=packet.state;large++;largeBytes+=bytes}
  assert(!revisions.length||packet.revision>=revisions.at(-1));revisions.push(packet.revision);
 };
 const a=await request("/events?studio=1&clock=1&roster=summary","GET",null,headers(),compact);
 const b=await request("/events","GET",null,{},packet=>{assert(packet.state);legacy=packet.state;assert.equal(Object.keys(legacy.people).length,0)});
 try{
  for(;;){
   if(Date.now()>kick+222000)throw Error("Match timeout "+n);
   const elapsed=core.seconds(observer);
   assert(elapsed>=priorClock-.002);priorClock=elapsed;recv++;
   assert.equal(observer.id,legacy.id);assert.equal(observer.home,legacy.home);assert.equal(observer.away,legacy.away);
   if(observer.phase==="pause"&&!breakVote){
    breakVote=true;
    await post("chat",{id:"t"+n,userId:"chair",name:"Benk",text:"!offensiv"});
    await post("chat",{id:"v"+n,userId:"chair",name:"Benk",text:"!bytt "+observer.xiCards[9].num});
    if(observer.tacticalVersion)await post("chat",{id:"f"+n,userId:"chair",name:"Benk",text:"!formasjon "+(n%2?"442":"3421")});
   }
   if(observer.phase==="pause"&&observer.subVotes.length)gotVote=true;
   if(observer.phase==="slutt"){
    assert(gotVote);assert.equal(observer.completedAt-kick,215000);
    assert.deepEqual(observer.lastReport.score,[legacy.home,legacy.away]);assert(tiny>=65&&maxDelta<200);
    if(observer.tacticalVersion){
     assert.equal(observer.formation,n%2?"4-4-2":"3-4-2-1");
     const auth={"x-sfc-operator":token},season=await request("/operator/season?number="+observer.seasonBook.number,"GET",null,auth);
     assert.equal(season.status,200);const last=JSON.parse(season.body).rounds.at(-1);
     assert.deepEqual([last.home,last.away],observer.lastReport.score);assert.equal(last.others.length,5);
     const profile=await request("/operator/profile?club=0&id="+encodeURIComponent(observer.xi[1]),"GET",null,auth);
     assert.equal(profile.status,200);assert.equal(JSON.parse(profile.body).entry.recent[0].round,observer.roundsPlayed);
    }
    const row={n,people:observer.squadSize,score:observer.lastReport.score,seconds:(observer.completedAt-kick)/1000,samples:recv,clockPackets:tiny,fullPackets:large,meanClockBytes:Math.round(tinyBytes/tiny),meanStudioBytes:Math.round(largeBytes/large)};
    fs.appendFileSync(path.join(folder,"results.ndjson"),JSON.stringify(row)+"\n");console.log(row);return;
   }
   await wait(61);
  }
 }finally{a.close();b.close();await host.stop()}
}
(async()=>{for(let n=1+Number(process.argv[3]||0);n<=Number(process.argv[4]||24);n++)await match(n)})().catch(err=>{fs.appendFileSync(path.join(folder,"results.ndjson"),JSON.stringify({error:String(err)})+"\n");console.error(err);process.exitCode=1});
