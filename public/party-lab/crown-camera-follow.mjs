// KEKIPOLY-only camera ownership policy. No player, economy or network mutation.
const board=(s)=>!!s?.economy?.branching&&!s.opening&&s.phase!=='finished'&&s.phase!=='minigame-pending';
export function cameraFollowContext(s){
 if(!board(s))return null;
 return [s.id??s.matchId,s.turn,s.activeSlot,s.phase].join(':');
}
// Looking at the map during someone else's turn is deliberate. Keep that
// view through rival rolls, landings and subsequent rival turns. Return to
// automatic follow on the local player's next turn, reconnect or hall exit.
export function nextFollowMode(previous,next,mode,wasConnected=true,{dragging=false}={}){
 if(!next?.economy?.branching)return mode;
 const key=cameraFollowContext(next);
 if(!key)return mode;
 const prior=cameraFollowContext(previous);
 if(!wasConnected||!prior)return 'active';
 if(dragging||key===prior)return mode;
 if(mode!=='active'&&next.activeSlot!==next.you)return mode;
 return 'active';
}
export function liveFollowMode(s,mode,{route=false,manualAge=Infinity,dragging=false}={}){
 if(!board(s)||route||dragging||mode==='active')return mode;
 if(s.phase==='moving'&&s.activeSlot===s.you&&manualAge>=1250)return 'active';
 return mode;
}
// Permit a short camera handoff at idle/roll/arrival; never sacrifice
// visibility of a walking pawn to a cinematic transition.
export function shouldRescueFollow({visible,phase,age,reduced=false}={}){
 if(visible)return false;
 return reduced||phase==='walk'||phase==='fork'||!Number.isFinite(age)||age>=360;
}
// Clip-space test includes head and feet, not just the pawn center. The
// margins leave space for the HUD and avoid repeated rescue at screen edges.
export function insideFollowFrame(head,feet){
 return [head,feet].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Math.abs(p.x)<=.80&&p.y>=-.76&&p.y<=.78&&p.z>=-1&&p.z<=1);
}
