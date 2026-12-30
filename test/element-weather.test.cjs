const {test}=require("node:test");
const assert=require("node:assert/strict");
const T=require("three");
const {front}=require("../public/element/v5/weather.mjs");
const {tideClock}=require("../public/element/v5/tide-clock.mjs");
const {spindrift}=require("../public/element/v5/spindrift.mjs");

test("weather is bounded and continuous when a gate changes",()=>{
  for(let index=0;index<11;index++){
    const p=front({index,d:0});
    assert.equal(p,front({index:index+1,d:27}));
    assert.ok(p>=0 && p<=1);
  }
  assert.equal(front({index:0,d:27}),0);
  assert.equal(front({index:6,d:15}),1);
  assert.equal(front({index:11,d:0}),0);
});

for(const low of [true,false]){
  test("both clock hands track the drive independently, low="+low,()=>{
    const hands=[];
    const draw=w=>{
      hands.length=0;
      tideClock({low,rod(){},put(type,color,x,y,z,width){
        if(type==="lamp"&&width===.087)hands.push(x);
      }},Object.freeze(w),0,1);
      return hands.slice();
    };
    const idle=draw({water:0,heat:0});
    assert.ok(idle[0]<0 && idle[1]>0);
    assert.deepEqual(draw({water:36,heat:0}),[0,idle[1]]);
    assert.deepEqual(draw({water:0,heat:36}),[idle[0],0]);
    assert.deepEqual(draw({open:true}),[0,0]);
  });
  test("spray fits a single batch and resets at disembarkation, low="+low,()=>{
    const scene=new T.Scene(), mist=spindrift(scene,low);
    const mesh=scene.children[0],g=mesh.geometry;
    function sample(){
      mist.reset(Object.freeze({x:2,lastSpeed:.17}),7);
      mist.falls(7,-12,.4);
      for(const side of [-1,1]){
        mist.exhaust([side,2,3],side,7,true);
        mist.impact([side,2,3],1,7);
      }
      assert.ok(g.instanceCount>0);
      for(const a of [g.attributes.centerLife,g.attributes.shape]){
        assert.ok(g.instanceCount<=a.count);
        assert.ok(a.array.every(Number.isFinite));
      }
      return g.attributes.centerLife.array.slice();
    }
    assert.deepEqual(sample(),sample());
    mist.reset(null,8);
    assert.equal(g.instanceCount,0);
    assert.equal(mesh.visible,false);
  });
}
