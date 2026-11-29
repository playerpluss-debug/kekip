/* KEKIP Scene 2.5D v1 — presentation only, authoritative game state stays on server. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.KEKIPScene=api;})(globalThis,()=>{
'use strict';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const number=(v,fallback)=>typeof v==='number'&&Number.isFinite(v)?v:fallback;
function project(x,depth){const d=clamp(number(depth,0),0,1);return {x:clamp(number(x,50),0,100),depth:d,y:62+d*27,scale:.76+d*.24,z:10+Math.round(d*100)};}
const poses=new Set(['idle','ready','active','success','miss','offline','walk']);
const themes=new Set(['arena','studio','council','portal','hall']);
function mount(host,{theme='arena'}={}){
 if(!host||typeof host.append!=='function')throw new TypeError('Scene host required');
 const doc=host.ownerDocument,stage=doc.createElement('div');stage.className='ks25-stage';stage.dataset.theme=themes.has(theme)?theme:'arena';
 const decor=doc.createElement('div');decor.className='ks25-decor';decor.setAttribute('aria-hidden','true');
 for(const cls of ['arch','screen','beam beam-left','beam beam-right','rail rail-left','rail rail-right','floor-ring']){const el=doc.createElement('div');el.className=cls.split(' ').map(s=>'ks25-'+s).join(' ');decor.append(el);}
 const layer=doc.createElement('div');layer.className='ks25-layer';stage.append(decor,layer);host.append(stage);
 const actors=new Map();let destroyed=false;
 function remove(id){const actor=actors.get(id);if(actor){actor.el.remove();actors.delete(id);}}
 function sync(players){
  if(destroyed)return;
  const list=Array.isArray(players)?players.slice(0,10):[],seen=new Set();
  list.forEach((p,i)=>{
   if(!p||typeof p.id!=='string'||!p.id||seen.has(p.id))return;seen.add(p.id);
   let a=actors.get(p.id);
   if(!a){const el=doc.createElement('div'),shadow=doc.createElement('div'),body=doc.createElement('div'),portrait=doc.createElement('div'),fallback=doc.createElement('span'),label=doc.createElement('span'),status=doc.createElement('span');
    el.className='ks25-actor';shadow.className='ks25-shadow';body.className='ks25-body';portrait.className='ks25-portrait';portrait.dataset.kpAvatarMode='body';portrait.dataset.kpSceneAvatar='true';portrait.setAttribute('aria-hidden','true');fallback.className='ks25-fallback';portrait.append(fallback);body.append(portrait);label.className='ks25-name';status.className='ks25-status';const podium=doc.createElement('div');podium.className='ks25-podium';const spark=doc.createElement('div');spark.className='ks25-spark';spark.setAttribute('aria-hidden','true');el.append(shadow,podium,body,spark,label,status);layer.append(el);a={el,portrait,fallback,label,status};actors.set(p.id,a);}
   const name=String(p.username||p.id);if(a.portrait.dataset.kpAvatar!==name)a.portrait.dataset.kpAvatar=name;
   const status=p.status==null?'':String(p.status);if(a.fallback.textContent!==name.slice(0,2).toUpperCase())a.fallback.textContent=name.slice(0,2).toUpperCase();if(a.label.textContent!==name)a.label.textContent=name;if(a.status.textContent!==status)a.status.textContent=status;
   const pose=poses.has(p.pose)?p.pose:'idle';
   if(a.el.dataset.pose!==pose)a.el.dataset.pose=pose;
   const self=String(!!p.self);if(a.el.dataset.self!==self)a.el.dataset.self=self;
   const reaction=String(p.reactionKey??'');
   if(a.reaction!==reaction){a.reaction=reaction;if(reaction&&(pose==='success'||pose==='miss')){a.el.classList.remove('ks25-react');void a.el.offsetWidth;a.el.classList.add('ks25-react');}else a.el.classList.remove('ks25-react');}
   a.el.style.setProperty('--ks-delay',(-i*.39)+'s');
   const pos=project(number(p.x,8+(i+.5)*84/Math.max(1,list.length)),number(p.depth,.8));
   a.el.style.setProperty('--ks-x',pos.x+'%');a.el.style.setProperty('--ks-y',pos.y+'%');a.el.style.setProperty('--ks-scale',String(pos.scale));a.el.style.zIndex=String(pos.z);
  });
  for(const id of actors.keys())if(!seen.has(id))remove(id);
  stage.style.setProperty('--ks-count',String(Math.max(1,seen.size)));
 }
 function destroy(){if(destroyed)return;destroyed=true;actors.clear();stage.remove();}
 return Object.freeze({sync,destroy,stage});
}
return Object.freeze({version:'1.2.0',project,mount});
});
