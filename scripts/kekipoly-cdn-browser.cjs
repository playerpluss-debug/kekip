'use strict';
// One bounded, read-only check of the pinned Cloudflare distribution.
// Run from GitHub Actions; never request the Render origin.
const {chromium}=require('playwright'),express=require('express'),path=require('node:path'),assert=require('node:assert/strict');
const origin='https://5c08d287.kekip-assets.pages.dev';
const image='/images/avatar-wings/wing_frost.webp',model='/party-lab/Golge_GUNCEL_ORTAK_CORE.glb';
(async()=>{
 const app=express();
 app.use('/three',express.static(path.resolve('node_modules/three')));
 app.get('/',(_,res)=>res.type('html').send('<!doctype html><meta charset="utf-8"><script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script><canvas id="view"></canvas>'));
 const server=app.listen(0,'127.0.0.1');let browser;
 try{
  await new Promise(r=>server.once('listening',r));
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  const page=await browser.newPage({viewport:{width:640,height:480}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  const result=await page.evaluate(async({origin,image,model})=>{
   const requireOk=(v,msg)=>{if(!v)throw Error(msg)};
   const manifestResponse=await fetch(origin+'/media-manifest.json',{mode:'cors',credentials:'omit'});
   requireOk(manifestResponse.ok,'Manifest HTTP '+manifestResponse.status);
   const manifest=await manifestResponse.json();requireOk(manifest.version===1&&manifest.files,'Invalid manifest');
   const imageHash='d28d1313b902de75d0030acd0ba1715763a6d815a854148c6847211eb174838a';
   const modelHash='3f02a7fcb9024341d09e7138395e0063e21885c9b34103c16607006378a103a8';
   async function verified(key,hash){
    const entry=manifest.files[key];requireOk(entry&&entry.sha256===hash&&entry.url==='/media-v1/'+hash+key,'Pinned alias mismatch: '+key);
    const url=origin+entry.url;
    const r=await fetch(url,{mode:'cors',credentials:'omit'});
    requireOk(r.ok,'Media HTTP '+r.status);
    requireOk(/max-age=31536000/i.test(r.headers.get('cache-control')||'')&&/immutable/i.test(r.headers.get('cache-control')||''),'Immutable cache header missing: '+key);
    const bytes=await r.arrayBuffer();requireOk(bytes.byteLength===entry.size,'Media size mismatch: '+key);
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
    requireOk(digest===hash,'Media SHA-256 mismatch: '+key);
    return {url,bytes,type:r.headers.get('content-type')};
   }
   const pic=await verified(image,imageHash);
   const bitmap=await createImageBitmap(new Blob([pic.bytes],{type:pic.type||'image/webp'}));
   const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d');ctx.drawImage(bitmap,0,0,1,1);ctx.getImageData(0,0,1,1);bitmap.close();
   const glb=await verified(model,modelHash);
   const T=await import('three'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
   const loaded=await new GLTFLoader().parseAsync(glb.bytes,new URL('.',glb.url).href);
   const object=loaded.scene,bounds=new T.Box3().setFromObject(object),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   requireOk(!bounds.isEmpty()&&[size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0),'Avatar has invalid bounds');
   let meshes=0,skinned=0,textures=0;
   object.traverse(o=>{if(o.isMesh){meshes++;if(o.isSkinnedMesh)skinned++;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m)for(const v of Object.values(m))if(v?.isTexture)textures++;}});
   requireOk(meshes>0&&skinned>0,'Missing avatar geometry or rig');
   const scene=new T.Scene();scene.background=new T.Color('#252038');scene.add(object,new T.HemisphereLight(0xfff0ff,0x55466f,2.5));
   const light=new T.DirectionalLight(0xffdfb2,2.5);light.position.set(2,4,5);scene.add(light);
   const renderer=new T.WebGLRenderer({canvas:document.getElementById('view'),antialias:true,preserveDrawingBuffer:true});renderer.setSize(640,480);renderer.outputColorSpace=T.SRGBColorSpace;
   const camera=new T.PerspectiveCamera(36,640/480,.01,Math.max(100,size.length()*20));
   const distance=size.length()*1.7;
   camera.position.copy(center).add(new T.Vector3(0,size.y*.12,distance));camera.lookAt(center);renderer.render(scene,camera);
   const first={...renderer.info.render};requireOk(first.calls>0&&first.triangles>0,'No rendered avatar geometry');
   camera.position.copy(center).add(new T.Vector3(distance,size.y*.12,0));camera.lookAt(center);renderer.render(scene,camera);
   requireOk(renderer.info.render.triangles>0,'Side camera did not render avatar');
   const report={manifestEntries:Object.keys(manifest.files).length,imageBytes:pic.bytes.byteLength,modelBytes:glb.bytes.byteLength,meshes,skinned,textures,triangles:first.triangles};
   renderer.dispose();return report;
  },{origin,image,model});
  assert.deepEqual(errors,[]);
  console.log('Pinned CDN cross-origin browser, immutable SHA-256, image decode, GLB rig and two WebGL camera frames verified:',JSON.stringify(result));
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1});
