// Read-only, server-authoritative landing announcement; independent from purchase controls.
import {zones,zone} from './crown-ui.mjs?v=festival1';
export const stops=Object.freeze({
 safe:{name:'Güvenli Durak',symbol:'✦',tone:'safe',info:'Bu durakta ek kazanç veya kayıp yok.'},
 gain:{name:'Kazanç Durağı',symbol:'+',tone:'gain',info:'Kasana 14 KA eklenir.'},
 loss:{name:'Kayıp Durağı',symbol:'−',tone:'loss',info:'Kasandan en fazla 9 KA düşer.'},
 chest:{name:'Hazine Sandığı',symbol:'◆',tone:'chest',info:'Avantaj eşyası veya 20 KA kazandırır.'},
 duel:{name:'Düello Durağı',symbol:'⚔',tone:'duel',info:'Rastgele rakiple taş, kağıt, makas. Kazanan 18 KA alır.'},
 shop:{name:'Avantaj Dükkânı',symbol:'▣',tone:'shop',info:'KA karşılığında avantaj eşyası satın alabilirsin.'},
 portal:{name:'Portal',symbol:'◎',tone:'portal',info:'Seni haritadaki başka bir durağa taşır.'},
 luck:{name:'Şans Durağı',symbol:'?',tone:'luck',info:'Şansa göre KA kazanır veya kaybedersin.'}
});
export function landingSummary(a){
 if(!a||!stops[a.tile])return null;
 const d=stops[a.tile],parts=[];if(a.impact)parts.push(a.impact);
 if(a.cashDelta)parts.push((a.cashDelta>0?'+':'−')+Math.abs(a.cashDelta)+' KA');
 if(a.item)parts.push(a.item+' kazanıldı');
 if(a.contractReward)parts.push('Görev payı '+a.contractReward+' KA');
 if(a.to!==a.node)parts.push((a.transport||'Portal')+' → #'+a.to);
 if(a.duel)parts.push('Düello başladı');
 if(a.tile==='shop')parts.push('Dükkân açıldı');
 if(a.crown)parts.push('Taç #'+a.crown+' · '+a.crownPrice+' KA'+(a.canBuy?'':' · Bakiye yetersiz'));
 return {...d,...(a.transport?{name:a.transport,info:zones[zone(a.to)]+' bölgesine ulaştın.'}:{}),result:parts.join('  ·  ')||'Ek işlem yok'};
}
export function createArrivalCard(host){
 let key=null,expires=0;
 const make=(tag,cls,value,parent=host)=>{const e=document.createElement(tag);e.className=cls;e.textContent=value;parent.append(e);return e};
 function hide(){host.hidden=true;expires=0}
 function update(s,now=performance.now()){
  if(!s?.connected||!s.economy?.race||s.opening||!['property-action','await-roll'].includes(s.phase)){hide();return}
  const a=s.economy.arrival,d=landingSummary(a);
  if(s.phase!=='property-action'||!d){hide();return}
  const next=[s.id,s.turn,a.serial,a.slot].join(':');if(next===key)return;
  key=next;expires=now+4200;host.replaceChildren();host.dataset.tone=d.tone;
  const icon=make('div','arrival-symbol',d.symbol);icon.setAttribute('aria-hidden','true');
  const copy=make('div','arrival-copy','');
  const who=a.slot===s.you?'Sen':s.players.find(p=>p.slot===a.slot)?.name||'Oyuncu '+(a.slot+1);
  make('small','arrival-meta',who+' · '+zones[zone(a.node)]+' · #'+a.node,copy);
  make('strong','arrival-title',d.name,copy);make('p','arrival-description',d.info,copy);
  make('div','arrival-result',d.result,copy);
  make('div','arrival-progress','');host.hidden=false;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)host.animate?.([{opacity:0,transform:'translateY(-9px) scale(.96)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(.2,.8,.2,1)'});
 }
 return {update,frame(t){if(expires&&t>=expires)hide()},dispose:hide};
}
