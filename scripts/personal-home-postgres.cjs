'use strict';
// Only runs against a disposable CI database, never a production DATABASE_URL.
const assert=require('node:assert/strict'),crypto=require('node:crypto'),express=require('express');
const url=new URL(process.env.DATABASE_URL||'postgres://invalid');
if(process.env.KEKIP_HOME_DB_QA!=='1'||!['localhost','127.0.0.1'].includes(url.hostname)||url.pathname!=='/kekip_home_qa')throw Error('Disposable home QA database required');
process.env.KEKIP_HOME_SALES_ENABLED='true';
const accounts=require('../accounts'),homes=require('../personal-homes'),{attachHomeLive}=require('../home-live');
const http=require('node:http'),{Server}=require('socket.io'),{io:connect}=require('socket.io-client');
(async()=>{
 const db=await accounts.database();let server,io,live;const clients=[];
 try{
  const ids=['qa-host','qa-guest','qa-stranger'],tokens=new Map();
  for(const id of ids){const username=id.replace('-','_'),token=crypto.randomBytes(24).toString('hex');tokens.set(id,token);
   await db.query('INSERT INTO kekip_football_accounts(id,username,password_hash) VALUES($1,$2,$3)',[id,username,'qa-not-a-real-password']);
   await db.query("INSERT INTO kekip_modular_avatars(account_id,character,appearance) VALUES($1,'gece','{}')",[id]);
   await db.query("INSERT INTO kekip_football_sessions(token_hash,account_id,expires_at) VALUES($1,$2,now()+interval '1 hour')",[crypto.createHash('sha256').update(token).digest('hex'),id]);
  }
  await db.query("INSERT INTO kekip_friendships(low_id,high_id,requested_by,status) VALUES('qa-guest','qa-host','qa-host','accepted')");
  await db.query("INSERT INTO kekip_coin_ledger(account_id,source_kind,source_id,label,amount) VALUES('qa-host','qa','seed','QA seed',300)");
  const app=express();server=http.createServer(app);io=new Server(server);live=attachHomeLive(io,accounts);accounts.attachAccounts(app,{onHomeInviteRevoked:id=>live.revoke(id)});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  function event(socket,name){return new Promise((resolve,reject)=>{const handler=v=>{clearTimeout(timer);resolve(v)},timer=setTimeout(()=>{socket.off(name,handler);reject(Error('Socket event timeout: '+name))},5000);socket.once(name,handler)})}
  async function client(id){const s=connect(origin+'/personal-home',{autoConnect:false,forceNew:true,reconnection:false,transports:['websocket'],extraHeaders:{Cookie:'kekip_session='+tokens.get(id)}});clients.push(s);await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Socket connection timeout')),5000);s.once('connect',()=>{clearTimeout(timer);resolve()});s.once('connect_error',e=>{clearTimeout(timer);reject(e)});s.connect()});return s}
  function join(s,inviteId){return new Promise((resolve,reject)=>s.timeout(5000).emit('home:join',{inviteId},(err,data)=>err?reject(err):resolve(data)))}
  async function api(action,id,body={},status=200){const headers={'Content-Type':'application/json'};if(id)headers.Cookie='kekip_session='+tokens.get(id);const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/account/'+action,{method:'POST',headers,body:JSON.stringify(body)});const data=await res.json();assert.equal(res.status,status,action+': '+JSON.stringify(data));return data}
  const host='qa-host',guest='qa-guest',stranger='qa-stranger',username='qa_host';
  await api('home-read',null,{},401);const initial=await api('home-read',host);assert.equal(initial.balance,300);assert.equal(initial.layout.length,9);assert.equal(initial.revision,0);
  // Actual account-owned wardrobe persistence and cross-account isolation.
  const initialLook=await api('home-wardrobe-read',host,{character:'gece'});assert.equal(initialLook.look.colors.top,'original');
  await api('home-wardrobe-read',null,{character:'gece'},401);
  const look=JSON.parse(JSON.stringify(initialLook.look));look.colors.top='lavender';look.items.top='moonlight';
  await api('home-wardrobe-save',host,{username,character:'gece',look},403);
  await db.query("INSERT INTO kekip_cosmetic_inventory(account_id,item_id) VALUES($1,$2),($1,$3)",[host,'avatar.gece.moonlight.top','gece_top_bomber']);
  const ownedLook=await api('home-wardrobe-read',host,{character:'gece'});assert.ok(ownedLook.owned.includes('avatar.gece.moonlight.top'));assert.ok(ownedLook.legacy.some(i=>i.id==='gece_top_bomber'));
  await api('home-wardrobe-save',host,{username,character:'gece',look});assert.deepEqual((await api('home-wardrobe-read',host,{character:'gece'})).look,look);
  await api('home-wardrobe-save',guest,{username:'qa_guest',character:'gece',look},403);assert.equal((await api('home-wardrobe-read',guest,{character:'gece'})).look.items.top,'none');
  look.items.top='none';await api('home-wardrobe-save',host,{username,character:'gece',look});assert.equal((await api('home-wardrobe-read',host,{character:'gece'})).look.items.top,'none');
  console.log('HOME WARDROBE DB PASS: ownership, account isolation, equip and remove');
  const purchase={username,id:'lav-sofa',expectedPrice:180};const results=await Promise.all([api('home-furniture-buy',host,purchase),api('home-furniture-buy',host,purchase)]);assert.equal(results.filter(x=>x.alreadyOwned).length,1);assert.ok(results.every(x=>x.balance===120));
  await api('home-furniture-buy',host,{username,id:'lav-bed',expectedPrice:240},409);
  await api('home-furniture-buy',host,{username,id:'night-plant',expectedPrice:1},409);
  const bought=await api('home-read',host);assert.deepEqual(bought.owned,['lav-sofa']);assert.equal(bought.layout.length,10);
  const layout=bought.layout.map(r=>r.id==='lav-sofa'?{...r,x:0,z:0,stored:false}:r);
  const payload={username,revision:0,layout,finishes:{...homes.DEFAULT_FINISHES,wall:'sage'}};
  await api('home-save',host,{...payload,layout:[...layout,{id:'night-bed',x:0,z:0,turn:0,stored:true}]},403);
  const saved=await api('home-save',host,payload);assert.equal(saved.revision,1);await api('home-save',host,payload,409);
  const read=await api('home-read',host);assert.equal(read.finishes.wall,'sage');assert.ok(read.layout.some(r=>r.id==='lav-sofa'&&!r.stored));
  await api('home-invite-send',host,{username,friend:'qa_stranger'},403);
  const invitation=await api('home-invite-send',host,{username,friend:'qa_guest'});
  await api('home-visit',guest,{id:invitation.id},403);await api('home-invite-accept',stranger,{username:'qa_stranger',id:invitation.id},409);
  await api('home-invite-accept',guest,{username:'qa_guest',id:invitation.id});const view=await api('home-visit',guest,{id:invitation.id});assert.equal(view.host,username);assert.equal(view.finishes.wall,'sage');assert.ok(view.layout.some(r=>r.id==='lav-sofa'));assert.equal(Object.hasOwn(view,'balance'),false);
  await api('home-save',guest,payload,409);await api('home-visit',stranger,{id:invitation.id},403);
  const [ownerSocket,guestSocket,strangerSocket]=await Promise.all([client(host),client(guest),client(stranger)]);
  assert.equal((await join(ownerSocket,null)).ok,true);assert.equal((await join(guestSocket,invitation.id)).ok,true);assert.equal((await join(strangerSocket,invitation.id)).ok,false);assert.equal((await join(strangerSocket,null)).ok,false); // join throttle applies after rejection
  let leaked=false;strangerSocket.on('home:frame',()=>{leaked=true});
  const incoming=event(guestSocket,'home:frame');ownerSocket.emit('home:frame',{kind:'gece',action:'walk',x:1.2,z:.5,yaw:0});const frame=await incoming;assert.equal(frame.name,username);assert.equal(frame.x,1.2);assert.equal(frame.action,'walk');assert.equal(leaked,false);
  const ended=event(guestSocket,'home:ended'),left=event(ownerSocket,'home:leave');await api('home-invite-revoke',host,{username,id:invitation.id});assert.match((await ended).message,/iptal/);assert.equal((await left).id,guestSocket.id);await api('home-visit',guest,{id:invitation.id},403);
  const ledger=await db.query("SELECT count(*)::int AS n,sum(amount)::int AS balance FROM kekip_coin_ledger WHERE account_id='qa-host'");assert.deepEqual(ledger.rows[0],{n:2,balance:120});
  console.log('HOME POSTGRESQL QA PASS: production schema initialization, authenticated API, atomic concurrent purchase, save revisions, ownership, invitation privacy/revocation and authenticated Socket.IO movement');
 }finally{for(const s of clients)s.disconnect();live?.close();if(io)await new Promise(resolve=>io.close(resolve));else if(server)await new Promise(resolve=>server.close(resolve));await db.end()}
})().catch(e=>{console.error(e);process.exitCode=1});
