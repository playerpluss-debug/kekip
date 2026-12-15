import test from 'node:test';
import assert from 'node:assert/strict';
import {lazyHall} from '../public/party-lab/crown-link.mjs';
test('mini-game geometry is allocated only when previewed or entered',()=>{
 let built=0,disposed=0;const states=[];
 const hall=lazyHall('color',()=>{built++;return {update:s=>states.push(s),preview:()=>42,render:()=>true,dispose:()=>disposed++};});
 hall.update({connected:true});assert.equal(built,0);assert.equal(hall.render(),false);
 assert.equal(hall.preview(),42);assert.equal(built,1);
 hall.update({color:{id:'round'}});hall.update({connected:false});assert.equal(states.length,2);
 hall.update({connected:true,color:{id:'next'}});assert.equal(built,1);
 hall.dispose();hall.dispose();assert.equal(disposed,1);
 hall.update({color:{id:'late'}});assert.equal(hall.preview(),undefined);assert.equal(built,1);
});
test('a hall can enter directly without a preparation preview',()=>{
 let count=0;const h=lazyHall('ice',()=>({update:()=>count++,render:()=>true,dispose(){}}));
 h.update({ice:{}});assert.equal(count,1);assert.equal(h.render(),true);h.dispose();
});
