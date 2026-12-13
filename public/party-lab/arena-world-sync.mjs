// Network-only preview: visual positions are derived from authoritative timestamps, not local roll RNG.
import {createBoardDice} from './arena-world-dice.mjs?v=2';
export function mountBoardSync({T,scene,nodes,routeBetweenStops,controls,camera,onState,token}){
 const colors=['#b47aef','#62b5e8','#e6a963','#77ce9b','#e78db7','#d5c76e','#a4a3f2','#e6e2ee'];
 const tokens=new Map(),dice=createBoardDice(T,scene),byId=new Map(nodes.map(n=>[n.id,n]));
 const root=new T.Group();root.name='Synchronized board seats';scene.add(root);
 const sphere=new T.SphereGeometry(.33,16,12),body=new T.CapsuleGeometry(.29,.43,5,12),base=new T.CylinderGeometry(.41,.46,.12,24);
 let socket,state=null,received=0,connected=false,activeRoll=null,rollClock=0,focus=false,closed=false;
 const stats={connected:false,players:[],phase:'connecting',you:null,visual:{positions:{},dieTop:null,dieVisible:false}};
 function pawn(slot){if(tokens.has(slot))return tokens.get(slot);const p=new T.Group(),m=new T.MeshStandardMaterial({color:colors[slot]});
  for(const [g,y] of [[base,.06],[body,.62],[sphere,1.23]]){const o=new T.Mesh(g,m);o.position.y=y;o.castShadow=true;p.add(o);}
  const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='#352047';ctx.beginPath();ctx.arc(32,32,29,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.font='bold 38px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(slot+1),32,32);const tex=new T.CanvasTexture(c);const label=new T.Sprite(new T.SpriteMaterial({map:tex,depthTest:false}));label.position.y=1.95;label.scale.set(.6,.6,.6);p.add(label);root.add(p);tokens.set(slot,p);return p;}
 function ingest(s){if(!s||!Array.isArray(s.players)||!Number.isFinite(s.serverTime))return;if(state&&s.id===state.id&&s.revision<state.revision)return;
  state=s;received=performance.now();stats.error=null;Object.assign(stats,{phase:s.phase,you:s.you,round:s.round,turn:s.turn,activeSlot:s.activeSlot,revision:s.revision,motion:s.motion,last:s.last,players:s.players});
  onState(stats);
 }
 function localTime(t){return state.serverTime+Math.max(0,t-received);}
 function update(t){if(!state)return;const now=localTime(t),m=state.motion;
  for(const p of state.players){const o=pawn(p.slot),n=byId.get(p.node);let point=n;
   if(m?.slot===p.slot&&now>=m.moveAt){const elapsed=Math.max(0,(now-m.moveAt)/m.stepMs),i=Math.min(m.path.length-1,Math.floor(elapsed));point=routeBetweenStops(byId.get(i?m.path[i-1]:m.from),byId.get(m.path[i]),Math.min(1,elapsed-i));}
   const angle=p.slot*Math.PI/4,offset=.58;o.position.set(point.x+Math.cos(angle)*offset,.39,point.z+Math.sin(angle)*offset);o.visible=true;stats.visual.positions[p.slot]={x:o.position.x,z:o.position.z};
  }
  if(m&&now<m.moveAt){const key=state.id+':'+m.turn;if(activeRoll!==key){if(activeRoll!==null)dice.reset();const n=byId.get(m.from);dice.start(m.value,new T.Vector3(n.x+Math.cos(n.yaw)*1.45,.44,n.z-Math.sin(n.yaw)*1.45));rollClock=m.startedAt;activeRoll=key;dice.update(rollClock);}dice.update(Math.max(rollClock,now));}
  else if(activeRoll!==null){dice.reset();activeRoll=null;}
  stats.visual.dieVisible=dice.root.visible;stats.visual.dieTop=dice.root.visible?dice.topValue():null;
  if(focus){const p=tokens.get(state.activeSlot??state.you);if(p){const dx=p.position.x-controls.target.x,dz=p.position.z-controls.target.z;controls.target.x+=dx;controls.target.z+=dz;camera.position.x+=dx;camera.position.z+=dz;}}
 }
 function requestRoll(){if(!connected||!state||state.phase!=='await-roll'||state.activeSlot!==state.you)return;socket.timeout(5000).emit('board:roll',{matchId:state.id,turn:state.turn},(err,result)=>{if(err||!result?.ok){stats.error=err?'Bağlantı zaman aşımı':result.error;onState(stats);}});}
 function loadSocket(){return typeof window.io==='function'?Promise.resolve():new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='/socket.io/socket.io.js';s.onload=resolve;s.onerror=reject;document.head.append(s);});}
 loadSocket().then(()=>{if(closed)return;socket=window.io('/arena-world-lab',{auth:{token},forceNew:true});socket.on('connect',()=>{stats.error=null;socket.emit('board:state-request',s=>{if(socket.connected){connected=stats.connected=true;ingest(s);}});});socket.on('board:state',s=>{connected=stats.connected=true;ingest(s);});socket.on('disconnect',()=>{connected=stats.connected=false;onState(stats);});socket.on('connect_error',e=>{stats.error=e.message;onState(stats);});}).catch(()=>{stats.error='Test bağlantısı yüklenemedi';onState(stats);});
 return {stats,update,requestRoll,focus(){focus=true;const p=tokens.get(state?.activeSlot??state?.you);if(p){controls.target.set(p.position.x,.8,p.position.z);camera.position.set(p.position.x+13,17,p.position.z+16);controls.update();}},overview(){focus=false;},dispose(){closed=true;socket?.disconnect();dice.dispose();root.removeFromParent();}};
}
