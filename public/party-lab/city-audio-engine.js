/* KEKIP City: approved audio playback only. No synthesis or auto-start. */
(function(root){
'use strict';
const buses=['music','ambience','effects','ui'],defaults=Object.freeze({master:.65,music:.45,ambience:.35,effects:.55,ui:.45,muted:false});
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),num=(x,d)=>typeof x==='number'&&Number.isFinite(x)?x:d;
function attenuation(distance,near=2,far=18){near=Math.max(0,num(near,2));far=Math.max(near+.01,num(far,18));return Math.pow(1-clamp((Math.max(0,num(distance,Infinity))-near)/(far-near)),2)}
function sanitizeSettings(input){const out={...defaults};for(const k of ['master',...buses])out[k]=clamp(num(input?.[k],defaults[k]));out.muted=input?.muted===true;return out}
// Resolve only approved local asset IDs to verified content-addressed CDN paths.
// No same-origin fallback: a missing or unavailable sound must stay silent.
const cdnOrigin='https://kekip-assets.pages.dev';
const audioPath=/^\/party-lab\/audio\/[a-zA-Z0-9_/-]+\.(ogg|mp3|wav|m4a|webm)$/;
function createAudioCdnResolver(fetcher,now=()=>Date.now()){
 let manifestPromise=null,retryAt=0;
 return async function resolveAudio(src,expectedSha){
  if(expectedSha!==undefined&&(typeof expectedSha!=='string'||!/^[a-f0-9]{64}$/.test(expectedSha)))throw Error('Invalid approved audio hash');
  if(typeof src!=='string'||!audioPath.test(src))throw Error('Unapproved audio path');
  if(!manifestPromise){
   if(now()<retryAt)throw Error('Audio CDN manifest temporarily unavailable');
   manifestPromise=Promise.resolve().then(async()=>{
    const r=await fetcher(cdnOrigin+'/media-manifest.json',{mode:'cors',credentials:'omit',cache:'no-cache'});
    if(!r.ok)throw Error('Audio CDN manifest HTTP '+r.status);
    const m=await r.json();if(m?.version!==1||!m.files||typeof m.files!=='object')throw Error('Invalid audio CDN manifest');
    return m.files;
   }).catch(e=>{manifestPromise=null;retryAt=now()+30000;throw e});
  }
  const files=await manifestPromise;
  const a=Object.hasOwn(files,src)?files[src]:null;
  if(!a||typeof a.sha256!=='string'||!/^[a-f0-9]{64}$/.test(a.sha256)||a.url!=='/media-v1/'+a.sha256+src||!Number.isSafeInteger(a.size)||a.size<=0||a.size>25*1024*1024)throw Error('Audio not published on CDN: '+src);
  if(expectedSha!==undefined&&a.sha256!==expectedSha)throw Error('Approved audio hash mismatch: '+src);
  return cdnOrigin+a.url;
 };
}
function create(manifest={},options={}){
 const resolveAudio=createAudioCdnResolver((...args)=>root.fetch(...args));
 const assets=new Map();for(const [id,a] of Object.entries(manifest||{})){if(a?.approved===true&&typeof a.src==='string'&&/^\/party-lab\/audio\/[a-zA-Z0-9_/-]+\.(ogg|mp3|wav|m4a|webm)$/.test(a.src)&&buses.includes(a.bus))assets.set(id,{src:a.src,bus:a.bus,volume:clamp(num(a.volume,1)),loop:a.loop===true,sha256:a.sha256})}
 const key='kekip-city-audio-settings-v1';let settings=sanitizeSettings();try{settings=sanitizeSettings(JSON.parse(root.localStorage.getItem(key)||'{}'))}catch{}
 let ctx,master,disposed=false,paused=false,unlocking=null,listener={x:0,z:0},epoch=0;
 const nodes=new Map(),layers=new Map(),pendingLayers=new Map(),retiring=new Set(),voices=new Set(),cache=new Map(),downloads=new Map(),cooldowns=new Map(),variants=new Map();
 const limit=Math.max(1,Math.min(24,Math.floor(num(options.maxVoices,12)))),maxBytes=12*1024*1024;
 let cacheBytes=0;
 const report=e=>{try{options.onError?.(e)}catch{}};
 function ramp(param,to,seconds=.08){const t=ctx.currentTime,d=clamp(num(seconds,.08),0,8);if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(t);else{const v=param.value;param.cancelScheduledValues(t);param.setValueAtTime(v,t)}if(d) param.linearRampToValueAtTime(to,t+d);else param.setValueAtTime(to,t)}
 function apply(){if(!ctx||disposed)return;ramp(master.gain,settings.muted?0:settings.master);for(const k of buses)ramp(nodes.get(k).gain,settings[k])}
 function setSettings(patch){settings=sanitizeSettings({...settings,...patch});try{root.localStorage.setItem(key,JSON.stringify(settings))}catch{}apply();return {...settings}}
 async function unlock(){if(disposed)return false;if(unlocking)return unlocking;unlocking=(async()=>{try{if(!ctx){const C=root.AudioContext||root.webkitAudioContext;if(!C)return false;ctx=new C();master=ctx.createGain();master.gain.value=settings.muted?0:settings.master;if(ctx.createDynamicsCompressor){const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-8;limiter.knee.value=4;limiter.ratio.value=16;limiter.attack.value=.003;limiter.release.value=.16;master.connect(limiter);limiter.connect(ctx.destination)}else master.connect(ctx.destination);for(const k of buses){const n=ctx.createGain();n.gain.value=settings[k];n.connect(master);nodes.set(k,n)}}if(ctx.state!=='running')await ctx.resume();return !disposed&&ctx.state==='running'}catch(e){report(e);return false}})();try{return await unlocking}finally{unlocking=null}}
 const ready=()=>!disposed&&!paused&&ctx?.state==='running';
 function destroy(l){if(!l||l.dead)return;l.dead=true;root.clearTimeout(l.timer);retiring.delete(l);l.media.pause();l.media.removeAttribute('src');l.media.load();try{l.source.disconnect();l.gain.disconnect();l.pan?.disconnect()}catch{}}
 function retire(l,fade){if(!l)return;if(!fade){destroy(l);return}retiring.add(l);ramp(l.gain.gain,0,fade);l.timer=root.setTimeout(()=>destroy(l),fade*1000+100)}
 function toPosition(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:p.x,z:p.z,near:num(p.near,2),far:num(p.far,18)}:null}
 function spatial(v,fade=.07){const p=v.position,dx=p?p.x-listener.x:0,dz=p?p.z-listener.z:0;const g=p?attenuation(Math.hypot(dx,dz),p.near,p.far):1;ramp(v.gain.gain,v.volume*g,fade);if(v.pan)ramp(v.pan.pan,p?clamp(dx/Math.max(1,p.far),-1,1):0,fade)}
 function setListener(x,z){x=num(x,0);z=num(z,0);if(listener.x===x&&listener.z===z)return;listener={x,z};if(!ready())return;for(const v of voices)if(v.position)spatial(v);for(const l of layers.values())if(l.position)spatial(l)}
 function wire(source,gain,bus,position){const pan=position&&ctx.createStereoPanner?ctx.createStereoPanner():null;source.connect(gain);if(pan){gain.connect(pan);pan.connect(nodes.get(bus))}else gain.connect(nodes.get(bus));return pan}
 async function setLayer(slot,id,opt={}){
  if(!ready()||typeof slot!=='string'||!slot||slot.length>64)return false;
  const a=assets.get(id);if(!a||!['music','ambience'].includes(a.bus))return false;
  const old=layers.get(slot);if(old?.id===id&&!old.dead&&!old.media.paused)return true;
  if(!old&&!pendingLayers.has(slot)&&layers.size+pendingLayers.size>=8)return false;
  const prior=pendingLayers.get(slot);if(prior)destroy(prior);
  const fade=clamp(num(opt.fade,1.5),0,8),media=new root.Audio();media.preload='auto';media.crossOrigin='anonymous';media.loop=opt.loop??a.loop;
  let l;try{const source=ctx.createMediaElementSource(media),gain=ctx.createGain(),position=toPosition(opt.position);gain.gain.value=0;const pan=wire(source,gain,a.bus,position);l={id,media,source,gain,pan,position,volume:a.volume*clamp(num(opt.volume,1)),dead:false,timer:null};pendingLayers.set(slot,l);const cdnSrc=await resolveAudio(a.src,a.sha256);if(!ready()||pendingLayers.get(slot)!==l||l.dead){destroy(l);return false}media.src=cdnSrc;await media.play();if(!ready()||pendingLayers.get(slot)!==l||l.dead){destroy(l);return false}
   pendingLayers.delete(slot);layers.set(slot,l);spatial(l,fade);retire(old,fade);
   const finish=()=>{if(layers.get(slot)===l)layers.delete(slot);destroy(l)};media.addEventListener('ended',finish,{once:true});media.addEventListener('error',()=>{finish();report(Error('Audio layer failed: '+id))},{once:true});return true
  }catch(e){if(l){if(pendingLayers.get(slot)===l)pendingLayers.delete(slot);destroy(l)}else{media.pause();media.removeAttribute('src')}if(!disposed)report(e);return false}
  finally{if(l&&pendingLayers.get(slot)===l&&l.dead)pendingLayers.delete(slot)}
 }
 function stopLayer(slot,fade=1){const p=pendingLayers.get(slot);pendingLayers.delete(slot);destroy(p);const l=layers.get(slot);layers.delete(slot);retire(l,clamp(num(fade,1),0,8))}
 async function bufferFor(id,a){
  if(cache.has(id)){const item=cache.get(id);cache.delete(id);cache.set(id,item);return item.buffer}
  if(downloads.has(id))return downloads.get(id).promise;if(downloads.size>=4)return null;
  const controller=new root.AbortController(),entry={controller};downloads.set(id,entry);
  entry.promise=(async()=>{try{const cdnSrc=await resolveAudio(a.src,a.sha256);if(disposed||controller.signal.aborted)return null;const r=await root.fetch(cdnSrc,{signal:controller.signal,mode:'cors',credentials:'omit'});if(!r.ok)throw Error('Audio HTTP '+r.status);if(Number(r.headers.get('content-length'))>maxBytes)throw Error('Audio too large');const data=await r.arrayBuffer();if(data.byteLength>maxBytes||disposed)return null;const buffer=await ctx.decodeAudioData(data),bytes=buffer.length*buffer.numberOfChannels*4;if(buffer.duration>30||bytes>maxBytes||disposed)return null;while(cache.size&&(cacheBytes+bytes>24*1024*1024||cache.size>=24)){const first=cache.keys().next().value;cacheBytes-=cache.get(first).bytes;cache.delete(first)}cache.set(id,{buffer,bytes});cacheBytes+=bytes;return buffer}catch(e){if(!disposed&&!controller.signal.aborted)report(e);return null}finally{downloads.delete(id)}})();return entry.promise
 }
 function endVoice(v){if(!voices.delete(v))return;try{v.source.stop()}catch{}try{v.source.disconnect();v.gain.disconnect();v.pan?.disconnect()}catch{}}
 async function play(id,opt={}){
  if(!ready()||settings.muted)return false;const a=assets.get(id);if(!a||!['effects','ui'].includes(a.bus))return false;const position=toPosition(opt.position);if(position&&!attenuation(Math.hypot(position.x-listener.x,position.z-listener.z),position.near,position.far))return false;
  const k=id+':'+String(opt.emitter||'local').slice(0,64),now=ctx.currentTime;if(now-(cooldowns.get(k)??-Infinity)<clamp(num(opt.cooldown,.09),0,10))return false;cooldowns.set(k,now);if(cooldowns.size>256)cooldowns.delete(cooldowns.keys().next().value);
  const e=epoch,b=await bufferFor(id,a);if(!b||!ready()||e!==epoch||settings.muted)return false;
  // Movement during decode can put the source outside hearing range.
  if(position&&!attenuation(Math.hypot(position.x-listener.x,position.z-listener.z),position.near,position.far))return false;
  if(voices.size>=limit){if(opt.priority!==true)return false;endVoice(voices.values().next().value)}
  const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=wire(source,gain,a.bus,position),v={source,gain,pan,position,volume:a.volume*clamp(num(opt.volume,1))};source.buffer=b;spatial(v,0);voices.add(v);source.onended=()=>endVoice(v);try{source.start();return true}catch(e){endVoice(v);report(e);return false}
 }
 function playVariant(group,ids,opt={}){const valid=[...new Set(Array.isArray(ids)?ids:[])].filter(id=>assets.has(id));if(!valid.length)return Promise.resolve(false);const k=String(group).slice(0,64)+':'+String(opt.emitter||'local').slice(0,64);const previous=variants.get(k);const pool=valid.length>1?valid.filter(id=>id!==previous):valid;const chosen=pool[Math.floor(Math.random()*pool.length)];variants.set(k,chosen);if(variants.size>256)variants.delete(variants.keys().next().value);return play(chosen,opt)}
 async function suspend(){paused=true;epoch++;for(const v of [...voices])endVoice(v);for(const l of pendingLayers.values())destroy(l);pendingLayers.clear();for(const l of [...retiring])destroy(l);for(const l of layers.values())destroy(l);layers.clear();if(ctx?.state==='running')try{await ctx.suspend()}catch(e){report(e)}}
 async function resume(){if(!await unlock())return false;paused=false;for(const l of layers.values())try{await l.media.play()}catch(e){report(e)}return true}
 async function dispose(){if(disposed)return;disposed=true;epoch++;for(const d of downloads.values())d.controller.abort();for(const v of [...voices])endVoice(v);for(const l of [...layers.values(),...pendingLayers.values(),...retiring])destroy(l);layers.clear();pendingLayers.clear();cache.clear();cacheBytes=0;cooldowns.clear();variants.clear();if(ctx)try{await ctx.close()}catch{}}
 return Object.freeze({unlock,getSettings:()=>({...settings}),setSettings,setListener,setLayer,stopLayer,play,playVariant,suspend,resume,dispose,has:id=>assets.has(id)})
}
root.KEKIPCityAudio=Object.freeze({create,createAudioCdnResolver,attenuation,sanitizeSettings,defaults});
})(typeof window!=='undefined'?window:globalThis);

