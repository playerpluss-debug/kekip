// Fixed upper bounds: two traps and one guard per seat, one shared material per effect.
export function combat(T,root,geos,nodes,still){
 const mint=new T.MeshBasicMaterial({color:'#81f7d3',transparent:true,opacity:.24,depthWrite:false});
 const red=new T.MeshStandardMaterial({color:'#d33365',emissive:'#7e1031',roughness:.25});
 const gold=new T.MeshStandardMaterial({color:'#ffc169',emissive:'#713738'});
 const create=(geo,mat)=>{const o=new T.Mesh(geo,mat);o.visible=false;root.add(o);return o};
 const mines=Array.from({length:16},()=>[create(geos.ring,red),create(geos.gem,gold)]);
 const guards=Array.from({length:8},()=>create(geos.orb,mint));
 const health=new Map();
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
 function frame(t,network,state){
  const e=state.economy,visible=state.connected&&e?.branching&&!state.opening&&state.phase!=='finished';
  const a=still?0:t*.002;
  mines.forEach(([ring,gem],i)=>{
   const trap=e?.traps?.[i],n=trap&&nodes[trap.node-1];
   ring.visible=gem.visible=!!(visible&&n);if(!ring.visible)return;
   ring.position.set(n.x,n.y+.11,n.z);ring.rotation.x=Math.PI/2;ring.scale.setScalar(.91);
   gem.position.set(n.x+.77,n.y+.48+.07*Math.sin(a),n.z);gem.rotation.y=a;
   gem.geometry=trap.kind===11?geos.gem:geos.spire;gem.scale.set(.38,.63,.38);
  });
  hud??=globalThis.document?.querySelector('.kp-live-hud');
  const id=hud?.dataset?.aim,owner=e?.players?.find(q=>q.slot===state.you);
  const aim=visible&&id&&!hud.hidden&&state.activeSlot===state.you&&owner?.targets?.[id];
  const cue=state.cardCue,u=cue?(t-cue.start)/1200:-1;
  for(const ring of targets)ring.visible=false;
  for(const ring of echoes)ring.visible=false;
  for(const shell of guards)shell.visible=false;
  for(const label of health.values())label.visible=false;
  for(const p of e?.players??[]){
   const pawn=network?.getPawn(p.slot),shell=guards[p.slot],show=visible&&pawn;
   const hit=cue?.impacts?.[p.slot],mark=targets[p.slot],wave=echoes[p.slot];
   if(show&&aim&&aim.includes(p.slot)){
    mark.visible=true;mark.position.copy(pawn.position);mark.position.y+=.12;
    mark.rotation.x=Math.PI/2;mark.scale.setScalar(.78+.065*Math.sin(a*2));
   }
   if(show&&hit&&!still&&u>=.62&&u<1){
    const f=(u-.62)/.38;
    wave.visible=true;wave.material=hit.blocked||hit.reborn?gold:red;
    wave.position.copy(pawn.position);wave.position.y+=hit.reborn?2*(1-f):.58+f;
    wave.rotation.x=Math.PI/2+f*.35;wave.scale.set(.35+f,.35+f,2*(1-f));
   }
   const delayed=hit&&!still&&u>=0&&u<.62;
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
 return {frame,dispose(){for(const s of health.values())s.material.map.dispose()}};
}
