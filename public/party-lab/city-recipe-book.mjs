/* Shared recipe book mounted inside an existing shop/kitchen dialog. */
import {cityItemIcon} from './city-item-icons.mjs?v=3-meals';
const labels={common:'Sıradan',uncommon:'Sıra dışı',rare:'Nadir',epic:'Destansı',legendary:'Efsanevi',mythic:'Mitik'};
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const btn=(txt,fn)=>{const b=el('button',txt);b.type='button';b.onclick=fn;return b};
const img=(key,cls)=>{const i=el('img',null,cls);i.alt='';i.src=cityItemIcon(key)||'';return i};
const fmt=n=>Number(n).toLocaleString('tr-TR');
const range=a=>Array.isArray(a)?a[0]===a[1]?fmt(a[0]):fmt(a[0])+'–'+fmt(a[1]):fmt(a);
const css=`.rb-root{margin-top:12px;min-width:0}.rb-root[hidden]{display:none!important}.rb-layout{display:grid;grid-template-columns:minmax(155px,.8fr) minmax(0,1.4fr);gap:12px}.rb-list{display:grid;align-content:start;gap:6px}.rb-list button{display:flex;align-items:center;text-align:left;gap:8px;min-width:0}.rb-list img{width:42px;height:42px;object-fit:contain;flex:none}.rb-list button[aria-pressed=true]{border-color:#efc78e!important;background:#76508e!important}.rb-detail{display:grid;gap:9px;align-content:start;border:1px solid #806097;border-radius:14px;padding:14px;background:#271c34}.rb-hero{display:flex;align-items:center;gap:10px}.rb-hero img{width:94px;height:94px;object-fit:contain}.rb-hero h3{margin:0}.rb-muted{font-size:12px;color:#cdb7d9}.rb-line{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid #ffffff16}.rb-ingredient{display:flex;align-items:center;gap:8px;min-width:0}.rb-ingredient img{width:36px;height:36px;object-fit:contain}.rb-root select{min-height:38px;max-width:100%;width:100%;background:#513667;border:1px solid #9371aa;border-radius:9px;color:#fff;padding:6px;font:inherit}.rb-stats{display:grid;grid-template-columns:1fr 1fr;gap:6px}.rb-stat{background:#392748;padding:8px;border-radius:8px;display:grid;gap:2px}.rb-stat strong{color:#ffdb9d}.rb-root .rb-status{color:#ebc899;margin:6px 0}.rb-root .rb-action{background:#dfbd8c!important;color:#32213e!important;font-weight:700}.rb-root .rb-missing{color:#ffb6ab}.rb-root .rb-ready{color:#bce1b5}@media(max-width:600px){.rb-layout{grid-template-columns:1fr}.rb-list{grid-template-columns:1fr 1fr}.rb-list img{width:32px;height:32px}.rb-detail{padding:10px}.rb-hero img{width:70px;height:70px}}`;
export function createRecipeBook({mode='cafe',onIngredient=()=>{},onRecipe=()=>{}}={}){
 if(!document.getElementById('cityRecipeBookStyle')){const style=el('style',css);style.id='cityRecipeBookStyle';document.head.append(style)}
 const root=el('section',null,'rb-root');root.hidden=true;root.setAttribute('aria-label','Tarif kitabı');
 const state=el('div','','rb-status');state.setAttribute('role','status');const layout=el('div',null,'rb-layout'),list=el('div',null,'rb-list'),detail=el('div',null,'rb-detail');layout.append(list,detail);root.append(state,layout);
 let data=null,key=null,choice=null,seq=0;
 function render(){
 list.replaceChildren();detail.replaceChildren();
 for(const r of data?.recipes||[]){const b=btn('',()=>{key=r.key;choice=null;render()});b.setAttribute('aria-pressed',String(r.key===key));b.append(img(r.key),el('span',r.name));list.append(b)}
 const r=data?.recipes?.find(x=>x.key===key);if(!r){detail.append(el('p','Tarifler sunucudan yükleniyor.','rb-muted'));return}
 const hero=el('div',null,'rb-hero'),title=el('div');title.append(el('h3',r.name),el('div','1 balık dilimi · '+labels[r.minRarity]+' veya üzeri','rb-muted'));hero.append(img(r.key),title);detail.append(hero);
 const eligible=r.ownedFish.length,fishLine=el('div',null,'rb-line');fishLine.append(el('span','Uygun balık dilimi'),el('strong',fmt(eligible)+' adet',eligible?'rb-ready':'rb-missing'));detail.append(fishLine);
 let missing=0;
 for(const [id,n] of Object.entries(r.ingredients)){const item=data.materialsCatalog.find(x=>x.key===id),have=data.materials[id]||0,need=Math.max(0,n-have),row=el('div',null,'rb-line'),left=el('div',null,'rb-ingredient');missing+=need*item.price;left.append(img(id),el('span',item.name+' · '+fmt(item.price)+' KC'));row.append(left,el('strong',fmt(have)+' / '+fmt(n),need?'rb-missing':'rb-ready'));if(mode==='grocery'&&need){const b=btn('Al',()=>onIngredient(id,need));b.setAttribute('aria-label',item.name+' satın alma ekranına geç');row.append(b)}detail.append(row)}
 const select=el('select');select.setAttribute('aria-label','Kazanç hesabı için balık seç');const options=[];
 for(const f of r.ownedFish){const info=data.fish.find(x=>x.id===f.id);if(info)options.push({id:'owned:'+f.id,label:info.name+' · '+labels[info.rarity]+' · '+fmt(info.rawValue)+' KC',value:f,owned:true,raw:info.rawValue});}
 for(const x of r.range)options.push({id:'range:'+x.rarity,label:labels[x.rarity]+' balık · tahmini aralık',value:x,raw:x.raw});
 if(!options.some(o=>o.id===choice))choice=options[0]?.id;for(const x of options){const o=el('option',x.label);o.value=x.id;o.selected=x.id===choice;select.append(o)}select.onchange=()=>{choice=select.value;render()};detail.append(el('span','Balığa göre kazanç hesabı','rb-muted'),select);
 const opt=options.find(x=>x.id===choice);
 if(opt){const q=opt.value,stats=el('div',null,'rb-stats');for(const [name,val] of [['Ham balık değeri',opt.raw],['Dilimleme ücreti',q.fee],['Tarif malzemeleri',r.ingredientsCost],['Eksik malzeme tutarı',missing],['Kafeterya satış fiyatı',q.sale],['Net gelir (masraflar sonrası)',q.net],['Ham satışa göre ek gelir',q.extra]]){const box=el('div',null,'rb-stat');box.append(el('span',name,'rb-muted'),el('strong',range(val)+' KC'));stats.append(box)}detail.append(stats)}
 detail.append(el('p','Net gelir, dilimleme ve tüm tarif malzemesi maliyetleri düşülerek hesaplanır. Ev kirası ve balık tutma giderleri dahil değildir. Balık boyu satış fiyatını etkiler.','rb-muted'));
 if(mode==='kitchen'){const b=btn('Bu tarifi hazırla',()=>onRecipe(r.key,opt?.owned?opt.value.id:null));b.className='rb-action';detail.append(b)}else detail.append(el('div',mode==='grocery'?'Malzemelerini tamamla; üretim kendi kiraladığın evin mutfağında yapılır.':'Yemek üretimi kendi kiraladığın evde, satış ise kafeteryada yapılır.','rb-muted'));
 }
 async function show(){root.hidden=false;const token=++seq;state.textContent='Tarif kitabı yükleniyor…';data=null;render();try{const r=await fetch('/api/city/production/recipes',{credentials:'same-origin',cache:'no-store'});const v=await r.json();if(!r.ok)throw Error(v.error||'Tarif kitabı açılamadı.');if(token!==seq||root.hidden)return;data=v;if(!v.recipes.some(x=>x.key===key)){key=v.recipes[0]?.key;choice=null}state.textContent='Tarifler · Envanterindeki malzemeler ve güncel satış fiyatları';render()}catch(e){if(token===seq&&!root.hidden){state.textContent=e.message;detail.replaceChildren(btn('Tekrar dene',()=>void show()));}}}
 function hide(){seq++;root.hidden=true}
 return {root,show,hide};
}
