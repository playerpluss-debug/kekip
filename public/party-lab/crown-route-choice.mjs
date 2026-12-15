// World-space fork choices. The server alone accepts a lane and sets the route.
export function activeFork(s,now){
 const f=s?.motion?.fork;
 return s?.connected&&s.economy?.branching&&!s.opening&&s.phase==='moving'&&s.activeSlot===s.you&&f?.paths?.main?.length&&f?.paths?.side?.length&&!f.chosen&&now>=f.at&&now<f.until?f:null;
}
export function createRouteChoice(T,{scene,camera,controls,canvas,nodes,routeBetweenStops,send}){
 const byId=new Map(nodes.map(n=>[n.id,n])),root=new T.Group();root.visible=false;scene.add(root);
 const overlay=document.createElement('div');overlay.className='kp-route-world';overlay.hidden=true;
 const prompt=document.createElement('div');prompt.className='kp-route-prompt';prompt.setAttribute('role','status');
 const heading=document.createElement('strong');heading.textContent='Yolunu seç';const timer=document.createElement('span');prompt.append(heading,timer);overlay.append(prompt);document.body.append(overlay);
 const materials=['#74dcff','#ffd078'].map(color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.9,depthWrite:false,side:T.DoubleSide}));
 const arrowGeo=new T.ShapeGeometry((()=>{const s=new T.Shape();s.moveTo(-.24,-.7);s.lineTo(.24,-.7);s.lineTo(.24,.12);s.lineTo(.58,.12);s.lineTo(0,.85);s.lineTo(-.58,.12);s.lineTo(-.24,.12);s.closePath();return s})());
 const lanes=materials.map((mat,i)=>{
  const group=new T.Group(),arrow=new T.Mesh(arrowGeo,mat);arrow.rotation.x=-Math.PI/2;group.add(arrow);root.add(group);
  const button=document.createElement('button');button.type='button';button.className='kp-route-marker '+(i?'side':'main');button.setAttribute('aria-label',i?'Yan yolu seç':'Ana yolu seç');overlay.append(button);
  const label=document.createElement('b'),detail=document.createElement('small');button.append(label,detail);
  return {group,arrow,button,label,detail,mat,anchor:new T.Vector3(),hit:null};
 });
 const ray=new T.Raycaster(),mouse=new T.Vector2(),project=new T.Vector3(),eye=new T.Vector3(),target=new T.Vector3();
 let key=null,busy=false,attempt=0,active=null,saved=null,down=null;
 function hide(){
  if(key!==null){attempt++;key=null;busy=false;active=null;down=null;if(saved){controls.enabled=saved.enabled;controls.target.copy(saved.target);camera.position.copy(saved.eye);controls.update();saved=null;}}
  overlay.hidden=true;root.visible=false;document.body.classList.remove('kp-route-active');
 }
 function choose(i){
  if(!active||busy||!key)return;busy=true;const ticket=++attempt,prior=key;
  for(const l of lanes)l.button.disabled=true;
  send('fork',{fast:i===1},r=>{if(ticket!==attempt||key!==prior)return;if(!r?.ok){busy=false;for(const l of lanes)l.button.disabled=false;}});
 }
 lanes.forEach((l,i)=>{l.button.onclick=()=>choose(i)});
 function pointerdown(e){if(active)down={id:e.pointerId,x:e.clientX,y:e.clientY}}
 function pointerup(e){const d=down;down=null;if(!active||!d||d.id!==e.pointerId||Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return;
  const r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(mouse,camera);
  const hit=ray.intersectObjects(lanes.flatMap(l=>l.hit?[l.hit,l.arrow]:[l.arrow]),false)[0];if(hit)choose(hit.object.userData.lane);
 }
 function keyboard(e){if(!active||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target?.closest?.('input,textarea,select,[contenteditable]'))return;const i=e.code==='Digit1'||e.code==='Numpad1'?0:e.code==='Digit2'||e.code==='Numpad2'?1:null;if(i!==null){e.preventDefault();choose(i)}}
 canvas.addEventListener('pointerdown',pointerdown);canvas.addEventListener('pointerup',pointerup);window.addEventListener('keydown',keyboard);
 function setup(f,s){
  saved={enabled:controls.enabled,target:controls.target.clone(),eye:camera.position.clone()};controls.enabled=false;
  const from=byId.get(f.node),first=[byId.get(f.paths.main[0]),byId.get(f.paths.side[0])];
  if(!from||first.some(n=>!n))return false;
  for(let i=0;i<2;i++){
   const l=lanes[i],path=f.paths[i?'side':'main'],to=first[i],vertices=[],indices=[];
   for(let j=0;j<=24;j++){
    const u=.12+.88*j/24,p=routeBetweenStops(from,to,u),a=routeBetweenStops(from,to,Math.max(0,u-.01)),b=routeBetweenStops(from,to,Math.min(1,u+.01)),len=Math.max(.001,Math.hypot(b.x-a.x,b.z-a.z)),nx=-(b.z-a.z)/len*.65,nz=(b.x-a.x)/len*.65;
    vertices.push(p.x+nx,(p.y??.34)+.055,p.z+nz,p.x-nx,(p.y??.34)+.055,p.z-nz);if(j){const k=j*2;indices.push(k-2,k-1,k,k-1,k+1,k)}
   }
   if(l.hit){l.group.remove(l.hit);l.hit.geometry.dispose();}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeBoundingSphere();
   l.hit=new T.Mesh(geo,l.mat);l.hit.userData.lane=i;l.group.add(l.hit);l.arrow.userData.lane=i;
   const p=routeBetweenStops(from,to,.82),a=routeBetweenStops(from,to,.78),b=routeBetweenStops(from,to,.86);
   l.arrow.position.set(p.x,(p.y??.34)+.13,p.z);l.arrow.rotation.set(-Math.PI/2,0,Math.PI+Math.atan2(b.x-a.x,b.z-a.z));l.arrow.scale.setScalar(.9);
   l.anchor.set(to.x,(to.y??.34)+1.15,to.z);l.label.textContent=i?'2 · Yan yol':'1 · Ana yol';
   const end=path.at(-1),crown=path.some(n=>s.economy.crowns.includes(n)),player=s.economy.players.find(p=>p.slot===s.you),quest=s.economy.contracts?.find(q=>q.fork===f.node),lane=quest&&!player?.completed?.includes(f.node)?quest.lanes[i]:null,traps=s.economy.traps?.filter(t=>t.slot!==s.you&&path.includes(t.node)).length??0;
   l.detail.textContent=['Durak '+end,crown?'♛ Taç':null,lane?'+'+lane.reward+' KA görev':null,traps?'⚠ '+traps+' tuzak':null].filter(Boolean).join(' · ');
  }
  target.set((from.x+first[0].x+first[1].x)/3,Math.max(from.y??.34,first[0].y??.34,first[1].y??.34), (from.z+first[0].z+first[1].z)/3);
  const dx=(first[0].x+first[1].x)/2-from.x,dz=(first[0].z+first[1].z)/2-from.z,len=Math.max(.01,Math.hypot(dx,dz));
  const spread=Math.max(5,...first.map(p=>Math.hypot(p.x-from.x,p.z-from.z)));
  const dist=Math.max(11,(spread+3)/Math.max(.38,Math.min(1,camera.aspect))*.82);
  eye.set(target.x-dx/len*dist*.52,target.y+dist*.95,target.z-dz/len*dist*.52);
  return true;
 }
 function update(s,now){
  const f=activeFork(s,now);
  if(!f){hide();return}
  const next=s.matchId+':'+s.turn+':'+f.node+':'+f.at;
  if(next!==key){hide();key=next;if(!setup(f,s)){hide();return}lanes.forEach(l=>l.button.disabled=false);}
  active=f;root.visible=true;overlay.hidden=false;document.body.classList.add('kp-route-active');
  controls.target.copy(target);camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld();
  timer.textContent=Math.ceil((f.until-now)/1000)+' sn · Seçmezsen ana yol';
  const r=canvas.getBoundingClientRect(),spots=lanes.map(l=>{project.copy(l.anchor).project(camera);return {x:r.left+(project.x+1)*r.width/2,y:r.top+(1-project.y)*r.height/2}});
  const width=Math.min(146,Math.max(112,r.width*.36)),gap=width+10;
  if(Math.abs(spots[0].x-spots[1].x)<gap&&Math.abs(spots[0].y-spots[1].y)<68){const middle=(spots[0].x+spots[1].x)/2,sign=spots[0].x<=spots[1].x?1:-1;spots[0].x=middle-sign*gap/2;spots[1].x=middle+sign*gap/2;}
  for(let i=0;i<2;i++){const l=lanes[i],p=spots[i];l.button.style.width=width+'px';l.button.style.left=Math.max(r.left+width/2+6,Math.min(r.right-width/2-6,p.x))+'px';l.button.style.top=Math.max(r.top+105,Math.min(r.bottom-65,p.y-20))+'px';}
 }
 return {update,hide,dispose(){hide();canvas.removeEventListener('pointerdown',pointerdown);canvas.removeEventListener('pointerup',pointerup);window.removeEventListener('keydown',keyboard);overlay.remove();root.removeFromParent();arrowGeo.dispose();for(const l of lanes){l.hit?.geometry.dispose();l.mat.dispose();}}};
}
