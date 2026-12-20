import {prepare as prepareShopProps,portrait as selectedMerchantPortrait} from './city-fish-shop-props.mjs?v=18';
import {mountFishPortrait} from './city-fish-portraits.mjs?v=1';
// Fishing shop: server-authoritative prices, ownership, purchases and equipment selection.
import {FISH_CATALOG,FISH_RARITIES} from './avatar30-fish-catalog.mjs?v=1';
import {cityItemIcon} from './city-item-icons.mjs?v=1';
const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
export function shopFishRows(items){return (Array.isArray(items)?items:[]).filter(x=>x.category==='fish'&&x.quantity>0).map(x=>{const m=x.metadata||{},f=FISH_CATALOG.find(f=>f.id===x.itemKey),r=FISH_RARITIES[m.rarity||f?.rarity];return {id:x.id,fishId:f?.id,name:m.name||f?.name||x.itemKey,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:Number.isFinite(m.lengthMm)?fmt(m.lengthMm/10)+' cm':'—',weight:Number.isFinite(m.weightG)?m.weightG<1000?fmt(m.weightG)+' g':fmt(m.weightG/1000)+' kg':'—'};});}
const css=`
#cityFishingShopDialog{--ink:#f8f5ff;--muted:#b5b0c6;--accent:#c4a0ff;--edge:#ffffff12;width:min(1080px,calc(100vw - 32px));max-height:calc(100dvh - 32px);margin:auto;padding:0;border:1px solid #61516e;border-radius:26px;background:#191622;color:var(--ink);font:500 14px/1.45 system-ui,sans-serif;box-shadow:0 28px 100px #07050cbf;overflow:auto;color-scheme:dark}
#cityFishingShopDialog::backdrop{background:#100c1c99;backdrop-filter:blur(6px)}
#cityFishingShopDialog *{box-sizing:border-box}
#cityFishingShopDialog [hidden]{display:none!important}
#cityFishingShopDialog button{font:650 13px/1.3 system-ui;color:var(--ink);background:transparent;border:1px solid var(--edge);border-radius:10px;min-height:40px;padding:9px 13px;cursor:pointer}
#cityFishingShopDialog button:not(:disabled):hover{background:#ffffff0d}
#cityFishingShopDialog button:disabled{opacity:.4;cursor:default}
#cityFishingShopDialog button:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
#cityFishingShopDialog .fs-wrap{display:grid;grid-template-columns:222px minmax(0,1fr);min-height:540px}
#cityFishingShopDialog .fs-sidebar{display:flex;flex-direction:column;gap:22px;padding:24px 18px;background:linear-gradient(155deg,#342344,#251d32 60%,#221a2e);border-right:1px solid var(--edge)}
#cityFishingShopDialog .fs-brand{color:#d0b7f5;font-size:10px;letter-spacing:.18em;font-weight:800}
#cityFishingShopDialog .fs-hero{display:grid;gap:10px}
#cityFishingShopDialog .fs-emblem{height:126px;display:grid;place-items:center;overflow:hidden;border-radius:16px;background:radial-gradient(ellipse at 50% 55%,#9571b25e,transparent 70%)}
#cityFishingShopDialog .fs-emblem img{width:100%;height:100%;object-fit:contain}
#cityFishingShopDialog .fs-hero strong{display:block;font-size:17px;letter-spacing:-.02em}
#cityFishingShopDialog .fs-muted{font-size:12px;color:var(--muted)}
#cityFishingShopDialog .fs-tabs{display:grid;gap:5px}
#cityFishingShopDialog .fs-tabs button{display:flex;align-items:center;gap:10px;text-align:left;border-color:transparent;color:#c9bfd9;padding:12px;min-height:46px}
#cityFishingShopDialog .fs-tabs button[aria-pressed=true]{background:#b48af324;color:#f9f2ff;border-color:#b48af343}
#cityFishingShopDialog .fs-tab-icon{display:grid;place-items:center;width:22px;height:22px;color:var(--accent);flex:none}
#cityFishingShopDialog .fs-tab-icon svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
#cityFishingShopDialog .fs-wallet{margin-top:auto;padding:16px 0 0;border-top:1px solid var(--edge);display:grid;gap:6px}
#cityFishingShopDialog .fs-wallet-label,#cityFishingShopDialog .fs-wallet-limit{font-size:11px;color:var(--muted)}
#cityFishingShopDialog .fs-wallet-value{font-size:25px;line-height:1.1;font-weight:800;color:#f8eaff;letter-spacing:-.04em;font-variant-numeric:tabular-nums}
#cityFishingShopDialog .fs-progress{height:5px;background:#ffffff15;border-radius:6px;overflow:hidden}
#cityFishingShopDialog .fs-progress i{display:block;height:100%;border-radius:6px;background:#ba92f7}
#cityFishingShopDialog .fs-main{display:grid;grid-template-rows:auto auto minmax(0,1fr) auto;gap:16px;min-width:0;padding:26px}
#cityFishingShopDialog .fs-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
#cityFishingShopDialog .fs-head h2{font:750 clamp(23px,3vw,32px)/1.15 system-ui;margin:4px 0 6px;letter-spacing:-.045em}
#cityFishingShopDialog .fs-kicker{font-size:10px;font-weight:750;letter-spacing:.12em;color:#bfa5ef}
#cityFishingShopDialog .fs-close{width:38px;height:38px;min-height:38px;padding:0;font-size:24px;flex:none}
#cityFishingShopDialog .fs-state{font-size:12px;color:#c5b8d7;min-height:20px}
#cityFishingShopDialog .fs-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-content:start;max-height:min(58dvh,540px);overflow:auto;padding:1px 4px 4px 1px;scrollbar-width:thin;scrollbar-color:#68547d transparent}
#cityFishingShopDialog .fs-row{position:relative;display:flex;flex-direction:column;min-width:0;border:1px solid var(--edge);border-radius:15px;overflow:hidden;background:#24202f}
#cityFishingShopDialog .fs-row[data-confirm=true]{border-color:#c5a0ff;box-shadow:0 0 0 1px #c5a0ff44}
#cityFishingShopDialog .fs-image{position:relative;display:grid;place-items:center;width:100%;aspect-ratio:1.55;overflow:hidden;background:radial-gradient(ellipse at 50% 70%,color-mix(in srgb,var(--rarity,#9b7fc7) 23%,transparent),transparent 75%),#1d1927;font-size:36px}
#cityFishingShopDialog .fs-image img{position:absolute;inset:8%;width:84%;height:84%;object-fit:contain;object-position:center}
#cityFishingShopDialog .fs-image .ki-real-fish{filter:brightness(1.23) saturate(1.08)}
#cityFishingShopDialog .fs-info{padding:11px 12px 7px;flex:1}
#cityFishingShopDialog .fs-name{font-size:15px;font-weight:750;letter-spacing:-.015em;overflow-wrap:anywhere}
#cityFishingShopDialog .fs-rarity{position:absolute;left:9px;top:9px;padding:3px 7px;border-radius:6px;background:#17131edc;font-size:10px;font-weight:750}
#cityFishingShopDialog .fs-meta{margin-top:5px;font-size:11px;color:var(--muted)}
#cityFishingShopDialog .fs-pricebar{display:flex;align-items:center;justify-content:space-between;gap:7px;padding:9px 12px 12px}
#cityFishingShopDialog .fs-price{font-size:17px;font-weight:800;white-space:nowrap;color:#f6eaff;letter-spacing:-.025em}
#cityFishingShopDialog .fs-pricebar button,#cityFishingShopDialog .fs-gear-controls button:first-child{background:#c3a0fb;color:#221334;border-color:transparent;font-weight:750}
#cityFishingShopDialog .fs-pricebar button:not(:disabled):hover,#cityFishingShopDialog .fs-gear-controls button:first-child:not(:disabled):hover{background:#d6bfff}
#cityFishingShopDialog .fs-pricebar button{min-height:34px;padding:7px 10px;font-size:12px}
#cityFishingShopDialog .fs-gear-controls{display:grid;gap:6px;padding:7px 12px 12px}
#cityFishingShopDialog .fs-footer{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-top:11px;border-top:1px solid var(--edge)}
#cityFishingShopDialog .fs-footer>div{display:flex;gap:5px}
@media(max-width:760px){#cityFishingShopDialog .fs-wrap{grid-template-columns:174px minmax(0,1fr)}#cityFishingShopDialog .fs-sidebar{padding:18px 12px}#cityFishingShopDialog .fs-main{padding:18px}#cityFishingShopDialog .fs-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){#cityFishingShopDialog{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);border-radius:16px}#cityFishingShopDialog .fs-wrap{display:flex;flex-direction:column;min-height:0}#cityFishingShopDialog .fs-sidebar{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border-right:0;border-bottom:1px solid var(--edge)}#cityFishingShopDialog .fs-brand{grid-column:1/-1}#cityFishingShopDialog .fs-hero{display:flex;align-items:center;gap:8px}#cityFishingShopDialog .fs-emblem{height:55px;width:45px;flex:none}#cityFishingShopDialog .fs-hero strong{font-size:13px}#cityFishingShopDialog .fs-hero .fs-muted{display:none}#cityFishingShopDialog .fs-wallet{margin:0;padding:0;border:0;gap:3px}#cityFishingShopDialog .fs-wallet-value{font-size:18px}#cityFishingShopDialog .fs-tabs{grid-column:1/-1;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;grid-row:3}#cityFishingShopDialog .fs-tabs button{justify-content:center;gap:5px;padding:6px;font-size:11px;min-height:39px}#cityFishingShopDialog .fs-tab-icon{width:16px;height:16px}#cityFishingShopDialog .fs-tab-icon svg{width:16px;height:16px}#cityFishingShopDialog .fs-main{padding:12px;gap:10px}#cityFishingShopDialog .fs-head h2{font-size:22px}#cityFishingShopDialog .fs-list{max-height:46dvh;gap:7px}#cityFishingShopDialog .fs-info{padding:8px}#cityFishingShopDialog .fs-name{font-size:13px}#cityFishingShopDialog .fs-pricebar{padding:7px;gap:4px}#cityFishingShopDialog .fs-price{font-size:14px}#cityFishingShopDialog .fs-pricebar button{padding:6px;font-size:11px}#cityFishingShopDialog .fs-footer{flex-wrap:wrap}#cityFishingShopDialog .fs-footer button{padding:7px 9px}}
`;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const btn=(label,fn)=>{const b=el('button','',label);b.type='button';if(fn)b.onclick=fn;return b;};
export function createFishingShopUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async (url,options={})=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const d=await r.json();if(!r.ok)throw Error(d.error||'Dükkân yüklenemedi.');return d;}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='cityFishingShopDialog';dialog.setAttribute('aria-label','Balıkçı dükkânı');
 const wrap=el('div','fs-wrap'),head=el('div','fs-head'),title=el('div');title.append(el('div','fs-kicker','KIYI TİCARETİ'),el('h2','fs-section-title','Balık satışı'),el('div','fs-muted fs-section-subtitle','Envanterindeki avları değerlendir.'));const close=btn('×',()=>dialog.close());close.className='fs-close';close.setAttribute('aria-label','Alışverişi kapat');close.title='Alışverişi kapat';head.append(title,close);
 const hero=el('div','fs-hero'),welcome=el('div');welcome.append(el('strong','','Balıkçı'),el('div','fs-muted','Balıklarını sat, ekipmanını yenile.'));const portrait=el('div','fs-emblem'),merchant=el('img');merchant.src='./city-art/fish-shop-merchant.svg?v=1';merchant.alt='Balıkçı';portrait.append(merchant);hero.append(portrait,welcome);
 const tabs=el('div','fs-tabs'),state=el('div','fs-state'),list=el('div','fs-list'),footer=el('div','fs-footer'),page=el('span','fs-muted'),nav=el('div'),prev=btn('‹ Önceki',()=>load(Math.max(0,offset-limit))),next=btn('Sonraki ›',()=>load(offset+limit)),refresh=btn('Yenile',()=>load(offset));nav.append(prev,next,refresh);footer.append(page,nav);const sidebar=el('aside','fs-sidebar'),main=el('section','fs-main');sidebar.append(el('div','fs-brand','KEKIP CITY'),hero,tabs);main.append(head,state,list,footer);wrap.append(sidebar,main);dialog.append(wrap);document.body.append(dialog);
 const saleTab=()=>tab==='sell'||tab==='fillet';
 let tab='sell',offset=0,total=0,limit=24,seq=0,loading=false,selling=false,quote=null,confirmId=null,gear=null,gearRequestIds=new Map();
 state.setAttribute('role','status');state.setAttribute('aria-live','polite');const wallet=el('div','fs-wallet');wallet.setAttribute('aria-live','polite');sidebar.append(wallet);
 function renderTabs(){tabs.replaceChildren();title.querySelector('.fs-section-title').textContent=saleTab()?(tab==='fillet'?'Dilimlenmiş balık':'Balık satışı'):tab==='rods'?'Oltalar':'Yemler';title.querySelector('.fs-section-subtitle').textContent=saleTab()?'Envanterindeki avları değerlendir.':tab==='rods'?'Bir sonraki avın için oltanı seç.':'Avına uygun yemi hazırla.';for(const [id,label] of [['sell','Balık satışı'],['fillet','Balık dilimleri'],['rods','Oltalar'],['bait','Yemler']]){const b=btn(label,()=>{if(tab===id||selling)return;tab=id;confirmId=null;load(0);});const ico=el('span','fs-tab-icon');ico.setAttribute('aria-hidden','true');ico.innerHTML=(id==='sell'||id==='fillet')?'<svg viewBox="0 0 24 24"><path d="M3 12c4-6 11-6 15 0-4 6-11 6-15 0ZM18 12l4-4v8zM7 11h.01"/></svg>':id==='rods'?'<svg viewBox="0 0 24 24"><path d="m4 21 14-18 3 2-4 6v6a3 3 0 0 1-6 0v-2"/></svg>':'<svg viewBox="0 0 24 24"><path d="M5 5c0 8 14 1 14 10a5 5 0 0 1-10 0v-2M5 5V3"/></svg>';b.replaceChildren(ico,el('span','',label));b.setAttribute('aria-pressed',String(id===tab));b.disabled=selling;tabs.append(b);}}
 function paginate(){footer.hidden=false;prev.hidden=next.hidden=!saleTab();prev.disabled=loading||selling||offset===0;next.disabled=loading||selling||offset+limit>=total;refresh.disabled=loading||selling;page.textContent=!saleTab()?'Ekipman ve stok':total?fmt(offset+1)+'–'+fmt(Math.min(offset+limit,total))+' / '+fmt(total):'0 balık';}
 function renderRows(rows){
  const living=document.documentElement?.classList?.contains('living-city');
  if(living&&rows.length&&quote?.enabled){
   const sum=rows.reduce((n,row)=>n+row.price,0);
   if(Number.isSafeInteger(sum))title.querySelector('.fs-section-subtitle').textContent='Bu sayfada '+rows.length+' ürün · '+fmt(sum)+' KC';
  }
  list.replaceChildren();for(const f of rows){const row=el('div','fs-row'),image=el('div','fs-image'),info=el('div','fs-info'),name=el('div','fs-name',f.name),rare=el('div','fs-rarity',f.rarity),sell=btn(confirmId===f.id?'Onayla':'Sat',()=>{if(selling)return;if(confirmId!==f.id){confirmId=f.id;renderRows(rows);
    if(living)list.querySelector('[data-confirm="true"] .lw-cancel')?.focus();
    return;}sellOne(f);});rare.style.color=f.color;row.style.setProperty('--rarity',f.color);row.dataset.confirm=String(confirmId===f.id);mountFishPortrait(image,f.fishId,getPortrait);info.append(name,el('div','fs-meta',f.length+' · '+f.weight));sell.disabled=selling||!quote?.enabled;if(!quote?.enabled)sell.textContent='Taslak';const pricebar=el('div','fs-pricebar');pricebar.append(el('span','fs-price',fmt(f.price)+' KC'),sell);sell.setAttribute('aria-label',(confirmId===f.id?'Satışı onayla: ':'Sat: ')+f.name+' · '+fmt(f.price)+' KC');row.append(image,rare,info,pricebar);
  if(living&&confirmId===f.id){
   const cancel=btn('Vazgeç',()=>{if(selling)return;confirmId=null;renderRows(rows);list.querySelectorAll('.fs-pricebar button')[rows.indexOf(f)]?.focus();});
   cancel.className='lw-cancel';cancel.disabled=selling;row.append(cancel);
  }
  list.append(row);
 }}
 function quoteRows(data){return (data.items||[]).map(f=>{const r=FISH_RARITIES[f.rarity];return {id:f.id,fishId:f.species,name:f.name,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:fmt(f.lengthMm/10)+' cm',weight:f.weightG<1000?fmt(f.weightG)+' g':fmt(f.weightG/1000)+' kg',price:f.price};});}
 function showWallet(q){
  wallet.replaceChildren(el('span','fs-wallet-label','Cüzdan'),el('strong','fs-wallet-value',fmt(q.balance)+' KC'));
  if(Number.isFinite(q.earnedToday))wallet.append(el('span','fs-wallet-limit','Bugünkü satış geliri · '+fmt(q.earnedToday)+' KC'));
 }
 async function sellOne(f){
  selling=true;confirmId=null;renderTabs();paginate();renderRows(quoteRows(quote));state.textContent='Satış işleniyor…';
  try{const result=await request('/api/city/fishing/sales',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:f.id,expectedPrice:f.price})});if(!result.ok)throw Error('Satış doğrulanamadı.');globalThis.CityAudioEvent?.('trade.sale');showWallet(result);selling=false;if(dialog.open)await load(Math.max(0,offset>=total-1?offset-limit:offset),fmt(result.amount)+' KC cüzdanına eklendi.');}
  catch(e){selling=false;if(dialog.open){state.textContent=e.message||'Satış tamamlanamadı.';renderTabs();renderRows(quoteRows(quote));paginate();}}
 }
 function renderGear(){
  list.replaceChildren();const slot=tab==='rods'?'rod':'bait',category=slot==='rod'?'equipment':'consumable';
  for(const p of gear.products.filter(p=>p.category===category)){
   const row=el('div','fs-row'),image=el('div','fs-image',slot==='rod'?'🎣':'🪱'),info=el('div','fs-info'),controls=el('div');controls.className='fs-gear-controls';const src=cityItemIcon(p.key);if(src){const img=el('img');img.src=src;img.alt='';image.replaceChildren(img);}
   row.dataset.confirm=String(confirmId===p.key);const owned=p.owned>0,active=owned&&gear.loadout[slot]===p.key;info.append(el('div','fs-name',p.name),el('div','fs-muted',p.description),el('div','fs-muted',(slot==='rod'?'Sahiplik: '+(owned?'Var':'Yok'):'Envanter: '+fmt(p.owned)+' adet')+(active?' · Seçili':'')));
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
  const result=await request('/api/city/fishing/equipment/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!result.ok)throw Error('İşlem doğrulanamadı.');globalThis.CityAudioEvent?.(action==='buy'?'trade.buy':'inventory.equip');
  if(purchaseKey)gearRequestIds.delete(purchaseKey);selling=false;if(dialog.open)await load(0,action==='buy'?'Eşya ortak envanterine eklendi.':'Ekipman seçimi kaydedildi.');
 }catch(e){selling=false;if(dialog.open){state.textContent=e.message||'İşlem tamamlanamadı.';renderTabs();renderGear();paginate();}}}
 async function load(at=0,notice=''){if(selling)return;const id=++seq;offset=at;total=0;loading=false;confirmId=null;renderTabs();list.replaceChildren();state.hidden=false;if(!saleTab()){loading=true;state.textContent='Ekipmanlar yükleniyor…';paginate();try{const data=await request('/api/city/fishing/equipment');if(id!==seq||!dialog.open)return;gear=data;showWallet(data);state.textContent=notice||(!data.enabled?'Ekipman satışı henüz etkin değil.':'Seçtiğin olta ve yem sonraki avda kullanılır. Her olta atışında bir yem tüketilir.');renderGear();}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Ekipmanlar yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}return;}loading=true;state.textContent='Balıkların yükleniyor…';paginate();try{const data=await request('/api/city/fishing/sales?limit='+limit+'&offset='+offset+(tab==='fillet'?'&processed=1':''));if(id!==seq||!dialog.open)return;quote=data;showWallet(data);const rows=quoteRows(data);total=Number(data.total)||0;state.textContent=notice||(!data.enabled?'Fiyatlar denge önerisidir. Satış henüz etkin değil.':rows.length?'Satmak istediğin balığı seç ve onayla.':'Henüz envanterinde balık yok.');renderRows(rows);}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Dükkân yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}}

 function open(){if(dialog.open||selling||!canOpen())return false;tab='sell';dialog.showModal();onOpen();load();prepareShopProps().then(()=>{const src=selectedMerchantPortrait();if(src)merchant.src=src;});return true;}
 dialog.addEventListener('close',()=>{seq++;onClose();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;}};
}
