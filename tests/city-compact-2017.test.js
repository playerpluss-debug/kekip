const test=require('node:test');
const assert=require('node:assert/strict');
const w=require('../public/party-lab/city-world-1301.js');
test('compact city actually applied',()=>{
 console.log(JSON.stringify(w.compactCityReport));
 assert.equal(w.compactCityReport.applied,true,'No safe cinema site was selected');
 assert.equal(w.playableHeight,97);
 const cinema=w.objects.find(o=>o.id==='cinema');
 assert.ok(cinema&&cinema.y<90);
 assert.equal(w.free(54,105),false);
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
