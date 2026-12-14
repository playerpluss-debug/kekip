// Stable roster formation. No gameplay coordinates or authority are altered.
export function seatOffsets(slots){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid board roster');
 const sorted=[...slots].sort((a,b)=>a-b),n=sorted.length,radius=Math.max(.65,.90/(2*Math.sin(Math.PI/n)));
 return Object.fromEntries(sorted.map((slot,i)=>{const a=i*2*Math.PI/n;return [slot,{x:Math.cos(a)*radius,z:Math.sin(a)*radius}]}));
}
// Keep idle animation work bounded without skipping movement or idle/run transitions.
export function poseSchedule(previous,{time,mode,slot,count}){
 const idleInterval=count>4?100:1000/15;
 if(!previous)return {time,mode,dt:0};
 const delta=Math.max(0,time-previous.time);
 if(mode==='idle'&&previous.mode==='idle'&&delta<idleInterval)return null;
 return {time,mode,dt:Math.min(.1,delta/1000)};
}

// Camera choices are presentation only; active player positions stay server-owned.
export function followSlot(state,mode){
 if(!state||mode==='off'||state.phase==='finished'||state.opening)return null;
 if(mode==='self')return state.you;
 return state.motion?.slot??state.activeSlot??state.you;
}
// Repeated board snapshots must not restart the victory animation.
export function finalGesture(state,slot,now,startedAt){
 if(state.phase!=='finished'||!Array.isArray(state.standings)||!Number.isFinite(startedAt))return null;
 const winner=state.standings.some(p=>p.slot===slot&&p.rank===1);
 return {kind:winner?'dance':'clap',age:Math.max(0,(now-startedAt)/1000)%(winner?4.8:2.4)};
}
