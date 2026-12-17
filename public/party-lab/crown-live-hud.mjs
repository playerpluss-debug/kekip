// Game HUD for the branching board. The existing guide and final result
// remain available on demand; all commands still go through the server.
import {cardDetails,cardBlockReason} from './crown-card-details.mjs?v=midnight1';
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
export const hallActive=s=>!!(s?.intro||["reflex","color","length","timing","luck","glass","balance","ice"].some(k=>s?.[k]));
export const toggleHudSlot=(selected,index)=>selected===index?null:index;
export function liveHudState(s){
 const e=s?.economy,p=e?.players?.find(p=>p.slot===s.you);
 if(!s?.connected||!e?.branching||!p||s.opening||hallActive(s)||s.phase==='finished'||s.phase==='minigame-pending')return null;
 const mine=s.activeSlot===s.you,responding=!!e.duel?.slots.includes(s.you)&&!e.duel.ready.includes(s.you);
 return {e,p,mine,responding,canUse:mine&&s.phase==='await-roll'&&!e.used,atStop:mine&&s.phase==='property-action'&&!e.duel};
}
export function createLiveHud({region,decorate,send,focus,nodes,guide}){
 const root=document.createElement('section');root.className='kp-live-hud';root.hidden=true;root.setAttribute('aria-label','Oyun göstergeleri');document.body.append(root);
 const el=(tag,text,parent,cls)=>{const n=document.createElement(tag);n.textContent=text??'';if(cls)n.className=cls;parent.append(n);return n};
 const button=(text,fn,parent,cls,disabled=false)=>{const b=el('button',text,parent,cls);b.type='button';b.disabled=disabled;b.onclick=fn;return b};
 const health=new Map();
 let selected=null,context='',pending=false,ticket=0,latest=null,lastKey=null,guideOpen=false;
 function hide(){health.clear();root.hidden=true;root.dataset.aim='';root.replaceChildren();selected=null;latest=null;context='';lastKey=null;pending=false;ticket++;guideOpen=false;document.body.classList.remove('kp-hud-mode');}
 function update(s,shopping=false,force=false){
  const h=liveHudState(s);if(!h){hide();return;}
  const {e,p,mine,responding,canUse,atStop}=h;
  const next=[s.matchId,s.turn,s.phase,s.you].join(':');
  if(context!==next){context=next;selected=null;pending=false;ticket++;guideOpen=false;}
  if(!canUse||selected!==null&&!Number.isInteger(p.items[selected]))selected=null;
  latest={s,shopping};root.hidden=false;root.dataset.shopping=String(shopping);document.body.classList.add('kp-hud-mode');
  const key=JSON.stringify([next,s.round,s.maxRounds,e.serial,e.used,e.duel,e.offer,p,s.activeSlot,s.players.map(q=>[q.slot,q.name,q.online,q.node]),e.players.map(q=>[q.slot,q.cash,q.crowns,q.wins,q.shield,q.hp,q.protected]),e.crowns,e.traps,e.chaos,shopping,selected,pending,guideOpen]);
  if(!force&&key===lastKey)return;lastKey=key;
  const priorRoster=root.querySelector('.kp-hud-seats'),previousScroll=[priorRoster?.scrollLeft??0,priorRoster?.scrollTop??0];
  const focusKey=root.contains(document.activeElement)?document.activeElement?.dataset?.hudKey:null;
  root.replaceChildren();root.dataset.aim=selected===null?'':String(p.items[selected]);
  function restore(){const seats=root.querySelector('.kp-hud-seats');if(seats){seats.scrollLeft=previousScroll[0];seats.scrollTop=previousScroll[1];}if(focusKey){const next=[...root.querySelectorAll('button[data-hud-key]')].find(b=>b.dataset.hudKey===focusKey&&!b.disabled);next?.focus({preventScroll:true});}}
  const who=slot=>s.players.find(q=>q.slot===slot)?.name||'Oyuncu '+(slot+1);
  const act=(action,extra={})=>{
   if(pending)return;pending=true;const n=++ticket,prior=context;update(s,shopping,true);
   send(action,extra,r=>{if(n!==ticket||context!==prior||!latest)return;pending=false;if(r?.ok)selected=null;const current=latest;update(current.s,current.shopping,true);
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
  for(const q of [...e.players].sort((a,b)=>a.slot-b.slot)){
   const seat=el('div','',seats,'kp-hud-seat');const location=s.players.find(a=>a.slot===q.slot)?.node;
   seat.dataset.active=String(q.slot===s.activeSlot);seat.dataset.self=String(q.slot===s.you);seat.dataset.offline=String(s.players.find(x=>x.slot===q.slot)?.online===false);
   const chip=el('b','',seat,'kp-hud-seat-number');chip.style.setProperty("--portrait","var(--face-"+q.slot+",none)");chip.style.setProperty('--seat-color',['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'][q.slot]);
   const text=el('div','',seat);const name=el('strong',who(q.slot),text);name.title=who(q.slot);
   if(location&&s.phase!=='moving'){
    const stop=el('span',' #'+location,name,'kp-seat-stop');
    stop.title='Durak '+location;
   }el('small',q.crowns+'  ·  '+q.cash+' KA',text,'kp-crown-count');el('small','♥ '+(q.hp??100)+(q.shield?' ⬡':q.protected?' ✧':''),text,'kp-health');
   const hp=Math.max(0,Math.min(100,q.hp??100));
   const before=health.get(q.slot);
   if(before!==undefined&&before!==hp)seat.dataset.change=hp<before?'hurt':'heal';
   health.set(q.slot,hp);
   seat.dataset.guard=q.protected?'spawn':q.shield?'shield':'';
   const offline=seat.dataset.offline==='true';
   if(offline){chip.title='Çevrimdışı';chip.setAttribute('aria-label','Çevrimdışı');}
   seat.setAttribute('aria-label',ranks.get(q.slot)+'. sıra, '+who(q.slot)+(offline?', çevrimdışı':'')+', '+q.crowns+' taç, '+q.cash+' KA, '+hp+' can'+(q.protected?', doğuş koruması':q.shield?', kalkan':''));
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
  const book=button(guideOpen?'Rehberi kapat':'Rehber',()=>{guideOpen=!guideOpen;guide(guideOpen);update(s,shopping,true)},status,'kp-hud-guide',shopping);book.setAttribute('aria-expanded',String(guideOpen));book.dataset.hudKey='guide';
  const goals=el('div','',root,'kp-hud-goals');const here=s.players.find(x=>x.slot===s.you)?.node;
  const steps=here&&s.phase!=='moving'?distances(here):null;
  const nearest=steps?Math.min(...e.crowns.map(n=>steps.get(n))):null;
  for(const n of e.crowns){
   const b=button('#'+n+' · '+e.price+' KA'+(steps?' · '+steps.get(n)+' adım':''),()=>focus(nodes[n-1]),goals,'kp-hud-goal');
   b.dataset.hudKey='goal-'+n;b.dataset.nearest=String(!!steps&&steps.get(n)===nearest);
   b.dataset.funded=String(p.cash>=e.price);
   b.title=(p.cash>=e.price?'Taç için yeterli KA':(e.price-p.cash)+' KA eksik')+' · Haritada göster';
  }
  if(p.shield||p.ice||p.charm||p.protected)el('small',[p.protected?'Doğuş koruması':'',p.shield?'⬡ Kalkan':'',p.ice?'❄ Buz':'',p.charm?'✧ Tılsım':''].filter(Boolean).join(' · '),goals,'kp-hud-buffs');
  if(shopping){restore();return;}
  if(s.phase==='await-roll'){
   const slots=el('div','',root,'kp-hud-slots');slots.setAttribute('aria-label','Hızlı eşya yuvaları');
   for(let i=0;i<3;i++){
    const id=p.items[i],item=e.catalog[id],b=button('',()=>{selected=toggleHudSlot(selected,i);update(s,shopping,true)},slots,'kp-hud-slot',!item||!canUse||pending);
    b.dataset.hudKey='slot-'+i;b.dataset.selected=String(!!item&&selected===i);b.dataset.rarity=item?.rarity??'';b.dataset.empty=String(!item);b.setAttribute('aria-pressed',String(!!item&&selected===i));b.setAttribute('aria-label',item?.name??'Boş yuva '+(i+1));el('small',String(i+1),b,'kp-hud-slot-index');
    if(item){decorate(b,item);el('span',item.name,b);}else el('span','—',b);
   }
   const item=selected===null?null:e.catalog[p.items[selected]];
   if(canUse&&item){
    const choice=el('div','',root,'kp-hud-action kp-hud-item-action');el('strong',item.name+' · '+item.rarity+' · '+item.price+' KA',choice);el('small',item.info,choice);
    const detail=cardDetails(item.id),blocked=cardBlockReason(item.id,p);
    el('small',detail.category+' · '+detail.timing,choice,'kp-card-timing');if(blocked)el('small',blocked,choice,'kp-card-blocked');
    const row=el('div','',choice,'kp-hud-buttons');
    if(item.id===14&&!blocked){
     const names=(p.targets?.[14]??[]).map(who);
     if(names.length)el('small','Etki alanı · '+names.join(', '),choice,'kp-area-targets');
    }
    if([2,3,5,10,13,16].includes(item.id))for(const q of e.players.filter(q=>q.slot!==s.you))button(who(q.slot)+' · #'+(s.players.find(a=>a.slot===q.slot)?.node??'–')+' · '+(q.hp??100)+' ♥'+(q.shield?' · Kalkan':''),()=>act('use',{item:item.id,toSlot:q.slot}),row,'',pending||!!blocked||!p.targets?.[item.id]?.includes(q.slot));
    else if([8,11].includes(item.id)){const start=s.players.find(q=>q.slot===s.you)?.node;const shown=new Set(),full=e.traps.filter(t=>t.slot===p.slot).length>=2;
     if(full)el('small','Haritada en fazla iki tuzağın olabilir.',choice);
     for(const side of [false,true])for(const offset of [1,2,3]){
     const node=start?routePath(start,offset,side).at(-1):null,occupied=e.traps?.some(t=>t.node===node);
     if(shown.has(node))continue;shown.add(node);
     button((side?'Yan ':'')+'+'+offset+' durak'+(node?' · #'+node:'')+(occupied?' · Dolu':''),()=>act('use',{item:item.id,offset,side}),row,'',pending||!!occupied||node===1||full);
    }}else button('Kullan',()=>act('use',{item:item.id}),row,'primary',pending||!!blocked||item.id===15&&p.origin===s.players.find(q=>q.slot===s.you)?.node);
    button('İptal',()=>{selected=null;update(s,shopping,true)},row,'',pending);
   }
  }
  if(responding){
   const action=el('div','',root,'kp-hud-action');el('strong','Düello',action);const row=el('div','',action,'kp-hud-buttons');
   for(const [i,name] of ['Taş','Kağıt','Makas'].entries())button(name,()=>act('duel',{move:i}),row,'',pending);
  }else if(e.duel)el('span','Düello devam ediyor',root,'kp-hud-message');
  else if(atStop){
   const action=el('div','',root,'kp-hud-action'),o=e.offer??{};el('strong',o.buy?'Taç fırsatı':o.transfer?o.transfer.name:'Durak tamamlandı',action);
   const row=el('div','',action,'kp-hud-buttons');
   if(o.buy)button('♛ Tacı al · '+e.price+' KA',()=>act('crown'),row,'primary',pending||p.cash<e.price);
   if(o.transfer)button('Geçiş · '+(o.transfer.cost?o.transfer.cost+' KA':'Ücretsiz'),()=>act('transfer'),row,'',pending||p.cash<o.transfer.cost||!!o.buy&&p.cash>=e.price);
   button('Sırayı bitir',()=>act('finish'),row,'primary',pending).id='eco-finish';
  }
  restore();
 }
 function onKey(e){
  if(!latest||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,button,[contenteditable]')||document.body.classList.contains('kp-route-active'))return;
  const h=liveHudState(latest.s);if(!h||latest.shopping||pending||guideOpen)return;
  if(e.code==='Space'&&h.mine&&latest.s.phase==='await-roll'&&selected===null){const dice=document.getElementById('roll-dice');if(dice&&!dice.disabled){e.preventDefault();dice.click();}return;}
  if(!h.canUse)return;
  const n=/^Digit[123]$/.test(e.code)?Number(e.code.slice(-1))-1:-1,id=h.p.items[n];
  if(n<0||!Number.isInteger(id))return;e.preventDefault();selected=toggleHudSlot(selected,n);update(latest.s,latest.shopping,true);
 }
 window.addEventListener('keydown',onKey);
 return {update,hide,dispose(){hide();window.removeEventListener('keydown',onKey);root.remove();}};
}
