'use strict';
const {randomInt}=require('node:crypto');
const MIN=3,MAX=10,RECONNECT=60000,CODE=/^[A-Z2-9]{5}$/,ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_SETTINGS=Object.freeze({rounds:15,visibility:'private',voiceMode:'reveal'});
const OPTIONS={rounds:[10,15,20,30],visibility:['private','public'],voiceMode:['reveal','free']};
function settings(d){if(!d||Object.getPrototypeOf(d)!==Object.prototype||Object.keys(d).some(k=>!Object.hasOwn(OPTIONS,k)))return null;const v={...DEFAULT_SETTINGS,...d};return Object.keys(OPTIONS).every(k=>OPTIONS[k].includes(v[k]))?v:null;}
function attachMinds(io,accounts,{now=Date.now,schedule=setInterval,cancel=clearInterval,rng=randomInt,isDraining=()=>false}={}){
 const nsp=io.of('/ayni-kafadayiz'),rooms=new Map(),members=new Map();
 const find=(r,id)=>r?.players.find(p=>p.id===id);
 const seat=(a,s=null)=>({id:a.id,username:a.username,online:!!s,socketId:s?.id??null,session:s?.data.session??null,ready:false,until:now()+RECONNECT});
 const ready=r=>r.players.length>=MIN&&r.players.length<=MAX&&r.players.every(p=>p.online&&p.ready);
 const state=(r,id)=>({code:r.code,phase:'lobby',host:find(r,r.host)?.username,me:find(r,id)?.username,party:r.party,settings:{...r.settings},roundCount:r.settings.rounds,answerSeconds:20,revealSeconds:10,capacity:MAX,canStart:ready(r),players:r.players.map(({username,online,ready})=>({username,online,ready}))});
 function broadcast(r){for(const p of r.players)if(p.online)nsp.sockets.get(p.socketId)?.emit('minds:state',state(r,p.id));}
 function remove(r,id,reason){const p=find(r,id);if(!p)return;members.delete(id);r.players=r.players.filter(x=>x!==p);nsp.sockets.get(p.socketId)?.emit('minds:left',{reason});if(!r.players.length){rooms.delete(r.code);return;}if(r.host===id)r.host=(r.players.find(x=>x.online)||r.players[0]).id;for(const x of r.players)x.ready=false;broadcast(r);}
 function sweep(){const t=now();for(const r of rooms.values()){if(t-r.touched>3600000){for(const p of [...r.players])remove(r,p.id,'Oda hareketsizlik nedeniyle kapatıldı.');continue;}for(const p of [...r.players])if(!p.online&&p.until<=t)remove(r,p.id,'Yeniden bağlanma süresi doldu.');}}
 const timer=schedule(sweep,1000);timer?.unref?.();
 function create(players,config,party=false){if(rooms.size>=120)return null;let code;for(let i=0;i<64;i++){const c=Array.from({length:5},()=>ALPHABET[rng(ALPHABET.length)]).join('');if(!rooms.has(c)){code=c;break;}}if(!code)return null;const r={code,host:players[0].id,players,settings:config,party,touched:now()};rooms.set(code,r);for(const p of players)members.set(p.id,r);return r;}
 function publicRooms(id){return [...rooms.values()].filter(r=>!r.party&&r.settings.visibility==='public'&&r.players.length<MAX&&find(r,r.host)?.online&&!find(r,id)).slice(0,50).map(r=>({code:r.code,game:'minds',host:find(r,r.host).username,players:r.players.length,capacity:MAX}));}
 nsp.use(async(s,next)=>{try{s.data.account=await accounts.socketAccount(s);if(!s.data.account?.id||typeof s.data.account.username!=='string')throw Error();s.data.session=accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]});next();}catch{next(Error('Önce KEKIP hesabına giriş yap.'));}});
 nsp.on('connection',s=>{const a=s.data.account;let count=0,until=0;const current=()=>{const r=members.get(a.id);return find(r,a.id)?.socketId===s.id?r:null;};const fail=(ack,error,code)=>ack({ok:false,error,code});const ok=ack=>ack({ok:true});
 function bind(event,fn,roomOnly=false){s.on('minds:'+event,(d,ack)=>{if(typeof ack!=='function')return;const t=now();if(t>=until){until=t+1000;count=0;}if(++count>20)return fail(ack,'Çok hızlı işlem.','RATE');if(isDraining())return fail(ack,'Sunucu yeniden başlatılıyor.','DRAINING');if(!d||Object.getPrototypeOf(d)!==Object.prototype)return fail(ack,'Geçersiz istek.','INVALID');sweep();const r=current();if(roomOnly&&!r)return fail(ack,'Önce odaya katıl.','NOT_MEMBER');if(r)r.touched=t;fn(d,ack,r);});}
 function enter(r,p,ack){if(!p)return fail(ack,'Oda bulunamadı.','NOT_FOUND');if(p.online&&p.socketId!==s.id)return fail(ack,'Oda başka sekmede açık.','OTHER_TAB');Object.assign(p,{online:true,socketId:s.id,session:s.data.session,until:null});r.touched=now();ack({ok:true,code:r.code,state:state(r,a.id)});broadcast(r);}
 bind('create',(d,ack)=>{const config=settings(d);if(!config)return fail(ack,'Geçersiz oda ayarları.','INVALID');if(members.has(a.id))return fail(ack,'Önce mevcut odandan ayrıl.','ALREADY_MEMBER');const p=seat(a,s),r=create([p],config);if(!r)return fail(ack,'Yeni oda açılamıyor.','CAPACITY');enter(r,p,ack);});
 bind('join',(d,ack)=>{const r=typeof d.code==='string'&&CODE.test(d.code)?rooms.get(d.code):null;if(!r)return fail(ack,'Oda bulunamadı.','NOT_FOUND');const existing=find(r,a.id);if(existing)return enter(r,existing,ack);if(members.has(a.id)||r.party||r.players.length>=MAX)return fail(ack,'Odaya katılınamıyor.','JOIN_DENIED');const p=seat(a,s);r.players.push(p);for(const x of r.players)x.ready=false;members.set(a.id,r);enter(r,p,ack);});
 bind('resume',(d,ack)=>{const r=members.get(a.id);if(!r||(d.code!==undefined&&r.code!==d.code))return fail(ack,'Oda oturumu bulunamadı.','NOT_FOUND');enter(r,find(r,a.id),ack);});
 bind('list',(_,ack)=>ack({ok:true,rooms:publicRooms(a.id)}));
 bind('sync',(_,ack,r)=>ack({ok:true,state:state(r,a.id)}),true);
 bind('settings',(d,ack,r)=>{const v=settings(d);if(r.host!==a.id||!v||r.party&&v.visibility!=='private')return fail(ack,'Ayarlar değiştirilemedi.','DENIED');r.settings=v;for(const p of r.players)p.ready=false;ok(ack);broadcast(r);},true);
 bind('ready',(d,ack,r)=>{if(typeof d.ready!=='boolean')return fail(ack,'Geçersiz hazır durumu.','INVALID');find(r,a.id).ready=d.ready;ok(ack);broadcast(r);},true);
 bind('start',(_,ack)=>fail(ack,'Oyun motoru bir sonraki geliştirme aşamasında açılacak.','NOT_AVAILABLE'),true);
 bind('leave',(_,ack,r)=>{if(!r)return fail(ack,'Oda bulunamadı.','NOT_FOUND');ok(ack);remove(r,a.id,'Odadan ayrıldın.');},true);
 s.on('disconnect',()=>{const r=current(),p=find(r,a.id);if(p){Object.assign(p,{online:false,socketId:null,until:now()+RECONNECT});broadcast(r);}});
 });
 return {publicRooms,disconnectAccount(id){const r=members.get(id);if(r)remove(r,id,'Hesap erişimi kapatıldı.');for(const s of [...nsp.sockets.values()])if(s.data.account?.id===id)s.disconnect(true);},
 disconnectSession(token){if(!token)return;for(const [id,r] of [...members])if(find(r,id)?.session===token)remove(r,id,'Oturum sona erdi.');for(const s of [...nsp.sockets.values()])if(s.data.session===token)s.disconnect(true);},
 reserveParty(list){sweep();if(!Array.isArray(list)||list.length<MIN||list.length>MAX||list.some(a=>!a?.id||typeof a.username!=='string'||members.has(a.id))||new Set(list.map(a=>a.id)).size!==list.length)throw Object.assign(Error('Aynı Kafadayız için 3–10 uygun üye gerekli.'),{status:409});const r=create(list.map(a=>seat(a)),{...DEFAULT_SETTINGS},true);if(!r)throw Object.assign(Error('Yeni oda açılamıyor.'),{status:409});return '/ayni-kafadayiz.html?partyRoom='+r.code;},
 checkpoint(){return [...rooms.values()].map(r=>({code:r.code,host:r.host,settings:r.settings,party:r.party,players:r.players.map(({id,username,ready})=>({id,username,ready}))}));},
 restoreCheckpoint(entries){if(!Array.isArray(entries))return;for(const r of entries.slice(0,120)){const config=settings(r?.settings);if(!r||typeof r.code!=='string'||!CODE.test(r.code)||rooms.has(r.code)||!config||!Array.isArray(r.players)||!r.players.length||r.players.length>MAX||r.players.some(p=>!p?.id||typeof p.username!=='string'||members.has(p.id))||new Set(r.players.map(p=>p.id)).size!==r.players.length||!r.players.some(p=>p.id===r.host))continue;const restored={code:r.code,host:r.host,settings:{...config,visibility:r.party?'private':config.visibility},party:!!r.party,touched:now(),players:r.players.map(p=>({...seat(p),ready:p.ready===true}))};rooms.set(r.code,restored);for(const p of restored.players)members.set(p.id,restored);}},
 close(){cancel(timer);}};
}
module.exports={attachMinds,settings,DEFAULT_SETTINGS,MIN,MAX};
