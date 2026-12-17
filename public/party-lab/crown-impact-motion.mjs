// Presentation-only motion sampled on the same authoritative contact beat as
// particles and labels. Never changes a pawn's network position or HP.
import {contactTime,hitKind} from './crown-contact-fx.mjs?v=impact2';
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const profiles=Object.freeze({
 guard:{clip:'guard',ms:600,recoil:.16,lift:0,pitch:.12,lean:.05},
 break:{clip:'shieldBreak',ms:760,recoil:.40,lift:.09,pitch:.30,lean:.13},
 frost:{clip:'shiver',ms:740,recoil:0,lift:0,pitch:.08,lean:.09},
 portal:{clip:'surprise',ms:650,recoil:0,lift:.15,pitch:.08,lean:.08},
 coins:{clip:'surprise',ms:560,recoil:0,lift:0,pitch:.10,lean:.08},
 blast:{clip:'blastRecoil',ms:880,recoil:.58,lift:.22,pitch:.42,lean:.19},
 pulse:{clip:'shockHit',ms:760,recoil:.38,lift:.12,pitch:.26,lean:.16},
 kick:{clip:'roll',ms:920,recoil:.26,lift:0,pitch:0,lean:0},
 crossing:{clip:'trapStagger',ms:670,recoil:.23,lift:.11,pitch:.24,lean:.12},
 hazard:{clip:'trapStagger',ms:790,recoil:.34,lift:.16,pitch:.32,lean:.18},
 trap:{clip:'trapStagger',ms:760,recoil:.31,lift:.09,pitch:.29,lean:.17},
 reborn:{clip:'rebirth',ms:850,recoil:0,lift:.18,pitch:.14,lean:0}
});
export function impactDirection(source,target){
 if(!source||!target)return null;
 const dx=target.x-source.x,dz=target.z-source.z,len=Math.hypot(dx,dz);
 return Number.isFinite(len)&&len>.001?{x:dx/len,z:dz/len}:null;
}
export function impactMotion(kind,elapsed,{damage=0,direction=null,secondary=false}={}){
 const p=Object.hasOwn(profiles,kind)?profiles[kind]:null;if(!p||!Number.isFinite(elapsed))return null;
 // A shield may be braced before contact, but no hit/recoil before the beat.
 const anticipate=kind==='guard'?140:0,duration=secondary&&kind==='kick'?720:p.ms;
 if(elapsed< -anticipate||elapsed>=duration)return null;
 const u=clamp(elapsed/duration),pre=elapsed<0;
 const peak=smooth(u/.13)*(1-smooth((u-.14)/.86));
 const settle=Math.sin(2*Math.PI*u)*Math.sin(Math.PI*u)*(1-u);
 const strength=kind==='guard'?.85:Math.max(.56,Math.min(1, .55+(Number.isFinite(damage)?damage:0)/55));
 let recoil=p.recoil*peak*strength,lift=p.lift*Math.sin(Math.PI*u)*strength,pitch=-p.pitch*peak*strength,lean=p.lean*settle*strength;
 let progress=u,clip=p.clip,brace=0;
 if(kind==='guard'){
  progress=pre?.26*smooth((elapsed+anticipate)/anticipate):.26+.74*u;
  brace=.60*(pre?smooth((elapsed+anticipate)/anticipate):1-smooth(u));
  pitch=pre?0:p.pitch*peak;
 }else if(kind==='kick'){
  // A primary knockback rolls on the existing displacement; a collateral
  // hit staggers in place instead of replaying a second full somersault.
  if(secondary){clip='trapStagger';recoil=.28*peak*strength;lift=.12*Math.sin(Math.PI*u);pitch=-.3*peak;lean=.2*settle;}
  else{const turn=smooth(u/.75),a=turn*Math.PI*2;pitch=turn<1?-a:0;lift=.56*(1-Math.cos(a))+.13*Math.sin(Math.PI*u);progress=clamp(u/.86);}
 }else if(kind==='frost'){
  lean=.055*Math.sin(u*32)*Math.sin(Math.PI*u);pitch=.10*peak;
 }else if(kind==='reborn'){
  pitch=.14*peak;lift=.18*Math.sin(Math.PI*u)**2;
 }
 const unit=direction&&impactDirection({x:0,z:0},direction);
 return {kind,clip,progress,stage:pre?'brace':u<.25?'contact':u<.65?'stagger':'recover',
  duration,recoil,lift,pitch,lean,brace,
  ...(unit?{recoilX:unit.x*recoil,recoilZ:unit.z*recoil,directional:true}:{})};
}
export function cardImpactMotion(cue,slot,elapsed,direction){
 const hit=cue?.impacts?.[slot];if(!hit)return null;
 const secondary=cue.id===16&&slot!==cue.target;
 return impactMotion(hitKind(cue.id,hit),elapsed-contactTime(cue.id,secondary),{damage:hit.damage,direction,secondary});
}
export function landingImpactKind(hit){
 if(!hit)return null;
 if(hit.reborn)return 'reborn';
 if(hit.blocked)return 'guard';
 if(!hit.damage)return null;
 const contact=[...(hit.contacts??[])].reverse().find(c=>!c.blocked&&c.damage>0);
 return contact?.kind==='mine'?'blast':contact?.kind==='snare'?'trap':Object.hasOwn(profiles,contact?.kind)?contact.kind:'trap';
}
export function landingImpactMotion(hit,elapsed,direction){
 return impactMotion(landingImpactKind(hit),elapsed,{damage:hit?.damage,direction});
}

// One contact sound per rendering beat, not one sound per target. Prefer
// damage over a simultaneous blocked hit, with special outcomes first.
export function impactSound(kinds,{secondary=false}={}){
 const set=new Set(kinds??[]);
 for(const [kind,sound] of [['reborn','recover'],['break','shatter']])if(set.has(kind))return sound;
 if(secondary&&set.has('kick'))return 'ricochet';
 for(const [kind,sound] of [['blast','impactBlast'],['pulse','impactPulse'],['kick','impactKick'],['hazard','impactTrap'],['trap','impactTrap'],['crossing','impactTrap'],['frost','impactFrost'],['portal','passage'],['coins','gain'],['guard','deflect']])if(set.has(kind))return sound;
 return null;
}
