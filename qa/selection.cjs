"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const roles=["Keeper","Back","Stopper","Stopper","Back","Midtbane","Midtbane","Midtbane","Kant","Spiss","Kant"];
const formations=Object.keys(S.matchday.formations),start=1900000000000;
let cases=0;
for(const size of [0,1,7,11,14,650]){
 for(const shape of formations){
  const game=S.newCampaign(start);
  const natural=roles.map((_,slot)=>S.matchday.dutyRole(shape,slot)).reverse();
  for(let i=0;i<size;i++)S.chat(game,{id:"s"+i,userId:"s"+i,name:"Navn "+i,text:"!signer "+natural[i%11]},start);
  S.control(game,"formation",{value:shape},start);
  const projected=S.nextLineup(game).map(p=>p.id),guaranteed=game.squad.slice(0,11);
  assert.equal(new Set(projected).size,11);
  assert(guaranteed.every(id=>projected.includes(id)));
  if(size>=11)for(const [slot,p] of S.nextLineup(game).entries())assert.equal(p.role,S.matchday.dutyRole(shape,slot));
  if(size)assert(S.control(game,"penalty-taker",{value:guaranteed[0]},start));
  S.control(game,"next",{},start);assert.deepEqual(game.xi,projected);
  if(size)assert.equal(game.penaltyTaker,guaranteed[0]);
  S.update(game,start+90000);
  const before=JSON.stringify(game.xiCards);
  S.control(game,"formation",{value:"4-4-2",window:"active"},start+90001);
  S.control(game,"formation",{value:"3-4-2-1",window:"next"},start+90002);
  assert.equal(game.halfFormation,"4-4-2");assert.equal(game.nextFormation,"3-4-2-1");assert.equal(JSON.stringify(game.xiCards),before);
  S.update(game,start+215000);
  const next=S.nextLineup(game).map(p=>p.id);
  S.control(game,"next",{},start+3600000);
  assert.deepEqual(game.xi,next);assert.equal(game.firstFormation,"3-4-2-1");cases++;
 }
}
console.log(JSON.stringify({cases,formations,sizes:[0,1,7,11,14,650]}));
