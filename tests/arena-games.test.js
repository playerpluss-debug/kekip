'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {
 memoryGame,matchRoundCount,buildPlaylist,generateMemoryNumber,memoryPreviewMs,openRound,advanceRound,visibleRound,registerPress,settleRound
}=require('../arena-games');

function example(){
 const digits=[0,1,2];
 return openRound(100,()=>digits.shift(),memoryGame,3);
}

test('memory generates exact-length strings including leading zero and scales preview time',()=>{
 let i=0;
 assert.equal(generateMemoryNumber(12,limit=>{assert.equal(limit,10);return i++%10;}),'012345678901');
 assert.equal(memoryPreviewMs(2),2000);
 assert.equal(memoryPreviewMs(3),2400);
 assert.equal(memoryPreviewMs(12),9600);
 const round=openRound(0,()=>0,memoryGame);
 assert.equal(round.digits,7);
 assert.equal(round.responseWindow,10_000);
});

test('memory snapshots send the number only during preview and expose server phase times',()=>{
 const r=example();
 assert.equal(visibleRound(r,'a',2099).number,undefined);
 assert.equal(advanceRound(r,2099),false);
 assert.equal(advanceRound(r,2100),true);
 const preview=visibleRound(r,'a',2100);
 assert.equal(preview.number,'012');
 assert.equal(preview.previewStartsAt,2100);
 assert.equal(preview.previewEndsAt,4500);
 assert.equal(visibleRound(r,'a',4500).number,undefined);
 advanceRound(r,4500);
 const answer=visibleRound(r,'a',4500);
 assert.equal(answer.number,undefined);
 assert.equal(answer.answerStartsAt,4500);
 assert.equal(answer.endsAt,14500);
 assert.equal(answer.acceptUntil,14600);
});

test('server checks phase, exact ASCII text, minimum typing time, deadline and duplicate submissions',()=>{
 const r=example();
 advanceRound(r,2100);
 assert.equal(registerPress(r,'a',3000,'012'),null);
 advanceRound(r,4500);
 let tooFast=0;
 assert.equal(registerPress(r,'a',4859,'012',()=>tooFast++),null);
 assert.equal(tooFast,1);
 for(const input of [12,'12','0123','٠١٢','01a','012\n',[],{answer:'012'},null,undefined])
  assert.equal(registerPress(r,'a',4860,input),null);
 assert.deepEqual(registerPress(r,'a',4860,'012'),{kind:'answer'});
 assert.equal(registerPress(r,'a',4870,'012'),null);
 assert.equal(registerPress(r,'b',14600,'012'),null);
 assert.deepEqual(registerPress(r,'b',14599,'012'),{kind:'answer'});
 assert.deepEqual(visibleRound(r,'a',4870).press,{kind:'answer'});
});

test('positional accuracy dominates the bounded speed bonus and equal times tie',()=>{
 const r=example();
 advanceRound(r,2100);
 advanceRound(r,4500);
 registerPress(r,'a',5000,'012');
 registerPress(r,'b',5000,'012');
 registerPress(r,'partial',4860,'019');
 registerPress(r,'late',14550,'012');
 registerPress(r,'mismatch',4860,'120');
 const results=settleRound(r,['a','b','partial','late','mismatch','missing']);
 assert.equal(results.get('a').points,314);
 assert.equal(results.get('a').points,results.get('b').points);
 assert.deepEqual(results.get('partial'),{kind:'wrong',ms:360,matches:2,points:200});
 assert.equal(results.get('late').points,300);
 assert.equal(results.get('mismatch').points,0);
 assert.deepEqual(results.get('missing'),{kind:'miss',points:0});
});

test('solo and mixed playlists contain exactly three memory rounds',()=>{
 for(const games of [[memoryGame],[memoryGame,'reflex'],[memoryGame,'reflex','color','length','cups','timing']]){
  const playlist=buildPlaylist(games,matchRoundCount(games),()=>0);
  assert.equal(playlist.filter(game=>game===memoryGame).length,3);
  assert.deepEqual(new Set(playlist),new Set(games));
 }
 assert.equal(matchRoundCount(['reflex','color']),6);
});
