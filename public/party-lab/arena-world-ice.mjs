import {inlay} from './arcade-art.mjs?v=arc3';
import {arenaProps} from './crown-arena-props.mjs';
import {hallAction} from './crown-hall-action.mjs?v=tide2';
import {seatName} from './crown-names.mjs';
import {landingTransition} from './crown-hall-transitions.mjs?v=1';
import {decorate} from './kekipoly-stage.mjs?v=arc3';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {createIceEffects} from './arena-world-ice-effects.mjs?v=77';
import {createIceAudio} from './arena-world-ice-audio.mjs?v=assets2';
// Client presentation only. The server owns the radius, movement, hit and cooldown.
export function iceEdgeDanger(p,radius){
 if(!p||p.status!=='active'||!Number.isFinite(radius)||radius<=0||![p.x,p.z,p.vx,p.vz].every(Number.isFinite))return 0;
 const d=Math.hypot(p.x,p.z),out=d>.01?(p.x*p.vx+p.z*p.vz)/d:0;
 return Math.max(0,Math.min(1,(d+Math.max(0,out)*.32-radius+1.6)/1.6));
}
export function iceCameraFrame(aspect,radius){
 const a=Number.isFinite(aspect)?Math.max(.35,Math.min(3,aspect)):1.6;
 const r=Number.isFinite(radius)?Math.max(0,Math.min(8.4,radius)):8.4,mobile=a<.85,fov=mobile?51:43;
 return {mobile,fov,distance:Math.max(15.5,(r+1.8)/Math.tan(fov*Math.PI/360)/Math.min(1,a))};
}
export function icePushCooldown(readyAt,serverTime){
 return Number.isFinite(readyAt)&&Number.isFinite(serverTime)?Math.max(0,readyAt-serverTime):Infinity;
}
export function createIceHall(T,{host,input,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#102946');scene.fog=new T.FogExp2('#102946',.021);
 const camera=new T.PerspectiveCamera(43,1,.1,130),size=new T.Vector2(),rink=new T.Group();scene.add(rink);const engraving=inlay(T,rink,'ice',16.7,16.7,0,.007,0);
 scene.add(new T.HemisphereLight(0xe5f7ff,0x28445c,2.15));const sun=new T.DirectionalLight(0xd9eeff,2.8);sun.position.set(-8,18,9);scene.add(sun);
 const geo=[],mats=[],R=8.4;
 const make=(g,c,opt={})=>{geo.push(g);const mat=new T.MeshStandardMaterial({color:c,roughness:.54,metalness:.10,...opt});mats.push(mat);return new T.Mesh(g,mat)};
 const projectiles=Array.from({length:8},()=>{
  const m=make(new T.SphereGeometry(.245,12,8),0xffffff,{emissive:0x91d9ff});
  m.visible=false;scene.add(m);return m;
 });
 function cylinder(parent,rt,rb,h,c,y,opt){const m=make(new T.CylinderGeometry(rt,rb,h,96),c,opt);m.position.y=y;parent.add(m);return m}
 const body=cylinder(rink,R,R*.96,.52,'#609ebc',-.28,{roughness:.24,metalness:.25});
 cylinder(rink,R,R,.04,'#bcdce9',-.02,{roughness:.24,metalness:.18});
 cylinder(rink,R*.93,R*.88,.22,'#427f9f',-.65,{roughness:.28});
 function ring(parent,r,t,y,c,opt={}){const m=make(new T.TorusGeometry(r,t,8,96),c,opt);m.rotation.x=-Math.PI/2;m.position.y=y;parent.add(m);return m}
 const edge=ring(rink,R-.045,.045,.012,'#e6f9ff',{emissive:'#527c9f',emissiveIntensity:.3});
 const warning=ring(rink,R*.91,.035,.018,'#ffbd82',{emissive:'#c87f48',emissiveIntensity:0,transparent:true,opacity:0,depthWrite:false});warning.visible=false;
 ring(rink,R*.92,.022,.013,'#ddf0ff');ring(rink,R*.25,.026,.014,'#a1c4e1');ring(rink,R*.075,.024,.014,'#e8f7ff');
 // Inlaid fracture patterns scale with the legal ice boundary, never extra walkable pieces.
 const crack=make(new T.BoxGeometry(1,.009,.035),'#d5effb',{roughness:.4});
 function line(x,z,xx,zz){const m=crack.clone();m.position.set((x+xx)/2,.013,(z+zz)/2);m.scale.x=Math.hypot(xx-x,zz-z);m.rotation.y=-Math.atan2(zz-z,xx-x);rink.add(m)}
 for(let i=0;i<11;i++){const a=i*2*Math.PI/11;const p=(r,b)=>[Math.cos(a+b)*r,Math.sin(a+b)*r];const pts=[p(R*.985,0),p(R*.78,.075),p(R*.61,-.035),p(R*.39,.045)];for(let j=1;j<pts.length;j++)line(...pts[j-1],...pts[j]);line(...pts[1],...p(R*.94,.25));}
 const water=make(new T.PlaneGeometry(100,100),'#244e73',{roughness:.32,metalness:.27});water.rotation.x=-Math.PI/2;water.position.y=-1.15;scene.add(water);
 const bank=make(new T.DodecahedronGeometry(1),'#526d86'),snow=make(new T.DodecahedronGeometry(1),'#e0f2fb'),trunk=make(new T.CylinderGeometry(.12,.17,1.2,7),'#5b526a'),pine=make(new T.ConeGeometry(1,1.8,9),'#7a9eb4'),frost=make(new T.ConeGeometry(.87,.95,9),'#dbeef7'),gem=make(new T.OctahedronGeometry(.65),'#a68ddc',{emissive:'#5e4ba0',emissiveIntensity:.45});
 // All shoreline decorations are outside the starting playable circle.
 for(let i=0;i<18;i++){const a=i*Math.PI/9,rad=12.6+(i%4)*1.6,x=Math.cos(a)*rad,z=Math.sin(a)*rad,g=new T.Group();g.position.set(x,-1.08,z);scene.add(g);const b=bank.clone();b.scale.set(1.9,.9,1.6);b.position.y=.25;g.add(b);const n=snow.clone();n.scale.set(1.65,.34,1.35);n.position.y=.94;g.add(n);
  if(i%3===0){const m=gem.clone();m.position.y=1.7;m.scale.y=1.65;g.add(m);}else{const t=trunk.clone();t.position.y=1.5;g.add(t);for(let j=0;j<3;j++){const m=pine.clone(),f=frost.clone(),q=1-j*.22;m.scale.set(q,q,q);m.position.y=2+j*.72;f.scale.set(q,q,q);f.position.y=m.position.y+.33;g.add(m,f)}}}
 // Frozen amphitheatre: faceted ice walls and snow-capped exterior terraces.
 // All supports are beyond the starting radius and never part of the physics.
 const outerRows=[],snowRows=[],facetRows=[];
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a);
  outerRows.push([x*12.5,-1.12,z*12.5,2.65,.58,1.25,a]);
  snowRows.push([x*12.5,-.78,z*12.5,2.5,.13,1.12,a]);
  if(i%3===0){
   outerRows.push([x*15,-1.0,z*15,1.85,2.2,1.35,a]);
   snowRows.push([x*15,.15,z*15,1.9,.18,1.4,a]);
   facetRows.push([x*15.5,.88,z*15.5,.52,1.4,.45,a]);
  }
 }
 const architecture=[];
 function batch(rows,shape,color,name){
  const material=new T.MeshStandardMaterial({color,roughness:.46,metalness:.12}),mesh=new T.InstancedMesh(shape,material,rows.length),o=new T.Object3D();
  geo.push(shape);mats.push(material);mesh.name=name;
  rows.forEach(([x,y,z,w,h,d,ry],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
  mesh.computeBoundingSphere();scene.add(mesh);architecture.push(mesh);
 }
 batch(outerRows,new T.BoxGeometry(),'#42657d','Frozen shoreline terraces');
 batch(snowRows,new T.BoxGeometry(),'#d0e9f5','Snow terrace caps');
 batch(facetRows,new T.OctahedronGeometry(1),'#a5c5e1','Ice spires');
 const skidGeo=new T.PlaneGeometry(.07,.65),skidMat=new T.MeshBasicMaterial({color:'#f4fcff',transparent:true,opacity:.8,depthWrite:false});geo.push(skidGeo);mats.push(skidMat);
 const skids=Array.from({length:8},()=>{const g=new T.Group();scene.add(g);for(const x of [-.16,.16]){const m=new T.Mesh(skidGeo,skidMat);m.rotation.x=-Math.PI/2;m.position.set(x,.022,-.24);g.add(m)}g.visible=false;return g});
 const fitting=createHallAvatarFitting(T),audio=createIceAudio(),borrowed=new Map(),poses=new Map(),keys=new Set(),reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 const effects=createIceEffects(T,scene,{reduced}),reachTarget=new T.Vector3();let cameraDistance=0,lastAspect=0;
 let wasConnected=false,state=null,key='',gameId='',seq=0,lastSend=-Infinity,lastSignature='',received=0,lastFrame=0,jumpQueued=false,pushQueued=false,joy={x:0,z:0},touchRun=false;
 const own=()=>state?.ice?.players.find(p=>p.slot===state.you);
 const active=()=>state?.connected&&state.ice?.phase==='play'&&own()?.status==='active';
 function clear(){keys.clear();joy={x:0,z:0};touchRun=false;jumpQueued=pushQueued=false;}
 function vector(){let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.z,l=Math.max(1,Math.hypot(x,z));if(Math.hypot(x,z)<.1){x=0;z=0}return {x:x/l,z:z/l,run:touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 function send(t,force=false){if(!active())return;const v=vector(),sig=[v.x.toFixed(3),v.z.toFixed(3),v.run].join(':');if(!force&&!jumpQueued&&!pushQueued&&t-lastSend<90)return;if(!jumpQueued&&!pushQueued&&sig===lastSignature&&!v.x&&!v.z&&!force)return;const jump=jumpQueued,push=pushQueued;jumpQueued=pushQueued=false;lastSend=t;lastSignature=sig;input(gameId,++seq,v.x,v.z,v.run,jump,push,()=>{});}
 function jump(){if(!active()||!own()?.grounded)return;jumpQueued=true;send(performance.now(),true);}
 function push(){if(!active()||!own()?.grounded||icePushCooldown(own().pushReadyAt,state.ice.serverTime)>0)return;pushQueued=true;send(performance.now(),true);}
 function down(e){if(!active()||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(e.code==='Space'||e.code==='KeyE'){e.preventDefault();if(!e.repeat)(e.code==='Space'?jump:push)();return}if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){e.preventDefault();if(e.repeat)return;keys.add(e.code);send(performance.now(),true);}}
 function keyup(e){if(keys.delete(e.code))send(performance.now(),true);}
 function blur(){clear();send(performance.now(),true);}
 function shoot(e){if(active()&&e.button===0&&e.pointerType==='mouse'&&e.target.tagName==='CANVAS')push()}
 window.addEventListener('pointerdown',shoot);
 window.addEventListener('keydown',down);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
 function joystick(){const pad=el('div',null,'glass-stick ice-stick'),knob=el('i');pad.append(knob);let pointer=null;
  function apply(e,force=false){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.34),z=(e.clientY-r.top-r.height/2)/(r.height*.34),n=Math.max(1,Math.hypot(x,z));joy={x:x/n,z:z/n};knob.style.transform='translate('+joy.x*23+'px,'+joy.z*23+'px)';send(performance.now(),force);}
  pad.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);apply(e,true)};pad.onpointermove=e=>{if(pointer===e.pointerId)apply(e)};
  const stop=e=>{if(pointer!==e.pointerId)return;pointer=null;joy={x:0,z:0};knob.style.transform='none';send(performance.now(),true)};pad.onpointerup=stop;pad.onpointercancel=stop;pad.onlostpointercapture=stop;return pad;
 }
 const props=arenaProps(T,scene,true);
 function restore(){props.clear();impactFx.reset();audio.reset();effects.reset();fitting.clear();for(const g of skids)g.visible=false;for(const {pawn,parent,pos,rot,visible} of borrowed.values()){parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);pawn.visible=visible}borrowed.clear();poses.clear();clear();rink.scale.set(1,1,1);warning.visible=false;lastFrame=0;cameraDistance=0;lastAspect=0;delete host.dataset.lastPushAt;delete host.dataset.pushReach;}
 function update(s){const reconnect=!!s?.connected&&!wasConnected;wasConnected=!!s?.connected;state=s;received=performance.now();const r=s?.ice;host.hidden=!r;
  if(!r){if(gameId){restore();gameId='';key='';host.replaceChildren()}return}
  if(gameId!==r.id){restore();gameId=r.id;seq=0;lastSend=-Infinity;lastSignature='';key='';}
  if(!s.connected){audio.reset();effects.reset();for(const p of poses.values())p.pushStart=null;}
  else{
   if(reconnect){effects.reset();for(const p of r.players){const pose=poses.get(p.slot);if(pose){pose.seenPushAt=p.pushAt;pose.pushStart=null;}}}
   audio.update(r,s.you);
  }
  const p=own();if(!p)return;seq=Math.max(seq,p.inputSeq??0);const k=[r.id,r.phase,p.status,s.connected].join(':');if(k===key)return;key=k;clear();lastSignature='';host.replaceChildren();host.dataset.phase=r.phase;
  const head=el('div',null,'luck-heading'),title=el('div',null,'length-heading');title.append(el('small','KEKIP ARENA / BUZ PİSTİ'),el('h2','Buz Pistinde İtişme'));const sound=el('button',audio.enabled()?'Ses açık':'Ses kapalı','luck-sound ice-sound');sound.type='button';sound.setAttribute('aria-pressed',String(audio.enabled()));sound.onclick=()=>{audio.setEnabled(!audio.enabled());sound.textContent=audio.enabled()?'Ses açık':'Ses kapalı';sound.setAttribute('aria-pressed',String(audio.enabled()))};head.append(title,sound);host.append(head);
  if(r.phase!=='results'){const line=el('div',null,'glass-line');line.append(el('strong','75 sn','ice-timer glass-timer'),el('span','','ice-alive glass-progress'));host.append(line,el('p','','ice-status glass-status'));
   const stats=el('div',null,'ice-stats');stats.append(el('span','','ice-kills'),el('span','','ice-speed'));host.append(stats);const meter=el('div',null,'ice-meter');meter.append(el('i'));host.append(meter,el('small','','ice-radius'),el('div','','ice-cooldown'));
   if(r.phase==='play'&&p.status==='active'&&s.connected){const controls=el('div',null,'glass-controls ice-controls');controls.append(joystick());const buttons=el('div',null,'glass-actions'),run=el('button','KOŞ','glass-run ice-run'),j=el('button','ZIPLA','glass-jump ice-jump'),shove=el('button','İT / AT','ice-push');run.type=j.type=shove.type='button';run.setAttribute('aria-pressed','false');run.onclick=()=>{touchRun=!touchRun;run.setAttribute('aria-pressed',String(touchRun));send(performance.now(),true)};j.onclick=jump;shove.onclick=push;buttons.append(run,j,shove);controls.append(buttons);host.append(controls,el('small','Oklar · SHIFT · BOŞLUK · Sol tık · İt / kartopu','glass-note'));}
  }else{const list=el('div',null,'length-ranking');for(const [i,p] of r.ranking.entries()){const row=el('div',null,'length-result-row'+(i===0?' winner':'')+(p.slot===s.you?' own':''));row.append(el('b',p.rank+'. '+(p.slot===s.you?'Sen':seatName(state,p.slot))),el('span',p.kills+' eleme'));if(r.previewRewards)row.append(el('span','+'+((r.prizes??[60,45,30,15])[i]||0)+' KA','length-reward'));list.append(row)}host.append(list,el('small','Ana haritaya dönüş hazırlanıyor…','glass-note'));}
 }
 const impactFx=hallAction(T,scene,'ice');
 function render(renderer,t=performance.now()){impactFx.begin();const r=state?.ice;if(!r)return false;const dt=lastFrame?Math.min(.1,Math.max(0,(t-lastFrame)/1000)):0;lastFrame=t;send(t);
  const me=own();if(!me)return false;const now=r.serverTime+Math.max(0,performance.now()-received),ratio=r.radius/R;
  projectiles.forEach((mesh,i)=>{
   const ball=r.balls?.[i];mesh.visible=!!ball;
   if(ball)mesh.position.set(ball.x,.77,ball.z);
  });
  if(state.connected)effects.update(r,t);rink.scale.set(ratio,1,ratio);
  const risk=iceEdgeDanger(me,r.radius);warning.visible=risk>.05&&state.connected;warning.material.opacity=risk*.8;warning.material.emissiveIntensity=risk*.7;
  host.dataset.edgeRisk=risk>.7?'high':risk>.2?'near':'clear';edge.material.emissive.set(r.stage==='shrink'?'#bb8058':'#527c9f');edge.material.emissiveIntensity=r.stage==='shrink'?(reduced?.65:.7+.22*Math.sin(t*.006)):.3;
  host.dataset.stage=r.stage;host.dataset.radius=String(r.radius);const timer=host.querySelector('.ice-timer');if(timer)timer.textContent=Math.max(0,Math.ceil(((r.phase==='countdown'?r.startsAt:r.endsAt)-now)/1000))+' sn';
  const alive=host.querySelector('.ice-alive');if(alive)alive.textContent=r.players.filter(p=>p.status==='active').length+'/'+r.players.length+' hayatta';
  const status=host.querySelector('.ice-status');if(status)status.textContent=!state.connected?'Bağlantı bekleniyor':r.phase==='countdown'?'Hazır ol!':me.status==='eliminated'?'Elendin · Kalanları izle':risk>.7?'KENAR · Ters yöne basarak frenle':me.contactAt!=null&&now-me.contactAt<620?'Temas · Yönünü düzelt':r.stage==='shrink'?'BUZ KÜÇÜLÜYOR · MERKEZE DÖN':(me.clashAt!=null&&now-me.clashAt<900?'ÇARPIŞMA!':'Hızını kontrol et, rakiplerini it');
  const kills=host.querySelector('.ice-kills');if(kills)kills.textContent='Eleme: '+me.kills;const speed=host.querySelector('.ice-speed');if(speed)speed.textContent='Hız: '+me.speed.toFixed(1);
  const meter=host.querySelector('.ice-meter i');if(meter)meter.style.width=ratio*ratio*100+'%';const label=host.querySelector('.ice-radius');if(label)label.textContent='Kalan buz alanı: %'+Math.round(ratio*ratio*100);
  const left=icePushCooldown(me.pushReadyAt,r.serverTime),cooldown=host.querySelector('.ice-cooldown');if(cooldown)cooldown.textContent=!Number.isFinite(left)?'İtme bekleniyor':left>0?'İtme: '+(left/1000).toFixed(1)+' sn':'İtme hazır · E';const j=host.querySelector('.ice-jump'),shove=host.querySelector('.ice-push');if(j)j.disabled=!me.grounded;if(shove){shove.disabled=!me.grounded||left>0;shove.textContent=Number.isFinite(left)?left>0?(left/1000).toFixed(1)+' sn':'İT':'—';shove.dataset.ready=String(me.grounded&&left===0)}
  for(const p of r.players){const pawn=getPawn?.(p.slot);if(!pawn)continue;const actor=getActor?.(p.slot);
   if(!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone(),visible:pawn.visible});scene.add(pawn);}
   if(actor)fitting.fit(p.slot,pawn,actor);
   const prior=poses.get(p.slot),old=prior??p,blend=1-Math.exp(-dt*20),x=old.x+(p.x-old.x)*blend,z=old.z+(p.z-old.z)*blend,y=old.y+(p.y-old.y)*blend;
   const falling=p.status==='eliminated',fallAge=falling&&Number.isFinite(p.eliminatedMs)?Math.max(0,Math.min(2,(now-r.startsAt-p.eliminatedMs)/1000)):0,fallAt=falling?t-fallAge*1000:null,fallY=falling?Math.min(y,-Math.min(10,fallAge**2*7)):y;
   // Latch a new authoritative shove on its first rendered frame, not on a wall-clock estimate.
   // A short event must still be visible after a slow frame or a delayed snapshot.
   const newPush=state.connected&&!!prior&&Number.isFinite(p.pushAt)&&p.pushAt!==old.seenPushAt;
   const pushStart=!state.connected?null:newPush?(r.serverTime>=p.pushAt&&r.serverTime-p.pushAt<=450?t:null):(old.pushStart??null);
   const landing=landingTransition(prior,p,t);poses.set(p.slot,{x,y,z,fallAt,seenPushAt:p.pushAt,pushStart,grounded:p.grounded,status:p.status,landAt:landing.landAt});pawn.position.set(x,fallY+.025,z);pawn.visible=fallY>-8;impactFx.ground(p.slot,pawn,.025,p.grounded&&p.status==='active');
   const moving=!falling&&p.grounded&&p.speed>.2,heading=p.heading,velocityHeading=Math.atan2(p.vx,p.vz),alignment=(Math.sin(heading)*p.vx+Math.cos(heading)*p.vz)/Math.max(.001,p.speed),sliding=moving&&p.speed>1.25&&alignment<.55,mode=moving&&!sliding?(p.speed>4.8?'run':'walk'):'idle';
   const pushAge=pushStart===null?Infinity:Math.max(0,t-pushStart),pushing=!falling&&p.grounded&&pushAge<390,pushWeight=pushing?Math.sin(Math.PI*Math.min(1,(pushAge+35)/425)):0;
   const skid=skids[p.slot];skid.visible=state.connected&&!reduced&&moving&&p.speed>1.7&&Math.hypot(x,z)<r.radius-.2;skid.position.set(x,0,z);skid.rotation.y=Math.atan2(p.vx,p.vz);skid.scale.set(1,1,Math.min(1.8,.55+p.speed*.12));
   const shove=!reduced&&state.connected&&r.players.find(q=>q.pushTarget===p.slot&&q.pushAt!=null&&r.serverTime>=q.pushAt&&r.serverTime-q.pushAt<460);
   const clash=!reduced&&state.connected&&p.clashAt!=null&&now>=p.clashAt&&now-p.clashAt<500;
   const contactAge=now-(p.contactAt??-Infinity);
   const checked=state.connected&&!reduced&&contactAge>=0&&contactAge<410;
   const stagger=checked&&!shove&&!clash?.72*Math.sin(Math.PI*contactAge/410):clash?Math.sin(Math.PI*(now-p.clashAt)/500):shove?Math.sin(Math.PI*Math.min(1,(r.serverTime-shove.pushAt+Math.max(0,t-received))/460)):0;
   props.pose(p,x,fallY,z,pushWeight,heading);
   impactFx.contact(p.slot,pawn,falling?Math.max(0,1-fallAge*2):stagger);
   const slideLean=stagger*.27+(sliding?Math.min(.16,p.speed*.022):0);const pushLean=pushing?.14*pushWeight:0;pawn.rotation.set(falling?.35:Math.cos(heading)*pushLean-Math.cos(velocityHeading)*slideLean,actor?0:heading,-Math.sin(heading)*pushLean+Math.sin(velocityHeading)*slideLean);if(actor){const air=falling?{kind:'fall',progress:Math.min(1,-fallY/4)}:!p.grounded?{kind:'jump',progress:p.jumpProgress}:pushing?null:landing.air;actor.update({dt,mode,heading,speed:moving?p.speed:0,air,choreography:{...(checked&&!pushing?{clip:'slip',progress:contactAge/410}:{}),action:clash||shove?'shock':'push',force:reduced?0:clash||shove?stagger:pushWeight,brace:reduced?0:Math.max(stagger,pushing?pushWeight:sliding?.54:0)}});if(pushWeight>0){reachTarget.set(x+Math.sin(heading)*.82,fallY+1.17,z+Math.cos(heading)*.82);const reached=actor.reach?.(reachTarget,pushWeight*.96)===true;if(p.slot===state.you){host.dataset.lastPushAt=String(p.pushAt);host.dataset.pushReach=String(reached);}}if(p.slot===state.you)host.dataset.pose=air?.kind??(pushing?'push':sliding?'slip':mode);}
  }
  renderer.getSize(size);const aspect=size.x/Math.max(1,size.y),{mobile,fov,distance}=iceCameraFrame(aspect,r.radius);// Match contrast across phone and desktop camera distances.
  scene.fog.density=.30/distance;
  camera.aspect=aspect;camera.fov=fov;
  if(!cameraDistance||Math.abs(lastAspect-aspect)>.1||reduced)cameraDistance=distance;else cameraDistance+=(distance-cameraDistance)*(1-Math.exp(-dt*4));lastAspect=aspect;
  camera.position.set(0,cameraDistance*.84,cameraDistance*.66);camera.lookAt(0,-.22,0);camera.clearViewOffset();camera.updateProjectionMatrix();host.dataset.cameraMode=mobile?'portrait':'desktop';(animateSet??=decorate(T,scene,'ice'))(performance.now());impactFx.draw();renderer.render(scene,camera);return true;
 }
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'ice'))(performance.now());return scene
 },dispose(){engraving.dispose();props.dispose();restore();impactFx.dispose();animateSet?.dispose?.();window.removeEventListener('pointerdown',shoot);window.removeEventListener('keydown',down);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);audio.dispose();effects.dispose();for(const b of architecture){b.removeFromParent();b.dispose()}geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren()}};
}
