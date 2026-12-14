/* Shared KEKIP trade UI design tokens and layout. Only explicitly mounted dialogs are affected. */
const css=`
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade{
 --kt-bg:#21192e;--kt-surface:#30243e;--kt-edge:#6a527e;--kt-text:#fcf1ff;--kt-muted:#c8b7d5;--kt-gold:#efd09b;--kt-accent:#9b75c7;
 box-sizing:border-box;width:min(880px,calc(100vw - 24px));max-width:100%;max-height:calc(100dvh - 24px);margin:auto;padding:20px;border:1px solid var(--kt-edge);border-radius:22px;background:linear-gradient(145deg,#38294b,var(--kt-bg) 64%);color:var(--kt-text);font:14px/1.45 system-ui;box-shadow:0 22px 70px #100919a6;color-scheme:dark;overflow:auto;overscroll-behavior:contain;scrollbar-color:#795d93 transparent;
}
.kt-trade *{box-sizing:border-box;min-width:0}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade::backdrop{background:#170f25b8;backdrop-filter:blur(3px)}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;border-bottom:1px solid #b99acf35;padding-bottom:14px}
.kt-trade .kt-title{display:grid;gap:3px}.kt-trade .kt-kicker{font-size:10px;font-weight:750;letter-spacing:.13em;color:#d4b8ee;text-transform:uppercase}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade h2{margin:0;font-size:clamp(20px,3vw,27px);line-height:1.2;letter-spacing:-.035em}
.kt-trade .kt-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-wallet{padding:7px 10px;background:#261b35;border:1px solid #b99acf44;border-radius:10px;color:var(--kt-gold);font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade button{font:650 13px/1.3 system-ui;border:1px solid var(--kt-edge);border-radius:10px;background:#49365b;color:var(--kt-text);min-height:42px;padding:9px 12px;cursor:pointer;transition:background .15s,border-color .15s;touch-action:manipulation}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade button:disabled{opacity:.48;cursor:default}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade button:focus-visible,:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade select:focus-visible{outline:2px solid var(--kt-gold);outline-offset:2px}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade button[aria-pressed=true]{background:#63477b;border-color:var(--kt-gold)}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-close{background:#2b2039;border-color:#775c8d;min-width:42px;padding:8px;color:#f7e6ff;font-size:19px}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-book-toggle{background:#39284c;color:#e9d4fd}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-grid{grid-template-columns:minmax(0,1fr) minmax(240px,.9fr);gap:12px;margin:10px 0 0;align-items:start}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list{display:grid;gap:7px;max-height:min(52dvh,480px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;align-content:start;padding:1px 3px 2px 1px}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list button{display:flex;align-items:center;text-align:left;gap:9px;background:#352642;border-color:#725987;min-height:58px;min-width:0}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list button[aria-pressed=true]{background:#563e70;border-color:#d7b681;box-shadow:inset 3px 0 #e5c58f}
.kt-trade .kt-list button strong,.kt-trade .kt-list button span{overflow-wrap:anywhere}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-panel{display:grid;align-content:start;gap:9px;padding:14px;border:1px solid var(--kt-edge);border-radius:15px;background:linear-gradient(160deg,#392a48,#281e35)}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade :is(.bu-confirm,.gr-buy,.cf-sell,.hk-buy,.rb-action,.kt-primary){background:linear-gradient(100deg,#e7c48f,#f1d4a6);border:1px solid #efce96;color:#382640;font-weight:800;min-height:44px;width:100%;text-align:center}
.kt-trade .kt-section-label{font-size:11px;color:var(--kt-muted);font-weight:750;letter-spacing:.04em}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-status{min-height:21px;font-size:12px;color:#e6c9a3;margin:10px 0 0;overflow-wrap:anywhere}
.kt-trade .kt-status[data-state=error]{color:#ffb4b0}.kt-trade .kt-status[data-state=success]{color:#c7e6bb}
.kt-trade .kt-empty{padding:20px 12px;border:1px dashed #8f71a4;border-radius:12px;color:var(--kt-muted);text-align:center}
.kt-trade .kt-good{color:#c4e3b7}.kt-trade .kt-missing{color:#ffb4a8}
.kt-trade .kt-total{color:var(--kt-gold);font-variant-numeric:tabular-nums}
.kt-trade .kt-cancel-confirm{width:100%;background:transparent!important}
.kt-trade .kt-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-top:11px;padding:4px;background:#201728;border:1px solid #72598766;border-radius:12px}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-tabs button{flex:1;min-width:110px;min-height:38px;border-color:transparent;background:transparent}
:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-tabs button[aria-pressed=true]{background:#61467b;border-color:#b88cd2}
.kt-trade .rb-root{margin-top:10px}.kt-trade .rb-detail{background:#30243e}.kt-trade .rb-list button{min-height:55px}.kt-trade .rb-stat{border:1px solid #a789c327}.kt-trade .rb-stat[data-primary=true]{border-color:#c9a671;background:#44304d}.kt-trade .rb-stat[data-primary=true] strong{font-size:17px}
@media(max-width:620px){
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade{width:calc(100vw - 12px);max-height:calc(100dvh - 12px);padding:12px;border-radius:16px}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-head{gap:8px;padding-bottom:9px}
 .kt-trade .kt-actions{gap:4px}.kt-trade .kt-wallet{font-size:13px}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-grid{grid-template-columns:1fr;gap:8px;margin-top:8px}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list{max-height:29dvh;gap:5px}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-panel{padding:10px;gap:6px}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list button{min-height:48px;padding:6px 8px}
 .kt-trade .kt-kicker{font-size:9px;letter-spacing:.08em}.kt-trade .kt-status{margin-top:6px}
 .kt-trade .rb-layout{grid-template-columns:1fr}.kt-trade .rb-list{max-height:26dvh;overflow:auto}
}
/* On small screens use a single scroll surface rather than nested scrolling lists. */
@media(max-width:620px){
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade{width:calc(100vw - max(12px,env(safe-area-inset-left) + env(safe-area-inset-right)));max-height:calc(100dvh - max(12px,env(safe-area-inset-top) + env(safe-area-inset-bottom)));padding:12px;touch-action:pan-y}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-head{position:sticky;top:-12px;z-index:3;background:#30233f;padding-top:8px;margin-top:-8px}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list{grid-template-columns:repeat(2,minmax(0,1fr));max-height:none;overflow:visible;gap:6px;padding:0}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-list button{min-height:56px;padding:6px;gap:5px;flex-wrap:wrap;align-content:center}
 .kt-trade .bu-img{width:42px!important;height:34px!important}.kt-trade .bu-info{flex:1 1 65px!important}.kt-trade .bu-row>strong{margin-left:auto;font-size:11px}
 .kt-trade .cf-list img,.kt-trade .hk-list img,.kt-trade .gr-icon{width:36px!important;height:36px!important}
 .kt-trade .kt-list button strong,.kt-trade .kt-list button span{font-size:12px}
 .kt-trade .kt-panel select,.kt-trade .rb-root select{font-size:16px;min-height:44px;max-width:100%}
 :is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade .kt-tabs button{min-height:44px;min-width:0}
 .kt-trade .rb-list{max-height:none;overflow:visible}.kt-trade .rb-list button{min-height:48px}
 .kt-trade .rb-line{flex-wrap:wrap}.kt-trade .rb-line button{min-height:44px}
 .kt-trade .kt-actions{flex-wrap:nowrap}.kt-trade .kt-close{min-width:44px;min-height:44px}
 .kt-trade .kt-mobile-detail{display:none}
 .kt-trade[data-mobile-view=list] .kt-panel,.kt-trade[data-mobile-view=list] .kt-grid>.kt-mobile-back{display:none!important}
 .kt-trade[data-mobile-view=detail] .kt-list{display:none!important}
 .kt-trade[data-mobile-view=detail] .kt-grid>.kt-mobile-back{display:block}
 .kt-trade .kt-mobile-back{width:100%;text-align:left}
 .kt-trade[data-mobile-view=detail] .bu-foot{display:none}
}
@media(min-width:621px){.kt-trade .kt-mobile-back{display:none!important}}
@media(max-width:360px){.kt-trade .kt-wallet{font-size:11px;padding:5px}.kt-trade .kt-kicker{font-size:8px}.kt-trade .rb-stats{grid-template-columns:1fr}.kt-trade .rb-list button{font-size:11px}}
@media(max-height:460px) and (orientation:landscape){:is(#cityButcherDialog,#cityGroceryDialog,#cityCafeDialog,#homeKitchenDialog).kt-trade{max-height:calc(100dvh - 8px);padding:10px}.kt-trade .kt-head{padding-bottom:6px}.kt-trade .kt-list{max-height:none;overflow:visible}.kt-trade .kt-grid{align-items:start}}
@media(prefers-reduced-motion:reduce){.kt-trade button{transition:none!important}}
`;
export function mountTradeChrome(d,{head,title,wallet,close,grid,list,panel,state,kicker,bookToggle,mainLabel,onMain,onBook}){
 if(!document.getElementById('kekipTradeChromeStyle')){const style=document.createElement('style');style.id='kekipTradeChromeStyle';style.textContent=css;document.head.append(style)}
 d.classList.add('kt-trade');head.classList.add('kt-head');title.classList.add('kt-title');grid.classList.add('kt-grid');list.classList.add('kt-list');panel.classList.add('kt-panel');state.classList.add('kt-status');
 const eyebrow=document.createElement('span');eyebrow.className='kt-kicker';eyebrow.textContent=kicker;const heading=title.querySelector('h2');if(heading){title.replaceChildren(eyebrow,heading)}else title.prepend(eyebrow);
 const actions=document.createElement('div');actions.className='kt-actions';if(wallet){wallet.classList.add('kt-wallet');wallet.setAttribute('aria-label','KC bakiyesi');actions.append(wallet)}
 close.classList.add('kt-close');close.textContent='×';close.setAttribute('aria-label','Kapat');close.title='Kapat';actions.append(close);head.replaceChildren(title,actions);
 let mainTab=null;
 if(bookToggle){const tabs=document.createElement('nav');tabs.className='kt-tabs';tabs.setAttribute('aria-label','İşlem bölümleri');mainTab=document.createElement('button');mainTab.type='button';mainTab.textContent=mainLabel;mainTab.onclick=onMain;bookToggle.textContent='Tarif Kitabı';bookToggle.onclick=onBook;bookToggle.classList.add('kt-book-toggle');tabs.append(mainTab,bookToggle);head.after(tabs);}
 const back=document.createElement('button');back.type='button';back.className='kt-mobile-back';back.textContent='‹ Listeye dön';grid.prepend(back);
 let locked=false,showingBook=false;
 function setMobileView(view){d.dataset.mobileView=view;back.disabled=locked;if(d.open&&globalThis.matchMedia?.('(max-width:620px)')?.matches)d.scrollTop=0;}
 back.onclick=()=>{if(!locked)setMobileView('list')};
 list.addEventListener('click',event=>{const button=event.target?.closest?.('button[aria-pressed]');if(button&&!button.disabled&&!locked)setMobileView('detail')});
 d.addEventListener('close',()=>{setMobileView('list')});
 setMobileView('list');
 return {setBook(show){showingBook=show;if(!mainTab)return;mainTab.setAttribute('aria-pressed',String(!show));bookToggle.setAttribute('aria-pressed',String(show));if(show)setMobileView('list');},setBusy(busy){locked=!!busy;back.disabled=locked;if(mainTab)mainTab.disabled=busy;if(bookToggle)bookToggle.disabled=busy;},showDetail(){if(!showingBook)setMobileView('detail')},reset(){setMobileView('list')}};
}
export function markTradeStatus(node,message,type='info'){node.textContent=message;node.dataset.state=type;}
