const assert=require("node:assert/strict"),path=require("node:path"),{loadRenderer}=require("./render.cjs");
const dpi=Number(process.argv[2]||1),width=480,height=309;
const {api,cv}=loadRenderer(path.resolve(__dirname,"../Stukerrt-FC"),3,width,height,dpi,false);
const touches=api.frames().filter(f=>f.mode==="pass"&&f.end<85).slice(0,6);
const costs=[],arrivals=[];
let peak=0;
for(const f of touches){
 for(let i=-8;i<=8;i++){
  const t=f.end+i/60,begin=performance.now();
  api.draw(cv,t);
  const ms=performance.now()-begin;if(costs.length||i!==-8)costs.push(ms);
  if(i===0)arrivals.push(ms);
  peak=Math.max(peak,process.memoryUsage().rss);
 }
}
assert(touches.length===6);
const sorted=costs.sort((a,b)=>a-b);
console.log(JSON.stringify({dpi,frames:102,touches:touches.length,medianMs:+sorted[Math.floor(sorted.length*.5)].toFixed(2),p95Ms:+sorted[Math.floor(sorted.length*.95)].toFixed(2),contactMs:arrivals.map(n=>+n.toFixed(2)),peakMiB:+(peak/1048576).toFixed(1),slots:api.metrics().bodies}));
