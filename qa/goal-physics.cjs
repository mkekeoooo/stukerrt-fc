"use strict";
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const S=require("../Stukerrt-FC/src/core.js"),root=path.resolve(__dirname,"../Stukerrt-FC/src");
const source=["match","goals","stadium"].map(n=>fs.readFileSync(path.join(root,n+".js"),"utf8")).join("\n");
const env={state:null,SFC:S,ui:{},motionPreference:null};
const api=vm.runInNewContext(source+";({model,sample,goalBallPosition,ballElevation,netContact,netDeflection,goalGeometry,pointFor})",env);
const cases=Number(process.argv[2]||160),ends=[0,0],outcomes={},kickTypes=new Set();let held=0,netFrames=0,atLineMax=0;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
for(const impact of [{power:.6,across:0,level:.4},{power:.35,across:3.2,level:.8}]){
 for(const [a,v] of [[-3.66,.35],[3.66,.75],[0,0],[1.3,1]])assert.equal(api.netDeflection(a,v,impact),0);
 assert(api.netDeflection(impact.across,impact.level,impact)>api.netDeflection(-2.8,.4,impact));
}
for(let fixture=1;fixture<=cases;fixture++){
 const s=env.state=S.newRehearsal(0);s.id=fixture;s.opp=fixture%11+1;const frames=api.model();
 for(const f of frames){
  if(f.mode!=="shot")continue;
  outcomes[f.finish]=(outcomes[f.finish]||0)+1;
  if(f.finish!=="goal"){
   const shot=api.sample(f.end-.001);assert.equal(api.goalBallPosition(shot),shot.ball);assert.equal(api.netContact(shot),null);held++;continue;
  }
  const end=Number(f.to[0]>50),sgn=end?1:-1,line=end?100:0;ends[end]++;kickTypes.add(f.chance[3]);
  const before=api.sample(f.end-.000001),after=api.sample(f.end+.000001);
  assert.equal(after.type,"feiring");assert(dist(api.goalBallPosition(before),api.goalBallPosition(after))<.002);
  assert(Math.abs(api.ballElevation(before,"tv")-api.ballElevation(after,"tv"))<.03);
  const crossed=api.sample(f.end-.01);if((crossed.ball[0]-line)*sgn>=0)atLineMax=Math.max(atLineMax,api.ballElevation(crossed,"tv"));
  const f0=api.goalBallPosition(after),contact=api.sample(f.end+.17),p1=api.goalBallPosition(contact),settle=api.sample(f.end+1.65),p2=api.goalBallPosition(settle);
  assert((p1[0]-f0[0])*sgn>.12,"ball carries behind goal line");assert((p1[0]-line)*sgn<2.32);assert((p2[0]-line)*sgn>.65);
  assert((p1[0]-p2[0])*sgn>0);assert.equal(api.ballElevation(settle,"tv"),0);
  assert.equal(api.netContact(after),null);assert(api.netContact(contact)?.power>0);assert.equal(api.netContact(settle),null);
  for(let i=0;i<60;i++){const scene=api.sample(f.end+i/60),p=api.goalBallPosition(scene);
   assert(Number.isFinite(p[0])&&Number.isFinite(p[1]));assert(api.ballElevation(scene,"tv")>=0);netFrames++}
 }
}
assert(ends.every(n=>n>10));assert(atLineMax<52,"scoring shots cross below bar");
for(const end of [false,true]){
 const project=p=>api.pointFor("tv",p),geo=api.goalGeometry(project,end,"tv"),line=end?100:0;
 for(const [i,p] of geo.foot.entries())assert(dist(p,project([line,50+(i?1:-1)*3.66/.68]))<1e-8);
 assert(geo.foot.every((p,i)=>p[1]-geo.top[i][1]>54));
}
console.log(JSON.stringify({fixtures:cases,scoringEnds:ends,finishes:outcomes,nonScoringShots:held,netFrames,patterns:[...kickTypes],peakScoringHeightNearLine:+atLineMax.toFixed(2)}));
