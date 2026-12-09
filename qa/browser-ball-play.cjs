"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const S=require("../Stukerrt-FC/src/core.js");
const file=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
const out=process.argv[2]&&path.resolve(process.argv[2]);
if(out)fs.mkdirSync(out,{recursive:true});
function choose(){
 const found={};
 for(let id=1;id<=200&&Object.keys(found).length<5;id++){
  const state=S.newRehearsal(0);
  Object.assign(state,{id,opp:id%11+1,groundRound:id});
  const config=S.fixtureConfig(state),plan=S.fixturePlan(state),frames=S.openPlay({...config,events:plan},S);
  for(const f of frames){
   const goal=f.type==="feiring"&&Number.isInteger(f.assistant);
   const name=goal?(S.groundInfo(state).away?"awayGoal":"homeGoal"):f.freeKickRoute==="around"?"wall":f.play==="secondBall"?"loose":f.play==="freeKickRun"?"runup":null;
   if(!name||found[name])continue;
   found[name]={state,frames,frame:f,time:goal?f.start+.3:name==="wall"?f.wallPeak:(f.start+f.end)/2};
  }
 }
 assert.equal(Object.keys(found).length,5);
 return found;
}
async function checkInsertPlacement(browser){
 const page=await browser.newPage({viewport:{width:480,height:360}});
 const html=fs.readFileSync(path.resolve(__dirname,"../Stukerrt-FC-preview.html"),"utf8");
 const hook=`
 window.checkInserts=()=>{
  const cv=$("#match-canvas"),pop=$("#broadcast-pop"),pitch=cv.getBoundingClientRect();
  const results=[];
  for(const kind of ["card","league","score"]){
   const now=Date.now();
   state.pop={kind,serial:kind,from:now,until:now+60000,...(kind==="card"?{card:SFC.lineup(state)[0]}:{})};
   renderPop({type:"pasning",ball:[50,50]},now);
   let left=0,right=0,narrow=0;
   for(let x=2;x<100;x+=3)for(let y=5;y<99;y+=8){
    positionBroadcastInsert(pop,cv,x/100,y/100);
    if(getComputedStyle(pop).visibility==="hidden")continue;
    const r=pop.getBoundingClientRect(),bx=pitch.x+pitch.width*x/100,by=pitch.y+pitch.height*y/100;
    if(bx>=r.left-2&&bx<=r.right+2&&by>=r.top-2&&by<=r.bottom+2)throw Error(kind+" covers ball at "+x+"/"+y);
    if(pop.classList.contains("near-left"))left++;else right++;
    if(pop.classList.contains("insert-narrow"))narrow++;
   }
   results.push({kind,left,right,narrow});
  }
  return results;
 };`;
 const end="\n})();</script>";assert(html.includes(end));
 try{
  await page.route("https://sfc.test/**",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:html.replace(end,()=>hook+end)}));
  await page.goto("https://sfc.test/obs?overlay=Kamp");
  await page.waitForFunction(()=>window.checkInserts&&document.querySelector("#call-title")?.textContent);
  const rows=await page.evaluate(()=>window.checkInserts());
  assert(rows.every(r=>r.left>0&&r.right>0));assert(rows.find(r=>r.kind==="league").narrow>0);
  return rows;
 }finally{await page.close()}
}
async function main(){
 const scenarios=choose(),browser=await chromium.launch({channel:"chrome",headless:true}),errors=[];
 const rows=[];
 try{
  for(const [name,item] of Object.entries(scenarios)){
   const goal=name.endsWith("Goal"),sizes=goal?[360,480,640]:[480];
   for(const size of sizes){
    const scene1080=name==="awayGoal"&&size===480;
    const viewport=scene1080?{width:1920,height:1080}:{width:size,height:size*.75};
    const page=await browser.newPage({viewport});
    page.on("pageerror",e=>errors.push(String(e)));
    try{
     const now=Date.now(),state={...item.state,phase:"spill",minute:Math.floor(item.time/2),stamp:now-(item.time%2)*1000,offset:0,paused:false};
     await page.clock.setFixedTime(new Date(now));
     await page.addInitScript(([key,data])=>localStorage.setItem(key,data),[S.roomKey,S.encodeState(state)]);
     await page.goto(file+"?overlay=Kamp"+(scene1080?"&scene=1080&width=480":""));
     await page.locator("#call-title").filter({hasText:/\S/}).waitFor({state:"attached"});
     const program=page.locator("#program"),pitch=await page.locator("#stadium").boundingBox(),box=await program.boundingBox();
     assert(Math.abs(box.width-size)<1&&Math.abs(box.height-size*.75)<1);
     if(scene1080)assert(box.x>960&&box.y>540);
     const bug=await page.locator(".scorebug").boundingBox();
     assert(bug.width/pitch.width<.32&&bug.height/pitch.height<.19);
     if(goal){
      const ribbon=page.locator(".goal-ribbon");await ribbon.waitFor();
      const bounds=await ribbon.boundingBox();
      assert(bounds.y>=pitch.y+pitch.height-1&&bounds.y+bounds.height<=box.y+box.height+1);
      const f=item.frame,card=id=>(id<11?state.xiCards:S.rivalSquad(state.opp,state.rivalRound))[id%11];
      assert((await ribbon.innerText()).includes(card(f.id).name));
      assert((await ribbon.innerText()).includes(card(f.assistant).name));
      const score=S.groundInfo(state).away?f.score.slice().reverse():f.score;
      assert.deepEqual((await page.locator("#score").innerText()).match(/\d+/g).map(Number),score);
      if(out)await program.screenshot({path:path.join(out,name+"-"+size+".png")});
      // At the next centre kick there is still time to read the assist.
      await page.clock.setFixedTime(new Date(now+3000));
      assert(await ribbon.isVisible());
      await page.clock.setFixedTime(new Date(now+6000));
      await ribbon.waitFor({state:"detached"});
     }else{
      const title=await page.locator("#call-title").innerText();
      if(name==="runup")assert(title.includes("tar sats"),title);
      if(name==="loose")assert(/retur|løs|går etter|først/.test(title),title);
      if(name==="wall")assert(title.includes("muren"),title);
     }
     if(out&&!goal)await program.screenshot({path:path.join(out,name+"-"+size+".png")});
     rows.push({name,size,scene1080});
    }finally{await page.close()}
   }
  }
  const inserts=await checkInsertPlacement(browser);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({version:browser.version(),rows,inserts,errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
