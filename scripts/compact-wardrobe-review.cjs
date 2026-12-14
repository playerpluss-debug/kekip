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
  // Use the actual home dialog markup and stylesheet, with the actual Gölge
  // actor and production wardrobe controller. No account/database mutations.
  const home=fs.readFileSync(path.join(root,'party-lab/home-studio.html'),'utf8');
  const styles=[...home.matchAll(/<style[\s\S]*?<\/style>/g)].map(m=>m[0]).join('');
  const dialog=home.match(/<dialog id="wardrobeDialog"[\s\S]*?<\/dialog>/)?.[0];
  assert.ok(styles&&dialog);
  await page.route(origin+'/party-lab/wardrobe-review.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script type="importmap">{"imports":{"three":"https://esm.sh/three@0.170.0"}}</script>'+styles+'</head><body>'+dialog+'</body></html>'}));
  await page.goto(origin+'/party-lab/wardrobe-review.html');
  await page.evaluate(async()=>{
   const T=await import('three');
   const {GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
   const {loadGolgeCityActor}=await import('./golge-city-glb.mjs');
   const m=await import('./home-wardrobe.mjs?v=18-compact-grid');
   const owned=['naturalLayers','sideSweep','shortCurls'].map(id=>'avatar.golge.hair.'+id).concat('avatar.golge.face.iris.sapphire','avatar.golge.face.shape.almond','avatar.golge.face.brow.arch','avatar.golge.guardian.glasses','avatar.golge.aviator.gloves');
   const original={colors:{top:'original',bottom:'original',shoes:'original'},items:Object.fromEntries(['top','bottom','shoes','earrings','clip','hat','glasses','skirt','neck'].map(s=>[s,'none'])),hair:{style:'naturalLayers',color:'original'}};
   const actor=await loadGolgeCityActor({THREE:T,loader:new GLTFLoader()});
   const parent=new T.Group();parent.add(actor.avatar);
   const controller=await m.createHomeLook(T,actor,{look:original});
   window.qa={actor,controller,owned,original,saves:[],last:null,
    async open(){const dialog=document.querySelector('#wardrobeDialog');dialog.showModal();await m.openHomeFittingRoom({THREE:T,actor,controller,dialog,data:{owned,legacy:[],username:'qa'},api:async(key,payload)=>{if(key!=='home-wardrobe-save')throw Error('Unexpected API');window.qa.saves.push(payload);return {look:payload.look}},onClose:r=>{window.qa.last=r}});},
    helpers:{all:m.wardrobeHairProducts('golge',owned),partial:m.wardrobeHairProducts('golge',owned.slice(0,1)),other:m.wardrobeHairProducts('gece',owned)}};
   await window.qa.open();
  });
  const helpers=await page.evaluate(()=>window.qa.helpers);
  assert.equal(helpers.all.length,4);assert.equal(helpers.partial.length,2);assert.equal(helpers.other.length,0);
  const wardrobe=page.locator('#wardrobeDialog'),hairTab=page.locator('#wardrobeTabs [data-tab="hair"]'),dye=page.locator('#wardrobeHairColor');
  const layouts=[];
  async function verifyLayout(name){
   await page.waitForFunction(()=>{const l=document.querySelector('#wardrobeItems');return l.clientHeight>0&&l.querySelectorAll('.wardrobeCard').length>0&&l.scrollHeight-l.clientHeight<=2;},null,{timeout:5000});
   const layout=await page.evaluate(()=>{const dialog=document.querySelector('#wardrobeDialog'),list=document.querySelector('#wardrobeItems'),tabs=document.querySelector('#wardrobeTabs');return {dialogOverflow:dialog.scrollHeight-dialog.clientHeight,listOverflow:list.scrollHeight-list.clientHeight,tabsOverflow:tabs.scrollWidth-tabs.clientWidth,visibleCards:list.querySelectorAll('.wardrobeCard').length}});
   assert.ok(layout.dialogOverflow<=2,JSON.stringify(layout));assert.ok(layout.listOverflow<=2,JSON.stringify(layout));assert.ok(layout.tabsOverflow<=2,JSON.stringify(layout));
   layouts.push({name,...layout});await wardrobe.screenshot({path:path.join(out,name+'.png')});frames.push(name);
  }
  async function pick(id){
   const card=page.locator('#wardrobeItems [data-product="hair.'+id+'"]');
   if(!await card.count()){await page.locator('#wardrobeNext').click();}
   await card.click();await page.waitForFunction(id=>window.qa.controller.look.hair?.style===id,id,{timeout:30000});
   await page.waitForFunction(()=>!document.querySelector('#wardrobeApply').disabled);
  }
  await hairTab.click();assert.equal(await dye.locator('option').count(),11);assert.equal(await page.locator('#wardrobeCount').innerText(),'4 parça');
  await verifyLayout('wardrobe-desktop');
  await pick('shortCurls');await dye.selectOption('silver');
  await page.waitForFunction(()=>window.qa.controller.look.hair?.color==='silver');await page.waitForFunction(()=>!document.querySelector('#wardrobeApply').disabled);
  await verifyLayout('wardrobe-desktop-curls');
  await page.setViewportSize({width:390,height:844});await verifyLayout('wardrobe-mobile');
  await page.setViewportSize({width:360,height:640});await verifyLayout('wardrobe-small-mobile');
  await page.locator('#wardrobeClose').click();await wardrobe.waitFor({state:'hidden'});
  assert.deepEqual(await page.evaluate(()=>window.qa.controller.look),await page.evaluate(()=>window.qa.original));
  assert.equal(await page.evaluate(()=>window.qa.saves.length),0);
  await page.setViewportSize({width:1150,height:900});
  await page.evaluate(()=>window.qa.open());await hairTab.click();await pick('sideSweep');await dye.selectOption('silver');
  await page.waitForFunction(()=>window.qa.controller.look.hair?.color==='silver');await page.waitForFunction(()=>!document.querySelector('#wardrobeApply').disabled);
  await page.locator('#wardrobeTabs [data-tab="face"]').click();
  await page.locator('#wardrobeItems [data-product="avatar.golge.face.iris.sapphire"]').click();
  await page.waitForFunction(()=>window.qa.controller.look.face?.iris==='sapphire'&&!document.querySelector('#wardrobeApply').disabled);
  async function pickFace(id,slot,style){await page.locator('#wardrobeSearch').fill('');const card=page.locator('#wardrobeItems [data-product="'+id+'"]');if(!await card.count()){await page.locator('#wardrobeNext').click();}await card.click();await page.waitForFunction(({slot,style})=>window.qa.controller.look.face?.[slot]===style&&!document.querySelector('#wardrobeApply').disabled,{slot,style});}
  await pickFace('avatar.golge.face.shape.almond','shape','almond');await pickFace('avatar.golge.face.brow.arch','brow','arch');
  await page.locator('#wardrobeTabs [data-tab="accessory"]').click();await page.locator('[data-product="avatar.golge.guardian.glasses"]').click();await page.waitForFunction(()=>window.qa.controller.look.items.glasses==='guardian'&&!document.querySelector('#wardrobeApply').disabled);
  await page.locator('#wardrobeTabs [data-tab="face"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-product="avatar.golge.face.iris.sapphire"] img')?.dataset.preview==='model',null,{timeout:90000});
  await verifyLayout('golge-face-closeup');
  await page.locator('#wardrobeTabs [data-tab="accessory"]').click();await page.locator('#wardrobeSearch').fill('Pilot Deri');await page.locator('[data-product="avatar.golge.aviator.gloves"]').click();await page.waitForFunction(()=>window.qa.controller.look.items.gloves==='aviator'&&!document.querySelector('#wardrobeApply').disabled);assert.equal(await page.evaluate(()=>!!window.qa.actor.model.getObjectByName('draft-aviator-glove-cuff-L')),true);
  await page.locator('#wardrobeApply').click();await wardrobe.waitFor({state:'hidden'});
  const saved=await page.evaluate(()=>window.qa.saves[0]);assert.deepEqual(saved.look.hair,{style:'sideSweep',color:'silver'});assert.deepEqual(saved.look.face,{iris:'sapphire',shape:'almond',brow:'arch'});assert.equal(saved.look.items.glasses,'guardian');assert.equal(saved.look.items.gloves,'aviator');
  async function verifyCityReturn(expected,ch,groupName){
   const result=await page.evaluate(async({expected,ch,groupName})=>{
    const {mountAccountCityLook}=await import('./city-account-wardrobe.mjs?v=11-face');
    window.qa.controller.dispose();
    const calls=[];
    const fetchImpl=async(url,options)=>{calls.push({url,method:options.method,body:JSON.parse(options.body),cache:options.cache});return {ok:true,json:async()=>({username:'qa',character:ch,saved:true,look:expected})}};
    const control=await mountAccountCityLook(window.qa.actor,{fetchImpl,allowLocalHair:false});
    if(!control)throw Error('Account city look not mounted');
    window.qa.controller=control;
    return {look:control.look,calls,hairMounted:!!window.qa.actor.model.getObjectByName(groupName)};
   },{expected,ch,groupName});
   assert.deepEqual(result.look,expected);assert.equal(result.hairMounted,true);
   assert.deepEqual(result.calls,[{url:'/api/account/home-wardrobe-read',method:'POST',body:{character:ch},cache:'no-store'}]);
  }
  await verifyCityReturn(saved.look,'golge','Golge_HairCards_02');assert.equal(await page.evaluate(()=>!!window.qa.actor.model.getObjectByName('draft-aviator-glove-cuff-L')),true);
  const account=require('../home-wardrobe.js');assert.deepEqual(account.cleanLook('golge',saved.look,['avatar.golge.hair.sideSweep','avatar.golge.face.iris.sapphire','avatar.golge.face.shape.almond','avatar.golge.face.brow.arch','avatar.golge.guardian.glasses','avatar.golge.aviator.gloves']).hair,saved.look.hair);
  assert.throws(()=>account.cleanLook('golge',saved.look,[]),e=>e.status===403);
  await page.evaluate(()=>{window.qa.controller.dispose();window.qa.actor.dispose()});
  await page.evaluate(async()=>{
   const T=await import('three'),{GLTFLoader}=await import('https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js?deps=three@0.170.0');
   const loader=new GLTFLoader(),{loadGeceCityActor}=await import('./gece-city-v79.mjs'),{loadGeceFaceCorePreview}=await import('./gece-face-core-city.mjs'),m=await import('./home-wardrobe.mjs?v=18-compact-grid');
   let actor=await loadGeceCityActor({THREE:T,loader,commonFaceBody:true});actor=await loadGeceFaceCorePreview({THREE:T,loader,actor,natural:true});
   const owned=['bunsNatural','longNatural','ponyNatural','bobNatural'].map(id=>'avatar.gece.hair.'+id).concat('avatar.gece.face.brow.soft','avatar.gece.face.iris.amethyst','avatar.gece.face.shape.open','avatar.gece.moonlight.glasses','avatar.gece.rose.skirt');
   const original={...window.qa.original,hair:{style:'longNatural',color:'original'}};
   const parent=new T.Group();parent.add(actor.avatar);const controller=await m.createHomeLook(T,actor,{look:original});
   window.qa={actor,controller,owned,original,saves:[],last:null,async open(){const dialog=document.querySelector('#wardrobeDialog');dialog.showModal();await m.openHomeFittingRoom({THREE:T,actor,controller,dialog,data:{owned,legacy:[],username:'qa'},api:async(key,payload)=>{if(key!=='home-wardrobe-save')throw Error('Unexpected API');window.qa.saves.push(payload);return {look:payload.look}},onClose:r=>{window.qa.last=r}});}};
   await window.qa.open();
  });
  await hairTab.click();assert.equal(await page.locator('#wardrobeCount').innerText(),'5 parça');assert.equal(await dye.locator('option').count(),11);
  for(const id of ['bunsNatural','longNatural','ponyNatural','bobNatural']){
   await page.locator('#wardrobePrev').click({force:true,timeout:1000}).catch(()=>{});
   await pick(id);
   assert.equal(await page.evaluate(()=>!!window.qa.actor.model.getObjectByName('gece_PreFitted_Hair')),true);
   await verifyLayout('gece-'+id);
  }
  await dye.selectOption('silver');await page.waitForFunction(()=>window.qa.controller.look.hair?.color==='silver');await page.waitForFunction(()=>!document.querySelector('#wardrobeApply').disabled);
  await page.locator('#wardrobeTabs [data-tab="face"]').click();
  await page.locator('#wardrobeItems [data-product="avatar.gece.face.brow.soft"]').click();
  await page.waitForFunction(()=>window.qa.controller.look.face?.brow==='soft'&&!document.querySelector('#wardrobeApply').disabled);
  await pickFace('avatar.gece.face.iris.amethyst','iris','amethyst');await pickFace('avatar.gece.face.shape.open','shape','open');
  await page.locator('#wardrobeTabs [data-tab="accessory"]').click();await page.locator('[data-product="avatar.gece.moonlight.glasses"]').click();await page.waitForFunction(()=>window.qa.controller.look.items.glasses==='moonlight'&&!document.querySelector('#wardrobeApply').disabled);
  await page.locator('#wardrobeTabs [data-tab="face"]').click();
  await page.waitForFunction(()=>document.querySelector('[data-product="avatar.gece.face.brow.soft"] img')?.dataset.preview==='model',null,{timeout:90000});
  await verifyLayout('gece-face-closeup');
  await page.locator('#wardrobeTabs [data-tab="bottom"]').click();await page.locator('#wardrobeSearch').fill('Gül İşlemeli');await page.locator('[data-product="avatar.gece.rose.skirt"]').click();await page.waitForFunction(()=>window.qa.controller.look.items.skirt==='rose'&&!document.querySelector('#wardrobeApply').disabled);assert.equal(await page.evaluate(()=>!!window.qa.actor.model.getObjectByName('draft-rose-skirt-0')),true);
  await page.locator('#wardrobeApply').click();await wardrobe.waitFor({state:'hidden'});
  const geceSaved=await page.evaluate(()=>window.qa.saves[0]);assert.deepEqual(geceSaved.look.hair,{style:'bobNatural',color:'silver'});assert.deepEqual(geceSaved.look.face,{iris:'amethyst',shape:'open',brow:'soft'});assert.equal(geceSaved.look.items.glasses,'moonlight');assert.equal(geceSaved.look.items.skirt,'rose');
  assert.deepEqual(account.cleanLook('gece',geceSaved.look,['avatar.gece.hair.bobNatural','avatar.gece.face.brow.soft','avatar.gece.face.iris.amethyst','avatar.gece.face.shape.open','avatar.gece.moonlight.glasses','avatar.gece.rose.skirt']).hair,geceSaved.look.hair);
  assert.throws(()=>account.cleanLook('gece',geceSaved.look,[]),e=>e.status===403);
  assert.throws(()=>account.cleanLook('golge',geceSaved.look,['avatar.gece.hair.bobNatural']));
  await verifyCityReturn(geceSaved.look,'gece','gece_PreFitted_Hair');assert.equal(await page.evaluate(()=>!!window.qa.actor.model.getObjectByName('draft-rose-skirt-0')),true);
  await page.evaluate(()=>{window.qa.controller.dispose();window.qa.actor.dispose()});
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'compact-wardrobe',layouts,styleCards:4,dyeOptions:11,cancelVerified:true,savePayloadVerified:true,ownershipVerified:true,geceHairStylesTested:4,geceSaveVerified:true,cityReturnVerified:['gece','golge'],faceSaveAndReturnVerified:['gece','golge'],combinedFaceHairGlassesVerified:true,frames,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();
