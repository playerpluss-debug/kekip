// City-only additive pose. Time is measured at raster misses, not input ticks.
const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x));
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
const ease=(from,to,rate,dt)=>from+(to-from)*(-Math.expm1(-rate*dt));
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};

export function glance(origin,others,yaw){
 let best=9,angle=0;
 for(const other of others){
  const dx=other.x-origin.x,dy=other.y-origin.y,d=dx*dx+dy*dy;
  if(d<.09||d>=best)continue;
  // Match the isometric floor and foreshortening used by the city camera.
  const delta=wrap(Math.atan2(dx-dy,(dx+dy)*.5/.28)-yaw);
  if(Math.abs(delta)>1.45)continue;
  angle=clamp(delta,.52)*smooth((9-d)/3);
  best=d;
 }
 return angle;
}

export function advance(s,env,yaw,mode,gece){
 const dt=env.time-s.time;
 if(!(dt>=0&&dt<.45))Object.assign(s,{time:env.time,yaw,age:0,lean:0,bank:0,look:0,rain:0,speed:0,brake:0});
 const elapsed=env.time-s.time;
 const speed=mode==='run'?1:mode==='walk' ? .44 : 0;
 const turn=elapsed>0?wrap(yaw-s.yaw)/elapsed:0;
 // Preserve a short counter-rotation as the stride ends. Analytic decay
 // avoids a frame-rate dependent spring and never offsets the planted feet.
 if(!speed&&s.speed)s.brake=s.lean;
 if(speed)s.brake=0;
 s.speed=speed;
 s.age=speed?0:s.age+elapsed;
 s.settle=s.brake*Math.sin(14*s.age)*Math.exp(-6.6*s.age);
 s.time=env.time;s.yaw=yaw;
 s.bank=ease(s.bank,speed*clamp(turn/6,1),10,elapsed);
 s.lean=ease(s.lean,speed,speed?7:11,elapsed);
 s.rain=ease(s.rain,env.weather.rain||0,4,elapsed);
 const beat=s.age%(gece?6.4:7.8);
 const attention=smooth((beat-.45)/.55)*smooth((3.45-beat)/.85);
 const gaze=attention?glance(env.origin,env.others,yaw):0;
 s.look=ease(s.look,gaze*attention,gece?8:6,elapsed);
 s.breath=Math.sin(env.time*(gece?1.85:1.56))*smooth(s.age/.55);
 return s;
}

const bones=['spine','chest','neck','head','shoulder_L','shoulder_R'];
const poses=new WeakMap();
export function renderPose(T,rig,env,yaw,frame,render){
 const anim=frame?.animation;
 if(!env?.motion||!anim||anim.action||frame.mixamoTurn?.kind||
    !['idle','walk','run'].includes(anim.mode)||!(rig.geceGLB||rig.golgeGLB)){
  const pose=poses.get(rig);
  if(pose)pose.time=NaN;
  return render();
 }
 let s=poses.get(rig);
 if(!s){
  const nodes=bones.map(name=>rig.model.getObjectByName(name));
  if(!nodes.every(n=>n?.isBone))return render();
  s={nodes,base:nodes.map(n=>n.quaternion.clone()),q:new T.Quaternion(),e:new T.Euler()};
  poses.set(rig,s);
 }
 const {lean,bank,look,rain,breath,settle}=advance(s,env,yaw,anim.mode,rig.geceGLB);
 const tilt=rig.geceGLB ? .17 : .08;
 const lift=.014*breath+.044*rain+.065*settle;
 for(let i=0;i<bones.length;i++)s.base[i].copy(s.nodes[i].quaternion);
 function rotate(i,x,y,z){
  s.q.setFromEuler(s.e.set(x,y,z,'YXZ'));
  s.nodes[i].quaternion.multiply(s.q);
 }
 try{
  rotate(0,.064*lean+.082*settle,0,-.076*bank);
  rotate(1,.032*lean-.012*breath+.036*rain,.14*look+.045*bank,-.046*bank);
  rotate(2,-.052*lean+.065*rain,.42*look+.11*bank,.041*bank);
  rotate(3,-.035*lean-.059*settle+.009*breath+.043*rain,.44*look+.092*bank,tilt*look+.034*bank);
  rotate(4,0,0,-lift);
  rotate(5,0,0,lift);
  return render();
 }finally{
  // Clip blends, shop previews and attachment probes must see the original rig.
  for(let i=0;i<bones.length;i++)s.nodes[i].quaternion.copy(s.base[i]);
  s.nodes[0].updateWorldMatrix(true,true);
 }
}
