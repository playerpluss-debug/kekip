/* KEKIP Crown cursor — shared across all interactive pages. */
(()=>{'use strict';if(window.KEKIPCrownCursor)return;window.KEKIPCrownCursor=true;
 const arrow='M3 3L25 19L16 20L9 29Z',crown='M19 24L23 28L28 21L33 28L37 24L34 35L22 35Z';
 const cursor=(bright)=>{const stroke=bright?'#f6e2ff':'#c5a1ec',accent='#d27aff';const svg='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">'+(bright?'<path d="'+arrow+'" fill="none" stroke="#b13aff" stroke-width="6" opacity=".32" stroke-linejoin="round"/>':'')+'<path d="'+arrow+'" fill="#211330" stroke="#100b1b" stroke-width="4" stroke-linejoin="round"/><path d="'+arrow+'" fill="#211330" stroke="'+stroke+'" stroke-width="1.8" stroke-linejoin="round"/>'+(bright?'<path d="'+crown+'" fill="#3a1767" stroke="#b94dff" stroke-width="5" opacity=".45" stroke-linejoin="round"/><path d="'+crown+'" fill="#27133f" stroke="'+accent+'" stroke-width="1.8" stroke-linejoin="round"/>':'')+'</svg>';return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'") 3 3';};

 const normal=cursor(false),hover=cursor(true);
 const style=document.createElement('style');style.id='kp-crown-cursor';
 const interactive='a[href],button,summary,label,select,input[type=checkbox],input[type=radio],input[type=button],input[type=submit],input[type=reset],input[type=file],[role=button],[role=tab],[role=checkbox],[role=switch],[role=menuitem],[onclick],.battleship-feature,.football-feature,.arena-mode-card';
 const textFields='input:not([type=button]):not([type=submit]):not([type=reset]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=hidden]),textarea,[contenteditable=true]';
 style.textContent=`@media (any-hover:hover) and (any-pointer:fine){
 html body,html body *{cursor:${normal},auto!important}
 html body :is(${interactive}),html body :is(${interactive}) *{cursor:${hover},pointer!important}
 html body :is(${interactive})::before,html body :is(${interactive})::after,html body :is(${interactive}) *::before,html body :is(${interactive}) *::after{cursor:inherit!important}
 html body :is(${textFields}),html body [contenteditable=true] *{cursor:text!important}
 html body :is(:disabled,[aria-disabled=true]),html body :is(:disabled,[aria-disabled=true]) *{cursor:not-allowed!important}
 html body input[type=range]{cursor:ew-resize!important}
 html body .cell.target:not(:disabled),html body .pass-game svg,html body .pass-game svg *{cursor:crosshair!important}
 html body .duel-stick,html body .duel-stick *{cursor:grab!important}
 html body .duel-stick.active,html body .duel-stick.active *{cursor:grabbing!important}
 .kp-crown-click-ring{position:fixed;pointer-events:none;z-index:2147483646;width:26px;height:26px;border:2px solid #c568ff;border-radius:50%;box-shadow:0 0 9px #ba68ff;transform:translate(-50%,-50%) scale(.35);animation:kpCrownRing .32s ease-out forwards}
 @keyframes kpCrownRing{to{transform:translate(-50%,-50%) scale(1.5);opacity:0}}
 }`;
 document.head.append(style);
 document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||!e.isTrusted||matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.kpEffects==='off')return;const c=e.target instanceof Element?e.target.closest(interactive):null;if(!c||c.closest(':disabled,[aria-disabled=true],#arenaStage,#playArea,#setupArea,.game-studio,.duel-pad,.pass-game,dialog[open]'))return;const ring=document.createElement('span');ring.className='kp-crown-click-ring';ring.setAttribute('aria-hidden','true');ring.style.left=e.clientX+'px';ring.style.top=e.clientY+'px';document.body.append(ring);ring.addEventListener('animationend',()=>ring.remove(),{once:true});setTimeout(()=>ring.remove(),500);},{passive:true});
})();