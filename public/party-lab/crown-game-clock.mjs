// Display only deadlines that the server intentionally publishes. Never infer
// hidden reflex signals or the active mental-timing game's target.
export function gameClockState(s,now,elapsed=0){
 if(!s?.connected||s.opening||s.phase==='finished')return null;
 const make=(id,label,end,clock,span,mode='normal')=>Number.isFinite(end)&&Number.isFinite(clock)?{id,label,remaining:Math.max(0,end-clock),span,mode}:null;
 if(s.intro){
  const r=s.intro,t=r.serverTime+elapsed;
  return r.launchAt!=null?make('launch:'+r.round,'Başlıyor',r.launchAt,t,3000,'launch'):t<r.expiresAt?make('ready:'+r.round,'Hazırlık',r.expiresAt,t,90000,'ready'):null;
 }
 if(s.reflex||s.timing)return null;
 for(const [kind,label,span] of [['color','Renk farkı',4000],['length','Hedef boyu',5000],['luck','Seçim süresi',30000],['glass','Cam geçit',150000],['balance','Denge savaşı',75000],['ice','Buz pisti',75000]]){
  const r=s[kind];if(!r)continue;
  if(r.phase==='results'||r.phase==='waiting'||r.phase==='reveal'||kind==='length'&&r.phase==='lit'&&r.choice!=null)return null;
  const text=kind==='length'&&r.phase==='preview'?'Hedefi incele':r.phase==='prepare'?'Hazırlan':label;
  return make(kind+':'+r.id+':'+(r.question??r.turn??'')+':'+r.phase,text,r.phase==='prepare'?(r.endsAt??r.startsAt):r.endsAt,r.serverTime+elapsed,kind==='luck'?(r.turnMs??span):kind==='length'&&r.phase==='preview'?2000:r.phase==='prepare'?2000:span);
 }
 const f=s.motion?.fork;
 if(s.phase==='moving'&&f&&!f.chosen&&now>=f.at&&now<f.until)return make('fork:'+s.turn,'Yolunu seç',f.until,now,f.until-f.at,'fork');
 if(s.phase==='await-roll')return make('roll:'+s.turn,s.activeSlot===s.you?'Sıra sende':'Oyuncu sırası',s.offlineDeadline,now,60000);
 if(s.phase==='property-action'){
  const e=s.economy,p=e?.players?.find(p=>p.slot===s.activeSlot),o=e?.offer;
  if(e?.duel)return make('duel:'+s.turn,'Düello',s.offlineDeadline,now,20000);
  if(s.autoFinishMs>0)return make('auto:'+s.turn,'Sıra bitiyor',s.offlineDeadline,now,s.autoFinishMs);
  if(p&&o&&((o.buy&&p.cash>=e.price)||(o.transfer&&p.cash>=o.transfer.cost)||(o.shop&&(e.branching||p.items.length<3)&&p.cash>=10)))return make('stop:'+s.turn,o.shop?'Alışveriş':'Karar süresi',s.offlineDeadline,now,o.shop?60000:45000);
 }
 return null;
}
export function createGameClock(){
 const root=document.createElement('div');root.className='kp-game-clock';root.hidden=true;
 const label=document.createElement('span'),number=document.createElement('strong'),unit=document.createElement('small'),track=document.createElement('div'),fill=document.createElement('i');
 label.className='kp-clock-label';number.className='kp-clock-number';unit.textContent='SN';track.className='kp-clock-track';track.append(fill);
 const face=document.createElement('div');face.className='kp-clock-face';face.append(number,unit);root.append(label,face,track);document.body.append(root);
 let key=null,previous=null;const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function hide(){root.hidden=true;key=previous=null;document.body.classList.remove('kp-clock-visible','kp-clock-launch','kp-clock-fork','kp-clock-ready')}
 function update(s,now,t){
  const c=gameClockState(s,now,Math.max(0,t-(s?.received??t)));if(!c){hide();return}
  const seconds=Math.ceil(c.remaining/1000),newKey=key!==c.id;
  const parent=s.intro?document.querySelector('.kp-intro-card'):document.body;
  if(parent&&root.parentElement!==parent){if(s.intro)parent.insertBefore(root,parent.querySelector('.kp-intro-info'));else parent.append(root);}
  root.hidden=false;root.dataset.mode=c.mode;root.dataset.urgent=String(seconds<=5);document.body.classList.add('kp-clock-visible');
  for(const mode of ['launch','fork','ready'])document.body.classList.toggle('kp-clock-'+mode,c.mode===mode);
  if(newKey){key=c.id;label.textContent=c.label;previous=null;}
  if(seconds!==previous){previous=seconds;number.textContent=String(seconds);if(!reduced.matches){number.getAnimations?.().forEach(a=>a.cancel());number.animate?.([{transform:seconds<=5?'scale(1.28)':'scale(1.08)',opacity:.8},{transform:'scale(1)',opacity:1}],{duration:seconds<=5?340:220,easing:'cubic-bezier(.2,.7,.2,1)'})}}
  fill.style.transform='scaleX('+Math.max(0,Math.min(1,c.remaining/Math.max(1,c.span)))+')';
 }
 return {update,hide,dispose(){hide();root.remove()}};
}
