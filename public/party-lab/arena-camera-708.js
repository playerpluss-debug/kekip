'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ArenaCamera708=api;})(globalThis,()=>{
const enabled=map=>map?.id==='arena_championship';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
function create(){let shot=null,seen=null;
function start(map,board,player,t,{reduced=false,overview=false,baseZoom=1}={}){if(!enabled(map)||!player||!Number.isFinite(t)||!['lobby','summary'].includes(board?.phase))return false;const key=board.phase+':'+(board.round||0);if(seen===key)return false;seen=key;if(reduced||overview||player.state?.holding||player.state?.effect)return false;const stage=map.zones.find(z=>z.id==='stage');if(!stage)return false;shot={start:t,duration:board.phase==='summary'?1550:1100,x:stage.x+stage.w/2,y:stage.y+stage.h*.55,zoom:clamp(baseZoom*.78,.7,1.6),phase:board.phase};return true;}
function frame(t,player,input,{reduced=false,overview=false,baseZoom=1}={}){if(!shot)return null;if(!player||!Number.isFinite(t)||reduced||overview||input?.x||input?.y||input?.run||player.state?.holding||player.state?.effect){shot=null;return null;}const u=clamp((t-shot.start)/shot.duration,0,1);if(u>=1){shot=null;return null;}const blend=ease((u-.28)/.72);return {x:shot.x+(player.x-shot.x)*blend,y:shot.y+(player.y-65-shot.y)*blend,zoom:shot.zoom+(baseZoom-shot.zoom)*blend,phase:shot.phase};}
return {start,frame,cancel(){shot=null;},reset(){shot=null;seen=null;},active:()=>!!shot};}
return Object.freeze({enabled,create});
});
