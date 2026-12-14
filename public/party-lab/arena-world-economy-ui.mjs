import {ownerColors} from './arena-world-property-view.mjs?v=1';
const levels=['Şehir','Ev','Villa','Malikâne'];
const errors={NOT_YOUR_TURN:'Sıra sende değil.',PHASE_LOCKED:'Şu anda işlem yapılamaz.',INSUFFICIENT_CASH:'Altının yetersiz.',NOT_AVAILABLE:'Şehir artık satılık değil.',UPGRADE_LOCKED:'Geliştirme hakkı yok.',UNEQUAL_BUILDING:'Önce diğer şehirleri geliştir.',RENT_PENDING:'Önce kira borcunu kapat.',SELL_LOCKED:'Önce bölgedeki yapıları sat.',OFFLINE:'Bağlantı kesildi.',STALE_OR_INVALID_TURN:'Sıra değişti.',STALE_OFFER:'Teklif artık geçerli değil.',INVALID_OFFER:'Takas koşullarını kontrol et.',OFFER_CHANGED:'Takas koşulları değişti.'};
export function mountEconomyUI({host,nodes,send}){
 const byId=new Map(nodes.map(n=>[n.id,n]));let state=null,busy=false,tab='action',message='',selected=null,renderKey='',contextKey='',lastIncomingOffer=null,compact=host.ownerDocument.body.classList.contains('live-arena')&&window.matchMedia('(max-width: 650px), (max-aspect-ratio: 17/20)').matches,collapsed=compact,draft={to:null,give:[],take:[],cashGive:'0',cashTake:'0'};
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function button(text,fn,disabled=false,id){const b=el('button',text);b.disabled=disabled||busy;if(id)b.id=id;b.onclick=fn;return b;}
 function line(parent,a,b){const r=el('div',null,'eco-line');r.append(el('span',a),el('strong',b));parent.append(r);}
 function action(name,extra={}){if(busy)return;const startedContext=contextKey;busy=true;message='İşlem gönderiliyor…';render();send(name,extra,result=>{busy=false;if(startedContext!==contextKey&&name!=='finish'){render();return;}message=result?.ok?(name==='finish'&&result.forgiven>0?'Kira: '+result.paid+' KA ödendi, '+result.forgiven+' KA borç silindi.': 'İşlem tamamlandı.'):errors[result?.error]||'İşlem tamamlanamadı.';render();});}
 const playerName=slot=>state?.players.find(p=>p.slot===slot)?.name||'Oyuncu '+(slot+1);
 function render(){
  host.replaceChildren();if(!state?.economy){host.hidden=true;return;}host.hidden=false;
  const e=state.economy,me=e.players.find(p=>p.slot===state.you),mine=e.properties.filter(p=>p.ownerSlot===state.you),active=e.active,own=state.connected&&state.phase==='property-action'&&active?.slot===state.you;
  const title=el('div',null,'eco-head');title.append(el('span','KRALİYET HAZİNESİ'),el('strong',(me?.cash??0)+' KA'));if(compact){const toggle=button(collapsed?'Aç':'Kapat',()=>{collapsed=!collapsed;render();});toggle.className='eco-collapse';toggle.setAttribute('aria-expanded',String(!collapsed));toggle.setAttribute('aria-label',collapsed?'Maç ekonomisini aç':'Maç ekonomisini kapat');title.append(toggle);}
  host.append(title);host.dataset.collapsed=String(compact&&collapsed);
  if(compact&&collapsed){if(own||e.offer?.toSlot===state.you)host.append(el('small',own?'Şehir işlemleri hazır':'Yeni takas teklifi','eco-message'));return;}
  if(state.lastMiniGame?.round===(state.phase==='finished'?state.round:state.round-1)){const reward=state.lastMiniGame.ranking.find(p=>p.slot===state.you);if(reward)host.append(el('div',(state.lastMiniGame.kind==='ice'?'Buz Pistinde İtişme':state.lastMiniGame.kind==='balance'?'Denge Savaşı':state.lastMiniGame.kind==='glass'?'Cam Geçit':state.lastMiniGame.kind==='luck'?'Şans Butonları':state.lastMiniGame.kind==='timing'?'Tam Zamanında':state.lastMiniGame.kind==='length'?'Hedef Boyu':state.lastMiniGame.kind==='color'?'Renk Farkı':'Refleks')+' · '+reward.rank+'. sıra · +'+reward.reward+' KA','eco-message'));}
  const roster=el('div',null,'eco-roster');for(const p of e.players){const badge=el('div',null,'eco-seat');const dot=el('i');dot.style.background=ownerColors[p.slot];badge.append(dot,el('span',playerName(p.slot)),el('b',String(p.cash)));if(p.slot===state.activeSlot)badge.classList.add('active');roster.append(badge);}host.append(roster);
  const tabs=el('div',null,'eco-tabs');for(const [key,label] of [['action','Durak'],['assets','Mülkler ('+mine.length+')'],['trade',e.offer?.toSlot===state.you?'Takas •':'Takas']]){const b=button(label,()=>{tab=key;render();});b.classList.toggle('selected',tab===key);tabs.append(b);}host.append(tabs);
  const body=el('div',null,'eco-body');host.append(body);
  const offer=e.offer,cityName=id=>byId.get(id)?.name||String(id);
  const sideText=side=>[...side.cities.map(cityName),side.cash?side.cash+' KA':null].filter(Boolean).join(' + ')||'—';
  if(offer&&offer.toSlot===state.you){
   const incoming=el('section',null,'eco-offer');incoming.append(el('h3',playerName(offer.fromSlot)+' takas teklif ediyor'));line(incoming,'Alacağın',sideText(offer.give));line(incoming,'Vereceğin',sideText(offer.take));
   const row=el('div',null,'eco-tabs');row.append(button('Kabul et',()=>action('respond',{offerId:offer.id,accept:true}),!state.connected,'eco-accept'),button('Reddet',()=>action('respond',{offerId:offer.id,accept:false}),!state.connected,'eco-reject'));incoming.append(row);body.append(incoming);
  }
  if(state.phase==='finished'&&state.standings){body.append(el('h3','Maç sıralaması'));for(const p of state.standings)line(body,p.rank+'. '+playerName(p.slot),p.score+' KA');}
  else if(tab==='trade'){
   if(offer?.fromSlot===state.you){body.append(el('h3','Teklif gönderildi'));line(body,'Oyuncu',playerName(offer.toSlot));line(body,'Verilecek',sideText(offer.give));line(body,'Alınacak',sideText(offer.take));body.append(el('p','Karşı tarafın cevabı bekleniyor. Tur bitince teklif kapanır.'));}
   else if(own&&!active.due){
    const peers=e.players.filter(p=>p.slot!==state.you&&state.players.some(q=>q.slot===p.slot&&q.online));
    if(!peers.length){body.append(el('p','Çevrimiçi takas ortağı yok.'));}
    else{
     if(!peers.some(p=>p.slot===draft.to)){draft.to=peers[0].slot;draft.take=[];draft.cashTake='0';}
     const target=peers.find(p=>p.slot===draft.to),select=el('select');select.id='eco-trade-player';select.setAttribute('aria-label','Takas ortağı');
     for(const p of peers){const o=el('option',playerName(p.slot));o.value=String(p.slot);select.append(o);}select.value=String(draft.to);select.disabled=busy;select.onchange=()=>{draft.to=Number(select.value);draft.take=[];draft.cashTake='0';render();};body.append(select);
     const eligible=slot=>e.properties.filter(p=>p.ownerSlot===slot&&e.properties.filter(q=>q.group===p.group).every(q=>q.level===0));
     for(const [key,slot,heading,cashKey,cap] of [['give',state.you,'Vereceğin','cashGive',me.cash],['take',draft.to,'Alacağın','cashTake',target.cash]]){
      const section=el('section',null,'eco-offer');section.append(el('h3',heading));const items=eligible(slot);draft[key]=draft[key].filter(id=>items.some(p=>p.id===id));
      if(!items.length)section.append(el('p','Takas edilebilir şehir yok.'));
      for(const p of items){const label=el('label',null,'eco-check'),input=el('input');input.type='checkbox';input.checked=draft[key].includes(p.id);input.disabled=busy;input.dataset.city=String(p.id);input.dataset.side=key;input.onchange=()=>{draft[key]=input.checked?[...draft[key],p.id]:draft[key].filter(id=>id!==p.id);};label.append(input,el('span',cityName(p.id)));section.append(label);}
      const label=el('label',null,'eco-check'),input=el('input');input.type='number';input.min='0';input.max=String(cap);input.step='1';input.value=draft[cashKey];input.id='eco-'+cashKey;input.disabled=busy;input.oninput=()=>draft[cashKey]=input.value;label.append(el('span','KA'),input);section.append(label);body.append(section);
     }
     body.append(button('Takas teklif et',()=>{const give=Number(draft.cashGive),take=Number(draft.cashTake);if(!Number.isSafeInteger(give)||!Number.isSafeInteger(take)||give<0||take<0||give>me.cash||take>target.cash||(!give&&!take&&!draft.give.length&&!draft.take.length)){message='Geçerli şehir veya KA seç.';render();return;}action('propose',{toSlot:draft.to,give:{cash:give,cities:draft.give},take:{cash:take,cities:draft.take}});},false,'eco-propose'));
    }
   }else if(!offer||offer.toSlot!==state.you)body.append(el('p','Kendi turunda, kira borcun yokken teklif gönderebilirsin.'));
  }else if(tab==='action'){
   const n=byId.get(active?.node??state.players.find(p=>p.slot===state.you)?.node),p=e.properties.find(p=>p.id===n?.id);
   body.append(el('h3',n?.name||'Kraliyet Kapısı'));
   if(p){line(body,'Değer',p.price+' KA');line(body,'Sahip',p.ownerSlot===null?'Satılık':playerName(p.ownerSlot));line(body,'Yapı',levels[p.level]);line(body,'Kira',p.rent+' KA');}
   if(own){if(active.arrivalDelta)line(body,'Durak etkisi',(active.arrivalDelta>0?'+':'')+active.arrivalDelta+' KA');if(active.due){line(body,'Ödenecek kira',active.due+' KA');if(me.cash<active.due)line(body,'Mevcut KA ile ödenecek',me.cash+' KA');}if(active.buyOpen&&p)body.append(button('Şehri satın al · '+p.price+' KA',()=>action('buy'),me.cash<p.price,'eco-buy'));body.append(button(active.due?'Kirayı öde ve bitir':'Turu bitir',()=>action('finish'),false,'eco-finish'));}
   else body.append(el('p',state.offlineDeadline?'Sıradaki oyuncu çevrimdışı. Bağlanmazsa tur otomatik devam edecek.':state.phase==='minigame-pending'?'Mini oyun bekleniyor.':state.phase==='finished'?'Maç tamamlandı.':'Sıranı bekle.'));
  }else{
   const regions=el('div',null,'eco-regions');for(const group of [...new Set(e.properties.map(p=>p.group))]){const lots=e.properties.filter(p=>p.group===group),count=lots.filter(p=>p.ownerSlot===state.you).length;const row=el('div',null,'eco-region');row.append(el('span',cityName(lots[0].id).replace(/ I$/,'')));const dots=el('span',null,'eco-dots');for(const p of lots){const dot=el('i');dot.style.background=p.ownerSlot===state.you?ownerColors[state.you]:'#483858';dots.append(dot);}row.append(dots,el('b',count+'/3'));if(count===3)row.classList.add('complete');regions.append(row);}body.append(regions);if(!mine.length)body.append(el('p','Henüz şehrin yok.'));
   for(const p of mine){const b=button(byId.get(p.id).name+' · '+levels[p.level],()=>{selected=p.id;render();});b.className='eco-property';body.append(b);}
   const p=mine.find(p=>p.id===selected);
   if(p){const group=e.properties.filter(q=>q.group===p.group),complete=group.every(q=>q.ownerSlot===state.you),nextCost=p.build?.[p.level];line(body,'Seçili şehir',byId.get(p.id).name);line(body,'Bölge',group.filter(q=>q.ownerSlot===state.you).length+'/3');line(body,'Kira',p.rent+' KA');if(own){
    if(p.level<3&&complete)body.append(button(levels[p.level+1]+' yap'+(nextCost?' · '+nextCost+' KA':''),()=>action('upgrade',{node:p.id}),active.upgraded||active.due>0||group.some(q=>p.level+1-q.level>1)||(nextCost&&me.cash<nextCost),'eco-upgrade'));
    if(p.level>0)body.append(button('Yapıyı sat',()=>action('sellBuilding',{node:p.id}),group.some(q=>q.level-p.level+1>1)));
    if(group.every(q=>q.level===0))body.append(button('Şehri bankaya sat · '+Math.floor(p.price*.6)+' KA',()=>action('sellCity',{node:p.id})));
   }}
  }
  if(message)host.append(el('div',message,'eco-message'));
 }
 return {update(s){const nextContext=[s.turn,s.phase,s.you].join(':');if(contextKey!==nextContext){contextKey=nextContext;message='';draft={to:null,give:[],take:[],cashGive:'0',cashTake:'0'};if(s.phase==='property-action'&&s.activeSlot===s.you){tab='action';collapsed=false;}else if(s.phase==='finished')collapsed=false;else if(compact)collapsed=true;}const incoming=s.economy?.offer?.toSlot===s.you?s.economy.offer.id:null;if(incoming!==null&&incoming!==lastIncomingOffer){collapsed=false;tab='trade';}lastIncomingOffer=incoming;state=s;const nextKey=JSON.stringify([s.connected,s.phase,s.turn,s.round,s.activeSlot,s.you,s.economy?.revision,s.lastMiniGame?.round,s.offlineDeadline,s.players.map(p=>[p.slot,p.node,p.online,p.name])]);if(nextKey!==renderKey){renderKey=nextKey;render();}},dispose(){host.replaceChildren();host.hidden=true;}};
}
