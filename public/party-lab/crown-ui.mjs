import {routePath} from './crown-routes.mjs?v=aurora2';
import {createLiveHud,hallActive} from './crown-live-hud.mjs?v=tempo1';
import {cardDetails,merchantQuote} from './crown-card-details.mjs?v=midnight1';
export const zones=['Korsan Sahili','Büyülü Orman','Buz Vadisi','Kraliyet Krallığı','Volkan Diyarı','Kayıp Tapınak'];
export const zone=id=>Math.floor((id-1)*6/44);
export const colors=['#30a8aa','#975acd','#65bfee','#d79834','#d95740','#648e78'];
export const marks={safe:'✦',gain:'+',loss:'−',chest:'◆',duel:'⚔',shop:'▣',portal:'◎',luck:'?'};
const names={safe:'Güvenli',gain:'Kazanç',loss:'Kayıp',chest:'Sandık',duel:'Düello',shop:'Dükkân',portal:'Portal',luck:'Şans'};
// Original vector reliefs, assembled at runtime; no image downloads or texture atlas.
const iconShapes=[
 [['M4 8Q4 5 7 5H19Q22 5 22 8V23Q22 26 19 26H7Q4 26 4 23Z','violet'],['M13 6L20 1 31 7 31 18 20 24 13 17Z','gold'],['M20 1L31 7 20 13 13 6Z','cream'],['M20 13V24L31 18V7Z','amber'],['M8 11h3v3H8z M15 19h3v3h-3z M24 6h2v2h-2z M24 16h2v2h-2z','cream']],
 [['M7 20L4 25 11 23 15 29 18 22Z','amber'],['M8 19Q13 4 28 3Q29 18 16 25Z','violet'],['M20 5Q24 3 28 3Q28 7 27 12Z','gold'],['M17 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0','blue'],['M9 24L4 30 6 25Z','gold']],
 [['M16 1L26 10 22 25 16 31 9 25 5 10Z','blue'],['M16 1L16 13 5 10Z','cream'],['M16 13L26 10 22 25 16 31Z','violet'],['M16 13L9 25 5 10Z','cyan']],
 [['M3 8H19V2L30 11 19 20V14H3Z','violet'],['M29 24H13V30L2 21 13 12V18H29Z','gold']],
 [['M16 2L29 7V15Q28 24 16 31Q4 24 3 15V7Z','gold'],['M16 6L25 10V16Q23 23 16 26Q9 23 7 16V10Z','violet'],['M16 10L18 15 23 16 18 18 16 23 14 18 9 16 14 15Z','cream']],
 [['M3 14Q6 8 12 8H20Q26 8 29 14V24Q29 29 24 29H8Q3 29 3 24Z','violet'],['M11 2H21L24 6 20 10H12L8 6Z','gold'],['M7 11Q16 14 25 11L25 14Q16 17 7 14Z','amber'],['M16 16a5 5 0 1 0 0 10a5 5 0 1 0 0-10','gold'],['M16 18v6 M14 20h4','cream','line']],
 [['M16 1L20 11 31 16 20 20 16 31 12 20 1 16 12 11Z','gold'],['M16 7L16 16 25 16 19 13Z','cream'],['M16 16L16 25 19 19 25 16Z','amber'],['M16 10L22 16 16 22 10 16Z','violet']],
 [['M4 5L23 2 30 9V26L11 30 3 23Z','violet'],['M4 5L23 2 30 9 11 13Z','cream'],['M11 13L30 9V26L11 30Z','gold'],['M16 16h3v3h-3z M23 21h3v3h-3z M6 9h3v3H6z','amber']],
 [['M2 18L7 11H25L30 18V25L25 30H7L2 25Z','amber'],['M4 19L9 15H23L28 19 23 24H9Z','violet'],['M4 7L8 14 11 5 15 14 19 5 23 14 28 7 26 20H6Z','gold'],['M12 18L16 15 20 18 16 22Z','cream']],
 [['M3 9L16 2 29 9V24L16 31 3 24Z','gold'],['M3 9L16 16 29 9 16 2Z','cream'],['M16 16V31L29 24V9Z','amber'],['M7 12L12 15V23L7 20Z M20 16L25 13V20L20 23Z','violet'],['M13 8L16 6 19 8 16 10Z','violet']]
];
iconShapes.push(
 [['M2 27L16 9 29 3 24 16 5 30Z','violet'],['M21 0L24 7 32 10 24 13 21 21 18 13 10 10 18 7Z','gold']],
 [['M1 17L9 12 7 4 16 9 25 4 23 12 31 17 24 21 24 28 16 24 8 28 8 21Z','violet'],['M16 9L23 17 16 24 9 17Z','amber']],
 [['M11 3H21V10Q35 24 20 29H12Q-3 24 11 10Z','cyan'],['M9 2H23V6H9Z','gold'],['M14 13H18V17H22V21H18V25H14V21H10V17H14Z','cream']],
 [['M2 6L16 2 11 13 16 16 10 27 4 20Z','blue'],['M30 6L20 3 15 12 21 15 14 30 27 20Z','gold']],
 [['M3 16Q1 8 9 8Q18 -4 24 8Q33 8 29 16Z','blue'],['M15 10L7 22H15L12 32 26 15H19L23 10Z','gold']],
 [['M3 3H29V8L20 16 29 24V29H3V24L12 16 3 8Z','gold'],['M8 8H24L16 15ZM8 24L16 18 24 24Z','violet']]
);
iconShapes.push(
 [['M5 3H18L16 14L28 18L31 25H3Z','violet'],['M3 2H20V8H3ZM3 23H31V27H3Z','gold'],['M6 11H15L9 15H16L6 21L10 16H6Z','cream']],
 [['M16 1Q29 3 26 13L31 27L16 31L1 27L6 13Q4 3 16 1Z','blue'],['M16 5L24 14L16 28L8 14Z','violet'],['M14 9H18V13H22V17H18V21H14V17H10V13H14Z','cream']]
);
const artColors={violet:['#efccff','#a06aed','#59317e'],gold:['#fff2b1','#ecb454','#a66224'],amber:['#dca058','#ac6828','#603719'],cream:['#fffdf4','#ffe1a0','#c69955'],blue:['#e6fcff','#79d4f1','#346eae'],cyan:['#e1ffff','#59b8dc','#347aab']};
let artSerial=0;
export function decorateItem(button,item){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),id='kp-art-'+(++artSerial),defs=document.createElementNS(ns,'defs');
 svg.setAttribute('viewBox','-2 -2 36 38');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','item-art kp-relief-art');
 for(const [name,colors] of Object.entries(artColors)){const gradient=document.createElementNS(ns,'linearGradient');gradient.setAttribute('id',id+'-'+name);gradient.setAttribute('x1','0');gradient.setAttribute('y1','0');gradient.setAttribute('x2','.8');gradient.setAttribute('y2','1');for(let i=0;i<3;i++){const stop=document.createElementNS(ns,'stop');stop.setAttribute('offset',['0%','52%','100%'][i]);stop.setAttribute('stop-color',colors[i]);gradient.append(stop);}defs.append(gradient);}
 svg.append(defs);
 const shapes=iconShapes[item.id]??iconShapes[9];
 for(const [d,tone,line] of shapes){const layer=document.createElementNS(ns,'path');layer.setAttribute('d',d);layer.setAttribute('transform','translate(0 1.5)');layer.setAttribute('fill',line?'none':'#4d2b4f');layer.setAttribute('stroke','#4d2b4f');layer.setAttribute('stroke-width','1.4');svg.append(layer);}
 for(const [d,tone,line] of shapes){const layer=document.createElementNS(ns,'path');layer.setAttribute('d',d);layer.setAttribute('fill',line?'none':'url(#'+id+'-'+tone+')');layer.setAttribute('stroke',line?'#fff2ba':artColors[tone][0]);layer.setAttribute('stroke-width',line?'1.8':'.65');layer.setAttribute('stroke-linejoin','round');layer.setAttribute('stroke-linecap','round');svg.append(layer);}
 button.prepend(svg);
}
export function economyRenderKey(s){
 const e=s.economy;
 return JSON.stringify([s.matchId,s.connected,s.you,s.turn,s.phase,s.activeSlot,s.opening?true:false,s.offlineDeadline,s.autoFinishMs,s.motion?.turn,s.motion?.moveAt,s.motion?.faces,s.motion?.value,s.motion?.total,s.motion?.path,s.motion?.fork,s.players?.map(p=>[p.slot,p.node,p.name,p.online]),e,s.standings]);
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
 function ensureHud(){return hud??=createLiveHud({region:id=>zones[zone(id)],decorate:decorateItem,send,focus,nodes,guide(visible){guideVisible=visible;if(lastState)update(lastState,true);}});}
 function hideShop(){if(shopHost){shopHost.hidden=true;shopHost.replaceChildren()}shopKey=null;shopGrid=shopClock=null}
 function update(s,force=false){
  const e=s.economy;lastState=s;
  const modern=!!e?.branching&&s.phase!=='finished',context=[s.matchId,s.turn,s.phase,s.you].join(':');
  if(guideContext!==context||!s.connected){guideVisible=false;guideContext=context;}
  if(!modern||!s.connected||s.opening||hallActive(s)||s.phase==='minigame-pending'){guideVisible=false;hud?.hide();}
  host.hidden=!e?.race||!!s.opening||hallActive(s)||s.phase==='minigame-pending'||(modern&&!s.connected);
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
   if(busy)return;
   const purchased=action==='shop'&&modern?e.catalog[extra.item]:null;
   busy=true;send(action,extra,r=>{
    busy=false;
    if(r?.ok&&purchased&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
     const token=el('div','',document.body);token.className='kp-delivery';decorateItem(token,purchased);
     const animation=token.animate([{transform:'translate(-50%,-50%) scale(.55)',opacity:0},{transform:'translate(-50%,-85%) scale(1)',opacity:1,offset:.32},{transform:'translate(-50%,28vh) scale(.45)',opacity:0}],{duration:670,easing:'ease-in-out'});
     animation.onfinish=animation.oncancel=()=>token.remove();
    }
    if(!r?.ok)el('small','Hamle uygulanamadı. Sıranı ve bakiyeni kontrol et.',shopHost&&!shopHost.hidden?shopHost:host)})
  }
  const final=s.phase==='finished';
  const linkLabel=n=>{
   const l=e.links?.find(l=>l.from===n);
   return l?' · '+l.name+' → #'+l.to+(l.cost?' (−'+l.cost+' KA)':'')+(e.crowns.includes(l.to)?' ♛':''):'';
  };
  const shopping=!!shopHost&&mine&&s.phase==='property-action'&&!!e.offer?.shop&&!e.duel;
  const stock=e.offer?.stock,available=e.branching?(stock?.items??[]).map(id=>e.catalog[id]).filter(Boolean):e.catalog;
  if(s.turn!==shopTurn){shopTurn=s.turn;shopSelection=0;}
  if(shopHost){shopHost.dataset.live=String(modern);shopHost.dataset.stocked=String(!!stock);}
  if(!shopping)hideShop();
  if(shopping){
   const next=[s.matchId??s.id,s.turn,p.cash,p.items.length,e.offer.buy,stock?.epoch,stock?.node,available.map(i=>i.id).join(','),e.serial].join(':');
   if(shopKey!==next||shopHost.hidden){
    const scroll=shopHost.scrollTop||0;shopKey=next;shopHost.replaceChildren();
    const head=el('div','',shopHost);head.className='crown-shop-head';
    const title=el('div','',head);title.className='kp-merchant-title';if(modern){const crest=el('span','',title);crest.className='kp-merchant-crest';crest.innerHTML=`<svg viewBox="0 0 56 56" role="img" aria-label="Baykuş tüccar">
 <path fill="#8551a8" stroke="#ffc574" stroke-width="2" d="M6 11L19 17Q28 13 37 17L50 11L47 38Q41 53 28 53Q15 53 9 38Z"/>
 <path fill="#382056" d="M3 18L18 5L37 5L53 18L28 23Z"/>
 <path fill="#f7c570" d="M10 15L20 3H36L46 15L28 20Z"/>
 <path fill="#5ccdbc" d="M28 1L35 10L28 18L21 10Z"/>
 <g class="eyes" fill="#fff0be"><circle cx="18" cy="29" r="9"/><circle cx="38" cy="29" r="9"/>
 <g fill="#231a37"><circle cx="20" cy="29" r="5"/><circle cx="36" cy="29" r="5"/></g>
 <circle cx="21" cy="27" r="2"/><circle cx="37" cy="27" r="2"/></g>
 <path fill="#ffc45a" d="M22 36L28 33L34 36L28 44Z"/></svg>`;}el('small',stock?.name?.toLocaleUpperCase('tr-TR')??'GEZGİN TÜCCAR',title);el('h2','Avantaj kartları',title);
    const meta=el('div','',head);meta.className='crown-shop-meta';el('strong',p.cash+' KA',meta).className='kp-merchant-cash';el('small',p.items.length+'/3 eşya',meta).className='kp-merchant-count';shopClock=el('small','',meta);
    if(modern&&available.length){
     const catalog=available,full=p.items.length>=3;
     if(stock)el('small',catalog.length+' eşya · Stok yenileme: '+stock.nextRound+'. tur',shopHost).className='kp-stock-note';
     shopSelection=Math.max(0,Math.min(catalog.length-1,shopSelection));
     const browse=el('div','',shopHost);browse.className='kp-shop-browse';
     const change=delta=>{shopSelection=(shopSelection+delta+catalog.length)%catalog.length;shopKey=null;update(s,true)};
     const previous=button('‹',()=>change(-1),false,browse);previous.className='kp-shop-arrow';previous.setAttribute('aria-label','Önceki kart');
     const item=catalog[shopSelection],card=el('div','',browse);card.className='kp-shop-feature';card.dataset.rarity=item.rarity;
     const art=el('div','',card);art.className='kp-shop-feature-art';art.dataset.model=String(item.id);decorateItem(art,item);
     const info=cardDetails(item.id),quote=merchantQuote(p,item);card.dataset.category=info.category;
     el('small',item.rarity+' · '+info.category,card);el('strong',item.name,card);el('p',item.info,card);
     el('span',info.timing,card).className='kp-card-timing';el('b',item.price+' KA',card);
     el('span',quote.missing?quote.missing+' KA eksik'+(quote.full?' · Çanta dolu':''):quote.full?'Dolu · Değiştirmek istediğin kartı seç':'Alınca kalan: '+quote.remaining+' KA',card).className='kp-card-quote';
     const nextCard=button('›',()=>change(1),false,browse);nextCard.className='kp-shop-arrow';nextCard.setAttribute('aria-label','Sonraki kart');
     shopGrid=el('div','',shopHost);shopGrid.className='kp-shop-strip';
     catalog.forEach((q,i)=>{const b=button('',()=>{shopSelection=i;shopKey=null;update(s,true)},false,shopGrid);b.dataset.selected=String(i===shopSelection);b.dataset.affordable=String((!full||e.branching)&&p.cash>=q.price);b.dataset.rarity=q.rarity;b.setAttribute('aria-label',q.name+' · '+q.price+' KA');b.setAttribute('aria-pressed',String(i===shopSelection));b.title=q.name+' · '+q.info;decorateItem(b,q);el('small',q.price+' KA',b);});
     if(full&&e.branching){
      const replace=el('div','',shopHost);replace.className='kp-replace';
      p.items.forEach((old,i)=>button(e.catalog[old].name+' → '+item.name,()=>act('shop',{item:item.id,replace:i,previous:old}),p.cash<item.price,replace));
     }else{
     const buy=button(full?'Envanter dolu':p.cash<item.price?'KA yetersiz':'Satın al · '+item.price+' KA',()=>act('shop',{item:item.id}),full||p.cash<item.price,shopHost);buy.className='kp-shop-buy';}
    }else{
    el('p','Bir kart seç, yarışta avantaj kazan. Bu durakta en fazla bir eşya alınabilir.',shopHost).className='crown-shop-intro';
    shopGrid=el('div','',shopHost);shopGrid.className='crown-shop-grid';
    for(const i of available){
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
    shopHost.hidden=false;shopHost.scrollTop=scroll;
    if(!modern&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&scroll===0)shopHost.animate?.([{opacity:.65,transform:'translate(-50%,-50%) scale(.98)'},{opacity:1,transform:'translate(-50%,-50%)'}],{duration:200});
   }
  }
  if(modern){
   ensureHud().update(s,shopping,force);host.hidden=!guideVisible;
   if(!guideVisible)return;
   collapsed=false;host.dataset.collapsed='false';
  }
  const toggle=button((p.tpPower?'⚡ 2× hasar · ':'')+'♛ '+p.crowns+'  ·  '+p.cash+' KA   '+(e.chaos?' ✦ Final Kaosu':'')+'   '+(collapsed?' · Aç ＋':'−'),()=>{if(modern){guideVisible=false;hud?.hide();}else collapsed=!collapsed;update(s,true)},!!(pendingFork||responding));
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
   if(mine){const own=el('div','',award);own.className='race-final-own';el('b',mine.rank+'. sıra',own);el('span','♛ '+mine.crowns+' · '+mine.cash+' KA · '+mine.wins+' galibiyet',own);
    if(mine.titles?.length)el('strong',mine.titles.join(' · '),award).className='kp-honours';
   }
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
   if(e.branching)el('small','Altın hatlar can karşılığı kestirmedir. Sıfır canda en çok 15 KA kaybedip limana dönersin. Bir sonraki turun sonuna kadar korunursun. Tur başına en çok iki doğrudan saldırı alırsın.');
   for(const x of e.traps)el('small','#'+x.node+' · '+(e.catalog[x.kind]?.name||'Tuzak')+' · '+who(x)+(x.expires?' · '+(x.expires-s.round+1)+' tur':''));
   if(e.branching)el('small','↗ Yeni bir kavşak var. Varış, sonraki seçimlerde ana yoldan gideceğin varsayımıyla gösterilir. Taç uzaklığı yürüyüş ağı üzerinden hesaplanır.');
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
    if(link)button('⚡ 2× · '+link.name+' → '+zones[zone(link.to)]+' #'+link.to+(e.crowns.includes(link.to)?' ♛':'')+(link.cost?' · '+link.cost+' KA':' · Ücretsiz'),()=>act('transfer'),p.cash<link.cost||!!e.offer.buy&&p.cash>=e.price);
    button('Sırayı bitir',()=>act('finish')).id='eco-finish';
    if(e.offer.shop)for(const i of available){decorateItem(button(i.name+' · '+i.price+' KA',()=>act('shop',{item:i.id}),p.cash<i.price||p.items.length>=3),i);el('small',i.rarity+' · '+i.info)}
   }
  }
  const list=details('ranking',final);if(final)list.className='race-final-ranking';el('summary',final?'Final sıralaması · '+s.standings.length+' oyuncu':'Sıralama',list);
  if(final)el('small','Önce taç, sonra KA, ardından mini oyun galibiyeti. Eşitlikte ortak sıra.',list).className='race-ranking-rule';
  for(const q of s.standings||[...e.players].sort((a,b)=>b.crowns-a.crowns||b.cash-a.cash||b.wins-a.wins)){
   const rank=el('div','',list);rank.className='race-rank'+(q.slot===s.you?' self':'')+(final&&q.rank===1?' champion':'');
   if(final){const top=el('div','',rank);top.className='race-final-row';el('b',q.rank+'.',top);el('strong',who(q),top);el('span','♛ '+q.crowns,top);el('span',q.cash+' KA',top);el('small',q.wins+' galibiyet · '+(q.damage??0)+' hasar · '+(q.uses??0)+' eşya · '+(q.completed?.length??0)+' görev (+'+(q.contractKA??0)+' KA)',rank);}else rank.textContent=who(q)+' · ♛ '+q.crowns+' · '+q.cash+' KA · '+q.wins+' galibiyet';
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
