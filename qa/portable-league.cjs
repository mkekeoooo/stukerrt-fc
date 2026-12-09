"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto"),{pathToFileURL}=require("node:url"),{chromium}=require("playwright");
const S=require("../Stukerrt-FC/src/core.js"),{createHost}=require("../Stukerrt-FC/host.cjs"),{attach}=require("./host-requests.cjs");
function buildSave(){
 const begin=Date.now()-14*3600000,s=S.newCampaign(begin);
 for(let i=0;i<27;i++)S.chat(s,{id:"s"+i,userId:"v"+i,name:i===8?"Vakt & mål":"Tribune "+i,text:"!signer"},begin);
 S.chat(s,{id:"look",userId:"v8",name:"Vakt & mål",text:"!stil fletter kobber 4"},begin);
 S.control(s,"selection-mode",{value:"rotate"},begin);S.control(s,"formation",{value:"3-4-2-1"},begin);
 for(let n=0;n<13;n++){const now=begin+n*3600000;S.control(s,"next",{},now);S.update(s,now+215000)}
 const kickoff=Date.now()-150000;S.control(s,"next",{},kickoff);S.update(s,kickoff+90000);
 S.chat(s,{id:"sub",userId:"v8",name:"Vakt & mål",text:"!bytt "+s.xiCards[8].num},kickoff+90010);
 S.update(s,kickoff+125000);S.update(s,kickoff+148000);S.control(s,"pause",{},kickoff+149000);
 assert(s.paused&&s.substitution&&s.reserveRound&&s.people["tw:v8"].appearance);return s;
}
const hash=s=>createHash("sha256").update(JSON.stringify([s.id,s.phase,s.paused,s.minute,s.home,s.away,s.formation,s.channel,s.selectionMode,s.xi,s.xiCards,s.firstHalfCards,s.substitution,s.records,s.people,s.reserveRound,S.fixturePlan(s)])).digest("hex");
async function main(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"sfc-portable-")),input=path.resolve(process.argv[2]||path.join(__dirname,"../Stukerrt-FC-preview.html"));
 const hostDir=path.join(dir,"host");fs.mkdirSync(hostDir);const source=buildSave(),expected=hash(source),errors=[];
 const browser=await chromium.launch({channel:"chrome",headless:true});let host;
 try{
  const first=await browser.newContext(),second=await browser.newContext();
  const from=path.join(dir,"League.html"),to=path.join(dir,"New League.html");
  fs.copyFileSync(input,from);fs.copyFileSync(input,to);
  const a=await first.newPage(),b=await second.newPage();for(const p of [a,b])p.on("pageerror",e=>errors.push(String(e)));
  const click=(p,id)=>p.locator('[data-action="'+id+'"]:visible').first().click();
  const download=async(p,dest)=>{
   const [file]=await Promise.all([p.waitForEvent("download"),click(p,"save-league")]);await file.saveAs(dest);
   const loaded=S.decodeState(fs.readFileSync(dest,"utf8")),different=Object.keys(source).filter(k=>JSON.stringify(source[k])!==JSON.stringify(loaded[k]));
   assert.equal(hash(loaded),expected,path.basename(dest)+" changed "+different.join(",")+" [fixture "+loaded.id+", registered "+loaded.squad.length+"]");
  };
  await a.addInitScript(([k,save])=>localStorage.setItem(k,save),[S.roomKey,S.encodeState(source)]);
  await a.goto(pathToFileURL(from).href);await click(a,"tab-admin");
  await download(a,path.join(hostDir,"rehearsal.json"));await a.close();
  for(let i=0;i<2;i++){
   host=createHost({folder:hostDir,port:0});await host.start();const http=attach(host,"http://127.0.0.1:"+host.server.address().port);
   const page=await http.request("/studio"),token=page.body.match(/name="sfc-operator" content="([^"]+)"/)[1];
   const copy=await http.request("/operator/save","GET",null,{"x-sfc-operator":token});assert.equal(copy.status,200);assert.equal(hash(S.decodeState(copy.body)),expected);
   fs.writeFileSync(path.join(dir,"From host.json"),copy.body);await host.stop();host=null;
  }
  await b.goto(pathToFileURL(to).href);await click(b,"tab-admin");await b.locator("#league-file").setInputFiles(path.join(dir,"From host.json"));
  await b.locator("#restore-confirm").waitFor();await click(b,"restore-league");await b.locator("#restore-confirm").waitFor({state:"hidden"});
  await b.reload();await click(b,"tab-admin");await download(b,path.join(dir,"Restored.json"));
  assert.deepEqual(errors,[]);console.log(JSON.stringify({version:browser.version(),rounds:source.records.length,registered:source.squad.length,via:"standalone export, host restart, hosted export, fresh standalone import",hash:expected,pausedMinute:source.minute,errors}));
 }finally{if(host)await host.stop();await browser.close();
  if(path.dirname(dir)===path.resolve(os.tmpdir())&&path.basename(dir).startsWith("sfc-portable-"))fs.rmSync(dir,{recursive:true});
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
