const test=require("node:test");
const assert=require("node:assert/strict");
const {crankPose}=require("../public/element/v5/load-path.mjs");
const {stack,headlands,wreck}=require("../public/element/v5/promontory.mjs");
const {spillway}=require("../public/element/v5/spillway.mjs");
const {garlands}=require("../public/element/v5/garland.mjs");
const {machine}=require("../public/element/v5/sea-motion.mjs");
const {keeper,deadline}=require("../public/element/v5/keeper.mjs");

test("crank follows pin radius, water grip descends with the bucket",()=>{
  for(let i=0;i<=48;i++){
    const f=i/48;
    const hot=crankPose(true,f),cold=crankPose(false,f);
    const [x,y]=hot.pin;
    assert.ok(Math.abs(Math.hypot(x-3,y-1.15)-.32)<1e-6);
    assert.ok(Math.abs(cold.pin[1]+f*1.35-2.31)<1e-6);
    for(const p of [hot,cold])assert.ok(p.reach>=.3&&p.reach<=.47);
  }
});

test("keeper stores energy, strikes, then ends without drift",()=>{
  const k=keeper(0,1),b={prism:{keeper:k,open:0,step:2}};
  k.phase="wave";
  const at=u=>{k.time=u*deadline(k);return machine(b,0,-12)};
  const start=at(0);
  assert.ok(at(.065).y>start.y);
  assert.ok(at(.21).y<start.y-.95);
  assert.deepEqual(at(1).arms,start.arms);
});

for(const low of [true,false]){
  test("continuous headlands, clear shipping lane and stable wreck "+low,()=>{
    function snapshot(b){
      const p=[];
      const record=(x,y,z)=>{assert.ok(Math.abs(x)>8);p.push([x,y,z])};
      const tools={low,pine:record,rock:(_, ...xyz)=>record(...xyz),
        rod:(a,b)=>{record(...a);record(...b)},put:(_,c,...xyz)=>record(...xyz)};
      headlands(tools,b);wreck(tools,b,1);
      assert.ok(p.flat().every(Number.isFinite));
      return p;
    }
    for(let index=0;index<11;index++)
      assert.deepEqual(snapshot({index,d:0}),snapshot({index:index+1,d:27}));
  });
  test("coastal stack is closed and basket mesh has finite normals "+low,()=>{
    const g=stack(low),edges=new Set(),a=g.index.array;
    for(let i=0;i<a.length;i+=3)for(let j=0;j<3;j++)
      edges.add(a[i+j]+":"+a[i+(j+1)%3]);
    for(const key of edges)assert.ok(edges.has(key.split(":").reverse().join(":")));
    const flowers=garlands(low,{value:0});
    for(const part of [g,flowers.geometry]){
      assert.ok(part.attributes.normal.array.every(Number.isFinite));
      assert.equal(part.attributes.color.count,part.attributes.position.count);
      part.dispose();
    }
    flowers.material.dispose();
  });
  test("counterweights descend, leaving the open spillway clear "+low,()=>{
    let height=Infinity;
    for(let i=0;i<=60;i++){
      const tools={low,put(id,c,x,y,z,w,h){
        if(id==="pole"&&x>0&&h===1.61){assert.ok(y<height);height=y}
      },rod(a,b){assert.ok(Math.min(Math.abs(a[0]),Math.abs(b[0]))>3)},box(){}};
      spillway(tools,-12,i/60,3);
    }
    assert.ok(height<1);
  });
}
