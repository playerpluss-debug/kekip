const test=require('node:test');
const assert=require('node:assert/strict');
const w=require('../public/party-lab/city-world-1301.js');
test('compact city actually applied',()=>{
 console.log(JSON.stringify(w.compactCityReport));
 assert.equal(w.compactCityReport.applied,true,'No safe cinema site was selected');
 assert.equal(w.playableHeight,112);
 assert.equal(w.compactCityReport.playableHeight,w.playableHeight);
 assert.ok(w.playableHeight<w.HEIGHT);
 const cinema=w.objects.find(o=>o.id==='cinema');
 assert.ok(cinema,'Cinema must be retained');
 assert.deepEqual({x:cinema.x,y:cinema.y},{x:54,y:105});
 assert.equal(w.free(cinema.x,cinema.y),false);
 assert.equal(w.free(54,112),false);
 assert.ok(w.roads.every(r=>r.y+r.h<=w.playableHeight));
 assert.ok(w.footpaths.every(r=>r.y+r.h<=w.playableHeight));
 assert.ok(w.objects.filter(o=>o.kind==='building').every(o=>o.y+o.h/2<w.playableHeight));
});
test('exterior plants do not occupy playable land',()=>{
 for(const o of [...w.objects,...w.landscapeBeds].filter(o=>o.backgroundVisual)){
  assert.ok(w.backgroundExteriorAt(o.x,o.y),o.id);
  assert.equal(w.free(o.x,o.y),false,o.id);
 }
 console.log(JSON.stringify(w.compactForestReport));
});

test('southern cinema approach remains connected and walkable',()=>{
 for(let y=96;y<=110;y++) assert.ok(w.free(60.5,y+.5)&&w.pedestrianAt(60.5,y+.5),'east approach '+y);
 for(let x=54;x<=61;x++) assert.ok(w.free(x+.5,110.5)&&w.pedestrianAt(x+.5,110.5),'south approach '+x);
});
test('fishing shop body and entrance remain valid in final geometry',()=>{
 const shop=w.objects.find(o=>o.id==='fishing-shop');
 assert.ok(shop);
 const door=w.fishingShopAccessAudit.door;
 assert.ok(door&&w.free(door.x,door.y));
 assert.equal(w.free(shop.x,shop.y),false);
 for(let y=door.y;y<=33.3;y+=.25) assert.ok(w.free(door.x,y),'fishing approach '+y);
});

test('all building centers block movement and every active interaction has an open approach',()=>{
 const buildings=w.objects.filter(o=>o.kind==='building');
 assert.ok(buildings.length>=22);
 for(const o of buildings) assert.equal(w.free(o.x,o.y),false,o.id);
 const entries=w.objects.filter(o=>o.entry);
 assert.ok(entries.length>=24);
 for(const o of entries){
  const e=o.entry;
  assert.ok(w.free(e.x,e.y),o.id+' entry blocked');
  const approaches=Array.from({length:16},(_,i)=>({x:e.x+.6*Math.cos(i*Math.PI/8),y:e.y+.6*Math.sin(i*Math.PI/8)}));
  assert.ok(approaches.some(p=>w.free(p.x,p.y)&&w.interactionApproach(p,o)),o.id+' no open approach');
 }
});
test('final city release audit has no geometry issues',()=>{
 assert.deepEqual(w.cityReleaseAudit.issues,[]);
});

test('final landscape and furniture preserve walkable space',()=>{
 const audit=w.auditStreetFurniture();
 assert.deepEqual(w.streetFurnitureAudit,audit);
 for(const key of ['overlaps','blockedEntries','roadFootprints','asymmetricCafe']) assert.deepEqual(audit[key],[],key);
 assert.equal(audit.counts.bench,4);
 assert.deepEqual(w.auditReferenceLandscape().issues,[]);
 assert.equal(w.neighborhoodPathReport.connected.length,6);
 for(const t of w.neighborhoodPathReport.tiles) assert.ok(w.free(t.x+.5,t.y+.5)&&w.pedestrianAt(t.x+.5,t.y+.5),t.id);
 for(const [x,y] of w.finalJunctionReport.repaired) assert.ok(w.free(x+.5,y+.5)&&w.surface(x+.5,y+.5)==='cobble');
});
