'use strict';
// Fixed-step authoritative racing simulation. The safe route is never serialized.
const {randomInt,randomUUID}=require('node:crypto');
const ROWS=8,COLS=3,DX=2.2,DZ=2.65,HALF=.98,STEP=25,DURATION=150000,RESPAWN=3000,TTL=450,RADIUS=.34,GRAVITY=19,JUMP=9.4,WALK=4.6,RUN=6.2,AIR_WALK=5.8,AIR_RUN=6.8,EDGE_LAND=.31,EDGE_SUPPORT=.105,GRACE=125,BUFFER=200;
const TILES=Object.freeze(Array.from({length:ROWS*COLS},(_,i)=>Object.freeze({row:Math.floor(i/COLS),col:i%COLS,x:(i%COLS-1)*DX,z:-(Math.floor(i/COLS)+1)*DZ})));
const END=-ROWS*DZ-1.65;
const compareGlass=(a,b)=>(a.finishMs===null)-(b.finishMs===null)||(a.finishMs!==null&&b.finishMs!==null?a.finishMs-b.finishMs:b.bestRow-a.bestRow||a.bestMs-b.bestMs)||a.slot-b.slot;
function createGlassGame({slots,now=Date.now,random=randomInt,id=randomUUID()}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const started=now(),deadline=started+DURATION,route=Array.from({length:ROWS},()=>random(COLS)),tiles=TILES.map(t=>({...t,state:'unknown'})),players=new Map();let sim=started,phase='race',revision=0,ranking=null;
 const spawnPoints=Array.from({length:8},(_,i)=>({x:(i%4-1.5)*1.15,z:1.15+Math.floor(i/4)*1.1}));
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Solid horizontal footprints also prevent landing inside another player.
 function occupied(p,x,z,reserve=false){return [...players.values()].some(q=>q!==p&&q.status==='racing'&&Math.hypot((reserve&&q.aim?q.aim.x:q.x)-x,(reserve&&q.aim?q.aim.z:q.z)-z)<2*RADIUS-1e-6);}
 function spawn(p,t){const pos=[spawnPoints[p.index],...spawnPoints].find(v=>!occupied(p,v.x,v.z));if(!pos){p.respawnAt=t+STEP;return false;}Object.assign(p,{...pos,y:0,vy:0,speed:0,row:-1,grounded:true,status:'racing',respawnAt:null,input:{x:0,z:0,run:false,until:t},jumpQueued:false,edgeUntil:0,bufferUntil:0,aim:null,lane:null});return true}
 for(const [index,slot] of [...slots].sort((a,b)=>a-b).entries()){const p={slot,index,status:'falling',bestRow:-1,bestMs:0,finishMs:null,falls:0,seq:-1,heading:Math.PI};players.set(slot,p);spawn(p,started)}
 // Rounded foot contact; choose by geometric distance, never by hidden safe state.
 function distance(x,z,b){return Math.hypot(Math.max(0,Math.abs(x-b.x)-HALF),Math.max(0,Math.abs(z-b.z)-HALF))}
 function floor(x,z,margin=0){
  const platform=(minZ,maxZ)=>Math.hypot(Math.max(0,Math.abs(x)-4.15),Math.max(0,minZ-z,z-maxZ))<=margin;
  if(platform(-.95,4.1))return {row:-1};
  if(platform(END-3.6,END))return {row:ROWS};
  let best=null,d=Infinity;
  for(const b of tiles){const q=distance(x,z,b);if(q<=margin&&(q<d-1e-9||(Math.abs(q-d)<=1e-9&&best&&Math.hypot(x-b.x,z-b.z)<Math.hypot(x-best.x,z-best.z)))){best=b;d=q}}
  return best;
 }
 function fall(p,t){if(p.status!=='racing')return;p.status='falling';p.speed=0;p.falls++;p.grounded=false;p.vy=Math.min(-1,p.vy);p.respawnAt=t+RESPAWN;p.aim=null;p.edgeUntil=0;p.jumpQueued=false;p.input={x:0,z:0,run:false,until:t};}
 // Reserve separate footholds for simultaneous taps. Use only public
 // geometry and movement intents. The secret route is read only at contact.
 function foothold(p,x,z){
  let best=null,score=Infinity;
  for(const dx of [0,-.71,.71])for(const dz of [0,-.71,.71]){
   const d=Math.hypot(x+dx-p.x,z+dz-p.z);
   const rank=d+.8*Math.hypot(dx,dz);
   if(rank<score&&!occupied(p,x+dx,z+dz,true)){
    best={x:x+dx,z:z+dz};score=rank;
   }
  }
  return best;
 }
 function land(p,f,t){
  if(p.aim){
   const {cx,cz}=p.aim;
   const spot=occupied(p,p.aim.x,p.aim.z,true)?foothold(p,cx,cz):p.aim;
   if(!spot||Math.hypot(spot.x-p.x,spot.z-p.z)>1.28){fall(p,t);return}
   p.x=spot.x;p.z=spot.z;f=floor(p.x,p.z);
  }
  if(!f||f.row>p.row+1||f.state==='broken'){fall(p,t);return}
  if(f.row>=0&&f.row<ROWS){if(route[f.row]!==f.col){f.state='broken';fall(p,t);return}f.state='safe';
   // Contact at the visible metal/glass edge is supported; settle the foot on the actual surface.
   const x=clamp(p.x,f.x-HALF+.015,f.x+HALF-.015),z=clamp(p.z,f.z-HALF+.015,f.z+HALF-.015);
   if(occupied(p,x,z,!!p.aim)){fall(p,t);return}p.x=x;p.z=z;
  }else{const x=clamp(p.x,-4.135,4.135),z=f.row===-1?clamp(p.z,-.935,4.085):clamp(p.z,END-3.585,END-.015);if(occupied(p,x,z,!!p.aim)){fall(p,t);return}p.x=x;p.z=z;}
  p.aim=null;p.edgeUntil=0;p.y=0;p.vy=0;p.grounded=true;p.row=f.row;
  if(f.row>p.bestRow){p.bestRow=f.row;p.bestMs=t-started;}
  if(f.row===ROWS){p.status='finished';p.speed=0;p.finishMs=t-started;p.input={x:0,z:0,run:false,until:t};p.jumpQueued=false;}
 }
 function step(t){const dt=STEP/1000;let changed=false;
  // Rotate simulation order each step to avoid permanent seat priority.
  const list=[...players.values()],offset=Math.floor((t-started)/STEP)%list.length;
  for(let i=0;i<list.length;i++){const p=list[(i+offset)%list.length];if(p.status==='finished')continue;
   if(p.status==='falling'){if(t>=p.respawnAt){if(spawn(p,t))changed=true;}else if(p.y>-8){p.vy-=GRAVITY*dt;p.y=Math.max(-8,p.y+p.vy*dt);changed=true;}continue;}
   const old=[p.x,p.y,p.z,p.grounded,p.status,p.heading,p.speed];const v=t<=p.input.until?p.input:{x:0,z:0,run:false};
   if(p.jumpQueued&&t>p.bufferUntil)p.jumpQueued=false;
   if(p.jumpQueued&&(p.grounded||p.edgeUntil!==0&&p.edgeUntil>=t)){
    p.jumpQueued=false;p.edgeUntil=0;p.vy=JUMP;p.grounded=false;
    // A tap selects only the adjacent row. No hidden tile data enters steering.
    if(p.lane!=null){
     const z=p.row===ROWS-1?END-.85:-(p.row+2)*DZ;
     const x=(p.lane-1)*DX;
     p.aim={cx:x,cz:z,...(foothold(p,x,z)??{x,z}),until:t+Math.floor(2*JUMP/GRAVITY*1000/STEP)*STEP};
    }
   }
   const speed=p.grounded?(v.run?RUN:WALK):(v.run?AIR_RUN:AIR_WALK);if(v.x||v.z)p.heading=Math.atan2(v.x,v.z);
   let dx=v.x*speed*dt,dz=v.z*speed*dt;
   if(p.aim){
    const x=p.aim.x-p.x,z=p.aim.z-p.z;
    const k=Math.min(1,STEP/Math.max(STEP,p.aim.until-t+STEP),AIR_RUN*dt/Math.max(.001,Math.hypot(x,z)));
    dx=x*k;dz=z*k;if(Math.hypot(dx,dz)>.001)p.heading=Math.atan2(dx,dz);
   }else if(!p.grounded&&p.vy!==0&&dz<0&&!v.run){
    // Holding forward in a normal jump used to overshoot an entire row.
    dz=Math.max(dz,Math.min(0,-(p.row+2)*DZ-p.z));
   }
   const nx=clamp(p.x+dx,-5.3,5.3),nz=clamp(p.z+dz,END-3.7,4.35);
   const above=p.aim&&p.vy!==0;
   if(above||!occupied(p,nx,p.z))p.x=nx;if(above||!occupied(p,p.x,nz))p.z=nz;p.speed=Math.hypot(p.x-old[0],p.z-old[2])/dt;
   if(p.grounded||p.edgeUntil){
    const f=floor(p.x,p.z,EDGE_SUPPORT);
    if(!f){
     if(!p.edgeUntil){p.edgeUntil=t+GRACE;p.grounded=false}
     if(t>=p.edgeUntil)fall(p,t);
    }else if(f.state==='broken'||f.row!==p.row)fall(p,t);
    else{p.grounded=true;p.edgeUntil=0}
   }
   else{const before=p.y;p.vy-=GRAVITY*dt;const ny=p.y+p.vy*dt;p.y=ny;
    if(before>=0&&p.y<=0)land(p,floor(p.x,p.z,EDGE_LAND),t);}
   if(old.some((v,i)=>v!==[p.x,p.y,p.z,p.grounded,p.status,p.heading,p.speed][i]))changed=true;
  }return changed;
 }
 function finish(){phase='results';ranking=[...players.values()].map(({slot,bestRow,bestMs,finishMs,falls})=>({slot,bestRow,bestMs,finishMs,falls})).sort(compareGlass).map((p,i)=>({...p,rank:i+1}));revision++;}
 function tick(){if(phase!=='race')return false;const t=Math.min(now(),deadline);let changed=false;while(sim+STEP<=t){sim+=STEP;if(step(sim))changed=true;if([...players.values()].every(p=>p.status==='finished')){finish();return true;}}
  if(t>=deadline){finish();return true;}if(changed)revision++;return changed;}
 function input(slot,r){const p=players.get(slot);if(phase!=='race'||now()>=deadline||!p||p.status!=='racing'||!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==(Object.hasOwn(r,"lane")?7:6)||Object.hasOwn(r,"lane")&&(!r.jump||!Number.isInteger(r.lane)||r.lane<0||r.lane>=COLS)||r.id!==id||!Number.isSafeInteger(r.seq)||r.seq<=p.seq||!Number.isFinite(r.x)||!Number.isFinite(r.z)||Math.abs(r.x)>1||Math.abs(r.z)>1||typeof r.run!=='boolean'||typeof r.jump!=='boolean')return {ok:false,error:'INVALID_INPUT'};
  // Apply input only after advancing all previous authoritative motion.
  tick();if(phase!=='race'||p.status!=='racing')return {ok:false,error:'PHASE_LOCKED'};
  const len=Math.max(1,Math.hypot(r.x,r.z));p.seq=r.seq;p.input={x:r.x/len,z:r.z/len,run:r.run,until:now()+TTL};if(r.jump){p.jumpQueued=true;p.bufferUntil=now()+BUFFER;p.lane=r.lane??null;}return {ok:true};
 }
 function snapshot(){return {id,kind:'glass',rows:ROWS,cols:COLS,phase,revision,serverTime:now(),endsAt:deadline,tiles:tiles.map(t=>({...t})),players:[...players.values()].map(({slot,x,y,z,heading,status,grounded,row,bestRow,falls,respawnAt,finishMs,seq,speed,vy})=>({slot,x,y,z,heading,status,grounded,row,bestRow,falls,respawnAt,finishMs,inputSeq:seq,speed:Math.round(speed*100)/100,jumpProgress:status==='racing'&&!grounded?clamp((JUMP-vy)/(2*JUMP),0,1):0})),...(ranking?{ranking:ranking.map(r=>({...r}))}:{})};}
 // Disconnect cancels intent, not existing physical momentum or game time.
 function clearInput(slot){const p=players.get(slot);if(!p)return;tick();p.input={x:0,z:0,run:false,until:now()};p.jumpQueued=false;p.aim=null;}
 return {tick,input,clearInput,snapshot,result:()=>ranking?.map(p=>({...p}))??null};
}
module.exports={createGlassGame,compareGlass,TILES,ROWS,COLS,DX,DZ,HALF,END,DURATION,RESPAWN,STEP,RADIUS,EDGE_LAND,EDGE_SUPPORT};
