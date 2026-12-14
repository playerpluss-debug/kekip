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
  await page.route(origin+'/party-lab/fashion-thumbnails.html',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:'<!doctype html><html><head><meta charset="utf-8"><script type="importmap">{"imports":{"three":"https://esm.sh/three@0.170.0"}}</script></head><body></body></html>'}));
  await page.goto(origin+'/party-lab/fashion-thumbnails.html');
  const proposal=require('../city-fashion-price-proposal.json');
  const catalog=await page.evaluate(async()=>{
   const {COSMETIC_PRODUCTS}=await import('./avatar-premium-catalog.mjs?v=24');
   const {createShopTurntable}=await import('./city-kekip-shop-preview.mjs?v=3-clips');
   let turntable=null,current=null;
   window.makeThumb=async(p,angle=.25)=>{
    if(current!==p.character){turntable?.dispose();turntable=await createShopTurntable({character:p.character,faceCore:p.character==='gece'});current=p.character;}
    await turntable.selectProduct(p.id);
    const full=document.createElement('canvas');full.width=full.height=320;const g=full.getContext('2d',{willReadFrequently:true});
    if(!turntable.draw(g,angle))throw Error('No 3D render: '+p.id);
    const data=g.getImageData(0,0,320,320).data;let minX=320,minY=320,maxX=-1,maxY=-1,pixels=0;
    for(let y=0;y<320;y++)for(let x=0;x<320;x++){if(data[(y*320+x)*4+3]<35)continue;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);pixels++;}
    if(pixels<1000)throw Error('Empty product render: '+p.id);
    const h=maxY-minY+1,w=maxX-minX+1,head=['hair','hat','clip','earrings','glasses'].includes(p.slot);
    let y1=minY,y2=maxY+1;
    if(head)y2=minY+h*.42;
    else if(p.slot==='neck'){y1=minY+h*.22;y2=minY+h*.57;}
    else if(p.slot==='top'){y1=minY+h*.26;y2=minY+h*.76;}
    else if(['bottom','skirt'].includes(p.slot)){y1=minY+h*.45;y2=minY+h*.88;}
    else if(p.slot==='shoes')y1=minY+h*.76;
    const size=Math.min(320,Math.ceil(Math.max(w+12,y2-y1+12)));
    const x=Math.max(0,Math.min(320-size,(minX+maxX-size)/2)),y=Math.max(0,Math.min(320-size,(y1+y2-size)/2));
    const thumb=document.createElement('canvas');thumb.width=thumb.height=256;
    const ctx=thumb.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(full,x,y,size,size,0,0,256,256);
    return {image:thumb.toDataURL('image/png').split(',')[1],pixels};
   };
   window.closeThumbs=()=>turntable?.dispose();
   return [...COSMETIC_PRODUCTS].sort((a,b)=>a.character.localeCompare(b.character));
  });
  assert.equal(catalog.length,38);assert.equal(new Set(catalog.map(p=>p.id)).size,38);
  const directory=path.join(out,'fashion-thumbnails');fs.mkdirSync(directory,{recursive:true});
  const clipReview=process.env.KEKIP_CLIP_REVIEW==='1',selected=clipReview?catalog.filter(p=>p.slot==='clip'):catalog;
  if(clipReview)assert.equal(selected.length,3);
  const products=[];
  for(const p of selected){
   assert.equal(p.saleEnabled,false);assert.equal(p.priceKC,proposal.prices[p.id]);
   const thumb=await page.evaluate(p=>window.makeThumb(p),p);
   const filename=p.id+'.png';const bytes=Buffer.from(thumb.image,'base64');assert.ok(bytes.length>1000);
   fs.writeFileSync(path.join(directory,filename),bytes);
   if(clipReview){for(const [label,angle] of [['front',0],['side',Math.PI/3],['opposite',-Math.PI/3]]){const frame=await page.evaluate(({p,angle})=>window.makeThumb(p,angle),{p,angle});fs.writeFileSync(path.join(out,p.id+'-'+label+'.png'),Buffer.from(frame.image,'base64'));}}
   products.push({id:p.id,label:p.label,character:p.character,slot:p.slot,collection:p.collection,filename,proposedPriceKC:proposal.prices[p.id],visualApproved:p.visualApproved===true,pixels:thumb.pixels});
  }
  await page.evaluate(()=>window.closeThumbs());
  fs.writeFileSync(path.join(directory,'manifest.json'),JSON.stringify({status:'review-only',products},null,2));
  assert.deepEqual(errors,[]);assert.deepEqual(shaderErrors,[]);
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:clipReview?'premium-clip-review':'fashion-thumbnails',count:products.length,visualApproval:false,salesEnabled:false,errors,shaderErrors},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),visualApproval:false,frames,errors,shaderErrors,failures},null,2));console.error(e);process.exitCode=1;}
 finally{await browser?.close();server.close();}
})();
