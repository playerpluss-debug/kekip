// Shared inventory UI: categories are server-driven; no item mutation here.
import {FISH_CATALOG,FISH_RARITIES} from './avatar30-fish-catalog.mjs?v=1';
import {fishingGearIcon} from './city-fishing-gear-icons.mjs?v=1';
export const INVENTORY_CATEGORIES=Object.freeze({fish:'Balıklar',equipment:'Ekipman',consumable:'Tüketilebilirler',material:'Malzemeler',collectible:'Koleksiyon',quest:'Görev eşyaları',reward:'Ödüller'});
const icons={fish:'🐟',equipment:'🧰',consumable:'🧪',material:'💎',collectible:'🏆',quest:'📜',reward:'🎁'};
const tr=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
export function describeInventoryItem(item){
 const m=item.metadata||{},fish=item.category==='fish'?FISH_CATALOG.find(f=>f.id===item.itemKey):null,rarity=FISH_RARITIES[m.rarity];
 const details=[['Kategori',INVENTORY_CATEGORIES[item.category]||item.category],['Adet',tr(item.quantity)]];
 if(rarity)details.push(['Nadirlik',rarity.label]);
 if(m.habitat==='pond'||m.habitat==='sea')details.push(['Bölge',m.habitat==='pond'?'Gölet':'Deniz']);
 if(Number.isFinite(m.lengthMm))details.push(['Uzunluk',tr(m.lengthMm/10)+' cm']);
 if(Number.isFinite(m.weightG))details.push(['Ağırlık',m.weightG<1000?tr(m.weightG)+' g':tr(m.weightG/1000)+' kg']);
 const labels={durability:'Dayanıklılık',level:'Seviye',uses:'Kalan kullanım'};
 for(const [key,label] of Object.entries(labels))if(Number.isFinite(m[key]))details.push([label,tr(m[key])]);
 if(item.acquiredAt){const d=new Date(item.acquiredAt);if(!Number.isNaN(+d))details.push(['Kazanılma',d.toLocaleDateString('tr-TR')]);}
 return {name:typeof m.name==='string'&&m.name?m.name:fish?.name||item.itemKey,category:item.category,icon:icons[item.category]||'◇',color:rarity?.color||'#bf9ee9',description:typeof m.description==='string'?m.description:'',details,itemKey:item.itemKey,fishId:fish?.id};
}
const css=`
#cityInventoryDialog{width:min(890px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:0;border:1px solid #c2a0ef99;border-radius:24px;background:radial-gradient(ellipse at 50% 0,#7945ac55,transparent 55%),linear-gradient(150deg,#38264e,#211a37);color:#faf2ff;box-shadow:0 24px 80px #10091dbb;font:500 14px/1.4 system-ui;overflow:auto}
#cityInventoryDialog::backdrop{background:#140e27a0;backdrop-filter:blur(3px)}
#cityInventoryDialog *{box-sizing:border-box}
#cityInventoryDialog button{font:inherit;color:inherit;border:1px solid #c5a3ef50;background:#bda0ef13;border-radius:11px;min-width:0;min-height:36px;padding:8px 12px;cursor:pointer}
#cityInventoryDialog button:disabled{opacity:.4;cursor:default}
#cityInventoryDialog button:focus-visible{outline:2px solid #e1c7ff;outline-offset:2px}
.ki-wrap{padding:clamp(13px,3vw,25px)}
.ki-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:16px}
.ki-kicker{color:#d1b1f8;font-size:10px;letter-spacing:.2em;font-weight:800}
.ki-head h2{font-size:clamp(23px,5vw,32px);line-height:1.1;margin:5px 0;letter-spacing:-.04em}
.ki-muted{font-size:12px;color:#cdbce5}
.ki-tabs{display:flex;gap:7px;overflow:auto;padding:3px 2px 9px;margin-bottom:10px}
#cityInventoryDialog .ki-tabs button{white-space:nowrap;font-size:12px}
#cityInventoryDialog .ki-tabs button[aria-pressed="true"]{background:linear-gradient(#9c67cb,#70439d);border-color:#d2a8ff}
.ki-layout{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(180px,1fr);gap:12px;min-height:220px}
.ki-main,.ki-detail{background:#130d292f;border:1px solid #be98ed33;border-radius:16px;padding:12px;min-width:0}
.ki-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;max-height: min(45dvh,430px);overflow:auto;padding:3px}
#cityInventoryDialog .ki-item{display:grid;grid-template-rows:65px auto auto;gap:4px;text-align:left;min-height:112px;padding:8px;border-color:var(--item-color,#bda0ef55);background:linear-gradient(155deg,#65478642,#1d1938b0);overflow:hidden}
#cityInventoryDialog .ki-item[aria-pressed="true"]{background:#9c73cc3f;box-shadow:0 0 0 2px #d5b8ff}
.ki-image{height:65px;display:grid;place-items:center;font-size:32px;background:radial-gradient(ellipse,#af8ed930,transparent 70%)}
.ki-image img{width:100%;height:65px;object-fit:contain;filter:drop-shadow(0 3px 5px #0005)}
.ki-item-name{font-size:12px;font-weight:750;overflow-wrap:anywhere}
.ki-item-qty{font-size:11px;color:#d3c1ea}
.ki-detail .ki-image{height:112px;font-size:56px}.ki-detail .ki-image img{height:112px}
.ki-detail h3{font-size:21px;margin:6px 0 10px;overflow-wrap:anywhere}
.ki-row{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid #c5a3ef21;font-size:12px}
.ki-row span{color:#cebee6}.ki-row strong{text-align:right;overflow-wrap:anywhere}
.ki-state{padding:28px 8px;text-align:center;color:#dfc9f9}
.ki-footer{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px}
.ki-footer div{display:flex;gap:6px}
#cityInventoryOpen{position:fixed;right:12px;bottom:82px;z-index:82;min-height:42px;padding:8px 13px;border-radius:13px;background:linear-gradient(#725198,#42315e);border:1px solid #c4a4ef;color:white;font:700 12px system-ui;box-shadow:0 4px 12px #140d2977}
@media(max-width:580px){.ki-layout{grid-template-columns:1fr}.ki-grid{max-height:32dvh;grid-template-columns:repeat(auto-fill,minmax(94px,1fr))}.ki-detail .ki-image{height:66px}.ki-detail .ki-image img{height:66px}.ki-detail{padding:9px}.ki-detail h3{font-size:17px}.ki-row{padding:4px 0}.ki-head{margin-bottom:7px}}
`;
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const button=(label,fn)=>{const b=node('button','',label);b.type='button';b.onclick=fn;return b;};
export function createCityInventoryUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async url=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store'});const data=await r.json();if(!r.ok)throw Error(data.error||'Envanter yüklenemedi.');return data;}}={}){
 const style=node('style');style.textContent=css;document.head.append(style);
 const dialog=node('dialog');dialog.id='cityInventoryDialog';dialog.setAttribute('aria-label','Şehir envanteri');
 const wrap=node('div','ki-wrap'),head=node('div','ki-head'),title=node('div');
 title.append(node('div','ki-kicker','KEKIP CITY · EŞYA SİSTEMİ'),node('h2','','Envanter'));
 const summary=node('div','ki-muted','Hesabına bağlı eşyalar');title.append(summary);head.append(title,button('Kapat ×',()=>dialog.close()));
 const tabs=node('div','ki-tabs'),layout=node('div','ki-layout'),main=node('section','ki-main'),grid=node('div','ki-grid'),state=node('div','ki-state'),detail=node('section','ki-detail'),foot=node('div','ki-footer'),page=node('span','ki-muted'),nav=node('div'),prev=button('‹ Önceki',()=>load(Math.max(0,offset-limit))),next=button('Sonraki ›',()=>load(offset+limit)),refresh=button('Yenile',()=>load(offset));
 main.append(state,grid);layout.append(main,detail);nav.append(prev,next,refresh);foot.append(page,nav);wrap.append(head,tabs,layout,foot);dialog.append(wrap);document.body.append(dialog);
 const openButton=button('🎒 Envanter',open);openButton.id='cityInventoryOpen';openButton.setAttribute('aria-haspopup','dialog');document.body.append(openButton);
 let category=null,offset=0,limit=24,total=0,seq=0,selected=null,items=[],counts=[],loading=false;
 function image(d){const v=node('div','ki-image');let src;try{src=d.fishId?getPortrait(d.fishId):fishingGearIcon(d.itemKey);}catch{}if(src){const img=node('img');img.src=src;img.alt='';v.append(img);img.onerror=()=>{v.replaceChildren(node('span','',d.icon));};}else v.textContent=d.icon;return v;}
 function renderTabs(){tabs.replaceChildren();const all=counts.reduce((a,b)=>a+Number(b.units||0),0);const labels=new Map(Object.entries(INVENTORY_CATEGORIES));for(const c of counts)labels.set(c.category,c.label||labels.get(c.category)||c.category);const add=(id,label,n)=>{const b=button(label+' · '+tr(n),()=>{if(category===id)return;category=id;selected=null;load(0);});b.setAttribute('aria-pressed',String(category===id));tabs.append(b);};add(null,'Tümü',all);for(const [id,label] of labels)add(id,label,counts.find(c=>c.category===id)?.units||0);}
 function renderDetail(){detail.replaceChildren();const item=items.find(x=>x.id===selected);if(!item){detail.append(node('div','ki-state','Ayrıntılarını görmek için bir eşya seç.'));return;}const d=describeInventoryItem(item);detail.append(image(d),node('h3','',d.name));if(d.description)detail.append(node('p','ki-muted',d.description));for(const [label,val] of d.details){const row=node('div','ki-row');row.append(node('span','',label),node('strong','',val));detail.append(row);}}
 function renderItems(){grid.replaceChildren();for(const item of items){const d=describeInventoryItem(item),b=button('',()=>{selected=item.id;renderItems();renderDetail();});b.className='ki-item';b.style.setProperty('--item-color',d.color);b.setAttribute('aria-pressed',String(selected===item.id));b.append(image(d),node('span','ki-item-name',d.name),node('span','ki-item-qty',item.stackable?'× '+tr(item.quantity):'Tekil eşya'));grid.append(b);}renderDetail();}
 function pagination(){prev.disabled=loading||offset===0;next.disabled=loading||offset+limit>=total;refresh.disabled=loading;page.textContent=total?tr(offset+1)+'–'+tr(Math.min(offset+limit,total))+' / '+tr(total):'0 eşya kaydı';}
 async function load(at=0){const id=++seq;loading=true;offset=at;items=[];selected=null;renderTabs();renderItems();state.hidden=false;state.textContent='Envanter yükleniyor…';pagination();try{const params=new URLSearchParams({limit:String(limit),offset:String(offset)});if(category)params.set('category',category);const data=await request('/api/city/inventory?'+params);if(id!==seq||!dialog.open)return;items=Array.isArray(data.items)?data.items:[];counts=Array.isArray(data.categories)?data.categories:[];total=Number(data.total)||0;summary.textContent=tr(counts.reduce((a,b)=>a+Number(b.units||0),0))+' eşya · Hesabına bağlı';state.hidden=items.length>0;state.textContent='Bu kategoride henüz eşya yok.';renderTabs();renderItems();}catch(e){if(id!==seq||!dialog.open)return;total=0;state.hidden=false;state.textContent=e.message||'Envanter yüklenemedi.';}finally{if(id===seq){loading=false;pagination();}}}
 function open(){if(dialog.open||!canOpen())return false;category=null;offset=0;counts=[];summary.textContent='Hesabına bağlı eşyalar';dialog.showModal();onOpen();load(0);return true;}
 dialog.addEventListener('close',()=>{seq++;loading=false;onClose();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;},refresh:()=>dialog.open&&load(offset)};
}
