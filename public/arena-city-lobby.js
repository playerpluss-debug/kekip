/* Royal eight-seat lobby, independent of the legacy in-game roster. */
(function(){
 const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
 let root,slots=[],count,code,ready,start,mode,notice,invite,back,settings,state,actions,pickerHome,picker,selectionInfo,countdown,digit,frame=0,clockAnchor=null,embeddedParent=null;
 const button=(cls,txt,fn)=>{const b=el('button',cls,txt);b.type='button';b.onclick=fn;return b};
 function mount(){
  root=el('section','cal-royal');root.hidden=true;root.setAttribute('aria-label','KEKIP City Arena lobisi');
  const header=el('header','cal-header'),title=el('h1','cal-title','KEKIP CITY · Arena'),right=el('div','cal-topright');
  back=button('cal-button cal-back',embeddedParent?'← Oyun Merkezi':'← Şehre Dön',()=>actions?.leave());
  code=button('cal-button cal-code','Oda kodu',()=>actions?.copyCode());
  invite=button('cal-button cal-invite','＋ Davet Et',()=>actions?.invite());right.append(code,invite);header.append(back,title,right);
  const grid=el('div','cal-grid');grid.setAttribute('aria-label','Sekiz oyuncu alanı');
  for(let i=0;i<8;i++){
   const card=el('article','cal-slot');card.dataset.seat=String(i);
   const host=el('span','cal-host','♛ Oda Sahibi'),body=el('div','cal-avatar'),base=el('div','cal-podium'),caption=el('div','cal-caption'),name=el('strong','cal-name'),status=el('span','cal-status');
   const empty=button('cal-empty','＋',()=>actions?.invite());empty.setAttribute('aria-label','Arkadaş davet et');const emptyLabel=el('span','cal-empty-label','Boş yer');empty.append(emptyLabel);
   caption.append(name,status);card.append(host,body,empty,base,caption);grid.append(card);slots.push({card,host,body,empty,caption,name,status,key:null,serial:0});
  }
  const footer=el('footer','cal-footer');mode=button('cal-button cal-mode','Mini oyunlar ▾',()=>{if(!state||state.host!==state.you)return;if(state.phase!=='lobby')return;settings.showModal();});
  count=el('span','cal-count');ready=button('cal-button cal-ready','✓ Hazırım',()=>actions?.ready());start=button('cal-button cal-start','♛ Maçı Başlat',()=>actions?.start());
  notice=el('div','cal-notice');notice.setAttribute('role','status');footer.append(mode,count,ready,start);
  settings=el('dialog','cal-settings');settings.setAttribute('aria-label','Mini oyun seçimi');const top=el('div','cal-settings-top');top.append(el('h2','','Mini oyunlar'),button('cal-button','Kapat',()=>settings.close()));settings.append(top);selectionInfo=el('p','cal-selection-info');settings.append(selectionInfo);const tools=el('div','cal-selection-tools');tools.append(button('cal-button','Tümünü Seç',()=>{if(state?.phase!=='lobby'||actions?.saving)return;const inputs=[...picker.querySelectorAll('input[type=checkbox]')];if(inputs.every(n=>n.checked))return;inputs.forEach(n=>n.checked=true);inputs[0]?.dispatchEvent(new Event('change',{bubbles:true}));}));settings.append(tools);
  countdown=el('div','cal-countdown');countdown.hidden=true;const ring=el('div','cal-count-ring');digit=el('strong','cal-count-digit');ring.append(digit);countdown.append(el('span','cal-count-kicker','KEKIP CITY · ARENA'),el('h2','','Maç başlıyor'),ring,el('p','','Hazır ol!'));root.append(header,grid,footer,notice,settings,countdown);(embeddedParent||document.body).append(root);if(embeddedParent)root.classList.add('cal-embedded');
  const asset=new Image();asset.onload=()=>root.classList.add('cal-art');asset.src='/party-lab/arena-royal-lobby.webp?v=1';
 }
 function stopCountdown(){if(frame)cancelAnimationFrame(frame);frame=0;clockAnchor=null;if(countdown)countdown.hidden=true;}
 function paintCountdown(){frame=0;if(!clockAnchor||!state||state.phase!=='countdown')return;const n=Math.max(1,Math.min(3,Math.ceil((clockAnchor.deadline-clockAnchor.serverAt-(performance.now()-clockAnchor.localAt))/1000)));if(digit.textContent!==String(n)){digit.textContent=String(n);digit.getAnimations?.().forEach(a=>a.cancel());if(!matchMedia('(prefers-reduced-motion: reduce)').matches)digit.animate([{transform:'scale(.72)',opacity:.35},{transform:'scale(1)',opacity:1}],{duration:260,easing:'ease-out'});}frame=requestAnimationFrame(paintCountdown);}
 function deactivate(){
  if(!root)return;stopCountdown();root.hidden=true;if(settings.open)settings.close();
  if(picker&&pickerHome&&picker.parentElement!==pickerHome)pickerHome.prepend(picker);
  if(!embeddedParent){document.documentElement.classList.remove('cal-active');const main=document.getElementById('arena');if(main)main.inert=document.documentElement.classList.contains('cae-active');}state=null;actions=null;
 }
 function render(data,handlers){
  if(!data?.cityLobby||!['lobby','countdown'].includes(data.phase)){deactivate();return}
  if(!root)mount();state=data;actions=handlers;root.hidden=false;if(!embeddedParent){document.getElementById('arena').inert=true;document.documentElement.classList.add('cal-active');}
  picker??=document.getElementById('arenaGamePicker');pickerHome??=picker?.parentElement;if(picker&&picker.parentElement!==settings)settings.append(picker);
  const starting=data.phase==='countdown';if((data.host!==data.you||starting)&&settings.open)settings.close();selectionInfo.textContent=data.settings.games.length+' mini oyun seçili · '+data.settings.rounds+' tur';settings.dataset.saving=String(!!handlers.saving);root.dataset.countdown=String(starting);if(starting){countdown.hidden=false;const now=performance.now();const estimate=clockAnchor?.deadline===data.deadline?clockAnchor.serverAt+now-clockAnchor.localAt:data.serverTime;clockAnchor={deadline:data.deadline,serverAt:Math.max(estimate,data.serverTime),localAt:now};if(!frame)paintCountdown();}else stopCountdown();
  code.textContent='Oda Kodu · '+data.code+'  ▢';count.textContent=data.players.length+' / 8 oyuncu';invite.disabled=!!data.party||starting||data.players.length>=8||!handlers.connected;back.disabled=embeddedParent?starting&&handlers.connected:starting||!handlers.connected;
  mode.textContent='Mini oyunlar · '+data.settings.games.length+' ▾';mode.disabled=data.host!==data.you||starting;
  const own=data.players.find(p=>p.username===data.you),isReady=!!own?.ready;
  ready.textContent=isReady?'Hazır Değilim':'✓ Hazırım';ready.dataset.ready=String(isReady);ready.disabled=starting||!own?.online||!handlers.connected||!!handlers.readyPending;ready.setAttribute('aria-pressed',String(isReady));
  start.hidden=data.host!==data.you;root.dataset.host=String(data.host===data.you);start.disabled=starting||!handlers.connected||handlers.saving||data.players.length<2||data.players.some(p=>!p.ready||!p.online);
  notice.textContent=!handlers.connected?'Bağlantı yeniden kuruluyor…':data.players.length<2?'En az iki oyuncu gerekli.':data.players.some(p=>!p.ready||!p.online)?'Oyuncuların hazır olması bekleniyor.':'Herkes hazır!';
  slots.forEach((s,i)=>{
   const p=data.players.find(p=>p.slot===i);s.card.dataset.occupied=String(!!p);s.card.dataset.ready=String(!!p?.ready&&!!p?.online);s.card.dataset.online=String(!!p?.online);
   s.host.hidden=!p||p.username!==data.host;s.empty.hidden=!!p;s.empty.disabled=starting||!!data.party||!handlers.connected;s.body.hidden=!p;s.caption.hidden=!p;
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
 window.CityArenaLobby={render,deactivate,message,mountIn(parent){if(root&&embeddedParent!==parent)throw Error('Lobby already mounted');embeddedParent=parent;}};
})();
