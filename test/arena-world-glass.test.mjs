import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-glass.js';
const {createGlassGame,TILES,END,RADIUS,STEP,DURATION,RESPAWN}=engine;
function setup(random=()=>1){let t=0;const g=createGlassGame({slots:[0,1],now:()=>t,random,id:'g'}),seq=[0,0];const read=i=>g.snapshot().players.find(p=>p.slot===i);
 function input(i,x,z,jump=false,run=false){return g.input(i,{id:'g',seq:++seq[i],x,z,jump,run});}
 function tick(ms=STEP){t+=ms;g.tick();}
 function walk(i,x,z){for(let k=0;k<180;k++){const p=read(i),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.035)break;const n=Math.max(.115,d);assert.equal(input(i,dx/n,dz/n).ok,true);tick();}input(i,0,0);assert.ok(Math.hypot(read(i).x-x,read(i).z-z)<.05);}
 function jump(i,x,z){let p=read(i);assert.equal(p.grounded,true);let dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);assert.equal(input(i,dx/Math.max(d,1),dz/Math.max(d,1),true,true).ok,true);
 for(let k=0;k<70;k++){tick();p=read(i);if(p.status!=='racing'||(k>0&&p.grounded))break;dx=x-p.x;dz=z-p.z;d=Math.hypot(dx,dz);const n=Math.max(.155,d);input(i,dx/n,dz/n,false,true);}input(i,0,0);}
 return {g,read,input,tick,walk,jump};
}
test('15 identical unknown panels, no route leakage and no forged input',()=>{const h=setup();const s=h.g.snapshot();assert.equal(s.tiles.length,15);assert.ok(s.tiles.every(t=>t.state==='unknown'));assert.equal(s.route,undefined);assert.equal(h.g.input(0,{id:'g',seq:1,x:0,z:0,run:false,jump:false,y:5}).ok,false);assert.equal(h.input(0,3,0).ok,false);assert.equal(h.input(0,0,0).ok,true);assert.equal(h.g.input(0,{id:'g',seq:2,x:0,z:0,run:false,jump:false}).ok,false)});
test('players block each other and cannot occupy the same horizontal footprint',()=>{const h=setup();for(let i=0;i<28;i++){h.input(0,1,0);h.input(1,-1,0);h.tick();assert.ok(Math.hypot(h.read(0).x-h.read(1).x,h.read(0).z-h.read(1).z)>=2*RADIUS-1e-5)}assert.ok(h.read(0).x<h.read(1).x);});
test('wrong panel breaks for everyone and respawn preserves its state',()=>{const h=setup();h.walk(0,-2.2,0);h.jump(0,-2.2,-2.65);assert.equal(h.read(0).status,'falling');assert.equal(h.g.snapshot().tiles[0].state,'broken');assert.equal(h.read(0).falls,1);h.tick(RESPAWN);assert.equal(h.read(0).status,'racing');assert.equal(h.read(0).row,-1);assert.equal(h.g.snapshot().tiles[0].state,'broken');});
test('five sequential safe landings and finish, then timeout ranking',()=>{const h=setup();h.walk(0,0,0);for(let row=0;row<5;row++){h.jump(0,0,-(row+1)*2.65);assert.equal(h.read(0).row,row);assert.equal(h.g.snapshot().tiles[row*3+1].state,'safe');}h.jump(0,0,END-.6);assert.equal(h.read(0).status,'finished');assert.equal(h.g.result(),null);h.tick(DURATION);assert.equal(h.g.snapshot().phase,'results');assert.equal(h.g.result()[0].slot,0);assert.equal(h.g.result()[1].finishMs,null);});
test('skipping a row with a long sprint jump is not accepted',()=>{const h=setup();h.walk(0,0,-.8);h.jump(0,0,-5.3);assert.equal(h.read(0).status,'falling');assert.equal(h.read(0).bestRow,-1);assert.equal(h.g.snapshot().tiles[4].state,'unknown');});
