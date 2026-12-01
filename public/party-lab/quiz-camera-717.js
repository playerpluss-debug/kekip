'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.QuizCamera717=api;})(globalThis,()=>{
const enabled=map=>map?.id==='late_answer_studio',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
function create(){let shot=null,seen=null;
function start(map,b,player,t,{reduced=false,overview=false,baseZoom=1,input=null}={}){if(!enabled(map)||!player||!Number.isFinite(t)||!['lobby','turn_ready','summary'].includes(b?.phase)){shot=null;return false;}const key=b.phase+':'+(b.turn||0)+':'+(b.sequence||0);if(key===seen)return false;seen=key;shot=null;if(reduced||overview||input?.x||input?.y||input?.run||player.state?.holding||player.state?.effect)return false;
const stage=map.zones.find(z=>z.id==='stage'),contest=map.zones.find(z=>z.id==='teamA'),reader=map.zones.find(z=>z.id==='teamB');if(!stage||!contest||!reader)return false;const center=z=>({x:z.x+z.w/2,y:z.y+z.h*.40});const phase=b.phase,points=phase==='turn_ready'?[center(contest),center(reader)]:[center(stage)];if(phase==='lobby')points[0].y-=25;
shot={start:t,duration:phase==='turn_ready'?1800:phase==='summary'?1450:1150,points,zoom:clamp(baseZoom*(phase==='turn_ready'?.85:.78),.7,1.6),phase};return true;}
function frame(t,player,input,{reduced=false,overview=false,baseZoom=1}={}){if(!shot)return null;if(!player||!Number.isFinite(t)||reduced||overview||input?.x||input?.y||input?.run||player.state?.holding||player.state?.effect){shot=null;return null;}const u=clamp((t-shot.start)/shot.duration,0,1);if(u>=1){shot=null;return null;}const a=shot.points[0],b=shot.points[1]||a,k=shot.points.length>1?ease((u-.12)/.38):0,x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k,blend=ease((u-(shot.points.length>1?.53:.25))/(shot.points.length>1?.47:.75));return {x:x+(player.x-x)*blend,y:y+(player.y-65-y)*blend,zoom:shot.zoom+(baseZoom-shot.zoom)*blend,phase:shot.phase};}
return {start,frame,cancel(){shot=null;},reset(){shot=null;seen=null;},active:()=>!!shot};}
return Object.freeze({enabled,create});
});
