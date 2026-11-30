'use strict';
const crypto=require('node:crypto');
const {project}=require('./public/avatar-life/wardrobe-bridge');
const motionPacks=require('./public/avatar-life/motion-packs.json');
require('./public/avatar-life/motion-registry').validate(motionPacks);
const LIMIT=4, MAX_ROOMS=200, TTL=35000;
const dirs=new Set(['front','back','left','right']),modes=new Set(['idle','walk','run']),emotes=new Set(['dance','clap','cheer','sad','surprise','jump']);
const clamp=(n,a,b,f)=>Number.isFinite(n)?Math.min(b,Math.max(a,n)):f;
function cleanLook(v){const out={};if(v&&typeof v==='object'&&!Array.isArray(v))for(const [k,x] of Object.entries(v).slice(0,40)){if(!/^[a-zA-Z][a-zA-Z0-9]{0,29}$/.test(k)||['constructor','prototype'].includes(k))continue;if(typeof x==='boolean'||(Number.isInteger(x)&&x>=0&&x<=100)||(typeof x==='string'&&/^[a-zA-Z0-9_-]{1,30}$/.test(x)))out[k]=x;}return out;}
function cleanState(s){s=s&&typeof s==='object'?s:{};return {character:s.character==='golge'?'golge':'gece',x:clamp(s.x,75,725,400),y:clamp(s.y,330,560,550),dir:dirs.has(s.dir)?s.dir:'front',mode:modes.has(s.mode)?s.mode:'idle',phase:clamp(s.phase,0,.9999,0),age:clamp(s.age,0,1e7,0),emote:emotes.has(s.emote)?s.emote:null,emoteAge:clamp(s.emoteAge,0,10,0),look:cleanLook(s.look),interaction:['bed','chair','desk'].includes(s.interaction)?s.interaction:null};}
function attachAvatarLife(io,accounts,{isDraining=()=>false,readAppearance=async a=>require('./wardrobe').readSaved(await accounts.database(),a.id)}={}){
 const ns=io.of('/avatar-life'),rooms=new Map(),members=new Map();
 const view=r=>[...r.players.values()].map(p=>({id:p.id,name:p.name,...p.state}));
 function leave(socket){const p=members.get(socket.id);if(!p)return;members.delete(socket.id);const r=rooms.get(p.code);if(r){r.players.delete(socket.id);if(!r.players.size)rooms.delete(p.code);}}
 function disconnectAccount(id){for(const s of ns.sockets.values())if(String(s.data.lifeAccount?.id)===String(id))s.disconnect(true);}
 function disconnectSession(token){if(!token)return;for(const s of ns.sockets.values())if(accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]})===token)s.disconnect(true);}
 ns.use(async(s,next)=>{try{if(isDraining())throw Error();const a=await accounts.socketAccount(s);if(!a||!a.onboarded)throw Error();const appearance=await readAppearance(a);s.data.lifeLook=project(appearance,motionPacks);s.data.lifeAccount=a;next();}catch{next(Error('KEKIP hesabına giriş yap ve karakterini seç.'));}});
 ns.on('connection',socket=>{
  let lastJoin=0,lastSync=0,closed=false;const a=socket.data.lifeAccount,appearance=socket.data.lifeLook;
  const trustedState=s=>({...cleanState(s),character:appearance.character,look:{...appearance.look}});
  const reply=(ack,status,error)=>ack({error,status});
  function connect(action,b,ack){if(typeof ack!=='function')return;if(closed||isDraining())return reply(ack,503,'Sunucu yeniden başlatılıyor.');if(Date.now()-lastJoin<1000)return reply(ack,429,'Bir saniye sonra tekrar dene.');lastJoin=Date.now();if(members.has(socket.id))return reply(ack,409,'Zaten bir odadasın.');let code=String(b?.code||'').trim().toUpperCase(),r;
   if(action==='create'){if(rooms.size>=MAX_ROOMS)return reply(ack,503,'Oda kapasitesi dolu.');do{code=crypto.randomBytes(4).toString('hex').slice(0,6).toUpperCase()}while(rooms.has(code));r={players:new Map()};rooms.set(code,r);}else{if(!/^[A-F0-9]{6}$/.test(code)||(r=rooms.get(code))===undefined)return reply(ack,404,'Oda bulunamadı.');if(r.players.size>=LIMIT)return reply(ack,409,'Oda dolu.');}
   if([...r.players.values()].some(p=>String(p.accountId)===String(a.id)))return reply(ack,409,'Bu hesap zaten odada.');const p={id:socket.id,accountId:a.id,code,name:a.username,state:trustedState(b?.state),seen:Date.now()};members.set(socket.id,p);r.players.set(socket.id,p);ack({code,id:p.id,players:view(r)});
  }
  socket.on('life:create',(b,ack)=>connect('create',b,ack));socket.on('life:join',(b,ack)=>connect('join',b,ack));
  socket.on('life:sync',(b,ack)=>{if(typeof ack!=='function')return;const p=members.get(socket.id),r=p&&rooms.get(p.code);if(!p||!r)return reply(ack,410,'Oda oturumu sona erdi.');const now=Date.now();if(now-lastSync<80)return reply(ack,429,'Çok sık güncelleme.');lastSync=now;p.seen=now;p.state=trustedState(b?.state);ack({players:view(r)});});
  socket.on('life:leave',(_b,ack)=>{leave(socket);if(typeof ack==='function')ack({ok:true});});
  socket.on('disconnect',()=>{closed=true;leave(socket);});
 });
 const timer=setInterval(()=>{const now=Date.now();for(const [id,p] of members)if(now-p.seen>TTL){const s=ns.sockets.get(id);if(s)leave(s);else{members.delete(id);const r=rooms.get(p.code);r?.players.delete(id);if(r&&!r.players.size)rooms.delete(p.code);}}},5000);timer.unref?.();
 return {disconnectAccount,disconnectSession,close(){clearInterval(timer);for(const s of ns.sockets.values())s.disconnect(true);},rooms};
}
module.exports={attachAvatarLife,cleanState};
