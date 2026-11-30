'use strict';
const {randomInt}=require('node:crypto');
const game=require('./mahkeme-game');
const MIN=4,MAX=8,CODE=/^[A-Z2-9]{5}$/,ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEFAULT_SETTINGS=Object.freeze({cases:0,pace:'standard',visibility:'private'});
const OPTIONS={cases:[0,3,5,8],pace:['quick','standard','relaxed'],visibility:['private','public']};
function settings(d){if(!d||Object.getPrototypeOf(d)!==Object.prototype||Object.keys(d).some(k=>!Object.hasOwn(OPTIONS,k)))return null;const v={...DEFAULT_SETTINGS,...d};return Object.keys(OPTIONS).every(k=>OPTIONS[k].includes(v[k]))?v:null;}
function attachCourt(io,accounts,{now=Date.now,schedule=setInterval,cancel=clearInterval,rng=randomInt,isDraining=()=>false}={}){
 const nsp=io.of('/mahkeme'),rooms=new Map(),members=new Map();
 const find=(r,id)=>r?.players.find(p=>p.id===id);
 const seat=(a,s=null)=>({id:a.id,username:a.username,online:!!s,socketId:s?.id??null,session:s?.data.session??null,ready:false,until:now()+60000});
 const ready=game.canStart;
 const state=(r,id)=>({code:r.code,...game.view(r,id,now()),host:find(r,r.host)?.username,me:find(r,id)?.username,party:r.party,settings:r.settings,canStart:ready(r),players:r.players.map(({username,online,ready})=>({username,online,ready}))});
 function broadcast(r){for(const p of r.players)if(p.online)nsp.sockets.get(p.socketId)?.emit('court:state',state(r,p.id));}
 function remove(r,id,reason){const p=find(r,id);if(!p)return;members.delete(id);r.players=r.players.filter(x=>x!==p);nsp.sockets.get(p.socketId)?.emit('court:left',{reason});if(!r.players.length){rooms.delete(r.code);return;}if(r.host===id)r.host=(r.players.find(x=>x.online)||r.players[0]).id;for(const x of r.players)x.ready=false;game.afterRemove(r,now());broadcast(r);}
 function sweep(){const t=now();for(const r of rooms.values()){if(!game.active(r)&&t-r.touched>3600000){for(const p of [...r.players])remove(r,p.id,'Oda hareketsizlik nedeniyle kapatıldı.');continue;}for(const p of [...r.players])if(!p.online&&p.until<=t)remove(r,p.id,'Yeniden bağlanma süresi doldu.');if(rooms.has(r.code)&&game.advance(r,t)){r.touched=t;broadcast(r);}}}
 const timer=schedule(sweep,200);timer?.unref?.();
 function create(players,config,party=false){if(rooms.size>=120)return null;let code;for(let i=0;i<64;i++){const c=Array.from({length:5},()=>ALPHABET[rng(ALPHABET.length)]).join('');if(!rooms.has(c)){code=c;break;}}if(!code)return null;const r={code,host:players[0].id,players,settings:config,party,touched:now(),phase:'lobby',sequence:0,deadline:null};rooms.set(code,r);for(const p of players)members.set(p.id,r);return r;}
 function publicRooms(id){return [...rooms.values()].filter(r=>r.phase==='lobby'&&!r.party&&r.settings.visibility==='public'&&r.players.length<MAX&&find(r,r.host)?.online&&!find(r,id)).slice(0,50).map(r=>({code:r.code,game:'court',host:find(r,r.host).username,players:r.players.length,capacity:MAX}));}
 nsp.use(async(s,next)=>{try{s.data.account=await accounts.socketAccount(s);if(!s.data.account?.id)throw Error();s.data.session=accounts.sessionToken({get:k=>s.request.headers[k.toLowerCase()]});next();}catch{next(Error('Önce KEKIP hesabına giriş yap.'));}});
 nsp.on('connection',s=>{const a=s.data.account;let count=0,until=0;const current=()=>{const r=members.get(a.id);return find(r,a.id)?.socketId===s.id?r:null;};const fail=(ack,error)=>ack({ok:false,error});const ok=ack=>ack({ok:true});
 function bind(event,fn,roomOnly=false){s.on('court:'+event,(d,ack)=>{if(typeof ack!=='function')return;const t=now();if(t>=until){until=t+1000;count=0;}if(++count>20)return fail(ack,'Çok hızlı işlem.');if(isDraining())return fail(ack,'Sunucu yeniden başlatılıyor.');if(!d||Object.getPrototypeOf(d)!==Object.prototype)return fail(ack,'Geçersiz istek.');sweep();const r=current();if(roomOnly&&!r)return fail(ack,'Önce odaya katıl.');if(r)r.touched=t;fn(d,ack,r);});}
 function enter(r,p,ack){if(!p)return fail(ack,'Oda bulunamadı.');if(p.online&&p.socketId!==s.id)return fail(ack,'Oda başka sekmede açık.');Object.assign(p,{online:true,socketId:s.id,session:s.data.session,until:null});r.touched=now();game.reconcile(r,now());ack({ok:true,code:r.code,state:state(r,a.id)});broadcast(r);}
 bind('create',(d,ack)=>{const config=settings(d);if(!config)return fail(ack,'Geçersiz oda ayarları.');if(members.has(a.id))return fail(ack,'Önce mevcut odandan ayrıl.');const p=seat(a,s),r=create([p],config);if(!r)return fail(ack,'Yeni oda açılamıyor.');enter(r,p,ack);});
 bind('join',(d,ack)=>{const r=typeof d.code==='string'&&CODE.test(d.code)?rooms.get(d.code):null;if(!r)return fail(ack,'Oda bulunamadı.');const existing=find(r,a.id);if(existing)return enter(r,existing,ack);if(members.has(a.id)||r.party||r.phase!=='lobby'||r.players.length>=MAX)return fail(ack,'Odaya katılınamıyor.');const p=seat(a,s);r.players.push(p);for(const x of r.players)x.ready=false;members.set(a.id,r);enter(r,p,ack);});
 bind('resume',(d,ack)=>{const r=members.get(a.id);if(!r||r.code!==d.code)return fail(ack,'Oda oturumu bulunamadı.');enter(r,find(r,a.id),ack);});
 bind('list',(_,ack)=>ack({ok:true,rooms:publicRooms(a.id)}));
 bind('sync',(_,ack,r)=>ack({ok:true,state:state(r,a.id)}),true);
 bind('settings',(d,ack,r)=>{const v=settings(d);if(r.phase!=='lobby'||r.host!==a.id||!v||r.party&&v.visibility!=='private')return fail(ack,'Ayarlar değiştirilemedi.');r.settings=v;for(const p of r.players)p.ready=false;ok(ack);broadcast(r);},true);
 bind('ready',(d,ack,r)=>{if(r.phase!=='lobby'||typeof d.ready!=='boolean')return fail(ack,'Geçersiz hazır durumu.');find(r,a.id).ready=d.ready;ok(ack);broadcast(r);},true);
 bind('start',(_,ack,r)=>{if(r.host!==a.id||!game.start(r,now(),rng))return fail(ack,'En az 4 oyuncunun hazır olması gerekli.');ok(ack);broadcast(r);},true);
 bind('finish',(d,ack,r)=>{if(!game.finish(r,a.id,d.sequence,now()))return fail(ack,'Söz hakkı sende değil veya süre henüz dolmadı.');ok(ack);broadcast(r);},true);
 bind('rematch',(_,ack,r)=>{if(r.host!==a.id||r.phase!=='final')return fail(ack,'Duruşma henüz bitmedi.');game.reset(r,now());ok(ack);broadcast(r);},true);
 bind('leave',(_,ack)=>{const r=members.get(a.id),p=find(r,a.id);if(!p||p.online&&p.socketId!==s.id)return fail(ack,'Oda bulunamadı.');ok(ack);remove(r,a.id,'Odadan ayrıldın.');});
 s.on('disconnect',()=>{const r=current(),p=find(r,a.id);if(p){Object.assign(p,{online:false,socketId:null,until:now()+60000});game.reconcile(r,now());broadcast(r);}});
 });
 return {publicRooms,disconnectAccount(id){const r=members.get(id);if(r)remove(r,id,'Hesap erişimi kapatıldı.');for(const s of [...nsp.sockets.values()])if(s.data.account?.id===id)s.disconnect(true);},
 disconnectSession(token){if(!token)return;for(const [id,r] of [...members])if(find(r,id)?.session===token)remove(r,id,'Oturum sona erdi.');for(const s of [...nsp.sockets.values()])if(s.data.session===token)s.disconnect(true);},
 reserveParty(list){sweep();if(!Array.isArray(list)||list.length<MIN||list.length>MAX||list.some(a=>!a?.id||members.has(a.id))||new Set(list.map(a=>a.id)).size!==list.length)throw Object.assign(Error('Mahkeme için 4–8 uygun parti üyesi gerekli.'),{status:409});const r=create(list.map(a=>seat(a)),{...DEFAULT_SETTINGS},true);if(!r)throw Object.assign(Error('Yeni oda açılamıyor.'),{status:409});return '/mahkeme.html?partyRoom='+r.code;},
 checkpoint(){return [...rooms.values()].map(r=>({code:r.code,host:r.host,settings:r.settings,party:r.party,...game.checkpoint(r),pausedRemaining:game.active(r)?(r.pausedRemaining??Math.max(1,r.deadline-now())):null,players:r.players.map(({id,username,ready})=>({id,username,ready}))}));},
 restoreCheckpoint(entries){if(!Array.isArray(entries))return;for(const r of entries.slice(0,120)){const config=settings(r?.settings);if(!r||!CODE.test(r.code)||rooms.has(r.code)||!config||!Array.isArray(r.players)||!r.players.length||r.players.length>MAX||r.players.some(p=>!p?.id||typeof p.username!=='string'||members.has(p.id))||new Set(r.players.map(p=>p.id)).size!==r.players.length||!r.players.some(p=>p.id===r.host))continue;const restored={code:r.code,host:r.host,settings:{...config,visibility:r.party?'private':config.visibility},party:!!r.party,touched:now(),phase:'lobby',sequence:0,deadline:null,players:r.players.map(p=>({...seat(p),ready:!!p.ready}))};game.restore(restored,r,now());rooms.set(r.code,restored);for(const p of restored.players)members.set(p.id,restored);}},
 close(){cancel(timer);}};
}
module.exports={attachCourt,settings,DEFAULT_SETTINGS};
