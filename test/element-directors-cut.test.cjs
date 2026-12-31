const test = require("node:test");
const assert = require("node:assert/strict");
const base = "../public/element/v5/";
const { keyboard } = require(base+"keys.mjs");
const { winchTick } = require(base+"winch.mjs");
const { usesLeverAxes, newGate, sluiceTick } = require(base+"sluice.mjs");
const { rescue, keeper } = require(base+"keeper.mjs");
const { alignment, goal, relayTick, windowStart } = require(base+"relay.mjs");
const { tracks, deckEvents, effects, bank } = require(base+"soundings.mjs");
const { stations } = require(base+"dock.mjs");
const noop = () => {};
const pair = () => [0,1].map(seat=>({seat,x:seat,z:14,floor:"jetty"}));
test("Greeting requires a second seat, expires and survives snapshot serialization",()=>{
  const a={age:100,dock:{},carry:-1,fire:0}, P=pair();
  const tap=i=>winchTick(a,P,P.map(p=>({press:p.seat===i})),noop);
  tap(0);tap(0);
  assert.ok(!a.dock.greeting);
  a.age+=73;tap(1);
  assert.ok(!a.dock.greeting);
  a.dock=JSON.parse(JSON.stringify(a.dock));
  tap(0);
  assert.equal(a.dock.greeting.x,.5);
  assert.equal(a.dock.winch.turn,0);
});
for (const fire of [0,1]) test("Paired lift saves one overflow, fire "+fire,()=>{
  const a={age:100,dock:{},carry:-1,fire}, P=pair();
  P.forEach(p=>Object.assign(p,{x:p.seat===fire?3:-3,z:10}));
  for(let i=0;i<65;i++)winchTick(a,P,[{use:true},{use:true}],noop);
  assert.equal(a.dock.winch.bypass,true);
  const g=a.dock.sluice=newGate(fire);
  P.forEach((p,i)=>Object.assign(p,{x:stations[i][0],z:stations[i][1]}));
  const pump=()=>sluiceTick(a,P,P.map(p=>({use:p.seat!==fire})),stations,noop);
  g.stage="pump";g.flow=99;pump();
  assert.equal(g.saved,true);
  assert.equal(g.flow,48);
  g.flow=99;pump();
  assert.equal(g.stage,"reset");
});
test("Physical forward stays on lever axes through the descending latch",()=>{
  const el=new EventTarget(), keys=keyboard(el);
  for(const code of ["KeyW","KeyF","ArrowUp","KeyL"])
    el.dispatchEvent(Object.assign(new Event("keydown"),{code}));
  for (const seat of [0,1]) {
    for(const stage of ["push","catch","return","done"]){
      const k=keys.read({seat,yaw:usesLeverAxes({stage,forwardMask:3},seat)?0:Math.PI});
      assert.equal(k.z,-1);assert.ok(k.use);assert.equal(k.press,stage==="push");
    }
    assert.ok(!usesLeverAxes({stage:"done",forwardMask:0},seat));
  }
  el.dispatchEvent(new Event("blur"));
  assert.equal(keys.read({seat:0,yaw:0}).use,false);
  keys.dispose();
});
for(const leave of [true,false])test("Short relay buffer cancels off tile "+leave,()=>{
  const a={dock:{},age:0},P=pair();P[0].x=-1;
  alignment(a.dock,P);
  const r=a.dock.relay;
  P.forEach(p=>{[p.x,p.z]=goal(r,p);p.floor="far"});
  r.cool=0;r.clock=windowStart(r)-6;
  for(let i=0;i<6;i++){
    P[1].floor=leave&&i===2?null:"far";
    a.age++;
    relayTick(a,P,[{},{press:i===0}],noop);
  }
  assert.equal(r.caught[1],!leave);
});
test("Two missed pulls add grace but cannot substitute the second seat",()=>{
  const k=keeper(0,0),b={prism:{keeper:k}},a={beat:0};
  k.phase="pull";k.time=30;
  const frame=(i)=>rescue(a,b,[0,1].map(j=>({press:i===j})));
  for(let j=0;j<2;j++){frame();frame(0);for(let i=0;i<54;i++)frame()}
  frame(0);assert.equal(k.taps[0],72);assert.equal(k.pulls,0);
  for(let i=0;i<60;i++)frame();
  frame(1);assert.equal(k.pulls,1);assert.ok(!k.inTime);
});
test("18 distinct masters and 12 distinct event excerpts",()=>{
  const fs=require("node:fs"),path=require("node:path");
  const files=tracks.map(i=>"score/"+i+".mp3").concat(Object.keys(deckEvents).map(k=>bank[effects[k]].file));
  const bytes=files.map(file=>fs.readFileSync(path.join(__dirname,base,file)));
  assert.equal(files.length,30);
  for(const [i,data] of bytes.entries()){
    assert.ok(data.length>20000);
    assert.ok(!bytes.slice(0,i).some(other=>other.equals(data)));
  }
});
