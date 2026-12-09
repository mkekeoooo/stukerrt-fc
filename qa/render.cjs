const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const {createCanvas}=require("@napi-rs/canvas");
function loadRenderer(root,fixture=1,width=640,height=420,density=1,reduced=false,profile=false){
 const read=name=>fs.readFileSync(path.join(root,"src",name+".js"),"utf8");
 const src=["matchday","openplay","report","reserves","core","match","goals","stadium","cards","crests","posters","analysis","clubhouse","training","attack-drill","attack-training","browser-store","audio","studio"].map(read).join("\n");
 const document={querySelector:()=>null,getElementById:()=>null,createElement:()=>createCanvas(8,8)};
 const cv=createCanvas(width,height);
 const screen={ownerDocument:document,clientWidth:width,clientHeight:height,
  present(){cv.getContext("2d").getImageData(0,0,1,1)},
  get width(){return cv.width},set width(value){cv.width=value},
  get height(){return cv.height},set height(value){cv.height=value},
  getContext(kind){
   // A presenting compositor discards the old display list before the next
   // complete repaint. The offscreen native test surface needs an explicit reset.
   const context=cv.getContext(kind);context.reset();return context;
  }
 };
 const sandbox={screen,document,window:{devicePixelRatio:density},matchMedia:()=>({matches:reduced}),localStorage:{getItem:()=>null},URLSearchParams,location:{search:"",pathname:"/studio"},setInterval(){},performance,console};
 const trace=profile?`\nconst perfCounts={};\nforProfile();\nfunction forProfile(){\n const timed=(key,fn)=>function(...args){const start=performance.now();try{return fn.apply(this,args)}finally{perfCounts[key]=(perfCounts[key]||0)+performance.now()-start}};\n playerBody=timed("body",playerBody);nameplateText=timed("label",nameplateText);sprite=timed("sprite",sprite);sample=timed("sample",sample);cameraFor=timed("camera",cameraFor);stadiumCanvas=timed("ground",stadiumCanvas);\n}\n`:"const perfCounts={};";
 const api=vm.runInNewContext(src+trace+`\n;
 state=SFC.newRehearsal(0);state.id=${fixture};
 ({
 frames:()=>model(),state:()=>state,ui,core:SFC,sample,metrics:()=>({...perfCounts,bodies:bodyArt.size,labels:labelMeasures.size}),
 draw:(_cv,t,mode)=>{const scene=drawBoard(screen,t,{mode:mode||"tv"});screen.present();return scene},camera:()=>tvSurfaces.get(screen).camera,point:p=>pointFor('tv',p),
 crowd:(t,reduced=false)=>{
  const saved=motionPreference.matches,stroke=strokePath,colors=[];
  motionPreference.matches=reduced;strokePath=(_g,_points,color)=>colors.push(color);
  try{const scene=sample(t);goalEndCrowd({},scene,0,1440,false);return {colors,local:(scene.frame.shooter<11)===(terraceClub()===0)}}
  finally{strokePath=stroke;motionPreference.matches=saved}
 },
 focusLabels:(t,slot)=>{
  const saved=state.focus,context=screen.getContext("2d"),fill=context.fillRect,labels=[];
  state.focus={id:state.xi[slot],slot,name:"Alexandersen",num:32,until:Infinity};
  context.fillRect=function(x,y,w,h){
   if(["#132f35","#10251ff2"].includes(this.fillStyle))labels.push({ink:this.fillStyle,left:x,top:y,right:x+w,bottom:y+h});
   return fill.call(this,x,y,w,h);
  };
  try{
   const scene=drawBoard(screen,t,{mode:"tv"});screen.present();
   const project=p=>pointFor("tv",p),goal=goalLayers(project,scene.ball[0]>50,"tv").bounds;
   return {labels,goal};
  }finally{state.focus=saved;context.fillRect=fill}
 },
 layers:t=>{
  const calls=[],e=ellipse,n=net,p=sprite;
  ellipse=(...a)=>{if(a[5]==="#ffffed")calls.push("ball");return e(...a)};
  net=(...a)=>{calls.push(a[5]?"front":"net");return n(...a)};
  sprite=(...a)=>{calls.push("player");return p(...a)};
  try{drawBoard(screen,t,{mode:"tv"});screen.present();return calls}
  finally{ellipse=e;net=n;sprite=p}
 },
 advance:(ms)=>SFC.update(state,ms),label:(t)=>minuteTime(t),kit:()=>visitorKit(false),
 pause:()=>SFC.control(state,"pause",{},state.stamp),select:(s)=>{state=s}
 })`,sandbox);
 cv.ownerDocument=document;cv.clientWidth=width;cv.clientHeight=height;
 return {api,cv};
}
module.exports={loadRenderer};
if(require.main===module){
 const root=path.resolve(process.argv[2]||"Stukerrt-FC"),{api,cv}=loadRenderer(root);
 const frames=api.frames(),durations=[],receptions=[];let previous=-1;
 for(let i=0;i<1800;i++){
  const t=i/30,begin=performance.now(),scene=api.draw(cv,t),rendered=performance.now()-begin;
  durations.push(rendered);
  if(scene.frame.index!==previous&&frames[scene.frame.index-1]?.mode==="pass")receptions.push(rendered);
  previous=scene.frame.index;
  if(i===90||i===390||i===1110)fs.writeFileSync(path.join(__dirname,"frame-"+i+".png"),cv.toBuffer("image/png"));
 }
 for(const [name,x] of Object.entries({all:durations,receptions})){
  x.sort((a,b)=>a-b);console.log(name,x.length,...[.5,.95,.99].map(p=>x[Math.floor(x.length*p)].toFixed(2)),x.at(-1).toFixed(2));
 }
}
