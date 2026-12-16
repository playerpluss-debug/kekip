import test from 'node:test';
import assert from 'node:assert/strict';
import {cardDetails,cardBlockReason,merchantQuote} from '../public/party-lab/crown-card-details.mjs';
test('all sixteen cards have timing and category metadata',()=>{
 for(let id=0;id<16;id++){assert.ok(cardDetails(id).timing);assert.ok(cardDetails(id).category);}
});
test('merchant quote reflects funds and capacity without mutating inventory',()=>{
 const p={cash:25,items:[0,1]};assert.deepEqual(merchantQuote(p,{price:17}),{full:false,missing:0,remaining:8,canBuy:true});
 assert.equal(merchantQuote(p,{price:32}).missing,7);
 assert.equal(merchantQuote({...p,items:[0,1,2]},{price:12}).canBuy,false);
 assert.deepEqual(p,{cash:25,items:[0,1]});
});
test('active buffs prevent redundant shield and charm actions only',()=>{
 assert.ok(cardBlockReason(4,{shield:true}));assert.ok(cardBlockReason(6,{charm:true}));
 assert.equal(cardBlockReason(4,{}),'');assert.equal(cardBlockReason(2,{shield:true}),'');
});
