import {decorate} from './kekipoly-stage.mjs?v=39';
import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=1';
import {createHallStyle} from './arena-world-hall-style.mjs?v=41';
import {createHallCamera} from './arena-world-hall-camera.mjs?v=2';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
// A shared 3D hall plus exact, unlit PNG choice surfaces for mouse/touch/keyboard.
export function createColorHall(T,{host,choose,getPawn,getActor}){
 let animateSet;const scene=new T.Scene();scene.background=new T.Color('#20152e');
 const camera=new T.PerspectiveCamera(40,1,.1,120);camera.position.set(0,14,25);camera.lookAt(0,2,-1);const light=new T.DirectionalLight(0xffdfc5,2);light.position.set(3,12,8);scene.add(light,new T.HemisphereLight(0xeedfff,0x493558,2));
 const cube=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,24),materials=new Map(),stations=new Map(),borrowed=new Map();
 const mat=c=>{if(!materials.has(c))materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.7}));return materials.get(c);};
 function mesh(parent,geo,c,x,y,z,w,h,d){const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const box=(p,c,x,y,z,w,h,d)=>mesh(p,cube,c,x,y,z,w,h,d);
 box(scene,'#38274e',0,-.3,0,19,.6,14);box(scene,'#57416b',0,.04,0,17,.08,12);
 box(scene,'#3c2855',0,3.6,-6.5,19,7.2,.6);box(scene,'#d8b786',0,3.75,-6.05,7.7,7.1,.3);box(scene,'#21182d',0,3.75,-5.85,7.35,6.75,.18);
 const screenGeo=new T.PlaneGeometry(6.3,6.3),screenMat=new T.MeshBasicMaterial({color:'#32263f',toneMapped:false});const screen=new T.Mesh(screenGeo,screenMat);screen.position.set(0,3.75,-5.72);scene.add(screen);
 const dividerMat=new T.MeshBasicMaterial({color:'#20172b',toneMapped:false});for(const d of [-1.05,1.05]){const vertical=new T.Mesh(cube,dividerMat);vertical.scale.set(.065,6.3,.025);vertical.position.set(d,3.75,-5.68);scene.add(vertical);const horizontal=new T.Mesh(cube,dividerMat);horizontal.scale.set(6.3,.065,.025);horizontal.position.set(0,3.75+d,-5.68);scene.add(horizontal);}
 for(const x of [-7.9,7.9]){box(scene,'#7e5c9a',x,3,-5.95,.55,6,.7);box(scene,'#ceb2eb',x,3,-5.55,.09,5.7,.08);}
 const style=createHallStyle(T,scene,{kind:'color'});
 for(let slot=0;slot<8;slot++){const g=new T.Group();g.position.set((slot%4-1.5)*4,0,slot<4?-.65:3.5);scene.add(g);mesh(g,cyl,'#2e2040',0,.13,0,1.35,.25,1.35);mesh(g,cyl,ownerColors[slot],0,.27,0,1.3,.06,1.3);style.console(g,ownerColors[slot]);style.answerKey(g,ownerColors[slot]);stations.set(slot,g);}
 const fitting=createHallAvatarFitting(T);
 const hallCamera=createHallCamera(T,{desktop:camera,host,kind:'color',stations,screenBounds:[[-3.85,.2,-5.72],[3.85,.2,-5.72],[-3.85,7.3,-5.72],[3.85,7.3,-5.72]]});
 let state=null,key='',busy=false,imageKey=null,texture=null,serial=0,received=0;
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
 function setImage(src){if(src===imageKey)return;imageKey=src;const ticket=++serial;texture?.dispose();texture=null;screenMat.map=null;screenMat.color.set('#32263f');screenMat.needsUpdate=true;if(!src)return;new T.TextureLoader().load(src,t=>{if(ticket!==serial){t.dispose();return;}texture=t;t.colorSpace=T.SRGBColorSpace;t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;screenMat.map=t;screenMat.color.set('#ffffff');screenMat.needsUpdate=true;});}
 function restore(){fitting.clear();for(const {pawn,parent,pos,rot} of borrowed.values()){parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot);}borrowed.clear();}
 function submit(i){const r=state?.color;if(!state?.connected||!r||r.phase!=='lit'||!r.colorImage||busy)return;busy=true;const token=r.id+':'+r.question;choose(r.id,r.question,i,()=>{if(state?.color?.id+':'+state?.color?.question===token)busy=false;});}
 function keyboard(e){if(!state?.color||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]')||!/^(Digit|Numpad)[1-9]$/.test(e.code))return;e.preventDefault();submit(Number(e.code.slice(-1))-1);}
 window.addEventListener('keydown',keyboard);
 function update(s){state=s;received=performance.now();const r=s?.color;host.hidden=!r;if(!r){restore();setImage(null);host.replaceChildren();key='';busy=false;return;}
 // Only the local question changes the choice grid. Other players' progress never replaces it.
 const k=r.id+':'+r.question+':'+r.phase+':'+s.connected+':'+!!r.colorImage;
 if(k!==key){key=k;busy=false;setImage(r.colorImage??null);host.dataset.phase=r.phase;host.replaceChildren();
 const title=el('h2','RENK FARKI · '+r.completed+'/'+r.questionCount);const hint=el('p',r.phase==='prepare'?'Sorular hazırlanıyor…':r.phase==='results'?'SONUÇLAR':r.phase==='waiting'?'10 soru tamamlandı · Diğer oyuncular bekleniyor':'Soru '+r.question+' / '+r.questionCount+' · Farklı kareyi seç');hint.setAttribute('aria-live','polite');host.append(title,hint);
 if(r.phase==='lit'){const timer=el('strong','4.0 sn','color-timer');timer.id='color-timer';host.append(timer);}
 const progress=el('div',null,'color-progress');for(let i=0;i<r.questionCount;i++){const dot=el('i',null,i<r.completed?'done':i===r.completed?'current':'');progress.append(dot);}host.append(progress);
 if(r.colorImage){const grid=el('div',null,'color-grid');for(let i=0;i<9;i++){const b=el('button',null,'color-cell');b.type='button';b.dataset.index=String(i);b.setAttribute('aria-label','Kare '+(i+1));b.style.backgroundImage='url('+r.colorImage+')';b.style.backgroundPosition=(i%3*50)+'% '+(Math.floor(i/3)*50)+'%';b.disabled=!s.connected||r.phase!=='lit';b.onclick=()=>submit(i);grid.append(b);}host.append(grid);}
 const status=el('div',null,'color-status');host.append(status);
 if(r.phase==='results'){const table=el('div',null,'color-ranking');for(const [i,p] of r.ranking.entries()){const rank=r.ranking.findIndex(q=>q.correct===p.correct&&q.totalMs===p.totalMs)+1,row=el('div',null,'color-result-row');row.append(el('b',rank+'. Oy. '+(p.slot+1)),el('strong',p.correct+'/10'),el('span',(p.totalMs/1000).toFixed(2)+' sn'));if(r.previewRewards)row.append(el('span','+'+(p.correct>0?((r.prizes??[60,45,30,15])[i]||0):0)+' KA'));table.append(row);}host.append(table);const own=el('div',null,'color-review');r.answers.forEach((a,i)=>own.append(el('span',(i+1)+' · '+(a.status==='hit'?'✓':'×'),a.status==='hit'?'hit':'miss')));host.append(own);}
 }
 const status=host.querySelector('.color-status');if(status){status.replaceChildren();for(const p of r.players)status.append(el('span','Oy. '+(p.slot+1)+' · '+p.completed+'/10'));}
 }
 function render(renderer){if(!state?.color)return false;const activeCamera=hallCamera.frame(renderer);const r=state.color,timer=host.querySelector('#color-timer');if(timer&&r.endsAt!==null){const remaining=Math.max(0,r.endsAt-r.serverTime-(performance.now()-received));timer.textContent=(remaining/1000).toFixed(1)+' sn';}for(const p of state.color.players){const pawn=getPawn?.(p.slot),g=stations.get(p.slot);if(pawn&&!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});g.add(pawn);}if(pawn){pawn.position.set(0,.35,.12);pawn.rotation.set(0,Math.PI,0);fitting.fit(p.slot,pawn,getActor?.(p.slot));style.respond(g,getActor?.(p.slot),r.id,p.completed);}}
 host.dataset.avatarHeights=JSON.stringify(fitting.heights());host.dataset.avatarCount=String(state.color.players.filter(p=>getActor?.(p.slot)).length);(animateSet??=decorate(T,scene,'color'))(performance.now());renderer.render(scene,activeCamera);return true;}
 return {update,render,preview(){
  (animateSet??=decorate(T,scene,'color'))(performance.now());return scene
 },dispose(){restore();setImage(null);window.removeEventListener('keydown',keyboard);cube.dispose();cyl.dispose();screenGeo.dispose();screenMat.dispose();dividerMat.dispose();style.dispose();materials.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren();}};
}
