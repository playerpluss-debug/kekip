import {createHallAvatarFitting} from './arena-world-hall-avatar.mjs?v=1';
import {ownerColors} from './arena-world-property-view.mjs?v=2';
export function createLuckHall(T,{host,move,choose,getPawn,getActor}){
 const scene=new T.Scene();scene.background=new T.Color('#21162f');
 const camera=new T.PerspectiveCamera(42,1,.1,100);const portrait=new T.OrthographicCamera(-10,10,10,-10,.1,100);
 scene.add(new T.HemisphereLight(0xf1ddff,0x4b385e,2.4));const light=new T.DirectionalLight(0xffe1b9,2.5);light.position.set(-5,13,8);scene.add(light);
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32),mats=new Map(),buttons=[],borrowed=new Map(),fitting=createHallAvatarFitting(T);
 const mat=(c,e=0)=>{const k=c+':'+e;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.58,metalness:.12,emissive:c,emissiveIntensity:e}));return mats.get(k)};
 const mesh=(g,geo,c,x,y,z,w,h,d,e=0)=>{const m=new T.Mesh(geo,mat(c,e));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m};
 const B=(c,x,y,z,w,h,d,e=0)=>mesh(scene,box,c,x,y,z,w,h,d,e);
 B('#332443',0,-.3,0,18,.6,15);B('#55406b',0,.01,0,15.8,.06,10.6);B('#493456',0,.08,-2.6,15.3,.08,3.1);
 for(const x of [-7.8,7.8])B('#bca079',x,.13,0,.06,.05,10.6);
 for(const z of [-5.2,5.2])B('#bca079',0,.13,z,15.6,.05,.06);
 B('#3e2a53',0,3,-6.3,18,6,.6);for(const x of [-7.5,7.5]){B('#715583',x,3,-5.9,.7,6,.4);B('#c6a47b',x,5.85,-5.7,.95,.2,.5);}
 B('#c2a378',0,4.5,-5.88,10,.2,.4);B('#2b203a',0,3.6,-5.87,10,1.6,.25);
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=144;const ctx=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const signGeo=new T.PlaneGeometry(9.7,1.55),signMat=new T.MeshBasicMaterial({map:tex,toneMapped:false});const sign=new T.Mesh(signGeo,signMat);sign.position.set(0,3.6,-5.71);scene.add(sign);
 // The five caps have identical geometry and material before selection.
 for(let i=0;i<5;i++){const x=(i-2)*2.6,z=-2.6,g=new T.Group();g.position.set(x,.08,z);scene.add(g);
  mesh(g,cyl,'#30203e',0,.12,0,.77,.24,.77);mesh(g,cyl,'#79618d',0,.67,0,.52,.94,.52);mesh(g,cyl,'#b89b76',0,1.16,0,.65,.15,.65);
  const cap=mesh(g,cyl,'#d9c5ea',0,1.33,0,.48,.20,.48,.17);buttons.push({g,cap});}
 for(let i=0;i<8;i++){const x=(i%4-1.5)*2.9,z=i<4?5.8:7.1;mesh(scene,cyl,'#3d2b50',x,.10,z,.73,.19,.73);mesh(scene,cyl,ownerColors[i],x,.21,z,.68,.05,.68);}
 for(const x of [-8.1,8.1]){B('#473457',x,.38,2.5,1.1,.65,5.5);B('#7f6691',x,.75,2.5,1.15,.11,5.5);}
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 let state=null,key='',received=0,lastMove=-Infinity,lastInput='',busy=false,token='',joy={x:0,z:0},pressed=new Set(),signKey='',lastFrame=0;const size=new T.Vector2(),poses=new Map();
 const active=()=>!!(state?.connected&&state.luck?.phase==='choose'&&state.luck.activeSlot===state.you);
 function vector(){let x=(pressed.has('KeyD')||pressed.has('ArrowRight')?1:0)-(pressed.has('KeyA')||pressed.has('ArrowLeft')?1:0)+joy.x,z=(pressed.has('KeyS')||pressed.has('ArrowDown')?1:0)-(pressed.has('KeyW')||pressed.has('ArrowUp')?1:0)+joy.z;const l=Math.max(1,Math.hypot(x,z));return {x:x/l,z:z/l}}
 function nearest(){const r=state?.luck;if(!r)return null;return r.buttons.filter(b=>b.state==='available').map(b=>({...b,d:Math.hypot(r.position.x-b.x,r.position.z-b.z)})).filter(b=>b.d<=1.55).sort((a,b)=>a.d-b.d)[0]??null}
 function submit(){const r=state?.luck,b=nearest();if(!active()||!b||busy)return;busy=true;const sent=token;choose(r.id,r.turn,b.index,()=>{if(sent===token)busy=false})}
 function keydown(e){if(!active()||['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;if(e.code==='KeyE'){e.preventDefault();if(!e.repeat)submit();return}if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){pressed.add(e.code);e.preventDefault()}}
 function keyup(e){pressed.delete(e.code)}function clear(){pressed.clear();joy={x:0,z:0}}
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear);
 function restore(){fitting.clear();for(const [slot,{pawn,parent,pos,rot}] of borrowed){getActor?.(slot)?.restoreReach?.();parent?.add(pawn);pawn.position.copy(pos);pawn.rotation.copy(rot)}borrowed.clear();poses.clear();clear()}
 function paint(r){const title=r.phase==='results'?'KAZANAN: OYUNCU '+(r.ranking[0].slot+1):r.phase==='reveal'?r.last.kind==='safe'?'GÜVENLİ!':r.last.kind==='red'?'ELENDİ!':'SÜRE DOLDU':'SIRA OYUNCU '+(r.activeSlot+1)+'’DE';if(title===signKey)return;signKey=title;ctx.fillStyle='#2a1c38';ctx.fillRect(0,0,900,144);ctx.fillStyle='#d4b8ea';ctx.textAlign='center';ctx.font='600 26px system-ui';ctx.fillText('ŞANS BUTONLARI',450,40);ctx.fillStyle='#f5e5cb';ctx.font='bold 44px system-ui';ctx.fillText(title,450,105);tex.needsUpdate=true}
 function joystick(){const pad=el('div',null,'luck-stick'),knob=el('i');pad.append(knob);let pointer=null;function apply(e){const r=pad.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.35),z=(e.clientY-r.top-r.height/2)/(r.height*.35),l=Math.max(1,Math.hypot(x,z));joy={x:x/l,z:z/l};knob.style.transform='translate('+joy.x*24+'px,'+joy.z*24+'px)'}pad.onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;pad.setPointerCapture(pointer);apply(e)};pad.onpointermove=e=>{if(pointer===e.pointerId)apply(e)};const stop=e=>{if(pointer!==e.pointerId)return;pointer=null;joy={x:0,z:0};knob.style.transform='none'};pad.onpointerup=stop;pad.onpointercancel=stop;pad.onlostpointercapture=stop;return pad}
 function update(s){state=s;received=performance.now();const r=s?.luck;host.hidden=!r;if(!r){restore();host.replaceChildren();key='';token='';return}paint(r);
 const next=r.id+':'+r.turn;if(token!==next){token=next;clear();busy=false;lastInput='';lastMove=-Infinity}
 const k=[next,r.phase,s.connected,s.you].join(':');if(k===key)return;key=k;host.dataset.phase=r.phase;host.replaceChildren();
 const head=el('div',null,'length-heading');head.append(el('small','KEKIP ARENA / HAYATTA KAL'),el('h2','Şans Butonları'));host.append(head);
 const hint=r.phase==='results'?'Son oyuncu hayatta kaldı':r.phase==='reveal'?r.last.kind==='safe'?'Yeşil · güvenli':r.last.kind==='red'?'Kırmızı · elendi':'Süre doldu · elendi':active()?'Sıra sende · bir sütuna yaklaş':'Sıra oyuncu '+(r.activeSlot+1)+'’de';host.append(el('p',hint,'luck-hint'));
 if(r.phase==='choose'){host.append(el('strong','','luck-timer'));const count=el('div',null,'luck-count');for(const b of r.buttons)count.append(el('i',String(b.index+1),b.state));host.append(count)}
 if(active()){const controls=el('div',null,'luck-controls');controls.append(joystick());const action=el('button','BAS · E','luck-action');action.type='button';action.disabled=true;action.onclick=submit;controls.append(action);host.append(controls,el('small','WASD / joystick · E ile etkileşim','luck-note'))}
 const roster=el('div',null,'luck-roster');for(const p of r.players){const n=el('span',(p.slot===s.you?'Sen':'Oy. '+(p.slot+1))+' · '+(p.status==='eliminated'?'Elendi':p.status==='active'?'Sıra onda':'Bekliyor'),p.status);roster.append(n)}host.append(roster);
 if(r.phase==='results'){const list=el('div',null,'length-ranking');for(const [i,p] of r.ranking.entries()){const row=el('div',null,'length-result-row'+(i===0?' winner':''));row.append(el('b',p.rank+'. '+(p.slot===s.you?'Sen':'Oyuncu '+(p.slot+1))),el('span',p.status==='winner'?'Kazandı':p.status==='timeout'?'Süre doldu':'Elendi'));if(r.previewRewards)row.append(el('span','+'+([60,45,30,15][i]||0)+' KA','length-reward'));list.append(row)}host.append(list)}
 }
 function render(renderer,t=performance.now()){const r=state?.luck;if(!r)return false;const dt=Math.min(.1,Math.max(0,(t-lastFrame)/1000));lastFrame=t;
 if(active()){const v=vector(),signature=v.x.toFixed(2)+':'+v.z.toFixed(2);if(t-lastMove>=100&&(signature!==lastInput||v.x||v.z)){lastMove=t;lastInput=signature;move(r.id,r.turn,v.x,v.z,()=>{})}}
 const timer=host.querySelector('.luck-timer');if(timer)timer.textContent=Math.max(0,Math.ceil((r.endsAt-r.serverTime-(performance.now()-received))/1000))+' sn';
 const action=host.querySelector('.luck-action');if(action){const b=nearest();action.disabled=!b||busy;action.textContent=b?'BAS · E':'Sütuna yaklaş'}
 for(const b of r.buttons){const cap=buttons[b.index].cap;cap.material=b.state==='safe'?mat('#39d67a',.42):b.state==='red'?mat('#f44461',.52):mat('#d9c5ea',.17);cap.position.y=r.phase==='reveal'&&r.last?.button===b.index?1.25:1.33}
 const waiting=r.players.filter(p=>p.status!=='eliminated'&&p.slot!==r.activeSlot),spectators=r.players.filter(p=>p.status==='eliminated');
 for(const p of r.players){const pawn=getPawn?.(p.slot);if(!pawn)continue;if(!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,pos:pawn.position.clone(),rot:pawn.rotation.clone()});scene.add(pawn)}
  let x,z;if(p.slot===r.activeSlot&&r.phase!=='results'){x=r.position.x;z=r.position.z}else if(p.status==='eliminated'){const i=spectators.indexOf(p);x=i%2?8.0:-8.0;z=1+Math.floor(i/2)*1.25}else{const i=Math.max(0,waiting.indexOf(p));x=(i%4-1.5)*2.9;z=i<4?5.8:7.1}
  const old=poses.get(p.slot),moving=old&&Math.hypot(x-old.x,z-old.z)>.008,heading=moving?Math.atan2(x-old.x,z-old.z):old?.heading??Math.PI;poses.set(p.slot,{x,z,heading});pawn.position.set(x,.18,z);pawn.rotation.y=heading;const actor=getActor?.(p.slot);if(actor){fitting.fit(p.slot,pawn,actor);if(moving)actor.update({dt,mode:'walk',heading,speed:5})}}
 renderer.getSize(size);const aspect=size.x/Math.max(1,size.y);let cam=camera;if(aspect<.85){cam=portrait;const hw=10.7,hh=hw/aspect;cam.left=-hw;cam.right=hw;cam.top=hh;cam.bottom=-hh;cam.position.set(0,22,25);cam.lookAt(0,0,1.4)}else{cam.aspect=aspect;cam.position.set(0,17,Math.max(24,27/aspect));cam.lookAt(0,1,0)}cam.updateProjectionMatrix();renderer.render(scene,cam);return true}
 return {update,render,dispose(){restore();window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear);box.dispose();cyl.dispose();signGeo.dispose();signMat.dispose();tex.dispose();mats.forEach(m=>m.dispose());host.hidden=true;host.replaceChildren()}};
}
