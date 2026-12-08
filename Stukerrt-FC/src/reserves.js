"use strict";
const SFCReserves=(()=>{
 const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 function weighted(items,weight,roll){
  const weights=items.map(weight);let sum=roll*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<items.length;i++){sum-=weights[i];if(sum<=0)return items[i]}
  return items.at(-1);
 }
 function splitTeams(pool,tools){
  const keeper=p=>p.attrs.Refleks*.55+p.attrs.Grep*.45+(p.role==="Keeper"?20:0);
  const ranked=pool.slice().sort((a,b)=>keeper(b)-keeper(a)||a.id.localeCompare(b.id));
  const squads=[[ranked.shift()],[ranked.shift()]],strength=squads.map(team=>keeper(team[0]));
  ranked.sort((a,b)=>tools.rating(b)-tools.rating(a)||a.id.localeCompare(b.id));
  for(const p of ranked){
   const side=squads[0].length>=5?1:squads[1].length>=5?0:strength[0]<=strength[1]?0:1;
   squads[side].push(p);strength[side]+=tools.rating(p);
  }
  return squads;
 }
 function play(pool,random,tools){
  const teams=splitTeams(pool,tools),score=[0,0],shots=[0,0],events=[],stats=teams.map(t=>t.map(()=>({goals:0,assists:0,saves:0})));
  const field=[1,2,3,4],quality=teams.map(t=>field.reduce((sum,i)=>sum+t[i].attrs.Pasning*.5+t[i].attrs.Dribling*.3+t[i].attrs.Forsvar*.2,0)/4);
  const share=cap(.5+(quality[0]-quality[1])*.007,.29,.71);
  for(let minute=1;minute<=20;minute++){
   if(random()>.48)continue;
   const side=Number(random()>share),team=teams[side],rival=teams[1-side],shooter=weighted(field,i=>team[i].attrs.Skudd*(team[i].role==="Spiss"?1.5:1),random());
   const passer=weighted(field.filter(i=>i!==shooter),i=>team[i].attrs.Pasning,random());
   const c=team[shooter].attrs,k=rival[0].attrs,marker=rival[1+Math.floor(random()*4)].attrs;
   const finish=cap(.33+(c.Skudd*.72+c.Dribling*.28-k.Refleks*.40-k.Grep*.26-marker.Forsvar*.34)*.007+(team[passer].attrs.Pasning-62)*.002,.11,.62);
   const outcome=random()<finish?"goal":random()<.58?"save":"wide";
   const assist=outcome==="goal"&&random()<.81?passer:null;
   shots[side]++;if(outcome==="goal"){score[side]++;stats[side][shooter].goals++;if(assist!==null)stats[side][assist].assists++}
   if(outcome==="save")stats[1-side][0].saves++;
   events.push([minute,side,outcome,shooter,assist]);
  }
  return {teams,score,shots,events,stats};
 }
 function credit(p,round,match,side,slot,game){
  const q=p.reserve||{games:0,goals:0,assists:0,saves:0};
  if(q.last?.round===round)return;
  const season=Math.ceil(round/11);
  if(q.season?.number!==season)q.season={number:season,games:0,points:0,goals:0,assists:0,saves:0};
  const row=game.stats[side][slot],gf=game.score[side],ga=game.score[1-side];
  q.games++;q.season.games++;q.season.points+=gf===ga?1:gf>ga?3:0;
  for(const k of ["goals","assists","saves"]){q[k]+=row[k];q.season[k]+=row[k]}
  q.last={round,match,side,gf,ga,...row,keeper:slot===0};p.reserve=q;
 }
 function round(players,academy,number,tools){
  if(!players.length)return null;
  const random=tools.rng(tools.hash("reserve/"+number)),shuffled=players.slice();
  for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}
  const count=Math.ceil(shuffled.length/10),groups=Array.from({length:count},()=>[]);
  shuffled.forEach((p,i)=>groups[i%count].push(p));
  const fixtures=groups.map((pool,i)=>{
   let fill=0;while(pool.length<10){pool.push(academy[fill++])}
   const game=play(pool,random,tools);
   const teams=game.teams.map((team,side)=>team.map((p,slot)=>{
    if(!p.academy)credit(p,number,i,side,slot,game);
    return [p.id,p.num,p.name,Number(!!p.academy)];
   }));
   return {teams,score:game.score,shots:game.shots,events:game.events};
  });
  return {round:number,participants:players.length,fixtures};
 }
 return {round};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=SFCReserves;
