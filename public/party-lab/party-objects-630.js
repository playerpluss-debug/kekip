'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyObjects630=api;})(globalThis,()=>{
 const kinds=Object.freeze({seat:{name:'Otur',icon:'🪑',range:105,hold:true},console:{name:'Konsolu kullan',icon:'🎮',range:105,hold:true},light:{name:'Işığı değiştir',icon:'💡',range:105},token:{name:'Jetonu al',icon:'✦',range:90}});
 const layouts={plaza:[{id:'bench',kind:'seat',name:'Dinlenme koltuğu',x:860,y:745,dir:'front'},{id:'console',kind:'console',name:'Oyun konsolu',x:1250,y:740,dir:'back'},{id:'light',kind:'light',name:'Sahne ışığı',x:1080,y:515},{id:'token1',kind:'token',name:'Parti jetonu',x:1050,y:845},{id:'token2',kind:'token',name:'Arcade jetonu',x:1740,y:750}],studio:[{id:'bench',kind:'seat',name:'Dinlenme koltuğu',x:580,y:610,dir:'front'},{id:'console',kind:'console',name:'Sunum konsolu',x:1020,y:610,dir:'back'},{id:'light',kind:'light',name:'Sahne ışığı',x:800,y:390},{id:'token1',kind:'token',name:'Parti jetonu',x:800,y:715},{id:'token2',kind:'token',name:'Takım jetonu',x:1300,y:650}]};
 layouts.arena_championship=[{"id":"bench","kind":"seat","name":"Oyuncu koltuğu","x":210,"y":675,"dir":"front"},{"id":"console","kind":"console","name":"Antrenman konsolu","x":1620,"y":650,"dir":"back"},{"id":"light","kind":"light","name":"Arena ışığı","x":960,"y":440},{"id":"token1","kind":"token","name":"Arena jetonu","x":960,"y":850},{"id":"token2","kind":"token","name":"Arcade jetonu","x":1740,"y":820}];
 layouts.late_answer_studio=[{"id":"bench","kind":"seat","name":"Bekleme koltuğu","x":315,"y":990,"dir":"front"},{"id":"console","kind":"console","name":"Sunucu kürsüsü","x":1410,"y":610,"dir":"back"},{"id":"light","kind":"light","name":"Yayın ışığı","x":880,"y":370},{"id":"token1","kind":"token","name":"Stüdyo jetonu","x":335,"y":700},{"id":"token2","kind":"token","name":"Yayın jetonu","x":1420,"y":990}];
 layouts.late_answer_studio.push({id:'quiz_lectern_a',kind:'console',name:'Yarışmacı kürsüsü A',x:235,y:565,dir:'back'},{id:'quiz_lectern_b',kind:'console',name:'Yarışmacı kürsüsü B',x:445,y:565,dir:'back'},{id:'quiz_seat_a',kind:'seat',name:'Seyirci koltuğu A',x:170,y:990,dir:'front'},{id:'quiz_seat_b',kind:'seat',name:'Seyirci koltuğu B',x:460,y:990,dir:'front'});
 function objectAnchor666(o,map){return {x:o.x,y:o.y+(o.kind==='console'?(map?.id==='late_answer_studio'?32:26):0)};}
 function create(engine, map, {blocked=()=>false,respawn=8}={}){
  if(!Number.isFinite(respawn)||respawn<=0)throw Error('Geçersiz yenilenme süresi');
  const items=new Map((layouts[map.id]||[]).map(o=>[o.id,{...o,owner:null,on:false,until:0}]));const held=new Map(),scores=new Map();let now=0,last='';
  const exists=id=>engine.ordered().some(a=>a.id===id),moving=a=>Math.hypot(a.input.x,a.input.y)>.01;
  const distance=(a,o)=>Math.hypot(a.x-o.x,a.y-o.y),get=id=>{const o=items.get(id);if(!o)throw Error('Nesne bulunamadı.');return o;};
  const busy=id=>held.has(id);
  function available(id,o){return exists(id)&&!busy(id)&&!blocked(id)&&!moving(engine.get(id))&&distance(engine.get(id),o)<=kinds[o.kind].range&&(!o.owner||o.owner===id)&&o.until<=now;}
  function nearby(id){if(!exists(id))return [];const a=engine.get(id);return [...items.values()].filter(o=>distance(a,o)<=kinds[o.kind].range).sort((x,y)=>distance(a,x)-distance(a,y)||x.id.localeCompare(y.id)).map(o=>({...o,distance:Math.round(distance(a,o)),available:available(id,o),remaining:Math.max(0,o.until-now)}));}
  function leave(id){const key=held.get(id);if(!key)return false;held.delete(id);const o=get(key);if(o.owner===id)o.owner=null;last=(exists(id)?engine.get(id).name:'Oyuncu')+' · '+o.name+' bırakıldı.';return true;}
  function use(id,key){const o=get(key);if(!available(id,o))throw Error('Nesneye yaklaş, dur ve boş olduğundan emin ol.');const a=engine.get(id);if(kinds[o.kind].hold){engine.input(id);Object.assign(a,objectAnchor666(o,map));a.dir=o.dir||'front';a.mode='idle';a.phase=0;o.owner=id;held.set(id,key);last=a.name+' · '+o.name+' kullanılıyor.';}else if(o.kind==='light'){o.on=!o.on;last=a.name+' · ışık '+(o.on?'açıldı.':'kapandı.');}else if(o.kind==='token'){scores.set(id,(scores.get(id)||0)+1);o.until=now+respawn;last=a.name+' · +1 test jetonu';}return {...o};}
  function tick(dt){if(!Number.isFinite(dt)||dt<0)throw Error('Geçersiz zaman');now+=Math.min(.05,dt);for(const [id,key] of held){if(!exists(id)||moving(engine.get(id))||blocked(id)||distance(engine.get(id),objectAnchor666(get(key),map))>1)leave(id);}}
  function reset(){for(const o of items.values()){o.owner=null;o.on=false;o.until=0;}held.clear();scores.clear();now=0;last='';}
  function effect(id){const key=held.get(id);return key?{...get(key)}:null;}
  function state(){return {last,items:[...items.values()].map(o=>({...o,remaining:Math.max(0,o.until-now)})),scores:Object.fromEntries(scores)};}
  return {removePlayer(id){leave(id);scores.delete(id);},nearby,available:(id,key)=>available(id,get(key)),use,leave,busy,tick,reset,effect,state};
 }
 return Object.freeze({create,kinds});
});
