// Equipment adapter for the approved Bamboo Fishing Rod asset.
// The city owns water coordinates; the offscreen avatar renderer owns the rod.
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {solveFishingElbow} from './avatar30-city-fishing.mjs?v=4';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
const phases=new Set(['cast','idle','reel','failed']);
export const BAMBOO_ROD=Object.freeze({
 id:'bamboo',asset:'./city-art/fishing/bamboo-rod.glb',float:'./city-art/fishing/bamboo-float.glb',
 grip:'grip',tip:'tip',reel:'rod_reel',
 guideNames:Object.freeze(Array.from({length:7},(_,i)=>'guide_'+String(i+1).padStart(2,'0'))),
 forwardAxis:Object.freeze([1,0,0]),reelAxis:Object.freeze([0,1,0]),
 // Artist calibration defaults; actual hands and reel need a visual check.
 scale:.72,reelRadius:.0475,reelFace:.045
});
export function fishingEquipmentFrame(state,{castRelease=.42,castDuration=263/30,reelDuration=69/30,failedDuration=83/30}={}){
 if(!state||!phases.has(state.phase)||!state.rodVisible)return {visible:false,line:false,reelAngle:0,waterProgress:0,leftGrip:0};
 const t=Math.max(0,Number.isFinite(state.time)?state.time:0),p=state.phase;
 const actualCast=Number.isFinite(state.castDuration)?state.castDuration:castDuration;
 const actualRelease=Number.isFinite(state.castRelease)?state.castRelease:castRelease;
 const release=clamp(actualRelease,.1,.9)*Math.max(.1,actualCast);
 const castProgress=smooth((t-release)/Math.max(.15,actualCast-release));
 const retrieve=p==='reel'?smooth(t/Math.max(.1,reelDuration)):p==='failed'?smooth(t/Math.max(.1,failedDuration)):0;
 return {visible:true,line:p!=='cast'||t>=release,waterProgress:p==='cast'?castProgress:1-retrieve,
 reelAngle:(p==='reel'?t*8:p==='failed'?t*3.2:p==='cast'?-castProgress*2*Math.PI:0),
 leftGrip:p==='idle'?1:p==='reel'?1:p==='failed'?1-smooth(t/Math.max(.1,failedDuration)):0};
}
// Screen-space line keeps the far end outside the actor's offscreen raster.
// Water contact is supplied by the city, not fabricated in avatar space.
export function fishingLinePoints(tip,water,{progress=1,sag=12,segments=20}={}){
 if(![tip,water].every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw Error('Invalid fishing endpoints');
 const n=clamp(Math.round(segments)||20,4,64),u=clamp(progress,0,1),end=tip.map((x,i)=>x+(water[i]-x)*u),drop=Math.max(0,Math.min(60,sag))*Math.sin(u*Math.PI/2);
 return Array.from({length:n+1},(_,i)=>{const f=i/n;return [tip[0]+(end[0]-tip[0])*f,tip[1]+(end[1]-tip[1])*f+4*drop*f*(1-f)];});
}
export function createFishingEquipment(actor,{rodScene,config=BAMBOO_ROD}={}){
 if(!actor?.avatar||!actor.model||!rodScene?.isObject3D)throw Error('Fishing equipment requires loaded rod and original actor');
 if(!Number.isFinite(config.scale)||config.scale<=0||config.scale>2)throw Error('Invalid rod scale');
 const rod=rodScene.clone(true),node=name=>rod.getObjectByName(name);
 const grip=node(config.grip),tip=node(config.tip),reel=node(config.reel),guides=config.guideNames.map(node);
 if(!grip||!tip||!reel||guides.some(g=>!g))throw Error('Missing fishing asset sockets');
 const wristR=actor.model.getObjectByName('wrist_R'),elbowR=actor.model.getObjectByName('elbow_R');
 const wristL=actor.model.getObjectByName('wrist_L'),elbowL=actor.model.getObjectByName('elbow_L'),shoulderL=actor.model.getObjectByName('shoulder_L');
 if([wristR,elbowR,wristL,elbowL,shoulderL].some(b=>!b?.isBone))throw Error('Fishing arm bones missing');
 const mount=new T.Group();mount.name='KEKIP_FishingEquipment';mount.add(rod);actor.avatar.add(mount);mount.visible=false;
 rod.scale.multiplyScalar(config.scale*(actor.modelHeight||1.75)/1.75);
 const restReel=reel.quaternion.clone(),saved=[],world=o=>o.getWorldPosition(new T.Vector3()),worldQ=o=>o.getWorldQuaternion(new T.Quaternion());
 const local=o=>actor.avatar.worldToLocal(world(o));
 const axis=new T.Vector3().fromArray(config.reelAxis).normalize();
 const lineGeometry=new T.BufferGeometry(),lineBuffer=new Float32Array((guides.length+1)*3);
 lineGeometry.setAttribute('position',new T.BufferAttribute(lineBuffer,3));
 const lineMaterial=new T.LineBasicMaterial({color:0xded4df,transparent:true,opacity:.7});
 const guideLine=new T.Line(lineGeometry,lineMaterial);guideLine.frustumCulled=false;guideLine.visible=false;actor.avatar.add(guideLine);
 let disposed=false;
 function restoreHands(){for(const [b,q] of saved)b.quaternion.copy(q);saved.length=0;actor.avatar.updateMatrixWorld(true);}
 function align(b,child,target,w){const start=world(b),now=world(child).sub(start).normalize(),goal=target.clone().sub(start).normalize();if(now.lengthSq()<.9||goal.lengthSq()<.9)return;const q=worldQ(b.parent).invert().multiply(new T.Quaternion().setFromUnitVectors(now,goal).multiply(worldQ(b)));b.quaternion.slerp(q.normalize(),w);b.updateWorldMatrix(false,true);}
 function hide(){mount.visible=false;guideLine.visible=false;}
 function update(state,{forward=null,profile={},gripWeight=1}={}){
  if(disposed)throw Error('Fishing equipment disposed');
  // Caller restores this hand overlay BEFORE replacing the base pose.
  if(saved.length)throw Error('Restore fishing hands before next pose');
  const frame=fishingEquipmentFrame(state,profile);
  if(!frame.visible){hide();return null;}
  if(!forward?.isVector3||forward.lengthSq()<.5)throw Error('Missing fishing facing');
  actor.avatar.updateMatrixWorld(true);
  const hand=world(wristR),arm=hand.clone().sub(world(elbowR)).normalize();
  const f=forward.clone().setY(0).normalize(),up=new T.Vector3(0,1,0);
  // Guide X axis follows the casting arm, with a stable fishing-ready
  // direction during waiting/reeling. Prevent backward-pointing idle rods.
  const ready=f.clone().addScaledVector(up,.25).normalize();
  const cast=state.phase==='cast';
  const x=cast?arm.clone().lerp(ready,.30).normalize():ready.clone().lerp(arm,.25).normalize();
  if(x.lengthSq()<.9)x.copy(ready);
  const y=up.clone().addScaledVector(x,-up.dot(x));
  if(y.lengthSq()<1e-6)y.copy(f).addScaledVector(x,-f.dot(x));
  if(y.lengthSq()<1e-6)y.set(1,0,0).addScaledVector(x,-x.x);
  y.normalize();const z=new T.Vector3().crossVectors(x,y).normalize();y.crossVectors(z,x).normalize();
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z));
  mount.quaternion.copy(worldQ(actor.avatar).invert().multiply(q));
  mount.position.copy(actor.avatar.worldToLocal(hand.clone()));mount.updateWorldMatrix(true,true);
  // Use the actual authored grip node, including any variant offset.
  mount.position.add(actor.avatar.worldToLocal(hand.clone()).sub(local(grip)));
  reel.quaternion.copy(restReel).multiply(new T.Quaternion().setFromAxisAngle(axis,frame.reelAngle));
  mount.visible=true;mount.updateWorldMatrix(true,true);
  const gripStrength=clamp(frame.leftGrip*gripWeight,0,1);
  // The reel face contact is an initial mesh-derived target, not a
  // hand-authored crank socket. Refine after visual review.
  if(gripStrength>0){
   const contact=new T.Vector3(config.reelRadius*.65,config.reelFace,0);
   reel.localToWorld(contact);
   const solved=solveFishingElbow(T,world(shoulderL),world(elbowL),world(wristL),contact,new T.Vector3(0,-1,0));
   saved.push([shoulderL,shoulderL.quaternion.clone()],[elbowL,elbowL.quaternion.clone()]);
   align(shoulderL,elbowL,solved.elbow,gripStrength);align(elbowL,wristL,solved.wrist,gripStrength);
  }
  // Draw the short line through actual guide sockets inside the avatar raster.
  const points=[local(reel),...guides.map(local)];
  points.forEach((v,i)=>v.toArray(lineBuffer,i*3));lineGeometry.attributes.position.needsUpdate=true;
  guideLine.visible=frame.line;
  return {frame,tipWorld:world(tip),gripWorld:world(grip),reelWorld:world(reel),leftWristWorld:world(wristL),rightWristWorld:world(wristR),gripError:world(grip).distanceTo(world(wristR))};
 }
 return Object.freeze({mount,update,restoreHands,hide,dispose(){if(disposed)return;restoreHands();mount.removeFromParent();guideLine.removeFromParent();lineGeometry.dispose();lineMaterial.dispose();disposed=true;}});
}
