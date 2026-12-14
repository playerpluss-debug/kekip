/* One terminal UI, shared by the standalone room and live City. */
import {games,gameSceneHref} from './game-center-games.mjs?v=5-kekipoly';
const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;};
const shapes={
 all:'<rect x="3" y="3" width="5" height="5" rx="1"/><rect x="10" y="3" width="5" height="5" rx="1"/><rect x="17" y="3" width="4" height="5" rx="1"/><rect x="3" y="10" width="5" height="5" rx="1"/><rect x="10" y="10" width="5" height="5" rx="1"/><rect x="17" y="10" width="4" height="5" rx="1"/><rect x="3" y="17" width="5" height="4" rx="1"/><rect x="10" y="17" width="5" height="4" rx="1"/><rect x="17" y="17" width="4" height="4" rx="1"/>',
 strategy:'<path d="M7 20h13M8 16h11l-1-5-4-6-2-2-5 6 2 2 3-1-5 7Z"/><circle cx="13" cy="7" r=".7" fill="currentColor"/>',
 sport:'<circle cx="12" cy="12" r="9"/><path d="m12 8 4 3-2 5h-4l-2-5Zm0 0V3m4 8 5-2m-7 7 3 4m-7-4-3 4m1-9-5-2"/>',
 party:'<path d="m4 20 4-13 9 9L4 20Zm4-13 9 9M13 4v3m5-5-1 4m4 2-3 3m4 3h-3M6 13l4 4"/>',
 competition:'<path d="M7 3h10v8a5 5 0 0 1-10 0V3ZM7 5H3v3a4 4 0 0 0 4 4m10-7h4v3a4 4 0 0 1-4 4m-5 4v5m-5 0h10"/>',
 ship:'<path d="M2 14h20l-4 6H6L2 14Zm5 0V9h10v5M10 9V5h4v4M12 5V2M3 22q3-2 6 0 3-2 6 0 3-2 6 0"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v5m-2-12h4m-2 0v3m6 1 2-2"/>',
 swords:'<path d="m3 3 5 1 12 12-4 4L4 8 3 3Zm18 0-5 1-4 4m-3 5-5 5m-2-2 6 6m8-6 6 6"/>',
 mic:'<rect x="9" y="2" width="7" height="13" rx="3.5" transform="rotate(38 12.5 8.5)"/><path d="m9 12-6 8 2 2 7-8"/>',
 gavel:'<path d="m6 4 4-3 7 8-4 3-7-8Zm6 10 8 8m-9-10 3 3M3 22h10"/>',
 friends:'<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M6 22v-3a6 6 0 0 1 12 0v3M1 20v-3a4 4 0 0 1 5-4m17 7v-3a4 4 0 0 0-5-4"/>',
 mask:'<path d="M3 9c3-3 6-1 9 1 3-2 6-4 9-1 2 5-1 9-5 8l-4-3-4 3c-4 1-7-3-5-8Z"/><path d="m6 12 3 1m9-1-3 1"/>'
};const categoryIcon={'Tümü':'all','Strateji':'strategy','Spor':'sport','Parti':'party','Rekabet':'competition'};
const gameIcon={'battleship':'ship','football':'sport','late-answer':'timer','arena':'swords','mikrofon-sende':'mic','mahkeme':'gavel','acik-artirma':'gavel','ayni-kafadayiz':'friends','gizli-gorev':'mask'};
function icon(kind,className){const el=make('span',className);el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+(shapes[kind]||shapes.party)+'</svg>';return el;}
export function createGameCenterPanel({dialog=document.createElement('dialog'),onClose=()=>{}}={}){
 dialog.id='game-terminal';dialog.classList.add('gc-panel');dialog.setAttribute('aria-labelledby','game-title');
 const shell=make('div','gc-shell'),head=make('div','gc-head'),identity=make('div','gc-identity'),symbol=make('span','gc-symbol');
 symbol.setAttribute('aria-hidden','true');symbol.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.8 7h8.4a4 4 0 0 1 3.8 3l1.5 5.8a2.3 2.3 0 0 1-3.8 2.3L14.8 15H9.2l-2.9 3.1a2.3 2.3 0 0 1-3.8-2.3L4 10a4 4 0 0 1 3.8-3Z"/><path d="M8 9.5v4M6 11.5h4M15.8 10.5h.01M18 12.5h.01"/></svg>';
 const heading=make('div','gc-heading'),eyebrow=make('div','gc-eyebrow','KEKIP CITY'),title=make('h2',null,'Oyun Merkezi');title.id='game-title';heading.append(eyebrow,title);const crown=make('span','gc-crown');crown.setAttribute('aria-hidden','true');crown.innerHTML='<svg viewBox="0 0 60 42" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10 18 21 30 4 42 21 56 10 49 35H11Z"/></svg>';identity.append(crown,heading,symbol);
 const close=make('button','gc-close','×');close.type='button';close.id='game-close';close.setAttribute('aria-label','Kapat');head.append(identity,close);
 const grid=make('div','gc-grid');grid.id='game-list';grid.setAttribute('aria-label',games.length+' oyun');
 for(const game of games){
  const href=gameSceneHref(game),embedded=game.id==='arena'&&!!href,a=make(embedded?'button':href?'a':'article','gc-card');if(embedded){a.type='button';a.classList.add('gc-embedded-game');a.onclick=()=>openArena();}else if(href)a.href=href;else{a.setAttribute('aria-disabled','true');a.classList.add('gc-unavailable');}a.dataset.gameId=game.id;if(game.id==='kekipoly')a.classList.add('gc-kekipoly');
  const art=make('div','gc-cover');if(game.cover){const img=make('img');img.src=game.cover;img.alt='';img.loading='eager';img.decoding='async';img.addEventListener('error',()=>{img.hidden=true;art.classList.add('gc-cover-missing');},{once:true});art.append(img);}else{art.classList.add('gc-cover-text');art.append(icon('strategy','gc-kekipoly-symbol'),make('span','gc-kekipoly-name',game.title),make('small',null,'Şehirler · Zar · 8 mini oyun'));}art.append(make('span',href?'gc-live':'gc-soon',href?'Oyna':'Yakında'));const info=make('div','gc-card-info'),label=make('div','gc-card-label');label.append(make('strong',null,game.title));const arrow=make('span','gc-play',href?'›':'');arrow.setAttribute('aria-hidden','true');info.append(icon(gameIcon[game.id]||categoryIcon[game.category],'gc-card-icon'),label,arrow);a.append(art,info);grid.append(a);
 }
 const foot=make('div','gc-foot');foot.append(make('span',null,'Kekipoly test için açık. Diğer oyunlar arşivlendi.'),make('span','gc-key','ESC · Kapat'));
 shell.append(head,grid,foot);const stage=make('img','gc-stage-art');stage.alt='';stage.setAttribute('aria-hidden','true');stage.decoding='async';stage.addEventListener('load',()=>dialog.classList.add('gc-has-stage'),{once:true});stage.addEventListener('error',()=>dialog.classList.remove('gc-has-stage'),{once:true});stage.src=new URL('./game-center-stage.webp?v=1',import.meta.url).href;dialog.replaceChildren(stage,shell);if(!dialog.isConnected)document.body.append(dialog);
 let arena=null,arenaLoading=false;
 function showCatalog(){dialog.classList.remove('gc-arena-open');title.textContent='Oyun Merkezi';dialog.querySelector('[data-game-id="arena"]')?.focus({preventScroll:true});}
 async function openArena(code=''){if(arenaLoading||arena?.active||!dialog.open)return;arenaLoading=true;const card=dialog.querySelector('[data-game-id="arena"]');if(card){card.disabled=true;card.setAttribute('aria-busy','true');}try{const mod=await import('./game-center-arena.mjs?v=3-center');await mod.loadArenaAssets();if(!dialog.open)return;arena??=mod.createEmbeddedArena({dialog,onBack:showCatalog});dialog.classList.add('gc-arena-open');title.textContent='KEKIP Arena';arena.open(code);}catch(error){console.warn('Arena lobby',error);foot.firstElementChild.textContent='Arena yüklenemedi. Tekrar dene.';if(card)card.title=error.message;alert('Arena lobisi yüklenemedi. Tekrar dene.');}finally{arenaLoading=false;if(card){card.disabled=false;card.removeAttribute('aria-busy');}}}
 function dismiss(){if(arena?.active){void arena.back();return;}if(!arenaLoading)dialog.close();}
 close.onclick=dismiss;dialog.addEventListener('cancel',e=>{if(arena?.active||arenaLoading){e.preventDefault();dismiss();}});dialog.addEventListener('close',()=>{arena?.close();dialog.classList.remove('gc-arena-open');title.textContent='Oyun Merkezi';onClose();});
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismiss();}});
 return {dialog,get isOpen(){return dialog.open;},open({arenaRoom=''}={}){if(dialog.open||document.querySelector('dialog[open]'))return false;grid.scrollTop=0;dialog.showModal();if(arenaRoom)void openArena(arenaRoom);return true;},close(){if(dialog.open)dismiss();}};
}
