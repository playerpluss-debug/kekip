const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("three");

test("slow frames reduce film cost, stable frames recover, tab pauses are ignored", async () => {
  const { renderBudget } = await import("../public/element/v5/cinema.mjs");
  const sample = renderBudget();
  assert.equal(sample(0.25),1);
  for(let i=0;i<180;i++) sample(1/30);
  assert.equal(sample(0),.72);
  for(let i=0;i<100;i++) sample(1/60);
  assert.equal(sample(0),.72);
  for(let i=0;i<1200;i++) sample(1/60);
  assert.equal(sample(0),1);
});

test("foliage clears the working decks and the two wheel approaches", async t => {
  const {banks} = await import("../public/element/v5/banks.mjs");
  const ctx = new Proxy({}, {get:(_,key)=>key==="createLinearGradient"
    ? ()=>({addColorStop(){}}) : ()=>{}});
  global.document = {createElement:()=>({getContext:()=>ctx})};
  t.after(()=>delete global.document);
  for(const low of [true,false]){
    const scene=new T.Scene();
    const wind=banks(scene,low);
    wind({chapter:12},0);
    const mesh=scene.children[0].children.find(m=>m.isInstancedMesh);
    assert.ok(mesh.count>0 && mesh.count<=mesh.instanceMatrix.count);
    assert.ok(mesh.count * mesh.geometry.index.count / 3 < 15000);
    const v=mesh.instanceMatrix.version;
    wind({chapter:12},1);
    assert.equal(mesh.instanceMatrix.version,v);
    const mat=new T.Matrix4();
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,mat);
      const box=mesh.geometry.boundingBox.clone().applyMatrix4(mat).expandByScalar(1);
      for(const [x,z,w,d] of [[0,11,14,14],[-10,11,6,5],[0,-9,15,14],[0,1,6,6]]){
        assert.ok(box.max.x<x-w/2 || box.min.x>x+w/2 || box.max.z<z-d/2 || box.min.z>z+d/2);
      }
    }
    wind({chapter:12,skiff:{}},2);
    assert.equal(scene.children[0].visible,false);
  }
});
