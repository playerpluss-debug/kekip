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
  // A sheet contains eight equally sized frames in a 4×2 grid.
  // Decode and validate every clip before replacing the previous working pack.
  const generations=new Map();
  async function load(character,sheets,{decode,canvas,signal}={}){
   if(!characters.includes(character)||!sheets||typeof decode!=='function'||typeof canvas!=='function')throw Error('Invalid sheet loader');
   const generation=(generations.get(character)||0)+1;generations.set(character,generation);
   const check=()=>{signal?.throwIfAborted();if(generations.get(character)!==generation)throw Error('Superseded diagonal load');};
   const clips={};
   for(const dir of directions)for(const mode of modes){
    check();const key=dir+':'+mode,source=sheets[key];
    if(typeof source!=='string'||!source)throw Error('Missing sheet: '+key);
    const sheet=await decode(source,signal);
    try{
     check();
     if(sheet.width!==width*4||sheet.height!==height*2)throw Error('Invalid sheet dimensions: '+key);
     clips[key]=Array.from({length:count},(_,i)=>{
      const image=canvas(width,height),ctx=image.getContext('2d');
      if(!ctx)throw Error('Missing canvas context');
      ctx.drawImage(sheet,(i%4)*width,Math.floor(i/4)*height,width,height,0,0,width,height);
      const pixels=ctx.getImageData(0,0,width,height).data;
      let left=width,right=-1,top=height,bottom=-1;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3]>96){
       left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      }
      if(right<left||bottom<top||left===0||right===width-1||top===0||bottom===height-1)throw Error('Empty or clipped frame: '+key+' #'+i);
      if(Math.abs(bottom-footY)>12||left>footX||right<footX)throw Error('Misaligned frame: '+key+' #'+i);
      return {image,footX,footY};
     });
    }finally{sheet.close?.();}
   }
   check();register(character,clips);return true;
  }
  function ready(character){return packs.has(character);}
  function frame(character,state){
   if(!state||state.pose!=='stand'||state.emote||state.holding||state.effect||!Number.isFinite(state.phase))return null;
   const frames=packs.get(character)?.get(state.dir+':'+state.mode);
   if(!frames)return null;
   const phase=((state.phase%1)+1)%1;
   return frames[Math.min(count-1,Math.floor(phase*count))];
  }
  function clear(character){generations.set(character,(generations.get(character)||0)+1);packs.delete(character);}
  return Object.freeze({register,load,ready,frame,clear});
 }
 return Object.freeze({create,directions,modes,characters,count,width,height,footX,footY});
});
