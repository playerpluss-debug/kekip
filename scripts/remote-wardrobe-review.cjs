'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),three=path.resolve('node_modules/three'),out=path.resolve('premium-cosmetic-review');
fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const vendor=pathname.startsWith('/__three/'),base=vendor?three:root;
 const file=path.resolve(base,'.'+(vendor?pathname.slice(8):pathname));
 if(!file.startsWith(base+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('Access-Control-Allow-Origin','*');
 res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript':file.endsWith('.glb')?'model/gltf-binary':'application/octet-stream');
 fs.createReadStream(file).pipe(res);
});
(async()=>{
 let browser;const errors=[],shaderErrors=[],frames=[],failures=[];
 try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1150,height:900},deviceScaleFactor:1});
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(/shader error|VALIDATE_STATUS|GL_INVALID/i.test(m.text()))shaderErrors.push(m.text());});
  await page.route('https://esm.sh/three@0.170.0**',async route=>{
   const target=new URL(route.request().url()).pathname.replace('/three@0.170.0','')||'/build/three.module.js';
   const file=path.resolve(three,'.'+target);
   if(!file.startsWith(three+path.sep)||!fs.existsSync(file))return route.abort();
   await route.fulfill({status:302,headers:{location:origin+'/__three'+target,'access-control-allow-origin':'*'}});
  });
  await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js',route=>route.fulfill({status:302,headers:{location:origin+'/__three/build/three.module.js','access-control-allow-origin':'*'}}));
  await page.route(origin+'/party-lab/remote-look-review.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{"imports":{"three":"https://esm.sh/three@0.170.0"}}</script></head><body><canvas id="preview" width="800" height="500"></canvas></body></html>'}));
  await page.goto(origin+'/party-lab/remote-look-review.html');
  const {defaults}=require('../home-wardrobe');
  const g={...defaults(),hair:{style:'shortCurls',color:'silver'},face:{iris:'sapphire',shape:'almond',brow:'arch'}},n={...defaults(),hair:{style:'longNatural',color:'original'},face:{iris:'amethyst',shape:'open',brow:'soft'}},changed={...g,hair:{style:'sideSweep',color:'black'},face:{iris:'emerald',shape:'round',brow:'natural'}};
  g.items.gloves='aviator';n.items.skirt='rose';changed.items={...g.items,gloves:'none'};
  await page.evaluate(async({g,n})=>{
   const T=await import('three'),{GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
   const {loadGolgeCityActor}=await import('./golge-city-glb.mjs'),{loadGeceCityActor}=await import('./gece-city-v79.mjs'),{loadGeceFaceCorePreview}=await import('./gece-face-core-city.mjs');
   const {createAvatar30CityRenderer}=await import('./avatar30-city-renderer.mjs?v=126-face');
   const actors={},baselines={};
   // The renderer creates its own rig wrapper. Inspect the shared actual mesh attributes,
   // not fields attached only to that wrapper after the factory returns.
   function fingerprint(actor){
    const root=actor.character==='gece'?actor.model.getObjectByName('Gece_Natural_50'):actor.model;
    function hash(name,attribute){const a=root?.getObjectByName(name)?.geometry?.getAttribute(attribute);if(!a)throw Error('Missing face attribute '+name+'/'+attribute);let h=2166136261;const bits=new DataView(new ArrayBuffer(4));for(let i=0;i<a.count;i++)for(let j=0;j<Math.min(3,a.itemSize);j++){const v=j===0?a.getX(i):j===1?a.getY(i):a.getZ(i);if(!Number.isFinite(v))throw Error('Nonfinite face attribute');bits.setFloat32(0,v,true);h=Math.imul(h^bits.getUint32(0,true),16777619);}return (h>>>0).toString(16);}
    return {iris:hash('eye_L','color')+':'+hash('eye_R','color'),shape:hash('eye_L','position')+':'+hash('eye_R','position'),brow:hash('head_neck_implicit','color')};
   }
   function record(ch,actor){actors[ch]=actor;baselines[ch]=fingerprint(actor);return actor;}
   const view=createAvatar30CityRenderer({maxActors:3,golgeFactory:async({signal})=>record('golge',await loadGolgeCityActor({THREE:T,loader:new GLTFLoader(),signal})),geceFactory:async({signal})=>{
    const loader=new GLTFLoader();const actor=await loadGeceCityActor({THREE:T,loader,signal,commonFaceBody:true});
    return record('gece',await loadGeceFaceCorePreview({THREE:T,loader,signal,actor,natural:true}));
   }});
   window.qa={view,actors,baselines,fingerprint,g,n};view.prepareRemote('remote-g','golge',g,0);view.prepareRemote('remote-n','gece',n,0);
  },{g,n});
  await page.waitForFunction(()=>window.qa.view.getActorStatus('remote-g')==='ready'&&window.qa.view.getActorStatus('remote-n')==='ready',null,{timeout:90000});
  assert.deepEqual(await page.evaluate(()=>({gloves:!!window.qa.actors.golge.model.getObjectByName('draft-aviator-glove-cuff-L'),skirt:!!window.qa.actors.gece.model.getObjectByName('draft-rose-skirt-0')})),{gloves:true,skirt:true});
  const initial=await page.evaluate(()=>{
   const {view,actors,baselines,fingerprint,g,n}=window.qa;
   for(let i=0;i<20;i++){view.prepareRemote('remote-g','golge',g,0);view.prepareRemote('remote-n','gece',n,0);}
   return {mounts:view.stats.remoteLookMounts,g:!!actors.golge.model.getObjectByName('Golge_HairCards_Curls'),n:!!actors.gece.model.getObjectByName('gece_PreFitted_Hair'),gFace:fingerprint(actors.golge),nFace:fingerprint(actors.gece),baselineG:baselines.golge,baselineN:baselines.gece,error:view.stats.remoteLookError||null};
  });
  assert.deepEqual({mounts:initial.mounts,g:initial.g,n:initial.n,error:initial.error},{mounts:2,g:true,n:true,error:null});
  for(const slot of ['iris','shape','brow']){assert.notEqual(initial.gFace[slot],initial.baselineG[slot],'Gölge '+slot+' unchanged from original');assert.notEqual(initial.nFace[slot],initial.baselineN[slot],'Gece '+slot+' unchanged from original');}
  await page.evaluate(changed=>window.qa.view.prepareRemote('remote-g','golge',changed,1),changed);
  await page.waitForFunction(()=>window.qa.view.getActorStatus('remote-g')==='ready'&&window.qa.view.stats.remoteLookMounts===3,null,{timeout:90000});
  assert.deepEqual(await page.evaluate(()=>({gloves:!!window.qa.actors.golge.model.getObjectByName('draft-aviator-glove-cuff-L'),skirt:!!window.qa.actors.gece.model.getObjectByName('draft-rose-skirt-0')})),{gloves:false,skirt:true});
  const updated=await page.evaluate(()=>({hair:!!window.qa.actors.golge.model.getObjectByName('Golge_HairCards_02'),otherReady:window.qa.view.getActorStatus('remote-n')==='ready',count:window.qa.view.actorCount,gFace:window.qa.fingerprint(window.qa.actors.golge),nFace:window.qa.fingerprint(window.qa.actors.gece),baselineG:window.qa.baselines.golge,error:window.qa.view.stats.remoteLookError||null}));
  assert.deepEqual({hair:updated.hair,otherReady:updated.otherReady,count:updated.count,error:updated.error},{hair:true,otherReady:true,count:2,error:null});
  for(const slot of ['iris','shape','brow']){assert.notEqual(updated.gFace[slot],updated.baselineG[slot],'Updated Gölge '+slot+' unchanged from original');assert.notEqual(updated.gFace[slot],initial.gFace[slot],'Updated Gölge '+slot+' unchanged from prior look');}assert.deepEqual(updated.nFace,initial.nFace,'Gece face changed with another player');
  await page.evaluate(()=>{const v=window.qa.view;v.remove('remote-g');v.remove('remote-n');if(v.actorCount!==0)throw Error('Remote cleanup failed');v.dispose();});
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'remote-wardrobe',initial,updated,sameRevisionNoReload:true,faceMeshAttributesVerified:true,otherPlayerFacePreserved:true,cleanupVerified:true,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();
