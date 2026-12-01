(()=>{'use strict';
const q=new URLSearchParams(location.search);if(['profile','preview','item'].some(k=>q.has(k)))return;
const $=x=>document.getElementById(x),main=document.querySelector('main'),layout=main?.querySelector('.layout'),left=layout?.children[0],right=layout?.children[1],tabs=right?.querySelector('.tabs'),stage=left?.querySelector('.stage'),header=main?.querySelector('header');if(!stage||!tabs||!header)return;
const male=location.pathname.includes('golge'),character=male?'golge':'gece',name=male?'Gölge':'Gece';
const el=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!==undefined)n.textContent=s;return n;};
const icons={hair:'M4 18V9a8 8 0 0 1 16 0v9M4 12l6-7 3 7 5-5 2 5',shirt:'M8 4 3 7l2 6 3-1v9h8v-9l3 1 2-6-5-3-4 3z',access:'M3 9h18M3 9v4a4 4 0 0 0 8 0V9m2 0v4a4 4 0 0 0 8 0V9',image:'M3 4h18v16H3zM3 17l6-6 4 4 3-3 5 5M16 8h.01',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',brow:'M4 13q8-8 16 0',face:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 9h.01M16 9h.01M8 15q4 4 8 0',spark:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z',save:'M4 3h13l4 4v14H3V3zM7 3v7h10V3M7 21v-7h10v7',reset:'M4 11a8 8 0 1 1 2 7M4 4v7h7',dice:'M4 4h16v16H4zM8 8h.01M16 16h.01M12 12h.01M16 8h.01M8 16h.01',hanger:'M9 6a3 3 0 1 1 4 3v2l9 6q1 2-1 2H3q-2 0-1-2l10-6',heart:'M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5z',expand:'M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5',check:'m5 12 4 4 10-10',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'};
function icon(k){const n=document.createElementNS('http://www.w3.org/2000/svg','svg');n.setAttribute('viewBox','0 0 24 24');n.setAttribute('fill','none');n.setAttribute('stroke','currentColor');n.setAttribute('stroke-width','1.7');n.setAttribute('stroke-linecap','round');n.setAttribute('stroke-linejoin','round');n.setAttribute('aria-hidden','true');const p=document.createElementNS(n.namespaceURI,'path');p.setAttribute('d',icons[k]||icons.spark);n.append(p);return n;}
function label(n,k,t){n.replaceChildren(icon(k),el('span','',t));return n;}
const all=[...tabs.querySelectorAll('button[data-tab],button[data-category]')].filter(b=>!b.hidden);if(!all.length)return;
const key=b=>b.dataset.tab||b.dataset.category,active=()=>all.find(b=>b.getAttribute('aria-selected')==='true'||b.getAttribute('aria-pressed')==='true')||all[0];
function group(button){
 const tab=key(button);
 if(/^(hair|haircolor)$/.test(tab))return 'hair';
 if(/^(eyes|eyecolor|iris|brows|brow|face|expression)$/.test(tab))return 'face';
 if(/^(tops|top)$/.test(tab))return 'top';
 if(/^(bottoms|bottom)$/.test(tab))return 'bottom';
 if(/^(shoes|shoe)$/.test(tab))return 'shoes';
 return tab==='background'?'background':'access';
}
const section=b=>$(key(b)+'-section')||$('category-'+key(b));
const groups=[['hair','Saç','hair'],['face','Yüz','face'],['top','Üst giyim','shirt'],['bottom','Alt giyim','shirt'],['shoes','Ayakkabı','shirt'],['access','Aksesuar','access'],['sets','Setler','spark'],['background','Arka Plan','image']];
const names={hair:['Saç Stili','hair'],haircolor:['Saç Rengi','spark'],eyes:['Göz','eye'],eyecolor:['Göz Rengi','eye'],iris:['Göz Rengi','eye'],brows:['Kaş','brow'],brow:['Kaş','brow'],face:['Yüz','face'],expression:['Yüz','face'],top:['Üst Giyim','shirt'],tops:['Üst Giyim','shirt'],bottom:['Alt Giyim','shirt'],bottoms:['Alt Giyim','shirt'],shoe:['Ayakkabı','shirt'],shoes:['Ayakkabı','shirt'],access:['Aksesuar','access'],accessories:['Aksesuar','access'],background:['Arka Plan','image']};
let content=right.querySelector('.category-content');if(!content){content=el('div','category-content');tabs.after(content);for(const b of all){const p=section(b);if(p)content.append(p);}}
const intro=el('div','ws-intro'),title=el('div','ws-title'),local=el('nav','ws-local');title.append(el('h1','',name),label(el('span','ws-tag'),'spark','Karakter Stüdyosu'));
for(const [txt,url,k] of [['Gardırop',location.pathname,'hanger'],['Kombinlerim',null,'grid'],['Favorilerim','/favorites.html','heart']]){const a=label(el(url?'a':'button',''),k,txt);if(url)a.href=url;else{a.type='button';a.onclick=()=>$('kp-slots-open')?.click();}if(txt==='Gardırop')a.setAttribute('aria-current','page');local.append(a);}
const switcher=el('a','ws-switch',male?'Gece ↗':'Gölge ↗');switcher.href=male?'/gece-gardirop.html':'/golge-gardirop.html';local.append(switcher);intro.append(title,local);layout.before(intro);
const nav=main.querySelector('.kd-section-nav');if(nav)header.insertBefore(nav,header.querySelector('.header-actions')||null);
const shop=el('a','ws-shop',name+' Mağazası ↗');shop.href='/shop.html?tab='+character;title.append(shop);
const top=el('div','ws-editor-top'),mode=el('div','ws-mode'),quick=label(el('button',''),'spark','Hızlı Düzenle'),detailed=label(el('button',''),'grid','Detaylı Düzenle');quick.type=detailed.type='button';quick.setAttribute('aria-pressed','true');detailed.setAttribute('aria-pressed','false');mode.append(quick,detailed);top.append(mode);
const frame=el('div','ws-frame'),rail=el('nav','ws-rail'),work=el('div','ws-work'),sub=el('div','ws-sub'),accessTabs=el('div','ws-access-tabs'),filters=el('div','ws-filters'),heading=el('strong','ws-heading'),owned=el('select','ws-owned'),rarity=el('select','ws-rarity'),recentFilter=el('label','ws-recent'),recent=el('input',''),search=el('input','ws-search');search.type='search';search.placeholder='Ara…';search.setAttribute('aria-label','Ürün ara');owned.setAttribute('aria-label','Sahiplik filtresi');for(const [v,t] of [['all','Tüm modeller'],['owned','Sahip olduklarım']]){const o=el('option','',t);o.value=v;owned.append(o);}rarity.setAttribute('aria-label','Nadirlik filtresi');recent.type='checkbox';recentFilter.append(recent,document.createTextNode('Son 7 günde kazanılanlar'));filters.append(heading,search,owned,rarity,recentFilter);
const info=el('div','ws-selection'),art=el('div','ws-art'),desc=el('div','ws-desc'),itemName=el('strong',''),itemStatus=el('small',''),use=label(el('button','ws-use'),'check','Kullanılıyor');use.type='button';use.disabled=true;desc.append(itemName,itemStatus);info.append(art,desc,use);
right.prepend(top,frame);frame.append(work);sub.append(tabs,accessTabs);work.append(sub,filters,content,info);
const catalogStatus=el('p','ws-catalog-status');catalogStatus.setAttribute('role','status');catalogStatus.hidden=true;content.append(catalogStatus);
rail.setAttribute('aria-label','Gardırop kategorileri');
const compactLayout=window.matchMedia('(max-width:1000px), (max-height:799px)');
function arrangeCategories(){document.documentElement.classList.toggle('ws-flow',compactLayout.matches);if(compactLayout.matches)frame.prepend(rail);else layout.append(rail);}
compactLayout.addEventListener('change',arrangeCategories);
arrangeCategories();
const remembered=new Map(),railButtons=new Map();
let acc='all',lastGroup='',selected=null;
function choose(g){const b=remembered.get(g)||all.find(t=>group(t)===g);if(b&&!b.disabled){acc='all';search.value='';b.click();content.scrollTop=0;sync();}}
for(const [g,t,k] of groups){
 if(g!=='sets'&&!all.some(b=>group(b)===g))continue;
 const b=label(el('button',''),k,t);
 b.type='button';
 if(g==='sets'){
  b.setAttribute('aria-haspopup','dialog');
  b.setAttribute('aria-controls','chest-mythic-sets');
  b.onclick=()=>{
   const dialog=$('chest-mythic-sets');
   if(!dialog)return;
   $('kp-chest-wardrobe-open')?.click();
   if(dialog.open)dialog.addEventListener('close',()=>b.focus(),{once:true});
  };
 }else{
  b.onclick=()=>choose(g);
  railButtons.set(g,b);
 }
 rail.append(b);
}
for(const b of all){const n=names[key(b)]||[b.textContent.trim(),'grid'];label(b,n[1],n[0]);}
const stageArea=el('div','ws-stage-area');stage.before(stageArea);stageArea.append(el('div','ws-ring'),stage,el('div','ws-plinth'));
const motionToggle=label(el('button','ws-motion-toggle'),'spark','2.5D prova');
motionToggle.type='button';
motionToggle.setAttribute('aria-pressed','false');
const motionCanvas=el('canvas','ws-motion-canvas');
motionCanvas.width=400;
motionCanvas.height=550;
motionCanvas.setAttribute('aria-label','Hareketli kombin önizlemesi');
motionCanvas.hidden=true;
stageArea.append(motionCanvas);
const motionControls=el('div','ws-motion-controls');
const motionMode=el('select'),motionDir=el('select');
motionMode.setAttribute('aria-label','Önizleme hareketi');
motionDir.setAttribute('aria-label','Önizleme yönü');
motionMode.append(new Option('Bekle','idle'),new Option('Yürü','walk'),new Option('Koş','run'));
motionDir.append(new Option('Ön','front'),new Option('Sağ','right'),new Option('Arka','back'),new Option('Sol','left'));
motionControls.append(motionMode,motionDir);
motionControls.hidden=true;
const motionStatus=el('p','ws-motion-status');
motionStatus.setAttribute('role','status');
motionStatus.hidden=true;
const motionHost=el('div','ws-motion-host');
motionHost.hidden=true;
left.append(motionToggle,motionControls,motionStatus,motionHost);

const motionDependencies=['catalog-561.js','kozmetik-core.js','clothing-core.js','jewelry-566.js','accessory-core.js','golge-head-567.js','cosmetic-standard-570.js','motion-store-691.js','motion-assets-691.js','party-avatar-600.js','party-game-650.js'];
const dependencyLoads=new Map();
function loadMotionDependency(file){
 if(dependencyLoads.has(file))return dependencyLoads.get(file);
 const script=el('script','');
 script.src='/party-lab/'+file+(file==='motion-store-691.js'?'?v=8085':['cosmetic-standard-570.js','party-avatar-600.js'].includes(file)?'?v=8084':file==='party-game-650.js'?'?v=8083':file==='golge-head-567.js'?'?v=808':['jewelry-566.js','accessory-core.js'].includes(file)?'?v=805':file==='motion-assets-691.js'?'?v=803':'');
 script.async=false;
 const task=new Promise((resolve,reject)=>{
  script.onload=resolve;
  script.onerror=()=>{script.remove();dependencyLoads.delete(file);reject(Error('Animasyon kaynağı yüklenemedi.'));};
 });
 dependencyLoads.set(file,task);
 document.head.append(script);
 return task;
}
let motionRequest=null,motionAvatar=null,motionBinding=null,motionFrame=null,motionAge=0,motionPaint=-Infinity,motionLookKey='',motionDirty=true,motionStateKey='';
function sayMotion(text){
 motionStatus.textContent=text;
 motionStatus.hidden=!text;
}
function stopMotionPreview(message=''){
 motionRequest?.abort();
 motionRequest=null;
 if(motionFrame!==null)cancelAnimationFrame(motionFrame);
 motionFrame=null;
 motionAvatar?.dispose();
 motionAvatar=null;
 motionBinding=null;
 motionCanvas.hidden=true;
 motionControls.hidden=true;
 stageArea.classList.remove('ws-motion-active');
 motionToggle.setAttribute('aria-pressed','false');
 sayMotion(message);
}
function queueMotion(){
 if(motionBinding&&!document.hidden&&motionFrame===null)motionFrame=requestAnimationFrame(drawMotionPreview);
}
function drawMotionPreview(now){
 motionFrame=null;
 if(!motionBinding||document.hidden)return;
 queueMotion();
 if(now-motionPaint<75&&!motionDirty)return;
 try{
  if(motionDirty){
   const draft=window.getKekipWardrobeAppearance?.();
   const result=window.PartyGame650.appearance(draft);
   if(!result)throw Error('Önce gardırop verilerinin yüklenmesini bekle.');
   const key=JSON.stringify(result.look);
   if(key!==motionLookKey){
    const resolved=motionBinding.apply(result.look);
    motionAvatar.overlays={...resolved.overlays};
    if(character==='golge'&&resolved.native.wristStyle&&resolved.native.wristStyle!=='none')motionAvatar.overlays.wrist=resolved.native.wristStyle;
    motionLookKey=key;
   }
   sayMotion(result.unsupported.length?'Bazı seçimler mevcut sahne görünümüyle gösteriliyor.':'');
   motionDirty=false;
  }
  const age=Math.max(0,now-motionAge)/1000,mode=motionMode.value;
  const state={dir:motionDir.value,mode,pose:'stand',phase:mode==='idle'?0:(age*(mode==='run'?2.1:1.25))%1,age,emote:null,emoteAge:0};
  const stateKey=JSON.stringify([motionLookKey,state.dir,state.mode]);
  if(mode==='idle'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches&&stateKey===motionStateKey&&!motionCanvas.hidden){motionPaint=now;return;}
  const image=motionBinding.render(state);
  if(!image)return;
  const frame=window.AccessoryCore.compose(image,state,motionAvatar.overlays,false,character);
  const ctx=motionCanvas.getContext('2d');
  const scale=Math.min((motionCanvas.width-16)/frame.width,(motionCanvas.height-16)/frame.height),w=frame.width*scale,h=frame.height*scale;
  ctx.clearRect(0,0,motionCanvas.width,motionCanvas.height);
  ctx.drawImage(frame,(motionCanvas.width-w)/2,(motionCanvas.height-h)/2,w,h);
  motionPaint=now;
  motionStateKey=stateKey;
  motionCanvas.hidden=false;
  stageArea.classList.add('ws-motion-active');
 }catch{stopMotionPreview('Kombin animasyonda gösterilemedi. Tekrar dene.');}
}
motionToggle.onclick=async()=>{
 if(motionRequest){stopMotionPreview();return;}
 if(!window.getKekipWardrobeAppearance?.()){
  sayMotion('Önce gardırop verilerinin yüklenmesini bekle.');
  return;
 }
 const request=new AbortController();
 motionRequest=request;
 motionToggle.setAttribute('aria-pressed','true');
 sayMotion('2.5D önizleme yükleniyor…');
 try{
  for(const file of motionDependencies){
   await loadMotionDependency(file);
   if(request.signal.aborted)return;
  }
  const avatar=await window.PartyAvatar600.create(character,motionHost,{signal:request.signal,legacy:new URLSearchParams(location.search).get('motionRuntime')==='legacy'});
  if(motionRequest!==request){avatar.dispose();return;}
  motionAvatar=avatar;
  motionBinding=window.CosmeticStandard570.bind(character,avatar.api);
  motionLookKey='';
  motionStateKey='';
  motionAge=performance.now();
  motionPaint=-Infinity;
  motionDirty=true;
  motionControls.hidden=false;
  queueMotion();
 }catch{
  if(motionRequest===request)stopMotionPreview('2.5D önizleme yüklenemedi. Tekrar dene.');
 }
};
for(const control of [motionMode,motionDir])control.addEventListener('change',()=>{
 motionAge=performance.now();
 motionPaint=-Infinity;
 queueMotion();
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&motionFrame!==null){cancelAnimationFrame(motionFrame);motionFrame=null;}
 else queueMotion();
});
window.addEventListener('pagehide',()=>stopMotionPreview());

const expand=label(el('button','ws-expand'),'expand','');expand.type='button';expand.setAttribute('aria-label','Karakteri büyüt');expand.onclick=()=>{if(document.fullscreenElement)document.exitFullscreen?.();else left.requestFullscreen?.().catch(()=>{});};left.prepend(expand);
const bottom=el('footer','ws-bottom'),actions=el('div','ws-actions'),slots=el('div','ws-slots'),slotLabel=label(el('button','ws-slot-label'),'grid','Kombinlerim (5 Slot)');slotLabel.type='button';slotLabel.onclick=()=>$('kp-slots-open')?.click();slots.append(slotLabel);bottom.append(actions,slots);main.append(bottom);
for(const [id,k,t] of [[male?'random':'random-avatar','dice','Rastgele'],[male?'reset':'wardrobe-reset','reset','Varsayılana Dön'],[male?'export-combo':'wardrobe-check','save','Kombini Kaydet']]){const b=$(id);if(b){b.classList.add('ws-action');b.dataset.wsAction=k;label(b,k,t);actions.append(b);}}
const status=male?$('account-status'):$('collection-status');if(status){status.classList.add('ws-status');title.append(status);}
const slotBtns=[];for(let i=1;i<=5;i++){const b=el('button','ws-slot','+');b.type='button';b.append(el('small','',String(i)));b.setAttribute('aria-label','Kombin slotu '+i);b.onclick=()=>$('kp-slots-open')?.click();slots.append(b);slotBtns.push(b);}
window.addEventListener('kekip:wardrobe-slots',e=>{if(e.detail?.character!==character)return;const records=e.detail.slots||[];slotBtns.forEach((b,i)=>{const r=records.find(x=>x.slot===i+1);b.classList.toggle('ws-filled',!!r);b.replaceChildren();if(r?.image){const img=el('img');img.src=r.image;img.alt=r.name;b.append(img);}else if(r)b.append(icon('hanger'));else b.append(document.createTextNode('+'));b.append(el('small','',String(i+1)));b.title=r?.name||'Boş kombin alanı';});});
const sel='button[data-chest-id],button[data-neon-id],button[data-style],button[data-product-id],button[data-eye],button[data-brow],button[data-top],button[data-bottom],button[data-shoe],button[data-access],button[data-color],button[data-iris],button[data-bg],button[data-expression],button[data-face],.outfit-grid button,.options button,.colors button';
const cardName=b=>b?.textContent.trim()||b?.title||'Ürün';
const accKey=b=>b.dataset.accessGroup||(male?b.dataset.access:'')||'other';
function cards(){return [...(section(active())?.querySelectorAll(sel)||[])].filter(b=>!b.closest('[hidden]'));}
function accessoryRemoval(button){
 const kind=button&&accKey(button);
 if(!kind||kind==='other'||(male?button.dataset.item:button.dataset.access)==='none')return null;
 return cards().find(candidate=>!candidate.disabled&&accKey(candidate)===kind&&(male?candidate.dataset.item:candidate.dataset.access)==='none')||null;
}
let infoButton=null,infoImage='',infoSwatch='',infoInitialized=false;
function setPressed(node,value){const next=String(value);if(node.getAttribute('aria-pressed')!==next)node.setAttribute('aria-pressed',next);}
function showInfo(){
 if(!selected||!cards().includes(selected)||selected.classList.contains('ws-filtered'))selected=cards().find(b=>!b.classList.contains('ws-filtered')&&!b.disabled&&b.getAttribute('aria-pressed')==='true')||null;
 const img=selected?.querySelector('img'),sw=selected?.querySelector('.swatch'),src=img?.src||'',swatch=sw?.outerHTML||'';
 const changed=!infoInitialized||infoButton!==selected||infoImage!==src||infoSwatch!==swatch;
 infoInitialized=true;infoButton=selected;infoImage=src;infoSwatch=swatch;
 if(changed)art.replaceChildren();
 if(!selected){
  if(changed)art.append(icon('hanger'));
  itemName.textContent='Ürün seç';
  itemStatus.textContent='';
  use.disabled=true;
  label(use,'check','Giy');
  return;
 }
 if(changed){if(src){const c=el('img');c.decoding='async';c.src=src;c.alt='';art.append(c);}else if(sw)art.append(sw.cloneNode());else art.append(icon('check'));}
 const worn=selected.getAttribute('aria-pressed')==='true';
 const removable=worn&&accessoryRemoval(selected);
 itemName.textContent=cardName(selected);
 itemStatus.textContent=selected.disabled?'Gardırobunda bulunmuyor':worn?'Karakterinde kullanılıyor':'Kullanılabilir';
 use.disabled=selected.disabled||(worn&&!removable);
 label(use,removable?'reset':'check',removable?'Çıkar':worn?'Giyili':(selected.matches('[data-color],[data-iris],[data-bg]')?'Uygula':'Giy'));
}
use.onclick=()=>{if(selected&&!selected.disabled){const target=selected.getAttribute('aria-pressed')==='true'?accessoryRemoval(selected):selected;target?.click();}};

const rarityOrder=['Standart','Yaygın','Nadir','Epik','Efsanevi','Mitik'];
const attributes={style:'av_hair',eye:'av_eye',brow:'av_brow',expression:'av_expression',top:'av_top',bottom:'av_bottom',shoe:'av_shoes'};
let catalogState='idle',catalogById=new Map(),catalogByOption=new Map(),availableIds=new Set(),recentIds=new Set();
function catalogItem(button){
 const data=button.dataset;
 if(data.productId||data.chestId||data.neonId)return catalogById.get(data.productId||data.chestId||data.neonId);
 if(data.access&&data.item)return catalogByOption.get('av_'+data.access+':'+data.item);
 for(const [key,slot] of Object.entries(attributes))if(data[key]!==undefined)return catalogByOption.get(slot+':'+data[key]);
}
function receiveCatalog(data){
 if(data&&data.character!==character)return;
 catalogState=data?.state??'idle';
 if(catalogState==='ready'&&(!Array.isArray(data.items)||!Array.isArray(data.available)))catalogState='error';
 const items=catalogState==='ready'?data.items:[];
 catalogById=new Map(items.map(item=>[item.id,item]));
 catalogByOption=new Map(items.map(item=>[item.slot+':'+item.key,item]));
 availableIds=new Set(catalogState==='ready'?data.available:[]);
 recentIds=new Set(catalogState==='ready'&&Array.isArray(data.recent)?data.recent:[]);
 const previous=rarity.value;
 const values=new Set(items.map(item=>item.rarity));
 rarity.replaceChildren(new Option('Tüm nadirlikler',''),...rarityOrder.filter(value=>values.has(value)).map(value=>new Option(value,value)));
 if(values.has(previous))rarity.value=previous;
 rarity.disabled=recent.disabled=catalogState!=='ready';
 if(recent.disabled)recent.checked=false;
 filtersOnly();
}
function filtersOnly(){
 const term=search.value.trim().toLocaleLowerCase('tr'),g=group(active());
 let count=0;
 for(const button of cards()){
  for(const img of button.querySelectorAll('img')){if(!img.hasAttribute('loading'))img.loading='lazy';if(!img.hasAttribute('decoding'))img.decoding='async';}
  const item=catalogItem(button);
  const yes=(!term||cardName(button).toLocaleLowerCase('tr').includes(term))
   &&(owned.value==='all'||(item?availableIds.has(item.id):!button.disabled))
   &&(!rarity.value||item?.rarity===rarity.value)
   &&(!recent.checked||(item&&recentIds.has(item.id)))
   &&(g!=='access'||acc==='all'||accKey(button)===acc);
  button.classList.toggle('ws-filtered',!yes);
  if(yes)count++;
 }
 heading.textContent=(g==='access'?'Aksesuar':names[key(active())]?.[0]||active().textContent.trim())+' · '+count+' model';
 const statusText=catalogState==='loading'?'Ürün bilgileri yükleniyor…':catalogState==='error'?'Ürün bilgileri yüklenemedi. Sayfayı yenileyip tekrar dene.':count===0?'Bu filtrelerle eşleşen ürün yok.':'';
 if(catalogStatus.textContent!==statusText)catalogStatus.textContent=statusText;
 if(catalogStatus.hidden===Boolean(statusText))catalogStatus.hidden=!statusText;
 showInfo();
}
function sync(){motionDirty=true;const t=active(),g=group(t);remembered.set(g,t);for(const [k,b] of railButtons)setPressed(b,k===g);for(const b of all)b.classList.toggle('ws-other',group(b)!==g);sub.classList.toggle('ws-access',g==='access');if(g!==lastGroup){acc='all';selected=null;lastGroup=g;}if(g==='access'){const options=[['all','Tümü','grid'],['glasses','Gözlük','access'],['ear','Küpe','spark'],['neck','Kolye','hanger'],['wrist','Bileklik','access']].filter(([k])=>k==='all'||cards().some(b=>accKey(b)===k));const sig=options.map(x=>x[0]).join();if(accessTabs.dataset.sig!==sig){accessTabs.dataset.sig=sig;accessTabs.replaceChildren();for(const [k,t,ic] of options){const b=label(el('button',''),ic,t);b.type='button';b.dataset.acc=k;b.onclick=()=>{acc=k;selected=null;sync();};accessTabs.append(b);}}for(const b of accessTabs.children)setPressed(b,b.dataset.acc===acc);}filtersOnly();}
search.addEventListener('input',filtersOnly);owned.addEventListener('change',filtersOnly);rarity.addEventListener('change',filtersOnly);recent.addEventListener('change',filtersOnly);window.addEventListener('kekip:wardrobe-catalog',event=>receiveCatalog(event.detail));quick.onclick=()=>{quick.setAttribute('aria-pressed','true');detailed.setAttribute('aria-pressed','false');document.documentElement.classList.remove('ws-detailed');};detailed.onclick=()=>{quick.setAttribute('aria-pressed','false');detailed.setAttribute('aria-pressed','true');document.documentElement.classList.add('ws-detailed');};
tabs.addEventListener('click',()=>{search.value='';rarity.value='';recent.checked=false;selected=null;content.scrollTop=0;schedule();});content.addEventListener('click',e=>{const b=e.target.closest('button');if(cards().includes(b)){selected=b;schedule();}});
let queued=false;function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;sync();});}
new MutationObserver(records=>{if(records.some(r=>r.target!==catalogStatus&&!catalogStatus.contains(r.target)))schedule();}).observe(content,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','hidden','disabled']});new MutationObserver(schedule).observe(tabs,{subtree:true,attributes:true,attributeFilter:['aria-pressed','aria-selected']});
const flowStyle=el('style');flowStyle.textContent="html.ws-studio.ws-flow{height:auto!important;overflow-y:auto!important;overflow-x:clip!important}\nhtml.ws-studio.ws-flow body[data-kp-layout=wardrobe],html.ws-studio.ws-flow body[data-kp-layout=wardrobe] main{height:auto!important;min-height:100svh!important;max-height:none!important;overflow:visible!important}\nhtml.ws-studio.ws-flow body[data-kp-layout=wardrobe] main>.layout{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto auto!important;flex:0 0 auto!important;overflow:visible!important}\nhtml.ws-studio.ws-flow body[data-kp-layout=wardrobe] .layout>.panel{grid-column:auto!important;grid-row:auto!important;overflow:visible!important}\nhtml.ws-studio.ws-flow .ws-stage-area{height:clamp(180px,32svh,310px)!important;flex:0 0 auto!important}\nhtml.ws-studio.ws-flow .ws-frame,html.ws-studio.ws-flow .ws-work,html.ws-studio.ws-flow .ws-work>.category-content{flex:0 0 auto!important;height:auto!important;max-height:none!important;overflow:visible!important}\nhtml.ws-studio.ws-flow .ws-work>.category-content>:not([hidden]),html.ws-studio.ws-flow #access-section{max-height:none!important;overflow:visible!important}\nhtml.ws-studio.ws-flow .ws-rail{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));align-self:stretch;gap:4px}\nhtml.ws-studio.ws-flow .ws-rail button{min-width:0;min-height:44px;justify-content:center;padding:5px;flex-direction:column;font-size:11px}\nhtml.ws-studio.ws-flow .ws-bottom{flex-wrap:wrap;position:static!important}\nhtml.ws-studio .category-content button.ws-filtered,html.ws-studio .category-content button[hidden]{display:none!important}\nhtml.ws-studio .category-content :is(.options,.outfit-grid,.colors)>button{min-width:0;overflow-wrap:anywhere}\n";document.head.append(flowStyle);
const visualStyle=el('style');visualStyle.textContent="\n/* 8.0.9.2: scoped studio visual refinement */\nhtml.ws-studio .ws-title h1{font-weight:850;letter-spacing:-.035em}\nhtml.ws-studio .ws-rail button{border-radius:10px;transition:background .15s,border-color .15s}\nhtml.ws-studio .ws-rail button:hover{background:#39264d;border-color:#8055a8}\nhtml.ws-studio .ws-rail button[aria-pressed=true]{box-shadow:inset 3px 0 #e5b6ff!important}\nhtml.ws-studio .ws-stage-area{background:radial-gradient(ellipse at 50% 75%,#9b59d524,transparent 65%);border-radius:16px}\nhtml.ws-studio .ws-ring{opacity:.48;box-shadow:0 0 18px #a14df455}\nhtml.ws-studio .ws-plinth{opacity:.65}\nhtml.ws-studio .category-content :is(.options,.outfit-grid,.colors)>button{background:linear-gradient(155deg,#30223f,#1d152b)!important;border-color:#624780!important;justify-content:flex-start;gap:7px;transition:border-color .15s,background .15s}\nhtml.ws-studio .category-content :is(.options,.outfit-grid)>button img{height:76px!important;max-width:100%;border-radius:7px;background:radial-gradient(ellipse,#a67bd21c,transparent 75%)}\nhtml.ws-studio .category-content :is(.options,.outfit-grid)>button span{line-height:1.3;max-width:100%;overflow-wrap:anywhere}\nhtml.ws-studio .category-content :is(.options,.outfit-grid,.colors)>button:not(:disabled):hover{border-color:#d1a1ff!important}\nhtml.ws-studio .category-content :is(.options,.outfit-grid,.colors)>button[aria-pressed=true]{border-color:#e6b3ff!important;background:linear-gradient(145deg,#51346d,#302044)!important}\nhtml.ws-studio .category-content button:focus-visible,html.ws-studio .ws-rail button:focus-visible{outline:2px solid #e5c4ff;outline-offset:2px}\nhtml.ws-studio .ws-selection{border-color:#79539b}\nhtml.ws-studio .ws-action[data-ws-action=save]:not(:disabled){background:linear-gradient(135deg,#a46ce1,#6534a4)!important;border-color:#dfb2ff!important;color:#fff!important}\nhtml.ws-studio .ws-action[data-ws-action=dice]{background:#34234a!important;border-color:#7955a3!important}\nhtml.ws-studio .ws-flow .ws-filters{min-width:0}\nhtml.ws-studio.ws-flow .ws-filters{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}\nhtml.ws-studio.ws-flow .ws-heading{grid-column:1/-1}\nhtml.ws-studio.ws-flow :is(.ws-search,.ws-owned,.ws-rarity){width:100%;min-width:0}\n@media(max-width:540px){html.ws-studio .category-content :is(.options,.outfit-grid)>button img{height:66px!important}html.ws-studio .category-content :is(.options,.outfit-grid)>button{min-height:100px!important}html.ws-studio .ws-rail button{font-size:11px!important}html.ws-studio .ws-action[data-ws-action=save]{font-weight:800}}\n@media(prefers-reduced-motion:reduce){html.ws-studio .ws-rail button,html.ws-studio .category-content button{transition:none!important}}\n";document.head.append(visualStyle);
document.documentElement.classList.add('ws-studio');sync();receiveCatalog(window.kekipWardrobeCatalog);
})();