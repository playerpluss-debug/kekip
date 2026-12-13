/* One terminal UI, shared by the standalone room and live City. */
import {games,gameSceneHref} from './game-center-games.mjs?v=3';
const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;};
export function createGameCenterPanel({dialog=document.createElement('dialog'),onClose=()=>{}}={}){
 dialog.id='game-terminal';dialog.classList.add('gc-panel');dialog.setAttribute('aria-labelledby','game-title');
 const shell=make('div','gc-shell'),head=make('div','gc-head'),identity=make('div','gc-identity'),symbol=make('span','gc-symbol');
 symbol.setAttribute('aria-hidden','true');symbol.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7.8 7h8.4a4 4 0 0 1 3.8 3l1.5 5.8a2.3 2.3 0 0 1-3.8 2.3L14.8 15H9.2l-2.9 3.1a2.3 2.3 0 0 1-3.8-2.3L4 10a4 4 0 0 1 3.8-3Z"/><path d="M8 9.5v4M6 11.5h4M15.8 10.5h.01M18 12.5h.01"/></svg>';
 const heading=make('div','gc-heading'),eyebrow=make('div','gc-eyebrow','KEKIP CITY'),title=make('h2',null,'Oyun Merkezi');title.id='game-title';heading.append(eyebrow,title);identity.append(symbol,heading);
 const close=make('button','gc-close','×');close.type='button';close.id='game-close';close.setAttribute('aria-label','Kapat');head.append(identity,close);
 const toolbar=make('div','gc-toolbar'),filters=make('div','gc-filters');filters.setAttribute('aria-label','Oyun kategorileri');const count=make('span','gc-count');count.setAttribute('aria-live','polite');toolbar.append(filters,count);
 const grid=make('div','gc-grid');grid.id='game-list';const cards=new Map(),buttons=new Map();
 for(const game of games){
  const href=gameSceneHref(game),a=make(href?'a':'article','gc-card');if(href)a.href=href;else{a.setAttribute('aria-disabled','true');a.classList.add('gc-unavailable');}a.dataset.gameId=game.id;
  const art=make('div','gc-cover'),img=make('img');img.src=game.cover;img.alt='';img.loading='eager';img.decoding='sync';img.addEventListener('error',()=>{img.hidden=true;art.classList.add('gc-cover-missing');},{once:true});
  art.append(img);if(!href)art.append(make('span','gc-soon','Yakında'));const info=make('div','gc-card-info'),label=make('div','gc-card-label');label.append(make('strong',null,game.title),make('small',null,game.category));const arrow=make('span','gc-play',href?'›':'');arrow.setAttribute('aria-hidden','true');info.append(label,arrow);a.append(art,info);grid.append(a);cards.set(game.id,a);
 }
 function select(category){
  let n=0;for(const game of games){const visible=category==='Tümü'||game.category===category;cards.get(game.id).hidden=!visible;if(visible)n++;}
  for(const [name,b] of buttons)b.setAttribute('aria-pressed',String(name===category));count.textContent=n+' oyun';grid.scrollTop=0;
 }
 for(const name of ['Tümü',...new Set(games.map(g=>g.category))]){const b=make('button','gc-filter',name);b.type='button';b.onclick=()=>select(name);filters.append(b);buttons.set(name,b);}
 const foot=make('div','gc-foot');foot.append(make('span',null,'Oyun sahneleri hazırlanıyor. Hazır olan oyunlar burada açılacak.'),make('span','gc-key','ESC · Kapat'));
 shell.append(head,toolbar,grid,foot);dialog.replaceChildren(shell);if(!dialog.isConnected)document.body.append(dialog);select('Tümü');
 close.onclick=()=>dialog.close();dialog.addEventListener('close',onClose);
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 return {dialog,get isOpen(){return dialog.open;},open(){if(dialog.open||document.querySelector('dialog[open]'))return false;select('Tümü');dialog.showModal();return true;},close(){if(dialog.open)dialog.close();}};
}
