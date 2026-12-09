const {Readable}=require("node:stream"),{EventEmitter}=require("node:events");
function attach(host,origin="http://127.0.0.1:4173"){
 const authority=new URL(origin).host;
 let cookie="";
 function request(route,method="GET",input=null,headers={},observer=null){
  return new Promise((ok,fail)=>{
   const req=Readable.from(input?[Buffer.from(JSON.stringify(input))]:[]);Object.assign(req,{method,url:route,headers:{host:authority,origin,...headers}});
   const res=new EventEmitter();let status=200,body="";const responseHeaders={};
   res.writableLength=0;res.setHeader=(k,v)=>{responseHeaders[k]=v;if(k==="Set-Cookie")cookie=v.split(";")[0]};
   res.writeHead=(n,values)=>{status=n;Object.assign(responseHeaders,values);res.headersSent=true};
   res.write=bit=>{if(observer){for(const row of bit.split("\n"))if(row.startsWith("data: "))observer(JSON.parse(row.slice(6)),Buffer.byteLength(row)-6)}else body+=bit;return true};
   res.end=bit=>{if(bit)res.write(bit);res.emit("close");ok({status,body,headers:responseHeaders})};
   res.destroy=()=>res.end();host.server.emit("request",req,res);
   if(observer)ok({close:()=>res.end()});
  });
 }
 return {request,headers:()=>({cookie})};
}
module.exports={attach};
