'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.NeonCamera727=api;})(globalThis,()=>{
const enabled=m=>m?.id==='microphone_neon_live',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);};
const blocked=(p,input,reduced,overview)=>!p||reduced||overview||input?.x||input?.y||input?.run||p.state?.holding||p.state?.effect;
const point=p=>({x:p.x,y:p.y-65}),valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
function create(){let shot=null,seen=null;
function start(map,b,player,t,{reduced=false,overview=false,baseZoom=1,input=null,players=[]}={}){if(!enabled(map)||!valid(player)||!Number.isFinite(t)||!['lobby','summary'].includes(b?.phase)){shot=null;return false;}const key=b.phase+':'+(b.sequence||0);if(key===seen)return false;seen=key;shot=null;if(blocked(player,input,reduced,overview))return false;const stage=map.zones?.find(z=>z.id==='stage');if(!stage)return false;const stagePoint={x:stage.x+stage.w/2,y:stage.y+stage.h*.42};const artist=b.phase==='summary'&&b.performer?players.find(p=>valid(p)&&p.state?.name===b.performer):null;const target=artist&&Number.isFinite(artist.x)&&Number.isFinite(artist.y)?point(artist):stagePoint;shot={start:t,duration:b.phase==='summary'?2100:1650,from:point(player),target,zoom:clamp(baseZoom*(artist?1.10:.84),.7,1.6),baseZoom,phase:b.phase};return true;}
function frame(t,player,input,{reduced=false,overview=false,baseZoom=1}={}){if(!shot)return null;if(!Number.isFinite(t)||!valid(player)||blocked(player,input,reduced,overview)){shot=null;return null;}const u=clamp((t-shot.start)/shot.duration,0,1);if(u>=1){shot=null;return null;}const go=ease(u/.34),back=ease((u-.58)/.42),dest=point(player),x=shot.from.x+(shot.target.x-shot.from.x)*go,y=shot.from.y+(shot.target.y-shot.from.y)*go,z=shot.baseZoom+(shot.zoom-shot.baseZoom)*go;return {x:x+(dest.x-x)*back,y:y+(dest.y-y)*back,zoom:z+(baseZoom-z)*back,phase:shot.phase};}
return {start,frame,cancel(){shot=null;},reset(){shot=null;seen=null;},active:()=>!!shot};}
return Object.freeze({enabled,create});
});
