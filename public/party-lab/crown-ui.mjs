import {routePath} from './crown-routes.mjs?v=42';
import {createLiveHud} from './crown-live-hud.mjs?v=68';
export const zones=['Korsan Sahili','Büyülü Orman','Buz Vadisi','Kraliyet Krallığı','Volkan Diyarı','Kayıp Tapınak'];
export const zone=id=>Math.floor((id-1)*6/44);
export const colors=['#30a8aa','#975acd','#65bfee','#d79834','#d95740','#648e78'];
export const marks={safe:'✦',gain:'+',loss:'−',chest:'◆',duel:'⚔',shop:'▣',portal:'◎',luck:'?'};
const names={safe:'Güvenli',gain:'Kazanç',loss:'Kayıp',chest:'Sandık',duel:'Düello',shop:'Dükkân',portal:'Portal',luck:'Şans'};
const itemArt=[
 'M3 4h18v18H3z M8 9h.5M16 17h.5M12 13h.5 M12 10l7-7h10v10l-7 7',
 'M6 19Q11 4 28 3Q28 19 13 25Z M20 11a2 2 0 1 0 .1 0 M7 23l-4 5 M11 26l-2 3',
 'M16 2v28M4 9l24 14M4 23L28 9M11 5l5 5 5-5M11 27l5-5 5 5',
 'M4 10h24l-6-6M28 22H4l6 6M4 10l6 6M28 22l-6-6',
 'M16 3L4 8Q5 24 16 29Q27 24 28 8Z M10 15l4 5 8-9',
 'M9 4h14l-4 6Q39 29 16 29Q-7 29 13 10Z M10 10h12M16 15v9M12 19h8',
 'M16 2l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z M16 14v4',
 'M4 5h23v23H4z M9 10h1M22 23h1M9 23h1M22 10h1 M13 16h6',
 'M3 9l5 8 4-8 4 8 4-8 4 8 5-8Q28 27 16 27Q4 27 3 9Z',
 'M3 10l13-7 13 7v13l-13 7-13-7Z M3 10l13 7 13-7M16 17v13M10 6l13 8v12'
];
function decorateItem(button,item){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS(svg.namespaceURI,'path');
 svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','item-art');
 path.setAttribute('d',itemArt[item.id]);svg.append(path);button.prepend(svg);
}
export function economyRenderKey(s){
 const e=s.economy;
 return JSON.stringify([s.matchId,s.connected,s.you,s.turn,s.phase,s.activeSlot,s.opening?true:false,s.offlineDeadline,s.motion?.turn,s.motion?.moveAt,s.motion?.faces,s.motion?.value,s.motion?.total,s.motion?.path,s.motion?.fork,s.players?.map(p=>[p.slot,p.node,p.name]),e,s.standings]);
}
export function crownUI({host,shopHost,send,nodes,focus}){
 const compact=()=>matchMedia('(max-width:650px), (max-aspect-ratio:17/20)').matches;
 let prev='',collapsed=compact(),last,deadline,clock,busy=false,shopClock=null,shopGrid=null,shopKey=null,renderKey=null;
 const el=(tag,text,parent=host)=>{const a=document.createElement(tag);a.textContent=text;parent.append(a);return a};
 host.classList.add('race');
 let forkPanel=null,rolling=null,choiceTurn=null,selectedTargets=new Map(),expanded=new Map();
 let guideVisible=false,guideContext=null,lastState=null;
 let shopSelection=0,shopTurn=null;
 let hud=null;
 function ensureHud(){return hud??=createLiveHud({decorate:decorateItem,send,focus,nodes,guide(visible){guideVisible=visible;if(lastState)update(lastState,true);}});}
 function hideShop(){if(shopHost){shopHost.hidden=true;shopHost.replaceChildren()}shopKey=null;shopGrid=shopClock=null}
 function update(s,force=false){
  const e=s.economy;lastState=s;
  const modern=!!e?.branching&&s.phase!=='finished',context=[s.matchId,s.turn,s.phase,s.you].join(':');
  if(guideContext!==context||!s.connected){guideVisible=false;guideContext=context;}
  if(!modern||!s.connected||s.opening||s.phase==='minigame-pending')hud?.hide();
  host.hidden=!e?.race||!!s.opening||s.phase==='minigame-pending'||(modern&&!s.connected);
  if(host.hidden){renderKey=null;forkPanel=rolling=clock=null;if(shopKey!==null||!shopHost?.hidden)hideShop();return;}
  const nextRender=economyRenderKey(s);
  if(!force&&nextRender===renderKey){if(modern)host.hidden=!guideVisible;return;}
  renderKey=nextRender;forkPanel=null;rolling=null;clock=null;
  const p=e.players.find(x=>x.slot===s.you),mine=s.activeSlot===s.you;
  const key=[s.turn,s.phase].join('/');
  if(choiceTurn!==s.turn){choiceTurn=s.turn;selectedTargets.clear();}
  const scroll=host.scrollTop||0;
  function details(key,initial=false){
   const panel=el('details','');panel.open=expanded.get(key)??initial;
   panel.ontoggle=()=>{expanded.set(key,panel.open)};return panel;
  }
  const pendingFork=mine&&s.motion?.fork&&!s.motion.fork.chosen&&!e.branching;
  const responding=e.duel?.slots.includes(s.you)&&!e.duel.ready.includes(s.you);
  if(key!==prev||responding||pendingFork){collapsed=(e.branching||compact())&&!responding&&!pendingFork&&s.phase!=='finished'&&!(mine&&s.phase==='property-action');prev=key}
  const received=s.received??performance.now();
  deadline=s.offlineDeadline?received+s.offlineDeadline-s.serverTime:0;
  const who=x=>s.players.find(a=>a.slot===x.slot)?.name||'Oyuncu '+(x.slot+1);
  host.replaceChildren();host.dataset.collapsed=String(collapsed);host.dataset.final=String(s.phase==='finished');
  function button(label,fn,disabled=false,parent=host){
   const b=el('button',label,parent);b.type='button';b.disabled=disabled;b.onclick=fn;return b
  }
  function act(action,extra={}){
   if(busy)return;busy=true;send(action,extra,r=>{busy=false;if(!r?.ok)el('small','Hamle uygulanamadı. Sıranı ve bakiyeni kontrol et.',shopHost&&!shopHost.hidden?shopHost:host)})
  }
  const final=s.phase==='finished';
  const linkLabel=n=>{
   const l=e.links?.find(l=>l.from===n);
   return l?' · '+l.name+' → #'+l.to+(l.cost?' (−'+l.cost+' KA)':'')+(e.crowns.includes(l.to)?' ♛':''):'';
  };
  const shopping=!!shopHost&&mine&&s.phase==='property-action'&&!!e.offer?.shop&&!e.duel;
  if(s.turn!==shopTurn){shopTurn=s.turn;shopSelection=0;}
  if(shopHost)shopHost.dataset.live=String(modern);
  if(!shopping)hideShop();
  if(shopping){
   const next=[s.id,s.turn,p.cash,p.items.length,e.offer.buy,e.serial].join(':');
   if(shopKey!==next||shopHost.hidden){
    const scroll=shopGrid?.scrollTop||0;shopKey=next;shopHost.replaceChildren();
    const head=el('div','',shopHost);head.className='crown-shop-head';
    const title=el('div','',head);el('small','GEZGİN TÜCCAR',title);el('h2','Avantaj kartları',title);
    const meta=el('div','',head);meta.className='crown-shop-meta';el('strong',p.cash+' KA',meta);el('small',p.items.length+'/3 eşya',meta);shopClock=el('small','',meta);
    if(modern){
     const catalog=e.catalog,full=p.items.length>=3;
     shopSelection=Math.max(0,Math.min(catalog.length-1,shopSelection));
     const browse=el('div','',shopHost);browse.className='kp-shop-browse';
     const change=delta=>{shopSelection=(shopSelection+delta+catalog.length)%catalog.length;shopKey=null;update(s,true)};
     const previous=button('‹',()=>change(-1),false,browse);previous.className='kp-shop-arrow';previous.setAttribute('aria-label','Önceki kart');
     const item=catalog[shopSelection],card=el('div','',browse);card.className='kp-shop-feature';card.dataset.rarity=item.rarity;
     const art=el('div','',card);art.className='kp-shop-feature-art';decorateItem(art,item);
     el('small',item.rarity,card);el('strong',item.name,card);el('p',item.info,card);el('b',item.price+' KA',card);
     const nextCard=button('›',()=>change(1),false,browse);nextCard.className='kp-shop-arrow';nextCard.setAttribute('aria-label','Sonraki kart');
     shopGrid=el('div','',shopHost);shopGrid.className='kp-shop-strip';
     catalog.forEach((q,i)=>{const b=button('',()=>{shopSelection=i;shopKey=null;update(s,true)},false,shopGrid);b.dataset.selected=String(i===shopSelection);b.dataset.affordable=String(!full&&p.cash>=q.price);b.dataset.rarity=q.rarity;b.setAttribute('aria-label',q.name+' · '+q.price+' KA');decorateItem(b,q);el('small',String(i+1),b);});
     const buy=button(full?'Envanter dolu':p.cash<item.price?'KA yetersiz':'Satın al · '+item.price+' KA',()=>act('shop',{item:item.id}),full||p.cash<item.price,shopHost);buy.className='kp-shop-buy';
    }else{
    el('p','Bir kart seç, yarışta avantaj kazan. Bu durakta en fazla bir eşya alınabilir.',shopHost).className='crown-shop-intro';
    shopGrid=el('div','',shopHost);shopGrid.className='crown-shop-grid';
    for(const i of e.catalog){
     const full=p.items.length>=3,poor=p.cash<i.price,card=button('',()=>act('shop',{item:i.id}),full||poor,shopGrid);
     card.className='crown-shop-card';card.dataset.rarity=i.rarity;card.setAttribute('aria-label',i.name+' · '+i.info+' · '+i.price+' KA');
     const badge=el('small',i.rarity,card);badge.className='crown-shop-rarity';
     const art=el('div','',card);art.className='crown-shop-art';decorateItem(art,i);
     el('strong',i.name,card);el('span',i.info,card).className='crown-shop-info';
     const price=el('span',i.price+' KA',card);price.className='crown-shop-price';
     el('small',full?'Envanter dolu':poor?'Bakiye yetersiz':'Satın al',card).className='crown-shop-state';
    }
    }
    const footer=el('div','',shopHost);footer.className='crown-shop-footer';
    if(e.offer.buy)button(p.cash>=e.price?'♛ Tacı al · '+e.price+' KA':'Taç için '+(e.price-p.cash)+' KA eksik',()=>act('crown'),p.cash<e.price,footer);
    button('Almadan devam et',()=>act('finish'),false,footer).id='eco-finish';
    shopHost.hidden=false;shopGrid.scrollTop=scroll;
    if(!modern&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&scroll===0)shopHost.animate?.([{opacity:.65,transform:'translate(-50%,-50%) scale(.98)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:200});
   }
  }
  if(modern){
   ensureHud().update(s,shopping,force);host.hidden=!guideVisible;
   if(!guideVisible)return;
   collapsed=false;host.dataset.collapsed='false';
  }
  const toggle=button('♛ '+p.crowns+'  ·  '+p.cash+' KA   '+(e.chaos?' ✦ Final Kaosu':'')+'   '+(collapsed?' · Aç ＋':'−'),()=>{if(modern){guideVisible=false;hud?.hide();}else collapsed=!collapsed;update(s,true)},!!(pendingFork||responding));
  toggle.className='eco-collapse';if(modern)toggle.hidden=true;toggle.setAttribute('aria-expanded',String(!collapsed));
  if(collapsed)return;
  if(final){
   const award=el('div','');award.className='race-award';
   const winners=s.standings.filter(x=>x.rank===1);
   el('small','TAÇ YARIŞI · MAÇ SONU',award);
   el('strong',winners.length>1?'♛ Krallığın Hükümdarları':'♛ Krallığın Hükümdarı',award);
   el('h3',winners.map(who).join(' & '),award);
   el('small',winners.length>1?'Ortak şampiyonluk':'Şampiyon · '+(winners[0]?.crowns??0)+' taç',award).className='race-final-sub';
   const mine=s.standings.find(q=>q.slot===s.you);
   if(mine){const own=el('div','',award);own.className='race-final-own';el('b',mine.rank+'. sıra',own);el('span','♛ '+mine.crowns+' · '+mine.cash+' KA · '+mine.wins+' galibiyet',own);}
   const links=el('div','');links.className='race-final-links';
   for(const [text,url] of [['Rövanş lobisi','./arena-world-lobby.html?return=1'],['Oyun Merkezi','./city.html?from=kekipoly']])el('a',text,links).href=url;
  }else{
   const row=el('div','');row.className='race-row race-targets';
   for(const n of e.crowns)button('♛ #'+n+' · '+e.price+' KA',()=>focus(nodes[n-1]),false,row);
   clock=el('small','',row);
   if(e.event){const msg=el('span',e.event);msg.className='race-event';if(last!==e.serial&&!matchMedia('(prefers-reduced-motion:reduce)').matches)msg.animate([{transform:'translateY(7px)',opacity:.3},{}],{duration:360});last=e.serial}
   if(p.contract){
    const lane=e.contracts?.find(q=>q.fork===p.contract.fork)?.lanes[p.contract.index];
    if(lane)el('small',lane.name+' · '+p.contract.next+'/'+lane.steps.length+' · Sıradaki #'+lane.steps[p.contract.next]+' · +'+lane.reward+' KA');
   }
   if(e.traps.length)el('small','Tuzaklar · '+e.traps.map(x=>'#'+x.node).join(' '));
   if(s.motion)rolling={node:el('strong','Zar dönüyor…'),at:received+s.motion.moveAt-700-s.serverTime,text:'Zar · '+s.motion.faces.join(' + ')+(s.motion.total>s.motion.value&&s.motion.faces.length===1?' + 5':'')+' → '+s.motion.total+' adım'};
   if(!modern&&mine&&s.phase==='await-roll'){
    const node=s.players.find(x=>x.slot===s.you).node;
    const reach=p.ice?3:e.boost===0?12:e.boost===1?11:6;
    const fork=e.branching?[node,...routePath(node,reach-1)].find(n=>e.forks.includes(n)):e.forks.map(n=>[n,(n-node+44)%44]).sort((a,b)=>a[1]-b[1]).find(([,dist])=>dist<reach)?.[0];
    if(fork&&!e.branching)button('#'+fork+' · '+(e.fast?(e.branching?'Yan yol ✓':'Kestirme ✓'):'Ana yol ✓')+' ⇄',()=>act('route',{fast:!e.fast}));
    if(p.ice||p.shield||p.charm)el('small',[p.ice?'❄ En çok 3':'',p.shield?'⬡ Kalkan':'',p.charm?'✧ Tılsım':''].join(' '));
    if(!e.used&&p.items.length){const label=el('strong','Eşyaların · '+p.items.length+'/3');label.className='race-section';}
    if(!e.used)for(const id of new Set(p.items)){
     const item=e.catalog[id],row=el('div','');row.className='race-row race-item';
     let choose;
     if([2,3,5,8].includes(id)){
      choose=el('select','',row);choose.setAttribute('aria-label','Hedef');
      const targets=id===8?[1,2,3]:e.players.filter(x=>x.slot!==p.slot).map(q=>q.slot);
      for(const target of targets)el('option',id===8?'+'+target:who({slot:target}),choose).value=String(target);
      const saved=selectedTargets.get(id);
      if(targets.includes(saved))choose.value=String(saved);
      choose.onchange=()=>{const value=Number(choose.value);if(targets.includes(value))selectedTargets.set(id,value);};
     }
     decorateItem(button(item.name,()=>act('use',{item:id,[id===8?'offset':'toSlot']:Number(choose?.value)}),false,row),item);
     el('small',item.info,row);
    }
   }
   if(pendingFork){
    const f=s.motion.fork,box=el('div','');box.hidden=true;
    const arrive=received+f.at-s.serverTime;
    forkPanel={box,arrive,end:arrive+f.until-f.at,toggle};
    box.className='race-choice';box.setAttribute('aria-live','polite');
    host.prepend(box);
    el('strong','Yol ayrımı #'+f.node,box);clock=el('small','',box);
    for(const fast of [false,true]){
     const path=f.paths?.[fast?'side':'main']??s.motion.path.slice(f.index).map(n=>(n-1+(fast?3:0))%44+1);
     const end=path.at(-1),passes=path.some(n=>e.crowns.includes(n));
     const quest=e.contracts?.find(q=>q.fork===f.node);
     const lane=quest&&!p.completed?.includes(f.node)?quest.lanes[Number(fast)]:null;
     const bonus=lane?' · '+lane.name+' +'+lane.reward+' KA'+(path.length<lane.steps.length?' (#'+lane.steps.at(-1)+'’e kadar)':''):'';
     const traps=e.traps.filter(t=>t.slot!==p.slot&&path.includes(t.node)).length;
     const warning=traps?' · '+traps+' tuzak':'';
     button((fast?(e.branching?'Yan yol':'Kestirme'):'Ana yol')+' → #'+end+' '+names[e.tiles[end-1]]+linkLabel(end)+(passes?' ♛':'')+bonus+warning,()=>act('fork',{fast}),false,box);
    }
    el('small','Seçim yapmazsan ana yoldan gidersin.',box);
   }
   if(!modern&&e.duel){
    el('strong',e.duel.slots.map(slot=>who({slot})).join(' × '));
    if(responding){
     const row=el('div','');row.className='race-row race-choice';
     host.prepend(row);host.scrollTop=0;
     el('strong','Düello',row);clock=el('small','',row);
     ['Taş','Kağıt','Makas'].forEach((label,move)=>button(label,()=>act('duel',{move}),false,row))
    }else el('small','Hamleler bekleniyor…');
   }else if(!modern&&mine&&s.phase==='property-action'&&!shopping){
    if(e.offer.buy)button(p.cash>=e.price?'♛ Tacı al · '+e.price+' KA':'Taç için '+(e.price-p.cash)+' KA eksik',()=>act('crown'),p.cash<e.price);
    const link=e.offer.transfer;
    if(link)button(link.name+' → '+zones[zone(link.to)]+' #'+link.to+(e.crowns.includes(link.to)?' ♛':'')+(link.cost?' · '+link.cost+' KA':' · Ücretsiz'),()=>act('transfer'),p.cash<link.cost||!!e.offer.buy&&p.cash>=e.price);
    button('Sırayı bitir',()=>act('finish')).id='eco-finish';
    if(e.offer.shop)for(const i of e.catalog){decorateItem(button(i.name+' · '+i.price+' KA',()=>act('shop',{item:i.id}),p.cash<i.price||p.items.length>=3),i);el('small',i.rarity+' · '+i.info)}
   }
  }
  const list=details('ranking',final);if(final)list.className='race-final-ranking';el('summary',final?'Final sıralaması · '+s.standings.length+' oyuncu':'Sıralama',list);
  if(final)el('small','Önce taç, sonra KA, ardından mini oyun galibiyeti. Eşitlikte ortak sıra.',list).className='race-ranking-rule';
  for(const q of s.standings||[...e.players].sort((a,b)=>b.crowns-a.crowns||b.cash-a.cash||b.wins-a.wins)){
   const rank=el('div','',list);rank.className='race-rank'+(q.slot===s.you?' self':'')+(final&&q.rank===1?' champion':'');
   if(final){const top=el('div','',rank);top.className='race-final-row';el('b',q.rank+'.',top);el('strong',who(q),top);el('span','♛ '+q.crowns,top);el('span',q.cash+' KA',top);el('small',q.wins+' galibiyet · '+(q.uses??0)+' eşya · '+(q.completed?.length??0)+' görev (+'+(q.contractKA??0)+' KA)',rank);}else rank.textContent=who(q)+' · ♛ '+q.crowns+' · '+q.cash+' KA · '+q.wins+' galibiyet';
   if(q.titles?.length)el('small',q.titles.join(' · '),final?rank:list).className='race-titles';
  }
  if(!final){
   if(e.contracts){
    const book=details('contracts');el('summary','Bölge görevleri · '+p.completed.length+'/6',book);
    el('small','Bir bölgedeki iki yoldan birini yürüyerek tamamla. Ödülü maçta bir kez alırsın. Işınlanma veya yer değiştirme görevi keser.',book);
    for(const q of e.contracts){
     const done=p.completed.includes(q.fork);
     el('strong',zones[zone(q.fork)]+(done?' ✓':''),book);
     if(!done)for(const lane of q.lanes)button(lane.name+' · '+lane.steps.join(' → ')+' · +'+lane.reward+' KA',()=>focus(nodes[lane.steps[0]-1]),false,book);
    }
   }
   const map=details('route');el('summary','Yol rehberi',map);
   e.tiles.forEach((tile,i)=>{if(!i||zone(i+1)!==zone(i))el('strong',zones[zone(i+1)],map);button('#'+(i+1)+' '+marks[tile]+' '+names[tile]+linkLabel(i+1)+(e.forks.includes(i+1)?(e.branching?' · Yol ayrımı':' ⇢ '+((i+4)%44+1)):''),()=>focus(nodes[i]),false,map)});
  }
  if(!responding&&!pendingFork)host.scrollTop=scroll;
 }
 return {update,frame(t){
  if(rolling&&t>=rolling.at){rolling.node.textContent=rolling.text;rolling=null}
  if(forkPanel){
   const {box,arrive,end,toggle}=forkPanel;
   if(t>=end){box.hidden=true;toggle.disabled=false;deadline=0;forkPanel=null}
   else if(t>=arrive&&box.hidden){box.hidden=false;host.scrollTop=0;deadline=end}
  }
  if(shopClock&&deadline){const v=Math.max(0,Math.ceil((deadline-t)/1000))+' sn';if(shopClock.textContent!==v)shopClock.textContent=v}
  if(clock&&deadline){
   const v=Math.max(0,Math.ceil((deadline-t)/1000))+' sn';
   if(clock.textContent!==v)clock.textContent=v
  }
 },hideShop(){renderKey=null;hideShop();},dispose(){hud?.dispose();hideShop();selectedTargets.clear();expanded.clear();host.replaceChildren()}}
}
