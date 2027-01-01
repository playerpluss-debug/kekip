import {actionLabel} from './kp-controls.mjs';
import {games,festival,current,actions} from './festival-index.mjs?v=arc3';
const RULES={
 ...Object.fromEntries(festival.map((k,i)=>[k,[games[k][0],games[k][2],['🚛','💣','🛒','⚒','🐓','🚦','🧲','🛟','🚀','💰','🎮','🐲'][i]]])),
 reflex:['Refleks','Gong yeşile dönünce vur. Erken vuruş ceza getirir.','⚡'],
 color:['Renk Farkı','Farklı renkteki kareyi bul ve süre dolmadan seç. Doğru cevap ve hız önemlidir.','◈'],
 length:['Hedef Boyu','Uzunluğu aklında tut ve aynı boydaki çubuğu bul.','↔'],
 timing:['Tam Zamanında','Hedef süreyi ezberle. Sayaç kaybolunca doğru anda bas.','◷'],
 luck:['Şans Butonları','Sıran geldiğinde bir butona yaklaş ve seç. Gizli tuzağı seçersen elenirsin.','?'],
 glass:['Cam Geçit','8 sırayı 150 saniyede geç. Kırılan camlar herkese görünür.','◇'],
 balance:['Denge Savaşı','İniş dalganla rakipleri it. Dalga 3 saniyede dolar. Zıplayarak savuştur.','⚖'],
 fishing:['Balıkçı Kapışması','Nişan al ve oltayı fırlat. Balıklar otomatik çekilir. Rakipleri suya düşür, bombadan kaç!','≈'],
 monster:['Dev Canavar','Herkes sırayla dev olur. Devken rakipleri yakala, kaçarken kristalleri topla ve kırmızı alanlardan çık.','◆'],
 ice:['Buz Pistinde İtişme','Yakında it, uzakta kartopu at. Karşılıklı aynı anda iterseniz ikiniz de sekersiniz.','❄']
};
const el=(tag,cls,text)=>{const o=document.createElement(tag);if(cls)o.className=cls;if(text!==undefined)o.textContent=text;return o;};
export function mountBoardSocial({send,ready}){
 const chat=el('section','kp-chat'),toggle=el('button','kp-chat-toggle','Sohbet'),panel=el('div','kp-chat-panel'),log=el('div','kp-chat-log'),form=el('form','kp-chat-form'),input=el('input'),submit=el('button',null,'Gönder'),error=el('div','kp-chat-error');
 chat.hidden=true;panel.hidden=true;toggle.type='button';input.maxLength=160;input.placeholder='Odaya mesaj yaz…';input.setAttribute('aria-label','Sohbet mesajı');submit.type='submit';log.setAttribute('role','log');form.append(input,submit);const reacts=el('div','race-emotes');
 for(const symbol of ['👋','👏','🎉','💃']){
  const b=el('button',null,symbol);b.type='button';b.onclick=()=>{if(!connected||b.disabled)return;b.disabled=true;send(symbol,r=>{b.disabled=false;error.textContent=r?.ok?'':r?.error||'Biraz bekle'})};reacts.append(b)
 }
 panel.append(log,reacts,form,error);chat.append(toggle,panel);document.body.append(chat);
 let unread=0,last=null,connected=false,waiting=false,renderKey='',introState=null,readyTicket=0,roundKey=null,desiredReady=null,readyUntil=0,errorUntil=0;
 toggle.setAttribute('aria-expanded','false');toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden){unread=0;toggle.textContent='Sohbet';input.focus();}};
 input.addEventListener('keydown',e=>e.stopPropagation());form.onsubmit=e=>{e.preventDefault();const text=input.value.trim();if(!text||!connected||submit.disabled)return;submit.disabled=true;send(text,result=>{submit.disabled=false;if(result?.ok){if(input.value.trim()===text)input.value='';error.textContent='';}else error.textContent=result?.error||'Mesaj gönderilemedi.';});};
 const cover=el('section','kp-intro'),card=el('div','kp-intro-card'),icon=el('div','kp-intro-icon'),eyebrow=el('div','kp-intro-eyebrow'),title=el('h2'),description=el('p'),roster=el('div','kp-intro-roster'),info=el('div','kp-intro-info'),button=el('button','kp-ready','Hazırım');button.type='button';cover.hidden=true;cover.setAttribute('role','dialog');cover.setAttribute('aria-modal','true');cover.setAttribute('aria-label','Mini oyun hazırlığı');const headline=el('div','kp-intro-headline');headline.append(eyebrow,title,description);const visual=el('div','kp-intro-visual');visual.append(icon);const prize=el('strong','kp-prize');card.append(visual,headline,prize,roster,info,button);cover.append(card);document.body.append(cover);
 button.onclick=()=>{if(!connected||!introState||waiting||introState.launchAt!==null)return;
  waiting=true;desiredReady=!introState.ready.includes(introState.you);readyUntil=performance.now()+7000;errorUntil=0;
  const ticket=++readyTicket;button.disabled=true;ready(introState.round,desiredReady,r=>{if(ticket!==readyTicket||!introState||!connected)return;
   if(!r?.ok){waiting=false;desiredReady=null;errorUntil=performance.now()+3000;countdown();}});
 };
 function countdown(){if(!introState)return;const perf=performance.now(),now=introState.serverTime+perf-introState.received;
  if(waiting&&perf>=readyUntil){waiting=false;desiredReady=null;readyTicket++;errorUntil=perf+3000;}
  button.disabled=waiting||introState.launchAt!==null;
  if(introState.launchAt!==null)info.textContent='Başlıyor · '+Math.max(0,Math.ceil((introState.launchAt-now)/1000));
  else if(errorUntil>perf)info.textContent='Hazırlık durumu gönderilemedi. Tekrar dene.';
  else if(waiting)info.textContent='Hazırlık durumu güncelleniyor…';
  else if(now>=introState.expiresAt)info.textContent=introState.autoStartAtDeadline?'Hazırlık süresi doldu. Oyun başlıyor…':'Başlamak için en az bir oyuncu hazır olmalı.';
  else if(introState.offline&&now<introState.offlineGraceUntil)info.textContent='Çevrimdışı oyuncular bekleniyor · '+Math.max(0,Math.ceil((introState.offlineGraceUntil-now)/1000))+' sn';
  else info.textContent='Herkes hazır olunca başlar · '+Math.ceil((introState.expiresAt-now)/1000)+(introState.autoStartAtDeadline?' sn sonra otomatik başlar.':' sn sonra tek onay yeterli.');
 }
 const timer=setInterval(countdown,200);
 return {update(s){
  if(s.chatEvent){const event=s.chatEvent;if(event===last)return;last=event;const row=el('div','kp-chat-message'),name=el('b',null,event.name+' '),message=el('span',null,event.text);row.append(name,message);log.append(row);while(log.children.length>50)log.firstChild.remove();log.scrollTop=log.scrollHeight;if(panel.hidden){unread++;toggle.textContent='Sohbet ('+Math.min(unread,99)+')';}return;}
  connected=!!s.connected;const inHall=!!(s.reflex||s.color||s.length||s.timing||s.luck||s.glass||s.balance||s.ice||s.fishing||s.monster||current(s));chat.classList.toggle('kp-chat-hall',inHall);chat.hidden=!connected||!!s.intro;if(chat.hidden){panel.hidden=true;toggle.setAttribute('aria-expanded','false');input.blur();}
  cover.hidden=!connected||!s.intro;if(cover.hidden){introState=null;renderKey='';roundKey=null;waiting=false;desiredReady=null;errorUntil=0;visual.querySelector('.hall-preview')?.remove();readyTicket++;return;}
  const v=s.intro,rule=RULES[v.kind]||['Mini oyun','Hazırlan!','★'];cover.dataset.kind=v.kind;cover.dataset.launch=String(v.launchAt!==null);const nextRound=s.matchId+':'+v.round+':'+v.kind;if(nextRound!==roundKey){roundKey=nextRound;waiting=false;desiredReady=null;errorUntil=0;visual.querySelector('.hall-preview')?.remove();readyTicket++;}introState={...v,you:s.you,offline:s.players.some(p=>!p.online),received:performance.now()};if(waiting&&v.ready.includes(s.you)===desiredReady){waiting=false;desiredReady=null;readyTicket++;}
  const key=JSON.stringify([s.matchId,s.you,v.round,v.kind,v.ready,v.launchAt,s.economy?.rewards,s.players.map(p=>[p.slot,p.online,p.name,p.appearance?.character])]);if(key!==renderKey){renderKey=key;icon.textContent=rule[2];const readyCount=s.players.filter(q=>q.online&&v.ready.includes(q.slot)).length;
   eyebrow.textContent='TUR '+v.round+' · '+readyCount+' / '+s.players.length+' HAZIR';
   roster.style.setProperty('--kp-ready',100*readyCount/Math.max(1,s.players.length)+'%');
   title.textContent=rule[0];prize.textContent=s.economy?.rewards?'♛ Birincilik  ·  '+s.economy.rewards[0]+' KA':'';description.textContent=rule[1];const keys=el('strong','kp-control-keys',games[v.kind]?'Oklar · '+actions(v.kind).map((a,i)=>actionLabel(v.kind,i)+' '+a).join(' · '):({
   reflex:'Dokun, E veya Boşluk',color:'Oklar ve Enter · Sol tık · 1–9 veya kareye dokun',length:'1–4 veya seçeneğe dokun',timing:'Boşluk veya ekrandaki düğme',luck:'Oklar / joystick · sütuna yaklaş · E veya Bas',
   fishing:'Oklar · Fareyle nişan al · Sol tık · Mobilde gölete dokun ve OLTA AT',monster:'Oklar · Dev · Sol tık yumruk, Q vur, E kükre, R sıçra, F araç · Kaçış · Boşluk zıpla, Q koş, sağ tık kalkan',
   glass:'Oklar · Shift koş · Boşluk zıpla',balance:'Oklar · Shift koş · Boşluk zıpla',ice:'Oklar · Shift koş · Boşluk zıpla · Sol tık it veya kartopu at'
  })[v.kind]);description.append(keys);roster.replaceChildren();for(const p of s.players){const r=el('div','kp-intro-player'),badge=el('i','kp-intro-seat'),n=el('span',null,p.name||'Oyuncu '+(p.slot+1)),state=el('b',null,!p.online?'Çevrimdışı':v.ready.includes(p.slot)?'✓ Hazır':'Bekliyor');badge.style.setProperty('--portrait','var(--face-'+p.slot+',none)');badge.style.setProperty('--seat-color',['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'][p.slot]);r.classList.toggle('is-ready',v.ready.includes(p.slot)&&p.online);r.classList.toggle('is-self',p.slot===s.you);r.append(badge,n,state);roster.append(r);}button.textContent=v.ready.includes(s.you)?'✓ Hazır · İptal':'Hazırım';button.setAttribute('aria-pressed',String(v.ready.includes(s.you)));}button.disabled=waiting||v.launchAt!==null;if(v.launchAt!==null)button.textContent='Başlıyor…';countdown();
 },dispose(){clearInterval(timer);chat.remove();cover.remove();}};
}
