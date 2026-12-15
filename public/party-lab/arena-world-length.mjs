import {decorate,sharpCanvas,sharpTexture} from './kekipoly-stage.mjs?v=39';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=1';
import {createHallStyle} from './arena-world-hall-style.mjs?v=41';
import {createHallCamera} from './arena-world-hall-camera.mjs?v=2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
export function lengthRemaining(r,received,now){if(!r||![r.endsAt,r.serverTime,received,now].every(Number.isFinite))return 0;return Math.max(0,r.endsAt-r.serverTime-Math.max(0,now-received))}
export function lengthFeedback(phase,answered,connected){return !connected?'Bağlantı bekleniyor':phase==='prepare'?'Yeni tura hazırlan':phase==='preview'?'Hedefin boyunu aklında tut':phase==='lit'?answered?'Seçimin kaydedildi':'Aynı boydaki çubuğu seç':'Üç tur tamamlandı'}
export function createLengthHall(T,{host,choose,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#20152e');
 const camera=new T.PerspectiveCamera(40,1,.1,120);camera.position.set(0,14,25);camera.lookAt(0,2,-1);
 const light=new T.DirectionalLight(0xffdfc5,2);light.position.set(3,12,8);scene.add(light,new T.HemisphereLight(0xeedfff,0x493558,2));
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24),materials=new Map(),stations=new Map(),borrowed=new Map();
 const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.7}));return materials.get(c);};
 function mesh(parent,geo,c,x,y,z,w,h,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
 box(scene,'#38274e',0,-.3,0,19,.6,14);box(scene,'#57416b',0,.04,0,17,.08,12);
 // Royal stage trim stays outside the stimulus display and sightlines.
 for(const x of [-8.3,8.3]){box(scene,'#a58bbd',x,.10,0,.055,.025,11.8);box(scene,'#39284f',x,.30,-4.9,.8,.5,.8);}
 for(const z of [-5.65,5.65])box(scene,'#a58bbd',0,.10,z,16.6,.025,.055);
 for(const x of [-6.1,6.1]){box(scene,'#b99ac9',x,3.7,-6.0,.09,5.5,.12);box(scene,'#513b68',x,6.55,-6.0,.45,.18,.26);}
 box(scene,'#b89a75',0,7.22,-6.0,11.2,.10,.18);
 box(scene,'#3c2855',0,3.6,-6.5,19,7.2,.6);box(scene,'#d8b786',0,3.75,-6.05,11.2,6.6,.3);box(scene,'#21182d',0,3.75,-5.85,10.8,6.2,.18);
 const screenGeo=new T.PlaneGeometry(10,5.6),screenMat=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});const screen=new T.Mesh(screenGeo,screenMat);screen.position.set(0,3.75,-5.72);scene.add(screen);
 const canvas=document.createElement('canvas');const ctx=sharpCanvas(canvas,600,336),tex=sharpTexture(T,canvas);tex.colorSpace=T.SRGBColorSpace;screenMat.map=tex;
 let serial=0,lastScreen='';
 function paint(text,image,phase,r){
 const k=[r?.id,text,image,phase].join(':');if(k===lastScreen)return;lastScreen=k;const ticket=++serial;
 const bg=ctx.createLinearGradient(0,0,0,336);bg.addColorStop(0,'#322344');bg.addColorStop(1,'#20172d');ctx.fillStyle=bg;ctx.fillRect(0,0,600,336);
 ctx.fillStyle='#b293cc';ctx.font='600 13px system-ui';ctx.textAlign='left';ctx.fillText('KEKIP ARENA',24,22);
 ctx.textAlign='right';ctx.fillText(r?'TUR '+r.question+'/'+r.questionCount:'',576,22);
 ctx.strokeStyle='#6b527d';ctx.beginPath();ctx.moveTo(24,32);ctx.lineTo(576,32);ctx.stroke();
 ctx.fillStyle='#f4e8ff';ctx.textAlign='center';ctx.font='bold 25px system-ui';ctx.fillText(text,300,61);
 if(phase==='prepare'){ctx.font='16px system-ui';ctx.fillStyle='#c9b7d9';ctx.fillText('Hedef birazdan gösterilecek',300,180);}
 if(phase==='results'&&r?.ranking){const rows=r.ranking.slice(0,3);for(let i=0;i<rows.length;i++){const p=rows[i],y=113+i*61;ctx.fillStyle=i===0?'#5d465d':'#413151';ctx.fillRect(65,y-30,470,48);ctx.fillStyle=i===0?'#ffdf9f':'#eadcf9';ctx.textAlign='left';ctx.font='bold 18px system-ui';ctx.fillText((r.ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1)+'.  Oyuncu '+(p.slot+1),82,y);ctx.textAlign='right';ctx.fillText(p.correct+'/3   ·   '+(p.totalMs/1000).toFixed(2)+' sn',518,y);}}
 tex.needsUpdate=true;
 if(image){const im=new Image();im.onload=()=>{if(ticket!==serial)return;ctx.imageSmoothingEnabled=false;
 // Both phases use exactly 1.5x scale. Four rows never overlap.
 if(phase==='preview'){ctx.drawImage(im,0,0,300,42,75,136,450,63);}
 else if(phase==='lit'){for(let i=0;i<4;i++){const y=72+i*64;ctx.drawImage(im,0,42*i,300,42,75,y,450,63);ctx.fillStyle='#c6afd9';ctx.textAlign='center';ctx.font='bold 18px system-ui';ctx.fillText(String(i+1),46,y+37);}}
 tex.needsUpdate=true;};im.src=image;}
 }
 const style=createHallStyle(T,scene,{kind:'color'});
 for(let slot=0;slot<8;slot++){const g=new T.Group();g.position.set((slot%4-1.5)*4,0,slot<4?-.65:3.5);scene.add(g);mesh(g,cyl,'#2e2040',0,.13,0,1.35,.25,1.35);mesh(g,cyl,ownerColors[slot],0,.27,0,1.3,.06,1.3);style.console(g,ownerColors[slot]);style.answerKey(g,ownerColors[slot]);g.userData.answerKey.material=g.userData.answerKey.material.clone();stations.set(slot,g);}
 const fitting=createHallAvatarFitting(T),hallCamera=createHallCamera(T,{desktop:camera,host,kind:'color',stations,screenBounds:[[-5.6,.4,-5.72],[5.6,.4,-5.72],[-5.6,7.1,-5.72],[5.6,7.1,-5.72]]});
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let state=null,key='',busy=false,received=0,epoch=0,roundId=null,wasConnected=false,requestNo=0,phaseDuration=2000;
 const answerBaseline=new Map();
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function restore(){fitting.clear();for(const [slot,{pawn,parent,pos,rot}] of borrowed){getActor?.(slot)?.restoreReach();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);}borrowed.clear();roundId=null;wasConnected=false;epoch++;requestNo++;answerBaseline.clear();}
 function submit(i){
  const r=state?.length;if(!state?.connected||!r||r.phase!=='lit'||r.choice!==null||!r.lengthImage||busy||!Number.isInteger(i)||i<0||i>3||lengthRemaining(r,received,performance.now())<=0)return;
  busy=true;const token=r.id,ticket=++requestNo,grid=host.querySelector('.length-options');
  grid?.setAttribute('aria-busy','true');for(const b of grid?.querySelectorAll('button')??[])b.disabled=true;
  choose(token,i,result=>{
   if(ticket!==requestNo||state?.length?.id!==token||state.length.phase!=='lit'||state.length.choice!==null)return;
   if(result?.ok)return; // Wait for authoritative choice or round transition.
   busy=false;grid?.setAttribute('aria-busy','false');
   if(state.connected)for(const b of grid?.querySelectorAll('button')??[])b.disabled=false;
  });
 }
 function keyboard(e){if(!state?.length||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]')||!/^(Digit|Numpad)[1-4]$/.test(e.code))return;e.preventDefault();submit(Number(e.code.slice(-1))-1);}
 window.addEventListener('keydown',keyboard);
 function bar(src,index,count){const b=el('div',null,'length-bar');b.style.backgroundImage='url('+src+')';b.style.backgroundSize='100% '+(count*100)+'%';b.style.backgroundPosition='0 '+(count===1?0:index/(count-1)*100)+'%';return b;}
 function update(s){state=s;received=performance.now();const r=s?.length;host.hidden=!r;if(!r){restore();host.replaceChildren();key='';busy=false;paint('HEDEF BOYU',null,'prepare');return;}
 const reset=r.id!==roundId||(!wasConnected&&s.connected)||!s.connected;
 if(reset){epoch++;requestNo++;busy=false;answerBaseline.clear();for(const p of r.players)answerBaseline.set(p.slot,!!p.answered);}
 roundId=r.id;wasConnected=!!s.connected;
 const k=[r.id,r.phase,r.choice,s.connected,!!r.targetImage,!!r.lengthImage].join(':');
 if(k!==key){key=k;busy=false;requestNo++;phaseDuration=r.phase==='lit'?5000:r.phase==='preview'?2000:Math.max(1,lengthRemaining(r,received,received));host.dataset.phase=r.phase;host.replaceChildren();
 const heading=el('div',null,'length-heading');heading.append(el('small','KEKIP ARENA / HAFIZA'),el('h2','Hedef Boyu'));host.append(heading);
 const progress=el('div',null,'length-progress');progress.setAttribute('aria-label','Tur '+r.question+' / '+r.questionCount);
 for(let i=1;i<=r.questionCount;i++){const step=el('span',String(i),r.phase==='results'||i<r.question?'done':i===r.question?'current':'');progress.append(step);}host.append(progress);
 const hint=lengthFeedback(r.phase,r.choice!==null,s.connected);
 const stage=el('p',hint,'length-hint');stage.setAttribute('aria-live','polite');host.append(stage);
 paint(!s.connected?'BAĞLANTI BEKLENİYOR':r.phase==='preview'?'HEDEFİ HATIRLA':r.phase==='lit'?'AYNI BOYU SEÇ':r.phase==='results'?'FİNAL SIRALAMASI':'TUR '+r.question,s.connected?(r.phase==='preview'?r.targetImage:r.phase==='lit'?r.lengthImage:null):null,r.phase,r);
 if(r.endsAt!==null){const clock=el('div',null,'length-clock');const rail=el('div',null,'length-clock-rail');rail.append(el('i'));clock.append(rail,el('strong','','length-timer'));host.append(clock);}
 if(s.connected&&r.phase==='preview'&&r.targetImage){const target=el('div',null,'length-target');target.append(bar(r.targetImage,0,1),el('span','HEDEF','length-number'));host.append(target);}
 if(r.phase==='prepare')host.append(el('div','Hedef birazdan görünecek','length-ready'));
 if(s.connected&&r.phase==='lit'&&r.lengthImage){const grid=el('div',null,'length-options');for(let i=0;i<4;i++){const b=el('button',null,'length-option');b.type='button';b.dataset.index=String(i);b.setAttribute('aria-label','Seçenek '+(i+1));b.setAttribute('aria-pressed',String(r.choice===i));b.append(el('span',String(i+1),'length-number'),bar(r.lengthImage,i,4));b.disabled=!s.connected||r.phase!=='lit'||r.choice!==null;if(r.choice===i)b.classList.add('chosen');b.onclick=()=>submit(i);grid.append(b);}host.append(grid);}
 if(r.phase==='lit'&&r.choice!==null)host.append(el('p','Diğer oyuncular bekleniyor…','length-wait'));
 if(r.phase!=='results')host.append(el('div',null,'length-status'));
 if(r.phase==='results'){
  const table=el('div',null,'length-ranking');r.ranking.forEach((p,i)=>{const rank=r.ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1;const row=el('div',null,'length-result-row'+(rank===1?' winner':'')+(p.slot===s.you?' own':''));const who=el('div',null,'length-who');who.append(el('b',rank+'.'),el('span',p.slot===s.you?'Sen':'Oyuncu '+(p.slot+1)));row.append(who,el('strong',p.correct+'/'+r.questionCount),el('span',(p.totalMs/1000).toFixed(2)+' sn'));if(r.previewRewards)row.append(el('span','+'+(p.correct>0?((r.prizes??[60,45,30,15])[i]||0):0)+' KA','length-reward'));table.append(row);});host.append(table);
  if(r.answers?.length){host.append(el('small','TUR PERFORMANSIN','length-review-title'));const review=el('div',null,'length-review');r.answers.forEach((a,i)=>{const chip=el('div',null,a.status==='hit'?'hit':'miss');const label={hit:'Doğru',wrong:'Yanlış',miss:'Süre doldu',early:'Erken'}[a.status]||'—';chip.append(el('small','Tur '+(i+1)),el('b',label),el('span',(a.ms/1000).toFixed(2)+' sn'));review.append(chip);});host.append(review);}
  host.append(el('small','Ana haritaya dönüş hazırlanıyor…','length-return'));
 }
 }
 const status=host.querySelector('.length-status');if(status){const count=r.players.filter(p=>p.answered).length;status.textContent=r.phase==='lit'?count+' / '+r.players.length+' oyuncu cevapladı':r.players.length+' oyuncu hazır';}
 }
 function render(renderer){if(!state?.length)return false;const activeCamera=hallCamera.frame(renderer),r=state.length,timer=host.querySelector('.length-timer');if(timer&&r.endsAt!==null){const left=lengthRemaining(r,received,performance.now()),duration=phaseDuration;timer.textContent=(left/1000).toFixed(1)+' sn';const fill=host.querySelector('.length-clock-rail i');if(fill)fill.style.transform='scaleX('+Math.min(1,left/duration)+')';if(left<=0&&['preview','lit'].includes(r.phase)){const target=host.querySelector('.length-target'),grid=host.querySelector('.length-options');if(target)target.style.visibility='hidden';if(grid){grid.style.visibility='hidden';for(const b of grid.querySelectorAll('button'))b.disabled=true;}paint('SÜRE DOLDU',null,'expired',r);}}

 for(const p of r.players){const pawn=getPawn?.(p.slot),g=stations.get(p.slot);if(pawn&&!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});g.add(pawn);}if(pawn){pawn.position.set(0,.35,.12);pawn.rotation.set(0,Math.PI,0);fitting.fit(p.slot,pawn,getActor?.(p.slot));const cap=g.userData.answerKey;cap.material.emissiveIntensity=p.answered?.65:.23;style.respond(g,getActor?.(p.slot),r.id+':'+epoch,Number(state.connected&&!reduced&&p.answered&&!answerBaseline.get(p.slot)));}}
 host.dataset.avatarCount=String(r.players.filter(p=>getActor?.(p.slot)).length);(animateSet??=decorate(T,scene,'length'))(performance.now());renderer.render(scene,activeCamera);return true;}
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'length'))(performance.now());return scene
 },dispose(){restore();serial++;window.removeEventListener('keydown',keyboard);cube.dispose();cyl.dispose();screenGeo.dispose();screenMat.dispose();tex.dispose();for(const g of stations.values())g.userData.answerKey.material.dispose();style.dispose();materials.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren();}};
}
