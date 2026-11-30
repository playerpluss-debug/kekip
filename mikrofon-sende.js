'use strict';
const {randomInt}=require('node:crypto');
const game=require('./mikrofon-sende-game');
const {voiceConfig,signalPayload}=require('./late-answer');
const canSpeak=(r,id)=>r.phase!=='sing'||(r.pausedRemaining==null&&game.player(r)?.id===id);
const CODE=/^[A-Z2-9]{5}$/, ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_SETTINGS=Object.freeze({rounds:5,think:10,sing:20,vote:10,jokers:1,visibility:'private'});
const options={rounds:[1,3,5,7],think:[10,15,20,30],sing:[15,20,30],vote:[5,10,15],jokers:[0,1,2,3],visibility:['private','public']};
function settings(value){if(!value||Object.getPrototypeOf(value)!==Object.prototype||Object.keys(value).some(k=>!Object.hasOwn(options,k)))return null;const result={...DEFAULT_SETTINGS,...value};return Object.keys(options).every(k=>options[k].includes(result[k]))?result:null;}
function attachMicrophone(io,accounts,{now=Date.now,schedule=setInterval,cancel=clearInterval,rng=randomInt,isDraining=()=>false,env=process.env}={}){
 const nsp=io.of('/mikrofon-sende'),rooms=new Map(),members=new Map(),voice=voiceConfig(env);
 const find=(r,id)=>r?.players.find(p=>p.id===id);
 const seat=(a,s=null)=>({id:a.id,username:a.username,online:!!s,socketId:s?.id||null,session:s?.data.session||null,ready:false,microphone:false,until:now()+60000});
 const snapshot=(r,id)=>({code:r.code,host:r.players.find(p=>p.id===r.host)?.username,me:find(r,id)?.username,party:r.party,...game.view(r,now(),id),settings:r.settings,canStart:game.canStart(r),players:r.players.map(({id,username,online,ready,microphone})=>({username,online,ready,microphone:!!microphone&&online&&canSpeak(r,id)}))});
 function broadcast(r){for(const p of r.players)if(p.online)nsp.sockets.get(p.socketId)?.emit('mic:state',snapshot(r,p.id));}
 function remove(r,id,reason){const p=find(r,id);if(!p)return;const wasCurrent=game.player(r)?.id===id;members.delete(id);r.players=r.players.filter(x=>x!==p);nsp.sockets.get(p.socketId)?.emit('mic:left',{reason});if(!r.players.length){rooms.delete(r.code);return;}if(r.host===id)r.host=(r.players.find(p=>p.online)||r.players[0]).id;game.afterRemove(r,id,now(),wasCurrent);broadcast(r);}
 function sweep(){const t=now();for(const r of rooms.values()){for(const p of [...r.players])if(!p.online&&p.until<=t)remove(r,p.id,'Oda koruma süresi doldu.');if(game.advance(r,t))broadcast(r);if(t-r.touched>3600000&&!game.active(r))for(const p of [...r.players])remove(r,p.id,'Oda hareketsizlik nedeniyle kapandı.');}}
 const timer=schedule(sweep,1000);timer?.unref?.();
 function create(players,config,party=false){if(rooms.size>=120)return null;let code;for(let i=0;i<64;i++){const key=Array.from({length:5},()=>ALPHABET[rng(ALPHABET.length)]).join('');if(!rooms.has(key)){code=key;break;}}if(!code)return null;const r={code,host:players[0].id,players,settings:config,party,touched:now(),phase:'lobby',sequence:0,deadline:null};rooms.set(code,r);for(const p of players)members.set(p.id,r);return r;}
 const publicRooms=id=>[...rooms.values()].filter(r=>r.phase==='lobby'&&!r.party&&r.settings.visibility==='public'&&r.players.length<8&&find(r,r.host)?.online&&!find(r,id)).slice(0,50).map(r=>({code:r.code,game:'microphone',host:find(r,r.host).username,players:r.players.length,capacity:8}));
 nsp.use(async(s,next)=>{try{s.data.account=await accounts.socketAccount(s);if(!s.data.account?.id)throw Error();s.data.session=accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]});next();}catch{next(Error('KEKIP hesabına giriş yap.'));}});
 nsp.on('connection',s=>{const a=s.data.account;const rates=new Map();const current=()=>{const r=members.get(a.id);return find(r,a.id)?.socketId===s.id?r:null;};const fail=(ack,error)=>ack({ok:false,error});const ok=ack=>ack({ok:true});
 function bind(event,fn,roomOnly=false){s.on('mic:'+event,(data,ack)=>{if(typeof ack!=='function')return;const t=now();const rateKey=event==='signal'?(data?.kind==='candidate'?'candidate':'description'):'game';const limit=rateKey==='candidate'?180:rateKey==='description'?30:20;let rate=rates.get(rateKey);if(!rate||t>=rate.until){rate={until:t+1000,count:0};rates.set(rateKey,rate);}if(++rate.count>limit)return fail(ack,'Çok hızlı işlem.');if(isDraining())return fail(ack,'Sunucu yeniden başlatılıyor.');if(!data||Object.getPrototypeOf(data)!==Object.prototype)return fail(ack,'Geçersiz istek.');sweep();const r=current();if(roomOnly&&!r)return fail(ack,'Önce odaya katıl.');if(r)r.touched=t;fn(data,ack,r);});}
 function enter(r,p,ack){if(!p)return fail(ack,'Oda bulunamadı.');if(p.online&&p.socketId!==s.id)return fail(ack,'Oda başka sekmede açık.');Object.assign(p,{online:true,socketId:s.id,session:s.data.session,until:null});r.touched=now();game.reconcile(r,now());ack({ok:true,code:r.code,state:snapshot(r,a.id),voice});broadcast(r);}
 bind('create',(d,ack)=>{const config=settings(d);if(!config)return fail(ack,'Oda ayarları geçersiz.');if(members.has(a.id))return fail(ack,'Önce mevcut odandan ayrıl.');const p=seat(a,s),r=create([p],config);if(!r)return fail(ack,'Yeni oda açılamıyor.');enter(r,p,ack);});
 bind('join',(d,ack)=>{const r=typeof d.code==='string'&&CODE.test(d.code)?rooms.get(d.code):null;if(!r)return fail(ack,'Oda bulunamadı.');const p=find(r,a.id);if(p)return enter(r,p,ack);if(members.has(a.id)||r.party||r.phase!=='lobby'||r.players.length>=8)return fail(ack,'Odaya katılınamıyor.');const player=seat(a,s);r.players.push(player);members.set(a.id,r);enter(r,player,ack);});
 bind('resume',(d,ack)=>{const r=members.get(a.id);if(!r||r.code!==d.code)return fail(ack,'Oda oturumu bulunamadı.');enter(r,find(r,a.id),ack);});
 bind('list',(_,ack)=>ack({ok:true,rooms:publicRooms(a.id)}));
 bind('sync',(_,ack,r)=>ack({ok:true,state:snapshot(r,a.id)}),true);
 bind('settings',(d,ack,r)=>{const config=settings(d);if(r.phase!=='lobby'||r.host!==a.id||!config||(r.party&&config.visibility!=='private'))return fail(ack,'Ayarlar değiştirilemedi.');r.settings=config;for(const p of r.players)p.ready=false;ok(ack);broadcast(r);},true);
 bind('ready',(d,ack,r)=>{if(r.phase!=='lobby'||typeof d.ready!=='boolean')return fail(ack,'Geçersiz hazır durumu.');find(r,a.id).ready=d.ready;ok(ack);broadcast(r);},true);
 bind('start',(_,ack,r)=>{if(r.host!==a.id||!game.start(r,now(),rng))return fail(ack,'En az iki oyuncu hazır olmalı.');ok(ack);broadcast(r);},true);
 for(const event of ['ready-to-sing','finish-singing','pass'])bind(event,(d,ack,r)=>{if(!game.action(r,a.id,d.sequence,event,now()))return fail(ack,'Bu işlem şu anda kullanılamaz.');ok(ack);broadcast(r);},true);
 bind('jury-vote',(d,ack,r)=>{if(!game.castVote(r,a.id,d,now()))return fail(ack,'Oy kullanılamadı.');ok(ack);broadcast(r);},true);
 bind('rematch',(_,ack,r)=>{if(r.host!==a.id||r.phase!=='final')return fail(ack,'Maç henüz tamamlanmadı.');game.reset(r,now());ok(ack);broadcast(r);},true);
 bind('microphone',(d,ack,r)=>{if(typeof d.enabled!=='boolean')return fail(ack,'Geçersiz mikrofon durumu.');const p=find(r,a.id);const enabled=d.enabled&&canSpeak(r,a.id);if(p.microphone!==enabled){p.microphone=enabled;broadcast(r);}ok(ack);},true);
 bind('signal',(d,ack,r)=>{const payload=signalPayload(d),target=r.players.find(p=>p.online&&p.username===d.to&&p.id!==a.id);if(!payload||!target)return fail(ack,'Ses bağlantısı isteği geçersiz.');nsp.sockets.get(target.socketId)?.emit('mic:signal',{from:a.username,...payload});ok(ack);},true);
 bind('leave',(_,ack,r)=>{const room=r||members.get(a.id),p=find(room,a.id);if(!p||p.online&&p.socketId!==s.id)return fail(ack,'Oda bulunamadı.');ok(ack);remove(room,a.id,'Odadan ayrıldın.');});
 s.on('disconnect',()=>{const r=current(),p=find(r,a.id);if(p){Object.assign(p,{online:false,socketId:null,microphone:false,until:now()+60000});game.reconcile(r,now());broadcast(r);}});
 });
 function disconnectAccount(id){const r=members.get(id);if(r)remove(r,id,'Hesap erişimi kapatıldı.');for(const s of nsp.sockets.values())if(s.data.account?.id===id)s.disconnect(true);}
 return {publicRooms,disconnectAccount,disconnectSession(token){if(!token)return;for(const [id,r] of [...members])if(find(r,id)?.session===token)remove(r,id,'Oturum sona erdi.');for(const s of nsp.sockets.values())if(s.data.session===token)s.disconnect(true);},
 reserveParty(list){sweep();if(!Array.isArray(list)||list.length<2||list.length>8||new Set(list.map(a=>a.id)).size!==list.length||list.some(a=>members.has(a.id)))throw Object.assign(Error('Parti üyeleri uygun değil.'),{status:409});const r=create(list.map(a=>seat(a)),{...DEFAULT_SETTINGS},true);if(!r)throw Object.assign(Error('Yeni oda açılamıyor.'),{status:409});return '/mikrofon-sende.html?partyRoom='+r.code;},
 checkpoint(){return [...rooms.values()].map(r=>({...r,deadline:null,pausedRemaining:game.active(r)?(r.pausedRemaining??Math.max(1,r.deadline-now())):null,players:r.players.map(({id,username,ready})=>({id,username,ready}))}));},
 restoreCheckpoint(entries){if(!Array.isArray(entries))return;for(const r of entries.slice(0,120)){if(!r||!CODE.test(r.code)||rooms.has(r.code)||!settings(r.settings)||!Array.isArray(r.players)||!r.players.length||r.players.length>8||r.players.some(p=>!p?.id||members.has(p.id))||!r.players.some(p=>p.id===r.host))continue;const restored={...r,phase:r.phase||'lobby',deadline:null,touched:now(),players:r.players.map(p=>({...seat(p),ready:!!p.ready}))};if(game.active(restored)&&restored.scoringVersion!==1){game.reset(restored,now());}rooms.set(r.code,restored);for(const p of restored.players)members.set(p.id,restored);}},
 close(){cancel(timer);}};
}
module.exports={attachMicrophone,settings,DEFAULT_SETTINGS};
