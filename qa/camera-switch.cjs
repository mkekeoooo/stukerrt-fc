"use strict";
const path=require("node:path"),assert=require("node:assert/strict"),{loadRenderer}=require("./render.cjs");
const {api,cv}=loadRenderer(path.resolve(__dirname,"../Stukerrt-FC"),1,480,309,2);
const samples=[];let peak=0,frames=0;
for(let fixture=1;fixture<=12;fixture++){
 const state=api.core.newRehearsal(0);state.id=fixture;state.opp=fixture%11+1;
 api.select(state);
 for(let i=0;i<8;i++){
  const t=8+i*20,mode=i%2?"tactics":"tv";
  for(let j=0;j<4;j++){
   const begin=performance.now();api.draw(cv,t+j/60,mode);samples.push(performance.now()-begin);
   peak=Math.max(peak,process.memoryUsage.rss());frames++;
  }
 }
 assert(api.metrics().bodies<=48);
}
samples.sort((a,b)=>a-b);
console.log(JSON.stringify({fixtures:12,frames,modeChanges:95,bodySheets:api.metrics().bodies,peakMiB:+(peak/1048576).toFixed(1),drawP95Ms:+samples[Math.floor(samples.length*.95)].toFixed(2)}));
