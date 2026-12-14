'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
test('real HTTP server: City entry, authenticated gates and legacy routes', {timeout:25000},async()=>{
 // Only the account database boundary is simulated. Real server middleware,
 // static pages, response headers and redirects are exercised over HTTP.
 const bootstrap=`
  const http=require('node:http'),accounts=require('./accounts');
  const original=http.Server.prototype.listen;
  http.Server.prototype.listen=function(){return original.call(this,0,'127.0.0.1',()=>{console.log('CITY_QA_PORT:'+this.address().port);});};
  accounts.sessionToken=req=>/qa_session=([a-z]+)/.exec(req.get('Cookie')||'')?.[1]||null;
  accounts.database=async()=>({});
  accounts.getAccount=async(_db,req)=>{const token=accounts.sessionToken(req);return ['member','pending'].includes(token)?{id:1,username:'QA',onboarded:token==='member'}:null;};
  require('./server');
 `;
 const child=spawn(process.execPath,['-e',bootstrap],{cwd:root,env:{...process.env,DATABASE_URL:'',KEKIP_PARTY_MOTION_ENABLED:'false'},stdio:['ignore','pipe','pipe']});
 let output='';
 try{
  const port=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Server startup timeout: '+output.slice(-1500))),15000);
   child.on('error',e=>{clearTimeout(timer);reject(e);});
   child.on('exit',code=>{clearTimeout(timer);reject(Error('Server exited '+code+': '+output.slice(-1500)));});
   const collect=b=>{output+=b;const m=/CITY_QA_PORT:(\d+)/.exec(output);if(m){clearTimeout(timer);resolve(Number(m[1]));}};
   child.stdout.on('data',collect);child.stderr.on('data',collect);
  });
  const request=(url,token)=>fetch('http://127.0.0.1:'+port+url,{redirect:'manual',headers:token?{Cookie:'qa_session='+token}:{}});
  async function redirect(url,token,target){const r=await request(url,token);assert.equal(r.status,302,url);assert.equal(r.headers.get('location'),target,url);assert.equal(r.headers.get('cache-control'),'no-store');await r.text();}
  await redirect('/',null,'/welcome.html');
  await redirect('/index.html','member','/party-lab/city.html');
  await redirect('/','member','/party-lab/city.html');
  await redirect('/welcome.html','member','/party-lab/city.html');
  await redirect('/party-lab/city.html','pending','/welcome.html?next='+encodeURIComponent('/party-lab/city.html'));
  await redirect('/party-lab/city.html','invalid','/welcome.html?next='+encodeURIComponent('/party-lab/city.html'));
  await redirect('/?room=ABCDE',null,'/city-tools.html?room=ABCDE');
  await redirect('/city-tools.html?room=ABCDE',null,'/welcome.html?next='+encodeURIComponent('/?room=ABCDE'));
  await redirect('/welcome.html?next='+encodeURIComponent('/?room=ABCDE'),'member','/city-tools.html?room=ABCDE');
  await redirect('/city-tools.html','member','/party-lab/city.html');
  await redirect('/welcome.html?next='+encodeURIComponent('//example.org'),'member','/party-lab/city.html');
  for(const target of ['?lobby=battleship','?settings=profile','?room=ABCDE']){
   const r=await request('/city-tools.html'+target,'member');assert.equal(r.status,200);const html=await r.text();assert.match(html,/class="kd-theme kp-motion-page city-tools-only"/);assert.match(html,/id="gameOverlay"/);assert.match(html,/id="kpAccountDialog"/);
  }
  const review='/party-lab/cosmetic-approval.html';
  await redirect(review,null,'/welcome.html?next='+encodeURIComponent(review));
  await redirect('/welcome.html?next='+encodeURIComponent(review),'member',review);
  const reviewPage=await request(review,'member');assert.equal(reviewPage.status,200);assert.match(await reviewPage.text(),/Görsel onay incelemesi/);
  const welcomePage=await request('/welcome.html',null);assert.match(await welcomePage.text(),/cosmetic-approval\.html/);
  const city=await request('/party-lab/city.html','member');assert.equal(city.status,200);const markup=await city.text();assert.match(markup,/id="cityMapDialog"/);assert.match(markup,/game-center-panel\.mjs/);assert.doesNotMatch(markup,/id="cityHubDialog"/);
  const feature=await request('/api/city-motion/features','member');assert.equal(feature.status,200);assert.equal((await feature.json()).publicCity,true);
 }finally{child.kill();}
});
test('compatibility page retains the canonical route when history is normalized',()=>{
 const home=fs.readFileSync(path.join(root,'public/home-app.js'),'utf8'),html=fs.readFileSync(path.join(root,'public/index.html'),'utf8');
 assert.match(home,/u\.pathname==='\/city-tools\.html'[^\n]+searchParams\.set\('lobby','battleship'\)/);
 assert.match(home,/if\(u\.pathname!=='\/city-tools\.html'\)\{u\.searchParams\.delete\('lobby'\)/);
 assert.match(html,/if\(url\.pathname!=='\/city-tools\.html'\)\{url\.searchParams\.delete\('settings'\)/);
});
