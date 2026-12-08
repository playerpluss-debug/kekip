'use strict';
// Isolated diagnosis of original legacy image payloads versus patched runtime.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const assets=require('../public/party-lab/motion-assets-691');
(async()=>{
 const dir=path.resolve(__dirname,'../public/party-lab'),report=[];
 const doc=(await Promise.all(['gece.js','gece-part2.js','gece-part3.js'].map(async(f,i)=>assets.parsePart('gece',i,await fs.readFile(path.join(dir,f),'utf8'))))).join('');
 const images=[...doc.matchAll(/data:image\/webp;base64,([A-Za-z0-9+/=]+)/g)].map(m=>m[0]);
 const labels=['atlas','mask','cuts','shoeMask','browClean','mouthClean','clapAtlas','cheer','jump','surprise','sad','dance','emoteMaskImage','emoteFitImage','emoteBaldImage'];
 assert.equal(images.length,labels.length);
 const browser=await chromium.launch({headless:true});try{
  const page=await browser.newPage();
  for(let i=0;i<images.length;i++){
   const record=await page.evaluate(async src=>{
    const im=new Image();im.src=src;let dataURL,blob,bitmap;
    try{await im.decode();dataURL=[im.naturalWidth,im.naturalHeight];}catch(e){dataURL=e.message;}
    const response=await fetch(src),binary=await response.blob();
    const url=URL.createObjectURL(binary);
    try{const b=new Image();b.src=url;await b.decode();blob=[b.naturalWidth,b.naturalHeight];}catch(e){blob=e.message;}finally{URL.revokeObjectURL(url);}
    try{const b=await createImageBitmap(binary);bitmap=[b.width,b.height];b.close();}catch(e){bitmap=e.message;}
    return {dataURL,blob,bitmap};
   },images[i]);
   report.push({label:labels[i],...record});console.log('LEGACY ATLAS',JSON.stringify(report.at(-1)));
  }
 }finally{await browser.close();}
 await fs.mkdir('avatar22-qa',{recursive:true});await fs.writeFile('avatar22-qa/legacy-atlas-report.json',JSON.stringify(report,null,2));
 assert.ok(report.every(r=>Array.isArray(r.dataURL)||Array.isArray(r.blob)||Array.isArray(r.bitmap)),'An original legacy atlas cannot be decoded');
})().catch(e=>{console.error(e);process.exitCode=1;});
