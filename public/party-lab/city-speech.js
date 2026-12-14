/* KEKIP City — nearby speech bubbles. No HTML interpolation or persistent history. */
(function(root){'use strict';
 const MAX=160,TTL=6500,TYPING=2400,MAX_STACK=3;
 // Each message owns its lifetime; typing never replaces a visible message.
 function live(list,t){return (list||[]).filter(b=>b.until>t);}
 function appendBubble(list,b,t){const current=live(list,t);if(b.kind==='typing')return current.some(v=>v.kind==='message')?current:[b];return [...current.filter(v=>v.kind==='message'),b].slice(-MAX_STACK);}
 const products=Object.freeze([
  {id:'chat_crystal',slot:'chat',name:'Lavanta Kristali',description:'Kristal işlemeli lavanta baloncuğu',price:180,rarity:'Epik'},
  {id:'chat_atlas',slot:'chat',name:'Gece Atlası',description:'Ay ve yıldız işlemeli gece laciverdi',price:240,rarity:'Epik'},
  {id:'chat_aurora',slot:'chat',name:'Aurora',description:'Turkuaz ve mor ışık geçişli baloncuk',price:280,rarity:'Efsanevi'},
  {id:'chat_royal',slot:'chat',name:'Kraliyet Mührü',description:'Altın çerçeveli mürdüm baloncuk',price:320,rarity:'Efsanevi'}
 ].map(Object.freeze));
 const themes=Object.freeze({
  default:['#fcf9ff','#fcf9ff','#a98bd7','#362747','',10],
  chat_violet:['#e9d5ff','#c7a5f0','#9764d6','#43216b','',10],
  chat_gold:['#fff7db','#f0d298','#bb873e','#4d2e15','',10],
  chat_crystal:['#f8ebff','#d6b6ff','#9a65de','#44226b','crystal',10],
  chat_atlas:['#323663','#171a37','#aaa9f2','#faf2ff','moon',10],
  chat_aurora:['#285e71','#493365','#83f0e0','#f4ffff','star',12],
  chat_royal:['#70405e','#35223f','#efcd86','#fff1d7','crown',7]
 });
 const normalizeStyle=id=>typeof id==='string'&&Object.hasOwn(themes,id)?id:'default';
 function paintBubble(g,{cx,top,w,h,lines,style,tail=true,tip=cx}){
  const [a,b,border,ink,ornament,radius]=themes[normalizeStyle(style)],left=cx-w/2;
  const fill=a===b?a:(()=>{const gradient=g.createLinearGradient(left,top,left+w,top+h);gradient.addColorStop(0,a);gradient.addColorStop(1,b);return gradient;})();
  g.save();g.fillStyle=fill;g.strokeStyle=border;g.lineWidth=ornament?1.5:1;
  g.beginPath();g.roundRect(left,top,w,h,radius);g.fill();g.stroke();
  if(tail){const x=Math.max(left+10,Math.min(left+w-10,tip));g.beginPath();g.moveTo(x-5,top+h-1);g.lineTo(x,top+h+6);g.lineTo(x+5,top+h-1);g.fill();if(ornament)g.stroke();}
  if(ornament){
   g.strokeStyle=border;g.globalAlpha*=.72;g.lineWidth=.65;g.beginPath();g.roundRect(left+3,top+3,w-6,h-6,Math.max(3,radius-3));g.stroke();g.globalAlpha/=.72;
   const x=left+w-5,y=top+4;g.fillStyle=border;g.beginPath();
   if(ornament==='moon'){g.arc(x,y,5,0,Math.PI*2);g.fill();g.fillStyle=a;g.beginPath();g.arc(x+2,y-2,4,0,Math.PI*2);g.fill();}
   else if(ornament==='crown'){g.moveTo(x-6,y-3);g.lineTo(x-3,y);g.lineTo(x,y-6);g.lineTo(x+3,y);g.lineTo(x+6,y-3);g.lineTo(x+4,y+5);g.lineTo(x-4,y+5);g.closePath();g.fill();}
   else{g.moveTo(x,y-6);g.lineTo(x+4,y);g.lineTo(x,y+6);g.lineTo(x-4,y);g.closePath();g.fill();}
  }
  g.fillStyle=ink;lines.forEach((line,j)=>g.fillText(line,cx,top+14+j*16));g.restore();
 }
 function preview(g,style,width,height){
  g.save();g.clearRect(0,0,width,height);const scale=Math.min(width/160,height/100);g.translate(width/2,height/2);g.scale(scale,scale);g.font='500 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
  paintBubble(g,{cx:0,top:-29,w:98,h:28,lines:['Selam!'],style,tail:false});
  paintBubble(g,{cx:0,top:4,w:120,h:28,lines:['Nasılsınız?'],style,tail:true});g.restore();
 }
 function create({send,canOpen,stopMovement,doc=root.document,now=()=>performance.now()}){
  const bubbles=new Map(),history=[];let active=false,pending=false,epoch=0,lastTyping=-Infinity,scene=null,self=null,channel='nearby',roster=[],peer='',unread=0,rosterKey='';
  const css=doc.createElement('style');
  css.textContent=`
  #citySpeechButton,#citySpeechForm{position:fixed;z-index:8;left:max(14px,env(safe-area-inset-left,0px));transform:none;bottom:max(14px,env(safe-area-inset-bottom,0px));font:500 13px system-ui;color:#f5eeff}
  #citySpeechButton{display:flex;align-items:center;gap:7px;background:#281e3aee;border:1px solid #c9b1f65c;border-radius:12px;min-height:40px;padding:8px 14px;cursor:pointer}
  #citySpeechButton:disabled{opacity:.55;cursor:default}
  #citySpeechForm{display:flex;flex-direction:column;align-items:stretch;gap:8px;width:min(430px,calc(100vw - 28px));box-sizing:border-box;padding:8px;background:#281e3af5;border:1px solid #c9b1f675;border-radius:14px;box-shadow:0 8px 26px #100a2455}
  #citySpeechTabs,#citySpeechCompose{display:flex;gap:6px;align-items:center}
  #citySpeechTabs button{flex:1;background:#392b4e;font-size:12px}
  #citySpeechTabs button[aria-pressed="true"]{background:#7952bf}
  #citySpeechLog{height:min(160px,24dvh);overflow-y:auto;overscroll-behavior:contain;background:#1c152b;border-radius:9px;padding:8px;display:flex;flex-direction:column;gap:6px}
  #citySpeechLog p{margin:0;line-height:1.45;overflow-wrap:anywhere;color:#f5eeff}
  #citySpeechLog strong{color:#c9b1f6;font-weight:650}
  #citySpeechPeer{width:100%;box-sizing:border-box;border:1px solid #c9b1f655;border-radius:8px;background:#1c152b;color:#fff;padding:9px;font:inherit}
  #citySpeechForm [hidden]{display:none!important}
  #citySpeechForm input{flex:1;min-width:0;border:1px solid #c9b1f633;border-radius:9px;background:#1c152b;color:#fff;padding:11px 10px;font:inherit;outline:none}
  #citySpeechForm input:focus{border-color:#ba99fb}
  #citySpeechForm button{border:0;border-radius:9px;min-width:40px;min-height:40px;background:#7952bf;color:#fff;padding:6px 10px;cursor:pointer}
  #citySpeechForm button:disabled{opacity:.55}
  #citySpeechForm [role=status]{position:absolute;bottom:100%;left:0;right:0;color:#f4c5cf;text-align:center;font-size:12px;padding:4px;text-shadow:0 1px 3px #170e2b}
  #citySpeechForm[hidden],#citySpeechButton[hidden]{display:none!important}
  @media(pointer:coarse),(max-width:600px){#citySpeechButton,#citySpeechForm{bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 116px)}#citySpeechForm input{font-size:16px}}
  @media(max-width:1000px){#citySpeechButton,#citySpeechForm{bottom:calc(max(14px,env(safe-area-inset-bottom,0px)) + 116px)}}
  @media(pointer:coarse) and (max-height:450px){#citySpeechButton,#citySpeechForm{bottom:calc(max(10px,env(safe-area-inset-bottom,0px)) + 104px)}}
  `;
  doc.head.append(css);
  const button=doc.createElement('button');button.id='citySpeechButton';button.type='button';button.textContent='💬 Sohbet';button.title='Enter — Sohbeti aç';button.disabled=true;
  const form=doc.createElement('form');form.id='citySpeechForm';form.hidden=true;form.autocomplete='off';
  const input=doc.createElement('input');input.type='text';input.placeholder='Yakınındaki oyunculara yaz…';input.setAttribute('aria-label','Sohbet mesajı');input.maxLength=MAX*2;
  const submit=doc.createElement('button');submit.type='submit';submit.textContent='Gönder';
  const cancel=doc.createElement('button');cancel.type='button';cancel.textContent='×';cancel.setAttribute('aria-label','Sohbeti kapat');
  const status=doc.createElement('span');status.setAttribute('role','status');
  const tabs=doc.createElement('div');tabs.id='citySpeechTabs';
  const tabButtons=new Map();
  for(const [key,label] of [['nearby','Yakın'],['general','Genel'],['private','Özel']]){
   const tab=doc.createElement('button');tab.type='button';tab.textContent=label;tab.onclick=()=>switchChannel(key);tabs.append(tab);tabButtons.set(key,tab);
  }
  const picker=doc.createElement('select');picker.id='citySpeechPeer';picker.setAttribute('aria-label','Özel mesaj alıcısı');picker.onchange=()=>{peer=picker.value;renderLog();updateControls();};
  const log=doc.createElement('div');log.id='citySpeechLog';log.setAttribute('role','log');log.setAttribute('aria-label','Sohbet geçmişi');
  const compose=doc.createElement('div');compose.id='citySpeechCompose';compose.append(input,submit,cancel);
  form.append(tabs,picker,log,compose,status);doc.body.append(button,form);
  function updateControls(){for(const [key,tab] of tabButtons)tab.setAttribute('aria-pressed',String(channel===key));picker.hidden=channel!=='private';picker.disabled=pending;for(const tab of tabButtons.values())tab.disabled=pending;submit.disabled=pending||(channel==='private'&&!roster.some(a=>a.id===peer));input.placeholder=channel==='nearby'?'Yakınındaki oyunculara yaz…':channel==='general'?'Şehre mesaj yaz…':'Özel mesaj yaz…';}
  function renderLog(){log.replaceChildren();const visible=history.filter(v=>v.channel===channel&&(channel!=='private'||(v.sender===self?v.target===peer:v.sender===peer))&&(channel!=='nearby'||v.scene===scene));if(!visible.length){const row=doc.createElement('p');row.textContent=channel==='private'&&!peer?'Mesaj göndereceğin oyuncuyu seç.':'Henüz mesaj yok.';log.append(row);}for(const v of visible){const row=doc.createElement('p'),name=doc.createElement('strong'),text=doc.createElement('span');name.textContent=v.sender===self?'Sen: ':v.senderName+': ';text.textContent=v.text;row.append(name,text);log.append(row);}log.scrollTop=log.scrollHeight;}
  function updateBadge(){button.textContent='💬 Sohbet'+(unread?' ('+Math.min(99,unread)+')':'');}
  function switchChannel(next){if(pending)return;channel=next;status.textContent='';updateControls();renderLog();input.focus();}
  function setRoster(state){self=state.self;const next=(state.chatRoster||state.players||[]).filter(a=>a.id!==self&&typeof a.id==='string').map(a=>({id:a.id,name:String(a.name||'Oyuncu').slice(0,32)}));const key=JSON.stringify(next);if(key===rosterKey)return;rosterKey=key;roster=next;picker.replaceChildren();const empty=doc.createElement('option');empty.value='';empty.textContent='Oyuncu seç';picker.append(empty);for(const a of roster){const opt=doc.createElement('option');opt.value=a.id;opt.textContent=a.name;picker.append(opt);}if(!roster.some(a=>a.id===peer))peer='';picker.value=peer;updateControls();if(active&&channel==='private')renderLog();}
  updateControls();
  function close(){epoch++;active=false;pending=false;form.hidden=true;button.hidden=false;input.value='';status.textContent='';updateControls();input.blur();stopMovement();}
  function open(){if(active||!canOpen())return;active=true;stopMovement();form.hidden=false;button.hidden=true;status.textContent='';unread=0;updateBadge();updateControls();renderLog();input.focus();}
  function reset(next=null){bubbles.clear();scene=next;history.length=0;self=null;roster=[];rosterKey='';peer='';channel='nearby';unread=0;picker.replaceChildren();updateBadge();if(active)close();updateControls();}
  function accept(v){const ch=v.channel??'nearby',t=now();if(ch==='nearby'&&v.scene!==scene)return;
   if(v.kind==='typing'){if(ch!=='nearby')return;bubbles.set(v.sender,appendBubble(bubbles.get(v.sender),{kind:'typing',text:'',start:t,until:t+TYPING},t));return;}
   if(v.kind!=='message')return;
   if(ch==='nearby')bubbles.set(v.sender,appendBubble(bubbles.get(v.sender),{kind:'message',text:v.text,style:normalizeStyle(v.style),start:t,until:t+TTL},t));
   history.push({...v,channel:ch,senderName:String(v.senderName||roster.find(a=>a.id===v.sender)?.name||'Oyuncu').slice(0,32)});if(history.length>100)history.shift();
   if(ch==='private'&&v.sender!==self&&!peer&&roster.some(a=>a.id===v.sender)){peer=v.sender;picker.value=peer;updateControls();}
   const shown=active&&ch===channel&&(ch!=='private'||(v.sender===self?v.target===peer:v.sender===peer));
   if(shown)renderLog();else if(v.sender!==self){unread++;updateBadge();}
  }
  function setScene(next){if(next!==scene){bubbles.clear();scene=next;if(active&&channel==='nearby')close();}}
  button.onclick=open;cancel.onclick=close;
  input.addEventListener('input',()=>{const t=now();if(channel==='nearby'&&input.value.trim()&&t-lastTyping>=1100){lastTyping=t;send('typing','');}});
  form.addEventListener('submit',event=>{event.preventDefault();if(pending||channel==='private'&&!roster.some(a=>a.id===peer))return;const text=input.value.trim();if(!text)return;if(Array.from(text).length>MAX){status.textContent='En fazla 160 karakter yazabilirsin.';return;}const token=epoch;pending=true;updateControls();status.textContent='';if(!send('message',text,(ok,error)=>{if(token!==epoch)return;pending=false;updateControls();if(ok){if(channel==='nearby')close();else{input.value='';input.focus();}}else{status.textContent=error;input.focus();}},channel,channel==='private'?peer:null)){pending=false;updateControls();status.textContent='Şehir bağlantısı yok.';}});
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
   for(const [id,list] of bubbles){const current=live(list,t);if(!current.length)bubbles.delete(id);else if(current.length!==list.length)bubbles.set(id,current);}
   if(!bubbles.size||!self)return;
   const candidates=[{id:self,x:local.x,y:local.y},...remotes.filter(a=>a.state?.id).map(a=>({id:a.state.id,x:a.x,y:a.y}))].filter(a=>bubbles.has(a.id));
   if(!candidates.length)return;
   g.save();g.setTransform(dpr,0,0,dpr,0,0);g.font='500 12px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';
   const placed=[];
   for(const a of candidates){
    const [x,y]=project(a.x,a.y);if(x<-20||x>width+20||y<0||y>height+120)continue;
    const maxW=Math.max(40,Math.min(190,width-32));
    // Measure newest first, then pack older messages above it as one group.
    const items=bubbles.get(a.id).slice().reverse().map(b=>{
     const lines=b.kind==='typing'?['•••']:linesFor(g,b.text,maxW-20);
     if(!lines.length)return null;
     const w=Math.min(maxW,Math.max(42,...lines.map(l=>g.measureText(l).width+20))),h=lines.length*16+12;
     return {b,lines,w,h};
    }).filter(Boolean);
    if(!items.length)continue;
    const bottom=y-Math.max(78,(a.id===self?119:160)*zoom),gap=5;
    const groupWidth=Math.max(...items.map(v=>v.w));
    const cx=Math.max(groupWidth/2+6,Math.min(width-groupWidth/2-6,x));
    let groupBottom=bottom;
    while(items.length){
     const groupHeight=items.reduce((n,v)=>n+v.h,0)+(items.length-1)*gap;
     const top=groupBottom-groupHeight;
     const hit=placed.find(r=>cx+groupWidth/2>r.left&&cx-groupWidth/2<r.right&&groupBottom+7>r.top&&top<r.bottom+5);
     if(hit){groupBottom=hit.top-12;continue;}
     if(top<5&&items.length>1){items.pop();groupBottom=bottom;continue;}
     if(top<5)break;
     placed.push({left:cx-groupWidth/2,right:cx+groupWidth/2,top,bottom:groupBottom+7});
     let cursor=groupBottom;
     items.forEach(({b,lines,w,h},i)=>{
      const top=cursor-h;cursor=top-gap;
      g.globalAlpha=Math.min(1,Math.max(0,(t-b.start)/150),Math.max(0,(b.until-t)/300));
      paintBubble(g,{cx,top,w,h,lines,style:b.style,tail:i===0,tip:x});
     });
     break;
    }
   }
   g.restore();
  }
  return {accept,setScene,setRoster,reset,syncUI,draw,get active(){return active;}};
 }
 const api={create,products,normalizeStyle,preview};if(typeof module==='object'&&module.exports)module.exports=api;else root.CitySpeech=api;
})(globalThis);
