'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const inv=require('../city-inventory');
const {sellFish,priceFish}=require('../city-fish-sales');
const {sliceFish}=require('../city-production');
const {slicePricing}=require('../city-production-catalog');
const id='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222';
function mockDb(){
 const calls=[],fish=new Map([[id,60],[other,85]]),receipts=new Set(),refunds=new Set();
 const query=async(sql,args=[])=>{
  calls.push({sql,args});
  const result=rows=>({rows,rowCount:rows.length});
  if(sql.includes("'city_bag_refund'")){assert.match(sql,/amount<0/);assert.match(sql,/ON CONFLICT\(account_id,source_kind,source_id\) DO NOTHING/);refunds.add('bag:1');refunds.add('bag:2');return result([]);}
  if(sql.startsWith('SELECT id FROM kekip_football_accounts'))return result([{id:'a'}]);
  if(sql.includes('SELECT amount FROM kekip_coin_ledger')||sql.includes('SELECT operation,payload='))return result([]);
  if(sql.includes('SELECT coalesce(sum(amount)'))return result([{balance:1000,earnedToday:0}]);
  if(sql.includes('WITH slots AS')&&sql.includes('LEFT JOIN kekip_city_inventory_layout')){
   assert.match(sql,/GROUP BY item_key/);assert.match(sql,/category<>'fish'/);
   const rows=Array.from({length:101},(_,i)=>({id:'item:material:'+i,itemKey:'grocery_salt',category:'material',stackable:true,quantity:1,metadata:{},position:i+1}));
   if(fish.size)rows.unshift({id:'item:fish-group:tetra',itemKey:'tetra',category:'fish',stackable:false,quantity:fish.size,metadata:{name:'Neon Tetra'},position:0});
   return result(rows);
  }
  if(sql.includes('WITH slots AS')&&sql.includes('JOIN slots s'))return result([]);
  if(sql.includes('count(*) OVER()'))return result([...fish].map(([id,lengthMm])=>({id:'fish:'+id,metadata:{lengthMm,weightG:8},total:fish.size})));
  if(sql.includes('FOR UPDATE OF i,')&&sql.includes('kekip_city_fish_catches')){
    const key=args[1].slice(5);return result(fish.has(key)?[{catchId:key,species:'tetra',rarity:'common',lengthMm:fish.get(key),weightG:8}]:[]);
  }
  if(sql.startsWith('UPDATE kekip_city_inventory SET quantity=0')){
   const key=(args.find(x=>typeof x==='string'&&x.startsWith('fish:'))||'').slice(5);assert.ok(fish.delete(key));return result([{id:'fish:'+key}]);
  }
  if(sql.includes('INSERT INTO kekip_city_inventory(id,')){assert.equal(args[3],'processed_fish');assert.equal(JSON.parse(args[6]).originCatchId,other);return result([{id:args[0]}]);}
  if(sql.includes('INSERT INTO kekip_city_production_receipts'))receipts.add(args[1]);
  return result([]);
 };
 const db={query,connect:async()=>({query,release(){}})};
 return {db,calls,fish,refunds,receipts};
}
test('category groups and unlimited space',async()=>{
 assert.equal(inv.displayCategory('processed_fish'),'ingredients');
 assert.equal(inv.displayCategory('material'),'ingredients');
 assert.equal(inv.displayCategory('consumable'),'equipment');
 assert.equal(inv.displayCategory('quest'),'other');
 assert.equal(inv.bagSummary(null,500).unlimited,true);
 assert.equal((await inv.requireInventorySpace()).unlimited,true);
});
test('visual stack, member records, pagination, and refund receipt contract',async()=>{
 const m=mockDb(),all=await inv.readInventorySlots(m.db,'a');
 assert.equal(all.items[0].quantity,2);
 assert.equal(all.usedSlots,102);
 assert.equal(all.layoutSize,102);
 assert.equal(all.bag.next,null);
 const cat=await inv.readInventorySlots(m.db,'a',{category:'ingredients',offset:90});
 assert.equal(cat.items.length,11);
 const members=await inv.readFishMembers(m.db,'a','tetra');
 assert.deepEqual(members.items.map(r=>r.metadata.lengthMm),[60,85]);
 await inv.upgradeInventoryBag(m.db,'a',{level:2,expectedPrice:300});
 assert.equal(m.refunds.size,2);
 assert.equal(m.calls.filter(c=>c.sql.includes("'city_bag_refund'")).length,1);
});
test('sale and slicing consume specific catches, not the display group',async()=>{
 const m=mockDb(),{FISH_CATALOG}=await import('../public/party-lab/avatar30-fish-catalog.mjs');
 const tetra=FISH_CATALOG.find(f=>f.id==='tetra');
 await assert.rejects(sellFish(m.db,'a','item:fish-group:tetra',1),{status:400});
 await sellFish(m.db,'a','fish:'+id,priceFish(tetra,60));
 assert.equal(m.fish.size,1);
 assert.ok(m.fish.has(other));
 await sliceFish(m.db,'a',{requestId:id,fishId:'fish:'+other,expectedFee:slicePricing(priceFish(tetra,85)).fee});
 assert.equal(m.fish.size,0);
 assert.equal(m.receipts.size,1);
});
