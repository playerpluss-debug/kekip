import {nodes as baseNodes,routeAtDistance,routeLength} from './arena-world-layout.mjs?v=7';

const wrap=n=>(n-1)%44+1;
const junctions=Object.freeze([1,8,15,22,29,36,42].map(fork=>Object.freeze(fork===42?
 {fork,main:[43],side:[44],join:1,span:3,offset:-5.2}:
 [8,15,22,29].includes(fork)?
 {fork,main:[fork+1,fork+2,fork+3],side:[fork+4,fork+5,fork+6],join:fork+7,span:7,offset:fork===22?-5.4:5.6}:
 {fork,main:[fork+1,fork+2],side:[fork+3,fork+4],join:fork+5,span:5,offset:fork===22?-5.2:5.2})));
const primary=new Map(Array.from({length:44},(_,i)=>[i+1,wrap(i+2)])),alternates=new Map();
for(const j of junctions){
 const a=[j.fork,...j.main,j.join],b=[j.fork,...j.side,j.join];
 for(let i=0;i<a.length-1;i++)primary.set(a[i],a[i+1]);
 alternates.set(j.fork,b[1]);
 for(let i=1;i<b.length-1;i++)primary.set(b[i],b[i+1]);
}
// One die step per crossing. Every departure is a distinct binary junction.
const skyways=new Map([
 [6,{to:1,name:'Liman dönüşü',damage:9}],
 [13,{to:39,name:'Ay geçidi',damage:18}],
 [18,{to:10,name:'Kırağı kemeri',damage:10}],
 [25,{to:16,name:'Kraliyet hattı',damage:14}],
 [34,{to:24,name:'Kor asansörü',damage:16}],
 [41,{to:33,name:'Tapınak bağı',damage:11}],
 [5,{to:20,name:'Kutup rüzgârı',damage:15}],
 [11,{to:4,name:'Gelgit iskelesi',damage:8}],
 [19,{to:32,name:'Lav köprüsü',damage:13}],
 [28,{to:14,name:'Sarmaşık hattı',damage:14}],
 [40,{to:30,name:'Kül kemeri',damage:10}]
]);
for(const [from,{to}] of skyways)alternates.set(from,to);
function routePath(start,steps,side=false){
 const path=[];let n=start,choice=side;
 for(let i=0;i<steps;i++){if(choice&&alternates.has(n)){n=alternates.get(n);choice=false}else n=primary.get(n);path.push(n)}
 return path;
}
function distances(start,links=[]){
 const result=new Map([[start,0]]),queue=[start];
 for(let i=0;i<queue.length;i++){const n=queue[i];for(const next of [primary.get(n),alternates.get(n),...links.filter(l=>l.from===n).map(l=>l.to)])if(next&&!result.has(next)){result.set(next,result.get(n)+1);queue.push(next)}}
 return result;
}
function shortCrownOptions(eligible,seats,walks,buyers){
 const near=(m,n)=>m.get(n)>=4&&m.get(n)<=10;
 const reachable=eligible.filter(n=>walks.some(m=>near(m,n)));
 const funded=reachable.filter(n=>walks.some((m,i)=>buyers.includes(seats[i].slot)&&near(m,n)));
 return funded.length?funded:reachable;
}
function chooseCrown(seats,crowns,old,random,links=[],buyers=[],short=false,scores=[]){
 const occupied=new Set(seats.map(p=>p.node));
 const valid=Array.from({length:44},(_,i)=>i+1).filter(n=>n!==old&&!crowns.includes(n)&&!occupied.has(n));
 if(!valid.length)throw Error('No vacant crown location');
 const maps=seats.map(p=>distances(p.node,links));
 const distance=n=>Math.min(...maps.map(m=>m.get(n)??Infinity));
 let remote=valid.filter(n=>distance(n)>=7);
 if(!remote.length){const sorted=[...valid].sort((a,b)=>distance(b)-distance(a)),threshold=distance(sorted[Math.floor((sorted.length-1)*.25)]);remote=valid.filter(n=>distance(n)>=threshold)}
 const zone=n=>Math.floor((n-1)*6/44);
 const safe=valid.filter(n=>maps.every(m=>m.has(n))&&maps.every((m,i)=>!buyers.includes(seats[i].slot)||m.get(n)>2));
 const eligible=safe.length?safe:valid.filter(n=>maps.every(m=>m.has(n)));
 if(!eligible.length)throw Error('No reachable crown location');
 const far=remote.filter(n=>eligible.includes(n));
 const candidates=far.length&&random(0,100)<85?far:eligible;
 // A five-round opening should be reachable in roughly two ordinary rolls.
 const walks=short?seats.map(p=>distances(p.node)):[];
 const shortList=short?shortCrownOptions(eligible,seats,walks,buyers):null;
 let options=shortList?.length?shortList:candidates;
 // Within the same safety and distance constraints, favor a contested crown
 // that a trailing player can also reach. Never exclude a region outright.
 if(scores.length===seats.length&&Math.min(...scores)<Math.max(...scores)){
  const walksOnly=seats.map(p=>distances(p.node));
  const contested=options.filter(n=>{
   const steps=walksOnly.map(m=>m.get(n));
   return steps.some((d,i)=>scores[i]===Math.min(...scores)&&d<=Math.min(...steps)+2);
  });
  if(contested.length&&random(0,100)<65)options=contested;
 }
 // In Final Chaos, spread concurrent crowns across regions whenever the
 // already-selected safe/reachable pool permits it. Never relax affordability
 // or occupied-stop constraints just to obtain regional variety.
 const activeRegions=new Set(crowns.map(zone));
 const spread=options.filter(n=>!activeRegions.has(zone(n)));
 const distributed=spread.length?spread:options;
 const regions=[...new Set(distributed.map(zone))];
 const fresh=regions.filter(z=>!old||z!==zone(old));
 const choices=fresh.length?fresh:regions;
 const selected=choices[random(0,choices.length)];
 const pool=distributed.filter(n=>zone(n)===selected);
 return pool[random(0,pool.length)];
}

export {junctions,skyways,primary,alternates,routePath,distances,chooseCrown};

const unit=routeLength/44,edges=new Map();
function lanePoint(j,t,side){
 const p=routeAtDistance((j.fork-1+j.span*t)*unit),r=Math.hypot(p.x,p.z),wave=Math.sin(Math.PI*t),
 d=side?({8:9.6,15:7.5,29:9.2,36:8.6}[j.fork]??j.offset)*wave:0;
 // Flatten the deck at every playable stop. The ramps contain no rollable nodes.
 const climb=Math.min(1,Math.min(t,1-t)*(j.side.length+1));
 const lift=({8:1.05,15:1.32,22:.88,29:1.16})[j.fork]??.24;
 return {x:p.x*(1-d/r),z:p.z*(1-d/r),y:.34+(side?lift*climb*climb*(3-2*climb):0)};
}
const locations=baseNodes.map(n=>({...n,next:primary.get(n.id),crownBranch:true}));
for(const j of junctions)for(const side of [false,true]){
 const ids=[j.fork,...(side?j.side:j.main),j.join],den=ids.length-1;
 for(let i=0;i<den;i++)edges.set(ids[i]+':'+ids[i+1],{j,side,a:i/den,b:(i+1)/den});
 for(let i=1;i<den;i++){
  const t=i/den,p=lanePoint(j,t,side),a=lanePoint(j,t-.002,side),b=lanePoint(j,t+.002,side);
  Object.assign(locations[ids[i]-1],p,{distance:((j.fork-1+j.span*t)*unit)%routeLength,yaw:Math.atan2(b.x-a.x,b.z-a.z),sideLane:side});
 }
}
export const crownNodes=Object.freeze(locations.map(Object.freeze));
export function crownRouteBetweenStops(a,b,u){
 u=Math.max(0,Math.min(1,u));const edge=edges.get(a.id+':'+b.id);
 if(edge)return lanePoint(edge.j,edge.a+(edge.b-edge.a)*u,edge.side);
 if(skyways.get(a.id)?.to===b.id){
  const lift=Math.sin(Math.PI*u),span=Math.hypot(b.x-a.x,b.z-a.z);
  return {x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,y:a.y+(b.y-a.y)*u+lift*(3+span*.18)};
 }
 if(primary.get(a.id)!==b.id)throw Error('Unknown Crown route edge '+a.id+':'+b.id);
 const p=routeAtDistance(a.distance+((b.distance-a.distance+routeLength)%routeLength)*u);
 return {...p,y:.34};
}
export const crownRoadLanes=()=>junctions.map(j=>({fork:j.fork,points:Array.from({length:65},(_,i)=>lanePoint(j,i/64,true))}));
