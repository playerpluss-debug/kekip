'use strict';
const {chromium}=require('playwright'),fs=require('node:fs'),http=require('node:http');
const html=fs.readFileSync('docs/city-audio-playback-check.html','utf8');
const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
const report={origin:'isolated localhost, real Chromium',heard:null,quality:null,records:[]};
try{
const page=await browser.newPage();const network=[];
page.on('request',r=>{if(/\/audio\/|media-manifest/.test(r.url()))network.push(r.url())});
await page.goto('http://127.0.0.1:'+server.address().port);
const ids=await page.evaluate(()=>records.map(r=>r.id));
for(const id of ids){
 const row={id};try{
 await page.selectOption('#item',id);await page.click('#media');
 await page.waitForFunction(()=>!document.querySelector('#record').disabled,{},{timeout:20000});
 row.native=await page.evaluate(()=>({started,readyState:player.readyState,duration:player.duration,error:player.error?.code??null,detail:document.querySelector('#state').textContent}));
 await page.waitForTimeout(120);
 row.native.advanced=await page.evaluate(()=>player.currentTime>0||player.ended);
 await page.click('#stop');
 await page.click('#engine');
 await page.waitForFunction(()=>!document.querySelector('#record').disabled,{},{timeout:20000});
 row.engine=await page.evaluate(()=>({started,detail:document.querySelector('#state').textContent}));
 await page.waitForTimeout(120);await page.click('#stop');
 }catch(e){row.error=String(e);await page.click('#stop').catch(()=>{});}
 report.records.push(row);console.log(JSON.stringify(row));
 fs.writeFileSync('city-audio-browser-results.json',JSON.stringify(report,null,2));
}
report.audioRequests=network.length;report.nonCdnAudioRequests=network.filter(u=>!u.startsWith('https://kekip-assets.pages.dev/'));report.nativePassed=report.records.filter(r=>r.native?.started&&r.native?.advanced&&!r.native?.error).length;report.engineStarted=report.records.filter(r=>r.engine?.started).length;
fs.writeFileSync('city-audio-browser-results.json',JSON.stringify(report,null,2));console.log('SUMMARY',JSON.stringify({total:ids.length,nativePassed:report.nativePassed,engineStarted:report.engineStarted,nonCdnAudioRequests:report.nonCdnAudioRequests.length}));if(report.nativePassed!==ids.length||report.engineStarted!==ids.length||report.nonCdnAudioRequests.length)process.exitCode=1;
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
