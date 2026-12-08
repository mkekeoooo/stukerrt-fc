"use strict";
// Large browser leagues keep two complete JSON saves in one durable
// transaction. Local storage carries a short cross-tab revision notice.
const SFCBrowserStore=(()=>{
 const prefix="sfc-db/",database="stukerrt-fc-matchday";
 let connection=null;
 function pointer(raw){
  if(typeof raw!=="string"||!raw.startsWith(prefix))return null;
  const m=/^sfc-db\/([a-z0-9-]+)\/(\d+)$/.exec(raw);
  if(!m)throw Error("Ugyldig lagringspeker.");
  return {bucket:m[1],revision:Number(m[2])};
 }
 function open(){
  if(connection)return connection;
  connection=new Promise((resolve,reject)=>{
   let req;
   try{req=indexedDB.open(database,1)}catch(e){reject(e);return}
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("saves"))req.result.createObjectStore("saves")};
   req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Et annet vindu holder lagringen åpen."));
   req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();connection=null};resolve(db)};
  }).catch(e=>{connection=null;throw e});
  return connection;
 }
 async function read(ref){
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("saves","readonly"),store=tx.objectStore("saves"),current=store.get(ref.bucket),previous=store.get(ref.bucket+"/previous");
   tx.oncomplete=()=>resolve({current:current.result,previous:previous.result});
   tx.onerror=tx.onabort=()=>reject(tx.error||Error("Kunne ikke lese ligalagringen."));
  });
 }
 async function revision(ref){
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("saves","readonly"),store=tx.objectStore("saves"),small=store.get(ref.bucket+"/revision");
   let value=0;
   small.onsuccess=()=>{
    if(Number.isSafeInteger(small.result)){value=small.result;return}
    // Older databases stored the revision only on the complete save.
    const old=store.get(ref.bucket);old.onsuccess=()=>{value=old.result?.revision||0};
   };
   tx.oncomplete=()=>resolve(value);tx.onerror=tx.onabort=()=>reject(tx.error||Error("Kunne ikke lese lagringsversjonen."));
  });
 }
 async function commit(ref,raw,backup,rotate){
  const db=await open(),bucket=ref?.bucket||crypto.randomUUID(),expected=ref?.revision||0;
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("saves","readwrite"),store=tx.objectStore("saves"),req=store.get(bucket);
   let conflict=false;
   req.onsuccess=()=>{
    const old=req.result;
    if((old?.revision||0)!==expected){conflict=true;tx.abort();return}
    if(backup!==null)store.put({raw:backup},bucket+"/previous");
    else if(rotate&&old)store.put({raw:old.raw},bucket+"/previous");
    store.put({revision:expected+1,raw},bucket);
    store.put(expected+1,bucket+"/revision");
   };
   tx.oncomplete=()=>resolve(prefix+bucket+"/"+(expected+1));
   tx.onerror=tx.onabort=()=>reject(Error(conflict?"Lagringen er endret i et annet vindu.":"Kunne ikke skrive ligalagringen."));
  });
 }
 return {pointer,read,revision,commit};
})();
