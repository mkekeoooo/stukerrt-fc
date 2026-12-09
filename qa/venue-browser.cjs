"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{chromium}=require("playwright");
const root=path.resolve(__dirname,".."),marker="\n})();</script>";
const inspect=`
window.testVenuePaint=()=>{
 const cv=document.getElementById("match-canvas"),before=state,results=[];
 const awayRound=Array.from({length:22},(_,i)=>i+1).find(n=>SFC.secondClubHosts(n));
 try{
  for(let n=0;n<12;n++){
   state=SFC.newRehearsal();state.id=n+1;state.opp=n||1;state.groundRound=n?awayRound:1;
   const f=model().find(f=>f.mode==="shot"),t=f.end+.1;
   const start=performance.now();drawBoard(cv,t,{mode:"tv"});cv.getContext("2d").getImageData(0,0,1,1);
   const elapsed=performance.now()-start,again=performance.now();drawBoard(cv,t,{mode:"tv"});cv.getContext("2d").getImageData(0,0,1,1);
   results.push([n,+(elapsed).toFixed(2),+(performance.now()-again).toFixed(2)]);
  }
 }finally{state=before}
 return results;
};
window.testUpcomingGrounds=async()=>{
 const cv=document.getElementById("match-canvas"),before=state,ready=[];
 try{
  state=SFC.newRehearsal();
  for(let n=0;n<22;n++){
   SFC.control(state,"finish",{},Date.now());
   const venue=SFC.secondClubHosts(SFC.roundCount(state)+1)?SFC.nextOpponent(state.opp):0;
   warmNextGround();
   const start=performance.now();let staged;
   while(!(staged=[nextGroundArt,tvArt.get("tv")].find(x=>x?.groundClub===venue))&&performance.now()-start<5000)await new Promise(r=>setTimeout(r,20));
   if(!staged)throw Error("Missing prepared venue "+venue);
   SFC.control(state,"next",{},Date.now());const t=performance.now(),used=stadiumCanvas(cv,"tv");
   if(used!==staged||used.groundClub!==terraceClub())throw Error("Wrong stadium at kickoff");
   ready.push([venue,+(performance.now()-t).toFixed(3)]);
  }
 }finally{state=before}
 return ready;
};
`;
async function main(){
 const html=fs.readFileSync(path.resolve(process.argv[2]||path.join(root,"Stukerrt-FC-preview.html")),"utf8");assert(html.includes(marker));
 const browser=await chromium.launch({channel:"chrome",headless:true});try{
  const page=await browser.newPage({viewport:{width:1080,height:840},deviceScaleFactor:1.5}),errors=[];
  page.on("pageerror",e=>errors.push(String(e)));await page.route("https://sfc.test/**",r=>r.fulfill({contentType:"text/html; charset=utf-8",body:html.replace(marker,()=>inspect+marker)}));
  await page.goto("https://sfc.test/studio");const rows=await page.evaluate(()=>window.testVenuePaint());
  assert.equal(rows.length,12);assert.deepEqual(errors,[]);const q=(i,n)=>rows.map(r=>r[i]).sort((a,b)=>a-b)[n];
  const ready=await page.evaluate(()=>window.testUpcomingGrounds());assert.equal(ready.length,22);assert.equal(new Set(ready.map(r=>r[0])).size,12);
  console.log(JSON.stringify({version:browser.version(),venues:12,coldMedianMs:q(1,6),coldMaxMs:q(1,11),warmMedianMs:q(2,6),warmMaxMs:q(2,11),rows,preparedKickoffs:ready.length,maxPreparedLookupMs:Math.max(...ready.map(r=>r[1]))}));
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
