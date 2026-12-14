/* Dedicated city guide: an independent CC0 GLB, rasterized at a low cadence. */
(function(root){'use strict';
const URL='./assets/npcs/city-guide/cozy-villager-librarian.glb',SIZE=320,HEIGHT=82;
let status='idle',error='',task=null,scene=null,renderer=null,camera=null,mixer=null,clip=null,last=-Infinity,frame=null,foot=.86,drawCount=0,disposed=false;
function nameLabel(g,x,y,zoom,name){g.save();g.textAlign='center';g.font='600 '+Math.max(10,12*zoom)+'px system-ui';g.lineWidth=3;g.strokeStyle='#281c37';g.fillStyle='#fff';g.strokeText(name,x,y-HEIGHT*zoom-15);g.fillText(name,x,y-HEIGHT*zoom-15);g.restore()}
function fallback(g,x,y,zoom,name){root.CityNPCs?.drawMarker(g,x,y,zoom,name)}
async function prepare(){
 if(task||disposed)return task;status='loading';
 task=(async()=>{try{
  const [T,L]=await Promise.all([import('https://esm.sh/three@0.170.0'),import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0')]);
  const gltf=await new L.GLTFLoader().loadAsync(URL);if(disposed)return false;
  const model=gltf.scene;if(!model)throw Error('NPC modeli boş');
  const group=new T.Group();group.add(model);scene=new T.Scene();scene.add(group);
  const clips=gltf.animations||[];clip=clips.find(a=>/idle|stand|rest/i.test(a.name))||null;
  if(clip){mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();mixer.update(0)}
  group.updateMatrixWorld(true);const box=new T.Box3().setFromObject(group),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
  if(!Number.isFinite(size.y)||size.y<.01||box.isEmpty())throw Error('NPC boyutu geçersiz');
  model.position.sub(new T.Vector3(center.x,box.min.y,center.z));group.scale.setScalar(1.72/size.y);group.rotation.y=-Math.PI/8;group.updateMatrixWorld(true);
  const target=new T.Vector3(0,.88,0);camera=new T.OrthographicCamera(-1.45,1.45,1.45,-1.45,.01,30);
  camera.position.set(3.2,2.7,4.5);camera.lookAt(target);camera.updateMatrixWorld(true);
  const measured=new T.Box3().setFromObject(group),coords=[];for(const xx of [measured.min.x,measured.max.x])for(const yy of [measured.min.y,measured.max.y])for(const zz of [measured.min.z,measured.max.z])coords.push(new T.Vector3(xx,yy,zz).project(camera));
  const span=Math.max(...coords.map(v=>Math.abs(v.x)),...coords.map(v=>Math.abs(v.y)));if(span>.92){const f=span/.92;camera.left*=f;camera.right*=f;camera.top*=f;camera.bottom*=f;camera.updateProjectionMatrix()}
  const floor=new T.Vector3(0,0,0).project(camera);foot=(1-floor.y)/2;
  scene.add(new T.HemisphereLight(0xfff1df,0x715e99,2.0));const key=new T.DirectionalLight(0xffe4c7,2.4);key.position.set(-3,5,4);scene.add(key);const fill=new T.DirectionalLight(0xbba4ff,.65);fill.position.set(4,2,-4);scene.add(fill);
  renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:false,powerPreference:'low-power'});renderer.setPixelRatio(1);renderer.setSize(SIZE,SIZE,false);renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  frame=document.createElement('canvas');frame.width=frame.height=SIZE;renderFrame(0);status='ready';
  if(!mixer){renderer.dispose();renderer.forceContextLoss();renderer=null}
  return true;
 }catch(e){error=String(e?.message||e);status='error';console.warn('City guide GLB unavailable:',error);return false}})();return task
}
function renderFrame(t){if(!renderer)return;const dt=last===-Infinity?0:Math.min(.2,Math.max(0,(t-last)/1000));mixer?.update(dt);renderer.render(scene,camera);const ctx=frame.getContext('2d');ctx.clearRect(0,0,SIZE,SIZE);ctx.drawImage(renderer.domElement,0,0);last=t;drawCount++}
function draw(g,x,y,zoom,t,name='Şehir Rehberi'){
 if(status==='idle')void prepare();if(status!=='ready'||!frame){fallback(g,x,y,zoom,name);return false}
 if(mixer&&t-last>=125)renderFrame(t);
 const side=HEIGHT*zoom*1.95;g.save();g.fillStyle='#20182b55';g.beginPath();g.ellipse(x,y,15*zoom,6*zoom,0,0,Math.PI*2);g.fill();g.drawImage(frame,x-side/2,y-side*foot,side,side);g.restore();nameLabel(g,x,y,zoom,name);return true
}
function dispose(){disposed=true;renderer?.dispose();renderer?.forceContextLoss();renderer=null;scene?.traverse(o=>{o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[])m.dispose()});scene=null}
root.addEventListener('pagehide',e=>{if(!e.persisted)dispose()});
root.CityGuideModel=Object.freeze({prepare,draw,status:()=>({status,error,animation:clip?.name||null,drawCount})});
})(globalThis);
