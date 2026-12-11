// Shared inventory: cozy illustrated slot grid with account-persistent quick access.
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
.ki-fish-image img{transform:scale(1.38)}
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
`;
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const button=(label,fn)=>{const b=node('button','',label);b.type='button';b.onclick=fn;return b;};
const categoryIcons={fish:'🐟',equipment:'🎣',consumable:'🧪',material:'🪵',collectible:'✦',quest:'📜',reward:'🎁'};
export function inventoryPageSlots(items,limit=30){return Array.from({length:limit},(_,i)=>items[i]??null);}
export function createCityInventoryUI({getPortrait=()=>null,canOpen=()=>true,onOpen=()=>{},onClose=()=>{},request=async(url,options={})=>{const r=await fetch(url,{credentials:'same-origin',cache:'no-store',...options});const data=await r.json();if(!r.ok)throw Error(data.error||'Envanter yüklenemedi.');return data;}}={}){
 const style=node('style');style.textContent=css;document.head.append(style);
 const dialog=node('dialog');dialog.id='cityInventoryDialog';dialog.setAttribute('aria-label','Şehir envanteri');
 const wrap=node('div','ki-wrap'),head=node('div','ki-head'),brand=node('div','ki-brand'),crest=node('div','ki-crest','KEKIP');crest.append(node('small','','City'));brand.append(crest,node('h2','ki-title','❧ Envanter ❧'));const close=button('×',()=>dialog.close());close.className='ki-close';close.setAttribute('aria-label','Kapat');head.append(brand,close);
 const layout=node('div','ki-body'),bagShell=node('aside','ki-wood ki-bag-shell'),bag=node('div','ki-paper ki-bag'),bagArt=node('img','ki-bag-art');bagArt.src='./city-art/inventory-backpack.svg';bagArt.alt='Mor KEKIP sırt çantası';
 const countBox=node('div','ki-paper ki-count'),used=node('strong','','—');countBox.append(node('span','','Dolu yuva'),used);const bagScene=node('div','ki-bag-scene');bagScene.setAttribute('aria-hidden','true');bag.append(bagArt,node('h3','ki-ribbon','Sırt Çantası'),countBox,bagScene);bagShell.append(bag);
 const center=node('section','ki-center'),tabs=node('div','ki-tabs'),mainShell=node('div','ki-wood'),main=node('div','ki-paper ki-main'),grid=node('div','ki-grid'),state=node('div','ki-state'),foot=node('div','ki-footer'),page=node('span','ki-muted'),nav=node('div'),prev=button('‹',()=>load(Math.max(0,offset-limit))),next=button('›',()=>load(offset+limit)),refresh=button('Yenile',()=>load(offset));prev.setAttribute('aria-label','Önceki sayfa');next.setAttribute('aria-label','Sonraki sayfa');nav.append(prev,next,refresh);foot.append(page,nav);main.append(grid,state,foot);mainShell.append(main);center.append(mainShell);
 const detailShell=node('aside','ki-wood'),detail=node('div','ki-paper ki-detail');detailShell.append(detail);layout.append(bagShell,center,detailShell);
 const bottom=node('div','ki-wood ki-bottom'),quickWrap=node('div','ki-quick-wrap'),quick=node('div','ki-quick'),wallet=node('div','ki-wallet','KC —'),hint=node('div','ki-hint','Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.');quickWrap.append(node('span','ki-quick-label','Hızlı Erişim'),quick);bottom.append(quickWrap,wallet);wrap.append(head,tabs,layout,bottom,hint);dialog.append(wrap);document.body.append(dialog);
 const openButton=button('🎒 Envanter',open);openButton.id='cityInventoryOpen';openButton.setAttribute('aria-haspopup','dialog');document.body.append(openButton);
 let category=null,offset=0,limit=30,total=0,seq=0,selected=null,items=[],counts=[],hotbar=[],loading=false,saving=false,assigning=false,activeSlot=0,hudSeq=0,hudBusy=false;
 const worldBar=node('div','ki-world-bar');worldBar.id='cityQuickbar';worldBar.setAttribute('role','group');worldBar.setAttribute('aria-label','Şehir hızlı erişim');const worldName=node('div','ki-world-name','Hızlı erişim'),worldSlots=node('div','ki-world-slots');worldBar.append(worldName,worldSlots);document.body.append(worldBar);
 const selectedItem=()=>items.find(x=>x.id===selected)||hotbar.find(x=>x.id===selected);
 function image(d){const v=node('div','ki-image'+(d.fishId?' ki-fish-image':''));let src;try{src=d.fishId?getPortrait(d.fishId):fishingGearIcon(d.itemKey);}catch{}if(src){const img=node('img');img.src=src;img.alt='';img.draggable=false;v.append(img);img.onerror=()=>v.replaceChildren(node('span','',d.icon));}else v.textContent=d.icon;return v;}
 function decorate(b,item){const d=describeInventoryItem(item);b.append(image(d));if(item.stackable||Number(item.quantity)>1)b.append(node('span','ki-qty',tr(item.quantity)));if(item.metadata?.rarity){const dot=node('span','ki-rarity');dot.style.setProperty('--item-color',d.color);b.append(dot);}b.title=d.name+(item.stackable?' × '+tr(item.quantity):'');b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(selected===item.id));}
 function choose(item){selected=item.id;assigning=false;hint.textContent='Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.';renderItems();renderQuick();renderDetail();}
 function renderTabs(){tabs.replaceChildren();const labels=new Map(Object.entries(INVENTORY_CATEGORIES));for(const c of counts)labels.set(c.category,c.label||labels.get(c.category)||c.category);const add=(id,label,n)=>{const b=button('',()=>{if(category===id||saving)return;category=id;selected=null;assigning=false;load(0);});b.append(node('span','ki-tab-icon',categoryIcons[id]||'▦'),node('span','ki-tab-text',label),node('span','ki-tab-count',tr(n)));b.disabled=saving;b.setAttribute('aria-pressed',String(category===id));tabs.append(b);};add(null,'Tümü',counts.reduce((a,b)=>a+Number(b.slots||0),0));for(const [id,label] of labels)add(id,label,counts.find(c=>c.category===id)?.slots||0);}
 function renderDetail(){detail.replaceChildren();const item=selectedItem();if(!item){detail.append(node('div','ki-preview','✿'),node('h3','','Eşya bilgisi'),node('div','ki-state','Ayrıntılarını görmek için bir eşya seç.'));return;}const d=describeInventoryItem(item),preview=node('div','ki-preview');preview.append(image(d));detail.append(preview,node('h3','',d.name),node('div','ki-flourish','─ ❧ ─'));if(d.description)detail.append(node('p','ki-desc',d.description));for(const [label,val] of d.details){const row=node('div','ki-row');row.append(node('span','',label),node('strong','',val));detail.append(row);}const actions=node('div','ki-actions'),assign=button(assigning?'Yuva seçimini iptal et':'Hızlı erişime ekle',()=>{assigning=!assigning;hint.textContent=assigning?'Aşağıdaki 10 yuvadan birine tıkla.':'Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.';renderDetail();});assign.className='ki-primary';assign.disabled=saving||loading;actions.append(assign);const existing=hotbar.find(x=>x.id===item.id);if(existing){const remove=button('Hızlı erişimden kaldır',()=>saveSlot(existing.index,null));remove.disabled=saving||loading;actions.append(remove);}detail.append(actions);}
 function renderItems(){grid.replaceChildren();for(const item of inventoryPageSlots(items,limit)){if(!item){const blank=node('div','ki-empty');blank.setAttribute('aria-hidden','true');grid.append(blank);continue;}const b=button('',()=>choose(item));b.className='ki-item';decorate(b,item);b.draggable=!saving;b.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',item.id);e.dataTransfer.effectAllowed='move';});grid.append(b);}}
 function renderQuick(){quick.replaceChildren();for(let i=0;i<10;i++){const item=hotbar.find(x=>Number(x.index)===i),b=button('',()=>{if(saving||loading)return;if(assigning&&selectedItem())saveSlot(i,selected);else if(item)choose(item);else{hint.textContent='Önce bir eşya seç ve Hızlı erişime ekle düğmesine bas.';}});b.className='ki-quick-slot';b.append(node('span','ki-key',String((i+1)%10)));if(item)decorate(b,item);else b.setAttribute('aria-label','Boş hızlı erişim yuvası '+(i+1));b.disabled=saving||loading;b.addEventListener('dragover',e=>{if(!saving&&!loading){e.preventDefault();e.dataTransfer.dropEffect='move';}});b.addEventListener('drop',e=>{e.preventDefault();const id=e.dataTransfer.getData('text/plain');if(!saving&&!loading&&items.some(x=>x.id===id))saveSlot(i,id);});quick.append(b);}}
 function renderWorld(){
  worldSlots.replaceChildren();
  for(let i=0;i<10;i++){const item=hotbar.find(x=>Number(x.index)===i),b=button('',()=>selectWorld(i));b.className='ki-world-slot';b.append(node('span','ki-key',String((i+1)%10)));if(item)decorate(b,item);else b.setAttribute('aria-label','Boş yuva '+((i+1)%10));b.setAttribute('aria-pressed',String(activeSlot===i));worldSlots.append(b);}
  const item=hotbar.find(x=>Number(x.index)===activeSlot);worldName.textContent=item?describeInventoryItem(item).name:'Hızlı erişim';
 }
 function selectWorld(i){
  if(dialog.open||document.querySelector('dialog[open]')||!canOpen()||!Number.isInteger(i)||i<0||i>9)return false;
  activeSlot=i;renderWorld();return true;
 }
 async function refreshWorld(){
  if(dialog.open||saving||hudBusy)return false;hudBusy=true;const id=++hudSeq;
  try{const data=await request('/api/city/inventory?view=slots&limit=1&offset=0');if(id!==hudSeq||dialog.open||saving)return false;hotbar=Array.isArray(data.hotbar)?data.hotbar:[];renderWorld();return true;}
  catch{return false;}finally{hudBusy=false;}
 }
 function pagination(){prev.disabled=loading||saving||offset===0;next.disabled=loading||saving||offset+limit>=total;refresh.disabled=loading||saving;page.textContent='Sayfa '+(Math.floor(offset/limit)+1)+' / '+Math.max(1,Math.ceil(total/limit))+' · '+tr(total)+' yuva';}
 async function saveSlot(index,key){if(saving||loading)return;saving=true;assigning=false;const current=seq;renderTabs();renderQuick();renderDetail();pagination();hint.textContent='Hızlı erişim kaydediliyor…';try{await request('/api/city/inventory/hotbar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({index,key})});if(current!==seq||!dialog.open)return;hint.textContent='Hızlı erişim kaydedildi.';saving=false;await load(offset,true);}catch(e){if(current===seq&&dialog.open)hint.textContent=e.message||'Hızlı erişim kaydedilemedi.';}finally{saving=false;if(dialog.open){renderTabs();renderQuick();renderDetail();pagination();}else refreshWorld();}}
 async function load(at=0,keep=false){if(saving)return;const id=++seq;loading=true;offset=at;items=[];if(!keep)selected=null;assigning=false;renderTabs();renderItems();renderQuick();renderDetail();state.hidden=false;state.textContent='Envanter yükleniyor…';pagination();try{const params=new URLSearchParams({view:'slots',limit:String(limit),offset:String(offset)});if(category)params.set('category',category);const data=await request('/api/city/inventory?'+params);if(id!==seq||!dialog.open)return;items=Array.isArray(data.items)?data.items:[];counts=Array.isArray(data.categories)?data.categories:[];hotbar=Array.isArray(data.hotbar)?data.hotbar:[];renderWorld();total=Number(data.total)||0;used.textContent=tr(data.usedSlots||0);wallet.textContent='🪙 KC '+tr(data.balance||0);if(!selectedItem())selected=items[0]?.id??null;state.hidden=items.length>0;state.textContent='Bu kategoride henüz eşya yok.';renderTabs();renderItems();renderDetail();}catch(e){if(id!==seq||!dialog.open)return;total=0;hotbar=[];used.textContent='—';wallet.textContent='KC —';state.hidden=false;state.textContent=e.message||'Envanter yüklenemedi.';}finally{if(id===seq){loading=false;renderQuick();renderDetail();pagination();}}}
 function open(){if(dialog.open||saving||!canOpen())return false;category=null;offset=0;counts=[];hudSeq++;selected=null;used.textContent='—';wallet.textContent='KC —';hint.textContent='Eşyayı seç, ardından hızlı erişim yuvasına yerleştir.';dialog.showModal();onOpen();load(0);return true;}
 dialog.addEventListener('close',()=>{seq++;loading=false;assigning=false;onClose();renderWorld();refreshWorld();});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 renderWorld();refreshWorld();
 return {open,close:()=>dialog.close(),get isOpen(){return dialog.open;},refresh:()=>dialog.open?load(offset):refreshWorld(),selectWorld};
}
