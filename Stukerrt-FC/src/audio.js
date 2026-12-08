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
