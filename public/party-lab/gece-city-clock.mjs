// V81: translate the existing city's authoritative motion clock into GLB clip inputs.
// No second movement controller, no second physics root, no network protocol changes.
import {JUMP,SEAT,FISH,EMOTES} from './avatar30-motion.mjs';
const cycle=Object.freeze({idle:7,walk:.96,run:.68,seated:4.2,carry:4.2,wait:4.2});
const wrap=x=>((x%1)+1)%1;
const clamp=x=>Math.max(0,Math.min(1,x));
export function cityFrameToGece(frame,dt=0){
 const a=frame?.animation;
 if(!a||![frame.yaw,a.time,a.actionTime,a.gaitPhase,dt].every(Number.isFinite)||dt<0)throw new TypeError('Missing authoritative animation clock');
 let action=a.mode==='walk'||a.mode==='run'?a.mode:'idle',phase=action==='idle'?wrap(a.time/cycle.idle):wrap(a.gaitPhase);
 const k=a.action,t=a.actionTime;
 if(k==='jump'){action=a.jumpVariant==='run'?'runJump':'jump';phase=clamp(t/JUMP.duration);}
 else if(k==='sitting'||k==='standing'){action=k==='sitting'?'sit':'stand';phase=clamp(t/SEAT.duration);}
 else if(k==='seated'||k==='carry'||k==='wait'){action=k;phase=wrap(t/cycle[k]);}
 else if(k==='cast'||k==='reel'||k==='catch'||k==='bite'){action=k==='catch'?'fishEnd':k==='bite'?'wait':k;phase=clamp(t/FISH[k]);}
 else if(Object.hasOwn(EMOTES,k)){action=k;phase=clamp(t/EMOTES[k]);}
 return Object.freeze({action,yaw:frame.yaw,phase,faceTime:a.time,dt:Math.min(.1,dt)});
}
