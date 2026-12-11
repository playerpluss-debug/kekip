import {cityItemIcon} from './city-item-icons.mjs?v=1';
// Account-bound fish discovery journal. Ownership and discovery are distinct.
const format=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
export function summarizeFishBook(collection,habitat=null){
 const all=Array.isArray(collection)?collection:[],rows=all.filter(f=>!habitat||f.habitat===habitat),found=rows.filter(f=>Number(f.caughtCount)>0);
 return {rows,discovered:found.length,total:rows.length,caught:found.reduce((n,f)=>n+Number(f.caughtCount),0),owned:found.reduce((n,f)=>n+Number(f.ownedCount||0),0)};
}
export function describeFishDiscovery(f){
 const discovered=Number(f.caughtCount)>0,habitat=f.habitat==='sea'?'Deniz':'Gölet';
 if(!discovered)return {discovered,name:'Keşfedilmedi',habitat,color:'#887b9e',details:[['Bölge',habitat]],description:'Bu türü ilk kez yakaladığında koleksiyona eklenecek.'};
 const details=[['Bölge',habitat],['Nadirlik',f.rarityLabel],['Toplam yakalanan',format(f.caughtCount)],['Envanterde',format(f.ownedCount||0)]];
 if(Number.isFinite(f.recordLengthMm))details.push(['Boy rekoru',format(f.recordLengthMm/10)+' cm']);
 if(Number.isFinite(f.recordWeightG))details.push(['Ağırlık rekoru',f.recordWeightG<1000?format(f.recordWeightG)+' g':format(f.recordWeightG/1000)+' kg']);
 if(f.firstCaughtAt){const date=new Date(f.firstCaughtAt);if(!Number.isNaN(+date))details.push(['İlk keşif',date.toLocaleDateString('tr-TR')]);}
 return {discovered,name:f.name,habitat,color:f.rarityColor||'#cbb0f0',details,description:'Satış sonrası keşif ve rekorların korunur.'};
}
const css=`
#cityFishBookDialog{width:min(880px,calc(100vw - 20px));max-height:calc(100dvh - 20px);padding:0;border:1px solid #c2a0ef99;border-radius:24px;background:radial-gradient(ellipse at 50% 0,#8051b34f,transparent 60%),linear-gradient(150deg,#38264e,#201b37);color:#faf2ff;box-shadow:0 24px 80px #10091dbb;font:500 14px/1.4 system-ui;overflow:auto}
#cityFishBookDialog::backdrop{background:#140e27a0;backdrop-filter:blur(3px)}
#cityFishBookDialog *{box-sizing:border-box}
#cityFishBookDialog button{font:inherit;color:inherit;border:1px solid #c5a3ef50;background:#bda0ef13;border-radius:11px;min-width:0;min-height:36px;padding:8px 12px;cursor:pointer}
#cityFishBookDialog button:focus-visible{outline:2px solid #e1c7ff;outline-offset:2px}
.fb-wrap{padding:clamp(13px,3vw,25px)}
.fb-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.fb-kicker{color:#d1b1f8;font-size:10px;letter-spacing:.2em;font-weight:800}
.fb-head h2{font-size:clamp(23px,5vw,32px);line-height:1.1;margin:5px 0;letter-spacing:-.04em}
.fb-muted{font-size:12px;color:#cdbce5}
.fb-overview{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;margin:15px 0 10px}
.fb-counter{min-width:0;border:1px solid #bb9ee644;border-radius:13px;background:#150f2b60;padding:9px 12px}
.fb-counter strong{display:block;font-size:clamp(17px,4vw,24px);font-variant-numeric:tabular-nums;color:#f2dbff}
.fb-progress{height:7px;background:#180e2b;border-radius:99px;overflow:hidden;margin-top:5px}.fb-progress span{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#b382ed,#8cdec1)}
.fb-tabs{display:flex;gap:7px;overflow:auto;margin:10px 0}.fb-tabs button{white-space:nowrap}
#cityFishBookDialog .fb-tabs button[aria-pressed="true"]{background:linear-gradient(#9c67cb,#70439d);border-color:#d2a8ff}
.fb-layout{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(185px,1fr);gap:12px}
.fb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;max-height:44dvh;overflow:auto;padding:3px}
#cityFishBookDialog .fb-fish{display:grid;grid-template-rows:65px auto auto;gap:4px;text-align:left;min-height:111px;padding:8px;border-color:var(--fish-color,#887b9e);background:linear-gradient(155deg,#65478642,#1d1938b0)}
#cityFishBookDialog .fb-fish[aria-pressed="true"]{background:#9c73cc3f;box-shadow:0 0 0 2px #d5b8ff}
.fb-fish.locked{opacity:.78}
.fb-image{height:65px;display:grid;place-items:center;font-size:30px;background:radial-gradient(ellipse,#af8ed930,transparent 70%)}
.fb-image img{width:100%;height:65px;object-fit:contain;filter:drop-shadow(0 3px 5px #0006)}
.fb-name{font-size:12px;font-weight:750;overflow-wrap:anywhere}.fb-meta{font-size:10px;color:#cebee6}
.fb-detail{background:#130d294d;border:1px solid #be98ed44;border-radius:16px;padding:12px;min-width:0}
.fb-detail .fb-image{height:100px;font-size:45px}.fb-detail .fb-image img{height:100px}
.fb-detail h3{font-size:21px;margin:6px 0;overflow-wrap:anywhere}
.fb-row{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid #c5a3ef21;font-size:12px}
.fb-row span{color:#cebee6}.fb-row strong{text-align:right;overflow-wrap:anywhere}
.fb-state{padding:24px 8px;text-align:center;color:#dfc9f9}
.fb-foot{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:12px}
#cityFishBookOpen{position:fixed;right:12px;bottom:130px;z-index:82;min-height:42px;padding:8px 13px;border-radius:13px;background:linear-gradient(#725198,#42315e);border:1px solid #c4a4ef;color:white;font:700 12px system-ui;box-shadow:0 4px 12px #140d2977}
@media(max-width:580px){.fb-layout{grid-template-columns:1fr}.fb-grid{max-height:32dvh;grid-template-columns:repeat(auto-fill,minmax(90px,1fr))}.fb-detail .fb-image,.fb-detail .fb-image img{height:65px}.fb-detail{padding:9px}.fb-detail h3{font-size:17px}.fb-row{padding:4px 0}.fb-counter{padding:7px}.fb-overview{gap:5px}}
`;
const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const button=(label,fn)=>{const b=node('button','',label);b.type='button';b.onclick=fn;return b;};
export function createFishBookUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async()=>{const r=await fetch('/api/city/fishing/book?limit=1',{credentials:'same-origin',cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Koleksiyon yüklenemedi.');return d;}}={}){
 const style=node('style');style.textContent=css;document.head.append(style);
 const dialog=node('dialog');dialog.id='cityFishBookDialog';dialog.setAttribute('aria-label','Balık koleksiyon defteri');
 const wrap=node('div','fb-wrap'),head=node('div','fb-head'),title=node('div');title.append(node('div','fb-kicker','KEKIP CITY · BALIKÇILIK'),node('h2','','Balık koleksiyon defteri'),node('div','fb-muted','Keşiflerini ve kişisel rekorlarını takip et.'));head.append(title,button('Kapat ×',()=>dialog.close()));
 const overview=node('div','fb-overview'),tabs=node('div','fb-tabs'),layout=node('div','fb-layout'),main=node('section'),grid=node('div','fb-grid'),state=node('div','fb-state'),detail=node('section','fb-detail'),foot=node('div','fb-foot');
 const refresh=button('Yenile',load);foot.append(node('span','fb-muted','Keşifler, balık satıldığında silinmez.'),refresh);main.append(state,grid);layout.append(main,detail);wrap.append(head,overview,tabs,layout,foot);dialog.append(wrap);document.body.append(dialog);
 const openButton=button('📖 Balık defteri',open);openButton.id='cityFishBookOpen';openButton.setAttribute('aria-haspopup','dialog');document.body.append(openButton);
 let collection=[],habitat=null,selected=null,seq=0;
 function image(f,d){const v=node('div','fb-image');let src;if(d.discovered)try{src=cityItemIcon(f.id)||getPortrait(f.id);}catch{}if(src){const img=node('img');img.src=src;img.alt='';v.append(img);img.onerror=()=>v.replaceChildren(node('span','','🐟'));}else v.textContent=d.discovered?'🐟':'🔒';return v;}
 function renderOverview(){overview.replaceChildren();const total=summarizeFishBook(collection);for(const [label,value] of [['Keşfedilen tür',total.discovered+' / '+total.total],['Toplam av',format(total.caught)],['Envanterde',format(total.owned)]]){const c=node('div','fb-counter');c.append(node('span','fb-muted',label),node('strong','',value));if(label==='Keşfedilen tür'){const bar=node('div','fb-progress'),fill=node('span');fill.style.width=(total.total?total.discovered/total.total*100:0)+'%';bar.append(fill);c.append(bar);}overview.append(c);}}
 function renderTabs(){tabs.replaceChildren();for(const [id,name] of [[null,'Tümü'],['pond','Gölet'],['sea','Deniz']]){const s=summarizeFishBook(collection,id),b=button(name+' · '+s.discovered+'/'+s.total,()=>{habitat=id;selected=null;render();});b.setAttribute('aria-pressed',String(habitat===id));tabs.append(b);}}
 function renderDetail(){detail.replaceChildren();const f=collection.find(x=>x.id===selected);if(!f){detail.append(node('div','fb-state','Ayrıntılarını görmek için bir tür seç.'));return;}const d=describeFishDiscovery(f);detail.append(image(f,d),node('h3','',d.name));for(const [k,v] of d.details){const row=node('div','fb-row');row.append(node('span','',k),node('strong','',v));detail.append(row);}detail.append(node('p','fb-muted',d.description));}
 function render(){renderOverview();renderTabs();grid.replaceChildren();for(const f of summarizeFishBook(collection,habitat).rows){const d=describeFishDiscovery(f),b=button('',()=>{selected=f.id;render();});b.className='fb-fish'+(d.discovered?'':' locked');b.style.setProperty('--fish-color',d.color);b.setAttribute('aria-pressed',String(selected===f.id));b.append(image(f,d),node('span','fb-name',d.name),node('span','fb-meta',d.discovered?f.rarityLabel+' · '+format(f.caughtCount)+' av':d.habitat));grid.append(b);}renderDetail();}
 async function load(){const id=++seq;collection=[];selected=null;refresh.disabled=true;state.hidden=false;state.textContent='Koleksiyon yükleniyor…';render();try{const data=await request();if(id!==seq||!dialog.open)return;if(!Array.isArray(data.collection))throw Error('Koleksiyon verisi geçersiz.');collection=data.collection;state.hidden=collection.length>0;state.textContent='Henüz koleksiyon türü bulunmuyor.';render();}catch(e){if(id===seq&&dialog.open){state.hidden=false;state.textContent=e.message||'Koleksiyon yüklenemedi.';}}finally{if(id===seq)refresh.disabled=false;}}
 function open(){if(dialog.open||!canOpen())return false;habitat=null;dialog.showModal();onOpen();load();return true;}
 dialog.addEventListener('close',()=>{seq++;onClose();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;},refresh:()=>dialog.open&&load()};
}
