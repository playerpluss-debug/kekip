import {hallAction} from './crown-hall-action.mjs?v=atelier2';
import {seatName} from './crown-names.mjs';
import {decorate,sharpCanvas,sharpTexture} from './kekipoly-stage.mjs?v=atelier2';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {createHallStyle} from './arena-world-hall-style.mjs?v=midnight1';
import {createHallCamera} from './arena-world-hall-camera.mjs?v=atelier2';
// Separate lightweight 3D competition hall; no second WebGL context.
import {ownerColors} from './arena-world-property-view.mjs?v=2';
export function reflexCue(phase){
 switch(phase){
 case 'green':return {label:'BAS!',symbol:'✓',instruction:'Şimdi bas!',color:'#24e675'};
 case 'red':return {label:'BEKLE',symbol:'×',instruction:'Bekle · yeşil sinyali bekle',color:'#ef364c'};
 case 'yellow':return {label:'BEKLE',symbol:'Ⅱ',instruction:'Bekle · yeşil sinyali bekle',color:'#ffd33e'};
 case 'intermission':return {label:'TUR BİTTİ',symbol:'—',instruction:'Tur tamamlandı',color:'#241d31'};
 case 'results':return {label:'SONUÇLAR',symbol:'★',instruction:'Toplam süre · sonuçlar',color:'#6e4e9e'};
 default:return {label:'BEKLE',symbol:'Ⅱ',instruction:'Yeşil yanınca bas',color:'#241d31'};
 }
}
export function reflexPressWeight(age){
 if(!Number.isFinite(age)||age<0||age>=520)return 0;
 const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 return smooth(age/135)*smooth((520-age)/220);
}
export function createReflexHall(T,{host,press,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#171f30');scene.fog=new T.FogExp2('#171f30',.019);
 const camera=new T.PerspectiveCamera(42,1,.1,100);camera.position.set(0,13,23);camera.lookAt(0,1,-1);
 scene.add(new T.HemisphereLight(0xe2ebff,0x293145,1.75));const light=new T.DirectionalLight(0xffe1bb,2.75);light.position.set(-8,12,8);scene.add(light);
 const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,32),mats=new Map(),stations=new Map(),borrowed=new Map();
 const material=(c,e=0)=>{const k=c+':'+e;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.63,metalness:.12,emissive:c,emissiveIntensity:e}));return mats.get(k)};
 function mesh(parent,g,c,x,y,z,w,h,d,e=0){const m=new T.Mesh(g,material(c,e));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const B=(p,c,x,y,z,w,h,d,e=0)=>mesh(p,cube,c,x,y,z,w,h,d,e);
 B(scene,'#253244',0,-.28,0,19,.55,15);B(scene,'#47566a',0,.02,0,16,.09,11.5);
 const floorTiles=new T.InstancedMesh(cube,material('#354253'),54);let tileIndex=0;const tileMatrix=new T.Matrix4(),tileScale=new T.Vector3(1.96,.04,1.96),tileRotation=new T.Quaternion();
 for(let x=-8;x<=8;x+=2)for(let z=-5;z<=5;z+=2){tileMatrix.compose(new T.Vector3(x,.085,z),tileRotation,tileScale);floorTiles.setMatrixAt(tileIndex++,tileMatrix);}floorTiles.instanceMatrix.needsUpdate=true;scene.add(floorTiles);
 for(const x of [-8.2,8.2])B(scene,'#ad8864',x,.15,0,.07,.07,11,.16);
 B(scene,'#ad8864',0,.15,1.35,15.8,.07,.07,.12);
 B(scene,'#263346',0,3.2,-7,19,6.4,.65);B(scene,'#a88e77',0,3.2,-6.58,10.6,4.7,.3);
 const screen=B(scene,'#342744',0,3.2,-6.37,10,4.1,.14);
 // An unlit cue preserves the exact signal hue regardless of room lighting.
 const cueMaterial=new T.MeshBasicMaterial({color:reflexCue('dark').color,toneMapped:false,fog:false});// A suspended signal drum with mechanical striker arms.
 const drum=mesh(scene,cylinder,'#deb36d',0,3.2,-6.12,2.17,.42,2.17);
 drum.rotation.x=Math.PI/2;
 const lens=mesh(scene,cylinder,'#26172d',0,3.2,-5.88,1.96,.1,1.96);
 lens.rotation.x=Math.PI/2;lens.material=cueMaterial;
 const strikers=[-1,1].map(side=>{
  // Twin backlit shutters share the drum phase, even on narrow screens.
  for(let j=0;j<3;j++){
   const x=side*(2.42+j*.71),h=2.68-j*.48;
   B(scene,'#e8b571',x,3.2,-6.08,.69,h+.18,.2).rotation.z=-side*.14;
   const pane=B(scene,'#26172d',x,3.2,-5.96,.55,h,.08);
   pane.material=cueMaterial;pane.rotation.z=-side*.14;
  }
  const arm=new T.Group();arm.position.set(side*3.65,5.3,-5.92);scene.add(arm);
  B(arm,'#cc9162',0,-1,0,.14,2,.16);
  B(arm,'#efb562',0,-2.05,0,.88,.58,.6);
  B(arm,'#704477',0,-2.05,0,.54,.64,.64);
  return arm;
 });
 // Readable shape and word cue, updated only from the public server phase.
 const signalCanvas=document.createElement('canvas'),signalCtx=sharpCanvas(signalCanvas,768,288);
 const signalTex=sharpTexture(T,signalCanvas);signalTex.colorSpace=T.SRGBColorSpace;
 const signalGeo=new T.PlaneGeometry(7.1,3.08),signalMat=new T.MeshBasicMaterial({map:signalTex,transparent:true,depthWrite:false,toneMapped:false,fog:false});
 const signalMesh=new T.Mesh(signalGeo,signalMat);signalMesh.position.set(0,3.2,-5.72);scene.add(signalMesh);
 let lastPhase=null;
 function showSignal(phase){
  if(lastPhase===phase)return;lastPhase=phase;const cue=reflexCue(phase);cueMaterial.color.set(cue.color);
  signalCtx.clearRect(0,0,768,288);signalCtx.textAlign='center';signalCtx.textBaseline='middle';
  signalCtx.fillStyle=['red','yellow','green'].includes(phase)?'#20182f':'#f3e6ff';
  signalCtx.font='900 100px system-ui';if(phase==='green'){
   signalCtx.beginPath();signalCtx.moveTo(341,90);signalCtx.lineTo(375,122);signalCtx.lineTo(429,53);
   signalCtx.lineCap=signalCtx.lineJoin='round';signalCtx.lineWidth=17;signalCtx.strokeStyle='#20182f';signalCtx.stroke();
  }else if(cue.symbol==='Ⅱ'){
   for(const x of [348,400])signalCtx.fillRect(x,50,21,81);
  }else signalCtx.fillText(cue.symbol,384,91);
  signalCtx.font='900 66px system-ui';signalCtx.fillText(cue.label,384,204);signalTex.needsUpdate=true;
 }
 showSignal('dark');
 for(const y of [0.88,5.52])B(scene,'#e0b984',0,y,-6.3,11,.13,.16);
 for(const x of [-5.48,5.48])B(scene,'#b99cdd',x,3.2,-6.3,.15,4.65,.16);
 B(scene,'#21182f',0,6.1,-6.42,9.6,.58,.45);
 const boardCanvas=document.createElement('canvas');const ctx=sharpCanvas(boardCanvas,1024,96);
 ctx.fillStyle='#21182f';ctx.fillRect(0,0,1024,96);ctx.fillStyle='#e7ccff';ctx.font='bold 52px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('K E K I P   •   R E F L E K S',512,48);
 const boardTex=sharpTexture(T,boardCanvas);boardTex.colorSpace=T.SRGBColorSpace;const signGeo=new T.PlaneGeometry(9.2,.86),signMat=new T.MeshBasicMaterial({map:boardTex,toneMapped:false});const sign=new T.Mesh(signGeo,signMat);sign.position.set(0,6.1,-6.15);scene.add(sign);
 for(const x of [-7.8,7.8]){B(scene,'#735092',x,3,-6.5,.7,6,1);B(scene,'#d9aaed',x,3,-5.95,.14,5.6,.09,.65);}
 for(const x of [-9,9]){B(scene,'#563b70',x,1.2,0,.45,2.4,14);for(let z=-5;z<=5;z+=2.5)B(scene,'#c7a0eb',x,1.4,z,.13,.17,1.5,.55);}
 // A dedicated broadcast arena: steel trusses, amber trim, stepped stands.
 // These lights are neutral and static; the public signal is the only countdown cue.
 const arenaRows=[];
 const part=(color,x,y,z,w,h,d,rz=0)=>arenaRows.push({color,x,y,z,w,h,d,rz});
 for(const sign of [-1,1]){
  for(let j=0;j<3;j++){
   part('#293647',sign*(9.5+j*.86),.22+j*.48,-.8,.85,.5+j*.86,12.8);
   part('#a78970',sign*(9.5+j*.86),.50+j*.91,-.8,.79,.07,12.4);
  }
  for(const z of [-5.8,0,5.8]){
   part('#435163',sign*9.1,3.05,z,.31,6.1,.34);
   part('#536379',sign*9.1,5.95,z,.53,.26,.55);
   part('#a98d70',sign*9.1,4.8,z,.12,1.55,.12,.38*sign);
  }
 }
 for(const x of [-7,-3.5,0,3.5,7]){
  part('#42516a',x,7.15,-6.8,3.3,.29,.45);
  part('#ceae87',x,6.86,-6.46,.78,.12,.20);
 }
 for(let i=0;i<8;i++){
  const x=(i-3.5)*2;
  part(i%2?'#b9a48a':'#485367',x,.12,6.05,1.4,.05,.22);
 }
 const arenaBatch=new T.InstancedMesh(cube,material('#ffffff'),arenaRows.length),dummy=new T.Object3D();
 arenaBatch.name='Reflex broadcast arena architecture';
 arenaRows.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,p.rz);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();arenaBatch.setMatrixAt(i,dummy.matrix);arenaBatch.setColorAt(i,new T.Color(p.color));});
 arenaBatch.computeBoundingSphere();scene.add(arenaBatch);
 const style=createHallStyle(T,scene,{kind:'reflex'});
 for(let slot=0;slot<8;slot++){const group=new T.Group(),x=(slot%4-1.5)*4,z=slot<4?-.9:3.5;group.position.set(x,0,z);scene.add(group);
  mesh(group,cube,'#21172d',0,.13,0,3.21,.25,3.21);mesh(group,cylinder,ownerColors[slot],0,.25,0,1.47,.10,1.47,.25);mesh(group,cylinder,'#544363',0,.315,0,1.31,.07,1.31);
  style.console(group,ownerColors[slot]);
  mesh(group,cylinder,'#35203e',0,1.24,-.66,.38,.15,.38);const cap=mesh(group,cylinder,ownerColors[slot],0,1.4,-.66,.32,.18,.32,.35);
  // Independent cap material: feedback must not recolor another station or console.
  cap.material=cap.material.clone();
  const statusHalo=mesh(group,cylinder,ownerColors[slot],0,1.305,-.66,.45,.035,.45,.35);statusHalo.material=statusHalo.material.clone();
  const labelCanvas=document.createElement('canvas');const c=sharpCanvas(labelCanvas,128,64);c.fillStyle='#21182f';c.fillRect(0,0,128,64);c.fillStyle='#ffffff';c.font='bold 42px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(String(slot+1).padStart(2,'0'),64,32);const labelTex=sharpTexture(T,labelCanvas);labelTex.colorSpace=T.SRGBColorSpace;const labelMat=new T.MeshBasicMaterial({map:labelTex,toneMapped:false});const labelGeo=new T.PlaneGeometry(.6,.3);const label=new T.Mesh(labelGeo,labelMat);label.position.set(0,.49,-.405);group.add(label);stations.set(slot,{group,cap,statusHalo,labelTex,labelMat,labelGeo});}
 const fitting=createHallAvatarFitting(T);
 const hallCamera=createHallCamera(T,{desktop:camera,host,kind:'reflex',stations:new Map([...stations].map(([slot,s])=>[slot,s.group])),screenBounds:[[-5.6,.8,-6.37],[5.6,.8,-6.37],[-5.6,6.55,-6.37],[5.6,6.55,-6.37]]});
 let state=null,enabled=false,busy=false,lastKey='',roundId=null,wasConnected=false,requestNo=0,canvas=null;const presses=new Map(),previous=new Map(),target=new T.Vector3();
 const el=(tag,text,id)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(id)n.id=id;return n};
 function attempt(){const r=state?.reflex;if(!enabled||busy||!state?.connected||!r||['results','intermission'].includes(r.phase)||r.players.find(p=>p.slot===state.you)?.status!=='waiting')return;busy=true;const ticket=++requestNo;press(r.id,r.attempt,result=>{if(ticket!==requestNo||!state?.connected||state.reflex?.id!==r.id||state.reflex.attempt!==r.attempt)return;if(!result?.ok)busy=false;});}
 function key(e){if((e.code==='KeyE'||(e.code==='Space'&&!e.target?.closest?.('button,summary')))&&!e.repeat&&enabled&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();attempt();}}
 window.addEventListener('keydown',key);
 function worldPress(e){if(e.isPrimary===false||e.button!==0)return;attempt();}
 function restore(){impactFx.reset();fitting.clear();requestNo++;wasConnected=false;lastPhase=null;showSignal('dark');for(const [slot,{pawn,parent,position,rotation}] of borrowed){getActor?.(slot)?.restoreReach();parent?.add(pawn);pawn.position.copy(position);pawn.rotation.copy(rotation);}borrowed.clear();presses.clear();previous.clear();roundId=null;}
 function update(s){state=s;enabled=!!s?.reflex;host.hidden=!enabled;if(!enabled){restore();host.replaceChildren();lastKey='';return;}
  const r=s.reflex;const key=r.id+':'+r.revision+':'+s.connected+':'+s.you;if(key===lastKey)return;lastKey=key;
  const reconnect=!!s.connected&&!wasConnected;wasConnected=!!s.connected;
  if(roundId!==r.id+':'+r.attempt||reconnect||!s.connected){delete host.dataset.reachSlot;roundId=r.id+':'+r.attempt;requestNo++;busy=false;presses.clear();previous.clear();for(const p of r.players)previous.set(p.slot,p.status);}else for(const p of r.players){if(previous.get(p.slot)==='waiting'&&['hit','early'].includes(p.status))presses.set(p.slot,null);previous.set(p.slot,p.status);}
  showSignal(s.connected?r.phase:'dark');host.dataset.phase=r.phase;
  for(const [slot,station] of stations){
   const p=r.players.find(q=>q.slot===slot),status=p?.status??'waiting';
   const color=status==='hit'?'#62e7a6':status==='early'?'#ff697e':status==='missed'?'#a396b1':ownerColors[slot];
   station.group.scale.y=status==='early'?.88:status==='hit'?1.07:1;
   station.cap.material.color.set(color);station.statusHalo.material.color.set(color);
   station.statusHalo.material.emissive.set(color);station.statusHalo.material.emissiveIntensity=p&&status!=='waiting'?.7:.18;
  }
  let info=host.querySelector('.reflex-info');if(!info){info=el('div',null,'reflex-info');info.className='reflex-info';host.prepend(info);}const priorButton=host.querySelector('#reflex-press');info.replaceChildren();const h=el('h2','REFLEKS · '+r.attempt+'/'+r.attemptCount);info.append(h,el('strong',s.connected?reflexCue(r.phase).instruction:'Bağlantı bekleniyor','reflex-signal'));
  const status=el('div',null,'reflex-status');status.className='reflex-status';for(const p of r.players){status.append(el('span',seatName(state,p.slot,8)+': '+({waiting:'Bekliyor',hit:'Bastı',early:'Erken',missed:'Süre doldu'})[p.status]+' · '+(Number.isFinite(p.ms)&&!['results','intermission'].includes(r.phase)?p.ms+' ms / toplam '+(p.totalMs+p.ms):p.totalMs)+' ms'));}info.append(status);
  if(r.phase==='results'){priorButton?.remove();const table=el('div',null,'reflex-ranks');for(const [i,p] of r.ranking.entries()){const row=el('div',null,'reflex-rank');row.className='reflex-rank'+(i===0?' winner':'');const name=el('b',(i+1)+'. '+seatName(state,p.slot));const splits=el('small',p.attempts.map(a=>a.ms+(a.status==='hit'?'':'*')).join(' + '));const total=el('strong',p.ms+' ms');row.append(name,splits,total);if(r.previewRewards)row.append(el('span','+'+(p.status==='hit'?((r.prizes??[60,45,30,15])[i]||0):0)+' KA'));table.append(row);}info.append(table);info.append(el('small',r.previewRewards?'Ödüller sunucu tarafından haritaya dönüşte verilecek.':r.autoAdvance?'Haritaya dönülüyor…':'Test sonucu · ödül henüz dağıtılmıyor.'));}
  else if(r.phase==='intermission'){priorButton?.remove();info.append(el('small','Sonraki turda yeniden yeşili yakala.'));}else{const b=priorButton||el('button','BAS · E','reflex-press');b.disabled=!s.connected||r.players.find(p=>p.slot===s.you)?.status!=='waiting';b.onclick=attempt;if(!priorButton)host.append(b);}
 }
 const strikePoint=new T.Vector3(0,3.2,-5.53);
 const impactFx=hallAction(T,scene,'reflex');
 function render(renderer,t=performance.now()){impactFx.begin(); if(!enabled)return false;const activeCamera=hallCamera.frame(renderer,state.players);
  if(canvas!==renderer.domElement){canvas?.removeEventListener?.('pointerdown',worldPress);canvas=renderer.domElement;canvas?.addEventListener?.('pointerdown',worldPress);}
  let swing=0;
  for(const p of state.reflex.players){const station=stations.get(p.slot),pawn=getPawn?.(p.slot);if(pawn&&!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,position:pawn.position.clone(),rotation:pawn.rotation.clone()});station.group.add(pawn);}
   if(pawn){pawn.position.set(0,.35,.12);impactFx.ground(p.slot,pawn,.315);pawn.rotation.set(0,Math.PI,0);}let weight=0;if(presses.has(p.slot)){let motion=presses.get(p.slot);if(motion===null){motion={last:t,elapsed:0};
    if(p.status==='hit')impactFx.launch(p.slot,station.cap,strikePoint);presses.set(p.slot,motion);}motion.elapsed+=Math.min(100,Math.max(0,t-motion.last));motion.last=t;weight=reflexPressWeight(motion.elapsed);if(motion.elapsed>=520)presses.delete(p.slot);}swing=Math.max(swing,weight);station.cap.position.y=1.4-.13*weight;const actor=getActor?.(p.slot);if(actor){fitting.fit(p.slot,pawn,actor);station.cap.getWorldPosition(target);target.y+=.09;const reached=actor.reach(target,weight);if(weight>.2&&reached)host.dataset.reachSlot=String(p.slot);}}
  strikers.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(.16-.85*swing));
  host.dataset.avatarHeights=JSON.stringify(fitting.heights());host.dataset.avatarCount=String(state.reflex.players.filter(p=>getActor?.(p.slot)).length);(animateSet??=decorate(T,scene,'reflex'))(performance.now());impactFx.draw();renderer.render(scene,activeCamera);return true;
 }
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'reflex'))(performance.now());return scene
 },dispose(){restore();impactFx.dispose();animateSet?.dispose?.();window.removeEventListener('keydown',key);canvas?.removeEventListener?.('pointerdown',worldPress);arenaBatch.dispose();cube.dispose();cylinder.dispose();floorTiles.dispose();style.dispose();cueMaterial.dispose();signalTex.dispose();signalGeo.dispose();signalMat.dispose();boardTex.dispose();signGeo.dispose();signMat.dispose();for(const st of stations.values()){st.labelTex.dispose();st.labelGeo.dispose();st.labelMat.dispose();st.cap.material.dispose();st.statusHalo.material.dispose();}mats.forEach(m=>m.dispose());host.hidden=true;}};
}
