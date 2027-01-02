'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const W=require('../public/party-lab/city-world-1301');
const regions=require('../public/party-lab/city-regions-1601');
const {orderScene}=require('../public/party-lab/city-scene-order');
const {createCityRooms}=require('../city-motion-core');
const shop=require('../city-fashion-shop');
const wardrobe=require('../home-wardrobe');
const leases=require('../city-house-leases');
const food=require('../city-production-catalog');
const account={id:'customer',username:'player'};
const reauthorize=async()=>account;
function database(query){
 const c={query:async(sql,values)=>({rows:query(sql,values)}),release(){}};
 return {...c,connect:async()=>c};
}
test('public entrances, counter approach, working seller space and city return',()=>{
 for(const kind of ['grocery','butcher']){
  const L=require('../public/party-lab/city-'+kind+'-layout');
  const report=W[kind+'PlacementReport'];
  assert(report.placed&&report.bodyBlocked&&report.doorFree&&report.roadConnected);
  const at={...report.door},building=W.nearby(at);
  assert.equal(building.id,kind+'-shop');
  assert(W.interactionApproach(at,building));
  assert.equal(orderScene([building,{id:'@actor',...at}]).at(-1).id,'@actor');
  const state=regions.create(W);
  assert(state.requestShop(at,kind+'-interior'));
  state.advance(at,0,false);
  assert.deepEqual(at,L.spawn);
  for(let i=0;i<80&&at.y>L.station.y+.05;i++)L.move(at,0,-.1);
  assert.equal(L.nearby(at)?.id,L.station.id);
  assert.equal(L.free(8,L.station.y-1.3),false);
  assert.equal(L.free(L.station.x,L.station.y),true);
  const npc=L.objects.find(o=>o.id===kind+'-npc');
  assert(!L.free(npc.x,npc.y));
  for(let i=0;i<85&&at.y<12.75;i++)L.move(at,0,.1);
  assert.equal(L.nearby(at)?.kind,'exit');
  assert(state.requestShopExit());state.advance(at,2000,false);
  assert.deepEqual(at,report.door);
 }
});
test('ingredient quotes, processing and recipe margins',()=>{
 const raw=100,cut=food.slicePricing(raw);
 assert(cut.net>raw);
 for(const key of Object.keys(food.RECIPES)){
  const q=food.recipeQuote(key,raw,'rare');
  const cost=Object.entries(q.item.ingredients).reduce((n,[k,v])=>n+food.groceryQuote(k,v).total,0);
  assert.equal(q.ingredientsCost,cost);assert(q.net>cut.net);
 }
 assert.throws(()=>food.groceryQuote('grocery_salt',-1));
});
test('physical signs keep rental doors walkable and half refunds intact',async()=>{
 const signs=W.objects.filter(o=>o.kind==='rentalSign');
 assert.deepEqual(new Set(signs.map(s=>s.houseId)),new Set(leases.IDS));
 for(const s of signs){
  const house=W.objects.find(o=>o.id===s.houseId);
  const door=W.parcels.find(p=>p.buildingId===s.houseId).front.door;
  assert(W.free(s.x,s.y)&&W.free(door.x,door.y));
  assert.equal(orderScene([s,house]).at(-1).id,s.id);
 }
 assert.equal(leases.WEEK_HOURS,168);
 const leaseId='a'.repeat(32),houseId=leases.IDS[0];
 const db=database(sql=>{
  if(sql.startsWith('SELECT id FROM'))return [account];
  if(sql.includes('AS active'))return [{active:true,tenant_id:account.id,lease_id:leaseId}];
  if(sql.includes('AS paid'))return [{paid:250}];
  if(sql.includes('AS balance'))return [{balance:125}];
  return [];
 });
 assert.equal((await leases.release(db,account,{leaseId,houseId},{reauthorize})).refundKC,125);
});
test('shop, independent slots, saved outfits and two-player appearance updates',async()=>{
 const {shopProducts}=await import('../public/party-lab/city-kekip-shop-ui.mjs');
 const {collectionPreviewLook}=await import('../public/party-lab/avatar-collection-preview.mjs');
 const catalog=await shop.saleCatalog();
 const room=createCityRooms({roomFor:()=>1});
 room.join('one','first','One','gece');room.join('two','second','Two','golge');
 for(const [ch,id,user,observer] of [['gece','meadow','first','two'],['golge','harbor','second','one']]){
  const set=collectionPreviewLook('preview.set.'+id),look={...wardrobe.defaults(),items:set.items,hair:{style:set.hair,color:'original'}};
  const offers=catalog.filter(p=>p.collection===id);
  assert.equal(offers.length,5);
  assert.throws(()=>wardrobe.cleanLook(ch,look,[]));
  const items=new Set();let saved,coins=1000;
  const db=database((sql,v)=>{
   if(sql.startsWith('SELECT id FROM'))return [account];
   if(sql.startsWith('SELECT 1 FROM'))return items.has(v[1])?[{}]:[];
   if(sql.includes('AS items,')&&sql.includes('FROM kekip_home_wardrobe')){assert.deepEqual(v,[account.id,ch]);return [{items:[...items],look:saved??null}];}
   if(sql.startsWith('SELECT item_id'))return Array.from(items,item_id=>({item_id}));
   if(sql.includes('AS balance'))return [{balance:coins}];
   if(sql.startsWith('INSERT INTO kekip_cosmetic_inventory'))items.add(v[1]);
   if(sql.startsWith('INSERT INTO kekip_coin_ledger'))coins+=v[4];
   if(sql.startsWith('INSERT INTO kekip_home_wardrobe'))saved=JSON.parse(v[2]);
   if(sql.startsWith('SELECT look FROM'))return [{look:saved}];
   return [];
  });
  for(const p of offers){
   assert(!shop.canSell(p,false)&&shop.canSell(p,true));
   assert(shopProducts('new-collections',ch).some(v=>v.id===p.id));
   const args=[db,account,{username:account.username,character:ch,id:p.id,expectedPrice:p.priceKC},{saleEnabled:true,reauthorize}];
   assert.equal((await shop.buy(...args)).alreadyOwned,false);
   assert.equal((await shop.buy(...args)).alreadyOwned,true);
  }
  assert.equal(coins,1000-offers.reduce((sum,p)=>sum+p.priceKC,0));
  await wardrobe.save(db,account,{username:account.username,character:ch,look});
  assert.deepEqual((await wardrobe.read(db,account,ch)).look,look);
  assert(room.updateLook3d(user,ch,look));
  const remote=room.view(observer).players.find(p=>p.character===ch);
  assert.deepEqual(remote.look3d,look);
  assert(room.jump(remote.id,'walk'));
  assert(room.view(observer).players.find(p=>p.id===remote.id).jump);
 }
});
