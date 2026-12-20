// Server-owned fork choices, freely inspectable board camera and world route previews.
import {distances,skyways} from './crown-routes.mjs?v=aurora2';
export function activeFork(s,now){
 const f=s?.motion?.fork;
 return s?.connected&&s.economy?.branching&&!s.opening&&s.phase==='moving'&&s.activeSlot===s.you&&f?.paths?.main?.length&&f?.paths?.side?.length&&!f.chosen&&now>=f.at&&now<f.until?f:null;
}
// Walking graph only: paid portal links are not guaranteed available.
export function portalExit(node,tiles){
 return tiles?.[node-1]==='portal'?(node+10)%44+1:node;
}
// The server settles the entire walk on arrival. Include previous junctions
// when spending the single shield and the one trap trigger for this roll.
export function routeForecast(s,f,path){
 const e=s.economy,p=e.players.find(q=>q.slot===s.you);
 const prefix=s.motion?.path?.slice(0,f.index??0)??[],walk=[...prefix,...path];
 let from=s.motion?.from??f.node,shield=!!p?.shield,spent=false,sprung=false,damage=0,loss=0;
 const hurt=n=>{
  if(p?.protected||!n||damage>=p?.hp)return;
  if(shield){spent=true;shield=false;}else damage+=n;
 };
 for(const node of walk){
  const crossing=skyways.get(from);
  if(crossing?.to===node)hurt(crossing.damage);
  const trap=!sprung&&e.traps?.find(t=>t.slot!==s.you&&t.node===node);
  if(trap&&!p?.protected&&damage<(p?.hp??100)){
   sprung=true;
   if(trap.kind===8&&!shield)loss=Math.min(p.cash,5);
   hurt(trap.kind===8?12:26);
  }
  from=node;
 }
 hurt(e.hazards?.[from]);
 const lethal=damage>=(p?.hp??100);
 const quest=e.contracts?.find(q=>q.fork===f.node);
 const lane=quest?.lanes.find(l=>l.steps.every((n,i)=>path[i]===n));
 const reward=!lethal&&lane&&!p.completed?.includes(f.node)?lane.reward:0;
 const gate=!lethal&&!p?.protected&&[5,13].includes(f.node)&&f.crossing?.to===path[0]&&p.gateRound!==s.round;
 return {damage,spent,sprung,loss,lethal,reward:reward+(gate?(e.players.some(q=>q.crowns>p.crowns)?4:2):0)};
}
export function forkCrownInfo(f,crowns,tiles){
 const targets=Array.isArray(crowns)?crowns:[];
 const nearest=(start)=>{const d=distances(start);return targets.map(node=>({node,steps:d.get(node)??Infinity})).filter(c=>Number.isFinite(c.steps)).sort((a,b)=>a.steps-b.steps||a.node-b.node)[0]??null;};
 const lanes=['main','side'].map(k=>{
  const path=f.paths[k],i=path.findIndex(n=>targets.includes(n));
  if(i>=0)return {node:path[i],steps:i+1,onRoute:true,landing:i===path.length-1};
  const exit=portalExit(path.at(-1),tiles);
  if(targets.includes(exit))return {node:exit,steps:path.length,onRoute:true,landing:true,portal:true};
  const next=nearest(exit);return next?{node:next.node,steps:path.length+next.steps,onRoute:false,landing:false}:null;
 });
 return {nearest:nearest(f.node),lanes};
}
export function forkCameraBounds(points,aspect=1.6,fov=39){
 const valid=points.filter(p=>[p.x,p.z].every(Number.isFinite));if(!valid.length)return null;
 const x=(Math.min(...valid.map(p=>p.x))+Math.max(...valid.map(p=>p.x)))/2,z=(Math.min(...valid.map(p=>p.z))+Math.max(...valid.map(p=>p.z)))/2;
 const y=.8,radius=Math.max(3.5,...valid.map(p=>Math.hypot(p.x-x,p.z-z,(p.y??.34)-y)))+2.4;
 const a=Math.max(.35,Math.min(3,Number.isFinite(aspect)?aspect:1.6)),half=Math.max(25,Math.min(70,fov))*Math.PI/360;
 const narrow=Math.atan(Math.tan(half)*Math.min(1,a));
 return {x,y,z,radius,distance:Math.max(15,radius/Math.sin(Math.atan(Math.tan(narrow)*.78)))};
}
// Keep the entire pair of touch targets inside even very narrow viewports.
export function routeDockLayout(width){
 const w=Number.isFinite(width)?Math.max(0,width):0;
 const gap=8,margin=8;
 const buttonWidth=Math.max(0,Math.min(164,Math.max(132,w*.37),(w-2*margin-gap)/2));
 return {width:buttonWidth,offset:(buttonWidth+gap)/2};
}
export function createRouteChoice(T,{scene,camera,controls,canvas,nodes,routeBetweenStops,send}){
 const byId=new Map(nodes.map(n=>[n.id,n])),root=new T.Group();root.visible=false;scene.add(root);
 const overlay=document.createElement('div');overlay.className='kp-route-world';overlay.hidden=true;document.body.append(overlay);
 const el=(tag,cls,parent,text='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=text;parent.append(n);return n;};
 const prompt=el('div','kp-route-prompt',overlay);prompt.setAttribute('role','status');
 el('strong','',prompt,'Yolunu seç');const timer=el('span','',prompt);
 const tracker=el('div','kp-route-tracker',overlay),crest=el('span','kp-route-crest',tracker,'♛'),trackerText=el('div','',tracker);
 el('small','',trackerText,'SONRAKİ TAÇ');const crownText=el('strong','',trackerText),crownDetail=el('small','',trackerText);
 const trackerActions=el('div','kp-route-actions',tracker);
 const crownButton=el('button','',trackerActions,'Taç ve yollar'),routeButton=el('button','',trackerActions,'Karakterim');
 crownButton.type=routeButton.type='button';crownButton.onclick=()=>frame(true);routeButton.onclick=()=>frame(false);
 const palette=[{base:'#ad79ff',light:'#f5e1ff'},{base:'#f1b34f',light:'#fff3bd'}];
 const ringGeo=new T.TorusGeometry(.82,.045,8,40);
 const shape=new T.Shape();shape.moveTo(-.32,-.34);shape.lineTo(0,.0);shape.lineTo(.32,-.34);shape.lineTo(.32,-.11);shape.lineTo(0,.27);shape.lineTo(-.32,-.11);shape.closePath();
 const arrowGeo=new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.025,bevelThickness:.02,curveSegments:1});
 const lanes=palette.map((p,i)=>{
  const group=new T.Group();root.add(group);
  const mat=new T.MeshBasicMaterial({color:p.base,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide});
  const glow=new T.MeshBasicMaterial({color:p.base,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide});
  const core=new T.MeshBasicMaterial({color:p.light,depthWrite:false,side:T.DoubleSide});
  const arrowMat=new T.MeshStandardMaterial({color:p.light,emissive:p.base,emissiveIntensity:.7,metalness:.35,roughness:.3});
  const hitMat=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const button=el('button','kp-route-marker '+(i?'side':'main'),overlay);button.type='button';button.setAttribute('aria-label',i?'Yan yolu seç':'Ana yolu seç');
  const label=el('b','',button),detail=el('small','',button),crown=el('small','kp-route-distance',button);
  const endTag=el('span','kp-route-end',overlay);
  return {group,button,label,detail,crown,endTag,mat,glow,core,arrowMat,hitMat,anchor:new T.Vector3(),endAnchor:new T.Vector3(),hit:[],owned:[],arrows:[]};
 });
 const crownTags=[0,1].map(()=>({el:el('span','kp-route-crown-tag',overlay),anchor:new T.Vector3(),node:null}));
 const ray=new T.Raycaster(),mouse=new T.Vector2(),project=new T.Vector3();
 const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let glide=null;controls.addEventListener('start',stopGlide);function stopGlide(){glide=null}
 let nearestId=null;const bearing=new T.Vector3();
 let key=null,busy=false,attempt=0,active=null,saved=null,down=null,from=null,routePoints=[],crownPoints=[],direction={x:0,z:1},lastAspect=0,withCrown=true;
 function clearLane(l){for(const g of l.owned)g.dispose();l.owned=[];l.group.clear();l.hit=[];l.arrows=[];}
 function hide(){
  stopGlide();if(key!==null){attempt++;key=null;busy=false;active=null;down=null;controls.kpRouteActive=false;if(saved){controls.enabled=saved.enabled;controls.maxDistance=saved.maxDistance;camera.far=saved.far;camera.updateProjectionMatrix();controls.update();saved=null;}}
  overlay.hidden=true;root.visible=false;document.body.classList.remove('kp-route-active');
 }
 function choose(i){
  if(!active||busy||!key)return;busy=true;const ticket=++attempt,prior=key;
  for(const l of lanes)l.button.disabled=true;
  send('fork',{fast:i===1,index:active.index},r=>{if(ticket!==attempt||key!==prior)return;if(!r?.ok){busy=false;for(const l of lanes)l.button.disabled=false;}});
 }
 lanes.forEach((l,i)=>{l.button.onclick=()=>choose(i)});
 function pointerdown(e){if(!active)return;if(e.isPrimary===false||e.button!==0){down=null;return}down={id:e.pointerId,x:e.clientX,y:e.clientY};}
 function pointermove(e){if(down&&e.pointerId===down.id&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>8)down=null;}
 function pointercancel(){down=null;}
 function pointerup(e){const d=down;down=null;if(!active||!d||d.id!==e.pointerId||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return;
  const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(mouse,camera);
  // A CSS-pixel hit radius keeps foreshortened arrows usable on phones.
  let nearest=27,choice=null;
  for(const [i,l] of lanes.entries()){
   const a=l.arrows[0];if(!a)continue;
   a.getWorldPosition(project).project(camera);
   const d=Math.hypot((mouse.x-project.x)*r.width/2,(mouse.y-project.y)*r.height/2);
   if(project.z>=-1&&project.z<=1&&d<nearest){nearest=d;choice=i}
  }
  if(choice!==null){choose(choice);return}
  const hit=ray.intersectObjects(lanes.flatMap(l=>l.hit),false)[0];if(hit)choose(hit.object.userData.lane);
 }
 function keyboard(e){if(!active||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;const i=e.code==='Digit1'||e.code==='Numpad1'?0:e.code==='Digit2'||e.code==='Numpad2'?1:null;if(i!==null){e.preventDefault();choose(i)}}
 canvas.addEventListener('pointerdown',pointerdown);canvas.addEventListener('pointermove',pointermove);canvas.addEventListener('pointerup',pointerup);canvas.addEventListener('pointercancel',pointercancel);canvas.addEventListener('lostpointercapture',pointercancel);window.addEventListener('blur',pointercancel);window.addEventListener('keydown',keyboard);
 function frame(includeCrown=true){
  if(!from)return;withCrown=includeCrown;lastAspect=camera.aspect;
  const near=['main','side'].map(k=>byId.get(active.paths[k][0])).map(n=>{
   const scale=Math.min(1,(camera.aspect<.85?2.65:4.5)/Math.max(.1,Math.hypot(n.x-from.x,n.z-from.z)));
   return {x:from.x+(n.x-from.x)*scale,z:from.z+(n.z-from.z)*scale,y:from.y};
  });
  const fit=forkCameraBounds(includeCrown?[...routePoints,...crownPoints]:[from,...near],camera.aspect,camera.fov);if(!fit)return;
  controls.maxDistance=Math.max(saved?.maxDistance??260,fit.distance*1.08);camera.far=Math.max(saved?.far??400,controls.maxDistance+fit.radius+30);camera.updateProjectionMatrix();
  const slope=includeCrown?.43:camera.aspect<.85?.56:.65;
  const center=new T.Vector3(fit.x,fit.y,fit.z),eye=new T.Vector3(fit.x-direction.x*fit.distance*slope,fit.y+fit.distance*Math.sqrt(1-slope*slope),fit.z-direction.z*fit.distance*slope);
  glide={at:performance.now(),from:camera.position.clone(),base:controls.target.clone(),center,eye};
  if(still){camera.position.copy(eye);controls.target.copy(center);controls.update();glide=null}
  crownButton.setAttribute('aria-pressed',String(includeCrown));routeButton.setAttribute('aria-pressed',String(!includeCrown));
 }
 function ribbon(a,b,width,height,start=.08,end=.94){
  const vertices=[],indices=[];
  for(let j=0;j<=24;j++){const u=start+(end-start)*j/24,p=routeBetweenStops(a,b,u),v=routeBetweenStops(a,b,Math.max(0,u-.01)),w=routeBetweenStops(a,b,Math.min(1,u+.01)),len=Math.max(.001,Math.hypot(w.x-v.x,w.z-v.z)),nx=-(w.z-v.z)/len*width,nz=(w.x-v.x)/len*width;vertices.push(p.x+nx,(p.y??.34)+height,p.z+nz,p.x-nx,(p.y??.34)+height,p.z-nz);if(j){const k=j*2;indices.push(k-2,k-1,k,k-1,k+1,k);}}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeBoundingSphere();return geo;
 }
 function mesh(l,geo,mat){const m=new T.Mesh(geo,mat);l.group.add(m);l.owned.push(geo);return m;}
 function setup(f,s){
  from=byId.get(f.node);const first=[byId.get(f.paths.main[0]),byId.get(f.paths.side[0])];
  if(!from||first.some(n=>!n))return false;
  saved={enabled:controls.enabled,maxDistance:controls.maxDistance,far:camera.far,target:controls.target.clone(),eye:camera.position.clone()};controls.enabled=true;controls.kpRouteActive=true;
  active=f;const info=forkCrownInfo(f,s.economy.crowns,s.economy.tiles);routePoints=[from,...[...new Set([...f.paths.main,...f.paths.side])].map(n=>byId.get(n)).filter(Boolean)];
  crownPoints=s.economy.crowns.map(n=>byId.get(n)).filter(Boolean);
  const dx=(first[0].x+first[1].x)/2-from.x,dz=(first[0].z+first[1].z)/2-from.z,len=Math.max(.01,Math.hypot(dx,dz));direction={x:dx/len,z:dz/len};
  nearestId=info.nearest?.node;
  crownText.textContent=info.nearest?info.nearest.steps+' adım uzakta':'Taç yok';crownDetail.textContent=info.nearest?'Durak '+info.nearest.node+' · '+s.economy.price+' KA':'';
  crownTags.forEach((tag,i)=>{const n=crownPoints[i];tag.node=n?.id??null;if(n){tag.anchor.set(n.x,(n.y??.34)+2.7,n.z);tag.el.textContent='♛ TAÇ · '+n.id;}});
  const passed=s.motion.path?.slice(0,f.index??0).find(node=>s.economy.crowns.includes(node));
  if(passed!=null){
   crownText.textContent='Taç #'+passed+' geçildi';
   crownDetail.textContent='Varışta satın al · '+s.economy.price+' KA';
  }
  const used=new Set();
  for(const path of Object.values(f.paths)){
   const end=path.at(-1),exit=portalExit(end,s.economy.tiles);
   if(exit!==end&&byId.has(exit))routePoints.push(byId.get(exit));
  }
  for(let i=0;i<2;i++){
   const l=lanes[i],path=f.paths[i?'side':'main'],to=first[i],finish=byId.get(path.at(-1));clearLane(l);
   let a=from;
   for(const [j,id] of path.entries()){const b=byId.get(id);if(!b)continue;const edge=a.id+':'+b.id;
    // Common continuation is not painted twice; both end markers still remain.
    if(!used.has(edge)){used.add(edge);mesh(l,ribbon(a,b,.22,.10),l.glow);mesh(l,ribbon(a,b,.085,.115),l.mat);mesh(l,ribbon(a,b,.025,.128),l.core);
     const u=j?.7:Math.min(.67,2.4/Math.max(.1,Math.hypot(b.x-a.x,b.z-a.z))),p=routeBetweenStops(a,b,u),v=routeBetweenStops(a,b,u-.015),w=routeBetweenStops(a,b,u+.015),arrow=new T.Mesh(arrowGeo,l.arrowMat);arrow.position.set(p.x,(p.y??.34)+.20,p.z);arrow.rotation.set(-Math.PI/2,0,Math.PI+Math.atan2(w.x-v.x,w.z-v.z));l.group.add(arrow);l.arrows.push(arrow);
    }
    if(j===0){const hit=mesh(l,ribbon(a,b,.65,.15,.12,1),l.hitMat);hit.userData.lane=i;l.hit.push(hit);}
    a=b;
   }
   const arrow=l.arrows[0];
   if(arrow){arrow.userData.lane=i;l.hit.push(arrow);arrow.position.y+=.24;arrow.scale.setScalar(2.05)}
   l.button.hidden=true;
   l.anchor.set(to.x,(to.y??.34)+.80,to.z);l.endAnchor.set(finish.x,(finish.y??.34)+.8,finish.z);const kind=s.economy.tiles?.[finish.id-1];
   const place={safe:'Güvenli',gain:'Kazanç',loss:'Kayıp',chest:'Sandık',duel:'Düello',portal:'Geçit',shop:'Tüccar',luck:'Şans'}[kind]??'Varış';
   const waiting=s.players.filter(p=>p.slot!==s.you&&p.node===finish.id).length;
   l.endTag.textContent=place+' · '+finish.id+(waiting?' · '+waiting+' rakip':'');l.label.textContent=i?f.crossing?f.crossing.name:'2 · Yan yol':'1 · Ana yol';
   const prediction=routeForecast(s,f,path);
   const {spent,sprung,damage,reward,loss,lethal}=prediction;
   const exit=portalExit(finish.id,s.economy.tiles);
   const destination=exit===finish.id?place+' #'+finish.id:'Geçit → #'+exit;
   const risk=[sprung?'Tuzak':null,spent?'Kalkan':null,damage?'−'+damage+' ♥':null,loss?'−'+loss+' KA':null].filter(Boolean);
   l.detail.textContent=[destination,...risk,reward?'+'+reward+' KA':null].filter(Boolean).join(' · ');
   l.button.dataset.risk=lethal?'fatal':damage?'hurt':'safe';
   if(path.slice(0,-1).some(n=>s.economy.forks?.includes(n)))l.label.textContent+=' ↗';
   const c=info.lanes[i];
   l.crown.textContent=lethal?'Yeniden doğuş':passed!=null?'♛ #'+passed+' geçildi':!c?'':c.portal?'♛ Geçit çıkışında':c.landing?'♛ Taç durağı':c.onRoute?'♛ Taç geçişte':'Sonra ♛ '+(c.steps-path.length)+' adım';
   l.button.setAttribute('aria-label',[l.label,l.detail,l.crown].map(n=>n.textContent).join(', '));
  }
  frame(false);return true;
 }
 function update(s,now){
  const f=activeFork(s,now);if(!f){hide();return}
  const next=s.matchId+':'+s.turn+':'+f.node+':'+f.at;
  if(next!==key){hide();key=next;if(!setup(f,s)){hide();return}lanes.forEach(l=>l.button.disabled=false);}
  active=f;root.visible=true;overlay.hidden=false;document.body.classList.add('kp-route-active');
  if(Math.abs(lastAspect-camera.aspect)>.02)frame(withCrown);
  if(glide){
   const u=Math.min(1,(performance.now()-glide.at)/380),v=u*u*(3-2*u);
   camera.position.lerpVectors(glide.from,glide.eye,v);controls.target.lerpVectors(glide.base,glide.center,v);controls.update();
   if(u===1)glide=null;
  }
  if(!still)for(const lane of lanes){
   lane.arrows.forEach((arrow,index)=>{
    const wave=Math.sin(now*.005-index*1.3);
    arrow.scale.setScalar((index?1.08:2.05)+.13*wave);
   });
  }
  timer.textContent=Math.ceil((f.until-now)/1000)+' sn · Seçmezsen ana yol';
  const r=canvas.getBoundingClientRect(),spot=v=>{project.copy(v).project(camera);return {x:r.left+(project.x+1)*r.width/2,y:r.top+(1-project.y)*r.height/2,visible:project.z>=-1&&project.z<=1&&Math.abs(project.x)<.94&&Math.abs(project.y)<.87}};
  const layout=routeDockLayout(r.width),width=layout.width;
  // Reserve the two HUD bands and keep projected labels clear of the pawn
  // and each other, especially when the paths share a destination.
  const labels=[],pawn=spot(from);
  function placeTag(el,v,offset){
   const p=spot(v),x=p.x,y=p.y-offset;
   const hide=!p.visible||y<r.top+108||y>r.bottom-132||x<r.left+69||x>r.right-69||
    (x<r.left+265&&y<r.top+205)||
    (Math.abs(x-pawn.x)<85&&Math.abs(y-pawn.y)<62)||
    labels.some(q=>Math.abs(x-q.x)<142&&Math.abs(y-q.y)<30);
   el.hidden=hide;
   if(!hide){labels.push({x,y});el.style.left=x+'px';el.style.top=y+'px';}
  }
  overlay.dataset.docked='false';
  for(let i=0;i<2;i++){const l=lanes[i];if(l.anchor.distanceTo(l.endAnchor)<.1)l.endTag.hidden=true;else placeTag(l.endTag,l.endAnchor,12);l.mat.opacity=still?.9:.81+.12*Math.sin(now*.004+i); }
  for(const tag of crownTags){
   if(tag.node===nearestId&&nearestId!=null){
    bearing.set(from.x,from.y??.34,from.z).project(camera);
    project.copy(tag.anchor);project.y=from.y??.34;project.project(camera);
    const dx=(project.x-bearing.x)*r.width,dy=(bearing.y-project.y)*r.height;
    crest.dataset.bearing=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8];
   }
   if(tag.node===null)tag.el.hidden=true;else placeTag(tag.el,tag.anchor,0);}
 }
 return {update,hide,get active(){return !!active},frame,dispose(){controls.removeEventListener('start',stopGlide);hide();canvas.removeEventListener('pointerdown',pointerdown);canvas.removeEventListener('pointermove',pointermove);canvas.removeEventListener('pointerup',pointerup);canvas.removeEventListener('pointercancel',pointercancel);canvas.removeEventListener('lostpointercapture',pointercancel);window.removeEventListener('blur',pointercancel);window.removeEventListener('keydown',keyboard);overlay.remove();root.removeFromParent();arrowGeo.dispose();ringGeo.dispose();for(const l of lanes){clearLane(l);for(const m of [l.mat,l.glow,l.core,l.arrowMat,l.hitMat])m.dispose();}}};
}
