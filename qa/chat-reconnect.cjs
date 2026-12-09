"use strict";
const assert=require("node:assert/strict"),core=require("../Stukerrt-FC/src/core.js");
const {connectTwitch}=require("../Stukerrt-FC/twitch.cjs");
async function main(){
 const sockets=[],statuses=[],messages=[],league=core.newCampaign();let subscriptions=0;
 class Socket extends EventTarget{
  constructor(){super();sockets.push(this)}
  close(){this.closed=true}
  emit(data){this.dispatchEvent(new MessageEvent("message",{data:JSON.stringify(data)}))}
 }
 async function fetcher(url){
  if(url.includes("validate"))return Response.json({client_id:"client",user_id:"bot",login:"stukerrtbot",scopes:["user:read:chat"]});
  if(url.includes("/users?"))return Response.json({data:[{id:"channel"}]});
  if(url.includes("/subscriptions")){subscriptions++;return Response.json({data:[]},{status:202})}
  throw Error("Unexpected request");
 }
 const connection=connectTwitch({env:{TWITCH_BOT_USER_ACCESS_TOKEN:"test",TWITCH_CLIENT_ID:"client",TWITCH_BROADCASTER_LOGIN:"stukerrt"},fetcher,Socket,status:s=>statuses.push(s),onChat:m=>{
  if(m.name==="broken-event")throw Error("simulated single-message error");
  if(core.chat(league,m).changed)messages.push(m.id);
 }});
 const settle=()=>new Promise(resolve=>setImmediate(resolve));
 const welcome=(sock,id)=>sock.emit({metadata:{message_type:"session_welcome"},payload:{session:{id,keepalive_timeout_seconds:30}}});
 function chat(sock,id,name="Seeren"){
  sock.emit({metadata:{message_type:"notification",subscription_type:"channel.chat.message"},payload:{event:{
   broadcaster_user_id:"channel",chatter_user_id:id,chatter_user_name:name,message_id:id,message:{text:"!signer"}
  }}});
 }
 try{
  await settle();const first=sockets[0];welcome(first,"a");await settle();
  first.emit(null);first.emit("invalid");chat(first,"one");chat(first,"bad","broken-event");chat(first,"two");await settle();
  first.emit({metadata:{message_type:"session_reconnect"},payload:{session:{reconnect_url:"wss://eventsub.wss.twitch.tv/ws"}}});
  const second=sockets[1];assert(second);chat(first,"in-transfer");welcome(second,"b");await settle();
  chat(second,"in-transfer");chat(first,"expired-session");chat(second,"three");await settle();
  assert.deepEqual(messages,["one","two","in-transfer","three"]);assert.equal(league.squad.length,4);
  assert(first.closed);assert.equal(subscriptions,1);assert(statuses.at(-1).includes("Twitch tilkoblet"));
 }finally{connection.close()}
 chat(sockets[1],"stopped");await settle();assert.equal(league.squad.length,4);
 console.log("PASS. Chat resumes after a malformed message and a session transfer, counts duplicate deliveries once and stops cleanly.");
}
main().catch(e=>{console.error(e);process.exitCode=1});
