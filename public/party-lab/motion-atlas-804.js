'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionAtlas804=api;})(globalThis,()=>{
 const dirs=new Set(['front','back','left','right']),modes=new Set(['idle','walk','run']);
 const mod=(x,n)=>((x%n)+n)%n;
 // Eight screen-space sectors, with optional angular hysteresis. This does not
 // enable diagonal rendering until real assets are registered by the adapter.
 const compass=Object.freeze(['right','front-right','front','front-left','left','back-left','back','back-right']);
 function heading8(x,y,previous=null,hysteresis=0.08){
  if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)<1e-5)return compass.includes(previous)?previous:'front';
  const angle=Math.atan2(y,x),step=Math.PI/4,index=mod(Math.round(angle/step),8),prior=compass.indexOf(previous);
  const margin=Number.isFinite(hysteresis)?Math.max(0,Math.min(step/2,hysteresis)):0;
  if(prior>=0&&Math.abs(mod(angle-prior*step+Math.PI,2*Math.PI)-Math.PI)<=step/2+margin)return previous;
  return compass[index];
 }
 // Standing locomotion only. Social and furniture-specific poses keep their exact renderer.
 function frame(character,lookKey,state,local=false){
  if(!['gece','golge'].includes(character)||typeof lookKey!=='string'||!lookKey||!dirs.has(state?.dir)||!modes.has(state?.mode)||state.pose!=='stand'||state.emote||state.holding||state.effect||!Number.isFinite(state.phase)||!Number.isFinite(state.age))return null;
  const idle=state.mode==='idle',steps=idle?8:16,index=idle?Math.floor(mod(state.age,4)*steps/4):Math.floor(mod(state.phase,1)*steps),phase=idle?0:index/steps,age=idle?index*4/steps:phase/(state.mode==='run'?2.1:1.25),width=local?400:320,height=local?338:270;
  return {character,key:JSON.stringify([character,lookKey,state.dir,state.mode,index,local?'local':'remote']),state:{...state,phase,age},width,height,local};
 }
 function create(doc,{localBytes=24*1024*1024,remoteBytes=24*1024*1024}={}){
  const slots=[{cache:new Map(),bytes:0,limit:remoteBytes},{cache:new Map(),bytes:0,limit:localBytes}];let hits=0,misses=0,evictions=0;
  const slot=f=>slots[f.local?1:0];
  function drop(s,k,evict=false){const e=s.cache.get(k);if(!e)return;s.cache.delete(k);s.bytes-=e.bytes;e.canvas.width=0;e.canvas.height=0;if(evict)evictions++;}
  function get(f){if(!f)return null;const s=slot(f),e=s.cache.get(f.key);if(!e){misses++;return null;}s.cache.delete(f.key);s.cache.set(f.key,e);hits++;return e.canvas;}
  function put(f,source){if(!f||!source)return false;const s=slot(f),bytes=f.width*f.height*4;if(bytes>s.limit)return false;drop(s,f.key);while(s.bytes+bytes>s.limit&&s.cache.size)drop(s,s.cache.keys().next().value,true);let canvas;try{canvas=doc.createElement('canvas');canvas.width=f.width;canvas.height=f.height;const g=canvas.getContext('2d');if(!g)throw Error('No canvas');g.drawImage(source,0,0,f.width,f.height);}catch{if(canvas){canvas.width=0;canvas.height=0;}return false;}s.cache.set(f.key,{canvas,bytes,character:f.character});s.bytes+=bytes;return true;}
  function invalidate(character){for(const s of slots)for(const [k,e] of s.cache)if(e.character===character)drop(s,k);}
  function clear(){for(const s of slots)for(const k of s.cache.keys())drop(s,k);hits=misses=evictions=0;}
  function stats(){return {entries:slots.reduce((n,s)=>n+s.cache.size,0),bytes:slots.reduce((n,s)=>n+s.bytes,0),localEntries:slots[1].cache.size,remoteEntries:slots[0].cache.size,hits,misses,evictions};}
  return {get,put,invalidate,clear,stats};
 }
 return Object.freeze({frame,create,heading8,compass});
});
