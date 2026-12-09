const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),core=require("../Stukerrt-FC/src/core.js");
const root=path.resolve(__dirname,"../Stukerrt-FC"),env={state:null,SFC:core,ui:{}};
const api=vm.runInNewContext(fs.readFileSync(path.join(root,"src/match.js"),"utf8")+";({model,sample})",env);
const meters=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68),by={},over=[];
for(let n=1;n<=Number(process.argv[2]||180);n++){
 env.state=core.newRehearsal(0);Object.assign(env.state,{id:n,opp:1+n%11,tactic:core.tactics[n%3],corner:core.corners[n%3]});
 const fs=api.model();for(let i=1;i<fs.length;i++){
  const prev=fs[i-1],f=fs[i];if(f.restart||f.half!==prev.half||f.segment!==prev.segment)continue;
  const before=api.sample(f.start-.000001),after=api.sample(f.start+.000001);
  const ballGap=meters(before.ball,after.ball),heightGap=Math.abs(before.height-after.height);
  const key=prev.type+"->"+f.type;by[key]??={n:0,ball:0,height:0};by[key].n++;by[key].ball=Math.max(by[key].ball,ballGap);by[key].height=Math.max(by[key].height,heightGap);
  if(ballGap>.015||heightGap>.1){if(!over.some(o=>o.key===key))over.push({n,i,key,heightGap,ballGap,loft:prev.loft,head:prev.headDelivery,parry:prev.parry,chance:prev.chance?.[3]})}
 }
}
console.log("discontinuities",over);console.log("most frequently sampled",Object.entries(by).sort((a,b)=>b[1].n-a[1].n).slice(0,5));
