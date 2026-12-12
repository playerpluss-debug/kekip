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
#kekipFashionShop{box-sizing:border-box;width:min(1000px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;margin:auto;border:1px solid #76638d;border-radius:22px;background:#1d1928;color:#f6f0ff;font:500 14px/1.45 system-ui,sans-serif;overflow:auto;box-shadow:0 25px 95px #090611b0;color-scheme:dark}
#kekipFashionShop::backdrop{background:#0d0917ad;backdrop-filter:blur(5px)}
#kekipFashionShop *{box-sizing:border-box}
#kekipFashionShop [hidden]{display:none!important}
#kekipFashionShop button{font:650 13px/1.3 system-ui;color:inherit;background:transparent;border:1px solid #ffffff18;border-radius:11px;padding:10px;cursor:pointer;min-height:40px}
#kekipFashionShop button:focus-visible{outline:2px solid #d9b5ff;outline-offset:2px}
#kekipFashionShop svg{width:20px;height:20px;flex:none;stroke:currentColor;fill:none;stroke-width:1.65;stroke-linejoin:round;stroke-linecap:round}
#kekipFashionShop .kf-head{display:flex;align-items:center;justify-content:space-between;padding:20px 24px;gap:16px;border-bottom:1px solid #ffffff12}
#kekipFashionShop .kf-brand{font-size:10px;letter-spacing:.2em;color:#c5a9ed;font-weight:800}
#kekipFashionShop h2{font-size:26px;line-height:1.15;letter-spacing:-.045em;margin:4px 0 0}
#kekipFashionShop .kf-wallet{display:flex;align-items:center;gap:8px;padding:8px 12px;background:#30263f;border-radius:12px;color:#f8e9ff;white-space:nowrap}
#kekipFashionShop .kf-wallet svg{color:#d4b5ff}
#kekipFashionShop .kf-head-actions{display:flex;align-items:center;gap:8px}
#kekipFashionShop .kf-close{display:grid;place-items:center;width:40px;height:40px;padding:0}
#kekipFashionShop .kf-body{display:grid;grid-template-columns:175px minmax(0,1fr) 230px;min-height:410px}
#kekipFashionShop .kf-nav{padding:16px 12px;border-right:1px solid #ffffff12;display:flex;flex-direction:column;gap:5px;background:#241e30}
#kekipFashionShop .kf-nav button{display:flex;align-items:center;gap:9px;text-align:left;border-color:transparent;color:#cbbfd9;white-space:nowrap}
#kekipFashionShop .kf-nav button[aria-pressed=true]{background:#9a6bce28;border-color:#b68beb55;color:#f5e8ff}
#kekipFashionShop .kf-main{min-width:0;padding:23px;display:flex;flex-direction:column;gap:16px}
#kekipFashionShop .kf-main h3{font-size:21px;margin:0;letter-spacing:-.025em}
#kekipFashionShop .kf-muted{font-size:12px;color:#bcb0cd;margin:4px 0}
#kekipFashionShop .kf-empty{flex:1;min-height:230px;display:grid;place-content:center;justify-items:center;text-align:center;padding:22px;border:1px dashed #ffffff22;border-radius:18px;background:radial-gradient(ellipse at 50% 40%,#50386645,transparent 70%)}
#kekipFashionShop .kf-empty svg{width:46px;height:46px;color:#cba8f6;margin-bottom:12px}
#kekipFashionShop .kf-empty strong{font-size:16px}
#kekipFashionShop .kf-empty p{max-width:260px;line-height:1.6}
#kekipFashionShop .kf-preview{border-left:1px solid #ffffff12;background:#241e30;display:flex;flex-direction:column;align-items:center;gap:7px;padding:18px}
#kekipFashionShop .kf-preview canvas{width:100%;aspect-ratio:1;background:radial-gradient(ellipse at 50% 65%,#6b508a80,transparent 72%),#1b1626;border:1px solid #ffffff12;border-radius:16px}
#kekipFashionShop .kf-preview strong{font-size:16px}
#kekipFashionShop .kf-preview .kf-muted{text-align:center}
#kekipFashionShop .kf-merchant{display:flex;align-items:center;gap:9px;padding:14px 24px;border-top:1px solid #ffffff12;background:#251e31}
#kekipFashionShop .kf-merchant img{width:40px;height:48px;object-fit:contain;background:#3b2b4c;border-radius:10px}
#kekipFashionShop .kf-merchant strong{font-size:13px}
#kekipFashionShop .kf-merchant p{margin:2px 0 0}
@media(max-width:740px){
 #kekipFashionShop .kf-body{grid-template-columns:minmax(0,1fr) 175px;min-height:0}
 #kekipFashionShop .kf-nav{grid-column:1/-1;flex-direction:row;overflow:auto;border-right:0;border-bottom:1px solid #ffffff12;padding:9px;scrollbar-width:thin}
 #kekipFashionShop .kf-nav button{flex:none;padding:8px;font-size:12px}
 #kekipFashionShop .kf-main{padding:14px;gap:10px}
 #kekipFashionShop .kf-preview{padding:12px}
}
@media(max-width:480px){
 #kekipFashionShop{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);border-radius:15px}
 #kekipFashionShop .kf-head{padding:12px;gap:6px}
 #kekipFashionShop h2{font-size:20px}
 #kekipFashionShop .kf-wallet{font-size:12px;padding:7px;gap:4px}
 #kekipFashionShop .kf-wallet svg{width:15px;height:15px}
 #kekipFashionShop .kf-close{width:36px;height:36px;min-height:36px}
 #kekipFashionShop .kf-head-actions{gap:5px}
 #kekipFashionShop .kf-body{grid-template-columns:minmax(0,1fr)}
 #kekipFashionShop .kf-preview{grid-row:2;flex-direction:row;justify-content:flex-start;flex-wrap:wrap;gap:9px;border-left:0;border-bottom:1px solid #ffffff12;padding:9px 12px}
 #kekipFashionShop .kf-preview canvas{width:78px;flex:none;border-radius:10px}
 #kekipFashionShop .kf-preview .kf-muted{text-align:left}
 #kekipFashionShop .kf-main h3{font-size:18px}
 #kekipFashionShop .kf-empty{min-height:155px;padding:14px}
 #kekipFashionShop .kf-empty svg{width:30px;height:30px;margin-bottom:6px}
 #kekipFashionShop .kf-merchant{padding:8px 12px}
}
`;
const el=(tag,cls='',value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=value;return e;};
const icon=id=>{const e=el('span');e.setAttribute('aria-hidden','true');e.innerHTML='<svg viewBox="0 0 24 24">'+art[id]+'</svg>';return e;};
const btn=(label,fn)=>{const b=el('button');b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;return b;};
export function createKekipShopUI({canOpen=()=>true,onOpen=()=>{},onClose=()=>{},getCharacter=()=> 'gece',drawAvatar=()=>false,request=async()=>{const r=await fetch('/api/city/inventory?view=slots&limit=1&offset=0',{credentials:'same-origin',cache:'no-store'});if(!r.ok)throw Error('Cüzdan yüklenemedi');return r.json();}}={}){
 const style=el('style');style.textContent=css;document.head.append(style);
 const dialog=el('dialog');dialog.id='kekipFashionShop';dialog.setAttribute('aria-labelledby','kekipFashionTitle');
 const head=el('div','kf-head'),brand=el('div'),title=el('h2','','KEKIP Mağaza');title.id='kekipFashionTitle';brand.append(el('div','kf-brand','KEKIP CITY / MODA'),title);
 const actions=el('div','kf-head-actions'),wallet=el('div','kf-wallet'),amount=el('strong','','— KC');wallet.append(icon('coin'),amount);wallet.setAttribute('aria-label','Cüzdan');amount.setAttribute('aria-live','polite');
 const close=btn('Kapat',()=>dialog.close());close.className='kf-close';close.append(icon('close'));actions.append(wallet,close);head.append(brand,actions);
 const body=el('div','kf-body'),nav=el('nav','kf-nav'),main=el('section','kf-main'),heading=el('h3'),count=el('p','kf-muted'),empty=el('div','kf-empty');nav.setAttribute('aria-label','Kozmetik kategorileri');const titleGroup=el('div');titleGroup.append(heading,count);main.append(titleGroup,empty);
 const preview=el('aside','kf-preview'),canvas=el('canvas'),caption=el('div'),name=el('strong'),detail=el('p','kf-muted','Mevcut karakterin'),status=el('p','kf-muted');canvas.width=256;canvas.height=256;canvas.setAttribute('aria-label','Karakter önizlemesi');caption.append(name,detail,status);preview.append(canvas,caption);body.append(nav,main,preview);
 const seller=el('div','kf-merchant'),portrait=el('img');portrait.src='./city-art/kekip-shop-modern/seller.png';portrait.alt='';const speech=el('div');speech.append(el('strong','','Mağaza görevlisi'),el('p','kf-muted','Hoş geldin! Yeni koleksiyonumuz hazırlanıyor.'));seller.append(portrait,speech);
 dialog.append(head,body,seller);document.body.append(dialog);
 let category='all',seq=0,raf=0,lastPreview=-Infinity;
 function render(){
  const ch=getCharacter()==='golge'?'golge':'gece',cat=SHOP_CATEGORIES.find(c=>c.id===category)||SHOP_CATEGORIES[0],products=shopProducts(cat.id,ch);
  name.textContent=ch==='golge'?'Gölge':'Gece';heading.textContent=cat.name;count.textContent=products.length+' ürün';
  nav.replaceChildren();for(const c of SHOP_CATEGORIES){const b=btn(c.name,()=>{category=c.id;render();});b.append(icon(c.icon),el('span','',c.name));b.setAttribute('aria-pressed',String(c.id===cat.id));nav.append(b);}
  empty.replaceChildren(icon(cat.id==='all'?'bag':cat.icon),el('strong','','Henüz ürün yok'),el('p','kf-muted','Bu koleksiyon için Gece ve Gölge ile uyumlu kozmetikler hazırlanıyor.'));
 }
 function tick(now=performance.now()){if(!dialog.open)return;if(now-lastPreview>=100){lastPreview=now;const g=canvas.getContext('2d');g.clearRect(0,0,256,256);const ok=drawAvatar(g,0,0,256,256);const message=ok?'':'Karakter hazırlanıyor…';if(status.textContent!==message)status.textContent=message;}raf=requestAnimationFrame(tick);}
 async function loadWallet(){const id=++seq;amount.textContent='— KC';try{const data=await request();if(id!==seq||!dialog.open)return;if(typeof data.balance!=='number'||!Number.isFinite(data.balance))throw Error('Bakiye yok');amount.textContent=data.balance.toLocaleString('tr-TR')+' KC';}catch{if(id===seq&&dialog.open)amount.textContent='KC —';}}
 function open(initial='all'){if(dialog.open||!canOpen())return false;category=SHOP_CATEGORIES.some(c=>c.id===initial)?initial:'all';render();dialog.showModal();onOpen();loadWallet();lastPreview=-Infinity;tick();return true;}
 dialog.addEventListener('close',()=>{seq++;cancelAnimationFrame(raf);raf=0;onClose();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return Object.freeze({open,close:()=>dialog.close(),get isOpen(){return dialog.open;}});
}
