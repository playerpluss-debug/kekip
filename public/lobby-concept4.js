/* Concept 4 lobby navigation. Adds navigation only; existing room nodes and handlers stay in place. */
(()=>{'use strict';
const page=document.body.dataset.kpLayout;
const games=[['party','Parti','/party.html','/images/futbol-kariyer.webp','♛'],['battleship','Amiral Battı','/#homeGameLibrary','/images/amiral-batti.webp','⚓'],['football','KEKIP Futbol','/football.html','/images/futbol-kariyer.webp','⚽'],['late-answer','Gecikmeli Cevap','/late-answer.html','/images/gecikmeli-cevap-lobi.webp','?'],['arena','KEKIP Arena','/arena.html',null,'✦']];
function sidebar(root,selected){
 if(!root||root.querySelector(':scope > .kp4-side'))return;
 const aside=document.createElement('aside');aside.className='kp4-side';aside.setAttribute('aria-label','Oyun lobileri');
 const h=document.createElement('h2');h.textContent='Oyunlar';aside.append(h);
 for(const [id,name,url,art,icon] of games){
  const link=document.createElement('a');link.href=url;link.className='kp4-game';if(id===selected)link.setAttribute('aria-current','page');
  const visual=document.createElement('span');visual.className='kp4-game-art';if(art)visual.style.backgroundImage='linear-gradient(145deg,#24143622,#25133755),url("'+art+'")';visual.textContent=icon;visual.setAttribute('aria-hidden','true');
  const text=document.createElement('strong');text.textContent=name;link.append(visual,text);aside.append(link);
  if(id==='battleship'&&selected==='battleship')link.addEventListener('click',e=>e.preventDefault());
  if(id===selected)link.addEventListener('click',e=>e.preventDefault());
 }
 const rooms=document.createElement('a');rooms.className='kp4-open';rooms.href='/#kpOpenRooms';rooms.textContent='Açık odalar ↗';aside.append(rooms);
 root.prepend(aside);root.classList.add('kp4-layout');
}
if(page==='home')sidebar(document.getElementById('lobbyControls'),'battleship');
if(page==='party')sidebar(document.getElementById('kpPartyShell'),'party');
if(page==='football')sidebar(document.getElementById('onlinePanel'),'football');
if(page==='late-answer')sidebar(document.getElementById('lateAnswer'),'late-answer');
if(page==='arena')sidebar(document.getElementById('arena'),'arena');
})();
