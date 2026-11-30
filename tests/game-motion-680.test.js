'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),E=require('../public/party-lab/party-engine-600'),M=require('../public/party-lab/party-map-610'),{createRooms}=require('../party-motion-core');
test('game-scoped rooms do not share movement, membership is revalidated, studio map is selected',()=>{
 let now=1000;const membership=new Map([['a','ROOM1'],['b','ROOM1']]),opts={now:()=>now,roomFor:id=>membership.get(id)};
 const arena=createRooms(E,M,opts),studio=createRooms(E,M,{...opts,mapId:'studio'});
 arena.join('a','a','A',null);arena.join('b','b','B',null);studio.join('a2','a','A',null);
 assert.equal(arena.view('a').players.length,2);assert.equal(studio.view('a2').players.length,1);
 assert.equal(studio.view('a2').players[0].x,M.maps[1].spawn[0].x);
 assert.equal(studio.view('a2').objects.find(o=>o.id==='bench').x,580);
 membership.delete('a');now+=50;arena.tick(.05);studio.tick(.05);assert.equal(arena.view('a'),null);assert.equal(studio.view('a2'),null);
});

test('Arena round transition revokes movement without changing game state',()=>{
 let now=1000,phase='lobby';const game={score:42,round:3};const R=createRooms(E,M,{now:()=>now,roomFor:id=>id==='a'&&['lobby','summary'].includes(phase)?'ARENA':null});
 R.join('s','a','A',null);assert.equal(R.input('s',{seq:0,x:1,y:0,run:false}),true);R.tick(.05);assert.equal(R.view('s').players[0].mode,'walk');phase='round';now+=50;R.tick(.05);assert.equal(R.view('s'),null);assert.throws(()=>R.join('s','a','A',null));assert.equal(game.score,42);assert.equal(game.round,3);phase='summary';assert.equal(R.join('s','a','A',null).players.length,1);
});

test('Gecikmeli Cevap scene is available only in non-timed phases and clears on question start',()=>{
 const {phaseAllowed}=require('../public/party-lab/game-motion-policy-683');
 for(const phase of ['lobby','turn_ready','summary'])assert.equal(phaseAllowed('late_answer',phase),true);
 for(const phase of ['prepare','intro','answer','final',undefined])assert.equal(phaseAllowed('late_answer',phase),false);
 let phase='turn_ready',now=1000;const R=createRooms(E,M,{now:()=>now,mapId:'studio',roomFor:id=>id==='a'&&phaseAllowed('late_answer',phase)?'LATE1':null});
 R.join('s','a','A',null);assert.equal(R.view('s').objects.find(o=>o.id==='bench').x,580);
 phase='prepare';now+=50;R.tick(.05);assert.equal(R.view('s'),null);assert.throws(()=>R.join('s','a','A',null));
 phase='answer';assert.throws(()=>R.join('s','a','A',null));phase='summary';assert.equal(R.join('s','a','A',null).players.length,1);
});

test('Mikrofon Sende protects timed performance and voting, cleans occupied objects at phase change',()=>{
 const {phaseAllowed}=require('../public/party-lab/game-motion-policy-683');
 for(const phase of ['lobby','summary'])assert.equal(phaseAllowed('microphone',phase),true);
 for(const phase of ['think','sing','vote','final',undefined])assert.equal(phaseAllowed('microphone',phase),false);
 let phase='lobby',now=1000;const members=new Set(['a','b']);const R=createRooms(E,M,{now:()=>now,mapId:'studio',roomFor:id=>members.has(id)&&phaseAllowed('microphone',phase)?'MIC1':null});
 R.join('sa','a','A',null);R.join('sb','b','B',null);assert.equal(R.view('sa').players.length,2);
 let seq=0;for(let i=0;i<500;i++){const a=R.view('sa').players.find(p=>p.id==='sa'),dx=580-a.x,dy=610-a.y;if(Math.hypot(dx,dy)<5)break;const len=Math.max(6.25,Math.hypot(dx,dy));now+=50;R.input('sa',{seq:seq++,x:dx/len,y:dy/len,run:false});R.input('sb',{seq:seq++,x:0,y:0,run:false});R.tick(.05);}
 now+=50;R.input('sa',{seq:seq++,x:0,y:0,run:false});R.tick(.05);R.action('sa',{action:'objectUse',target:'bench'});assert.equal(R.view('sb').objects.find(o=>o.id==='bench').owner,'sa');
 phase='think';now+=50;R.tick(.05);assert.equal(R.view('sa'),null);assert.equal(R.view('sb'),null);assert.throws(()=>R.join('sa','a','A',null));
 phase='sing';assert.throws(()=>R.join('sa','a','A',null));phase='vote';assert.throws(()=>R.join('sa','a','A',null));phase='summary';R.join('sa','a','A',null);assert.equal(R.view('sa').objects.find(o=>o.id==='bench').owner,null);members.delete('a');R.tick(.05);assert.equal(R.view('sa'),null);
});

test('Mahkeme: lobby only, all proceedings and secret voting isolated from movement',()=>{
 const {phaseAllowed}=require('../public/party-lab/game-motion-policy-683');
 assert.equal(phaseAllowed('court','lobby'),true);
 for(const phase of ['intro','prepare','prosecution','defense','testimony','cross','closingProsecution','closingDefense','jury','reveal','final',undefined])assert.equal(phaseAllowed('court',phase),false);
 assert.equal(phaseAllowed('unknown','lobby'),false);
 let phase='lobby',now=1000;const members=new Set(['a','b','c','d']);const R=createRooms(E,M,{now:()=>now,mapId:'studio',roomFor:id=>members.has(id)&&phaseAllowed('court',phase)?'COURT1':null});
 for(const id of members)R.join(id,id,id,null);assert.equal(R.view('a').players.length,4);
 R.action('a',{action:'solo',kind:'heart'});assert.equal(R.view('b').players.find(p=>p.id==='a').effect.kind,'heart');assert.throws(()=>R.join('z','z','Z',null));
 phase='intro';now+=50;R.tick(.05);for(const id of members)assert.equal(R.view(id),null);
 for(const p of ['cross','jury','reveal','final']){phase=p;assert.throws(()=>R.join('a','a','A',null));}
 phase='lobby';R.join('a','a','A',null);assert.equal(R.view('a').players[0].effect,null);assert.equal(R.view('a').tokens,0);
 members.delete('a');R.tick(.05);assert.equal(R.view('a'),null);
});
