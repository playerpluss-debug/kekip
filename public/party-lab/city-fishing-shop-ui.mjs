// Fishing shop: server-quoted prices and confirmed sales; equipment remains gated.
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
`;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const btn=(label,fn)=>{const b=el('button','',label);b.type='button';if(fn)b.onclick=fn;return b;};
export function createFishingShopUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async (url,options={})=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const d=await r.json();if(!r.ok)throw Error(d.error||'Dükkân yüklenemedi.');return d;}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='cityFishingShopDialog';dialog.setAttribute('aria-label','Balıkçı dükkânı');
 const wrap=el('div','fs-wrap'),head=el('div','fs-head'),title=el('div');title.append(el('div','fs-kicker','KEKIP CITY · KIYI TİCARETİ'),el('h2','','Balıkçı dükkânı'),el('div','fs-muted','Avını değerlendir, yeni maceralara hazırlan.'));head.append(title,btn('Çıkış ×',()=>dialog.close()));
 const hero=el('div','fs-hero'),welcome=el('div');welcome.append(el('strong','','Balıkçıya hoş geldin!'),el('div','fs-muted','Balık satışı, olta ve yem bölümleri.'));hero.append(el('div','fs-emblem','🎣'),welcome);
 const tabs=el('div','fs-tabs'),state=el('div','fs-state'),list=el('div','fs-list'),footer=el('div','fs-footer'),page=el('span','fs-muted'),nav=el('div'),prev=btn('‹ Önceki',()=>load(Math.max(0,offset-limit))),next=btn('Sonraki ›',()=>load(offset+limit)),refresh=btn('Yenile',()=>load(offset));nav.append(prev,next,refresh);footer.append(page,nav);wrap.append(head,hero,tabs,state,list,footer);dialog.append(wrap);document.body.append(dialog);
 let tab='sell',offset=0,total=0,limit=24,seq=0,loading=false,selling=false,quote=null,confirmId=null,gear=null,gearRequestIds=new Map();
 const wallet=el('div','fs-muted');welcome.append(wallet);
 function renderTabs(){tabs.replaceChildren();for(const [id,label] of [['sell','Balık satışı'],['rods','Oltalar'],['bait','Yemler']]){const b=btn(label,()=>{if(tab===id||selling)return;tab=id;confirmId=null;load(0);});b.setAttribute('aria-pressed',String(id===tab));tabs.append(b);}}
 function paginate(){footer.hidden=tab!=='sell';prev.disabled=loading||selling||offset===0;next.disabled=loading||selling||offset+limit>=total;refresh.disabled=loading||selling;page.textContent=total?fmt(offset+1)+'–'+fmt(Math.min(offset+limit,total))+' / '+fmt(total):'0 balık';}
 function renderRows(rows){list.replaceChildren();for(const f of rows){const row=el('div','fs-row'),image=el('div','fs-image'),info=el('div'),name=el('div','fs-name',f.name),rare=el('div','fs-muted',f.rarity),sell=btn(confirmId===f.id?'Onayla · '+fmt(f.price)+' KC':fmt(f.price)+' KC · Sat',()=>{if(selling)return;if(confirmId!==f.id){confirmId=f.id;renderRows(rows);return;}sellOne(f);});rare.style.color=f.color;let src;try{src=f.fishId&&(cityItemIcon(f.fishId)||getPortrait(f.fishId));}catch{}if(src){const img=el('img');img.src=src;img.alt='';image.append(img);img.onerror=()=>{image.textContent='🐟';};}else image.textContent='🐟';info.append(name,rare,el('div','fs-muted',f.length+' · '+f.weight));sell.disabled=selling||!quote?.enabled||f.price>quote.remaining;if(!quote?.enabled)sell.textContent=fmt(f.price)+' KC · Taslak';else if(f.price>quote.remaining)sell.textContent=fmt(f.price)+' KC · Limit dolu';row.append(image,info,sell);list.append(row);}}
 function quoteRows(data){return (data.items||[]).map(f=>{const r=FISH_RARITIES[f.rarity];return {id:f.id,fishId:f.species,name:f.name,rarity:r?.label||'—',color:r?.color||'#bda4e8',length:fmt(f.lengthMm/10)+' cm',weight:f.weightG<1000?fmt(f.weightG)+' g':fmt(f.weightG/1000)+' kg',price:f.price};});}
 function showWallet(q){wallet.textContent='Cüzdan: '+fmt(q.balance)+' KC · Bugünkü satış: '+fmt(q.earnedToday)+' / '+fmt(q.dailyCap)+' KC';}
 async function sellOne(f){
  selling=true;confirmId=null;paginate();renderRows(quoteRows(quote));state.textContent='Satış işleniyor…';
  try{const result=await request('/api/city/fishing/sales',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:f.id,expectedPrice:f.price})});if(!result.ok)throw Error('Satış doğrulanamadı.');showWallet(result);selling=false;if(dialog.open)await load(Math.max(0,offset>=total-1?offset-limit:offset),fmt(result.amount)+' KC cüzdanına eklendi.');}
  catch(e){selling=false;if(dialog.open){state.textContent=e.message||'Satış tamamlanamadı.';renderRows(quoteRows(quote));paginate();}}
 }
 function renderGear(){
  list.replaceChildren();const slot=tab==='rods'?'rod':'bait',category=slot==='rod'?'equipment':'consumable';
  for(const p of gear.products.filter(p=>p.category===category)){
   const row=el('div','fs-row'),image=el('div','fs-image',slot==='rod'?'🎣':'🪱'),info=el('div'),controls=el('div');controls.style.cssText='display:grid;gap:5px';const src=cityItemIcon(p.key);if(src){const img=el('img');img.src=src;img.alt='';image.replaceChildren(img);}
   const active=gear.loadout[slot]===p.key,owned=p.owned>0;info.append(el('div','fs-name',p.name),el('div','fs-muted',p.description),el('div','fs-muted',(slot==='rod'?'Sahiplik: '+(owned?'Var':'Yok'):'Envanter: '+fmt(p.owned)+' adet')+(active?' · Seçili':'')));
   if(p.price>0&&(slot==='bait'||!owned)){
    const buy=btn(confirmId===p.key?'Onayla · '+fmt(p.price)+' KC':fmt(p.price)+' KC · Satın al',()=>{if(selling)return;if(confirmId!==p.key){confirmId=p.key;renderGear();return;}if(!gearRequestIds.has(p.key))gearRequestIds.set(p.key,crypto.randomUUID());gearAction('buy',{key:p.key,expectedPrice:p.price,requestId:gearRequestIds.get(p.key)},p.key);});
    buy.disabled=selling||!gear.enabled||gear.balance<p.price;controls.append(buy);
   }
   if(owned){const select=btn(active?'Seçili':'Kullan',()=>gearAction('select',{slot,key:p.key}));select.disabled=selling||!gear.enabled||active;controls.append(select);}
   if(active&&slot==='bait'){const remove=btn('Yemsiz devam',()=>gearAction('select',{slot:'bait',key:null}));remove.disabled=selling||!gear.enabled;controls.append(remove);}
   row.append(image,info,controls);list.append(row);
  }
  if(slot==='bait'&&gear.loadout.bait&&!gear.products.some(p=>p.key===gear.loadout.bait&&p.owned>0)){
   const off=btn('Yem seçimini kaldır',()=>gearAction('select',{slot:'bait',key:null}));off.disabled=selling||!gear.enabled;list.append(off);
  }
 }
 async function gearAction(action,body,purchaseKey=null){selling=true;confirmId=null;renderGear();state.textContent='İşlem yapılıyor…';try{
  const result=await request('/api/city/fishing/equipment/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(!result.ok)throw Error('İşlem doğrulanamadı.');
  if(purchaseKey)gearRequestIds.delete(purchaseKey);selling=false;if(dialog.open)await load(0,action==='buy'?'Eşya ortak envanterine eklendi.':'Ekipman seçimi kaydedildi.');
 }catch(e){selling=false;if(dialog.open){state.textContent=e.message||'İşlem tamamlanamadı.';renderGear();}}}
 async function load(at=0,notice=''){if(selling)return;const id=++seq;offset=at;total=0;loading=false;confirmId=null;renderTabs();list.replaceChildren();state.hidden=false;if(tab!=='sell'){loading=true;state.textContent='Ekipmanlar yükleniyor…';paginate();try{const data=await request('/api/city/fishing/equipment');if(id!==seq||!dialog.open)return;gear=data;wallet.textContent='Cüzdan: '+fmt(data.balance)+' KC';state.textContent=notice||(!data.enabled?'Ekipman fiyatları taslaktır. Satış henüz etkin değil.':'Seçtiğin olta ve yem sonraki avda kullanılır.');renderGear();}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Ekipmanlar yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}return;}loading=true;state.textContent='Balıkların yükleniyor…';paginate();try{const data=await request('/api/city/fishing/sales?limit='+limit+'&offset='+offset);if(id!==seq||!dialog.open)return;quote=data;showWallet(data);const rows=quoteRows(data);total=Number(data.total)||0;state.textContent=notice||(!data.enabled?'Fiyatlar denge önerisidir. Satış henüz etkin değil.':rows.length?'Satmak istediğin balığı seç ve onayla.':'Henüz envanterinde balık yok.');renderRows(rows);}catch(e){if(id===seq&&dialog.open)state.textContent=e.message||'Dükkân yüklenemedi.';}finally{if(id===seq){loading=false;paginate();}}}

 function open(){if(dialog.open||selling||!canOpen())return false;tab='sell';dialog.showModal();onOpen();load();return true;}
 dialog.addEventListener('close',()=>{seq++;onClose();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;}};
}
