const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../public/party-lab/city-living-world.js'),'utf8');

function load(sceneId='city',search=''){
 const ctx={document:{documentElement:{classList:{add(){}}}},location:{search},
  URLSearchParams,W:Object.freeze({sceneId}),width:5000,height:5000,zoom:1,
  P:(x,y)=>[2500+48*(x-y),24*(x+y)]};
 vm.runInNewContext(source,ctx);
 return ctx.CityLivingWorld;
}
test('garden batches are visual only, reusable and cheaper on low graphics',()=>{
 const art=load(),high=[],low=[],next=[];
 art.gardensInView(high,2);
 art.gardensInView(low,0);
 art.gardensInView(next,2);
 assert.ok(high.length>low.length&&low.length>0);
 assert.equal(new Set(high.map(o=>o.id)).size,high.length);
 high.forEach((o,i)=>{
  assert.equal(next[i],o);
  assert.equal(o.kind,'flowerbed');
  assert.equal(o.action,undefined);
  for(const [x,y] of [[11.3,27],[22,31],[17,16]])assert.ok(Math.hypot(x-o.x,y-o.y)>1.35);
 });
});
test('world gardens stay outside interiors and forest, and the comparison flag disables them',()=>{
 for(const scene of ['forest','cafe-interior','shop-interior']){
  const list=[];load(scene).gardensInView(list,2);assert.equal(list.length,0);
 }
 assert.equal(load('city','?living=0'),undefined);
});
