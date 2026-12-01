'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CosmeticAudit8083=api;})(globalThis,()=>{
 function cases(catalog,character,full=false){const states=full?['front','right','back','left'].flatMap(dir=>['idle','walk','run'].map(mode=>({dir,mode}))):[{dir:'front',mode:'idle'},{dir:'back',mode:'run'}];return catalog[character].flatMap(item=>states.map(({dir,mode})=>({id:item.id,name:item.name,selection:{[item.slot]:item.id},state:{dir,mode,pose:'stand',phase:mode==='idle'?0:.25,age:.2,emote:null,emoteAge:0}})));}
 function visible(im){if(!im||!im.width||!im.height)return false;const a=im.getContext('2d').getImageData(0,0,im.width,im.height).data;for(let i=3;i<a.length;i+=4)if(a[i]>30)return true;return false;}
 async function run({character,catalog,standard,avatar,compose,full=false,signal,onCase=()=>{},yieldFrame=()=>Promise.resolve()}){
  const planned=cases(catalog,character,full),results={character,backend:avatar.backend||'unknown',planned:planned.length,passed:0,failed:[],cancelled:false};
  const binding=standard.bind(character,avatar.api);let last=null,extras=null;
  for(const c of planned){if(signal?.aborted){results.cancelled=true;break;}let image=null,error=null;try{if(last!==c.id){const resolved=binding.apply(standard.snapshot(character,c.selection));extras={...resolved.overlays};if(character==='golge'&&resolved.native.wristStyle&&resolved.native.wristStyle!=='none')extras.wrist=resolved.native.wristStyle;last=c.id;}image=compose(binding.render(c.state),c.state,extras,false,character);if(!visible(image))throw Error('Boş kare');results.passed++;}catch(e){last=null;error=String(e?.message||e);results.failed.push({id:c.id,dir:c.state.dir,mode:c.state.mode,error});}onCase(c,image,error,results);if((results.passed+results.failed.length)%4===0)await yieldFrame();}
  return results;
 }
 return Object.freeze({cases,run,visible});
});
