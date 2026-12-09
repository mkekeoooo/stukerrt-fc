"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {createHost} = require("../Stukerrt-FC/host.cjs");
const core = require("../Stukerrt-FC/src/core.js");
const {attach} = require("./host-requests.cjs");
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

async function open(folder) {
 const host = createHost({folder});
 host.server.address = () => ({port:4173});
 const http = attach(host);
 const page = await http.request("/studio");
 assert.equal(page.status, 200);
 const token = page.body.match(/name="sfc-operator" content="([^"]+)"/)[1];
 const initial = JSON.parse(page.body.match(/id="sfc-initial"[^>]+>(.*?)<\/script>/s)[1]);
 async function post(name, data, summary = true) {
  const headers = {"content-type":"application/json","x-sfc-operator":token};
  if(summary) headers["x-sfc-roster"] = "summary";
  const result = await http.request("/operator/"+name, "POST", data, headers);
  assert.equal(result.status, 200);
  return JSON.parse(result.body);
 }
 return {host, http, initial, post};
}

async function run(folder) {
 const file = path.join(folder, "rehearsal.json");
 const seed = core.newCampaign();
 seed.next = Date.now()+3600000;
 for(let i=0;i<650;i++) core.chat(seed,{id:"s"+i,userId:"viewer"+i,name:i===649?"Finn <FK>":"Supporter"+i,text:"!signer"});
 seed.queue=[]; seed.pop=null;
 const saved = core.encodeState(seed);
 fs.writeFileSync(file, "{damaged");
 fs.writeFileSync(file+".tmp", saved);
 let desk = await open(folder);
 assert.equal(desk.initial.state.squadSize, 650);
 assert(desk.initial.state.benchCards.some(p=>p.name==="Finn <FK>"));
 assert.equal(fs.readFileSync(file, "utf8"), saved);
 assert.equal(fs.readFileSync(path.join(folder, fs.readdirSync(folder).find(n=>n.includes(".damaged-"))), "utf8"), "{damaged");
 let legacy, observed;
 const reader = await desk.http.request("/events?studio=1", "GET", null, desk.http.headers(), p=>legacy=p);
 const stream = await desk.http.request("/events?studio=1&clock=1&roster=summary", "GET", null, desk.http.headers(), p=>observed=p);
 assert.equal(Object.keys(legacy.state.people).length, 650);
 assert.deepEqual(observed.state.benchCards.map(p=>p.name), legacy.state.benchCards.map(p=>p.name));
 assert.deepEqual(observed.state.people, {});
 const bytes = p => Buffer.byteLength(JSON.stringify(p));
 const fullBytes=bytes(legacy), summaryBytes=bytes(observed);
 assert(summaryBytes < fullBytes*.40);
 const chat = (id,text,userId="viewer2",name="Supporter2")=>desk.post("chat",{id,text,userId,name});
 await chat("p1","great goal"); await wait(90);
 const beforeRepeat=observed.revision;
 await chat("p2","great goal"); await wait(90);
 assert.equal(observed.revision, beforeRepeat);
 await chat("p3","great goal","viewer2","New Name"); await wait(90);
 assert(observed.revision>beforeRepeat);
 await chat("p4","!signer","demo-leif","Leif");
 const level=await desk.post("control",{action:"level",data:{id:"tw:demo-leif"}});
 assert(level.state.people["tw:demo-leif"].level>=2);
 const legacyPost=await desk.post("control",{action:"dismiss"},false);
 assert.equal(Object.keys(legacyPost.state.people).length,651);
 // Let the first scheduled disk write finish, then stop directly after a new change.
 await wait(325);
 await chat("last","!signer","lastplayer","Siste spiller");
 reader.close(); stream.close();
 await desk.host.stop();
 assert.equal(JSON.parse(fs.readFileSync(file)).people["tw:lastplayer"].name,"Siste spiller");
 assert(fs.existsSync(file+".previous"));
 fs.writeFileSync(file, "broken again");
 desk=await open(folder);
 assert(desk.initial.state.squadSize>=650);
 const committed=fs.readFileSync(file,"utf8");
 fs.mkdirSync(file+".tmp");
 await desk.post("chat",{id:"during-failure",userId:"recovery-player",name:"Gjenopprettet",text:"!signer"});
 await wait(600);
 const failed=await desk.http.request("/studio");
 assert(failed.body.includes("Lagring feilet"));
 assert.equal(fs.readFileSync(file,"utf8"),committed);
 fs.rmdirSync(file+".tmp");
 for(let i=0;i<36;i++){
  if(JSON.parse(fs.readFileSync(file,"utf8")).people["tw:recovery-player"])break;
  await wait(200);
 }
 assert(JSON.parse(fs.readFileSync(file,"utf8")).people["tw:recovery-player"]);
 assert(!(await desk.http.request("/studio")).body.includes("Lagring feilet"));
 const closing=desk.host.stop();assert.equal(desk.host.stop(),closing);await closing;
 const future=JSON.stringify({...seed,version:4});
 fs.writeFileSync(file,future);
 assert.throws(()=>createHost({folder}), /nyere versjon/);assert.equal(fs.readFileSync(file,"utf8"),future);
 fs.writeFileSync(file,"broken"); fs.writeFileSync(file+".previous","also broken");
 assert.throws(()=>createHost({folder}), /lagrede kampdataene/);
 assert.equal(fs.readFileSync(file,"utf8"),"broken");
 console.log(JSON.stringify({fullBytes,summaryBytes,reductionPercent:Math.round((1-summaryBytes/fullBytes)*100),recovery:"primary, temporary and previous",viewers:650}));
}
const folder=fs.mkdtempSync(path.join(os.tmpdir(),"sfc-recovery-"));
run(folder).then(()=>{
 if(path.dirname(folder)===path.resolve(os.tmpdir()) && path.basename(folder).startsWith("sfc-recovery-"))fs.rmSync(folder,{recursive:true});
}).catch(error=>{console.error(error);process.exit(1)});
