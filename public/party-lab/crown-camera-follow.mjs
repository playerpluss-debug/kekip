// KEKIPOLY-only camera ownership policy. No player, economy or network mutation.
const board=(s)=>!!s?.economy?.branching&&!s.opening&&s.phase!=='finished'&&s.phase!=='minigame-pending';
export function cameraFollowContext(s){
 if(!board(s))return null;
 return [s.id??s.matchId,s.turn,s.activeSlot,s.phase].join(':');
}
// Manual inspection persists while the board is idle. A new turn, roll,
// arrival, or return from a hall takes ownership back. During a moving turn
// (outside the fork) manual orbit is transient rather than permanently off.
export function nextFollowMode(previous,next,mode,wasConnected=true){
 if(!next?.economy?.branching)return mode;
 const key=cameraFollowContext(next);
 if(!key)return mode;
 if(!wasConnected||cameraFollowContext(previous)!==key)return 'active';
 return mode;
}
export function liveFollowMode(s,mode,{route=false,manualAge=Infinity,visible=true}={}){
 if(!board(s)||route)return mode;
 if(s.phase==='moving'){
  if(mode==='active')return mode;
  if(manualAge>=1250||!visible)return 'active';
 }
 return mode;
}
// Clip-space test includes head and feet, not just the pawn center. The
// margins leave space for the HUD and avoid repeated rescue at screen edges.
export function insideFollowFrame(head,feet){
 return [head,feet].every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)&&Math.abs(p.x)<=.80&&p.y>=-.76&&p.y<=.78&&p.z>=-1&&p.z<=1);
}
