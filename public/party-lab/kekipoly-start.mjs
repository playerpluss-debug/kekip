// A practice URL cannot join or mutate a multiplayer match.
const query=new URLSearchParams(location.search);
if(query.has('practice')&&!query.has('room')&&!query.has('sync')){
 const names={reflex:'Refleks',color:'Renk Farkı',length:'Hedef Boyu',timing:'Tam Zamanında',luck:'Şans Butonları',glass:'Cam Geçit',balance:'Denge Savaşı',ice:'Buz Pistinde İtişme'};
 const kind=query.get('practice');
 document.body.className='live-arena reflex-active kp-rehearsal';
 const menu=document.createElement('nav');
 const link=(title,href)=>{const a=document.createElement('a');a.textContent=title;a.href=href;menu.append(a)};
 const message=document.createElement('strong');
 const view=document.getElementById('view'),panel=document.getElementById(kind+'-panel');
 document.body.replaceChildren(menu);
 if(!Object.hasOwn(names,kind)){
  menu.className='kp-lessons';menu.append(message);message.textContent='Antrenman · Botla oyna';
  for(const [k,title] of Object.entries(names))link(title,'?practice='+k);
  link('‹ Lobi','./arena-world-lobby.html');
 }else{
  menu.className='kp-exit';link('‹ Antrenman','?practice');link('Tekrar','?practice='+kind);
  document.body.append(view,panel,message);message.className='kp-boot';message.textContent=names[kind]+' hazırlanıyor…';
  try{const {train}=await import('./kekipoly-practice.mjs?v=midnight1');await train(kind,view,panel);message.remove()}
  catch(e){console.error(e);message.textContent='Salon açılamadı. Tekrar dene.'}
 }
}else await import('./arena-world-preview.mjs?v=clearboard1');
