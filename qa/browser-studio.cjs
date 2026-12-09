"use strict";
const fs=require("node:fs"), os=require("node:os"), path=require("node:path"), assert=require("node:assert/strict");
const {chromium}=require("playwright");
const core=require("../Stukerrt-FC/src/core.js"), {createHost}=require("../Stukerrt-FC/host.cjs");
const {attach}=require("./host-requests.cjs");

async function main(){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),"sfc-studio-")),url="http://127.0.0.1:4173";
 const seed=core.newCampaign(); seed.next=Date.now()+3600000;
 for(let i=0;i<650;i++)core.chat(seed,{id:"s"+i,userId:"s"+i,name:"Tribune"+i,text:"!signer"});
 seed.queue=[];seed.pop=null;fs.writeFileSync(path.join(folder,"rehearsal.json"),core.encodeState(seed));
 function open(){const host=createHost({folder});host.server.address=()=>({port:4173});return {host,http:attach(host)}}
 let current=open();
 const browser=await chromium.launch({channel:process.env.SFC_CHROME_CHANNEL||"chrome",headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1250,height:840},reducedMotion:"reduce"});
  const errors=[],actions=[],snapshotSizes=[],reserveRequests=[];let studioLoads=0;
  // Use real host handlers, payloads, browser EventSource parsing and form
  // submission. The test transport closes each stream after one event, so
  // Chromium also exercises its automatic reconnection path.
  await context.route(url+"/**",async route=>{
   const req=route.request(),u=new URL(req.url()),headers=await req.allHeaders();
   if(u.pathname==="/operator/reserves"){
    const match=Number(u.searchParams.get("match"));reserveRequests.push(match);
    await new Promise(resolve=>setTimeout(resolve,match===1?950:320));
   }
   if(u.pathname==="/events"){
    let packet;
    const stream=await current.http.request(u.pathname+u.search,"GET",null,headers,p=>packet=p);
    stream.close();
    if(u.searchParams.has("studio"))snapshotSizes.push(Buffer.byteLength(JSON.stringify(packet)));
    await route.fulfill({status:200,contentType:"text/event-stream",body:"retry: 200\ndata: "+JSON.stringify(packet)+"\n\n"});
   }else{
    const data=req.postData()?JSON.parse(req.postData()):null;
    const res=await current.http.request(u.pathname+u.search,req.method(),data,headers);
    if(u.pathname==="/studio")studioLoads++;
    if(req.method()==="POST")actions.push([u.pathname,data.action||data.text,res.status]);
    await route.fulfill(res);
   }
  });
  const studio=await context.newPage(),obs=await context.newPage();
  for(const page of [studio,obs]){page.on("pageerror",error=>errors.push(String(error)));page.on("crash",()=>errors.push("renderer crash"));page.setDefaultTimeout(7500)}
  const click=(page,a)=>page.locator('[data-action="'+a+'"]:visible').first().click();
  await studio.goto(url+"/studio",{waitUntil:"domcontentloaded"});
  await obs.setViewportSize({width:480,height:360});
  await obs.goto(url+"/obs?overlay=Kamp",{waitUntil:"domcontentloaded"});
  await obs.waitForFunction(()=>document.querySelector("#break-overlay .break-timer")?.textContent.length>2);
  await click(studio,"tab-admin");
  const [download]=await Promise.all([studio.waitForEvent("download"),click(studio,"save-league")]).catch(async e=>{
   throw Error(String(e)+" · "+JSON.stringify({errors,actions,feedback:await studio.locator("#feedback").textContent(),panel:await studio.locator("#admin-panel").isVisible()}));
  });
  const exported=core.decodeState(fs.readFileSync(await download.path(),"utf8"));
  assert.equal(Object.keys(exported.people).length,650);
  assert.equal(exported.squad.length,650);
  assert.equal(await studio.locator("#bench-range").innerText(),"1–12 av 639");
  await click(studio,"bench-next"); assert.equal(await studio.locator("#bench-range").innerText(),"13–24 av 639");
  await studio.locator("#bench-search").fill("Tribune649");
  assert((await studio.locator("#bench-list").innerText()).includes("Tribune649"));
  await studio.locator("#bench-search").fill("nothing matches");
  assert.equal(await studio.locator("#bench-range").innerText(),"0 treff");
  await studio.locator("#bench-search").fill("");
  await click(studio,"club-tactics");await studio.locator("#selection-mode").selectOption("rotate");
  await studio.waitForFunction(()=>document.querySelector("#selection-mode")?.value==="rotate");
  await click(studio,"club-broadcast");await click(studio,"tab-admin");
  await click(studio,"admin-next");await click(studio,"cam-tactics");
  await obs.waitForFunction(()=>document.body.dataset.camera==="tactics");
  await click(studio,"cam-tv");
  await click(studio,"tab-chat");await studio.locator("#chatter").fill("Benkespiller");
  await click(studio,"chat-!signer");await click(studio,"demo-level");
  await studio.waitForFunction(()=>document.querySelector("#chat-log").innerText.includes("nivå 2"));
  await click(studio,"demo-half");
  await obs.waitForFunction(()=>document.querySelector("#tv-period").textContent.includes("PAUSE"));
  await click(studio,"vote-selected");await click(studio,"end-half");
  await obs.waitForFunction(()=>document.querySelector("#tv-period").textContent.includes("2. OMG"));
  await click(studio,"tab-admin");await click(studio,"layout-Kamp");await click(studio,"admin-finish");
  await obs.locator(".fulltime-note").waitFor();
  assert.equal(await obs.locator("#match-canvas").count(),1);
  const expected=await obs.locator("#score").innerText();
  await studio.reload({waitUntil:"domcontentloaded"});await studio.locator(".fulltime-note").waitFor();
  assert.equal(await studio.locator("#score").innerText(),expected);
  await click(studio,"club-league");await click(studio,"show-reserves");
  const chooser=studio.locator("#reserve-picker");await chooser.waitFor();
  const matches=await chooser.locator("option").count();assert(matches>=63&&matches<=65);
  await chooser.selectOption("1");await chooser.selectOption(String(matches-1));
  await studio.waitForFunction(n=>document.querySelector(".club-card-head h2")?.textContent==="Bane "+n,matches);
  await studio.waitForTimeout(1000);assert.equal(await chooser.inputValue(),String(matches-1));
  assert.deepEqual(reserveRequests,[0,1,matches-1]);
  assert.equal(await studio.locator(".reserve-lineups li").count(),10);
  await studio.locator(".reserve-lineups button").first().click();
  await studio.locator("#career-profile").waitFor();await click(studio,"club-broadcast");
  const previousLoads=studioLoads;const old=current;await old.host.stop();current=open();
  await studio.waitForFunction(()=>performance.getEntriesByType("navigation")[0]?.type==="reload");
  for(let i=0;i<40&&studioLoads===previousLoads;i++)await studio.waitForTimeout(100);
  assert(studioLoads>previousLoads,"studio re-authenticates after host restart");
  await click(studio,"tab-admin");await click(studio,"layout-Tabell");
  await studio.waitForFunction(()=>document.body.dataset.layout==="Tabell");
  assert.equal(await obs.locator("body").getAttribute("data-layout"),"Kamp");
  assert(actions.every(row=>row[2]===200),JSON.stringify(actions));assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),studioLoads,operatorActions:actions.length,sseConnections:snapshotSizes.length,score:expected,errors}));
 }finally{
  await browser.close();await current.host.stop();
  if(path.dirname(folder)===path.resolve(os.tmpdir())&&path.basename(folder).startsWith("sfc-studio-"))fs.rmSync(folder,{recursive:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
