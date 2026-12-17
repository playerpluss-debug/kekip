import {hallAction} from './crown-hall-action.mjs?v=atelier2';
import {seatName} from './crown-names.mjs';
import {decorate,sharpCanvas,sharpTexture} from './kekipoly-stage.mjs?v=atelier2';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=starlight1';
import {createHallStyle} from './arena-world-hall-style.mjs?v=midnight1';
import {createHallCamera} from './arena-world-hall-camera.mjs?v=atelier2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
// No moving clock, live counter, flashing light or opponent response animation.
export function timingCanPress(s,busy=false){return !!(s?.connected&&s.timing?.phase==='active'&&!s.timing.answered&&!busy);}
export function timingReviewLayout(a){
 if(!a||!Number.isFinite(a.targetMs)||a.targetMs<=0)return null;
 const measured=a.status==='miss'||!Number.isFinite(a.elapsedMs)?null:Math.max(0,a.elapsedMs);
 const scale=Math.max(10000,a.targetMs,measured??0);
 return {target:100*a.targetMs/scale,actual:measured===null?null:100*measured/scale,delta:measured===null?null:measured-a.targetMs};
}
export function createTimingHall(T,{host,press,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#251833');scene.fog=new T.FogExp2('#251833',.017);
 const camera=new T.PerspectiveCamera(40,1,.1,120);camera.position.set(0,14,25);camera.lookAt(0,2,-1);
 const light=new T.DirectionalLight(0xffd59f,2.6);light.position.set(3,12,8);scene.add(light,new T.HemisphereLight(0xe8d3ff,0x463145,1.65));
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,48),ring=new T.TorusGeometry(1,.025,8,72),gem=new T.OctahedronGeometry(1),mats=new Map(),stations=new Map(),borrowed=new Map();
 const mat=c=>{if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.55,metalness:.14}));return mats.get(c)};
 function mesh(parent,geo,c,x,y,z,w,h,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m}
 const B=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
 B(scene,'#382b36',0,-.3,2,19,.6,18);B(scene,'#665049',0,.04,2,17,.08,16);
 for(const x of [-8.2,8.2])B(scene,'#b392c1',x,.10,0,.06,.025,11.5);
 B(scene,'#46313f',0,3.75,-6.6,19,7.5,.6);
 B(scene,'#b89a77',0,3.75,-6.12,11.8,6.8,.35);
 B(scene,'#2b203b',0,3.75,-5.9,11.4,6.4,.25);
 // Layered brass clock surround and architectural frame; all decorations remain static.
 for(const x of [-7.7,7.7]){B(scene,'#44315b',x,3.55,-6.06,.82,6.55,.48);for(const y of [.45,6.7])B(scene,'#bba079',x,y,-5.93,1.08,.24,.68);B(scene,'#876a9d',x,3.55,-5.78,.14,5.78,.08);}
 for(const x of [-6.0,6.0]){B(scene,'#4e3a65',x,2.2,-5.82,.72,3.5,.44);B(scene,'#a78b66',x,3.98,-5.8,.95,.15,.64);mesh(scene,gem,'#cbb5e3',x,4.48,-5.7,.28,.48,.28);}
 for(const z of [-5.55,5.55])B(scene,'#a98b6c',0,.10,z,16.4,.03,.06);
 for(const x of [-8.0,8.0])for(const z of [-4.1,-.1,3.9]){B(scene,'#483451',x,.09,z,.55,.05,.55);const tile=B(scene,'#987dab',x,.124,z,.23,.025,.23);tile.rotation.y=Math.PI/4;}

 // The two pointers only appear after scoring. Never animate a hidden timer.
 const pointers=['#73f0da','#ff9861'].map((color,i)=>{
  const arm=new T.Group();arm.position.set(0,3.85,-5.08);scene.add(arm);
  B(arm,color,0,2.46-i*.33,0,.13,.75,.14);
  mesh(arm,gem,color,0,2.84-i*.33,0,.18,.23,.15);return arm;
 });
 const dial=mesh(scene,cyl,'#c8ab78',0,3.85,-5.65,3.08,.18,3.08);dial.rotation.x=Math.PI/2;
 const inner=mesh(scene,cyl,'#302431',0,3.85,-5.50,2.92,.15,2.92);inner.rotation.x=Math.PI/2;
 for(const [radius,color,z] of [[3.03,'#ead1a0',-5.43],[2.86,'#ad8b62',-5.39],[2.50,'#775d90',-5.32]])mesh(scene,ring,color,0,3.85,z,radius,radius,1);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;const g=mesh(scene,gem,'#d6ba87',Math.sin(a)*2.7,3.85+Math.cos(a)*2.7,-5.27,.13,.19,.07);g.rotation.z=-a;}
 // Static ornament: no hands and no ticking during active play.
 for(let i=0;i<12;i++){if(i%3===0)continue;const a=i*Math.PI/6;const m=B(scene,'#c8ab78',Math.sin(a)*2.7,3.85+Math.cos(a)*2.7,-5.35,.085,.21,.06);m.rotation.z=-a}
 const canvas=document.createElement('canvas');const ctx=sharpCanvas(canvas,640,320),tex=sharpTexture(T,canvas);tex.colorSpace=T.SRGBColorSpace;
 const screenGeo=new T.PlaneGeometry(5.1,2.55),screenMat=new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false});const screen=new T.Mesh(screenGeo,screenMat);screen.position.set(0,3.85,-5.28);scene.add(screen);
 // The quiet chamber is deliberately motionless: brass ribs, inset stone,
 // heavy plinths and static warm lamps. Nothing encodes elapsed time.
 const rows=[],part=(color,x,y,z,w,h,d,rz=0)=>rows.push({color,x,y,z,w,h,d,rz});
 for(const side of [-1,1]){
  for(const z of [-5,-1,3]){
   const x=side*9.15;
   part('#453642',x,.27,z,.92,.55,.9);
   part('#76604d',x,2.55,z,.38,4.4,.42);
   part('#c4a16e',x,4.73,z,.72,.18,.69);
   part('#d7b77c',x-side*.26,3.18,z,.16,.56,.18);
   part('#4b3946',x,5.04,z,.82,.44,.82);
  }
  for(let i=0;i<5;i++){
   const x=side*(6.3+i*.53);
   part('#6f544b',x,6.05,-6.13,.26,1.6,.29);
   part('#d2ad76',x,6.85,-6.02,.32,.11,.33);
  }
  part('#57434b',side*9.15,5.15,-.7,.45,.34,11.8);
  part('#c3a170',side*9.12,.15,-.7,.095,.045,11);
 }
 for(let i=0;i<7;i++)part(i%2?'#a58a68':'#463743',(i-3)*2.1,.12,5.8,1.65,.045,.16);
 const chamber=new T.InstancedMesh(cube,mat('#ffffff'),rows.length),dummy=new T.Object3D();
 chamber.name='Still time chamber architecture';
 rows.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,0,p.rz);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();chamber.setMatrixAt(i,dummy.matrix);chamber.setColorAt(i,new T.Color(p.color));});
 chamber.computeBoundingSphere();scene.add(chamber);
 const style=createHallStyle(T,scene,{kind:'timing'});
 for(let slot=0;slot<8;slot++){const g=new T.Group();g.position.set((slot%4-1.5)*4,0,slot<4?-.65:3.5);scene.add(g);mesh(g,cyl,'#2d203d',0,.13,0,1.35,.25,1.35);mesh(g,cyl,ownerColors[slot],0,.27,0,1.3,.06,1.3);const dial=mesh(g,ring,'#ffd891',0,.324,0,1.39,1.39,1.39);dial.rotation.x=Math.PI/2;style.console(g,ownerColors[slot]);style.answerKey(g,ownerColors[slot],true);stations.set(slot,g)}
 const fitting=createHallAvatarFitting(T),hallCamera=createHallCamera(T,{desktop:camera,host,kind:'timing',stations,screenBounds:[[-3.6,.4,-5.28],[3.6,.4,-5.28],[-3.6,7.1,-5.28],[3.6,7.1,-5.28]]});
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let state=null,key='',paintKey='',busy=false,pending=null,epoch=0,requestNo=0,questionKey=null,wasConnected=false,answeredBaseline=false,renderCanvas=null;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
 const sec=ms=>(ms/1000).toFixed(2).replace('.',',')+' sn';
 function paint(r,connected=true){const next=[r.id,r.question,r.phase,r.targetMs,r.answered,connected].join(':');if(next===paintKey)return;paintKey=next;ctx.clearRect(0,0,640,320);ctx.textAlign='center';ctx.fillStyle='#d7bbef';ctx.font='600 28px system-ui';ctx.fillText('TUR  '+r.question+'  /  '+r.questionCount,320,55);ctx.fillStyle='#f3dfb2';ctx.font='900 94px system-ui';ctx.fillText(!connected?'BEKLE':r.phase==='preview'&&Number.isFinite(r.targetMs)?sec(r.targetMs):r.phase==='active'?(r.answered?'✓':'BAŞLA'):r.phase==='results'?'FİNAL':r.phase==='review'?'TUR BİTTİ':'TUR '+r.question,320,175);ctx.font='24px system-ui';ctx.fillStyle='#d6c1e6';ctx.fillText(!connected?'Bağlantı bekleniyor':r.phase==='active'?(r.answered?'Kaydedildi':'Zamanı hisset'):r.phase==='preview'?'Süreyi aklında tut':'KEKIP ARENA',320,235);tex.needsUpdate=true}
 function restore(){impactFx.reset();fitting.clear();for(const [slot,{pawn,parent,pos,rot}] of borrowed){getActor?.(slot)?.restoreReach();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot)}borrowed.clear();questionKey=null;wasConnected=false;answeredBaseline=false;epoch++;requestNo++;}
 function submit(){
  const r=state?.timing;if(!timingCanPress(state,busy))return;
  busy=true;const ticket=++requestNo;pending=ticket;
  const b=host.querySelector('.timing-press');if(b){b.disabled=true;b.textContent='Gönderiliyor';}
  press(r.id,r.question,result=>{
   if(pending!==ticket||!state?.connected||state.timing?.id!==r.id||state.timing.question!==r.question||state.timing.phase!=='active')return;
   if(result?.ok){if(b){b.disabled=true;b.textContent='Kaydedildi';}}else{busy=false;pending=null;if(b&&!state.timing.answered){b.disabled=false;b.textContent='BAS';}}
  });
 }
 function keyboard(e){if(!state?.timing||e.code!=='Space'||e.target?.closest?.('summary')||e.repeat||['INPUT','TEXTAREA','SELECT','BUTTON'].includes(document.activeElement?.tagName))return;e.preventDefault();submit()}
 function worldPress(e){if(e.isPrimary===false||e.button!==0)return;submit();}
 window.addEventListener('keydown',keyboard);
 function review(a,i){const row=el('div',null,'timing-attempt');const layout=timingReviewLayout(a),delta=layout?.delta??null,head=el('div',null,'timing-attempt-head');head.append(el('b','Tur '+i),el('strong',delta===null?(Number.isFinite(a.errorMs)?a.errorMs.toLocaleString('tr-TR'):'10.000')+' ms ceza':(delta>0?'+':'')+delta+' ms'));row.append(head,el('span','Hedef '+sec(a.targetMs)),el('span',delta===null?'Süre doldu':'Sen '+sec(a.elapsedMs)),el('small',delta===null?'Cevap verilmedi':delta===0?'Tam isabet':delta<0?'Erken bastın':'Geç bastın','timing-verdict'));
  if(layout){const compare=el('div',null,'timing-compare');compare.style.cssText='display:grid;gap:5px;margin-top:7px';
   for(const [name,value,color] of [['Hedef',layout.target,'#f1d195'],['Sen',layout.actual,'#bfa5f1']]){
    if(value===null)continue;const track=el('div',null);track.style.cssText='display:flex;align-items:center;gap:7px';const label=el('small',name);label.style.minWidth='35px';const rail=el('div',null);rail.style.cssText='flex:1;height:5px;background:#ffffff18;border-radius:5px;overflow:hidden';const fill=el('div',null);fill.style.cssText='height:100%;border-radius:5px;background:'+color+';width:'+value+'%';rail.append(fill);track.append(label,rail);compare.append(track);
   }row.append(compare);
  }return row}
 function update(s){state=s;const r=s?.timing;host.hidden=!r;if(!r){restore();host.replaceChildren();key='';paintKey='';busy=false;pending=null;return}
 const q=r.id+':'+r.question;if(q!==questionKey||!s.connected||(!wasConnected&&s.connected)){epoch++;requestNo++;answeredBaseline=!!r.answered;}questionKey=q;wasConnected=!!s.connected;
 const k=[r.id,r.question,r.phase,r.answered,s.connected,Number.isFinite(r.targetMs)].join(':');if(k===key)return;key=k;busy=false;pending=null;host.dataset.phase=r.phase;host.replaceChildren();
 const header=el('div',null,'length-heading');header.append(el('small','KEKIP ARENA / ZAMAN ALGISI'),el('h2','Tam Zamanında'));host.append(header);
 const progress=el('div',null,'length-progress');progress.setAttribute('aria-label','Tur '+r.question+'/'+r.questionCount);for(let i=1;i<=r.questionCount;i++)progress.append(el('span',String(i),r.phase==='results'||i<r.question?'done':i===r.question?'current':''));host.append(progress);
 const hint=el('p',!s.connected?'Bağlantı bekleniyor':r.phase==='prepare'?'Hazırlan':r.phase==='preview'?'Hedef süreyi aklında tut':r.phase==='active'?'Hedef anı hisset':r.phase==='review'?'Tur tamamlandı':'Üç tur tamamlandı','length-hint');hint.setAttribute('aria-live','polite');host.append(hint);paint(r,!!s.connected);
 if(s.connected&&r.phase==='preview'&&Number.isFinite(r.targetMs))hint.textContent+=' · '+sec(r.targetMs);
 if(r.phase==='active'){const b=el('button',r.answered?'Kaydedildi':'BAS','timing-press');b.type='button';b.disabled=r.answered||!s.connected;b.onclick=submit;host.append(b,el('small',r.answered?'Tur sonunu bekle':'SPACE veya dokun','timing-note'))}
 if(r.phase==='review'&&r.review)host.append(review(r.review,r.question));
 if(r.phase==='results'){host.append(el('small','TOPLAM MUTLAK SAPMA · DÜŞÜK OLAN KAZANIR','timing-caption'));const table=el('div',null,'length-ranking');for(const [i,p] of r.ranking.entries()){const rank=r.ranking.findIndex(q=>q.totalErrorMs===p.totalErrorMs)+1,row=el('div',null,'length-result-row'+(rank===1?' winner':'')+(p.slot===s.you?' own':''));const who=el('div',null,'length-who');who.append(el('b',rank+'.'),el('span',p.slot===s.you?'Sen':seatName(state,p.slot)));row.append(who,el('strong',p.totalErrorMs+' ms'));if(r.previewRewards)row.append(el('span','+'+(p.answered>0?((r.prizes??[60,45,30,15])[i]||0):0)+' KA','length-reward'));table.append(row)}host.append(table);for(const [i,a] of (r.attempts??[]).entries())host.append(review(a,i+1));host.append(el('small','Ana haritaya dönüş hazırlanıyor…','length-return'))}
 }
 const impactFx=hallAction(T,scene,'timing');
 function render(renderer,t=performance.now()){impactFx.begin();if(!state?.timing)return false;const r=state.timing;
 for(const [i,arm] of pointers.entries()){
  const ms=i?r.review?.elapsedMs:r.review?.targetMs;
  arm.visible=r.phase==='review'&&Number.isFinite(ms);
  if(!arm.visible){arm.userData.review=null;continue}
  const key=r.id+':'+r.question;
  if(arm.userData.review!==key){arm.userData.review=key;arm.userData.start=t}
  const v=reduced?1:Math.min(1,(t-arm.userData.start)/(i?630:440));
  const ease=1-(1-v)**3*Math.cos(v*4);
  arm.rotation.z=-Math.PI*2*ms/10000*ease;
  arm.scale.setScalar(1+.052*Math.sin(v*Math.PI));
 }
 const activeCamera=hallCamera.frame(renderer,state.players);if(renderCanvas!==renderer.domElement){renderCanvas?.removeEventListener?.('pointerdown',worldPress);renderCanvas=renderer.domElement;renderCanvas?.addEventListener?.('pointerdown',worldPress);}for(const [slot,g] of stations){const pawn=getPawn?.(slot);if(pawn&&!borrowed.has(slot)){borrowed.set(slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});g.add(pawn)}if(pawn){pawn.position.set(0,.35,.12);impactFx.ground(slot,pawn,.315);pawn.rotation.set(0,Math.PI,0);fitting.fit(slot,pawn,getActor?.(slot));if(state.you===slot&&r.answered&&!answeredBaseline&&r.phase==='active'){
  if(g.userData.scored!==r.id+':'+r.question){
   g.userData.scored=r.id+':'+r.question;impactFx.launch(slot,g.userData.answerKey,screen.position);
  }
 }
 style.respond(g,getActor?.(slot),state.timing.id+":"+state.timing.question+":"+epoch,Number(!reduced&&state.connected&&state.you===slot&&state.timing.answered&&!answeredBaseline))}}(animateSet??=decorate(T,scene,'timing'))(0);impactFx.draw();renderer.render(scene,activeCamera);return true}
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'timing'))(0);return scene
 },dispose(){restore();impactFx.dispose();animateSet?.dispose?.();window.removeEventListener('keydown',keyboard);renderCanvas?.removeEventListener?.('pointerdown',worldPress);chamber.dispose();cube.dispose();cyl.dispose();ring.dispose();gem.dispose();screenGeo.dispose();screenMat.dispose();tex.dispose();style.dispose();mats.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren()}};
}
