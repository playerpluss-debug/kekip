const { test } = require("node:test");
const assert = require("node:assert/strict");
const { shale, landmarks } = require("../public/element/v5/headlands.mjs");

for (const low of [true,false]) {
  test("Shale is closed and has consistent winding, low="+low, () => {
    const mesh=shale(low);
    const edges=new Set();
    const a=mesh.index.array;
    for(let i=0;i<a.length;i+=3) {
      for(let j=0;j<3;j++) {
        const key=a[i+j]+":"+a[i+(j+1)%3];
        assert.ok(!edges.has(key));
        edges.add(key);
      }
    }
    for (const key of edges)
      assert.ok(edges.has(key.split(":").reverse().join(":")));
    assert.ok(mesh.attributes.normal.array.every(Number.isFinite));
    mesh.dispose();
  });
  test("Shoreline structures remain outside both travel lanes, low="+low, () => {
    let count=0;
    const point=(x,r)=>{assert.ok(Math.abs(x)-r>8);count++};
    const tools={low,
      put:(id,c,x,y,z,w,h,d)=>point(x,Math.max(w,d)*.7),
      box:(c,x,y,z,w,h,d)=>point(x,Math.max(w,d)*.72),
      rock:(c,x,y,z,w,h,d)=>point(x,Math.max(w,d)*.65),
      rod:(a,b,r)=>{assert.equal(Math.sign(a[0]),Math.sign(b[0]));point(a[0],r);point(b[0],r)}
    };
    for(let index=0;index<12;index++)
      for(let d=27;d>=0;d-=3)landmarks(tools,{index,d},index+d);
    assert.ok(count>100);
  });
}
