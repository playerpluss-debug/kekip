/* KEKIP Mağaza — Nasha game-specific sprite asset loader.
   Source models are not distributed. Existing shop scene remains the fallback. */
(function(root){'use strict';
 const folder='./city-art/style-shop-nasha/';
 const required=[['zemin',0],['duvar',0],['pencere',0],['aydinlatma',0],['kasa',0],['yazar-kasa',0],['kiyafet-askisi',90],['ayakkabi-rafi',90],['sac-sergileme',90],['aksesuar-standi',0],['deneme-kabini',0],['perde',0],['bekleme-koltugu',0],['manken-platformu',0],['salon-halisi',0],['kasa-halisi',0],['katli-kumas',0],['alisveris-cantalari',0],['paket',0]];
 const core=[...new Set(required.map(a=>a[0]))];
 const images=new Map();let manifest=null,pending=null,nextRetry=0,phase='idle',error=null;
 const angle=n=>((Math.round(Number(n)/90)*90)%360+360)%360;
 function info(key,yaw=0){return manifest?.models?.[key]?.views?.[String(angle(yaw))]||null;}
 function load(key,yaw=0){
  const v=info(key,yaw);if(!v||!/^[-a-z0-9]+-\d{3}\.png$/.test(v.file))return Promise.reject(Error('Unknown shop asset: '+key));
  if(images.has(v.file))return images.get(v.file).promise;
  const record={image:new Image(),ready:false,promise:null};
  record.promise=new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{record.image.onload=record.image.onerror=null;reject(Error('Asset timeout: '+v.file));},12000);
   record.image.onload=()=>{clearTimeout(timer);if(record.image.naturalWidth!==v.size_px[0]||record.image.naturalHeight!==v.size_px[1]){reject(Error('Asset dimensions: '+v.file));return;}record.ready=true;resolve(record.image);};
   record.image.onerror=()=>{clearTimeout(timer);reject(Error('Asset missing: '+v.file));};
   record.image.src=folder+v.file;
  }).catch(e=>{if(images.get(v.file)===record)images.delete(v.file);throw e;});
  images.set(v.file,record);return record.promise;
 }
 function prepare(){
  if(phase==='ready')return Promise.resolve(true);
  if(pending)return pending;
  if(Date.now()<nextRetry)return Promise.resolve(false);
  phase='loading';error=null;
  pending=(async()=>{
   if(!manifest){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),10000);
    try{const response=await fetch(folder+'manifest.json',{signal:ctl.signal,cache:'no-cache'});if(!response.ok)throw Error('Mağaza asset manifest HTTP '+response.status);
     const data=await response.json();if(data.projection?.pixels_per_meter!==128||!core.every(k=>data.models?.[k]?.views?.['0']))throw Error('Invalid shop asset manifest');manifest=data;
    }finally{clearTimeout(timer);}
   }
   await Promise.all(required.map(([k,yaw])=>load(k,yaw)));phase='ready';return true;
  })().catch(e=>{phase='waiting';error=String(e.message||e);nextRetry=Date.now()+30000;return false;}).finally(()=>{pending=null;});
  return pending;
 }
 function draw(ctx,key,yaw,x,y,zoom,metersToTiles=1,anchor='origin'){
  const v=info(key,yaw),r=v&&images.get(v.file);if(!r?.ready)return false;
  const b=v.bounds_m,ppm=manifest.projection.pixels_per_meter;
  const scale=Math.SQRT2*48*metersToTiles*zoom/ppm;
  let ax=v.anchor_px[0],ay=v.anchor_px[1];
  if(anchor==='center-ground'){
   const cx=(b[0][0]+b[1][0])/2,cz=(b[0][2]+b[1][2])/2,cy=b[0][1];
   ax+=(cx-cz)*Math.SQRT1_2*ppm;
   ay+=((cx+cz)*Math.SQRT1_2*.5-cy*Math.sqrt(.75))*ppm;
  }
  ctx.drawImage(r.image,x-ax*scale,y-ay*scale,v.size_px[0]*scale,v.size_px[1]*scale);return true;
 }
 // The architecture uses one consistent original-model origin and scale.
 // Store furniture is sized individually against the shared collision footprints.
 function paint({g,P,W,zoom,width,height,p,actors=[],drawPlayer,drawRemote,seatedFixture=null}){
  if(phase!=='ready')return false;
  g.fillStyle='#211a2c';g.fillRect(0,0,width,height);
  const origin=P(8,7),room=16/8.7;
  for(const k of ['zemin','duvar','pencere','aydinlatma'])draw(g,k,0,...origin,zoom,room);
  const prop=(k,x,y,z=0,scale=1,yaw=0)=>draw(g,k,yaw,...P(x,y,z),zoom,scale,'center-ground');
  prop('salon-halisi',8,9.5,.5,1.65);
  prop('kasa-halisi',8,3.25,.5,1.05);
  const shadow=(o)=>{
   const q=P(o.x,o.y,.25);g.save();g.translate(q[0],q[1]);g.scale(1,.48);
   const radius=Math.max(15,Math.hypot(o.w,o.h)*19)*zoom;
   const gradient=g.createRadialGradient(0,0,0,0,0,radius);gradient.addColorStop(0,'#38223b45');gradient.addColorStop(1,'#38223b00');g.fillStyle=gradient;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
  };
  for(const o of W.objects)shadow(o);
  const player={id:'@shop-player',x:p.x,y:p.y};
  const depth=o=>o.x+o.y+(o.asset?Math.min(o.w,o.h)*.2:0);
  for(const o of [...W.objects,...actors,player].sort((a,b)=>depth(a)-depth(b))){
   if(o===player){if(!seatedFixture)drawPlayer();continue;}
   if(o.kind==='remoteActor'){drawRemote(o);continue;}
   if(!o.asset)continue;
   prop(o.asset,o.x,o.y,0,o.scale,o.yaw);
   if(o.kind==='shop-counter'){
    const h=1.15*o.scale*48*Math.sqrt(1.5);
    prop('yazar-kasa',o.x-.85,o.y-.03,h,.9);
    prop('paket',o.x+.95,o.y+.1,h,.85);
   }
   if(o.asset==='sac-sergileme')prop('katli-kumas',o.x,o.y,1.065*o.scale*48*Math.sqrt(1.5),.85,0);
   if(o.kind==='shop-fitting')prop('perde',o.x-o.w*.36,o.y+o.h*.47,0,o.scale);
   if(o===seatedFixture)drawPlayer(P(o.x,o.y,22*o.scale));
  }
  return true;
 }
 root.CityKekipShopAssets=Object.freeze({prepare,load,info,draw,paint,status:()=>({name:'KEKIP Mağaza',phase,error,models:Object.keys(manifest?.models||{}).length,loaded:[...images.values()].filter(r=>r.ready).length})});
})(window);
