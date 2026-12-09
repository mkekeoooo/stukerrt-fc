"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {chromium}=require("playwright"),{pathToFileURL}=require("node:url"),S=require("../Stukerrt-FC/src/core.js");
function largeRoom(){
 const s=S.newCampaign(),t=S.makePlayer("grow","Vekst",1,"Midtbane");
 for(let i=0;i<30;i++)S.award(t,S.threshold(t.level)-t.xp);
 for(let i=0;i<2000;i++){
  const p=S.makePlayer("tw:store-"+i,"Spiller "+i,27+i,S.roles[i%6]);p.log=t.log;s.people[p.id]=p;s.squad.push(p.id);
 }
 s.nextNumber=2027;s.bench=s.squad.slice(11);s.next=Date.now()+3600000;
 return S.encodeState(s);
}
async function main(){
 const bytes=largeRoom(),size=Buffer.byteLength(bytes);assert(size>5*1024*1024);
 const browser=await chromium.launch({channel:"chrome",headless:true});
 try{
  const ctx=await browser.newContext(),a=await ctx.newPage(),errs=[],url=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
  const click=(p,action)=>p.locator('[data-action="'+action+'"]:visible').first().click();
  a.on("pageerror",e=>errs.push(String(e)));await a.goto(url);await click(a,"tab-admin");
  await a.locator("#league-file").setInputFiles({name:"stor-liga.json",mimeType:"application/json",buffer:Buffer.from(bytes)});
  await click(a,"restore-league");await a.waitForFunction(k=>localStorage[k]?.startsWith("sfc-db/"),S.roomKey,{polling:100});
  const b=await ctx.newPage();b.on("pageerror",e=>errs.push(String(e)));await b.goto(url);
  await click(a,"tab-chat");await a.locator("#chatter").fill("Ny på hjemmebane");await b.locator("#chatter").fill("Ny på bortebane");
  await Promise.all([a,b].map(p=>click(p,"chat-!signer")));
  for(const p of [a,b])await p.waitForFunction(()=>document.querySelector("#chat-log")?.innerText.includes("Drakt"),null,{polling:100});
  await b.close();await a.bringToFront();await click(a,"tab-admin");
  const [file]=await Promise.all([a.waitForEvent("download"),click(a,"save-league")]),exported=S.decodeState(fs.readFileSync(await file.path(),"utf8"));
  assert.equal(exported.squad.length,2002);assert(Object.values(exported.people).some(p=>p.name==="Ny på bortebane"));
  // Allow the normal thirty-second recovery interval to elapse.
  await a.waitForTimeout(31500);await click(a,"tab-chat");await a.locator("#chatter").fill("Siste signering");await click(a,"chat-!signer");
  await a.waitForFunction(()=>document.querySelector("#chat-log").innerText.includes("Siste signering · Drakt"),null,{polling:100});
  const backupSize=await a.evaluate(async key=>{
   const bucket=localStorage[key].split("/")[1];
   const db=await new Promise((ok,no)=>{const r=indexedDB.open("stukerrt-fc-matchday",1);r.onsuccess=()=>ok(r.result);r.onerror=no});
   const previous=await new Promise((ok,no)=>{const r=db.transaction("saves").objectStore("saves").get(bucket+"/previous");r.onsuccess=()=>ok(r.result);r.onerror=no});
   const count=JSON.parse(previous.raw).squad.length;
   await new Promise((ok,no)=>{const tx=db.transaction("saves","readwrite"),store=tx.objectStore("saves"),r=store.get(bucket);r.onsuccess=()=>store.put({...r.result,raw:"damaged"},bucket);tx.oncomplete=ok;tx.onerror=no});
   db.close();return count;
  },S.roomKey);
  assert.equal(backupSize,2002);await a.reload();await click(a,"tab-admin");
  const [rec]=await Promise.all([a.waitForEvent("download"),click(a,"save-league")]);
  assert.equal(S.decodeState(fs.readFileSync(await rec.path(),"utf8")).squad.length,2002);
  assert.deepEqual(errs,[]);console.log(JSON.stringify({version:browser.version(),bytes:size,registered:2000,afterConcurrentSignups:2002,recovered:backupSize,errors:errs}));
 }finally{await browser.close()}
}
module.exports={largeRoom};
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1});
