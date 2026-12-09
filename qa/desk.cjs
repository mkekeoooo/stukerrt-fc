const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../Stukerrt-FC/src");
// This suite asserts input, DOM state and scheduling at several refresh rates.
// The browser and visual-soak suites exercise the pixel renderer.
function createCanvas(width,height){
 const noop=()=>{},gradient=()=>({addColorStop:noop});
 const context=new Proxy({measureText:t=>({width:String(t).length*9}),createLinearGradient:gradient,createRadialGradient:gradient},
  {get:(target,key)=>target[key]??noop});
 return {width,height,getContext:()=>context,toDataURL:()=>"data:image/png;base64,"};
}
function documentTree(){
 let doc;
 const prop=k=>k.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
 class El{
  constructor(tag,attrs={},parent=null){
   this.tag=tag;this.attrs=attrs;this.parent=parent;this.children=[];this.dataset={};this.listeners={};this.style={setProperty:(k,v)=>this.style[k]=v};this.ownerDocument=doc;
   this._text="";this._html="";this.hidden=Object.hasOwn(attrs,"hidden");this.open=false;this.value=attrs.value||"";this.id=attrs.id||"";this.className=attrs.class||"";
   this.clientWidth=tag==="canvas"||this.id==="stadium"?640:800;this.clientHeight=tag==="canvas"||this.id==="stadium"?405:600;
   for(const [a,v] of Object.entries(attrs))if(a.startsWith("data-"))this.dataset[prop(a.slice(5))]=v;
   const classes=()=>this.className.split(/\s+/).filter(Boolean);
   this.classList={contains:c=>classes().includes(c),toggle:(c,v)=>{const s=new Set(classes());if(v===undefined)v=!s.has(c);if(v)s.add(c);else s.delete(c);this.className=[...s].join(" ");return v},add:c=>this.classList.toggle(c,true),remove:c=>this.classList.toggle(c,false)};
  }
  get textContent(){return this._text+this.children.map(c=>c.textContent).join("")} set textContent(t){this._text=String(t);this.children=[]}
  get innerHTML(){return this._html} set innerHTML(t){this._html=String(t);this.children=[];this._text="";this.parse(this._html)}
  parse(html){
   const stack=[this],bits=html.match(/<[^>]+>|[^<]+/g)||[];
   for(const bit of bits){const parent=stack.at(-1);
    if(bit.startsWith("</")){if(stack.length>1)stack.pop();continue}
    if(!bit.startsWith("<")){parent._text+=bit;continue}
    const m=bit.match(/^<([a-z0-9]+)/i);if(!m)continue;
    const tag=m[1].toLowerCase(),attrs={};
    for(const a of bit.slice(m[0].length,-1).matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))attrs[a[1]]=a[2]??a[3]??a[4]??"";
    const e=new El(tag,attrs,parent);parent.children.push(e);
    if(tag==="canvas"){
     const c=createCanvas(Number(attrs.width)||8,Number(attrs.height)||8);e.canvas=c;
     e.getContext=k=>{const pen=c.getContext(k);pen.reset();return pen};
     for(const k of ["width","height"])Object.defineProperty(e,k,{get:()=>c[k],set:v=>c[k]=v});
    }
    if(!["input","img","br","hr","meta","link","source"].includes(tag)&&!bit.endsWith("/>"))stack.push(e);
    if(tag==="option"&&parent.tag==="select"&&(!parent.value||Object.hasOwn(attrs,"selected")))parent.value=e.value;
   }
  }
  match(s){
   if(s.startsWith("#"))return this.id===s.slice(1);if(s.startsWith("."))return this.classList.contains(s.slice(1));
   const a=s.match(/^\[([\w-]+)(?:(\^?=)["']?([^\]"']+)["']?)?\]$/);
   if(a){const v=this.attrs[a[1]];return v!==undefined&&(!a[2]||(a[2]==="^="?v.startsWith(a[3]):v===a[3]))}
   return this.tag===s;
  }
  querySelectorAll(s){const out=[];for(const c of this.children){if(c.match(s))out.push(c);out.push(...c.querySelectorAll(s))}return out}
  querySelector(s){return this.querySelectorAll(s)[0]||null}
  setAttribute(k,v){this.attrs[k]=String(v)}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
  scrollIntoView(){} focus(){} appendChild(el){this.children.push(el)}
  getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight,left:0,top:0}}
 }
 doc={body:null,hidden:false,activeElement:null,querySelector:s=>doc.body.querySelector(s),querySelectorAll:s=>doc.body.querySelectorAll(s),getElementById:s=>doc.body.querySelector("#"+s),createElement:s=>s==="canvas"?createCanvas(8,8):new El(s),addEventListener(){}};
 doc.body=new El("body");doc.body.innerHTML='<div id="app"></div>';return doc;
}
function setup(output=false,remote=false){
 let clock=1800000000000;const epoch=clock,doc=documentTree(),scheduled=[],idle=[];
 const feeds=[];
 if(remote){const previous=doc.querySelector,core=require(path.join(root,"core.js")),initial=core.newRehearsal(epoch);doc.querySelector=s=>s.includes('meta[name="sfc-local-host"]')?{content:"local"}:previous(s);const holder=doc.createElement("script");holder.id="sfc-initial";holder.textContent=JSON.stringify({host:"alpha",revision:0,state:initial,botStatus:"Twitch tilkoblet"});doc.body.appendChild(holder)}
 const win={devicePixelRatio:1,addEventListener(){},scrollTo(){}};
 const engine=new Map(),storage={getItem:k=>engine.get(k)||null,setItem:(k,v)=>engine.set(k,v)};
 const FakeDate=class extends Date{constructor(...a){super(...(a.length?a:[clock]))}static now(){return clock}};
 const source=["matchday","openplay","report","reserves","core","match","goals","stadium","cards","crests","posters","analysis","clubhouse","training","attack-drill","attack-training","browser-store","audio","studio"].map(name=>fs.readFileSync(path.join(root,name+".js"),"utf8")).join("\n");
 const sandbox={document:doc,window:win,localStorage:storage,URLSearchParams,location:{search:"",pathname:output?"/obs":"/studio",origin:"http://example.test",reload:()=>{win.reloaded=true}},performance:{timeOrigin:epoch,now:()=>clock-epoch},Date:FakeDate,console,
  EventSource:class{constructor(url){this.url=url;feeds.push(this)}close(){this.closed=true}},requestAnimationFrame:()=>1,requestIdleCallback:f=>{idle.push(f);return 1},setInterval:f=>scheduled.push(f),setTimeout:()=>1,clearTimeout(){},matchMedia:()=>({matches:false}),ResizeObserver:class{observe(){}}
 };
 const api=vm.runInNewContext(source+";({draw:drawNow,animate,paint:()=>lastFrame,action:runAction,chat:tryChat,state:()=>state,apply:acceptPacket,sfc:SFC,report:refreshAnalysis})",sandbox);
 return {doc,api,engine,feeds,displayAt:ms=>{clock=epoch+ms;api.animate(ms)},el:id=>doc.getElementById(id),tick(ms){clock+=ms;scheduled.forEach(f=>f());idle.splice(0).forEach(f=>f());api.draw()}};
}
(async()=>{
 for(const output of [false,true]){
  const {doc,api,engine,el,tick}=setup(output),s=api.state();
  assert.equal(s.phase,"spill");assert.equal(el("tv-clock").textContent,"00:00");assert(el("match-canvas"));
  assert.equal(doc.querySelectorAll("[data-action]").filter(b=>/clip-|replay|^speed$|chance-/.test(b.dataset.action)).length,0);
  assert(!el("scrub"));assert(!el("analysis-bug"));tick(1600);assert.equal(el("tv-clock").textContent,"00:48");
  if(!output){
   await api.action("cam-tactics");assert.equal(doc.body.dataset.camera,"tactics");await api.action("cam-tv");
   await api.chat("!signer Kant");const viewer=Object.values(s.people)[0];assert(viewer);
   await api.action("admin-pause");const stopped=el("tv-clock").textContent;tick(4500);assert.equal(el("tv-clock").textContent,stopped);await api.action("admin-pause");
   el("match-analysis").open=true;api.report();assert(el("report-content").innerHTML.includes("Skudd"));
   await api.action("analysis-players");assert(el("report-content").innerHTML.includes("Spiller"));await api.action("analysis-pitch");
   await api.action("tab-admin");assert.equal(el("admin-panel").hidden,false);
   await api.action("demo-half");assert.equal(s.phase,"pause");assert.equal(el("tv-clock").textContent,"45:00");
   await api.chat("!offensiv");await api.action("end-half");assert.equal(s.phase,"spill");assert.equal(s.tactic,"Offensiv");
   await api.action("admin-finish");assert.equal(s.phase,"slutt");assert.equal(el("next-demo").hidden,false);
   await api.action("analysis-moves");assert(!el("move-choice").hidden);
   const chances=s.lastReport.chances;assert(chances.length>=2);
   const picked=chances.find(c=>c.move.length>=2);assert(picked);
   el("move-choice").value=picked.key;el("move-choice").listeners.change[0]({target:el("move-choice")});
   assert(el("report-content").innerHTML.includes(picked.shooter));
   await api.action("move-step-0");
   assert.equal(el("report-content").querySelector('[data-action="move-step-0"]').attrs["aria-pressed"],"true");
   assert(el("report-content").querySelectorAll("[data-move-line]")[0].classList.contains("is-active"));
   await api.action("analysis-pitch");assert(el("report-content").innerHTML.includes("Keeperduellen"));
   await api.action("admin-next");assert.equal(s.phase,"spill");assert.equal(el("tv-clock").textContent,"00:00");tick(100);
   assert(engine.has(api.sfc.roomKey));
  }else{
   tick(88400);assert.equal(s.phase,"pause");assert.equal(el("tv-clock").textContent,"45:00");tick(35000);assert.equal(s.phase,"spill");tick(90000);assert.equal(s.phase,"slutt");assert(el("next-demo").hidden);
  }
  console.log(output?"OBS output":"Studio","entry point, clock, halftime, final, replay removal verified");
 }
 for(const hz of [30,60,120,144,165,240]){
  const {displayAt,api,el}=setup();let paints=0;
  for(let i=0;i<2*hz;i++){const t=1000*i/hz;displayAt(t);if(api.paint()===t)paints++}
  assert.equal(paints,2*hz,"missed foreground refreshes at "+hz+" Hz");assert.equal(el("tv-clock").textContent,"00:59");
  console.log("Presented",paints,"callbacks at",hz,"Hz");
 }
 for(const output of [false,true]){
  const {feeds,api,el,tick}=setup(output,true),live=api.state(),feed=feeds[0];assert(feed.url.includes("clock=1"));const base=live.stamp;
  const send=p=>feed.onmessage({data:JSON.stringify(p)}),snapshot=api.sfc.clone(live);
  tick(4500);assert.equal(el("tv-clock").textContent,"02:15");
  send({host:"alpha",revision:3,clock:{id:live.id,minute:2,stamp:base+4000}});tick(0);assert.equal(el("tv-clock").textContent,"02:15");
  send({host:"alpha",revision:2,state:snapshot});assert.equal(api.state().minute,2);
  send({host:"old",revision:400,clock:{id:live.id,minute:29,stamp:base}});assert.equal(api.state().minute,2);
  send({host:"alpha",revision:5,clock:{id:99,minute:29,stamp:base}});assert.equal(api.state().minute,2);
  snapshot.paused=true;snapshot.minute=3;snapshot.offset=500;send({host:"alpha",revision:6,state:snapshot,botStatus:"Twitch tilkoblet"});tick(3000);assert.equal(el("tv-clock").textContent,"03:15");
  feed.onerror();feed.onopen();assert.equal(el("link-state").textContent,"Twitch tilkoblet");
  const next=api.sfc.newRehearsal(base+7500);send({host:"beta",revision:0,state:next});tick(0);
  if(output)assert.equal(el("tv-clock").textContent,"00:00");else assert(feed.closed);
  console.log(output?"Remote OBS":"Remote desk","delayed, duplicate, foreign and reconnect packets verified");
 }
})().catch(err=>{console.error(err);process.exitCode=1});
