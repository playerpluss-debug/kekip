'use strict';
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./party-collision-703'):root.PartyCollision703);if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyEngine600=api;})(globalThis,(Collision)=>{
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
 function advanceMotion663(a,dt,config){
 const {width,height,margin,walkSpeed,runSpeed}=config,{x,y,run}=a.input;
 if(dt<=0)return;
 if(Math.hypot(x,y)<=.01){a.mode='idle';return;}
 const speed=run?runSpeed:walkSpeed,target={x:Math.max(margin,Math.min(width-margin,a.x+x*speed*dt)),y:Math.max(margin,Math.min(height-margin,a.y+y*speed*dt))},next=Collision?Collision.move(config,a.x,a.y,target.x,target.y):target,nx=next.x,ny=next.y;
 const dx=nx-a.x,dy=ny-a.y,distance=Math.hypot(dx,dy);
 if(distance<=.001){a.mode='idle';return;}
 const horizontal=dx>=0?'right':'left',vertical=dy>=0?'front':'back',ax=Math.abs(dx),ay=Math.abs(dy);
 if(!(a.dir===horizontal&&ax>0&&ax>=ay*.85)&&!(a.dir===vertical&&ay>0&&ay>=ax*.85))a.dir=ax>ay?horizontal:vertical;
 a.mode=run?'run':'walk';a.x=nx;a.y=ny;
 a.phase=(a.phase+distance/(run?runSpeed/2.1:walkSpeed/1.25))%1;
}
 function create({id,width=960,height=540,margin=42,walkSpeed=125,runSpeed=225}={}){
  if(![width,height,margin,walkSpeed,runSpeed].every(finite)||margin<0||width<=2*margin||height<=2*margin||walkSpeed<=0||runSpeed<walkSpeed)throw Error('Geçersiz sahne');
  const actors=new Map(),listeners=new Set();let time=0;
  function emit(type,actor){for(const fn of listeners)fn({type,id:actor.id,time});}
  function add({id,character,name,x,y,look}){if(typeof id!=='string'||!id||actors.has(id)||!['gece','golge'].includes(character)||!finite(x)||!finite(y))throw Error('Geçersiz oyuncu');const a={id,character,name:String(name||id).slice(0,32),x:clamp(x,margin,width-margin),y:clamp(y,margin,height-margin),dir:'front',mode:'idle',phase:0,age:0,look:look||null,input:{x:0,y:0,run:false}};actors.set(id,a);emit('join',a);return a;}
  function get(id){const a=actors.get(id);if(!a)throw Error('Oyuncu bulunamadı');return a;}
  function input(id,x=0,y=0,run=false){if(!finite(x)||!finite(y))throw Error('Geçersiz hareket');const a=get(id),len=Math.max(1,Math.hypot(x,y));a.input={x:x/len,y:y/len,run:!!run};}
  function step(dt){if(!finite(dt)||dt<0)throw Error('Geçersiz zaman');dt=Math.min(dt,.05);time+=dt;for(const a of actors.values()){a.age+=dt;advanceMotion663(a,dt,{id,width,height,margin,walkSpeed,runSpeed});}}
  function setLook(id,look){const a=get(id);if(!look||look.character!==a.character)throw Error('Karakter uyuşmuyor');a.look=look;emit('look',a);}
  function remove(id){const a=get(id);actors.delete(id);emit('leave',a);}
  return {width,height,margin,add,get,input,step,setLook,remove,ordered:()=>[...actors.values()].sort((a,b)=>a.y-b.y||a.id.localeCompare(b.id)),subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},frame(a){return {dir:a.dir,mode:a.mode,phase:a.phase,age:a.age,pose:'stand',emote:null,emoteAge:0};}};
 }
 return Object.freeze({create});
});
