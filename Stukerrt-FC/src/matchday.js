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
