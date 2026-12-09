"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto"),{loadRenderer}=require("./render.cjs");
const {api,cv}=loadRenderer(path.resolve(__dirname,"../Stukerrt-FC"),1,480,360,1.5);
const S=api.core,results=[],visits=[];
const round=Array.from({length:22},(_,i)=>i+1).find(n=>S.secondClubHosts(n));
for(let cycle=0;cycle<2;cycle++)for(let club=0;club<S.clubs.length;club++){
 const s=S.newRehearsal(0);s.opp=club||1;s.id=club+1;s.groundRound=club?round:1;
 api.select(s);const frames=api.frames(),pick=frames.find(f=>f.mode==="shot"&&f.to[0]>50)||frames.find(f=>f.mode==="shot");
 const t=pick.end-.05,begin=performance.now();api.draw(cv,t,"tv");const first=performance.now()-begin;
 const warm=performance.now();api.draw(cv,t,"tv");const cached=performance.now()-warm;
 const hash=createHash("sha256").update(cv.toBuffer("image/png")).digest("hex");
 if(!cycle)visits.push(hash);else assert.equal(hash,visits[club],"unchanged ground after a return visit");
 results.push({venue:club,first:+first.toFixed(2),cached:+cached.toFixed(2)});
}
assert.equal(new Set(visits).size,S.clubs.length);
const order=k=>results.map(n=>n[k]).sort((a,b)=>a-b),a=order("first"),b=order("cached");
console.log(JSON.stringify({venues:visits.length,renders:results.length,restoredViews:visits.length,firstPassMedianMs:a[12],cachedMedianMs:b[12],firstPassMaxMs:a.at(-1),cachedMaxMs:b.at(-1)}));
