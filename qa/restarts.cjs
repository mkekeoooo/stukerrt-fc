const core=require("../Stukerrt-FC/src/core.js"),totals={};let passWins=0;
const metres=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68),N=Number(process.argv[2]||500);
for(let f=1;f<=N;f++){
 const opp=f%11+1,g={fixture:f,opp,home:core.newRehearsal(0).xiCards,away:core.rivalSquad(opp),tactic:core.tactics[f%3],corner:core.corners[f%3],movementVersion:4,balanceVersion:1},fs=core.openPlay({...g,events:core.matchday.opportunities(g,core)},core);
 for(const [i,a] of fs.entries()){
  if(!a.restart||!i)continue;
  const last=fs[i-1],s=totals[a.type]??={rows:0,cuts:[],takers:[],reasons:{},edge:[]};
  const travel=metres(last.to,a.from),taker=metres(last.next[a.id],a.positions[a.id]);
  s.rows++;s.cuts.push(travel);s.takers.push(taker);s.reasons[last.type]=(s.reasons[last.type]||0)+1;
  if(a.type==="corner"&&travel>60&&s.edge.length<2)s.edge.push({f,i,prior:last.type,from:last.to,to:a.from});
 }
}
for(const [k,s] of Object.entries(totals)){function pct(values){values.sort((a,b)=>a-b);return [.5,.9,.99].map(q=>+values[Math.floor(q*values.length)].toFixed(2))}console.log(k,JSON.stringify({n:s.rows,cutM:pct(s.cuts),takerM:pct(s.takers),prior:s.reasons,examples:s.edge}))}
