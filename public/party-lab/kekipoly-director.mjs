import {openingShot} from './crown-opening-shot.mjs?v=1';
import {createPodium,createFinalPodium} from './crown-podium.mjs?v=showtime1';
import {score} from './kekipoly-score.mjs?v=field1';
const kinds=['reflex','color','length','timing','luck','glass','balance','ice','fishing','monster'];
import {palettes} from './kekipoly-stage.mjs?v=field1';

import {contactTime,hitKind} from './crown-contact-fx.mjs?v=impact2';
import {impactSound,landingImpactKind} from './crown-impact-motion.mjs?v=impact2';
import {decorateItem} from './crown-ui.mjs?v=rewards1';
import {awardRows,awardStat} from './crown-award-rows.mjs?v=field1';

export function direct(T,scene,camera){
 const audio=score(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const awards=document.createElement('section');awards.className='kp-awards';awards.hidden=true;document.body.append(awards);
 let awardId=null;
 function showAwards(s,r){
  awards.hidden=!r?.awards;
  document.body.classList.toggle('kp-paying',!awards.hidden);
  if(awards.hidden){awardId=null;return;}
  const key=JSON.stringify([s.matchId,r.id,r.round,r.awards,r.ranking,s.players.map(p=>[p.slot,p.name])]);
  if(awardId===key)return;
  awardId=key;awards.replaceChildren();awards.setAttribute('aria-label','Mini oyun sıralaması ve ödüller');
  const header=document.createElement('header'),heading=document.createElement('strong'),personal=document.createElement('span');
  const rows=awardRows(r),mine=rows.find(a=>a.slot===s.you);
  heading.textContent='Tur ödülleri';personal.textContent=mine?mine.rank+'. sıra':'';
  header.append(heading,personal);awards.append(header);
  for(const [i,a] of rows.entries()){
   const row=document.createElement('div'),name=document.createElement('strong'),ka=document.createElement('b'),bonus=document.createElement('span'),face=document.createElement('i');
   row.style.setProperty('--award-delay',i*55+'ms');row.dataset.mine=String(a.slot===s.you);row.dataset.rank=String(a.rank??'');face.className='kp-award-face';
   face.style.setProperty('--portrait','var(--face-'+a.slot+',none)');face.style.setProperty('--seat-color',['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'][a.slot]);
   name.textContent=(a.rank==null?'':a.rank+'. ')+(s.players.find(p=>p.slot===a.slot)?.name||'Oyuncu '+(a.slot+1));
   ka.textContent='+'+a.ka+' KA';ka.className='kp-purse';
   const card=s.economy?.catalog?.find(c=>c.name===a.bonus);
   if(card){decorateItem(bonus,card);bonus.title=card.name;bonus.setAttribute('aria-label',card.name);bonus.className='kp-prize'}
   else bonus.textContent=a.bonus||'';const stat=document.createElement('small');stat.textContent=awardStat(a.score);
   name.append(stat);row.append(face,name,ka,bonus);awards.append(row);
  }
 }
 let podium=null,finalPodium=null,finalResult=null,result=null,paidRound=null,connected=false,matchId=null,seedFrame=false;
 const el=(cls)=>{const n=document.createElement('div');n.className=cls;n.hidden=true;document.body.append(n);return n};
 const title=el('kp-cue'),cast=el('kp-cast'),turn=el('kp-turn');
 title.setAttribute('role','status');const active=new T.Mesh(new T.RingGeometry(.84,.91,48),new T.MeshBasicMaterial({color:0xffdc82,transparent:true,side:T.DoubleSide,depthWrite:false}));
 active.rotation.x=-Math.PI/2;active.visible=false;scene.add(active);
 const missions=new Map(),gains=new Map(),balances=new Map();
 function cashChanges(eco){
  for(const player of eco.players){
   const delta=player.cash-balances.get(player.slot);
   balances.set(player.slot,player.cash);
   if(!delta||game>=0)continue;
   const node=gains.get(player.slot)?.node??el('kp-cash');
   node.textContent=(delta>0?'+':'')+delta+' KA';
   node.style.cssText='position:fixed;pointer-events:none;z-index:22;left:0;top:0;font:bold 18px system-ui;text-shadow:0 2px 4px #160e28,0 0 5px #160e28;color:'+(delta>0?'#ffe595':'#ff8794');
   gains.set(player.slot,{node,start:performance.now()});
  }
 }
 const bubbles=new Map(),v=new T.Vector3();
 let eventNo=null,knownCrowns=null,timeout,turnKey,phase='',prevCash,upgrades,previousStatus,roundKey,startKey,game=-1,opening=false,lastCount,landing='',lastCast,step=-1,ts=0;
 function cue(text,sound){
  clearTimeout(timeout);title.textContent=text;title.hidden=false;
  if(!reduced)title.animate([{opacity:0,transform:'translate(-50%,12px) scale(.9)'},{opacity:1,transform:'translate(-50%,0)'}],{duration:240});
  if(sound)audio.play(sound);timeout=setTimeout(()=>title.hidden=true,1850);
 }
 function chat(e){
  if(!Number.isInteger(e.slot)||typeof e.text!=='string')return;
  let b=bubbles.get(e.slot);
  if(!b){b={node:el('kp-balloon'),messages:[]};bubbles.set(e.slot,b)}
  b.node.dataset.theme=e.style||'default';
  b.messages.push({text:e.text,until:performance.now()+Math.min(8500,3500+e.text.length*38)});
  if(b.messages.length>3)b.messages.shift();
  b.dirty=true;audio.play('note');
 }
 function update(s){
  if(s.chatEvent){if(connected)chat(s.chatEvent);return}
  result=null;finalResult=null;showAwards(s,s.connected?kinds.map(k=>s[k]).find(r=>r?.phase==='results'):null);
  if(!s.connected||!s.players){
   connected=false;audio.setPaused(true);document.body.classList.remove('kp-final');turn.hidden=true;cast.hidden=true;title.hidden=true;lastCast=null;
   for(const b of bubbles.values())b.node.hidden=true;
   return;
  }
  const baseline=!connected||matchId!==s.matchId;connected=true;matchId=s.matchId;
  opening=!!s.opening;
  const final=s.phase==='finished'&&s.economy?.race&&Array.isArray(s.standings)&&s.standings.length>0;
  document.body.classList.toggle('kp-final',!!final);
  if(final)finalResult={id:s.matchId,ranking:s.standings};
  if(s.intro && palettes[s.intro.kind]){
   const [shade,light]=palettes[s.intro.kind];
   document.body.style.setProperty('--kp-light',light);
   document.body.style.setProperty('--kp-shade',shade);
  }
  const who=s.players.find(p=>p.slot===s.activeSlot),mine=s.activeSlot===s.you;
  game=kinds.findIndex(k=>s[k]);audio.setHall(game>=0);audio.setQuiet(s.timing?.phase==='active');audio.theme(s.phase==='finished'?10:game<0&&s.economy?.chaos?9:game>=8?game+3:game+1,Math.floor(((who?.node||1)-1)*6/44));
  const hidden=opening||game>=0||!!s.intro||!who;
  if(baseline){
   const eco=s.economy,me=eco?.players.find(p=>p.slot===s.you),hall=game>=0?s[kinds[game]]:null;
   eventNo=eco?.serial??null;knownCrowns=eco?.race?new Set(eco.crowns??[]):null;prevCash=me?.cash;upgrades=eco&&!eco.race?eco.properties.reduce((a,p)=>a+(p.ownerSlot===s.you?Number(p.level||1):0),0):0;
   missions.clear();balances.clear();for(const p of eco?.players??[]){missions.set(p.slot,p.completed?.length??0);balances.set(p.slot,p.cash);}
   turnKey=s.turn;phase=s.phase;paidRound=s.lastMiniGame?.round??null;roundKey=hall?.id??null;startKey=hall?hall.id+':'+hall.phase:null;previousStatus=hall?.players?.find(p=>p.slot===s.you)?.status;
   lastCount=null;landing='';step=-1;seedFrame=true;
   for(const g of gains.values())g.node.remove();gains.clear();
  }
  audio.setPaused(false);
  if(game>=0||s.intro)for(const b of bubbles.values())b.node.hidden=true;
  turn.hidden=hidden;
  if(!hidden)turn.textContent='Tur '+s.round+'  ·  '+(mine?'Sen':who.name||'Oyuncu '+(who.slot+1));
  document.body.classList.toggle('kp-opening',opening);
  if(!opening){cast.hidden=true;lastCast=null;}
  if(!hidden&&s.phase==='await-roll'&&turnKey!==s.turn){
   turnKey=s.turn;cue(mine?'SIRA SENDE!':'Sıra '+(who.name||'Oyuncu '+(who.slot+1))+' adlı oyuncuda',mine?'turn':'next');
  }
  const eco=s.economy,me=eco?.players.find(p=>p.slot===s.you);
  if(eco?.race&&eventNo===null)eventNo=eco.serial;
  if(eco?.race){
   const crowns=new Set(eco.crowns??[]);
   if(knownCrowns&&[...crowns].some(n=>!knownCrowns.has(n)))audio.play('spawn');
   knownCrowns=crowns;
  }else knownCrowns=null;
  if(eco?.race&&eventNo!==eco.serial){
   eventNo=eco.serial;
   if(eco.event.includes('Taç alındı'))cue(eco.event,'crown');
   else if(eco.event.includes('Final Kaosu'))cue(eco.event,'chaos');
   else if(s.landingCue?.serial===eco.serial){/* contact sound is sampled in frame() */}
   else if(s.cardCue?.serial===eco.serial||eco.itemCue>=10&&eco.used){
    audio.play('item'+eco.itemCue);
    if(eco.itemCue===12||eco.itemCue===17)cue(eco.event);
   }
   else if(eco.event.includes('Kalkan'))audio.play('item4');
   else if(eco.event.includes('Tuzak'))audio.play('trap');
   else if(eco.event.includes('alındı'))cue(eco.event,'buy');
   else if(eco.event.includes('Portal'))audio.play('passage');
   else if(eco.event.includes('Sandık'))audio.play('buy');
   else if(eco.duel)audio.play('duel');
   else if(eco.event.includes('Yeniden doğuş'))cue(eco.event,'out');
   else if(eco.event.includes('Şifa'))cue(eco.event,'gain');
   else if(eco.event.includes('♥'))cue(eco.event,'trap');
   else if(eco.itemCue!=null)audio.play('item'+(eco.itemCue>=10?2:eco.itemCue));
  }
  if(eco?.race){
   for(const q of eco.players){
    const count=q.completed?.length??0;
    if(count>(missions.get(q.slot)??count)&&q.slot===s.you)cue('Görev tamamlandı · '+q.contractKA+' KA toplam','contract');
    missions.set(q.slot,count);
   }
   cashChanges(eco);
  }
  if(me&&eco.race){
   if(prevCash!=null&&prevCash!==me.cash&&!eco.event.includes('alındı'))audio.play(me.cash>prevCash?'gain':'rent');
   prevCash=me.cash;
  }else if(me){
   const n=eco.properties.reduce((a,p)=>a+(p.ownerSlot===s.you?Number(p.level||1):0),0);
   if(prevCash!=null&&prevCash!==me.cash)audio.play(n>upgrades?(eco.active?.upgraded?'upgrade':'buy'):me.cash>prevCash?'gain':'rent');
   prevCash=me.cash;upgrades=n;
  }
  if(s.phase==='finished'&&phase!==s.phase)cue(s.standings?.some(p=>p.slot===s.you&&p.rank===1)?'ŞAMPİYONSUN!':'Maç tamamlandı',s.standings?.some(p=>p.slot===s.you&&p.rank===1)?'win':'finish');
  phase=s.phase;
  if(game<0){
   const paid=s.lastMiniGame;
   if(paid&&paidRound!==paid.round){
    paidRound=paid.round;
    const award=paid.ranking?.find(row=>row.slot===s.you);
    if(award?.reward&&s.phase!=='finished')cue('Mini oyun · +'+award.reward+' KA','gain');
   }
   return;
  }
  const r=s[kinds[game]],key=r.id+':'+r.phase,player=r.players?.find(p=>p.slot===s.you);
  if(eco?.race&&r.phase==='results')result=r;
  if(r.phase!=='results'&&key!==startKey)title.hidden=true;
  if(roundKey!==r.id){roundKey=r.id;previousStatus=null;lastCount=null;if(!['glass','balance','ice','timing'].includes(kinds[game]))audio.play('go',.82+game*.07)}
  if(key!==startKey){
   startKey=key;
   if(r.phase==='results'){
    const i=r.ranking?.findIndex(p=>p.slot===s.you)??-1;
    const rank=i<0?null:r.ranking[i].rank??i+1;
    cue(rank===null?'Tur tamamlandı':rank===1?'BİRİNCİSİN!':rank+'. sıra',['luck','balance','ice'].includes(kinds[game])?null:rank===1?'win':rank===null?'finish':'lose');
   }
  }
  if(player?.status!==previousStatus){
   previousStatus=player?.status;
   if(previousStatus==='eliminated')cue('Elendin',['luck','balance','ice'].includes(kinds[game])?null:'out');
   if(kinds[game]==='color'&&['correct','success','hit'].includes(previousStatus))audio.play('ok');
   if(kinds[game]==='color'&&['wrong','early','miss'].includes(previousStatus))audio.play('miss');
  }
 }
 let announced=null,announcedSeats=new Set(),announcedLanding=null;
 function frame(t,network){
  for(const [id,{node,start}] of gains){
   const u=(t-start)/1300,pawn=network?.getPawn(id);
   if(u>=1||!pawn||game>=0||!network.stats.connected){node.remove();gains.delete(id);continue}
   v.copy(pawn.position);v.y+=3.3;v.project(camera);
   node.hidden=Math.abs(v.z)>1;
   node.style.transform='translate('+Math.round((1+v.x)*innerWidth/2)+'px,'+Math.round((1-v.y)*innerHeight/2-(reduced?0:u*42))+'px) translateX(-50%)';
   node.style.opacity=String(Math.min(1,4*(1-u)));
  }
  const s=network?.stats;if(!s?.connected){active.visible=false;return}
  const attack=s.cardCue;
  if(attack!==announced){announced=attack;announcedSeats.clear();}
  if(attack&&game<0&&t-attack.start<1800){
   const results=Object.entries(attack.impacts??{}).filter(([id,hit])=>!announcedSeats.has(id)&&hitKind(attack.id,hit)&&t-attack.start>=contactTime(attack.id,attack.id===16&&Number(id)!==attack.target));
   if(results.length){
    for(const [id] of results)announcedSeats.add(id);
    const kinds=results.map(([,hit])=>hitKind(attack.id,hit));
    if(!seedFrame){
     const sound=impactSound(kinds,{secondary:attack.id===16&&results.some(([id])=>Number(id)!==attack.target)});
     if(sound)audio.play(sound);
    }
    const summary=results.map(([id,hit])=>{
     const name=Array.from(s.players.find(q=>q.slot===Number(id))?.name??'Rakip').slice(0,12).join('');
     const kind=hitKind(attack.id,hit);
     return name+' '+(kind==='guard'?'◇ Kalkan':kind==='reborn'?'↻ Liman':kind==='frost'?'❄ Dondu':kind==='coins'?'−'+hit.cashLoss+' KA':kind==='portal'?'↔ Yer değişti':'−'+hit.damage+' ♥');
    });
    const damage=results.reduce((n,[,hit])=>n+hit.damage,0);
    cue(summary.length<=2?(attack.id===16&&results.some(([id])=>Number(id)!==attack.target)?'Çarpışma! ':'')+summary.join(' · '):results.length+' hedef · '+damage+' hasar');
   }
  }
  const land=s.landingCue;
  if(land&&land!==announcedLanding&&game<0&&t-land.start>=0&&t-land.start<1000){
   announcedLanding=land;
   const sound=impactSound([landingImpactKind(land)]);if(!seedFrame&&sound)audio.play(sound);
  }
  const suppress=seedFrame;seedFrame=false;
  const slot=s.visual.presented,who=s.players.find(p=>p.slot===slot);
  if(opening&&s.opening){
   const shot=openingShot(s.opening,network.clock(t),s.players);
   const text=who?who.name||'Oyuncu '+(slot+1):shot.stage==='loading'?'Oyuncular hazırlanıyor':shot.stage==='team'?'Taç yarışı başlıyor':'KEKIPOLY';
   const eyebrow=who?'OYUNCU '+(shot.index+1)+' / '+s.players.length:shot.stage==='loading'?'BAĞLANTI':shot.stage==='team'?'HERKES HAZIR':'TAÇ YARIŞI';
   const detail=who?(slot===s.you?'Sen · ':'')+'Yarışmacı':shot.stage==='loading'?s.opening.loaded+'/'+s.players.length+' oyuncu hazır':shot.stage==='team'?'İlk zar için hazırlan':'Altı bölge · Tek taç yarışı';
   const castKey=[shot.stage,slot,text,eyebrow,detail].join('|');
   if(castKey!==lastCast){const previous=lastCast;lastCast=castKey;cast.dataset.stage=shot.stage;cast.replaceChildren();
    for(const [tag,value] of [['small',eyebrow],['strong',text],['span',detail]]){const n=document.createElement(tag);n.textContent=value;cast.append(n);}
    cast.hidden=false;if(!reduced)cast.animate([{opacity:0},{opacity:1}],{duration:220});
    if(!suppress&&(shot.stage!=='loading'||!previous))audio.play(who?'enter':'welcome',1+(slot??0)*.04);
   }
  }
  const seat=network.getPawn(who?.slot??s.activeSlot);
  active.visible=false;
  if(active.visible){active.position.copy(seat.position);active.position.y+=.055;active.material.opacity=reduced?.85:.74+.22*Math.sin(t*.004)}
  const m=s.motion;
  if(m){
   const age=network.clock(t)-m.startedAt;
   const i=[0,1050,1760,2140,2250].filter(x=>age>=x).length;
   if(i&&landing!==m.turn+':'+i){landing=m.turn+':'+i;if(!suppress)audio.play(i===1?'dice':i===5?'reveal':'hit',1+i*.06)}
   const n=Math.floor((network.clock(t)-m.moveAt-(m.fork?Math.max(0,Math.min(network.clock(t),m.fork.until)-m.fork.at):0))/m.stepMs);
   if(n>=0&&step!==m.turn+':'+n){step=m.turn+':'+n;if(!suppress&&n<m.path.length)audio.play('step',1+.12*(n%2))}
  }
  if(s.intro?.launchAt!=null){
   const count=Math.ceil((s.intro.launchAt-network.clock(t))/1000);
   if(count>0&&count!==lastCount){lastCount=count;if(!suppress&&count<=3)audio.play('count',1.3-count*.07)}
  }
  if(t-ts<32)return;ts=t;
  if(!bubbles.size)return;
  const boxes=[];
  for(const player of s.players){
   const p=network.getPawn(player.slot);if(!p)continue;
   v.copy(p.position);v.y+=p.userData.label?.position.y||2;v.project(camera);
   const x=(1+v.x)*innerWidth/2,y=(1-v.y)*innerHeight/2;
   boxes.push({x:x-52,y:y-16,w:104,h:32});
   if(s.visual.rollNumber?.slot===player.slot)boxes.push({x:x-38,y:y-96,w:76,h:76});
  }
  for(const [id,b] of bubbles){
   const p=network.getPawn(id),node=b.node;
   const live=b.messages.filter(msg=>msg.until>t);
   if(live.length!==b.messages.length){b.messages=live;b.dirty=true}
   if(!b.messages.length){node.remove();bubbles.delete(id);continue}
   if(b.dirty){
    node.replaceChildren(...b.messages.map(msg=>{const span=document.createElement('span');span.textContent=msg.text;return span}));
    b.dirty=false;
   }
   for(let j=0;j<b.messages.length;j++)node.children[j].style.opacity=String(Math.min(1,(b.messages[j].until-t)/300));
   if(!p||game>=0||s.intro){node.hidden=true;continue}
   v.copy(p.position);v.y+=(p.userData.label?.position.y||2)+.5+(s.visual.rollNumber?.slot===id?1.9:0);v.project(camera);
   node.hidden=Math.abs(v.x)>1||Math.abs(v.y)>1||Math.abs(v.z)>1;if(node.hidden)continue;
   const w=node.offsetWidth,h=node.offsetHeight,cx=(1+v.x)*innerWidth/2,cy=(1-v.y)*innerHeight/2;
   let x,y,found=false;
   search:for(const dx of [-w/2,26,-w-26]){
    x=Math.max(6,Math.min(innerWidth-w-6,cx+dx));
    y=Math.min(innerHeight-h-6,Math.max(6,cy-h-8));
    for(let i=0;i<=boxes.length&&y>=5;i++){
     const hit=boxes.find(b=>x<b.x+b.w+4&&x+w+4>b.x&&y+h+5>b.y&&y<b.y+b.h+5);
     if(!hit){found=true;break search}
     y=hit.y-h-6;
    }
   }
   if(!found){node.hidden=true;continue}
   boxes.push({x,y,w,h});node.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
   node.style.opacity=Math.min(1,(b.messages.at(-1).until-t)/300);
  }
 }
 return {update,frame,showPodium(renderer,network,t){if(!network?.stats?.connected)return false;if(finalResult)return (finalPodium??=createFinalPodium(T,reduced)).render(renderer,network,t,finalResult);return result&&(podium??=createPodium(T,reduced)).render(renderer,network,t,result)},dispose(){awards.remove();document.body.classList.remove('kp-paying','kp-final');podium?.dispose();finalPodium?.dispose();for(const g of gains.values())g.node.remove();clearTimeout(timeout);audio.dispose();for(const b of bubbles.values())b.node.remove();for(const n of [title,cast,turn])n.remove();active.removeFromParent();active.geometry.dispose();active.material.dispose()}};
}
