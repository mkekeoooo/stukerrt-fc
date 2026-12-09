"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright");
const S=require("../Stukerrt-FC/src/core.js");

// Play consecutive fixtures on the normal clock, with the control room in
// one tab and an independent broadcast in another. No time acceleration.
async function main(){
 const games=Number(process.argv[2]||11),out=path.resolve(process.argv[3]);
 const browser=await chromium.launch({channel:"chrome",args:["--disable-background-timer-throttling","--disable-renderer-backgrounding"]});
 try{
  const context=await browser.newContext({viewport:{width:1000,height:800}});
  const page=await context.newPage(),tv=await context.newPage(),errors=[];
  for(const tab of [page,tv]){tab.on("pageerror",e=>errors.push(String(e)));tab.on("crash",()=>errors.push("crash"))}
  const seed=S.newCampaign(Date.now());
  for(let i=0;i<14;i++)S.chat(seed,{id:"s"+i,userId:"s"+i,name:"Tribune "+(i+1),text:"!signer"},Date.now());
  await context.addInitScript(([key,data])=>{if(location.protocol==="file:"&&!localStorage[key])localStorage[key]=data},[S.roomKey,S.encodeState(seed)]);
  const url=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
  await page.goto(url);await tv.goto(url+"?overlay=Kamp");
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click({timeout:8000});
  const waitOn=(tab,phase,timeout)=>tab.waitForFunction(p=>document.querySelector("#tv-period")?.textContent===p,phase,{timeout,polling:150});
  const shapeNames=Object.keys(S.matchday.formations);
  for(let n=1;n<=games;n++){
   await click("club-tactics");
   const shape=shapeNames[n%4];
   await click("shape-"+shape);
   if(await page.locator('[data-action="apply-shape"]').isEnabled())await click("apply-shape");
   const planned=await page.locator(".board-player").allTextContents();
   assert.equal(planned.length,11);
   await click("club-broadcast");await click("tab-admin");await click("admin-next");
   await waitOn(tv,"1. OMG",12000);const started=Date.now();
   await click("club-tactics");await page.locator("#tactic-window").selectOption("active");
   assert.deepEqual(await page.locator(".board-player").allTextContents(),planned);
   assert.equal(await page.locator(".board-heading strong").innerText(),shape);
   await click("club-league");assert.equal(await page.locator(".fixtures button").count(),6);
   assert.equal(await page.locator(".club-table tbody tr").count(),12);
   await click("fixture-"+(n%6));await click("club-careers");await page.locator("#career-search").fill("Tribune 13");
   await page.locator(".directory-row").first().click();
   assert((await page.locator("#career-profile").innerText()).includes("Tribune 13"));
   await click("club-broadcast");await click("tab-chat");await waitOn(tv,"PAUSE",105000);
   await page.locator("#chatter").fill("Supporter "+n);await page.locator("#message").fill("!formasjon 442");await page.locator("#chat-form button").click();
   await click("club-tactics");await page.locator("#tactic-window").selectOption("active");
   assert.equal(await page.locator(".ballot-lines").count(),1);
   assert.match(await page.locator(".ballot-lines").innerText(),/4-4-2\s+1/);
   await click("club-league");const half=await page.locator(".fixtures button strong").allTextContents();
   await waitOn(tv,"2. OMG",45000);await click("club-tactics");await page.locator("#tactic-window").selectOption("active");
   assert.equal(await page.locator(".board-heading strong").innerText(),"4-4-2");
   await click("club-league");await waitOn(tv,"SLUTT",105000);
   await page.waitForFunction(()=>document.querySelector(".time-pill")?.textContent==="Slutt",null,{timeout:10000});
   const scores=await page.locator(".fixtures button strong").allTextContents();
   for(let i=0;i<6;i++){
    const first=half[i].match(/\d+/g)?.map(Number),final=scores[i].match(/\d+/g)?.map(Number);
    assert.equal(first?.length,2,JSON.stringify(half));assert.equal(final?.length,2,JSON.stringify(scores));
    assert(final[0]>=first[0]&&final[1]>=first[1],JSON.stringify({i,first,final}));
   }
   assert.equal(await page.locator("details.week-eleven li").count(),11);
   assert.deepEqual(errors,[]);
   fs.appendFileSync(out,JSON.stringify({n,shape,score:scores[0],seconds:+((Date.now()-started)/1000).toFixed(2),games:scores.length,errors:errors.length})+"\n");
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
