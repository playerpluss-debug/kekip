const {test,before}=require("node:test");
const assert=require("node:assert/strict");
const T=require("three");
const E=require("../public/element/engine");
let ui,rig,motes;
before(async()=>{
  ui=await import("../public/element/presentation.mjs");
  rig=await import("../public/element/rig.mjs");
  ({motes}=await import("../public/element/tides.mjs"));
});
const player=(extra={})=>({...E.start(2,1).p[0],on:0,...extra});
test("Stride has hysteresis on acceleration and braking",()=>{
  assert.equal(ui.gait(player({v:4.1}),"walk"),"run");
  assert.equal(ui.gait(player({v:-3.8}),"run"),"run");
  assert.equal(ui.gait(player({v:3.6}),"run"),"walk");
  assert.equal(ui.gait(player({v:0.2}),"walk"),"idle");
});
test("Launch and apex follow vertical velocity",()=>{
  for(const [vy,progress] of [[10,0],[0,.5],[-6,5/6]])
    assert.deepEqual(ui.airborne(player({on:-1,vy})),{kind:"jump",progress});
});
test("Fall, touchdown and recovery have distinct samples",()=>{
  assert.equal(ui.airborne(player({on:-1,vy:-8})).kind,"fall");
  assert.deepEqual(ui.airborne(player({land:5})),{kind:"land",progress:.5});
  assert.equal(ui.airborne(player()),null);
});
for(const state of ["hang","haul","climb","swim","down"])
  test(state+" suppresses ground cycles, jumps and competing arm accents",()=>{
    const p=player({[state]:1,cast:8,v:5,land:4});
    assert.equal(ui.gait(p,"run"),"idle");
    assert.equal(ui.airborne(p),null);
    assert.equal(ui.airborne({...p,on:-1}),null);
    assert.equal(ui.castWeight(p),0);
  });
test("Held jet and recoil own the arm after the initial cast",()=>{
  assert.ok(ui.castWeight(player({cast:7,hold:12}))>.99);
  assert.equal(ui.castWeight(player({cast:7,hold:13})),0);
  assert.equal(ui.castWeight(player({cast:7,recoil:12})),0);
});
function skeleton(){
  const root=new T.Group();
  for(const name of ["chest","shoulder_L","elbow_L","knee_R","ankle_L","ankle_R"]){
    const b=new T.Bone(); b.name=name; root.add(b);
  }
  const actor={root};rig.prepareRig(actor);return actor;
}
test("Offsets restore the sampled pose without cumulative rotations",()=>{
  const a=skeleton(),p=player({hold:50});
  const joint=a.root.getObjectByName("shoulder_L");
  joint.rotation.y=.3;
  const base=joint.quaternion.clone();
  for(let i=0;i<180;i++){
    rig.articulate(a,p,0,i/60,1/60,false);
    a.accents(p,0,i/60,1/60,null,p);
    assert.ok(joint.quaternion.angleTo(base)>0.01);
    a.resetAccents();
    for(const j of a.offsets) j.b.quaternion.copy(j.base);
    assert.ok(joint.quaternion.angleTo(base)<1e-6);
  }
  assert.equal(a.root.position.y,0);
});
test("Swimming alternates the shoulder stroke without changing simulation",()=>{
  const a=skeleton(),p=player({swim:true}),snap=JSON.stringify(p);
  const sample=t=>{
    rig.articulate(a,p,1,t,1,false);
    return a.offsets.find(j=>j.b.name==="shoulder_L").angle;
  };
  assert.ok(Math.abs(sample(0)-sample(Math.PI/6.5))>2);
  assert.equal(JSON.stringify(p),snap);
});
test("Climbing brings the elbow in from a hanging pose",()=>{
  const a=skeleton();
  rig.articulate(a,player({hang:1}),0,0,1,false);
  const j=a.offsets.find(j=>j.b.name==="elbow_L"),v=j.angle;
  rig.articulate(a,player({haul:10}),0,0,1,false);
  assert.ok(j.angle<v-.6);
});
const origin={x:0,y:0};
test("Horizontal split keeps the dead band",()=>{
  let active=false;
  for(const [x,want] of [[9,false],[12,true],[9,true],[6,false]])
    assert.equal(active=ui.division(active,origin,{x,y:0},1.4,false),want);
});
test("Vertical routes keep both thresholds",()=>{
  assert.equal(ui.division(false,origin,{x:0,y:8},1.3,false),true);
  assert.equal(ui.division(true,origin,{x:0,y:6},1.3,false),true);
  assert.equal(ui.division(true,origin,{x:0,y:5},1.3,false),false);
});
test("Portrait and wide boss layouts retain one lens",()=>{
  for(const aspect of [.5,1,1.7,2.3])
    assert.equal(ui.division(true,origin,{x:16,y:9},aspect,true),false);
});
test("A mid-transition reversal is continuous and time based",()=>{
  let x=ui.transition(0,true,.16,true);
  assert.equal(x,.5);
  assert.equal(ui.transition(x,false,.08,true),.25);
  assert.equal(ui.transition(x,false,.5,true),0);
  assert.equal(ui.transition(x,true,.5,true),1);
});
test("Reduced motion removes the animated lens change",()=>{
  assert.equal(ui.transition(0,true,.01,false),1);
  assert.equal(ui.transition(1,false,.01,false),0);
});
test("Both feet and heads project inside the shared lens during tracking lag",()=>{
  for(const aspect of [.46,.75,1.33,1.78,2.3]){
    const a={x:-8,y:-2},b={x:4,y:4},z=ui.frameFloor(a,b,1,2,aspect);
    const c=new T.PerspectiveCamera(39,aspect,.05,115);
    c.position.set(1,2+z*.18,z);c.lookAt(1,2,0);c.updateMatrixWorld();
    for(const p of [a,b])for(const h of [0,2]){
      const q=new T.Vector3(p.x,p.y+h,0).project(c);
      assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1&&Math.abs(q.z)<1);
    }
  }
});
test("Camera impact uses the newest valid tick, including zero",()=>{
  const events=[{k:"phase",t:0},{k:"charge",t:15},{k:"slam",t:80}];
  assert.equal(ui.impactWeight(events,0),1);
  assert.equal(ui.impactWeight(events,33),.5);
  assert.equal(ui.impactWeight(events,51),0);
});
test("Concurrent touch owners release independently",()=>{
  const a=ui.inputSources();
  [2,4,8,16].forEach((bit,id)=>a.set(id,0,bit));
  assert.equal(a.mask(0),30);
  a.set(2,0,0);assert.equal(a.mask(0),22);
  a.set(0,0,1);assert.equal(a.mask(0),21);
});
test("Keyboard release cannot cancel a second source of the same shot",()=>{
  const a=ui.inputSources();
  a.set(41,0,16);a.set("KeyQ",0,16);a.set("KeyQ",0,0);
  assert.equal(a.mask(0),16);
});
test("Focus loss clears both seats and stale releases",()=>{
  const a=ui.inputSources();
  a.set(42,1,2);a.set(43,0,4);a.clear();a.set(42,1,0);
  assert.deepEqual([a.mask(0),a.mask(1)],[0,0]);
});
test("Readability options restore independently of mixer and detail",()=>{
  const store=new Map([["temple-detail","low"],["kekip.element.mix.v1","mute"]]);
  const body={dataset:{}},button={setAttribute(k,v){this[k]=v}};
  const setup=k=>ui.preference(button,body,k,k,x=>store.get(x),(x,y)=>store.set(x,y));
  setup("large");button.onclick();setup("contrast");
  assert.equal(button["aria-pressed"],"false");
  setup("large");assert.equal(button["aria-pressed"],"true");
  assert.equal(store.get("temple-detail"),"low");
  assert.equal(store.get("kekip.element.mix.v1"),"mute");
});
test("Water and ember emitters keep bounded finite position buffers",()=>{
  for(const water of [true,false]){
    const g=new T.Group(),emit=motes(g,42,water);
    const pos=g.children[0].geometry.attributes.position;
    for(let j=0;j<600;j++)emit(1,2,3,j/60);
    assert.equal(g.children.length,1);
    assert.equal(g.children[0].geometry.attributes.position,pos);
    assert.equal(pos.count,42);assert.ok(pos.array.every(Number.isFinite));
  }
});
test("Cracks grow to each difficulty's actual breaking point and reset",()=>{
  [100,50,24].forEach((limit,mode)=>{
    assert.equal(ui.fracture(-limit/2,mode),.5);
    assert.equal(ui.fracture(-limit,mode),1);
    assert.equal(ui.fracture(180,mode),0);
  });
});
test("Ten restarts keep a single capture handler and ignore late releases",()=>{
  const owners=new Map(),button={setPointerCapture(){}};
  let releases=0;
  for(let id=1;id<=10;id++){
    assert.ok(ui.ownPointer(owners,button,id,()=>releases++));
    assert.equal(ui.ownPointer(owners,button,99,()=>releases++),false);
    button.onlostpointercapture({pointerId:id-1});
    assert.equal(owners.get(button),id);
    button.onlostpointercapture({pointerId:id});
    assert.equal(owners.size,0);
  }
  assert.equal(releases,10);
});
