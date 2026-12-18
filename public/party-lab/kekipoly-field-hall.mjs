import {fieldArt,api} from './kekipoly-field-art.mjs';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {score} from './kekipoly-score.mjs?v=field1';
const {piers,create}=api;
const sounds={push:'ice:push',cast:'glass:fall',bite:'luck:safe',bank:'glass:finish',land:'glass:land',snap:'ice:crack',rare:'glass:respawn',rotate:'balance:final',hit:'ice:hit',wave:'balance:wave',roar:'ice:kill',blast:'ice:kill',crash:'balance:wave',dust:'glass:break',caught:'ice:hit',gem:'luck:safe',shock:'glass:respawn',return:'glass:respawn',wind:'ice:push'};
const fishNames=['Küçük balık','Levrek','Somon','Altın balık','Dev balık','Çizme'];
const near=(p,arr)=>arr.filter(Boolean).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
export function training(kind,options={}){
 const game=create(kind,{...options,slots:[0,1]});let seq=0,last=-1;
 function bot(t){
  if(t-last<95)return;last=t;
  const r=game.snapshot(),p=r.players[1],q=r.players[0];
  if(r.phase!=='play')return;
  let x=0,z=0,keys=0;
  if(kind==='fishing'){
   if(p.mode==='walk'&&p.z>4.8)z=-1;
   else if(p.mode==='walk'||p.mode==='aim'&&p.charge<.57)keys=1;
   if(p.mode==='fight'){x=p.pull;keys=+(p.tension<.61)}
   if(p.mode==='carry'){
    const dock=near(p,piers.map(x=>({x,z:6.8})));x=dock.x-p.x;z=dock.z-p.z
   }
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
  const d=Math.max(1,Math.hypot(x,z));game.input(1,{id:r.id,seq:++seq,x:x/d,z:z/d,keys})
 }
 return {game,bot}
}
export function createFieldHall(T,kind,{host,input,getActor,getPawn}){
 const lake=kind==='fishing',art=fieldArt(T,lake),{scene,part,group}=art;
 const fit=createHallAvatarFitting(T),camera=new T.PerspectiveCamera(46,1,.1,100),size=new T.Vector2();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const abort=new AbortController(),borrow=new Map(),poses=new Map(),keys=new Set(),pressed=new Set();
 const on=(o,e,f)=>o.addEventListener(e,f,{signal:abort.signal});
 const codes=['Space','KeyQ','KeyE','KeyR','KeyF'],labels=['Boşluk','Q','E','R','F'];
 const pad=['KeyA','KeyW','KeyS','KeyD'];
 let state,r,me,seq=0,lastSend=-Infinity,seen=0,previous=0,received=0,shake=0,mode='',initialized=false;
 let trainingAudio,lastFoot=0;
 host.hidden=true;host.classList.add('kf-field');
 host.innerHTML=`<div class="kf-info"><strong></strong><div></div><small></small><meter min="0" low=".18" high=".82" optimum=".5" max="1"></meter></div>
 <div class="kf-pad"></div><div class="kf-actions"></div><div class="kf-clock"></div>`;
 const [info,move,actions,clock]=host.children,[title,hint,ranks,meter]=info.children;
 const clear=()=>{keys.clear();pressed.clear()};
 function down(code){keys.add(code);pressed.add(code)}
 on(window,'blur',clear);
 on(window,'keydown',e=>{
  if(!state?.connected||r?.phase!=='play'||e.target.closest?.('input,textarea,[contenteditable=true]')||!(codes.includes(e.code)||pad.includes(e.code)))return;
  e.preventDefault();if(!e.repeat)down(e.code)
 });
 on(window,'keyup',e=>keys.delete(e.code));
 function button(parent,code,label){
  const b=document.createElement('button');b.type='button';b.textContent=label;parent.append(b);
  on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(code)});
  on(b,'lostpointercapture',()=>keys.delete(code));on(b,'contextmenu',e=>e.preventDefault());return b
 }
 pad.forEach((c,i)=>button(move,c,['A','W','S','D'][i]));
 const buttons=codes.map(c=>button(actions,c,''));
 const mixer=()=>globalThis.kekipolyAssetMixer?.();
 function sound(id,volume=1,rate=1){mixer()?.play(id,{owner:kind,volume,rate,maxDelay:500})}
 function update(s){
  state=s;if(!s.connected){clear();return}
  if(!s[kind])return;
  if(!initialized&&!mixer()){trainingAudio=score(info);trainingAudio.theme(lake?11:12)}
  initialized=true;host.hidden=false;r=s[kind];received=performance.now();
  me=r.players.find(p=>p.slot===s.you);if(!me)return;
  seq=Math.max(seq,me.inputSeq);
  if(mode!==r.phase){mode=r.phase;clear();if(mode==='play')sound('balance:start');if(mode==='results')sound(r.ranking[0].slot===s.you?'ice:winner':'ice:results')}
  const big=r.boss===me.slot;
  const giant=r.players.find(p=>p.slot===r.boss);
  if(giant?.speed&&r.serverTime-lastFoot>390&&!giant.y){
   sound('balance:wave',Math.min(.62,4/(1+Math.hypot(giant.x-me.x,giant.z-me.z))),.58);lastFoot=r.serverTime
  }
  for(const e of r.events)if(e.i>seen){
   seen=e.i;art.burst(e);
   const volume=Math.min(1,6/(1+Math.hypot(e.x-me.x,e.z-me.z)));
   sound(sounds[e.type],volume,e.type==='roar'?.51:1);
   if(e.type==='roar')sound('ice:crack',volume,.55);
   if(e.type==='cast'||e.type==='land')mixer()?.play('amb:region:0',{owner:kind,volume:volume*.58,limit:.72,rate:1.6});
   if(!reduced&&['wave','crash','blast'].includes(e.type))shake=volume*.21
  }
  const name=p=>s.players.find(v=>v.slot===p.slot)?.name?.slice(0,10)||'#'+(p.slot+1);
  const seconds=t=>Math.max(0,Math.ceil((t-r.serverTime)/1000));
  const list=[...r.players].sort((a,b)=>b.score-a.score);
  title.textContent=(lake?'GÖLET':big?'DEV SENSİN':'KAÇIŞ')+'   ·   '+seconds(r.endsAt)+' sn   ·   '+me.score+' puan';
  ranks.textContent=list.map(p=>(p.slot===s.you?'Sen':name(p))+' '+p.score).join('   /   ');
  meter.hidden=me.mode!=='fight'&&me.mode!=='aim';meter.value=me.mode==='aim'?me.charge:me.tension||0;
  const copy={aim:'A / D yön ver · bırak ve at',walk:me.z>5.4?'W ile iskeleye dön':'WASD yürü · Boşluk basılı tut · '+(me.bait?'Parlak yem':'Solucan'),wait:'Şamandırayı izle · Q geri çek',fight:'Gerginlik '+Math.round(me.tension*100)+'% · '+(me.pull>0?'D sağ':'A sol')+' · '+(me.tension>.66?'Bırak':'Sar')+' · %'+Math.round(me.progress*100),carry:fishNames[me.catch]+' · Kırmızı kovaya götür'};
  const boss=giant;
  hint.textContent=lake?copy[me.mode]+' · '+me.count+' av'+(r.fish[23]?' · Dev balık!':r.serverTime-r.startsAt>=30000?' · Altın sürü':''):
   (me.out?'Dönüş '+seconds(me.out):big?'WASD yön ver · araca yaklaş':'Kristal '+(me.crystals||0)+' · Dev '+(boss?name(boss):'…')+(boss?' '+(boss.x>me.x?'sağ':'sol')+(boss.z>me.z?' altta':' üstte'):''))+' · Rol '+seconds(r.swapAt)+' sn';
  const moves=lake?['Olta',me.mode==='walk'?'Yem':'Geri çek','İt']:big?['Yumruk','Vur','Kükre','Sıçra','Araç']:['Zıpla','Sprint','Kalkan'];
  buttons.forEach((b,i)=>{
   b.hidden=!moves[i];if(b.hidden)return;
   const wait=seconds(me.cd[i]);b.textContent=labels[i]+' '+moves[i]+(wait?' '+wait:'');b.classList.toggle('cool',!!wait)
  });
  clock.textContent=mode==='countdown'?String(seconds(r.startsAt)):mode==='results'&&!r.awards?'1. '+name(r.ranking[0])+' · '+r.ranking[0].score:'';
  actions.hidden=move.hidden=mode!=='play';info.hidden=!!r.awards
 }
 function send(t){
  if(!state?.connected||mode!=='play'||t-lastSend<65)return;
  const has=c=>keys.has(c)||pressed.has(c);
  const bits=codes.reduce((v,c,i)=>v|(has(c)<<i),0);
  input({id:r.id,seq:++seq,x:has('KeyD')-has('KeyA'),z:has('KeyS')-has('KeyW'),keys:bits});
  pressed.clear();lastSend=t
 }
 function pose(p){
  const root=group(),mark=part(root,'hoop',p.slot===state.you?0xffed68:0xd1f8ff,0,.08,0,1.3,1.3,1.3,Math.PI/2);
  art.shadow(root,0,0,1.46,1,.04);
  const shield=part(root,'hoop',0x67ffff,0,1,0,2.4,2.4,2.4,Math.PI/2);
  const a={root,mark,shield};root.position.set(p.x,0,p.z);
  if(lake){
   a.rod=part(scene,'drum',0x713527,0,0,0,.075,1,.075);
   a.line=part(scene,'drum',0xfff9da,0,0,0,.026,1,.026);
   a.float=part(scene,'orb',0xff3643,0,0,0,.34);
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
  a.root.visible=!big&&(!p.out||p.stun>time);a.shield.visible=p.guard>time;
  a.mark.scale.setScalar(p.slot===state.you?1.84:1.14);
  if(!pawn)return;
  if(!borrow.has(p.slot)){borrow.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone(),visible:pawn.visible});scene.add(pawn)}
  if(actor)fit.fit(p.slot,pawn,actor);
  pawn.visible=a.root.visible;
  pawn.position.copy(at);pawn.position.y=p.y+.035;
  const win=r.ranking?.[0].slot===p.slot,stun=p.stun>time;
  const action=r.events.findLast(e=>['push','bank','shock','gem'].includes(e.type)&&Math.hypot(e.x-p.x,e.z-p.z)<1.25);
  const force=action?Math.max(0,1-(time-action.t)/600):0;
  const heading=lake&&p.mode!=='walk'&&p.mode!=='carry'?Math.PI:p.heading;
  pawn.rotation.set(stun&&!reduced?-.82:0,actor?0:heading,0);
  if(win&&!reduced)pawn.position.y+=.4*Math.abs(Math.sin(time*.006));
  actor?.update({dt,heading,mode:p.speed>4.8?'run':p.speed?'walk':'idle',speed:p.speed,
   air:p.y>0?{kind:'jump',progress:Math.min(1,(time-p.jump)/800)}:null,
   choreography:{action:stun?'shock':win||action?.type==='bank'?'salute':r.ranking?'sad':'push',force:reduced?0:stun||r.ranking?.9:p.mode==='fight'?.44:force}});
  if(!lake)return;
  const casting=['aim','wait','fight'].includes(p.mode);
  for(const o of [a.rod,a.line,a.float,a.ring])o.visible=casting;
  if(a.carry)a.carry.visible=p.mode==='carry';
  if(p.mode==='carry'){
   if(a.type!==p.catch){a.carry?.removeFromParent();a.carry=art.fishKinds[p.catch].clone();a.type=p.catch;scene.add(a.carry)}
   a.carry.position.set(at.x,1.98,at.z);a.carry.rotation.set(.2,Math.PI/2,Math.sin(time*.012)*.24)
  }
  if(!casting)return;
  const hand=new T.Vector3(at.x+.28,1.16,at.z-.43),tip=new T.Vector3(at.x+.4+p.aim,2.06+(p.tension||0),at.z-1.96);
  const hook=new T.Vector3(p.hx??at.x,.06,p.hz??-1);
  if(p.mode==='wait'){const f=Math.min(1,(time-p.since)/310);hook.lerp(tip,1-f);hook.y+=Math.sin(f*Math.PI)*2}
  actor?.reach?.(hand,.93);connect(a.rod,hand,tip);connect(a.line,tip,hook);a.float.position.copy(hook);a.ring.position.copy(hook)
 }
 const focus=new T.Vector3(),goal=new T.Vector3();let zoom=0;
 function render(renderer,t=performance.now()){
  if(!r||!me)return false;
  const dt=Math.min(.1,Math.max(.001,(t-previous)/1000));previous=t;send(t);
  const time=r.serverTime+Math.max(0,Math.min(125,t-received));
  renderer.getSize(size);camera.aspect=size.x/size.y;camera.updateProjectionMatrix();
  const big=me.slot===r.boss,wide=mode!=='play'&&!reduced;
  const distance=(lake?me.mode==='fight'?18:21:big?28:23)*Math.max(1,(lake?.73:.69)/camera.aspect)+(wide?6:0);
  goal.set(me.x*(wide?.24:.73),.55,lake?(me.hz!=null&&['aim','wait','fight'].includes(me.mode)?(me.z+me.hz)*.5:me.z-4.4):me.z*.59);
  if(lake&&me.mode==='aim')goal.x+=(me.aim||0)*2.9;
  const blend=zoom?1-Math.exp(-dt*5):1;focus.lerp(goal,blend);zoom+=(distance-zoom)*blend;
  scene.fog.near=zoom+9;scene.fog.far=zoom+31;
  camera.position.set(focus.x+shake*Math.sin(t),zoom*.79,focus.z+zoom*.64);camera.lookAt(focus);shake*=.76;
  art.animate(r,time,me,reduced);
  for(const p of r.players)player(p,time,dt);
  renderer.render(scene,camera);return true
 }
 function dispose(){
  abort.abort();fit.clear();mixer()?.stop(kind);trainingAudio?.dispose();
  for(const {pawn,parent,pos,rot,visible} of borrow.values()){
   pawn.removeFromParent();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);pawn.visible=visible
  }
  borrow.clear();poses.clear();art.dispose();host.replaceChildren();host.hidden=true;host.classList.remove('kf-field')
 }
 return {update,render,preview:()=>scene,dispose}
}
