"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const start=1900000000000;
const counts={rounds:0,firstTeam:0,reserveGames:0,viewerAppearances:0,goals:0};
for(const size of [0,1,11,12,13,22,37,120,650]){
 const s=S.newCampaign(start);
 for(let i=0;i<size;i++)S.chat(s,{id:"s"+i,userId:"u"+i,name:"U"+i,text:"!signer"},start);
 const queue=s.squad.slice(),rounds=size<=37?16:Math.ceil(size/12)+1;
 S.control(s,"selection-mode",{value:"rotate"},start);
 for(let n=1;n<=rounds;n++){
  const now=start+n*3600000,projected=S.nextLineup(s).map(p=>p.id);
  S.control(s,"next",{},now);assert.deepEqual(s.xi,projected);
  S.update(s,now+215000);assert.equal(s.phase,"slutt");assert.deepEqual(s.squad,queue);
  const official=new Set(s.lastReport.players.filter(p=>p.minutes>0&&p.club===0&&p.id.startsWith("tw:")).map(p=>p.id)),seen=new Set();
  const expected=size-official.size,r=s.reserveRound;assert.equal(r?.participants||0,expected);counts.firstTeam+=official.size;
  for(const [j,g] of (r?.fixtures||[]).entries()){
   assert.equal(g.teams[0].length,5);assert.equal(g.teams[1].length,5);
   assert.deepEqual(g.score,[0,1].map(side=>g.events.filter(e=>e[1]===side&&e[2]==="goal").length));
   assert.deepEqual(g.shots,[0,1].map(side=>g.events.filter(e=>e[1]===side).length));
   for(const [side,t] of g.teams.entries())for(const [slot,[id,,,isAcademy]] of t.entries()){
    if(isAcademy)continue;
    assert(!official.has(id)&&!seen.has(id));seen.add(id);
    const last=s.people[id].reserve.last;
    assert.equal(last.match,j);assert.equal(last.round,n);assert.equal(last.gf,g.score[side]);assert.equal(last.keeper,slot===0);
    assert.equal(last.goals,g.events.filter(e=>e[1]===side&&e[2]==="goal"&&e[3]===slot).length);
    assert.equal(last.assists,g.events.filter(e=>e[1]===side&&e[2]==="goal"&&e[4]===slot).length);
   }
   counts.reserveGames++;counts.goals+=g.score[0]+g.score[1];
  }
  assert.equal(seen.size,expected);counts.viewerAppearances+=seen.size;counts.rounds++;
  if(n===Math.ceil(size/12)&&size)assert(Object.values(s.people).every(p=>p.minutes>0));
  if(n===1){const bytes=S.encodeState(s);S.control(s,"finish",{},now+216000);assert.equal(S.encodeState(s),bytes);assert.deepEqual(S.decodeState(bytes).reserveRound,r)}
  if(r){const card=S.reserveRoom(s,0);assert(card.leaders.length<=6);assert.equal(card.count,Math.ceil(expected/10))}
 }
 S.control(s,"selection-mode",{value:"queue"},start+1000*3600000);
 assert.deepEqual(S.selectionOrder(s).slice(0,11),queue.slice(0,11));
}
console.log(JSON.stringify(counts));
