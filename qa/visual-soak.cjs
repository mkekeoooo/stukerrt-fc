const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{loadRenderer}=require("./render.cjs");
const root=path.resolve(__dirname,"../Stukerrt-FC"),folder=process.argv[2]?path.resolve(process.argv[2]):fs.mkdtempSync(path.join(__dirname,"visual-")),wait=ms=>new Promise(r=>setTimeout(r,ms));
const variants=[[360,224,1,"tv",false],[480,309,1,"tv",false],[640,405,1,"tv",false],[640,405,1,"tactics",false],[480,309,2,"tv",false],[640,405,1,"tv",true]];
fs.mkdirSync(folder,{recursive:true});
async function match(id){
 const [width,height,dpi,mode,reduce]=variants[(id-1)%variants.length],{api,cv}=loadRenderer(root,id,width,height,dpi,reduce),s=api.state();
 const intervals=[],costs=[],contacts=[],errors=[],latePackets=[],target=1000/60;let due=0,previousPaint=0,lastAction=null,lastField=-1,frames=0,missed=0,lastPacket=0,actionSamples=0;
 const kickoff=Date.now(),start=performance.now();s.stamp=kickoff;s.next=kickoff+3600000;
 for(;;){
  if(performance.now()<due)await wait(Math.max(0,due-performance.now()));
  const now=Date.now(),begin=performance.now();
  if(now-lastPacket>251){api.advance(now);lastPacket=now}
  const playing=s.phase==="spill"&&!s.paused,field=api.core.seconds(s,now),pitch=s.phase==="pause"||s.minute<45&&field===90?Math.min(89.999999,field):field;
  const scene=api.draw(cv,pitch,mode);
  const cost=performance.now()-begin;
  assert(field>=lastField-1e-4);lastField=field;
  if(playing&&lastAction){
   costs.push(cost);
   if(lastAction!==scene.frame&&lastAction.mode==="pass")contacts.push(cost);
   if(previousPaint)intervals.push(begin-previousPaint);
  }
  if(scene.frame.mode==="shot")actionSamples++;
  lastAction=scene.frame;previousPaint=begin;frames++;
  if(s.phase==="slutt"){assert.equal(s.completedAt-kickoff,215000);assert.deepEqual(Array.from(scene.frame.score),[s.home,s.away]);break}
  const interval=playing?target:200;if(!due)due=begin;due+=interval;
  if(due<begin){if(playing)missed+=Math.floor((begin-due)/interval)+1;due=begin+interval}
 }
 function stats(a){a.sort((x,y)=>x-y);return [0.5,.95,.99].map(q=>Number(a[Math.min(a.length-1,Math.floor(a.length*q))].toFixed(2)))}
 const result={id,width,height,dpi,mode,reduce,frames,contacts:contacts.length,costMs:stats(costs),contactMs:stats(contacts),intervalMs:stats(intervals),missed,actionSamples,ms:Math.round(performance.now()-start)};
 fs.appendFileSync(path.join(folder,"results.ndjson"),JSON.stringify(result)+"\n");console.log(result);
}
(async()=>{for(let i=Number(process.argv[3]||1);i<=Number(process.argv[4]||21);i++)await match(i)})().catch(err=>{fs.appendFileSync(path.join(folder,"results.ndjson"),JSON.stringify({error:String(err)})+"\n");console.error(err);process.exitCode=1});
