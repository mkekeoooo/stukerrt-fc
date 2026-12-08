"use strict";
// A fixture's two halves have independent seeds. A halftime decision can change
// the second half without rerolling anything a viewer has already seen.
const SFCMatchday=(()=>{
 const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const formations={
  "4-3-3":{name:"4-3-3",idea:"Vingene holder bredden. Indreløperne kan komme etter rundt spissen.",
   positions:[[5,50],[26,13],[22,36],[22,64],[26,87],[37,48],[47,67],[50,32],[62,12],[64,48],[62,88]],
   duties:["Keeper","Venstreback","Midtstopper","Midtstopper","Høyreback","Anker","Indreløper","Indreløper","Venstreving","Spiss","Høyreving"],
   press:0,width:0,direct:0,central:0,outlets:1,cover:0},
  "4-2-3-1":{name:"4-2-3-1",idea:"To spillere skjermer midten. Tieren søker rommet mellom motstanderens ledd.",
   positions:[[5,50],[27,14],[22,36],[22,64],[27,86],[37,38],[38,62],[56,50],[58,17],[69,50],[58,83]],
   duties:["Keeper","Venstreback","Midtstopper","Midtstopper","Høyreback","Ballvinner","Dyp playmaker","Tier","Venstrekant","Spiss","Høyrekant"],
   press:-.05,width:-.06,direct:-.13,central:1,outlets:0,cover:1},
  "3-4-2-1":{name:"3-4-2-1",idea:"Vingbackene gir bredde. To offensive midtbanespillere kombinerer bak spissen.",
   positions:[[5,50],[43,8],[23,28],[23,72],[43,92],[20,50],[43,62],[43,38],[58,33],[68,50],[58,67]],
   duties:["Keeper","Venstre vingback","Venstre stopper","Høyre stopper","Høyre vingback","Sentral stopper","Sentral midtbane","Sentral midtbane","Venstre tier","Spiss","Høyre tier"],
   press:.08,width:.12,direct:.05,central:.5,outlets:.6,cover:-.5},
  "4-4-2":{name:"4-4-2",idea:"To spisser truer bakrommet. Kantene faller tilbake i en firer uten ball.",
   positions:[[5,50],[24,12],[21,36],[21,64],[24,88],[40,39],[41,61],[65,62],[45,13],[67,38],[45,87]],
   duties:["Keeper","Venstreback","Midtstopper","Midtstopper","Høyreback","Sentral midtbane","Sentral midtbane","Andre spiss","Venstre midtbane","Spiss","Høyre midtbane"],
   press:.03,width:.04,direct:.18,central:-1,outlets:1.2,cover:0}
 };
 function formationFor(config,side,half){
  if(!config.tacticalVersion||config.movementVersion<5)return null;
  const club=side?config.opp:config.homeClub||0;
  const code=club?["4-2-3-1","3-4-2-1","4-3-3","4-4-2"][(club*7+Math.floor(club/4))%4]:
   (half===0?config.firstFormation:config.formation)||config.formation;
  return formations[code]||formations["4-3-3"];
 }
 function dutyRole(code,slot){
  if(slot===0)return "Keeper";
  if(code==="3-4-2-1"&&slot===5)return "Stopper";
  if(code==="4-4-2"&&slot===7)return "Spiss";
  if(code==="3-4-2-1"&&(slot===8||slot===10))return "Midtbane";
  return ["Keeper","Back","Stopper","Stopper","Back","Midtbane","Midtbane","Midtbane","Kant","Spiss","Kant"][slot];
 }
 const channels={auto:"Fritt spill",left:"Venstre kant",middle:"Gjennom midten",right:"Høyre kant"};
 function channelFor(config,side,half){
  if(side||config.homeClub)return "auto";
  return (half?config.channel:config.firstChannel)||"auto";
 }
 function matchStyle(config,side,half){
  const club=side?config.opp:config.homeClub||0;
  const style=identity(club,side||!half?"Balansert":config.tactic);
  const shape=formationFor(config,side,half);
  return shape?{...style,channel:channelFor(config,side,half),direct:cap(style.direct+shape.direct,.1,.97),width:cap(style.width+shape.width,.14,.95),press:cap(style.press+shape.press,.14,.95)}:style;
 }
 const playerProfiles={
  creator:["Pasningsspiller","Søker støtte og pasninger gjennom ledd."],
  runner:["Bakromsløper","Starter tidlig når laget vinner ballen."],
  carrier:["Ballfører","Utfordrer nærmeste forsvarer med ballen i beina."],
  finisher:["Avslutter","Søker rom foran mål når ballen går ut på kanten."],
  target:["Oppspillspunkt","Møter ballen og legger av til en medspiller."],
  marker:["Ballvinner","Støter fram for å bryte pasninger."],
  distributor:["Spillende keeper","Leter etter et presist oppspill etter redning."],
  keeper:["Strekkeeper","Har sin styrke i duellene på streken."]
 };
 function playerStyle(p){
  const a=p.attrs;
  const values=p.role==="Keeper"?{distributor:a.Utspark+.1*a.Pasning,keeper:a.Refleks*.56+a.Grep*.44+.1*a.Plassering}:
   {creator:a.Pasning+(p.role==="Midtbane"?4:0),runner:a.Fart+(p.role==="Kant"?2:0),carrier:a.Dribling+(p.role==="Kant"?3:0),
    finisher:a.Skudd+(p.role==="Spiss"?3:0),target:a.Fysikk+(p.role==="Spiss"?2:-7),marker:a.Forsvar+(p.role==="Stopper"||p.role==="Back"?3:-5)};
  const key=Object.keys(values).reduce((best,k)=>values[k]>values[best]?k:best);
  return {key,name:playerProfiles[key][0],description:playerProfiles[key][1]};
 }
 const styles=[
  ["Ballbesittelse",0.30,0.46,0.46],["Høyt press",0.65,0.86,0.55],
  ["Vingspill",0.52,0.53,0.91],["Kontringer",0.88,0.32,0.55]
 ];
 function identity(club,tactic="Balansert"){
  const [name,direct,press,width]=club===0?styles[0]:styles[(club*7+Math.floor(club/4))%styles.length];
  const shift=club===0?(tactic==="Offensiv"?.22:tactic==="Defensiv"?-.20:0):0;
  return {name:club===0?tactic:name,direct:cap(direct+shift,.14,.95),press:cap(press+shift,.14,.95),width,line:cap(.46+shift+(press-.46)*.5,.18,.78)};
 }
 function closingStyle(style,margin,minute){
  if(minute<72||margin===0)return style;
  const intensity=Math.min(1,(minute-70)/16),push=Math.sign(-margin)*intensity;
  return {...style,direct:cap(style.direct+push*.21,.12,.98),press:cap(style.press+push*.18,.12,.98),line:cap(style.line+push*.14,.16,.82),chasing:push>0,protecting:push<0};
 }
 function pick(items,weights,draw){
  let ticket=draw*weights.reduce((sum,n)=>sum+n,0);
  for(let i=0;i<items.length;i++){ticket-=weights[i];if(ticket<=0)return items[i]}
  return items.at(-1);
 }
 // Both clubs use the same curve. The first few rating points keep their full
 // effect; a large advantage still grows without deciding nearly every fixture.
 function skillEdge(difference,scale,balanceVersion){
  if(balanceVersion!==1)return difference;
  return .05*difference+.95*difference/Math.hypot(1,difference/scale);
 }
 function midfield(xi){
  let total=0;
  for(let i=1;i<11;i++){
   const a=xi[i].attrs;
   total+=.31*a.Pasning+.17*a.Dribling+.14*a.Fart+.20*a.Forsvar+.10*a.Fysikk;
  }
  return total/10+.08*xi[0].attrs.Utspark;
 }
 // The scoreboard converts field seconds into match minutes at a fixed ratio.
 const secondsPerMinute=fixture=>fixture?.movementVersion>=4?2:6;
 function opportunityMinutes(random,half,tempo,compact){
  if(compact){
   // Budget enough real time to get through midfield and to restart after a goal.
   const count=4+Number(random()<.45+tempo*.28),spacing=7;
   const gaps=Array(count+1).fill(0),spare=41-7-(count-1)*spacing;
   for(let i=0;i<spare;i++)gaps[Math.floor(random()*gaps.length)]++;
   let minute=half*45+7+gaps[0];
   return Array.from({length:count},(_,i)=>{if(i)minute+=spacing+gaps[i];return minute});
  }
  const count=5+[0,1,2,3].filter(()=>random()<.58).length+tempo;
  // Leave time after each attempt for the save, restart and next attack.
  const gaps=Array(count+1).fill(0),spare=42-(count-1)*3-2;
  for(let i=0;i<spare;i++)gaps[Math.floor(random()*gaps.length)]++;
  let minute=half*45+2+gaps[0];
  return Array.from({length:count},(_,i)=>{if(i)minute+=3+gaps[i];return minute});
 }
 const patterns=["through","counter","cutback","cross","distance","corner","freeKick"];
 const patternNames={through:"Gjennomspill",counter:"Kontring",cutback:"Innlegg langs bakken",cross:"Innlegg",distance:"Langskudd",corner:"Corner",freeKick:"Frispark",rebound:"Retur i feltet"};
 patternNames.penalty="Straffespark";
 const finishNames={goal:"Mål",save:"Redning",block:"Blokkering",post:"Stolpetreff",wide:"Utenfor"};
 const penaltySpot=[100-11/1.05,50];
 function penaltyKick(shooter,keeper,aim,dive,high,timing,draw){
  const kick=shooter.attrs,g=keeper.attrs,placed=aim===0?0:1;
  const accuracy=cap(.94+(kick.Skudd-60)*.0021+(kick.Pasning-60)*.0008+(timing-.6)*.18-(high?.065:0)+(placed?0:.027),.64,.995);
  const cover=dive===aim?cap(.62+(g.Refleks-60)*.003+(g.Rekkevidde-60)*.002-(kick.Skudd-60)*.002-(timing-.6)*.16-(high?.075:0),.24,.87):
   aim===0?.105:.019;
  const result=draw[0]>accuracy?(draw[1]<.16?"post":"wide"):draw[2]<cover?"save":"goal";
  const y=50+(aim||((draw[3]<.5)?-1:1))*(result==="wide"?7+draw[3]*3:result==="post"?5.46:placed?3.2+draw[3]*1.8:draw[3]*1.1);
  return {result,targetY:y,probability:accuracy*(1-cover),accuracy,cover,aim,dive,high};
 }
 function bestPenaltyTaker(xi,preferred){
  const nominated=preferred?xi.findIndex(p=>p.id===preferred):-1;
  if(nominated>=0)return nominated;
  let best=1,value=-1;
  for(let i=1;i<xi.length;i++){
   const a=xi[i].attrs,rating=a.Skudd*.80+a.Pasning*.20;
   if(rating>value){best=i;value=rating}
  }
  return best;
 }
 function matchPenalty(config,minute,side,teams,draw,tools){
  const xi=teams[side],defence=teams[1-side],preferred=side||config.homeClub?null:config.penaltyTaker;
  const taker=bestPenaltyTaker(xi,preferred),aim=pick([-1,0,1],[.41,.15,.44],draw[2]);
  const shift=tools.rng(tools.hash("straffe/"+config.fixture+"/"+minute)),dive=pick([-1,0,1],[.425,.15,.425],shift());
  const high=shift()<.32,timing=.42+shift()*.42;
  const read=penaltyKick(xi[taker],defence[0],aim,dive,high,timing,[draw[6],draw[7],draw[8],draw[11]]);
  // The match report uses the pre-kick chance, before the goalkeeper commits.
  const probability=[-1,0,1].reduce((sum,d,i)=>sum+[.425,.15,.425][i]*penaltyKick(xi[taker],defence[0],aim,d,high,timing,[0,0,0,0]).probability,0);
  return [minute,!!side,read.result,"penalty",taker,{supplier:null,marker:draw[4]<.5?2:3,flank:draw[3]<.5?-1:1,header:false,recipe:null,probability,spot:penaltySpot.slice(),parry:false,targetY:read.targetY,variation:draw[12],aim,dive,high}];
 }
 function duelStatus(kicks){
  const score=[0,0],taken=[0,0];
  for(const k of kicks){taken[k.side]++;if(k.result==="goal")score[k.side]++}
  const left=taken.map(n=>Math.max(0,5-n));
  const regular=taken.every(n=>n<=5),equalTurns=taken[0]===taken[1];
  const decided=regular?(score[0]>score[1]+left[1]||score[1]>score[0]+left[0]):equalTurns&&score[0]!==score[1];
  return {score,taken,decided,winner:decided?Number(score[1]>score[0]):null,side:kicks.length%2,round:1+Math.floor(kicks.length/2)};
 }
 function duelSquad(xi,preferred){
  const first=bestPenaltyTaker(xi,preferred);
  const weight=p=>p.attrs.Skudd*.8+p.attrs.Pasning*.2;
  return [xi[first],...xi.filter((p,i)=>i!==first).sort((a,b)=>weight(b)-weight(a)||a.num-b.num)];
 }
 function duelAttempt(duel,choice,tools){
  const status=duelStatus(duel.kicks);
  if(status.decided)return null;
  const side=status.side,index=status.taken[side]%11,taker=duel.order[side][index],keeper=duel.keepers[1-side];
  const random=tools.rng(tools.hash("duell/"+duel.seed+"/"+duel.kicks.length));
  const aim=side?pick([-1,0,1],[.42,.16,.42],random()):choice.direction;
  const dive=side?choice.direction:pick([-1,0,1],[.42,.16,.42],random());
  const high=side?random()<.34:choice.high,timing=side?cap(.6+(random()-.5)*.24-(choice.timing-.55)*.32,.22,.93):choice.timing;
  const read=penaltyKick(taker,keeper,aim,dive,high,timing,Array.from({length:4},()=>random()));
  return {side,round:status.round,shooter:taker.name,keeper:keeper.name,takerId:taker.id,keeperId:keeper.id,aim,dive,high,timing:choice.timing,targetY:read.targetY,result:read.result};
 }
 function shotSpot(pattern,flank,variation,recipe){
  if(pattern==="corner"&&recipe==="Bakre stolpe")return [93,50-flank*(6+variation*3)];
  if(pattern==="corner"&&recipe==="Første stolpe")return [94,50+flank*(6+variation*3)];
  if(pattern==="freeKick")return [74+variation*6,50+flank*(5+variation*11)];
  if(pattern==="distance")return [71+variation*8,50+flank*(2+variation*16)];
  if(pattern==="through"||pattern==="counter")return [83+variation*8,50+flank*(6+variation*13)];
  return [87+variation*6,50-flank*(2+variation*11)];
 }
 function opportunities(config,tools){
  const {fixture,opp,home,away,firstHalf,tactic,corner}=config,homeClub=config.homeClub??0;
  const compact=config.movementVersion>=4;
  const events=[],score=[0,0];
  for(let half=0;half<2;half++){
   const random=tools.rng(tools.hash("matchday/2/"+fixture+"/"+opp+"/"+half));
   const xi=half===0&&firstHalf?firstHalf:home,homeStyle=matchStyle(config,0,half),awayStyle=matchStyle(config,1,half);
   const shapes=[formationFor(config,0,half),formationFor(config,1,half)];
   const edge=skillEdge(midfield(xi)-midfield(away),8,config.balanceVersion);
   const tempo=homeClub===0&&half?(tactic==="Offensiv"?1:tactic==="Defensiv"?-1:0):0;
   const minutes=opportunityMinutes(random,half,tempo,compact);
   for(const [index,minute] of minutes.entries()){
    // Draw independently of the chosen branch, so comparing a single card upgrade is meaningful.
    const r=Array.from({length:13},()=>random());
    const control=shapes[0]?(shapes[0].central-shapes[1].central)*.016:0;
    const homeEdge=config.movementVersion>=5&&Number.isInteger(config.venueSide)?(config.venueSide?-.013:.013):0;
    const visiting=r[0]>=cap(.50+edge*.0085+tempo*.022+control+homeEdge,.21,.79),attack=visiting?away:xi,defend=visiting?xi:away;
    const side=Number(visiting),margin=score[side]-score[1-side];
    if(config.movementVersion>=5&&config.lawVersion===1&&r[10]<.027&&minute>=9&&minute%45<=39){
     const chance=matchPenalty(config,minute,side,[xi,away],r,tools);
     events.push(chance);if(chance[2]==="goal")score[side]++;continue;
    }
    const style=closingStyle(visiting?awayStyle:homeStyle,margin,minute),opposing=closingStyle(visiting?homeStyle:awayStyle,-margin,minute);
    const weights=[1.25,.65+style.direct*1.35+Math.max(0,opposing.line-.4)*1.2,1.05+style.width*.65,.75+style.width*1.3,.85+Math.max(0,.5-opposing.line)*1.1,.85,.26];
    if(style.channel==="middle"){weights[0]*=1.75;weights[2]*=.74;weights[3]*=.57}
    if(style.channel==="left"||style.channel==="right"){weights[0]*=.74;weights[2]*=1.44;weights[3]*=1.45}
    const pattern=pick(patterns,weights,r[1]);
    const leftShare=style.channel==="left"?.76:style.channel==="right"?.24:.5;
    const flank=r[2]<leftShare?-1:1;
    const runners=pattern==="corner"?[2,3,6,9,10]:pattern==="distance"||pattern==="freeKick"?[5,6,7,8,9,10]:[6,7,8,9,10];
    const roleWeights=pattern==="corner"?[1,1,.6,2.1,.7]:runners.length===6?[.5,1.3,1.65,.85,1.2,.9]:[.42,.58,1.1,2.5,1.1];
    const formation=shapes[side];
    const finisher=pick(runners,runners.map((slot,i)=>{
     const depth=formation&&pattern!=="corner"?cap(1+(formation.positions[slot][0]-formations["4-3-3"].positions[slot][0])*.045,.4,2):1;
     return depth*roleWeights[i]*(attack[slot].attrs.Skudd+.45*(pattern==="corner"?attack[slot].attrs.Fysikk:attack[slot].attrs.Fart));
    }),r[3]);
    const cross=pattern==="cross"||pattern==="cutback"||pattern==="corner";
    const candidates=(cross?(flank<0?[8,1,7,10]:[10,4,7,8]):[7,6,5,8,10]).filter(s=>s!==finisher);
    const supplier=pick(candidates,candidates.map((s,i)=>attack[s].attrs.Pasning*(i===0?2.8:i===1?1.5:1)),r[4]);
    const marker=flank<0?3:2,back=defend[marker].attrs,keeper=defend[0].attrs;
    const shot=attack[finisher].attrs,feed=attack[supplier].attrs;
    const recipe=pattern==="corner"?(visiting?["Kort corner","Bakre stolpe","Første stolpe"][Math.floor(r[10]*3)]:corner):null;
    const header=pattern==="corner"||(pattern==="cross"&&r[5]<.68);
    const spot=shotSpot(pattern,flank,r[12],recipe);
    const base={through:.27,counter:.29,cutback:.27,cross:.15,distance:.075,corner:.14,freeKick:.10}[pattern];
    let attackSkill=shot.Skudd*.43+shot.Dribling*.16+shot.Fart*.17+feed.Pasning*.24;
    let defence=keeper.Refleks*.25+keeper.Plassering*.21+keeper.Rekkevidde*.13+keeper.Grep*.08+back.Forsvar*.20+back.Fart*.13;
    if(header){
     attackSkill=shot.Fysikk*.34+shot.Skudd*.34+feed.Pasning*.32;
     defence=keeper.Rekkevidde*.23+keeper.Grep*.19+keeper.Plassering*.14+back.Fysikk*.21+back.Forsvar*.23;
    }else if(pattern==="counter"){
     defence=.77*defence+.13*keeper.Fart+.10*defend[flank<0?4:1].attrs.Fart;
    }
    if(pattern==="freeKick")attackSkill=shot.Skudd*.76+shot.Pasning*.24;
    const space=formation?(pattern==="counter"?(formation.outlets-shapes[1-side].cover)*.017:pattern==="through"?formation.central*.014:0):0;
    const tactical=(style.line-.46)*.055+(opposing.line-.46)*(pattern==="counter"?.12:-.025)+space;
    const radius=Math.hypot((100-spot[0])*1.05,(spot[1]-50)*.68);
    const reference=pattern==="freeKick"||pattern==="distance"?25:pattern==="through"||pattern==="counter"?17:12;
    const geometry=cap((reference-radius)*.007,-.055,.046);
    const probability=cap(base+skillEdge(attackSkill-defence,11,config.balanceVersion)*.009+tactical+geometry,.025,.69);
    const goal=r[6]<probability;
    const block=pattern==="distance"?.28:pattern==="through"||pattern==="counter"?.08:.18;
    const miss=cap(.29-(shot.Skudd-60)*.004+(pattern==="distance"?.10:0),.13,.46);
    let result="goal";
    if(!goal)result=r[7]<block?"block":r[7]<block+miss?(r[8]<.105?"post":"wide"):"save";
    const info={
     supplier:pattern==="freeKick"?null:supplier,marker,flank,header,recipe,probability,spot,
     parry:result==="save"&&r[10]<cap(.37+(shot.Skudd-keeper.Grep)*.008+(pattern==="distance"?.14:0),.15,.66),
     targetY:50+(r[9]<.5?-1:1)*(result==="wide"?7.2+r[11]*5:result==="post"?5.46:1.1+r[11]*3.85),
     variation:r[12]
    };
    events.push([minute,visiting,result,pattern,finisher,info]);
    if(result==="goal")score[side]++;
    const nextMinute=minutes[index+1]??(half+1)*45;
    if((info.parry||result==="post")&&nextMinute-minute>=(compact?8:5)){
     const chance=secondBall(config,minute,visiting,finisher,attack,defend,info,tools);
     if(chance){info.reboundSlot=chance[4];events.push(chance);if(chance[2]==="goal")score[side]++}
    }
   }
  }
  const late=tools.rng(tools.hash("sistecorner/"+fixture+"/"+opp));
  if(Math.abs(score[0]-score[1])===1&&events.at(-1)[0]<=(config.movementVersion>=4?82:85)&&late()<.35){
   const side=Number(score[0]>score[1]),attack=side?away:home,defend=side?home:away,flank=late()<.5?-1:1;
   const previous=events.at(-1);
   // The keeper can move up during a sustained attack. A goal and the
   // following centre kick bring him back to his own end before the corner.
   const alreadyAttacking=Number(previous[1])===side&&previous[2]!=="goal"&&previous[3]!=="corner";
   const available=alreadyAttacking?22:(88-previous[0])*2-(previous[2]==="goal"?3.65:2.1)-1.6;
   const keeperUp=!(config.movementVersion>=8)||available*(4.7+attack[0].attrs.Fart*.041)*.82>=87;
   const slot=keeperUp?pick([0,2,3,9],[1,1.3,1.3,2.1],late()):pick([2,3,9],[1.3,1.3,2.1],late());
   const supplier=flank<0?8:10,marker=flank<0?3:2;
   const a=attack[slot].attrs,b=defend[marker].attrs,g=defend[0].attrs;
   const aerial=slot===0?.44*a.Rekkevidde+.25*a.Plassering:.38*a.Fysikk+.31*a.Skudd;
   const p=cap(.17+skillEdge(aerial+.31*attack[supplier].attrs.Pasning-.28*b.Forsvar-.25*b.Fysikk-.29*g.Rekkevidde-.18*g.Grep,11,config.balanceVersion)*.009,.045,.58);
   const result=late()<p?"goal":pick(["save","wide","post","block"],[.48,.29,.035,.195],late());
   const v=late(),recipe="Bakre stolpe";
   events.push([config.movementVersion>=4?88:89,Boolean(side),result,"corner",slot,{supplier,marker,flank,header:true,keeperUp,probability:p,recipe,spot:shotSpot("corner",flank,v,recipe),parry:false,
    targetY:50+(late()<.5?-1:1)*(result==="post"?5.46:result==="wide"?8+late()*3:1.2+late()*3.5),variation:v}]);
  }
  return events;
 }
 function secondBall(config,minute,visiting,finisher,attack,defend,first,tools){
  const draw=tools.rng(tools.hash("retur/"+config.fixture+"/"+config.opp+"/"+minute));
  const candidates=[9,8,10,6,7],runner=pick(candidates,candidates.map(s=>(s===finisher?.62:s===9?1.5:1)*(attack[s].attrs.Fart+attack[s].attrs.Dribling)),draw());
  const a=attack[runner].attrs,defender=defend[first.marker].attrs,keeper=defend[0].attrs;
  const win=cap(.29+skillEdge(.55*a.Fart+.45*a.Fysikk-.50*defender.Forsvar-.50*defender.Fart,8,config.balanceVersion)*.008,.12,.58);
  if(draw()>=win)return null;
  const flank=first.targetY<50?-1:1,v=draw(),spot=[91+v*3,50+flank*(7+v*9)];
  const probability=cap(.34+skillEdge(.56*a.Skudd+.27*a.Dribling+.17*a.Fysikk-.40*keeper.Refleks-.25*keeper.Plassering-.35*defender.Forsvar,11,config.balanceVersion)*.009,.12,.67);
  const result=draw()<probability?"goal":pick(["save","block","wide","post"],[.50,.24,.24,.02],draw());
  const targetY=50+(draw()<.5?-1:1)*(result==="post"?5.46:result==="wide"?7.3+draw()*3:1.2+draw()*3.5);
  return [minute+(config.movementVersion>=4?2:1),visiting,result,"rebound",runner,{supplier:null,marker:first.marker,flank,header:false,recipe:null,probability,spot,parry:false,targetY,variation:v,parent:minute,parentResult:first.parry?"save":"post"}];
 }
 return {channels,dutyRole,playerStyle,duelStatus,duelSquad,duelAttempt,penaltyKick,bestPenaltyTaker,penaltySpot,identity,formations,formationFor,matchStyle,closingStyle,opportunities,patternNames,finishNames,pick,secondsPerMinute};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=SFCMatchday;

"use strict";
// Coordinates use pitch length and width percentages. Distances use metres on a 105 × 68 pitch.
function SFCOpenPlay(config,tools){
 const {fixture,opp,home,away,firstHalf,tactic,events}=config;
 const minuteSeconds=tools.matchday.secondsPerMinute(config),halfSeconds=45*minuteSeconds;
 const livePace=config.movementVersion>=4;
 const continuousRestarts=config.movementVersion>=5;
 const pressingGame=config.movementVersion>=6;
 const keeperGame=config.movementVersion>=7;
 const touchGame=config.movementVersion>=8;
 const combinations=config.movementVersion>=2,keeperDistribution=config.movementVersion>=3;
 const bases=[[5,50],[26,13],[22,36],[22,64],[26,87],[37,48],[47,67],[50,32],[62,12],[64,48],[62,88]];
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const distance=(a,b)=>Math.hypot((a[0]-b[0])*1.05,(a[1]-b[1])*.68);
 const rotate=([x,y])=>[100-x,100-y];
 const orient=(p,visiting)=>visiting?rotate(p):p.slice();
 const halfway=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 const slot=(i)=>i%11;
 const frames=[];
 let half=0,now=0,owner=7,positions,ball,random,homeXI,styles,normalStyles,shapeCenter,formations;
 const liveScore=[0,0];
 let priorPasser=-1,passesInPossession=0,recentCarry=0,nextCombination=0,lastThrow=-30;
 let lastLoss=null,profiles=[],nextDuel=0;
 const sideOf=i=>i>=11?1:0;
 const onSide=(side,j)=>side*11+j;
 const cornersAhead=continuousRestarts?events.filter(e=>e[3]==="corner").map(e=>({
  time:e[0]*minuteSeconds,half:e[0]>45?1:0,side:Number(e[1]),flank:e[5].flank,
  taker:onSide(Number(e[1]),e[5].supplier),keeperUp:e[5].keeperUp,
  outlet:e[5].recipe==="Kort corner"?onSide(Number(e[1]),cornerOutlet(e[5].flank,e[5].supplier,e[4])):-1
 })):[];
 const card=i=>(sideOf(i)?away:homeXI)[slot(i)];
 const field=(i,x,y)=>orient([x,y],sideOf(i));
 const foot=(p,side)=>[p[0]+(side?-1:1)*.86,p[1]+.55];
 function cornerOutlet(flank,taker,shooter){
  return (flank<0?[8,1,7,6]:[10,4,6,7]).find(j=>j!==taker&&j!==shooter);
 }
 function lane(a,b,p){
  const dx=(b[0]-a[0])*1.05,dy=(b[1]-a[1])*.68;
  const t=clamp(((p[0]-a[0])*1.05*dx+(p[1]-a[1])*.68*dy)/(dx*dx+dy*dy||1),0,1);
  const point=halfway(a,b,t);
  return {point,t,dist:distance(p,point)};
 }
 function nearest(p,side,fieldPlayers=true){
  let best=-1,gap=Infinity;
  for(let j=fieldPlayers?1:0;j<11;j++){
   const i=onSide(side,j),d=distance(p,positions[i]);if(d<gap){gap=d;best=i}
  }
  return {id:best,gap};
 }
 function resetPositions(){
  positions=[...(formations[0]?.positions||bases).map(p=>p.slice()),...(formations[1]?.positions||bases).map(rotate)];
 }
 function secondLastDefender(side){
  const depths=positions.slice(11*(1-side),11*(2-side)).map(p=>side?100-p[0]:p[0]);
  return depths.sort((a,b)=>b-a)[1];
 }
 function beyondLineAtRelease(pass,side){
  // The receiving run can cross the line while the passer takes a touch.
  // Use the instant of the kick and keep marginal, sub-metre calls onside.
  const depth=i=>{
   const x=pass.positions[i][0]+(pass.next[i][0]-pass.positions[i][0])*pass.release;
   return side?100-x:x;
  };
  let first=0,second=0;
  for(let j=0;j<11;j++){
   const x=depth(onSide(1-side,j));
   if(x>first){second=first;first=x}else if(x>second)second=x;
  }
  const kickOffset=Math.sign(pass.to[0]-pass.from[0])*(side?-1:1)*.86;
  return depth(pass.id)>Math.max(50,depth(pass.previousOwner)+kickOffset,second)+1;
 }
 function desired(i,target,inPossession,pressers){
  const side=sideOf(i),j=slot(i),style=styles[side],b=orient(target,side),base=bases[j];
  const onBall=side===inPossession,progress=b[0],nearSide=(b[1]<50?-1:1);
  const laneSign=base[1]<45?-1:base[1]>55?1:0;
  const sameWing=laneSign===nearSide,depth=(progress-50)*.40;
  let x=base[0]+depth+(style.line-.46)*15,y=base[1]+(b[1]-50)*.18;
  if(j===0){
   x=onBall?clamp(progress*.14,4,14):clamp(2+progress*.105,2.1,10);
   y=50+(b[1]-50)*(onBall?.12:.23);
  }else if(onBall){
   if(j===1||j===4){
    x+=sameWing?7+style.width*12:3;y=50+laneSign*(35+style.width*6);
   }else if(j===2||j===3){x=Math.min(x,progress-9);y=base[1]+(b[1]-50)*.12}
   else if(j===5){x=clamp(progress-16,23,65);y=clamp(50+(b[1]-50)*.40,26,74)}
   else if(j===6||j===7){
    x=clamp(progress+(sameWing?-3:8)+(style.direct-.5)*8,36,82);
    y=clamp(b[1]*.45+base[1]*.55+(sameWing?-nearSide*8:0),16,84);
   }else if(j===9){
    x=clamp(progress+14+style.direct*7,53,92);y=50+nearSide*(progress>66?9:-6);
   }else{
    x=clamp(progress+(sameWing?13:18),49,93);
    y=progress>69&&!sameWing?50+laneSign*13:50+laneSign*(31+style.width*10);
   }
  }else{
   const line=clamp(progress-10+style.press*4,9,47);
   if(j>=1&&j<=4){x=line+(j===1||j===4?2:0);y=50+(base[1]-50)*.78+(b[1]-50)*.28}
   else if(j<=7){x=line+9+(j===5?0:4);y=50+(base[1]-50)*.73+(b[1]-50)*.31}
   else{x=line+20+(j===9?5:0);y=50+(base[1]-50)*.56+(b[1]-50)*.22}
   if(i===pressers[0]){
    x=progress-2.0-style.press;y=b[1]+(base[1]<b[1]?-1:1)*1.8;
   }else if(i===pressers[1]){
    x=progress-7.5;y=b[1]*.72+50*.28+(base[1]<50?-3:3);
   }
  }
  const shape=formations[side];
  if(shape&&j&&i!==pressers[0]&&i!==pressers[1]){
   const assigned=shape.positions[j];
   x+=(assigned[0]-base[0])*(onBall?.83:.79);
   y+=(assigned[1]-base[1])*(onBall?.82:.74);
   if(shape.name==="3-4-2-1"&&j===5){x=onBall?clamp(progress-27,14,55):clamp(progress-10,9,47);y=50+(b[1]-50)*.18}
  }
  if(pressingGame&&j){
   const profile=profiles[i],transition=lastLoss&&now-lastLoss.at<4.2;
   if(onBall&&j>=5){
    if(profile==="runner"&&transition)x+=5.5;
    if(profile==="target"&&j>=8&&progress<70)x-=4;
    if(profile==="finisher"&&progress>72)y+=(50-y)*.20;
    if(profile==="creator"&&i!==owner&&distance(positions[i],target)<12)y+=base[1]>50?3:-3;
   }else if(!onBall&&transition&&side===lastLoss.side&&style.press>.48){
    if(i===pressers[0]){x=progress-.7;y=b[1]+(y>b[1]?1:-1)*.7}
    else if(i===pressers[1]){x=progress-4.3;y=b[1]+(50-b[1])*.28}
    else if(j<=4){x-=1.4;y=50+(y-50)*.92}
   }
  }
  return field(i,clamp(x,j===0?1:3,97),clamp(y,3.8,96.2));
 }
 function movement(kind,id,target,seconds,options,formationTarget){
  const attacking=options.attacking??sideOf(owner),defending=1-attacking;
  const markers=Array.from({length:10},(_,i)=>onSide(defending,i+1)).sort((a,b)=>distance(positions[a],target)-distance(positions[b],target));
  const upcoming=cornersAhead.find(c=>c.half===half&&c.time>now&&c.time-now<=22);
  const result=positions.map((p,i)=>{
   const pressing=i===markers[0]||i===markers[1];
   let goal=options.runs?.[i]||desired(i,pressing?target:formationTarget,attacking,markers);
   if(upcoming&&i!==id&&i!==owner&&!options.runs?.[i]){
    const until=upcoming.time-now;
    if(i===upcoming.taker){
     // Keep a wide outlet available as the attack develops. The corner taker
     // can then follow the clearance towards the flag at ordinary running pace.
     const progress=clamp((22-until)/12,0,1);
     goal=halfway(goal,orient([74+25*progress,upcoming.flank<0?3:97],upcoming.side),.65+.35*progress);
    }else if(i===upcoming.outlet){
     const progress=clamp((20-until)/11,0,1);
     goal=halfway(goal,orient([91,upcoming.flank<0?10:90],upcoming.side),progress);
    }else if(upcoming.keeperUp&&slot(i)===0&&sideOf(i)===upcoming.side){
     goal=orient([90,upcoming.flank<0?58:42],upcoming.side);
    }
   }
   if(i===id)goal=target;
   const a=card(i).attrs,isFresh=half===1&&sideOf(i)===0&&firstHalf&&home[slot(i)].id!==firstHalf[slot(i)].id;
   const elapsed=isFresh?now-halfSeconds:now;
   const recovery=1-clamp(elapsed/(2*halfSeconds),0,1)*clamp((92-a.Fysikk)/260,.025,.17);
   const keeperJoining=touchGame&&upcoming?.keeperUp&&slot(i)===0&&sideOf(i)===upcoming.side;
   const urgent=i===id||options.runs?.[i]||i===markers[0]||i===markers[1]||keeperJoining;
   const pace=(urgent?4.7+a.Fart*.041:2.9+a.Fart*.030)*recovery;
   const dist=distance(p,goal),step=clamp(seconds*pace/(dist||1),0,1);
   return halfway(p,goal,step);
  });
  // Give a supporting teammate room to take a touch, even when two runs converge.
  for(let i=0;i<22;i++)for(let j=i+1;j<Math.floor(i/11)*11+11;j++){
   const d=distance(result[i],result[j]);
   if(d<2.1){
    const wall=options.wall;
    if(wall?.includes(i)&&wall.includes(j))continue;
    const move=i===id||j!==id&&wall?.includes(i)?j:i,other=move===i?j:i;
    const dy=result[move][1]-result[other][1];result[move][1]=clamp(result[move][1]+Math.sign(dy||j-i)*Math.min(1.8,2.1-d,livePace?seconds*1.35:Infinity),2,98);
   }
  }
  return result;
 }
 function passTechnique(kind,from,to,metres,meta){
  if(kind==="innlegg"||meta?.headDelivery||meta?.overhead||meta?.keeperSet||
     meta?.play==="keeperThrow"||meta?.play==="keeperRoll")return null;
  const passer=card(owner),passing=slot(owner)===0?passer.attrs.Utspark:passer.attrs.Pasning;
  const weight=clamp((passing-60)/40,-1,1);
  const side=sideOf(owner),driven=meta?.play==="cutback"||meta?.play==="through"||meta?.play==="counter";
  let lifted=kind==="langpasning"&&metres>20;
  if(metres>25&&!driven&&!lifted){
   for(let j=1;j<11;j++){
    const cover=lane(from,to,positions[onSide(1-side,j)]);
    if(cover.t>.18&&cover.t<.82&&cover.dist<2.6){lifted=true;break}
   }
  }
  if(lifted&&!driven)return {path:"loft",speed:clamp(17+metres*.10+weight,18,24),loft:clamp(metres*.37,8,19)};
  if(driven||metres>19)return {path:"drive",speed:clamp(13.5+metres*.13+weight,14,22),loft:.48};
  return {path:"roll",speed:clamp(8.7+metres*.30+weight*.65,9,15),loft:.14};
 }
 // One frame is one football action. The receiver meets the ball at the frame's final position.
 function add(kind,id,target,duration,mode,action,options={}){
  if(duration<.00001)return;
  const start=now,previousOwner=owner;
  if(livePace&&frames.at(-1)?.restart&&id!==owner){
   options={...options,runs:{...options.runs,[owner]:positions[owner]}};
  }
  if(livePace&&mode==="tackle")options={...options,runs:{...options.runs,[previousOwner]:target}};
  // The receiving run and its nearest markers react to this pass. The rest of
  // the team shifts its shape over real time as the ball travels across it.
  const formationTarget=livePace&&shapeCenter?halfway(shapeCenter,target,-Math.expm1(-duration/2.0)):target;
  const next=movement(kind,id,target,duration,options,formationTarget);
  const from=ball.slice();
  let to=options.ballEnd||foot(next[id],sideOf(id));
  if(livePace&&!options.ballEnd){
   const step=distance(positions[id],next[id]);
   // Offer the near foot to the arriving pass. A runner carries the ball ahead.
   const source=mode==="carry"?positions[id]:from;
   const sign=mode==="carry"?1:-1;
   const dx=(next[id][0]-source[0])*1.05,dy=(next[id][1]-source[1])*.68;
   const length=Math.hypot(dx,dy),reach=mode==="carry"?clamp(step*.24,.40,.96):.64;
   if(length>.1)to=[next[id][0]+sign*reach*dx/length/1.05,next[id][1]+sign*reach*dy/length/.68];
   if(mode==="carry"&&id===previousOwner){
    const held=[next[id][0]+from[0]-positions[id][0],next[id][1]+from[1]-positions[id][1]];
    const gap=distance(held,to);
    if(gap>duration*3)to=halfway(held,to,duration*3/gap);
   }
  }
  if(options.handOffset)to=[next[id][0]+options.handOffset[0],next[id][1]+options.handOffset[1]];
  const meters=distance(from,to);
  const keeperPass=keeperDistribution&&slot(previousOwner)===0&&mode==="pass";
  const kickStrength=keeperPass?clamp((card(previousOwner).attrs.Utspark-60)*.055,-1.7,2):0;
  const technique=touchGame&&mode==="pass"?passTechnique(kind,from,to,meters,options.meta):null;
  const speed=technique?.speed??((mode==="shot"?27:kind==="innlegg"?18:kind==="langpasning"?22:15.5)+kickStrength);
  const flight=clamp((meters+.8)/speed,Math.min(.18,duration*.75),duration*.91);
  // A long passing window includes the carrier's approach. Give that time a
  // football action rather than leaving the ball motionless before the kick.
  const quick=options.meta?.play==="layoff"||options.meta?.play==="oneTwo";
  const touchTime=.095;
  const passTime=touchTime+(Math.max(meters,distance(from,positions[id]))+.9)/speed;
  const restart=livePace&&frames.at(-1)?.restart;
  if(restart&&mode==="pass"&&!options.fixedRelease&&!(continuousRestarts&&options.meta?.headDelivery)&&duration-passTime>.42){
   const time=Math.max(.35,passTime),take=add(kind,id,target,time,mode,action,{...options,fixedRelease:touchTime/time});
   const receiver=positions[id],here=orient(receiver,sideOf(id)),pressure=nearest(receiver,1-sideOf(id));
   const run=clamp(duration-time,.35,2.1)*1.8;
   const advance=orient([clamp(here[0]+(pressure.gap>3?run:run*.45),2,97),clamp(here[1]+(here[1]<50?1:-1)*run*.36,3,97)],sideOf(id));
   add("fører",id,options.carryTarget||advance,duration-time,"carry","Tar med ballen fra dødballen",{runs:options.runs,meta:{play:"firstTouch"}});
   return take;
  }
  if(livePace&&quick&&mode==="pass"&&!options.fixedRelease&&duration-passTime>.30){
   // The wall player redirects with one touch. Give spare time to the runner
   // after the return ball so neither player has to wait to hit an event mark.
   const pass=add(kind,id,target,passTime,mode,action,{...options,fixedRelease:touchTime/passTime});
   add("fører",id,target,duration-passTime,"carry","Tar returen med seg i løpet",{runs:options.runs,meta:{play:"firstTouch"}});
   return pass;
  }
  if(livePace&&mode==="pass"&&previousOwner!==id&&!options.afterApproach&&!options.fixedRelease){
   const lead=duration-flight-.32;
   const last=frames.at(-1);
   if(lead>.58&&!last?.restart){
    const base=positions[previousOwner],dx=to[0]-base[0],dy=to[1]-base[1];
    const length=Math.max(1,distance(to,base));
    const distanceToCarry=Math.min(lead*(slot(previousOwner)?3.2:1.9),length*.32);
    const step=[clamp(base[0]+dx/length*distanceToCarry,1.8,98.2),clamp(base[1]+dy/length*distanceToCarry,2,98)];
    add("fører",previousOwner,step,lead,"carry","Tar med seg ballen i pasningsretningen",{
     attacking:options.attacking,runs:{...options.runs,[id]:target},meta:{play:"firstTouch"}
    });
    return add(kind,id,target,duration-lead,mode,action,{...options,afterApproach:true});
   }
  }
  let release=options.fixedRelease??(options.meta?.header ? .035 : 1-flight/duration);
  if(touchGame&&mode==="shot"&&options.handOffset&&!options.fixedRelease&&!options.meta?.header){
   // A late-reacting keeper may stop short of his original target. Reserve
   // the flight time to both ends of his reach before scheduling his reaction.
   const k=positions[options.meta.keeper],offset=options.handOffset;
   const range=Math.max(meters,distance(from,[k[0]+offset[0],k[1]+offset[1]]));
   release=Math.min(release,clamp(1-(range+1)/28/duration,.045,.85));
  }
  let keeperRead;
  if(options.meta?.keeperSet){
   const k=options.meta.keeper,attrs=card(k).attrs;
   const delay=clamp(.17-(attrs.Refleks-55)*.002,.08,.20);
   keeperRead=clamp(release+delay/duration,release,.98);
   const maxTravel=(1-keeperRead)*duration*(4.5+attrs.Fart*.032);
   const travel=distance(positions[k],next[k]);
   if(travel>maxTravel)next[k]=halfway(positions[k],next[k],maxTravel/travel);
   if(options.handOffset)to=[next[k][0]+options.handOffset[0],next[k][1]+options.handOffset[1]];
  }
  const frame={start,end:start+duration,type:kind,mode,id,previousOwner,positions,next,from,to,action,
   ...(keeperRead!=null?{keeperRead}:{}),...(technique?{passPath:technique.path,controlSkill:card(id).attrs.Dribling??card(id).attrs.Grep}:{}),
   release,loft:technique?.loft??options.loft??(kind==="innlegg"?24:kind==="langpasning"?17:mode==="shot"?8:2),
   curve:options.curve||0,edition:2,half,homeDir:1,...(livePace?{naturalTouch:true}:{}),...options.meta};
  if(pressingGame&&sideOf(id)!==sideOf(previousOwner)&&["tackle","pass","loose"].includes(mode)){
   const recovery=lastLoss?.side===sideOf(id)&&start-lastLoss.at<4.2&&styles[sideOf(id)].press>.48;
   frame.regain=!!recovery;lastLoss={at:frame.end,side:sideOf(previousOwner)};
  }
  frames.push(frame);shapeCenter=formationTarget;positions=next;ball=to;owner=id;now=frame.end;
  return frame;
 }
 function dead(kind,id,point,duration,action,incoming=positions,runs=null){
  if(pressingGame)lastLoss=null;
  const startBall=ball,continuous=continuousRestarts&&kind!=="avspark";
  owner=id;positions=positions.slice();positions[id]=point.slice();ball=livePace?point.slice():foot(point,sideOf(id));
  let ready=positions;
  if(livePace&&kind!=="avspark"){
   // The ball is dead, but runners still check their shoulders and find space.
   // Preserve the wall and the distance opponents must give the taker.
   const side=sideOf(id),markers=[];
   ready=positions.map((start,runner)=>{
    if(runner===id)return start;
    if(runs?.[runner])return runs[runner];
    const team=sideOf(runner),d=distance(start,point);
    let goal=desired(runner,point,side,markers);
    if(team!==side&&d<10){
     const x=start[0]-point[0],y=start[1]-point[1],length=Math.max(d,.01);
     goal=[point[0]+x*10/length,point[1]+y*10/length];
    }else if(kind==="frispark"&&team!==side&&d<14)return start;
    else if(kind==="corner"||kind==="frispark"){
     // Stay in the set-piece formation. The attacking runner shows for the
     // delivery as their marker tracks toward the near or far post.
     const area=orient(start,side);
     if(area[0]<75||slot(runner)===0)return start;
     goal=orient([clamp(area[0]+(team===side?1.4:.75),1,98),clamp(area[1]+(50-area[1])*.05,3,97)],side);
    }
    const step=Math.min(1,duration*1.65/(distance(start,goal)||1));
    const at=halfway(start,goal,step);
    return [clamp(at[0],1,99),clamp(at[1],1,99)];
   });
  }
  if(continuous){
   ready=ready.map((target,runner)=>{
    if(runner===id)return point;
    const start=incoming[runner],metres=distance(start,target);
    return halfway(start,target,Math.min(1,duration*4.6/Math.max(.001,metres)));
   });
  }
  frames.push({start:now,end:now+duration,type:kind,mode:"still",id,previousOwner:id,positions:continuous?incoming:positions,next:ready,from:continuous?startBall:ball,to:ball,action,restart:true,edition:2,half,homeDir:1,...(livePace?{naturalTouch:true}:{}),...(continuous?{restartPlacement:true}:{})});
  positions=ready;shapeCenter=point;
  now+=duration;priorPasser=-1;passesInPossession=0;recentCarry=0;
 }
 function kickOff(side,duration,caption){
  resetPositions();const starter=onSide(side,7);
  for(let i=0;i<22;i++)if(i!==starter){
   const a=orient(positions[i],sideOf(i));
   a[0]=Math.min(slot(i)>=8?46:47.5,a[0]);
   if(sideOf(i)!==side&&distance(a,[50,50])<9.5)a[0]=40;
   positions[i]=orient(a,sideOf(i));
  }
  positions[onSide(side,9)]=orient([47,54],side);
  if(!livePace){dead("avspark",starter,[50,50],duration,caption);return}
  const signal=Math.min(.40,duration*.38),partner=onSide(side,9);
  dead("avspark",starter,[50,50],signal,caption);
  add("pasning",partner,orient([46.5,54],side),duration-signal,"pass","Triller i gang fra midten",{fixedRelease:.16,loft:.45});
 }
 function passCandidates(){
  const side=sideOf(owner),other=1-side,here=positions[owner],p=orient(here,side),style=styles[side],options=[];
  const markers=[nearest(here,other).id,-1],opponents=positions.slice(other*11,other*11+11);
  const line=Math.max(50,p[0],secondLastDefender(side));
  for(let j=0;j<11;j++){
   const id=onSide(side,j);if(id===owner)continue;
   if(j===0&&(p[0]>54||slot(owner)===0))continue;
   const formation=desired(id,here,side,markers),current=positions[id];
   const aim=halfway(current,formation,.39);
   const ahead=(side?-1:1);aim[0]=clamp(aim[0]+ahead*(j>=8?3.5:j>=5?1.8:.35),2,97);
   const length=distance(here,aim);if(length<3||length>62)continue;
   let danger=Infinity,interceptor=-1,cutPoint=null,space=Infinity;
   opponents.forEach((opp,k)=>{
    space=Math.min(space,distance(opp,aim));const route=lane(here,aim,opp);
    if(route.t>.13&&route.t<.91&&route.dist<danger){danger=route.dist;interceptor=onSide(other,k);cutPoint=route.point}
   });
   const advance=(aim[0]-here[0])*ahead,ideal=13+style.direct*9;
   let weight=.8+clamp(advance,-21,25)*(.044+style.direct*.034)+Math.min(space,14)*.085+Math.min(danger,10)*.10-Math.abs(length-ideal)*.045;
   if(style.channel&&style.channel!=="auto"&&advance>-4&&p[0]>25){
    const idealY=style.channel==="left"?21:style.channel==="right"?79:50;
    weight+=.80-Math.abs(orient(aim,side)[1]-idealY)*.024;
   }
   if(id===priorPasser)weight-=.65;
   if(p[0]>65&&advance<0)weight+=.48;
   if(slot(owner)===0){
    if(j<=4)weight+=1.1;
    if(keeperDistribution)weight+=clamp((card(owner).attrs.Utspark-60)*.013,-.46,.51)*clamp((length-17)/12,-.55,2.1);
   }
   if(passesInPossession>=4&&advance>7)weight+=.48;
   if(style.protecting&&advance<2&&space>6)weight+=.65;
   if(style.chasing&&advance>8)weight+=.62;
   if(pressingGame){
    const who=profiles[owner],receiver=profiles[id],turn=lastLoss&&now-lastLoss.at<4.2;
    if(who==="creator"&&advance>7&&danger>3)weight+=.34;
    if(receiver==="runner"&&turn&&advance>4&&space>3)weight+=.68;
    if(receiver==="target"&&advance>4&&space<6)weight+=.24;
    if(who==="distributor"&&length>21&&danger>4)weight+=.34;
    if(turn&&space<3&&advance<2)weight-=.32;
   }
   const offside=orient(current,side)[0]>line+1.1;
   if(offside)weight-=3.9;
   options.push({id,aim,length,space,danger,interceptor,cutPoint,offside,weight:Math.exp(clamp(weight,-2.8,4)*1.36)});
  }
  return options;
 }
 function tryCombination(options,pressure,room){
  if(room<5.4||now<nextCombination||slot(owner)===0)return false;
  const side=sideOf(owner),sideSlot=slot(owner),here=orient(positions[owner],side);
  if(here[0]<27||here[0]>82||random()>.17)return false;
  const passer=owner,style=styles[side],offsideLine=Math.max(50,here[0],secondLastDefender(side));
  // A winger can hold the defender inside while the fullback overtakes on the touchline.
  const flank=sideSlot===8?-1:sideSlot===10?1:0;
  if(flank&&here[1]*flank>50*flank+11&&random()<.60+style.width*.22){
   const back=onSide(side,flank<0?1:4),start=orient(positions[back],side);
   const outside=flank<0?8:92,target=field(back,Math.min(94,here[0]+8),outside);
   if(start[0]<=here[0]+1&&distance(positions[back],target)<23&&nearest(target,1-side).gap>3.5){
    const level=field(back,Math.min(offsideLine-1.6,here[0]+1.8),outside);
    add("fører",passer,field(passer,here[0]+2,clamp(here[1]-flank*6,7,93)),1.6,"carry","Trekker backen innover",{runs:{[back]:level},meta:{play:"overlapRun"}});
    const atRelease=orient(positions[back],side)[0];
    if(atRelease<=Math.max(50,orient(positions[owner],side)[0],secondLastDefender(side))+.3){
     add("pasning",back,target,1.9,"pass","Slipper backen rundt på utsiden",{meta:{play:"overlap"}});
     passesInPossession++;priorPasser=passer;
    }
    recentCarry=0;nextCombination=now+11;return true;
   }
  }
  if(pressure.gap>10)return false;
  const support=options.filter(c=>slot(c.id)>0&&!c.offside&&c.length>=5&&c.length<17&&c.danger>2&&c.space>2.7&&orient(positions[c.id],side)[0]>here[0]-5);
  if(!support.length)return false;
  const wall=tools.matchday.pick(support,support.map(c=>c.weight),random());
  if(pressingGame&&room>=6.3&&tryThirdPlayer(wall,options,side,here,offsideLine))return true;
  const buddy=orient(positions[wall.id],side),laneSign=buddy[1]>here[1]?-1:1;
  const stride=clamp(7.1+(card(passer).attrs.Fart-48)*.09+random()*3.2,6,14);
  const target=field(passer,clamp(here[0]+stride,4,94),clamp(here[1]+laneSign*(2.5+random()*3),5,95));
  if(nearest(target,1-side).gap<2.8)return false;
  const check=field(passer,Math.min(offsideLine-1.1,here[0]+4),clamp(here[1]+laneSign*2.7,5,95));
  add("pasning",wall.id,wall.aim,1.35,"pass","Spiller opp og går selv",{runs:{[passer]:check},meta:{play:"wallFirst"}});
  const line=Math.max(50,orient(positions[wall.id],side)[0],secondLastDefender(side));
  const checked=orient(positions[passer],side)[0];
  if(checked<=line+.3){
   const path=positions.map((p,id)=>({id,...lane(positions[wall.id],target,p)}))
    .filter(x=>sideOf(x.id)!==side&&slot(x.id)!==0&&x.t>.15&&x.t<.9).sort((a,b)=>a.dist-b.dist)[0];
   const chance=path?clamp(.45-path.dist*.09+(card(path.id).attrs.Forsvar-card(wall.id).attrs.Pasning)*.008,.03,.64):0;
   if(path&&path.dist<3.6&&random()<chance){
    add("brudd",path.id,path.point,1.15,"pass","Leser veggspillet",{attacking:side});
    priorPasser=-1;passesInPossession=0;
   }else{
    add("pasning",passer,target,1.4,"pass","Får veggpasningen i steget",{meta:{play:"oneTwo",returnRun:true}});
    priorPasser=wall.id;passesInPossession+=2;
   }
  }else{priorPasser=passer;passesInPossession++}
  recentCarry=0;nextCombination=now+12;return true;
 }
 function tryThirdPlayer(wall,options,side,here,line){
  const feeder=owner;
  const runners=options.filter(c=>c.id!==wall.id&&!c.offside&&slot(c.id)>=5&&c.space>3.2&&distance(c.aim,wall.aim)<23&&Math.abs(c.aim[1]-wall.aim[1])>5&&orient(c.aim,side)[0]>=here[0]+1);
  if(!runners.length||random()>(profiles[feeder]==="creator"?.78:.49))return false;
  const third=tools.matchday.pick(runners,runners.map(r=>r.weight*(profiles[r.id]==="runner"?1.5:1)),random()),local=orient(third.aim,side);
  const check=orient([Math.min(line-1.1,local[0]),local[1]],side),target=orient([clamp(local[0]+4.2,3,95),clamp(local[1],5,95)],side);
  add("pasning",wall.id,wall.aim,1.42,"pass","Spiller opp på feilvendt medspiller",{runs:{[third.id]:check},meta:{play:"thirdStart"}});
  const legal=orient(positions[third.id],side)[0]<=Math.max(50,orient(positions[wall.id],side)[0],secondLastDefender(side))+.3;
  if(legal){
   const defenders=positions.map((p,id)=>({id,...lane(positions[wall.id],target,p)})).filter(d=>sideOf(d.id)!==side&&d.t>.17&&d.t<.85).sort((a,b)=>a.dist-b.dist);
   const cover=defenders[0];
   if(cover&&cover.dist<3.8&&random()<clamp(.50-cover.dist*.11+(card(cover.id).attrs.Forsvar-card(wall.id).attrs.Pasning)*.006,.06,.65)){
    add("brudd",cover.id,cover.point,1.3,"pass","Bryter pasningen mot tredjemann",{attacking:side,meta:{intended:third.id}});
    priorPasser=-1;passesInPossession=0;
   }else{
    add("pasning",third.id,target,1.55,"pass","Legger av til tredjemann i fart",{meta:{play:"thirdMan",link:feeder}});
    priorPasser=wall.id;passesInPossession+=2;
   }
  }else{priorPasser=feeder;passesInPossession++}
  nextCombination=now+11;recentCarry=0;return true;
 }
 function tryTakeOn(id,marker,room){
  const side=sideOf(id),here=orient(positions[id],side),a=card(id).attrs,b=card(marker.id).attrs;
  if(slot(id)===0||room<2.4||now<nextDuel||here[0]<27||marker.gap<1||marker.gap>6)return false;
  const risk=profiles[id]==="carrier"?.63:slot(id)>=8?.37:.16;
  if(random()>risk)return false;
  const flank=here[1]<40?1:here[1]>60?-1:(positions[id][1]<positions[marker.id][1]?-1:1);
  const draw=orient([clamp(here[0]+1,3,96),clamp(here[1]-flank*2.7,3,97)],side);
  const run=orient([clamp(here[0]+5.1,3,96),clamp(here[1]+flank*4.4,3,97)],side);
  add("finte",id,draw,.47,"carry","Viser ballen én vei",{runs:{[marker.id]:draw},meta:{play:"takeOn",duelist:id,challenger:marker.id}});
  const success=clamp(.47+(a.Dribling-b.Forsvar)*.012+(a.Fart-b.Fart)*.004+(a.Fysikk-b.Fysikk)*.002,.16,.82);
  if(random()<success){
   add("fører",id,run,1.18,"carry","Skjærer forbi forsvareren",{runs:{[marker.id]:draw},meta:{play:"takeOnWon",duelist:id,challenger:marker.id}});
   recentCarry++;priorPasser=-1;
  }else{
   add("takling",marker.id,halfway(positions[id],positions[marker.id],.43),.91,"tackle","Leser finta og vinner ballen",{attacking:side,meta:{play:"takeOnStopped",duelist:id,challenger:marker.id}});
   recentCarry=0;passesInPossession=0;priorPasser=-1;
  }
  nextDuel=now+5.4;return true;
 }
 function throwIn(side,point,room){
  const taker=nearest(point,side).id;
  dead("innkast",taker,point,.65,"Gjør klar til innkast");
  const targets=[];
  for(let j=1;j<11;j++){
   const id=onSide(side,j);if(id===taker)continue;
   const candidate=positions[id],d=distance(point,candidate);
   const free=nearest(candidate,1-side).gap;
   targets.push({id,cost:Math.abs(d-9)+Math.max(0,4-free)*1.6});
  }
  targets.sort((a,b)=>a.cost-b.cost);
  const partner=targets[0].id,target=positions[partner].slice();
  target[1]=clamp(target[1],5,95);
  const duration=Math.min(room-.65,clamp(distance(point,target)/12+.22,.72,2.1));
  add("kast",partner,target,duration,"pass","Kaster inn til en medspiller",{fixedRelease:.14,loft:6,meta:{overhead:true,play:"throwIn"}});
  lastThrow=now;
 }
 function touchlineDuel(side,here,pressure,room){
  const edge=(here[1]<50?here[1]:100-here[1])*.68;
  if(room<3.6||edge>11||pressure.gap>9||now-lastThrow<9||random()>.18)return false;
  const point=[clamp(here[0]+(side?-1:1)*2.1,2,98),here[1]<50?0:100];
  const deflects=pressure.gap<4.8&&random()<.58;
  const lastTouch=deflects?pressure.id:owner,winningSide=deflects?side:1-side,taker=nearest(point,winningSide);
  if(taker.gap>11)return false;
  if(deflects)add("takling",lastTouch,halfway(here,positions[lastTouch],.45),.51,"tackle","Stikker fram en fot ved sidelinja",{attacking:side});
  const time=clamp(distance(ball,point)/10,.35,.92);
  add("utspill",lastTouch,positions[lastTouch],time,"loose",deflects?"Taklingen går ut til innkast":"Touchen går over sidelinja",{ballEnd:point,loft:.65,runs:{[taker.id]:point}});
  throwIn(winningSide,point,room-time-(deflects?.51:0));return true;
 }
 // A cross or a through ball can belong to the keeper before it becomes a
 // shot. Compare reachable positions in metres and respect the penalty area.
 function tryKeeperIntervention(side,room){
  if(!keeperGame||slot(owner)===0||room<2.8)return false;
  const from=orient(ball,side);
  if(from[0]<43||from[0]>92)return false;
  const cross=from[0]>63&&Math.abs(from[1]-50)>19;
  if(!cross&&(from[0]>79||Math.abs(from[1]-50)>25))return false;
  const keeper=onSide(1-side,0),attrs=card(keeper).attrs,set=orient(positions[keeper],side);
  if(set[0]<83||Math.abs(set[1]-50)>26)return false;
  const depth=cross?Math.min(96,set[0]-1.8):clamp(set[0]-6.2,80,89);
  const local=[depth,50+(from[1]-50)*(cross?.24:.33)],target=orient(local,side);
  const distanceToBall=distance(ball,target);
  if(distanceToBall<10||distanceToBall>52)return false;
  // A wide delivery may be claimed only inside the box. A sweeper uses his feet.
  if(cross&&(depth<84.3||set[0]<84.3||Math.abs(local[1]-50)>29))return false;
  const flight=distanceToBall/(cross?16.5:18.5),windup=cross?.24:.20;
  const control=cross?.78:.32;
  if(flight+windup+control>room)return false;
  const line=Math.max(from[0],secondLastDefender(side))+1;
  let runner=-1,gap=Infinity;
  for(let j=1;j<11;j++){
   const id=onSide(side,j);
   if(id===owner||(!cross&&orient(positions[id],side)[0]>line))continue;
   const d=distance(positions[id],target);
   if(d<gap){runner=id;gap=d}
  }
  if(runner<0||gap>(cross?25:30))return false;
  const reach=distance(positions[keeper],target);
  const keeperTime=reach/(4.8+.027*attrs.Fart)+clamp(.24-(attrs.Plassering-50)*.002,.11,.26);
  if(keeperTime>flight+.12||gap/(4.9+card(runner).attrs.Fart*.032)<keeperTime-.2)return false;
  const chance=clamp((cross?.46:.34)+(attrs.Plassering-60)*.004,.16,.64);
  if(random()>chance)return false;
  const play=cross?"keeperClaim":"keeperSweep",duration=windup+flight;
  const arrival=add(cross?"innlegg":"gjennomspill",keeper,target,duration,"pass",
   cross?"Slår inn foran mål":"Slår i bakrommet",{
    attacking:side,runs:{[runner]:target},fixedRelease:windup/duration,loft:cross?21:2.1,
    ...(cross?{handOffset:[side?.25:-.25,0]}:{}),
    meta:{play,keeper,keeperSet:true,intended:runner,...(cross?{keeperAction:"claim",handHeight:16.5}:{})}
   });
  if(cross){
   add("sikrer",keeper,positions[keeper],control,"carry","Holder innlegget i fast grep",{
    meta:{keeper,keeperAction:"claim",handHeight:arrival.handHeight}
   });
  }else{
   const awayPoint=halfway(positions[keeper],orient([92,50],side),.25);
   add("fører",keeper,awayPoint,control,"carry","Tar med ballen vekk fra spissen",{meta:{play:"sweepControl"}});
  }
  passesInPossession=0;priorPasser=-1;recentCarry=0;return true;
 }
 function keeperOutlet(room){
  const held=frames.at(-1);
  if(!keeperGame||held?.type!=="sikrer"||slot(owner)!==0||room<1)return false;
  const quality=card(owner).attrs.Utspark;
  const options=passCandidates().filter(c=>c.space>2.8&&c.danger>2.4&&!c.offside&&c.length<24+(quality-55)*.17);
  const timed=options.map(c=>{
   const roll=c.length<16,windup=roll?.26:.39;
   const flight=c.length/(roll?11:16)+.08;
   return {c,roll,windup,time:windup+flight};
  }).filter(o=>o.time<room-.06);
  if(!timed.length)return false;
  const {c,roll,windup,time}=tools.matchday.pick(timed,timed.map(o=>o.c.weight),random());
  held.outlet=true;
  const keeper=owner,play=roll?"keeperRoll":"keeperThrow";
  add("pasning",c.id,c.aim,time,"pass",roll?"Triller ut til en ledig medspiller":"Kaster forbi første pressledd",{
   fixedRelease:windup/time,loft:roll?.62:7.8,runs:{[keeper]:positions[keeper]},meta:{play,keeper}
  });
  priorPasser=keeper;passesInPossession=1;recentCarry=0;return true;
 }
 function openAction(limit){
  if(now>=72*minuteSeconds)styles=normalStyles.map((s,side)=>tools.matchday.closingStyle(s,liveScore[side]-liveScore[1-side],now/minuteSeconds));
  const side=sideOf(owner),other=1-side,here=positions[owner],local=orient(here,side),a=card(owner).attrs;
  const pressure=nearest(here,other),style=styles[side],room=limit-now;
  if(room<.42){add("fører",owner,here,room,"carry","Holder på ballen");return}
  if(keeperOutlet(room)||tryKeeperIntervention(side,room))return;
  if(livePace&&touchlineDuel(side,here,pressure,room))return;
  if(pressingGame&&tryTakeOn(owner,pressure,room))return;
  if(livePace&&room>1.55&&pressure.gap<4.1){
   const last=frames.at(-1);
   if(last?.mode==="pass"&&last.id===owner&&sideOf(last.previousOwner)===side){
    const incoming=distance(last.from,last.to)/((last.end-last.start)*(1-last.release));
    const defender=card(pressure.id).attrs.Forsvar;
    const chance=clamp(.07+(defender-a.Dribling)*.004+(incoming-14)*.007+(3-pressure.gap)*.025,.015,.32);
    if(random()<chance){
     const loose=halfway(here,positions[pressure.id],.57);
     add("tungtouch",owner,here,.38,"loose","Førstetouchen går litt for langt",{ballEnd:loose,loft:.6,attacking:side});
     add("brudd",pressure.id,loose,.57,"loose","Snapper opp den løse ballen",{attacking:side,loft:.4,meta:{play:"pressWin"}});
     priorPasser=-1;passesInPossession=0;recentCarry=0;return;
    }
   }
  }
  const carryChance=clamp(.24+(a.Dribling-60)*.006+(pressure.gap-5)*.021-recentCarry*.21,.07,.63);
  const options=passCandidates().filter(c=>c.length/(c.length>31?21:17)+.25<room&&!(combinations&&c.offside&&room<5));
  if(combinations&&tryCombination(options,pressure,room))return;
  if(!options.length||(slot(owner)!==0&&random()<carryChance)){
   const sign=side?-1:1,step=clamp(pressure.gap*.7+3+random()*5,4,13);
   const target=[clamp(here[0]+sign*(local[0]>86?-2:step),3,96),clamp(here[1]+(here[1]-positions[pressure.id][1])*.18+(random()-.5)*7,4,96)];
   const duration=Math.min(room,1.35+random()*1.25);
   const take=pressure.gap<7.5&&random()<clamp(.34+(card(pressure.id).attrs.Forsvar-a.Dribling)*.012+styles[other].press*.13,.09,.69);
   const touchline=here[1]<10?0:here[1]>90?100:null;
   if(take&&touchline!==null&&room>3.7&&random()<.63){
    const point=[clamp(here[0]+sign*(random()*5-1),3,97),touchline];
    add("klarering",pressure.id,here,.72,"pass","Setter inn taklingen",{attacking:side});
    add("utspill",pressure.id,here,1.05,"loose","Ballen går over sidelinja",{ballEnd:point,attacking:other});
    const taker=nearest(point,side).id;
    if(livePace)throwIn(side,point,room-1.77);
    else dead("innkast",taker,point,1.12,"Innkast fra sidelinja");
   }else if(take){
    add("takling",pressure.id,halfway(here,positions[pressure.id],.39),duration,"tackle","Vinner skulderduellen",{attacking:side});
    passesInPossession=0;recentCarry=0;priorPasser=-1;
   }else{add("fører",owner,target,duration,"carry",pressure.gap<7?"Drar seg forbi presset":"Tar meter med ballen");recentCarry++}
   return;
  }
  const choice=tools.matchday.pick(options,options.map(o=>o.weight),random()),previous=owner;
  const long=choice.length>31,blocked=choice.interceptor>=0&&choice.danger<4.2;
  const passingSkill=keeperDistribution&&slot(owner)===0?a.Utspark:a.Pasning;
  const chance=clamp(.37-choice.danger*.055+(card(choice.interceptor<0?pressure.id:choice.interceptor).attrs.Forsvar-passingSkill)*.008+(pressure.gap<4?.1:0),.035,.74);
  const duration=Math.min(room,clamp(.45+choice.length/(long?16:14)+random()*.48,1.05,3.6));
  if(!continuousRestarts&&choice.offside&&room>duration+1.25){
   add("pasning",choice.id,choice.aim,duration,"pass","Prøver bakrommet");
   const spot=positions[choice.id].slice(),defender=nearest(spot,other).id;
   dead("offside",defender,spot,1.1,"Offside · frispark til forsvaret");
  }else if(blocked&&random()<chance){
   add("brudd",choice.interceptor,choice.cutPoint,duration,"pass","Leser pasningsbanen",{attacking:side,runs:livePace?{[choice.id]:choice.aim}:undefined,meta:livePace?{intended:choice.id}:undefined});
   passesInPossession=0;priorPasser=-1;
  }else{
   const reverse=(choice.aim[0]-here[0])*(side?-1:1)<-5;
   const text=slot(previous)===0?"Setter i gang fra keeper":long?"Vender spillet":reverse?"Spiller seg ut av press":choice.id===priorPasser?"Får ballen tilbake på én touch":"Spiller langs bakken";
   const prior=frames.at(-1),exempt=prior?.restart&&["innkast","corner","målspark"].includes(prior.type);
   const pass=add(long?"langpasning":"pasning",choice.id,choice.aim,duration,"pass",text,{curve:long?(random()-.5)*2:0,meta:{play:slot(previous)===0?"distribution":long?"switch":reverse?"recycle":choice.id===priorPasser?"oneTwo":null}});
   if(continuousRestarts&&!exempt&&room-duration>1.15&&beyondLineAtRelease(pass,side)){
    const spot=positions[choice.id].slice(),defender=nearest(spot,other).id;
    dead("offside",defender,spot,1.1,"Assistenten vinker for offside");
    recentCarry=0;return;
   }
   passesInPossession++;priorPasser=previous;
  }
  recentCarry=0;
 }
 function fill(end){while(end-now>.00001)openAction(end)}
 function regain(side,seconds){
  if(sideOf(owner)===side)return;
  const id=nearest(positions[owner],side).id;
  add("brudd",id,halfway(positions[owner],positions[id],.5),seconds,"pass","Går foran og bryter pasningen",{attacking:1-side});
  priorPasser=-1;passesInPossession=0;recentCarry=0;
 }
 function prepareSetPiece(side,pattern,flank,taker,shooter,marker,spot){
  // Set pieces have a dead-ball camera cut and an explicit, stationary starting ball.
  positions=positions.slice();
  const area=pattern==="corner"?[99.2,flank<0?1:99]:spot;
  for(let i=0;i<22;i++){
   const attacking=sideOf(i)===side,j=slot(i);
   const x=attacking?[5,58,77,80,54,67,81,75,85,88,84][j]:[97,91,92,91,92,81,86,80,75,52,66][j];
   const y=[50,17,40,59,81,53,65,35,22,47,75][j]+(random()-.5)*5;
   positions[i]=orient([x,clamp(y,3,97)],side);
  }
  positions[taker]=orient(area,side);
  if(pattern==="corner"){positions[shooter]=orient([85,flank<0?56:44],side);positions[marker]=orient([89,flank<0?55:45],side)}
  else if(livePace){
   const dx=(100-area[0])*1.05,dy=(50-area[1])*.68,r=Math.max(.1,Math.hypot(dx,dy));
   const along=Math.min(9.45,r-.3);
   for(const [index,j] of [2,3,5].entries()){
    const across=(index-1)*1.05;
    const x=area[0]+(along*dx-across*dy)/r/1.05,y=area[1]+(along*dy+across*dx)/r/.68;
    positions[onSide(1-side,j)]=orient([clamp(x,1,99),clamp(y,2,98)],side);
   }
  }else{for(const [index,j] of [2,3,5].entries())positions[onSide(1-side,j)]=orient([86+(index-1)*.3,area[1]+(50-area[1])*.34+index*2.15],side)}
  return orient(area,side);
 }
 function approachRestart(side,pattern,flank,spot,until,taker,shooter,outlet,blocker){
  const budget=until-now;
  if(budget<1.6)return null;
  const other=1-side,toField=(x,y)=>orient([x,y],side);
  if(pattern==="corner"){
   const channel=toField(89,flank<0?14:86),out=toField(100.6,flank<0?4:96);
   const defender=nearest(channel,other).id,runner=nearest(channel,side).id;
   const anticipated=distance(positions[defender],out);
   const clearance=clamp(anticipated/20+.20,.65,budget*.62);
   const chase=budget-clearance,press={[runner]:channel};
   if(continuousRestarts){
    press[shooter]=spot;
    press[taker]=toField(99.2,flank<0?1:99);
    if(outlet!=null)press[outlet]=toField(91,flank<0?10:90);
   }
   if(owner===defender){
    add("fører",defender,channel,chase,"carry","Løper mot egen dødlinje under press",{runs:press});
   }else{
    const defendingPass=sideOf(owner)===other;
    add(defendingPass?"pasning":"brudd",defender,channel,chase,"pass",defendingPass?"Støttepasning under press":"Kommer først på ballen ute i kanalen",{runs:press,attacking:sideOf(owner)});
   }
   add("tilcorner",defender,positions[defender],until-now,"loose","Klarerer over egen dødlinje",{ballEnd:out,attacking:other,loft:4.5,runs:continuousRestarts?press:undefined,meta:{play:"cornerWon"}});
   return null;
  }
  const who=continuousRestarts&&!touchGame?shooter:nearest(spot,side).id,marker=nearest(spot,other).id,duel=Math.min(.75,budget*.24);
  const mode=owner===who?"carry":"pass",type=owner===who?"fører":sideOf(owner)===side?"pasning":"brudd";
  const cover={};
  if(touchGame&&pattern==="freeKick"){
   const shape=freeKickSetup(side,spot,blocker,onSide(other,0));
   for(const id of shape.wall)cover[id]=shape.runs[id];
   cover[shooter]=spot;
  }
  add(type,who,spot,budget-duel,mode,"Utfordrer foran feltet",{runs:{...cover,[marker]:spot},attacking:sideOf(owner),carryTarget:touchGame?spot:null});
  const contact=positions[who];
  add("felt",who,contact,until-now,"carry","Får frispark etter duellen",{runs:{[marker]:contact},meta:{play:"fouled"}});
  return positions[who].slice();
 }
 function freeKickSetup(side,point,marker,keeper){
  const spot=orient(point,side),near=spot[1]<50?-1:1;
  const dx=(100-spot[0])*1.05,dy=(50+near*2.7-spot[1])*.68;
  const length=Math.hypot(dx,dy)||1,ux=dx/length,uy=dy/length;
  const offset=(ahead,across)=>orient([clamp(spot[0]+(ahead*ux-across*uy)/1.05,.8,99.2),
   clamp(spot[1]+(ahead*uy+across*ux)/.68,1,99)],side);
  const runs={},wall=[],other=1-side;
  for(let j=1;j<11;j++){
   const id=onSide(other,j),at=positions[id],d=distance(at,point);
   if(d<9.5&&d>.01){
    const clear=halfway(point,at,9.5/d);
    runs[id]=[clamp(clear[0],1,99),clamp(clear[1],1,99)];
   }else runs[id]=at;
  }
  for(const across of [0,-1.12,1.12]){
   const station=offset(9.55,across);
   let best=null,least=Infinity;
   for(let j=1;j<11;j++){
    const id=onSide(other,j),d=distance(positions[id],station);
    if(!wall.includes(id)&&d<least){best=id;least=d}
   }
   const member=across===0&&marker!=null?marker:best;
   wall.push(member);runs[member]=station;
  }
  runs[keeper]=orient([98.3,50-near*2.35],side);
  return {runs,wall,back:offset(-2.65,-near*1.35),plant:offset(-.42,-near*.20)};
 }
 function finishFreeKick(shot){
  const dx=(shot.to[0]-shot.from[0])*1.05,dy=(shot.to[1]-shot.from[1])*.68;
  const length=Math.hypot(dx,dy)||1;
  let low=0,high=0,loft=21;
  for(const id of shot.wall){
   const start=shot.positions[id],along=clamp(lane(shot.from,shot.to,start).t,.08,.92);
   const phase=shot.release+(1-shot.release)*along;
   const body=halfway(start,shot.next[id],phase),x=(body[0]-shot.from[0])*1.05,y=(body[1]-shot.from[1])*.68;
   const across=(dx*y-dy*x)/length,arc=Math.sin(Math.PI*along);
   high=Math.max(high,(across+2.25)/arc);low=Math.min(low,(across-2.25)/arc);
   if(Math.abs(across)<3)loft=Math.max(loft,22/arc);
  }
  const bend=high< -low?high:low;
  if(shot.freeKickRoute==="around"&&Math.abs(bend)>7)shot.freeKickRoute="over";
  if(shot.freeKickRoute==="over"){
   shot.loft=clamp(loft,21,39);shot.curve=0;
  }else if(shot.freeKickRoute==="around"){
   shot.freeKickBend=Math.sign(bend||1)*Math.max(3,Math.abs(bend));shot.curve=0;
  }
  const centre=shot.wall[0],contact=shot.finish==="block"?1:lane(shot.from,shot.to,shot.positions[centre]).t;
  shot.wallPeak=shot.start+(shot.end-shot.start)*(shot.release+(1-shot.release)*contact);
 }
 function takePenalty(side,shooter,marker,keeper,end,info){
  const field=(x,y)=>orient([x,y],side),spot=orient(info.spot,side),channel=field(88,50+info.flank*12);
  const plan=positions.map((point,i)=>{
   if(i===shooter)return spot;
   if(i===keeper)return field(100,50);
   const local=orient(point,side),y=clamp(local[1],5,95);
   const arc=Math.sqrt(Math.max(0,9.3**2-((y-50)*.68)**2))/1.05;
   return field(Math.min(local[0],83.5,info.spot[0]-arc-.4),y);
  });
  const remain=end-now,whistle=end-Math.min(5.5,remain*.45);
  const approach={...plan,[shooter]:channel,[marker]:channel};
  if(whistle-now>1.3){
   const contactTime=Math.min(.65,(whistle-now)*.18);
   add(owner===shooter?"fører":sideOf(owner)===side?"pasning":"brudd",shooter,channel,whistle-now-contactTime,owner===shooter?"carry":"pass","Bryter inn i straffefeltet",{runs:approach,attacking:sideOf(owner)});
   add("felt",shooter,channel,whistle-now,"carry","Felles i feltet. Dommeren peker på merket!",{runs:approach,meta:{play:"penaltyWon"}});
  }
  // During the stoppage the taker retrieves the ball, the keeper sets on
  // the line and the remaining twenty players leave the area at running pace.
  const incoming=positions,setup=end-now-.75;
  const place=Math.max(.2,setup*.7);
  const ready=incoming.map((p,i)=>{
   const d=distance(p,plan[i]);return halfway(p,plan[i],Math.min(1,place*7/Math.max(.001,d)));
  });
  ready[shooter]=spot;
  const placed=spot.slice(),startBall=ball.slice();
  frames.push({start:now,end:now+place,type:"straffe",mode:"still",id:shooter,previousOwner:shooter,positions:incoming,next:ready,from:startBall,to:placed,action:"Legger ballen på elleve meter",restart:true,restartPlacement:true,edition:2,naturalTouch:true,half,homeDir:1,play:"penaltySetup"});
  positions=ready;now+=place;owner=shooter;ball=placed;shapeCenter=placed;
  const waiting=end-now-.75;
  if(waiting>.001){
   const mark=positions.map((p,i)=>{const d=distance(p,plan[i]);return halfway(p,plan[i],Math.min(1,waiting*7/Math.max(.001,d)))});
   frames.push({start:now,end:now+waiting,type:"straffe",mode:"still",id:shooter,previousOwner:shooter,positions,next:mark,from:placed,to:placed,action:"Keeperen venter på streken",edition:2,naturalTouch:true,half,homeDir:1,play:"penaltyReady"});
   now+=waiting;positions=mark;
  }
 }
 // Set along the line from the centre of goal to the striker. On a
 // breakaway the keeper can narrow the angle before the shot is struck.
 function keeperSetPoint(side,spot,pattern,keeper){
  const oneOnOne=pattern==="through"||pattern==="counter";
  const placement=clamp((card(keeper).attrs.Plassering-45)/40,0,1);
  const depth=oneOnOne?clamp((100-spot[0])*.42,3.8,7.2)+placement:
   pattern==="distance"||pattern==="freeKick"?2.4+placement*.6:2+placement*.45;
  const fraction=Math.min(.65,depth/Math.max(1,100-spot[0]));
  return orient([100-depth,50+(spot[1]-50)*fraction],side);
 }
 // Reserve the unused post and a cutback lane for two different runners.
 // Their markers approach from the goal side. Everyone still travels through
 // the same movement limiter as the player on the ball.
 function boxSupport(side,shooter,provider,marker,spot,flank){
  const early={},delivery={},runners=[],taken=new Set([shooter,provider,marker]);
  const post=spot[1]>51?-1:spot[1]<49?1:-flank;
  const lanes=[[94,50+post*8],[80,50+flank*6]];
  for(let n=0;n<lanes.length;n++){
   const [x,y]=lanes[n],target=orient([x,y],side);
   let runner,defender,best=Infinity;
   for(const j of [9,8,10,7,6,5]){
    const id=onSide(side,j);if(taken.has(id))continue;
    const cost=distance(positions[id],target)+(n===1&&j>=8?3:0);
    if(cost<best){runner=id;best=cost}
   }
   best=Infinity;
   const guarded=orient([x+2.2,50+(y-50)*.78],side);
   for(const j of [2,3,1,4,5,6]){
    const id=onSide(1-side,j);if(taken.has(id))continue;
    const cost=distance(positions[id],guarded);
    if(cost<best){defender=id;best=cost}
   }
   taken.add(runner);taken.add(defender);runners.push(runner);
   early[runner]=orient([x-(n===0?8:4),y+(n===0?post*6:flank*3)],side);
   early[defender]=orient([x-3,50+(y-50)*.6],side);
   delivery[runner]=target;delivery[defender]=guarded;
  }
  return {early,delivery,runners};
 }
 function keeperSave(side,shooter,keeper,info,pattern){
  const start=orient(ball,side),set=orient(positions[keeper],side);
  const tight=(pattern==="through"||pattern==="counter")&&distance(positions[shooter],positions[keeper])<15;
  const depth=clamp(set[0]-(tight?.85:0),Math.min(99,start[0]+1.2),99.2);
  const t=clamp((depth-start[0])/Math.max(.5,100-start[0]),0,1);
  const lineY=start[1]+(info.targetY-start[1])*t;
  const across=(lineY-set[1])*.68;
  const kind=tight?"spread":info.parry?"parry":Math.abs(across)>1.35?"dive":"catch";
  const skill=clamp((card(keeper).attrs.Rekkevidde-45)/40,0,1);
  const reach=clamp(Math.abs(across)*.63,.18,.85+skill*.45);
  const lean=Math.sign(across)*reach;
  // The keeper's feet finish inside the line of the ball. His hands cover
  // the last stretch, including when a short rebound limits his travel.
  return {target:orient([depth,lineY-lean/.68],side),
   contact:[(side?1:-1)*.38,(side?-1:1)*lean/.68],
   height:kind==="spread"?4.5:kind==="catch"?11:7+info.variation*7,kind};
 }
 // Find the first player who can reach the moving rebound. A scheduled
 // follow-up has a named shooter, so its supporting run starts before the shot.
 function chaseRebound(shot,side,info){
  const origin=orient(ball,side),v=info.variation;
  const required=info.reboundSlot==null?null:onSide(side,info.reboundSlot);
  const parry=shot.finish==="save",woodwork=shot.finish==="post";
  const out=origin[1]===50?info.flank:Math.sign(origin[1]-50);
  const speed=parry?8+4*v:woodwork?10+5*v:6+4*v;
  const drag=parry?.85:woodwork?.66:1.05;
  const players=positions.map((start,id)=>{
   const a=card(id).attrs,reading=slot(id)===0?a.Plassering:sideOf(id)===side?a.Dribling:a.Forsvar;
   const reaction=clamp(.24-(reading-55)*.002,.13,.30)+(id===shot.id?.17:0);
   return {id,start,reaction,pace:(4.7+a.Fart*.041)*.82};
  });
  const arrival=(player,point)=>player.reaction+distance(player.start,point)/player.pace;
  const horizon=Math.min(required===null?3:2.55,(half+1)*halfSeconds-now);
  let dx=woodwork?-.90:parry?-.46:-.72,dy=out*Math.sqrt(1-dx*dx);
  if(required!==null){
   const target=orient(positions[required],side);
   const x=(target[0]-origin[0])*1.05,y=(target[1]-origin[1])*.68;
   const length=Math.hypot(x,y);
   if(length>2){dx=dx*.30+x/length*.70;dy=dy*.30+y/length*.70}
  }
  const length=Math.hypot(dx,dy)||1;
  function pointAt(t){
   const travel=speed*-Math.expm1(-drag*t)/drag;
   return orient([clamp(origin[0]+dx/length*travel/1.05,1,99),clamp(origin[1]+dy/length*travel/.68,2,98)],side);
  }
  const eligible=required===null?players:[players[required]];
  let point,winner,duration;
  for(let t=.45;;t+=.10){
   duration=Math.min(t,horizon);point=pointAt(duration);
   winner=eligible.reduce((best,p)=>arrival(p,point)<arrival(best,point)?p:best);
   if(arrival(winner,point)<=duration||duration>=horizon)break;
  }
  // An unusually deep runner may only reach the near edge of the projected
  // landing area within the available time. Deflect toward that reachable foot.
  const gap=distance(winner.start,point),reach=Math.max(0,duration-winner.reaction)*winner.pace;
  if(gap>reach)point=halfway(winner.start,point,reach/gap);
  const rivals=players.filter(p=>sideOf(p.id)!==sideOf(winner.id));
  const challenger=rivals.reduce((best,p)=>arrival(p,point)<arrival(best,point)?p:best);
  const margin=distance(challenger.start,point);
  const challenge=halfway(point,challenger.start,Math.min(1,1.35/Math.max(.01,margin)));
  const height=parry?(shot.handHeight??11):(shot.impactHeight??0);
  const plant=halfway(point,winner.start,Math.min(1,.48/Math.max(.01,distance(winner.start,point))));
  add("retur",winner.id,plant,duration,"loose","Begge lag jakter på returen",{
   ballEnd:point,attacking:side,runs:{[challenger.id]:challenge},
   meta:{play:"secondBall",sourceMinute:shot.chance[0],challenger:challenger.id,
    deflection:shot.finish,drag,startHeight:height,
    ...(parry?{parry:true,keeper:shot.keeper,keeperAction:shot.keeperAction,handHeight:height}:{})}
  });
 }
 function attack(chance){
  const [minute,visiting,result,pattern,finisher,info]=chance,side=Number(visiting),other=1-side;
  const end=minute*minuteSeconds,limit=end-now;
  const penalty=pattern==="penalty",setPiece=pattern==="corner"||pattern==="freeKick"||penalty;
  const setPieceLead=touchGame&&pattern==="freeKick"?7.6:livePace?(pattern==="corner"&&info.recipe==="Kort corner"?7.2:4.7):9.5;
  const buildUp=livePace?(pattern==="counter"?12.5:pattern==="through"?14.5:15.5)+info.variation*2:16.5+info.variation*3;
  const lead=Math.min(limit,setPiece?setPieceLead:buildUp);
  const before=livePace&&setPiece?Math.min(penalty?12:pattern==="corner"?7:8,Math.max(0,limit-lead)):0;
  fill(end-lead-before);
  const shooter=onSide(side,finisher),provider=onSide(side,info.supplier??finisher),marker=onSide(other,info.marker),keeper=onSide(other,0);
  let short=pattern==="corner"&&info.recipe==="Kort corner"?onSide(side,continuousRestarts?
   cornerOutlet(info.flank,info.supplier,finisher):[7,8,10].find(j=>j!==finisher&&j!==info.supplier)):null;
  const blocker=result==="block"?marker:null;
  const actualFoul=before&&!penalty?approachRestart(side,pattern,info.flank,orient(info.spot,side),end-lead,provider,shooter,short,blocker):null;
  const p=(x,y)=>orient([x,y],side),flank=info.flank,near=flank<0;
  const [shotX,shotY]=info.spot;
  const shotPosition=p(shotX,shotY),keeperPosition=keeperGame&&!penalty?keeperSetPoint(side,info.spot,pattern,keeper):p(97,50+(shotY-50)*.28);
  const goalSide=p(shotX+3.8,shotY+(50-shotY)*.18);
  const support=keeperGame&&["cross","cutback","corner"].includes(pattern)?boxSupport(side,shooter,provider,marker,info.spot,flank):null;
  const prepRuns={...support?.early,[shooter]:shotPosition,[keeper]:keeperPosition,[marker]:goalSide};
  const followUp=touchGame&&info.reboundSlot!=null?onSide(side,info.reboundSlot):null;
  const followRun=followUp!==null&&followUp!==shooter?{[followUp]:p(91.5,50+Math.sign(info.targetY-50)*9)}:{};
  Object.assign(prepRuns,followRun);
  let freeKick=null;
  if(penalty){
   takePenalty(side,shooter,marker,keeper,end,info);
  }else if(pattern==="rebound"){
   add("fører",shooter,shotPosition,Math.max(.4,end-now-.85),"carry","Samler returen før forsvaret får ryddet",{runs:{[marker]:goalSide,[keeper]:keeperPosition},meta:{play:"rebound"}});
  }else if(pattern==="corner"||pattern==="freeKick"){
   const taker=pattern==="corner"?provider:shooter;
   const incoming=positions;
   const stagedKick=touchGame&&pattern==="freeKick"&&end-now>=3.3;
   const point=stagedKick?(actualFoul||shotPosition):prepareSetPiece(side,pattern,flank,taker,shooter,marker,actualFoul?orient(actualFoul,side):info.spot);
   if(stagedKick)freeKick=freeKickSetup(side,point,blocker,keeper);
   if(info.keeperUp&&slot(shooter)!==0)positions[onSide(side,0)]=p(88,near?60:40);
   if(livePace&&pattern==="corner"&&info.recipe==="Kort corner"){
    positions[short]=p(91,near?10:90);
   }
   dead(pattern==="corner"?"corner":"frispark",taker,point,Math.min(2.1,(end-now)*.30),info.keeperUp?"Keeperen er med opp!":pattern==="corner"?"Legger ballen ved cornerflagget":"Stiller opp til frispark",incoming,freeKick?.runs);
   if(pattern==="corner"){
    const assistTarget=shotPosition;
    if(continuousRestarts&&short!=null&&distance(positions[short],point)>18){
     // After a quick change of ends the planned outlet may still be tracking
     // back. Use an available teammate or deliver directly into the area.
     let closest=18;short=null;
     for(let j=1;j<11;j++){
      const option=onSide(side,j);
      if(option===shooter||option===taker)continue;
      const gap=distance(positions[option],point);
      if(gap<closest){short=option;closest=gap}
     }
    }
    if(short!=null){
     add("pasning",short,p(92,near?12:88),1.3,"pass","Tar den kort",{runs:prepRuns});
     add("pasning",provider,p(91,near?15:85),1.4,"pass","Får ballen tilbake",{runs:prepRuns});
    }
    const runs={...support?.delivery,...followRun,[keeper]:keeperPosition,[marker]:goalSide};
    if(info.keeperUp)runs[onSide(side,0)]=p(92,near?58:42);
    add("innlegg",shooter,assistTarget,Math.max(.7,end-now-1),"pass","Skrur corneren inn i feltet",{loft:30,curve:flank*2.5,runs,meta:{...(support?{boxRunners:support.runners}:{}),headDelivery:true,play:info.keeperUp?"keeperUp":null}});
   }else if(freeKick){
    const remain=end-now,shotTime=Math.min(remain*.52,clamp(distance(point,p(100,info.targetY))/24+.18,.72,3.1));
    const approach=Math.min(.83,(remain-shotTime)*.46);
    const setup={ballEnd:point,runs:freeKick.runs,wall:freeKick.wall};
    add("frisparktilløp",shooter,freeKick.back,remain-shotTime-approach,"still","Muren stiller opp",{
     ...setup,meta:{play:"freeKickSteps",wall:freeKick.wall}});
    add("frisparktilløp",shooter,freeKick.plant,approach,"still","Tar sats mot ballen",{
     ...setup,meta:{play:"freeKickRun",wall:freeKick.wall}});
   }else add("fører",shooter,point,Math.max(.2,end-now-1.25),"carry","Venter på fløyta");
  }else{
   regain(side,Math.min(2.1,(end-now)*.15));
   const wide=p(pattern==="cutback"?94:pattern==="cross"?82:pattern==="counter"?50:65,near?15:85);
   const serve=pattern==="through"?p(64,near?39:61):pattern==="distance"?p(73,near?25:75):wide;
   const runs={...prepRuns,[provider]:serve},budget=end-now;
   const link=onSide(side,[5,7,6,3].find(j=>j!==finisher&&j!==info.supplier&&onSide(side,j)!==owner));
   const origin=orient(positions[owner],side),stepX=clamp(origin[0]+13,32,70);
   const boxWall=combinations&&(pattern==="through"||pattern==="distance")&&info.variation>.52;
   const overlap=combinations&&(pattern==="cross"||pattern==="cutback")&&info.variation<.42;
   const thirdRun=pressingGame&&budget>=7.4&&owner!==provider&&owner!==link&&!overlap&&
    (pattern==="through"||pattern==="cutback"||pattern==="counter")&&info.variation>.23&&info.variation<.68;
   if(thirdRun){
    const initiating=owner,point=orient(positions[link],side),depth=clamp(point[0]+5,38,77),inside=p(depth,near?38:62);
    const launch=orient(positions[provider],side),checking=p(Math.min(launch[0]+2,secondLastDefender(side)-1),near?29:71);
    add("pasning",link,inside,budget*.22,"pass","Finner feilvendt støtte mellom leddene",{runs:{...prepRuns,[provider]:checking},meta:{play:"thirdStart"}});
    const outlet=pattern==="cutback"?p(86,near?16:84):p(clamp(depth+13,60,82),near?32:68);
    add("pasning",provider,outlet,budget*.24,"pass","Setter opp tredjemann på utsiden av presset",{runs:prepRuns,meta:{play:"thirdMan",link:initiating}});
    if(budget>=11)add("fører",provider,halfway(positions[provider],serve,.45),budget*.13,"carry","Tar med ballen inn i rommet",{runs:prepRuns});
   }else if(livePace&&budget<12){
    // In transition there is time for an outlet and a final ball. Keep the receiver running through both.
    const outlet=halfway(positions[provider],serve,.45),seconds=budget*.29;
    if(owner===provider)add("fører",provider,outlet,seconds,"carry","Driver inn i ledig rom",{runs:prepRuns});
    else add("pasning",provider,outlet,seconds,"pass","Spiller ut av gjenvinningspresset",{runs:prepRuns});
   }else if(boxWall){
    const pocket=p(65,near?43:57),returnPoint=p(70,near?33:67);
    if(owner===provider)add("fører",provider,serve,budget*.19,"carry","Fører frem mellom leddene",{runs});
    else add("pasning",provider,serve,budget*.19,"pass","Spiller opp mellom leddene",{runs});
    add("pasning",shooter,pocket,budget*.23,"pass","Opp på spissens fot",{runs:{[provider]:returnPoint,[marker]:goalSide,[keeper]:keeperPosition},meta:{play:"wallFirst"}});
    add("pasning",provider,returnPoint,budget*.19,"pass","Legger av og løper videre",{runs:{[shooter]:p(76,near?42:58),[keeper]:keeperPosition,[marker]:goalSide},meta:{play:"layoff"}});
   }else if(overlap){
    const wideSlot=(near?[8,1,7,6]:[10,4,6,7]).find(j=>j!==finisher&&j!==info.supplier&&onSide(side,j)!==owner);
    const winger=onSide(side,wideSlot),inside=p(70,near?25:75),takeover=p(83,near?10:90);
    add("pasning",winger,inside,budget*.22,"pass","Setter opp kanten",{runs:{...prepRuns,[provider]:p(71,near?9:91)}});
    add("fører",winger,p(75,near?33:67),budget*.16,"carry","Trekker forsvareren innover",{runs:{...prepRuns,[provider]:p(77,near?10:90)},meta:{play:"overlapRun"}});
    add("pasning",provider,takeover,budget*.23,"pass","Slipper overlappen på utsiden",{runs:prepRuns,meta:{play:"overlap"}});
   }else{
    add("pasning",link,p(stepX,clamp(origin[1]*.45+26,22,77)),budget*.19,"pass","Finner støtte i mellomrommet",{runs});
    add(pattern==="counter"?"langpasning":"pasning",provider,serve,budget*.23,"pass",
     pattern==="counter"?"Slår tidlig ut av presset":pattern==="cross"||pattern==="cutback"?"Frispiller kanten":"Spiller forbi første pressledd",{runs});
    const runTarget=pattern==="cutback"?p(94,near?18:82):pattern==="cross"?p(86,near?14:86):p(pattern==="distance"?79:68,near?37:63);
    add("fører",provider,runTarget,budget*.19,"carry",pattern==="cutback"?"Går helt ned mot dødlinja":"Trekker en motspiller ut",{runs:prepRuns});
   }
   const isCross=pattern==="cross",deliveryEnd=pattern==="through"||pattern==="counter"?p(79,near?40:60):shotPosition;
   const extra=pattern==="through"||pattern==="counter"?budget*(livePace&&budget<12?.12:.15):0;
   const last=livePace?clamp(distance(positions[shooter],p(100,info.targetY))/24+.18,.78,1.8):Math.max(.56,Math.min(1.25,budget*.095));
   add(isCross?"innlegg":"pasning",shooter,deliveryEnd,Math.max(.15,end-now-last-extra),"pass",tools.matchday.patternNames[pattern],
    {loft:isCross?26:pattern==="through"?3:1.9,curve:isCross?flank*2.2:0,meta:{...(support?{boxRunners:support.runners}:{}),headDelivery:info.header,play:boxWall?"oneTwo":pattern,returnRun:boxWall},runs:{...support?.delivery,...followRun,[keeper]:keeperPosition,[marker]:goalSide}});
   if(extra)add("fører",shooter,shotPosition,extra,"carry","Løper inn alene mot keeper",{runs:{[keeper]:keeperGame?keeperPosition:p(93,50+(shotY-50)*.33)}});
  }
  const strikeDuration=end-now;
  const endY=info.targetY;
  const shotTarget=p(result==="goal"?100.6:result==="wide"?101.1:100,endY);
  const kind={goal:"mål",wide:"utenfor",save:"redning",block:"blokk",post:"stolpe"}[result];
  const id=result==="save"?keeper:result==="block"?marker:shooter;
  let destination=positions[shooter];
  if(result==="save")destination=p(96.4,clamp(endY,44.9,55.1));
  if(result==="block")destination=halfway(positions[shooter],p(100,endY),.29);
  const opts={attacking:side,loft:info.header?9:pattern==="freeKick"?18:9,curve:pattern==="freeKick"?flank*3.2:flank*.35,
   meta:{chance,header:info.header,shooter,assistant:info.supplier==null?null:provider,keeper,finish:result}};
  if(keeperGame&&!penalty){
   opts.meta.keeperSet=true;
   if(support)opts.runs={...support.delivery};
   if(result!=="save"){
    const set=orient(positions[keeper],side);
    opts.runs={...opts.runs,[keeper]:p(set[0],clamp(set[1]+(endY-set[1])*.54,43,57))};
   }
  }
  if(keeperGame&&result==="save"&&!penalty){
   const save=keeperSave(side,shooter,keeper,info,pattern);
   destination=save.target;opts.handOffset=save.contact;
   opts.meta.keeperAction=save.kind;opts.meta.handHeight=save.height;
  }
  if(penalty){
   opts.fixedRelease=.17;opts.loft=info.high?13:3;opts.runs={[keeper]:p(98.8,50+info.dive*4.5)};opts.meta.play="penaltyKick";
   if(result==="save")destination=p(98.8,clamp(endY,44.9,55.1));
  }
  if(result==="goal"||result==="wide"||result==="post")opts.ballEnd=shotTarget;
  if(touchGame){
   opts.runs={...opts.runs,...followRun};
   if(id!==shooter)opts.runs[shooter]=positions[shooter];
   if(result==="post"||result==="block")opts.meta.impactHeight=2+info.variation*(result==="post"?12:5);
  }
  if(freeKick){
   opts.wall=freeKick.wall;opts.meta.wall=freeKick.wall;
   for(const id of freeKick.wall)opts.runs[id]=freeKick.runs[id];
   if(result==="block"){
    destination=freeKick.runs[marker];opts.curve=0;opts.loft=2;
    opts.meta.impactHeight=9+info.variation*7;opts.meta.freeKickRoute="wall";
   }else{
    const bend=info.variation>.48;
    opts.meta.freeKickRoute=bend?"around":"over";
    opts.curve=flank*(bend?5.7:1.55);opts.loft=bend?11:25;
   }
  }
  const shot=add(kind,id,destination,strikeDuration,"shot",tools.matchday.patternNames[pattern],opts);
  if(freeKick&&shot)finishFreeKick(shot);
  const saveFollow=shot?.keeperAction?{keeper,keeperAction:shot.keeperAction,handHeight:shot.handHeight}:{};
  if(result==="goal"){
   liveScore[side]++;
   const stored=ball.slice();
   const join=info.supplier==null?onSide(side,finisher===9?10:9):provider;
   add("feiring",shooter,p(93,near?28:72),2.6,"still","Mål!",{ballEnd:stored,runs:{[join]:p(91,near?31:69)},meta:{chance,shooter,assistant:opts.meta.assistant,keeper}});
   kickOff(other,1.05,"Setter i gang fra midten");
  }else if(result==="wide"){
   if(!continuousRestarts)resetPositions();
   const keeperAt=orient(positions[keeper],side);
   const spot=continuousRestarts?p(clamp(keeperAt[0],95.1,99),clamp(keeperAt[1],37.2,62.8)):p(95,near?44:56);
   dead("målspark",keeper,spot,1.25,"Keeper gjør klar til utspark");
  }else if(touchGame&&(result==="post"||result==="block"||info.parry)){
   chaseRebound(shot,side,info);
  }else if(info.reboundSlot!=null){
   const runner=onSide(side,info.reboundSlot),bounce=p(88+info.variation*3,50+(endY<50?-1:1)*(10+info.variation*8));
   add("retur",runner,bounce,2.1,"loose","Jakter returen i feltet",{attacking:side,loft:5,meta:{keeper,parry:info.parry,play:"rebound",...saveFollow}});
  }else if(result==="post"){
   const def=nearest(ball,other).id;
   add("retur",def,p(91,50+(endY-50)*1.65),1.15,"loose","Fanger returen fra stolpen",{attacking:side,loft:3});
  }else if(result==="save"&&info.parry){
   const bounce=p(90+info.variation*3,50+flank*(14+info.variation*9));
   const defender=nearest(bounce,other).id;
   add("retur",defender,bounce,1.35,"loose","Slår ballen ut av målområdet",{attacking:other,loft:6,meta:{keeper,parry:true,...saveFollow}});
  }else if(result==="save"){
   add("sikrer",keeper,positions[keeper],.8,"carry","Holder skuddet",{meta:saveFollow});
  }else if(result==="block"){
   const loose=p(Math.min(96,shotX-3),clamp(shotY+flank*(6+info.variation*6),9,91)),first=nearest(loose,other).id;
   add("retur",first,loose,1.05,"loose","Klarerer etter blokkeringen",{attacking:other,loft:3});
  }
  passesInPossession=0;priorPasser=-1;recentCarry=0;
 }
 for(half=0;half<2;half++){
  random=tools.rng(tools.hash("field/2/"+fixture+"/"+opp+"/"+half));
  homeXI=half===0&&firstHalf?firstHalf:home;
  if(pressingGame){profiles=homeXI.concat(away).map(p=>tools.matchday.playerStyle(p).key);lastLoss=null;nextDuel=half*halfSeconds}
  formations=[tools.matchday.formationFor(config,0,half),tools.matchday.formationFor(config,1,half)];
  normalStyles=[tools.matchday.matchStyle(config,0,half),tools.matchday.matchStyle(config,1,half)];styles=normalStyles;
  kickOff(half,1.15,half?"Andre omgang er i gang":"Kampen er i gang");
  for(const event of events)if((event[0]>45)===Boolean(half))attack(event);
  fill((half+1)*halfSeconds);
 }
 // If the taker is far from the flag, let their preceding off-ball run carry
 // them there. Never move an earlier touch, tackle or restart to make room.
 if(continuousRestarts)for(let i=1;i<frames.length;i++){
  const restart=frames[i];if(!restart.restartPlacement)continue;
  const runner=restart.id,pace=7.6,changes=[];
  let target=restart.next[runner],j=i;
  for(;j>=0;j--){
   const frame=frames[j],start=frame.positions[runner],reach=pace*(frame.end-frame.start);
   const gap=distance(start,target);
   if(gap<=reach+.001)break;
   const previous=frames[j-1];
   if(!previous||previous.half!==restart.half||previous.restart||
      previous.id===runner||previous.previousOwner===runner)break;
   if(touchGame&&(previous.wall?.includes(runner)||previous.boxRunners?.includes(runner)||
      previous.challenger===runner||previous.keeper===runner))break;
   target=halfway(target,start,reach/gap);
   changes.push({frame,previous,at:target});
  }
  const start=frames[j]?.positions[runner],time=frames[j]&&(frames[j].end-frames[j].start);
  if(start&&distance(start,target)<=pace*time+.001){
   for(const {frame,previous,at} of changes){frame.positions[runner]=at;previous.next[runner]=at}
  }else{
   // A previous touch can make the complete walk impossible in the condensed
   // fixture. Cut once on the whistle to the last few steps of the run-up.
   const at=restart.positions[runner],spot=restart.next[runner],gap=distance(at,spot);
   const lead=Math.min(gap,3.8*(restart.end-restart.start));
   restart.positions=restart.positions.slice();
   restart.positions[runner]=halfway(spot,at,lead/Math.max(.001,gap));
   restart.restartCut=true;
  }
 }
 const score=[0,0],counts=[[0,0,0],[0,0,0]];
 // Turn the field around after the interval. The renderer and pointer picking use these same positions.
 const mirrored=new WeakMap();
 function mirrorPlayers(players){if(!mirrored.has(players))mirrored.set(players,players.map(rotate));return mirrored.get(players)}
 let aftermath=null,segment=0,cornerLeft=false;
 frames.forEach((f,i)=>{
  if(f.half){f.positions=mirrorPlayers(f.positions);f.next=mirrorPlayers(f.next);f.from=rotate(f.from);f.to=rotate(f.to);f.homeDir=-1}
  if(f.type==="feiring")score[sideOf(f.shooter)]++;
  if(f.restart){segment++;cornerLeft=f.type==="corner"&&f.from[0]<10&&f.from[1]<10}
  f.segment=segment;f.cornerLeft=cornerLeft;
  if(f.mode==="shot")cornerLeft=false;
  f.index=i;f.score=score.slice();f.stats=counts.map(r=>r.slice());
  if(f.type==="avspark")aftermath=null;
  if(aftermath&&f.start<aftermath.at+3)f.aftermath=aftermath;
  if(f.mode==="shot")aftermath={...(f.keeperAction?{keeperAction:f.keeperAction}:{}),at:f.end,finish:f.finish,shooter:f.shooter,keeper:f.keeper,marker:onSide(1-sideOf(f.shooter),f.chance[5].marker),pattern:f.chance[3],doubleSave:f.chance[5].parentResult==="save",parry:f.chance[5].parry};
  const team=sideOf(f.previousOwner);if(f.mode==="pass"&&sideOf(f.id)===team)counts[team][0]++;
  if(f.mode==="shot")counts[team][1]++;if(!f.restart&&f.type!=="feiring")counts[team][2]+=f.end-f.start;
 });
 return frames;
}
if(typeof module!=="undefined"&&module.exports)module.exports=SFCOpenPlay;

"use strict";
const SFCReport=(()=>{
 const fields=["games","minutes","goals","assists","shots","onTarget","keyPasses","blocks","saves","cleanSheets","awards","penaltiesTaken","penaltyGoals","penaltySaves","takeOns","takeOnsWon","recoveries","thirdRuns"];
 const blank=()=>Object.fromEntries(fields.map(k=>[k,0]));
 const teamStats=()=>({shots:0,onTarget:0,corners:0,xg:0,passes:0,attempted:0,interceptions:0,seconds:0});
 const flipped=p=>[100-p[0],100-p[1]];

 // Store only the end of the actual attacking possession. Reports remain
 // portable without keeping the pitch timeline or any future events.
 function shotMove(frames,index,config){
  const shot=frames[index],side=Number(shot.shooter>=11);
  const squad=side?config.away:shot.half===0&&config.firstHalf?config.firstHalf:config.home;
  const right=(shot.homeDir!==-1)!==Boolean(side);
  const point=xy=>(right?xy:flipped(xy)).map(n=>Math.round(n*10)/10);
  const name=slot=>squad[slot%11].name;
  const steps=[];
  for(let i=index;i>=0&&steps.length<6;i--){
   const f=frames[i];
   if(f.half!==shot.half||f.restart||shot.end-f.end>12)break;
   const strike=i===index;
   if(!strike&&(Number(f.previousOwner>=11)!==side||Number(f.id>=11)!==side||!["pass","carry"].includes(f.mode)))break;
   if(f.mode==="carry"&&Math.hypot((f.to[0]-f.from[0])*1.05,(f.to[1]-f.from[1])*.68)<1.25)continue;
   const runs=(f.boxRunners||[]).flatMap((slot,i)=>{
    const from=f.positions[slot],to=f.next[slot];
    if(Math.hypot((to[0]-from[0])*1.05,(to[1]-from[1])*.68)<2.5)return [];
    return [{who:name(slot),role:i?"cutback":"post",from:point(from),to:point(to)}];
   });
   if(strike&&f.keeperAction){
    const defending=side?(f.half===0&&config.firstHalf?config.firstHalf:config.home):config.away;
    runs.push({who:defending[0].name,role:f.keeperAction,from:point(f.positions[f.keeper]),to:point(f.next[f.keeper])});
   }
   steps.push({...(runs.length?{runs}:{}),...(f.passPath?{passPath:f.passPath}:{}),...(f.freeKickRoute?{freeKickRoute:f.freeKickRoute}:{}),kind:strike?"shot":f.mode,from:point(f.from),to:point(f.to),
    player:name(strike?f.shooter:f.previousOwner),receiver:f.mode==="pass"?name(f.id):null,
    detail:f.action||"",type:f.type});
  }
  return steps.reverse();
 }
 function build(config,events,minute=90,frames=null){
  const {fixture,home,away,firstHalf,opp}=config,homeClub=config.homeClub??0;
  const players=new Map(),totals=[teamStats(),teamStats()],score=[0,0],chances=[];
  function register(card,club,slot){
   if(!players.has(card.id))players.set(card.id,{...blank(),id:card.id,name:card.name,num:card.num,role:card.role,club,slot,passes:0,attempted:0,interceptions:0,conceded:0});
   return players.get(card.id);
  }
  const sides=[homeClub,opp],teams=visiting=>visiting?away:home;
  function at(side,slot,early){
   const team=side===0&&early&&firstHalf?firstHalf:teams(side);
   return register(team[slot],sides[side],slot);
  }
  for(let side=0;side<2;side++)for(let slot=0;slot<11;slot++){
   at(side,slot,true).minutes+=Math.min(45,minute);
   if(minute>45)at(side,slot,false).minutes+=minute-45;
  }
  const shots=new Map(),rebounds=new Map();
  const mapData=()=>({finalThird:0,channels:[0,0,0],entries:0,regains:0,takeOns:0,takeOnsWon:0,thirdRuns:0,links:new Map()});
  const keeperWork=config.movementVersion>=7&&frames?[{claims:0,sweeps:0,rolls:0,throws:0},{claims:0,sweeps:0,rolls:0,throws:0}]:null;
  const map=[mapData(),mapData()],windows=Array.from({length:18},()=>[0,0]),touches=new Map();
  const cutoff=frames?.length?minute*frames.at(-1).end/90:0;
  for(const f of frames||[]){
   if(f.end>cutoff+.001)break;
   const team=Number(f.previousOwner>=11),early=f.half===0,a=at(team,f.previousOwner%11,early);
   if(f.mode==="shot")shots.set(f.chance[0],f);
   if(f.play==="secondBall"){
    const winner=at(Number(f.id>=11),f.id%11,early),rival=at(Number(f.challenger>=11),f.challenger%11,early);
    rebounds.set(f.sourceMinute,{winner:winner.name,club:winner.club,challenger:rival.name});
    continue;
   }
   if(keeperWork&&f.keeper!=null){
    const work=keeperWork[Number(f.keeper>=11)];
    if(f.play==="keeperClaim")work.claims++;
    if(f.play==="keeperSweep")work.sweeps++;
    if(f.play==="keeperRoll")work.rolls++;
    if(f.play==="keeperThrow")work.throws++;
   }
   if(f.restart||f.type==="feiring")continue;
   totals[team].seconds+=f.end-f.start;
   const attackRight=(f.homeDir!==-1)!==Boolean(team),local=p=>attackRight?p:flipped(p);
   const start=local(f.from),end=local(f.to),duration=f.end-f.start;
   if(start[0]<66.67&&end[0]>=66.67&&Number(f.id>=11)===team)map[team].entries++;
   const fraction=start[0]>=66.67&&end[0]>=66.67?1:start[0]<66.67&&end[0]<66.67?0:
    (Math.max(start[0],end[0])-66.67)/Math.max(.0001,Math.abs(end[0]-start[0]));
   if(fraction>0){
    const time=duration*fraction,channel=Math.min(2,Math.floor(Math.max(0,(start[1]+end[1])/2)/33.3334));
    map[team].finalThird+=time;map[team].channels[channel]+=time;
    const portionStart=start[0]>=66.67?f.start:f.end-time,portionEnd=portionStart+time,interval=frames.at(-1).end/18;
    // At the whistle, fractional frame durations can land a few ulps past
    // a bin boundary. Credit the action only to the half that was played.
    const firstWindow=early?0:9,lastWindow=firstWindow+9;
    for(let i=Math.max(firstWindow,Math.floor(portionStart/interval));i<lastWindow&&i*interval<portionEnd;i++){
     windows[i][team]+=Math.max(0,Math.min(portionEnd,(i+1)*interval)-Math.max(portionStart,i*interval));
    }
   }
   if(f.mode==="carry"||f.mode==="pass"){
    const t=touches.get(a.id)||{id:a.id,name:a.name,club:a.club,num:a.num,count:0,x:0,y:0};
    t.count++;t.x+=start[0];t.y+=start[1];touches.set(a.id,t);
   }
   if(f.mode==="pass"){
    totals[team].attempted++;a.attempted++;
    if(team===Number(f.id>=11)){
     totals[team].passes++;a.passes++;
     const to=at(team,f.id%11,early),key=JSON.stringify([a.id,to.id]),links=map[team].links;
     const line=links.get(key)||{from:a.id,to:to.id,fromName:a.name,toName:to.name,count:0};line.count++;links.set(key,line);
    }
   }
   if(f.type==="brudd"||f.type==="takling"){const side=Number(f.id>=11);totals[side].interceptions++;at(side,f.id%11,early).interceptions++}
   if(f.play==="takeOn"){a.takeOns++;map[team].takeOns++}
   if(f.play==="takeOnWon"){a.takeOnsWon++;map[team].takeOnsWon++}
   if(f.regain){const side=Number(f.id>=11);at(side,f.id%11,early).recoveries++;map[side].regains++}
   if(f.play==="thirdMan"){const side=Number(f.id>=11);at(side,f.id%11,early).thirdRuns++;map[side].thirdRuns++}
  }
  for(const [m,visiting,outcome,pattern,slot,info] of events){
   if(m>minute)break;
   const side=Number(visiting),early=m<=45,shooter=at(side,slot,early),keeper=at(1-side,0,early),marker=at(1-side,info.marker,early);
   const feed=info.supplier==null?null:at(side,info.supplier,early),team=totals[side],onTarget=outcome==="save"||outcome==="goal";
   team.shots++;team.xg+=info.probability;shooter.shots++;
   if(onTarget){shooter.onTarget++;team.onTarget++}
   if(pattern==="corner")team.corners++;
   if(pattern==="penalty"){shooter.penaltiesTaken++;if(outcome==="goal")shooter.penaltyGoals++;if(outcome==="save")keeper.penaltySaves++}
   if(feed)feed.keyPasses++;
   if(outcome==="goal"){score[side]++;shooter.goals++;keeper.conceded++;if(feed)feed.assists++}
   if(outcome==="block")marker.blocks++;
   if(outcome==="save")keeper.saves++;
   const actual=shots.get(m);
   const spot=actual?(actual.half?flipped(actual.from):actual.from.slice()):(side?flipped(info.spot):info.spot.slice());
   const move=actual&&config.movementVersion>=7?shotMove(frames,actual.index,config):null;
   const rebound=rebounds.get(m);
   chances.push({...(move?{move}:{}),...(rebound?{rebound}:{}),minute:m,side,outcome,pattern,shooter:shooter.name,shooterId:shooter.id,provider:feed?.name??null,keeper:keeper.name,marker:marker.name,header:info.header,parry:info.parry,spot,probability:info.probability,score:score.slice(),key:fixture+"-"+m});
  }
  const rows=[...players.values()].filter(p=>p.minutes>0);
  for(const p of rows){
   p.games=1;
   if(minute===90&&p.slot===0&&p.minutes>=60&&!p.conceded)p.cleanSheets=1;
   const defensive=p.slot===0?(p.saves*.23+p.cleanSheets*.6-p.conceded*.14):p.blocks*.36;
   const influence=Math.min(.65,p.interceptions*.10)+Math.min(.4,p.passes*.018)+Math.min(.30,p.takeOnsWon*.12+p.recoveries*.10+p.thirdRuns*.08);
   p.matchRating=Math.max(4,Math.min(10,Math.round((6+p.goals*.98+p.assists*.70+p.keyPasses*.12+p.onTarget*.08+defensive+influence)*10)/10));
  }
  const best=rows.slice().sort((a,b)=>b.matchRating-a.matchRating||b.minutes-a.minutes||a.num-b.num)[0];
  if(minute===90&&best)best.awards=1;
  const tracking=frames?{windows,teams:map.map(m=>({...m,links:[...m.links.values()].sort((a,b)=>b.count-a.count).slice(0,8)})),touches:[...touches.values()].map(t=>({...t,x:t.x/t.count,y:t.y/t.count}))}:null;
  return {fixture,homeClub,venueSide:config.venueSide,opp,minute,score,totals,chances,...(keeperWork?{keeperWork}:{}),players:rows,star:best?.id||null,hasTracking:!!frames,tracking};
 }
 function credit(careers,report,round){
  for(const p of report.players){
   const entry=careers[p.id]??={...blank(),id:p.id};
   Object.assign(entry,{name:p.name,num:p.num,club:p.club,role:p.role});
   for(const k of fields)entry[k]=(entry[k]||0)+(p[k]||0);
   if(!Number.isInteger(round)||round<1)continue;
   const season=Math.ceil(round/11),visiting=p.club===report.opp;
   const gf=report.score[Number(visiting)],ga=report.score[Number(!visiting)];
   const line={round,...(Number.isInteger(report.venueSide)?{away:Number(visiting)!==report.venueSide}:{}),opp:visiting?report.homeClub:report.opp,gf,ga,minutes:p.minutes,goals:p.goals,assists:p.assists,saves:p.saves,rating:p.matchRating,star:!!p.awards};
   entry.recent??=[];entry.recent.unshift(line);if(entry.recent.length>10)entry.recent.length=10;
   if(entry.season?.number!==season)entry.season={number:season,games:0,goals:0,assists:0,minutes:0,saves:0,awards:0,ratingSum:0};
   for(const k of ["games","goals","assists","minutes","saves","awards"])entry.season[k]+=p[k];
   entry.season.ratingSum+=Math.round(p.matchRating*10);
  }
 }
 function leaders(careers,stat="goals",limit=5){
  return Object.values(careers||{}).filter(p=>p[stat]>0).sort((a,b)=>b[stat]-a[stat]||(stat==="goals"?b.assists-a.assists:0)||a.minutes-b.minutes||a.id.localeCompare(b.id)).slice(0,limit);
 }
 function bestEleven(reports){
  const slots=Array(11).fill(null),better=(a,b)=>a.matchRating>b.matchRating||a.matchRating===b.matchRating&&(a.minutes>b.minutes||a.minutes===b.minutes&&(a.goals+a.assists>b.goals+b.assists||a.goals+a.assists===b.goals+b.assists&&a.id<b.id));
  for(const report of reports)for(const p of report.players){
   if(p.minutes<45)continue;
   if(!slots[p.slot]||better(p,slots[p.slot]))slots[p.slot]=p;
  }
  return slots.filter(Boolean).map(({id,club,name,num,slot,matchRating,goals,assists,saves})=>({id,club,name,num,slot,rating:matchRating,goals,assists,saves}));
 }
 return {build,credit,leaders,bestEleven};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=SFCReport;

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


(function(){
const homeShape=[[5,50],[24,18],[21,39],[22,62],[24,83],[40,50],[46,68],[52,37],[59,18],[65,51],[58,82]];
const awayShape=homeShape.map(([x,y])=>[100-x,100-y]);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),mix=(a,b,t)=>a+(b-a)*t;
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const dist=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*.65);
const touch=(point,id)=>[point[0]+(id<11?1.38:-1.38),point[1]+.65];
function awayPlayers(){return SFC.rivalSquad(state.opp,state.rivalRound??0,state.matchEdition===2?2:1)}
function homePlayersAt(archive,half){return half===0&&state.firstHalfCards?state.firstHalfCards:SFC.lineup(state)}
function label(id,archive=false,half=null){
  if(id<11)return homePlayersAt(archive,half)[id].name;
  return awayPlayers(archive)[id-11].name;
}
function shapeFrame(previous,actor,target,seconds,index,kind,players,visitors){
  const homeAttacks=actor<11, side=homeAttacks?1:-1;
  const anchor=previous[actor], pressure=[...Array(11).keys()].map(i=>homeAttacks?i+11:i).filter(i=>i%11!==0)
    .sort((a,b)=>dist(previous[a],target)-dist(previous[b],target));
  return previous.map((point,i)=>{
    const home=i<11,j=i%11,base=(home?homeShape:awayShape)[j];
    const pace=(home?players[i]:visitors[j]).attrs.Fart;
    if(i===actor)return blend(point,target,clamp(seconds*(4.2+pace*.035)/Math.max(.01,dist(point,target)),0,1));
    const push=(target[0]-50)*(j===0?.12:.42), width=(target[1]-50)*(j===0?.18:.23);
    let goal=[base[0]+push,base[1]+width];
    if(j){
      const onBallSide=home===homeAttacks;
      if(onBallSide){
        const lane=j===8||j===1?(home?18:82):j===4||j===10?(home?83:17):base[1];
        goal=[goal[0]+side*(j>=7?9:3), lane+width*.62];
        if(j===9&&Math.abs(target[0]-50)>15)goal=[home?84:16,47+width*.35];
      }else if(i===pressure[0]){
        goal=[target[0]+side*4,target[1]+(point[1]>target[1]?3:-3)];
      }else if(i===pressure[1]){
        goal=[target[0]+side*10,mix(target[1],50,.44)];
      }else{goal[0]-=(home?1:-1)*4;goal[1]=mix(goal[1],target[1],.11)}
      goal[1]+=Math.sin(index*.73+j*.83)*3;
    }
    const step=clamp(seconds*(j===0?2.1:3.3+pace*.032)/Math.max(1,dist(goal,point)),0,.94);
    return blend(point,[clamp(goal[0],3,97),clamp(goal[1],5,95)],step);
  });
}
function buildGame(tactic,corner="Kort corner",players=SFC.regulars,fixture=46,opp=4,showcase=fixture===46,firstHalf=null,rivalRound=null){
  const visitors=SFC.rivalSquad(opp,rivalRound,1);
  let positions=[...homeShape,...awayShape].map(p=>p.slice()),owner=7,ball=touch(positions[owner],owner),time=0;
  const frames=[];
  // Each plan row is a duration weight, action, actor and destination.
  function play(end,rows){
    const span=end-time,weight=rows.reduce((s,r)=>s+r[0],0);
    for(const [w,type,id,x,y,action] of rows){
      const seconds=span*w/weight,target=[x,y],previousOwner=owner;
      const next=shapeFrame(positions,id,target,seconds,frames.length,type,time<270&&firstHalf?firstHalf:players,visitors);
      const isShot=type==="mål",onGoal=x>50?100.3:-.3;
      const stop=isShot?[onGoal,y]:touch(next[id],id);
      frames.push({start:time,end:time+seconds,type,id,previousOwner,positions,next,from:ball,to:stop,action});
      time+=seconds;positions=next;ball=stop;owner=id;
    }
  }
  function buildup(end,away,variant){
    const n=i=>i+(away?11:0),x=v=>away?100-v:v,y=v=>variant?100-v:v;
    play(end,[[1,"pasning",n(3),x(27),y(64),"Spiller ut bakfra"],[2,"fører",n(3),x(37),y(59),"Tar med seg ballen"],
      [1,"pasning",n(6),x(46),y(68),"Finner indreløperen"],[2,"fører",n(6),x(56),y(61),"Driver gjennom midten"],
      [1,"pasning",n(10),x(67),y(81),"Vender spillet ut mot kanten"],[2,"fører",n(10),x(78),y(72),"Utfordrer backen"],
      [1.4,"brudd",away?2:13,x(77),y(58),"Stopperen leser pasningen"]]);
  }
  let possessionIndex=fixture;
  function fill(end){
    while(end-time>1){const total=end-time,count=Math.ceil(total/19);buildup(time+total/count,owner>=11,possessionIndex++%3===0)}
  }
  function finishAttack(min,away,outcome,pattern="cross",slot=9){
    const end=min*6,px=x=>away?100-x:x,who=i=>i+(away?11:0),keeper=away?0:11;
    fill(end-15);const shooter=who(slot),provider=who(slot===8?10:8);
    const plan=[[1.4,"pasning",who(7),px(56),46,"Bryter gjennom midten"],[2.2,"fører",who(7),px(65),40,"Trekker en stopper ut"],
      [1.5,"pasning",provider,px(74),24,"Spiller kanten fri"],[2.1,"fører",provider,px(85),22,"Kommer rundt på kanten"],
      [1.7,"innlegg",shooter,px(86),48,"Løper inn foran mål"]];
    if(outcome==="goal")plan.push([.85,"mål",shooter,px(87),47,"Avslutter i hjørnet"]);
    else plan.push([1.05,outcome==="block"?"brudd":"redning",outcome==="block"?(away?2:13):keeper,px(outcome==="block"?84:95),49,outcome==="block"?"Bryter innlegget":"Keeper fanger avslutningen"]);
    if(pattern==="corner"){
      // The set piece is a camera cut during dead time. The delivery, header
      // and net contact then occupy the same timeline as all the other play.
      const taker=8;
      const boxHome=[[5,50],[55,25],[84,42],[88,62],[54,76],[67,52],[78,40],[89,13],[98.4,1.3],[85,55],[90,69]];
      const boxAway=[[97,50],[93,38],[91,50],[89,60],[94,70],[80,46],[86,69],[82,32],[87,20],[65,52],[76,69]];
      positions=[...boxHome,...boxAway].map(p=>p.slice());owner=taker;ball=touch(positions[taker],taker);
      const sequence=[[1.5,"corner",taker,98.4,1.3,"Stukerrt gjør klar hjørnesparket"]];
      if(corner==="Kort corner")sequence.push([1.2,"pasning",7,91,9,"Kort variant langs linja"],[1.6,"fører",7,92,17,"Åpner vinkelen for innlegget"]);
      sequence.push([2.4,"innlegg",shooter,91,corner==="Første stolpe"?42:corner==="Bakre stolpe"?59:51,"Spissen angriper innlegget"],
        [1.1,outcome==="goal"?"mål":"redning",outcome==="goal"?shooter:keeper,outcome==="goal"?91:96,corner==="Første stolpe"?46:54,outcome==="goal"?"Stanger ballen inn i hjørnet":"Keeper slår unna headingen"]);
      play(end,sequence);frames[frames.length-2].headDelivery=true;frames[frames.length-1].header=true;
    }else if(pattern==="breakaway"){
      play(end,[[1.3,"pasning",who(7),px(49),48,"Bryter på midten"],[1.8,"pasning",shooter,px(71),44,"Spissen løper gjennom leddet"],
        [3.1,"fører",shooter,px(84),46,"Alene med keeper"],[1.1,outcome==="goal"?"mål":"redning",outcome==="goal"?shooter:keeper,px(outcome==="goal"?88:90),49,outcome==="goal"?"Setter ballen forbi keeper":"Keeper møter og blokkerer skuddet"]]);
    }else play(end,plan);
    if(outcome==="goal"){
      const celebration=positions.map((p,i)=>{
        if(i===shooter)return [clamp(p[0]+(away?-4:4),2,98),clamp(p[1]-7,4,96)];
        if((i<11)!==away&&i%11>=6)return blend(p,positions[shooter],.38);
        return p.slice();
      });
      frames.push({start:time,end:time+3.8,type:"feiring",id:shooter,previousOwner:shooter,positions,next:celebration,from:ball,to:ball,action:"Mål"});
      time+=3.8;
      owner=away?7:18;
      positions=[...homeShape,...awayShape].map(p=>p.slice());
      positions[owner]=[50,50];
      ball=touch(positions[owner],owner);
      frames.push({start:time,end:time+1.2,type:"avspark",id:owner,previousOwner:owner,positions,next:positions,from:ball,to:ball});
      time+=1.2;
    }
  }
  const chances=SFC.fixtureChances(fixture,opp,tactic,players,showcase,firstHalf,rivalRound==null?null:visitors);
  let half=false,wingBreak=false;
  for(const chance of chances){
    if(chance[0]>45&&!half){fill(45*6);half=true}
    if(showcase&&chance[0]>60&&!wingBreak){
      fill(60*6-4);play(60*6,[[1,"brudd",8,58,25,players[8].name+" leser pasningen"]]);
      play(60*6+15,[[3.7,"fører",8,76,15,"Akselererer langs venstrekanten"],[1.9,"fører",8,85,21,"Løfter blikket mot feltet"],[2,"innlegg",9,83,48,"Slår inn foran mål"],[1,"redning",11,95,51,"Keeper fanger avslutningen"],[1.4,"fører",11,93,56,"Holder ballen og ser opp"]]);wingBreak=true;
    }
    finishAttack(...chance);
  }
  fill(90*6);
  const counts=[[0,0,0],[0,0,0]];
  let score=[0,0];
  frames.forEach((f,i)=>{
    f.index=i;
    if(f.type==="feiring"){score=score.slice();score[f.id<11?0:1]++}
    f.score=score;f.stats=counts.map(r=>r.slice());
    const side=f.previousOwner<11?0:1;
    if(f.type==="pasning"||f.type==="innlegg")counts[side][0]++;
    if(f.type==="mål"||f.type==="redning")counts[side][1]++;
    if(!["avspark","corner","feiring"].includes(f.type))counts[side][2]+=f.end-f.start;
  });
  return frames;
}
let timeline,scheme,modelInput;
function model(){
  // Host snapshots may replace equivalent player arrays. Compare their stable
  // identities once per update and keep the per-frame path allocation-free.
  if(modelInput&&modelInput.xi===state.xiCards&&modelInput.half===state.firstHalfCards&&modelInput.id===state.id&&modelInput.opp===state.opp&&modelInput.channel===state.channel&&modelInput.firstChannel===state.firstChannel&&modelInput.tactic===state.tactic&&modelInput.corner===state.corner&&modelInput.edition===state.matchEdition&&modelInput.movement===state.movementVersion&&modelInput.balance===state.balanceVersion&&modelInput.round===state.rivalRound&&modelInput.formation===state.formation&&modelInput.firstFormation===state.firstFormation&&modelInput.tacticalVersion===state.tacticalVersion&&modelInput.lawVersion===state.lawVersion&&modelInput.penaltyTaker===state.penaltyTaker)return timeline;
  const cards=SFC.lineup(state);
  const cardKey=team=>(team||[]).map(p=>[p.id,p.num,p.role,...SFC.keys(p.role).map(k=>p.attrs[k])].join("/")).join(",");
  const key=[state.id,state.opp,state.matchEdition,state.movementVersion,state.balanceVersion,state.tactic,state.corner,state.rivalRound,state.formation,state.firstFormation,state.channel,state.firstChannel,state.lawVersion,state.penaltyTaker,state.tacticalVersion,cardKey(cards),cardKey(state.firstHalfCards)].join("|");
  if(!timeline||scheme!==key){
    timeline=state.matchEdition===2?SFC.openPlay({...SFC.fixtureConfig(state),events:SFC.fixturePlan(state)},SFC):buildGame(state.tactic,state.corner,cards,state.id,state.opp,state.id===46&&state.baseline!=="ny",state.firstHalfCards,state.rivalRound);
    scheme=key;
  }
  modelInput={channel:state.channel,firstChannel:state.firstChannel,xi:state.xiCards,half:state.firstHalfCards,id:state.id,opp:state.opp,tactic:state.tactic,corner:state.corner,edition:state.matchEdition,movement:state.movementVersion,balance:state.balanceVersion,round:state.rivalRound,formation:state.formation,firstFormation:state.firstFormation,tacticalVersion:state.tacticalVersion,lawVersion:state.lawVersion,penaltyTaker:state.penaltyTaker};
  return timeline;
}
// Calculate the path, facing direction and footfall phase once for each action.
function prepareMotion(frames){
 const distanceRun=new Float64Array(22),lastFacing=new Int8Array(22);
 let cutStart=0,referee=[49,61],refereeDistance=0,lastGoal=null;
 for(let index=0;index<frames.length;index++){
  const f=frames[index],prev=frames[index-1],next=frames[index+1],duration=f.end-f.start;
  if(f.type==="feiring")lastGoal=index;
  if(lastGoal!==null&&(f.half!==frames[lastGoal].half||f.start-frames[lastGoal].start>=5.2||f.mode==="shot"))lastGoal=null;
  f.goalAnnouncement=lastGoal;
  if(Number.isFinite(f.wallPeak)){
   const leap={players:f.wall,peak:f.wallPeak};
   f.wallLeap=leap;
   if(prev&&f.wallPeak-prev.end<.24)prev.wallLeap=leap;
   if(next&&next.start-f.wallPeak<.24)next.wallLeap=leap;
  }
  const cut=action=>!action||action.restartCut||(!action.restartPlacement&&(action.restart||action.type==="avspark"||action.type==="corner"));
  if(cut(f))cutStart=index;
  f.cutStart=cutStart;
  const attack=(f.previousOwner<11?1:-1)*(f.homeDir||1);
  const endOfPlay=axis=>(f.next[5][axis]+f.next[16][axis]+f.to[axis])/3;
  const aim=[clamp(endOfPlay(0)-attack*5,12,88),clamp(endOfPlay(1)+10,13,87)];
  if(index===0||f.type==="avspark")referee=[49,61];
  const gap=Math.hypot((aim[0]-referee[0])*1.05,(aim[1]-referee[1])*.68);
  const step=Math.min(gap,duration*4.9);
  f.refereeFrom=referee;f.refereeStride=refereeDistance;
  referee=blend(referee,aim,gap?step/gap:0);f.refereeTo=referee;refereeDistance+=step;
  if(f.naturalTouch&&prev?.mode==="pass"&&prev.play!=="keeperClaim"&&prev.id===f.previousOwner&&!prev.headDelivery&&["pass","carry","shot"].includes(f.mode)){
   const time=Math.min(.38,duration*(f.mode==="carry"?1:f.release));
   const dx=prev.to[0]-prev.from[0],dy=prev.to[1]-prev.from[1],metres=Math.hypot(dx*1.05,dy*.68);
   const speed=metres/Math.max(.05,(prev.end-prev.start)*(1-prev.release));
   if(metres>.1&&time>.12){
    const cushion=prev.passPath?clamp(.37-(prev.controlSkill-55)*.003,.19,.44):.32;
    f.firstTouch={time,dx:dx/metres,dy:dy/metres,speed:Math.min(5.5,speed*cushion)};
   }
  }
  f.motion=new Float64Array(22*4);f.strideStart=distanceRun.slice();f.facing=new Int8Array(22);
  for(let id=0;id<22;id++){
   const a=f.positions[id],b=f.next[id];
   for(let axis=0;axis<2;axis++){
    const delta=b[axis]-a[axis];
    const tangent=neighbor=>{
     if(!neighbor)return 0;
     const step=(neighbor.next[id][axis]-neighbor.positions[id][axis])*duration/(neighbor.end-neighbor.start);
     return step*delta<=0?0:2*delta*step/(delta+step);
    };
    f.motion[id*4+axis*2]=cut(f)?0:tangent(prev);
    f.motion[id*4+axis*2+1]=cut(next)?0:tangent(next);
   }
   const dx=b[0]-a[0],dy=b[1]-a[1];
   if(cut(f)||!lastFacing[id])lastFacing[id]=(id<11?1:-1)*(f.homeDir||1);
   if(Math.abs(dx)>.38&&Math.abs(dx)>.16*Math.abs(dy))lastFacing[id]=Math.sign(dx);
   f.facing[id]=lastFacing[id];
   distanceRun[id]+=Math.hypot(dx*1.05,dy*.68);
  }
 }
 let cutEnd=frames.length-1;
 for(let i=frames.length-1;i>=0;i--){
  frames[i].cutEnd=cutEnd;
  if(frames[i].cutStart===i)cutEnd=i-1;
 }
 return frames;
}
function runner(frames,index,id,p){
 const f=frames[index];
 if(!f.motion)prepareMotion(frames);
 const a=f.positions[id],b=f.next[id];
 if(f.keeperRead!=null&&id===f.keeper){
  const reach=clamp((p-f.keeperRead)/(1-f.keeperRead),0,1);
  return blend(a,b,reach*reach*(3-2*reach));
 }
 const k=id*4,p2=p*p,p3=p2*p;
 const move=3*p2-2*p3,left=p3-2*p2+p,right=p3-p2,m=f.motion;
 return [a[0]+(b[0]-a[0])*move+m[k]*left+m[k+1]*right,
         a[1]+(b[1]-a[1])*move+m[k+2]*left+m[k+3]*right];
}
function frameTime(frames,seconds){
  const t=clamp(seconds,0,frames[frames.length-1].end);
  let lo=0,hi=frames.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(frames[mid].end<=t)lo=mid+1;else hi=mid}
  const f=frames[lo],p=clamp((t-f.start)/(f.end-f.start),0,1);
  return {lo,p,f,t};
}
function sample(seconds,archive=false){
  const frames=model(archive),{lo,p,f,t}=frameTime(frames,seconds);
  const positions=f.positions.map((pos,i)=>runner(frames,lo,i,p));
  if(f.edition===2)return sampleLeague(frames,lo,p,positions,archive);
  if(["feiring","avspark","corner"].includes(f.type))return {positions,ball:f.to,carrier:f.type==="feiring"?null:f.id,receiver:null,caption:f.type==="avspark"?"Avspark fra midtsirkelen":f.type==="corner"?"Stukerrt gjør klar hjørnesparket":"Mål! Ballen er i nettet.",from:f.from,flight:0,type:f.type,phase:p,frame:f,height:0};
  const carried=f.type==="fører",release=carried?0:.15,flight=clamp((p-release)/(1-release),0,1);
  const foot=touch(positions[f.id],f.id),isStrike=f.type==="mål",carrier=carried?f.id:p<release?f.previousOwner:flight>.975&&!isStrike?f.id:null;
  const sourcePos=touch(positions[f.previousOwner],f.previousOwner);
  let ball;if(carried){
    const touches=Math.sin(p*Math.PI)*Math.abs(Math.sin((t-f.start)*Math.PI*1.6));
    const dirX=f.next[f.id][0]-f.positions[f.id][0],dirY=f.next[f.id][1]-f.positions[f.id][1];
    const norm=Math.max(1,Math.hypot(dirX,dirY));ball=[foot[0]+touches*.85*dirX/norm,foot[1]+touches*.85*dirY/norm];
  }else if(p<release){ball=blend(f.from,sourcePos,p/release)}else{
    const releasePos=runner(frames,lo,f.previousOwner,release);
    ball=blend(touch(releasePos,f.previousOwner),f.to,flight);
  }
  const subject=label(carried?f.id:f.previousOwner,archive),recipient=label(f.id,archive);
  let caption=carried?`${subject} fører ballen`:f.type==="mål"?`${subject} skyter mot mål`:f.type==="redning"?`${subject} skyter · ${recipient} går for redningen`:f.type==="brudd"?`${recipient} går i brudd`:`${subject} ${f.type==="innlegg"?"slår inn til":"spiller til"} ${recipient}`;
  const arc=f.type==="innlegg"?26:f.type==="mål"?13:f.type==="redning"?10:3;
  const height=carried?0:f.headDelivery?Math.sin(Math.PI*flight)*24+flight*22:f.header?(1-flight)*22+Math.sin(Math.PI*flight)*5:Math.sin(Math.PI*flight)*arc;
  if(f.header)caption=f.type==="mål"?subject+" header mot mål":subject+" header – "+recipient+" strekker seg";
  return {positions,ball,carrier,receiver:carried||isStrike?null:f.id,caption,from:f.from,flight,type:f.type,phase:p,frame:f,height};
}
const footAtRelease=new WeakMap();
function leagueBall(frames,index,p,positions=null){
 const f=frames[index],owner=f.previousOwner,id=f.id;
 const at=i=>positions?positions[i]:runner(frames,index,i,p);
 const startOffset=[f.from[0]-f.positions[owner][0],f.from[1]-f.positions[owner][1]];
 const length=f.end-f.start,mode=f.mode;
 let ball=f.from,carrier=null,receiver=null,flight=0,height=0;
 if(mode==="still"){
  if(f.type!=="feiring"&&f.play!=="freeKickSteps"&&f.play!=="freeKickRun")carrier=id;
  if(f.restartPlacement){
   const settle=clamp(p/.8,0,1),travel=settle*settle*(3-2*settle);
   ball=blend(f.from,f.to,travel);
   if(settle<1)carrier=null;
  }
  if(f.naturalTouch&&f.type==="innkast")height=16*p*p*(3-2*p);
 }else if(f.play==="secondBall"){
  // The deflection loses speed on the grass. Its first landing and smaller
  // second hop take real seconds, even when the players reach it early.
  const elapsed=p*length,travel=-Math.expm1(-f.drag*elapsed)/-Math.expm1(-f.drag*length);
  ball=blend(f.from,f.to,travel);flight=p;
  const landing=Math.min(length*.70,.33+f.startHeight*.018);
  const hop=Math.min(length-landing,landing*.48);
  if(elapsed<landing){
   const u=elapsed/landing;
   height=(1-u)*f.startHeight+4*u*(1-u)*(f.deflection==="post"?4.8:3.1);
  }else if(elapsed<landing+hop){
   const u=(elapsed-landing)/hop;height=4*u*(1-u)*(1+f.startHeight*.11);
  }
  if(length-elapsed<.20)receiver=id;
 }else if(mode==="tackle"&&f.naturalTouch){
  const closing=clamp((p-.64)/.36,0,1),transfer=closing*closing*(3-2*closing);
  const oldFoot=at(owner),newFoot=at(id);
  const held=[oldFoot[0]+startOffset[0],oldFoot[1]+startOffset[1]];
  const won=[newFoot[0]+f.to[0]-f.next[id][0],newFoot[1]+f.to[1]-f.next[id][1]];
  ball=blend(held,won,transfer);
  carrier=p<.71?owner:p>.93?id:null;receiver=p<.93?id:null;
 }else if(mode==="carry"){
  const endOffset=[f.to[0]-f.next[id][0],f.to[1]-f.next[id][1]];
  const dx=f.next[id][0]-f.positions[id][0],dy=f.next[id][1]-f.positions[id][1],d=Math.max(1,Math.hypot(dx,dy));
  const rolling=Math.sin(Math.PI*p)*Math.abs(Math.sin(length*p*Math.PI*1.65))*Math.min(1.15,d*.2);
  const foot=at(id);
  ball=[foot[0]+mix(startOffset[0],endOffset[0],p)+dx/d*rolling,foot[1]+mix(startOffset[1],endOffset[1],p)+dy/d*rolling];carrier=id;
  if(f.type==="sikrer"){
   const settle=p*p*(3-2*p);
   height=f.outlet||f.keeperAction?mix(f.handHeight??11,f.outlet?8.5:0,settle):11*(1-p);
  }
 }else{
  const loose=mode==="loose",release=loose?0:f.release;
  const outlet=f.play==="keeperRoll"||f.play==="keeperThrow",releaseHeight=f.play==="keeperRoll"?1.5:14;
  let releasePos=footAtRelease.get(f);
  if(!releasePos){releasePos=loose?f.from:runner(frames,index,owner,release);footAtRelease.set(f,releasePos)}
  const dx=f.to[0]-releasePos[0],dy=f.to[1]-releasePos[1],d=Math.max(1,Math.hypot(dx,dy));
  const offset=[dx/d*.95,dy/d*.95],kick=loose?f.from:[releasePos[0]+offset[0],releasePos[1]+offset[1]];
  if(p<release){
   const turn=p/release;
   const foot=at(owner);
   ball=[foot[0]+mix(startOffset[0],offset[0],turn),foot[1]+mix(startOffset[1],offset[1],turn)];carrier=owner;
   if(f.overhead)height=16;
   if(outlet)height=mix(8.5,releaseHeight,turn*turn*(3-2*turn));
   if(f.header&&mode==="shot")height=17;
  }else{
   flight=clamp((p-release)/(1-release),0,1);
   const slowing=f.passPath==="roll"?.32:f.passPath==="drive"?.18:f.passPath==="loft"?.08:mode==="shot"?.06:.16;
   const travel=flight+slowing*flight*(1-flight),arc=Math.sin(Math.PI*flight);
   ball=blend(kick,f.to,travel);const bend=(f.curve||0)*arc*(f.homeDir||1);
   ball=[ball[0]-dy/d*bend,ball[1]+dx/d*bend];
   if(f.freeKickBend){
    const length=Math.hypot(dx*1.05,dy*.68)||1,across=f.freeKickBend*arc;
    ball=[ball[0]-dy*.68/length*across/1.05,ball[1]+dx*1.05/length*across/.68];
   }
   height=arc*f.loft;
   if(f.overhead)height+=(1-flight)*16;
   if(f.headDelivery)height+=flight*17;
   if(f.header&&mode==="shot")height+=(1-flight)*17;
   if(outlet)height+=(1-flight)*releaseHeight;
   if(f.finish==="save"||f.play==="keeperClaim")height+=flight*(f.handHeight??11);
   if(f.impactHeight)height+=flight*f.impactHeight;
   if(f.parry&&loose)height+=(1-flight)*(f.handHeight??11);
   if(mode!=="shot"||f.finish==="save"||f.finish==="block")receiver=id;
  }
 }
 if(f.firstTouch&&carrier===owner){
  const {time,dx,dy,speed}=f.firstTouch,elapsed=p*length;
  if(elapsed<time){
   // Absorb a proportion of the incoming pace and finish the touch at rest.
   const remaining=1-elapsed/time,roll=speed*elapsed*remaining*remaining;
   ball=[ball[0]+roll*dx,ball[1]+roll*dy];
  }
 }
 return {ball,carrier,receiver,flight,height};
}
function sampleLeague(frames,index,p,positions,archive){
 const f=frames[index];
 return {...leagueBall(frames,index,p,positions),positions,caption:shortMatchCaption(f,p,archive),from:f.from,type:f.type,phase:p,frame:f};
}
function cameraBall(seconds,archive,frame){
 const frames=model(archive),{lo,p,f}=frameTime(frames,seconds);
 if(f.edition!==2)return sample(seconds,archive);
 if(f.segment!==frame.segment)return {ball:seconds<frame.start?frame.from:frame.to,height:0};
 return {...leagueBall(frames,lo,p),frame:f,type:f.type,phase:p};
}
function shortMatchCaption(f,p,archive){
 const homeCards=SFC.lineup(state),before=state.firstHalfCards;
 const players=f.half===0&&before?before:homeCards;
 const name=i=>i<11?(players?.[i]?.name||label(i,archive)):awayPlayers(archive)[i-11].name.split(" ").at(-1);
 if(f.type==="feiring")return name(f.shooter)+" scorer!";
 if(f.play==="freeKickSteps")return "Muren stiller opp foran "+name(f.id);
 if(f.play==="freeKickRun")return name(f.id)+" tar sats";
 if(f.play==="secondBall"){
  const left=(1-p)*(f.end-f.start);
  if(left<.16)return name(f.id)+" er først på returen";
  if(p>.36)return name(f.id)+" og "+name(f.challenger)+" går etter ballen";
  return f.deflection==="post"?"Stolpe! Ballen er løs":f.deflection==="block"?"Blokkert! Ballen er løs":name(f.keeper)+" gir retur";
 }
 const after=f.aftermath,t=f.start+(f.end-f.start)*p;
 if(after&&t<after.at+2.6){
  if(after.finish==="post")return name(after.shooter)+" treffer stolpen!";
  if(after.finish==="wide")return name(after.shooter)+" skyter utenfor";
  if(after.finish==="block")return name(after.marker)+" blokkerer!";
  if(after.finish==="save"&&!after.doubleSave&&after.keeperAction==="spread")return name(after.keeper)+" gjør seg stor og stopper avslutningen";
  if(after.finish==="save"&&!after.doubleSave&&after.keeperAction==="dive")return name(after.keeper)+" kaster seg og holder skuddet";
  if(after.finish==="save")return name(after.keeper)+(after.doubleSave?" med dobbeltredning!":after.parry?" slår den ut!":" holder skuddet");
 }
 if(f.restart)return f.action;
 if(f.mode==="shot"){
  const subject=name(f.shooter);
  if(p<f.release)return (f.header?subject+" går opp i feltet":subject+" gjør seg klar til skudd");
  if(f.freeKickRoute==="around")return subject+" skrur den rundt muren";
  if(f.freeKickRoute==="over")return subject+" løfter den over muren";
  return f.header?subject+" header":f.chance[3]==="freeKick"?subject+" skrur frisparket":subject+" skyter";
 }
 if(f.play==="keeperClaim"||f.play==="keeperSweep"){
  if(p<f.release)return name(f.previousOwner)+(f.play==="keeperClaim"?" ser inn i feltet":" ser løpet i bakrommet");
  const keeper=name(f.keeper);
  return f.play==="keeperClaim"?keeper+" kommer ut for å fange innlegget":keeper+" stormer ut foran "+name(f.intended);
 }
 if(f.type==="sikrer"&&f.keeperAction==="claim")return name(f.id)+" plukker ned innlegget";
 if(f.play==="sweepControl")return name(f.id)+" bryter med beina";
 if(f.play==="keeperRoll")return name(f.previousOwner)+" triller til "+name(f.id);
 if(f.play==="keeperThrow")return name(f.previousOwner)+" kaster ut til "+name(f.id);
 if(f.play==="throwIn")return name(f.previousOwner)+" kaster inn til "+name(f.id);
 if(f.play==="cornerWon")return name(f.id)+" klarerer til corner";
 if(f.play==="fouled")return name(f.id)+" får frispark";
 if(f.type==="tungtouch")return name(f.id)+" får en tung førstetouch";
 if(f.play==="pressWin")return name(f.id)+" snapper opp ballen";
 if(f.type==="sikrer")return name(f.id)+" holder skuddet";
 if(f.type==="retur")return name(f.id)+" tar returen";
 if(f.type==="takling")return name(f.id)+(p<.78?" setter inn taklingen":" vinner duellen");
 if(f.type==="brudd"){
  if(p<f.release&&Number.isInteger(f.intended))return name(f.previousOwner)+" ser etter "+name(f.intended);
  if(p<f.release+(1-f.release)*.70)return name(f.id)+" leser pasningen";
  return name(f.id)+" bryter pasningen";
 }
 if(f.play==="overlapRun")return name(f.id)+" trekker innover";
 if(f.play==="overlap")return name(f.id)+" kommer på overlapp";
 if(f.play==="wallFirst")return name(f.previousOwner)+" spiller og går";
 if(f.play==="layoff")return name(f.previousOwner)+" legger igjen";
 if(f.play==="oneTwo"&&f.returnRun)return p<.85?name(f.previousOwner)+" spiller tilbake til "+name(f.id):name(f.id)+" får den tilbake";
 if(f.mode==="carry")return name(f.id)+" fører";
 if(f.type==="innlegg")return name(f.previousOwner)+" slår inn til "+name(f.id);
 if(f.type==="langpasning")return name(f.previousOwner)+" vender mot "+name(f.id);
 return name(f.previousOwner)+" → "+name(f.id);
}

"use strict";
const goalWidth=7.32,goalHeight=2.44,goalDepth=2.25;
const goalArt=new Map();
function goalGeometry(project,right,mode){
 const sign=right?1:-1,line=right?100:0,flat=mode==="tactics";
 // Use the pitch's coordinates for all four feet. Vertical scale matches
 // the enlarged broadcast sprites, keeping the crossbar above the keeper.
 const point=(depth,across,height)=>{
  const y=50+across/.68,base=project([line+sign*depth/1.05,y]);
  return flat?base:[base[0]+sign*height*1.9,base[1]-height*(23.0+(y-50)*.027)];
 };
 const edge=goalWidth/2,foot=[point(0,-edge,0),point(0,edge,0)],top=[point(0,-edge,goalHeight),point(0,edge,goalHeight)];
 const back=[point(goalDepth,-edge,0),point(goalDepth,edge,0)],eave=[point(1.40,-edge,2.13),point(1.40,edge,2.13)];
 return {right,flat,point,foot,top,back,eave};
}
function goalTube(g,pts,size,front){
 g.lineJoin="round";g.lineCap="round";
 strokePath(g,pts,front?"#31463fd9":"#364d45be",size+1.6);
 strokePath(g,pts,front?"#cbd6d0":"#a8b8b0",size);
 if(front)strokePath(g,pts.map(([x,y])=>[x-.48,y-.45]),"#fffcdf",Math.max(1,size*.39));
}
function netDeflection(across,level,contact){
 if(!contact)return 0;
 // Bottom pegs, roof cord and side seams stay fastened to their supports.
 const pins=clamp((goalWidth/2-Math.abs(across))*2.2,0,1)*clamp(Math.min(level,1-level)*6,0,1);
 return pins*contact.power*Math.exp(-((across-contact.across)**2)/3.2-((level-contact.level)**2)/.14);
}
function goalMesh(g,geo,contact,nearOnly=false){
 const {point,flat}=geo,edge=goalWidth/2;
 if(flat){
  if(nearOnly)return;
  pathFill(g,[...geo.foot,geo.back[1],geo.back[0]],"#dbe7db1f");
  const grid="#c3d6c784";
  for(let i=1;i<8;i++){const a=-edge+i*goalWidth/8;strokePath(g,[point(0,a,0),point(goalDepth,a,0)],grid,.85)}
  strokePath(g,[point(goalDepth*.52,-edge,0),point(goalDepth*.52,edge,0)],grid,1);
  goalTube(g,[geo.foot[0],geo.back[0],geo.back[1],geo.foot[1]],1.65,false);return;
 }
 const [bottomFar,bottomNear]=geo.back,[rimFar,rimNear]=geo.eave,[farFoot,nearFoot]=geo.foot,[farTop,nearTop]=geo.top;
 const sag=(a)=>1-(a/edge)**2;
 function rear(u,v){
  const a=-edge+goalWidth*u,loose=sag(a),amplitude=netDeflection(a,v,contact);
  return point(mix(goalDepth,1.4,v)+loose*Math.sin(Math.PI*v)*.11+amplitude,a,2.13*v-loose*Math.sin(Math.PI*v)*.045);
 }
 function roof(u,v){
  const a=-edge+goalWidth*u;return point(1.4*v,a,mix(goalHeight,2.13,v)-sag(a)*Math.sin(Math.PI*v)*.10);
 }
 function sheet(at,cols,rows,ink){
  g.beginPath();
  for(let i=0;i<=cols;i++){
   for(let j=0;j<=rows;j++){const [x,y]=at(i/cols,j/rows);if(j)g.lineTo(x,y);else g.moveTo(x,y)}
  }
  for(let j=0;j<=rows;j++){
   for(let i=0;i<=cols;i++){const [x,y]=at(i/cols,j/rows);if(i)g.lineTo(x,y);else g.moveTo(x,y)}
  }
  g.strokeStyle=ink;g.lineWidth=.92;g.stroke();
 }
 function side(a){
  const at=(u,v)=>point(u*mix(goalDepth,1.4,v),a,v*mix(goalHeight,2.13,u));
  pathFill(g,[at(0,0),at(1,0),at(1,1),at(0,1)],"#d5e0d018");
  sheet(at,3,6,"#d4dfd27f");
 }
 if(!nearOnly){
  pathFill(g,[farFoot,nearFoot,bottomNear,bottomFar],"#112b2870");
  pathFill(g,[bottomFar,bottomNear,rimNear,rimFar],"#b8cdbb26");
  goalTube(g,[bottomFar,bottomNear],1.45,false);
  goalTube(g,[farTop,rimFar,bottomFar],1.4,false);
  side(-edge);sheet(rear,12,6,"#c1d5c682");
 }
 pathFill(g,[farTop,nearTop,rimNear,rimFar],"#d6e1d417");sheet(roof,12,2,"#e5e9d77c");
 side(edge);goalTube(g,[nearTop,rimNear,bottomNear],1.55,false);
}
function goalFrame(g,geo){
 if(geo.flat){
  for(const p of geo.foot)ellipse(g,...p,2.3,2.3,"#f8f6df");return;
 }
 // The crossbar and uprights form a fixed frame. Only the mesh moves.
 goalTube(g,[geo.foot[0],geo.top[0],geo.top[1],geo.foot[1]],3.35,true);
 for(const [x,y] of geo.foot)ellipse(g,x,y,2.55,1.7,"#e2e8db");
}
function goalLayers(project,right,mode){
 const key=mode+"/"+right;
 if(goalArt.has(key))return goalArt.get(key);
 const geo=goalGeometry(project,right,mode),all=[...geo.foot,...geo.top,...geo.eave,...geo.back];
 const x=Math.floor(Math.min(...all.map(p=>p[0])))-13,y=Math.floor(Math.min(...all.map(p=>p[1])))-6;
 const w=Math.ceil(Math.max(...all.map(p=>p[0]))-x)+14,h=Math.ceil(Math.max(...all.map(p=>p[1]))-y)+8;
 function bake(paint){
  const cv=document.createElement("canvas");cv.width=w*2;cv.height=h*2;const g=cv.getContext("2d");g.setTransform(2,0,0,2,-2*x,-2*y);paint(g);return cv;
 }
 const base=bake(g=>{goalMesh(g,geo,null);goalFrame(g,geo)}),front=bake(g=>{goalMesh(g,geo,null,true);goalFrame(g,geo)});
 const bounds={left:x+10,right:x+w-10,top:y+3,bottom:y+h-4};
 const layer={geo,base,front,x,y,w,h,bounds};goalArt.set(key,layer);return layer;
}
function net(g,project,right,contact=null,mode="tv",front=false){
 const art=goalLayers(project,right,mode);
 if(contact&&Math.abs(contact.power)>.012&&mode!=="tactics"){
  g.save();goalMesh(g,art.geo,contact,front);goalFrame(g,art.geo);g.restore();
 }else g.drawImage(front?art.front:art.base,art.x,art.y,art.w,art.h);
}
function netContact(scene){
 if(scene.type!=="feiring"||!scene.frame.chance)return null;
 const elapsed=scene.phase*(scene.frame.end-scene.frame.start)-.14;
 if(elapsed<0)return null;
 if(elapsed>.84)return null;
 const power=.58*Math.sin(Math.PI*Math.min(1,elapsed/.17)/2)*Math.cos(Math.max(0,elapsed-.15)*11.5)*Math.exp(-elapsed*4.6);
 return {power,across:clamp((scene.ball[1]-50)*.68,-goalWidth/2,goalWidth/2),level:finishHeight(scene.frame)/2.13};
}
function finishHeight(frame){
 const info=frame.chance?.[5]||{},mixup=info.variation??.45;
 if(info.high===true)return 1.48+mixup*.35;
 if(info.high===false)return .16+mixup*.33;
 return .20+1.32*mixup*mixup;
}
function goalBallPosition(scene){
 if(scene.type!=="feiring"||!scene.frame?.naturalTouch||!scene.frame.chance)return scene.ball;
 const t=scene.phase*(scene.frame.end-scene.frame.start),right=scene.ball[0]>50,sign=right?1:-1;
 const initial=Math.abs(scene.ball[0]-(right?100:0)),contact=(goalDepth-.88*finishHeight(scene.frame)/2.13)/1.05;
 const rush=1-(1-clamp(t/.17,0,1))**2;
 const recoil=t<=.17?0:.32*(1-Math.exp(-4.3*(t-.17)));
 return [(right?100:0)+sign*(mix(initial,contact,rush)-recoil),scene.ball[1]];
}
function finishElevation(scene){
 const frame=scene.frame;
 if(!frame?.naturalTouch||!frame.chance)return 0;
 if(frame.mode==="shot"&&frame.finish==="goal")return finishHeight(frame)*23*(scene.flight||0)**1.35;
 if(scene.type!=="feiring")return 0;
 const t=scene.phase*(frame.end-frame.start),fall=Math.max(0,t-.16),h=finishHeight(frame);
 const landed=Math.sqrt(h/5.4),bounce=Math.max(0,fall-landed);
 return 23*(fall<landed?Math.max(0,h-5.4*fall*fall):Math.max(0,1.3*bounce-5.4*bounce*bounce));
}


const TVW=1440,TVH=960;
const terraceScale=TVH/780;
const tvArt=new Map();
let nextGroundArt=null,groundWarmPending=false;
const terraceClub=()=>SFC.secondClubHosts(state.groundRound)?state.opp:0;
const tvSurfaces=new WeakMap(),pitchSizes=new WeakMap();
function observePitch(cv){
 cv.addEventListener?.("contextrestored",()=>tvSurfaces.delete(cv));
 if(typeof ResizeObserver!=="function")return;
 new ResizeObserver(entries=>{
  const {width,height}=entries[0].contentRect;pitchSizes.set(cv,{width,height});
 }).observe(cv);
}
const grassPoint=(p)=>{
  const fraction=p[1]/100,side=mix(121,49,fraction);
  return [side+(TVW-side*2)*p[0]/100,mix(99,698,fraction)*terraceScale];
};
// The tactical board uses the same metres per pixel in both directions (105 × 68 m).
const flatPoint=([x,y])=>[TVW/2+(x-50)*13.6,TVH/2+(y-50)*13.6*68/105];
const pointFor=(mode,p)=>mode==="tactics"?flatPoint(p):grassPoint(p);
function pathFill(g,pts,color){
  g.fillStyle=color;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();
}
function strokePath(g,pts,color,width=1,close=false){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));if(close)g.closePath();g.stroke();
}
function ellipse(g,x,y,w,h,fill){g.fillStyle=fill;g.beginPath();g.ellipse(x,y,Math.max(.1,w),Math.max(.1,h),0,0,Math.PI*2);g.fill()}
function pitchLines(g,project,color){
  const line=(pts,w=2)=>strokePath(g,pts.map(project),color,w);
  const rect=(x,y,w,h)=>line([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]]);
  const arc=(x,y,rx,ry,a,b)=>line(Array.from({length:42},(_,i)=>[x+rx*Math.cos(a+(b-a)*i/41),y+ry*Math.sin(a+(b-a)*i/41)]));
  rect(0,0,100,100);line([[50,0],[50,100]]);arc(50,50,8.71,13.46,0,2*Math.PI);
  const spot=(p)=>{const [x,y]=project(p);ellipse(g,x,y,2.6,2.1,color)};
  spot([50,50]);for(const right of [false,true]){const flip=x=>right?100-x:x;
    rect(flip(0),20.35,(right?-1:1)*15.71,59.3);rect(flip(0),36.52,(right?-1:1)*5.24,26.96);spot([flip(10.47),50]);
    arc(flip(10.47),50,8.71,13.46,right?Math.PI-.925:-.925,right?Math.PI+.925:.925);
  }
  for(const [x,y,a] of [[0,0,0],[100,0,Math.PI*.5],[100,100,Math.PI],[0,100,Math.PI*1.5]])arc(x,y,.95,1.47,a,a+Math.PI*.5);
}
function turf(g,project,mode,ground){
  const corners=[[0,0],[100,0],[100,100],[0,100]].map(project);
  pathFill(g,corners,"#347653");
  const stripeCount=ground%3===2?12:16;
  const greens=[["#357d51","#3f885a"],["#36754f","#418158"],["#397a51","#44845b"]][ground%3];
  for(let i=0;i<stripeCount;i++){const a=i/stripeCount*100,b=(i+1)/stripeCount*100;pathFill(g,[[a,0],[b,0],[b,100],[a,100]].map(project),greens[Number(i%2===0)])}
  if(ground%3===2)for(let y=0;y<100;y+=25)pathFill(g,[[0,y],[100,y],[100,y+12.5],[0,y+12.5]].map(project),"#c9eac60b");
  g.save();g.beginPath();corners.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.clip();
  const grass=rngFor(937);for(let i=0;i<(mode==="tactics"?2100:12500);i++){
    const x=grass()*TVW,y=grass()*TVH;g.fillStyle=i%3?"#c5ec8e13":"#07211016";g.fillRect(x,y,1+grass()*2,.7+grass()*.8);
  }
  const lamp=g.createRadialGradient(TVW*.52,TVH*.48,60,TVW*.52,TVH*.48,TVW*.62);
  lamp.addColorStop(0,"#a3cf7f13");lamp.addColorStop(.63,"#274f410c");lamp.addColorStop(1,"#071f35a8");g.fillStyle=lamp;g.fillRect(0,0,TVW,TVH);g.restore();
  pitchLines(g,project,mode==="tactics"?"#dcebc4a8":"#eff1caad");
}
const rngFor=SFC.rng;
function stand(g,side,venue){
  const local=kits[venue]||["#b52d36","#e9ceac"],r=rngFor((side==="north"?431:883)+venue*143),north=side==="north";
  const y0=north?0:728;
  const palettes=["#82534c","#a36a62","#cfc3aa","#797e87","#73828a","#d44948","#b33538","#af8c6b","#768476","#5b6d74"];
  if(venue){palettes[0]=local[0];palettes[1]=local[1];palettes[5]=local[0];palettes[6]=local[0]}
  g.fillStyle="#19232a";g.fillRect(0,y0,TVW,north?72:52);
  const rows=north?10:5;
  for(let row=0;row<rows;row++){
    const y=y0+row*6,offset=row%2*4;
    g.fillStyle=row%2?"#28333b":"#293740";g.fillRect(0,y+1,TVW,5);
    for(let i=0;i<193;i++){
      const x=i*7.8+offset+r()*1.5;
      if(((i+row*.16)%32)<2)continue;
      const colour=palettes[Math.floor(r()*palettes.length)];g.fillStyle="#0c171c";g.fillRect(x,y,5,5);g.fillStyle=colour;g.fillRect(x+.6,y+2,3.8,2.8);
      g.fillStyle=r()>.5?"#b8a799":"#756964";g.fillRect(x+1.4,y+.6,2,1.7);
      if(r()>.94){g.fillStyle="#d6b7a3";g.fillRect(x-.4,y+1,1,2.5)}
    }
  }
  if(north){
    for(let i=0;i<6;i++){const x=i*247+16;g.fillStyle="#202d32";g.fillRect(x,0,5,58);g.fillStyle="#718086";g.fillRect(x,6,2,45)}
    for(let x=45;x<TVW;x+=137){g.fillStyle="#4a3638";g.fillRect(x,48,61,12);g.fillStyle=local[0];g.fillRect(x,50,61,6);g.fillStyle=local[1];g.fillRect(x+7,51,2,9);g.fillRect(x+5,53,52,2)}
  }
}
function advertising(g,venue){
  g.fillStyle="#122922";g.fillRect(0,62,TVW,27);g.fillStyle="#708476";g.fillRect(0,61,TVW,2);
  const name=SFC.clubs[venue][0].toLocaleUpperCase("nb-NO");
  const names=[name,"STUKERRT LEAGUE",venue?SFC.grounds[venue].toLocaleUpperCase("nb-NO"):"HEIA STUKERRT",name];
  for(let i=0;i<10;i++){const x=i*151-22;g.fillStyle=i%4===0?"#ba3f46":i%4===2?"#18382e":"#192d29";g.fillRect(x,65,149,16);
    g.font="bold 10px Arial";g.textBaseline="middle";g.textAlign="center";g.fillStyle=i%4===0?"#ffedcd":"#aad4ad";g.fillText(names[i%4],x+75,73);
    g.fillStyle="#d5efcb13";for(let j=1;j<16;j+=3)g.fillRect(x,65+j,149,.6);
  }
  g.fillStyle="#c6d9bb4a";g.fillRect(0,82,TVW,1);
}
function auxGround(g){
  for(const x of [520,782]){g.fillStyle="#152d29";g.fillRect(x,708,130,12);g.fillStyle="#78909a";g.fillRect(x,705,130,3);for(let i=0;i<10;i++){g.fillStyle=i%3?"#963d3a":"#62767b";g.fillRect(x+5+i*12,711,6,5)}}
}
function endStandPoint(right,metres,y,lift=0){
 const [x,base]=grassPoint([(right?100:0)+(right?1:-1)*metres/1.05,y]);return [x,base-lift];
}
function endTerrace(g,right,venue){
 const sign=right?1:-1,r=rngFor(1530+37*venue+Number(right));
 const home=kits[venue]||["#b44347","#e9d8b7"],palette=["#767d79","#697e89","#584f58","#b3a17d","#60575a",home[0],home[0],home[1]];
 const point=(metres,y,lift=0)=>endStandPoint(right,metres,y,lift);
 const band=(near,far,from,to,shade,raise=0)=>pathFill(g,[point(near,from,raise),point(far,from,raise),point(far,to,raise),point(near,to,raise)],shade);
 const rail=(distance,from,to,raise,shade,weight)=>strokePath(g,[point(distance,from,raise),point(distance,to,raise)],shade,weight);
 // A shared footprint keeps the goal, apron and boards attached to the end line.
 band(.02,3.8,-3.3,103.3,"#376847");
 band(2.6,2.76,-3.3,103.3,"#476e50");
 band(3.8,5.25,-3.3,103.3,"#535e57");
 rail(3.82,-3.3,103.3,0,"#8d99897a",1.3);
 band(5.25,36,-4.5,105,"#2b3639");
 for(let row=21;row>=0;row--){
  const dist=5.28+row*.98,level=4.2+row*2.35;
  band(dist,dist+.97,-4.4,105,row%2?"#465053":"#3f4b4d",level);
  rail(dist,-4.4,105,level,"#78837c9c",1);
  for(let seat=0;seat<114;seat++){
   const y=-4+seat*.97+(row%2)*.34;
   if((seat+2)%22<2||Math.abs(y-49)<1.9)continue;
   const [px,py]=point(dist+.45,y,level),b=.89+.15*y/100,shirt=palette[Math.floor(r()*palette.length)];
   const skin=["#bca392","#806a59","#917768","#c7b192"][Math.floor(r()*4)];
   if(px< -8||px>TVW+8)continue;
   g.fillStyle="#19282b";g.fillRect(px-3.25*b,py-6*b,6.6*b,6.8*b);
   g.fillStyle=shirt;g.fillRect(px-2.9*b,py-5.8*b,5.8*b,5.6*b);
   g.fillStyle=skin;g.fillRect(px-1.45*b,py-9.2*b,2.9*b,3.4*b);
   g.fillStyle="#403e3a9c";g.fillRect(px-1.45*b,py-9.4*b,2.9*b,1.1*b);
   if((row*11+seat)%29===2){g.fillStyle=home[1];g.fillRect(px-3*b,py-5.5*b,5.2*b,1.1*b)}
  }
 }
 // The advertising face is angled towards play. Stewards occupy the aisle
 // between the boards and the first row, outside the two net supports.
 for(let panel=0;panel<14;panel++){
  const from=-3.3+panel*7.7,to=from+7.5;
  const color=["#c2bd9e","#36564c",home[0],"#334648"][panel%4];
  band(3.94,4.16,from,to,"#b6bbae",10);
  pathFill(g,[point(3.94,from),point(3.94,to),point(3.94,to,10),point(3.94,from,10)],color);
  rail(3.94,from+.5,to-.5,8,"#e7e7cda5",1.0);
 }
 for(const y of [11,34,65,88]){
  const [x,base]=point(4.79,y);ellipse(g,x+1,base+.5,3.6,1.3,"#26322c8a");
  g.fillStyle="#292e32";g.fillRect(x-1.75,base-4,3.5,4);
  g.fillStyle="#d6a757";g.fillRect(x-2.15,base-7.5,4.3,4);g.fillStyle="#b49e85";g.fillRect(x-1,base-9.4,2,2);
 }
 for(const y of [39,62]){
  const [x,base]=point(3.0,y),lens=x-sign*5.2;
  ellipse(g,x+1,base+.5,4,1.6,"#1d352c88");
  g.fillStyle="#314348";g.fillRect(x-2.5,base-5.8,5,5.4);g.fillStyle="#b9a38a";g.fillRect(x-1.2,base-8.8,2.5,3);
  g.fillStyle="#283332";g.fillRect(x-2.1,base-9.7,3.9,1.2);
  strokePath(g,[[lens-2.4,base+1],[lens,base-5],[lens+2.6,base+1]],"#59675e",1);
  strokePath(g,[[x,base-6.1],[lens-sign*1.6,base-6.1]],"#1b282b",3.3);
  g.fillStyle="#bbc4b5";g.fillRect(lens-sign*1.9-.5,base-7.4,1.25,2.7);
 }
}
function goalEndCrowd(g,scene,left,right,archive){
 if(scene.type!=="feiring"||!scene.frame.chance||motionPreference?.matches)return;
 const t=scene.phase*(scene.frame.end-scene.frame.start),homeScored=(scene.frame.shooter<11)===(terraceClub()===0);
 const side=scene.ball[0]>50,kit=scene.frame.shooter<11?["#c44451","#f3dfb7"]:visitorKit(archive);
 // A visiting goal draws a response from its smaller supporters' block.
 const first=homeScored?27:69;
 for(let seat=first;seat<=82;seat+=2){
  if((seat+2)%22<2)continue;
  const row=seat%3,y=-4+seat*.97+(row%2)*.34;if(Math.abs(y-49)<1.9)continue;
  const [x,base]=endStandPoint(side,5.73+row*.98,y,4.2+row*2.35);if(x<left-6||x>right+6)continue;
  const age=t-.15-(seat%7)*.043;if(age<=0||age>=1.8)continue;
  const lift=Math.min(1,age/.22,(1.8-age)/.45);
  const handY=base-5.8-lift*(5.2+1.1*Math.sin(age*4.6+seat));
  strokePath(g,[[x-2.2,base-5.1],[x-3.8,handY],[x-3.5,handY-.7]],"#c3ad91",1.3);
  strokePath(g,[[x+2.2,base-5.1],[x+3.8,handY],[x+3.5,handY-.7]],"#bca389",1.3);
  if((seat-first)%4===0){
   strokePath(g,[[x-4.1,handY-.8],[x,handY-.2],[x+4.1,handY-.8]],kit[0],1.9);
   strokePath(g,[[x+1.0,handY-.3],[x+2.5,handY-.6]],kit[1],1.7);
  }
 }
}
function paintGround(source,mode,venue){
  const c=source.ownerDocument.createElement("canvas");c.width=TVW*1.25;c.height=TVH*1.25;const g=c.getContext("2d");g.setTransform(1.25,0,0,1.25,0,0);
  c.groundClub=venue;
  g.fillStyle="#10251e";g.fillRect(0,0,TVW,TVH);
  if(mode==="tactics"){turf(g,flatPoint,mode,0);return c}
  g.save();g.scale(1,terraceScale);stand(g,"north",venue);stand(g,"south",venue);advertising(g,venue);auxGround(g);g.restore();
  const outer=[[-2,-1.7],[102,-1.7],[102,102],[-2,102]].map(grassPoint);
  pathFill(g,outer,"#284f36");endTerrace(g,false,venue);endTerrace(g,true,venue);turf(g,grassPoint,mode,venue);
  // Narrow trim keeps the terrace and track outside the touchlines.
  const rail=g.createLinearGradient(0,695*terraceScale,0,748*terraceScale);rail.addColorStop(0,"#111f1900");rail.addColorStop(1,"#101a205e");g.fillStyle=rail;g.fillRect(0,700*terraceScale,TVW,48*terraceScale);
  for(const [x,y] of [[0,0],[100,0],[0,100],[100,100]]){const [px,py]=grassPoint([x,y]);strokePath(g,[[px,py],[px,py-12]],"#f3e5b7",1.3);pathFill(g,[[px,py-12],[px+6,py-10],[px,py-7]],"#ffc750")}
  return c;
}
function stadiumCanvas(source,mode){
 const venue=mode==="tactics"?0:terraceClub(),previous=tvArt.get(mode);
 if(previous?.groundClub===venue)return previous;
 if(previous){previous.width=1;previous.height=1}
 let ground;
 if(mode==="tv"&&nextGroundArt?.groundClub===venue){ground=nextGroundArt;nextGroundArt=null}
 else ground=paintGround(source,mode,venue);
 tvArt.set(mode,ground);return ground;
}
function warmNextGround(){
 if(groundWarmPending||document.hidden||typeof requestIdleCallback!=="function"||state.phase==="spill"||state.phase==="pause")return;
 const venue=SFC.secondClubHosts(SFC.roundCount(state)+1)?SFC.nextOpponent(state.opp):0;
 if(tvArt.get("tv")?.groundClub===venue||nextGroundArt?.groundClub===venue)return;
 groundWarmPending=true;
 requestIdleCallback(()=>{
  groundWarmPending=false;
  if(document.hidden||state.phase==="spill"||state.phase==="pause")return;
  const cv=$("#match-canvas");if(!cv)return;
  if(nextGroundArt){nextGroundArt.width=1;nextGroundArt.height=1}
  nextGroundArt=paintGround(cv,"tv",venue);
 });
}
function followedPlayer(archive,now=Date.now()){
 const focus=state.focus;
 return !archive&&state.phase==="spill"&&focus?.until>now&&state.xi[focus.slot]===focus.id?focus:null;
}
const cameraTracks=new WeakMap();
function broadcastTrack(frames,f,seconds){
 // A TV operator follows the passage of play. A short rolling average lets the
 // camera keep panning through traps, one-twos and changes of possession.
 const segment=frames[f.cutStart],end=frames[f.cutEnd].end,rate=12;
 let track=cameraTracks.get(segment);
 if(!track){track=[];cameraTracks.set(segment,track)}
 const samplePoint=index=>{
  if(track[index])return track[index];
  const center=segment.start+index/rate;
  let x=0,y=0,minX=Infinity,maxX=-Infinity;
  for(let k=0;k<8;k++){
   const t=clamp(center-.72+k*.24,segment.start,end-1e-7);
   const at=frameTime(frames,t),b=leagueBall(frames,at.lo,at.p).ball;
   const weight=k<4?k+1:8-k;
   x+=weight*b[0];y+=weight*b[1];minX=Math.min(minX,b[0]);maxX=Math.max(maxX,b[0]);
  }
  return track[index]=[x/20,y/20,clamp((maxX-minX-8)/28,0,1)];
 };
 const step=Math.max(0,(seconds-segment.start)*rate),i=Math.floor(step),p=step-i;
 const a=samplePoint(i),b=samplePoint(i+1);
 return [mix(a[0],b[0],p),mix(a[1],b[1],p),mix(a[2],b[2],p)];
}
const setPieceTracks=new WeakMap();
function scorebugRight(bx,by,cornerLeft,right){
 return by<.24&&bx<.34?true:by<.24&&bx>.66?false:!!(cornerLeft||right&&by<.35);
}
function restartCamera(frames,f,seconds){
 let directors=setPieceTracks.get(frames);
 if(!directors){
  directors=new Array(frames.length);setPieceTracks.set(frames,directors);
  for(let i=0;i<frames.length;i++){
   const setup=frames[i],penalty=setup.play==="penaltySetup",corner=setup.restart&&setup.type==="corner";
   const freeKick=setup.restart&&setup.type==="frispark";
   if(!penalty&&!corner&&!freeKick)continue;
   let j=i+1;
   while(j<frames.length&&frames[j].end-setup.start<17&&frames[j].type!=="avspark"&&frames[j].mode!=="shot")j++;
   if(!frames[j]||frames[j].mode!=="shot"||frames[j].chance?.[3]!== (penalty?"penalty":freeKick?"freeKick":"corner")||freeKick&&!frames[j].wall)continue;
   const shot=frames[j],goal=shot.positions[shot.keeper][0]>50?100:0;
   const at={start:setup.start,end:shot.end+.65,point:penalty?[goal===100?94:6,50]:[goal===100?88:12,setup.to[1]*.32+50*.68],zoom:penalty?2.02:1.55};
   if(freeKick){
    at.point=blend(setup.to,[goal,50],.50);
    at.zoom=clamp(2.06-.013*(Math.abs(goal-setup.to[0])-18),1.38,2.1);
   }
   for(let k=i;k<frames.length&&frames[k].start<at.end&&frames[k].segment===setup.segment;k++)directors[k]=at;
  }
 }
 const at=directors[f.index];if(!at)return null;
 const t=clamp(Math.min((seconds-at.start)/.8,(at.end-seconds)/1.05),0,1);
 return {point:at.point,z:at.zoom,weight:t*t*(3-2*t)};
}
function cameraFor(scene,mode,seconds,archive,tight,viewW,viewH){
  if(mode==="tactics"||motionPreference?.matches)return {z:1,x:TVW/2,y:TVH/2};
  // The target follows the same ball path at every display refresh rate.
  const f=scene.frame,here=scene.ball,frames=f.edition===2?model(archive):null;
  let lead=here,widen=0;
  if(f.edition===2){
   const track=broadcastTrack(frames,f,seconds);
   lead=track;widen=track[2];
  }else{
   const pointAt=t=>cameraBall(t,archive,f).ball;
   lead=blend(pointAt(seconds-.55),pointAt(seconds+.65),.52);
  }
  const boxDistance=Math.abs(lead[0]-50)/50;
  let z=tight?2.05:1.27+boxDistance*.25-widen*.13;
  let target=grassPoint(lead);
  if(!tight&&f.naturalTouch){
   const cut=restartCamera(frames,f,seconds);
   if(cut){
    const ball=grassPoint(here),subject=grassPoint(cut.point),framed=blend(target,subject,cut.weight*.78);
    z=mix(z,cut.z,cut.weight);
    target=[clamp(framed[0],ball[0]-viewW*.30/z,ball[0]+viewW*.30/z),clamp(framed[1],ball[1]-viewH*.23/z,ball[1]+viewH*.23/z)];
   }
  }
  const now=Date.now(),focus=followedPlayer(archive,now);
  if(focus&&!tight){
   const left=(focus.until-now)/1000,weight=clamp(Math.min(12-left,left)/.85,0,1);
   const player=grassPoint(scene.positions[focus.slot]),ball=grassPoint(here);
   // Widen just enough for the runner. The ball keeps its own clear margin on a small stream.
   const zoom=Math.max(1.17,Math.min(z,viewW*.66/(Math.abs(player[0]-ball[0])+40),viewH*.58/(Math.abs(player[1]-ball[1])+45)));
   z=mix(z,zoom,weight);
   const framing=blend(target,player,.37*weight);
   const reachX=viewW*.31/z,reachY=viewH*.27/z;
   target=[clamp(framing[0],ball[0]-reachX,ball[0]+reachX),clamp(framing[1],ball[1]-reachY,ball[1]+reachY)];
  }
  const maxX=Math.max(0,(TVW-viewW/z)/2),maxY=Math.max(0,(TVH-viewH/z)/2);
  const x=TVW/2+clamp((target[0]-TVW/2)*.94,-maxX,maxX);
  const y=TVH/2+clamp((target[1]-TVH/2)*.93,-maxY,maxY);
  return {z,x,y};
}
const lookMemo=new Map();
function playerLook(id,appearance){
 const key=id+"|"+[appearance?.hud,appearance?.hår,appearance?.frisyre].join("/");
 if(lookMemo.has(key))return lookMemo.get(key);
 const r=SFC.rng(SFC.hash(id+"|portrett")),skin=Math.floor(r()*4),hairIndex=Math.floor(r()*5),offset=r(),size=r(),shape=Math.floor(r()*5);
 const tones=[["#e2af8d","#f0bfa1","#ba8267","#925e50"],["#c58c69","#dfaa83","#a36c50","#744d3e"],["#a46b50","#c78a68","#814e3e","#603c32"],["#875b48","#ac795e","#684234","#4a332d"],["#704d3e","#946651","#553b32","#392920"],["#563d34","#785748","#412e29","#2c211e"]];
 const colors=["#302526","#523b32","#846044","#362f30","#a98962","#945936","#a9a9a4"];
 const look={key,shades:tones[appearance?.hud]||tones[skin],hair:colors[appearance?.hår]||colors[hairIndex],offset,size,shape:Number.isInteger(appearance?.frisyre)&&appearance.frisyre>=0&&appearance.frisyre<7?appearance.frisyre:shape,shoulder:23+r()*6,jaw:21+r()*6};
 look.skinIndex=tones.indexOf(look.shades);look.hairIndex=colors.indexOf(look.hair);
 if(lookMemo.size>256)lookMemo.clear();lookMemo.set(key,look);return look;
}
const kits=[null,["#5ca6bf","#b4eaf3","#26374a"],["#d7e3dd","#f5fff6","#293947"],["#7b8bd2","#cbd3fc","#27354a"],["#d7aa56","#ffe09b","#3b3940"],["#6bbba5","#b9f1d8","#183f3b"],["#beb4e6","#e5def9","#413c57"],["#ded27b","#f8efae","#36382c"],["#65adcc","#badfed","#213747"],["#dfb987","#f8dbaf","#43382e"],["#e4e6e1","#ffffff","#30424d"],["#9ba7d2","#dbe0ef","#293249"]];
function visitorKit(archive){return kits[state.opp]||kits[4]}

const bodyArt=new Map();
function playerBody(player,look,base,bright,team,keeper){
 const key=player.id+"|"+player.num+"|"+base+"|"+look.key;
 const previous=bodyArt.get(key);
 if(previous!==undefined)return previous;
 const sheet=document.createElement("canvas");sheet.width=96;sheet.height=144;
 const g=sheet.getContext("2d");
 // Paint all four views together. Turning for a reception only changes the
 // source rectangle and never modifies a texture used by the preceding draw.
 for(const front of [false,true])for(const dir of [-1,1]){
  g.setTransform(4,0,0,4,(dir>0?48:0)+24,(front?72:0)+104);
  paintShirt(g,player.num,look,base,bright,team,keeper,dir,front);
 }
 if(bodyArt.size>=48)bodyArt.delete(bodyArt.keys().next().value);
 bodyArt.set(key,sheet);return sheet;
}
function paintShirt(g,number,look,base,bright,team,keeper,dir,front){
 const skin=look.shades[0],shadowSkin=look.shades[2];
 const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 box(-4.5,-18,9,7.8,base);box(-4.55,-17.5,1.4,6.6,bright);box(3.25,-17.6,1.2,7,"#23272c48");
 if(!keeper){box(-3.85,-16.9,1,5.6,team?"#ffe6ad":"#ff8b87");box(-4.4,-11.2,8.8,.85,team?"#997741":"#b52535")}
 box(-1.6,-19.2,3.3,2.1,shadowSkin);box(-2.2,-17.8,4.4,.85,team?"#413e39":"#fce5cc");
 box(-3,-24.3,6.2,5.9,skin);box(-3,-24.4,6.2,1.9,look.hair);box(dir>0?-3:2,-23.3,1.2,3.7,look.hair);box(dir>0?2.65:-3.3,-21.6,1,1.4,skin);
 if(front){box(-1.9,-22.3,.85,.85,"#403530");box(1.05,-22.3,.85,.85,"#403530");box(-.45,-20.4,1.35,.65,shadowSkin)}
 else{box(-2.7,-23.9,5.7,3.55,look.hair);box(-1.85,-20.8,3.8,.85,look.hair)}
 if(look.shape===3)box(dir>0?-4.1:2.5,-23.9,1.8,5.1,look.hair);
 if(look.shape===1)box(-2.7,-25.1,4.6,1.1,look.hair);
 if(look.shape===5){box(-2.6,-24,5.25,1.45,skin);box(-2.5,-24.4,5.1,.55,shadowSkin)}
 if(look.shape===6){for(const x of [-2.7,-.7,1.3]){box(x,-24.6,.85,3,look.hair);box(x-dir*.7,-21.5,.9,2.1,look.hair)}}
 g.fillStyle=team&&!keeper?"#302d26":"#fff7e2";g.font="bold 5.2px Arial";g.textAlign="center";g.textBaseline="middle";g.fillText(number,0,-13.6);
}
// Draw the wrists in the same projected space as the ball. A collected
// shot stays between the gloves while a parry can travel away immediately.
function keeperHands(g,pose,base,skin){
 for(const sign of [-1,1]){
  const shoulder=[sign*4.1,-15],rest=[sign*5.45,-9.6];
  const grip=pose.kind==="catch"||pose.kind==="hold"?2.0:1.15;
  const target=[pose.x+sign*grip,pose.y+.55];
  const dx=target[0]-shoulder[0],dy=target[1]-shoulder[1];
  const reach=Math.min(1,11.8/(Math.hypot(dx,dy)||1));
  const wrist=[mix(rest[0],shoulder[0]+dx*reach,pose.amount),mix(rest[1],shoulder[1]+dy*reach,pose.amount)];
  const elbow=[mix(shoulder[0],wrist[0],.48)+sign*1.25,mix(shoulder[1],wrist[1],.53)+.6];
  strokePath(g,[shoulder,elbow],base,3.3);strokePath(g,[elbow,wrist],skin,2.4);
  ellipse(g,wrist[0],wrist[1],2,1.55,"#e4f0db");
 }
}
function sprite(g,x,y,id,scene,seconds,scale,archive){
 const team=id<11?0:1,keeper=id%11===0,kit=visitorKit(archive),player=actor(id,archive,scene.frame.half),look=playerLook(player.id,player.appearance);
 const base=keeper?(team?"#4789bd":"#70ae59"):(team?kit[0]:"#d53e4a"),bright=keeper?(team?"#8bd2ef":"#b3ec76"):(team?kit[1]:"#ff6870");
 const shorts=keeper?"#20372f":team?kit[2]:"#f2ebdd",socks=keeper?base:team?kit[0]:"#c33442";
 const skin=look.shades[0],shadowSkin=look.shades[2];
  const f=scene.frame,a=f.positions[id],b=f.next[id],duration=f.end-f.start;
  // Match the boots and body lean to the instantaneous pitch movement,
  // including the deceleration into a first touch.
  const p=scene.phase,k=id*4,move=6*p*(1-p),left=3*p*p-4*p+1,right=3*p*p-2*p;
  let vx=((b[0]-a[0])*move+f.motion[k]*left+f.motion[k+1]*right)*1.05/duration;
  let vy=((b[1]-a[1])*move+f.motion[k+2]*left+f.motion[k+3]*right)*.68/duration;
  if(f.keeperRead!=null&&id===f.keeper){
   const progress=clamp((p-f.keeperRead)/(1-f.keeperRead),0,1);
   const rate=6*progress*(1-progress)/((1-f.keeperRead)*duration);
   vx=(b[0]-a[0])*1.05*rate;vy=(b[1]-a[1])*.68*rate;
  }
  const speed=Math.hypot(vx,vy);
 const isKicker=id===f.previousOwner&&(f.mode==="pass"||f.mode==="shot");
 const outlet=(f.play==="keeperRoll"||f.play==="keeperThrow")&&id===f.keeper;
 const kick=isKicker&&!f.header&&!f.overhead&&!outlet?Math.max(0,1-Math.abs((scene.phase-(f.release+.035))*(f.end-f.start))/.23):0;
 const facing=isKicker&&kick>0?f.to[0]-a[0]:b[0]-a[0];
 const checksPass=f.passPath&&id===f.id&&speed<2.8&&(1-p)*duration<.36;
 const lookX=checksPass?f.from[0]-scene.positions[id][0]:0;
 const dir=Math.abs(lookX)>1?Math.sign(lookX):isKicker&&kick>.25&&Math.abs(facing)>.17?Math.sign(facing):f.facing[id];
 const pos=scene.positions[id],traveled=f.strideStart[id]+Math.hypot((pos[0]-a[0])*1.05,(pos[1]-a[1])*.68);
 const stride=speed>.12?Math.sin(traveled*2.08+id*1.91)*Math.min(1,speed*.37):0;
 let challenge=0,challengeDir=dir;
 if(f.mode==="tackle"&&(id===f.id||id===f.previousOwner)){
  const rival=scene.positions[id===f.id?f.previousOwner:f.id];
  const gap=Math.hypot((rival[0]-pos[0])*1.05,(rival[1]-pos[1])*.68);
  challenge=Math.sin(Math.PI*clamp((p-.48)/.52,0,1))*clamp((3.5-gap)/2.5,0,1);
  challengeDir=Math.sign(rival[0]-pos[0])||dir;
 }
 const toe=id===f.id?challenge:0;
 const dive=keeper&&((scene.type==="redning"&&id===f.id)||((scene.type==="mål"||scene.type==="feiring")&&id===(f.id<11?11:0)));
 let diveAmount=dive?(scene.type==="feiring"?Math.max(0,1-scene.phase*3):Math.sin(Math.PI*clamp((scene.phase-.42)/.88,0,1))):0;
 let diveDirection=f.to[0]>50?1:-1;
 const receiving=f.naturalTouch&&f.mode==="pass"&&f.id===id&&!f.headDelivery;
 const brace=receiving?clamp(1-(1-scene.phase)*(f.end-f.start)/.27,0,1):0;
 const collecting=keeper&&f.type==="sikrer"&&f.id===id?1-scene.phase:0;
 if(f.naturalTouch&&keeper){
  const shot=f.mode==="shot"&&id===f.keeper;
  const follow=f.aftermath&&id===f.aftermath.keeper;
  if(shot||follow){
   const penalty=shot?f.play==="penaltyKick":f.aftermath.pattern==="penalty";
   const travel=shot?b[1]-a[1]:a[1]-50;
   const lateral=Math.abs(penalty?travel:shot?f.to[1]-a[1]:f.positions[id][1]-50)*.68;
   if(penalty)diveDirection=Math.sign(travel);
   const reach=clamp((lateral-.65)/3,0,.92);
   const elapsed=shot?Math.max(0,scene.phase-f.release)*(f.end-f.start):seconds-f.aftermath.at;
   diveAmount=reach*(shot?clamp(elapsed/.24,0,1):clamp(1-elapsed/.48,0,1));
  }else if(!collecting)diveAmount=0;
 }
 let contact=null;
 if(keeper&&id===f.keeper&&(f.keeperAction||outlet)){
  const shot=f.mode==="shot"||f.play==="keeperClaim",held=f.type==="sikrer";
  const reach=shot?clamp((p-f.keeperRead)/(1-f.keeperRead),0,1):
   held?1:outlet?clamp(1-(p-f.release)*duration/.25,0,1):clamp(1-p*duration/.36,0,1);
  let target=shot?f.to:held||outlet?scene.ball:f.from;
  let h=held||outlet?scene.height:f.handHeight;
  if(outlet&&p>=f.release){
   const foot=f.positions[id],dx=f.to[0]-foot[0],dy=f.to[1]-foot[1],length=Math.max(1,Math.hypot(dx,dy));
   target=[foot[0]+.95*dx/length,foot[1]+.95*dy/length];h=f.play==="keeperRoll"?1.5:14;
  }
  const point=grassPoint(target),height=ballElevation({ball:target,height:h},"tv");
  contact={x:(point[0]-x)/scale,y:(point[1]-height-y)/scale,amount:reach,kind:held||outlet?"hold":f.keeperAction};
  diveAmount=reach*(f.keeperAction==="spread"?.58:f.keeperAction==="parry"||f.keeperAction==="dive"?.78:0);
  if(held)diveAmount*=1-p;
  diveDirection=Math.sign(contact.x)||dir;
 }
 const claimJump=keeper&&id===f.keeper&&f.keeperAction==="claim"?(f.type==="sikrer"?clamp(1-p*duration/.22,0,1):clamp((scene.flight-.72)/.28,0,1))*3.3:0;
 const inWall=f.wall?.includes(id),leap=f.wallLeap;
 const wallJump=leap?.players.includes(id)?4.5*Math.max(0,1-((seconds-leap.peak)/.23)**2):0;
 const jump=claimJump+wallJump+(f.headDelivery&&id===f.id?Math.sin(Math.PI*.5*clamp((scene.phase-.72)/.28,0,1))*6:f.header&&id===f.previousOwner?Math.max(0,1-scene.phase*3.5)*6:0);
 const cheering=scene.type==="feiring"&&((id<11)===(f.id<11))&&(id===f.id||id%11>=7);
 g.save();g.translate(x,y);g.scale(scale,scale);
 ellipse(g,3.3,1.4,6.6+diveAmount*3,2.5,"#102d2588");
 const verticalRun=(b[1]-a[1])*.68;
 const front=inWall||checksPass?f.from[1]>pos[1]:verticalRun>.65||Math.abs(verticalRun)<.65&&f.to[1]>scene.positions[id][1]+2;
 const liftBody=-Math.abs(stride)*.85-jump+collecting*2.7+brace*.72+challenge*1.6+
  (contact&&f.keeperAction==="spread"?contact.amount*3:0);
 const tilt=diveAmount*diveDirection*.95+kick*dir*.08+clamp(vx,-6,6)*.012+challenge*challengeDir*.16;
 g.translate(0,liftBody);g.rotate(tilt);
 if(contact){
  const px=contact.x,py=contact.y-liftBody,cos=Math.cos(tilt),sin=Math.sin(tilt);
  contact.x=px*cos+py*sin;contact.y=py*cos-px*sin;
 }
 const box=(xx,yy,w,h,c)=>{g.fillStyle=c;g.fillRect(xx,yy,w,h)};
 const heel=Math.round(stride*2.7),lift=Math.round(Math.abs(stride)*1.8);
 // Two independently timed boots and socks visibly plant on the pitch.
 for(const back of [true,false]){
   const s=back?-1:1,legX=s*2.4+heel*s*dir+(!back?(kick*5.7+brace*1.8)*dir+toe*5*challengeDir:0),up=(s*stride>0?lift:0)+(!back?kick*2.3:0);
   box(legX-1.6,-7.3-up,3.1,3.8,shadowSkin);box(legX-1.6,-5.4-up,3.1,4.4,socks);
   box(legX-1.6+(dir<0?-1.5:0),-1.8-up,4.9,1.9,"#152428");box(legX-.6,-1.65-up,1.9,.65,"#e1ddc6");
 }
 box(-4.3,-10.9,8.6,4.2,shorts);box(-.65,-9.6,1.3,3.3,team?"#292d31":"#aaaca1");
 const overhead=f.naturalTouch&&((f.type==="innkast"&&id===f.id)||(f.overhead&&id===f.previousOwner));
 const raised=overhead?8.5*(f.type==="innkast"?scene.phase:clamp(1-(scene.phase-f.release)*6,0,1)):0;
 const swing=cheering?-5:Math.round(stride*1.8-brace*.9);
 if(!contact){
 box(-6.3,-16.3+swing-raised,3.3,4,base);box(-6.4,-13.1+swing-raised,2.35,3.9,skin);
 box(3.1,-16.3+(cheering?-5:-swing)-raised,3.2,4,bright);box(4.05,-13.2+(cheering?-5:-swing)-raised,2.3,4,skin);
 if(overhead&&raised>3){box(-6.3,-16-raised,2.7,4.2,skin);box(3.9,-16-raised,2.7,4.2,skin)}
 if(keeper){box(-6.6,-9.8+swing,2.9,1.6,"#dce8cb");box(4,-9.8-swing,3,1.6,"#dce8cb")}
 }
 if(id===7||id===18)box(-6.3,-15.3+swing,3.2,1.25,"#b8e4ed");
 const shirt=playerBody(player,look,base,bright,team,keeper);
 g.drawImage(shirt,dir>0?48:0,front?72:0,48,72,-6,-26,12,18);
 if(inWall&&speed<1.5){
  strokePath(g,[[-5,-14],[-4,-11],[-1,-10]],skin,2.3);
  strokePath(g,[[5,-14],[4,-11],[1,-10]],skin,2.3);
 }
 if(contact)keeperHands(g,contact,bright,skin);
 g.restore();
}
function tacticLines(g,scene,seconds,archive){
 const frames=model(archive),from=Math.max(0,scene.frame.index-5),project=flatPoint;
 g.save();g.lineCap="round";
 for(let i=from;i<scene.frame.index;i++){const f=frames[i];if(!["pasning","innlegg","fører"].includes(f.type))continue;
  const pts=[project(f.from),project(f.to)];g.setLineDash(f.type==="fører"?[3,7]:[]);strokePath(g,pts,f.previousOwner<11?"#e9f9b985":"#f9d99788",2);ellipse(g,...pts[1],2.7,2.7,"#edfac2")}
 if(scene.frame.boxRunners){
  g.setLineDash([2,5]);
  for(const id of scene.frame.boxRunners){
   const start=project(scene.positions[id]),end=project(scene.frame.next[id]);
   const dx=end[0]-start[0],dy=end[1]-start[1],distance=Math.hypot(dx,dy);
   if(distance<18)continue;
   strokePath(g,[start,end],"#c4ead6a8",2);
   const ax=dx/distance,ay=dy/distance;
   pathFill(g,[end,[end[0]-ax*8+ay*3,end[1]-ay*8-ax*3],[end[0]-ax*8-ay*3,end[1]-ay*8+ax*3]],"#c4ead6bd");
  }
 }
 if(scene.receiver!==null){g.setLineDash([6,7]);const end=project(scene.frame.to);strokePath(g,[project(scene.ball),end],"#f4f4cfb0",2.3)}
 g.setLineDash([]);g.restore();
}
function shirtNumber(id,archive,half){return actor(id,archive,half).num}

function officials(g,project,scene,seconds,archive){
 const f=scene.frame,desired=blend(f.refereeFrom,f.refereeTo,scene.phase);
 const progress=Math.hypot((desired[0]-f.refereeFrom[0])*1.05,(desired[1]-f.refereeFrom[1])*.68);
 const runners=[{p:desired,flag:false,pace:f.refereeStride+progress}];
 for(const side of [0,1]){
  const left=side===0,offset=(f.homeDir===-1)===left?11:0;
  let first=0,second=0;
  for(let i=offset;i<offset+11;i++){
   const depth=left?100-scene.positions[i][0]:scene.positions[i][0];
   if(depth>first){second=first;first=depth}else if(depth>second)second=depth;
  }
  const line=Math.max(second,left?100-scene.ball[0]:scene.ball[0]);
  const x=left?clamp(100-line,1,50):clamp(line,50,99);
  const signal=f.type==="offside"&&left===(f.to[0]<50);
  runners.push({p:[x,left?-1.6:101.5],flag:true,pace:x*1.05,signal});
 }
 for(const ref of runners){const [x,y]=project(ref.p),stride=Math.sin(ref.pace*2)*1.6,scale=ref.flag?.75:.85;
  g.save();g.translate(x,y);g.scale(scale,scale);ellipse(g,1,1,5,1.6,"#102d2588");
  g.fillStyle="#1d262e";g.fillRect(-3.4,-9,6.8,4);g.fillRect(-3+stride,-5,2,5);g.fillRect(1-stride,-5,2,5);
  g.fillStyle="#60c5c6";g.fillRect(-3.6,-16,7.2,7);g.fillRect(-5,-15,2,4);g.fillRect(3,-15,2,4);
  g.fillStyle="#dab18d";g.fillRect(-2.3,-20.3,4.6,4.8);g.fillStyle="#383333";g.fillRect(-2.3,-21,4.6,1.7);
  if(ref.flag){
   if(ref.signal){strokePath(g,[[4,-13],[4,-33]],"#f9e1a3",1.8);pathFill(g,[[4,-33],[14,-30],[4,-26]],"#ffaf40")}
   else{strokePath(g,[[4,-10],[8,-6]],"#f9e1a3",1);pathFill(g,[[8,-6],[13,-3],[8,-1]],"#f29b46")}
  }
  g.restore();
 }
}
function terraceFlags(g,seconds){
 const ink=kits[terraceClub()]?.[0]||"#d34b50";
 for(const [x,y] of [[225,49],[552,46],[1024,48],[1195,46]]){const wave=Math.sin(seconds*2.7+x)*2.8;
  strokePath(g,[[x,y],[x-3,y-20]],"#c7c1aa",1.3);
  pathFill(g,[[x-3,y-20],[x+5,y-21+wave],[x+15,y-20-wave],[x+14,y-11-wave],[x+4,y-12+wave],[x-2,y-11]],ink);
  strokePath(g,[[x-2,y-16],[x+5,y-17+wave],[x+14,y-16-wave]],"#e8dfc7",2.0);
 }
}

const labelMeasures=new Map();
function nameplateText(g,text,max){
 // Text metrics depend on the font and the width allowed for this camera.
 // Bucket the width down so a cached label always fits, even during a pan.
 const width=Math.floor(max/4)*4,key=g.font+"|"+width+"|"+text;
 const cached=labelMeasures.get(key);if(cached)return cached;
 let label=text,length=g.measureText(text).width;
 if(length>width){
  const letters=Array.from(text);let lo=0,hi=letters.length;
  while(lo<hi){
   const mid=Math.ceil((lo+hi)/2),candidate=letters.slice(0,mid).join("")+"…";
   if(g.measureText(candidate).width<=width)lo=mid;else hi=mid-1;
  }
  label=letters.slice(0,lo).join("")+"…";length=g.measureText(label).width;
 }
 if(labelMeasures.size>=1024)labelMeasures.delete(labelMeasures.keys().next().value);
 const measured={label,width:length};labelMeasures.set(key,measured);return measured;
}
function ballElevation(scene,mode){
 const height=scene.height||0;
 if(mode==="tactics")return height*.22;
 // The sprites grow slightly towards the near touchline. Use the same
 // perspective for aerial control, so a header meets the player's forehead.
 const size=1.75*(1.02+scene.ball[1]*.0023);
 return height*size*(.92+.78*clamp((height-11)/6,0,1))+finishElevation(scene);
}
function nameplatePosition(x,y,w,h,topOffset,underOffset,bounds,ballX,ballY,radius,approach,goal=null,primary=null){
 const limitX=left=>clamp(left,bounds.left,bounds.right-w);
 const limitY=top=>clamp(top,bounds.top,bounds.bottom-h);
 const above=[limitX(x-w/2),limitY(y-topOffset-h)];
 const below=[limitX(x-w/2),limitY(y+underOffset)];
 const sideX=approach>=0?x+underOffset:x-underOffset-w;
 const otherX=approach>=0?x-underOffset-w:x+underOffset;
 const sideY=limitY(y-topOffset*.6-h/2);
 const candidates=primary?[below,above]:[above];
 if(goal)candidates.push([limitX(x<(goal.left+goal.right)/2?goal.left-w-4:goal.right+4),above[1]]);
 if(!primary)candidates.push(below);
 candidates.push([limitX(sideX),sideY],[limitX(otherX),sideY]);
 // Leave the ball and both posts visible when the keeper is the named player.
 for(const [left,top] of candidates){
  if(goal&&left<goal.right&&left+w>goal.left&&top<goal.bottom&&top+h>goal.top)continue;
  if(primary&&left<primary.right+2&&left+w>primary.left-2&&top<primary.bottom+2&&top+h>primary.top-2)continue;
  const dx=ballX-clamp(ballX,left,left+w),dy=ballY-clamp(ballY,top,top+h);
  if(dx*dx+dy*dy>radius*radius)return [left,top];
 }
 return null;
}
function drawBoard(cv,seconds,options={}){
 const archive=!!options.archive,mode=options.mode||"tv";
 const size=pitchSizes.get(cv),width=size?.width??cv.clientWidth,height=size?.height??cv.clientHeight;
 if(!width||!height)return sample(seconds,archive);
 // The field artwork is 1440 x 960. Keep the playing surface within that
 // pixel budget even on a 4K desktop. The surrounding HTML stays native DPI.
 const density=Math.min(1.5,window.devicePixelRatio||1,Math.sqrt((TVW*TVH)/(width*height)));
 const pixelsW=Math.max(1,Math.round(width*density)),pixelsH=Math.max(1,Math.round(height*density));
 const frames=model(archive),previous=tvSurfaces.get(cv),reduced=!!motionPreference?.matches;
 const still=state.phase!=="spill"||state.paused;
 // Keep presenting the HTML vote timer and result while the underlying
 // pitch is stationary. A resize, camera change or restored canvas repaints it.
 if(still&&previous?.still&&previous.frames===frames&&previous.seconds===seconds&&
    previous.mode===mode&&previous.archive===archive&&previous.tight===options.tight&&previous.reduced===reduced&&
    previous.pixelsW===pixelsW&&previous.pixelsH===pixelsH)return previous.scene;
 const scene=sample(seconds,archive),g=cv.getContext("2d");if(!g)return scene;
 if(cv.width!==pixelsW||cv.height!==pixelsH){cv.width=pixelsW;cv.height=pixelsH}
 const unit=(mode==="tactics"||motionPreference?.matches?Math.min:Math.max)(cv.width/TVW,cv.height/TVH);
 const viewW=cv.width/unit,viewH=cv.height/unit;
 const camera=cameraFor(scene,mode,seconds,archive,options.tight,viewW,viewH),project=p=>pointFor(mode,p);
 const left=camera.x-viewW/(2*camera.z),right=camera.x+viewW/(2*camera.z);
 const top=camera.y-viewH/(2*camera.z),bottom=camera.y+viewH/(2*camera.z);
 // The same source can be drawn at 1920 px in OBS and reduced to a 480 px corner.
 const small=mode==="tactics"?1.95:1.75;
 g.setTransform(1,0,0,1,0,0);g.fillStyle="#132b21";g.fillRect(0,0,cv.width,cv.height);g.save();
 g.translate(cv.width/2,cv.height/2);g.scale(unit*camera.z,unit*camera.z);g.translate(-camera.x,-camera.y);
 g.drawImage(stadiumCanvas(cv,mode),0,0,TVW,TVH);if(mode!=="tactics"){g.save();g.scale(1,terraceScale);terraceFlags(g,seconds);g.restore();goalEndCrowd(g,scene,left,right,archive);officials(g,project,scene,seconds,archive)}
 const pulse=netContact(scene);
 if(left<=project([0,44.55])[0]+4)net(g,project,false,scene.ball[0]<50?pulse:0,mode);
 if(right>=project([100,44.55])[0]-4)net(g,project,true,scene.ball[0]>=50?pulse:0,mode);
 if(mode==="tactics"){
  tacticLines(g,scene,seconds,archive);
 }
 const f=scene.frame,remaining=(1-scene.phase)*(f.end-f.start);
 const incoming=scene.carrier==null&&scene.receiver!=null;
 const lead=f.mode==="pass"?.55:.33;
 const arrival=incoming?clamp((lead-remaining)/.24,0,1):1;
 const [bx,by]=project(goalBallPosition(scene)),alt=ballElevation(scene,mode),ballY=by-alt;
 const br=mode==="tactics"?5.7*small:(4.45-.57*clamp((Math.abs(scene.ball[0]-50)-37)/13,0,1))*small;
 const inNet=(scene.ball[0]<0||scene.ball[0]>100)&&Math.abs(scene.ball[1]-50)<goalWidth/1.36&&alt<goalHeight*23;
 const paintBall=()=>{
  ellipse(g,bx+1.5+alt*.055,by+2,br*(.83+Math.min(.32,alt*.003)),br*.45,alt>28?"#071b2175":"#071b21aa");
  if(scene.carrier===null&&scene.flight>.04&&scene.flight<.985){
   const trail=[];for(let i=5;i>=0;i--){const previous=cameraBall(Math.max(scene.frame.start,seconds-i*.042),archive,scene.frame);const [sx,sy]=project(previous.ball);trail.push([sx,sy-ballElevation(previous,mode)])}
   g.lineCap="round";for(let i=1;i<trail.length;i++)strokePath(g,[trail[i-1],trail[i]],"rgba(255,244,207,"+(.07+i*.105)+")",1+i*br*.12);
  }
  ellipse(g,bx,ballY,br+.8,br+.8,"#19342d");ellipse(g,bx,ballY,br,br,"#ffffed");
  for(let i=0;i<3;i++){const a=seconds*3+i*2.094;ellipse(g,bx+Math.cos(a)*br*.57,ballY+Math.sin(a)*br*.44,br*.18,br*.16,"#415450")}
 };
 // The keeper is on the pitch side of the goal. Once the ball is in the
 // net, paint the near mesh over the ball before placing players in front.
 if(inNet){paintBall();net(g,project,scene.ball[0]>50,pulse,mode,true)}
 const actors=scene.positions.map((p,id)=>({id,p,xy:project(p)})).sort((a,b)=>a.p[1]-b.p[1]);
 const focus=followedPlayer(archive);
 for(const {id,p,xy:[x,y]} of actors){
   // The margin includes a diving keeper, a raised arm and a focus ring.
   if(x<left-80||x>right+80||y<top-50||y>bottom+90)continue;
   const active=id===scene.carrier,receiver=id===scene.receiver&&arrival>0;
   if(focus?.slot===id){
    g.save();g.strokeStyle="#9de7ef";g.lineWidth=3.1;g.setLineDash([6,3]);g.beginPath();g.ellipse(x,y+1,13*small,6.6*small,0,0,Math.PI*2);g.stroke();g.restore();
   }
   if(active||receiver){g.strokeStyle=active?"#e4ffb2":"rgba(255,240,192,"+(.60*arrival)+")";g.lineWidth=active?2.6:1.75;g.beginPath();g.ellipse(x,y+1,(active?10.3:9)*small,(active?5.7:4.7)*small,0,0,Math.PI*2);g.stroke()}
   if(mode==="tactics"){const rr=9.6*small;
      ellipse(g,x+1,y+2,rr,rr,"#172a2188");ellipse(g,x,y,rr,rr, id<11?"#d54650":visitorKit(archive)[0]);g.fillStyle=id<11?"#fff1e0":"#20271e";g.textAlign="center";g.textBaseline="middle";g.font=`bold ${rr*1.13}px Arial`;g.fillText(shirtNumber(id,archive,scene.frame.half),x,y+.5);
   }else sprite(g,x,y,id,scene,seconds,(1.02+p[1]*.0023)*small,archive);
 }
 if(!inNet)paintBall();
 const tag=scene.carrier??scene.receiver??(scene.type==="feiring"?scene.frame.id:null);
 const bounds={left:camera.x-viewW/(2*camera.z)+4,right:camera.x+viewW/(2*camera.z)-4,top:camera.y-viewH/(2*camera.z)+4,bottom:camera.y+viewH/(2*camera.z)-4};
 const netBounds=mode==="tv"&&Math.abs(scene.ball[0]-50)>36&&Math.abs(scene.ball[1]-50)<21?goalLayers(project,scene.ball[0]>50,mode).bounds:null;
 let primary=null;
 if(tag!==null&&arrival>0){
   g.save();g.globalAlpha=arrival;
   const [x,y]=project(scene.positions[tag]),fs=Math.round(viewW*.028/camera.z*2)/2;g.font=`bold ${fs}px Arial`;
   const name=label(tag,archive,scene.frame.half);
   const marker=fs*.60;
   const text=nameplateText(g,name,(bounds.right-bounds.left)*.44-marker);
   const txt=text.label,tw=text.width+18+marker,th=fs+9;
   const location=nameplatePosition(x,y,tw,th,(mode==="tactics"?16:32)*small,13*small,bounds,bx,ballY,br+4,(scene.frame.to[0]-scene.frame.from[0]),netBounds);
   if(location){
    const [tx,ty]=location;
    if(focus&&focus.slot!==tag)primary={left:tx,right:tx+tw,top:ty,bottom:ty+th};
    g.fillStyle="#10251ff2";g.fillRect(tx,ty,tw,th);g.fillStyle=tag<11?"#ff786f":"#ebc780";g.fillRect(tx,ty,3,th);
    // Keep the receiver's name anchored while the pass arrives. Only the
    // small possession marker changes when the ball reaches the boot.
    const cx=tx+8+marker/2,cy=ty+th/2,r=marker*.32;
    g.beginPath();
    if(scene.carrier===null&&scene.receiver!==null){g.moveTo(cx-r,cy-r);g.lineTo(cx+r,cy);g.lineTo(cx-r,cy+r);g.closePath()}
    else g.arc(cx,cy,r*.78,0,Math.PI*2);
    g.fill();
    g.textAlign="center";g.textBaseline="middle";g.fillStyle="#fff6e8";g.fillText(txt,tx+(tw+marker)/2+1,cy);
   }
   g.restore();
 }
 if(focus&&tag!==focus.slot){
  const [x,y]=project(scene.positions[focus.slot]),fs=Math.round(viewW*.028/camera.z*2)/2;
  const left=camera.x-viewW/(2*camera.z),right=camera.x+viewW/(2*camera.z);
  const inFrame=x>=left+5&&x<=right-5,name=(x<left?"← ":x>right?"→ ":"")+"#"+focus.num+" "+focus.name;
  g.font="bold "+fs+"px Arial";const w=Math.min(g.measureText(name).width+14,viewW*.42/camera.z),h=fs+8;
  const place=nameplatePosition(x,y,w,h,(mode==="tactics"?16:32)*small,inFrame?8:0,bounds,bx,ballY,br+4,scene.frame.to[0]-scene.frame.from[0],netBounds,primary);
  if(place){
   const [tx,ty]=place;
   g.fillStyle="#132f35";g.fillRect(tx,ty,w,h);g.fillStyle="#b5f2f1";g.fillRect(tx,ty,3,h);g.textAlign="center";g.textBaseline="middle";g.fillText(name,tx+w/2+1,ty+h/2,w-8);
  }
 }
 g.restore();
 tvSurfaces.set(cv,{camera,mode,scene,archive,viewW,viewH,still,frames,seconds,reduced,tight:options.tight,pixelsW,pixelsH});
 return scene;
}
function pickFromBoard(cv,clientX,clientY){
 const info=tvSurfaces.get(cv);if(!info)return null;
 const r=cv.getBoundingClientRect(),cam=info.camera;
 const world=[((clientX-r.left)/r.width-.5)*info.viewW/cam.z+cam.x,((clientY-r.top)/r.height-.5)*info.viewH/cam.z+cam.y];
 let best=null,smallest=Infinity;
 info.scene.positions.forEach((p,id)=>{const [x,y]=pointFor(info.mode,p),d=Math.hypot(x-world[0],y-(info.mode==="tv"?12:0)-world[1]);if(d<smallest){best=id;smallest=d}});
 return smallest<Math.max(21,info.viewW/(r.width*cam.z)*13)?best:null;
}



const portraitMemo=new Map();
function cardClub(p){return Number.isInteger(p.club)?p.club:Number(/^rival-(\d+)-/.exec(p.id)?.[1])||(p.away?state.opp:0)}
function portrait(p){
 const club=cardClub(p),key=p.id+"|"+p.num+"|"+p.role+"|"+club+"|"+JSON.stringify(p.appearance||{});
 if(portraitMemo.has(key))return portraitMemo.get(key);
 const cv=document.createElement("canvas");cv.width=320;cv.height=300;const g=cv.getContext("2d");if(!g)return "";
 const look=playerLook(p.id,p.appearance),skinTone=look.shades,hairTone=look.hair;
 const x=171+look.offset*11,scale=.95+look.size*.1,shape=look.shape;
 g.save();g.translate(x,139);g.scale(scale,scale);
 const poly=(pts,color)=>pathFill(g,pts,color),ellipseP=(a,b,w,h,c)=>ellipse(g,a,b,w,h,c);
 if(shape===3){ellipseP(31,-32,23,48,hairTone);ellipseP(-18,-45,27,24,hairTone)}
 const kit=kits[club];
 const shirt=p.role==="Keeper"?(club?["#4d96b3","#2d586d","#aeccda"]:["#39885c","#245d4b","#7fd38b"]):kit?[kit[0],kit[2],kit[1]]:["#bf3640","#79232e","#f1635e"];
 const shoulder=look.shoulder;
 poly([[-31,18],[21,17],[29,shoulder],[57,38],[81,58],[112,129],[105,173],[-106,173],[-103,117],[-73,54],[-52,36],[-34,28]],shirt[0]);
 poly([[-31,16],[22,14],[24,27],[45,33],[21,54],[-7,61],[-40,38],[-30,28]],skinTone[2]);
 poly([[-24,16],[22,11],[19,30],[3,40],[-24,30]],skinTone[0]);
 poly([[-41,33],[-26,27],[-7,44],[22,32],[28,25],[41,32],[29,46],[-7,59],[-31,45]],shirt[1]);
 poly([[-41,32],[-30,28],[-9,47],[23,35],[30,27],[35,29],[26,39],[-8,53],[-31,40]],"#eee0bc");
 poly([[-69,56],[-48,38],[-36,43],[-45,49],[-71,97],[-104,134],[-102,115]],shirt[2]);
 poly([[49,42],[79,57],[109,126],[83,116],[67,74]],shirt[1]);
 for(let i=0;i<5;i++){poly([[-50+i*21,57],[-42+i*21,59],[-54+i*21,168],[-62+i*21,167]],i%2?"#0c182217":"#ffeaba0d")}
 poly([[-48,62],[-33,62],[-33,72],[-41,79],[-48,71]],"#ead8ac");poly([[-45,64],[-36,64],[-36,71],[-41,75],[-45,71]],shirt[1]);
 g.font="bold 34px Arial";g.fillStyle="#f5e9d8bd";g.textBaseline="middle";g.textAlign="center";g.fillText(p.num,-3,97);
 const jaw=look.jaw;
 poly([[-34,-70],[-17,-82],[10,-80],[32,-64],[33,-28],[23,0],[10,14],[-7,18],[-jaw,6],[-36,-24]],skinTone[0]);
 ellipseP(-34,-37,6,9,skinTone[1]);ellipseP(32,-37,5,8,skinTone[2]);
 poly([[14,-77],[32,-64],[33,-27],[23,0],[10,14],[-7,18],[-14,12],[5,7],[16,-6],[23,-27]],skinTone[2]);
 poly([[-31,-58],[-9,-71],[8,-65],[-1,-51],[-16,-47],[-28,-35]],skinTone[1]);
 poly([[-29,-34],[-15,-37],[-8,-27],[-18,-20],[-30,-24]],skinTone[1]);
 poly([[-4,-43],[1,-41],[7,-25],[2,-22],[-7,-23]],skinTone[2]);
 poly([[-29,-49],[-21,-53],[-11,-52],[-9,-49],[-19,-50],[-27,-46]],hairTone);
 poly([[8,-51],[18,-52],[25,-48],[25,-46],[16,-48],[8,-48]],hairTone);
 strokePath(g,[[-26,-42],[-21,-44],[-14,-43]],skinTone[3],2.2);strokePath(g,[[9,-44],[16,-45],[22,-43]],skinTone[3],2);
 ellipseP(-20,-43,1.8,1.9,"#352c2c");ellipseP(15,-44,1.8,1.9,"#352c2c");
 strokePath(g,[[-10,-10],[-2,-8],[9,-10]],skinTone[3],2);strokePath(g,[[-6,-5],[2,-4],[7,-6]],skinTone[1],1.7);
 const fringe=[[-36,-50],[-40,-70],[-32,-84],[-18,-91],[4,-88],[15,-96],[32,-84],[38,-68],[33,-46],[26,-63],[16,-69],[-2,-65],[-21,-68],[-29,-59],[-31,-47]];
 poly(fringe,hairTone);
 if(shape===0){for(let i=0;i<8;i++)ellipseP(-29+i*8,-76-(i%3)*3,8,9,hairTone)}
 if(shape===1)poly([[-39,-61],[-35,-83],[-12,-94],[21,-87],[31,-75],[11,-81],[-27,-58]],hairTone);
 if(shape===2)poly([[4,-78],[12,-87],[28,-82],[33,-69],[28,-56],[24,-66]],hairTone);
 if(shape===4)poly([[-30,-63],[-14,-80],[17,-84],[31,-76],[7,-73],[-11,-66],[-23,-55]],hairTone);
 if(shape===5){poly([[-36,-52],[-34,-71],[-20,-83],[1,-88],[20,-82],[32,-68],[33,-52],[26,-64],[12,-70],[-10,-74],[-24,-67]],skinTone[2]);poly([[-31,-67],[-19,-80],[1,-84],[19,-79],[26,-72],[7,-77],[-11,-77]],skinTone[1])}
 if(shape===6){for(let i=0;i<6;i++){const x=-30+i*11;strokePath(g,[[x,-68],[x+5,-82],[x+15,-76],[x+17,-69]],skinTone[3],2.7)}for(const x of [25,31])strokePath(g,[[x,-67],[x+4,-50],[x+2,-30],[x+4,-15]],hairTone,4)}
 g.restore();const image=cv.toDataURL("image/png");if(portraitMemo.size>80)portraitMemo.clear();portraitMemo.set(key,image);return image;
}
function cardHTML(p,roll){
 const ovr=SFC.rating(p),[material,title]=SFC.tier(ovr),attrs=SFC.keys(p.role),gains=roll?.gains||{};
 return `<article class="football-card ${material}" aria-label="${esc(p.name)}, ${ovr} i rating, ${title}"><div class="card-foil"><div class="card-season">STUKERRT LEAGUE <span>S${String(SFC.seasonBook(state).number).padStart(2,"0")}</span></div><div class="card-hero"><div class="card-overall"><b>${ovr}</b><span>${SFC.posShort[p.role]}</span><i>${SFC.clubs[cardClub(p)][1]}</i></div><img class="card-face" alt="" src="${portrait(p)}"></div><div class="card-name">${esc(p.name)}</div><div class="card-attr">${attrs.map(k=>`<div title="${esc(k)}"><b>${p.attrs[k]}</b><span>${SFC.abbr[k]}</span>${gains[k]?`<em>+${gains[k]}</em>`:""}</div>`).join("")}</div><div class="card-base"><span>${title}</span><b>●</b><span>NR. ${p.num}</span></div></div></article>`;
}


"use strict";
// Draw a small original badge for each fictional club. The seven-cell motifs
// remain legible at the table's icon size; large versions add the club code.
const crestDesigns=[
 ["#972c3b","#f3dfb7",[".#####.","##.....","##.....",".#####.",".....##",".....##",".#####."]],
 ["#28556b","#bce4e5",["...#...","..###..",".##.##.","##...##","#######","##...##","##...##"]],
 ["#245946","#e3eee4",["##.#.##","##.#.##","##.#.##","...#...","~#~#~#~","#~#~#~#","~#~#~#~"]],
 ["#464276","#e5d6a8",["...#...","..###..",".##.##.","##...##","..###..",".##.##.","#######"]],
 ["#62502e","#ffdb87",["#..#..#","##.#.##","#######",".#####.","..###..",".#####.","#######"]],
 ["#29624e","#d4e5a5",[".....##","..####.",".#####.","#####.#",".####..","..##...","..#.#.."]],
 ["#59486d","#e5d7eb",["#..#..#","#######",".#####.","..###..",".......",".##.##.","##...##"]],
 ["#6b472b","#f5dfa4",["######.","##.#.##","#####.#","##.###.",".##.#..",".###...","..#...."]],
 ["#234a61","#dee9d9",["...###.","..##...",".##....",".##....",".##..#.","..####.","...##.."]],
 ["#78462f","#ffdb9a",["....##.","..####.","######.","##..###","###.###",".#####.","..###.."]],
 ["#384f5c","#e5e9d8",["#.....#","##...##","#######","#.#.#.#","#.#.#.#","#######","~#~#~#~"]],
 ["#35394f","#d9cbe7",["..###..",".#####.","##...##",".#.#.#.","..###..",".#####.","##...##"]]
];
const crestCache=new Map();
function crestURL(id,large=false){
 const style=crestDesigns[id]||crestDesigns[0],key=id+"/"+large;
 if(crestCache.has(key))return crestCache.get(key);
 const c=document.createElement("canvas");c.width=64;c.height=76;const g=c.getContext("2d");g.scale(2,2);
 const [base,ink,motif]=style;
 const shield=id%3===0?[[2,3],[30,3],[30,20],[27,27],[16,36],[5,27],[2,20]]:
  id%3===1?[[9,2],[23,2],[30,10],[30,25],[23,33],[16,36],[9,33],[2,25],[2,10]]:
  [[2,5],[8,5],[12,2],[20,2],[24,5],[30,5],[28,26],[16,36],[4,26]];
 g.beginPath();shield.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=base;g.fill();g.strokeStyle="#152321";g.lineWidth=2.2;g.stroke();g.strokeStyle=ink;g.lineWidth=1.1;g.stroke();
 g.fillStyle=ink;g.fillRect(7,7,18,.75);g.fillRect(11,28,10,.75);
 const cell=large?2.2:2.55,top=large?9:10;
 motif.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==="#")g.fillRect(16-3.5*cell+x*cell,top+y*cell,cell+.05,cell+.05)}));
 if(large){g.fillStyle=ink;g.textAlign="center";g.font="bold 4.5px Arial";g.fillText(SFC.clubs[id][1],16,27)}
 const url=c.toDataURL();crestCache.set(key,url);return url;
}
function crest(id,large=false){return `<img class="club-emblem${large?" large":""}" alt="" width="${large?80:19}" height="${large?95:23}" src="${crestURL(id,large)}">`}

"use strict";
function readArt(src){
 return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error("Kunne ikke åpne kortgrafikken."));img.src=src});
}
function canvasDownload(cv,name){
 return new Promise((resolve,reject)=>cv.toBlob(blob=>{
  if(!blob){reject(Error("Kunne ikke lage bildet."));return}
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;
  document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);resolve();
 },"image/png"));
}
function posterPaper(w,h,base){
 const cv=document.createElement("canvas");cv.width=w;cv.height=h;const g=cv.getContext("2d");
 const shade=g.createLinearGradient(0,0,w,h);shade.addColorStop(0,base);shade.addColorStop(1,"#11231f");g.fillStyle=shade;g.fillRect(0,0,w,h);
 g.strokeStyle="#dae8b60b";g.lineWidth=1;for(let i=-h;i<w;i+=37){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke()}
 return {cv,g};
}
function posterLabel(g,value,x,y,size,color,weight=600,max=Infinity,align="left"){
 const text=String(value);g.textAlign=align;g.textBaseline="alphabetic";g.font=weight+" "+size+"px Arial";
 const measured=g.measureText(text).width;if(measured>max){g.font=weight+" "+Math.max(10,Math.floor(size*max/measured))+"px Arial"}
 g.fillStyle=color;g.fillText(text,x,y);
}
async function downloadPlayerCard(p,season){
 if(!p?.attrs)throw Error("Denne spilleren mangler et lagret ferdighetskort.");
 const ovr=SFC.rating(p),[material,title]=SFC.tier(ovr);
 const palette={elite:["#3c344e","#dbd1ff"],gold:["#5a482a","#f2d89a"],silver:["#3e4d51","#d7e2e0"],bronze:["#533e33","#edc8a9"]}[material];
 const {cv,g}=posterPaper(720,960,palette[0]),ink=palette[1],club=p.club||0;
 const [face,badge]=await Promise.all([readArt(portrait(p)),readArt(crestURL(club,true))]);
 g.strokeStyle=ink;g.lineWidth=2;g.strokeRect(21,21,678,918);g.fillStyle=ink;g.fillRect(43,48,53,5);
 posterLabel(g,"STUKERRT LEAGUE",47,91,22,ink,800);posterLabel(g,"SESONG "+season,673,91,20,ink,700,160,"right");
 const light=g.createRadialGradient(480,360,0,480,360,292);light.addColorStop(0,"#eef1d42f");light.addColorStop(1,"#ffffff00");g.fillStyle=light;g.fillRect(35,110,650,420);
 g.save();g.beginPath();g.rect(36,113,648,408);g.clip();g.drawImage(face,210,121,435,408);g.restore();
 posterLabel(g,ovr,54,257,116,"#fff4d9",900);posterLabel(g,SFC.posShort[p.role],62,307,40,ink,800);
 g.drawImage(badge,58,336,69,82);
 g.fillStyle="#132820";g.fillRect(35,520,650,134);g.fillStyle=ink;g.fillRect(35,520,650,3);
 posterLabel(g,p.name,57,582,57,"#fff6df",900,607);
 posterLabel(g,clubName(club)+"  /  #"+p.num,60,625,24,ink,700,600);
 const attrs=SFC.keys(p.role);
 for(let i=0;i<attrs.length;i++){
  const col=i%2,row=Math.floor(i/2),x=62+col*325,y=709+row*58,k=attrs[i];
  posterLabel(g,p.attrs[k],x,y,34,"#fff6e3",800);posterLabel(g,k,x+60,y,25,ink,600,230);
  g.fillStyle="#cbdbc42e";g.fillRect(x,y+13,264,2);
 }
 posterLabel(g,title.toLocaleUpperCase("nb-NO")+"  /  NIVÅ "+(p.level||1),60,902,19,ink,800);
 posterLabel(g,(p.entry?.games||0)+" KAMPER",657,902,19,ink,800,230,"right");
 const name=p.name.replace(/[^\p{L}\p{N}_-]+/gu,"-").slice(0,55)||"Spiller";
 await canvasDownload(cv,"Stukerrt-FC-"+name+"-S"+season+".png");
}
async function downloadMatchweek(){
 const {book,week,fixtures,before,phase}=workingWeek();
 if(phase!=="slutt")throw Error("Rundebildet er klart ved sluttsignalet.");
 const r=book.rounds[week-1],items=fixtures.map((f,i)=>SFC.venueFixture(f,r?.groundRound,i)),table=SFC.competitionTable(before,fixtures);
 const badges=await Promise.all(SFC.clubs.map((_,i)=>readArt(crestURL(i,true))));
 const {cv,g}=posterPaper(960,1010,"#2c493a"),ink="#c5daa8",ivory="#f5f0d9";
 g.fillStyle="#c5daa8";g.fillRect(42,40,58,5);
 posterLabel(g,"STUKERRT LEAGUE",43,84,24,ink,800);posterLabel(g,"SESONG "+book.number,916,84,22,ink,700,230,"right");
 posterLabel(g,"Runde "+week,40,163,74,ivory,900);posterLabel(g,"SLUTTRESULTATER",916,157,20,ink,800,260,"right");
 for(let i=0;i<items.length;i++){
  const f=items[i],y=192+i*82;g.fillStyle=i===0?"#3f5744":i%2?"#23392f":"#2a4235";g.fillRect(40,y,880,75);
  g.drawImage(badges[f.a],54,y+10,45,54);g.drawImage(badges[f.b],862,y+10,45,54);
  posterLabel(g,clubName(f.a),112,y+46,27,ivory,700,248);posterLabel(g,clubName(f.b),848,y+46,27,ivory,700,248,"right");
  posterLabel(g,f.score.join(" – "),480,y+51,38,"#ffffff",800,157,"center");
 }
 posterLabel(g,"TABELL ETTER RUNDEN",44,734,20,ink,800);
 table.slice(0,3).forEach((row,i)=>{
  const y=779+i*53;posterLabel(g,i+1,48,y,26,ink,800);g.drawImage(badges[row.id],83,y-29,30,36);
  posterLabel(g,row.name,130,y,27,ivory,700,480);posterLabel(g,row.p+" p",905,y,27,ink,800,115,"right");
 });
 g.fillStyle=ink;g.fillRect(43,923,872,2);
 const star=SFC.roundStars(r||{})[0];
 if(star)posterLabel(g,"RUNDENS SPILLER  /  "+star.name+"  ·  "+smallNum(star.rating),43,970,22,ivory,800,865);
 else posterLabel(g,"STUKERRT FC",43,970,22,ivory,800);
 await canvasDownload(cv,"Stukerrt-League-S"+book.number+"-R"+week+".png");
}

function analysisShell(){
 return `<details id="match-analysis"><summary><b>Kampanalyse</b><span id="analysis-status"></span></summary>
 <div class="analysis-top"><div class="segments" role="group" aria-label="Kampanalyse">
 ${action("analysis-pitch","Kampbilde")}${action("analysis-moves","Sjanser")}${action("analysis-pressure","Spillemønster")}${action("analysis-players","Spillerbørs")}${action("analysis-table","Tabell")}${action("analysis-league","Toppscorere")}
 </div><select id="report-select" aria-label="Velg kamp"></select><select id="move-choice" aria-label="Velg målsjanse" hidden></select></div><div id="report-content"></div></details>`;
}
const decimal=n=>n.toLocaleString("nb-NO",{maximumFractionDigits:2,minimumFractionDigits:2});
function pitchDiagram(report){
 const shotGroup=report.chances.map(c=>{
  const [x,y]=c.spot,stroke=c.side?kits[report.opp][0]:"#ff827e",r=c.outcome==="goal"?3.05:2.1;
  const tip=c.minute+"' "+c.shooter+" · "+SFC.matchday.finishNames[c.outcome];
  return `<g><title>${esc(tip)}</title><circle cx="${2+x*.96}" cy="${2+y*.64}" r="${r}" fill="${c.outcome==="goal"?stroke:"#172b23"}" stroke="${stroke}" stroke-width=".92"/>${c.outcome==="goal"?`<circle cx="${2+x*.96}" cy="${2+y*.64}" r=".8" fill="#19231a"/>`:""}</g>`;
 }).join("");
 return `<figure class="shot-map"><svg viewBox="0 0 100 68" role="img" aria-label="Skuddposisjoner. Stukerrt angriper mot høyre."><rect x="2" y="2" width="96" height="64"/><path d="M50 2v64M2 14h15v40H2M98 14H83v40h15M2 24h5v20H2M98 24h-5v20h5"/><circle cx="50" cy="34" r="8.5"/>${shotGroup}</svg><figcaption><span>SFC →</span><span>Fylt sirkel = mål</span><span>← ${esc(SFC.clubs[report.opp][1])}</span></figcaption></figure>`;
}
function statLine(title,home,away,awayKit){
 const total=Number(home)+Number(away);
 return `<div class="match-stat"><div><b>${home}</b><span>${title}</span><b>${away}</b></div><i style="--home:${total?100*home/total:50}%;--away:${awayKit}"></i></div>`;
}
function keeperReport(r){
 if(!r.keeperWork)return "";
 const names=r.keeperWork.map((work,side)=>{
  const keepers=r.players.filter(p=>p.club===(side?r.opp:r.homeClub)&&p.slot===0);
  const names=keepers.map(p=>esc(p.name)).join(" / ")||"–",saves=keepers.reduce((n,p)=>n+p.saves,0);
  return `<tr><th><small>${esc(SFC.clubs[side?r.opp:r.homeClub][1])}</small> ${names}</th><td>${saves}</td><td>${work.claims}</td><td>${work.sweeps}</td><td>${work.rolls+work.throws}</td></tr>`;
 }).join("");
 return `<div class="report-scroll keeper-report"><table><caption>Keeperduellen</caption><thead><tr><th>Keeper</th><th>Redninger</th><th>Grep på innlegg</th><th>Utrusninger</th><th>Utkast / trill</th></tr></thead><tbody>${names}</tbody></table></div>`;
}
function pitchReport(r){
 const [a,b]=r.totals,held=a.seconds+b.seconds,pct=held?Math.round(a.seconds*100/held):0,ink=kits[r.opp][0];
 const events=r.chances.slice().reverse().map(c=>{
  const club=SFC.clubs[c.side?r.opp:0][1],name=SFC.matchday.finishNames[c.outcome];
  const description=c.outcome==="goal"&&c.provider?"Målgivende · "+c.provider:c.outcome==="save"?"Keeper · "+c.keeper:c.outcome==="block"?"Blokkert av "+c.marker:SFC.matchday.patternNames[c.pattern];
  return `<li><strong>${c.minute}′</strong><span class="report-team" style="--club:${c.side?ink:"#dc6369"}">${club}</span><div><b>${esc(c.shooter)} · ${name}</b><small>${esc(description)}</small></div></li>`;
 }).join("");
 return `<div class="match-analysis-grid">${pitchDiagram(r)}<div class="match-metrics">${statLine("Skudd",a.shots,b.shots,ink)}${statLine("På mål",a.onTarget,b.onTarget,ink)}
 ${r.hasTracking?statLine("Ballbesittelse (%)",pct,held?100-pct:0,ink)+statLine("Pasninger fremme",a.passes,b.passes,ink):""}
 <div class="expected-goals"><b>${decimal(a.xg)}</b><abbr title="Summen av kampmotorens målsannsynlighet for hvert skudd">Forventede mål (xG)</abbr><b>${decimal(b.xg)}</b></div></div></div>
 ${keeperReport(r)}${events?`<ol class="chance-log">${events}</ol>`:'<p class="analysis-empty">Skuddene vises her fra første avslutning.</p>'}`;
}
function moveReport(r,choice){
 const chance=r.chances.find(c=>c.key===choice);
 if(!chance)return '<p class="analysis-empty">Den første målsjansen vises når avslutningen er ferdig.</p>';
 const club=SFC.clubs[chance.side?r.opp:0],result=SFC.matchday.finishNames[chance.outcome];
 const header=`<header class="move-heading"><div><span>${esc(club[0])} · ${chance.minute}′</span><h2>${esc(chance.shooter)} · ${result}</h2></div><strong>${decimal(chance.probability)} <small>xG</small></strong></header>`;
 if(!chance.move?.length)return header+'<p class="analysis-empty">Denne lagringen har skudddata. Pasningsforløpet registreres i nye kamper.</p>';
 const active=Number.isInteger(ui.moveStep)&&ui.moveStep<chance.move.length?ui.moveStep:chance.move.length-1;
 const verbs={pass:"Pasning",carry:"Føring",shot:"Skudd"};
 const delivery={roll:"Pasning langs bakken",drive:"Hard pasning",loft:"Løftet pasning"};
 const setPlay={over:"Over muren",around:"Rundt muren",wall:"I muren"};
 const x=p=>4+p[0]*1.12,y=p=>4+p[1]*.70;
 const movement={post:"løp mot stolpen",cutback:"tilbyr støtte bakover",spread:"blokkerer på nært hold",dive:"kaster seg etter skuddet",parry:"slår skuddet ut",catch:"holder skuddet"};
 const paths=chance.move.map((step,i)=>{
  const x1=x(step.from),y1=y(step.from),x2=x(step.to),y2=y(step.to);
  const title=(delivery[step.passPath]||setPlay[step.freeKickRoute]||verbs[step.kind])+" · "+step.player+(step.receiver?" → "+step.receiver:"");
  const runs=(step.runs||[]).map(run=>`<g class="support-run"><title>${esc(run.who)} · ${movement[run.role]}</title><path d="M${x(run.from)} ${y(run.from)}L${x(run.to)} ${y(run.to)}"/><circle cx="${x(run.to)}" cy="${y(run.to)}" r="1.2"/></g>`).join("");
  return `<g data-move-line="${i}" class="move-line ${step.kind}${i===active?" is-active":""}"><title>${esc(title)}</title>${runs}
   <path d="M${x1} ${y1}L${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="1.55"/><circle class="move-end" cx="${x2}" cy="${y2}" r="${step.kind==="shot"?2.45:1.55}"/></g>`;
 }).join("");
 const labels=chance.move.map((step,i)=>`<li><button type="button" data-action="move-step-${i}" aria-pressed="${i===active}"><span>${i+1}</span><div><b>${esc(step.player)}${step.receiver?" → "+esc(step.receiver):""}</b><small>${step.kind==="shot"?(setPlay[step.freeKickRoute]||esc(SFC.matchday.patternNames[chance.pattern]))+" · "+result:step.kind==="carry"?verbs.carry:step.type==="innlegg"?"Innlegg":delivery[step.passPath]||verbs.pass}</small></div></button></li>`).join("");
 return header+`<div class="move-layout"><figure class="move-pitch"><svg viewBox="0 0 121 79" role="img" aria-label="Angrepet fram mot avslutningen. ${esc(club[0])} angriper mot høyre.">
  <rect x="4" y="4" width="112" height="70" rx=".8"/><path class="field-mark" d="M60 4v70M4 18h17v42H4M116 18H99v42h17M4 29h6v19H4M116 29h-6v19h6"/><circle class="field-mark" cx="60" cy="39" r="9.5"/>${paths}</svg>
  <figcaption><span>${esc(club[1])} angriper →</span>${chance.move.map((step,i)=>`<span data-move-note="${i}"${i===active?"":" hidden"}>${(step.runs||[]).map(r=>esc(r.who)+" · "+movement[r.role]).join("<br>")}</span>`).join("")}</figcaption></figure><ol class="move-steps">${labels}</ol></div>${chance.rebound?`<p class="rebound-result"><b>Retur vunnet</b> ${esc(chance.rebound.winner)} (${esc(SFC.clubs[chance.rebound.club][1])}) kom først, foran ${esc(chance.rebound.challenger)}.</p>`:""}`;
}
function chooseMoveStep(index){
 const panel=$("#report-content"),button=panel.querySelector('[data-action="move-step-'+index+'"]');
 if(!button)return;
 ui.moveStep=index;
 for(const b of panel.querySelectorAll('[data-action^="move-step-"]'))b.setAttribute("aria-pressed",String(b===button));
 for(const note of panel.querySelectorAll("[data-move-note]"))note.hidden=Number(note.dataset.moveNote)!==index;
 for(const line of panel.querySelectorAll("[data-move-line]"))line.classList.toggle("is-active",Number(line.dataset.moveLine)===index);
}
function playerReport(r){
 const star=r.players.find(p=>p.id===r.star),side=ui.reportTeam||0;
 const players=r.players.filter(p=>p.club===(side?r.opp:0)).sort((a,b)=>a.slot-b.slot||b.minutes-a.minutes);
 return `${star&&r.minute===90?`<div class="player-award"><span>Kampens spiller</span><b>${esc(star.name)}</b><strong>${star.matchRating.toFixed(1)}</strong></div>`:""}
 <div class="report-teams">${action("report-home","Stukerrt FC","chip")}${action("report-away",esc(SFC.clubs[r.opp][0]),"chip")}</div>
 <div class="report-scroll"><table><thead><tr><th>Spiller</th><th>Min.</th><th>Mål</th><th>Assist</th><th>Brudd</th><th>Redn.</th><th>Børs</th></tr></thead><tbody>${players.map(p=>`<tr><th><small>#${p.num}</small> ${esc(p.name)}</th><td>${p.minutes}</td><td>${p.goals||"–"}</td><td>${p.assists||"–"}</td><td>${p.interceptions||"–"}</td><td>${p.saves||"–"}</td><td><b>${p.matchRating.toLocaleString("nb-NO",{minimumFractionDigits:1})}</b></td></tr>`).join("")}</tbody></table></div>`;
}
function fieldPressure(r){
 if(!r?.tracking)return '<p class="analysis-empty">Denne kampen har ingen registrert posisjonshistorikk.</p>';
 const side=ui.reportTeam||0,club=side?r.opp:0,ink=kits[r.opp][0],t=r.tracking.teams[side];
 const maximum=Math.max(1,...r.tracking.windows.flat()),width=15;
 const columns=r.tracking.windows.map(([a,b],i)=>{
  const y=40-a*32/maximum,h=b*32/maximum,x=7+i*width;
  return `<g><title>${i*5}–${(i+1)*5} min · SFC ${smallNum(a)} s · ${clubCode(r.opp)} ${smallNum(b)} s i siste tredel av den viste kampen</title><rect x="${x}" y="${y}" width="10" height="${40-y}" fill="#f57b78"/><rect x="${x}" y="41" width="10" height="${h}" fill="${ink}"/></g>`;
 }).join("");
 const goals=r.chances.filter(c=>c.outcome==="goal").map(c=>`<circle cx="${7+c.minute/90*263}" cy="${c.side?76:5}" r="2" fill="${c.side?ink:"#f57b78"}"><title>${c.minute}′ · ${esc(c.shooter)}</title></circle>`).join("");
 const pct=(n,total)=>total?Math.round(n*100/total):0;
 const links=t.links.slice(0,5).map(l=>`<li><span>${esc(l.fromName)} <b>→</b> ${esc(l.toName)}</span><strong>${l.count}</strong></li>`).join("");
 return `<section class="pressure-report"><div class="club-card-head"><h2>Tid i siste tredel</h2><span>${r.minute}′</span></div>
 <div class="pressure-legend"><i></i>SFC <i style="background:${ink}"></i>${clubCode(r.opp)} <span>● Mål</span></div>
 <svg viewBox="0 0 280 82" role="img" aria-label="Tid i angrepstredelen per fem kampminutter. Stukerrt vises over midtlinjen."><path d="M4 40.5H276M141 4V78" stroke="#71836c" stroke-width=".7" stroke-dasharray="2 2"/>${columns}${goals}</svg><div class="pressure-axis"><span>0′</span><span>45′</span><span>90′</span></div>
 <div class="report-teams">${action("report-home","Stukerrt FC","chip")}${action("report-away",esc(clubName(r.opp)),"chip")}</div>
 <div class="pattern-grid"><div><h3>Angrepsside · ${clubCode(club)}</h3>
 ${["Venstre","Midten","Høyre"].map((k,i)=>`<div class="attribute"><span>${k}</span><i><b style="width:${pct(t.channels[i],t.finalThird)}%"></b></i><strong>${pct(t.channels[i],t.finalThird)}%</strong></div>`).join("")}
 <p>${t.entries} innganger i siste tredel · ${t.regains} raske gjenvinninger · ${t.takeOnsWon}/${t.takeOns} vellykkede dribleforsøk</p></div>
 <div><h3>Pasninger mellom spillere</h3>${links?'<ol class="link-list">'+links+'</ol>':'<p>Ingen fullførte pasninger ennå.</p>'}</div></div></section>`;
}
function scoringTable(){
 const scorers=state.scorers||SFC.matchReport.leaders(state.careers,"goals",12);
 if(!scorers.length)return '<p class="analysis-empty">Toppscorerne vises etter første ferdigspilte ligarunde med mål.</p>';
 return `<div class="report-scroll"><table><thead><tr><th>Spiller (karriere)</th><th>Lag</th><th>Mål</th><th>Assist</th><th>Kamper</th></tr></thead><tbody>${scorers.map((p,i)=>`<tr><th><small>${i+1}.</small> ${esc(p.name)}</th><td>${SFC.clubs[p.club][1]}</td><td><b>${p.goals}</b></td><td>${p.assists}</td><td>${p.games}</td></tr>`).join("")}</tbody></table></div>`;
}
function fullTable(){
 const rows=SFC.currentTable(state),modern=state.baseline==="ny";
 return `<div class="report-scroll"><table><thead><tr><th>Lag</th><th>K</th><th>V</th><th>U</th><th>T</th>${modern?"<th>+/−</th>":""}<th>Poeng</th><th>Form</th></tr></thead><tbody>${rows.map((r,i)=>`<tr class="${r.id===0?"own-club":""}"><th><small>${i+1}.</small> ${esc(r.name)}</th><td>${r.k}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>${modern?`<td>${r.gd>0?"+":""}${r.gd}</td>`:""}<td><b>${r.p}</b></td><td class="recent-form">${r.form.map(out=>`<span data-result="${out}">${out}</span>`).join("")||"–"}</td></tr>`).join("")}</tbody></table></div>`;
}
function refreshAnalysis(){
 const box=$("#match-analysis");if(!box||outputOnly)return;
 setText($("#analysis-status"),state.phase==="førkamp"?"Før avspark":"R"+state.id+" · "+(state.phase==="slutt"?"Slutt":state.minute+"′"));
 if(!box.open)return;
 const tab=ui.analysisTab||"pitch",selector=$("#report-select"),last=state.lastReport;
 const prior=last&&last.fixture!==state.id;
 const options='<option value="current">Denne kampen · R'+state.id+'</option>'+(prior?'<option value="last">Forrige kamp · R'+last.fixture+'</option>':"");
 if(selector.dataset.options!==options){selector.dataset.options=options;selector.innerHTML=options}
 const leagueTab=tab==="league"||tab==="table";selector.hidden=leagueTab||!prior;
 let report=selector.value==="last"||state.phase==="slutt"&&last?.fixture===state.id?last:null;
 if(!leagueTab&&!report&&state.matchEdition===2)report=SFC.currentReport(state,model());
 for(const b of box.querySelectorAll('[data-action^="analysis-"]'))b.setAttribute("aria-pressed",String(b.dataset.action==="analysis-"+tab));
 const choice=$("#move-choice"),moves=tab==="moves"&&report?report.chances:[];
 choice.hidden=!moves.length;
 if(moves.length){
  const options=moves.slice().reverse().map(c=>`<option value="${esc(c.key)}">${c.minute}′ · ${esc(c.shooter)} · ${SFC.matchday.finishNames[c.outcome]}</option>`).join("");
  if(choice.dataset.options!==options){choice.innerHTML=options;choice.dataset.options=options}
  const picked=moves.find(c=>c.key===ui.moveKey)||moves.at(-1);
  if(choice.dataset.picked!==picked.key){ui.moveStep=null;choice.dataset.picked=picked.key}
  choice.value=picked.key;
 }
 const el=$("#report-content"),sig=[tab,report?.fixture,report?.minute,report?.star,ui.reportTeam,SFC.roundCount(state),state.phase,report?.chances.length,state.substitution?.inId,tab==="moves"?choice.value:""].join("/");
 if(el.dataset.report===sig)return;el.dataset.report=sig;
 if(tab==="league"){el.innerHTML=scoringTable();return}
 if(tab==="table"){el.innerHTML=fullTable();return}
 if(!report){el.innerHTML='<p class="analysis-empty">Kampanalysen starter ved neste avspark.</p>';return}
 const away=report.venueSide===1,codes=away?[SFC.clubs[report.opp][1],"SFC"]:["SFC",SFC.clubs[report.opp][1]];
 const score=(away?[report.score[1],report.score[0]]:report.score).join(" – "),status=report.minute===90?"Slutt":report.minute+"′";
 el.innerHTML=`<header class="report-score"><b>${esc(codes[0])}</b><strong>${score}</strong><b>${esc(codes[1])}</b><span>${status} · R${report.fixture}</span></header>`+(tab==="moves"?moveReport(report,choice.value):tab==="players"?playerReport(report):tab==="pressure"?fieldPressure(report):pitchReport(report));
 for(const b of el.querySelectorAll('[data-action^="report-"]'))b.setAttribute("aria-pressed",String(b.dataset.action===(ui.reportTeam?"report-away":"report-home")));
}

"use strict";
const clubUI={page:"broadcast",shape:null,slot:9,side:0,week:null,season:null,match:0,club:0,id:null,filter:"",archive:null,directory:null,profile:null,request:0,loadedRoster:""};
const departments=[["broadcast","tv","Sending"],["tactics","pitch","Taktikktavle"],["league","cup","Ligasenter"],["careers","card","Spillerkarrierer"],["training","ball","Treningsfelt"]];
function clubNav(){
 return '<nav class="club-nav" aria-label="Klubbmeny">'+departments.map(([key,glyph,label])=>`<button type="button" data-action="club-${key}" aria-pressed="${key==="broadcast"}">${icon(glyph)}<span>${label}</span></button>`).join("")+'</nav>';
}
const clubName=id=>SFC.clubs[id]?.[0]||"Ukjent klubb";
const clubCode=id=>SFC.clubs[id]?.[1]||"–";
const smallNum=n=>Number(n).toLocaleString("nb-NO",{maximumFractionDigits:2});
function clubHeader(kicker,title,extra=""){
 return `<header class="club-heading"><div><p>${esc(kicker)}</p><h1>${esc(title)}</h1></div>${extra}</header>`;
}
function clubSelect(id,label,options,value){
 return `<label class="club-select">${esc(label)}<select id="${id}">${options.map(([v,title])=>`<option value="${esc(v)}"${String(v)===String(value)?" selected":""}>${esc(title)}</option>`).join("")}</select></label>`;
}
function clubButton(key,label,selected=false){
 return `<button type="button" data-action="${esc(key)}" aria-pressed="${!!selected}">${esc(label)}</button>`;
}
function shapeForView(){
 const matchLive=["spill","pause"].includes(state.phase);
 const upcoming=!matchLive||(clubUI.window|| (state.phase==="pause"?"active":"next"))==="next";
 const round=upcoming?SFC.roundCount(state)+(matchLive?2:1):SFC.groundInfo(state).round;
 const opp=upcoming?SFC.nextOpponent(state.opp):state.opp,rival=!!clubUI.side;
 const config={opp,movementVersion:6,tacticalVersion:1};
 const active=upcoming?state.nextFormation:state.phase==="pause"?SFC.formationBallot(state).selected:state.formation;
 const scope=(upcoming?"next/":"live/")+round;
 const preview=(upcoming||state.phase==="pause")&&clubUI.shapeScope===scope?clubUI.shape:null;
 const shape=rival?SFC.matchday.formationFor(config,1,1):SFC.matchday.formations[preview||active]||SFC.matchday.formations["4-3-3"];
 const xi=rival?SFC.rivalSquad(opp,upcoming?round-1:state.rivalRound):upcoming?SFC.nextLineup(state,shape.name):SFC.lineup(state);
 const ground=upcoming?SFC.grounds[SFC.secondClubHosts(round)?opp:0]:SFC.groundInfo(state).name;
 return {shape,xi,rival,opp,round,ground,upcoming,matchLive,scope};
}
function scoutingCard(opp,round){
 const team=SFC.rivalSquad(opp,Math.max(0,(round||1)-1));
 const threat=team.slice(1).sort((a,b)=>(b.attrs.Skudd*.72+b.attrs.Fart*.28)-(a.attrs.Skudd*.72+a.attrs.Fart*.28))[0];
 const defend=(a,b)=>Math.round(([a,b].reduce((sum,i)=>sum+team[i].attrs.Forsvar*.65+team[i].attrs.Fart*.20+team[i].attrs.Fysikk*.15,0))/2);
 const results=[];
 for(const r of SFC.seasonBook(state).rounds){
  for(const [a,b,x,y] of [[0,r.opp,r.home,r.away],...(r.others||[])]){
   if(a!==opp&&b!==opp)continue;
   const gf=a===opp?x:y,ga=a===opp?y:x;
   results.push({gf,ga,other:a===opp?b:a});
  }
 }
 return `<section class="club-card"><div class="club-card-head"><h2>Speiderrapport</h2><span>${esc(clubCode(opp))}</span></div><p>${esc(SFC.matchday.identity(opp).name)} · ${esc(clubName(opp))}</p><p>Vår venstreside møter forsvarsstyrke <b>${defend(3,4)}</b>. På høyresiden møter vi <b>${defend(1,2)}</b>.</p><p>Avslutter å passe på · <button class="club-inline" type="button" data-action="pick-profile-${opp}-${esc(encodeURIComponent(threat.id))}">${esc(threat.name)}</button> · Skudd ${threat.attrs.Skudd}</p>${results.length?`<div class="scout-form" aria-label="Siste seriekamper">${results.slice(-5).map(r=>`<span class="result-badge ${r.gf>r.ga?"win":r.gf===r.ga?"draw":"loss"}" title="${esc(clubName(r.other))} · ${r.gf}–${r.ga}">${r.gf>r.ga?"V":r.gf===r.ga?"U":"T"}</span>`).join("")}</div>`:""}</section>`;
}
function channelCard(upcoming,breaks){
 if(!upcoming&&!state.firstChannel)return "";
 const ballot=SFC.channelBallot(state),selection=upcoming?state.nextChannel||"auto":breaks?ballot.selected:state.channel||"auto";
 const eligible=upcoming||breaks;
 return `<section class="club-card"><div class="club-card-head"><h2>Angrepsplan</h2><span>${breaks?"Etter pausen":upcoming?"Neste kamp":"På banen"}</span></div>
 ${eligible?`<div class="shape-options">${Object.entries(SFC.matchday.channels).map(([k,label])=>clubButton("channel-"+k,label+(breaks&&ballot.scores[k]?" · "+ballot.scores[k]:""),selection===k)).join("")}</div>`:`<p>${esc(SFC.matchday.channels[selection])}</p>`}
 <p>${selection==="middle"?"Laget søker pasninger mellom leddene og flere gjennombrudd.":selection==="auto"?"Ballfører velger side etter rommet og pasningsmulighetene.":"Laget søker flere pasninger til kanten, innlegg og tilbakespill fra dødlinjen."}</p>${breaks?"<small>Stem med <code>!angrep venstre</code>, <code>midten</code>, <code>høyre</code> eller <code>fritt</code>.</small>":""}</section>`;
}
function selectionCard(){
 const mode=state.nextSelectionMode||"queue";
 return `<section class="club-card">${clubSelect("selection-mode","Uttak til neste kamp",[["queue","Påmeldingskø"],["rotate","Roter etter ventetid"]],mode)}<p>${mode==="rotate"?"De som har ventet flest troppsrunder får plass først. Ved lik ventetid går plassen til spilleren med færrest minutter, deretter tidligst påmeldt.":"De elleve første i køen starter. Første reserve kan komme inn etter pauseavstemningen."}</p></section>`;
}
function tacticalContent(){
 const {shape,xi,rival,opp,round,ground,upcoming,matchLive}=shapeForView(),slot=clubUI.slot,p=xi[slot],duty=shape.duties[slot];
 const traits=slot===0?["Refleks","Grep","Plassering"]:/(stopper|anker|ballvinner|back)/i.test(duty)?["Forsvar","Fysikk","Pasning"]:/spiss|tier/i.test(duty)?["Skudd","Dribling","Fart"]:["Pasning","Dribling","Fart"];
 const breaks=!upcoming&&state.phase==="pause"&&state.tacticalVersion,editable=breaks||upcoming,queued=breaks?SFC.formationBallot(state).selected:state.nextFormation||"4-3-3";
 const status=breaks?"Etter pausen":"Neste avspark";
 return clubHeader(ground+(round?" · Runde "+((round-1)%11+1):""),"Taktikktavle",`<div class="club-segment">${matchLive?clubSelect("tactic-window","Kamp",[["active","På banen nå"],["next","Neste kamp"]],upcoming?"next":"active"):""}${clubButton("tactic-team-0","Stukerrt FC",!rival)}${clubButton("tactic-team-1",clubName(opp),rival)}</div>`)+
 `<div class="tactics-layout"><section class="board-pane"><div class="board-heading"><b>${esc(clubName(rival?opp:0))}</b><strong>${shape.name}</strong></div>
 <div class="formation-pitch" role="group" aria-label="Taktikktavle med elleve spillere"><i class="board-box left"></i><i class="board-box right"></i><i class="board-circle"></i>
 ${shape.positions.map(([x,y],i)=>`<button class="board-player${rival?" visiting":""}" type="button" data-action="board-slot-${i}" style="left:${8+x*1.17}%;top:${8+y*.84}%" aria-pressed="${slot===i}" aria-label="${esc(xi[i].name+", "+shape.duties[i])}"><strong>${xi[i].num}</strong><span>${esc(xi[i].name)}</span></button>`).join("")}
 </div><p class="board-direction">Angrepsretning <b>→</b></p></section>
 <div class="tactics-panel"><section class="club-card"><h2>${rival?"Motstanderens system":"Kampplan"}</h2>
 ${rival||!editable?"":`<div class="shape-options">${Object.keys(SFC.matchday.formations).map(k=>clubButton("shape-"+k,k,shape.name===k)).join("")}</div>`}
 <p>${esc(shape.idea)}</p>${rival||!editable?"":`<button class="club-primary" data-action="apply-shape" type="button"${queued===shape.name?" disabled":""}>${queued===shape.name?"Valgt":breaks?"Bruk etter pausen":"Velg til neste kamp"} · ${shape.name}</button><small>Nå på banen: ${esc(state.formation||"4-3-3")} · ${status}: ${esc(queued)}</small>`}</section>
 ${rival?scoutingCard(opp,round):channelCard(upcoming,breaks)}${!rival&&upcoming?selectionCard():""}
 ${breaks&&!rival?`<section class="club-card"><h2>Chatten velger formasjon</h2><p>Stem med <code>!formasjon 442</code>. Siste stemme per seer teller.</p><div class="ballot-lines">${Object.entries(SFC.formationBallot(state).scores).map(([k,v])=>`<span><b>${k}</b> ${v}</span>`).join("")}</div>${state.halfFormation?"<small>Regiens valg gjelder etter pausen.</small>":""}</section>`:""}<section class="club-card"><div class="player-name"><span>#${p.num}</span><div><h2>${esc(p.name)}</h2><p>${esc(duty)} · ${esc(p.role)} · ${SFC.rating(p,SFC.matchday.dutyRole(shape.name,slot))} i rollen</p></div></div>
 ${traits.map(k=>`<div class="attribute"><span>${esc(k)}</span><i><b style="width:${Number(p.attrs[k])}%"></b></i><strong>${Number(p.attrs[k])}</strong></div>`).join("")}
 ${rival||!upcoming?"":`<div class="next-taker"><small>Straffeskytter ved neste avspark</small><b>${esc(xi[SFC.matchday.bestPenaltyTaker(xi,state.nextPenaltyTaker)].name)}${state.nextPenaltyTaker?"":" · Auto"}</b><div>${clubButton("board-taker","Velg "+p.name,state.nextPenaltyTaker===p.id)}${state.nextPenaltyTaker?clubButton("board-auto","Auto",false):""}</div></div>`}<button class="club-inline" type="button" data-action="board-career">Se spillerkarriere →</button></section></div></div>`;
}
function savedFixtures(record){
 return [[0,record.opp,record.home,record.away],...(record.others||[])].map(([a,b,h,v],i)=>{
  const detail=record.summaries?.[i];return {a,b,known:true,score:[h,v],shots:detail?.shots,xg:detail?.xg,tracked:!!detail,goals:(detail?.goals||[]).map(([minute,side,name,provider])=>({minute,side,name,provider}))};
 });
}
function workingWeek(){
 const now=SFC.seasonBook(state),arch=clubUI.archive;
 const book=arch&&(arch.number<now.number||clubUI.week!==null&&clubUI.week<=arch.rounds.length)?arch:now,week=clubUI.week??book.week;
 const ongoing=book.number===now.number&&week===now.week;
 const saved=book.rounds[week-1],before=book.rounds.slice(0,week-1);
 if(ongoing)return {book,week,fixtures:SFC.liveRound(state),before,phase:state.phase,live:true};
 if(saved)return {book,week,fixtures:savedFixtures(saved),before,phase:"slutt",live:false};
 let next=book.rounds.at(-1)?.opp??opponent(false);
 const firstFuture=book.rounds.length?book.rounds.length+1:1;
 if(!book.rounds.length){next=opponent(false)}
 for(let i=firstFuture;i<=week;i++)if(book.rounds.length||i>firstFuture)next=SFC.nextOpponent(next);
 return {book,week,fixtures:SFC.pairings(next).map(([a,b])=>({a,b,score:[0,0],goals:[],known:false})),before,phase:"future",live:false};
}
function phaseName(phase){
 return {slutt:"Slutt",pause:"Pause",førkamp:"Før avspark",future:"Kommende"}[phase]||state.minute+"′";
}
function seasonStandings(rows,baseline,showDelta){
 return '<div class="table-scroll"><table class="club-table"><thead><tr><th>Pl.</th><th>Klubb</th><th>K</th><th>+/−</th><th>P</th></tr></thead><tbody>'+
 rows.map((r,i)=>{
  const shift=showDelta?baseline.findIndex(o=>o.id===r.id)-i:0;
  return `<tr class="${r.id===0?"own-club":""}"><td>${i+1}</td><th scope="row"><button class="table-club" type="button" data-action="dossier-${r.id}">${crest(r.id)}${esc(r.name)}</button> ${shift?`<small class="movement ${shift>0?"up":"down"}">${shift>0?"↑":"↓"}${Math.abs(shift)}</small>`:""}</th><td>${r.k}</td><td>${r.gd>0?"+":""}${r.gd}</td><td><b>${r.p}</b></td></tr>`;
 }).join("")+'</tbody></table></div>';
}
function elevenList(record){
 if(!record?.eleven?.length)return "";
 const stars=SFC.roundStars(record),best=stars[0];
 return `<details class="week-eleven club-card"><summary><span>Rundens lag</span><strong>${esc(best.name)} · ${smallNum(best.rating)}</strong></summary><ol>${record.eleven.map(p=>`<li><button type="button" data-action="pick-profile-${p.club}-${esc(encodeURIComponent(p.id))}"><small>#${p.num}</small><b>${esc(p.name)}</b><span>${clubCode(p.club)}</span><strong>${smallNum(p.rating)}</strong></button></li>`).join("")}</ol></details>`;
}
function leadersCard(record){
 if(!record?.leaders)return "";
 const stat=clubUI.leaderStat||"goals",rows=record.leaders[stat]||[];
 const labels=[["goals","Mål"],["assists","Målgivende"],["saves","Redninger"]];
 return `<section class="club-card week-eleven"><div class="club-card-head"><h2>Sesongens spillere</h2></div><div class="club-segment">${labels.map(([key,label])=>clubButton("leaders-"+key,label,key===stat)).join("")}</div>${rows.length?`<ol>${rows.map((p,i)=>`<li><button type="button" data-action="pick-profile-${p.club}-${esc(encodeURIComponent(p.id))}"><small>${i+1}.</small><b>${esc(p.name)}</b><span>${clubCode(p.club)}</span><strong>${smallNum(p.value)}</strong></button></li>`).join("")}</ol>`:"<p>Ingen registrert etter denne runden.</p>"}</section>`;
}
function dossierContent(d){
 if(!d)return clubHeader("Stukerrt League","Klubbprofil")+'<p class="directory-note">Henter klubbdata …</p>';
 const current=SFC.currentTable(state),i=current.findIndex(r=>r.id===d.club),row=current[i]||d.standing,mt=d.meetings;
 const fixtureLabel=r=>"S"+Math.ceil(r/11)+" · R"+((r-1)%11+1);
 const recent=(m)=>`<li><small>${fixtureLabel(m.round)}</small><button class="club-inline" type="button" data-action="dossier-${m.other}">${esc(clubName(m.other))}</button><span>${m.away===undefined?"":m.away?"B":"H"}</span><b>${m.gf}–${m.ga}</b></li>`;
 return clubHeader("Ligasenter","Klubbprofil",clubSelect("dossier-picker","Klubb",SFC.clubs.map(([n],k)=>[k,n]),d.club))+
 `<button class="club-inline" type="button" data-action="dossier-return">← Til serierunden</button><section class="dossier-hero">${crest(d.club,true)}<div><p>${esc(d.ground)}</p><h2>${esc(clubName(d.club))}</h2><p>${esc(d.style)} · Sesong ${d.season}</p></div><strong>${i+1}<small>PLASS</small></strong></section>
 <div class="career-totals">${[["Kamper",row.k],["Poeng",row.p],["Målforskjell",row.gd>0?"+"+row.gd:row.gd],["Serietitler",d.titles.length]].map(([n,v])=>`<div><b>${v}</b><span>${n}</span></div>`).join("")}</div>
 <div class="league-layout"><div><section class="club-card"><h2>Kampprogram</h2><ul class="dossier-list">${d.future.map(m=>`<li><small>${m.live?"Pågår":fixtureLabel(m.round)}</small><button class="club-inline" type="button" data-action="dossier-${m.other}">${esc(clubName(m.other))}<small>${esc(m.ground)}</small></button><span>${m.away?"B":"H"}</span></li>`).join("")}</ul></section>
 <section class="club-card"><h2>Siste resultater</h2>${d.form.length?`<ul class="dossier-list">${d.form.slice().reverse().map(recent).join("")}</ul>`:"<p>Første seriekamp gjenstår.</p>"}</section></div><div>
 <section class="club-card"><h2>Mot ${esc(clubName(mt.opponent))}</h2><p>${mt.w} seire · ${mt.d} uavgjorte · ${mt.l} tap</p>${mt.last.length?`<ul class="dossier-list">${mt.last.slice().reverse().map(recent).join("")}</ul>`:"<p>Klubbene har ennå ikke møttes i denne ligaen.</p>"}</section>
 <section class="club-card"><h2>Sesongens bidrag</h2>${Object.keys(d.leaders).length?`<ul class="dossier-list">${[["goals","Mål"],["assists","Målg."],["saves","Redn."]].filter(([key])=>d.leaders[key]).map(([key,title])=>{const p=d.leaders[key];return `<li><small>${title}</small><button type="button" class="club-inline" data-action="pick-profile-${d.club}-${esc(encodeURIComponent(p.id))}">${esc(p.name)}</button><b>${p.value}</b></li>`}).join("")}</ul>`:"<p>Spillerbidrag registreres ved full tid.</p>"}${d.titles.length?`<p>Seriemester i sesong ${d.titles.join(", ")}.</p>`:""}</section></div></div>`;
}
function reserveContent(d){
 if(!d)return clubHeader("Stukerrt FC","Reservebanene")+clubButton("dossier-return","Til serierunden");
 const {fixture:f}=d,season=Math.ceil(d.round/11),week=(d.round-1)%11+1;
 const teams=["Rødt lag","Blått lag"],goals=f.events.filter(e=>e[2]==="goal");
 const ownButton=p=>p[3]?`<span>${esc(p[2])}<small>Akademiet</small></span>`:`<button type="button" class="club-inline" data-action="pick-profile-0-${esc(encodeURIComponent(p[0]))}">${esc(p[2])}</button>`;
 return clubHeader("Sesong "+season+" · Runde "+week,"Reservebanene",clubSelect("reserve-picker","Kamp",Array.from({length:d.count},(_,i)=>[i,"Bane "+(i+1)]),d.match))+
 `<button type="button" class="club-inline" data-action="dossier-return">← Til serierunden</button><div class="league-layout"><div><section class="club-card"><div class="club-card-head"><h2>Bane ${d.match+1}</h2><span>Slutt · 20 min</span></div><div class="reserve-score"><b>Rødt</b><strong>${f.score.join(" – ")}</strong><b>Blått</b></div><p>${f.shots.join(" – ")} i skudd.</p>
 ${goals.length?`<ol class="goal-list">${goals.map(([m,side,,who,passer])=>`<li><b>${m}'</b><div><strong>${esc(f.teams[side][who][2])}</strong>${passer===null?"":`<small>fra ${esc(f.teams[side][passer][2])}</small>`}</div><span>${side?"BLÅ":"RØD"}</span></li>`).join("")}</ol>`:"<p>Ingen scoringer.</p>"}</section>
 <section class="club-card"><h2>Femmerlagene</h2><div class="reserve-lineups">${f.teams.map((team,side)=>`<div><h3>${teams[side]}</h3><ul>${team.map((p,i)=>`<li><small>${i===0?"K":"#"+p[1]}</small>${ownButton(p)}</li>`).join("")}</ul></div>`).join("")}</div></section></div>
 <div><section class="club-card"><h2>Sesongens reserver</h2><div class="table-scroll"><table class="club-table"><thead><tr><th>Spiller</th><th>K</th><th>M</th><th>A</th><th>P</th></tr></thead><tbody>${d.leaders.map(p=>`<tr><th><button class="club-inline" type="button" data-action="pick-profile-0-${esc(encodeURIComponent(p.id))}">${esc(p.name)}</button></th><td>${p.games}</td><td>${p.goals}</td><td>${p.assists}</td><td>${p.points}</td></tr>`).join("")}</tbody></table></div></section>
 <section class="club-card"><h2>${d.participants} seerspillere</h2><p>Spillere fra kamptroppen som fikk null A-lagsminutter, spilte femmer etter sluttsignalet. Akademiet fylte eventuelle ledige plasser. Reservepoeng er tre for seier og ett for uavgjort.</p></section></div></div>`;
}
function reserveKey(index){
 return [typeof activeHost==="string"?activeHost:"",(state.reserveInfo||state.reserveRound)?.round||0,index].join("/");
}
async function showReserves(index){
 const key=reserveKey(index);
 if(clubUI.reservePending===key&&clubUI.reserveRequest===clubUI.request)return;
 clubUI.reserveOpen=true;clubUI.dossierId=null;clubUI.reserveIndex=index;
 const req=++clubUI.request;clubUI.reserveRequest=req;clubUI.reservePending=key;
 try{
  const data=remote?await clubGet("reserves?match="+index):SFC.reserveRoom(state,index);
  if(req!==clubUI.request||clubUI.page!=="league"||!clubUI.reserveOpen)return;
  clubUI.reserveData=data;clubUI.reserveLoaded=key;refreshClub(true);
 }finally{if(req===clubUI.reserveRequest)clubUI.reservePending=null}
}
async function showDossier(club){
 if(!Number.isInteger(club)||!SFC.clubs[club])return;
 clubUI.dossierId=club;clubUI.dossier=null;
 clubUI.dossierKey=[club,state.id,SFC.roundCount(state),typeof activeHost==="string"?activeHost:""].join("/");
 const req=++clubUI.request;
 const data=remote?await clubGet("club?club="+club):SFC.clubDossier(state,club);
 if(req!==clubUI.request||clubUI.page!=="league"||clubUI.dossierId!==club)return;
 clubUI.dossier=data;refreshClub(true);
}
function honoursList(honours){
 if(!honours)return "";
 return [["goals","Toppscorer"],["assists","Flest målgivende"],["saves","Flest redninger"],["player","Sesongens spiller"]].filter(([key])=>honours[key]).map(([key,title])=>{
  const p=honours[key];return `<p>${title} · <button class="club-inline" type="button" data-action="pick-profile-${p.club}-${esc(encodeURIComponent(p.id))}">${esc(p.name)}</button> (${smallNum(p.value)})</p>`;
 }).join("");
}
function leagueContent(){
 if(clubUI.reserveOpen)return reserveContent(clubUI.reserveData);
 if(clubUI.dossierId!=null)return dossierContent(clubUI.dossier);
 const {book,week,fixtures,before,phase,live}=workingWeek(),current=SFC.seasonBook(state),active=phase!=="future"&&phase!=="førkamp"&&(phase==="slutt"||state.minute>0);
 const prior=SFC.competitionTable(before),rows=active?SFC.competitionTable(before,fixtures):prior;
 const matchRound=live?SFC.groundInfo(state).round:phase==="future"?(book.number-1)*11+week:book.rounds[week-1]?.groundRound;
 const presented=fixtures.map((f,i)=>SFC.venueFixture(f,matchRound,i));
 const chosen=presented[clubUI.match]||presented[0],tag=phaseName(phase);
 const standingsLabel=phase==="slutt"?"Tabell etter runden":phase==="spill"||phase==="pause"?"Livetabell":"Tabell før avspark";
 const currentWeek=book.number===current.number?current.week:11;
 const seasons=Array.from({length:current.number},(_,i)=>[i+1,"Sesong "+(i+1)]).reverse();
 const champion=book.champions.find(c=>c.number===book.number);
 const honours=week===11&&phase==="slutt"&&book.rounds.at(-1)?.honours;
 const leaderboardRound=phase==="slutt"?book.rounds[week-1]:before.at(-1);
 const reserves=state.reserveInfo||state.reserveRound;
 return clubHeader("Stukerrt League","Ligasenter",clubSelect("season-picker","Sesong",seasons,book.number))+
 `<div class="round-strip" aria-label="Serierunder">${Array.from({length:11},(_,i)=>clubButton("week-"+(i+1),String(i+1),week===i+1)).join("")}</div>
 <div class="league-layout"><div><section class="club-card"><div class="club-card-head"><h2>Runde ${week}</h2><span class="time-pill">${tag}</span></div>
 <div class="fixtures">${presented.map((f,i)=>`<button type="button" data-action="fixture-${i}" aria-pressed="${i===clubUI.match}"><span>${esc(clubName(f.a))}</span><strong>${f.known?f.score.join(" – "):"–"}</strong><span>${esc(clubName(f.b))}</span></button>`).join("")}</div></section>
 <section class="club-card fixture-detail"><div class="club-card-head"><h2>${clubCode(chosen.a)} <span>–</span> ${clubCode(chosen.b)}</h2><span>${esc(SFC.grounds[chosen.a])}</span></div>
 ${chosen.tracked?`<div class="fixture-numbers"><span>Skudd <b>${chosen.shots.join(" – ")}</b></span><span>xG <b>${chosen.xg.map(smallNum).join(" – ")}</b></span></div>`:""}
 ${chosen.goals.length?`<ol class="goal-list">${chosen.goals.map(g=>`<li><b>${g.minute}′</b><div><strong>${esc(g.name||clubName(g.side?chosen.b:chosen.a))}</strong>${g.provider?`<small>fra ${esc(g.provider)}</small>`:""}</div><span>${clubCode(g.side?chosen.b:chosen.a)}</span></li>`).join("")}</ol>`:`<p>${phase==="future"||phase==="førkamp"?"Kampen starter sammen med resten av runden.":chosen.tracked?"Ingen scoringer.":"Denne runden har kun registrert sluttresultat."}</p>`}</section></div>
 <div><section class="club-card"><h2>${standingsLabel}</h2>${seasonStandings(rows,prior,active&&before.length>0)}</section>${phase==="slutt"?elevenList(book.rounds[week-1]):""}
 ${champion&&week===11&&phase==="slutt"?`<section class="club-card champion"><p>Seriemester · Sesong ${book.number}</p><h2>${esc(clubName(champion.club))}</h2><p>${champion.points} poeng på elleve runder</p>${honoursList(honours)}</section>`:""}
 ${leadersCard(leaderboardRound)}
 ${reserves&&book.number===current.number?`<button type="button" class="club-inline" data-action="show-reserves">Reservebanene · siste runde →</button>`:""}
 ${phase==="slutt"?clubButton("print-round","Last ned rundebilde (PNG)"):""}
 ${!live&&book.number===current.number?`<button class="club-inline" data-action="week-${currentWeek}" type="button">Til aktiv runde →</button>`:""}</div></div>`;
}
function roleAttributes(profile){
 return SFC.keys(profile.role).map(k=>`<div class="attribute"><span>${esc(k)}</span><i><b style="width:${Number(profile.attrs[k])}%"></b></i><strong>${Number(profile.attrs[k])}</strong></div>`).join("");
}
function lockerValues(p){
 if(clubUI.lookId===p.id&&clubUI.lookPreview)return clubUI.lookPreview;
 const look=playerLook(p.id,p.appearance);
 return {frisyre:look.shape,hår:look.hairIndex,hud:look.skinIndex};
}
function lockerCommand(values){return "!stil "+Object.keys(SFC.looks).map(k=>SFC.looks[k][values[k]]).join(" ")}
function reserveCareer(p){
 const q=p.reserve;if(!q?.last)return "";
 const last=q.last,current=state.reserveInfo||state.reserveRound,season=q.season||{};
 return `<section class="club-card"><div class="club-card-head"><h2>Reservekarriere</h2><span>${q.games} kamper</span></div><p>${q.goals} mål · ${q.assists} målgivende · ${q.saves} redninger</p><p>Sesong ${season.number} · ${season.points} reservepoeng. Sist på bane ${last.match+1}: ${last.gf}–${last.ga}${last.keeper?" som keeper":""}.</p>${current?.round===last.round?`<button type="button" class="club-inline" data-action="own-reserves-${last.match}">Se denne femmerkampen →</button>`:""}</section>`;
}
function lockerRoom(p){
 if(!p.objectives||!p.attrs)return "";
 const values=lockerValues(p),sample={...p,appearance:values},labels={frisyre:"Frisyre",hår:"Hårfarge",hud:"Hudtone"};
 return `<details class="club-card locker-room"${clubUI.lockerOpen===p.id?" open":""}><summary>Garderobe</summary><div class="locker-grid"><img alt="Forhåndsvisning av ${esc(p.name)}" src="${portrait(sample)}"><div>${Object.keys(SFC.looks).map((k,i)=>clubSelect("look-"+i,labels[k],SFC.looks[k].map((name,n)=>[n,name]),values[k])).join("")}</div></div><p>Bruk kommandoen i Twitch-chatten for å oppdatere din egen spiller.</p><div class="locker-command"><code id="look-command">${esc(lockerCommand(values))}</code>${clubButton("copy-look","Kopier")}</div></details>`;
}
function careerDetail(p){
 if(!p)return '<section class="club-card"><h2>Velg en spiller</h2></section>';
 const e=p.entry||{},season=e.season?.number===SFC.seasonBook(state).number?e.season:{},recent=e.recent||[];
 const rating=value=>Number(value).toLocaleString("nb-NO",{minimumFractionDigits:1,maximumFractionDigits:1});
 return `<section class="career-hero"><div class="career-shirt"><small>${clubCode(p.club)}</small><b>${p.num}</b></div><div><p>${esc(clubName(p.club))} · ${esc(p.role)}</p><h2>${esc(p.name)}</h2><p>${p.academy?"Akademiet":p.club?"Ligaspiller":"Seerspiller"}${p.level?" · Nivå "+p.level:""}</p></div><div class="career-ovr"><strong>${p.ovr??"–"}</strong><small>OVR</small></div></section>
 ${p.attrs?clubButton("print-player","Last ned spillerkort (PNG)"):""}
 <div class="career-totals">${[["Kamper",e.games],["Mål",e.goals],["Målgivende",e.assists],[p.role==="Keeper"?"Redninger":"Banens beste",p.role==="Keeper"?e.saves:e.awards]].map(([n,v])=>`<div><b>${v||0}</b><span>${n}</span></div>`).join("")}</div>${lockerRoom(p)}${reserveCareer(p)}
 ${e.weekSelections||e.titles?`<p class="career-honours">${[e.titles?e.titles+" seriemesterskap":"",e.weekSelections?"Rundens lag × "+e.weekSelections:""].filter(Boolean).join(" · ")}</p>`:""}
 <section class="club-card"><div class="club-card-head"><h2>Siste kamper</h2><span>${season.games?"Sesongsnitt "+rating(season.ratingSum/(10*season.games)):""}</span></div>
 ${recent.length?`<div class="career-diary">${recent.map(m=>`<div><b class="result-badge ${m.gf===m.ga?"draw":m.gf>m.ga?"win":"loss"}">${m.gf===m.ga?"U":m.gf>m.ga?"V":"T"}</b><span><b>${esc(clubName(m.opp))}</b><small>S${Math.ceil(m.round/11)} · R${(m.round-1)%11+1}${m.away===undefined?"":m.away?" · B":" · H"} · ${m.minutes} min${m.goals?" · "+m.goals+" mål":""}${m.assists?" · "+m.assists+" målg.":""}${m.saves?" · "+m.saves+" redn.":""}</small></span><b>${m.gf}–${m.ga}</b><strong aria-label="Spillerbørs ${rating(m.rating)}">${rating(m.rating)}</strong></div>`).join("")}</div>`:`<p>${e.games?"Karrieretallene inkluderer eldre kamper. Kampdagboken fylles fra neste sluttsignal.":"Kampdagboken åpner etter spillerens første fullførte kamp."}</p>`}</section>
 ${p.objectives?`<section class="club-card"><h2>Sesongoppdrag</h2>${p.objectives.map(t=>`<div class="objective"><div><b>${esc(t.label)}</b><span>${Math.min(t.value,t.goal)} / ${t.goal} · +${t.xp} XP</span></div><i><b style="width:${Math.min(100,100*t.value/t.goal)}%"></b></i></div>`).join("")}${p.reward?`<small>Sist opptjent · ${p.reward.base+p.reward.bonus} XP${p.reward.completed.length?" · "+p.reward.completed.map(esc).join(", "):""}</small>`:""}</section>`:""}
 ${p.attrs?`<section class="club-card"><div class="club-card-head"><h2>Spillerutvikling</h2><span>${p.club||p.academy?"":(p.xp||0)+" / "+SFC.threshold(p.level)+" XP"}</span></div><p><b>${esc(SFC.matchday.playerStyle(p).name)}</b> · ${esc(SFC.matchday.playerStyle(p).description)}</p>${roleAttributes(p)}
 ${p.club||p.academy?"":`<p>Treningsfokus <b>${esc(p.training||"Auto")}</b>. Skriv <code>!trening ${esc(SFC.keys(p.role)[0])}</code> i chatten for å styre ett av de tre poengene ved neste nivå.</p>`}
 ${p.log.length?`<p>Siste nivåøkning · ${Object.entries(p.log[0].gains).map(([k,v])=>esc(k)+" +"+v).join(" · ")}</p>`:""}</section>`:""}`;
}
function careerFiltered(list){
 const term=clubUI.filter.toLocaleLowerCase("nb-NO").trim().replace(/^[@#]/,"");
 return list.filter(p=>!term||p.name.toLocaleLowerCase("nb-NO").includes(term)||p.role.toLocaleLowerCase("nb-NO").includes(term)||String(p.num)===term);
}
function careerListHTML(){
 const all=remote?clubUI.directory||[]:SFC.careerDirectory(state,clubUI.club);
 const items=careerFiltered(all);
 return (items.slice(0,40).map(p=>`<button type="button" class="directory-row" data-action="career-id-${esc(encodeURIComponent(p.id))}" aria-pressed="${p.id===clubUI.id}"><span>${p.num}</span><b>${esc(p.name)}<small>${esc(p.role)}</small></b><strong>${p.ovr??"–"}</strong></button>`).join("")||'<p class="directory-note">Ingen treff.</p>')+
 (items.length>40?`<p class="directory-note">Viser de første 40 av ${items.length}. Søk på navn eller draktnummer.</p>`:"");
}
function careerContent(){
 const all=remote?clubUI.directory||[]:SFC.careerDirectory(state,clubUI.club);
 clubUI.id??=all[0]?.id;
 const profile=remote?clubUI.profile:SFC.careerProfile(state,clubUI.club,clubUI.id);
 return clubHeader("Stukerrt League","Spillerkarrierer",clubSelect("career-club","Klubb",SFC.clubs.map(([n],i)=>[i,n]),clubUI.club))+
 `<div class="career-layout"><section class="club-card career-directory"><label for="career-search">Finn spiller</label><input id="career-search" type="search" autocomplete="off" placeholder="Navn, rolle eller nummer" value="${esc(clubUI.filter)}"><div id="career-list">${careerListHTML()}</div></section><div id="career-profile">${careerDetail(profile)}</div></div>`;
}
let clubSignature="",leagueMinuteKey="";
function refreshLeagueClock(panel){
 const current=panel.querySelector(".fixtures");
 if(!current)return false;
 const template=document.createElement("template");template.innerHTML=leagueContent();
 const fresh=template.content;
 // Keep the six buttons alive while the clock is moving. Replacing the list
 // between pointer-down and pointer-up loses clicks and keyboard focus.
 const now=current.querySelectorAll("button"),next=fresh.querySelectorAll(".fixtures button");
 if(now.length!==next.length)return false;
 for(let i=0;i<now.length;i++)setText(now[i].querySelector("strong"),next[i].querySelector("strong").textContent);
 for(const selector of [".time-pill",".fixture-detail"]){
  const a=panel.querySelector(selector),b=fresh.querySelector(selector);
  if(a&&b&&a.innerHTML!==b.innerHTML)a.innerHTML=b.innerHTML;
 }
 const body=panel.querySelector(".club-table tbody"),rows=new Map([...body.rows].map(row=>[row.querySelector("button")?.dataset.action,row]));
 for(const [i,r] of [...fresh.querySelector(".club-table tbody").rows].entries()){
  const old=rows.get(r.querySelector("button")?.dataset.action);if(!old)return false;
  if(old!==body.rows[i]){if(body.moveBefore)body.moveBefore(old,body.rows[i]);else body.insertBefore(old,body.rows[i])}
  for(const col of [0,2,3,4])if(old.cells[col].innerHTML!==r.cells[col].innerHTML)old.cells[col].innerHTML=r.cells[col].innerHTML;
  const arrow=old.querySelector(".movement"),nextArrow=r.querySelector(".movement");
  if(arrow?.outerHTML!==nextArrow?.outerHTML){arrow?.remove();if(nextArrow)old.cells[1].appendChild(nextArrow.cloneNode(true))}
 }
 return true;
}
function careerKey(){return [typeof activeHost==="string"?activeHost:"",clubUI.club,SFC.roundCount(state),state.squadSize??state.squad?.length,state.substitution?.inId].join("/")}
function refreshClub(force=false){
 if(outputOnly||embedded||clubUI.page==="broadcast")return;
 if(!force&&remote&&clubUI.page==="careers"&&clubUI.loadedRoster!==careerKey()){loadCareer().catch(err=>note(err.message));return}
 if(!force&&clubUI.page==="league"&&clubUI.reserveOpen&&clubUI.reserveLoaded!==reserveKey(clubUI.reserveIndex||0)){
  showReserves(clubUI.reserveIndex||0).catch(err=>note(err.message));return;
 }
 if(!force&&clubUI.page==="league"&&clubUI.dossierId!=null){
  const key=[clubUI.dossierId,state.id,SFC.roundCount(state),typeof activeHost==="string"?activeHost:""].join("/");
  if(clubUI.dossierKey!==key){showDossier(clubUI.dossierId).catch(err=>note(err.message));return}
 }
 const token=[clubUI.page,state.id,state.nextSelectionMode,state.channel,state.halfChannel,state.nextChannel,Object.values(state.channelVotes||{}).join(),Object.values(state.shapeVotes||{}).join(),state.nextPenaltyTaker,clubUI.page==="league"?state.minute:"",state.phase,state.squadSize??state.squad?.length,state.formation,state.halfFormation,state.nextFormation,SFC.roundCount(state),state.substitution?.inId].join("/");
 if(!force&&token===clubSignature)return;clubSignature=token;
 const panel=$("#club-room");if(!panel)return;
 if(clubUI.page==="league"&&clubUI.dossierId==null&&!clubUI.reserveOpen){
  const key=[state.id,state.phase,clubUI.week,clubUI.season,clubUI.match,clubUI.leaderStat,SFC.roundCount(state)].join("/");
  if(!force&&key===leagueMinuteKey&&refreshLeagueClock(panel))return;
  leagueMinuteKey=key;
 }else leagueMinuteKey="";
 if(clubUI.page==="training"&&!force&&($("#duel-canvas")||$("#drill-canvas")))return;
 setHTML(panel,clubUI.page==="training"?trainingContent():clubUI.page==="league"?leagueContent():clubUI.page==="tactics"?tacticalContent():careerContent());
}
async function clubGet(path){
 const res=await fetch("/operator/"+path,{headers:{"X-SFC-Operator":document.querySelector('meta[name="sfc-operator"]').content}});
 if(!res.ok)throw Error("Kunne ikke hente klubbdata.");return res.json();
}
async function loadCareer(){
 if(!remote){refreshClub(true);return}
 const req=++clubUI.request,club=clubUI.club;clubUI.loadedRoster=careerKey();
 const rows=await clubGet("players?club="+club);
 if(req!==clubUI.request||clubUI.page!=="careers")return;
 clubUI.directory=rows;clubUI.id??=rows[0]?.id;
 const p=clubUI.id?await clubGet("profile?club="+club+"&id="+encodeURIComponent(clubUI.id)):null;
 if(req!==clubUI.request||clubUI.page!=="careers")return;
 clubUI.profile=p;refreshClub(true);
}
async function openClub(page){
 if(!departments.some(([key])=>key===page))return;
 if(page==="league"){clubUI.dossierId=null;clubUI.reserveOpen=false}
 if(clubUI.page==="training"&&page!=="training"){drillLastFrame=0;drillAccumulator=0;drillKeys.clear();saveDrill()}
 clubUI.page=page;clubUI.request++;clubSignature="";
 $("#broadcast-desk").hidden=page!=="broadcast";$("#club-room").hidden=page==="broadcast";
 for(const [key] of departments)document.querySelector('[data-action="club-'+key+'"]')?.setAttribute("aria-pressed",String(key===page));
 if(page==="careers")await loadCareer();
 else refreshClub(true);
 if(page==="broadcast"){fitPlacement();drawNow()}
}
async function selectSeason(number){
 const current=SFC.seasonBook(state),req=++clubUI.request;
 const book=remote?await clubGet("season?number="+number):SFC.campaignSeason(state,number);
 if(req!==clubUI.request||!book)return;
 clubUI.archive=number===current.number&&!remote?null:book;
 clubUI.season=number;clubUI.week=number===current.number?null:11;clubUI.match=0;refreshClub(true);
}
async function clubAction(a){
 if(a==="copy-look"){
  const tag=$("#look-command");
  try{await navigator.clipboard.writeText(tag.textContent);note("Chatkommandoen er kopiert.")}
  catch{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(tag);selection.removeAllRanges();selection.addRange(range);note("Bruk Ctrl+C for å kopiere.")}
  return true;
 }
 if(a==="print-round"){await downloadMatchweek();return true}
 if(a==="print-player"){
  const p=remote?clubUI.profile:SFC.careerProfile(state,clubUI.club,clubUI.id);
  await downloadPlayerCard(p,SFC.seasonBook(state).number);return true;
 }
 if(a.startsWith("practice-")){clubUI.drill=a==="practice-attack"?"attack":"penalties";drillLastFrame=0;drillAccumulator=0;drillKeys.clear();refreshClub(true);return true}
 if(a.startsWith("drill-")){drillAction(a);return true}
 if(a.startsWith("train-")){trainingAction(a);return true}
 if(a.startsWith("club-")){await openClub(a.slice(5));return true}
 if(a.startsWith("shape-")){clubUI.shapeScope=shapeForView().scope;clubUI.shape=a.slice(6)}
 else if(a.startsWith("board-slot-"))clubUI.slot=Number(a.slice(11));
 else if(a.startsWith("tactic-team-"))clubUI.side=Number(a.slice(12));
 else if(a.startsWith("channel-")){const {upcoming}=shapeForView(),value=a.slice(8);await direct("attack-channel",{value,window:upcoming?"next":"active"});note(SFC.matchday.channels[value]+" er valgt.")}
 else if(a==="apply-shape"){const {shape,upcoming}=shapeForView();await direct("formation",{value:shape.name,window:upcoming?"next":"active"});clubUI.shape=null;note(shape.name+" er valgt.")}
 else if(a==="board-taker"){const {xi}=shapeForView();await direct("penalty-taker",{value:xi[clubUI.slot].id});note("Straffeskytter valgt til neste kamp.")}
 else if(a==="board-auto"){await direct("penalty-taker",{value:"auto"});note("Automatisk straffeskytter valgt.")}
 else if(a==="board-career"){const {xi,rival,opp}=shapeForView();clubUI.club=rival?opp:0;clubUI.id=xi[clubUI.slot].id;clubUI.filter="";clubUI.directory=clubUI.profile=null;await openClub("careers");return true}
 else if(a.startsWith("week-")){
  const week=Number(a.slice(5)),now=SFC.seasonBook(state);
  if(remote&&(!clubUI.archive||clubUI.archive.number===now.number&&clubUI.archive.rounds.length<week)&&week<=now.rounds.length&&week!==now.week)await selectSeason(now.number);
  clubUI.week=week===now.week&&(!clubUI.archive||clubUI.archive.number===now.number)?null:week;clubUI.match=0;
 }
 else if(a.startsWith("fixture-"))clubUI.match=Number(a.slice(8));
 else if(a==="show-reserves"){await showReserves(0);return true}
 else if(a.startsWith("own-reserves-")){await openClub("league");await showReserves(Number(a.slice(13)));return true}
 else if(a==="dossier-return"){clubUI.dossierId=null;clubUI.reserveOpen=false;clubUI.request++}
 else if(a.startsWith("dossier-")){await showDossier(Number(a.slice(8)));return true}
 else if(a.startsWith("leaders-")&&["goals","assists","saves"].includes(a.slice(8)))clubUI.leaderStat=a.slice(8);
 else if(a.startsWith("career-id-")){clubUI.id=decodeURIComponent(a.slice(10));clubUI.profile=null;await loadCareer();return true}
 else if(a.startsWith("pick-profile-")){const m=/^pick-profile-(\d+)-(.+)$/.exec(a);if(!m)return false;clubUI.club=Number(m[1]);clubUI.id=decodeURIComponent(m[2]);clubUI.filter="";clubUI.directory=clubUI.profile=null;await openClub("careers");return true}
 else return false;
 refreshClub(true);return true;
}
function bindClub(){
 bindDrill();
 document.addEventListener("change",e=>{
  if(/^look-[012]$/.test(e.target.id)){
   const p=remote?clubUI.profile:SFC.careerProfile(state,clubUI.club,clubUI.id),id=e.target.id;
   if(p){const field=Object.keys(SFC.looks)[Number(id.slice(5))];clubUI.lookPreview={...lockerValues(p),[field]:Number(e.target.value)};clubUI.lookId=clubUI.lockerOpen=p.id;setHTML($("#career-profile"),careerDetail(p));$("#"+id)?.focus({preventScroll:true})}
  }
  if(e.target.id==="tactic-window"){clubUI.window=e.target.value;clubUI.shape=null;refreshClub(true)}
  if(e.target.id==="dossier-picker")showDossier(Number(e.target.value)).catch(err=>note(err.message));
  if(e.target.id==="reserve-picker")showReserves(Number(e.target.value)).catch(err=>note(err.message));
  if(e.target.id==="selection-mode")direct("selection-mode",{value:e.target.value}).catch(err=>note(err.message));
  if(e.target.id==="interval-mode")direct("interval",{value:e.target.value}).catch(err=>note(err.message));
  if(e.target.id==="season-picker")selectSeason(Number(e.target.value)).catch(err=>note(err.message));
  if(e.target.id==="career-club"){clubUI.club=Number(e.target.value);clubUI.id=null;clubUI.directory=clubUI.profile=null;clubUI.filter="";loadCareer().catch(err=>note(err.message))}
 });
 document.addEventListener("input",e=>{
  if(e.target.id==="career-search"){clubUI.filter=e.target.value;setHTML($("#career-list"),careerListHTML())}
 });
}

"use strict";
let training=null,trainingBackground=null,trainingSequence=0;
const trainingKey="stukerrt-traff-1";
const directions=["Venstre","Midten","Høyre"];
const trainingResults={goal:"Mål!",save:"Redning!",wide:"Utenfor",post:"Stolpetreff"};
function trainingTeams(){
 const opp=opponent(false),home=SFC.lineup(state),away=SFC.rivalSquad(opp,state.rivalRound??SFC.roundCount(state));
 return {opp,order:[SFC.matchday.duelSquad(home,state.nextPenaltyTaker||state.penaltyTaker),SFC.matchday.duelSquad(away)],keepers:[home[0],away[0]]};
}
function readyTraining(fresh=false){
 if(training&&!fresh)return training;
 const teams=trainingTeams(),room=String(state.id)+"/"+teams.opp+"/"+teams.order[0].map(p=>p.id).join("|");
 let saved=null;
 if(!fresh)try{const data=JSON.parse(sessionStorage.getItem(trainingKey));if(data?.room===room&&Array.isArray(data.kicks)&&data.kicks.length<=160&&data.kicks.every(k=>k&&(k.side===0||k.side===1)&&Object.hasOwn(trainingResults,k.result)))saved=data}catch{}
 training={...teams,room,seed:saved?.seed??SFC.hash(room+"/"+Date.now()+"/"+(++trainingSequence)),kicks:saved?.kicks||[],direction:0,high:false,stage:"aim",anchor:performance.now(),shotAt:0,lastPaint:0};
 if(training.kicks.length)training.stage="result";
 return training;
}
function storeTraining(){
 try{sessionStorage.setItem(trainingKey,JSON.stringify({room:training.room,seed:training.seed,kicks:training.kicks}))}catch{}
}
function timingAt(t,now){
 if(motionPreference?.matches)return .72;
 const cycle=Math.max(0,now-t.anchor)/1250;
 return 1-Math.abs(2*(cycle%1)-1);
}
function markers(kicks,side){
 const own=kicks.filter(k=>k.side===side),from=Math.max(0,own.length-5),recent=own.slice(from);
 return Array.from({length:Math.max(5,recent.length)},(_,i)=>{
  const k=recent[i],result=k?k.result==="goal"?"scored":"missed":"empty";
  return `<i class="${result}" aria-label="Straffe ${from+i+1}: ${k?trainingResults[k.result]:"Ikke tatt"}">${k?k.result==="goal"?"●":"×":"·"}</i>`;
 }).join("");
}
function trainingContent(){
 if(clubUI.drill==="attack")return drillContent();
 const t=readyTraining(),s=SFC.matchday.duelStatus(t.kicks),last=t.kicks.at(-1),result=t.stage==="result";
 const shown=t.stage==="shot"?t.kicks.slice(0,-1):t.kicks,score=t.stage==="shot"?SFC.matchday.duelStatus(shown).score:s.score;
 const side=t.stage==="aim"?s.side:last?.side??0,op=t.opp,player=result||t.stage==="shot"?t.order[side][(s.taken[side]-1)%11]:t.order[side][s.taken[side]%11];
 const keeper=t.keepers[1-side],turn=side?"Du står i mål":"Du tar straffen";
 const label=s.decided&&result?(s.winner===0?"Stukerrt vinner!":clubName(op)+" vinner!"):result?trainingResults[last.result]:turn;
 const choices=directions.map((d,i)=>clubButton("train-dir-"+(i-1),d,t.direction===i-1)).join("");
 const note=side?"Velg side som keeper. Trykk når markøren er i det lyse feltet.":"Velg hjørne og høyde. Trykk når markøren er i det lyse feltet.";
 const after=last?(last.side===0?last.shooter:last.keeper)+" · "+(last.side===0?"Avslutning":"Keeper"):"";
 return clubHeader("Stukerrt Stadion · Trening","Straffeduell",trainingSelector())+
 `<div class="duel-layout"><section class="duel-field"><div class="duel-score"><div><b>SFC</b><span>${markers(shown,0)}</span></div><strong>${score.join(" – ")}</strong><div><b>${clubCode(op)}</b><span>${markers(shown,1)}</span></div></div>
 <canvas id="duel-canvas" width="640" height="340" aria-label="Straffeskytter og keeper på Stukerrt Stadion"></canvas><div class="duel-caption"><span>${(result||t.stage==="shot"?last?.round:s.round)>5?"Ekstraomgang":"Straffe"} ${result||t.stage==="shot"?last?.round:s.round}</span><b>${esc(label)}</b></div></section>
 <section class="club-card duel-controls"><div aria-live="polite"><p class="duel-eyebrow">${s.decided&&result?"Sluttresultat":result?"Etter skuddet":turn}</p><h2>${esc(result?label:side?keeper.name:player.name)}</h2></div>
 ${result?`<p>${esc(after)}${s.decided?" · "+s.score.join("–"):""}</p><button class="club-primary" data-action="${s.decided?"train-new":"train-next"}" type="button">${s.decided?"Spill ny duell":"Neste straffe"} →</button>`:`<p>${esc(side?"Mot "+player.name+" · Skudd "+player.attrs.Skudd:"Mot "+keeper.name+" · Refleks "+keeper.attrs.Refleks)}</p>
 <fieldset ${t.stage!=="aim"?"disabled":""}><legend>${side?"Kast deg mot":"Sikt mot"}</legend><div class="duel-choices">${choices}</div>
 ${side?"":'<div class="duel-height">'+clubButton("train-low","Lavt",!t.high)+clubButton("train-high","Høyt",t.high)+'</div>'}
 <div class="duel-meter" aria-hidden="true"><i></i><b id="duel-needle"></b></div><button class="club-primary" type="button" data-action="train-strike">${side?"Kast deg":"Skyt"}</button></fieldset><small>${motionPreference?.matches?"Tidsmåleren er tilpasset redusert bevegelse.":note}</small>`}
 </section></div>`;
}
function trainingAction(a){
 const t=readyTraining();
 if(a==="train-new"){readyTraining(true);storeTraining()}
 else if(a==="train-next"&&t.stage==="result"&&!SFC.matchday.duelStatus(t.kicks).decided){t.stage="aim";t.direction=0;t.high=false;t.anchor=performance.now()}
 else if(t.stage!=="aim")return;
 else if(a.startsWith("train-dir-")){const d=Number(a.slice(10));if([-1,0,1].includes(d))t.direction=d}
 else if(a==="train-low"||a==="train-high")t.high=a==="train-high";
 else if(a==="train-strike"){
  const now=performance.now(),kick=SFC.matchday.duelAttempt(t,{direction:t.direction,high:t.high,timing:timingAt(t,now)},SFC);
  if(!kick)return;t.kicks.push(kick);t.shotAt=now;t.stage="shot";storeTraining();
  if(ui.sound&&audioCtx?.state==="running")soundBurst("kick");
 }
 refreshClub(true);paintTraining(performance.now());
}
function trainingLandscape(){
 if(trainingBackground)return trainingBackground;
 const sheet=document.createElement("canvas");sheet.width=640;sheet.height=340;const g=sheet.getContext("2d");
 const sky=g.createLinearGradient(0,0,0,150);sky.addColorStop(0,"#142634");sky.addColorStop(1,"#637477");g.fillStyle=sky;g.fillRect(0,0,640,150);
 const random=SFC.rng(8426),palette=["#314b4f","#c26866","#c6b28a","#8e3142","#49717c","#d1d1b3","#365942"];
 for(let i=0;i<32;i++){const x=i*22,h=8+random()*23;g.fillStyle=i%2?"#233a42":"#2d4348";g.fillRect(x,58-h,20,h+18)}
 pathFill(g,[[0,51],[90,42],[338,47],[520,40],[640,50],[640,62],[0,62]],"#12272f");
 for(let row=0;row<5;row++){g.fillStyle=row%2?"#26373c":"#304249";g.fillRect(0,60+row*7,640,7);
  for(let i=0;i<100;i++){const x=i*6.5+random()*4,y=58+row*7+random()*3;g.fillStyle=palette[Math.floor(random()*palette.length)];g.fillRect(x,y,2,3);g.fillRect(x-1,y+3,4,2)}}
 for(const x of [44,585]){strokePath(g,[[x,62],[x+5,9]],"#3d515a",2);g.fillStyle="#ece7c7";g.fillRect(x-8,8,25,3);for(let i=0;i<5;i++){g.fillStyle="#ffffdc";g.fillRect(x-8+i*5,10,3,2)}}
 g.fillStyle="#30433e";g.fillRect(0,96,640,12);
 for(let n=0;n<8;n++){g.fillStyle=n%2?"#ece8d1":"#972c39";g.fillRect(n*83,98,80,10);g.fillStyle=n%2?"#314039":"#fff2dc";g.font="bold 8px Arial";g.textAlign="center";g.fillText(n%2?"STUKERRT FC":"SFC TV",n*83+40,106)}
 const grass=g.createLinearGradient(0,108,0,340);grass.addColorStop(0,"#477648");grass.addColorStop(1,"#366442");g.fillStyle=grass;g.fillRect(0,108,640,232);
 for(let i=0;i<8;i++){const y=108+i*i*4.4,h=4.4*(2*i+1);if(i%2){g.fillStyle="#b9d8830c";g.fillRect(0,y,640,h)}}
 for(let i=0;i<1000;i++){const x=random()*640,y=110+random()*230;g.fillStyle=i%2?"#b4d59120":"#172e1d22";g.fillRect(x,y,1+(y-108)/125,1)}
 strokePath(g,[[0,145],[640,145]],"#ccdbc294",1);strokePath(g,[[102,145],[70,171],[570,171],[538,145]],"#e1e9ceaa",1.3);
 strokePath(g,[[28,145],[-65,215],[700,215],[611,145]],"#d5e0c498",1.6);ellipse(g,320,231,3.8,1.4,"#ecebd6");
 trainingBackground=sheet;return sheet;
}
function penaltyGoalPoint(across,height,depth){
 const distance=1-.054*depth;
 return [320+across*38.5*distance,145-height*38.5*distance-depth*4.2];
}
function penaltyNet(g,ripple,hit,high){
 const edge=goalWidth/2,point=penaltyGoalPoint;
 const impact=Math.sin(ripple*7.7)*Math.exp(-ripple*3.6)*.68;
 function back(a,v){
  const loose=Math.max(0,1-(a/edge)**2);
  const distance=loose*(.06*Math.sin(v*Math.PI)+impact*Math.exp(-((a-hit)**2)/.94-((v-(high?.76:.22))**2)/.11));
  return point(a,2.1*v,mix(goalDepth,1.38,v)+distance);
 }
 const rearColor="#e3e5d183",sideColor="#e9ebdca6";
 function grid(at,cols,rows,ink){
  g.beginPath();
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){const p=at(i/cols,j/rows);j?g.lineTo(...p):g.moveTo(...p)}
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){const p=at(i/cols,j/rows);i?g.lineTo(...p):g.moveTo(...p)}
  g.lineWidth=.85;g.strokeStyle=ink;g.stroke();
 }
 const atRear=(u,v)=>back((2*u-1)*edge,v);
 pathFill(g,[atRear(0,0),atRear(1,0),atRear(1,1),atRear(0,1)],"#263c3972");
 grid(atRear,27,9,rearColor);
 for(const a of [-edge,edge]){
  const at=(u,v)=>point(a,mix(goalHeight,2.1,u)*v,mix(goalDepth,1.38,v)*u);
  pathFill(g,[at(0,0),at(1,0),at(1,1),at(0,1)],"#d4ded120");
  grid(at,3,9,sideColor);goalTube(g,[at(0,1),at(1,1),at(1,0),at(0,0)],1.8,false);
 }
 const roof=(u,v)=>point((u*2-1)*edge,mix(goalHeight,2.1,v)-.06*(1-(2*u-1)**2)*Math.sin(Math.PI*v),v*1.38);
 grid(roof,27,3,sideColor);goalTube(g,[atRear(0,0),atRear(1,0)],1.3,false);
 penaltyFrame(g);
}
function penaltyFrame(g){
 const e=goalWidth/2,p=penaltyGoalPoint;
 goalTube(g,[p(-e,0,0),p(-e,goalHeight,0),p(e,goalHeight,0),p(e,0,0)],3.6,true);
}
function penaltyPlayer(g,p,x,y,scale,team,keeper,tilt,step){
 const look=playerLook(p.id,p.appearance),kit=kits[training.opp]||kits[4],base=keeper?(team?"#5b9ebf":"#6fae62"):team?kit[0]:"#b73848",bright=keeper?"#aaceb7":team?kit[1]:"#f17b73";
 ellipse(g,x+3,y+1,scale*7,scale*1.6,"#132a225f");g.save();g.translate(x,y);g.rotate(tilt);g.scale(scale,scale);
 const leg=keeper?Math.abs(tilt)*3.2:step,arms=keeper?Math.abs(tilt)*11:0;
 strokePath(g,[[-2,-10],[-3-leg,-5],[-3-leg*.7,0]],"#333941",3.1);strokePath(g,[[2,-10],[3+leg,-5],[3+leg*.7,0]],"#333941",3.1);
 strokePath(g,[[-3-leg,-3],[-3-leg*.7,0]],bright,2.4);strokePath(g,[[3+leg,-3],[3+leg*.7,0]],bright,2.4);
 strokePath(g,[[-4,-16],[-6-arms*.4,-12-arms],[-7-arms*.6,-11-arms]],keeper?"#e1e8ce":look.shades[0],2.6);
 strokePath(g,[[4,-16],[6+arms*.4,-12-arms],[7+arms*.6,-11-arms]],keeper?"#e1e8ce":look.shades[0],2.6);
 paintShirt(g,p.num,look,base,bright,team,keeper,1,keeper);g.restore();
}
function paintTraining(now){
 if(clubUI.drill==="attack"){drawDrill(now);return}
 if(clubUI.page!=="training"||!training)return;
 const t=training,canvas=$("#duel-canvas");if(!canvas||now-t.lastPaint<24)return;t.lastPaint=now;
 const last=t.kicks.at(-1),anim=t.stage==="shot"?Math.min(1,(now-t.shotAt)/(motionPreference?.matches?150:1200)):t.stage==="result"?1:0;
 if(t.stage==="shot"&&anim>=1){t.stage="result";if(ui.sound&&audioCtx?.state==="running"&&["goal","save","post"].includes(last.result))soundBurst(last.result);refreshClub(true);return}
 const status=SFC.matchday.duelStatus(t.kicks),side=t.stage==="aim"?status.side:last.side;
 const player=t.order[side][(status.taken[side]-(t.stage==="aim"?0:1))%11],keeper=t.keepers[1-side],g=canvas.getContext("2d");
 g.drawImage(trainingLandscape(),0,0);const travel=Math.max(0,Math.min(1,(anim-.19)/.66)),dive=t.stage==="aim"?0:last.dive;
 const flight=1-(1-travel)**1.25,impact=anim>.85?(anim-.85)/.15:0,goal=t.stage!=="aim"&&last.result==="goal";
 const offset=t.stage==="aim"?0:(last.targetY-50)*.68;
 penaltyNet(g,goal?impact:0,offset,last?.high);
 const aim=t.direction,high=t.high;
 if(t.stage==="aim"){const x=320+aim*108,y=side?110:high?80:127;g.strokeStyle="#e9f4b4";g.lineWidth=1.6;g.setLineDash([6,4]);g.beginPath();g.ellipse(x,y,17,side?15:9,0,0,Math.PI*2);g.stroke();g.setLineDash([])}
 const saved=t.stage!=="aim"&&last.result==="save",shotSide=Math.sign(offset);
 const target=t.stage==="aim"?[320,230]:penaltyGoalPoint(last.result==="post"?shotSide*goalWidth/2:offset,last.high?1.88:.48,0);
 const commitment=saved?clamp(offset/2.5,-1,1):dive;
 const jump=Math.sin(Math.min(1,travel)*Math.PI*.78),tilt=commitment*.9,keeperScale=2.65;
 const arm=Math.abs(tilt)*11,handX=(shotSide||1)*(7+arm*.6),handY=-11-arm;
 const reachX=(handX*Math.cos(tilt)-handY*Math.sin(tilt))*keeperScale,reachY=(handX*Math.sin(tilt)+handY*Math.cos(tilt))*keeperScale;
 const keeperX=320+(saved?target[0]-320-reachX:dive*81)*flight;
 const keeperY=saved?mix(144,target[1]-reachY,flight):144-Math.abs(dive)*jump*17;
 penaltyPlayer(g,keeper,keeperX,keeperY,keeperScale,1-side,true,tilt*flight,0);
 const stride=anim>0&&anim<.24?Math.sin(anim/.24*Math.PI):0;
 penaltyPlayer(g,player,287+stride*19,242-stride*7,3.4,side,false,-stride*.1,stride*2.7);
 let bx=mix(320,target[0],flight),by=mix(230,target[1],flight)-Math.sin(travel*Math.PI)*(t.stage!=="aim"&&last.high?25:10);
 if(goal&&impact>0){const catchAt=penaltyGoalPoint(offset,last.high?1.88:.48,1.67);bx=mix(bx,catchAt[0],Math.min(1,impact*2));by=mix(by,catchAt[1],Math.min(1,impact*2))+impact*impact*4}
 if(t.stage!=="aim"&&last.result==="post"){bx-=shotSide*impact*14;by+=impact*6}
 const size=5.9-3.1*flight;ellipse(g,bx,Math.min(232,by+4+Math.sin(travel*Math.PI)*18),size*1.1,size*.38,"#1833225c");ellipse(g,bx,by,size,size,"#eee9d6");ellipse(g,bx+size*.12,by-size*.1,size*.39,size*.33,"#2c3433");
 if(goal&&impact>0)penaltyFrame(g);
 const needle=$("#duel-needle");if(needle)needle.style.left=(t.stage==="aim"?timingAt(t,now):last.timing)*100+"%";
}

"use strict";
const SFCAttackDrill=(()=>{
 const width=56,height=50,center=25,post=3.66,limit=24,step=1/60;
 const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function draw(s){
  s.random=(Math.imul(s.random,1664525)+1013904223)>>>0;
  return s.random/4294967296;
 }
 function runner(p,x,y){
  return {id:p.id,name:p.name,num:p.num,attrs:p.attrs,appearance:p.appearance,x,y,lane:y,vx:0,vy:0};
 }
 function create(teams,seed,attempt=0){
  const s={random:(seed+Math.imul(attempt+1,2654435761))>>>0,attempt,time:0,owner:attempt%3,
   phase:"ready",result:null,flight:null,aim:null,shield:0,passes:0,attempted:0,shots:0,trail:[],hint:""};
  const start=[10,25,40],spread=attempt%2?1:-1;
  s.attack=teams.attack.map((p,i)=>runner(p,7+(i===s.owner?0:4)+draw(s)*3,start[i]+spread*draw(s)*2));
  s.defence=teams.defence.map((p,i)=>runner(p,25+draw(s)*5,16+i*18+(draw(s)-.5)*5));
  s.keeper=runner(teams.keeper,54.2,25);
  const p=s.attack[s.owner];s.ball={x:p.x+.42,y:p.y};return s;
 }
 function start(s){if(s.phase==="ready")s.phase="play"}
 function finish(s,reason){s.result=reason;s.phase="done";s.flight=null;s.aim=null}
 function walk(p,x,y,speed,dt){
  const dx=x-p.x,dy=y-p.y,length=Math.hypot(dx,dy);
  const scale=length>.05?Math.min(speed/length,1/dt):0;
  const ax=dx*scale-p.vx,ay=dy*scale-p.vy,magnitude=Math.hypot(ax,ay);
  const change=magnitude?Math.min(1,18*dt/magnitude):0;
  p.vx+=ax*change;p.vy+=ay*change;
  p.x=clamp(p.x+p.vx*dt,.7,width-.65);p.y=clamp(p.y+p.vy*dt,.8,height-.8);
 }
 function movement(s,x,y){
  if(s.phase!=="play"||s.flight)return;
  s.aim={x:clamp(x,.9,width-1.6),y:clamp(y,1,height-1)};
 }
 function send(s,to,rate,mode,receiver){
  const dx=to.x-s.ball.x,dy=to.y-s.ball.y,length=Math.hypot(dx,dy);
  if(length<.1)return false;
  s.flight={mode,receiver,x:dx/length*rate,y:dy/length*rate,remaining:length,age:0};
  s.aim=null;s.trail=[];return true;
 }
 function pass(s,receiver){
  if(s.phase!=="play"||s.flight||s.owner===receiver||!s.attack[receiver])return false;
  const p=s.attack[s.owner],r=s.attack[receiver],gap=distance(p,r),speed=15+p.attrs.Pasning*.09;
  if(gap<1.6)return false;
  const lead=Math.min(.60,gap/speed),error=(100-p.attrs.Pasning)*gap/1400;
  const target={x:clamp(r.x+r.vx*lead+(draw(s)-.5)*error,1,width-2),y:clamp(r.y+r.vy*lead+(draw(s)-.5)*error,1,height-1)};
  if(!send(s,target,speed,"pass",receiver))return false;
  s.flight.target=target;s.attempted++;return true;
 }
 function shoot(s,y=center){
  if(s.phase!=="play"||s.flight)return false;
  const p=s.attack[s.owner],gap=distance(s.ball,{x:width,y:center});
  const nearest=Math.min(...s.defence.map(d=>distance(p,d)));
  const spread=(.30+gap*.065)*(1.42-p.attrs.Skudd/130)*(nearest<2?1.55:1);
  const target={x:width+.05,y:clamp(y,center-post,center+post)+(draw(s)*2-1)*spread};
  if(!send(s,target,18+p.attrs.Skudd*.12,"shot",null))return false;
  s.flight.target=target;s.shots++;return true;
 }
 function tick(s,dt=step){
  if(s.phase!=="play")return;
  s.time+=dt;s.shield=Math.max(0,s.shield-dt);
  if(s.time>=limit&&!s.flight){finish(s,"time");return}
  const owner=s.attack[s.owner],f=s.flight,b=s.ball;
  for(let i=0;i<3;i++){
   const p=s.attack[i],running=3.15+p.attrs.Fart*.032;
   if(i===s.owner){const a=s.aim||p;walk(p,a.x,a.y,running*(.80+p.attrs.Dribling*.0015),dt)}
   else if(f?.receiver===i){walk(p,f.target.x,f.target.y,running,dt)}
   else{
    const side=p.lane<center?-1:1,depth=Math.max(p.x,b.x+7+(i===1?2:0)),inside=clamp((b.x-24)/19,0,1);
    const lane=i===1?center+(b.y<center?1:-1)*3:p.lane-side*inside*7;
    walk(p,Math.min(width-(i===1?5:7),depth),lane,running*.83,dt);
   }
  }
  const nearest=distance(s.defence[1],b)<distance(s.defence[0],b)?1:0;
  for(let i=0;i<2;i++){
   const d=s.defence[i],speed=3.05+d.attrs.Fart*.028;
   if(i===nearest){
    const front=f?b.x+.10*f.x:b.x+.65;
    walk(d,front,b.y+(f?.y||0)*.10,speed,dt);
   }else{
    const danger=s.attack.filter((p,j)=>j!==s.owner).sort((a,b)=>Math.abs(a.y-d.y)-Math.abs(b.y-d.y))[0];
    walk(d,clamp(Math.max(b.x+3,danger.x+2),10,width-5),danger.y*.59+b.y*.41,speed*.87,dt);
   }
  }
  const k=s.keeper,shot=f?.mode==="shot",react=shot&&f.age>.12+(100-k.attrs.Refleks)*.0019;
  const near=clamp((b.y-center)*.21,-2.4,2.4);
  walk(k,shot?54.7:53.8,react?clamp(f.target.y,center-post-.30,center+post+.30):center+near,react?3.5+k.attrs.Rekkevidde*.031:3.1,dt);
  if(!f){
   b.x=owner.x+.42;b.y=owner.y;
   if(!s.shield&&s.defence.some(d=>distance(d,b)<.66+(d.attrs.Forsvar-owner.attrs.Dribling)*.003))finish(s,"tackle");
   return;
  }
  const speed=Math.hypot(f.x,f.y),travel=Math.min(f.remaining,speed*dt);
  b.x+=f.x/speed*travel;b.y+=f.y/speed*travel;f.age+=dt;f.remaining-=travel;
  if(!s.trail.length||distance(b,s.trail.at(-1))>.6){s.trail.push({x:b.x,y:b.y});if(s.trail.length>8)s.trail.shift()}
  if(s.defence.some(d=>distance(d,b)<.53+d.attrs.Forsvar*.003)){finish(s,shot?"block":"intercept");return}
  if(shot&&distance(k,b)<.56+k.attrs.Rekkevidde*.006){finish(s,"save");return}
  if(!shot){
   const r=s.attack[f.receiver];
   if(f.age>.08&&distance(r,b)<1.02){s.owner=f.receiver;s.passes++;s.flight=null;s.shield=.35;s.aim=null;s.trail=[];s.hint=r.name;return}
   if(f.remaining<=.001){
    if(distance(r,b)<1.45){s.owner=f.receiver;s.passes++;s.flight=null;s.shield=.35;s.aim=null;s.trail=[];s.hint=r.name}
    else finish(s,"loose");
   }
  }else if(f.remaining<=.001){
   const delta=Math.abs(b.y-center);
   finish(s,Math.abs(delta-post)<.10?"post":delta<post?"goal":"wide");
  }
 }
 return {width,height,center,post,limit,step,create,start,movement,pass,shoot,tick};
})();
if(typeof module!=="undefined"&&module.exports)module.exports=SFCAttackDrill;

"use strict";
let drillSession=null,drillLastFrame=0,drillAccumulator=0,drillSavedAt=0,drillLastHud="";
const drillKey="stukerrt-tre-mot-to-1",drillKeys=new Set(),drillOutcomes={goal:"Mål!",save:"Keeper redder",wide:"Utenfor",post:"Stolpetreff",tackle:"Taklet",block:"Skuddet blokkeres",intercept:"Pasningen brytes",loose:"Pasningen går fra mottakeren",time:"Tiden er ute"};
function trainingSelector(){
 return `<div class="club-segment" aria-label="Velg treningsøvelse">${clubButton("practice-penalties","Straffeduell",clubUI.drill!=="attack")}${clubButton("practice-attack","Tre mot to",clubUI.drill==="attack")}</div>`;
}
function prepareDrill(fresh=false){
 if(drillSession&&!fresh)return drillSession;
 const {opp,keepers}=trainingTeams(),rival=SFC.rivalSquad(opp,state.rivalRound??SFC.roundCount(state));
 const xi=SFC.lineup(state),teams={attack:[xi[8],xi[9],xi[10]],defence:[rival[2],rival[3]],keeper:keepers[1]};
 const room=[opp,...teams.attack,...teams.defence,teams.keeper].map(v=>typeof v==="number"?v:v.id).join("/");
 let old;
 try{old=JSON.parse(sessionStorage.getItem(drillKey))}catch{}
 if(!fresh&&old?.room===room&&old.game?.attack?.length===3&&old.game?.defence?.length===2&&Array.isArray(old.results)&&old.results.length<=5){
  drillSession=old;
 }else{
  const seed=SFC.hash(room+"/"+Date.now()+"/"+(++trainingSequence));
  drillSession={room,opp,seed,teams,results:[],best:old?.best||0,target:0,game:SFCAttackDrill.create(teams,seed)};
 }
 drillLastFrame=0;drillAccumulator=0;drillLastHud="";return drillSession;
}
function saveDrill(){if(drillSession)try{sessionStorage.setItem(drillKey,JSON.stringify(drillSession))}catch{}}
function drillPassOptions(s){return [0,1,2].filter(i=>i!==s.owner)}
function drillHud(d){
 const s=d.game,p=s.attack[s.owner],ended=s.phase==="done",last=d.results.length===5&&ended;
 const choices=drillPassOptions(s);
 const score=d.results.filter(r=>r.reason==="goal").length;
 return `<div class="club-card-head"><h2>${last?"Fem angrep spilt":ended?esc(drillOutcomes[s.result]):s.phase==="ready"?"Angrep "+(d.results.length+1):esc(p.name)}</h2><strong>${last?score+" / 5":s.phase==="play"?"#"+p.num:""}</strong></div>
 ${s.phase==="ready"||ended?`<p>${ended?(last?score+" mål på fem angrep. Beste serie: "+d.best+" mål.":esc(p.name)+" · "+s.passes+" fullførte pasninger · "+Math.ceil(s.time)+" sek."):esc(d.teams.attack.map(p=>p.name).join(" · "))}</p><button class="club-primary" type="button" data-action="${s.phase==="ready"?"drill-start":last?"drill-new":"drill-next"}">${s.phase==="ready"?"Start angrep":last?"Spill ny serie":"Neste angrep"} →</button>`:
 `<div class="drill-passes">${choices.map((slot,i)=>`<button type="button" data-action="drill-pass-${slot}" ${s.flight?"disabled":""}><kbd>${i+1}</kbd> Spill #${s.attack[slot].num} · ${esc(s.attack[slot].name)}</button>`).join("")}</div><div class="drill-shots"><span>Sikt</span>${[-1,0,1].map((n,i)=>clubButton("drill-target-"+n,["Bakre","Midten","Fremre"][i],d.target===n)).join("")}</div><button class="club-primary" type="button" data-action="drill-shoot" ${s.flight?"disabled":""}>Skyt <kbd>F</kbd></button>`}
 <p class="drill-help">Klikk i gresset for å løpe, på en medspiller for å passe eller i målet for å skyte. På tastatur bruker du WASD eller piltastene, 1 og 2 for pasning og F for skudd.</p>`;
}
function drillContent(){
 const d=prepareDrill(),score=d.results.filter(r=>r.reason==="goal").length;
 return clubHeader("Stukerrt Stadion · Trening","Tre mot to",trainingSelector())+
 `<div class="duel-layout"><section class="duel-field"><div class="duel-score drill-score"><b>SFC · ${esc(clubCode(d.opp))}</b><strong>${score} / 5</strong><span>Angrep ${Math.min(5,d.game.attempt+1)}</span></div>
 <canvas id="drill-canvas" width="760" height="470" tabindex="0" aria-label="Tre angripere mot to forsvarere og keeper. Stukerrt angriper mot høyre."></canvas><div class="duel-caption"><span id="drill-clock"></span><b id="drill-live"></b></div></section>
 <section id="drill-controls" class="club-card duel-controls" aria-live="polite">${drillHud(d)}</section></div>`;
}
function drillAction(a){
 let d=prepareDrill(),s=d.game;
 if(a==="drill-new"){d=prepareDrill(true);s=d.game}
 else if(a==="drill-next"&&s.phase==="done"&&d.results.length<5){d.game=SFCAttackDrill.create(d.teams,d.seed,d.results.length);s=d.game}
 else if(a==="drill-start"){SFCAttackDrill.start(s);drillLastFrame=0}
 else if(a.startsWith("drill-pass-"))SFCAttackDrill.pass(s,Number(a.slice(11)));
 else if(a.startsWith("drill-target-"))d.target=Math.max(-1,Math.min(1,Number(a.slice(13))));
 else if(a==="drill-shoot")SFCAttackDrill.shoot(s,SFCAttackDrill.center+d.target*2.85);
 saveDrill();drillLastHud="";refreshClub(true);
 if(s.phase==="play")$("#drill-canvas")?.focus({preventScroll:true});
}
const drillField={x:22,y:16,w:704,h:433};
function drillPoint(x,y){return [drillField.x+x*drillField.w/56,drillField.y+y*drillField.h/50]}
function drillPerson(g,p,opponentId,away,keeper,active){
 const [x,y]=drillPoint(p.x,p.y),kit=kits[opponentId]||kits[4],base=keeper?"#4a91b2":away?kit[0]:"#bd3546",bright=keeper?"#a1cfdf":away?kit[1]:"#f7777c";
 if(active){g.strokeStyle="#f1f0a3";g.lineWidth=2;g.beginPath();g.ellipse(x,y+1,13,5.4,0,0,2*Math.PI);g.stroke()}
 ellipse(g,x+1,y+1,7,2.4,"#18312788");g.save();g.translate(x,y);
 const walk=Math.sin((p.x+p.y)*2.1)*Math.min(2,Math.hypot(p.vx,p.vy)*.45);
 strokePath(g,[[-2,-8],[-2-walk,0]],"#1b2829",3.3);strokePath(g,[[2,-8],[2+walk,0]],"#1b2829",3.3);
 const look=playerLook(p.id,p.appearance);strokePath(g,[[-4,-13],[-6,-8]],look.shades[0],2.2);strokePath(g,[[4,-13],[6,-8]],look.shades[0],2.2);
 paintShirt(g,p.num,look,base,bright,away,keeper,away?-1:1,false);g.restore();
 if(!away){const label=p.name.length>15?p.name.slice(0,14)+"…":p.name;g.font="bold 11px Arial";g.textAlign="center";const w=g.measureText(label).width+8,tx=clamp(x,w/2+2,758-w/2);g.fillStyle=active?"#293626ed":"#172b2ac9";g.fillRect(tx-w/2,y+5,w,14);g.fillStyle=active?"#f7f5b5":"#e7e8d7";g.fillText(label,tx,y+16)}
}
function drillLandscape(g){
 g.fillStyle="#233b32";g.fillRect(0,0,760,470);const {x,y,w,h}=drillField;
 for(let i=0;i<8;i++){g.fillStyle=i%2?"#44744d":"#497b50";g.fillRect(x+i*w/8,y,w/8,h)}
 const line=(pts,close=false)=>strokePath(g,pts.map(([px,py])=>drillPoint(px,py)),"#d1dec0bb",1.5,close);
 line([[0,0],[56,0],[56,50],[0,50]],true);line([[56,4.84],[39.5,4.84],[39.5,45.16],[56,45.16]]);
 line([[56,15.84],[50.5,15.84],[50.5,34.16],[56,34.16]]);const spot=drillPoint(45,25);ellipse(g,...spot,2,1.5,"#e7edcc");
 const arc=[];for(let i=0;i<=30;i++){const a=2.22+i*1.84/30;arc.push([45+9.15*Math.cos(a),25+9.15*Math.sin(a)])}line(arc);
 const [gx,gy]=drillPoint(56,25-goalWidth/2),[,gb]=drillPoint(56,25+goalWidth/2);
 const depth=goalDepth*w/56,back=gx+depth;
 pathFill(g,[[gx,gy],[back,gy+1],[back,gb+3],[gx,gb+2]],"#152b2570");
 g.fillStyle="#bbd0c221";g.fillRect(gx,gy,depth,gb-gy);
 for(let j=1;j<5;j++)strokePath(g,[[gx+j*depth/5,gy],[gx+j*depth/5,gb]],"#cdd8cd76",.8);
 for(let j=1;j<10;j++)strokePath(g,[[gx,gy+j*(gb-gy)/10],[back,gy+j*(gb-gy)/10]],"#d2ddd28a",.8);
 goalTube(g,[[gx,gy],[back,gy],[back,gb],[gx,gb]],1.65,false);
 for(const yPost of [gy,gb]){ellipse(g,gx,yPost,3,3,"#253b34");ellipse(g,gx-.3,yPost-.4,2.2,2.2,"#fff9e2")}
}
function drawDrill(now){
 const d=drillSession,c=$("#drill-canvas");if(!d||!c)return;
 const s=d.game,dt=drillLastFrame?Math.min(.10,(now-drillLastFrame)/1000):0;drillLastFrame=now;
 if(s.phase==="play"){
  const dirX=Number(drillKeys.has("d")||drillKeys.has("arrowright"))-Number(drillKeys.has("a")||drillKeys.has("arrowleft"));
  const dirY=Number(drillKeys.has("s")||drillKeys.has("arrowdown"))-Number(drillKeys.has("w")||drillKeys.has("arrowup"));
  if(dirX||dirY){const p=s.attack[s.owner];SFCAttackDrill.movement(s,p.x+dirX*5,p.y+dirY*5)}
  drillAccumulator+=dt;
  while(drillAccumulator>=SFCAttackDrill.step){SFCAttackDrill.tick(s);drillAccumulator-=SFCAttackDrill.step}
  if(s.phase==="done"){
   d.results.push({reason:s.result,passes:s.passes,time:s.time});
   if(d.results.length===5)d.best=Math.max(d.best,d.results.filter(r=>r.reason==="goal").length);
   if(ui.sound&&audioCtx?.state==="running"&&["goal","save","post"].includes(s.result))soundBurst(s.result);
   saveDrill();refreshClub(true);return;
  }
  if(now-drillSavedAt>2000){saveDrill();drillSavedAt=now}
 }
 const sig=[s.phase,s.owner,s.flight?.mode,d.target,d.results.length].join("/");
 if(sig!==drillLastHud){setHTML($("#drill-controls"),drillHud(d));drillLastHud=sig}
 setText($("#drill-clock"),Math.max(0,Math.ceil(SFCAttackDrill.limit-s.time))+" sek");
 setText($("#drill-live"),s.result?drillOutcomes[s.result]:s.flight?.mode==="shot"?"Avslutning":s.phase==="ready"?"Tre mot to":s.attack[s.owner].name+" · "+s.passes+" pasninger");
 const g=c.getContext("2d");drillLandscape(g);
 if(s.aim&&s.phase==="play"&&!s.flight){const [x,y]=drillPoint(s.aim.x,s.aim.y);g.strokeStyle="#eced94a8";g.beginPath();g.ellipse(x,y,5,3.8,0,0,Math.PI*2);g.stroke()}
 if(s.trail.length>1&&!motionPreference?.matches)strokePath(g,s.trail.map(p=>drillPoint(p.x,p.y)),"#e1ead490",1.3);
 const figures=[...s.attack.map((p,i)=>[p,false,false,i===s.owner&&!s.flight]),...s.defence.map(p=>[p,true,false,false]),[s.keeper,true,true,false]];
 for(const [p,away,keeper,active] of figures.sort((a,b)=>a[0].y-b[0].y))drillPerson(g,p,d.opp,away,keeper,active);
 const [bx,by]=drillPoint(s.ball.x,s.ball.y);ellipse(g,bx+1,by+1,3.9,1.9,"#1d3828");ellipse(g,bx,by-1.6,3.45,3.45,"#faf2d8");ellipse(g,bx-.55,by-1.9,1.25,1.17,"#293631");
}
function bindDrill(){
 const active=()=>clubUI.page==="training"&&clubUI.drill==="attack"&&drillSession;
 const reset=()=>{drillKeys.clear();drillLastFrame=0;drillAccumulator=0;if(active())saveDrill()};
 window.addEventListener("blur",reset);document.addEventListener("visibilitychange",reset);window.addEventListener("pagehide",reset);
 document.addEventListener("pointerdown",e=>{
  if(!active()||e.target.id!=="drill-canvas"||drillSession.game.phase!=="play")return;
  const r=e.target.getBoundingClientRect(),px=(e.clientX-r.left)*760/r.width,py=(e.clientY-r.top)*470/r.height;
  const s=drillSession.game,x=(px-drillField.x)*56/drillField.w,y=(py-drillField.y)*50/drillField.h;
  if(x>=55&&Math.abs(y-25)<5){SFCAttackDrill.shoot(s,y);return}
  const match=drillPassOptions(s).find(i=>{const [cx,cy]=drillPoint(s.attack[i].x,s.attack[i].y);return Math.hypot(px-cx,py-(cy-7))<20});
  if(match!==undefined)SFCAttackDrill.pass(s,match);else SFCAttackDrill.movement(s,x,y);
 });
 document.addEventListener("keydown",e=>{
  if(!active()||e.ctrlKey||e.altKey||e.metaKey||["INPUT","SELECT","TEXTAREA"].includes(e.target?.tagName)||drillSession.game.phase!=="play")return;
  const key=e.key.toLowerCase(),s=drillSession.game;
  if(["a","s","d","w","arrowleft","arrowright","arrowup","arrowdown"].includes(key)){e.preventDefault();drillKeys.add(key);return}
  if(!e.repeat&&["1","2","f"].includes(key)){e.preventDefault();if(key==="f")drillAction("drill-shoot");else drillAction("drill-pass-"+drillPassOptions(s)[Number(key)-1])}
 });
 document.addEventListener("keyup",e=>{const k=e.key.toLowerCase();if(drillKeys.delete(k)&&active()&&!drillKeys.size)drillSession.game.aim=null});
}

"use strict";
// Large browser leagues keep two complete JSON saves in one durable
// transaction. Local storage carries a short cross-tab revision notice.
const SFCBrowserStore=(()=>{
 const prefix="sfc-db/",database="stukerrt-fc-matchday";
 let connection=null;
 function pointer(raw){
  if(typeof raw!=="string"||!raw.startsWith(prefix))return null;
  const m=/^sfc-db\/([a-z0-9-]+)\/(\d+)$/.exec(raw);
  if(!m)throw Error("Ugyldig lagringspeker.");
  return {bucket:m[1],revision:Number(m[2])};
 }
 function open(){
  if(connection)return connection;
  connection=new Promise((resolve,reject)=>{
   let req;
   try{req=indexedDB.open(database,1)}catch(e){reject(e);return}
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains("saves"))req.result.createObjectStore("saves")};
   req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error("Et annet vindu holder lagringen åpen."));
   req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>{db.close();connection=null};resolve(db)};
  }).catch(e=>{connection=null;throw e});
  return connection;
 }
 async function read(ref){
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("saves","readonly"),store=tx.objectStore("saves"),current=store.get(ref.bucket),previous=store.get(ref.bucket+"/previous");
   tx.oncomplete=()=>resolve({current:current.result,previous:previous.result});
   tx.onerror=tx.onabort=()=>reject(tx.error||Error("Kunne ikke lese ligalagringen."));
  });
 }
 async function revision(ref){
  const db=await open();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("saves","readonly"),store=tx.objectStore("saves"),small=store.get(ref.bucket+"/revision");
   let value=0;
   small.onsuccess=()=>{
    if(Number.isSafeInteger(small.result)){value=small.result;return}
    // Older databases stored the revision only on the complete save.
    const old=store.get(ref.bucket);old.onsuccess=()=>{value=old.result?.revision||0};
   };
   tx.oncomplete=()=>resolve(value);tx.onerror=tx.onabort=()=>reject(tx.error||Error("Kunne ikke lese lagringsversjonen."));
  });
 }
 async function commit(ref,raw,backup,rotate){
  const db=await open(),bucket=ref?.bucket||crypto.randomUUID(),expected=ref?.revision||0;
  return new Promise((resolve,reject)=>{
   const tx=db.transaction("saves","readwrite"),store=tx.objectStore("saves"),req=store.get(bucket);
   let conflict=false;
   req.onsuccess=()=>{
    const old=req.result;
    if((old?.revision||0)!==expected){conflict=true;tx.abort();return}
    if(backup!==null)store.put({raw:backup},bucket+"/previous");
    else if(rotate&&old)store.put({raw:old.raw},bucket+"/previous");
    store.put({revision:expected+1,raw},bucket);
    store.put(expected+1,bucket+"/revision");
   };
   tx.oncomplete=()=>resolve(prefix+bucket+"/"+(expected+1));
   tx.onerror=tx.onabort=()=>reject(Error(conflict?"Lagringen er endret i et annet vindu.":"Kunne ikke skrive ligalagringen."));
  });
 }
 return {pointer,read,revision,commit};
})();

// All match sounds are made locally. The master stays silent until the operator enables it.
let audioCtx=null,soundBus=null,crowdBed=null,lastCue="",lastClock=null,lastPeriod="";
const noiseBuffers=new WeakMap();
function noise(ctx,duration){
 let buffers=noiseBuffers.get(ctx);if(!buffers){buffers=new Map();noiseBuffers.set(ctx,buffers)}
 let buffer=buffers.get(duration);
 if(!buffer){
 buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*duration),ctx.sampleRate);const data=buffer.getChannelData(0);
 let previous=0;
 for(let i=0;i<data.length;i++){previous=.72*previous+.28*(Math.random()*2-1);data[i]=previous}
 buffers.set(duration,buffer);
 }
 const source=ctx.createBufferSource();source.buffer=buffer;return source;
}
function setUpAudio(context=null){
 if(audioCtx)return;
 audioCtx=context||new (window.AudioContext||window.webkitAudioContext)();soundBus=audioCtx.createGain();
 soundBus.gain.value=.45;soundBus.connect(audioCtx.destination);
 const bed=noise(audioCtx,2.4),color=audioCtx.createBiquadFilter();color.type="bandpass";color.frequency.value=620;color.Q.value=.65;
 crowdBed=audioCtx.createGain();crowdBed.gain.value=.017;bed.loop=true;
 bed.connect(color).connect(crowdBed).connect(soundBus);bed.start();
}
async function setAudio(enabled){
 try{
  if(enabled){setUpAudio();if(audioCtx.state!=="running")await audioCtx.resume()}
  else if(audioCtx&&audioCtx.state==="running")await audioCtx.suspend();
  ui.sound=!!enabled;
 }catch{ui.sound=false;if(!outputOnly)note("Nettleseren kunne ikke starte kamplyden.")}
}
async function toggleSound(){
 const requested=!ui.sound;
 await setAudio(requested);
 if(remote)await direct("sound",{enabled:ui.sound});else refreshControls();
}
const pitchSounds={
 kick:{length:.073,cutoff:450,gain:.43},
 shot:{length:.105,cutoff:620,gain:.50},
 save:{length:.105,cutoff:710,gain:.43},
 net:{length:.135,filter:"bandpass",cutoff:2150,gain:.30},
 goal:{length:1.65,filter:"bandpass",cutoff:1000,gain:.32,attack:.24},
 whistle:{length:.20,wave:"sine",pitch:[1490,1770],filter:"bandpass",cutoff:1760,q:1.8,gain:.075},
 post:{length:.28,wave:"triangle",pitch:[692,661],cutoff:1890,gain:.14}
};
function soundBurst(kind,delay=0,pan=0){
 const cue=pitchSounds[kind];if(!cue||!audioCtx)return;
 const ctx=audioCtx,now=ctx.currentTime+delay,end=now+cue.length;
 const source=cue.wave?ctx.createOscillator():noise(ctx,cue.length),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
 if(cue.wave){source.type=cue.wave;source.frequency.setValueAtTime(cue.pitch[0],now);source.frequency.exponentialRampToValueAtTime(cue.pitch[1],now+cue.length*.54)}
 filter.type=cue.filter||"lowpass";filter.frequency.value=cue.cutoff;filter.Q.value=cue.q||.65;
 gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(cue.gain,now+(cue.attack||.008));
 gain.gain.exponentialRampToValueAtTime(.0001,end);source.connect(filter).connect(gain);
 const position=Math.abs(pan)>.02&&typeof ctx.createStereoPanner==="function"?ctx.createStereoPanner():null;
 if(position){position.pan.value=clamp(pan,-.72,.72);gain.connect(position).connect(soundBus)}else gain.connect(soundBus);
 source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();position?.disconnect()};source.start(now);source.stop(end+.01);
}
function phaseAudio(archive=false){
 if(!audioCtx||audioCtx.state!=="running"||!ui.sound)return;
 const period=state.phase,key=state.id+"/"+period;
 if(lastPeriod===key)return;const was=lastPeriod;lastPeriod=key;
 if(was&&["pause","slutt"].includes(period)){
  soundBurst("whistle");if(period==="slutt"){soundBurst("whistle",.28);soundBurst("whistle",.60)}
 }
 if(period==="slutt"||period==="førkamp"||period==="pause"){crowdBed._target=.004;crowdBed.gain.setTargetAtTime(.004,audioCtx.currentTime,.25)}
}
function soundEvent(f,seconds,archive){
 if(!ui.sound||audioCtx?.state!=="running")return;
 phaseAudio(archive);
 if(state.paused||state.phase!=="spill")return;
 const key="kamp-"+state.id+"/"+f.index;
 const shoot=f.mode==="shot",handRelease=f.play==="keeperRoll"||f.play==="keeperThrow";
 const kick=f.mode==="pass"&&!handRelease||shoot||(!f.edition&&["pasning","innlegg","mål","redning","brudd"].includes(f.type));
 const threshold=f.start+(f.end-f.start)*(f.release??.15);
 const next=kick&&seconds>=threshold?key+"/kick":f.type==="feiring"?key+"/goal":f.restart&&["avspark","frispark","offside","straffe"].includes(f.type)?key+"/whistle":
  f.aftermath&&seconds-f.aftermath.at<.2?key+"/"+f.aftermath.finish:null;
 const timeJump=lastClock!=null&&(seconds<lastClock-.04||seconds-lastClock>1);
 if(next&&next!==lastCue){
  const cueAt=next.endsWith("/kick")?threshold:next.endsWith("/whistle")||f.type==="feiring"?f.start:f.aftermath?.at??f.start;
  const age=Math.max(0,seconds-cueAt);
  if(!timeJump&&age<=.20){
   const location=clamp(((f.from?.[0]??50)-50)/50,-1,1)*.52;
   if(next.endsWith("/kick"))soundBurst(shoot?"shot":"kick",0,location);
   else if(next.endsWith("/whistle"))soundBurst("whistle");
   else if(next.endsWith("/goal")){
    if(f.type==="feiring"&&f.naturalTouch&&f.chance){
     if(age<=.16)soundBurst("net",Math.max(0,.14-age),location);
     soundBurst("goal",Math.max(0,.19-age),location*.54);
    }
    else soundBurst("goal",0,location*.54);
   }
   else if(next.endsWith("/post")||next.endsWith("/save"))soundBurst(f.aftermath.finish,0,location);
  }
  lastCue=next;
 }
 const third=Math.abs(f.to[0]-50)/50,target=f.type==="feiring"?.11:shoot?.068:.014+third*.018;
 if(target!==crowdBed._target){crowdBed._target=target;crowdBed.gain.setTargetAtTime(target,audioCtx.currentTime,.36)}
 lastClock=seconds;
}


const $=s=>s[0]==="#"&&!s.includes(" ")?document.getElementById(s.slice(1)):document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const params=new URLSearchParams(location.search);
const embedded=typeof window.SFC_EMBEDDED==="boolean"&&window.SFC_EMBEDDED;
const remote=document.querySelector('meta[name="sfc-local-host"]')?.content==="local"&&!embedded;
const outputOnly=!embedded&&(document.querySelector('meta[name="sfc-output"]')?.content==="program"||location.pathname==="/obs"||params.has("overlay"));
let state,initialPacket,startupNote="",browserWriteBlocked=false,validBrowserSave=false,nextBrowserBackup=0,storageProblem=false,observedPrimary=null;
let startupArchive=false,archiveRef=null,protectArchiveBackup=false;
function readPreview(){
 const key=SFC.roomKey,primary=localStorage.getItem(key);
 observedPrimary=primary;
 if(primary?.startsWith("sfc-db/")){startupArchive=true;return SFC.newCampaign()}
 if(primary){
  try{const game=SFC.decodeState(primary);validBrowserSave=true;return game}
  catch(error){
   if(error.code==="SFC_FUTURE_VERSION"){browserWriteBlocked=true;startupNote=error.message;return SFC.newRehearsal()}
   try{localStorage.setItem(key+".damaged",primary)}
   catch{browserWriteBlocked=true}
   startupNote="Kunne ikke åpne ligalagringen. Prøvesendingen starter på nytt.";
  }
 }
 const fallback=localStorage.getItem(key+".previous");
 if(fallback){try{const game=SFC.decodeState(fallback);startupNote="Ligaen er gjenopprettet fra forrige lagring.";return game}catch{}}
 return SFC.newRehearsal();
}
try{
 if(remote)initialPacket=JSON.parse(document.getElementById("sfc-initial").textContent);
 state=remote?(initialPacket?.state||SFC.newCampaign()):readPreview();
}catch{state=remote?SFC.newCampaign():SFC.newRehearsal()}
let savePending=false,saveTicket=null,browserQueue=Promise.resolve();
function withBrowserLock(work){
 if(typeof navigator!=="undefined"&&navigator.locks)return navigator.locks.request(SFC.roomKey,work);
 const result=browserQueue.then(work);browserQueue=result.catch(()=>{});return result;
}
async function readOtherTab(force=false){
 const raw=localStorage.getItem(SFC.roomKey);
 if(!raw)return false;
 if(!force&&raw===observedPrimary){
  // The database commit can succeed even when a tab closes before it
  // publishes its local-storage notice. Consult the small revision record.
  if(!archiveRef||await SFCBrowserStore.revision(archiveRef)===archiveRef.revision)return false;
 }
 const ref=SFCBrowserStore.pointer(raw);let game;
 if(ref){
  const {current,previous}=await SFCBrowserStore.read(ref);
  try{game=SFC.decodeState(current?.raw);protectArchiveBackup=false}
  catch(error){
   if(error.code==="SFC_FUTURE_VERSION"||!previous?.raw)throw error;
   game=SFC.decodeState(previous.raw);protectArchiveBackup=true;startupNote="Ligaen er gjenopprettet fra forrige lagring.";
  }
  archiveRef={...ref,revision:current?.revision||0};
 }else{game=SFC.decodeState(raw);archiveRef=null;protectArchiveBackup=false}
 state=game;observedPrimary=raw;validBrowserSave=true;savePending=false;
 return true;
}
async function writeBrowserSave(raw,backup=null){
 const key=SFC.roomKey,now=Date.now(),rotate=validBrowserSave&&now>=nextBrowserBackup&&!protectArchiveBackup;
 let large=!!archiveRef||raw.length>=1100000&&typeof indexedDB!=="undefined";
 if(!large){
  try{
   const previous=backup??(rotate?localStorage.getItem(key):null);
   if(previous)localStorage.setItem(key+".previous",previous);
   localStorage.setItem(key,raw);observedPrimary=raw;
  }catch(error){if(typeof indexedDB==="undefined")throw error;large=true}
 }
 if(large){
  const prior=backup??(!archiveRef&&validBrowserSave?observedPrimary:null);
  const ref=await SFCBrowserStore.commit(archiveRef,raw,prior,rotate);
  const committed=SFCBrowserStore.pointer(ref);
  if(archiveRef?.bucket===committed.bucket)archiveRef=committed;
  localStorage.setItem(key,ref);archiveRef=committed;observedPrimary=ref;
 }
 validBrowserSave=true;storageProblem=false;protectArchiveBackup=false;
 if(rotate||backup!==null)nextBrowserBackup=now+30000;
}
function saveFailure(){
 if(!storageProblem&&document.getElementById("feedback"))note("Nettleseren kunne ikke lagre ligaen. Bruk Last ned ligalagring i senderegien.");
 storageProblem=true;savePending=true;
}
async function flushBrowser(){
 if(!savePending||browserWriteBlocked)return;
 savePending=false;
 try{await writeBrowserSave(SFC.encodeState(state))}
 catch{saveFailure()}
}
function persistState(){
 saveTicket=null;
 if(!savePending||browserWriteBlocked||startupArchive)return;
 return withBrowserLock(async()=>{
  if(!savePending)return;
  if(await readOtherTab()){refreshControls();drawNow();return}
  await flushBrowser();
 }).catch(saveFailure);
}
function save(){
 if(remote||browserWriteBlocked)return;
 savePending=true;
 if(saveTicket!==null)return;
 // Keep synchronous storage and serialization out of the pass-reception frame.
 saveTicket=typeof requestIdleCallback==="function"?requestIdleCallback(persistState,{timeout:800}):setTimeout(persistState,0);
}
const motionPreference=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
const ui={mode:"tv",compact:false,tab:"chat",focus:false,selected:null,sound:false,notes:[],ticks:0,airKey:"",scoreKey:"",uiKey:"",pausedBoard:false};
const glyphs={screen:"M3 4h18v13H3z M9 21h6 M12 17v4",expand:"M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6",chat:"M4 4h16v12h-9l-5 4v-4H4z",play:"M7 4l12 8-12 8z",pause:"M7 5v14 M17 5v14",volume:"M4 9h4l5-4v14l-5-4H4z M16 8c3 2 3 6 0 8 M19 5c5 4 5 10 0 14",mute:"M4 9h4l5-4v14l-5-4H4z M16 9l5 6 M21 9l-5 6",settings:"M3 6h7 M14 6h7 M3 17h3 M10 17h11 M10 3v6h4V3z M6 14v6h4v-6z",rewind:"M4 12a8 8 0 1 1 2 5 M4 5v7h7",ball:"M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0 M12 7l5 4-2 5H9l-2-5z",tv:"M3 5h18v14H3z M2 22h20",pitch:"M3 4h18v16H3z M12 4v16 M3 9h3v6H3 M21 9h-3v6h3",card:"M5 3h14v14l-7 5-7-5z M9 9h6 M9 12h6",cup:"M8 3h8v7c0 6-8 6-8 0z M8 5H4v3c0 2 2 4 5 4 M16 5h4v3c0 2-1 4-5 4 M12 15v5 M8 21h8",arrow:"M3 12h15 M13 7l5 5-5 5"};
const icon=(n)=>`<svg aria-hidden="true" class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[n]||glyphs.screen}"/></svg>`;
const action=(a,text,c="")=>`<button type="button" class="action ${c}" data-action="${a}">${text}</button>`;
const canonical=id=>String(id).trim().toLowerCase().replace(/^@/,"").slice(0,25);
const fieldSecondsPerMinute=()=>SFC.matchday.secondsPerMinute(state);
const minuteTime=secs=>{const virtual=Math.min(5400,Math.floor(secs*60/fieldSecondsPerMinute()));return `${String(Math.floor(virtual/60)).padStart(2,"0")}:${String(virtual%60).padStart(2,"0")}`};
const timeOf=stamp=>new Date(stamp).toLocaleTimeString("nb-NO",{hour:"2-digit",minute:"2-digit"});
const studioName=()=>$("#chatter")?.value.trim().slice(0,25)||"Kapteinen";
function opponent(archive){return state.phase==="førkamp"?SFC.nextOpponent(state.opp):state.opp}
function shortCode(home,archive=false){return home?"SFC":SFC.clubs[opponent(archive)][1]}
function teamName(home,archive=false){return home?"Stukerrt FC":SFC.clubs[opponent(archive)][0]}
function actor(id,archive=false,half=null){return id<11?homePlayersAt(archive,half)[id]:awayPlayers(archive)[id-11]}
function shield(home=true){return `<span class="shield ${home?"":"away"}" aria-hidden="true">${home?"SF":"B"}</span>`}
function seasonClockLabel(){const n=SFC.roundCount(state)-(state.phase==="slutt"?1:0),i=Math.max(0,n);return "S"+(1+Math.floor(i/11))+" · R"+(1+i%11)}
function tableMarkup(page=0){
 const rows=SFC.currentTable(state),offset=page*4;
 return `<div class="air-table"><div class="air-heading"><b>Sesong ${SFC.seasonBook(state).number} · Tabell</b><span>${offset+1}–${Math.min(offset+4,rows.length)} / ${rows.length}</span></div><div class="air-table-head"><span>PL.</span><span>LAG</span><span>K</span><span>POENG</span></div>${rows.slice(offset,offset+4).map((r,i)=>`<div class="air-table-row ${r.id===0?"is-home":""}"><span>${offset+i+1}</span><b>${esc(r.name)}</b><span>${r.k}</span><strong>${r.p}</strong></div>`).join("")}</div>`;
}
function shell(){document.body.classList.toggle("output",outputOnly);document.body.classList.toggle("embedded",embedded);
 document.getElementById("app").innerHTML=`
 <header class="studio-top"><div class="identity">${shield()}<span>STUKERRT FC<small>TV-STUDIO</small></span></div><div class="head-actions"><span class="studio-status" id="link-state">Lokal prøvesending</span>${action("desk",icon("settings")+"<span>Kontrollpult</span>","neutral")}</div></header>
 <main id="console">${clubNav()}<div id="broadcast-desk"><div class="session-bar"><div><span class="section-code">SFC TV</span><h1>Kampsending</h1></div><div class="controlset"><div class="segments" aria-label="Kameravalg">${action("cam-tv",icon("tv")+" TV-kamera")}${action("cam-tactics",icon("pitch")+" Taktikk")}</div>${action("wide",icon("expand")+'<span>Stor bane</span>',"neutral")}</div></div>
 <div class="size-tools"><label for="air-size">Kampvindu</label><select id="air-size"><option value="360">360 × 270</option><option value="480">480 × 360</option><option value="640" selected>640 × 480</option></select><button type="button" class="action neutral" data-action="context" aria-controls="monitor" aria-pressed="false">Vis plassering i 1080p</button></div><div id="monitor"><section class="program" id="program" aria-label="Grafikk som vises i OBS"><div class="tv-shell"> 

 <div class="stadium" id="stadium"><canvas id="match-canvas" width="1440" height="780" aria-label="Fotballkamp med 22 spillere. Handlingen beskrives i kommentatorfeltet."></canvas><div class="scorebug"><div class="bug-main"><span class="bug-team home">SFC</span><b id="score">0 – 3</b><span class="bug-team visitor" id="away-code"></span></div><div class="bug-foot"><span id="tv-clock">00:00</span><b id="tv-period">1. OMG</b><small id="bug-round"></small></div></div>
 <div class="watermark"><span>SFC</span> TV</div><div class="tactic-key"><span><i></i> Ballfører</span><span><b>→</b> Mottaker</span></div><div id="broadcast-pop"></div><div id="break-overlay"></div></div>
 <div class="lower-third"><div class="voice"><i></i><span id="voice-mode">KAMPKOMMENTAR</span></div><div class="call"><b id="call-title"></b><span id="call-detail"></span></div><div id="performer" class="performer"><b id="performer-num" class="num-tile" hidden></b><span><span id="performer-name"></span><small id="performer-role"></small></span></div><div id="goal-overlay"></div></div></div><div id="alternate"></div></section></div>
 <div class="transport"><div class="transport-left"><span class="onlamp"></span><b id="transport-mode">Kampkamera</b><span class="transport-detail" id="transport-detail">Stukerrt Stadion</span></div><div class="transport-buttons"><button type="button" class="action neutral" id="next-demo" data-action="admin-next" hidden>Spill ny demokamp</button>${action("audio",icon("mute"),"iconbtn")}</div></div>
 ${analysisShell()}<section id="desk" class="desk"><div class="desk-tabs">${action("tab-chat",icon("chat")+" Prøv Twitch-chatten")}${action("tab-admin",icon("settings")+" Senderegi")}</div>
 <div id="chat-panel"><div class="chat-layout"><div><label for="chatter">Seernavn i demoen</label><input id="chatter" maxlength="25" value="Kapteinen" autocomplete="off"></div><form id="chat-form"><label for="message">Twitch-melding</label><div class="input-line"><input id="message" maxlength="400" value="!signer" autocomplete="off"><button type="submit" class="action red-button">Send</button></div></form></div><div class="chat-keys">${["!signer","!kort","!følg","!form","!sistesjanse","!sistemål","!toppscorer","!tabell","!nivå"].map(x=>action("chat-"+x,x,"chip")).join("")}${action("demo-level","Prøv nivåøkning","chip gain")}${action("demo-half","Prøv pausebytte","chip gain")}</div><div id="vote-test" hidden><label for="off-player">Hvem skal ut?</label> <select id="off-player"></select> ${action("vote-selected","Stem på byttet","chip")} ${action("end-half","Avslutt pause","chip")}</div><div id="chat-log" role="log" aria-live="polite"></div><details id="card-album"><summary>Se de fire kortfargene</summary><p>Tre ferdighetspoeng trekkes ved hvert nivå. Posisjonen og spillerens egne styrker påvirker trekningen. Fargen følger totalratingen.</p><div id="sample-cards"></div></details></div>
 <div id="admin-panel" hidden><div class="admin-grid"><section><h3>Kampregi</h3><div class="admin-actions">${action("admin-pause","Stans / fortsett")}${action("admin-step","Neste hendelse")}${action("admin-finish","Spill til slutt")}</div></section><section><h3>Grafikk i OBS</h3><div class="admin-actions">${["Auto","Kamp","Kompakt","Tabell"].map(x=>action("layout-"+x,x)).join("")}${action("admin-dismiss","Rydd innslag")}</div></section><section><h3>Avspark <b id="next-kick"></b></h3><div class="admin-actions">${action("admin-delay","Utsett 5 min")}${action("admin-next","Neste demokamp")}</div></section><section><h3>Dødball</h3><select id="corner">${SFC.corners.map(c=>`<option>${c}</option>`).join("")}</select></section></div><details id="rival-book"><summary>Spillere i ligaen</summary><label>Klubb <select id="rival-club">${SFC.clubs.slice(1).map(([name],i)=>`<option value="${i+1}">${esc(name)}</option>`).join("")}</select></label><div id="rival-roster"></div></details><section class="roster-admin"><h3>Troppen <span id="squad-size"></span></h3><div id="bench-tools" hidden><label for="bench-search">Søk på benken</label><input id="bench-search" type="search" placeholder="Navn eller draktnummer" autocomplete="off"></div><div id="bench-list" aria-live="polite"></div><nav id="bench-pages" aria-label="Benkplasser" hidden>${action("bench-prev","Forrige","chip")}<span id="bench-range"></span>${action("bench-next","Neste","chip")}</nav>${action("reset-ask","Nullstill troppen","chip")}<div id="reset-confirm" hidden><p>Alle plasser i elleveren og på benken åpnes for ny signering. Spillerne beholder kort, XP og nivå. En pågående kamp fullføres med laget som startet.</p>${action("reset-confirm","Nullstill troppen nå","red-button")}${action("reset-cancel","Avbryt","neutral")}</div></section><section class="save-controls"><label for="interval-mode">Mellom kampene</label> <select id="interval-mode"><option value="magazine">Resultater og liganytt</option><option value="clock">Kun nedtelling</option></select></section><section class="save-controls"><h3>Ligalagring</h3>${action("save-league","Last ned ligalagring","chip")}${remote?"":action("load-league","Åpne ligalagring","chip")+'<input type="file" id="league-file" accept=".json,application/json" hidden><div id="restore-confirm" hidden><p id="restore-summary"></p>'+action("restore-league","Bruk denne lagringen","chip")+action("restore-cancel","Avbryt","chip")+'</div>'}</section><div class="source-row"><p class="host-note" id="source-note"></p>${remote?action("copy-source","Kopier OBS-adresse","chip"):""}</div></div></section>
 </div><section id="club-room" hidden></section><div id="feedback" role="status"></div></main>`;
}
function setText(el,txt){if(el&&el.textContent!==txt)el.textContent=txt}
function setHTML(el,txt){if(el&&el._markup!==txt){el.innerHTML=txt;el._markup=txt}}
function note(text){const n=$("#feedback");if(!n||!text)return;n.textContent=text;n.classList.add("shown");clearTimeout(note.timer);note.timer=setTimeout(()=>n.classList.remove("shown"),3300)}
function currentLayout(){
 const forced=params.get("overlay");
 const plan=forced==="Kampvisning"?"Kamp":["Kamp","Kompakt","Tabell","Auto"].includes(forced)?forced:state.overlay||"Kamp";
 if(plan!=="Auto")return plan;
 if(state.phase==="førkamp")return "Kompakt";
 if(state.phase==="slutt")return Date.now()<(state.completedAt||state.stamp)+12000?"Kamp":"Kompakt";
 return "Kamp";
}

function renderRivals(){
 const book=$("#rival-book");if(!book.open)return;const club=Number($("#rival-club").value),round=SFC.roundCount(state),key=club+"/"+round;
 if(book.dataset.squad===key)return;book.dataset.squad=key;
 const roster=SFC.rivalSquad(club,round);$("#rival-roster").innerHTML=roster.map(p=>`<details><summary>#${p.num} · ${esc(p.name)} · ${esc(p.role)} · ${SFC.rating(p)} OVR</summary><div>${SFC.keys(p.role).map(k=>esc(k)+" "+p.attrs[k]).join(" · ")}</div><small>Startet på ${p.baseRating} OVR · ${p.trainingPoints} treningspoeng</small></details>`).join("");
}
function refreshMinuteControls(){
 if(outputOnly)return;
 refreshClub();refreshAnalysis();
 $("#corner").disabled=state.phase==="slutt"||state.minute>=(SFC.fixturePlan(state).find(c=>c[3]==="corner")?.[0]??90)-3;
}
let benchPage=0;
const pageCapacity=12;
function refreshBench(){
 const bench=state.benchCards||(state.bench||[]).map(id=>SFC.player(state,id)).filter(Boolean);
 const query=$("#bench-search").value.trim().toLocaleLowerCase("nb-NO");
 const number=query.replace(/^#/,"");
 const matches=query?bench.filter(p=>p.name.toLocaleLowerCase("nb-NO").includes(query)||String(p.num)===number):bench;
 const last=Math.max(0,Math.ceil(matches.length/pageCapacity)-1);
 benchPage=clamp(benchPage,0,last);
 const first=benchPage*pageCapacity,shown=matches.slice(first,first+pageCapacity);
 $("#bench-tools").hidden=bench.length<=pageCapacity&&!query;
 $("#bench-pages").hidden=!bench.length||(last===0&&!query);
 $('[data-action="bench-prev"]').disabled=benchPage===0;
 $('[data-action="bench-next"]').disabled=benchPage>=last;
 setText($("#bench-range"),matches.length?(first+1)+"–"+(first+shown.length)+" av "+matches.length:"0 treff");
 setText($("#bench-list"),shown.length?shown.map(p=>"#"+p.num+" "+p.name).join(" · "):query?"Ingen spillere passer søket.":"Benken er ledig.");
}
function refreshControls(){
 warmNextGround();
 document.body.classList.toggle("away-ground",!!terraceClub());setText($("#transport-detail"),SFC.groundInfo(state).name);
 $("#next-demo").hidden=outputOnly||!!ui.liveRoom||state.phase!=="slutt";
 if(outputOnly){document.body.dataset.camera=ui.mode;return}
 refreshMinuteControls();renderRivals();$("#interval-mode").value=state.interval||"magazine";
 const squadSize=state.squad?.length??state.squadSize??0;
 setText($("#squad-size"),Math.min(11,squadSize)+"/11 startplasser · "+Math.max(0,squadSize-11)+" på benken");
 refreshBench();
 $("#vote-test").hidden=state.phase!=="pause"||!!ui.liveRoom;const select=$("#off-player");const choices=SFC.lineup(state).map(p=>'<option value="'+p.num+'">#'+p.num+' '+esc(p.name)+'</option>').join("");
 if(select.dataset.list!==choices){select.dataset.list=choices;select.innerHTML=choices;select.selectedIndex=9}
 const layout=currentLayout();document.body.dataset.layout=layout;document.body.dataset.camera=ui.mode;document.body.classList.toggle("wide",ui.focus);
 for(const b of document.querySelectorAll("[data-action]")){
  const a=b.dataset.action,active=(a==="cam-"+ui.mode)||(a==="tab-"+ui.tab)||(a==="layout-"+state.overlay)||(a==="wide"&&ui.focus);
  if(a.startsWith("cam-")||a.startsWith("tab-")||a==="wide"||a.startsWith("layout-"))b.setAttribute("aria-pressed",String(active));
 }
 $("#monitor").classList.toggle("large-preview",ui.focus);$("#chat-panel").hidden=ui.tab!=="chat";$("#admin-panel").hidden=ui.tab!=="admin";$("#corner").value=state.corner;
 setText($("#next-kick"),timeOf(state.next));setText($("#transport-mode"),ui.mode==="tactics"?"Taktikkamera":"Kampkamera");
 const au=$('[data-action="audio"]');setHTML(au,icon(ui.sound?"volume":"mute"));au.setAttribute("aria-label",ui.sound?"Slå av kamplyd":"Slå på kamplyd");au.setAttribute("aria-pressed",String(ui.sound));au.title=ui.sound?"Slå av kamplyd":"Slå på kamplyd";
 const wide=$('[data-action="wide"]');wide.setAttribute("aria-label",ui.focus?"Lukk stor bane":"Stor bane");if(wide.querySelector("span"))wide.querySelector("span").textContent=ui.focus?"Lukk stor bane":"Stor bane";
 setText($("#source-note"),remote?sourceAddress():"Prøvesending med simulert Twitch-chat. Studioverktøyene ligger utenfor OBS-bildet.");
}
function timerText(ms){const n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
const halftimeReports=new WeakMap();
function halftimeLine(){
 if(state.matchEdition!==2)return "Stem i Twitch-chatten";
 const frames=model();
 if(halftimeReports.has(frames))return halftimeReports.get(frames);
 const report=SFC.currentReport(state,frames),[home,away]=report.totals;
 const shots="Skudd "+home.shots+"–"+away.shots;
 const goals=n=>n.toLocaleString("nb-NO",{maximumFractionDigits:1,minimumFractionDigits:1});
 const line=shots+" · xG "+goals(home.xg)+"–"+goals(away.xg);
 halftimeReports.set(frames,line);return line;
}
function intermission(el){
 if(state.phase==="førkamp"){
  const key="kickoff/"+state.next+"/"+state.opp;
  if(el.dataset.stage!==key){
   el.dataset.stage=key;
   el.innerHTML='<div class="break-card"><small>NESTE KAMP</small><b>SFC – '+esc(shortCode(false))+'</b><span>Avspark om <time class="break-timer"></time></span></div>';
  }
  setText(el.querySelector(".break-timer"),timerText(state.next-Date.now()));return;
 }
 if(state.phase==="slutt"){
  const key="fulltime/"+state.id;if(el.dataset.stage===key)return;el.dataset.stage=key;
  const r=state.lastReport,star=state.finalStar||r?.players.find(p=>p.id===r.star);
  el.innerHTML=`<aside class="fulltime-note"><small>SLUTTSIGNAL · R${state.id}</small><b>${esc(SFC.scoreLine(state))}</b>${star?`<span>Kampens spiller · <strong>${esc(star.name)}</strong></span>`:""}</aside>`;return;
 }
 const now=Date.now(),kind=state.paused?"stopped":"half";
 const remaining=kind==="half"?timerText(state.poll-now):timerText(state.next-now);
 const votes=Object.values(state.votes||{}),counts=SFC.tactics.map(t=>votes.filter(v=>v===t).length);
 const subCounts=SFC.subCounts(state),reserve=state.benchCards?.[0]||SFC.reserve(state),stadium=$("#stadium");
 const choosing=Boolean(reserve&&state.teamResetFixture!==state.id),roomForAll=stadium.clientHeight>=stadium.clientWidth*.59;
 const pageSize=roomForAll?11:6,page=choosing&&!roomForAll?Math.floor(Math.max(0,35000-(state.poll-now))/5000)%2:0;
 const sig=[kind,state.id,roomForAll,page,...subCounts,reserve?.id,...counts,state.home,state.away,state.next,state.teamResetFixture].join("|");
 if(el.dataset.stage!==sig){
  el.dataset.stage=sig;
  if(kind==="stopped")el.innerHTML='<div class="break-card"><small>KAMPSENDING</small><b>Kampen er stanset</b><span>Fortsetter på streamerens signal</span></div>';
  if(kind==="half"){
   const xi=SFC.lineup(state),top=Math.max(...subCounts),voted=subCounts.reduce((n,v)=>n+v,0);
   const header=`<header class="half-score"><span>PAUSE</span><strong>${esc(SFC.scoreLine(state))}</strong><time class="break-timer"></time></header>`;
   const ranked=xi.map((p,i)=>({p,votes:subCounts[i]})).sort((a,b)=>a.p.num-b.p.num);
   const ballot=ranked.slice(page*pageSize,page*pageSize+pageSize).map(({p,votes})=>
    `<div class="vote-player${votes&&votes===top?" leads":""}"><small>#${p.num}</small><b>${esc(p.name)}</b>${votes?`<span aria-label="${votes} stemmer">${votes}</span>`:""}</div>`).join("");
   const tacticTotal=counts.reduce((n,v)=>n+v,0),highest=Math.max(...counts);
   const options=SFC.tactics.map((t,i)=>`<div class="vote-tactic${counts[i]&&counts[i]===highest?" leads":""}"><b>!${t.toLocaleLowerCase("nb-NO")}</b><span>${counts[i]} ${counts[i]===1?"stemme":"stemmer"}</span></div>`).join("");
   const total=choosing?voted:tacticTotal;
   const detail=choosing?`<span class="half-bench"><i>INN</i> #${reserve.num} ${esc(reserve.name)}</span>`:"";
   const count=total?(total+" "+(total===1?"stemme":"stemmer")):"Ingen stemmer ennå";
   el.innerHTML=`<section class="air-half vote-board">${header}<div class="vote-title"><h2>${choosing?"Hvem skal ut?":"Velg taktikk"}</h2>${detail}</div><div class="${choosing?"vote-players":"vote-tactics"}">${choosing?ballot:options}</div>
    <footer><b>${choosing?"!bytt nummer":"Andre omgang"}</b><span>${choosing&&!roomForAll?"Side "+(page+1)+"/2 · ":""}${count}</span></footer></section>`;
  }
 }
 setText(el.querySelector(".break-timer"),remaining);
}
let insertBox=null;
function positionBroadcastInsert(pop,cv,bx,by){
 if(!pop.className){insertBox=null;return}
 // Read layout once when an insert opens or the game window changes size.
 // offsetWidth is its unscaled size, including a table's border and padding.
 const pitch=pitchSizes.get(cv);
 if(!pitch?.width||!pitch.height)return;
 if(!insertBox||insertBox.key!==ui.airKey||insertBox.pitch!==pitch){
  insertBox={key:ui.airKey,pitch,w:pop.offsetWidth/pitch.width,h:pop.offsetHeight/pitch.height};
 }
 const {w,h}=insertBox;
 if(!w||!h){insertBox=null;return}
 let left=pop.classList.contains("near-left");
 const wasSmall=pop.classList.contains("insert-narrow");
 const leftSpace=bx-.055,rightSpace=1-bx-.055;
 const above=by<.97-h-.045,below=by>1.015;
 let small=false,covered=false;
 if(!above&&!below){
  const space=left?leftSpace:rightSpace,other=left?rightSpace:leftSpace;
  if(space<w&&other>space+.025)left=!left;
  const room=left?leftSpace:rightSpace;
  small=room<w+(wasSmall?.025:0);
  covered=small&&room<w*.80&&by>.97-h*.80-.045;
 }
 pop.classList.toggle("near-left",left);
 pop.classList.toggle("insert-narrow",small);
 pop.classList.toggle("insert-covered",covered);
}
function clearBallFromGraphics(scene){
 const cv=$("#match-canvas"),info=tvSurfaces.get(cv);if(!info)return;
 const cam=info.camera,p=pointFor(info.mode,goalBallPosition(scene)),bx=.5+(p[0]-cam.x)*cam.z/info.viewW,by=.5+(p[1]-ballElevation(scene,info.mode)-cam.y)*cam.z/info.viewH;
 const stadium=$("#stadium"),right=stadium.classList.contains("corner-camera");
 // Keep the score visible on high crosses without covering the flight.
 const shift=scorebugRight(bx,by,scene.frame.cornerLeft,right);
 if(right!==!!shift)stadium.classList.toggle("corner-camera",!!shift);
 positionBroadcastInsert($("#broadcast-pop"),cv,bx,by);
}
function airCard(p,roll){
 const [tier,grade]=SFC.tier(SFC.rating(p));
 const stat=k=>`<div><span>${esc(SFC.abbr[k])}</span><b>${p.attrs[k]}</b>${roll?.gains[k]?`<em>+${roll.gains[k]}</em>`:""}</div>`;
 return `<article class="air-card ${tier}"><div class="air-portrait"><img src="${portrait(p)}" alt=""><b>${SFC.rating(p)}</b><span>${esc(SFC.posShort[p.role])}</span></div><div class="air-attributes"><h3>${esc(p.name)}</h3><div class="air-grade">${esc(grade)} · #${p.num}</div><div class="air-stats">${SFC.keys(p.role).map(stat).join("")}</div></div></article>`;
}
function cardAlbum(){
 const el=$("#sample-cards");if(el.children.length)return;
 for(const [name,target,num] of [["Kapteinen",60,27],["Nordlys",65,18],["Torden",75,10],["Snørev",85,7]]){
  const p=SFC.makePlayer("album-"+name,name,num,"Kant",60);
  while(SFC.rating(p)<target)SFC.award(p,SFC.threshold(p.level)-p.xp);
  const c=document.createElement("div");c.innerHTML=cardHTML(p,null)+'<span>Nivå '+p.level+'</span>';el.appendChild(c);
 }
}

function scoreFor(scene,archive){return archive||scene.frame.edition===2&&state.phase==="spill"?scene.frame.score:[state.home,state.away]}
function actionLabel(f,sec,archive){
 if(f.type==="feiring")return "MÅL";
 if(f.play==="secondBall")return "RETUR I FELTET";
 if(f.play==="freeKickSteps"||f.play==="freeKickRun")return "FRISPARK";
 const after=f.aftermath;
 if(after&&sec<after.at+2.6)return SFC.matchday.finishNames[after.finish]?.toLocaleUpperCase("nb-NO")||"AVSLUTNING";
 if(f.mode==="shot")return SFC.matchday.patternNames[f.chance[3]].toLocaleUpperCase("nb-NO");
 if(f.play)return ({keeperClaim:"FELTARBEID",keeperSweep:"UTRUSNING",sweepControl:"KEEPERBRUDD",keeperRoll:"UTSPILL LANGS BAKKEN",keeperThrow:"UTKAST",thirdStart:"TREKANTSPILL",thirdMan:"TREDJEMANNSLØP",takeOn:"DRIBLEDUELL",takeOnWon:"FORBI PRESS",takeOnStopped:"TAKLING",penaltyWon:"STRAFFESPARK",penaltyReady:"FØR STRAFFEN",penaltySetup:"STRAFFEMERKET",throwIn:"INNKAST",cornerWon:"CORNER",fouled:"FRISPARK",firstTouch:"FØRSTETOUCH",pressWin:"GJENVINNING",keeperUp:"KEEPER I FELTET",oneTwo:"VEGGSPILL",wallFirst:"VEGGSPILL",layoff:"VEGGSPILL",overlapRun:"OVERLAPP",overlap:"OVERLAPP",switch:"SPILLVENDING",recycle:"OPPBYGGING",distribution:"FRA KEEPER"})[f.play]||SFC.matchday.patternNames[f.play]?.toLocaleUpperCase("nb-NO")||"KAMPKOMMENTAR";
 return "KAMPKOMMENTAR";
}
function renderPop(scene,now,compact=false){
 const pop=state.pop;
 const visible=pop&&pop.until>now&&!["mål","feiring"].includes(scene.type)?pop:null;
 const localPick=ui.selected&&ui.selected.until>now&&(!["mål","feiring"].includes(scene.type))?ui.selected:null;
 const tablePage=visible?.kind==="league"?Math.floor(Math.max(0,now-visible.from)/3100)%3:0;
 const key=(compact?"hud:":"pitch:")+tablePage+":"+(visible?.kind==="league"?state.minute:"")+":"+(localPick?"pick:"+localPick.time:visible?visible.serial+"|"+visible.kind:"");
 if(ui.airKey===key)return;ui.airKey=key;const el=$(compact?"#compact-pop":"#broadcast-pop");el.className="";el.innerHTML="";
 if(localPick||visible?.card){const p=localPick?.card||visible.card,roll=localPick?null:visible?.roll;
   const title=localPick?"Spillerkort":visible.kind==="level"?"Nivå "+roll.level:visible.kind==="signed"?"Signert · "+(visible.place||"Stukerrt FC"):visible.kind==="progress"?"Spillerutvikling":visible.kind==="role"?"Ny posisjon":visible.kind==="ready"?"Klar til uttak":"Spillerkort";
   el.className="show-card"+(!compact&&scene.ball[0]>54?" near-left":"");el.innerHTML=`<div class="pop-label"><i></i>${title}</div>${compact?airCard(p,roll):cardHTML(p,roll)}${visible?.kind==="progress"&&!localPick?`<div class="roll-detail"><b>Nivå ${p.level}</b> · ${p.xp} / ${SFC.threshold(p.level)} XP</div>`:""}${roll?`<div class="roll-detail"><span class="ovr-change">OVR ${roll.before} → ${roll.after}</span>${Object.entries(roll.gains).map(([k,v])=>`<span>${k} <b>+${v}</b></span>`).join("")||"Alle ferdigheter er på maks."}</div>`:""}`;
 }else if(visible?.kind==="form"||visible?.kind==="scorers"){
   el.className="form-insert"+(!compact&&scene.ball[0]>50?" near-left":"");
   if(visible.kind==="form"){
    const q=visible.entry,keeper=q.role==="Keeper";
    el.innerHTML=`<small>${SFC.clubs[q.club][1]} / ${q.average?"SISTE ":""}${q.games} KAMPER</small><strong>${esc(q.name)}</strong><span>${keeper?q.saves+" redninger":q.goals+" m\u00e5l / "+q.assists+" m\u00e5lgivende"}${q.average?" / "+smallNum(q.average)+" i snitt":""}</span>`;
   }else el.innerHTML='<small>STUKERRT LEAGUE'+(visible.season?' / SESONG '+visible.season:'')+'</small><strong>Toppscorere</strong>'+visible.leaders.map((q,i)=>`<span><em>${i+1}</em> ${esc(q.name)} <b>${q.goals}</b></span>`).join("");
 }else if(visible?.kind==="objectives"){el.className="form-insert";el.innerHTML='<small>SESONGOPPDRAG</small><strong>'+esc(visible.name)+'</strong>'+visible.goals.map(t=>`<span>${esc(t.label)} <b>${t.value}/${t.goal}</b></span>`).join("")
 }else if(visible?.kind==="weekXI"){el.className="form-insert";el.innerHTML='<small>STUKERRT LEAGUE</small><strong>Rundens lag</strong>'+visible.picks.map(p=>`<span>${esc(p.name)} <b>${smallNum(p.rating)}</b></span>`).join("")
 }else if(visible?.kind==="sub"){const sub=visible.sub;el.className="sub-insert";el.innerHTML=`<small>STUKERRT FC · 46′ · SPILLERBYTTE</small><b><i>INN ▲</i> #${sub.inNum} ${esc(sub.inName)}</b><b><i>UT ▼</i> #${sub.outNum} ${esc(sub.outName)}</b>`}
 else if(visible?.kind==="league"){el.className="show-league";el.innerHTML=tableMarkup(tablePage)}else if(visible?.kind==="score"){el.className="score-insert";el.innerHTML=`<small>STUKERRT LEAGUE · RUNDE ${state.phase==="førkamp"?1:state.id}</small><b>${state.phase==="førkamp"?"Første avspark "+timeOf(state.next):esc(SFC.scoreLine(state,true))}</b>`}
}
function performerStrip(player,visiting,dead,ballotOpen,hasReserve){
 const strip=$("#performer"),mode=dead?(ballotOpen?(hasReserve?"tactics":"vote"):"standby"):"player";
 if(strip.dataset.mode===mode&&(dead||strip.shownPlayer===player&&strip.shownVisiting===visiting))return;
 strip.dataset.mode=mode;strip.shownPlayer=dead?null:player;strip.shownVisiting=visiting;
 const number=$("#performer-num");
 number.hidden=dead;
 if(!dead){
  number.classList.toggle("away",visiting);setText(number,String(player.num));
  setText($("#performer-name"),player.name);setText($("#performer-role"),player.role+" · "+SFC.rating(player)+" OVR");
 }else{
  setText($("#performer-name"),mode==="standby"?"Spill i Twitch-chatten":mode==="tactics"?"Også taktikkvalg":"Avstemning");
  setText($("#performer-role"),mode==="standby"?"!signer · !kort":mode==="tactics"?"!offensiv · !defensiv":"Twitch-chat");
 }
}
function goalLowerThird(scene,sec,archive,dead){
 const el=$("#goal-overlay"),index=scene.frame.goalAnnouncement;
 const goal=!dead&&index!=null?model(archive)[index]:null;
 const visible=goal&&sec-goal.start<5.2;
 const key=visible?state.id+"/"+goal.start:"";
 if((el.dataset.cue||"")===key)return;
 el.dataset.cue=key;
 if(!visible){el.replaceChildren();return}
 const scorer=actor(goal.shooter??goal.id,archive,goal.half);
 const club=goal.id<11?0:opponent(archive),minute=Math.round(goal.start/fieldSecondsPerMinute());
 const assist=Number.isInteger(goal.assistant)?label(goal.assistant,archive,goal.half):null;
 el.innerHTML=`<div class="goal-ribbon" style="--club-color:${club?visitorKit(archive)[0]:"#ee727a"}">
  ${crest(club)}<div class="goal-credit"><strong>#${scorer.num} ${esc(scorer.name)}</strong>
  <span>${assist?"Målgivende · "+esc(assist):esc(teamName(club===0,archive))}</span></div>
  <div class="goal-minute"><b>MÅL</b><time>${minute}′</time></div></div>`;
}
function overviewSoundless(scene,sec,archive){
 const f=scene.frame,score=scoreFor(scene,archive);
 const approaching=(1-scene.phase)*(f.end-f.start)<.12;
 const a=scene.carrier??(approaching?scene.receiver:null)??(f.type==="feiring"?f.id:f.previousOwner),p=actor(a,archive,f.half);
 const kit=visitorKit(archive);if($("#away-code").dataset.kit!==kit[0]){$("#away-code").dataset.kit=kit[0];$("#away-code").style.backgroundColor=kit[0]}setText($("#score"),(terraceClub()?[score[1],score[0]]:score).join(" – "));setText($("#away-code"),shortCode(false,archive));setText($("#bug-round"),seasonClockLabel());
 setText($("#tv-clock"),minuteTime(sec));const status=state.phase==="førkamp"?"FØR KAMP":state.phase==="slutt"?"SLUTT":state.phase==="pause"?"PAUSE":state.paused?"STANSET":state.minute<45?"1. OMG":"2. OMG";setText($("#tv-period"),status);
 setText($("#voice-mode"),!archive&&state.phase==="pause"&&!state.paused?"FØRSTE OMGANG":actionLabel(f,sec,archive));
 const dead=!archive&&(state.phase!=="spill"||state.paused);
 const ballotOpen=dead&&state.phase==="pause"&&!state.paused,hasReserve=ballotOpen&&(state.benchCards?.[0]||SFC.reserve(state))&&state.teamResetFixture!==state.id;
 setText($("#call-title"),dead?(state.phase==="førkamp"?"Spill for Stukerrt FC":state.phase==="slutt"?"Sluttsignal på "+SFC.groundInfo(state).name:ballotOpen?halftimeLine():"Kampen er stanset"):scene.caption);
 setText($("#call-detail"),dead?(state.phase==="førkamp"?"Skriv !signer i Twitch-chatten":state.phase==="slutt"?"Neste avspark "+timeOf(state.next):state.phase==="pause"?"!offensiv   /   !balansert   /   !defensiv":"Fortsetter på streamerens signal"):(f.action||"Spillet fortsetter"));
 performerStrip(p,a>=11,dead,ballotOpen,hasReserve);
 goalLowerThird(scene,sec,archive,dead);
 const breakArea=$("#break-overlay");
 if(dead)intermission(breakArea);else if(breakArea.dataset.stage){breakArea.dataset.stage="";breakArea.innerHTML=""}
 renderPop(scene,Date.now());
}
let lastFrame=-Infinity,frameHandle=0,liveSource="",statusMsg="",outputClock=0;
function drawNow(now=Date.now()){
 const sec=SFC.seconds(state,now),archive=false,layout=currentLayout();
 if(document.body.dataset.layout!==layout)document.body.dataset.layout=layout;
 if(layout!=="Kamp"){phaseAudio(archive);
  const alt=$("#alternate");
  if(layout==="Tabell"){const page=Math.floor(Date.now()/4100)%3,sig=layout+"|"+state.id+"|"+SFC.roundCount(state)+"|"+state.minute+"|"+page;
   if(alt.dataset.sig!==sig){alt.dataset.sig=sig;alt.innerHTML=tableMarkup(page)}return;
  }
  const waiting=state.phase==="førkamp"||state.phase==="slutt";
  const slide=waiting&&state.phase==="slutt"&&state.interval!=="clock"&&state.next-now>60000?Math.floor(Math.max(0,now-(state.completedAt||now)-12000)/16000)%5:0;
  const sig=waiting?"interval/"+state.id+"/"+state.phase+"/"+slide+"/"+state.interval:"hud";
  if(alt.dataset.sig!==sig){
   alt.dataset.sig=sig;ui.airKey="";
   if(waiting){
    const finished=state.phase==="slutt",next=SFC.nextOpponent(state.opp),op=finished?state.opp:next;
    const away=SFC.groundInfo(state).away,codes=away?[SFC.clubs[op][1],"SFC"]:["SFC",SFC.clubs[op][1]];
    const result=finished?(away?state.away+"–"+state.home:state.home+"–"+state.away):"mot";
    alt.innerHTML=`<div class="hud"><article class="interval-score" aria-label="Kampinformasjon"><header><b>STUKERRT LEAGUE</b><span>${finished?"SLUTT":"FØR KAMP"}</span></header><div class="interval-result"><span>${esc(codes[0])}</span><strong>${result}</strong><span style="--visitor:${kits[op][0]}">${esc(codes[1])}</span></div><footer><span>${finished?"Neste · "+esc(SFC.clubs[next][1]):"Avspark om"}</span><b id="compact-clock"></b></footer></article><div id="compact-pop"></div></div>`;
    const magazine=slide?SFC.programme(state):null,item=magazine?.items[slide-1];
    if(item)alt.innerHTML=`<div class="hud"><article class="interval-score magazine-card"><header><b>${esc(item.title)}</b><span>SFC TV</span></header><div class="magazine-lines">${item.lines.map(([a,b])=>`<div><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div><footer><span>Neste avspark</span><b id="compact-clock"></b></footer></article><div id="compact-pop"></div></div>`;
   }else alt.innerHTML='<div class="hud"><div class="compact-score"><span>SFC TV</span><b id="compact-title"></b><i id="compact-clock"></i></div><div class="hud-prompt">Twitch-chat <b>!signer</b></div><div id="compact-pop"></div></div>';
  }
  if(!waiting)setText($("#compact-title"),SFC.scoreLine(state));
  setText($("#compact-clock"),waiting?timerText(state.next-Date.now()):state.phase==="pause"?"PAUSE":minuteTime(sec));

  renderPop({type:"hud",ball:[0,0]},Date.now(),true);return;
 }
 const firstWhistle=45*fieldSecondsPerMinute();
 const waitingForRestart=state.phase==="pause"||state.phase==="spill"&&state.minute<45&&sec>=firstWhistle;
 const pitchTime=waitingForRestart?Math.min(sec,firstWhistle-.000001):sec;
 const cv=$("#match-canvas");const scene=drawBoard(cv,pitchTime,{archive,mode:ui.mode});overviewSoundless(scene,sec,archive);clearBallFromGraphics(scene);soundEvent(scene.frame,sec,archive);
}
function animate(now){
 if(!outputOnly&&!embedded&&clubUI.page!=="broadcast"){if(!document.hidden&&clubUI.page==="training")paintTraining(now);frameHandle=requestAnimationFrame(animate);return}
 const running=state.phase==="spill"&&!state.paused;
 const layout=currentLayout(),interval=running&&layout==="Kamp"?0:running&&layout==="Kompakt"?1000/30:240;
 // OBS supplies its configured frame cadence. On a high-refresh monitor,
 // presenting every callback avoids alternating two and three refreshes.
 if(!document.hidden&&now-lastFrame>=interval){
  const presentation=performance.timeOrigin+now,wall=Date.now();
  drawNow(Number.isFinite(presentation)&&Math.abs(wall-presentation)<100?presentation:wall);
  lastFrame=now;
 }
 frameHandle=requestAnimationFrame(animate);
}
function message(name,text,bot=false){ui.notes.push({name,text,bot});ui.notes=ui.notes.slice(-5);$("#chat-log").innerHTML=ui.notes.map(m=>`<div><b class="${m.bot?"bot":""}">${esc(m.name)}</b><span>${esc(m.text)}</span></div>`).join("")}
function showState(){refreshControls();drawNow();save()}
async function dispatch(kind,payload){
 if(remote){const requestedHost=activeHost;const response=await fetch("/operator/"+kind,{method:"POST",headers:{"Content-Type":"application/json","X-SFC-Roster":"summary","X-SFC-Operator":document.querySelector('meta[name="sfc-operator"]')?.content||""},body:JSON.stringify(payload)});
 if(response.status===403){location.reload();return {}}
 if(!response.ok)throw Error("Kontrollpulten fikk ikke kontakt med kampen.");const out=await response.json();if(activeHost===requestedHost||out.host===activeHost)acceptPacket(out);return out}
 async function applyLocal(){
  if(!browserWriteBlocked)await readOtherTab();
  const result=kind==="chat"?SFC.chat(state,payload):{changed:SFC.control(state,payload.action,payload.data)};
  showState();await flushBrowser();return result;
 }
 return withBrowserLock(applyLocal);
}
async function tryChat(txt){
 const name=studioName(),userId="demo-"+canonical(name);if(!txt.trim())return;
 message(name,txt);const result=await dispatch("chat",{id:"demo-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),userId,name,text:txt});
 if(result.reply)message("Lokal regi",result.reply,true);
}
const direct=(action,data={})=>dispatch("control",{action,data});
function fitPlacement(){
 const monitor=$("#monitor");
 if(monitor.classList.contains("placement-view"))monitor.style.setProperty("--placement-scale",String(monitor.clientWidth/1920));
 if(remote&&!outputOnly)setText($("#source-note"),sourceAddress());
}
function sourceAddress(){
 const placed=$("#monitor")?.classList.contains("placement-view"),width=$("#air-size")?.value||"640";
 return location.origin+"/obs"+(placed?"?scene=1080&width="+width:"");
}
function fitSceneOutput(){
 if(!outputOnly||params.get("scene")!=="1080")return;
 const width=Number(params.get("width")),size=[360,480,640].includes(width)?width:640;
 document.body.classList.add("scene-1080");document.body.style.setProperty("--air-width",size+"px");
 document.body.style.setProperty("--scene-scale",Math.min(innerWidth/1920,innerHeight/1080));
}
function setPlacement(on){
 const button=$("[data-action=context]");
 $("#monitor").classList.toggle("placement-view",on);
 button.setAttribute("aria-pressed",String(on));
 setText(button,on?"Tilbake til kampvinduet":"Vis plassering i 1080p");
 fitPlacement();
}
async function runAction(a){
 if(a.startsWith("move-step-")){chooseMoveStep(Number(a.slice(10)));return}
 if(await clubAction(a))return;
 if(a==="desk"&&clubUI.page!=="broadcast")await openClub("broadcast");
 if(!remote&&a==="load-league"){$("#league-file").click();return}
 if(!remote&&(a==="restore-cancel"||a==="restore-league")){
  if(ui.restoring)return;
  if(a==="restore-league"&&ui.restoreCandidate){
   const restored=ui.restoreCandidate,confirm=$("#restore-confirm"),buttons=confirm.querySelectorAll("button");
   ui.restoring=true;confirm.setAttribute("aria-busy","true");for(const b of buttons)b.disabled=true;
   const applyButton=confirm.querySelector('[data-action="restore-league"]');
   setText(applyButton,"Åpner lagringen …");
   try{
    await withBrowserLock(async()=>{
     if(!browserWriteBlocked)await readOtherTab();
     const protectedBytes=browserWriteBlocked&&!SFCBrowserStore.pointer(observedPrimary)?observedPrimary:null;
     await writeBrowserSave(SFC.encodeState(restored),protectedBytes||SFC.encodeState(state));
     // An idle save in this tab must see the imported league as soon as the
     // persistent write is visible to other tabs.
     state=restored;savePending=false;validBrowserSave=true;browserWriteBlocked=false;nextBrowserBackup=Date.now()+30000;
    });
   }finally{ui.restoring=false;confirm.setAttribute("aria-busy","false");setText(applyButton,"Bruk denne lagringen");for(const b of buttons)b.disabled=false}
   Object.assign(clubUI,{week:null,season:null,archive:null,match:0,id:null,filter:"",shape:null,slot:9,profile:null,dossierId:null,reserveOpen:false});
   clubUI.request++;clubSignature="";leagueMinuteKey="";training=null;drillSession=null;
   ui.selected=null;ui.airKey="";benchPage=0;lastFrame=-Infinity;
   refreshControls();drawNow();note("Ligalagringen er åpnet.");
  }
  ui.restoreCandidate=null;$("#restore-confirm").hidden=true;return;
 }
 if(a==="save-league"){
  let bytes;
  if(remote){
   const response=await fetch("/operator/save",{headers:{"X-SFC-Operator":document.querySelector('meta[name="sfc-operator"]').content}});
   if(!response.ok)throw Error("Kunne ikke hente ligalagringen. Åpne kontrollpulten på nytt.");
   bytes=await response.blob();
  }else if(browserWriteBlocked){
   const raw=localStorage.getItem(SFC.roomKey),ref=SFCBrowserStore.pointer(raw);
   const preserved=ref?(await SFCBrowserStore.read(ref)).current?.raw:raw;
   if(!preserved)throw Error("Den opprinnelige lagringen kunne ikke leses.");
   bytes=new Blob([preserved],{type:"application/json"});
  }else bytes=new Blob([SFC.encodeState(state)],{type:"application/json"});
  const url=URL.createObjectURL(bytes),link=document.createElement("a");
  link.href=url;link.download="Stukerrt-FC-"+(ui.liveRoom?"liga":"provesending")+"-r"+state.id+"-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  return;
 }
 if(a==="bench-prev"||a==="bench-next"){benchPage+=a==="bench-prev"?-1:1;refreshBench();return}
 if(a.startsWith("analysis-")||a==="report-home"||a==="report-away"){
  if(a.startsWith("analysis-"))ui.analysisTab=a.slice(9);else ui.reportTeam=Number(a==="report-away");
  refreshAnalysis();return;
 }
 if(a==="context"){setPlacement(!$("#monitor").classList.contains("placement-view"));return}
 if(a==="reset-ask"||a==="reset-cancel"){$("#reset-confirm").hidden=a!=="reset-ask";return}
 if(a==="reset-confirm"){await direct("reset-team");$("#reset-confirm").hidden=true;note("Troppen er tømt. Spillerkortene er bevart.");return}
 if(a==="demo-half"){await direct("demo-half");$("#program").scrollIntoView({block:"start"});return}
 if(a==="vote-selected"){await tryChat("!bytt "+$("#off-player").value);return}
 if(a==="end-half"&&state.phase==="pause"){await direct("step");$("#program").scrollIntoView({block:"start"});return}

 if(remote){
  if(a.startsWith("cam-")){await direct("camera",{value:a.slice(4)});return}
 }
 if(a==="copy-source"){
  const url=sourceAddress();
  try{await navigator.clipboard.writeText(url);note("OBS-adressen er kopiert.")}
  catch{const range=document.createRange();range.selectNodeContents($("#source-note"));const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);note("Bruk Ctrl+C for å kopiere adressen.")}
  return;
 }
 if(a==="wide"){setPlacement(false);ui.focus=!ui.focus;refreshControls();window.scrollTo(0,0);return}
 if(a==="desk"){ui.focus=false;ui.tab="admin";refreshControls();$("#desk").scrollIntoView({block:"start"});return}
 if(a.startsWith("tab-")){ui.tab=a.slice(4);refreshControls();return}
 if(a.startsWith("cam-")){ui.mode=a.slice(4);refreshControls();drawNow();return}
 if(a==="audio"){await toggleSound();return}
 if(a.startsWith("chat-")){await tryChat(a.slice(5));return}
 if(a==="demo-level"){const name=studioName(),id="tw:demo-"+canonical(name);if(!state.people[id])await tryChat("!signer");
 await dispatch("control",{action:"dismiss"});await dispatch("control",{action:"level",data:{id}});const p=state.people[id];if(p)message("Lokal regi",`${name} når nivå ${p.level}. ${Object.entries(p.log[0]?.gains||{}).map(([k,v])=>k+" +"+v).join(" · ")}`,true);return}
 if(a.startsWith("layout-")){await dispatch("control",{action:"layout",data:{value:a.slice(7)}});return}
 if(a.startsWith("admin-")){await dispatch("control",{action:a.slice(6)});return}
}
let activeHost="",revision=-1,connectionLabel="OBS koblet til";
function acceptPacket(packet){
 if(!packet||activeHost===packet.host&&packet.revision<=revision)return;
 if(packet.clock){
  const tick=packet.clock;
  if(packet.host!==activeHost||state.id!==tick.id||state.phase!=="spill")return;
  state.minute=tick.minute;state.stamp=tick.stamp;state.offset=0;revision=packet.revision;
  refreshMinuteControls();return;
 }
 if(!packet.state)return;
 activeHost=packet.host;revision=packet.revision;state=packet.state;ui.mode=state.camera||"tv";
 if((ui.requestedSound??false)!==!!state.sound){ui.requestedSound=!!state.sound;setAudio(ui.requestedSound).then(refreshControls)}
 ui.liveRoom=!!packet.live;document.body.classList.toggle("live-room",!!packet.live);
 if(packet.live&&ui.tab==="chat")ui.tab="admin";
 connectionLabel=packet.botStatus||"OBS koblet til";setText($("#link-state"),connectionLabel);refreshControls();lastFrame=-Infinity;
}
function connect(){
 const feed=new EventSource(outputOnly?"/events?clock=1":"/events?studio=1&clock=1&roster=summary");
 feed.onmessage=e=>{try{
  const packet=JSON.parse(e.data);
  // A new host process issues fresh operator credentials. OBS can adopt the
  // new snapshot directly. The desk reopens its authenticated session.
  if(!outputOnly&&activeHost&&packet.state&&packet.host!==activeHost){feed.close();location.reload();return}
  acceptPacket(packet);
 }catch{setText($("#link-state"),"Venter på kampdata")}};
 feed.onopen=()=>setText($("#link-state"),connectionLabel);
 feed.onerror=()=>setText($("#link-state"),"Kobler til på nytt");
}
function boot(){shell();bindClub();observePitch($("#match-canvas"));fitSceneOutput();if(outputOnly&&params.get("scene")==="1080")window.addEventListener("resize",fitSceneOutput);$("#match-analysis").addEventListener("toggle",refreshAnalysis);$("#report-select").addEventListener("change",refreshAnalysis);$("#move-choice").addEventListener("change",e=>{ui.moveKey=e.target.value;ui.moveStep=null;refreshAnalysis()});$("#rival-book").addEventListener("toggle",renderRivals);$("#rival-club").addEventListener("change",renderRivals);if(!outputOnly)new ResizeObserver(fitPlacement).observe($("#monitor"));$("#air-size").addEventListener("change",e=>{document.body.style.setProperty("--air-width",e.target.value+"px");fitPlacement()});$("#card-album").addEventListener("toggle",e=>{if(e.target.open)cardAlbum()});refreshControls();drawNow();save();if(remote){if(initialPacket)acceptPacket(initialPacket);connect()}
 document.addEventListener("click",e=>{const button=e.target.closest("[data-action]");if(button){runAction(button.dataset.action).catch(err=>note(err.message));return}
 if(e.target.id==="match-canvas"&&!outputOnly){const id=pickFromBoard(e.target,e.clientX,e.clientY);if(id!==null){ui.selected={card:actor(id,false,tvSurfaces.get(e.target)?.scene.frame.half),time:Date.now(),until:Date.now()+6500};drawNow()}}});
 $("#chat-form").addEventListener("submit",e=>{e.preventDefault();tryChat($("#message").value).catch(err=>note(err.message))});
 $("#bench-search").addEventListener("input",()=>{benchPage=0;refreshBench()});
 $("#league-file")?.addEventListener("change",async e=>{
  const file=e.target.files?.[0];e.target.value="";if(!file)return;
  ui.restoreCandidate=null;$("#restore-confirm").hidden=true;
  try{
   const candidate=SFC.decodeState(await file.text());
   ui.restoreCandidate=candidate;
   setText($("#restore-summary"),"Åpne runde "+candidate.id+" med "+candidate.squad.length+" påmeldte spillere? Den åpne prøvesendingen erstattes.");
   $("#restore-confirm").hidden=false;
  }catch{note("Filen kunne ikke åpnes som en Stukerrt FC-lagring.")}
 });
 $("#corner").addEventListener("change",e=>dispatch("control",{action:"corner",data:{value:e.target.value}}).catch(err=>note(err.message)));
 document.addEventListener("keydown",e=>{if(clubUI.page==="training"&&clubUI.drill!=="attack"&&!e.repeat&&!["INPUT","SELECT","TEXTAREA"].includes(e.target?.tagName)){const key=e.key.toLowerCase(),a=({"1":"train-dir--1","2":"train-dir-0","3":"train-dir-1","arrowleft":"train-dir--1","arrowdown":"train-dir-0","arrowright":"train-dir-1"})[key];if(a){e.preventDefault();trainingAction(a);return}}if(e.key==="Escape"){if($("#monitor").classList.contains("placement-view")){setPlacement(false);$("[data-action=context]").focus()}else if(ui.selected){ui.selected=null;ui.airKey="";drawNow()}else if(ui.focus){ui.focus=false;refreshControls()}}});
 window.addEventListener("storage",e=>{if(!remote&&e.key===SFC.roomKey&&e.newValue)withBrowserLock(async()=>{if(await readOtherTab()){refreshControls();drawNow()}}).catch(saveFailure)});
 if(startupNote&&!outputOnly)note(startupNote);
 window.addEventListener("pagehide",persistState);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)persistState()});
 frameHandle=requestAnimationFrame(animate);
}
const appRoot=document.getElementById?.("app");
setInterval(()=>{
 if(remote||startupArchive)return;
 const change=SFC.updateKind(state);if(!change)return;
 if(change==="clock"){if(appRoot)refreshMinuteControls()}
 else{save();if(appRoot)refreshControls()}
},250);
if(appRoot&&startupArchive){
 appRoot.textContent="Åpner ligaen …";
 readOtherTab(true).catch(error=>{
  browserWriteBlocked=true;startupNote="Kunne ikke åpne ligalagringen. "+(error.message||"Åpne en sikkerhetskopi i senderegien.");
 }).finally(()=>{startupArchive=false;boot()});
}else if(appRoot)boot();


})();