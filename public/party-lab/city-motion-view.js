/* 19.6.3 — Bounded remote interpolation and shared basic avatar frame cache. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityMotionView=api;})(globalThis,()=>{
 function createView(avatarAPI=null){
  const actors=new Map();let scene=null,self=null;
  function clear(){actors.clear();scene=self=null;}
  function accept(state){
   if(scene!==state.scene||self!==state.self){clear();scene=state.scene;self=state.self;}
   const ids=new Set();
   for(const p of state.players){if(p.id===self)continue;ids.add(p.id);let a=actors.get(p.id);if(!a){a={id:'@remote:'+p.id,kind:'remoteActor',x:p.x,y:p.y,state:p};actors.set(p.id,a);}a.state=p;const j=p.jump;if(j&&Number.isSafeInteger(j.id)&&j.id>0&&['idle','walk','run'].includes(j.variant)&&Number.isFinite(j.age)&&j.age>=0&&j.age<1.02&&!p.seat&&!p.fishing){const old=a.jumpClock;a.jumpClock={id:j.id,variant:j.variant,age:old?.id===j.id?Math.max(old.age,j.age):j.age};}else a.jumpClock=null;}
   for(const id of actors.keys())if(!ids.has(id))actors.delete(id);
  }
  function step(dt,world){
   const k=1-Math.exp(-Math.max(0,Math.min(.125,dt))*20);
   for(const a of actors.values()){
    const p=a.state,dx=p.x-a.x,dy=p.y-a.y,ox=a.x,oy=a.y;let snapped=false;
    if(Math.hypot(dx,dy)>1.5){if(world.free(p.x,p.y)){a.x=p.x;a.y=p.y;snapped=true;}}
    else if(k>0&&(dx!==0||dy!==0))world.move(a,dx*k,dy*k);
    // Native pose clock is independent of interpolation speed and the legacy sprite's reversed angle.
    const mode=['walk','run'].includes(p.mode)&&!p.seat&&!p.fishing&&!p.emote?p.mode:'idle';
    const legacyYaw=Number.isFinite(p.avatar22?.angle)?-p.avatar22.angle:0;
    const target=Number.isFinite(p.emote?.yaw)?p.emote.yaw:Number.isFinite(p.yaw)?p.yaw:legacyYaw;
    const elapsed=Math.max(0,Math.min(.125,dt)),old=a.nativeMotion;
    const delta=old?Math.atan2(Math.sin(target-old.yaw),Math.cos(target-old.yaw)):0;
    const yaw=!old||snapped||p.emote?target:old.yaw+Math.sign(delta)*Math.min(Math.abs(delta),elapsed*14);
    let phase=old?.phase??(Number(p.phase)||0);
    if(mode!=='idle'){if(!old||snapped||old.mode==='idle')phase=Number(p.phase)||0;else phase=(phase+elapsed/(mode==='run'?.82:1.12))%1;}
    if(a.jumpClock)a.jumpClock.age+=elapsed;const jump=a.jumpClock&&a.jumpClock.age<1.02?{...a.jumpClock}:null;
    a.nativeMotion={yaw,phase,mode,time:(old?.time??0)+elapsed,dt:elapsed,jump};
    if(avatarAPI){const net=p.avatar22,valid=net&&['front','front-left','left','back-left','back','back-right','right','front-right'].includes(net.dir)&&[net.angle,net.phase,net.walk,net.run].every(Number.isFinite)&&net.phase>=0&&net.phase<1&&net.walk>=0&&net.run>=0&&net.walk+net.run<=1.000001;
     const start=!a.motion22||snapped;
     if(start)a.motion22=valid?{...net,mode:p.mode}:null;
     if(!start){
      let screenDx=0,screenDy=0;
      if(a.x!==ox||a.y!==oy){const origin=world.project(ox,oy),end=world.project(a.x,a.y);screenDx=end.x-origin.x;screenDy=end.y-origin.y;}
      a.motion22=avatarAPI.advance(a.motion22,{dx:screenDx,dy:screenDy,dt,run:p.mode==='run'});
     }
     if(start&&!a.motion22)a.motion22=avatarAPI.advance(null,{dt});
    }
   }
   return [...actors.values()];
  }
  return {accept,step,clear};
 }
 // Retain nearby loaded actors until a materially closer candidate appears.
 // Candidates outside the padded viewport do not consume native model slots.
 function chooseNativeRemotes(actors,position,previous,visible,limit=2,island=false){
  const candidates=[];
  for(const a of actors){
   if(!a.motion22||!visible(a))continue;
   const distance=Math.hypot(a.x-position.x,a.y-position.y);
   if(!Number.isFinite(distance))continue;
   candidates.push({a,distance,priority:distance-(previous.has(a.id)?1.5:0)});
  }
  candidates.sort((a,b)=>a.priority-b.priority||a.distance-b.distance||a.a.id.localeCompare(b.a.id));
  return candidates.slice(0,Math.max(0,Math.min(island?7:2,limit))).map(v=>v.a);
 }
 // Only schedule one heavy native remote model at a time, after the
 // local character has actually reached the screen. 2D remotes stay visible.
 function nextNativeRemote(candidates,started,status,localVisible){
  if(!localVisible||candidates.some(a=>started.has(a.id)&&status(a.id)==='loading'))return null;
  return candidates.find(a=>!started.has(a.id))||null;
 }
 function reconcile(p,target,world,dt,moving,age=0,ackDelay=0){
  // A stale sample cannot establish a teleport while input is held.
  if(moving&&age>250)return;
  const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
  if(d>1.25){if(world.free(target.x,target.y)){p.x=target.x;p.y=target.y;}return;}
  // Input acknowledgement includes server scheduling. Bound the extra
  // prediction window and converge without a dead zone when stopped.
  const lead=target.mode==='idle'?0:Math.min(100,Math.max(0,ackDelay)*.5);
  const keep=moving?.20+Math.min(.35+lead*.003,(Math.max(0,age)+lead)*.001*(target.mode==="run"?4.2:2.45)):0;if(d<=keep)return;
  const k=(1-Math.exp(-Math.max(0,Math.min(.125,dt))*18))*(d-keep)/d;
  world.move(p,dx*k,dy*k);
 }
 function frameKey(a){
  const ch=a.character==='golge'?'golge':'gece',dir=['front','back','left','right'].includes(a.dir)?a.dir:'front',mode=['walk','run'].includes(a.mode)?a.mode:'idle';
  const phase=mode==='idle'?0:Math.floor((((Number(a.phase)||0)%1+1)%1)*8)%8;
  return {ch,dir,mode,phase,key:[ch,dir,mode,phase].join(':')};
 }
 return {createView,reconcile,frameKey,chooseNativeRemotes,nextNativeRemote};
});
