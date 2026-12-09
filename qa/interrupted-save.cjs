"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url");
const {chromium}=require("playwright"),S=require("../Stukerrt-FC/src/core.js"),{largeRoom}=require("./browser-large-save.cjs");
async function main(){
 const url=pathToFileURL(path.resolve(process.argv[2]||path.join(__dirname,"../Stukerrt-FC-preview.html"))).href,browser=await chromium.launch({channel:"chrome",headless:true}),errors=[];
 const click=(p,id)=>p.locator('[data-action="'+id+'"]:visible').first().click();
 try{
  const ctx=await browser.newContext(),a=await ctx.newPage();await a.goto(url);await click(a,"tab-admin");
  await a.locator("#league-file").setInputFiles({name:"league.json",mimeType:"application/json",buffer:Buffer.from(largeRoom())});
  await click(a,"restore-league");await a.locator("#restore-confirm").waitFor({state:"hidden"});
  async function removeSmallRevision(){
   await a.evaluate(async key=>{
    const ref=/^sfc-db\/([a-z0-9-]+)\/\d+$/.exec(localStorage.getItem(key));
    if(!ref)throw Error("Expected an IndexedDB save");
    const db=await new Promise((ok,fail)=>{const r=indexedDB.open("stukerrt-fc-matchday",1);r.onsuccess=()=>ok(r.result);r.onerror=()=>fail(r.error)});
    try{
     await new Promise((ok,fail)=>{const tx=db.transaction("saves","readwrite");tx.objectStore("saves").delete(ref[1]+"/revision");tx.oncomplete=ok;tx.onabort=tx.onerror=()=>fail(tx.error)});
    }finally{db.close()}
   },S.roomKey);
  }
  const b=await ctx.newPage();for(const p of [a,b])p.on("pageerror",e=>errors.push(String(e)));await b.goto(url);
  await click(a,"tab-chat");await a.locator("#chatter").fill("First signing");await b.locator("#chatter").fill("Second signing");
  await a.evaluate(key=>{
   const write=Storage.prototype.setItem;window.interrupted=false;
   Storage.prototype.setItem=function(k,v){
    if(k===key&&String(v).startsWith("sfc-db/")&&!window.interrupted){window.interrupted=true;throw new DOMException("Test interrupted publication","QuotaExceededError")}
    return write.call(this,k,v);
   };
  },S.roomKey);
  await click(a,"chat-!signer");await a.waitForFunction(()=>window.interrupted,null,{polling:50});
  if(process.argv.includes("--older-database"))await removeSmallRevision();
  await click(b,"chat-!signer");await b.waitForFunction(()=>document.querySelector("#chat-log")?.innerText.includes("Drakt"),null,{polling:50});
  await b.reload();await click(b,"tab-admin");const [file]=await Promise.all([b.waitForEvent("download"),click(b,"save-league")]);
  const saved=S.decodeState(fs.readFileSync(await file.path(),"utf8")),names=Object.values(saved.people).map(p=>p.name);
  assert(names.includes("First signing")&&names.includes("Second signing"));assert.equal(saved.squad.length,2002);assert.deepEqual(errors,[]);
  console.log(JSON.stringify({version:browser.version(),registered:2002,olderIndexedDB:process.argv.includes("--older-database"),interruptedRevisionNotice:true,bothSignupsSurvivedReload:true,errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
