export const zones=['Korsan Sahili','Büyülü Orman','Buz Vadisi','Kraliyet Krallığı','Volkan Diyarı','Kayıp Tapınak'];
export const zone=id=>Math.floor((id-1)*6/44);
export const colors=['#30a8aa','#975acd','#65bfee','#d79834','#d95740','#648e78'];
export const marks={safe:'✦',gain:'+',loss:'−',chest:'◆',duel:'⚔',shop:'▣',portal:'◎',luck:'?'};
const names={safe:'Güvenli',gain:'Kazanç',loss:'Kayıp',chest:'Sandık',duel:'Düello',shop:'Dükkân',portal:'Portal',luck:'Şans'};
export function crownUI({host,send,nodes,focus}){
 let prev='',collapsed=matchMedia('(max-width:650px)').matches,last,deadline,clock,busy=false;
 const el=(tag,text,parent=host)=>{const a=document.createElement(tag);a.textContent=text;parent.append(a);return a};
 host.classList.add('race');
 function update(s){
  const e=s.economy;
  host.hidden=!e?.race||!!s.opening||s.phase==='minigame-pending';
  if(host.hidden)return;
  const p=e.players.find(x=>x.slot===s.you),mine=s.activeSlot===s.you;
  const key=[s.turn,s.phase].join('/');
  if(key!==prev){collapsed=!mine&&s.phase!=='finished'&&matchMedia('(max-width:650px)').matches;prev=key}
  deadline=s.offlineDeadline?performance.now()+s.offlineDeadline-s.serverTime:0;
  const who=x=>s.players.find(a=>a.slot===x.slot)?.name||'Oyuncu '+(x.slot+1);
  host.replaceChildren();host.dataset.collapsed=String(collapsed);
  function button(label,fn,disabled=false,parent=host){
   const b=el('button',label,parent);b.type='button';b.disabled=disabled;b.onclick=fn;return b
  }
  function act(action,extra={}){
   if(busy)return;busy=true;send(action,extra,r=>{busy=false;if(!r?.ok)el('small','Hamle uygulanamadı. Sıranı ve bakiyeni kontrol et.')})
  }
  const final=s.phase==='finished';
  button('♛ '+p.crowns+'  ·  '+p.cash+' KA   '+(e.chaos?' ✦ Final Kaosu':'')+'   '+(collapsed?'＋':'−'),()=>{collapsed=!collapsed;update(s)}).className='eco-collapse';
  if(collapsed)return;
  if(final){
   el('strong','♛ Krallığın Hükümdarı');
   el('strong',s.standings.filter(x=>x.rank===1).map(who).join(' & '));
   for(const [text,url] of [['Rövanş lobisi','./arena-world-lobby.html'],['Oyun Merkezi','./city.html']])el('a',text).href=url;
  }else{
   const row=el('div','');row.className='race-row';
   for(const n of e.crowns)button('♛ #'+n+' · '+e.price+' KA',()=>focus(nodes[n-1]),false,row);
   clock=el('small','',row);
   if(e.event){const msg=el('span',e.event);if(last!==e.serial&&!matchMedia('(prefers-reduced-motion:reduce)').matches)msg.animate([{transform:'translateY(7px)',opacity:.3},{}],{duration:360});last=e.serial}
   if(e.traps.length)el('small','Tuzaklar · '+e.traps.map(x=>'#'+x.node).join(' '));
   if(s.motion)el('strong','Zar · '+s.motion.faces.join(' + ')+(s.motion.total>s.motion.value&&s.motion.faces.length===1?' + 5':'')+' → '+s.motion.total+' adım');
   if(mine&&s.phase==='await-roll'){
    const node=s.players.find(x=>x.slot===s.you).node;
    const fork=e.forks.map(n=>[n,(n-node+44)%44]).sort((a,b)=>a[1]-b[1]).find(([,dist])=>dist<(p.ice?3:e.boost===0?12:e.boost===1?11:6))?.[0];
    if(fork)button('#'+fork+' · '+(e.fast?'Kestirme ✓':'Ana yol ✓')+' ⇄',()=>act('route',{fast:!e.fast}));
    if(p.ice||p.shield||p.charm)el('small',[p.ice?'❄ En çok 3':'',p.shield?'⬡ Kalkan':'',p.charm?'✧ Tılsım':''].join(' '));
    if(!e.used)for(const id of new Set(p.items)){
     const item=e.catalog[id],row=el('div','');row.className='race-row';
     let choose;
     if([2,3,5,8].includes(id)){
      choose=el('select','',row);choose.setAttribute('aria-label','Hedef');
      for(const q of id===8?[1,2,3]:e.players.filter(x=>x!==p))el('option',id===8?'+'+q:who(q),choose).value=id===8?q:q.slot;
     }
     button(item.icon+' '+item.name,()=>act('use',{item:id,[id===8?'offset':'toSlot']:Number(choose?.value)}),false,row);
     el('small',item.info);
    }
   }
   if(mine&&s.phase==='property-action'){
    if(e.offer.buy)button(p.cash>=e.price?'♛ Tacı al · '+e.price+' KA':'Taç için '+(e.price-p.cash)+' KA eksik',()=>act('crown'),p.cash<e.price);
    button('Sırayı bitir',()=>act('finish')).id='eco-finish';
    if(e.offer.shop)for(const i of e.catalog){button(i.icon+' '+i.name+' · '+i.price+' KA',()=>act('shop',{item:i.id}),p.cash<i.price||p.items.length>=3);el('small',i.rarity+' · '+i.info)}
   }
  }
  const list=el('details','');list.open=final;el('summary','Sıralama',list);
  for(const q of s.standings||[...e.players].sort((a,b)=>b.crowns-a.crowns||b.cash-a.cash||b.wins-a.wins)){
   el('p',(q.rank?q.rank+'. ':'')+who(q)+' · ♛ '+q.crowns+' · '+q.cash+' KA · '+q.wins+' galibiyet',list);
   if(q.titles?.length)el('small',q.titles.join(' · '),list);
  }
  if(!final){
   const map=el('details','');el('summary','Yol rehberi',map);
   e.tiles.forEach((tile,i)=>{if(!i||zone(i+1)!==zone(i))el('strong',zones[zone(i+1)],map);button('#'+(i+1)+' '+marks[tile]+' '+names[tile]+(e.forks.includes(i+1)?' ⇢ '+((i+4)%44+1):''),()=>focus(nodes[i]),false,map)});
  }
 }
 return {update,frame(t){if(clock&&deadline){const v=Math.max(0,Math.ceil((deadline-t)/1000))+' sn';if(clock.textContent!==v)clock.textContent=v}},dispose(){host.replaceChildren()}}
}
