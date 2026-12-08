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
