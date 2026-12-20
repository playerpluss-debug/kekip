// Local-city secondary hair movement. Authored vertex positions and face bones
// stay unchanged. Small shader-only offsets are restricted to loose lengths.
const PROFILES=Object.freeze({
 longNatural:Object.freeze({rootY:1.08,tipY:.66,side:.025,back:.025,pony:false}),
 ponyNatural:Object.freeze({rootY:1.10,tipY:.78,side:.037,back:.033,pony:true})
});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function createHairMotionState(style){
 const p=PROFILES[style];if(!p)return null;
 let x=0,z=0,lastTime=null,lastYaw=null;
 return Object.freeze({profile:p,step({time,yaw=0,mode='idle',action=null,phase=0,breeze=0}={}){
  if(!Number.isFinite(time)||!Number.isFinite(yaw))return {x,z};
  const gap=lastTime===null?0:time-lastTime;
  if(gap<0||gap>.45){x=0;z=0;lastYaw=null;}
  const dt=clamp(gap,0,.10);
  const turn=lastYaw===null||dt<=0?0:Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw))/dt;
  const gain=action==='jump'?.8:action?0:mode==='run'?1:mode==='walk'?.5:0;
  const cycle=Number.isFinite(phase)?phase*2*Math.PI:0;
  const drift=!action&&Number.isFinite(breeze)?clamp(breeze,-1,1)*(.45-.26*gain):0;
  const targetX=p.side*clamp(gain*Math.sin(cycle)-.055*turn+drift*Math.cos(yaw),-1,1);
  const targetZ=p.back*(drift*Math.sin(yaw)-gain*(.55+.35*Math.cos(cycle)));
  const blend=1-Math.exp(-dt*10);
  x+=(targetX-x)*blend;z+=(targetZ-z)*blend;
  if(Math.abs(x)<.0003&&Math.abs(targetX)<.0003)x=0;
  if(Math.abs(z)<.0003&&Math.abs(targetZ)<.0003)z=0;
  lastTime=time;lastYaw=yaw;return {x,z};
 },reset(){x=0;z=0;lastTime=null;lastYaw=null;}});
}
export function attachCityHairMotion(group,style){
 const state=createHairMotionState(style),uniforms=[];
 const seen=new Set();
 group?.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   if(!m||seen.has(m))continue;seen.add(m);
   // The city rain pass must not clone custom shader materials.
   m.userData.kekipCityHair=true;
   if(!state||!m.isMeshStandardMaterial)continue;
   const p=state.profile,u={hairSwingX:{value:0},hairSwingZ:{value:0},hairSwingRoot:{value:p.rootY},hairSwingTip:{value:p.tipY},hairSwingPony:{value:p.pony?1:0}};
   uniforms.push(u);
   const prev=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.onBeforeCompile=function(shader,renderer){
    prev?.call(this,shader,renderer);Object.assign(shader.uniforms,u);
    shader.vertexShader='uniform float hairSwingX;\nuniform float hairSwingZ;\nuniform float hairSwingRoot;\nuniform float hairSwingTip;\nuniform float hairSwingPony;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 float kekipHairWeight = 1.0 - smoothstep(hairSwingTip, hairSwingRoot, position.y);
 kekipHairWeight *= kekipHairWeight;
 if(hairSwingPony > 0.5) kekipHairWeight *= 1.0 - smoothstep(-0.28,-0.16,position.z);
 transformed.x += hairSwingX * kekipHairWeight;
 transformed.z += hairSwingZ * kekipHairWeight;
 `);
   };
   m.customProgramCacheKey=()=>key+'|kekip-city-hair-motion-v1';
   m.needsUpdate=true;
  }
 });
 return Object.freeze({update(frame){
  if(!state)return;const value=state.step(frame);
  for(const u of uniforms){u.hairSwingX.value=value.x;u.hairSwingZ.value=value.z;}
 },reset(){state?.reset();for(const u of uniforms){u.hairSwingX.value=0;u.hairSwingZ.value=0;}}});
}
