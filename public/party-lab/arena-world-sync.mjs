// Network-only preview: visual positions are derived from authoritative timestamps, not local roll RNG.
import {createBoardDice} from './arena-world-dice.mjs?v=2';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadBoardActor} from './arena-world-actor.mjs?v=5';
import {seatOffsets,poseSchedule} from './arena-world-seat-layout.mjs?v=1';
export function mountBoardSync({T,scene,nodes,routeBetweenStops,controls,camera,onState,token}){
 const colors=['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'];
 const actors=new Map(),pending=new Map(),failed=new Set(),poseFrames=new Map(),abort=new AbortController();let queue=Promise.resolve(),formation={};
 const tokens=new Map(),dice=createBoardDice(T,scene),byId=new Map(nodes.map(n=>[n.id,n]));
 const root=new T.Group();root.name='Synchronized board seats';scene.add(root);
 const sphere=new T.SphereGeometry(.33,16,12),body=new T.CapsuleGeometry(.29,.43,5,12),base=new T.CylinderGeometry(.41,.46,.12,24);
 let socket,state=null,received=0,connected=false,activeRoll=null,rollClock=0,focus=false,closed=false;
 const stats={connected:false,players:[],phase:'connecting',you:null,visual:{positions:{},dieTop:null,dieVisible:false,actors:{},poseUpdates:0,idleSkipped:0}};
 function pawn(slot){if(tokens.has(slot))return tokens.get(slot);const p=new T.Group(),m=new T.MeshStandardMaterial({color:colors[slot]});
  for(const [g,y] of [[base,.06],[body,.62],[sphere,1.23]]){const o=new T.Mesh(g,m);o.position.y=y;o.castShadow=true;p.add(o);}
  const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#352047';ctx.beginPath();ctx.arc(32,32,29,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 38px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(slot+1),32,32);const tex=new T.CanvasTexture(c);const label=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));label.position.y=1.95;label.scale.set(.6,.6,.6);p.add(label);p.userData.fallback=p.children.filter(o=>o!==label);p.userData.label=label;root.add(p);tokens.set(slot,p);return p;}
 function ensureActor(player){
  const {slot,appearance}=player;if(!appearance||!['gece','golge'].includes(appearance.character)||actors.has(slot)||pending.has(slot)||failed.has(slot))return;
  const p=pawn(slot);stats.visual.actors[slot]={state:'queued',character:appearance.character};pending.set(slot,true);
  queue=queue.then(async()=>{if(closed)return;stats.visual.actors[slot].state='loading';try{
   const actor=await loadBoardActor({THREE:T,loader:new GLTFLoader(),character:appearance.character,appearance,useAccount:false,signal:abort.signal});
   if(closed){actor.dispose();return;}actors.set(slot,actor);p.add(actor.root);p.userData.fallback.forEach(o=>o.visible=false);
   actor.root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(actor.root),height=box.max.y-box.min.y;
   // Preserve the shared character proportions; label remains above the loaded head.
   if(Number.isFinite(height)&&height>0)p.userData.label.position.y=Math.max(1.95,height+.32);
   stats.visual.actors[slot]={state:'ready',...actor.stats};
  }catch(e){if(!closed){failed.add(slot);stats.visual.actors[slot]={state:'error',character:appearance.character,error:String(e)};}}
  finally{pending.delete(slot);}});
 }
 function ingest(s){if(!s||!Array.isArray(s.players)||!Number.isFinite(s.serverTime))return;if(state&&s.id===state.id&&s.revision<state.revision)return;
  formation=seatOffsets(s.players.map(p=>p.slot));state=s;received=performance.now();stats.error=null;Object.assign(stats,{phase:s.phase,you:s.you,round:s.round,turn:s.turn,activeSlot:s.activeSlot,revision:s.revision,motion:s.motion,last:s.last,players:s.players,economy:s.economy??null,maxRounds:s.maxRounds,standings:s.standings,reflex:s.reflex??null,color:s.color??null,length:s.length??null,timing:s.timing??null,luck:s.luck??null,glass:s.glass??null,balance:s.balance??null,lastMiniGame:s.lastMiniGame??null});
  for(const p of s.players)ensureActor(p);onState(stats);
 }
 function localTime(t){return state.serverTime+Math.max(0,t-received);}
 function update(t){if(!state)return;const now=localTime(t),m=state.motion;
  for(const p of state.players){const o=pawn(p.slot),n=byId.get(p.node);let point=n,heading=n.yaw,mode='idle';
   if(m?.slot===p.slot&&now>=m.moveAt){const elapsed=Math.max(0,(now-m.moveAt)/m.stepMs),i=Math.min(m.path.length-1,Math.floor(elapsed)),from=byId.get(i?m.path[i-1]:m.from),to=byId.get(m.path[i]),u=Math.min(1,elapsed-i);point=routeBetweenStops(from,to,u);const a=routeBetweenStops(from,to,Math.max(0,u-.015)),b=routeBetweenStops(from,to,Math.min(1,u+.015));heading=Math.atan2(b.x-a.x,b.z-a.z);if(now<m.endsAt)mode='run';}
   const offset=formation[p.slot];if(!state.reflex&&!state.color&&!state.length&&!state.timing&&!state.luck&&!state.glass&&!state.balance)o.position.set(point.x+offset.x,.39,point.z+offset.z);if(state.reflex||state.color||state.length||state.timing||state.luck||state.glass||state.balance){heading=0;mode='idle';}o.visible=true;stats.visual.positions[p.slot]={x:o.position.x,z:o.position.z};const actor=actors.get(p.slot);if(actor&&!state.luck&&!state.glass&&!state.balance){const frame=poseSchedule(poseFrames.get(p.slot),{time:t,mode,slot:p.slot,count:state.players.length});if(frame){actor.update({dt:frame.dt,mode,heading,speed:mode==='run'?3.35:0});poseFrames.set(p.slot,frame);stats.visual.poseUpdates++;}else stats.visual.idleSkipped++;stats.visual.actors[p.slot].mode=mode;}
  }
  if(m&&now<m.moveAt){const key=state.id+':'+m.turn;if(activeRoll!==key){if(activeRoll!==null)dice.reset();const n=byId.get(m.from);dice.start(m.value,new T.Vector3(n.x+Math.cos(n.yaw)*1.45,.44,n.z-Math.sin(n.yaw)*1.45));rollClock=m.startedAt;activeRoll=key;dice.update(rollClock);}dice.update(Math.max(rollClock,now));}
  else if(activeRoll!==null){dice.reset();activeRoll=null;}
  stats.visual.dieVisible=dice.root.visible;stats.visual.dieTop=dice.root.visible?dice.topValue():null;
  if(focus){const p=tokens.get(state.activeSlot??state.you);if(p){const dx=p.position.x-controls.target.x,dz=p.position.z-controls.target.z;controls.target.x+=dx;controls.target.z+=dz;camera.position.x+=dx;camera.position.z+=dz;}}
 }
 function requestRoll(){if(!connected||!state||state.phase!=='await-roll'||state.activeSlot!==state.you)return;socket.timeout(5000).emit('board:roll',{matchId:state.id,turn:state.turn},(err,result)=>{if(err||!result?.ok){stats.error=err?'Bağlantı zaman aşımı':result.error;onState(stats);}});}
 function loadSocket(){return typeof window.io==='function'?Promise.resolve():new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/socket.io/socket.io.js';s.onload=resolve;s.onerror=reject;document.head.append(s);});}
 loadSocket().then(()=>{if(closed)return;socket=window.io('/arena-world-lab',{auth:{token},forceNew:true});socket.on('connect',()=>{stats.error=null;socket.emit('board:state-request',s=>{if(socket.connected){connected=stats.connected=true;ingest(s);}});});socket.on('board:state',s=>{connected=stats.connected=true;ingest(s);});socket.on('disconnect',()=>{connected=stats.connected=false;onState(stats);});socket.on('connect_error',e=>{stats.error=e.message;onState(stats);});}).catch(()=>{stats.error='Test bağlantısı yüklenemedi';onState(stats);});
 return {stats,update,requestRoll,getPawn:slot=>tokens.get(slot),getActor:slot=>actors.get(slot),requestReflex(id,attempt,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:reflex-press',{id,attempt},(err,result)=>done(err?{ok:false}:result));},requestColor(id,question,choice,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:color-choose',{id,question,choice},(err,result)=>done(err?{ok:false}:result));},requestLength(id,choice,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:length-choose',{id,choice},(err,result)=>done(err?{ok:false}:result));},requestTiming(id,question,done){if(!connected){done({ok:false});return;}socket.timeout(5000).emit('board:timing-press',{id,question},(err,result)=>done(err?{ok:false}:result));},requestLuckMove(id,turn,x,z,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:luck-move',{id,turn,x,z},(err,result)=>done(err?{ok:false}:result));},requestLuckChoose(id,turn,button,done){if(!connected){done({ok:false});return;}socket.timeout(3000).emit('board:luck-choose',{id,turn,button},(err,result)=>done(err?{ok:false}:result));},requestGlassInput(id,seq,x,z,run,jump,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:glass-input',{id,seq,x,z,run,jump},(err,result)=>done(err?{ok:false}:result));},requestBalanceInput(id,seq,x,z,run,jump,done){if(!connected){done({ok:false});return;}socket.timeout(1000).emit('board:balance-input',{id,seq,x,z,run,jump},(err,result)=>done(err?{ok:false}:result));},requestProperty(action,extra,done){if(!connected||!state){done({ok:false,error:'OFFLINE'});return;}socket.timeout(5000).emit('board:property-action',{...extra,matchId:state.id,turn:state.turn,action},(err,result)=>done(err?{ok:false,error:'OFFLINE'}:result));},focus(){focus=true;const p=tokens.get(state?.activeSlot??state?.you);if(p){controls.target.set(p.position.x,.8,p.position.z);camera.position.set(p.position.x+13,17,p.position.z+16);controls.update();}},overview(){focus=false;},dispose(){closed=true;abort.abort();socket?.disconnect();dice.dispose();for(const actor of actors.values())actor.dispose();actors.clear();root.traverse(o=>{if(o.material){o.material.map?.dispose();o.material.dispose();}});sphere.dispose();body.dispose();base.dispose();root.removeFromParent();}};
}
