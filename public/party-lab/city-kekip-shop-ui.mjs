/* KEKIP Mağaza — empty real catalog until compatible cosmetics are produced.
   Read-only wallet; no purchases, fake prices or legacy avatar assets. */
export const SHOP_CATEGORIES=Object.freeze([
 {id:'all',name:'Tümü',icon:'grid'},
 {id:'hair',name:'Saç',icon:'hair'},
 {id:'face',name:'Göz ve kaş',icon:'face'},
 {id:'tops',name:'Üst giyim',icon:'shirt'},
 {id:'bottoms',name:'Alt giyim',icon:'pants'},
 {id:'shoes',name:'Ayakkabı',icon:'shoe'},
 {id:'accessories',name:'Aksesuar',icon:'gem'}
]);
export const SHOP_CATALOG=Object.freeze([]);
export function shopProducts(category,character){return SHOP_CATALOG.filter(p=>(category==='all'||p.category===category)&&(p.character==='both'||p.character===character));}
const art={
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 hair:'<path d="M5 17V10a7 7 0 0 1 14 0v7l-3 2v-7c-4 0-6-2-7-4v11z"/>',
 face:'<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 shirt:'<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4c0 4-8 4-8 0Z"/>',
 pants:'<path d="M6 3h12l2 18h-6l-2-12-2 12H4z"/>',
 shoe:'<path d="M3 8h6l4 7 7 2a2 2 0 0 1 1 4H3zM3 17h8"/>',
 gem:'<path d="m7 3-5 6 10 12L22 9l-5-6zM2 9h20M7 3l5 18 5-18"/>',
 bag:'<path d="M4 8h16l1 13H3zM8 9V6a4 4 0 0 1 8 0v3"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="m9 7 0 10m6-10-6 5 6 5"/>'
};
const css=`
#kekipFashionShop{box-sizing:border-box;width:min(1050px,calc(100vw - 30px));max-height:calc(100dvh - 26px);padding:0;margin:auto;border:2px solid #e7c99d;border-radius:24px;background:radial-gradient(ellipse at 10% 100%,#e3cbee,transparent 36%),linear-gradient(145deg,#fff6ee,#f2e4f0 70%,#e8d7f0);color:#43284d;font:500 14px/1.4 system-ui,sans-serif;overflow:auto;box-shadow:0 24px 85px #10091ca8,inset 0 0 0 2px #fff8;color-scheme:light}
#kekipFashionShop::backdrop{background:#171025b8;backdrop-filter:blur(5px)}
#kekipFashionShop *{box-sizing:border-box}
#kekipFashionShop [hidden]{display:none!important}
#kekipFashionShop button{font:650 14px/1.25 system-ui;color:inherit;cursor:pointer;min-height:44px}
#kekipFashionShop button:focus-visible,#kekipFashionShop canvas:focus-visible{outline:3px solid #9b67cf;outline-offset:2px}
#kekipFashionShop svg{width:20px;height:20px;display:block;stroke:currentColor;fill:none;stroke-width:1.65;stroke-linejoin:round;stroke-linecap:round}
#kekipFashionShop .kf-head{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 24px;color:#fff7e9;background:radial-gradient(ellipse at 10% 0,#ad82c8b0,transparent 44%),linear-gradient(115deg,#634278,#3e2757 56%,#75508d);border-bottom:2px solid #e7c99d;overflow:hidden}
#kekipFashionShop .kf-head:before{content:'';position:absolute;width:280px;height:180px;left:-90px;top:-130px;transform:rotate(-18deg);border:1px solid #f7d7ad75;border-radius:50%;box-shadow:0 18px 0 12px #c4a2df20;pointer-events:none}
#kekipFashionShop .kf-brand{font-size:10px;letter-spacing:.2em;color:#efcfaa;font-weight:700}
#kekipFashionShop h2{font:700 clamp(22px,3vw,33px)/1.1 Georgia,serif;letter-spacing:-.025em;margin:3px 0 0;text-shadow:0 2px 5px #29163c66}
#kekipFashionShop .kf-head-actions{display:flex;align-items:center;gap:10px;z-index:1}
#kekipFashionShop .kf-wallet{display:flex;align-items:center;gap:8px;padding:9px 14px;border:1px solid #dfc3e5;border-radius:999px;background:#301a4c40;color:#fff3db;white-space:nowrap}
#kekipFashionShop .kf-wallet svg{color:#f5d49b}
#kekipFashionShop .kf-close{display:grid;place-items:center;width:44px;height:44px;padding:0;border:1px solid #d7b8e477;border-radius:12px;background:#ffffff12;color:#fff3ef}
#kekipFashionShop .kf-body{display:grid;grid-template-columns:minmax(220px,.68fr) minmax(0,1fr);gap:22px;padding:22px;min-height:455px}
#kekipFashionShop .kf-preview{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;gap:8px}
#kekipFashionShop .kf-stage{position:relative;width:100%;max-width:350px;aspect-ratio:.84;isolation:isolate;overflow:hidden;border:2px solid #e9cba3;border-radius:48% 48% 20px 20px / 32% 32% 20px 20px;background:radial-gradient(ellipse at 50% 25%,#f2d9fd,#ad87ce 55%,#73568f);box-shadow:inset 0 0 0 3px #fff4e63b,inset 0 -18px 65px #4f306c55,0 9px 20px #684f8429}
#kekipFashionShop .kf-stage:before{content:'';position:absolute;inset:12px 12px 14%;border:1px solid #fff3d8a8;border-radius:inherit;background:repeating-linear-gradient(90deg,transparent 0 23%,#fff3d820 24%,transparent 25%);z-index:-1}
#kekipFashionShop .kf-stage:after{content:'';position:absolute;left:12%;right:12%;bottom:9%;height:13%;border-radius:50%;background:linear-gradient(#f6e5ff,#ac82cc 56%,#80609e);border:2px solid #f6d9a5;box-shadow:0 6px 0 #765195,0 9px 18px #46285f70,0 0 26px #ffe6c96b;z-index:-1}
#kekipFashionShop .kf-spark{position:absolute;font:24px Georgia,serif;color:#fff6d9;text-shadow:0 0 12px #fff;pointer-events:none;z-index:0}
#kekipFashionShop .kf-spark:nth-child(1){left:16%;top:31%}#kekipFashionShop .kf-spark:nth-child(2){right:15%;top:20%;font-size:18px}#kekipFashionShop .kf-spark:nth-child(3){right:12%;top:56%;font-size:13px}
#kekipFashionShop .kf-stage canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;touch-action:none;cursor:grab;z-index:1}
#kekipFashionShop .kf-caption{text-align:center}
#kekipFashionShop .kf-caption strong{font:700 19px Georgia,serif}
#kekipFashionShop .kf-muted{font-size:12px;color:#786482;margin:3px 0}
#kekipFashionShop .kf-main{min-width:0;display:flex;flex-direction:column;gap:13px}
#kekipFashionShop .kf-nav{display:flex;gap:6px;overflow-x:auto;padding:3px 1px 7px;scrollbar-width:thin}
#kekipFashionShop .kf-nav button{flex:none;white-space:nowrap;border:1px solid #decee3;border-radius:999px;background:linear-gradient(#fffaf5,#eadcec);padding:9px 14px;box-shadow:0 2px 4px #7a5a8915}
#kekipFashionShop .kf-nav button[aria-pressed=true]{background:linear-gradient(#b581d6,#8050a7);border-color:#e1bde7;color:#fff8f1;box-shadow:0 3px 9px #9a62c34d,inset 0 1px #ffffff70}
#kekipFashionShop .kf-section-title{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
#kekipFashionShop .kf-section-title h3{font:700 21px Georgia,serif;margin:0}
#kekipFashionShop .kf-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-content:start;gap:10px}
#kekipFashionShop .kf-card{min-width:0;display:flex;flex-direction:column;gap:7px;align-items:center;padding:9px;border:2px solid var(--rarity,#dac9df);border-radius:16px;background:linear-gradient(#fcf7f5,#f1e3ee);box-shadow:0 3px 8px #69467915}
#kekipFashionShop .kf-card[aria-pressed=true]{outline:2px solid #ad76ce;outline-offset:1px;background:#ead7f4}
#kekipFashionShop .kf-card img{width:100%;aspect-ratio:1;object-fit:contain;border-radius:10px;background:radial-gradient(#fff8f5,#dbc6eb)}
#kekipFashionShop .kf-card strong{max-width:100%;overflow-wrap:anywhere;font-size:13px}
#kekipFashionShop .kf-price{font-size:12px;background:#e4d2ea;padding:4px 9px;border-radius:999px}
#kekipFashionShop .kf-empty{grid-column:1/-1;min-height:240px;display:grid;place-content:center;justify-items:center;text-align:center;padding:25px;border:1px solid #e6d3e7;border-radius:20px;background:radial-gradient(ellipse at 50% 30%,#fff9f3,#ead9ee);box-shadow:inset 0 0 0 3px #ffffff52}
#kekipFashionShop .kf-empty svg{width:44px;height:44px;color:#ad82c5;margin-bottom:12px}
#kekipFashionShop .kf-empty strong{font:700 20px Georgia,serif}
#kekipFashionShop .kf-empty p{max-width:270px;line-height:1.65}
#kekipFashionShop .kf-foot{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:14px 22px;border-top:1px solid #dbc3df;background:#fffbf440}
#kekipFashionShop .kf-merchant{display:flex;align-items:center;gap:9px;min-width:0}
#kekipFashionShop .kf-merchant img{width:36px;height:45px;object-fit:contain;background:#e7d5ee;border-radius:10px}
#kekipFashionShop .kf-merchant strong{font-size:13px}
#kekipFashionShop .kf-buy{display:flex;align-items:center;justify-content:center;gap:8px;flex:none;min-width:164px;padding:11px 23px;border:1px solid #d6b37e;border-radius:999px;background:linear-gradient(#ba85da,#76449a);color:#fff9f2;box-shadow:0 4px 10px #7a4c9c38,inset 0 1px #ffffff80}
#kekipFashionShop .kf-buy:disabled{opacity:.53;cursor:not-allowed;box-shadow:none}
@media(max-width:760px){
 #kekipFashionShop .kf-body{grid-template-columns:minmax(150px,.72fr) minmax(0,1fr);gap:12px;padding:14px;min-height:0}
 #kekipFashionShop .kf-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 #kekipFashionShop .kf-head{padding:14px}
 #kekipFashionShop .kf-nav button{padding:8px 12px;font-size:12px}
}
@media(max-width:500px){
 #kekipFashionShop{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);border-radius:17px}
 #kekipFashionShop .kf-head{padding:11px 12px;gap:5px}
 #kekipFashionShop h2{font-size:20px}
 #kekipFashionShop .kf-head-actions{gap:5px}
 #kekipFashionShop .kf-wallet{font-size:12px;padding:7px;gap:4px}
 #kekipFashionShop .kf-wallet svg{width:15px;height:15px}
 #kekipFashionShop .kf-close{width:40px;height:40px;min-height:40px}
 #kekipFashionShop .kf-body{display:flex;flex-direction:column;padding:12px;gap:9px}
 #kekipFashionShop .kf-stage{width:min(180px,52vw);max-height:205px}
 #kekipFashionShop .kf-preview{gap:4px}
 #kekipFashionShop .kf-caption strong{font-size:15px}
 #kekipFashionShop .kf-caption .kf-muted{font-size:11px}
 #kekipFashionShop .kf-main{gap:8px}
 #kekipFashionShop .kf-empty{min-height:125px;padding:14px}
 #kekipFashionShop .kf-empty svg{width:30px;height:30px;margin-bottom:5px}
 #kekipFashionShop .kf-empty strong{font-size:17px}
 #kekipFashionShop .kf-foot{position:sticky;bottom:0;padding:9px 12px;background:#f7eaf2;gap:8px}
 #kekipFashionShop .kf-buy{min-width:110px;padding:10px 12px;font-size:13px}
 #kekipFashionShop .kf-merchant img{width:27px;height:35px}
 #kekipFashionShop .kf-merchant .kf-muted{font-size:10px}
}
`;
const el=(tag,cls='',value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
const icon=id=>{const e=el('span');e.setAttribute('aria-hidden','true');e.innerHTML='<svg viewBox="0 0 24 24">'+art[id]+'</svg>';return e;};
const btn=(label,fn)=>{const b=el('button');b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;return b;};
export function createKekipShopUI({canOpen=()=>true,onOpen=()=>{},onClose=()=>{},getCharacter=()=> 'gece',useFaceCore=()=>false,drawAvatar=()=>false,previewProduct=()=>false,request=async()=>{const r=await fetch('/api/city/inventory?view=slots&limit=1&offset=0',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('Cüzdan yüklenemedi');return r.json();}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='kekipFashionShop';dialog.setAttribute('aria-labelledby','kekipFashionTitle');
 const head=el('div','kf-head'),brand=el('div'),title=el('h2','','KEKIP Mağaza');title.id='kekipFashionTitle';brand.append(el('div','kf-brand','KEKIP CITY / MODA'),title);
 const actions=el('div','kf-head-actions'),wallet=el('div','kf-wallet'),amount=el('strong','','— KC');wallet.append(icon('coin'),amount);wallet.setAttribute('aria-label','Cüzdan');amount.setAttribute('aria-live','polite');
 const close=btn('Kapat',()=>dialog.close());close.className='kf-close';close.append(icon('close'));actions.append(wallet,close);head.append(brand,actions);
 const body=el('div','kf-body'),nav=el('nav','kf-nav'),main=el('section','kf-main'),heading=el('h3'),count=el('p','kf-muted'),grid=el('div','kf-grid');nav.setAttribute('aria-label','Kozmetik kategorileri');const titleGroup=el('div','kf-section-title');titleGroup.append(heading,count);main.append(nav,titleGroup,grid);
 const preview=el('aside','kf-preview'),stage=el('div','kf-stage'),canvas=el('canvas'),caption=el('div','kf-caption'),name=el('strong'),detail=el('p','kf-muted','Döndürmek için sürükle'),status=el('p','kf-muted');canvas.width=384;canvas.height=384;canvas.tabIndex=0;canvas.setAttribute('aria-label','Karakter önizlemesi; sürükleyerek veya sağ ve sol oklarla döndür.');status.setAttribute('aria-live','polite');for(let i=0;i<3;i++)stage.append(el('span','kf-spark','✦'));stage.append(canvas);caption.append(name,detail,status);preview.append(stage,caption);body.append(preview,main);
 const seller=el('div','kf-merchant'),portrait=el('img');portrait.src='./city-art/kekip-shop-modern/seller.png';portrait.alt='';const speech=el('div');speech.append(el('strong','','KEKIP Mağaza'),el('p','kf-muted','Yeni koleksiyon hazırlanıyor.'));seller.append(portrait,speech);
 const foot=el('div','kf-foot'),buy=btn('Satın Al',()=>{});buy.className='kf-buy';buy.disabled=true;buy.append(icon('bag'),el('span','','Satın Al'));foot.append(seller,buy);
 dialog.append(head,body,foot);document.body.append(dialog);
 let category='all',seq=0,raf=0,lastPreview=-Infinity,selectedProduct=null;
 let turntable=null,turnJob=null,angle=0,dirty=true,drag=null,turnError=false;
 const rarityColors={common:'#d6c6d9',rare:'#8db5cf',epic:'#b185d7',legendary:'#d9ad64',mythic:'#e891b7'};
 function render(){
  const ch=getCharacter()==='golge'?'golge':'gece',cat=SHOP_CATEGORIES.find(c=>c.id===category)||SHOP_CATEGORIES[0],products=shopProducts(cat.id,ch);
  name.textContent=ch==='golge'?'Gölge':'Gece';heading.textContent=cat.name;count.textContent=products.length+' ürün';
  if(!products.includes(selectedProduct)){selectedProduct=null;previewProduct(null);}
  nav.replaceChildren();for(const c of SHOP_CATEGORIES){const b=btn(c.name,()=>{category=c.id;render();});b.textContent=c.name;b.setAttribute('aria-pressed',String(c.id===cat.id));nav.append(b);}
  nav.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
  grid.replaceChildren();
  if(!products.length){const empty=el('div','kf-empty');empty.append(icon(cat.id==='all'?'bag':cat.icon),el('strong','','Yeni koleksiyon yakında'),el('p','kf-muted','Bu kategoride henüz satışa hazır ürün bulunmuyor.'));grid.append(empty);}
  for(const p of products){const card=btn(p.name,()=>{selectedProduct=p;previewProduct(p);render();lastPreview=-Infinity;});card.className='kf-card';card.style.setProperty('--rarity',rarityColors[p.rarity]||rarityColors.common);card.setAttribute('aria-pressed',String(p===selectedProduct));if(p.image){const img=el('img');img.src=p.image;img.alt='';card.append(img);}card.append(el('strong','',p.name),el('span','kf-price',p.price.toLocaleString('tr-TR')+' KC'));grid.append(card);}
  buy.disabled=true;
 }
 function stopTurntable(){
  const job=turnJob;turnJob=null;if(job){clearTimeout(job.timeout);job.controller.abort();}
  turntable?.dispose();turntable=null;drag=null;
 }
 function startTurntable(){
  if(!dialog.open||turntable||turnJob)return;
  turnError=false;const controller=new AbortController(),job={controller,timeout:0};turnJob=job;
  job.timeout=setTimeout(()=>{if(turnJob===job){turnJob=null;controller.abort();turnError=true;dirty=true;}},30000);
  import('./city-kekip-shop-preview.mjs?v=2').then(({createShopTurntable})=>createShopTurntable({character:getCharacter(),faceCore:useFaceCore(),signal:controller.signal})).then(view=>{
   if(turnJob!==job||!dialog.open||controller.signal.aborted){view.dispose();return;}
   turntable=view;dirty=true;
  }).catch(()=>{if(turnJob===job){turnError=true;dirty=true;}}).finally(()=>{clearTimeout(job.timeout);if(turnJob===job)turnJob=null;});
 }
 function rotate(delta){angle=(angle+delta)%(Math.PI*2);dirty=true;startTurntable();}
 canvas.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX};try{canvas.setPointerCapture(e.pointerId);}catch{}startTurntable();});
 canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;rotate((drag.x-e.clientX)*.018);drag.x=e.clientX;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();rotate(e.key==='ArrowLeft'?-.24:.24);}});
 function tick(now=performance.now()){
  if(!dialog.open)return;
  if(now-lastPreview>=66&&(dirty||!turntable)){
   lastPreview=now;dirty=false;const g=canvas.getContext('2d');let ok=false;
   if(turntable){
    try{ok=turntable.draw(g,angle);}catch{}
    if(!ok){turntable.dispose();turntable=null;turnError=true;}
   }
   if(!ok){try{g.clearRect(0,0,384,384);ok=drawAvatar(g,0,0,384,384);}catch{}}
   const message=turnJob?'360° önizleme hazırlanıyor…':turnError?'Döndürme yüklenemedi. Tekrar sürükle.':ok?'':'Karakter hazırlanıyor…';
   if(status.textContent!==message)status.textContent=message;
  }
  raf=requestAnimationFrame(tick);
 }
 async function loadWallet(){const id=++seq;amount.textContent='— KC';try{const data=await request();if(id!==seq||!dialog.open)return;if(typeof data.balance!=='number'||!Number.isFinite(data.balance))throw Error('Bakiye yok');amount.textContent=data.balance.toLocaleString('tr-TR')+' KC';}catch{if(id===seq&&dialog.open)amount.textContent='KC —';}}
 function open(initial='all'){if(dialog.open||!canOpen())return false;category=SHOP_CATEGORIES.some(c=>c.id===initial)?initial:'all';selectedProduct=null;angle=0;dirty=true;turnError=false;stopTurntable();dialog.showModal();render();onOpen();loadWallet();lastPreview=-Infinity;tick();return true;}
 dialog.addEventListener('close',()=>{seq++;cancelAnimationFrame(raf);raf=0;stopTurntable();selectedProduct=null;previewProduct(null);onClose();});
 addEventListener('pagehide',()=>{if(dialog.open)dialog.close();else stopTurntable();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return Object.freeze({open,close:()=>dialog.close(),get isOpen(){return dialog.open;}});
}
