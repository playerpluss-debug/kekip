'use strict';
(function(root){function position(p,dt,local,input,map){const a=p.state,clamp=(n,l,h)=>Math.max(l,Math.min(h,n));let tx=a.x,ty=a.y;if(local&&!a.holding&&!a.effect&&input){const length=Math.max(1,Math.hypot(input.x,input.y)),speed=input.run?225:125;tx=clamp(tx+input.x/length*speed*.06,map.margin,map.width-map.margin);ty=clamp(ty+input.y/length*speed*.06,map.margin,map.height-map.margin);}const distance=Math.hypot(tx-p.x,ty-p.y);if(distance>160||a.holding){p.x=a.x;p.y=a.y;return;}const k=1-Math.exp(-Math.min(.1,Math.max(0,dt))*(local?34:20));p.x+=(tx-p.x)*k;p.y+=(ty-p.y)*k;}
function clock(elapsed){const seconds=Math.min(.15,Math.max(0,elapsed/1000));const steps=Math.max(1,Math.ceil(seconds/.05));return Array.from({length:steps},()=>seconds/steps);}
// Visual animation clock: server retains authority over position, direction and mode.
function animation(p,dt){const a=p.state,phase=Number.isFinite(a.phase)?((a.phase%1)+1)%1:0,age=Number.isFinite(a.age)?a.age:0,step=Math.max(0,Math.min(.05,dt||0)),moving=!a.holding&&!a.emote&&!a.effect&&(a.mode==='walk'||a.mode==='run');let v=p.animation;
if(!v||v.dir!==a.dir||v.moving!==moving||age<v.serverAge||age-v.serverAge>.5){v={phase,age,dir:a.dir,moving,serverAge:age};p.animation=v;return v;}
v.age=Math.max(age,Math.min(age+.10,v.age+step));
if(moving){const rate=a.mode==='run'?2.1:1.25;const predicted=(v.phase+step*rate)%1;const target=(phase+Math.max(0,v.age-age)*rate)%1;const error=((target-predicted+1.5)%1)-.5;v.phase=(predicted+error*(1-Math.exp(-step*12))+1)%1;}else v.phase=phase;
v.serverAge=age;return v;}
const api={position,clock,animation};if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionSmooth693=api;})(globalThis);
