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

test('completed halls release resources, preview and disconnect keep the current hall, and a rematch rebuilds',()=>{
 const events=[];let n=0;
 const h=lazyHall('glass',()=>{const i=++n;events.push(['build',i]);return {preview:()=>i,update:s=>events.push(['update',i,!!s.connected]),render:()=>true,dispose:()=>events.push(['dispose',i])}});
 h.update({connected:true,intro:{kind:'glass'}});assert.equal(h.preview(),1);
 h.update({connected:true,intro:{kind:'glass'}});h.update({connected:true,glass:{id:'one'}});
 h.update({connected:false});assert.equal(h.render(),true);
 h.update({connected:true,glass:{id:'one'}});assert.equal(n,1);
 h.update({connected:true,phase:'await-roll'});assert.equal(h.render(),false);
 h.update({connected:true,phase:'await-roll'});assert.deepEqual(events.filter(e=>e[0]==='dispose'),[['dispose',1]]);
 h.update({connected:true,intro:{kind:'glass'}});assert.equal(h.preview(),2);
 h.update({connected:true,intro:{kind:'ice'}});assert.equal(h.render(),false);
 h.dispose();assert.deepEqual(events.filter(e=>e[0]==='dispose'),[['dispose',1],['dispose',2]]);
});
