
"use strict";
const apiBase="https://api.twitch.tv/helix";
const wsBase="wss://eventsub.wss.twitch.tv/ws";
function connectTwitch({env,onChat,status,fetcher=globalThis.fetch,Socket=globalThis.WebSocket}){
 const token=env.TWITCH_BOT_USER_ACCESS_TOKEN,client=env.TWITCH_CLIENT_ID,channel=String(env.TWITCH_BROADCASTER_LOGIN||"").toLowerCase();
 let user="",broadcaster="",stopped=false,blocked=false,current=null,pending=null,retries=0,retryTimer=null;
 const headers={"Authorization":"Bearer "+token,"Client-Id":client,"Content-Type":"application/json"};
 const intervals=new Map();
 function request(url,options={}){return fetcher(url,{...options,signal:AbortSignal.timeout(10000)})}
 async function json(url,options){
  const res=await request(url,options);
  if(!res.ok){const e=new Error("Twitch svarte HTTP "+res.status);e.code=res.status;throw e}
  if(res.status===204)return {};return res.json();
 }
 async function validate(){
  const v=await json("https://id.twitch.tv/oauth2/validate",{headers:{Authorization:"OAuth "+token}});
  if(v.client_id!==client||!v.user_id||String(v.login||"").toLowerCase()!=="stukerrtbot"||!v.scopes?.includes("user:read:chat")){
   const e=new Error("Sjekk bot-token, klient-ID og chattilgang.");e.code=403;throw e;
  }
  user=v.user_id;
 }
 function forget(sock){clearTimeout(intervals.get(sock));intervals.delete(sock)}
 function discard(sock){if(!sock)return;forget(sock);try{sock.close()}catch{}}
 function stopSockets(){const a=current,b=pending;current=null;pending=null;discard(a);if(a!==b)discard(b)}
 function halt(msg){blocked=true;clearTimeout(retryTimer);stopSockets();status(msg)}
 function retry(err){
  if(stopped||blocked)return;
  if(err?.code===401||err?.code===403){halt("Twitch krever ny godkjenning for boten");return}
  if(retryTimer)return;
  const delay=Math.min(45000,1000*Math.pow(2,Math.min(retries++,5)));status("Twitch kobler til på nytt");
  retryTimer=setTimeout(()=>{retryTimer=null;initialize()},delay);
 }
 async function initialize(){
  if(stopped||blocked)return;
  try{
   if(typeof Socket!=="function"){halt("Twitch-modus krever Node.js 22 eller nyere");return}
   await validate();
   const lookup=await json(apiBase+"/users?login="+encodeURIComponent(channel),{headers});
   if(!lookup.data?.[0]?.id){halt("Finner ikke Twitch-kanalen");return}
   broadcaster=lookup.data[0].id;if(!stopped&&!blocked)open(wsBase,false);
  }catch(e){retry(e)}
 }
 async function subscribe(id){
  const payload={type:"channel.chat.message",version:"1",condition:{broadcaster_user_id:broadcaster,user_id:user},transport:{method:"websocket",session_id:id}};
  return json(apiBase+"/eventsub/subscriptions",{method:"POST",headers,body:JSON.stringify(payload)});
 }

 function failSocket(sock,error){
  if(sock!==current&&sock!==pending)return;
  if(sock===pending&&current&&sock!==current){
   pending=null;discard(sock);const old=current;current=null;discard(old);retry(error);return;
  }
  if(sock===current){current=null;discard(sock);if(pending)return}
  if(sock===pending){pending=null;discard(sock)}
  retry(error);
 }
 function open(url,transferred){
  const socket=new Socket(url);pending=socket;let welcomed=false,watchMs=14500;
  const arm=()=>{forget(socket);intervals.set(socket,setTimeout(()=>failSocket(socket),watchMs))};
  arm();socket.addEventListener("message",async msg=>{
   if(stopped||blocked||(socket!==current&&socket!==pending))return;
   let data;try{data=JSON.parse(msg.data)}catch{return}
   if(!data||typeof data!=="object")return;
   const type=data.metadata?.message_type,session=data.payload?.session;
   if(type==="session_welcome"){
    if(welcomed||!session?.id)return;welcomed=true;watchMs=Math.max(5000,((session.keepalive_timeout_seconds||10)+3)*1000);arm();
    const previous=current;current=socket;pending=null;if(previous&&previous!==socket)discard(previous);
    try{if(!transferred)await subscribe(session.id);if(!stopped&&!blocked&&socket===current){retries=0;status("Twitch tilkoblet · #"+channel)}}catch(e){failSocket(socket,e)}return;
   }
   if(!welcomed)return;arm();
   if(type==="session_reconnect"&&session?.reconnect_url&&!pending){
    try{const endpoint=new URL(session.reconnect_url);if(endpoint.protocol!=="wss:"||!(endpoint.hostname==="twitch.tv"||endpoint.hostname.endsWith(".twitch.tv")))return;open(endpoint.href,true)}catch{failSocket(socket)}return;
   }
   if(type==="revocation"){halt("Twitch har avsluttet chattilgangen");return}
   if(type!=="notification"||data.metadata.subscription_type!=="channel.chat.message")return;
   const ev=data.payload?.event;
   if(!ev||ev.broadcaster_user_id!==broadcaster||ev.chatter_user_id===user||!ev.message_id||typeof ev.message?.text!=="string")return;
   try{await onChat({id:ev.message_id,userId:ev.chatter_user_id,name:ev.chatter_user_name,text:ev.message.text})}
   catch{console.warn("En Twitch-melding kunne ikke behandles. Kampstudioet fortsetter.")}
  });
  socket.addEventListener("close",()=>failSocket(socket));socket.addEventListener("error",()=>failSocket(socket));
 }
 const validation=setInterval(()=>{if(!stopped&&!blocked&&current)validate().catch(e=>{if(e.code===401||e.code===403)halt("Twitch krever ny godkjenning for boten")})},3600000);
 initialize();
 return {close(){stopped=true;clearInterval(validation);clearTimeout(retryTimer);stopSockets()}};
}
module.exports={connectTwitch};

