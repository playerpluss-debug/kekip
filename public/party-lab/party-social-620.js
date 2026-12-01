'use strict';
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PartySocial620=api;})(globalThis,()=>{
 const actions=Object.freeze({hello:{label:'Selam!',icon:'👋',duration:2.2},heart:{label:'Kalp',icon:'💜',duration:2.2},clap:{label:'Alkış',icon:'👏',duration:2.4},celebrate:{label:'Birlikte kutla',icon:'🎉',duration:2.4},highfive:{label:'Çak!',icon:'✋',duration:1.8}});
 const paired=new Set(['celebrate','highfive']);
 function create(engine,{range=180,timeout=8,cooldown=.7,blocked=()=>false,allowDance=()=>false,allowObjection=()=>false,allowPaddle=()=>false}={}){
 const actions={hello:{label:'Selam!',icon:'👋',duration:2.2},heart:{label:'Kalp',icon:'💜',duration:2.2},clap:{label:'Alkış',icon:'👏',duration:2.4},celebrate:{label:'Birlikte kutla',icon:'🎉',duration:2.4},highfive:{label:'Çak!',icon:'✋',duration:1.8}};
 actions.dance={label:'Dans',icon:'♫',duration:3.2};
 actions.objection={label:'İtiraz!',icon:'⚖',duration:1.8};
 actions.paddle={label:'Teklif kartı',icon:'◆',duration:2.1};
 const paired=new Set(['celebrate','highfive']);
 if(![range,timeout,cooldown].every(Number.isFinite)||range<=0||timeout<=0||cooldown<0||typeof blocked!=='function')throw Error('Geçersiz etkileşim ayarı');
 let now=0,invite=null,sequence=0,last='';const active=new Map(),until=new Map();
 const exists=id=>engine.ordered().some(a=>a.id===id),moving=id=>exists(id)&&Math.hypot(engine.get(id).input.x,engine.get(id).input.y)>.01;
 const near=(a,b)=>a!==b&&exists(a)&&exists(b)&&Math.hypot(engine.get(a).x-engine.get(b).x,engine.get(a).y-engine.get(b).y)<=range;
 const busy=id=>active.has(id),pending=id=>!!invite&&(invite.from===id||invite.to===id);
 function stop(id,interrupted=false){const a=active.get(id);if(!a)return;const ids=[id];if(a.partner&&active.get(a.partner)?.token===a.token)ids.push(a.partner);for(const k of ids){active.delete(k);if(interrupted)until.set(k,now+cooldown);}}
 function reset(){active.clear();until.clear();invite=null;last='';}
 function can(id){return exists(id)&&!blocked(id)&&!busy(id)&&(until.get(id)||0)<=now&&!moving(id);}
 function start(id,kind,partner=null,token=++sequence){const a=engine.get(id);engine.input(id);a.mode='idle';if(kind==='clap'||kind==='celebrate'||kind==='dance'||kind==='objection'||kind==='paddle')a.dir='front';else if(partner){const b=engine.get(partner),dx=b.x-a.x,dy=b.y-a.y;if(dx||dy)a.dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'front':'back');}active.set(id,{kind,partner,token,start:now,end:now+actions[kind].duration});until.set(id,now+actions[kind].duration+cooldown);}
 function solo(id,kind){if(!Object.hasOwn(actions,kind)||paired.has(kind))throw Error('Geçersiz hareket');if(!can(id))throw Error('Önce dur veya etkileşimi bitir.');if(kind==='dance'&&!allowDance(id))throw Error('Dans pistine yaklaş.');if(kind==='objection'&&!allowObjection(id))throw Error('İtiraz hareketi yalnızca mahkeme salonunda kullanılabilir.');if(kind==='paddle'&&!allowPaddle(id))throw Error('Teklif kartı yalnızca galeri lobisinde kaldırılabilir.');if(pending(id))throw Error('Önce bekleyen daveti yanıtla veya iptal et.');start(id,kind);last=engine.get(id).name+' · '+actions[kind].label;}
 function request(from,to,kind){if(!paired.has(kind))throw Error('Geçersiz ortak hareket');if(invite)throw Error('Önce mevcut daveti yanıtla.');if(!near(from,to))throw Error('Oyuncuya yaklaş.');if(!can(from)||!can(to))throw Error('İki oyuncu da hazır ve sabit olmalı.');invite={from,to,kind,expires:now+timeout};last=engine.get(from).name+' davet gönderdi.';return {...invite};}
 function respond(id,accept){if(!invite||invite.to!==id)throw Error('Bu oyuncuya ait davet yok.');const p=invite;invite=null;if(!accept){last='Davet reddedildi.';return false;}if(now>=p.expires||!near(p.from,p.to)||!can(p.from)||!can(p.to)){last='Davet artık geçerli değil.';return false;}const token=++sequence;start(p.from,p.kind,p.to,token);start(p.to,p.kind,p.from,token);last='Ortak hareket: '+actions[p.kind].label;return true;}
 function cancel(id){if(pending(id)){invite=null;last='Davet iptal edildi.';}if(busy(id)){stop(id,true);last='Hareket iptal edildi.';}}
 function tick(dt){if(!Number.isFinite(dt)||dt<0)throw Error('Geçersiz zaman');now+=Math.min(dt,.05);for(const [id,a] of active){if(a.end<=now){stop(id);continue;}if(!exists(id)||blocked(id)||moving(id)||(a.partner&&(!near(id,a.partner)||blocked(a.partner)||moving(a.partner)))){stop(id,true);last='Hareket kesildi.';}}if(invite&&(now>=invite.expires||!near(invite.from,invite.to)||blocked(invite.from)||blocked(invite.to)||moving(invite.from)||moving(invite.to))){invite=null;last='Davet sona erdi.';}for(const id of until.keys())if(!exists(id))until.delete(id);}
 function effect(id){const a=active.get(id);return a?{...a,age:now-a.start,progress:Math.min(1,(now-a.start)/(a.end-a.start)),...actions[a.kind]}:null;}
 function frame(a){const f=engine.frame(a),e=effect(a.id);return e&&(e.kind==='clap'||e.kind==='celebrate')?{...f,dir:'front',mode:'idle',emote:'clap',emoteAge:Math.min(e.age,2.3)}:f;}
 function state(){return {invite:invite?{...invite,remaining:Math.max(0,invite.expires-now)}:null,last,active:[...active.keys()].map(id=>({id,...effect(id)}))};}
 return {near,can,busy,pending,solo,request,respond,cancel,tick,reset,effect,frame,state};
}
 return Object.freeze({create,actions});
});
