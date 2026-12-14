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
  await page.evaluate(async({g,n})=>{
   const T=await import('three'),{GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
   const {loadGolgeCityActor}=await import('./golge-city-glb.mjs'),{loadGeceCityActor}=await import('./gece-city-v79.mjs'),{loadGeceFaceCorePreview}=await import('./gece-face-core-city.mjs');
   const {createAvatar30CityRenderer}=await import('./avatar30-city-renderer.mjs?v=126-face');
   const actors={};
   const view=createAvatar30CityRenderer({maxActors:3,golgeFactory:async({signal})=>actors.golge=await loadGolgeCityActor({THREE:T,loader:new GLTFLoader(),signal}),geceFactory:async({signal})=>{
    const loader=new GLTFLoader();const actor=await loadGeceCityActor({THREE:T,loader,signal,commonFaceBody:true});
    return actors.gece=await loadGeceFaceCorePreview({THREE:T,loader,signal,actor,natural:true});
   }});
   window.qa={view,actors,g,n};view.prepareRemote('remote-g','golge',g,0);view.prepareRemote('remote-n','gece',n,0);
  },{g,n});
  await page.waitForFunction(()=>window.qa.view.getActorStatus('remote-g')==='ready'&&window.qa.view.getActorStatus('remote-n')==='ready',null,{timeout:90000});
  const initial=await page.evaluate(()=>{
   const {view,actors,g,n}=window.qa;
   for(let i=0;i<20;i++){view.prepareRemote('remote-g','golge',g,0);view.prepareRemote('remote-n','gece',n,0);}
   return {mounts:view.stats.remoteLookMounts,g:!!actors.golge.model.getObjectByName('Golge_HairCards_Curls'),n:!!actors.gece.model.getObjectByName('gece_PreFitted_Hair'),gFace:actors.golge.cityClothing?.look?.face,nFace:actors.gece.cityClothing?.look?.face,error:view.stats.remoteLookError||null};
  });
  assert.deepEqual(initial,{mounts:2,g:true,n:true,gFace:g.face,nFace:n.face,error:null});
  await page.evaluate(changed=>window.qa.view.prepareRemote('remote-g','golge',changed,1),changed);
  await page.waitForFunction(()=>window.qa.view.getActorStatus('remote-g')==='ready'&&window.qa.view.stats.remoteLookMounts===3,null,{timeout:90000});
  const updated=await page.evaluate(()=>({hair:!!window.qa.actors.golge.model.getObjectByName('Golge_HairCards_02'),otherReady:window.qa.view.getActorStatus('remote-n')==='ready',count:window.qa.view.actorCount,gFace:window.qa.actors.golge.cityClothing?.look?.face,nFace:window.qa.actors.gece.cityClothing?.look?.face,error:window.qa.view.stats.remoteLookError||null}));
  assert.deepEqual(updated,{hair:true,otherReady:true,count:2,gFace:changed.face,nFace:n.face,error:null});
  await page.evaluate(()=>{const v=window.qa.view;v.remove('remote-g');v.remove('remote-n');if(v.actorCount!==0)throw Error('Remote cleanup failed');v.dispose();});
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'remote-wardrobe',initial,updated,sameRevisionNoReload:true,cleanupVerified:true,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();
