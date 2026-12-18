// Shared by Node and local practice. Only the server's instance can settle a match.
'use strict';
(()=>{
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const empty={x:0,z:0,keys:0},points=[10,20,35,55,80,0];
const piers=[-9,-3,3,9],spawns=[[0,-11],[11,0],[0,11],[-11,0],[11,11],[-11,-11],[11,-11],[-11,11]];
const towers=[-8,-3,3,8].flatMap(x=>[-8,-3,3,8].map(z=>({x,z})));
const cars=[[-6,0],[6,0],[0,-6],[0,6],[-11,5],[11,-5]];
const cooldown=[1500,5100,7300,6200,4200],wind=[330,760,520,950,1050],radius=[2.35,4.9,7,3.5,2.8];
function create(kind,{slots,now=Date.now,id=crypto.randomUUID(),random=Math.random}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const lake=kind==='fishing',n=slots.length,start=Math.floor(random()*n),startsAt=now()+3000;
 const leg=Math.ceil(110/n)*1000,endsAt=startsAt+(lake?105000:leg*n);
 let pulse=0,t=startsAt,phase='countdown',revision=0,ranking=null,stage=-1,boss=null,serial=0,events=[],attack=null;
 const players=slots.map((slot,i)=>({slot,x:(i-(n-1)/2)*2.8,z:5,y:0,heading:Math.PI,score:0,count:0,
  online:true,inputSeq:0,cmd:empty,until:0,edge:0,last:0,cd:[0,0,0,0,0],stun:0,guard:0,slow:0,out:0,
  mode:'walk',bait:0,charge:0,aim:0,fish:-1,vx:0,vz:0,speed:0}));
 const by=s=>players.find(p=>p.slot===s),event=(type,p)=>{events.push({type,x:p.x,z:p.z,t,i:++serial});if(events.length>12)events.shift()};
 const fish=lake?Array.from({length:24},(_,i)=>({type:[0,1,2,0,1,5,2,3][i%8],x:random()*20-10,z:-random()*8,owner:null,at:i===23?startsAt+60000:0,seed:random()*6})):[];
 if(lake)fish[23].type=4;
 let hp=[],vehicles=[],drops=[];
 function reset(p){
  if(p.fish>=0)fish[p.fish].owner=null;
  p.fish=-1;p.mode='walk';p.charge=p.aim=p.tension=p.progress=p.pull=0;
 }
 function angler(p,c,k){
  if(k&4&&p.cd[2]<=t){
   p.cd[2]=t+5500;event('push',p);
   for(const q of players)if(q!==p&&dist(q,p)<2.55&&q.guard<=t){
    q.guard=t+3600;q.stun=t+480;q.vx=Math.sign(q.x-p.x||1)*10;q.vz=6;
    if(q.mode==='fight')q.tension+=.19;

   }
  }
  if(k&2&&p.cd[1]<=t){
   p.cd[1]=t+400;
   if(p.mode==='walk')p.bait=1-p.bait;
   else if(p.mode!=='carry')reset(p);
  }
  if(p.mode==='carry'){
   if(p.z>6&&piers.some(x=>Math.abs(p.x-x)<1.1)){
    p.score+=points[p.catch];p.count++;event('bank',p);reset(p);
   }
  }else if(p.mode==='walk'&&p.z<=5.4&&(c.keys&1||k&1)){
   p.mode='aim';p.charge=.2;p.aim=0;
  }else if(p.mode==='aim'){
   p.aim=clamp(p.aim+c.x*.055,-.95,.95);p.charge=clamp(p.charge+.022-c.z*.015,.2,1);
   p.hx=clamp(p.x+p.aim*7,-11,11);p.hz=1-p.charge*11;
   if(!(c.keys&1)){p.mode='wait';p.since=t;event('cast',{x:p.hx,z:p.hz})}
  }else if(p.mode==='wait'&&t-p.since>6500)reset(p);
  else if(p.mode==='fight'){
   const f=fish[p.fish],level=f.type===5?0:f.type;
   p.pull=Math.sin((t-p.since)*(.003+level*.00065)+f.seed)>0?1:-1;
   const match=p.pull*c.x;
   p.tension+=.05*((c.keys&1?.40:-.39)+level*.025-match*.14);
   if(p.tension<=0||p.tension>=1){event('snap',p);f.at=t+1100;reset(p);return}
   if(c.keys&1)p.progress+=.05*(1+match*.55)/(1.4+level*.65);
   f.x=p.hx=clamp(p.hx+.055*p.pull,-11,11);f.z=p.hz+=.02;
   if(p.progress>=1){p.catch=f.type;f.at=f.type===4?Infinity:t+3800;event('land',p);reset(p);p.mode='carry'}
  }
 }
 function school(){
  const elapsed=t-startsAt;
  if(elapsed===30000||elapsed===60000)event('rare',{x:0,z:-5});
  fish.forEach((f,i)=>{
   if(f.owner!==null||f.at>t)return;
   let target=null,best=0;
   for(const p of players)if(p.mode==='wait'&&t-p.since>300){
    const weight=(p.bait===+(f.type>=2)?4.3:2.2)-Math.hypot(f.x-p.hx,f.z-p.hz);
    if(weight>best){best=weight;target=p}
   }
   const a=f.seed+elapsed*(.00035+.00009*f.type);
   const x=target?target.hx:Math.sin(a)*9+Math.sin(a*4);
   const z=target?target.hz:-1.6-(i%3)*3+Math.cos(a*2)*1.5;
   const d=Math.hypot(x-f.x,z-f.z),v=Math.min(1,(target?.155:.04+f.type*.009)/Math.max(.001,d));
   f.x+=(x-f.x)*v;f.z+=(z-f.z)*v;
   if(target&&d<.35){
    f.owner=target.slot;Object.assign(target,{mode:'fight',fish:i,tension:.48,progress:0,since:t,pull:1});event('bite',f);
   }
   if(elapsed===30000&&i%6===0)f.type=3;
  })
 }
 function spawn(p,index){
  const [x,z]=spawns[index];Object.assign(p,{x,z,y:0,vx:0,vz:0,out:0,guard:t+1600,slow:0,stun:0,jump:0,boost:0});
 }
 function rotate(index){
  stage=index;attack=null;boss=players[(start+index)%n];
  players.forEach((p,i)=>{
   spawn(p,i);p.cd.fill(0);p.cmd=empty;p.edge=0;p.last=0;
   if(p===boss){p.x=p.z=0;p.guard=0}
  });
  hp=towers.map(()=>2);vehicles=cars.map(()=>true);
  drops=Array.from({length:24},(_,i)=>({x:[-10.2,-5.5,0,5.5,10.2][i%5],z:[-10.2,-5.5,0,5.5,10.2][Math.floor(i/5)],type:i%7===2?1:i%7===5?2:0,at:t+800})).filter(o=>o.x||o.z);
  event('rotate',boss)
 }
 function free(x,z,r=.36){
  return !towers.some((b,i)=>hp[i]&&Math.abs(x-b.x)<1.52+r&&Math.abs(z-b.z)<1.52+r)
 }
 function strike(a){
  event(['hit','wave','roar','crash','blast'][a.k],a);
  if(a.k!==2)towers.forEach((b,i)=>{if(hp[i]&&dist(b,a)<a.r+1.45){hp[i]=Math.max(0,hp[i]-(a.k>=3?2:1));event('dust',b)}});
  if(a.k===3){boss.x=a.x;boss.z=a.z;boss.y=0}
  for(const q of players){
   if(q===boss||!q.online||q.out||q.guard>t||dist(q,a)>a.r)continue;
   if(q.y>.62&&a.k!==2){q.score+=2;continue}
   if(a.k===2){q.slow=t+1650;continue}
   if(boss.online){boss.score+=Math.round(16/Math.sqrt(n-1));boss.count++}
   q.score=Math.max(0,q.score-4);q.out=t+1600;q.stun=t+600;
   q.vx=Math.sign(q.x-a.x)*11;q.vz=Math.sign(q.z-a.z)*11;event('caught',q)
  }
 }
 function monster(p,c,k){
  if(attack){
   if(attack.k===3)p.y=4*Math.sin(Math.PI*clamp((t-attack.begin)/wind[3],0,1));
   if(t>=attack.end){strike(attack);attack=null}
   return
  }
  for(let i=0;i<5;i++)if((k&(1<<i))&&p.cd[i]<=t){
   let vehicle=-1;
   if(i===4){vehicle=cars.findIndex(([x,z],j)=>vehicles[j]&&Math.hypot(x-p.x,z-p.z)<3.3);if(vehicle<0)continue;vehicles[vehicle]=false}
   const d=[1.85,0,0,7,9][i],x=clamp(p.x+d*Math.sin(p.heading),-11.6,11.6),z=clamp(p.z+d*Math.cos(p.heading),-11.6,11.6);
   attack={k:i,x,z,begin:t,end:t+wind[i],r:radius[i],vehicle};
   p.cd[i]=t+cooldown[i];event('wind',p);break
  }
 }
 function runner(p,k){
  if(k&1&&t>=p.cd[0]){p.jump=t;p.cd[0]=t+1500}
  p.y=p.jump?1.7*Math.max(0,1-((t-p.jump-400)/400)**2):0;
  if(k&2&&p.cd[1]<=t){p.cd[1]=t+4900;p.boost=t+1150}
  if(k&4&&p.cd[2]<=t){
   p.cd[2]=t+9500;p.guard=t+950;
   if(dist(boss,p)<3.2&&boss.guard<=t&&!attack){boss.stun=t+900;boss.guard=t+4300;p.score+=4;event('shock',p)}
  }
  for(const o of drops)if(o.at<=t&&p.speed>0&&dist(p,o)<.97){
   o.at=t+5900;
   if(o.type===1)p.guard=t+2800;
   else if(o.type===2)p.boost=t+2400;
   else{p.score+=5;p.crystals=(p.crystals||0)+1}
   event('gem',o)
  }
  if((t-startsAt)%5000===0&&p.until>=t)p.score++;
 }
 function step(){
  if(lake)school();else if(stage!==Math.floor((t-startsAt)/leg))rotate(Math.floor((t-startsAt)/leg));
  for(const p of players){
   const big=p===boss;
   if(!p.online&&!big){p.speed=0;continue}
   if(p.out&&p.out<=t){
    const safest=spawns.map(([x,z],i)=>({i,d:Math.hypot(x-boss.x,z-boss.z)})).sort((a,b)=>b.d-a.d)[0];
    spawn(p,safest.i);event('return',p)
   }
   let c=p.until>=t?p.cmd:empty,k=p.edge;p.edge=0;
   if(big&&!p.online){
    const q=players.filter(o=>o.online&&!o.out).sort((a,b)=>dist(a,p)-dist(b,p))[0];
    if(q){const d=dist(q,p)||1;c={x:(q.x-p.x)/d,z:(q.z-p.z)/d,keys:0};k=d<3?1:d<5?2:8}
   }
   const locked=p.out||p.stun>t;
   if(locked||big&&attack||lake&&p.mode!=='walk'&&p.mode!=='carry')p.speed=0;
   else{
    p.speed=(big?5.1+n*.09:p.boost>t?9:lake?5.1:5.8)*(p.slow>t?.52:1);
    if(c.x||c.z)p.heading=Math.atan2(c.x,c.z);else p.speed=0;
   }
   for(const axis of ['x','z']){
    const lo=lake?(axis==='z'?2:-11.5):-11.75,hi=lake?(axis==='z'?7:11.5):11.75;
    const v='v'+axis,value=clamp(p[axis]+.05*(c[axis]*p.speed+p[v]),lo,hi);
    const x=axis==='x'?value:p.x,z=axis==='z'?value:p.z;
    if(lake?z>=4||piers.some(a=>Math.abs(x-a)<1.25):free(x,z,big?.84:.36))p[axis]=value;
    p[v]*=.78
   }
   if(locked)continue;
   if(lake)angler(p,c,k);else if(big)monster(p,c,k);else runner(p,k)
  }
 }
 function tick(){
  if(ranking)return false;
  const end=Math.min(now(),endsAt);
  if(t>end){if(phase==='countdown'&&end-pulse>=150){pulse=end;revision++;return true}return false}
  while(t<=end&&t<endsAt){phase='play';step();t+=50}
  if(end===endsAt){
   phase='results';
   ranking=[...players].sort((a,b)=>b.score-a.score||b.count-a.count||((slots.indexOf(a.slot)-start+n)%n)-((slots.indexOf(b.slot)-start+n)%n)).map(({slot,score,count,crystals=0},i)=>({slot,score,count,crystals,rank:i+1}));
  }
  revision++;return true
 }
 function input(slot,r){
  const p=by(slot);
  if(!p?.online||!r||typeof r!=='object'||Array.isArray(r)||r.id!==id||Object.keys(r).length!==5||!Number.isSafeInteger(r.seq)||r.seq<=p.inputSeq||r.seq-p.inputSeq>10000||![r.x,r.z].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)||!Number.isInteger(r.keys)||r.keys<0||r.keys>31)return {ok:false,error:'INVALID_INPUT'};
  if(phase!=='play'||now()>=endsAt)return {ok:false,error:'PHASE_LOCKED'};
  const d=Math.max(1,Math.hypot(r.x,r.z));p.inputSeq=r.seq;p.cmd={x:r.x/d,z:r.z/d,keys:r.keys};
  p.edge|=r.keys&~(p.until>=now()?p.last:0);p.last=r.keys;p.until=now()+360;return {ok:true}
 }
 function clearInput(slot){const p=by(slot);if(p){p.until=p.edge=p.last=0;p.cmd=empty}}
 function setOnline(slot,value){const p=by(slot);if(p){p.online=value;if(!value){clearInput(slot);if(lake&&p.mode!=='carry')reset(p)}}}
 const result=()=>ranking?.map(r=>({...r}))??null;
 function snapshot(){
  const time=now();
  return {id,kind,phase,startsAt,endsAt,serverTime:time,revision,boss:boss?.slot,stage,swapAt:startsAt+(stage+1)*leg,
   players:players.map(({cmd,edge,last,until,vx,vz,...p})=>({...p,cd:p.cd.slice()})),
   fish:fish.map(({type,x,z,at,owner})=>at>time?null:{type,x:+x.toFixed(2),z:+z.toFixed(2),owner}),
   hp:hp.slice(),vehicles:vehicles.slice(),drops:drops.map(o=>o.at>time?null:{x:o.x,z:o.z,type:o.type}),
   attack:attack&&{...attack},events:events.filter(e=>e.t>time-850).map(e=>({...e})),ranking:result()}
 }
 return {input,tick,clearInput,setOnline,snapshot,result}
}
const api={create,piers,towers,cars,points};
if(typeof module==='object'&&module.exports)module.exports=api;
else globalThis.kekipolyField=api;
})();
