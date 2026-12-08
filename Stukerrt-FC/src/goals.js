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
