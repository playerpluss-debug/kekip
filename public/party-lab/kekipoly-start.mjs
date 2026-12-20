import {games,festival} from './festival-index.mjs?v=studio2';
for(const k of festival){
 const host=document.createElement('section');host.id=k+'-panel';host.hidden=true;host.setAttribute('aria-label',games[k][0]);document.body.append(host)
}
import {practiceGames} from './kekipoly-active-games.mjs?v=studio2';
// A practice URL cannot join or mutate a multiplayer match.
const query=new URLSearchParams(location.search);
if(query.has('practice')&&!query.has('room')&&!query.has('sync')){
 const names=practiceGames;
 const kind=query.get('practice');
 document.body.className='live-arena reflex-active kp-rehearsal';
 const menu=document.createElement('nav');
 const link=(title,href)=>{const a=document.createElement('a');a.textContent=title;a.href=href;menu.append(a)};
 const message=document.createElement('strong');
 const view=document.getElementById('view'),panel=document.getElementById(kind+'-panel');
 document.body.replaceChildren(menu);
 if(!Object.hasOwn(names,kind)){
  menu.className='kp-lessons';menu.style.alignContent='safe center';menu.style.padding='14px 0';menu.append(message);message.textContent=kind?'Bu mini oyun artık aktif değil. 19 oyundan birini seç.':'Antrenman · Botla oyna';
  for(const [k,title] of Object.entries(names))link(title,'?practice='+k);
  link('‹ Lobi','./arena-world-lobby.html');
 }else{
  menu.className='kp-exit';link('‹ Antrenman','?practice');link('Tekrar','?practice='+kind);
  document.body.append(view,panel,message);message.className='kp-boot';message.textContent=names[kind]+' hazırlanıyor…';
  try{const {train}=await import('./kekipoly-practice.mjs?v=studio2');await train(kind,view,panel);message.remove()}
  catch(e){console.error(e);message.textContent=/webgl/i.test(String(e))?'3D salon açılamadı. WebGL desteğini ve donanım hızlandırmasını kontrol et.':'Salon açılamadı. Tekrar dene.'}
 }
}else{
 try{await import('./arena-world-preview.mjs?v=studio2');}
 catch(error){
  console.error(error);
  const status=document.getElementById('status')??document.body.appendChild(document.createElement('div'));
  status.hidden=false;status.setAttribute('role','alert');status.textContent=/webgl/i.test(String(error))?'3D motoru başlatılamadı. Tarayıcının donanım hızlandırmasını ve WebGL desteğini kontrol et.':'Oyun yüklenemedi. Bağlantını kontrol edip tekrar dene.';
  const actions=document.createElement('div');actions.style.cssText='display:flex;justify-content:center;gap:12px;margin-top:12px';
  const reload=document.createElement('button');reload.textContent='Tekrar dene';reload.onclick=()=>location.reload();
  const lobby=document.createElement('a');lobby.textContent='Lobiye dön';lobby.href='./arena-world-lobby.html';
  actions.append(reload,lobby);status.append(actions);
 }
}
