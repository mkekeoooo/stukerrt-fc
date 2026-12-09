"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const S=require("../Stukerrt-FC/src/core.js");
async function main(){
 const dir=process.argv[2]&&path.resolve(process.argv[2]),browser=await chromium.launch({channel:"chrome"});
 try{
  const c=await browser.newContext(),p=await c.newPage(),errors=[];p.on("pageerror",e=>errors.push(String(e)));
  const now=Date.now(),s=S.newCampaign(now);
  S.chat(s,{id:"s1",userId:"1",name:"Langt Seernavn",text:"!signer Spiss"},now);
  for(let n=0;n<12;n++){S.control(s,"next",{},now);S.control(s,"finish",{},now)}
  await p.addInitScript(([key,data])=>{
   localStorage.setItem(key,data);window.posterLabels=[];
   const base=CanvasRenderingContext2D.prototype.fillText;
   CanvasRenderingContext2D.prototype.fillText=function(t,...a){if(this.canvas.width>=720&&this.canvas.height>900)window.posterLabels.push(String(t));return base.call(this,t,...a)};
  },[S.roomKey,S.encodeState(s)]);
  const click=a=>p.locator('[data-action="'+a+'"]:visible').first().click();
  await p.goto(pathToFileURL(path.resolve(__dirname,"../Stukerrt-FC-preview.html")).href);
  async function check(a,size,text){
   await p.evaluate(()=>{window.posterLabels=[]});
   const [file]=await Promise.all([p.waitForEvent("download",{timeout:8000}),click(a)]);
   const body=fs.readFileSync(await file.path());assert.deepEqual([...body.subarray(0,8)],[137,80,78,71,13,10,26,10]);
   assert.deepEqual([body.readUInt32BE(16),body.readUInt32BE(20)],size);
   const labels=await p.evaluate(()=>window.posterLabels);for(const line of text)assert(labels.includes(line),line);
   if(dir){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,file.suggestedFilename()),body)}
   return {name:file.suggestedFilename(),size,bytes:body.length};
  }
  await click("club-careers");await p.locator("#career-search").fill("Langt");await p.locator(".directory-row").first().click();
  await p.locator(".locker-room summary").click();const portrait=await p.locator(".locker-grid img").getAttribute("src");
  await p.locator("#look-0").selectOption({value:"6"});await p.locator("#look-1").selectOption({value:"5"});await p.locator("#look-2").selectOption({value:"3"});
  assert.equal(await p.locator("#look-command").innerText(),"!stil fletter kobber 4");assert.notEqual(await p.locator(".locker-grid img").getAttribute("src"),portrait);
  const card=await check("print-player",[720,960],["Langt Seernavn","SESONG 2"]);
  await click("club-league");await p.locator("#season-picker").selectOption("1");
  const round=await check("print-round",[960,1010],["Runde 11","SESONG 1",S.clubs[0][0]]);
  assert.deepEqual(errors,[]);console.log(JSON.stringify({card,round,errors}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
