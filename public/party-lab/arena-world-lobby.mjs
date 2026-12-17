import {score} from './kekipoly-score.mjs?v=aurora2';
const lobbyAudio=score(document.querySelector('.lobby-top'));
lobbyAudio.theme(0,3);
window.addEventListener('pagehide',()=>lobbyAudio.dispose(),{once:true});
const $=id=>document.getElementById(id),socket=window.io('/arena-world-lobby',{forceNew:true});
const messages={ACCOUNT_REQUIRED:'Önce KEKIP hesabına giriş yap.',ARENA_UNAVAILABLE:'Kekipoly bağlantısı kurulamadı.',STALE_CONNECTION:'Bağlantı değişti. Sayfayı yenile.',TRY_AGAIN:'Biraz sonra tekrar dene.',ALREADY_IN_ROOM:'Önce mevcut odandan ayrıl.',INVALID_ROUNDS:'Maç uzunluğu geçersiz.',INVALID_CODE:'Davet kodunu kontrol et.',ROOM_UNAVAILABLE:'Oda bulunamadı veya maç başladı.',ROOM_FULL:'Oda dolu.',ROOM_LIMIT:'Sunucu oda kapasitesine ulaştı.',HOST_ONLY:'Yalnızca oda sahibi başlatabilir.',NOT_READY:'En az iki oyuncu ve herkes hazır olmalı.',MATCH_RUNNING:'Maç devam ediyor.',START_FAILED:'Maç başlatılamadı.',NO_ROOM:'Aktif odan yok.'};
function normalizeInvite(raw){let code=String(raw??'').trim();if(/^https?:\/\//i.test(code)){const m=code.match(/[?&]room=([A-Fa-f0-9]{16})(?=[&#]|$)/);code=m?.[1]??'';}code=code.replace(/[\s-]/g,'').toUpperCase();return /^[A-F0-9]{16}$/.test(code)?code:null;}
let room=null,busy=false,connected=false,session=0,request=0,invite=normalizeInvite(new URLSearchParams(location.search).get('room'))||'';
if(/^[A-F0-9]{16}$/.test(invite))$('code').value=invite;
let portraitTask=null,portraitManager=null,closed=false;function getPortrait(p,canvas){portraitTask??=import('./arena-world-lobby-portraits.mjs?v=aurora2').then(m=>{if(closed)throw Error('Kapalı');return portraitManager=m.createLobbyPortraits();});return portraitTask.then(m=>m.get(p,canvas));}const embedded=window.parent!==window;const seats=new Map();let seatRoom=null;if(embedded){document.body.classList.add('embedded-lobby');$('city-back').onclick=e=>{e.preventDefault();window.parent.postMessage({type:'kekipoly-close'},location.origin);};}
const status=t=>$('status').textContent=t;
const modeInfo={5:'5 tur · 60 KA başlangıç · 60 KA / taç',10:'10 tur · 50 KA başlangıç · 65 KA / taç',15:'15 tur · 50 KA başlangıç · 80 KA / taç'};
$('rounds').onchange=()=>{$('mode-info').textContent=modeInfo[$('rounds').value]};
$('talk').onsubmit=e=>{
 e.preventDefault();const field=$('talk').querySelector('input'),text=field.value.trim();if(!text||!connected||!room)return;
 socket.timeout(5000).emit('arena:chat',{text},(err,r)=>{if(err||!r?.ok)status('Mesaj iletilemedi. Biraz bekle.');else if(field.value.trim()===text)field.value=''})
};
socket.on('arena:chat',m=>{
 if(!room||m.code!==room.code)return;lobbyAudio.play('note');
 const log=$('talk-log'),row=document.createElement('p');row.textContent=m.name+' · '+m.text;log.append(row);
 while(log.children.length>40)log.firstChild.remove();log.scrollTop=log.scrollHeight;
 const details=log.closest('details');if(details&&!details.open)details.querySelector('summary').textContent='Oda sohbeti • Yeni mesaj';
});
$('talk-log').closest('details').ontoggle=e=>{if(e.target.open)e.target.querySelector('summary').textContent='Oda sohbeti'};
function render(r){
 if(room?.code!==r?.code)$('talk-log').replaceChildren();room=r;
 $('entry').hidden=!connected||!!r;$('room').hidden=!r;
 document.body.classList.toggle('room-open',!!r);document.body.classList.toggle('lobby-offline',!connected);
 for(const id of ['create','join','rounds','code'])$(id).disabled=busy||!connected;
 if(!r){seats.clear();seatRoom=null;$('players').replaceChildren();return;}
 $('room-code').textContent=r.code;$('room-meta').textContent=r.players.length+'/8 oyuncu · '+r.maxRounds+' tur';
 const list=$('players');
 if(seatRoom!==r.code){seats.clear();list.replaceChildren();seatRoom=r.code;}
 const ready=r.players.filter(p=>p.ready&&p.online).length;
 $('ready-count').textContent=ready+' / '+r.players.length+' hazır';
 $('ready-progress').max=Math.max(2,r.players.length);$('ready-progress').value=ready;
 const pending=r.players.filter(p=>!p.ready||!p.online);
 $('room-hint').textContent=r.phase==='finished'?'Maç tamamlandı':r.phase==='playing'?'Maç başladı':r.players.length<2?'En az 2 oyuncu gerekli':ready===r.players.length?'Başlamaya hazır':pending.length===1?(pending[0].slot===r.you?'Hazır olman bekleniyor':pending[0].name.slice(0,14)+' bekleniyor'):pending.length+' oyuncu bekleniyor';
 for(let i=0;i<8;i++){
  const p=r.players.find(x=>x.slot===i),key=JSON.stringify(p?[p.character,p.appearance??null]:null);
  let entry=seats.get(i);
  if(!entry){
   const seat=document.createElement('div'),name=document.createElement('b'),info=document.createElement('span'),portrait=document.createElement('div'),tag=document.createElement('span');
   portrait.className='seat-portrait';tag.className='seat-state';seat.append(portrait,name,info,tag);list.append(seat);entry={seat,name,info,portrait,tag,key:undefined};seats.set(i,entry);
  }
  const {seat,name,info,portrait,tag}=entry;
  portrait.dataset.seat=i+1;
  seat.style.setProperty('--ribbon',['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#8ce1e3'][i]);
  seat.className='seat'+(!p?' empty':p.ready&&p.online?' ready':'')+(p&&p.slot===r.hostSlot?' host':'')+(p&&p.slot===r.you?' self':'');
  name.textContent=p?p.name+(p.slot===r.you?' (Sen)':''):'Boş koltuk';name.title=name.textContent;
  info.textContent=p?[p.slot===r.hostSlot?'Oda sahibi':null,p.character==='gece'?'Gece':'Gölge'].filter(Boolean).join(' · '):'Arkadaşını davet et';
  tag.textContent=!p?'Boş':!p.online?'Çevrimdışı':p.ready?'Hazır':'Bekliyor';tag.dataset.state=!p?'empty':!p.online?'offline':p.ready?'ready':'waiting';
  if(entry.key===key)continue;entry.key=key;portrait.replaceChildren();
  if(p){
   const image=document.createElement('canvas');image.setAttribute('role','img');image.setAttribute('aria-label',p.character==='gece'?'Gece karakteri':'Gölge karakteri');image.hidden=true;
   const note=document.createElement('span');note.textContent='Karakter hazırlanıyor…';portrait.append(note,image);
   getPortrait(p,image).then(()=>{if(!image.isConnected)return;image.hidden=false;note.hidden=true;}).catch(()=>{if(note.isConnected)note.textContent='Karakter yüklenemedi';});
  }else{const plus=document.createElement('span');plus.className='seat-plus';plus.textContent='+';portrait.append(plus);}
 }
 const note=$('return-note');
 note.hidden=r.phase==='playing'||!r.players.some(p=>!p.online);
 note.textContent=r.phase==='finished'?'Oda sahibi lobiye 90 saniye içinde dönmezse yönetim bir sonraki çevrimiçi oyuncuya geçer.':'Bağlantısı kesilen oyuncuların koltukları 90 saniye korunur. Ardından ilk kontrolde boşaltılır.';
 $('enter-match').textContent=r.phase==='finished'?'Sonuçları gör':'Maça gir';
 const me=r.players.find(p=>p.slot===r.you);$('waiting-controls').hidden=r.phase!=='waiting';$('match-controls').hidden=r.phase==='waiting';$('rematch').hidden=r.phase!=='finished'||r.you!==r.hostSlot;$('leave-finished').hidden=r.phase!=='finished';
 $('copy').disabled=!connected;$('enter-match').disabled=!connected;
 if(me){const locked=busy||!connected;$('character').disabled=locked||!me.online;$('leave').disabled=locked;$('rematch').disabled=locked;$('leave-finished').disabled=locked;$('character').value=me.character;$('ready').textContent=me.ready?'✓ Hazır · İptal':'Hazırım';$('ready').setAttribute('aria-pressed',String(me.ready));$('ready').disabled=locked||!me.online;$('start').disabled=locked||r.hostSlot!==r.you||r.players.length<2||r.players.some(p=>!p.ready||!p.online);}
}
function command(event,body){if(!connected||busy)return;const ticket=++request,connection=session;busy=true;render(room);socket.timeout(8000).emit(event,body,(err,res)=>{if(connection!==session||ticket!==request||!connected)return;busy=false;if(err||!res?.ok){status(err?'İstek zaman aşımına uğradı.':messages[res?.error]||'İşlem tamamlanamadı.');render(room);return}status('');render(res.room);});}
socket.on('connect',()=>{session++;connected=true;status('Bağlandı.');render(null);});socket.on('arena:state',r=>{const previous=room?.phase;render(r);if(previous==='finished'&&r?.phase==='waiting')status('Rövanş için tekrar hazır ol.');else if(r?.phase==='playing')status('Maç hazır. Maça gir!');else if(r?.phase==='finished')status('Maç tamamlandı.');});socket.on('disconnect',()=>{session++;connected=false;busy=false;render(room);status('Bağlantı kesildi. Yeniden bağlanılıyor…');});socket.on('connect_error',e=>status(messages[e.message]||'Kekipoly bağlantısı kurulamadı.'));
function preferred(){const q=new URLSearchParams(location.search).get('character');return q==='golge'?'golge':'gece';}
$('code').addEventListener('paste',event=>{
 const raw=event.clipboardData?.getData('text')?.trim()||'';
 const code=normalizeInvite(raw);
 if(code){event.preventDefault();$('code').value=code}
});
$('code').addEventListener('keydown',event=>{
 if(event.key==='Enter'&&!event.isComposing){event.preventDefault();$('join').click()}
});
$('create').onclick=()=>command('arena:create',{maxRounds:Number($('rounds').value),character:preferred()});$('join').onclick=()=>{const code=normalizeInvite($('code').value);if(!code){status(messages.INVALID_CODE);return;}command('arena:join',{code,character:preferred()});};
$('ready').onclick=()=>{const me=room?.players.find(p=>p.slot===room.you);if(me)command('arena:ready',{ready:!me.ready,character:$('character').value});};$('character').onchange=()=>command('arena:ready',{ready:false,character:$('character').value});
$('rematch').onclick=()=>command('arena:rematch',{});$('start').onclick=()=>command('arena:start',{});$('leave').onclick=$('leave-finished').onclick=()=>command('arena:leave',{});
$('enter-match').onclick=()=>{if(room&&/^[A-F0-9]{16}$/.test(room.code))(embedded?window.top:window).location.href=new URL('./arena-world-preview.html?sync=1&room='+room.code,location.href).href;};
$('copy').onclick=async()=>{if(!room)return;const url=new URL(location.pathname,location.origin);url.searchParams.set('room',room.code);try{await navigator.clipboard.writeText(url.href);status('Davet bağlantısı kopyalandı.');}catch{status('Davet kodunu paylaş: '+room.code);}};

window.addEventListener('pagehide',()=>{closed=true;portraitManager?.dispose();},{once:true});
