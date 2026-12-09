"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createCanvas}=require("@napi-rs/canvas"),{loadRenderer}=require("./render.cjs");
const out=path.resolve(process.argv[2]||"tmp/stadium-ends");fs.mkdirSync(out,{recursive:true});
const root=path.resolve(__dirname,"../Stukerrt-FC"),{api,cv}=loadRenderer(root,1,640,480),S=api.core;
const sheet=createCanvas(960,720),g=sheet.getContext("2d"),chosen=new Set(),sections=new Map();
let followedNames=0;
const overlaps=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
for(let fixture=1;fixture<100&&(chosen.size<4||sections.size<2);fixture++){
 const s=S.newRehearsal(0);s.id=fixture;s.opp=fixture%11+1;api.select(s);
 for(const f of api.frames()){
  if(f.mode!=="shot"||!["save","goal"].includes(f.finish))continue;
  const right=f.to[0]>50,index=Number(right)+2*Number(f.finish==="goal");
  assert.equal(api.crowd(f.end+.05).colors.length,0);
  const peak=api.crowd(f.end+.7);
  if(f.finish==="goal"){
   assert(peak.colors.length>2&&new Set(peak.colors).size>=4);
   assert.equal(api.crowd(f.end+.7,true).colors.length,0);
   if(!sections.has(peak.local)){
    sections.set(peak.local,peak.colors.length);
    api.draw(cv,f.end+.7,"tv");
    fs.writeFileSync(path.join(out,peak.local?"home-celebration.png":"visiting-celebration.png"),cv.toBuffer("image/png"));
   }
  }else assert.equal(peak.colors.length,0);
  if(chosen.has(index))continue;chosen.add(index);
  const layers=api.layers(f.end+.10),firstPerson=layers.indexOf("player"),ball=layers.indexOf("ball"),front=layers.indexOf("front");
  assert(ball>=0&&firstPerson>=0);assert(f.finish==="goal"?ball<front&&front<firstPerson:front<0&&firstPerson<ball);
  const name=(right?"right":"left")+"-"+f.finish+".png";
  fs.writeFileSync(path.join(out,name),cv.toBuffer("image/png"));
  const camera=api.camera(),unit=Math.max(640/1440,480/960),loc=p=>{
   const [x,y]=api.point(p);return [320+(x-camera.x)*unit*camera.z,240+(y-camera.y)*unit*camera.z];
  };
  const surface=cv.getContext("2d"),pixels=surface.getImageData(0,0,640,480).data;
  const colors=new Set();let fallen=0;
  for(let y=20;y<80;y+=1)for(let m=4.8;m<12;m+=.13){
   const [x,v]=loc([(right?100:0)+(right?1:-1)*m/1.05,y]).map(Math.round);
   if(x<0||x>=640||v<0||v>=480)continue;const i=(v*640+x)*4;
   colors.add((pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]);fallen++;
  }
  assert(fallen>200&&colors.size>70,name+" shows the populated goal end");
  g.drawImage(cv,480*(index%2),360*Math.floor(index/2),480,360);
  for(const slot of [0,4,9]){
   const {labels,goal}=api.focusLabels(f.end+.65+slot*.007,slot);
   const followed=labels.find(r=>r.ink==="#132f35"),carrier=labels.find(r=>r.ink==="#10251ff2");
   if(followed&&carrier){assert(!overlaps(followed,carrier));followedNames++}
   for(const r of labels)assert(!overlaps(r,goal),"A name obscured the posts");
  }
 }
}
assert.equal(chosen.size,4);assert(followedNames>=4,"Expected both the followed and active player labels");assert(sections.get(true)>sections.get(false));assert.deepEqual(Array.from(api.point([0,0])),[121,99*(960/780)]);
fs.writeFileSync(path.join(out,"ends.png"),sheet.toBuffer("image/png"));console.log("Restored pitch projection and both populated goal ends at 640 x 480, after goals and saves.");
