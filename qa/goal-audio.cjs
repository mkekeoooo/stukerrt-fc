"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),marker="\n})();</script>";
const inspect=`
window.audioStatus=()=>({enabled:ui.sound,state:audioCtx?.state||"unused"});
window.renderGoalSound=async()=>{
 const sr=48000,ctx=new OfflineAudioContext(2,Math.ceil(sr*4.4),sr);setUpAudio(ctx);crowdBed.gain.value=0;
 soundBurst("post",.12,-.52);soundBurst("post",.60,.52);soundBurst("net",1.14,.52);soundBurst("goal",1.35,.27);soundBurst("save",3.25,0);soundBurst("shot",3.7,0);
 const buffer=await ctx.startRendering(),l=buffer.getChannelData(0),r=buffer.getChannelData(1);
 const rms=(a,from,to)=>{let energy=0;const start=Math.floor(sr*from),end=Math.floor(sr*to);for(let i=start;i<end;i++)energy+=a[i]*a[i];return Math.sqrt(energy/(end-start))};
 let peak=0;for(let i=0;i<l.length;i++)peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
 return {leftPost:[rms(l,.12,.40),rms(r,.12,.40)],rightPost:[rms(l,.60,.88),rms(r,.60,.88)],net:rms(r,1.14,1.27),crowd:rms(r,1.35,2.4),keeper:rms(r,3.25,3.36),shot:rms(r,3.7,3.81),silence:rms(l,0,.10),peak};
};
window.goalCueSequence=()=>{
 const calls=[],burst=soundBurst,prior=audioCtx,priorBed=crowdBed;
 try{
  audioCtx={state:"running",currentTime:0};crowdBed={gain:{setTargetAtTime(){}}};ui.sound=true;soundBurst=(...a)=>calls.push(a);
  const f=model().find(f=>f.type==="feiring"&&f.naturalTouch);if(!f)throw Error("Scoring fixture required");
  lastCue="";lastClock=f.start-.01;lastPeriod="";soundEvent(f,f.start+.01,false);soundEvent(f,f.start+.025,false);
  ui.sound=false;soundEvent(f,f.start+.05,false);
  ui.sound=true;lastClock=null;lastCue="";soundEvent(f,f.start+1.25,false);return calls;
 }finally{audioCtx=prior;crowdBed=priorBed;soundBurst=burst;ui.sound=false}
};
`;
async function main(){
 const html=fs.readFileSync(path.join(root,"Stukerrt-FC-preview.html"),"utf8");assert(html.includes(marker));
 const chrome=await chromium.launch({channel:"chrome",headless:true});try{
  const ctx=await chrome.newContext(),errors=[];await ctx.route("https://sfc.test/**",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:html.replace(marker,()=>inspect+marker)}));
  const real=await ctx.newPage();real.on("pageerror",e=>errors.push(String(e)));await real.goto("https://sfc.test/studio");assert.deepEqual(await real.evaluate(()=>window.audioStatus()),{enabled:false,state:"unused"});
  const toggle=real.locator('[data-action="audio"]:visible').first();await toggle.click();await real.waitForFunction(()=>window.audioStatus().state==="running"&&window.audioStatus().enabled);await toggle.click();await real.waitForFunction(()=>window.audioStatus().state==="suspended"&&!window.audioStatus().enabled);await real.close();
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(String(e)));await page.goto("https://sfc.test/studio");const a=await page.evaluate(()=>window.renderGoalSound());
  assert(a.leftPost[0]>a.leftPost[1]*1.8&&a.rightPost[1]>a.rightPost[0]*1.8);
  assert(a.net>.00001&&a.crowd>.0001&&a.keeper>.0001&&a.shot>.0001&&a.peak<.95&&a.silence===0,JSON.stringify(a));
  const cues=await page.evaluate(()=>window.goalCueSequence());assert.deepEqual(cues.map(c=>c[0]),["net","goal"]);assert(Math.abs(cues[0][1]-.13)<.001);assert(Math.abs(cues[1][1]-.18)<.001);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({version:chrome.version(),samples:211200,defaultMuted:true,toggled:true,goalCues:cues.map(c=>c[0]),...a,errors}));
 }finally{await chrome.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
