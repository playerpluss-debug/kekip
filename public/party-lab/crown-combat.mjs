import {cardLocalProgress,CARD_CONTACT} from './crown-stunts.mjs?v=showtime1';
// Fixed upper bounds: two traps and one guard per seat, one shared material per effect.
export function combat(T,root,geos,nodes,still,atelier){
 const mint=new T.MeshBasicMaterial({color:'#81f7d3',transparent:true,opacity:.24,depthWrite:false});
 const red=new T.MeshStandardMaterial({color:'#d33365',emissive:'#7e1031',roughness:.25});
 const gold=new T.MeshStandardMaterial({color:'#ffc169',emissive:'#713738'});
 const create=(geo,mat)=>{const o=new T.Mesh(geo,mat);o.visible=false;root.add(o);return o};
 const mines=Array.from({length:16},()=>[create(geos.ring,red),create(geos.gem,gold)]);
 const guards=Array.from({length:8},()=>create(geos.orb,mint));
 const health=new Map();
 // Eight simultaneous hits share a single draw call. Never spawn a particle
 // per frame or attach feedback to a different player's model.
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial(),8*9);
 const dummy=new T.Object3D(),tint=new T.Color();
 sparks.frustumCulled=false;sparks.visible=false;root.add(sparks);
 function burst(p,age,id,hit){
  const color=hit.blocked?'#95ffed':hit.reborn?'#ffda7c':({2:'#76e3ff',5:'#ffcd60',10:'#ff87a6',13:'#c0a6ff',14:'#fff0ba'})[id]??'#ff946a';
  const radius=.35+age*(id===14?1.6:.84);
  for(let i=0;i<9;i++){
   const a=i*2.39996+age*(hit.blocked?2:.4),y=hit.reborn?age*2.6:.72+Math.sin(age*Math.PI)*(.36+i%3*.19);
   dummy.position.set(p.x+radius*Math.cos(a),p.y+y,p.z+radius*Math.sin(a));
   dummy.rotation.set(age*4,a,id===13?age*5:.4);
   const s=.085*(1-age);
   dummy.scale.set(s,s*(id===2?4:id===14?3:1.75),s);dummy.updateMatrix();
   sparks.setMatrixAt(sparks.count,dummy.matrix);sparks.setColorAt(sparks.count++,tint.set(color));
  }
 }
 // Large map pins remain visible when distant scenery hides the physical crown.
 const pins=new Map();
 function flag(key,n,y,color,text,size){
  let s=pins.get(key);
  if(!s){
   const c=document.createElement('canvas');c.width=160;c.height=96;
   const g=c.getContext('2d'),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   g.fillStyle='#1e1439';g.strokeStyle=color;g.lineWidth=5;g.beginPath();g.roundRect(4,5,152,69,26);g.fill();g.stroke();
   g.fillStyle=color;g.beginPath();g.moveTo(65,73);g.lineTo(80,95);g.lineTo(95,73);g.fill();
   g.font='900 42px system-ui';g.textAlign='center';if(key.startsWith('c')){
    g.beginPath();g.moveTo(21,24);g.lineTo(34,36);g.lineTo(44,17);g.lineTo(54,36);g.lineTo(67,24);g.lineTo(62,51);g.lineTo(26,51);g.fill();
    g.fillRect(26,54,36,5);g.fillText(text.slice(2),106,54,70);
   }else g.fillText(text,80,54,136);
   s=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));
   root.add(s);pins.set(key,s);
  }
  s.renderOrder=key.startsWith('c')?14:12;s.visible=true;s.position.set(n.x,n.y+y,n.z);s.scale.set(size,size*.6,1);
 }
 const signs=new Map(),clip=new T.Vector3(),occupied=[];
 function waypoint(node,text,color,camera){
  if(!camera)return;
  clip.set(node.x,node.y+2.5,node.z).project(camera);
  if(clip.z< -1||clip.z>1||Math.abs(clip.x)>.72||clip.y>.48||clip.y<-.42)return;
  if(occupied.length>=3||occupied.some(p=>Math.abs(p.x-clip.x)<.22&&Math.abs(p.y-clip.y)<.13))return;
  occupied.push({x:clip.x,y:clip.y});
  const key=node.id+text;let tag=signs.get(key);
  if(!tag){
   const c=document.createElement('canvas');c.width=256;c.height=64;
   const ctx=c.getContext('2d');ctx.fillStyle='#1e1632ee';ctx.beginPath();ctx.roundRect(2,2,252,60,21);ctx.fill();
   ctx.lineWidth=3;ctx.strokeStyle=color;ctx.stroke();ctx.fillStyle=color;
   ctx.textAlign='center';ctx.font='800 32px system-ui';ctx.fillText(text,128,43,230);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
   tag.scale.set(2.28,.57,1);tag.position.set(node.x,node.y+2.5,node.z);
   root.add(tag);signs.set(key,tag);
  }
  tag.visible=true;
 }
 const targets=Array.from({length:8},()=>create(geos.ring,gold));
 const echoes=Array.from({length:8},()=>create(geos.ring,red));
 let hud;
 function bar(slot){
  if(health.has(slot))return health.get(slot);
  const c=document.createElement('canvas');c.width=160;c.height=40;
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
  sprite.scale.set(1.64,.41,1);root.add(sprite);health.set(slot,sprite);return sprite;
 }
 // A small reusable impact label per seat, independent of the HP bar.
 // Authoritative deltas decide the text; status-only effects never imply damage.
 const feedback=new Map();
 function impactLabel(slot,pawn,text,color,age){
  let label=feedback.get(slot);
  if(!label){
   const c=document.createElement('canvas');c.width=256;c.height=80;
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   label=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false}));
   label.renderOrder=17;root.add(label);feedback.set(slot,label);
  }
  const key=text+color;
  if(label.name!==key){
   label.name=key;const map=label.material.map,ctx=map.image.getContext('2d');
   ctx.clearRect(0,0,256,80);ctx.fillStyle='#241930ee';ctx.beginPath();ctx.roundRect(6,7,244,66,24);ctx.fill();
   ctx.strokeStyle=color;ctx.lineWidth=3;ctx.stroke();ctx.fillStyle=color;
   ctx.font='bold 32px system-ui';ctx.textAlign='center';ctx.fillText(text,128,51,228);map.needsUpdate=true;
  }
  label.visible=true;label.position.copy(pawn.position);
  label.position.y+=(pawn.userData.label?.position.y??2)+.98+(still?0:.48*age);
  label.scale.set(2.25,.70,1);label.material.opacity=still?1:Math.min(1,(1-age)*5);
 }
 function frame(t,network,state,camera){
  const e=state.economy,visible=state.connected&&e?.branching&&!state.opening&&state.phase!=='finished';
  const a=still?0:t*.002;
  sparks.count=0;occupied.length=0;
  for(const tag of signs.values())tag.visible=false;
  for(const pin of pins.values())pin.visible=false;
  const distance=camera?.position?.length?.()??0;
  if(visible&&camera&&!state.motion?.fork){
   for(const id of e.crowns??[]){
    const n=nodes[id-1];
    const d=camera.position.distanceTo(n);
    if(d>18)flag('c'+id,n,4.2,'#ffdb76','♛ '+id,Math.min(11,d*.085));
   }
   if(distance>55){
    const used=new Set(e.crowns);
    for(const q of [...state.players].sort((a,b)=>Number(b.slot===state.you)-Number(a.slot===state.you))){
     const n=nodes[q.node-1];if(!n)continue;
     if(q.slot===state.you&&used.has(n.id)){flag('pself',n,2.1,'#82ffdf','SEN',Math.min(8,distance*.058));continue}
     if(used.has(n.id))continue;
     used.add(n.id);const self=q.slot===state.you;
     flag('p'+(self?'self':n.id),n,2.3,self?'#82ffdf':'#ecd6ff',self?'SEN':'#'+n.id,Math.min(8,distance*.058));
    }
    for(const trap of e.traps??[])if(!used.has(trap.node))flag('t'+trap.node,nodes[trap.node-1],1,'#ff9c98','!',3.7);
   }
  }
  const at=visible&&network?.getPawn(state.activeSlot)?.position;
  if(at&&distance<=55&&e.tiles&&!state.motion?.fork)for(const n of [...nodes].sort((a,b)=>{const risk=n=>e.traps?.some(t=>t.node===n.id)||e.hazards?.[n.id]?0:1;return risk(a)-risk(b)||Math.hypot(a.x-at.x,a.z-at.z)-Math.hypot(b.x-at.x,b.z-at.z)})){
   if(e.crowns?.includes(n.id)||Math.hypot(n.x-at.x,n.z-at.z)>10||Math.hypot(n.x-at.x,n.z-at.z)<1.6)continue;
   const tile=e.tiles[n.id-1],danger=e.hazards?.[n.id];
   if(e.traps?.some(trap=>trap.node===n.id))waypoint(n,'Tuzak','#ff9b99',camera);
   else if(danger)waypoint(n,'−'+danger+' CAN','#ffa2ae',camera);
   else if(tile==='shop')waypoint(n,'Tüccar','#ffd98c',camera);
   else if(tile==='portal')waypoint(n,'Geçit','#8af1e4',camera);
   else if(tile==='duel')waypoint(n,'Düello','#ffb88e',camera);
   else if(tile==='loss')waypoint(n,'KA kaybı','#ffabb1',camera);
  }
  mines.forEach(([ring,gem],i)=>{
   const trap=e?.traps?.[i],n=trap&&nodes[trap.node-1];
   ring.visible=gem.visible=!!(visible&&n);if(!ring.visible)return;
   ring.position.set(n.x,n.y+.11,n.z);ring.rotation.x=Math.PI/2;ring.scale.setScalar(.91);
   gem.position.set(n.x+.77,n.y+.48+.07*Math.sin(a),n.z);gem.rotation.y=a;
   gem.geometry=atelier.model(trap.kind===11?11:8);gem.material=atelier.paint;
   gem.position.y=n.y+.28;gem.scale.setScalar(.61);
   if(!still&&state.cardCue?.id===trap.kind&&trap.slot===state.cardCue.slot&&e.traps.at(-1)===trap&&t-state.cardCue.start<744)ring.visible=gem.visible=false;
  });
  hud??=globalThis.document?.querySelector('.kp-live-hud');
  const id=hud?.dataset?.aim,owner=e?.players?.find(q=>q.slot===state.you);
  const aim=visible&&id&&!hud.hidden&&state.activeSlot===state.you&&owner?.targets?.[id];
  const impact=state.landingCue;
  if(visible&&!still&&impact&&t>=impact.start&&t-impact.start<560){
   const pawn=network?.getPawn(impact.slot);
   if(pawn)burst(pawn.position,(t-impact.start)/560,11,impact);
  }
  const cue=state.cardCue,u=cue?(t-cue.start)/1200:-1;
  for(const ring of targets)ring.visible=false;
  for(const ring of echoes)ring.visible=false;
  for(const shell of guards)shell.visible=false;
  for(const label of health.values())label.visible=false;
  for(const label of feedback.values())label.visible=false;
  for(const p of e?.players??[]){
   const pawn=network?.getPawn(p.slot),shell=guards[p.slot],show=visible&&pawn;
   const hit=cue?.impacts?.[p.slot],mark=targets[p.slot],wave=echoes[p.slot];
   if(show&&aim&&aim.includes(p.slot)){
    mark.visible=true;mark.position.copy(pawn.position);mark.position.y+=.12;
    mark.rotation.x=Math.PI/2;mark.scale.setScalar(.78+.065*Math.sin(a*2));
   }
   const contact=cue?.id===16&&p.slot!==cue.target ? .7656 : .62;
   if(show&&hit&&!still&&(hit.damage||hit.blocked||hit.reborn)&&u>=contact&&u<1){
    const f=(u-contact)/(1-contact);
    burst(pawn.position,f,cue.id,hit);wave.visible=true;wave.material=hit.blocked||hit.reborn?gold:red;
    wave.position.copy(pawn.position);wave.position.y+=hit.reborn?2*(1-f):.58+f;
    wave.rotation.x=Math.PI/2+f*.35;wave.scale.set(.35+f,.35+f,2*(1-f));
   }
   const local=cue?cardLocalProgress(cue.id,t-cue.start,cue.id===16&&p.slot!==cue.target):-1;
   if(show&&cue&&local>=(still?0:CARD_CONTACT)&&local<1.42){
    const age=Math.max(0,Math.min(.99,(local-CARD_CONTACT)/.8));
    const info=hit?(hit.reborn?['YENİDEN DOĞUŞ','#ffd98c']:hit.blocked?['ENGELLENDİ','#84ebd7']:hit.damage?['−'+hit.damage+' CAN','#ff9aac']:hit.frozen?['DONDU','#a9e8ff']:hit.cashLoss?['−'+hit.cashLoss+' KA','#ffd98c']:cue.id===3?['YER DEĞİŞTİ','#d8b4ff']:null):p.slot===cue.slot&&cue.heal?['+'+cue.heal+' CAN','#94f0b7']:null;
    if(info)impactLabel(p.slot,pawn,...info,age);
   }
   const delayed=hit&&!still&&u>=0&&u<contact;
   const hp=delayed?hit.before:p.hp;
   shell.visible=!!(show&&(delayed?hit.blocked:p.shield||p.protected));
   if(shell.visible){shell.position.copy(pawn.position);shell.position.y+=1;shell.scale.set(1.9,2.6,1.9);shell.rotation.y=a*.32}
   if(!show||hp===100&&!shell.visible){if(health.has(p.slot))health.get(p.slot).visible=false;continue}
   const label=bar(p.slot),key=hp+':'+shell.visible;
   label.visible=true;label.position.copy(pawn.position);label.position.y+=(pawn.userData.label?.position.y??2)+.48;
   if(label.name===key)continue;
   label.name=key;const map=label.material.map,ctx=map.image.getContext('2d');
   ctx.fillStyle='#20132f';ctx.fillRect(0,0,160,40);
   ctx.fillStyle=shell.visible?'#46bead':hp<=30?'#d93956':'#c55886';ctx.fillRect(3,3,154*hp/100,34);
   ctx.font='bold 26px system-ui';ctx.fillStyle='white';ctx.textAlign='center';ctx.fillText((shell.visible?'⬡ ':'♥ ')+hp,80,29);map.needsUpdate=true;
  }
 }
 return {frame(t,network,state,camera){
  frame(t,network,state,camera);
  sparks.visible=sparks.count>0;
  if(sparks.visible){sparks.instanceMatrix.needsUpdate=true;sparks.instanceColor.needsUpdate=true}
 },dispose(){
  sparks.dispose();sparks.geometry.dispose();sparks.material.dispose();
  for(const s of [...health.values(),...signs.values(),...pins.values(),...feedback.values()])s.material.map.dispose()
 }};
}
