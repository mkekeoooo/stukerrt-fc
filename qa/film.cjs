const fs=require("node:fs"),path=require("node:path"),{spawn}=require("node:child_process"),{once}=require("node:events");
const {createCanvas}=require("@napi-rs/canvas"),{loadRenderer}=require("./render.cjs");
const base=path.resolve(__dirname,".."),root=path.join(base,"Stukerrt-FC"),ff=process.env.FFMPEG||"ffmpeg";
const width=640,height=480,pitch=405,rate=50,end=218,total=rate*end;
const {api,cv}=loadRenderer(root,1,width,pitch),core=api.core,s=core.newCampaign(0);
for(let n=0;n<5;n++)core.control(s,"next",{},0);
api.select(s);
const out=createCanvas(width,height),g=out.getContext("2d");
const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function line(t,x,y,size,color,weight=700,max){g.font=weight+" "+size+"px Arial";g.fillStyle=color;g.textAlign="left";g.textBaseline="alphabetic";g.fillText(t,x,y,max)}
const sound=[],votes=[0,0,0];let period="",actionKey="",lastPeriod="",lastFrame=null;
function scoreboard(sec,score,part){
 fill(12,12,168,17,"#17231ef2");line("STUKERRT LEAGUE",18,24,10,"#eff2e9");line("R"+s.id,153,24,10,"#e1e9d7");
 fill(12,29,53,28,"#ad3543");fill(65,29,62,28,"#ecedda");fill(127,29,53,28,api.kit()[0]);
 line("SFC",21,50,18,"#fff8ef");const goals=score.join(" – ");line(goals,73,50,18,"#16251e");line(core.clubs[s.opp][1],134,50,17,"#fff8ef");
 fill(12,57,120,18,"#18221ef2");line(api.label(sec),18,70,12,"#faf5d8");line(part,71,70,10,"#dbddc9");
 line("SFC TV",574,28,13,"#fff8ea");
}
function half(t){
 const x=172,y=118,w=296,h=146;fill(x,y,w,h,"#15221df7");fill(x,y,5,h,"#c64c55");
 line("PAUSE",x+17,y+27,15,"#f0c7a2");line("45:00",x+w-58,y+27,14,"#dbe5d6");
 line("Velg taktikk",x+17,y+58,25,"#fff3da");
 ["!offensiv","!balansert","!defensiv"].forEach((a,i)=>{line(a,x+17+i*91,y+88,13,"#ecf0dd");line(String(votes[i]),x+17+i*91,y+107,16,"#f4d190")});
 line("Andre omgang om "+Math.max(0,125-t).toFixed(0)+" sek",x+17,y+134,13,"#b7caba");
}
function toneWav(){
 const sr=22050,n=Math.ceil(sr*end),data=new Float32Array(n);let rng=0x9da764,low=0,last=0;
 const noise=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/2147483648-1};
 for(let i=0;i<n;i++){low=.87*low+.13*noise();const t=i/sr;data[i]=low*(t>=90&&t<125?.013:.027)*(.85+.15*Math.sin(t*.6))}
 for(const [t,k] of sound){
  const whistle=k==="whistle",post=k==="post",goal=k==="goal",len=goal?1.6:whistle?.20:post?.25:k==="save"?.13:.075;low=last=0;
  let phase=0;
  for(let i=0,start=Math.round(t*sr);i<len*sr&&start+i<n;i++){
   const age=i/sr,p=age/len;let amp;
   if(whistle||post){phase+=2*Math.PI*(whistle?1490+270*Math.sin(p*1.6):710-240*p)/sr;amp=Math.sin(phase)*(whistle?.105:.16)}
   else{low=.80*low+.20*noise();last=.7*last+.3*low;amp=last*(goal?.92:.45);if(k==="kick")amp+=Math.sin(age*690*Math.exp(-age*4))*.2}
   const env=Math.min(1,age/(goal?.18:.006))*Math.exp(-p*(goal?2.7:5));data[start+i]+=amp*env;
  }
 }
 const bytes=Buffer.alloc(44+2*n);bytes.write("RIFF",0);bytes.writeUInt32LE(bytes.length-8,4);bytes.write("WAVEfmt ",8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(sr,24);bytes.writeUInt32LE(sr*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write("data",36);bytes.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)bytes.writeInt16LE(Math.round(Math.min(.97,Math.max(-.97,data[i]))*32767),44+2*i);
 const p=path.join(__dirname,"film-sound.wav");fs.writeFileSync(p,bytes);return p;
}
async function encode(){
 const intermediate=path.join(__dirname,"film-picture.mp4"),output=path.join(base,"Stukerrt-FC-hel-kamp.mp4");
 const enc=spawn(ff,["-hide_banner","-loglevel","error","-y","-f","rawvideo","-pix_fmt","rgba","-s",width+"x"+height,"-r",String(rate),"-i","pipe:0","-an","-c:v","libx264","-preset","fast","-threads","3","-b:v","305k","-maxrate","390k","-bufsize","770k","-pix_fmt","yuv420p",intermediate],{windowsHide:true,stdio:["pipe","ignore","inherit"]});
 const completed=once(enc,"close");
 for(let i=0;i<total;i++){
  const t=i/rate,now=Math.round(t*1000);api.advance(now);
  if(s.phase==="pause")for(const [v,idx] of [[95,0],[104,0],[115,1]])if(t===v){const word=["!offensiv","!balansert"][idx];core.chat(s,{id:"vote"+v,userId:"v"+v,name:"Supporter",text:word},now);votes[idx]++}
  const sec=core.seconds(s,now),at=s.phase==="pause"?90-1e-6:sec,f=api.draw(cv,at);
  const F=f.frame,score=s.phase==="spill"?Array.from(F.score):[s.home,s.away],phase=s.phase==="slutt"?"SLUTT":s.phase==="pause"?"PAUSE":sec<90?"1. OMG":"2. OMG";
  if(s.phase!==lastPeriod){if(s.phase==="pause"||s.phase==="slutt")sound.push([t,"whistle"]);if(s.phase==="slutt")sound.push([t+.27,"whistle"],[t+.57,"whistle"]);lastPeriod=s.phase}
  if(s.phase==="spill"){
   let cue;if(F.mode==="shot"||F.mode==="pass"){if(f.phase>=F.release)cue="kick"}else if(F.type==="feiring")cue="goal";else if(F.type==="avspark"||F.type==="offside")cue="whistle";else if(F.aftermath&&sec-F.aftermath.at<.15&&["save","post"].includes(F.aftermath.finish))cue=F.aftermath.finish;
   if(cue){const key=F.index+"/"+cue;if(key!==actionKey){sound.push([t,cue]);actionKey=key}}
  }
  g.reset();g.drawImage(cv,0,0,width,pitch);scoreboard(sec,score,phase);
  if(s.phase==="pause")half(t);
  if(F.type==="feiring"&&s.phase==="spill"){fill(15,pitch-58,195,46,"#9f3340eb");line("MÅL!",24,pitch-29,23,"#fff4dd");line(f.caption,24,pitch-17,12,"#fff4dd",700,173)}
  if(s.phase==="slutt"){fill(162,148,316,78,"#15231eeb");line("SLUTTSIGNAL",181,174,14,"#f1bc94");line("SFC  "+s.home+" – "+s.away+"  "+core.clubs[s.opp][1],181,207,27,"#f8f2d9")}
  fill(0,pitch,width,height-pitch,"#16231f");fill(0,pitch,width,3,"#aa3a47");
  const head=s.phase==="pause"?"PAUSE":s.phase==="slutt"?"SLUTT":"KAMPKOMMENTAR";
  line(head,15,pitch+20,10,"#c5cfa5");line(s.phase==="pause"?"Taktikkvalg i Twitch-chatten":s.phase==="slutt"?"Sluttsignal på Stukerrt Stadion":f.caption,15,pitch+43,19,"#fff1d9",700,604);
  line(s.phase==="pause"?"!offensiv  /  !balansert  /  !defensiv":s.phase==="slutt"?core.clubs[s.opp][0]:F.action,15,pitch+63,13,"#bdc9bc",500,600);
  if(i===550||i===5050)fs.writeFileSync(path.join(__dirname,"film-"+i+".png"),out.toBuffer("image/png"));
  if(!enc.stdin.write(out.data()))await once(enc.stdin,"drain");
  if(i%1500===0)console.log("rendered",t,"s");
 }
 enc.stdin.end();const [rc]=await completed;if(rc)throw Error("video encoder "+rc);
 const wav=toneWav();const mux=spawn(ff,["-hide_banner","-loglevel","error","-y","-i",intermediate,"-i",wav,"-map","0:v:0","-map","1:a:0","-c:v","copy","-c:a","aac","-b:a","36k","-movflags","+faststart","-shortest",output],{windowsHide:true,stdio:"inherit"});const [muxRc]=await once(mux,"close");if(muxRc)throw Error("mux "+muxRc);
 console.log(JSON.stringify({bytes:fs.statSync(output).size,score:[s.home,s.away],frames:total,rate,cues:sound.length}));
}
encode().catch(e=>{console.error(e);process.exitCode=1});
