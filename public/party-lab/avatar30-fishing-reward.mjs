// Presentation only. Catch result comes from the game, never this clock.
export function createFishingPresentation(profiles,{displaySeconds=3,castSeconds=1.65,castSourceEnd=2.7,disappointedSeconds=2.4,victorySeconds=2.2}={}){
 const duration=k=>{const d=profiles?.[k]?.duration;if(!Number.isFinite(d)||d<=0)throw Error('Missing clip '+k);return d;};
 const castEnd=Math.min(duration('cast'),Math.max(.1,castSourceEnd));
 const lengths={cast:Math.min(castEnd,Math.max(.1,castSeconds)),reel:duration('reel'),failed:duration('failed'),disappointed:Math.max(.5,Math.min(5,disappointedSeconds)),victory:Math.min(duration('victory'),Math.max(.1,victorySeconds)),display:Math.max(.5,Math.min(15,displaySeconds))};duration('idle');
 if(Object.values(lengths).some(v=>!Number.isFinite(v)))throw Error('Invalid presentation timing');
 let phase='ready',time=0,fish=null,serial=0,resultKind=null;
 const enter=k=>{phase=k;time=0;};
 function start(){if(phase!=='ready'&&phase!=='done')return false;fish=null;resultKind=null;serial++;enter('cast');return true;}
 function resolve(result){if(phase!=='idle'||typeof result?.success!=='boolean')return false;if(result.success&&(!result.fish||typeof result.fish.id!=='string'||!result.fish.id||!Number.isFinite(result.fish.lengthCm)||result.fish.lengthCm<=0))return false;resultKind=result.success?'success':'escaped';fish=result.success?Object.freeze({...result.fish}):null;enter(result.success?'reel':'failed');return true;}
 function update(dt){if(!Number.isFinite(dt)||dt<0)throw Error('Invalid fishing delta');let remain=Math.min(dt,.1);while(remain>1e-9){if(phase==='ready'||phase==='done')break;if(phase==='idle'){time+=remain;break;}const left=Math.max(0,lengths[phase]-time),step=Math.min(left,remain);time+=step;remain-=step;if(time+1e-9>=lengths[phase])enter(({cast:'idle',reel:'victory',victory:'display',display:'done',failed:'disappointed',disappointed:'done'})[phase]);else break;}return snapshot();}
 function snapshot(){const clip=['cast','idle','reel','failed','victory'].includes(phase)?phase:null;return Object.freeze({serial,phase,time,clip,clipTime:phase==='idle'?time%duration('idle'):phase==='cast'?time/lengths.cast*castEnd:phase==='victory'?time/lengths.victory*duration('victory'):time,castDuration:lengths.cast,castRelease:Math.min(.9,1.9/castEnd),phaseDuration:lengths[phase]??null,resultKind,rodVisible:['cast','idle','reel','failed'].includes(phase),fishVisible:phase==='display',fish:phase==='display'?fish:null,rewardFish:resultKind==='success'&&['display','done'].includes(phase)?fish:null,faceCamera:phase==='display'});}
 function cancel(){fish=null;resultKind=null;enter('ready');}
 return Object.freeze({start,resolve,update,snapshot,cancel});
}
// Compute display targets from shoulder geometry in world-space metres. The
// visual length is capped to arm reach, without changing catch statistics.
export function fishDisplayTargets({left,right,forward,leftReach,rightReach,lengthCm}){
 const valid=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>{const n=norm(a);if(n<1e-6)throw Error('Invalid display basis');return mul(a,1/n);};
 if(![left,right,forward].every(valid)||![leftReach,rightReach,lengthCm].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid display inputs');
 const lateral=unit(sub(right,left)),f=unit(sub(forward,mul(lateral,dot(forward,lateral)))),up=unit([f[1]*lateral[2]-f[2]*lateral[1],f[2]*lateral[0]-f[0]*lateral[2],f[0]*lateral[1]-f[1]*lateral[0]]);if(Math.abs(up[1])<.5)throw Error('Invalid upright display basis');const vertical=up[1]<0?mul(up,-1):up;
 const span=norm(sub(right,left)),reach=Math.min(leftReach,rightReach),mid=mul(add(left,right),.5),visualLength=Math.min(Math.max(lengthCm/100,span*.8),span+reach*.65),halfGrip=Math.min(visualLength*.32,span*.5+reach*.2);
 // Move closer to the shoulder centre if a short-limbed rig cannot reach.
 for(let i=0;i<12;i++){const factor=1-i*.06,center=add(add(mid,mul(f,reach*.55*factor)),mul(vertical,-reach*.30*factor)),l=add(center,mul(lateral,-halfGrip)),r=add(center,mul(lateral,halfGrip));if(norm(sub(l,left))<=leftReach*.95&&norm(sub(r,right))<=rightReach*.95)return {center,left:l,right:r,lateral,forward:f,visualLength,lengthCm};}
 throw Error('Fish grip out of reach');
}
