"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createCanvas}=require("@napi-rs/canvas"),{loadRenderer}=require("./render.cjs");
const dir=path.resolve(process.argv[2]),root=path.resolve(__dirname,"../Stukerrt-FC");
fs.mkdirSync(dir,{recursive:true});
const {api,cv}=loadRenderer(root,1,640,405,1,false),S=api.core,chosen=new Set(),sheet=createCanvas(800,540),g=sheet.getContext("2d");
for(let fixture=1;fixture<100&&chosen.size<4;fixture++){
 const s=S.newRehearsal(0);s.id=fixture;s.opp=fixture%11+1;api.select(s);
 for(const f of api.frames()){
  if(f.mode!=="shot"||f.finish!=="goal")continue;
  const right=f.to[0]>50,key=Number(right)+2*Number(f.half);
  if(chosen.has(key))continue;chosen.add(key);
  const t=f.end+.14;api.draw(cv,t,"tv");const cam=api.camera(),unit=Math.max(640/1440,405/960),p=api.point([right?100:0,50]);
  const x=320+(p[0]-cam.x)*unit*cam.z,y=202.5+(p[1]-cam.y)*unit*cam.z;
  const left=Math.round(Math.max(0,Math.min(640-200,x-100))),top=Math.round(Math.max(0,Math.min(405-135,y-78)));
  g.imageSmoothingEnabled=false;g.drawImage(cv,left,top,200,135,(key%2)*400,Math.floor(key/2)*270,400,270);
  fs.writeFileSync(path.join(dir,"goal-"+key+".png"),cv.toBuffer("image/png"));
 }
}
assert.equal(chosen.size,4);fs.writeFileSync(path.join(dir,"goals.png"),sheet.toBuffer("image/png"));console.log("Four match goal views verified");
