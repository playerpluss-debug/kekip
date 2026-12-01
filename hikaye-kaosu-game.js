'use strict';
const active=()=>false,advance=()=>false,departed=()=>{},checkpoint=r=>({phase:r.phase}),restore=()=>false,view=()=>({phase:'lobby',sequence:0,round:0,deadline:null}),reset=r=>{r.phase='lobby';for(const p of r.players)p.ready=false};
module.exports={active,advance,departed,checkpoint,restore,view,reset};