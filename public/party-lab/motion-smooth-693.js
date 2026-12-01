'use strict';
(function(root){function position(p,dt,local,input,map){const a=p.state,clamp=(n,l,h)=>Math.max(l,Math.min(h,n));let tx=a.x,ty=a.y;if(local&&!a.holding&&!a.effect&&input){const length=Math.max(1,Math.hypot(input.x,input.y)),speed=input.run?225:125;tx=clamp(tx+input.x/length*speed*.06,map.margin,map.width-map.margin);ty=clamp(ty+input.y/length*speed*.06,map.margin,map.height-map.margin);}const distance=Math.hypot(tx-p.x,ty-p.y);if(distance>160||a.holding){p.x=a.x;p.y=a.y;return;}const k=1-Math.exp(-Math.min(.1,Math.max(0,dt))*(local?34:20));p.x+=(tx-p.x)*k;p.y+=(ty-p.y)*k;}
function clock(elapsed){const seconds=Math.min(.15,Math.max(0,elapsed/1000));const steps=Math.max(1,Math.ceil(seconds/.05));return Array.from({length:steps},()=>seconds/steps);}
// Visual animation clock: server retains authority over position, direction and mode.
function animation(p,dt){const a=p.state,phase=Number.isFinite(a.phase)?((a.phase%1)+1)%1:0,age=Number.isFinite(a.age)?a.age:0,step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0,moving=!a.holding&&!a.emote&&!a.effect&&(a.mode==='walk'||a.mode==='run'),rate=moving?(a.mode==='run'?2.1:1.25):0;let v=p.animation;
if(!v||v.moving!==moving||age<v.serverAge||age-v.serverAge>.5){v={phase,age,dir:a.dir,moving,serverAge:age,rate};p.animation=v;return v;}
const nextAge=Math.max(age,Math.min(age+.10,v.age+step)),elapsed=Math.max(0,Math.min(.05,nextAge-v.age));v.age=nextAge;v.dir=a.dir;
if(moving){v.rate+=(rate-v.rate)*(1-Math.exp(-elapsed*14));const predicted=(v.phase+elapsed*v.rate)%1,target=(phase+Math.max(0,v.age-age)*rate)%1,error=((target-predicted+1.5)%1)-.5;v.phase=(predicted+error*(1-Math.exp(-elapsed*12))+1)%1;}else{v.phase=phase;v.rate=0;}
v.serverAge=age;return v;}
// Subtle idle breathing at the fixed foot anchor; no extra sprite rendering.
function idleScale(p,dt,reduced=false){const a=p.state,active=!reduced&&a.mode==='idle'&&!a.holding&&!a.effect&&!a.emote,step=Number.isFinite(dt)?Math.max(0,Math.min(.05,dt)):0;if(!active){p.idleWeight=0;return 1;}p.idleWeight=Math.min(1,(p.idleWeight||0)+step*2);const age=p.animation?.age??a.age??0;return 1+Math.sin(age*Math.PI*2/3.6)*.005*p.idleWeight;}
const api={position,clock,animation,idleScale};if(typeof module==='object'&&module.exports)module.exports=api;else root.MotionSmooth693=api;})(globalThis);
