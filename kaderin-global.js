'use strict';
const categories=[
['Ekonomik kriz',{money:-.08,happiness:-3},['Kredi daralması','Enflasyon dalgası','Piyasa düşüşü','İşsizlik artışı','Ticaret yavaşlaması']],
['Teknolojik gelişme',{money:.04,intelligence:3},['Yapay zekâ','Robotik','Temiz enerji','Dijital eğitim','Yeni iletişim teknolojisi']],
['Doğal afet',{money:-.04,health:-3},['Sel','Fırtına','Kuraklık','Deprem','Orman yangını']],
['Yatırım fırsatı',{money:.07,happiness:2},['Yeni pazar','Girişim desteği','Altyapı yatırımı','Turizm canlanması','İhracat artışı']],
['Toplumsal gelişme',{social:4,health:2},['Sağlık reformu','Eğitim desteği','Kültür festivali','Spor seferberliği','Gönüllülük ağı']]];
const contexts=['Bölgesel','Uluslararası','Beklenmedik','Uzun süreli','Yeni başlayan'];
const catalog=categories.flatMap(([category,effects,names])=>names.flatMap(name=>contexts.map(context=>({title:context+' '+name.toLocaleLowerCase('tr-TR'),category,effects}))));
function tick(r,rng){r.global=null;if(r.age<18||rng(100)>=(r.settings.mode==='chaos'?85:35))return;const e=catalog[rng(catalog.length)];r.global={title:e.title,category:e.category};for(const p of r.births){const b=p.birth;for(const [k,v] of Object.entries(e.effects)){if(k==='money')b.money=Math.max(0,Math.round(b.money*(1+v)));else b.stats[k]=Math.max(0,Math.min(100,b.stats[k]+v))}}}
function standings(r){return r.births?.map(p=>({username:r.players.find(x=>x.id===p.id)?.username||'Oyuncu',wealth:Math.round(p.birth.money+(p.birth.bank||0)-(p.birth.debt||0))})).sort((a,b)=>b.wealth-a.wealth)||[]}
module.exports={catalog,tick,standings};