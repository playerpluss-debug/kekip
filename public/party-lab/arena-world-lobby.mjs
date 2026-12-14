import {score} from './kekipoly-score.mjs?v=race4';
const lobbyAudio=score(document.querySelector('.lobby-top'));
lobbyAudio.theme(0,3);
window.addEventListener('pagehide',()=>lobbyAudio.dispose(),{once:true});
const $=id=>document.getElementById(id),socket=window.io('/arena-world-lobby',{forceNew:true});
const messages={ACCOUNT_REQUIRED:'Önce KEKIP hesabına giriş yap.',ARENA_UNAVAILABLE:'Kekipoly bağlantısı kurulamadı.',STALE_CONNECTION:'Bağlantı değişti. Sayfayı yenile.',TRY_AGAIN:'Biraz sonra tekrar dene.',ALREADY_IN_ROOM:'Önce mevcut odandan ayrıl.',INVALID_ROUNDS:'Maç uzunluğu geçersiz.',INVALID_CODE:'Davet kodunu kontrol et.',ROOM_UNAVAILABLE:'Oda bulunamadı veya maç başladı.',ROOM_FULL:'Oda dolu.',ROOM_LIMIT:'Sunucu oda kapasitesine ulaştı.',HOST_ONLY:'Yalnızca oda sahibi başlatabilir.',NOT_READY:'En az iki oyuncu ve herkes hazır olmalı.',MATCH_RUNNING:'Maç devam ediyor.',START_FAILED:'Maç başlatılamadı.',NO_ROOM:'Aktif odan yok.'};
let room=null,busy=false,connected=false,invite=new URLSearchParams(location.search).get('room')?.toUpperCase()||'';
if(/^[A-F0-9]{16}$/.test(invite))$('code').value=invite;
let portraitTask=null,portraitManager=null,closed=false;function getPortrait(p,canvas){portraitTask??=import('./arena-world-lobby-portraits.mjs?v=3').then(m=>{if(closed)throw Error('Kapalı');return portraitManager=m.createLobbyPortraits();});return portraitTask.then(m=>m.get(p,canvas));}const embedded=window.parent!==window;let seatKey='';if(embedded){document.body.classList.add('embedded-lobby');$('city-back').onclick=e=>{e.preventDefault();window.parent.postMessage({type:'kekipoly-close'},location.origin);};}
const status=t=>$('status').textContent=t;
$('talk').onsubmit=e=>{
 e.preventDefault();const field=$('talk').querySelector('input'),text=field.value.trim();if(!text||!connected)return;
 socket.timeout(5000).emit('arena:chat',{text},(err,r)=>{if(err||!r?.ok)status('Mesaj iletilemedi. Biraz bekle.');else if(field.value.trim()===text)field.value=''})
};
socket.on('arena:chat',m=>{
 if(!room||m.code!==room.code)return;lobbyAudio.play('note');
 const log=$('talk-log'),row=document.createElement('p');row.textContent=m.name+' · '+m.text;log.append(row);
 while(log.children.length>40)log.firstChild.remove();log.scrollTop=log.scrollHeight;
 if(!log.parentElement.open)log.parentElement.querySelector('summary').textContent='Oda sohbeti • Yeni mesaj';
});
$('talk-log').parentElement.ontoggle=e=>{if(e.target.open)e.target.querySelector('summary').textContent='Oda sohbeti'};
function render(r){if(room?.code!==r?.code)$('talk-log').replaceChildren();room=r;$('entry').hidden=!connected||!!r;$('room').hidden=!connected||!r;if(!r){seatKey='';return;}
 $('room-code').textContent=r.code;$('room-meta').textContent=r.players.length+'/8 oyuncu · '+r.maxRounds+' tur';const list=$('players'),key=JSON.stringify([r.players,r.you,r.hostSlot]);if(key!==seatKey){seatKey=key;list.replaceChildren();
 for(let i=0;i<8;i++){const p=r.players.find(x=>x.slot===i),seat=document.createElement('div'),name=document.createElement('b'),info=document.createElement('span');seat.className='seat'+(!p?' empty':p.ready?' ready':'');name.textContent=p?p.name+(p.slot===r.you?' (Sen)':''):'Boş koltuk';info.textContent=p?[(p.slot===r.hostSlot?'Oda sahibi':null),p.character==='gece'?'Gece':'Gölge',!p.online?'Çevrimdışı':p.ready?'Hazır':'Bekliyor'].filter(Boolean).join(' · '):'Arkadaşını davet et';const portrait=document.createElement('div');portrait.className='seat-portrait';if(p){const image=document.createElement('canvas');image.setAttribute('role','img');image.setAttribute('aria-label',p.character==='gece'?'Gece karakteri':'Gölge karakteri');image.hidden=true;const note=document.createElement('span');note.textContent='Karakter hazırlanıyor…';portrait.append(note,image);getPortrait(p,image).then(()=>{if(!image.isConnected)return;image.hidden=false;note.hidden=true;}).catch(()=>{if(note.isConnected)note.textContent='Karakter yüklenemedi';});}else{const plus=document.createElement('span');plus.className='seat-plus';plus.textContent='+';portrait.append(plus);}if(p&&p.slot===r.hostSlot)seat.classList.add('host');seat.append(portrait,name,info);list.append(seat);}}
 const note=$('return-note');
 note.hidden=r.phase==='playing'||!r.players.some(p=>!p.online);
 note.textContent=r.phase==='finished'?'Oda sahibi lobiye 90 saniye içinde dönmezse yönetim bir sonraki çevrimiçi oyuncuya geçer.':'Bağlantısı kesilen oyuncuların koltukları 90 saniye korunur. Ardından ilk kontrolde boşaltılır.';
 $('enter-match').textContent=r.phase==='finished'?'Sonuçları gör':'Maça gir';
 const me=r.players.find(p=>p.slot===r.you);$('waiting-controls').hidden=r.phase!=='waiting';$('match-controls').hidden=r.phase==='waiting';$('rematch').hidden=r.phase!=='finished'||r.you!==r.hostSlot;$('leave-finished').hidden=r.phase!=='finished';
 if(me){$('character').value=me.character;$('ready').textContent=me.ready?'✓ Hazır · İptal':'Hazırım';$('ready').setAttribute('aria-pressed',String(me.ready));$('ready').disabled=busy||!me.online;$('start').disabled=busy||r.hostSlot!==r.you||r.players.length<2||r.players.some(p=>!p.ready||!p.online);}
}
function command(event,body){if(!connected||busy)return;busy=true;render(room);socket.timeout(8000).emit(event,body,(err,res)=>{busy=false;if(err||!res?.ok){status(err?'İstek zaman aşımına uğradı.':messages[res?.error]||'İşlem tamamlanamadı.');render(room);return}status('');render(res.room);});}
socket.on('connect',()=>{connected=true;status('Bağlandı.');render(room);});socket.on('arena:state',r=>{const previous=room?.phase;render(r);if(previous==='finished'&&r?.phase==='waiting')status('Rövanş için tekrar hazır ol.');else if(r?.phase==='playing')status('Maç hazır. Maça gir!');else if(r?.phase==='finished')status('Maç tamamlandı.');});socket.on('disconnect',()=>{connected=false;render(null);status('Bağlantı kesildi. Yeniden bağlanılıyor…');});socket.on('connect_error',e=>status(messages[e.message]||'Kekipoly bağlantısı kurulamadı.'));
function preferred(){const q=new URLSearchParams(location.search).get('character');return q==='golge'?'golge':'gece';}
$('create').onclick=()=>command('arena:create',{maxRounds:Number($('rounds').value),character:preferred()});$('join').onclick=()=>command('arena:join',{code:$('code').value.trim().toUpperCase(),character:preferred()});
$('ready').onclick=()=>{const me=room?.players.find(p=>p.slot===room.you);if(me)command('arena:ready',{ready:!me.ready,character:$('character').value});};$('character').onchange=()=>command('arena:ready',{ready:false,character:$('character').value});
$('rematch').onclick=()=>command('arena:rematch',{});$('start').onclick=()=>command('arena:start',{});$('leave').onclick=$('leave-finished').onclick=()=>command('arena:leave',{});
$('enter-match').onclick=()=>{if(room&&/^[A-F0-9]{16}$/.test(room.code))(embedded?window.top:window).location.href=new URL('./arena-world-preview.html?sync=1&room='+room.code,location.href).href;};
$('copy').onclick=async()=>{if(!room)return;const url=new URL(location.pathname,location.origin);url.searchParams.set('room',room.code);try{await navigator.clipboard.writeText(url.href);status('Davet bağlantısı kopyalandı.');}catch{status('Davet kodunu paylaş: '+room.code);}};

window.addEventListener('pagehide',()=>{closed=true;portraitManager?.dispose();},{once:true});
