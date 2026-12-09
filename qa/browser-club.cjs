"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright"),{pathToFileURL}=require("node:url");
const S=require("../Stukerrt-FC/src/core.js");
async function main(){
 const dest=process.argv[2]&&path.resolve(process.argv[2]),browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const ctx=await browser.newContext({viewport:{width:1150,height:850},deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];page.on("pageerror",e=>errors.push(String(e)));page.setDefaultTimeout(5000);
  const now=Date.now(),s=S.newCampaign(now);
  for(let i=0;i<14;i++)S.chat(s,{id:"s"+i,userId:"s"+i,name:i===0?"Vingkaptein":"Tribune "+i,text:"!signer"},now);
  for(let i=0;i<13;i++){S.control(s,"next",{},now);S.control(s,"finish",{},now)}
  S.control(s,"next",{},now);s.next=now+3600000;
  const url=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
  await page.addInitScript(([k,save])=>{if(location.protocol==="file:"&&!localStorage[k])localStorage[k]=save},[S.roomKey,S.encodeState(s)]);
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  const pic=async name=>{if(dest){fs.mkdirSync(dest,{recursive:true});await page.screenshot({path:path.join(dest,name+".jpg"),quality:73,type:"jpeg"})}};
  await page.goto(url);await click("club-tactics");
  assert.equal(await page.locator(".board-player:visible").count(),11);assert(await page.locator("#monitor").isHidden());
  await page.locator("#selection-mode").selectOption("rotate");await page.waitForFunction(()=>document.querySelector("#selection-mode")?.value==="rotate");
  await click("shape-3-4-2-1");await click("apply-shape");await click("board-slot-5");assert((await page.locator(".tactics-panel").innerText()).includes("Sentral stopper"));
  await pic("board");await click("board-career");assert(await page.locator("#career-profile").isVisible());
  await page.locator("#career-search").fill("Vingkaptein");assert.equal(await page.locator(".directory-row").count(),1);
  await page.locator(".directory-row").click();assert((await page.locator("#career-profile").innerText()).includes("Vingkaptein"));
  assert.equal(await page.locator(".career-diary>div").count(),10);await pic("career");
  await page.locator("#career-club").selectOption("5");assert.equal(await page.locator(".directory-row").count(),11);
  await click("club-league");assert.equal(await page.locator(".fixtures button").count(),6);
  assert.equal(await page.locator(".club-table tbody tr").count(),12);
  await click("show-reserves");await page.locator("#reserve-picker").waitFor();
  assert.equal(await page.locator(".reserve-lineups li").count(),10);
  await page.locator(".reserve-lineups button").first().click();await page.locator("#career-profile").waitFor();
  await click("club-league");if(await page.locator("#reserve-picker").isVisible())await click("dossier-return");
  await click("dossier-4");assert(await page.locator(".dossier-hero").isVisible());
  await page.locator("#dossier-picker").selectOption("11");assert((await page.locator(".dossier-hero").innerText()).includes("Lurker City"));
  await click("dossier-return");assert(await page.locator(".fixtures").isVisible());
  await click("week-11");assert((await page.locator(".time-pill").innerText()).includes("Kommende"));
  await page.locator("#season-picker").selectOption("1");assert(await page.locator(".champion").isVisible());
  await click("leaders-saves");assert.equal(await page.locator('[data-action="leaders-saves"]').getAttribute("aria-pressed"),"true");
  await click("fixture-3");await pic("league");assert(await page.locator(".fixture-numbers").isVisible());
  await page.setViewportSize({width:390,height:844});await pic("league-mobile");
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click("club-tactics");await pic("board-mobile");assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click("club-broadcast");assert(await page.locator("#match-canvas").isVisible());
  await page.goto(url+"?overlay=Kamp");assert(await page.locator(".club-nav").isHidden());assert(await page.locator("#match-canvas").isVisible());
  assert.deepEqual(errors,[]);console.log(JSON.stringify({version:browser.version(),pages:4,viewport:[1150,390],fixtures:6,roles:11,diaryRows:10,errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
