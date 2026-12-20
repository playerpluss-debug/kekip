// Read-only strategy data from the public snapshot. No dice prediction,
// purchases or item commands are produced by this module.
import {primary,alternates,skyways} from './crown-routes.mjs?v=aurora2';

export function turnWaitInfo(s){
 const seats=s?.rollOrder??[...(s?.players??[])].map(p=>p.slot).sort((a,b)=>a-b),count=seats.length;
 const active=seats.indexOf(s?.activeSlot),you=seats.indexOf(s?.you);
 if(count<2||active<0||you<0||!Number.isSafeInteger(s.turn)||s.turn<1)return null;
 const delta=(you-active+count)%count,index=(s.turn-1)%count;
 if(!delta)return {kind:'active',remaining:0,label:'Sıra sende'};
 if(index+delta>=count)return {kind:'played',remaining:null,label:'Bu tur hamleni yaptın'};
 return {kind:'waiting',remaining:delta,label:delta===1?'Sıradaki sensin':delta+' hamle sonra sıra sende'};
}

function walkingPath(start,target,allowSkyways){
 if(!primary.has(start)||!primary.has(target))return null;
 const queue=[start],prev=new Map([[start,null]]);
 for(let i=0;i<queue.length;i++){
  const node=queue[i];if(node===target)break;
  const next=[primary.get(node)],side=alternates.get(node);
  if(side&&!(skyways.get(node)?.to===side&&!allowSkyways))next.push(side);
  for(const n of next)if(n&&!prev.has(n)){prev.set(n,node);queue.push(n);}
 }
 if(!prev.has(target))return null;
 const path=[];for(let n=target;n!==null;n=prev.get(n))path.push(n);
 return path.reverse();
}
function describe(path,s){
 if(!path)return null;
 let crossingCost=0;
 for(let i=1;i<path.length;i++){const crossing=skyways.get(path[i-1]);if(crossing?.to===path[i])crossingCost+=crossing.damage;}
 const trapCount=(s.economy.traps??[]).filter(t=>t.slot!==s.you&&path.slice(1).includes(t.node)).length;
 return {path,steps:path.length-1,crossingCost,trapCount};
}
export function crownPlan(s,target){
 const e=s?.economy,p=e?.players?.find(q=>q.slot===s.you),here=s?.players?.find(q=>q.slot===s.you)?.node;
 if(!p||!here||!e.crowns?.includes(target))return null;
 const shortest=describe(walkingPath(here,target,true),s),noCrossing=describe(walkingPath(here,target,false),s);
 return {target,here,missing:Math.max(0,e.price-p.cash),shortest,noCrossing};
}

// If an item is stolen, replaced or reordered while planning, don't select a
// different card automatically. The player must choose it again explicitly.
export function keepPlannedItem(items,index,id){
 return Number.isInteger(index)&&Number.isInteger(id)&&items?.[index]===id?index:null;
}
