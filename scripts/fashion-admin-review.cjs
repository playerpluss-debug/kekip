'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('public'),out=path.resolve('premium-cosmetic-review');fs.mkdirSync(out,{recursive:true});
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'application/octet-stream');fs.createReadStream(file).pipe(res);});
(async()=>{let browser;const errors=[],requests=[];try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const data=await require('../city-fashion-admin').snapshot();
 browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1280,height:900},acceptDownloads:true});page.on('pageerror',e=>errors.push(String(e)));
 const secret='qa-only-not-a-real-admin-secret-12345';let deny=false;
 await page.route('**/api/**',async route=>{const action=new URL(route.request().url()).pathname.split('/').pop(),body=route.request().postDataJSON()||{};requests.push(action);let payload,status=200;
 if(action==='admin-access-status')payload={revision:'0.51.19.1',username:'qa_admin',status:'ready'};
 else if(body.adminKey!==secret||(deny&&action==='admin-fashion-catalog')){status=403;payload={error:'Yönetici anahtarı geçersiz.'};}
 else if(action==='admin-registration-list')payload={total:0,requests:[]};
 else if(action==='admin-members')payload={pagination:{page:1,pages:1,total:0},totals:{total:0,blocked:0},members:[]};
 else if(action==='admin-list')payload={mutes:[],messages:[]};
 else if(action==='admin-fashion-catalog')payload=data;
 else{status=404;payload={error:'Unexpected mutation '+action};}
 await route.fulfill({status,json:payload});});
 await page.goto(origin+'/admin.html');assert.equal(await page.locator('#manage').isVisible(),false);assert.equal(requests.includes('admin-fashion-catalog'),false);
 async function unlock(){await page.locator('#key').fill(secret);await page.locator('#access button[type=submit]').click();await page.locator('#manage').waitFor({state:'visible'});}
 await unlock();await page.locator('#tab-fashion').click();await page.waitForFunction(()=>document.querySelector('#fashionPage').textContent.includes('90 seçenek'));
 await page.locator('#fashionCharacter').selectOption('golge');await page.locator('#fashionFilter').selectOption('face');assert.match(await page.locator('#fashionPage').innerText(),/26 seçenek/);
 await page.locator('#fashionSearch').fill('sapphire');assert.match(await page.locator('#fashionPage').innerText(),/1 seçenek/);
 const row=page.locator('#fashionList .system-room');await row.locator('select').first().selectOption('approved');await row.locator('input').fill('40');await row.locator('input').press('Tab');await row.locator('select').last().selectOption('keep-closed');assert.equal(await page.locator('#fashionExport').isEnabled(),true);
 const downloadPromise=page.waitForEvent('download');await page.locator('#fashionExport').click();const download=await downloadPromise;const exported=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.equal(exported.salesActivated,false);assert.deepEqual(exported.decisions,[{id:'avatar.golge.face.iris.sapphire',visual:'approved',priceKC:40,sale:'keep-closed'}]);await page.screenshot({path:path.join(out,'admin-review.png')});
 await page.locator('#lock').click();assert.equal(await page.locator('#manage').isVisible(),false);assert.equal(await page.locator('#fashionList').innerText(),'');await unlock();await page.locator('#tab-fashion').click();await page.waitForFunction(()=>document.querySelector('#fashionPage').textContent.includes('90 seçenek'));assert.equal(await page.locator('#fashionExport').isDisabled(),true);
 deny=true;await page.locator('#fashionRefresh').click();await page.locator('#manage').waitFor({state:'hidden'});assert.equal(await page.locator('#fashionList').innerText(),'');
 assert.deepEqual(errors,[]);assert.ok(requests.every(a=>['admin-access-status','admin-registration-list','admin-members','admin-list','admin-fashion-catalog'].includes(a)));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'browser_checks_passed',scope:'admin-fashion',mockApi:true,filters:true,export:true,lockCleanup:true,deniedSession:true,mutations:0},null,2));
 }catch(e){fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({status:'failed',error:String(e),errors},null,2));console.error(e);process.exitCode=1;}finally{await browser?.close();server.close();}})();
