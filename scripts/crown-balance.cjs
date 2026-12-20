const {createRace}=require('../arena-world-crown');
for(const size of [2,4,6,8])for(const rounds of [10,15,20]){
 const row=[size,rounds];
 for(const price of [60,65,80]){
  let seed=6789,crowns=0,zero=0,empty=0,first=0;
  const rng=(lo,hi)=>lo+Math.floor(((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)*(hi-lo));
  for(let trial=0;trial<100;trial++){
   const seats=Array.from({length:size},(_,slot)=>({id:String(slot),slot,node:1})),race=createRace(seats,rounds,rng,price,{branching:true});
   const start=rng(0,size);for(let round=0;round<rounds;round++){
    for(let j=0;j<size;j++){
     const p=seats[(start+round+j)%size];
     race.use(p,{action:'route',fast:rng(0,2)===1});
     const item=race.snapshot().players[p.slot].items[0];
     if(item!=null)race.use(p,{action:'use',item,toSlot:(p.slot+1)%size,offset:1});
     const {path}=race.roll(p,rng);p.node=path.at(-1);race.arrive(p,path);
     if(race.dueling()){for(const slot of race.snapshot().duel.slots)race.play(slot,rng(0,3))}
     race.purchase(p,{action:'crown'});if(rng(0,2)&&race.purchase(p,{action:'transfer'}))race.purchase(p,{action:'crown'});race.purchase(p,{action:'shop',item:rng(0,10)});race.reset();
    }
    const order=seats.map(p=>p.id);for(let i=size-1;i>0;i--){const j=rng(0,i+1);[order[i],order[j]]=[order[j],order[i]]}
    race.settle(order,size);
   }
   const results=race.standings();
   if(!results[0].crowns)empty++;
   if(results[0].slot===0)first++;
   for(const p of results){crowns+=p.crowns;if(!p.crowns)zero++}
  }
  row.push([crowns/100,empty,Math.round(zero/size),first].join('/'));
 }
 console.log(row.join(' | '));
}
