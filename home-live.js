'use strict';
const visits=require('./home-visits');
const MAX_ROOMS=64,MAX_PLAYERS=4,MAX_CONNECTIONS=128;
const error=(message,status=403)=>Object.assign(new Error(message),{status});
async function permission(db,a,inviteId,houseId=null){
 if(inviteId===null){if(houseId===null)return {hostId:a.id,inviteId:null};if(!require('./personal-homes').validHouseId(houseId))throw error('Ev kimliği geçersiz.');const q=await db.query('SELECT lease_id,ends_at FROM kekip_city_house_leases WHERE house_id=$1 AND tenant_id=$2 AND ends_at>clock_timestamp()',[houseId,a.id]);if(!q.rows.length)throw error('Ev sana ait değil.');return {hostId:a.id,inviteId:null,houseId,leaseId:q.rows[0].lease_id,endsAt:q.rows[0].ends_at}}
 if(!visits.validId(inviteId))throw error('Davet geçersiz.');
 const q=await db.query(`SELECT i.host_id,i.house_id,i.lease_id,ch.ends_at FROM kekip_home_invites i JOIN kekip_friendships f ON f.low_id=LEAST(i.host_id,i.guest_id) AND f.high_id=GREATEST(i.host_id,i.guest_id) AND f.status='accepted' JOIN kekip_football_accounts h ON h.id=i.host_id AND h.blocked_at IS NULL LEFT JOIN kekip_city_house_leases ch ON ch.house_id=i.house_id AND ch.tenant_id=i.host_id AND ch.lease_id=i.lease_id AND ch.ends_at>clock_timestamp() WHERE (i.house_id IS NULL OR ch.house_id IS NOT NULL) AND i.id=$1 AND i.guest_id=$2 AND i.status='accepted' AND i.expires_at>now()`,[inviteId,a.id]);
 if(!q.rows.length)throw error('Ev ziyaret izni geçersiz.');return {hostId:q.rows[0].host_id,inviteId,...(q.rows[0].house_id?{houseId:q.rows[0].house_id,leaseId:q.rows[0].lease_id,endsAt:q.rows[0].ends_at}:{})};
}
function cleanFrame(p){if(!p||!['gece','golge'].includes(p.kind)||!['idle','walk','run','jump','runJump','sit','stand','lie','turnLeft','turnRight','edit'].includes(p.action)||![p.x,p.z,p.yaw].every(Number.isFinite)||p.x< -4.76||p.x>4.90||p.z< -3.76||p.z>3.92||Math.abs(p.yaw)>Math.PI*4)return null;
 return {kind:p.kind,action:p.action,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),item:typeof p.item==='string'&&/^[a-z-]{1,30}$/.test(p.item)?p.item:null,...(Number.isFinite(p.phase)&&p.phase>=0&&p.phase<=1?{phase:p.phase}:{}),...(Number.isFinite(p.actionTime)&&p.actionTime>=0?{actionTime:Math.min(3600,p.actionTime)}:{})};
}
const roomKey=p=>p.houseId?'city:'+p.houseId+':'+p.leaseId:p.hostId;
function attachHomeLive(io,accounts,{isDraining=()=>false}={}){
 const nsp=io.of('/personal-home'),rooms=new Map(),members=new Map(),revokedLeases=new Map();let connections=0,sweeping=false;
 function pruneRevoked(){const t=Date.now();for(const [key,until] of revokedLeases)if(until<=t)revokedLeases.delete(key);}
 function revokeLease(houseId,leaseId){if(!houseId||!leaseId)return;pruneRevoked();revokedLeases.set('city:'+houseId+':'+leaseId,Date.now()+60000);kick(m=>m.houseId===houseId&&m.leaseId===leaseId,'Kiralama yönetici tarafından sonlandırıldı.');}
 const publicPlayer=m=>({id:m.socket.id,name:m.name,...m.frame});
 function leave(socket,reason){const m=members.get(socket.id);if(!m)return;members.delete(socket.id);const room=rooms.get(roomKey(m));room?.delete(socket.id);socket.leave('home:'+roomKey(m));if(room&&!room.size)rooms.delete(roomKey(m));else nsp.to('home:'+roomKey(m)).emit('home:leave',{id:socket.id});if(reason)socket.emit('home:ended',{message:reason});}
 function kick(predicate,message){for(const m of [...members.values()])if(predicate(m))leave(m.socket,message)}
 nsp.use((socket,next)=>{if(isDraining()||connections>=MAX_CONNECTIONS)return next(error('Ev bağlantısı dolu.'));const token=accounts.sessionToken({get:k=>socket.request.headers[k.toLowerCase()]});if(!token)return next(error('Oturum gerekli.'));next()});
 nsp.on('connection',socket=>{connections++;let pending=false,lastJoin=0,epoch=0;
 socket.on('home:join',async(body,ack)=>{if(typeof ack!=='function')return;const now=Date.now();if(pending||now-lastJoin<1000||isDraining())return ack({ok:false,error:'Tekrar dene.'});lastJoin=now;pending=true;const request=++epoch;
 try{const a=await accounts.socketAccount(socket),db=await accounts.database(),p=await permission(db,a,body?.inviteId??null,body?.houseId??null);if(!socket.connected||request!==epoch)return;
 pruneRevoked();if(revokedLeases.has(roomKey(p)))throw error('Kiralama sona erdi.');
 leave(socket);let room=rooms.get(roomKey(p));if(!room){if(rooms.size>=MAX_ROOMS)throw error('Ev bağlantıları dolu.');room=new Map();rooms.set(roomKey(p),room)}
 if([...room.values()].some(m=>m.accountId===a.id))throw error('Bu ev başka sekmede açık.');
 if(room.size>=MAX_PLAYERS)throw error('Ev dolu.');
 const m={socket,hostId:p.hostId,houseId:p.houseId,leaseId:p.leaseId,endsAt:p.endsAt,inviteId:p.inviteId,accountId:a.id,name:a.username,last:0,frame:null};members.set(socket.id,m);room.set(socket.id,m);await socket.join('home:'+roomKey(p));
 if(!socket.connected||members.get(socket.id)!==m){leave(socket);return}
 ack({ok:true,players:[...room.values()].filter(v=>v!==m&&v.frame).map(publicPlayer),capacity:MAX_PLAYERS});
 }catch(e){leave(socket);ack({ok:false,error:e.status?e.message:'Ev bağlantısı kurulamadı.'})}finally{pending=false}});
 socket.on('home:frame',body=>{const m=members.get(socket.id),now=Date.now();if(!m||isDraining()||now-m.last<90)return;if(m.endsAt&&now>=new Date(m.endsAt).getTime())return;const frame=cleanFrame(body);if(!frame||(m.inviteId&&frame.action==='edit'))return;m.last=now;m.frame=frame;socket.to('home:'+roomKey(m)).volatile.emit('home:frame',publicPlayer(m))});
 socket.on('home:leave',()=>{epoch++;leave(socket)});
 socket.on('disconnect',()=>{epoch++;connections=Math.max(0,connections-1);leave(socket)});
 });
 // Recheck accepted friendship, session expiry and blocking even when the guest is idle.
 const timer=setInterval(async()=>{if(sweeping)return;sweeping=true;try{for(const m of [...members.values()]){try{const a=await accounts.socketAccount(m.socket);if(a.id!==m.accountId)throw error('Oturum değişti.');const p=await permission(await accounts.database(),a,m.inviteId,m.houseId??null);if(p.hostId!==m.hostId||roomKey(p)!==roomKey(m))throw error('Ev izni değişti.');m.endsAt=p.endsAt}catch{if(members.get(m.socket.id)===m)leave(m.socket,'Ev bağlantı izni sona erdi.')}}}finally{sweeping=false}},15000);timer.unref?.();
 function kitchenPosition(account,token,houseId,leaseId){
  for(const m of members.values())if(m.accountId===account&&m.hostId===account&&!m.inviteId&&m.houseId===houseId&&m.leaseId===leaseId&&m.socket.connected&&m.frame&&Date.now()-m.last<8000&&new Date(m.endsAt).getTime()>Date.now()&&accounts.sessionToken({get:k=>m.socket.request.headers[k.toLowerCase()]})===token)return {...m.frame};
  return null;
 }
 return {kitchenPosition,revokeLease,revoke(id){kick(m=>m.inviteId===id,'Ev sahibi ziyaret iznini iptal etti.')},disconnectAccount(id){kick(m=>m.accountId===id||m.hostId===id,'Ev bağlantısı kapatıldı.')},disconnectSession(token){kick(m=>accounts.sessionToken({get:k=>m.socket.request.headers[k.toLowerCase()]})===token,'Oturum sona erdi.')},close(){clearInterval(timer);revokedLeases.clear();kick(()=>true,'Ev bağlantısı kapatıldı.')}};
}
module.exports={cleanFrame,permission,attachHomeLive,MAX_PLAYERS};
