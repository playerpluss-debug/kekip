'use strict';
const vitality=require("./crown-vitality.cjs");
const {createMerchantStock}=require("./crown-merchant.cjs");
const {primary,alternates,skyways,junctions,routePath,chooseCrown}=require('./crown-routes.cjs');
const catalog=[
 ['Çift Zar',24,'⚄','İki zarın toplamı'],['Roket',22,'➤','Zara 5 adım ekle'],
 ['Buz Kristali',15,'❄','Sonraki zarı en çok 3 · 9 adım'],['Yer Değiştirme',32,'⇄','Rakiple yer değiştir · 12 adım'],
 ['Koruma Kalkanı',14,'⬡','Bir saldırıyı engelle'],['Para Hırsızı',17,'♟','En fazla 8 KA al · 6 adım'],
 ['Şans Tılsımı',12,'✧','İlk şans olayını kazanca çevir'],['Kontrollü Zar',18,'⚂','4–6 arası at'],
 ['Tuzak',10,'⌁','−5 KA ve 12 hasar · 1–3 adım · 3 tur'],['Gizemli Kutu',13,'◆','Rastgele eşya al'],...vitality.extra
].map(([name,price,icon,info],id)=>({id,name,price:id===5?6:Math.round(price*.55),icon,info,range:vitality.ranges[id],rarity:price>=24?'Destansı':price>=15?'Nadir':'Yaygın'}));
const tiles='safe gain luck chest shop loss duel shop gain safe chest portal luck gain loss safe duel gain chest shop portal gain luck safe loss chest duel shop gain luck safe gain chest loss portal shop duel gain luck chest safe shop loss gain'.split(' ');
const hazards={6:8,15:10,25:9,34:16,43:12};
const jump=n=>(n-1)%44+1;
const forks=[1,8,15,22,29,36,42,...skyways.keys()];
// A contract starts on the first walking stop and pays only at the last.
// Crossing a portal, swapping positions or reconnecting never synthesizes steps.
const contracts=[
 [1,'Liman teslimatı','Batık hazinesi',5,8],
 [8,'Peri postası','Kayıp tohum',6,9],
 [15,'Buz devriyesi','Kristal toplama',8,5],
 [22,'Saray nöbeti','Muhafız devriyesi',8,6],
 [29,'Demirci siparişi','Kor madeni',6,9],
 [36,'Antik mühür','Gizli tablet',8,5]
].map(([fork,main,side,a,b])=>{
 const j=junctions.find(x=>x.fork===fork);
 return {fork,lanes:[{name:main,steps:j.main,reward:Math.round(a*.4)},{name:side,steps:j.side,reward:Math.round(b*.4)}]};
});
const compare=(a,b)=>b.crowns-a.crowns||b.cash-a.cash||b.wins-a.wins;
function raceReward(index,count,chaos=false){
 if(!Number.isInteger(index)||!Number.isInteger(count)||count<2||count>8||index<0||index>=count)return 0;
 return Math.round([12,9,7,5,4,3,2,1][Math.round(index*7/Math.max(4,count-1))]*(chaos?1.5:1));
}
function createRace(seats,max,random,price=60,{branching=false,stockRandom}={}){
 const boardTiles=tiles.slice();
 if(branching)for(const node of [21,35])boardTiles[node-1]='safe';
 const people=seats.map(({slot})=>({slot,cash:20,crowns:0,wins:0,items:[9],dice:0,steps:0,chests:0,hits:0,uses:0,rise:0,worst:1}));
 function impact(source,victim,seat,power){
  const before=victim.hp,wasSafe=victim.protected;
  const charged=source?.tpPower && !wasSafe && !victim.shield && power>0;
  const message=vitality.hurt(victim,seat,charged?2*power:power,round);
  if(charged && (victim.protected || victim.hp<before))source.tpPower=false;
  if(source&&!wasSafe){
   source.damage+=victim.protected?before:Math.max(0,before-victim.hp);
   if(victim.protected)source.knockouts++;
  }
  return message;
 }
 const at=p=>people.find(x=>x.slot===p.slot);
 if(branching)for(const p of people){p.damage=0;p.knockouts=0;p.hp=100;p.strikes=0;p.protected=false;p.origin=null;p.completed=[];p.contract=null;p.contractKA=0}
 function walkContracts(player,path,events){
  for(const node of path){
   const active=player.contract;
   if(active){
    const lane=contracts.find(q=>q.fork===active.fork).lanes[active.index];
    if(node!==lane.steps[active.next])player.contract=null;
    else if(++active.next===lane.steps.length){
     player.completed.push(active.fork);player.contract=null;
     player.cash+=lane.reward;player.contractKA+=lane.reward;
     events.push(lane.name+' +'+lane.reward+' KA');
    }
   }
   if(player.contract)continue;
   const quest=contracts.find(q=>q.lanes.some(l=>l.steps[0]===node));
   if(quest&&!player.completed.includes(quest.fork)){
    player.contract={fork:quest.fork,index:Number(quest.lanes[1].steps[0]===node),next:1};
   }
  }
 }
 let collision=null,duel=null,itemCue=null,itemTarget=null,arrival=null;
 let crowns=branching?[]:[max===5?7:10],traps=[],round=1,used=false,fast=false,offer=null,event='',serial=0,boost=null;
 const chaos=()=>round>max-(max===5?1:max===10?2:3);
 const say=s=>{event=s;serial++};
 const pick=a=>a[random(0,a.length)];
 // Optional transfers trigger only after landing. Declining keeps the walking route.
 function links(){
  if(!branching)return [];
  return [
   {from:3,to:24,cost:6,name:'Kraliyet vapuru'},
   {from:16,to:18,cost:0,name:'Buz kaydırağı'},
   ...(round%2?[{from:30,to:6,cost:8,name:'Lav köprüsü'}]:[]),

   {from:40,to:9,cost:5,name:'Antik kapı'}
  ];
 }
 function spawn(old){
  if(branching){crowns.push(chooseCrown(seats,crowns,old,random,links().filter(l=>!l.cost),people.filter(p=>p.cash>=price).map(p=>p.slot),max===5,people.map(p=>p.crowns)));return;}
  const valid=tiles.map((_,i)=>i+1).filter(n=>n!==old&&!crowns.includes(n)&&seats.every(p=>p.node!==n));
  // Prefer reachable targets ahead of the pack, without pinning the next crown to the buyer.
  const score=n=>Math.min(...seats.map(p=>(n-p.node+44)%44));
  const near=valid.filter(n=>score(n)>=4&&score(n)<=10);
  crowns.push(pick(near.length?near:valid));
 }
 if(branching)spawn();
 const reward=i=>raceReward(i,people.length,chaos());
 const deck=branching?catalog:catalog.slice(0,10);
 const merchantStock=createMerchantStock(stockRandom);
 const draw=()=>branching?pick([0,1,2,2,3,4,4,5,6,7,8,10,11,12,12,13,14,15,16,17]):random(0,9);
 function settle(ids,count){
  if(branching){
   for(const p of people){
    const i=ids.indexOf(seats.find(s=>s.slot===p.slot).id);
    p.bonus=null;p.strikes=0;p.protected=p.guardThrough>round;
    if(i<0||i>=count)continue;
    const b=vitality.bonus(p,i,people,round);
    if(b.card!=null){p.items.push(b.card);p.bonus=catalog[b.card].name}
    else if(b.heal){p.hp+=b.heal;p.bonus='+'+b.heal+' ♥'}
    else {p.cash+=b.cash;p.bonus='+'+b.cash+' KA'}
   }
   traps=traps.filter(t=>t.expires>round);
  }
  ids.forEach((id,i)=>{const p=at(seats.find(s=>s.id===id));if(i<count){p.cash+=reward(i);if(!i)p.wins++}});
  const order=[...people].sort(compare);
  order.forEach((p,i)=>{const rank=order.findIndex(q=>!compare(p,q))+1;p.worst=Math.max(rank,p.worst);p.rise=Math.max(p.rise,p.worst-rank)});
  round=Math.min(round+1,max);
  if(chaos()&&crowns.length===1){spawn();say('Final Kaosu · İki taç ve %50 fazla ödül!')}
 }
 function defend(q){if(!q.shield)return false;q.shield=false;say('Kalkan saldırıyı durdurdu');return true}
 function use(seat,r){
  if(!branching&&r.action==='route'&&typeof r.fast==='boolean'){fast=r.fast;return true}
  const p=at(seat),i=r.item,k=p.items.indexOf(i),target=seats.find(s=>s.slot===r.toSlot&&s!==seat);
  if(used||r.action!=='use'||k<0)return false;
  const aimed=[2,3,5,10,13,16].includes(i),victims=branching&&vitality.ranges[i]?vitality.targets(seats,people,seat,i):[];
  if(aimed&&(!target||branching&&!victims.includes(target))||i===14&&!victims.length||i===12&&p.hp===100||i===15&&(!p.origin||p.origin===seat.node)||(i===4||i===17)&&p.shield||i===6&&p.charm)return false;
  const trapNode=[1,2,3].includes(r.offset)?(branching?routePath(seat.node,r.offset,r.side===true).at(-1):jump(seat.node+r.offset)):null;
  if([8,11].includes(i)&&(!trapNode||traps.some(t=>t.node===trapNode)||branching&&(trapNode===1||traps.filter(t=>t.slot===p.slot).length>=2)))return false;
  itemCue=i;itemTarget=aimed?target.slot:null;used=true;p.items.splice(k,1);p.uses++;say(catalog[i].name);
  if(i===16){
   const q=at(target),from=target.node;
   q.strikes++;
   if(defend(q))return true;
   p.hits++;
   const first=impact(p,q,target,16);
   if(q.protected){say('Yaylı Çizme · '+first);return true}
   // Reverse one permanent road only. At merges prefer the main lane.
   // Forced motion grants no crossing, shop, trap or crown rewards.
   target.node=[...primary,...alternates].find(([,to])=>to===from)[0];
   q.contract=null;
   const other=seats.find(s=>s!==seat&&s!==target&&s.node===target.node&&!at(s).protected&&at(s).strikes<2);
   let message='Yaylı Çizme · '+first+' → #'+target.node;
   if(other){
    const v=at(other);v.strikes++;collision=v.slot;
    if(!v.shield)p.hits++;
    message+=' · Çarpışma '+impact(p,v,other,8);
   }
   say(message);
  }else if(i===17){
   const heal=Math.min(15,100-p.hp);
   p.hp+=heal;p.ice=false;p.shield=true;
   say('Kutup Pelerini · Kalkan'+(heal?' · +'+heal+' ♥':''));
  }else if(i===10||i===13||i===14){
   const hits=[];
   for(const s of i===14?victims:[target]){
    const q=at(s);q.strikes++;
    if(i===13)q.shield=false;
    if(!q.shield)p.hits++;
    hits.push(impact(p,q,s,i===10?32:i===13?14:20,round));
   }
   say(catalog[i].name+' · '+[...new Set(hits)].join(' · '));
  }else if(i===12){const add=Math.min(35,100-p.hp);p.hp+=add;say('Şifa · +'+add+' ♥')}
  else if(i===15){seat.node=p.origin;p.origin=null;p.contract=null;say('Zaman İzi · #'+seat.node)}
  else if([2,3,5].includes(i)){
   const q=at(target);if(branching)q.strikes++;if(defend(q))return true;
   p.hits++;
   if(i===2)q.ice=true;
   if(i===3){[seat.node,target.node]=[target.node,seat.node];if(branching)p.contract=q.contract=null}
   if(i===5){const x=Math.min(8,q.cash);q.cash-=x;p.cash+=x;say('Para Hırsızı · '+x+' KA')}
  }else if(i===4)p.shield=true;
  else if(i===6)p.charm=true;
  else if(i===8||i===11)traps.push({node:trapNode,slot:p.slot,kind:i,expires:round+2});
  else if(i===9){const next=draw();p.items.push(next);say("Kutu · "+catalog[next].name)}
  else boost=i;
  return true;
 }
 function roll(seat,rng){
  const p=at(seat),faces=[rng(boost===7&&!p.ice?4:1,p.ice?4:7)];
  if(boost===0&&!p.ice)faces.push(rng(1,7));
  const total=Math.min(p.ice?3:12,faces.reduce((a,b)=>a+b)+(boost===1?5:0));
  p.ice=false;p.dice+=faces.reduce((a,b)=>a+b);p.steps+=total;
  if(branching)p.origin=seat.node;
  if(branching)return {faces,path:routePath(seat.node,total,fast),value:faces[0],total};
  let n=seat.node;const path=[];
  for(let i=0;i<total;i++){n=jump(n+(fast&&forks.includes(n)&&!skyways.has(n)?4:1));path.push(n)}
  return {faces,path,value:faces[0],total};
 }
 function arrive(seat,path,walk=null,checkpoint=false){
  collision=itemCue=itemTarget=null;const p=at(seat),events=[],landed=seat.node,priorReward=p.contractKA,cashBefore=p.cash,itemsBefore=p.items.slice();let buy=null;
  const wasProtected=p.protected;let previous=walk?.from??p.origin,sprung=walk?.sprung??false;
  // Capture each resolved hazard at its real stop, including a spent shield
  // followed by damage. Never infer trap loss from the final wallet balance.
  const contacts=[];
  function resolveContact(node,kind,power,owner=null,loss=0){
   const shield=p.shield,hp=p.hp;
   const message=owner?impact(owner,p,seat,power):vitality.hurt(p,seat,power,round);
   if(!wasProtected)contacts.push({node,kind,blocked:!!shield,damage:p.protected?hp:hp-p.hp,reborn:p.protected,loss});
   return message;
  }
  for(const node of path){
   if(branching){
    const crossing=skyways.get(previous);
    if(crossing?.to===node){
     events.push(crossing.name+' · '+resolveContact(node,'crossing',crossing.damage));
     // The two central gates share a single bounty per player per round.
     if((previous===13||previous===5)&&!p.protected&&p.gateRound!==round){
      const grant=people.some(q=>q.crowns>p.crowns)?4:2;
      p.gateRound=round;p.cash+=grant;events.push('Yıldız Kapısı · +'+grant+' KA');
     }
    }
    previous=node;
    if(!wasProtected&&p.protected)break;
   }
   const j=sprung?-1:traps.findIndex(t=>t.node===node&&t.slot!==p.slot);
   if(j!==-1&&branching&&!p.protected){
    const [trap]=traps.splice(j,1);sprung=true;if(walk)walk.sprung=true;
    const loss=trap.kind===8&&!p.shield?Math.min(p.cash,5):0;
    p.cash-=loss;
    events.push(catalog[trap.kind].name+' · '+resolveContact(node,trap.kind===8?'snare':'mine',trap.kind===8?12:26,at(trap),loss)+(loss?' · −'+loss+' KA':''));
    if(!wasProtected&&p.protected)break;
   }else if(j!==-1&&!branching){traps.splice(j,1);if(!defend(p)){p.cash=Math.max(0,p.cash-5);events.push('Tuzak −5 KA')}else events.push('Kalkan')}
   if(!walk&&!buy&&crowns.includes(node))buy=node;
  }
  if(!checkpoint&&branching&&!p.protected){
   const hazard=hazards[landed];
   if(hazard)events.push('Bölge tehlikesi · '+resolveContact(landed,'hazard',hazard));
  }
  if(branching&&!wasProtected&&p.protected){
   offer={buy:null,shop:false,transfer:null};say(events.join(' · '));
   arrival={serial,contacts,slot:p.slot,node:landed,tile:'safe',transport:'Yeniden doğuş',to:1,cashDelta:p.cash-cashBefore,contractReward:0};return;
  }
  if(branching)walkContracts(p,path,events);
  if(checkpoint){
   offer={buy:landed,shop:false,checkpoint:true};
   say([...events,'Taç #'+landed+' · '+price+' KA'].join(' · '));
   arrival={serial,contacts,slot:p.slot,node:landed,to:landed,tile:'safe',cashDelta:p.cash-cashBefore,contractReward:p.contractKA-priorReward,crown:landed,crownPrice:price,canBuy:p.cash>=price};
   return;
  }
  // A loop may pass a crown, but cannot cash the same tile twice on this roll.
  const loop=branching&&(walk?.visited.has(landed)||landed===p.origin||path.slice(0,-1).includes(landed));
  const tile=boardTiles[seat.node-1];
  let delta=0;
  if(loop)events.push('Dönüş · ek durak ödülü yok');
  if(!loop&&tile==='gain')delta=random(3,6);
  if(tile==='loss')delta=-random(3,7);
  if(!loop&&tile==='luck'){delta=p.charm?8:pick([-5,2,4,7]);p.charm=false}
  if(tile==='portal'){if(branching){p.contract=null;p.tpPower=true;}seat.node=jump(seat.node+11);events.push('Portal → '+seat.node);if(!buy&&crowns.includes(seat.node))buy=seat.node}
  if(!loop&&tile==='chest'){p.chests++;if(p.items.length<3&&random(0,2)){const i=branching?draw():random(0,10);p.items.push(i);events.push('Sandık · '+catalog[i].name)}else delta=6}
  if(!loop&&tile==='duel'){
   const q=pick(people.filter(x=>x!==p));
   duel={slots:[p.slot,q.slot],moves:new Map()};events.push('Taş · Kağıt · Makas — 6 KA');
  }
  if(delta){delta=Math.max(-p.cash,delta);p.cash+=delta;events.push((delta>0?'+':'')+delta+' KA')}
  if(buy)events.push('Taç #'+buy+' · '+price+' KA');
  offer={buy,shop:tile==='shop',...(branching&&tile==='shop'?{stock:merchantStock(landed,round)}:{}),transfer:links().find(l=>l.from===landed)??null};say(events.join(' · ')|| (offer.shop?'Gezgin dükkânı':'Güvenli durak'));
  arrival={serial,...(contacts.length?{contacts}:{}),impact:events.filter(x=>/♥|Kalkan|koruması/.test(x)).join(' · '),slot:seat.slot,node:landed,tile,to:seat.node,contractReward:branching?p.contractKA-priorReward:0,cashDelta:p.cash-cashBefore,item:p.items.length>itemsBefore.length?catalog[p.items.at(-1)]?.name:null,crown:buy,crownPrice:price,canBuy:!!buy&&p.cash>=price,duel:!!duel};
 }
 function settleDuel(){
  if(!duel)return;
  const [a,b]=duel.slots,[x,y]=duel.slots.map(s=>duel.moves.get(s));
  const winner=x===y?null:y===undefined||(x!==undefined&&(x-y+3)%3===1)?a:b;
  if(winner!==null)people.find(p=>p.slot===winner).cash+=6;
  const name=i=>['Taş','Kağıt','Makas'][i]??'Pas';
  say(name(x)+' / '+name(y)+' · '+(winner===null?'Berabere':'Oyuncu '+(winner+1)+' +6 KA'));duel=null;
 }
 function play(slot,move){
  if(!duel?.slots.includes(slot)||duel.moves.has(slot)||![0,1,2].includes(move))return false;
  duel.moves.set(slot,move);if(duel.moves.size===2)settleDuel();return true
 }
 function needsChoice(seat){
  const p=at(seat);return offer.checkpoint||(offer.transfer&&p.cash>=offer.transfer.cost)||(offer.buy&&p.cash>=price)||(offer.shop&&(branching||p.items.length<3)&&(branching?offer.stock?.items.some(id=>p.cash>=deck[id].price):p.cash>=10));
 }
 function purchase(seat,r){
  const p=at(seat);
  if(r.action==='transfer'){
   const link=offer?.transfer;
   if(!link||seat.node!==link.from||p.cash<link.cost||(offer.buy&&p.cash>=price))return false;
   p.cash-=link.cost;
   p.tpPower=true;seat.node=link.to;p.contract=null;
   offer.transfer=null;
   offer.buy=crowns.includes(link.to)?link.to:null;
   say('Portal · '+link.name+' → #'+link.to+(link.cost?' · −'+link.cost+' KA':''));
   arrival={serial,slot:p.slot,node:link.from,tile:'portal',transport:link.name,to:link.to,cashDelta:-link.cost,crown:offer.buy,crownPrice:price,canBuy:!!offer.buy&&p.cash>=price};
   return true;
  }
  if(r.action==='crown'&&offer.buy&&p.cash>=price){
   const n=offer.buy;offer.buy=null;p.cash-=price;p.crowns++;crowns.splice(crowns.indexOf(n),1);spawn(n);say('♛ Taç alındı · Yeni hedef #'+crowns.at(-1));return true;
  }
  const item=Number.isInteger(r.item)&&deck[r.item];
  if(r.action!=='shop'||!offer?.shop||!item||p.cash<item.price)return false;
  if(branching&&(offer.stock?.node!==seat.node||!offer.stock.items.includes(item.id)))return false;
  if(p.items.length>=3){
   if(!branching||![0,1,2].includes(r.replace)||r.previous!==p.items[r.replace])return false;
   p.items.splice(r.replace,1,item.id);
  }else p.items.push(item.id);
  p.cash-=item.price;offer.shop=false;say(item.name+' alındı');return true;
 }
 function standings(){
  const rows=[...people].sort(compare);
  return rows.map(p=>({...p,rank:rows.findIndex(q=>!compare(p,q))+1,titles:Object.entries({damage:'Fırtına',knockouts:'Liman Kaptanı',wins:'Mini Oyun Ustası',dice:'Şans Tanrısı',hits:'Kaos Ustası',cash:'Zengin Baron',rise:'Geri Dönüş Kralı',steps:'Gezgin',chests:'Hazine Avcısı',uses:'Strateji Ustası'}).filter(([key])=>p[key]&&p[key]===Math.max(...people.map(q=>q[key]))).map(([,v])=>v)}))
 }
 return {resume(){offer=arrival=null},play,settleDuel,dueling:()=>!!duel,needsChoice,settle,reward,roll,use,arrive,purchase,standings,reset(){settleDuel();collision=itemCue=itemTarget=null;arrival=null;used=fast=false;boost=offer=null},
 snapshot:()=>structuredClone({race:true,branching,...(branching?{junctions,contracts,hazards,links:links()}:{}),itemCue,itemTarget,...(collision!=null?{collision}:{}),arrival,duel:duel?{slots:duel.slots,ready:[...duel.moves.keys()]}:null,rewards:people.map((_,i)=>reward(i)),players:branching?people.map((p,i)=>({...p,targets:Object.fromEntries(Object.keys(vitality.ranges).map(id=>[id,vitality.targets(seats,people,seats[i],id).map(q=>q.slot)]))})):people,crowns,price,chaos:chaos(),traps,used,fast,offer,event,serial,boost,catalog:deck,tiles:boardTiles,forks:branching?forks:forks.filter(n=>!skyways.has(n)),properties:[]})};
}
module.exports={createRace,compare,forks,jump,raceReward};
