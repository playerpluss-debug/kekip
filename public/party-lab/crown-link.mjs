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
