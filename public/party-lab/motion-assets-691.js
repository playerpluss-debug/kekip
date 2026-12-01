'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionAssets691=api.create(root);})(globalThis,()=>{
const versions=Object.freeze({"gece-part2.js":"f3cb5ac272ba97f2","gece-part3.js":"443fefbc9f3ade64","gece.js":"7673a2bcd6397b02","golge-part1.js":"ff083b0a7fc76e8b","golge-part2.js":"3d805fe79e9182d5","golge-part3.js":"df5e1cb8e0194fc8","golge-part4.js":"eb177269a0f90fb0","golge-part5.js":"98d4581b67f2e61a","golge-part6.js":"78ed10b0fa028a09","golge-part7.js":"f97ab76e192d678d"});
const files={gece:['gece.js','gece-part2.js','gece-part3.js'],golge:Array.from({length:7},(_,i)=>'golge-part'+(i+1)+'.js')};
function parsePart(ch,index,text){
 const prefix=(index===0?'window.AVATAR_DOCS=window.AVATAR_DOCS||{};':'')+'window.AVATAR_DOCS["'+ch+'"]'+(index===0?'=':'+=');
 const source=text.trim();if(!source.startsWith(prefix)||!source.endsWith(';'))throw Error('Karakter kaynak biçimi geçersiz');
 const value=JSON.parse(source.slice(prefix.length,-1));if(typeof value!=='string'||!value.length)throw Error('Karakter kaynağı boş');return value;
}
// Patch code without repeatedly copying embedded multi-megabyte image strings.
function transform(source,patch){
 const payloads=[],tag='__KEKIP_ASSET_803_';if(source.includes(tag))return patch(source);
 const compact=source.replace(/[A-Za-z0-9+/=]{1024,}/g,v=>tag+(payloads.push(v)-1)+'__');
 const used=new Set(),result=patch(compact).replace(/__KEKIP_ASSET_803_(\d+)__/g,(_,i)=>{const index=Number(i);if(index>=payloads.length)throw Error('Karakter kaynak işareti geçersiz');used.add(index);return payloads[index];});
 if(used.size!==payloads.length)throw Error('Karakter kaynak katmanı eksik');return result;
}
function create(root,{timeoutMs=45000}={}){
 const ready=new Map();
 async function download(ch){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
   const parts=await Promise.all(files[ch].map(async(file,i)=>{const response=await root.fetch('/party-lab/'+file+'?v='+versions[file],{credentials:'same-origin',signal:controller.signal});if(!response.ok)throw Error('Karakter dosyası yüklenemedi: '+file);return parsePart(ch,i,await response.text());}));
   const doc=parts.join('');if(doc.length<1000)throw Error('Karakter kaynağı eksik');const prepared=transform(doc,value=>root.MotionStore691.apply(ch,value));root.AVATAR_DOCS??={};root.AVATAR_DOCS[ch]=prepared;return prepared;
  }catch(e){controller.abort();throw e;}finally{clearTimeout(timer);}
 }
 function load(ch){if(!Object.hasOwn(files,ch))return Promise.reject(Error('Karakter geçersiz'));if(ready.has(ch))return ready.get(ch);const job=download(ch);ready.set(ch,job);job.catch(()=>{if(ready.get(ch)===job)ready.delete(ch);});return job;}
 return Object.freeze({load,transform});
}
return Object.freeze({create,parsePart,transform});
});
