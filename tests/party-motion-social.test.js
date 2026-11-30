'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),{createRooms}=require('../party-motion-core'),E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610');
test('shared social state, room isolation, consent, movement and disconnect cleanup',()=>{
 let t=10000;const R=createRooms(E,M,{now:()=>t,roomFor:id=>id==='c'?'r2':'r1'});
 R.join('a','a','A',null);R.join('b','b','B',null);R.join('c','c','C',null);
 let seq=0;const step=(n=1,x=0,y=0)=>{for(let i=0;i<n;i++){t+=50;R.input('a',{seq:seq++,x,y,run:false});R.input('b',{seq:seq++,x:0,y:0,run:false});R.tick(.05);}};
 // Spawn positions differ by 230 horizontally and 80 vertically; approach player b.
 step(20,1,-.35);step(4);
 assert.throws(()=>R.action('a',{action:'request',kind:'highfive',target:'c'}));
 step(4);R.action('a',{action:'solo',kind:'heart'});assert.equal(R.view('b').players.find(p=>p.id==='a').effect.kind,'heart');assert.equal(R.view('c').players.length,1);
 step(65);R.action('a',{action:'request',kind:'highfive',target:'b'});assert.equal(R.view('b').invite.from,'a');assert.equal(R.view('c').invite,null);
 assert.throws(()=>R.action('a',{action:'respond',accept:true}));R.action('b',{action:'respond',accept:true});assert.equal(R.view('a').players.filter(p=>p.effect?.kind==='highfive').length,2);
 step(1,1,0);assert.equal(R.view('b').players.filter(p=>p.effect).length,0);
 step(16);R.action('a',{action:'request',kind:'celebrate',target:'b'});R.action('b',{action:'respond',accept:false});assert.equal(R.view('a').invite,null);
 step(4);R.action('a',{action:'request',kind:'celebrate',target:'b'});R.action('b',{action:'respond',accept:true});assert.equal(R.view('a').players.filter(p=>p.emote==='clap').length,2);R.leave('b');assert.equal(R.view('a').players[0].effect,null);
});
