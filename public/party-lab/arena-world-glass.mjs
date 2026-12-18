import {hallAction} from './crown-hall-action.mjs?v=tide2';
import {seatName} from './crown-names.mjs';
import {glassSpectator} from './crown-hall-transitions.mjs?v=1';
import {decorate,sharpCanvas,sharpTexture} from './kekipoly-stage.mjs?v=atelier2';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {createGlassEffects} from './arena-world-glass-effects.mjs?v=75';
import {createGlassAudio} from './arena-world-glass-audio.mjs?v=assets2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
// Render only public tile state and authoritative player coordinates.
// Assisted jumps only choose a public lane in the adjacent row. No safe
// route information is used, and the server still resolves every landing.
export function glassAssistLane(x,dir=0){
 if(!Number.isFinite(x)||!Number.isFinite(dir))return null;
 return Math.max(0,Math.min(2,Math.round(x/2.2)+1+Math.sign(dir)));
}
export function glassCanAssist(p){return !!(p?.status==='racing'&&(p.grounded||p.jumpProgress>=.88));}
export function createGlassHall(T,{host,input,getPawn,getActor}){
 let animateSet;const scene=new T.Scene(),effects=createGlassEffects(T,scene),audio=createGlassAudio();scene.background=new T.Color('#091637');scene.fog=new T.FogExp2('#091637',.024);
 const stillCamera=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const camera=new T.PerspectiveCamera(46,1,.1,100),follow=new T.Vector3(),goal=new T.Vector3(),size=new T.Vector2();
 scene.add(new T.HemisphereLight(0xdbefff,0x263857,1.85));const sun=new T.DirectionalLight(0xc8e9ff,2.65);sun.position.set(-5,10,6);scene.add(sun);
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24),rock=new T.DodecahedronGeometry(1,0),crystal=new T.OctahedronGeometry(1),mats=new Map(),tiles=new Map(),borrowed=new Map(),poses=new Map(),fitting=createHallAvatarFitting(T),labels=[];
 const mat=(color,options={})=>{const key=color+JSON.stringify(options);if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness:.56,metalness:.12,...options}));return mats.get(key)};
 function mesh(g,geo,color,x,y,z,w,h,d,options){const m=new T.Mesh(geo,mat(color,options));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
 const B=(g,c,x,y,z,w,h,d,opt)=>mesh(g,cube,c,x,y,z,w,h,d,opt);
 const ROWS=8,COLS=3,DZ=2.65,END=-ROWS*DZ-1.65;
 function platform(z,d){B(scene,'#263c59',0,-.48,z,8.3,.94,d);B(scene,'#617891',0,-.035,z,8.3,.07,d);
  for(const x of [-4.1,4.1])B(scene,'#c7a779',x,.012,z,.08,.025,d-.1);
  for(const zz of [z-d/2+.07,z+d/2-.07])B(scene,'#c7a779',0,.012,zz,8.14,.025,.08);
  for(const x of [-3.6,3.6]){B(scene,'#9f80b6',x,-.28,z,.32,.23,d-.3);B(scene,'#493457',x,-2.4,z,.65,3.5,.65);B(scene,'#b99c72',x,-.92,z,.85,.18,.85);}
 }
 platform(1.575,5.05);platform(END-1.8,3.6);
 // A decorative frame BELOW the playable surface, never an invisible shortcut.
 for(const x of [-3.52,3.52]){const span=ROWS*DZ+.75,center=-1-span/2;B(scene,'#6e547e',x,-.55,center,.18,.42,span);B(scene,'#bd9d75',x,-.31,center,.12,.075,span);}
 for(let row=0;row<ROWS;row++)for(let col=0;col<COLS;col++){
  const x=(col-1)*2.2,z=-(row+1)*2.65,g=new T.Group();g.position.set(x,0,z);scene.add(g);
  const frame=new T.Group();g.add(frame);
  for(const side of [-1,1]){B(frame,'#9b82b5',side*.94,-.10,0,.08,.16,1.96);B(frame,'#9b82b5',0,-.10,side*.94,1.96,.16,.08);}
  for(const side of [-1,1])for(const zz of [-.83,.83])B(frame,'#c9b0d8',side*.83,-.065,zz,.16,.13,.16);
  const glass=B(frame,'#91c7e3',0,-.055,0,1.80,.11,1.80,{roughness:.17,metalness:.22,transparent:true,opacity:.76,depthWrite:false});
  const shine=B(frame,'#d1eeff',-.35,.009,0,.06,.008,1.39,{emissive:'#b2d5eb',emissiveIntensity:.3,transparent:true,opacity:.55,depthWrite:false});shine.rotation.y=-.46;
  tiles.set(row*COLS+col,{frame,glass,shine});
 }
 function sign(text,x,y,z,w=4.7){const c=document.createElement('canvas');const ctx=sharpCanvas(c,512,100);ctx.fillStyle='#38264b';ctx.fillRect(0,0,512,100);ctx.strokeStyle='#c6a77c';ctx.lineWidth=5;ctx.strokeRect(5,5,502,90);ctx.fillStyle='#f5e0b9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 40px system-ui';ctx.fillText(text,256,50);const map=sharpTexture(T,c);map.colorSpace=T.SRGBColorSpace;const geo=new T.PlaneGeometry(w,w*100/512),m=new T.MeshBasicMaterial({map,toneMapped:false});const o=new T.Mesh(geo,m);o.position.set(x,y,z);scene.add(o);labels.push({map,geo,m});}
 for(const [z,text] of [[3.95,'BAŞLANGIÇ'],[END-3.4,'BİTİŞ']]){for(const x of [-3.65,3.65]){B(scene,'#665078',x,1.35,z,.36,2.7,.36);B(scene,'#c3a276',x,2.76,z,.55,.15,.55);}B(scene,'#bda079',0,2.8,z,7.5,.2,.35);sign(text,0,2.35,z+.2);}
 // Side milestones and suspended arches outside the legal movement area.
 for(let row=0;row<ROWS;row++){const z=-(row+1)*DZ;
  for(const x of [-3.7,3.7]){B(scene,'#5d4578',x,-.74,z,.34,.7,.35);B(scene,'#c2a477',x,-.35,z,.48,.10,.48);}
  if(row===3||row===7){for(const x of [-4.6,4.6]){B(scene,'#665077',x,-.6,z,.38,5.3,.38);B(scene,'#d0ad79',x,2.1,z,.56,.17,.56);}B(scene,'#9c7db0',0,2.35,z,9.5,.23,.36);sign(String(row+1)+' / '+ROWS,0,2.35,z+.22,2.0);}
 }
 // Suspended viaduct silhouette. Every new piece is outside the legal
 // bridge footprint or below it, so the public tile geometry is unchanged.
 const trusses=[],part=(color,x,y,z,w,h,d,rx=0,ry=0,rz=0)=>trusses.push({color,x,y,z,w,h,d,rx,ry,rz});
 for(const side of [-1,1]){
  const x=side*5.55;
  for(let row=0;row<=ROWS;row++){
   const z=-row*DZ;
   part('#384d6b',x,-2.35,z,.25,4.7,.26);
   part('#6988a7',x,-.40,z,.42,.16,.42);
   if(row<ROWS){
    part('#4e6d8b',x,-2.35,z-DZ/2,.15,5.35,.15,-Math.atan2(DZ,4.7));
    part('#4e6d8b',x,-2.35,z-DZ/2,.15,5.35,.15,Math.atan2(DZ,4.7));
    part('#526d8e',x,-4.75,z-DZ/2,.20,.25,DZ);
   }
  }
  for(const z of [2.8,-10.6,-23.7]){
   part('#344960',side*6.1,-3.4,z,.80,7.3,.86);
   part('#9aaec3',side*6.1,.35,z,1.0,.23,.95);
   part('#4b6c88',side*6.1,.93,z,.28,1.0,.27);
  }
 }
 for(let i=0;i<6;i++){
  const z=1.5-i*5.2;
  part('#2a3e57',0,-6.8,z,12.5,.44,1.1);
  part('#526b87',0,-6.53,z,11.8,.10,.65);
 }
 // Low-cost floating rock silhouettes and luminous crystals well below the bridge.
 for(let i=0;i<ROWS*2;i++){const x=(i%2?1:-1)*(7.4+(i%3)*1.3),z=3-i*2.6;const island=mesh(scene,rock,'#48365e',x,-6.2,z,1.7,2.7,1.45);island.rotation.set(.26,i*.83,.18);for(let j=0;j<3;j++){const gem=mesh(scene,crystal,j===0?'#b295e0':'#7154a2',x+(j-1)*.55,-3.9+(j===0?.35:0),z+(j%2)*.38,.36,.8+j*.18,.36,{emissive:'#7351a5',emissiveIntensity:.35});gem.rotation.z=(j-1)*.22;}}
 // Suspended bridge supports add depth without adding a legal landing surface.
 const braceMat=mat('#826b9f'),trimMat=mat('#c7a779');
 const braceRows=[],trimRows=[];
 for(let row=0;row<ROWS;row+=2){
  const z=-(row+1)*DZ;
  for(const side of [-1,1]){
   braceRows.push([side*4.15,-2.2,z,.28,3.2,.28,-side*.29]);
   braceRows.push([side*4.55,-3.45,z,.52,.32,.68,0]);
   trimRows.push([side*3.78,-.86,z,.38,.12,.62,0]);
  }
 }
 const sceneryBatches=[],braceDummy=new T.Object3D();
 const viaduct=new T.InstancedMesh(cube,mat('#ffffff'),trusses.length);viaduct.name='Suspended viaduct structure';
 trusses.forEach((p,i)=>{braceDummy.position.set(p.x,p.y,p.z);braceDummy.scale.set(p.w,p.h,p.d);braceDummy.rotation.set(p.rx,p.ry,p.rz);braceDummy.updateMatrix();viaduct.setMatrixAt(i,braceDummy.matrix);viaduct.setColorAt(i,new T.Color(p.color));});viaduct.computeBoundingSphere();scene.add(viaduct);sceneryBatches.push(viaduct);
 for(const [rows,material] of [[braceRows,braceMat],[trimRows,trimMat]]){
  const batch=new T.InstancedMesh(cube,material,rows.length);
  rows.forEach(([x,y,z,w,h,d,rz],i)=>{braceDummy.position.set(x,y,z);braceDummy.scale.set(w,h,d);braceDummy.rotation.set(0,0,rz);braceDummy.updateMatrix();batch.setMatrixAt(i,braceDummy.matrix)});
  batch.computeBoundingSphere();scene.add(batch);sceneryBatches.push(batch);
 }
 B(scene,'#101d38',0,-15,END/2,48,.3,Math.abs(END)+28);
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 let state=null,key='',gameId='',seq=0,lastSend=-Infinity,lastSignature='',received=0,lastFrame=0,jumpQueued=false,joy={x:0,z:0},touchRun=false,assistAt=-Infinity,cameraReady=false,spectatorSlot=null;
 const keys=new Set();
 const own=()=>state?.glass?.players.find(p=>p.slot===state.you);
 const active=()=>state?.connected&&state.glass?.phase==='race'&&own()?.status==='racing';
 function clear(){keys.clear();joy={x:0,z:0};touchRun=false;jumpQueued=false;assistAt=-Infinity;}
 function vector(){let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joy.x,z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joy.z,l=Math.max(1,Math.hypot(x,z));if(Math.hypot(x,z)<.1){x=0;z=0}return {x:x/l,z:z/l,run:touchRun||keys.has('ShiftLeft')||keys.has('ShiftRight')};}
 function send(t,force=false){if(!active())return;const v=vector(),sig=[v.x.toFixed(3),v.z.toFixed(3),v.run].join(':');if(!force&&!jumpQueued&&t-lastSend<90)return;if(!jumpQueued&&sig===lastSignature&&!v.x&&!v.z&&!force)return;const jump=jumpQueued;jumpQueued=false;lastSend=t;lastSignature=sig;input(gameId,++seq,v.x,v.z,v.run,jump,()=>{});}
 function assist(lane){
  if(!active()||!glassCanAssist(own())||!Number.isInteger(lane)||lane<0||lane>=COLS)return;
  const t=performance.now();if(t-assistAt<170)return;assistAt=t;jumpQueued=false;
  lastSend=t;lastSignature='';input(gameId,++seq,0,0,false,true,()=>{},lane);
 }
 function jump(){if(!active())return;const v=vector();if(Math.hypot(v.x,v.z)<.12){assist(glassAssistLane(own()?.x));return;}jumpQueued=true;send(performance.now(),true);}
 function down(e){if(!active()||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(/^(Digit|Numpad)[1-3]$/.test(e.code)){e.preventDefault();if(!e.repeat)assist(Number(e.code.slice(-1))-1);return}if(e.code==='Space'){e.preventDefault();if(!e.repeat)jump();return}if(/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){e.preventDefault();if(e.repeat)return;keys.add(e.code);send(performance.now(),true);}}
 function up(e){if(keys.delete(e.code))send(performance.now(),true);}
 function blur(){clear();send(performance.now(),true);}
 let surface=null;
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),point=new T.Vector3();
 function tap(e){
  if(!active()||!surface||e.button!==0||e.target!==surface)return;
  const p=own(),b=surface.getBoundingClientRect();
  if(!glassCanAssist(p)||b.width<=0||b.height<=0)return;
  ray.setFromCamera({x:2*(e.clientX-b.left)/b.width-1,y:1-2*(e.clientY-b.top)/b.height},camera);
  if(!ray.ray.intersectPlane(plane,point))return;
  const row=p.row+(p.grounded?0:1);
  const lane=Math.round(point.x/2.2)+1;
  if(lane<0||lane>=COLS||Math.abs(point.z+(row+2)*DZ)>1.24)return;
  assist(lane);
 }
 window.addEventListener('pointerdown',tap);
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);
 function joystick(){const pad=el('div',null,'glass-stick'),knob=el('i');pad.append(knob);let pointer=null;
  function apply(e,force=false){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.34),z=(e.clientY-r.top-r.height/2)/(r.height*.34),n=Math.max(1,Math.hypot(x,z));joy={x:x/n,z:z/n};knob.style.transform='translate('+joy.x*23+'px,'+joy.z*23+'px)';send(performance.now(),force);}
  pad.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);apply(e,true)};pad.onpointermove=e=>{if(pointer===e.pointerId)apply(e)};
  const stop=e=>{if(pointer!==e.pointerId)return;pointer=null;joy={x:0,z:0};knob.style.transform='none';send(performance.now(),true);};pad.onpointerup=stop;pad.onpointercancel=stop;pad.onlostpointercapture=stop;return pad;
 }
 function restore(){impactFx.reset();effects.reset();audio.reset();fitting.clear();for(const {pawn,parent,pos,rot,visible} of borrowed.values()){parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);pawn.visible=visible}borrowed.clear();poses.clear();clear();cameraReady=false;spectatorSlot=null;lastFrame=0;}
 function update(s){state=s;received=performance.now();const r=s?.glass;host.hidden=!r;
  if(!r){if(gameId){restore();gameId='';key='';host.replaceChildren()}return;}
  if(gameId!==r.id){restore();gameId=r.id;seq=0;lastSend=-Infinity;lastSignature='';key='';}
  if(!s.connected){effects.reset();audio.reset();}else audio.update(r,s.you);const p=own();if(!p)return;seq=Math.max(seq,p.inputSeq??0);
  const k=[r.id,r.phase,p.status,p.falls,s.connected].join(':');if(k===key)return;key=k;clear();lastSignature='';host.replaceChildren();host.dataset.phase=r.phase;
  const head=el('div',null,'luck-heading'),title=el('div',null,'length-heading');title.append(el('small','KEKIP ARENA / CAM GEÇİT'),el('h2','Cam Geçit'));const sound=el('button',audio.enabled()?'Ses açık':'Ses kapalı','luck-sound glass-sound');sound.type='button';sound.setAttribute('aria-pressed',String(audio.enabled()));sound.onclick=()=>{audio.setEnabled(!audio.enabled());sound.textContent=audio.enabled()?'Ses açık':'Ses kapalı';sound.setAttribute('aria-pressed',String(audio.enabled()))};head.append(title,sound);host.append(head);
  if(r.phase==='race'){const line=el('div',null,'glass-line');line.append(el('strong','150 sn','glass-timer'),el('span','','glass-progress'));host.append(line,el('p','','glass-status'),el('div','','glass-roster'));
   if(p.status==='racing'&&s.connected){const controls=el('div',null,'glass-controls');controls.append(joystick());const buttons=el('div',null,'glass-actions'),run=el('button','KOŞ','glass-run'),j=el('button','ZIPLA','glass-jump');run.type=j.type='button';run.setAttribute('aria-pressed','false');run.onclick=()=>{touchRun=!touchRun;run.setAttribute('aria-pressed',String(touchRun));send(performance.now(),true)};j.onclick=jump;buttons.append(run,j);controls.append(buttons);host.append(controls);const lanes=el('div',null,'glass-lanes');lanes.setAttribute('aria-label','Sonraki sıraya atla');for(const [i,name] of ['Sol','Orta','Sağ'].entries()){const b=el('button',name+' · '+(i+1),'glass-lane');b.type='button';b.onclick=()=>assist(i);lanes.append(b);}host.append(lanes,el('small','Cama dokun veya 1 / 2 / 3 · WASD ile yürü','glass-note'));}
  }else{const list=el('div',null,'length-ranking');for(const [i,p] of r.ranking.entries()){const row=el('div',null,'length-result-row'+(i===0?' winner':'')+(p.slot===s.you?' own':''));row.append(el('b',p.rank+'. '+(p.slot===s.you?'Sen':seatName(state,p.slot))),el('span',p.finishMs!==null?(p.finishMs/1000).toFixed(2)+' sn':Math.min(r.rows??ROWS,Math.max(0,p.bestRow+1))+'/'+(r.rows??ROWS)+' sıra'));if(r.previewRewards)row.append(el('span','+'+((r.prizes??[60,45,30,15])[i]||0)+' KA','length-reward'));list.append(row)}host.append(list,el('small','Ana haritaya dönüş hazırlanıyor…','glass-note'));}
 }
 const impactFx=hallAction(T,scene,'glass');
 function render(renderer,t=performance.now()){impactFx.begin();const r=state?.glass;if(!r)return false;const dt=lastFrame?Math.min(.1,Math.max(0,(t-lastFrame)/1000)):0;lastFrame=t;send(t);
  if(state.connected)effects.update(r,t);const me=own();if(!me)return false;const now=r.serverTime+Math.max(0,performance.now()-received);
  const timer=host.querySelector('.glass-timer');if(timer)timer.textContent=Math.max(0,Math.ceil((r.endsAt-now)/1000))+' sn';
  const progress=host.querySelector('.glass-progress');if(progress)progress.textContent=Math.min(r.rows??ROWS,Math.max(0,me.bestRow+1))+'/'+(r.rows??ROWS)+' sıra · '+me.falls+' düşüş';
  const status=host.querySelector('.glass-status');if(status)status.textContent=!state.connected?'Bağlantı bekleniyor':me.status==='falling'?'Yeniden doğma: '+Math.max(0,Math.ceil((me.respawnAt-now)/1000))+' sn':me.status==='finished'?'Yarışı bitirdin!':me.row===7?'Bitiş platformuna atla':'Sonraki sırayı seç · Sol / Orta / Sağ';
  const roster=host.querySelector('.glass-roster');if(roster){const value=r.players.filter(p=>p.status==='finished').length+'/'+r.players.length+' oyuncu bitirdi';if(roster.textContent!==value)roster.textContent=value;}
  const j=host.querySelector('.glass-jump');if(j)j.disabled=me.status!=="racing";for(const b of host.querySelectorAll('.glass-lane'))b.disabled=!state.connected||!glassCanAssist(me);
  for(const b of r.tiles){const tile=tiles.get(b.row*COLS+b.col);tile.frame.visible=b.state!=='broken';
   tile.shine.scale.x=b.row===me.row+1?.115:.045;
   tile.shine.material=mat(b.row===me.row+1?'#fff3cc':'#bbdaf6',{emissive:b.row===me.row+1?'#ffb45a':'#406184',emissiveIntensity:.45,transparent:true,opacity:.78,depthWrite:false});tile.glass.material=mat(b.state==='safe'?'#71c9a4':'#91c7e3',{roughness:.17,metalness:.22,transparent:true,opacity:.76,depthWrite:false});}
  for(const p of r.players){const pawn=getPawn?.(p.slot);if(!pawn)continue;if(!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone(),visible:pawn.visible});scene.add(pawn);}
   let old=poses.get(p.slot);if(!old||old.status!==p.status&&(p.status==='racing'||p.status==='finished'))old={x:p.x,y:p.y,z:p.z,status:p.status,grounded:p.grounded,airAt:null,landAt:null};
   const blend=1-Math.exp(-dt*20),dx=p.x-old.x,dz=p.z-old.z,x=Math.abs(dx)<.01?p.x:old.x+dx*blend,z=Math.abs(dz)<.01?p.z:old.z+dz*blend,y=Math.abs(p.y-old.y)<.01?p.y:old.y+(p.y-old.y)*blend;
   const airAt=!p.grounded&&p.status==='racing'?(old.airAt??t):null,landAt=p.grounded&&p.status==='racing'?(old.grounded===false?t:old.landAt):null;
   poses.set(p.slot,{x,y,z,status:p.status,grounded:p.grounded,airAt,landAt});pawn.position.set(x,y+.02,z);pawn.visible=y>-7.5;impactFx.ground(p.slot,pawn,.018,p.grounded&&p.status!=='falling');const actor=getActor?.(p.slot),moving=p.status==='racing'&&p.grounded&&(p.speed??(Math.hypot(dx,dz)>.045?4.6:0))>.12,mode=moving?((p.speed??4.6)>5.1?'run':'walk'):'idle';
   if(landAt!=null)impactFx.contact(p.slot,pawn,Math.max(0,1-(t-landAt)/390));
   const airborne=p.status==='racing'&&!p.grounded,falling=p.status==='falling',tilt=falling?Math.min(.5,Math.max(0,-y*.10)):airborne?-.10:0;pawn.rotation.set(Math.cos(p.heading)*tilt,actor?0:p.heading,-Math.sin(p.heading)*tilt);if(actor){fitting.fit(p.slot,pawn,actor);const air=falling?{kind:'fall',progress:Math.min(1,-y/4)}:airborne?{kind:'jump',progress:p.jumpProgress??Math.min(1,Math.max(0,(t-airAt)/820))}:landAt!==null&&landAt!==undefined&&t-landAt<180?{kind:'land',progress:(t-landAt)/180}:null;actor.update({dt,mode,heading:p.heading,speed:moving?(p.speed??4.6):0,air,choreography:{brace:stillCamera?0:airborne?.72:landAt?.68*Math.max(0,1-(t-landAt)/260):0}});if(p.slot===state.you)host.dataset.pose=air?.kind??mode;}
  }
  renderer.getSize(size);const aspect=size.x/Math.max(1,size.y),mobile=aspect<.85,pose=poses.get(me.slot)??me;
  const spectator=me.status==='finished'&&r.phase==='race'?glassSpectator(r.players,spectatorSlot):null;
  spectatorSlot=spectator?.slot??null;
  const subject=spectator?(poses.get(spectator.slot)??spectator):pose;
  const falling=state.connected&&!stillCamera&&me.status==='falling'&&!spectator;
  const drop=falling?Math.max(-3.2,Math.min(0,pose.y*.75)):0;
  const targetX=subject.x*(falling?.70:mobile?.25:.42),targetZ=Math.max(END,subject.z-(mobile?.5:.24));
  goal.set(targetX,drop,targetZ);
  if(!cameraReady){follow.copy(goal);cameraReady=true}
  else follow.lerp(goal,stillCamera?1:1-Math.exp(-dt*(falling?8:5)));
  surface=renderer.domElement;camera.aspect=aspect;camera.fov=mobile?Math.max(54,Math.min(70,Math.atan(.253/aspect)*360/Math.PI)):46;
  camera.position.set(follow.x+(mobile?0:.65),(mobile?12.2:10.2)+follow.y*.82,follow.z+(mobile?10.5:8.8)+follow.y*.18);
  camera.lookAt(follow.x,.52+follow.y,follow.z-3.5-follow.y*.70);camera.updateProjectionMatrix();
  host.dataset.cameraMode=mobile?'portrait':'desktop';host.dataset.view=falling?'fall':spectator?'spectator':'race';(animateSet??=decorate(T,scene,'glass'))(performance.now());impactFx.draw();renderer.render(scene,camera);return true;
 }
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'glass'))(performance.now());return scene
 },dispose(){restore();impactFx.dispose();animateSet?.dispose?.();window.removeEventListener('pointerdown',tap);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);effects.dispose();audio.dispose();for(const batch of sceneryBatches){scene.remove(batch);batch.dispose()}cube.dispose();cyl.dispose();rock.dispose();crystal.dispose();for(const l of labels){l.map.dispose();l.geo.dispose();l.m.dispose()}mats.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren()}};
}
