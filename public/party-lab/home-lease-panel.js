/* One active city rental. Server time and lease token are authoritative. */
(function(root){'use strict';
function remaining(endsAt,serverNow,elapsed=0){return Math.max(0,new Date(endsAt).getTime()-new Date(serverNow).getTime()-Math.max(0,elapsed))}
function format(ms){const sec=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60);return d?d+' gün '+h+' sa':h?h+' sa '+m+' dk':m?m+' dk '+sec%60+' sn':sec+' sn'}
function requestId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
function mount(opts){
 const {button,data,api,stop,flush,onUpdate,onExpired,onLock,onLeave,onVisibility=()=>{}}=opts;
 const id=data.houseId,token=data.leaseId;let end=data.endsAt,base=data.serverNow||new Date(),start=performance.now(),price=null,balance=data.balance,busy=false,pending=null,disposed=false,lockedState=null,request=null,error='',confirmed=false,flushAttempted=false,lastTry=-Infinity;
 const dialog=document.createElement('dialog');dialog.id='homeLeaseDialog';dialog.setAttribute('aria-labelledby','homeLeaseTitle');
 dialog.innerHTML='<div class="lease-head"><div><small>KEKIP CITY · TAPU OFİSİ</small><h2 id="homeLeaseTitle">Kiralama yönetimi</h2></div><button type="button" data-close aria-label="Kapat">×</button></div><div class="lease-countdown"><small>Kalan süre</small><strong data-time></strong><span data-date></span></div><div class="lease-progress"><i></i></div><div class="lease-facts"><div><small>7 gün uzatma</small><strong data-price>—</strong></div><div><small>Bakiyen</small><strong data-balance>—</strong></div></div><p class="lease-info">Kiralama sona erince dekorasyonun arşivde kalır. Aynı evi tekrar kiraladığında geri yüklenir.</p><p data-status role="status"></p><button type="button" data-extend>7 gün uzat</button><button type="button" data-release>Evi bırak</button><div data-confirm hidden><p>Kiralaman hemen sona erecek. KC iadesi yapılmaz. Kaydedilmiş dekorasyonun korunur.</p><div><button type="button" data-back>Vazgeç</button><button type="button" data-final>Evi bırak</button></div></div>';
 document.body.append(dialog);const el=q=>dialog.querySelector(q);
 const left=()=>remaining(end,base,performance.now()-start);
 function lock(v){if(v!==lockedState){lockedState=v;onLock(v)}}
 function render(){if(disposed)return;const ms=left(),t=format(ms);button.textContent='Kira · '+t;button.title='Kalan kiralama süresi: '+t;button.classList.toggle('lease-warning',ms<=86400000);el('[data-time]').textContent=t;el('[data-date]').textContent='Bitiş: '+new Date(end).toLocaleString('tr-TR',{dateStyle:'medium',timeStyle:'short'});el('.lease-progress i').style.width=Math.min(100,ms/604800000*100)+'%';el('[data-price]').textContent=price===null?'Belirlenmedi':price+' KC';el('[data-balance]').textContent=balance+' KC';el('[data-status]').textContent=error||(ms<=3600000?'Kiralama sürenin son saatindesin.':ms<=86400000?'Kiralama sürenin son 24 saati.':'');el('[data-extend]').disabled=busy||!confirmed||price===null||balance<price||ms<=0;el('[data-release]').disabled=busy||!confirmed||ms<=0;el('[data-close]').disabled=busy;el('[data-final]').disabled=busy||!confirmed;el('[data-back]').disabled=busy;lock(ms<=10000);onVisibility(ms>0)}
 async function verify(force=true){
 if(disposed)return null;if(pending)return pending;if(!force&&performance.now()-lastTry<(left()<=0?3000:15000))return null;lastTry=performance.now();
 pending=(async()=>{try{const info=await api('home-lease-list');if(disposed)return null;if(!Array.isArray(info.houses)||!Number.isFinite(Date.parse(info.serverNow)))throw Error('Kiralama durumu doğrulanamadı.');const h=info.houses?.find(x=>x.houseId===id);if(!h?.isMine||h.leaseId!==token){dispose();onExpired('Kiralama süren sona erdi. Dekorasyonun arşivde.');return null}
 end=h.endsAt;base=info.serverNow;start=performance.now();price=info.price;balance=info.balance;confirmed=true;onUpdate({endsAt:end,balance});return info}catch(e){confirmed=false;error=e.message;return null}finally{pending=null;render()}})();return pending}
 async function extend(){
 if(busy||disposed||!confirmed||price===null||balance<price||left()<=0)return;busy=true;error='';if(!request||request.price!==price)request={price,token:requestId()};render();
 try{const result=await api('home-extend',{houseId:id,leaseId:token,expectedPrice:price,requestId:request.token});if(result.endsAt){end=result.endsAt;balance=result.balance;render()}if(pending)await pending;const verified=await verify();if(verified){request=null;globalThis.CityAudioEvent?.('home.lease');error='Kiralama süren 7 gün uzatıldı.'}else error='İşlem doğrulanamadı. Aynı işlem tekrar denenebilir.'}catch(e){error=e.message;await verify()}finally{busy=false;render()}
 }
 async function release(){
 if(busy||disposed||!confirmed||left()<=0)return;busy=true;error='';render();
 try{if(!await flush())throw Error('Dekorasyon kaydedilemedi. Ev bırakılmadı.');await api('home-release',{houseId:id,leaseId:token});globalThis.CityAudioEvent?.('home.lease');dispose();onLeave()}catch(e){error=e.message;await verify()}finally{busy=false;render()}
 }
 button.hidden=false;button.onclick=()=>{if(disposed||dialog.open||document.querySelector('dialog[open]'))return;stop();el('[data-confirm]').hidden=true;dialog.showModal();render();void verify()};
 el('[data-close]').onclick=()=>{if(!busy)dialog.close()};dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});el('[data-extend]').onclick=()=>void extend();el('[data-release]').onclick=()=>{el('[data-confirm]').hidden=false};el('[data-back]').onclick=()=>{el('[data-confirm]').hidden=true};el('[data-final]').onclick=()=>void release();
 const focus=()=>void verify();root.addEventListener('focus',focus);const timer=setInterval(()=>{if(disposed)return;render();if(left()<=10000&&!flushAttempted){flushAttempted=true;void flush()}else if(left()>10000)flushAttempted=false;void verify(false)},1000);
 function dispose(){if(disposed)return;disposed=true;clearInterval(timer);root.removeEventListener('focus',focus);button.hidden=true;dialog.remove()}
 render();void verify();return {dispose,verify,locked:()=>disposed||left()<=10000}
}
const exported={remaining,format,mount};if(typeof module!=='undefined'&&module.exports)module.exports=exported;else root.HomeLeasePanel=exported;
})(globalThis);
