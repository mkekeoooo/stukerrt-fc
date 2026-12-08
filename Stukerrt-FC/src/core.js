const SFC = (function createCore(){
"use strict";
const matchday=typeof SFCMatchday!=="undefined"?SFCMatchday:require("./matchday.js");
const reserveLeague=typeof SFCReserves!=="undefined"?SFCReserves:require("./reserves.js");
const openPlay=typeof SFCOpenPlay!=="undefined"?SFCOpenPlay:require("./openplay.js");
const matchReport=typeof SFCReport!=="undefined"?SFCReport:require("./report.js");
const clubs=[["Stukerrt FC","SFC",23,9,13],["NAV Athletic","NAV",22,11,12],["Vestfossen United","VFU",21,8,16],["Atletico Kongsberg","ATK",17,13,15],["Bayern Mjøndalen","BAY",18,10,17],["Deportivo Kiwi","DKI",18,9,18],["Real Drammen","RDR",16,13,16],["Grandiosa FK","GFK",18,6,21],["FC Døgnrytme","FCD",15,13,17],["Borussia Brunost","BBR",15,8,22],["Inter Hokksund","IHK",13,14,18],["Lurker City","LUR",11,12,22]];
const roster=[["Sander",1,"Keeper",74],["Mats",2,"Back",69],["Hedda",4,"Stopper",75],["Lars",5,"Stopper",72],["Iben",3,"Back",71],["Even",6,"Midtbane",73],["Ada",8,"Midtbane",77],["Noah",10,"Midtbane",78],["Maja",24,"Kant",67],["Emil",9,"Spiss",76],["Oda",11,"Kant",72],["Aksel",12,"Keeper",68],["Leah",14,"Midtbane",71],["Trym",18,"Spiss",70],["Sofie",19,"Stopper",69],["Oliver",22,"Back",70]];
const roles=["Kant","Spiss","Midtbane","Stopper","Back","Keeper"],tactics=["Offensiv","Balansert","Defensiv"],corners=["Kort corner","Bakre stolpe","Første stolpe"];
const fieldKeys=["Fart","Skudd","Pasning","Dribling","Forsvar","Fysikk"],gkKeys=["Rekkevidde","Grep","Utspark","Refleks","Fart","Plassering"];
const abbr={Fart:"FAR",Skudd:"SKU",Pasning:"PAS",Dribling:"DRI",Forsvar:"FOR",Fysikk:"FYS",Rekkevidde:"REK",Grep:"GRP",Utspark:"UTS",Refleks:"REF",Plassering:"POS"};
const posShort={Keeper:"KEE",Stopper:"MS",Back:"BK",Midtbane:"SM",Kant:"KA",Spiss:"SP"};
const weights={Kant:[25,15,20,28,3,9],Spiss:[17,36,9,16,2,20],Midtbane:[9,10,33,20,17,11],Stopper:[10,2,12,5,43,28],Back:[23,3,17,9,32,16],Keeper:[22,19,10,27,3,19]};
const roomKey="stukerrt-preview-v1";
const bound=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,f=0)=>Number.isFinite(Number(v))?Number(v):f;
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let n=seed>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let a=Math.imul(n^(n>>>15),1|n);a^=a+Math.imul(a^(a>>>7),61|a);return ((a^(a>>>14))>>>0)/4294967296}}
const keys=role=>role==="Keeper"?gkKeys:fieldKeys;
function rating(p,role=p.role){return Math.round(keys(role).reduce((s,k,i)=>s+p.attrs[k]*weights[role][i]/100,0))}
function tier(ovr){return ovr>=85?["elite","Elite"]:ovr>=75?["gold","Gull"]:ovr>=65?["silver","Sølv"]:["bronze","Bronse"]}
function makePlayer(id,name,num,role,target=60){
 const random=rng(hash("sfc-card:"+id)),attrs={};
 for(const k of new Set([...fieldKeys,...gkKeys]))attrs[k]=Math.round(target-9+random()*11);
 keys(role).forEach((k,i)=>{attrs[k]=Math.round(bound(target+(weights[role][i]-16.66)*.37+(random()-.5)*16,29,95))});
 const p={id,name,num,role,attrs,level:1,xp:0,log:[],minutes:0,waiting:0};
 for(let i=0;i<36&&rating(p)!==target;i++){const d=Math.sign(target-rating(p));for(const k of keys(role))attrs[k]=bound(attrs[k]+d,20,99)}
 return p;
}
const regulars=roster.map(([n,num,role,overall])=>makePlayer("fc-"+num,n,num,role,overall));
// A vacant position is filled by an academy player. Signing a new viewer should be a competitive choice.
const academy=roster.map(([name,num,role])=>{
 const id="fc-"+num,p=makePlayer(id,name,num,role,57+hash(id+"|akademi")%4);p.academy=true;return p;
});
const threshold=level=>Math.min(100,30+10*level);
const roleGoals={
 Keeper:{stat:"saves",target:6,label:"Redninger"},Stopper:{stat:"interceptions",target:5,label:"Ballbrudd"},
 Back:{stat:"passes",target:10,label:"Fullførte pasninger"},Midtbane:{stat:"passes",target:15,label:"Fullførte pasninger"},
 Kant:{stat:"keyPasses",target:4,label:"Sjanser skapt"},Spiss:{stat:"onTarget",target:4,label:"Skudd på mål"}
};
function seasonObjectives(p,number){
 const current=p.objectives?.season===number?p.objectives:{season:number,role:p.role,selected:0,appearances:0,impact:0,awarded:0};
 const rule=roleGoals[current.role]||roleGoals.Midtbane;
 return {current,rule,targets:[
  {label:"Lagdager i troppen",value:current.selected,goal:3,xp:8,bit:1},
  {label:"Kamper med spilletid",value:current.appearances,goal:3,xp:12,bit:2},
  {label:rule.label,value:current.impact,goal:rule.target,xp:15,bit:4}
 ]};
}
function matchReward(p,round,line){
 const season=Math.ceil(round/11),{current,rule}=seasonObjectives(p,season);
 if(current.round===round)return 0;
 p.objectives=current;current.round=round;current.selected++;
 if(line?.minutes>0){current.appearances++;current.impact+=line[rule.stat]||0}
 let bonus=0;const completed=[];
 for(const t of seasonObjectives(p,season).targets){
  if(current.awarded&t.bit||t.value<t.goal)continue;
  current.awarded|=t.bit;bonus+=t.xp;completed.push(t.label);
 }
 p.lastReward={round,base:15,bonus,minutes:line?.minutes||0,completed};
 return 15+bonus;
}
function award(p,points){
 p.xp+=points;const results=[];
 while(p.xp>=threshold(p.level)){
  const old=rating(p);p.xp-=threshold(p.level);p.level++;
  const random=rng(hash(p.id+"|nivå|"+p.level)), gains={},ks=keys(p.role),slotWeights=weights[p.role];
  // Every player gets the same budget. Position and personal aptitude weight the draw.
  for(let n=0;n<3;n++){
   let slots=ks.filter(k=>p.attrs[k]<99&&!(n===1&&gains[k]));if(!slots.length)slots=ks.filter(k=>p.attrs[k]<99);
   if(!slots.length)break;
   const rates=slots.map(k=>(9+slotWeights[ks.indexOf(k)])*(.7+(hash(p.id+"|"+k)%100)/100)*(.55+(99-p.attrs[k])/60));
   let ticket=random()*rates.reduce((a,b)=>a+b,0);let chosen=slots.at(-1);
   for(let i=0;i<slots.length;i++){ticket-=rates[i];if(ticket<=0){chosen=slots[i];break}}
   if(n===0&&slots.includes(p.training))chosen=p.training;
   p.attrs[chosen]++;gains[chosen]=(gains[chosen]||0)+1;
  }
  const roll={level:p.level,before:old,after:rating(p),role:p.role,gains,...(p.training?{training:p.training}:{})};
  p.log.unshift(roll);results.push(roll);if(p.log.length>30)p.log.length=30;
 }
 return results;
}
function migrate(old,now=Date.now()){
 if(old?.version===3){
  delete old.replay;
  ensureSquad(old);upgradeClock(old,now);return old;
 }
 const state={version:3,id:46,opp:4,minute:60,home:0,away:3,phase:"spill",paused:false,stamp:now,offset:0,next:now+54*60000,poll:0,
 tactic:"Offensiv",votes:{},corner:"Kort corner",records:[],people:{},xi:regulars.slice(0,11).map(p=>p.id),ready:[],nextNumber:27,events:[],recent:[],overlay:"Kamp",pop:null,queue:[],seen:{},popAt:{},captionSeq:0};
 if(old&&typeof old==="object"){
  for(const key of ["id","opp","minute","home","away","phase","paused","stamp","next","poll","tactic","corner","records"])if(old[key]!==undefined)state[key]=old[key];
  if(old.player?.name){const q=old.player,role=roles.includes(q.role)?q.role:"Kant",id="legacy-"+hash(q.name).toString(36);
   const p=makePlayer(id,q.name,27,role);p.level=Math.max(1,finite(q.level,1));p.xp=bound(finite(q.xp),0,threshold(p.level)-1);
   const map={Fart:"Fart",Innlegg:"Pasning",Pasning:"Pasning",Avslutning:"Skudd",Løp:"Fart",Blikk:"Pasning",Press:"Forsvar",Markering:"Forsvar",Brudd:"Forsvar",Takling:"Forsvar",Reaksjon:"Refleks",Feltarbeid:"Grep",Distribusjon:"Utspark"};
   for(const [k,v] of Object.entries(q.stats||{})){const attr=map[k];if(attr&&Number.isFinite(v))p.attrs[attr]=bound(Math.max(p.attrs[attr],v),1,99)}
   p.legacyMoments=q.moments||[];state.people[id]=p;state.nextNumber=28;if(old.ready)state.ready.push(id);if(old.picked){const slot=roster.findIndex(r=>r[2]===(old.playRole||role));if(slot>=0)state.xi[slot]=id}
  }
 }
 if(!state.events.length)state.events=(old?.events||[[60,"Maja bryter pasningen","Høyt press gir Stukerrt ballen på siste tredel."],[54,"Bayern øker til 0–3","Innlegg til bakerste stolpe."],[45,"Chatten velger høyt press","Offensiv vant i pausen."],[31,"Gjestene dobler ledelsen","Scoring fra kort hold."],[12,"Gjestene tar ledelsen","Gjennomspill i midten."]]).map(e=>e.slice());
 state.xiCards=state.xi.map(id=>clone(player(state,id)));
 ensureSquad(state);upgradeClock(state,now);return state;
}
function newCampaign(now=Date.now()){
 const s=migrate(null,now);
 Object.assign(s,{id:0,opp:opponentOrder.at(-1),minute:0,home:0,away:0,phase:"førkamp",next:(Math.floor(now/3600000)+1)*3600000,events:[],baseline:"ny",overlay:"Auto",tactic:"Balansert"});
 s.xiCards=s.xi.map(id=>matchCard(player(s,id)));
 return s;
}
function clone(v){return JSON.parse(JSON.stringify(v))}
function matchCard(p){
 return {id:p.id,name:p.name,num:p.num,role:p.role,level:p.level,xp:p.xp,attrs:{...p.attrs},...(p.appearance?{appearance:{...p.appearance}}:{}),...(p.academy?{academy:true}:{})};
}
const looks={frisyre:["krøller","sideskill","kort","langt","lugg","barbert","fletter"],hår:["svart","brun","lysbrun","mørk","blond","kobber","sølv"],hud:["1","2","3","4","5","6"]};
function changeLook(p,words){
 if(!p)return "Skriv !signer for å få et spillerkort.";
 if(words.length===1&&words[0].toLowerCase()==="auto"){delete p.appearance;return "Spillerens opprinnelige utseende er valgt."}
 if(words.length===3){
  const [cut,color,tone]=words.map(w=>w.toLocaleLowerCase("nb-NO")),style={frisyre:looks.frisyre.indexOf(cut),hår:looks.hår.indexOf(color),hud:looks.hud.indexOf(tone)};
  if(Object.values(style).every(n=>n>=0)){p.appearance=style;return "Valgt utseende. Kortet er klart. På banen vises valget fra neste uttak."}
 }
 const field=words[0]?.toLocaleLowerCase("nb-NO"),key=field==="har"?"hår":field;
 if(!Object.hasOwn(looks,key))return "Bruk !stil frisyre, !stil hår eller !stil hud for å se valgene.";
 const value=words[1]?.toLocaleLowerCase("nb-NO"),n=looks[key].indexOf(value);
 if(n<0||words.length!==2)return "Velg "+key+": "+looks[key].join(", ")+".";
 p.appearance={...p.appearance,[key]:n};
 return "Valgt "+key+": "+looks[key][n]+". Kortet er klart. På banen vises valget fra neste uttak.";
}
function encodeState(s){return JSON.stringify(s)}
function decodeState(bytes,now=Date.now()){
 const saved=JSON.parse(bytes);
 if(!saved||typeof saved!=="object"||Array.isArray(saved)||!("id" in saved||"player" in saved||"minute" in saved))
  throw Error("Ukjent kampformat.");
 if(saved.version>3){
  const error=Error("Denne lagringen krever en nyere versjon av Stukerrt FC.");
  error.code="SFC_FUTURE_VERSION";throw error;
 }
 if(saved.version===3&&(!Array.isArray(saved.xi)||saved.xi.length!==11||!Array.isArray(saved.records)||
   !saved.people||typeof saved.people!=="object"||Array.isArray(saved.people)||!["førkamp","spill","pause","slutt"].includes(saved.phase)))
  throw Error("Ufullstendig kampdata.");
 const game=migrate(saved,now);
 const whole=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const validCard=p=>p&&typeof p.id==="string"&&typeof p.name==="string"&&whole(p.num)&&roles.includes(p.role)&&p.attrs&&typeof p.attrs==="object";
 const validXI=cards=>cards==null||Array.isArray(cards)&&cards.length===11&&cards.every(validCard);
 if(!whole(game.id)||!whole(game.minute,90)||!whole(game.opp,clubs.length-1)||!whole(game.home)||!whole(game.away)||
    !["førkamp","spill","pause","slutt"].includes(game.phase)||!Number.isFinite(game.stamp)||!Number.isFinite(game.next)||
    !validXI(game.xiCards)||!validXI(game.firstHalfCards)||!Object.values(game.people).every(validCard)||
    !Array.isArray(game.queue)||!Array.isArray(game.events)||!game.votes||!game.seen)
  throw Error("Ufullstendig kampdata.");
 return game;
}
function newRehearsal(now=Date.now()){
 const s=newCampaign(now);
 next(s,now);
 return s;
}
function fallback(s){return s.matchEdition===2||s.baseline==="ny"&&s.phase==="førkamp"?academy:regulars}
function player(s,id){return s.people[id]||fallback(s).find(p=>p.id===id)}
function lookup(s,name){const target=String(name||"").replace(/^@/,"").toLocaleLowerCase("nb-NO");return [...Object.values(s.people),...fallback(s)].find(p=>p.name.toLocaleLowerCase("nb-NO")===target)}
function lineup(s){return s.xiCards||s.xi.map(id=>player(s,id))}

const opponentOrder=[4,1,7,9,3,11,2,6,10,5,8];
const grounds=["Stukerrt Stadion","Etat Arena","Fossparken","Sølvgruva","Nedre Eiker Stadion","Kiwibana","Elveparken","Fryseboksen","Midnattsbanen","Brunost Park","Eikerhallen","Skyggetribunen"];
function secondClubHosts(round,fixtureIndex=0){
 if(!Number.isInteger(round)||round<1)return false;
 const season=Math.floor((round-1)/11),week=(round-1)%11;
 return Boolean((season+(fixtureIndex===0?week:0))%2);
}
function groundInfo(s){
 const upcoming=s.phase==="førkamp",op=upcoming?nextOpponent(s.opp):s.opp;
 const active=upcoming||s.groundRound>0,round=upcoming?roundCount(s)+1:s.groundRound,away=active&&secondClubHosts(round);
 return {away:!!away,club:away?op:0,name:grounds[away?op:0],round};
}
function scoreLine(s,long=false){
 const ground=groundInfo(s),opp=s.phase==="førkamp"?nextOpponent(s.opp):s.opp,ids=ground.away?[opp,0]:[0,opp];
 const score=s.phase==="førkamp"?"mot":ground.away?s.away+"–"+s.home:s.home+"–"+s.away;
 return [clubs[ids[0]][long?0:1],score,clubs[ids[1]][long?0:1]].join(" ");
}
function roundStars(record){
 return (record?.eleven||[]).slice().sort((a,b)=>b.rating-a.rating||b.goals+b.assists-a.goals-a.assists||a.slot-b.slot);
}
function programme(s){
 if(s.programme&&!Array.isArray(s.records))return s.programme;
 const records=s.records||[],last=records.at(-1),next=nextOpponent(s.opp),round=roundCount(s)+1;
 const info={next,ground:grounds[secondClubHosts(round)?next:0],season:Math.ceil(round/11),week:(round-1)%11+1,items:[]};
 if(!last)return info;
 const book=seasonBook(s),table=competitionTable(book.rounds),stars=roundStars(last).slice(0,2);
 if(last.honours){
  const c=book.champions.at(-1);if(c)info.items.push({title:"Seriemester",lines:[[clubs[c.club][0],c.points+" poeng"]],detail:"Sesong "+c.number});
 }
 if(stars.length)info.items.push({title:"Rundens lag",lines:stars.map(p=>[p.name,p.rating.toLocaleString("nb-NO",{minimumFractionDigits:1})]),detail:"Runde "+book.week+" · Spillerbørs"});
 const results=(last.others||[]).slice().sort((a,b)=>(b[2]+b[3])-(a[2]+a[3])).slice(0,2);
 if(results.length)info.items.push({title:"Rundt på banene",lines:results.map(([a,b,h,v])=>secondClubHosts(last.groundRound,1)?[clubs[b][1]+" – "+clubs[a][1],v+"–"+h]:[clubs[a][1]+" – "+clubs[b][1],h+"–"+v]),detail:"Sluttresultater · Runde "+book.week});
 const ranking=table[0].id===0?table.slice(0,2):[table[0],table.find(p=>p.id===0)];
 info.items.push({title:"Ligatabellen",lines:ranking.map(r=>[(table.indexOf(r)+1)+". "+r.name,r.p+" p"]),detail:"Sesong "+book.number});
 return info;
}
function venueFixture(f,round,index){
 if(!secondClubHosts(round,index))return f;
 return {...f,a:f.b,b:f.a,score:[f.score[1],f.score[0]],shots:f.shots&&[f.shots[1],f.shots[0]],xg:f.xg&&[f.xg[1],f.xg[0]],goals:f.goals.map(g=>({...g,side:1-g.side}))};
}
const givenNames=["Tobias","Eirik","Selma","Markus","Alva","Brage","Håkon","Frida","Jonas","Vilde","Eskil","Tuva","Sivert","Live","Vetle","Astrid","Ask","Thea","Simen","Embla","Mikkel","Runa","Isak","Sigrid","Tord","Ingrid","Elias","Helle","Erlend","Ida","Sondre"];
const familyNames=["Bergli","Røstad","Vikane","Lundby","Hovden","Sæther","Grønvold","Moen","Hauger","Brekke","Holten","Løvik","Fossli","Sandvik","Borgen","Nesheim","Stensrud","Dalen","Sjøberg","Enger","Høiberg","Åsheim","Myhre"];
const rivalCache=new Map();
function rivalSquad(club,rounds=0,edition=2){
 const completed=bound(Math.floor(finite(rounds)),0,edition===2?200:144),key=edition+"/"+club+"/"+completed;
 if(rivalCache.has(key))return rivalCache.get(key);
 const team=roster.slice(0,11).map(([,number,role],slot)=>{
  const index=(club-1)*11+slot,identity=(index*173+31)%(givenNames.length*familyNames.length);
  const name=givenNames[identity%givenNames.length]+" "+familyNames[Math.floor(identity/givenNames.length)];
  const id="rival-"+club+"-"+number,seed=hash(id),base=56+(hash("base/"+club)%4)+(seed%7);
  const p=makePlayer(id,name,number,role,base),attributes=keys(role),random=rng(hash("training/"+id));
  p.away=true;p.baseRating=rating(p);p.trainingPoints=0;
  const prospect=slot===hash("prospect/"+club)%11;
  const potential=edition===2&&!prospect?5+seed%9:24;
  const interval=edition===2?7+seed%4:4+seed%3;
  const budget=Math.min(potential,Math.floor(completed/interval));
  for(let n=0;n<budget;n++){
   const eligible=attributes.filter(k=>p.attrs[k]<85);
   if(!eligible.length)break;
   const k=eligible[Math.floor(random()*eligible.length)];
   p.attrs[k]++;
   if(rating(p)>p.baseRating+4){p.attrs[k]--;continue}
   p.trainingPoints++;
  }
  p.level=1+Math.floor(p.trainingPoints/3);
  return p;
 });
 if(rivalCache.size>=132)rivalCache.clear();
 rivalCache.set(key,team);return team;
}
function fixtureChances(id,opp,tactic,players,showcase=id===46,firstHalf=null,rivals=null){
 if(rivals&&!showcase)return ratedChances(id,opp,tactic,players,rivals,firstHalf);
 if(showcase)return [
  [12,true,"goal","cross",9],[31,true,"goal","cross",9],[54,true,tactic==="Defensiv"?"block":"goal","cross",9],
  [67,false,"save","cross",9],[76,false,"goal","corner",9],[85,true,"save","breakaway",9]
 ];
 const r=rng(hash("fixture/"+id+"/"+opp)), attackers=[false,true,false,true,false,true,false,true];
 for(let i=attackers.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[attackers[i],attackers[j]]=[attackers[j],attackers[i]]}
 const starts=[6,16,27,37,51,61,72,82],oppStrength=66+(hash("club/"+opp)%12);
 return starts.map((base,i)=>{
  const minute=base+Math.floor(r()*6),away=attackers[i],draw=r(),pattern=draw<.18&&!away?"corner":draw<.45?"breakaway":"cross";
  const finisher=r(),slot=pattern==="corner"||finisher<.51?9:finisher<.72?10:finisher<.93?8:6;
  const team=minute<=45&&firstHalf?firstHalf:players,forward=team[slot].attrs,feeder=team[7].attrs,keeper=team[0].attrs,back=team[2].attrs;
  const quality=away?oppStrength-(keeper.Refleks*.40+keeper.Plassering*.33+back.Forsvar*.27):(forward.Skudd*.48+forward.Dribling*.14+forward.Fysikk*.12+feeder.Pasning*.26)-oppStrength;
  const tactical=minute>45?(tactic==="Offensiv"?(away?.035:.065):tactic==="Defensiv"?(away?-.085:-.045):0):0;
  const chance=bound(.34+quality*.009+tactical+(pattern==="breakaway"?.10:0),.09,.79);
  const ball=r(),result=ball<chance?"goal":(pattern==="cross"&&ball>.81?"block":"save");
  return [minute,away,result,pattern,slot];
 });
}
function ratedChances(id,opp,tactic,home,visitors,firstHalf){
 const random=rng(hash("rated/"+id+"/"+opp));
 function buildStrength(xi){
  const avg=(from,to,stat)=>xi.slice(from,to).reduce((sum,p)=>sum+p.attrs[stat],0)/(to-from);
  return .32*avg(1,11,"Pasning")+.18*avg(5,11,"Dribling")+.12*avg(1,11,"Fart")+
   .19*avg(1,8,"Forsvar")+.10*avg(1,11,"Fysikk")+.09*xi[0].attrs.Utspark;
 }
 const awayBuild=buildStrength(visitors),homeBuild=buildStrength(home),earlyBuild=firstHalf?buildStrength(firstHalf):homeBuild;
 return [6,16,27,37,51,61,72,82].map(base=>{
  const minute=base+Math.floor(random()*6),early=minute<=45,xi=early&&firstHalf?firstHalf:home;
  const share=bound(.5+((early?earlyBuild:homeBuild)-awayBuild)*.009,.25,.75);
  const away=random()>=share,attack=away?visitors:xi,defend=away?xi:visitors;
  const kind=random(),pattern=kind<.33?"breakaway":kind<.50&&!away?"corner":"cross";
  const slots=[9,8,10,6],runs=slots.map((slot,i)=>[.48,.21,.21,.10][i]*(attack[slot].attrs.Skudd+attack[slot].attrs.Fart)/120);
  let ticket=random()*runs.reduce((sum,n)=>sum+n,0),slot=slots.at(-1);
  for(let i=0;i<slots.length;i++){ticket-=runs[i];if(ticket<=0){slot=slots[i];break}}
  const f=attack[slot].attrs,mid=attack[7].attrs,wing=attack[slot===8?10:8].attrs;
  const back=defend[slot===8?3:2].attrs,full=defend[slot===8?4:1].attrs,g=defend[0].attrs;
  const open=pattern==="breakaway";
  const quality=open?.38*f.Skudd+.23*f.Fart+.20*f.Dribling+.19*mid.Pasning:
   .36*f.Skudd+.21*f.Fysikk+.22*wing.Pasning+.12*wing.Dribling+.09*mid.Pasning;
  const defence=open?.28*g.Refleks+.20*g.Plassering+.15*g.Fart+.10*g.Rekkevidde+.17*back.Forsvar+.10*back.Fart:
   .19*g.Rekkevidde+.16*g.Grep+.15*g.Refleks+.10*g.Plassering+.17*back.Forsvar+.11*back.Fysikk+.12*full.Forsvar;
  const tacticsBonus=early?0:tactic==="Offensiv"?(away?.035:.065):tactic==="Defensiv"?(away?-.085:-.045):0;
  const goal=bound(.32+(quality-defence)*.014+tacticsBonus+(open?.055:0),.07,.80);
  const roll=random(),result=roll<goal?"goal":pattern==="cross"&&roll>.82?"block":"save";
  return [minute,away,result,pattern,slot];
 });
}
const planCache=new WeakMap();
function fixturePlan(s){
 const xi=lineup(s),cached=planCache.get(s);
 if(cached&&cached.xi===xi&&cached.half===s.firstHalfCards&&cached.id===s.id&&cached.opp===s.opp&&cached.channel===s.channel&&cached.firstChannel===s.firstChannel&&cached.tactic===s.tactic&&cached.corner===s.corner&&cached.edition===s.matchEdition&&cached.balanceVersion===s.balanceVersion&&cached.movement===s.movementVersion&&cached.round===s.rivalRound&&cached.formation===s.formation&&cached.firstFormation===s.firstFormation&&cached.tacticalVersion===s.tacticalVersion&&cached.lawVersion===s.lawVersion&&cached.penaltyTaker===s.penaltyTaker)return cached.plan;
 const visitors=s.rivalRound==null?null:rivalSquad(s.opp,s.rivalRound,s.matchEdition===2?2:1);
 const plan=s.matchEdition===2?matchday.opportunities(fixtureConfig(s),{rng,hash}):
  fixtureChances(s.id,s.opp,s.tactic,xi,s.id===46&&s.baseline!=="ny",s.firstHalfCards,visitors);
 planCache.set(s,{channel:s.channel,firstChannel:s.firstChannel,xi,half:s.firstHalfCards,id:s.id,opp:s.opp,tactic:s.tactic,corner:s.corner,edition:s.matchEdition,balanceVersion:s.balanceVersion,movement:s.movementVersion,round:s.rivalRound,formation:s.formation,firstFormation:s.firstFormation,tacticalVersion:s.tacticalVersion,lawVersion:s.lawVersion,penaltyTaker:s.penaltyTaker,plan});return plan;
}
function fixtureConfig(s){
 return {fixture:s.id,channel:s.channel,firstChannel:s.firstChannel,venueSide:s.groundRound?Number(secondClubHosts(s.groundRound)):null,lawVersion:s.lawVersion,penaltyTaker:s.penaltyTaker,tacticalVersion:s.tacticalVersion,formation:s.formation,firstFormation:s.firstFormation,movementVersion:s.movementVersion,balanceVersion:s.balanceVersion,opp:s.opp,home:lineup(s),away:rivalSquad(s.opp,s.rivalRound),firstHalf:s.firstHalfCards,tactic:s.tactic,corner:s.corner};
}
function currentReport(s,frames=null){
 if(s.matchEdition!==2)return null;
 const config=fixtureConfig(s),events=fixturePlan(s);
 return matchReport.build(config,events,s.minute,frames);
}
function pairings(opp){
 const r=opponentOrder.indexOf(opp);
 return [[0,opp],...Array.from({length:5},(_,i)=>[opponentOrder[(r+i+1)%11],opponentOrder[(r-i-1+11)%11]])];
}
let rivalWeekCache;
function otherFixtures(s){
 const cacheKey=[s.id,s.opp,s.rivalRound,s.matchEdition,s.movementVersion,s.balanceVersion,s.tacticalVersion,s.lawVersion,s.groundRound].join("|");
 if(rivalWeekCache?.key===cacheKey)return rivalWeekCache.fixtures;
 const rnd=rng(hash("other-matches/"+s.id));
 const scores=()=>{let n=0;for(let i=0;i<5;i++)if(rnd()<.29)n++;return n};
 const fixtures=pairings(s.opp).slice(1).map(([a,b])=>{
  if(s.rivalRound==null)return {a,b,events:null,score:[scores(),scores()]};
  const edition=s.matchEdition===2?2:1,home=rivalSquad(a,s.rivalRound,edition),away=rivalSquad(b,s.rivalRound,edition);
  const config={fixture:s.id+"/"+a,movementVersion:s.movementVersion,balanceVersion:s.balanceVersion,tacticalVersion:s.tacticalVersion,venueSide:s.groundRound?Number(secondClubHosts(s.groundRound,1)):null,lawVersion:s.lawVersion,homeClub:a,opp:b,home,away,tactic:"Balansert",corner:corners[0]};
  const events=s.matchEdition===2?matchday.opportunities(config,{rng,hash}):ratedChances(config.fixture,b,config.tactic,home,away);
  const score=[0,0];for(const [,away,outcome] of events)if(outcome==="goal")score[Number(away)]++;
  return {a,b,events,config,score};
 });
 rivalWeekCache={key:cacheKey,fixtures};return fixtures;
}
function remainingResults(s,careers,round,reports){
 return otherFixtures(s).map(({a,b,events,config,score})=>{
  if(careers&&config&&s.matchEdition===2){
   const frames=openPlay({...config,events},{matchday,rng,hash});
   const report=matchReport.build(config,events,90,frames);
   matchReport.credit(careers,report,round);
   if(reports)reports.push(report);
  }
  return [a,b,...score];
 });
}

const seasonLength=11,bookCache=new WeakMap(),championCache=new WeakMap();
function championsFor(records){
 const completed=Math.floor(records.length/seasonLength);
 let titles=championCache.get(records)||[];
 if(titles.length===completed)return titles;
 titles=titles.slice(0,completed);
 for(let i=titles.length;i<completed;i++){
  const champ=competitionTable(records.slice(i*seasonLength,(i+1)*seasonLength))[0];
  titles.push({number:i+1,club:champ.id,points:champ.p,gd:champ.gd});
 }
 championCache.set(records,titles);return titles;
}
function seasonBook(s){
 if(!Array.isArray(s.records)&&s.seasonBook)return s.seasonBook;
 const records=s.records||[],last=records.at(-1),finished=s.phase==="slutt"&&last?.id===s.id;
 const index=Math.max(0,records.length-Number(!!finished)),start=index-index%seasonLength;
 const cache=bookCache.get(s);
 if(cache&&cache.records===records&&cache.last===last&&cache.count===records.length&&cache.index===index)return cache.book;
 const rounds=records.slice(start,start+seasonLength);
 const book={number:1+Math.floor(index/seasonLength),week:1+index%seasonLength,rounds,champions:championsFor(records)};
 bookCache.set(s,{records,last,count:records.length,index,book});
 return book;
}
function competitionTable(rounds,live=[]){
 const records=live.length?[...rounds,{opp:live[0].b,home:live[0].score[0],away:live[0].score[1],others:live.slice(1).filter(f=>f.known).map(f=>[f.a,f.b,...f.score])}]:rounds;
 return standings({baseline:"ny",records});
}
const liveTableCache=new WeakMap();
function currentTable(s){
 if(!s.tacticalVersion&&s.baseline!=="ny")return standings(s);
 const book=seasonBook(s),closed=s.phase==="slutt",live=s.phase!=="førkamp"&&!closed&&s.minute>0;
 const tag=[s.id,s.phase,s.minute,book.number,book.week,s.home,s.away].join("/");
 const cached=liveTableCache.get(s);if(cached?.tag===tag)return cached.rows;
 const rows=competitionTable(book.rounds,live?liveRound(s):[]);
 liveTableCache.set(s,{tag,rows});return rows;
}
function campaignSeason(s,number){
 const current=seasonBook(s);
 if(number===current.number)return current;
 if(!Array.isArray(s.records)||!Number.isInteger(number)||number<1||number>current.number)return null;
 const rounds=s.records.slice((number-1)*seasonLength,number*seasonLength);
 return {number,week:rounds.length,rounds,champions:current.champions};
}
function careerDirectory(s,club=0){
 if(!Number.isInteger(club)||club<0||club>=clubs.length)return [];
 const squad=club?rivalSquad(club,s.rivalRound??roundCount(s)):[...Object.values(s.people),...fallback(s)];
 const all=new Map(squad.map(p=>[p.id,{id:p.id,name:p.name,num:p.num,role:p.role,club,ovr:rating(p)}]));
 for(const p of Object.values(s.careers||{}))if(p.club===club&&!all.has(p.id))all.set(p.id,{id:p.id,name:p.name,num:p.num,role:p.role,club,ovr:null});
 return [...all.values()].sort((a,b)=>a.num-b.num||a.name.localeCompare(b.name,"nb"));
}
function careerProfile(s,club,id){
 const card=club?rivalSquad(club,s.rivalRound??roundCount(s)).find(p=>p.id===id):player(s,id);
 const entry=s.careers?.[id];
 if(!card&&(!entry||entry.club!==club))return null;
 const {name,num,role}=card||entry;
 return {id,name,num,role,club,reserve:card?.reserve||null,appearance:card?.appearance,attrs:card?.attrs,level:card?.level,xp:card?.xp,ovr:card?rating(card):null,academy:card?.academy||false,training:card?.training||null,
  log:(card?.log||[]).slice(0,4),entry:entry?.club===club?entry:null,
  objectives:!club&&s.people[id]?seasonObjectives(card,seasonBook(s).number).targets:null,reward:card?.lastReward||null};
}
function seasonLeaders(s,stat="goals",limit=6){
 const number=seasonBook(s).number;
 const rows=Object.values(s.careers||{}).filter(p=>p.season?.number===number&&p.season[stat]>0);
 return rows.sort((a,b)=>b.season[stat]-a.season[stat]||b.season.assists-a.season.assists||a.season.minutes-b.season.minutes||a.id.localeCompare(b.id)).slice(0,limit)
  .map(p=>({id:p.id,name:p.name,club:p.club,num:p.num,value:p.season[stat]}));
}
function reserveRoom(s,index=0){
 const last=s.reserveRound;if(!last?.fixtures?.length)return null;
 const count=last.fixtures.length,number=Math.ceil(last.round/11),match=Math.max(0,Math.min(count-1,Number.isInteger(index)?index:0));
 const leaders=Object.values(s.people).filter(p=>p.reserve?.season?.number===number).sort((a,b)=>{
  const x=a.reserve.season,y=b.reserve.season;return y.points-x.points||y.goals-x.goals||y.assists-x.assists||y.saves-x.saves||a.num-b.num;
 }).slice(0,6).map(p=>({id:p.id,name:p.name,num:p.num,...p.reserve.season}));
 return {round:last.round,participants:last.participants,count,match,fixture:last.fixtures[match],leaders};
}
function seasonPlayer(s,number){
 const entries=Object.values(s.careers||{}).filter(p=>p.season?.number===number&&p.season.minutes>=495);
 const average=p=>p.season.ratingSum/(10*p.season.games);
 const best=entries.sort((a,b)=>average(b)-average(a)||b.season.awards-a.season.awards||a.id.localeCompare(b.id))[0];
 return best?{id:best.id,name:best.name,club:best.club,value:Math.round(average(best)*10)/10}:null;
}
function clubDossier(s,club){
 if(!Number.isInteger(club)||club<0||club>=clubs.length)return null;
 const records=s.records||[],book=seasonBook(s),closed=s.phase==="slutt"||s.phase==="førkamp";
 const nextOpp=closed?nextOpponent(s.opp):s.opp,first=roundCount(s)+1;
 const future=[];let opponent=nextOpp;
 for(let i=0;i<3;i++){
  const round=first+i,fixtures=pairings(opponent),index=fixtures.findIndex(p=>p.includes(club)),[a,b]=fixtures[index];
  const host=secondClubHosts(round,index)?b:a,other=a===club?b:a;
  future.push({round,other,away:host!==club,ground:grounds[host],live:!i&&!closed});opponent=nextOpponent(opponent);
 }
 const against=club===0?future[0].other:0,form=[],meetings={opponent:against,w:0,d:0,l:0,gf:0,ga:0,last:[]};
 for(const [i,r] of records.entries()){
  const fixtures=[[0,r.opp,r.home,r.away],...(r.others||[])],index=fixtures.findIndex(([a,b])=>a===club||b===club);
  if(index<0)continue;
  const [a,b,x,y]=fixtures[index],other=a===club?b:a,gf=a===club?x:y,ga=a===club?y:x;
  const host=secondClubHosts(r.groundRound,index)?b:a;
  const m={round:i+1,other,gf,ga,...(r.groundRound?{away:host!==club}:{})};
  form.push(m);if(form.length>5)form.shift();
  if(other===against){meetings[gf===ga?"d":gf>ga?"w":"l"]++;meetings.gf+=gf;meetings.ga+=ga;meetings.last.push(m);if(meetings.last.length>3)meetings.last.shift()}
 }
 const squad=Object.values(s.careers||{}).filter(p=>p.club===club&&p.season?.number===book.number);
 const leaders={};
 for(const key of ["goals","assists","saves"]){
  const best=squad.filter(p=>p.season[key]>0).sort((a,b)=>b.season[key]-a.season[key]||a.season.minutes-b.season.minutes||a.id.localeCompare(b.id))[0];
  if(best)leaders[key]={id:best.id,name:best.name,value:best.season[key]};
 }
 const table=currentTable(s),index=table.findIndex(p=>p.id===club),titles=book.champions.filter(c=>c.club===club).map(c=>c.number);
 return {club,season:book.number,pos:index+1,standing:table[index],ground:grounds[club],style:matchday.identity(club).name,future,form,meetings,leaders,titles};
}
function liveRound(s){
 const opp=s.phase==="førkamp"?nextOpponent(s.opp):s.opp;
 if(s.phase==="førkamp")return pairings(opp).map(([a,b])=>({a,b,known:false,score:[0,0],shots:[0,0],xg:[0,0],goals:[]}));
 const homeConfig=fixtureConfig(s),all=[{a:0,b:opp,config:homeConfig,events:fixturePlan(s),score:[s.home,s.away]},...otherFixtures(s)];
 return all.map((f,index)=>{
  const score=[0,0],shots=[0,0],xg=[0,0],goals=[];
  for(const [m,away,outcome,,slot,info] of f.events||[]){
   if(m>s.minute)break;
   const side=Number(away);shots[side]++;xg[side]+=info?.probability||0;
   if(outcome!=="goal")continue;
   score[side]++;
   const team=side?f.config?.away:m<=45&&f.config?.firstHalf?f.config.firstHalf:f.config?.home;
   goals.push({minute:m,side,name:team?.[slot]?.name||"",provider:team?.[info?.supplier]?.name||""});
  }
  const known=index===0||!!f.events||s.phase==="slutt";
  return {a:f.a,b:f.b,known,score:index===0||(!f.events&&known)?f.score:score,shots,xg,goals,tracked:!!f.events&&s.matchEdition===2};
 });
}

function nextOpponent(i){return opponentOrder[(opponentOrder.indexOf(i)+1)%opponentOrder.length]}
const roundCount=s=>Array.isArray(s.records)?s.records.length:s.roundsPlayed||0;
const tableCache=new WeakMap();
function standings(s){
 if(!Array.isArray(s.records)&&s.tableRows)return s.tableRows;
 const cached=tableCache.get(s),last=s.records?.at(-1);
 if(cached&&cached.records===s.records&&cached.count===roundCount(s)&&cached.last===last&&cached.baseline===s.baseline)return cached.rows;
 const rows=clubs.map((c,id)=>({id,name:c[0],gf:0,ga:0,form:[],w:s.baseline==='ny'?0:c[2],d:s.baseline==='ny'?0:c[3],l:s.baseline==='ny'?0:c[4]}));
 for(const r of s.records){const matches=[[0,r.opp,r.home,r.away],...(r.others||[])];for(const [aId,bId,h,v] of matches){const a=rows[aId],b=rows[bId];if(!a||!b)continue;
  a.gf+=h;a.ga+=v;b.gf+=v;b.ga+=h;
  a.form.push(h===v?"U":h>v?"V":"T");b.form.push(h===v?"U":v>h?"V":"T");if(a.form.length>5)a.form.shift();if(b.form.length>5)b.form.shift();
  if(h===v){a.d++;b.d++}else if(h>v){a.w++;b.l++}else{a.l++;b.w++}
 }}
 const sorted=rows.map(a=>({...a,gd:a.gf-a.ga,p:a.w*3+a.d,k:a.w+a.d+a.l})).sort((a,b)=>b.p-a.p||(s.baseline==="ny"?(b.gd-a.gd||b.gf-a.gf):0)||a.id-b.id);
 tableCache.set(s,{records:s.records,count:roundCount(s),last,baseline:s.baseline,rows:sorted});return sorted;
}
function event(s,m,title,detail){s.events.unshift([m,title,detail]);s.events=s.events.slice(0,25)}
function air(s,item,now,force=false){
 const duration=item.kind==="league"?9500:item.kind==="level"?7800:6800;
 if(s.pop&&s.pop.until>now&&!force){if(s.queue.length<5&&!s.queue.some(x=>x.kind===item.kind&&x.id===item.id))s.queue.push(item);return}
 s.pop={...item,until:now+duration,from:now,serial:++s.captionSeq};
}
function infoCard(s,p,kind,now){
 const key=kind+":"+p.id;if(now-(s.popAt[key]||0)<12000)return;
 s.popAt[key]=now;air(s,{kind,id:p.id,card:clone(p)},now);
}
function grant(s,p,n,now){const rolls=award(p,n);if(rolls.length)air(s,{kind:"level",id:p.id,roll:rolls.at(-1),card:clone(p)},now);return rolls}
function join(s,id,name,role){
 const old=s.people[id];if(old){old.name=name;return old}
 const legacy=lookup(s,name);if(legacy?.id.startsWith("legacy-")){s.people[id]=legacy;delete s.people[legacy.id];s.squad=(s.squad||[]).map(x=>x===legacy.id?id:x);s.bench=(s.bench||[]).map(x=>x===legacy.id?id:x);s.xi=s.xi.map(x=>x===legacy.id?id:x);s.ready=s.ready.map(x=>x===legacy.id?id:x);legacy.id=id;return legacy}
 const p=makePlayer(id,name,s.nextNumber++,role);s.people[id]=p;return p;
}

function ensureSquad(s){
 if(!Array.isArray(s.squad))s.squad=[...new Set([...s.xi.filter(id=>s.people[id]),...(s.ready||[]),...Object.keys(s.people)])];
 if(!Array.isArray(s.bench))s.bench=s.squad.slice(11);
 if(!s.subVotes)s.subVotes={};
}
const selectionCache=new WeakMap();
function selectionOrder(s){
 const queue=s.squad||[];
 if(s.nextSelectionMode!=="rotate")return queue;
 return queue.slice().sort((a,b)=>(s.people[b]?.waiting||0)-(s.people[a]?.waiting||0)||(s.people[a]?.minutes||0)-(s.people[b]?.minutes||0));
}
function nextLineup(s,shape=s.nextFormation||"4-3-3"){
 const candidates=s.selectionCards||selectionOrder(s).slice(0,11).map(id=>s.people[id]).filter(Boolean);
 if(!candidates.length)return academy.slice(0,11);
 const stamp=JSON.stringify(candidates.map(p=>[p.id,p.name,p.role,p.level,p.xp,p.attrs]));
 let cache=selectionCache.get(s);
 if(!cache||cache.stamp!==stamp){cache={stamp,shapes:new Map()};selectionCache.set(s,cache)}
 if(cache.shapes.has(shape))return cache.shapes.get(shape);
 const spots=academy.slice(0,11),assignments=[];
 // There are only 2^11 possible sets of occupied spots. Select the best
 // assignment for the guaranteed starters together, leaving academy cover
 // in the remaining positions, even if everyone signed up for one role.
 let scores=new Float64Array(2048).fill(-Infinity);scores[0]=0;
 for(const p of candidates){
  const next=new Float64Array(2048).fill(-Infinity),parent=new Int8Array(2048).fill(-1);
  const fit=spots.map((cover,i)=>{
   const role=matchday.dutyRole(shape,i);
   return rating(p,role)-rating(cover,role)+(p.role===role?18:0)-(i===0&&p.role!=="Keeper"?45:0);
  });
  for(let mask=0;mask<2048;mask++){
   if(scores[mask]===-Infinity)continue;
   for(let i=0;i<11;i++){const bit=1<<i;if(mask&bit)continue;
    const dest=mask|bit,value=scores[mask]+fit[i];if(value>next[dest]){next[dest]=value;parent[dest]=i}
   }
  }
  scores=next;assignments.push(parent);
 }
 let chosen=0;for(let mask=1;mask<2048;mask++)if(scores[mask]>scores[chosen])chosen=mask;
 for(let i=candidates.length-1;i>=0;i--){const slot=assignments[i][chosen];spots[slot]=candidates[i];chosen^=1<<slot}
 cache.shapes.set(shape,spots);return spots;
}
function vacantRole(s,id){
 const needs=roster.slice(0,11).map(r=>r[2]),taken=(s.squad||[]).map(id=>s.people[id]?.role);
 for(const role of taken){const i=needs.indexOf(role);if(i>=0)needs.splice(i,1)}
 const preference=["Spiss","Midtbane","Kant","Stopper","Keeper","Back"];
 return preference.find(r=>needs.includes(r))||roster[hash("reserve/"+id)%11][2];
}
function signup(s,p,now){
 ensureSquad(s);
 if(s.squad.includes(p.id))return {added:false,spot:s.squad.indexOf(p.id)+1};
 s.squad.push(p.id);const spot=s.squad.length;
 if(spot>11&&(s.teamResetFixture===s.id||!s.xi.includes(p.id))&&!s.bench.includes(p.id))s.bench.push(p.id);
 return {added:true,spot};
}
function reserve(s){return (s.bench||[]).map(id=>player(s,id)).find(p=>p&&!s.xi.includes(p.id))||null}
function subCounts(s){
 const counts=Array(11).fill(0);for(const n of Object.values(s.subVotes||{}))if(Number.isInteger(n)&&n>=0&&n<11)counts[n]++;
 return counts;
}
function resolveSub(s,now){
 if(s.substitution||s.teamResetFixture===s.id)return;
 const incoming=reserve(s);if(!incoming)return;
 const counts=subCounts(s),top=Math.max(...counts),choices=lineup(s).map((p,i)=>({i,p})).filter(({i})=>top?counts[i]===top:i!==0);
 const maxMins=Math.max(...choices.map(x=>player(s,x.p.id)?.minutes||0)),pool=top?choices:choices.filter(x=>(player(s,x.p.id)?.minutes||0)===maxMins);
 const chosen=pool[hash("sfc-sub/"+s.id+"/"+pool.map(x=>x.i).join(","))%pool.length],slot=chosen.i,out=lineup(s)[slot];
 s.firstHalfCards=lineup(s).slice();s.xi=s.xi.slice();s.xi[slot]=incoming.id;s.xiCards=s.firstHalfCards.slice();s.xiCards[slot]=matchCard(incoming);
 s.bench=s.bench.filter(id=>id!==incoming.id);
 if(s.selectionMode!=="rotate"&&s.squad.includes(out.id)&&s.squad.includes(incoming.id)){
  const order=s.squad.slice(),pos=order.indexOf(out.id);order.splice(order.indexOf(incoming.id),1);order[pos]=incoming.id;order.push(out.id);s.squad=order;s.bench.push(out.id);
 }
 s.substitution={slot,outId:out.id,inId:incoming.id,outName:out.name,inName:incoming.name,outNum:out.num,inNum:incoming.num,votes:top,total:Object.keys(s.subVotes).length,at:now};
 air(s,{kind:"sub",sub:s.substitution},now,true);event(s,46,"Spillerbytte",incoming.name+" kommer inn for "+out.name+".");
}
function resetTeam(s){
 s.squad=[];s.bench=[];s.ready=[];s.subVotes={};s.teamResetFixture=s.id;s.queue=[];s.pop=null;
}

function chat(s,msg,now=Date.now()){
 if(!msg||!msg.id||!msg.userId||!msg.name||typeof msg.text!=="string")return {reply:"Ugyldig chatmelding.",changed:false};
 if(!s.people["tw:"+msg.userId]&&!msg.text.trim().startsWith("!"))return {changed:false,reply:""};
 const msgKey="m:"+String(msg.id);if(Object.hasOwn(s.seen,msgKey))return {duplicate:true,changed:false};
 s.seen[msgKey]=now;if(!s.sweptAt||now-s.sweptAt>60000){for(const [id,t] of Object.entries(s.seen))if(now-t>3600000)delete s.seen[id];s.sweptAt=now}
 const uid="tw:"+String(msg.userId),name=String(msg.name).trim().slice(0,25),txt=msg.text.trim().slice(0,400),args=txt.split(/\s+/),cmd=args.shift().toLocaleLowerCase("nb-NO"),arg=args.join(" ");
 let p=s.people[uid],reply="",kind="";
 if(p)p.name=name;
 if(cmd==="!signer"){
  const role=roles.find(r=>r.toLowerCase()===arg.toLowerCase())||vacantRole(s,uid);p=join(s,uid,name,role);
  const enrolled=signup(s,p,now),place=s.nextSelectionMode==="rotate"?"rotasjonsuttak":enrolled.spot<=11?"startplass "+enrolled.spot:"benkplass "+(enrolled.spot-11);
  reply=p.name+" · Drakt "+p.num+" · "+place+(enrolled.added?".":" (allerede påmeldt).");
  if(enrolled.added)air(s,{kind:"signed",id:p.id,card:clone(p),place},now);
 }else if(cmd==="!sistesjanse"||cmd==="!sistemål"||cmd==="!sistemal"){
  const goalsOnly=cmd!=="!sistesjanse";
  const chance=s.phase!=="førkamp"&&s.matchEdition===2?fixturePlan(s).findLast(c=>c[0]<=s.minute&&(!goalsOnly||c[2]==="goal")):null;
  if(!chance)reply=goalsOnly?"Ingen scoringer i denne kampen ennå.":"Ingen registrerte avslutninger i denne kampen ennå.";
  else{
   const [m,visiting,outcome,pattern,slot]=chance;
   const team=visiting?rivalSquad(s.opp,s.rivalRound):m<=45&&s.firstHalfCards?s.firstHalfCards:lineup(s);
   const detail=captureChance(s,chance).detail;
   reply=m+"′ · "+team[slot].name+" · "+matchday.finishNames[outcome]+". "+detail+". "+scoreLine(s)+".";
  }
 }else if(cmd==="!reserve"){
  const q=p?.reserve,last=q?.last;
  reply=last?p.name+" · Reservebane "+(last.match+1)+", "+last.gf+"–"+last.ga+" · "+last.goals+" mål, "+last.assists+" målgivende, "+last.saves+" redninger. Totalt "+q.games+" reservekamper.":"Spillere i troppen ved avspark som får null A-lagsminutter, får en femmerkamp etter hovedkampen.";
 }else if(cmd==="!kø"||cmd==="!ko"){
  const queue=selectionOrder(s),pos=queue.indexOf(uid);
  reply=pos<0?"Skriv !signer for å bli med i uttaket.":(pos<11?"Foreløpig i startelleveren":"Foreløpig reserve nr. "+(pos-10))+" til neste kamp · "+(p.waiting||0)+" troppsrunder siden sist på banen.";
 }else if(cmd==="!bytt"){
  const possible=lineup(s),query=arg.replace(/^[@#]/,"").trim().toLowerCase(),slot=possible.findIndex(x=>String(x.num)===query||x.name.toLocaleLowerCase("nb-NO")===query);
  if(s.phase!=="pause"||s.paused||now>=s.poll)reply="Byttevinduet åpner i pausen.";
  else if(!reserve(s)||s.teamResetFixture===s.id)reply="Ingen innbytter er tilgjengelig denne pausen.";
  else if(slot<0)reply="Skriv !bytt og navn eller draktnummer på en spiller på banen.";
  else{s.subVotes[uid]=slot;reply="Stemme registrert: "+possible[slot].name+" ut."}
 }else if(cmd==="!kort"||cmd==="!rating"){
  const show=arg?(lookup(s,arg)||opponentOrder.flatMap(club=>rivalSquad(club,s.records.length)).find(x=>x.name.toLocaleLowerCase("nb-NO")===arg.toLocaleLowerCase("nb-NO"))):p;if(!show)reply=arg?"Fant ingen spiller med det navnet.":"Skriv !signer for å få ditt eget kort.";
  else{const gate="kort:"+uid;if(now-(s.popAt[gate]||0)<12000)reply="Kortet er nylig vist eller ligger i kø.";else{s.popAt[gate]=now;air(s,{kind:"card",id:show.id,card:clone(show)},now);reply=show.name+" · "+rating(show)+" OVR · "+show.role}}
 }else if(cmd==="!følg"){
  const wanted=arg?lookup(s,arg):p,slot=wanted?s.xi.indexOf(wanted.id):-1;
  if(slot<0)reply="Denne spilleren er ikke på banen.";
  else if(s.phase!=="spill"||s.paused)reply="Spillerfokus åpner når ballen er i spill.";
  else if(now<(s.focusReady||0))reply="Neste spillerfokus er snart tilgjengelig.";
  else{s.focus={id:wanted.id,slot,name:wanted.name,num:wanted.num,until:now+12000};s.focusReady=now+20000;reply="Følg #"+wanted.num+" "+wanted.name+" i kampbildet."}
 }else if(cmd==="!formasjon"){
  const form=Object.keys(matchday.formations).find(k=>k.replaceAll("-","")===arg.replaceAll("-",""));
  if(s.phase!=="pause"||s.paused||now>=s.poll||!s.tacticalVersion)reply="Formasjonsvalget åpner i pausen.";
  else if(!form)reply="Stem med !formasjon 433, 4231, 3421 eller 442.";
  else{s.shapeVotes??={};s.shapeVotes[uid]=form;reply="Din formasjonsstemme: "+form+"."}
 }else if(cmd==="!angrep"){
  const words={fritt:"auto",auto:"auto",venstre:"left",midten:"middle","høyre":"right",hoyre:"right"},word=arg.toLowerCase();
  const choice=Object.hasOwn(words,word)?words[word]:null;
  if(s.phase!=="pause"||s.paused||now>=s.poll||!s.firstChannel)reply="Stem på angrepsside i pausen.";
  else if(!choice)reply="Stem med !angrep venstre, midten, høyre eller fritt.";
  else{s.channelVotes??={};s.channelVotes[uid]=choice;reply="Din angrepsplan: "+matchday.channels[choice]+"."}
 }else if(cmd==="!stil"){
  reply=changeLook(p,args);
  if(p&&(arg.toLowerCase()==="auto"||reply.startsWith("Valgt ")))infoCard(s,p,"card",now);
 }else if(cmd==="!trening"){
  if(!p)reply="Skriv !signer for å velge treningsfokus.";
  else{
   const chosen=keys(p.role).find(k=>k.toLocaleLowerCase("nb-NO")===arg.toLocaleLowerCase("nb-NO"));
   if(chosen){p.training=chosen;reply="Treningsfokus: "+chosen+". Første ledige poeng ved neste nivå går dit."}
   else if(arg.toLowerCase()==="auto"){delete p.training;reply="Treningsfokus er nå automatisk."}
   else reply="Treningsfokus: "+(p.training||"Auto")+". Velg med !trening "+keys(p.role).join(" / ")+" / Auto.";
  }
 }else if(cmd==="!rundenslag"){
  const picks=roundStars(s.records.at(-1)).slice(0,3);
  if(!picks.length)reply="Rundens lag blir kåret etter første fullførte runde med spillerbørs.";
  else{reply="Rundens lag · "+picks.map(p=>p.name+" "+p.rating.toLocaleString("nb-NO")).join(" · ");if(now-(s.popAt.weekXI||0)>20000){s.popAt.weekXI=now;air(s,{kind:"weekXI",picks},now)}}
 }else if(cmd==="!oppdrag"){
  if(!p)reply="Skriv !signer for å få sesongoppdrag.";
  else{const book=seasonBook(s),goals=seasonObjectives(p,book.number).targets;reply="Sesong "+book.number+" · "+goals.map(t=>t.label+" "+Math.min(t.value,t.goal)+"/"+t.goal).join(" · ")+".";
   if(now-(s.popAt["oppdrag:"+uid]||0)>20000){s.popAt["oppdrag:"+uid]=now;air(s,{kind:"objectives",id:p.id,name:p.name,goals:goals.map(t=>({label:t.label,value:Math.min(t.value,t.goal),goal:t.goal}))},now)}
  }
 }else if(cmd==="!karriere"){
  const wanted=arg?Object.values(s.careers||{}).find(q=>q.name.toLocaleLowerCase("nb-NO")===arg.replace(/^@/,"").toLocaleLowerCase("nb-NO")):s.careers?.[p?.id];
  if(!wanted)reply="Ingen ferdigspilt kamp registrert ennå.";
  else{const last=wanted.recent?.[0];reply=wanted.name+" · "+wanted.games+" kamper · "+wanted.goals+" mål · "+wanted.assists+" målgivende."+(last?" Sist: "+last.minutes+" min mot "+clubs[last.opp][0]+", børs "+last.rating.toLocaleString("nb-NO")+".":"")}
 }else if(cmd==="!form"||cmd==="!toppscorer"){
  if(cmd==="!form"){
   const wanted=arg?Object.values(s.careers||{}).find(q=>q.name.toLocaleLowerCase("nb-NO")===arg.replace(/^@/,"").toLocaleLowerCase("nb-NO")):s.careers?.[p?.id];
   if(!wanted)reply="Ingen ferdigspilt kamp registrert for denne spilleren ennå.";
   else{
    const recent=wanted.recent?.slice(0,5)||[],sum=k=>recent.reduce((total,row)=>total+(row[k]||0),0);
    const entry={id:wanted.id,name:wanted.name,club:wanted.club,role:wanted.role,games:recent.length||wanted.games,goals:recent.length?sum("goals"):wanted.goals,assists:recent.length?sum("assists"):wanted.assists,saves:recent.length?sum("saves"):wanted.saves,cleanSheets:wanted.cleanSheets,average:recent.length?Math.round(sum("rating")/recent.length*10)/10:null};
    reply=wanted.name+" · "+(recent.length?"siste "+recent.length+", snitt "+entry.average.toLocaleString("nb-NO"):"karriere, "+entry.games+" kamper")+" · "+(wanted.role==="Keeper"?entry.saves+" redninger":entry.goals+" mål · "+entry.assists+" målgivende")+".";
    const key="form:"+uid;if(now-(s.popAt[key]||0)>15000){s.popAt[key]=now;air(s,{kind:"form",id:wanted.id,entry},now)}
   }
  }else{
   const number=seasonBook(s).number;
   const leaders=seasonLeaders(s,"goals",3).map(({id,club,name,value})=>({id,club,name,goals:value}));
   if(!leaders.length)reply="Toppscorerlisten åpner etter første runde med mål.";
   else{
    reply="Sesong "+number+" · "+leaders.map((q,i)=>(i+1)+". "+q.name+" ("+q.goals+")").join(" · ");
    if(now-(s.popAt.scorers||0)>20000){s.popAt.scorers=now;air(s,{kind:"scorers",season:number,leaders},now)}
   }
  }
 }else if(cmd==="!tabell"){
  if(now-(s.popAt.league||0)>20000){s.popAt.league=now;air(s,{kind:"league"},now)}const rows=currentTable(s);reply=`${rows[0].name} leder med ${rows[0].p} poeng.`;
 }else if(cmd==="!kamp"||cmd==="!stilling"){if(now-(s.popAt.score||0)>20000){s.popAt.score=now;air(s,{kind:"score"},now)}const nextTime=new Date(s.next).toLocaleTimeString("nb-NO",{hour:"2-digit",minute:"2-digit",timeZone:"Europe/Oslo"});
  reply=s.phase==="førkamp"?"Første avspark kl. "+nextTime+". Skriv !signer for å bli med.":(s.phase==="slutt"?"Slutt":s.minute+"'")+" · "+scoreLine(s,true)+(s.phase==="slutt"?". Neste avspark kl. "+nextTime+".":".");}
 else if(cmd==="!klar"){if(p&&s.squad.includes(p.id))infoCard(s,p,"ready",now);reply=p&&s.squad.includes(p.id)?"Du er allerede registrert på laget.":"Skriv !signer for å bli med."}
 else if(cmd==="!rolle"){const role=roles.find(r=>r.toLowerCase()===arg.toLowerCase());if(p&&role){p.role=role;if(p.training&&!keys(role).includes(p.training))delete p.training;infoCard(s,p,"role",now);reply=role+" er valgt til neste uttak."}else reply=p?"Velg "+roles.join(", "):"Skriv !signer først."}
 else if(tactics.some(t=>"!"+t.toLowerCase()===cmd)){if(s.phase==="pause"&&!s.paused&&now<s.poll){s.votes[uid]=tactics.find(t=>"!"+t.toLowerCase()===cmd);reply="Stemmen din er registrert."}else reply="Avstemningen åpner i pausen."}
 else if(cmd==="!tren"||cmd==="!nivå"){if(p)infoCard(s,p,"progress",now);reply=p?`Nivå ${p.level} · ${p.xp}/${threshold(p.level)} XP. Ferdigheter trekkes ved nivåøkning.`:"Skriv !signer først."}
 else if(cmd.startsWith("!"))reply="!signer · !klar · !kort · !rolle · !kamp · !tabell · !nivå";
 else if(p){
  const windowId=Math.floor(now/300000),hour=Math.floor(now/3600000);if(p.hour!==hour){p.hour=hour;p.credits=0}
  if(txt&&p.window!==windowId&&txt.toLowerCase()!==p.lastText&&p.credits<6){p.window=windowId;p.lastText=txt.toLowerCase();p.credits++;const rolls=grant(s,p,5,now);if(rolls.length)reply=`${name} når nivå ${p.level}!`;kind="xp"}
 }
 return {reply,kind,changed:true};
}
function voteResult(s){const counts=tactics.map(t=>Object.values(s.votes).filter(v=>v===t).length);const best=Math.max(...counts);return best>0&&counts.filter(c=>c===best).length===1?tactics[counts.indexOf(best)]:s.tactic}
function formationBallot(s){
 const scores=Object.fromEntries(Object.keys(matchday.formations).map(k=>[k,0]));
 for(const code of Object.values(s.shapeVotes||{}))if(Object.hasOwn(scores,code))scores[code]++;
 const best=Math.max(...Object.values(scores)),leaders=Object.keys(scores).filter(k=>scores[k]===best);
 return {scores,selected:s.halfFormation||(best&&leaders.length===1?leaders[0]:s.formation)||"4-3-3"};
}
function channelBallot(s){
 const scores=Object.fromEntries(Object.keys(matchday.channels).map(k=>[k,0]));
 for(const code of Object.values(s.channelVotes||{}))if(Object.hasOwn(scores,code))scores[code]++;
 const best=Math.max(...Object.values(scores)),leaders=Object.keys(scores).filter(k=>scores[k]===best);
 return {scores,selected:s.halfChannel||(best&&leaders.length===1?leaders[0]:s.channel)||"auto"};
}
function resumeHalf(s,now){if(s.firstChannel)s.channel=channelBallot(s).selected;delete s.halfChannel;if(s.tacticalVersion)s.formation=formationBallot(s).selected;delete s.halfFormation;resolveSub(s,now);s.tactic=voteResult(s);s.phase="spill";s.paused=false;s.stamp=now;s.offset=0;
 event(s,45,"Andre omgang",`Chatten velger ${s.tactic.toLowerCase()} taktikk.`)}
function finish(s,now){if(s.phase==="slutt")return;s.minute=90;s.phase="slutt";s.completedAt=now;s.paused=false;s.offset=0;
 if(!s.records.some(r=>r.id===s.id)){
  if(s.matchEdition===2){
   const config=fixtureConfig(s),events=fixturePlan(s),frames=openPlay({...config,events},{matchday,rng,hash});
   s.lastReport=matchReport.build(config,events,90,frames);s.careers??={};matchReport.credit(s.careers,s.lastReport,s.records.length+1);
  }
  const reports=s.tacticalVersion&&s.lastReport?[s.lastReport]:null;
  const record={id:s.id,...(s.groundRound?{groundRound:s.groundRound}:{}),opp:s.opp,home:s.home,away:s.away,others:remainingResults(s,s.careers,s.records.length+1,reports)};
  if(s.tacticalVersion){
   record.summaries=liveRound(s).map(f=>({shots:f.shots,xg:f.xg.map(n=>Math.round(n*100)/100),goals:f.goals.map(g=>[g.minute,g.side,g.name,g.provider])}));
   if(reports?.length===6){
    record.eleven=matchReport.bestEleven(reports);
    for(const pick of record.eleven){const career=s.careers[pick.id];career.weekSelections=(career.weekSelections||0)+1}
   }
  }
  s.records.push(record);
  if(s.tacticalVersion){
   record.leaders=Object.fromEntries(["goals","assists","saves"].map(stat=>[stat,seasonLeaders(s,stat,5)]));
  }
  if(s.records.length%seasonLength===0&&s.tacticalVersion){
   const book=seasonBook(s),champ=book.champions.at(-1);
   record.honours={goals:record.leaders.goals[0]||null,assists:record.leaders.assists[0]||null,saves:record.leaders.saves[0]||null,player:seasonPlayer(s,book.number)};
   for(const p of Object.values(s.careers)){
    if(p.club!==champ.club||p.season?.number!==book.number)continue;
    p.titles=(p.titles||0)+1;
   }
  }
  const played=new Map((s.lastReport?.fixture===s.id?s.lastReport.players:[]).filter(p=>p.club===0).map(p=>[p.id,p]));
  if(s.reserveVersion===1){
   const registered=new Set(s.squad),reserves=(s.matchReady||[]).filter(id=>registered.has(id)&&!played.get(id)?.minutes).map(id=>s.people[id]).filter(Boolean);
   s.reserveRound=s.teamResetFixture===s.id?null:reserveLeague.round(reserves,academy,s.records.length,{hash,rng,rating});
   if(s.reserveRound)record.reserveSummary={participants:s.reserveRound.participants,matches:s.reserveRound.fixtures.length};
  }
  for(const id of new Set([...(s.matchReady||[]),s.substitution?.inId].filter(Boolean))){
   const p=s.people[id];if(!p)continue;
   const line=played.get(id),mins=line?.minutes??(s.substitution&&[s.substitution.outId,s.substitution.inId].includes(id)?45:s.xi.includes(id)?90:0);
   const points=s.movementVersion>=6?matchReward(p,s.records.length,line):15;
   grant(s,p,points,now);p.minutes+=mins;if(mins)p.waiting=0;else p.waiting++;
  }
 }
 event(s,90,"Sluttsignal",`Stukerrt FC ${s.home}–${s.away} ${clubs[s.opp][0]}.`);
}

function captureChance(s,chance){
 const [minute,away,result,pattern,slot,info]=chance;
 const home=minute<=45&&s.firstHalfCards?s.firstHalfCards:lineup(s),visitors=rivalSquad(s.opp,s.rivalRound);
 const attack=away?visitors:home,defend=away?home:visitors,who=attack[slot].name,saveBy=defend[0].name,blockBy=defend[info?.marker??2].name;
 const title=result==="goal"?who+" scorer":result==="block"?blockBy+" blokkerer":result==="wide"?who+" skyter utenfor":result==="post"?who+" treffer stolpen":saveBy+" redder";
 const supplier=info?.supplier==null?null:attack[info.supplier].name;
 const origin=matchday.patternNames[pattern]||(pattern==="breakaway"?"Alene med keeper":"Avslutning");
 const detail=origin+(result==="goal"&&supplier?" · Målgivende fra "+supplier:result==="save"?" · "+(info?.parry?"Keeper gir retur":"Keeper holder ballen"):result==="post"?" · Ballen spretter tilbake i spill":"");
 return {title,detail};
}
function tick(s,m,now){
 if(!["spill","pause"].includes(s.phase))return;s.minute=m;s.stamp=now;s.offset=0;const wing=lineup(s)[8];
 if(m>=90){finish(s,now);return}if(m===45){s.phase="pause";s.votes={};s.subVotes={};s.shapeVotes={};s.poll=now+35000;event(s,45,"Pause","Stem med !offensiv, !balansert eller !defensiv.");return}
 const chance=fixturePlan(s).find(c=>c[0]===m);
 if(chance){const {title,detail}=captureChance(s,chance),[,away,outcome]=chance;
  if(outcome==="goal"){if(away)s.away++;else s.home++}
  event(s,m,title,detail);
 }
 if(s.id===46&&s.baseline!=="ny"&&m===60)event(s,m,wing.name+" vinner ballen","Stukerrt kommer fram på venstresiden.");
}
function minuteLength(s){return matchday.secondsPerMinute(s)*1000}
function upgradeClock(s,now){
 if(s.clockVersion===2)return;
 const old=s.minuteLengths;
 if(s.phase==="spill"&&Array.isArray(old)){
  let elapsed=Math.max(0,s.paused?s.offset||0:now-s.stamp),converted=0;
  const unit=minuteLength(s);
  for(let i=s.minute%45;i<45&&elapsed>0;i++){
   const length=old[i]>0?old[i]:6000,spent=Math.min(elapsed,length);
   converted+=unit*spent/length;elapsed-=spent;
  }
  if(s.paused)s.offset=converted;
  else s.stamp=now-converted-elapsed;
 }
 delete s.minuteLengths;s.clockVersion=2;
}
function seconds(s,now=Date.now()){
 const unit=matchday.secondsPerMinute(s);
 if(s.phase!=="spill")return s.minute*unit;
 const elapsed=Math.max(0,s.paused?s.offset:now-s.stamp)/1000;
 // The authoritative host posts events in batches. Render through packet and timer
 // boundaries, stopping only at the whistle or an explicit pause.
 return Math.min((s.minute<45?45:90)*unit,s.minute*unit+elapsed);
}
function fulltime(s,now){while(s.phase!=="slutt"){if(s.phase==="pause")resumeHalf(s,now);else tick(s,s.minute+1,now)}}
function next(s,now){
 if(s.phase!=="førkamp")fulltime(s,now);s.matchEdition=2;s.groundRound=s.records.length+1;s.lawVersion=1;s.penaltyTaker=s.nextPenaltyTaker||null;s.tacticalVersion=1;s.formation=s.nextFormation||"4-3-3";s.firstFormation=s.formation;s.movementVersion=8;s.balanceVersion=1;s.rivalRound=s.records.length;s.opp=nextOpponent(s.opp);s.id++;s.minute=s.home=s.away=s.offset=0;s.phase="spill";s.paused=false;s.stamp=now;s.next=now+3600000;s.tactic="Balansert";s.votes={};s.pop=null;s.queue=[];
 s.channel=s.nextChannel||"auto";s.firstChannel=s.channel;s.halfChannel=null;s.channelVotes={};s.selectionMode=s.nextSelectionMode||"queue";s.reserveVersion=1;
 ensureSquad(s);s.xi=nextLineup(s,s.formation).map(p=>p.id);s.matchReady=s.squad.slice();s.bench=selectionOrder(s).slice(11);s.subVotes={};s.substitution=null;s.firstHalfCards=null;s.halfFormation=null;s.shapeVotes={};s.teamResetFixture=null;
 s.xiCards=s.xi.map(id=>matchCard(player(s,id)));s.ready=[];s.events=[[0,"Avspark",`Stukerrt møter ${clubs[s.opp][0]}.`]];s.clockVersion=2;delete s.minuteLengths;
}
function update(s,now=Date.now()){
 let dirty=false;
 if(s.focus&&(s.focus.until<=now||s.phase!=="spill"||s.xi[s.focus.slot]!==s.focus.id)){s.focus=null;dirty=true}
 if(s.pop&&s.pop.until<=now){s.pop=null;if(s.queue.length)air(s,s.queue.shift(),now);dirty=true}
 if(s.paused)return dirty;
 if((s.phase==="slutt"||s.phase==="førkamp")&&now>=s.next){next(s,now-s.next<60000?s.next:now);return true}
 while(true){
  if(s.phase==="pause"&&now>=s.poll){resumeHalf(s,s.poll);dirty=true;continue}
  if(s.phase!=="spill"||now<s.stamp+minuteLength(s))break;
  tick(s,s.minute+1,s.stamp+minuteLength(s));dirty=true;
 }
 return dirty;
}
// A clock-only tick can be reconstructed from the last saved stamp. Data,
 // lineup and broadcast changes still require a complete update.
function updateKind(s,now=Date.now()){
 const {id,phase,events,pop,focus,minute}=s;
 if(!update(s,now))return null;
 return s.minute!==minute&&id===s.id&&phase===s.phase&&events===s.events&&pop===s.pop&&focus===s.focus?"clock":"state";
}
function control(s,action,data={},now=Date.now()){
 if(action==="formation"&&Object.hasOwn(matchday.formations,data.value)){if(s.phase==="pause"&&s.tacticalVersion&&data.window!=="next")s.halfFormation=data.value;else s.nextFormation=data.value}
 else if(action==="attack-channel"&&Object.hasOwn(matchday.channels,data.value)){
  if(s.phase==="pause"&&s.firstChannel&&data.window!=="next")s.halfChannel=data.value;else s.nextChannel=data.value;
 }
 else if(action==="selection-mode"&&["queue","rotate"].includes(data.value))s.nextSelectionMode=data.value;
 else if(action==="penalty-taker"&&(data.value==="auto"||nextLineup(s).some(p=>p.id===data.value)))s.nextPenaltyTaker=data.value==="auto"?null:data.value;
 else if(action==="camera"&&["tv","tactics"].includes(data.value))s.camera=data.value;
 else if(action==="interval"&&["magazine","clock"].includes(data.value))s.interval=data.value;
 else if(action==="sound"&&typeof data.enabled==="boolean")s.sound=data.enabled;
 else if(action==="reset-team")resetTeam(s);
 else if(action==="demo-half"){
  next(s,now);if(!reserve(s))s.bench=[regulars[12].id];while(s.minute<45)tick(s,s.minute+1,now);s.queue=[];s.pop=null;
 }
 else if(action==="pause"&&["pause","spill"].includes(s.phase)){
  // Resolve elapsed minutes before pinning the frame the operator actually saw.
  if(!s.paused){update(s,now);if(s.phase==="slutt")return true}
  if(s.paused){s.stamp=now-s.offset;if(s.phase==="pause")s.poll=now+(s.pollLeft??35000)}else{s.offset=bound(now-s.stamp,0,minuteLength(s));if(s.phase==="pause")s.pollLeft=Math.max(0,s.poll-now)}s.paused=!s.paused}
 else if(action==="step"&&["pause","spill"].includes(s.phase)){if(s.phase==="pause")resumeHalf(s,now);else{const end=[45,90,...(s.id===46&&s.baseline!=="ny"?[60]:[]),...fixturePlan(s).map(c=>c[0])].sort((a,b)=>a-b).find(m=>m>s.minute)||90;while(s.minute<end&&s.phase==="spill")tick(s,s.minute+1,now)}}
 else if(action==="next")next(s,now);
 else if(action==="finish"&&s.phase!=="førkamp")fulltime(s,now);
 else if(action==="delay")s.next+=300000;
 else if(action==="corner"&&corners.includes(data.value)&&s.phase!=="slutt"&&s.minute<(fixturePlan(s).find(c=>c[3]==="corner")?.[0]??90)-3)s.corner=data.value;
 else if(action==="level"){const p=s.people[data.id];if(!p)return false;grant(s,p,threshold(p.level)-p.xp,now)}
 else if(action==="dismiss"){s.pop=null;s.queue=[]}
 else if(action==="layout"&&["Auto","Kamp","Kompakt","Tabell"].includes(data.value))s.overlay=data.value;
 else return false;return true;
}
return {reserveRoom,selectionOrder,looks,clubDossier,channelBallot,nextLineup,programme,roundStars,scoreLine,grounds,groundInfo,secondClubHosts,venueFixture,formationBallot,currentTable,careerDirectory,careerProfile,campaignSeason,seasonLeaders,pairings,seasonBook,competitionTable,liveRound,encodeState,decodeState,roundCount,openPlay,matchday,matchReport,fixtureConfig,currentReport,rivalSquad,fixturePlan,reserve,subCounts,newCampaign,newRehearsal,nextOpponent,fixtureChances,clubs,roster,roles,tactics,corners,roomKey,keys,abbr,posShort,weights,regulars,hash,rng,rating,tier,makePlayer,threshold,award,migrate,clone,lookup,player,lineup,standings,chat,control,update,updateKind,seconds,air};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=SFC;

