/* KEKIP City — compact social animation selector. */
(function(root){'use strict';
 const choices=[['wave','👋','El salla'],['clap','👏','Alkışla'],['cheer','🎉','Sevin'],['dance','♪','Dans et']];
 function create({send,canOpen,stopMovement,doc=document}){
  const style=doc.createElement('style');style.textContent=`
  #cityEmoteButton,#cityEmoteMenu{position:fixed;left:max(12px,env(safe-area-inset-left));bottom:calc(max(14px,env(safe-area-inset-bottom)) + 65px);z-index:8;color:#fff;font:500 13px system-ui}
  #cityEmoteButton,#cityEmoteMenu button{background:#281e3aee;color:#fff;border:1px solid #c9b1f65c;border-radius:12px;min-height:40px;padding:8px 12px;cursor:pointer}
  #cityEmoteButton:disabled{opacity:.55}
  #cityEmoteMenu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:9px;background:#281e3af5;border:1px solid #c9b1f675;border-radius:15px;box-shadow:0 8px 26px #100a2455;max-width:calc(100vw - 24px);box-sizing:border-box}
  #cityEmoteMenu button{background:#493360;text-align:left}
  #cityEmoteMenu [role=status]{grid-column:1/-1;font-size:12px;color:#f4c5cf;max-width:230px}
  #cityEmoteMenu[hidden],#cityEmoteButton[hidden]{display:none!important}
  @media(pointer:coarse),(max-width:600px){#cityEmoteButton,#cityEmoteMenu{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 112px)}}
  `;doc.head.append(style);
  const button=doc.createElement('button');button.id='cityEmoteButton';button.type='button';button.textContent='☺ Hareketler';button.disabled=true;
  const menu=doc.createElement('div');menu.id='cityEmoteMenu';menu.hidden=true;menu.setAttribute('role','group');menu.setAttribute('aria-label','Sosyal hareketler');
  const status=doc.createElement('div');status.setAttribute('role','status');
  let active=false,pending=false,epoch=0;const controls=[];
  function close(){epoch++;active=false;pending=false;menu.hidden=true;button.hidden=false;status.textContent='';for(const b of controls)b.disabled=false;}
  function open(){if(active||!canOpen())return;active=true;stopMovement();button.hidden=true;menu.hidden=false;}
  for(const [kind,icon,label] of choices){const b=doc.createElement('button');b.type='button';b.textContent=icon+' '+label;controls.push(b);menu.append(b);b.onclick=()=>{
    if(!active||pending||!canOpen())return;pending=true;for(const c of controls)c.disabled=true;const token=epoch;
    const done=(ok,error)=>{if(token!==epoch)return;pending=false;for(const c of controls)c.disabled=false;if(ok)close();else status.textContent=error||'Hareket kullanılamıyor.';};
    if(!send(kind,done))done(false,'Şehir bağlantısı yok.');
  };}
  const cancel=doc.createElement('button');cancel.type='button';cancel.textContent='Kapat';cancel.onclick=close;menu.append(cancel,status);doc.body.append(button,menu);
  button.onclick=open;
  root.addEventListener('keydown',e=>{if(active&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}},true);
  function syncUI(online){button.disabled=!online;if(!online)close();}
  return {syncUI,close,get active(){return active;}};
 }
 root.CityEmotes={create};
})(globalThis);
