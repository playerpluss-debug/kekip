'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),{createRooms}=require('../party-motion-core'),E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610');
test('shared objects: ownership, range, movement, isolation, light and tokens',()=>{
 let t=10000,seq=0;const R=createRooms(E,M,{now:()=>t,roomFor:id=>id==='c'?'r2':'r1'});
 for(const id of ['a','b','c'])R.join(id,id,id,null);
 const view=id=>R.view(id),o=(id,key)=>view(id).objects.find(o=>o.id===key),p=id=>view(id).players.find(a=>a.id===id);
 const step=(n=1,inputs={})=>{for(let j=0;j<n;j++){t+=50;for(const id of ['a','b','c'])if(view(id)){const [x,y]=inputs[id]||[0,0];R.input(id,{seq:seq++,x,y,run:false});}R.tick(.05);}};
 const go=(id,x,y)=>{for(let i=0;i<500;i++){const a=p(id),dx=x-a.x,dy=y-a.y;if(Math.hypot(dx,dy)<5)break;const len=Math.max(6.25,Math.hypot(dx,dy));step(1,{[id]:[dx/len,dy/len]});}step(4);};
 assert.throws(()=>R.action('b',{action:'objectUse',target:'bench'}));
 R.action('a',{action:'objectUse',target:'bench'});assert.equal(o('b','bench').owner,'a');assert.equal(o('c','bench').owner,null);assert.equal(p('a').holding,'bench');
 go('b',880,745);assert.throws(()=>R.action('b',{action:'objectUse',target:'bench'}));assert.throws(()=>R.action('a',{action:'solo',kind:'heart'}));
 step(1,{a:[1,0]});assert.equal(o('b','bench').owner,null);step(4);R.action('b',{action:'objectUse',target:'bench'});assert.equal(o('a','bench').owner,'b');
 R.leave('b');assert.equal(o('a','bench').owner,null);
 go('a',1080,515);R.action('a',{action:'objectUse',target:'light'});assert.equal(o('a','light').on,true);assert.equal(o('c','light').on,false);
 go('a',1050,845);R.action('a',{action:'objectUse',target:'token1'});assert.equal(view('a').tokens,1);assert.equal(view('c').tokens,0);assert.ok(o('a','token1').remaining>0);step(4);assert.throws(()=>R.action('a',{action:'objectUse',target:'token1'}));step(161);R.action('a',{action:'objectUse',target:'token1'});assert.equal(view('a').tokens,2);
 go('a',1250,740);R.action('a',{action:'objectUse',target:'console'});assert.equal(p('a').y,766);step(4);R.action('a',{action:'objectLeave'});assert.equal(p('a').holding,null);
});
