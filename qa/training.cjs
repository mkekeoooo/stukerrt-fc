"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict"),M=S.matchday;
const kicks=list=>list.map((result,i)=>({side:i%2,result}));
assert.deepEqual(M.duelStatus(kicks([])).score,[0,0]);
assert.equal(M.duelStatus(kicks(["goal","save","goal","wide","goal","post"])).winner,0);
const tie=kicks(Array(10).fill("goal"));assert(!M.duelStatus(tie).decided);
assert(!M.duelStatus(tie.concat({side:0,result:"goal"})).decided);
assert.equal(M.duelStatus(tie.concat({side:0,result:"goal"},{side:1,result:"save"})).winner,0);
let sudden=0,early=0,shots=0,goals=0,good=0,poor=0;
const teams=[S.lineup(S.newRehearsal()),S.rivalSquad(4)],order=teams.map(xi=>M.duelSquad(xi)),keepers=teams.map(xi=>xi[0]);
assert(order.every(xi=>new Set(xi.map(p=>p.id)).size===11));
assert.equal(M.duelSquad(teams[0],teams[0][5].id)[0].id,teams[0][5].id);
for(let seed=1;seed<=2000;seed++){
 const t={seed,order,keepers,kicks:[]},before=S.encodeState(teams);
 while(!M.duelStatus(t.kicks).decided){
  const choice={direction:(seed+t.kicks.length)%3-1,timing:.8,high:seed%3===0},a=M.duelAttempt(t,choice,S);
  assert.deepEqual(a,M.duelAttempt(t,choice,S));assert(a);t.kicks.push(a);shots++;if(a.result==="goal")goals++;
  assert(t.kicks.length<120);
 }
 if(t.kicks.length>10)sudden++;if(t.kicks.length<10)early++;
 assert.equal(M.duelAttempt(t,{direction:0,timing:.6,high:false},S),null);
 assert.equal(S.encodeState(teams),before);
 const rnd=S.rng(seed),draw=Array.from({length:4},()=>rnd());
 const guess=seed%3-1;
 good+=M.penaltyKick(teams[0][9],keepers[1],1,guess,false,1,draw).result==="goal";
 poor+=M.penaltyKick(teams[0][9],keepers[1],1,guess,false,0,draw).result==="goal";
}
assert(sudden>0&&early>0);assert(good>poor*1.1);console.log(JSON.stringify({duels:2000,shots,goals,suddenDeath:sudden,earlyClinches:early,wellTimedGoals:good,mistimedGoals:poor}));
