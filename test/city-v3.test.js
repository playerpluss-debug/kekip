'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {create}=require('../city-residents');

test('shared resident rows stay limited to one tick and viewer range',()=>{
 const world=create(),cache=new Map(),viewer=world.all[0];
 const rows=world.snapshot(viewer,200,cache);
 assert.ok(rows.length);
 assert.equal(world.snapshot(viewer,200,cache)[0],rows[0]);
 assert.deepEqual(world.snapshot({...viewer,x:999},200,cache),[]);
 assert.notEqual(world.snapshot(viewer,350,new Map())[0],rows[0]);
});

for(const file of ['city.html','city-art-1501.js']){
 const source=fs.readFileSync('public/party-lab/'+file,'utf8');
 const block=source.match(/const dx=sx\+sy,dy=sy-sx,l=Math.hypot\(dx,dy\),speed=running[^}]+/)[0];
 const step=Function('W','p','sx','sy','ms','running','CITY_MOVE_SPEED','dt',block);
 const W={move(p,x,y){p.x+=x;p.y+=y}};
 for(const fps of [8,10,15,20,30,60,120]){
  test(file+' movement at '+fps+' FPS',()=>{
   for(const run of [false,true])for(const [x,y] of [[1,0],[1,1],[0,.5]]){
    const p={x:0,y:0},speed={walk:2.45,run:4.2};
    for(let i=0;i<fps;i++)step(W,p,x,y,1000/fps,run,speed,Math.min(.05,1/fps));
    assert.ok(Math.abs(Math.hypot(p.x,p.y)-(run?4.2:2.45)*Math.min(1,Math.hypot(x,y)))<1e-8);
   }
  });
 }
}

test('delayed snapshots do not pull a running player back to a stale location',()=>{
 const {reconcile}=require('../public/party-lab/city-motion-view');
 const world={free:()=>true,move(p,x,y){p.x+=x;p.y+=y}};
 const p={x:2,y:0},server={x:0,y:0,mode:'run'};
 reconcile(p,server,world,.04,true,300);
 assert.equal(p.x,2);
 reconcile(p,server,world,.04,true,0);
 assert.equal(p.x,0);
 p.x=.4;
 reconcile(p,server,world,.04,true,100);
 assert.equal(p.x,.4);
 for(let i=0;i<60;i++)reconcile(p,server,world,.016,false,100);
 assert.ok(p.x<.001);
});
