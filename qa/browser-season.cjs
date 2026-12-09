"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright"),{pathToFileURL}=require("node:url");
async function main(){
 const dir=path.resolve(__dirname,".."),fixtures=Number(process.argv[2]||5);
 const results=path.resolve(process.argv[3]||path.join(__dirname,"browser-season.ndjson"));
 const chrome=await chromium.launch({channel:process.env.SFC_CHROME_CHANNEL||"chrome",headless:true});
 try{
  const page=await chrome.newPage({viewport:{width:950,height:780},deviceScaleFactor:1.5});
  const tools=await page.context().newCDPSession(page),errors=[],heaps=[];
  page.on("pageerror",e=>errors.push(String(e)));page.on("crash",()=>errors.push("crash"));
  await page.addInitScript(()=>{
   window.matchTest={};
   window.startMeasure=()=>{window.matchTest={frames:0,backwards:0,prior:0,last:0,gaps:0,phases:new Set(),maxGap:0}};
   window.startMeasure();
   function record(t){
    const data=window.matchTest,period=document.getElementById("tv-period")?.textContent;
    if(period){
     data.phases.add(period);
     const [m,s]=document.getElementById("tv-clock").textContent.split(":").map(Number),now=m*60+s;
     if(now<data.prior&&now!==0)data.backwards++;
     data.prior=now;
     if(period.endsWith("OMG")){data.frames++;if(data.last){const gap=t-data.last;data.maxGap=Math.max(gap,data.maxGap);if(gap>100)data.gaps++}data.last=t}
     else data.last=0;
    }
    requestAnimationFrame(record);
   }
   requestAnimationFrame(record);
  });
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  await page.goto(pathToFileURL(path.join(dir,"Stukerrt-FC-preview.html")).href);
  await click("tab-admin");await click("layout-Kamp");
  for(let n=1;n<=fixtures;n++){
   if(n>1){await click("admin-next");await page.waitForFunction(()=>document.querySelector("#tv-period")?.textContent==="1. OMG")}
   await page.evaluate(()=>window.startMeasure());const kickoff=Date.now();
   await page.locator("#air-size").selectOption(["360","480","640"][(n-1)%3]);
   await click(n%2?"cam-tv":"cam-tactics");await click("tab-chat");await page.locator("#chatter").fill("Tribune "+n);
   await click("chat-!signer");await click("chat-!kort");
   await page.waitForFunction(()=>document.querySelector("#tv-period").textContent==="PAUSE",null,{timeout:100000});
   await page.locator("#message").fill(n%2?"!offensiv":"!defensiv");await page.locator("#chat-form button").click();
   await page.waitForFunction(()=>document.querySelector("#tv-period").textContent==="2. OMG",null,{timeout:42000});
   await page.waitForFunction(()=>document.querySelector("#tv-period").textContent==="SLUTT",null,{timeout:100000});
   await page.waitForFunction(()=>window.matchTest.phases.has("SLUTT"));
   const state=await page.evaluate(()=>({...window.matchTest,phases:[...window.matchTest.phases],score:document.querySelector("#score").innerText}));
   await tools.send("HeapProfiler.collectGarbage");const mem=await tools.send("Runtime.getHeapUsage");heaps.push(mem.usedSize);
   const row={n,seconds:+((Date.now()-kickoff)/1000).toFixed(2),frames:state.frames,backwards:state.backwards,pausesOver100ms:state.gaps,
    maxInterval:+state.maxGap.toFixed(2),score:state.score,phases:state.phases,usedHeapMiB:+(mem.usedSize/1048576).toFixed(2)};
   assert.deepEqual(errors,[]);assert.equal(row.backwards,0);assert(row.frames>2200);
   assert.deepEqual(row.phases,["1. OMG","PAUSE","2. OMG","SLUTT"],JSON.stringify(row));
   fs.appendFileSync(results,JSON.stringify(row)+"\n");console.log(row);
   await click("tab-admin");
  }
  assert(heaps.at(-1)-heaps[0]<20*1048576,"retained JS heap grew over 20 MiB across fixtures");
 }finally{await chrome.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
