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
export function bindBoardConnection(socket,{receive,lost,onConnect=()=>{}}){
 let generation=0,ready=false,closed=false;
 function accept(s){
  if(closed||!socket.connected)return false;
  if(!receive(s))return false;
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
  generation++;ready=false;lost(stopped);
 }
 socket.on('connect',()=>{if(closed)return;onConnect();request(++generation);});
 socket.on('board:state',accept);
 socket.on('disconnect',reason=>disconnect(reason==='io server disconnect'||!socket.active));
 socket.on('connect_error',()=>disconnect(!socket.active));
 return ()=>{closed=true;generation++;};
}

// Keep hall input gates synchronized with the transport, including while the
// reconnect dialog overlays a still-visible minigame. No game is restarted.
export function updateHallConnection(state,halls){
 for(const hall of halls)hall?.update(state);
}
