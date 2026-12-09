const fs=require("node:fs"),path=require("node:path"),{loadRenderer}=require("./render.cjs");
const root=path.resolve(__dirname,"../Stukerrt-FC"),density=Number(process.argv[2]||2),rounds=Number(process.argv[3]||2),res=[],near=[],slow=[],groups={};
function stats(arr){if(!arr.length)return [];const values=arr.slice().sort((a,b)=>a-b);return [.5,.9,.95,.99,1].map(q=>Number(values[Math.min(values.length-1,Math.floor(values.length*q))].toFixed(2)))}
for(let n=0;n<rounds;n++){
 const {api,cv}=loadRenderer(root,5+n,480,309,density,false,true);let prev=null,last=api.metrics(),m=0;
 for(let i=0;i<180*45;i++){
  const t=i/45,start=performance.now(),scene=api.draw(cv,t),cost=performance.now()-start,now=api.metrics();
  const receipt=prev&&prev!==scene.frame&&prev.mode==="pass",cold=now.bodies>last.bodies,lab=now.labels>last.labels;
  res.push(cost);if(receipt)near.push(cost);const key=cold?"newPose":lab?"newLabel":"warm";(groups[key]??=[]).push(cost);
  if(cost>22&&i>1){let row={n,t:+t.toFixed(2),type:scene.type,cost:+cost.toFixed(2),receipt:!!receipt,key};for(const k of ["body","label","sprite","sample","camera","ground"])row[k]=+((now[k]||0)-(last[k]||0)).toFixed(2);slow.push(row)}
  prev=scene.frame;last=now;
 }
}
console.log("dpi",density,"frames",res.length,"all",stats(res),"receives",near.length,stats(near),"groups",Object.fromEntries(Object.entries(groups).map(([k,a])=>[k,[a.length,...stats(a)]])));
console.log("slowest",JSON.stringify(slow.sort((a,b)=>b.cost-a.cost).slice(0,8)));
fs.writeFileSync(path.join(__dirname,"profile-"+density+".json"),JSON.stringify({density,all:stats(res),receptions:stats(near),slow}));
