'use strict';
const {junctions,routePath,chooseCrown}=require('./crown-routes.cjs');
const catalog=[
 ['Çift Zar',24,'⚄','İki zarın toplamı'],['Roket',22,'➤','Zara 5 adım ekle'],
 ['Buz Kristali',15,'❄','Rakibin sonraki zarını 3 ile sınırla'],['Yer Değiştirme',32,'⇄','Rakiple yer değiştir'],
 ['Koruma Kalkanı',14,'⬡','Bir saldırıyı engelle'],['Para Hırsızı',17,'♟','En fazla 22 KA al'],
 ['Şans Tılsımı',12,'✧','İlk şans olayını kazanca çevir'],['Kontrollü Zar',18,'⚂','4–6 arası at'],
 ['Tuzak',10,'⌁','Önündeki üç kareden birinde rakibe 14 KA kaybettir'],['Gizemli Kutu',13,'◆','Rastgele eşya al']
].map(([name,price,icon,info],id)=>({id,name,price,icon,info,rarity:price>=24?'Destansı':price>=15?'Nadir':'Yaygın'}));
const tiles='safe gain luck chest shop loss duel shop gain safe chest portal luck gain loss safe duel gain chest shop portal gain luck safe loss chest duel shop gain luck safe gain chest loss portal shop duel gain luck chest safe shop loss gain'.split(' ');
const jump=n=>(n-1)%44+1;
const forks=[1,8,15,22,29,36,42];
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
 return {fork,lanes:[{name:main,steps:j.main,reward:a},{name:side,steps:j.side,reward:b}]};
});
const compare=(a,b)=>b.crowns-a.crowns||b.cash-a.cash||b.wins-a.wins;
function raceReward(index,count,chaos=false){
 if(!Number.isInteger(index)||!Number.isInteger(count)||count<2||count>8||index<0||index>=count)return 0;
 return Math.round([40,30,25,20,15,10,5,3][Math.round(index*7/Math.max(4,count-1))]*(chaos?1.5:1));
}
function createRace(seats,max,random,price=max===5?60:max===10?65:80,{branching=false}={}){
 const people=seats.map(({slot})=>({slot,cash:max===5?60:50,crowns:0,wins:0,items:[9],dice:0,steps:0,chests:0,hits:0,uses:0,rise:0,worst:1}));
 const at=p=>people.find(x=>x.slot===p.slot);
 if(branching)for(const p of people){p.completed=[];p.contract=null;p.contractKA=0}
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
 let duel=null,itemCue=null,itemTarget=null,arrival=null;
 let crowns=branching?[]:[max===5?7:10],traps=[],round=1,used=false,fast=false,offer=null,event='',serial=0,boost=null;
 const chaos=()=>round>max-(max===5?1:max===10?2:3);
 const say=s=>{event=s;serial++};
 const pick=a=>a[random(0,a.length)];
 // Optional transfers trigger only after landing. Declining keeps the walking route.
 function links(){
  if(!branching)return [];
  return [
   {from:3,to:24,cost:6,name:'Kraliyet vapuru'},
   {from:11,to:round%2?32:40,cost:0,name:'Peri patikası'},
   {from:16,to:18,cost:0,name:'Buz kaydırağı'},
   {from:24,to:38,cost:4,name:'Saray tüneli'},
   ...(round%2?[{from:30,to:6,cost:8,name:'Lav köprüsü'}]:[]),
   {from:40,to:9,cost:5,name:'Antik kapı'}
  ];
 }
 function spawn(old){
  if(branching){crowns.push(chooseCrown(seats,crowns,old,random,links(),people.filter(p=>p.cash>=price).map(p=>p.slot),max===5));return;}
  const valid=tiles.map((_,i)=>i+1).filter(n=>n!==old&&!crowns.includes(n)&&seats.every(p=>p.node!==n));
  // Prefer reachable targets ahead of the pack, without pinning the next crown to the buyer.
  const score=n=>Math.min(...seats.map(p=>(n-p.node+44)%44));
  const near=valid.filter(n=>score(n)>=4&&score(n)<=10);
  crowns.push(pick(near.length?near:valid));
 }
 if(branching)spawn();
 const reward=i=>raceReward(i,people.length,chaos());
 function settle(ids,count){
  ids.forEach((id,i)=>{const p=at(seats.find(s=>s.id===id));if(i<count){p.cash+=reward(i);if(!i)p.wins++}});
  const order=[...people].sort(compare);
  order.forEach((p,i)=>{const rank=order.findIndex(q=>!compare(p,q))+1;p.worst=Math.max(rank,p.worst);p.rise=Math.max(p.rise,p.worst-rank)});
  round=Math.min(round+1,max);
  if(chaos()&&crowns.length===1){spawn();say('Final Kaosu · İki taç ve %50 fazla ödül!')}
 }
 function defend(q){if(!q.shield)return false;q.shield=false;say('Kalkan saldırıyı durdurdu');return true}
 function use(seat,r){
  if(r.action==='route'&&typeof r.fast==='boolean'){fast=r.fast;return true}
  const p=at(seat),i=r.item,k=p.items.indexOf(i),target=seats.find(s=>s.slot===r.toSlot&&s!==seat);
  if(used||r.action!=='use'||k<0)return false;
  if([2,3,5].includes(i)&&!target||i===4&&p.shield||i===6&&p.charm)return false;
  const trapNode=branching&&[1,2,3].includes(r.offset)?routePath(seat.node,r.offset,false).at(-1):jump(seat.node+r.offset);
  if(i===8&&(![1,2,3].includes(r.offset)||traps.some(t=>t.node===trapNode)))return false;
  itemCue=i;itemTarget=[2,3,5].includes(i)?target.slot:null;used=true;p.items.splice(k,1);p.uses++;say(catalog[i].name);
  if([2,3,5].includes(i)){
   const q=at(target);if(defend(q))return true;
   p.hits++;
   if(i===2)q.ice=true;
   if(i===3){[seat.node,target.node]=[target.node,seat.node];if(branching)p.contract=q.contract=null}
   if(i===5){const x=Math.min(22,q.cash);q.cash-=x;p.cash+=x;say('Para Hırsızı · '+x+' KA')}
  }else if(i===4)p.shield=true;
  else if(i===6)p.charm=true;
  else if(i===8)traps.push({node:trapNode,slot:p.slot});
  else if(i===9)p.items.push(random(0,9));
  else boost=i;
  return true;
 }
 function roll(seat,rng){
  const p=at(seat),faces=[rng(boost===7&&!p.ice?4:1,p.ice?4:7)];
  if(boost===0&&!p.ice)faces.push(rng(1,7));
  const total=Math.min(p.ice?3:12,faces.reduce((a,b)=>a+b)+(boost===1?5:0));
  p.ice=false;p.dice+=faces.reduce((a,b)=>a+b);p.steps+=total;
  if(branching)return {faces,path:routePath(seat.node,total,fast),value:faces[0],total};
  let n=seat.node;const path=[];
  for(let i=0;i<total;i++){n=jump(n+(fast&&forks.includes(n)?4:1));path.push(n)}
  return {faces,path,value:faces[0],total};
 }
 function arrive(seat,path){
  itemCue=itemTarget=null;const p=at(seat),events=[],landed=seat.node,priorReward=p.contractKA,cashBefore=p.cash,itemsBefore=p.items.slice();let buy=null;
  for(const node of path){
   const j=traps.findIndex(t=>t.node===node&&t.slot!==p.slot);
   if(j!==-1){traps.splice(j,1);if(!defend(p)){p.cash=Math.max(0,p.cash-14);events.push('Tuzak −14 KA')}else events.push('Kalkan')}
   if(!buy&&crowns.includes(node))buy=node;
  }
  if(branching)walkContracts(p,path,events);
  const tile=tiles[seat.node-1];
  let delta=0;
  if(tile==='gain')delta=14;
  if(tile==='loss')delta=-9;
  if(tile==='luck'){delta=p.charm?28:pick([-10,8,18,24]);p.charm=false}
  if(tile==='portal'){if(branching)p.contract=null;seat.node=jump(seat.node+11);events.push('Portal → '+seat.node);if(!buy&&crowns.includes(seat.node))buy=seat.node}
  if(tile==='chest'){p.chests++;if(p.items.length<3&&random(0,2)){const i=random(0,10);p.items.push(i);events.push('Sandık · '+catalog[i].name)}else delta=20}
  if(tile==='duel'){
   const q=pick(people.filter(x=>x!==p));
   duel={slots:[p.slot,q.slot],moves:new Map()};events.push('Taş · Kağıt · Makas — 18 KA');
  }
  if(delta){delta=Math.max(-p.cash,delta);p.cash+=delta;events.push((delta>0?'+':'')+delta+' KA')}
  if(buy)events.push('Taç #'+buy+' · '+price+' KA');
  offer={buy,shop:tile==='shop',transfer:links().find(l=>l.from===landed)??null};say(events.join(' · ')|| (offer.shop?'Gezgin dükkânı':'Güvenli durak'));
  arrival={serial,slot:seat.slot,node:landed,tile,to:seat.node,contractReward:branching?p.contractKA-priorReward:0,cashDelta:p.cash-cashBefore,item:p.items.length>itemsBefore.length?catalog[p.items.at(-1)]?.name:null,crown:buy,crownPrice:price,canBuy:!!buy&&p.cash>=price,duel:!!duel};
 }
 function settleDuel(){
  if(!duel)return;
  const [a,b]=duel.slots,[x,y]=duel.slots.map(s=>duel.moves.get(s));
  const winner=x===y?null:y===undefined||(x!==undefined&&(x-y+3)%3===1)?a:b;
  if(winner!==null)people.find(p=>p.slot===winner).cash+=18;
  const name=i=>['Taş','Kağıt','Makas'][i]??'Pas';
  say(name(x)+' / '+name(y)+' · '+(winner===null?'Berabere':'Oyuncu '+(winner+1)+' +18 KA'));duel=null;
 }
 function play(slot,move){
  if(!duel?.slots.includes(slot)||duel.moves.has(slot)||![0,1,2].includes(move))return false;
  duel.moves.set(slot,move);if(duel.moves.size===2)settleDuel();return true
 }
 function needsChoice(seat){
  const p=at(seat);return (offer.transfer&&p.cash>=offer.transfer.cost)||(offer.buy&&p.cash>=price)||(offer.shop&&p.items.length<3&&p.cash>=10);
 }
 function purchase(seat,r){
  const p=at(seat);
  if(r.action==='transfer'){
   const link=offer?.transfer;
   if(!link||seat.node!==link.from||p.cash<link.cost||(offer.buy&&p.cash>=price))return false;
   p.cash-=link.cost;
   seat.node=link.to;p.contract=null;
   offer.transfer=null;
   offer.buy=crowns.includes(link.to)?link.to:null;
   say('Portal · '+link.name+' → #'+link.to+(link.cost?' · −'+link.cost+' KA':''));
   arrival={serial,slot:p.slot,node:link.from,tile:'portal',transport:link.name,to:link.to,cashDelta:-link.cost,crown:offer.buy,crownPrice:price,canBuy:!!offer.buy&&p.cash>=price};
   return true;
  }
  if(r.action==='crown'&&offer.buy&&p.cash>=price){
   const n=offer.buy;offer.buy=null;p.cash-=price;p.crowns++;crowns.splice(crowns.indexOf(n),1);spawn(n);say('♛ Taç alındı · Yeni hedef #'+crowns.at(-1));return true;
  }
  const item=Number.isInteger(r.item)&&catalog[r.item];
  if(r.action!=='shop'||!offer.shop||!item||p.cash<item.price||p.items.length>=3)return false;
  p.items.push(item.id);p.cash-=item.price;offer.shop=false;say(item.name+' alındı');return true;
 }
 function standings(){
  const rows=[...people].sort(compare);
  return rows.map(p=>({...p,rank:rows.findIndex(q=>!compare(p,q))+1,titles:Object.entries({wins:'Mini Oyun Ustası',dice:'Şans Tanrısı',hits:'Kaos Ustası',cash:'Zengin Baron',rise:'Geri Dönüş Kralı',steps:'Gezgin',chests:'Hazine Avcısı',uses:'Strateji Ustası'}).filter(([key])=>p[key]&&p[key]===Math.max(...people.map(q=>q[key]))).map(([,v])=>v)}))
 }
 return {play,settleDuel,dueling:()=>!!duel,needsChoice,settle,reward,roll,use,arrive,purchase,standings,reset(){settleDuel();itemCue=itemTarget=null;arrival=null;used=fast=false;boost=offer=null},
 snapshot:()=>structuredClone({race:true,branching,...(branching?{junctions,contracts,links:links()}:{}),itemCue,itemTarget,arrival,duel:duel?{slots:duel.slots,ready:[...duel.moves.keys()]}:null,rewards:people.map((_,i)=>reward(i)),players:people,crowns,price,chaos:chaos(),traps,used,fast,offer,event,serial,boost,catalog,tiles,forks,properties:[]})};
}
module.exports={createRace,compare,forks,jump,raceReward};
