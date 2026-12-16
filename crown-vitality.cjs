'use strict';
const {primary,alternates}=require('./crown-routes.cjs');
const extra=[
 ['Yıldız Oku',23,'✦','Rakibe 32 hasar · 8 adım'],
 ['Ay Mayını',18,'◉','İlk rakibe 26 hasar · 1–3 adım · 3 tur'],
 ['Şifa İksiri',15,'✚','En fazla 35 can yenile'],
 ['Prizma Kıran',21,'✧','Kalkanı kır ve 14 hasar ver · 6 adım'],
 ['Gök Gürültüsü',29,'ϟ','3 adım içindeki rakiplere 20 hasar'],
 ['Zaman İzi',19,'↶','Son zarının çıkış noktasına dön · durak ödülü yok'],
 ['Yaylı Çizme',22,'➟','4 adım · 16 hasar ve bir durak geri. Çarptığı ilk rakibe 8 hasar.'],
 ['Kutup Pelerini',25,'❅','Buzu çöz, 15 can yenile ve bir saldırıyı engelle.']
];
const ranges={2:9,3:12,5:6,10:8,13:6,14:3,16:4};
// Effects radiate both ways on permanent roads. Optional paid transfers never extend reach.
function reach(node){
 const d={[node]:0},queue=[node];
 for(const n of queue){
  for(const edges of [primary,alternates])for(const [a,b] of edges){
   const q=a===n?b:b===n?a:null;
   if(q&&d[q]===undefined){d[q]=d[n]+1;queue.push(q)}
  }
 }
 return d;
}
const distances=Array.from({length:44},(_,i)=>reach(i+1));
function targets(seats,people,seat,id){
 const steps=distances[seat.node-1];
 return seats.filter((s,i)=>s!==seat&&!people[i].protected&&people[i].strikes<2&&steps[s.node]<=ranges[id]);
}
function hurt(p,seat,amount,round){
 if(p.protected)return 'Doğuş koruması';
 if(p.shield){p.shield=false;return 'Kalkan saldırıyı durdurdu'}
 p.hp=Math.max(0,p.hp-amount);
 if(p.hp)return '−'+amount+' ♥';
 const loss=Math.min(15,Math.ceil(p.cash*.18));
 p.cash-=loss;p.hp=100;p.protected=true;p.guardThrough=round+1;
 p.contract=null;p.ice=false;p.origin=null;seat.node=1;
 return 'Yeniden doğuş · −'+loss+' KA · Koruma';
}
function bonus(p,i,people,round){
 const behind=people.some(q=>q.crowns>p.crowns);
 const trailingBy=Math.max(...people.map(q=>q.crowns))-p.crowns;
 // A second shield has little immediate utility. Offer mobility instead.
 const recovery=p.ice&&!p.shield?17:p.shield||p.items.includes(4)?(p.hp<50?12:7):4;
 const card=i===0?[10,7,11,4,16,17][(round-1)%6]:behind?recovery:null;
 if(card!==null&&p.items.length<3)return {card};
 const heal=Math.min(100-p.hp,behind?Math.min(36,24+4*trailingBy):i===0?24:12);
 return heal?{heal}:{cash:behind?6:3};
}
module.exports={extra,ranges,targets,hurt,bonus};
