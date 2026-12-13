// Separate lightweight 3D competition hall; no second WebGL context.
import {ownerColors} from './arena-world-property-view.mjs?v=2';
export function createReflexHall(T,{host,press,getPawn,getActor}){
 const scene=new T.Scene();scene.background=new T.Color('#211532');scene.fog=new T.Fog('#211532',25,70);
 const camera=new T.PerspectiveCamera(42,1,.1,100);camera.position.set(0,13,23);camera.lookAt(0,1,-1);
 scene.add(new T.HemisphereLight(0xf2dcff,0x51406c,2.2));const light=new T.DirectionalLight(0xffe1bb,2.4);light.position.set(-8,12,8);scene.add(light);
 const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,32),mats=new Map(),stations=new Map(),borrowed=new Map();
 const material=(c,e=0)=>{const k=c+':'+e;if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:c,roughness:.63,metalness:.12,emissive:c,emissiveIntensity:e}));return mats.get(k)};
 function mesh(parent,g,c,x,y,z,w,h,d,e=0){const m=new T.Mesh(g,material(c,e));m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;}
 const B=(p,c,x,y,z,w,h,d,e=0)=>mesh(p,cube,c,x,y,z,w,h,d,e);
 B(scene,'#3a2a54',0,-.28,0,19,.55,15);B(scene,'#62457e',0,.02,0,16,.09,11.5);
 for(let x=-8;x<=8;x+=2)for(let z=-5;z<=5;z+=2)B(scene,'#4a3463',x,.085,z,1.96,.04,1.96);
 B(scene,'#3f2c59',0,3.2,-7,19,6.4,.65);B(scene,'#a082c1',0,3.2,-6.58,10.6,4.7,.3);
 const screen=B(scene,'#b93c51',0,3.2,-6.37,10,4.1,.14,.8);
 for(const x of [-7.8,7.8]){B(scene,'#735092',x,3,-6.5,.7,6,1);B(scene,'#d9aaed',x,3,-5.95,.14,5.6,.09,.65);}
 for(const x of [-9,9]){B(scene,'#563b70',x,1.2,0,.45,2.4,14);for(let z=-5;z<=5;z+=2.5)B(scene,'#c7a0eb',x,1.4,z,.13,.17,1.5,.55);}
 for(let slot=0;slot<8;slot++){const group=new T.Group(),x=(slot%4-1.5)*4,z=slot<4?-.9:3.5;group.position.set(x,0,z);scene.add(group);
  mesh(group,cylinder,'#322143',0,.13,0,1.53,.25,1.53);mesh(group,cylinder,ownerColors[slot],0,.29,0,1.47,.07,1.47,.15);
  B(group,'#392a4f',0,.69,-.85,1.45,.85,.78);B(group,'#b28aca',0,1.12,-.85,1.58,.14,.9);
  mesh(group,cylinder,'#35203e',0,1.24,-.85,.38,.15,.38);const cap=mesh(group,cylinder,ownerColors[slot],0,1.4,-.85,.32,.18,.32,.35);
  stations.set(slot,{group,cap});}
 let state=null,enabled=false,busy=false,lastKey='',roundId=null;const presses=new Map(),previous=new Map(),target=new T.Vector3();
 const el=(tag,text,id)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(id)n.id=id;return n};
 function attempt(){if(!enabled||busy||!state?.connected||!state.reflex||['results','intermission'].includes(state.reflex.phase)||state.reflex.players.find(p=>p.slot===state.you)?.status!=='waiting')return;busy=true;press(state.reflex.id,state.reflex.attempt,()=>{busy=false;});}
 function key(e){if(e.code==='KeyE'&&!e.repeat&&enabled&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)){e.preventDefault();attempt();}}
 window.addEventListener('keydown',key);
 function restore(){for(const [slot,{pawn,parent,position,rotation}] of borrowed){getActor?.(slot)?.restoreReach();parent?.add(pawn);pawn.position.copy(position);pawn.rotation.copy(rotation);}borrowed.clear();presses.clear();previous.clear();roundId=null;}
 function update(s){state=s;enabled=!!s?.reflex;host.hidden=!enabled;if(!enabled){restore();lastKey='';return;}
  const r=s.reflex;const key=r.id+':'+r.revision+':'+s.connected+':'+s.you;if(key===lastKey)return;lastKey=key;
  if(roundId!==r.id+':'+r.attempt){roundId=r.id+':'+r.attempt;busy=false;presses.clear();previous.clear();for(const p of r.players)previous.set(p.slot,p.status);}else for(const p of r.players){if(previous.get(p.slot)==='waiting'&&['hit','early'].includes(p.status))presses.set(p.slot,null);previous.set(p.slot,p.status);}
  screen.material=material(({dark:'#342744',red:'#b93c51',yellow:'#eac253',green:'#42c77a',intermission:'#342744',results:'#8961c6'})[r.phase],.8);
  host.replaceChildren();const h=el('h2','REFLEKS ARENASI · '+r.attempt+'/'+r.attemptCount);host.append(h,el('strong',({dark:'Yeşil yanınca bas',red:'Yeşil yanınca bas',yellow:'Yeşil yanınca bas',green:'Yeşil yanınca bas',intermission:'Tur tamamlandı',results:'TOPLAM SÜRE · SONUÇLAR'})[r.phase],'reflex-signal'));
  const status=el('div',null,'reflex-status');for(const p of r.players){status.append(el('span',(p.slot+1)+': '+({waiting:'Bekliyor',hit:'Bastı',early:'Erken',missed:'Süre doldu'})[p.status]+' · '+p.totalMs+' ms'));}host.append(status);
  if(r.phase==='results'){for(const [i,p] of r.ranking.entries())host.append(el('p',(i+1)+'. Oyuncu '+(p.slot+1)+' · '+(p.ms+' ms toplam')+(r.previewRewards?' · +'+(p.status==='hit'?([60,45,30,15][i]||0):0)+' KA':'')));for(const p of r.ranking){host.append(el('small','Oyuncu '+(p.slot+1)+' · '+p.attempts.map(a=>a.ms+' ms'+(a.status==='hit'?'':' (ceza)')).join(' + ')));}host.append(el('small',r.previewRewards?'Ödüller sunucu tarafından haritaya dönüşte verilecek.':r.autoAdvance?'Haritaya dönülüyor…':'Test sonucu · ödül henüz dağıtılmıyor.'));}
  else if(r.phase==='intermission'){host.append(el('small','Sonraki turda yeniden yeşili yakala.'));}else{const b=el('button','BAS · E','reflex-press');b.disabled=!s.connected||r.players.find(p=>p.slot===s.you)?.status!=='waiting';b.onclick=attempt;host.append(b);}
 }
 function render(renderer,t=performance.now()){ if(!enabled)return false;
  for(const p of state.reflex.players){const station=stations.get(p.slot),pawn=getPawn?.(p.slot);if(pawn&&!borrowed.has(p.slot)){borrowed.set(p.slot,{pawn,parent:pawn.parent,position:pawn.position.clone(),rotation:pawn.rotation.clone()});station.group.add(pawn);}
   if(pawn){pawn.position.set(0,.33,-.12);pawn.rotation.set(0,Math.PI,0);}let weight=0;if(presses.has(p.slot)){let start=presses.get(p.slot);if(start===null){start=t;presses.set(p.slot,start);}const u=Math.min(1,(t-start)/520);weight=Math.sin(Math.PI*u);if(u===1)presses.delete(p.slot);}station.cap.position.y=1.4-.10*weight;const actor=getActor?.(p.slot);if(actor){station.cap.getWorldPosition(target);target.y+=.09;actor.reach(target,weight);}}
  const size=renderer.getSize(new T.Vector2());camera.aspect=size.x/Math.max(1,size.y);camera.position.z=Math.max(23,23/camera.aspect);camera.updateProjectionMatrix();camera.lookAt(0,1,-1);renderer.render(scene,camera);return true;
 }
 return {update,render,dispose(){restore();window.removeEventListener('keydown',key);cube.dispose();cylinder.dispose();mats.forEach(m=>m.dispose());host.hidden=true;}};
}
