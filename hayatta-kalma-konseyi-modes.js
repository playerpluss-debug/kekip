'use strict';
const modes=Object.freeze({
classic:{name:'Klasik Hayatta Kalma',description:'10 gün boyunca en az bir kişi hayatta kalmalı.',eventLoss:1,eventGain:1,production:1,risk:0},
scarcity:{name:'Kıtlık',description:'Temel kaynaklar %35 daha az başlar. 10. günü hayatta tamamla.',eventLoss:1,eventGain:1,production:1,risk:0},
chaos:{name:'Kaos',description:'Kriz kayıpları %50, fırsat kazançları %25 ve yaralanma riski 5 puan artar.',eventLoss:1.5,eventGain:1.25,production:1,risk:5},
last:{name:'Son Kurtulan',description:'Tek kişi kalınca maç biter. 10. günde yaşayan en sağlıklı oyuncular kazanır.',eventLoss:1,eventGain:1,production:1,risk:0},
coop:{name:'Birlikte Kurtuluş',description:'En az %75 hayatta kalma ve en az 40 moral gerekli. Üretim %10 artar.',eventLoss:1,eventGain:1,production:1.1,risk:0},
traitor:{name:'İçimizdeki Hain',description:'Hain sabotajla kampı çökertmeye çalışır. Diğerleri ekibin en az yarısını ve morali korumalı.',eventLoss:1,eventGain:1,production:1,risk:0}
});
const config=mode=>modes[mode]||modes.classic;
const alive=r=>(r.vitals||[]).filter(p=>p.alive);
function shouldEnd(r,days=10){return r.day>=days||alive(r).length===0||r.settings?.mode==='last'&&alive(r).length<=1}
function outcome(r){if(r.phase!=='final'||r.aborted||!r.vitals?.length)return null;const mode=r.settings?.mode||'classic',living=alive(r),n=r.vitals.length,morale=r.camp?.resources?.morale||0;let ids=[],reason='',team=null;
if(mode==='last'){const best=Math.max(0,...living.map(p=>p.health));ids=living.filter(p=>p.health===best).map(p=>p.id);reason=ids.length?'Hayatta kalan en sağlıklı oyuncu':'Hayatta kalan yok'}
else if(mode==='coop'){const ok=living.length>=Math.ceil(n*.75)&&morale>=40;ids=ok?r.vitals.map(p=>p.id):[];team=ok?'survivors':'failure';reason=ok?'Birlikte kurtuluş sağlandı':'Kurtuluş için gereken %75 sağkalım veya 40 moral sağlanamadı'}
else if(mode==='traitor'){const allies=r.vitals.filter(p=>p.id!==r.traitorId),survivors=allies.filter(p=>p.alive),safe=survivors.length>=Math.ceil(allies.length/2)&&morale>=20;const sabotaged=(r.sabotageDamage||0)>0;const won=!safe&&sabotaged&&r.traitorId!=null;team=won?'traitor':safe?'survivors':'failure';ids=won?[r.traitorId]:safe?allies.map(p=>p.id):[];reason=won?'Hain kampı çökertti':safe?'Konsey kampı korudu':'Kamp kurtulamadı; etkili sabotaj gerçekleşmedi'}
else{ids=living.map(p=>p.id);team=ids.length?'survivors':'failure';reason=ids.length?'Hayatta kalma süresi tamamlandı':'Kamp tamamen kaybedildi'}
return {mode,team,reason,winnerIds:ids,survivors:living.length,total:n,morale}}
function publicOutcome(r){const o=outcome(r);if(!o)return null;const {winnerIds,...rest}=o;return {...rest,winners:winnerIds.map(id=>r.players.find(p=>p.id===id)?.username||'Ayrılan oyuncu')}}
module.exports={modes,config,shouldEnd,outcome,publicOutcome};