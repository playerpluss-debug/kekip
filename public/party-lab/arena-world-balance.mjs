import {inlay as paintDisk} from './arcade-art.mjs?v=arc3';
import {arenaProps} from './crown-arena-props.mjs';
import {hallAction} from './crown-hall-action.mjs?v=tide2';
import {seatName} from './crown-names.mjs';
import {landingTransition} from './crown-hall-transitions.mjs?v=1';
import {decorate} from './kekipoly-stage.mjs?v=arc3';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {createBalanceAudio} from './arena-world-balance-audio.mjs?v=assets2';
import {createLuckReactions} from './arena-world-luck-reactions.mjs?v=1';
// All floor coordinates and tilt angles come from the authoritative engine.
export function balanceFallAge(serverTime,startsAt,eliminatedMs){
 if(![serverTime,startsAt,eliminatedMs].every(Number.isFinite))return 0;
 return Math.max(0,Math.min(2,(serverTime-startsAt-eliminatedMs)/1000));
}
export function balanceEdgeRisk(angle,downhillX,downhillZ){
 const tilt=Math.hypot(downhillX,downhillZ);
 if(!Number.isFinite(tilt)||tilt<.045)return 0;
 const dot=(Math.sin(angle)*downhillX+Math.cos(angle)*downhillZ)/tilt;
 return Math.max(0,dot)*Math.min(1,(tilt-.045)/.40);
}
// Full-disk framing with room for edge controls; retain world-aligned movement axes.
export function balanceCameraFrame(aspect){
 const a=Number.isFinite(aspect)?Math.max(.35,Math.min(3,aspect)):1.6;
 const mobile=a<.85,fov=mobile?50:42;
 const distance=Math.max(19.5,8.65/Math.tan(fov*Math.PI/360)/Math.min(1,a));
 return {mobile,fov,distance};
}
export function createBalanceHall(T,{host,input,getPawn,getActor}){
 let animateSet;const scene=new T.Scene(),audio=createBalanceAudio(),reactions=createLuckReactions(T),reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;scene.background=new T.Color('#261f45');scene.fog=new T.FogExp2('#261f45',.022);
 const camera=new T.PerspectiveCamera(42,1,.1,120),size=new T.Vector2(),disk=new T.Group(),normal=new T.Vector3(),up=new T.Vector3(0,1,0),target=new T.Quaternion();scene.add(disk);const engraving=paintDisk(T,disk,'balance',14.2,14.2,0,.006,0);
 scene.add(new T.HemisphereLight(0xf3e6de,0x332844,1.85));const sun=new T.DirectionalLight(0xffcf91,2.9);sun.position.set(-7,15,10);scene.add(sun);
 const geo=[],mats=[],R=7.2,make=(g,c,opt={})=>{const m=new T.MeshStandardMaterial({color:c,roughness:.55,metalness:.14,...opt});geo.push(g);mats.push(m);return new T.Mesh(g,m)};
 const cylinder=(parent,rt,rb,h,color,y,opts)=>{const m=make(new T.CylinderGeometry(rt,rb,h,80),color,opts);m.position.y=y;parent.add(m);return m};
 cylinder(disk,R,6.82,.65,'#554354',-.36);cylinder(disk,6.82,5.6,.44,'#332a41',-.86);cylinder(disk,R,R,.075,'#79717f',-.0375);
 function ring(parent,r,t,y,color,opt={}){const m=make(new T.TorusGeometry(r,t,8,96),color,opt);m.rotation.x=-Math.PI/2;m.position.y=y;parent.add(m);return m}
 const dangerRing=ring(disk,7.05,.032,.016,'#d3a078',{emissive:'#c07c37',emissiveIntensity:0});dangerRing.visible=false;
 const rim=ring(disk,R-.045,.048,-.015,'#d7b477',{metalness:.55});ring(disk,6.75,.028,.012,'#c5a0dc');ring(disk,2.05,.025,.014,'#dfbf81');ring(disk,.72,.025,.014,'#ddbf87');
 // Flat radial inlays, not physical obstacles.
 const inlay=make(new T.BoxGeometry(.035,.012,4.55),'#c4ac8c');
 for(let i=0;i<12;i++){const a=i*Math.PI/6,m=inlay.clone();m.position.set(Math.sin(a)*4.38,.012,Math.cos(a)*4.38);m.rotation.y=a;disk.add(m)}
 // Continuous server-driven warning markers lie flush with the disk surface.
 const edgeGeo=new T.BoxGeometry(.34,.015,.16),edgeMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.7,metalness:.16});geo.push(edgeGeo);mats.push(edgeMat);
 const edgeMarks=new T.InstancedMesh(edgeGeo,edgeMat,24),edgeDummy=new T.Object3D(),edgeColor=new T.Color(),edgeCold=new T.Color('#ae8ac8'),edgeHot=new T.Color('#ff9862');edgeMarks.name='Downhill warning inlay';disk.add(edgeMarks);
 for(let i=0;i<24;i++){const a=i*Math.PI/12;edgeDummy.position.set(Math.sin(a)*6.92,.019,Math.cos(a)*6.92);edgeDummy.rotation.set(0,a,0);edgeDummy.updateMatrix();edgeMarks.setMatrixAt(i,edgeDummy.matrix);edgeMarks.setColorAt(i,edgeCold)}edgeMarks.computeBoundingSphere();
 let lastSlopeX=NaN,lastSlopeZ=NaN;
 const jewel=make(new T.OctahedronGeometry(.22),'#b49bea',{emissive:'#6944af',emissiveIntensity:.7});
 for(let i=0;i<16;i++){const a=i*Math.PI/8,m=jewel.clone();m.position.set(Math.cos(a)*6.9,-.42,Math.sin(a)*6.9);m.scale.y=1.25;disk.add(m)}
 // The perimeter weights track the authoritative slope without affecting collisions.
 const weights=Array.from({length:6},(_,i)=>{
  const m=make(new T.DodecahedronGeometry(.46),'#edb679',{metalness:.52,roughness:.35});
  const a=i*Math.PI/3;m.position.set(8.35*Math.sin(a),-.8,8.35*Math.cos(a));scene.add(m);return m;
 });
 const core=make(new T.OctahedronGeometry(1.65),'#ac8ada',{emissive:'#7b42ba',emissiveIntensity:.7});core.position.y=-2.55;scene.add(core);
 ring(scene,2.05,.065,-2.55,'#bd9de0',{emissive:'#6e4399',emissiveIntensity:.7});ring(scene,3.2,.05,-3.3,'#a27db7',{emissive:'#744b9d',emissiveIntensity:.4});
 const rock=make(new T.DodecahedronGeometry(1),'#49365f'),crystal=make(new T.OctahedronGeometry(.7),'#936dd0',{emissive:'#603799',emissiveIntensity:.5});
 for(let i=0;i<12;i++){const a=i*Math.PI/6,rad=11+(i%3)*1.9,m=rock.clone(),g=crystal.clone();m.position.set(Math.cos(a)*rad,-5.5-i%3,Math.sin(a)*rad);m.scale.set(1.7,2.3,1.5);m.rotation.set(.2,a,.25);g.position.copy(m.position);g.position.y+=2.1;g.scale.y=1.7;scene.add(m,g)}
 // Short surface streaks below the feet, shared geometry and material.
 const skidGeo=new T.PlaneGeometry(.065,.45),skidMat=new T.MeshBasicMaterial({color:'#e6cef6',transparent:true,opacity:.55,depthWrite:false});geo.push(skidGeo);mats.push(skidMat);
 const skids=Array.from({length:8},()=>{const g=new T.Group();disk.add(g);for(const x of [-.14,.14]){const m=new T.Mesh(skidGeo,skidMat);m.rotation.x=-Math.PI/2;m.position.set(x,.028,-.18);g.add(m)}g.visible=false;return g});
 const floor=make(new T.PlaneGeometry(80,80),'#30203f');floor.rotation.x=-Math.PI/2;floor.position.y=-13;scene.add(floor);
 // The rotating mechanism is purely decorative and entirely below the
 // playing surface. Shared instance groups avoid additional asset downloads.
 const metalRows=[],trimRows=[];
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,x=Math.sin(a),z=Math.cos(a);
  metalRows.push([x*6.55,-.56,z*6.55,.28,.34,.68,a]);
  trimRows.push([x*6.92,-.25,z*6.92,.19,.13,.32,a]);
 }
 const mechanical=[];
 const mount=(parent,rows,color,name)=>{
  const shape=new T.BoxGeometry(),material=new T.MeshStandardMaterial({color,roughness:.5,metalness:.35}),batch=new T.InstancedMesh(shape,material,rows.length),o=new T.Object3D();
  geo.push(shape);mats.push(material);batch.name=name;
  rows.forEach(([x,y,z,w,h,d,ry],i)=>{o.position.set(x,y,z);o.rotation.set(0,ry,0);o.scale.set(w,h,d);o.updateMatrix();batch.setMatrixAt(i,o.matrix);});
  batch.computeBoundingSphere();parent.add(batch);mechanical.push(batch);return batch;
 };
 mount(disk,metalRows,'#493b52','Platform mechanical segments');mount(disk,trimRows,'#d4a971','Brass rim details');
 const pillars=[];
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,x=Math.sin(a)*10.6,z=Math.cos(a)*10.6;
  pillars.push([x,-5.2,z,.56,3.3,.72,a],[x,-3.48,z,.90,.22,.90,a]);
 }
 mount(scene,pillars,'#6b596c','Suspended machine supports');
 ring(scene,5.9,.115,-2.35,'#766379',{metalness:.5});
 ring(scene,5.9,.045,-2.12,'#cda87c',{metalness:.4});
 ring(scene,8.95,.11,-3.1,'#574761',{metalness:.25});
 const fallPoint=new T.Vector3(),fitting=createHallAvatarFitting(T),borrowed=new Map(),poses=new Map(),keys=new Set();
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 let state=null,key='',gameId='',seq=0,lastSend=-Infinity,lastSignature='',received=0,lastFrame=0,jumpQueued=false,joy={x:0,z:0},touchRun=false;
 const own=()=>state?.balance?.players.find(p=>p.slot===state.you);
 const active=()=>state?.connected&&state.balance?.phase==='play'&&own()?.status==='active';
 function clear(){keys.clear();joy={x:0,z:0};touchRun=false;jumpQueued=false;}
 function vector(){let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.z,l=Math.max(1,Math.hypot(x,z));if(Math.hypot(x,z)<.1){x=0;z=0}return {x:x/l,z:z/l,run:touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 function send(t,force=false){if(!active())return;const v=vector(),sig=[v.x.toFixed(3),v.z.toFixed(3),v.run].join(':');if(!force&&!jumpQueued&&t-lastSend<90)return;if(!jumpQueued&&sig===lastSignature&&!v.x&&!v.z&&!force)return;const jump=jumpQueued;jumpQueued=false;lastSend=t;lastSignature=sig;input(gameId,++seq,v.x,v.z,v.run,jump,()=>{});}
 function jump(){if(!active()||!own()?.grounded)return;jumpQueued=true;send(performance.now(),true);}
 function down(e){if(!active()||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();return}if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){e.preventDefault();if(e.repeat)return;keys.add(e.code);send(performance.now(),true);}}
 function keyup(e){if(keys.delete(e.code))send(performance.now(),true);}
 function blur(){clear();send(performance.now(),true);}
 window.addEventListener('keydown',down);window.addEventListener('keyup',keyup);window.addEventListener('blur',blur);
 function joystick(){const pad=el('div',null,'glass-stick balance-stick'),knob=el('i');pad.append(knob);let pointer=null;
  function apply(e,force=false){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.34),z=(e.clientY-r.top-r.height/2)/(r.height*.34),n=Math.max(1,Math.hypot(x,z));joy={x:x/n,z:z/n};knob.style.transform='translate('+joy.x*23+'px,'+joy.z*23+'px)';send(performance.now(),force);}
  pad.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);apply(e,true)};pad.onpointermove=e=>{if(pointer===e.pointerId)apply(e)};
  const stop=e=>{if(pointer!==e.pointerId)return;pointer=null;joy={x:0,z:0};knob.style.transform='none';send(performance.now(),true)};pad.onpointerup=stop;pad.onpointercancel=stop;pad.onlostpointercapture=stop;return pad;
 }
 const props=arenaProps(T,disk,false);
 function restore(){props.clear();impactFx.reset();for(const wave of waves)wave.visible=false;audio.reset();reactions.clear();lastSlopeX=lastSlopeZ=NaN;for(const g of skids)g.visible=false;dangerRing.visible=false;fitting.clear();for(const {pawn,parent,pos,rot,visible} of borrowed.values()){parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);pawn.visible=visible}borrowed.clear();poses.clear();clear();disk.quaternion.identity();lastFrame=0;}
 function update(s){state=s;received=performance.now();const r=s?.balance;host.hidden=!r;
  if(!r){if(gameId){restore();gameId='';key='';host.replaceChildren()}return}
  if(gameId!==r.id){restore();gameId=r.id;seq=0;lastSend=-Infinity;lastSignature='';key='';}
  if(!s.connected)audio.reset();else audio.update(r,s.you);const p=own();if(!p)return;seq=Math.max(seq,p.inputSeq??0);const k=[r.id,r.phase,p.status,s.connected].join(':');if(k===key)return;key=k;clear();lastSignature='';host.replaceChildren();host.dataset.phase=r.phase;
  const head=el('div',null,'luck-heading'),title=el('div',null,'length-heading');title.append(el('small','KEKIP ARENA / DENGE SAVAŞI'),el('h2','Denge Savaşı'));const sound=el('button',audio.enabled()?'Ses açık':'Ses kapalı','luck-sound balance-sound');sound.type='button';sound.setAttribute('aria-pressed',String(audio.enabled()));sound.onclick=()=>{audio.setEnabled(!audio.enabled());sound.textContent=audio.enabled()?'Ses açık':'Ses kapalı';sound.setAttribute('aria-pressed',String(audio.enabled()))};head.append(title,sound);host.append(head);
  if(r.phase!=='results'){const line=el('div',null,'glass-line');line.append(el('strong','75 sn','balance-timer glass-timer'),el('span','','balance-alive glass-progress'));host.append(line,el('p','','balance-status glass-status'));const meter=el('div',null,'balance-meter');meter.append(el('i'));host.append(meter,el('small','','balance-angle'),el('p','','balance-slip'));
   if(r.phase==='play'&&p.status==='active'&&s.connected){const controls=el('div',null,'glass-controls balance-controls');controls.append(joystick());const buttons=el('div',null,'glass-actions'),run=el('button','KOŞ','glass-run balance-run'),j=el('button','ZIPLA','glass-jump balance-jump');run.type=j.type='button';run.setAttribute('aria-pressed','false');run.onclick=()=>{touchRun=!touchRun;run.setAttribute('aria-pressed',String(touchRun));send(performance.now(),true)};j.onclick=jump;buttons.append(run,j);controls.append(buttons);host.append(controls,el('small','Oklar · SHIFT · BOŞLUK','glass-note'));}
  }else{const list=el('div',null,'length-ranking');for(const [i,p] of r.ranking.entries()){const row=el('div',null,'length-result-row'+(i===0?' winner':'')+(p.slot===s.you?' own':''));row.append(el('b',p.rank+'. '+(p.slot===s.you?'Sen':seatName(state,p.slot))),el('span',p.status==='winner'?'Kazanan':p.eliminatedMs===null?'Hayatta':(p.eliminatedMs/1000).toFixed(1)+' sn'));if(r.previewRewards)row.append(el('span','+'+((r.prizes??[60,45,30,15])[i]||0)+' KA','length-reward'));list.append(row)}host.append(list,el('small','Ana haritaya dönüş hazırlanıyor…','glass-note'));}
 }
 const waveGeometry=new T.RingGeometry(.91,1,40);
 const waveMaterial=new T.MeshBasicMaterial({color:'#ffe097',side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false});
 const waves=Array.from({length:8},()=>{
  const ring=new T.Mesh(waveGeometry,waveMaterial);ring.rotation.x=-Math.PI/2;ring.visible=false;disk.add(ring);return ring;
 });
 const impactFx=hallAction(T,scene,'balance');
 function render(renderer,t=performance.now()){impactFx.begin();const r=state?.balance;if(!r)return false;const dt=lastFrame?Math.min(.1,Math.max(0,(t-lastFrame)/1000)):0;lastFrame=t;send(t);
  const me=own();if(!me)return false;const now=r.serverTime+Math.max(0,performance.now()-received),angle=Math.hypot(r.downhillX,r.downhillZ),factor=angle>1e-7?Math.sin(angle)/angle:1;
  for(const m of weights){
   const slope=(m.position.x*r.downhillX+m.position.z*r.downhillZ)/8.35;
   m.position.y=-.85-Math.max(-.7,Math.min(.7,slope*3));m.rotation.z=slope*2;
  }
  normal.set(r.downhillX*factor,Math.cos(angle),r.downhillZ*factor).normalize();target.setFromUnitVectors(up,normal);disk.quaternion.slerp(target,reduced?1:1-Math.exp(-dt*15));core.rotation.y=reduced?0:t*.0004;
  if(!Number.isFinite(lastSlopeX)||Math.abs(r.downhillX-lastSlopeX)+Math.abs(r.downhillZ-lastSlopeZ)>.008){
   for(let i=0;i<24;i++){edgeColor.copy(edgeCold).lerp(edgeHot,balanceEdgeRisk(i*Math.PI/12,r.downhillX,r.downhillZ));edgeMarks.setColorAt(i,edgeColor)}edgeMarks.instanceColor.needsUpdate=true;lastSlopeX=r.downhillX;lastSlopeZ=r.downhillZ;
  }rim.material.emissive.set(r.stage==='final'?'#a95f22':'#463056');rim.material.emissiveIntensity=r.stage==='final'?.65:.15;dangerRing.visible=r.stage==='final';dangerRing.material.emissiveIntensity=r.stage==='final'?(reduced?.6:.65+.28*Math.sin(t*.005)):0;core.material.emissiveIntensity=r.stage==='final'?(reduced?.8:.9+.25*Math.sin(t*.004)):.7;
  host.dataset.stage=r.stage;host.dataset.tilt=String(angle);const timer=host.querySelector('.balance-timer');if(timer)timer.textContent=Math.max(0,Math.ceil(((r.phase==='countdown'?r.startsAt:r.endsAt)-now)/1000))+' sn';
  const alive=host.querySelector('.balance-alive');if(alive)alive.textContent=r.players.filter(p=>p.status==='active').length+'/'+r.players.length+' hayatta';
  const status=host.querySelector('.balance-status');if(status)status.textContent=!state.connected?'Bağlantı bekleniyor':r.phase==='countdown'?'Hazır ol!':me.status==='eliminated'?'Elendin · Kalanları izle':r.stage==='grace'?'Başlangıç koruması':me.staggerAt!=null&&now-me.staggerAt<700?'Darbe aldın · Dengeyi topla':r.stage==='final'?'SON 20 SANİYE · DENGEYİ KORU':(me.waveAt==null||now-me.waveAt>=3000?'İniş dalgası hazır':'Dalga · '+Math.ceil((3000-now+me.waveAt)/1000)+' sn');
  const slip=host.querySelector('.balance-slip');if(slip){const sliding=me.status==='active'&&(me.slip??0)>.25;const directions=[];if(Math.abs(r.downhillX)>.045)directions.push(r.downhillX>0?'←':'→');if(Math.abs(r.downhillZ)>.045)directions.push(r.downhillZ>0?'↑':'↓');slip.textContent=sliding?'KAYIYORSUN · '+(directions.join(' ')||'MERKEZE DÖN'):'';slip.hidden=!sliding;}host.dataset.slip=String(me.slip??0);
  const meter=host.querySelector('.balance-meter i');if(meter)meter.style.width=Math.min(100,angle/.68*100)+'%';const label=host.querySelector('.balance-angle');if(label)label.textContent='Platform eğimi: '+Math.round(angle*180/Math.PI)+'°';const j=host.querySelector('.balance-jump');if(j)j.disabled=!me.grounded;
  for(const p of r.players){const pawn=getPawn?.(p.slot);if(!pawn)continue;const actor=getActor?.(p.slot);
   if(!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone(),visible:pawn.visible});disk.add(pawn);if(actor)fitting.fit(p.slot,pawn,actor);}
   if(actor)fitting.fit(p.slot,pawn,actor);
   reactions.restore(p.slot);const old=poses.get(p.slot)??p,blend=1-Math.exp(-dt*20),x=old.x+(p.x-old.x)*blend,z=old.z+(p.z-old.z)*blend,y=old.y+(p.y-old.y)*blend;
   const falling=p.status==='eliminated',fallAge=falling?balanceFallAge(now,r.startsAt,p.eliminatedMs):0,fallAt=falling?t-fallAge*1000:null,fallY=falling?Math.min(y,-Math.min(10,fallAge**2*7)):y;
   // Detach once at the lip: a falling body travels down the world, not with the moving disk.
   let fallOrigin=old.fallOrigin??null;
   if(falling){if(!fallOrigin){disk.updateWorldMatrix(true,false);fallPoint.set(x,0,z);disk.localToWorld(fallPoint);fallOrigin=fallPoint.clone();scene.add(pawn);}const radial=Math.hypot(x,z)||1,drift=reduced?0:Math.min(.85,fallAge*.9);pawn.position.set(fallOrigin.x+x/radial*drift,fallOrigin.y+fallY+.025,fallOrigin.z+z/radial*drift);}
   else{if(pawn.parent!==disk)disk.add(pawn);pawn.position.set(x,y+.025,z);impactFx.ground(p.slot,pawn,.024,p.grounded);}
   const ring=waves[p.slot],age=p.waveAt==null?Infinity:now-p.waveAt;
   ring.visible=!reduced&&state.connected&&age>=0&&age<420;
   if(ring.visible){
    if(ring.userData.at!==p.waveAt){ring.userData.at=p.waveAt;ring.position.set(x,.09,z)}
    ring.scale.setScalar(.25+2.9*age/420);
   }
   const bumpAt=!reduced&&p.staggerAt!=null&&p.staggerAt!==old.staggerAt&&now-p.staggerAt<420?t:!reduced&&p.grounded&&Math.abs((old.speed??p.speed)-p.speed)>1.2&&r.players.some(q=>q!==p&&Math.hypot(q.x-p.x,q.z-p.z)<1.34)?t:old.bumpAt;
   const bump=bumpAt?Math.sin(Math.PI*Math.min(1,(t-bumpAt)/380)):0;
   const landing=landingTransition(old,p,t);poses.set(p.slot,{x,y,z,fallAt,fallOrigin,bumpAt,staggerAt:p.staggerAt,speed:p.speed,grounded:p.grounded,status:p.status,landAt:landing.landAt});pawn.visible=fallY>-8;const moving=p.status==='active'&&p.grounded&&p.speed>.15,mode=moving?(p.speed>4.25?'run':'walk'):'idle';
   props.pose(p,x,y,z,reduced?0:Math.max(0,1-age/400));
   impactFx.contact(p.slot,pawn,falling?Math.max(0,1-fallAge*2):bump);
   const sliding=p.status==='active'&&p.grounded?(p.slip??0):0;const slope=angle>1e-6?Math.atan2(r.downhillX,r.downhillZ):0,lean=sliding*.20+bump*.16;pawn.rotation.set(falling?(reduced?0:Math.min(.8,.20+fallAge*.65)):-Math.cos(slope)*lean,actor?0:p.heading,Math.sin(slope)*lean);const skid=skids[p.slot];skid.visible=state.connected&&!reduced&&sliding>.25;skid.position.set(x,0,z);skid.rotation.y=slope;skid.scale.set(1,1,.65+sliding*1.5);if(actor){const air=p.status==='eliminated'?{kind:'fall',progress:Math.min(1,-fallY/4)}:!p.grounded?{kind:'jump',progress:p.jumpProgress}:landing.air;actor.update({dt,mode:sliding>.4?'idle':mode,heading:p.heading,speed:moving?p.speed:0,air,choreography:{...(bump>0&&!reduced?{clip:'slip',progress:(t-bumpAt)/380}:{}),action:'shock',force:reduced?0:Math.min(1,bump+sliding*.35),brace:reduced?0:Math.min(1,sliding*1.5+bump)}});if(!air&&sliding>.2)reactions.apply(p.slot,actor,'safe',Math.min(.55,sliding*.65),p.heading);if(p.slot===state.you){host.dataset.pose=air?.kind??(sliding>.4?'slip':mode);host.dataset.fallSpace=falling?'world':'platform';}}
  }
  renderer.getSize(size);const aspect=size.x/Math.max(1,size.y),{mobile,fov,distance}=balanceCameraFrame(aspect);// Match contrast across phone and desktop camera distances.
  scene.fog.density=.30/distance;
  camera.aspect=aspect;camera.fov=fov;
  // The new edge HUD leaves the whole arena available. No sideways camera shift.
  camera.position.set(0,distance*.83,distance*.66);camera.lookAt(0,-.45,0);camera.clearViewOffset();camera.updateProjectionMatrix();host.dataset.cameraMode=mobile?'portrait':'desktop';(animateSet??=decorate(T,scene,'balance'))(performance.now());impactFx.draw();renderer.render(scene,camera);return true;
 }
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'balance'))(performance.now());return scene
 },dispose(){engraving.dispose();props.dispose();restore();impactFx.dispose();waveGeometry.dispose();waveMaterial.dispose();animateSet?.dispose?.();window.removeEventListener('keydown',down);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',blur);audio.dispose();disk.remove(edgeMarks);edgeMarks.dispose();for(const b of mechanical){b.removeFromParent();b.dispose()}geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren()}};
}
