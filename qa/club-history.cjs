"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const start=1900000000000,s=S.newCampaign(start);
let standings=0,future=0,snapshots=0;
const nextViews=new Map();
for(let n=0;n<34;n++){
 const book=S.seasonBook(s),when=start+n*3600000;
 for(let c=0;c<12;c++){
  const d=S.clubDossier(s,c);
  assert.equal(d.club,c);assert.equal(d.standing.id,c);assert.equal(d.season,book.number);
  assert.equal(d.form.length,Math.min(n,5));assert.equal(d.future.length,3);
  const first=d.future[0];assert(first.other!==c);assert.equal(first.round,n+1);
  const other=S.clubDossier(s,first.other).future[0];assert.equal(other.other,c);assert.notEqual(first.away,other.away);assert.equal(first.ground,other.ground);
  if(n%11===0&&n>0)assert.equal(S.clubDossier(s,0).titles.length,book.champions.filter(p=>p.club===0).length);
  nextViews.set(c,d.future);standings++;future+=3;
 }
 S.control(s,"next",{},when);
 for(let c=0;c<12;c++){
  const d=S.clubDossier(s,c);assert(d.future[0].live);assert.equal(d.future[0].other,nextViews.get(c)[0].other);
 }
 S.control(s,"finish",{},when+215000);
 for(let c=0;c<12;c++){
  const d=S.clubDossier(s,c),last=d.form.at(-1),first=nextViews.get(c)[0];
  assert.equal(first.other,last.other);assert.equal(first.away,last.away);
  assert.equal(d.meetings.w+d.meetings.d+d.meetings.l,d.meetings.last.length<3?d.meetings.last.length:s.records.filter(r=>r.opp===(c||d.meetings.opponent)).length);
 }
 const last=s.records.at(-1);for(const [k,rows] of Object.entries(last.leaders)){assert(rows.length<=5);assert.deepEqual(rows,S.seasonLeaders(s,k,5));snapshots++}
 if(n===10)assert(Object.keys(last.honours).length===4);
}
console.log(JSON.stringify({rounds:s.records.length,clubTables:standings,futureFixtures:future,leaderboards:snapshots}));
