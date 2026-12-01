'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.SceneConfig699=api;})(globalThis,()=>{
const definitions=[
 {id:'arena',name:'KEKIP Arena',mapId:'arena_championship',theme:'arena',gameKey:'arena'},
 {id:'late_answer',name:'Gecikmeli Cevap',mapId:'late_answer_studio',theme:'studio',gameKey:'late_answer'},
 {id:'microphone',name:'Mikrofon Sende',mapId:'microphone_neon_live',theme:'studio',gameKey:'mikrofon_sende'},
 {id:'court',name:'KEKIP Mahkeme',mapId:'court_grand_hall',theme:'council',gameKey:'mahkeme'},
 {id:'auction',name:'KEKIP Açık Artırma',mapId:'auction_royal_gallery',theme:'auction',gameKey:'acik_artirma'}
];
const scenes=Object.freeze(definitions.map(d=>Object.freeze({...d,namespace:'/party-motion-'+d.id,maxPlayers:8})));
function get(id){return typeof id==='string'?scenes.find(s=>s.id===id)||null:null;}
function resolveMap(scene,maps){if(!scene||!Array.isArray(maps))throw Error('Geçersiz sahne');const map=maps.find(m=>m.id===scene.mapId);if(!map)throw Error('Sahne haritası bulunamadı');return map;}
return Object.freeze({scenes,get,resolveMap});
});
