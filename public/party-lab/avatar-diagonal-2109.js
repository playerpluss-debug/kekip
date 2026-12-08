'use strict';
// Avatar Core 21.0.9: validated diagonal locomotion assets, inactive until complete.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AvatarDiagonal2109=api;})(globalThis,()=>{
 const directions=Object.freeze(['front-right','front-left','back-right','back-left']);
 const modes=Object.freeze(['walk','run']);
 const characters=Object.freeze(['gece','golge']);
 const count=8,width=640,height=540,footX=320,footY=460;
 function create(){
  const packs=new Map();
  function register(character,clips){
   if(!characters.includes(character)||!clips||typeof clips!=='object')throw Error('Invalid diagonal pack');
   const next=new Map();
   for(const dir of directions)for(const mode of modes){
    const key=dir+':'+mode,frames=clips[key];
    if(!Array.isArray(frames)||frames.length!==count)throw Error('Incomplete clip: '+key);
    const unique=new Set();
    const validated=frames.map(f=>{
     if(!f||!f.image||f.image.width!==width||f.image.height!==height||f.footX!==footX||f.footY!==footY||unique.has(f.image))throw Error('Invalid frame: '+key);
     unique.add(f.image);return f.image;
    });
    next.set(key,Object.freeze(validated));
   }
   packs.set(character,next);
  }
  function ready(character){return packs.has(character);}
  function frame(character,state){
   if(!state||state.pose!=='stand'||state.emote||state.holding||state.effect||!Number.isFinite(state.phase))return null;
   const frames=packs.get(character)?.get(state.dir+':'+state.mode);
   if(!frames)return null;
   const phase=((state.phase%1)+1)%1;
   return frames[Math.min(count-1,Math.floor(phase*count))];
  }
  function clear(character){packs.delete(character);}
  return Object.freeze({register,ready,frame,clear});
 }
 return Object.freeze({create,directions,modes,characters,count,width,height,footX,footY});
});
