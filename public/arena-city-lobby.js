/* Royal eight-seat lobby, independent of the legacy in-game roster. */
(function(){
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 let root,slots=[],count,code,ready,start,mode,notice,invite,back,settings,state,actions,pickerHome,picker;
 const button=(cls,txt,fn)=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
 function mount(){
  root=el('section','cal-royal');root.hidden=true;root.setAttribute('aria-label','KEKIP City Arena lobisi');
  const header=el('header','cal-header'),title=el('h1','cal-title','KEKIP CITY · Arena'),right=el('div','cal-topright');
  back=button('cal-button cal-back','← Şehre Dön',()=>actions?.leave());
  code=button('cal-button cal-code','Oda kodu',()=>actions?.copyCode());
  invite=button('cal-button cal-invite','＋ Davet Et',()=>actions?.invite());right.append(code,invite);header.append(back,title,right);
  const grid=el('div','cal-grid');grid.setAttribute('aria-label','Sekiz oyuncu alanı');
  for(let i=0;i<8;i++){
   const card=el('article','cal-slot');card.dataset.seat=String(i);
   const host=el('span','cal-host','♛ Oda Sahibi'),body=el('div','cal-avatar'),base=el('div','cal-podium'),caption=el('div','cal-caption'),name=el('strong','cal-name'),status=el('span','cal-status');
   const empty=button('cal-empty','＋',()=>actions?.invite());empty.setAttribute('aria-label','Arkadaş davet et');const emptyLabel=el('span','cal-empty-label','Boş yer');empty.append(emptyLabel);
   caption.append(name,status);card.append(host,body,empty,base,caption);grid.append(card);slots.push({card,host,body,empty,caption,name,status,key:null,serial:0});
  }
  const footer=el('footer','cal-footer');mode=button('cal-button cal-mode','Mini oyunlar ▾',()=>{if(!state||state.host!==state.you)return;settings.showModal();});
  count=el('span','cal-count');ready=button('cal-button cal-ready','✓ Hazırım',()=>actions?.ready());start=button('cal-button cal-start','♛ Maçı Başlat',()=>actions?.start());
  notice=el('div','cal-notice');notice.setAttribute('role','status');footer.append(mode,count,ready,start);
  settings=el('dialog','cal-settings');settings.setAttribute('aria-label','Mini oyun seçimi');const top=el('div','cal-settings-top');top.append(el('h2','','Mini oyunlar'),button('cal-button','Kapat',()=>settings.close()));settings.append(top);
  root.append(header,grid,footer,notice,settings);document.body.append(root);
  const asset=new Image();asset.onload=()=>root.classList.add('cal-art');asset.src='/party-lab/arena-royal-lobby.webp?v=1';
 }
 function deactivate(){
  if(!root)return;root.hidden=true;if(settings.open)settings.close();
  if(picker&&pickerHome&&picker.parentElement!==pickerHome)pickerHome.prepend(picker);
  document.documentElement.classList.remove('cal-active');state=null;actions=null;
 }
 function render(data,handlers){
  if(!data?.cityLobby||data.phase!=='lobby'){deactivate();return}
  if(!root)mount();state=data;actions=handlers;root.hidden=false;document.documentElement.classList.add('cal-active');
  picker??=document.getElementById('arenaGamePicker');pickerHome??=picker?.parentElement;if(picker&&picker.parentElement!==settings)settings.append(picker);
  if(data.host!==data.you&&settings.open)settings.close();
  code.textContent='Oda Kodu · '+data.code+'  ▢';count.textContent=data.players.length+' / 8 oyuncu';invite.disabled=!!data.party;
  mode.textContent='Mini oyunlar · '+data.settings.games.length+' ▾';mode.disabled=data.host!==data.you;
  const own=data.players.find(p=>p.username===data.you),isReady=!!own?.ready;
  ready.textContent=isReady?'Hazır Değilim':'✓ Hazırım';ready.dataset.ready=String(isReady);ready.disabled=!own?.online||!handlers.connected||!!handlers.readyPending;ready.setAttribute('aria-pressed',String(isReady));
  start.hidden=data.host!==data.you;root.dataset.host=String(data.host===data.you);start.disabled=!handlers.connected||handlers.saving||data.players.length<2||data.players.some(p=>!p.ready||!p.online);
  notice.textContent=!handlers.connected?'Bağlantı yeniden kuruluyor…':data.players.length<2?'En az iki oyuncu gerekli.':data.players.some(p=>!p.ready||!p.online)?'Oyuncuların hazır olması bekleniyor.':'Herkes hazır!';
  slots.forEach((s,i)=>{
   const p=data.players.find(p=>p.slot===i);s.card.dataset.occupied=String(!!p);s.card.dataset.ready=String(!!p?.ready&&!!p?.online);s.card.dataset.online=String(!!p?.online);
   s.host.hidden=!p||p.username!==data.host;s.empty.hidden=!!p;s.empty.disabled=!!data.party||!handlers.connected;s.body.hidden=!p;s.caption.hidden=!p;
   s.name.textContent=p?.username||'';s.status.textContent=!p?'':!p.online?'Çevrimdışı':p.ready?'✓ Hazır':'Bekliyor';
   const key=p?JSON.stringify([p.username,p.cityLook,p.cityLookError]):null;if(key===s.key)return;s.key=key;const serial=++s.serial;s.body.replaceChildren();if(!p)return;
   const loading=el('span','cal-avatar-loading',p.cityLookError?'Karakter verisi alınamadı':p.cityLook?'Karakter yükleniyor…':'Karakter hazırlanıyor…');s.body.append(loading);
   if(!p.cityLook)return;
   const draw=()=>{if(s.serial!==serial)return;import('/party-lab/arena-city-portrait.mjs?v=2').then(m=>m.cityArenaPortrait(p.cityLook)).then(src=>{
    if(s.serial!==serial||!src){if(s.serial===serial)loading.textContent='Karakter yüklenemedi';return}
    const img=el('img','cal-model');img.alt=p.username+' karakteri';img.src=src;s.body.replaceChildren(img);
   }).catch(()=>{if(s.serial===serial)loading.textContent='Karakter yüklenemedi'});};if(p.cityLook.preview===null&&p.online)setTimeout(draw,1000);else draw();
  });
 }
 function message(value){if(root&&!root.hidden&&notice)notice.textContent=value||''}
 window.CityArenaLobby={render,deactivate,message};
})();
