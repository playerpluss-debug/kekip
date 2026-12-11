/* KEKIP Mağaza V2 — game-specific offline renders, no runtime 3D dependencies.
   Attribution and license notices: city-art/kekip-shop-modern/CREDITS.txt */
(function(root){'use strict';
 const folder='./city-art/kekip-shop-modern/',keys=['shoe-wall','fitting','cubby','folded','rack','gondola','mirror','cash','rings','watches','mannequins'];
 let manifest=null,phase='idle',error=null,pending=null,nextRetry=0;
 const images=new Map();
 function load(key,record){
  if(images.has(key))return Promise.resolve(images.get(key));
  return new Promise((resolve,reject)=>{
   const img=new Image(),timer=setTimeout(()=>{img.onload=img.onerror=null;reject(Error('Asset timeout: '+key));},12000);
   img.onload=()=>{clearTimeout(timer);if(img.naturalWidth!==record.size[0]||img.naturalHeight!==record.size[1]){reject(Error('Asset size: '+key));return;}images.set(key,img);resolve(img);};
   img.onerror=()=>{clearTimeout(timer);reject(Error('Asset missing: '+key));};
   img.src=folder+record.file;
  });
 }
 function valid(v){return v&&/^[a-z0-9-]+\.png$/.test(v.file)&&v.size?.length===2&&v.size.every(n=>Number.isFinite(n)&&n>0&&n<8192)&&v.anchor?.length===2&&v.anchor.every(Number.isFinite);}
 function prepare(){
  if(phase==='ready')return Promise.resolve(true);
  if(pending)return pending;
  if(Date.now()<nextRetry)return Promise.resolve(false);
  phase='loading';error=null;
  pending=(async()=>{
   if(!manifest){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
    try{const res=await fetch(folder+'manifest.json',{cache:'no-cache',signal:ctrl.signal});if(!res.ok)throw Error('Asset manifest HTTP '+res.status);const j=await res.json();if(j.version!==2||j.projection?.pixels_per_tile!==128||!valid(j.room)||!keys.every(k=>valid(j.models?.[k])))throw Error('Invalid modern shop manifest');manifest=j;}finally{clearTimeout(timer);}
   }
   await Promise.all([load('room',manifest.room),...keys.map(k=>load(k,manifest.models[k]))]);phase='ready';return true;
  })().catch(e=>{phase='waiting';error=String(e.message||e);nextRetry=Date.now()+10000;return false;}).finally(()=>{pending=null;});
  return pending;
 }
 function draw(g,key,x,y,zoom){
  const v=key==='room'?manifest?.room:manifest?.models?.[key],img=images.get(key);if(!v||!img)return false;
  const sc=Math.SQRT2*48*zoom/128;
  g.drawImage(img,x-v.anchor[0]*sc,y-v.anchor[1]*sc,v.size[0]*sc,v.size[1]*sc);return true;
 }
 function paint({g,P,W,zoom,width,height,p,actors=[],drawPlayer,drawRemote}){
  g.fillStyle='#211a2c';g.fillRect(0,0,width,height);
  if(phase!=='ready'){
   g.save();g.font='600 15px system-ui';g.fillStyle='#e5d6f6';g.textAlign='center';g.fillText(phase==='waiting'?'Mağaza modelleri yüklenemedi. Yeniden deneniyor…':'KEKIP Mağaza hazırlanıyor…',width/2,height/2);g.restore();return true;
  }
  draw(g,'room',...P(8,7),zoom);
  for(const o of W.objects){const q=P(o.x,o.y,.4);g.save();g.translate(...q);g.scale(1,.49);const radius=Math.max(16,Math.hypot(o.w,o.h)*24)*zoom;const grad=g.createRadialGradient(0,0,0,0,0,radius);grad.addColorStop(0,'#4c3d6230');grad.addColorStop(1,'#4c3d6200');g.fillStyle=grad;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();}
  const player={id:'@shop-player',x:p.x,y:p.y};
  const depth=o=>o.x+o.y+(o.asset?Math.min(o.w,o.h)*.15:0);
  for(const o of [...W.objects,...actors,player].sort((a,b)=>depth(a)-depth(b))){
   if(o===player){drawPlayer();continue;}
   if(o.kind==='remoteActor'){drawRemote(o);continue;}
   if(o.asset)draw(g,o.asset,...P(o.x,o.y,.8),zoom);
  }
  return true;
 }
 function inspect({g,width,height,station,drawAvatar,character}){
  if(!station||!['mirror','fitting'].includes(station.kind))return;
  const mobile=width<600,w=Math.min(mobile?164:228,width-28),h=Math.min(mobile?224:300,height*.48),x=width-w-14,y=Math.max(75,Math.min(mobile?height*.22:height*.31,height-h-95));
  g.save();g.fillStyle='#211a2ef2';g.strokeStyle='#a98bc9';g.lineWidth=1;g.beginPath();g.roundRect(x,y,w,h,16);g.fill();g.stroke();
  g.fillStyle='#f3eaff';g.textAlign='center';g.font='600 14px system-ui';g.fillText(station.kind==='mirror'?'Karakter önizlemesi':'Deneme alanı',x+w/2,y+24);
  g.fillStyle='#b6a4ca';g.font='12px system-ui';g.fillText(character==='golge'?'Gölge':'Gece',x+w/2,y+43);
  const ix=x+10,iy=y+50,iw=w-20,ih=Math.max(20,h-83);
  g.fillStyle='#382944';g.beginPath();g.roundRect(ix,iy,iw,ih,10);g.fill();
  if(!drawAvatar?.(g,ix,iy,iw,ih)){g.fillStyle='#d6c8e7';g.font='11px system-ui';g.fillText('Karakter hazırlanıyor…',x+w/2,iy+ih/2);}
  g.fillStyle='#d5c4e7';g.font='11px system-ui';g.fillText('Bitir veya hareket et',x+w/2,y+h-12);g.restore();
 }
 root.CityKekipShopAssets=Object.freeze({prepare,paint,inspect,status:()=>({name:'KEKIP Mağaza',version:2,phase,error,loaded:images.size,total:keys.length+1})});
})(window);
