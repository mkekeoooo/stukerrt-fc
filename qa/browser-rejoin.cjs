"use strict";
// Long-form broadcast recovery check. Every fixture runs in normal time,
// reopens its browser source during play and finishes against the real clock.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url"),{chromium}=require("playwright"),S=require("../Stukerrt-FC/src/core.js");
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function main(){
 const count=Number(process.argv[2]||6),results=path.resolve(process.argv[3]),url=pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href;
 const browser=await chromium.launch({channel:"chrome",args:["--mute-audio"]});
 try{
  const c=await browser.newContext({viewport:{width:950,height:720}}),errors=[];
  const seed=S.newCampaign(Date.now());seed.next=Date.now()+3600000;
  for(let i=0;i<18;i++)S.chat(seed,{id:"s"+i,userId:"s"+i,name:"Stallen"+i,text:"!signer"},Date.now());
  S.chat(seed,{id:"look",userId:"s4",name:"Stallen4",text:"!stil fletter kobber 4"},Date.now());
  await c.addInitScript(([key,data])=>{if(location.protocol==="file:"&&!localStorage.getItem(key))localStorage.setItem(key,data)},[S.roomKey,S.encodeState(seed)]);
  const page=await c.newPage();page.setDefaultTimeout(7500);page.on("pageerror",e=>errors.push(String(e)));page.on("crash",()=>errors.push("crash"));
  const click=a=>page.locator('[data-action="'+a+'"]:visible').first().click();
  const phase=(p,timeout=10000)=>page.waitForFunction(p=>document.querySelector("#tv-period")?.textContent===p,p,{timeout,polling:150});
  const current=()=>page.evaluate(async key=>{
   const raw=localStorage.getItem(key);if(!raw?.startsWith("sfc-db/"))return JSON.parse(raw);
   const db=await new Promise((ok,no)=>{const a=indexedDB.open("stukerrt-fc-matchday");a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error)});
   try{const row=await new Promise((ok,no)=>{const a=db.transaction("saves").objectStore("saves").get(raw.split("/")[1]);a.onsuccess=()=>ok(a.result);a.onerror=()=>no(a.error)});return JSON.parse(row.raw)}finally{db.close()}
  },S.roomKey);
  const snapshot=async()=>{const s=await current();return {id:s.id,score:[s.home,s.away],phase:s.phase,rounds:s.records.length}};
  await page.goto(url);
  for(let n=1;n<=count;n++){
   await page.setViewportSize({width:n%4===0?450:950,height:760});
   await page.emulateMedia({reducedMotion:n%2?"no-preference":"reduce"});
   await click("club-tactics");const form=Object.keys(S.matchday.formations)[n%4],channel=Object.keys(S.matchday.channels)[n%4];
   await click("shape-"+form);if(await page.locator('[data-action="apply-shape"]').isEnabled())await click("apply-shape");await click("channel-"+channel);
   await click("club-broadcast");await click("tab-admin");await click("layout-Kamp");await click("admin-next");await phase("1. OMG");
   const kickoff=Date.now(),before=await current();assert.equal(before.firstFormation,form);assert.equal(before.channel,channel);assert.equal(before.id,n);const cards=before.xiCards;
   await delay(29000+n%4*2300);
   const pre=await snapshot(),clock=await page.locator("#tv-clock").innerText();
   await page.reload();await phase("1. OMG");const after=await snapshot(),again=await page.locator("#tv-clock").innerText();
   const minute=v=>parseInt(v,10);
   assert(minute(again)>=minute(clock)-1,JSON.stringify({n,clock,again}));assert.equal(after.id,pre.id);assert.equal(after.rounds,pre.rounds);
   assert(after.score.every((v,i)=>v>=pre.score[i]&&v<=pre.score[i]+1));assert.deepEqual((await current()).xiCards,cards);
   await click("club-league");await page.waitForFunction(()=>document.querySelector(".time-pill")?.textContent==="Pause",null,{timeout:80000,polling:150});
   await click("club-broadcast");await click("tab-chat");await page.locator("#chatter").fill("Kampvert");
   const second=channel==="right"?"left":"right",word=second==="left"?"venstre":"høyre";
   await page.locator("#message").fill("!angrep "+word);await page.locator("#chat-form button").click();
   await phase("2. OMG",45000);await click("club-tactics");await page.locator("#tactic-window").selectOption("active");
   assert((await page.locator(".tactics-panel").innerText()).includes(S.matchday.channels[second]));
   await click("club-broadcast");await delay(20000);
   const mid=await current();assert.equal(mid.channel,second);assert(mid.substitution);assert.deepEqual(mid.firstHalfCards,cards);
   await page.reload();await phase("2. OMG");if(n%3===0){await click("club-careers");await page.locator("#career-search").fill("Stallen4");assert.equal(await page.locator(".directory-row").count(),1);await click("club-broadcast")}
   await phase("SLUTT",85000);
   await page.waitForFunction(key=>{const r=localStorage.getItem(key);return r?.startsWith("sfc-db/")||JSON.parse(r)?.phase==="slutt"},S.roomKey,{timeout:5000,polling:100});
   let final=await current();for(let i=0;final.phase!=="slutt"&&i<12;i++){await delay(200);final=await current()}
   assert.equal(final.records.length,n);assert.deepEqual(final.lastReport.score,[final.home,final.away]);assert.equal(final.records.at(-1).eleven.length,11);
   const duration=(Date.now()-kickoff)/1000;assert(duration>=212&&duration<225);assert.deepEqual(errors,[]);
   fs.appendFileSync(results,JSON.stringify({n,duration:+duration.toFixed(2),reloads:2,players:cards.length,shape:form,first:channel,second,score:final.lastReport.score,season:S.seasonBook(final).number,errors:0})+"\n");
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
