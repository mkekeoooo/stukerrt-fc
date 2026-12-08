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
