import {draw,load,unload,screen,resize} from './scene.mjs'
import {audio,mute,score,fx} from './audio.mjs'
const {levels,worlds,start,tick,type,hints}=Temple
const $=id=>document.getElementById(id),show=id=>['intro','game','map'].forEach(n=>$(n).hidden=n!==id)
let socket,r,s,local=false,ready=false,seat=0,off=false,low=false,paused=false,loading=false,last=0,acc=0,timeout,sendAt=0
const keys=[0,0],tags=document.querySelectorAll('i'),sides=['Ateş','Su']
function notice(t){document.querySelector('output').textContent=t;clearTimeout(timeout);timeout=setTimeout(()=>document.querySelector('output').textContent='',3600)}
function dialog(label,text,detail='',action='',fn=null){
 $('overlay').hidden=false;$('label').textContent=label;$('text').textContent=text;$('detail').textContent=detail
 $('action').hidden=!action;$('action').textContent=action;$('action').onclick=fn
}
function ctrl(...a){socket?.emit('control',...a)}
function leave(){ctrl('leave');location.replace(location.pathname)}
$('exit').onclick=$('leave').onclick=leave
$('quality').onclick=()=>{low=!low;resize(low?.78:1.5);$('quality').textContent=low?'Grafik • Hafif':'Grafik • Yüksek'}
$('sound').onclick=()=>{off=!off;mute(off);$('sound').textContent=off?'Ses kapalı':'Ses açık'}
function allowed(n){return n===0||r.records.some(x=>x.stage===n-1)}
function select(n,m=r.mode){
 if(!levels[n]||!allowed(n))return
 if(local){r.level=n;r.mode=m;map()}else ctrl('select',n,m)
}
function map(){
 show('map');$('overlay').hidden=true
 const l=levels[r.level],host=local||r.players[0].seat===seat
 $('invite').hidden=local
 $('title').textContent=r.players.map(x=>x.name+' • '+sides[x.seat]+(x.ready?' ✓':'')).join('　')
 $('worlds').replaceChildren(...worlds.map((w,i)=>{
 const b=document.createElement('button');b.textContent=(allowed(5*i)?'':'🔒 ')+w
 b.disabled=!host||!allowed(5*i);b.onclick=()=>select(i*5);if(i===l.world)b.className='selected';return b
 }))
 $('route').replaceChildren(...Array.from({length:5},(_,j)=>{
 const i=l.world*5+j,x=r.records.find(y=>y.stage===i),b=document.createElement('span')
 b.textContent=!allowed(i)?'🔒':x?'★'.repeat(x.stars)+(x.secrets?' ✦':''):j+1
 if(i===r.level)b.className='selected';if(host)b.onclick=()=>select(i);return b
 }))
 const record=r.records.find(y=>y.stage===r.level),team=r.team?.find(y=>y.stage===r.level)
 $('level').textContent=(r.level+1)+' • '+l.name+(record?'　'+(record.ticks/60).toFixed(1)+' sn':'')+(team?'　İkili '+(team.ticks/60).toFixed(1)+' sn':'')
 $('prev').disabled=!host||!r.level;$('next').disabled=!host||!allowed(r.level+1)||r.level===29
 $('mode').disabled=!host;$('mode').selectedIndex=r.mode
 $('ready').textContent=local?'Başla':r.players.find(x=>x.seat===seat).ready?'Hazır ✓':'Hazırım'
}
$('prev').onclick=()=>select(r.level-1);$('next').onclick=()=>select(r.level+1)
$('mode').onchange=e=>select(r.level,e.target.selectedIndex)
$('swap').onclick=()=>{if(local){r.players.forEach(v=>v.seat=1-v.seat);map()}else ctrl('swap')}
$('invite').onclick=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'?oda='+r.code);notice('Davet bağlantısı kopyalandı')}catch{notice(r.code)}}
$('code').value=new URLSearchParams(location.search).get('oda')||''
function connect(code){
 audio();seat=+$('side').value
 if(!window.io)return notice('Oda servisine ulaşılamadı.')
 socket?.disconnect();socket=io('/element')
 socket.on('connect',()=>socket.emit('join',code,$('char').value,seat))
 socket.on('connect_error',e=>notice(e.message))
 socket.on('closed',()=>{socket.disconnect();location.replace(location.pathname)})
 socket.on('disconnect',()=>{if(s)dialog('BAĞLANTI','Yeniden bağlanılıyor…')})
 socket.on('notice',t=>{notice(t);if(s?.won)dialog('KAYIT',t,'','Tekrar kaydet',()=>ctrl('save'))})
 socket.on('lobby',v=>{
 r=v;seat=v.seat
 if(!v.running){reset();map();return}
 if(!s&&!loading){begin();return}
 if(loading)return
 if(s?.won){finish();return}
 const me=v.players.find(x=>x.seat===seat)
 if(!me.loaded){ctrl('loaded');return}
 if(v.paused||v.players.some(x=>!x.loaded||!x.online))dialog('MOLA',v.paused?'Oyun duraklatıldı':'Arkadaşın bekleniyor…','',paused?'Devam et':'',pause)
 else $('overlay').hidden=true
 })
 socket.on('state',v=>{if(!ready)return;const old=s;s=v;events(old);if(v.won)finish()})
}
$('join').onclick=()=>{const code=$('code').value.trim();if(code)connect(code)}
$('create').onclick=()=>connect('')
$('local').onclick=()=>{
 audio();local=true;socket?.disconnect();socket=null
 const ch=$('char').value
 seat=+$('side').value
 r={players:[{name:'A D W E',seat,ch},{name:'← → ↑ Enter',seat:1-seat,ch:ch==='gece'?'golge':'gece'}],level:0,mode:0,records:JSON.parse(localStorage.getItem('temple-v1')||'[]')}
 map()
}
$('ready').onclick=()=>local?begin():ctrl('ready')
function reset(){if(s)unload();ready=paused=loading=false;s=null;keys.fill(0)}
async function begin(){
 if(loading)return
 loading=true;show('game');dialog(worlds[levels[r.level].world],levels[r.level].name,'Gece ve Gölge hazırlanıyor…')
 try{
 await load(r.players,local)
 s=start(r.level,r.mode);ready=true;loading=false;acc=0
 if(local)$('overlay').hidden=true;else{dialog('MACERA','Arkadaşın bekleniyor…');ctrl('loaded')}
 }catch(e){console.error(e);dialog('YÜKLEME','Karakter yüklenemedi',e.message,'Tekrar dene',()=>location.reload())}
}
function finish(){
 if(local){
 const a=r.records.find(x=>x.stage===s.id)
 r.records=r.records.filter(x=>x!==a)
 r.records.push({stage:s.id,ticks:Math.min(a?.ticks||Infinity,s.t),secrets:(a?.secrets||0)|s.secrets,stars:Math.max(a?.stars||0,s.stars)})
 localStorage.setItem('temple-v1',JSON.stringify(r.records))
 }
 const saved=local||r.records.some(x=>x.stage===s.id)
 dialog(s.id===29?'TAPINAK UYANDI':levels[s.id].name,'★'.repeat(s.stars)+'☆'.repeat(3-s.stars),(s.t/60).toFixed(1)+' sn • '+s.rescues+' kurtarma • '+s.deaths+' düşüş',saved?'Haritaya dön':'Kaydediliyor…',()=>{if(local){const n=s.id;reset();select(Math.min(n+1,29))}else ctrl('back')})
}
function pause(){
 if(!ready||s.won)return
 paused=!paused;keys.fill(0)
 if(!local)ctrl('pause',+paused)
 if(paused)dialog('MOLA',levels[s.id].name,local?'A D W E　•　← → ↑ Enter':'A D • Yürü　W • Zıpla　E • Güç','Devam et',pause)
 else if(local)$('overlay').hidden=true
}
$('pause').onclick=pause
function change(i,b,on){if(!ready)return;keys[i]=on?keys[i]|b:keys[i]&~b;if(!local)ctrl('input',keys[seat])}
const layout={KeyA:1,KeyD:2,KeyW:4,KeyE:8,Space:4,ArrowLeft:1,ArrowRight:2,ArrowUp:4,Enter:8}
for(const name of ['keydown','keyup'])addEventListener(name,e=>{
 if(!ready||e.repeat)return
 if(e.code==='Escape'&&name==='keydown'&&$('overlay').hidden===!paused)pause()
 if(layout[e.code]&&$('overlay').hidden){e.preventDefault();change(local&&(e.code.startsWith('Arrow')||e.code==='Enter')?1-seat:seat,layout[e.code],name==='keydown')}
})
for(const b of document.querySelectorAll('[data-key]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);change(seat,+b.dataset.key,true)}
 b.onlostpointercapture=()=>change(seat,+b.dataset.key,false)
}
addEventListener('blur',()=>{keys.fill(0);ctrl('input',0);if(ready&&!paused&&!s.won&&$('overlay').hidden)pause()})
const messages=['','Buraya','Yardım!','Bekle','👋']
;['ping','help','wait','wave'].forEach((id,i)=>$(id).onclick=()=>{if(local)Object.assign(s.p[seat],{msg:i+1,signal:110});else ctrl('signal',i+1)})
function events(old){
 if(s.won)fx(6)
 else if(s.gems!==old.gems||s.secrets!==old.secrets)fx(1)
 else if(s.p.some((v,i)=>v.down&&!old.p[i].down))fx(2)
 else if(!old.active&&s.active)fx(4)
 else if(s.p.some((v,i)=>v.vy>6&&old.p[i].on>=0))fx(0)
 else if(s.p.some((v,i)=>v.cast&&!old.p[i].cast))fx(s.p[0].cast?3:4)
}
function frame(ms){
 requestAnimationFrame(frame)
 const dt=Math.min(.1,(ms-last)/1000);last=ms
 if(ready&&!s.won&&$('overlay').hidden){
 if(local){
 const old={...s,p:s.p.map(x=>({...x}))}
 acc+=dt
 while(acc>=1/60){tick(s,keys);acc-=1/60}
 events(old);if(s.won)finish()
 }else if(ms>sendAt){ctrl('input',keys[seat]);sendAt=ms+160}
 score(s,levels[s.id])
 }
 draw(s,ms/1000,dt,!$('map').hidden,levels[r?.level||0].world)
 if(!s)return
 const l=levels[s.id],k=type(s)
 $('status').textContent=l.name+'　'+(s.segment+1)+'/'+l.seq.length+'　♦ '+s.gems.toString(2).replaceAll('0','').length+'　'+Math.floor(s.t/60)+'/'+l.goal+' sn'+(s.mode===2?' ♥ '+s.lives:'')
 $('hint').textContent=s.p.some(x=>x.down)?'Kurtarmak için yaklaş ve güç kullan':s.latched?'Birlikte geçide ilerleyin':s.active&&s.active<400&&k!=='plate'?Math.ceil(s.active/60)+' sn':s.active&&!['plate','sail','forge','stream'].includes(k)?'Geçide ilerleyin':hints[k]+(k==='mirror'?' '+s.turn+'/3':'')+(s.id===0?'　•　A D W E　/　← → ↑ Enter':'')
 tags.forEach((tag,i)=>{const v=s.p[i],[x,y]=screen(v.x,v.y+1.93);tag.style.left=x+'px';tag.style.top=y+'px';tag.textContent=v.signal?messages[v.msg]:sides[i]+(!local&&seat===i?' • Sen':'')})
}
requestAnimationFrame(frame)
