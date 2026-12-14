'use strict';

const wrap=n=>(n-1)%44+1;
const junctions=Object.freeze([1,8,15,22,29,36,42].map(fork=>Object.freeze(fork===42?
 {fork,main:[43],side:[44],join:1,span:3,offset:-5.2}:
 {fork,main:[fork+1,fork+2],side:[fork+3,fork+4],join:fork+5,span:5,offset:fork===22?-5.2:5.2})));
const primary=new Map(Array.from({length:44},(_,i)=>[i+1,wrap(i+2)])),alternates=new Map();
for(const j of junctions){
 const a=[j.fork,...j.main,j.join],b=[j.fork,...j.side,j.join];
 for(let i=0;i<a.length-1;i++)primary.set(a[i],a[i+1]);
 alternates.set(j.fork,b[1]);
 for(let i=1;i<b.length-1;i++)primary.set(b[i],b[i+1]);
}
function routePath(start,steps,side=false){
 const path=[];let n=start,choice=side;
 for(let i=0;i<steps;i++){if(choice&&alternates.has(n)){n=alternates.get(n);choice=false}else n=primary.get(n);path.push(n)}
 return path;
}
function distances(start){
 const result=new Map([[start,0]]),queue=[start];
 for(let i=0;i<queue.length;i++){const n=queue[i];for(const next of [primary.get(n),alternates.get(n)])if(next&&!result.has(next)){result.set(next,result.get(n)+1);queue.push(next)}}
 return result;
}
function chooseCrown(seats,crowns,old,random){
 const occupied=new Set(seats.map(p=>p.node));
 const valid=Array.from({length:44},(_,i)=>i+1).filter(n=>n!==old&&!crowns.includes(n)&&!occupied.has(n));
 if(!valid.length)throw Error('No vacant crown location');
 const maps=seats.map(p=>distances(p.node));
 const distance=n=>Math.min(...maps.map(m=>m.get(n)??Infinity));
 let remote=valid.filter(n=>distance(n)>=7);
 if(!remote.length){const sorted=[...valid].sort((a,b)=>distance(b)-distance(a)),threshold=distance(sorted[Math.floor((sorted.length-1)*.25)]);remote=valid.filter(n=>distance(n)>=threshold)}
 const pool=random(0,100)<85?remote:valid;
 return pool[random(0,pool.length)];
}

module.exports={junctions,primary,alternates,routePath,distances,chooseCrown};
