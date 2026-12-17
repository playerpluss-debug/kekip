// A server rejection must not trigger an automatic takeover of a second tab.
export function connectionNotice(doc=document){
 const dialog=doc.createElement('dialog');
 dialog.className='race-link';
 dialog.setAttribute('aria-labelledby','race-link-title');
 dialog.innerHTML='<h2 id="race-link-title"></h2><p role="status"></p><nav><a href="./arena-world-lobby.html">Lobiye dön</a><button type="button">Tekrar dene</button></nav>';
 const title=dialog.querySelector('h2'),message=dialog.querySelector('p'),retry=dialog.querySelector('button');
 retry.onclick=()=>doc.location.reload();
 dialog.oncancel=e=>e.preventDefault();
 doc.body.append(dialog);
 let timer,disposed=false;
 function update(s){
  if(disposed)return;
  if(dialog.open&&!s.connected&&!s.linkStopped)return;
  clearTimeout(timer);
  if(s.connected){if(dialog.open)dialog.close();return}
  const stopped=s.linkStopped===true;
  title.textContent=stopped?'Maç bağlantısı kapandı':'Yeniden bağlanılıyor…';
  message.textContent=stopped?'Oturumunu ve maç durumunu lobiden kontrol edebilirsin.':'Bağlantı kurulunca güncel maç durumu otomatik yüklenecek.';
  retry.hidden=!stopped;
  if(!dialog.open)dialog.showModal();
  if(!stopped)timer=setTimeout(()=>{retry.hidden=false},10000);
 }
 return {update,dispose(){disposed=true;clearTimeout(timer);dialog.remove()}};
}

// A transport connection is not yet an authenticated, usable match snapshot.
// Keep commands locked until a valid state arrives. Ignore callbacks from a
// previous transport connection; never reconnect an explicitly rejected socket.
export function bindBoardConnection(socket,{receive,lost,onConnect=()=>{},doc=globalThis.document,win=globalThis.window}){
 let generation=0,ready=false,closed=false,lastSequence=-1,timer=null,pending=false,waiting=false;
 function cancelWatch(){clearTimeout(timer);timer=null}
 function watch(s){
  cancelWatch();waiting=!!s.opening;
  if(!s.opening||!Number.isFinite(s.serverTime))return;
  const {start,deadline,duration}=s.opening;
  const transition=start==null?deadline:start+duration;
  if(!Number.isFinite(transition))return;
  scheduleRefresh(Math.max(1500,transition-s.serverTime+650));
 }
 function scheduleRefresh(delay){
  const g=generation;
  timer=setTimeout(()=>{timer=null;refresh(g)},delay);
 }
 function refresh(g=generation){
  if(g!==generation||closed||!socket.connected||pending||!ready)return;
  pending=true;
  socket.timeout(5000).emit('board:state-request',(err,next)=>{
   if(g!==generation||closed)return;
   pending=false;
   if(!err&&accept(next))return;
   // A newer broadcast may have armed a timer while this request was in flight.
   // If that timer already fired, restore the opening watchdog.
   if(timer===null&&socket.connected&&waiting)scheduleRefresh(3000);
  });
 }
 const wake=()=>{if(doc?.visibilityState!=='hidden')refresh();};
 doc?.addEventListener('visibilitychange',wake);
 win?.addEventListener('online',wake);
 win?.addEventListener('pageshow',wake);
 function accept(s){
  if(closed||!socket.connected)return false;
  const seq=s?.streamSequence;
  if(Number.isSafeInteger(seq)&&seq<=lastSequence)return false;
  if(!receive(s))return false;
  if(Number.isSafeInteger(seq))lastSequence=seq;
  watch(s);
  ready=true;return true;
 }
 function request(g,attempt=0){
  socket.timeout(5000).emit('board:state-request',(err,s)=>{
   if(closed||g!==generation||!socket.connected)return;
   if(!err&&accept(s))return;
   if(ready)return;
   if(attempt===0)request(g,1);
   else lost(true);
  });
 }
 function disconnect(stopped){
  if(closed)return;
  generation++;ready=false;pending=false;cancelWatch();lost(stopped);
 }
 socket.on('connect',()=>{if(closed)return;pending=false;cancelWatch();onConnect();request(++generation);});
 socket.on('board:state',accept);
 socket.on('disconnect',reason=>disconnect(reason==='io server disconnect'||!socket.active));
 socket.on('connect_error',()=>disconnect(!socket.active));
 return ()=>{closed=true;generation++;cancelWatch();doc?.removeEventListener('visibilitychange',wake);win?.removeEventListener('online',wake);win?.removeEventListener('pageshow',wake);};
}

// Keep hall input gates synchronized with the transport, including while the
// reconnect dialog overlays a still-visible minigame. No game is restarted.
export function updateHallConnection(state,halls){
 for(const hall of halls)hall?.update(state);
}

// Construct scene geometry only when its hall is first previewed or entered.
// Only the current or previewed hall owns GPU resources. Preserve a hall
// during a transient disconnect; release it on an authoritative board return.
export function lazyHall(kind,create){
 let hall=null,disposed=false;
 const ensure=()=>disposed?null:(hall??=create());
 return {
  update(state){
   if(disposed)return;
   if(state?.[kind])ensure()?.update(state);
   else if(state?.connected===true&&state.intro?.kind!==kind){
    hall?.dispose();hall=null;
   }else hall?.update(state);
  },
  preview(){return ensure()?.preview();},
  render(renderer,t){return hall?.render(renderer,t)??false;},
  dispose(){if(disposed)return;disposed=true;hall?.dispose();hall=null;}
 };
}
