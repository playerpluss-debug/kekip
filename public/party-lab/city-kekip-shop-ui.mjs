/* KEKIP Mağaza — real server-backed furniture catalog alongside the existing fashion section. */
export const SHOP_CATEGORIES=Object.freeze([
 {id:'all',name:'Tümü',icon:'grid'},
 {id:'sets',name:'Koleksiyonlar',icon:'gem'},
 {id:'new-collections',name:'Yeni koleksiyonlar',icon:'gem'},
 {id:'hair',name:'Saç',icon:'hair'},
 {id:'face',name:'Göz ve kaş',icon:'face'},
 {id:'tops',name:'Üst giyim',icon:'shirt'},
 {id:'bottoms',name:'Alt giyim',icon:'pants'},
 {id:'shoes',name:'Ayakkabı',icon:'shoe'},
 {id:'accessories',name:'Aksesuar',icon:'gem'}
]);
import {createFaceThumbnailQueue,faceThumbnail} from './face-thumbnail-queue.mjs?v=1';
import {COLLECTION_PREVIEWS} from './avatar-collection-preview.mjs?v=city-market-01';
import {NEW_COLLECTIONS} from './avatar-new-collection-catalog.mjs?v=1';
import {FACE_PRODUCTS} from './avatar-face-catalog.mjs?v=1';
import {COSMETIC_PRODUCTS} from './avatar-premium-catalog.mjs?v=city-market-01';
const fashionCategory={hair:'hair',top:'tops',bottom:'bottoms',skirt:'bottoms',shoes:'shoes',hat:'accessories',glasses:'accessories',earrings:'accessories',clip:'accessories',neck:'accessories',gloves:'accessories'};
export const SHOP_CATALOG=Object.freeze(COSMETIC_PRODUCTS.filter(p=>fashionCategory[p.slot]).map(p=>Object.freeze({...p,name:p.label,category:fashionCategory[p.slot],price:null,saleEnabled:false})));
export const HOME_SHOP_CATEGORIES=Object.freeze([
 {id:'home-all',name:'Tümü',icon:'grid'},
 {id:'Oturma',name:'Oturma',icon:'sofa'},
 {id:'Yatak odası',name:'Yatak odası',icon:'bed'},
 {id:'Depolama',name:'Depolama',icon:'shelf'},
 {id:'Çalışma',name:'Çalışma',icon:'desk'},
 {id:'Aydınlatma',name:'Aydınlatma',icon:'lamp'},
 {id:'Bitki',name:'Bitkiler',icon:'plant'},
 {id:'Halı',name:'Halılar',icon:'rug'}
]);
export function furnitureProducts(catalog,category='home-all'){return (Array.isArray(catalog)?catalog:[]).filter(p=>typeof p?.id==='string'&&typeof p.name==='string'&&Number.isSafeInteger(p.price)&&p.price>0&&HOME_SHOP_CATEGORIES.some(c=>c.id===p.category)&&(category==='home-all'||p.category===category))}
async function homeRequest(action,body={}){const r=await fetch('/api/account/'+action,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||'Ev ürünleri yüklenemedi.');return data}

export const FACE_SHOP_CATALOG=Object.freeze(FACE_PRODUCTS.map(p=>Object.freeze({...p,face:true,name:p.label,category:'face',price:null})));
export function shopProducts(category,character){if(category==='new-collections'){const ids=new Set(['meadow','harbor',...NEW_COLLECTIONS.map(p=>p.id)]);return [...COLLECTION_PREVIEWS.filter(p=>p.character===character&&ids.has(p.collection)),...SHOP_CATALOG.filter(p=>p.character===character&&ids.has(p.collection))];}if(category==='sets')return COLLECTION_PREVIEWS.filter(p=>p.character===character);if(category==='face')return FACE_SHOP_CATALOG.filter(p=>p.character===character);return SHOP_CATALOG.filter(p=>(category==='all'||p.category===category)&&(p.character==='both'||p.character===character));}
const art={
 sofa:'<path d="M4 13V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v5M4 11H2v8h20v-8h-2v5H4zM5 19v2m14-2v2"/>',
 bed:'<path d="M3 20V5m0 11h18v4m0-4V9h-9v7M3 9h6v7M3 20h18"/>',
 shelf:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M9 4v5m6-5v5M9 10v5m6-5v5"/>',
 desk:'<path d="M3 8h18v4H3zM5 12v9m14-9v9M12 12v6h7"/>',
 lamp:'<path d="M8 3h8l4 10H4zM12 13v7m-5 1h10"/>',
 plant:'<path d="M6 15h12l-2 6H8zM12 15V4m0 8C5 12 4 7 4 4c5 0 8 3 8 8Zm0-3c0-4 4-6 8-6 0 4-3 7-8 7Z"/>',
 rug:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M2 7h3M2 12h3m-3 5h3m14-10h3m-3 5h3m-3 5h3M12 7l4 5-4 5-4-5z"/>',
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
#kekipFashionShop .kf-departments{display:flex;gap:8px;padding:0 0 3px}
#kekipFashionShop .kf-departments button{flex:1;display:flex;justify-content:center;align-items:center;gap:7px;min-height:40px;padding:8px;border:1px solid #cfb6dc;border-radius:12px;background:#fff7f2;font-size:13px}
#kekipFashionShop .kf-departments button[aria-pressed=true]{background:#6b4289;color:#fff4ff;border-color:#9770b6}
#kekipFashionShop .kf-home-nav{display:flex;flex-wrap:wrap;gap:5px;overflow:visible}
#kekipFashionShop .kf-home-nav button{font-size:11px;padding:6px 9px;min-height:30px}
#kekipFashionShop .kf-furniture-art{display:grid;place-items:center;width:100%;aspect-ratio:1.35;border:1px solid #d5bcdf;border-radius:10px;background:radial-gradient(ellipse at 50% 40%,#fef3ff,#d9c1e9);color:#795398}
#kekipFashionShop .kf-furniture-art svg{width:44%;height:auto;stroke-width:1.25}
#kekipFashionShop .kf-furniture-stage{position:absolute;inset:0;z-index:1;display:grid;place-content:center;justify-items:center;gap:8px;color:#fff4ea;text-shadow:0 1px 4px #503363}
#kekipFashionShop .kf-furniture-stage svg{width:105px;height:105px;stroke-width:1.2;filter:drop-shadow(0 4px 8px #50336366)}
#kekipFashionShop .kf-furniture-stage small{font-size:11px;color:#fff1ed}
#kekipFashionShop .kf-pager{display:flex;justify-content:center;align-items:center;gap:12px}
#kekipFashionShop .kf-pager button{min-width:38px;min-height:32px;border:1px solid #cbb0db;border-radius:9px;background:#f7edf7;font-size:18px;padding:0 8px}
#kekipFashionShop .kf-pager button:disabled{opacity:.4}
#kekipFashionShop .kf-owned{background:#d9ecd6;color:#3c6548}
@media(max-width:500px){#kekipFashionShop .kf-furniture-stage svg{width:66px;height:66px}#kekipFashionShop .kf-departments button{font-size:12px}#kekipFashionShop .kf-home-nav button{font-size:10px;min-height:29px}#kekipFashionShop .kf-furniture-art svg{width:37%}}
/* Keep categories and the purchase bar within the dialog rather than
   moving the scroll viewport whenever a product is selected. */
#kekipFashionShop .kf-nav{flex-wrap:wrap;overflow:visible;gap:5px}
#kekipFashionShop .kf-nav button{min-height:32px;padding:6px 10px;font-size:12px}
#kekipFashionShop .kf-card{overflow:hidden}
#kekipFashionShop .kf-stage canvas{contain:paint}
#kekipFashionShop .kf-foot{position:relative}
@media(max-width:500px){
 #kekipFashionShop .kf-nav button{font-size:10px;min-height:28px;padding:5px 8px}
 #kekipFashionShop .kf-body{min-width:0}
 #kekipFashionShop .kf-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
 #kekipFashionShop .kf-card{padding:5px;gap:4px;min-height:0}
 #kekipFashionShop .kf-card strong{font-size:10px}
 #kekipFashionShop .kf-price{font-size:10px;padding:3px 5px}
 #kekipFashionShop .kf-stage{width:min(155px,45vw);max-height:185px}
}

#kekipFashionShop .kf-card img.kf-real-thumb{aspect-ratio:1.35;object-fit:contain;border:1px solid #d5bcdf}

`;
const el=(tag,cls='',value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
const icon=id=>{const e=el('span');e.setAttribute('aria-hidden','true');e.innerHTML='<svg viewBox="0 0 24 24">'+art[id]+'</svg>';return e;};
const btn=(label,fn)=>{const b=el('button');b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;return b;};
export function createKekipShopUI({canOpen=()=>true,onOpen=()=>{},onClose=()=>{},getCharacter=()=> 'gece',drawTurntable=()=>false,drawAvatar=()=>false,previewProduct=()=>false,requestFurniture=homeRequest,requestOwnership=ch=>homeRequest('city-fashion-list',{character:ch}),requestFashionBuy=body=>homeRequest('city-fashion-buy',body),request=async()=>{const r=await fetch('/api/city/inventory?view=slots&limit=1&offset=0',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('Cüzdan yüklenemedi');return r.json();}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='kekipFashionShop';dialog.setAttribute('aria-labelledby','kekipFashionTitle');
 const head=el('div','kf-head'),brand=el('div'),title=el('h2','','KEKIP Mağaza');title.id='kekipFashionTitle';brand.append(el('div','kf-brand','KEKIP CITY / MAĞAZA'),title);
 const actions=el('div','kf-head-actions'),wallet=el('div','kf-wallet'),amount=el('strong','','— KC');wallet.append(icon('coin'),amount);wallet.setAttribute('aria-label','Cüzdan');amount.setAttribute('aria-live','polite');
 const close=btn('Kapat',()=>closeShop());close.className='kf-close';close.append(icon('close'));actions.append(wallet,close);head.append(brand,actions);
 const body=el('div','kf-body'),nav=el('nav','kf-nav'),main=el('section','kf-main'),heading=el('h3'),count=el('p','kf-muted'),grid=el('div','kf-grid');nav.setAttribute('aria-label','Ürün kategorileri');const titleGroup=el('div','kf-section-title');titleGroup.append(heading,count);
 const departments=el('div','kf-departments'),fashionTab=btn('Moda',()=>switchDepartment('fashion')),homeTab=btn('Ev ve bina',()=>switchDepartment('home'));fashionTab.append(icon('shirt'),el('span','','Moda'));homeTab.append(icon('sofa'),el('span','','Ev ve bina'));const speechTab=btn('Sohbet baloncukları',()=>switchDepartment('speech'));speechTab.append(icon('gem'),el('span','','Baloncuklar'));departments.append(fashionTab,homeTab,speechTab);
 const pager=el('div','kf-pager'),prev=btn('Önceki sayfa',()=>{page--;render()}),next=btn('Sonraki sayfa',()=>{page++;render()}),pageLabel=el('span','','1 / 1');prev.textContent='‹';next.textContent='›';pager.append(prev,pageLabel,next);pager.hidden=true;main.append(departments,nav,titleGroup,grid,pager);
 const preview=el('aside','kf-preview'),stage=el('div','kf-stage'),canvas=el('canvas'),caption=el('div','kf-caption'),name=el('strong'),detail=el('p','kf-muted','Döndürmek için sürükle'),status=el('p','kf-muted');canvas.width=384;canvas.height=384;canvas.tabIndex=0;canvas.setAttribute('aria-label','Karakter önizlemesi; sürükleyerek veya sağ ve sol oklarla döndür.');status.setAttribute('aria-live','polite');for(let i=0;i<3;i++)stage.append(el('span','kf-spark','✦'));const furnitureStage=el('div','kf-furniture-stage');furnitureStage.hidden=true;stage.append(canvas,furnitureStage);const setToggle=btn('Baş aksesuarını değiştir',()=>{if(!selectedProduct?.set||!selectedProduct.hasClip||fittingLoading)return;setVariant=setVariant==='hat'?'clip':'hat';void showFashionProduct(selectedProduct);render();});setToggle.hidden=true;setToggle.className='kf-set-toggle';caption.append(name,detail,status,setToggle);preview.append(stage,caption);body.append(preview,main);
 const seller=el('div','kf-merchant'),portrait=el('img');portrait.src='./city-art/kekip-shop-modern/seller.png';portrait.alt='';const speech=el('div');const sellerNote=el('p','kf-muted','Yeni koleksiyon hazırlanıyor.');sellerNote.setAttribute('role','status');speech.append(el('strong','','KEKIP Mağaza'),sellerNote);seller.append(portrait,speech);
 const foot=el('div','kf-foot'),buy=btn('Satın Al',()=>void (department==='speech'?purchaseSpeech():department==='home'?purchaseFurniture():purchaseFashion()));buy.className='kf-buy';buy.disabled=true;const buyLabel=el('span','','Satın Al');buy.append(icon('bag'),buyLabel);foot.append(seller,buy);
 dialog.append(head,body,foot);document.body.append(dialog);
 let category='all',department='fashion',page=0,seq=0,raf=0,lastPreview=-Infinity,selectedProduct=null,furnitureData=null,furnitureLoading=false,furnitureError='',buyBusy=false;const pageSize=6;
 let angle=0,dirty=true,drag=null,previewReady=false,setVariant='hat';
 let ownedFashion=null,fashionData=null,fashionError='',fashionNotice='',ownershipError='',ownershipLoading=false,ownershipEpoch=0;const fashionThumbs=new Map();
 function setFashionData(data,ch){
  if(data?.character!==ch||typeof data.username!=='string'||!Array.isArray(data.owned)||!Array.isArray(data.catalog)||!Number.isSafeInteger(data.balance))throw Error('Moda kataloğu doğrulanamadı.');
  const ids=new Set(shopProducts('all',ch).map(p=>p.id));
  const faceIds=new Set(shopProducts('face',ch).filter(p=>!p.starter).map(p=>p.id));
  const catalog=new Map([...data.catalog.filter(p=>p.character===ch&&ids.has(p.id)),...(Array.isArray(data.faceCatalog)?data.faceCatalog.filter(p=>p.character===ch&&faceIds.has(p.id)):[])].map(p=>[p.id,p]));
  ownedFashion=new Set([...data.owned.filter(id=>ids.has(id)),...(Array.isArray(data.faceOwned)?data.faceOwned.filter(id=>faceIds.has(id)):[])]);
  fashionData={username:data.username,character:ch,balance:data.balance,saleEnabled:data.saleEnabled===true,catalog};
  if(furnitureData)furnitureData.balance=data.balance;
  amount.textContent=data.balance.toLocaleString('tr-TR')+' KC';
 }
 function fashionOffer(p){if(p?.draft)return null;const offer=p&&fashionData?.character===p.character?fashionData.catalog.get(p.id):null;return offer&&Number.isSafeInteger(offer.priceKC)&&offer.priceKC>0?offer:null;}
 async function purchaseFashion(){
  const p=selectedProduct,offer=fashionOffer(p);
  if(p?.draft||p?.set||p?.starter||buyBusy||department!=='fashion'||!fashionData?.saleEnabled||!offer?.saleEnabled||offer.visualApproved!==true||ownedFashion?.has(p.id)||fashionData.balance<offer.priceKC)return;
  if(!window.confirm(p.name+' için '+offer.priceKC+' KC harcansın mı?'))return;
  const id=seq,ch=p.character,username=fashionData.username;buyBusy=true;fashionError='';fashionNotice='';render();
  try{
   const result=await requestFashionBuy({username,character:ch,id:p.id,expectedPrice:offer.priceKC});
   if(id!==seq||!dialog.open)return;
   setFashionData(result,ch);
   if(!ownedFashion.has(p.id))throw Error('Ürün sahipliği doğrulanamadı.');if(!result.alreadyOwned)globalThis.CityAudioEvent?.('trade.buy');
   fashionNotice=result.alreadyOwned?'Bu ürün zaten gardırobunda.':p.name+' gardırobuna eklendi.';
  }catch(e){if(id===seq&&dialog.open){fashionError=e.message||'Satın alma başarısız.';await loadOwnership();}}
  finally{buyBusy=false;if(id===seq&&dialog.open)render();}
 }
 async function loadOwnership(){
  const epoch=++ownershipEpoch,ch=getCharacter()==='golge'?'golge':'gece';
  ownedFashion=null;fashionData=null;ownershipError='';ownershipLoading=true;render();
  try{
   const data=await requestOwnership(ch);
   if(epoch!==ownershipEpoch||!dialog.open)return;
   setFashionData(data,ch);
  }catch(e){if(epoch===ownershipEpoch&&dialog.open)ownershipError='Sahiplik bilgisi alınamadı.';}
  finally{if(epoch===ownershipEpoch&&dialog.open){ownershipLoading=false;render();}}
 }
 let fitting=null,fittingAbort=null,fittingEpoch=0,fittingError='',fittingLoading=false;
 const faceThumbs=createFaceThumbnailQueue();
 function paintFaceThumb(id,url){const card=[...grid.children].find(b=>b.dataset.productId===id),old=card?.querySelector('.kf-furniture-art');if(old){const img=el('img','kf-real-thumb');img.src=url;img.alt='';img.dataset.source='live';old.replaceWith(img);}}
 function syncFaceThumbs(products){faceThumbs.update(department==='fashion'&&category==='face'?products.slice(page*pageSize,(page+1)*pageSize):[],paintFaceThumb);}
 function clearFashionPreview(){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);delete canvas.dataset.productReady;delete canvas.dataset.setVariant;++fittingEpoch;fittingAbort?.abort();fittingAbort=null;fitting?.dispose();fitting=null;fittingError='';fittingLoading=false;dirty=true;previewReady=false;}
 async function showFashionProduct(p){
  clearFashionPreview();previewProduct(p?.set||p?.draft||['rose','aviator','meadow','harbor'].includes(p?.collection)?null:p);
  if(!p)return;
  const epoch=fittingEpoch,abort=new AbortController();fittingAbort=abort;fittingLoading=true;dirty=true;
  let turntable=null;
  try{
   const {createShopTurntable}=await import('./city-kekip-shop-preview.mjs?v=city-market-01');
   if(abort.signal.aborted)return;
   turntable=await createShopTurntable({character:p.character,signal:abort.signal,faceCore:p.character==='gece'});
   await turntable.selectProduct(p.id,p.set?setVariant:'hat');
   if(epoch!==fittingEpoch||!dialog.open||department!=='fashion'){turntable.dispose();return;}
   fitting=turntable;turntable=null;dirty=true;lastPreview=-Infinity;
  }catch(e){if(epoch===fittingEpoch&&!abort.signal.aborted)fittingError='Ürün önizlemesi açılamadı.';}
  finally{turntable?.dispose();if(epoch===fittingEpoch){fittingLoading=false;setToggle.disabled=false;dirty=true;if(fittingError){canvas.getContext('2d').clearRect(0,0,384,384);status.textContent=fittingError;}}}
 }
 let speechData=null,speechLoading=false,speechError='',speechNotice='',speechEpoch=0,speechPreviewId=null,speechPreviewStart=0,speechFrameAt=-Infinity;
 const rarityColors={common:'#d6c6d9',rare:'#8db5cf',epic:'#b185d7',legendary:'#d9ad64',mythic:'#e891b7'};
 function switchDepartment(value){if(buyBusy||value===department)return;const previous=department;speechPreviewId=null;speechFrameAt=-Infinity;department=value;category=value==='home'?'home-all':'all';page=0;selectedProduct=null;clearFashionPreview();previewProduct(null);dirty=true;render();if(value==='speech')void loadSpeech();if(value==='home'&&(previous==='speech'||!furnitureData)&&!furnitureLoading)void loadFurniture();if(value==='fashion'&&(previous==='speech'||!ownedFashion)&&!ownershipLoading)void loadOwnership();}
 const defaultSpeech={id:'default',name:'Klasik',description:'Ücretsiz orijinal baloncuk',price:0,rarity:'Standart'};
 function setSpeechData(data){
  if(typeof data?.username!=='string'||!Array.isArray(data.catalog)||!Array.isArray(data.owned)||!Number.isSafeInteger(data.balance))throw Error('Baloncuk kataloğu doğrulanamadı.');
  const offers=data.catalog.filter(p=>p.slot==='chat'&&typeof p.name==='string'&&Number.isSafeInteger(p.price)&&p.price>0&&globalThis.CitySpeech?.normalizeStyle(p.id)===p.id);
  const concepts=globalThis.CitySpeech?.concepts||[],premiumIds=new Set(concepts.map(p=>p.id));
  const catalog=[defaultSpeech,...concepts.map(p=>offers.find(item=>item.id===p.id)||{...p,previewOnly:true,price:null}),...offers.filter(p=>!premiumIds.has(p.id))];
  const owned=new Set(['default',...data.owned]);const equipped=globalThis.CitySpeech?.normalizeStyle(data.equipped?.chat)||'default';
  speechData={username:data.username,catalog,owned,equipped,balance:data.balance};
  if(fashionData)fashionData.balance=data.balance;if(furnitureData)furnitureData.balance=data.balance;
  amount.textContent=data.balance.toLocaleString('tr-TR')+' KC';
 }
 async function loadSpeech(){
  const token=++speechEpoch,id=seq;speechLoading=true;speechData=null;speechError='';render();
  try{const data=await homeRequest('shop');if(token!==speechEpoch||id!==seq||!dialog.open)return;setSpeechData(data);}
  catch(e){if(token===speechEpoch&&id===seq)speechError=e.message||'Baloncuklar yüklenemedi.';}
  finally{if(token===speechEpoch&&id===seq&&dialog.open){speechLoading=false;render();}}
 }
 async function purchaseSpeech(){
  const p=selectedProduct,d=speechData;if(department!=='speech'||!p||p.previewOnly||!d||buyBusy||speechLoading||d.equipped===p.id)return;
  const owned=d.owned.has(p.id);if(!owned&&(d.balance<p.price||!window.confirm(p.name+' için '+p.price+' KC harcansın mı?')))return;
  const id=seq;buyBusy=true;speechError='';speechNotice='';render();
  try{
   await homeRequest(owned?'shop-equip':'shop-buy',owned?{username:d.username,slot:'chat',id:p.id==='default'?'':p.id}:{username:d.username,id:p.id,expectedPrice:p.price});
   if(id!==seq||!dialog.open)return;
   const refreshed=await homeRequest('shop');if(id!==seq||!dialog.open)return;setSpeechData(refreshed);
   if(owned?speechData.equipped!==p.id:!speechData.owned.has(p.id))throw Error('İşlem sonucu doğrulanamadı.');
   speechNotice=owned?'Baloncuk seçildi.':p.name+' hesabına eklendi. Kullanmak için Tak butonuna bas.';
  }catch(e){if(id===seq&&dialog.open){speechError=e.message||'İşlem tamamlanamadı.';speechData=null;try{const refreshed=await homeRequest('shop');if(id===seq&&dialog.open)setSpeechData(refreshed);}catch{if(id===seq&&dialog.open)speechError+=' · Kataloğu yeniden yükle.';}}}
  finally{buyBusy=false;if(id===seq&&dialog.open)render();}
 }
 function renderSpeech(){
  const d=speechData,products=d?.catalog||[],p=products.find(v=>v.id===selectedProduct?.id)||products.find(v=>v.id===d?.equipped)||null;selectedProduct=p;
  fashionTab.setAttribute('aria-pressed','false');homeTab.setAttribute('aria-pressed','false');speechTab.setAttribute('aria-pressed','true');fashionTab.disabled=homeTab.disabled=speechTab.disabled=buyBusy;
  canvas.hidden=false;furnitureStage.hidden=true;canvas.tabIndex=-1;canvas.style.cursor='default';nav.replaceChildren();nav.classList.remove('kf-home-nav');heading.textContent='Sohbet baloncukları';count.textContent=products.length+' tasarım';const pages=Math.max(1,Math.ceil(products.length/pageSize));page=Math.max(0,Math.min(page,pages-1));pager.hidden=pages<=1;pageLabel.textContent=(page+1)+' / '+pages;prev.disabled=buyBusy||page===0;next.disabled=buyBusy||page>=pages-1;
  grid.replaceChildren();if(!products.length){const empty=el('div','kf-empty');empty.append(el('strong','',speechLoading?'Baloncuklar yükleniyor…':'Katalog açılamadı'),el('p','kf-muted',speechError));if(!speechLoading){const retry=btn('Tekrar dene',()=>void loadSpeech());retry.textContent='Tekrar dene';empty.append(retry);}grid.append(empty);}
  for(const item of products.slice(page*pageSize,(page+1)*pageSize)){
   const card=btn(item.name,()=>{if(buyBusy)return;selectedProduct=item;speechNotice='';renderSpeech();});card.className='kf-card';card.dataset.productId=item.id;card.disabled=buyBusy;card.setAttribute('aria-pressed',String(item.id===p?.id));card.style.setProperty('--rarity',item.rarity==='Efsanevi'?'#d9ad64':item.rarity==='Epik'?'#b185d7':'#d6c6d9');
   const art=el('canvas');art.width=240;art.height=124;art.style.cssText='width:100%;height:auto;aspect-ratio:240/124;border-radius:10px;background:linear-gradient(135deg,#61516e,#30283f)';art.setAttribute('aria-hidden','true');globalThis.CitySpeech?.preview(art.getContext('2d'),item.id,art.width,art.height);
   card.append(art,el('strong','',item.name),el('span','kf-price'+(d.owned.has(item.id)?' kf-owned':''),item.previewOnly?'Yeni · Önizleme':item.id===d.equipped?'Aktif':d.owned.has(item.id)?'Sahipsin':item.price.toLocaleString('tr-TR')+' KC'));grid.append(card);
  }
  name.textContent=p?.name||'Sohbet koleksiyonu';detail.textContent=p?.description||'Gece ve Gölge ile ortak kullanım';status.textContent='Canlı animasyon · İki mesajlık örnek';
  const previewId=p?.id||'default';if(previewId!==speechPreviewId){speechPreviewId=previewId;speechPreviewStart=performance.now();speechFrameAt=-Infinity;}globalThis.CitySpeech?.preview(canvas.getContext('2d'),previewId,canvas.width,canvas.height,performance.now()-speechPreviewStart);
  const owned=p&&d.owned.has(p.id),active=p&&d.equipped===p.id,affordable=p&&d.balance>=p.price;
  buy.disabled=buyBusy||speechLoading||!p||p.previewOnly||active||(!owned&&!affordable);close.disabled=buyBusy;buy.dataset.state=buyBusy?'busy':active?'owned':!p?'unselected':p.previewOnly?'closed':owned||affordable?'ready':'insufficient';
  buyLabel.textContent=buyBusy?'İşleniyor…':speechLoading?'Yükleniyor…':!p?'Tasarım seç':p.previewOnly?'Önizleme · Satış kapalı':active?'Aktif':owned?'Tak':!affordable?'Yetersiz KC':'Satın Al · '+p.price+' KC';
  sellerNote.textContent=speechError||speechNotice||(p?.previewOnly?'Yeni koleksiyon · Fiyat ve satış henüz açılmadı.':owned?'Sahip olduğun tasarımları istediğin zaman takabilirsin.':'Satın aldığın tasarımlar hesabına kalıcı olarak eklenir.');
 }

 function setFurnitureData(data){if(!data||typeof data.username!=='string'||!Array.isArray(data.catalog)||!Array.isArray(data.owned)||!Number.isFinite(data.balance))throw Error('Mağaza bilgileri geçersiz.');furnitureData={...data,catalog:furnitureProducts(data.catalog),owned:new Set(data.owned)};if(fashionData)fashionData.balance=data.balance;amount.textContent=data.balance.toLocaleString('tr-TR')+' KC'}
 async function loadFurniture(){const id=seq;furnitureLoading=true;furnitureError='';render();try{const data=await requestFurniture('home-furniture-list');if(id!==seq||!dialog.open)return;setFurnitureData(data)}catch(e){if(id===seq&&dialog.open)furnitureError=e.message||'Ev ürünleri yüklenemedi.'}finally{if(id===seq&&dialog.open){furnitureLoading=false;render()}}}
 async function purchaseFurniture(){if(buyBusy||department!=='home'||!furnitureData?.saleEnabled||!selectedProduct||furnitureData.owned.has(selectedProduct.id)||furnitureData.balance<selectedProduct.price)return;const p=selectedProduct,id=seq;if(!window.confirm(p.name+' için '+p.price+' KC harcansın mı?'))return;buyBusy=true;render();try{const result=await requestFurniture('home-furniture-buy',{username:furnitureData.username,id:p.id,expectedPrice:p.price});if(id!==seq||!dialog.open)return;setFurnitureData(result);if(furnitureData.owned.has(p.id))globalThis.CityAudioEvent?.('trade.buy');selectedProduct=furnitureData.catalog.find(i=>i.id===p.id)||null;sellerNote.textContent=p.name+' hesabına eklendi.'}catch(e){if(id===seq&&dialog.open)furnitureError=e.message||'Satın alma başarısız.'}finally{buyBusy=false;if(id===seq&&dialog.open)render()}}
 function render(){
  if(department==='speech'){setToggle.hidden=true;faceThumbs.stop();renderSpeech();return;}
  speechTab.setAttribute('aria-pressed','false');speechTab.disabled=buyBusy;canvas.tabIndex=0;canvas.style.cursor='';
  const isHome=department==='home',ch=getCharacter()==='golge'?'golge':'gece',cats=isHome?HOME_SHOP_CATEGORIES:SHOP_CATEGORIES.filter(c=>c.id==='all'||shopProducts(c.id,ch).length>0),cat=cats.find(c=>c.id===category)||cats[0],products=isHome?furnitureProducts(furnitureData?.catalog,cat.id):shopProducts(cat.id,ch),pages=Math.max(1,Math.ceil(products.length/pageSize));
  page=Math.max(0,Math.min(pages-1,page));fashionTab.setAttribute('aria-pressed',String(!isHome));homeTab.setAttribute('aria-pressed',String(isHome));fashionTab.disabled=homeTab.disabled=buyBusy;canvas.hidden=isHome;furnitureStage.hidden=!isHome;nav.classList.toggle('kf-home-nav',isHome);heading.textContent=cat.name;count.textContent=products.length+' ürün';
  if(selectedProduct){const current=products.find(p=>p.id===selectedProduct.id);if(current)selectedProduct=current;else{selectedProduct=null;clearFashionPreview();previewProduct(null)}}
  if(isHome){const p=selectedProduct,group=HOME_SHOP_CATEGORIES.find(c=>c.id===p?.category);furnitureStage.replaceChildren(icon(group?.icon||'sofa'),el('small','','Kategori çizimi'));name.textContent=p?.name||'Ev ve bina dekorasyonu';detail.textContent=p?(p.collection==='midnight'?'Gece Atlası':'Lavanta Yaşam')+' · '+p.category:'Evin için mobilya ve dekorasyon';status.textContent=p&&furnitureData?.owned.has(p.id)?'Envanterinde · Evinde yerleştir':''}
  else{name.textContent=selectedProduct?.name||(ch==='golge'?'Gölge':'Gece');detail.textContent=selectedProduct?.set?'Set · '+selectedProduct.pieceCount+' parça · 360°':selectedProduct?.face?'Yakın plan yüz önizlemesi · Döndürmek için sürükle':selectedProduct?'3D ürün önizlemesi · Döndürmek için sürükle':'Döndürmek için sürükle'}
  setToggle.hidden=isHome||!selectedProduct?.set||!selectedProduct.hasClip;setToggle.textContent=setVariant==='hat'?'Toka ile incele':'Şapka ile incele';setToggle.setAttribute('aria-label',setToggle.textContent);setToggle.disabled=fittingLoading;
  nav.replaceChildren();for(const c of cats){const b=btn(c.name,()=>{if(buyBusy)return;category=c.id;page=0;selectedProduct=null;clearFashionPreview();previewProduct(null);render()});b.textContent=c.name;b.disabled=buyBusy;b.setAttribute('aria-pressed',String(c.id===cat.id));nav.append(b)}
  // Categories wrap in the existing panel; never scroll the entire dialog on selection.
  grid.replaceChildren();pager.hidden=pages<=1;pageLabel.textContent=(page+1)+' / '+pages;prev.disabled=buyBusy||page===0;next.disabled=buyBusy||page>=pages-1;
  if(!products.length){const empty=el('div','kf-empty');empty.append(icon(cat.id==='all'?'bag':cat.icon),el('strong','',isHome?(furnitureLoading?'Ürünler yükleniyor…':furnitureError?'Katalog açılamadı':'Bu kategoride ürün yok'):'Yeni koleksiyon yakında'),el('p','kf-muted',isHome?(furnitureError||'Evine uygun ürünler burada listelenir.'):'Bu kategoride henüz satışa hazır ürün bulunmuyor.'));if(isHome&&furnitureError){const retry=btn('Tekrar dene',()=>void loadFurniture());retry.textContent='Tekrar dene';empty.append(retry)}grid.append(empty)}
  for(const p of products.slice(page*pageSize,(page+1)*pageSize)){const card=btn(p.name,()=>{if(buyBusy)return;selectedProduct=p;setVariant='hat';furnitureError='';fashionError='';fashionNotice='';if(!isHome)void showFashionProduct(p);render();lastPreview=-Infinity;dirty=true});card.className='kf-card';card.dataset.productId=p.id;card.disabled=buyBusy;card.style.setProperty('--rarity',rarityColors[p.rarity]||rarityColors.common);card.setAttribute('aria-pressed',String(p===selectedProduct));if(isHome){const thumb=el('div','kf-furniture-art');thumb.append(icon(HOME_SHOP_CATEGORIES.find(c=>c.id===p.category)?.icon||'sofa'));card.append(thumb)}else{
   const img=el('img','kf-real-thumb');img.alt='';img.loading='lazy';img.decoding='async';img.dataset.source='catalog';
   img.onerror=()=>{if(!img.isConnected)return;const cached=fashionThumbs.get(p.id);if(cached&&img.dataset.source!=='live'){img.dataset.source='live';img.src=cached;return;}const thumb=el('div','kf-furniture-art');thumb.append(icon(SHOP_CATEGORIES.find(c=>c.id===p.category)?.icon||'gem'));img.replaceWith(thumb);};
   if(p.set||p.draft||['rose','aviator','meadow','harbor'].includes(p.collection)){const cached=fashionThumbs.get(p.id);if(cached){img.src=cached;img.dataset.source='live';card.append(img);}else{const thumb=el('div','kf-furniture-art');thumb.append(icon('gem'));card.append(thumb);}}else if(p.face){const cached=faceThumbnail(p.id);if(cached){img.src=cached;img.dataset.source='live';card.append(img);}else{const thumb=el('div','kf-furniture-art');thumb.append(icon('face'));card.append(thumb);}}else{img.src=new URL('./city-art/fashion-thumbnails/'+encodeURIComponent(p.id)+'.png?v='+(p.id.endsWith('.clip')?'2':'1'),import.meta.url).href;card.append(img)}
  }const owned=isHome?furnitureData?.owned.has(p.id):ownedFashion?.has(p.id);card.append(el('strong','',p.name),el('span','kf-price'+(owned?' kf-owned':''),p.draft?(p.set?p.pieceCount+' parça · Yeni koleksiyon':'Görsel inceleme'):p.set?p.pieceCount+' parça · Seti incele':p.starter?'Ücretsiz · Orijinal':owned?'Sahipsin':isHome?p.price.toLocaleString('tr-TR')+' KC':fashionOffer(p)?.priceKC?fashionOffer(p).priceKC.toLocaleString('tr-TR')+' KC':'Önizleme'));grid.append(card)}
  syncFaceThumbs(products);
  const p=selectedProduct,owned=p&&(isHome?furnitureData?.owned.has(p.id):ownedFashion?.has(p.id)),affordable=isHome&&p&&furnitureData?.balance>=p.price;
  const offer=fashionOffer(p),fashionEnabled=!p?.draft&&!p?.set&&!p?.starter&&fashionData?.saleEnabled&&offer?.saleEnabled&&offer.visualApproved===true;
  const eligible=isHome?furnitureData?.saleEnabled&&affordable:fashionEnabled&&fashionData.balance>=offer.priceKC;
  buy.disabled=buyBusy||!p||!!owned||!eligible;close.disabled=buyBusy;buy.dataset.state=buyBusy?'busy':!p?'unselected':owned?'owned':isHome?(eligible?'ready':!furnitureData?.saleEnabled?'closed':'insufficient'):ownershipLoading?'loading':!fashionEnabled?'closed':eligible?'ready':'insufficient';
  buyLabel.textContent=buyBusy?'İşleniyor…':p?.draft?'Onay bekliyor':p?.set?'Set önizleme':p?.starter?'Ücretsiz · Gardıropta':owned?'Sahipsin':isHome?(furnitureData&&!furnitureData.saleEnabled?'Satış yakında':p&&!affordable?'Yetersiz KC':'Satın Al'):ownershipLoading?'Yükleniyor…':!p?'Ürün seç':!fashionEnabled?'Satış kapalı':fashionData.balance<offer.priceKC?'Yetersiz KC':'Satın Al · '+offer.priceKC+' KC';
  sellerNote.textContent=isHome?(furnitureError||(furnitureData&&!furnitureData.saleEnabled?'Satış açılana kadar ürünleri inceleyebilirsin.':owned?'Bu ürünü evinde yerleştirebilirsin.':'Alınan mobilyalar evinin deposuna eklenir.')):(fashionError||fashionNotice||ownershipError||(ownershipLoading?'Envanter kontrol ediliyor…':p?.draft?'Yeni koleksiyon · Görsel inceleme. Satın alma ve gardıroba kaydetme kapalı.':p?.starter?'Orijinal görünüm; gardıropta ücretsiz.':owned?'Bu ürün gardırobunda mevcut.':p?.set?'Koleksiyonu birlikte incele. Set satışı açık değil.':p?.face&&!fashionEnabled?'Yüz kozmetiğini inceleyebilirsin. Satış henüz açık değil.':fashionEnabled?'Satın alınan ürün hesabındaki gardıroba eklenir.':'Ürünleri 3D inceleyebilirsin. Satış henüz açılmadı.'));
 }
 function rotate(delta){angle=(angle+delta)%(Math.PI*2);dirty=true;}
 canvas.addEventListener('pointerdown',e=>{if(drag||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();drag={id:e.pointerId,x:e.clientX};try{canvas.setPointerCapture(e.pointerId);}catch{}});
 canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;e.preventDefault();rotate((drag.x-e.clientX)*.018);drag.x=e.clientX;});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{if(drag?.id===e.pointerId)drag=null;});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();e.stopPropagation();rotate(e.key==='ArrowLeft'?-.24:.24);}});
 function tick(now=performance.now()){
  if(!dialog.open)return;
  // First frame is synchronous on open. Subsequent frames are limited to
  // ~30 FPS during dragging; nothing is rendered while the preview is still.
  if(department==='speech'&&now-speechFrameAt>=33){speechFrameAt=now;globalThis.CitySpeech?.preview(canvas.getContext('2d'),speechPreviewId||'default',canvas.width,canvas.height,now-speechPreviewStart);}
  if(department==='fashion'&&!fittingError&&(dirty||!previewReady)&&now-lastPreview>=(previewReady?32:80)){
   lastPreview=now;const g=canvas.getContext('2d');let ok=false;
   try{ok=selectedProduct?fitting?.draw(g,angle)===true:drawTurntable(g,angle,getCharacter())===true;}catch{}
   previewReady=ok;dirty=!ok&&!fittingError;
   if(ok&&selectedProduct&&fitting){
    canvas.dataset.productReady=selectedProduct.id;if(selectedProduct.set)canvas.dataset.setVariant=setVariant;else delete canvas.dataset.setVariant;
    if(!selectedProduct.face&&(!selectedProduct.set||setVariant==='hat')&&!fashionThumbs.has(selectedProduct.id)){
     try{
      const thumb=document.createElement('canvas');thumb.width=thumb.height=144;
      thumb.getContext('2d').drawImage(canvas,0,0,144,144);
      const url=thumb.toDataURL('image/png');fashionThumbs.set(selectedProduct.id,url);
      const card=[...grid.children].find(b=>b.dataset.productId===selectedProduct.id);
      const old=card?.querySelector('.kf-furniture-art');
      if(old){const img=el('img','kf-real-thumb');img.src=url;img.alt='';img.dataset.source='live';old.replaceWith(img);}
     }catch{}
    }
   }
   if(!ok){g.clearRect(0,0,canvas.width,canvas.height);if(!selectedProduct)try{drawAvatar(g,0,0,384,384);}catch{}}
   const message=ok?'':selectedProduct?(fittingError||(fittingLoading?'Ürün hazırlanıyor…':'Ürün önizlemesi bekleniyor…')):'Karakter önizlemesi hazırlanıyor…';
   if(status.textContent!==message)status.textContent=message;
  }
  raf=requestAnimationFrame(tick);
 }
 async function loadWallet(){const id=seq;amount.textContent='— KC';try{const data=await request();if(id!==seq||!dialog.open)return;if(typeof data.balance!=='number'||!Number.isFinite(data.balance))throw Error('Bakiye yok');if(!furnitureData&&!fashionData&&!speechData)amount.textContent=data.balance.toLocaleString('tr-TR')+' KC';}catch{if(id===seq&&dialog.open&&!furnitureData&&!fashionData&&!speechData)amount.textContent='KC —';}}
 function open(initial='all'){if(dialog.open||buyBusy||!canOpen())return false;seq++;++ownershipEpoch;ownershipLoading=false;ownedFashion=null;ownershipError='';cancelAnimationFrame(raf);raf=0;speechData=null;speechLoading=false;speechError='';speechNotice='';++speechEpoch;department=initial==='speech'?'speech':HOME_SHOP_CATEGORIES.some(c=>c.id===initial)?'home':'fashion';category=department==='home'?initial:SHOP_CATEGORIES.some(c=>c.id===initial)?initial:'all';page=0;furnitureData=null;furnitureLoading=false;furnitureError='';fashionData=null;fashionError='';fashionNotice='';selectedProduct=null;clearFashionPreview();angle=0;dirty=true;previewReady=false;drag=null;dialog.showModal();activeSession=true;render();onOpen();loadWallet();if(department==='home')void loadFurniture();else if(department==='speech')void loadSpeech();else void loadOwnership();lastPreview=-Infinity;tick();return true;}
 let activeSession=false;
 function cleanupShop(){if(!activeSession)return;speechPreviewId=null;speechFrameAt=-Infinity;++speechEpoch;speechData=null;speechLoading=false;faceThumbs.stop();activeSession=false;seq++;++ownershipEpoch;ownershipLoading=false;ownedFashion=null;fashionData=null;cancelAnimationFrame(raf);raf=0;drag=null;previewReady=false;selectedProduct=null;clearFashionPreview();previewProduct(null);onClose();}
 function closeShop(){if(buyBusy||!dialog.open)return false;dialog.close();cleanupShop();return true;}
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeShop();});
 // A queued native close event from an earlier session must not reset a reopened shop.
 dialog.addEventListener('close',()=>{if(!dialog.open)cleanupShop();});
 addEventListener('pagehide',()=>{if(dialog.open){dialog.close();cleanupShop();}else{cancelAnimationFrame(raf);raf=0;drag=null;}});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeShop();}});
 return Object.freeze({open,close:closeShop,get isOpen(){return dialog.open;}});
}
