const fs=require("node:fs"),path=require("node:path"),{createCanvas}=require("@napi-rs/canvas"),{loadRenderer}=require("./render.cjs");
const root=path.resolve(__dirname,"../Stukerrt-FC"),{api,cv}=loadRenderer(root,1,480,310),gallery=createCanvas(960,990),g=gallery.getContext("2d");let rows=0;const covered=new Set();
for(let fixture=1;fixture<100&&rows<3;fixture++){
 const s=api.core.newRehearsal(0);Object.assign(s,{id:fixture,opp:fixture%11+1});api.select(s);
 const frames=api.frames();
 for(const f of frames){
  const k=f.overhead?"Innkast":f.headDelivery?"Heading":f.finish==="save"?"Redning":"";
  if(!k||covered.has(k))continue;covered.add(k);
  const a=f.overhead?f.start+.01:f.end-.10,b=f.overhead?f.start+(f.end-f.start)*.40:f.end+.03;
  for(const [j,t] of [a,b].entries()){api.draw(cv,t);g.drawImage(cv,480*j,330*rows);g.fillStyle="#13231c";g.fillRect(480*j,330*rows+310,480,20);g.fillStyle="#f2f1e2";g.font="13px Arial";g.fillText(k+"  ·  R"+fixture+"  ·  "+t.toFixed(2)+" s",480*j+8,330*rows+325)}
  rows++;if(rows===3)break;
 }
}
fs.writeFileSync(path.join(__dirname,"contacts.png"),gallery.toBuffer("image/png"));console.log([...covered]);
