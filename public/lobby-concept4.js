/* Concept 4 lobby navigation. Adds navigation only; existing room nodes and handlers stay in place. */
(()=>{'use strict';
const page=document.body.dataset.kpLayout;
const games=[['party','Parti','/party.html','/images/futbol-kariyer.webp','♛'],['battleship','Amiral Battı','/?lobby=battleship','/images/amiral-batti.webp','⚓'],['football','KEKIP Futbol','/football.html','/images/futbol-kariyer.webp','⚽'],['late-answer','Gecikmeli Cevap','/late-answer.html','/images/gecikmeli-cevap-lobi.webp','?'],['arena','KEKIP Arena','/arena.html',null,'✦']];
function sidebar(root,selected){
 if(!root||root.querySelector(':scope > .kp4-side'))return;
 const aside=document.createElement('aside');aside.className='kp4-side';aside.setAttribute('aria-label','Oyun lobileri');
 const h=document.createElement('h2');h.textContent='Oyunlar';aside.append(h);
 for(const [id,name,url,art,icon] of games){
  const link=document.createElement('a');link.href=url;link.className='kp4-game';if(id===selected)link.setAttribute('aria-current','page');
  const visual=document.createElement('span');visual.className='kp4-game-art';const glyphs={party:'<circle cx="9" cy="7" r="3"/><circle cx="18" cy="8" r="2.5"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M17 13a5 5 0 0 1 5 5v2"/>',battleship:'<circle cx="12" cy="5" r="2"/><path d="M12 7v13M8 10h8M3 15c0 5 4 7 9 7s9-2 9-7M3 15l3 2M21 15l-3 2"/>',football:'<circle cx="12" cy="12" r="9"/><path d="m12 7 5 4-2 6H9l-2-6 5-4M12 7V3M17 11l4-2M15 17l3 3M9 17l-3 3M7 11 3 9"/>','late-answer':'<path d="M8 8a4 4 0 1 1 6 3.5c-2 1.2-2 2-2 3.5M12 19h.01"/>',arena:'<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/>'};visual.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+glyphs[id]+'</svg>';visual.setAttribute('aria-hidden','true');
  const text=document.createElement('strong');text.textContent=name;link.append(visual,text);aside.append(link);
  if(id==='battleship'&&selected==='battleship')link.addEventListener('click',e=>e.preventDefault());
  if(id===selected)link.addEventListener('click',e=>e.preventDefault());
 }
 const rooms=document.createElement('a');rooms.className='kp4-open';rooms.href='/#kpOpenRooms';rooms.textContent='Açık odalar ↗';aside.append(rooms);
 root.prepend(aside);root.classList.add('kp4-layout');const header=root.querySelector(':scope > .kp-page-header');if(header){const nav=document.createElement('nav');nav.className='kp4-topnav';nav.setAttribute('aria-label','Platform');for(const [href,label] of [['/','Ana Sayfa'],['/party.html','Lobi'],['/shop.html','Mağaza'],['/stats.html','Liderlik']]){const a=document.createElement('a');a.href=href;a.textContent=label;if(label==='Lobi')a.setAttribute('aria-current','page');nav.append(a);}header.append(nav);}
}
if(page==='home')sidebar(document.getElementById('lobbyControls'),'battleship');
if(page==='party')sidebar(document.getElementById('kpPartyShell'),'party');
if(page==='football')sidebar(document.getElementById('onlinePanel'),'football');
if(page==='late-answer')sidebar(document.getElementById('lateAnswer'),'late-answer');
if(page==='arena')sidebar(document.getElementById('arena'),'arena');
})();
