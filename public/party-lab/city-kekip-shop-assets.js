/* KEKIP Mağaza V6 — game-specific offline renders, no runtime 3D dependencies.
   Attribution and license notices: city-art/kekip-shop-modern/CREDITS.txt */
(function(root){'use strict';
 const folder='./city-art/kekip-shop-modern/',keys=['shoe-wall','fitting','cubby','folded','rack','gondola','mirror','cash','rings','watches','mannequins'];
 const decorKeys=['fig','lily','lobby','rug','pouf','seller'];
 let decorManifest=null;
 let manifest=null,phase='idle',error=null,pending=null,nextRetry=0;
 const images=new Map(),styled=new Map();let stylingWarning=null;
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
   if(!decorManifest){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
    try{const res=await fetch(folder+'decor-manifest.json',{cache:'no-cache',signal:ctrl.signal});if(!res.ok)throw Error('Dekor manifest HTTP '+res.status);const j=await res.json();if(j.version!==1||!decorKeys.every(k=>valid(j.models?.[k])))throw Error('Invalid decoration manifest');decorManifest=j;}finally{clearTimeout(timer);}
   }
   await Promise.all([load('room',manifest.room),...keys.map(k=>load(k,manifest.models[k])),...decorKeys.map(k=>load(k,decorManifest.models[k]))]);prepareStyle();phase='ready';return true;
  })().catch(e=>{phase='waiting';error=String(e.message||e);nextRetry=Date.now()+10000;return false;}).finally(()=>{pending=null;});
  return pending;
 }
 // Derive a single cached colour variant of the real glass display sprites.
 function styleCase(key){
  const img=images.get(key),c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
  const data=g.getImageData(0,0,c.width,c.height),p=data.data;
  for(let i=0;i<p.length;i+=4){
   if(!p[i+3])continue;
   const r=p[i],v=p[i+1],b=p[i+2],hi=Math.max(r,v,b),lo=Math.min(r,v,b);
   // Preserve neutral marble and glass; recolour saturated warm trim and cabinet panels.
   if(r>v*1.16&&r>b*1.30&&hi-lo>30){
    const light=.2126*r+.7152*v+.0722*b;
    const gold=v>r*.50,weight=gold?.90:.86;
    const target=gold?[light*.88+23,light*.77+17,light*1.00+35]:[light*.72+48,light*.56+30,light*.94+65];
    for(let j=0;j<3;j++)p[i+j]=Math.max(0,Math.min(255,p[i+j]*(1-weight)+target[j]*weight));
   }
  }
  g.putImageData(data,0,0);styled.set(key,c);
 }
 // Architectural finishes and lighting are baked once, never per frame.
 function styleRoom(){
  const img=images.get('room'),v=manifest.room,c=document.createElement('canvas');c.width=v.size[0];c.height=v.size[1];
  const g=c.getContext('2d');g.drawImage(img,0,0);
  const unit=128/Math.SQRT2,point=(x,y,z=0)=>[v.anchor[0]+(x-y-1)*unit,v.anchor[1]+(x+y-15)*unit*.5-z*128/Math.SQRT2/48];
  const path=pts=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.closePath();};
  const floor=[point(0,0),point(16,0),point(16,14),point(0,14)];
  g.save();path(floor);g.clip();
  // Replace the overly bright small checkerboard with large, low-contrast stone slabs.
  // All strokes are clipped to the room floor and baked into the existing room raster.
  for(let y=0;y<14;y+=2)for(let x=0;x<16;x+=2){
   const q=[point(x,y),point(x+2,y),point(x+2,y+2),point(x,y+2)];
   const n=(x*13+y*7)%5;
   const grad=g.createLinearGradient(...q[0],...q[2]);
   grad.addColorStop(0,['#e0d9df','#ded5df','#e4dce2','#e2d8dd','#ded6e1'][n]);grad.addColorStop(1,'#cfc5d5');
   path(q);g.fillStyle=grad;g.fill();g.strokeStyle='#b6a8be';g.lineWidth=1.5;g.stroke();
   g.save();path(q);g.clip();
   // Sparse, translucent mineral veining instead of a high-contrast grid.
   const a=point(x+.1,y+.45+n*.13),b=point(x+.62,y+.82),c1=point(x+1.3,y+1.35),d=point(x+2.1,y+1.6-n*.1);
   g.beginPath();g.moveTo(...a);g.bezierCurveTo(...b,...c1,...d);g.strokeStyle='#b2a5bb35';g.lineWidth=2.2;g.stroke();
   g.beginPath();g.moveTo(a[0]+2,a[1]+3);g.bezierCurveTo(b[0]+4,b[1]+1,c1[0]-3,c1[1]+5,d[0]+2,d[1]+3);g.strokeStyle='#f6edf54d';g.lineWidth=1;g.stroke();g.restore();
  }
  // Warm light pools, placed beneath the displays and checkout.
  for(const [x,y,r] of [[3,1.9,1.55],[7.75,2.25,1.7],[12,2.25,1.5],[4.55,4.65,1.45],[4.55,7.6,1.45],[10.4,6.2,1.55],[13.65,6.9,1.5],[13.65,9.4,1.5],[3.3,10.4,1.8],[7.7,10.35,2.0]]){
   const [px,py]=point(x,y);g.save();g.translate(px,py);g.scale(1,.50);
   const radius=r*unit,glow=g.createRadialGradient(0,0,0,0,0,radius);
   glow.addColorStop(0,'#fff0c998');glow.addColorStop(.38,'#ffedca55');glow.addColorStop(1,'#ffedca00');
   g.fillStyle=glow;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
  }
  g.restore();
  // Integrated linear wall lights, following the exact isometric wall planes.
  function rail(a,b){
   g.save();g.lineCap='round';g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle='#ffe1aa35';g.lineWidth=20;g.shadowColor='#ffe0ad';g.shadowBlur=22;g.stroke();
   g.shadowBlur=0;g.strokeStyle='#d9bca2';g.lineWidth=6;g.stroke();g.strokeStyle='#fff2d6';g.lineWidth=3;g.stroke();g.restore();
  }
  for(const [a,b] of [[.8,4.3],[5.0,9.0],[9.7,13.2]])rail(point(0,a,128),point(0,b,128));
  for(const [a,b] of [[.8,4.8],[10.9,15.2]])rail(point(a,0,128),point(b,0,128));
  // A single wall-mounted store identity, in the wall plane above the checkout.
  const [lx,ly]=point(7.85,0,119);
  g.save();g.transform(1,.5,0,1,lx,ly);
  g.fillStyle='#55446d';g.strokeStyle='#b6a3d0';g.lineWidth=2;
  g.beginPath();g.roundRect(-141,-31,282,64,10);g.fill();g.stroke();
  g.textAlign='center';g.textBaseline='middle';g.font='750 34px system-ui,sans-serif';g.fillStyle='#fff0e9';g.shadowColor='#ffdbbf';g.shadowBlur=14;g.fillText('KEKIP',0,-5);
  g.shadowBlur=0;g.font='600 12px system-ui,sans-serif';g.fillStyle='#e0ccf3';g.fillText('M A Ğ A Z A',0,20);g.restore();
  styled.set('room',c);
 }
 function prepareStyle(){
  try{styleRoom();styleCase('rings');styleCase('watches');}catch(e){stylingWarning=String(e.message||e);}
 }
 function draw(g,key,x,y,zoom,scale=1){
  const v=key==='room'?manifest?.room:(manifest?.models?.[key]||decorManifest?.models?.[key]),img=styled.get(key)||images.get(key);if(!v||!img)return false;
  const sc=Math.SQRT2*48*zoom/128*scale;
  g.drawImage(img,x-v.anchor[0]*sc,y-v.anchor[1]*sc,v.size[0]*sc,v.size[1]*sc);return true;
 }
 function paint({g,P,W,zoom,width,height,p,actors=[],seatedFixture=null,activeStation=null,drawPlayer,drawRemote}){
  g.fillStyle='#211a2c';g.fillRect(0,0,width,height);
  if(phase!=='ready'){
   g.save();g.font='600 15px system-ui';g.fillStyle='#e5d6f6';g.textAlign='center';g.fillText(phase==='waiting'?'Mağaza modelleri yüklenemedi. Yeniden deneniyor…':'KEKIP Mağaza hazırlanıyor…',width/2,height/2);g.restore();return true;
  }
  draw(g,'room',...P(8,7),zoom);
  root.CityLivingRooms?.floor();
  const lobby=W.objects.find(o=>o.asset==='lobby');if(lobby)draw(g,'rug',...P(lobby.x,lobby.y,.6),zoom,.76);
  for(const o of W.objects){const q=P(o.x,o.y,.4);g.save();g.translate(...q);g.scale(1,.49);const radius=Math.max(16,Math.hypot(o.w,o.h)*24)*zoom;const grad=g.createRadialGradient(0,0,0,0,0,radius);grad.addColorStop(0,'#4c3d6230');grad.addColorStop(1,'#4c3d6200');g.fillStyle=grad;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();}
  const player={id:'@shop-player',x:p.x,y:p.y};
  const depth=o=>o.x+o.y+(o.asset?Math.min(o.w,o.h)*.15:0);
  for(const o of [...W.objects,...actors,player].sort((a,b)=>depth(a)-depth(b))){
   if(o===player){if(!seatedFixture)drawPlayer();continue;}
   if(o.kind==='remoteActor'){drawRemote(o);continue;}
   if(o.asset)draw(g,o.asset,...P(o.x,o.y,.8),zoom,o.scale||1);
   if(o===seatedFixture&&activeStation)drawPlayer(P(activeStation.seatX,activeStation.seatY,activeStation.seatZ));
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
 root.CityKekipShopAssets=Object.freeze({prepare,paint,inspect,status:()=>({name:'KEKIP Mağaza',version:6,phase,error,stylingWarning,styled:styled.size,loaded:images.size,total:keys.length+decorKeys.length+1})});
})(window);
