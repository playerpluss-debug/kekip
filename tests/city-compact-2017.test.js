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
 assert.deepEqual(entries.map(o=>o.id).sort(),['shop','games','cafe','pier','coast-pier','fishing-shop','aligned-bench-coast-north-0','aligned-bench-coast-north-1','aligned-bench-coast-south-0','aligned-bench-coast-south-1','butcher-shop','grocery-shop'].sort());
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

test('final atmosphere and animation regression checks',()=>{
 const art=require('../public/party-lab/city-art-1501.js');
 const pond=require('../public/party-lab/city-pond-reference.js');
 const clock=require('../public/party-lab/city-atmosphere-1608.js');
 assert.deepEqual(art.auditCityAtmosphere().issues,[]);
 assert.equal(art.streetProximityTarget(5),1);
 assert.equal(art.streetProximityTarget(13),0);
 assert.ok(art.streetProximityTarget(9)>0&&art.streetProximityTarget(9)<1);
 let v=0;
 for(let i=0;i<60;i++){const next=art.streetProximityStep(v,1,16);assert.ok(next>v&&next<1);v=next;}
 assert.ok(v>.97);
 for(let i=0;i<60;i++){const next=art.streetProximityStep(v,0,16);assert.ok(next<v&&next>0);v=next;}
 assert.ok(v<.11);
 assert.notDeepEqual(art.pondRipple(0,2,.4),art.pondRipple(2500,2,.4));
 assert.deepEqual(art.pondRipple(0,2,.4,true),art.pondRipple(2500,2,.4,true));
 assert.notDeepEqual(pond.wavePhase(0),pond.wavePhase(1000));
 assert.deepEqual(pond.wavePhase(0,true),pond.wavePhase(1000,true));
 assert.notEqual(art.vegetationMotion('tree-cherry',0,17,{wind:.4}).shear,art.vegetationMotion('tree-cherry',2500,17,{wind:.4}).shear);
 assert.equal(art.vegetationMotion('tree-cherry',2500,17,{wind:.4},true).shear,0);
 const c=clock.create();c.setMode(1,0,true);const day=c.read(0);c.setMode(2,0);
 const mid=c.read(1100),night=c.read(2200);
 assert.ok(mid.night>day.night&&mid.night<night.night);
 assert.equal(night.transitioning,false);
});

test('final renderer quality governor and cache budgets remain bounded',()=>{
 const art=require('../public/party-lab/city-art-1501.js');
 const g=art.qualityGovernor();
 for(let i=0;i<200;i++)g.sample(30,45);
 assert.equal(g.level,0);
 for(let i=0;i<800;i++)g.sample(5,16);
 assert.equal(g.level,2);
 const mobile=art.qualityGovernor(1,1);
 for(let i=0;i<800;i++)mobile.sample(5,16);
 assert.equal(mobile.level,1);
 const cache=new Map();for(let i=0;i<1000;i++)art.boundedCacheSet(cache,i,i,64);
 assert.equal(cache.size,64);assert.ok(cache.has(999));assert.ok(!cache.has(0));
 for(const [w,h,d] of [[1920,1080,2],[390,844,3],[2560,1440,2]])for(let q=0;q<3;q++){
  const ratio=art.cityRenderDpr(w,h,d,q,true);
  assert.ok(ratio>0&&ratio<=d&&ratio<=[1,1.5,2][q]);
  assert.ok(w*h*ratio*ratio<=Math.max([2073600,3000000,4200000][q],w*h*.75*.75)+1);
 }
 for(const fn of [art.actorDisplayRasterSize,art.actorLightRasterSize]){
  const size=fn(640,540,205,1);assert.ok(size.w<=640&&size.h<=540);
  assert.ok(Math.abs(size.h-540*size.w/640)<=.5);
 }
});
