import test from 'node:test';
import assert from 'node:assert/strict';
import engine from '../arena-world-reflex.js';
const {createReflex}=engine;
function setup(slots=[0,1,2,3]){let t=0;const r=createReflex({slots,id:'trial',now:()=>t,random:()=>1800});return {r,at(v){t=v;return r.tick()},press(s){return r.press(s,{id:'trial'})}}}
test('server signal transitions do not reveal future timestamps; first hit wins',()=>{
 const h=setup(),{r}=h;assert.equal(r.snapshot().phase,'red');assert.equal('greenAt' in r.snapshot(),false);
 assert.equal(h.at(1799),false);assert.equal(h.at(1800),true);assert.equal(r.snapshot().phase,'yellow');assert.equal('deadline' in r.snapshot(),false);
 h.at(3600);assert.equal(r.snapshot().phase,'green');h.at(3750);assert.equal(h.press(2).status,'hit');h.at(3810);h.press(1);h.at(3900);h.press(0);h.at(4000);h.press(3);
 assert.equal(r.snapshot().phase,'results');assert.deepEqual(r.snapshot().ranking.map(p=>p.slot),[2,1,0,3]);assert.equal(r.snapshot().ranking[0].ms,150);
});
test('early input, duplicates, spoofed times and outsiders cannot score',()=>{
 const h=setup([0,1,2]);const {r}=h;assert.equal(h.press(0).status,'early');assert.equal(h.press(0).ok,false);assert.equal(h.press(7).ok,false);
 h.at(1800);assert.equal(r.press(1,{id:'trial',ms:1}).ok,false);h.at(3600);h.at(3800);assert.equal(h.press(1).status,'hit');assert.equal(h.press(0).ok,false);h.at(6100);
 assert.deepEqual(r.snapshot().ranking.map(p=>p.status),['hit','early','missed']);assert.equal(h.press(2).ok,false);
});
test('eight seats and all early responses resolve safely',()=>{
 const h=setup([0,1,2,3,4,5,6,7]);for(let i=0;i<8;i++)h.press(i);h.at(1800);h.at(3600);assert.equal(h.r.snapshot().phase,'results');assert.equal(h.r.snapshot().ranking.length,8);assert.equal(h.r.snapshot().ranking.every(p=>p.status==='early'),true);
});
