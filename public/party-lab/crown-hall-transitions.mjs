// Presentation only: keep the authoritative simulation unchanged.
export function landingTransition(previous,player,t){
 if(player.status!=='active'||!player.grounded)return {landAt:null,air:null};
 const landAt=previous?.grounded===false&&previous.status==='active'?t:previous?.landAt??null;
 const age=landAt===null?Infinity:Math.max(0,t-landAt);
 return {landAt:age<180?landAt:null,air:age<180?{kind:'land',progress:age/180}:null};
}
export function glassSpectator(players,priorSlot){
 const active=players.filter(p=>p.status==='racing');
 return active.find(p=>p.slot===priorSlot)??active.sort((a,b)=>a.z-b.z||a.slot-b.slot)[0]??null;
}
