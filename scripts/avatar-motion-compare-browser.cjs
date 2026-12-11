'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),out=path.resolve('avatar-motion-qa');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':/\.m?js$/.test(file)?'text/javascript':'application/octet-stream');fs.createReadStream(file).pipe(res);});
(async()=>{let browser;const errors=[];let samples=0;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1200,height:800},deviceScaleFactor:1});
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async route=>{const file=path.resolve('node_modules/three/build',new URL(route.request().url()).pathname.split('/').pop());if(!fs.existsSync(file))return route.abort();await route.fulfill({path:file,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});});
 await page.goto('http://127.0.0.1:'+server.address().port+'/party-lab/avatar-motion-compare.html');
 await page.waitForFunction(()=>!!window.KEKIPMotionCompare,{},{timeout:45000});
 const rest=await page.evaluate(()=>{const a=window.KEKIPMotionCompare;a.setPhase(0);return a.audit();});
 assert.equal(rest.length,2);assert.equal(rest[0].character,'gece');assert.equal(rest[0].revision,null);assert.equal(rest[1].character,'golge');assert.equal(rest[1].revision,'golge-v4');
 for(const mode of ['idle','walk','run','jump']){
  for(let view=0;view<8;view++){
   const frames=await page.evaluate(({mode,view})=>{const a=window.KEKIPMotionCompare;a.setMode(mode);a.setView(view);return [0,.125,.25,.375,.5,.625,.75,.875,1].map(p=>{a.setPhase(p);return a.audit();});},{mode,view});
   for(const pair of frames){assert.equal(pair.length,2);for(let i=0;i<2;i++){assert.equal(pair[i].bones.length,rest[i].bones.length);for(let j=0;j<pair[i].bones.length;j++){const b=pair[i].bones[j],r=rest[i].bones[j];assert.equal(b.name,r.name);assert.deepEqual(b.scale,r.scale);assert.ok(b.quaternion.every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...b.quaternion)-1)<1e-5);}}samples++;}
   await page.evaluate(()=>window.KEKIPMotionCompare.setPhase(.375));await page.locator('main').screenshot({path:path.join(out,mode+'-'+view+'.png')});
  }
 }
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>window.KEKIPMotionCompare.setPhase(.5));await page.waitForFunction(()=>[...document.querySelectorAll('canvas')].every(c=>Math.abs(c.width-c.clientWidth)<2));
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({samples,views:8,modes:4,unchangedBoneScale:true,errors},null,2));console.log('Motion comparison: '+samples+' synchronized samples');
 }catch(e){console.error(e);process.exitCode=1;fs.writeFileSync(path.join(out,'errors.json'),JSON.stringify({errors,error:String(e),samples},null,2));}finally{await browser?.close();server.close();}})();
