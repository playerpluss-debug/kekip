import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-glass.js';
import boardEngine from '../arena-world-turns.js';
import {nodes} from '../public/party-lab/arena-world-layout.mjs';
const {createGlassGame,TILES,ROWS,END,RADIUS,STEP,DURATION,RESPAWN}=engine;
function setup(random=()=>1){let t=0;const g=createGlassGame({slots:[0,1],now:()=>t,random,id:'g'}),seq=[0,0];const read=i=>g.snapshot().players.find(p=>p.slot===i);
 function input(i,x,z,jump=false,run=false){return g.input(i,{id:'g',seq:++seq[i],x,z,jump,run});}
 function tick(ms=STEP){t+=ms;g.tick();}
 function walk(i,x,z){for(let k=0;k<180;k++){const p=read(i),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.035)break;const n=Math.max(.115,d);assert.equal(input(i,dx/n,dz/n).ok,true);tick();}input(i,0,0);assert.ok(Math.hypot(read(i).x-x,read(i).z-z)<.05);}
 function jump(i,x,z,run=true){let p=read(i);assert.equal(p.grounded,true);let dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);assert.equal(input(i,dx/Math.max(d,1),dz/Math.max(d,1),true,run).ok,true);
 for(let k=0;k<70;k++){tick();p=read(i);if(p.status!=='racing'||(k>0&&p.grounded))break;dx=x-p.x;dz=z-p.z;d=Math.hypot(dx,dz);const n=Math.max(run?.17:.145,d);input(i,dx/n,dz/n,false,run);}input(i,0,0);}
 return {g,read,input,tick,walk,jump};
}
test('24 identical unknown panels, no route leakage and no forged input',()=>{const h=setup();const s=h.g.snapshot();assert.equal(s.tiles.length,24);assert.equal(s.rows,8);assert.equal(s.cols,3);assert.ok(s.tiles.every(t=>t.state==='unknown'));assert.equal(s.route,undefined);assert.equal(h.g.input(0,{id:'g',seq:1,x:0,z:0,run:false,jump:false,y:5}).ok,false);assert.equal(h.input(0,3,0).ok,false);assert.equal(h.input(0,0,0).ok,true);assert.equal(h.g.input(0,{id:'g',seq:2,x:0,z:0,run:false,jump:false}).ok,false)});
test('players block each other and cannot occupy the same horizontal footprint',()=>{const h=setup();for(let i=0;i<28;i++){h.input(0,1,0);h.input(1,-1,0);h.tick();assert.ok(Math.hypot(h.read(0).x-h.read(1).x,h.read(0).z-h.read(1).z)>=2*RADIUS-1e-5)}assert.ok(h.read(0).x<h.read(1).x);});
test('wrong panel breaks for everyone and respawn preserves its state',()=>{const h=setup();h.walk(0,-2.2,0);h.jump(0,-2.2,-2.65);assert.equal(h.read(0).status,'falling');assert.equal(h.g.snapshot().tiles[0].state,'broken');assert.equal(h.read(0).falls,1);h.tick(RESPAWN);assert.equal(h.read(0).status,'racing');assert.equal(h.read(0).row,-1);assert.equal(h.g.snapshot().tiles[0].state,'broken');});
test('eight sequential safe landings and finish, then timeout ranking',()=>{const h=setup();h.walk(0,0,0);for(let row=0;row<ROWS;row++){h.jump(0,0,-(row+1)*2.65);assert.equal(h.read(0).row,row);assert.equal(h.g.snapshot().tiles[row*3+1].state,'safe');}h.jump(0,0,END-.6);assert.equal(h.read(0).status,'finished');assert.equal(h.g.result(),null);h.tick(DURATION);assert.equal(h.g.snapshot().phase,'results');assert.equal(h.g.result()[0].slot,0);assert.equal(h.g.result()[1].finishMs,null);});
test('skipping a row with a long sprint jump is not accepted',()=>{const h=setup();h.walk(0,0,-.8);h.jump(0,0,-5.3);assert.equal(h.read(0).status,'falling');assert.equal(h.read(0).bestRow,-1);assert.equal(h.g.snapshot().tiles[4].state,'unknown');});
test('board validates ordered finish and timeout standings and rewards once',()=>{
 let t=1000;const m=boardEngine.createBoardMatch({players:[{id:'a',slot:0},{id:'b',slot:1},{id:'c',slot:2}],nodes,now:()=>t,random:()=>1,economyEnabled:true,id:'board'});
 for(const [i,id] of ['a','b','c'].entries()){assert.equal(m.roll(id,{matchId:'board',turn:i+1}).ok,true);t=m.snapshot().motion.endsAt;m.tick();assert.equal(m.propertyAction(id,{matchId:'board',turn:i+1,action:'finish'}).ok,true);}
 const ranking=[{slot:0,rank:1,bestRow:ROWS,bestMs:12500,finishMs:12500,falls:0},{slot:1,rank:2,bestRow:3,bestMs:20000,finishMs:null,falls:1},{slot:2,rank:3,bestRow:3,bestMs:23000,finishMs:null,falls:2}];
 assert.equal(m.completeGlass(1,[ranking[0],{...ranking[2],rank:2},{...ranking[1],rank:3}]),false);assert.equal(m.completeGlass(1,ranking),true);assert.equal(m.completeGlass(1,ranking),false);assert.equal(m.snapshot().round,2);assert.equal(m.snapshot().lastMiniGame.kind,'glass');assert.deepEqual(m.snapshot().economy.players.map(p=>p.cash),[660,645,630]);
});

test('extreme diagonal route can be completed without skips',()=>{let index=0;const route=[0,2,0,2,0,2,0,2],h=setup(()=>route[index++]);h.walk(0,-2.2,0);for(let row=0;row<ROWS;row++){h.jump(0,(route[row]-1)*2.2,-(row+1)*2.65);assert.equal(h.read(0).row,row);assert.equal(h.read(0).status,'racing');}h.jump(0,2.2,END-.6);assert.equal(h.read(0).status,'finished');});
test('eight simultaneous racers maintain non-overlapping spawn and movement footprints',()=>{let t=0;const g=createGlassGame({slots:[0,1,2,3,4,5,6,7],now:()=>t,random:()=>1,id:'g'});for(let k=0;k<40;k++){for(let i=0;i<8;i++){assert.equal(g.input(i,{id:'g',seq:k,x:i%4<2?1:-1,z:i<4?0:-1,run:false,jump:false}).ok,true);}t+=STEP;g.tick();const p=g.snapshot().players;for(let i=0;i<p.length;i++)for(let j=i+1;j<p.length;j++){if(p[i].status==='racing'&&p[j].status==='racing')assert.ok(Math.hypot(p[i].x-p[j].x,p[i].z-p[j].z)>=2*RADIUS-1e-5);}}});


test('opposite-column jumps are reachable even without sprint and with visible edge contact',()=>{
 let i=0;const route=[0,2,0,2,0,2,0,2],h=setup(()=>route[i++]);h.walk(0,-2.2,0);
 for(let row=0;row<ROWS;row++){h.jump(0,(route[row]-1)*2.2,-(row+1)*2.65,false);assert.equal(h.read(0).row,row);assert.equal(h.read(0).status,'racing');}
 h.jump(0,2.2,END-.6,false);assert.equal(h.read(0).status,'finished');
 const edge=setup(()=>1);edge.walk(0,0,0);edge.jump(0,0,-2.65+.98+.11,false);assert.equal(edge.read(0).row,0);assert.equal(edge.read(0).grounded,true);edge.tick(250);assert.equal(edge.read(0).status,'racing');assert.ok(Math.abs(edge.read(0).z+2.65)<=.98);
});
test('wide unsupported gaps and broken panels do not become walkable with edge tolerance',()=>{const h=setup();h.walk(0,0,-.7);h.jump(0,0,-1.32,false);assert.equal(h.read(0).status,'falling');assert.equal(h.read(0).bestRow,-1);assert.ok(h.g.snapshot().tiles.every(p=>p.state==='unknown'));});

test('all eight seats reject automated lane jumps without consuming the input sequence',()=>{
 const slots=[0,1,2,3,4,5,6,7],game=createGlassGame({slots,id:'g'});
 for(const slot of slots){
  const data={id:'g',seq:1,x:0,z:-1,run:false,jump:true};
  for(const lane of [0,1,2])assert.equal(game.input(slot,{...data,lane}).ok,false);
  assert.ok(game.input(slot,data).ok);
 }
});
