/* KEKIP City — nearby speech bubbles. No HTML interpolation or persistent history. */
(function(root){'use strict';
 const MAX=160,TTL=6500,TYPING=2400;
 function create({send,canOpen,stopMovement,doc=root.document,now=()=>performance.now()}){
  const bubbles=new Map();let active=false,pending=false,epoch=0,lastTyping=-Infinity,scene=null;
  const css=doc.createElement('style');
  css.textContent=`
  #citySpeechButton,#citySpeechForm{position:fixed;z-index:8;left:50%;transform:translateX(-50%);bottom:calc(max(14px,env(safe-area-inset-bottom)) + 65px);font:500 13px system-ui;color:#f5eeff}
  #citySpeechButton{display:flex;align-items:center;gap:7px;background:#281e3aee;border:1px solid #c9b1f65c;border-radius:12px;min-height:40px;padding:8px 14px;cursor:pointer}
  #citySpeechButton:disabled{opacity:.55;cursor:default}
  #citySpeechForm{display:flex;align-items:center;gap:8px;width:min(430px,calc(100vw - 28px));box-sizing:border-box;padding:8px;background:#281e3af5;border:1px solid #c9b1f675;border-radius:14px;box-shadow:0 8px 26px #100a2455}
  #citySpeechForm input{flex:1;min-width:0;border:1px solid #c9b1f633;border-radius:9px;background:#1c152b;color:#fff;padding:11px 10px;font:inherit;outline:none}
  #citySpeechForm input:focus{border-color:#ba99fb}
  #citySpeechForm button{border:0;border-radius:9px;min-width:40px;min-height:40px;background:#7952bf;color:#fff;padding:6px 10px;cursor:pointer}
  #citySpeechForm button:disabled{opacity:.55}
  #citySpeechForm [role=status]{position:absolute;bottom:100%;left:0;right:0;color:#f4c5cf;text-align:center;font-size:12px;padding:4px;text-shadow:0 1px 3px #170e2b}
  #citySpeechForm[hidden],#citySpeechButton[hidden]{display:none!important}
  @media(pointer:coarse),(max-width:600px){#citySpeechButton,#citySpeechForm{bottom:calc(max(14px,env(safe-area-inset-bottom)) + 112px)}#citySpeechForm input{font-size:16px}}
  `;
  doc.head.append(css);
  const button=doc.createElement('button');button.id='citySpeechButton';button.type='button';button.textContent='💬 Sohbet';button.title='Enter — Yakındaki oyuncularla konuş';button.disabled=true;
  const form=doc.createElement('form');form.id='citySpeechForm';form.hidden=true;form.autocomplete='off';
  const input=doc.createElement('input');input.type='text';input.placeholder='Yakınındaki oyunculara yaz…';input.setAttribute('aria-label','Sohbet mesajı');input.maxLength=MAX*2;
  const submit=doc.createElement('button');submit.type='submit';submit.textContent='Gönder';
  const cancel=doc.createElement('button');cancel.type='button';cancel.textContent='×';cancel.setAttribute('aria-label','Sohbeti kapat');
  const status=doc.createElement('span');status.setAttribute('role','status');
  form.append(input,submit,cancel,status);doc.body.append(button,form);
  function close(){epoch++;active=false;pending=false;form.hidden=true;button.hidden=false;input.value='';status.textContent='';submit.disabled=false;input.blur();stopMovement();}
  function open(){if(active||!canOpen())return;active=true;stopMovement();form.hidden=false;button.hidden=true;status.textContent='';input.focus();}
  function reset(next=null){bubbles.clear();scene=next;if(active)close();}
  function accept(v){if(v.scene!==scene)return;const t=now();if(v.kind==='typing'){const existing=bubbles.get(v.sender);if(existing?.kind==='message'&&existing.until>t)return;bubbles.set(v.sender,{kind:'typing',text:'',start:t,until:t+TYPING});}else if(v.kind==='message'){bubbles.set(v.sender,{kind:'message',text:v.text,start:t,until:t+TTL});}}
  function setScene(next){if(next!==scene)reset(next);}
  button.onclick=open;cancel.onclick=close;
  input.addEventListener('input',()=>{const t=now();if(input.value.trim()&&t-lastTyping>=1100){lastTyping=t;send('typing','');}});
  form.addEventListener('submit',event=>{event.preventDefault();if(pending)return;const text=input.value.trim();if(!text)return;if(Array.from(text).length>MAX){status.textContent='En fazla 160 karakter yazabilirsin.';return;}const token=epoch;pending=true;submit.disabled=true;status.textContent='';if(!send('message',text,(ok,error)=>{if(token!==epoch)return;pending=false;submit.disabled=false;if(ok)close();else{status.textContent=error;input.focus();}})){pending=false;submit.disabled=false;status.textContent='Şehir bağlantısı yok.';}});
  // Let the focused input receive normal text, IME and native form submission.
  form.addEventListener('keydown',event=>event.stopPropagation());
  form.addEventListener('keyup',event=>event.stopPropagation());
  root.addEventListener('keydown',event=>{
   if(active){if(event.isComposing)return;if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();return;}if(form.contains(event.target))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','e','Enter'].includes(event.key)){event.preventDefault();event.stopImmediatePropagation();}return;}
   if(event.key==='Enter'&&!event.isComposing&&!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.target?.closest?.('input,textarea,select,button,[contenteditable],dialog')&&canOpen()){event.preventDefault();event.stopImmediatePropagation();open();}
  },true);
  function syncUI(online){button.disabled=!online;if(!online&&active)close();}
  function linesFor(g,text,maxWidth){const out=[];let line='';for(const word of text.split(/\s+/)){for(const char of Array.from(word)){if(line&&g.measureText(line+char).width>maxWidth){out.push(line.trimEnd());line='';}line+=char;}if(line)line+=' ';}if(line.trim())out.push(line.trimEnd());return out;}
  function draw({g,project,local,remotes,self,zoom,width,height,dpr=1,t=now()}){
   for(const [id,b] of bubbles)if(b.until<=t)bubbles.delete(id);
   if(!bubbles.size||!self)return;
   const candidates=[{id:self,x:local.x,y:local.y},...remotes.filter(a=>a.state?.id).map(a=>({id:a.state.id,x:a.x,y:a.y}))].filter(a=>bubbles.has(a.id));
   if(!candidates.length)return;
   g.save();g.setTransform(dpr,0,0,dpr,0,0);g.font='500 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
   const placed=[];
   for(const a of candidates){const b=bubbles.get(a.id),[x,y]=project(a.x,a.y);if(x<-20||x>width+20||y<0||y>height+120)continue;
    const maxW=Math.max(40,Math.min(190,width-32));const lines=b.kind==='typing'?['•••']:linesFor(g,b.text,maxW-20);if(!lines.length)continue;
    const w=Math.min(maxW,Math.max(42,...lines.map(l=>g.measureText(l).width+20))),h=lines.length*16+12;
    const cx=Math.max(w/2+6,Math.min(width-w/2-6,x)),bottom=y-Math.max(70,119*zoom);
    let top=bottom-h;for(let attempt=0;attempt<placed.length+1;attempt++){const hit=placed.find(r=>cx+w/2>r.left&&cx-w/2<r.right&&top+h+5>r.top&&top<r.bottom+5);if(!hit)break;top=hit.top-h-10;}
    if(top<5)continue;
    placed.push({left:cx-w/2,right:cx+w/2,top,bottom:top+h});
    const alpha=Math.min(1,Math.max(0,(t-b.start)/150),Math.max(0,(b.until-t)/300));g.globalAlpha=alpha;g.fillStyle='#fcf9ff';g.strokeStyle='#a98bd7';g.lineWidth=1;
    g.beginPath();g.roundRect(cx-w/2,top,w,h,10);g.fill();g.stroke();
    const tip=Math.max(cx-w/2+10,Math.min(cx+w/2-10,x));g.beginPath();g.moveTo(tip-5,top+h-1);g.lineTo(tip,top+h+6);g.lineTo(tip+5,top+h-1);g.fill();
    g.fillStyle='#362747';lines.forEach((line,i)=>g.fillText(line,cx,top+6+8+i*16));
   }
   g.restore();
  }
  return {accept,setScene,reset,syncUI,draw,get active(){return active;}};
 }
 root.CitySpeech={create};
})(globalThis);
