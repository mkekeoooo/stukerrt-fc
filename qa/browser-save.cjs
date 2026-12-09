"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const core=require("../Stukerrt-FC/src/core.js");
async function main(){
 const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,"../Stukerrt-FC-preview.html"))).href;
 const browser=await chromium.launch({channel:process.env.SFC_CHROME_CHANNEL||"chrome",headless:true});
 try{
  const context=await browser.newContext({viewport:{width:1150,height:940}}),page=await context.newPage();
  const errors=[];page.on("pageerror",e=>errors.push(String(e)));
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  await page.goto(url);await page.locator("#chatter").fill("Min spiller");
  const second=await page.context().newPage();await second.goto(url);await second.locator("#chatter").fill("Andre vindu");
  await Promise.all([click("chat-!signer"),second.locator('[data-action="chat-!signer"]').click()]);
  // The second tab owns focus. A background document can stop receiving
  // animation callbacks even after both Web Locks and disk writes complete.
  await page.waitForFunction(k=>Object.keys(JSON.parse(localStorage[k]).people).length===2,core.roomKey,{polling:50});
  await second.close();
  await click("demo-level");await click("tab-admin");
  const next=page.waitForEvent("download");await click("save-league");
  const download=await next,saved=await download.path(),bytes=fs.readFileSync(saved,"utf8");
  const decoded=core.decodeState(bytes),p=Object.values(decoded.people).find(p=>p.name==="Min spiller");assert(p.level>=2);
  assert(Object.values(decoded.people).some(q=>q.name==="Andre vindu"));
  const candidate=core.clone(decoded);candidate.people[p.id].name="Reservekopien";
  const upload=data=>page.locator("#league-file").setInputFiles({name:"ligalagring.json",mimeType:"application/json",buffer:Buffer.from(data)});
  await upload("{corrupt");await page.waitForFunction(()=>document.querySelector("#feedback").innerText.includes("kunne ikke åpnes"));
  assert(await page.locator("#restore-confirm").isHidden());
  await upload(JSON.stringify(candidate));await page.locator("#restore-confirm").waitFor();await click("restore-cancel");
  assert(await page.locator("#restore-confirm").isHidden());
  await upload(JSON.stringify(candidate));await page.locator("#restore-confirm").waitFor();await click("restore-league");
  const key=core.roomKey;
  await page.locator("#restore-confirm").waitFor({state:"hidden"});
  const names=await page.evaluate(([key,id])=>[key,key+".previous"].map(k=>JSON.parse(localStorage[k]).people[id].name),[key,p.id]);
  assert.deepEqual(names,["Reservekopien","Min spiller"]);
  await page.reload();await page.locator("#match-canvas").waitFor();
  assert.equal(await page.evaluate(([k,id])=>JSON.parse(localStorage[k]).people[id].level,[key,p.id]),p.level);
  // A new document must restore the protected backup even if the primary
  // became unreadable after the previous session closed.
  await page.goto("about:blank");await page.addInitScript(({key,bytes})=>{
   if(location.protocol!=="file:")return;localStorage[key]="damaged";localStorage[key+".previous"]=bytes;
  },{key,bytes});
  await page.goto(url);await page.waitForFunction(k=>localStorage[k]?.startsWith("{")&&localStorage[k+".damaged"]==="damaged",key);
  const recovered=await page.evaluate(([k,id])=>JSON.parse(localStorage[k]).people[id].level,[key,p.id]);assert.equal(recovered,p.level);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),localFile:true,export:download.suggestedFilename(),verifiedLevel:recovered,invalidImport:"refused",restore:"confirmed and recovered",errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
