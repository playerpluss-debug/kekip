'use strict';
window.MotionAssets691=(()=>{const ready=new Map(),loaded=new Map();let serial=Promise.resolve();
const files={gece:['gece.js','gece-part2.js','gece-part3.js'],golge:Array.from({length:7},(_,i)=>'golge-part'+(i+1)+'.js')};
function script(file){if(loaded.has(file))return loaded.get(file);const task=new Promise((resolve,reject)=>{const el=document.createElement('script');el.async=false;el.src='/party-lab/'+file;el.onload=resolve;el.onerror=()=>{el.remove();reject(Error('Karakter dosyası yüklenemedi: '+file));};document.head.append(el);});loaded.set(file,task);task.catch(()=>loaded.delete(file));return task;}
function load(ch){if(!files[ch])return Promise.reject(Error('Karakter geçersiz'));if(ready.has(ch))return ready.get(ch);const job=serial.catch(()=>{}).then(async()=>{await Promise.all(files[ch].map(script));const doc=window.AVATAR_DOCS?.[ch];if(typeof doc!=='string'||doc.length<1000)throw Error('Karakter kaynağı eksik');window.AVATAR_DOCS[ch]=MotionStore691.apply(ch,doc);});serial=job;ready.set(ch,job);job.catch(()=>ready.delete(ch));return job;}
return {load};})();
