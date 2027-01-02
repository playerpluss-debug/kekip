/* Independent CC0 librarian. Pre-rendered idle poses; no permanent NPC WebGL context. */
(function(root){'use strict';
const URL='./assets/npcs/city-guide/cozy-villager-librarian.glb',SIZE=320,HEIGHT=80,POSES=9,PERIOD=5200;
function alphaBounds(rgba,w,h){let l=w,r=-1,t=h,b=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>32){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}return r<0?null:{left:l,right:r,top:t,bottom:b}}
function idleIndex(t,reduced=false){if(reduced)return (POSES-1)/2;const phase=((t%PERIOD)+PERIOD)%PERIOD/PERIOD;return Math.round((.5-.5*Math.cos(phase*Math.PI*2))*(POSES-1))}
function rasterMetrics(bounds){const top=Math.min(...bounds.map(b=>b.top)),bottom=Math.max(...bounds.map(b=>b.bottom));return {height:Math.max(1,bottom-top+1),bottom}}
if(typeof module==='object'&&module.exports){module.exports={alphaBounds,idleIndex,rasterMetrics,POSES,PERIOD};return}
let status='idle',error='',task=null,frames=[],metrics=null,drawCount=0,disposed=false;
const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)');
function nameLabel(g,x,y,zoom,name){g.save();g.textAlign='center';g.font='600 '+Math.max(10,12*zoom)+'px system-ui';g.lineWidth=3;g.strokeStyle='#281c37';g.fillStyle='#fff';g.strokeText(name,x,y-HEIGHT*zoom-13);g.fillText(name,x,y-HEIGHT*zoom-13);g.restore()}
function fallback(g,x,y,zoom,name){root.CityNPCs?.drawMarker(g,x,y,zoom,name)}
function cleanup(renderer,scene){try{scene?.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){for(const value of Object.values(m))if(value?.isTexture)value.dispose();m.dispose()}})}finally{renderer?.dispose();renderer?.forceContextLoss()}}
async function prepare(){
 if(task||disposed)return task;status='loading';
 task=(async()=>{let renderer=null,scene=null;try{
  // Use the same nine poses baked offline. Never create a second GPU
  // context on the startup path when the atlas is available.
  if(!root.bakingGuide)try{
   const image=new Image();
   image.src='./assets/npcs/city-guide/poses-v4.png';
   await image.decode();
   if(disposed)return false;
   if(image.naturalWidth!==SIZE*3||image.naturalHeight!==SIZE*3)throw Error('Invalid guide atlas');
   const poses=[];
   for(let i=0;i<POSES;i++){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=SIZE;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,i%3*SIZE,Math.floor(i/3)*SIZE,SIZE,SIZE,0,0,SIZE,SIZE);
    const bounds=alphaBounds(ctx.getImageData(0,0,SIZE,SIZE).data,SIZE,SIZE);
    if(!bounds)throw Error('Empty pose');
    poses.push({canvas,bounds});
   }
   frames=poses;metrics=rasterMetrics(poses.map(p=>p.bounds));drawCount=POSES;status='ready';return true;
  }catch{if(disposed)return false;} // Original GLB fallback for missing deployments.
  const [T,L]=await Promise.all([import('https://esm.sh/three@0.170.0'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0')]);
  const gltf=await new L.GLTFLoader().loadAsync(URL);scene=new T.Scene();const model=gltf.scene;
  if(!model)throw Error('NPC modeli boş');if(disposed){scene.add(model);return false}
  // Separate pivot and offset: scale the original model without editing its mesh or materials.
  const pivot=new T.Group(),offset=new T.Group();offset.add(model);pivot.add(offset);scene.add(pivot);
  pivot.updateMatrixWorld(true);const box=new T.Box3().setFromObject(pivot),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  if(!Number.isFinite(size.y)||size.y<.01||box.isEmpty())throw Error('NPC boyutu geçersiz');
  offset.position.set(-center.x,-box.min.y,-center.z);pivot.scale.setScalar(1.72/size.y);pivot.rotation.y=-Math.PI/8;pivot.updateMatrixWorld(true);
  const camera=new T.OrthographicCamera(-1.65,1.65,1.65,-1.65,.01,30);
  camera.position.set(3.2,2.7,4.5);camera.lookAt(0,.88,0);camera.updateMatrixWorld(true);
  const measured=new T.Box3().setFromObject(pivot),coords=[];for(const x of [measured.min.x,measured.max.x])for(const y of [measured.min.y,measured.max.y])for(const z of [measured.min.z,measured.max.z])coords.push(new T.Vector3(x,y,z).project(camera));
  const span=Math.max(...coords.map(v=>Math.max(Math.abs(v.x),Math.abs(v.y))));if(span>.85){const f=span/.85;camera.left*=f;camera.right*=f;camera.top*=f;camera.bottom*=f;camera.updateProjectionMatrix()}
  scene.add(new T.HemisphereLight(0xfff1df,0x715e99,2.0));const key=new T.DirectionalLight(0xffe4c7,2.4);key.position.set(-3,5,4);scene.add(key);const fill=new T.DirectionalLight(0xbba4ff,.65);fill.position.set(4,2,-4);scene.add(fill);
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.setSize(SIZE,SIZE,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  const bounds=[],next=[];
  for(let i=0;i<POSES;i++){
   if(disposed)return false;
   // Only a tiny grounded turn; the asset is unrigged. No fake limb deformation or bobbing.
   pivot.rotation.y=-Math.PI/8+(i/(POSES-1)-.5)*.12;pivot.updateMatrixWorld(true);
   renderer.render(scene,camera);
   const canvas=document.createElement('canvas');canvas.width=canvas.height=SIZE;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(renderer.domElement,0,0);
   const b=alphaBounds(ctx.getImageData(0,0,SIZE,SIZE).data,SIZE,SIZE);if(!b||b.top===0||b.bottom===SIZE-1||b.left===0||b.right===SIZE-1)throw Error('NPC görüntüsü kırpılmış veya boş');
   bounds.push(b);next.push({canvas,bounds:b});drawCount++;
   // Yield between frames to avoid a noticeable loading hitch.
   if(i<POSES-1)await new Promise(resolve=>requestAnimationFrame(resolve));
  }
  metrics=rasterMetrics(bounds);frames=next;status='ready';return true;
 }catch(e){if(!disposed){error=String(e?.message||e);status='error';console.warn('City guide GLB unavailable:',error)}return false}finally{cleanup(renderer,scene)}})();return task
}
function draw(g,x,y,zoom,t,name='Şehir Rehberi'){
 if(status==='idle')void prepare();if(status!=='ready'||!frames.length){fallback(g,x,y,zoom,name);return false}
 const pose=frames[idleIndex(t,reduced?.matches)],scale=HEIGHT*zoom/metrics.height,side=SIZE*scale;
 g.save();g.fillStyle='#20182b55';g.beginPath();g.ellipse(x,y,15*zoom,6*zoom,0,0,Math.PI*2);g.fill();
 g.drawImage(pose.canvas,x-side/2,y-(pose.bounds.bottom+1)*scale,side,side);g.restore();nameLabel(g,x,y,zoom,name);return true
}
function drawPortrait(canvas){if(status!=='ready'||!frames.length||!canvas)return false;const pose=frames[(POSES-1)/2],b=pose.bounds,ctx=canvas.getContext('2d');if(!ctx)return false;const h=Math.max(1,(b.bottom-b.top+1)*.58),cx=(b.left+b.right)/2,w=Math.min(SIZE,h*1.15),sx=Math.max(0,Math.min(SIZE-w,cx-w/2)),sy=Math.max(0,b.top-4),sh=Math.min(SIZE-sy,h+8),scale=Math.min(canvas.width/w,canvas.height/sh)*.94;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(pose.canvas,sx,sy,w,sh,(canvas.width-w*scale)/2,(canvas.height-sh*scale)/2,w*scale,sh*scale);return true}
function dispose(){disposed=true;frames=[];metrics=null}
root.addEventListener('pagehide',e=>{if(!e.persisted)dispose()});
root.CityGuideModel=Object.freeze({prepare,draw,drawPortrait,status:()=>({status,error,animation:'cached-grounded-idle',drawCount,frames:frames.length,webglActive:status==='loading'})});
})(globalThis);
