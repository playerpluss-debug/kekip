import test from 'node:test';
import assert from 'node:assert/strict';
const T=await import('three').catch(()=>null);
const noop=()=>{};
globalThis.window=globalThis;globalThis.addEventListener=globalThis.removeEventListener=noop;
globalThis.matchMedia=()=>({matches:false});
const context=new Proxy({},{get:(_,k)=>k==='measureText'?()=>({width:45}):()=>({addColorStop:noop})});
const el=()=>({style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop},append:noop,replaceChildren:noop,addEventListener:noop,removeEventListener:noop,getContext:()=>context});
globalThis.document={createElement:el,addEventListener:noop,removeEventListener:noop};
for(const kind of 'reflex color length timing luck glass balance ice'.split(' ')){
 test('prepare '+kind+' without starting a round',{skip:!T},async()=>{
  const mod=await import('../public/party-lab/arena-world-'+kind+'.mjs');
  const create=Object.entries(mod).find(([name])=>/^create.*Hall$/.test(name))[1];
  const hall=create(T,{host:el(),getActor:noop,getPawn:noop,press:noop,move:noop,input:noop,choose:noop});
  const scene=hall.preview(),count=scene.children.length;
  assert.ok(count>2);assert.equal(hall.preview().children.length,count);
  scene.updateMatrixWorld(true);scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  hall.dispose()
 })
}
