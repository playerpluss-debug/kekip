/* 19.6.3 — Bounded remote interpolation and shared basic avatar frame cache. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityMotionView=api;})(globalThis,()=>{
 function createView(){
  const actors=new Map();let scene=null,self=null;
  function clear(){actors.clear();scene=self=null;}
  function accept(state){
   if(scene!==state.scene||self!==state.self){clear();scene=state.scene;self=state.self;}
   const ids=new Set();
   for(const p of state.players){if(p.id===self)continue;ids.add(p.id);let a=actors.get(p.id);if(!a){a={id:'@remote:'+p.id,kind:'remoteActor',x:p.x,y:p.y,state:p};actors.set(p.id,a);}a.state=p;}
   for(const id of actors.keys())if(!ids.has(id))actors.delete(id);
  }
  function step(dt,world){
   const k=1-Math.exp(-Math.max(0,Math.min(.05,dt))*20);
   for(const a of actors.values()){
    const p=a.state,dx=p.x-a.x,dy=p.y-a.y;
    if(Math.hypot(dx,dy)>1.5){if(world.free(p.x,p.y)){a.x=p.x;a.y=p.y;}}
    else world.move(a,dx*k,dy*k);
   }
   return [...actors.values()];
  }
  return {accept,step,clear};
 }
 function reconcile(p,target,world,dt,moving){
  const dx=target.x-p.x,dy=target.y-p.y,d=Math.hypot(dx,dy);
  if(d>1.25){if(world.free(target.x,target.y)){p.x=target.x;p.y=target.y;}return;}
  const keep=moving?.20:0;if(d<=keep)return;
  const k=(1-Math.exp(-Math.max(0,Math.min(.05,dt))*18))*(d-keep)/d;
  world.move(p,dx*k,dy*k);
 }
 function frameKey(a){
  const ch=a.character==='golge'?'golge':'gece',dir=['front','back','left','right'].includes(a.dir)?a.dir:'front',mode=['walk','run'].includes(a.mode)?a.mode:'idle';
  const phase=mode==='idle'?0:Math.floor((((Number(a.phase)||0)%1+1)%1)*8)%8;
  return {ch,dir,mode,phase,key:[ch,dir,mode,phase].join(':')};
 }
 return {createView,reconcile,frameKey};
});
