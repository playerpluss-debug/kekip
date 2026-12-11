/* KEKIP Mağaza — Nasha game-specific sprite asset loader.
   Source models are not distributed. Existing shop scene remains the fallback. */
(function(root){'use strict';
 const folder='./city-art/style-shop-nasha/';
 const core=['zemin','duvar','pencere','giris','cephe','aydinlatma'];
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
   await Promise.all(core.map(k=>load(k,0)));phase='ready';return true;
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
 root.CityKekipShopAssets=Object.freeze({prepare,load,info,draw,status:()=>({name:'KEKIP Mağaza',phase,error,models:Object.keys(manifest?.models||{}).length,loaded:[...images.values()].filter(r=>r.ready).length})});
})(window);
