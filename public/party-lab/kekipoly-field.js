// Shared by Node and local practice. Only the server's instance can settle a match.
'use strict';
(()=>{
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const empty={x:0,z:0,keys:0},points=[10,20,35,50,80,0,0,0];
const piers=[-9,-3,3,9],spawns=[[0,-11],[11,0],[0,11],[-11,0],[11,11],[-11,-11],[11,-11],[-11,11]];
const towers=[-8,-3,3,8].flatMap(x=>[-8,-3,3,8].map(z=>({x,z})));
const cars=[[-6,0],[6,0],[0,-6],[0,6],[-11,5],[11,-5]];
// A manual guard and blue crystals share a lockout. Spawn grace is separate.
const GUARD_CD=16000,CRYSTAL_CD=9000;
const cooldown=[1290,4600,6900,5500,3900],wind=[410,775,630,990,1050],radius=[2.62,5.15,7.25,3.8,3.05];
function create(kind,{slots,now=Date.now,id=crypto.randomUUID(),random=Math.random}){
 if(!Array.isArray(slots)||slots.length<2||slots.length>8||new Set(slots).size!==slots.length||slots.some(s=>!Number.isInteger(s)||s<0||s>7))throw Error('Invalid seats');
 const lake=kind==='fishing',n=slots.length,start=Math.floor(random()*n),startsAt=now()+3000;
 const leg=Math.ceil(110/n)*1000,endsAt=startsAt+(lake?55000:leg*n);
 let pulse=0,t=startsAt,phase='countdown',revision=0,ranking=null,stage=-1,boss=null,serial=0,events=[],attack=null;
 const players=slots.map((slot,i)=>({slot,x:(i-(n-1)/2)*2.8,z:5,y:0,heading:Math.PI,score:0,count:0,
  online:true,inputSeq:0,cmd:empty,until:0,edge:0,last:0,cd:[0,0,0,0,0],stun:0,guard:0,slow:0,out:0,
  mode:'walk',fish:-1,vx:0,vz:0,speed:0}));
 const by=s=>players.find(p=>p.slot===s),event=(type,p,value)=>{events.push({type,slot:p.slot,value,x:p.x,z:p.z,t,i:++serial});if(events.length>36)events.shift()};
 const fish=lake?Array.from({length:24},(_,i)=>({
  type:i===23?4:i===22||i===21?3:i===20||i===19?6:i===18?5:i===17?7:[0,1,0,2,1][i%5],
  x:i>=21?0:(i%6-2.5)*3.6+random()-.5,z:i>=21?-4:-1-((i+Math.floor(i/6))%3)*2.8-random(),
  owner:null,at:startsAt+(i>=22?45000:i>=19?17500:i>=15?35000:0),seed:random()*6+i, fuse:0
 })):[];
 let hp=[],vehicles=[],drops=[];
 function reset(p){
  if(p.fish>=0){
   const f=fish[p.fish];f.owner=null;
   if(f.z>0&&!f.fuse){f.z=-1;f.at=Math.max(f.at,t+400)}
  }
  p.fish=-1;p.mode='walk';p.cd[0]=t+100;p.target=null;
 }
 function impulse(q,dx,dz,strength,ms){
  if(!q.online||q.out||q.guard>t)return;
  reset(q);q.stun=t+ms;q.guard=t+2500;
  const scale=strength/(Math.hypot(dx,dz)||1);
  q.vx=dx*scale;q.vz=dz*scale;
 }
 function school(){
  const elapsed=t-startsAt;
  fish.forEach((f,i)=>{
   if(f.owner!==null||f.at>t)return;
   if(f.fuse){
    if(f.fuse>t)return;
    event('blast',f);
    for(const q of players)if(dist(q,f)<3.45)impulse(q,q.x-f.x,q.z-f.z||-.2,19,350);
    for(const b of fish)if(b!==f&&b.type===6&&b.at<=t&&!b.fuse&&b.owner===null&&dist(b,f)<4)b.fuse=t+500;
    f.at=t+4500;f.fuse=0;f.z=-3;return
   }
   if(f.at===t&&[3,4].includes(f.type)){f.x=i===22?-3:i===21?3:0;event('rare',f)}
   const a=f.seed+elapsed*(f.type===4?.004:.00085);
   const speed=[.047,.102,.062,.105,.21,.022,.032,.022][f.type]*(elapsed>=35000?1.35:1);
   // Keep separate swimming lanes across the full width of the lake.
   const lane=f.type===4?0:((i*5)%11-5)*1.65;
   const depth=-1.6-((i+Math.floor(i/6))%3)*2.85;
   f.x=clamp(f.x+speed*(Math.sin(a)+(lane-f.x)*.15),-10.8,10.8);
   f.z=clamp(f.z+speed*(.62*Math.cos(a*1.7)+(depth-f.z)*.19),-9,-.42)
  })
 }
 // Earliest intersection of this tick's swept hook with a circular target.
 function castStep(p){
  const dx=Math.sin(p.heading),dz=Math.cos(p.heading),step=Math.min(1.8,16-p.travel);
  let first=Infinity,hit=null;
  function check(o,r){
   const x=o.x-p.hx,z=o.z-p.hz,along=x*dx+z*dz,disc=r*r-(x*dz-z*dx)**2;
   if(disc<0||along+Math.sqrt(disc)<0)return;
   const d=Math.max(0,along-Math.sqrt(disc));
   if(d<=step&&d<first){first=d;hit=o}
  }
  for(const q of players)if(q!==p&&q.online&&!q.out&&q.guard<=t)check(q,.68);
  for(const f of fish)if(f.owner===null&&f.at<=t&&!f.fuse)check(f,[.74,.65,.83,.78,1.16,.49,.58,.48][f.type]);
  p.travel+=step;p.hx+=dx*step;p.hz+=dz*step;
  if(hit){
   p.hx=hit.x;p.hz=hit.z;p.since=t;
   if(hit.slot!=null){
    p.target=hit.slot;p.mode='tug';
    impulse(hit,p.x-hit.x,p.z-hit.z,Math.min(16,dist(p,hit)*4.6),300);event('tug',hit)
   }else{
    hit.owner=p.slot;p.fish=fish.indexOf(hit);p.mode='reel';event('bite',{x:hit.x,z:hit.z,slot:p.slot});
    if(hit.type>0&&hit.type<5)event('flap',hit)
   }
  }else if(p.travel>=16||Math.abs(p.hx)>12||p.hz>8){
   p.mode='back';event('miss',{x:p.hx,z:p.hz})
  }
 }
 function reel(p){
  const f=fish[p.fish],age=t-p.since;
  if(p.mode==='tug'){
   const q=by(p.target);
   if(q?.online&&!q.out&&age<300){p.hx=q.x;p.hz=q.z;return}
   p.mode='back'
  }
  const dx=p.hx-p.x,dz=p.hz-p.z,d=Math.hypot(dx,dz)||.001;
  if(f?.type===4&&age<=850){
   const turn=Math.sign(Math.cos(age*.011));
   p.vx=dx/d*3+turn*3;p.vz=dz/d*1.85;
   f.x=p.hx=clamp(f.x+turn*.34,-11,11);
   if(age===350){
    event('surge',p);
    for(const q of players)if(q!==p){
     if(dist(q,p)<2.7)impulse(q,q.x-p.x,q.z-p.z||-.2,11,200);
     else if(q.mode!=='walk'&&Math.hypot(q.hx-f.x,q.hz-f.z)<3){reset(q);event('miss',q)}
    }
   }
   return
  }
  if(f?.type===2&&age<400){p.vx=dx/d*1.3;p.vz=dz/d*1.3}
  const speed=f?[1.55,1.18,.93,1.12,.94,1.25,1.35,1.25][f.type]:2.65;
  if(d>speed+.4){
   p.hx-=dx*speed/d;p.hz-=dz*speed/d;
   if(f){f.x=p.hx;f.z=p.hz}
   return
  }
  if(f){
   if(f.type===6){f.fuse=t+700;event('alarm',f)}
   else{
    const value=points[f.type];p.score+=value;if(value)p.count++;
    event(value?'bank':'junk',p,value);
    f.at=f.type===4?Infinity:t+(f.type===3?12500:2500);
    f.x=random()*20-10;f.z=-1-random()*7
   }
  }
  reset(p)
 }
 function lakeStep(){
  school();
  // Rotate equal-time priority so the first seat doesn't always win a contested fish.
  for(let i=0;i<n;i++){
   const p=players[(start+i+(t-startsAt)/50)%n];
   if(!p.online)continue;
   if(p.out){
    if(p.out>t)continue;
    const safe=piers.map(x=>({x,z:5.8})).sort((a,b)=>danger(a)-danger(b))[0];
    Object.assign(p,safe,{out:0,guard:t+2400,stun:0});event('return',p)
   }
   const c=p.until>=t&&p.stun<=t?p.cmd:empty;
   p.speed=Math.hypot(c.x,c.z)*5.5;
   const deck=(x,z)=>z>=3.85||piers.some(a=>Math.abs(x-a)<1.32);
   const x=clamp(p.x+c.x*.275,-11.5,11.5);
   if(deck(x,p.z))p.x=x;
   const z=clamp(p.z+c.z*.275,1.6,7.1);
   if(deck(p.x,z))p.z=z;
   p.x+=p.vx*.05;p.z+=p.vz*.05;p.vx*=.78;p.vz*=.78;
   if(Math.abs(p.x)>12||p.z<1.33||p.z>7.48||p.z<3.72&&!piers.some(a=>Math.abs(p.x-a)<1.5)){
    reset(p);clearInput(p.slot);p.out=t+850;p.vx=p.vz=p.speed=0;event('splash',p);continue
   }
   if(p.mode==='walk'&&p.stun<=t){
    p.heading=p.castAim??c.aim??p.heading;
    if(p.edge&1&&p.cd[0]<=t&&p.until>=t){
     Object.assign(p,{mode:'cast',hx:p.x,hz:p.z,since:t,travel:0});event('cast',p)
    }
   }
   p.edge=0;p.castAim=null;
   if(p.mode==='cast')castStep(p);
   else if(p.mode!=='walk')reel(p)
  }
 }
 function danger(a){
  return [...players.filter(q=>q.online&&!q.out),...fish.filter(f=>f.fuse)].reduce((sum,b)=>sum+1/(.1+dist(a,b)),0)
 }
 function spawn(p,index){
  const [x,z]=spawns[index];Object.assign(p,{x,z,y:0,vx:0,vz:0,out:0,guard:t+1600,parryUntil:0,slow:0,stun:0,jump:0,boost:0});
 }
 function rotate(index){
  const former=boss;stage=index;attack=null;boss=players[(start+index)%n];
  players.forEach((p,i)=>{
   const guardReady=p===former||p===boss?0:p.cd[2];
   spawn(p,i);p.cd.fill(0);p.cd[2]=guardReady;p.cmd=empty;p.edge=0;p.last=0;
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
   if(q===boss||!q.online||q.out||dist(q,a)>a.r)continue;
   if(q.guard>t){
    if(q.parryUntil>=t){q.score+=3;q.parryUntil=0;boss.stun=Math.max(boss.stun,t+440)}
    event('block',q);continue
   }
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
  if(k&4&&p.cd[2]<=t&&p.guard<=t){
   p.cd[2]=t+GUARD_CD;p.guard=t+850;p.parryUntil=t+350;
   if(dist(boss,p)<3.2&&boss.guard<=t&&!attack){boss.stun=t+600;boss.guard=t+5500;p.score+=4;event('shock',p)}
  }
  for(const o of drops)if(o.at<=t&&p.speed>0&&dist(p,o)<.97){
   if(o.type===1&&(p.guard>t||p.cd[2]>t))continue;
   o.at=t+(o.type===1?14000:5900);
   if(o.type===1){p.guard=t+1200;p.cd[2]=t+CRYSTAL_CD;}
   else if(o.type===2)p.boost=t+2400;
   else{p.score+=5;p.crystals=(p.crystals||0)+1}
   event('gem',o)
  }
  if((t-startsAt)%5000===0&&p.until>=t)p.score++;
 }
 function step(){
  if(lake)return lakeStep();
  if(stage!==Math.floor((t-startsAt)/leg))rotate(Math.floor((t-startsAt)/leg));
  // Resolve every defensive input before an impact on the same simulation step.
  for(let i=0;i<n;i++){
   const p=players[(start+stage+1+i)%n];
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
   if(locked||big&&attack)p.speed=0;
   else{
    p.speed=(big?5.55+n*.082:p.boost>t?9:5.8)*(p.slow>t?.52:1);
    if(c.x||c.z)p.heading=Math.atan2(c.x,c.z);else p.speed=0;
   }
   for(const axis of ['x','z']){
    const lo=-11.75,hi=11.75;
    const v='v'+axis,value=clamp(p[axis]+.05*(c[axis]*p.speed+p[v]),lo,hi);
    const x=axis==='x'?value:p.x,z=axis==='z'?value:p.z;
    if(free(x,z,big?.59:.36))p[axis]=value;
    p[v]*=.78
   }
   if(locked)continue;
   if(big)monster(p,c,k);else runner(p,k)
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
  const invalid={ok:false,error:'INVALID_INPUT'};
  if(!p?.online||!r||typeof r!=='object'||Array.isArray(r)||r.id!==id)return invalid;
  const aimed=lake&&Object.hasOwn(r,'aim');
  if(Object.keys(r).length!==(aimed?6:5)||aimed&&(!Number.isFinite(r.aim)||Math.abs(r.aim)>Math.PI))return invalid;
  if(!Number.isSafeInteger(r.seq)||r.seq<=p.inputSeq||r.seq-p.inputSeq>10000)return invalid;
  if(![r.x,r.z].every(v=>Number.isFinite(v)&&Math.abs(v)<=1)||!Number.isInteger(r.keys)||r.keys<0||r.keys>(lake?1:31))return invalid;
  if(phase!=='play'||now()>=endsAt)return {ok:false,error:'PHASE_LOCKED'};
  const d=Math.max(1,Math.hypot(r.x,r.z));p.inputSeq=r.seq;p.cmd={x:r.x/d,z:r.z/d,keys:r.keys,aim:r.aim};
  if(lake&&r.keys&&!p.edge)p.castAim=r.aim??p.heading;
  p.edge|=lake?r.keys:r.keys&~(p.until>=now()?p.last:0);p.last=r.keys;p.until=now()+360;return {ok:true}
 }
 function clearInput(slot){const p=by(slot);if(p){p.until=p.edge=p.last=0;p.cmd=empty;p.castAim=null}}
 function setOnline(slot,value){const p=by(slot);if(p){p.online=value;if(!value){clearInput(slot);if(lake)reset(p)}}}
 const result=()=>ranking?.map(r=>({...r}))??null;
 function snapshot(){
  const time=now();
  return {id,kind,phase,startsAt,endsAt,serverTime:time,revision,boss:boss?.slot,stage,swapAt:startsAt+(stage+1)*leg,
   players:players.map(({cmd,castAim,edge,last,until,vx,vz,...p})=>({...p,cd:p.cd.slice()})),
   fish:fish.map(({type,x,z,at,owner,fuse})=>at>time?null:{type,x:+x.toFixed(2),z:+z.toFixed(2),owner,fuse}),
   hp:hp.slice(),vehicles:vehicles.slice(),drops:drops.map(o=>o.at>time?null:{x:o.x,z:o.z,type:o.type}),
   attack:attack&&{...attack},events:events.filter(e=>e.t>time-850).map(e=>({...e})),ranking:result()}
 }
 return {input,tick,clearInput,setOnline,snapshot,result}
}
const api={create,piers,towers,cars,points};
if(typeof module==='object'&&module.exports)module.exports=api;
else globalThis.kekipolyField=api;
})();
