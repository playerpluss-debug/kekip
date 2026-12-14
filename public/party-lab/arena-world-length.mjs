import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=1';
import {createHallStyle} from './arena-world-hall-style.mjs?v=1';
import {createHallCamera} from './arena-world-hall-camera.mjs?v=2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
export function createLengthHall(T,{host,choose,getPawn,getActor}){
 const scene=new T.Scene();scene.background=new T.Color('#20152e');
 const camera=new T.PerspectiveCamera(40,1,.1,120);camera.position.set(0,14,25);camera.lookAt(0,2,-1);
 const light=new T.DirectionalLight(0xffdfc5,2);light.position.set(3,12,8);scene.add(light,new T.HemisphereLight(0xeedfff,0x493558,2));
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24),materials=new Map(),stations=new Map(),borrowed=new Map();
 const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.7}));return materials.get(c);};
 function mesh(parent,geo,c,x,y,z,w,h,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
 box(scene,'#38274e',0,-.3,0,19,.6,14);box(scene,'#57416b',0,.04,0,17,.08,12);
 box(scene,'#3c2855',0,3.6,-6.5,19,7.2,.6);box(scene,'#d8b786',0,3.75,-6.05,11.2,6.6,.3);box(scene,'#21182d',0,3.75,-5.85,10.8,6.2,.18);
 const screenGeo=new T.PlaneGeometry(10,5.6),screenMat=new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false});const screen=new T.Mesh(screenGeo,screenMat);screen.position.set(0,3.75,-5.72);scene.add(screen);
 const canvas=document.createElement('canvas');canvas.width=600;canvas.height=336;const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;screenMat.map=tex;
 let serial=0,lastScreen='';
 function paint(text,image,phase){const k=text+':'+image;if(k===lastScreen)return;lastScreen=k;const ticket=++serial;ctx.fillStyle='#241a34';ctx.fillRect(0,0,600,336);ctx.fillStyle='#e9d4ff';ctx.textAlign='center';ctx.font='bold 28px system-ui';ctx.fillText(text,300,42);tex.needsUpdate=true;
 if(image){const im=new Image();im.onload=()=>{if(ticket!==serial)return;ctx.imageSmoothingEnabled=false;if(phase==='preview'){ctx.drawImage(im,0,0,300,42,0,142,600,84);}else{for(let i=0;i<4;i++)ctx.drawImage(im,0,42*i,300,42,0,66+i*63,600,84);}tex.needsUpdate=true;};im.src=image;}}
 const style=createHallStyle(T,scene,{kind:'color'});
 for(let slot=0;slot<8;slot++){const g=new T.Group();g.position.set((slot%4-1.5)*4,0,slot<4?-.65:3.5);scene.add(g);mesh(g,cyl,'#2e2040',0,.13,0,1.35,.25,1.35);mesh(g,cyl,ownerColors[slot],0,.27,0,1.3,.06,1.3);style.console(g,ownerColors[slot]);stations.set(slot,g);}
 const fitting=createHallAvatarFitting(T),hallCamera=createHallCamera(T,{desktop:camera,host,kind:'color',stations,screenBounds:[[-5.6,.4,-5.72],[5.6,.4,-5.72],[-5.6,7.1,-5.72],[5.6,7.1,-5.72]]});
 let state=null,key='',busy=false,received=0;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function restore(){fitting.clear();for(const {pawn,parent,pos,rot} of borrowed.values()){parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);}borrowed.clear();}
 function submit(i){const r=state?.length;if(!state?.connected||!r||r.phase!=='lit'||r.choice!==null||!r.lengthImage||busy)return;busy=true;choose(r.id,i,()=>{busy=false;});}
 function keyboard(e){if(!state?.length||e.repeat||!/^Digit[1-4]$/.test(e.code))return;e.preventDefault();submit(Number(e.code.slice(-1))-1);}
 window.addEventListener('keydown',keyboard);
 function bar(src,index,count){const b=el('div',null,'length-bar');b.style.backgroundImage='url('+src+')';b.style.backgroundSize='100% '+(count*100)+'%';b.style.backgroundPosition='0 '+(count===1?0:index/(count-1)*100)+'%';return b;}
 function update(s){state=s;received=performance.now();const r=s?.length;host.hidden=!r;if(!r){restore();host.replaceChildren();key='';busy=false;paint('HEDEF BOYU',null,'prepare');return;}
 const k=[r.id,r.phase,r.choice,s.connected,!!r.targetImage,!!r.lengthImage].join(':');
 if(k!==key){key=k;busy=false;host.dataset.phase=r.phase;host.replaceChildren();
 const hint=r.phase==='prepare'?'Hazırlan':r.phase==='preview'?'Hedefin boyunu aklında tut':r.phase==='lit'?r.choice!==null?'Seçimin kaydedildi':'Hedefle aynı boydaki çubuğu seç':'SONUÇLAR';host.append(el('h2','HEDEF BOYU · '+(r.phase==='results'?'3/3 BİTTİ':'TUR '+r.question+'/'+r.questionCount)),el('p',hint));host.lastChild.setAttribute('aria-live','polite');paint(r.phase==='preview'?'HEDEF':r.phase==='lit'?'SEÇENEKLER':r.phase==='results'?'SONUÇLAR':'HEDEF BOYU',r.phase==='preview'?r.targetImage:r.phase==='lit'?r.lengthImage:null,r.phase);
 if(r.endsAt!==null)host.append(el('strong','', 'length-timer'));
 if(r.targetImage){const target=el('div',null,'length-target');target.append(el('small','Hedef'),bar(r.targetImage,0,1));host.append(target);}
 if(r.lengthImage){const grid=el('div',null,'length-options');for(let i=0;i<4;i++){const b=el('button',null,'length-option');b.type='button';b.dataset.index=String(i);b.setAttribute('aria-label','Seçenek '+(i+1));b.append(el('span',String(i+1),'length-number'),bar(r.lengthImage,i,4));b.disabled=!s.connected||r.phase!=='lit'||r.choice!==null;if(r.phase==='results'&&i===r.correct)b.classList.add('correct');else if(r.phase==='results'&&r.choice===i)b.classList.add('wrong');else if(r.choice===i)b.classList.add('chosen');b.onclick=()=>submit(i);grid.append(b);}host.append(grid);}
 host.append(el('div',null,'color-status'));
 if(r.phase==='results'){const table=el('div',null,'color-ranking');r.ranking.forEach((p,i)=>{const row=el('div',null,'color-result-row');row.append(el('b',(r.ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1)+'. Oy. '+(p.slot+1)),el('strong',p.correct+'/'+r.questionCount+' doğru'),el('span',(p.totalMs/1000).toFixed(2)+' sn'));if(r.previewRewards)row.append(el('span','+'+(p.correct>0?([60,45,30,15][i]||0):0)+' KA'));table.append(row);});host.append(table);}
 }
 const status=host.querySelector('.color-status');if(status){status.replaceChildren();for(const p of r.players)status.append(el('span','Oy. '+(p.slot+1)+' · '+(p.answered?'✓':'…')));}
 }
 function render(renderer){if(!state?.length)return false;const activeCamera=hallCamera.frame(renderer),r=state.length,timer=host.querySelector('.length-timer');if(timer&&r.endsAt!==null)timer.textContent=(Math.max(0,r.endsAt-r.serverTime-(performance.now()-received))/1000).toFixed(1)+' sn';
 for(const p of r.players){const pawn=getPawn?.(p.slot),g=stations.get(p.slot);if(pawn&&!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});g.add(pawn);}if(pawn){pawn.position.set(0,.35,.12);pawn.rotation.set(0,Math.PI,0);fitting.fit(p.slot,pawn,getActor?.(p.slot));}}
 host.dataset.avatarCount=String(r.players.filter(p=>getActor?.(p.slot)).length);renderer.render(scene,activeCamera);return true;}
 return {update,render,dispose(){restore();serial++;window.removeEventListener('keydown',keyboard);cube.dispose();cyl.dispose();screenGeo.dispose();screenMat.dispose();tex.dispose();style.dispose();materials.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren();}};
}
