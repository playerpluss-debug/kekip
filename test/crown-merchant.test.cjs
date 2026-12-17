const test=require('node:test'),assert=require('node:assert/strict');
const {createMerchantStock}=require('../crown-merchant.cjs');
const {createRace}=require('../arena-world-crown');
const nodes=[5,8,20,28,36,42];
const race=(stockRandom=lo=>lo)=>{
 const seats=[{slot:0,node:1},{slot:1,node:1}];
 return {seats,r:createRace(seats,10,lo=>lo,65,{branching:true,stockRandom})};
};
test('merchant offers are unique, local, stable for two rounds and refreshed',()=>{
 const {r}=race(),catalog=r.snapshot().catalog,stock=createMerchantStock(lo=>lo);
 const inventories=nodes.map(n=>{
  const a=stock(n,1);assert.deepEqual(stock(n,2),a);assert.equal(a.items.length,5);assert.equal(new Set(a.items).size,5);
  assert.equal(a.items.filter(i=>catalog[i].rarity==='Yaygın').length,2);
  assert.ok(a.items.filter(i=>catalog[i].rarity==='Destansı').length<=1);
  assert.ok(a.items.filter(i=>catalog[i].rarity==='Nadir').length>=2);
  assert.equal(a.nextRound,3);assert.notDeepEqual(stock(n,3).items,a.items);return a.items.join(',');
 });
 assert.equal(new Set(inventories).size,nodes.length);
});
test('forced non-epic draw gives three rare items; all 18 can appear across traders',()=>{
 const all=new Set();
 for(let k=0;k<100;k++){
  let n=k;const s=createMerchantStock((lo,hi)=>lo+(n++%(hi-lo)));
  for(const node of nodes)for(const id of s(node,1).items)all.add(id);
 }
 assert.equal(all.size,18);
 const s=createMerchantStock((lo,hi)=>hi-1),a=s(5,1);
 assert.equal(a.items.length,5);assert.ok(!a.items.includes(3)&&!a.items.includes(0));
});
test('server rejects absent stock, cross-merchant purchase and second purchase without charging',()=>{
 const {r,seats:[p]}=race();p.node=5;r.arrive(p,[5]);
 const before=r.snapshot();assert.equal(r.purchase(p,{action:'shop',item:14}),false);
 assert.deepEqual(r.snapshot().players[0],before.players[0]);
 p.node=8;assert.equal(r.purchase(p,{action:'shop',item:8}),false);p.node=5;
 assert.ok(r.purchase(p,{action:'shop',item:8}));assert.equal(r.purchase(p,{action:'shop',item:9}),false);
 assert.equal(r.snapshot().players[0].cash,before.players[0].cash-10);
 r.reset();p.node=5;r.arrive(p,[5]);assert.deepEqual(r.snapshot().offer.stock,before.offer.stock);
});
