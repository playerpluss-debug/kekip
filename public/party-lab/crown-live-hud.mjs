// Game HUD for the branching board. The existing guide and final result
// remain available on demand; all commands still go through the server.
import {cardDetails,cardBlockReason} from './crown-card-details.mjs?v=midnight1';
import {turnWaitInfo,crownPlan,keepPlannedItem} from './crown-turn-planner.mjs?v=plan1';
import {routePath,distances} from './crown-routes.mjs?v=aurora2';
// Same tie rules as server standings; seat order stays stable while ranks update.
export function liveHudRanks(players){
 const compare=(a,b)=>b.crowns-a.crowns||b.cash-a.cash||b.wins-a.wins;
 const ranked=[...players].sort(compare);
 return new Map(ranked.map(p=>[p.slot,ranked.findIndex(q=>!compare(p,q))+1]));
}
export function liveHudRound(round,maxRounds){
 const total=Number.isFinite(maxRounds)&&maxRounds>0?Math.floor(maxRounds):null;
 const current=Math.max(1,Math.floor(Number.isFinite(round)?round:1));
 return {label:'TUR '+current+(total?' / '+total:''),progress:total?Math.min(1,current/total):null};
}
export const hallActive=s=>!!(s?.intro||["reflex","color","length","timing","luck","glass","balance","ice","fishing","monster"].some(k=>s?.[k]));
export const toggleHudSlot=(selected,index)=>selected===index?null:index;
export function liveHudState(s){
 const e=s?.economy,p=e?.players?.find(p=>p.slot===s.you);
 if(!s?.connected||!e?.branching||!p||s.opening||hallActive(s)||s.phase==='finished'||s.phase==='minigame-pending')return null;
 const mine=s.activeSlot===s.you,responding=!!e.duel?.slots.includes(s.you)&&!e.duel.ready.includes(s.you);
 return {e,p,mine,responding,canInspect:!e.duel&&(s.phase==='await-roll'||!mine),canUse:mine&&s.phase==='await-roll'&&!e.used,atStop:mine&&s.phase==='property-action'&&!e.duel};
}
export function createLiveHud({region,decorate,send,focus,nodes,guide}){
 const root=document.createElement('section');root.className='kp-live-hud';root.hidden=true;root.setAttribute('aria-label','Oyun göstergeleri');document.body.append(root);
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);n.textContent=text??'';if(cls)n.className=cls;parent.append(n);return n};
 const button=(text,fn,parent,cls,disabled=false)=>{const b=el('button',text,parent,cls);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
 const health=new Map();
 let selected=null,selectedId=null,planOpen=false,planTarget=null,matchContext='',context='',pending=false,ticket=0,latest=null,lastKey=null,guideOpen=false;
 const clearItem=()=>{selected=selectedId=null;};
 function selectItem(index,p){selected=toggleHudSlot(selected,index);selectedId=selected===null?null:p.items[selected];planOpen=false;}
 function hide(){health.clear();root.hidden=true;root.dataset.aim='';root.replaceChildren();clearItem();planOpen=false;planTarget=null;matchContext='';latest=null;context='';lastKey=null;pending=false;ticket++;guideOpen=false;document.body.classList.remove('kp-hud-mode');}
 function update(s,shopping=false,force=false){
  const h=liveHudState(s);if(!h){hide();return;}
  const {e,p,mine,responding,canUse,canInspect,atStop}=h;
  const next=[s.matchId,s.turn,s.phase,s.you].join(':');
  if(matchContext!==s.matchId){matchContext=s.matchId;clearItem();planOpen=false;planTarget=null;}
  if(context!==next){context=next;pending=false;ticket++;guideOpen=false;}
  if(!canInspect||shopping){clearItem();planOpen=false;}
  else if(keepPlannedItem(p.items,selected,selectedId)===null)clearItem();
  if(planTarget!==null&&!e.crowns.includes(planTarget))planTarget=null;
  latest={s,shopping};root.hidden=false;root.dataset.shopping=String(shopping);document.body.classList.add('kp-hud-mode');
  const key=JSON.stringify([s.rollOrder,next,s.round,s.maxRounds,e.serial,e.used,e.duel,e.offer,s.autoFinishMs,p,s.activeSlot,s.players.map(q=>[q.slot,q.name,q.online,q.node]),e.players.map(q=>[q.slot,q.cash,q.crowns,q.wins,q.shield,q.hp,q.protected,q.tpPower]),e.crowns,e.traps,e.chaos,shopping,selected,selectedId,planOpen,planTarget,pending,guideOpen]);
  if(!force&&key===lastKey)return;lastKey=key;
  const priorRoster=root.querySelector('.kp-hud-seats'),previousScroll=[priorRoster?.scrollLeft??0,priorRoster?.scrollTop??0];
  const focusKey=root.contains(document.activeElement)?document.activeElement?.dataset?.hudKey:null;
  root.replaceChildren();root.dataset.aim=!canUse||selected===null?'':String(p.items[selected]);
  function restore(){const seats=root.querySelector('.kp-hud-seats');if(seats){seats.scrollLeft=previousScroll[0];seats.scrollTop=previousScroll[1];}if(focusKey){const next=[...root.querySelectorAll('button[data-hud-key]')].find(b=>b.dataset.hudKey===focusKey&&!b.disabled);next?.focus({preventScroll:true});}}
  const who=slot=>s.players.find(q=>q.slot===slot)?.name||'Oyuncu '+(slot+1);
  const act=(action,extra={})=>{
   if(pending||action==='use'&&!liveHudState(latest?.s)?.canUse)return;pending=true;const n=++ticket,prior=context;update(s,shopping,true);
   send(action,extra,r=>{if(n!==ticket||context!==prior||!latest)return;pending=false;if(r?.ok)clearItem();const current=latest;update(current.s,current.shopping,true);
    if(!r?.ok){const msg=el('span','Hamle uygulanamadı',root,'kp-hud-error');msg.setAttribute('role','status');}
   });
  };
  const roster=el('div','',root,'kp-hud-roster');
  const round=liveHudRound(s.round,s.maxRounds),roundHeader=el('div','',roster,'kp-hud-round');
  const roundLine=el('div','',roundHeader,'kp-hud-round-line');
  el('strong',round.label,roundLine);const area=region?.(s.players.find(q=>q.slot===s.you)?.node);
  if(e.chaos)el('span','FİNAL KAOSU',roundLine,'kp-hud-chaos');
  else if(area)el('span',area,roundLine,'kp-region');
  if(round.progress!==null){const track=el('div','',roundHeader,'kp-hud-round-track');track.setAttribute('aria-hidden','true');const fill=el('i','',track);fill.style.width=round.progress*100+'%';}
  const seats=el('div','',roster,'kp-hud-seats');
  const ranks=liveHudRanks(e.players);
  for(const q of [...e.players].sort((a,b)=>s.rollOrder?s.rollOrder.indexOf(a.slot)-s.rollOrder.indexOf(b.slot):a.slot-b.slot)){
   const seat=el('div','',seats,'kp-hud-seat');const location=s.players.find(a=>a.slot===q.slot)?.node;
   seat.dataset.charged=String(!!q.tpPower);seat.dataset.active=String(q.slot===s.activeSlot);seat.dataset.self=String(q.slot===s.you);seat.dataset.offline=String(s.players.find(x=>x.slot===q.slot)?.online===false);
   const position=s.rollOrder?.indexOf(q.slot);
   if(position>=0)seat.title='Zar sırası · '+(position+1);
   const chip=el('b','',seat,'kp-hud-seat-number');chip.style.setProperty("--portrait","var(--face-"+q.slot+",none)");chip.style.setProperty('--seat-color',['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'][q.slot]);
   const text=el('div','',seat);const name=el('strong',who(q.slot),text);name.title=who(q.slot);
   if(location&&s.phase!=='moving'){
    const stop=el('span',' #'+location,name,'kp-seat-stop');
    stop.title='Durak '+location;
   }el('small',q.crowns+'  ·  '+q.cash+' KA',text,'kp-crown-count');el('small',(q.tpPower?'⚡2× ':'')+'♥ '+(q.hp??100)+(q.shield?' ⬡':q.protected?' ✧':''),text,'kp-health');
   const hp=Math.max(0,Math.min(100,q.hp??100));
   const before=health.get(q.slot);
   if(before!==undefined&&before!==hp)seat.dataset.change=hp<before?'hurt':'heal';
   health.set(q.slot,hp);
   seat.dataset.guard=q.protected?'spawn':q.shield?'shield':'';
   const offline=seat.dataset.offline==='true';
   if(offline){chip.title='Çevrimdışı';chip.setAttribute('aria-label','Çevrimdışı');}
   seat.setAttribute('aria-label',(position>=0?'Zar sırası '+(position+1)+', ':'')+ranks.get(q.slot)+'. sıra, '+who(q.slot)+(offline?', çevrimdışı':'')+', '+q.crowns+' taç, '+q.cash+' KA, '+hp+' can'+(q.protected?', doğuş koruması':q.shield?', kalkan':''));
   const meter=el('i','',text.lastElementChild,'kp-vital-track');
   meter.setAttribute('aria-hidden','true');
   meter.style.setProperty('--remaining',hp+'%');
   meter.style.setProperty('--life',q.shield?'#76dcff':hp>50?'#6ee9b2':hp>25?'#ffbd68':'#fe6c84');
   const rank=ranks.get(q.slot);seat.dataset.leader=String(rank===1);const badge=el('span',rank+'.',seat,'kp-hud-rank');badge.setAttribute('aria-label',rank+'. sıra');
  }
  const status=el('div','',root,'kp-hud-status');
  const wallet=el('div','',status,'kp-hud-wallet');
  const crownBalance=el('span','',wallet,'kp-hud-crowns');el('small','TAÇ',crownBalance);el('b',p.crowns,crownBalance);
  const cashBalance=el('span','',wallet,'kp-hud-cash');el('small','BAKİYE',cashBalance);el('b',p.cash+' KA',cashBalance);
  const book=button(guideOpen?'Rehberi kapat':'Rehber',()=>{guideOpen=!guideOpen;if(guideOpen){clearItem();planOpen=false;}guide(guideOpen);update(s,shopping,true)},status,'kp-hud-guide',shopping);book.setAttribute('aria-expanded',String(guideOpen));book.dataset.hudKey='guide';
  const goals=el('div','',root,'kp-hud-goals');const here=s.players.find(x=>x.slot===s.you)?.node;
  const steps=here&&(s.phase!=='moving'||s.activeSlot!==s.you)?distances(here):null;
  const nearest=steps?Math.min(...e.crowns.map(n=>steps.get(n))):null;
  for(const n of e.crowns){
   const b=button('#'+n+' · '+e.price+' KA'+(steps?' · '+steps.get(n)+' adım':''),()=>focus(nodes[n-1]),goals,'kp-hud-goal');
   b.dataset.hudKey='goal-'+n;b.dataset.nearest=String(!!steps&&steps.get(n)===nearest);
   b.dataset.funded=String(p.cash>=e.price);
   b.title=(p.cash>=e.price?'Taç için yeterli KA':(e.price-p.cash)+' KA eksik')+' · Haritada göster';
  }
  const waiting=turnWaitInfo(s);
  if(!mine&&waiting)el('small',waiting.label,goals,'kp-hud-wait');
  if(canInspect&&!shopping&&e.crowns.length){
   const plan=button(planOpen?'Planı kapat':'Taç planı',()=>{planOpen=!planOpen;clearItem();if(guideOpen){guideOpen=false;guide(false);}update(s,shopping,true)},goals,'kp-hud-plan-toggle');
   plan.setAttribute('aria-expanded',String(planOpen));plan.dataset.hudKey='crown-plan';
  }
  if(p.shield||p.ice||p.charm||p.protected)el('small',[p.protected?'Doğuş koruması':'',p.shield?'⬡ Kalkan':'',p.ice?'❄ Buz':'',p.charm?'✧ Tılsım':''].filter(Boolean).join(' · '),goals,'kp-hud-buffs');
  if(shopping){restore();return;}
  if(canInspect){
   const slots=el('div','',root,'kp-hud-slots');slots.setAttribute('aria-label','Hızlı eşya yuvaları');
   for(let i=0;i<3;i++){
    const id=p.items[i],item=e.catalog[id],b=button('',()=>{selectItem(i,p);update(s,shopping,true)},slots,'kp-hud-slot',!item||pending);
    b.dataset.hudKey='slot-'+i;b.dataset.selected=String(!!item&&selected===i);b.dataset.rarity=item?.rarity??'';b.dataset.empty=String(!item);b.setAttribute('aria-pressed',String(!!item&&selected===i));b.setAttribute('aria-label',item?.name??'Boş yuva '+(i+1));el('small',String(i+1),b,'kp-hud-slot-index');
    if(item){decorate(b,item);el('span',item.name,b);}else el('span','—',b);
   }
   const item=selected===null?null:e.catalog[p.items[selected]];
   if(item){
    const choice=el('div','',root,'kp-hud-action kp-hud-item-action');el('strong',item.name+' · '+item.rarity+' · '+item.price+' KA',choice);el('small',item.info,choice);
    const detail=cardDetails(item.id),blocked=cardBlockReason(item.id,p);
    el('small',detail.category+' · '+detail.timing,choice,'kp-card-timing');if(blocked)el('small',blocked,choice,'kp-card-blocked');
    if(!canUse)el('small',mine?'Bu tur eşya kullanıldı.':'Planlama · Eşya yalnız kendi zarından önce kullanılabilir.',choice,'kp-hud-wait');
    const row=el('div','',choice,'kp-hud-buttons');
    if(item.id===14&&!blocked){
     const names=(p.targets?.[14]??[]).map(who);
     if(names.length)el('small','Etki alanı · '+names.join(', '),choice,'kp-area-targets');
    }
    if([2,3,5,10,13,16].includes(item.id))for(const q of e.players.filter(q=>q.slot!==s.you)){
     const node=s.players.find(a=>a.slot===q.slot)?.node,eligible=!!p.targets?.[item.id]?.includes(q.slot);
     const text=who(q.slot)+' · #'+(node??'–')+' · '+(q.hp??100)+' ♥'+(q.shield?' · Kalkan':'')+(!canUse?(eligible?' · Menzilde':' · Uygun değil'):'');
     button(text,()=>canUse?act('use',{item:item.id,toSlot:q.slot}):focus(nodes[node-1]),row,'',canUse?(pending||!!blocked||!eligible):!nodes[node-1]);
    }else if([8,11].includes(item.id)){const start=s.players.find(q=>q.slot===s.you)?.node;const shown=new Set(),full=e.traps.filter(t=>t.slot===p.slot).length>=2;
     if(full)el('small','Haritada en fazla iki tuzağın olabilir.',choice);
     for(const side of [false,true])for(const offset of [1,2,3]){
     const node=start?routePath(start,offset,side).at(-1):null,occupied=e.traps?.some(t=>t.node===node);
     if(shown.has(node))continue;shown.add(node);
     button((side?'Yan ':'')+'+'+offset+' durak'+(node?' · #'+node:'')+(occupied?' · Dolu':''),()=>canUse?act('use',{item:item.id,offset,side}):focus(nodes[node-1]),row,'',canUse?(pending||!!occupied||node===1||full):!nodes[node-1]);
    }}else if(canUse)button('Kullan',()=>act('use',{item:item.id}),row,'primary',pending||!!blocked||item.id===15&&p.origin===s.players.find(q=>q.slot===s.you)?.node);
    if(!canUse&&row.childElementCount>0)el('small','Hedefe dokunarak haritada incele. Menzil, oyuncular hareket ettikçe değişebilir.',choice,'kp-hud-wait');
    button(canUse?'İptal':'Kapat',()=>{clearItem();update(s,shopping,true)},row,'',pending);
   }
  }
  if(planOpen&&canInspect){
   const target=planTarget??[...e.crowns].sort((a,b)=>(steps?.get(a)??Infinity)-(steps?.get(b)??Infinity)||a-b)[0];
   const plan=crownPlan(s,target);
   if(plan){
    const panel=el('div','',root,'kp-hud-action kp-hud-item-action kp-hud-plan');
    el('strong','Taç planı · #'+plan.target,panel);
    el('small',plan.missing?plan.missing+' KA eksik':'Taç için yeterli KA var',panel,'kp-hud-plan-cash');
    if(e.crowns.length>1){const row=el('div','',panel,'kp-hud-buttons');
     for(const crown of e.crowns){const b=button('#'+crown,()=>{planTarget=crown;update(s,shopping,true)},row,'',false);b.setAttribute('aria-pressed',String(crown===target));b.dataset.hudKey='plan-'+crown;}
    }
    const show=(title,route)=>{if(!route)return;
     const box=el('div','',panel,'kp-hud-plan-route');el('b',title+' · '+route.steps+' adım',box);
     el('small',route.path.map(n=>'#'+n).join(' → '),box);
     el('small',(route.crossingCost?route.crossingCost+' can geçiş bedeli (kalkan hariç)':'Can bedelli kestirme yok')+(route.trapCount?' · '+route.trapCount+' rakip tuzağı':''),box,'kp-hud-plan-risk');
    };
    show('En kısa yürüyüş',plan.shortest);
    if(plan.noCrossing&&plan.shortest?.crossingCost)show('Can bedelsiz geçiş alternatifi',plan.noCrossing);
    if(plan.here===plan.target)el('small','Taç bulunduğun durakta; satın alma fırsatı durak kurallarına bağlı.',panel,'kp-hud-wait');
    el('small','Zar, kavşak seçimi ve durak etkileri sonucu değiştirebilir. Portal bağlantıları dahil değil.',panel,'kp-hud-wait');
    const row=el('div','',panel,'kp-hud-buttons');
    button('Tacı haritada göster',()=>focus(nodes[target-1]),row,'',!nodes[target-1]);
    button('Kapat',()=>{planOpen=false;update(s,shopping,true)},row,'',false);
   }
  }
  if(responding){
   const action=el('div','',root,'kp-hud-action');el('strong','Düello',action);const row=el('div','',action,'kp-hud-buttons');
   for(const [i,name] of ['Taş','Kağıt','Makas'].entries())button(name,()=>act('duel',{move:i}),row,'',pending);
  }else if(e.duel)el('span','Düello devam ediyor',root,'kp-hud-message');
  else if(atStop){
   const action=el('div','',root,'kp-hud-action'),o=e.offer??{};el('strong',s.autoFinishMs>0?'Durak tamamlandı':o.buy?'Taç fırsatı':o.transfer?o.transfer.name:'Durak tamamlandı',action);
   if(s.autoFinishMs>0){el('small','Sıra otomatik ilerleyecek.',action,'kp-hud-wait');if(o.buy&&p.cash<e.price)el('small','Taç için '+(e.price-p.cash)+' KA eksik.',action,'kp-hud-wait');}
   const row=el('div','',action,'kp-hud-buttons');
   const check=o.checkpoint?{checkpoint:e.serial}:{};
   if(o.buy&&p.cash<e.price&&!s.autoFinishMs)el('small','Taç için '+(e.price-p.cash)+' KA eksik.',action,'kp-hud-wait');
   if(o.buy)button('♛ Tacı al · '+e.price+' KA',()=>act('crown',check),row,'primary',pending||p.cash<e.price);
   if(o.transfer)button('Geçiş · İlk hasar 2× · '+(o.transfer.cost?o.transfer.cost+' KA':'Ücretsiz'),()=>act('transfer'),row,'',pending||p.cash<o.transfer.cost||!!o.buy&&p.cash>=e.price);
   button(o.checkpoint?'Devam et':'Sırayı bitir',()=>act('finish',check),row,'primary',pending).id='eco-finish';
  }
  restore();
 }
 function onKey(e){
  if(!latest||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,button,[contenteditable]')||document.body.classList.contains('kp-route-active'))return;
  const h=liveHudState(latest.s);if(!h||latest.shopping||pending||guideOpen)return;
  if(e.code==='Space'&&h.mine&&latest.s.phase==='await-roll'&&selected===null&&!planOpen){const dice=document.getElementById('roll-dice');if(dice&&!dice.disabled){e.preventDefault();dice.click();}return;}
  if(!h.canInspect)return;
  const n=/^Digit[123]$/.test(e.code)?Number(e.code.slice(-1))-1:-1,id=h.p.items[n];
  if(n<0||!Number.isInteger(id))return;e.preventDefault();selectItem(n,h.p);update(latest.s,latest.shopping,true);
 }
 window.addEventListener('keydown',onKey);
 return {update,hide,dispose(){hide();window.removeEventListener('keydown',onKey);root.remove();}};
}
