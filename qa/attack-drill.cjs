"use strict";
const S=require("../Stukerrt-FC/src/core.js"),D=require("../Stukerrt-FC/src/attack-drill.js"),assert=require("node:assert/strict");
const home=S.lineup(S.newRehearsal(1)),away=S.rivalSquad(4),teams={attack:home.slice(8),defence:away.slice(2,4),keeper:away[0]};
const total=Number(process.argv[2]||1200),counts={},goals={short:0,long:0},passed={tries:0,made:0};
function auto(s,style){
 D.start(s);
 let target=1;
 for(let i=0;i<1800&&s.phase==="play";i++){
  if(i%30===0&&!s.flight){
   const p=s.attack[s.owner],def=s.defence.reduce((n,d)=>Math.min(n,Math.hypot(d.x-p.x,d.y-p.y)),Infinity);
   if(style==="long"||p.x>40||s.time>17){D.shoot(s,25+(p.y<25?2.8:-2.8))}
   else if(def<4.2||i===120){
    const to=s.attack.map((r,j)=>({j,value:j===s.owner?-Infinity:r.x+.35*Math.min(...s.defence.map(d=>Math.hypot(d.x-r.x,d.y-r.y)))})).sort((a,b)=>b.value-a.value)[0];
    D.pass(s,to.j);target=(target+1)%3;
   }else D.movement(s,53,25+[-6,0,6][target]);
  }
  D.tick(s);for(const p of [...s.attack,...s.defence,s.keeper,s.ball])assert(Number.isFinite(p.x)&&Number.isFinite(p.y));
 }
 assert.equal(s.phase,"done");assert(s.passes<=s.attempted);assert(s.time<=26);
 return s;
}
for(let i=0;i<total;i++){
 const style=i%2?"short":"long",g=auto(D.create(teams,i*397,i%5),style);
 counts[g.result]=(counts[g.result]||0)+1;goals[style]+=Number(g.result==="goal");
 passed.tries+=g.attempted;passed.made+=g.passes;
 if(i%23===0){const other=auto(D.create(teams,i*397,i%5),style);assert.deepEqual(other,g)}
}
const test=D.create(teams,12);assert.equal(D.pass(test,1),false);D.start(test);
const ori=JSON.stringify(test);
assert(!D.pass(test,test.owner));assert(!D.pass(test,9));assert.equal(JSON.stringify(test),ori);
for(let i=0;i<2000&&test.phase==="play";i++)D.tick(test);
assert(["time","tackle"].includes(test.result));
assert(passed.made>total*.1);assert(goals.short>goals.long);assert((counts.intercept||0)+(counts.block||0)>0);
console.log(JSON.stringify({total,counts,goals,passed}));
