import {mountFishPortrait} from './city-fish-portraits.mjs?v=1';
// Shared inventory: cozy illustrated slot grid with account-persistent quick access.
import {FISH_CATALOG,FISH_RARITIES} from './avatar30-fish-catalog.mjs?v=1';
import {cityItemIcon} from './city-item-icons.mjs?v=3-meals';
export const INVENTORY_CATEGORIES=Object.freeze({equipment:'Ekipman',fish:'Balıklar',ingredients:'Yemek Malzemeleri',meal:'Yemekler',furniture:'Mobilya ve Dekorasyon',other:'Diğer'});
const displayCategory=c=>['equipment','consumable'].includes(c)?'equipment':['processed_fish','material'].includes(c)?'ingredients':['furniture','decoration','decor'].includes(c)?'furniture':['fish','meal'].includes(c)?c:'other';
const icons={fish:'🐟',processed_fish:'🍣',meal:'🍲',equipment:'🧰',consumable:'🧪',material:'💎',collectible:'🏆',quest:'📜',reward:'🎁'};
const tr=n=>Number(n).toLocaleString('tr-TR',{maximumFractionDigits:2});
// Icon geometry is independent of item rarity, slot markers and aspect ratio.
const ITEM_ICON_TWEAKS=Object.freeze(Object.fromEntries([
 ['bamboo_rod',.94,-1],['river_rod',.94,-1],['ocean_rod',.94,-1],
 ['worm_bait',.94,0],['glow_bait',.94,0]
].map(([key,scale,y])=>[key,Object.freeze({scale,y})])));
export function inventoryIconFit(key){return Object.hasOwn(ITEM_ICON_TWEAKS,key)?ITEM_ICON_TWEAKS[key]:{scale:1,y:0};}
export function describeInventoryItem(item){
 const m=item.metadata||{},fish=item.category==='fish'?FISH_CATALOG.find(f=>f.id===item.itemKey):null,rarity=FISH_RARITIES[m.rarity||fish?.rarity];
 const details=[['Kategori',INVENTORY_CATEGORIES[displayCategory(item.category)]],['Adet',tr(item.quantity)]];
 if(rarity)details.push(['Nadirlik',rarity.label]);
 if(m.habitat==='pond'||m.habitat==='sea')details.push(['Bölge',m.habitat==='pond'?'Gölet':'Deniz']);
 if(Number.isFinite(m.lengthMm))details.push(['Uzunluk',tr(m.lengthMm/10)+' cm']);
 if(Number.isFinite(m.weightG))details.push(['Ağırlık',m.weightG<1000?tr(m.weightG)+' g':tr(m.weightG/1000)+' kg']);
 const grade=item.itemKey?.startsWith('crop_')?globalThis.CityProfessions?.grades[m.farmQuality||0]:null;
 const tier=globalThis.CityProfessions?.tiers[m.farmTier];
 if(tier)details.push(['Kademe',tier.name],['Azami alan',tier.label]);
 if(grade)details.push(['Ürün kalitesi',grade]);
 const labels={durability:'Dayanıklılık',level:'Seviye',uses:'Kalan kullanım'};
 for(const [key,label] of Object.entries(labels))if(Number.isFinite(m[key]))details.push([label,tr(m[key])]);
 if(item.acquiredAt&&!item.id?.startsWith('item:fish-group:')){const d=new Date(item.acquiredAt);if(!Number.isNaN(+d))details.push(['Kazanılma',d.toLocaleDateString('tr-TR')]);}
 return {farmTier:m.farmTier,name:typeof m.name==='string'&&m.name?m.name:fish?.name||item.itemKey,category:item.category,icon:icons[item.category]||'◇',color:rarity?.color||'#bf9ee9',rarityLabel:rarity?.label||null,description:typeof m.description==='string'?m.description:'',details,itemKey:item.itemKey,fishId:fish?.id};
}
const css=`
#cityInventoryDialog .ki-fish-members[hidden]{display:none!important}#cityInventoryDialog .ki-fish-members{max-height:145px;overflow:auto;text-align:left;font-size:12px}#cityInventoryDialog .ki-member-nav{display:flex;align-items:center;justify-content:space-between;gap:4px}

#cityInventoryDialog{width:min(1150px,calc(100vw - 16px));max-height:calc(100dvh - 16px);margin:auto;padding:0;border:3px solid #8d503c;border-radius:20px;background:repeating-linear-gradient(0deg,#532b50 0px,#60365b 4px,#60365b 30px,#482842 32px);color:#51243c;box-shadow:0 0 0 2px #efb87b,inset 0 0 0 2px #e6a26b,0 24px 80px #10091dcc;font:600 14px/1.4 system-ui;overflow:auto}
#cityInventoryDialog::backdrop{background:#1c1028aa;backdrop-filter:blur(4px)}
#cityInventoryDialog *{box-sizing:border-box}
#cityInventoryDialog button{font:inherit;color:inherit;border:1px solid #be8e73;background:linear-gradient(#fff2df,#eecdb0);border-radius:10px;min-width:0;min-height:34px;padding:7px 10px;cursor:pointer;box-shadow:inset 0 1px 0 #fff8}
#cityInventoryDialog button:disabled{opacity:.45;cursor:default}
#cityInventoryDialog button:focus-visible{outline:3px solid #ad68ef;outline-offset:2px}
.ki-wrap{padding:12px;position:relative}
.ki-head{position:relative;min-height:106px;display:grid;place-items:center;isolation:isolate;background:radial-gradient(ellipse at 50% 100%,#ae75ca,#633e83 60%,#4a2d60);border:2px solid #d89969;border-radius:16px 16px 8px 8px;box-shadow:inset 0 0 18px #27173c;overflow:hidden}
.ki-head::before,.ki-head::after{content:'';position:absolute;top:-5px;width:clamp(140px,31%,310px);height:115px;background:url('./city-art/inventory-floral.svg') left top/100% auto no-repeat;z-index:-1;pointer-events:none}
.ki-head::before{left:-6px}.ki-head::after{right:-6px;transform:scaleX(-1)}
.ki-brand{display:grid;place-items:center;padding:7px 0 0;z-index:1}
.ki-crest{padding:5px 25px;border:2px solid #edba73;border-radius:50% 50% 15px 15px;background:linear-gradient(#7141a0,#43285f);color:#fff5dc;text-align:center;font:800 23px/1 Georgia,serif;letter-spacing:.06em;text-shadow:0 2px 2px #2f173f;box-shadow:0 2px 6px #2a173d}
.ki-crest small{display:block;font:italic 700 15px Georgia,serif;color:#ffd08c;letter-spacing:0}
.ki-title{font:800 clamp(25px,4vw,34px)/1.1 Georgia,serif;margin:0 0 -1px;padding:4px 34px;background:linear-gradient(#fff7e7,#f9d9ad);border:2px solid #c18352;border-radius:18px;box-shadow:0 3px 0 #693d35,inset 0 0 0 2px #ffefcf;color:#643347}
#cityInventoryDialog .ki-close{position:absolute;right:9px;top:9px;z-index:3;background:linear-gradient(#bc80ef,#75429d);color:#fff;border:2px solid #f8d8ff;min-width:37px;font-size:22px;padding:0 8px}
.ki-body{display:grid;grid-template-columns:minmax(118px,1.05fr) minmax(0,3.35fr) minmax(180px,1.5fr);gap:8px;margin-top:9px;align-items:stretch}
.ki-wood{border:2px solid #b8784e;box-shadow:0 2px 0 #382038,inset 0 0 0 2px #edb883;border-radius:15px;background:linear-gradient(115deg,#b47a50,#754332 50%,#a56c48);padding:5px;min-width:0}
.ki-paper{background:linear-gradient(140deg,#fff4e1,#f4ddbf);border:1px solid #c49672;border-radius:10px;box-shadow:inset 0 0 0 2px #fff0d8,inset 0 0 20px #d2a37d22;min-width:0}
.ki-bag{display:flex;flex-direction:column;gap:7px;align-items:stretch;text-align:center;background:radial-gradient(ellipse at 50% 25%,#8e5caf,#4a2b61 76%);padding:8px;color:#fff3d9;height:100%}
.ki-bag-art{width:100%;height:clamp(90px,17vw,170px);object-fit:contain;filter:drop-shadow(0 5px 7px #1a102c88)}
.ki-ribbon{margin:0;font:700 17px Georgia,serif;color:#693943;background:linear-gradient(#fff0d4,#eac298);border:1px solid #ac714e;border-radius:7px;padding:7px 3px;box-shadow:0 2px 0 #6c3b32}
.ki-count{padding:10px 6px;color:#562c45;text-align:left}.ki-count strong{display:block;text-align:center;font:800 24px Georgia,serif;margin:4px 0}
.ki-muted{font-size:11px;color:#91634e;font-weight:500}
.ki-bag-note{font-size:11px;color:#f3d6f7;margin-top:auto;padding:12px 3px}
.ki-center{display:flex;flex-direction:column;gap:6px;min-width:0}
.ki-tabs{display:flex;gap:4px;overflow:auto;padding:2px 1px 4px;scrollbar-width:thin;scrollbar-color:#b676d0 #66405b}
#cityInventoryDialog .ki-tabs button{white-space:nowrap;font-size:12px;padding:6px 10px}
#cityInventoryDialog .ki-tabs button[aria-pressed=true]{background:linear-gradient(#b778e9,#8150b3);color:white;border-color:#f6dcff;box-shadow:0 0 0 1px #b96de8,inset 0 0 0 1px #d5a7fb}
.ki-main{padding:9px;flex:1}
.ki-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}
#cityInventoryDialog .ki-item,.ki-empty,#cityInventoryDialog .ki-quick-slot{position:relative;display:grid;place-items:center;aspect-ratio:1;min-height:0;padding:3px;border:1px solid #c39779;border-radius:10px;background:linear-gradient(145deg,#e3bda0,#f6ddc1 55%,#f7e4cd);box-shadow:inset 0 2px 4px #ae775328,0 1px 0 #fff9ec}
#cityInventoryDialog .ki-item[aria-pressed=true],#cityInventoryDialog .ki-quick-slot[aria-pressed=true]{background:radial-gradient(ellipse,#dfc5ff,#a56ed8);border-color:#9c50d9;box-shadow:inset 0 0 0 2px #fff0ff,0 0 0 2px #b66be8,0 0 12px #c87dff99}
#cityInventoryDialog .ki-item:hover,#cityInventoryDialog .ki-quick-slot:hover{border-color:#9c50d9}
.ki-empty{opacity:.75}
.ki-image{height:100%;width:100%;display:grid;place-items:center;font-size:clamp(18px,3vw,37px);min-height:0;min-width:0}
.ki-image img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 2px #46243d33);pointer-events:none}
.ki-qty{position:absolute;bottom:3px;right:3px;font-size:clamp(10px,1.5vw,13px);line-height:1.2;min-width:17px;padding:2px 4px;background:#783d60;border:1px solid #ffe4cc;color:#fff;border-radius:7px;text-align:center;font-variant-numeric:tabular-nums;pointer-events:none}
.ki-rarity{position:absolute;left:5px;bottom:5px;width:8px;height:8px;border:1px solid #fff;border-radius:50%;background:var(--item-color);box-shadow:0 1px 2px #653b51}
.ki-detail{height:100%;padding:12px;display:flex;flex-direction:column;gap:7px}
.ki-preview{display:grid;place-items:center;aspect-ratio:1;max-height:165px;margin:0 auto;width:min(100%,170px);background:radial-gradient(ellipse at 50% 60%,#b18bdc,#51396f 70%);border:3px double #e3b47e;border-radius:15px;padding:12px}
.ki-preview .ki-image{font-size:55px}
.ki-detail h3{margin:0;text-align:center;font:800 20px/1.2 Georgia,serif;overflow-wrap:anywhere}
.ki-desc{font-size:12px;font-weight:500;line-height:1.45;overflow-wrap:anywhere;margin:2px 0;color:#643c48}
.ki-flourish{height:12px;text-align:center;color:#ad68ba;font-size:14px;line-height:12px;letter-spacing:.2em}
.ki-row{display:flex;justify-content:space-between;align-items:baseline;gap:6px;padding:5px 0;border-bottom:1px solid #d7b49466;font-size:12px}
.ki-row span{color:#885b4c;font-weight:500}.ki-row strong{text-align:right;overflow-wrap:anywhere}
.ki-actions{display:grid;gap:5px;margin-top:auto}
#cityInventoryDialog .ki-primary{background:linear-gradient(#ac72dd,#76479e);color:#fff;border-color:#b883dd}
.ki-state{padding:6px 4px;font-size:12px;color:#87583f;text-align:center;overflow-wrap:anywhere}
.ki-footer{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:7px;flex-wrap:wrap}
.ki-footer div{display:flex;gap:4px}
#cityInventoryDialog .ki-footer button{font-size:11px;padding:4px 8px;min-height:28px}
.ki-bottom{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;margin-top:10px;padding:8px 10px}
.ki-quick-wrap{display:flex;gap:8px;align-items:center;min-width:0}
.ki-quick-label{font:700 15px Georgia,serif;color:#ffe9c9;white-space:nowrap}
.ki-quick{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;flex:1;min-width:0}
.ki-quick-slot{max-width:65px}
.ki-key{position:absolute;top:1px;left:3px;color:#693a54;font-size:10px;line-height:1;background:#fff0da;border-radius:4px;padding:2px 3px;z-index:1}
.ki-wallet{white-space:nowrap;border:2px solid #e3b577;border-radius:40px;background:linear-gradient(#8050a3,#502c67);color:#fff2d7;padding:9px 14px;font:800 clamp(14px,2vw,20px) Georgia,serif;box-shadow:0 2px 0 #42273f}
.ki-hint{color:#f5d8f2;font-size:11px;margin:5px 4px 0;text-align:center}
#cityInventoryOpen{position:fixed;right:12px;bottom:82px;z-index:82;min-height:42px;padding:8px 13px;border-radius:13px;background:linear-gradient(#725198,#42315e);border:1px solid #c4a4ef;color:white;font:700 12px system-ui;box-shadow:0 4px 12px #140d2977}
@media(max-width:760px){.ki-body{grid-template-columns:minmax(0,1fr) minmax(145px,.65fr)}.ki-bag-shell{grid-column:1/-1}.ki-bag{flex-direction:row;align-items:center;padding:3px 8px;gap:8px}.ki-bag-art{width:43px;height:43px}.ki-bag .ki-ribbon{font-size:13px;white-space:nowrap;padding:5px}.ki-count{display:flex;align-items:center;gap:6px;padding:4px 8px;font-size:11px}.ki-count strong{font-size:18px;margin:0}.ki-bag-note{display:none}.ki-detail{padding:8px}.ki-quick-label{display:none}.ki-bottom{gap:6px;padding:5px}.ki-wallet{padding:6px 9px}.ki-head{min-height:88px}.ki-head::before,.ki-head::after{height:90px}}
@media(max-width:480px){.ki-wrap{padding:6px}.ki-body{grid-template-columns:1fr;gap:5px}.ki-head{min-height:76px}.ki-crest{font-size:17px;padding:4px 17px}.ki-crest small{font-size:12px}.ki-title{font-size:23px;padding:3px 22px}.ki-main{padding:5px}.ki-grid{gap:4px}.ki-detail{display:grid;grid-template-columns:72px minmax(0,1fr);gap:5px 9px}.ki-preview{grid-row:1/4;max-height:72px;padding:4px}.ki-detail h3{text-align:left;font-size:16px;align-self:center}.ki-detail .ki-flourish{display:none}.ki-detail .ki-row,.ki-detail .ki-actions,.ki-detail .ki-state{grid-column:1/-1}.ki-detail .ki-row{font-size:11px;padding:3px}.ki-actions{grid-template-columns:1fr 1fr}.ki-bottom{grid-template-columns:1fr}.ki-wallet{justify-self:end}.ki-quick-slot{max-width:none}.ki-quick{gap:3px}.ki-qty{right:1px;bottom:1px;padding:1px 2px;min-width:12px}.ki-key{font-size:9px;padding:1px 2px}.ki-tabs{margin:0}}

/* Illustrated v4: isolated from the city's global header/footer rules. */
#cityInventoryDialog{width:min(1360px,calc(100vw - 32px));max-height:calc(100dvh - 24px);border:5px solid #78472e;border-radius:19px;background:repeating-linear-gradient(0deg,#613b56 0 2px,#70475d 2px 25px,#4c2c43 26px 28px);box-shadow:0 0 0 2px #d9a36d,0 0 0 4px #593a38,inset 0 0 0 2px #f3c48a,0 25px 85px #10091ddc;font-size:15px}
#cityInventoryDialog .ki-wrap{padding:12px}
#cityInventoryDialog .ki-head{position:relative;inset:auto;display:flex;justify-content:center;align-items:center;min-height:118px;overflow:visible;isolation:isolate;border:3px solid #aa7148;border-radius:16px 16px 9px 9px;background:radial-gradient(ellipse at 50% 50%,#bb88d4 0,#795097 45%,#422c5b 95%);box-shadow:inset 0 0 0 2px #ecc08a,inset 0 -10px 30px #37244388,0 3px 0 #472b37}
#cityInventoryDialog .ki-head::before,#cityInventoryDialog .ki-head::after{width:min(37%,420px);height:132px;top:-10px;z-index:0;filter:drop-shadow(0 4px 3px #30153b55)}
#cityInventoryDialog .ki-brand{position:relative;z-index:1;padding:0}
#cityInventoryDialog .ki-crest{font-size:27px;padding:8px 34px 6px;border:3px double #ffd08f;box-shadow:0 3px 0 #52304f,0 0 18px #d097f655}
#cityInventoryDialog .ki-title{font-size:31px;padding:6px 45px;border:3px double #ad744b;border-radius:14px;box-shadow:0 3px 0 #58332e,inset 0 0 10px #e1b78680}
#cityInventoryDialog .ki-tabs{margin:10px 0 4px;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;overflow:visible;padding:4px}
#cityInventoryDialog .ki-tabs button{display:flex;align-items:center;justify-content:center;gap:6px;min-height:38px;padding:7px 12px;font-size:13px;font-weight:750;border:1.5px solid #c99063;border-radius:9px;white-space:nowrap;box-shadow:0 2px 0 #59353a,inset 0 1px 0 #fffaf0}
.ki-tab-icon{font-size:17px;line-height:1}.ki-tab-count{font-size:11px;padding:1px 5px;border-radius:9px;background:#8c52601c;color:inherit}
#cityInventoryDialog .ki-body{grid-template-columns:minmax(150px,1fr) minmax(0,3.1fr) minmax(215px,1.45fr);gap:10px;margin-top:4px}
#cityInventoryDialog .ki-wood{padding:7px;border:3px solid #9b5e36;background:repeating-linear-gradient(0deg,#b77a4e 0,#ba8055 5px,#a76a43 6px,#99613f 30px,#7b462f 32px);box-shadow:inset 0 0 0 2px #ecc092,0 3px 0 #4e2b2f}
#cityInventoryDialog .ki-paper{border:2px solid #d1a47b;background:radial-gradient(ellipse at 30% 0,#fff9ea,#f5dec1);box-shadow:inset 0 0 0 2px #fff5df,inset 0 0 18px #c28b5f24}
#cityInventoryDialog .ki-main{padding:12px}
#cityInventoryDialog .ki-grid{gap:7px;grid-template-columns:repeat(6,minmax(0,1fr))}
#cityInventoryDialog .ki-item,#cityInventoryDialog .ki-empty{border:1.5px solid #cca17f;border-radius:11px;background:radial-gradient(ellipse at 45% 35%,#f9e8d1,#e6c2a3);box-shadow:inset 0 2px 5px #9c684726,0 1px 0 #fff8e7;overflow:hidden}
#cityInventoryDialog .ki-item{padding:2px;min-height:0}
#cityInventoryDialog .ki-item[aria-pressed=true]{background:radial-gradient(ellipse,#e6c9ff,#a66ed6);border-color:#a45acb;box-shadow:inset 0 0 0 2px #fff3ff,0 0 0 2px #b571df,0 0 13px #b36ceb99}
#cityInventoryDialog .ki-image{position:relative;overflow:hidden}
.ki-fish-image img{transform:none}
#cityInventoryDialog .ki-bag{background:radial-gradient(ellipse at 50% 15%,#a277c5,#56346f 64%,#382249);padding:12px 8px;gap:10px;position:relative;overflow:hidden}
#cityInventoryDialog .ki-bag-art{height:clamp(100px,18vh,185px);position:relative;z-index:1}
#cityInventoryDialog .ki-count{padding:12px 10px;border-radius:9px}
#cityInventoryDialog .ki-count strong{font-size:30px}
.ki-bag-scene{flex:1;min-height:85px;margin-top:auto;background:url('./city-art/inventory-town.svg') center bottom/contain no-repeat;opacity:.95}
#cityInventoryDialog .ki-detail{padding:15px;gap:9px}
#cityInventoryDialog .ki-preview{width:min(100%,190px);max-height:180px;border:5px double #e7bb83;border-radius:13px;background:radial-gradient(ellipse at 48% 45%,#b69ae7,#624286 60%,#432f62);box-shadow:0 3px 0 #b98b64,inset 0 0 18px #3e215b70}
#cityInventoryDialog .ki-detail h3{font-size:clamp(19px,2vw,25px);padding:8px 3px;background:linear-gradient(#ffe9c8,#e9c39d);border:1px solid #c58c5f;border-radius:8px;box-shadow:0 2px 0 #d5ab85}
#cityInventoryDialog .ki-row{font-size:13px;padding:7px 0}
#cityInventoryDialog .ki-desc{font-size:13px}
#cityInventoryDialog .ki-bottom{margin-top:10px;padding:9px 12px}
#cityInventoryDialog .ki-wallet{font-size:20px;border:3px double #ffd297}
#cityInventoryDialog .ki-muted{font-size:12px}
#cityInventoryDialog .ki-hint{font-size:12px}
#cityQuickbar{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:81;max-width:calc(100vw - 24px);width:min(620px,55vw);padding:5px 9px 8px;border:2px solid #d5a168;border-radius:13px;background:linear-gradient(#80503d,#4e2e45);box-shadow:0 4px 14px #140c26aa,inset 0 0 0 1px #b87d53;pointer-events:auto;user-select:none}
#cityQuickbar .ki-world-name{font:700 12px Georgia,serif;color:#ffe8c6;text-align:center;margin:0 0 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cityQuickbar .ki-world-slots{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}
#cityQuickbar .ki-world-slot{position:relative;display:grid;place-items:center;aspect-ratio:1;min-width:0;min-height:0;padding:2px;border:1px solid #d0a27a;border-radius:7px;background:linear-gradient(145deg,#f9e5ca,#d8ac8b);box-shadow:inset 0 1px 3px #fff5df;overflow:hidden;color:#64374e}
#cityQuickbar .ki-world-slot[aria-pressed=true]{background:radial-gradient(ellipse,#dec0fc,#9f6ace);border-color:#fff0fd;box-shadow:0 0 0 2px #b97cee,0 0 9px #bc81f9}
#cityQuickbar .ki-image{font-size:24px;pointer-events:none}
#cityQuickbar .ki-image img{pointer-events:none}
#cityQuickbar .ki-key{top:2px;left:2px;pointer-events:none}
#cityQuickbar .ki-qty{font-size:10px;padding:1px 3px}
body:has(dialog[open]) #cityQuickbar,body:has(#cityFishingSurface:not([hidden])) #cityQuickbar,body:has(#cityFishingCatch:not([hidden])) #cityQuickbar{display:none}
@media(min-width:761px) and (max-height:820px){#cityInventoryDialog .ki-head{min-height:91px}#cityInventoryDialog .ki-head::before,#cityInventoryDialog .ki-head::after{height:102px}#cityInventoryDialog .ki-crest{font-size:21px;padding:5px 27px}#cityInventoryDialog .ki-title{font-size:25px;padding:4px 35px}#cityInventoryDialog .ki-grid{grid-template-columns:repeat(6,minmax(0,1fr));width:min(100%,calc((100dvh - 275px)*1.2));margin:auto}#cityInventoryDialog .ki-preview{max-height:125px;width:125px}#cityInventoryDialog .ki-detail{padding:10px;gap:5px}#cityInventoryDialog .ki-row{padding:4px 0}}
@media(max-width:760px){#cityInventoryDialog{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);border-width:3px}#cityInventoryDialog .ki-wrap{padding:7px}#cityInventoryDialog .ki-head{min-height:83px}#cityInventoryDialog .ki-head::before,#cityInventoryDialog .ki-head::after{height:86px}#cityInventoryDialog .ki-crest{font-size:20px;padding:4px 20px}#cityInventoryDialog .ki-title{font-size:24px;padding:4px 22px}#cityInventoryDialog .ki-body{grid-template-columns:minmax(0,1fr) minmax(140px,.66fr);gap:6px}#cityInventoryDialog .ki-bag-shell{grid-column:1/-1}#cityInventoryDialog .ki-bag{flex-direction:row;align-items:center;padding:4px 8px}#cityInventoryDialog .ki-bag-art{height:46px;width:46px}#cityInventoryDialog .ki-count{padding:4px 8px}#cityInventoryDialog .ki-count strong{font-size:20px}#cityInventoryDialog .ki-bag-scene{display:none}#cityInventoryDialog .ki-tabs{gap:3px;margin:4px 0}#cityInventoryDialog .ki-tabs button{font-size:11px;padding:5px 7px;min-height:30px}#cityInventoryDialog .ki-main{padding:6px}#cityInventoryDialog .ki-grid{gap:4px}#cityInventoryDialog .ki-detail{padding:8px}#cityInventoryDialog .ki-row{font-size:11px;padding:3px 0}#cityInventoryDialog .ki-wallet{font-size:15px}#cityQuickbar{width:min(460px,calc(100vw - 24px));bottom:calc(132px + env(safe-area-inset-bottom,0px));padding:4px 6px 6px}#cityQuickbar .ki-world-name{font-size:11px;margin-bottom:3px}#cityQuickbar .ki-world-slots{gap:3px}#cityQuickbar .ki-image{font-size:19px}#cityQuickbar .ki-key{font-size:9px}#cityQuickbar .ki-qty{font-size:9px}}
@media(max-width:480px){#cityInventoryDialog .ki-body{grid-template-columns:1fr}#cityInventoryDialog .ki-preview{width:72px;max-height:72px;padding:4px}#cityInventoryDialog .ki-detail h3{font-size:17px}#cityInventoryDialog .ki-bottom{padding:6px}#cityInventoryDialog .ki-tabs button{gap:3px}#cityInventoryDialog .ki-tab-icon{font-size:14px}#cityInventoryDialog .ki-tab-count{font-size:10px;padding:1px 3px}}

/* V3 asset-backed interface. All artwork is independent of the item data. */
#cityInventoryDialog{background:#57344d url('./city-art/inventory-wood-v3.svg') center/360px 72px repeat;border:4px solid #633a32;box-shadow:0 0 0 2px #e6b77f,0 0 0 5px #65382e,0 20px 85px #10091de0}
#cityInventoryDialog .ki-wrap{background:linear-gradient(115deg,#52294196,#77425e8c 48%,#442a49bd);border-radius:12px;padding:12px}
#cityInventoryDialog .ki-head{min-height:126px;overflow:hidden;background:radial-gradient(ellipse at 50% 80%,#b58acb 0,#79509a 42%,#3e2b5a 100%);border:0;border-radius:12px;border-image:url('./city-art/inventory-frame-v3.svg') 15 fill / 10px stretch;box-shadow:0 4px 5px #2e173a99}
#cityInventoryDialog .ki-head::before,#cityInventoryDialog .ki-head::after{background-image:url('./city-art/inventory-floral-v3.svg');width:min(37%,430px);height:155px;top:-5px;filter:drop-shadow(0 3px 3px #2b17444d);pointer-events:none}
#cityInventoryDialog .ki-head::before{left:3px}#cityInventoryDialog .ki-head::after{right:3px}
#cityInventoryDialog .ki-head{border-image-source:none;border:3px solid #a36c46;box-shadow:inset 0 0 0 2px #efc28e,inset 0 -14px 24px #2e184c77,0 4px 0 #553037}
#cityInventoryDialog .ki-brand{display:flex;flex-direction:column;align-items:center;padding:4px 0;gap:0}
#cityInventoryDialog .ki-crest{min-width:225px;height:82px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:0;background:url('./city-art/inventory-crest-v3.svg') center/100% 100% no-repeat;border:0;border-radius:0;box-shadow:none;font-size:29px;padding:24px 20px 14px;text-shadow:0 2px 2px #30203e}
#cityInventoryDialog .ki-crest small{font-size:16px}
#cityInventoryDialog .ki-title{position:relative;z-index:2;margin-top:-6px;min-width:255px;text-align:center;background:linear-gradient(#fff8e6,#f5d5aa);border:2px solid #b78355;border-radius:9px;box-shadow:0 3px 0 #6f4538,inset 0 0 0 2px #ffe5bf;font-size:28px;padding:5px 22px}
#cityInventoryDialog .ki-tabs{gap:6px;padding:6px 0;margin:6px 0 2px}
#cityInventoryDialog .ki-tabs button{background:linear-gradient(#fff1da,#e6bc96);font-family:Georgia,serif;font-weight:700;box-shadow:0 2px 0 #57332d,inset 0 0 0 1px #ffefda;gap:5px}
#cityInventoryDialog .ki-tabs button[aria-pressed=true]{background:linear-gradient(#c78bf1,#8653b5 60%,#6d4298);box-shadow:0 0 0 1px #f0cbff,0 2px 5px #33194b,inset 0 0 0 1px #edc8ff}
.ki-tab-art{width:21px;height:21px;object-fit:contain;flex:none;filter:drop-shadow(0 1px 0 #fff5d7)}
#cityInventoryDialog .ki-wood{background:#925c3d url('./city-art/inventory-wood-v3.svg') center/360px 72px repeat;border:2px solid transparent;padding:10px;border-radius:13px;border-image:url('./city-art/inventory-frame-v3.svg') 15 / 11px stretch;box-shadow:0 3px 4px #2a183a99}
#cityInventoryDialog .ki-paper{border:1px solid #cd9d72;border-radius:8px;background:radial-gradient(ellipse at 48% 10%,#fff5e2,#f3dbb8 84%,#ebc9a5);box-shadow:inset 0 0 0 2px #fff0d5,inset 0 0 18px #c98e5b22}
#cityInventoryDialog .ki-bag{background:radial-gradient(ellipse at 50% 15%,#a579c0,#57366e 70%,#402a55);position:relative;overflow:hidden;padding:10px 7px;gap:10px}
#cityInventoryDialog .ki-bag-art{height:clamp(120px,20vh,205px);filter:drop-shadow(0 6px 7px #2d184d88)}
#cityInventoryDialog .ki-ribbon{font-size:18px;border:2px solid #d0a16e;background:linear-gradient(#fff0d1,#e6b783);box-shadow:0 2px 0 #603647,inset 0 0 0 1px #fff0ce;padding:8px 3px}
#cityInventoryDialog .ki-count{padding:12px 9px}
.ki-unit-count{text-align:center;font-size:12px;font-weight:650;color:#885b48;border-top:1px solid #d6ad8666;padding-top:5px}
#cityInventoryDialog .ki-bag-scene{background-image:url('./city-art/inventory-town-v3.svg');background-size:100% auto;background-position:center bottom;min-height:110px;flex:1;margin:0 -3px -4px;border-radius:8px;filter:drop-shadow(0 2px 2px #40234c)}
#cityInventoryDialog .ki-main{padding:10px}
#cityInventoryDialog .ki-grid{gap:5px}
#cityInventoryDialog .ki-item,#cityInventoryDialog .ki-empty{background:radial-gradient(ellipse at 52% 45%,#f9e7cc,#e6c4a2);border:1.5px solid #c39168;box-shadow:inset 0 2px 5px #8e563f33,inset 0 -2px 1px #fff3da,0 1px 0 #fff9e9;border-radius:9px}
#cityInventoryDialog .ki-item[data-rarity]{border-color:var(--item-color);box-shadow:inset 0 0 0 1px #fff8,inset 0 -2px 3px #8e563f22}
#cityInventoryDialog .ki-item[aria-pressed=true]{background:radial-gradient(ellipse,#e9cfff,#b278da 80%);box-shadow:inset 0 0 0 2px #fff2ff,0 0 0 2px #a76bdc,0 0 12px #d69cfa;z-index:1}
#cityInventoryDialog .ki-item:hover{transform:translateY(-1px);z-index:2}
#cityInventoryDialog .ki-rarity,#cityQuickbar .ki-rarity{width:7px;height:7px;border-radius:2px;transform:rotate(45deg);bottom:5px;left:5px}
#cityInventoryDialog .ki-detail{padding:12px;gap:8px}
#cityInventoryDialog .ki-preview{position:relative;border:2px solid transparent;border-image:url('./city-art/inventory-frame-v3.svg') 15 / 10px stretch;border-radius:12px;background:radial-gradient(ellipse at 48% 45%,#b69ae7,#65458d 62%,#422c5e);box-shadow:0 4px 5px #895e6744,inset 0 0 20px #281a4c66;padding:15px}
#cityInventoryDialog .ki-detail h3{border:2px solid #c69063;box-shadow:0 2px 0 #b88d61,inset 0 0 0 1px #ffe8bf;font-size:23px}
#cityInventoryDialog .ki-row{font-size:13px;line-height:1.35;padding:6px 0}
#cityInventoryDialog .ki-primary{background:linear-gradient(#ca92ee,#9b64c9 45%,#7844a7);border:1.5px solid #dcadf4;box-shadow:0 2px 0 #5c367e,inset 0 1px 0 #f5d9ff}
#cityInventoryDialog .ki-bottom{padding:8px 10px;gap:12px;grid-template-columns:minmax(0,1fr) auto}
#cityInventoryDialog .ki-quick-wrap{gap:10px;justify-content:flex-start}
#cityInventoryDialog .ki-quick{flex:0 1 710px;width:100%;gap:4px;grid-template-columns:repeat(10,minmax(0,1fr))}
#cityInventoryDialog .ki-quick-slot{max-width:none;width:100%;border-radius:7px;border:1.5px solid #c09268;box-shadow:inset 0 2px 4px #8b553e33,inset 0 -2px 0 #fff0d7;background:linear-gradient(145deg,#f9e7cd,#e7c19b)}
#cityInventoryDialog .ki-quick-slot[aria-pressed=true]{background:radial-gradient(ellipse,#efd9ff,#ad76d6);box-shadow:0 0 0 2px #c48cf5,inset 0 0 0 1px #fff1ff}
#cityInventoryDialog .ki-wallet{border:3px double #f5ce8d;background:linear-gradient(#9462bb,#53316d);box-shadow:0 2px 0 #4b2d42,inset 0 1px 0 #e2b9fc}
#cityQuickbar{background:#875338 url('./city-art/inventory-wood-v3.svg') center/360px 72px repeat;border:2px solid transparent;border-image:url('./city-art/inventory-frame-v3.svg') 15 / 8px stretch;box-shadow:0 4px 12px #140c26bb;padding:8px 9px}
#cityQuickbar .ki-world-slots{gap:3px}
#cityQuickbar .ki-world-slot{border:1.5px solid #c2936a;background:linear-gradient(145deg,#f9e7cd,#e7c19b);border-radius:7px;box-shadow:inset 0 2px 3px #8b553e33,inset 0 -2px 0 #fff0d7}
#cityQuickbar .ki-world-slot[aria-pressed=true]{background:radial-gradient(ellipse,#edd3ff,#a46bd2);box-shadow:0 0 0 2px #c88af2,inset 0 0 0 1px #fff2ff}
@media(min-width:761px) and (max-height:820px){#cityInventoryDialog .ki-head{min-height:101px}#cityInventoryDialog .ki-crest{min-width:190px;height:66px;font-size:24px;padding:20px 15px 11px}#cityInventoryDialog .ki-crest small{font-size:13px}#cityInventoryDialog .ki-title{font-size:23px;padding:4px 18px;min-width:210px}#cityInventoryDialog .ki-grid{width:min(100%,calc((100dvh - 308px)*1.2))}#cityInventoryDialog .ki-bag-art{height:clamp(95px,18vh,160px)}#cityInventoryDialog .ki-bag-scene{min-height:70px}#cityInventoryDialog .ki-detail{gap:5px;padding:9px}#cityInventoryDialog .ki-row{padding:4px 0}}
@media(max-width:760px){#cityInventoryDialog .ki-head{min-height:89px}#cityInventoryDialog .ki-crest{height:57px;min-width:165px;font-size:21px;padding:15px 12px 9px}#cityInventoryDialog .ki-crest small{font-size:12px}#cityInventoryDialog .ki-title{font-size:20px;min-width:180px;padding:3px 12px}#cityInventoryDialog .ki-wood{padding:7px;border-image-width:8px}#cityInventoryDialog .ki-bag{padding:5px 6px;gap:7px}#cityInventoryDialog .ki-bag-art{height:52px;width:52px}#cityInventoryDialog .ki-count{padding:4px 7px;display:flex;flex-wrap:wrap;justify-content:center}#cityInventoryDialog .ki-count strong{font-size:18px}.ki-unit-count{display:none}#cityInventoryDialog .ki-ribbon{font-size:13px;padding:5px}#cityInventoryDialog .ki-tabs{gap:4px;padding:3px 0}#cityInventoryDialog .ki-tabs button{font-size:11px;gap:4px;padding:4px 6px}.ki-tab-art{width:17px;height:17px}#cityInventoryDialog .ki-grid{gap:4px}#cityInventoryDialog .ki-main{padding:5px}#cityInventoryDialog .ki-detail{padding:7px;gap:5px}#cityInventoryDialog .ki-detail h3{font-size:17px}#cityInventoryDialog .ki-row{font-size:11px;padding:3px 0}#cityInventoryDialog .ki-wallet{font-size:15px}#cityInventoryDialog .ki-bottom{gap:6px;padding:7px}#cityInventoryDialog .ki-quick{flex:1;gap:3px}}
@media(max-width:480px){#cityInventoryDialog .ki-bottom{grid-template-columns:1fr}#cityInventoryDialog .ki-preview{padding:8px}#cityInventoryDialog .ki-quick-wrap{gap:3px}}

/* Final visual integration: one slot language for inventory and in-world HUD. */
#cityInventoryDialog{--ki-cell:clamp(40px,calc((100dvh - 330px)/5),90px);width:min(1320px,calc(100vw - 28px))}
#cityInventoryDialog .ki-body{grid-template-columns:minmax(145px,1fr) minmax(0,3fr) minmax(210px,1.45fr);align-items:stretch}
#cityInventoryDialog .ki-center,#cityInventoryDialog .ki-center>.ki-wood,#cityInventoryDialog .ki-main{display:flex;flex-direction:column;flex:1;min-width:0}
#cityInventoryDialog .ki-grid{width:100%;max-width:calc(var(--ki-cell)*6 + 25px);margin:auto;gap:5px;align-content:start}
#cityInventoryDialog .ki-item,#cityInventoryDialog .ki-empty,#cityInventoryDialog .ki-quick-slot,#cityQuickbar .ki-world-slot{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(155deg,#fef1d9,#f1d5af 55%,#e6ba91);border:1.5px solid #b98b62;box-shadow:inset 0 0 0 2px #fff2d780,inset 0 3px 5px #98613d2b,0 1px 0 #fff1d1}
#cityInventoryDialog .ki-empty{opacity:1;background:radial-gradient(ellipse at 50% 40%,#f6e1c1,#e8c6a1);box-shadow:inset 0 2px 4px #8e563f26,inset 0 0 0 1px #ffe5c4}
#cityInventoryDialog .ki-item .ki-image,#cityInventoryDialog .ki-quick-slot .ki-image,#cityQuickbar .ki-world-slot .ki-image{width:100%;height:100%;min-width:0;min-height:0;position:absolute;inset:0;pointer-events:none}
#cityInventoryDialog .ki-item img,#cityInventoryDialog .ki-quick-slot img,#cityQuickbar .ki-world-slot img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 2px #51334a22);transform:none}
#cityInventoryDialog .ki-item[data-rarity],#cityInventoryDialog .ki-quick-slot[data-rarity],#cityQuickbar .ki-world-slot[data-rarity]{border-color:color-mix(in srgb,var(--item-color) 65%,#745743);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--item-color) 38%,transparent),inset 0 2px 4px #88583724}
#cityInventoryDialog .ki-item[data-rarity="legendary"],#cityInventoryDialog .ki-quick-slot[data-rarity="legendary"],#cityQuickbar .ki-world-slot[data-rarity="legendary"]{background:radial-gradient(ellipse,#fff1ca,#ebc68c)}
#cityInventoryDialog .ki-item[data-rarity="mythic"],#cityInventoryDialog .ki-quick-slot[data-rarity="mythic"],#cityQuickbar .ki-world-slot[data-rarity="mythic"]{background:radial-gradient(ellipse,#ffebed,#e8b3c9)}
#cityInventoryDialog .ki-item[aria-pressed=true],#cityInventoryDialog .ki-quick-slot[aria-pressed=true],#cityQuickbar .ki-world-slot[aria-pressed=true]{background:radial-gradient(ellipse at 45% 35%,#f1ddff,#b783db 80%);border-color:#9b61ca;box-shadow:inset 0 0 0 2px #fff0ff,0 0 0 2px #c08be9,0 0 9px #cf9aff99;z-index:1}
#cityInventoryDialog .ki-quick-slot.ki-awaiting{outline:1px dashed #a56fd0;outline-offset:-4px;cursor:copy}
#cityInventoryDialog .ki-qty,#cityQuickbar .ki-qty{z-index:2;font-size:11px;font-weight:800;background:#693b62;color:#fff5e3;border:1px solid #f7dcb3}
#cityInventoryDialog .ki-rarity,#cityQuickbar .ki-rarity{z-index:2;bottom:6px;left:6px;border:1px solid #fff6d8;box-shadow:0 1px 2px #593c4c99}
#cityInventoryDialog .ki-detail{overflow:hidden}
#cityInventoryDialog .ki-preview{width:min(100%,180px);height:clamp(90px,18vh,180px);aspect-ratio:1;min-height:0;max-height:none;padding:9px;background:radial-gradient(ellipse at 48% 45%,#d0afea,#8260a6 58%,#56346f);box-shadow:0 3px 3px #6b435d38,inset 0 0 18px #36234e55}
#cityInventoryDialog .ki-preview .ki-image{width:100%;height:100%;min-height:0;position:relative}
#cityInventoryDialog .ki-preview .ki-image img{position:absolute;inset:0;object-fit:contain;transform:none;filter:drop-shadow(0 3px 3px #41284b33)}
.ki-rarity-label{align-self:center;max-width:100%;padding:3px 12px;border-radius:20px;border:1px solid color-mix(in srgb,var(--item-color) 65%,#876246);background:color-mix(in srgb,var(--item-color) 35%,#fff2d7);color:#583648;font-size:12px;font-weight:750;line-height:1.2}
#cityInventoryDialog .ki-quick-wrap{min-width:0;gap:8px}
#cityInventoryDialog .ki-quick{flex:1;max-width:650px;gap:4px}
#cityInventoryDialog .ki-quick-slot{min-width:0;max-width:60px}
#cityInventoryDialog .ki-bottom{justify-content:center}
#cityQuickbar{width:min(590px,54vw);padding:7px 9px 9px}
#cityQuickbar .ki-world-name{color:#fff0cd;text-shadow:0 1px 2px #4c2d42;font-size:12px}
#cityQuickbar .ki-world-slots{gap:3px}
@media(min-width:761px) and (max-height:820px){#cityInventoryDialog{--ki-cell:clamp(38px,calc((100dvh - 300px)/5),82px)}#cityInventoryDialog .ki-preview{height:clamp(85px,16vh,135px);width:clamp(85px,16vh,135px)}#cityInventoryDialog .ki-row{padding:4px 0}#cityInventoryDialog .ki-detail h3{font-size:20px}}
@media(max-width:760px){#cityInventoryDialog{width:calc(100vw - 12px);--ki-cell:85px}#cityInventoryDialog .ki-body{grid-template-columns:minmax(0,1fr) minmax(140px,.66fr)}#cityInventoryDialog .ki-grid{max-width:none;gap:4px}#cityInventoryDialog .ki-preview{width:clamp(85px,20vw,125px);height:clamp(85px,20vw,125px)}#cityInventoryDialog .ki-quick-slot{max-width:none}#cityQuickbar{width:min(460px,calc(100vw - 24px));padding:5px 6px 7px}}
@media(max-width:480px){#cityInventoryDialog .ki-body{grid-template-columns:1fr}#cityInventoryDialog .ki-preview{width:72px;height:72px}#cityInventoryDialog .ki-rarity-label{justify-self:start;align-self:start;font-size:11px;padding:2px 7px}#cityInventoryDialog .ki-qty,#cityQuickbar .ki-qty{font-size:9px}}
@media(prefers-reduced-motion:no-preference){#cityInventoryDialog .ki-item,#cityInventoryDialog .ki-quick-slot,#cityQuickbar .ki-world-slot{transition:box-shadow 120ms,background-color 120ms,transform 120ms}}

#cityInventoryDialog .ki-sortbar{display:flex;gap:5px;justify-content:flex-end;align-items:center;margin:0 0 7px;flex-wrap:wrap}
#cityInventoryDialog .ki-sortbar select{min-width:0;max-width:100%;background:#f6e0c3;color:#693a4c;border:1px solid #b98b62;border-radius:7px;padding:5px;font:600 11px system-ui}
#cityInventoryDialog .ki-sortbar button{min-height:28px;font-size:11px;padding:4px 8px}
#cityInventoryDialog .ki-empty{min-height:0;cursor:default;padding:3px}
#cityInventoryDialog .ki-item.ki-awaiting,#cityInventoryDialog .ki-empty.ki-awaiting{outline:1px dashed #9f64cc;outline-offset:-4px;cursor:copy}
#cityInventoryDialog .ki-drop{outline:2px solid #ad73df;outline-offset:-3px;box-shadow:0 0 10px #d19bf7!important}

#cityInventoryDialog .ki-split{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px;align-items:center;padding:6px;border:1px solid #cba379;border-radius:8px;background:#ffe8c9}
#cityInventoryDialog .ki-split label{grid-column:1/-1;font-size:11px;color:#755045}
#cityInventoryDialog .ki-split input{width:100%;min-width:0;padding:6px;border:1px solid #bf906c;border-radius:6px;background:#fff4df;color:#633d4b;font:700 13px system-ui}
#cityInventoryDialog .ki-split button{min-height:29px;padding:4px 10px}

#cityInventoryDialog .ki-context[hidden],#cityInventoryDialog .ki-tooltip[hidden]{display:none!important}
#cityInventoryDialog .ki-context,#cityInventoryDialog .ki-tooltip{position:fixed;z-index:10;width:min(218px,calc(100vw - 12px));max-height:calc(100dvh - 12px);overflow:auto;border:2px solid #c69262;border-radius:11px;background:linear-gradient(#fff0d4,#ead0ae);color:#5e3649;box-shadow:0 7px 24px #37204388,inset 0 0 0 2px #ffe9c9;padding:8px;display:grid;gap:4px}
#cityInventoryDialog .ki-context-title{font:700 15px Georgia,serif;padding:3px 5px 6px;border-bottom:1px solid #d0a37e;overflow-wrap:anywhere}
#cityInventoryDialog .ki-context button{text-align:left;min-height:30px;padding:5px 8px;font-size:12px;border-radius:6px}
#cityInventoryDialog .ki-context-note{font-size:11px;padding:4px;color:#865b49}
#cityInventoryDialog .ki-tooltip{pointer-events:none;background:linear-gradient(#67447b,#432c58);border-color:#d4abdf;color:#fff2da;box-shadow:0 5px 16px #23133199;z-index:9;gap:4px}
#cityInventoryDialog .ki-tooltip strong{font:700 16px Georgia,serif;overflow-wrap:anywhere}
#cityInventoryDialog .ki-tip-row{display:flex;justify-content:space-between;gap:6px;font-size:11px}
#cityInventoryDialog .ki-tip-rarity{font-size:11px;font-weight:800}
#cityInventoryDialog .ki-equipped{font-size:12px;font-weight:750;color:#466b44;background:#e1edc9;border:1px solid #a8bf85;border-radius:7px;text-align:center;padding:4px}

#cityQuickbar .ki-world-top{display:flex;align-items:center;justify-content:center;gap:7px;margin-bottom:5px;min-height:19px}
#cityQuickbar .ki-world-name{margin:0;min-width:0;flex:1;text-align:center}
#cityQuickbar .ki-world-use[hidden]{display:none!important}
#cityQuickbar .ki-world-use{min-width:0;min-height:25px;padding:3px 9px;border:1px solid #edc0ff;border-radius:7px;background:linear-gradient(#ac79d4,#69418d);color:#fff3df;font:700 11px system-ui;white-space:nowrap;cursor:pointer}
#cityQuickbar .ki-world-use:disabled{opacity:.65;cursor:default}
#cityQuickbar .ki-world-equipped{position:absolute;right:2px;top:2px;z-index:3;color:#efffd6;background:#55734d;border:1px solid #d6efae;border-radius:50%;font:800 10px/13px system-ui;width:15px;height:15px;text-align:center;pointer-events:none}
@media(max-width:480px){#cityQuickbar .ki-world-use{font-size:10px;padding:3px 6px}#cityQuickbar .ki-world-equipped{width:12px;height:12px;font-size:8px;line-height:10px}}

#cityInventoryDialog .ki-bag-name{font:700 14px Georgia,serif;color:#72484d;margin-bottom:4px;text-align:center}
#cityInventoryDialog .ki-capacity-meter{height:8px;background:#d5b08d;border:1px solid #be926b;border-radius:10px;overflow:hidden;margin:5px 0}
#cityInventoryDialog .ki-capacity-fill{height:100%;background:linear-gradient(90deg,#9c74c8,#c69be4);border-radius:10px;transition:width .2s}
#cityInventoryDialog .ki-capacity-meter[data-full=true] .ki-capacity-fill{background:linear-gradient(90deg,#be7456,#e3a16c)}
#cityInventoryDialog .ki-bag-status{font-size:11px;text-align:center;line-height:1.4;color:#805545;margin:5px 0}
#cityInventoryDialog .ki-bag-upgrade{width:100%;min-height:30px;padding:5px 3px;font-size:11px;background:linear-gradient(#c798e9,#8557b4);color:#fff4e5;border-color:#d5a9f2}
#cityInventoryDialog .ki-bag-upgrade[hidden]{display:none!important}
@media(max-width:760px){#cityInventoryDialog .ki-bag{flex-wrap:wrap}#cityInventoryDialog .ki-count{flex:1;display:block;min-width:120px}#cityInventoryDialog .ki-bag-name{font-size:12px}#cityInventoryDialog .ki-bag-status{font-size:10px}}

/* V4: approved reference artwork atlas, with all inventory controls remaining real DOM. */
#cityInventoryDialog{width:min(1440px,calc(100vw - 30px));max-height:calc(100dvh - 18px);border:4px solid #a76035;border-radius:18px;background:linear-gradient(115deg,#59304d,#6a365b 48%,#472841);box-shadow:0 0 0 2px #ffd296,0 0 0 5px #6d392c,0 24px 80px #1b0a2abb;font-size:14px;--ki-cell:clamp(36px,calc((100dvh - 345px)/5),88px)}
#cityInventoryDialog::backdrop{background:#2414339c;backdrop-filter:blur(5px)}
#cityInventoryDialog .ki-wrap{padding:8px;background:repeating-linear-gradient(0deg,#49233c 0px,#653552 3px,#6d3d57 25px,#4d293e 27px)}
#cityInventoryDialog .ki-head{min-height:118px;border:2px solid #d5a067;border-radius:12px;box-shadow:inset 0 0 0 2px #ffe1ae,0 3px 0 #3f2338;overflow:hidden}
#cityInventoryDialog .ki-close{right:10px;top:9px;width:42px;height:42px;min-height:42px;padding:0;line-height:1;font-size:31px;font-weight:800;background:linear-gradient(#cb8ef4,#8734bc 55%,#63308c);border:3px double #ffdfb1;box-shadow:0 3px 0 #4c2646,0 0 0 1px #5c2c7a,inset 0 0 0 1px #e4b8ff;text-shadow:0 2px 2px #542276}
#cityInventoryDialog .ki-tabs{margin:4px 0 6px;padding:3px 5px;gap:6px;display:flex;justify-content:center;flex-wrap:wrap}
#cityInventoryDialog .ki-tabs button{flex:1 1 auto;font:700 13px/1.2 Georgia,serif;min-height:37px;padding:5px 9px;background:linear-gradient(#fff5df,#f3d6b6 55%,#deb290);border:2px solid #c38b60;box-shadow:0 2px 0 #593329,inset 0 0 0 1px #fff3d9}
#cityInventoryDialog .ki-tabs button[aria-pressed=true]{color:white;background:linear-gradient(#e59aff,#ae42df 55%,#7924ac);border-color:#ffe5ff;box-shadow:0 0 0 1px #dd84fa,0 0 12px #c258f7,inset 0 0 0 1px #f9b7ff}
#cityInventoryDialog .ki-tab-art{width:23px;height:23px}
#cityInventoryDialog .ki-body{grid-template-columns:minmax(150px,1.05fr) minmax(0,3.05fr) minmax(220px,1.38fr);gap:9px;margin-top:0}
#cityInventoryDialog .ki-wood{padding:7px;border-image:none;border:3px solid #b17543;border-radius:14px;background:linear-gradient(155deg,#dba46e,#98552e 40%,#6f3c2f 50%,#a6663c);box-shadow:0 0 0 1px #4c2a2e,inset 0 0 0 2px #ffce94,0 3px 0 #442638}
#cityInventoryDialog .ki-paper{border:2px solid #d0a16f;border-radius:10px;background:radial-gradient(ellipse at 45% 0,#fff7e1,#f9e1bf 75%,#edc6a0);box-shadow:inset 0 0 0 2px #fff1d5,inset 0 0 15px #ab724122}
#cityInventoryDialog .ki-bag{padding:5px;gap:6px;background:radial-gradient(ellipse at 50% 15%,#9256b8,#50306b 80%);border-color:#d0a170}
#cityInventoryDialog .ki-bag-art{width:100%;height:clamp(112px,20vh,200px);border-radius:8px;overflow:hidden;flex:none}
#cityInventoryDialog .ki-bag-art img{width:100%;height:100%;object-fit:contain;display:block}
#cityInventoryDialog .ki-ribbon,#cityInventoryDialog .ki-detail h3{background:linear-gradient(#fff2d5,#f2d0a0 60%,#ddb27e);border:2px solid #c18a51;box-shadow:0 2px 0 #95613d,inset 0 0 0 2px #ffe7bd;text-shadow:0 1px #fff0d3;color:#5b304a;border-radius:9px;padding:6px 5px;margin:0;font-size:clamp(17px,1.65vw,24px);font-family:Georgia,serif}
#cityInventoryDialog .ki-count{padding:8px 6px;box-shadow:inset 0 0 0 2px #ffeecf,0 2px 0 #78464c}
#cityInventoryDialog .ki-count strong{font-size:clamp(21px,2.3vw,33px);color:#5c2754}
#cityInventoryDialog .ki-capacity-meter{height:13px;border:2px solid #a16c58;background:#6b3d5a;box-shadow:inset 0 1px 4px #422035}
#cityInventoryDialog .ki-capacity-fill{background:linear-gradient(#f0b1ff,#c86cf0 50%,#963dcc);box-shadow:inset 0 0 0 1px #ffd3ff}
#cityInventoryDialog .ki-bag-scene{min-height:65px;flex:1;border-radius:7px}
#cityInventoryDialog .ki-main{padding:8px;gap:3px}
#cityInventoryDialog .ki-sortbar{margin:0 0 4px}
#cityInventoryDialog .ki-grid{max-width:calc(var(--ki-cell)*6 + 30px);width:100%;gap:6px}
#cityInventoryDialog .ki-item,#cityInventoryDialog .ki-empty,#cityInventoryDialog .ki-quick-slot,#cityQuickbar .ki-world-slot{background:radial-gradient(ellipse at 45% 40%,#f9e2c3,#ebc19a);border:1.5px solid #ca9a72;border-radius:10px;box-shadow:inset 0 2px 5px #9a5b3826,0 1px 0 #fff6df}
#cityInventoryDialog .ki-item[aria-pressed=true],#cityInventoryDialog .ki-quick-slot[aria-pressed=true],#cityQuickbar .ki-world-slot[aria-pressed=true]{background:radial-gradient(ellipse,#ead0ff,#c46af0 70%,#9e42d9);border-color:#fce8ff;box-shadow:0 0 0 2px #d686fb,0 0 10px #c95cf4,inset 0 0 0 2px #fff3ff}
#cityInventoryDialog .ki-detail{padding:9px;gap:6px;min-width:0;overflow:visible}
#cityInventoryDialog .ki-preview{width:min(100%,190px);height:clamp(91px,17vh,170px);aspect-ratio:auto;padding:7px;border-image:none;border:4px double #ffcc83;border-radius:13px;background:radial-gradient(ellipse at 55% 40%,#8156d2,#423277 70%,#2c2454);box-shadow:0 2px 0 #9c643b,inset 0 0 0 2px #a95b31,inset 0 0 18px #31173f80}
#cityInventoryDialog .ki-preview.ki-aquatic{background:radial-gradient(ellipse at 50% 88%,#5f9cb5aa,transparent 60%),radial-gradient(circle at 17% 22%,#fff8 0 1px,transparent 2px),radial-gradient(circle at 78% 28%,#eadfff99 0 2px,transparent 3px),radial-gradient(ellipse at 50% 40%,#8664d3,#47377e 60%,#2b2356)}
#cityInventoryDialog .ki-row{font-size:12px;line-height:1.2;padding:5px 0;border-color:#d9b38a90}
#cityInventoryDialog .ki-stat-label{display:flex;align-items:center;gap:5px;min-width:0}
#cityInventoryDialog .ki-stat-symbol{width:17px;text-align:center;color:#a044ba;font-weight:800;flex:none}
#cityInventoryDialog .ki-actions{gap:4px}
#cityInventoryDialog .ki-actions button{min-height:29px;padding:4px 7px;font-size:12px}
#cityInventoryDialog .ki-primary{background:linear-gradient(#e18af7,#ae39d9 50%,#7e279d);border:3px double #ffdc95;box-shadow:0 2px 0 #8c4b38,inset 0 1px #f9c7ff;font-weight:750;color:#fff8eb}
#cityInventoryDialog .ki-bottom{padding:9px 10px;margin-top:7px;gap:9px}
#cityInventoryDialog .ki-quick-label{background:linear-gradient(#fff3d8,#eec28e);color:#683a4f;padding:8px 10px;border:2px solid #c9925f;border-radius:8px;box-shadow:0 2px 0 #784236;font:700 15px Georgia,serif}
#cityInventoryDialog .ki-quick{max-width:none;gap:5px}
#cityInventoryDialog .ki-quick-slot{max-width:64px}
#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{left:50%;top:1px;transform:translateX(-50%);min-width:15px;text-align:center;font-size:10px;line-height:1.15;border:1px solid #d6a573;background:#fff0d7;border-radius:8px;padding:1px 3px;z-index:3}
#cityInventoryDialog .ki-wallet{background:linear-gradient(#a05ab8,#75388a 60%,#50265b);border:3px double #ffd18b;box-shadow:0 2px 0 #673d39,inset 0 0 10px #dd9bf066;font-size:19px;padding:9px 13px}
#cityQuickbar{border-image:none;border:3px double #e8b976;background:linear-gradient(#a66a42,#79432f);box-shadow:0 4px 12px #1c102a99}
#cityInventoryDialog.ki-atlas-ready .ki-head{background-image:url('./city-art/inventory-v4-atlas.webp');background-size:110.34483% 335.80247%;background-position:0 0;background-repeat:no-repeat;min-height:clamp(100px,11.7vw,162px);border:0}
#cityInventoryDialog.ki-atlas-ready .ki-head::before,#cityInventoryDialog.ki-atlas-ready .ki-head::after{display:none}
#cityInventoryDialog.ki-atlas-ready .ki-brand{opacity:0;pointer-events:none}
#cityInventoryDialog.ki-atlas-ready .ki-bag-art{background-image:url('./city-art/inventory-v4-atlas.webp');background-size:586.25954% 264.07767%;background-position:0 50.29586%;background-repeat:no-repeat;height:auto;aspect-ratio:262/206;filter:none}
#cityInventoryDialog.ki-atlas-ready .ki-bag-art img{visibility:hidden}
#cityInventoryDialog.ki-atlas-ready .ki-bag-scene{background-image:url('./city-art/inventory-v4-atlas.webp');background-size:590.76923% 425%;background-position:21.15987% 40.86538%;background-repeat:no-repeat;min-height:0;aspect-ratio:260/128;flex:0 0 auto;margin-top:auto;opacity:1;filter:none}
#cityInventoryDialog.ki-atlas-ready .ki-empty,#cityInventoryDialog.ki-atlas-ready .ki-item:not([data-rarity]):not([aria-pressed=true]),#cityInventoryDialog.ki-atlas-ready .ki-quick-slot:not([data-rarity]):not([aria-pressed=true]),#cityQuickbar.ki-atlas-ready .ki-world-slot:not([data-rarity]):not([aria-pressed=true]){background-image:url('./city-art/inventory-v4-atlas.webp');background-size:1706.66667% 647.61905%;background-position:50.48409% 36.95652%;background-repeat:no-repeat}
#cityInventoryDialog.ki-atlas-ready .ki-bottom,#cityQuickbar.ki-atlas-ready{background-image:url('./city-art/inventory-v4-atlas.webp');background-size:834.78261% 1813.33333%;background-position:39.94083% 33.07393%;background-repeat:no-repeat}
@media(min-width:761px) and (max-height:820px){#cityInventoryDialog{--ki-cell:clamp(34px,calc((100dvh - 305px)/5),76px)}#cityInventoryDialog .ki-head{min-height:94px}#cityInventoryDialog.ki-atlas-ready .ki-head{min-height:clamp(86px,14vh,119px)}#cityInventoryDialog .ki-bag-art{height:clamp(85px,16vh,142px)}#cityInventoryDialog .ki-preview{height:clamp(80px,15vh,130px)}#cityInventoryDialog .ki-row{padding:4px 0}#cityInventoryDialog .ki-detail{gap:4px}}
@media(max-width:760px){#cityInventoryDialog{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);--ki-cell:90px}#cityInventoryDialog .ki-wrap{padding:5px}#cityInventoryDialog .ki-head{min-height:93px}#cityInventoryDialog.ki-atlas-ready .ki-head{min-height:clamp(96px,23vw,150px);background-size:326.80851% 335.80247%;background-position:78.79925% 44.50262%}#cityInventoryDialog .ki-close{width:32px;height:32px;min-height:32px;font-size:24px;right:5px;top:5px}#cityInventoryDialog .ki-body{grid-template-columns:minmax(0,1fr) minmax(130px,.72fr);gap:5px}#cityInventoryDialog .ki-wood{padding:4px;border-width:2px}#cityInventoryDialog .ki-bag-art,#cityInventoryDialog.ki-atlas-ready .ki-bag-art{width:80px;height:64px;aspect-ratio:auto}#cityInventoryDialog .ki-bag{gap:5px;padding:5px}#cityInventoryDialog .ki-ribbon{font-size:13px;padding:5px}#cityInventoryDialog .ki-count{padding:5px;min-width:95px}#cityInventoryDialog .ki-count strong{font-size:19px}#cityInventoryDialog .ki-bag-scene{display:none}#cityInventoryDialog .ki-tabs button{min-height:30px;font-size:11px;padding:4px 5px}#cityInventoryDialog .ki-tab-art{width:17px;height:17px}#cityInventoryDialog .ki-main{padding:5px}#cityInventoryDialog .ki-grid{max-width:none;gap:3px}#cityInventoryDialog .ki-detail{padding:6px;gap:4px}#cityInventoryDialog .ki-preview{width:min(100%,120px);height:88px}#cityInventoryDialog .ki-row{font-size:11px;padding:4px 0}#cityInventoryDialog .ki-quick-label{font-size:11px;padding:4px}#cityInventoryDialog .ki-wallet{font-size:14px;padding:5px 8px}#cityInventoryDialog .ki-bottom{gap:5px;padding:6px}#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{font-size:8px}}
@media(max-width:480px){#cityInventoryDialog .ki-body{grid-template-columns:1fr}#cityInventoryDialog .ki-bottom{grid-template-columns:1fr}#cityInventoryDialog .ki-preview{height:85px;width:85px}#cityInventoryDialog .ki-quick-slot{max-width:none}#cityInventoryDialog .ki-quick-wrap{gap:3px}}

/* V4.1: fill the reference layout instead of centering a miniature grid. */
#cityInventoryDialog .ki-grid{width:100%;max-width:none;margin:6px 0 auto;gap:6px;grid-template-columns:repeat(6,minmax(0,1fr));align-content:start}
#cityInventoryDialog .ki-grid .ki-item,#cityInventoryDialog .ki-grid .ki-empty{width:100%;max-width:none;min-width:0;aspect-ratio:auto;height:var(--ki-cell);min-height:0;border-radius:10px}
#cityInventoryDialog .ki-main{padding:10px;gap:5px}
#cityInventoryDialog .ki-sortbar{margin:0;justify-content:space-between}
#cityInventoryDialog .ki-sortbar select{font-size:12px;padding:5px 8px}
#cityInventoryDialog .ki-sortbar button{font-size:12px}
#cityInventoryDialog .ki-footer{margin-top:6px}
#cityInventoryDialog .ki-detail{gap:6px;padding:10px}
#cityInventoryDialog .ki-preview{width:min(100%,240px);height:clamp(96px,17vh,166px);max-height:none}
#cityInventoryDialog .ki-row{font-size:13px}
#cityInventoryDialog .ki-stat-symbol{font-size:14px;width:18px}
#cityInventoryDialog .ki-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
#cityInventoryDialog .ki-actions .ki-primary,#cityInventoryDialog .ki-actions .ki-split,#cityInventoryDialog .ki-actions .ki-equipped{grid-column:1/-1}
#cityInventoryDialog .ki-actions .ki-primary{order:-1;min-height:34px;font-size:13px}
#cityInventoryDialog .ki-actions button:not(.ki-primary){font-size:11px;line-height:1.2;min-height:29px}
#cityInventoryDialog .ki-quick-wrap{justify-content:center;gap:10px}
#cityInventoryDialog .ki-quick{flex:0 1 760px;max-width:760px;width:100%;gap:5px;grid-template-columns:repeat(10,minmax(0,1fr));justify-content:center}
#cityInventoryDialog .ki-quick-slot{max-width:none;width:100%;height:clamp(38px,6vh,62px);aspect-ratio:auto}
#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{font-size:11px;min-width:19px;padding:2px 4px}
#cityInventoryDialog .ki-image img.ki-real-fish,#cityQuickbar .ki-image img.ki-real-fish{transform:scale(1.32);filter:brightness(1.3) saturate(1.13) drop-shadow(0 2px 2px #4b304833)}
#cityInventoryDialog .ki-preview .ki-image img.ki-real-fish{transform:scale(1.32);filter:brightness(1.35) saturate(1.13) drop-shadow(0 3px 4px #271d4155)}
#cityInventoryDialog .ki-preview .ki-image{overflow:hidden}
#cityInventoryDialog .ki-bag{gap:7px}
#cityInventoryDialog .ki-count{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:0}
#cityInventoryDialog .ki-count strong{line-height:1.2}
#cityInventoryDialog .ki-bag-scene{margin-top:0}
@media(min-width:761px) and (max-height:820px){#cityInventoryDialog .ki-grid{gap:5px}#cityInventoryDialog .ki-main{padding:7px}#cityInventoryDialog .ki-preview{height:clamp(80px,15vh,130px)}#cityInventoryDialog .ki-row{font-size:12px;padding:4px 0}}
@media(max-width:760px){#cityInventoryDialog .ki-grid{margin:3px 0 auto;gap:4px}#cityInventoryDialog .ki-grid .ki-item,#cityInventoryDialog .ki-grid .ki-empty{height:auto;aspect-ratio:1}#cityInventoryDialog .ki-main{padding:5px}#cityInventoryDialog .ki-sortbar select,#cityInventoryDialog .ki-sortbar button{font-size:10px}#cityInventoryDialog .ki-detail{padding:6px;gap:4px}#cityInventoryDialog .ki-preview{width:min(100%,125px);height:88px}#cityInventoryDialog .ki-row{font-size:11px}#cityInventoryDialog .ki-actions{grid-template-columns:1fr}#cityInventoryDialog .ki-actions .ki-primary{font-size:11px;min-height:29px}#cityInventoryDialog .ki-quick{flex:1;gap:3px}#cityInventoryDialog .ki-quick-slot{height:auto;aspect-ratio:1}#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{font-size:8px;min-width:12px;padding:1px 2px}#cityInventoryDialog .ki-count{display:block}}
@media(max-width:480px){#cityInventoryDialog .ki-preview{width:85px;height:85px}#cityInventoryDialog .ki-actions{grid-template-columns:repeat(2,minmax(0,1fr))}}

/* V4.2 — gilded, tactile controls. The reference atlas and all data/actions are unchanged. */
#cityInventoryDialog{--ki-gold:#f8d185;--ki-gold-dark:#ac703a;--ki-purple:#6c218f;--ki-ink:#59334b}
#cityInventoryDialog button:not(.ki-item):not(.ki-empty):not(.ki-quick-slot):not(.ki-close){position:relative;isolation:isolate;text-shadow:0 1px #ffefdb;transition:transform .13s ease,box-shadow .16s ease,filter .16s ease}
#cityInventoryDialog button:not(.ki-item):not(.ki-empty):not(.ki-quick-slot):not(.ki-close):not(.ki-primary):not(.ki-bag-upgrade):not([aria-pressed=true]){background:linear-gradient(180deg,#fff6e7 0%,#ffe5c4 42%,#e9bb8d 54%,#f3d2a9 100%);border:2px solid #bd8655;border-radius:8px;box-shadow:inset 0 0 0 1px #fff3d9,inset 0 -2px 2px #ae78483b,0 2px 0 #915d43,0 3px 4px #70403922;color:var(--ki-ink)}
#cityInventoryDialog button:not(.ki-item):not(.ki-empty):not(.ki-quick-slot):not(.ki-close):not(.ki-primary):not(.ki-bag-upgrade):not([aria-pressed=true]):not(:disabled):hover{filter:brightness(1.07);transform:translateY(-1px);box-shadow:inset 0 0 0 1px #fff7df,0 3px 0 #89523f,0 0 9px #f2bd7955}
#cityInventoryDialog button:not(.ki-item):not(.ki-empty):not(.ki-quick-slot):not(:disabled):active{transform:translateY(1px);filter:brightness(.96)}
#cityInventoryDialog button:disabled{cursor:default}
#cityInventoryDialog .ki-close{position:absolute;right:12px;top:10px;width:49px;height:49px;min-height:49px;z-index:4;border:3px solid #f6cb88;border-radius:13px;background:radial-gradient(ellipse at 40% 6%,#f2b7ff88,transparent 62%),linear-gradient(#b863e0,#8e35b9 44%,#612080 50%,#8437b0);box-shadow:0 0 0 1px #854733,0 4px 0 #4a244b,0 5px 12px #210e35aa,inset 0 0 0 2px #f0c7fa,inset 0 -4px 5px #431b6c66;color:#fff9f3;font-size:0;line-height:1;text-shadow:none}
#cityInventoryDialog .ki-close::before,#cityInventoryDialog .ki-close::after{content:'';position:absolute;width:24px;height:5px;border-radius:3px;background:linear-gradient(#fff,#f2ddff);left:50%;top:50%;box-shadow:0 2px 2px #3e1357a0;pointer-events:none}
#cityInventoryDialog .ki-close::before{transform:translate(-50%,-50%) rotate(45deg)}
#cityInventoryDialog .ki-close::after{transform:translate(-50%,-50%) rotate(-45deg)}
#cityInventoryDialog .ki-close:hover{filter:brightness(1.12);box-shadow:0 0 0 1px #efc98d,0 4px 0 #4a244b,0 0 16px #eab2ff99,inset 0 0 0 2px #ffebff;transform:translateY(-1px)}
#cityInventoryDialog .ki-tabs{padding:5px 4px 7px;gap:6px}
#cityInventoryDialog .ki-tabs button:not(.ki-item){min-height:39px;padding:5px 7px;font-size:13px;font-weight:700;border-radius:10px}
#cityInventoryDialog .ki-tabs button .ki-tab-count{border:1px solid #b987633b;min-width:17px;text-align:center;background:#9e624c13;padding:1px 4px;font:700 10px/1.2 system-ui}
#cityInventoryDialog .ki-tabs button[aria-pressed=true],#cityInventoryDialog .ki-primary,#cityInventoryDialog .ki-bag-upgrade,#cityQuickbar .ki-world-use{background:radial-gradient(ellipse at 45% 0,#f4b4ff8f,transparent 55%),linear-gradient(#bd5fe9,#a231c7 45%,#751a96 49%,#8d31b2);border:2px solid #fbd18c;color:#fff6e7;text-shadow:0 1px 2px #4b145f;box-shadow:0 0 0 1px #9c593a,0 3px 0 #692d65,inset 0 0 0 1px #ffd5ff,inset 0 -3px 4px #45155b70;overflow:hidden;isolation:isolate}
#cityInventoryDialog .ki-tabs button[aria-pressed=true],#cityInventoryDialog .ki-actions .ki-primary,#cityInventoryDialog .ki-bag-upgrade{color:#fff6e7;text-shadow:0 1px 2px #4b145f;background:radial-gradient(ellipse at 45% 0,#f4b4ff8f,transparent 55%),linear-gradient(#bd5fe9,#a231c7 45%,#751a96 49%,#8d31b2);border-color:#fbd18c;box-shadow:0 0 0 1px #a26342,0 3px 0 #692d65,inset 0 0 0 1px #ffd5ff,inset 0 -3px 4px #45155b70}
#cityInventoryDialog .ki-tabs button[aria-pressed=true]{box-shadow:0 0 0 1px #ffccf7,0 0 12px #d26bf7a0,0 3px 0 #692d65,inset 0 0 0 1px #ffd5ff}
#cityInventoryDialog .ki-tabs button[aria-pressed=true] .ki-tab-art{filter:brightness(1.65) saturate(.7) drop-shadow(0 1px 1px #4e1c73)}
#cityInventoryDialog .ki-tabs button[aria-pressed=true] .ki-tab-count{background:#3a145c55;border-color:#e9c5f46b;color:#fff}
#cityInventoryDialog .ki-actions .ki-primary{font-size:14px;min-height:37px;border-radius:12px;font-weight:800}
#cityInventoryDialog .ki-actions .ki-primary::before,#cityInventoryDialog .ki-bag-upgrade::before,#cityQuickbar .ki-world-use::before{content:'';position:absolute;inset:2px 4px auto;height:43%;border-radius:9px;background:linear-gradient(#fff9,transparent);opacity:.24;pointer-events:none;z-index:-1}
#cityInventoryDialog .ki-actions .ki-primary:not(:disabled):hover,#cityInventoryDialog .ki-tabs button[aria-pressed=true]:not(:disabled):hover,#cityInventoryDialog .ki-bag-upgrade:not(:disabled):hover,#cityQuickbar .ki-world-use:not(:disabled):hover{filter:brightness(1.13);box-shadow:0 0 0 1px #ffdfa2,0 0 13px #dc85ff99,0 3px 0 #6b2c65,inset 0 0 0 1px #ffe7ff}
#cityInventoryDialog .ki-sortbar select{color:#603747;background:linear-gradient(#fff6e6,#ebc39c);border:2px solid #c18e62;box-shadow:inset 0 0 0 1px #fff2d7,0 2px 0 #c39a76;border-radius:8px;font-weight:650}
#cityInventoryDialog .ki-footer button{min-height:27px;min-width:28px;padding:4px 8px;font-weight:700}
#cityInventoryDialog .ki-footer button:disabled{opacity:.43;box-shadow:inset 0 0 0 1px #fff5de}
#cityInventoryDialog .ki-detail h3{border:2px solid #c39153;box-shadow:inset 0 0 0 1px #fff1d3,0 2px 0 #a7754a,0 3px 3px #8f5a3f22;background:linear-gradient(#fff2d7,#f2c994 65%,#e1ae76);color:#5d2c4e}
#cityInventoryDialog .ki-preview{border:3px solid #dfaa5f;box-shadow:0 0 0 1px #9c5b34,0 3px 0 #b47b48,inset 0 0 0 2px #ffdda0,inset 0 0 20px #34205080;border-radius:14px}
#cityInventoryDialog .ki-preview.ki-aquatic{background:radial-gradient(ellipse at 50% 100%,#679dce99,transparent 65%),radial-gradient(circle at 20% 24%,#d5eaff99 0 1px,transparent 2px),radial-gradient(circle at 78% 28%,#fff7 0 2px,transparent 3px),radial-gradient(ellipse at 48% 35%,#9476da,#4c3f94 65%,#302550)}
#cityInventoryDialog .ki-row strong{font-weight:750;color:#5e3249}
#cityInventoryDialog .ki-item,#cityInventoryDialog .ki-empty{box-shadow:inset 0 0 0 1px #fff3d4,inset 0 2px 4px #af79502b,0 1px 0 #fff1d7}
#cityInventoryDialog .ki-item[data-rarity],#cityInventoryDialog .ki-quick-slot[data-rarity],#cityQuickbar .ki-world-slot[data-rarity]{border-color:color-mix(in srgb,var(--item-color) 65%,#a17a50)}
#cityInventoryDialog .ki-item[aria-pressed=true],#cityInventoryDialog .ki-quick-slot[aria-pressed=true],#cityQuickbar .ki-world-slot[aria-pressed=true]{border-color:#f9e8ff;box-shadow:0 0 0 2px #ce78ef,0 0 10px #b83aeeb0,inset 0 0 0 2px #fff0fd}
#cityInventoryDialog .ki-item:not(:disabled):hover,#cityInventoryDialog .ki-quick-slot:not(:disabled):hover,#cityQuickbar .ki-world-slot:not(:disabled):hover{outline:2px solid #ddacef;outline-offset:-2px;filter:brightness(1.05)}
#cityInventoryDialog .ki-grid .ki-image.ki-equipment-image,#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image{inset:4px;width:auto;height:auto}
#cityInventoryDialog .ki-grid .ki-image.ki-equipment-image img,#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image img,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image img{transform:none;max-width:100%;max-height:100%;object-fit:contain}
#cityInventoryDialog .ki-quick-wrap{justify-content:flex-start;gap:9px}
#cityInventoryDialog .ki-quick{flex:1;max-width:none;gap:5px}
#cityInventoryDialog .ki-quick-slot{height:auto;aspect-ratio:1.04;max-height:64px}
#cityInventoryDialog .ki-quick-slot .ki-image,#cityQuickbar .ki-world-slot .ki-image{inset:10px 2px 2px;width:auto;height:auto}
#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image{inset:12px 4px 3px}
#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{color:#75442f;background:linear-gradient(#fff7df,#f2c68f);border:1px solid #b77b43;box-shadow:0 1px 2px #794e3c44;font:800 11px/1.15 Georgia,serif}
#cityInventoryDialog .ki-quick-label{font-size:15px;background:linear-gradient(#fff2d4,#eec18b);border:2px solid #cd965b;box-shadow:inset 0 0 0 1px #fff3d7,0 3px 0 #7c432c;white-space:nowrap}
#cityInventoryDialog .ki-wallet{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;gap:8px;min-width:172px;padding:6px 13px 6px 9px;color:#fff5dc;background:radial-gradient(ellipse at 40% 0,#cc78db80,transparent 70%),linear-gradient(#9a499e,#76307f 52%,#55215f);border:3px solid #edb660;border-radius:30px;box-shadow:0 0 0 1px #8d4c2b,0 3px 0 #64334d,0 4px 7px #4a273e80,inset 0 0 0 2px #ffdf98,inset 0 -4px 6px #4c194f66;text-shadow:0 2px 2px #4e1755;font:800 21px/1.2 Georgia,serif;white-space:nowrap;cursor:default}
#cityInventoryDialog .ki-wallet::after{content:'✦';position:absolute;right:5px;top:1px;font-size:9px;color:#ffecb5;text-shadow:0 0 5px #ffd87a;pointer-events:none}
#cityInventoryDialog .ki-coin-art{display:block;position:relative;width:38px;height:38px;object-fit:contain;flex:none;filter:drop-shadow(0 2px 2px #4a1b3a88)}
#cityInventoryDialog .ki-wallet-value{font-variant-numeric:tabular-nums}
@media(min-width:761px) and (max-height:820px){#cityInventoryDialog .ki-close{width:41px;height:41px;min-height:41px}#cityInventoryDialog .ki-tabs button:not(.ki-item){min-height:34px;font-size:12px}#cityInventoryDialog .ki-wallet{min-width:151px;font-size:18px;padding:5px 11px 5px 7px}#cityInventoryDialog .ki-coin-art{width:31px;height:31px}#cityInventoryDialog .ki-actions .ki-primary{min-height:33px;font-size:13px}}
@media(max-width:760px){#cityInventoryDialog .ki-close{width:34px;height:34px;min-height:34px;right:6px;top:6px;border-width:2px;border-radius:9px}#cityInventoryDialog .ki-close::before,#cityInventoryDialog .ki-close::after{width:17px;height:4px}#cityInventoryDialog .ki-tabs{gap:4px;padding:3px 2px 5px}#cityInventoryDialog .ki-tabs button:not(.ki-item){min-height:30px;font-size:11px;padding:4px 5px}#cityInventoryDialog .ki-quick-wrap{gap:5px}#cityInventoryDialog .ki-quick{gap:3px}#cityInventoryDialog .ki-quick-slot{max-height:none;aspect-ratio:1}#cityInventoryDialog .ki-quick-label{font-size:11px;padding:5px}#cityInventoryDialog .ki-wallet{min-width:0;gap:3px;font-size:14px;padding:4px 8px 4px 5px;border-width:2px}#cityInventoryDialog .ki-coin-art{width:23px;height:23px}#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{font-size:8px}#cityInventoryDialog .ki-actions .ki-primary{font-size:12px;min-height:31px}#cityInventoryDialog .ki-grid .ki-image.ki-equipment-image{inset:2px}#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image{inset:9px 2px 2px}}
@media(max-width:480px){#cityInventoryDialog .ki-quick-wrap{flex-wrap:wrap}#cityInventoryDialog .ki-quick{flex:1 0 100%}#cityInventoryDialog .ki-quick-label{margin:0 auto}#cityInventoryDialog .ki-wallet{justify-self:center}}
@media(prefers-reduced-motion:reduce){#cityInventoryDialog button,#cityQuickbar button{transition:none!important;animation:none!important}}

/* V4.3: isolate the close button from general button positioning and center
   hotbar artwork independently of its key marker. Rarity uses catalog IDs. */
#cityInventoryDialog .ki-head{position:relative}
#cityInventoryDialog .ki-head > button.ki-close{position:absolute;inset:10px 12px auto auto;margin:0;align-self:auto;justify-self:auto;transform:none;z-index:5}
#cityInventoryDialog .ki-head > button.ki-close:hover{transform:translateY(-1px)}
#cityInventoryDialog .ki-head > button.ki-close:active{transform:translateY(1px)}
#cityInventoryDialog .ki-quick-slot,#cityQuickbar .ki-world-slot{position:relative;padding:0;display:grid;place-items:center}
#cityInventoryDialog .ki-quick-slot .ki-image,#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image,#cityQuickbar .ki-world-slot .ki-image,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image{position:absolute;inset:4px;width:auto;height:auto;display:grid;place-items:center;overflow:hidden;min-width:0;min-height:0}
#cityInventoryDialog .ki-quick-slot .ki-image img,#cityQuickbar .ki-world-slot .ki-image img{position:absolute;inset:0;display:block;margin:auto;width:100%;height:100%;max-width:100%;max-height:100%;object-fit:contain;object-position:center;transform:none}
#cityInventoryDialog .ki-quick-slot .ki-image img.ki-real-fish,#cityQuickbar .ki-world-slot .ki-image img.ki-real-fish{transform:scale(1.10);transform-origin:center}
#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image img,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image img{transform:none}
#cityInventoryDialog .ki-quick-slot .ki-key,#cityQuickbar .ki-world-slot .ki-key{position:absolute;inset:2px auto auto 3px;transform:none;margin:0;min-width:16px;z-index:4;pointer-events:none;font-size:10px;padding:1px 3px}
#cityInventoryDialog .ki-rarity-label{--rarity-light:#a7acb9;--rarity-mid:#69727e;--rarity-dark:#454c5b;--rarity-glow:#b9c1cb66;display:inline-flex;align-items:center;justify-content:center;gap:7px;align-self:center;justify-self:center;position:relative;isolation:isolate;min-width:112px;max-width:100%;min-height:29px;padding:4px 15px;border:2px solid #efbc70;border-radius:999px;background:radial-gradient(ellipse at 45% 0,#fff5 0,transparent 65%),linear-gradient(180deg,var(--rarity-light),var(--rarity-mid) 47%,var(--rarity-dark) 51%,var(--rarity-mid));color:#fff9ed;font:800 14px/1.15 Georgia,serif;text-shadow:0 1px 2px #23162bcc;box-shadow:0 0 0 1px #925c3b,0 2px 0 #714238,inset 0 0 0 1px #ffe7ab,inset 0 -3px 5px #20152d44,0 0 9px var(--rarity-glow)}
#cityInventoryDialog .ki-rarity-label::before{content:'✦';color:#ffe7a4;font-size:13px;text-shadow:0 1px 2px #603b39}
#cityInventoryDialog .ki-rarity-label::after{content:'';position:absolute;inset:3px 8px auto;height:38%;border-radius:99px;background:linear-gradient(#fff5,transparent);pointer-events:none;z-index:-1}
#cityInventoryDialog .ki-rarity-label[data-rarity="uncommon"]{--rarity-light:#80ce99;--rarity-mid:#3d9763;--rarity-dark:#25623f;--rarity-glow:#6dd99a66}
#cityInventoryDialog .ki-rarity-label[data-rarity="rare"]{--rarity-light:#84b9ef;--rarity-mid:#417fc4;--rarity-dark:#294e93;--rarity-glow:#78b9ff66}
#cityInventoryDialog .ki-rarity-label[data-rarity="epic"]{--rarity-light:#ce94ee;--rarity-mid:#9350c4;--rarity-dark:#622a90;--rarity-glow:#cf9aff77}
#cityInventoryDialog .ki-rarity-label[data-rarity="legendary"]{--rarity-light:#f7ca76;--rarity-mid:#bd7c2c;--rarity-dark:#8d4c17;--rarity-glow:#ffce7099}
#cityInventoryDialog .ki-rarity-label[data-rarity="mythic"]{--rarity-light:#f6a1b5;--rarity-mid:#c74d81;--rarity-dark:#852a57;--rarity-glow:#ff879e99}
#cityInventoryDialog .ki-quick-label{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:5px 10px}
#cityInventoryDialog .ki-actions{gap:6px}
#cityInventoryDialog .ki-actions button:not(.ki-primary){min-height:30px}
@media(min-width:1100px) and (min-height:821px){#cityInventoryDialog .ki-wallet{min-width:185px;padding:6px 14px 6px 10px}}
@media(max-width:760px){#cityInventoryDialog .ki-head > button.ki-close{inset:6px 6px auto auto}#cityInventoryDialog .ki-quick-slot .ki-image,#cityInventoryDialog .ki-quick-slot .ki-image.ki-equipment-image,#cityQuickbar .ki-world-slot .ki-image,#cityQuickbar .ki-world-slot .ki-image.ki-equipment-image{inset:2px}#cityInventoryDialog .ki-quick-slot .ki-key,#cityQuickbar .ki-world-slot .ki-key{font-size:8px;min-width:11px;padding:1px 2px;left:1px;top:1px}#cityInventoryDialog .ki-rarity-label{min-height:23px;min-width:80px;font-size:11px;padding:3px 9px;gap:4px}#cityInventoryDialog .ki-rarity-label::before{font-size:10px}#cityInventoryDialog .ki-quick-label{min-height:29px;padding:4px 6px}}
@media(max-width:480px){#cityInventoryDialog .ki-rarity-label{justify-self:start;align-self:center}}

/* V4.4: a bounded, out-of-flow artwork stage. An intrinsic SVG/PNG size
   must never participate in grid track sizing or push artwork downward.
   Key, quantity and rarity indicators remain independent overlays. */
#cityInventoryDialog .ki-grid .ki-item,#cityInventoryDialog .ki-quick .ki-quick-slot,#cityQuickbar .ki-world-slots .ki-world-slot{position:relative;overflow:hidden;min-width:0;min-height:0;padding:0}
#cityInventoryDialog .ki-grid .ki-item > .ki-image,#cityInventoryDialog .ki-quick .ki-quick-slot > .ki-image,#cityQuickbar .ki-world-slots .ki-world-slot > .ki-image{position:absolute;inset:4px;width:auto;height:auto;min-width:0;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;overflow:hidden;pointer-events:none}
#cityInventoryDialog .ki-grid .ki-item > .ki-image > img,#cityInventoryDialog .ki-quick .ki-quick-slot > .ki-image > img,#cityQuickbar .ki-world-slots .ki-world-slot > .ki-image > img{position:absolute;inset:0;display:block;margin:0;padding:0;border:0;width:100%;height:100%;min-width:0;min-height:0;max-width:100%;max-height:100%;object-fit:contain;object-position:50% 50%;transform:translateY(var(--ki-icon-offset-y,0px)) scale(var(--ki-icon-scale,1));transform-origin:center;pointer-events:none}
#cityInventoryDialog .ki-grid .ki-item > .ki-image.ki-fish-image,#cityInventoryDialog .ki-quick .ki-quick-slot > .ki-image.ki-fish-image,#cityQuickbar .ki-world-slots .ki-world-slot > .ki-image.ki-fish-image{inset:1px}
#cityInventoryDialog .ki-grid .ki-item > .ki-image.ki-fish-image > img.ki-real-fish,#cityInventoryDialog .ki-quick .ki-quick-slot > .ki-image.ki-fish-image > img.ki-real-fish,#cityQuickbar .ki-world-slots .ki-world-slot > .ki-image.ki-fish-image > img.ki-real-fish{transform:none}
#cityInventoryDialog .ki-preview > .ki-image{position:absolute;inset:6px;width:auto;height:auto;min-width:0;min-height:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;overflow:hidden}
#cityInventoryDialog .ki-preview > .ki-image > img{position:absolute;inset:0;display:block;width:100%;height:100%;max-width:100%;max-height:100%;min-width:0;min-height:0;object-fit:contain;object-position:center;margin:0;transform:translateY(var(--ki-icon-offset-y,0px)) scale(var(--ki-icon-scale,1));transform-origin:center}
#cityInventoryDialog .ki-preview > .ki-image > img.ki-real-fish{transform:none}
#cityInventoryDialog .ki-preview{position:relative}
#cityInventoryDialog .ki-grid .ki-item > .ki-image > span,#cityInventoryDialog .ki-quick .ki-quick-slot > .ki-image > span,#cityQuickbar .ki-world-slots .ki-world-slot > .ki-image > span{max-width:100%;max-height:100%;line-height:1;text-align:center;overflow:hidden}
#cityInventoryDialog .ki-quick-slot > .ki-key,#cityQuickbar .ki-world-slot > .ki-key{pointer-events:none;z-index:4}
@media(max-width:760px){#cityInventoryDialog .ki-grid .ki-item > .ki-image,#cityInventoryDialog .ki-quick .ki-quick-slot > .ki-image,#cityQuickbar .ki-world-slots .ki-world-slot > .ki-image{inset:2px}#cityInventoryDialog .ki-preview > .ki-image{inset:3px}}

/* Unified quick access: inventory opens from the existing bar, not a floating launcher. */
#cityQuickbar #cityInventoryOpen{position:static;inset:auto;z-index:auto;display:grid;place-items:center;flex:0 0 36px;width:36px;height:34px;min-width:36px;min-height:34px;margin:0;padding:4px;border-radius:9px;border:1px solid #e2c8f3;background:linear-gradient(#865bb1,#4e326f);color:#fff3ff;box-shadow:0 1px 3px #29183755;cursor:pointer}
#cityQuickbar #cityInventoryOpen svg{width:22px;height:22px;pointer-events:none}
#cityQuickbar #cityInventoryOpen:focus-visible{outline:2px solid #f2d9ff;outline-offset:2px}
#cityQuickbar .ki-world-top{gap:6px;margin-bottom:4px}
#cityQuickbar .ki-world-name{margin:0;min-width:0;text-overflow:ellipsis;overflow:hidden}
@media(max-width:760px){
 #cityQuickbar{box-sizing:border-box;width:min(310px,calc(100vw - 24px));max-width:calc(100vw - 24px);bottom:var(--ki-footer-clearance,calc(max(14px,env(safe-area-inset-bottom,0px)) + 96px));padding:3px 4px 4px;border-width:2px;border-radius:10px}
 #cityQuickbar .ki-world-top{gap:4px;margin-bottom:3px}
 #cityQuickbar #cityInventoryOpen{flex-basis:34px;width:34px;min-width:34px;height:32px;min-height:32px;padding:4px;border-radius:7px}
 #cityQuickbar #cityInventoryOpen svg{width:20px;height:20px}
 #cityQuickbar .ki-world-name{font-size:10px;line-height:1.2;margin:0}
 #cityQuickbar .ki-world-use{min-height:25px;min-width:0;font-size:9px;padding:3px 5px;border-width:1px}
 #cityQuickbar .ki-world-slots{gap:2px}
 #cityQuickbar .ki-world-slots .ki-world-slot{border-radius:5px;border-width:1px;min-width:0;min-height:0}
 #cityQuickbar .ki-world-slot .ki-image{inset:2px}
 #cityQuickbar .ki-world-slot .ki-key{font-size:7px;min-width:10px;left:1px;top:1px;padding:0 1px}
 #cityQuickbar .ki-world-equipped{width:10px;height:10px;font-size:7px;line-height:8px;right:1px;top:1px}
 #cityQuickbar .ki-qty{font-size:8px;padding:0 2px}
}
@media(max-width:760px) and (max-height:450px){
 #cityQuickbar{bottom:max(10px,env(safe-area-inset-bottom,0px));width:min(300px,44vw)}
}

/* Compact inventory: keep the same 30 cells, pages and detail actions. */
@media(min-width:761px){
 #cityInventoryDialog{width:min(980px,calc(100vw - 44px));max-height:calc(100dvh - 48px);font-size:12px;--ki-cell:clamp(28px,calc((100dvh - 285px)/5),66px)}
 #cityInventoryDialog .ki-wrap{padding:7px;gap:6px}
 #cityInventoryDialog .ki-head,#cityInventoryDialog.ki-atlas-ready .ki-head{min-height:clamp(66px,10vh,88px)}
 #cityInventoryDialog .ki-head::before,#cityInventoryDialog .ki-head::after{height:86px}
 #cityInventoryDialog .ki-crest{min-width:155px;height:50px;font-size:20px;padding:12px 12px 6px}
 #cityInventoryDialog .ki-title{font-size:18px;padding:3px 12px;min-width:150px}
 #cityInventoryDialog .ki-body{grid-template-columns:minmax(112px,.85fr) minmax(0,3fr) minmax(166px,1.33fr);gap:6px}
 #cityInventoryDialog .ki-wood{padding:5px}
 #cityInventoryDialog .ki-bag-art{height:clamp(70px,13vh,112px)}
 #cityInventoryDialog .ki-bag-scene{min-height:48px}
 #cityInventoryDialog .ki-main{padding:6px}
 #cityInventoryDialog .ki-grid{gap:4px;margin-top:3px;max-width:calc(var(--ki-cell)*6 + 20px);margin-inline:auto}
 #cityInventoryDialog .ki-tabs{gap:3px;padding:2px 0 3px}
 #cityInventoryDialog .ki-tabs button:not(.ki-item){min-height:28px;font-size:10px;padding:4px 6px}
 #cityInventoryDialog .ki-detail{padding:7px;gap:4px}
 #cityInventoryDialog .ki-detail h3{font-size:17px}
 #cityInventoryDialog .ki-preview{width:min(100%,135px);height:clamp(65px,13vh,112px)}
 #cityInventoryDialog .ki-desc,#cityInventoryDialog .ki-row{font-size:11px;line-height:1.3}
 #cityInventoryDialog .ki-row{padding:3px 0}
 #cityInventoryDialog .ki-bottom{gap:6px;padding:5px}
 #cityInventoryDialog .ki-quick{max-width:540px;gap:4px}
 #cityInventoryDialog .ki-quick-slot{max-height:44px}
 #cityInventoryDialog .ki-actions button{min-height:30px;font-size:11px;padding:5px}
 #cityQuickbar{width:min(440px,40vw);padding:4px 6px 5px}
 #cityQuickbar .ki-world-top{margin-bottom:2px}
 #cityQuickbar .ki-world-slots{gap:3px}
}
@media(max-width:760px){
 #cityInventoryDialog{width:min(94vw,540px);max-height:calc(100dvh - 20px)}
 #cityInventoryDialog .ki-head,#cityInventoryDialog.ki-atlas-ready .ki-head{min-height:76px}
 #cityInventoryDialog .ki-grid{max-width:360px;margin-inline:auto}
 #cityInventoryDialog .ki-body{gap:4px}
 #cityInventoryDialog .ki-preview{max-height:76px}
}
/* Decorative city panel, independent of inventory state. */
#cityInventoryDialog .ki-bag.ki-city-mural{padding:0;min-height:100%;border-radius:8px;background:linear-gradient(180deg,#42276200,#42276200),url('./city-art/inventory-town-v3.svg') center center/cover no-repeat;box-shadow:inset 0 0 0 1px #edc38a;}
@media(max-width:760px){#cityInventoryDialog .ki-bag.ki-city-mural{height:76px;min-height:76px;background-position:center 64%;}}
@media(max-width:480px){#cityInventoryDialog .ki-bag.ki-city-mural{height:58px;min-height:58px;}}

/* Cleanup & Polish Pack: search bar, empty-state hint, better mobile quickbar legibility */
#cityInventoryDialog .ki-sortbar{display:flex;gap:5px;align-items:center;flex-wrap:wrap}
#cityInventoryDialog .ki-search{flex:1 1 130px;min-width:110px;max-width:210px;margin-right:auto;min-height:28px;padding:4px 9px;border:1.5px solid #c18e62;border-radius:8px;background:#fff6e6;color:#5b304a;font:600 12px/1.2 system-ui}
#cityInventoryDialog .ki-search::placeholder{color:#9a7160}
#cityInventoryDialog .ki-search:focus-visible{outline:2px solid #ad68ef;outline-offset:1px}
#cityInventoryDialog .ki-preview-empty{display:grid;place-items:center;color:#f3d7ff;opacity:.92}
#cityInventoryDialog .ki-preview-empty svg{width:54px;height:54px;filter:drop-shadow(0 3px 6px #23133166)}
#cityInventoryDialog .ki-state-tip{font-size:11px;line-height:1.45;color:#7a5143;max-width:340px;margin:2px auto 0}

/* Stability & new sidebar artwork: zero tab-switch resize, instant cached tab switching */
#cityInventoryDialog .ki-bag.ki-city-mural{background:url('./city-art/inventory-sidebar-v5.jpg') center center/cover no-repeat,url('./city-art/inventory-town-v3.svg') center center/cover no-repeat!important;box-shadow:inset 0 0 0 1px #f3c88c,inset 0 0 18px #1a0f2e55!important}
#cityInventoryDialog .ki-main{position:relative}
#cityInventoryDialog .ki-main.ki-loading .ki-grid{opacity:.68;transition:opacity 120ms ease}
#cityInventoryDialog .ki-state{min-height:20px;line-height:1.35}
#cityInventoryDialog .ki-state:empty{display:none}
@media(min-width:761px){
 #cityInventoryDialog .ki-body{height:clamp(390px,calc(100dvh - 240px),510px)!important;align-items:stretch!important;overflow:hidden!important}
 #cityInventoryDialog .ki-body > .ki-wood{height:100%!important;min-height:0!important;display:flex!important;flex-direction:column!important}
 #cityInventoryDialog .ki-body > .ki-wood > .ki-paper,#cityInventoryDialog .ki-center > .ki-wood > .ki-main{flex:1 1 auto!important;min-height:0!important;height:100%!important}
 #cityInventoryDialog .ki-detail{overflow-y:auto!important;scrollbar-width:thin;scrollbar-color:#c69262 #f3dcc0}
 #cityInventoryDialog .ki-main{overflow:hidden!important}
 #cityInventoryDialog .ki-state{position:absolute!important;left:12px!important;right:12px!important;top:50%!important;transform:translateY(-50%)!important;z-index:4!important;padding:8px 12px!important;border-radius:10px!important;background:#fff5e3eb!important;border:1px solid #d0a17088!important;box-shadow:0 4px 12px #3c213522!important;pointer-events:none!important}
 #cityInventoryDialog .ki-state[hidden]{display:none!important}
 #cityInventoryDialog .ki-footer{margin-top:auto!important;flex-wrap:nowrap!important}
 #cityInventoryDialog .ki-grid{margin-top:4px!important;margin-bottom:4px!important}
}
/* Final 10/10 visual polish: crisp primary text, balanced action row, fuller desktop grid */
#cityInventoryDialog .ki-actions .ki-primary{text-shadow:0 1px 1px #3b0e4c80!important;letter-spacing:.01em;font-weight:700!important}
#cityInventoryDialog .ki-actions .ki-primary:disabled{opacity:.78!important;background:linear-gradient(#c7b8cf,#a696b3)!important;border-color:#d8cce0!important;color:#fff9f5!important;text-shadow:none!important;box-shadow:inset 0 1px 0 #fff5!important}
#cityInventoryDialog .ki-actions .ki-full-row{grid-column:1/-1!important}
@media(min-width:761px){
 #cityInventoryDialog{--ki-cell:clamp(38px,calc((100dvh - 262px)/5),80px)!important}
 #cityInventoryDialog .ki-grid{max-width:calc(var(--ki-cell)*6 + 24px)!important;margin:auto!important;gap:5px!important}
}

@media(max-width:760px){
 #cityInventoryDialog .ki-search{max-width:none;flex:1 1 100%;font-size:12px;min-height:32px}
 #cityQuickbar .ki-world-top{gap:5px;margin-bottom:4px}
 #cityQuickbar #cityInventoryOpen{flex-basis:38px;width:38px;min-width:38px;height:36px;min-height:36px}
 #cityQuickbar .ki-world-name{font-size:11px}
 #cityQuickbar .ki-world-use{min-height:28px;font-size:10px;padding:3px 7px}
 #cityQuickbar .ki-world-slots{gap:3px}
 #cityQuickbar .ki-world-slot .ki-key{font-size:9px;min-width:13px;padding:1px 2px}
 #cityQuickbar .ki-qty{font-size:9px;padding:1px 3px}
 #cityQuickbar .ki-world-equipped{width:12px;height:12px;font-size:8px;line-height:10px}
}

/* Premium Polish Pass: window vignette, refined empty slots, gilded badges, balanced quickbar */
#cityInventoryDialog .ki-bag.ki-city-mural{position:relative!important;overflow:hidden!important}
#cityInventoryDialog .ki-bag.ki-city-mural::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:8px;box-shadow:inset 0 0 0 1.5px #f5ce8d99,inset 0 16px 26px #1c0f3088,inset 0 -18px 28px #1c0f3099,inset 0 0 14px #1c0f3066}
#cityInventoryDialog .ki-empty{position:relative!important;background:radial-gradient(circle at 50% 45%,#f9ead3 0%,#ebd0b0 72%,#dfc09d 100%)!important;border:1.5px solid #c99e75!important;box-shadow:inset 0 2px 6px #8c563a2e,inset 0 0 0 1px #fff4e099,0 1px 0 #fff7e6!important}
#cityInventoryDialog .ki-empty::before{content:"";position:absolute;inset:5px;border:1px dashed #c89d7345;border-radius:6px;pointer-events:none}
#cityInventoryDialog .ki-qty,#cityQuickbar .ki-qty{background:linear-gradient(180deg,#61345ae8,#3f1f41f2)!important;border:1px solid #f2ca82cc!important;color:#fff7e6!important;border-radius:6px!important;font-size:10.5px!important;font-weight:750!important;line-height:1.15!important;padding:1.5px 5px!important;box-shadow:0 1px 3px #1b0c2866,inset 0 1px 0 #fff3!important;letter-spacing:.01em}
#cityInventoryDialog .ki-equipped{background:linear-gradient(180deg,#6e9e6d,#49744d)!important;border:1.5px solid #e7cf8e!important;color:#fffaf0!important;border-radius:10px!important;font-size:12px!important;font-weight:750!important;padding:6px 8px!important;letter-spacing:.02em;text-shadow:0 1px 1px #1d352088;box-shadow:0 2px 5px #1e312144,inset 0 1px 0 #fff4!important}
#cityInventoryDialog .ki-desc{color:#5e3947!important;line-height:1.45!important}
#cityInventoryDialog .ki-row{border-bottom:1px solid #cf9e724d!important}
#cityInventoryDialog .ki-row span{color:#7c5247!important}
#cityInventoryDialog .ki-key,#cityQuickbar .ki-key{font-size:9.5px!important;font-weight:800!important;line-height:1!important;min-width:15px!important;padding:2px 3.5px!important;border-radius:5px!important;background:linear-gradient(#fff9ea,#f1cf9b)!important;border:1px solid #b98247!important;color:#5e3429!important;box-shadow:0 1px 2px #3b201c44!important}
@media(min-width:761px){
 #cityInventoryDialog .ki-bottom{grid-template-columns:minmax(0,1fr) auto!important;gap:14px!important;padding:7px 10px!important}
 #cityInventoryDialog .ki-quick-wrap{gap:10px!important;width:100%!important;justify-content:space-between!important}
 #cityInventoryDialog .ki-quick{flex:1 1 auto!important;max-width:none!important;gap:5px!important}
 #cityInventoryDialog .ki-quick-slot{max-height:48px!important;aspect-ratio:1.06!important}
}

/* Header Banner Upgrade: crisp showcase height + lantern glow, fireflies & drifting wisteria petals */
@media(min-width:761px){
 #cityInventoryDialog .ki-head,#cityInventoryDialog.ki-atlas-ready .ki-head{min-height:clamp(96px,13vh,122px)!important;background-position:0 0!important;box-shadow:inset 0 0 0 2px #f4c887aa,inset 0 -10px 22px #26123a66,0 3px 0 #3f2338!important}
 #cityInventoryDialog .ki-body{height:clamp(400px,calc(100dvh - 252px),520px)!important}
 #cityInventoryDialog{--ki-cell:clamp(38px,calc((100dvh - 385px)/5),72px)!important}
 #cityInventoryDialog .ki-main{display:flex!important;flex-direction:column!important}
 #cityInventoryDialog .ki-grid{flex:1 1 auto!important;align-content:center!important}
 #cityInventoryDialog .ki-footer{flex:0 0 auto!important;padding-top:4px!important}
 #cityInventoryDialog .ki-preview{max-height:112px!important}
}
#cityInventoryDialog .ki-head{position:relative!important;overflow:hidden!important;isolation:isolate!important}
#cityInventoryDialog .ki-head-fx{position:absolute;inset:0;pointer-events:none;z-index:2;overflow:hidden;border-radius:inherit}
#cityInventoryDialog .ki-lantern-halo{position:absolute;top:52%;width:92px;height:92px;border-radius:50%;background:radial-gradient(circle,#ffdf8680 0%,#ffb94a30 42%,transparent 72%);filter:blur(2px);transform:translate(-50%,-50%);animation:ki-lantern-breathe 4.4s ease-in-out infinite alternate}
#cityInventoryDialog .ki-lantern-halo.l1{left:33.5%}
#cityInventoryDialog .ki-lantern-halo.l2{left:66.5%;animation-delay:-2.1s}
#cityInventoryDialog .ki-firefly{position:absolute;width:4px;height:4px;border-radius:50%;background:#fff3be;box-shadow:0 0 6px 2px #ffd36acc,0 0 12px 3px #f6a6ff55;opacity:0;animation:ki-firefly-float var(--d,7s) ease-in-out var(--delay,0s) infinite}
#cityInventoryDialog .ki-petal{position:absolute;top:-12px;width:9px;height:5px;border-radius:80% 10% 80% 10%;background:linear-gradient(135deg,#f6c8ff,#c47ef2);box-shadow:0 0 4px #e8a7ff66;opacity:0;animation:ki-petal-drift var(--d,9s) linear var(--delay,0s) infinite}
@keyframes ki-lantern-breathe{
 0%{opacity:.42;transform:translate(-50%,-50%) scale(.92)}
 100%{opacity:.88;transform:translate(-50%,-50%) scale(1.12)}
}
@keyframes ki-firefly-float{
 0%{opacity:0;transform:translate3d(0,0,0) scale(.6)}
 22%{opacity:.95}
 55%{opacity:.55;transform:translate3d(18px,-14px,0) scale(1.15)}
 80%{opacity:.9;transform:translate3d(30px,-4px,0) scale(.85)}
 100%{opacity:0;transform:translate3d(42px,-18px,0) scale(.5)}
}
@keyframes ki-petal-drift{
 0%{opacity:0;transform:translate3d(0,0,0) rotate(0deg)}
 12%{opacity:.85}
 75%{opacity:.7}
 100%{opacity:0;transform:translate3d(72px,138px,0) rotate(210deg)}
}
#cityInventoryDialog .ki-tabs button.ki-tab-empty{opacity:.78}
#cityInventoryDialog .ki-tabs button.ki-tab-empty:hover{opacity:1}
#cityInventoryDialog .ki-tabs button.ki-tab-empty .ki-tab-count{opacity:.65}
@media(prefers-reduced-motion:reduce){
 #cityInventoryDialog .ki-head-fx{display:none!important}
}
`;
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const button=(label,fn)=>{const b=node('button','',label);b.type='button';b.onclick=fn;return b;};
const categoryArt={
 all:'<rect x="5" y="5" width="9" height="9" rx="2"/><rect x="18" y="5" width="9" height="9" rx="2"/><rect x="5" y="18" width="9" height="9" rx="2"/><rect x="18" y="18" width="9" height="9" rx="2"/>',
 fish:'<path d="M4 16Q12 3 23 12L29 8V24L23 20Q12 29 4 16Z"/><circle cx="10" cy="14" r="1.6" fill="#fff4d7" stroke="none"/>',
 equipment:'<path d="M5 28Q11 12 26 4" fill="none" stroke-width="3"/><path d="M26 4Q30 15 26 24" fill="none" stroke-width="1.4"/><circle cx="13" cy="17" r="4" fill="#f7cb79"/>',
 consumable:'<path d="M11 4H21V11L27 25Q26 29 16 29T5 25L11 11Z"/><path d="M9 20Q16 16 23 20L26 25Q16 29 6 25Z" fill="#8dd8bf"/><rect x="10" y="3" width="12" height="5" rx="2" fill="#edc799"/>',
 material:'<path d="M3 12L14 5 28 11 17 19 3 17Z" fill="#c89762"/><path d="M3 17L17 19 28 11V20L17 28 3 25Z" fill="#9a6245"/><ellipse cx="6" cy="20" rx="3" ry="5" fill="#e5ba84"/>',
 collectible:'<path d="M16 2L28 10 23 25 16 30 5 21 4 10Z"/><path d="M16 2V17L28 10M16 17L5 21M16 17L23 25" fill="none" stroke="#f8d5ff"/>',
 quest:'<rect x="7" y="4" width="19" height="25" rx="3" fill="#f5d8a5"/><path d="M16 9V19" stroke-width="3"/><circle cx="16" cy="24" r="1.6"/>',
 reward:'<rect x="5" y="13" width="22" height="15" rx="2"/><rect x="3" y="9" width="26" height="6" rx="2" fill="#c083da"/><path d="M16 10V28M16 9Q5-1 8 7T16 9Q27-1 24 7T16 9" stroke="#ffe1a1" stroke-width="2.8" fill="none"/>',
 ingredients:'<path d="M6 15H26Q25 26 16 26T6 15Z" fill="#e8b88a"/><path d="M11 15Q11 8 16 8T21 15" fill="none" stroke="#b87355" stroke-width="2"/><path d="M18 11L25 5" stroke="#f5d8a5" stroke-width="2.5"/>',
 furniture:'<path d="M9 8H23V17H9Z" fill="#d9a574"/><path d="M6 17H26V22H6Z" fill="#b87a52"/><path d="M8 22V28M24 22V28" stroke="#67417c" stroke-width="2.6"/>',
 other:'<path d="M16 3l3.6 8.2L28 14l-8.4 2.8L16 25l-3.6-8.2L4 14l8.4-2.8z" fill="#d5a7fb"/>'
};
function categoryImage(id){const im=node('img','ki-tab-art');im.alt='';im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><g fill="#a274ce" stroke="#67417c" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">'+(categoryArt[id||'all']||categoryArt.all)+'</g></svg>');return im;}
export function inventoryEquipmentSlot(item){if(!item||Number(item.quantity)<=0)return null;if(item.category==='equipment'&&['bamboo_rod','river_rod','ocean_rod'].includes(item.itemKey))return 'rod';if(item.category==='consumable'&&['worm_bait','glow_bait'].includes(item.itemKey))return 'bait';return null;}
export function compatibleInventoryStacks(a,b){return !!(a?.stackable&&b?.stackable&&a.id!==b.id&&a.id.startsWith('stack:')&&b.id.startsWith('stack:')&&a.id.split(':').slice(0,4).join(':')===b.id.split(':').slice(0,4).join(':'));}
export function inventoryPageSlots(items,limit=30,offset=null){if(offset===null)return Array.from({length:limit},(_,i)=>items[i]??null);const byPosition=new Map(items.map(x=>[x.position,x]));return Array.from({length:limit},(_,i)=>byPosition.get(offset+i)??null);}
export function createCityInventoryUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async(url,options={})=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const data=await r.json();if(!r.ok)throw Error(data.error||'Envanter yüklenemedi.');return data;}}={}){
 const style=node('style');style.textContent=css;document.head.append(style);
 const dialog=node('dialog');dialog.id='cityInventoryDialog';dialog.setAttribute('aria-label','Şehir envanteri');
 const wrap=node('div','ki-wrap'),head=node('div','ki-head'),brand=node('div','ki-brand'),crest=node('div','ki-crest','KEKIP');crest.append(node('small','','City'));brand.append(crest,node('h2','ki-title','❧ Envanter ❧'));const close=button('×',()=>dialog.close());close.className='ki-close';close.setAttribute('aria-label','Kapat');close.title='Envanteri kapat (Esc)';const headFx=node('div','ki-head-fx');headFx.setAttribute('aria-hidden','true');
for(const cls of ['l1','l2']){const h=node('span','ki-lantern-halo '+cls);headFx.append(h);}
for(const [x,y,d,delay] of [[14,64,6.4,0],[26,38,7.8,-2.3],[43,72,6.9,-4.1],[54,32,8.4,-1.2],[73,66,7.1,-3.5],[84,42,6.7,-5.0],[91,70,8.2,-0.8]]){const f=node('span','ki-firefly');f.style.cssText=`left:${x}%;top:${y}%;--d:${d}s;--delay:${delay}s`;headFx.append(f);}
for(const [x,d,delay] of [[6,9.5,0],[19,11.2,-4.2],[31,8.8,-7.1],[68,10.4,-2.6],[80,9.2,-6.0],[92,11.6,-1.4]]){const p=node('span','ki-petal');p.style.cssText=`left:${x}%;--d:${d}s;--delay:${delay}s`;headFx.append(p);}
head.append(headFx,brand,close);
 const layout=node('div','ki-body'),bagShell=node('aside','ki-wood ki-bag-shell'),bag=node('div','ki-paper ki-bag ki-city-mural');bag.setAttribute('aria-hidden','true');bagShell.append(bag);
 const center=node('section','ki-center'),tabs=node('div','ki-tabs'),mainShell=node('div','ki-wood'),main=node('div','ki-paper ki-main'),grid=node('div','ki-grid'),state=node('div','ki-state'),foot=node('div','ki-footer'),page=node('span','ki-muted'),nav=node('div'),prev=button('‹',()=>changePage(Math.max(0,offset-limit))),next=button('›',()=>changePage(offset+limit)),refresh=button('Yenile',()=>load(offset));prev.setAttribute('aria-label','Önceki sayfa');next.setAttribute('aria-label','Sonraki sayfa');nav.append(prev,next,refresh);foot.append(page,nav);const sortbar=node('div','ki-sortbar'),searchInput=node('input','ki-search');searchInput.type='search';searchInput.placeholder='Eşya ara…';searchInput.setAttribute('aria-label','Eşya ara');tabs.setAttribute('role','tablist');const sortSelect=node('select');sortSelect.setAttribute('aria-label','Sıralama biçimi');for(const [value,label] of [['category','Türüne göre'],['name','Ada göre'],['rarity','Nadirliğe göre'],['newest','En yeni']]){const o=node('option','',label);o.value=value;sortSelect.append(o);}const sortButton=button('Otomatik düzenle',()=>saveLayout({action:'sort',mode:sortSelect.value}));sortbar.append(searchInput,sortSelect,sortButton);main.append(sortbar,grid,state,foot);mainShell.append(main);center.append(mainShell);
 const detailShell=node('aside','ki-wood'),detail=node('div','ki-paper ki-detail');detailShell.append(detail);layout.append(bagShell,center,detailShell);
 const bottom=node('div','ki-wood ki-bottom'),quickWrap=node('div','ki-quick-wrap'),quick=node('div','ki-quick'),wallet=node('div','ki-wallet'),hint=node('div','ki-hint','Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.');const coinArt=node('img','ki-coin-art');coinArt.alt='';coinArt.draggable=false;coinArt.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\"><defs><linearGradient id=\"g\" x1=\"0\" y1=\"0\" x2=\".85\" y2=\"1\"><stop stop-color=\"#fff6b4\"/><stop offset=\".28\" stop-color=\"#ffd45b\"/><stop offset=\".65\" stop-color=\"#e9a321\"/><stop offset=\"1\" stop-color=\"#a75b18\"/></linearGradient><linearGradient id=\"side\" x2=\"0\" y2=\"1\"><stop stop-color=\"#ffe18b\"/><stop offset=\"1\" stop-color=\"#ba6b16\"/></linearGradient></defs><ellipse cx=\"22\" cy=\"41\" rx=\"18\" ry=\"4\" fill=\"#301827\" opacity=\".36\"/><path d=\"M4 29v8c0 6 29 6 29 0v-8\" fill=\"url(#side)\" stroke=\"#9d5919\" stroke-width=\"1.3\"/><ellipse cx=\"18.5\" cy=\"29\" rx=\"14.5\" ry=\"6.4\" fill=\"url(#g)\" stroke=\"#ac6419\" stroke-width=\"1.4\"/><path d=\"M6 34q12 6 25 0M8 37v-3m5 5v-3m5 6v-4m6 3v-4m5 2v-4\" stroke=\"#ad6c20\" stroke-width=\"1.1\" fill=\"none\"/><circle cx=\"29\" cy=\"18\" r=\"15.5\" fill=\"#a96918\" stroke=\"#ffe09a\" stroke-width=\"1.3\"/><circle cx=\"27.5\" cy=\"17\" r=\"15\" fill=\"url(#g)\" stroke=\"#a9641b\" stroke-width=\"1.2\"/><circle cx=\"27.5\" cy=\"17\" r=\"11.6\" fill=\"none\" stroke=\"#b77a24\" stroke-width=\"1.3\"/><path d=\"M21 10v14m0-7 12-8m-12 8 12 8\" stroke=\"#995019\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M20 9v14m0-7 12-8m-12 8 12 8\" stroke=\"#fff1a2\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"/><path d=\"M17 8q4-5 11-5\" stroke=\"#fff9d6\" stroke-width=\"2\" stroke-linecap=\"round\" fill=\"none\"/><path d=\"m43 2 1.2 4 3.8 1.2-3.8 1.2L43 13l-1.3-4.6L38 7.2l3.7-1.2Z\" fill=\"#fff6ba\"/></svg>");const walletValue=node('span','ki-wallet-value','KC —');wallet.append(coinArt,walletValue);wallet.setAttribute('aria-label','KC bakiyesi');walletValue.setAttribute('aria-live','polite');quickWrap.append(node('span','ki-quick-label','Hızlı erişim'),quick);bottom.append(quickWrap,wallet);wrap.append(head,tabs,layout,bottom,hint);const menu=node('div','ki-context'),tooltip=node('div','ki-tooltip');menu.hidden=true;tooltip.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label','Eşya işlemleri');tooltip.setAttribute('role','tooltip');dialog.append(wrap,menu,tooltip);document.body.append(dialog);
 const openButton=button('',open);openButton.id='cityInventoryOpen';openButton.setAttribute('aria-haspopup','dialog');openButton.setAttribute('aria-controls','cityInventoryDialog');openButton.setAttribute('aria-label','Envanteri aç');openButton.title='Envanter (I)';
 openButton.innerHTML='<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="cityBagLeather" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#d8b6f1"/><stop offset=".45" stop-color="#9871bd"/><stop offset="1" stop-color="#51376f"/></linearGradient><linearGradient id="cityBagPocket" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b991dc"/><stop offset="1" stop-color="#6e4b94"/></linearGradient></defs><ellipse cx="24" cy="42" rx="15" ry="3" fill="#1b122b" opacity=".6"/><path d="M17 13V9a7 7 0 0 1 14 0v4" fill="none" stroke="#d5b78e" stroke-width="3.5" stroke-linecap="round"/><path d="M12 17C6 21 6 34 11 38m25-21c6 4 6 17 1 21" stroke="#77569b" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M11 17Q12 11 24 11t13 6l3 17q0 7-8 8H16q-8-1-8-8Z" fill="url(#cityBagLeather)" stroke="#4c355e" stroke-width="1.5"/><path d="M12 18Q24 12 36 18l-2 8q-10 5-20 0Z" fill="#b79bd0" stroke="#74558d" stroke-width="1.2"/><path d="M15 29q0-3 4-3h10q4 0 4 3v7q0 3-4 3H19q-4 0-4-3Z" fill="url(#cityBagPocket)" stroke="#62477f" stroke-width="1.2"/><path d="M17 30h14" stroke="#f4d5a1" stroke-width="1.7" stroke-linecap="round"/><path d="M29 30v3" stroke="#f4d5a1" stroke-width="2" stroke-linecap="round"/><path d="M20 21h8v5a4 4 0 0 1-8 0Z" fill="#d4ac70" stroke="#775442" stroke-width="1.2"/><path d="M22 22h4" stroke="#fff0c8" stroke-width="1.3" stroke-linecap="round"/><path d="M12 22v10M36 22v10" stroke="#ead0ff" stroke-width="1.2" stroke-linecap="round" opacity=".6"/></svg>';
 let category=null,offset=0,limit=30,total=0,layoutSize=0,seq=0,selected=null,items=[],counts=[],hotbar=[],loading=false,saving=false,assigning=false,moving=null,splitting=null,activeSlot=0,hudSeq=0,hudBusy=false,equipment=null,gearSeq=0,gearBusy=false,worldMessage='',hudQueued=false,searchQuery='',tabCache=new Map();searchInput.addEventListener('input',()=>{searchQuery=searchInput.value.trim().toLocaleLowerCase('tr-TR');renderItems();if(!loading){const q=searchQuery;if(q){const hits=items.filter(matchesSearch).length;state.hidden=hits>0;state.textContent=hits?'':'Aramanla eşleşen eşya yok.';}else{state.hidden=items.length>0;state.textContent=emptyStateText();}}});const matchesSearch=item=>{if(!searchQuery)return true;const d=describeInventoryItem(item);return (d.name+' '+(d.rarityLabel||'')+' '+(INVENTORY_CATEGORIES[displayCategory(item.category)]||'')).toLocaleLowerCase('tr-TR').includes(searchQuery);};const emptyStateText=()=>category?'Bu kategoride henüz eşya yok.':total===0?'Envanterin henüz boş. İskelede balık tutarak veya dükkânlara uğrayarak eşya toplayabilirsin.':'Bu sayfada henüz eşya yok.';
 const worldBar=node('div','ki-world-bar');worldBar.id='cityQuickbar';worldBar.setAttribute('role','group');worldBar.setAttribute('aria-label','Şehir hızlı erişim');const worldName=node('div','ki-world-name','Hızlı erişim'),worldSlots=node('div','ki-world-slots');const worldTop=node('div','ki-world-top'),worldUse=button('Kullan · R',()=>useSelectedWorld());worldUse.className='ki-world-use';worldUse.hidden=true;worldTop.append(openButton,worldName,worldUse);worldBar.append(worldTop,worldSlots);worldName.setAttribute('aria-live','polite');document.body.append(worldBar);
 // Anchor the compact portrait bar just above the actual movement controls.
 const movementFooter=document.querySelector('footer');
 const syncWorldBarPosition=()=>{
  if(!movementFooter)return;
  const bottom=parseFloat(getComputedStyle(movementFooter).bottom);
  const height=movementFooter.getBoundingClientRect().height;
  if(Number.isFinite(bottom)&&height>0){
   const clearance=Math.ceil(bottom+height+8);
   worldBar.style.setProperty('--ki-footer-clearance',clearance+'px');
   document.body.style.setProperty('--ki-footer-clearance',clearance+'px');
  }
 };
 if(movementFooter&&typeof ResizeObserver==='function'){const observer=new ResizeObserver(syncWorldBarPosition);observer.observe(movementFooter);}
 addEventListener('resize',syncWorldBarPosition);syncWorldBarPosition();
 // Optional local illustrated atlas, cropped from the approved reference. If it has not yet been uploaded, preserve the existing artwork.
 const atlas=node('img');atlas.onload=()=>{dialog.classList.add('ki-atlas-ready');worldBar.classList.add('ki-atlas-ready');};atlas.src='./city-art/inventory-v4-atlas.webp';
 const selectedItem=()=>items.find(x=>x.id===selected)||hotbar.find(x=>x.id===selected);
 function image(d){const v=node('div','ki-image'+(d.fishId?' ki-fish-image':'')+(d.category==='equipment'?' ki-equipment-image':''));const fit=inventoryIconFit(d.itemKey);v.style.setProperty('--ki-icon-scale',String(fit.scale));v.style.setProperty('--ki-icon-offset-y',fit.y+'px');if(d.fishId||d.category==='fish'){mountFishPortrait(v,d.fishId||d.itemKey,getPortrait);return v;}let src;try{src=globalThis.CityFarm?.icon(d.itemKey,d.farmTier)||cityItemIcon(d.itemKey);}catch{}if(src){const img=node('img');img.src=src;img.alt='';img.draggable=false;img.decoding='async';v.append(img);img.onerror=()=>v.replaceChildren(node('span','',d.icon));}else v.textContent=d.icon;return v;}
 function decorate(b,item){const d=describeInventoryItem(item);b.append(image(d));if(item.metadata?.farmQuality){const mark=node('span','farmGrade','✦'.repeat(item.metadata.farmQuality));mark.title=globalThis.CityProfessions?.grades[item.metadata.farmQuality]||'';b.append(mark)}if(item.stackable||Number(item.quantity)>1)b.append(node('span','ki-qty',tr(item.quantity)));if(item.metadata?.rarity){const dot=node('span','ki-rarity');dot.style.setProperty('--item-color',d.color);b.style.setProperty('--item-color',d.color);b.dataset.rarity=item.metadata.rarity;b.append(dot);}b.title=d.name+((item.stackable||item.quantity>1)?' × '+tr(item.quantity):'');b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(selected===item.id));}
 function choose(item){hideMenu();hideTip();selected=item.id;assigning=false;moving=null;splitting=null;hint.textContent='Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.';renderItems();renderQuick();renderDetail();}
 const CORE_TABS=new Set(['equipment','fish','ingredients']);
 function renderTabs(){tabs.replaceChildren();const add=(id,label,n)=>{const b=button('',()=>{if(category===id||saving)return;category=id;selected=null;assigning=false;moving=null;load(0);});if(id!==null&&!n&&category!==id)b.classList.add('ki-tab-empty');b.append(categoryImage(id),node('span','ki-tab-text',label),node('span','ki-tab-count',tr(n)));b.setAttribute('role','tab');b.setAttribute('aria-selected',String(category===id));b.disabled=saving;b.setAttribute('aria-pressed',String(category===id));tabs.append(b);};add(null,'Tümü',counts.reduce((a,b)=>a+Number(b.slots||0),0));for(const [id,label] of Object.entries(INVENTORY_CATEGORIES)){const n=counts.find(c=>c.category===id)?.slots||0;if(n||category===id||CORE_TABS.has(id))add(id,label,n);}}
 function renderDetail(){detail.replaceChildren();const item=selectedItem();if(!item){const emptyPreview=node('div','ki-preview ki-preview-empty');emptyPreview.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3l3.2 7.8L27 14l-7.8 3.2L16 25l-3.2-7.8L5 14l7.8-3.2z" fill="currentColor" fill-opacity=".22"/><circle cx="25" cy="7" r="1.5" fill="currentColor" stroke="none"/><circle cx="7" cy="24" r="1.2" fill="currentColor" stroke="none"/></svg>';detail.append(emptyPreview,node('h3','','Eşya bilgisi'),node('div','ki-state','Ayrıntılarını görmek için bir eşya seç.'));if(moving)detail.append(button('Taşımayı iptal et',()=>{moving=null;renderItems();renderDetail();}));return;}const d=describeInventoryItem(item),preview=node('div','ki-preview');if(d.fishId||d.category==='fish')preview.className+=' ki-aquatic';preview.append(image(d));detail.append(preview,node('h3','',d.name));if(d.rarityLabel){const badge=node('div','ki-rarity-label',d.rarityLabel);badge.dataset.rarity=Object.keys(FISH_RARITIES).find(key=>FISH_RARITIES[key].label===d.rarityLabel)||'common';badge.style.setProperty('--item-color',d.color);detail.append(badge);}else detail.append(node('div','ki-flourish','─ ❧ ─'));if(d.description)detail.append(node('p','ki-desc',d.description));for(const [label,val] of d.details){if(label==='Nadirlik'&&d.rarityLabel)continue;const row=node('div','ki-row');const keyLabel=node('span','ki-stat-label');const mark=node('span','ki-stat-symbol',({'Kategori':'◈','Adet':'▤','Nadirlik':'✦','Bölge':'⌖','Uzunluk':'↔','Ağırlık':'◆','Kazanılma':'▦','Açıklama':'✧'})[label]||'·');mark.setAttribute('aria-hidden','true');keyLabel.append(mark,node('span','',label));row.append(keyLabel,node('strong','',val));detail.append(row);}const actions=node('div','ki-actions');if(item.id.startsWith('item:fish-group:')){
 const list=node('div','ki-fish-members');list.hidden=true;let memberOffset=0;
 const show=button('Balıkları tek tek incele',()=>{list.hidden=!list.hidden;show.textContent=list.hidden?'Balıkları tek tek incele':'Balıkları gizle';if(!list.hidden)loadMembers(0);});
 async function loadMembers(at){list.replaceChildren(node('div','ki-state','Balıklar yükleniyor…'));try{
  const data=await request('/api/city/inventory?'+new URLSearchParams({view:'fish-members',species:item.itemKey,limit:'5',offset:String(at)}));if(!list.isConnected)return;
  memberOffset=at;list.replaceChildren();for(const row of data.items||[]){const m=row.metadata||{};list.append(node('div','ki-row',tr(m.lengthMm/10)+' cm · '+(m.weightG<1000?tr(m.weightG)+' g':tr(m.weightG/1000)+' kg')));}
  if(!data.items?.length)list.append(node('div','ki-state','Balık kalmadı. Envanteri yenile.'));
  const nav=node('div','ki-member-nav'),prev=button('‹',()=>loadMembers(Math.max(0,memberOffset-5))),next=button('›',()=>loadMembers(memberOffset+5));prev.disabled=!memberOffset;next.disabled=memberOffset+5>=data.total;nav.append(prev,node('span','',tr(data.total)+' balık'),next);list.append(nav);
 }catch(e){if(list.isConnected)list.replaceChildren(node('div','ki-state',e.message||'Balıklar yüklenemedi.'));}}
 actions.append(show,list);
 }const gearSlot=inventoryEquipmentSlot(item);if(gearSlot){const active=equipment?.loadout?.[gearSlot]===item.itemKey;if(active)actions.append(node('div','ki-equipped','✓ '+(gearSlot==='rod'?'Kuşanılmış olta':'Seçili yem')));if(!(active&&gearSlot==='rod')){const use=button(active&&gearSlot==='bait'?'Yemi çıkar':gearSlot==='rod'?'Oltayı kuşan':'Yemi seç',()=>useEquipment(item,active&&gearSlot==='bait'));use.className='ki-primary';use.disabled=saving||loading||equipment?.enabled!==true;actions.append(use);}}const more=button('Eşya işlemleri ⋯',()=>showMenu(item,more));more.disabled=saving||loading;actions.append(more);const assign=button(assigning?'Yuva seçimini iptal et':'Hızlı erişime ekle',()=>{assigning=!assigning;moving=null;splitting=null;renderItems();hint.textContent=assigning?'Aşağıdaki 10 yuvadan birine tıkla.':'Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.';renderDetail();renderQuick();});assign.className='ki-primary';assign.disabled=saving||loading;actions.append(assign);if(moving&&moving.mode!=='merge'&&!items.some(x=>x.id===moving.id)){actions.append(button('Taşımayı iptal et',()=>{moving=null;renderItems();renderDetail();hint.textContent='Taşıma iptal edildi.';}));}if(category===null&&Number.isInteger(item.position)&&items.some(x=>x.id===item.id)){const move=button(moving?.id===item.id?'Taşımayı iptal et':'Yuva değiştir',()=>{moving=moving?.id===item.id?null:{id:item.id,position:item.position,item};assigning=false;splitting=null;hint.textContent=moving?'Hedef yuvaya dokun veya tıkla.':'Taşıma iptal edildi.';renderItems();renderQuick();renderDetail();});move.disabled=saving||loading;actions.append(move);
 if(item.stackable){
  if(item.quantity>1){
   const split=button(splitting===item.id?'Bölmeyi iptal et':'Yığını böl',()=>{splitting=splitting===item.id?null:item.id;moving=null;assigning=false;renderItems();renderQuick();renderDetail();});split.disabled=saving||loading;actions.append(split);
   if(splitting===item.id){const form=node('div','ki-split'),label=node('label','','Ayırılacak adet'),amount=node('input');amount.type='number';amount.min='1';amount.max=String(item.quantity-1);amount.step='1';amount.value=String(Math.floor(item.quantity/2));amount.setAttribute('aria-label','Ayırılacak adet');const confirm=button('Böl',()=>{const n=Number(amount.value);if(!Number.isSafeInteger(n)||n<1||n>=item.quantity){hint.textContent='1–'+(item.quantity-1)+' arasında tam sayı gir.';return;}saveStack({action:'split',key:item.id,amount:n,expectedQuantity:item.quantity});});amount.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();confirm.click();}});confirm.disabled=saving||loading;form.append(label,amount,confirm);actions.append(form);}
  }
  if(items.some(x=>compatibleInventoryStacks(item,x))){const merge=button(moving?.mode==='merge'&&moving.id===item.id?'Birleştirmeyi iptal et':'Yığın birleştir',()=>{moving=moving?.mode==='merge'&&moving.id===item.id?null:{id:item.id,position:item.position,mode:'merge'};splitting=null;assigning=false;hint.textContent=moving?'Birleştirmek için aynı türdeki hedef yığını seç.':'Birleştirme iptal edildi.';renderItems();renderQuick();renderDetail();});merge.disabled=saving||loading;actions.append(merge);}
 }
 }const existing=hotbar.find(x=>x.id===item.id);if(existing){const remove=button('Hızlı erişimden kaldır',()=>saveSlot(existing.index,null));remove.className='ki-full-row';remove.disabled=saving||loading;actions.append(remove);}detail.append(actions);}
 function hideMenu(){menu.hidden=true;}
 function hideTip(){tooltip.hidden=true;}
 function placePopup(popup,anchor,x,y){
  const a=anchor.getBoundingClientRect();popup.hidden=false;
  const w=popup.offsetWidth||200,h=popup.offsetHeight||160;
  const vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
  popup.style.left=Math.max(6,Math.min(x??a.right+6,vw-w-6))+'px';
  popup.style.top=Math.max(6,Math.min(y??a.top,vh-h-6))+'px';
 }
 function showTip(item,anchor){if(loading||saving||!menu.hidden||!dialog.open)return;const d=describeInventoryItem(item);tooltip.replaceChildren(node('strong','',d.name));if(d.rarityLabel){const rarity=node('span','ki-tip-rarity',d.rarityLabel);rarity.style.color=d.color;tooltip.append(rarity);}for(const [label,value] of d.details){if(label==='Nadirlik'||label==='Kazanılma')continue;const row=node('div','ki-tip-row');row.append(node('span','',label),node('b','',value));tooltip.append(row);}placePopup(tooltip,anchor);}
 function showMenu(item,anchor,x,y){
  if(saving||loading||!dialog.open)return;const rect=anchor.getBoundingClientRect();x=x??rect.right+6;y=y??rect.top;choose(item);hideTip();menu.replaceChildren(node('div','ki-context-title',describeInventoryItem(item).name));
  const add=(label,fn,disabled=false)=>{const b=button(label,()=>{hideMenu();fn();});b.disabled=disabled;menu.append(b);};
  const slot=inventoryEquipmentSlot(item),active=slot&&equipment?.loadout?.[slot]===item.itemKey;
  if(slot)add(active&&slot==='bait'?'Yemi çıkar':slot==='rod'?'Kuşan':'Yemi seç',()=>useEquipment(item,active&&slot==='bait'),equipment?.enabled!==true||(active&&slot==='rod'));
  add('Ayrıntıları göster',()=>choose(item));
  add('Hızlı erişime ekle',()=>{assigning=true;moving=null;splitting=null;hint.textContent='Aşağıdaki 10 yuvadan birine tıkla.';renderQuick();renderDetail();});
  const assigned=hotbar.find(x=>x.id===item.id);if(assigned)add('Hızlı erişimden kaldır',()=>saveSlot(assigned.index,null));
  if(category===null&&items.some(x=>x.id===item.id)&&Number.isInteger(item.position)){
   add('Yuva değiştir',()=>{moving={id:item.id,position:item.position,item};assigning=false;splitting=null;hint.textContent='Hedef yuvayı seç.';renderItems();renderQuick();renderDetail();});
   if(item.stackable&&item.quantity>1)add('Yığını böl',()=>{splitting=item.id;moving=null;assigning=false;renderItems();renderQuick();renderDetail();});
   if(items.some(x=>compatibleInventoryStacks(item,x)))add('Yığın birleştir',()=>{moving={id:item.id,position:item.position,mode:'merge'};assigning=false;splitting=null;hint.textContent='Aynı türdeki hedef yığını seç.';renderItems();renderQuick();renderDetail();});
  }
  if(['fish','processed_fish'].includes(item.category))menu.append(node('div','ki-context-note','Satış balıkçı dükkânında yapılır.'));
  add('Kapat',()=>{});placePopup(menu,anchor,x,y);
 }
 function bindItemInfo(b,item){
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showTip(item,b);});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))showTip(item,b);});
  b.addEventListener('pointerleave',hideTip);b.addEventListener('blur',hideTip);
  b.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();showMenu(item,b,e.clientX,e.clientY);});
 }
 async function readEquipmentState(){if(gearBusy)return;const id=++gearSeq;try{const data=await request('/api/city/fishing/equipment');if(id!==gearSeq)return;equipment=data;}catch{if(id!==gearSeq)return;equipment=null;}if(dialog.open&&!loading&&!saving)renderDetail();renderWorld();}
 async function useEquipment(item,remove=false){
  const slot=inventoryEquipmentSlot(item),inDialog=dialog.open;if(!slot||saving||loading||gearBusy||equipment?.enabled!==true||(!inDialog&&!canOpen()))return false;
  if(remove&&slot!=='bait')return false;
  saving=true;gearBusy=true;gearSeq++;hideMenu();hideTip();moving=null;assigning=false;splitting=null;const current=seq;const message=text=>{if(current===seq&&dialog.open)hint.textContent=text;worldMessage=text;renderWorld();};if(inDialog){renderTabs();renderItems();renderQuick();renderDetail();pagination();}message('Ekipman seçiliyor…');
  try{await request('/api/city/fishing/equipment/select',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slot,key:remove?null:item.itemKey})});
   globalThis.CityAudioEvent?.('inventory.equip');if(equipment?.loadout)equipment={...equipment,loadout:{...equipment.loadout,[slot]:remove?null:item.itemKey}};
   message(remove?'Yem çıkarıldı.':describeInventoryItem(item).name+(slot==='rod'?' kuşanıldı.':' seçildi.'));
   return true;
  }catch(e){message(e.message||'Ekipman seçilemedi.');return false;}
  finally{gearBusy=false;saving=false;if(dialog.open){renderTabs();renderItems();renderQuick();renderDetail();pagination();}renderWorld();refreshWorld(true);readEquipmentState();}
 }
 function dragData(e){try{return JSON.parse(e.dataTransfer.getData('text/plain'));}catch{return null;}}
 function dragStart(e,data){hideMenu();hideTip();if(saving||loading){e.preventDefault();return;}e.dataTransfer.setData('text/plain',JSON.stringify(data));e.dataTransfer.effectAllowed='move';}
 function dropTarget(b,fn){b.addEventListener('dragover',e=>{if(!saving&&!loading){e.preventDefault();e.dataTransfer.dropEffect='move';b.classList.add('ki-drop');}});b.addEventListener('dragleave',()=>b.classList.remove('ki-drop'));b.addEventListener('drop',e=>{e.preventDefault();b.classList.remove('ki-drop');if(!saving&&!loading)fn(dragData(e));});}
 function moveTo(src,to,item){if(category!==null||!src||src.position===to)return;const source=items.find(x=>x.id===src.id)||src.item;if(compatibleInventoryStacks(source,item)&&(src.mode==='merge'||src.mode==='drag')){saveStack({action:'merge',key:source.id,target:item.id,expectedQuantity:source.quantity,expectedTargetQuantity:item.quantity});return;}if(src.mode==='merge'){hint.textContent='Yalnızca aynı tür ve özellikteki yığınları birleştirebilirsin.';return;}saveLayout({action:'move',key:src.id,from:src.position,to,target:item?.id??null});}
 const livingBag=document.documentElement?.classList?.contains('living-city');
 function renderItems(){grid.replaceChildren();const visibleItems=searchQuery?items.filter(matchesSearch):items;if(livingBag)updatePageLabel(visibleItems.length);
 const slots=inventoryPageSlots(visibleItems,limit,category===null&&!searchQuery?offset:null);for(let i=0;i<slots.length;i++){const item=slots[i],position=offset+i,b=button('',()=>{if(saving||loading)return;if(moving&&category===null){if(moving.position===position){moving=null;renderItems();renderDetail();return;}moveTo(moving,position,item);}else if(item)choose(item);});b.className=item?'ki-item':'ki-empty';if(item){decorate(b,item);
 if(livingBag){
  const assigned=hotbar.find(v=>v.id===item.id);
  if(assigned&&Number.isInteger(assigned.index)){
   const key=String((assigned.index+1)%10);
   const badge=node('span','lw-shortcut',key);badge.setAttribute('aria-hidden','true');b.append(badge);
   b.setAttribute('aria-label',b.title+' · Hızlı erişim '+key);
  }
 }
 bindItemInfo(b,item);b.draggable=!saving&&!loading;b.addEventListener('dragstart',e=>dragStart(e,{kind:'item',id:item.id,position:item.position}));}else b.setAttribute('aria-label','Boş eşya yuvası '+(position+1));b.disabled=saving||loading||(!item&&!moving);if(category===null){if(moving&&(moving.mode!=='merge'||compatibleInventoryStacks(items.find(x=>x.id===moving.id),item)))b.className+=' ki-awaiting';// Empty targets must accept a drag even when not selected for click-to-move.
  if(!item)b.disabled=saving||loading;
  dropTarget(b,data=>{if(data?.kind==='item'&&items.some(x=>x.id===data.id&&x.position===data.position))moveTo({...data,mode:'drag'},position,item);});}
 grid.append(b);}}
 function renderQuick(){quick.replaceChildren();for(let i=0;i<10;i++){const item=hotbar.find(x=>Number(x.index)===i),b=button('',()=>{if(saving||loading)return;if(assigning&&selectedItem())saveSlot(i,selected);else if(item)choose(item);else{hint.textContent='Önce bir eşya seç ve Hızlı erişime ekle düğmesine bas.';}});b.className='ki-quick-slot';b.append(node('span','ki-key',String((i+1)%10)));if(item){decorate(b,item);bindItemInfo(b,item);b.draggable=!saving&&!loading;b.addEventListener('dragstart',e=>dragStart(e,{kind:'hotbar',id:item.id,index:i}));}else b.setAttribute('aria-label','Boş hızlı erişim yuvası '+(i+1));b.disabled=saving||loading;if(assigning)b.className+=' ki-awaiting';dropTarget(b,data=>{if(data?.kind==='item'&&items.some(x=>x.id===data.id))saveSlot(i,data.id);else if(data?.kind==='hotbar'&&data.index!==i&&hotbar.some(x=>x.id===data.id&&Number(x.index)===data.index))saveSlot(i,data.id,{fromIndex:data.index,expectedTarget:item?.id??null});});quick.append(b);}}
 function renderWorld(){
  worldSlots.replaceChildren();
  for(let i=0;i<10;i++){
   const item=hotbar.find(x=>Number(x.index)===i),b=button('',()=>selectWorld(i));b.className='ki-world-slot';b.append(node('span','ki-key',String((i+1)%10)));
   if(item){decorate(b,item);const slot=inventoryEquipmentSlot(item);if(slot&&equipment?.enabled&&equipment.loadout?.[slot]===item.itemKey){const mark=node('span','ki-world-equipped','✓');mark.title='Etkin ekipman';b.append(mark);}}
   else b.setAttribute('aria-label','Boş yuva '+((i+1)%10));
   b.setAttribute('aria-pressed',String(activeSlot===i));b.disabled=gearBusy;worldSlots.append(b);
  }
  const item=hotbar.find(x=>Number(x.index)===activeSlot),slot=inventoryEquipmentSlot(item),active=!!(slot&&equipment?.loadout?.[slot]===item.itemKey);
  worldName.textContent=worldMessage||(item?describeInventoryItem(item).name+((item.stackable||item.quantity>1)?' × '+tr(item.quantity):''):'Hızlı erişim');
  worldUse.hidden=!slot||equipment?.enabled!==true;
  worldUse.textContent=gearBusy?'İşleniyor…':active&&slot==='bait'?'Yemi çıkar · R':active&&slot==='rod'?'Kuşanılmış':slot==='rod'?'Kuşan · R':'Yemi seç · R';
  worldUse.disabled=gearBusy||saving||(active&&slot==='rod');
 }
 function selectWorld(i){
  if(dialog.open||document.querySelector('dialog[open]')||gearBusy||saving||!canOpen()||!Number.isInteger(i)||i<0||i>9)return false;
  activeSlot=i;worldMessage='';renderWorld();globalThis.CityFarm?.quick(hotbar.find(x=>Number(x.index)===i)?.itemKey);return true;
 }
 function useSelectedWorld(){
  if(dialog.open||document.querySelector('dialog[open]')||gearBusy||saving||!canOpen())return false;
  const item=hotbar.find(x=>Number(x.index)===activeSlot),slot=inventoryEquipmentSlot(item);
  if(!slot){if(item){worldMessage='Bu eşya için doğrudan kullanım yok.';renderWorld();return true;}return false;}
  if(equipment?.enabled!==true){worldMessage='Ekipman şu anda kullanılamıyor.';renderWorld();readEquipmentState();return true;}
  const active=equipment.loadout?.[slot]===item.itemKey;
  if(active&&slot==='rod'){worldMessage='Bu olta zaten kuşanılmış.';renderWorld();return true;}
  useEquipment(item,active&&slot==='bait');return true;
 }
 async function refreshWorld(keepMessage=false){
  if(dialog.open||saving)return false;if(hudBusy){hudQueued=true;return false;}hudBusy=true;const id=++hudSeq;
  try{const data=await request('/api/city/inventory?view=hotbar');if(id!==hudSeq||dialog.open||saving)return false;hotbar=Array.isArray(data.hotbar)?data.hotbar:[];if(!keepMessage)worldMessage='';renderWorld();return true;}
  catch{return false;}finally{hudBusy=false;if(hudQueued){hudQueued=false;if(!dialog.open&&!saving)refreshWorld(keepMessage);}}
 }
 
 function pagination(){prev.disabled=loading||saving||offset===0;next.disabled=loading||saving||offset+limit>=layoutSize;refresh.disabled=loading||saving;sortButton.disabled=loading||saving||category!==null||total===0;sortSelect.disabled=sortButton.disabled;updatePageLabel(searchQuery?items.filter(matchesSearch).length:items.length);}
 function updatePageLabel(count){page.textContent=livingBag&&searchQuery?tr(count)+' eşleşme · Sayfa '+(Math.floor(offset/limit)+1):'Sayfa '+(Math.floor(offset/limit)+1)+' / '+Math.max(1,Math.ceil(layoutSize/limit))+' · '+tr(total)+' dolu yuva';}
 async function saveSlot(index,key,extra={}){if(saving||loading)return;saving=true;assigning=false;moving=null;const current=seq;renderTabs();renderItems();renderQuick();renderDetail();pagination();hint.textContent='Hızlı erişim kaydediliyor…';try{await request('/api/city/inventory/hotbar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({index,key,...extra})});if(current!==seq||!dialog.open)return;globalThis.CityAudioEvent?.('inventory.move');tabCache.clear();hint.textContent='Hızlı erişim kaydedildi.';saving=false;await load(offset,true);}catch(e){globalThis.CityAudioEvent?.("ui.error",{cooldown:.8});if(current===seq&&dialog.open)hint.textContent=e.message||'Hızlı erişim kaydedilemedi.';}finally{saving=false;if(dialog.open){renderTabs();renderItems();renderQuick();renderDetail();pagination();}else refreshWorld();}}
 async function saveLayout(body){if(saving||loading||category!==null)return;saving=true;moving=null;assigning=false;const current=seq;renderTabs();renderItems();renderQuick();renderDetail();pagination();hint.textContent='Envanter düzeni kaydediliyor…';try{await request('/api/city/inventory/layout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(current!==seq||!dialog.open)return;tabCache.clear();saving=false;await load(body.action==='sort'?0:offset,true);globalThis.CityAudioEvent?.('inventory.move');hint.textContent='Envanter düzeni kaydedildi.';}catch(e){globalThis.CityAudioEvent?.("ui.error",{cooldown:.8});if(current===seq&&dialog.open)hint.textContent=e.message||'Düzen kaydedilemedi.';}finally{saving=false;if(dialog.open){renderTabs();renderItems();renderQuick();renderDetail();pagination();}}}
 async function saveStack(body){if(saving||loading||category!==null)return;saving=true;moving=null;splitting=null;assigning=false;const current=seq;renderTabs();renderItems();renderQuick();renderDetail();pagination();hint.textContent='Yığın düzenleniyor…';try{const result=await request('/api/city/inventory/stack',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});if(current!==seq||!dialog.open)return;tabCache.clear();saving=false;selected=result.key||selected;await load(Number.isInteger(result.position)?Math.floor(result.position/limit)*limit:offset,true);globalThis.CityAudioEvent?.('inventory.move');hint.textContent=body.action==='split'?'Yığın bölündü.':'Yığınlar birleştirildi.';}catch(e){globalThis.CityAudioEvent?.("ui.error",{cooldown:.8});if(current===seq&&dialog.open)hint.textContent=e.message||'Yığın işlemi yapılamadı.';}finally{saving=false;if(dialog.open){renderTabs();renderItems();renderQuick();renderDetail();pagination();}else refreshWorld();}}
 async function changePage(at){const carry=category===null&&moving&&moving.mode!=='merge'?moving:null;const loaded=await load(at,!!carry);if(loaded&&carry&&dialog.open&&category===null&&offset===at){moving=carry;hint.textContent='Hedef yuvayı seç veya önceki sayfaya dön.';renderItems();renderDetail();}}
 async function load(at=0,keep=false){if(saving)return;hideMenu();hideTip();const id=++seq,cacheKey=(category??'all')+':'+at,cached=!keep?tabCache.get(cacheKey):null;loading=true;offset=at;assigning=false;moving=null;splitting=null;main.classList.add('ki-loading');if(cached){items=cached.items;counts=cached.counts;hotbar=cached.hotbar;total=cached.total;layoutSize=cached.layoutSize;if(!selectedItem())selected=items[0]?.id??null;state.hidden=(searchQuery?items.filter(matchesSearch).length:items.length)>0;state.textContent=searchQuery?'Aramanla eşleşen eşya yok.':emptyStateText();}else if(!items.length){state.hidden=false;state.textContent='Envanter yükleniyor…';}renderTabs();renderItems();renderQuick();renderDetail();pagination();try{const params=new URLSearchParams({view:'slots',limit:String(limit),offset:String(offset)});if(category)params.set('category',category);const data=await request('/api/city/inventory?'+params);if(id!==seq||!dialog.open)return;items=Array.isArray(data.items)?data.items:[];counts=Array.isArray(data.categories)?data.categories:[];hotbar=Array.isArray(data.hotbar)?data.hotbar:[];renderWorld();total=Number(data.total)||0;layoutSize=Number(data.layoutSize??total)||0;if(offset>0&&offset>=layoutSize){loading=false;main.classList.remove('ki-loading');return load(Math.max(0,Math.floor((Math.max(1,layoutSize)-1)/limit)*limit),keep);}tabCache.set(cacheKey,{items,counts,hotbar,total,layoutSize});walletValue.textContent='KC '+tr(data.balance||0);if(!selectedItem())selected=items[0]?.id??null;state.hidden=(searchQuery?items.filter(matchesSearch).length:items.length)>0;state.textContent=searchQuery?'Aramanla eşleşen eşya yok.':emptyStateText();renderTabs();renderItems();renderDetail();return true;}catch(e){if(id!==seq||!dialog.open)return;if(!cached){total=0;layoutSize=0;walletValue.textContent='KC —';state.hidden=false;state.textContent=e.message||'Envanter yüklenemedi.';}return false;}finally{if(id===seq){loading=false;main.classList.remove('ki-loading');renderItems();renderQuick();renderDetail();pagination();}}}
 function open(){if(dialog.open||saving||!canOpen())return false;category=null;offset=0;counts=[];hudSeq++;selected=null;searchQuery='';searchInput.value='';tabCache.clear();walletValue.textContent='KC —';hint.textContent='Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.';equipment=null;dialog.showModal();onOpen();load(0);readEquipmentState();return true;}
 dialog.addEventListener('close',()=>{hideMenu();hideTip();gearSeq++;seq++;loading=false;assigning=false;moving=null;splitting=null;onClose();renderWorld();refreshWorld();});dialog.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target))hideMenu();});dialog.addEventListener('scroll',()=>{hideMenu();hideTip();},{capture:true});dialog.addEventListener('cancel',e=>{if(!menu.hidden){e.preventDefault();hideMenu();}});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 renderWorld();refreshWorld();readEquipmentState();
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;},refresh:()=>{if(dialog.open)return load(offset);readEquipmentState();return refreshWorld();},get isEquipmentBusy(){return gearBusy;},useSelectedWorld,dismissMenu:()=>{if(menu.hidden)return false;hideMenu();return true;},selectWorld};
}
