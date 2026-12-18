import {hallAction} from './crown-hall-action.mjs?v=tide2';
import {seatName} from './crown-names.mjs';
import {decorate,sharpCanvas,sharpTexture} from './kekipoly-stage.mjs?v=atelier2';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {fitPortraitFrame,measuredHallViewport} from './arena-world-hall-camera.mjs?v=atelier2';
import {createLuckReactions,createLuckVisualClock} from './arena-world-luck-reactions.mjs?v=2';
import {createLuckAudio} from './arena-world-luck-audio.mjs?v=assets2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
export function luckNearest(r){
 if(!r||!Number.isFinite(r.position?.x)||!Number.isFinite(r.position?.z)||!Array.isArray(r.buttons))return null;
 return r.buttons.filter(b=>b.state==='available').map(b=>({...b,d:Math.hypot(r.position.x-b.x,r.position.z-b.z)})).filter(b=>b.d<=1.55).sort((a,b)=>a.d-b.d||a.index-b.index)[0]??null;
}
// Clicking a different or remote pillar must not silently press the nearest one.
export function luckWorldChoice(r,index){
 return Number.isInteger(index)&&luckNearest(r)?.index===index?index:null;
}
export function luckRevealBurst(kind,elapsed){
 if(!['safe','red'].includes(kind)||!Number.isFinite(elapsed)||elapsed<0||elapsed>=900)return null;
 const u=elapsed/900;
 return {u,spread:kind==='safe'?1.1:1.8,scale:Math.sin(Math.PI*u),color:kind==='safe'?'#9be6b1':'#ffae81'};
}
export function luckFreshReveal(prior,next,connected,wasConnected){
 if(!connected||!wasConnected||!prior||!next||prior.id!==next.id)return false;
 if(next.phase==='reveal')return prior.turn===next.turn&&prior.phase==='choose'&&next.last?.turn===next.turn;
 return next.phase==='results'&&prior.phase==='reveal';
}
export function createLuckHall(T,{host,move,choose,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#391738');scene.fog=new T.FogExp2('#391738',.018);
 const portrait=new T.OrthographicCamera(-10,10,10,-10,.1,100);portrait.position.set(0,22,25);portrait.lookAt(0,1,0);portrait.updateMatrixWorld(true);
 scene.add(new T.HemisphereLight(0xffe3ee,0x482b41,1.9));const light=new T.DirectionalLight(0xffd2a4,2.7);light.position.set(-5,13,8);scene.add(light);
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32),ring=new T.TorusGeometry(1,.045,8,40),gem=new T.OctahedronGeometry(1),mats=new Map(),buttons=[],borrowed=new Map(),fitting=createHallAvatarFitting(T),reactions=createLuckReactions(T),audio=createLuckAudio();
 const mat=(c,e=0)=>{const k=c+':'+e;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.12,emissive:c,emissiveIntensity:e}));return mats.get(k)};
 const mesh=(g,geo,c,x,y,z,w,h,d,e=0)=>{const m=new T.Mesh(geo,mat(c,e));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m};
 const B=(c,x,y,z,w,h,d,e=0)=>mesh(scene,box,c,x,y,z,w,h,d,e);
 // Static wall sconces and a consistent brass trim; never linked to the secret button.
 for(const x of [-5.3,5.3]){B('#735a82',x,2.9,-5.68,.34,1.2,.24);mesh(scene,cyl,'#c5a275',x,2.5,-5.48,.28,.12,.28);mesh(scene,gem,'#ffe3b4',x,2.86,-5.46,.24,.37,.24,.55);}
 B('#372638',0,-.3,.8,18,.6,16.6);B('#58364b',0,.01,0,15.8,.06,10.6);B('#6c4054',0,.08,-2.6,15.3,.08,3.1);
 for(const x of [-7.8,7.8])B('#bca079',x,.13,0,.06,.05,10.6);
 for(const z of [-5.2,5.2])B('#bca079',0,.13,z,15.6,.05,.06);
 B('#48283f',0,3,-6.3,18,6,.6);for(const x of [-7.5,7.5]){B('#715583',x,3,-5.9,.7,6,.4);B('#c6a47b',x,5.85,-5.7,.95,.2,.5);}
 // Brass trim, recessed wall panels, inlaid paths and clear numbered platforms.
 for(const x of [-6.8,6.8]){B('#503960',x,2.75,-5.96,1.4,4.7,.22);B('#bda079',x,5.05,-5.78,1.62,.16,.34);B('#886fa3',x,2.75,-5.78,.10,4.3,.08);mesh(scene,gem,'#dabde8',x,4.45,-5.55,.30,.46,.20,.16);}
 for(let i=0;i<5;i++){const x=(i-2)*2.6;B('#675278',x,.135,-2.6,2.18,.035,2.18);B('#3c2b50',x,.15,-2.6,1.97,.04,1.97);}
 for(const x of [-7.15,7.15])B('#9f8566',x,.13,.8,.045,.025,7.4);
 for(const z of [3.8,5.1])B('#a58967',0,.13,z,14.3,.025,.045);
 B('#c2a378',0,4.5,-5.88,10,.2,.4);B('#2b203a',0,3.6,-5.87,10,1.6,.25);
 const canvas=document.createElement('canvas');const ctx=sharpCanvas(canvas,900,144),tex=sharpTexture(T,canvas);tex.colorSpace=T.SRGBColorSpace;const signGeo=new T.PlaneGeometry(9.7,1.55),signMat=new T.MeshBasicMaterial({map:tex,toneMapped:false});const sign=new T.Mesh(signGeo,signMat);sign.position.set(0,3.6,-5.71);scene.add(sign);
 // Vault of chance: identical gilded bays, rear vault ribs and side galleries.
 // Neither geometry nor material reads the unrevealed button identity.
 const vault=[],part=(color,x,y,z,w,h,d,rz=0)=>vault.push({color,x,y,z,w,h,d,rz});
 for(const side of [-1,1]){
  for(const z of [-4.9,-.7,3.5]){
   part('#503044',side*9.1,2.05,z,.40,4.1,.43);
   part('#b08a61',side*9.1,3.95,z,.72,.16,.74);
   part('#76516a',side*9.1,.30,z,.78,.52,.79);
   part('#d9ad76',side*8.84,2.85,z,.15,.45,.19);
  }
  part('#694457',side*9.1,4.3,-.8,.46,.28,10.8);
  part('#d4ab72',side*9.1,4.52,-.8,.18,.07,10.6);
 }
 for(let i=0;i<5;i++){
  const x=(i-2)*2.6;
  part('#684050',x,1.85,-5.79,2.23,2.4,.15);
  part('#c49a6b',x,3.12,-5.70,2.29,.12,.15);
  for(const d of [-1,1])part('#b58b65',x+d*1.08,1.86,-5.67,.095,2.28,.12);
  part('#a77c65',x,.19,-.95,1.86,.045,.12);
 }
 const vaultBatch=new T.InstancedMesh(box,mat('#ffffff'),vault.length),dummy=new T.Object3D();
 vaultBatch.name='Chance vault architecture';
 vault.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,p.rz);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();vaultBatch.setMatrixAt(i,dummy.matrix);vaultBatch.setColorAt(i,new T.Color(p.color));});
 vaultBatch.computeBoundingSphere();scene.add(vaultBatch);
 // The five caps have identical geometry and material before selection.
 for(let i=0;i<5;i++){const x=(i-2)*2.6,z=-2.6,g=new T.Group();g.position.set(x,.08,z);scene.add(g);
  mesh(g,cyl,'#30203e',0,.12,0,.77,.24,.77);mesh(g,cyl,'#79618d',0,.67,0,.52,.94,.52);mesh(g,cyl,'#b89b76',0,1.16,0,.65,.15,.65);
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
   const rib=mesh(g,box,'#b89b76',Math.cos(a)*.51,.65,Math.sin(a)*.51,.075,.69,.075);rib.rotation.y=a;
  }
  // The jester stays entirely below the lid until the server reveals a trap.
  const jack=new T.Group();g.add(jack);jack.visible=false;
  mesh(jack,gem,'#cd5788',0,.38,0,.53,.58,.48);
  for(const side of [-1,1]){
   mesh(jack,gem,'#f9d271',side*.31,.83,0,.19,.38,.17,.3).rotation.z=-side*.45;
   mesh(jack,gem,'#fff6d7',side*.17,.49,.33,.085,.15,.09,.4);
  }
  for(let j=0;j<4;j++)mesh(jack,ring,'#ecad61',0,-j*.18,0,.24,.24,.46,.15).rotation.x=Math.PI/2;
  const cap=mesh(g,cyl,'#d9c5ea',0,1.33,0,.48,.20,.48,.17);cap.userData.luckIndex=i;
  const halo=mesh(g,ring,'#e1bb77',0,.07,0,.91,.91,.91,.4);halo.rotation.x=-Math.PI/2;halo.visible=false;
  const c=document.createElement('canvas');const cx=sharpCanvas(c,128,96);cx.fillStyle='#372845';cx.fillRect(0,0,128,96);cx.fillStyle='#f5e4c8';cx.font='bold 62px system-ui';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(String(i+1),64,48);const labelTex=sharpTexture(T,c);labelTex.colorSpace=T.SRGBColorSpace;const labelGeo=new T.PlaneGeometry(.47,.35),labelMat=new T.MeshBasicMaterial({map:labelTex,toneMapped:false});const label=new T.Mesh(labelGeo,labelMat);label.position.set(0,.72,.527);g.add(label);buttons.push({g,cap,halo,jack,labelTex,labelGeo,labelMat});}
 B('#402e53',0,.07,6.45,12.2,.14,2.9);B('#a78b66',0,.16,5.05,12.2,.035,.07);
 for(let i=0;i<8;i++){const x=(i%4-1.5)*2.9,z=i<4?5.8:7.1;mesh(scene,cyl,'#3d2b50',x,.10,z,.73,.19,.73);mesh(scene,cyl,ownerColors[i],x,.21,z,.68,.05,.68);}
 for(const x of [-8.1,8.1]){B('#473457',x,.08,2.8,1.35,.16,5.8);B('#7f6691',x,.20,2.8,1.30,.08,5.6);B('#b89b76',x+(x<0?-.65:.65),.65,2.8,.09,.9,5.6);}
 // Reusable bounded effects, created once. No effect reveals a trap before the result.
 const fx=new T.Group();scene.add(fx);const pulseMat=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:0,depthWrite:false}),pulse=new T.Mesh(ring,pulseMat);pulse.rotation.x=-Math.PI/2;fx.add(pulse);
 const confettiMat=new T.MeshStandardMaterial({color:'#ffffff',roughness:.55,metalness:.12}),confetti=new T.InstancedMesh(gem,confettiMat,36),particle=new T.Object3D();
 confetti.count=0;confetti.frustumCulled=false;confetti.instanceMatrix.setUsage(T.DynamicDrawUsage);fx.add(confetti);
 const confettiColors=['#e9c68b','#b28ee9','#f7dfab','#9cddb9'];
 for(let i=0;i<36;i++)confetti.setColorAt(i,new T.Color(confettiColors[i%4]));
 const burstMat=new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.8,depthWrite:false}),burst=new T.InstancedMesh(gem,burstMat,18);
 burst.count=0;burst.frustumCulled=false;burst.instanceMatrix.setUsage(T.DynamicDrawUsage);fx.add(burst);
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches===true;
 fx.visible=false;
 function effects(r,elapsed){const win=r.phase==='results',kind=r.phase==='reveal'?r.last?.kind:null,visible=win||!!kind;fx.visible=visible;if(!visible)return;
  const center=win?{x:0,z:1}:r.position,u=Math.min(1,elapsed/1400);
  pulse.position.set(center.x,.24,center.z);pulse.scale.setScalar(reduced?1.3:.65+u*2.2);pulseMat.color.set(win?'#f0cd80':kind==='safe'?'#55d990':'#ed6479');pulseMat.opacity=reduced?.40:Math.max(0,.75*(1-u));pulse.visible=win||elapsed>380;
  confetti.count=0;burst.count=0;
  const wave=!reduced&&!win?luckRevealBurst(kind,elapsed-520):null;
  if(wave&&Number.isInteger(r.last?.button)){
   const b=r.buttons.find(b=>b.index===r.last.button);
   if(b){
    burstMat.color.set(wave.color);burstMat.opacity=.8*(1-wave.u);
    for(let i=0;i<18;i++){
     const a=i*2.39996323,d=wave.u*wave.spread*(.65+(i%5)*.12);
     particle.position.set(b.x+Math.cos(a)*d,1.46+Math.sin(Math.PI*wave.u)*(.5+(i%4)*.19),b.z+Math.sin(a)*d);
     particle.rotation.set(a,wave.u*5,a*.5);particle.scale.set(.09*wave.scale,.23*wave.scale,.09*wave.scale);particle.updateMatrix();burst.setMatrixAt(burst.count++,particle.matrix);
    }
    burst.instanceMatrix.needsUpdate=true;
   }
  }
  if(win&&!reduced&&elapsed<4200)for(let i=0;i<36;i++){
   const a=i*2.39996323,v=((i*7)%13)/13,age=((elapsed/1000+i*.043)%2.6);
   particle.position.set(center.x+Math.cos(a)*(.35+age*(1.1+v)),Math.max(.3,1.9+age*(2.8+v)-1.35*age*age),center.z+Math.sin(a)*(.35+age*(1.1+v)));
   particle.rotation.set(age*3+i,age*2,age*4);particle.scale.set(.09,.15,.09);particle.updateMatrix();confetti.setMatrixAt(confetti.count++,particle.matrix);
  }if(confetti.count)confetti.instanceMatrix.needsUpdate=true;
 }
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 let priorRound=null,wasConnected=false,animateReveal=false,requestNo=0,state=null,key='',received=0,lastMove=-Infinity,lastInput='',busy=false,token='',joy={x:0,z:0},pressed=new Set(),signKey='',lastFrame=0,revealKey='',cameraKey='',renderCanvas=null;const size=new T.Vector2(),poses=new Map(),reachTarget=new T.Vector3(),visualClock=createLuckVisualClock();
 const active=()=>!!(state?.connected&&state.luck?.phase==='choose'&&state.luck.activeSlot===state.you);
 function vector(){let x=(pressed.has('KeyD')||pressed.has('ArrowRight')?1:0)-(pressed.has('KeyA')||pressed.has('ArrowLeft')?1:0)+joy.x,z=(pressed.has('KeyS')||pressed.has('ArrowDown')?1:0)-(pressed.has('KeyW')||pressed.has('ArrowUp')?1:0)+joy.z;const l=Math.max(1,Math.hypot(x,z));if(Math.hypot(x,z)<.1){x=0;z=0}return {x:x/l,z:z/l}}
 function nearest(){return luckNearest(state?.luck)}
 function submit(){
  const r=state?.luck,b=nearest();if(!active()||!b||busy||r.endsAt-r.serverTime-(performance.now()-received)<=0)return;
  busy=true;const sent=token,ticket=++requestNo;
  const action=host.querySelector('.luck-action');if(action){action.disabled=true;action.textContent='Gönderiliyor…'}
  choose(r.id,r.turn,b.index,result=>{
   if(sent!==token||ticket!==requestNo||!active())return;
   if(!result?.ok)busy=false; // An accepted press stays locked until the server reveals it.
  })
 }
 const ray=new T.Raycaster(),ndc=new T.Vector2();
 function pick(e){
  if(e.isPrimary===false||e.button!==0||!active()||busy||!renderCanvas)return;
  const rect=renderCanvas.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;
  ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
  ray.setFromCamera(ndc,portrait);
  const hit=ray.intersectObjects(buttons.map(b=>b.cap),false)[0];
  if(hit&&luckWorldChoice(state.luck,hit.object.userData.luckIndex)!==null)submit();
 }
 function keydown(e){if(!active()||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)submit();return}if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){pressed.add(e.code);e.preventDefault()}}
 function keyup(e){pressed.delete(e.code)}function clear(){pressed.clear();joy={x:0,z:0}}
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);
 function restore(){impactFx.reset();audio.stop();priorRound=null;wasConnected=false;animateReveal=false;requestNo++;visualClock.reset();revealKey='';lastFrame=0;confetti.count=0;burst.count=0;reactions.clear();fitting.clear();fx.visible=false;for(const [slot,{pawn,parent,pos,rot}] of borrowed){getActor?.(slot)?.restoreReach?.();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot)}borrowed.clear();poses.clear();clear()}
 function paint(r){const title=r.phase==='results'?'KAZANAN · '+seatName(state,r.ranking[0].slot):r.phase==='reveal'?r.last.kind==='safe'?'GÜVENLİ!':r.last.kind==='red'?'ELENDİ!':'SÜRE DOLDU':'SIRA · '+seatName(state,r.activeSlot);if(title===signKey)return;signKey=title;ctx.fillStyle='#2a1c38';ctx.fillRect(0,0,900,144);ctx.fillStyle='#d4b8ea';ctx.textAlign='center';ctx.font='600 26px system-ui';ctx.fillText('ŞANS BUTONLARI',450,40);ctx.fillStyle='#f5e5cb';ctx.font='bold 44px system-ui';ctx.fillText(title,450,105);tex.needsUpdate=true}
 function joystick(){const pad=el('div',null,'luck-stick'),knob=el('i');pad.append(knob);let pointer=null;function apply(e){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.35),z=(e.clientY-r.top-r.height/2)/(r.height*.35),l=Math.max(1,Math.hypot(x,z));joy={x:x/l,z:z/l};knob.style.transform='translate('+joy.x*24+'px,'+joy.z*24+'px)'}pad.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);apply(e)};pad.onpointermove=e=>{if(pointer===e.pointerId)apply(e)};const stop=e=>{if(pointer!==e.pointerId)return;pointer=null;joy={x:0,z:0};knob.style.transform='none'};pad.onpointerup=stop;pad.onpointercancel=stop;pad.onlostpointercapture=stop;return pad}
 function update(s){
 const prior=priorRound,connected=!!s?.connected,reconnect=connected&&!wasConnected;state=s;received=performance.now();const r=s?.luck;host.hidden=!r;
 if(!r){restore();host.replaceChildren();key='';token='';return}
 const fresh=luckFreshReveal(prior,r,connected,wasConnected);
 priorRound={id:r.id,turn:r.turn,phase:r.phase};wasConnected=connected;
 if(!connected||reconnect){animateReveal=false;visualClock.reset();audio.stop();requestNo++;}
 paint(r);
 const next=r.id+':'+r.turn;if(token!==next){token=next;clear();busy=false;requestNo++;lastInput='';lastMove=-Infinity}
 const rk=next+':'+r.phase;if(rk!==revealKey){revealKey=rk;visualClock.reset();animateReveal=fresh;if(fresh){if(r.phase==='reveal')audio.event(rk,r.last.kind);else if(r.phase==='results')audio.event(rk,'winner');}delete host.dataset.reachSlot;delete host.dataset.reactionSlot;delete host.dataset.reactionKind;}const activeOffline=r.phase==='choose'&&s.players?.some(p=>p.slot===r.activeSlot&&p.online===false);const k=[next,r.phase,s.connected,s.you,!!activeOffline].join(':');if(k===key)return;key=k;if(!s.connected||prior?.phase!==r.phase||!active()){clear();busy=false;lastInput='';lastMove=-Infinity;}host.dataset.phase=r.phase;host.replaceChildren();
 const head=el('div',null,'luck-heading'),title=el('div',null,'length-heading');title.append(el('small','KEKIP ARENA / HAYATTA KAL'),el('h2','Şans Butonları'));const sound=el('button',audio.enabled()?'Ses açık':'Ses kapalı','luck-sound');sound.type='button';sound.setAttribute('aria-pressed',String(audio.enabled()));sound.onclick=()=>{audio.setEnabled(!audio.enabled());sound.textContent=audio.enabled()?'Ses açık':'Ses kapalı';sound.setAttribute('aria-pressed',String(audio.enabled()))};head.append(title,sound);host.append(head);
 const hint=!s.connected?'Bağlantı bekleniyor':r.phase==='results'?'Son oyuncu hayatta kaldı':r.phase==='reveal'?r.last.kind==='safe'?'Yeşil · güvenli':r.last.kind==='red'?'Kırmızı · elendi':'Süre doldu · elendi':active()?'Sıra sende · bir sütuna yaklaş':activeOffline?'Oyuncu çevrimdışı · sıra otomatik ilerleyecek':'Sıra oyuncu '+(r.activeSlot+1)+'’de';host.append(el('p',hint,'luck-hint'));if(r.phase==='reveal'){const banner=el('div',r.last.kind==='safe'?'GÜVENLİ SEÇİM':r.last.kind==='red'?'KIRMIZI BUTON':'SÜRE DOLDU','luck-outcome '+r.last.kind);banner.setAttribute('role','status');host.append(banner);}if(r.phase==='results')host.append(el('div',r.ranking[0].slot===s.you?'KAZANDIN!':seatName(state,r.ranking[0].slot)+' KAZANDI','luck-outcome winner'));host.append(el('small',r.players.filter(p=>p.status!=='eliminated').length+' / '+r.players.length+' oyuncu kaldı · Seri '+r.cycle,'luck-alive'));
 if(r.phase==='choose'){host.append(el('strong','','luck-timer'));const meter=el('progress',null,'luck-clock');meter.max=r.turnMs??15000;meter.value=meter.max;meter.setAttribute('aria-label','Seçim için kalan süre');meter.style.cssText='width:100%;height:5px;accent-color:#e1bb77';host.append(meter);const count=el('div',null,'luck-count');for(const b of r.buttons)count.append(el('i',String(b.index+1),b.state));host.append(count)}
 if(active()){const controls=el('div',null,'luck-controls');controls.append(joystick());const action=el('button','BAS · E','luck-action');action.type='button';action.disabled=true;action.onclick=submit;controls.append(action);host.append(controls,el('small','WASD / joystick · E ile etkileşim','luck-note'))}
 const roster=el('div',null,'luck-roster');for(const p of r.players){const n=el('span',(p.slot===s.you?'Sen':seatName(state,p.slot))+' · '+(p.status==='eliminated'?'Elendi':p.status==='active'?'Sıra onda':'Bekliyor'),p.status);roster.append(n)}host.append(roster);
 if(r.phase==='results'){const list=el('div',null,'length-ranking');for(const [i,p] of r.ranking.entries()){const row=el('div',null,'length-result-row'+(i===0?' winner':''));row.append(el('b',p.rank+'. '+(p.slot===s.you?'Sen':seatName(state,p.slot))),el('span',p.status==='winner'?'Kazandı':p.status==='timeout'?'Süre doldu':'Elendi'));if(r.previewRewards)row.append(el('span','+'+((r.prizes??[60,45,30,15])[i]||0)+' KA','length-reward'));list.append(row)}host.append(list)}
 }
 const impactFx=hallAction(T,scene,'luck');
 function render(renderer,t=performance.now()){impactFx.begin();const r=state?.luck;if(!r)return false;if(renderCanvas!==renderer.domElement){renderCanvas?.removeEventListener?.('pointerdown',pick);renderCanvas=renderer.domElement;renderCanvas?.addEventListener?.('pointerdown',pick);}const dt=Math.min(.1,Math.max(0,(t-lastFrame)/1000));lastFrame=t;
 if(active()&&!busy){const v=vector(),signature=v.x.toFixed(2)+':'+v.z.toFixed(2);if(t-lastMove>=(signature!==lastInput?40:100)&&(signature!==lastInput||v.x||v.z)){lastMove=t;lastInput=signature;move(r.id,r.turn,v.x,v.z,()=>{})}}
 const left=Math.max(0,Math.min(r.turnMs??15000,r.endsAt-r.serverTime-Math.max(0,performance.now()-received)));
 const timer=host.querySelector('.luck-timer');if(timer)timer.textContent=state.connected?Math.ceil(left/1000)+' sn':'—';
 const meter=host.querySelector('.luck-clock');if(meter)meter.value=state.connected?left:0;
 const action=host.querySelector('.luck-action');if(action){const b=nearest(),expired=r.endsAt-r.serverTime-(performance.now()-received)<=0;action.disabled=!b||busy||expired;action.textContent=busy?'Gönderiliyor…':expired?'Süre doldu':b?'BAS '+(b.index+1)+' · E':'Sütuna yaklaş'}
 const elapsed=animateReveal&&state.connected?visualClock.sample(t,r.phase):5000,reveal=r.phase==='reveal'?elapsed:0,selected=active()&&!busy?nearest()?.index:null;effects(r,elapsed);
 for(const b of r.buttons){const {cap,halo,jack}=buttons[b.index];cap.material=b.state==='safe'?mat('#39d67a',.42):b.state==='red'?mat('#f44461',.52):mat('#d9c5ea',.17);const hit=r.phase==='reveal'&&r.last?.button===b.index;cap.position.y=1.33-(hit?.11*Math.sin(Math.PI*Math.min(1,reveal/600)):0);halo.scale.setScalar(.91+(hit?.52*Math.sin(Math.PI*Math.min(1,reveal/600)):0));halo.material=hit?mat(r.last.kind==='safe'?'#55d990':'#ed6479',.45):mat('#e1bb77',.4);halo.visible=state.connected&&(hit||selected===b.index);
  jack.visible=!!(hit&&state.connected&&b.state==='red'&&reveal>=680);
  if(jack.visible){
   const u=Math.min(1,(reveal-680)/620);
   jack.position.y=reduced?2.1:1.23+Math.min(1,u*4)*.95+.4*Math.sin(u*Math.PI*3)*(1-u);
   jack.rotation.z=reduced?0:.3*Math.sin(u*8)*(1-u);
  }}
 const waiting=r.players.filter(p=>p.status!=='eliminated'&&p.slot!==r.activeSlot),spectators=r.players.filter(p=>p.status==='eliminated');
 for(const p of r.players){const pawn=getPawn?.(p.slot);if(!pawn)continue;if(!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});scene.add(pawn)}
  const winner=r.phase==='results'&&r.ranking[0].slot===p.slot,atStage=p.slot===r.activeSlot&&r.phase!=='results',zone=winner?'winner':atStage?'stage:'+r.turn:p.status==='eliminated'?'spectator':'waiting';let x,z;
  if(winner){x=0;z=1}else if(atStage){x=r.position.x;z=r.position.z}else if(p.status==='eliminated'){const i=spectators.indexOf(p);x=i%2?8.0:-8.0;z=1+Math.floor(i/2)*1.25}else{const i=Math.max(0,waiting.indexOf(p));x=(i%4-(Math.min(4,waiting.length-4*Math.floor(i/4))-1)/2)*2.9;z=i<4?5.8:7.1}
  let old=poses.get(p.slot);if(!old||old.zone!==zone)old={x,z,heading:Math.PI,zone};
  const blend=1-Math.exp(-dt*18),dx=x-old.x,dz=z-old.z,px=Math.hypot(dx,dz)<.012?x:old.x+dx*blend,pz=Math.hypot(dx,dz)<.012?z:old.z+dz*blend;
  const moving=atStage&&r.phase==='choose'&&Math.hypot(dx,dz)>.045;
  let heading=winner?0:moving?Math.atan2(dx,dz):old.heading;
  const hit=atStage&&r.phase==='reveal'&&r.last?.button!=null;
  if(hit){const b=r.buttons[r.last.button];heading=Math.atan2(b.x-px,b.z-pz)}
  const reaction=animateReveal&&state.connected?(winner?'winner':atStage&&r.phase==='reveal'&&reveal>=680?r.last.kind:null):null,age=winner?elapsed:reveal-680,weight=reaction?Math.max(0,Math.sin(Math.PI*Math.min(1,age/(winner?1600:900)))):0;const bounce=!reduced&&(reaction==='safe'||reaction==='winner')?.36*weight:0;
  poses.set(p.slot,{x:px,z:pz,heading,zone});pawn.position.set(px,.18+bounce,pz);impactFx.ground(p.slot,pawn,.175);const actor=getActor?.(p.slot);pawn.rotation.set(reduced?0:reaction==='red'||reaction==='timeout'?.13*weight:0,actor?0:heading,0);
  if(reaction==='red'||reaction==='winner'||reaction==='safe')impactFx.contact(p.slot,pawn,weight,null,reaction);
  if(actor){reactions.restore(p.slot);fitting.fit(p.slot,pawn,actor);actor.update({dt,mode:moving?'walk':'idle',heading,speed:moving?5:0,choreography:!reduced&&reaction==='red'?{action:'shock',clip:['flinch','guard','slip'][r.last.button%3],progress:Math.min(1,age/900),force:weight,pitch:-.35*weight,lean:.3*Math.sin(age*.017)*weight,brace:weight,recoil:.34*weight,lift:r.last.button%3===0?.56*weight:0}:!reduced&&reaction==='timeout'?{action:'sad',force:weight}:null});
   if(hit&&!reduced&&animateReveal&&reveal<680){buttons[r.last.button].cap.getWorldPosition(reachTarget);reachTarget.y+=.10;const weight=Math.sin(Math.PI*Math.min(1,reveal/680));if(actor.reach?.(reachTarget,weight))host.dataset.reachSlot=String(p.slot);}
   else if(reaction&&reactions.apply(p.slot,actor,reaction,reduced?weight*.5:weight,heading)){host.dataset.reactionSlot=String(p.slot);host.dataset.reactionKind=reaction;}
  }}
 renderer.getSize(size);const w=size.x,h=Math.max(1,size.y),rect=renderer.domElement.getBoundingClientRect(),panel=host.getBoundingClientRect(),mobile=w/h<.85;
 const safe=measuredHallViewport(renderer,host,'luck',w,h);
 const half=spectators.length?8.85:7.1;
 const ck=[w,h,half,Math.round(safe.left),Math.round(safe.top),Math.round(safe.right),Math.round(safe.bottom)].join(':');if(ck!==cameraKey){cameraKey=ck;const points=[];for(const xx of [-half,half])for(const yy of [0,5.15])for(const zz of [-6.1,7.85]){const v=new T.Vector3(xx,yy,zz).applyMatrix4(portrait.matrixWorldInverse);points.push({x:v.x,y:v.y})}Object.assign(portrait,fitPortraitFrame(points,{width:w,height:h,...safe,padding:8}));portrait.updateProjectionMatrix()}
 host.dataset.cameraMode=mobile?'portrait':'desktop';(animateSet??=decorate(T,scene,'luck'))(performance.now());impactFx.draw();renderer.render(scene,portrait);return true}
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'luck'))(performance.now());return scene
 },dispose(){restore();impactFx.dispose();animateSet?.dispose?.();audio.dispose();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);renderCanvas?.removeEventListener?.('pointerdown',pick);vaultBatch.dispose();burst.dispose();burstMat.dispose();box.dispose();cyl.dispose();ring.dispose();gem.dispose();pulseMat.dispose();confetti.dispose();confettiMat.dispose();for(const b of buttons){b.labelTex.dispose();b.labelGeo.dispose();b.labelMat.dispose();}signGeo.dispose();signMat.dispose();tex.dispose();mats.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren()}};
}
