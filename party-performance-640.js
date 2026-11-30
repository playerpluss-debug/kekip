'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartyPerformance640=api;})(globalThis,()=>{
 const profiles=Object.freeze({high:Object.freeze({label:'Akıcı',fps:60,dpr:2,spriteMs:85}),balanced:Object.freeze({label:'Dengeli',fps:45,dpr:1.5,spriteMs:100}),eco:Object.freeze({label:'Tasarruf',fps:30,dpr:1,spriteMs:125})});
 function spriteInterval663(profile,mode,emote){return (mode==='walk'||mode==='run'||!!emote)?Math.min(profile.spriteMs,2000/profile.fps):profile.spriteMs;}
 function visible(r,x,y,ext){return x+ext.right>=r.x&&x-ext.left<=r.x+r.w&&y+ext.bottom>=r.y&&y-ext.top<=r.y+r.h;}
 const bounds=Object.freeze({actor:Object.freeze({left:155,right:155,top:245,bottom:55}),object:Object.freeze({left:110,right:110,top:140,bottom:65})});
 function create(profile='high'){
  let p,previous=null,acc=0,renderAt=null,uiAt=null,sim=0,frames=0,steps=0,sprites=0,culled=0,visibleMs=0;
  const fixed=1/60;
  function reset(){previous=renderAt=uiAt=null;acc=0;}
  function setProfile(name){if(!Object.hasOwn(profiles,name))throw Error('Geçersiz performans modu');p=name;renderAt=uiAt=null;}
  setProfile(profile);
  function tick(t,step){if(!Number.isFinite(t))throw Error('Geçersiz zaman');const raw=previous===null?0:Math.max(0,t-previous);previous=t;const dt=Math.min(raw,100)/1000;visibleMs+=raw;acc+=dt;let n=0;while(acc+1e-9>=fixed&&n<6){acc=Math.max(0,acc-fixed);sim+=fixed;step(fixed,sim*1000);n++;steps++;}const period=1000/profiles[p].fps;let render=renderAt===null||t-renderAt>=period-.5;if(render){renderAt=renderAt===null||t-renderAt>period*2?t:renderAt+period;frames++;}const ui=uiAt===null||t-uiAt>=100;if(ui)uiAt=t;return {dt,render,ui,steps:n,sim};}
  function stats(){return {profile:p,frames,steps,sprites,culled,elapsedMs:visibleMs,averageFps:visibleMs>0?frames*1000/visibleMs:0};}
  return {tick,reset,setProfile,stats,get profile(){return profiles[p]},sprite(){sprites++},cull(){culled++}};
 }
 return Object.freeze({profiles,visible,bounds,create,spriteInterval:spriteInterval663});
});
