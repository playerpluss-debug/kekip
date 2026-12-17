'use strict';
// Separate RNG: inspecting a merchant never consumes a dice/crown outcome.
const {randomInt}=require('node:crypto');
const regions=[
 {name:'Liman Tüccarı',common:[9,8],rare:[1,5,7,16],epic:[3,0]},
 {name:'Orman Tüccarı',common:[6,9],rare:[12,15,7,2],epic:[3,17]},
 {name:'Buz Tüccarı',common:[4,8],rare:[2,13,12,15],epic:[17,0]},
 {name:'Saray Tüccarı',common:[4,6],rare:[7,16,12,1],epic:[0,17]},
 {name:'Volkan Tüccarı',common:[8,4],rare:[10,11,13,16],epic:[14,3]},
 {name:'Tapınak Tüccarı',common:[9,8],rare:[13,15,5,10],epic:[3,14]}
];
const period=2;
function createMerchantStock(random=randomInt){
 const cache=new Map();
 function draw(pool,count){const choices=[...pool],out=[];while(out.length<count)out.push(choices.splice(random(0,choices.length),1)[0]);return out;}
 return function stock(node,round){
  const epoch=Math.floor((round-1)/period),previous=cache.get(node);
  if(previous?.epoch===epoch)return previous;
  const region=regions[[5,8,20,28,36,42].indexOf(node)];
  // Two affordable staples and two local alternatives. The last slot is
  // legendary only occasionally; otherwise another different local rare.
  const supplies=draw(region.rare,3),items=[...region.common,...supplies.slice(0,2),random(0,100)<35?draw(region.epic,1)[0]:supplies[2]];
  if(previous&&items.every(id=>previous.items.includes(id))){
   const alternative=region.rare.find(id=>!items.includes(id));
   if(alternative!==undefined)items[2]=alternative;
  }
  const result={node,epoch,name:region.name,items,nextRound:(epoch+1)*period+1};
  cache.set(node,result);return result;
 };
}
module.exports={createMerchantStock};
