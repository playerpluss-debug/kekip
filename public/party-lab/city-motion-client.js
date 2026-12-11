/* KEKIP City 19.6.2 — explicit connection transport; no automatic city activation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CityMotionClient=api;})(globalThis,()=>{
 const VERSION=1;
 function create({io,onState=()=>{},onStatus=()=>{},schedule=setInterval,unschedule=clearInterval}={}){
  if(typeof io!=='function')throw Error('Socket.IO bulunamadı.');
  let socket=null,timer=null,seq=0,status='offline',state=null,input={x:0,y:0,run:false};
  function report(next,message=''){status=next;onStatus({status:next,message});}
  function stopTimer(){if(timer!==null){unschedule(timer);timer=null;}}
  function valid(v,s){return v?.version===VERSION&&v.self===s.id&&['city','forest','shop-interior','fish-shop-interior'].includes(v.scene)&&Number.isSafeInteger(v.ack)&&Array.isArray(v.players)&&v.players.length<=8&&v.players.some(p=>p.id===v.self)&&v.players.every(p=>typeof p.id==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.y));}
  function accept(v,s){if(socket!==s||!valid(v,s))return false;state=v;onState(v);return true;}
  function send(){if(socket?.connected&&status==='online')socket.emit('city:input',{seq:seq++,...input});}
  function setInput(x=0,y=0,run=false){
   if(!Number.isFinite(x)||!Number.isFinite(y))return;
   const n=Math.max(1,Math.hypot(x,y)),next={x:x/n,y:y/n,run:!!run};
   const changed=next.x!==input.x||next.y!==input.y||next.run!==input.run;input=next;
   if(changed)send();
  }
  function shop(action,onResult=()=>{}){
   const s=socket;if(!s?.connected||status!=='online'||!['enter','fish-enter','exit'].includes(action))return false;
   setInput(0,0,false);
   s.timeout(5000).emit('city:shop',{action},(error,result)=>{
    if(socket!==s)return;
    if(error||!result?.ok||!accept(result.state,s)){onResult(false,result?.error||'Mağaza geçişi başarısız.');return;}
    onResult(true);
   });return true;
  }
  function disconnect(){
   const old=socket;socket=null;stopTimer();state=null;input={x:0,y:0,run:false};
   if(old){if(old.connected)old.emit('city:leave');old.disconnect();}
   report('offline');
  }
  function connect(){
   if(socket)return;
   report('connecting');
   const s=io('/city-motion',{autoConnect:false,reconnection:false});socket=s;
   s.on('connect',()=>{
    if(socket!==s)return;seq=0;
    s.timeout(5000).emit('city:join',{version:VERSION},(error,result)=>{
     if(socket!==s)return;
     if(error||!result?.ok||!accept(result.state,s)){disconnect();report('error',result?.error||'Şehir bağlantısı kurulamadı.');return;}
     report('online');send();timer=schedule(send,100);
    });
   });
   s.on('city:state',v=>{if(status==='online')accept(v,s);});
   s.on('city:ended',v=>{if(socket===s){disconnect();report('ended',v?.message||'Şehir oturumu sona erdi.');}});
   s.on('connect_error',e=>{if(socket===s){disconnect();report('error',e?.message||'Bağlantı kurulamadı.');}});
   s.on('disconnect',()=>{if(socket===s){disconnect();report('offline','Şehir bağlantısı kesildi.');}});
   s.connect();
  }
  return {connect,disconnect,setInput,shop,get state(){return state;},get status(){return status;}};
 }
 return {VERSION,create};
});
