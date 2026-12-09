"use strict";
const S=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict");
const rounds=Number(process.argv[2]||1200),counts={duels:0,won:0,regains:0,thirds:0,goals:0,entries:0};
const base=S.newRehearsal(0),roles=new Set();let seconds=0;
for(let id=1;id<=rounds;id++){
 const config={...S.fixtureConfig(base),fixture:id,opp:id%11+1,away:S.rivalSquad(id%11+1,id%18),formation:Object.keys(S.matchday.formations)[id%4]};
 const events=S.matchday.opportunities(config,S),frames=S.openPlay({...config,events},S),r=S.matchReport.build(config,events,90,frames);
 for(const p of config.home.concat(config.away))roles.add(S.matchday.playerStyle(p).key);
 for(const [side,t] of r.tracking.teams.entries()){
  counts.duels+=t.takeOns;counts.won+=t.takeOnsWon;counts.regains+=t.regains;counts.thirds+=t.thirdRuns;counts.entries+=t.entries;
  assert(t.takeOnsWon<=t.takeOns);
  const sum=t.channels.reduce((a,b)=>a+b,0);assert(Math.abs(t.finalThird-sum)<.00001);
  assert(Math.abs(t.finalThird-r.tracking.windows.reduce((v,w)=>v+w[side],0))<.00001);
  assert(t.finalThird<=r.totals[side].seconds+.0001);
  assert(t.links.every(link=>r.players.some(p=>p.id===link.from)&&r.players.some(p=>p.id===link.to)));
  seconds+=t.finalThird;
 }
 for(const t of r.tracking.touches)assert(t.count>0&&t.x>=-.2&&t.x<=100.8&&t.y>=-.2&&t.y<=100.5);
 const first=S.matchReport.build(config,events,45,frames);assert(first.tracking.windows.slice(9).every(w=>!w[0]&&!w[1]));
 assert(first.chances.every(c=>c.minute<=45));
 counts.goals+=r.score[0]+r.score[1];
}
assert(counts.duels>0&&counts.regains>0&&counts.thirds>0);assert(counts.won>0&&counts.won<counts.duels);
console.log(JSON.stringify({rounds,counts,profiles:[...roles],finalThirdSeconds:Math.round(seconds)}));
