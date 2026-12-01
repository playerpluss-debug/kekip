'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionQuality807=api;})(globalThis,()=>{
 const modes=['auto','performance','balanced','high'],scales=[1,.85,.70],names=['Yüksek','Dengeli','Performans'];
 const valid=m=>modes.includes(m)?m:'auto';
 function create({mode='auto',lowPower=false}={}){
  const start=lowPower?1:0;let preference=valid(mode),level=start,fps=0,sum=0,count=0,slow=0,good=0,bad=0,emergency=0,changes=0;
  function clearWindow(){sum=count=slow=good=bad=emergency=0;}
  function set(next){const l=Math.max(0,Math.min(2,next));if(l!==level){level=l;changes++;}return level;}
  function applyMode(){if(preference==='performance')set(2);else if(preference==='balanced')set(1);else if(preference==='high')set(0);else set(start);}
  applyMode();
  function select(m){m=valid(m);if(m!==preference){preference=m;clearWindow();applyMode();}return state();}
  function sample(ms,active=true){
   if(!active||!Number.isFinite(ms)||ms<=0||ms>1000){clearWindow();return level;}
   sum+=ms;count++;if(ms>40)slow++;emergency=ms>=85?emergency+1:0;
   if(preference==='auto'&&emergency>=3&&level<2){set(level+1);clearWindow();return level;}
   if(sum<650)return level;
   const rate=1000*count/sum,slowRatio=slow/count;fps=Math.round(rate);sum=count=slow=0;
   if(preference!=='auto')return level;
   if(rate<38||slowRatio>.35){good=0;bad++;if(bad>=1&&level<2){set(level+1);bad=0;}}
   else if(rate>54&&slowRatio<.05){bad=0;good++;if(good>=8&&level>0){set(level-1);good=0;}}
   else{good=bad=0;}
   return level;
  }
  function state(){return {mode:preference,level,fps,scale:scales[level],label:names[level],changes};}
  return {select,sample,state,pause:clearWindow};
 }
 function size(w,h,level){const s=scales[Math.max(0,Math.min(2,Math.floor(level)||0))];return {width:Math.max(1,Math.round(w*s)),height:Math.max(1,Math.round(h*s)),scale:s};}
 function read(storage,key='kekip.motion.quality'){try{return valid(storage.getItem(key));}catch{return 'auto';}}
 function write(storage,value,key='kekip.motion.quality'){try{storage.setItem(key,valid(value));return true;}catch{return false;}}
 return Object.freeze({create,size,read,write,modes:Object.freeze(modes)});
});
