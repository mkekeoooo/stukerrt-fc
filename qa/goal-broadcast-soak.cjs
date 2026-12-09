"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,".."),fixtures=Number(process.argv[2]||3),out=path.resolve(process.argv[3]||"goal-broadcast.ndjson");
const output=process.argv[4]==="obs",follow=process.argv.includes("--follow");
const marker="\n})();</script>";
const observe=`
window.groundStats=()=>{
 const cv=document.getElementById("match-canvas"),surface=tvSurfaces.get(cv),scene=surface?.scene;
 if(!scene)return null;
 const f=scene.frame;return {phase:state.phase,side:scene.ball[0]<50?"left":"right",near:Math.abs(scene.ball[0]-50)>39,goal:scene.type==="feiring",shot:f.mode==="shot",venue:terraceClub(),time:SFC.seconds(state),round:state.id};
};
window.followCandidate=slot=>SFC.player(state,state.xi[slot]).name;
window.focusedName=()=>followedPlayer(false)?.name;
const originalPitchPaint=drawBoard;
drawBoard=function(cv,t,opts){
 const begin=performance.now(),scene=originalPitchPaint(cv,t,opts);
 if(cv.id==="match-canvas")window.measurePitch?.(begin,performance.now()-begin,scene,state.phase,t);
 return scene;
};
`;
async function main(){
 const html=fs.readFileSync(path.join(root,"Stukerrt-FC-preview.html"),"utf8");assert(html.includes(marker));
 const chrome=await chromium.launch({channel:"chrome",headless:true});
 try{
  const ctx=await chrome.newContext({viewport:{width:1080,height:840},deviceScaleFactor:follow?1.25:1.5}),page=await ctx.newPage(),air=output?await ctx.newPage():page,errors=[];
  if(output)await air.setViewportSize({width:1920,height:1080});const cdp=await ctx.newCDPSession(air);
  for(const tab of new Set([page,air])){tab.on("pageerror",e=>errors.push(String(e)));tab.on("crash",()=>errors.push("renderer crash"))}
  await ctx.route("https://sfc.test/**",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:html.replace(marker,()=>observe+marker)}));
  await air.addInitScript(()=>{
   let data,start,last;
   window.newSample=()=>{data={left:0,right:0,goal:0,shots:0,backward:0,costs:[],intervals:[],goalCosts:[],stalls:0};start=0;last=0};
   window.newSample();window.measurePitch=(t,cost,scene,phase,seconds)=>{
    if(phase!=="spill"){start=0;return}
    if(seconds+.05<last)data.backward++;last=seconds;data.costs.push(cost);
    if(start){const gap=t-start;data.intervals.push(gap);if(gap>100)data.stalls++}start=t;
    if(Math.abs(scene.ball[0]-50)>39)data[scene.ball[0]<50?"left":"right"]++;
    if(scene.frame.mode==="shot")data.shots++;if(scene.type==="feiring"){data.goal++;data.goalCosts.push(cost)}
   };
   window.endSample=()=>{
    const q=(values,p)=>{values.sort((a,b)=>a-b);return +(values[Math.max(0,Math.ceil(values.length*p)-1)]||0).toFixed(2)};
    return {left:data.left,right:data.right,celebrationFrames:data.goal,shotFrames:data.shots,backward:data.backward,frames:data.costs.length,
     stalls:data.stalls,drawP95:q(data.costs,.95),drawP99:q(data.costs,.99),goalDrawP95:q(data.goalCosts,.95),intervalP95:q(data.intervals,.95),venue:window.groundStats().venue};
   };
  });
  await page.goto("https://sfc.test/studio");
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  async function followPlayer(slot){
   await click("tab-chat");const name=await page.evaluate(i=>window.followCandidate(i),slot);
   await page.locator("#message").fill("!følg "+name);await page.locator("#chat-form button").click();
   await air.waitForFunction(n=>window.focusedName()===n,name,{timeout:5000});
   await click("tab-admin");return name;
  }
  await click("tab-admin");await click("layout-Kamp");
  for(let n=1;n<=fixtures;n++){
   if(n>1)await click("admin-next");const start=Date.now(),size=follow?"640":["640","480","360"][(n-1)%3],tracked=[];
   await page.locator("#air-size").selectOption(size);
   if(output){
    await air.goto("https://sfc.test/obs?overlay=Kamp&scene=1080&width="+size);
    await air.waitForFunction(()=>window.groundStats()?.phase==="spill");
    const b=await air.locator("#program").boundingBox();assert(Math.abs(b.width-Number(size))<1&&Math.abs(b.x+b.width-1884)<1&&Math.abs(b.y+b.height-1044)<1,JSON.stringify(b));
   }
   await air.evaluate(()=>window.newSample());
   if(follow)tracked.push(await followPlayer(0));
   await air.waitForFunction(()=>window.groundStats()?.phase==="pause",null,{timeout:100000});
   await air.waitForFunction(()=>document.querySelector("#tv-period").textContent==="2. OMG",null,{timeout:43000});
   if(follow)tracked.push(await followPlayer(9));
   await air.waitForFunction(()=>window.groundStats()?.phase==="slutt",null,{timeout:100000});
   const row=await air.evaluate(()=>window.endSample());await cdp.send("HeapProfiler.collectGarbage");const mem=await cdp.send("Runtime.getHeapUsage");
   Object.assign(row,{n,size:Number(size),presentation:output?"1080p output":"studio",elapsed:(Date.now()-start)/1000,heapMiB:+(mem.usedSize/1048576).toFixed(2)});
   if(follow)row.followedPlayers=tracked;
   assert.deepEqual(errors,[]);assert.equal(row.backward,0);assert(row.frames>2200&&row.left+row.right>40&&row.shotFrames>0,JSON.stringify(row));
   fs.appendFileSync(out,JSON.stringify(row)+"\n");console.log(JSON.stringify(row));
  }
 }finally{await chrome.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
