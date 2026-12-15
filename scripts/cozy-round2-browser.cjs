/* Test only the 32 new audition files; never enable gameplay audio. */
const {chromium}=require('playwright');
const {createHash}=require('node:crypto');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const baseExpected=[];
const extra=JSON.parse(fs.readFileSync(path.join(__dirname,'../cdn-tree/docs/cozy-audio-preview-v2.json'))).records.filter(x=>['B301','B302','B303','B304'].includes(x.id)&&x.status==='preview-only');
if(extra.length!==4)throw Error('Not all four fishing alternatives staged: '+extra.length);
const expected=baseExpected.concat(extra);
const cdn='https://kekip-assets.pages.dev';
const studio=fs.readFileSync(path.join(__dirname,'../public/party-lab/sound-studio.html'));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function manifest(){for(let i=0;i<12;i++){try{const r=await fetch(cdn+'/media-manifest.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('HTTP '+r.status);const m=await r.json();if(m.version===1&&expected.every(x=>m.files?.[x.logicalPath]?.sha256===x.sha256&&m.files[x.logicalPath].size===x.size&&m.files[x.logicalPath].url==='/media-v1/'+x.sha256+x.logicalPath))return m;}catch(e){console.log('manifest attempt',i+1,e.message)}await sleep(5000)}throw Error('Public CDN manifest not yet matching all new files')}
(async()=>{let browser,server;const records=[];try{
 await manifest();console.log('Public manifest matched all new files');
 server=http.createServer((req,res)=>{if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(studio)}else{res.writeHead(404);res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required','--mute-audio']});
 const page=await browser.newPage();await page.goto(origin);const state=await page.evaluate(()=>({count:catalog.length,locked:Object.keys(locked).length,overlap:catalog.filter(x=>locked[x.id]).length}));if(state.count!==36||state.locked!==40||state.overlap!==0)throw Error('Catalog isolation '+JSON.stringify(state));await page.waitForFunction(()=>typeof candidateURL==='function'&&catalog.filter(x=>['B301','B302','B303','B304'].includes(x.id)).every(x=>candidateURL(x).startsWith('https://kekip-assets.pages.dev/media-v1/')),{},{timeout:30000});
 for(const x of expected){const url=cdn+'/media-v1/'+x.sha256+x.logicalPath;
 const r=await fetch(url,{signal:AbortSignal.timeout(20000),headers:{Origin:origin}});const data=Buffer.from(await r.arrayBuffer());const cors=r.headers.get('access-control-allow-origin');
 if(!r.ok||data.length!==x.size||createHash('sha256').update(data).digest('hex')!==x.sha256||!['*',origin].includes(cors))throw Error('CDN bytes/CORS '+x.id);
 const result=await page.evaluate(async ({id,url})=>{const entry=catalog.find(x=>x.id===id);if(candidateURL(entry)!==url)throw Error('Wrong workshop URL');const channel=channelFor(entry),p=channels[channel].player;load(channel,candidateURL(entry),entry.name,false,id);try{await p.play();const start=performance.now();while(performance.now()-start<6000){if(p.error)throw Error(p.error.message);if(p.currentTime>0.015||p.ended)return {played:true,time:p.currentTime,duration:p.duration};await new Promise(r=>setTimeout(r,40))}throw Error('No progress')}finally{p.pause();p.removeAttribute('src');p.load()}},{id:x.id,url});
 records.push({id:x.id,sha256:x.sha256,bytes:x.size,cors,native:result});console.log(x.id,'PASS',result.time);
 }
 console.log('PASS: four additional fishing candidates exact CDN bytes, CORS and native playback progress');
 }finally{fs.writeFileSync('cozy-audio-verification.json',JSON.stringify({scope:'isolated Chromium workshop, hardware muted; not human audition or Cloudflare dashboard verification',count:records.length,records},null,2));if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))}})().catch(e=>{console.error(e);process.exitCode=1});
