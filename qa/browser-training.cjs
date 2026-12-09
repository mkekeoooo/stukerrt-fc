"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright"),{pathToFileURL}=require("node:url");
async function main(){
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1080,height:800},reducedMotion:"reduce"}),errors=[];
  page.on("pageerror",e=>errors.push(String(e)));page.setDefaultTimeout(4500);
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  await page.goto(pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href);
  await click("club-training");assert.equal(await page.locator("#duel-canvas:visible").count(),1);
  let total=0;
  for(;;){
   const dir=total%3-1;await page.keyboard.press(String(dir+2));
   assert.equal(await page.locator('[data-action="train-dir-'+dir+'"]').getAttribute("aria-pressed"),"true");
   if(total===0)await click("train-high");
   await click("train-strike");await page.waitForSelector('[data-action="train-next"], [data-action="train-new"]');total++;
   if(total===3){
    if(process.argv[2]){fs.mkdirSync(process.argv[2],{recursive:true});await page.screenshot({path:path.join(process.argv[2],"training.jpg"),type:"jpeg",quality:75})}
    const score=await page.locator(".duel-score").innerText();await page.reload();await click("club-training");
    assert.equal(await page.locator(".duel-score").innerText(),score);
   }
   if(await page.locator('[data-action="train-new"]').count())break;
   await click("train-next");assert(total<100);
  }
  const result=await page.locator(".duel-caption b").innerText();
  await click("train-new");assert.equal(await page.locator(".duel-score strong").innerText(),"0 – 0");
  await page.setViewportSize({width:360,height:720});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);console.log(JSON.stringify({version:browser.version(),attempts:total,result,restored:true,reducedMotion:true,errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
