const core=require("../Stukerrt-FC/src/core.js"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const movementVersion=core.newRehearsal(0).movementVersion;
const base=core.newRehearsal(0).xiCards,rounds=Number(process.argv[2]||1200);
const boost=(slots,attrs,plus)=>{const copy=core.clone(base);for(const n of slots)for(const attr of attrs||Object.keys(copy[n].attrs))copy[n].attrs[attr]=Math.min(99,copy[n].attrs[attr]+plus);return copy};
const teams={base,forward:boost([9],["Skudd","Fart"],15),keeper:boost([0],["Grep","Plassering","Rekkevidde","Refleks"],15),midfield:boost([5,6,7],["Pasning","Forsvar","Dribling"],15),strong:boost([0,1,2,3,4,5,6,7,8,9,10],null,18)};
const scores={};
for(const [k,team] of Object.entries(teams)){
 const row={n:0,goals:0,conceded:0,won:0,drawn:0,shots:0,strikerGoals:0,saves:0,parries:0,shotsAgainst:0};
 for(let i=1;i<=rounds;i++){
  const opp=i%11+1,game={fixture:i,opp,home:team,away:core.rivalSquad(opp,50),tactic:core.tactics[i%3],corner:core.corners[i%3],movementVersion,balanceVersion:1},events=core.matchday.opportunities(game,core);
  let home=0,away=0;for(const [minute,visiting,outcome,pattern,j,info] of events){assert(minute>0&&minute<90);if(visiting){row.shotsAgainst++;if(outcome==="goal")away++;if(outcome==="save"){row.saves++;if(info.parry)row.parries++}}else{row.shots++;if(outcome==="goal"){home++;row.strikerGoals+=j===9}}}
  row.goals+=home;row.conceded+=away;row.won+=home>away;row.drawn+=home===away;row.n++;
 }
 scores[k]=row;
}
assert(scores.forward.strikerGoals>scores.base.strikerGoals);
assert(scores.keeper.conceded<scores.base.conceded);assert(scores.keeper.parries/scores.keeper.saves<scores.base.parries/scores.base.saves);
assert(scores.midfield.shots>scores.base.shots);assert(scores.strong.won>scores.base.won);assert(scores.strong.won<rounds*.90);
console.log(JSON.stringify(scores));fs.writeFileSync(path.join(__dirname,"ratings.json"),JSON.stringify(scores,null,2));
