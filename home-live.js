'use strict';
const visits=require('./home-visits');
const MAX_ROOMS=64,MAX_PLAYERS=4,MAX_CONNECTIONS=128;
const error=(message,status=403)=>Object.assign(new Error(message),{status});
async function permission(db,a,inviteId,houseId=null){
 if(inviteId===null){if(houseId===null)return {hostId:a.id,inviteId:null};if(!require('./personal-homes').validHouseId(houseId))throw error('Ev kimliği geçersiz.');const q=await db.query('SELECT 1 FROM kekip_city_houses WHERE house_id=$1 AND owner_id=$2',[houseId,a.id]);if(!q.rows.length)throw error('Ev sana ait değil.');return {hostId:a.id,inviteId:null,houseId}}
 if(!visits.validId(inviteId))throw error('Davet geçersiz.');
 const q=await db.query(`SELECT i.host_id,i.house_id FROM kekip_home_invites i JOIN kekip_friendships f ON f.low_id=LEAST(i.host_id,i.guest_id) AND f.high_id=GREATEST(i.host_id,i.guest_id) AND f.status='accepted' JOIN kekip_football_accounts h ON h.id=i.host_id AND h.blocked_at IS NULL LEFT JOIN kekip_city_houses ch ON ch.house_id=i.house_id AND ch.owner_id=i.host_id WHERE (i.house_id IS NULL OR ch.house_id IS NOT NULL) AND i.id=$1 AND i.guest_id=$2 AND i.status='accepted' AND i.expires_at>now()`,[inviteId,a.id]);
 if(!q.rows.length)throw error('Ev ziyaret izni geçersiz.');return {hostId:q.rows[0].host_id,inviteId,...(q.rows[0].house_id?{houseId:q.rows[0].house_id}:{})};
}
function cleanFrame(p){if(!p||!['gece','golge'].includes(p.kind)||!['idle','walk','run','jump','runJump','sit','stand','lie','turnLeft','turnRight','edit'].includes(p.action)||![p.x,p.z,p.yaw].every(Number.isFinite)||p.x< -4.76||p.x>4.90||p.z< -3.76||p.z>3.92||Math.abs(p.yaw)>Math.PI*4)return null;
 return {kind:p.kind,action:p.action,x:Math.round(p.x*100)/100,z:Math.round(p.z*100)/100,yaw:Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw)),item:typeof p.item==='string'&&/^[a-z-]{1,30}$/.test(p.item)?p.item:null,...(Number.isFinite(p.phase)&&p.phase>=0&&p.phase<=1?{phase:p.phase}:{}),...(Number.isFinite(p.actionTime)&&p.actionTime>=0?{actionTime:Math.min(3600,p.actionTime)}:{})};
}
const roomKey=p=>p.houseId?'city:'+p.houseId:p.hostId;
function attachHomeLive(io,accounts,{isDraining=()=>false}={}){
 const nsp=io.of('/personal-home'),rooms=new Map(),members=new Map();let connections=0,sweeping=false;
 const publicPlayer=m=>({id:m.socket.id,name:m.name,...m.frame});
 function leave(socket,reason){const m=members.get(socket.id);if(!m)return;members.delete(socket.id);const room=rooms.get(roomKey(m));room?.delete(socket.id);socket.leave('home:'+roomKey(m));if(room&&!room.size)rooms.delete(roomKey(m));else nsp.to('home:'+roomKey(m)).emit('home:leave',{id:socket.id});if(reason)socket.emit('home:ended',{message:reason});}
 function kick(predicate,message){for(const m of [...members.values()])if(predicate(m))leave(m.socket,message)}
 nsp.use((socket,next)=>{if(isDraining()||connections>=MAX_CONNECTIONS)return next(error('Ev bağlantısı dolu.'));const token=accounts.sessionToken({get:k=>socket.request.headers[k.toLowerCase()]});if(!token)return next(error('Oturum gerekli.'));next()});
 nsp.on('connection',socket=>{connections++;let pending=false,lastJoin=0,epoch=0;
 socket.on('home:join',async(body,ack)=>{if(typeof ack!=='function')return;const now=Date.now();if(pending||now-lastJoin<1000||isDraining())return ack({ok:false,error:'Tekrar dene.'});lastJoin=now;pending=true;const request=++epoch;
 try{const a=await accounts.socketAccount(socket),db=await accounts.database(),p=await permission(db,a,body?.inviteId??null,body?.houseId??null);if(!socket.connected||request!==epoch)return;
 leave(socket);let room=rooms.get(roomKey(p));if(!room){if(rooms.size>=MAX_ROOMS)throw error('Ev bağlantıları dolu.');room=new Map();rooms.set(roomKey(p),room)}
 if([...room.values()].some(m=>m.accountId===a.id))throw error('Bu ev başka sekmede açık.');
 if(room.size>=MAX_PLAYERS)throw error('Ev dolu.');
 const m={socket,hostId:p.hostId,houseId:p.houseId,inviteId:p.inviteId,accountId:a.id,name:a.username,last:0,frame:null};members.set(socket.id,m);room.set(socket.id,m);await socket.join('home:'+roomKey(p));
 if(!socket.connected||members.get(socket.id)!==m){leave(socket);return}
 ack({ok:true,players:[...room.values()].filter(v=>v!==m&&v.frame).map(publicPlayer),capacity:MAX_PLAYERS});
 }catch(e){leave(socket);ack({ok:false,error:e.status?e.message:'Ev bağlantısı kurulamadı.'})}finally{pending=false}});
 socket.on('home:frame',body=>{const m=members.get(socket.id),now=Date.now();if(!m||isDraining()||now-m.last<90)return;const frame=cleanFrame(body);if(!frame||(m.inviteId&&frame.action==='edit'))return;m.last=now;m.frame=frame;socket.to('home:'+roomKey(m)).volatile.emit('home:frame',publicPlayer(m))});
 socket.on('home:leave',()=>{epoch++;leave(socket)});
 socket.on('disconnect',()=>{epoch++;connections=Math.max(0,connections-1);leave(socket)});
 });
 // Recheck accepted friendship, session expiry and blocking even when the guest is idle.
 const timer=setInterval(async()=>{if(sweeping)return;sweeping=true;try{for(const m of [...members.values()]){try{const a=await accounts.socketAccount(m.socket);if(a.id!==m.accountId)throw error('Oturum değişti.');const p=await permission(await accounts.database(),a,m.inviteId,m.houseId??null);if(p.hostId!==m.hostId||roomKey(p)!==roomKey(m))throw error('Ev izni değişti.')}catch{if(members.get(m.socket.id)===m)leave(m.socket,'Ev bağlantı izni sona erdi.')}}}finally{sweeping=false}},15000);timer.unref?.();
 return {revoke(id){kick(m=>m.inviteId===id,'Ev sahibi ziyaret iznini iptal etti.')},disconnectAccount(id){kick(m=>m.accountId===id||m.hostId===id,'Ev bağlantısı kapatıldı.')},disconnectSession(token){kick(m=>accounts.sessionToken({get:k=>m.socket.request.headers[k.toLowerCase()]})===token,'Oturum sona erdi.')},close(){clearInterval(timer);kick(()=>true,'Ev bağlantısı kapatıldı.')}};
}
module.exports={cleanFrame,permission,attachHomeLive,MAX_PLAYERS};
