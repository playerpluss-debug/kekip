/* Personal home entry adapter. Does not mutate city objects or collision data. */
(function(root){'use strict';
const KEY='kekip.personal.home.return.v1',MAX_AGE=4*60*60*1000;
const HOUSE_IDS=Object.freeze([...Array.from({length:8},(_,i)=>'house'+(i+1)),...Array.from({length:2},(_,i)=>'neighborhood-west-'+(i+1)),...Array.from({length:4},(_,i)=>'neighborhood-east-'+(i+1))]);
const validHouseId=id=>HOUSE_IDS.includes(id);
const houseName=id=>validHouseId(id)?'Konut '+String(HOUSE_IDS.indexOf(id)+1).padStart(2,'0'):'Konut';
const cachedEntries=new WeakMap();
function entries(world){if(world.sceneId&&world.sceneId!=='city')return [];if(!Array.isArray(world.parcels)||!Array.isArray(world.objects))return [];const revision=world.spatialRevision,previous=cachedEntries.get(world);if(previous&&revision!==undefined&&previous.revision===revision)return previous.entries;const ids=new Set(world.objects.filter(o=>o.kind==='building').map(o=>o.id));const list=world.parcels.filter(p=>p.use==='residential'&&validHouseId(p.buildingId)&&ids.has(p.buildingId)&&p.front?.door&&world.free(p.front.door.x,p.front.door.y)).map(p=>({id:p.buildingId,kind:'building',action:'personalHome',entry:{...p.front.door},x:p.front.door.x,y:p.front.door.y}));cachedEntries.set(world,{revision,entries:list});return list;}
function nearby(world,pos){if(!Number.isFinite(pos?.x)||!Number.isFinite(pos?.y))return null;return entries(world).filter(o=>Math.hypot(o.entry.x-pos.x,o.entry.y-pos.y)<=1.30&&world.interactionApproach(pos,o)).sort((a,b)=>Math.hypot(a.x-pos.x,a.y-pos.y)-Math.hypot(b.x-pos.x,b.y-pos.y))[0]||null}
function safeSearch(search){const q=new URLSearchParams(search),out=new URLSearchParams();for(const key of ['avatar22','avatar30','gece3d','mixamowalk','facecore','fishpilot','fishrewards','cityaudio'])if(q.get(key)==='1')out.set(key,'1');return out.toString()}
function remember(storage,entry,search,now=Date.now()){try{storage.setItem(KEY,JSON.stringify({id:entry.id,search:safeSearch(search),at:now}));return true}catch{return false}}
function readReturn(storage,now=Date.now()){try{const r=JSON.parse(storage.getItem(KEY)||'null');if(!r||typeof r.id!=='string'||!Number.isFinite(r.at)||r.at>now||now-r.at>MAX_AGE)return null;return {id:r.id,search:safeSearch(r.search||'')}}catch{return null}}
function returnUrl(storage){const r=readReturn(storage),q=new URLSearchParams(r?.search||'');if(r)q.set('homeReturn','1');return './city.html'+(q.size?'?'+q.toString():'')}
function consumeReturn(world,storage,search){if(new URLSearchParams(search).get('homeReturn')!=='1')return null;const r=readReturn(storage);try{storage.removeItem(KEY)}catch{}if(!r)return null;const e=entries(world).find(v=>v.id===r.id);return e?{...e.entry}:null}
function homeUrl(character,houseId,search=''){return './home-studio.html?account=1'+(['gece','golge'].includes(character)?'&character='+character:'')+(validHouseId(houseId)?'&house='+encodeURIComponent(houseId):'')+(new URLSearchParams(search).get('cityaudio')==='1'?'&cityaudio=1':'')}
const api={HOUSE_IDS,validHouseId,houseName,entries,nearby,remember,readReturn,returnUrl,consumeReturn,homeUrl,safeSearch};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.CityPersonalHome=api;
})(globalThis);
