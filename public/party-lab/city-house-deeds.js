/* City deeds: projected game-world signs, authoritative rental state and rental dialog. */
(function(root){'use strict';
const homes=typeof module!=='undefined'&&module.exports?require('./city-personal-home'):root.CityPersonalHome;
const IDS=homes.HOUSE_IDS;
const FACINGS={east:[1,0],south:[0,1],west:[-1,0],north:[0,-1]};
function anchor(world,parcel){
 const sign=world.objects?.find(o=>o.kind==='rentalSign'&&o.houseId===parcel?.buildingId);if(sign)return {x:sign.x,y:sign.y};
 const d=parcel?.front?.door,dir=FACINGS[parcel?.front?.facing];if(!d||!dir)return null;
 const [dx,dy]=dir;
 let fallback=null;
 for(const offset of [1.15,-1.15,1.55,-1.55,.85,-.85]){
  for(const outward of [.15,.45,-.4]){
   const x=d.x-dy*offset+dx*outward,y=d.y+dx*offset+dy*outward;
   if(world.free(x,y)){const cls=world.walkClass?.(x,y);if(!cls||cls==='none')return {x,y};if(cls!=='road'&&!fallback)fallback={x,y}}
  }
 }
 return fallback;
}
function validState(data){return !!data&&Array.isArray(data.houses)&&data.houses.length===IDS.length&&new Set(data.houses.map(h=>h.houseId)).size===IDS.length&&data.houses.every(h=>IDS.includes(h.houseId)&&typeof h.available==='boolean'&&typeof h.isMine==='boolean')&&(data.price===null||(Number.isSafeInteger(data.price)&&data.price>0))&&Number.isFinite(data.balance)}
const fresh=(at,now)=>at!==null&&now-at<35000;
function requestId(){return Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}
const api=async(action,body={})=>{const r=await fetch('/api/account/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error||'Kiralama bilgisi alınamadı.');return data};
let options=null,data=null,received=null,lastTry=-Infinity,pending=null,busy=false,dialog=null,selected=null,hit=[],anchors=new WeakMap(),request=null,releaseConfirm=false,notice='',lastStateError='';
function get(id){if(!fresh(received,performance.now()))return null;const h=data?.houses.find(h=>h.houseId===id);if(!h||h.available)return h;const serverTime=Date.parse(data.serverNow)+(performance.now()-received);if(Number.isFinite(serverTime)&&Date.parse(h.endsAt)<=serverTime)return null;return h}
function refresh(force=false){
 if(pending)return pending;if(!force&&performance.now()-lastTry<12000)return Promise.resolve(data);
 lastTry=performance.now();pending=(async()=>{try{const next=await api('home-lease-list');if(!validState(next))throw Error('Kiralama verisi geçersiz.');data=next;received=performance.now();lastStateError='';return data}catch(e){lastStateError=e.message;return null}finally{pending=null;if(dialog?.open&&!busy)render()}})();return pending;
}
function isOpen(){return !!dialog?.open}
function parcelAnchors(world){const cached=anchors.get(world);if(cached&&cached.revision===world.spatialRevision)return cached.list;
 const list=(world.parcels||[]).filter(p=>p.use==='residential'&&IDS.includes(p.buildingId)).map(p=>({id:p.buildingId,point:anchor(world,p),door:p.front?.door}));anchors.set(world,{revision:world.spatialRevision,list});return list}
function round(ctx,x,y,w,h,r){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)}
function deed(g,x,y,s,label='KİRALIK'){
 g.save();g.translate(x,y);g.scale(s,s);
 g.fillStyle='rgba(34,20,43,.27)';g.beginPath();g.ellipse(3,1,21,7,0,0,Math.PI*2);g.fill();
 g.fillStyle='#4d304e';g.beginPath();g.moveTo(-13,-1);g.lineTo(12,-1);g.lineTo(18,-5);g.lineTo(-7,-5);g.closePath();g.fill();
 g.fillStyle='#94708c';g.fillRect(-3,-43,7,41);g.fillStyle='#4b314d';g.fillRect(4,-43,3,41);
 g.fillStyle='#d7b687';g.beginPath();g.moveTo(-24,-51);g.lineTo(-18,-55);g.lineTo(25,-55);g.lineTo(25,-24);g.lineTo(20,-20);g.lineTo(20,-51);g.closePath();g.fill();
 round(g,-24,-51,45,31,4);g.fillStyle='#54366c';g.fill();g.strokeStyle='#e6c795';g.lineWidth=1.7;g.stroke();
 round(g,-20,-47,37,23,2);g.strokeStyle='#a985b8';g.lineWidth=.7;g.stroke();
 g.fillStyle='#f4dfb1';g.beginPath();g.moveTo(-9,-44);g.lineTo(5,-44);g.lineTo(5,-35);g.lineTo(-9,-35);g.closePath();g.fill();g.strokeStyle='#76537f';g.lineWidth=.8;for(const yy of [-41,-38]){g.beginPath();g.moveTo(-6,yy);g.lineTo(2,yy);g.stroke()}
 g.fillStyle='#c77783';g.beginPath();g.arc(4,-36,2.7,0,Math.PI*2);g.fill();g.fillStyle='#fff0ce';g.font='700 8px system-ui';g.textAlign='center';g.textBaseline='middle';g.font='800 7.6px system-ui';g.fillText(label,-1,-29,36);
 g.restore();
}
function ownerLabel(g,x,y,name,s){
 g.save();g.translate(x,y-21*s);g.font='600 '+Math.max(10,11*s)+'px system-ui';g.textAlign='center';g.textBaseline='middle';const value=String(name||'').slice(0,24),w=Math.min(172,Math.max(48,g.measureText(value).width+18));round(g,-w/2,-10,w,20,8);g.fillStyle='#332444e8';g.fill();g.strokeStyle='#ae92cf';g.lineWidth=.8;g.stroke();g.fillStyle='#f4e7ff';g.fillText(value,0,0,w-8);g.restore();
}
function beginFrame(W){
 hit=[];if(!options||W.sceneId!=='city')return;
 if(!dialog?.open&&!pending&&performance.now()-lastTry>=12000)void refresh();
}
function drawSign({g,P,W,zoom,width,height,o}){
 if(W.sceneId!=='city'||o.kind!=='rentalSign')return;
 const h=get(o.houseId),[x,y]=P(o.x,o.y),s=Math.max(.68,Math.min(1.55,zoom));
 if(x<-70||x>width+70||y<-20||y>height+95)return;
 deed(g,x,y,s,h?.available?'KİRALIK':h?'KİRALANDI':'KONUT');
 if(h?.available||h?.isMine)hit.push({id:o.houseId,x0:x-27*s,x1:x+27*s,y0:y-59*s,y1:y+4*s});
 if(!h?.available&&h?.owner)ownerLabel(g,x,y-45*s,h.owner,s);
}
function hitAt(x,y){return hit.slice().reverse().find(h=>x>=h.x0&&x<=h.x1&&y>=h.y0&&y<=h.y1)}
function build(){
 if(dialog)return;dialog=document.createElement('dialog');dialog.id='cityDeedDialog';dialog.setAttribute('aria-labelledby','cityDeedTitle');
 dialog.innerHTML='<div class="deed-top"><span>KEKIP CITY · KİRALIK EVLER</span><button type="button" data-close aria-label="Kapat">×</button></div><div class="deed-hero" aria-hidden="true"><svg viewBox="0 0 180 100"><path d="M12 83 90 48l78 35-78 14Z" fill="#6d557f"/><path d="m43 39 47 23 47-23v38L90 96 43 74Z" fill="#bba1d5"/><path d="m90 62 47-23v38L90 96Z" fill="#987bb7"/><path d="m33 38 57-33 57 33-57 32Z" fill="#5b3d77"/><path d="m33 38 57 32v-8L43 35Z" fill="#462c60"/><path d="m90 70 57-32-7-5-50 29Z" fill="#8561a3"/><path d="m78 89 0-25 17 7v24Z" fill="#493254"/><path d="m54 53 13 6v13l-13-6Zm52 10 14-7v13l-14 7Z" fill="#f4d395"/><path d="m60 56 0 13m53-10v13" stroke="#8e655e" stroke-width="2"/><path d="m14 77 10-5 10 5-10 5Z" fill="#e5bb9b"/><path d="M24 77V54" stroke="#b88964" stroke-width="4"/><rect x="9" y="42" width="31" height="18" rx="3" fill="#704b89" stroke="#e5c497"/><text x="24.5" y="54" font-size="8" fill="#fff2d0" text-anchor="middle">KİRALIK</text></svg></div><div class="deed-info"><div data-tag class="deed-tag"></div><h2 id="cityDeedTitle"></h2><p data-description></p><div class="deed-facts"><div><span>Süre</span><strong>7 gün</strong></div><div><span>Haftalık ücret</span><strong data-price>—</strong></div><div><span>Bakiyen</span><strong data-balance>—</strong></div></div><p class="deed-archive" data-archive></p><p class="deed-notice" data-notice role="status"></p><button type="button" data-rent>7 günlüğüne kirala</button><button type="button" data-release hidden>Kiralamayı iptal et</button><div data-release-confirm hidden class="deed-release-confirm"><p data-release-copy></p><div><button type="button" data-release-no>Vazgeç</button><button type="button" data-release-yes>Onayla</button></div></div></div>';
 document.body.append(dialog);dialog.querySelector('[data-close]').onclick=()=>{if(!busy)dialog.close()};dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});dialog.addEventListener('close',()=>{selected=null;notice='';request=null;releaseConfirm=false});dialog.querySelector('[data-rent]').onclick=()=>void rent();dialog.querySelector('[data-release]').onclick=()=>{releaseConfirm=true;render()};dialog.querySelector('[data-release-no]').onclick=()=>{releaseConfirm=false;render()};dialog.querySelector('[data-release-yes]').onclick=()=>void release();
}
function render(){
 if(!dialog?.open||!selected)return;const h=get(selected),el=q=>dialog.querySelector(q),price=data?.price;
 el('#cityDeedTitle').textContent=h?.name||homes.houseName(selected);
 el('[data-tag]').textContent=h?.available?'KİRALANABİLİR':h?.isMine?'SENİN EVİN':h?'KİRALANMIŞ':'KİRALAMA SORGULANIYOR';
 el('[data-description]').textContent=h?.description||'Bu evin kiralama bilgileri sunucudan doğrulanıyor.';
 el('[data-price]').textContent=Number.isInteger(price)?price+' KC':'Belirlenmedi';el('[data-balance]').textContent=data?data.balance+' KC':'—';
 el('[data-archive]').textContent=h?.archived?'Bu evdeki eski dekorasyonun saklanıyor. Yeniden kiralarsan geri yüklenir.':'Dekorasyonun kiralama sonrasında hesabında saklanır.';
 const btn=el('[data-rent]');btn.textContent=busy?'İşlem yapılıyor…':h?.isMine?'Evime gir':'7 günlüğüne kirala';btn.disabled=busy||!h||(!h.isMine&&(!h.available||!Number.isInteger(price)||data.balance<price||data.houses.some(v=>v.isMine)));
 const refundable=h?.isMine&&Number.isSafeInteger(h.refundKC)&&h.refundKC>=0;el('[data-release]').hidden=!refundable||releaseConfirm;el('[data-release]').disabled=busy;el('[data-release-confirm]').hidden=!refundable||!releaseConfirm;el('[data-release-copy]').textContent=refundable?'Evi hemen bırakacaksın. Ödediğin kiraların yarısı ('+h.refundKC+' KC) hesabına geri yatırılacak. Dekorasyonun arşivde kalacak.':'';el('[data-release-yes]').disabled=busy||!refundable;el('[data-release-no]').disabled=busy;btn.disabled||=releaseConfirm;
 el('[data-close]').disabled=busy;
 el('[data-notice]').textContent=notice||lastStateError||(!h?'Kiralama sorgulanıyor…':h.isMine?'Kiralama aktif.':!h.available?'Bu konut başka bir oyuncuya ait.':data.price===null?'Kiralama ücreti henüz belirlenmedi.':data.houses.some(v=>v.isMine)?'Aynı anda yalnızca bir ev kiralayabilirsin.':data.balance<price?'Yeterli KC yok.':'Ödeme sonrasında 168 saatlik sahiplik başlar.');
}
async function open(id){
 if(!IDS.includes(id)||!options?.canInteract()||busy||isOpen())return;options.stop();build();selected=id;notice='';request=null;dialog.showModal();render();await refresh(true);
}
async function interact(id){
 if(!IDS.includes(id)||!options?.canInteract()||busy||isOpen())return;
 const state=await refresh(true),h=state?.houses.find(v=>v.houseId===id);
 if(h?.isMine&&options.canInteract()){options.enter(id);return}
 if(h&&!h.available){options.notice('Bu konut '+(h.owner||'başka bir oyuncu')+' tarafından kiralandı. Davet ile ziyaret edebilirsin.');return}
 await open(id);
}
async function release(){
 const h=get(selected);if(!h?.isMine||busy||!releaseConfirm||!Number.isSafeInteger(h.refundKC))return;
 busy=true;notice='';render();
 try{const result=await api('home-release',{houseId:h.houseId,leaseId:h.leaseId,expectedRefund:h.refundKC});releaseConfirm=false;notice='Kiralama iptal edildi. '+result.refundKC+' KC hesabına iade edildi.';await refresh(true);options.notice(notice);}
 catch(e){notice=e.message;await refresh(true);}
 finally{busy=false;render()}
}
async function rent(){
 const h=get(selected);if(!h||busy)return;if(h.isMine){const id=selected;dialog.close();options.enter(id);return}
 if(!h.available||!Number.isInteger(data.price)||data.balance<data.price||data.houses.some(v=>v.isMine))return;
 const id=selected,price=data.price;if(!request||request.id!==id||request.price!==price)request={id,price,token:requestId()};
 busy=true;notice='';render();try{await api('home-rent',{houseId:id,expectedPrice:price,requestId:request.token});const next=await refresh(true);if(next?.houses.some(v=>v.houseId===id&&v.isMine)){busy=false;dialog.close();options.enter(id);return}notice='İşlem gönderildi. Sahiplik doğrulanamadı; yeniden kontrol et.';}catch(e){notice=e.message;await refresh(true)}finally{busy=false;render()}
}
function init(opts){
 if(options)return;options=opts;build();opts.canvas.addEventListener('click',e=>{if(!opts.canInteract()||e.defaultPrevented)return;const r=opts.canvas.getBoundingClientRect(),h=hitAt(e.clientX-r.left,e.clientY-r.top);if(h){e.preventDefault();e.stopPropagation();void open(h.id)}});
 root.addEventListener('focus',()=>{if(!busy)void refresh(true)});root.setInterval(()=>{if(dialog?.open&&!busy&&!document.hidden){render();void refresh()}},1000);void refresh(true);
}
const exported={anchor,validState,fresh,init,beginFrame,drawSign,interact,get,isOpen};if(typeof module!=='undefined'&&module.exports)module.exports=exported;else root.CityHouseDeeds=exported;
})(globalThis);
