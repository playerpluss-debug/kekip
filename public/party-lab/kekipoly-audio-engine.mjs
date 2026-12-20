import {audioEvents} from './kekipoly-audio/catalog.mjs?v=assets2';
const assetURL=file=>new URL('./kekipoly-audio/'+file,import.meta.url).href;
const halls={2:'color',5:'luck',6:'glass',7:'balance',8:'ice'};
const common=['board:click','board:turn','board:next','board:count','board:hit','board:reveal','board:go','board:note'];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
export function sceneAudio(kind,region=3){
 region=Number.isInteger(region)&&region>=0&&region<6?region:3;
 if(kind===0||kind===9)return {music:kind===9?'music:chaos':'music:region:'+region,air:'amb:region:'+region,bell:[3,5].includes(region)?'amb:bell:'+region:null};
 if(kind===11)return {music:'music:balance',air:'amb:region:0',bell:null};
 if(kind===12)return {music:'music:ice',air:'amb:balance',bell:null};
 if(kind===10)return {music:'music:finish',air:null,bell:null};
 const hall=halls[kind];return {music:hall?'music:'+hall:null,air:hall?'amb:'+hall:null,bell:null};
}
export function scenePreload(kind,region=3){
 if(kind===11)return ['glass:fall','color:ok','board:gain','glass:land','ice:crack','glass:respawn','ice:push'];
 if(kind===12)return ['balance:final','ice:hit','balance:wave','ice:kill','glass:break','luck:safe','glass:respawn','ice:push'];
 const hall=halls[kind];
 if(hall)return Object.keys(audioEvents).filter(k=>k.startsWith(hall+':'));
 return [...common,'board:step:'+region,'board:gain','board:crown'];
}
export function createAssetMixer({Context=globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.window?.AudioContext,AudioClass=globalThis.Audio,fetcher=globalThis.fetch,levels={music:.18,air:.20,fx:.65},clock=()=>Date.now()}={}){
 let ctx=null,master=null,muted=false,disposed=false,current={music:null,air:null},generation=0,loading=0,decodedBytes=0;
 const buses={},beds={},voices=new Map(),cache=new Map(),epochs=new Map(),channelEpochs=new Map(),last=new Map(),queue=[];
 const silent=()=>disposed||muted||!!globalThis.document?.hidden;
 // The cache is scoped to a single game mount. Limit decoded PCM memory, not compressed downloads.
 const MAX_PCM=24*1024*1024;
 function trim(){
  for(const [file,entry] of cache){
   if(decodedBytes<=MAX_PCM)break;
   if(!entry.ready)continue;
   cache.delete(file);decodedBytes-=entry.bytes;
  }
 }
 function pump(){
  while(!disposed&&loading<4&&queue.length){
   const entry=queue.shift();loading++;
   Promise.resolve().then(async()=>{
    const response=await fetcher(assetURL(entry.file));
    if(!response.ok)throw Error('audio HTTP '+response.status);
    const data=await ctx.decodeAudioData(await response.arrayBuffer());
    if(disposed)return null;
    entry.ready=true;entry.bytes=(data.length||0)*(data.numberOfChannels||1)*4;
    decodedBytes+=entry.bytes;trim();return data;
   }).then(entry.resolve,()=>{cache.delete(entry.file);entry.resolve(null)}).finally(()=>{loading--;pump()});
  }
 }
 function buffer(file,urgent=false){
  let entry=cache.get(file);
  if(entry){
   cache.delete(file);cache.set(file,entry);
   if(urgent){const n=queue.indexOf(entry);if(n>0){queue.splice(n,1);queue.unshift(entry)}}
   return entry.promise;
  }
  entry={file,ready:false,bytes:0};
  entry.promise=new Promise(resolve=>entry.resolve=resolve);
  cache.set(file,entry);
  if(urgent)queue.unshift(entry);else queue.push(entry);
  pump();return entry.promise;
 }
 function preload(ids){
  if(!ctx||silent()||!levels.fx)return;
  for(const id of ids){const asset=audioEvents[id];if(asset&&queue.length<18)buffer(asset.file)}
 }
 function stop(owner,channel){
  if(owner)epochs.set(owner,(epochs.get(owner)||0)+1);
  else if(channel)channelEpochs.set(channel,(channelEpochs.get(channel)||0)+1);
  else{generation++;last.clear()}
  for(const [node,v] of voices){
   if(owner&&v.owner!==owner||channel&&v.channel!==channel)continue;
   try{node.stop()}catch{}voices.delete(node);
  }
 }
 function syncBed(channel){
  const b=beds[channel];if(!b)return;
  const id=current[channel],asset=audioEvents[id];
  if(b.id!==id){
   b.audio.pause();b.audio.removeAttribute('src');b.audio.load();b.id=id;
   b.gain.gain.value=asset?.gain??1;
   if(asset)b.audio.src=assetURL(asset.file);
   else{b.audio.removeAttribute('src');b.audio.load()}
  }
  if(!asset||silent()||!levels[channel]||ctx?.state!=='running'){b.audio.pause();return}
  if(b.audio.paused)b.audio.play().catch(()=>{});
 }
 function sync(){
  if(silent())stop();
  else{if(!levels.fx)stop(null,'fx');if(!levels.air)stop(null,'air')}
  if(ctx)for(const k of Object.keys(buses))buses[k].gain.setTargetAtTime(silent()?0:levels[k],ctx.currentTime,.03);
  syncBed('music');syncBed('air');
 }
 function unlock(){
  if(disposed||!Context)return false;
  try{
   if(!ctx){
    ctx=new Context();master=ctx.createGain();master.gain.value=.72;
    if(ctx.createDynamicsCompressor){
     const limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=7;master.connect(limit);limit.connect(ctx.destination);
    }else master.connect(ctx.destination);
    for(const k of Object.keys(levels)){buses[k]=ctx.createGain();buses[k].gain.value=0;buses[k].connect(master)}
    if(AudioClass&&ctx.createMediaElementSource)for(const k of ['music','air']){
     const audio=new AudioClass(),gain=ctx.createGain();
     audio.loop=true;audio.preload='none';ctx.createMediaElementSource(audio).connect(gain);gain.connect(buses[k]);beds[k]={audio,gain,id:null};
    }
   }
   if(ctx.state==='suspended')ctx.resume().then(sync).catch(()=>{});
   sync();return true;
  }catch{return false}
 }
 function play(id,{owner='board',channel='fx',rate=1,limit=0,fadeOut=false,volume=1,maxDelay=1200}={}){
  // Long tracks may only play through syncBed, never as untracked effect voices.
  if(typeof id!=='string'||id.startsWith('music:'))return false;
  const asset=audioEvents[id];
  if(!asset||silent()||!ctx||ctx.state!=='running'||!levels[channel]||!buses[channel])return false;
  const now=clock(),catchSound=owner==='fishing:catch';
  const key=catchSound?owner:owner+':'+id,min=catchSound?180:id.startsWith('board:step:')?200:90;
  if(now-(last.get(key)??-Infinity)<min||voices.size>=18||queue.length>=25)return false;
  if(catchSound)stop(owner);
  last.set(key,now);
  const gen=generation,epoch=epochs.get(owner)||0,chEpoch=channelEpochs.get(channel)||0;
  buffer(asset.file,true).then(data=>{
   if(!data||silent()||clock()-now>maxDelay||gen!==generation||epoch!==(epochs.get(owner)||0)||chEpoch!==(channelEpochs.get(channel)||0)||!levels[channel]||ctx.state!=='running'||voices.size>=18)return;
   try{
    const node=ctx.createBufferSource(),gain=ctx.createGain();
    node.buffer=data;node.playbackRate.value=clamp(rate,.5,2);
    gain.gain.value=(asset.gain??1)*clamp(volume,0,1);
    node.connect(gain);gain.connect(buses[channel]);voices.set(node,{owner,channel});
    node.onended=()=>{voices.delete(node);node.disconnect();gain.disconnect()};
    if(limit){
     const duration=Math.min(data.duration,limit);
     if((catchSound||fadeOut)&&gain.gain.linearRampToValueAtTime){
      const end=ctx.currentTime+duration/node.playbackRate.value;
      gain.gain.setValueAtTime(gain.gain.value,Math.max(ctx.currentTime,end-.045));
      gain.gain.linearRampToValueAtTime(0,end);
     }
     node.start(0,0,duration);
    }else node.start();
   }catch{}
  });
  return true;
 }
 function scene(next){current=next;syncBed('music');syncBed('air')}
 function dispose(){
  if(disposed)return;disposed=true;stop();
  for(const b of Object.values(beds)){b.audio.pause();b.audio.removeAttribute('src');b.audio.load()}
  for(const job of queue.splice(0))job.resolve(null);
  cache.clear();ctx?.close().catch(()=>{});
 }
 // Short procedural warnings use the same FX bus, owner stop and voice limit as assets.
 function cue(owner,kind){
  if(!ctx?.createOscillator||silent()||!levels.fx||ctx.state!=='running'||voices.size>=15)return false;
  const at=ctx.currentTime,key=owner+'-'+kind;
  if(at-(last.get(key)??-2)<.45)return false;
  last.set(key,at);
  const tones={horn:[[350,345,.26],[440,435,.27]],brake:[[970,240,.35],[1090,285,.31]],growl:[[108,44,.65],[90,52,.58]],roar:[[144,41,.84],[121,54,.76]]};
  for(const [start,end,length] of tones[kind]||[]){
   const node=ctx.createOscillator(),gain=ctx.createGain();
   node.type=kind==='horn'?'triangle':'sawtooth';
   node.frequency.setValueAtTime(start,at);node.frequency.exponentialRampToValueAtTime(end,at+length);
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(kind==='brake'?.018:.069,at+.035);gain.gain.exponentialRampToValueAtTime(.0001,at+length);
   node.connect(gain);gain.connect(buses.fx);voices.set(node,{owner,channel:'fx'});node.onended=()=>voices.delete(node);
   node.start(at);node.stop(at+length);
  }
  return true;
 }
 return {unlock,play,cue,preload,scene,stop,sync,dispose,
  setMuted(v){if(muted!==!!v){muted=!!v;sync()}},
  setLevel(k,v){if(k in levels&&Number.isFinite(v)&&levels[k]!==v){levels[k]=clamp(v,0,1);sync()}},levels};
}
export function hallSamples(name,Context){
 let privateMixer=null,mixer=null;const owner='hall:'+name;
 const warm=()=>Object.keys(audioEvents).filter(k=>k.startsWith(name+':'));
 function unlock(){
  const shared=globalThis.kekipolyAssetMixer?.();
  if(shared){if(privateMixer){privateMixer.dispose();privateMixer=null}mixer=shared}
  else{mixer=privateMixer??=createAssetMixer({Context});mixer.unlock();mixer.preload(warm())}
  return !!mixer;
 }
 return {unlock,play(kind,options={}){if(globalThis.kekipolyFx===0)return false;return mixer?.play(name+':'+kind,{owner,...options})??false},stop(){mixer?.stop(owner)},dispose(){mixer?.stop(owner);privateMixer?.dispose();mixer=null;privateMixer=null}};
}
