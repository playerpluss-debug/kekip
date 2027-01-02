import {hallAction,reliefFaces} from './crown-hall-action.mjs?v=tide2';
import {seatName} from './crown-names.mjs';
import {decorate} from './kekipoly-stage.mjs?v=arc3';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {createHallStyle} from './arena-world-hall-style.mjs?v=midnight1';
import {createHallCamera} from './arena-world-hall-camera.mjs?v=atelier2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
// A shared 3D hall plus exact, unlit PNG choice surfaces for mouse/touch/keyboard.
// Plane UV is bottom-up; server choices and keyboard indices are top-down.
export function colorCellAtUV(u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v)||u<0||u>1||v<0||v>1)return null;
 return Math.min(2,Math.floor((1-v)*3))*3+Math.min(2,Math.floor(u*3));
}
export function colorChoiceToken(r){return r?`${r.id}:${r.question}`:null}
export function colorTimeLeft(r,received,now){if(!r||r.phase!=='lit'||![r.endsAt,r.serverTime,received,now].every(Number.isFinite))return 0;return Math.max(0,Math.min(4000,r.endsAt-r.serverTime-Math.max(0,now-received)))}
export function colorReviewLabel(a){const pick=Number.isInteger(a.choice)&&a.choice>=0&&a.choice<9?String(a.choice+1):'—',correct=Number.isInteger(a.correctChoice)&&a.correctChoice>=0&&a.correctChoice<9?String(a.correctChoice+1):'—';return `${a.status==='hit'?'Doğru':a.status==='early'?'Erken':a.status==='miss'?'Süre doldu':'Yanlış'} · Seçim ${pick} · Doğru ${correct}`}
export function createColorHall(T,{host,choose,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#18353e');scene.fog=new T.FogExp2('#18353e',.018);
 const camera=new T.PerspectiveCamera(40,1,.1,120);camera.position.set(0,14,25);camera.lookAt(0,2,-1);const light=new T.DirectionalLight(0xf7f5e9,2.3);light.position.set(3,12,8);scene.add(light,new T.HemisphereLight(0xe3f5f1,0x304c59,2));
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,6),materials=new Map(),stations=new Map(),borrowed=new Map();
 const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.7}));return materials.get(c);};
 function mesh(parent,geo,c,x,y,z,w,h,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
 box(scene,'#243c4b',0,-.3,2,19,.6,18);box(scene,'#5b8587',0,.04,2,17,.08,16);
 box(scene,'#31525d',0,3.6,-6.5,19,7.2,.6);box(scene,'#a6c8c1',0,3.75,-6.05,7.7,7.1,.3);box(scene,'#17272c',0,3.75,-5.85,7.35,6.75,.18);
 const screenGeo=new T.PlaneGeometry(6.3,6.3),screenMat=new T.MeshBasicMaterial({color:'#32263f',toneMapped:false,fog:false});const screen=new T.Mesh(screenGeo,screenMat);screen.position.set(0,3.75,-5.72);scene.add(screen);
 const mosaic=reliefFaces(T,scene,screen,3,3);
 const dividerMat=new T.MeshBasicMaterial({color:'#20172b',toneMapped:false});for(const d of [-1.05,1.05]){const vertical=new T.Mesh(cube,dividerMat);vertical.scale.set(.065,6.3,.025);vertical.position.set(d,3.75,-5.68);scene.add(vertical);const horizontal=new T.Mesh(cube,dividerMat);horizontal.scale.set(6.3,.065,.025);horizontal.position.set(0,3.75+d,-5.68);scene.add(horizontal);}
 for(const x of [-7.9,7.9]){box(scene,'#7e5c9a',x,3,-5.95,.55,6,.7);box(scene,'#ceb2eb',x,3,-5.55,.09,5.7,.08);}
 // Prism gallery: neutral framing around the exact, unlit puzzle texture.
 const architecture=[],part=(color,x,y,z,w,h,d,rz=0)=>architecture.push({color,x,y,z,w,h,d,rz});
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const z=-5.2+i*2.45;
   part('#2b4955',side*9,1.85,z,.30,3.7,.30);
   part('#8eb7b4',side*8.95,3.75,z,.60,.13,.60);
   part('#547d82',side*8.95,2.35,z,.12,2.3,.12,side*.2);
  }
  for(let i=0;i<5;i++)part(i%2?'#789ca0':'#456b76',side*(4.8+i*.70),6.4,-6.05,.38,.35+i*.32,.32);
  for(let i=0;i<4;i++)part('#b1c3bc',side*6.1,.13,-4.6+i*2.9,1.2,.045,.065);
 }
 const batch=new T.InstancedMesh(cube,mat('#ffffff'),architecture.length),dummy=new T.Object3D();
 batch.name='Prism gallery architecture';
 architecture.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,p.rz);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);batch.setColorAt(i,new T.Color(p.color));});
 batch.computeBoundingSphere();scene.add(batch);
 const style=createHallStyle(T,scene,{kind:'color'});
 for(let slot=0;slot<8;slot++){const g=new T.Group();g.position.set((slot%4-1.5)*4,0,slot<4?-.65:3.5);scene.add(g);mesh(g,cyl,'#2e2040',0,.13,0,1.35,.25,1.35);mesh(g,cyl,ownerColors[slot],0,.27,0,1.3,.06,1.3);style.console(g,ownerColors[slot]);style.answerKey(g,ownerColors[slot]);const cap=g.userData.answerKey;cap.material=cap.material.clone();stations.set(slot,g);}
 const fitting=createHallAvatarFitting(T);
 const hallCamera=createHallCamera(T,{desktop:camera,host,kind:'color',stations,screenBounds:[[-3.85,.2,-5.72],[3.85,.2,-5.72],[-3.85,7.3,-5.72],[3.85,7.3,-5.72]]});
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let state=null,key='',busy=false,imageKey=null,texture=null,serial=0,received=0,epoch=0,previousId=null,wasConnected=false,requestNo=0,localPresses=0,pendingChoice=null,lastRoster='',canvas=null,activeCamera=null;
 const stationProgress=new Map();
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function setImage(src){if(src===imageKey)return;imageKey=src;const ticket=++serial;texture?.dispose();texture=null;screenMat.map=null;screenMat.color.set('#32263f');screenMat.needsUpdate=true;if(!src)return;new T.TextureLoader().load(src,t=>{if(ticket!==serial){t.dispose();return;}texture=t;t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;screenMat.map=t;screenMat.color.set('#ffffff');screenMat.needsUpdate=true;},undefined,()=>{if(ticket===serial){imageKey=null;}});}
 function restore(){impactFx.reset();fitting.clear();for(const [slot,{pawn,parent,pos,rot}] of borrowed){getActor?.(slot)?.restoreReach();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);}borrowed.clear();stationProgress.clear();previousId=null;wasConnected=false;pendingChoice=null;localPresses=0;requestNo++;epoch++;lastRoster='';}
 function submit(i){
  const r=state?.color;if(!state?.connected||!r||r.phase!=='lit'||!r.colorImage||busy||!Number.isInteger(i)||i<0||i>8||colorTimeLeft(r,received,performance.now())<=0)return;
  if(!reduced)mosaic.press(i,colorChoiceToken(r));
  busy=true;const token=colorChoiceToken(r),ticket=++requestNo,pressEpoch=epoch;
  pendingChoice={token,question:r.question,completed:r.completed,index:i};
  choose(r.id,r.question,i,result=>{
   if(pressEpoch!==epoch||state?.color?.id!==r.id||!state.connected)return;
   if(result?.ok){
    localPresses++;
    if(state.color?.phase==='lit')impactFx.launch(state.you,stations.get(state.you)?.userData.answerKey,mosaic.pieces[i].position);
    if(ticket===requestNo&&colorChoiceToken(state.color)===token)pendingChoice=null;
    return;
   } // A late acknowledgment must not unlock a newer question.
   if(ticket!==requestNo||colorChoiceToken(state?.color)!==token)return;
   busy=false;pendingChoice=null;
  });
 }
 let cursor=4,pointing=false;
 const reticle=new T.LineSegments(new T.EdgesGeometry(new T.PlaneGeometry(1.95,1.95)),new T.LineBasicMaterial({color:0xffdb69,depthTest:false}));
 reticle.visible=false;reticle.renderOrder=30;scene.add(reticle);
 function keyboard(e){
  if(state?.color?.phase!=='lit'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;
  if(/^(Digit|Numpad)[1-9]$/.test(e.code)){e.preventDefault();submit(Number(e.code.slice(-1))-1);return}
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Space'].includes(e.code))return;
  e.preventDefault();
  if(e.code==='Space'||e.code==='Enter'){if(pointing)submit(cursor);return}
  const x=cursor%3,z=Math.floor(cursor/3);
  cursor=3*Math.max(0,Math.min(2,z+Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp')))+
    Math.max(0,Math.min(2,x+Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft')));
  pointing=true;
 }
 const flash=new T.Mesh(new T.PlaneGeometry(1.95,1.95),new T.MeshBasicMaterial({transparent:true,depthWrite:false,opacity:0}));
 scene.add(flash);flash.visible=false;
 let shown='',flashAt=0;
 const ray=new T.Raycaster(),ndc=new T.Vector2();
 function pick(e){
  if(e.isPrimary===false||e.button!==0||!canvas||!activeCamera||!texture||!state?.color||busy)return;
  const rect=canvas.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return;
  ndc.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
  activeCamera.updateMatrixWorld();screen.updateWorldMatrix(true,false);ray.setFromCamera(ndc,activeCamera);
  const hit=ray.intersectObject(screen,false)[0];if(!hit?.uv)return;
  const i=colorCellAtUV(hit.uv.x,hit.uv.y);if(i!==null)submit(i);
 }
 window.addEventListener('keydown',keyboard);
 function update(s){state=s;received=performance.now();const r=s?.color;host.hidden=!r;if(!r){restore();setImage(null);host.replaceChildren();key='';busy=false;return;}
 // Only the local question changes the choice grid. Other players' progress never replaces it.
 const reconnect=!!s.connected&&!wasConnected,newGame=previousId!==r.id;
 if(newGame||reconnect||!s.connected){epoch++;requestNo++;pendingChoice=null;localPresses=0;stationProgress.clear();for(const p of r.players)stationProgress.set(p.slot,{completed:p.completed,at:-Infinity});}
 else for(const p of r.players){
  const old=stationProgress.get(p.slot);
  if(!old||p.completed!==old.completed)stationProgress.set(p.slot,{completed:p.completed,at:old&&p.completed>old.completed?performance.now():-Infinity});
 }
 // Other players' completion counters include timeouts; never imply a correct answer or a button press.
 previousId=r.id;wasConnected=!!s.connected;
 const k=r.id+':'+r.question+':'+r.phase+':'+s.connected+':'+!!r.colorImage;
 if(s.connected&&r.colorImage&&imageKey===null&&k===key)setImage(r.colorImage);
 if(k!==key){cursor=4;pointing=false;if(pendingChoice&&r.completed>pendingChoice.completed){pendingChoice=null;}key=k;busy=false;lastRoster='';setImage(s.connected?r.colorImage??null:null);host.dataset.phase=r.phase;host.replaceChildren();
 const title=el('h2','RENK FARKI · '+r.completed+'/'+r.questionCount);const hint=el('p',!s.connected?'Bağlantı bekleniyor':r.phase==='prepare'?'Sorular hazırlanıyor…':r.phase==='results'?'SONUÇLAR':r.phase==='waiting'?'10 soru tamamlandı · Diğer oyuncular bekleniyor':'Soru '+r.question+' / '+r.questionCount+' · Farklı kareyi seç');hint.setAttribute('aria-live','polite');host.append(title,hint);
 if(r.phase==='lit'){const timer=el('strong','4.0 sn','color-timer');timer.id='color-timer';host.append(timer);const meter=el('progress',null,'color-clock');meter.max=4000;meter.value=4000;meter.setAttribute('aria-label','Soru için kalan süre');meter.style.cssText='width:100%;height:5px;accent-color:#9ddcd1';host.append(meter);}
 const progress=el('div',null,'color-progress');for(let i=0;i<r.questionCount;i++){const dot=el('i',null,i<r.completed?'done':i===r.completed?'current':'');progress.append(dot);}host.append(progress);
 const status=el('div',null,'color-status');host.append(status);
 if(r.phase==='results'){const table=el('div',null,'color-ranking');for(const [i,p] of r.ranking.entries()){const rank=r.ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1,row=el('div',null,'color-result-row');row.append(el('b',rank+'. '+seatName(state,p.slot)),el('strong',p.correct+'/10'),el('span',(p.totalMs/1000).toFixed(2)+' sn'));if(r.previewRewards)row.append(el('span','+'+(p.correct>0?((r.prizes??[60,45,30,15])[i]||0):0)+' KA'));table.append(row);}host.append(table);const own=el('div',null,'color-review');r.answers.forEach((a,i)=>{const item=el('span',(i+1)+' · '+(a.status==='hit'?'✓':'×'),a.status==='hit'?'hit':'miss');item.title=colorReviewLabel(a);item.setAttribute('aria-label','Soru '+(i+1)+' · '+colorReviewLabel(a));own.append(item);});host.append(own);}
 }
 const status=host.querySelector('.color-status'),roster=r.players.map(p=>p.slot+':'+p.completed).join(',');if(status&&roster!==lastRoster){lastRoster=roster;status.replaceChildren();for(const p of r.players)status.append(el('span',seatName(state,p.slot)+' · '+p.completed+'/'+r.questionCount));}
 }
 const impactFx=hallAction(T,scene,'color');
 function render(renderer,t=performance.now()){impactFx.begin();if(!state?.color)return false;activeCamera=hallCamera.frame(renderer,state.players);if(canvas!==renderer.domElement){canvas?.removeEventListener?.('pointerdown',pick);canvas=renderer.domElement;canvas?.addEventListener?.('pointerdown',pick);}const r=state.color,timer=host.querySelector('#color-timer');if(timer&&r.endsAt!==null){const remaining=colorTimeLeft(r,received,performance.now());timer.textContent=(remaining/1000).toFixed(1)+' sn';const meter=host.querySelector('.color-clock');if(meter)meter.value=remaining;}for(const p of state.color.players){const pawn=getPawn?.(p.slot),g=stations.get(p.slot);if(pawn&&!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});g.add(pawn);}if(pawn){pawn.position.set(0,.35,.12);impactFx.ground(p.slot,pawn,.315);pawn.rotation.set(0,Math.PI,0);fitting.fit(p.slot,pawn,getActor?.(p.slot));const cap=g.userData.answerKey,progress=stationProgress.get(p.slot),age=performance.now()-(progress?.at??-Infinity);cap.material.emissiveIntensity=.23+(!reduced&&state.connected&&age>=0&&age<500?.58*(1-age/500):0);style.respond(g,getActor?.(p.slot),r.id+':'+epoch,p.slot===state.you&&!reduced?localPresses:0);}}
 reticle.visible=pointing&&r.phase==='lit'&&!!texture&&!busy;
 if(reticle.visible){reticle.position.copy(mosaic.pieces[cursor].position);reticle.position.z+=.16}
 const stamp=r.id+':'+r.completed;
 if(stamp!==shown){
  const i=r.feedback?.choice;
  flash.visible=!!shown&&Number.isInteger(i)&&!!mosaic.pieces[i];
  if(flash.visible){
   flash.position.copy(mosaic.pieces[i].position);flash.position.z+=.15;
   flash.material.color.set(r.feedback.status==='hit'?0x42fdad:0xff395e);flashAt=t;
  }
  shown=stamp;
 }
 if(flash.visible){
  const u=Math.min(1,(t-flashAt)/360);flash.material.opacity=.58*(1-u);
  flash.scale.setScalar(reduced?1:.78+.22*Math.sin(Math.PI*u));flash.visible=u<1;
 }
 mosaic.show(!!texture&&state.color.phase==='lit',colorChoiceToken(state.color));
 host.dataset.avatarHeights=JSON.stringify(fitting.heights());host.dataset.avatarCount=String(state.color.players.filter(p=>getActor?.(p.slot)).length);(animateSet??=decorate(T,scene,'color'))(performance.now());impactFx.draw();renderer.render(scene,activeCamera);return true;}
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'color'))(performance.now());return scene
 },dispose(){restore();impactFx.dispose();reticle.geometry.dispose();reticle.material.dispose();flash.geometry.dispose();flash.material.dispose();mosaic.dispose();animateSet?.dispose?.();setImage(null);window.removeEventListener('keydown',keyboard);canvas?.removeEventListener?.('pointerdown',pick);batch.dispose();cube.dispose();cyl.dispose();screenGeo.dispose();screenMat.dispose();dividerMat.dispose();for(const g of stations.values())g.userData.answerKey.material.dispose();style.dispose();materials.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren();}};
}
