import {prepare as prepareShopProps,portrait as selectedMerchantPortrait} from './city-fish-shop-props.mjs?v=18';
import {mountFishPortrait} from './city-fish-portraits.mjs?v=1';
// Fishing shop: server-authoritative prices, ownership, purchases and equipment selection.
import {FISH_CATALOG,FISH_RARITIES} from './avatar30-fish-catalog.mjs?v=1';
import {cityItemIcon} from './city-item-icons.mjs?v=1';
const fmt=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
export function shopFishRows(items){return (Array.isArray(items)?items:[]).filter(x=>x.category==='fish'&&x.quantity>0).map(x=>{const m=x.metadata||{},f=FISH_CATALOG.find(f=>f.id===x.itemKey),r=FISH_RARITIES[m.rarity||f?.rarity];return {id:x.id,fishId:f?.id,name:m.name||f?.name||x.itemKey,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:Number.isFinite(m.lengthMm)?fmt(m.lengthMm/10)+' cm':'—',weight:Number.isFinite(m.weightG)?m.weightG<1000?fmt(m.weightG)+' g':fmt(m.weightG/1000)+' kg':'—'};});}
const css=`
#cityFishingShopDialog{--fs-bg:#201b2c;--fs-panel:#2c253b;--fs-border:#ffffff15;--fs-text:#f6f2ff;--fs-muted:#b8adca;--fs-accent:#a879ed;width:min(830px,calc(100vw - 28px));max-height:calc(100dvh - 28px);padding:0;margin:auto;border:1px solid #66527e;border-radius:22px;background:var(--fs-bg);color:var(--fs-text);box-shadow:0 24px 90px #0b0715b0;font:500 14px/1.4 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;overflow:auto;scrollbar-color:#67577e transparent}
#cityFishingShopDialog::backdrop{background:#100c1db5;backdrop-filter:blur(5px)}
#cityFishingShopDialog *{box-sizing:border-box}
#cityFishingShopDialog [hidden]{display:none!important}
#cityFishingShopDialog .fs-wrap{display:grid;gap:14px;padding:24px}
#cityFishingShopDialog .fs-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
#cityFishingShopDialog .fs-kicker{font-size:10px;letter-spacing:.14em;font-weight:750;color:#bca2e8}
#cityFishingShopDialog .fs-head h2{font:750 clamp(24px,4vw,30px)/1.18 system-ui;margin:4px 0 5px;letter-spacing:-.035em;color:var(--fs-text)}
#cityFishingShopDialog .fs-muted{font-size:12px;color:var(--fs-muted);line-height:1.45}
#cityFishingShopDialog button{min-width:0;min-height:38px;padding:9px 14px;border:1px solid #ffffff19;border-radius:10px;background:#ffffff08;color:var(--fs-text);font:650 13px/1.25 system-ui;cursor:pointer;transition:background .16s,border-color .16s}
#cityFishingShopDialog button:not(:disabled):hover{background:#ffffff15;border-color:#bba1e8}
#cityFishingShopDialog button:disabled{opacity:.45;cursor:default}
#cityFishingShopDialog button:focus-visible{outline:2px solid #d2b5ff;outline-offset:2px}
#cityFishingShopDialog .fs-close{flex:none;display:grid;place-items:center;width:38px;height:38px;padding:0;font-size:25px;line-height:1;color:#c9bedb}
#cityFishingShopDialog .fs-hero{display:grid;grid-template-columns:62px minmax(0,1fr) minmax(150px,auto);align-items:center;gap:14px;padding:13px 15px;background:#2d253d;border:1px solid #ffffff12;border-radius:14px}
#cityFishingShopDialog .fs-emblem{width:62px;height:68px;border-radius:11px;background:radial-gradient(ellipse at 50% 30%,#675280,#3d304e);overflow:hidden}
#cityFishingShopDialog .fs-emblem img{width:100%;height:100%;object-fit:contain;padding:3px}
#cityFishingShopDialog .fs-hero strong{display:block;font-size:15px;font-weight:700;margin-bottom:3px}
#cityFishingShopDialog .fs-wallet{display:grid;gap:4px;padding-left:15px;border-left:1px solid #ffffff17;min-width:0}
#cityFishingShopDialog .fs-wallet-label{color:var(--fs-muted);font-size:11px}
#cityFishingShopDialog .fs-wallet-value{font-size:20px;font-weight:750;letter-spacing:-.02em;color:#e9d7ff;font-variant-numeric:tabular-nums}
#cityFishingShopDialog .fs-wallet-limit{font-size:11px;color:var(--fs-muted)}
#cityFishingShopDialog .fs-progress{height:4px;border-radius:8px;background:#ffffff12;overflow:hidden}
#cityFishingShopDialog .fs-progress i{display:block;height:100%;background:#b58bf5;border-radius:8px}
#cityFishingShopDialog .fs-tabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:4px;background:#15111f;border:1px solid #ffffff0c;border-radius:12px}
#cityFishingShopDialog .fs-tabs button{background:transparent;border-color:transparent;color:#bdb1ce;min-height:40px}
#cityFishingShopDialog .fs-tabs button[aria-pressed=true]{color:#f8f2ff;background:#594174;border-color:#a47bd54a}
#cityFishingShopDialog .fs-state{font-size:12px;color:#c8b9de;padding:4px 2px;min-height:24px}
#cityFishingShopDialog .fs-list{display:grid;gap:8px;max-height:min(48dvh,490px);overflow:auto;padding:1px 4px 3px 1px;scrollbar-width:thin;scrollbar-color:#67577e transparent}
#cityFishingShopDialog .fs-row{display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:12px;padding:9px 12px;border:1px solid #ffffff12;border-radius:12px;background:#2b2438}
#cityFishingShopDialog .fs-row:focus-within{border-color:#a879ed85}
#cityFishingShopDialog .fs-image{position:relative;display:grid;place-items:center;width:64px;height:60px;border-radius:9px;background:#191422;overflow:hidden;font-size:24px}
#cityFishingShopDialog .fs-image img{position:absolute;inset:4px;width:calc(100% - 8px);height:calc(100% - 8px);object-fit:contain;object-position:center}
#cityFishingShopDialog .fs-name{font-size:15px;font-weight:730;color:#f6f1ff;overflow-wrap:anywhere;margin-bottom:3px}
#cityFishingShopDialog .fs-rarity{display:inline-block;font-size:11px;font-weight:700;margin-bottom:2px}
#cityFishingShopDialog .fs-row>button,#cityFishingShopDialog .fs-gear-controls button:first-child{background:#a879ed;color:#20132e;border-color:transparent;font-weight:750;white-space:normal}
#cityFishingShopDialog .fs-row>button:not(:disabled):hover,#cityFishingShopDialog .fs-gear-controls button:first-child:not(:disabled):hover{background:#c29cf7;border-color:transparent}
#cityFishingShopDialog .fs-gear-controls{display:grid;gap:5px;max-width:156px}
#cityFishingShopDialog .fs-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:10px;border-top:1px solid #ffffff12}
#cityFishingShopDialog .fs-footer>div{display:flex;gap:5px}
@media(max-width:560px){#cityFishingShopDialog{width:calc(100vw - 14px);max-height:calc(100dvh - 14px);border-radius:16px}#cityFishingShopDialog .fs-wrap{padding:13px;gap:10px}#cityFishingShopDialog .fs-head h2{font-size:24px}#cityFishingShopDialog .fs-hero{grid-template-columns:48px minmax(0,1fr);padding:10px;gap:9px}#cityFishingShopDialog .fs-emblem{width:48px;height:54px}#cityFishingShopDialog .fs-wallet{grid-column:1/-1;border-left:0;border-top:1px solid #ffffff15;padding:8px 0 0;grid-template-columns:1fr auto;align-items:center}#cityFishingShopDialog .fs-wallet-value{font-size:17px}#cityFishingShopDialog .fs-wallet-limit,#cityFishingShopDialog .fs-progress{grid-column:1/-1}#cityFishingShopDialog .fs-tabs button{font-size:12px;padding:6px}#cityFishingShopDialog .fs-list{max-height:42dvh}#cityFishingShopDialog .fs-row{grid-template-columns:48px minmax(0,1fr) auto;gap:8px;padding:8px}#cityFishingShopDialog .fs-image{width:48px;height:48px}#cityFishingShopDialog .fs-name{font-size:13px}#cityFishingShopDialog .fs-row>button,#cityFishingShopDialog .fs-gear-controls{max-width:96px}#cityFishingShopDialog .fs-row button{padding:7px;font-size:11px}#cityFishingShopDialog .fs-footer{flex-wrap:wrap}#cityFishingShopDialog .fs-footer button{padding:7px 9px}}
@media(max-width:360px){#cityFishingShopDialog .fs-row{grid-template-columns:44px minmax(0,1fr)}#cityFishingShopDialog .fs-row>button,#cityFishingShopDialog .fs-gear-controls{grid-column:2;max-width:none} }
@media(prefers-reduced-motion:reduce){#cityFishingShopDialog button{transition:none}}
`;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const btn=(label,fn)=>{const b=el('button','',label);b.type='button';if(fn)b.onclick=fn;return b;};
export function createFishingShopUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async (url,options={})=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const d=await r.json();if(!r.ok)throw Error(d.error||'Dükkân yüklenemedi.');return d;}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='cityFishingShopDialog';dialog.setAttribute('aria-label','Balıkçı dükkânı');
 const wrap=el('div','fs-wrap'),head=el('div','fs-head'),title=el('div');title.append(el('div','fs-kicker','KEKIP CITY / KIYI TİCARETİ'),el('h2','','Balıkçı dükkânı'),el('div','fs-muted','Avını değerlendir, yeni maceralara hazırlan.'));const close=btn('×',()=>dialog.close());close.className='fs-close';close.setAttribute('aria-label','Alışverişi kapat');close.title='Alışverişi kapat';head.append(title,close);
 const hero=el('div','fs-hero'),welcome=el('div');welcome.append(el('strong','','Balıkçı'),el('div','fs-muted','Balıklarını sat, ekipmanını yenile.'));const portrait=el('div','fs-emblem'),merchant=el('img');merchant.src='./city-art/fish-shop-merchant.svg?v=1';merchant.alt='Balıkçı';portrait.append(merchant);hero.append(portrait,welcome);
 const tabs=el('div','fs-tabs'),state=el('div','fs-state'),list=el('div','fs-list'),footer=el('div','fs-footer'),page=el('span','fs-muted'),nav=el('div'),prev=btn('‹ Önceki',()=>load(Math.max(0,offset-limit))),next=btn('Sonraki ›',()=>load(offset+limit)),refresh=btn('Yenile',()=>load(offset));nav.append(prev,next,refresh);footer.append(page,nav);wrap.append(head,hero,tabs,state,list,footer);dialog.append(wrap);document.body.append(dialog);
 let tab='sell',offset=0,total=0,limit=24,seq=0,loading=false,selling=false,quote=null,confirmId=null,gear=null,gearRequestIds=new Map();
 state.setAttribute('role','status');state.setAttribute('aria-live','polite');const wallet=el('div','fs-wallet');wallet.setAttribute('aria-live','polite');hero.append(wallet);
 function renderTabs(){tabs.replaceChildren();for(const [id,label] of [['sell','Balık satışı'],['rods','Oltalar'],['bait','Yemler']]){const b=btn(label,()=>{if(tab===id||selling)return;tab=id;confirmId=null;load(0);});b.setAttribute('aria-pressed',String(id===tab));b.disabled=selling;tabs.append(b);}}
 function paginate(){footer.hidden=false;prev.hidden=next.hidden=tab!=='sell';prev.disabled=loading||selling||offset===0;next.disabled=loading||selling||offset+limit>=total;refresh.disabled=loading||selling;page.textContent=tab!=='sell'?'Ekipman ve stok':total?fmt(offset+1)+'–'+fmt(Math.min(offset+limit,total))+' / '+fmt(total):'0 balık';}
 function renderRows(rows){list.replaceChildren();for(const f of rows){const row=el('div','fs-row'),image=el('div','fs-image'),info=el('div'),name=el('div','fs-name',f.name),rare=el('div','fs-rarity',f.rarity),sell=btn(confirmId===f.id?'Onayla · '+fmt(f.price)+' KC':fmt(f.price)+' KC · Sat',()=>{if(selling)return;if(confirmId!==f.id){confirmId=f.id;renderRows(rows);return;}sellOne(f);});rare.style.color=f.color;mountFishPortrait(image,f.fishId,getPortrait);info.append(name,rare,el('div','fs-muted',f.length+' · '+f.weight));sell.disabled=selling||!quote?.enabled||f.price>quote.remaining;if(!quote?.enabled)sell.textContent=fmt(f.price)+' KC · Taslak';else if(f.price>quote.remaining)sell.textContent=fmt(f.price)+' KC · Limit dolu';row.append(image,info,sell);list.append(row);}}
 function quoteRows(data){return (data.items||[]).map(f=>{const r=FISH_RARITIES[f.rarity];return {id:f.id,fishId:f.species,name:f.name,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:fmt(f.lengthMm/10)+' cm',weight:f.weightG<1000?fmt(f.weightG)+' g':fmt(f.weightG/1000)+' kg',price:f.price};});}
 function showWallet(q){
  wallet.replaceChildren(el('span','fs-wallet-label','Cüzdan'),el('strong','fs-wallet-value',fmt(q.balance)+' KC'));
  if(Number.isFinite(q.earnedToday)&&Number.isFinite(q.dailyCap)&&q.dailyCap>0){
   wallet.append(el('span','fs-wallet-limit','Günlük satış · '+fmt(q.earnedToday)+' / '+fmt(q.dailyCap)+' KC'));
   const bar=el('div','fs-progress'),fill=el('i');
   fill.style.width=Math.max(0,Math.min(100,q.earnedToday/q.dailyCap*100))+'%';
   bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Günlük satış limiti');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax',String(q.dailyCap));bar.setAttribute('aria-valuenow',String(Math.min(q.dailyCap,Math.max(0,q.earnedToday))));bar.append(fill);wallet.append(bar);
  }
 }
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
 async function load(at=0,notice=''){if(selling)return;const id=++seq;offset=at;total=0;loading=false;confirmId=null;renderTabs();list.replaceChildren();state.hidden=false;if(tab!=='sell'){loading=true;state.textContent='Ekipmanlar yükleniyor…';paginate();try{const data=await request('/api/city/fishing/equipment');if(id!==seq||!dialog.open)return;gear=data;showWallet(data);state.textContent=notice||(!data.enabled?'Ekipman satışı henüz etkin değil.':'Seçtiğin olta ve yem sonraki avda kullanılır. Her olta atışında bir yem tüketilir.');renderGear();}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Ekipmanlar yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}return;}loading=true;state.textContent='Balıkların yükleniyor…';paginate();try{const data=await request('/api/city/fishing/sales?limit='+limit+'&offset='+offset);if(id!==seq||!dialog.open)return;quote=data;showWallet(data);const rows=quoteRows(data);total=Number(data.total)||0;state.textContent=notice||(!data.enabled?'Fiyatlar denge önerisidir. Satış henüz etkin değil.':rows.length?'Satmak istediğin balığı seç ve onayla.':'Henüz envanterinde balık yok.');renderRows(rows);}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Dükkân yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}}

 function open(){if(dialog.open||selling||!canOpen())return false;tab='sell';dialog.showModal();onOpen();load();prepareShopProps().then(()=>{const src=selectedMerchantPortrait();if(src)merchant.src=src;});return true;}
 dialog.addEventListener('close',()=>{seq++;onClose();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;}};
}
