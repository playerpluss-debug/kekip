import {arenaMouse,direction} from './kp-controls.mjs';
import {fieldArt,api} from './kekipoly-field-art.mjs?v=arc3';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {score} from './kekipoly-score.mjs?v=field1';
const {piers,create}=api;
const sounds={block:'board:item4',cast:'glass:fall',bite:'color:ok',bank:'board:gain',miss:'ice:crack',junk:'glass:land',tug:'ice:push',surge:'balance:wave',alarm:'balance:final',splash:'glass:fall',flap:'glass:land',rare:'glass:respawn',rotate:'balance:final',hit:'ice:hit',wave:'balance:wave',roar:'ice:kill',blast:'ice:kill',crash:'balance:wave',dust:'glass:break',caught:'ice:hit',gem:'luck:safe',shock:'glass:respawn',return:'glass:respawn',wind:'ice:push'};
const near=(p,arr)=>arr.filter(Boolean).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
export function training(kind,options={}){
 const game=create(kind,{...options,slots:[0,1]});let seq=0,last=-1,next=850,aim=Math.PI;const random=options.random??Math.random,prior=new Map();
 function bot(t){
  if(t-last<95)return;last=t;
  const r=game.snapshot(),p=r.players[1],q=r.players[0];
  if(r.phase!=='play')return;
  let x=0,z=0,keys=0;
  if(kind==='fishing'){
   if(p.out||p.stun>r.serverTime)return;
   const danger=near(p,r.fish.filter(f=>f&&(f.fuse||f.type===4&&f.owner!==null)));
   const available=r.fish.filter(f=>f&&f.type<5&&f.owner===null);
   const value=f=>api.points[f.type]**.65-1.05*Math.hypot(f.x-p.x,f.z-p.z)+random()*2;
   const target=available.map(f=>({f,v:value(f)})).sort((a,b)=>b.v-a.v)[0]?.f;
   if(danger&&Math.hypot(danger.x-p.x,danger.z-p.z)<4.6){
    x=Math.sign(p.x-danger.x)||1;z=p.z<4.3?1:0
   }else if(target){
    x=Math.abs(target.x-p.x)>4?Math.sign(target.x-p.x):0;
    z=p.z<4.5||p.fish>=0&&r.fish[p.fish]?.type===4?1:p.z>5.4?-1:0;
   }
   const rival=!q.out&&q.guard<=r.serverTime&&q.mode==='reel'&&random()<.18;
   const goal=rival?q:target;
   if(goal&&t>=next&&p.mode==='walk'){
    const prev=prior.get(r.fish.indexOf(goal)),lead=prev?Math.min(3,Math.hypot(goal.x-p.x,goal.z-p.z)*28/Math.max(1,t-prev.t)):0;
    aim=Math.atan2(goal.x-p.x+(goal.x-(prev?.x??goal.x))*lead,goal.z-p.z+(goal.z-(prev?.z??goal.z))*lead)+(random()-.5)*.18;
    aim=Math.atan2(Math.sin(aim),Math.cos(aim));
    const blocked=r.fish.some(f=>f?.type===6&&Math.abs((f.x-p.x)*Math.cos(aim)-(f.z-p.z)*Math.sin(aim))<.76);
    if(!blocked||random()<.1){keys=1;next=t+1150+random()*900}
    else x=p.x>0?-1:1
   }
   prior.clear();
   r.fish.forEach((f,i)=>{if(f)prior.set(i,{...f,t})});
  }else{
   const giant=r.boss===1,target=giant?q:near(p,r.drops);
   if(target){
    x=target.x-p.x;z=target.z-p.z;
    if(!giant&&Math.abs(x)+Math.abs(z)<.05)z=1;
    if(p.speed&&Math.hypot(x,z)>2&&Math.floor(t/1100)%3===0){const a=x;x=-z;z=a}
    if(giant)keys=Math.floor(t/300)%2?0:Math.hypot(x,z)<3?1:Math.hypot(x,z)<5?2:8;
    else keys=r.attack?5:Math.floor(t/500)%2?2:0
   }
  }
  const d=Math.max(1,Math.hypot(x,z));game.input(1,{id:r.id,seq:++seq,x:x/d,z:z/d,keys,...(kind==='fishing'?{aim}:{})})
 }
 return {game,bot}
}
export function createFieldHall(T,kind,{host,input,getActor,getPawn}){
 const lake=kind==='fishing',art=fieldArt(T,lake),{scene,part,group}=art;
 const fit=createHallAvatarFitting(T),camera=new T.PerspectiveCamera(46,1,.1,100),size=new T.Vector2();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const abort=new AbortController(),borrow=new Map(),poses=new Map(),keys=new Set(),pressed=new Set();
 const on=(o,e,f)=>o.addEventListener(e,f,{signal:abort.signal});
 const codes=['Space','KeyQ','KeyE','KeyR','KeyF'],labels=['Sol tık','Q','E','R','F'];
 const pad=['KeyA','KeyW','KeyS','KeyD'];
 let state,r,me,seq=0,lastSend=-Infinity,seen=0,previous=0,received=0,shake=0,mode='',initialized=false;
 let trainingAudio,lastFoot=0;
 host.hidden=true;host.classList.add('kf-field');
 host.innerHTML=`<div class="kf-info"><strong></strong><div></div><small></small></div>
 <div class="kf-pad"></div><div class="kf-actions"></div><div class="kf-clock"></div>`;
 const [info,move,actions,clock]=host.children,[title,hint,ranks]=info.children;
 const clear=()=>{keys.clear();pressed.clear();stick=null;jx=jz=0;if(knob)knob.style.transform='none'};
 function down(code){keys.add(code);pressed.add(code)}
 arenaMouse(on,()=>state?.connected && r?.phase==='play' && !lake,
  b=>{if(b===0&&me&&r.boss===me.slot)down('Punch');if(b===2&&me&&r.boss!==me.slot)down('Guard')},b=>keys.delete(b===0?'Punch':'Guard'));
 on(window,'blur',clear);
 on(window,'keydown',e=>{
  if(!state?.connected||r?.phase!=='play'||e.target.closest?.('input,textarea,[contenteditable=true]')||!(!lake&&codes.includes((direction[e.code]||e.code))||pad.includes((direction[e.code]||e.code))))return;
  e.preventDefault();if(!e.repeat)down((direction[e.code]||e.code))
 });
 on(window,'keyup',e=>keys.delete((direction[e.code]||e.code)));
 function button(parent,code,label){
  const b=document.createElement('button');b.type='button';b.textContent=label;parent.append(b);
  on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(code)});
  on(b,'lostpointercapture',()=>keys.delete(code));on(b,'contextmenu',e=>e.preventDefault());return b
 }
 let aim=Math.PI,stick=null,jx=0,jz=0,canvas,knob;
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
 function target(e){
  if(!me||!canvas||mode!=='play'||!state.connected)return;
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  if(ray.ray.intersectPlane(plane,point))aim=Math.atan2(point.x-me.x,point.z-me.z)
 }
 function fire(){
  if(!state?.connected||mode!=='play'||!me||me.mode!=='walk'||me.out||me.stun>r.serverTime)return;
  pressed.add('Cast');send(performance.now(),true)
 }
 if(lake){
  host.classList.add('kf-lake');
  move.classList.add('glass-stick');knob=document.createElement('i');move.append(knob);
  function steer(e){
   if(e.pointerId!==stick)return;
   const b=move.getBoundingClientRect(),x=(e.clientX-b.left-b.width/2)/30,z=(e.clientY-b.top-b.height/2)/30;
   const len=Math.max(1,Math.hypot(x,z));jx=x/len;jz=z/len;
   knob.style.transform='translate('+jx*23+'px,'+jz*23+'px)'
  }
  on(move,'pointerdown',e=>{if(stick===null){stick=e.pointerId;move.setPointerCapture(stick);steer(e)}});
  on(move,'pointermove',steer);
  on(move,'lostpointercapture',e=>{if(e.pointerId===stick){stick=null;jx=jz=0;knob.style.transform='none'}});
  on(window,'pointermove',e=>{if(e.target===canvas)target(e)});
  on(window,'pointerdown',e=>{
   if(e.target!==canvas||e.button!==0)return;
   target(e);if(e.pointerType==='mouse')fire()
  });
  const b=document.createElement('button');b.type='button';b.textContent='OLTA AT';actions.append(b);
  on(b,'pointerdown',e=>{e.preventDefault();fire()})
 }else pad.forEach((c,i)=>button(move,c,['←','↑','↓','→'][i]));
 const buttons=lake?[]:codes.map(c=>button(actions,c,''));
 const mixer=()=>globalThis.kekipolyAssetMixer?.();
 function sound(id,volume=1,rate=1){mixer()?.play(id,{owner:kind,volume,rate,limit:lake?.42:0,maxDelay:lake?180:500})}
 function stopField(){mixer()?.stop(kind);if(lake)mixer()?.stop('fishing:catch')}
 function update(s){
  state=s;if(!s.connected||!s[kind]){if(r)stopField();r=null;clear();return}
  if(!initialized&&!mixer()){trainingAudio=score(info);trainingAudio.theme(lake?11:12)}
  initialized=true;host.hidden=false;r=s[kind];received=performance.now();
  me=r.players.find(p=>p.slot===s.you);if(!me)return;
  seq=Math.max(seq,me.inputSeq);
  if(mode!==r.phase){mode=r.phase;clear();if(mode==='play')sound('ice:push');if(mode==='results'){stopField();sound(r.ranking[0].slot===s.you?'board:gain':'color:miss')}}
  const big=r.boss===me.slot;
  const giant=r.players.find(p=>p.slot===r.boss);
  if(giant?.speed&&r.serverTime-lastFoot>390&&!giant.y){
   sound('balance:wave',Math.min(.62,4/(1+Math.hypot(giant.x-me.x,giant.z-me.z))),.58);lastFoot=r.serverTime
  }
  for(const e of r.events)if(e.i>seen){
   seen=e.i;art.burst(e);if(mode==='results')continue;
   if(lake&&e.slot===s.you&&['bank','miss','junk','splash','tug'].includes(e.type)){
    const note=document.createElement('b');note.className='kf-note';
    note.textContent=e.value?'+'+e.value:({miss:'Iska',junk:'Çöp!',splash:'Suya düştün',tug:'Çekildin!'})[e.type];
    host.append(note);note.onanimationend=()=>note.remove()
   }

   const volume=Math.min(1,6/(1+Math.hypot(e.x-me.x,e.z-me.z)));
   if(lake&&['bite','bank','junk','flap'].includes(e.type)){
    // A flap is a visual accent on the same bite. Keep distant catches quiet.
    if(e.type!=='flap'&&r.serverTime-e.t<240&&(e.slot==null||e.slot===s.you))
     mixer()?.play(sounds[e.type],{owner:'fishing:catch',limit:e.type==='bite'?.19:.32,maxDelay:140,volume:volume*.8});
   }else if(sounds[e.type])sound(sounds[e.type],volume,e.type==='roar'?.51:1);
   if(e.type==='roar')sound('ice:crack',volume,.55);
   if(e.type==='block'){
    sound('ice:crack',volume*.6,1.4);
    if(!reduced)shake=.105*volume;
   }
   if(!reduced&&['wave','crash','blast','surge'].includes(e.type))shake=volume*.21
  }
  const name=p=>s.players.find(v=>v.slot===p.slot)?.name?.slice(0,10)||'#'+(p.slot+1);
  const seconds=t=>Math.max(0,Math.ceil((t-r.serverTime)/1000));
  const list=[...r.players].sort((a,b)=>b.score-a.score);
  title.textContent=(lake?'GÖLET':big?'DEV SENSİN':'KAÇIŞ')+'   ·   '+seconds(r.endsAt)+' sn   ·   '+me.score+' puan';
  ranks.textContent=list.map(p=>(p.slot===s.you?'Sen':name(p))+' '+p.score).join('   /   ');
  const boss=giant;
  if(lake){
   host.dataset.hook=me.mode;
   actions.firstChild.classList.toggle('cool',me.mode!=='walk'||!!me.out);
  }
  hint.textContent=lake?(me.out?'İskeleye dönüyorsun':r.fish.some(f=>f?.fuse&&Math.hypot(me.x-f.x,me.z-f.z)<5)?'Bomba! Uzaklaş':me.stun>r.serverTime?'Dengeni kaybettin':me.mode==='reel'?'Çekiliyor…':matchMedia('(pointer: coarse)').matches?'Gölete dokun · OLTA AT':'Oklar · Fareyle nişan al · Sol tık')+(seconds(r.endsAt)<=10?' · FİNAL':''):
   (me.out?'Dönüş '+seconds(me.out):big?'Oklar yön ver · araca yaklaş':'Kristal '+(me.crystals||0)+' · Dev '+(boss?name(boss):'…')+(boss?' '+(boss.x>me.x?'sağ':'sol')+(boss.z>me.z?' altta':' üstte'):''))+' · Rol '+seconds(r.swapAt)+' sn';
  const moves=big?['Yumruk','Vur','Kükre','Sıçra','Araç']:['Zıpla','Sprint','Kalkan'];
  buttons.forEach((b,i)=>{
   b.hidden=!moves[i];if(b.hidden)return;
   const wait=seconds(!big&&i===2?Math.max(me.guard,me.cd[i]):me.cd[i]);b.textContent=(!big&&i===0?'Boşluk':!big&&i===2?'Sağ tık':labels[i])+' '+moves[i]+(wait?' '+wait:'');b.classList.toggle('cool',!!wait)
  });
  clock.textContent=mode==='countdown'?String(seconds(r.startsAt)):mode==='results'&&!r.awards?'1. '+name(r.ranking[0])+' · '+r.ranking[0].score:'';
  actions.hidden=move.hidden=mode!=='play';info.hidden=!!r.awards
 }
 function send(t,force=false){
  if(!state?.connected||mode!=='play'||!force&&t-lastSend<65)return;
  const has=c=>keys.has(c)||pressed.has(c);
  const bits=lake?+pressed.has('Cast'):codes.reduce((v,c,i)=>v|(has(c)<<i),r.boss===me.slot?+has('Punch'):has('Guard')?4:0);
  input({id:r.id,seq:++seq,x:Math.sign(has('KeyD')-has('KeyA'))||jx,z:Math.sign(has('KeyS')-has('KeyW'))||jz,keys:bits,...(lake?{aim}:{})});
  pressed.clear();lastSend=t
 }
 function pose(p){
  const root=group(),mark=part(root,'hoop',p.slot===state.you?0xffed68:0xd1f8ff,0,.08,0,1.3,1.3,1.3,Math.PI/2);
  art.shadow(root,0,0,1.46,1,.04);
  const shield=part(root,'hoop',0x67ffff,0,1,0,2.4,2.4,2.4,Math.PI/2);
  mark.visible=false;
  const dome=part(root,'orb',0x66eeff,0,1,0,2.18,2.55,2.18);
  dome.material=dome.material.clone();dome.material.transparent=true;dome.material.depthWrite=false;
  const a={root,mark,shield,dome};root.position.set(p.x,0,p.z);
  if(lake){
   a.rod=part(scene,'drum',0x713527,0,0,0,.075,1,.075);
   a.line=[0,1].map(()=>part(scene,'drum',0xfff9da,0,0,0,.038,1,.038));
   a.float=group();part(a.float,'orb',0xff3643,0,.14,0,.31);
   part(a.float,'hoop',0xfff9da,0,-.07,0,.3,.31,.3);
   a.ring=part(scene,'hoop',0xffef87,0,0,0,1.42,1.42,1.42,Math.PI/2)
  }
  poses.set(p.slot,a);return a
 }
 const up=new T.Vector3(0,1,0);
 function connect(m,a,b){
  m.position.copy(a).lerp(b,.5);m.scale.y=a.distanceTo(b);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize())
 }
 function player(p,time,dt){
  const pawn=getPawn(p.slot),actor=getActor(p.slot),a=poses.get(p.slot)||pose(p),big=r.boss===p.slot;
  const at=a.root.position,target=new T.Vector3(p.x,0,p.z);
  at.lerp(target,at.distanceTo(target)>4?1:1-Math.exp(-dt*19));
  const falling=lake&&p.out&&!reduced?Math.max(0,1-(p.out-time)/850):1;
  a.root.visible=!big&&(!p.out||(lake?falling<.36:p.stun>time));a.shield.visible=p.guard>time;
  const block=r.events.findLast(e=>e.type==='block'&&e.slot===p.slot);
  const flash=block?Math.max(0,1-(time-block.t)/530):0;
  a.dome.visible=a.shield.visible=p.guard>time||flash>0;
  a.dome.material.opacity=.18+(reduced?0:.04*Math.sin(time*.009))+.43*flash;
  a.dome.material.color.set(flash>.42?0xffe5a1:0x66eeff);
  a.shield.rotation.set(1.18,reduced?0:time*.004,.26);
  a.shield.scale.setScalar(2.25+.53*flash);
  if(!pawn)return;
  if(!borrow.has(p.slot)){borrow.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone(),visible:pawn.visible});scene.add(pawn)}
  if(actor)fit.fit(p.slot,pawn,actor);
  pawn.visible=a.root.visible;
  pawn.position.copy(at);pawn.position.y=p.y+.035-(p.out&&lake?falling*5:0);
  const win=r.ranking?.[0].slot===p.slot,stun=p.stun>time;
  const action=r.events.findLast(e=>lake?e.slot===p.slot&&['bank','cast','splash'].includes(e.type):['shock','gem'].includes(e.type)&&Math.hypot(e.x-p.x,e.z-p.z)<1.25);
  const force=action?Math.max(0,1-(time-action.t)/600):0;
  const heading=lake&&p.slot===state.you&&p.mode==='walk'?aim:p.heading;
  pawn.rotation.set(stun&&!reduced?-.82:lake&&!reduced&&['reel','tug'].includes(p.mode)?-.21-.1*Math.sin(time*.022):0,actor?0:heading,lake&&p.out&&!reduced?falling*3:0);
  if(win&&!reduced)pawn.position.y+=.4*Math.abs(Math.sin(time*.006));
  actor?.update({dt,heading,mode:p.speed>4.8?'run':p.speed?'walk':'idle',speed:p.speed,
   air:p.y>0?{kind:'jump',progress:Math.min(1,(time-p.jump)/800)}:null,
   choreography:{action:stun?'shock':win||action?.type==='bank'?'salute':r.ranking?'sad':'push',force:reduced?0:stun||r.ranking?.9:['reel','tug'].includes(p.mode)?.68:p.mode==='cast'?.83:force}});
  if(!lake)return;
  const casting=p.mode!=='walk'&&!p.out,local=p.slot===state.you;
  const dx=Math.sin(heading),dz=Math.cos(heading);
  const hauling=['reel','tug'].includes(p.mode);
  const swing=casting&&!reduced?(hauling?.45+.34*Math.sin((time-p.since)*.021):1.45*Math.max(0,1-(time-p.since)/320)**2):0;
  const hand=new T.Vector3(at.x+dx*.43-dz*.27,1.16,at.z+dz*.43+dx*.27);
  const tip=hand.clone().add(new T.Vector3(dx*(1.6-swing),.76+swing,dz*(1.6-swing)));
  a.rod.visible=!p.out;connect(a.rod,hand,tip);
  a.ring.visible=local&&!casting&&!p.out;
  a.ring.position.set(at.x+dx*3,.15,at.z+dz*3);
  a.float.visible=casting;
  for(const line of a.line)line.visible=casting;
  if(!casting){a.active=false;return}
  actor?.reach?.(hand,.93);
  const hook=new T.Vector3(p.hx,p.mode==='tug'?1:p.mode==='reel'?.46:.09,p.hz);
  if(p.mode==='cast')hook.y+=Math.max(0,1-p.travel/6)*1.4;
  if(!a.active)a.float.position.copy(hook);
  a.active=true;
  a.float.position.lerp(hook,1-Math.exp(-dt*35));
  const bend=tip.clone().lerp(a.float.position,.5);
  bend.y-=p.mode==='reel'?.08:.43;
  if(!reduced)bend.x+=Math.sin(time*.025)*.09;
  connect(a.line[0],tip,bend);connect(a.line[1],bend,a.float.position)
 }
 const focus=new T.Vector3(),goal=new T.Vector3();let zoom=0;
 function render(renderer,t=performance.now()){
  if(!r||!me)return false;
  const dt=Math.min(.1,Math.max(.001,(t-previous)/1000));previous=t;canvas=renderer.domElement;send(t);
  const time=r.serverTime+Math.max(0,Math.min(125,t-received));
  renderer.getSize(size);camera.aspect=size.x/size.y;camera.updateProjectionMatrix();
  const big=me.slot===r.boss,wide=mode!=='play'&&!reduced;
  const distance=(lake?21:big?28:23)*Math.max(1,(lake?.73:.69)/camera.aspect)+(wide?6:0);
  goal.set(me.x*(wide?.24:.73),.55,lake?me.z-5:me.z*.59);
  const blend=zoom?1-Math.exp(-dt*5):1;focus.lerp(goal,blend);zoom+=(distance-zoom)*blend;
  scene.fog.near=zoom+9;scene.fog.far=zoom+31;
  camera.position.set(focus.x+shake*Math.sin(t),zoom*.79,focus.z+zoom*.64);camera.lookAt(focus);shake*=.76;
  art.animate(r,time,me,reduced);
  for(const p of r.players)player(p,time,dt);
  renderer.render(scene,camera);return true
 }
 function dispose(){
  abort.abort();for(const a of poses.values())a.dome.material.dispose();fit.clear();stopField();trainingAudio?.dispose();
  for(const {pawn,parent,pos,rot,visible} of borrow.values()){
   pawn.removeFromParent();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);pawn.visible=visible
  }
  borrow.clear();poses.clear();art.dispose();host.replaceChildren();host.hidden=true;host.classList.remove('kf-field','kf-lake');delete host.dataset.hook
 }
 return {update,render,preview:()=>scene,dispose}
}
