const core=require("../Stukerrt-FC/src/core.js"),path=require("node:path"),start=core.newRehearsal(0),N=Number(process.argv[2]||300),play=process.argv[3]?require(path.resolve(process.argv[3])):core.openPlay;
const movementVersion=core.newRehearsal(0).movementVersion;
let changes=0,sharp=0,players=0,overlaps=0,physical=0,marked=0;const accel=[];
for(let n=1;n<=N;n++){
 const opp=1+n%11,g={fixture:n,opp,home:start.xiCards,away:core.rivalSquad(opp),tactic:core.tactics[n%3],corner:core.corners[n%3],movementVersion,balanceVersion:1},fs=play({...g,events:core.matchday.opportunities(g,core)},core);
 for(let i=1;i<fs.length;i++){
  const p=fs[i-1],f=fs[i],t=f.end-f.start,last=p.end-p.start;
  if(f.restart||p.restart||f.half!==p.half||t<.45||last<.45)continue;
  if(f.mode==="pass"&&f.id%11){const team=Number(f.id>=11),r=f.next[f.id],d=Math.min(...f.next.slice((1-team)*11,(2-team)*11).map(o=>Math.hypot((o[0]-r[0])*1.05,(o[1]-r[1])*.68)));physical++;if(d<2.1)marked++}
  for(let id=0;id<22;id++){
   if(id===f.id||id===p.id||id===f.previousOwner||id===p.previousOwner)continue;
   const dist=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
   players++;if(f.next.some((v,idx)=>idx!==id&&Math.floor(idx/11)===Math.floor(id/11)&&dist(v,f.next[id])<.9))overlaps++;
   const vector=(a,b,d)=>[(b[0]-a[0])*1.05/d,(b[1]-a[1])*.68/d];
   const u=vector(p.positions[id],p.next[id],last),v=vector(f.positions[id],f.next[id],t);
   if(Math.min(Math.hypot(...u),Math.hypot(...v))<1)continue;
   changes++;if(u[0]*v[0]+u[1]*v[1]<0)sharp++;
   accel.push(Math.hypot(v[0]-u[0],v[1]-u[1])/(.5*(last+t)));
  }
 }
}
accel.sort((a,b)=>a-b);console.log(JSON.stringify({N,sharpDirectionPct:+(100*sharp/changes).toFixed(2),overlapPct:+(100*overlaps/players).toFixed(2),markedPct:+(100*marked/physical).toFixed(2),accel95:+accel[Math.floor(.95*accel.length)].toFixed(2),samples:players}));
