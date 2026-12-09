"use strict";
const assert=require("node:assert/strict"),path=require("node:path"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
async function main(){
 const browser=await chromium.launch({channel:"chrome"});
 try{
  const ctx=await browser.newContext({viewport:{width:1000,height:800}}),page=await ctx.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(String(e)));page.setDefaultTimeout(5000);
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  const url=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
  await page.goto(url);await click("club-training");await click("practice-attack");
  await click("drill-start");await page.keyboard.down("d");await page.waitForTimeout(500);await page.keyboard.up("d");
  await page.keyboard.press("2");
  await page.waitForFunction(()=>document.querySelector("#drill-live").textContent.includes("1 pasninger")||document.querySelector('[data-action="drill-next"]'));
  await click("club-league");await page.reload();await click("club-training");await click("practice-attack");
  const isPlaying=await page.locator('[data-action="drill-shoot"]').count();
  if(isPlaying){
   await click("drill-target--1");await click("drill-shoot");
   await page.waitForFunction(()=>document.querySelector('[data-action="drill-next"]'));
  }
  for(let n=2;n<=5;n++){
   await click("drill-next");await click("drill-start");await click("drill-target-"+(n%2?1:-1));await click("drill-shoot");
   await page.waitForFunction(()=>document.querySelector('[data-action="drill-next"],[data-action="drill-new"]'));
  }
  assert((await page.locator("#drill-controls").innerText()).includes("Fem angrep spilt"));
  const data=await page.evaluate(()=>JSON.parse(sessionStorage.getItem("stukerrt-tre-mot-to-1")));
  assert.equal(data.results.length,5);assert(data.results.every(x=>Number.isFinite(x.time)));
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click("drill-new");await click("drill-start");const canvas=page.locator("#drill-canvas"),r=await canvas.boundingBox();
  await canvas.click({position:{x:r.width*.69,y:r.height*.5}});
  await click("practice-penalties");assert(await page.locator("#duel-canvas").isVisible());
  await click("club-broadcast");assert(await page.locator("#match-canvas").isVisible());
  assert.deepEqual(errors,[]);console.log(JSON.stringify({browser:browser.version(),attempts:data.results,desktop:1000,mobile:390,errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
