/* City First: shared navigation and safe asset path rules. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPCityEntry=api;})(globalThis,()=>{
function legacyTarget(query){
 const q=query instanceof URLSearchParams?query:new URLSearchParams(query);
 const out=new URLSearchParams();
 const room=q.get('room')?.trim().toUpperCase(),party=q.get('partyRoom');
 if(/^[A-Z2-9]{5}$/.test(room||''))out.set('room',room);
 if(/^[A-Z2-9]{5}$/.test(party||''))out.set('partyRoom',party);
 if(q.get('lobby')==='battleship')out.set('lobby','battleship');
 if(['account','password','profile','notifications'].includes(q.get('settings')))out.set('settings',q.get('settings'));
 return out.toString()?'/?'+out.toString():null;
}
function resolveNext(next,labs=[]){
 if(typeof next!=='string')return '/party-lab/city.html';
 if(labs.includes(next))return next;
 if(next.startsWith('/?')&&next===legacyTarget(new URLSearchParams(next.slice(2))))return next;
 return '/party-lab/city.html';
}
function entryTarget(pathname,query,hasSession){
 if(!['/','/index.html'].includes(pathname))return null;
 if(legacyTarget(query))return null;
 return hasSession?'/party-lab/city.html':'/welcome.html';
}
function partyTextAsset(pathname){
 return /^\/party-lab\/[a-zA-Z0-9_-]+\.(?:html|js|mjs|css)$/.test(pathname)?pathname.slice(1):null;
}
return Object.freeze({legacyTarget,resolveNext,entryTarget,partyTextAsset});
});
