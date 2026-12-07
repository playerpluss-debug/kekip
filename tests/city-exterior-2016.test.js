const test=require('node:test');
const assert=require('node:assert/strict');
const world=require('../public/party-lab/city-world-1301.js');
const order=require('../public/party-lab/city-scene-order.js');
test('exterior woodland remains outside playable map and has varied species',()=>{
 const trees=world.objects.filter(o=>o.backgroundVisual&&o.kind==='tree');
 assert.ok(trees.length>100);
 assert.ok(new Set(trees.map(o=>o.species)).size>=3);
 assert.ok(trees.some(o=>o.x<-12||o.y<-12||o.y>world.HEIGHT+12));
 for(const o of [...world.objects,...world.landscapeBeds].filter(o=>o.backgroundVisual)){
  assert.ok(world.backgroundExteriorAt(o.x,o.y),o.id);
  assert.equal(world.free(o.x,o.y),false,o.id);
  assert.ok(!o.entry&&!o.action,o.id);
 }
 assert.equal(world.backgroundExteriorAt(20,100),false);
});
test('fishing shop depth follows actual body on front and back',()=>{
 const shop=world.objects.find(o=>o.id==='fishing-shop');
 assert.ok(shop);
 const b=shop.collision;
 const front={id:'@actor',x:shop.x+b.dx+b.w/2+.5,y:shop.y+b.dy};
 const back={id:'@actor',x:shop.x+b.dx-b.w/2-.5,y:shop.y+b.dy};
 assert.ok(order.orderScene([front,shop]).indexOf(front)>order.orderScene([front,shop]).indexOf(shop));
 assert.ok(order.orderScene([back,shop]).indexOf(back)<order.orderScene([back,shop]).indexOf(shop));
});
