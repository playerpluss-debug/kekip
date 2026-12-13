/* City social life: stationary guide NPCs, no quests, purchases or rewards. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityNPCs=api;})(globalThis,()=>{
 'use strict';
 const sites=[
  {id:'welcome',name:'Şehir rehberi',character:'gece',x:18.5,y:15.5,yaw:0,lines:[['Şehri keşfet','Hoş geldin! Sokaklarda dolaşabilir, mağazalara ve balıkçıya uğrayabilirsin.'],['Sohbet','Yakındaki oyuncularla konuşmak için Enter tuşunu veya Sohbet düğmesini kullan.'],['Arkadaşlar','Arkadaşlar panelinden arkadaşlarını bulabilir, istek gönderebilirsin.']]},
  {id:'park',name:'Bahçıvan',character:'golge',x:12.5,y:28.5,yaw:Math.PI/4,lines:[['Parkta vakit geçir','Park, arkadaşlarınla sohbet etmek ve sakin bir yürüyüş yapmak için güzel bir yer.'],['Dinlenme','Etkileşim düğmesi veya E tuşuyla uygun oturma noktalarını kullanabilirsin.']]},
  {id:'coast',name:'Sahil görevlisi',character:'gece',x:55.5,y:44.5,yaw:-Math.PI/4,lines:[['Sahil yürüyüşü','Denizin yanında dolaşabilir ve arkadaşlarınla buluşabilirsin.'],['Balık tutma','Uygun su kıyısına yaklaştığında olta atma seçeneği görünür. Balıkçı dükkânından ekipman alabilirsin.']]}
 ];
 let revision=null,worldRef=null,actors=[];
 function list(world){
  if(!world||world.sceneId!=='city')return [];
  if(world!==worldRef||revision!==world.spatialRevision){worldRef=world;revision=world.spatialRevision;actors=sites.filter(s=>world.free(s.x,s.y)).map(s=>({id:'@npc:'+s.id,kind:'remoteActor',npc:true,x:s.x,y:s.y,site:s,state:{id:'@npc:'+s.id,name:s.name,character:s.character,mode:'idle',avatar22:{angle:s.yaw}},motion22:{angle:s.yaw,phase:0,mode:'idle',dir:'front'}}));}
  return actors;
 }
 function nearby(world,p){
  let best=null,distance=1.45;
  for(const a of list(world)){const d=Math.hypot(p.x-a.x,p.y-a.y);if(d<=distance){best=a;distance=d;}}
  return best?{id:best.id,kind:'socialNpc',action:'npcTalk',entry:{x:best.x,y:best.y},site:best.site}:null;
 }
 function create({doc=document,stopMovement=()=>{}}={}){
  const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
  const style=el('style');style.textContent=`
  #cityNpcDialog{width:min(410px,calc(100vw - 28px));box-sizing:border-box;border:1px solid #c9b1f675;border-radius:18px;background:#281e3a;color:#f5eeff;padding:17px;font:14px system-ui;box-shadow:0 16px 50px #100a2477}
  #cityNpcDialog::backdrop{background:#100a2455}
  #cityNpcDialog h2{font-size:18px;margin:0 0 10px}
  #cityNpcDialog p{line-height:1.6;min-height:55px;color:#ede2fb}
  #cityNpcOptions{display:grid;gap:7px}
  #cityNpcDialog button{min-height:40px;border:1px solid #c9b1f644;border-radius:10px;padding:9px 12px;background:#493360;color:white;text-align:left;font:inherit;cursor:pointer}
  #cityNpcDialog button[aria-pressed=true]{background:#7952bf}
  #cityNpcClose{margin-top:12px;width:100%}
  `;doc.head.append(style);
  const dialog=el('dialog');dialog.id='cityNpcDialog';dialog.setAttribute('aria-labelledby','cityNpcName');
  const heading=el('h2');heading.id='cityNpcName';const line=el('p');line.setAttribute('aria-live','polite');
  const options=el('div');options.id='cityNpcOptions';const close=el('button','Görüşürüz');close.id='cityNpcClose';close.type='button';close.onclick=()=>dialog.close();
  dialog.append(heading,line,options,close);doc.body.append(dialog);
  dialog.addEventListener('keydown',e=>e.stopPropagation());dialog.addEventListener('keyup',e=>e.stopPropagation());dialog.addEventListener('close',stopMovement);
  function open(target){const s=target?.site;if(!s||!sites.includes(s)||dialog.open||doc.querySelector('dialog[open]'))return false;stopMovement();heading.textContent=s.name;options.replaceChildren();const buttons=[];
   function select(i){line.textContent=s.lines[i][1];buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));}
   s.lines.forEach(([label],i)=>{const b=el('button',label);b.type='button';b.onclick=()=>select(i);buttons.push(b);options.append(b);});select(0);dialog.showModal();return true;
  }
  return {open,get active(){return dialog.open;}};
 }
 function drawMarker(g,x,y,zoom,name){
  g.save();g.textAlign='center';g.textBaseline='middle';g.font='600 12px system-ui';const w=Math.max(76,g.measureText(name).width+20),top=y-55*zoom;
  g.fillStyle='#281e3aee';g.strokeStyle='#c9b1f6';g.lineWidth=1;g.beginPath();g.roundRect(x-w/2,top-15,w,30,9);g.fill();g.stroke();
  g.fillStyle='#f5eeff';g.fillText(name,x,top);g.beginPath();g.moveTo(x-5,top+15);g.lineTo(x,top+22);g.lineTo(x+5,top+15);g.fillStyle='#c9b1f6';g.fill();g.restore();
 }
 return {list,nearby,create,sites,drawMarker};
});
