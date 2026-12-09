"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const start=1900000000000,s=S.newCampaign(start);let i=0;
const say=(cmd,id="s")=>S.chat(s,{id:"look-"+ ++i,userId:id,name:id,text:cmd},start+i);
say("!signer Spiss");say("!signer Keeper","b");
const p=s.people["tw:s"],skills=JSON.stringify(p.attrs),level=p.level,number=p.num;
S.control(s,"next",{},start);const before=s.xiCards.find(q=>q.id===p.id);assert.equal(before.appearance,undefined);
for(const [k,options] of Object.entries(S.looks))for(const [n,word] of options.entries()){
 assert.match(say("!stil "+k+" "+word).reply,/Valgt/);assert.equal(p.appearance[k],n);
}
assert.equal(s.people["tw:b"].appearance,undefined);const expected={frisyre:6,hår:5,hud:3};
say("!stil fletter kobber 4");assert.deepEqual(p.appearance,expected);
say("!stil feil");say("!stil hår ukjent");assert.deepEqual(p.appearance,expected);
assert.deepEqual(S.careerProfile(s,0,p.id).appearance,expected);
assert.equal(before.appearance,undefined);assert.equal(JSON.stringify(p.attrs),skills);assert.equal(p.level,level);assert.equal(p.num,number);
S.control(s,"next",{},start+3600000);const snapshot=s.xiCards.find(q=>q.id===p.id);assert.deepEqual(snapshot.appearance,expected);
say("!stil auto");assert.equal(p.appearance,undefined);assert.deepEqual(snapshot.appearance,expected);
const saved=S.decodeState(S.encodeState(s));assert.deepEqual(saved.xiCards.find(q=>q.id===p.id).appearance,expected);
console.log(JSON.stringify({looks:Object.values(S.looks).reduce((a,v)=>a*v.length,1),fields:Object.keys(S.looks),preservedActiveCard:true,save:true}));
