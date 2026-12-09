"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {loadRenderer}=require("./render.cjs"),root=path.resolve(__dirname,"../Stukerrt-FC");
const prior=path.resolve(process.argv[2]||path.join(__dirname,"../reference/previous-release")),old=require(path.join(prior,"Stukerrt-FC/src/core.js"));
const {api,cv}=loadRenderer(root,1,360,270,1),S=api.core,start=1900000000000;
const saved=old.newCampaign(start);for(let n=0;n<14;n++)old.chat(saved,{id:"s"+n,userId:"u"+n,name:"Arkiv "+n,text:"!signer"},start);
let images=0,goals=0,archives=0;
function inspect(s){
 api.select(s);const frames=api.frames(),points=new Set([0,44.5,89.999,90.01,137,179.75]);
 const scored=frames.find(f=>f.type==="feiring");if(scored){points.add(scored.start+.16);goals++}
 const bytes=S.encodeState(s);
 for(const t of points)for(const mode of ["tv","tactics"]){const scene=api.draw(cv,t,mode);assert.equal(scene.positions.length,22);images++}
 assert.equal(S.encodeState(s),bytes,"rendering changed saved game");archives++;
}
for(let n=0;n<4;n++){
 const now=start+n*3600000;old.control(saved,"next",{},now);old.update(saved,now+49000);
 inspect(S.decodeState(old.encodeState(saved),now+49000));old.control(saved,"finish",{},now+215000);
}
// The oldest bundled campaign predates the open-play generator and uses the
// original minute-by-minute match. Its renderer still has to support a net.
if(typeof S.migrate==="function")inspect(S.migrate({id:46,minute:60,tactic:"Offensiv"},start));
assert(archives>=4&&images>45&&goals>0);
console.log(JSON.stringify({savedFixtures:archives,renderedFrames:images,scoringFixtures:goals,storedDataUnchanged:true}));
