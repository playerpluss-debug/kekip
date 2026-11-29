/* Free, dependency-free articulated pose runtime. No account or network writes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPMotion=api;})(globalThis,()=>{
'use strict';
const joints=Object.freeze(['root','head','upperArmL','forearmL','upperArmR','forearmR','thighL','shinL','thighR','shinR']);
const neutral=Object.freeze(Object.fromEntries(joints.map(k=>[k,0])));
const frame=(t,angles={},y=0)=>Object.freeze({t,y,angles:Object.freeze({...neutral,...angles})});
const clip=(duration,loop,frames)=>Object.freeze({duration,loop,frames:Object.freeze(frames)});
const clips=Object.freeze({
 idle:clip(2400,true,[frame(0),frame(1200,{head:2,upperArmL:-2,upperArmR:2},-2),frame(2400)]),
 walk:clip(800,true,[frame(0,{thighL:20,thighR:-20,upperArmL:-15,upperArmR:15,shinR:-24}),frame(200,{},-3),frame(400,{thighL:-20,thighR:20,upperArmL:15,upperArmR:-15,shinL:-24}),frame(600,{},-3),frame(800,{thighL:20,thighR:-20,upperArmL:-15,upperArmR:15,shinR:-24})]),
 run:clip(480,true,[frame(0,{root:8,thighL:35,thighR:-35,shinR:-45,upperArmL:-30,upperArmR:30,forearmL:-35,forearmR:-35}),frame(120,{root:8},-8),frame(240,{root:8,thighL:-35,thighR:35,shinL:-45,upperArmL:30,upperArmR:-30,forearmL:-35,forearmR:-35}),frame(360,{root:8},-8),frame(480,{root:8,thighL:35,thighR:-35,shinR:-45,upperArmL:-30,upperArmR:30,forearmL:-35,forearmR:-35})]),
 wave:clip(1200,false,[frame(0),frame(250,{upperArmR:-150,forearmR:40}),frame(500,{upperArmR:-150,forearmR:85}),frame(750,{upperArmR:-150,forearmR:30}),frame(1000,{upperArmR:-150,forearmR:80}),frame(1200)]),
 celebrate:clip(900,false,[frame(0),frame(250,{upperArmL:145,upperArmR:-145,thighL:10,thighR:-10},-22),frame(550,{upperArmL:110,upperArmR:-110},-8),frame(900)]),
 clap:clip(700,true,[frame(0,{upperArmL:-40,upperArmR:40,forearmL:-55,forearmR:55}),frame(350,{upperArmL:-60,upperArmR:60,forearmL:-80,forearmR:80}),frame(700,{upperArmL:-40,upperArmR:40,forearmL:-55,forearmR:55})]),
 sit:clip(500,false,[frame(0),frame(500,{thighL:-80,thighR:80,shinL:80,shinR:-80},18)]),
 speak:clip(1000,true,[frame(0,{upperArmR:-25,forearmR:-75}),frame(500,{head:3,upperArmR:-30,forearmR:-70}),frame(1000,{upperArmR:-25,forearmR:-75})])
});
function sample(name,ms){const c=Object.hasOwn(clips,name)?clips[name]:clips.idle;const n=Number.isFinite(ms)?Math.max(0,ms):0;const t=c.loop?n%c.duration:Math.min(n,c.duration);let i=1;while(i<c.frames.length-1&&c.frames[i].t<t)i++;const a=c.frames[i-1],b=c.frames[i],f=(t-a.t)/(b.t-a.t);return {y:a.y+(b.y-a.y)*f,angles:Object.fromEntries(joints.map(k=>[k,a.angles[k]+(b.angles[k]-a.angles[k])*f])),done:!c.loop&&n>=c.duration};}
function mount(svg){const nodes=new Map([...svg.querySelectorAll('[data-motion-joint]')].map(n=>[n.dataset.motionJoint,n]));let request=0,start=0,disposed=false;const view=svg.ownerDocument.defaultView;const reduced=view.matchMedia('(prefers-reduced-motion: reduce)');
function paint(p){for(const [k,n] of nodes){if(!joints.includes(k))continue;const x=Number(n.dataset.pivotX)||0,y=Number(n.dataset.pivotY)||0;n.setAttribute('transform',(k==='root'?'translate(0 '+p.y+') ':'')+'rotate('+p.angles[k]+' '+x+' '+y+')');}}
function stop(){if(request)view.cancelAnimationFrame(request);request=0;}
function play(name){if(disposed)return;stop();start=view.performance.now();if(reduced.matches){paint(sample(name,0));return;}const tick=now=>{if(disposed)return;const p=sample(name,now-start);paint(p);request=p.done?0:view.requestAnimationFrame(tick);};request=view.requestAnimationFrame(tick);}
function destroy(){stop();disposed=true;}return {play,stop,destroy};}
return Object.freeze({version:'0.1.0',joints,clips,sample,mount});
});
