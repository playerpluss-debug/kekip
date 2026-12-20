'use strict';
const {createArenaLobby}=require('./arena-world-lobby'),{createBoardMatch}=require('./arena-world-turns'),{attachBoardSync}=require('./arena-world-sync');
const ORDER=Object.freeze(['color','luck','glass','balance','ice','fishing','monster',...Object.keys(require('./public/party-lab/festival').games)]);
function schedule(rounds,rng=require('node:crypto').randomInt){
 const list=[];
 while(list.length<rounds){
  const bag=[...ORDER];
  for(let i=bag.length-1;i>0;i--){const j=rng(i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
  if(list.at(-1)===bag[0])[bag[0],bag[1]]=[bag[1],bag[0]];
  list.push(...bag);
 }
 return list.slice(0,rounds)
}
const MAX_CONNECTIONS=128,MAX_MATCH_MS=3*60*60*1000;
const tokenOf=(accounts,s)=>accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]});
function attachArenaWorldLive(io,accounts,{isDraining=()=>false,loadNodes=()=>import('./public/party-lab/arena-world-layout.mjs').then(m=>m.nodes),now=Date.now,canChat=async(id)=>typeof accounts.database!=='function'||!await require('./city-moderation').createCityModeration(accounts).muted(id),readChatStyle=async a=>{
 const db=await accounts.database();
 const q=await db.query("SELECT item_id FROM kekip_cosmetic_equipped WHERE account_id=$1 AND slot='chat'",[a.id]);
 return q.rows[0]?.item_id
},readAppearance=async(a,ch)=>{if(typeof accounts.database!=='function')return null;const v=await require('./home-wardrobe').read(await accounts.database(),a,ch);return {character:ch,saved:v.saved===true,look:v.saved?v.look:null};}}={}){
 const ns=io.of('/arena-world-lobby'),connections=new Map(),matches=new Map();let nodes=null,closed=false,loading=null,pending=0,sweeping=false;
 const readyNodes=()=>loading??=(Promise.resolve().then(loadNodes).then(n=>{nodes=n;return n}).catch(e=>{loading=null;throw e}));
 const fail=error=>({ok:false,error});
 const lobby=createArenaLobby({now,inLobby:id=>connections.has(id),onStart:({code,maxRounds,seats})=>{
  if(!nodes||closed||isDraining())throw Error('Not available');
  const match=createBoardMatch({players:seats,nodes,economyEnabled:true,crownRace:true,branching:true,maxRounds,now,offlineTurnMs:45000,relaxedDecisions:true});
  for(const p of seats)match.setOnline(p.id,false);
  const namespace='/arena-world-match-'+code;
  const transport=attachBoardSync(io,{match,namespace,authorize:async s=>{
   if(closed||isDraining()||matches.get(code)?.match!==match)return null;
   const a=await accounts.socketAccount(s);
   if(!a||a.onboarded===false||closed||isDraining()||matches.get(code)?.match!==match)return null;
   return lobby.authorize(a.id,code);
  },names:Object.fromEntries(seats.map(p=>[p.slot,p.name])),appearances:Object.fromEntries(seats.map(p=>[p.slot,p.appearance||{character:p.character,saved:false}])),openingEnabled:true,requireMiniReady:true,autoStartReadyTimeout:true,gateNow:now,chatEnabled:true,canChat,onFinished:()=>{lobby.sweep();broadcast();},reflexAutoAdvance:true,luckOptions:{turnMs:30000,offlineTurnMs:4500},festivalEnabled:true,miniGameOrder:schedule(maxRounds),...Object.fromEntries(ORDER.map(k=>[k+'Enabled',true]))});
  matches.set(code,{match,transport,started:now(),namespace});return match;
 },onClose:code=>{const m=matches.get(code);if(m){matches.delete(code);m.transport.close();/* Socket.IO retains explicit namespaces. Bound their lifetime as well. */io._nsps?.delete(m.namespace);}}});
 const broadcast=()=>{for(const [id,s] of connections)if(s.connected)s.emit('arena:state',lobby.state(id));};
 ns.use(async(s,next)=>{if(closed||isDraining()||connections.size+pending>=MAX_CONNECTIONS)return next(Error('ARENA_UNAVAILABLE'));pending++;try{const a=await accounts.socketAccount(s);if(!a||a.onboarded===false||closed||isDraining())return next(Error('ACCOUNT_REQUIRED'));s.data.arenaAccount=a;next();}catch{next(Error('ACCOUNT_REQUIRED'));}finally{pending--;}});
 ns.on('connection',s=>{
  if(closed||isDraining()){s.disconnect(false);return;}
  const a=s.data.arenaAccount,id=a.id,old=connections.get(id);connections.set(id,s);if(old&&old!==s)old.disconnect(false);lobby.sweep();lobby.reconnect(a);broadcast();
  let busy=false,last=-Infinity;
  const current=()=>!closed&&!isDraining()&&s.connected&&connections.get(id)===s;
  const command=(event,fn)=>s.on(event,async(body,ack)=>{
   if(typeof ack!=='function')return;
   if(!current())return ack(fail('STALE_CONNECTION'));
   if(busy||now()-last<250)return ack(fail('TRY_AGAIN'));busy=true;last=now();
   try{const account=await accounts.socketAccount(s);if(!current())return ack(fail('STALE_CONNECTION'));if(!account||account.id!==id||account.onboarded===false)return ack(fail('ACCOUNT_REQUIRED'));
    const r=await fn(account,body);ack(r);broadcast();
   }catch{ack(fail('ARENA_UNAVAILABLE'));}finally{busy=false;}
  });
  async function withLook(a,ch='gece'){let appearance=null;try{appearance=await readAppearance(a,ch);if(!appearance||JSON.stringify(appearance).length>16000)appearance=null;}catch{appearance=null;}
   try{
    const style=require('./public/party-lab/city-speech').normalizeStyle(await readChatStyle(a));
    if(style!=='default')appearance={...(appearance||{character:ch,saved:false}),chatStyle:style};
   }catch{}
   return {...a,appearance,character:ch};}
  // Wardrobe/style lookups may yield while this socket has been replaced.
  const lookCommand=fn=>async(a,b)=>{
   const v=await withLook(a,['gece','golge'].includes(b?.character)?b.character:'gece');
   return current()?fn(v,b):fail('STALE_CONNECTION');
  };
  command('arena:create',lookCommand((a,b)=>lobby.create(a,b?.maxRounds)));
  command('arena:join',lookCommand((a,b)=>lobby.join(a,String(b?.code??'').trim().toUpperCase())));
  command('arena:ready',async(a,b)=>{
   if(!['gece','golge'].includes(b?.character)||typeof b.ready!=='boolean')return fail('INVALID_READY');
   const room=lobby.state(id),v=await withLook(a,b.character);
   if(!current()||lobby.state(id)?.code!==room?.code)return fail('STALE_CONNECTION');
   return lobby.ready(a.id,b.ready,b.character,v.appearance);
  });
  let lastChat=-Infinity;
  command('arena:chat',async (a,b)=>{
   const room=lobby.state(id),text=typeof b?.text==='string'?b.text.trim():'';
   if(room?.phase!=='waiting'||!text||text.length>160||/[\u0000-\u001f\u007f]/.test(text)||now()-lastChat<1000)return fail('TRY_AGAIN');
   lastChat=now();
   if(!await canChat(id)||!current()||lobby.state(id)?.code!==room.code||lobby.state(id)?.phase!=='waiting')return fail('CHAT_DISABLED');
   for(const [other,peer] of connections)if(peer.connected&&lobby.state(other)?.code===room.code)peer.emit('arena:chat',{code:room.code,name:a.username.slice(0,40),text});
   return {ok:true}
  });
  command('arena:rematch',a=>lobby.rematch(a.id,id=>connections.has(id)));
  command('arena:leave',a=>lobby.leave(a.id));
  command('arena:start',async a=>{await readyNodes();if(!current())return fail('STALE_CONNECTION');return lobby.start(a.id);});
  s.on('disconnect',()=>{if(connections.get(id)!==s)return;connections.delete(id);lobby.disconnect(id);broadcast();});
 });
 function disconnectWhere(predicate){for(const [id,s] of [...connections])if(predicate(s,id))s.disconnect(false);for(const m of matches.values())m.transport.disconnectWhere((s,seat)=>predicate(s,seat.id));}
 const timer=setInterval(async()=>{if(sweeping||closed)return;sweeping=true;try{
  for(const [code,m] of matches)if(now()-m.started>=MAX_MATCH_MS)lobby.terminate(code);
  lobby.sweep();
  for(const [id,s] of [...connections]){try{const a=await accounts.socketAccount(s);if(!a||a.id!==id||a.onboarded===false)s.disconnect(false);}catch{s.disconnect(false);}}
  broadcast();
 }finally{sweeping=false;}},30000);timer.unref?.();
 return {disconnectSession:t=>disconnectWhere(s=>tokenOf(accounts,s)===t),disconnectAccount:id=>disconnectWhere((_s,i)=>i===id),close(){if(closed)return;closed=true;clearInterval(timer);for(const s of [...connections.values()])s.disconnect(false);connections.clear();lobby.close();}};
}
module.exports={attachArenaWorldLive,ORDER,schedule};
