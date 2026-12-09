"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright"),{pathToFileURL}=require("node:url"),S=require("../Stukerrt-FC/src/core.js");
async function main(){
 const out=process.argv[2]&&path.resolve(process.argv[2]);if(out)fs.mkdirSync(out,{recursive:true});
 const density=Number(process.argv[3]||1),reduced=process.argv.includes("--reduced"),browser=await chromium.launch({channel:"chrome",headless:true}),url=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
 const errors=[],seen=new Set();
 try{
  for(let id=1;seen.size<4&&id<=25;id++){
   const now=Date.now(),s=S.newRehearsal(now);s.id=id;
   const frames=S.openPlay({...S.fixtureConfig(s),events:S.fixturePlan(s)},S);
   for(const f of frames){
    if(f.mode!=="shot"||!["goal","save"].includes(f.finish))continue;
    const key=(f.to[0]<50?"left-":"right-")+f.finish;if(seen.has(key))continue;
    const t=f.end+.15,live={...s,phase:"spill",minute:Math.floor(t/2),stamp:now-(t%2)*1000,offset:0,paused:false,overlay:"Kamp"};
    const ctx=await browser.newContext({viewport:{width:1180,height:840},deviceScaleFactor:density,reducedMotion:reduced?"reduce":"no-preference"}),page=await ctx.newPage();
    page.on("pageerror",e=>errors.push(String(e)));await page.clock.setFixedTime(new Date(now));
    await page.addInitScript(([k,save])=>localStorage.setItem(k,save),[S.roomKey,S.encodeState(live)]);
    await page.goto(url);await page.locator("#air-size").selectOption("640");
    const program=page.locator("#program");await program.scrollIntoViewIfNeeded();
    const sizes=await page.evaluate(()=>({w:document.querySelector("#match-canvas").width,h:document.querySelector("#match-canvas").height,window:document.querySelector("#air-size").value}));
    assert.equal(sizes.window,"640");assert(sizes.w>300&&sizes.h>200);assert(await program.isVisible());
    assert.equal(await page.locator("#break-overlay .break-card:visible").count(),0);assert(await page.locator("#match-canvas").isVisible());
    const box=await program.boundingBox();assert(Math.abs(box.width-640)<.1&&Math.abs(box.height-480)<.1);
    // Chromium rounds the cropped element out to CSS pixels before scaling its capture.
    const capture=await program.screenshot(out?{path:path.join(out,key+".png")}:{});
    assert(Math.abs(capture.readUInt32BE(16)-640*density)<=Math.ceil(density)&&Math.abs(capture.readUInt32BE(20)-480*density)<=Math.ceil(density));
    seen.add(key);await ctx.close();
   }
  }
  assert.equal(seen.size,4);assert.deepEqual(errors,[]);console.log(JSON.stringify({version:browser.version(),studioWindow:"640 x 480",density,reducedMotion:reduced,renders:[...seen],errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
