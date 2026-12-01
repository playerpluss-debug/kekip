'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CourtCamera737=api;})(globalThis,()=>{
const enabled=m=>m?.id==='court_grand_hall',clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=v=>{v=clamp(v,0,1);return v*v*(3-2*v);},point=p=>({x:p.x,y:p.y-65});
const blocked=(p,input,reduced,overview)=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||reduced||overview||input?.x||input?.y||input?.run||p.state?.holding||p.state?.effect;
function create(){let shot=null,seen=false;
function start(map,b,p,t,{reduced=false,overview=false,baseZoom=1,input=null,hidden=false}={}){if(!enabled(map)||b?.phase!=='lobby'||!Number.isFinite(t)){shot=null;return false;}if(seen)return false;seen=true;if(hidden||blocked(p,input,reduced,overview))return false;const stage=map.zones.find(z=>z.id==='stage');if(!stage)return false;const zoom=Number.isFinite(baseZoom)?clamp(baseZoom,.7,1.6):1;shot={start:t,duration:2100,from:point(p),target:{x:stage.x+stage.w/2,y:stage.y+stage.h*.40},base:zoom,zoom:clamp(zoom*.78,.7,1.6)};return true;}
function frame(t,p,input,{reduced=false,overview=false,baseZoom=1,hidden=false}={}){if(!shot)return null;if(hidden||!Number.isFinite(t)||blocked(p,input,reduced,overview)){shot=null;return null;}const u=clamp((t-shot.start)/shot.duration,0,1);if(u>=1){shot=null;return null;}const go=ease(u/.34),back=ease((u-.54)/.46),dest=point(p),x=shot.from.x+(shot.target.x-shot.from.x)*go,y=shot.from.y+(shot.target.y-shot.from.y)*go,z=shot.base+(shot.zoom-shot.base)*go;return {x:x+(dest.x-x)*back,y:y+(dest.y-y)*back,zoom:z+((Number.isFinite(baseZoom)?clamp(baseZoom,.7,1.6):shot.base)-z)*back,phase:'lobby'};}
return {start,frame,cancel(){shot=null;},reset(){shot=null;seen=false;},active:()=>!!shot};}
return Object.freeze({enabled,create});
});
