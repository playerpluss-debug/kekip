'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),pub=path.join(root,'public');
const versions=require('../motion-asset-versions-692'),assets=require('../public/party-lab/motion-assets-691');
const manifest=require('../cdn-media-manifest.json'),{createCdnMiddleware}=require('../cdn-media-pilot');
const originals=[["gece-part2.js","f3cb5ac272ba97f245bc80298e76b780c3bebe69",4402085],["gece-part3.js","443fefbc9f3ade644d9f09d2b186a43a517ddcbe",4124834],["gece.js","7673a2bcd6397b02654813cf51e2e7d3557f55be",4402761],["golge-part1.js","ff083b0a7fc76e8b133a5e453cb03174982930e7",4401178],["golge-part2.js","3d805fe79e9182d5f1323a1515885f66b0be1874",4400390],["golge-part3.js","df5e1cb8e0194fc81b1fbd8762bd6e3888b6d19f",4401337],["golge-part4.js","eb177269a0f90fb07a4ff90863a61d7dd2e47f9c",4400393],["golge-part5.js","98d4581b67f2e61a9e81c0c917767793a9e6fe83",4400249],["golge-part6.js","78ed10b0fa028a09530897ac2b6d75ed65fbd8ec",4400407],["golge-part7.js","f97ab76e192d678d21306e1c7cb8bd294928564b",3486670]];
const aliases=[["public/images/bottom-hd.png",138622,"public/images/chest-collections/gece/hilal-dansi/bottom-hd.png"],["public/images/bottom.png",41467,"public/images/chest-collections/gece/hilal-dansi/bottom.png"],["public/images/gece-chest-closed.svg",2343,"public/images/chest-collections/gece-chest-closed.svg"],["public/images/gece-chest-open.svg",2051,"public/images/chest-collections/gece-chest-open.svg"],["public/images/set-hd.png",1186927,"public/images/chest-collections/gece/ay-tutulmasi-set/set-hd.png"],["public/images/set.png",350012,"public/images/chest-collections/gece/ay-tutulmasi-set/set.png"],["public/images/hair-back-hd.png",411971,"public/images/chest-collections/gece/gece-ipegi/hair-back-hd.png"],["public/images/hair-back.png",121354,"public/images/chest-collections/gece/gece-ipegi/hair-back.png"],["public/images/hair-front-hd.png",424628,"public/images/chest-collections/gece/gece-ipegi/hair-front-hd.png"],["public/images/hair-front.png",127824,"public/images/chest-collections/gece/gece-ipegi/hair-front.png"],["public/images/preview.webp",20520,"public/images/chest-collections/gece/goksel-zirh/preview.webp"],["public/images/top-hd.png",352058,"public/images/chest-collections/gece/goksel-zirh/top-hd.png"],["public/images/top.png",100070,"public/images/chest-collections/gece/goksel-zirh/top.png"],["public/images/earring-hd.png",13783,"public/images/chest-collections/gece/hilal-kupe/earring-hd.png"],["public/images/earring.png",4116,"public/images/chest-collections/gece/hilal-kupe/earring.png"],["public/images/eyes-hd.png",75282,"public/images/chest-collections/gece/tutulma-gozleri/eyes-hd.png"],["public/images/eyes.png",23083,"public/images/chest-collections/gece/tutulma-gozleri/eyes.png"],["public/images/shoes-hd.png",177668,"public/images/chest-collections/gece/yildiz-muhafizi/shoes-hd.png"],["public/images/shoes-pants-hd.png",175343,"public/images/chest-collections/gece/yildiz-muhafizi/shoes-pants-hd.png"],["public/images/shoes-pants.png",33440,"public/images/chest-collections/gece/yildiz-muhafizi/shoes-pants.png"],["public/images/shoes.png",54190,"public/images/chest-collections/gece/yildiz-muhafizi/shoes.png"],["public/images/golge-chest-closed.svg",2339,"public/images/chest-collections/golge-chest-closed.svg"],["public/images/golge-chest-open.svg",2047,"public/images/chest-collections/golge-chest-open.svg"],["public/images/neck-hd.png",19554,"public/images/chest-collections/golge/obsidyen-kolye/neck-hd.png"],["public/images/neck.png",6370,"public/images/chest-collections/golge/obsidyen-kolye/neck.png"]];
const blob=bytes=>crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
test('retired Avatar Life leaves both legacy character fallback documents intact',()=>{
 assert.equal(fs.existsSync(path.join(pub,'avatar-life')),false);
 assert.equal(fs.existsSync(path.join(root,'avatar-life.js')),false);
 assert.equal(originals.length,10);
 const parsed={gece:[],golge:[]};
 for(const [name,hash,size] of originals){
  const file=path.join(pub,'party-lab',name),bytes=fs.readFileSync(file);
  assert.equal(fs.lstatSync(file).isFile(),true,name);
  assert.equal(bytes.length,size,name);assert.equal(blob(bytes),hash,name);
  const ch=name.startsWith('gece')?'gece':'golge',idx=name==='gece.js'?0:Number(name.match(/part(\d+)/)[1])-1;
  parsed[ch][idx]=assets.parsePart(ch,idx,bytes.toString('utf8'));
 }
 for(const [ch,parts] of Object.entries(parsed)){
  assert.equal(parts.length,ch==='gece'?3:7);assert.ok(parts.every(p=>p.length>0));
  assert.match(parts.join(''),/avatarAdapter/);
 }
 assert.doesNotMatch(fs.readFileSync(path.join(pub,'avatar.html'),'utf8'),/kpAvatarLifeLink/);
});
test('all duplicate flat image URLs retain original bytes and CDN behavior',async()=>{
 const middleware=createCdnMiddleware(pub,true,true);
 for(const [alias,size,canonical] of aliases){
  const p=path.join(root,alias),c=path.join(root,canonical),bytes=fs.readFileSync(p);
  assert.equal(bytes.length,size,alias);assert.equal(fs.lstatSync(p).isSymbolicLink(),true,alias);
  assert.equal(fs.realpathSync(p),fs.realpathSync(c),alias);
  assert.equal(blob(bytes),blob(fs.readFileSync(c)),alias);
  const url='/'+alias.slice('public/'.length),entry=manifest.files[url];
  if(entry){
   assert.equal(blob(bytes),entry[0],alias);assert.equal(size,entry[1],alias);
   let out=null;
   await middleware({method:'GET',path:url,headers:{'sec-fetch-mode':'cors','sec-fetch-dest':'image'}},{set(){},redirect(code,to){out=[code,to]}},()=>{});
   assert.equal(out?.[0],302,alias);
   let fallback=false;
   await middleware({method:'GET',path:url,headers:{'sec-fetch-mode':'no-cors','sec-fetch-dest':'image'}},{set(){},redirect(){assert.fail(alias)}},()=>{fallback=true});
   assert.equal(fallback,true,alias);
  }
 }
});
test('real HTTP server retires only the old beta and preserves fallback/image URLs', {timeout:25000},async()=>{
 const bootstrap=`
 const http=require('node:http'),a=require('./accounts');
 const original=http.Server.prototype.listen;
 http.Server.prototype.listen=function(){return original.call(this,0,'127.0.0.1',()=>console.log('ARCHIVE_QA_PORT:'+this.address().port));};
 a.sessionToken=()=> 'member';a.database=async()=>({});a.getAccount=async()=>({id:1,onboarded:true});
 require('./server');
 `;
 const child=spawn(process.execPath,['-e',bootstrap],{cwd:root,env:{...process.env,DATABASE_URL:'',KEKIP_PARTY_MOTION_ENABLED:'false',KEKIP_AVATAR_LIFE_ENABLED:'true',KEKIP_CDN_ENABLED:'false'},stdio:['ignore','pipe','pipe']});
 let output='';
 try{
  const port=await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Server timeout: '+output.slice(-1000))),12000);
   child.on('error',e=>{clearTimeout(timer);reject(e)});child.on('exit',c=>{clearTimeout(timer);reject(Error('Server exited '+c))});
   const collect=b=>{output+=b;const m=/ARCHIVE_QA_PORT:(\d+)/.exec(output);if(m){clearTimeout(timer);resolve(+m[1]);}};
   child.stdout.on('data',collect);child.stderr.on('data',collect);
  });
  const request=(p,method='HEAD')=>fetch('http://127.0.0.1:'+port+p,{method,redirect:'manual',headers:{'Accept-Encoding':'identity'}});
  assert.equal((await request('/avatar-life/index.html')).status,404);
  assert.equal((await request('/avatar.html')).status,200);
  for(const [name,,size] of originals){
   const r=await request('/party-lab/'+name+'?v='+versions[name]);
   assert.equal(r.status,200,name);assert.equal(Number(r.headers.get('content-length')),size,name);assert.match(r.headers.get('cache-control'),/immutable/);
  }
  for(const [alias,size] of aliases){
   const r=await request('/'+alias.slice('public/'.length));
   assert.equal(r.status,200,alias);assert.equal(Number(r.headers.get('content-length')),size,alias);
  }
 }finally{child.kill();}
});
