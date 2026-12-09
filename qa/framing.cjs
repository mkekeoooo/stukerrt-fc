const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),core=require("../Stukerrt-FC/src/core.js");
const root=path.resolve(__dirname,"../Stukerrt-FC"),source=["match","goals","stadium"].map(n=>fs.readFileSync(path.join(root,"src",n+".js"),"utf8")).join("\n");
const assert=require("node:assert/strict");
const env={state:null,SFC:core,ui:{},motionPreference:null},api=vm.runInNewContext(source+";({sample,frameTime,model,cameraFor,pointFor,ballElevation,goalBallPosition,scorebugRight,restartCamera})",env);
const scales=[[360,224],[480,309],[640,405],[640,480],[960,480],[320,270]],cases=Number(process.argv[2]||150),summary=scales.map(()=>({n:0,outside:0,underBug:0,onEdge:0,panPeaks:0,maxPan:0,examples:[]}));
for(let f=1;f<=cases;f++){
 const s=env.state=core.newRehearsal(0);Object.assign(s,{id:f,opp:f%11+1,tactic:core.tactics[f%3],corner:core.corners[f%3]});
 const previous=[],right=[];let directors=0;
 for(let i=0;i<180*12;i++){
  const t=i/12,scene=api.sample(t),ball=api.pointFor("tv",api.goalBallPosition(scene));
  for(const [j,[w,h]] of scales.entries()){
   const unit=Math.max(w/1440,h/960),viewW=w/unit,viewH=h/unit;
   const cam=api.cameraFor(scene,"tv",t,false,false,viewW,viewH);
   const x=.5+(ball[0]-cam.x)*cam.z/viewW,y=.5+(ball[1]-api.ballElevation(scene,"tv")-cam.y)*cam.z/viewH;
   const d=summary[j];d.n++;
   if(x<0||x>1||y<0||y>1){d.outside++;if(d.examples.length<3)d.examples.push({f,t,xy:[x,y],type:scene.type})}
   if(x<.03||x>.97||y<.03||y>.97)d.onEdge++;
   right[j]=api.scorebugRight(x,y,scene.frame.cornerLeft,right[j]);
   const bugX=right[j]?1-x:x;
   if(bugX<.30&&bugX>.012&&y>.012&&y<.195)d.underBug++;
   const lens=api.restartCamera(api.model(),scene.frame,t);
   if(lens?.weight>.95&&j===0)directors++;
   if(previous[j]?.seg===scene.frame.segment){const speed=12*Math.hypot((cam.x-previous[j].x)*cam.z/viewW,(cam.y-previous[j].y)*cam.z/viewH);d.maxPan=Math.max(d.maxPan,speed);if(speed>1.3)d.panPeaks++}
   previous[j]={...cam,seg:scene.frame.segment};
  }
 }
 summary[0].directorSamples=(summary[0].directorSamples||0)+directors;
}
assert(summary.every(r=>r.underBug===0&&r.outside===0));assert(summary[0].directorSamples>0);
console.log(JSON.stringify(scales.map((size,j)=>({size,...summary[j]})),null,2));
