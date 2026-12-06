'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const world = require('../public/party-lab/city-world-1301.js');
const art = require('../public/party-lab/city-art-1501.js');
const order = require('../public/party-lab/city-scene-order.js');

test('city: all current interaction entrances can be reached from spawn', () => {
 const step=.25, cols=Math.ceil(world.WIDTH/step), rows=Math.ceil(world.HEIGHT/step);
 const seen=new Uint8Array(cols*rows), queue=new Int32Array(cols*rows);
 let head=0,tail=0;
 function push(x,y){
  if(x<0||y<0||x>=cols||y>=rows)return;
  const k=y*cols+x;
  if(seen[k]||!world.free((x+.5)*step,(y+.5)*step))return;
  seen[k]=1;queue[tail++]=k;
 }
 push(Math.floor(17/step),Math.floor(16/step));
 while(head<tail){const k=queue[head++],x=k%cols,y=Math.floor(k/cols);push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1);}
 assert.ok(tail>0,'spawn must be walkable');
 for(const o of world.objects.filter(o=>o.entry)){
  const p=o.entry;assert.ok(world.free(p.x,p.y),o.id+' blocked entry');
  let found=false;
  for(let x=Math.floor(p.x/step)-2;x<=Math.floor(p.x/step)+2;x++)for(let y=Math.floor(p.y/step)-2;y<=Math.floor(p.y/step)+2;y++){
   if(x<0||y<0||x>=cols||y>=rows||!seen[y*cols+x])continue;
   if(world.interactionApproach({x:(x+.5)*step,y:(y+.5)*step},o))found=true;
  }
  assert.ok(found,o.id+' unreachable from spawn');
 }
});

test('city: unique object IDs and open modular garden access',()=>{
 const all=[...world.objects,...world.landscapeBeds];
 assert.equal(new Set(all.map(o=>o.id)).size,all.length);
 const groups=world.alignedDecorReport.groups.filter(g=>g.id.startsWith('garden-boundary-'));
 assert.equal(groups.length,2);
 for(const g of groups){
  const parts=g.ids.map(id=>world.objects.find(o=>o.id===id));
  assert.ok(parts.every(Boolean));
  const rails=parts.filter(o=>o.kind==='gardenFenceRail'),posts=parts.filter(o=>o.kind==='gardenFencePost');
  assert.equal(rails.length,2);assert.equal(posts.length,4);
  assert.equal(rails[0].y,rails[1].y);
  const x=(rails[0].x+rails[1].x)/2,y=rails[0].y;
  for(let dy=-1;dy<=1;dy+=.25)assert.ok(world.free(x,y+dy),g.id+' blocked center');
 }
 assert.ok(!world.objects.some(o=>o.kind==='market'||o.kind==='marketDisplay'));
 for(const group of world.avenueLampReport.pairs){
  const [a,b]=group.ids.map(id=>world.objects.find(o=>o.id===id));
  const road=world.landscapeBlueprint.avenues.find(r=>r.id===group.avenue);
  assert.ok(a&&b&&road);
  if(road.axis==='x'){assert.equal(a.x,b.x);assert.equal(a.y+b.y,2*road.y+road.h);}
  else{assert.equal(a.y,b.y);assert.equal(a.x+b.x,2*road.x+road.w);}
 }
});

test('city: indexed visibility matches direct enumeration and cached order matches uncached',()=>{
 const list=world.objects.filter(o=>!['water','pier','cafeSeat'].includes(o.kind));
 const beds=world.landscapeBeds,margin=()=>145;
 const indices=[[list,art.buildViewIndex(world,list,art.objectMargin),art.objectMargin],[beds,art.buildViewIndex(world,beds,margin),margin]];
 const cache=order.createSceneOrderCache();
 for(let x=4;x<world.WIDTH;x+=8)for(let y=4;y<world.HEIGHT;y+=8)for(const [width,height,z] of [[390,844,.72],[1920,1080,1.02],[1024,768,1.8]]){
  const camera=world.project(x,y);
  for(const [items,index,padding] of indices){
   const actual=art.queryView(index,camera,width,height,z).items;
   const expected=items.filter(o=>{const p=world.project(o.x,o.y),m=padding(o);return p.x>=camera.x-width/2/z-m&&p.x<=camera.x+width/2/z+m&&p.y>=camera.y-height*.53/z-m&&p.y<=camera.y+height*.47/z+m;});
   assert.deepEqual(actual.map(o=>o.id),expected.map(o=>o.id));
  }
  if(world.free(x,y)){
   const visible=art.queryView(indices[0][1],camera,width,height,z).items;
   for(let i=0;i<3;i++){
    const actor={id:'@actor',x:x+i*.1,y};
    const items=[...visible,actor],expected=order.orderScene(items),actual=cache.order(items);
    assert.equal(new Set(expected).size,items.length);
    assert.deepEqual(actual.map(o=>o.id),expected.map(o=>o.id));
   }
  }
 }
});
