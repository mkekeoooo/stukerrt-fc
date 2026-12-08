
"use strict";
const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const SFC=require("./src/core.js");
const {connectTwitch}=require("./twitch.cjs");
function loadCampaign(file,live){
 const failed=[];
 for(const candidate of [file,file+".tmp",file+".previous"]){
  let bytes;
  try{bytes=fs.readFileSync(candidate,"utf8")}
  catch(error){if(error.code==="ENOENT")continue;throw error}
  try{
   const state=SFC.decodeState(bytes);
   if(failed.includes(file))fs.copyFileSync(file,file+".damaged-"+crypto.randomUUID());
   if(candidate!==file){
    // Keep the recovery copy until its verified contents are back in place.
    fs.copyFileSync(candidate,file+".restore");
    fs.renameSync(file+".restore",file);
    console.warn("Gjenopprettet kampdata fra "+path.basename(candidate));
   }
   return {state,primary:true};
  }catch(error){if(error.code)throw error;failed.push(candidate)}
 }
 if(failed.length)throw Error("Kunne ikke lese de lagrede kampdataene i "+path.dirname(file));
 return {state:live?SFC.newCampaign():SFC.newRehearsal(),primary:false};
}
function createHost({port=4173,folder=path.join(__dirname,"data"),live=false,env=process.env,listenForChat=connectTwitch}={}){
 const authority=crypto.randomBytes(24).toString("hex");
 const hostId=crypto.randomUUID();
 const file=path.join(folder,live?"league.json":"rehearsal.json");
 fs.mkdirSync(folder,{recursive:true});
 const loaded=loadCampaign(file,live),state=loaded.state;
 let status=live?"Kobler til Twitch":"Prøvesending · simulert chat",revision=0,dirty=!loaded.primary,sendScheduled=null,connector=null;
 let fullUpdatePending=false;
 let primaryValid=loaded.primary,pendingWrite=null,nextBackup=0,retrySaveAt=0,saveProblem=false;
 const clients=new Map();
 function persist(){
  if(pendingWrite||!dirty)return pendingWrite;
  const bytes=SFC.encodeState(state);
  dirty=false;
  pendingWrite=(async()=>{
   if(primaryValid&&Date.now()>=nextBackup){
    await fs.promises.copyFile(file,file+".previous.tmp");
    await fs.promises.rename(file+".previous.tmp",file+".previous");
    nextBackup=Date.now()+30000;
   }
   await fs.promises.writeFile(file+".tmp",bytes,"utf8");
   await fs.promises.rename(file+".tmp",file);
   primaryValid=true;
  })().catch(error=>{dirty=true;throw error}).finally(()=>{pendingWrite=null});
  return pendingWrite;
 }
 function publicCard(p){
  if(!p)return p;
  return {id:p.id,name:p.name,num:p.num,role:p.role,level:p.level,xp:p.xp,attrs:p.attrs,appearance:p.appearance,away:p.away};
 }
 function snapshot(studio,summary=false){
  const keep=["version","id","opp","minute","clockVersion","home","away","phase","paused","stamp","offset","next","poll","pollLeft","tactic","corner","events","overlay","pop","focus","camera","sound","xi","xiCards","matchEdition","movementVersion","balanceVersion","rivalRound","baseline","completedAt","teamResetFixture","tacticalVersion","formation","firstFormation","channel","firstChannel","nextChannel","halfChannel","halfFormation","nextFormation","lawVersion","penaltyTaker","nextPenaltyTaker","groundRound","interval","selectionMode","nextSelectionMode"];
  const view=Object.fromEntries(keep.filter(k=>state[k]!==undefined).map(k=>[k,state[k]]));
  view.roundsPlayed=SFC.roundCount(state);view.tableRows=SFC.standings(state);
  const book=SFC.seasonBook(state);
  view.seasonBook={number:book.number,week:book.week,champions:book.champions.slice(-1),rounds:book.rounds.map(({id,opp,home,away,others,groundRound})=>({id,opp,home,away,others,groundRound}))};
  if(state.phase==="slutt"||state.phase==="førkamp")view.programme=SFC.programme(state);
  view.squadSize=state.squad.length;
  view.benchCards=(studio?state.bench:state.bench.slice(0,1)).map(id=>{
   const card=SFC.player(state,id);
   return summary&&card?{id:card.id,num:card.num,name:card.name}:publicCard(card);
  }).filter(Boolean);
  view.subVotes=Object.values(state.subVotes||{});view.firstHalfCards=state.firstHalfCards?.map(publicCard);
  view.votes=Object.values(state.votes);view.shapeVotes=Object.values(state.shapeVotes||{});view.channelVotes=Object.values(state.channelVotes||{});view.people={};view.xiCards=state.xiCards.map(publicCard);
  if(state.phase==="slutt"&&state.lastReport?.fixture===state.id){const p=state.lastReport.players.find(p=>p.id===state.lastReport.star);if(p)view.finalStar={name:p.name,num:p.num,club:p.club}}
  if(view.pop?.card)view.pop={...view.pop,card:publicCard(view.pop.card)};
  if(studio){
   if(state.reserveRound)view.reserveInfo={round:state.reserveRound.round,count:state.reserveRound.fixtures.length};
   view.selectionCards=SFC.selectionOrder(state).slice(0,11).map(id=>publicCard(state.people[id])).filter(Boolean);
   view.seasonBook.champions=book.champions;
   const last=book.rounds.at(-1);if(last){Object.assign(view.seasonBook.rounds.at(-1),{eleven:last.eleven,honours:last.honours,leaders:last.leaders})}
   view.lastReport=state.lastReport;view.scorers=SFC.matchReport.leaders(state.careers,"goals",12).map(({recent,season,...line})=>line);
   for(const [id,p] of Object.entries(state.people)){
    if(summary&&(live||!id.startsWith("tw:demo-")))continue;
    view.people[id]={id,name:p.name,num:p.num,role:p.role,level:p.level,xp:p.xp,attrs:p.attrs,appearance:p.appearance,log:p.log.slice(0,1)};
   }
  }
  return {state:view,botStatus:studio&&saveProblem?status+" · Lagring feilet":status,host:hostId,revision,live};
 }
 function push(){
  clearTimeout(sendScheduled);sendScheduled=null;
  const packets=new Map(),full=fullUpdatePending;
  fullUpdatePending=false;
  for(const [stream,client] of clients){
   const compact=client.clock&&!full,key=compact?"clock":client.summary?"studio-summary":client.studio;
   if(!packets.has(key)){
    const packet=compact?{host:hostId,revision,clock:{id:state.id,minute:state.minute,stamp:state.stamp}}:snapshot(client.studio,client.summary);
    packets.set(key,"data: "+JSON.stringify(packet)+"\n\n");
   }
   if(stream.writableLength>512*1024){stream.destroy();clients.delete(stream);continue}
   stream.write(packets.get(key));
  }
 }
 function changed(clockOnly=false){
  if(!clockOnly){dirty=true;fullUpdatePending=true}revision++;
  if(!sendScheduled)sendScheduled=setTimeout(push,60);
 }
 function onChat(msg){
  const before=state.people["tw:"+msg?.userId]?.name,out=SFC.chat(state,msg);
  if(out.changed){
   if(out.kind||msg.text.trim().startsWith("!")||before!==state.people["tw:"+msg.userId]?.name)changed();
   else dirty=true;
  }
  return out;
 }
 function setStatus(s){status=s;revision++;fullUpdatePending=true;push()}
 let clock=null,keepalive=null,stopping=null;
 function update(){
  const change=SFC.updateKind(state);
  if(change)changed(change==="clock");
  if(dirty&&!pendingWrite&&Date.now()>=retrySaveAt){
   persist().then(()=>{
    if(saveProblem){saveProblem=false;setStatus(status)}
   }).catch(()=>{
    retrySaveAt=Date.now()+5000;
    if(!saveProblem){saveProblem=true;setStatus(status);console.warn("Kunne ikke lagre kampdata på disken. Prøver igjen om fem sekunder.")}
   });
  }}
 function startClock(){
  if(clock||stopping)return;
  clock=setInterval(update,250);
  keepalive=setInterval(()=>{for(const r of clients.keys())r.write(": pulse\n\n")},15000);
 }
 const html=fs.readFileSync(path.join(__dirname,"dist/index.html"),"utf8");
 const assets=Object.fromEntries([["/game.js","application/javascript; charset=utf-8"],["/style.css","text/css; charset=utf-8"]].map(([url,mime])=>[url,[mime,fs.readFileSync(path.join(__dirname,"dist",url.slice(1)))]]));
 const server=http.createServer(async(req,res)=>{
  const reply=(code,type,data)=>{res.writeHead(code,{"Content-Type":type,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(data)};
  const json=(code,value)=>reply(code,"application/json; charset=utf-8",JSON.stringify(value));
  try{
   const expected="127.0.0.1:"+server.address().port;
   if(req.headers.host!==expected&&req.headers.host!=="localhost:"+server.address().port)return json(403,{error:"Ukjent lokal adresse."});
   const origin="http://"+req.headers.host,url=new URL(req.url,origin),route=url.pathname;
   if(req.headers.origin&&req.headers.origin!==origin)return json(403,{error:"Ukjent avsender."});
   startClock();
   if(req.method==="GET"&&["/","/studio","/obs"].includes(route)){
    const studio=route!=="/obs";
    let injection='<meta name="sfc-local-host" content="local">'+(studio?"":'<meta name="sfc-output" content="program">');
    if(studio){injection+='<meta name="sfc-operator" content="'+authority+'">';res.setHeader("Set-Cookie","sfc_operator="+authority+"; HttpOnly; SameSite=Strict; Path=/")}
    injection+='<script id="sfc-initial" type="application/json">'+JSON.stringify(snapshot(studio,studio)).replace(/</g,"\\u003c")+'</script>';
    return reply(200,"text/html; charset=utf-8",html.replace("</head>",()=>injection+"</head>"));
   }
   if(req.method==="GET"&&Object.hasOwn(assets,route))return reply(200,...assets[route]);
   if(req.method==="GET"&&["/operator/season","/operator/reserves","/operator/club","/operator/players","/operator/profile"].includes(route)){
    if(req.headers["x-sfc-operator"]!==authority)return json(403,{error:"Åpne den lokale kontrollpulten på nytt."});
    if(route==="/operator/reserves"){
     const match=Number(url.searchParams.get("match"));
     if(!Number.isInteger(match)||match<0)return json(400,{error:"Ukjent reservebane."});
     return json(200,SFC.reserveRoom(state,match));
    }
    const club=Number(url.searchParams.get("club"));
    if(route==="/operator/season"){
     const season=SFC.campaignSeason(state,Number(url.searchParams.get("number")));
     return json(season?200:404,season||{error:"Sesongen finnes ikke."});
    }
    if(!Number.isInteger(club)||club<0||club>=SFC.clubs.length)return json(400,{error:"Ukjent klubb."});
    if(route==="/operator/club")return json(200,SFC.clubDossier(state,club));
    if(route==="/operator/players")return json(200,SFC.careerDirectory(state,club));
    const profile=SFC.careerProfile(state,club,url.searchParams.get("id"));
    return json(profile?200:404,profile||{error:"Spilleren finnes ikke."});
   }
   if(req.method==="GET"&&route==="/operator/save"){
    if(req.headers["x-sfc-operator"]!==authority)return json(403,{error:"Åpne den lokale kontrollpulten på nytt."});
    return reply(200,"application/json; charset=utf-8",SFC.encodeState(state));
   }
   if(req.method==="GET"&&route==="/events"){
    const studio=url.searchParams.has("studio")&&(req.headers.cookie||"").split(/;\s*/).includes("sfc_operator="+authority);
    res.writeHead(200,{"Content-Type":"text/event-stream","Cache-Control":"no-store","Connection":"keep-alive"});
    const summary=studio&&url.searchParams.get("roster")==="summary";
    res.write("retry: 1500\ndata: "+JSON.stringify(snapshot(studio,summary))+"\n\n");clients.set(res,{studio,summary,clock:url.searchParams.get("clock")==="1"});res.on("close",()=>clients.delete(res));return;
   }
   if(req.method==="POST"&&(route==="/operator/chat"||route==="/operator/control")){
    if(req.headers["x-sfc-operator"]!==authority)return json(403,{error:"Åpne den lokale kontrollpulten på nytt."});
    if(!/^application\/json\b/.test(req.headers["content-type"]||""))return json(415,{error:"Forventer JSON."});
    let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>8192)return json(413,{error:"Meldingen er for stor."});chunks.push(chunk)}
    let input;try{input=JSON.parse(Buffer.concat(chunks).toString())}catch{return json(400,{error:"Ugyldig JSON."})}
    if(!input||typeof input!=="object")return json(400,{error:"Ugyldig melding."});
    if(live&&(route.endsWith("chat")||input.action==="level"||input.action==="next"||input.action==="demo-half"))return json(409,{error:"Denne demohandlingen er bare tilgjengelig under prøvesending."});
    let result;
    if(route.endsWith("chat")){result=onChat(input)}
    else{const applied=SFC.control(state,input.action,input.data||{});if(applied)changed();result={changed:applied}}
    return json(200,{...snapshot(true,req.headers["x-sfc-roster"]==="summary"),...result});
   }
   return json(404,{error:"Ukjent kilde."});
  }catch{if(!res.headersSent)json(500,{error:"Kunne ikke behandle forespørselen."});else res.end()}
 });
 server.once("listening",startClock);
 async function start(){
  await new Promise((ok,fail)=>{server.once("error",fail);server.listen(port,"127.0.0.1",()=>{server.removeListener("error",fail);ok()})});
  if(live)connector=listenForChat({env,onChat,status:setStatus});
  return "http://127.0.0.1:"+server.address().port;
 }
 function stop(){
  if(stopping)return stopping;
  stopping=(async()=>{
   connector?.close();clearInterval(clock);clearInterval(keepalive);clearTimeout(sendScheduled);
   for(const stream of clients.keys())stream.end();clients.clear();
   const closed=new Promise(resolve=>server.close(resolve));server.closeAllConnections();
   await closed;
   if(pendingWrite)await pendingWrite.catch(()=>{});
   if(clock)await persist();
  })();
  return stopping;
 }
 return {start,stop,server};
}
module.exports={createHost};
if(require.main===module){
 const live=process.argv.includes("--twitch");
 if(live&&(!process.env.TWITCH_BOT_USER_ACCESS_TOKEN||!process.env.TWITCH_CLIENT_ID||!process.env.TWITCH_BROADCASTER_LOGIN)){
  console.error("Sett TWITCH_BOT_USER_ACCESS_TOKEN, TWITCH_CLIENT_ID og TWITCH_BROADCASTER_LOGIN før du starter Twitch-modus.");process.exit(1);
 }
 const host=createHost({live,port:Number(process.env.SFC_PORT)||4173});
 host.start().then(url=>{
  console.log("Kontrollpult  "+url+"/studio\nOBS-kilde     "+url+"/obs\n"+(live?"Twitch-modus":"Prøvesending med simulert chat"));
  if(process.argv.includes("--open")&&process.platform==="win32"){
   const opener=require("node:child_process").spawn("explorer.exe",[url+"/studio"],{detached:true,stdio:"ignore",windowsHide:true});
   opener.on("error",()=>console.warn("Åpne kontrollpulten i nettleseren: "+url+"/studio"));
   opener.unref();
  }
 }).catch(e=>{console.error("Kunne ikke starte kampstudioet. "+(e.code||e.message));process.exit(1)});
 for(const sig of ["SIGINT","SIGTERM"])process.once(sig,()=>host.stop().then(()=>process.exit(0)));
}

