import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {frameBudget} from '../public/party-lab/crown-frame-budget.mjs';
import {optimizeActor} from '../public/party-lab/crown-avatar-detail.mjs';
test('Board GPU back pressure polls without blocking and releases fences',()=>{
 let added=0,deleted=0,result=1;
 const gpu={TIMEOUT_EXPIRED:1,WAIT_FAILED:2,SYNC_GPU_COMMANDS_COMPLETE:3,
  fenceSync:()=>++added,deleteSync:()=>deleted++,flush(){},isContextLost:()=>false,
  clientWaitSync(s,flags,timeout){assert.equal(timeout,0);return result}};
 const budget=frameBudget(gpu);
 assert.ok(budget.ready(0));budget.submit(0);budget.submit(1);assert.equal(added,1);
 assert.equal(budget.ready(16),false);
 result=0;assert.ok(budget.ready(32));assert.equal(deleted,1);
 budget.submit(32);budget.dispose();budget.dispose();assert.equal(deleted,2);
 assert.ok(frameBudget(null).ready(12));
});
test('Avatar optimization preserves positions and skinning data and skips grouped geometry',async()=>{
 const root=new T.Group(),g=new T.SphereGeometry(1,128,64),grouped=g.clone();
 grouped.addGroup(0,grouped.index.count,0);
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*4),4));
 const attr=g.attributes.position,skin=g.attributes.skinWeight,count=g.index.count;
 root.add(new T.Mesh(g),new T.Mesh(grouped));
 const stats=await optimizeActor(T,root);
 assert.equal(stats.meshes,1);assert.ok(stats.after<stats.before);
 assert.equal(g.attributes.position,attr);assert.equal(g.attributes.skinWeight,skin);
 assert.equal(grouped.index.count,count);assert.ok(g.index.array.every(i=>i<attr.count));
});
