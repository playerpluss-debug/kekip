/* KEKIP City — keyboard-first radial social wheel. */
(function(root){'use strict';
 // Stable network IDs; Mixamo clips will replace the procedural poses under these IDs.
 const moves=Object.freeze([
  Object.freeze({id:'wave',icon:'👋',label:'El salla',mixamo:'Waving',duration:2.4}),
  Object.freeze({id:'clap',icon:'👏',label:'Alkışla',mixamo:'Clapping',duration:2.4}),
  Object.freeze({id:'cheer',icon:'🎉',label:'Sevin',mixamo:'Cheering',duration:1.8}),
  Object.freeze({id:'dance',icon:'♪',label:'Dans et',mixamo:'Dance',duration:4.8})
 ]);
 const emojis=[['😀','Mutlu'],['😂','Gül'],['❤️','Kalp'],['😎','Havalı'],['😢','Üzgün'],['😮','Şaşkın'],['😡','Kızgın'],['👍','Beğen']].map(([id,label])=>({id,icon:id,label}));
 function create({send,sendEmoji,canOpen,stopMovement,doc=document}){
  const style=doc.createElement('style');style.textContent=`
  #cityEmoteMenu{position:fixed;inset:0;z-index:30;display:grid;place-items:center;color:#fff;font:500 13px system-ui;pointer-events:none;opacity:0;visibility:hidden;transition:opacity .16s ease,visibility 0s linear .16s}
  #cityEmoteMenu.is-open{pointer-events:auto;opacity:1;visibility:visible;transition:opacity .16s ease}
  #cityEmoteMenu .emote-backdrop{position:absolute;inset:0;background:#100a2466}
  #cityEmoteMenu .emote-wheel{position:relative;width:min(340px,calc(100vw - 28px),calc(100dvh - 78px));aspect-ratio:1;container-type:inline-size;isolation:isolate;transform:scale(.9);transition:transform .2s cubic-bezier(.2,.8,.3,1);border-radius:50%;background:radial-gradient(circle,#241932f5 0 31%,#352449f5 32% 69%,#21172ff5 70%);border:1px solid #b69ae26e;box-shadow:0 18px 65px #100a2488,inset 0 0 30px #b28af418}
  #cityEmoteMenu.is-open .emote-wheel{transform:scale(1)}
  #cityEmoteMenu .emote-items{position:absolute;inset:0}
  #cityEmoteMenu button{font:inherit;color:#f9f4ff;cursor:pointer;border:1px solid #bea5e940;background:#48335e;border-radius:18px;-webkit-tap-highlight-color:transparent;transition:background .12s,box-shadow .12s,border-color .12s,transform .12s;touch-action:manipulation}
  #cityEmoteMenu .emote-item{position:absolute;left:var(--x);top:var(--y);transform:translate(-50%,-50%);width:23%;height:23%;padding:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
  #cityEmoteMenu .emote-item:hover,#cityEmoteMenu .emote-item:focus-visible{background:#7652a5;border-color:#e0c9ff;box-shadow:0 0 18px #bb90ff55;transform:translate(-50%,-50%) scale(1.06);outline:none}
  #cityEmoteMenu .emote-icon{font-size:clamp(16px,8cqw,28px);line-height:1.1}
  #cityEmoteMenu .emote-label{font-size:clamp(8px,3.3cqw,12px);line-height:1.15;text-align:center}
  #cityEmoteMenu .emote-center{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:35%;height:35%;border-radius:50%;display:grid;align-content:center;justify-items:center;gap:3px;background:#21172f;border-color:#b69ae26e;padding:4px}
  #cityEmoteMenu .emote-center strong{font-size:clamp(10px,4cqw,14px)}
  #cityEmoteMenu .emote-center small{font-size:clamp(8px,3cqw,11px);color:#d2bee9}
  #cityEmoteMenu .emote-center:hover,#cityEmoteMenu .emote-center:focus-visible{background:#50376d;outline:2px solid #c7a7ff}
  #cityEmoteMenu button:disabled{opacity:.5;cursor:wait}
  #cityEmoteMenu .emote-hint{position:absolute;top:calc(100% + 10px);left:50%;transform:translateX(-50%);white-space:nowrap;font-size:11px;color:#f0e5ff;text-shadow:0 1px 4px #000}
  #cityEmoteMenu .emote-status{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);width:90%;text-align:center;color:#ffe2e9;font-size:12px}
  @media(prefers-reduced-motion:reduce){#cityEmoteMenu,#cityEmoteMenu .emote-wheel,#cityEmoteMenu button{transition:none}}
  `;doc.head.append(style);
  const menu=doc.createElement('div');menu.id='cityEmoteMenu';menu.setAttribute('role','dialog');menu.setAttribute('aria-modal','true');menu.setAttribute('aria-label','Hareket ve emoji çarkı');menu.setAttribute('aria-hidden','true');menu.inert=true;
  const backdrop=doc.createElement('div');backdrop.className='emote-backdrop';menu.append(backdrop);
  const wheel=doc.createElement('div');wheel.className='emote-wheel';menu.append(wheel);
  const items=doc.createElement('div');items.className='emote-items';wheel.append(items);
  const center=doc.createElement('button');center.type='button';center.className='emote-center';wheel.append(center);
  const hint=doc.createElement('div');hint.className='emote-hint';hint.textContent='Z / Esc: Kapat  ·  Tab: Kategori';wheel.append(hint);
  const status=doc.createElement('div');status.className='emote-status';status.setAttribute('role','status');wheel.append(status);
  doc.body.append(menu);
  let active=false,pending=false,epoch=0,online=false,category='moves',controls=[],previousFocus=null;
  function close(){if(!active)return;epoch++;active=false;pending=false;stopMovement();menu.classList.remove('is-open');menu.setAttribute('aria-hidden','true');menu.inert=true;status.textContent='';if(previousFocus?.isConnected&&previousFocus!==doc.body)previousFocus.focus({preventScroll:true});previousFocus=null;}
  function select(id){
   if(!active||pending)return;if(!online||!canOpen()){close();return;}
   pending=true;status.textContent='';for(const b of controls)b.disabled=true;center.disabled=true;
   const token=epoch,done=(ok,error)=>{if(token!==epoch)return;pending=false;for(const b of controls)b.disabled=false;center.disabled=false;if(ok)close();else status.textContent=error||'Şu anda kullanılamıyor.';};
   const fn=category==='moves'?send:sendEmoji;
   try{if(typeof fn!=='function'||!fn(id,done))done(false,'Şehir bağlantısı yok.');}catch(error){done(false,'İşlem tamamlanamadı.');}
  }
  function render(){
   const list=category==='moves'?moves:emojis;controls=[];items.replaceChildren();status.textContent='';center.disabled=false;
   center.replaceChildren();const title=doc.createElement('strong'),sub=doc.createElement('small');title.textContent=category==='moves'?'Hareketler':'Emojiler';sub.textContent=category==='moves'?'☺ Emojilere geç':'♪ Hareketlere geç';center.append(title,sub);center.setAttribute('aria-label',sub.textContent);
   list.forEach(({id,icon,label},i)=>{const angle=-Math.PI/2+i*2*Math.PI/list.length,b=doc.createElement('button');b.type='button';b.className='emote-item';b.style.setProperty('--x',(50+35*Math.cos(angle))+'%');b.style.setProperty('--y',(50+35*Math.sin(angle))+'%');b.setAttribute('aria-label',label);const glyph=doc.createElement('span'),name=doc.createElement('span');glyph.className='emote-icon';glyph.textContent=icon;glyph.setAttribute('aria-hidden','true');name.className='emote-label';name.textContent=label;b.append(glyph,name);b.onclick=()=>select(id);controls.push(b);items.append(b);});
  }
  function toggleCategory(){if(!active||pending)return;category=category==='moves'?'emojis':'moves';render();controls[0]?.focus({preventScroll:true});}
  function open(){if(active||!online||!canOpen())return;previousFocus=doc.activeElement;active=true;pending=false;category='moves';stopMovement();render();menu.inert=false;menu.setAttribute('aria-hidden','false');menu.classList.add('is-open');center.focus({preventScroll:true});}
  center.onclick=toggleCategory;backdrop.onclick=close;
  const editable=e=>e.target?.closest?.('input,textarea,select,[contenteditable]');
  root.addEventListener('keydown',e=>{
   const z=e.code==='KeyZ'||e.key?.toLowerCase()==='z';
   if(active){
    if(z||e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)close();return;}
    if(e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)toggleCategory();return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();if(pending)return;const i=controls.indexOf(doc.activeElement),delta=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;controls[i<0?0:(i+delta+controls.length)%controls.length]?.focus({preventScroll:true});return;}
    if(e.key==='Enter'||e.code==='Space'){e.stopImmediatePropagation();return;}
    if(['KeyW','KeyA','KeyS','KeyD','KeyE','ShiftLeft','ShiftRight'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();}return;
   }
   if(!z||e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||editable(e)||doc.querySelector('dialog[open]')||!online||!canOpen())return;
   e.preventDefault();e.stopImmediatePropagation();open();
  },true);
  root.addEventListener('blur',close);doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close();});
  // Touch alternative: two-finger tap on the game canvas; no persistent HUD button.
  let touch=null;
  doc.addEventListener('touchstart',e=>{if(active||!online||!canOpen()||e.touches.length!==2||!Array.from(e.touches).every(t=>t.target?.tagName==='CANVAS')){touch=null;return;}touch={at:performance.now(),points:Array.from(e.touches,t=>({id:t.identifier,x:t.clientX,y:t.clientY}))};},{passive:true});
  doc.addEventListener('touchmove',e=>{if(touch&&Array.from(e.touches).some(t=>{const p=touch.points.find(p=>p.id===t.identifier);return !p||Math.hypot(t.clientX-p.x,t.clientY-p.y)>14;}))touch=null;},{passive:true});
  doc.addEventListener('touchend',e=>{if(!touch)return;if(e.touches.length===0){const ok=performance.now()-touch.at<350;touch=null;if(ok)open();}},{passive:true});doc.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
  function syncUI(value){online=!!value;if(!online)close();}
  return {syncUI,close,get active(){return active;}};
 }
 root.CityEmotes=Object.freeze({create,moves});
})(globalThis);
