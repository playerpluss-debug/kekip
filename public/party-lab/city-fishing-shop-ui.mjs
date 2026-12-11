import {prepare as prepareShopProps,portrait as selectedMerchantPortrait} from './city-fish-shop-props.mjs?v=16';
import {mountFishPortrait} from './city-fish-portraits.mjs?v=1';
// Fishing shop: server-authoritative prices, ownership, purchases and equipment selection.
import {FISH_CATALOG,FISH_RARITIES} from './avatar30-fish-catalog.mjs?v=1';
import {cityItemIcon} from './city-item-icons.mjs?v=1';
const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
export function shopFishRows(items){return (Array.isArray(items)?items:[]).filter(x=>x.category==='fish'&&x.quantity>0).map(x=>{const m=x.metadata||{},f=FISH_CATALOG.find(f=>f.id===x.itemKey),r=FISH_RARITIES[m.rarity||f?.rarity];return {id:x.id,fishId:f?.id,name:m.name||f?.name||x.itemKey,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:Number.isFinite(m.lengthMm)?fmt(m.lengthMm/10)+' cm':'—',weight:Number.isFinite(m.weightG)?m.weightG<1000?fmt(m.weightG)+' g':fmt(m.weightG/1000)+' kg':'—'};});}
const css=`
#cityFishingShopDialog{width:min(780px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:0;border:1px solid #c0a0e7a0;border-radius:24px;background:radial-gradient(ellipse at 20% 0,#8758ae55,transparent 55%),linear-gradient(150deg,#38264e,#211a37);color:#faf2ff;box-shadow:0 24px 80px #10091dbb;font:500 14px/1.4 system-ui;overflow:auto}
#cityFishingShopDialog::backdrop{background:#140e27b0;backdrop-filter:blur(3px)}
#cityFishingShopDialog *{box-sizing:border-box}
#cityFishingShopDialog button{font:inherit;color:inherit;border:1px solid #c5a3ef50;background:#bda0ef13;border-radius:11px;min-width:0;min-height:36px;padding:8px 12px;cursor:pointer}
#cityFishingShopDialog button:disabled{opacity:.45;cursor:default}
#cityFishingShopDialog button:focus-visible{outline:2px solid #e1c7ff;outline-offset:2px}
.fs-wrap{padding:clamp(14px,3vw,26px)}
.fs-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.fs-kicker{font-size:10px;letter-spacing:.2em;color:#d6b4f8;font-weight:800}
.fs-head h2{font-size:clamp(24px,5vw,33px);margin:5px 0;line-height:1.15;letter-spacing:-.04em}
.fs-muted{font-size:12px;color:#d0bce8}
.fs-hero{display:flex;align-items:center;gap:14px;background:linear-gradient(110deg,#b989ed24,#73c9c319);border:1px solid #c6a6e743;border-radius:16px;margin:16px 0;padding:14px}
.fs-emblem{width:56px;height:56px;flex:none;display:grid;place-items:center;border:1px solid #d3b2f38c;border-radius:17px;background:#3e315b;font-size:30px}
.fs-hero strong{display:block;font-size:17px}
.fs-tabs{display:flex;gap:7px;overflow:auto;margin-bottom:12px}.fs-tabs button{white-space:nowrap}
#cityFishingShopDialog .fs-tabs button[aria-pressed=true]{background:linear-gradient(#9c67cb,#70439d);border-color:#d2a8ff}
.fs-state{padding:16px;border:1px solid #c4a1ed35;border-radius:12px;background:#190f2d66;color:#e4d2fa;text-align:center}
.fs-list{display:grid;gap:7px;max-height:40dvh;overflow:auto}
.fs-row{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px;border:1px solid #bc9de43b;border-radius:12px;background:#1b142f99}
.fs-image{width:56px;height:56px;display:grid;place-items:center;border-radius:11px;background:#9473c51e;font-size:25px}.fs-image img{width:100%;height:100%;object-fit:contain}
.fs-name{font-weight:750;overflow-wrap:anywhere}
.fs-footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px}
.fs-footer div{display:flex;gap:6px}
@media(max-width:460px){.fs-row{grid-template-columns:42px minmax(0,1fr);gap:8px}.fs-row>button{grid-column:2}.fs-image{width:42px;height:42px}.fs-hero{padding:9px;margin:10px 0}.fs-footer{flex-wrap:wrap}}

/* Retail V3 — matching the inventory's warm parchment, gilded frames and violet controls. */
#cityFishingShopDialog{width:min(960px,calc(100vw - 24px));max-height:calc(100dvh - 24px);border:4px double #e9b677;border-radius:17px;background:repeating-linear-gradient(0deg,#673d53 0,#744758 18px,#583345 20px);box-shadow:0 0 0 2px #784832,0 0 0 4px #d8a66d,0 24px 70px #160e25aa;color:#5b3546;font:500 14px/1.45 system-ui;overflow:auto}
#cityFishingShopDialog [hidden]{display:none!important}
#cityFishingShopDialog .fs-wrap{padding:10px;display:grid;gap:8px}
#cityFishingShopDialog .fs-head{position:relative;display:block;text-align:center;padding:18px 54px 16px;border:3px double #f4d39d;border-radius:12px;background:radial-gradient(ellipse at 50% 0,#aa77cf77,transparent 70%),linear-gradient(135deg,#563675,#704187 50%,#4a2b60);color:#fff0d2;box-shadow:0 3px 0 #4a283b;overflow:hidden}
#cityFishingShopDialog .fs-head::before,#cityFishingShopDialog .fs-head::after{content:'❧';position:absolute;top:14px;font:54px Georgia,serif;color:#dca9ef66;pointer-events:none}
#cityFishingShopDialog .fs-head::before{left:15px}#cityFishingShopDialog .fs-head::after{right:58px;transform:scaleX(-1)}
#cityFishingShopDialog .fs-kicker{color:#ebc999;letter-spacing:.18em}
#cityFishingShopDialog .fs-head h2{font:800 clamp(24px,4vw,35px)/1.15 Georgia,serif;text-shadow:0 2px 2px #3b1e4d;letter-spacing:0}
#cityFishingShopDialog .fs-head .fs-muted{color:#eed9f1}
#cityFishingShopDialog button{font:700 13px/1.25 system-ui;color:#69424c;background:linear-gradient(#fff5df,#e9bd90 60%,#e3ae7c);border:2px solid #bf8a59;border-radius:9px;box-shadow:inset 0 0 0 1px #ffefd2,0 2px 0 #8b573c;min-height:36px;padding:7px 12px;cursor:pointer;transition:filter .15s,transform .15s,box-shadow .15s}
#cityFishingShopDialog button:not(:disabled):hover{filter:brightness(1.09);transform:translateY(-1px)}
#cityFishingShopDialog button:not(:disabled):active{transform:translateY(1px)}
#cityFishingShopDialog button:disabled{opacity:.5;cursor:default}
#cityFishingShopDialog button:focus-visible{outline:2px solid #a454d2;outline-offset:2px}
#cityFishingShopDialog .fs-close{position:absolute;inset:9px 9px auto auto;width:41px;height:41px;min-height:41px;padding:0;border:3px double #fbd498;background:linear-gradient(#bc6ce5,#74309a);color:#fff4e1;font:800 30px/1 system-ui;z-index:2;box-shadow:0 3px 0 #4d2a59,inset 0 0 0 1px #e8baff}
#cityFishingShopDialog .fs-hero{margin:0;padding:9px 14px;gap:13px;border:3px double #c69360;border-radius:11px;background:linear-gradient(110deg,#fff0d2,#f7ddba);box-shadow:inset 0 0 0 1px #fff7e8}
#cityFishingShopDialog .fs-emblem{width:76px;height:90px;border:2px solid #c89567;border-radius:10px;background:radial-gradient(ellipse,#b393d3,#65437c);overflow:hidden}
#cityFishingShopDialog .fs-emblem img{width:100%;height:100%;object-fit:contain;padding:4px}
#cityFishingShopDialog .fs-hero strong{font:800 21px Georgia,serif;color:#64374c}
#cityFishingShopDialog .fs-muted{color:#87624f;font-size:12px}
#cityFishingShopDialog .fs-wallet{display:inline-flex;margin-top:8px;padding:5px 10px;border:2px solid #d9aa68;border-radius:20px;background:linear-gradient(#a867bd,#633780);box-shadow:inset 0 0 0 1px #f2cf99,0 2px 0 #926041;color:#fff1d8;font:700 12px/1.35 system-ui}
#cityFishingShopDialog .fs-tabs{margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;overflow:visible}
#cityFishingShopDialog .fs-tabs button{white-space:normal;font:800 15px Georgia,serif;min-height:42px}
#cityFishingShopDialog .fs-tabs button[aria-pressed=true],#cityFishingShopDialog .fs-row>button,#cityFishingShopDialog .fs-gear-controls button:first-child{border-color:#f1c583;background:linear-gradient(#bb6de0,#9a45be 46%,#722c94 51%,#8c36b0);color:#fff6e5;text-shadow:0 1px 2px #4e235f;box-shadow:inset 0 0 0 1px #f5d7ff,0 2px 0 #683764}
#cityFishingShopDialog .fs-tabs button[aria-pressed=true]{box-shadow:inset 0 0 0 1px #f5d7ff,0 2px 0 #683764,0 0 9px #d68cff88}
#cityFishingShopDialog .fs-state{padding:10px;background:#f9e5c6;color:#704b50;border:2px solid #c79970;border-radius:8px}
#cityFishingShopDialog .fs-list{padding:8px;gap:7px;background:linear-gradient(#edc49d,#e2b58d);border:3px double #f0d0a6;border-radius:10px;max-height:49dvh;overflow:auto;scrollbar-color:#a078ad #f3d9b8}
#cityFishingShopDialog .fs-row{padding:9px 12px;grid-template-columns:82px minmax(0,1fr) auto;gap:12px;border:1.5px solid #c1936a;border-radius:9px;background:linear-gradient(#fff1d6,#f7dfbc);box-shadow:inset 0 0 0 1px #fff9e9,0 2px 1px #996b4933}
#cityFishingShopDialog .fs-image{position:relative;width:82px;height:70px;overflow:hidden;border:2px solid #cc9c70;background:radial-gradient(ellipse,#fff3d7,#e8c4a2);box-shadow:inset 0 0 0 1px #fff6dd;border-radius:8px}
#cityFishingShopDialog .fs-image img{position:absolute;inset:4px;width:calc(100% - 8px);height:calc(100% - 8px);object-fit:contain;object-position:center}
#cityFishingShopDialog .fs-image .ki-real-fish{filter:brightness(1.17) saturate(1.08)}
#cityFishingShopDialog .fs-name{font:800 18px Georgia,serif;color:#64394d}
#cityFishingShopDialog .fs-gear-controls{display:grid;gap:5px}
#cityFishingShopDialog .fs-footer{margin:0;padding:7px 9px;border:2px solid #c18b5e;border-radius:9px;background:#f4d8b6}
@media(max-width:560px){#cityFishingShopDialog .fs-wrap{padding:6px;gap:6px}#cityFishingShopDialog .fs-head{padding:13px 40px 12px}#cityFishingShopDialog .fs-close{width:33px;height:33px;min-height:33px;right:5px;top:5px;font-size:24px}#cityFishingShopDialog .fs-head::before,#cityFishingShopDialog .fs-head::after{display:none}#cityFishingShopDialog .fs-emblem{width:56px;height:70px}#cityFishingShopDialog .fs-hero{padding:7px;gap:8px}#cityFishingShopDialog .fs-tabs button{font-size:13px;padding:5px}#cityFishingShopDialog .fs-row{grid-template-columns:57px minmax(0,1fr);gap:8px;padding:7px}#cityFishingShopDialog .fs-image{width:57px;height:56px}#cityFishingShopDialog .fs-name{font-size:16px}#cityFishingShopDialog .fs-row>button,#cityFishingShopDialog .fs-gear-controls{grid-column:2}#cityFishingShopDialog .fs-list{max-height:43dvh;padding:5px}#cityFishingShopDialog .fs-wallet{font-size:11px}}
@media(prefers-reduced-motion:reduce){#cityFishingShopDialog button{transition:none}}
`;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const btn=(label,fn)=>{const b=el('button','',label);b.type='button';if(fn)b.onclick=fn;return b;};
export function createFishingShopUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async (url,options={})=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const d=await r.json();if(!r.ok)throw Error(d.error||'Dükkân yüklenemedi.');return d;}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='cityFishingShopDialog';dialog.setAttribute('aria-label','Balıkçı dükkânı');
 const wrap=el('div','fs-wrap'),head=el('div','fs-head'),title=el('div');title.append(el('div','fs-kicker','KEKIP CITY · KIYI TİCARETİ'),el('h2','','Balıkçı dükkânı'),el('div','fs-muted','Avını değerlendir, yeni maceralara hazırlan.'));const close=btn('×',()=>dialog.close());close.className='fs-close';close.setAttribute('aria-label','Alışverişi kapat');close.title='Alışverişi kapat';head.append(title,close);
 const hero=el('div','fs-hero'),welcome=el('div');welcome.append(el('strong','','Balıkçıya hoş geldin!'),el('div','fs-muted','Balık satışı, olta ve yem bölümleri.'));const portrait=el('div','fs-emblem'),merchant=el('img');merchant.src='./city-art/fish-shop-merchant.svg?v=1';merchant.alt='Balıkçı';portrait.append(merchant);hero.append(portrait,welcome);
 const tabs=el('div','fs-tabs'),state=el('div','fs-state'),list=el('div','fs-list'),footer=el('div','fs-footer'),page=el('span','fs-muted'),nav=el('div'),prev=btn('‹ Önceki',()=>load(Math.max(0,offset-limit))),next=btn('Sonraki ›',()=>load(offset+limit)),refresh=btn('Yenile',()=>load(offset));nav.append(prev,next,refresh);footer.append(page,nav);wrap.append(head,hero,tabs,state,list,footer);dialog.append(wrap);document.body.append(dialog);
 let tab='sell',offset=0,total=0,limit=24,seq=0,loading=false,selling=false,quote=null,confirmId=null,gear=null,gearRequestIds=new Map();
 state.setAttribute('role','status');state.setAttribute('aria-live','polite');const wallet=el('div','fs-wallet');wallet.setAttribute('aria-live','polite');welcome.append(wallet);
 function renderTabs(){tabs.replaceChildren();for(const [id,label] of [['sell','Balık satışı'],['rods','Oltalar'],['bait','Yemler']]){const b=btn(label,()=>{if(tab===id||selling)return;tab=id;confirmId=null;load(0);});b.setAttribute('aria-pressed',String(id===tab));b.disabled=selling;tabs.append(b);}}
 function paginate(){footer.hidden=false;prev.hidden=next.hidden=tab!=='sell';prev.disabled=loading||selling||offset===0;next.disabled=loading||selling||offset+limit>=total;refresh.disabled=loading||selling;page.textContent=tab!=='sell'?'Ekipman ve stok':total?fmt(offset+1)+'–'+fmt(Math.min(offset+limit,total))+' / '+fmt(total):'0 balık';}
 function renderRows(rows){list.replaceChildren();for(const f of rows){const row=el('div','fs-row'),image=el('div','fs-image'),info=el('div'),name=el('div','fs-name',f.name),rare=el('div','fs-muted',f.rarity),sell=btn(confirmId===f.id?'Onayla · '+fmt(f.price)+' KC':fmt(f.price)+' KC · Sat',()=>{if(selling)return;if(confirmId!==f.id){confirmId=f.id;renderRows(rows);return;}sellOne(f);});rare.style.color=f.color;mountFishPortrait(image,f.fishId,getPortrait);info.append(name,rare,el('div','fs-muted',f.length+' · '+f.weight));sell.disabled=selling||!quote?.enabled||f.price>quote.remaining;if(!quote?.enabled)sell.textContent=fmt(f.price)+' KC · Taslak';else if(f.price>quote.remaining)sell.textContent=fmt(f.price)+' KC · Limit dolu';row.append(image,info,sell);list.append(row);}}
 function quoteRows(data){return (data.items||[]).map(f=>{const r=FISH_RARITIES[f.rarity];return {id:f.id,fishId:f.species,name:f.name,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:fmt(f.lengthMm/10)+' cm',weight:f.weightG<1000?fmt(f.weightG)+' g':fmt(f.weightG/1000)+' kg',price:f.price};});}
 function showWallet(q){wallet.textContent='Cüzdan: '+fmt(q.balance)+' KC · Bugünkü satış: '+fmt(q.earnedToday)+' / '+fmt(q.dailyCap)+' KC';}
 async function sellOne(f){
  selling=true;confirmId=null;renderTabs();paginate();renderRows(quoteRows(quote));state.textContent='Satış işleniyor…';
  try{const result=await request('/api/city/fishing/sales',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:f.id,expectedPrice:f.price})});if(!result.ok)throw Error('Satış doğrulanamadı.');showWallet(result);selling=false;if(dialog.open)await load(Math.max(0,offset>=total-1?offset-limit:offset),fmt(result.amount)+' KC cüzdanına eklendi.');}
  catch(e){selling=false;if(dialog.open){state.textContent=e.message||'Satış tamamlanamadı.';renderTabs();renderRows(quoteRows(quote));paginate();}}
 }
 function renderGear(){
  list.replaceChildren();const slot=tab==='rods'?'rod':'bait',category=slot==='rod'?'equipment':'consumable';
  for(const p of gear.products.filter(p=>p.category===category)){
   const row=el('div','fs-row'),image=el('div','fs-image',slot==='rod'?'🎣':'🪱'),info=el('div'),controls=el('div');controls.className='fs-gear-controls';const src=cityItemIcon(p.key);if(src){const img=el('img');img.src=src;img.alt='';image.replaceChildren(img);}
   const owned=p.owned>0,active=owned&&gear.loadout[slot]===p.key;info.append(el('div','fs-name',p.name),el('div','fs-muted',p.description),el('div','fs-muted',(slot==='rod'?'Sahiplik: '+(owned?'Var':'Yok'):'Envanter: '+fmt(p.owned)+' adet')+(active?' · Seçili':'')));
   if(p.price>0&&(slot==='bait'||!owned)){
    const buy=btn(confirmId===p.key?'Onayla · '+fmt(p.price)+' KC':fmt(p.price)+' KC · Satın al',()=>{if(selling)return;if(confirmId!==p.key){confirmId=p.key;renderGear();return;}if(!gearRequestIds.has(p.key))gearRequestIds.set(p.key,crypto.randomUUID());gearAction('buy',{key:p.key,expectedPrice:p.price,requestId:gearRequestIds.get(p.key)},p.key);});
    buy.disabled=selling||!gear.enabled||gear.balance<p.price;if(!gear.enabled)buy.textContent='Satış kapalı · '+fmt(p.price)+' KC';else if(gear.balance<p.price)buy.textContent='Yetersiz KC · '+fmt(p.price);else if(slot==='bait'&&confirmId!==p.key)buy.textContent=fmt(p.price)+' KC · '+fmt(p.quantity)+' adet';controls.append(buy);
   }
   if(owned){const select=btn(active?'Seçili':'Kullan',()=>gearAction('select',{slot,key:p.key}));select.disabled=selling||!gear.enabled||active;controls.append(select);}
   if(active&&slot==='bait'){const remove=btn('Yemsiz devam',()=>gearAction('select',{slot:'bait',key:null}));remove.disabled=selling||!gear.enabled;controls.append(remove);}
   row.append(image,info,controls);list.append(row);
  }
  if(slot==='bait'&&gear.loadout.bait&&!gear.products.some(p=>p.key===gear.loadout.bait&&p.owned>0)){
   const off=btn('Yem seçimini kaldır',()=>gearAction('select',{slot:'bait',key:null}));off.disabled=selling||!gear.enabled;list.append(off);
  }
 }
 async function gearAction(action,body,purchaseKey=null){selling=true;confirmId=null;renderTabs();renderGear();paginate();state.textContent='İşlem yapılıyor…';try{
  const result=await request('/api/city/fishing/equipment/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!result.ok)throw Error('İşlem doğrulanamadı.');
  if(purchaseKey)gearRequestIds.delete(purchaseKey);selling=false;if(dialog.open)await load(0,action==='buy'?'Eşya ortak envanterine eklendi.':'Ekipman seçimi kaydedildi.');
 }catch(e){selling=false;if(dialog.open){state.textContent=e.message||'İşlem tamamlanamadı.';renderTabs();renderGear();paginate();}}}
 async function load(at=0,notice=''){if(selling)return;const id=++seq;offset=at;total=0;loading=false;confirmId=null;renderTabs();list.replaceChildren();state.hidden=false;if(tab!=='sell'){loading=true;state.textContent='Ekipmanlar yükleniyor…';paginate();try{const data=await request('/api/city/fishing/equipment');if(id!==seq||!dialog.open)return;gear=data;wallet.textContent='Cüzdan: '+fmt(data.balance)+' KC';state.textContent=notice||(!data.enabled?'Ekipman satışı henüz etkin değil.':'Seçtiğin olta ve yem sonraki avda kullanılır. Her olta atışında bir yem tüketilir.');renderGear();}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Ekipmanlar yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}return;}loading=true;state.textContent='Balıkların yükleniyor…';paginate();try{const data=await request('/api/city/fishing/sales?limit='+limit+'&offset='+offset);if(id!==seq||!dialog.open)return;quote=data;showWallet(data);const rows=quoteRows(data);total=Number(data.total)||0;state.textContent=notice||(!data.enabled?'Fiyatlar denge önerisidir. Satış henüz etkin değil.':rows.length?'Satmak istediğin balığı seç ve onayla.':'Henüz envanterinde balık yok.');renderRows(rows);}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Dükkân yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}}

 function open(){if(dialog.open||selling||!canOpen())return false;tab='sell';dialog.showModal();onOpen();load();prepareShopProps().then(()=>{const src=selectedMerchantPortrait();if(src)merchant.src=src;});return true;}
 dialog.addEventListener('close',()=>{seq++;onClose();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;}};
}
