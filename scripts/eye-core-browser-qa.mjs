import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import assert from 'node:assert/strict';

const root=resolve('public'),three=resolve('node_modules/three'),out=resolve('eye-core-qa');
mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{
  const u=new URL(req.url,'http://localhost'),isThree=u.pathname.startsWith('/three/'),base=isThree?three:root;
  const file=resolve(base,'.'+decodeURIComponent(isThree?u.pathname.slice(6):u.pathname));
  if(!file.startsWith(base+sep))throw Error('path');
  res.setHeader('Content-Type',({'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg'})[extname(file)]||'application/octet-stream');
  res.end(readFileSync(file));
 }catch{res.writeHead(404);res.end();}
});
let browser,page;
const report={checks:[],errors:[],status:'not started'};
try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 browser=await chromium.launch({args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 page=await browser.newPage({viewport:{width:1350,height:1000},deviceScaleFactor:1});
 page.on('pageerror',e=>report.errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text());});
 await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',async route=>{
  const path=new URL(route.request().url()).pathname.split('/three@0.170.0/')[1];
  const file=resolve(three,path);
  if(!file.startsWith(three+sep))return route.abort();
  return route.fulfill({path:file,contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});
 });
 const url='http://127.0.0.1:'+server.address().port;
 await page.goto(url+'/party-lab/eye-core-geometry-review.html');
 await page.waitForFunction(()=>/adayda hazır|Aday oluşturulamadı/.test(document.querySelector('#status').textContent),{},{timeout:90000});
 report.status=await page.locator('#status').innerText();
 report.audit=await page.locator('#audit').innerText();
 assert.match(report.status,/adayda hazır/,report.status);
 await page.waitForSelector('#stage canvas',{timeout:10000});
 const stage=page.locator('#stage');
 async function capture(name){await page.waitForTimeout(200);await stage.screenshot({path:resolve(out,name+'.png')});report.checks.push(name);}
 async function input(id,value){await page.locator('#'+id).evaluate((el,v)=>{el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));},value);}
 await capture('01-open');
 for(const n of [25,50,75,100]){await input('blink',n);await capture('blink-'+n);}
 await input('yaw',45);await capture('02-side-closed');
 await input('yaw',0);await input('blink',0);
 await page.locator('#headOnly').check();await capture('08-head-shell-only');await page.locator('#headOnly').uncheck();
 await page.locator('#measure').click();
 report.seams=await page.locator('#seams').innerText();
 assert.match(report.seams,/32×24/,'closure measurement failed: '+report.seams);
 assert.doesNotMatch(report.seams,/Ölçüm yapılamadı/);
 await page.locator('#geceLash').selectOption('natural');
 await page.locator('#golgeLash').selectOption('short');
 await page.locator('#geceShape').selectOption('almond');
 await page.locator('#golgeShape').selectOption('round');
 await page.locator('#geceIris').selectOption('violet');
 await page.locator('#golgeIris').selectOption('blue');
 await capture('03-cosmetics');
 await input('blink',100);await capture('04-cosmetics-closed');
 assert.equal(await page.locator('#headYaw').isEnabled(),true,'head attachment failed: '+report.audit);
 await input('headYaw',22);await input('headPitch',12);await capture('05-head-closed');
 await input('blink',0);await capture('06-head-open');
 await page.locator('#reset').click();
 await page.waitForTimeout(150);
 await page.setViewportSize({width:430,height:932});
 await capture('07-mobile');
 assert.equal(report.errors.length,0,JSON.stringify(report.errors));
 const lashLine=report.audit.split('\n').find(l=>l.startsWith('Kirpik modülü:'))||'',irisLine=report.audit.split('\n').find(l=>l.startsWith('Iris maskesi:'))||'';
 const lashCounts=[...lashLine.matchAll(/\b[LR] (\d+) kök/g)].map(m=>Number(m[1])),irisCounts=[...irisLine.matchAll(/\b[LR] (\d+) verteks/g)].map(m=>Number(m[1]));
 report.cosmeticCounts={lashCounts,irisCounts};assert.equal(lashCounts.length,4);assert.equal(irisCounts.length,4);assert.ok(lashCounts.every(n=>n>=3),'Missing real lash roots: '+lashLine);assert.ok(irisCounts.every(n=>n>0),'Empty real iris mask: '+irisLine);
 report.passed=true;
}catch(e){report.failure=String(e.stack||e);if(page)try{await page.screenshot({path:resolve(out,'failure.png'),fullPage:true});}catch{}process.exitCode=1;}
finally{writeFileSync(resolve(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));await browser?.close();server.close();}
