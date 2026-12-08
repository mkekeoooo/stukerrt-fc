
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

